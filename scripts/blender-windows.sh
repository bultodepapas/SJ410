#!/usr/bin/env bash
# Misma interfaz que blender-remote.sh, con el alias SSH devil de HomeLab.
set -euo pipefail

if [[ $# -ne 3 || ! -f $1 || ! -f $2 || ( $2 != *.blend && $2 != *.glb.gz ) || -z $3 ]]; then
  echo "Uso: $0 script.py escena.blend|escena.glb.gz directorio-de-salida" >&2
  exit 2
fi
script=$1
scene=$2
output=$3
mkdir -p -- "$output"
digest=$(shasum -a 256 < "$scene" | cut -d' ' -f1)
[[ $digest =~ ^[a-f0-9]{64}$ ]]
base=.cache/sj413q
cache=$base/$digest.blend
name=$(basename "$scene" | LC_ALL=C tr -dc 'a-zA-Z0-9._-')
startup="'./$name'"
input=''
if [[ $scene == *.glb.gz ]]; then
  cache=$base/$digest.glb.gz
  startup=''
  input="'./$name'"
fi
options=(-o BatchMode=yes -o ConnectTimeout=15 -o ServerAliveInterval=20)

windows_command() {
  ssh -T "${options[@]}" devil \
    "powershell.exe -NoProfile -NonInteractive -Command \"\$ErrorActionPreference='Stop'; $1\""
}

archive=$(mktemp "${TMPDIR:-/tmp}/sj413q.XXXXXXXX")
job=$base/${archive##*/}
trap 'rm -f -- "$archive"' EXIT
windows_command "New-Item -ItemType Directory -Path '$job/out' | Out-Null"
cleanup_job() {
  rm -f -- "$archive"
  windows_command "Remove-Item -LiteralPath '$job' -Recurse -Force"
}
trap cleanup_job EXIT

# Guardar solo la escena original en la caché, tras comprobar su SHA-256.
status=$(windows_command "if ((Test-Path '$cache') -and (Get-FileHash '$cache').Hash -eq '$digest') { 'ok' }" | tr -d '\r')
if [[ $status != ok ]]; then
  echo "Enviando $name a Windows…" >&2
  scp "${options[@]}" "$scene" "devil:$job/source.blend"
  windows_command "if ((Get-FileHash '$job/source.blend').Hash -ne '$digest') { throw 'SHA-256 incorrecto' }; \
    Move-Item -Force -LiteralPath '$job/source.blend' -Destination '$cache'"
fi

# Ejecutar sobre una copia aislada. Descargar la salida solo tras un cierre normal.
scp "${options[@]}" "$script" "devil:$job/run.py"
windows_command "Copy-Item -LiteralPath '$cache' -Destination '$job/$name'; \
  Set-Location '$job'; \
  \$out = (Resolve-Path out).Path; \
  & 'C:\Program Files\Blender Foundation\Blender 5.3\blender.exe' -b -t 4 \
    --factory-startup --offline-mode --disable-autoexec --disable-depsgraph-on-file-load $startup --python-exit-code 1 -P run.py -- $input \$out; \
  if (\$LASTEXITCODE) { exit \$LASTEXITCODE }; \
  tar.exe -czf result.tar.gz -C out .; exit \$LASTEXITCODE"
scp "${options[@]}" "devil:$job/result.tar.gz" "$archive"
tar -xzf "$archive" -C "$output"
