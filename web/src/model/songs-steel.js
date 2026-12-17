// Four harder EBM songs with 90s-and-later Belgian Commandos in mind: faster, darker,
// distorted sequencer basslines, and the new sampler (SMPL machine) doing what
// the sampler did on those records: orchestra hits and brass stabs played as
// riffs, chopped shouts, metal, gated snares, reversed swells and hard
// stuttered builds. All original (no melody, riff, title or sample taken from
// a real song): the samples are synthesized in synthdefs/samples.scd.

import { bars, buildSong, hold } from './song-build.js';
import { smp } from './machines.js';

const rep = (s, n) => Array(n).fill(s).join('   ');
const BACKBEAT = '.... X... .... X...';
const FOUR = 'X... x... X... x...';

/** A sampler track: [name, 'smp', mix, params]. Cut chops each hit to its step. */
const sampler = (name, sample, mix, params = {}) => [name, 'smp', mix, { smp: smp(sample), start: 0, tune: 0, len: 4, cut: 0, back: 0, ...params }];

// ---------------------------------------------------------------- KILL SWITCH
// 128 BPM, E minor (E - E - C - D). A galloping distorted bass, an orchestra
// hit riff for the hook, shouts chopped onto the backbeat, an anvil on the
// offbeats. The break plays the orchestra hits backwards.

/** Gallop: root, rest, root, root, with the octave kicking in. */
const gallop = (r, hi, tail) => `${r} . ${r} ${r}   ${hi} . ${r} ${r}   ${r} . ${r} ${r}   ${hi} . ${r} ${tail}`;

const KILL = {
  drums: `
kick:  ${FOUR}
snare: ${BACKBEAT}
hat:   ..x. ..x. ..x. ..xx`,
  bass: 'bass:  ' + bars(gallop, [['e1', 'e2', 'e1'], ['e1', 'e2', 'g1'], ['c2', 'c3', 'c2'], ['d2', 'd3', 'b1']]),
  seq: 'seq:   ' + bars((a, b, c) => `${a} . ${b} .   ${a} . ${c} .   ${a} . ${b} .   ${c} . ${b} .`, [['e3', 'b3', 'g3'], ['e3', 'b3', 'g3'], ['c3', 'g3', 'e3'], ['d3', 'a3', 'f#3']]),
  orch: 'orch:  e4 . . e4   . . g4 .   . e4 . .   d4 . b3 .   e4 . . e4   . . g4 .   . a4 . .   g4 . f#4 .',
  shout: 'shout: .... x... .... x.x.',
  anvil: 'anvil: ..x. .... ..x. ...x',
};

