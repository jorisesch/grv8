// Four dark synth-pop songs with late-80s Basildon Boys in mind: minor keys,
// sequenced sixteenth basses, metal clangs on the backbeat next to a big
// roomy snare, glassy FM bells and a choir that hangs over the chorus.
// All original (no melody, riff or title taken from a real song), all
// synthesized; same shape as the other song files.

import { bars, buildSong, hold } from './song-build.js';
import { smp } from './machines.js';

const rep = (s, n) => Array(n).fill(s).join('   ');
const BACKBEAT = '.... X... .... X...';
const EIGHTHS = 'x.x. x.x. x.x. x.x.';
/** Sequencer bass: sixteenths with the octave jumping in, the 80s way. */
const seqBass = (lo, hi) => `${lo} ${lo} ${hi} ${lo}   ${lo} ${hi} ${lo} ${lo}   ${lo} ${lo} ${hi} ${lo}   ${hi}' ${lo} ${hi} ${lo}`;

// ---------------------------------------------------------------- HOLLOW SAINT
// 116 BPM, D minor (Dm - Bb - Gm - A). A pumping sequencer bass, an anvil
// that answers the snare, a falling bell line in the verse and a choir plus a
// high singing lead in the chorus.

const SAINT = {
  drums: `
kick:  x... ..x. x... .x..
snare: ${BACKBEAT}
hat:   ${EIGHTHS}
clang: .... ...x .... .x.x?`,
  bass: 'bass:  ' + bars(seqBass, [['d1', 'd2'], ['a#1', 'a#2'], ['g1', 'g2'], ['a1', 'a2']]),
  bell: `bell:  a4 . . f4   . . d4 .   e4 . f4 .   a4 . . .   a#4 . . f4   . . d4 .   c4 . d4 .   f4 . . .   g4 . . a#4   . . d5 .   c5 . a#4 .   a4 . g4 .   a4 _ _ _   . . c#5 .   e5 _ _ _   . . . .`,
  lead: `lead:  f5 _ _ _   e5 _ d5 _   _ _ _ _   a4 _ . .   d5 _ _ _   c5 _ a#4 _   _ _ _ _   f4 _ . .   g4 _ a#4 _   d5 _ _ _   c5 _ a#4 _   a4 _ g4 _   a4 _ _ _   _ _ _ _   c#5 _ _ _   e5 _ . .`,
  choir: 'choir: ' + bars(hold, ['d3+f3+a3', 'd3+f3+a#3', 'd3+g3+a#3', 'c#3+e3+a3']),
};

