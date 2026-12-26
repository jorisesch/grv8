// MIDI out: tracks that play on an external synth instead of GRV8's own engine.
//
// A track with `midi: { ch }` sends its notes to one MIDI output on that channel. The output and a
// timing trim belong to this device, not to the song, so they are kept in localStorage. With no
// output connected the track plays its built-in machine, so a song never falls silent.
//
// Per channel: note on / off, CC 7 (track level), CC 10 (pan) and how far the steps and LFOs move
// the sound (see knobs.js). While a song with such a track plays, the output also gets start, clock
// (24 a beat) and stop.
//
// Timing: everything waits in a queue in engine time and leaves together with the engine's own
// bundles, about `engine.latency` ahead, stamped with the moment the engine's sound is heard.

import { applyLfos } from '../model/lfo.js';
import { MACHINES, MIX_PARAMS, paramToUnit } from '../model/machines.js';
import { roleOfTrack } from '../model/presets.js';
import { storage } from '../storage.js';
import { REST, knobValues } from './knobs.js';

const KEY = 'grv8.midiout.v1';
const LEVEL = MIX_PARAMS.find((s) => s.key === 'amp');
export const TRIM_MS = 200; // the trim goes this far either way
// General MIDI drum notes, for tracks that have no pitch of their own
const DRUM_NOTES = { kick: 36, snare: 38, clap: 39, hat: 42, tom: 45, ohat: 46, cym: 49, perc: 56 };
const GLIDE = 4; // times a step a knob on an LFO is sent while a note sounds
const TAIL = 4; // seconds that goes on after the note, for the synth's release
const RANK = { off: 0, cc: 1, start: 2, clock: 3, on: 4 }; // order of events at the same moment

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const byte = (unit) => clamp(Math.round(unit * 127), 0, 127);

export class MidiOut {
  constructor(store = storage) {
    this.store = store;
    this.ports = []; // the outputs a synth can be on
    this.port = null; // the one in use, null while it is not connected
    let saved = null;
    try { saved = JSON.parse(store.get(KEY) ?? 'null'); } catch { /* start fresh */ }
    this.wanted = saved?.name ? { id: saved.id, name: saved.name } : null;
    this.trim = clamp(Number(saved?.trim) || 0, -TRIM_MS, TRIM_MS);
    this.queue = [];
    this.on = new Map(); // `ch:note` -> id of the note sounding there
    this.used = new Set(); // channels that got a note since the last stop
    this.sentCc = new Map(); // `ch:cc` -> last value sent
    this.sounding = new Map(); // channel -> its last note: { track, locks, seed, t, end }
    this.at = null; // the step being scheduled: { pos, t, dur }
    this.shared = new Set(); // channels more than one track plays on
    this.ids = 0;
    this.reads = 0;
    this.offset = null; // engine clock minus performance.now(), in ms, smoothed
    this.heard = 0; // ms from the engine rendering a sound to it being heard, smoothed
    this.lastAt = 0; // latest timestamp handed to the port
    this.clocking = false;
  }

  // ---------------------------------------------------------------- the output

  /** Looks at the outputs again. `own`: ids of ports a controller driver keeps for itself. */
  refresh(access, own = []) {
    this.ports = [...(access?.outputs.values() ?? [])].filter((p) => p.state !== 'disconnected' && !own.includes(p.id));
    const w = this.wanted;
    const port = w ? this.ports.find((p) => p.id === w.id) ?? this.ports.find((p) => p.name === w.name) ?? null : null;
    if (port?.id !== this.port?.id) this.forget();
    this.port = port;
  }

  choose(port) {
    if (this.port && port.id !== this.port.id) this.stop();
    this.wanted = { id: port.id, name: port.name };
    if (port.id !== this.port?.id) this.forget();
    this.port = port;
    this.save();
  }

  setTrim(ms) { this.trim = clamp(Math.round(ms) || 0, -TRIM_MS, TRIM_MS); this.save(); }

  save() { this.store.set(KEY, JSON.stringify({ ...this.wanted, trim: this.trim })); }

  forget() {
    this.queue = [];
    this.on.clear();
    this.used.clear();
    this.sentCc.clear();
    this.sounding.clear();
    this.clocking = false;
    this.lastAt = 0;
  }

  /** True when this track sounds on the external synth now. */
  plays(track) { return !!(this.port && track?.midi); }

  // ---------------------------------------------------------------- what the sequencer sends