const killSwitch = () => buildSong({
  name: 'KILL SWITCH',
  bpm: 128,
  tracks: [
    ['KICK', 'kick', { amp: 0.95 }, { tune: 52, sweep: 6, pdecay: 0.05, decay: 0.32, click: 0.75, drive: 0.75 }],
    ['SNARE', 'snare', { amp: 0.66, revSend: 0.25 }, { tune: 220, decay: 0.18, snap: 0.9, tone: 0.5 }],
    ['HAT', 'hat', { amp: 0.28, pan: 0.2 }, { decay: 0.03, tone: 9800, metal: 0.7 }],
    sampler('ANVIL', 'anvil', { amp: 0.34, pan: -0.35, revSend: 0.25, dlySend: 0.25 }, { len: 0.3 }),
    ['BASS', 'bass', { amp: 0.62, fxDist: 0.35 }, { wave: 1, sub: 0.3, cutoff: 900, res: 0.4, envAmt: 0.6, fdecay: 0.07, drive: 0.7, release: 0.03 }],
    ['SEQ', 'fm', { amp: 0.28, pan: 0.25, dlySend: 0.35 }, { ratio: 2, index: 3, idecay: 0.06, feedback: 0.3, sub: 0, drive: 0.3, release: 0.04 }],
    sampler('ORCH', 'orch', { amp: 0.6, revSend: 0.2, fxDist: 0.15 }, { len: 0.45 }),
    sampler('SHOUT', 'hey', { amp: 0.62, pan: 0.1, revSend: 0.2, dlySend: 0.3, fxCrush: 0.25 }, { cut: 1 }),
  ],
  master: { volume: 0.7, duck: 0.35, duckRelease: 0.12, revSize: 0.6, dlyFb: 0.4 },
  parts: {
    INTRO: { len: 64, text: `\nkick:  ${FOUR}\n${KILL.anvil}\n${KILL.bass}`, locks: { bass: { fxLpf: 600 } } },
    VERSE: { len: 64, text: `${KILL.drums}\n${KILL.anvil}\n${KILL.bass}\n${KILL.seq}`, locks: { bass: { fxLpf: 2400 } } },
    DROP: {
      len: 64,
      text: `${KILL.drums.replace('..x. ..x. ..x. ..xx', 'x.x. x.xx x.x. x.xx')}\n${KILL.anvil}\n${KILL.bass}\n${KILL.orch}\n${KILL.shout}`,
      hits: { shout: { smp: [smp('hey'), smp('ha'), smp('hey'), smp('huh')] } },
    },
    BREAK: {
      len: 64,
      text: `\n${KILL.orch}\n${KILL.seq}\nshout: .... .... .... x...`,
      locks: { orch: { back: 1, len: 1.2 } },
      hits: { shout: { smp: [smp('huh')] } },
    },
    BUILD: {
      text: `
kick:  x... x... x... xxxx
snare: .... x... x.x. xxXX
shout: x.x. x.x. xxxx xxxx
bass:  ${gallop('d2', 'd3', 'b1')}`,
      hits: { shout: { smp: [smp('hey')], tune: [0, 0, 0, 0, 1, 2, 3, 4, 5, 6, 7, 8] } },
      locks: { bass: { fxLpf: 1200 } },
    },
    FILL: { text: `\nkick:  x... x... x... ....\nsnare: .... x... ..x. xXxX\nshout: .... .... .... ..x.\nanvil: x..x ..x. x... ....`, hits: { shout: { smp: [smp('ha')] } } },
    OUTRO: { len: 64, text: `\nkick:  ${FOUR}\n${KILL.anvil}\n${KILL.bass}\n${KILL.orch}`, locks: { bass: { fxLpf: 500 }, orch: { amp: 0.3 } } },
  },
  fill: 'FILL',
  song: [['INTRO', 1], ['VERSE', 1], ['DROP', 2], ['BREAK', 1], ['BUILD', 1], ['DROP', 2], ['OUTRO', 1]],
});

// ---------------------------------------------------------------- BLACK BOX
// 118 BPM, A minor (A - A - F - G). The heavy stomp: a gated snare sample on
// the backbeat, a choir chopped into a 3-3-2 stab hook, struck metal, a stark
// lead in the drop and shortwave chatter in the gaps.

const BOX = {
  drums: `
kick:  X... ..x. X..x ....
gate:  ${BACKBEAT}
hat:   x.x. x.xx x.x. x.x.`,
  bass: 'bass:  ' + bars((r, o) => `${r} . ${r} .   ${o} . ${r} ${r}   ${r} . ${r} .   ${o} ${r} ${o} ${r}`, [['a1', 'a2'], ['a1', 'a2'], ['f1', 'f2'], ['g1', 'g2']]),
  chop: 'chop:  a3 . . a3   . . a3 .   a3 . . c4   . . g3 .   a3 . . a3   . . a3 .   f3 . . f3   . . g3 .',
  lead: 'lead:  a4 _ . a4   c5 _ . b4   _ _ g4 _   a4 _ _ _   . . e5 _   d5 _ c5 _   b4 _ g4 _   a4 _ . .',
  metal: 'metal: .... .... ..x. ...x',
};

