// Three songs for a beach club as the sun goes down, St Barths style: house
// and techno with a tan. Organic house with a marimba hook and congas, Afro
// house with toms, a chant and a big horn lead, and a melodic sunset tech
// groove with a rolling bass and an arp. Hand percussion and swing keep them
// loose; the hooks are short, catchy and repeat so they stick. All original,
// all synthesized; same shape as the other song files.

import { bars, buildSong, hold } from './song-build.js';

const FOUR = 'x... x... x... x...';
const BACKBEAT = '.... x... .... x...';
const OFF = '..x. ..x. ..x. ..x.';
const rep = (s, n) => Array(n).fill(s).join('   ');

// ---------------------------------------------------------------- SALT LINEN
// Organic house, 121 BPM with swing, A minor (Am7 - Am(add9) - Fmaj7 - G6).
// A bouncing marimba hook that jumps up to the top note, chopped vocal calls,
// offbeat chord stabs and a bass that rolls between the kicks.

const SALT_CHORDS = ['a3+c4+e4+g4', 'a3+c4+e4+b4', 'f3+a3+c4+e4', 'g3+b3+d4+e4'];

const SALT = {
  drums: `\nkick:  ${FOUR}\nshaker: oxXx oxXx oxXx oxXX\nconga: ..x. .x.x ..x. x...   ..x. .x.x x.x. .x..\nclave: x..x ..x. ..x. x...`,
  bass: 'bass:  ' + bars((n, o) => `. ${n} ${o}' ${n}   . ${n} ${n} ${o}   . ${n} ${o}' ${n}   . ${n} . ${o}`, [['a1', 'a2'], ['a1', 'a2'], ['f1', 'f2'], ['g1', 'g2']]),
  marimba: `marimba: e5 . a5 .   e5 a5 . c6!   . b5 . a5   . g5 e5 .   e5 . a5 .   e5 a5 . c6!   . d6 . c6   b5 . a5 .   f5 . a5 .   f5 a5 . c6!   . b5 . a5   . g5 f5 .   g5 . b5 .   d6! . b5 g5   . a5 . b5   d6 . e6! .`,
  voice: 'voice: ' + rep(". . a4 .   . . a4 c5!   . . . .   e5' . d5 .   . . a4 .   . . a4 c5!   . . . .   g5 . e5 .", 2),
  chords: 'chords: ' + bars((c) => `. . ${c} .   . . ${c} .   . ${c} . .   ${c} . ${c}' .`, SALT_CHORDS),
  held: 'chords: ' + bars(hold, SALT_CHORDS),
};

