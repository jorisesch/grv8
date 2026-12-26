// Five more classical pieces as club tracks, the second half of the REMAKES set. The tunes are
// Vivaldi's, Bach's, Mozart's, Wagner's and Tchaikovsky's (all long out of copyright),
// checked against transcriptions of the scores and moved from three beats to four where they had three. The grooves,
// sounds and forms are ours, and nobody else's remake was a model.

import { bars, buildSong, hold } from './song-build.js';
import { smp } from './machines.js';
import { n, octaves, score, shift } from './classical-tunes.js';

const FOUR = 'x... x... x... x...';
const BACKBEAT = '.... x... .... x...';
const OFF = '..x. ..x. ..x. ..x.';
// the classic clap ramp: quarters, eighths, sixteenths, and the kick lets go on the last beat
const RAMP_KICK = `${FOUR} x... x... x.x. ....`;
const RAMP_CLAP = 'x... x... x... x... x.x. x.x. xxxx xxXX';
const rep = (s, k) => Array(k).fill(s).join(' ');
const sampler = (name, sample, mix, params = {}) => [name, 'smp', mix, { smp: smp(sample), start: 0, tune: 0, len: 4, cut: 0, back: 0, ...params }];
/** A filter that opens (or closes) hit by hit through a part. */
const opening = (from, to, k) => ({ cutoff: Array.from({ length: k }, (_, i) => Math.round(from * (to / from) ** (i / (k - 1)))) });
/** One chord a bar, held. */
const held = (chords) => chords.map((c) => hold(c)).join(' ');

// ---------------------------------------------------------------- VAIVAILDI
// The storm that ends Summer, as hard techno, 140 BPM, G minor. The strings hammer sixteenths as he
// wrote them. On top the first note of each bar steps down, G F E flat D; then come the lightning
// runs, the broken chords, and his chase through the circle of fifths.

