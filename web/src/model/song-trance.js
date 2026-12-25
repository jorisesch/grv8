// DICE for a trance song, in the shape such a record has: a long intro that adds one thing at a time, an
// arpeggio whose filter opens over many bars, a breakdown where the lead comes in quietly, a climb of
// eight bars and then everything at once. An arpeggio, a lead and chords each have a track of their own.
//
// The filter sweeps are steps like any other: every note carries its own CUTOFF, a little higher than the
// one before, and a sweep runs on from one part into the next. Nothing has to be turned while it plays.

import { buildSong, hold } from './song-build.js';
import { noteName } from './notation.js';

const FOUR = 'x... x... x... x...';
const BACKBEAT = '.... x... .... x...';
/** Hats: the pattern of a beat, and which of its hits ring open. */
const HATS = [['ooXo', [0, 0, 1, 0]], ['o.Xo', [0, 1, 0]], ['xoXo', [0, 0, 1, 0]], ['.oXo', [0, 1, 0]]];
const MINOR = [0, 2, 3, 5, 7, 8, 10];
// one chord per bar, as places in the minor scale
const ROWS = [[0, 5, 2, 6], [0, 5, 6, 0], [0, 6, 5, 6], [0, 3, 5, 6], [5, 6, 0, 0], [0, 2, 5, 6], [0, 5, 3, 4], [5, 6, 0, 2], [0, 0, 5, 6]];

// a bar of bass: R the chord's root, O an octave up
const BASSES = ['.RRO .RRO .RRO .RRO', '..R. ..R. ..R. ..R.', '..RR ..RR ..RR ..RO', '.ROR .ROR .ROR .ROR', '.RR. .RR. .RR. .RRO'];
// the arpeggio climbs a ladder: root, third, fifth, octave, and the third above. Six against sixteen rolls over the bar
const ARPS = [[0, 2, 1, 3, 2, 4, 3, 1], [0, 1, 2, 3, 4, 3, 2, 1], [3, 0, 2, 0, 1, 0, 2, 0], [4, 3, 2, 1], [0, 2, 3, 0, 2, 4], [0, 3, 2, 3, 1, 3, 2, 3], [2, 3, 4, 0, 1, 2]];
const ARP_GRIDS = ['xxxx xxxx xxxx xxxx', 'xxxx xxxx xxxx xxxx', 'x.xx x.xx x.xx x.xx', 'xx.x x.xx .xx. xxxx'];
// two bars of lead: where its notes start. The last ones hold until the next
const RIPPLE = [0, 1, 2, 3, 4, 5, 6, 5, 4, 3, 2, 1];
/** Arpeggios in thirty-seconds: the one or two places on a ladder of eight chord notes that step k of a bar plays. */
export const FAST_ARPS = {
  // up two octaves and down again, over the bar line of every beat
  RIPPLE: (k) => [RIPPLE[(2 * k) % 12], RIPPLE[(2 * k + 1) % 12]],
  // falls from the top in every beat, each time from another place
  CASCADE: (k) => { const top = [7, 6, 7, 5][k >> 2]; return [2 * (k % 4), 2 * (k % 4) + 1].map((n) => (top - n + 8) % 8); },
  // every note with its octave
  OCTAVES: (k) => { const low = [0, 2, 1, 2, 0, 1, 2, 1][k % 8]; return [low, low + 3]; },
  // sixteenths with a quick turn in every beat, and a run at the end of the bar
  FLUTTER: (k) => (k >= 12 ? [k - 11, k - 9] : k % 4 === 2 ? [4, 3] : [[[0, 2, 0, 1], [1, 3, 0, 2], [2, 4, 0, 1]][k >> 2][k % 4]]),
};
const TUNES = [
  ['x..x ..x. ..x. .x..', 'x..x ..x. ..x. x.x.'], ['x... ..x. x... x...', 'x... ..x. x.x. x...'], ['x.x. x..x ..x. x...', 'x.x. x..x .... ..x.'],
  ['x... x..x ..x. ..x.', 'x... .... x.x. x.x.'], ['x..x ..x. x..x ..x.', 'x... .... ..x. ..x.'], ['..x. x.x. x..x ..x.', '..x. x.x. x... ....'],
];
const CHORDS = ['x_.x _.x_ .x_. x_x_', '.. x_ .. x_ .. x_ .. x_', 'x_.x _.x_ .... x_x_', 'x_.. x_.. x_x_ ..x_'];
const GATES = ['xx.x xx.x xx.x xx.x', 'x.xx x.xx x.xx x.xx', 'xxx. xxx. xxx. xxxx', 'x.xx .xx. x.xx .xxx'];