const saltLinen = () => buildSong({
  name: 'SALT LINEN',
  bpm: 121,
  swing: 0.12,
  tracks: [
    ['KICK', 'kick', { amp: 0.92 }, { tune: 45, decay: 0.45, drive: 0.2, click: 0.35, sweep: 3.5 }],
    ['SHAKER', 'hat', { amp: 0.2, pan: 0.25 }, { decay: 0.045, tone: 6500, metal: 0.05 }],
    ['CONGA', 'tom', { amp: 0.38, pan: -0.3, revSend: 0.2 }, { tune: 205, decay: 0.18, bend: 1.2, skin: 0.55, drive: 0.05 }],
    ['CLAVE', 'perc', { amp: 0.28, pan: 0.35, revSend: 0.3, dlySend: 0.2 }, { freq: 1650, decay: 0.05, bend: 1, noise: 0.05, ring: 0.6 }],
    ['BASS', 'bass', { amp: 0.64 }, { wave: 0.4, sub: 0.7, cutoff: 520, res: 0.3, envAmt: 0.55, fdecay: 0.09, drive: 0.3, release: 0.05 }],
    ['MARIMBA', 'fm', { amp: 0.38, pan: 0.1, revSend: 0.3, dlySend: 0.35 }, { ratio: 4, index: 3, idecay: 0.05, feedback: 0.05, sub: 0.15, drive: 0.1, release: 0.3 }],
    ['VOICE', 'vox', { amp: 0.32, pan: -0.15, revSend: 0.45, dlySend: 0.45 }, { vowel: 0.05, talk: 0.6, rate: 0.1, buzz: 0.35, detune: 0.3, bright: 0.65, attack: 0.005, release: 0.2 }],
    ['CHORDS', 'stab', { amp: 0.3, revSend: 0.35, dlySend: 0.25 }, { detune: 0.3, cutoff: 2400, res: 0.25, envAmt: 0.45, fdecay: 0.12, release: 0.14 },
      [{ dest: 'cutoff', wave: 0, rate: 256, depth: 0.35 }]],
  ],
  master: { volume: 0.8, duck: 0.7, duckRelease: 0.2, revSize: 0.8, dlyFb: 0.45 },
  parts: {
    INTRO: { len: 64, text: `\nkick:  ${FOUR}\nshaker: oxXx oxXx oxXx oxXX\n${SALT.chords}`, locks: { chords: { cutoff: 700 } } },
    GROOVE: { len: 64, text: `${SALT.drums}\n${SALT.bass}\n${SALT.chords}`, locks: { chords: { cutoff: 1300 } } },
    VERSE: { len: 64, text: `${SALT.drums}\n${SALT.bass}\n${SALT.marimba}\n${SALT.voice}` },
    BREAK: { len: 64, text: `\nconga: ..x. .x.x ..x. x...   ..x. .x.x x.x. .x..\n${SALT.marimba}\n${SALT.held}`, locks: { chords: { attack: 0.3, release: 1.2, cutoff: 1500 } } },
    BUILD: {
      len: 32,
      text: `\nkick:  x... x... x... x...   x... x... x.x. ....\nshaker: ${rep('xxxx', 8)}\nconga: ..x. .x.x ..x. x.x.   .xx. x.xx xxxx xxXX\nmarimba: ${rep('e5 a5 c6 a5', 4)}   ${rep('e5 a5 c6 e6', 3)}   e6! e6! e6! .\nchords: ${rep('a3+c4+e4+g4 . a3+c4+e4+g4 .', 8)}`,
      locks: { chords: { cutoff: 3500 } },
    },
    DROP: { len: 64, text: `${SALT.drums}\n${SALT.bass}\n${SALT.marimba}\n${SALT.voice}\n${SALT.chords}`, locks: { chords: { cutoff: 3200 } } },
    FILL: { text: `\nkick:  x... x... x... ....\nconga: ..x. x.x. xx.x xxXX\nmarimba: e5 a5 c6 .   e5 a5 d6 .   e5 a5 e6! .   d6 c6 b5 g5` },
    OUTRO: { len: 64, text: `\nkick:  ${FOUR}\nshaker: oxXx oxXx oxXx oxXX\nclave: x..x ..x. ..x. x...\n${SALT.marimba}`, locks: { marimba: { amp: 0.24 } } },
  },
  fill: 'FILL',
  song: [['INTRO', 2], ['GROOVE', 2], ['VERSE', 2], ['BREAK', 2], ['BUILD', 1], ['DROP', 4], ['VERSE', 1], ['BREAK', 1], ['BUILD', 1], ['DROP', 2], ['OUTRO', 2]],
});

// ---------------------------------------------------------------- SUNDOWNER
// Afro house, 124 BPM with swing, F minor (Fm - Db - Eb - Cm). Rolling low
// toms against the kick, a kalimba riff that spins in place, a chant that
// calls on the 2 and a big brassy horn lead that owns the drop.

