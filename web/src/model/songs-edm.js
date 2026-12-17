// Sixteen more songs: twelve festival-side EDM songs (big room, trance, electro
// and slap house, future bass, melodic techno, hardstyle, dubstep, drum and
// bass), two cold EBM songs and two filtered, talkbox French house songs. Same shape
// as the other song files. Most parts are four bars (64 steps), every song has
// a FILL part for the FILL button, and the moving sounds use the engine LFOs.

import { bars, buildSong, hold } from './song-build.js';

const FOUR = 'x... x... x... x...';
const OFF = '..x. ..x. ..x. ..x.';
const SIXTEEN = 'xxxx xxxx xxxx xxxx';
const BACKBEAT = '.... x... .... x...';
const ROLL32 = 'x... x... x... x...   x.x. x.x. xxxx xxXX';
const SWEEP32 = 'x___ ____ ____ ____   ____ ____ ____ ____';
const rep = (s, n) => Array(n).fill(s).join('   ');
/** Bass that leaves the kick alone: three sixteenths after every beat. */
const rolling = (n) => rep(`. ${n} ${n} ${n}`, 4);
/** Bass on the off-beat only. */
const pump = (n) => rep(`. . ${n} .`, 4);
/** The trance gate rhythm for a chord. */
const gate = (c) => `${c} . ${c} ${c}'   . ${c} . ${c}   ${c} . ${c} ${c}'   . ${c} ${c} .`;
const KICK_FILL = 'x... x... x... ....';
const CLAP_FILL = '.... x... x.xx xxXX';

// ---------------------------------------------------------------- SKYLINE
// Big room, 128 BPM, F minor. A hard kick, an off-beat sub and one loud
// rhythmic lead; the break brings chords, the build a snare roll.

const SKY = {
  lead: `lead:  f4+f5 . . f4+f5   . . f4+f5 .   . g#4+g#5 . .   f4+f5 . d#4+d#5 .   f4+f5 . . f4+f5   . . f4+f5 .   . c5+c6 . .   a#4+a#5 . g#4+g#5 .   f4+f5 . . f4+f5   . . f4+f5 .   . g#4+g#5 . .   f4+f5 . d#4+d#5 .   g#4+g#5 . . g#4+g#5   . . a#4+a#5 .   . c5+c6 . .   d#5+d#6 . c5+c6 .`,
  pad: 'pad:   ' + bars(hold, ['f3+g#3+c4', 'c#3+f3+g#3', 'g#2+c3+d#3', 'd#3+g3+a#3']),
  bass: 'bass:  ' + bars(pump, ['f1', 'c#1', 'g#1', 'd#1']),
};

const skyline = () => buildSong({
  name: 'SKYLINE',
  bpm: 128,
  tracks: [
    ['KICK', 'kick', { amp: 0.98 }, { tune: 48, decay: 0.5, drive: 0.6, click: 0.6, sweep: 5 }],
    ['CLAP', 'clap', { amp: 0.5, revSend: 0.3 }, { tone: 1100, decay: 0.5, spread: 0.012, snap: 0.5 }],
    ['HAT', 'hat', { amp: 0.24, pan: 0.15 }, { decay: 0.12, tone: 9000 }],
    ['SNARE', 'snare', { amp: 0.5, revSend: 0.25 }, { tune: 200, decay: 0.16, snap: 0.8, tone: 0.5 }],
    ['BASS', 'bass', { amp: 0.62 }, { wave: 0.1, sub: 0.8, cutoff: 300, res: 0.1, envAmt: 0.3, fdecay: 0.1, drive: 0.4, release: 0.05 }],
    ['LEAD', 'stab', { amp: 0.34, revSend: 0.35, dlySend: 0.2 }, { detune: 0.45, cutoff: 5200, res: 0.25, envAmt: 0.5, fdecay: 0.12, release: 0.1 }],
    ['PAD', 'pad', { amp: 0.26, revSend: 0.6 }, { attack: 0.6, release: 1.8, cutoff: 1600, detune: 0.5, motion: 0.4 },
      [{ dest: 'cutoff', wave: 0, rate: 128, depth: 0.5 }]],
    ['SWEEP', 'sweep', { amp: 0.26, revSend: 0.4 }, {}],
  ],
  master: { duck: 0.75, duckRelease: 0.2, revSize: 0.8, dlyFb: 0.4 },
  parts: {
    INTRO: { len: 64, text: `\nkick:  ${FOUR}\nhat:   ${OFF}\n${SKY.bass}`, locks: { bass: { cutoff: 160 } } },
    VERSE: { len: 64, text: `\nkick:  ${FOUR}\nclap:  ${BACKBEAT}\nhat:   ${OFF}\n${SKY.bass}\n${SKY.lead}`, locks: { lead: { cutoff: 1200, amp: 0.22 } } },
    BREAK: { len: 64, text: `\n${SKY.pad}\n${SKY.lead}`, locks: { lead: { cutoff: 2200, release: 0.3, amp: 0.24 } } },
    BUILD: { len: 32, text: `\nkick:  ${ROLL32}\nsnare: ${ROLL32}\nsweep: ${SWEEP32}\npad:   ${hold('f3+g#3+c4', 32)}` },
    DROP: { len: 64, text: `\nkick:  ${FOUR}\nclap:  ${BACKBEAT}\nhat:   ${OFF}\n${SKY.bass}\n${SKY.lead}` },
    FILL: { text: `\nkick:  ${KICK_FILL}\nsnare: .... x... x.xx xxXX\nlead:  f4+f5 . . f4+f5   . . f4+f5 .   c5+c6 . c5+c6 .   . . . .` },
    OUTRO: { len: 64, text: `\nkick:  ${FOUR}\nhat:   ${OFF}\n${SKY.bass}\n${SKY.pad}` },
  },
  fill: 'FILL',
  song: [['INTRO', 1], ['VERSE', 1], ['BREAK', 1], ['BUILD', 1], ['DROP', 2], ['BREAK', 1], ['BUILD', 1], ['DROP', 2], ['OUTRO', 1]],
});

// ---------------------------------------------------------------- NORTHERN LIGHT
// Uplifting trance, 138 BPM, A minor (Am F C G). Rolling bass, a gated
// supersaw, a pluck arpeggio and a long lead over it all.

const NORTH = {
  drums: `\nkick:  ${FOUR}\nclap:  ${BACKBEAT}\nhat:   ${OFF}`,
  bass: 'bass:  ' + bars(rolling, ['a1', 'f1', 'c2', 'g1']),
  gate: 'gate:  ' + bars(gate, ['a3+c4+e4', 'a3+c4+f4', 'g3+c4+e4', 'g3+b3+d4']),
  arp: 'arp:   ' + bars((a, b, c) => rep(`${a} ${b} ${c} ${b}`, 4), [['a4', 'c5', 'e5'], ['a4', 'c5', 'f5'], ['g4', 'c5', 'e5'], ['g4', 'b4', 'd5']]),
  lead: 'lead:  e5 _ _ _   _ _ d5 _   c5 _ _ _   b4 _ c5 _   c5 _ _ _   _ _ a4 _   f5 _ _ _   e5 _ _ _   e5 _ _ _   _ _ g5 _   e5 _ _ _   d5 _ c5 _   d5 _ _ _   _ _ b4 _   g4 _ _ _   b4 _ d5 _',
  pad: 'pad:   ' + bars(hold, ['a2+e3+c4', 'f2+c3+a3', 'c3+g3+e4', 'g2+d3+b3']),
};

const northernLight = () => buildSong({
  name: 'NORTHERN LIGHT',
  bpm: 138,
  tracks: [
    ['KICK', 'kick', { amp: 0.92 }, { tune: 47, decay: 0.38, drive: 0.35, click: 0.5 }],
    ['CLAP', 'clap', { amp: 0.46, revSend: 0.35 }, { tone: 950, decay: 0.7, spread: 0.012, snap: 0.4 }],
    ['HAT', 'hat', { amp: 0.26, pan: -0.1 }, { decay: 0.16, tone: 9500, metal: 0.55 }],
    ['BASS', 'bass', { amp: 0.6 }, { wave: 0.2, sub: 0.5, cutoff: 750, res: 0.2, envAmt: 0.5, fdecay: 0.1, drive: 0.3, release: 0.04 }],
    ['GATE', 'stab', { amp: 0.24, revSend: 0.4, dlySend: 0.3 }, { detune: 0.5, cutoff: 3000, envAmt: 0.3, release: 0.12 },
      [{ dest: 'cutoff', wave: 0, rate: 256, depth: 0.6 }]],
    ['ARP', 'pluck', { amp: 0.26, pan: 0.2, revSend: 0.4, dlySend: 0.45 }, { index: 2.5, ratio: 2, decay: 0.22, cutoff: 7000 },
      [{ dest: 'cutoff', wave: 1, rate: 64, depth: 0.5 }]],
    ['LEAD', 'wave', { amp: 0.3, pan: -0.1, revSend: 0.5, dlySend: 0.5 }, { pos: 0.55, scan: 0.2, rate: 0.5, detune: 0.5, cutoff: 6500, attack: 0.01, release: 0.4 }],
    ['PAD', 'pad', { amp: 0.24, revSend: 0.65 }, { attack: 0.8, release: 2, cutoff: 1800, detune: 0.5, motion: 0.4 }],
  ],
  master: { duck: 0.7, duckRelease: 0.18, revSize: 0.88, dlyFb: 0.55 },
  parts: {
    INTRO: { len: 64, text: `\nkick:  ${FOUR}\nhat:   ${OFF}\n${NORTH.bass}`, locks: { bass: { cutoff: 300 } } },
    GROOVE: { len: 64, text: `${NORTH.drums}\n${NORTH.bass}\n${NORTH.gate}\n${NORTH.arp}`, locks: { gate: { cutoff: 1400 }, arp: { amp: 0.16 } } },
    BREAK: { len: 64, text: `\n${NORTH.arp}\n${NORTH.lead}\n${NORTH.pad}`, locks: { lead: { cutoff: 2600, release: 0.9 } } },
    BUILD: { len: 32, text: `\nkick:  ${ROLL32}\nclap:  ${ROLL32}\nhat:   ${SIXTEEN}\narp:   ${rep('a4 c5 e5 a5', 8)}\npad:   ${hold('a2+e3+c4', 32)}` },
    DROP: { len: 64, text: `${NORTH.drums}\n${NORTH.bass}\n${NORTH.gate}\n${NORTH.arp}\n${NORTH.lead}\n${NORTH.pad}` },
    FILL: { text: `\nkick:  ${KICK_FILL}\nclap:  ${CLAP_FILL}\narp:   a5 e5 c5 a4   e5 c5 a4 e4   a4 c5 e5 a5   c6 . . .` },
    OUTRO: { len: 64, text: `\nkick:  ${FOUR}\nhat:   ${OFF}\n${NORTH.gate}\n${NORTH.pad}`, locks: { gate: { amp: 0.15, cutoff: 1300 } } },
  },
  fill: 'FILL',
  song: [['INTRO', 1], ['GROOVE', 2], ['BREAK', 1], ['BUILD', 1], ['DROP', 2], ['BREAK', 1], ['BUILD', 1], ['DROP', 2], ['OUTRO', 1]],
});