const blackBox = () => buildSong({
  name: 'BLACK BOX',
  bpm: 118,
  tracks: [
    ['KICK', 'kick', { amp: 0.95 }, { tune: 47, sweep: 5, pdecay: 0.06, decay: 0.45, click: 0.6, drive: 0.7 }],
    sampler('GATE', 'gate', { amp: 0.6 }, { len: 0.5 }),
    ['HAT', 'hat', { amp: 0.26, pan: -0.2 }, { decay: 0.035, tone: 9000, metal: 0.75 }],
    sampler('METAL', 'metal', { amp: 0.36, pan: 0.35, revSend: 0.35, dlySend: 0.2 }, { len: 0.8 }),
    ['BASS', 'bass', { amp: 0.62, fxDist: 0.3 }, { wave: 0.9, sub: 0.45, cutoff: 700, res: 0.45, envAmt: 0.6, fdecay: 0.08, drive: 0.6, release: 0.04 },
      [{ dest: 'cutoff', wave: 1, rate: 64, depth: 0.35 }]],
    sampler('CHOP', 'choir', { amp: 0.6, revSend: 0.3, dlySend: 0.15 }, { cut: 1, start: 0.02 }),
    ['LEAD', 'wave', { amp: 0.28, pan: -0.1, revSend: 0.35, dlySend: 0.35, fxDist: 0.2 }, { pos: 0.85, scan: -0.3, rate: 0.4, detune: 0.25, cutoff: 3000, res: 0.25, attack: 0.005, release: 0.2 }],
    sampler('RADIO', 'radio', { amp: 0.3, pan: 0.25, revSend: 0.3, dlySend: 0.4, fxHpf: 400 }, { len: 0.8 }),
  ],
  master: { volume: 0.7, duck: 0.4, duckRelease: 0.15, revSize: 0.7, revDamp: 0.45, dlyFb: 0.45 },
  parts: {
    INTRO: { len: 32, text: `\nkick:  X... ..x. X..x ....\n${BOX.metal}\nradio: x... .... .... ....   .... .... x... ....`, hits: { metal: { smp: [smp('metal'), smp('hammer')] } } },
    VERSE: { len: 64, text: `${BOX.drums}\n${BOX.metal}\n${BOX.bass}\nradio: .... .... .... ....   .... .... x... ....`, hits: { metal: { smp: [smp('metal'), smp('hammer')] } } },
    DROP: { len: 64, text: `${BOX.drums}\n${BOX.metal}\n${BOX.bass}\n${BOX.chop}\n${BOX.lead}`, hits: { metal: { smp: [smp('metal'), smp('hammer')] } } },
    BREAK: {
      len: 32,
      text: `\n${BOX.chop}\nradio: x... .... .... ....\nmetal: x... .... .... ....   .... .... .... ....`,
      locks: { chop: { cut: 0, len: 0.6 } },
    },
    BUILD: {
      text: `
kick:  x... x... x... x...
gate:  .... x... x.x. xxxx
chop:  a3 a3 a3 a3   a3 a3 a3 a3   g3 g3 g3 g3   g3 g3 g3 g3
bass:  a1 . a1 .   a2 . a1 a1   g1 . g1 .   g2 g1 g2 g1`,
      hits: { chop: { start: [0.02, 0.1, 0.2, 0.3] }, gate: { tune: [0, 0, 1, 2, 3, 4, 5, 6] } },
    },
    FILL: { text: `\nkick:  X... ..x. X... ....\ngate:  .... x... ..x. x.xx\nmetal: .... .... x... x...`, hits: { metal: { smp: [smp('hammer')] } } },
    OUTRO: { len: 32, text: `\nkick:  X... ..x. X..x ....\n${BOX.metal}\n${BOX.chop}`, locks: { chop: { amp: 0.3, fxLpf: 1500 } } },
  },
  fill: 'FILL',
  song: [['INTRO', 1], ['VERSE', 1], ['DROP', 2], ['BREAK', 1], ['BUILD', 1], ['DROP', 2], ['OUTRO', 1]],
});

// ---------------------------------------------------------------- STATIC FAITH
// 132 BPM, D minor (Dm - Dm - Bb - C). The fast one: four on the floor, a
// distorted acid sequence underneath, a brass stab riff for the hook, a
// hammer and boom on the downbeats and shouts that play forwards then back.

