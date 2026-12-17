// Four Ibiza songs for the main room and the morning after: two festival
// anthems with big drops and two rolling tech-house grooves. All original, all synthesized;
// same shape as the other song files.

import { bars, buildSong, hold } from './song-build.js';

const FOUR = 'x... x... x... x...';
const OFF = '..x. ..x. ..x. ..x.';
const SIXTEEN = 'xxxx xxxx xxxx xxxx';
const BACKBEAT = '.... x... .... x...';
const SWEEP32 = 'x___ ____ ____ ____   ____ ____ ____ ____';
const rep = (s, n) => Array(n).fill(s).join('   ');
/** The two-bar snare/clap roll that ends a build: quarters, eighths, sixteenths. */
const ROLL32 = 'x... x... x... x...   x.x. x.x. xxxx xxXX';

// ---------------------------------------------------------------- BLACKOUT
// Big-room festival, 128 BPM, F minor (Db - Ab - Eb - Fm). The drop is the
// kick and a short, punchy saw riff on the eighths with nothing in its way;
// tom rolls, a clap roll and a sweep wind it up first.

const BLACK = {
  drums: `\nkick:  ${FOUR}\nclap:  ${BACKBEAT}\nohat:  ${OFF}`,
  riff: `riff:  f5 . f5 .   c6 . f5 .   g#5 . f5 .   d#6 . c6 .   f5 . f5 .   c6 . f5 .   g#5 . a#5 .   g#5 . g5 .   f5 . f5 .   c6 . f5 .   g#5 . f5 .   d#6 . f6 .   d#6 . c6 .   a#5 . g#5 .   g5 . d#5 .   f5 _ _ .`,
  bass: 'bass:  ' + bars((n) => rep(`. . ${n} .`, 4), ['c#2', 'g#1', 'd#2', 'f1']),
  pad: 'pad:   ' + bars(hold, ['c#3+f3+g#3', 'c3+d#3+g#3', 'a#2+d#3+g3', 'c3+f3+g#3']),
};

const blackout = () => buildSong({
  name: 'BLACKOUT',
  bpm: 128,
  tracks: [
    ['KICK', 'kick', { amp: 1 }, { tune: 52, decay: 0.45, drive: 0.7, click: 0.7, sweep: 6 }],
    ['CLAP', 'clap', { amp: 0.48, revSend: 0.25 }, { tone: 1600, decay: 0.22, spread: 0.009, snap: 0.7 }],
    ['O.HAT', 'hat', { amp: 0.24, pan: 0.1 }, { decay: 0.12, tone: 9500, metal: 0.6 }],
    ['TOM', 'tom', { amp: 0.42, revSend: 0.3 }, { tune: 90, decay: 0.3, bend: 2, skin: 0.2, drive: 0.4 }],
    ['BASS', 'bass', { amp: 0.6 }, { wave: 0.9, sub: 0.6, cutoff: 700, res: 0.2, envAmt: 0.4, fdecay: 0.07, drive: 0.5, release: 0.05 }],
    ['RIFF', 'wave', { amp: 0.3, revSend: 0.35, dlySend: 0.2, fxDist: 0.2 }, { pos: 1, scan: 0, rate: 0.5, detune: 0.8, cutoff: 7000, res: 0.2, attack: 0.001, release: 0.09 }],
    ['PAD', 'pad', { amp: 0.2, revSend: 0.65 }, { attack: 0.6, release: 2, cutoff: 2200, detune: 0.6, motion: 0.4 }],
    ['SWEEP', 'sweep', { amp: 0.26, revSend: 0.5 }, { lo: 250, hi: 12000, res: 0.4, dir: 1 }],
  ],
  master: { volume: 0.7, duck: 0.9, duckRelease: 0.16, revSize: 0.78, dlyFb: 0.4 },
  parts: {
    INTRO: { len: 64, text: `\nkick:  ${FOUR}\nohat:  ${OFF}\ntom:   .... .... .... ..x.   .... .... .... x.x.` },
    GROOVE: { len: 64, text: `${BLACK.drums}\ntom:   .... .... .... ..x.   .... .... .... x.x.\n${BLACK.bass}` },
    BREAK: { len: 64, text: `\n${BLACK.riff}\n${BLACK.pad}`, locks: { riff: { cutoff: 1500, amp: 0.24 } } },
    BUILD: {
      len: 32,
      text: `\nkick:  x... x... x... x...   x... x... x.x. ....\nclap:  ${ROLL32}\ntom:   .... .... ..x. ..x.   ..x. x.x. x.xx xxxx\nriff:  ${rep('f5 . f5 .', 4)}   ${rep('f5 f5 f5 f5', 3)}   c6! c6! c6! .\nsweep: ${SWEEP32}`,
      locks: { riff: { cutoff: 2600, amp: 0.22 } },
    },
    DROP: { len: 64, text: `${BLACK.drums}\n${BLACK.riff}\n${BLACK.bass}` },
    FILL: { text: `\nkick:  x... x... x... ....\nclap:  .... x... x.xx xxXX\ntom:   ..x. ..x. x.x. xxxx` },
    OUTRO: { len: 64, text: `\nkick:  ${FOUR}\nohat:  ${OFF}\n${BLACK.bass}`, locks: { bass: { cutoff: 300 } } },
  },
  fill: 'FILL',
  song: [['INTRO', 1], ['GROOVE', 2], ['BREAK', 1], ['BUILD', 1], ['DROP', 4], ['GROOVE', 1], ['BREAK', 1], ['BUILD', 1], ['DROP', 4], ['OUTRO', 1]],
});