// ---------------------------------------------------------------- PULSE CODE
// Electro house, 128 BPM, G minor. A growling FM bass riff whose tone an LFO
// keeps moving, short chord hits and a simple hook.

const PULSE = {
  drums: `\nkick:  ${FOUR}\nclap:  ${BACKBEAT}\nhat:   ${OFF}\ntick:  x.xx x.xx x.xx x.xx`,
  bass: "bass:  g1 . g1 g2'   . g1 . a#1   g1 . g1 g2'   . f1 . d2!   d#1 . d#1 d#2'   . d#1 . f1   d1 . d1 d2'   . d1 f1 a1!",
  stab: 'stab:  ' + bars((c) => `${c} . . ${c}   . . ${c} .   . . . .   . . . .`, ['g3+a#3+d4', 'g3+a#3+d#4']),
  hook: "hook:  d5 . . d5   . . c5 .   a#4 . . .   . . g4 .   d5 . . d5   . . f5 .   d5 . . .   . . . .   d5 . . d5   . . c5 .   a#4 . . .   . . g4 .   a#4 . . a#4   . . a4 .   g4 . . .   . . . .",
};

const pulseCode = () => buildSong({
  name: 'PULSE CODE',
  bpm: 128,
  tracks: [
    ['KICK', 'kick', { amp: 0.96 }, { tune: 49, decay: 0.36, drive: 0.5, click: 0.6 }],
    ['CLAP', 'clap', { amp: 0.5, revSend: 0.2 }, { tone: 1300, decay: 0.3, spread: 0.011, snap: 0.6 }],
    ['HAT', 'hat', { amp: 0.25, pan: 0.1 }, { decay: 0.1, tone: 9000, metal: 0.6 }],
    ['TICK', 'perc', { amp: 0.2, pan: -0.3 }, { freq: 900, decay: 0.04, bend: 1.2, noise: 0.5, ring: 0.1 }],
    ['BASS', 'fm', { amp: 0.52, fxDist: 0.3 }, { ratio: 1, index: 5, idecay: 0.18, feedback: 0.5, sub: 0.5, drive: 0.6, release: 0.06 },
      [{ dest: 'index', wave: 2, rate: 8, depth: 0.6 }]],
    ['STAB', 'stab', { amp: 0.26, revSend: 0.3, dlySend: 0.3 }, { detune: 0.35, cutoff: 3800, res: 0.3, envAmt: 0.6, fdecay: 0.1, release: 0.08 }],
    ['HOOK', 'wave', { amp: 0.28, pan: 0.1, revSend: 0.35, dlySend: 0.4 }, { pos: 0.8, scan: 0.4, rate: 2, detune: 0.3, cutoff: 5000, res: 0.3, attack: 0.003, release: 0.15 }],
    ['SWEEP', 'sweep', { amp: 0.24, revSend: 0.4 }, {}],
  ],
  master: { volume: 0.62, duck: 0.65, duckRelease: 0.16, revSize: 0.65, dlyFb: 0.45 },
  parts: {
    INTRO: { len: 32, text: `\nkick:  ${FOUR}\ntick:  x.xx x.xx x.xx x.xx\n${PULSE.bass}`, locks: { bass: { fxLpf: 500 } } },
    GROOVE: { len: 32, text: `${PULSE.drums}\n${PULSE.bass}\n${PULSE.stab}` },
    BREAK: { len: 64, text: `\ntick:  x.xx x.xx x.xx x.xx\n${PULSE.hook}\n${PULSE.stab}`, locks: { hook: { release: 0.5, cutoff: 2500 } } },
    BUILD: { len: 32, text: `\nkick:  ${ROLL32}\nclap:  ${ROLL32}\nsweep: ${SWEEP32}\nbass:  ${rep('g1 g1 g1 g1', 8)}`, locks: { bass: { fxLpf: 1500 } } },
    DROP: { len: 64, text: `${PULSE.drums}\n${PULSE.bass}\n${PULSE.stab}\n${PULSE.hook}` },
    FILL: { text: `\nkick:  ${KICK_FILL}\nclap:  ${CLAP_FILL}\nbass:  g2 g1 g2 g1   a#2 g1 d2 g1   g2! . g2! .   . . . .` },
    OUTRO: { len: 32, text: `\nkick:  ${FOUR}\nhat:   ${OFF}\n${PULSE.bass}`, locks: { bass: { fxLpf: 800 } } },
  },
  fill: 'FILL',
  song: [['INTRO', 2], ['GROOVE', 4], ['BREAK', 1], ['BUILD', 1], ['DROP', 2], ['GROOVE', 2], ['BUILD', 1], ['DROP', 2], ['OUTRO', 2]],
});

// ---------------------------------------------------------------- PAPER PLANES
// Future bass, 150 BPM at half speed, E flat major (Eb Cm Ab Bb). Wide chords
// that an LFO makes swell, a pluck melody on top and a slow, heavy beat.

const PLANES_CH = ['d#4+g4+a#4+d5', 'c4+d#4+g4+a#4', 'g#3+c4+d#4+g4', 'a#3+d4+f4+a#4'];
const PLANES = {
  drums: `\nkick:  x... ..x. .... ..x.\nsnare: .... .... x... ....\nhat:   x.x. x.x. x.xx x.x.`,
  sub: 'sub:   ' + bars((n) => `${n} _ _ _   _ _ . ${n}   _ _ _ _   _ _ _ .`, ['d#1', 'c1', 'g#1', 'a#1']),
  chord: 'chord: ' + bars((c) => `${c} _ _ .   ${c} _ . ${c}   _ _ _ .   ${c} . ${c} _`, PLANES_CH),
  arp: 'arp:   ' + bars((a, b, c, d) => `${c} . ${b} .   ${a} . ${b} .   ${c} . ${d} .   ${c} . ${b} .`, [['d#5', 'g5', 'a#5', 'd6'], ['c5', 'd#5', 'g5', 'a#5'], ['c5', 'd#5', 'g#5', 'c6'], ['d5', 'f5', 'a#5', 'd6']]),
  lead: "lead:  a#5 _ _ _   g5 _ _ _   _ _ f5 _   g5 _ _ _   g5 _ _ _   d#5 _ _ _   _ _ d5 _   d#5 _ _ _   c6 _ _ _   g#5 _ _ _   _ _ g5 _   g#5 _ a#5 _   a#5 _ _ _   _ _ _ _   f5 _ _ _   d5 _ _ _",
  pad: 'pad:   ' + bars(hold, ['d#3+a#3+g4', 'c3+g3+d#4', 'g#2+d#3+c4', 'a#2+f3+d4']),
};

const paperPlanes = () => buildSong({
  name: 'PAPER PLANES',
  bpm: 150,
  tracks: [
    ['KICK', 'kick', { amp: 0.95 }, { tune: 46, decay: 0.5, drive: 0.4, click: 0.4 }],
    ['SNARE', 'snare', { amp: 0.6, revSend: 0.35 }, { tune: 190, decay: 0.3, snap: 0.7, tone: 0.5 }],
    ['HAT', 'hat', { amp: 0.2, pan: 0.2 }, { decay: 0.04, tone: 10000 }],
    ['SUB', 'bass', { amp: 0.62 }, { wave: 0, sub: 0.9, cutoff: 220, res: 0.1, envAmt: 0.2, fdecay: 0.2, drive: 0.3, release: 0.1 }],
    ['CHORD', 'stab', { amp: 0.3, revSend: 0.4, dlySend: 0.2 }, { detune: 0.6, cutoff: 2600, res: 0.2, envAmt: 0.3, fdecay: 0.3, attack: 0.02, release: 0.25 },
      [{ dest: 'cutoff', wave: 0, rate: 4, depth: 0.7 }, { dest: 'amp', wave: 0, rate: 4, depth: 0.3 }]],
    ['ARP', 'pluck', { amp: 0.24, pan: -0.2, revSend: 0.45, dlySend: 0.45 }, { index: 1.5, ratio: 3, decay: 0.25, cutoff: 9000 }],
    ['LEAD', 'wave', { amp: 0.26, pan: 0.1, revSend: 0.5, dlySend: 0.4 }, { pos: 0.3, scan: 0.5, rate: 1, detune: 0.35, cutoff: 7000, attack: 0.02, release: 0.4 }],
    ['PAD', 'pad', { amp: 0.22, revSend: 0.65 }, { attack: 0.7, release: 2.2, cutoff: 2000, detune: 0.45, motion: 0.5 }],
  ],
  master: { duck: 0.55, duckRelease: 0.22, revSize: 0.85, dlyFb: 0.5 },
  parts: {
    INTRO: { len: 64, text: `\n${PLANES.arp}\n${PLANES.pad}`, locks: { arp: { amp: 0.16 } } },
    VERSE: { len: 64, text: `\nkick:  x... .... .... ....\nhat:   x.x. x.x. x.x. x.x.\n${PLANES.sub}\n${PLANES.arp}\n${PLANES.pad}` },
    BUILD: { len: 32, text: `\nsnare: x... x... x... x...   x.x. x.x. xxxx xxXX\nhat:   ${SIXTEEN}\nchord: ${hold('d#4+g4+a#4+d5', 32)}\npad:   ${hold('d#3+a#3+g4', 32)}`, locks: { chord: { cutoff: 900 } } },
    DROP: { len: 64, text: `${PLANES.drums}\n${PLANES.sub}\n${PLANES.chord}\n${PLANES.lead}` },
    DROP2: { len: 64, text: `${PLANES.drums}\n${PLANES.sub}\n${PLANES.chord}\n${PLANES.arp}\n${PLANES.lead}\n${PLANES.pad}` },
    BREAK: { len: 64, text: `\n${PLANES.lead}\n${PLANES.pad}`, locks: { lead: { cutoff: 3000, release: 0.9 } } },
    FILL: { text: `\nkick:  x... .... x... ....\nsnare: .... x.x. ..xx xxXX\nhat:   xxxx xxxx x.x. ....` },
    OUTRO: { len: 64, text: `\n${PLANES.arp}\n${PLANES.pad}`, locks: { arp: { amp: 0.14, cutoff: 4000 } } },
  },
  fill: 'FILL',
  song: [['INTRO', 1], ['VERSE', 1], ['BUILD', 1], ['DROP', 1], ['DROP2', 1], ['BREAK', 1], ['BUILD', 1], ['DROP2', 2], ['OUTRO', 1]],
});

