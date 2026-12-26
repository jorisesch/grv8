// The song library: complete projects you can load from the SONGS menu.
// Each song sets up its own 8 tracks (machines and sound settings), its
// parts in live-code notation, and a chain.

import { KITS, applyKit } from './presets.js';
import { demoProject } from './project.js';
import { bars, buildSong, hold } from './song-build.js';
import { MORE_SONGS } from './songs-more.js';
import { EDM_SONGS } from './songs-edm.js';
import { PROG_SONGS } from './songs-prog.js';
import { SYNTHPOP_SONGS } from './songs-synthpop.js';
import { IBIZA_SONGS } from './songs-ibiza.js';
import { BEACH_SONGS } from './songs-beach.js';
import { STEEL_SONGS } from './songs-steel.js';
import { CLIFF_SONGS } from './songs-cliff.js';
import { CLASSICAL_SONGS } from './songs-classical.js';
import { REMAKE_SONGS } from './songs-remakes.js';
import { SESSION_SONGS } from './songs-sessions.js';
import { SUPERSAW_SONGS } from './songs-supersaw.js';
import { INFINITY_NAME, UMBRA_NAME, buildInfinity, buildUmbra } from './songs-infinity.js';

// ---------------------------------------------------------------- ACID RAIN
// Acid techno, 134 BPM, A minor. One resonant bass line; the parts open and
// close its filter with parameter locks.

const ACID_DRUMS = `
kick:  X... x... X... x...
clap:  .... x... .... x...
chat:  xox. xox. xox. xoxo
ohat:  ..x. ..x. ..x. ..x.`;

const acidRain = () => buildSong({
  name: 'ACID RAIN',
  bpm: 134,
  tracks: [
    ['KICK', 'kick', { amp: 0.95 }, { tune: 48, decay: 0.38, drive: 0.5, click: 0.5 }],
    ['CLAP', 'clap', { amp: 0.5, revSend: 0.25 }, { decay: 0.2 }],
    ['C.HAT', 'hat', { amp: 0.3, pan: 0.2 }, { decay: 0.035 }],
    ['O.HAT', 'hat', { amp: 0.3, pan: -0.2 }, { decay: 0.22, tone: 9500, metal: 0.7 }],
    ['RIM', 'perc', { amp: 0.4, pan: 0.3, revSend: 0.2, dlySend: 0.35 }, { freq: 820, decay: 0.06, noise: 0.1, ring: 0.5 }],
    ['ACID', 'bass', { amp: 0.55, dlySend: 0.12 }, { wave: 0, sub: 0.15, cutoff: 320, res: 0.85, envAmt: 0.75, fdecay: 0.12, drive: 0.55, release: 0.03 }],
    ['STAB', 'stab', { amp: 0.3, revSend: 0.45, dlySend: 0.4 }, { cutoff: 2200, detune: 0.4, release: 0.25 }],
    ['SWEEP', 'sweep', { amp: 0.25, revSend: 0.4 }, {}],
  ],
  master: { duck: 0.5, dlyFb: 0.55, revSize: 0.6 },
  parts: {
    INTRO: {
      text: `
kick:  x... x... x... x...
chat:  ..x. ..x. ..x. ..x.
acid:  a1 . a1' .   . a1 . .   a1 . a1' .   . a1 c2' .`,
      locks: { acid: { cutoff: 160 } },
    },
    GROOVE: {
      text: `${ACID_DRUMS}
rim:   ...x ..x. .x.. x..x?
acid:  a1 a1 a2' a1!   . a1 c2 a1'   a1 g1! a2 a1   . a1 d#2! c2`,
    },
    BUILD: {
      text: `
kick:  x... x... x.x. xxxx
clap:  .... x... x.x. xxxx
chat:  xxxx xxxx xxxx xxxX
sweep: x___ ____ ____ ____
acid:  a1 a2 a1 a2!   a1 a2 a1 a2!   a2 a2 a2! a2   a2! a2 a3! a3!`,
      locks: { acid: { cutoff: 700 } },
    },
    PEAK: {
      text: `${ACID_DRUMS}
rim:   x..x ..x. .x.x x.x?.
acid:  a1! a1 a2' a1!   c2 a1 c3! a1'   a1 g1! a2 a1!   d#2 a1 d#3! c2
stab:  . . . .   . . a3+c4+e4 .   . . . .   . a3+c4+e4 . .`,
      locks: { acid: { cutoff: 950, envAmt: 0.9 } },
    },
    BREAK: {
      text: `
rim:   ...x .... ..x. ....
sweep: .... .... x___ ____
acid:  a1 _ _ _   . . a2' .   a1 _ _ .   c2' . g1 _
stab:  a3+c4+e4' . . .   . . . .   g3+c4+e4' . . .   . . . .`,
      locks: { acid: { cutoff: 240 } },
    },
    FILL: {
      text: `
kick:  x.x. x.x. xxxx xxxx
clap:  .... x... x.x. XXXX
chat:  xxxx xxxx xxxx xxxx`,
    },
    OUTRO: {
      text: `
kick:  x... x... x... x...
chat:  ..x. ..x. ..x. ..x.
acid:  a1 . . .   . a1' . .`,
      locks: { acid: { cutoff: 180 } },
    },
  },
  fill: 'FILL',
  song: [['INTRO', 2], ['GROOVE', 4], ['BUILD', 1], ['PEAK', 4], ['BREAK', 2], ['BUILD', 1], ['PEAK', 4], ['OUTRO', 2]],
});

