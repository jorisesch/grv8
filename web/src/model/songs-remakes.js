// Five classical pieces as club tracks. The tunes are Pachelbel's, Bach's, Beethoven's and
// Grieg's (all long out of copyright, see classical-tunes.js); the grooves, sounds and forms are
// ours, and nobody else's remake was a model. The orchestra comes along for the breakdowns.

import { bars, buildSong, hold } from './song-build.js';
import { smp } from './machines.js';
import { CANON_TUNE, KING_ANSWER, KING_TUNE, n, octaves, preludeBars, score, shift, twice } from './classical-tunes.js';

const FOUR = 'x... x... x... x...';
const BACKBEAT = '.... x... .... x...';
const OFF = '..x. ..x. ..x. ..x.';
const SWEEP32 = 'x___ ____ ____ ____ ____ ____ ____ ____';
const ROLL32 = 'x... x... x... x... x.x. x.x. xxxx xxXX';
const rep = (s, k) => Array(k).fill(s).join(' ');
const sampler = (name, sample, mix, params = {}) => [name, 'smp', mix, { smp: smp(sample), start: 0, tune: 0, len: 4, cut: 0, back: 0, ...params }];
/** A filter that opens (or closes) hit by hit through a part. */
const opening = (from, to, k) => ({ cutoff: Array.from({ length: k }, (_, i) => Math.round(from * (to / from) ** (i / (k - 1)))) });
/** How many notes a line has, for a filter that has to arrive on the last one. */
const count = (line) => line.split(/\s+/).filter((w) => /^[a-g]/.test(w)).length;
/** The last half of a 64-step line. */
const tail = (line) => line.split(/\s+/).slice(-32).join(' ');

// ---------------------------------------------------------------- GROUND BASS
// The canon as uplifting supersaw trance, 138 BPM, D major. Two chords a bar, so the whole ground
// goes by in four bars. The fast variation is the lead: at this tempo its thirty-seconds are
// sixteenth notes. In the breakdown the violins play it as a canon again.

const GROUND_CHORDS = [['a3', 'd4', 'f#4'], ['a3', 'c#4', 'e4'], ['b3', 'd4', 'f#4'], ['a3', 'c#4', 'f#4'], ['b3', 'd4', 'g4'], ['a3', 'd4', 'f#4'], ['b3', 'd4', 'g4'], ['a3', 'c#4', 'e4']];
const GROUND_STACKS = GROUND_CHORDS.map((c) => c.join('+'));
const GROUND_ROOTS = ['d2', 'a1', 'b1', 'f#1', 'g1', 'd2', 'g1', 'a1'];
/** The first subject with a push: each note in threes against the kick. */
const PUSHED = ['f#5', 'e5', 'd5', 'c#5', 'b4', 'a4', 'b4', 'c#5'].map((x) => `${x}! _ _ ${x} _ _ ${x} _`).join(' ');

const GB = {
  drums: { kick: FOUR, clap: BACKBEAT, hat: 'ooXo ooXo ooXo ooXo' },
  bass: GROUND_ROOTS.map((r) => `. ${r}' ${r} ${r}' . ${r}' ${r} ${r}'`).join(' '),
  chords: GROUND_STACKS.map((c) => `${c} _ . ${c} _ . ${c} _`).join(' '),
  pad: GROUND_STACKS.map((c) => hold(c, 8)).join(' '),
  arp: GROUND_CHORDS.map(([a, b, c]) => { const top = shift(a, 1); return `${b} ${c} ${top} ${c} ${shift(b, 1)} ${top} ${c} ${top}`; }).join(' '),
};
const GB_HATS = { hat: { decay: [0.03, 0.03, 0.15, 0.03] } };
const GB_PAD = { layer: -0.4, cutoff: 3200, attack: 0.3, release: 1.4, amp: 0.36 };

