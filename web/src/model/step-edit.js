// Step editing from a keyboard: the CODE view's step cursor and the Launchkey keys write into a
// part one step at a time, the way a tracker does. Pure functions on a part; the step index `s`
// is a step of the part, and a track shorter than the part writes into its loop (what is heard).

import { VEL } from './notation.js';
import { trackLen } from './project.js';

const LEVELS = [VEL.ghost, VEL.hit, VEL.accent];

function at(part, ti, s) {
  const tl = trackLen(part, ti);
  return { steps: part.tracks[ti], i: ((s % tl) + tl) % tl, tl };
}

/** A note held from an earlier step that reaches step i stops just before it. */
function cutHolds(steps, i) {
  for (let j = i - 1; j >= 0; j--) {
    const st = steps[j];
    if (!st) continue;
    if (j + (st.len ?? 1) > i) st.len = i - j;
    return;
  }
}

/** The note or chord sounding at step s (held notes count), else null. */
export function notesAt(part, ti, s) {
  const { steps, i } = at(part, ti, s);
  for (let j = i; j >= 0; j--) {
    const st = steps[j];
    if (st) return j + (st.len ?? 1) > i ? st.notes ?? null : null;
  }
  return null;
}

/** The last note written on the track before step s (looking back round the loop), for x and octaves. */
export function lastNote(part, ti, s, fallback = 48) {
  const { steps, i, tl } = at(part, ti, s);
  for (let k = 1; k <= tl; k++) {
    const st = steps[(i - k + tl) % tl];
    if (st?.notes?.length) return st.notes[0];
  }
  return fallback;
}

/** Writes a hit (drums) or notes (pitched) at step s, replacing what was there. */
export function writeStep(part, ti, s, { notes = null, vel = VEL.hit } = {}) {
  const { steps, i } = at(part, ti, s);
  cutHolds(steps, i);
  const old = steps[i];
  const step = { vel, prob: 1, len: 1 };
  if (notes) step.notes = [...notes];
  if (old?.locks) step.locks = { ...old.locks };
  steps[i] = step;
  return step;
}

/** Adds a note to the chord at step s (a key pressed with the one before). */
export function addToChord(part, ti, s, note) {
  const { steps, i } = at(part, ti, s);
  const st = steps[i];
  if (!st) return writeStep(part, ti, s, { notes: [note] });
  st.notes = [...new Set([...(st.notes ?? []), note])].sort((a, b) => a - b);
  return st;
}

/** Clears step s; a note held into it from before stops there. */
export function clearStep(part, ti, s) {
  const { steps, i } = at(part, ti, s);
  cutHolds(steps, i);
  steps[i] = null;
}

/** Holds the note before step s on through it (the _ of the notation). */
export function tieStep(part, ti, s) {
  const { steps, i } = at(part, ti, s);
  for (let j = i - 1; j >= 0; j--) {
    if (!steps[j]) continue;
    for (let k = j + 1; k <= i; k++) steps[k] = null;
    steps[j].len = i - j + 1;
    return true;
  }
  return false;
}

/** Moves the notes at step s by semitones (12 = an octave). */
export function transposeStep(part, ti, s, semis) {
  const { steps, i } = at(part, ti, s);
  const st = steps[i];
  if (!st?.notes) return false;
  st.notes = st.notes.map((n) => Math.max(0, Math.min(127, n + semis)));
  return true;
}

/** Puts the notes at step s in an octave (the octave number of the notation, c4 = 60). */
export function setOctave(part, ti, s, octave) {
  const { steps, i } = at(part, ti, s);
  const st = steps[i];
  if (!st?.notes) return false;
  const shift = (octave + 1) * 12 - Math.floor(st.notes[0] / 12) * 12;
  st.notes = st.notes.map((n) => Math.max(0, Math.min(127, n + shift)));
  return true;
}

/** Ghost, hit, accent: one level up (dir 1) or down (-1). */
export function nudgeVel(part, ti, s, dir) {
  const { steps, i } = at(part, ti, s);
  const st = steps[i];
  if (!st) return false;
  const k = LEVELS.reduce((best, v, n) => (Math.abs(v - st.vel) < Math.abs(LEVELS[best] - st.vel) ? n : best), 0);
  st.vel = LEVELS[Math.max(0, Math.min(2, k + dir))];
  return true;
}

/** Toggles a velocity level: accent or ghost on, or back to a plain hit. */
export function toggleVel(part, ti, s, level) {
  const { steps, i } = at(part, ti, s);
  const st = steps[i];
  if (!st) return false;
  st.vel = st.vel === level ? VEL.hit : level;
  return true;
}

/** Toggles the 50% chance (the ? of the notation). */
export function toggleChance(part, ti, s) {
  const { steps, i } = at(part, ti, s);
  const st = steps[i];
  if (!st) return false;
  st.prob = (st.prob ?? 1) < 1 ? 1 : 0.5;
  return true;
}

/** A letter key as a note near `near`: c d e f g a b, sharp when shifted (no b# or e#). */
export function letterNote(letter, sharp, near) {
  const base = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 }[letter.toLowerCase()];
  if (base == null) return null;
  const pc = base + (sharp && letter.toLowerCase() !== 'b' && letter.toLowerCase() !== 'e' ? 1 : 0);
  // the closest one to the last note, so a run of letters stays in its octave
  const oct = Math.floor(near / 12) * 12;
  const cands = [oct - 12 + pc, oct + pc, oct + 12 + pc];
  return cands.reduce((a, b) => (Math.abs(b - near) <= Math.abs(a - near) ? b : a));
}

/**
 * A row of steps after a drag: `from` with some of it moved `by` steps later and its notes changed by `pitch`.
 * What moves is one `note` of the chord at `steps[0]`, or without `note` the whole of every step in `steps`,
 * with all its settings. A note that lands on another step joins its chord; a drum hit takes its place.
 */
export function moveSteps(from, { steps, note = null, by = 0, pitch = (n) => n, base = null }) {
  const out = from.map((s) => (s ? structuredClone(s) : null));
  const notesOf = (s) => s.notes ?? [base];
  const moving = steps.filter((i) => from[i]).map((i) => {
    const s = structuredClone(from[i]);
    if (note == null) { out[i] = null; return [i + by, s]; }
    const rest = notesOf(s).filter((n) => n !== note);
    out[i] = rest.length ? { ...structuredClone(s), notes: rest } : null;
    return [i + by, { ...s, notes: [note] }];
  });
  for (const [i, s] of moving) {
    if (i < 0 || i >= out.length) continue;
    if (base != null) s.notes = [...new Set(notesOf(s).map(pitch))];
    if (out[i] && base != null) { out[i].notes = [...new Set([...notesOf(out[i]), ...s.notes])].sort((a, b) => a - b); continue; }
    out[i] = { ...s, len: Math.min(s.len ?? 1, out.length - i) };
  }
  return out;
}

const MAX_LEN = 32;
/**
 * How long the step at i can get by dragging its end: up to the next note, the end of the track or two bars.
 * One that was made longer than that with the LENGTH knob may stay so.
 */
export function roomFor(steps, i) {
  let n = 1;
  while (n < MAX_LEN && i + n < steps.length && !steps[i + n]) n++;
  return Math.max(n, steps[i]?.len ?? 1);
}
