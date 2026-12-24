// One AudioContext for the page, created and resumed inside a tap.
// iOS only lets audio start from a touchend/click handler, and it mutes Web
// Audio while the device is in silent mode unless the page declares itself
// as media playback, so both are handled here.

let ctx = null;
let silence = null;

// A short silent WAV. Looping it in an <audio> element moves iOS versions
// without navigator.audioSession onto the media channel, which ignores silent mode.
function silentWav() {
  const rate = 8000, n = rate / 4;
  const buf = new ArrayBuffer(44 + n * 2), v = new DataView(buf);
  const str = (o, s) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  str(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); str(8, 'WAVEfmt ');
  v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, rate, true); v.setUint32(28, rate * 2, true);
  v.setUint16(32, 2, true); v.setUint16(34, 16, true); str(36, 'data'); v.setUint32(40, n * 2, true);
  return URL.createObjectURL(new Blob([buf], { type: 'audio/wav' }));
}

function playback() {
  try {
    if (navigator.audioSession) { navigator.audioSession.type = 'playback'; return; }
  } catch { /* fall through to the audio element */ }
  if (!/iP(ad|hone|od)|Macintosh/.test(navigator.userAgent) || !('ontouchend' in document)) return;
  if (!silence) {
    silence = new Audio(silentWav());
    silence.loop = true;
    silence.setAttribute('playsinline', '');
  }
  silence.play().catch(() => {});
}

// Call from a touchend/click handler. Safe to call on every tap.
export function unlockAudio() {
  playback();
  if (!ctx || ctx.state === 'closed') {
    const AC = window.AudioContext || window.webkitAudioContext;
    ctx = new AC({ latencyHint: 'interactive', sampleRate: 48000 });
  }
  if (ctx.state !== 'running') ctx.resume().catch(() => {});
  return ctx;
}

export const audioContext = () => ctx;
export const audioRunning = () => ctx?.state === 'running';

// SuperSonic retires the worklet but does not close a context supplied by the host.
export function releaseAudio() {
  const old = ctx;
  ctx = null;
  silence?.pause();
  if (!old) return;
  old.onstatechange = null;
  if (old.state !== 'closed') old.close().catch(() => {});
}

// Keep trying on every tap until the context runs (and again if iOS
// interrupts it, e.g. after a call or switching apps).
export function installUnlock(onChange) {
  window.addEventListener('pagehide', (event) => {
    if (!event.persisted) releaseAudio();
  });
  const tap = () => { unlockAudio(); ctx.onstatechange ??= () => onChange?.(ctx.state); };
  for (const ev of ['touchend', 'click', 'keydown']) window.addEventListener(ev, tap, { capture: true, passive: true });
}
