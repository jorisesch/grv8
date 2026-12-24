// Trance built on the SSAW machine: one saw sound in three jobs (lead, chords, arpeggio).

import { bars, buildSong, hold } from './song-build.js';

const FOUR = 'x... x... x... x...';
const BACKBEAT = '.... x... .... x...';
const SWEEP32 = 'x___ ____ ____ ____   ____ ____ ____ ____';
/** The two-bar clap roll that ends a build: quarters, eighths, sixteenths. */
const ROLL32 = 'x... x... x... x...   x.x. x.x. xxxx xxXX';

// ---------------------------------------------------------------- ROOFTOPS
// Uplifting trance, 138 BPM, F minor (Fm - Db - Ab - Eb). A lead that falls and climbs back,
// chords in threes against the kick, a sixteenth-note arpeggio whose filter opens through the
// whole breakdown, and a bass on every sixteenth the kick leaves free.

const CHORDS = [['c4', 'f4', 'g#4', 'c5'], ['c#4', 'f4', 'g#4', 'c#5'], ['c4', 'd#4', 'g#4', 'c5'], ['a#3', 'd#4', 'g4', 'a#4']];
const TOPS = ['c5', 'c#5', 'c5', 'a#4']; // the arpeggio's fifth note: the chord's lowest, an octave up
const ARP = [0, 2, 1, 3, 2, 4, 3, 1];
const stacks = CHORDS.map((c) => c.join('+'));
const octaves = (line) => line.replace(/([a-g]#?)(\d)/g, (note, name, oct) => `${note}+${name}${oct - 1}`);

const ROOF = {
  drums: `\nkick:   ${FOUR}\nclap:   ${BACKBEAT}\nhat:    ooXo ooXo ooXo ooXo`,
  bass: 'bass:   ' + bars((n) => Array(4).fill(`. ${n}' ${n} ${n}'`).join('  '), ['f2', 'c#2', 'g#1', 'd#2']),
  chords: 'chords: ' + bars((c) => `${c} _ . ${c}  _ . ${c} _  . ${c} _ .  ${c} _ ${c} _`, stacks),
  pad: 'chords: ' + bars(hold, ['f3+c4+f4+g#4', 'c#3+c#4+f4+g#4', 'g#3+c4+d#4+g#4', 'd#3+a#3+d#4+g4']),
  arp: 'arp:    ' + CHORDS.map((c, i) => [...ARP, ...ARP].map((n) => [...c, TOPS[i]][n]).join(' ')).join('   '),
  tune: 'g#5 _ _ g5 _ _ f5 _ _ _ f5 _ _ c5 _ _   g#5 _ _ g5 _ _ f5 _ _ _ f5 _ g#5 _ a#5 _   '
    + 'c6 _ _ _ _ _ a#5 _ g#5 _ _ g5 _ _ d#5 _   g5 _ _ g#5 _ _ a#5 _ _ _ _ g5 _ d#5 _ _',
  answer: 'g#5 _ _ g5 _ _ f5 _ _ _ f5 _ _ c5 _ _   g#5 _ _ a#5 _ _ c6 _ _ _ c6 _ a#5 _ g#5 _   '
    + 'd#6 _ _ _ _ _ c6 _ a#5 _ _ g#5 _ _ c6 _   a#5 _ _ g5 _ _ d#5 _ _ _ _ g5 _ a#5 _ _',
};
/** The arpeggio's filter climbing hit by hit through a part. */
const opening = (from, to, n) => ({ cutoff: Array.from({ length: n }, (_, i) => Math.round(from * (to / from) ** (i / (n - 1)))) });
// The chords track turns into a slow pad while the drums are out.
const PAD = { layer: -0.4, cutoff: 3600, attack: 0.5, release: 2.2, amp: 0.4 };
const HATS = { hat: { decay: [0.03, 0.03, 0.15, 0.03] } };

const rooftops = () => buildSong({
  name: 'ROOFTOPS',
  bpm: 138,
  tracks: [
    ['KICK', 'kick', { amp: 1 }, { tune: 50, decay: 0.36, drive: 0.5, click: 0.65, sweep: 5.5, pdecay: 0.04 }],
    ['CLAP', 'clap', { amp: 0.5, revSend: 0.32 }, { tone: 1500, decay: 0.26, spread: 0.01, snap: 0.65 }],
    ['HAT', 'hat', { amp: 0.3, pan: 0.08 }, { decay: 0.15, tone: 9200, metal: 0.55 }],
    ['BASS', 'bass', { amp: 0.62 }, { wave: 0.25, sub: 0.7, cutoff: 480, res: 0.25, envAmt: 0.45, fdecay: 0.12, drive: 0.35, release: 0.05 }],
    ['LEAD', 'ssaw', { amp: 0.62, revSend: 0.4, dlySend: 0.34 }, { detune: 0.72, layer: 0, cutoff: 11000, res: 0.1, envAmt: 0, fdecay: 0.9, attack: 0.012, release: 0.4 }],
    ['CHORDS', 'ssaw', { amp: 0.6, revSend: 0.34, dlySend: 0.26 }, { detune: 0.6, layer: 0.42, cutoff: 7500, res: 0.1, envAmt: 0.08, fdecay: 0.9, attack: 0.004, release: 0.3 }],
    ['ARP', 'ssaw', { amp: 0.3, revSend: 0.36, dlySend: 0.38 }, { detune: 0.55, layer: 0.5, cutoff: 540, res: 0.2, envAmt: 0.52, fdecay: 0.28, attack: 0.001, release: 0.3 }],
    ['SWEEP', 'sweep', { amp: 0.24, revSend: 0.5 }, { lo: 250, hi: 12000, res: 0.35, dir: 1 }],
  ],
  master: { volume: 0.72, duck: 0.78, duckRelease: 0.2, revSize: 0.82, revDamp: 0.4, dlyFb: 0.45 },
  parts: {
    INTRO: { len: 64, text: `\nkick:   ${FOUR}\nhat:    ooXo ooXo ooXo ooXo\n${ROOF.arp}`, locks: { arp: { cutoff: 280 } }, hits: HATS },
    GROOVE: { len: 64, text: `${ROOF.drums}\n${ROOF.bass}\n${ROOF.arp}`, hits: HATS },
    BREAK: { len: 64, text: `\n${ROOF.pad}\n${ROOF.arp}`, locks: { chords: PAD }, hits: { arp: opening(240, 520, 64) } },
    HOOK: { len: 64, text: `\nlead:   ${ROOF.tune}\n${ROOF.pad}\n${ROOF.arp}`, locks: { chords: PAD, lead: { cutoff: 5000 } }, hits: { arp: opening(520, 1300, 64) } },
    BUILD: {
      len: 32,
      text: `\nkick:   x... x... x... x...   x... x... x.x. ....\nclap:   ${ROLL32}\nchords: ${bars((c) => `${c} . ${c} .  ${c} . ${c} .  ${c} . ${c} .  ${c} . ${c} .`, [stacks[2], stacks[3]])}\narp:    ${ROOF.arp.replace('arp:', '').trim().split('   ').slice(2).join('   ')}\nsweep:  ${SWEEP32}`,
      hits: { chords: opening(700, 7500, 16), arp: opening(900, 2200, 32) },
    },
    DROP: { len: 64, text: `${ROOF.drums}\n${ROOF.bass}\nlead:   ${octaves(ROOF.tune)}\n${ROOF.chords}\n${ROOF.arp}`, hits: HATS },
    ANSWER: { len: 64, text: `${ROOF.drums}\n${ROOF.bass}\nlead:   ${octaves(ROOF.answer)}\n${ROOF.chords}\n${ROOF.arp}`, hits: HATS },
    FILL: { text: '\nkick:   x... x... x.x. ....\nclap:   .... x... x.xx xxXX' },
    OUTRO: { len: 64, text: `\nkick:   ${FOUR}\nhat:    ooXo ooXo ooXo ooXo\n${ROOF.bass}\n${ROOF.arp}`, locks: { bass: { cutoff: 300 } }, hits: { ...HATS, arp: opening(540, 200, 64) } },
  },
  fill: 'FILL',
  song: [['INTRO', 1], ['GROOVE', 2], ['BREAK', 1], ['HOOK', 1], ['BUILD', 1], ['DROP', 1], ['ANSWER', 1], ['DROP', 1], ['ANSWER', 1],
    ['GROOVE', 1], ['HOOK', 1], ['BUILD', 1], ['DROP', 1], ['ANSWER', 1], ['DROP', 1], ['ANSWER', 1], ['OUTRO', 1]],
});

export const SUPERSAW_SONGS = [
  { id: 'rooftops', name: 'ROOFTOPS', style: 'SUPERSAW TRANCE · 138', build: rooftops },
];