  /** Plays one hit of a step at engine time `t`. ctx: pos and seed for the LFOs, lenScale for retrigs. */
  note(track, step, stepDur, t, ctx = {}) {
    const m = MACHINES[track.machine];
    const ch = track.midi.ch - 1;
    const locks = step.locks ?? {};
    // the engine's LFOs do not reach outside, so they are sampled at the start of the note
    const mix = { ...(ctx.pos != null ? applyLfos(track, ctx.pos, ctx.seed ?? 0, {}) : track).mix };
    for (const k of ['amp', 'pan', 'transpose']) if (locks[k] != null) mix[k] = locks[k];
    const vel = this.levels(ch, mix, t) * (step.vel ?? 0.8);
    // a gliding machine overlaps a tied note with the next, which is what a mono synth slides on
    const gate = m.glide && (step.len ?? 1) >= 2 ? 1.02 : 0.92;
    const len = m.pitched || m.sustained ? (step.len ?? 1) * gate * (ctx.lenScale ?? 1) : 0.5;
    const end = t + Math.max(0.02, len * stepDur);
    if (this.shared.has(ch)) this.sounding.delete(ch); // several sounds, one set of knobs
    else {
      const note = { track, locks, seed: ctx.seed ?? 0, t, end };
      this.sounding.set(ch, note);
      for (const [num, value] of knobValues(track, locks, this.posAt(t) ?? ctx.pos, note.seed)) this.cc(ch, num, value, t);
    }
    for (const n of notesOf(track, m, step.notes, mix)) {
      const key = `${ch}:${n}`;
      const id = ++this.ids;
      this.queue.push({ t, kind: 'on', key, id, data: [0x90 | ch, n, clamp(byte(vel), 1, 127)] });
      this.queue.push({ t: end, kind: 'off', key, id, data: [0x80 | ch, n, 0] });
    }
  }

  /**
   * Sends a track's level and pan; returns what to scale velocity by. On a
   * channel several tracks share (a drum machine) level goes into the velocity instead.
   */
  levels(ch, mix, t) {
    const level = paramToUnit(LEVEL, mix.amp);
    if (this.shared.has(ch)) return level / paramToUnit(LEVEL, LEVEL.def);
    this.cc(ch, 7, byte(level), t);
    this.cc(ch, 10, clamp(Math.round(64 + mix.pan * 64), 0, 127), t);
    return 1;
  }

  /** Place in the song at time `t` in the step being scheduled, null outside it. */
  posAt(t) {
    const { at } = this;
    return at && t >= at.t && t < at.t + at.dur ? at.pos + (t - at.t) / at.dur : null;
  }

  /** After a step's notes: turns the knobs that are on an LFO on through the step, under the notes that sound. */
  glide() {
    const { pos, t, dur } = this.at;
    for (const [ch, note] of this.sounding) {
      if (t > note.end + TAIL || this.shared.has(ch)) { this.sounding.delete(ch); continue; }
      const turned = (note.track.lfos ?? []).filter((l) => l?.dest && l.depth && note.locks[l.dest] == null).map((l) => l.dest);
      if (!turned.length) continue;
      for (let k = 0; k < GLIDE; k++) {
        const at = t + (k * dur) / GLIDE;
        if (at <= note.t) continue;
        for (const [num, value] of knobValues(note.track, note.locks, pos + k / GLIDE, note.seed, turned)) this.cc(ch, num, value, at);
      }
    }
  }

  /** Queues a control change. What the synth already has is left out when it is due, in flush. */
  cc(ch, num, value, t) {
    this.queue.push({ t, kind: 'cc', data: [0xb0 | ch, num, value] });
  }

  /** Every step of the song: keeps the clock running while a track plays outside. */
  step(tracks, pos, t, dur) {
    this.at = { pos, t, dur };
    this.follow(tracks);
    const want = tracks.some((tr) => this.plays(tr));
    if (want && !this.clocking && pos % 16 === 0) {
      this.clocking = true;
      this.queue.push({ t, kind: 'start', data: [0xfa] });
    } else if (!want && this.clocking) this.endClock();
    if (this.clocking) for (let k = 0; k < 6; k++) this.queue.push({ t: t + (k * dur) / 6, kind: 'clock', data: [0xf8] });
  }

  /** Notes which channels are shared. */
  follow(tracks) {
    const seen = new Set();
    this.shared.clear();
    for (const tr of tracks) {
      if (!tr.midi) continue;
      const ch = tr.midi.ch - 1;
      if (seen.has(ch)) this.shared.add(ch);
      seen.add(ch);
    }
  }

  endClock() {
    this.clocking = false;
    this.queue = this.queue.filter((e) => e.kind !== 'clock' && e.kind !== 'start');
    this.send([0xfc], Math.max(performance.now(), this.lastAt) + 1);
  }