/** Ways across the stereo picture, from -1 left to 1 right: a slow circle of two bars, note by note, in threes, in pairs. */
const PATHS = [
  (i) => Math.sin((i / 32) * 2 * Math.PI),
  (i) => (i % 2 ? 1 : -1),
  (i) => (i % 3) - 1,
  (i) => (i % 4 < 2 ? -1 : 1),
];

const saw = (o) => ['ssaw', { detune: 0.6, layer: 0.42, cutoff: 7500, res: 0.1, envAmt: 0.08, fdecay: 0.9, attack: 0.004, release: 0.35, ...o }];
const LEADS = [
  saw({ detune: 0.72, layer: 0, cutoff: 11000, envAmt: 0, attack: 0.012, release: 0.4 }),
  saw({ detune: 0.5, layer: -0.9, cutoff: 9000, envAmt: 0.05, attack: 0.004, release: 0.3 }),
  saw({ detune: 0.35, layer: 0.9, cutoff: 8000, res: 0.2, envAmt: 0.12, fdecay: 0.5, release: 0.25 }),
];
const ARP_SOUNDS = [
  saw({ detune: 0.55, layer: 0.5, cutoff: 540, res: 0.2, envAmt: 0.52, fdecay: 0.28, attack: 0.001, release: 0.3 }),
  saw({ detune: 0.25, layer: 0, cutoff: 700, res: 0.45, envAmt: 0.4, fdecay: 0.16, attack: 0.001, release: 0.16 }),
  saw({ detune: 0.4, layer: -0.8, cutoff: 600, res: 0.35, envAmt: 0.46, fdecay: 0.2, attack: 0.001, release: 0.2 }),
];
const BASS_SOUNDS = [
  { wave: 0.25, sub: 0.7, cutoff: 480, res: 0.25, envAmt: 0.45, fdecay: 0.12, drive: 0.35, release: 0.05 },
  { wave: 0.1, sub: 0.6, cutoff: 620, res: 0.4, envAmt: 0.5, fdecay: 0.09, drive: 0.45, release: 0.04 },
  { wave: 0.8, sub: 0.8, cutoff: 420, res: 0.2, envAmt: 0.4, fdecay: 0.14, drive: 0.25, release: 0.05 },
];
/** The chords track as a slow pad while the drums are out, and as a gate that chops it. */
const PAD = { layer: -0.4, attack: 0.5, release: 2.2, amp: 0.4 };
const GATE = { layer: -0.4, attack: 0.003, release: 0.09, amp: 0.46 };

// The arrangements: part and rounds of four bars. All of them open slowly and end the same way.
const START = [['INTRO', 4], ['BASS IN', 2], ['ARP IN', 1], ['ARP UP', 1], ['GROOVE', 2]];
const RISE = [['BREAK', 1], ['LEAD', 1], ['CLIMB', 1], ['BUILD', 1]];
const PEAK = [['DROP', 1], ['ANSWER', 1], ['DROP', 1], ['ANSWER', 1]];
const END = [['ARP DOWN', 1], ['OUTRO', 3]];
const SHAPES = [
  [...START, ...RISE, ...PEAK, ['GROOVE', 2], ['PADS', 1], ...RISE, ...PEAK, ...END],
  [...START, ...RISE, ...PEAK, ['GROOVE', 1], ['PADS', 1], ['LEAD', 1], ['CLIMB', 1], ['BUILD', 1], ...PEAK, ...END],
  // a short lift first, then the long breakdown
  [...START, ['BREAK', 1], ['CLIMB', 1], ['BUILD', 1], ['DROP', 1], ['ANSWER', 1], ['GROOVE', 2], ['PADS', 2], ...RISE, ...PEAK, ...END],
];

/**
 * A trance song. `moves` are the drum moves of its second build and its fills (drum-moves.js).
 * `fast`: one of FAST_ARPS, or null for sixteenths; left out, the dice choose. Returns the project with its key.
 */
