#!/usr/bin/env bash
# Builds GRV-8 and puts it on the iPad or iPhone that is connected. Run it again whenever the app says it
# is no longer available (a free Apple ID signs apps for 7 days) or after
# changing the web app. Needs a Mac with Xcode 15 or newer and Node 22 or newer.
#
#   ./ipad/install.sh          build the web app, refresh the Xcode project, build and install
#   ./ipad/install.sh --open   same refresh, then open Xcode instead (use this the first time)
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
root="$(dirname "$here")"

echo "== building the web app"
(cd "$root/web" && npm install --no-audit --no-fund && npm run build)

echo "== copying it into the iPad project"
(cd "$here" && npm install --no-audit --no-fund && npx cap sync ios)
# The offline service worker and the web manifest are for the Safari route; the app shell does not use them.
rm -f "$here/ios/App/App/public/sw.js" "$here/ios/App/App/public/manifest.webmanifest"

if [[ "${1:-}" == "--open" ]]; then
  (cd "$here" && npx cap open ios)
  echo "Xcode is open. Pick your team under Signing & Capabilities, choose your iPad or iPhone at the top, press Run."
  exit 0
fi

proj="$here/ios/App/App.xcodeproj"
team="${DEVELOPMENT_TEAM:-$(sed -n 's/.*DEVELOPMENT_TEAM = \([A-Z0-9]*\);.*/\1/p' "$proj/project.pbxproj" | head -1)}"
if [[ -z "$team" ]]; then
  echo "No signing team yet. Run ./ipad/install.sh --open once and pick your team in Xcode."
  exit 1
fi

# Find a connected iPad or iPhone. devicectl also lists devices it has merely seen before ("unavailable"),
# so read its JSON and keep only one whose connection is up.
device="${IPAD:-}"
device_name="${IPAD:-}"
if [[ -z "$device" ]]; then
  list="$(mktemp)"
  xcrun devicectl list devices --json-output "$list" >/dev/null 2>&1 || true
  found="$(/usr/bin/python3 - "$list" <<'PY' 2>/dev/null || true
import json, sys
try:
    devices = json.load(open(sys.argv[1]))["result"]["devices"]
except Exception:
    devices = []
for d in devices:
    hw = d.get("hardwareProperties", {})
    conn = d.get("connectionProperties", {})
    kind = (hw.get("deviceType") or hw.get("productType") or "")
    if "iPad" not in kind and "iPhone" not in kind:
        continue
    if conn.get("tunnelState") in ("unavailable", None) and not conn.get("transportType"):
        continue
    name = d.get("deviceProperties", {}).get("name", kind)
    how = {"wired": "cable", "localNetwork": "Wi-Fi"}.get(conn.get("transportType"), "network")
    print(d.get("identifier", "") + "\t" + name + " (" + how + ")")
    break
PY
)"
  rm -f "$list"
  device="${found%%$'\t'*}"
  device_name="${found#*$'\t'}"
fi

echo "== building and signing (team $team)"
build="$here/build"
xcodebuild -project "$proj" -scheme GRV-8 -configuration Debug \
  -destination "generic/platform=iOS" -derivedDataPath "$build" \
  -allowProvisioningUpdates DEVELOPMENT_TEAM="$team" build | tail -3
app="$build/Build/Products/Debug-iphoneos/GRV-8.app"
if [[ ! -d "$app" ]]; then
  echo
  echo "RESULT: the build failed, nothing was installed. Scroll up for the Xcode error."
  exit 1
fi

if [[ -z "$device" ]]; then
  echo
  echo "RESULT: BUILT ONLY. Nothing was installed, because no iPad or iPhone is connected."
  echo "Next: plug it in with a cable, unlock it, tap Trust if it asks, and run ./ipad/install.sh again."
  echo "(To pick a device yourself: IPAD=<identifier from 'xcrun devicectl list devices'> ./ipad/install.sh)"
  exit 2
fi

echo "== installing on $device_name"
if ! xcrun devicectl device install app --device "$device" "$app"; then
  echo
  echo "RESULT: BUILT, BUT NOT INSTALLED. The install on $device_name failed."
  echo "Next: unlock it, keep it awake, check the cable, and run ./ipad/install.sh again."
  exit 1
fi
echo
echo "RESULT: INSTALLED on $device_name. GRV-8 is good for another 7 days."
echo "First time only: on the device open Settings > General > VPN & Device Management and trust your Apple ID."
