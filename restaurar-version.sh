#!/usr/bin/env bash
# Vuelve las FOTOS de la web de MetamorFlor (galería y fotos de la página) a una versión anterior.
# No borra historia: crea un cambio nuevo, y antes guarda un respaldo para poder deshacerlo.
# Uso: bash restaurar-version.sh              -> elige de una lista
#      bash restaurar-version.sh --deshacer   -> deshace la última restauración
#      bash restaurar-version.sh --todo       -> restaura también el diseño (todo el código)
set -u

REPO="${METAMORFLOR_REPO:-$HOME/MetamorFlor-web}"
REMOTE="${METAMORFLOR_REMOTE:-https://github.com/folgmateo/propuesta-metamorflor-nueva.git}"
SITE="https://folgmateo.github.io/propuesta-metamorflor-nueva/"
ACTIONS="https://github.com/folgmateo/propuesta-metamorflor-nueva/actions"
ROBOT="github-actions[bot]"
RUTAS="fotos-galeria fotos-pagina"
TAB="$(printf '\t')"

pausa() { if [ -t 0 ]; then echo; read -r -p "Pulsa Enter para cerrar..." _; fi; }
fin() { echo; echo "$1"; pausa; exit "${2:-1}"; }
login() { grep -qiE "authentication|could not read username|403|denied|terminal prompts disabled" <<<"$1"; }
MSG_LOGIN="GitHub necesita que inicies sesión. En Windows se abre una ventana para entrar con tu cuenta de GitHub; acéptala y vuelve a intentarlo."
es_si() { [ "$(printf '%s' "$1" | tr '[:lower:]' '[:upper:]')" = "SI" ]; }

publicar() {
  local out
  if out=$(git -C "$REPO" push 2>&1); then return 0; fi
  if login "$out"; then echo "$out"; fin "$MSG_LOGIN"; fi
  echo "El primer intento de subir falló; se reintenta..."
  if git -C "$REPO" pull --rebase --autostash && git -C "$REPO" push; then return 0; fi
  fin "No se pudo subir a GitHub. Revisa tu conexión a internet y vuelve a intentarlo."
}

identidad() {
  [ -n "$(git -C "$REPO" config user.name)" ] || git -C "$REPO" config user.name "Mateo Folgar"
  [ -n "$(git -C "$REPO" config user.email)" ] || git -C "$REPO" config user.email "folgmateo@users.noreply.github.com"
}

crear_respaldo() {
  local base n=2
  base="respaldo-$(date +%Y-%m-%d-%H%M)"; RESPALDO="$base"
  while git -C "$REPO" rev-parse -q --verify "refs/tags/$RESPALDO" >/dev/null; do RESPALDO="$base-$n"; n=$((n + 1)); done
  git -C "$REPO" tag -a "$RESPALDO" -m "$1" HEAD
}

# Deja en el índice y en la carpeta las $RUTAS exactamente como en $REF
restaurar() {
  local p
  git -C "$REPO" rm -rq --ignore-unmatch -- $RUTAS || return 1
  for p in $RUTAS; do
    # "$REF:" (sin ruta) es la raíz, para el modo --todo (RUTAS=".")
    if git -C "$REPO" cat-file -e "$REF:${p#.}" 2>/dev/null; then
      git -C "$REPO" checkout "$REF" -- "$p" || return 1
    fi
  done
}

# Argumentos
TODO=0; DESHACER=0
for a in "$@"; do
  case "$a" in
    --todo) TODO=1;;
    --deshacer) DESHACER=1;;
    *) fin "No entiendo \"$a\". Usa: bash restaurar-version.sh  (o con --deshacer, o con --todo)";;
  esac
done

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
git -C "$REPO" fetch -q --tags origin 2>/dev/null # respaldos hechos desde otra computadora

pendientes=$(git -C "$REPO" rev-list --count "@{u}..HEAD" 2>/dev/null || echo 0)
if [ "$pendientes" -gt 0 ]; then
  echo "Quedaron cambios sin subir de una vez anterior; subiéndolos ..."
  publicar
  echo "Cambios pendientes subidos."
fi

# 3. Qué versión
if [ $DESHACER -eq 1 ]; then
  REF=""
  while IFS="$TAB" read -r asunto ref fecha; do
    case "$asunto" in "Antes de restaurar"*) REF="$ref"; break;; esac
  done < <(git -C "$REPO" for-each-ref --sort=-refname --sort=-creatordate \
    --format="%(contents:subject)%09%(refname:short)%09%(creatordate:format-local:%Y-%m-%d %H:%M)" "refs/tags/respaldo-*")
  [ -n "$REF" ] || fin "No hay ninguna restauración para deshacer." 0
  case "$asunto" in *"(todo)") TODO=1;; esac
  ETIQ="$REF"
  echo
  echo "Se va a deshacer la última restauración: la web vuelve a como estaba el $fecha ($REF)."
