// Twelve more songs. Same shape as songs.js: 8 tracks, parts in live-code
// notation, a chain. These lean on the newer machines (acid, fm, wave, tom,
// cym), per-track effects and LFOs.

import { bars, buildSong, hold } from './song-build.js';

const FOUR = 'x... x... x... x...';
const OFF = '..x. ..x. ..x. ..x.';
const SIXTEEN = 'xxxx xxxx xxxx xxxx';
const SWEEP_UP = 'x___ ____ ____ ____';
const rep = (s, n) => Array(n).fill(s).join('   ');

// ---------------------------------------------------------------- BODY MACHINE
// EBM, 124 BPM, E minor. A sixteenth-note FM bass sequence, a hard snare on
// two and four, metal hits and a shouted stab. Grown from the CONCRETE outro.

const BODY = {
  seq: 'seq:   e1 e1 e2 e1   e1 e1 e2 e1   e1 e1 e2 e1   g1 e1 d2 e1   e1 e1 e2 e1   e1 e1 e2 e1   a1 a1 a2 a1   b1 b1 b2 d2!',
  drums: `
kick:  X... x... X... x...
snare: .... X... .... X...
chat:  x.x. x.x. x.x. x.xx`,
};

const bodyMachine = () => buildSong({
  name: 'BODY MACHINE',
  bpm: 124,
  tracks: [
    ['KICK', 'kick', { amp: 0.95 }, { tune: 50, decay: 0.3, drive: 0.6, click: 0.6, sweep: 5 }],
    ['SNARE', 'snare', { amp: 0.6, revSend: 0.22 }, { tune: 210, decay: 0.2, snap: 0.85, tone: 0.55 }],
    ['C.HAT', 'hat', { amp: 0.26, pan: 0.15 }, { decay: 0.03, tone: 9500, metal: 0.6 }],
    ['METAL', 'perc', { amp: 0.4, pan: -0.3, revSend: 0.3, dlySend: 0.3 }, { freq: 540, decay: 0.12, bend: 1.1, noise: 0.25, ring: 0.9 }],
    ['TOM', 'tom', { amp: 0.5, pan: 0.2, revSend: 0.2 }, { tune: 95, decay: 0.3, bend: 1.8, skin: 0.4, drive: 0.4 }],
    ['SEQ', 'fm', { amp: 0.55, fxDist: 0.25 }, { ratio: 1, index: 4, idecay: 0.09, feedback: 0.35, sub: 0.35, drive: 0.5, release: 0.04 },
      [{ dest: 'index', wave: 1, rate: 64, depth: 0.5 }]],
    ['SHOUT', 'stab', { amp: 0.3, pan: 0.1, revSend: 0.3, dlySend: 0.35 }, { detune: 0.1, cutoff: 1900, res: 0.3, envAmt: 0.5, fdecay: 0.1, release: 0.1 }],
    ['SWEEP', 'sweep', { amp: 0.22, revSend: 0.4 }, {}],
  ],
  master: { volume: 0.68, duck: 0.35, duckRelease: 0.12, revSize: 0.55, dlyFb: 0.4 },
  parts: {
    INTRO: {
      len: 32,
      text: `
kick:  x... x... x... x...
metal: .... .... .... ..x.
${BODY.seq}`,
      locks: { seq: { fxLpf: 500 } },
    },
    GROOVE: {
      len: 32,
      text: `${BODY.drums}
metal: ...x .... ..x. ....
${BODY.seq}`,
      locks: { seq: { fxLpf: 2200 } },
    },
    BUILD: {
      text: `
kick:  x... x... x.x. xxxx
snare: .... x... x.x. xxXX
tom:   .... ..x. .x.x xxxx
sweep: ${SWEEP_UP}
seq:   e1 e1 e2 e1   e1 e1 e2 e1   e2 e2 e2 e2   e2! e2! e3! e3!
shout: e4+g4+b4 . . .   e4+g4+b4 . . .   e4+g4+b4 . e4+g4+b4 .   e4+g4+b4 e4+g4+b4 e4+g4+b4! e4+g4+b4!`,
    },
    DROP: {
      len: 32,
      text: `${BODY.drums}
metal: ..x. ...x ..x. .x..
tom:   .... .... .... .... .... .... ...x ..xx
${BODY.seq}
shout: . . . .   . . e4+g4+b4 .   . . . .   . e4+g4+b4! . .   . . . .   . . e4+g4+b4 .   . . . .   d4+f#4+a4! . d4+f#4+a4 .`,
    },
    PEAK: {
      len: 32,
      text: `
kick:  X... x... X... x.x.
snare: .... X... .... X..x
chat:  xxxx xxxx xxxx xxxX
metal: x..x ..x. .x.. x.x.
seq:   e1 e2 e1 e2   g1 e2 e1 e2   e1 e2 e1 e2   a1 e2 b1 e2!   e1 e2 e1 e2   g1 e2 e1 e2   c2 c3 c2 c3   b1 b2 d2! d3!
shout: e4+g4+b4! . . e4+g4+b4   . . e4+g4+b4 .   . . . .   . . . .   e4+g4+b4! . . e4+g4+b4   . . e4+g4+b4 .   c4+e4+g4! . . .   b3+d4+f#4! . . .`,
    },
    BREAK: {
      len: 32,
      text: `
metal: x... .... ..x. ....   .... x... .... ..x.
tom:   .... .... .... x...   .... .... .... x.x.
sweep: .... .... .... ....   x___ ____ ____ ____
seq:   e1 . . e1   . . e2 .   e1 . . e1   . g1 . .   e1 . . e1   . . e2 .   a1 . . a1   . b1 . d2'
shout: ${hold('e4+g4+b4', 8)}   . . . .   . . . .   ${hold('d4+f#4+a4', 8)}   . . . .   . . . .`,
      locks: { seq: { fxLpf: 900 }, shout: { release: 0.6, cutoff: 1100 } },
    },
    FILL: {
      text: `
kick:  x... x... .... ....
snare: x.x. x.xx xxxx XXXX
tom:   .... ..x. x.xx xxxx`,
    },
    OUTRO: {
      len: 32,
      text: `
kick:  x... x... x... x...
snare: .... x... .... x...
metal: ...x .... ..x. ....
${BODY.seq}`,
      locks: { seq: { fxLpf: 1200 } },
    },
  },
  fill: 'FILL',
  song: [['INTRO', 2], ['GROOVE', 4], ['BUILD', 1], ['DROP', 4], ['BREAK', 2], ['BUILD', 1], ['PEAK', 4], ['DROP', 2], ['OUTRO', 2]],
});

// ---------------------------------------------------------------- VOLTAGE
// Acid house, 124 BPM, G minor. One 303 line with slides (tied notes) and
// accents; the parts open its filter. An 808-style kit underneath.

const VOLT = {
  drums: `
kick:  X... x... X... x...
clap:  .... x... .... x...
chat:  x.x. x.x. x.x. x.xo
ohat:  ..x. ..x. ..x. ..x.`,
  acid: 'acid:  g1 . g2! g1   _ a#1 g1 .   g1 g2 _ f2!   g1 . d2 a#1!   g1 . g2! g1   _ a#1 g1 .   c2 c3! _ a#1   g1 f1! _ d2',
};

