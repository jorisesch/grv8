// Shared by the song files: turns a compact song description into a project.

import { MASTER_PARAMS } from './machines.js';
import { PART_COLORS, makePart, makeTrack } from './project.js';
import { parsePart, trackSlug } from './notation.js';
import { applyMoves } from './drum-moves.js';
import { SONG_MOVES } from './song-moves.js';

export function buildSong({ name, bpm, swing = 0, tracks: trackSpecs, parts: ownParts, song: ownSong, fill, master = {} }) {
  const tracks = trackSpecs.map(([tname, machine, mix, params, lfos]) => {
    const track = makeTrack(tname, machine, mix, params);
    // optional fifth item: up to two LFOs, { dest, wave, rate, depth }
    (lfos ?? []).forEach((lfo, i) => { track.lfos[i] = { ...track.lfos[i], ...lfo }; });
    return track;
  });
  const slugs = tracks.map(trackSlug);
  // the song's builds and fills get their drum moves (see drum-moves.js and song-moves.js)
  const moves = SONG_MOVES[name];
  const { parts: partSpecs, song, fills: fillNames } = applyMoves({ parts: ownParts, song: ownSong, fill, tracks, moves, fourFloor: !moves?.breaks });
  const parts = Object.entries(partSpecs).map(([pname, spec], i) => {
    const len = spec.len ?? 16;
    // A line must fill the part a whole number of times, or it would drift against the bar.
    for (const line of spec.text.split('\n').filter((l) => l.trim())) {
      const n = parsePart(line, tracks, null, 1).length;
      if (len % n !== 0) throw new Error(`${name} / ${pname}: "${line.trim().slice(0, 40)}..." has ${n} steps in a ${len}-step part`);
    }
    const part = makePart(pname, tracks, spec.text, len, PART_COLORS[i % PART_COLORS.length]);
    // locks: { trackSlug: { param: value } } applies to every step of that track in this part
    for (const [slug, locks] of Object.entries(spec.locks ?? {})) {
      for (const step of part.tracks[slugs.indexOf(slug)]) if (step) step.locks = { ...locks };
    }
    // hits: { trackSlug: { param: [v0, v1, ...] } } locks the track's hits in turn, cycling: the
    // sampler's way to chop (hit 1 plays HEY, hit 2 HA...). null in the list leaves that hit alone.
    for (const [slug, lists] of Object.entries(spec.hits ?? {})) {
      const ti = slugs.indexOf(slug);
      if (ti < 0) throw new Error(`${name} / ${pname}: no track "${slug}" for hits`);
      part.tracks[ti].filter(Boolean).forEach((step, n) => {
        for (const [param, list] of Object.entries(lists)) {
          const v = list[n % list.length];
          if (v != null) step.locks = { ...step.locks, [param]: v };
        }
      });
    }
    return part;
  });
  const id = Object.fromEntries(parts.map((p) => [p.name, p.id]));
  return {
    version: 1,
    name,
    synths: [],
    bpm,
    swing,
    tracks,
    parts,
    fillPart: fill ? id[fill] : null,
    fills: fillNames.map((n) => id[n]),
    scenes: [null, null, null, null],
    song: song.map(([n, repeat]) => ({ part: id[n], repeat })),
    master: { ...Object.fromEntries(MASTER_PARAMS.map((s) => [s.key, s.def])), ...master },
  };
}

/** One note or chord held for n steps. */
export const hold = (note, n = 16) => [note, ...Array(n - 1).fill('_')].join(' ');
/** One bar per item: bars((root) => `...16 steps...`, ['a1', 'f1']). */
export const bars = (fn, items) => items.map((it) => fn(...[].concat(it))).join('   ');