// ---------------------------------------------------------------- MONOLITH
// Melodic techno, 124 BPM, D minor (Dm Bb F C). A sixteenth-note arpeggio
// that slowly opens and closes, a low rolling bass and a patient lead.

const MONO = {
  drums: `\nkick:  ${FOUR}\nclap:  ${BACKBEAT}\nhat:   ..x. ..x. ..x. ..xx`,
  bass: 'bass:  ' + bars((n) => `${n} . ${n} ${n}'   . ${n} ${n} .   ${n} . ${n} ${n}'   . ${n} . ${n}`, ['d1', 'a#0', 'f1', 'c1']),
  arp: 'arp:   ' + bars((a, b, c, d) => rep(`${a} ${c} ${b} ${c}   ${d} ${c} ${b} ${c}`, 2), [['d4', 'f4', 'a4', 'd5'], ['d4', 'f4', 'a#4', 'd5'], ['c4', 'f4', 'a4', 'c5'], ['c4', 'e4', 'g4', 'c5']]),
  lead: 'lead:  a4 _ _ _   _ _ _ _   g4 _ _ _   f4 _ _ _   f4 _ _ _   _ _ _ _   d4 _ _ _   _ _ _ _   a4 _ _ _   _ _ _ _   c5 _ _ _   a4 _ _ _   g4 _ _ _   _ _ _ _   e4 _ _ _   _ _ g4 _',
  pad: 'pad:   ' + bars(hold, ['d3+a3+f4', 'a#2+f3+d4', 'f3+c4+a4', 'c3+g3+e4']),
};

const monolith = () => buildSong({
  name: 'MONOLITH',
  bpm: 124,
  tracks: [
    ['KICK', 'kick', { amp: 0.95 }, { tune: 44, decay: 0.5, drive: 0.4, click: 0.35 }],
    ['CLAP', 'clap', { amp: 0.36, revSend: 0.45 }, { tone: 800, decay: 0.6, spread: 0.012, snap: 0.3 }],
    ['HAT', 'hat', { amp: 0.22, pan: 0.15 }, { decay: 0.09, tone: 8500, metal: 0.7 }],
    ['BASS', 'bass', { amp: 0.6 }, { wave: 0.15, sub: 0.7, cutoff: 380, res: 0.25, envAmt: 0.4, fdecay: 0.12, drive: 0.45, release: 0.06 }],
    ['ARP', 'wave', { amp: 0.28, pan: -0.1, revSend: 0.45, dlySend: 0.45 }, { pos: 0.35, scan: 0.3, rate: 0.2, detune: 0.3, cutoff: 1800, res: 0.45, attack: 0.003, release: 0.14 },
      [{ dest: 'cutoff', wave: 0, rate: 256, depth: 0.8 }, { dest: 'pos', wave: 1, rate: 96, depth: 0.5 }]],
    ['LEAD', 'stab', { amp: 0.24, pan: 0.1, revSend: 0.55, dlySend: 0.45 }, { detune: 0.3, cutoff: 2400, res: 0.3, envAmt: 0.2, fdecay: 0.5, attack: 0.08, release: 0.6 }],
    ['PAD', 'pad', { amp: 0.24, revSend: 0.7 }, { attack: 1.2, release: 2.5, cutoff: 1400, detune: 0.4, motion: 0.6 }],
    ['SWEEP', 'sweep', { amp: 0.2, revSend: 0.5 }, {}],
  ],
  master: { duck: 0.6, duckRelease: 0.22, revSize: 0.9, dlyFb: 0.55 },
  parts: {
    INTRO: { len: 64, text: `\nkick:  ${FOUR}\n${MONO.arp}`, locks: { arp: { amp: 0.16 } } },
    GROOVE: { len: 64, text: `${MONO.drums}\n${MONO.bass}\n${MONO.arp}` },
    BREAK: { len: 64, text: `\n${MONO.arp}\n${MONO.lead}\n${MONO.pad}`, locks: { arp: { release: 0.4 } } },
    BUILD: { len: 32, text: `\nkick:  x... x... x... x...   x... x... x.x. xxxx\nhat:   ${SIXTEEN}\nsweep: ${SWEEP32}\narp:   ${rep('d4 a4 f4 a4   d5 a4 f4 a4', 4)}\npad:   ${hold('d3+a3+f4', 32)}` },
    DROP: { len: 64, text: `${MONO.drums}\n${MONO.bass}\n${MONO.arp}\n${MONO.lead}\n${MONO.pad}` },
    FILL: { text: `\nkick:  ${KICK_FILL}\nclap:  .... x... ..x. x.xX\narp:   d5 a4 f4 d4   d5 a4 f4 d4   d5 d5 d5 d5   . . . .` },
    OUTRO: { len: 64, text: `\nkick:  ${FOUR}\nhat:   ${OFF}\n${MONO.bass}\n${MONO.pad}` },
  },
  fill: 'FILL',
  song: [['INTRO', 1], ['GROOVE', 2], ['BREAK', 1], ['BUILD', 1], ['DROP', 2], ['BREAK', 1], ['BUILD', 1], ['DROP', 2], ['OUTRO', 1]],
});

// ---------------------------------------------------------------- HAMMERFALL
// Hardstyle, 150 BPM, E minor (Em C G D). An overdriven kick with the bass in
// its gaps, and a screaming eighth-note lead doubled by saws.

const HAMMER = {
  drums: `\nkick:  ${FOUR}\nclap:  ${BACKBEAT}\nhat:   ${OFF}`,
  bass: 'bass:  ' + bars((n) => rep(`. . ${n} ${n}`, 4), ['e1', 'c1', 'g1', 'd1']),
  lead: 'lead:  e5 . e5 .   g5 . e5 .   b5 . a5 .   g5 . e5 .   e5 . e5 .   g5 . e5 .   c6 . b5 .   g5 . e5 .   d5 . d5 .   g5 . d5 .   b5 . a5 .   g5 . d5 .   d5 . d5 .   f#5 . d5 .   a5 . g5 .   f#5 . a5 .',
  saws: 'saws:  ' + bars((c) => rep(`${c} . ${c} .`, 4), ['e4+g4+b4', 'e4+g4+c5', 'd4+g4+b4', 'd4+f#4+a4']),
  pad: 'pad:   ' + bars(hold, ['e3+b3+g4', 'c3+g3+e4', 'g2+d3+b3', 'd3+a3+f#4']),
};

const hammerfall = () => buildSong({
  name: 'HAMMERFALL',
  bpm: 150,
  tracks: [
    ['KICK', 'kick', { amp: 0.95, fxDist: 0.5 }, { tune: 55, decay: 0.42, drive: 1, click: 0.7, sweep: 7, pdecay: 0.08 }],
    ['CLAP', 'clap', { amp: 0.4, revSend: 0.3 }, { tone: 1200, decay: 0.3, spread: 0.011, snap: 0.6 }],
    ['HAT', 'hat', { amp: 0.24, pan: 0.1 }, { decay: 0.12, tone: 9500, metal: 0.6 }],
    ['BASS', 'bass', { amp: 0.5, fxDist: 0.4 }, { wave: 0.6, sub: 0.6, cutoff: 500, res: 0.2, envAmt: 0.6, fdecay: 0.08, drive: 0.8, release: 0.04 }],
    ['LEAD', 'wave', { amp: 0.26, pan: 0.1, revSend: 0.4, dlySend: 0.3, fxDist: 0.2 }, { pos: 0.9, scan: 0.3, rate: 3, detune: 0.5, cutoff: 6000, res: 0.6, attack: 0.003, release: 0.12 }],
    ['SAWS', 'stab', { amp: 0.2, pan: -0.1, revSend: 0.4, dlySend: 0.2 }, { detune: 0.6, cutoff: 4500, res: 0.2, envAmt: 0.4, fdecay: 0.1, release: 0.1 }],
    ['PAD', 'pad', { amp: 0.26, revSend: 0.65 }, { attack: 0.5, release: 2, cutoff: 2200, detune: 0.5, motion: 0.4 }],
    ['SWEEP', 'sweep', { amp: 0.24, revSend: 0.4 }, {}],
  ],
  master: { volume: 0.6, duck: 0.75, duckRelease: 0.14, revSize: 0.8, dlyFb: 0.4 },
  parts: {
    INTRO: { len: 64, text: `\nkick:  ${FOUR}\nhat:   ${OFF}\n${HAMMER.bass}` },
    VERSE: { len: 64, text: `${HAMMER.drums}\n${HAMMER.bass}\n${HAMMER.saws}`, locks: { saws: { cutoff: 1500 } } },
    BREAK: { len: 64, text: `\n${HAMMER.lead}\n${HAMMER.pad}`, locks: { lead: { cutoff: 2500, release: 0.4, res: 0.3 } } },
    BUILD: { len: 32, text: `\nkick:  ${ROLL32}\nclap:  ${ROLL32}\nsweep: ${SWEEP32}\nlead:  ${rep('e5 . e5 .   g5 . e5 .   b5 . a5 .   g5 . e5 .', 2)}\npad:   ${hold('e3+b3+g4', 32)}` },
    DROP: { len: 64, text: `${HAMMER.drums}\n${HAMMER.bass}\n${HAMMER.lead}\n${HAMMER.saws}` },
    FILL: { text: `\nkick:  x... x... x.x. xxxx\nclap:  .... x... .... x.xX\nlead:  b5 . a5 .   g5 . e5 .   b5 a5 g5 e5   b5 . . .` },
    OUTRO: { len: 64, text: `\nkick:  ${FOUR}\nhat:   ${OFF}\n${HAMMER.bass}\n${HAMMER.pad}` },
  },
  fill: 'FILL',
  song: [['INTRO', 1], ['VERSE', 1], ['BREAK', 1], ['BUILD', 1], ['DROP', 2], ['BREAK', 1], ['BUILD', 1], ['DROP', 2], ['OUTRO', 1]],
});

// ---------------------------------------------------------------- LOW ORBIT
// Dubstep, 140 BPM at half speed, F minor. A wobble bass and an FM growl
// answer each other, each wobbling at its own LFO rate.

