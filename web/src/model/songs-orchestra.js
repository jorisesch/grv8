// ORCHESTRA: a chamber orchestra that writes a new minimalist piece each time it is loaded.
// The sounds are the orchestra machines (strings, pizzicato, winds, brass, piano, mallets,
// timpani), synthesized like everything else in GRV-8, so it sounds like a stylized chamber
// synth rather than a recorded orchestra.
//
// How a piece is written, the way minimalist composers build music:
//   - a pulse: the piano repeats a chord or a broken figure on every eighth or sixteenth
//   - an ostinato: the clarinet cycles a short figure through the chord's tones; its length
//     (3, 5, 6 or 7 sixteenths) runs across the 4/4 bar, so the accents keep shifting
//   - additive process: each section the figure grows by a note
//   - slow harmony: one chord per bar, a four-bar cycle, and a second cycle for the middle
//   - layers enter one at a time, swell to a tutti, thin out to a still section, return
//     and end on the opening pulse
//
// Every piece is an ordinary project: it can be edited, saved or stopped like any song.

import { buildSong } from './song-build.js';
import { seeded } from './gen.js';
import { noteName } from './notation.js';

export const ORCHESTRA_NAME = 'ORCHESTRA';

const MODES = {
  minor: [0, 2, 3, 5, 7, 8, 10],
  major: [0, 2, 4, 5, 7, 9, 11],
  dorian: [0, 2, 3, 5, 7, 9, 10],
};
// Four-bar chord cycles as scale degrees (0 = the key's chord). In minor the V chord (degree
// 4) takes the raised leading tone, as in the classical minor key.
const CYCLES = {
  minor: [[0, 5, 3, 4], [0, 5, 2, 6], [0, 3, 5, 4], [0, 6, 5, 4], [0, 0, 5, 5], [5, 3, 0, 4], [0, 3, 6, 2]],
  major: [[0, 4, 5, 3], [0, 5, 3, 4], [0, 3, 0, 4], [5, 3, 0, 4], [0, 2, 3, 4], [0, 3, 5, 4]],
  dorian: [[0, 3, 0, 3], [0, 6, 3, 0], [0, 3, 6, 4], [0, 2, 3, 6]],
};

// Ostinato figures over the chord's tones (0 root, 1 third, 2 fifth, 3 octave, 4 tenth, 5 twelfth).
// Each family grows by a note per section (the additive process).
const FIGURES = [
  [[0, 1, 2], [0, 1, 2, 1, 2], [0, 1, 2, 3, 2, 1], [0, 1, 2, 3, 4, 3, 2]],
  [[0, 2, 4], [0, 2, 4, 2, 1], [0, 2, 4, 5, 4, 2], [0, 2, 4, 5, 4, 3, 2]],
  [[2, 1, 0], [3, 2, 1, 0, 1], [3, 2, 1, 2, 1, 0], [4, 3, 2, 1, 2, 1, 0]],
  [[0, 2, 1], [0, 2, 1, 3, 2], [0, 2, 1, 3, 2, 4], [0, 2, 1, 3, 2, 4, 3]],
];

// Melody rhythms, one bar each (x note, - hold): a few singing notes per bar.
const MELODY = ['x---x-x-x-------', 'x-----x-x---x---', 'x--x--x-x-------', 'x-------x-x-x---', 'x---x---x-x-x---', 'x-----x---x-x---', 'x--x--x---x-----'];
const ANSWER = ['x---x---x-------', 'x-x-x-----------', 'x-----x-x-------', 'x---------------'];

const pick = (rng, list) => list[Math.floor(rng() * list.length)];
const line = (slug, body) => `${slug}: ${body}`;
const bar16 = (fn) => Array.from({ length: 16 }, (_, i) => fn(i)).join(' ');

/** The chord on scale degree `d`: pitch classes of root, third and fifth (and seventh). */
function chordTones(scale, mode, d, seventh = false) {
  const n = scale.length;
  const at = (k) => scale[(((d + k) % n) + n) % n] + 12 * Math.floor((d + k) / n);
  const tones = [at(0), at(2), at(4)];
  if (seventh) tones.push(at(6));
  // the classical minor key: V is major, with the leading tone
  if (mode === 'minor' && ((d % 7) + 7) % 7 === 4) tones[1] += 1;
  return tones;
}