const SUN = {
  drums: `\nkick:  ${FOUR}\nclap:  ${BACKBEAT}\nshaker: oxxo oxxo oxxo oxxX\ntoms:  x..x ..x. ..x. .x..   x..x ..x. x.x. .xx.`,
  bass: 'bass:  ' + bars((n, o) => `${n} . . ${o}'   . ${n} . ${n}   . . ${n} ${o}'   . ${n} . ${o}`, [['f1', 'f2'], ['c#1', 'c#2'], ['d#1', 'd#2'], ['c1', 'c2']]),
  kalimba: `kalimba: c6 . g#5 f5   . c6 . g#5   f5 . c6 .   d#6 . c6 .   c6 . g#5 f5   . c6 . g#5   f5 . c6 .   d#6 . c#6 .   a#5 . g5 d#5   . a#5 . g5   d#5 . a#5 .   c6 . a#5 .   c6 . g5 d#5   . c6 . g5   d#5 . g5 .   a#5 . c6 .`,
  chant: 'chant: ' + rep('. . . .   c5! . . .   . . c5 .   g#4 . a#4 .', 3) + '   . . . .   d#5! . . .   . . c5 .   a#4 . g#4 .',
  horn: `horn:  f5 _ . f5   . g#5 _ .   c6 _ _ .   a#5 . g#5 .   f5 _ . f5   . g#5 _ .   c#6 _ _ .   c6 . g#5 .   g5 _ . g5   . a#5 _ .   d#6 _ _ .   c6 . a#5 .   c6 _ _ _   a#5 _ g5 _   _ _ . .   . . . .`,
};

const sundowner = () => buildSong({
  name: 'SUNDOWNER',
  bpm: 124,
  swing: 0.1,
  tracks: [
    ['KICK', 'kick', { amp: 0.95 }, { tune: 47, decay: 0.42, drive: 0.3, click: 0.4, sweep: 3.5 }],
    ['CLAP', 'clap', { amp: 0.36, revSend: 0.4 }, { tone: 1150, decay: 0.3, spread: 0.012, snap: 0.45 }],
    ['SHAKER', 'hat', { amp: 0.22, pan: -0.25 }, { decay: 0.05, tone: 7000, metal: 0.08 }],
    ['TOMS', 'tom', { amp: 0.42, pan: 0.25, revSend: 0.25 }, { tune: 92, decay: 0.32, bend: 1.5, skin: 0.35, drive: 0.15 }],
    ['BASS', 'fm', { amp: 0.62 }, { ratio: 1, index: 2.4, idecay: 0.12, feedback: 0.15, sub: 0.7, drive: 0.3, release: 0.08 }],
    ['KALIMBA', 'fm', { amp: 0.32, pan: -0.15, revSend: 0.35, dlySend: 0.4 }, { ratio: 7, index: 2, idecay: 0.04, feedback: 0, sub: 0.2, drive: 0.05, release: 0.35 }],
    ['CHANT', 'vox', { amp: 0.34, pan: 0.15, revSend: 0.5, dlySend: 0.5 }, { vowel: 0.35, talk: 0.5, rate: 0.12, buzz: 0.5, detune: 0.35, bright: 0.6, attack: 0.005, release: 0.3 }],
    ['HORN', 'wave', { amp: 0.3, revSend: 0.4, dlySend: 0.3 }, { pos: 0.45, scan: 0.15, rate: 0.4, detune: 0.45, cutoff: 2600, res: 0.2, attack: 0.03, release: 0.2 },
      [{ dest: 'cutoff', wave: 0, rate: 128, depth: 0.3 }]],
  ],
  master: { volume: 0.8, duck: 0.75, duckRelease: 0.2, revSize: 0.78, dlyFb: 0.5 },
  parts: {
    INTRO: { len: 64, text: `\nkick:  ${FOUR}\nshaker: oxxo oxxo oxxo oxxX\ntoms:  x..x ..x. ..x. .x..   x..x ..x. x.x. .xx.\n${SUN.kalimba}`, locks: { kalimba: { amp: 0.2 } } },
    GROOVE: { len: 64, text: `${SUN.drums}\n${SUN.bass}\n${SUN.chant}` },
    VERSE: { len: 64, text: `${SUN.drums}\n${SUN.bass}\n${SUN.kalimba}\n${SUN.chant}` },
    BREAK: { len: 64, text: `\nshaker: oxxo oxxo oxxo oxxX\n${SUN.kalimba}\n${SUN.horn}`, locks: { horn: { cutoff: 1200, attack: 0.15, release: 0.6 } } },
    BUILD: {
      len: 32,
      text: `\nkick:  x... x... x... x...   x... x... x.x. ....\nclap:  .... x... .... x...   x.x. x.x. xxxx xxXX\ntoms:  x..x ..x. x..x ..x.   x.x. x.x. xxxx xxXX\nkalimba: ${rep('c6 g#5 f5 g#5', 4)}   ${rep('c6 g#5 c6 d#6', 3)}   f6! f6! f6! .\nhorn:  ${hold('c6', 28)} . . . .`,
      locks: { horn: { cutoff: 3500 } },
    },
    DROP: { len: 64, text: `${SUN.drums}\n${SUN.bass}\n${SUN.kalimba}\n${SUN.chant}\n${SUN.horn}` },
    FILL: { text: `\nkick:  x... x... x... ....\ntoms:  x.x. .xx. x.xx xxXX\nchant: . . . .   c5! . . .   d#5 . c5 .   f5! . . .` },
    OUTRO: { len: 64, text: `\nkick:  ${FOUR}\nshaker: oxxo oxxo oxxo oxxX\ntoms:  x..x ..x. ..x. .x..   x..x ..x. x.x. .xx.\n${SUN.kalimba}`, locks: { kalimba: { amp: 0.2 } } },
  },
  fill: 'FILL',
  song: [['INTRO', 2], ['GROOVE', 2], ['VERSE', 2], ['BREAK', 2], ['BUILD', 1], ['DROP', 4], ['GROOVE', 1], ['BREAK', 1], ['BUILD', 1], ['DROP', 2], ['OUTRO', 2]],
});