const voltage = () => buildSong({
  name: 'VOLTAGE',
  bpm: 124,
  swing: 0.08,
  tracks: [
    ['KICK', 'kick', { amp: 0.92 }, { tune: 46, decay: 0.7, drive: 0.15, click: 0.25, sweep: 3 }],
    ['CLAP', 'clap', { amp: 0.5, revSend: 0.3 }, { tone: 1000, decay: 0.4, spread: 0.011, snap: 0.3 }],
    ['C.HAT', 'hat', { amp: 0.26, pan: 0.2 }, { decay: 0.03, tone: 10000, metal: 0.4 }],
    ['O.HAT', 'hat', { amp: 0.26, pan: -0.2 }, { decay: 0.2, tone: 9000, metal: 0.6 }],
    ['COWBELL', 'perc', { amp: 0.3, pan: 0.3, revSend: 0.2 }, { freq: 560, decay: 0.1, bend: 1, noise: 0, ring: 0.85 }],
    ['ACID', 'acid', { amp: 0.55, dlySend: 0.15 }, { wave: 0, cutoff: 380, res: 0.85, envAmt: 0.7, fdecay: 0.2, accent: 0.7, slide: 0.07, drive: 0.4 },
      [{ dest: 'cutoff', wave: 0, rate: 128, depth: 0.35 }]],
    ['ORGAN', 'stab', { amp: 0.26, pan: -0.1, revSend: 0.35, dlySend: 0.3 }, { detune: 0.05, cutoff: 1600, envAmt: 0.2, release: 0.18 }],
    ['SWEEP', 'sweep', { amp: 0.2, revSend: 0.4 }, {}],
  ],
  master: { duck: 0.45, dlyFb: 0.5, revSize: 0.6 },
  parts: {
    INTRO: {
      len: 32,
      text: `
kick:  x... x... x... x...
ohat:  ..x. ..x. ..x. ..x.
${VOLT.acid}`,
      locks: { acid: { cutoff: 170, res: 0.6 } },
    },
    GROOVE: {
      len: 32,
      text: `${VOLT.drums}
cowbell: .... ..x. .... x...
${VOLT.acid}`,
    },
    BUILD: {
      text: `
kick:  x... x... x.x. xxxx
clap:  .... x... x.x. xxxx
chat:  ${SIXTEEN}
sweep: ${SWEEP_UP}
acid:  g1 g2 g1 g2!   g1 g2 g1 g2!   g2 g2 g2! g2   g2! g2 g3! g3!`,
      locks: { acid: { cutoff: 900 } },
    },
    DROP: {
      len: 32,
      text: `${VOLT.drums}
cowbell: x..x ..x. .x.. x.x.
${VOLT.acid}
organ: . . g3+a#3+d4 .   . . . g3+a#3+d4'   . . g3+a#3+d4 .   . . . .   . . g3+a#3+d4 .   . . . g3+a#3+d4'   . . g3+c4+d#4 .   . f3+a3+d4 . .`,
      locks: { acid: { cutoff: 1100, envAmt: 0.9 } },
    },
    BREAK: {
      len: 32,
      text: `
cowbell: ...x .... ..x. ....
sweep: .... .... .... ....   x___ ____ ____ ____
acid:  g1 _ _ _   . . g2' .   g1 _ _ .   a#1' . f1 _   g1 _ _ _   . . g2' .   c2 _ _ .   d2' . d1 _
organ: ${hold('g3+a#3+d4', 8)}   . . . .   . . . .   ${hold('g3+c4+d#4', 8)}   ${hold('f3+a3+d4', 8)}`,
      locks: { acid: { cutoff: 260 }, organ: { release: 0.8 } },
    },
    FILL: {
      text: `
kick:  x.x. x.x. xxxx ....
clap:  .... x... x.x. XXXX
cowbell: x.x. xx.x x.xx xxxx`,
    },
    OUTRO: {
      len: 32,
      text: `
kick:  x... x... x... x...
chat:  ..x. ..x. ..x. ..x.
${VOLT.acid}`,
      locks: { acid: { cutoff: 200 } },
    },
  },
  fill: 'FILL',
  song: [['INTRO', 2], ['GROOVE', 4], ['BUILD', 1], ['DROP', 4], ['BREAK', 2], ['BUILD', 1], ['DROP', 4], ['OUTRO', 2]],
});

// ---------------------------------------------------------------- HALOGEN
// Progressive house, 124 BPM, A minor: Am - F - C - G, one bar each. A
// wavetable lead whose position drifts on a slow LFO.

const HALO = {
  drums: `
kick:  ${FOUR}
clap:  .... x... .... x...
chat:  ${OFF}
shkr:  xoxo xoxo xoxo xoxo`,
  bass: 'bass:  ' + bars((n) => `. . ${n} .   . ${n} . ${n}   . . ${n} .   . ${n} ${n} .`, ['a1', 'f1', 'c2', 'g1']),
  lead: "lead:  e5 . . c5   . . a4 .   . b4 . .   c5 . . .   f5 . . c5   . . a4 .   . g4 . .   a4 . . .   e5 . . c5   . . g4 .   . c5 . .   e5 . . .   d5 . . b4   . . g4 .   . b4 . d5'   . . . .",
  pluck: 'pluck: ' + bars((a, b, c) => `${a} . ${b} .   ${c} . ${b} .   ${a} . ${b} .   ${c} . ${b} ${c}'`,
    [['a3', 'c4', 'e4'], ['f3', 'a3', 'c4'], ['g3', 'c4', 'e4'], ['g3', 'b3', 'd4']]),
  pad: 'pad:   ' + bars(hold, ['a3+c4+e4', 'f3+a3+c4', 'g3+c4+e4', 'g3+b3+d4']),
};

const halogen = () => buildSong({
  name: 'HALOGEN',
  bpm: 124,
  tracks: [
    ['KICK', 'kick', { amp: 0.9 }, { tune: 45, decay: 0.45, drive: 0.25, click: 0.35 }],
    ['CLAP', 'clap', { amp: 0.45, revSend: 0.3 }, { tone: 1300, decay: 0.28 }],
    ['C.HAT', 'hat', { amp: 0.26, pan: 0.15 }, { decay: 0.08, tone: 8500, metal: 0.4 }],
    ['SHKR', 'hat', { amp: 0.16, pan: -0.25 }, { decay: 0.025, tone: 11500, metal: 0.1 }],
    ['BASS', 'bass', { amp: 0.6 }, { wave: 0.5, sub: 0.6, cutoff: 520, res: 0.2, envAmt: 0.4, fdecay: 0.18, drive: 0.2, release: 0.08 }],
    ['LEAD', 'wave', { amp: 0.3, pan: 0.1, revSend: 0.4, dlySend: 0.45 }, { pos: 0.35, scan: 0.3, rate: 0.4, detune: 0.25, cutoff: 5000, res: 0.15, attack: 0.005, release: 0.4 },
      [{ dest: 'pos', wave: 0, rate: 128, depth: 0.6 }]],
    ['PLUCK', 'pluck', { amp: 0.28, pan: -0.2, revSend: 0.3, dlySend: 0.35 }, { index: 1.6, ratio: 2, decay: 0.25, cutoff: 5500 },
      [{ dest: 'cutoff', wave: 1, rate: 64, depth: 0.5 }]],
    ['PAD', 'pad', { amp: 0.22, revSend: 0.6 }, { attack: 0.8, release: 1.8, cutoff: 1600, motion: 0.4 }],
  ],
  master: { duck: 0.65, duckRelease: 0.22, revSize: 0.82, dlyFb: 0.5 },
  parts: {
    INTRO: { len: 64, text: `\nkick:  ${FOUR}\nshkr:  xoxo xoxo xoxo xoxo\n${HALO.pluck}`, locks: { pluck: { amp: 0.16 } } },
    GROOVE: { len: 64, text: `${HALO.drums}\n${HALO.bass}\n${HALO.pluck}` },
    BUILD: {
      text: `
kick:  x... x... x.x. xxxx
clap:  .... x... x.x. xxXX
shkr:  ${SIXTEEN}
bass:  g1 g1 g1 g1   g1 g1 g1 g1   g2 g2 g2 g2   g2! g2! g2! g2!
pad:   ${hold('g3+b3+d4')}`,
      locks: { bass: { cutoff: 1300 } },
    },
    DROP: { len: 64, text: `${HALO.drums}\n${HALO.bass}\n${HALO.lead}\n${HALO.pluck}\n${HALO.pad}` },
    BREAK: { len: 64, text: `\n${HALO.lead}\n${HALO.pad}`, locks: { lead: { cutoff: 2200 } } },
    FILL: {
      text: `
kick:  x... x... x... ....
clap:  .... x... x.xx xxXX
shkr:  ${SIXTEEN}`,
    },
    OUTRO: { len: 64, text: `\nkick:  ${FOUR}\nchat:  ${OFF}\n${HALO.pluck}\n${HALO.pad}`, locks: { pluck: { amp: 0.18 } } },
  },
  fill: 'FILL',
  song: [['INTRO', 1], ['GROOVE', 2], ['BUILD', 1], ['DROP', 2], ['BREAK', 1], ['BUILD', 1], ['DROP', 2], ['OUTRO', 1]],
});

// ---------------------------------------------------------------- BLACK ICE
// Dark techno, 136 BPM, around F. An FM bass stab on the off-beats, a ride
// that comes in for the peak, and a detuned drone chord.

const ICE_BASS = "bass:  . . f1 .   . f1 . f1'   . . f1 .   . f1 g#1 .";

