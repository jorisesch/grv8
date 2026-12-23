// Drum moves: the ways a build climbs and a fill turns the bar around.
//
// The built-in songs used to share one build (the clap that goes from quarter to eighth to
// sixteenth notes) and a handful of fills. Here every move is written once for four roles
// (kick, snare, hat, perc), and applyMoves() puts a song's chosen moves on its own instruments:
//  - BUILD gets the drums of one move and keeps its own bass, chords, lead and sweep;
//    BUILD 2 is the same build with another move, and takes the second build in the chain.
//  - FILL 2 and FILL 3 are one-bar drum fills led by the kick (no bass, chords or melody).
// Which song plays which move is the table in song-moves.js.

import { trackSlug } from './notation.js';

const DRUMS = new Set(['kick', 'clap', 'snare', 'hat', 'perc', 'tom', 'cym']);
const BACK = '....x...'; // clap on 2 and 4
const FOUR = 'x...';

/**
 * Builds. Each role is a list of cells, one per equal section of the build (4 sections: a
 * 16-step build has one beat each, a 32-step build two). A cell repeats from the start of the
 * build, so '....x...' stays on 2 and 4 whatever the length. `end` replaces the last steps.
 * o is a ghost note, x a hit, X an accent: o to x to X is a crescendo.
 */
export const BUILD_MOVES = {
  // the classic: the clap doubles twice, the kick lets go on the last beat
  clapRamp: { kick: [FOUR, FOUR, FOUR, 'x.x.'], snare: ['x...', 'x...', 'x.x.', 'xxxx'], end: { kick: '....', snare: 'xxXX' } },
  // the kick doubles twice under a steady backbeat, then a beat of air
  kickRamp: { kick: ['x...', 'x...', 'x.x.', 'xxxx'], snare: [BACK, BACK, BACK, BACK], hat: ['..x.', '..x.', '..x.', '..x.'], end: { kick: '....', snare: '..xX', hat: '....' } },
  // the kick leaves halfway and a snare roll swells from ghost notes to accents
  snareSwell: { kick: [FOUR, FOUR, '....', '....'], snare: ['o.o.', 'oooo', 'xxxx', 'XXXX'] },
  // half time, then the backbeat, then every beat, then eighths
  halfTimeLift: { kick: [FOUR, FOUR, FOUR, 'x.x.'], snare: ['........x.......', BACK, 'x...', 'x.x.'], end: { snare: 'xxXX' } },
  // toms climb over a steady groove
  tomClimb: { kick: [FOUR, FOUR, FOUR, FOUR], snare: [BACK, BACK, BACK, BACK], perc: ['....', '..x.', 'x.x.', 'xxxx'], end: { kick: '....', snare: 'x.xX' } },
  // the hats open up while the kick thins out
  hatLift: { kick: ['x...', 'x...', 'x.......', '....'], snare: [BACK, BACK, BACK, 'x.x.'], hat: ['..x.', 'x.x.', 'xxxx', 'xxxx'], end: { snare: 'xxxX' } },
  // a galloping snare tightens into a roll
  gallop: { kick: [FOUR, FOUR, FOUR, FOUR], snare: [BACK, 'x..x', 'x.xx', 'xxxx'], end: { kick: '....', snare: 'XXXX' } },
  // kick and snare hit together in threes, then roll
  threes: { kick: ['x...', 'x..x..x.', 'x..x..x.', 'x.x.'], snare: [BACK, 'x..x..x.', 'x..x..x.', 'xxxx'], end: { kick: '....', snare: 'xxXX' } },
  // tension by taking away: hats and kick thin out to one pickup before the drop
  subtract: { kick: ['x...', 'x...', 'x...', 'x...', 'x.......', 'x.......', 'x...', '....'], snare: [BACK, BACK, BACK, '....'], hat: ['xxxx', 'x.x.', '..x.', '....'], end: { snare: '..xX' } },
  // groove, stop, roll
  stopStart: { kick: ['x...', 'x...', '....', 'x.x.'], snare: [BACK, BACK, 'x.x.', '....'], hat: ['..x.', '..x.', '....', 'xxxx'], end: { kick: 'xxxx', snare: '...X' } },
  // kick and snare both ramp, the kick a step ahead
  doubleRamp: { kick: ['x...', 'x.x.', 'x.x.', 'xxxx'], snare: [BACK, BACK, 'x.x.', 'xxxx'], end: { kick: '....', snare: 'XXXX' } },
  // a sixteenth-note snare rush over a full kick, quiet to loud
  snareRush: { kick: [FOUR, FOUR, FOUR, FOUR], snare: ['oooo', 'oooo', 'xxxx', 'XXXX'], hat: ['..x.', '..x.', '..x.', '..x.'] },
  // the percussion leads: threes, then a gallop, then a roll
  percLead: { kick: [FOUR, FOUR, FOUR, FOUR], snare: [BACK, BACK, BACK, BACK], perc: ['x..x..x.', 'x..x..x.', 'x.xx', 'xxxx'], end: { kick: '....', snare: 'x.xX' } },
  // kick on every eighth from the start, the clap closes in late
  drive: { kick: ['x.x.', 'x.x.', 'x.x.', 'xxxx'], snare: [BACK, BACK, 'x...', 'x.x.'], end: { kick: 'x...', snare: 'xxXX' } },
};

