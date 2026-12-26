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

const RIPPLE = [0, 1, 2, 3, 4, 5, 6, 5, 4, 3, 2, 1];
/**
 * Arpeggios with a figure of their own, in thirty-seconds: which one or two notes step k of a bar plays, as
 * places on a ladder: the chord's notes from low to high, then the same an octave up, and so on. `size` is
 * how many notes the chord has.
 */
const FIGURES = {
  // up two octaves and down again, over the bar line of every beat
  ripple: (k) => [RIPPLE[(2 * k) % 12], RIPPLE[(2 * k + 1) % 12]],
  // falls from the top in every beat, each time from another place
  cascade: (k) => { const top = [7, 6, 7, 5][k >> 2]; return [2 * (k % 4), 2 * (k % 4) + 1].map((n) => (top - n + 8) % 8); },
  // every note with its octave
  octaves: (k, size) => { const low = [0, 2, 1, 2, 0, 1, 2, 1][k % 8] % size; return [low, low + size]; },
  // sixteenths with a quick turn in every beat, and a run at the end of the bar
  flutter: (k) => (k >= 12 ? [k - 11, k - 9] : k % 4 === 2 ? [4, 3] : [[[0, 2, 0, 1], [1, 3, 0, 2], [2, 4, 0, 1]][k >> 2][k % 4]]),
};

/** The ways an ARP step goes through its chord; '' plays the notes together. */
export const ARP_WAYS = [['', 'OFF'], ['up', 'UP'], ['down', 'DOWN'], ['updown', 'UP+DOWN'], ['ripple', 'RIPPLE'], ['cascade', 'CASCADE'], ['octaves', 'OCTAVES'], ['flutter', 'FLUTTER']];
/** Those that have a speed of their own; the others go as fast as RETRIG says. */
export const ARP_FIGURES = Object.keys(FIGURES);

/**
 * Turns ARP on for a step so that it can be heard: a step of length 1 has no time for a second note, so it is
 * held until the next one (a bar at most), and where that is still short RETRIG goes to 2.
 */
export function startArp(steps, i, len, way) {
  const step = steps[i];
  if ((step.len ?? 1) === 1 && !(step.arp && step.retrig)) {
    let n = 1;
    while (n < 16 && i + n < len && !steps[i + n]) n++;
    step.len = n;
    if (n < 4 && !step.retrig) step.retrig = 2;
  }
  step.arp = way;
}

/**
 * What an ARP step plays in its step number `k` (0 is where it starts): the notes, spread evenly over that step.
 * A single note stands for the chord on it, which `chordOf` gives.
 */
export function arpNotes({ notes, arp, retrig }, k, chordOf = (n) => [n]) {
  let up = [...new Set(notes)].sort((a, b) => a - b);
  if (up.length === 1) up = chordOf(up[0]);
  if (FIGURES[arp]) {
    // a figure climbs through the octaves by itself, so a note counts once
    const once = (list) => list.filter((n, i) => list.findIndex((x) => (n - x) % 12 === 0) === i);
    up = once(up).length > 1 ? once(up) : once(chordOf(up[0]));
  }
  if (FIGURES[arp]) return FIGURES[arp](k % 16, up.length).map((n) => Math.min(127, up[n % up.length] + 12 * Math.floor(n / up.length)));
  const order = arp === 'down' ? up.reverse() : arp === 'updown' ? [...up, ...up.slice(1, -1).reverse()] : up;
  const n = Math.max(1, Math.min(8, Math.round(retrig ?? 1)));
  return Array.from({ length: n }, (_, i) => order[(k * n + i) % order.length]);
}