const blackIce = () => buildSong({
  name: 'BLACK ICE',
  bpm: 136,
  tracks: [
    ['KICK', 'kick', { amp: 0.98 }, { tune: 44, decay: 0.5, drive: 0.7, click: 0.45 }],
    ['CLAP', 'clap', { amp: 0.42, revSend: 0.35 }, { tone: 1800, decay: 0.12, spread: 0.007, snap: 0.7 }],
    ['C.HAT', 'hat', { amp: 0.25, pan: -0.15 }, { decay: 0.03, tone: 9500 }],
    ['RIDE', 'cym', { amp: 0.2, pan: 0.2, revSend: 0.2 }, { tone: 6500, decay: 0.5, metal: 0.7, bell: 0.5, wash: 0.3 }],
    ['TOM', 'tom', { amp: 0.45, pan: -0.25, revSend: 0.3 }, { tune: 80, decay: 0.3, bend: 2, skin: 0.2, drive: 0.5 }],
    ['BASS', 'fm', { amp: 0.6 }, { ratio: 0.5, index: 5, idecay: 0.12, feedback: 0.5, sub: 0.6, drive: 0.5, release: 0.06 },
      [{ dest: 'index', wave: 4, rate: 4, depth: 0.4 }]],
    ['DRONE', 'wave', { amp: 0.24, revSend: 0.6, dlySend: 0.3 }, { pos: 0.7, scan: -0.4, rate: 2, detune: 0.6, cutoff: 1400, res: 0.4, attack: 0.3, release: 1.2 },
      [{ dest: 'cutoff', wave: 0, rate: 256, depth: 0.7 }]],
    ['SWEEP', 'sweep', { amp: 0.22, revSend: 0.4 }, {}],
  ],
  master: { duck: 0.55, duckRelease: 0.16, revSize: 0.9, dlyFb: 0.55 },
  parts: {
    INTRO: { text: `\nkick:  ${FOUR}\nchat:  ${OFF}\ndrone: ${hold('f3+c4')}`, locks: { drone: { amp: 0.14 } } },
    GROOVE: {
      text: `
kick:  X... x... X... x...
clap:  .... x... .... x...
chat:  ..x. ..x. ..x. ..xo
tom:   .... .... ...x ..x.
${ICE_BASS}`,
    },
    BUILD: {
      text: `
kick:  x... x... x.x. xxxx
clap:  x.x. x.x. xxxx xxXX
chat:  ${SIXTEEN}
sweep: ${SWEEP_UP}
bass:  f1 f1 f1 f1   f1 f1 f1 f1   f2 f2 f2 f2   f2! f2! f2! f2!
drone: ${hold('f3+c4+g#4')}`,
    },
    PEAK: {
      text: `
kick:  X... x... X... x...
clap:  .... x... .... x..x?
chat:  xoxo xoxo xoxo xoxX
ride:  x.x. x.x. x.x. x.x.
tom:   ...x .... .x.x ..x.
bass:  . f1 f1! .   . f1 . f1'   . f1 f2! .   . f1 g#1 d#1
drone: ${hold('f3+g#3+c4')}`,
    },
    BREAK: {
      len: 32,
      text: `
tom:   x... .... .... ..x.   .... x... .... x.x.
ride:  .... .... x... ....
sweep: .... .... .... ....   x___ ____ ____ ____
bass:  f1 _ _ _   . . . .   . . . .   . . g#1' .   f1 _ _ _   . . . .   d#1 _ _ _   . . . .
drone: ${hold('f3+g#3+c4', 16)}   ${hold('d#3+g3+a#3', 16)}`,
      locks: { sweep: { dir: 0 } },
    },
    FILL: {
      text: `
kick:  x... x... .... ....
clap:  x.x. x.xx xxxx xxXX
tom:   .... ..x. x.x. xxxx`,
    },
    OUTRO: { text: `\nkick:  ${FOUR}\nride:  x.x. x.x. x.x. x.x.\n${ICE_BASS}`, locks: { bass: { fxLpf: 700 } } },
  },
  fill: 'FILL',
  song: [['INTRO', 4], ['GROOVE', 8], ['BUILD', 1], ['PEAK', 8], ['BREAK', 2], ['BUILD', 1], ['PEAK', 8], ['OUTRO', 4]],
});

// ---------------------------------------------------------------- MIRAGE
// Deep house, 120 BPM with swing, D minor: Dm9 - Gm7 - Bbmaj7 - A7. FM
// electric-piano chords on the off-beats and a round bass.

const MIRAGE = {
  drums: `
kick:  ${FOUR}
clap:  .... x... .... x...
chat:  ${OFF}
shkr:  .x.x .x.x .x.x .x.x`,
  bass: "bass:  d2 . . d2   . . . d2'   . . d2 .   . a1 . c2   g1 . . g1   . . . g1'   . . g1 .   . g1 . a1   a#1 . . a#1   . . . a#1'   . . a#1 .   . f1 . a#1   a1 . . a1   . . . a1'   . . a1 .   . e2 . c#2",
  keys: 'keys:  ' + bars((ch) => `. . ${ch} .   . . . ${ch}'   . . ${ch} .   . ${ch}' . .`, ['d4+f4+a4+e5', 'g3+a#3+d4+f4', 'a#3+d4+f4+a4', 'a3+c#4+e4+g4']),
  pad: 'pad:   ' + bars(hold, ['d3+a3+f4', 'g3+d4+a#4', 'a#2+f3+d4', 'a2+e3+c#4']),
};

const mirage = () => buildSong({
  name: 'MIRAGE',
  bpm: 120,
  swing: 0.2,
  tracks: [
    ['KICK', 'kick', { amp: 0.88 }, { tune: 43, decay: 0.5, drive: 0.15, click: 0.25 }],
    ['CLAP', 'clap', { amp: 0.4, revSend: 0.35 }, { tone: 1500, decay: 0.22, spread: 0.009 }],
    ['C.HAT', 'hat', { amp: 0.26, pan: 0.15 }, { decay: 0.1, tone: 8000, metal: 0.3 }],
    ['SHKR', 'hat', { amp: 0.15, pan: -0.25 }, { decay: 0.03, tone: 11000, metal: 0.1 }],
    ['BASS', 'bass', { amp: 0.6 }, { wave: 0.8, sub: 0.7, cutoff: 420, res: 0.1, envAmt: 0.3, fdecay: 0.2, drive: 0.1, release: 0.1 }],
    ['KEYS', 'pluck', { amp: 0.3, pan: -0.1, revSend: 0.35, dlySend: 0.3 }, { index: 1.1, ratio: 1, decay: 0.6, cutoff: 3200 }],
    ['VOX', 'wave', { amp: 0.22, pan: 0.2, revSend: 0.5, dlySend: 0.4 }, { pos: 0.2, scan: 0.5, rate: 0.3, detune: 0.15, cutoff: 2600, res: 0.3, attack: 0.02, release: 0.3 }],
    ['PAD', 'pad', { amp: 0.22, revSend: 0.6 }, { attack: 0.7, release: 1.8, cutoff: 1300, motion: 0.5 }],
  ],
  master: { duck: 0.6, duckRelease: 0.24, revSize: 0.8, dlyFb: 0.45 },
  parts: {
    INTRO: { len: 64, text: `\nkick:  ${FOUR}\nshkr:  .x.x .x.x .x.x .x.x\n${MIRAGE.keys}`, locks: { keys: { cutoff: 1200 } } },
    GROOVE: { len: 64, text: `${MIRAGE.drums}\n${MIRAGE.bass}\n${MIRAGE.keys}` },
    BUILD: {
      text: `
kick:  x... x... x... x.x.
clap:  .... x... .... x.xx
shkr:  ${SIXTEEN}
keys:  a3+c#4+e4+g4 . a3+c#4+e4+g4 .   a3+c#4+e4+g4 . a3+c#4+e4+g4 .   a3+c#4+e4+g4 . a3+c#4+e4+g4 .   a3+c#4+e4+g4 a3+c#4+e4+g4 a3+c#4+e4+g4! a3+c#4+e4+g4!
pad:   ${hold('a2+e3+c#4')}`,
    },
    HOOK: {
      len: 64,
      text: `${MIRAGE.drums}
${MIRAGE.bass}
${MIRAGE.keys}
vox:   a4 . . .   . . f4 .   . . d4 .   . . . .   a#4 . . .   . . g4 .   . . d4 .   . . . .   a4 . . .   . . f4 .   . . d5 .   . . c5 .   a4 . . .   . . . .   e4 . g4 .   . . . .
${MIRAGE.pad}`,
    },
    BREAK: { len: 64, text: `\nshkr:  .x.x .x.x .x.x .x.x\n${MIRAGE.keys}\n${MIRAGE.pad}`, locks: { keys: { decay: 1.2 } } },
    FILL: {
      text: `
kick:  x... x... x... ....
clap:  .... x... ..x. x.xx
shkr:  ${SIXTEEN}`,
    },
    OUTRO: { len: 64, text: `\nkick:  ${FOUR}\nchat:  ${OFF}\n${MIRAGE.bass}\n${MIRAGE.pad}` },
  },
  fill: 'FILL',
  song: [['INTRO', 1], ['GROOVE', 2], ['BUILD', 1], ['HOOK', 2], ['BREAK', 1], ['BUILD', 1], ['HOOK', 2], ['OUTRO', 1]],
});

// ---------------------------------------------------------------- OVERPASS
// Liquid drum & bass, 172 BPM, E minor: Em - C - G - D. A two-step break, a
// rolling sub and a soft keys riff.

const OVER = {
  drums: `
kick:  x... .... ..x. ....
snare: .... x... .... x...
chat:  x.x. x.x. x.x. x.x.
ghost: .... ..o. .o.. ...o`,
  sub: "sub:   e1 _ _ .   . . e1 .   . e1 _ .   . . g1' .   c1 _ _ .   . . c1 .   . c1 _ .   . . e1' .   g1 _ _ .   . . g1 .   . g1 _ .   . . b1' .   d1 _ _ .   . . d1 .   . d1 _ .   f#1 . a1' .",
  keys: 'keys:  ' + bars((a, b) => `${a} . . ${a}'   . . ${b} .   . ${a} . .   ${b}' . . .`, [['e4+g4+b4', 'e4+g4+d5'], ['e4+g4+c5', 'e4+g4+c5'], ['d4+g4+b4', 'd4+g4+b4'], ['d4+f#4+a4', 'd4+f#4+a4']]),
  pad: 'pad:   ' + bars(hold, ['e3+b3+g4', 'c3+g3+e4', 'g3+d4+b4', 'd3+a3+f#4']),
  lead: "lead:  b4 . . .   . . g4 .   e4 . . .   . . . .   c5 . . .   . . g4 .   e4 . . .   . . . .   d5 . . .   . . b4 .   g4 . . .   . . . .   a4 . . .   . . f#4 .   d4 . . a4'   . . . .",
};

