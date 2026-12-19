// INFINITY: the last album, one song that never repeats. Each time it comes round it is written
// afresh from a seed (a house, techno or acid track in a key and form of its own), its hats,
// percussion and lead evolve while they play (G), and DJ mode mixes it into the next one. The
// key moves round the circle of fifths and the tempo rises and falls slowly, so hours of it
// still sound like one set. After six hours of music DJ mode moves on to the first album.
//
// Every episode is an ordinary project: it can be edited, saved or stopped like any song.

import { buildSong, hold } from './song-build.js';
import { buildForm, chainBars, FORMS } from './forms.js';
import { SCALES, seeded } from './gen.js';
import { euclid } from './patterns.js';
import { noteName } from './notation.js';

export const INFINITY_NAME = 'INFINITY';
export const INFINITY_SECONDS = 6 * 60 * 60;

const MODES = { minor: 'MINOR', dorian: 'DORIAN', phryg: 'PHRYG' };
const FLAVORS = {
  house: { modes: ['minor', 'dorian', 'dorian'], swing: 0.1, label: 'HOUSE' },
  techno: { modes: ['minor', 'phryg', 'minor'], swing: 0, label: 'TECHNO' },
  acid: { modes: ['minor', 'phryg', 'dorian'], swing: 0.04, label: 'ACID' },
};
// Progressions as scale degrees, one chord per bar.
const PROGRESSIONS = [[0, 5, 2, 6], [0, 3, 4, 0], [0, 6, 5, 6], [0, 0, 5, 4], [0, 2, 5, 6], [0, 5, 3, 4], [0, 3, 0, 6]];

const KITS = {
  house: [
    ['KICK', 'kick', { amp: 0.96 }, { tune: 46, decay: 0.4, drive: 0.45, click: 0.5 }],
    ['CLAP', 'clap', { amp: 0.45, revSend: 0.3 }, { tone: 1400, decay: 0.28, spread: 0.01, snap: 0.6 }],
    ['C.HAT', 'hat', { amp: 0.24, pan: 0.15 }, { decay: 0.05, tone: 10000, metal: 0.3 }],
    ['O.HAT', 'hat', { amp: 0.24, pan: -0.1 }, { decay: 0.14, tone: 9500, metal: 0.6 }],
    ['PERC', 'tom', { amp: 0.3, pan: -0.25, revSend: 0.25, dlySend: 0.2 }, { tune: 190, decay: 0.15, bend: 1.3, skin: 0.4, drive: 0.15 }],
    ['BASS', 'bass', { amp: 0.6 }, { wave: 0.8, sub: 0.6, cutoff: 600, res: 0.18, envAmt: 0.4, fdecay: 0.1, drive: 0.3, release: 0.06 }],
    ['LEAD', 'pluck', { amp: 0.3, pan: 0.2, revSend: 0.3, dlySend: 0.45 }, { index: 1.5, ratio: 2, decay: 0.3, cutoff: 5000 }],
    ['PAD', 'pad', { amp: 0.2, revSend: 0.65 }, { attack: 0.6, release: 1.8, cutoff: 1800, detune: 0.5, motion: 0.4 }],
  ],
  techno: [
    ['KICK', 'kick', { amp: 0.95 }, { tune: 42, decay: 0.6, drive: 0.6, click: 0.35 }],
    ['CLAP', 'clap', { amp: 0.4, revSend: 0.35 }, { tone: 1100, decay: 0.3, spread: 0.012, snap: 0.5 }],
    ['C.HAT', 'hat', { amp: 0.26, pan: -0.15 }, { decay: 0.03, tone: 9000 }],
    ['O.HAT', 'hat', { amp: 0.25, pan: 0.15 }, { decay: 0.25, tone: 8500, metal: 0.75 }],
    ['PERC', 'perc', { amp: 0.4, pan: 0.25, revSend: 0.25, dlySend: 0.3 }, { freq: 900, decay: 0.05, noise: 0.15, ring: 0.4 }],
    ['BASS', 'bass', { amp: 0.6, revSend: 0.2 }, { wave: 0, sub: 0.9, cutoff: 200, res: 0.2, envAmt: 0.3, fdecay: 0.2, drive: 0.5, release: 0.12 }],
    ['LEAD', 'stab', { amp: 0.27, pan: 0.1, revSend: 0.5, dlySend: 0.6 }, { detune: 0.2, cutoff: 1000, envAmt: 0.5, release: 0.4 }],
    ['PAD', 'pad', { amp: 0.18, revSend: 0.7 }, { attack: 1, release: 2.2, cutoff: 1200, detune: 0.4, motion: 0.5 }],
  ],
  acid: [
    ['KICK', 'kick', { amp: 0.95 }, { tune: 48, decay: 0.38, drive: 0.5, click: 0.5 }],
    ['CLAP', 'clap', { amp: 0.48, revSend: 0.25 }, { decay: 0.2 }],
    ['C.HAT', 'hat', { amp: 0.28, pan: 0.2 }, { decay: 0.035 }],
    ['O.HAT', 'hat', { amp: 0.28, pan: -0.2 }, { decay: 0.22, tone: 9500, metal: 0.7 }],
    ['PERC', 'perc', { amp: 0.38, pan: 0.3, revSend: 0.2, dlySend: 0.35 }, { freq: 820, decay: 0.06, noise: 0.1, ring: 0.5 }],
    ['BASS', 'bass', { amp: 0.55 }, { wave: 0.3, sub: 0.9, cutoff: 260, res: 0.1, envAmt: 0.25, fdecay: 0.15, drive: 0.3, release: 0.08 }],
    ['LEAD', 'acid', { amp: 0.5, dlySend: 0.15 }, { wave: 0, cutoff: 400, res: 0.8, envAmt: 0.7, fdecay: 0.16, accent: 0.7, slide: 0.06, drive: 0.5 },
      [{ dest: 'cutoff', wave: 1, rate: 256, depth: 0.5 }]],
    ['PAD', 'pad', { amp: 0.16, revSend: 0.7 }, { attack: 0.8, release: 2, cutoff: 1400, detune: 0.5, motion: 0.4 }],
  ],
};