const groundBass = () => buildSong({
  name: 'GROUND BASS',
  bpm: 138,
  tracks: [
    ['KICK', 'kick', { amp: 1 }, { tune: 50, decay: 0.36, drive: 0.5, click: 0.65, sweep: 5.5, pdecay: 0.04 }],
    ['CLAP', 'clap', { amp: 0.48, revSend: 0.3 }, { tone: 1500, decay: 0.26, spread: 0.01, snap: 0.65 }],
    ['HAT', 'hat', { amp: 0.28, pan: 0.08 }, { decay: 0.15, tone: 9200, metal: 0.55 }],
    ['BASS', 'bass', { amp: 0.62 }, { wave: 0.25, sub: 0.7, cutoff: 520, res: 0.25, envAmt: 0.45, fdecay: 0.12, drive: 0.35, release: 0.05 }],
    ['LEAD', 'ssaw', { amp: 0.68, revSend: 0.34, dlySend: 0.3 }, { detune: 0.68, layer: 0, cutoff: 11000, res: 0.1, envAmt: 0, fdecay: 0.9, attack: 0.004, release: 0.2 }],
    ['CHORDS', 'ssaw', { amp: 0.54, revSend: 0.32, dlySend: 0.2 }, { detune: 0.6, layer: 0.42, cutoff: 7000, res: 0.1, envAmt: 0.08, fdecay: 0.9, attack: 0.004, release: 0.25 }],
    ['ARP', 'ssaw', { amp: 0.28, revSend: 0.34, dlySend: 0.36 }, { detune: 0.55, layer: 0.5, cutoff: 600, res: 0.2, envAmt: 0.5, fdecay: 0.25, attack: 0.001, release: 0.25 }],
    ['VIOLINS', 'bow', { amp: 0.4, pan: -0.15, revSend: 0.45, dlySend: 0.15 }, { attack: 0.04, release: 0.4, ens: 0.55, bright: 0.65, vib: 0.5 }],
  ],
  master: { volume: 0.72, duck: 0.78, duckRelease: 0.2, revSize: 0.82, revDamp: 0.4, dlyFb: 0.42 },
  parts: {
    INTRO: { len: 64, text: score({ kick: FOUR, hat: GB.drums.hat, arp: GB.arp }), hits: { ...GB_HATS, arp: opening(260, 700, 64) } },
    GROOVE: { len: 64, text: score({ ...GB.drums, bass: GB.bass, arp: GB.arp }), hits: GB_HATS },
    GROUND: { len: 64, text: score({ violins: CANON_TUNE[0], chords: GB.pad }), locks: { chords: GB_PAD, violins: { attack: 0.12 } } },
    CANON: { len: 64, text: score({ violins: CANON_TUNE[8], lead: CANON_TUNE[0], chords: GB.pad, arp: GB.arp }), locks: { chords: GB_PAD, lead: { cutoff: 2600, amp: 0.34 }, violins: { attack: 0.02, release: 0.2 } }, hits: { arp: opening(240, 900, 64) } },
    BUILD: {
      len: 32,
      text: score({ kick: 'x... x... x... x... x... x... x.x. ....', clap: ROLL32, chords: GROUND_STACKS.slice(4).map((c) => rep(`${c} .`, 4)).join(' '), arp: tail(GB.arp), violins: tail(CANON_TUNE[9]) }),
      hits: { chords: opening(700, 8000, 16), arp: opening(900, 2600, 32) },
      locks: { violins: { attack: 0.02, release: 0.2 } },
    },
    DROP: { len: 64, text: score({ ...GB.drums, bass: GB.bass, lead: octaves(PUSHED), chords: GB.chords, arp: GB.arp }), hits: GB_HATS },
    RUN: { len: 64, text: score({ ...GB.drums, bass: GB.bass, lead: octaves(CANON_TUNE[8]), chords: GB.chords, violins: shift(CANON_TUNE[0], 1) }), hits: GB_HATS, locks: { lead: { release: 0.1 }, violins: { amp: 0.26 } } },
    'RUN 2': { len: 64, text: score({ ...GB.drums, bass: GB.bass, lead: octaves(CANON_TUNE[9]), chords: GB.chords, violins: shift(CANON_TUNE[0], 1) }), hits: GB_HATS, locks: { lead: { release: 0.1 }, violins: { amp: 0.26 } } },
    FILL: { text: score({ kick: 'x... x... x.x. ....', clap: '.... x... x.xx xxXX' }) },
    OUTRO: { len: 64, text: score({ kick: FOUR, hat: GB.drums.hat, bass: GB.bass, arp: GB.arp }), locks: { bass: { cutoff: 300 } }, hits: { ...GB_HATS, arp: opening(600, 220, 64) } },
  },
  fill: 'FILL',
  song: [['INTRO', 1], ['GROOVE', 2], ['GROUND', 1], ['CANON', 1], ['BUILD', 1], ['DROP', 2], ['RUN', 1], ['RUN 2', 1],
    ['GROOVE', 1], ['CANON', 1], ['BUILD', 1], ['DROP', 1], ['RUN', 1], ['RUN 2', 1], ['DROP', 1], ['OUTRO', 1]],
});

// ---------------------------------------------------------------- BAITHOVEN
// The Fifth as hard EBM, 128 BPM, C minor. Four notes were always a riff: orchestra hits play
// them off the beat and land on the three. The horn call announces the drop, and the second
// theme gets the breakdown to itself.