  /** Hands over what is due in the next `engine.latency` seconds. Called every tick, playing or not. */
  flush(engine) {
    if (!engine?.ready) return;
    const now = engine.now();
    this.sync(now, (engine.outputLatency ?? 0) * 1000);
    if (!this.port || !this.queue.length) return;
    const horizon = now + engine.latency;
    this.queue.sort((a, b) => a.t - b.t || RANK[a.kind] - RANK[b.kind]);
    let i = 0;
    for (; i < this.queue.length && this.queue[i].t <= horizon; i++) {
      const e = this.queue[i];
      const at = this.heardAt(e.t);
      if (e.kind === 'cc') {
        const key = `${e.data[0] & 15}:${e.data[1]}`;
        if ((this.sentCc.get(key) ?? REST.get(e.data[1])) === e.data[2]) continue;
        this.sentCc.set(key, e.data[2]);
      }
      if (e.kind === 'off') {
        if (this.on.get(e.key) !== e.id) continue; // the note was played again since
        this.on.delete(e.key);
      } else if (e.kind === 'on') {
        this.strike(e.key, e.id, at);
      }
      this.send(e.data, at);
    }
    this.queue.splice(0, i);
  }

  /** Marks a note as sounding, ending the one already on that key first. */
  strike(key, id, at) {
    const [ch, n] = key.split(':').map(Number);
    if (this.on.has(key)) this.send([0x80 | ch, n, 0], at);
    this.on.set(key, id);
    this.used.add(ch);
  }

  /** Follows the engine's clock. Readings jitter by a few ms, so they are averaged; a jump is taken at once. */
  sync(now, heard) {
    const offset = now * 1000 - performance.now();
    if (this.offset == null || Math.abs(offset - this.offset) > 60) { this.offset = offset; this.heard = heard; this.reads = 1; return; }
    const a = Math.max(0.01, 1 / ++this.reads); // a plain average for the first two seconds, then a slow one
    this.offset += (offset - this.offset) * a;
    this.heard += (heard - this.heard) * a;
  }

  /** performance.now() time at which a sound the engine plays at `t` is heard, with the trim. */
  heardAt(t) { return t * 1000 - this.offset + this.heard + this.trim; }

  send(data, at) {
    if (!this.port) return;
    const when = Math.max(at, performance.now());
    this.lastAt = Math.max(this.lastAt, when);
    try { this.port.send(data, when); } catch (e) { console.warn('MIDI out', e?.message ?? e); }
  }

  /** The song stopped: ends every note, after the ones already on their way. */
  stop() {
    if (this.clocking) this.endClock();
    const at = Math.max(performance.now(), this.lastAt) + 1;
    this.queue = [];
    for (const key of this.on.keys()) {
      const [ch, n] = key.split(':').map(Number);
      this.send([0x80 | ch, n, 0], at);
    }
    for (const ch of this.used) this.send([0xb0 | ch, 123, 0], at);
    for (const [key, value] of this.sentCc) {
      const [ch, num] = key.split(':').map(Number);
      if (REST.has(num) && value !== REST.get(num)) this.send([0xb0 | ch, num, REST.get(num)], at);
    }
    this.on.clear();
    this.used.clear();
    this.sounding.clear();
    this.at = null;
    this.sentCc.clear(); // levels go out again at the next start, in case the synth was switched off
  }

  // ---------------------------------------------------------------- keys played live

  /** A key went down on a controller: sounds at once. Returns the function that lets it go. */
  live(track, note, velocity) {
    const ch = track.midi.ch - 1;
    const id = ++this.ids;
    const keys = notesOf(track, MACHINES[track.machine], [note], track.mix).map((n) => `${ch}:${n}`);
    for (const key of keys) {
      const now = performance.now();
      this.strike(key, id, now);
      this.send([0x90 | ch, Number(key.split(':')[1]), clamp(velocity, 1, 127)], now);
    }
    return () => {
      for (const key of keys) {
        if (this.on.get(key) !== id) continue;
        this.on.delete(key);
        this.send([0x80 | ch, Number(key.split(':')[1]), 0], performance.now());
      }
    };
  }
}

/** The MIDI notes a track plays: its own, transposed; a drum plays its General MIDI note. */
function notesOf(track, m, notes, mix) {
  if (!m.pitched) return [DRUM_NOTES[roleOfTrack(track)] ?? track.baseNote];
  const list = notes?.length ? notes : [track.baseNote];
  return [...new Set(list.map((n) => clamp(n + Math.round(mix.transpose ?? 0), 0, 127)))];
}