const FAITH = {
  drums: `
kick:  ${FOUR}
snare: ${BACKBEAT}
hat:   xxxx xXxx xxxx xXxx`,
  acid: 'acid:  ' + bars((r, a, b) => `${r} ${r} ${a}! ${r}   ${b} ${r} ${r} ${a}   ${r} ${a} ${r} ${b}!   ${r} ${b} ${r} ${a}`, [['d2', 'd3', 'a2'], ['d2', 'd3', 'f2'], ['a#1', 'a#2', 'f2'], ['c2', 'c3', 'g2']]),
  brass: 'brass: d4 . d4 .   f4 . . d4   . . c4 .   a3 . . .   d4 . d4 .   f4 . . g4   . . f4 .   e4 . c4 .',
  hammer: 'hammer: x... .... .... ....   .... .... x... ..x.',
  shout: 'shout: .... .... .... ..x.   .... .... .... x...',
  pad: 'pad:   ' + bars(hold, ['d3+f3+a3', 'd3+f3+a3', 'd3+f3+a#3', 'c3+e3+g3']),
};

const staticFaith = () => buildSong({
  name: 'STATIC FAITH',
  bpm: 132,
  tracks: [
    ['KICK', 'kick', { amp: 0.95 }, { tune: 54, sweep: 6, pdecay: 0.05, decay: 0.3, click: 0.7, drive: 0.8 }],
    ['SNARE', 'snare', { amp: 0.6, revSend: 0.3 }, { tune: 230, decay: 0.16, snap: 0.9, tone: 0.45 }],
    ['HAT', 'hat', { amp: 0.24, pan: 0.2 }, { decay: 0.025, tone: 10500, metal: 0.65 }],
    sampler('HAMMER', 'hammer', { amp: 0.45, pan: -0.2, revSend: 0.3 }, { len: 1.2 }),
    ['ACID', 'acid', { amp: 0.48, fxDist: 0.45 }, { wave: 1, cutoff: 500, res: 0.75, envAmt: 0.65, fdecay: 0.12, accent: 0.7, slide: 0.05, drive: 0.7 },
      [{ dest: 'cutoff', wave: 0, rate: 128, depth: 0.5 }]],
    sampler('BRASS', 'brass', { amp: 0.6, revSend: 0.25, dlySend: 0.25, fxDist: 0.2 }, { len: 0.35 }),
    sampler('SHOUT', 'hey', { amp: 0.62, pan: 0.15, revSend: 0.3, dlySend: 0.35, fxCrush: 0.3 }, { len: 0.5 }),
    ['PAD', 'pad', { amp: 0.26, revSend: 0.55 }, { attack: 0.8, release: 2, detune: 0.45, cutoff: 1100, res: 0.15, motion: 0.4 }],
  ],
  master: { volume: 0.7, duck: 0.45, duckRelease: 0.12, revSize: 0.65, dlyFb: 0.42 },
  parts: {
    INTRO: { len: 64, text: `\nkick:  ${FOUR}\nhat:   ..x. ..x. ..x. ..x.\n${FAITH.acid}`, locks: { acid: { cutoff: 260 } } },
    VERSE: { len: 64, text: `${FAITH.drums}\n${FAITH.hammer}\n${FAITH.acid}\n${FAITH.pad}`, hits: { hammer: { smp: [smp('boom'), smp('hammer'), smp('hammer')] } } },
    DROP: {
      len: 64,
      text: `${FAITH.drums}\n${FAITH.hammer}\n${FAITH.acid}\n${FAITH.brass}\n${FAITH.shout}`,
      hits: { hammer: { smp: [smp('boom'), smp('hammer'), smp('hammer')] }, shout: { smp: [smp('hey'), smp('hey')], back: [0, 1] } },
    },
    BREAK: { len: 64, text: `\n${FAITH.pad}\n${FAITH.brass}\nshout: .... .... .... ....   .... .... .... x...`, locks: { brass: { back: 1, len: 0.6 } }, hits: { shout: { smp: [smp('huh')] } } },
    BUILD: {
      text: `
kick:  x... x... x... x...
snare: x.x. x.x. xxxx xxXX
brass: d4 d4 d4 d4   d4 d4 d4 d4   d4 d4 d4 d4   d4 d4 d4 d4
acid:  ${rep('d2 d2 d3 d2', 4)}`,
      locks: { brass: { cut: 1 }, acid: { cutoff: 900 } },
      hits: { brass: { tune: [0, 0, 0, 0, 0, 0, 0, 0, 1, 2, 3, 4, 5, 6, 7, 8] } },
    },
    FILL: { text: `\nkick:  x... x... x... ....\nsnare: .... x... xxxx XXXX\nhammer: .... .... x... ....`, hits: { hammer: { smp: [smp('boom')] } } },
    OUTRO: { len: 64, text: `\nkick:  ${FOUR}\n${FAITH.hammer}\n${FAITH.acid}\n${FAITH.pad}`, locks: { acid: { cutoff: 300 } }, hits: { hammer: { smp: [smp('boom'), smp('hammer'), smp('hammer')] } } },
  },
  fill: 'FILL',
  song: [['INTRO', 1], ['VERSE', 1], ['DROP', 2], ['BREAK', 1], ['BUILD', 1], ['DROP', 2], ['OUTRO', 1]],
});

