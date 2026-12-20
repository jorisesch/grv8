// Songs that teach one trick. Each is small on purpose: open CODE while it
// plays and the lines you see are the whole lesson, ready to copy into your
// own song. All original, all synthesized.

import { buildSong } from './song-build.js';

// ---------------------------------------------------------------- POSE
// The ballroom rhythm: long, short, then a long note to land on, strong-weak-
// strong. Counting four steps per beat, the stab hits on step 1 (strong), step 4
// (weak) and step 5 (strong), and the last one holds to step 8. The second bar
// answers it a tone lower, two held hits on beats 3 and 4. 118 BPM, C minor,
// over plain house drums with a light swing that pulls step 4 late into step 5.

const C = 'c4+eb4+g4';
const BB = 'bb3+d4+f4';

const POSE = {
  kick: 'kick: x... x... x... x...',
  clap: 'clap: .... x... .... x...',
  chat: 'chat: xoxo xoxo xoxo xoxo',
  ohat: 'ohat: ..x. ..x. ..x. ..x.',
  rim: 'rim:  ...x ..x. .x.. ..x.',
  // the call (bar 1) and the answer (bar 2)
  stab: `stab: ${C}! . . ${C}'   ${C}! _ _ _   . . . .   . . . .   . . . .   . . . .   ${BB}! _ . .   ${BB}! _ _ _`,
  bass: 'bass: . . c2 .   . . c2 .   . . c2 .   . c3 . c2   . . a#1 .   . . a#1 .   . . a#1 .   . a#2 . a#1',
};
const DRUMS = `\n${POSE.kick}\n${POSE.clap}\n${POSE.chat}\n${POSE.ohat}`;

const pose = () => buildSong({
  name: 'POSE',
  bpm: 118,
  swing: 0.15,
  tracks: [
    ['KICK', 'kick', { amp: 0.95 }, { tune: 48, sweep: 5, pdecay: 0.035, decay: 0.32, click: 0.6, drive: 0.4 }],
    ['CLAP', 'clap', { amp: 0.48, revSend: 0.18 }, { tone: 1500, decay: 0.14, spread: 0.008, snap: 0.8 }],
    ['C.HAT', 'hat', { amp: 0.22, pan: 0.2 }, { decay: 0.03, tone: 10500, metal: 0.45 }],
    ['O.HAT', 'hat', { amp: 0.22, pan: -0.15 }, { decay: 0.14, tone: 9500, metal: 0.6 }],
    ['RIM', 'perc', { amp: 0.2, pan: -0.3 }, { freq: 1100, decay: 0.03, bend: 1, noise: 0.3, ring: 0.4 }],
    ['BASS', 'bass', { amp: 0.6, fxDist: 0.2 }, { wave: 0.8, sub: 0.5, cutoff: 650, res: 0.35, envAmt: 0.6, fdecay: 0.05, drive: 0.45, release: 0.03 }],
    ['STAB', 'stab', { amp: 0.34, revSend: 0.2, dlySend: 0.1, fxDist: 0.25 }, { detune: 0.35, cutoff: 4500, res: 0.3, envAmt: 0.6, fdecay: 0.06, attack: 0.002, release: 0.06 }],
    ['SWEEP', 'sweep', { amp: 0.22, revSend: 0.5 }, { lo: 300, hi: 10000, res: 0.4, dir: 1 }],
  ],
  master: { volume: 0.78, duck: 0.55, duckRelease: 0.12, revSize: 0.45, revDamp: 0.6, dlyFb: 0.25 },
  parts: {
    DRUMS: { len: 32, text: DRUMS },
    POSE: { len: 32, text: `${DRUMS}\n${POSE.rim}\n${POSE.stab}\n${POSE.bass}` },
    BARE: { len: 32, text: `\n${POSE.clap}\n${POSE.stab}`, locks: { stab: { cutoff: 2500 } } },
    BUILD: {
      len: 32,
      text: `
kick:  x... x... x... x...   x... x... x.x. ....
clap:  .... x... .... x...   x.x. x.x. xxxx xxXX
stab:  ${C}! . . ${C}'   ${C}! _ _ _   ${C}! . . ${C}'   ${C}! _ _ _   ${C}! . ${C}' .   ${C}! . ${C}' .   ${C} ${C} ${C} ${C}   ${C}! . . .
sweep: x___ ____ ____ ____   ____ ____ ____ ____`,
    },
    FILL: { text: `\nkick: x... x... x... ....\nclap: .... x... ..x. x.xx\nrim:  ..x. ..x. xxxx xxxx` },
  },
  fill: 'FILL',
  song: [['DRUMS', 2], ['POSE', 4], ['BARE', 2], ['BUILD', 1], ['POSE', 4], ['DRUMS', 1]],
});

export const LESSON_SONGS = [
  { id: 'pose', name: 'POSE', style: 'BALLROOM RHYTHM LESSON · 118', build: pose },
];