// Hats and claps. Besides each style's own, the drum variants Infinite DJ's listening round 06
// approved: open hats, rolling sixteenths and warehouse (3-3-2 rim, clap on beat 4 only).
const VARIANTS = {
  open: { clap: '.... x... .... x...', chat: '...x ...x ...x ...x', ohat: '..x_ ..x_ ..x_ ..x_', perc: null },
  rolling: { clap: '.... x... .... x...', chat: 'oxXx oxXx oxXx oxXx', ohat: '.... .... .... ..x.', perc: null },
  warehouse: { clap: '.... .... .... x...', chat: '..x. ..x. ..x. ..x.', ohat: '.... .... .... ....', perc: 'x..x ..x. x..x ..x.' },
};
const DRUMS = {
  house: [
    { clap: '.... x... .... x...', chat: 'x.x. x.x. x.x. x.xx', ohat: '..x. ..x. ..x. ..x.' },
    { clap: '.... x... .... x..o', chat: 'xxox xxox xxox xxox', ohat: '..x. ..x. ..x. ..x.' },
    { clap: '.... x... .... x...', chat: '.x.x .x.x .x.x .xxx', ohat: '..x. ..x. ..x. ..xx' },
    VARIANTS.open, VARIANTS.rolling,
  ],
  techno: [
    { clap: '.... x... .... x...', chat: '..x. ..x. ..x. ..xo', ohat: '.... .... .... ..x.' },
    { clap: '.... .... .... x...', chat: 'xoxo xoxo xoxo xoxX', ohat: '..x. ..x. ..x. ..x.' },
    { clap: '.... x... .... x...', chat: 'x.xx x.xx x.xx x.xx', ohat: '..x. .... ..x. ....' },
    VARIANTS.warehouse, VARIANTS.rolling,
  ],
  acid: [
    { clap: '.... x... .... x...', chat: 'xox. xox. xox. xoxo', ohat: '..x. ..x. ..x. ..x.' },
    { clap: '.... x... .... x.x.', chat: 'xxxx xxxx xxxx xxxX', ohat: '..x. ..x. ..x. ..x.' },
    VARIANTS.open, VARIANTS.warehouse,
  ],
};