// ---------------------------------------------------------------- HARD CURRENCY
// 124 BPM, G minor (Gm - Gm - Eb - F). The anthem: an orchestra-hit call and
// a shouted answer, war toms under a pumping FM bass, steam and glass on the
// turnarounds.

const CUR = {
  drums: `
kick:  X... x... X... x...
snare: ${BACKBEAT}
hat:   ..x. ..x. ..x. ..x.
tom:   .... .... ..x. x.x.`,
  bass: 'bass:  ' + bars((r, o) => `${r} ${r} ${o} ${r}   ${r} ${o} ${r} ${r}   ${r} ${r} ${o} ${r}   ${o} ${r} ${o} ${r}`, [['g1', 'g2'], ['g1', 'g2'], ['d#1', 'd#2'], ['f1', 'f2']]),
  orch: 'orch:  g3 . . g3   . . a#3 .   . . c4 .   a#3 . a3 .   g3 . . g3   . . a#3 .   . . d4 .   c4 . . .',
  shout: 'shout: .... .... .... ....   .... .... .... ....   .... .... .... ....   .... .... ..x. x...',
  fx: 'fx:    .... .... .... ....   .... .... .... ....   .... .... .... ....   .... .... .... x...',
};

const hardCurrency = () => buildSong({
  name: 'HARD CURRENCY',
  bpm: 124,
  tracks: [
    ['KICK', 'kick', { amp: 0.95 }, { tune: 50, sweep: 5, pdecay: 0.05, decay: 0.38, click: 0.65, drive: 0.65 }],
    ['SNARE', 'snare', { amp: 0.64, revSend: 0.35 }, { tune: 200, decay: 0.22, snap: 0.85, tone: 0.6 }],
    ['HAT', 'hat', { amp: 0.28, pan: 0.15 }, { decay: 0.04, tone: 9200, metal: 0.6 }],
    ['TOM', 'tom', { amp: 0.5, pan: -0.2, revSend: 0.3 }, { tune: 90, decay: 0.35, bend: 1.9, skin: 0.4, drive: 0.5 }],
    ['BASS', 'fm', { amp: 0.55, fxDist: 0.25 }, { ratio: 1, index: 4.5, idecay: 0.08, feedback: 0.4, sub: 0.4, drive: 0.55, release: 0.04 },
      [{ dest: 'index', wave: 1, rate: 64, depth: 0.45 }]],
    sampler('ORCH', 'orch', { amp: 0.6, revSend: 0.25, fxDist: 0.1 }, { len: 0.5 }),
    sampler('SHOUT', 'hey', { amp: 0.62, revSend: 0.25, dlySend: 0.35, fxCrush: 0.2 }, { cut: 1 }),
    sampler('FX', 'steam', { amp: 0.34, pan: 0.3, revSend: 0.4, dlySend: 0.3 }, { len: 0.8 }),
  ],
  master: { volume: 0.7, duck: 0.4, duckRelease: 0.14, revSize: 0.7, dlyFb: 0.42 },
  parts: {
    INTRO: { len: 64, text: `\nkick:  X... x... X... x...\ntom:   .... .... ..x. x.x.\n${CUR.bass}`, locks: { bass: { fxLpf: 500 } } },
    VERSE: { len: 64, text: `${CUR.drums}\n${CUR.bass}\n${CUR.fx}`, hits: { fx: { smp: [smp('steam'), smp('glass')] } } },
    DROP: {
      len: 64,
      text: `${CUR.drums.replace('..x. ..x. ..x. ..x.', 'x.x. x.x. x.x. x.xx')}\n${CUR.bass}\n${CUR.orch}\n${CUR.shout}\n${CUR.fx}`,
      hits: { shout: { smp: [smp('hey'), smp('ha')] }, fx: { smp: [smp('glass')] } },
    },
    BREAK: {
      len: 32,
      text: `\ntom:   x... .... ..x. x.x.\n${CUR.orch}\nfx:    x... .... .... ....   .... .... .... ....`,
      locks: { orch: { back: 1, len: 1 }, tom: { revSend: 0.6 } },
      hits: { fx: { smp: [smp('boom')] } },
    },
    BUILD: {
      text: `
kick:  x... x... x... x...
snare: .... x... x.x. xxXX
tom:   x.x. x.x. xxxx xxxx
shout: .... x... x.x. xxxx
bass:  ${rep('f1 f1 f2 f1', 4)}`,
      hits: { shout: { smp: [smp('hey')], tune: [0, 0, 0, 1, 2, 3, 4] } },
    },
    FILL: { text: `\nkick:  X... x... X... ....\nsnare: .... x... ..x. xXxX\ntom:   .... .... x.x. x.x.` },
    OUTRO: { len: 64, text: `\nkick:  X... x... X... x...\ntom:   .... .... ..x. x.x.\n${CUR.bass}\n${CUR.orch}`, locks: { bass: { fxLpf: 600 }, orch: { amp: 0.3 } } },
  },
  fill: 'FILL',
  song: [['INTRO', 1], ['VERSE', 1], ['BUILD', 1], ['DROP', 2], ['BREAK', 1], ['BUILD', 1], ['DROP', 2], ['OUTRO', 1]],
});

