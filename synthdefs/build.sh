#!/usr/bin/env bash
# Compile synthdefs/groovebox.scd into web/public/synthdefs/*.scsyndef.
# Needs SuperCollider's sclang (developer tool; the app itself never runs it).
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
root="$(dirname "$here")"
out="$root/web/public/synthdefs/"
mkdir -p "$out"
command -v sclang >/dev/null 2>&1 || { echo "sclang not found: install SuperCollider"; exit 1; }
log="$(QT_QPA_PLATFORM=offscreen QTWEBENGINE_CHROMIUM_FLAGS=--no-sandbox \
    sclang "$here/compile.scd" "$here/groovebox.scd" "$out" 2>&1)"
grep -E '^(ERROR|wrote|DONE|FAILED)|line [0-9]+ char' <<<"$log" || true
grep -q '^DONE' <<<"$log" || { echo "SynthDef build failed"; echo "$log" | sed -n '/ERROR/,+6p'; exit 1; }
ls -1 "$out"