const gallop = (r, o, t) => `${r} . ${r} ${r} ${o} . ${r} ${r} ${r} . ${r} ${r} ${o} . ${r} ${t}`;
const FATE = {
  drums: { kick: 'X... x... X... x...', snare: '.... X... .... X...', hat: 'x.x. x.xx x.x. x.xx' },
  bass: bars(gallop, [['c1', 'c2', 'c1'], ['g1', 'g2', 'b1'], ['c1', 'c2', 'd#1'], ['g#1', 'g#2', 'g1']]),
  bass2: bars(gallop, [['c1', 'c2', 'c1'], ['c1', 'c2', 'd#1'], ['g#1', 'g#2', 'g#1'], ['g1', 'g2', 'b1']]),
  // da da da DUM: G G G Eb, F F F D, then the answers that climb
  motto: n('./2 g4/2 g4/2 g4/2 d#4!/8 | ./2 f4/2 f4/2 f4/2 d4!/8 | ./2 g#4/2 g#4/2 g#4/2 g4!/8 | ./2 d#5/2 d#5/2 d#5/2 c5!/8'),
  storm: n('./2 g4/2 g4/2 f4/2 d#4!/6 d4/2 | g4/2 g4/2 f4/2 d#4!/6 d4/2 g4/2 | g4/2 f4/2 d#4!/4 c5/2 c5/2 a#4/2 g#4/2 | b4!/2 b4/2 d5/2 d5/2 g4! g4 g4 g4 g4 g4 g4 g4'),
  // the tune in the middle, in his E flat major
  theme: n('a#4/4 d#5/4 d5/4 d#5/4 | f5/4 c5/4 c5/4 a#4/4 | a#5/4 d#6/4 d6/4 d#6/4 | f6/4 c6/4 c6/4 a#5/4'),
  pad: ['g3+a#3+d#4', 'g#3+c4+f4', 'g3+a#3+d#4', 'g#3+a#3+d4'].map((c) => hold(c)).join(' '),
  call: n('./2 g4!/2 g4!/2 g4!/2 c4!/8 | d4!/8 g3!/8'),
};
const baithoven = () => buildSong({
  name: 'BAITHOVEN',
  bpm: 128,
  tracks: [
    ['KICK', 'kick', { amp: 0.95 }, { tune: 52, sweep: 6, pdecay: 0.05, decay: 0.32, click: 0.75, drive: 0.7 }],
    ['SNARE', 'snare', { amp: 0.64, revSend: 0.25 }, { tune: 215, decay: 0.19, snap: 0.9, tone: 0.5 }],
    ['HAT', 'hat', { amp: 0.26, pan: 0.2 }, { decay: 0.03, tone: 9800, metal: 0.7 }],
    ['TIMPANI', 'timp', { amp: 0.6, revSend: 0.25, fxDist: 0.12 }, { decay: 0.6, hard: 0.85, tone: 0.6 }],
    ['BASS', 'bass', { amp: 0.6, fxDist: 0.32 }, { wave: 1, sub: 0.35, cutoff: 900, res: 0.4, envAmt: 0.6, fdecay: 0.07, drive: 0.65, release: 0.03 }],
    sampler('ORCH', 'orch', { amp: 0.62, revSend: 0.22, fxDist: 0.12 }, { len: 0.5 }),
    ['STRINGS', 'bow', { amp: 0.44, pan: -0.1, revSend: 0.35, dlySend: 0.12 }, { attack: 0.01, release: 0.12, ens: 0.6, bright: 0.85, vib: 0.2 }],
    ['HORNS', 'brass', { amp: 0.42, pan: 0.15, revSend: 0.35 }, { attack: 0.012, release: 0.18, bright: 0.7, swell: 0, vib: 0 }],
  ],
  master: { volume: 0.58, duck: 0.4, duckRelease: 0.13, revSize: 0.72, revDamp: 0.45, dlyFb: 0.38 },
  parts: {
    MOTTO: {
      len: 64,
      text: score({ orch: n('./8 . . g4!/2 g4!/2 g4!/2 | d#4!/16 | ./8 . . f4!/2 f4!/2 f4!/2 | d4!/16'), strings: octaves(n('./8 . . g4!/2 g4!/2 g4!/2 | d#4!/12 ./4 | ./8 . . f4!/2 f4!/2 f4!/2 | d4!/12 ./4')), timpani: n('./10 g2!/2 g2!/2 g2!/2 | c2!/16 | ./10 g2!/2 g2!/2 g2!/2 | g2!/8 g2 g2 g2 g2 g2! g2! g2! g2!') }),
      locks: { orch: { len: 1.6 } },
    },
    INTRO: { len: 64, text: score({ kick: FOUR, bass: FATE.bass, timpani: rep(n('./12 g2/2 g2 g2'), 4) }), locks: { bass: { fxLpf: 500 } } },
    VERSE: { len: 64, text: score({ ...FATE.drums, bass: FATE.bass, strings: FATE.motto, timpani: rep(n('./12 g2/2 g2 g2'), 4) }), locks: { bass: { fxLpf: 2600 } } },
    CALL: {
      len: 32,
      text: score({ kick: 'x... x... x... x... x... x... x.x. ....', snare: ROLL32, bass: rep(gallop('g1', 'g2', 'g1'), 2), horns: octaves(FATE.call) }),
      locks: { bass: { fxLpf: 1400 } },
    },
    DROP: { len: 64, text: score({ ...FATE.drums, bass: FATE.bass, orch: FATE.motto, horns: shift(FATE.motto, -1), timpani: rep(n('./12 g2/2 g2 g2'), 4) }) },
    STORM: { len: 64, text: score({ ...FATE.drums, bass: FATE.bass2, orch: FATE.storm, strings: octaves(shift(FATE.storm, 1)) }) },
    THEME: { len: 64, text: score({ strings: FATE.theme, horns: FATE.pad, timpani: n('./48 ./8 a#2 a#2 a#2 a#2 a#2 a#2 a#2 a#2') }), locks: { strings: { attack: 0.07, release: 0.4, vib: 0.5, bright: 0.6 }, horns: { attack: 0.2, release: 0.6, bright: 0.2, amp: 0.26 } } },
    'THEME 2': { len: 64, text: score({ kick: FOUR, hat: OFF, bass: bars((r, o) => rep(`${r} . ${o} ${r}`, 4), [['d#1', 'd#2'], ['f1', 'f2'], ['d#1', 'd#2'], ['a#1', 'a#2']]), strings: octaves(FATE.theme), horns: FATE.pad }), locks: { strings: { attack: 0.04, release: 0.3, vib: 0.4 }, horns: { attack: 0.1, release: 0.4, bright: 0.25, amp: 0.24 }, bass: { fxLpf: 1800 } } },
    FILL: { text: score({ kick: 'X... x... X... ....', snare: '.... x... ..x. xXxX', orch: n('./10 g4!/2 g4!/2 g4!/2') }) },
    OUTRO: { len: 64, text: score({ kick: FOUR, hat: OFF, bass: FATE.bass, timpani: rep(n('./12 g2/2 g2 g2'), 4) }), locks: { bass: { fxLpf: 700 } } },
  },
  fill: 'FILL',
  song: [['MOTTO', 1], ['INTRO', 1], ['VERSE', 2], ['CALL', 1], ['DROP', 2], ['STORM', 2], ['THEME', 1], ['THEME 2', 1], ['CALL', 1], ['DROP', 2], ['STORM', 2], ['OUTRO', 1]],
});