const ORBIT = {
  drums: `\nkick:  x... .... .... ..x.\nsnare: .... .... x... ....\nhat:   ..x. ..x. ..x. .xx.`,
  sub: 'sub:   f1 _ _ _   _ _ _ _   _ _ _ _   _ _ . .   f1 _ _ _   _ _ _ _   g#1 _ _ _   _ _ . .   f1 _ _ _   _ _ _ _   _ _ _ _   _ _ . .   c#1 _ _ _   _ _ _ _   d#1 _ _ _   _ _ . .',
  wob: 'wob:   f1 _ _ _   _ _ _ _   . . . .   . . . .   f1 _ _ _   _ _ _ .   g#1 _ _ _   . . . .   f1 _ _ _   _ _ _ _   . . . .   . . . .   c#2 _ _ _   _ _ _ .   d#2 _ _ _   . . . .',
  growl: 'growl: . . . .   . . . .   c2 _ _ .   d#2 _ c2 .   . . . .   . . . .   . . . .   c3 _ g#2 _   . . . .   . . . .   f2 _ _ .   g#2 _ f2 .   . . . .   . . . .   . . . .   c3 c3 d#3 _',
  lead: 'lead:  c5 . . g#4   . . f4 .   . . . .   . . . .   c5 . . g#4   . . d#5 .   c5 . . .   . . . .   c5 . . g#4   . . f4 .   . . . .   . . . .   c#5 . . g#4   . . d#5 .   f5 . . .   . . . .',
  pad: 'pad:   ' + bars((c) => hold(c, 32), ['f3+g#3+c4', 'c#3+f3+g#3']),
};

const lowOrbit = () => buildSong({
  name: 'LOW ORBIT',
  bpm: 140,
  tracks: [
    ['KICK', 'kick', { amp: 0.98 }, { tune: 45, decay: 0.5, drive: 0.6, click: 0.5, sweep: 5 }],
    ['SNARE', 'snare', { amp: 0.66, revSend: 0.35 }, { tune: 180, decay: 0.32, snap: 0.8, tone: 0.45 }],
    ['HAT', 'hat', { amp: 0.2, pan: 0.2 }, { decay: 0.05, tone: 8500, metal: 0.7 }],
    ['SUB', 'bass', { amp: 0.6 }, { wave: 0, sub: 1, cutoff: 160, res: 0.05, envAmt: 0.1, fdecay: 0.3, drive: 0.2, release: 0.1 }],
    ['WOB', 'bass', { amp: 0.42, fxDist: 0.35 }, { wave: 0.9, sub: 0.2, cutoff: 900, res: 0.6, envAmt: 0.1, fdecay: 0.3, drive: 0.8, release: 0.06 },
      [{ dest: 'cutoff', wave: 0, rate: 4, depth: 0.85 }]],
    ['GROWL', 'fm', { amp: 0.4, pan: 0.1, fxDist: 0.45 }, { ratio: 2, index: 7, idecay: 0.6, feedback: 0.7, sub: 0.2, drive: 0.7, release: 0.06 },
      [{ dest: 'index', wave: 1, rate: 3, depth: 0.8 }, { dest: 'fxLpf', wave: 0, rate: 6, depth: 0.5 }]],
    ['LEAD', 'pluck', { amp: 0.26, pan: -0.2, revSend: 0.55, dlySend: 0.55 }, { index: 3, ratio: 3.5, decay: 0.4, cutoff: 6000 }],
    ['PAD', 'pad', { amp: 0.24, revSend: 0.7 }, { attack: 1, release: 2.5, cutoff: 1200, detune: 0.5, motion: 0.6 }],
  ],
  master: { volume: 0.62, duck: 0.5, duckRelease: 0.2, revSize: 0.85, dlyFb: 0.55 },
  parts: {
    INTRO: { len: 64, text: `\nhat:   ..x. ..x. ..x. ..x.\n${ORBIT.lead}\n${ORBIT.pad}` },
    VERSE: { len: 64, text: `${ORBIT.drums}\n${ORBIT.sub}\n${ORBIT.lead}\n${ORBIT.pad}` },
    BUILD: { len: 32, text: `\nsnare: x... x... x... x...   x.x. x.x. xxxx xxXX\nhat:   ${SIXTEEN}\nwob:   ${hold('f1', 32)}\npad:   ${hold('f3+g#3+c4', 32)}`, locks: { wob: { cutoff: 300, amp: 0.3 } } },
    DROP: { len: 64, text: `${ORBIT.drums}\n${ORBIT.sub}\n${ORBIT.wob}\n${ORBIT.growl}` },
    DROP2: { len: 64, text: `${ORBIT.drums}\n${ORBIT.sub}\n${ORBIT.wob}\n${ORBIT.growl}\n${ORBIT.lead}` },
    BREAK: { len: 64, text: `\n${ORBIT.lead}\n${ORBIT.pad}\n${ORBIT.sub}` },
    FILL: { text: `\nkick:  x... .... x... x...\nsnare: .... x... ..x. xxXX\ngrowl: c3 _ g#2 _   f2 _ c2 _   c3 c3 c3 c3   d#3 _ _ _` },
    OUTRO: { len: 64, text: `\nhat:   ..x. ..x. ..x. ..x.\n${ORBIT.sub}\n${ORBIT.pad}` },
  },
  fill: 'FILL',
  song: [['INTRO', 1], ['VERSE', 1], ['BUILD', 1], ['DROP', 1], ['DROP2', 1], ['BREAK', 1], ['BUILD', 1], ['DROP2', 2], ['OUTRO', 1]],
});

// ---------------------------------------------------------------- HIGH TIDE
// Progressive trance, 132 BPM, B minor (Bm G D A). A dotted pluck figure with
// long echoes, a shaker and a slow-attack lead that rises out of the pad.

const TIDE = {
  drums: `\nkick:  ${FOUR}\nclap:  ${BACKBEAT}\nhat:   ${OFF}\nshake: x.xx x.xx x.xx x.xx`,
  bass: 'bass:  ' + bars(rolling, ['b1', 'g1', 'd2', 'a1']),
  pluck: 'pluck: ' + bars((a, b, c) => `${a} . . ${b}   . . ${c} .   ${a} . . ${b}   . . ${c} ${b}'`, [['b4', 'd5', 'f#5'], ['b4', 'd5', 'g5'], ['a4', 'd5', 'f#5'], ['a4', 'c#5', 'e5']]),
  lead: 'lead:  f#5 _ _ _   _ _ _ _   e5 _ _ _   d5 _ _ _   d5 _ _ _   _ _ _ _   b4 _ _ _   d5 _ _ _   f#5 _ _ _   _ _ _ _   a5 _ _ _   f#5 _ _ _   e5 _ _ _   _ _ _ _   c#5 _ _ _   e5 _ _ _',
  pad: 'pad:   ' + bars(hold, ['b2+f#3+d4', 'g2+d3+b3', 'd3+a3+f#4', 'a2+e3+c#4']),
};

const highTide = () => buildSong({
  name: 'HIGH TIDE',
  bpm: 132,
  tracks: [
    ['KICK', 'kick', { amp: 0.92 }, { tune: 46, decay: 0.42, drive: 0.3, click: 0.45 }],
    ['CLAP', 'clap', { amp: 0.42, revSend: 0.4 }, { tone: 900, decay: 0.6, spread: 0.012, snap: 0.35 }],
    ['HAT', 'hat', { amp: 0.24, pan: -0.1 }, { decay: 0.14, tone: 9000, metal: 0.5 }],
    ['SHAKE', 'hat', { amp: 0.12, pan: 0.3 }, { decay: 0.025, tone: 11000, metal: 0.2 }],
    ['BASS', 'bass', { amp: 0.58 }, { wave: 0.25, sub: 0.5, cutoff: 650, res: 0.25, envAmt: 0.45, fdecay: 0.1, drive: 0.3, release: 0.04 },
      [{ dest: 'cutoff', wave: 0, rate: 128, depth: 0.4 }]],
    ['PLUCK', 'pluck', { amp: 0.3, pan: 0.15, revSend: 0.4, dlySend: 0.6 }, { index: 2, ratio: 2, decay: 0.3, cutoff: 6500 },
      [{ dest: 'cutoff', wave: 0, rate: 256, depth: 0.6 }]],
    ['LEAD', 'stab', { amp: 0.24, pan: -0.1, revSend: 0.55, dlySend: 0.4 }, { detune: 0.45, cutoff: 3200, res: 0.2, envAmt: 0.2, fdecay: 0.5, attack: 0.12, release: 0.7 }],
    ['PAD', 'pad', { amp: 0.24, revSend: 0.7 }, { attack: 1, release: 2.4, cutoff: 1700, detune: 0.45, motion: 0.5 }],
  ],
  master: { duck: 0.65, duckRelease: 0.2, revSize: 0.9, dlyFb: 0.6 },
  parts: {
    INTRO: { len: 64, text: `\nkick:  ${FOUR}\nshake: x.xx x.xx x.xx x.xx\n${TIDE.pluck}`, locks: { pluck: { cutoff: 2200, amp: 0.2 } } },
    GROOVE: { len: 64, text: `${TIDE.drums}\n${TIDE.bass}\n${TIDE.pluck}` },
    BREAK: { len: 64, text: `\n${TIDE.pluck}\n${TIDE.lead}\n${TIDE.pad}`, locks: { pluck: { decay: 0.6 } } },
    BUILD: { len: 32, text: `\nkick:  x... x... x... x...   x... x... x.x. xxxx\nclap:  .... x... .... x...   x.x. x.x. xxxx xxXX\nshake: ${SIXTEEN}\npluck: ${rep('b4 d5 f#5 b5', 8)}\npad:   ${hold('b2+f#3+d4', 32)}` },
    DROP: { len: 64, text: `${TIDE.drums}\n${TIDE.bass}\n${TIDE.pluck}\n${TIDE.lead}\n${TIDE.pad}` },
    FILL: { text: `\nkick:  ${KICK_FILL}\nclap:  ${CLAP_FILL}\npluck: b5 f#5 d5 b4   f#5 d5 b4 f#4   b4 d5 f#5 b5   . . . .` },
    OUTRO: { len: 64, text: `\nkick:  ${FOUR}\nhat:   ${OFF}\n${TIDE.pluck}\n${TIDE.pad}`, locks: { pluck: { amp: 0.18 } } },
  },
  fill: 'FILL',
  song: [['INTRO', 1], ['GROOVE', 2], ['BREAK', 1], ['BUILD', 1], ['DROP', 2], ['BREAK', 1], ['BUILD', 1], ['DROP', 2], ['OUTRO', 1]],
});

// ---------------------------------------------------------------- SLAPBACK
// Slap house, 124 BPM, G minor (Gm Eb Bb F). A short, bouncing FM bass in
// octaves, soft key chords and a chopped little hook.

