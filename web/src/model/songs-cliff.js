// Four songs for a b2b set on a cliff edge above a fjord: melodic house and
// techno with a lot of feeling and a lot of drive. Rolling sixteenth basses
// between the kicks, hypnotic arps that turn in threes against the four,
// long breakdowns into big pads, and short lead hooks that repeat until they
// stick. Two lean to the driving, euphoric side, one to the deep and
// melancholic side with a piano and a voice, one closes the set at sunrise.
// All original, all synthesized; same shape as the other song files.

import { bars, buildSong, hold } from './song-build.js';
import { smp } from './machines.js';

const FOUR = 'x... x... x... x...';
const BACKBEAT = '.... x... .... x...';
const OFF = '..x. ..x. ..x. ..x.';
const rep = (s, n) => Array(n).fill(s).join('   ');
/** A three-note arp turning against the four: a b c a b c ... for 15 steps, then the top. */
const turn = (a, b, c, top) => `${rep(`${a} ${b} ${c}`, 5)} ${top}`;
/** A sampler track: [name, 'smp', mix, params]. */
const sampler = (name, sample, mix, params = {}) => [name, 'smp', mix, { smp: smp(sample), start: 0, tune: 0, len: 4, cut: 0, back: 0, ...params }];

// ---------------------------------------------------------------- CLIFF LINE
// Driving melodic techno, 124 BPM, F minor (Fm - Db - Ab - Eb). The bass rolls
// in sixteenths between the kicks, the arp turns in threes, and the lead hook
// says the same thing three times and answers it on the fourth bar.

const CLIFF_CHORDS = ['f3+g#3+c4', 'c#3+f3+g#3', 'g#3+c4+d#4', 'd#3+g3+a#3'];

const CLIFF = {
  drums: `\nkick:  ${FOUR}\nclap:  ${BACKBEAT}\nhat:   ${OFF}\nshaker: .xxx .xxx .xxx .xXx`,
  bass: 'bass:  ' + bars((n, o) => `. ${n} ${n} ${o}   . ${n} ${n} ${n}   . ${n} ${n} ${o}'   . ${n} ${o} ${n}`, [['f1', 'f2'], ['c#1', 'c#2'], ['g#0', 'g#1'], ['d#1', 'd#2']]),
  arp: 'arp:   ' + bars(turn, [['f4', 'c5', 'g#4', 'f5'], ['f4', 'c#5', 'g#4', 'f5'], ['d#4', 'c5', 'g#4', 'd#5'], ['d#4', 'a#4', 'g4', 'd#5']]),
  lead: `lead:  c6 . c6 g#5   . c6 . d#6!   . c6 . g#5   f5 . . .   c6 . c6 g#5   . c6 . f6!   . d#6 . c#6   c6 . . .   c6 . c6 g#5   . c6 . d#6!   . c6 . g#5   d#5 . . .   a#5 . a#5 g5   . a#5 . d#6!   . c6 . a#5   g5 . f5 .`,
  pad: 'pad:   ' + bars(hold, CLIFF_CHORDS),
};