/** A bar of hammering: the falling note in octaves on the one, the pedal under it. */
const hammer = (top, pedal) => `${top}! ${pedal} ${pedal} ${pedal} ${rep(`${pedal}! ${pedal} ${pedal} ${pedal}`, 3)}`;
const broken = (a, b, c, d) => rep(`${a}! ${b} ${c} ${d}`, 4);
const VV = {
  drums: { kick: 'X... x... X... x...', clap: BACKBEAT, hat: 'xoxo xoxo xoxo xoxX', ride: OFF },
  fall: bars(hammer, [['g4+g5', 'g4'], ['f4+f5', 'g4'], ['d#4+d#5', 'g4'], ['d4+d5', 'g4']]),
  fall2: bars(hammer, [['d4+d5', 'd4'], ['c4+c5', 'd4'], ['a#3+a#4', 'd4'], ['a3+a4', 'd4']]),
  fallC: bars(hammer, [['c4+c5', 'c4'], ['a#3+a#4', 'c4'], ['g#3+g#4', 'c4'], ['g3+g4', 'c4']]),
  // the same falling notes as hits against the beat
  hits: (notes) => bars((x) => n(`${x}!/3 ${x}/3 ${x}!/4 ${x}/2 ${x}!/4`), notes),
  // lightning: down two octaves and back up into the next one
  runs: n('. d5! c5 a#4 a4! g4 f#4 e4 d4! c4 a#3 a3 g3! a3 a#3 c4 | . g5! f5 d#5 d5! c5 a#4 a4 g4! f4 d#4 d4 c4! d4 d#4 f4 | . a#5! a5 g5 f5! d#5 d5 c5 a#4! a4 g4 f4 d#4! f4 g4 a4 | . d6! c6 a#5 a5! g5 f#5 e5 d5! c5 a#4 a4 g4! a4 a#4 c5'),
  arps: bars(broken, [['a#5', 'g5', 'd5', 'a#4'], ['g5', 'd#5', 'c5', 'g4'], ['a5', 'f#5', 'd5', 'a4'], ['a#5', 'g5', 'd5', 'a#4']]),
  // the chase: every bar a fifth lower
  chase: bars(broken, [['a#5', 'g5', 'd5', 'a#4'], ['a#5', 'g5', 'e5', 'c5'], ['a5', 'f5', 'c5', 'a4'], ['a5', 'f5', 'd5', 'a#4']]),
  chase2: bars(broken, [['g5', 'd#5', 'a#4', 'g4'], ['g5', 'd#5', 'c5', 'g#4'], ['g5', 'd5', 'b4', 'g4'], ['f5', 'd5', 'b4', 'g4']]),
  roll: (roots) => bars((r) => { const up = shift(r, 1); return `. ${r} ${r} ${r} . ${r} ${up} ${r} . ${r} ${r} ${r} . ${r} ${up} ${up}`; }, roots),
  stabs: (chords) => bars((c) => `. . ${c} . . ${c}' . . ${c} . . ${c}' . . ${c} .`, chords),
  // the violin alone, over its open string
  solo: bars((a, b, c, d) => [a, b, c, d].map((x) => `${x}! d5 . d5`).join(' '), [['d6', 'c6', 'a#5', 'a5'], ['a#5', 'c#6', 'd6', 'c6'], ['a#5', 'a5', 'a#5', 'c#6'], ['d6', 'c6', 'a#5', 'a5']]),
  climb: n('d4!/4 f#4!/4 a4!/4 a#4!/4 | c5!/2 d5!/2 d#5!/2 f#5!/2 g5!/2 a5!/2 a#5!/2 c6!/2'),
};
const vaivaildi = () => buildSong({
  name: 'VAIVAILDI',
  bpm: 140,
  tracks: [
    ['KICK', 'kick', { amp: 1 }, { tune: 49, decay: 0.36, drive: 0.72, click: 0.7, sweep: 5.5, pdecay: 0.045 }],
    ['CLAP', 'clap', { amp: 0.5, revSend: 0.22 }, { tone: 1400, decay: 0.22, spread: 0.01, snap: 0.75 }],
    ['HAT', 'hat', { amp: 0.24, pan: 0.18 }, { decay: 0.03, tone: 10000, metal: 0.55 }],
    ['RIDE', 'hat', { amp: 0.28, pan: -0.15 }, { decay: 0.17, tone: 9000, metal: 0.75 }],
    ['BASS', 'bass', { amp: 0.62, fxDist: 0.2 }, { wave: 0.8, sub: 0.7, cutoff: 480, res: 0.3, envAmt: 0.45, fdecay: 0.07, drive: 0.6, release: 0.03 }],
    sampler('ORCH', 'orch', { amp: 0.56, revSend: 0.24, fxDist: 0.1 }, { len: 0.45 }),
    ['STRINGS', 'bow', { amp: 0.52, pan: -0.08, revSend: 0.28, dlySend: 0.1 }, { attack: 0.006, release: 0.07, ens: 0.55, bright: 0.75, vib: 0.1 }],
    ['SAW', 'ssaw', { amp: 0.72, pan: 0.08, revSend: 0.3, dlySend: 0.2 }, { detune: 0.55, layer: 0, cutoff: 4200, res: 0.08, envAmt: 0.1, fdecay: 0.15, attack: 0.003, release: 0.1 }],
  ],
  master: { volume: 0.62, duck: 0.6, duckRelease: 0.14, revSize: 0.7, revDamp: 0.45, dlyFb: 0.38 },
  parts: {
    STORM: { len: 64, text: score({ strings: VV.fall, orch: bars((x) => `${x}! ${rep('.', 15)}`, ['g4', 'f4', 'd#4', 'd4']) }), locks: { orch: { len: 1.5 } } },
    INTRO: { len: 64, text: score({ kick: FOUR, ride: OFF, bass: VV.roll(['g1', 'g1', 'g1', 'g1']), strings: VV.fall2 }), locks: { strings: { fxLpf: 1500 }, bass: { cutoff: 300 } } },
    GROOVE: { len: 64, text: score({ ...VV.drums, bass: VV.roll(['g1', 'g1', 'g1', 'g1']), strings: VV.fall }) },
    LIGHTNING: { len: 64, text: score({ ...VV.drums, bass: VV.roll(['g1', 'c2', 'd#1', 'g1']), strings: VV.runs, orch: bars((x) => `${x}! ${rep('.', 15)}`, ['g4', 'c4', 'd#4', 'g4']) }) },
    STILL: { len: 64, text: score({ strings: VV.solo, bass: held(['d2', 'd2', 'd2', 'd2']) }), locks: { bass: { cutoff: 180, amp: 0.14, release: 0.3 }, strings: { release: 0.14, vib: 0.3, dlySend: 0.3, revSend: 0.45 } } },
    BUILD: {
      len: 32,
      text: score({ kick: RAMP_KICK, clap: RAMP_CLAP, hat: rep('xxxx', 8), bass: `${rep('. d1 d2 d1', 4)} ${rep('.', 16)}`, strings: octaves(VV.climb), saw: rep('d4', 32) }),
      locks: { clap: { amp: 0.8 }, strings: { release: 0.12 }, saw: { amp: 0.4 } },
      hits: { saw: opening(400, 5000, 32) },
    },
    DROP: { len: 64, text: score({ ...VV.drums, bass: VV.roll(['g1', 'f1', 'd#1', 'd1']), strings: VV.fall, orch: VV.hits(['g4', 'f4', 'd#4', 'd4']), saw: VV.hits(['g4+a#4+d5', 'f4+a#4+d5', 'd#4+g4+a#4', 'd4+g4+a4']) }) },
    'DROP 2': { len: 64, text: score({ ...VV.drums, bass: VV.roll(['g1', 'c2', 'd1', 'g1']), strings: VV.arps, saw: VV.stabs(['g3+a#3+d4', 'g3+c4+d#4', 'f#3+a3+d4', 'g3+a#3+d4']), orch: bars((x) => `${x}! ${rep('.', 15)}`, ['g4', 'c4', 'd4', 'g4']) }) },
    CHASE: { len: 64, text: score({ ...VV.drums, bass: VV.roll(['g1', 'c2', 'f1', 'a#1']), strings: VV.chase, saw: VV.stabs(['g3+a#3+d4', 'g3+a#3+e4', 'a3+c4+f4', 'a#3+d4+f4']) }) },
    'CHASE 2': { len: 64, text: score({ ...VV.drums, bass: VV.roll(['d#1', 'g#1', 'g1', 'g1']), strings: VV.chase2, saw: VV.stabs(['g3+a#3+d#4', 'g#3+c4+d#4', 'g3+b3+d4', 'g3+b3+f4']) }) },
    'STORM C': { len: 64, text: score({ ...VV.drums, bass: VV.roll(['c2', 'c2', 'g#1', 'g1']), strings: VV.fallC, orch: VV.hits(['c4', 'a#3', 'g#3', 'g3']) }), locks: { orch: { amp: 0.42 } } },
    FILL: { text: score({ kick: 'X... x... x.x. ....', clap: RAMP_CLAP.slice(-19), hat: rep('xxxx', 4) }), locks: { clap: { amp: 0.72 } } },
    OUTRO: { len: 64, text: score({ kick: FOUR, hat: VV.drums.hat, ride: OFF, bass: VV.roll(['g1', 'g1', 'g1', 'g1']) }), locks: { bass: { cutoff: 300 } } },
  },
  fill: 'FILL',
  song: [['STORM', 1], ['INTRO', 1], ['GROOVE', 1], ['LIGHTNING', 1], ['BUILD', 1], ['DROP', 2], ['DROP 2', 1], ['CHASE', 1], ['CHASE 2', 1], ['STORM C', 1],
    ['STILL', 1], ['BUILD', 1], ['DROP', 1], ['DROP 2', 1], ['LIGHTNING', 1], ['CHASE', 1], ['CHASE 2', 1], ['STORM C', 1], ['DROP 2', 1], ['OUTRO', 1]],
});

