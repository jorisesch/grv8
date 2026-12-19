// Early 90s New York ballroom house with The Great Dame in mind: a tight
// straight groove where every sound is short and bites, finger snaps and a tambourine, a bouncing octave bass, the classic
// house piano, disco string stabs and vocal stabs in a spoken rhythm for the
// hook. No sampler: this is the dance floor, not the factory. All original
// (no melody, lyric, title or sample taken from a real song).

import { bars, buildSong } from './song-build.js';

const FOUR = 'x... x... x... x...';
const BACKBEAT = '.... x... .... x...';
const HATS = 'xoXo xoXo xoXo xoXx';

// ---------------------------------------------------------------- RUNWAY
// 117 BPM, dead straight, C minor with a soul turn: Cm9 - Fm9 - Abmaj7 - G7. The
// piano carries the verse, the strings and vocal stabs trade the chorus, and
// the break strips it down to piano, snaps and the vocal stabs.

const CM9 = 'c3+d#3+g3+a#3+d4';
const FM9 = 'f3+g#3+c4+d#4+g4';
const AB7 = 'g#3+c4+d#4+g4';
const G7 = 'g3+b3+d4+f4';
const CHORDS = [CM9, FM9, AB7, G7];

/** The house piano: 1, the a of 1, the and of 2, the e of 3, then a push into 4. */
const piano = (c) => `${c} . . ${c}   . . ${c} .   . ${c} . .   ${c} . ${c}' .`;
/** Octave bass bouncing on the eighths. */
const bounce = (r, o) => `${r} . ${o} .   ${r} . ${o} .   ${r} . ${o} .   ${r} ${o}' . ${o}`;
/** Disco string stabs answering the hook on the offbeats. */
const strings = (a, b, c) => `. . ${a}! .   . . ${a} .   . . ${b}! .   ${c} . . .`;

const WAY = {
  drums: `
kick:  ${FOUR}
snap:  ${BACKBEAT}
hat:   ${HATS}
tamb:  .... x... .... x..o`,
  bass: 'bass:  ' + bars(bounce, [['c2', 'c3'], ['f1', 'f2'], ['g#1', 'g#2'], ['g1', 'g2']]),
  piano: 'piano: ' + bars(piano, CHORDS),
  strings: 'strings: ' + bars(strings, [['g5', 'a#5', 'g5'], ['g#5', 'c6', 'g#5'], ['g5', 'd#5', 'c5'], ['f5', 'd5', 'b4']]),
  // The hook: vocal stabs in a spoken rhythm, strong-weak-strong landing on a held
  // note, three hits then five, in the gaps the strings leave.
  voice: 'voice: ' + [
    '. . . .   . . . .   . . . .   . . . .',
    "g4! . c5' .   d#5! _ _ .   . . . .   . . . .",
    '. . . .   . . . .   . . . .   . . . .',
    "c5! . a#4' .   c5! . g4' .   d#5! _ _ .   . . . .",
  ].join('   '),
};

