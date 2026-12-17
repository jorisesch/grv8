// Six songs for two moods. Three progressive and electro house songs: long
// builds, plucked chords behind a slowly opening filter, a pumping sub.
// Three high-tech minimal songs: a rolling bass, a hard kick and one quirky
// sliding lead that carries the tune. All original, all synthesized; same
// shape as the other song files.

import { bars, buildSong, hold } from './song-build.js';

const FOUR = 'x... x... x... x...';
const OFF = '..x. ..x. ..x. ..x.';
const SIXTEEN = 'xxxx xxxx xxxx xxxx';
const BACKBEAT = '.... x... .... x...';
const SWEEP32 = 'x___ ____ ____ ____   ____ ____ ____ ____';
const rep = (s, n) => Array(n).fill(s).join('   ');
/** Bass that leaves the kick alone: three sixteenths after every beat. */
const rolling = (n) => rep(`. ${n} ${n} ${n}`, 4);
/** Chords on the dotted-eighth push: steps 1, 4, 7, 10, 13 and 15. */
const push = (c) => `${c} . . ${c}   . . ${c} .   . ${c} . .   ${c} . ${c}' .`;

// ---------------------------------------------------------------- LONG EXPOSURE
// Progressive house, 128 BPM, A minor (F - G - Am - Em). Plucked seventh
// chords on a dotted push, a filter that takes the whole song to open, and a
// small falling melody that only arrives after the break.

const LONG = {
  drums: `\nkick:  ${FOUR}\nclap:  ${BACKBEAT}\nchat:  xx.x xx.x xx.x xx.x\nohat:  ${OFF}`,
  bass: 'bass:  ' + bars((n) => `. . ${n} .   . . ${n} .   . . ${n} .   . ${n} ${n} .`, ['f1', 'g1', 'a1', 'e1']),
  chords: 'chords: ' + bars(push, ['f3+a3+c4+e4', 'g3+b3+d4+e4', 'a3+c4+e4+g4', 'e3+g3+b3+d4']),
  pluck: `pluck: e5 . c5 .   a4 . c5 .   e5 . . g5   . . e5 .   d5 . b4 .   g4 . b4 .   d5 . . e5   . . d5 .   c5 . a4 .   e4 . a4 .   c5 . . e5   . . g5 .   b4 . g4 .   e4 . g4 .   b4 . . d5   . . b4 .`,
  pad: 'pad:   ' + bars(hold, ['f3+c4+e4', 'g3+d4+e4', 'a3+e4+g4', 'e3+b3+d4']),
};