// ---------------------------------------------------------------- BAICH
// The Toccata in D minor as hoover rave, 144 BPM. The three notes everybody knows are the hook, the
// spinning runs become three against four, and the fugue is a sixteenth note riff as it stands.

const threes = (cell, last) => `${rep(cell, 5)} ${last}`;
const BC = {
  drums: { kick: FOUR, clap: BACKBEAT, hat: 'xoxo xoxo xoxo xoxo', ride: OFF },
  call: n('a4! g4 a4/4 ./2 a4! g4 a4!/2 ./4 | g4 f4 e4 d4 c#4/2 d4!/4 ./2 a3/2 d4/2 | a#4! a4 a#4/4 ./2 a#4! a4 a#4!/2 ./4 | a4 g4 f4 e4 c#4/2 e4!/4 ./2 c#4/2 e4/2'),
  // the opening as he wrote it: high, then an octave down, then the chord that stacks up
  open: n('a5! g5 a5/10 ./4 | g5 f5 e5 d5 c#5!/3 d5/5 ./4 | a4! g4 a4/6 ./4 e4 f4 c#4 d4 | d3/4 d3+c#4/4 d3+c#4+e4/4 d3+c#4+e4+g4/4'),
  spin: `${threes('d5! e5 c#5', 'd5')} ${threes('f5! g5 e5', 'f5')} ${threes('a5! a#5 g5', 'a5')} ${n('g5! a#5 e5 f5! a5 d5 e5! g5 c#5 d5! f5 a4 c#5! e5 a4 c#5')}`,
  fugue: n('. a4 g4 a4 f4! a4 e4 a4 d4! a4 c#4 a4 d4! a4 e4 a4 | f4! a4 a3 a4 b3! a4 c#4 a4 d4! a4 c#4 a4 d4! a4 e4 a4 | f4! a4 e4 a4 d4! a4 c4 a4 a#3! a4 c4 a4 d4! g4 a#3 g4 | e4! g4 d4 g4 c#4! g4 d4 g4 e4! g4 c#4 g4 a3! g4 c#4 e4'),
  bass: (roots) => bars((r) => { const up = shift(r, 1); return `. . ${r}! ${r} . . ${up} ${r} . . ${r}! ${r} . ${r} ${up} ${r}`; }, roots),
  stab: (chords) => bars((c) => `${c}! . . ${c} . . ${c} . . . ${c}! . . ${c} . .`, chords),
};
const DM = ['d1', 'd1', 'g1', 'a1'];
const DM_CHORDS = ['a3+d4+f4', 'a3+d4+f4', 'a#3+d4+g4', 'a3+c#4+e4'];
const baich = () => buildSong({
  name: 'BAICH',
  bpm: 144,
  tracks: [
    ['KICK', 'kick', { amp: 1 }, { tune: 51, decay: 0.33, drive: 0.6, click: 0.7, sweep: 5.5, pdecay: 0.045 }],
    ['CLAP', 'clap', { amp: 0.5, revSend: 0.25 }, { tone: 1500, decay: 0.24, spread: 0.011, snap: 0.7 }],
    ['HAT', 'hat', { amp: 0.22, pan: 0.2 }, { decay: 0.03, tone: 9800, metal: 0.5 }],
    ['RIDE', 'hat', { amp: 0.3, pan: -0.12 }, { decay: 0.16, tone: 9200, metal: 0.65 }],
    ['BASS', 'bass', { amp: 0.78 }, { wave: 0.6, sub: 0.75, cutoff: 560, res: 0.28, envAmt: 0.5, fdecay: 0.08, drive: 0.5, release: 0.04 }],
    ['HOOVER', 'stab', { amp: 0.5, revSend: 0.26, dlySend: 0.18, fxDist: 0.15 }, { detune: 0.9, cutoff: 2200, res: 0.18, envAmt: 0.5, fdecay: 0.4, attack: 0.012, release: 0.14 }],
    ['ORGAN', 'wave', { amp: 0.46, pan: -0.1, revSend: 0.42, dlySend: 0.1 }, { pos: 0.14, scan: 0, rate: 0.5, detune: 0.18, cutoff: 6000, res: 0, attack: 0.006, release: 0.12 }],
    ['PIANO', 'piano', { amp: 0.6, pan: 0.12, revSend: 0.25, dlySend: 0.2 }, { hard: 0.8, decay: 1.6, release: 0.12, detune: 0.4 }],
  ],
  master: { volume: 0.68, duck: 0.65, duckRelease: 0.15, revSize: 0.78, revDamp: 0.35, dlyFb: 0.4 },
  parts: {
    TOCCATA: { len: 64, text: score({ organ: octaves(BC.open) }), locks: { organ: { release: 0.9, revSend: 0.65, amp: 0.6 } } },
    INTRO: { len: 64, text: score({ kick: FOUR, ride: OFF, organ: BC.fugue }), locks: { organ: { fxLpf: 1400 } } },
    GROOVE: { len: 64, text: score({ ...BC.drums, bass: BC.bass(DM), organ: octaves(BC.fugue) }), locks: { organ: { amp: 0.3 } } },
    BREAK: { len: 64, text: score({ organ: octaves(BC.call), piano: n('d3+a3+d4+f4/16 d3+a3+d4+f4/4 a2+a3+c#4+e4/2 d3+a3+d4+f4/10 g2+a#3+d4+g4/16 a2+a3+c#4+e4/16') }), locks: { organ: { release: 0.5, revSend: 0.6 }, piano: { decay: 4, release: 0.8, hard: 0.45 } } },
    BUILD: {
      len: 32,
      text: score({ kick: RAMP_KICK, clap: RAMP_CLAP, hat: rep('xxxx', 8), bass: `${rep('. a1 a2 a1', 4)} ${rep('.', 16)}`, hoover: rep('a3 .', 16), organ: `${threes('a4! a#4 g4', 'a4')} ${threes('c#5! d5 a4', 'c#5')}` }),
      locks: { clap: { amp: 0.8 }, hoover: { amp: 0.34, release: 0.06 } },
      hits: { hoover: opening(350, 5000, 16) },
    },
    DROP: { len: 64, text: score({ ...BC.drums, bass: BC.bass(DM), hoover: octaves(BC.call), piano: BC.stab(DM_CHORDS) }), locks: { piano: { amp: 0.42 } } },
    SPIN: { len: 64, text: score({ ...BC.drums, bass: BC.bass(['d1', 'd1', 'a1', 'a1']), organ: octaves(BC.spin), hoover: BC.stab(['a3+d4', 'a3+d4', 'a3+e4', 'a3+e4']) }), locks: { hoover: { amp: 0.3, release: 0.08 } } },
    FUGUE: { len: 64, text: score({ ...BC.drums, bass: BC.bass(DM), organ: octaves(BC.fugue), piano: BC.stab(['a3+a4', 'a3+a4', 'd4+a4', 'a3+a4']) }) },
    FILL: { text: score({ kick: 'x... x... x.x. ....', clap: RAMP_CLAP.slice(-19), ride: rep('..x.', 4) }), locks: { clap: { amp: 0.72 } } },
    OUTRO: { len: 64, text: score({ kick: FOUR, hat: BC.drums.hat, ride: OFF, bass: BC.bass(['d1', 'd1', 'd1', 'd1']), organ: BC.fugue }), locks: { organ: { fxLpf: 1200, amp: 0.3 }, bass: { cutoff: 320 } } },
  },
  fill: 'FILL',
  song: [['TOCCATA', 1], ['INTRO', 1], ['GROOVE', 2], ['BUILD', 1], ['DROP', 2], ['SPIN', 1], ['FUGUE', 1], ['DROP', 1], ['BREAK', 1], ['TOCCATA', 1], ['BUILD', 1],
    ['DROP', 2], ['SPIN', 1], ['FUGUE', 2], ['DROP', 1], ['SPIN', 1], ['OUTRO', 1]],
});