const hollowSaint = () => buildSong({
  name: 'HOLLOW SAINT',
  bpm: 116,
  tracks: [
    ['KICK', 'kick', { amp: 0.92 }, { tune: 50, decay: 0.32, drive: 0.35, click: 0.55, sweep: 3 }],
    ['SNARE', 'snare', { amp: 0.7, revSend: 0.55 }, { tune: 190, decay: 0.3, snap: 0.75, tone: 0.55 }],
    ['HAT', 'hat', { amp: 0.34, pan: 0.2 }, { decay: 0.04, tone: 9000, metal: 0.6 }],
    ['CLANG', 'perc', { amp: 0.36, pan: -0.25, revSend: 0.45, dlySend: 0.3 }, { freq: 640, decay: 0.32, bend: 1.05, noise: 0.15, ring: 0.95 }],
    ['BASS', 'bass', { amp: 0.6 }, { wave: 0.95, sub: 0.35, cutoff: 700, res: 0.35, envAmt: 0.55, fdecay: 0.09, drive: 0.3, release: 0.04 },
      [{ dest: 'cutoff', wave: 1, rate: 128, depth: 0.3 }]],
    ['BELL', 'fm', { amp: 0.3, pan: 0.15, revSend: 0.45, dlySend: 0.35 }, { ratio: 3.5, index: 4, idecay: 0.35, feedback: 0.1, sub: 0.1, drive: 0, release: 0.7 }],
    ['LEAD', 'wave', { amp: 0.3, pan: -0.1, revSend: 0.5, dlySend: 0.4 }, { pos: 0.55, scan: 0.2, rate: 0.8, detune: 0.3, cutoff: 3600, res: 0.15, attack: 0.03, release: 0.5 }],
    ['CHOIR', 'vox', { amp: 0.34, revSend: 0.7 }, { vowel: 0.05, talk: 0.1, rate: 0.6, buzz: 0.3, detune: 0.5, bright: 0.35, attack: 0.4, release: 1.4 }],
  ],
  master: { volume: 0.72, duck: 0.35, duckRelease: 0.2, revSize: 0.85, revDamp: 0.4, dlyFb: 0.45 },
  parts: {
    INTRO: { len: 64, text: `\nclang: .... ...x .... .x.x?\n${SAINT.bell}\n${SAINT.choir}`, locks: { choir: { amp: 0.18 } } },
    VERSE: { len: 64, text: `${SAINT.drums}\n${SAINT.bass}\n${SAINT.bell}`, locks: { bass: { cutoff: 450 } } },
    CHORUS: { len: 64, text: `${SAINT.drums.replace(EIGHTHS, 'xxxx xxxx xxxx xxxx')}\n${SAINT.bass}\n${SAINT.lead}\n${SAINT.choir}` },
    BREAK: { len: 64, text: `\nclang: .... ...x .... .x..\n${SAINT.bass}\n${SAINT.choir}`, locks: { bass: { cutoff: 220 } } },
    BUILD: {
      text: `
kick:  x... x... x... x...
snare: .... x... x.x. xxXX
clang: ...x ...x ..x. x.xx
bass:  ${seqBass('a1', 'a2')}
choir: ${hold('c#3+e3+a3')}`,
      locks: { bass: { cutoff: 1100 } },
    },
    FILL: { text: `\nkick:  x... ..x. x... ....\nsnare: .... x... ..x. xXxX\nclang: .... .... x..x ..x.` },
    OUTRO: { len: 64, text: `\nkick:  x... ..x. x... .x..\nclang: .... ...x .... .x..\n${SAINT.bell}\n${SAINT.choir}`, locks: { bell: { amp: 0.2 } } },
  },
  fill: 'FILL',
  song: [['INTRO', 1], ['VERSE', 2], ['BUILD', 1], ['CHORUS', 2], ['VERSE', 1], ['BREAK', 1], ['BUILD', 1], ['CHORUS', 2], ['OUTRO', 1]],
});

// ---------------------------------------------------------------- TIN GOSPEL
// 108 BPM, G minor (Gm - Eb - Cm - D). The slow, heavy one: a stomping kick
// and a big snare, the same pumping sequencer bass as its neighbours, a low
// clang on the last offbeat, a rising bell call in the verse and a choir
// with a high lead in the chorus. Straight time, no shuffle.

const TIN = {
  drums: `
kick:  x... ..x. x... ....
snare: ${BACKBEAT}
hat:   ${EIGHTHS}
clang: .... .... .... ..x.`,
  bass: 'bass:  ' + bars(seqBass, [['g1', 'g2'], ['d#1', 'd#2'], ['c2', 'c3'], ['d2', 'd3']]),
  bell: `bell:  g4 . a#4 .   d5 . . c5   . . a#4 .   g4 . . .   g4 . a#4 .   d#5 . . d5   . . a#4 .   g4 . . .   c5 . d#5 .   g5 . . f5   . . d#5 .   c5 . . .   d5 . . c5   . . a4 .   f#4 . a4 .   d5 . . .`,
  lead: `lead:  d5 _ _ _   _ _ a#4 _   c5 _ d5 _   _ _ . .   d#5 _ _ _   _ _ d5 _   a#4 _ _ _   g4 _ . .   g5 _ _ _   f5 _ d#5 _   _ _ c5 _   d#5 _ . .   d5 _ _ _   _ _ _ _   f#5 _ _ _   a5 _ . .`,
  choir: 'choir: ' + bars(hold, ['g3+a#3+d4', 'g3+a#3+d#4', 'g3+c4+d#4', 'f#3+a3+d4']),
};