const longExposure = () => buildSong({
  name: 'LONG EXPOSURE',
  bpm: 128,
  tracks: [
    ['KICK', 'kick', { amp: 0.95 }, { tune: 46, decay: 0.42, drive: 0.35, click: 0.45 }],
    ['CLAP', 'clap', { amp: 0.42, revSend: 0.3 }, { tone: 1200, decay: 0.3, spread: 0.011, snap: 0.5 }],
    ['C.HAT', 'hat', { amp: 0.2, pan: 0.15 }, { decay: 0.03, tone: 9500, metal: 0.4 }],
    ['O.HAT', 'hat', { amp: 0.24, pan: -0.1 }, { decay: 0.16, tone: 9000, metal: 0.55 }],
    ['BASS', 'bass', { amp: 0.62 }, { wave: 0.15, sub: 0.7, cutoff: 420, res: 0.2, envAmt: 0.4, fdecay: 0.12, drive: 0.25, release: 0.06 }],
    ['CHORDS', 'stab', { amp: 0.34, revSend: 0.35, dlySend: 0.3 }, { detune: 0.35, cutoff: 1400, res: 0.25, envAmt: 0.45, fdecay: 0.18, release: 0.14 },
      [{ dest: 'cutoff', wave: 1, rate: 256, depth: 0.35 }]],
    ['PLUCK', 'pluck', { amp: 0.3, pan: 0.1, revSend: 0.45, dlySend: 0.5 }, { index: 1.6, ratio: 2, decay: 0.35, cutoff: 7000 }],
    ['PAD', 'pad', { amp: 0.22, revSend: 0.65 }, { attack: 0.9, release: 2.2, cutoff: 1500, detune: 0.45, motion: 0.4 }],
  ],
  master: { volume: 0.76, duck: 0.85, duckRelease: 0.22, revSize: 0.82, dlyFb: 0.5 },
  parts: {
    INTRO: { len: 64, text: `\nkick:  ${FOUR}\nchat:  xx.x xx.x xx.x xx.x\n${LONG.chords}`, locks: { chords: { cutoff: 380 } } },
    GROOVE: { len: 64, text: `${LONG.drums}\n${LONG.bass}\n${LONG.chords}`, locks: { chords: { cutoff: 800 } } },
    RISE: { len: 64, text: `${LONG.drums}\n${LONG.bass}\n${LONG.chords}\n${LONG.pad}`, locks: { chords: { cutoff: 1500 } } },
    BREAK: { len: 64, text: `\n${LONG.chords}\n${LONG.pluck}\n${LONG.pad}`, locks: { chords: { cutoff: 600 }, pluck: { cutoff: 2500 } } },
    BUILD: {
      len: 32,
      text: `\nkick:  x... x... x... x...   x... x... x.x. ....\nclap:  .... x... .... x...   x.x. x.x. xxxx xxXX\nchat:  ${SIXTEEN}\nchords: ${rep("a3+c4+e4+g4 . a3+c4+e4+g4 a3+c4+e4+g4'", 8)}\npad:   ${hold('a3+e4+g4', 32)}`,
      locks: { chords: { cutoff: 2200 } },
    },
    DROP: { len: 64, text: `${LONG.drums}\n${LONG.bass}\n${LONG.chords}\n${LONG.pluck}\n${LONG.pad}`, locks: { chords: { cutoff: 4500 } } },
    FILL: { text: `\nkick:  x... x... x... ....\nclap:  .... x... x.xx x.xX\nchords: a3+c4+e4+g4 . . a3+c4+e4+g4   . . a3+c4+e4+g4 .   e4+g4+b4 _ _ _   . . . .` },
    OUTRO: { len: 64, text: `\nkick:  ${FOUR}\nohat:  ${OFF}\n${LONG.chords}\n${LONG.pad}`, locks: { chords: { cutoff: 500 } } },
  },
  fill: 'FILL',
  song: [['INTRO', 2], ['GROOVE', 2], ['RISE', 2], ['BREAK', 2], ['BUILD', 1], ['DROP', 4], ['GROOVE', 1], ['BREAK', 1], ['BUILD', 1], ['DROP', 2], ['OUTRO', 2]],
});

// ---------------------------------------------------------------- GRID FAULT
// Electro house, 128 BPM, E minor. A gritty, bit-crushed bass riff does the
// talking; chord stabs answer off the beat and a square hook comes in for the drop.

const GRID = {
  drums: `\nkick:  ${FOUR}\nclap:  ${BACKBEAT}\nhat:   ${OFF}\nperc:  ...x .... ..x. ...x`,
  bass: `bass:  e1 . e1 e2'   . e1 . g1   . e1 e1 .   a1 . b1 d2   e1 . e1 e2'   . e1 . g1   . e1 e1 .   d2 . b1 g1   e1 . e1 e2'   . e1 . g1   . e1 e1 .   a1 . b1 d2   c2 . c2 c3'   . c2 . d2   . d2 d2 .   d3 . b2 f#2`,
  stab: 'stab:  ' + bars((c) => `. . ${c} .   . ${c} . .   . . ${c} .   . ${c} . ${c}'`, ['e4+g4+b4', 'e4+g4+b4', 'e4+g4+c5', 'd4+f#4+a4']),
  hook: `hook:  b4 . . b4   . . g4 .   a4 . . .   e4 . g4 .   b4 . . b4   . . d5 .   b4 . . .   a4 . g4 .   b4 . . b4   . . g4 .   a4 . . .   e4 . g4 .   c5 . . c5   . . e5 .   d5 . . .   f#4 . a4 .`,
};