const overpass = () => buildSong({
  name: 'OVERPASS',
  bpm: 172,
  tracks: [
    ['KICK', 'kick', { amp: 0.9 }, { tune: 55, decay: 0.22, drive: 0.4, click: 0.6, sweep: 5 }],
    ['SNARE', 'snare', { amp: 0.6, revSend: 0.2 }, { tune: 220, decay: 0.16, snap: 0.8, tone: 0.6 }],
    ['C.HAT', 'hat', { amp: 0.24, pan: 0.15 }, { decay: 0.03, tone: 10000 }],
    ['GHOST', 'snare', { amp: 0.25, pan: -0.15 }, { tune: 260, decay: 0.07, snap: 0.5, tone: 0.3 }],
    ['SUB', 'bass', { amp: 0.65 }, { wave: 1, sub: 0.9, cutoff: 260, res: 0.1, envAmt: 0.2, fdecay: 0.2, drive: 0.2, release: 0.12 }],
    ['KEYS', 'pluck', { amp: 0.28, pan: -0.15, revSend: 0.4, dlySend: 0.35 }, { index: 1.2, ratio: 1, decay: 0.5, cutoff: 3500 }],
    ['LEAD', 'wave', { amp: 0.24, pan: 0.15, revSend: 0.5, dlySend: 0.45 }, { pos: 0.15, scan: 0.4, rate: 0.5, detune: 0.2, cutoff: 3500, attack: 0.02, release: 0.5 }],
    ['PAD', 'pad', { amp: 0.22, revSend: 0.65 }, { attack: 0.6, release: 1.6, cutoff: 1700, motion: 0.4 }],
  ],
  master: { duck: 0.4, duckRelease: 0.12, revSize: 0.8, dlyFb: 0.45 },
  parts: {
    INTRO: { len: 64, text: `\nchat:  x.x. x.x. x.x. x.x.\n${OVER.keys}\n${OVER.pad}`, locks: { keys: { cutoff: 1500 } } },
    GROOVE: { len: 64, text: `${OVER.drums}\n${OVER.sub}\n${OVER.keys}` },
    BUILD: {
      text: `
kick:  x... x... x.x. xxxx
snare: .... x... x.x. xxXX
chat:  ${SIXTEEN}
sub:   d1 _ _ _   _ _ _ _   d2 _ _ _   d2 d2 d2! d2!
pad:   ${hold('d3+a3+f#4')}`,
    },
    DROP: { len: 64, text: `${OVER.drums}\n${OVER.sub}\n${OVER.keys}\n${OVER.lead}\n${OVER.pad}` },
    BREAK: { len: 64, text: `\nghost: .... ..o. .... ...o\n${OVER.lead}\n${OVER.pad}` },
    FILL: {
      text: `
kick:  x... ..x. .... ....
snare: .... x..x x.xx xxXX
ghost: ..o. .o.. oooo ....`,
    },
    OUTRO: { len: 64, text: `\nkick:  x... .... ..x. ....\nchat:  x.x. x.x. x.x. x.x.\n${OVER.keys}\n${OVER.pad}`, locks: { keys: { amp: 0.18 } } },
  },
  fill: 'FILL',
  song: [['INTRO', 1], ['GROOVE', 2], ['BUILD', 1], ['DROP', 2], ['BREAK', 1], ['BUILD', 1], ['DROP', 2], ['OUTRO', 1]],
});

// ---------------------------------------------------------------- STROBE GARDEN
// Uplifting trance, 140 BPM, C minor: Cm - Ab - Eb - Bb. Off-beat bass,
// a gated supersaw and a soaring lead over the top.

const STROBE = {
  drums: `
kick:  ${FOUR}
clap:  .... x... .... x...
chat:  ${OFF}
ohat:  ..x. ..x. ..x. ..x.`,
  bass: 'bass:  ' + bars((n) => rep(`. ${n} ${n} ${n}`, 4), ['c2', 'g#1', 'd#2', 'a#1']),
  gate: 'gate:  ' + bars((ch) => `${ch} . ${ch} ${ch}'   . ${ch} . ${ch}   ${ch} . ${ch} ${ch}'   . ${ch} ${ch} .`, ['c4+d#4+g4', 'c4+d#4+g#4', 'a#3+d#4+g4', 'a#3+d4+f4']),
  lead: 'lead:  g5 _ _ _   _ _ d#5 _   _ _ c5 _   d5 _ d#5 _   g#5 _ _ _   _ _ d#5 _   _ _ c5 _   _ _ _ _   g5 _ _ _   _ _ a#5 _   _ _ g5 _   d#5 _ f5 _   f5 _ _ _   _ _ d5 _   _ _ a#4 _   d5 _ _ _',
  pad: 'pad:   ' + bars(hold, ['c3+g3+d#4', 'g#2+d#3+c4', 'd#3+a#3+g4', 'a#2+f3+d4']),
};

const strobeGarden = () => buildSong({
  name: 'STROBE GARDEN',
  bpm: 140,
  tracks: [
    ['KICK', 'kick', { amp: 0.92 }, { tune: 47, decay: 0.4, drive: 0.35, click: 0.5 }],
    ['CLAP', 'clap', { amp: 0.48, revSend: 0.35 }, { tone: 900, decay: 0.8, spread: 0.013, snap: 0.4 }],
    ['C.HAT', 'hat', { amp: 0.24, pan: 0.15 }, { decay: 0.04, tone: 9000 }],
    ['O.HAT', 'hat', { amp: 0.26, pan: -0.15 }, { decay: 0.2, tone: 9500, metal: 0.6 }],
    ['BASS', 'bass', { amp: 0.6 }, { wave: 0.2, sub: 0.5, cutoff: 700, res: 0.2, envAmt: 0.5, fdecay: 0.1, drive: 0.3, release: 0.04 }],
    ['GATE', 'stab', { amp: 0.26, revSend: 0.4, dlySend: 0.35 }, { detune: 0.5, cutoff: 3200, envAmt: 0.3, release: 0.12 },
      [{ dest: 'cutoff', wave: 0, rate: 256, depth: 0.6 }]],
    ['LEAD', 'wave', { amp: 0.3, pan: 0.1, revSend: 0.5, dlySend: 0.5 }, { pos: 0.5, scan: 0.2, rate: 0.6, detune: 0.45, cutoff: 6000, attack: 0.01, release: 0.35 }],
    ['PAD', 'pad', { amp: 0.24, revSend: 0.65 }, { attack: 0.8, release: 2, cutoff: 1800, detune: 0.5, motion: 0.4 }],
  ],
  master: { duck: 0.7, duckRelease: 0.18, revSize: 0.88, dlyFb: 0.55 },
  parts: {
    INTRO: { len: 64, text: `\nkick:  ${FOUR}\nchat:  ${OFF}\n${STROBE.bass}`, locks: { bass: { cutoff: 300 } } },
    GROOVE: { len: 64, text: `${STROBE.drums}\n${STROBE.bass}\n${STROBE.gate}`, locks: { gate: { cutoff: 1500 } } },
    BUILD: {
      len: 32,
      text: `
kick:  x... x... x... x...   x.x. x.x. xxxx xxxx
clap:  .... x... .... x...   x.x. x.x. xxxx XXXX
chat:  ${SIXTEEN}
bass:  a#1 a#1 a#1 a#1   a#1 a#1 a#1 a#1   a#1 a#1 a#1 a#1   a#1 a#1 a#1 a#1   a#2 a#2 a#2 a#2   a#2 a#2 a#2 a#2   a#2 a#2 a#2 a#2   a#2! a#2! a#2! a#2!
pad:   ${hold('a#2+f3+d4', 32)}`,
      locks: { bass: { cutoff: 1500 } },
    },
    DROP: { len: 64, text: `${STROBE.drums}\n${STROBE.bass}\n${STROBE.gate}\n${STROBE.lead}\n${STROBE.pad}` },
    BREAK: { len: 64, text: `\n${STROBE.lead}\n${STROBE.pad}`, locks: { lead: { cutoff: 2500, release: 0.8 } } },
    FILL: {
      text: `
kick:  x... x... x... ....
clap:  .... x... x.xx xxXX
ohat:  ..x. ..x. xxxx ....`,
    },
    OUTRO: { len: 64, text: `\nkick:  ${FOUR}\nohat:  ..x. ..x. ..x. ..x.\n${STROBE.gate}\n${STROBE.pad}`, locks: { gate: { amp: 0.16, cutoff: 1400 } } },
  },
  fill: 'FILL',
  song: [['INTRO', 1], ['GROOVE', 2], ['BREAK', 1], ['BUILD', 1], ['DROP', 2], ['BREAK', 1], ['BUILD', 1], ['DROP', 2], ['OUTRO', 1]],
});

// ---------------------------------------------------------------- RUST BELT
// Industrial techno, 128 BPM, around C. Crushed and overdriven drums, an
// anvil, and a one-note bass that an LFO keeps opening and closing.

const RUST_BASS = "bass:  c1 c1 . c1   c1 . c1 c1   . c1 c1 .   c1 c1 d#1 c1'";