// ---------------------------------------------------------------- MOZAIRT
// The Lacrimosa as slow, dark EBM, 100 BPM, D minor. The sighs of the violins fall between the
// beats, the choir sings his four parts, and the line that climbs by half steps is the build.

const pulse = (a, b = a) => [a, b].map((r) => { const up = shift(r, 1); return `${r}! . ${r} ${r} ${up} . ${r} ${r}`; }).join(' ');
const MZ = {
  drums: { kick: 'X... x... X... x...', snare: '.... X... .... X...', hat: 'x.xx x.xx x.xx x.xx', metal: '.... .... .... ..x. .... .... ...x ..x.' },
  // ". c# d": a rest, then a pair, on every beat
  sighs: n('. c#5 d5/2 . a5 a#5/2 . d5 c#5/2 . c#5 a#4/2 | . a4 d5/2 . a#4 g4/2 . e4 f4/2 . a4 c#4/2'),
  sighs2: rep(n('. c#5 d5/2 . a5 a#5/2 . e5 d5/2 . a#5 a5/2'), 2),
  tune: n('a4!/5 f5/2 d5 d5!/4 c#5/2 ./2 | a4!/5 f5/2 d5 d5!/4 c#5/4'),
  choir: n('f3+a3+d4/8 e3+g3+a#3+d4/4 e3+a3+c#4/4 | f3+a3+d4/8 e3+g3+a#3+d4/4 e3+a3+c#4/4'),
  bass: `${pulse('d1', 'e1').split(' ').slice(0, 12).join(' ')} a1! . a1 a2 ${pulse('d1', 'e1').split(' ').slice(0, 12).join(' ')} a1! . a1 a2`,
  // qua resurget: up by half steps to the high A
  climb: n('d4!/4 e4/4 f4/4 g4/4 | a4!/4 b4/4 c5/4 d5/4 | d#5!/4 e5/4 f5/4 f#5/4 | g5!/4 g#5/4 a5!/6 ./2'),
  climbChords: n('f3+a3+d4/4 a3+c#4+e4/4 a3+d4+f4/4 c4+e4+g4/4 | c4+f4+a4/4 b3+e4+g#4/4 c4+e4+a4/4 b3+d4+g4/4 | c4+d#4+g4/4 c4+e4+g4/4 c4+f4+a4/4 c4+d#4+a4/4 | b3+d4+g4/4 b3+d4+f4/4 a3+d4+f4/4 a3+c#4+e4/2 ./2'),
  climbBass: n('d2/4 a1/4 d2/4 c2/4 | f1/4 e1/4 a1/4 g1/4 | c2/4 a#1/4 a1/4 c2/4 | b1/4 a#1/4 a1/6 ./2'),
  // dona eis requiem: everything steps down, and comes to rest on D
  dona: n('d5!/4 c5/4 a#4/4 a4/4 | a#4!/4 a4/4 g4/4 f4/4 | e4!/4 d4/4 c#4/4 d4/4 | e4!/4 f4/4 e4/8'),
  donaChords: n('a3+d4+f4/4 a3+c4+f#4/4 a#3+d4+g4/4 a3+c4+f4/4 | g3+a#3+d#4/4 g3+c4+d#4/4 g3+a#3+c#4/4 f3+a3+d4/4 | g3+a#3+e4/4 f3+b3+d4/4 e3+a3+c#4/4 f3+a3+d4/4 | e3+a3+c#4/4 f3+a3+d4/4 e3+a3+c#4/8'),
  donaBass: ['d1', 'd1', 'g1', 'f1', 'd#1', 'c1', 'c#1', 'd1', 'g1', 'g#1', 'a1', 'a1', 'a1', 'a1', 'a1', 'a1'].map((r) => `${r}! . ${r} ${shift(r, 1)}`).join(' '),
};
const mozairt = () => buildSong({
  name: 'MOZAIRT',
  bpm: 100,
  tracks: [
    ['KICK', 'kick', { amp: 1 }, { tune: 46, decay: 0.42, drive: 0.6, click: 0.6, sweep: 5, pdecay: 0.05 }],
    ['SNARE', 'snare', { amp: 0.62, revSend: 0.35 }, { tune: 190, decay: 0.28, snap: 0.85, tone: 0.5 }],
    ['HAT', 'hat', { amp: 0.22, pan: 0.2 }, { decay: 0.035, tone: 9400, metal: 0.6 }],
    sampler('METAL', 'anvil', { amp: 0.26, pan: -0.3, revSend: 0.4, dlySend: 0.25 }, { len: 0.5, tune: -5 }),
    ['BASS', 'bass', { amp: 0.5, fxDist: 0.25 }, { wave: 0.9, sub: 0.6, cutoff: 620, res: 0.35, envAmt: 0.55, fdecay: 0.1, drive: 0.6, release: 0.04 }],
    ['SIGHS', 'bow', { amp: 0.58, pan: 0.15, revSend: 0.42, dlySend: 0.25 }, { attack: 0.015, release: 0.16, ens: 0.55, bright: 0.65, vib: 0.3 }],
    ['CHOIR', 'vox', { amp: 0.6, revSend: 0.6 }, { vowel: 0.75, talk: -0.1, rate: 0.6, buzz: 0.25, detune: 0.55, bright: 0.42, attack: 0.09, release: 0.5 }],
    ['LEAD', 'ssaw', { amp: 0.9, pan: -0.05, revSend: 0.36, dlySend: 0.22 }, { detune: 0.55, layer: -0.3, cutoff: 2800, res: 0.05, envAmt: 0.1, fdecay: 0.4, attack: 0.012, release: 0.22 }],
  ],
  master: { volume: 0.72, duck: 0.5, duckRelease: 0.18, revSize: 0.88, revDamp: 0.4, dlyFb: 0.42 },
  parts: {
    SIGHS: { len: 32, text: score({ sighs: MZ.sighs, bass: n('d2/4 d2/4 e2/4 g2/4 | f2/4 g2/4 a2/4 a1/4') }), locks: { bass: { cutoff: 220, amp: 0.2, release: 0.2 }, sighs: { amp: 0.6 } } },
    INTRO: { len: 32, text: score({ kick: FOUR, bass: MZ.bass, sighs: MZ.sighs2, metal: MZ.drums.metal }), locks: { bass: { cutoff: 320 } } },
    VERSE: { len: 32, text: score({ ...MZ.drums, bass: MZ.bass, sighs: MZ.sighs2, choir: MZ.choir }) },
    CLIMB: { len: 64, text: score({ choir: MZ.climbChords, sighs: octaves(MZ.climb), bass: MZ.climbBass, kick: 'x... .... x... .... x... .... x... .... x... x... x... x... x.x. x.x. x... ....', snare: `${rep('.', 32)} x... x... x... x... x.x. x.x. xxxx xxXX` }), locks: { bass: { release: 0.2, cutoff: 420 }, sighs: { attack: 0.05, release: 0.3 }, snare: { amp: 0.56 } } },
    DROP: { len: 32, text: score({ ...MZ.drums, bass: MZ.bass, lead: octaves(MZ.tune), choir: MZ.choir, sighs: MZ.sighs2 }), locks: { sighs: { amp: 0.36 }, choir: { amp: 0.5 } } },
    DONA: { len: 64, text: score({ ...MZ.drums, bass: MZ.donaBass, lead: octaves(MZ.dona), choir: MZ.donaChords }) },
    PRAYER: { len: 64, text: score({ choir: MZ.donaChords, sighs: octaves(MZ.dona) }), locks: { choir: { amp: 0.62, attack: 0.2, release: 1 }, sighs: { attack: 0.12, release: 0.5, amp: 0.34 } } },
    FILL: { text: score({ kick: 'X... x... x.x. ....', snare: '.... X... x.x. xxXX' }) },
    AMEN: { len: 64, text: score({ choir: n('d3+g3+a#3+d4+g4/32 d3+f#3+a3+d4+f#4/32'), bass: n('d2/32 d2/32'), kick: `x ${rep('.', 63)}` }), locks: { choir: { amp: 0.5, attack: 0.3, release: 1.6 }, bass: { cutoff: 200, amp: 0.22, release: 0.6 } } },
  },
  fill: 'FILL',
  song: [['SIGHS', 1], ['INTRO', 2], ['VERSE', 2], ['CLIMB', 1], ['DROP', 2], ['DONA', 1], ['VERSE', 1], ['PRAYER', 1], ['CLIMB', 1], ['DROP', 2], ['DONA', 1], ['DROP', 2], ['AMEN', 1]],
});

