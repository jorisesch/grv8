// Reads the name and controls out of a compiled .scsyndef (SCgf v1/v2), and
// turns a live-coded SynthDef into a machine the tracks can use.

import { MACHINES, MACHINE_ORDER } from './machines.js';

const ROUTING = new Set(['out', 'rev', 'dly', 'key', 'amp', 'pan', 'revSend', 'dlySend', 'keyAmt', 'freq', 'sus', 'gate']);

export function parseSynthDefs(bytes) {
  const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let p = 0;
  const tag = String.fromCharCode(...bytes.subarray(0, 4));
  if (tag !== 'SCgf') throw new Error('not a SynthDef file');
  p = 4;
  const version = dv.getInt32(p); p += 4;
  const int = () => { const v = version >= 2 ? dv.getInt32(p) : dv.getInt16(p); p += version >= 2 ? 4 : 2; return v; };
  const pstr = () => { const n = bytes[p]; p += 1; const s = new TextDecoder().decode(bytes.subarray(p, p + n)); p += n; return s; };
  const nDefs = dv.getInt16(p); p += 2;
  const defs = [];
  for (let d = 0; d < nDefs; d++) {
    const name = pstr();
    const nConsts = int(); p += nConsts * 4;
    const nParams = int();
    const values = [];
    for (let i = 0; i < nParams; i++) { values.push(dv.getFloat32(p)); p += 4; }
    const nNames = int();
    const controls = [];
    for (let i = 0; i < nNames; i++) { const cn = pstr(); const idx = int(); controls.push({ name: cn, def: values[idx] }); }
    defs.push({ name, controls });
    if (d < nDefs - 1) throw new Error('one SynthDef per file');
  }
  return defs;
}

function guessSpec(c) {
  const key = c.name;
  const label = key.replace(/[aeiou]/gi, (m, i) => (i === 0 ? m : '')).slice(0, 4).toUpperCase() || key.slice(0, 4).toUpperCase();
  const v = c.def;
  if (/freq|cutoff|lpf|hpf|tone|lo$|hi$/i.test(key) && v > 20) return { key, label, min: 20, max: 18000, def: v, curve: 'exp', unit: 'Hz' };
  if (/atk|attack|rel|release|decay|dec|time/i.test(key)) return { key, label, min: 0.001, max: Math.max(4, v * 4), def: v, curve: 'exp', unit: 's' };
  if (v >= 0 && v <= 1) return { key, label, min: 0, max: 1, def: v, curve: 'lin', unit: '' };
  if (v > 1) return { key, label, min: 0, max: v * 4, def: v, curve: 'lin', unit: '' };
  return { key, label, min: Math.min(v * 4, -1), max: Math.max(-v * 4, 1), def: v, curve: 'lin', unit: '' };
}

/** Adds (or replaces) a machine for a live-coded SynthDef; returns its machine id. */
export function registerCustomMachine({ name, controls }) {
  const id = `sc:${name}`;
  const names = new Set(controls.map((c) => c.name));
  MACHINES[id] = {
    def: name,
    label: name.replace(/^gbx?_/, '').slice(0, 5).toUpperCase(),
    kind: names.has('freq') ? 'synth' : 'drum',
    pitched: names.has('freq'),
    sustained: names.has('sus'),
    custom: true,
    params: controls.filter((c) => !ROUTING.has(c.name)).slice(0, 8).map(guessSpec),
  };
  if (!MACHINE_ORDER.includes(id)) MACHINE_ORDER.push(id);
  return id;
}

export const b64 = {
  encode(bytes) { let s = ''; for (const b of bytes) s += String.fromCharCode(b); return btoa(s); },
  decode(str) {
    if (Uint8Array.fromBase64) return Uint8Array.fromBase64(str);
    const binary = atob(str);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < bytes.length; i++) bytes[i] = binary.charCodeAt(i);
    return bytes;
  },
};

/** Registers every SynthDef stored in a project (project.synths). */
export function registerProjectSynths(project) {
  for (const s of project.synths ?? []) {
    try {
      const [def] = parseSynthDefs(b64.decode(s.data));
      registerCustomMachine(def);
    } catch (e) { console.warn('bad stored synthdef', s.name, e); }
  }
}
