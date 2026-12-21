# GRV-8 on the iPad as an app

This folder wraps the built web app (`web/dist/`) in a native iPad app, so it starts from its own
icon, runs full screen, needs no internet, and plays through the silent switch. It uses
[Capacitor](https://capacitorjs.com) 8: the Xcode project is in `ios/`, and the web app is copied
into it on every build. Only the browser (WASM) engine works on the iPad.

On an iPad the app runs in landscape only: the instrument is laid out wide, and upright it left a third
of the screen empty. An iPhone keeps portrait.

You need a Mac with Xcode 15 or newer, Node 22 or newer, and a cable for the first install.
A free Apple ID is enough.

## First install

1. In Xcode: **Settings → Accounts → +** and sign in with your Apple ID.
2. Connect the iPad with a cable, unlock it and tap **Trust**.
3. In a terminal, from the repository: `./ipad/install.sh --open`. This builds everything and opens Xcode.
4. In Xcode click **App** in the left column, then **Signing & Capabilities**. Tick
   **Automatically manage signing** and choose your name (Personal Team) as the team. If Xcode
   says the bundle identifier is not available, change `local.grv8.groovebox` to something of your
   own, such as `com.yourname.grv8`.
5. In the bar at the top, choose **GRV-8** as the scheme and your iPad next to it, then press **Run** (the triangle).
6. The first time, the iPad refuses to open the app. On the iPad go to
   **Settings → General → VPN & Device Management**, tap your Apple ID and **Trust**. On iOS 16 or
   newer also switch on **Settings → Privacy & Security → Developer Mode** (the iPad restarts once).

The script ends with a RESULT line that says what happened: INSTALLED on which iPad, BUILT ONLY
(no iPad was connected, so nothing was installed), or what failed and what to do next.

## On an iPhone

The same app installs on an iPhone: connect the iPhone instead of the iPad and follow the same
steps (choose the iPhone in Xcode's top bar the first time). GRV-8 shows its phone layout there,
which is for playing only (no editing). `./ipad/install.sh` installs on whichever of the two is connected; with
both connected, pick one with `IPAD=<identifier> ./ipad/install.sh`.

## On the Mac

The same app runs on a Mac with Apple silicon (M1 or newer) as an iPad app. In Xcode, choose
**My Mac (Designed for iPad)** in the bar at the top instead of the iPad and press **Run**. It
opens in its own window with MIDI controllers working (Safari cannot do that). Keep it in the Dock
to start it from there. The same 7-day signing rule applies; press Run again when it expires.
On a Mac with an Intel chip, use Chrome instead.

## MIDI controllers

The web view inside the app has no Web MIDI, so the app brings its own: `ios/App/App/MidiBridge.swift`
reads and writes MIDI through CoreMIDI and hands it to the web app, which treats it exactly like
Web MIDI in Chrome. Plug a Novation Launchkey MK4 into the iPad (USB-C, or a USB camera adapter)
or the Mac, and it lights up after power on. No setting or permission is needed.

## Every 7 days

Apps signed with a free Apple ID stop opening after 7 days. Your songs stay on the iPad; the app
only needs signing again. With the iPad connected (or on the same Wi-Fi after you ticked
**Connect via network** for it in Xcode's Devices window):

```sh
./ipad/install.sh
```

It rebuilds, signs with the team you picked and installs over the old copy. A paid Apple
Developer account makes that a year instead of 7 days. The Safari route in the main README
(**Share → Add to Home Screen**) never expires, but needs the app hosted somewhere with HTTPS.

## Notes

* **SAVE** opens the share sheet (Save to Files, AirDrop); **LOAD** opens the Files picker.
* After changing the web app, run `./ipad/install.sh` again.
* This wrapper was generated and checked on Linux, where Xcode does not run: the first build on
  a Mac is the real test. If Xcode reports a problem, the message is the thing to send back.