const SLAP = {
  drums: `\nkick:  ${FOUR}\nclap:  ${BACKBEAT}\nhat:   ${OFF}\nsnap:  .... .... .... ..x.`,
  bass: 'bass:  ' + bars((n, o, p) => `. . ${n} .   ${o} . ${n} .   . . ${n} .   ${o} . ${p} .`, [['g1', 'g2', 'a#1'], ['d#1', 'd#2', 'g1'], ['a#1', 'a#2', 'd2'], ['f1', 'f2', 'a1']]),
  keys: 'keys:  ' + bars((c) => `${c} . . ${c}'   . . ${c} .   . . . .   ${c}' . . .`, ['g3+a#3+d4', 'g3+a#3+d#4', 'f3+a#3+d4', 'f3+a3+c4']),
  chop: "chop:  d5 . . d5   . . c5 .   a#4 . . .   . . . .   d5 . . d5   . . d#5 .   d5 . . .   . . a#4 .   d5 . . d5   . . c5 .   a#4 . . .   . . . .   c5 . . c5   . . a4 .   f4 . . .   . . . .",
  pad: 'pad:   ' + bars(hold, ['g2+d3+a#3', 'd#2+a#2+g3', 'a#2+f3+d4', 'f2+c3+a3']),
};

const slapback = () => buildSong({
  name: 'SLAPBACK',
  bpm: 124,
  tracks: [
    ['KICK', 'kick', { amp: 0.94 }, { tune: 48, decay: 0.34, drive: 0.4, click: 0.5 }],
    ['CLAP', 'clap', { amp: 0.46, revSend: 0.25 }, { tone: 1200, decay: 0.3, spread: 0.011, snap: 0.5 }],
    ['HAT', 'hat', { amp: 0.24, pan: 0.1 }, { decay: 0.1, tone: 9000, metal: 0.5 }],
    ['SNAP', 'perc', { amp: 0.26, pan: -0.25, revSend: 0.3 }, { freq: 700, decay: 0.06, bend: 1.3, noise: 0.6, ring: 0.1 }],
    ['BASS', 'fm', { amp: 0.6 }, { ratio: 1, index: 4, idecay: 0.07, feedback: 0.25, sub: 0.5, drive: 0.4, release: 0.05 }],
    ['KEYS', 'pluck', { amp: 0.26, pan: 0.15, revSend: 0.4, dlySend: 0.3 }, { index: 1.2, ratio: 1, decay: 0.4, cutoff: 4500 }],
    ['CHOP', 'wave', { amp: 0.26, pan: -0.1, revSend: 0.4, dlySend: 0.45 }, { pos: 0.2, scan: 0.6, rate: 2.5, detune: 0.2, cutoff: 5500, res: 0.3, attack: 0.005, release: 0.12 }],
    ['PAD', 'pad', { amp: 0.2, revSend: 0.6 }, { attack: 0.6, release: 1.8, cutoff: 1500, detune: 0.35, motion: 0.4 }],
  ],
  master: { duck: 0.7, duckRelease: 0.2, revSize: 0.7, dlyFb: 0.45 },
  parts: {
    INTRO: { len: 64, text: `\nsnap:  .... x... .... x...\n${SLAP.keys}\n${SLAP.pad}` },
    VERSE: { len: 64, text: `\nkick:  ${FOUR}\nsnap:  .... x... .... x...\n${SLAP.bass}\n${SLAP.keys}` },
    BUILD: { len: 32, text: `\nkick:  x... x... x... x...   x... x... x... ....\nclap:  .... x... .... x...   x.x. x.x. xxxx ....\npad:   ${hold('g2+d3+a#3', 32)}\nchop:  ${rep('d5 . . d5   . . d5 .', 4)}` },
    DROP: { len: 64, text: `${SLAP.drums}\n${SLAP.bass}\n${SLAP.keys}\n${SLAP.chop}` },
    BREAK: { len: 64, text: `\n${SLAP.chop}\n${SLAP.pad}\n${SLAP.keys}`, locks: { chop: { release: 0.5, cutoff: 3000 } } },
    FILL: { text: `\nkick:  x... x... x... ....\nclap:  .... x... ..x. x.xx\nbass:  g2 . g1 g2   . g1 g2 .   g2 g2 g2 g2   . . . .` },
    OUTRO: { len: 64, text: `\nkick:  ${FOUR}\nhat:   ${OFF}\n${SLAP.bass}\n${SLAP.pad}` },
  },
  fill: 'FILL',
  song: [['INTRO', 1], ['VERSE', 1], ['BUILD', 1], ['DROP', 2], ['BREAK', 1], ['BUILD', 1], ['DROP', 2], ['OUTRO', 1]],
});

// ---------------------------------------------------------------- STARGATE
// Progressive house anthem, 128 BPM, C major (F G Am C). Bright key chords in
// a pushing rhythm, and a wide saw lead that sings the tune.

const STAR = {
  drums: `\nkick:  ${FOUR}\nclap:  ${BACKBEAT}\nhat:   x.x. x.x. x.x. x.xx\nohat:  ${OFF}`,
  bass: 'bass:  ' + bars((n) => `${n} . ${n} .   . ${n} ${n} .   ${n} . ${n} .   . ${n} . ${n}'`, ['f1', 'g1', 'a1', 'c2']),
  keys: 'keys:  ' + bars((c) => `${c} . . ${c}   . . ${c} .   . ${c} . .   ${c} . . .`, ['f3+a3+c4', 'g3+b3+d4', 'a3+c4+e4', 'g3+c4+e4']),
  lead: 'lead:  a4 _ _ c5   _ _ d5 _   e5 _ _ _   d5 _ c5 _   d5 _ _ _   _ _ b4 _   d5 _ _ _   g5 _ _ _   e5 _ _ c5   _ _ d5 _   e5 _ _ _   g5 _ e5 _   e5 _ _ _   _ _ d5 _   c5 _ _ _   _ _ _ _',
  pad: 'pad:   ' + bars(hold, ['f2+c3+a3', 'g2+d3+b3', 'a2+e3+c4', 'c3+g3+e4']),
};

const stargate = () => buildSong({
  name: 'STARGATE',
  bpm: 128,
  tracks: [
    ['KICK', 'kick', { amp: 0.94 }, { tune: 47, decay: 0.4, drive: 0.35, click: 0.5 }],
    ['CLAP', 'clap', { amp: 0.46, revSend: 0.3 }, { tone: 1000, decay: 0.5, spread: 0.012, snap: 0.45 }],
    ['HAT', 'hat', { amp: 0.18, pan: 0.2 }, { decay: 0.035, tone: 10000 }],
    ['O.HAT', 'hat', { amp: 0.24, pan: -0.15 }, { decay: 0.18, tone: 9000, metal: 0.55 }],
    ['BASS', 'bass', { amp: 0.6 }, { wave: 0.3, sub: 0.6, cutoff: 600, res: 0.2, envAmt: 0.5, fdecay: 0.12, drive: 0.35, release: 0.05 }],
    ['KEYS', 'pluck', { amp: 0.3, pan: 0.1, revSend: 0.4, dlySend: 0.3 }, { index: 1.8, ratio: 2, decay: 0.45, cutoff: 6500 },
      [{ dest: 'cutoff', wave: 0, rate: 256, depth: 0.5 }]],
    ['LEAD', 'stab', { amp: 0.28, pan: -0.05, revSend: 0.5, dlySend: 0.4 }, { detune: 0.55, cutoff: 5000, res: 0.15, envAmt: 0.3, fdecay: 0.3, attack: 0.01, release: 0.3 }],
    ['PAD', 'pad', { amp: 0.22, revSend: 0.65 }, { attack: 0.8, release: 2, cutoff: 1900, detune: 0.45, motion: 0.4 }],
  ],
  master: { duck: 0.7, duckRelease: 0.2, revSize: 0.85, dlyFb: 0.5 },
  parts: {
    INTRO: { len: 64, text: `\nkick:  ${FOUR}\nhat:   x.x. x.x. x.x. x.xx\n${STAR.keys}`, locks: { keys: { cutoff: 1800, amp: 0.2 } } },
    VERSE: { len: 64, text: `${STAR.drums}\n${STAR.bass}\n${STAR.keys}` },
    BREAK: { len: 64, text: `\n${STAR.keys}\n${STAR.lead}\n${STAR.pad}`, locks: { lead: { cutoff: 2200, release: 0.6 }, keys: { decay: 0.8 } } },
    BUILD: { len: 32, text: `\nkick:  ${ROLL32}\nclap:  ${ROLL32}\nhat:   ${SIXTEEN}\nkeys:  ${rep('g3+c4+e4 . g3+c4+e4 .', 8)}\npad:   ${hold('c3+g3+e4', 32)}` },
    CHORUS: { len: 64, text: `${STAR.drums}\n${STAR.bass}\n${STAR.keys}\n${STAR.lead}\n${STAR.pad}` },
    FILL: { text: `\nkick:  ${KICK_FILL}\nclap:  ${CLAP_FILL}\nohat:  ..x. ..x. xxxx ....` },
    OUTRO: { len: 64, text: `\nkick:  ${FOUR}\nohat:  ${OFF}\n${STAR.bass}\n${STAR.pad}` },
  },
  fill: 'FILL',
  song: [['INTRO', 1], ['VERSE', 2], ['BREAK', 1], ['BUILD', 1], ['CHORUS', 2], ['BREAK', 1], ['BUILD', 1], ['CHORUS', 2], ['OUTRO', 1]],
});

// ---------------------------------------------------------------- GLASS ARROW
// Tech trance, 138 BPM, F sharp minor. A driving acid line that an LFO opens
// over sixteen bars, hard off-beat stabs and a rolling bass.

const ARROW = {
  drums: `\nkick:  ${FOUR}\nclap:  ${BACKBEAT}\nhat:   x.x. x.x. x.x. x.xx\nohat:  ${OFF}`,
  bass: 'bass:  ' + rolling('f#1'),
  acid: "acid:  f#2 f#2 f#3' f#2   a2 f#2 f#3 e3!   f#2 f#2 c#3' f#2   e3 f#2 a2 b2!   f#2 f#2 f#3' f#2   a2 f#2 f#3 e3!   d3 d3 d4' d3   e3 e3 c#3 b2!",
  stab: 'stab:  ' + bars((c) => `. . . ${c}   . . ${c} .   . . . ${c}   . . ${c} .`, ['f#3+a3+c#4', 'f#3+a3+c#4', 'd3+f#3+a3', 'e3+g#3+b3']),
};