const gridFault = () => buildSong({
  name: 'GRID FAULT',
  bpm: 128,
  tracks: [
    ['KICK', 'kick', { amp: 0.98 }, { tune: 48, decay: 0.38, drive: 0.6, click: 0.6, sweep: 5 }],
    ['CLAP', 'clap', { amp: 0.46, revSend: 0.2 }, { tone: 1400, decay: 0.22, spread: 0.01, snap: 0.6 }],
    ['HAT', 'hat', { amp: 0.26, pan: 0.1 }, { decay: 0.12, tone: 8800, metal: 0.6 }],
    ['PERC', 'perc', { amp: 0.22, pan: -0.3, dlySend: 0.25 }, { freq: 520, decay: 0.08, bend: 1.3, noise: 0.3, ring: 0.5 }],
    ['BASS', 'bass', { amp: 0.58, fxCrush: 0.22, fxDist: 0.3 }, { wave: 0.9, sub: 0.45, cutoff: 900, res: 0.45, envAmt: 0.7, fdecay: 0.1, drive: 0.7, release: 0.04 },
      [{ dest: 'cutoff', wave: 2, rate: 64, depth: 0.3 }]],
    ['STAB', 'stab', { amp: 0.3, revSend: 0.25, dlySend: 0.2 }, { detune: 0.5, cutoff: 3800, res: 0.3, envAmt: 0.5, fdecay: 0.1, release: 0.07 }],
    ['HOOK', 'wave', { amp: 0.27, pan: 0.05, revSend: 0.2, dlySend: 0.35, fxCrush: 0.15 }, { pos: 0.85, scan: -0.4, rate: 0.12, detune: 0.15, cutoff: 5200, res: 0.3, attack: 0.002, release: 0.1 }],
    ['SWEEP', 'sweep', { amp: 0.26, revSend: 0.4 }, { lo: 300, hi: 11000, res: 0.4, dir: 1 }],
  ],
  master: { volume: 0.7, duck: 0.8, duckRelease: 0.16, revSize: 0.55, dlyFb: 0.4 },
  parts: {
    INTRO: { len: 64, text: `\nkick:  ${FOUR}\nhat:   ${OFF}\n${GRID.bass}`, locks: { bass: { cutoff: 260 } } },
    GROOVE: { len: 64, text: `${GRID.drums}\n${GRID.bass}`, locks: { bass: { cutoff: 600 } } },
    VERSE: { len: 64, text: `${GRID.drums}\n${GRID.bass}\n${GRID.stab}` },
    BREAK: { len: 64, text: `\nperc:  ...x .... ..x. ...x\n${GRID.bass}\n${GRID.stab}\n${GRID.hook}`, locks: { bass: { cutoff: 200, amp: 0.4 }, hook: { cutoff: 3200, amp: 0.4 }, stab: { cutoff: 2600, amp: 0.4 } } },
    BUILD: {
      len: 32,
      text: `\nkick:  x... x... x... x...   x.x. x.x. xxxx ....\nclap:  .... x... .... x...   x.x. x.x. xxxx xxXX\nbass:  ${rep('e1 e1 e1 e1', 4)}   ${rep('e2 e2 e2 e2', 3)}   e2! e2! e2! .\nsweep: ${SWEEP32}`,
      locks: { bass: { cutoff: 1600 } },
    },
    DROP: { len: 64, text: `${GRID.drums}\n${GRID.bass}\n${GRID.stab}\n${GRID.hook}` },
    FILL: { text: `\nkick:  x... x... x.x. ....\nclap:  .... x... ..x. xxXX\nbass:  e1 . e2 e1   . e2 . e1   g1 . a1 .   b1 d2 e2! .` },
    OUTRO: { len: 64, text: `\nkick:  ${FOUR}\nperc:  ...x .... ..x. ...x\n${GRID.bass}`, locks: { bass: { cutoff: 320 } } },
  },
  fill: 'FILL',
  song: [['INTRO', 1], ['GROOVE', 2], ['VERSE', 2], ['BREAK', 1], ['BUILD', 1], ['DROP', 4], ['GROOVE', 1], ['BUILD', 1], ['DROP', 2], ['OUTRO', 1]],
});

// ---------------------------------------------------------------- TIDAL LOCK
// Melodic progressive house, 126 BPM, D minor (Bb - C - Dm - Dm). A sixteenth
// arpeggio that never stops, a long held sub that the kick pushes down, and
// a slow, singing lead. Meant to be left running.

const TIDAL = {
  drums: `\nkick:  ${FOUR}\nclap:  ${BACKBEAT}\nhat:   ${OFF}\nshake: x.xx x.xx x.xx x.xx`,
  bass: 'bass:  ' + bars((n) => `${n} _ _ _   _ _ . ${n}   _ _ _ _   _ _ . .`, ['a#1', 'c2', 'd2', 'd2']),
  arp: 'arp:   ' + bars((a, b, c, d) => rep(`${a} ${b} ${c} ${d}   ${c} ${b} ${c} ${d}`, 2), [['a#3', 'd4', 'f4', 'a4'], ['c4', 'e4', 'g4', 'c5'], ['d4', 'f4', 'a4', 'c5'], ['a3', 'd4', 'f4', 'a4']]),
  lead: `lead:  f5 _ _ _   _ _ d5 _   _ _ f5 _   a5 _ _ _   g5 _ _ _   _ _ e5 _   _ _ c5 _   e5 _ _ _   f5 _ _ _   _ _ a5 _   _ _ _ _   g5 _ f5 _   d5 _ _ _   _ _ _ _   _ _ _ _   . . . .`,
  pad: 'pad:   ' + bars(hold, ['a#2+f3+d4', 'c3+g3+e4', 'd3+a3+f4', 'd3+a3+f4+c5']),
};