const tinGospel = () => buildSong({
  name: 'TIN GOSPEL',
  bpm: 108,
  tracks: [
    ['KICK', 'kick', { amp: 0.95 }, { tune: 46, decay: 0.42, drive: 0.45, click: 0.5, sweep: 3 }],
    ['SNARE', 'snare', { amp: 0.72, revSend: 0.6 }, { tune: 165, decay: 0.36, snap: 0.7, tone: 0.65 }],
    ['HAT', 'hat', { amp: 0.32, pan: -0.2 }, { decay: 0.045, tone: 8200, metal: 0.7 }],
    ['CLANG', 'perc', { amp: 0.36, pan: 0.25, revSend: 0.5, dlySend: 0.3 }, { freq: 430, decay: 0.4, bend: 1.04, noise: 0.15, ring: 0.95 }],
    ['BASS', 'bass', { amp: 0.6 }, { wave: 0.95, sub: 0.4, cutoff: 620, res: 0.4, envAmt: 0.55, fdecay: 0.1, drive: 0.4, release: 0.04 }],
    ['BELL', 'fm', { amp: 0.3, pan: -0.15, revSend: 0.45, dlySend: 0.35 }, { ratio: 2, index: 3.5, idecay: 0.3, feedback: 0.15, sub: 0.1, drive: 0, release: 0.6 }],
    ['LEAD', 'wave', { amp: 0.3, pan: 0.1, revSend: 0.5, dlySend: 0.4 }, { pos: 0.4, scan: 0.25, rate: 1, detune: 0.35, cutoff: 3200, res: 0.15, attack: 0.03, release: 0.5 }],
    ['CHOIR', 'vox', { amp: 0.34, revSend: 0.7 }, { vowel: 0.05, talk: 0.1, rate: 0.6, buzz: 0.3, detune: 0.5, bright: 0.3, attack: 0.4, release: 1.4 }],
  ],
  master: { volume: 0.72, duck: 0.35, duckRelease: 0.2, revSize: 0.88, revDamp: 0.4, dlyFb: 0.45 },
  parts: {
    INTRO: { len: 64, text: `\nkick:  x... ..x. x... ....\nclang: .... .... .... ..x.\n${TIN.bass}`, locks: { bass: { cutoff: 240 } } },
    VERSE: { len: 64, text: `${TIN.drums}\n${TIN.bass}\n${TIN.bell}`, locks: { bass: { cutoff: 420 } } },
    CHORUS: { len: 64, text: `${TIN.drums}\n${TIN.bass}\n${TIN.lead}\n${TIN.choir}` },
    BRIDGE: { len: 64, text: `\nclang: .... .... .... ..x.\n${TIN.bell}\n${TIN.choir}`, locks: { bell: { amp: 0.22 } } },
    BUILD: {
      text: `
kick:  x... x... x... x...
snare: .... x... x.x. xxXX
clang: ..x. ..x. ..x. x.x.
bass:  ${seqBass('d2', 'd3')}
choir: ${hold('f#3+a3+d4')}`,
      locks: { bass: { cutoff: 1100 } },
    },
    FILL: { text: `\nkick:  x... ..x. x... ....\nsnare: .... x... ..x. xXxX\nclang: .... .... x... x...` },
    OUTRO: { len: 64, text: `\nkick:  x... ..x. x... ....\nclang: .... .... .... ..x.\n${TIN.bass}\n${TIN.choir}`, locks: { bass: { cutoff: 260 } } },
  },
  fill: 'FILL',
  song: [['INTRO', 1], ['VERSE', 2], ['BUILD', 1], ['CHORUS', 2], ['BRIDGE', 1], ['VERSE', 1], ['BUILD', 1], ['CHORUS', 2], ['OUTRO', 1]],
});