// The kick: four bars, the fourth one answering. Plain, Infinite DJ's skipping kick (a soft
// extra kick before beat 3 or the next bar), a pickup, or a drop-out on the last beat.
const KICKS = [
  ['x... x... x... x...', 'x... x... x... x...'],
  ['x... x..o x... x...', 'x... x..o x... x.o.'],
  ['x... x... x... x...', 'x... x... x... x.xo'],
  ['x... x... x... x..o', 'x... x... x... ....'],
  ['x... x... x... x...', 'x... x... x..o x.x.'],
];
const kickLine = ([bar, last]) => `${bar}   ${bar}   ${bar}   ${last}`;

// One bar of bass: R the chord's root, 5 its fifth, O the octave above. The fourth bar of the
// progression can take a fill pattern (the last string) instead.
const BASS = {
  house: ['..R. ..R. ..R. ..R.', '..R. .R.. ..R. ..5.', '..RR ..R. ..RO ..R.', 'R..R ..R. .R.. R.5.', '..R. ..RO ..R. ..RO', '.RR. .RR. .RR. .R5.'],
  techno: ['.RRR .RRR .RRR .RRR', '.R.R .R.R .R.R .R.R', '..RR .RRR ..RR .R5R', '.RRO .RRR .RRO .RR5', 'RR.R RR.R RR.R RR.R'],
  acid: ['R... R... R... R...', 'R..R ..R. R..R ..R.', 'R.R. ..R. R.R. ..5.', 'R..R R... R..R ..O.'],
};
const BASS_FILLS = ['..R. ..R. ..5. .O5.', '..R. ..R. .O.O .5.R', '..RR ..R. ..OO 5.R.'];

// The kick's sound moves a little every episode, so the drums don't stay one fixed kit.
function kickSound(rng, kit) {
  const [name, machine, mix, params] = kit[0];
  const jitter = (v, by, lo, hi) => Math.max(lo, Math.min(hi, +(v + (rng() * 2 - 1) * by).toFixed(3)));
  return [[name, machine, mix, {
    ...params,
    tune: jitter(params.tune, 5, 38, 56),
    decay: jitter(params.decay, 0.12, 0.25, 0.75),
    drive: jitter(params.drive, 0.2, 0.1, 0.85),
    click: jitter(params.click, 0.2, 0.2, 0.8),
  }], ...kit.slice(1)];
}

const pick = (rng, list) => list[Math.floor(rng() * list.length)];
const line = (slug, body) => `${slug}: ${body}`;

/** The scale degree `d` (any integer) above `root` in `scale`, as a MIDI note from `base`. */
function degree(scale, base, d) {
  const n = scale.length;
  return base + scale[((d % n) + n) % n] + 12 * Math.floor(d / n);
}

function bassBar(pattern, scale, base, chord) {
  let root = degree(scale, base, chord);
  while (root > base + 7) root -= 12; // the bass stays low whatever the chord
  const note = { R: root, 5: root + degree(scale, base, chord + 4) - degree(scale, base, chord), O: root + 12 };
  return pattern.replace(/\s/g, '').split('').map((c) => (note[c] != null ? noteName(note[c]) : '.')).join(' ');
}

/**
 * A lead on Euclidean hits: one bar of moves around the chord, played over each chord of the
 * progression (a sequence, so it sounds written), with the last bar answering an octave step up.
 */