const runway = () => buildSong({
  name: 'RUNWAY',
  bpm: 117,
  tracks: [
    ['KICK', 'kick', { amp: 0.95 }, { tune: 50, sweep: 5, pdecay: 0.035, decay: 0.3, click: 0.65, drive: 0.4 }],
    ['SNAP', 'clap', { amp: 0.5, revSend: 0.18 }, { tone: 3000, decay: 0.06, spread: 0.004, snap: 1 }],
    ['HAT', 'hat', { amp: 0.24, pan: 0.2 }, { decay: 0.025, tone: 11000, metal: 0.4 }],
    ['TAMB', 'hat', { amp: 0.2, pan: -0.3 }, { decay: 0.06, tone: 12500, metal: 0.85 }],
    ['BASS', 'bass', { amp: 0.62, fxDist: 0.2 }, { wave: 0.8, sub: 0.5, cutoff: 600, res: 0.4, envAmt: 0.7, fdecay: 0.05, drive: 0.45, release: 0.02 }],
    ['PIANO', 'pluck', { amp: 0.34, pan: 0.1, revSend: 0.15, dlySend: 0.08 }, { index: 2.2, ratio: 1, decay: 0.18, cutoff: 7000 }],
    ['STRINGS', 'stab', { amp: 0.28, pan: -0.2, revSend: 0.25, fxDist: 0.15 }, { detune: 0.45, cutoff: 5000, res: 0.3, envAmt: 0.6, fdecay: 0.06, attack: 0.002, release: 0.08 }],
    ['VOICE', 'vox', { amp: 0.4, pan: 0.05, revSend: 0.25, dlySend: 0.2, fxDist: 0.25 }, { vowel: 0.3, talk: 0.6, rate: 0.04, buzz: 0.7, detune: 0.15, bright: 0.85, attack: 0.002, release: 0.06 }],
  ],
  master: { volume: 0.78, duck: 0.5, duckRelease: 0.1, revSize: 0.45, revDamp: 0.6, dlyFb: 0.25 },
  parts: {
    INTRO: {
      len: 64,
      text: `\nkick:  ${FOUR}\nhat:   ${HATS}\ntamb:  .... x... .... x..o\n${WAY.piano}`,
      locks: { piano: { cutoff: 900 } },
    },
    VERSE: { len: 64, text: `${WAY.drums}\n${WAY.bass}\n${WAY.piano}` },
    CHORUS: { len: 64, text: `${WAY.drums}\n${WAY.bass}\n${WAY.piano}\n${WAY.strings}\n${WAY.voice}` },
    BREAK: {
      len: 64,
      text: `\nsnap:  ${BACKBEAT}\n${WAY.piano}\n${WAY.voice}`,
      locks: { piano: { decay: 0.3, cutoff: 4500 } },
    },
    BUILD: {
      text: `
kick:  x... x... x... x...
snap:  .... x... x.x. xxXX
hat:   xoXo xoXo xxxx xxxx
piano: ${G7} . ${G7} .   ${G7} . ${G7} .   ${G7} ${G7} ${G7} ${G7}   ${G7}! . . .
bass:  g1 . g2 .   g1 . g2 .   g1 g2 g1 g2   g1! . . .`,
    },
    FILL: { text: `\nkick:  x... x... x... ....\nsnap:  .... x... ..x. x.xx\ntamb:  x.x. x.x. xxxx xxxx` },
    OUTRO: { len: 64, text: `\nkick:  ${FOUR}\nhat:   ${HATS}\n${WAY.bass}\n${WAY.piano}`, locks: { piano: { cutoff: 1200 } } },
  },
  fill: 'FILL',
  song: [['INTRO', 1], ['VERSE', 2], ['CHORUS', 2], ['BREAK', 1], ['BUILD', 1], ['CHORUS', 2], ['VERSE', 1], ['OUTRO', 1]],
});

// ---------------------------------------------------------------- COVER SHOT
// 112 BPM, A minor (Am9 - Dm9 - Fmaj7 - E7). Slow and low: a long 808 kick on
// every beat, dum . dum . dum . dum, with three ticks running into the next
// bar, t t t DUM. A sub that sits on the kick, the sharp piano, string stabs
// and vocal stabs from RUNWAY, and an 808 cowbell and clap that come in later.

const AM9 = 'a2+c3+e3+g3+b3';
const DM9 = 'd3+f3+a3+c4+e4';
const FM7 = 'f3+a3+c4+e4';
const E7 = 'e3+g#3+b3+d4';

const SHOT = {
  kick: `kick:  ${FOUR}`,
  // t t t DUM: three ticks into the next downbeat, every bar
  tick: 'tick:  .... .... .... .xxx',
  clap: `clap:  ${BACKBEAT}`,
  bell: 'bell:  ..x. .... ..x. x...   ..x. .... ..x. ....',
  sub: 'sub:   ' + bars((r) => `${r} _ _ .   ${r} _ _ .   ${r} _ _ .   ${r} _ . ${r}'`, ['a1', 'd1', 'f1', 'e1']),
  piano: 'piano: ' + bars((c) => `. . ${c}! .   . ${c} . .   . . ${c}! .   . . . .`, [AM9, DM9, FM7, E7]),
  strings: 'strings: ' + bars((a, b) => `${a}! . . .   . . . .   ${b}! . ${b} .   . . . .`, [['e5', 'c5'], ['f5', 'd5'], ['e5', 'c5'], ['d5', 'b4']]),
  voice: 'voice: ' + [
    '. . . .   . . . .   . . . .   . . . .',
    "a4! . c5' .   e5! _ _ .   . . . .   . . . .",
    '. . . .   . . . .   . . . .   . . . .',
    "e5! . d5' .   e5! . c5' .   b4! _ _ .   . . . .",
  ].join('   '),
};