// ---------------------------------------------------------------- BACK DOOR
// Ibiza tech house, 126 BPM, D minor. A squelchy acid line rolls under
// everything, a chopped voice shouts on the off-beat, and the drums swing.
// Built for the afterparty: few chords, lots of groove.

const DOOR = {
  drums: `\nkick:  ${FOUR}\nclap:  ${BACKBEAT}\nhat:   ${OFF}\nshkr:  xoxx xoxx xoxx xoxx`,
  acid: `acid:  d2 d2 . d3!   . d2 f2 .   d2 . d3 d2   . c3! . a2   d2 d2 . d3!   . d2 f2 .   g2 _ a2 .   c3! . a2 f2`,
  chop: 'chop:  ' + rep('. . a4 .   . . . .   . . a4 .   . . c5 _', 2),
  tom: 'tom:   ..x. .x.. ...x ..x.',
};

const backDoor = () => buildSong({
  name: 'BACK DOOR',
  bpm: 126,
  swing: 0.1,
  tracks: [
    ['KICK', 'kick', { amp: 0.96 }, { tune: 46, decay: 0.36, drive: 0.45, click: 0.5 }],
    ['CLAP', 'clap', { amp: 0.44, revSend: 0.3 }, { tone: 1150, decay: 0.3, spread: 0.012, snap: 0.5 }],
    ['HAT', 'hat', { amp: 0.25, pan: 0.15 }, { decay: 0.09, tone: 9000, metal: 0.55 }],
    ['SHKR', 'hat', { amp: 0.12, pan: -0.3 }, { decay: 0.02, tone: 12000, metal: 0.1 }],
    ['TOM', 'tom', { amp: 0.3, pan: -0.2, revSend: 0.2 }, { tune: 190, decay: 0.15, bend: 1.3, skin: 0.4, drive: 0.15 }],
    ['ACID', 'acid', { amp: 0.5, dlySend: 0.15 }, { wave: 0, cutoff: 420, res: 0.78, envAmt: 0.65, fdecay: 0.14, accent: 0.7, slide: 0.06, drive: 0.5 },
      [{ dest: 'cutoff', wave: 1, rate: 256, depth: 0.5 }]],
    ['CHOP', 'vox', { amp: 0.32, pan: 0.1, revSend: 0.3, dlySend: 0.45 }, { vowel: 0.05, talk: 0.5, rate: 0.08, buzz: 0.6, detune: 0.2, bright: 0.7, attack: 0.003, release: 0.1 }],
    ['SWEEP', 'sweep', { amp: 0.22, revSend: 0.4 }, { lo: 300, hi: 10000, res: 0.35, dir: 1 }],
  ],
  master: { volume: 0.78, duck: 0.65, duckRelease: 0.18, revSize: 0.65, dlyFb: 0.55 },
  parts: {
    INTRO: { len: 32, text: `\nkick:  ${FOUR}\nshkr:  xoxx xoxx xoxx xoxx\n${DOOR.tom}` },
    GROOVE: { len: 32, text: `${DOOR.drums}\n${DOOR.tom}\n${DOOR.acid}`, locks: { acid: { cutoff: 250 } } },
    OPEN: { len: 32, text: `${DOOR.drums}\n${DOOR.tom}\n${DOOR.acid}\n${DOOR.chop}` },
    BREAK: { len: 32, text: `\nshkr:  xoxx xoxx xoxx xoxx\n${DOOR.acid}\n${DOOR.chop}\nsweep: ${SWEEP32}`, locks: { acid: { cutoff: 180 } } },
    PEAK: { len: 32, text: `${DOOR.drums}\n${DOOR.tom}\n${DOOR.acid}\n${DOOR.chop}`, locks: { acid: { cutoff: 800, envAmt: 0.85 } } },
    FILL: { text: `\nkick:  x... x... x... ....\nclap:  .... x... ..x. x.xX\ntom:   ..x. x.x. xxx. x.xx` },
    OUTRO: { len: 32, text: `\nkick:  ${FOUR}\nhat:   ${OFF}\n${DOOR.acid}`, locks: { acid: { cutoff: 200 } } },
  },
  fill: 'FILL',
  song: [['INTRO', 2], ['GROOVE', 4], ['OPEN', 4], ['BREAK', 2], ['PEAK', 4], ['OPEN', 2], ['BREAK', 2], ['PEAK', 4], ['OUTRO', 2]],
});