const tidalLock = () => buildSong({
  name: 'TIDAL LOCK',
  bpm: 126,
  tracks: [
    ['KICK', 'kick', { amp: 0.94 }, { tune: 45, decay: 0.45, drive: 0.3, click: 0.4 }],
    ['CLAP', 'clap', { amp: 0.4, revSend: 0.4 }, { tone: 1000, decay: 0.4, spread: 0.012, snap: 0.4 }],
    ['HAT', 'hat', { amp: 0.24, pan: -0.1 }, { decay: 0.18, tone: 9200, metal: 0.5 }],
    ['SHAKE', 'hat', { amp: 0.11, pan: 0.3 }, { decay: 0.025, tone: 11500, metal: 0.2 }],
    ['BASS', 'bass', { amp: 0.64 }, { wave: 0.1, sub: 0.8, cutoff: 320, res: 0.15, envAmt: 0.25, fdecay: 0.3, drive: 0.2, release: 0.12 }],
    ['ARP', 'pluck', { amp: 0.27, pan: -0.15, revSend: 0.35, dlySend: 0.45 }, { index: 2.2, ratio: 1, decay: 0.22, cutoff: 3200 },
      [{ dest: 'cutoff', wave: 0, rate: 256, depth: 0.55 }, { dest: 'pan', wave: 1, rate: 96, depth: 0.4 }]],
    ['LEAD', 'wave', { amp: 0.26, pan: 0.1, revSend: 0.55, dlySend: 0.45 }, { pos: 0.3, scan: 0.25, rate: 1.2, detune: 0.35, cutoff: 4200, res: 0.15, attack: 0.04, release: 0.6 }],
    ['PAD', 'pad', { amp: 0.26, revSend: 0.7 }, { attack: 1.2, release: 2.6, cutoff: 1300, detune: 0.5, motion: 0.5 }],
  ],
  master: { volume: 0.8, duck: 0.92, duckRelease: 0.26, revSize: 0.88, dlyFb: 0.55 },
  parts: {
    INTRO: { len: 64, text: `\nshake: x.xx x.xx x.xx x.xx\n${TIDAL.arp}\n${TIDAL.pad}`, locks: { arp: { cutoff: 900 } } },
    GROOVE: { len: 64, text: `${TIDAL.drums}\n${TIDAL.bass}\n${TIDAL.arp}` },
    VERSE: { len: 64, text: `${TIDAL.drums}\n${TIDAL.bass}\n${TIDAL.arp}\n${TIDAL.pad}` },
    BREAK: { len: 64, text: `\n${TIDAL.arp}\n${TIDAL.lead}\n${TIDAL.pad}`, locks: { arp: { cutoff: 1200 } } },
    BUILD: {
      len: 32,
      text: `\nkick:  x... x... x... x...   x... x... x... ....\nclap:  .... x... .... x...   .... x... x.x. xxxx\nshake: ${SIXTEEN}\narp:   ${rep('d4 f4 a4 c5', 8)}\npad:   ${hold('d3+a3+f4+c5', 32)}`,
    },
    DROP: { len: 64, text: `${TIDAL.drums}\n${TIDAL.bass}\n${TIDAL.arp}\n${TIDAL.lead}\n${TIDAL.pad}`, locks: { arp: { cutoff: 6500 } } },
    FILL: { text: `\nkick:  x... x... x... ....\nclap:  .... x... ..x. x.xx\narp:   d5 c5 a4 f4   d5 c5 a4 f4   a4 f4 d4 a3   d4 . . .` },
    OUTRO: { len: 64, text: `\nkick:  ${FOUR}\nshake: x.xx x.xx x.xx x.xx\n${TIDAL.arp}\n${TIDAL.pad}`, locks: { arp: { cutoff: 1000 } } },
  },
  fill: 'FILL',
  song: [['INTRO', 2], ['GROOVE', 2], ['VERSE', 2], ['BREAK', 2], ['BUILD', 1], ['DROP', 4], ['VERSE', 1], ['BREAK', 1], ['BUILD', 1], ['DROP', 2], ['OUTRO', 2]],
});

// ---------------------------------------------------------------- MASQUERADE
// High-tech minimal, 126 BPM, A minor. A rolling one-note bass under a hard
// kick, and a cheeky sliding lead (the ACID machine, played high) that asks a
// question for three bars and answers it in the fourth.

