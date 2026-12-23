// The built-in samples: rendered WAVs (see synthdefs/samples.scd), packed into
// samples.json at build in SMPL knob order. Each engine puts sample i into buffer
// SAMPLE_BUF + i, where gb_smp looks for it.

import { b64 } from '../model/synthdef.js';

export const SAMPLE_BUF = 200;

// Custom SynthDefs may read a sample buffer even without an SMPL track.
export function usesSamples(project) {
  return project.tracks.some((track) => track.machine === 'smp')
    || !!project.synths?.length;
}

let cache = null;
/** [{ name, bytes }] in knob order, fetched once. */
export function fetchSamples() {
  cache ??= (async () => {
    const res = await fetch(new URL('samples.json', document.baseURI));
    if (!res.ok) throw new Error('could not load the samples');
    const list = await res.json();
    return list.map(({ name, wav }) => ({ name, bytes: b64.decode(wav) }));
  })();
  return cache;
}

/** Reads a 16-bit PCM WAV into { rate, data: Float32Array } (first channel only). */
export function parseWav(bytes) {
  const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const tag = (o) => String.fromCharCode(...bytes.subarray(o, o + 4));
  if (tag(0) !== 'RIFF' || tag(8) !== 'WAVE') throw new Error('not a WAV file');
  let o = 12, rate = 48000, chans = 1, bits = 16;
  while (o + 8 <= bytes.length) {
    const id = tag(o), size = dv.getUint32(o + 4, true);
    if (id === 'fmt ') {
      chans = dv.getUint16(o + 10, true);
      rate = dv.getUint32(o + 12, true);
      bits = dv.getUint16(o + 22, true);
    } else if (id === 'data') {
      if (bits !== 16) throw new Error('only 16-bit WAV is supported');
      const n = Math.floor(size / 2 / chans);
      const data = new Float32Array(n);
      for (let i = 0; i < n; i++) data[i] = dv.getInt16(o + 8 + i * 2 * chans, true) / 32768;
      return { rate, data };
    }
    o += 8 + size + (size & 1);
  }
  throw new Error('WAV has no data');
}

/** Linear resample, good enough for one-shots heading into a sampler. */
export function resample(data, from, to) {
  if (from === to) return data;
  const n = Math.max(1, Math.round((data.length * to) / from));
  const out = new Float32Array(n);
  const step = from / to;
  for (let i = 0; i < n; i++) {
    const x = i * step, k = Math.floor(x), t = x - k;
    out[i] = (data[k] ?? 0) * (1 - t) + (data[k + 1] ?? data[k] ?? 0) * t;
  }
  return out;
}