// ---------------------------------------------------------------- GLASS HOUSE
// Melodic house, 122 BPM with a little swing. Dm - Bb - F - C over two bars.

const GLASS = {
  bass: 'bass:  d2 . . d2   . . d2 .   a#1 . . a#1   . . a#1 .   f1 . . f1   . . f1 .   c2 . . c2   . . c2 e2\'',
  arp: 'arp:   d4 . f4 a4   . d5 a4 .   d4 . f4 a#4   . d5 a#4 .   c4 . f4 a4   . c5 a4 .   c4 . e4 g4   . c5 g4 .',
  keys: 'keys:  . . d4+f4+a4 .   . d4+f4+a4\' . .   . . d4+f4+a#4 .   . d4+f4+a#4\' . .   . . c4+f4+a4 .   . c4+f4+a4\' . .   . . c4+e4+g4 .   . c4+e4+g4\' . .',
  pad: 'pad:   d3+a3+f4 _ _ _   _ _ _ _   a#2+f3+d4 _ _ _   _ _ _ _   f3+c4+a4 _ _ _   _ _ _ _   c3+g3+e4 _ _ _   _ _ _ _',
};

const glassHouse = () => buildSong({
  name: 'GLASS HOUSE',
  bpm: 122,
  swing: 0.12,
  tracks: [
    ['KICK', 'kick', { amp: 0.9 }, { tune: 44, decay: 0.5, drive: 0.2, click: 0.3 }],
    ['CLAP', 'clap', { amp: 0.45, revSend: 0.3 }, { tone: 1400, decay: 0.3 }],
    ['C.HAT', 'hat', { amp: 0.28, pan: 0.15 }, { decay: 0.06, metal: 0.3 }],
    ['SHKR', 'hat', { amp: 0.2, pan: -0.25 }, { decay: 0.03, tone: 11000, metal: 0.1 }],
    ['BASS', 'bass', { amp: 0.6 }, { wave: 0.7, sub: 0.6, cutoff: 480, res: 0.15, envAmt: 0.35, fdecay: 0.2, drive: 0.15, release: 0.08 }],
    ['ARP', 'pluck', { amp: 0.32, pan: 0.2, revSend: 0.3, dlySend: 0.45 }, { index: 1.4, ratio: 2, decay: 0.35, cutoff: 5000 }],
    ['KEYS', 'stab', { amp: 0.26, pan: -0.15, revSend: 0.35, dlySend: 0.2 }, { detune: 0.15, cutoff: 1500, envAmt: 0.3, release: 0.35 }],
    ['PAD', 'pad', { amp: 0.24, revSend: 0.6 }, { attack: 0.6, release: 1.6, cutoff: 1500, motion: 0.4 }],
  ],
  master: { duck: 0.65, duckRelease: 0.22, revSize: 0.8, dlyFb: 0.5 },
  parts: {
    INTRO: {
      len: 32,
      text: `
chat:  ..x. ..x. ..x. ..x.
shkr:  xoxo xoxo xoxo xoxo
${GLASS.arp}
${GLASS.pad}`,
      locks: { arp: { amp: 0.18 } },
    },
    GROOVE: {
      len: 32,
      text: `
kick:  x... x... x... x...
clap:  .... x... .... x...
chat:  ..x. ..x. ..x. ..x.
shkr:  xoxo xoxo xoxo xoxX
${GLASS.bass}
${GLASS.keys}
${GLASS.pad}`,
    },
    LIFT: {
      len: 32,
      text: `
kick:  x... x... x... x...
clap:  .... x... .... x..o
chat:  ..x. ..x. ..x. ..xx
shkr:  xoxo xoxo xoxo xoxX
${GLASS.bass}
${GLASS.arp}
${GLASS.keys}
${GLASS.pad}`,
    },
    BREAK: {
      len: 32,
      text: `
shkr:  x.o. x.o. x.o. x.o.
${GLASS.arp}
${GLASS.keys}
${GLASS.pad}`,
      locks: { keys: { cutoff: 700 } },
    },
    FILL: {
      text: `
kick:  x... x... x... ....
clap:  .... x... ..x. x.xx
shkr:  xxxx xxxx xxxx xxxx`,
    },
    OUTRO: {
      len: 32,
      text: `
kick:  x... x... x... x...
shkr:  xoxo xoxo xoxo xoxo
${GLASS.pad}`,
    },
  },
  fill: 'FILL',
  song: [['INTRO', 1], ['GROOVE', 2], ['LIFT', 2], ['BREAK', 1], ['LIFT', 2], ['OUTRO', 1]],
});

// ---------------------------------------------------------------- NIGHT BUS
// Drum and bass, 174 BPM, E minor. Two-step drums with ghost notes and a
// growling held bass.

