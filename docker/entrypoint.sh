#!/bin/sh
# Starts the bridge, which starts and watches scsynth.
set -e
echo "GRV-8 local engine"
echo "  PulseAudio server: ${PULSE_SERVER:-<not set>}"
exec node /app/bridge/server.js
