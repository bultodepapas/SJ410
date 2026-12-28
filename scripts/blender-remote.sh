#!/usr/bin/env bash
# Ejecutar desde el Mac con el alias SSH blender-uranio de HomeLab.
# El CT 611 se enciende con "ssh vscode-uranio-jump pct start 611".
set -euo pipefail

if [[ $# -ne 3 || ! -f $1 || ! -f $2 || $2 != *.blend || -z $3 ]]; then
  echo "Uso: $0 script.py escena.blend directorio-de-salida" >&2
  exit 2
fi
script=$1
scene=$2
output=$3
mkdir -p -- "$output"
digest=$(shasum -a 256 < "$scene" | cut -d' ' -f1)
[[ $digest =~ ^[a-f0-9]{64}$ ]]
base=/srv/blender/sj413q
cache=$base/cache/$digest.blend
remote=(ssh -T -o BatchMode=yes -o ConnectTimeout=15 -o ServerAliveInterval=20 blender-uranio)

# Compartir solo la escena original. La publicación en caché es atómica.
status=$("${remote[@]}" "umask 077; mkdir -p $base/cache &&
  if test -f $cache && echo '$digest  $cache' | sha256sum --check --status; then
    echo ok
  else
    echo upload
  fi")
if [[ $status != ok ]]; then
  echo "Enviando ${scene##*/} a Uranio…" >&2
  "${remote[@]}" "set -eu
    umask 077
    tmp=\$(mktemp $base/cache/input.XXXXXXXX)
    trap 'rm -f -- \"\$tmp\"' EXIT
    cat > \"\$tmp\"
    echo \"$digest  \$tmp\" | sha256sum --check --status
    mv -- \"\$tmp\" $cache" < "$scene"
fi

# Solo extraer la salida tras completar la transferencia.
archive=$(mktemp "${TMPDIR:-/tmp}/sj413q.XXXXXXXX")
trap 'rm -f -- "$archive"' EXIT

# Cada ejecución tiene su propia copia de trabajo. Reservar stdout para el tar.
# No se suben las demás referencias ni se eliminan archivos del directorio local.
name=$(printf '%s' "${scene##*/}" | LC_ALL=C tr -c 'a-zA-Z0-9._-' '_')
"${remote[@]}" "set -eu
  umask 077
  job=\$(mktemp -d $base/job.XXXXXXXX)
  trap 'rm -r -- \"\$job\"' EXIT
  cd \"\$job\"
  cp --reflink=auto -- $cache ./$name
  cat > run.py
  mkdir out
  blender-render -b -t 4 --factory-startup --offline-mode --disable-autoexec --disable-depsgraph-on-file-load ./$name \
    --python-exit-code 1 -P run.py -- \"\$job/out\" >&2
  cd out
  find . -type f -print0 | tar -czf - --null -T -" < "$script" > "$archive"
tar -xzf "$archive" -C "$output"
