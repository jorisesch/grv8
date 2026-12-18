// Where MIDI comes from. Chrome (and Edge, Firefox) have Web MIDI. Safari and the web view inside
// the Mac and iPad apps do not, so there the app's native MidiBridge plugin (CoreMIDI) stands in
// and is wrapped to look like Web MIDI. Drivers only ever see the Web MIDI shape:
//   access.inputs / access.outputs: Map of ports { id, name, onmidimessage, send(bytes) }
//   access.onstatechange: called when a device is plugged in or out
//   access.sysexEnabled: whether SysEx (screens, colours) can be sent

import { nativeMidiAccess } from './native.js';

export function midiAvailable() {
  return !!(nativeBridge() || navigator.requestMIDIAccess);
}

function nativeBridge() {
  const cap = globalThis.Capacitor;
  return cap?.isNativePlatform?.() ? cap : null;
}

/** Resolves to a Web MIDI style access object, or null when this browser has no MIDI. */
export async function requestMidi() {
  const cap = nativeBridge();
  if (cap) {
    // The app loads no @capacitor/core, so there is no Capacitor.registerPlugin: the native side
    // puts each plugin straight on Capacitor.Plugins (list, send, addListener).
    const plugin = cap.Plugins?.MidiBridge ?? cap.registerPlugin?.('MidiBridge');
    if (!plugin) console.warn('MidiBridge plugin missing', Object.keys(cap.Plugins ?? {}));
    else {
      try { return await nativeMidiAccess(plugin); } catch (e) { console.warn('MidiBridge failed', e?.message ?? e); }
    }
  }
  if (!navigator.requestMIDIAccess) return null;
  try {
    // SysEx drives the keyboard's screen; Chrome asks once
    return await navigator.requestMIDIAccess({ sysex: true });
  } catch {
    try { return await navigator.requestMIDIAccess(); } catch { return null; }
  }
}