const cliffLine = () => buildSong({
  name: 'CLIFF LINE',
  bpm: 124,
  swing: 0.04,
  tracks: [
    ['KICK', 'kick', { amp: 0.98 }, { tune: 45, decay: 0.42, drive: 0.35, click: 0.45, sweep: 4 }],
    ['CLAP', 'clap', { amp: 0.4, revSend: 0.4 }, { tone: 1250, decay: 0.3, spread: 0.012, snap: 0.5 }],
    ['HAT', 'hat', { amp: 0.24, pan: 0.15 }, { decay: 0.11, tone: 9000, metal: 0.4 }],
    ['SHAKER', 'hat', { amp: 0.16, pan: -0.25 }, { decay: 0.035, tone: 7500, metal: 0.05 }],
    ['BASS', 'bass', { amp: 0.62 }, { wave: 0.55, sub: 0.6, cutoff: 520, res: 0.35, envAmt: 0.55, fdecay: 0.08, drive: 0.35, release: 0.03 },
      [{ dest: 'cutoff', wave: 0, rate: 256, depth: 0.3 }]],
    ['ARP', 'pluck', { amp: 0.25, pan: 0.25, revSend: 0.35, dlySend: 0.45 }, { index: 2, ratio: 2, decay: 0.2, cutoff: 4500 },
      [{ dest: 'cutoff', wave: 0, rate: 256, depth: 0.45 }]],
    ['LEAD', 'wave', { amp: 0.32, pan: -0.1, revSend: 0.4, dlySend: 0.4 }, { pos: 0.5, scan: 0.25, rate: 0.35, detune: 0.4, cutoff: 3800, res: 0.25, attack: 0.005, release: 0.22 }],
    ['PAD', 'pad', { amp: 0.22, revSend: 0.6 }, { attack: 0.8, release: 2, detune: 0.4, cutoff: 1600, motion: 0.45 }],
  ],
  master: { volume: 0.8, duck: 0.8, duckRelease: 0.18, revSize: 0.85, dlyFb: 0.55 },
  parts: {
    INTRO: { len: 64, text: `\nkick:  ${FOUR}\nshaker: .xxx .xxx .xxx .xXx\n${CLIFF.arp}`, locks: { arp: { cutoff: 900 } } },
    GROOVE: { len: 64, text: `${CLIFF.drums}\n${CLIFF.bass}\n${CLIFF.arp}`, locks: { arp: { cutoff: 1800 } } },
    VERSE: { len: 64, text: `${CLIFF.drums}\n${CLIFF.bass}\n${CLIFF.arp}\n${CLIFF.pad}`, locks: { pad: { cutoff: 1000 } } },
    BREAK: { len: 64, text: `\nshaker: .xxx .xxx .xxx .xXx\n${CLIFF.lead}\n${CLIFF.pad}`, locks: { lead: { cutoff: 1500, attack: 0.04, release: 0.6 } } },
    BUILD: {
      len: 32,
      text: `\nkick:  x... x... x... x...   x... x... x.x. ....\nclap:  .... x... .... x...   x.x. x.x. xxxx xxXX\nshaker: ${rep('xxxx', 8)}\nbass:  ${rep('. f1 f2 f1', 8)}\narp:   ${rep('f4 c5 g#4 f5', 8)}\npad:   ${hold('f3+g#3+c4', 32)}`,
      locks: { bass: { cutoff: 1300 }, arp: { cutoff: 6500 } },
    },
    DROP: { len: 64, text: `${CLIFF.drums}\n${CLIFF.bass}\n${CLIFF.arp}\n${CLIFF.lead}\n${CLIFF.pad}` },
    FILL: { text: `\nkick:  x... x... x... ....\nclap:  .... x... ..x. x.xX\nshaker: xxxx xxxx xxxx xxXX\nlead:  c6 . c6 g#5   . c6 . f6!   . d#6 . c#6   c6 . . .` },
    OUTRO: { len: 64, text: `\nkick:  ${FOUR}\nhat:   ${OFF}\nshaker: .xxx .xxx .xxx .xXx\n${CLIFF.arp}`, locks: { arp: { cutoff: 900 } } },
  },
  fill: 'FILL',
  song: [['INTRO', 2], ['GROOVE', 2], ['VERSE', 2], ['BREAK', 2], ['BUILD', 1], ['DROP', 4], ['VERSE', 1], ['BREAK', 1], ['BUILD', 1], ['DROP', 2], ['OUTRO', 2]],
});

// ---------------------------------------------------------------- HIGH PULPIT
// Peak-time melodic techno, 125 BPM, A minor (Am - F - G - Em). A galloping
// octave bass, a syncopated chord stab you can count along to, a bell hook on
// top and a choir hit on the one of every phrase.

const PULPIT_CHORDS = ['a3+c4+e4', 'a3+c4+f4', 'b3+d4+g4', 'b3+e4+g4'];

const PULPIT = {
  drums: `\nkick:  ${FOUR}\nclap:  ${BACKBEAT}\nchat:  xxox xxox xxox xxoX\nohat:  ${OFF}`,
  bass: 'bass:  ' + bars((n, o) => `. ${n} ${o} ${n}   ${n}' ${n} ${o} ${n}   . ${n} ${o} ${n}   ${n}' ${n} ${o} ${o}'`, [['a1', 'a2'], ['f1', 'f2'], ['g1', 'g2'], ['e1', 'e2']]),
  stab: 'stab:  ' + bars((c) => `${c}! . . ${c}   . . ${c} .   . ${c} . .   ${c} . ${c}' .`, PULPIT_CHORDS),
  bell: `bell:  e6 . e6 d6   . c6 . d6   . e6 . a6!   . e6 . .   f6 . f6 e6   . c6 . e6   . f6 . a6!   . f6 . .   g6 . g6 f6   . d6 . g6   . b6! . g6   . d6 . .   e6 . e6 d6   . b5 . d6   . e6 . g6   . e6 d6 b5`,
  choir: 'choir: x... .... .... ....   .... .... .... ....   .... .... .... ....   .... .... .... ....',
};