// ---------------------------------------------------------------- PALM SHADOW
// Melodic sunset techno, 124 BPM, D minor (Dm - Bb - C - Am). A rolling
// sixteenth bass, a plucked arp, dub chords into a long echo and a lead hook
// that climbs a little higher every bar until it tops out on the fourth.

const PALM = {
  drums: `\nkick:  ${FOUR}\nclap:  ${BACKBEAT}\nhat:   ${OFF}\nbongo: ...x .x.. ..x. .x.x`,
  bass: 'bass:  ' + bars((n, o) => `. ${n} ${o} ${n}   . ${n} ${n} ${o}'   . ${n} ${o} ${n}   . ${o}' ${n} ${n}`, [['d1', 'd2'], ['a#0', 'a#1'], ['c1', 'c2'], ['a0', 'a1']]),
  dub: 'dub:   ' + bars((c) => `. . . .   . . ${c} .   . . . .   . . . ${c}'`, ['d4+f4+a4', 'd4+f4+a#4', 'c4+e4+g4', 'c4+e4+a4']),
  lead: `lead:  d5 . f5 a5   . a5 . g5   . f5 . d5   . . f5 .   d5 . f5 a5   . a5 . c6!   . a#5 . a5   . . f5 .   e5 . g5 c6   . c6 . a#5   . a5 . g5   . . e5 .   e5 . a5 c6   . e6! . d6   . c6 . a5   . e5 . .`,
  arp: 'arp:   ' + bars((a, b, c) => rep(`${a} ${b} ${c} ${b}`, 4), [['d4', 'f4', 'a4'], ['d4', 'f4', 'a#4'], ['e4', 'g4', 'c5'], ['e4', 'a4', 'c5']]),
};