const rustBelt = () => buildSong({
  name: 'RUST BELT',
  bpm: 128,
  tracks: [
    ['KICK', 'kick', { amp: 0.98, fxDist: 0.35 }, { tune: 48, decay: 0.45, drive: 0.8, click: 0.5 }],
    ['SNARE', 'snare', { amp: 0.55, revSend: 0.3, fxCrush: 0.45, fxDist: 0.3 }, { tune: 170, decay: 0.26, snap: 0.9, tone: 0.4 }],
    ['C.HAT', 'hat', { amp: 0.22, pan: 0.15, fxCrush: 0.5 }, { decay: 0.04, tone: 7000, metal: 0.9 }],
    ['ANVIL', 'perc', { amp: 0.42, pan: -0.3, revSend: 0.4, dlySend: 0.25 }, { freq: 380, decay: 0.3, bend: 1, noise: 0.15, ring: 1 }],
    ['TOM', 'tom', { amp: 0.5, pan: 0.25, revSend: 0.25, fxDist: 0.3 }, { tune: 70, decay: 0.35, bend: 2.2, skin: 0.5, drive: 0.6 }],
    ['BASS', 'acid', { amp: 0.5, fxDist: 0.3 }, { wave: 1, cutoff: 300, res: 0.5, envAmt: 0.5, fdecay: 0.1, accent: 0.5, slide: 0.03, drive: 0.8 },
      [{ dest: 'cutoff', wave: 2, rate: 32, depth: 0.7 }]],
    ['SIREN', 'wave', { amp: 0.22, pan: 0.1, revSend: 0.5, dlySend: 0.45, fxCrush: 0.25 }, { pos: 0.9, scan: -0.6, rate: 1.5, detune: 0.7, cutoff: 2400, res: 0.5, attack: 0.05, release: 0.5 }],
    ['SWEEP', 'sweep', { amp: 0.22, revSend: 0.4 }, {}],
  ],
  master: { volume: 0.42, duck: 0.4, duckRelease: 0.14, revSize: 0.75, dlyFb: 0.5 },
  parts: {
    INTRO: { text: `\nkick:  ${FOUR}\nanvil: .... .... .... x...\n${RUST_BASS}`, locks: { bass: { fxLpf: 400 } } },
    GROOVE: {
      text: `
kick:  X... x... X... x...
snare: .... x... .... x...
chat:  x.xx x.xx x.xx x.xx
anvil: ...x .... ..x. ....
${RUST_BASS}`,
    },
    BUILD: {
      text: `
kick:  x... x... x.x. xxxx
snare: x.x. x.x. xxxx xxXX
tom:   .... ..x. x.x. xxxx
sweep: ${SWEEP_UP}
bass:  c1 c1 c1 c1   c1 c1 c1 c1   c2 c2 c2 c2   c2! c2! c2! c2!
siren: ${hold('c4+f#4')}`,
    },
    PEAK: {
      text: `
kick:  X..x x... X..x x.x.
snare: .... X... .... X..x
chat:  xxxx xxxx xxxx xxxX
anvil: x..x ..x. .x.. x.x.
tom:   .... ...x .... ..xx
bass:  c1! c1 c2 c1   c1! c1 c2 c1   d#1! c1 c2 c1   c1 f#1! c2 c1
siren: . . . .   . . . .   c5 _ _ _   . . . .`,
    },
    BREAK: {
      len: 32,
      text: `
anvil: x... .... .... ....   x... .... ..x. ....
tom:   .... .... x... ..x.   .... .... x.x. x.xx
sweep: .... .... .... ....   x___ ____ ____ ____
bass:  c1 _ _ _   . . . .   . . c1 .   . . . .   c1 _ _ _   . . . .   d#1 _ _ _   f#1 _ _ _
siren: ${hold('c4+f#4', 16)}   ${hold('d#4+a4', 16)}`,
      locks: { bass: { fxLpf: 600 } },
    },
    FILL: {
      text: `
kick:  x... x... .... ....
snare: x.xx x.xx xxxx XXXX
tom:   ..x. ..x. x.x. xxxx`,
    },
    OUTRO: { text: `\nkick:  ${FOUR}\nsnare: .... x... .... x...\nanvil: ...x .... ..x. ....\n${RUST_BASS}`, locks: { bass: { fxLpf: 900 } } },
  },
  fill: 'FILL',
  song: [['INTRO', 4], ['GROOVE', 8], ['BUILD', 1], ['PEAK', 8], ['BREAK', 2], ['BUILD', 1], ['PEAK', 8], ['OUTRO', 4]],
});

// ---------------------------------------------------------------- KITE STRING
// UK garage, 132 BPM with heavy swing, F minor: Fm7 - Dbmaj7 - Bbm7 - C7.
// Skippy hats, an organ bass that talks, chopped chord stabs.

const KITE = {
  drums: `
kick:  x... .... .x.. ..x.
snare: .... x... .... x...
chat:  x.xx .xx. x.xx .x.x
rim:   .... ...x .... .x..`,
  bass: "bass:  f1 . . f2'   . . f1 .   . g#1 . .   c2 . d#2 .   c#1 . . c#2'   . . c#1 .   . f1 . .   g#1 . c2 .   a#1 . . a#2'   . . a#1 .   . c#2 . .   f2 . d#2 .   c1 . . c2'   . . c1 .   . e1 . .   g1 . a#1 c2!",
  chop: 'chop:  ' + bars((ch) => `. . ${ch} .   . ${ch}' . .   ${ch} . . ${ch}'   . . . .`, ['f4+g#4+c5+d#5', 'f4+g#4+c5', 'f4+g#4+a#4+c#5', 'e4+g4+a#4+c5']),
  pad: 'pad:   ' + bars(hold, ['f3+c4+g#4', 'c#3+g#3+f4', 'a#2+f3+c#4', 'c3+g3+e4']),
};

const kiteString = () => buildSong({
  name: 'KITE STRING',
  bpm: 132,
  swing: 0.3,
  tracks: [
    ['KICK', 'kick', { amp: 0.9 }, { tune: 50, decay: 0.3, drive: 0.25, click: 0.5 }],
    ['SNARE', 'snare', { amp: 0.5, revSend: 0.25 }, { tune: 230, decay: 0.14, snap: 0.75, tone: 0.45 }],
    ['C.HAT', 'hat', { amp: 0.24, pan: 0.2 }, { decay: 0.03, tone: 10500, metal: 0.2 }],
    ['RIM', 'perc', { amp: 0.35, pan: -0.25, revSend: 0.25, dlySend: 0.3 }, { freq: 880, decay: 0.05, noise: 0.1, ring: 0.4 }],
    ['BASS', 'fm', { amp: 0.6 }, { ratio: 1, index: 2.2, idecay: 0.25, feedback: 0.1, sub: 0.7, drive: 0.15, release: 0.1 },
      [{ dest: 'index', wave: 0, rate: 32, depth: 0.5 }]],
    ['CHOP', 'stab', { amp: 0.26, pan: 0.1, revSend: 0.35, dlySend: 0.3 }, { detune: 0.2, cutoff: 2400, envAmt: 0.4, fdecay: 0.12, release: 0.1 }],
    ['BELL', 'pluck', { amp: 0.24, pan: -0.15, revSend: 0.45, dlySend: 0.45 }, { index: 2.5, ratio: 3.5, decay: 0.5, cutoff: 7000 }],
    ['PAD', 'pad', { amp: 0.2, revSend: 0.6 }, { attack: 0.5, release: 1.5, cutoff: 1500, motion: 0.4 }],
  ],
  master: { duck: 0.45, duckRelease: 0.15, revSize: 0.7, dlyFb: 0.45 },
  parts: {
    INTRO: { len: 64, text: `\nchat:  x.xx .xx. x.xx .x.x\nrim:   .... ...x .... .x..\n${KITE.chop}`, locks: { chop: { cutoff: 1100 } } },
    GROOVE: { len: 64, text: `${KITE.drums}\n${KITE.bass}\n${KITE.chop}` },
    BUILD: {
      text: `
kick:  x... x... x.x. x.xx
snare: .... x... x.x. xxXX
chat:  ${SIXTEEN}
bass:  c1 . c1 .   c1 . c1 .   c2 c2 c2 c2   c2! c2! c2! c2!
pad:   ${hold('c3+g3+e4')}`,
    },
    HOOK: {
      len: 64,
      text: `${KITE.drums}
${KITE.bass}
${KITE.chop}
bell:  c5 . . g#4   . . f4 .   . . g#4 .   c5 . . .   c#5 . . g#4   . . f4 .   . . g#4 .   . . . .   c#5 . . a#4   . . f4 .   . . a#4 .   c#5 . . .   c5 . . g4   . . e4 .   . g4 . a#4'   . . . .
${KITE.pad}`,
    },
    BREAK: { len: 64, text: `\nrim:   .... ...x .... .x..\n${KITE.chop}\n${KITE.pad}`, locks: { chop: { release: 0.5, cutoff: 1400 } } },
    FILL: {
      text: `
kick:  x... ..x. .... ....
snare: .... x..x x.xx xxXX
rim:   x.x. .x.x xxxx ....`,
    },
    OUTRO: { len: 64, text: `\nkick:  x... .... .x.. ..x.\nchat:  x.xx .xx. x.xx .x.x\n${KITE.bass}\n${KITE.pad}`, locks: { bass: { fxLpf: 900 } } },
  },
  fill: 'FILL',
  song: [['INTRO', 1], ['GROOVE', 2], ['BUILD', 1], ['HOOK', 2], ['BREAK', 1], ['BUILD', 1], ['HOOK', 2], ['OUTRO', 1]],
});