const highPulpit = () => buildSong({
  name: 'HIGH PULPIT',
  bpm: 125,
  tracks: [
    ['KICK', 'kick', { amp: 1 }, { tune: 47, decay: 0.38, drive: 0.45, click: 0.55, sweep: 4.5 }],
    ['CLAP', 'clap', { amp: 0.42, revSend: 0.35 }, { tone: 1350, decay: 0.26, spread: 0.011, snap: 0.6 }],
    ['C.HAT', 'hat', { amp: 0.2, pan: 0.2 }, { decay: 0.035, tone: 10000, metal: 0.35 }],
    ['O.HAT', 'hat', { amp: 0.24, pan: -0.15 }, { decay: 0.2, tone: 9500, metal: 0.6 }],
    ['BASS', 'bass', { amp: 0.6 }, { wave: 0.8, sub: 0.55, cutoff: 600, res: 0.4, envAmt: 0.6, fdecay: 0.07, drive: 0.45, release: 0.03 },
      [{ dest: 'cutoff', wave: 0, rate: 128, depth: 0.35 }]],
    ['STAB', 'stab', { amp: 0.3, pan: 0.15, revSend: 0.4, dlySend: 0.45 }, { detune: 0.35, cutoff: 2600, res: 0.3, envAmt: 0.5, fdecay: 0.1, release: 0.16 },
      [{ dest: 'cutoff', wave: 0, rate: 256, depth: 0.4 }]],
    ['BELL', 'fm', { amp: 0.3, pan: -0.2, revSend: 0.45, dlySend: 0.4 }, { ratio: 3.5, index: 2.5, idecay: 0.12, feedback: 0.05, sub: 0.1, drive: 0.05, release: 0.45 }],
    sampler('CHOIR', 'choir', { amp: 0.4, revSend: 0.6, dlySend: 0.2 }),
  ],
  master: { volume: 0.8, duck: 0.8, duckRelease: 0.17, revSize: 0.85, dlyFb: 0.5 },
  parts: {
    INTRO: { len: 64, text: `\nkick:  ${FOUR}\nchat:  xxox xxox xxox xxoX\n${PULPIT.bass}`, locks: { bass: { cutoff: 260 } } },
    GROOVE: { len: 64, text: `${PULPIT.drums}\n${PULPIT.bass}\n${PULPIT.stab}`, locks: { stab: { cutoff: 1100 } } },
    VERSE: { len: 64, text: `${PULPIT.drums}\n${PULPIT.bass}\n${PULPIT.stab}\n${PULPIT.bell}`, locks: { bell: { amp: 0.2 } } },
    BREAK: {
      len: 64,
      text: `\n${PULPIT.choir}\n${PULPIT.bell}\nstab:  ${bars(hold, PULPIT_CHORDS)}`,
      locks: { stab: { attack: 0.4, release: 1.4, cutoff: 1400 } },
    },
    BUILD: {
      len: 32,
      text: `\nkick:  x... x... x... x...   x... x... x.x. ....\nclap:  .... x... .... x...   x.x. x.x. xxxx xxXX\nchat:  ${rep('xxxx', 8)}\nbass:  ${rep('. a1 a2 a1', 8)}\nstab:  ${rep('a3+c4+e4 . a3+c4+e4 .', 6)}   ${rep('a3+c4+e4! a3+c4+e4 a3+c4+e4! a3+c4+e4', 2)}\nchoir: ${'.... '.repeat(7)}x...`,
      locks: { bass: { cutoff: 1500 }, stab: { cutoff: 4500 } },
      hits: { choir: { back: [1] } },
    },
    DROP: { len: 64, text: `${PULPIT.drums}\n${PULPIT.bass}\n${PULPIT.stab}\n${PULPIT.bell}\n${PULPIT.choir}` },
    FILL: { text: `\nkick:  x... x... x... ....\nclap:  .... x... x.x. xxXX\nchat:  xxxx xxxx xxxx xxxx\nstab:  a3+c4+e4! . . a3+c4+e4   . . a3+c4+e4 .   a3+c4+e4 a3+c4+e4 a3+c4+e4 a3+c4+e4!   . . . .` },
    OUTRO: { len: 64, text: `\nkick:  ${FOUR}\nchat:  xxox xxox xxox xxoX\nohat:  ${OFF}\n${PULPIT.bass}`, locks: { bass: { cutoff: 300 } } },
  },
  fill: 'FILL',
  song: [['INTRO', 2], ['GROOVE', 2], ['VERSE', 2], ['BREAK', 2], ['BUILD', 1], ['DROP', 4], ['GROOVE', 1], ['BREAK', 1], ['BUILD', 1], ['DROP', 2], ['OUTRO', 2]],
});

