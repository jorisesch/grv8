// Shared engine logic: anything that takes scsynth OSC. The one engine is
// WasmEngine (SuperSonic, scsynth compiled to WebAssembly, in this page).

import { encodeBundle, encodeMessage, f } from './osc.js';
import { b64 } from '../model/synthdef.js';
import { SYNTHDEF_NAMES } from '../model/machines.js';
import { SAMPLE_BUF, fetchSamples, parseWav, resample } from './samples.js';

export const BUS = { music: 16, drums: 18, rev: 20, dly: 22, key: 24 };
export const GROUP_VOICES = 100;
export const GROUP_FX = 101;
export const MASTER_NODE = 1000;
// LFOs: a group ahead of the voices, one synth and one control bus per slot.
export const GROUP_LFO = 99;
export const LFO_NODE = 2000;
export const LFO_BUS = 64;
export const LFO_SLOTS = 32; // 16 tracks x 2
export const lfoBus = (track, n) => LFO_BUS + track * 2 + n;

// The saw waves of gb_ssaw: 16 tables, two per octave from 55 Hz up. Table i has as many harmonics
// as stay below 20 kHz at 55 * 2^(i/2) Hz, the highest note it plays.
export const SAW_BUF = 180;
export const SAW_TABLES = 16;
export function sawTableMessages() {
  return Array.from({ length: SAW_TABLES }, (_, i) => {
    const count = Math.floor(20000 / (55 * 2 ** (i / 2)));
    // 7 = normalize + wavetable format + clear first
    const fill = encodeMessage('/b_gen', [SAW_BUF + i, 'sine1', 7, ...Array.from({ length: count }, (_, n) => f(1 / (n + 1)))]);
    return [encodeMessage('/b_alloc', [SAW_BUF + i, 4096, 1]), fill];
  }).flat();
}

let defCache = null;
/** Fetches the compiled SynthDefs once (synthdefs.json, packed from public/synthdefs/ at build). */
export async function fetchSynthDefs() {
  defCache ??= (async () => {
    // Share the exact versioned preload URL. Headless renderers have no page.
    const bank = document.getElementById?.('synth-bank')?.href ?? 'synthdefs.json';
    const res = await fetch(new URL(bank, document.baseURI));
    if (!res.ok) throw new Error('could not load the SynthDefs');
    const packed = await res.json();
    return SYNTHDEF_NAMES.map((name) => {
      if (!packed[name]) throw new Error(`missing synthdef ${name}`);
      return { name, bytes: b64.decode(packed[name]) };
    });
  })();
  return defCache;
}

export class BaseEngine extends EventTarget {
  constructor() {
    super();
    this.status = 'off';
    this.error = null;
    this.stats = null;
    this.extraDefs = new Map(); // name -> bytes, live-coded SynthDefs to restore after a reboot
  }

  setStatus(status, error = null) {
    this.status = status;
    this.error = error;
    this.dispatchEvent(new CustomEvent('status', { detail: { status, error } }));
  }

  get ready() { return this.status === 'ready'; }

  send(address, ...args) { if (this.ready || this.status === 'booting') this.sendRaw(encodeMessage(address, args)); }
  bundle(time, messages) { if (this.ready && messages.length) this.sendRaw(encodeBundle(time, messages)); }