// ---------------------------------------------------------------- TERRACE
// Main-room anthem, 128 BPM, G minor (Eb - Bb - F - Gm). A wide saw lead
// carries a big, simple hook; the bass pumps on the off-beats, a clap roll
// and a rising sweep push into the drop.

const TER = {
  drums: `\nkick:  ${FOUR}\nclap:  ${BACKBEAT}\nohat:  ${OFF}`,
  bass: 'bass:  ' + bars((n) => rep(`. . ${n} ${n}'`, 4), ['d#2', 'a#1', 'f1', 'g1']),
  chords: 'chords: ' + bars((c) => `${c} . . ${c}   . . ${c} .   . . ${c} .   ${c} . ${c}' .`, ['g3+a#3+d#4', 'f3+a#3+d4', 'f3+a3+c4', 'g3+a#3+d4']),
  lead: `lead:  g5 . g5 .   a#5 . g5 .   d6 . . c6   _ _ a#5 .   f5 . f5 .   a#5 . d6 .   f6 . . d6   _ _ c6 .   c6 . c6 .   a5 . c6 .   f6 . . d#6   _ _ d6 .   d6 . a#5 .   g5 . a#5 .   d6 _ _ _   _ _ . .`,
  pad: 'pad:   ' + bars(hold, ['d#3+g3+a#3', 'd3+f3+a#3', 'c3+f3+a3', 'd3+g3+a#3']),
};