// ---------------------------------------------------------------- FUN ELISE
// Fur Elise as melodic techno, 124 BPM, A minor. The theme is moved from three to four beats: the
// trembling notes fill the first half of the bar, the chord it falls into the second.

const EL = {
  drums: { kick: FOUR, clap: BACKBEAT, hat: OFF, shaker: '.xxx .xxx .xxx .xXx' },
  theme: n('e5 d#5 e5 d#5 e5 b4 d5 c5 a4!/3 . . c4 e4 a4 | b4!/3 . . e4 g#4 b4 c5!/3 . . e4 e5 d#5 | e5 d#5 e5 d#5 e5 b4 d5 c5 a4!/3 . . c4 e4 a4 | b4!/3 . . e4 c5 b4 a4!/4 ./4'),
  bass: bars((r, o, q, u) => `. ${r} ${r} ${o} . ${r} ${r} ${r} . ${q} ${q} ${u}' . ${q} ${u} ${q}`, [['a1', 'a2', 'a1', 'a2'], ['e1', 'e2', 'a1', 'a2'], ['a1', 'a2', 'a1', 'a2'], ['e1', 'e2', 'a1', 'a2']]),
  bassMid: bars((r, o) => `. ${r} ${r} ${o} . ${r} ${r} ${r} . ${r} ${r} ${o}' . ${r} ${o} ${r}`, [['c2', 'c3'], ['g1', 'g2'], ['a1', 'a2'], ['e1', 'e2']]),
  padMid: ['g3+c4+e4', 'g3+b3+d4', 'a3+c4+e4', 'g#3+b3+e4'].map((c) => hold(c)).join(' '),
  // the second and fourth bar fall from E back to A minor halfway
  stab: bars((c, d) => `. . ${c} . . ${c}' . . ${d} . . ${d}' . . ${d} .`, [['a3+c4+e4', 'a3+c4+e4'], ['g#3+b3+e4', 'a3+c4+e4'], ['a3+c4+e4', 'a3+c4+e4'], ['g#3+b3+e4', 'a3+c4+e4']]),
  // the classic clap ramp: quarters, eighths, sixteenths, and the kick lets go on the last beat.
  // Both bars lead into the drops; the FILL is the second one.
  rampKick: 'x... x... x.x. ....',
  // the middle section, one bar for each of his
  middle: n('e5!/6 . . g4/2 f5/2 e5/3 . | d5!/6 . . f4/2 e5/2 d5/3 . | c5!/6 . . e4/2 d5/2 c5/3 . | b4!/4 e4 e5 . e5 e6 . . d#5 e5 d#5 e5 d#5'),
  // the same with a plain way back to the theme, for the drop
  middleDrop: n('e5!/6 . . g4/2 f5/2 e5/3 . | d5!/6 . . f4/2 e5/2 d5/3 . | c5!/6 . . e4/2 d5/2 c5/3 . | b4!/3 . . e4 g#4 b4 . . e5 d#5 e5 d#5 e5 d#5'),
  padDrop: [...['g3+c4+e4', 'g3+b3+d4', 'a3+c4+e4'].map((c) => hold(c)), hold('g#3+b3')].join(' '),
  // the hook: the lead slows the tune down, so the piano only fills in the chord under it
  hook: {
    lead: octaves(n('e5!/3 d#5 e5/2 . b4 d5 . c5/2 a4!/4 | b4!/4 . . e4/2 g#4/2 b4/2 e5/4 | e5!/3 d#5 e5/2 . b4 d5 . c5/2 a4!/4 | b4!/3 c5 b4/2 g#4/2 a4!/6 . .')),
    piano: n('a4 . . . c4 e4 a4 . . . . . c4 e4 a4 . | . . e4 g#4 b4 . . . . . . . e4 g#4 b4 . | a4 . . . c4 e4 a4 . . . . . c4 e4 a4 . | . . . . e4 . . . . . c4 e4 a4 . . .'),
    pad: n('a3+c4+e4/16 g#3+b3+e4/16 a3+c4+e4/16 g#3+b3+e4/8 a3+c4+e4/8'),
    bass: bars((r, o, q, u) => `. ${r} ${r} ${o} . ${r} ${r} ${r} . ${q} ${q} ${u}' . ${q} ${u} ${q}`, [['a1', 'a2', 'a1', 'a2'], ['e1', 'e2', 'e1', 'e2'], ['a1', 'a2', 'a1', 'a2'], ['e1', 'e2', 'a1', 'a2']]),
  },
};
const funElise = () => buildSong({
  name: 'FUN ELISE',
  bpm: 124,
  tracks: [
    ['KICK', 'kick', { amp: 0.98 }, { tune: 45, decay: 0.42, drive: 0.38, click: 0.5, sweep: 4.2 }],
    ['CLAP', 'clap', { amp: 0.42, revSend: 0.35 }, { tone: 1300, decay: 0.28, spread: 0.011, snap: 0.6 }],
    ['HAT', 'hat', { amp: 0.32, pan: 0.15 }, { decay: 0.1, tone: 9200, metal: 0.45 }],
    ['SHAKER', 'hat', { amp: 0.15, pan: -0.25 }, { decay: 0.035, tone: 7600, metal: 0.05 }],
    ['BASS', 'bass', { amp: 0.62 }, { wave: 0.6, sub: 0.6, cutoff: 560, res: 0.38, envAmt: 0.55, fdecay: 0.08, drive: 0.4, release: 0.03 },
      [{ dest: 'cutoff', wave: 0, rate: 256, depth: 0.3 }]],
    ['PIANO', 'piano', { amp: 0.72, pan: 0.05, revSend: 0.3, dlySend: 0.35 }, { hard: 0.6, decay: 2, release: 0.18, detune: 0.35 }],
    ['LEAD', 'wave', { amp: 0.46, pan: -0.08, revSend: 0.35, dlySend: 0.35 }, { pos: 0.6, scan: 0.25, rate: 0.3, detune: 0.45, cutoff: 6200, res: 0.2, attack: 0.004, release: 0.2 }],
    ['PAD', 'pad', { amp: 0.24, revSend: 0.5 }, { attack: 0.5, release: 1.2, detune: 0.45, cutoff: 1500, motion: 0.45 }],
  ],
  master: { volume: 0.8, duck: 0.8, duckRelease: 0.18, revSize: 0.82, dlyFb: 0.48 },
  parts: {
    INTRO: { len: 64, text: score({ kick: FOUR, shaker: EL.drums.shaker, piano: EL.theme }), locks: { piano: { fxLpf: 900, amp: 0.5 } } },
    GROOVE: { len: 64, text: score({ ...EL.drums, bass: EL.bass, piano: EL.theme }), locks: { piano: { fxLpf: 2400 } } },
    VERSE: { len: 64, text: score({ ...EL.drums, bass: EL.bass, piano: EL.theme, pad: EL.stab }), locks: { pad: { attack: 0.01, release: 0.15, cutoff: 1900 } } },
    MIDDLE: { len: 64, text: score({ piano: EL.middle, pad: EL.padMid, lead: EL.middle }), locks: { piano: { decay: 4, release: 0.6, hard: 0.35, dlySend: 0.2 }, lead: { amp: 0.14, cutoff: 1400, attack: 0.06, release: 0.6 } } },
    BUILD: {
      len: 32,
      text: score({ kick: `${FOUR} ${EL.rampKick}`, clap: ROLL32, shaker: rep('xxxx', 8), bass: `${rep('. e1 e2 e1', 4)} ${rep('.', 16)}`, piano: rep('e5 d#5', 16), pad: hold('g#3+b3+e4', 32) }),
      locks: { clap: { amp: 0.8 }, bass: { cutoff: 1300 }, pad: { cutoff: 3200, amp: 0.15 }, piano: { amp: 0.5 } },
      hits: { piano: { fxLpf: Array.from({ length: 32 }, (_, i) => Math.round(700 * 24 ** (i / 31))) } },
    },
    DROP: { len: 64, text: score({ ...EL.drums, bass: EL.bass, piano: EL.theme, lead: octaves(EL.theme), pad: EL.stab }), locks: { pad: { attack: 0.008, release: 0.15, cutoff: 2600, amp: 0.15 }, lead: { amp: 0.27 }, piano: { amp: 0.54 } } },
    'DROP 2': { len: 64, text: score({ ...EL.drums, bass: EL.bassMid, piano: EL.middleDrop, lead: octaves(EL.middleDrop), pad: EL.padDrop }), locks: { pad: { cutoff: 2400, attack: 0.05, amp: 0.15 }, lead: { amp: 0.27 }, piano: { amp: 0.54 } } },
    HOOK: { len: 64, text: score({ ...EL.drums, ...EL.hook }), locks: { piano: { amp: 0.42 }, lead: { pos: 0.1, scan: 0, detune: 0.3, cutoff: 5000, res: 0, attack: 0.006, release: 0.35, amp: 0.38 }, pad: { cutoff: 2200, amp: 0.15 } } },
    FILL: { text: score({ kick: EL.rampKick, clap: ROLL32.slice(-19), shaker: rep('xxxx', 4) }), locks: { clap: { amp: 0.7 } } },
    OUTRO: { len: 64, text: score({ kick: FOUR, hat: OFF, shaker: EL.drums.shaker, bass: EL.bass, piano: EL.theme }), locks: { piano: { fxLpf: 900, amp: 0.45 }, bass: { cutoff: 300 } } },
  },
  fill: 'FILL',
  song: [['INTRO', 1], ['GROOVE', 2], ['VERSE', 1], ['MIDDLE', 1], ['BUILD', 1], ['DROP', 2], ['DROP 2', 1], ['HOOK', 2], ['MIDDLE', 1], ['BUILD', 1], ['DROP', 1], ['DROP 2', 1], ['HOOK', 1], ['DROP', 1], ['OUTRO', 1]],
});