/** One-bar fills, kick first. Four-on-the-floor songs. */
export const FILL_MOVES = {
  kickRamp: { kick: 'x...x...x.x.xxxx', snare: '....x..........X' },
  kickRoll: { kick: 'x...x...xxxxxxxx', snare: '....x...........' },
  dropRoll: { kick: 'x...x.......xxxx', snare: '....x...x.x.....' },
  answer: { kick: 'x.x.....x.x.....', snare: '....x.x.....xxxX' },
  gallop: { kick: 'x.xxx.xxx.xxxxxx', snare: '....x.......x...' },
  tresillo: { kick: 'x..x..x.x..x..x.', snare: '....x.......x.xX' },
  air: { kick: 'x...x...x.x.....', snare: '....x.........xX' },
  doubles: { kick: 'xx..xx..xx..xxxx', snare: '....x.......x...' },
  stumble: { kick: 'x.....x..x..xxxx', snare: '....x.....x.....' },
  threes: { kick: 'x..x..x..x..x.xx', snare: '....x..........X' },
  swell: { kick: 'o.o.x.x.xxxxXXXX', snare: '....x...........' },
  offbeat: { kick: 'x...x....x.x.xxx', snare: '....x...x...x...' },
  halt: { kick: 'x.......x...xxxx', snare: '....x...........' },
  bursts: { kick: 'x...xxxxx...xxxx', snare: '..x...........x.' },
  skip: { kick: 'x...x..x..x.xxxx', snare: '....x.......x...' },
  lurch: { kick: 'x..x..x..x..x..x', snare: '....x.....x...xX' },
  late: { kick: 'x...x...x....xxx', snare: '....x.......X...' },
  pairs: { kick: 'x.x.x.x.xx.xx.xx', snare: '....x.......x...' },
  push: { kick: 'x...x..xx..xx.xx', snare: '....x...........' },
  hammer: { kick: 'xxxxx...xxxxx...', snare: '....x.x.....x.xX' },
  climb: { kick: 'x...x.x.x.xxxxxX', snare: '....x...........' },
  sway: { kick: 'x..xx..xx..xxxxx', snare: '....x.......x...' },
  trip: { kick: 'x...x...xx.xx.x.', snare: '....x.........xX' },
  stutter: { kick: 'xx.xx...xx.xxxxx', snare: '....x.x.........' },
};

/** One-bar fills for songs with a broken beat (drum and bass, garage, dubstep...). */
export const BREAK_FILL_MOVES = {
  tumble: { kick: 'x.....x...x.xxxx', snare: '....x....x.....X' },
  duck: { kick: 'x..x....x.x...xx', snare: '....x.......x...' },
  dropRoll: { kick: 'x.....xx....xxxx', snare: '....x...x.x.....' },
  cross: { kick: 'x.x.......x.x.xx', snare: '....x..x.......X' },
  shove: { kick: 'x....x..x...xxxx', snare: '....x.....x.....' },
  doubles: { kick: 'xx....x.xx..xxxx', snare: '....x.......x..X' },
  early: { kick: 'x.....x.xxxx....', snare: '....x.......xxXX' },
  scatter: { kick: 'x..x..x..x.xxxxx', snare: '....x...........' },
  hop: { kick: 'x.....x.x..x.xxx', snare: '....x...........' },
  swell: { kick: 'o.....o.x.x.XXXX', snare: '....x.....x.....' },
};

/** A little of the song's own hats or percussion around a fill. Sparse: the kick leads. */
export const GARNISH = [
  '..x...x...x...x.',
  '................',
  'x.x.x.x.x.x.x.x.',
  '..x...x.........',
  '..........x...xx',
  '.x...x...x...x..',
  'xxxxxxxx........',
  '...x...x...x....',
];

const group = (s) => s.match(/.{1,4}/g).join(' ');

/** The steps of one role of a build move, n steps long. */
export function buildLine(cells, n, end = '') {
  const sec = n / cells.length;
  let out = '';
  for (let i = 0; i < n; i++) { const cell = cells[Math.floor(i / sec)]; out += cell[i % cell.length]; }
  return end ? out.slice(0, n - end.length) + end : out;
}

/** Which track plays which role: { kick, snare, hat, perc } as track indexes (or -1). */
export function drumRoles(tracks) {
  const m = tracks.map((t) => t.machine);
  const slug = tracks.map(trackSlug);
  const first = (test, skip = -1) => m.findIndex((x, i) => i !== skip && test(x, slug[i]));
  const kick = first((x) => x === 'kick');
  let snare = first((x) => x === 'clap' || x === 'snare');
  if (snare < 0) snare = first((x, s) => x === 'smp' && s === 'gate');
  if (snare < 0) snare = first((x) => x === 'perc');
  const hat = first((x) => x === 'hat');
  let perc = first((x) => x === 'tom', snare);
  if (perc < 0) perc = first((x) => x === 'perc', snare);
  return { kick, snare, hat, perc };
}