// ---------------------------------------------------------------- SODIUM
// Electro, 128 BPM, B minor. A broken 808 beat, a zapping FM bass line,
// cowbell, and a robotic lead answering itself in the delay.

const SODIUM = {
  drums: `
kick:  x... ..x. ..x. ....
snare: .... x... .... x...
chat:  x.x. x.x. x.x. x.xx
cowbell: .... .... x... ..x.`,
  bass: "bass:  b1 . b1 b2!   . b1 . .   b1 . d2 .   . f#2! e2 .   b1 . b1 b2!   . b1 . .   g1 . g2! .   a1 . a2! c#3'",
};

const sodium = () => buildSong({
  name: 'SODIUM',
  bpm: 128,
  tracks: [
    ['KICK', 'kick', { amp: 0.92 }, { tune: 46, decay: 0.8, drive: 0.15, click: 0.3, sweep: 3 }],
    ['SNARE', 'snare', { amp: 0.52, revSend: 0.2 }, { tune: 170, decay: 0.3, snap: 0.45, tone: 0.75 }],
    ['C.HAT', 'hat', { amp: 0.24, pan: 0.2 }, { decay: 0.025, tone: 10500, metal: 0.4 }],
    ['COWBELL', 'perc', { amp: 0.3, pan: -0.3, revSend: 0.2 }, { freq: 560, decay: 0.1, bend: 1, noise: 0, ring: 0.85 }],
    ['TOM', 'tom', { amp: 0.48, pan: 0.25, revSend: 0.2 }, { tune: 140, decay: 0.3, bend: 1.6, skin: 0.1, drive: 0.1 }],
    ['BASS', 'fm', { amp: 0.55 }, { ratio: 2, index: 5, idecay: 0.08, feedback: 0.3, sub: 0.5, drive: 0.3, release: 0.05 }],
    ['ROBOT', 'wave', { amp: 0.26, pan: 0.1, revSend: 0.3, dlySend: 0.55, fxCrush: 0.3 }, { pos: 0.85, scan: -0.8, rate: 0.12, detune: 0.1, cutoff: 3800, res: 0.45, attack: 0.002, release: 0.12 }],
    ['PAD', 'pad', { amp: 0.2, revSend: 0.6 }, { attack: 0.4, release: 1.4, cutoff: 1400, detune: 0.5, motion: 0.6 }],
  ],
  master: { duck: 0.35, duckRelease: 0.14, revSize: 0.6, dlyFb: 0.55 },
  parts: {
    INTRO: { len: 32, text: `\nkick:  x... ..x. ..x. ....\nchat:  x.x. x.x. x.x. x.xx\n${SODIUM.bass}`, locks: { bass: { fxLpf: 600 } } },
    GROOVE: { len: 32, text: `${SODIUM.drums}\n${SODIUM.bass}` },
    BUILD: {
      text: `
kick:  x... x... x.x. xxxx
snare: .... x... x.x. xxXX
tom:   .... ..x. .x.x xxxx
bass:  b1 b2 b1 b2   b1 b2 b1 b2   b2 b2 b2 b2   b2! b2! b3! b3!
pad:   ${hold('b3+d4+f#4')}`,
    },
    DROP: {
      len: 32,
      text: `${SODIUM.drums}
tom:   .... .... .... .... .... .... .... x.xx
${SODIUM.bass}
robot: b4 . . b4   . . f#5 .   . . . .   d5 . e5 .   b4 . . b4   . . f#5 .   . . . .   a5 . g5 f#5'
pad:   ${hold('b3+d4+f#4', 16)}   ${hold('g3+b3+d4', 8)}   ${hold('a3+c#4+e4', 8)}`,
    },
    BREAK: {
      len: 32,
      text: `
cowbell: x... .... x... ..x.
robot: b4 . . .   . . f#5 .   . . . .   . . . .   d5 . . .   . . a5 .   . . . .   f#5 . e5 .
pad:   ${hold('b3+d4+f#4', 16)}   ${hold('g3+b3+d4', 8)}   ${hold('a3+c#4+e4', 8)}`,
      locks: { robot: { release: 0.4 } },
    },
    FILL: {
      text: `
kick:  x... ..x. .... ....
snare: .... x..x x.xx xxXX
tom:   x.x. .x.x x.xx xxxx`,
    },
    OUTRO: { len: 32, text: `\nkick:  x... ..x. ..x. ....\nsnare: .... x... .... x...\ncowbell: .... .... x... ..x.\n${SODIUM.bass}`, locks: { bass: { fxLpf: 1000 } } },
  },
  fill: 'FILL',
  song: [['INTRO', 2], ['GROOVE', 4], ['BUILD', 1], ['DROP', 4], ['BREAK', 2], ['BUILD', 1], ['DROP', 4], ['OUTRO', 2]],
});

// ---------------------------------------------------------------- DEEP FIELD
// Dub techno, 118 BPM, G minor. One chord, thrown into a long delay and
// slowly filtered by an LFO; everything else stays out of its way.

const FIELD_BASS = "bass:  g1 . . .   . . g1 .   . . . g1'   . . . .";
const FIELD_CHORD = "chord: . . . g3+a#3+d4+f4   . . . .   . . g3+a#3+d4+f4' .   . . . .";

const deepField = () => buildSong({
  name: 'DEEP FIELD',
  bpm: 118,
  tracks: [
    ['KICK', 'kick', { amp: 0.9 }, { tune: 42, decay: 0.55, drive: 0.1, click: 0.15 }],
    ['RIM', 'perc', { amp: 0.32, pan: 0.25, revSend: 0.4, dlySend: 0.5 }, { freq: 760, decay: 0.05, noise: 0.15, ring: 0.3 }],
    ['C.HAT', 'hat', { amp: 0.2, pan: -0.15, revSend: 0.2 }, { decay: 0.05, tone: 7500, metal: 0.2 }],
    ['O.HAT', 'hat', { amp: 0.2, pan: 0.15, revSend: 0.3 }, { decay: 0.3, tone: 7000, metal: 0.4 }],
    ['BASS', 'bass', { amp: 0.62 }, { wave: 1, sub: 0.9, cutoff: 200, res: 0.1, envAmt: 0.2, fdecay: 0.3, drive: 0.1, release: 0.2 }],
    ['CHORD', 'stab', { amp: 0.3, pan: -0.1, revSend: 0.6, dlySend: 0.75 }, { detune: 0.25, cutoff: 800, res: 0.35, envAmt: 0.5, fdecay: 0.3, release: 0.5 },
      [{ dest: 'cutoff', wave: 0, rate: 256, depth: 0.8 }, { dest: 'pan', wave: 1, rate: 96, depth: 0.6 }]],
    ['HISS', 'cym', { amp: 0.1, revSend: 0.5 }, { tone: 9000, decay: 3, metal: 0.1, bell: 0, wash: 1 }],
    ['PAD', 'pad', { amp: 0.18, revSend: 0.7 }, { attack: 1.5, release: 3, cutoff: 900, motion: 0.7 }],
  ],
  master: { duck: 0.5, duckRelease: 0.3, revSize: 0.95, revDamp: 0.6, dlyFb: 0.7 },
  parts: {
    INTRO: { text: `\nkick:  ${FOUR}\nhiss:  x... .... .... ....\n${FIELD_CHORD}`, locks: { chord: { amp: 0.18 } } },
    GROOVE: {
      text: `
kick:  ${FOUR}
rim:   .... ..x. .... ...x
chat:  ..x. ..x. ..x. ..xo
${FIELD_BASS}
${FIELD_CHORD}`,
    },
    BUILD: {
      text: `
kick:  ${FOUR}
chat:  xoxo xoxo xoxo xoxo
ohat:  ..x. ..x. ..x. ..x.
hiss:  x... .... .... ....
${FIELD_BASS}
chord: . . . g3+a#3+d4+f4   . . g3+a#3+d4+f4' .   . . g3+a#3+d4+f4 .   . g3+a#3+d4+f4' . g3+a#3+d4+f4`,
    },
    DROP: {
      len: 32,
      text: `
kick:  ${FOUR}
rim:   .... ..x. .... ...x   ..x. .... ...x ....
chat:  ..x. ..x. ..x. ..xo
ohat:  .... .... .... ..x.
bass:  g1 . . .   . . g1 .   . . . g1'   . . . .   g1 . . .   . . g1 .   . . . a#1'   . f1 . .
chord: . . . g3+a#3+d4+f4   . . . .   . . g3+a#3+d4+f4' .   . . . .   . . . g3+a#3+d4+f4   . . . .   . . f3+a3+c4+d#4' .   . . . .
pad:   ${hold('g3+d4+a#4', 32)}`,
    },
    BREAK: {
      len: 32,
      text: `
rim:   .... ..x. .... ....
hiss:  x... .... .... ....   .... .... .... ....
chord: . . . g3+a#3+d4+f4   . . . .   . . . .   . . . .   . . . f3+a3+c4+d#4   . . . .   . . . .   . . . .
pad:   ${hold('g3+d4+a#4', 16)}   ${hold('f3+c4+a4', 16)}`,
    },
    FILL: {
      text: `
kick:  x... x... x... ....
rim:   ..x. ..x. .x.x xxxx
ohat:  .... .... ..x. ..x.`,
    },
    OUTRO: { text: `\nkick:  ${FOUR}\nohat:  ..x. ..x. ..x. ..x.\n${FIELD_CHORD}`, locks: { chord: { amp: 0.2 } } },
  },
  fill: 'FILL',
  song: [['INTRO', 4], ['GROOVE', 8], ['BUILD', 2], ['DROP', 4], ['BREAK', 2], ['BUILD', 2], ['DROP', 4], ['OUTRO', 4]],
});