export function buildTrance({ name, bpm, moves, rng, fast }) {
  const pick = (list) => list[Math.floor(rng() * list.length)];
  const root = Math.floor(rng() * 12);
  const row = pick(ROWS);
  // a note of the scale: place 0 is the root at or above `low`
  const at = (low) => { const home = low + ((((root - low) % 12) + 12) % 12); return (d) => home + 12 * Math.floor(d / 7) + MINOR[((d % 7) + 7) % 7]; };
  const line = (tokens) => tokens.map((t) => (typeof t === 'number' ? noteName(t) : t)).join(' ');
  const cells = (text) => [...text.replaceAll(' ', '')];
  const bars = (fn) => row.map(fn).flat();

  const bassNote = (d) => { const n = at(28)(d); return n > 40 ? n - 12 : n; };
  const bassGrid = cells(pick(BASSES));
  const bass = `bass: ${line(bars((d) => bassGrid.map((c) => (c === 'R' ? bassNote(d) : c === 'O' ? bassNote(d) + 12 : '.'))))}`;

  // each chord in the turn that lies closest to the middle, so that the row moves by small steps
  const chord = (d, middle) => [0, 2, 4].map((k) => { const n = at(0)(d + k); return n + 12 * Math.round((middle - n) / 12); }).sort((a, b) => a - b);
  const stack = (d, middle) => chord(d, middle).map(noteName).join('+');
  const pad = `chords: ${bars((d) => hold(stack(d, 58))).join(' ')}`;
  const chopped = (text) => `chords: ${line(bars((d) => cells(text).map((c) => (c === 'x' ? stack(d, 62) : c))))}`;
  const chords = chopped(pick(CHORDS));
  const gate = chopped(pick(GATES));

  const way = pick(ARPS);
  const rolled = rng() < 0.4 ? null : pick(Object.keys(FAST_ARPS));
  const quick = fast === undefined ? rolled : fast;
  const arpGrid = cells(pick(ARP_GRIDS)).map((x) => (quick ? 'x' : x)); // a fast one leaves no holes
  const arp = `arp: ${line(bars((d) => {
    const c = chord(d, 63);
    const ladder = [...c, c[0] + 12, c[1] + 12];
    let n = 0;
    return arpGrid.map((x) => (x === 'x' ? ladder[way[n++ % way.length]] : '.'));
  }))}`;

  // The lead: a rhythm of two bars, heard twice. Its strong notes belong to the chord, the others walk
  // through the scale. The answer has the same rhythm, starts higher and comes home.
  const rhythm = pick(TUNES).map(cells);
  const contour = Array.from({ length: 2 }, () => Array.from({ length: 16 }, rng));
  const lead = (start, home) => {
    const note = at(66);
    const inChord = (p, d) => [0, 2, 4].includes((((p - d) % 7) + 7) % 7);
    const nearest = (p, d) => [0, -1, 1, -2, 2].map((k) => p + k).find((q) => inChord(q, d));
    let p = start;
    const out = row.flatMap((d, b) => {
      let n = 0;
      return rhythm[b % 2].map((x, k) => {
        if (x !== 'x') return '_';
        const m = contour[b % 2][n++];
        if (n === 1) p = nearest(b % 2 ? p : start + (b === 2 ? 1 : 0), d);
        else p += m < 0.42 ? -1 : m < 0.72 ? 1 : m < 0.86 ? 2 : -2;
        p = Math.max(-2, Math.min(8, p));
        if (k % 4 === 0) p = nearest(p, d);
        return note(p);
      });
    });
    if (home) { // the last note is held: the chord's own root or fifth
      const last = out.findLastIndex((x) => x !== '_' && x !== '.');
      out[last] = note(nearest(Math.max(-2, Math.min(8, p)), row.at(-1)));
    }
    if (out[0] === '_') out[0] = '.'; // a phrase that starts after the beat
    for (let i = 1; i < out.length && out[i - 1] === '.' && out[i] === '_'; i++) out[i] = '.';
    return `lead: ${line(out)}`;
  };
  const first = Math.floor(rng() * 3) + 1;
  const tune = lead(first, false);
  const answer = lead(first + 2, true);

  const [hatBeat, open] = pick(HATS);
  const hat = `hat: ${Array(4).fill(hatBeat).join(' ')}`;
  const hatHits = { hat: { decay: open.map((o) => (o ? 0.15 : 0.03)) } };
  const kick = `kick: ${FOUR}`;
  const clap = `clap: ${BACKBEAT}`;
  const drums = [kick, clap, hat];
  const roll = 'clap: x...x...x...x... x...x...x...x... x.x.x.x.x.x.x.x. xxxxxxxxxxxxxxXX';
  const rise = `sweep: ${'x' + '_'.repeat(63)}`;
  const part = (lines, more = {}) => ({ len: 64, text: `\n${lines.join('\n')}`, ...(lines.includes(hat) ? { hits: hatHits } : {}), ...more });

  const tracks = [
    ['KICK', 'kick', { amp: 1 }, { tune: 48 + rng() * 5, decay: 0.32 + rng() * 0.1, drive: 0.5, click: 0.65, sweep: 5.5, pdecay: 0.04 }],
    ['CLAP', 'clap', { amp: 0.5, revSend: 0.32 }, { tone: 1200 + rng() * 500, decay: 0.26, spread: 0.01, snap: 0.65 }],
    ['HAT', 'hat', { amp: 0.3, pan: 0.08 }, { decay: 0.15, tone: 8600 + rng() * 1400, metal: 0.55 }],
    ['BASS', 'bass', { amp: 0.6 }, pick(BASS_SOUNDS)],
    ['LEAD', ...spread(pick(LEADS), { amp: 0.55, revSend: 0.4, dlySend: 0.34 })],
    ['CHORDS', ...spread(saw({ release: 0.3 }), { amp: 0.5, revSend: 0.34, dlySend: 0.2 })],
    ['ARP', ...spread(pick(ARP_SOUNDS), { amp: quick ? 0.52 : 0.46, revSend: 0.34, dlySend: 0.4 })],
    ['SWEEP', 'sweep', { amp: 0.22, revSend: 0.5 }, { lo: 250, hi: 12000, res: 0.35, dir: 1 }],
  ];
  if (quick) tracks[6][3] = { ...tracks[6][3], fdecay: 0.12, release: 0.12 }; // short notes, or they run together
  const project = buildSong({
    name, bpm, tracks, moves, fill: 'FILL', song: pick(SHAPES),
    master: { volume: 0.72, duck: 0.78, duckRelease: 0.2, revSize: 0.82, revDamp: 0.4, dlyFb: 0.45 },
    parts: {
      INTRO: part([kick, hat]),
      'BASS IN': part([kick, clap, hat, bass]),
      'ARP IN': part([...drums, bass, arp]),
      'ARP UP': part([...drums, bass, arp, rise]),
      GROOVE: part([...drums, bass, arp]),
      PADS: part([pad], { locks: { chords: { ...PAD, cutoff: 1400 } } }),
      BREAK: part([pad, arp], { locks: { chords: PAD } }),
      LEAD: part([pad, tune, arp], { locks: { chords: PAD } }),
      CLIMB: part([`kick: ${'.'.repeat(16)} ${'.'.repeat(16)} ${FOUR} ${FOUR}`, gate, tune, arp], { locks: { chords: GATE } }),
      BUILD: part([`kick: ${FOUR} ${FOUR} ${FOUR} x... x... x.x. ....`, roll, gate, arp, rise], { locks: { chords: GATE } }),
      DROP: part([...drums, bass, chords, tune, arp]),
      ANSWER: part([...drums, bass, chords, answer, arp]),
      'ARP DOWN': part([...drums, bass, arp]),
      OUTRO: part([kick, hat, bass]),
      FILL: { text: '\nkick: x... x... x.x. ....\nclap: .... x... x.xx xxXX' },
    },
  });

  // Thirty-seconds: a step that hits twice. The claps before the drop, and in some songs the end of every
  // second bar of the arpeggio.
  const twice = (names, track, where) => {
    const ti = project.tracks.findIndex((t) => t.name === track);
    for (const p of project.parts) if (names.includes(p.name)) p.tracks[ti].forEach((s, i) => { if (s && where(i)) s.retrig = 2; });
  };
  twice(['BUILD', 'BUILD 2'], 'CLAP', (i) => i >= 56);
  const ending = rng() < 0.5;
  if (ending && !quick) twice(['ARP UP', 'BUILD', 'BUILD 2', 'DROP', 'ANSWER'], 'ARP', (i) => i % 32 >= 30);

  // A fast arpeggio: two different notes in one step. The song begins with sixteenths and takes off later.
  if (quick) {
    const ti = project.tracks.findIndex((t) => t.name === 'ARP');
    for (const p of project.parts) if (/^(ARP UP|CLIMB|BUILD|DROP|ANSWER)/.test(p.name)) p.tracks[ti].forEach((s, i) => {
      const c = chord(row[i >> 4], 63);
      const ladder = [...c, ...c.map((n) => n + 12), c[0] + 24, c[1] + 24];
      const [a, b] = FAST_ARPS[quick](i % 16).map((k) => ladder[k]);
      s.notes = b == null ? [a] : [a, b].sort((x, y) => x - y);
      if (b != null) Object.assign(s, { retrig: 2, arp: b > a ? 'up' : 'down' });
    });
  }

  // The sweeps: a track, the parts it runs through one after another, and the filter from and to (Hz).
  const base = Object.fromEntries(project.tracks.map((t) => [t.name, t.params.cutoff]));
  const top = 2.2 + rng() * 0.8;
  sweep(project, 'BASS', ['BASS IN'], base.BASS * 0.4, base.BASS);
  sweep(project, 'ARP', ['ARP IN', 'ARP UP'], base.ARP * 0.38, base.ARP * top);
  sweep(project, 'ARP', ['BREAK', 'LEAD'], base.ARP * 0.45, base.ARP * 1.2);
  sweep(project, 'ARP', ['CLIMB', 'BUILD', 'BUILD 2'], base.ARP * 1.2, base.ARP * 4.5);
  sweep(project, 'ARP', ['DROP', 'ANSWER'], base.ARP * 1.3, base.ARP * top);
  sweep(project, 'ARP', ['ARP DOWN'], base.ARP, base.ARP * 0.35);
  sweep(project, 'CHORDS', ['BREAK', 'LEAD'], 1400, 4200);
  sweep(project, 'CHORDS', ['CLIMB', 'BUILD', 'BUILD 2'], 600, 8500);
  sweep(project, 'LEAD', ['LEAD', 'CLIMB'], 1500, base.LEAD);
  sweep(project, 'BASS', ['OUTRO'], base.BASS * 0.75, base.BASS * 0.45);

  // Left and right, a PAN in every step: the arpeggio moves, gated chords and hats a little, and kick, clap,
  // bass and lead stay in the middle.
  const wide = 0.55 + rng() * 0.3;
  const path = pick(PATHS);
  const pan = (track, where, only = () => true) => {
    const ti = project.tracks.findIndex((t) => t.name === track);
    for (const p of project.parts) if (only(p.name)) p.tracks[ti].forEach((s, i) => { if (s) s.locks = { ...s.locks, pan: Math.round(where(i) * 100) / 100 }; });
  };
  const calm = (name) => ['PADS', 'BREAK', 'LEAD'].includes(name);
  pan('ARP', (i) => path(i) * wide, (name) => !calm(name));
  pan('ARP', (i) => PATHS[0](i) * 0.85, calm);
  pan('CHORDS', (i) => (i % 4 < 2 ? -0.35 : 0.35), (name) => /^(CLIMB|BUILD)/.test(name));
  pan('HAT', (i) => (i % 4 === 2 ? 0.08 : i % 2 ? 0.3 : -0.2));
  project.key = { root, scale: 0 };
  return project;
}

const spread = ([machine, params], mix) => [machine, mix, params];

/** Opens or closes a track's filter step by step through parts that follow each other. 'BUILD 2' takes the place of BUILD. */
function sweep(project, trackName, names, from, to) {
  const ti = project.tracks.findIndex((t) => t.name === trackName);
  const order = names.filter((n) => n !== 'BUILD 2');
  const total = order.length * 64 - 1;
  for (const name of names) {
    const part = project.parts.find((p) => p.name === name);
    const start = order.indexOf(name === 'BUILD 2' ? 'BUILD' : name) * 64;
    part?.tracks[ti].forEach((s, i) => { if (s) s.locks = { ...s.locks, cutoff: Math.round(from * (to / from) ** ((start + i) / total)) }; });
  }
}