// ---------------------------------------------------------------- PALE MACHINE
// 124 BPM, F minor (Fm - Db - Ab - Eb). Four to the floor with a tight snare,
// a sixteenth arpeggio that never rests, a pulsing bass and a wistful glass
// lead that only comes in for the chorus.

const PALE = {
  drums: `
kick:  x... x... x... x...
snare: ${BACKBEAT}
hat:   ..x. ..x. ..x. ..x.
clang: .... .... .... ..x.`,
  bass: 'bass:  ' + bars(seqBass, [['f1', 'f2'], ['c#1', 'c#2'], ['g#1', 'g#2'], ['d#1', 'd#2']]),
  arp: 'arp:   ' + bars((a, b, c, d) => rep(`${a} ${b} ${c} ${b}   ${d} ${c} ${b} ${c}`, 2),
    [['f3', 'g#3', 'c4', 'f4'], ['f3', 'g#3', 'c#4', 'f4'], ['d#3', 'g#3', 'c4', 'd#4'], ['d#3', 'g3', 'a#3', 'd#4']]),
  lead: `lead:  c5 _ _ _   _ _ g#4 _   _ _ f4 _   g4 _ g#4 _   g#4 _ _ _   f4 _ _ _   c#4 _ _ _   . . . .   d#5 _ _ _   _ _ c5 _   _ _ g#4 _   a#4 _ c5 _   a#4 _ _ _   g4 _ _ _   d#4 _ f4 _   g4 _ . .`,
  pad: 'pad:   ' + bars(hold, ['f3+g#3+c4', 'f3+g#3+c#4', 'd#3+g#3+c4', 'd#3+g3+a#3']),
};

const paleMachine = () => buildSong({
  name: 'PALE MACHINE',
  bpm: 124,
  tracks: [
    ['KICK', 'kick', { amp: 0.92 }, { tune: 48, decay: 0.34, drive: 0.3, click: 0.5 }],
    ['SNARE', 'snare', { amp: 0.62, revSend: 0.45 }, { tune: 210, decay: 0.22, snap: 0.8, tone: 0.45 }],
    ['HAT', 'hat', { amp: 0.36, pan: -0.15 }, { decay: 0.09, tone: 8500, metal: 0.65 }],
    ['CLANG', 'perc', { amp: 0.3, pan: 0.3, revSend: 0.5, dlySend: 0.4 }, { freq: 880, decay: 0.25, bend: 1.03, noise: 0.1, ring: 0.95 }],
    ['BASS', 'bass', { amp: 0.6 }, { wave: 0.85, sub: 0.45, cutoff: 600, res: 0.3, envAmt: 0.5, fdecay: 0.08, drive: 0.25, release: 0.04 }],
    ['ARP', 'pluck', { amp: 0.26, pan: 0.2, revSend: 0.35, dlySend: 0.4 }, { index: 2.4, ratio: 3, decay: 0.2, cutoff: 4200 },
      [{ dest: 'cutoff', wave: 0, rate: 256, depth: 0.45 }]],
    ['LEAD', 'wave', { amp: 0.27, pan: -0.05, revSend: 0.5, dlySend: 0.45 }, { pos: 0.7, scan: -0.2, rate: 1.5, detune: 0.25, cutoff: 4500, res: 0.1, attack: 0.02, release: 0.45 }],
    ['PAD', 'pad', { amp: 0.32, revSend: 0.65 }, { attack: 0.9, release: 2.2, cutoff: 1400, detune: 0.5, motion: 0.45 }],
  ],
  master: { volume: 0.72, duck: 0.5, duckRelease: 0.2, revSize: 0.8, dlyFb: 0.5 },
  parts: {
    INTRO: { len: 64, text: `\nhat:   ..x. ..x. ..x. ..x.\n${PALE.arp}\n${PALE.pad}`, locks: { arp: { cutoff: 1200 } } },
    VERSE: { len: 64, text: `${PALE.drums}\n${PALE.bass}\n${PALE.arp}`, locks: { arp: { cutoff: 2400 } } },
    CHORUS: { len: 64, text: `${PALE.drums}\n${PALE.bass}\n${PALE.arp}\n${PALE.lead}\n${PALE.pad}` },
    BREAK: { len: 64, text: `\nclang: .... .... .... ..x.\n${PALE.lead}\n${PALE.pad}`, locks: { lead: { cutoff: 2200 } } },
    BUILD: {
      len: 32,
      text: `
kick:  x... x... x... x...   x... x... x.x. x.x.
snare: .... x... .... x...   x.x. x.x. xxxx xxXX
bass:  ${rep('d#1 d#1 d#2 d#1', 8)}
pad:   ${hold('d#3+g3+a#3', 32)}`,
      locks: { bass: { cutoff: 1000 } },
    },
    FILL: { text: `\nkick:  x... x... x... ....\nsnare: .... x... ..xx xXxX\nclang: .... .... x... x...` },
    OUTRO: { len: 64, text: `\nkick:  x... x... x... x...\nhat:   ..x. ..x. ..x. ..x.\n${PALE.arp}\n${PALE.pad}`, locks: { arp: { cutoff: 1000 } } },
  },
  fill: 'FILL',
  song: [['INTRO', 1], ['VERSE', 2], ['CHORUS', 2], ['BREAK', 1], ['BUILD', 1], ['CHORUS', 2], ['OUTRO', 1]],
});