/** A chord's tones stacked upwards from `low` (a MIDI note): root, third, fifth, octave, ... */
function ladder(tones, root, low, count = 8) {
  const base = tones.map((t) => t + root);
  const out = [];
  let k = 0;
  while (out.length < count) {
    const n = base[k % base.length] + 12 * Math.floor(k / base.length);
    k++;
    // start at the first chord tone at or above `low`
    const shifted = n + 12 * Math.ceil((low - base[0]) / 12);
    if (shifted >= low || out.length) out.push(shifted);
  }
  return out;
}

/** Voices a chord close to the voicing before it, inside [lo, hi]: smooth voice leading. */
function voiceLead(tones, root, prev, lo, hi) {
  const pcs = tones.slice(0, 3).map((t) => (t + root) % 12);
  let best = null;
  for (let inv = 0; inv < 3; inv++) {
    for (let oct = Math.floor(lo / 12) - 1; oct <= Math.ceil(hi / 12); oct++) {
      const order = [...pcs.slice(inv), ...pcs.slice(0, inv)];
      const v = [];
      let n = order[0] + oct * 12;
      for (const pc of order) {
        while (n % 12 !== pc || (v.length && n <= v[v.length - 1])) n++;
        v.push(n);
      }
      if (v[0] < lo || v[v.length - 1] > hi) continue;
      const cost = prev ? v.reduce((s, x, i) => s + Math.abs(x - prev[i]), 0) : Math.abs(v[0] - (lo + hi) / 2 + 6);
      if (!best || cost < best.cost) best = { v, cost };
    }
  }
  return best.v;
}

/**
 * A four-bar cycle's harmony: per bar the chord's tones (pitch classes above the key's root),
 * plus a voicing for sustained chords.
 */
function harmony(scale, mode, root, cycle, seventh) {
  let prev = null;
  return cycle.map((d) => {
    const tones = chordTones(scale, mode, d, seventh && d !== 4);
    prev = voiceLead(tones, root, prev, 53, 72);
    // over V in minor the melody takes the leading tone too, so it agrees with the chord
    return { degree: d, tones, voicing: prev, leading: mode === 'minor' && ((d % 7) + 7) % 7 === 4 };
  });
}

const n = (x) => noteName(x);
const hold = (notes, len) => [notes.map(n).join('+'), ...Array(len - 1).fill('_')].join(' ');

// --------------------------------------------------------------------------- the players

/** The ostinato: `fig` runs through the chord's tones on every sixteenth, across the bar lines. */
function ostinato(bars, root, low, fig, every = 1) {
  let k = 0;
  return bars.map(({ tones }) => {
    const lad = ladder(tones, root, low);
    return bar16((i) => {
      if (i % every) return '.';
      const note = lad[fig[k % fig.length]];
      const accent = k % fig.length === 0 ? '!' : '';
      k++;
      return n(note) + accent;
    });
  }).join('   ');
}

/** The piano's pulse: a repeated chord on the eighths, a broken chord, or a rocking figure. */
function pianoPulse(bars, root, style) {
  return bars.map(({ tones, voicing }) => {
    const low = ladder(tones, root, 36)[0];
    const lad = ladder(tones, root, 60);
    if (style === 'chords') {
      return bar16((i) => (i % 2 ? '.' : (i % 8 === 0 ? `${n(low)}+` : '') + voicing.map((x) => n(x + 12)).join('+') + (i % 8 === 0 ? '!' : i % 4 === 0 ? '' : "'")));
    }
    if (style === 'broken') {
      const shape = [0, 2, 1, 2];
      return bar16((i) => (i % 4 === 0 ? n(low) + (i === 0 ? '!' : '') : n(lad[shape[i % 4]]) + "'"));
    }
    // rocking: low octave and the chord's upper tones in turn
    return bar16((i) => (i % 2 === 0 ? n(i % 8 === 0 ? low : low + 12) + (i === 0 ? '!' : '') : n(lad[(i >> 1) % 3 + 1]) + "'"));
  }).join('   ');
}

/** Cellos: the bass held through each bar. */
function celloLine(bars, root) {
  return bars.map(({ tones }) => hold([ladder(tones, root, 36)[0]], 16)).join('   ');
}

/** Pizzicato basses on the beats, or a harp that sweeps up the chord once a bar. */
function pizzLine(bars, root, harp) {
  return bars.map(({ tones }) => {
    if (harp) {
      const lad = ladder(tones, root, 48, 8);
      return bar16((i) => (i < 8 ? n(lad[i]) + (i === 0 ? '!' : '') : i === 12 ? n(lad[7] + 12) : '.'));
    }
    const lad = ladder(tones, root, 31, 4);
    return bar16((i) => (i === 0 ? n(lad[0]) + '!' : i === 8 ? n(lad[2] > 47 ? lad[2] - 12 : lad[2]) : i === 12 ? n(lad[0]) + "'" : '.'));
  }).join('   ');
}