// ---------------------------------------------------------------- LAST RITES
// 124 BPM, C minor (Cm - Ab - Eb - Bb). The dramatic one, in the mould of
// early-90s Belgian Commandos singles: a pumping sixteenth bass, a choir on every
// half bar, an orchestra-hit hook answered by a high singing lead, gated
// snare samples and shouts on the turnaround. Original notes and title.

const RITES = {
  drums: `
kick:  ${FOUR}
gate:  ${BACKBEAT}
hat:   x.X. x.X. x.X. x.Xx`,
  bass: 'bass:  ' + bars((r, o) => `${r} ${o} ${r} ${r}   ${o} ${r} ${r} ${o}   ${r} ${o} ${r} ${r}   ${o} ${r} ${o} ${r}`, [['c2', 'c3'], ['g#1', 'g#2'], ['d#2', 'd#3'], ['a#1', 'a#2']]),
  choir: 'choir: ' + bars((r) => `${r} . . .   . . . .   ${r} . . .   . . . .`, ['c4', 'g#3', 'd#4', 'a#3']),
  orch: 'orch:  c4 . . c4   . . d#4 .   . . g4 .   f4 . d#4 .   g#3 . . g#3   . . c4 .   . . d#4 .   c4 . . .   d#4 . . d#4   . . g4 .   . . a#4 .   g4 . f4 .   a#3 . . a#3   . . d4 .   f4 . d4 .   a#3 . . .',
  lead: 'lead:  g5 _ _ _   _ _ f5 _   d#5 _ _ _   c5 _ _ _   c5 _ _ _   _ _ d#5 _   c5 _ _ _   g#4 _ _ _   a#4 _ _ _   _ _ c5 _   d#5 _ _ _   g5 _ _ _   f5 _ _ _   _ _ d5 _   a#4 _ _ _   . . . .',
  shout: 'shout: .... .... .... ....   .... .... .... ....   .... .... .... ....   .... .... ..x. x...',
};