const MASQ = {
  drums: `\nkick:  ${FOUR}\nclap:  ${BACKBEAT}\nchat:  x.xx x.xx x.xx x.xx\nohat:  ${OFF}`,
  bass: 'bass:  ' + [rolling('a1'), rolling('a1'), rolling('a1'), '. a1 a1 a1   . a1 a1 a1   . g1 g1 g1   . g1 g1 e1'].join('   '),
  joker: `joker: a3 _ c4 .   e4 . a3 _   g3 . . a3!   . . c4 .   a3 _ c4 .   e4 . g4 _   e4 . . d4!   . . c4 .   a3 _ c4 .   e4 . a3 _   g3 . . a3!   . . c4 .   a3 _ c4 .   e4 . a4 _   g4 _ e4 .   d4 c4! b3 .`,
  blip: `blip:  . . . e5   . . . .   . . e5 .   . . . c5   . . . e5   . . . .   . . g5 .   . e5 . .`,
  pad: 'pad:   ' + bars(hold, ['a2+e3+c4', 'f2+c3+a3', 'c3+g3+e4', 'g2+d3+b3']),
};

const masquerade = () => buildSong({
  name: 'MASQUERADE',
  bpm: 126,
  tracks: [
    ['KICK', 'kick', { amp: 0.98 }, { tune: 50, decay: 0.3, drive: 0.5, click: 0.65, sweep: 4.5 }],
    ['CLAP', 'clap', { amp: 0.44, revSend: 0.25 }, { tone: 1500, decay: 0.2, spread: 0.01, snap: 0.6 }],
    ['C.HAT', 'hat', { amp: 0.18, pan: 0.2 }, { decay: 0.025, tone: 10500, metal: 0.3 }],
    ['O.HAT', 'hat', { amp: 0.25, pan: -0.1 }, { decay: 0.14, tone: 9000, metal: 0.6 }],
    ['BASS', 'bass', { amp: 0.6 }, { wave: 0.35, sub: 0.6, cutoff: 480, res: 0.3, envAmt: 0.5, fdecay: 0.09, drive: 0.4, release: 0.03 },
      [{ dest: 'cutoff', wave: 1, rate: 128, depth: 0.25 }]],
    ['JOKER', 'acid', { amp: 0.36, pan: -0.05, revSend: 0.3, dlySend: 0.4 }, { wave: 1, cutoff: 1100, res: 0.55, envAmt: 0.6, fdecay: 0.22, accent: 0.7, slide: 0.09, drive: 0.35 },
      [{ dest: 'cutoff', wave: 0, rate: 128, depth: 0.4 }]],
    ['BLIP', 'fm', { amp: 0.2, pan: 0.35, revSend: 0.4, dlySend: 0.5 }, { ratio: 3, index: 2.5, idecay: 0.06, feedback: 0.1, sub: 0, drive: 0.1, release: 0.05 }],
    ['PAD', 'pad', { amp: 0.22, revSend: 0.6 }, { attack: 0.8, release: 2, cutoff: 1400, detune: 0.4, motion: 0.4 }],
  ],
  master: { volume: 0.74, duck: 0.8, duckRelease: 0.15, revSize: 0.6, dlyFb: 0.45 },
  parts: {
    INTRO: { len: 64, text: `\nkick:  ${FOUR}\nchat:  x.xx x.xx x.xx x.xx\n${MASQ.bass}`, locks: { bass: { cutoff: 240 } } },
    GROOVE: { len: 64, text: `${MASQ.drums}\n${MASQ.bass}\n${MASQ.blip}` },
    TEASE: { len: 64, text: `${MASQ.drums}\n${MASQ.bass}\n${MASQ.joker}\n${MASQ.blip}`, locks: { joker: { cutoff: 420 } } },
    BREAK: { len: 64, text: `\n${MASQ.joker}\n${MASQ.pad}`, locks: { joker: { cutoff: 800 } } },
    BUILD: {
      len: 32,
      text: `\nkick:  x... x... x... x...   x... x... x... ....\nclap:  .... x... .... x...   x.x. x.x. xxxx xxXX\nchat:  ${SIXTEEN}\njoker: ${rep('a3 . a3 c4', 4)}   ${rep('a3 c4 e4 a4', 3)}   a4! a4! a4! .\npad:   ${hold('a2+e3+c4', 32)}`,
    },
    DROP: { len: 64, text: `${MASQ.drums}\n${MASQ.bass}\n${MASQ.joker}\n${MASQ.blip}\n${MASQ.pad}`, locks: { joker: { cutoff: 1800 } } },
    FILL: { text: `\nkick:  x... x... x... ....\nclap:  .... x... ..x. xxXX\njoker: a3 _ c4 _   e4 _ a4 .   g4 e4 d4 c4   a3! . . .` },
    OUTRO: { len: 64, text: `\nkick:  ${FOUR}\nohat:  ${OFF}\n${MASQ.bass}\n${MASQ.blip}`, locks: { bass: { cutoff: 300 } } },
  },
  fill: 'FILL',
  song: [['INTRO', 2], ['GROOVE', 2], ['TEASE', 2], ['BREAK', 1], ['BUILD', 1], ['DROP', 4], ['GROOVE', 1], ['BREAK', 1], ['BUILD', 1], ['DROP', 2], ['OUTRO', 1]],
});