/** Sustained chords (violas or horns), voice-led from bar to bar. */
function chordLine(bars) {
  return bars.map(({ voicing }) => hold(voicing, 16)).join('   ');
}

/** Tremolo violins: the chord's upper tones held high. */
function tremoloLine(bars, root) {
  return bars.map(({ tones }) => hold(ladder(tones, root, 72, 3).slice(1), 16)).join('   ');
}

/**
 * A melody over the cycle, written as a motif in scale steps above each bar's chord: bars 1-3
 * play the same shape over each chord in turn (a sequence, the way a theme climbs or falls
 * with the harmony), bar 4 an answer that lands on its chord's root.
 */
function melody(rng, bars, scale, root, low) {
  const motif = (rhythm, home) => {
    const hits = [...rhythm].map((c, i) => (c === 'x' ? i : -1)).filter((i) => i >= 0);
    let at = pick(rng, [0, 2, 4, 4, 7]);
    return hits.map((i, k) => {
      if (k > 0) {
        const r = rng();
        at += r < 0.35 ? 1 : r < 0.6 ? -1 : r < 0.8 ? 2 : -2;
        at = Math.max(-2, Math.min(9, at));
      }
      if (home && k === hits.length - 1) at = at > 3 ? 7 : 0;
      return { i, d: at, len: (hits[k + 1] ?? 16) - i };
    });
  };
  const call = motif(pick(rng, MELODY), false);
  const answer = motif(pick(rng, ANSWER), true);
  const n7 = scale.length;
  const pitch = (deg, leading) => {
    const k = ((deg % n7) + n7) % n7;
    return root + scale[k] + (leading && k === 6 ? 1 : 0) + 12 * Math.floor(deg / n7);
  };
  let last = low + 7;
  return bars.map(({ degree, leading }, b) => {
    const shape = b === 3 ? answer : call;
    // the octave that keeps this bar nearest the last note, so the line doesn't leap about
    const raw = shape.map(({ d }) => pitch(degree + d, leading));
    let shift = Math.round((last - raw[0]) / 12) * 12;
    while (Math.min(...raw) + shift < low - 3) shift += 12;
    while (Math.max(...raw) + shift > low + 21) shift -= 12;
    const notes = Array(16).fill('.');
    shape.forEach(({ i, len }, k) => {
      notes[i] = n(raw[k] + shift) + (i === 0 ? '!' : '');
      for (let j = 1; j < len; j++) notes[i + j] = '_';
    });
    last = raw[raw.length - 1] + shift;
    return notes.join(' ');
  }).join('   ');
}

/** Timpani: the root on each bar's first beat, or a roll that swells into the next section. */
function timpLine(bars, root, roll) {
  return bars.map(({ tones }, b) => {
    const r = ladder(tones, root, 38, 3);
    const t = r[0] > 50 ? r[0] - 12 : r[0];
    if (roll && b === 3) return bar16((i) => n(t) + (i >= 12 ? '!' : i >= 6 ? '' : "'"));
    return bar16((i) => (i === 0 ? n(t) + '!' : i === 12 && b % 2 === 1 ? n(r[2] > 55 ? r[2] - 12 : r[2]) + "'" : '.'));
  }).join('   ');
}

/** The eighth player: glockenspiel bells on each bar's chord, a marimba ostinato of its own, or timpani. */
function malletLine(bars, root, kind, fig, roll = false) {
  if (kind === 'timpani') return timpLine(bars, root, roll);
  if (kind === 'marimba') return ostinato(bars, root, 60, fig, 2);
  return bars.map(({ tones }) => {
    const lad = ladder(tones, root, 79, 4);
    return bar16((i) => (i === 0 ? n(lad[0]) : i === 6 ? n(lad[1]) : i === 10 ? n(lad[2]) : '.'));
  }).join('   ');
}

// --------------------------------------------------------------------------- the piece

/**
 * Writes one ORCHESTRA piece. `seed` makes it repeatable; leave it out for a new one.
 */