const glassArrow = () => buildSong({
  name: 'GLASS ARROW',
  bpm: 138,
  tracks: [
    ['KICK', 'kick', { amp: 0.95 }, { tune: 48, decay: 0.36, drive: 0.5, click: 0.6 }],
    ['CLAP', 'clap', { amp: 0.44, revSend: 0.3 }, { tone: 1100, decay: 0.4, spread: 0.012, snap: 0.5 }],
    ['HAT', 'hat', { amp: 0.18, pan: 0.2 }, { decay: 0.035, tone: 10000, metal: 0.6 }],
    ['O.HAT', 'hat', { amp: 0.26, pan: -0.15 }, { decay: 0.16, tone: 9500, metal: 0.7 }],
    ['BASS', 'bass', { amp: 0.58 }, { wave: 0.3, sub: 0.5, cutoff: 600, res: 0.2, envAmt: 0.5, fdecay: 0.08, drive: 0.4, release: 0.04 }],
    ['ACID', 'acid', { amp: 0.42, dlySend: 0.3, revSend: 0.2 }, { wave: 0, cutoff: 500, res: 0.85, envAmt: 0.6, fdecay: 0.15, accent: 0.7, slide: 0.05, drive: 0.5 },
      [{ dest: 'cutoff', wave: 1, rate: 256, depth: 0.8 }]],
    ['STAB', 'stab', { amp: 0.26, revSend: 0.45, dlySend: 0.4 }, { detune: 0.4, cutoff: 3600, res: 0.3, envAmt: 0.5, fdecay: 0.1, release: 0.1 }],
    ['SWEEP', 'sweep', { amp: 0.24, revSend: 0.4 }, {}],
  ],
  master: { volume: 0.7, duck: 0.7, duckRelease: 0.16, revSize: 0.8, dlyFb: 0.5 },
  parts: {
    INTRO: { len: 32, text: `\nkick:  ${FOUR}\nhat:   x.x. x.x. x.x. x.xx\n${ARROW.bass}`, locks: { bass: { cutoff: 250 } } },
    GROOVE: { len: 32, text: `${ARROW.drums}\n${ARROW.bass}\n${ARROW.acid}`, locks: { acid: { fxLpf: 1800 } } },
    BREAK: { len: 64, text: `\n${ARROW.acid}\n${ARROW.stab}`, locks: { acid: { res: 0.6, fdecay: 0.4 }, stab: { release: 0.6 } } },
    BUILD: { len: 32, text: `\nkick:  ${ROLL32}\nclap:  ${ROLL32}\nsweep: ${SWEEP32}\nacid:  ${rep("f#2 f#2 f#3' f#2", 8)}` },
    DROP: { len: 64, text: `${ARROW.drums}\n${ARROW.bass}\n${ARROW.acid}\n${ARROW.stab}` },
    FILL: { text: `\nkick:  ${KICK_FILL}\nclap:  ${CLAP_FILL}\nacid:  f#3 f#2 f#3 f#2   a3 f#2 e3 f#2   f#3! f#3! f#3! f#3!   . . . .` },
    OUTRO: { len: 32, text: `\nkick:  ${FOUR}\nohat:  ${OFF}\n${ARROW.bass}\n${ARROW.acid}`, locks: { acid: { fxLpf: 900, amp: 0.3 } } },
  },
  fill: 'FILL',
  song: [['INTRO', 2], ['GROOVE', 4], ['BREAK', 1], ['BUILD', 1], ['DROP', 2], ['GROOVE', 2], ['BUILD', 1], ['DROP', 2], ['OUTRO', 2]],
});

// ---------------------------------------------------------------- AFTERBURN
// Dancefloor drum and bass, 174 BPM, A minor (Am F C G). A detuned bass that
// an LFO chews on, a big saw lead and a fast pluck line.

const BURN = {
  drums: `\nkick:  x... .... ..x. ....\nsnare: .... x... .... x...\nhat:   x.x. x.x. x.x. x.xx`,
  sub: 'sub:   ' + bars((n) => `${n} _ _ .   . . ${n} .   . ${n} _ .   . . . .`, ['a1', 'f1', 'c2', 'g1']),
  reese: 'reese: ' + bars((n, o) => `${n} _ _ _   _ _ . ${n}   _ _ . .   ${o} _ . .`, [['a1', 'c2'], ['f1', 'a1'], ['c2', 'e2'], ['g1', 'b1']]),
  lead: 'lead:  e5 _ _ _   _ _ _ _   c5 _ _ _   d5 _ e5 _   c5 _ _ _   _ _ _ _   a4 _ _ _   _ _ c5 _   e5 _ _ _   _ _ _ _   g5 _ _ _   e5 _ d5 _   d5 _ _ _   _ _ _ _   b4 _ _ _   d5 _ _ _',
  arp: 'arp:   ' + bars((a, b, c) => rep(`${a} ${b} ${c} ${b}`, 4), [['a4', 'e5', 'a5'], ['a4', 'f5', 'a5'], ['g4', 'e5', 'g5'], ['g4', 'd5', 'g5']]),
  pad: 'pad:   ' + bars(hold, ['a2+e3+c4', 'f2+c3+a3', 'c3+g3+e4', 'g2+d3+b3']),
};

const afterburn = () => buildSong({
  name: 'AFTERBURN',
  bpm: 174,
  tracks: [
    ['KICK', 'kick', { amp: 0.95 }, { tune: 52, decay: 0.25, drive: 0.5, click: 0.6 }],
    ['SNARE', 'snare', { amp: 0.64, revSend: 0.22 }, { tune: 210, decay: 0.2, snap: 0.8, tone: 0.5 }],
    ['HAT', 'hat', { amp: 0.2, pan: 0.15 }, { decay: 0.035, tone: 10000, metal: 0.5 }],
    ['SUB', 'bass', { amp: 0.6 }, { wave: 0, sub: 1, cutoff: 200, res: 0.05, envAmt: 0.1, fdecay: 0.2, drive: 0.2, release: 0.06 }],
    ['REESE', 'wave', { amp: 0.34, fxDist: 0.35, fxHpf: 90 }, { pos: 0.7, scan: 0.2, rate: 0.3, detune: 0.8, cutoff: 900, res: 0.4, attack: 0.005, release: 0.08 },
      [{ dest: 'cutoff', wave: 0, rate: 12, depth: 0.7 }, { dest: 'pos', wave: 1, rate: 48, depth: 0.5 }]],
    ['LEAD', 'stab', { amp: 0.26, pan: 0.1, revSend: 0.5, dlySend: 0.4 }, { detune: 0.55, cutoff: 4800, res: 0.15, envAmt: 0.3, fdecay: 0.3, attack: 0.01, release: 0.35 }],
    ['ARP', 'pluck', { amp: 0.22, pan: -0.2, revSend: 0.4, dlySend: 0.45 }, { index: 2, ratio: 2, decay: 0.16, cutoff: 8000 }],
    ['PAD', 'pad', { amp: 0.22, revSend: 0.65 }, { attack: 0.6, release: 2, cutoff: 1800, detune: 0.45, motion: 0.4 }],
  ],
  master: { volume: 0.9, duck: 0.4, duckRelease: 0.12, revSize: 0.8, dlyFb: 0.5 },
  parts: {
    INTRO: { len: 64, text: `\nhat:   x.x. x.x. x.x. x.xx\n${BURN.arp}\n${BURN.pad}`, locks: { arp: { amp: 0.14 } } },
    VERSE: { len: 64, text: `${BURN.drums}\n${BURN.sub}\n${BURN.arp}\n${BURN.pad}` },
    BUILD: { len: 32, text: `\nsnare: x... x... x... x...   x.x. x.x. xxxx xxXX\nhat:   ${SIXTEEN}\nreese: ${hold('a1', 32)}\npad:   ${hold('a2+e3+c4', 32)}`, locks: { reese: { cutoff: 300 } } },
    DROP: { len: 64, text: `${BURN.drums}\n${BURN.sub}\n${BURN.reese}\n${BURN.lead}` },
    DROP2: { len: 64, text: `${BURN.drums}\n${BURN.sub}\n${BURN.reese}\n${BURN.lead}\n${BURN.arp}` },
    BREAK: { len: 64, text: `\n${BURN.lead}\n${BURN.pad}`, locks: { lead: { cutoff: 2200, release: 0.8 } } },
    FILL: { text: `\nkick:  x... ..x. .... x...\nsnare: .... x... .xx. xxXX\nhat:   xxxx xxxx xxxx ....` },
    OUTRO: { len: 64, text: `\nhat:   x.x. x.x. x.x. x.xx\n${BURN.sub}\n${BURN.pad}` },
  },
  fill: 'FILL',
  song: [['INTRO', 1], ['VERSE', 1], ['BUILD', 1], ['DROP', 1], ['DROP2', 1], ['BREAK', 1], ['BUILD', 1], ['DROP2', 2], ['OUTRO', 1]],
});

// ---------------------------------------------------------------- COLD CHAIN
// EBM, 120 BPM, A minor. Cold and sparse: a sixteenth-note FM sequence, a hard
// gated snare, metal hits and a barked two-note voice. Original, in the style.

const CHAIN = {
  seq: 'seq:   a1 a1 a2 a1   a1 a1 a2 a1   a1 a1 a2 a1   c2 a1 g1 a1   a1 a1 a2 a1   a1 a1 a2 a1   f1 f1 f2 f1   g1 g1 g2 e2!',
  drums: `\nkick:  X... x... X... x...\nsnare: .... X... .... X...\nhat:   x.x. x.x. x.x. x.xx`,
  bark: 'bark:  a3 . . .   . . . .   a3 . a3 .   c4 _ . .   a3 . . .   . . . .   g3 . g3 .   e3 _ . .',
  metal: 'metal: ...x .... ..x. ....   .... ...x .... x...',
};

