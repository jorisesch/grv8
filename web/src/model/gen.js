// Generative tracks. Two things, both writing ordinary steps so the result can
// always be edited by hand:
//
//   generate()  a pattern from a few numbers: a Euclidean rhythm (HITS, ROT)
//               and, from a SEED, notes in a scale (pitched tracks) or accents
//               and ghosts (drums). The same numbers always give the same pattern.
//   evolve()    a small change to a pattern, made each time a "G" track loops.
//               Drums nudge, add, drop or accent a hit; melodies swap notes for
//               other notes of the scale, the way a Turing-machine sequencer
//               lets a phrase drift.

import { euclid } from './patterns.js';
import { cloneStep } from './project.js';
import { pc, songKey } from './key.js';

export const SCALES = [
  ['MINOR', [0, 2, 3, 5, 7, 8, 10]],
  ['MAJOR', [0, 2, 4, 5, 7, 9, 11]],
  ['DORIAN', [0, 2, 3, 5, 7, 9, 10]],
  ['PHRYG', [0, 1, 3, 5, 7, 8, 10]],
  ['PENT MIN', [0, 3, 5, 7, 10]],
  ['PENT MAJ', [0, 2, 4, 7, 9]],
  ['ROOT+5', [0, 7]],
  ['ALL 12', [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]],
];
export const ROOTS = ['AUTO', 'C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
export const HISTORY = 8;
const MAJOR_SCALES = ['MAJOR', 'PENT MAJ'];

export function genDefaults() {
  return { on: false, hits: 4, rot: 0, seed: 0, range: 12, scale: 0, root: 0, amount: 0.3 };
}
export const genOf = (track) => ({ ...genDefaults(), ...(track.gen ?? {}) });

/** A small seeded random generator (mulberry32): the same seed gives the same numbers. */
export function seeded(seed) {
  let a = (seed * 0x9e3779b1 + 0x7f4a7c15) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** The lowest note of the track's range: what it already plays, else its base note. */
export function floorNote(track, steps) {
  const notes = steps.flatMap((s) => s?.notes ?? []);
  return notes.length ? Math.min(...notes) : (track.baseNote ?? 48);
}

/**
 * The GEN settings with the song's root filled in as `key`, for ROOT at AUTO. Only for passing on
 * to scaleNotes, generate and evolve: the track itself keeps ROOT at AUTO.
 */
export function withKey(gen, project, track, key = gen.root > 0 ? null : songKey(project)) {
  if (gen.root > 0 || !key) return gen;
  const root = MAJOR_SCALES.includes(SCALES[gen.scale]?.[0]) ? key.major : key.minor;
  return { ...gen, key: pc(root - Math.round(track.mix?.transpose ?? 0)) };
}

/** The root in use, 0 (C) to 11 (B): the one set, else the song's, else the lowest note. */
export function rootOf(track, steps, gen) {
  return gen.root > 0 ? gen.root - 1 : gen.key ?? pc(gen.low ?? floorNote(track, steps));
}

/** `note` moved `by` places along the scale; a note outside the scale first steps into it. */
export function scaleStep(note, by, root, scale) {
  const set = SCALES[scale]?.[1] ?? SCALES[0][1];
  const dir = Math.sign(by);
  let n = note;
  for (let left = Math.abs(by); left > 0; left--) {
    let next = n + dir;
    while (next >= 0 && next <= 127 && !set.includes(pc(next - root))) next += dir;
    if (next < 0 || next > 127) break;
    n = next;
  }
  return n;
}

/**
 * The notes a track may play: the scale from its root, across `range` semitones. `gen.low` pins
 * the bottom of the range, so the key and register hold while the notes themselves drift.
 */
export function scaleNotes(track, steps, gen) {
  const low = gen.low ?? floorNote(track, steps);
  const root = rootOf(track, steps, gen);
  const set = SCALES[gen.scale]?.[1] ?? SCALES[0][1];
  // start at the root at or just below the lowest note, so the phrase keeps its register
  let start = low - ((((low - root) % 12) + 12) % 12);
  const out = [];
  for (let n = start; n <= start + Math.max(1, gen.range); n++) {
    if (n >= 0 && n <= 127 && set.includes((((n - root) % 12) + 12) % 12)) out.push(n);
  }
  return out.length ? out : [start];
}

const drumStep = (vel = 0.8) => ({ vel, prob: 1, len: 1 });

/**
 * A pattern of `len` steps from the track's GEN settings. `prev` is what the track has now:
 * steps that stay on keep their knob values, and with SEED 0 a melody keeps its own notes.
 */
export function generate(track, len, gen, prev = []) {
  const bar = Math.min(16, len);
  const mask = euclid(bar, Math.min(gen.hits, bar), gen.rot % bar);
  const rng = seeded(gen.seed);
  const pool = track.pitched ? scaleNotes(track, prev, gen) : null;
  const own = prev.filter((s) => s?.notes).map((s) => s.notes);
  let k = 0;
  // one bar of notes and accents, repeated: a phrase, not noise
  const phrase = Array.from({ length: bar }, () => ({ r1: rng(), r2: rng() }));
  let walk = 0;
  const picks = phrase.map(({ r1 }, i) => {
    if (!pool) return null;
    // mostly the root and small moves from the note before, sometimes a leap
    if (i === 0 || r1 < 0.3) walk = 0;
    else if (r1 < 0.85) walk = Math.max(0, Math.min(pool.length - 1, walk + (r1 < 0.6 ? 1 : -1)));
    else walk = Math.floor(((r1 - 0.85) / 0.15) * pool.length);
    return pool[walk];
  });
  return Array.from({ length: len }, (_, i) => {
    if (!mask[i % bar]) return null;
    const old = prev[i];
    const { r2 } = phrase[i % bar];
    const step = old ? cloneStep(old) : drumStep();
    step.len = old?.len ?? 1;
    if (gen.seed > 0) step.vel = i % 4 === 0 ? (r2 < 0.35 ? 1 : 0.8) : r2 < 0.25 ? 0.45 : r2 > 0.9 ? 1 : 0.8;
    if (track.pitched) {
      if (gen.seed > 0) step.notes = [picks[i % bar]];
      else if (!step.notes) step.notes = own.length ? [...own[k % own.length]] : [track.baseNote ?? 48];
      k++;
    }
    return step;
  });
}

/**
 * One small change to a pattern. `amount` (0..1) is how likely each kind of change is.
 * `home` is the pattern the track had when it began to evolve: some changes lead back to it,
 * more often at low amounts, so a track wanders around its groove instead of losing it.
 * Returns new steps, or null when nothing changed this time.
 */
export function evolve(track, steps, gen, rng = Math.random, home = null) {
  const len = steps.length;
  const out = steps.map(cloneStep);
  const on = out.map((s, i) => (s ? i : -1)).filter((i) => i >= 0);
  const off = out.map((s, i) => (s ? -1 : i)).filter((i) => i >= 0);
  const pick = (list) => list[Math.floor(rng() * list.length)];
  const a = Math.max(0, Math.min(1, gen.amount));
  const pull = home?.length === len ? 0.85 - 0.6 * a : 0;
  let changed = false;

  if (track.pitched) {
    const pool = scaleNotes(track, steps, gen);
    // the phrase drifts: single notes are swapped for a neighbour in the scale, now and then for any note
    for (const i of on) {
      const s = out[i];
      if ((s.notes?.length ?? 1) !== 1 || rng() >= a * 0.35) continue;
      const was = home?.[i]?.notes;
      let next;
      if (was?.length === 1 && was[0] !== s.notes?.[0] && rng() < pull) next = was[0];
      else {
        let at = pool.indexOf(s.notes?.[0]);
        if (at < 0) at = pool.findIndex((n) => n >= (s.notes?.[0] ?? pool[0]));
        if (at < 0) at = 0;
        next = rng() < 0.75
          ? pool[Math.max(0, Math.min(pool.length - 1, at + (rng() < 0.5 ? -1 : 1)))]
          : pick(pool);
      }
      if (next !== s.notes?.[0]) { s.notes = [next]; changed = true; }
    }
  }

  // the rhythm: one hit moves to the step beside it, or one is added or dropped. The first step stays.
  if (rng() < a * (track.pitched ? 0.35 : 0.6)) {
    const kind = rng();
    const free = on.filter((i) => i !== 0);
    const missing = pull ? off.filter((i) => home[i]) : [];
    const extra = pull ? free.filter((i) => !home[i]) : [];
    if ((missing.length || extra.length) && rng() < pull) {
      // back towards home: a hit that went missing returns, or one that appeared leaves
      if (missing.length && (!extra.length || rng() < 0.5)) { const i = pick(missing); out[i] = cloneStep(home[i]); }
      else out[pick(extra)] = null;
      changed = true;
    } else if (kind < 0.5 && free.length) {
      const i = pick(free);
      const to = (i + (rng() < 0.5 ? 1 : len - 1)) % len;
      if (to !== 0 && !out[to]) { out[to] = out[i]; out[i] = null; changed = true; }
    } else if (kind < 0.75 && off.length && on.length < len * 0.75) {
      const i = pick(off);
      const near = on.length ? on.reduce((b, j) => (Math.abs(j - i) < Math.abs(b - i) ? j : b)) : -1;
      const src = near >= 0 ? out[near] : null;
      out[i] = { ...(src ? cloneStep(src) : drumStep()), vel: 0.45, len: 1 };
      delete out[i].locks;
      if (track.pitched && !out[i].notes) out[i].notes = [track.baseNote ?? 48];
      changed = true;
    } else if (free.length > 1) {
      // drop a quiet hit rather than a loud one
      const quiet = free.filter((i) => (out[i].vel ?? 0.8) < 1);
      const i = pick(quiet.length ? quiet : free);
      out[i] = null;
      changed = true;
    }
  }

  // drums also breathe: a hit becomes an accent or a ghost and back
  if (!track.pitched && on.length && rng() < a * 0.5) {
    const i = pick(on);
    if (out[i]) {
      const v = out[i].vel ?? 0.8;
      out[i].vel = v >= 1 || v <= 0.45 ? 0.8 : rng() < 0.5 ? 1 : 0.45;
      changed = true;
    }
  }
  return changed ? out : null;
}

/**
 * Earlier versions of evolving tracks, so BACK can return to one. Kept beside the project,
 * not in it: `past` is oldest first, `at` is how many versions back the track shows now and
 * `head` the newest version while it does.
 */
export class GenHistory {
  constructor() { this.map = new Map(); }
  of(partId, ti) {
    const key = `${partId}:${ti}`;
    if (!this.map.has(key)) this.map.set(key, { past: [], head: null, at: 0, last: null });
    return this.map.get(key);
  }
  /** The track is about to change by itself: remember what it was. */
  push(partId, ti, steps) {
    const h = this.of(partId, ti);
    // evolving on from an earlier version makes that version the newest
    if (h.at > 0) { h.past.length = h.past.length - h.at; h.at = 0; h.head = null; }
    h.past.push(steps.map(cloneStep));
    if (h.past.length > HISTORY) h.past.shift();
  }
  /** The steps `back` versions ago (0: the newest). `now` is what the track holds at this moment. */
  go(partId, ti, back, now) {
    const h = this.of(partId, ti);
    const k = Math.max(0, Math.min(h.past.length, Math.round(back)));
    if (k === h.at) return null;
    if (h.at === 0) h.head = now.map(cloneStep);
    h.at = k;
    return (k === 0 ? h.head : h.past[h.past.length - k]).map(cloneStep);
  }
  /**
   * The original of an evolving track: what it held when it began to evolve, or when it was last
   * changed by anything but its own evolving (`wrote` remembers what evolving wrote). It is kept
   * in the part (part.home[track]) so that switching G off can bring it back, also after a reload.
   */
  home(part, ti, now) {
    const h = this.of(part.id, ti);
    const sig = JSON.stringify(now);
    part.home ??= {};
    if (!part.home[ti] || (h.last !== null && h.last !== sig)) part.home[ti] = now.map(cloneStep);
    h.last = sig;
    return part.home[ti];
  }
  wrote(partId, ti, steps) { this.of(partId, ti).last = JSON.stringify(steps); }
  clear() { this.map.clear(); }
}

/**
 * G goes off for a track. With `keep` false every part gets the track's original back; either
 * way the originals are forgotten, so what the parts hold now is simply the pattern.
 */
export function settle(project, ti, keep) {
  let restored = 0;
  for (const part of project.parts) {
    const home = part.home?.[ti];
    if (!home) continue;
    if (!keep) {
      const tl = part.lens?.[ti] ?? part.length;
      for (let k = 0; k < part.length; k++) part.tracks[ti][k] = k < tl ? cloneStep(home[k] ?? null) : null;
      restored++;
    }
    delete part.home[ti];
    if (!Object.keys(part.home).length) delete part.home;
  }
  return restored;
}
