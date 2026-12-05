#!/usr/bin/env bash
# Sube fotos a la galería de MetamorFlor (carpeta fotos-galeria). Solo necesita Git.
# Para las fotos fijas de la página (banner, vino1...) usa subir-fotos-pagina.sh.
# Uso: arrastra fotos o carpetas sobre este archivo, o pon las fotos en
#      ~/MetamorFlor-fotos-para-subir y ejecútalo sin nada.
#      Para quitar una foto:  ./subir-fotos.sh --quitar "nombre.jpg"
set -u

REPO="${METAMORFLOR_REPO:-$HOME/MetamorFlor-web}"
REMOTE="${METAMORFLOR_REMOTE:-https://github.com/folgmateo/propuesta-metamorflor-nueva.git}"
INBOX="$(dirname "$REPO")/MetamorFlor-fotos-para-subir"
SITE="https://folgmateo.github.io/propuesta-metamorflor-nueva/"
ACTIONS="https://github.com/folgmateo/propuesta-metamorflor-nueva/actions"
MAX=$((95 * 1024 * 1024))

pausa() { if [ -t 0 ]; then echo; read -r -p "Pulsa Enter para cerrar..." _; fi; }
fin() { echo; echo "$1"; pausa; exit "${2:-1}"; }
es_imagen() { # bash 3.2 de Mac: sin ${x,,}
  case "$(printf '%s' "$1" | tr '[:upper:]' '[:lower:]')" in *.jpg|*.jpeg|*.png|*.heic|*.heif|*.webp) return 0;; esac
  return 1
}

publicar() { # $1 = mensaje del commit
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
mkdir -p "$REPO/fotos-galeria"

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

# Modo quitar
if [ "${1:-}" = "--quitar" ]; then
  [ -n "${2:-}" ] || fin "Escribe el nombre de la foto a quitar, por ejemplo: ./subir-fotos.sh --quitar \"ramo.jpg\""
  nombre="$(basename "$2")"
  [ -f "$REPO/fotos-galeria/$nombre" ] || fin "No hay ninguna foto llamada \"$nombre\" en la galería."
  identidad
  respaldo_auto "Respaldo automático antes de quitar una foto"
  git -C "$REPO" rm -q -- "fotos-galeria/$nombre" && git -C "$REPO" commit -q -m "Fotos: quitar $nombre" || fin "No se pudo quitar la foto."
  publicar
  fin "Listo: \"$nombre\" quitada. En unos 2 minutos desaparece de $SITE (puedes ver el avance en $ACTIONS)." 0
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
    fin "La carpeta $INBOX está vacía: pon tus fotos aquí y vuelve a abrir subir-fotos." 0
  fi
fi

# 4. Copiar a fotos-galeria/
nuevas=0
subidas=()
for f in "${fuentes[@]+"${fuentes[@]}"}"; do
  nombre="$(basename "$f")"
  if ! es_imagen "$f"; then echo "Se ignora \"$nombre\" (no es una foto JPG, PNG, HEIC o WEBP)."; continue; fi
  if [ "$(wc -c <"$f")" -gt "$MAX" ]; then echo "Se omite \"$nombre\": pesa más de 95 MB (GitHub no la acepta)."; continue; fi
  dest="$REPO/fotos-galeria/$nombre"
  base="${nombre%.*}"; ext="${nombre##*.}"; n=2; ya=0
  while [ -e "$dest" ]; do
    if cmp -s "$f" "$dest"; then ya=1; break; fi
    dest="$REPO/fotos-galeria/$base ($n).$ext"; n=$((n + 1))
  done
  if [ $ya -eq 1 ]; then echo "\"$nombre\" ya estaba subida."; subidas+=("$f"); continue; fi
  cp "$f" "$dest" || { echo "No se pudo copiar \"$nombre\"."; continue; }
  echo "Agregada: $(basename "$dest")"
  nuevas=$((nuevas + 1))
  subidas+=("$f")
done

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
if [ $nuevas -eq 0 ]; then mover; fin "No hay fotos nuevas para subir." 0; fi

# 6. Guardar y subir
identidad
respaldo_auto "Respaldo automático antes de subir fotos"
git -C "$REPO" add -- fotos-galeria && git -C "$REPO" commit -q -m "Fotos: $nuevas nuevas" || fin "No se pudo guardar el cambio en Git."
publicar

# 7 y 8
mover
fin "Listo: $nuevas fotos subidas. En unos 2 minutos aparecen en $SITE (puedes ver el avance en $ACTIONS)." 0
