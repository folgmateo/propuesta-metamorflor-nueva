#!/usr/bin/env bash
# Sube las fotos FIJAS de la página de MetamorFlor (carpeta fotos-pagina). Solo necesita Git.
# El nombre de la foto decide dónde aparece: banner.jpg va al inicio, vino1.png al cartel de Vinos, etc.
# Un mismo nombre reemplaza la foto anterior aunque cambie la extensión (vino1.jpg sustituye a vino1.png).
# Uso: arrastra las fotos sobre este archivo, o ponlas en ~/MetamorFlor-fotos-pagina-para-subir
#      y ejecútalo sin nada.
#      Para quitar una foto y volver a la ilustración:  ./subir-fotos-pagina.sh --quitar vino1
# Para la galería usa subir-fotos.sh.
set -u

REPO="${METAMORFLOR_REPO:-$HOME/MetamorFlor-web}"
REMOTE="${METAMORFLOR_REMOTE:-https://github.com/folgmateo/propuesta-metamorflor-nueva.git}"
INBOX="$(dirname "$REPO")/MetamorFlor-fotos-pagina-para-subir"
SITE="https://folgmateo.github.io/propuesta-metamorflor-nueva/"
ACTIONS="https://github.com/folgmateo/propuesta-metamorflor-nueva/actions"
MAX=$((95 * 1024 * 1024))
# La misma lista que HUECOS en scripts/procesar_fotos.py
HUECOS="banner flores1 vino1 queso1 anillo-flores anillo-vino anillo-queso anillo-aniversario anillo-cumple anillo-sorpresa anillo-madre anillo-medida"

pausa() { if [ -t 0 ]; then echo; read -r -p "Pulsa Enter para cerrar..." _; fi; }
fin() { echo; echo "$1"; pausa; exit "${2:-1}"; }
minus() { printf '%s' "$1" | tr '[:upper:]' '[:lower:]'; } # bash 3.2 de Mac: sin ${x,,}
es_imagen() {
  case "$(minus "$1")" in *.jpg|*.jpeg|*.png|*.heic|*.heif|*.webp) return 0;; esac
  return 1
}
hueco_de() { local n; n="$(basename "$1")"; minus "${n%.*}"; } # "Vino1.JPG" -> "vino1"
es_hueco() { case " $HUECOS " in *" $1 "*) return 0;; esac; return 1; }
lista_huecos() {
  echo "Nombres válidos (da igual la extensión y las mayúsculas):"
  for h in $HUECOS; do echo "  $h"; done
  echo "La tabla con el lugar de cada uno está en COMO-SUBIR-FOTOS.md."
}

publicar() {
  local out
  if out=$(git -C "$REPO" push 2>&1); then return 0; fi
  if grep -qiE "authentication|could not read username|403|denied|terminal prompts disabled" <<<"$out"; then
    echo "$out"
    fin "GitHub necesita que inicies sesión. En Windows se abre una ventana para entrar con tu cuenta de GitHub; acéptala y vuelve a intentarlo."
  fi
  echo "El primer intento de subir falló; se reintenta..."
  if git -C "$REPO" pull --rebase --autostash && git -C "$REPO" push; then return 0; fi
  fin "No se pudo subir a GitHub. Revisa tu conexión a internet y vuelve a intentarlo. Las fotos ya quedaron guardadas en $REPO y se subirán la próxima vez."
}

