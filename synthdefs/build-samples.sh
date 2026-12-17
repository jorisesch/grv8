#!/usr/bin/env bash
# Render synthdefs/samples.scd into web/public/samples/*.wav (needs a local sclang and python3).
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
out="$(dirname "$here")/web/public/samples"
mkdir -p "$out"
QT_QPA_PLATFORM=offscreen QTWEBENGINE_CHROMIUM_FLAGS=--no-sandbox sclang "$here/samples.scd" "$out/" | grep -E '^(ERROR|wrote|DONE)' || true
python3 "$here/trim-samples.py" "$out"