function leadPhrase(rng, flavor, scale, base, prog) {
  const hits = flavor === 'acid' ? 9 + Math.floor(rng() * 4) : flavor === 'techno' ? pick(rng, [3, 4, 5]) : pick(rng, [5, 6, 7]);
  const mask = euclid(16, hits, Math.floor(rng() * 4));
  const octave = flavor === 'acid' ? 0 : 12;
  let walk = 0;
  const moves = mask.map((on, i) => {
    if (!on) return null;
    const r = rng();
    walk = i === 0 || r < 0.3 ? 0 : r < 0.6 ? walk + 1 : r < 0.85 ? walk - 1 : Math.floor(rng() * 7) - 2;
    walk = Math.max(-2, Math.min(7, walk));
    const mod = flavor === 'acid' ? (r > 0.8 ? '!' : r < 0.15 ? "'" : '') : flavor === 'techno' ? (i % 4 === 0 ? '' : "'") : i % 4 === 0 ? '!' : '';
    return { walk, mod, tie: flavor === 'acid' && rng() < 0.3 };
  });
  // chords high in the scale are played below the root, so the lead keeps its register
  return prog.map((c, bar) => [c > 3 ? c - scale.length : c, bar]).map(([chord, bar]) => moves.map((m, i) => {
    if (!m) return i > 0 && moves[i - 1]?.tie ? '_' : '.';
    if (flavor === 'techno') return [0, 2, 4].map((k) => noteName(degree(scale, base + octave, chord + k))).join('+') + m.mod;
    const lift = bar === prog.length - 1 && i >= 8 ? 2 : 0;
    return noteName(degree(scale, base + octave, chord + m.walk + lift)) + m.mod;
  }).join(' ')).join('   ');
}

function padLine(scale, base, prog) {
  return prog.map((c) => hold([0, 2, 4].map((k) => noteName(degree(scale, base + 12, c + k))).join('+'))).join('   ');
}

/** The key, mode and tempo of the episode after `prev`: a fifth up or down now and then, the tempo on a slow wave. */
function nextKey(rng, prev, seconds) {
  const move = rng();
  const root = prev ? (prev.root + (move < 0.45 ? 0 : move < 0.75 ? 7 : 5)) % 12 : Math.floor(rng() * 12);
  // the tempo rises and falls over three hours, between 118 and 130
  const bpm = Math.round(124 + 6 * Math.sin((2 * Math.PI * seconds) / (3 * 3600)));
  return { root, bpm };
}

/**
 * One episode of INFINITY. `prev` is the episode before (its project's `infinity` field), so the
 * set keeps a thread through it; without it the set starts. `seed` makes it repeatable.
 */