const BUS = {
  drums: `
kick:  x... .... ..x. ....
snare: .... X... .... X...
chat:  x.x. x.x. x.x. x.xx
ghst:  .o.. ..o. .o.. ...o`,
  reese: 'reese: e1 _ _ _   _ _ . e1   . . g1 _   _ _ . .   e1 _ _ _   _ _ . e1   . . d1 _   _ _ f#1 _',
  roll: 'reese: e1 _ . e1   _ . g1 _   . e1 _ .   a1 _ g1 _   e1 _ . e1   _ . g1 _   . d1 _ .   f#1 _ d1 _',
  pad: 'pad:   e3+b3+g4 _ _ _   _ _ _ _   _ _ _ _   _ _ _ _   c3+g3+e4 _ _ _   _ _ _ _   d3+a3+f#4 _ _ _   _ _ _ _',
  stab: 'stab:  . . . .   . . e4+g4+b4 .   . . . .   . . . .   . . . .   . . . e4+g4+b4\'   . . d4+f#4+a4 .   . . . .',
};

const nightBus = () => buildSong({
  name: 'NIGHT BUS',
  bpm: 174,
  tracks: [
    ['KICK', 'kick', { amp: 0.9 }, { tune: 55, sweep: 5, decay: 0.22, click: 0.6, drive: 0.4 }],
    ['SNARE', 'snare', { amp: 0.7, revSend: 0.15 }, { tune: 200, decay: 0.18, snap: 0.8, tone: 0.6 }],
    ['C.HAT', 'hat', { amp: 0.26, pan: 0.2 }, { decay: 0.03, tone: 9000 }],
    ['RIDE', 'hat', { amp: 0.2, pan: -0.2, revSend: 0.1 }, { decay: 0.18, tone: 7000, metal: 0.85 }],
    ['GHST', 'perc', { amp: 0.3, pan: -0.1, revSend: 0.1, dlySend: 0 }, { freq: 220, decay: 0.05, noise: 0.8, ring: 0, bend: 1.2 }],
    ['REESE', 'bass', { amp: 0.62 }, { wave: 0.15, sub: 0.7, cutoff: 520, res: 0.4, envAmt: 0.3, fdecay: 0.3, drive: 0.7, release: 0.1 }],
    ['STAB', 'stab', { amp: 0.26, revSend: 0.5, dlySend: 0.5 }, { cutoff: 2600, detune: 0.35, release: 0.3 }],
    ['PAD', 'pad', { amp: 0.26, revSend: 0.6 }, { attack: 0.8, release: 2, cutoff: 1300, motion: 0.5 }],
  ],
  master: { duck: 0.35, duckRelease: 0.1, revSize: 0.85, dlyFb: 0.5 },
  parts: {
    INTRO: {
      len: 32,
      text: `
chat:  x.x. x.x. x.x. x.xx
ghst:  .o.. ..o. .o.. ...o
${BUS.stab}
${BUS.pad}`,
    },
    BUILD: {
      text: `
kick:  x... x... x.x. xxxx
snare: .... x... x.x. xxXX
chat:  xxxx xxxx xxxx xxxx
reese: e1 _ _ _   _ _ _ _   e2 _ _ _   e2 e2 e2! e2!`,
      locks: { reese: { cutoff: 1400 } },
    },
    DROP: {
      len: 32,
      text: `${BUS.drums}
ride:  x... x... x... x...
${BUS.reese}
${BUS.stab}
${BUS.pad}`,
    },
    ROLL: {
      len: 32,
      text: `
kick:  x.x. .... ..x. ....
snare: .... X..o .o.. X.oo
chat:  x.x. x.x. x.x. x.xx
ride:  x.x. x.x. x.x. x.x.
ghst:  .o.. ..o. .o.. ...o
${BUS.roll}
${BUS.pad}`,
      locks: { reese: { cutoff: 900, res: 0.55 } },
    },
    BREAK: {
      len: 32,
      text: `
ghst:  .o.. ..o. .o.. ...o
${BUS.stab}
${BUS.pad}`,
    },
    FILL: {
      text: `
kick:  x... x... .... ....
snare: x.x. x.x. xxxx XXXX`,
    },
    OUTRO: {
      len: 32,
      text: `
chat:  x.x. x.x. x.x. x.x.
${BUS.pad}`,
    },
  },
  fill: 'FILL',
  song: [['INTRO', 1], ['BUILD', 1], ['DROP', 2], ['ROLL', 2], ['BREAK', 1], ['BUILD', 1], ['DROP', 2], ['OUTRO', 1]],
});

// Helpers for songs written one bar per chord: each returns 16 steps.

// ---------------------------------------------------------------- AURORA LINE
// Trance, 138 BPM, F# minor: F#m - D - A - E, one bar each (64-step parts).

const AURORA = {
  bass: 'bass:  ' + bars((n) => `. ${n} ${n} ${n}   `.repeat(4), ['f#1', 'd1', 'a1', 'e1']),
  arp: 'arp:   ' + bars((a, b, c, d) => `${a} . ${b} ${c}   . ${d} ${c} .   ${b} . ${c} ${d}   . ${c} ${b} .`,
    [['f#4', 'a4', 'c#5', 'f#5'], ['d4', 'f#4', 'a4', 'd5'], ['e4', 'a4', 'c#5', 'e5'], ['e4', 'g#4', 'b4', 'e5']]),
  lead: `lead:  c#5 _ _ _   . . b4 _   a4 _ _ _   . . g#4 a4
         f#4 _ _ _   _ _ a4 _   f#4 _ _ _   . . . .
         e5 _ _ _   . . c#5 _   b4 _ _ _   . . a4 b4
         g#4 _ _ _   _ _ b4 _   e4 _ _ _   _ _ . .`.replace(/\n\s+/g, '   '),
  pad: 'pad:   ' + bars(hold, ['f#3+a3+c#4', 'd3+f#3+a3', 'e3+a3+c#4', 'e3+g#3+b3']),
};