# Borra de fotos-pagina/ todas las fotos del hueco $1 (cualquier extensión o mayúscula)
borrar_hueco() {
  local f rel
  for f in "$REPO/fotos-pagina"/*; do
    [ -f "$f" ] && es_imagen "$f" && [ "$(hueco_de "$f")" = "$1" ] || continue
    rel="fotos-pagina/$(basename "$f")"
    if git -C "$REPO" ls-files --error-unmatch -- "$rel" >/dev/null 2>&1; then
      git -C "$REPO" rm -q -f -- "$rel" || return 1
    else
      rm -f -- "$f" || return 1
    fi
    echo "Se reemplaza la anterior: $(basename "$f")"
  done
}

# Respaldo automático del estado actual antes de cambiar fotos (tag respaldo-...). Nunca bloquea la subida.
respaldo_auto() { # $1 = mensaje del respaldo
  local base t n=2
  [ -n "$(git -C "$REPO" tag --points-at HEAD --list 'respaldo-*')" ] && return 0
  base="respaldo-$(date +%Y-%m-%d-%H%M)"; t="$base"
  while git -C "$REPO" rev-parse -q --verify "refs/tags/$t" >/dev/null; do t="$base-$n"; n=$((n + 1)); done
  if ! git -C "$REPO" tag -a "$t" -m "$1" HEAD >/dev/null 2>&1; then
    echo "Aviso: no se pudo guardar el respaldo automático; se sigue con la subida."
  elif git -C "$REPO" push -q origin "refs/tags/$t" >/dev/null 2>&1; then
    echo "Respaldo guardado: $t"
  else
    echo "Respaldo guardado solo en esta computadora (no se pudo subir a GitHub): $t"
  fi
}

# 1. Git
command -v git >/dev/null 2>&1 || fin "Falta instalar Git: descárgalo en https://git-scm.com/install/windows (o en Mac: https://git-scm.com/install/mac) y vuelve a intentarlo."

# 2. Copia local de la web
if [ ! -d "$REPO/.git" ]; then
  echo "Primera vez: descargando la web en $REPO ..."
  git clone "$REMOTE" "$REPO" || fin "No se pudo descargar la web. Revisa tu conexión a internet o que hayas iniciado sesión en GitHub, y vuelve a intentarlo."
else
  echo "Actualizando la copia de la web ..."
  git -C "$REPO" pull --rebase --autostash || fin "No se pudo actualizar la web. Revisa tu conexión a internet o que hayas iniciado sesión en GitHub, y vuelve a intentarlo."
fi
mkdir -p "$REPO/fotos-pagina"

identidad() {
  [ -n "$(git -C "$REPO" config user.name)" ] || git -C "$REPO" config user.name "Mateo Folgar"
  [ -n "$(git -C "$REPO" config user.email)" ] || git -C "$REPO" config user.email "folgmateo@users.noreply.github.com"
}

# Si una vez anterior no se pudo subir (sin internet), se sube ahora lo pendiente
pendientes=$(git -C "$REPO" rev-list --count "@{u}..HEAD" 2>/dev/null || echo 0)
if [ "$pendientes" -gt 0 ]; then
  echo "Quedaron cambios sin subir de una vez anterior; subiéndolos ..."
  publicar
  echo "Cambios pendientes subidos."
fi

# Modo quitar: el hueco vuelve a su ilustración o fondo de siempre
if [ "${1:-}" = "--quitar" ]; then
  [ -n "${2:-}" ] || { lista_huecos; fin "Escribe qué foto quitar, por ejemplo: ./subir-fotos-pagina.sh --quitar vino1"; }
  h="$(hueco_de "$2")"
  es_hueco "$h" || { lista_huecos; fin "\"$2\" no es un nombre de la lista."; }
  identidad
  respaldo_auto "Respaldo automático antes de quitar una foto"
  borrar_hueco "$h" || fin "No se pudo quitar la foto."
  git -C "$REPO" add -A -- fotos-pagina
  git -C "$REPO" diff --cached --quiet && fin "No había ninguna foto para \"$h\"." 0
  git -C "$REPO" commit -q -m "Fotos de la página: quitar $h" || fin "No se pudo guardar el cambio en Git."
  publicar
  fin "Listo: \"$h\" quitada. En unos 2 minutos ese lugar vuelve a la ilustración en $SITE (puedes ver el avance en $ACTIONS)." 0
fi

# 3. Qué fotos subir
fuentes=()
usa_inbox=0
if [ $# -gt 0 ]; then
  for a in "$@"; do
    if [ -d "$a" ]; then
      for f in "$a"/*; do [ -f "$f" ] && fuentes+=("$f"); done
    elif [ -f "$a" ]; then
      fuentes+=("$a")
    else
      echo "Aviso: no se encontró \"$a\"."
    fi
  done
else
  usa_inbox=1
  mkdir -p "$INBOX"
  for f in "$INBOX"/*; do [ -f "$f" ] && fuentes+=("$f"); done
  hay=0
  for f in "${fuentes[@]+"${fuentes[@]}"}"; do es_imagen "$f" && hay=1; done
  if [ $hay -eq 0 ]; then
    for abrir in open xdg-open; do
      if command -v "$abrir" >/dev/null 2>&1; then "$abrir" "$INBOX" >/dev/null 2>&1 & break; fi
    done
    lista_huecos
    fin "La carpeta $INBOX está vacía: pon ahí las fotos con su nombre (por ejemplo vino1.jpg) y vuelve a abrir subir-fotos-pagina." 0
  fi
fi

# 4. Copiar a fotos-pagina/ (reemplaza la foto anterior del mismo hueco)
puestas=""
subidas=()
malos=0
for f in "${fuentes[@]+"${fuentes[@]}"}"; do
  nombre="$(basename "$f")"
  if ! es_imagen "$f"; then echo "Se ignora \"$nombre\" (no es una foto JPG, PNG, HEIC o WEBP)."; continue; fi
  h="$(hueco_de "$f")"
  if ! es_hueco "$h"; then echo "Se omite \"$nombre\": su nombre no es de la lista (no se sube a la galería)."; malos=1; continue; fi
  if [ "$(wc -c <"$f")" -gt "$MAX" ]; then echo "Se omite \"$nombre\": pesa más de 95 MB (GitHub no la acepta)."; continue; fi
  ext="$(minus "${nombre##*.}")"
  dest="$REPO/fotos-pagina/$h.$ext"
  if [ -f "$dest" ] && cmp -s "$f" "$dest"; then echo "\"$nombre\" ya estaba puesta como $h."; subidas+=("$f"); continue; fi
  borrar_hueco "$h" || { echo "No se pudo reemplazar la foto anterior de $h."; continue; }
  cp "$f" "$dest" || { echo "No se pudo copiar \"$nombre\"."; continue; }
  echo "Puesta: $h (desde \"$nombre\")"
  case ", $puestas, " in *", $h, "*) ;; *) puestas="${puestas:+$puestas, }$h";; esac
  subidas+=("$f")
done
[ $malos -eq 1 ] && lista_huecos

mover() {
  [ $usa_inbox -eq 1 ] || return 0
  mkdir -p "$INBOX/ya-subidas"
  for f in "${subidas[@]+"${subidas[@]}"}"; do
    nombre="$(basename "$f")"; d="$INBOX/ya-subidas/$nombre"; n=2
    while [ -e "$d" ]; do d="$INBOX/ya-subidas/${nombre%.*} ($n).${nombre##*.}"; n=$((n + 1)); done
    mv "$f" "$d"
  done
}

# 5. Nada nuevo
if [ -z "$puestas" ]; then mover; fin "No hay fotos nuevas para subir." 0; fi

# 6. Guardar y subir
identidad
respaldo_auto "Respaldo automático antes de subir fotos"
git -C "$REPO" add -A -- fotos-pagina && git -C "$REPO" commit -q -m "Fotos de la página: $puestas" || fin "No se pudo guardar el cambio en Git."
publicar

# 7. Las de la bandeja pasan a ya-subidas (no se borran)
mover
fin "Listo: $puestas. En unos 2 minutos se ven en su lugar en $SITE (puedes ver el avance en $ACTIONS)." 0
