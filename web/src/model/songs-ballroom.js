// Early 90s New York ballroom house with The Great Dame in mind: a swung
// groove, finger snaps and a tambourine, a bouncing octave bass, the classic
// house piano, disco string stabs and a sung chorus hook carried by the voice
// synth. No sampler: this is the dance floor, not the factory. All original
// (no melody, lyric, title or sample taken from a real song).

import { bars, buildSong } from './song-build.js';

const FOUR = 'x... x... x... x...';
const BACKBEAT = '.... x... .... x...';
const HATS = 'xoXo xoXo xoXo xoXx';

// ---------------------------------------------------------------- RUNWAY
// 117 BPM, swung, C minor with a soul turn: Cm9 - Fm9 - Abmaj7 - G7. The
// piano carries the verse, the strings answer the voice in the chorus, and
// the break strips it down to piano, snaps and the hook.

const CM9 = 'c3+d#3+g3+a#3+d4';
const FM9 = 'f3+g#3+c4+d#4+g4';
const AB7 = 'g#3+c4+d#4+g4';
const G7 = 'g3+b3+d4+f4';
const CHORDS = [CM9, FM9, AB7, G7];

/** The house piano: 1, the a of 1, the and of 2, the e of 3, then a push into 4. */
const piano = (c) => `${c} . . ${c}   . . ${c} .   . ${c} . .   ${c} . ${c}' .`;
/** Octave bass bouncing on the swung eighths. */
const bounce = (r, o) => `${r} . ${o} .   ${r} . ${o} .   ${r} . ${o} .   ${r} ${o}' . ${o}`;
/** Disco string stabs answering the hook on the offbeats. */
const strings = (a, b, c) => `. . ${a} .   . . ${a} .   . . ${b} .   ${c} . . .`;

const WAY = {
  drums: `
kick:  ${FOUR}
snap:  ${BACKBEAT}
hat:   ${HATS}
tamb:  .... x... .... x..o`,
  bass: 'bass:  ' + bars(bounce, [['c2', 'c3'], ['f1', 'f2'], ['g#1', 'g#2'], ['g1', 'g2']]),
  piano: 'piano: ' + bars(piano, CHORDS),
  strings: 'strings: ' + bars(strings, [['g5', 'a#5', 'g5'], ['g#5', 'c6', 'g#5'], ['g5', 'd#5', 'c5'], ['f5', 'd5', 'b4']]),
  // The chorus hook: a phrase that climbs, one that answers it, and a fall back home.
  voice: 'voice: ' + [
    'g4 _ _ g4   _ . a#4 _   g4 _ f4 _   d#4 _ _ .',
    'c5 _ _ c5   _ . a#4 _   g#4 _ g4 _   f4 _ _ .',
    'd#4 _ _ d#4   _ . g4 _   c5 _ _ a#4   _ _ g4 .',
    'g4 _ f4 _   d4 _ _ _   b3 _ _ _   . . . .',
  ].join('   '),
};

const runway = () => buildSong({
  name: 'RUNWAY',
  bpm: 117,
  swing: 0.18,
  tracks: [
    ['KICK', 'kick', { amp: 0.92 }, { tune: 48, sweep: 4, pdecay: 0.04, decay: 0.38, click: 0.35, drive: 0.15 }],
    ['SNAP', 'clap', { amp: 0.46, revSend: 0.35 }, { tone: 2600, decay: 0.08, spread: 0.004, snap: 1 }],
    ['HAT', 'hat', { amp: 0.22, pan: 0.2 }, { decay: 0.05, tone: 10000, metal: 0.35 }],
    ['TAMB', 'hat', { amp: 0.2, pan: -0.3, revSend: 0.15 }, { decay: 0.14, tone: 12000, metal: 0.85 }],
    ['BASS', 'bass', { amp: 0.62 }, { wave: 0.55, sub: 0.6, cutoff: 650, res: 0.2, envAmt: 0.45, fdecay: 0.1, drive: 0.15, release: 0.06 }],
    ['PIANO', 'pluck', { amp: 0.34, pan: 0.1, revSend: 0.3, dlySend: 0.15 }, { index: 1.3, ratio: 1, decay: 0.45, cutoff: 5000 }],
    ['STRINGS', 'stab', { amp: 0.26, pan: -0.2, revSend: 0.45, dlySend: 0.2 }, { detune: 0.55, cutoff: 4200, res: 0.1, envAmt: 0.3, fdecay: 0.15, attack: 0.008, release: 0.22 }],
    ['VOICE', 'vox', { amp: 0.34, pan: 0.05, revSend: 0.45, dlySend: 0.3 }, { vowel: 0.25, talk: 0.35, rate: 0.12, buzz: 0.35, detune: 0.25, bright: 0.65, attack: 0.02, release: 0.25 }],
  ],
  master: { volume: 0.78, duck: 0.45, duckRelease: 0.2, revSize: 0.7, dlyFb: 0.35 },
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
      locks: { piano: { decay: 1, cutoff: 3000 } },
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

export const BALLROOM_SONGS = [
  { id: 'runway', name: 'RUNWAY', style: 'BALLROOM HOUSE · 117', build: runway },
];