const auroraLine = () => buildSong({
  name: 'AURORA LINE',
  bpm: 138,
  tracks: [
    ['KICK', 'kick', { amp: 0.95 }, { tune: 47, decay: 0.4, drive: 0.35, click: 0.5 }],
    ['CLAP', 'clap', { amp: 0.5, revSend: 0.3 }, { decay: 0.22 }],
    ['C.HAT', 'hat', { amp: 0.28, pan: 0.15 }, { decay: 0.04 }],
    ['O.HAT', 'hat', { amp: 0.3, pan: -0.15 }, { decay: 0.2, tone: 9500, metal: 0.6 }],
    ['BASS', 'bass', { amp: 0.58 }, { wave: 0.2, sub: 0.6, cutoff: 500, res: 0.25, envAmt: 0.5, fdecay: 0.12, drive: 0.3, release: 0.04 }],
    ['ARP', 'pluck', { amp: 0.3, pan: 0.2, revSend: 0.35, dlySend: 0.5 }, { index: 1.8, ratio: 2, decay: 0.25, cutoff: 6500 }],
    ['LEAD', 'stab', { amp: 0.3, revSend: 0.45, dlySend: 0.35 }, { detune: 0.45, cutoff: 2600, envAmt: 0.3, release: 0.3 }],
    ['PAD', 'pad', { amp: 0.24, revSend: 0.6 }, { attack: 0.5, release: 1.5, cutoff: 1700, motion: 0.4 }],
  ],
  master: { duck: 0.7, duckRelease: 0.16, revSize: 0.85, dlyFb: 0.5 },
  parts: {
    INTRO: {
      len: 64,
      text: `
kick:  x... x... x... x...
chat:  ..x. ..x. ..x. ..x.
${AURORA.arp}
${AURORA.pad}`,
      locks: { arp: { amp: 0.16, cutoff: 2500 } },
    },
    BUILD: {
      text: `
kick:  x... x... x.x. xxxx
clap:  .... x... x.x. xxXX
chat:  xxxx xxxx xxxx xxxx
bass:  f#1 f#1 f#1 f#1   f#1 f#1 f#1 f#1   f#2 f#2 f#2 f#2   f#2! f#2! f#2! f#2!
lead:  . . f#4+a4+c#5 .   . . f#4+a4+c#5 .   . f#4+a4+c#5 . f#4+a4+c#5   f#4+a4+c#5 f#4+a4+c#5 f#4+a4+c#5! f#4+a4+c#5!
pad:   ${hold('f#3+a3+c#4')}`,
      locks: { bass: { cutoff: 1100 } },
    },
    DROP: {
      len: 64,
      text: `
kick:  X... x... X... x...
clap:  .... X... .... X...
chat:  xoxo xoxo xoxo xoxX
ohat:  ..x. ..x. ..x. ..x.
${AURORA.bass}
${AURORA.arp}
${AURORA.lead}
${AURORA.pad}`,
    },
    BREAK: {
      len: 64,
      text: `
${AURORA.arp}
${AURORA.lead}
${AURORA.pad}`,
      locks: { arp: { amp: 0.2 }, lead: { cutoff: 1500 } },
    },
    FILL: {
      text: `
kick:  x... x... x.x. ....
clap:  .... x... x.xx xxXX
chat:  xxxx xxxx xxxx xxxx`,
    },
    OUTRO: {
      text: `
kick:  x... x... x... x...
chat:  ..x. ..x. ..x. ..x.
bass:  . f#1 f#1 f#1   . f#1 f#1 f#1   . f#1 f#1 f#1   . f#1 f#1 f#1`,
      locks: { bass: { cutoff: 260 } },
    },
  },
  fill: 'FILL',
  song: [['INTRO', 1], ['BUILD', 1], ['DROP', 2], ['BREAK', 1], ['BUILD', 1], ['DROP', 2], ['OUTRO', 4]],
});

// ---------------------------------------------------------------- CONCRETE
// Hypnotic techno, 130 BPM, around D: a rumbling bass, a dub chord in the
// delay, rim and tom patterns that shift against the kick.

const CONCRETE_RUMBLE = "rumble: . d1 d1' .   . d1 . d1'   . d1 d1' .   . d1 . .";

