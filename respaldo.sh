#!/usr/bin/env bash
# Guarda AHORA una copia de seguridad de la web de MetamorFlor. Solo necesita Git.
# Crea un respaldo en GitHub (se puede volver a él con restaurar-version.sh)
# y deja un ZIP en la carpeta MetamorFlor-respaldos, junto a MetamorFlor-web.
# Uso: bash respaldo.sh                      -> "Respaldo manual"
#      bash respaldo.sh "antes del banner"   -> "Respaldo manual: antes del banner"
set -u

REPO="${METAMORFLOR_REPO:-$HOME/MetamorFlor-web}"
REMOTE="${METAMORFLOR_REMOTE:-https://github.com/folgmateo/propuesta-metamorflor-nueva.git}"
RESPALDOS="$(dirname "$REPO")/MetamorFlor-respaldos"

pausa() { if [ -t 0 ]; then echo; read -r -p "Pulsa Enter para cerrar..." _; fi; }
fin() { echo; echo "$1"; pausa; exit "${2:-1}"; }
login() { grep -qiE "authentication|could not read username|403|denied|terminal prompts disabled" <<<"$1"; }
MSG_LOGIN="GitHub necesita que inicies sesión. En Windows se abre una ventana para entrar con tu cuenta de GitHub; acéptala y vuelve a intentarlo."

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

# Crea el tag anotado respaldo-AAAA-MM-DD-HHMM (o -2, -3...) en HEAD con el mensaje $1. Deja el nombre en RESPALDO.
crear_respaldo() {
  local base n=2
  base="respaldo-$(date +%Y-%m-%d-%H%M)"; RESPALDO="$base"
  while git -C "$REPO" rev-parse -q --verify "refs/tags/$RESPALDO" >/dev/null; do RESPALDO="$base-$n"; n=$((n + 1)); done
  git -C "$REPO" tag -a "$RESPALDO" -m "$1" HEAD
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

pendientes=$(git -C "$REPO" rev-list --count "@{u}..HEAD" 2>/dev/null || echo 0)
if [ "$pendientes" -gt 0 ]; then
  echo "Quedaron cambios sin subir de una vez anterior; subiéndolos ..."
  publicar
  echo "Cambios pendientes subidos."
fi

# 3. Respaldo en GitHub
mensaje="Respaldo manual"
[ -n "$*" ] && mensaje="Respaldo manual: $*"
identidad
crear_respaldo "$mensaje" || fin "No se pudo crear el respaldo."
if out=$(git -C "$REPO" push -q origin "refs/tags/$RESPALDO" 2>&1); then
  echo "Respaldo guardado en GitHub: $RESPALDO"
else
  echo "$out"
  if login "$out"; then echo "$MSG_LOGIN"; fi
  echo "Aviso: el respaldo $RESPALDO quedó guardado solo en esta computadora (no se pudo subir a GitHub)."
fi

# 4. ZIP local
zip="$RESPALDOS/metamorflor-${RESPALDO#respaldo-}.zip"
if mkdir -p "$RESPALDOS" && git -C "$REPO" archive --format=zip -o "$zip" HEAD; then
  echo "Copia en ZIP: $zip"
else
  echo "Aviso: no se pudo crear el ZIP en $RESPALDOS."
fi

fin "Listo: respaldo \"$RESPALDO\" ($mensaje).
Para volver a esta versión abre restaurar-version y elige \"$RESPALDO\" de la lista." 0