export function buildInfinity(seed = Math.floor(Math.random() * 2 ** 31), prev = null) {
  const rng = seeded(seed);
  const episode = prev ? prev.episode + 1 : 0;
  const seconds = prev ? prev.seconds + prev.length : 0;
  const flavor = prev && rng() < 0.5 ? prev.flavor : pick(rng, Object.keys(FLAVORS));
  const { root, bpm } = nextKey(rng, prev, seconds);
  const mode = pick(rng, FLAVORS[flavor].modes);
  const scaleIdx = SCALES.findIndex(([name]) => name === MODES[mode]);
  const scale = SCALES[scaleIdx][1];
  const prog = pick(rng, PROGRESSIONS);
  const bassBase = 36 + (root > 5 ? root - 12 : root); // between f#1 and f2
  const leadBase = 48 + root;
  const drums = pick(rng, DRUMS[flavor]);
  const bassPat = pick(rng, BASS[flavor]);
  const bassFill = rng() < 0.5 ? pick(rng, BASS_FILLS) : bassPat;
  const percHits = pick(rng, [3, 5, 5, 7]);
  const perc = drums.perc ?? euclid(16, percHits, 1 + Math.floor(rng() * 3)).map((on, i) => (on ? (i % 4 === 2 ? 'x' : 'o') : '.')).join('');

  const bass = prog.map((c, bar) => bassBar(bar === 3 ? bassFill : bassPat, scale, bassBase, c)).join('   ');
  // the peak's bass answers in the other register now and then
  const bass2 = prog.map((c, bar) => bassBar(bar === 3 ? pick(rng, BASS_FILLS) : bassPat, scale, bassBase, c)).join('   ');
  const lead = leadPhrase(rng, flavor, scale, leadBase, prog);
  const lead2 = leadPhrase(rng, flavor, scale, leadBase, prog);
  const pad = padLine(scale, leadBase - 12, prog);
  const kick = kickLine(pick(rng, KICKS));
  const groove = [line('kick', kick), line('clap', `${drums.clap}   ${drums.clap}   ${drums.clap}   ${drums.clap.slice(0, -1)}o`), line('chat', drums.chat), line('ohat', drums.ohat), line('perc', perc)];

  const project = buildSong({
    name: INFINITY_NAME,
    bpm,
    swing: FLAVORS[flavor].swing,
    tracks: kickSound(rng, KITS[flavor]),
    master: { duck: 0.6, duckRelease: 0.2, revSize: 0.75, dlyFb: 0.5 },
    parts: {
      INTRO: { len: 64, text: [line('kick', kick), line('chat', drums.chat), line('perc', perc), line('pad', pad)].join('\n'), locks: { pad: { cutoff: 700 } } },
      GROOVE: { len: 64, text: [...groove, line('bass', bass)].join('\n') },
      BUILD: {
        len: 64,
        text: [
          line('kick', 'x... x... x... x...   x... x... x... x...   x... x... x... x...   x... x... x.x. xxxx'),
          line('clap', '.... x... .... x...   .... x... .... x...   x.x. x.x. x.x. x.x.   xxxx xxxx xxxx XXXX'),
          line('chat', 'xxxx'), line('bass', bass), line('lead', lead), line('pad', pad),
        ].join('\n'),
        locks: { lead: { cutoff: flavor === 'acid' ? 800 : 2500 } },
      },
      DROP: { len: 64, text: [...groove, line('bass', bass), line('lead', lead), line('pad', pad)].join('\n') },
      PEAK: { len: 64, text: [...groove, line('bass', bass2), line('lead', lead2), line('pad', pad)].join('\n') },
      BREAK: { len: 64, text: [line('perc', '...x .... ..x. ....'), line('lead', lead), line('pad', pad)].join('\n'), locks: { lead: { amp: 0.2 } } },
      FILL: { text: [line('kick', 'x... x... x.x. xxxx'), line('clap', '.... x... x.x. XXXX'), line('chat', 'xxxx xxxx xxxx xxxx')].join('\n') },
      OUTRO: { len: 64, text: [line('kick', kick), line('chat', drums.chat), line('perc', perc), line('bass', bass)].join('\n') },
    },
    fill: 'FILL',
    song: [['INTRO', 1]],
  });
  // every form but SHORT CUT: an episode should have time to settle before the next mix
  project.song = buildForm(project, pick(rng, FORMS.filter((f) => f.id !== 'short')).id);

  // G on the hats, percussion, bass and lead: they drift a little each time they come round (the
  // way Infinite DJ's Mutation did), and keep being pulled back towards what they started as.
  // The bass drifts least and only within its own octave, so it stays under the chords.
  const lowest = (ti) => Math.min(...project.parts.flatMap((p) => p.tracks[ti].flatMap((s) => s?.notes ?? [])));
  const gen = (amount, extra = {}) => ({ on: true, hits: 4, rot: 0, seed: 0, range: 14, scale: scaleIdx, root: root + 1, amount, ...extra });
  project.tracks[2].gen = gen(0.35);
  project.tracks[4].gen = gen(0.35);
  project.tracks[5].gen = gen(0.15, { low: lowest(5), range: 12 });
  project.tracks[6].gen = gen(0.25, { low: lowest(6) });

  const length = (chainBars(project, project.song) * 4 * 60) / bpm;
  project.infinity = { episode, seconds, length, seed, root, mode, bpm, flavor };
  return project;
}

/** A short line about an episode: "INFINITY 3 · ACID · F MINOR · 126". */
export function infinityLabel(info) {
  const key = noteName(info.root + 12).replace(/\d+$/, '').toUpperCase();
  return `${INFINITY_NAME} ${info.episode + 1} · ${FLAVORS[info.flavor].label} · ${key} ${MODES[info.mode]} · ${info.bpm}`;
}

/** True while INFINITY has another episode to play: it is INFINITY and six hours haven't played yet. */
export function infinityContinues(project) {
  const info = project?.infinity;
  return !!info && project.name === INFINITY_NAME && info.seconds + info.length < INFINITY_SECONDS;
}

/** The episode after this project, or null once six hours of INFINITY have played (or it isn't INFINITY). */
export function infinityNext(project, seed) {
  return infinityContinues(project) ? buildInfinity(seed, project.infinity) : null;
}