const concrete = () => buildSong({
  name: 'CONCRETE',
  bpm: 130,
  tracks: [
    ['KICK', 'kick', { amp: 0.95 }, { tune: 42, decay: 0.6, drive: 0.6, click: 0.35 }],
    ['RIM', 'perc', { amp: 0.4, pan: 0.25, revSend: 0.25, dlySend: 0.3 }, { freq: 900, decay: 0.05, noise: 0.15, ring: 0.4 }],
    ['C.HAT', 'hat', { amp: 0.26, pan: -0.15 }, { decay: 0.03, tone: 9000 }],
    ['O.HAT', 'hat', { amp: 0.26, pan: 0.15 }, { decay: 0.25, tone: 8500, metal: 0.75 }],
    ['TOM', 'perc', { amp: 0.45, pan: -0.25, revSend: 0.3 }, { freq: 110, decay: 0.25, bend: 1.8, noise: 0.05, ring: 0.2 }],
    ['RUMBLE', 'bass', { amp: 0.6, revSend: 0.25 }, { wave: 0, sub: 0.9, cutoff: 180, res: 0.2, envAmt: 0.3, fdecay: 0.2, drive: 0.5, release: 0.15 }],
    ['CHORD', 'stab', { amp: 0.28, pan: 0.1, revSend: 0.5, dlySend: 0.6 }, { detune: 0.2, cutoff: 900, envAmt: 0.5, release: 0.4 }],
    ['SWEEP', 'sweep', { amp: 0.22, revSend: 0.4 }, {}],
  ],
  master: { duck: 0.55, duckRelease: 0.2, revSize: 0.9, dlyFb: 0.6 },
  parts: {
    INTRO: {
      text: `
kick:  x... x... x... x...
chat:  ..x. ..x. ..x. ..x.
${CONCRETE_RUMBLE}`,
      locks: { rumble: { cutoff: 120 } },
    },
    GROOVE: {
      text: `
kick:  X... x... X... x...
rim:   ...x ..x. .x.. x...
chat:  ..x. ..x. ..x. ..xo
ohat:  .... .... .... ..x.
tom:   .... .... ...x ..x.
${CONCRETE_RUMBLE}
chord: . . . d4+f4+a4'   . . . .   . . d4+f4+a4 .   . . . .`,
    },
    BUILD: {
      text: `
kick:  x... x... x.x. xxxx
rim:   x.x. x.x. xxxx xxXX
chat:  xxxx xxxx xxxx xxxx
sweep: x___ ____ ____ ____
${CONCRETE_RUMBLE}
chord: d4+f4+a4 . d4+f4+a4 .   d4+f4+a4 . d4+f4+a4 .   d4+f4+a4 d4+f4+a4 d4+f4+a4 d4+f4+a4   d4+f4+a4! d4+f4+a4! d4+f4+a4! d4+f4+a4!`,
      locks: { chord: { cutoff: 2200 }, rumble: { cutoff: 320 } },
    },
    PEAK: {
      text: `
kick:  X... x... X... x...
rim:   ..x. .x.x ..x. x..x?
chat:  xoxo xoxo xoxo xoxX
ohat:  ..x. ..x. ..x. ..x.
tom:   ...x .... .x.x ..x.
${CONCRETE_RUMBLE}
chord: . . . d4+f4+a4   . . d#4+g4+a#4' .   . . d4+f4+a4 .   . d4+f4+a4' . .`,
      locks: { chord: { cutoff: 1500 }, rumble: { cutoff: 240 } },
    },
    BREAK: {
      text: `
rim:   ...x .... ..x. ....
tom:   x... .... .... ..x.
sweep: .... .... x___ ____
rumble: d1 _ _ _   _ _ _ _   _ _ _ _   . . . .
chord: d4+f4+a4 . . .   . . . .   . . . d#4+g4+a#4'   . . . .`,
      locks: { chord: { cutoff: 600 }, sweep: { dir: 0 } },
    },
    FILL: {
      text: `
kick:  x... x... .... ....
rim:   x.x. x.xx xxxx xxXX
tom:   .... ..x. x.x. xxxx`,
    },
    OUTRO: {
      text: `
kick:  x... x... x... x...
ohat:  ..x. ..x. ..x. ..x.
${CONCRETE_RUMBLE}`,
      locks: { rumble: { cutoff: 140 } },
    },
  },
  fill: 'FILL',
  song: [['INTRO', 4], ['GROOVE', 8], ['BUILD', 1], ['PEAK', 8], ['BREAK', 4], ['BUILD', 1], ['PEAK', 8], ['OUTRO', 4]],
});

// ---------------------------------------------------------------- LOW TIDE
// Two-step garage, 132 BPM with swing, C minor: Cm7 - Abmaj7 - Fm7 - G7.

const TIDE = {
  drums: `
kick:  x... ...x ..x. ....
snare: .... X... .... X...
chat:  ..x. ..x. ..x. ..xo
shkr:  x.xo x.xo x.xo x.xo`,
  bass: 'bass:  ' + bars((r, up) => `${r} _ . .   . . ${up}' .   . ${r} _ .   . . . ${r}'`,
    [['c2', 'c3'], ['g#1', 'g#2'], ['f1', 'f2'], ['g1', 'g2']]),
  keys: 'keys:  ' + bars((k) => `. . . ${k}   . . ${k}' .   . . . .   . ${k} . .`,
    ['c4+d#4+g4+a#4', 'g#3+c4+d#4+g4', 'f3+g#3+c4+d#4', 'g3+b3+d4+f4']),
  pluck: `pluck: g5 . d#5 .   . c5 . .   d#5 . . g5   . . . .
          g#5 . g5 .   . d#5 . .   c5 . . .   . . . .
          f5 . g#5 .   . c6 . .   g#5 . . f5   . . . .
          g5 . f5 .   . d5 . .   b4 . . d5   . . g5 .`.replace(/\n\s+/g, '   '),
  pad: 'pad:   ' + bars(hold, ['c3+g3+d#4', 'g#2+d#3+c4', 'f2+c3+g#3', 'g2+d3+b3']),
};