// ---------------------------------------------------------------- RED SHIFT
// Psytrance, 145 BPM, E phrygian. The rolling bass sits on the three
// sixteenths between kicks; an acid line squelches over the top.

const RED = {
  drums: `
kick:  ${FOUR}
snare: .... x... .... x...
chat:  ${OFF}`,
  bass: 'bass:  ' + rep('. e1 e1 e1', 4),
  bass2: 'bass:  ' + rep('. e1 e1 e1', 12) + '   ' + rep('. f1 f1 f1', 2) + '   ' + rep('. d1 d1 d1', 2),
  acid: "acid:  e3 . e4! e3   . f3 e3 .   e3 e4 _ d4!   e3 . b3 g3!   e3 . e4! e3   . f3 e3 .   a3 a4! _ g3   e3 d3! _ f3",
};

const redShift = () => buildSong({
  name: 'RED SHIFT',
  bpm: 145,
  tracks: [
    ['KICK', 'kick', { amp: 0.95 }, { tune: 52, decay: 0.2, drive: 0.4, click: 0.7, sweep: 6, pdecay: 0.03 }],
    ['SNARE', 'snare', { amp: 0.42, revSend: 0.3 }, { tune: 240, decay: 0.12, snap: 0.8, tone: 0.3 }],
    ['C.HAT', 'hat', { amp: 0.26, pan: 0.15 }, { decay: 0.06, tone: 9500, metal: 0.5 }],
    ['ZAP', 'perc', { amp: 0.32, pan: -0.3, revSend: 0.3, dlySend: 0.5 }, { freq: 900, decay: 0.12, bend: 4, noise: 0.05, ring: 0.2 }],
    ['BASS', 'bass', { amp: 0.62 }, { wave: 0, sub: 0.3, cutoff: 600, res: 0.3, envAmt: 0.6, fdecay: 0.06, drive: 0.3, release: 0.02 }],
    ['ACID', 'acid', { amp: 0.4, pan: 0.1, revSend: 0.2, dlySend: 0.4 }, { wave: 1, cutoff: 700, res: 0.9, envAmt: 0.8, fdecay: 0.12, accent: 0.8, slide: 0.05, drive: 0.3 },
      [{ dest: 'cutoff', wave: 1, rate: 96, depth: 0.7 }]],
    ['ALIEN', 'wave', { amp: 0.22, pan: -0.15, revSend: 0.5, dlySend: 0.6 }, { pos: 0.6, scan: 1, rate: 0.2, detune: 0.3, cutoff: 5000, res: 0.5, attack: 0.002, release: 0.2 }],
    ['SWEEP', 'sweep', { amp: 0.22, revSend: 0.4 }, {}],
  ],
  master: { duck: 0.3, duckRelease: 0.08, revSize: 0.8, dlyFb: 0.6 },
  parts: {
    INTRO: { text: `\nkick:  ${FOUR}\n${RED.bass}`, locks: { bass: { cutoff: 250 } } },
    GROOVE: { len: 64, text: `${RED.drums}\nzap:   .... .... .... ..x.   .... .... .x.. ....\n${RED.bass2}` },
    BUILD: {
      len: 32,
      text: `
kick:  x... x... x... x...   x.x. x.x. xxxx xxxx
snare: .... x... .... x...   x.x. x.x. xxxx XXXX
sweep: x___ ____ ____ ____   ____ ____ ____ ____
bass:  ${rep('. e1 e1 e1', 4)}   ${rep('e2 e2 e2 e2', 3)}   e2! e2! e2! e2!
acid:  e3 . . .   e3 . . .   e3 . e3 .   e3 . e3 .   e3 e3 e3 e3   e3 e3 e3 e3   e4 e4 e4 e4   e4! e4! e4! e4!`,
      locks: { acid: { cutoff: 1500 } },
    },
    DROP: { len: 64, text: `${RED.drums}\nzap:   .... .... .... ..x.   .... .... .x.. ....\n${RED.bass2}\n${RED.acid}` },
    PEAK: {
      len: 64,
      text: `
kick:  ${FOUR}
snare: .... x... .... x...
chat:  xox. xox. xox. xoxo
zap:   ..x. .... .x.. ..x.
${RED.bass2}
${RED.acid}
alien: e5 . . .   . . . b5   . . . .   . . . .   . . . .   . . . .   g5 . f5 .   e5 . . .`,
      locks: { acid: { cutoff: 1300, res: 0.95 } },
    },
    BREAK: {
      len: 32,
      text: `
zap:   x... .... .... ....   .... .... x... ....
sweep: .... .... .... ....   x___ ____ ____ ____
acid:  e3 _ _ _   . . e4' .   e3 _ _ .   f3' . d3 _   e3 _ _ _   . . e4' .   a3 _ _ .   g3' . f3 _
alien: e5 . . .   . . . b5   . . . .   . . . .   . . . .   . . . .   g5 . f5 .   e5 . . .`,
      locks: { acid: { cutoff: 350 } },
    },
    FILL: {
      text: `
kick:  x... x... x... ....
snare: .... x... x.xx xxXX
zap:   x.x. x.x. xxxx ....`,
    },
    OUTRO: { text: `\nkick:  ${FOUR}\nchat:  ${OFF}\n${RED.bass}`, locks: { bass: { cutoff: 300 } } },
  },
  fill: 'FILL',
  song: [['INTRO', 4], ['GROOVE', 2], ['BUILD', 1], ['DROP', 2], ['BREAK', 2], ['BUILD', 1], ['PEAK', 2], ['DROP', 1], ['OUTRO', 4]],
});

// ---------------------------------------------------------------- IRON LUNG
// EBM / new beat, 112 BPM, A minor. Slower and heavier than BODY MACHINE:
// a marching bass, gated snare, orchestra-hit stabs and a bell line.

const LUNG = {
  bass: "bass:  a1 . a1 a1   . a1 a1 .   a1 . a1 a1   . a1 c2 e2!   a1 . a1 a1   . a1 a1 .   f1 . f1 f1   g1 . g1 b1!",
  drums: `
kick:  X... x... X... x...
snare: .... X... .... X...
chat:  x.x. x.x. x.x. x.x.
clang: ...x .... ..x. ....`,
};