  /** After boot: load defs, build groups and the master chain. */
  async setupGraph(master, { deferSamples = false } = {}) {
    const defs = await fetchSynthDefs();
    await this.loadDefs([...defs, ...[...this.extraDefs].map(([name, bytes]) => ({ name, bytes }))]);
    // Offline renderers and sampler projects need their buffers before the first note.
    if (!deferSamples) await this.prepareSamples();
    this.sendRaw(encodeMessage('/g_freeAll', [0]));
    // gb_master's stereo stutter history, reserved below the sample bank.
    this.sendRaw(encodeMessage('/b_alloc', [199, 32768, 2]));
    for (const message of sawTableMessages()) this.sendRaw(message);
    await this.sync();
    this.sendRaw(encodeMessage('/g_new', [GROUP_VOICES, 0, 0]));
    this.sendRaw(encodeMessage('/g_new', [GROUP_FX, 3, GROUP_VOICES]));
    this.sendRaw(encodeMessage('/s_new', ['gb_master', MASTER_NODE, 0, GROUP_FX,
      'musicBus', BUS.music, 'drumBus', BUS.drums, 'rev', BUS.rev, 'dly', BUS.dly, 'key', BUS.key,
      ...Object.entries(master).flatMap(([k, v]) => [k, f(v)])]));
    this.sendRaw(encodeMessage('/g_new', [GROUP_LFO, 0, 0]));
    for (let i = 0; i < LFO_SLOTS; i++) this.sendRaw(encodeMessage('/s_new', ['gb_lfo', LFO_NODE + i, 0, GROUP_LFO, 'bus', LFO_BUS + i]));
    await this.sync();
    // a rebuilt graph starts with idle LFOs: send the wanted settings again
    this.lfoSent = [];
    for (const { slot, ...v } of this.lfoWanted ?? []) {
      this.lfoSent[slot] = JSON.stringify(v);
      this.sendRaw(encodeMessage('/n_set', [LFO_NODE + slot, ...Object.entries(v).flatMap(([k, x]) => [k, f(x)])]));
    }
  }

  async prepareSamples(generation = this.generation) {
    try { await this.loadSamples(await fetchSamples(), generation); }
    catch (e) { console.warn('samples:', e.message ?? e); }
  }

  /**
   * Puts the samples into buffers SAMPLE_BUF + i with /b_alloc and /b_setn, which any scsynth
   * takes. The data is resampled to the server's rate (from /b_info) so the sampler plays it in
   * tune. The WASM engine overrides this with SuperSonic's own loader.
   */
  async loadSamples(samples) {
    const waves = samples.map((s) => parseWav(s.bytes));
    waves.forEach((w, i) => this.sendRaw(encodeMessage('/b_alloc', [SAMPLE_BUF + i, 1, 1])));
    await this.sync();
    const rate = (await this.bufferInfo?.(SAMPLE_BUF))?.rate || 48000;
    let sent = 0;
    for (const [i, w] of waves.entries()) {
      const data = resample(w.data, w.rate, rate);
      this.sendRaw(encodeMessage('/b_alloc', [SAMPLE_BUF + i, data.length, 1]));
      await this.sync();
      for (let o = 0; o < data.length; o += 1024) {
        const chunk = data.subarray(o, o + 1024);
        this.sendRaw(encodeMessage('/b_setn', [SAMPLE_BUF + i, o, chunk.length, ...Array.from(chunk, f)]));
        if (++sent % 24 === 0) await this.sync(); // let the server keep up
      }
    }
    await this.sync();
  }

  /** Sets LFO slots: [{ slot, base, depth, lo, hi, curve, freq, wave }]. Unchanged slots send nothing. */
  setLfos(slots) {
    this.lfoWanted = slots;
    if (!this.ready) return;
    this.lfoSent ??= [];
    for (const { slot, ...v } of slots) {
      const key = JSON.stringify(v);
      if (this.lfoSent[slot] === key) continue;
      this.lfoSent[slot] = key;
      this.send('/n_set', LFO_NODE + slot, ...Object.entries(v).flatMap(([k, x]) => [k, f(x)]));
    }
  }

  /** Restarts every LFO's cycle at `time`, so they line up with the first step. */
  resetLfos(time) {
    if (!this.ready) return;
    this.bundle(time, Array.from({ length: LFO_SLOTS }, (_, i) => ['/n_set', LFO_NODE + i, 't_reset', 1]));
  }

  setMaster(values) {
    if (!this.ready) return;
    this.send('/n_set', MASTER_NODE, ...Object.entries(values).flatMap(([k, v]) => [k, f(v)]));
  }

  /** Sends a live-coded SynthDef to the engine and remembers it for reboots. */
  async addSynthDef(name, bytes) {
    this.extraDefs.set(name, bytes);
    if (this.ready) await this.loadDefs([{ name, bytes }]);
  }

  panic() { if (this.ready) this.send('/g_freeAll', GROUP_VOICES); }
}