// ---------------------------------------------------------------- ACID KING
// The Mountain King as acid techno, 140 BPM, B minor. Grieg's one long build is what a 303 is
// for: the same tune over and over while the filter opens, first in eighths, then in sixteenths.

const shiftKing = (t, by) => shift(n(t), by);
const AK = {
  drums: { kick: 'X... x... X... x...', clap: BACKBEAT, chat: 'xoxo xoxo xoxo xoxX', ohat: OFF },
  slow: shiftKing(twice(KING_TUNE), -1), slowUp: shiftKing(twice(KING_ANSWER), -1),
  // accents on the ones, and the long notes tied so that they slide
  fast: `${shiftKing(KING_TUNE, -1)} ${shiftKing(KING_TUNE, -1)}`.replace(/b1 c#2/g, 'b1! c#2').replace(/f2 c#2 f2 _/g, 'f2! c#2 f2 _'),
  fastUp: `${shiftKing(KING_ANSWER, -1)} ${shiftKing(KING_ANSWER, -1)}`.replace(/d3 a#2 d3 _/g, 'd3! a#2 d3 _'),
  rumble: bars((r) => rep(`. . ${r} .`, 4), ['b1', 'b1', 'b1', 'b1']), rumbleUp: bars((r) => rep(`. . ${r} .`, 4), ['f#1', 'f#1', 'f#1', 'f#1']),
  stab: rep('. . b3+d4+f#4! . . . b3+d4+f#4 . . . . . c4+e4+g4 . . . . . b3+d4+f#4! . . . b3+d4+f#4 . . . . . a3+d4+f#4 . . .', 2),
  stabUp: rep('. . a#3+c#4+f#4! . . . a#3+c#4+f#4 . . . . . a#3+c#4+f#4 . . .', 4),
};
const acidKing = () => buildSong({
  name: 'ACID KING',
  bpm: 140,
  tracks: [
    ['KICK', 'kick', { amp: 0.98 }, { tune: 49, decay: 0.34, drive: 0.6, click: 0.6, sweep: 5 }],
    ['CLAP', 'clap', { amp: 0.48, revSend: 0.2 }, { tone: 1400, decay: 0.2, spread: 0.01, snap: 0.7 }],
    ['C.HAT', 'hat', { amp: 0.24, pan: 0.2 }, { decay: 0.03, tone: 10000, metal: 0.5 }],
    ['O.HAT', 'hat', { amp: 0.28, pan: -0.15 }, { decay: 0.18, tone: 9300, metal: 0.7 }],
    ['ACID', 'acid', { amp: 0.56, dlySend: 0.14, fxDist: 0.12 }, { wave: 0, cutoff: 500, res: 0.86, envAmt: 0.75, fdecay: 0.16, accent: 0.8, slide: 0.05, drive: 0.6 }],
    ['SUB', 'bass', { amp: 0.6 }, { wave: 0.1, sub: 0.95, cutoff: 260, res: 0.1, envAmt: 0.2, fdecay: 0.12, drive: 0.35, release: 0.05 }],
    ['PIZZ', 'pizz', { amp: 0.4, pan: 0.2, revSend: 0.35, dlySend: 0.3 }, { decay: 0.4, bright: 0.6, body: 0.6 }],
    ['STAB', 'bow', { amp: 0.46, pan: -0.15, revSend: 0.3, dlySend: 0.25 }, { attack: 0.006, release: 0.09, ens: 0.7, bright: 0.9, vib: 0 }],
  ],
  master: { volume: 0.62, duck: 0.6, duckRelease: 0.14, revSize: 0.68, dlyFb: 0.45 },
  parts: {
    TIPTOE: { len: 64, text: score({ pizz: shift(AK.slow, 1), kick: 'x... .... .... ....' }) },
    INTRO: { len: 64, text: score({ kick: FOUR, chat: '..x. ..x. ..x. ..x.', pizz: shift(AK.slow, 1), acid: AK.slow }), hits: { acid: opening(140, 320, count(AK.slow)) } },
    GROOVE: { len: 64, text: score({ ...AK.drums, sub: AK.rumble, acid: AK.slow, pizz: shift(AK.slow, 2) }), hits: { acid: opening(300, 700, count(AK.slow)) }, locks: { pizz: { amp: 0.24 } } },
    'GROOVE UP': { len: 64, text: score({ ...AK.drums, sub: AK.rumbleUp, acid: AK.slowUp, pizz: shift(AK.slowUp, 1) }), hits: { acid: opening(400, 900, count(AK.slowUp)) }, locks: { pizz: { amp: 0.24 } } },
    PEAK: { len: 64, text: score({ ...AK.drums, sub: AK.rumble, acid: AK.fast, stab: AK.stab }), hits: { acid: opening(450, 1300, count(AK.fast)) } },
    'PEAK UP': { len: 64, text: score({ ...AK.drums, sub: AK.rumbleUp, acid: AK.fastUp, stab: AK.stabUp }), hits: { acid: opening(600, 1700, count(AK.fastUp)) } },
    BREAK: { len: 64, text: score({ stab: octaves(shift(AK.slow, 2)), pizz: shift(AK.slow, 1), acid: `${n('b1/32')} ${n('b1/32')}` }), locks: { acid: { cutoff: 260, envAmt: 0.3, amp: 0.4 }, stab: { amp: 0.4 } } },
    BUILD: {
      len: 32,
      text: score({ kick: 'x... x... x... x... x... x... x.x. ....', clap: ROLL32, chat: rep('xxxx', 8), acid: `${shiftKing(KING_ANSWER, -1)}`, stab: rep('a#3+c#4+f#4 .', 16) }),
      hits: { acid: opening(500, 2600, 25), stab: { bright: Array.from({ length: 16 }, (_, i) => 0.3 + i * 0.045) } },
    },
    FURIOSO: { len: 64, text: score({ ...AK.drums, sub: AK.rumble, acid: AK.fast, stab: octaves(shift(AK.fast, 3).replaceAll('!', '')), pizz: shift(AK.fast, 2) }), hits: { acid: opening(900, 2200, count(AK.fast)) }, locks: { stab: { amp: 0.4 }, pizz: { amp: 0.26 } } },
    FILL: { text: score({ kick: 'x.x. x.x. xxxx ....', clap: '.... x... x.x. xXXX', acid: 'b1! b1 b2 b1 b1! b1 b2 b1 b1! b2 b1 b2 b3! b3! b3! b3!' }) },
    OUTRO: { len: 64, text: score({ kick: FOUR, chat: OFF, sub: AK.rumble, acid: AK.slow }), hits: { acid: opening(600, 140, count(AK.slow)) } },
  },
  fill: 'FILL',
  song: [['TIPTOE', 1], ['INTRO', 1], ['GROOVE', 1], ['GROOVE UP', 1], ['GROOVE', 1], ['BUILD', 1], ['PEAK', 2], ['PEAK UP', 1], ['PEAK', 1], ['BREAK', 1], ['BUILD', 1],
    ['FURIOSO', 1], ['PEAK UP', 1], ['FURIOSO', 1], ['PEAK UP', 1], ['FURIOSO', 1], ['OUTRO', 1]],
});

// ---------------------------------------------------------------- WELL TEMPERED
// The C minor prelude as driving techno, 132 BPM. Bach wrote sixteenths from start to end, so the
// hands move over as they are: the left one to the bass, the right one to a clavinet pluck.

const WT = {
  drums: { kick: FOUR, clap: BACKBEAT, hat: 'xoXo xoXo xoXo xoXo', rim: '...x ..x. .x.. ..x.' },
  hook: (i) => preludeBars(i, 0).split(' ').reduce((bar, note, k) => { if (k % 16 === 0) bar.push(note); return bar; }, [])
    .map((top) => `${top}! . . ${top} . . ${top} . . ${top} . . ${top} . ${top} .`).join(' '),
  stab: (i) => preludeBars(i, 2).split(' ').filter((_, k) => k % 16 === 0).map((c) => `${c}! . . ${c} . . ${c} . . ${c} . . ${c} . ${c} .`).join(' '),
  // the bass keeps off the kick
  left: (i) => shift(preludeBars(i, 1), -1).split(' ').map((note, k) => (k % 4 === 0 ? '.' : note)).join(' '),
};
const wt = (i, extra = {}) => score({ ...WT.drums, bass: WT.left(i), clavinet: preludeBars(i, 0), ...extra });
const wellTempered = () => buildSong({
  name: 'WELL TEMPERED',
  bpm: 132,
  tracks: [
    ['KICK', 'kick', { amp: 1 }, { tune: 47, decay: 0.38, drive: 0.5, click: 0.6, sweep: 4.8 }],
    ['CLAP', 'clap', { amp: 0.44, revSend: 0.25 }, { tone: 1400, decay: 0.22, spread: 0.01, snap: 0.65 }],
    ['HAT', 'hat', { amp: 0.26, pan: 0.12 }, { decay: 0.045, tone: 9600, metal: 0.5 }],
    ['RIM', 'perc', { amp: 0.32, pan: 0.3, revSend: 0.2, dlySend: 0.25 }, { freq: 900, decay: 0.05, bend: 1.1, noise: 0.12, ring: 0.5 }],
    ['BASS', 'bass', { amp: 0.62 }, { wave: 0.7, sub: 0.5, cutoff: 620, res: 0.42, envAmt: 0.55, fdecay: 0.07, drive: 0.5, release: 0.02 },
      [{ dest: 'cutoff', wave: 0, rate: 128, depth: 0.3 }]],
    ['CLAVINET', 'harpsi', { amp: 0.6, pan: 0.05, revSend: 0.18, dlySend: 0.25 }, { bright: 0.8, four: 0.25, decay: 0.9, release: 0.03 }],
    ['STAB', 'ssaw', { amp: 0.44, revSend: 0.32, dlySend: 0.3 }, { detune: 0.6, layer: 0.4, cutoff: 5200, res: 0.15, envAmt: 0.12, fdecay: 0.3, attack: 0.002, release: 0.14 }],
    sampler('CHOIR', 'choir', { amp: 0.4, revSend: 0.45 }, { len: 1.6 }),
  ],
  master: { volume: 0.7, duck: 0.75, duckRelease: 0.16, revSize: 0.8, dlyFb: 0.45 },
  parts: {
    ALONE: { len: 64, text: score({ clavinet: preludeBars(0, 0) }), locks: { clavinet: { decay: 2, release: 0.08 } } },
    INTRO: { len: 64, text: score({ kick: FOUR, rim: WT.drums.rim, clavinet: preludeBars(0, 0) }), locks: { clavinet: { fxLpf: 1800 } } },
    GROOVE: { len: 64, text: wt(0) },
    'GROOVE 2': { len: 64, text: wt(4) },
    BREAK: { len: 64, text: score({ clavinet: preludeBars(8, 0), stab: preludeBars(8, 2), choir: bars((r) => `${r} ${rep('.', 15)}`, ['c4', 'a#3', 'a#3', 'g#3']) }), locks: { clavinet: { decay: 2, release: 0.1 }, stab: { attack: 0.4, release: 1.2, cutoff: 1700, amp: 0.36 } } },
    BUILD: {
      len: 32,
      text: score({ kick: 'x... x... x... x... x... x... x.x. ....', clap: ROLL32, hat: rep('xxxx', 8), bass: rep('. g1 g2 g1', 8), clavinet: preludeBars(18, 0, 2), stab: rep('g3+c4+d#4 .', 8) + ' ' + rep('a3+c4+f#4 .', 8) }),
      hits: { stab: opening(600, 8000, 16) },
      locks: { bass: { cutoff: 1300 } },
    },
    DROP: { len: 64, text: wt(0, { stab: WT.hook(0), choir: `c4 ${rep('.', 63)}` }) },
    'DROP 2': { len: 64, text: wt(4, { stab: WT.hook(4), choir: `c4 ${rep('.', 63)}` }) },
    CHORDS: { len: 64, text: wt(8, { stab: WT.stab(8) }) },
    'CHORDS 2': { len: 64, text: wt(12, { stab: WT.stab(12) }) },
    FILL: { text: score({ kick: 'x... x... x... ....', clap: '.... x... x.x. xxXX', clavinet: preludeBars(17, 0, 1) }) },
    OUTRO: { len: 64, text: score({ kick: FOUR, hat: OFF, rim: WT.drums.rim, bass: WT.left(0), clavinet: preludeBars(0, 0) }), locks: { clavinet: { fxLpf: 1400 }, bass: { cutoff: 320 } } },
  },
  fill: 'FILL',
  song: [['ALONE', 1], ['INTRO', 1], ['GROOVE', 1], ['GROOVE 2', 1], ['BREAK', 1], ['BUILD', 1], ['DROP', 1], ['DROP 2', 1], ['CHORDS', 1], ['CHORDS 2', 1], ['DROP', 1], ['DROP 2', 1],
    ['BREAK', 1], ['BUILD', 1], ['DROP', 1], ['DROP 2', 1], ['CHORDS', 1], ['CHORDS 2', 1], ['DROP', 1], ['OUTRO', 1]],
});

export const REMAKE_SONGS = [
  { id: 'ground-bass', name: 'GROUND BASS', style: 'CANON IN D · TRANCE · 138', build: groundBass },
  { id: 'baithoven', name: 'BAITHOVEN', style: 'THE FIFTH · HARD EBM · 128', build: baithoven },
  { id: 'fun-elise', name: 'FUN ELISE', style: 'FUR ELISE · MELODIC TECHNO · 124', build: funElise },
  { id: 'acid-king', name: 'ACID KING', style: 'MOUNTAIN KING · ACID TECHNO · 140', build: acidKing },
  { id: 'well-tempered', name: 'WELL TEMPERED', style: 'BACH PRELUDE · TECHNO · 132', build: wellTempered },
];