// ---------------------------------------------------------------- FINE PRINT
// 118 BPM, E minor (Em - C - G - D). The bright one, built around sampled
// metal: the ANVIL sample played as an instrument carries a syncopated riff
// through the whole song, a cowbell clangs on the offbeats, the sequencer
// bass pumps underneath and a reedy FM hook takes the chorus. One chord loop
// from start to finish, straight time, no shuffle.

/** ANVIL rings at about C6 when played at c4, so the riff is written two octaves low. */
const FINE = {
  drums: `
kick:  x... ..x. x... ..x.
snare: ${BACKBEAT}
hat:   ${EIGHTHS}
cow:   ..x. ..xx ..x. ..x.`,
  bass: 'bass:  ' + bars(seqBass, [['e1', 'e2'], ['c2', 'c3'], ['g1', 'g2'], ['d2', 'd3']]),
  riff: `anvil: e3 . e3 g3   . b3 . a3   g3 . e3 .   d3 . e3 .   e3 . e3 g3   . c4 . b3   g3 . e3 .   d3 . c3 .   d3 . d3 g3   . b3 . a3   g3 . d3 .   b2 . d3 .   d3 . d3 f#3   . a3 . g3   f#3 . d3 .   a2 . d3 .`,
  hook: `hook:  b4 _ . b4   . a4 _ .   g4 _ . a4   _ _ b4 _   e5 _ _ .   c5 _ . g4   _ _ c5 _   . . . .   b4 _ . b4   . a4 _ .   g4 _ . a4   _ _ d5 _   f#4 _ _ _   a4 _ f#4 _   d4 _ _ _   e4 _ . .`,
  choir: 'choir: ' + bars(hold, ['e3+g3+b3', 'e3+g3+c4', 'd3+g3+b3', 'd3+f#3+a3']),
};