const coverShot = () => buildSong({
  name: 'COVER SHOT',
  bpm: 112,
  tracks: [
    ['KICK', 'kick', { amp: 1 }, { tune: 40, sweep: 3, pdecay: 0.05, decay: 1, click: 0.2, drive: 0.2 }],
    ['TICK', 'hat', { amp: 0.3, pan: 0.15 }, { tone: 7000, decay: 0.025, metal: 0.85 }],
    ['CLAP', 'clap', { amp: 0.45, revSend: 0.2 }, { tone: 1100, decay: 0.2, spread: 0.01, snap: 0.5 }],
    ['BELL', 'perc', { amp: 0.26, pan: -0.25, dlySend: 0.2 }, { freq: 560, decay: 0.12, bend: 1, noise: 0, ring: 1 }],
    ['SUB', 'bass', { amp: 0.5 }, { wave: 0, sub: 1, cutoff: 250, res: 0, envAmt: 0.2, fdecay: 0.1, drive: 0.25, release: 0.04 }],
    ['PIANO', 'pluck', { amp: 0.32, pan: 0.1, revSend: 0.15, dlySend: 0.1 }, { index: 2.2, ratio: 1, decay: 0.18, cutoff: 7000 }],
    ['STRINGS', 'stab', { amp: 0.28, pan: -0.2, revSend: 0.25, fxDist: 0.15 }, { detune: 0.45, cutoff: 5000, res: 0.3, envAmt: 0.6, fdecay: 0.06, attack: 0.002, release: 0.08 }],
    ['VOICE', 'vox', { amp: 0.4, pan: 0.05, revSend: 0.25, dlySend: 0.2, fxDist: 0.25 }, { vowel: 0.3, talk: 0.6, rate: 0.04, buzz: 0.7, detune: 0.15, bright: 0.85, attack: 0.002, release: 0.06 }],
  ],
  master: { volume: 0.78, duck: 0.6, duckRelease: 0.25, revSize: 0.45, revDamp: 0.6, dlyFb: 0.25 },
  parts: {
    INTRO: { len: 64, text: `\n${SHOT.kick}\n${SHOT.tick}` },
    VERSE: { len: 64, text: `\n${SHOT.kick}\n${SHOT.tick}\n${SHOT.sub}\n${SHOT.piano}` },
    CHORUS: { len: 64, text: `\n${SHOT.kick}\n${SHOT.tick}\n${SHOT.clap}\n${SHOT.bell}\n${SHOT.sub}\n${SHOT.piano}\n${SHOT.strings}\n${SHOT.voice}` },
    BREAK: { len: 64, text: `\n${SHOT.tick}\n${SHOT.voice}\n${SHOT.strings}` },
    BUILD: {
      text: `
kick:  x... x... x... x...
tick:  .xxx .xxx .xxx xxxx
clap:  .... x... x.x. xxXX`,
    },
    FILL: { text: `\nkick:  x... x... x... ....\ntick:  .xxx .xxx .xxx .xxx\nclap:  .... .... .... x.xx` },
    OUTRO: { len: 64, text: `\n${SHOT.kick}\n${SHOT.tick}\n${SHOT.sub}` },
  },
  fill: 'FILL',
  song: [['INTRO', 1], ['VERSE', 2], ['CHORUS', 2], ['BREAK', 1], ['BUILD', 1], ['CHORUS', 2], ['VERSE', 1], ['OUTRO', 1]],
});

export const BALLROOM_SONGS = [
  { id: 'runway', name: 'RUNWAY', style: 'BALLROOM HOUSE · 117', build: runway },
  { id: 'cover-shot', name: 'COVER SHOT', style: '808 BALLROOM HOUSE · 112', build: coverShot },
];