const lowTide = () => buildSong({
  name: 'LOW TIDE',
  bpm: 132,
  swing: 0.18,
  tracks: [
    ['KICK', 'kick', { amp: 0.9 }, { tune: 50, decay: 0.3, drive: 0.25, click: 0.5 }],
    ['SNARE', 'snare', { amp: 0.6, revSend: 0.2 }, { tune: 220, decay: 0.16, snap: 0.7, tone: 0.4 }],
    ['C.HAT', 'hat', { amp: 0.28, pan: 0.2 }, { decay: 0.05, metal: 0.35 }],
    ['SHKR', 'hat', { amp: 0.18, pan: -0.25 }, { decay: 0.03, tone: 11000, metal: 0.1 }],
    ['BASS', 'bass', { amp: 0.62 }, { wave: 1, sub: 0.8, cutoff: 700, res: 0.1, envAmt: 0.2, fdecay: 0.15, drive: 0.2, release: 0.06 }],
    ['KEYS', 'stab', { amp: 0.24, pan: -0.15, revSend: 0.35, dlySend: 0.25 }, { detune: 0.1, cutoff: 1800, envAmt: 0.3, release: 0.2 }],
    ['PLUCK', 'pluck', { amp: 0.28, pan: 0.2, revSend: 0.4, dlySend: 0.5 }, { index: 1.2, ratio: 3, decay: 0.3, cutoff: 5500 }],
    ['PAD', 'pad', { amp: 0.22, revSend: 0.6 }, { attack: 0.5, release: 1.4, cutoff: 1400, motion: 0.5 }],
  ],
  master: { duck: 0.45, duckRelease: 0.14, revSize: 0.75, dlyFb: 0.45 },
  parts: {
    INTRO: {
      len: 64,
      text: `
chat:  ..x. ..x. ..x. ..xo
shkr:  x.xo x.xo x.xo x.xo
${TIDE.keys}
${TIDE.pad}`,
      locks: { keys: { cutoff: 900 } },
    },
    GROOVE: { len: 64, text: `${TIDE.drums}\n${TIDE.bass}\n${TIDE.keys}\n${TIDE.pad}` },
    LIFT: { len: 64, text: `${TIDE.drums}\n${TIDE.bass}\n${TIDE.keys}\n${TIDE.pluck}\n${TIDE.pad}` },
    BREAK: {
      len: 64,
      text: `
shkr:  x..o x..o x..o x..o
${TIDE.pluck}
${TIDE.pad}`,
    },
    FILL: {
      text: `
kick:  x... ...x .... ....
snare: .... x... ..x. xxXX
shkr:  xxxx xxxx xxxx xxxx`,
    },
    OUTRO: {
      len: 64,
      text: `
kick:  x... ...x ..x. ....
shkr:  x.xo x.xo x.xo x.xo
${TIDE.pad}`,
    },
  },
  fill: 'FILL',
  song: [['INTRO', 1], ['GROOVE', 2], ['LIFT', 2], ['BREAK', 1], ['LIFT', 2], ['OUTRO', 1]],
});

// ---------------------------------------------------------------- NEON STATIC
// Synthwave, 108 BPM, A minor: Am - F - C - G with a singing lead.

const NEON = {
  drums: `
kick:  x... .... x.x. ....
snare: .... X... .... X...
chat:  x.x. x.x. x.x. x.xo`,
  bass: 'bass:  ' + bars((r) => `${r} . ${r} .   ${r} . ${r} .   ${r} . ${r} .   ${r} . ${r} ${r}'`, ['a1', 'f1', 'c2', 'g1']),
  arp: 'arp:   ' + bars((a, b, c, d) => `${a} ${b} ${c} ${d}   ${c} ${b} ${a} ${b}   ${c} ${d} ${c} ${b}   ${a} ${b} ${c} ${d}`,
    [['a3', 'c4', 'e4', 'a4'], ['f3', 'a3', 'c4', 'f4'], ['g3', 'c4', 'e4', 'g4'], ['g3', 'b3', 'd4', 'g4']]),
  lead: `lead:  e5 _ _ _   _ _ d5 _   c5 _ _ _   b4 _ c5 _
         a4 _ _ _   _ _ _ _   . . . .   c5 _ d5 _
         e5 _ _ _   _ _ g5 _   e5 _ _ _   d5 _ c5 _
         d5 _ _ _   _ _ _ _   b4 _ _ _   _ _ . .`.replace(/\n\s+/g, '   '),
  pad: 'pad:   ' + bars(hold, ['a3+c4+e4', 'f3+a3+c4', 'g3+c4+e4', 'g3+b3+d4']),
};