const terrace = () => buildSong({
  name: 'TERRACE',
  bpm: 128,
  tracks: [
    ['KICK', 'kick', { amp: 1 }, { tune: 50, decay: 0.4, drive: 0.55, click: 0.6, sweep: 5 }],
    ['CLAP', 'clap', { amp: 0.5, revSend: 0.3 }, { tone: 1500, decay: 0.26, spread: 0.01, snap: 0.65 }],
    ['O.HAT', 'hat', { amp: 0.25, pan: 0.1 }, { decay: 0.14, tone: 9000, metal: 0.55 }],
    ['BASS', 'bass', { amp: 0.6 }, { wave: 0.85, sub: 0.55, cutoff: 900, res: 0.25, envAmt: 0.5, fdecay: 0.08, drive: 0.45, release: 0.04 }],
    ['CHORDS', 'stab', { amp: 0.3, revSend: 0.35, dlySend: 0.25 }, { detune: 0.5, cutoff: 2600, res: 0.2, envAmt: 0.5, fdecay: 0.15, release: 0.12 }],
    ['LEAD', 'wave', { amp: 0.28, revSend: 0.45, dlySend: 0.3 }, { pos: 0.9, scan: 0, rate: 0.5, detune: 0.7, cutoff: 6500, res: 0.15, attack: 0.003, release: 0.18 }],
    ['PAD', 'pad', { amp: 0.2, revSend: 0.65 }, { attack: 0.6, release: 2, cutoff: 2000, detune: 0.55, motion: 0.4 }],
    ['SWEEP', 'sweep', { amp: 0.26, revSend: 0.5 }, { lo: 250, hi: 12000, res: 0.4, dir: 1 }],
  ],
  master: { volume: 0.7, duck: 0.85, duckRelease: 0.18, revSize: 0.8, dlyFb: 0.45 },
  parts: {
    INTRO: { len: 64, text: `\nkick:  ${FOUR}\nohat:  ${OFF}\n${TER.chords}`, locks: { chords: { cutoff: 500 } } },
    GROOVE: { len: 64, text: `${TER.drums}\n${TER.bass}\n${TER.chords}`, locks: { chords: { cutoff: 1300 } } },
    BREAK: { len: 64, text: `\n${TER.lead}\n${TER.pad}`, locks: { lead: { cutoff: 1600, amp: 0.24 } } },
    BUILD: {
      len: 32,
      text: `\nkick:  x... x... x... x...   x... x... x.x. ....\nclap:  ${ROLL32}\nlead:  ${rep('g5 g5 g5 g5', 4)}   ${rep('a#5 a#5 a#5 a#5', 3)}   d6! d6! d6! .\nsweep: ${SWEEP32}`,
      locks: { lead: { cutoff: 2400, amp: 0.2 } },
    },
    DROP: { len: 64, text: `${TER.drums}\n${TER.bass}\n${TER.chords}\n${TER.lead}\n${TER.pad}` },
    FILL: { text: `\nkick:  x... x... x... ....\nclap:  .... x... x.xx xxXX\nlead:  g5 . a#5 .   d6 . f6 .   g6 _ _ _   . . . .` },
    OUTRO: { len: 64, text: `\nkick:  ${FOUR}\nohat:  ${OFF}\n${TER.bass}\n${TER.chords}`, locks: { chords: { cutoff: 600 }, bass: { cutoff: 350 } } },
  },
  fill: 'FILL',
  song: [['INTRO', 1], ['GROOVE', 2], ['BREAK', 1], ['BUILD', 1], ['DROP', 4], ['GROOVE', 1], ['BREAK', 1], ['BUILD', 1], ['DROP', 4], ['OUTRO', 1]],
});

// ---------------------------------------------------------------- SEVEN AM
// Ibiza tech house, 125 BPM, A minor. The closing set: a bouncing FM bass,
// one dub chord with a long echo, a talking voice stab and congas. Built to
// loop for an hour while the sun comes up.

const SEVEN = {
  drums: `\nkick:  ${FOUR}\nclap:  ${BACKBEAT}\nhat:   ${OFF}\nshkr:  .xxx .xxx .xxx .xxx`,
  bass: `bass:  . . a1 a1'   . a1 . c2   . . a1 .   g1 . a1 .   . . a1 a1'   . a1 . e2'   . . d2 .   c2 . g1 .`,
  dub: 'dub:   ' + rep(". . . .   . . a3+c4+e4+g4 .   . . . .   . . . .", 2),
  talk: `talk:  . . . .   . . . .   . . . a4   _ . e4 .   . . . .   . . . .   . . c5 .   a4 _ . .`,
  conga: 'conga: ..x. .x.. ..x. x.x.',
};

