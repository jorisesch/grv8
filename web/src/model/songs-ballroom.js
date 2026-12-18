// Early 90s New York ballroom house with The Great Dame in mind: a deep organ
// bass, syncopated piano chords, string swells, orchestra hits for the hook,
// shouted call-outs and a clap that snaps. Built to walk a runway to. All
// original (no melody, riff, title or sample taken from a real song): the
// samples are the synthesized ones in synthdefs/samples.scd.

import { bars, buildSong, hold } from './song-build.js';
import { smp } from './machines.js';

const rep = (s, n) => Array(n).fill(s).join('   ');
const FOUR = 'x... x... x... x...';
const OFF = '..x. ..x. ..x. ..x.';
const BACKBEAT = '.... x... .... x...';

/** A sampler track: [name, 'smp', mix, params]. Cut chops each hit to its step. */
const sampler = (name, sample, mix, params = {}) => [name, 'smp', mix, { smp: smp(sample), start: 0, tune: 0, len: 4, cut: 0, back: 0, ...params }];

// ---------------------------------------------------------------- RUNWAY
// 118 BPM, G minor (Gm7 - Ebmaj7 - Cm7 - D7). Piano stabs on the house
// off-pattern, an octave organ bass, strings that swell in the break, and an
// orchestra hit riff that answers the call-outs in the drop.

const GM = 'g3+a#3+d4+f4';
const EB = 'd#3+g3+a#3+d4';
const CM = 'c3+d#3+g3+a#3';
const D7 = 'd3+f#3+a3+c4';

/** The house piano: hits on 1, the and of 2, 3 and the e of 4. */
const stabs = (c) => `${c} . . ${c}   . . ${c} .   . . ${c} .   . ${c} . .`;
/** Octave organ bass that pushes into the next bar. */
const organ = (r, o, n) => `${r} . ${o} .   . ${r} . ${o}   ${r} . . ${r}   . ${o} ${n} .`;

const WAY = {
  drums: `\nkick:  ${FOUR}\nclap:  ${BACKBEAT}\nhat:   ${OFF}`,
  bass: 'bass:  ' + bars(organ, [['g1', 'g2', 'f2'], ['d#1', 'd#2', 'd2'], ['c1', 'c2', 'd2'], ['d1', 'd2', 'f#1']]),
  piano: 'piano: ' + bars(stabs, [GM, EB, CM, D7]),
  strings: 'strings: ' + bars(hold, [GM, EB, CM, D7]),
  // The hook: two bars of orchestra hits, answered by two bars of call-outs.
  orch: 'orch:  g4 . . g4   . . a#4 .   . d5 . .   c5 . a#4 .   g4 . . .   . . . .   . . . .   . . . .   g4 . . g4   . . a#4 .   . d5 . .   f5 . d5 .   c5 . . .   . . a4 . . . . . . . . .',
  shout: 'shout: ' + rep('.... .... .... ....', 1) + '   .... x... ..x. x...   ' + rep('.... .... .... ....', 1) + '   .... x... .... x.x.',
};

const runway = () => buildSong({
  name: 'RUNWAY',
  bpm: 118,
  tracks: [
    ['KICK', 'kick', { amp: 0.95 }, { tune: 50, sweep: 5, pdecay: 0.045, decay: 0.42, click: 0.55, drive: 0.35 }],
    ['CLAP', 'clap', { amp: 0.5, revSend: 0.3 }, { tone: 1700, decay: 0.16, spread: 0.006, snap: 0.9 }],
    ['HAT', 'hat', { amp: 0.26, pan: 0.15 }, { decay: 0.16, tone: 9500, metal: 0.55 }],
    sampler('SHOUT', 'hey', { amp: 0.6, pan: -0.1, revSend: 0.3, dlySend: 0.35 }, { cut: 1 }),
    sampler('ORCH', 'orch', { amp: 0.55, revSend: 0.35, dlySend: 0.15 }, { len: 0.5 }),
    ['BASS', 'fm', { amp: 0.64 }, { ratio: 1, index: 1.8, idecay: 0.1, feedback: 0.1, sub: 0.75, drive: 0.25, release: 0.07 }],
    ['PIANO', 'pluck', { amp: 0.32, pan: 0.1, revSend: 0.3, dlySend: 0.2 }, { index: 1.4, ratio: 1, decay: 0.35, cutoff: 4500 }],
    ['STRINGS', 'pad', { amp: 0.24, pan: -0.15, revSend: 0.6 }, { attack: 0.5, release: 1.6, detune: 0.45, cutoff: 2600, res: 0.1, motion: 0.4 }],
  ],
  master: { volume: 0.75, duck: 0.55, duckRelease: 0.18, revSize: 0.75, dlyFb: 0.4 },
  parts: {
    INTRO: {
      len: 32,
      text: `\nkick:  ${FOUR}\nhat:   ${OFF}\nclap:  .... .... .... ....   .... x... .... x...\nshout: .... .... .... ....   .... .... .... x...`,
      hits: { shout: { smp: [smp('ha')] } },
    },
    GROOVE: {
      len: 64,
      text: `${WAY.drums}\n${WAY.bass}\n${WAY.piano}\n${WAY.shout}`,
      hits: { shout: { smp: [smp('hey'), smp('ha'), smp('hey'), smp('hey'), smp('huh'), smp('ha')] } },
    },
    BREAK: {
      len: 64,
      text: `\nhat:   ${OFF}\n${WAY.piano}\n${WAY.strings}\nshout: ${rep('.... .... .... ....', 3)}   .... .... .... x...`,
      locks: { piano: { decay: 0.8, cutoff: 2200 } },
      hits: { shout: { smp: [smp('ha')] } },
    },
    BUILD: {
      text: `
kick:  x... x... x... xxxx
clap:  .... x... x.x. xxXX
orch:  g4 . . g4   . . g4 .   g4 . g4 .   g4 g4 a#4 d5
strings: ${hold(D7)}
shout: .... .... .... ..x.`,
      hits: { orch: { tune: [0, 0, 0, 0, 0, 1, 2, 3] }, shout: { smp: [smp('hey')] } },
    },
    DROP: {
      len: 64,
      text: `${WAY.drums}\n${WAY.bass}\n${WAY.piano}\n${WAY.orch}\n${WAY.shout}\n${WAY.strings}`,
      locks: { strings: { amp: 0.16 } },
      hits: { shout: { smp: [smp('hey'), smp('ha'), smp('hey'), smp('hey'), smp('huh'), smp('ha')] } },
    },
    FILL: {
      text: `\nkick:  x... x... x... ....\nclap:  .... x... ..x. x.xx\norch:  . . . .   . . . .   . . . .   g4 . . .\nshout: .... .... x... ....`,
      hits: { shout: { smp: [smp('ha')] } },
    },
    OUTRO: {
      len: 64,
      text: `\nkick:  ${FOUR}\nhat:   ${OFF}\n${WAY.bass}\nshout: .... .... .... ....   .... .... .... x...`,
      locks: { bass: { index: 0.8 } },
      hits: { shout: { smp: [smp('ha')] } },
    },
  },
  fill: 'FILL',
  song: [['INTRO', 1], ['GROOVE', 2], ['BREAK', 1], ['BUILD', 1], ['DROP', 2], ['GROOVE', 1], ['BUILD', 1], ['DROP', 2], ['OUTRO', 1]],
});

export const BALLROOM_SONGS = [
  { id: 'runway', name: 'RUNWAY', style: 'BALLROOM HOUSE · 118', build: runway },
];