/** Is this song four on the floor? Looks at the kick of its drop (or busiest part). */
export function isFourFloor(kickSteps) {
  return [0, 4, 8, 12].every((i) => kickSteps[i]);
}

// a drum pattern as text for one track: 'x.x.' for drum machines, notes for the sampler
function line(track, pattern) {
  const slug = trackSlug(track);
  if (track.machine !== 'smp') return `${slug}: ${group(pattern)}`;
  const tok = { '.': '.', o: "c4'", x: 'c4', X: 'c4!' };
  return `${slug}: ${[...pattern].map((c) => tok[c]).join(' ')}`;
}

const slugOf = (textLine) => textLine.slice(0, textLine.indexOf(':')).trim();

/** The text of a build with the drums of `move` and the rest of `text` kept. */
export function buildText(text, tracks, moveName, n, fourFloor = true) {
  const move = BUILD_MOVES[moveName];
  if (!move) throw new Error(`no build move "${moveName}"`);
  const roles = drumRoles(tracks);
  const bySlug = new Map(tracks.map((t) => [trackSlug(t), t]));
  // a song with a broken beat keeps its own kick under a move whose kick is plain four on the floor
  const ownKick = !fourFloor && move.kick.every((c) => c === FOUR);
  const isDrum = (l) => { const t = bySlug.get(slugOf(l)); return DRUMS.has(t?.machine) || t === tracks[roles.snare]; };
  const kept = text.split('\n').filter((l) => l.trim() && (!isDrum(l) || (ownKick && bySlug.get(slugOf(l)) === tracks[roles.kick])));
  const drums = [];
  for (const role of ['kick', 'snare', 'hat', 'perc']) {
    if (!move[role] || roles[role] < 0 || (role === 'kick' && ownKick)) continue;
    drums.push(line(tracks[roles[role]], buildLine(move[role], n, move.end?.[role])));
  }
  return `\n${[...drums, ...kept].join('\n')}`;
}

/** The text of a one-bar fill: the move on kick and snare, a garnish on hats or percussion. */
export function fillText(tracks, moveName, garnish, fourFloor = true) {
  const move = (fourFloor ? FILL_MOVES : BREAK_FILL_MOVES)[moveName];
  if (!move) throw new Error(`no fill move "${moveName}"`);
  const roles = drumRoles(tracks);
  const out = [line(tracks[roles.kick], move.kick)];
  if (roles.snare >= 0) out.push(line(tracks[roles.snare], move.snare));
  const g = GARNISH[garnish];
  // odd garnishes go to the percussion, even ones to the hats, when the song has both
  const on = [roles.perc, roles.hat].filter((i) => i >= 0);
  if (on.length && /[^.]/.test(g)) out.push(line(tracks[on[garnish % on.length]], g));
  return `\n${out.join('\n')}`;
}

/**
 * Adds a song's moves to its parts. `parts` is { NAME: { text, len, ... } }, `song` the chain
 * as [[name, repeat], ...], `fill` the name of its own fill part, `moves` its row of the table:
 * { build: move, fills: [[move, garnish], [move, garnish]] }.
 * Returns { parts, song, fills } (new objects; fills is the list of fill part names).
 */
export function applyMoves({ parts, song, fill, tracks, moves, fourFloor }) {
  if (!moves) return { parts, song, fills: fill ? [fill] : [] };
  // what the song wrote itself stays as it is: its BUILD and its FILL are never replaced
  const out = {};
  let buildName = null;
  for (const [name, spec] of Object.entries(parts)) {
    out[name] = spec;
    if (!buildName && moves.build && /^(BUILD|LIFT|RISE)$/.test(name)) {
      buildName = name;
      out[`${name} 2`] = { ...spec, text: buildText(spec.text, tracks, moves.build, spec.len ?? 16, fourFloor) };
    }
  }
  const fills = fill ? [fill] : [];
  (moves.fills ?? []).forEach(([m, g], i) => {
    const name = `${fill ?? 'FILL'} ${i + 2}`;
    out[name] = { text: fillText(tracks, m, g, fourFloor) };
    fills.push(name);
  });
  // the second time the chain builds, it builds the other way
  let seen = 0;
  const chain = song.map(([name, repeat]) => (name === buildName && seen++ === 1 ? [`${name} 2`, repeat] : [name, repeat]));
  return { parts: out, song: chain, fills };
}

/**
 * A new one-bar drum fill for any song, yours included: a kick move picked at random, with a bit
 * of hats or percussion. `kickSteps` is the kick of the part that plays (to tell a broken beat).
 * Returns { name, text }, or null when the song has no kick track.
 */
export function randomFill(tracks, kickSteps, rng = Math.random) {
  if (drumRoles(tracks).kick < 0) return null;
  const fourFloor = !kickSteps?.some(Boolean) || isFourFloor(kickSteps);
  const names = Object.keys(fourFloor ? FILL_MOVES : BREAK_FILL_MOVES);
  const name = names[Math.floor(rng() * names.length)];
  return { name, text: fillText(tracks, name, Math.floor(rng() * GARNISH.length), fourFloor) };
}