const lastRites = () => buildSong({
  name: 'LAST RITES',
  bpm: 124,
  tracks: [
    ['KICK', 'kick', { amp: 0.95 }, { tune: 50, sweep: 5, pdecay: 0.05, decay: 0.36, click: 0.65, drive: 0.6 }],
    sampler('GATE', 'gate', { amp: 0.58, revSend: 0.15 }, { len: 0.5 }),
    ['HAT', 'hat', { amp: 0.26, pan: 0.2 }, { decay: 0.035, tone: 9500, metal: 0.65 }],
    ['BASS', 'bass', { amp: 0.6, fxDist: 0.25 }, { wave: 1, sub: 0.35, cutoff: 800, res: 0.4, envAmt: 0.6, fdecay: 0.07, drive: 0.55, release: 0.03 },
      [{ dest: 'cutoff', wave: 1, rate: 64, depth: 0.3 }]],
    sampler('CHOIR', 'choir', { amp: 0.5, revSend: 0.45 }, { len: 1.2 }),
    sampler('ORCH', 'orch', { amp: 0.6, revSend: 0.25, fxDist: 0.1 }, { len: 0.5 }),
    ['LEAD', 'wave', { amp: 0.27, pan: -0.1, revSend: 0.45, dlySend: 0.4 }, { pos: 0.6, scan: 0.2, rate: 1, detune: 0.3, cutoff: 3800, res: 0.15, attack: 0.02, release: 0.4 }],
    sampler('SHOUT', 'hey', { amp: 0.62, pan: 0.1, revSend: 0.3, dlySend: 0.35, fxCrush: 0.2 }, { cut: 1 }),
  ],
  master: { volume: 0.7, duck: 0.4, duckRelease: 0.14, revSize: 0.8, revDamp: 0.4, dlyFb: 0.45 },
  parts: {
    INTRO: { len: 64, text: `\nkick:  ${FOUR}\n${RITES.choir}\n${RITES.bass}`, locks: { bass: { fxLpf: 450 } } },
    VERSE: { len: 64, text: `${RITES.drums}\n${RITES.bass}\n${RITES.choir}\n${RITES.shout}`, hits: { shout: { smp: [smp('hey'), smp('ha')] } } },
    BUILD: {
      text: `
kick:  x... x... x... xxxx
gate:  .... x... x.x. xxxx
orch:  a#3 . a#3 .   a#3 . a#3 .   a#3 a#3 a#3 a#3   a#3 a#3 a#3 a#3
bass:  ${rep('a#1 a#1 a#2 a#1', 4)}`,
      locks: { orch: { cut: 1 } },
      hits: { orch: { tune: [0, 0, 0, 0, 1, 2, 3, 4, 5, 6, 7, 8] }, gate: { tune: [0, 0, 1, 2, 3, 4, 5, 6] } },
    },
    DROP: {
      len: 64,
      text: `${RITES.drums}\n${RITES.bass}\n${RITES.choir}\n${RITES.orch}\n${RITES.lead}\n${RITES.shout}`,
      hits: { shout: { smp: [smp('hey'), smp('ha')] } },
    },
    BREAK: { len: 64, text: `\n${RITES.choir}\n${RITES.lead}\norch:  c4 . . .   . . . .   . . . .   . . . .`, locks: { orch: { back: 1, len: 1.1 }, lead: { cutoff: 2200 } } },
    FILL: { text: `\nkick:  x... x... x... ....\ngate:  .... x... ..x. x.xx\nshout: .... .... .... x...`, hits: { shout: { smp: [smp('huh')] } } },
    OUTRO: { len: 64, text: `\nkick:  ${FOUR}\n${RITES.bass}\n${RITES.choir}`, locks: { bass: { fxLpf: 500 } } },
  },
  fill: 'FILL',
  song: [['INTRO', 1], ['VERSE', 1], ['BUILD', 1], ['DROP', 2], ['BREAK', 1], ['BUILD', 1], ['DROP', 2], ['OUTRO', 1]],
});

export const STEEL_SONGS = [
  { id: 'kill-switch', name: 'KILL SWITCH', style: 'HARD EBM · 128', build: killSwitch },
  { id: 'black-box', name: 'BLACK BOX', style: 'HARD EBM · 118', build: blackBox },
  { id: 'static-faith', name: 'STATIC FAITH', style: 'ACID EBM · 132', build: staticFaith },
  { id: 'hard-currency', name: 'HARD CURRENCY', style: 'HARD EBM · 124', build: hardCurrency },
  { id: 'last-rites', name: 'LAST RITES', style: 'EBM ANTHEM · 124', build: lastRites },
];