const neonStatic = () => buildSong({
  name: 'NEON STATIC',
  bpm: 108,
  tracks: [
    ['KICK', 'kick', { amp: 0.9 }, { tune: 48, decay: 0.35, drive: 0.3, click: 0.5 }],
    ['SNARE', 'snare', { amp: 0.7, revSend: 0.45 }, { tune: 170, decay: 0.32, snap: 0.7, tone: 0.6 }],
    ['C.HAT', 'hat', { amp: 0.24, pan: 0.2 }, { decay: 0.04 }],
    ['TOM', 'perc', { amp: 0.5, pan: -0.2, revSend: 0.4 }, { freq: 140, decay: 0.3, bend: 2, noise: 0.05, ring: 0.2 }],
    ['BASS', 'bass', { amp: 0.6 }, { wave: 0, sub: 0.5, cutoff: 600, res: 0.2, envAmt: 0.4, fdecay: 0.18, drive: 0.25, release: 0.06 }],
    ['ARP', 'pluck', { amp: 0.26, pan: 0.25, revSend: 0.3, dlySend: 0.4 }, { index: 1.6, ratio: 2, decay: 0.22, cutoff: 5000 }],
    ['LEAD', 'stab', { amp: 0.3, pan: -0.1, revSend: 0.45, dlySend: 0.4 }, { detune: 0.3, cutoff: 2400, envAmt: 0.3, attack: 0.01, release: 0.3 }],
    ['PAD', 'pad', { amp: 0.24, revSend: 0.6 }, { attack: 0.7, release: 1.8, cutoff: 1500, motion: 0.4 }],
  ],
  master: { duck: 0.4, duckRelease: 0.2, revSize: 0.85, dlyFb: 0.5 },
  parts: {
    INTRO: { len: 64, text: `\n${NEON.arp}\n${NEON.pad}`, locks: { arp: { cutoff: 2000 } } },
    VERSE: { len: 64, text: `${NEON.drums}\n${NEON.bass}\n${NEON.arp}\n${NEON.pad}` },
    BUILD: {
      text: `
kick:  x... x... x.x. xxxx
snare: .... x... x.x. xxXX
tom:   .... .... ..x. x.xx
bass:  g1 g1 g1 g1   g1 g1 g1 g1   g2 g2 g2 g2   g2! g2! g2! g2!
pad:   ${hold('g3+b3+d4')}`,
      locks: { bass: { cutoff: 1200 } },
    },
    DROP: { len: 64, text: `${NEON.drums}\ntom:   .... .... .... .... .... .... .... .... .... .... .... .... .... .... ..x. x.xx\n${NEON.bass}\n${NEON.arp}\n${NEON.lead}\n${NEON.pad}` },
    BREAK: { len: 64, text: `\n${NEON.lead}\n${NEON.pad}`, locks: { lead: { cutoff: 1400 } } },
    FILL: {
      text: `
kick:  x... .... x... ....
snare: .... x... ..x. xxXX
tom:   ..x. ..x. x.x. ....`,
    },
    OUTRO: { len: 64, text: `\nkick:  x... .... x.x. ....\n${NEON.arp}\n${NEON.pad}`, locks: { arp: { amp: 0.16 } } },
  },
  fill: 'FILL',
  song: [['INTRO', 1], ['VERSE', 1], ['BUILD', 1], ['DROP', 2], ['BREAK', 1], ['BUILD', 1], ['DROP', 2], ['OUTRO', 1]],
});

export const SONGS = [
  { id: 'first-light', name: 'FIRST LIGHT', style: 'EDM · 126', build: demoProject },
  { id: 'acid-rain', name: 'ACID RAIN', style: 'ACID TECHNO · 134', build: acidRain },
  { id: 'glass-house', name: 'GLASS HOUSE', style: 'MELODIC HOUSE · 122', build: glassHouse },
  { id: 'night-bus', name: 'NIGHT BUS', style: 'DRUM & BASS · 174', build: nightBus },
  { id: 'aurora-line', name: 'AURORA LINE', style: 'TRANCE · 138', build: auroraLine },
  { id: 'concrete', name: 'CONCRETE', style: 'HYPNOTIC TECHNO · 130', build: concrete },
  { id: 'low-tide', name: 'LOW TIDE', style: '2-STEP GARAGE · 132', build: lowTide },
  { id: 'neon-static', name: 'NEON STATIC', style: 'SYNTHWAVE · 108', build: neonStatic },
  ...MORE_SONGS,
  ...EDM_SONGS,
  ...PROG_SONGS,
  ...SYNTHPOP_SONGS,
  ...IBIZA_SONGS,
  ...BEACH_SONGS,
  ...STEEL_SONGS,
  ...CLIFF_SONGS,
  ...SUPERSAW_SONGS,
  ...CLASSICAL_SONGS,
  ...REMAKE_SONGS,
  ...SESSION_SONGS,
  // written afresh every time it plays; DJ mode keeps the selected channel playing (songs-infinity.js)
  { id: 'umbra', name: UMBRA_NAME, channel: true, style: 'DARK MELODIC TECHNO · PENUMBRA', build: () => buildUmbra() },
  { id: 'infinity', name: INFINITY_NAME, channel: true, style: 'ENDLESS · MIXED STYLES', build: () => buildInfinity() },
];