// ---------------------------------------------------------------- FJORD GLASS
// Deep melodic house, 121 BPM with swing, C# minor (C#m - A - E - B). The
// melancholic side: offbeat piano chords, rolling toms, a voice that sings a
// short line and answers itself, and a warm bass that leaves room.

const FJORD_CHORDS = ['c#4+e4+g#4', 'c#4+e4+a4', 'b3+e4+g#4', 'b3+d#4+f#4'];

const FJORD = {
  drums: `\nkick:  ${FOUR}\nrim:   ...x ..x. .x.. ..x.   ...x ..x. .x.x ..x.\nshaker: oxXx oxXx oxXx oxXX\ntoms:  .... ..x. .... x.x.   .... ..x. ..x. x.xx`,
  bass: 'bass:  ' + bars((n, o) => `. . ${n} .   . ${n} ${o}' .   . . ${n} .   . ${n} . ${o}`, [['c#1', 'c#2'], ['a0', 'a1'], ['e1', 'e2'], ['b0', 'b1']]),
  piano: 'piano: ' + bars((c) => `. . ${c} .   . . ${c}' .   ${c} . . .   . ${c} . .`, FJORD_CHORDS),
  voice: `voice: g#4 . . g#4   . b4 . g#4   . . e4 .   f#4 . . .   g#4 . . g#4   . c#5! . b4   . . g#4 .   e4 . . .   g#4 . . g#4   . b4 . g#4   . . e4 .   f#4 . . .   b4 . . b4   . d#5! . c#5   . . b4 .   f#4 . g#4 .`,
  pad: 'pad:   ' + bars(hold, FJORD_CHORDS),
};

const fjordGlass = () => buildSong({
  name: 'FJORD GLASS',
  bpm: 121,
  swing: 0.12,
  tracks: [
    ['KICK', 'kick', { amp: 0.94 }, { tune: 44, decay: 0.5, drive: 0.2, click: 0.3, sweep: 3.5 }],
    ['RIM', 'perc', { amp: 0.3, pan: 0.3, revSend: 0.3, dlySend: 0.3 }, { freq: 900, decay: 0.05, bend: 1.1, noise: 0.1, ring: 0.55 }],
    ['SHAKER', 'hat', { amp: 0.18, pan: -0.25 }, { decay: 0.045, tone: 6800, metal: 0.05 }],
    ['TOMS', 'tom', { amp: 0.38, pan: 0.2, revSend: 0.25 }, { tune: 120, decay: 0.28, bend: 1.4, skin: 0.4, drive: 0.1 }],
    ['BASS', 'bass', { amp: 0.64 }, { wave: 0.35, sub: 0.75, cutoff: 460, res: 0.25, envAmt: 0.45, fdecay: 0.12, drive: 0.25, release: 0.08 }],
    ['PIANO', 'fm', { amp: 0.3, pan: -0.1, revSend: 0.4, dlySend: 0.3 }, { ratio: 1, index: 1.6, idecay: 0.35, feedback: 0.05, sub: 0.15, drive: 0.05, release: 0.5 }],
    ['VOICE', 'vox', { amp: 0.34, pan: 0.15, revSend: 0.5, dlySend: 0.5 }, { vowel: 0.3, talk: 0.5, rate: 0.14, buzz: 0.4, detune: 0.3, bright: 0.55, attack: 0.01, release: 0.35 }],
    ['PAD', 'pad', { amp: 0.22, revSend: 0.65 }, { attack: 1, release: 2.4, detune: 0.35, cutoff: 1400, motion: 0.5 }],
  ],
  master: { volume: 0.8, duck: 0.7, duckRelease: 0.2, revSize: 0.88, dlyFb: 0.5 },
  parts: {
    INTRO: { len: 64, text: `\nkick:  ${FOUR}\nshaker: oxXx oxXx oxXx oxXX\n${FJORD.piano}`, locks: { piano: { amp: 0.2 } } },
    GROOVE: { len: 64, text: `${FJORD.drums}\n${FJORD.bass}\n${FJORD.piano}` },
    VERSE: { len: 64, text: `${FJORD.drums}\n${FJORD.bass}\n${FJORD.piano}\n${FJORD.voice}` },
    BREAK: { len: 64, text: `\nshaker: oxXx oxXx oxXx oxXX\n${FJORD.voice}\n${FJORD.pad}\n${FJORD.piano}`, locks: { piano: { amp: 0.22 } } },
    BUILD: {
      len: 32,
      text: `\nkick:  x... x... x... x...   x... x... x.x. ....\nshaker: ${rep('xxxx', 8)}\ntoms:  ..x. ..x. ..x. x.x.   x.x. x.x. xxxx xxXX\npiano: ${rep('c#4+e4+g#4 . c#4+e4+g#4 .', 8)}\nvoice: ${hold('g#4', 28)} . . . .`,
      locks: { voice: { release: 0.6 } },
    },
    DROP: { len: 64, text: `${FJORD.drums}\n${FJORD.bass}\n${FJORD.piano}\n${FJORD.voice}\n${FJORD.pad}` },
    FILL: { text: `\nkick:  x... x... x... ....\ntoms:  ..x. x.x. xx.x xxXX\nvoice: g#4 . . g#4   . c#5! . b4   . . g#4 .   e4 . . .` },
    OUTRO: { len: 64, text: `\nkick:  ${FOUR}\nrim:   ...x ..x. .x.. ..x.\nshaker: oxXx oxXx oxXx oxXX\n${FJORD.piano}`, locks: { piano: { amp: 0.2 } } },
  },
  fill: 'FILL',
  song: [['INTRO', 2], ['GROOVE', 2], ['VERSE', 2], ['BREAK', 2], ['BUILD', 1], ['DROP', 4], ['GROOVE', 1], ['BREAK', 1], ['BUILD', 1], ['DROP', 2], ['OUTRO', 2]],
});

