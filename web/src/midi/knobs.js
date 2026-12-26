// The sound knobs of a track on MIDI out, sent along with its notes as control changes.
//
// The GRV8 SYN listens to these (engine/synth/midi.cpp in its repository). CC 102 to 110 say how
// far a step's own value or an LFO is from where the track's knob stands, with 64 for no
// difference: the synth keeps its own patch and moves it as far as the song moves GRV8's sound.
// 111 and 112 are the LOWPASS and HIGHPASS of the FX page as they are, from 0 to 127 over the knob.
// The numbers have no meaning in the MIDI standard, so other synths leave them alone.

import { applyLfos } from '../model/lfo.js';
import { FX_PARAMS, paramToUnit, trackParamSpecs } from '../model/machines.js';

const ratio = (steps) => (v, own) => 64 + steps * Math.log2(v / own);
const plain = (v, own) => 64 + 63 * (v - own);
const place = (key) => {
  const spec = FX_PARAMS.find((s) => s.key === key);
  return { keys: [key], rest: Math.round(paramToUnit(spec, spec.def) * 127), low: 0, to: (v) => 127 * paramToUnit(spec, v) };
};

// keys: the knobs that go to this number, the first one the machine has. rest: what the synth has until told otherwise.
const KNOBS = [
  { cc: 102, keys: ['cutoff', 'index'], to: (v, own, spec) => (spec.key === 'index' ? ratio(12)(1 + v, 1 + own) : ratio(12)(v, own)) },
  { cc: 103, keys: ['res'], to: plain },
  { cc: 104, keys: ['envAmt'], to: plain },
  { cc: 105, keys: ['fdecay', 'idecay'], to: ratio(8) },
  { cc: 106, keys: ['decay'], to: ratio(8) },
  { cc: 107, keys: ['attack'], to: ratio(8) },
  { cc: 108, keys: ['release'], to: ratio(8) },
  { cc: 109, keys: ['pos', 'shape', 'vowel'], to: plain },
  // Hz on the drums, semitones on the sampler
  { cc: 110, keys: ['tune'], to: (v, own, spec) => (spec.curve === 'exp' ? ratio(12)(v, own) : 64 + v - own) },
  { cc: 111, ...place('fxLpf') },
  { cc: 112, ...place('fxHpf') },
].map((k) => ({ rest: 64, low: 1, ...k }));

/** What each number stands at on the synth before anything is sent, and after stop. */
export const REST = new Map(KNOBS.map((k) => [k.cc, k.rest]));

/**
 * The control changes for a track at a place in the song, [[number, value]]: its LFOs at `pos`, and
 * `locks` over them. A knob the machine does not have is at rest. only: just the numbers these knobs go to.
 */
export function knobValues(track, locks, pos, seed, only = null) {
  const specs = trackParamSpecs(track.machine);
  const now = pos == null ? track : applyLfos(track, pos, seed);
  const out = [];
  for (const { cc, keys, to, rest, low } of KNOBS) {
    const key = keys.find((k) => specs.some((s) => s.key === k));
    if (only && !only.includes(key)) continue;
    const spec = specs.find((s) => s.key === key);
    const at = (from) => from.params[key] ?? from.mix[key] ?? spec.def;
    const value = spec ? Math.round(to(locks[key] ?? at(now), at(track), spec)) : rest;
    out.push([cc, Math.min(127, Math.max(low, value))]);
  }
  return out;
}