else
  refs=(); n=0
  echo
  echo "Respaldos:"
  while IFS="$TAB" read -r ref fecha asunto; do
    n=$((n + 1)); refs[$n]="$ref"; fechas[$n]="$fecha"
    printf '  %d) %s  %s  - %s\n' "$n" "$fecha" "$ref" "$asunto"
  done < <(git -C "$REPO" for-each-ref --sort=-refname --sort=-creatordate --count=15 \
    --format="%(refname:short)%09%(creatordate:format-local:%Y-%m-%d %H:%M)%09%(contents:subject)" "refs/tags/respaldo-*")
  [ $n -eq 0 ] && echo "  (todavía no hay respaldos)"
  echo
  echo "Cambios recientes:"
  actual=$(git -C "$REPO" rev-parse HEAD)
  while IFS="$TAB" read -r ref fecha autor asunto; do
    n=$((n + 1)); refs[$n]="$ref"; fechas[$n]="$fecha"
    linea="$asunto"
    [ "$autor" = "$ROBOT" ] && linea="(robot de fotos) $linea"
    [ "$ref" = "$actual" ] && linea="$linea  (versión actual)"
    printf '  %d) %s  %s\n' "$n" "$fecha" "$linea"
  done < <(git -C "$REPO" log -15 --date="format-local:%Y-%m-%d %H:%M" --format="%H%x09%ad%x09%an%x09%s" HEAD)

  echo
  read -r -p "Escribe el número de la versión (Enter o 0 = cancelar): " elec || elec=""
  case "$elec" in ""|0) fin "Cancelado: no se cambió nada." 0;; *[!0-9]*) fin "\"$elec\" no es un número de la lista. No se cambió nada.";; esac
  elec=$((10#$elec))
  [ "$elec" -ge 1 ] && [ "$elec" -le $n ] || fin "$elec no está en la lista. No se cambió nada."
  REF="${refs[$elec]}"
  case "$REF" in
    respaldo-*) ETIQ="$REF"; echo; echo "Elegiste el respaldo $REF (${fechas[$elec]}).";;
    *) ETIQ="${REF:0:7} del ${fechas[$elec]}"; echo; echo "Elegiste la versión del ${fechas[$elec]}.";;
  esac
fi

if [ $TODO -eq 1 ]; then
  RUTAS="."
  echo "ATENCIÓN: se restaura TODO. Las fotos y también el diseño de la web vuelven a esa versión."
else
  echo "Solo se cambian las FOTOS (galería y fotos de la página); el diseño de la web no se toca."
fi
echo "Nada se borra de forma definitiva: puedes deshacer."
read -r -p "Para continuar escribe SI y pulsa Enter (cualquier otra cosa cancela): " ok || ok=""
es_si "$ok" || fin "Cancelado: no se cambió nada." 0
if [ $TODO -eq 1 ]; then
  read -r -p "¿Seguro? El diseño de la web también vuelve atrás. Escribe SI otra vez: " ok || ok=""
  es_si "$ok" || fin "Cancelado: no se cambió nada." 0
fi

# 4. ¿Hay algo que cambiar?
git -C "$REPO" diff --quiet HEAD "$REF" -- $RUTAS && fin "Esa versión ya es la actual. No se cambió nada." 0

# 5. Respaldo del estado actual (lo que permite deshacer)
identidad
marca=""; [ $TODO -eq 1 ] && marca=" (todo)"
crear_respaldo "Antes de restaurar $ETIQ$marca" || fin "No se pudo crear el respaldo de seguridad; no se cambió nada."
if out=$(git -C "$REPO" push -q origin "refs/tags/$RESPALDO" 2>&1); then
  echo "Respaldo guardado: $RESPALDO"
else
  echo "$out"
  if login "$out"; then fin "$MSG_LOGIN No se cambió nada."; fi
  echo "Aviso: el respaldo $RESPALDO quedó solo en esta computadora (no se pudo subir a GitHub)."
fi

# 6. Restaurar y subir. Si GitHub tiene algo más nuevo (por ejemplo el robot de fotos), se rehace encima.
for intento in 1 2; do
  restaurar || fin "No se pudo restaurar esa versión. Avísale a Mateo."
  git -C "$REPO" diff --cached --quiet && fin "Esa versión ya es la actual. No se cambió nada." 0
  git -C "$REPO" commit -q -m "Restaurar versión $ETIQ" || fin "No se pudo guardar el cambio en Git."
  if out=$(git -C "$REPO" push 2>&1); then break; fi
  if login "$out"; then echo "$out"; fin "$MSG_LOGIN"; fi
  if [ $intento -eq 2 ] || ! git -C "$REPO" fetch -q origin || ! git -C "$REPO" reset -q --keep "@{u}"; then
    echo "$out"
    fin "No se pudo subir a GitHub. Revisa tu conexión a internet y vuelve a intentarlo. El cambio quedó guardado en $REPO y se subirá la próxima vez."
  fi
  echo "El primer intento de subir falló; se reintenta..."
done

fin "Listo. En unos 2 minutos la web muestra esa versión: $SITE (puedes ver el avance en $ACTIONS).
Si quieres deshacerlo: bash restaurar-version.sh --deshacer" 0