const ironLung = () => buildSong({
  name: 'IRON LUNG',
  bpm: 112,
  tracks: [
    ['KICK', 'kick', { amp: 0.95 }, { tune: 50, decay: 0.35, drive: 0.55, click: 0.6 }],
    ['SNARE', 'snare', { amp: 0.6, revSend: 0.45 }, { tune: 170, decay: 0.34, snap: 0.75, tone: 0.6 }],
    ['C.HAT', 'hat', { amp: 0.22, pan: 0.15 }, { decay: 0.04, tone: 8500, metal: 0.7 }],
    ['CLANG', 'perc', { amp: 0.38, pan: -0.3, revSend: 0.35, dlySend: 0.3 }, { freq: 440, decay: 0.2, bend: 1.05, noise: 0.2, ring: 1 }],
    ['BASS', 'acid', { amp: 0.58, fxDist: 0.2 }, { wave: 1, cutoff: 520, res: 0.35, envAmt: 0.55, fdecay: 0.1, accent: 0.6, slide: 0.02, drive: 0.6 }],
    ['HIT', 'stab', { amp: 0.32, pan: 0.1, revSend: 0.45, dlySend: 0.25 }, { detune: 0.6, cutoff: 2600, res: 0.2, envAmt: 0.6, fdecay: 0.15, release: 0.2 }],
    ['BELL', 'pluck', { amp: 0.26, pan: -0.15, revSend: 0.45, dlySend: 0.45 }, { index: 3, ratio: 3.5, decay: 0.6, cutoff: 6500 }],
    ['CHOIR', 'pad', { amp: 0.2, revSend: 0.65 }, { attack: 0.5, release: 1.6, cutoff: 1300, detune: 0.4, motion: 0.3 }],
  ],
  master: { volume: 0.68, duck: 0.3, duckRelease: 0.12, revSize: 0.7, dlyFb: 0.45 },
  parts: {
    INTRO: { len: 32, text: `\nkick:  ${FOUR}\nclang: .... .... .... ..x.\n${LUNG.bass}`, locks: { bass: { cutoff: 220 } } },
    GROOVE: { len: 32, text: `${LUNG.drums}\n${LUNG.bass}` },
    BUILD: {
      text: `
kick:  x... x... x.x. xxxx
snare: .... x... x.x. xxXX
clang: x.x. x.x. xxxx xxxx
bass:  a1 a1 a1 a1   a1 a1 a1 a1   a2 a2 a2 a2   a2! a2! a2! a2!
choir: ${hold('e3+b3+g#4')}`,
      locks: { bass: { cutoff: 1100 } },
    },
    DROP: {
      len: 32,
      text: `${LUNG.drums}
${LUNG.bass}
hit:   a3+c4+e4! . . .   . . . .   . . a3+c4+e4 .   . . . .   a3+c4+e4! . . .   . . . .   f3+a3+c4! . . .   g3+b3+d4! . g3+b3+d4 .
bell:  e5 . . c5   . . a4 .   . . . .   b4 . c5 .   e5 . . c5   . . a4 .   . . f4 .   g4 . b4 d5'`,
    },
    PEAK: {
      len: 32,
      text: `
kick:  X... x... X... x.x.
snare: .... X... .... X..x
chat:  xxxx xxxx xxxx xxxX
clang: x..x ..x. .x.. x.x.
bass:  a1 a2 a1 a1   a2 a1 a1 a2   a1 a2 a1 a1   a2 a1 c2 e2!   a1 a2 a1 a1   a2 a1 a1 a2   f1 f2 f1 f1   g1 g2 g1 b1!
hit:   a3+c4+e4! . . a3+c4+e4   . . a3+c4+e4 .   . . . .   . . . .   a3+c4+e4! . . a3+c4+e4   . . a3+c4+e4 .   f3+a3+c4! . . .   g3+b3+d4! . . .
choir: ${hold('a3+e4+c5', 24)}   ${hold('g3+d4+b4', 8)}`,
    },
    BREAK: {
      len: 32,
      text: `
clang: x... .... .... ....   .... .... x... ....
bell:  e5 . . c5   . . a4 .   . . . .   b4 . c5 .   e5 . . c5   . . a4 .   . . f4 .   g4 . b4 d5'
choir: ${hold('a3+e4+c5', 16)}   ${hold('f3+c4+a4', 8)}   ${hold('g3+d4+b4', 8)}`,
    },
    FILL: {
      text: `
kick:  x... x... .... ....
snare: x.x. x.xx xxxx XXXX
clang: .... ..x. x.x. xxxx`,
    },
    OUTRO: { len: 32, text: `\nkick:  ${FOUR}\nsnare: .... x... .... x...\n${LUNG.bass}`, locks: { bass: { cutoff: 300 } } },
  },
  fill: 'FILL',
  song: [['INTRO', 2], ['GROOVE', 4], ['BUILD', 1], ['DROP', 4], ['BREAK', 2], ['BUILD', 1], ['PEAK', 4], ['OUTRO', 2]],
});

// ---------------------------------------------------------------- SUNLIT
// Piano-house anthem, 126 BPM, C major: F - G - Am - C. Bright stabs on the
// classic rhythm, an octave bass and a simple hook.

const SUN = {
  drums: `
kick:  ${FOUR}
clap:  .... x... .... x...
chat:  ${OFF}
ohat:  ..x. ..x. ..x. ..x.`,
  piano: 'piano: ' + bars((ch) => `${ch} . . ${ch}   . . ${ch} .   . ${ch}' . ${ch}   . . ${ch} .`, ['f3+a3+c4+e4', 'g3+b3+d4', 'a3+c4+e4', 'g3+c4+e4']),
  bass: 'bass:  ' + bars((a, b) => `${a} . ${b} .   . ${a} . ${b}   ${a} . ${b} .   . ${a} ${b} .`, [['f1', 'f2'], ['g1', 'g2'], ['a1', 'a2'], ['c2', 'c3']]),
  hook: "hook:  c5 . . a4   . . c5 .   . . e5 .   . . . .   d5 . . b4   . . d5 .   . . g5 .   . . . .   e5 . . c5   . . e5 .   . . a5 .   g5 . e5 .   g5 . . e5   . . c5 .   . . d5 .   e5' . . .",
  pad: 'pad:   ' + bars(hold, ['f3+c4+a4', 'g3+d4+b4', 'a3+e4+c5', 'g3+e4+c5']),
};

const sunlit = () => buildSong({
  name: 'SUNLIT',
  bpm: 126,
  swing: 0.06,
  tracks: [
    ['KICK', 'kick', { amp: 0.9 }, { tune: 46, decay: 0.4, drive: 0.3, click: 0.45 }],
    ['CLAP', 'clap', { amp: 0.48, revSend: 0.3 }, { tone: 1200, decay: 0.25, spread: 0.012, snap: 0.5 }],
    ['C.HAT', 'hat', { amp: 0.26, pan: 0.15 }, { decay: 0.05, tone: 9000 }],
    ['O.HAT', 'hat', { amp: 0.26, pan: -0.15 }, { decay: 0.22, tone: 9500, metal: 0.6 }],
    ['BASS', 'bass', { amp: 0.58 }, { wave: 0.4, sub: 0.5, cutoff: 650, res: 0.2, envAmt: 0.45, fdecay: 0.14, drive: 0.2, release: 0.06 }],
    ['PIANO', 'pluck', { amp: 0.32, pan: -0.1, revSend: 0.3, dlySend: 0.15 }, { index: 1.8, ratio: 1, decay: 0.45, cutoff: 6000 }],
    ['HOOK', 'wave', { amp: 0.28, pan: 0.15, revSend: 0.45, dlySend: 0.4 }, { pos: 0.3, scan: 0.2, rate: 0.3, detune: 0.3, cutoff: 6500, attack: 0.005, release: 0.3 }],
    ['PAD', 'pad', { amp: 0.2, revSend: 0.6 }, { attack: 0.6, release: 1.6, cutoff: 2000, motion: 0.3 }],
  ],
  master: { duck: 0.6, duckRelease: 0.2, revSize: 0.75, dlyFb: 0.4 },
  parts: {
    INTRO: { len: 64, text: `\nkick:  ${FOUR}\nohat:  ..x. ..x. ..x. ..x.\n${SUN.piano}`, locks: { piano: { cutoff: 1400 } } },
    GROOVE: { len: 64, text: `${SUN.drums}\n${SUN.bass}\n${SUN.piano}` },
    BUILD: {
      text: `
kick:  x... x... x.x. xxxx
clap:  .... x... x.x. xxXX
chat:  ${SIXTEEN}
piano: g3+c4+e4 . g3+c4+e4 .   g3+c4+e4 . g3+c4+e4 .   g3+c4+e4 g3+c4+e4 g3+c4+e4 g3+c4+e4   g3+c4+e4! g3+c4+e4! g3+c4+e4! g3+c4+e4!
pad:   ${hold('g3+e4+c5')}`,
    },
    CHORUS: { len: 64, text: `${SUN.drums}\n${SUN.bass}\n${SUN.piano}\n${SUN.hook}\n${SUN.pad}` },
    BREAK: { len: 64, text: `\n${SUN.piano}\n${SUN.pad}`, locks: { piano: { decay: 0.9, cutoff: 3000 } } },
    FILL: {
      text: `
kick:  x... x... x... ....
clap:  .... x... x.xx xxXX
ohat:  ..x. ..x. xxxx ....`,
    },
    OUTRO: { len: 64, text: `\nkick:  ${FOUR}\nchat:  ${OFF}\n${SUN.bass}\n${SUN.pad}` },
  },
  fill: 'FILL',
  song: [['INTRO', 1], ['GROOVE', 2], ['BUILD', 1], ['CHORUS', 2], ['BREAK', 1], ['BUILD', 1], ['CHORUS', 2], ['OUTRO', 1]],
});

export const MORE_SONGS = [
  { id: 'body-machine', name: 'BODY MACHINE', style: 'EBM · 124', build: bodyMachine },
  { id: 'iron-lung', name: 'IRON LUNG', style: 'EBM / NEW BEAT · 112', build: ironLung },
  { id: 'voltage', name: 'VOLTAGE', style: 'ACID HOUSE · 124', build: voltage },
  { id: 'red-shift', name: 'RED SHIFT', style: 'PSYTRANCE · 145', build: redShift },
  { id: 'rust-belt', name: 'RUST BELT', style: 'INDUSTRIAL TECHNO · 128', build: rustBelt },
  { id: 'black-ice', name: 'BLACK ICE', style: 'DARK TECHNO · 136', build: blackIce },
  { id: 'deep-field', name: 'DEEP FIELD', style: 'DUB TECHNO · 118', build: deepField },
  { id: 'sodium', name: 'SODIUM', style: 'ELECTRO · 128', build: sodium },
  { id: 'halogen', name: 'HALOGEN', style: 'PROGRESSIVE HOUSE · 124', build: halogen },
  { id: 'mirage', name: 'MIRAGE', style: 'DEEP HOUSE · 120', build: mirage },
  { id: 'sunlit', name: 'SUNLIT', style: 'PIANO HOUSE · 126', build: sunlit },
  { id: 'strobe-garden', name: 'STROBE GARDEN', style: 'UPLIFTING TRANCE · 140', build: strobeGarden },
  { id: 'kite-string', name: 'KITE STRING', style: 'UK GARAGE · 132', build: kiteString },
  { id: 'overpass', name: 'OVERPASS', style: 'LIQUID D&B · 172', build: overpass },
];
