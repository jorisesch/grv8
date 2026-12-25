// Pattern tools: pure functions over one track's steps in a part.

import { cloneStep } from './project.js';

const fresh = (track, vel = 0.8, notes = null) => ({
  vel, prob: 1, len: 1, ...(track.pitched ? { notes: notes ? [...notes] : [track.baseNote ?? 48] } : {}),
});

/** Rotates steps by `by` (positive = later). */
export function shift(steps, by) {
  const n = steps.length;
  return steps.map((_, i) => steps[(((i - by) % n) + n) % n]);
}

export function reverse(steps) {
  return [...steps].reverse();
}

/** Which of `length` steps hold `pulses` hits spread as evenly as possible. */
export function euclid(length, pulses, rotate = 0) {
  const k = Math.max(0, Math.min(length, Math.round(pulses)));
  return Array.from({ length }, (_, i) => {
    const j = (((i - rotate) % length) + length) % length;
    return (j * k) % length < k;
  });
}

/**
 * Euclidean fill over each bar of the track. Steps that stay on keep their
 * notes and locks; new ones take the nearest earlier note.
 */
export function euclidFill(steps, track, pulses, rotate = 0) {
  const bar = Math.min(16, steps.length);
  const mask = euclid(bar, pulses, rotate);
  let lastNotes = steps.find((s) => s?.notes)?.notes ?? null;
  return steps.map((s, i) => {
    if (s?.notes) lastNotes = s.notes;
    if (!mask[i % bar]) return null;
    return s ? cloneStep(s) : fresh(track, 0.8, lastNotes);
  });
}

/**
 * A new random pattern at `density` (0..1). Downbeats are likelier than
 * offbeats, some hits are ghosted, and pitched tracks draw from the notes the
 * track already uses.
 */
export function randomize(steps, track, density = 0.4, rng = Math.random) {
  const pool = steps.filter((s) => s?.notes).map((s) => s.notes);
  const weight = (i) => (i % 4 === 0 ? 1.6 : i % 2 === 0 ? 1.1 : 0.7);
  return steps.map((_, i) => {
    if (rng() >= Math.min(1, density * weight(i))) return null;
    const notes = pool.length ? pool[Math.floor(rng() * pool.length)] : null;
    return fresh(track, rng() < 0.25 ? 0.45 : rng() < 0.2 ? 1 : 0.8, notes);
  });
}

/** Keeps roughly every other hit, dropping the quieter one of each pair. */
export function thin(steps) {
  let keep = true;
  return steps.map((s) => {
    if (!s) return null;
    keep = !keep;
    return keep && s.vel < 1 ? null : cloneStep(s);
  });
}

/** The ways an ARP step goes through its chord; '' plays the notes together. */
export const ARP_WAYS = [['', 'OFF'], ['up', 'UP'], ['down', 'DOWN'], ['updown', 'UP+DOWN']];

/** The notes of a chord in the order an arpeggio plays them, once round. */
export function arpOrder(notes, way) {
  const up = [...notes].sort((a, b) => a - b);
  if (way === 'down') return up.reverse();
  return way === 'updown' ? [...up, ...up.slice(1, -1).reverse()] : up;
}