const sevenAm = () => buildSong({
  name: 'SEVEN AM',
  bpm: 125,
  swing: 0.08,
  tracks: [
    ['KICK', 'kick', { amp: 0.95 }, { tune: 46, decay: 0.38, drive: 0.4, click: 0.5 }],
    ['CLAP', 'clap', { amp: 0.42, revSend: 0.3 }, { tone: 1100, decay: 0.32, spread: 0.012, snap: 0.45 }],
    ['HAT', 'hat', { amp: 0.25, pan: 0.15 }, { decay: 0.1, tone: 8800, metal: 0.55 }],
    ['SHKR', 'hat', { amp: 0.12, pan: -0.3 }, { decay: 0.02, tone: 12000, metal: 0.1 }],
    ['BASS', 'fm', { amp: 0.58 }, { ratio: 1, index: 2.5, idecay: 0.1, feedback: 0.2, sub: 0.6, drive: 0.35, release: 0.07 }],
    ['DUB', 'stab', { amp: 0.27, revSend: 0.35, dlySend: 0.6 }, { detune: 0.2, cutoff: 1300, res: 0.35, envAmt: 0.5, fdecay: 0.2, release: 0.2 },
      [{ dest: 'cutoff', wave: 1, rate: 128, depth: 0.4 }]],
    ['TALK', 'vox', { amp: 0.32, pan: 0.1, revSend: 0.3, dlySend: 0.4 }, { vowel: 0.4, talk: 0.6, rate: 0.15, buzz: 0.6, detune: 0.15, bright: 0.55, attack: 0.005, release: 0.12 }],
    ['CONGA', 'tom', { amp: 0.3, pan: -0.2, revSend: 0.2 }, { tune: 210, decay: 0.16, bend: 1.3, skin: 0.4, drive: 0.15 }],
  ],
  master: { volume: 0.78, duck: 0.7, duckRelease: 0.18, revSize: 0.7, dlyFb: 0.6 },
  parts: {
    INTRO: { len: 32, text: `\nkick:  ${FOUR}\nshkr:  .xxx .xxx .xxx .xxx\n${SEVEN.conga}` },
    GROOVE: { len: 32, text: `${SEVEN.drums}\n${SEVEN.bass}\n${SEVEN.conga}` },
    DUB: { len: 32, text: `${SEVEN.drums}\n${SEVEN.bass}\n${SEVEN.dub}\n${SEVEN.conga}` },
    PEAK: { len: 32, text: `${SEVEN.drums}\n${SEVEN.bass}\n${SEVEN.dub}\n${SEVEN.talk}\n${SEVEN.conga}` },
    BREAK: { len: 32, text: `\nshkr:  .xxx .xxx .xxx .xxx\n${SEVEN.dub}\n${SEVEN.talk}`, locks: { dub: { cutoff: 2200 } } },
    FILL: { text: `\nkick:  x... x... x... ....\nclap:  .... x... ..x. x.xX\nconga: ..x. x.x. xxx. x.xx` },
    OUTRO: { len: 32, text: `\nkick:  ${FOUR}\nhat:   ${OFF}\n${SEVEN.bass}`, locks: { bass: { index: 1.2 } } },
  },
  fill: 'FILL',
  song: [['INTRO', 2], ['GROOVE', 4], ['DUB', 4], ['PEAK', 4], ['BREAK', 2], ['DUB', 2], ['PEAK', 4], ['OUTRO', 2]],
});

export const IBIZA_SONGS = [
  { id: 'blackout', name: 'BLACKOUT', style: 'BIG ROOM · 128', build: blackout },
  { id: 'back-door', name: 'BACK DOOR', style: 'ACID TECH HOUSE · 126', build: backDoor },
  { id: 'terrace', name: 'TERRACE', style: 'MAIN-ROOM ANTHEM · 128', build: terrace },
  { id: 'seven-am', name: 'SEVEN AM', style: 'TECH HOUSE · 125', build: sevenAm },
];