const coldChain = () => buildSong({
  name: 'COLD CHAIN',
  bpm: 120,
  tracks: [
    ['KICK', 'kick', { amp: 0.95 }, { tune: 50, decay: 0.28, drive: 0.6, click: 0.65, sweep: 5 }],
    ['SNARE', 'snare', { amp: 0.62, revSend: 0.3 }, { tune: 200, decay: 0.16, snap: 0.9, tone: 0.5 }],
    ['HAT', 'hat', { amp: 0.22, pan: 0.15 }, { decay: 0.03, tone: 9000, metal: 0.8 }],
    ['METAL', 'perc', { amp: 0.4, pan: -0.3, revSend: 0.35, dlySend: 0.3 }, { freq: 620, decay: 0.14, bend: 1.05, noise: 0.2, ring: 1 }],
    ['SEQ', 'fm', { amp: 0.55, fxDist: 0.2 }, { ratio: 1, index: 3.5, idecay: 0.08, feedback: 0.3, sub: 0.3, drive: 0.5, release: 0.03 },
      [{ dest: 'index', wave: 1, rate: 128, depth: 0.5 }]],
    ['BARK', 'vox', { amp: 0.34, pan: 0.1, revSend: 0.3, dlySend: 0.35, fxDist: 0.3 }, { vowel: 0, talk: 0.3, rate: 0.05, buzz: 0.7, detune: 0.3, bright: 0.8, attack: 0.003, release: 0.08 }],
    ['DRONE', 'pad', { amp: 0.2, revSend: 0.5 }, { attack: 1.5, release: 2.5, cutoff: 700, detune: 0.2, res: 0.3, motion: 0.7 }],
    ['TOM', 'tom', { amp: 0.5, pan: 0.2, revSend: 0.2 }, { tune: 90, decay: 0.3, bend: 1.8, skin: 0.4, drive: 0.4 }],
  ],
  master: { volume: 0.5, duck: 0.3, duckRelease: 0.12, revSize: 0.5, dlyFb: 0.4 },
  parts: {
    INTRO: { len: 32, text: `\nkick:  x... x... x... x...\n${CHAIN.seq}\ndrone: ${hold('a2+e3', 32)}`, locks: { seq: { fxLpf: 450 } } },
    GROOVE: { len: 32, text: `${CHAIN.drums}\n${CHAIN.metal}\n${CHAIN.seq}` },
    VERSE: { len: 32, text: `${CHAIN.drums}\n${CHAIN.metal}\n${CHAIN.seq}\n${CHAIN.bark}` },
    BREAK: { len: 32, text: `\n${CHAIN.metal}\n${CHAIN.bark}\ndrone: ${hold('a2+e3', 32)}\ntom:   .... .... .... ..x.   .... .... ..x. x.xx` },
    BUILD: { text: `\nkick:  x... x... x.x. xxxx\nsnare: .... x... x.x. xxXX\ntom:   .... ..x. .x.x xxxx\nseq:   a1 a1 a2 a1   a1 a1 a2 a1   a2 a2 a2 a2   a2! a2! a3! a3!` },
    DROP: { len: 32, text: `${CHAIN.drums}\n${CHAIN.metal}\n${CHAIN.seq}\n${CHAIN.bark}\ndrone: ${hold('a2+e3', 32)}\ntom:   .... .... .... ....   .... .... .... x.xx`, locks: { seq: { index: 6 } } },
    FILL: { text: `\nkick:  x... x... x... ....\nsnare: .... x... x.xx xxXX\ntom:   ..x. ..x. .x.x ....` },
    OUTRO: { len: 32, text: `\nkick:  x... x... x... x...\n${CHAIN.metal}\n${CHAIN.seq}`, locks: { seq: { fxLpf: 700 } } },
  },
  fill: 'FILL',
  song: [['INTRO', 2], ['GROOVE', 2], ['VERSE', 4], ['BREAK', 2], ['BUILD', 1], ['DROP', 4], ['VERSE', 2], ['BUILD', 1], ['DROP', 4], ['OUTRO', 2]],
});

// ---------------------------------------------------------------- ZERO SECTOR
// EBM, 128 BPM, D minor. Faster and harder: a square-wave bass sequence with
// an octave kick, sixteenth hats, an alarm figure and big gated toms.

const SECTOR = {
  seq: 'seq:   d1 d2 d1 d1   d2 d1 d1 d2   d1 d2 d1 d1   f1 f2 c1 c2   d1 d2 d1 d1   d2 d1 d1 d2   a#0 a#1 a#0 a#0   c1 c2 c1 e1!',
  drums: `\nkick:  X... x... X... x..x\nsnare: .... X... .... X...\nhat:   xxxx xxxx xxxx xxxx`,
  alarm: 'alarm: a4 . a4 .   . . . .   . . . .   . . . .   a4 . a4 .   . . . .   c5 . a4 .   . . . .',
  voice: 'voice: . . . .   d4 _ . .   . . . .   d4 . f4 .   . . . .   d4 _ . .   . . . .   c4 . a3 .',
};

const zeroSector = () => buildSong({
  name: 'ZERO SECTOR',
  bpm: 128,
  tracks: [
    ['KICK', 'kick', { amp: 0.96 }, { tune: 52, decay: 0.26, drive: 0.7, click: 0.7, sweep: 6 }],
    ['SNARE', 'snare', { amp: 0.64, revSend: 0.35, fxCrush: 0.2 }, { tune: 220, decay: 0.18, snap: 0.9, tone: 0.6 }],
    ['HAT', 'hat', { amp: 0.16, pan: 0.2 }, { decay: 0.025, tone: 10000, metal: 0.7 }],
    ['TOM', 'tom', { amp: 0.55, pan: -0.2, revSend: 0.3 }, { tune: 80, decay: 0.4, bend: 2, skin: 0.5, drive: 0.5 }],
    ['SEQ', 'bass', { amp: 0.56, fxDist: 0.25 }, { wave: 1, sub: 0.3, cutoff: 700, res: 0.35, envAmt: 0.6, fdecay: 0.07, drive: 0.6, release: 0.03 },
      [{ dest: 'cutoff', wave: 2, rate: 64, depth: 0.5 }]],
    ['ALARM', 'wave', { amp: 0.24, pan: 0.25, revSend: 0.4, dlySend: 0.5, fxCrush: 0.3 }, { pos: 0.8, scan: 0, rate: 0.1, detune: 0.05, cutoff: 3500, res: 0.5, attack: 0.002, release: 0.06 }],
    ['VOICE', 'vox', { amp: 0.32, pan: -0.1, revSend: 0.35, dlySend: 0.3, fxDist: 0.25 }, { vowel: 0.6, talk: -0.5, rate: 0.08, buzz: 0.9, detune: 0.1, bright: 0.7, attack: 0.003, release: 0.1 }],
    ['SWEEP', 'sweep', { amp: 0.22, revSend: 0.4 }, {}],
  ],
  master: { volume: 0.46, duck: 0.3, duckRelease: 0.1, revSize: 0.55, dlyFb: 0.45 },
  parts: {
    INTRO: { len: 32, text: `\nkick:  x... x... x... x...\nhat:   xxxx xxxx xxxx xxxx\n${SECTOR.alarm}` },
    GROOVE: { len: 32, text: `${SECTOR.drums}\n${SECTOR.seq}`, locks: { seq: { fxLpf: 1500 } } },
    VERSE: { len: 32, text: `${SECTOR.drums}\n${SECTOR.seq}\n${SECTOR.voice}` },
    BREAK: { len: 32, text: `\nhat:   xxxx xxxx xxxx xxxx\n${SECTOR.alarm}\n${SECTOR.voice}\ntom:   x... .... ..x. ....   x... ..x. .x.x xxxx` },
    BUILD: { text: `\nkick:  x... x... x.x. xxxx\nsnare: .... x... x.x. xxXX\ntom:   ..x. ..x. .x.x xxxx\nsweep: x___ ____ ____ ____\nseq:   d1 d2 d1 d2   d1 d2 d1 d2   d2 d2 d2 d2   d2! d3! d2! d3!` },
    DROP: { len: 32, text: `${SECTOR.drums}\n${SECTOR.seq}\n${SECTOR.alarm}\n${SECTOR.voice}\ntom:   .... .... .... ....   .... .... .... .xxx` },
    FILL: { text: `\nkick:  x... x... x... ....\nsnare: .... x... ..x. xxXX\ntom:   x.x. .x.x x.xx xxxx` },
    OUTRO: { len: 32, text: `\nkick:  x... x... x... x...\n${SECTOR.seq}\n${SECTOR.alarm}`, locks: { seq: { fxLpf: 600 } } },
  },
  fill: 'FILL',
  song: [['INTRO', 2], ['GROOVE', 2], ['VERSE', 4], ['BREAK', 2], ['BUILD', 1], ['DROP', 4], ['VERSE', 2], ['BUILD', 1], ['DROP', 4], ['OUTRO', 2]],
});

// ---------------------------------------------------------------- VELVET ROPE
// French filter house, 123 BPM (Dm7 G Cmaj7 Am7). A chopped disco chord loop
// under a slow low-pass sweep, hard sidechain pumping, an octave bass and a
// talkbox line. Original, in the style.

const VELVET = {
  drums: `\nkick:  ${FOUR}\nclap:  ${BACKBEAT}\nhat:   ${OFF}\nshake: x.xx x.xx x.xx x.xx`,
  chords: 'chords: ' + bars((c) => `${c} . ${c} ${c}'   . ${c} . ${c}   . ${c} ${c}' .   ${c} . ${c}' .`, ['d4+f4+a4+c5', 'd4+f4+g4+b4', 'c4+e4+g4+b4', 'c4+e4+g4+a4']),
  bass: 'bass:  ' + bars((n, o, p) => `${n} . . ${n}'   . ${o} . ${n}   . . ${o} .   ${n} . ${p} ${o}'`, [['d1', 'd2', 'c2'], ['g1', 'g2', 'f2'], ['c1', 'c2', 'e1'], ['a1', 'a2', 'c2']]),
  talk: 'talk:  a4 _ . a4   _ . c5 _   a4 _ . .   . . g4 _   g4 _ . g4   _ . b4 _   d5 _ . .   . . . .   e5 _ . e5   _ . d5 _   c5 _ . .   . . b4 _   a4 _ . a4   _ . g4 _   e4 _ _ _   . . . .',
  pad: 'pad:   ' + bars(hold, ['d3+a3+f4', 'g2+d3+b3', 'c3+g3+e4', 'a2+e3+c4']),
};