/** A song link accepts a library title or its stable id, e.g. high%20pulpit or high-pulpit. */
export function songFromSearch(search) {
  const query = new URLSearchParams(search);
  const title = query.get('song')?.trim().replace(/\s+/g, ' ').toLowerCase();
  if (!title) return null;
  const song = SONGS.find((song) => song.name.toLowerCase() === title || song.id === title);
  if (!song) return null;
  const kitId = query.get('kit')?.trim().toLowerCase();
  const kit = KITS.find((k) => k.id === kitId);
  if (!kit) return song;
  return { ...song, build() {
    const project = song.build();
    applyKit(project, kit);
    return project;
  } };
}

/**
 * The built-in sets (your own live in sets.js): a set is a list of songs that DJ mode plays in order. To regroup, edit this table
 * only: a set is a name, a line about it and the ids of its songs. A song left out of every set
 * shows up under OTHER, so nothing can get lost. UMBRA and INFINITY hold one song each, which
 * plays forever.
 */
export const SETS = [
  { name: 'FESTIVAL', about: 'MAIN STAGE EDM', songs: ['first-light', 'skyline', 'stargate', 'pulse-code', 'slapback', 'paper-planes', 'hammerfall'] },
  { name: 'HOUSE', about: 'MELODIC, DEEP, PIANO', songs: ['glass-house', 'halogen', 'mirage', 'sunlit'] },
  { name: 'TRANCE', about: 'UPLIFTING TO PSY', songs: ['rooftops', 'aurora-line', 'strobe-garden', 'northern-light', 'high-tide', 'glass-arrow', 'red-shift', 'event-horizon'] },
  { name: 'TECHNO & ACID', about: 'HYPNOTIC, DUB, 303', songs: ['concrete', 'rust-belt', 'black-ice', 'deep-field', 'monolith', 'acid-rain', 'voltage'] },
  { name: 'BODY MUSIC', about: 'EBM · THE BELGIAN COMMANDOS IN MIND', songs: ['body-machine', 'iron-lung', 'cold-chain', 'zero-sector', 'sodium'] },
  { name: 'STEEL AGE', about: '90S HARD EBM · LATE BELGIAN COMMANDOS IN MIND · SAMPLED', songs: ['kill-switch', 'black-box', 'static-faith', 'hard-currency', 'last-rites'] },
  { name: 'ROBOT FUNK', about: 'THE HELMET DUO IN MIND', songs: ['velvet-rope', 'chrome-heart', 'neon-static'] },
  { name: 'LONG FORM', about: 'THE GLOWING MOUSE IN MIND', songs: ['long-exposure', 'grid-fault', 'tidal-lock'] },
  { name: 'MASKED BALL', about: 'THE MASKED DJ IN MIND', songs: ['masquerade', 'violet-hour', 'trickster', 'blindfold'] },
  { name: 'SYNTH NOIR', about: 'LATE 80S BASILDON BOYS IN MIND', songs: ['hollow-saint', 'tin-gospel', 'pale-machine'] },
  { name: 'WHITE ISLE', about: 'IBIZA · MAIN ROOM TO AFTERPARTY', songs: ['terrace', 'blackout', 'seven-am', 'back-door'] },
  { name: 'CLIFF EDGE', about: 'MELODIC HOUSE & TECHNO · B2B ABOVE THE FJORD', songs: ['cliff-line', 'high-pulpit', 'fjord-glass', 'midnight-sun'] },
  { name: 'ST BARTHS', about: 'BEACH CLUB AT SUNSET', songs: ['salt-linen', 'sundowner', 'palm-shadow'] },
  { name: 'BASS & BREAKS', about: 'DRUM & BASS, GARAGE, DUBSTEP', songs: ['night-bus', 'afterburn', 'overpass', 'low-tide', 'kite-string', 'low-orbit'] },
  { name: 'PENUMBRA', about: 'DARK MELODIC TECHNO', songs: ['afterglow', 'wire', 'penumbra', 'black-ice-umbra', 'dark-matter'] },
  { name: 'CLASSICAL', about: 'PACHELBEL, BACH, BEETHOVEN, GRIEG · PLAYED STRAIGHT', songs: ['canon-in-d', 'fifth-symphony', 'fur-elise', 'mountain-king', 'prelude-in-c-minor'] },
  { name: 'REMAKES', about: 'PACHELBEL, BACH, BEETHOVEN, GRIEG AS CLUB TRACKS', songs: ['ground-bass', 'baithoven', 'elise-after-dark', 'acid-king', 'well-tempered'] },
  { name: 'UMBRA', about: 'PLAYS FOREVER · DARK MELODIC TECHNO', songs: ['umbra'] },
  { name: 'INFINITY', about: 'PLAYS FOREVER · MIXED STYLES', songs: ['infinity'] },
];

/** The sets with their songs looked up: [{ name, about, songs: [song] }]. */
export function songSets() {
  const byId = new Map(SONGS.map((x) => [x.id, x]));
  const used = new Set();
  const out = SETS.map((a) => ({ name: a.name, about: a.about, songs: a.songs.map((id) => byId.get(id)).filter((x) => x && !used.has(x.id) && used.add(x.id)) }));
  const rest = SONGS.filter((x) => !used.has(x.id));
  if (rest.length) out.push({ name: 'OTHER', about: '', songs: rest });
  return out.filter((a) => a.songs.length);
}
