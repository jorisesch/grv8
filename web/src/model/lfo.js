// LFOs: two per track, in time with the tempo. In the engine each one is a
// small synth writing to a control bus that the track's notes read, so a note
// keeps moving while it sounds (see gb_lfo and lfoSlots below). Level and
// transpose can't be read from a bus (they are worked out per note), so for
// those, and without an engine, each note takes the LFO's value at its start
// (applyLfos). A step's own lock still wins over the LFO.

import { paramToUnit, trackParamSpecs, unitToParam } from './machines.js';

export const LFO_WAVES = ['SIN', 'TRI', 'SAW', 'SQR', 'RND'];
/** Cycle lengths in steps (16 steps = one bar). */
export const LFO_RATES = [1, 2, 3, 4, 6, 8, 12, 16, 24, 32, 48, 64, 96, 128, 256];

export function makeLfo() { return { dest: null, wave: 0, rate: 16, depth: 0.5 }; }

export function rateLabel(steps) {
  if (steps % 16 === 0) return `${steps / 16} BAR`;
  return `${steps} ST`;
}

function hash(n) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

/** The LFO's value in -1..1 at a position counted in steps. */
export function lfoValue(lfo, pos, seed = 0) {
  const rate = Math.max(1, lfo.rate ?? 16);
  const ph = (((pos / rate) % 1) + 1) % 1;
  switch (LFO_WAVES[lfo.wave ?? 0]) {
    case 'TRI': return ph < 0.5 ? ph * 4 - 1 : 3 - ph * 4;
    case 'SAW': return ph * 2 - 1;
    case 'SQR': return ph < 0.5 ? 1 : -1;
    case 'RND': return hash(Math.floor(pos / rate) + seed * 17.3) * 2 - 1;
    default: return Math.sin(ph * 2 * Math.PI);
  }
}

/**
 * Applies a track's LFOs at a step position. Returns { params, mix } with the
 * moved values; the track itself is not changed. Depth 1 covers half the
 * control's range each way.
 */
export function applyLfos(track, pos, seed = 0, skip = null) {
  const params = { ...track.params };
  const mix = { ...track.mix };
  const specs = trackParamSpecs(track.machine);
  (track.lfos ?? []).forEach((lfo, n) => {
    if (!lfo?.dest || !lfo.depth || skip?.[lfo.dest] != null) return;
    const spec = specs.find((s) => s.key === lfo.dest);
    if (!spec) return;
    const target = lfo.dest in params ? params : mix;
    const base = target[lfo.dest] ?? spec.def;
    const u = paramToUnit(spec, base) + lfoValue(lfo, pos, seed + n) * lfo.depth * 0.5;
    target[lfo.dest] = unitToParam(spec, u);
  });
  return { params, mix };
}

/** Controls that are worked out per note in the page, so an LFO on them is sampled at the note's start. */
const PER_NOTE = new Set(['amp', 'transpose']);

/**
 * What the engine's LFO synths need for one track: one entry per active LFO
 * that can run in the engine, [{ n, dest, base, depth, lo, hi, curve, freq, wave }].
 * base is the control's own setting in 0..1, freq is in Hz at this tempo.
 */
export function lfoSlots(track, stepDur) {
  const specs = trackParamSpecs(track.machine);
  const out = [];
  (track.lfos ?? []).forEach((lfo, n) => {
    if (!lfo?.dest || !lfo.depth || PER_NOTE.has(lfo.dest)) return;
    const spec = specs.find((s) => s.key === lfo.dest);
    if (!spec) return;
    const value = (lfo.dest in track.params ? track.params : track.mix)[lfo.dest] ?? spec.def;
    out.push({
      n, dest: lfo.dest, base: paramToUnit(spec, value), depth: lfo.depth, lo: spec.min, hi: spec.max,
      curve: spec.curve === 'exp' ? 1 : 0, freq: 1 / (Math.max(1, lfo.rate ?? 16) * stepDur), wave: lfo.wave ?? 0,
    });
  });
  return out;
}

/** The value an LFO is giving its control right now, in the control's own units. */
export function lfoNow(track, n, pos, seed = 0) {
  const lfo = track.lfos?.[n];
  const spec = trackParamSpecs(track.machine).find((s) => s.key === lfo?.dest);
  if (!spec) return null;
  const value = (lfo.dest in track.params ? track.params : track.mix)[lfo.dest] ?? spec.def;
  return unitToParam(spec, paramToUnit(spec, value) + lfoValue(lfo, pos, seed + n) * (lfo.depth ?? 0) * 0.5);
}