const palmShadow = () => buildSong({
  name: 'PALM SHADOW',
  bpm: 124,
  swing: 0.06,
  tracks: [
    ['KICK', 'kick', { amp: 0.98 }, { tune: 46, decay: 0.38, drive: 0.4, click: 0.5, sweep: 4 }],
    ['CLAP', 'clap', { amp: 0.4, revSend: 0.35 }, { tone: 1300, decay: 0.28, spread: 0.011, snap: 0.5 }],
    ['HAT', 'hat', { amp: 0.22, pan: 0.15 }, { decay: 0.12, tone: 9500, metal: 0.45 }],
    ['BONGO', 'perc', { amp: 0.3, pan: -0.3, revSend: 0.25, dlySend: 0.25 }, { freq: 420, decay: 0.09, bend: 1.4, noise: 0.15, ring: 0.2 }],
    ['BASS', 'bass', { amp: 0.62 }, { wave: 0.5, sub: 0.55, cutoff: 560, res: 0.4, envAmt: 0.55, fdecay: 0.08, drive: 0.35, release: 0.03 },
      [{ dest: 'cutoff', wave: 0, rate: 128, depth: 0.3 }]],
    ['DUB', 'stab', { amp: 0.28, pan: 0.2, revSend: 0.4, dlySend: 0.7 }, { detune: 0.15, cutoff: 1500, res: 0.35, envAmt: 0.4, fdecay: 0.1, release: 0.12 },
      [{ dest: 'cutoff', wave: 0, rate: 256, depth: 0.4 }]],
    ['LEAD', 'wave', { amp: 0.3, pan: -0.1, revSend: 0.4, dlySend: 0.45 }, { pos: 0.35, scan: 0.2, rate: 0.3, detune: 0.3, cutoff: 3600, res: 0.25, attack: 0.005, release: 0.2 }],
    ['ARP', 'pluck', { amp: 0.24, pan: 0.25, revSend: 0.35, dlySend: 0.4 }, { index: 2.2, ratio: 2, decay: 0.18, cutoff: 5000 },
      [{ dest: 'cutoff', wave: 1, rate: 256, depth: 0.4 }]],
  ],
  master: { volume: 0.8, duck: 0.8, duckRelease: 0.18, revSize: 0.8, dlyFb: 0.55 },
  parts: {
    INTRO: { len: 64, text: `\nkick:  ${FOUR}\nbongo: ...x .x.. ..x. .x.x\n${PALM.arp}`, locks: { arp: { cutoff: 900 } } },
    GROOVE: { len: 64, text: `${PALM.drums}\n${PALM.bass}\n${PALM.dub}\n${PALM.arp}`, locks: { arp: { cutoff: 1800 } } },
    VERSE: { len: 64, text: `${PALM.drums}\n${PALM.bass}\n${PALM.dub}\n${PALM.lead}`, locks: { lead: { cutoff: 1800 } } },
    BREAK: { len: 64, text: `\nbongo: ...x .x.. ..x. .x.x\n${PALM.lead}\n${PALM.arp}\n${PALM.dub}`, locks: { arp: { cutoff: 1200 }, lead: { release: 0.5 } } },
    BUILD: {
      len: 32,
      text: `\nkick:  x... x... x... x...   x... x... x.x. ....\nclap:  .... x... .... x...   x.x. x.x. xxxx xxXX\nbongo: ...x .x.. ..x. .x.x   .x.x .x.x xxxx xxxx\nbass:  ${rep('. d1 d2 d1', 8)}\narp:   ${rep('d4 f4 a4 d5', 8)}`,
      locks: { bass: { cutoff: 1400 }, arp: { cutoff: 6000 } },
    },
    DROP: { len: 64, text: `${PALM.drums}\n${PALM.bass}\n${PALM.dub}\n${PALM.lead}\n${PALM.arp}` },
    FILL: { text: `\nkick:  x... x... x... ....\nclap:  .... x... ..x. x.xX\nbongo: .x.x .xx. x.xx xxxx\nlead:  d5 f5 a5 .   d6! . c6 .   a5 . f5 .   e5 . d5 .` },
    OUTRO: { len: 64, text: `\nkick:  ${FOUR}\nhat:   ${OFF}\nbongo: ...x .x.. ..x. .x.x\n${PALM.arp}`, locks: { arp: { cutoff: 900 } } },
  },
  fill: 'FILL',
  song: [['INTRO', 2], ['GROOVE', 2], ['VERSE', 2], ['BREAK', 2], ['BUILD', 1], ['DROP', 4], ['VERSE', 1], ['BREAK', 1], ['BUILD', 1], ['DROP', 2], ['OUTRO', 2]],
});

export const BEACH_SONGS = [
  { id: 'salt-linen', name: 'SALT LINEN', style: 'ORGANIC HOUSE · 121', build: saltLinen },
  { id: 'sundowner', name: 'SUNDOWNER', style: 'AFRO HOUSE · 124', build: sundowner },
  { id: 'palm-shadow', name: 'PALM SHADOW', style: 'MELODIC TECHNO · 124', build: palmShadow },
];