// ---------------------------------------------------------------- MIDNIGHT SUN
// The closer, euphoric melodic house, 123 BPM, B minor (Bm - G - D - A). A
// bell arp that never stops, a wide lead that rises bar by bar and lands on
// the top note, and a big pad that opens up in the drop.

const SUN_CHORDS = ['b3+d4+f#4', 'b3+d4+g4', 'a3+d4+f#4', 'a3+c#4+e4'];

const SUN = {
  drums: `\nkick:  ${FOUR}\nclap:  ${BACKBEAT}\nhat:   ${OFF}\nperc:  ..x. .x.. x..x .x..`,
  bass: 'bass:  ' + bars((n, o) => `. ${n} ${o} ${n}   . ${n} ${n} ${o}'   . ${n} ${o} ${n}   . ${o}' ${n} ${n}`, [['b0', 'b1'], ['g0', 'g1'], ['d1', 'd2'], ['a0', 'a1']]),
  bell: 'bell:  ' + bars(turn, [['b4', 'f#5', 'd5', 'b5'], ['b4', 'g5', 'd5', 'b5'], ['a4', 'f#5', 'd5', 'a5'], ['a4', 'e5', 'c#5', 'a5']]),
  lead: `lead:  f#5 _ . f#5   . b5 _ .   a5 _ . f#5   . e5 . d5   g5 _ . g5   . b5 _ .   d6 _ . b5   . a5 . g5   a5 _ . a5   . d6 _ .   f#6! _ . e6   . d6 . a5   e6 _ _ .   c#6 _ _ .   a5 _ _ _   _ _ . .`,
  pad: 'pad:   ' + bars(hold, SUN_CHORDS),
};