const velvetRope = () => buildSong({
  name: 'VELVET ROPE',
  bpm: 123,
  tracks: [
    ['KICK', 'kick', { amp: 0.98 }, { tune: 50, decay: 0.34, drive: 0.5, click: 0.5 }],
    ['CLAP', 'clap', { amp: 0.48, revSend: 0.2 }, { tone: 1300, decay: 0.28, spread: 0.011, snap: 0.55 }],
    ['HAT', 'hat', { amp: 0.26, pan: 0.1 }, { decay: 0.13, tone: 8500, metal: 0.5 }],
    ['SHAKE', 'hat', { amp: 0.12, pan: -0.3 }, { decay: 0.025, tone: 11000, metal: 0.2 }],
    ['BASS', 'bass', { amp: 0.6 }, { wave: 0.4, sub: 0.5, cutoff: 500, res: 0.35, envAmt: 0.6, fdecay: 0.12, drive: 0.35, release: 0.05 }],
    ['CHORDS', 'stab', { amp: 0.36, revSend: 0.2, fxLpf: 1600, fxDist: 0.15 }, { detune: 0.3, cutoff: 6000, res: 0.15, envAmt: 0.3, fdecay: 0.15, release: 0.09 },
      [{ dest: 'fxLpf', wave: 1, rate: 256, depth: 0.9 }]],
    ['TALK', 'vox', { amp: 0.34, pan: 0.05, revSend: 0.3, dlySend: 0.3 }, { vowel: 0.15, talk: 0.55, rate: 0.12, buzz: 0.4, detune: 0.2, bright: 0.5, attack: 0.01, release: 0.12 },
      [{ dest: 'vowel', wave: 0, rate: 24, depth: 0.5 }]],
    ['PAD', 'pad', { amp: 0.2, revSend: 0.6 }, { attack: 0.6, release: 1.8, cutoff: 1500, detune: 0.35, motion: 0.4 }],
  ],
  master: { volume: 0.72, duck: 0.95, duckRelease: 0.24, revSize: 0.6, dlyFb: 0.4 },
  parts: {
    INTRO: { len: 64, text: `\nkick:  ${FOUR}\n${VELVET.chords}`, locks: { chords: { fxLpf: 500 } } },
    GROOVE: { len: 64, text: `${VELVET.drums}\n${VELVET.bass}\n${VELVET.chords}` },
    VERSE: { len: 64, text: `${VELVET.drums}\n${VELVET.bass}\n${VELVET.chords}\n${VELVET.talk}` },
    BREAK: { len: 64, text: `\nshake: x.xx x.xx x.xx x.xx\n${VELVET.chords}\n${VELVET.talk}\n${VELVET.pad}`, locks: { chords: { fxLpf: 700 } } },
    BUILD: { len: 32, text: `\nkick:  x... x... x... x...   x... x... x... ....\nclap:  .... x... .... x...   x.x. x.x. xxxx ....\nchords: ${rep("d4+f4+a4+c5 . d4+f4+a4+c5 d4+f4+a4+c5'", 8)}`, locks: { chords: { fxLpf: 900 } } },
    DROP: { len: 64, text: `${VELVET.drums}\n${VELVET.bass}\n${VELVET.chords}\n${VELVET.talk}\n${VELVET.pad}`, locks: { chords: { fxLpf: 9000 } } },
    FILL: { text: `\nkick:  x... x... x... ....\nclap:  .... x... x.xx x.x.\ntalk:  a4 _ a4 _   c5 _ a4 _   d5 _ _ _   . . . .` },
    OUTRO: { len: 64, text: `\nkick:  ${FOUR}\nhat:   ${OFF}\n${VELVET.chords}`, locks: { chords: { fxLpf: 600 } } },
  },
  fill: 'FILL',
  song: [['INTRO', 1], ['GROOVE', 2], ['VERSE', 2], ['BREAK', 1], ['BUILD', 1], ['DROP', 2], ['VERSE', 1], ['BUILD', 1], ['DROP', 2], ['OUTRO', 1]],
});

// ---------------------------------------------------------------- CHROME HEART
// Robot funk, 110 BPM, E minor (Em C G D). A slower strut: a rubbery bass, a
// sixteenth-note arpeggio, chopped chords through a moving filter and a
// vocoder-like voice that carries the tune.

const CHROME = {
  drums: `\nkick:  x... ..x. x... ....\nsnare: .... x... .... x...\nhat:   x.x. x.x. x.x. x.xx`,
  bass: "bass:  " + bars((n, o) => `${n} . ${n} .   . ${o}' ${n} .   . ${n} . ${o}   . ${n} ${o}' .`, [['e1', 'e2'], ['c1', 'c2'], ['g1', 'g2'], ['d1', 'd2']]),
  arp: 'arp:   ' + bars((a, b, c, d) => rep(`${a} ${b} ${c} ${d}   ${c} ${b} ${a} ${b}`, 2), [['e4', 'g4', 'b4', 'e5'], ['e4', 'g4', 'c5', 'e5'], ['d4', 'g4', 'b4', 'd5'], ['d4', 'f#4', 'a4', 'd5']]),
  chop: 'chop:  ' + bars((c) => `. . ${c} .   . ${c}' . ${c}   . . ${c} .   ${c}' . . .`, ['e4+g4+b4', 'e4+g4+c5', 'd4+g4+b4', 'd4+f#4+a4']),
  robot: 'robot: b4 _ _ .   b4 _ g4 _   e4 _ _ _   . . . .   c5 _ _ .   c5 _ g4 _   e4 _ _ _   . . g4 _   b4 _ _ .   b4 _ d5 _   b4 _ _ _   . . . .   a4 _ _ .   a4 _ f#4 _   d4 _ _ _   . . . .',
  pad: 'pad:   ' + bars(hold, ['e3+b3+g4', 'c3+g3+e4', 'g2+d3+b3', 'd3+a3+f#4']),
};

const chromeHeart = () => buildSong({
  name: 'CHROME HEART',
  bpm: 110,
  tracks: [
    ['KICK', 'kick', { amp: 0.96 }, { tune: 48, decay: 0.36, drive: 0.45, click: 0.5 }],
    ['SNARE', 'snare', { amp: 0.6, revSend: 0.3 }, { tune: 185, decay: 0.24, snap: 0.75, tone: 0.5 }],
    ['HAT', 'hat', { amp: 0.2, pan: 0.15 }, { decay: 0.04, tone: 9000, metal: 0.5 }],
    ['BASS', 'acid', { amp: 0.52 }, { wave: 0.3, cutoff: 260, res: 0.55, envAmt: 0.5, fdecay: 0.12, accent: 0.4, slide: 0.08, drive: 0.3 }],
    ['ARP', 'pluck', { amp: 0.24, pan: 0.2, revSend: 0.3, dlySend: 0.35 }, { index: 2.2, ratio: 1, decay: 0.14, cutoff: 5000 },
      [{ dest: 'cutoff', wave: 0, rate: 128, depth: 0.6 }]],
    ['CHOP', 'stab', { amp: 0.28, pan: -0.15, revSend: 0.25, fxLpf: 2500 }, { detune: 0.25, cutoff: 5000, res: 0.2, envAmt: 0.4, fdecay: 0.1, release: 0.07 },
      [{ dest: 'fxLpf', wave: 0, rate: 64, depth: 0.7 }]],
    ['ROBOT', 'vox', { amp: 0.36, revSend: 0.3, dlySend: 0.3 }, { vowel: 0.5, talk: 0.3, rate: 0.2, buzz: 0.9, detune: 0.08, bright: 0.7, attack: 0.005, release: 0.1 },
      [{ dest: 'vowel', wave: 1, rate: 16, depth: 0.7 }]],
    ['PAD', 'pad', { amp: 0.2, revSend: 0.6 }, { attack: 0.7, release: 2, cutoff: 1600, detune: 0.4, motion: 0.5 }],
  ],
  master: { volume: 0.92, duck: 0.6, duckRelease: 0.2, revSize: 0.6, dlyFb: 0.4 },
  parts: {
    INTRO: { len: 64, text: `\nhat:   x.x. x.x. x.x. x.xx\n${CHROME.arp}`, locks: { arp: { amp: 0.16 } } },
    GROOVE: { len: 64, text: `${CHROME.drums}\n${CHROME.bass}\n${CHROME.arp}` },
    VERSE: { len: 64, text: `${CHROME.drums}\n${CHROME.bass}\n${CHROME.chop}\n${CHROME.robot}` },
    BREAK: { len: 64, text: `\n${CHROME.arp}\n${CHROME.robot}\n${CHROME.pad}`, locks: { robot: { release: 0.5 } } },
    BUILD: { len: 32, text: `\nkick:  x... x... x... x...   x... x... x.x. xxxx\nsnare: .... x... .... x...   x.x. x.x. xxxx xxXX\narp:   ${rep('e4 g4 b4 e5', 8)}\npad:   ${hold('e3+b3+g4', 32)}` },
    DROP: { len: 64, text: `${CHROME.drums}\n${CHROME.bass}\n${CHROME.arp}\n${CHROME.chop}\n${CHROME.robot}\n${CHROME.pad}` },
    FILL: { text: `\nkick:  x... ..x. x... ....\nsnare: .... x... ..x. xxXX\nrobot: b4 _ b4 _   d5 _ b4 _   e5 _ _ _   . . . .` },
    OUTRO: { len: 64, text: `\nkick:  x... ..x. x... ....\nhat:   x.x. x.x. x.x. x.xx\n${CHROME.arp}\n${CHROME.pad}`, locks: { arp: { amp: 0.16 } } },
  },
  fill: 'FILL',
  song: [['INTRO', 1], ['GROOVE', 1], ['VERSE', 2], ['BREAK', 1], ['BUILD', 1], ['DROP', 2], ['VERSE', 1], ['BUILD', 1], ['DROP', 2], ['OUTRO', 1]],
});

export const EDM_SONGS = [
  { id: 'skyline', name: 'SKYLINE', style: 'BIG ROOM · 128', build: skyline },
  { id: 'northern-light', name: 'NORTHERN LIGHT', style: 'UPLIFTING TRANCE · 138', build: northernLight },
  { id: 'high-tide', name: 'HIGH TIDE', style: 'PROGRESSIVE TRANCE · 132', build: highTide },
  { id: 'glass-arrow', name: 'GLASS ARROW', style: 'TECH TRANCE · 138', build: glassArrow },
  { id: 'stargate', name: 'STARGATE', style: 'PROGRESSIVE HOUSE ANTHEM · 128', build: stargate },
  { id: 'pulse-code', name: 'PULSE CODE', style: 'ELECTRO HOUSE · 128', build: pulseCode },
  { id: 'slapback', name: 'SLAPBACK', style: 'SLAP HOUSE · 124', build: slapback },
  { id: 'monolith', name: 'MONOLITH', style: 'MELODIC TECHNO · 124', build: monolith },
  { id: 'paper-planes', name: 'PAPER PLANES', style: 'FUTURE BASS · 150', build: paperPlanes },
  { id: 'hammerfall', name: 'HAMMERFALL', style: 'HARDSTYLE · 150', build: hammerfall },
  { id: 'low-orbit', name: 'LOW ORBIT', style: 'DUBSTEP · 140', build: lowOrbit },
  { id: 'afterburn', name: 'AFTERBURN', style: 'DRUM AND BASS · 174', build: afterburn },
  { id: 'cold-chain', name: 'COLD CHAIN', style: 'EBM · 120', build: coldChain },
  { id: 'zero-sector', name: 'ZERO SECTOR', style: 'EBM · 128', build: zeroSector },
  { id: 'velvet-rope', name: 'VELVET ROPE', style: 'FRENCH FILTER HOUSE · 123', build: velvetRope },
  { id: 'chrome-heart', name: 'CHROME HEART', style: 'ROBOT FUNK · 110', build: chromeHeart },
];