export function buildOrchestra(seed = Math.floor(Math.random() * 2 ** 31)) {
  const rng = seeded(seed);
  const mode = pick(rng, ['minor', 'minor', 'major', 'dorian']);
  const scale = MODES[mode];
  const root = Math.floor(rng() * 12);
  const bpm = 84 + Math.floor(rng() * 7) * 4; // 84-108
  const cycleA = pick(rng, CYCLES[mode]);
  let cycleB = pick(rng, CYCLES[mode]);
  if (cycleB === cycleA) cycleB = CYCLES[mode][(CYCLES[mode].indexOf(cycleA) + 1) % CYCLES[mode].length];
  const A = harmony(scale, mode, root, cycleA, false);
  const A7 = harmony(scale, mode, root, cycleA, true);
  const B = harmony(scale, mode, root, cycleB, rng() < 0.5);

  const family = pick(rng, FIGURES);
  const piano = pick(rng, ['chords', 'broken', 'rocking']);
  const horns = rng() < 0.4; // horns hold the chords instead of the violas
  const harp = rng() < 0.4;
  const mallet = pick(rng, ['glock', 'marimba', 'timpani']);
  const wind = pick(rng, ['flute', 'flute', 'oboe']);
  const clarLow = 55 + ((root + 12 - 7) % 12 > 5 ? -2 : 0);

  const tracks = [
    ['VIOLINS', 'bow', { amp: 0.5, pan: -0.4, revSend: 0.55 }, { attack: 0.35, release: 0.9, ens: 0.6, bright: 0.55, vib: 0.5 }],
    horns
      ? ['HORNS', 'brass', { amp: 0.42, pan: 0.2, revSend: 0.6 }, { attack: 0.25, release: 0.8, bright: 0.25, swell: 0.5, vib: 0.1 }]
      : ['VIOLAS', 'bow', { amp: 0.42, pan: 0.2, revSend: 0.55 }, { attack: 0.5, release: 1.1, ens: 0.7, bright: 0.35, vib: 0.35 }],
    ['CELLOS', 'bow', { amp: 0.5, pan: 0.4, revSend: 0.5 }, { attack: 0.4, release: 1, ens: 0.6, bright: 0.4, vib: 0.3 }],
    harp
      ? ['HARP', 'pizz', { amp: 0.3, pan: -0.25, revSend: 0.5, dlySend: 0.1 }, { decay: 2.2, bright: 0.7, body: 0.3 }]
      : ['PIZZ', 'pizz', { amp: 0.6, pan: 0.3, revSend: 0.45 }, { decay: 0.5, bright: 0.35, body: 0.7 }],
    wind === 'flute'
      ? ['FLUTE', 'wind', { amp: 0.5, pan: -0.15, revSend: 0.5 }, { reed: 0, breath: 0.35, vib: 0.5, bright: 0.5, attack: 0.08, release: 0.3 }]
      : ['OBOE', 'wind', { amp: 0.42, pan: -0.15, revSend: 0.5 }, { reed: 1, breath: 0.1, vib: 0.45, bright: 0.5, attack: 0.05, release: 0.2 }],
    ['CLARINET', 'wind', { amp: 0.42, pan: 0.15, revSend: 0.4 }, { reed: 0.5, breath: 0.15, vib: 0, bright: 0.45, attack: 0.012, release: 0.08 }],
    ['PIANO', 'piano', { amp: 0.55, pan: -0.05, revSend: 0.35 }, { hard: 0.45, decay: 2.5, release: 0.3, detune: 0.3 }],
    {
      glock: ['GLOCK', 'mallet', { amp: 0.32, pan: 0.3, revSend: 0.55 }, { material: 1, hard: 0.6, decay: 2.5 }],
      marimba: ['MARIMBA', 'mallet', { amp: 0.5, pan: 0.3, revSend: 0.4 }, { material: 0, hard: 0.5, decay: 1 }],
      timpani: ['TIMPANI', 'timp', { amp: 0.6, pan: 0.1, revSend: 0.5 }, { decay: 1.8, hard: 0.35, tone: 0.4 }],
    }[mallet],
  ];
  const [vln, mid, vc, pz, fl, cl, pno, mal] = tracks.map(([name]) => name.toLowerCase());

  const tune = melody(rng, A, scale, root, 72);
  const tuneB = melody(rng, B, scale, root, 72);
  const lowTune = (t) => t.replace(/([a-g]#?)(\d)/g, (_, p, o) => `${p}${+o - 1}`); // the violins sing it an octave below the flute
  const fig = (k) => family[Math.min(k, family.length - 1)];

  const parts = {
    OPENING: { len: 64, text: [line(pno, pianoPulse(A, root, piano)), line(vc, celloLine(A, root))].join('\n'), locks: { [pno]: { amp: 0.4 }, [vc]: { amp: 0.35 } } },
    ENTRY: { len: 64, text: [line(pno, pianoPulse(A, root, piano)), line(vc, celloLine(A, root)), line(cl, ostinato(A, root, clarLow, fig(0))), line(pz, pizzLine(A, root, harp))].join('\n') },
    FLOW: {
      len: 64,
      text: [line(pno, pianoPulse(A, root, piano)), line(vc, celloLine(A, root)), line(cl, ostinato(A, root, clarLow, fig(1))), line(pz, pizzLine(A, root, harp)), line(mid, chordLine(A)),
        ...(mallet === 'marimba' ? [line(mal, malletLine(A, root, mallet, fig(0)))] : [])].join('\n'),
    },
    RISE: {
      len: 64,
      text: [line(pno, pianoPulse(A7, root, piano)), line(vc, celloLine(A7, root)), line(cl, ostinato(A7, root, clarLow, fig(2))), line(pz, pizzLine(A7, root, harp)), line(mid, chordLine(A7)),
        line(vln, tremoloLine(A7, root)), line(mal, malletLine(A7, root, mallet, fig(1), true))].join('\n'),
      locks: { [vln]: { trem: 0.8, attack: 1.2, bright: 0.65 } },
    },
    TUTTI: {
      len: 64,
      text: [line(pno, pianoPulse(A, root, piano)), line(vc, celloLine(A, root)), line(cl, ostinato(A, root, clarLow, fig(3))), line(pz, pizzLine(A, root, harp)), line(mid, chordLine(A)),
        line(vln, lowTune(tune)), line(fl, tune), line(mal, malletLine(A, root, mallet, fig(2)))].join('\n'),
      locks: { [mid]: { amp: 0.5 } },
    },
    SHIFT: {
      len: 64,
      text: [line(pno, pianoPulse(B, root, piano)), line(vc, celloLine(B, root)), line(cl, ostinato(B, root, clarLow, fig(3))), line(pz, pizzLine(B, root, harp)), line(mid, chordLine(B)),
        line(vln, lowTune(tuneB)), line(fl, tuneB), line(mal, malletLine(B, root, mallet, fig(3)))].join('\n'),
    },
    STILL: {
      len: 64,
      text: [line(vc, celloLine(B, root)), line(mid, chordLine(B)), line(fl, tuneB), line(pz, pizzLine(B, root, true))].join('\n'),
      locks: { [vc]: { amp: 0.35 }, [mid]: { amp: 0.3 }, [pz]: { decay: 2.2, bright: 0.7, body: 0.3, amp: 0.45 } },
    },
    SWELL: {
      len: 64,
      text: [line(pno, pianoPulse(A7, root, piano)), line(vc, celloLine(A7, root)), line(cl, ostinato(A7, root, clarLow, fig(2))), line(mid, chordLine(A7)),
        line(vln, tremoloLine(A7, root)), ...(mallet === 'timpani' ? [line(mal, timpLine(A7, root, true))] : [])].join('\n'),
      locks: { [vln]: { trem: 0.8, attack: 1.5, bright: 0.7 } },
    },
    CODA: {
      len: 64,
      text: [line(pno, pianoPulse(A, root, piano)), line(vc, hold([ladder(A[0].tones, root, 36)[0]], 64)), line(mid, hold(A[0].voicing, 64))].join('\n'),
      locks: { [pno]: { amp: 0.35 }, [mid]: { amp: 0.28 } },
    },
  };
  const project = buildSong({
    name: ORCHESTRA_NAME,
    bpm,
    tracks,
    master: { duck: 0, revSize: 0.92, revDamp: 0.55, dlyFb: 0.3, hpf: 35 },
    parts,
    song: [['OPENING', 2], ['ENTRY', 2], ['FLOW', 2], ['RISE', 1], ['TUTTI', 2], ['SHIFT', 2], ['STILL', 2], ['SWELL', 1], ['TUTTI', 2], ['CODA', 1]],
  });
  project.orchestra = { seed, root, mode, bpm, piano, horns, harp, mallet, wind };
  return project;
}

/** A short line about a piece: "ORCHESTRA · D MINOR · 96". */
export function orchestraLabel(info) {
  const key = noteName(info.root + 12).replace(/\d+$/, '').toUpperCase();
  return `${ORCHESTRA_NAME} · ${key} ${info.mode.toUpperCase()} · ${info.bpm}`;
}