// ---------------------------------------------------------------- VIOLET HOUR
// High-tech minimal, the dreamy side, 125 BPM, D minor (Dm - Bb - F - C). A
// bouncing octave bass, a bell melody with long echoes and a wordless voice
// that sings over the break.

const VIOLET = {
  drums: `\nkick:  ${FOUR}\nclap:  ${BACKBEAT}\nohat:  ${OFF}`,
  bass: 'bass:  ' + bars((n, o) => `. . ${n} .   . . ${n} ${o}'   . . ${n} .   . ${n} ${o} .`, [['d1', 'd2'], ['a#0', 'a#1'], ['f1', 'f2'], ['c1', 'c2']]),
  bell: `bell:  a4 . . d5   . . f5 .   . e5 . .   d5 . . .   f4 . . a#4   . . d5 .   . c5 . .   a#4 . . .   a4 . . c5   . . f5 .   . g5 . .   f5 . . .   g4 . . c5   . . e5 .   . g5 . e5   . c5 . .`,
  seq: 'seq:   ' + bars((a, b) => rep(`${a} . ${b} ${a}   . ${b} ${a} .`, 2), [['d3', 'a3'], ['d3', 'a#3'], ['c3', 'a3'], ['c3', 'g3']]),
  voice: `voice: a4 _ _ _   _ _ _ _   f4 _ _ _   _ _ _ _   a#4 _ _ _   _ _ _ _   d5 _ _ _   _ _ _ _   c5 _ _ _   _ _ _ _   a4 _ _ _   _ _ _ _   g4 _ _ _   _ _ _ _   _ _ _ _   . . . .`,
  pad: 'pad:   ' + bars(hold, ['d3+a3+f4', 'a#2+f3+d4', 'f3+c4+a4', 'c3+g3+e4']),
};