// ---------------------------------------------------------------- WAIGNER
// The Ride of the Valkyries as a festival anthem, 130 BPM, B minor. The horses' gallop is the
// groove, the strings fall and rush back up as in the score, and the horns get the drop.

const ride = (a, b, c, d, e = c) => `${a}!/3 ${b} ${c}/4 ${d}!/4 ${e}/4`;
const WG = {
  drums: { kick: FOUR, clap: BACKBEAT, hat: OFF },
  // B up to D, then F sharp, then A: every bar the call starts a step higher
  callA: n(`${ride('b4', 'f#4', 'b4', 'd5')} ${ride('d5', 'b4', 'd5', 'f#5')} ${ride('f#5', 'd5', 'f#5', 'a5', 'a4')} d5!/3 a4 d5/4 f#5!/8`),
  callB: n(`${ride('d5', 'a4', 'd5', 'f#5')} ${ride('f#5', 'd5', 'f#5', 'a5')} ${ride('a5', 'f#5', 'a5', 'c#6', 'c#5')} f#5!/3 c#5 f#5/4 a#5!/8`),
  callC: n('g5!/3 e5 g5/4 b5!/8 | b5/12 ./2 f#5/2 | g5!/3 e5 g5/4 c6!/4 f#5/4 | d5!/3 f#5 b5/4 d6!/8'),
  // the strings: down the chord in one breath, then a dash back to the top
  fly: (chords) => bars((a, b, c, d) => `${a}! ${b} ${c} ${shift(a, -1)} ${shift(b, -1)} ${shift(c, -1)} . . . . . ${d} ${a}! _ _ .`, chords),
  chordsA: ['b3+d4+f#4', 'b3+d4+f#4', 'a3+d4+f#4', 'a3+d4+f#4'],
  chordsB: ['a3+d4+f#4', 'a3+d4+f#4', 'a3+c#4+f#4', 'a#3+c#4+f#4'],
  chordsC: ['b3+e4+g4', 'b3+e4', 'c4+e4', 'b3+d4+f#4'],
  gallop: (chords) => bars((c) => `${c}! . ${c} ${c} . . ${c} ${c} ${c}! . ${c} ${c} . . ${c} ${c}`, chords),
  bass: (roots) => bars((r) => `. . ${r}! ${r} . . ${r}! ${r} . . ${r}! ${r} . . ${r}! ${shift(r, 1)}`, roots),
};
const FLY_A = WG.fly([['f#6', 'd6', 'b5', 'e6'], ['f#6', 'd6', 'b5', 'e6'], ['a6', 'f#6', 'd6', 'g6'], ['a6', 'f#6', 'd6', 'g6']]);
const FLY_B = WG.fly([['a6', 'f#6', 'd6', 'g6'], ['a6', 'f#6', 'd6', 'g6'], ['f#6', 'c#6', 'a5', 'e6'], ['f#6', 'c#6', 'a#5', 'e6']]);
const waigner = () => buildSong({
  name: 'WAIGNER',
  bpm: 130,
  tracks: [
    ['KICK', 'kick', { amp: 1 }, { tune: 50, decay: 0.38, drive: 0.5, click: 0.65, sweep: 5.5, pdecay: 0.045 }],
    ['CLAP', 'clap', { amp: 0.5, revSend: 0.3 }, { tone: 1400, decay: 0.26, spread: 0.011, snap: 0.65 }],
    ['HAT', 'hat', { amp: 0.3, pan: 0.1 }, { decay: 0.13, tone: 9200, metal: 0.55 }],
    ['BASS', 'bass', { amp: 0.74 }, { wave: 0.5, sub: 0.75, cutoff: 560, res: 0.22, envAmt: 0.45, fdecay: 0.1, drive: 0.45, release: 0.04 }],
    ['LEAD', 'ssaw', { amp: 0.95, revSend: 0.32, dlySend: 0.22 }, { detune: 0.65, layer: 0, cutoff: 8500, res: 0.06, envAmt: 0, fdecay: 0.9, attack: 0.004, release: 0.18 }],
    ['CHORDS', 'ssaw', { amp: 0.5, revSend: 0.3, dlySend: 0.16 }, { detune: 0.6, layer: 0.42, cutoff: 6000, res: 0.08, envAmt: 0.08, fdecay: 0.5, attack: 0.003, release: 0.12 }],
    ['HORNS', 'brass', { amp: 0.32, pan: 0.1, revSend: 0.36 }, { attack: 0.012, release: 0.18, bright: 0.62, swell: 0, vib: 0 }],
    ['STRINGS', 'bow', { amp: 0.5, pan: -0.15, revSend: 0.4, dlySend: 0.15 }, { attack: 0.008, release: 0.14, ens: 0.6, bright: 0.6, vib: 0.2 }],
  ],
  master: { volume: 0.68, duck: 0.72, duckRelease: 0.18, revSize: 0.8, revDamp: 0.4, dlyFb: 0.4 },
  parts: {
    HORSES: { len: 64, text: score({ strings: FLY_A, horns: WG.gallop(['f#3+b3', 'f#3+b3', 'a3+d4', 'a3+d4']) }), locks: { horns: { amp: 0.26, release: 0.08 } } },
    INTRO: { len: 64, text: score({ kick: FOUR, hat: OFF, bass: WG.bass(['b1', 'b1', 'b1', 'b1']), horns: WG.gallop(['f#3+b3', 'f#3+b3', 'a3+d4', 'a3+d4']) }), locks: { horns: { amp: 0.22, release: 0.08 }, bass: { cutoff: 320 } } },
    CALL: { len: 64, text: score({ horns: octaves(WG.callA), strings: FLY_A, chords: held(WG.chordsA) }), locks: { chords: { layer: -0.4, cutoff: 1800, amp: 0.42, attack: 0.2, release: 0.8 } } },
    'CALL 2': { len: 64, text: score({ kick: FOUR, horns: octaves(WG.callB), strings: FLY_B, chords: held(WG.chordsB) }), locks: { chords: { layer: -0.4, cutoff: 2400, amp: 0.44, attack: 0.2, release: 0.8 } } },
    BUILD: {
      len: 32,
      text: score({ kick: RAMP_KICK, clap: RAMP_CLAP, bass: `${rep('. f#1 f#2 f#1', 4)} ${rep('.', 16)}`, horns: octaves(n('f#4!/2 f#4 b4!/5 f#4!/2 f#4 b4!/5 | f#4!/2 f#4 c#5!/5 f#4!/2 f#4 c#5!/2 ./3')), chords: rep('f#3+b3 .', 8) + ' ' + rep('f#3+a#3 .', 8) }),
      locks: { clap: { amp: 0.8 }, chords: { amp: 0.55 } },
      hits: { chords: opening(500, 7000, 16) },
    },
    DROP: { len: 64, text: score({ ...WG.drums, bass: WG.bass(['b1', 'b1', 'd2', 'd2']), lead: octaves(WG.callA), horns: shift(WG.callA, -1), chords: WG.gallop(WG.chordsA) }), locks: { horns: { amp: 0.2 }, chords: { amp: 0.72 } } },
    'DROP 2': { len: 64, text: score({ ...WG.drums, bass: WG.bass(['d2', 'd2', 'f#1', 'f#1']), lead: octaves(WG.callB), horns: shift(WG.callB, -1), chords: WG.gallop(WG.chordsB) }), locks: { horns: { amp: 0.2 }, chords: { amp: 0.72 } } },
    PEAK: { len: 64, text: score({ ...WG.drums, bass: WG.bass(['e1', 'g1', 'c2', 'b1']), lead: octaves(WG.callC), horns: shift(WG.callC, -1), chords: WG.gallop(WG.chordsC) }), locks: { horns: { amp: 0.2 }, chords: { amp: 0.72 } } },
    FLIGHT: { len: 64, text: score({ ...WG.drums, bass: WG.bass(['b1', 'b1', 'd2', 'd2']), strings: octaves(FLY_A), chords: WG.gallop(WG.chordsA) }), locks: { strings: { amp: 0.44 }, chords: { cutoff: 2600 } } },
    FILL: { text: score({ kick: 'x... x... x.x. ....', clap: RAMP_CLAP.slice(-19), hat: rep('x.x.', 4) }), locks: { clap: { amp: 0.72 } } },
    OUTRO: { len: 64, text: score({ kick: FOUR, hat: OFF, bass: WG.bass(['b1', 'b1', 'b1', 'b1']), strings: FLY_A }), locks: { strings: { amp: 0.26 }, bass: { cutoff: 320 } } },
  },
  fill: 'FILL',
  song: [['HORSES', 1], ['INTRO', 2], ['CALL', 1], ['CALL 2', 1], ['BUILD', 1], ['DROP', 1], ['DROP 2', 1], ['PEAK', 1], ['FLIGHT', 1], ['DROP', 1], ['DROP 2', 1],
    ['CALL', 1], ['CALL 2', 1], ['BUILD', 1], ['DROP', 1], ['DROP 2', 1], ['PEAK', 2], ['FLIGHT', 1], ['OUTRO', 1]],
});