const midnightSun = () => buildSong({
  name: 'MIDNIGHT SUN',
  bpm: 123,
  swing: 0.05,
  tracks: [
    ['KICK', 'kick', { amp: 0.96 }, { tune: 46, decay: 0.44, drive: 0.3, click: 0.4, sweep: 4 }],
    ['CLAP', 'clap', { amp: 0.4, revSend: 0.45 }, { tone: 1200, decay: 0.32, spread: 0.013, snap: 0.45 }],
    ['HAT', 'hat', { amp: 0.22, pan: 0.15 }, { decay: 0.1, tone: 9000, metal: 0.4 }],
    ['PERC', 'perc', { amp: 0.26, pan: -0.3, revSend: 0.3, dlySend: 0.35 }, { freq: 560, decay: 0.07, bend: 1.3, noise: 0.1, ring: 0.35 }],
    ['BASS', 'bass', { amp: 0.62 }, { wave: 0.5, sub: 0.6, cutoff: 540, res: 0.35, envAmt: 0.5, fdecay: 0.09, drive: 0.3, release: 0.04 },
      [{ dest: 'cutoff', wave: 0, rate: 256, depth: 0.25 }]],
    ['BELL', 'fm', { amp: 0.24, pan: 0.25, revSend: 0.4, dlySend: 0.45 }, { ratio: 3.5, index: 2, idecay: 0.08, feedback: 0, sub: 0.05, drive: 0, release: 0.3 },
      [{ dest: 'index', wave: 0, rate: 256, depth: 0.4 }]],
    ['LEAD', 'wave', { amp: 0.32, pan: -0.1, revSend: 0.45, dlySend: 0.4 }, { pos: 0.6, scan: 0.2, rate: 0.4, detune: 0.5, cutoff: 3600, res: 0.2, attack: 0.01, release: 0.3 }],
    ['PAD', 'pad', { amp: 0.24, revSend: 0.65 }, { attack: 0.9, release: 2.4, detune: 0.45, cutoff: 1500, motion: 0.5 }],
  ],
  master: { volume: 0.8, duck: 0.78, duckRelease: 0.2, revSize: 0.9, dlyFb: 0.55 },
  parts: {
    INTRO: { len: 64, text: `\nkick:  ${FOUR}\nperc:  ..x. .x.. x..x .x..\n${SUN.bell}`, locks: { bell: { amp: 0.16 } } },
    GROOVE: { len: 64, text: `${SUN.drums}\n${SUN.bass}\n${SUN.bell}` },
    VERSE: { len: 64, text: `${SUN.drums}\n${SUN.bass}\n${SUN.bell}\n${SUN.pad}`, locks: { pad: { cutoff: 900 } } },
    BREAK: { len: 64, text: `\nperc:  ..x. .x.. x..x .x..\n${SUN.lead}\n${SUN.pad}`, locks: { lead: { cutoff: 1600, attack: 0.08, release: 0.8 } } },
    BUILD: {
      len: 32,
      text: `\nkick:  x... x... x... x...   x... x... x.x. ....\nclap:  .... x... .... x...   x.x. x.x. xxxx xxXX\nperc:  ..x. .x.x ..x. .x.x   x.x. x.xx xxxx xxxx\nbass:  ${rep('. b0 b1 b0', 8)}\nbell:  ${rep('b4 f#5 d5 b5', 8)}\npad:   ${hold('a3+c#4+e4', 32)}`,
      locks: { bass: { cutoff: 1300 }, pad: { cutoff: 3500 } },
    },
    DROP: { len: 64, text: `${SUN.drums}\n${SUN.bass}\n${SUN.bell}\n${SUN.lead}\n${SUN.pad}`, locks: { pad: { cutoff: 2600 } } },
    FILL: { text: `\nkick:  x... x... x... ....\nclap:  .... x... ..x. x.xX\nperc:  .x.x .xx. x.xx xxxx\nlead:  f#5 . a5 .   d6 . f#6! .   e6 . d6 .   a5 . . .` },
    OUTRO: { len: 64, text: `\nkick:  ${FOUR}\nhat:   ${OFF}\nperc:  ..x. .x.. x..x .x..\n${SUN.bell}`, locks: { bell: { amp: 0.16 } } },
  },
  fill: 'FILL',
  song: [['INTRO', 2], ['GROOVE', 2], ['VERSE', 2], ['BREAK', 2], ['BUILD', 1], ['DROP', 4], ['VERSE', 1], ['BREAK', 1], ['BUILD', 1], ['DROP', 2], ['OUTRO', 2]],
});

export const CLIFF_SONGS = [
  { id: 'cliff-line', name: 'CLIFF LINE', style: 'MELODIC TECHNO · 124', build: cliffLine },
  { id: 'high-pulpit', name: 'HIGH PULPIT', style: 'MELODIC TECHNO · 125', build: highPulpit },
  { id: 'fjord-glass', name: 'FJORD GLASS', style: 'DEEP MELODIC HOUSE · 121', build: fjordGlass },
  { id: 'midnight-sun', name: 'MIDNIGHT SUN', style: 'MELODIC HOUSE · 123', build: midnightSun },
];