const violetHour = () => buildSong({
  name: 'VIOLET HOUR',
  bpm: 125,
  tracks: [
    ['KICK', 'kick', { amp: 0.96 }, { tune: 48, decay: 0.34, drive: 0.4, click: 0.55 }],
    ['CLAP', 'clap', { amp: 0.4, revSend: 0.35 }, { tone: 1250, decay: 0.26, spread: 0.011, snap: 0.5 }],
    ['O.HAT', 'hat', { amp: 0.23, pan: -0.15 }, { decay: 0.15, tone: 9200, metal: 0.55 }],
    ['BASS', 'bass', { amp: 0.6 }, { wave: 0.3, sub: 0.65, cutoff: 520, res: 0.3, envAmt: 0.5, fdecay: 0.1, drive: 0.3, release: 0.04 }],
    ['SEQ', 'stab', { amp: 0.22, pan: -0.2, revSend: 0.25, dlySend: 0.35 }, { detune: 0.2, cutoff: 1500, res: 0.35, envAmt: 0.5, fdecay: 0.08, release: 0.06 },
      [{ dest: 'cutoff', wave: 0, rate: 256, depth: 0.5 }]],
    ['BELL', 'fm', { amp: 0.26, pan: 0.15, revSend: 0.5, dlySend: 0.6 }, { ratio: 3.5, index: 2.2, idecay: 0.25, feedback: 0.05, sub: 0, drive: 0.05, release: 0.5 }],
    ['VOICE', 'vox', { amp: 0.28, revSend: 0.65, dlySend: 0.3 }, { vowel: 0.75, talk: -0.2, rate: 0.9, buzz: 0.2, detune: 0.55, bright: 0.35, attack: 0.35, release: 1.2 },
      [{ dest: 'vowel', wave: 0, rate: 64, depth: 0.25 }]],
    ['PAD', 'pad', { amp: 0.22, revSend: 0.7 }, { attack: 1, release: 2.4, cutoff: 1400, detune: 0.45, motion: 0.5 }],
  ],
  master: { volume: 0.78, duck: 0.85, duckRelease: 0.2, revSize: 0.86, dlyFb: 0.58 },
  parts: {
    INTRO: { len: 64, text: `\nkick:  ${FOUR}\n${VIOLET.seq}`, locks: { seq: { cutoff: 500 } } },
    GROOVE: { len: 64, text: `${VIOLET.drums}\n${VIOLET.bass}\n${VIOLET.seq}` },
    VERSE: { len: 64, text: `${VIOLET.drums}\n${VIOLET.bass}\n${VIOLET.seq}\n${VIOLET.bell}` },
    BREAK: { len: 64, text: `\n${VIOLET.bell}\n${VIOLET.voice}\n${VIOLET.pad}` },
    BUILD: {
      len: 32,
      text: `\nkick:  x... x... x... x...   x... x... x... ....\nclap:  .... x... .... x...   x.x. x.x. xxxx xxXX\nseq:   ${rep('d3 a3 d4 a3', 8)}\nvoice: ${hold('d5', 32)}\npad:   ${hold('d3+a3+f4', 32)}`,
      locks: { seq: { cutoff: 3000 } },
    },
    DROP: { len: 64, text: `${VIOLET.drums}\n${VIOLET.bass}\n${VIOLET.seq}\n${VIOLET.bell}\n${VIOLET.voice}\n${VIOLET.pad}`, locks: { seq: { cutoff: 2600 } } },
    FILL: { text: `\nkick:  x... x... x... ....\nclap:  .... x... ..x. x.xx\nbell:  d5 . f5 .   a5 . f5 .   d5 . a4 .   d5 . . .` },
    OUTRO: { len: 64, text: `\nkick:  ${FOUR}\nohat:  ${OFF}\n${VIOLET.seq}\n${VIOLET.pad}`, locks: { seq: { cutoff: 600 } } },
  },
  fill: 'FILL',
  song: [['INTRO', 2], ['GROOVE', 2], ['VERSE', 2], ['BREAK', 2], ['BUILD', 1], ['DROP', 4], ['VERSE', 1], ['BREAK', 1], ['BUILD', 1], ['DROP', 2], ['OUTRO', 2]],
});

// ---------------------------------------------------------------- TRICKSTER
// High-tech minimal, the hard side, 128 BPM, G minor. The ACID machine is the
// bass here: rolling, accented and sliding. A short stab hook, toms that
// answer it and a whistle over the top.

const TRICK = {
  drums: `\nkick:  ${FOUR}\nclap:  ${BACKBEAT}\nhat:   ${OFF}\ntom:   .... ...x .... .x.x`,
  acid: `acid:  g1 g1 g2! g1   . g1 a#1 _   g1 g1 g2 g1!   . f1 _ g1   g1 g1 g2! g1   . g1 a#1 _   c2 c2 c3! a#1   _ g1 f1! .   g1 g1 g2! g1   . g1 a#1 _   g1 g1 g2 g1!   . f1 _ g1   d#1 d#1 d#2! d#1   . d#1 f1 _   f1 f1 f2! d2   _ a#1 g1! .`,
  hook: `hook:  . . g4+a#4 .   . . . g4+a#4   . . . .   g4+a#4 . f4+a4 .   . . g4+a#4 .   . . . g4+a#4   . . . .   a#4+d5 . c5+d#5 .   . . g4+a#4 .   . . . g4+a#4   . . . .   g4+a#4 . f4+a4 .   . . d#4+g4 .   . . . d#4+g4   . . . .   f4+a4 . . .`,
  whistle: `whistle: d5 _ _ _   . . g5 _   _ . f5 _   d5 _ . .   d5 _ _ _   . . a#5 _   _ . a5 _   g5 _ . .   d5 _ _ _   . . g5 _   _ . f5 _   d5 _ . .   d#5 _ _ _   . . g5 _   f5 _ _ _   . . . .`,
  pad: 'pad:   ' + bars(hold, ['g2+d3+a#3', 'g2+d3+a#3', 'g2+d3+a#3', 'd#2+a#2+g3']),
};