const finePrint = () => buildSong({
  name: 'FINE PRINT',
  bpm: 118,
  tracks: [
    ['KICK', 'kick', { amp: 0.92 }, { tune: 52, decay: 0.3, drive: 0.35, click: 0.6, sweep: 3 }],
    ['SNARE', 'snare', { amp: 0.68, revSend: 0.55 }, { tune: 200, decay: 0.26, snap: 0.8, tone: 0.5 }],
    ['HAT', 'hat', { amp: 0.32, pan: 0.2 }, { decay: 0.035, tone: 9500, metal: 0.6 }],
    ['COW', 'perc', { amp: 0.3, pan: -0.3, revSend: 0.3, dlySend: 0.25 }, { freq: 800, decay: 0.12, bend: 1, noise: 0.05, ring: 0.95 }],
    ['ANVIL', 'smp', { amp: 0.5, pan: 0.15, revSend: 0.4, dlySend: 0.3 }, { smp: smp('anvil'), start: 0, tune: -0.3, len: 0.35, cut: 0, back: 0 }],
    ['BASS', 'bass', { amp: 0.6 }, { wave: 0.95, sub: 0.35, cutoff: 680, res: 0.35, envAmt: 0.55, fdecay: 0.09, drive: 0.3, release: 0.04 },
      [{ dest: 'cutoff', wave: 1, rate: 128, depth: 0.25 }]],
    ['HOOK', 'fm', { amp: 0.3, pan: -0.1, revSend: 0.45, dlySend: 0.35 }, { ratio: 1, index: 2.6, idecay: 0.5, feedback: 0.4, sub: 0.15, drive: 0.25, release: 0.3 }],
    ['CHOIR', 'vox', { amp: 0.3, revSend: 0.7 }, { vowel: 0.05, talk: 0.1, rate: 0.6, buzz: 0.3, detune: 0.5, bright: 0.4, attack: 0.4, release: 1.4 }],
  ],
  master: { volume: 0.72, duck: 0.35, duckRelease: 0.2, revSize: 0.8, revDamp: 0.45, dlyFb: 0.4 },
  parts: {
    INTRO: { len: 64, text: `\ncow:   ..x. ..xx ..x. ..x.\n${FINE.riff}\n${FINE.choir}`, locks: { choir: { amp: 0.16 } } },
    VERSE: { len: 64, text: `${FINE.drums}\n${FINE.bass}\n${FINE.riff}`, locks: { bass: { cutoff: 460 } } },
    CHORUS: { len: 64, text: `${FINE.drums.replace(EIGHTHS, 'xxxx xxxx xxxx xxxx')}\n${FINE.bass}\n${FINE.riff}\n${FINE.hook}\n${FINE.choir}` },
    BREAK: { len: 64, text: `\ncow:   ..x. ..xx ..x. ..x.\n${FINE.riff}\n${FINE.hook}\n${FINE.choir}`, locks: { hook: { amp: 0.2 } } },
    BUILD: {
      text: `
kick:  x... x... x... x...
snare: .... x... x.x. xxXX
cow:   ..x. ..x. x.x. xxxx
bass:  ${seqBass('d2', 'd3')}
choir: ${hold('d3+f#3+a3')}`,
      locks: { bass: { cutoff: 1100 } },
    },
    FILL: { text: `\nkick:  x... ..x. x... ....\nsnare: .... x... ..x. xXxX\ncow:   ..x. ..x. x..x .x.x` },
    OUTRO: { len: 64, text: `\nkick:  x... ..x. x... ..x.\ncow:   ..x. ..xx ..x. ..x.\n${FINE.riff}\n${FINE.choir}`, locks: { anvil: { amp: 0.3 } } },
  },
  fill: 'FILL',
  song: [['INTRO', 1], ['VERSE', 2], ['BUILD', 1], ['CHORUS', 2], ['BREAK', 1], ['BUILD', 1], ['CHORUS', 2], ['OUTRO', 1]],
});

export const SYNTHPOP_SONGS = [
  { id: 'hollow-saint', name: 'HOLLOW SAINT', style: 'DARK SYNTH-POP · 116', build: hollowSaint },
  { id: 'tin-gospel', name: 'TIN GOSPEL', style: 'DARK SYNTH-POP · 108', build: tinGospel },
  { id: 'pale-machine', name: 'PALE MACHINE', style: 'DARK SYNTH-POP · 124', build: paleMachine },
  { id: 'fine-print', name: 'FINE PRINT', style: 'DARK SYNTH-POP · 118', build: finePrint },
];
