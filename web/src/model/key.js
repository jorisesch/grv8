// The key of a song, worked out from its notes: which note is home (the root).
//
// ROOT at AUTO on the GEN and NOTE pages uses it. The lowest note is a poor guess (a bass often
// dips below the root), so every melodic track counts: the notes should fit the scale, and home
// is the note that is played most, above all in the bass.

import { trackLen } from './project.js';

const MINOR = [0, 2, 3, 5, 7, 8, 10];
const MAJOR = [0, 2, 4, 5, 7, 9, 11];
const BASS = 0.3; // how much the lowest sounding note counts beside all notes together
export const pc = (n) => ((n % 12) + 12) % 12;

const share = (a) => { const sum = a.reduce((x, y) => x + y, 0) || 1; return a.map((x) => x / sum); };

/** The song's key as { minor, major } roots: the one that was picked (`project.key`: { root, scale }), else worked out from its notes. */
export const keyOf = (project) => (project.key ? { minor: project.key.root, major: project.key.root } : songKey(project));

/**
 * The song's root (0 = C ... 11 = B) read as minor and as major, or null for a song without
 * melodic notes. A track that evolves counts with its original, and one whose notes were diced
 * does not count: its notes follow the key, so they must not decide it.
 */
export function songKey(project) {
  const all = Array(12).fill(0);
  const low = Array(12).fill(0);
  let any = false;
  for (const part of project.parts) {
    const lowest = Array(part.length).fill(null);
    project.tracks.forEach((t, ti) => {
      // the sampler's notes are playback speeds, not pitches
      if (!t.pitched || t.machine === 'smp' || t.gen?.seed > 0) return;
      const tl = trackLen(part, ti);
      const row = (t.gen?.on && part.home?.[ti]) || part.tracks[ti];
      for (let i = 0; i < tl; i++) {
        const s = row[i];
        if (!s) continue;
        const notes = (s.notes ?? [t.baseNote]).map((n) => n + Math.round(t.mix?.transpose ?? 0));
        const len = s.len ?? 1;
        any = true;
        for (const n of notes) all[pc(n)] += (len * (s.vel ?? 0.8)) / notes.length;
        const bottom = Math.min(...notes);
        for (let k = i; k < Math.min(tl, i + len); k++) if (lowest[k] == null || bottom < lowest[k]) lowest[k] = bottom;
      }
    });
    lowest.forEach((n, i) => { if (n != null) low[pc(n)] += i % 16 === 0 ? 2 : 1; });
  }
  if (!any) return null;
  const a = share(all);
  const b = share(low);
  let root = 0;
  let top = -Infinity;
  for (let r = 0; r < 12; r++) {
    const outside = a.reduce((sum, x, n) => sum + (MINOR.includes(pc(n - r)) ? 0 : x), 0);
    const score = BASS * b[r] - outside;
    if (score > top + 1e-9) { top = score; root = r; }
  }
  // the major key with the same notes sits three semitones up (A minor and C major)
  return { minor: root, major: pc(root + 3) };
}

/**
 * The chord on a note with only notes of the key: the note, a third, a fifth and the octave. `scale` is a list
 * of semitones (gen.js); one with fewer or more than seven notes counts as the minor or major it fits. Where the
 * key has no plain fifth on the note, the sixth takes its place.
 */
export function chordOn(note, root = 0, scale = MINOR) {
  const seven = scale.length === 7 ? scale : scale.includes(4) && !scale.includes(3) ? MAJOR : MINOR;
  const has = (n) => seven.includes(pc(note + n - root));
  return [note, note + (has(3) ? 3 : 4), note + (has(7) || !has(8) ? 7 : 8), note + 12];
}