const trickster = () => buildSong({
  name: 'TRICKSTER',
  bpm: 128,
  tracks: [
    ['KICK', 'kick', { amp: 1 }, { tune: 52, decay: 0.28, drive: 0.6, click: 0.7, sweep: 5 }],
    ['CLAP', 'clap', { amp: 0.44, revSend: 0.2 }, { tone: 1600, decay: 0.18, spread: 0.01, snap: 0.65 }],
    ['HAT', 'hat', { amp: 0.26, pan: 0.1 }, { decay: 0.13, tone: 9000, metal: 0.65 }],
    ['TOM', 'tom', { amp: 0.3, pan: -0.25, revSend: 0.2 }, { tune: 130, decay: 0.2, bend: 1.8, skin: 0.3, drive: 0.3 }],
    ['ACID', 'acid', { amp: 0.5 }, { wave: 0, cutoff: 380, res: 0.78, envAmt: 0.7, fdecay: 0.16, accent: 0.7, slide: 0.06, drive: 0.5 },
      [{ dest: 'cutoff', wave: 1, rate: 256, depth: 0.45 }]],
    ['HOOK', 'stab', { amp: 0.28, pan: 0.1, revSend: 0.3, dlySend: 0.4 }, { detune: 0.3, cutoff: 4200, res: 0.3, envAmt: 0.5, fdecay: 0.08, release: 0.05 }],
    ['WHISTLE', 'fm', { amp: 0.2, pan: -0.1, revSend: 0.5, dlySend: 0.45 }, { ratio: 1, index: 0.6, idecay: 0.3, feedback: 0, sub: 0, drive: 0, release: 0.25 }],
    ['PAD', 'pad', { amp: 0.2, revSend: 0.6 }, { attack: 0.8, release: 2, cutoff: 1200, detune: 0.5, motion: 0.5 }],
  ],
  master: { volume: 0.8, duck: 0.75, duckRelease: 0.14, revSize: 0.6, dlyFb: 0.45 },
  parts: {
    INTRO: { len: 64, text: `\nkick:  ${FOUR}\nhat:   ${OFF}\n${TRICK.acid}`, locks: { acid: { cutoff: 160 } } },
    GROOVE: { len: 64, text: `${TRICK.drums}\n${TRICK.acid}` },
    VERSE: { len: 64, text: `${TRICK.drums}\n${TRICK.acid}\n${TRICK.hook}` },
    BREAK: { len: 64, text: `\ntom:   .... ...x .... .x.x\n${TRICK.acid}\n${TRICK.whistle}\n${TRICK.pad}`, locks: { acid: { cutoff: 140, amp: 0.36 } } },
    BUILD: {
      len: 32,
      text: `\nkick:  x... x... x... x...   x.x. x.x. xxxx ....\nclap:  .... x... .... x...   x.x. x.x. xxxx xxXX\ntom:   .... .... ..x. ..x.   ..x. x.x. x.xx xxxx\nacid:  ${rep('g1 g1 g2 g1', 4)}   ${rep('g1 g2 g1 g2', 3)}   g2! g2! g2! .\npad:   ${hold('g2+d3+a#3', 32)}`,
      locks: { acid: { cutoff: 900 } },
    },
    DROP: { len: 64, text: `${TRICK.drums}\n${TRICK.acid}\n${TRICK.hook}\n${TRICK.whistle}`, locks: { acid: { cutoff: 700 } } },
    FILL: { text: `\nkick:  x... x... x... ....\nclap:  .... x... ..x. ....\ntom:   ..x. ..x. x.x. xxxx\nacid:  g1 g2! g1 g2   g1 a#1 _ g1   f1 _ g1 g2!   g1 . . .` },
    OUTRO: { len: 64, text: `\nkick:  ${FOUR}\ntom:   .... ...x .... .x.x\n${TRICK.acid}`, locks: { acid: { cutoff: 200 } } },
  },
  fill: 'FILL',
  song: [['INTRO', 2], ['GROOVE', 2], ['VERSE', 2], ['BREAK', 1], ['BUILD', 1], ['DROP', 4], ['GROOVE', 1], ['BREAK', 1], ['BUILD', 1], ['DROP', 2], ['OUTRO', 1]],
});

export const PROG_SONGS = [
  { id: 'long-exposure', name: 'LONG EXPOSURE', style: 'PROGRESSIVE HOUSE · 128', build: longExposure },
  { id: 'grid-fault', name: 'GRID FAULT', style: 'ELECTRO HOUSE · 128', build: gridFault },
  { id: 'tidal-lock', name: 'TIDAL LOCK', style: 'MELODIC PROGRESSIVE · 126', build: tidalLock },
  { id: 'masquerade', name: 'MASQUERADE', style: 'HIGH-TECH MINIMAL · 126', build: masquerade },
  { id: 'violet-hour', name: 'VIOLET HOUR', style: 'HIGH-TECH MINIMAL · 125', build: violetHour },
  { id: 'trickster', name: 'TRICKSTER', style: 'HIGH-TECH MINIMAL · 128', build: trickster },
];
