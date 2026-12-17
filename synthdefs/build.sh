#!/usr/bin/env bash
# Compile synthdefs/groovebox.scd into web/public/synthdefs/*.scsyndef.
# Uses a local sclang when there is one, otherwise the Docker image.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
root="$(dirname "$here")"
out="$root/web/public/synthdefs/"
mkdir -p "$out"
if command -v sclang >/dev/null 2>&1; then
  log="$(QT_QPA_PLATFORM=offscreen QTWEBENGINE_CHROMIUM_FLAGS=--no-sandbox \
    sclang "$here/compile.scd" "$here/groovebox.scd" "$out" 2>&1)"
  grep -E '^(ERROR|wrote|DONE|FAILED)|line [0-9]+ char' <<<"$log" || true
  grep -q '^DONE' <<<"$log" || { echo "SynthDef build failed"; echo "$log" | sed -n '/ERROR/,+6p'; exit 1; }
else
  docker run --rm -v "$root:/work" --entrypoint sclang-compile groovebox-local \
    /work/synthdefs/compile.scd /work/synthdefs/groovebox.scd /work/web/public/synthdefs/
fi
ls -1 "$out"