// ---------------------------------------------------------------- TCHAIKOVSKY
// The swan theme as uplifting trance, 138 BPM, B minor. One bar of his takes two of ours, so the
// tune keeps its own pace while the bass and the arps run under it.

const TK = {
  drums: { kick: FOUR, clap: BACKBEAT, hat: 'ooXo ooXo ooXo ooXo' },
  swan: n('f#5!/16 b4!/4 c#5/4 d5/4 e5/4 | f#5!/12 d5/4 f#5!/12 d5/4'),
  swan2: n('f#5!/12 b4/4 d5/4 b4/4 g4/4 d5/4 | b4!/16 b4/4 e5/4 d5/4 c#5/4'),
  swanEnd: n('f#5!/12 b4/4 d5/4 b4/4 g4/4 d5/4 | b4!/32'),
  rise: n('c#5!/8 d5/8 e5!/8 f#5/4 g5/4 | a5!/12 g5/4 f#5!/8 g5/4 a5/4'),
  rise2: n('b5!/12 a5/4 g5!/8 a5/4 b5/4 | c#6!/12 b5/4 f#5!/4 d5/4 c#5/4 b4/4'),
  // the second time it climbs further, to C natural, and stays up there
  rise3: n('b5!/12 a5/4 g5!/8 a5/4 b5/4 | c6!/12 g5/4 e5/8 g5/4 c6/4'),
  chords: ['b3+d4+f#4', 'b3+d4+g4', 'a3+d4+f#4', 'b3+d4+f#4'], roots: ['b1', 'g1', 'd2', 'b1'],
  chords2: ['b3+d4+f#4', 'b3+d4+g4', 'b3+e4+g4', 'f#3+c#4+e4'], roots2: ['b1', 'g1', 'e1', 'f#1'],
  chordsEnd: ['b3+d4+f#4', 'b3+d4+g4', 'b3+d4+f#4', 'b3+d4+f#4'], rootsEnd: ['b1', 'g1', 'b1', 'b1'],
  riseChords: ['a3+e4+a4', 'a3+e4+g4', 'a3+c#4+e4', 'a3+c#4+e4'], riseRoots: ['a1', 'a1', 'f#1', 'f#1'],
  riseChords2: ['g3+b3+e4', 'g3+b3+e4', 'g3+b3+e4', 'f#3+b3+e4'], riseRoots2: ['e1', 'e1', 'c#2', 'f#1'],
  riseChords3: ['g3+b3+e4', 'g3+b3+e4', 'g3+c4+e4', 'g3+c4+e4'], riseRoots3: ['e1', 'e1', 'c2', 'c2'],
  bass: (roots) => bars((r) => rep(`. ${r}' ${r} ${r}'`, 4), roots),
  gate: (chords) => bars((c) => `. . ${c}! . . ${c} . . . . ${c}! . . ${c} ${c} .`, chords),
  arp: (chords) => chords.map((c) => { const [a, b, d] = c.split('+'); return rep(`${a}! ${b} ${d} ${shift(a, 1)}`, 2) + ' ' + rep(`${shift(b, 1)}! ${shift(a, 1)} ${d} ${b}`, 2); }).join(' '),
};
const TK_PAD = { layer: -0.4, cutoff: 2800, attack: 0.25, release: 1.2, amp: 0.46 };
const TK_HATS = { hat: { decay: [0.03, 0.03, 0.15, 0.03] } };
const swanDrop = (tune, chords, roots) => ({
  len: 64,
  text: score({ ...TK.drums, bass: TK.bass(roots), lead: octaves(tune), chords: TK.gate(chords), harp: TK.arp(chords) }),
  hits: TK_HATS,
});
const swanBreak = (tune, chords, extra = {}) => ({
  len: 64,
  text: score({ violins: tune, chords: held(chords), harp: TK.arp(chords), ...extra }),
  locks: { chords: TK_PAD },
});
const tchaikovsky = () => buildSong({
  name: 'TCHAIKOVSKY',
  bpm: 138,
  tracks: [
    ['KICK', 'kick', { amp: 1 }, { tune: 49, decay: 0.36, drive: 0.48, click: 0.62, sweep: 5.2, pdecay: 0.04 }],
    ['CLAP', 'clap', { amp: 0.48, revSend: 0.3 }, { tone: 1500, decay: 0.26, spread: 0.01, snap: 0.65 }],
    ['HAT', 'hat', { amp: 0.28, pan: 0.08 }, { decay: 0.15, tone: 9200, metal: 0.55 }],
    ['BASS', 'bass', { amp: 0.78 }, { wave: 0.3, sub: 0.7, cutoff: 520, res: 0.22, envAmt: 0.45, fdecay: 0.12, drive: 0.35, release: 0.05 }],
    ['LEAD', 'ssaw', { amp: 0.88, revSend: 0.36, dlySend: 0.3 }, { detune: 0.66, layer: 0, cutoff: 9500, res: 0.06, envAmt: 0, fdecay: 0.9, attack: 0.006, release: 0.28 }],
    ['CHORDS', 'ssaw', { amp: 0.76, revSend: 0.32, dlySend: 0.2 }, { detune: 0.6, layer: 0.42, cutoff: 6500, res: 0.08, envAmt: 0.08, fdecay: 0.9, attack: 0.004, release: 0.22 }],
    ['HARP', 'pizz', { amp: 0.17, pan: 0.2, revSend: 0.42, dlySend: 0.35 }, { decay: 1.1, bright: 0.5, body: 0.4 }],
    ['VIOLINS', 'bow', { amp: 0.66, pan: -0.1, revSend: 0.5, dlySend: 0.2 }, { attack: 0.06, release: 0.45, ens: 0.45, bright: 0.45, vib: 0.5 }],
  ],
  master: { volume: 0.7, duck: 0.78, duckRelease: 0.2, revSize: 0.86, revDamp: 0.4, dlyFb: 0.44 },
  parts: {
    LAKE: { len: 64, text: score({ harp: TK.arp(TK.chords), chords: held(TK.chords) }), locks: { chords: { ...TK_PAD, cutoff: 1400 } } },
    INTRO: { len: 64, text: score({ kick: FOUR, hat: TK.drums.hat, harp: TK.arp(TK.chords) }), hits: TK_HATS },
    GROOVE: { len: 64, text: score({ ...TK.drums, bass: TK.bass(TK.roots), harp: TK.arp(TK.chords), chords: TK.gate(TK.chords) }), hits: TK_HATS, locks: { chords: { cutoff: 1800 } } },
    SWAN: swanBreak(TK.swan, TK.chords),
    'SWAN 2': swanBreak(TK.swan2, TK.chords2),
    RISE: swanBreak(octaves(TK.rise), TK.riseChords, { kick: FOUR }),
    'RISE 2': swanBreak(octaves(TK.rise3), TK.riseChords3, { kick: FOUR }),
    BUILD: {
      len: 32,
      text: score({ kick: RAMP_KICK, clap: RAMP_CLAP, chords: rep('f#3+b3+c#4 .', 8) + ' ' + rep('f#3+a#3+c#4 .', 8), harp: rep('f#4 c#5', 16), violins: n('f#4+f#5/16 f#5+f#6/12 ./4') }),
      locks: { clap: { amp: 0.8 }, violins: { amp: 0.3 } },
      hits: { chords: opening(600, 8000, 16) },
    },
    DROP: swanDrop(TK.swan, TK.chords, TK.roots),
    'DROP 2': swanDrop(TK.swan2, TK.chords2, TK.roots2),
    'DROP END': swanDrop(TK.swanEnd, TK.chordsEnd, TK.rootsEnd),
    FLIGHT: swanDrop(TK.rise, TK.riseChords, TK.riseRoots),
    'FLIGHT 2': swanDrop(TK.rise2, TK.riseChords2, TK.riseRoots2),
    'FLIGHT 3': swanDrop(TK.rise3, TK.riseChords3, TK.riseRoots3),
    FILL: { text: score({ kick: 'x... x... x.x. ....', clap: RAMP_CLAP.slice(-19) }), locks: { clap: { amp: 0.72 } } },
    OUTRO: { len: 64, text: score({ kick: FOUR, hat: TK.drums.hat, bass: TK.bass(TK.roots), harp: TK.arp(TK.chords) }), hits: TK_HATS, locks: { bass: { cutoff: 300 } } },
  },
  fill: 'FILL',
  song: [['LAKE', 1], ['INTRO', 1], ['GROOVE', 2], ['SWAN', 1], ['SWAN 2', 1], ['RISE', 1], ['RISE 2', 1], ['BUILD', 1], ['DROP', 1], ['DROP 2', 1], ['DROP', 1], ['DROP END', 1],
    ['FLIGHT', 1], ['FLIGHT 2', 1], ['FLIGHT', 1], ['FLIGHT 3', 1], ['BUILD', 1], ['DROP', 1], ['DROP 2', 1], ['DROP', 1], ['DROP END', 1], ['OUTRO', 1]],
});

export const REMAKE_SONGS_2 = [
  { id: 'vaivaildi', name: 'VAIVAILDI', style: 'SUMMER STORM · HARD TECHNO · 140', build: vaivaildi },
  { id: 'baich', name: 'BAICH', style: 'TOCCATA IN D MINOR · HOOVER RAVE · 144', build: baich },
  { id: 'mozairt', name: 'MOZAIRT', style: 'LACRIMOSA · SLOW EBM · 100', build: mozairt },
  { id: 'waigner', name: 'WAIGNER', style: 'THE VALKYRIES · FESTIVAL · 130', build: waigner },
  { id: 'tchaikovsky', name: 'TCHAIKOVSKY', style: 'SWAN LAKE · TRANCE · 138', build: tchaikovsky },
];
