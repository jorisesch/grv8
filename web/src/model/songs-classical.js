// Five classical pieces played straight, on the orchestra machines (gb_bow ... gb_timp). The
// music is long out of copyright (Pachelbel, Bach, Beethoven, Grieg); the arrangements for eight
// tracks are ours, written from the scores and not from anyone's edition or recording. The same
// tunes come back as club tracks in songs-remakes.js, which takes its notes from here.
//
// None of these has a kick, so the set does not beat-match them: a piece plays to its end and
// the next one starts (see planMix in dj.js).

import { buildSong } from './song-build.js';

/**
 * Notes with lengths, as steps: n('f#5/4 e5/2 .') is "f#5 _ _ _ e5 _ .". A rest is . and takes a
 * length too, | is only there to read by, and an accent goes after the note as always (g4!/2).
 */
export const n = (text) => text.split(/[\s|]+/).filter(Boolean).map((tok) => {
  const [note, len = '1'] = tok.split('/');
  return [note, ...Array(Number(len) - 1).fill(note === '.' ? '.' : '_')].join(' ');
}).join(' ');
const rep = (s, k) => Array(k).fill(s).join(' ');
/** The same line in octaves: every note with the one `down` octaves below it. */
export const octaves = (line, down = 1) => line.replace(/([a-g]#?)(\d)/g, (note, name, oct) => `${note}+${name}${oct - down}`);
/** The line moved by whole octaves. */
export const shift = (line, by) => line.replace(/([a-g]#?)(\d)/g, (_, name, oct) => name + (Number(oct) + by));
/** Tracks as text: { violins: '...' } to "violins: ...", leaving out the empty ones. */
export const score = (lines) => '\n' + Object.entries(lines).filter(([, l]) => l).map(([t, l]) => `${t}: ${l}`).join('\n');

// ---------------------------------------------------------------- CANON IN D
// Pachelbel. A real canon: the second and third violin play what the first one played, two and
// four bars later, over eight bass notes that never change. A step is a thirty-second note, so
// one time round the bass is one part of 64.

const GROUND = 'd3/8 a2/8 b2/8 f#2/8 g2/8 d2/8 g2/8 a2/8';
/** What the violins play, one entry for each time round the bass. */
export const CANON_TUNE = [
  'f#5/8 e5/8 d5/8 c#5/8 | b4/8 a4/8 b4/8 c#5/8',
  'd5/8 c#5/8 b4/8 a4/8 | g4/8 f#4/8 g4/8 e4/8',
  'd4/4 f#4/4 a4/4 g4/4 f#4/4 d4/4 f#4/4 e4/4 | d4/4 b3/4 d4/4 a4/4 g4/4 b4/4 a4/4 g4/4',
  'f#4/4 d4/4 e4/4 c#5/4 d5/4 f#5/4 a5/4 a4/4 | b4/4 g4/4 a4/4 f#4/4 d4/4 d5/4 d5/6 c#5/2',
  'd5/2 c#5/2 d5/2 d4/2 c#4/2 a4/2 e4/2 f#4/2 d4/2 d5/2 c#5/2 b4/2 c#5/2 f#5/2 a5/2 b5/2 | g5/2 f#5/2 e5/2 g5/2 f#5/2 e5/2 d5/2 c#5/2 b4/2 a4/2 g4/2 f#4/2 e4/2 g4/2 f#4/2 e4/2',
  'd4/2 e4/2 f#4/2 g4/2 a4/2 e4/2 a4/2 g4/2 f#4/2 b4/2 a4/2 g4/2 a4/2 g4/2 f#4/2 e4/2 | d4/2 b3/2 b4/2 c#5/2 d5/2 c#5/2 b4/2 a4/2 g4/2 f#4/2 e4/2 b4/2 a4/2 b4/2 a4/2 g4/2',
  'f#4/4 f#5/4 e5/8 ./4 d5/4 f#5/8 | b5/8 a5/8 b5/8 c#6/8',
  'd6/4 d5/4 c#5/8 ./4 b4/4 d5/8 | d5/12 d5/4 d5/4 g5/4 e5/4 a5/4',
  'a5/2 f#5 g5 a5/2 f#5 g5 a5 a4 b4 c#5 d5 e5 f#5 g5 f#5/2 d5 e5 f#5/2 f#4 g4 a4 b4 a4 g4 a4 f#4 g4 a4 | g4/2 b4 a4 g4/2 f#4 e4 f#4 e4 d4 e4 f#4 g4 a4 b4 g4/2 b4 a4 b4/2 c#5 d5 a4 b4 c#5 d5 e5 f#5 g5 a5',
  'f#5/2 d5 e5 f#5/2 e5 d5 e5 c#5 d5 e5 f#5 e5 d5 c#5 d5/2 b4 c#5 d5/2 d4 e4 f#4 g4 f#4 e4 f#4 d5 c#5 d5 | b4/2 d5 c#5 b4/2 a4 g4 a4 g4 f#4 g4 a4 b4 c#5 d5 b4/2 d5 c#5 d5/2 c#5 b4 c#5 d5 e5 d5 c#5 d5 b4 c#5',
  // the long notes and the first subject again, to come down on
  'f#5/8 e5/8 ./4 d5/4 f#5/8 | b5/8 a5/8 b5/8 c#6/8',
  'd6/8 c#6/8 b5/8 a5/8 | g5/8 f#5/8 g5/8 e5/8',
  'f#5/8 e5/8 d5/8 c#5/8 | b4/8 a4/8 b4/8 c#5/8',
].map(n);
const FAST = new Set([4, 5, 8, 9]); // the ones in sixteenths and faster want a short bow
const CANON_CHORDS = [['a3', 'd4', 'f#4'], ['a3', 'c#4', 'e4'], ['f#3', 'b3', 'd4'], ['f#3', 'a3', 'c#4'], ['g3', 'b3', 'd4'], ['f#3', 'a3', 'd4'], ['g3', 'b3', 'd4'], ['a3', 'c#4', 'e4']];
const CONTINUO = CANON_CHORDS.map((c) => n(`${c.join('+')}/4 ${c[1]}/2 ${c[2]}/2`)).join(' ');
const INNER = CANON_CHORDS.map((c) => n(`${c[0]}+${c[1]}/8`)).join(' ');
const LUTE = CANON_CHORDS.map(([a, b, c]) => n(`${a}/2 ${c}/2 ${b}/2 ${c}/2`)).join(' ');

const CANON_NAMES = ['FIRST', 'SECOND', 'THIRD', 'EIGHTHS', 'RUN', 'RUN 2', 'HIGH', 'HIGH 2', 'FAST', 'FAST 2', 'LONG', 'DOWN', 'LAST'];

const canon = () => {
  const parts = {
    GROUND: { len: 64, text: score({ cello: n(GROUND), bass: shift(n(GROUND), -1).replaceAll('d1', 'd2'), harpsi: CONTINUO }) },
  };
  CANON_TUNE.forEach((line, i) => {
    const bow = (k) => (FAST.has(k) ? { attack: 0.025, release: 0.16 } : null);
    const locks = {};
    [0, 1, 2].forEach((v) => { if (bow(i - v)) locks[`violin${v + 1}`] = bow(i - v); });
    parts[CANON_NAMES[i]] = {
      len: 64,
      text: score({
        violin1: line, violin2: CANON_TUNE[i - 1], violin3: CANON_TUNE[i - 2],
        violas: i >= 3 ? INNER : '', cello: n(GROUND), bass: shift(n(GROUND), -1).replaceAll('d1', 'd2'), harpsi: CONTINUO, lute: i >= 5 && i < 11 ? LUTE : '',
      }),
      locks,
    };
  });
  parts.END = {
    len: 32,
    text: score({ violin1: n('d5/28 ./4'), violin2: n('a4/28 ./4'), violin3: n('f#4/28 ./4'), violas: n('d4+a3/28 ./4'), cello: n('d3/28 ./4'), bass: n('d2/28 ./4'), harpsi: n('d3 a3 d4 f#4 a4 d5/23 ./4'), lute: n('d3+a3+d4/28 ./4') }),
  };
  return buildSong({
    name: 'CANON IN D',
    bpm: 118,
    tracks: [
      ['VIOLIN 1', 'bow', { amp: 0.34, pan: -0.5, revSend: 0.32 }, { attack: 0.09, release: 0.35, ens: 0.35, bright: 0.62, vib: 0.5 }],
      ['VIOLIN 2', 'bow', { amp: 0.34, pan: 0.05, revSend: 0.32 }, { attack: 0.09, release: 0.35, ens: 0.35, bright: 0.58, vib: 0.5 }],
      ['VIOLIN 3', 'bow', { amp: 0.34, pan: 0.5, revSend: 0.32 }, { attack: 0.09, release: 0.35, ens: 0.35, bright: 0.6, vib: 0.5 }],
      ['VIOLAS', 'bow', { amp: 0.2, pan: 0.2, revSend: 0.35 }, { attack: 0.14, release: 0.5, ens: 0.5, bright: 0.35, vib: 0.3 }],
      ['CELLO', 'bow', { amp: 0.4, pan: 0.25, revSend: 0.25 }, { attack: 0.07, release: 0.3, ens: 0.25, bright: 0.45, vib: 0.35 }],
      ['BASS', 'pizz', { amp: 0.2, revSend: 0.2 }, { decay: 0.9, bright: 0.25, body: 0.8 }],
      ['HARPSI', 'harpsi', { amp: 0.2, pan: -0.2, revSend: 0.25 }, { bright: 0.6, four: 0.45, decay: 2.2, release: 0.1 }],
      ['LUTE', 'pizz', { amp: 0.14, pan: -0.35, revSend: 0.3 }, { decay: 1.1, bright: 0.6, body: 0.4 }],
    ],
    master: { volume: 0.8, duck: 0, revSize: 0.78, revDamp: 0.45 },
    parts,
    song: [['GROUND', 1], ...CANON_NAMES.map((x) => [x, 1]), ['END', 1]],
  });
};

// ---------------------------------------------------------------- FIFTH SYMPHONY
// Beethoven, first movement: the opening, the storm, the horn call, the second theme and the
// close, as far as the repeat sign, then the motto once more and out. A step is an eighth note
// and a bar is four steps, so a part of 64 is sixteen of his bars.

const FIFTH = {
  OPENING: {
    all: '. g4! g4! g4! | d#4!/12 | . f4! f4! f4! | d4!/12',
  },
  STORM: {
    violins1: './8 | . d#5 d#5 d#5 | c5/8 | ./8 | . f5 f5 f5 | d5/4 | d5 g5 g5 f5 | d#5/4 | d5 g5 g5 f5 | d#5/4 | d5 g5! g5! f5! | d#5!/2 ./2 | c5!/2 ./2 | g5!/4',
    violins2: '. g4 g4 g4 | d#4/12 | c4 g4 g4 g4 | d4/20 | . b4 b4 b4 | c5/4 | . b4 b4 b4 | c5/4 | . b4! b4! b4! | c5!/2 ./2 | f#4!/2 ./2 | d5!/4',
    violas: './4 | . g#4 g#4 g#4 | g4/12 | . g#4 g#4 g#4 | g4/12 | . d#4 d#4 f4 | g4/4 | . d#4 d#4 f4 | g4 d4+f4! d4+f4! d4+f4! | d#4+g4!/2 ./2 | d#4+g#3!/2 ./2 | d4+b3!/4',
    cellos: './12 | c3/8 | ./8 | b2/12 | c3/4 | b2/4 | c3/4 | g2 g2! g2! g2! | c3!/2 ./2 | g#2!/2 ./2 | g2!/4',
  },
  HALT: { all: '. g#4! g#4! g#4! | f4!/12' },
  RISE: {
    violins1: '. g#4 g#4 g#4 | f4/12 | d#4 g#4 g#4 g#4 | f4/12 | d#4 g4 c5 c5 | c5/4 | b4 b4 d5 d5 | d5/4 | c5 c5 c5 d#5 | d#5 d5 d5 f5 | f5 e5 e5 g5 | g5 f5 f5 g#5',
    violins2: './4 | . d4 d4 d4 | b3/8 | ./4 | . d4 d4 d4 | b3/8 | . d#4 d#4 d#4 | d#4/4 | f4 f4 g#4 g#4 | g#4/4 | d#4 d#4 d#4 g4 | g4 f4 f4 g#4 | g#4 g4 g4 a#4 | a#4 g#4 g#4 c5',
    violas: './32 | . c4 c4 c4 | c4/4 | . d4 d4 d4 | d4/4 | . . c4+g3 . | . . b3+g3 . | . . a#3+g3 . | . . g#3+f3 .',
    cellos: './36 | . c3 c3 c3 | c3/4 | . c3 c3 c3 | c3/2 . c3 | c3/2 . c3 | c3/2 . c3',
  },
  PEAK: {
    violins1: 'g#5 g5 g5 a#5 | a#5 g#5 g#5 c6 | c6 b5 b5 d6 | c6 d#6! d#6! d#6! | c6 g5 g5 g5 | d#5 c5 c5 c5 | g4 d#4 d#4 d#4 | d4 f6! d6! d6! | b5 g5 f5 f5 | d5 b4 g4 f4 | d4 b3 c4 c4 | c4 d#6! d#6! d#6! | c6 a5 a5 a5 | f#5 d#5 d#5 d#5 | c5 a4! a4! a4! | a4+c5+f#4+d#4!/2 ./2',
    violins2: 'c5 c5 c5 e5 | f5 f5 f5 g#5 | g#5 g5 g5 b5 | g5 c6! c6! c6! | g5 d#5 d#5 d#5 | c5 g4 g4 g4 | d#4 c4 c4 c4 | b3 d6! b5! b5! | g5 d5 b4 b4 | g4 f4 d4 b3 | g3/4 | f#4 c6! c6! c6! | a5 f#5 f#5 f#5 | d#5 c5 c5 c5 | a4 f#4! f#4! f#4! | c5+a4!/2 ./2',
    violas: '. . e4+a#3 . | . . f4+c4 . | . . f4+d4 . | d#4+g4!/2 ./2 | c4+d#4!/2 ./2 | ./8 | f4+g4!/2 ./2 | d4+f4!/2 ./2 | ./8 | f#4+a4!/2 ./2 | d#4+f#4!/2 ./2 | ./4 | . d#4! d#4! d#4! | d#4+f#4!/2 ./2',
    cellos: 'c3/2 . c3 | c3/2 . c3 | g2/2 . g2 | c3!/2 ./2 | c3/2 ./2 | ./8 | b2!/2 ./2 | g2/2 ./2 | ./4 | . . d#3 d3 | c3!/2 ./2 | a2/2 ./2 | ./4 | . a2! a2! a2! | a2!/2 ./2',
  },
  CALL: {
    violins1: './4 | a#4+d5+f4!/2 ./2 | ./24', violins2: './4 | f4+a#3!/2 ./2 | ./24', violas: './4 | d4+f3!/2 ./2 | ./24', cellos: './4 | a#2!/2 ./2 | ./24',
    horns: './8 | . a#3+a#4! a#3+a#4! a#3+a#4! | d#3+d#4!/4 | f3+f4!/4 | a#2+a#3!/12',
  },
  THEME: {
    violins1: 'a#4/2 d#5/2 | d5/2 d#5/2 | f5/2 c5/2 | c5/2 a#4/2 | ./32 | a#5/2 d#6/2 | d6/2 d#6/2 | f6/2 c6/2 | c6/2 a#5/2',
    violins2: './32 | ./32',
    clarinet: './16 | a#4/2 d#5/2 | d5/2 d#5/2 | f5/2 c5/2 | c5/2 a#4/2 | a#4/2 d#5/2 | d5/2 d#5/2 | f5/2 c5/2 | c5/2 a#4/2 | ./16',
    violas: 'a#3+g3/4 | a#3+g#3/4 | d4+a#3/4 | d#4+g3/4 | a#3+g3/4 | a#3+g#3/4 | d4+a#3/4 | d#4+g3/4 | d#4+a#3/4 | f4+g#3/4 | d4+a#3/4 | d#4+g3/4 | ./16',
    cellos: './8 | . a#2 a#2 a#2 | d#3/2 ./2 | ./8 | . a#2 a#2 a#2 | d#3/2 ./2 | ./8 | . a#2 a#2 a#2 | d#3/2 ./2 | ./16',
  },
  CLIMB: {
    violins1: 'a#4/2 c5/2 | c#5/2 c5/2 | a#4/2 c5/2 | a#4/2 g#4/2 | c#5/2 d#5/2 | f5/2 d#5/2 | c#5/2 d#5/2 | c#5/2 c5/2 | d#5/2 f5/2 | f#5/2 f5/2 | d#5/2 f5/2 | f#5/2 f5/2 | d#5/2 f5/2 | f#5/2 f5/2 | f#5/2 g5/2 | g#5/2 a5/2',
    violins2: './32 | c5/4 | c5/4 | a#4/4 | a#4/4 | a4/4 | a4/4 | a4/4 | c5/2 d#5/2',
    violas: 'e4+g3/4 | e4+a#3/4 | f4+g#3/4 | f4+g#3/4 | g4+a#3/4 | g4+c#4/4 | g#4+c4/4 | g#4+c4/4 | d#4+g#3/4 | d#4+c4/4 | d#4+a#3/4 | d#4+a#3/4 | d#4+a3/4 | d#4+a3/4 | d#4+a3/4 | d#4+f#4/4',
    cellos: './8 | . c3 c3 c3 | f2/2 ./2 | ./8 | . d#3 d#3 d#3 | g#2/2 ./2 | g#2/8 | g2/8 | f#2/8 | f2/4 | f2/2 f2/2',
  },
  CLOSE: {
    violins1: 'a#5!/4 | a#5 c6 a#5 g#5 | g#5 g5 f5 d#5 | d#5 d5 c5 d5 | f5 d#5 a#4 g4 | d5 c5 g#4 f4 | c5 a#4 g4 d#4 | . a5 a#5 a5 | a#5 a5 a#5 a5 | a#5 c6 a#5 g#5 | g#5 g5 f5 d#5 | d#5 d5 c5 d5 | f5 d#5 a#4 g4 | d5 c5 g#4 f4 | c5 a#4 g4 d#4 | . a#5! a#5! a#5!',
    violins2: 'f5+d5!/4 | f5/4 | d#4+g4/4 | d4+f4/4 | d#4+g4/4 | d4+f4/4 | d#4/4 | d4+f4/4 | d5/2 f5/2 | d5/2 f5/2 | d#4+g4/4 | d4+f4/4 | d#4+g4/4 | d4+f4/4 | d#4+g4/4 | . d5+f5! d5+f5! d5+f5!',
    violas: 'a#3+g#4!/4 | a#3+g#4/4 | a#3 a#3 a#3 a#3 | a#3 a#3 a#3 a#3 | a#3 a#3 a#3 a#3 | g#3 g#3 g#3 g#3 | g3 g3 g3 g3 | a#3/4 | a#3 a#3 a#3 a#3 | a#3 a#3 a#3 a#3 | a#3 a#3 a#3 a#3 | a#3 a#3 a#3 a#3 | a#3 a#3 a#3 a#3 | g#3 g#3 g#3 g#3 | g3 g3 g3 g3 | . f4! f4! f4!',
    cellos: 'a#2!/4 | a#2/2 a#2/2 | d#3/2 ./2 | f3/2 ./2 | g3/2 ./2 | g#3/2 ./2 | d#3/2 ./2 | a#2/2 ./2 | a#2/2 a#2/2 | a#2/2 a#2/2 | d#3/2 g3/2 | f3/2 g#3/2 | g3/2 g3 d#3 | g#3 g#2 g#3 g#2 | d#3 g3 a#2 d#3 | . a#2! a#2! a#2!',
    horns: 'a#3+f4!/4 | a#3+f4/4 | ./52 | . a#3+a#4! a#3+a#4! a#3+a#4!',
  },
  CADENCE: {
    violins1: '. g6! g6! g6! | d#6 a#5 a#5 a#5 | g5 d#5 d#5 d#5 | . f5 f5 f5 | . g6! g6! g6! | d#6 a#5 a#5 a#5 | g5 d#5 d#5 d#5 | . a#5! a#5! a#5! | a#5!/2 ./2 | . a#5! a#5! a#5! | a#5!/2 ./2 | . d6! d6! d6! | d#6!/2 ./2 | ./12',
    violins2: '. g5! g5! g5! | d#5 a#4 a#4 a#4 | g4 d#4 d#4 d#4 | . d4 d4 d4 | . g5! g5! g5! | d#5 a#4 a#4 a#4 | g4 d#4 d#4 d#4 | . d5+f5! d5+f5! d5+f5! | d#5+g5!/2 ./2 | . d5+f5! d5+f5! d5+f5! | d#5+g5!/2 ./2 | . a#5+f5! a#5+f5! a#5+f5! | a#5+g5!/2 ./2 | ./12',
    violas: './4 | . g4 g4 g4 | d#4 a#3 a#3 a#3 | . a#3 a#3 a#3 | ./4 | . g4 g4 g4 | d#4 a#3 a#3 a#3 | . a#3+f4! a#3+f4! a#3+f4! | a#3+d#4!/2 ./2 | . a#3+f4! a#3+f4! a#3+f4! | a#3+d#4!/2 ./2 | . a#3+f4! a#3+f4! a#3+f4! | a#3+d#4!/2 ./2 | ./12',
    cellos: '. g3 g3 g3 | d#3 a#2 a#2 a#2 | g2 d#2 d#2 d#2 | . a#2 a#2 a#2 | . g3 g3 g3 | d#3 a#2 a#2 a#2 | g2 d#2 d#2 d#2 | . a#2! a#2! a#2! | d#3!/2 ./2 | . a#2! a#2! a#2! | d#3!/2 ./2 | . a#2! a#2! a#2! | d#3!/2 ./2 | ./12',
    horns: './28 | . a#3+d4! a#3+d4! a#3+d4! | a#3+d#4!/2 ./2 | . a#3+d4! a#3+d4! a#3+d4! | a#3+d#4!/2 ./2 | . a#3+d4! a#3+d4! a#3+d4! | a#3+g4!/2 ./2 | ./12',
  },
  END: {
    violins1: '. g5! g5! g5! | c6!/2 ./2 | b5!/2 ./2 | c6!/2 ./2 | b5!/2 ./2 | c6!/2 ./2 | c5+d#5+c6!/4 | ./4',
    violins2: '. g4! g4! g4! | d#5+g5!/2 ./2 | d5+g5!/2 ./2 | d#5+g5!/2 ./2 | d5+g5!/2 ./2 | d#5+g5!/2 ./2 | g4+c5!/4 | ./4',
    violas: '. g3! g3! g3! | c4+g4!/2 ./2 | b3+f4!/2 ./2 | c4+g4!/2 ./2 | b3+f4!/2 ./2 | c4+g4!/2 ./2 | d#4+g3!/4 | ./4',
    cellos: '. g2! g2! g2! | c3!/2 ./2 | g2!/2 ./2 | c3!/2 ./2 | g2!/2 ./2 | c3!/2 ./2 | c3!/4 | ./4',
    horns: './4 | d#4+g4!/2 ./2 | d4+g4!/2 ./2 | d#4+g4!/2 ./2 | d4+g4!/2 ./2 | d#4+g4!/2 ./2 | c4+d#4!/4 | ./4',
    timpani: '. g2! g2! g2! | c2!/2 ./2 | g2!/2 ./2 | c2!/2 ./2 | g2!/2 ./2 | c2!/2 ./2 | c2! c2 c2 c2 | ./4',
  },
};
// The opening and the halt are everybody in octaves.
const tutti = ({ all }) => { const l = n(all); return { violins1: l, violins2: l, violas: shift(l, -1), cellos: shift(l, -2), clarinet: l }; };
const fifthPart = (name, extra = {}) => {
  const src = FIFTH[name].all ? tutti(FIFTH[name]) : Object.fromEntries(Object.entries(FIFTH[name]).map(([t, l]) => [t, n(l)]));
  const lines = { ...src, basses: src.cellos ? shift(src.cellos, -1) : '', ...extra };
  for (const [t, l] of Object.entries(lines)) if (!/[a-g]/.test(l)) delete lines[t];
  return score(lines);
};

const fifth = () => buildSong({
  name: 'FIFTH SYMPHONY',
  bpm: 108,
  tracks: [
    ['VIOLINS 1', 'bow', { amp: 0.46, pan: -0.45, revSend: 0.3 }, { attack: 0.02, release: 0.16, ens: 0.6, bright: 0.72, vib: 0.35 }],
    ['VIOLINS 2', 'bow', { amp: 0.42, pan: -0.15, revSend: 0.3 }, { attack: 0.02, release: 0.16, ens: 0.6, bright: 0.62, vib: 0.3 }],
    ['VIOLAS', 'bow', { amp: 0.36, pan: 0.2, revSend: 0.3 }, { attack: 0.02, release: 0.18, ens: 0.55, bright: 0.5, vib: 0.3 }],
    ['CELLOS', 'bow', { amp: 0.5, pan: 0.4, revSend: 0.25 }, { attack: 0.02, release: 0.18, ens: 0.45, bright: 0.55, vib: 0.3 }],
    ['BASSES', 'bow', { amp: 0.4, pan: 0.3, revSend: 0.2 }, { attack: 0.025, release: 0.2, ens: 0.35, bright: 0.4, vib: 0.15 }],
    ['CLARINET', 'fm', { amp: 0.16, pan: 0.05, revSend: 0.4 }, { ratio: 2, index: 1.1, idecay: 2, feedback: 0, sub: 0, drive: 0, release: 0.14 }],
    ['HORNS', 'brass', { amp: 0.36, pan: -0.25, revSend: 0.4 }, { attack: 0.03, release: 0.3, bright: 0.45, swell: 0, vib: 0.05 }],
    ['TIMPANI', 'timp', { amp: 0.6, pan: 0.1, revSend: 0.3 }, { decay: 0.9, hard: 0.6, tone: 0.45 }],
  ],
  master: { volume: 0.7, duck: 0, revSize: 0.72, revDamp: 0.5 },
  parts: {
    OPENING: { len: 32, text: fifthPart('OPENING') },
    STORM: { len: 64, text: fifthPart('STORM', { horns: n('./52 | c4+d#4!/2 ./2 | ./4 | g3+g4!/4'), timpani: n('./52 | c2!/2 ./2 | ./4 | g2! g2 g2 g2') }), locks: { violins1: { amp: 0.36 }, violins2: { amp: 0.32 } } },
    HALT: { len: 16, text: fifthPart('HALT', { horns: n('. g#3! g#3! g#3! | f3!/12') }) },
    RISE: { len: 64, text: fifthPart('RISE'), locks: { violins1: { amp: 0.34 }, violins2: { amp: 0.28 } } },
    PEAK: { len: 64, text: fifthPart('PEAK', { horns: n('./12 | d#4+c4!/2 ./2 | c4/2 ./2 | ./8 | d4+g3!/2 ./2 | ./12 | c4+f#4!/2 ./2 | ./8 | . a3+d#4! a3+d#4! a3+d#4! | a3+d#4!/2 ./2'), timpani: n('./12 | c2!/2 ./2 | c2/2 ./2 | ./8 | g2!/2 ./2 | ./28 | c2!/2 ./2') }) },
    CALL: { len: 32, text: fifthPart('CALL') },
    THEME: { len: 64, text: fifthPart('THEME'), locks: { violins1: { attack: 0.07, release: 0.35, vib: 0.55, amp: 0.36 }, violas: { attack: 0.08, release: 0.3, amp: 0.24 }, cellos: { amp: 0.36 } } },
    CLIMB: { len: 64, text: fifthPart('CLIMB'), locks: { violins1: { attack: 0.05, release: 0.28, vib: 0.5 }, violins2: { attack: 0.05, release: 0.28 }, violas: { attack: 0.07, release: 0.3, amp: 0.28 } } },
    CLOSE: { len: 64, text: fifthPart('CLOSE', { timpani: n('a#2! a#2 a#2 a#2 | a#2/2 ./2 | ./52 | . a#2! a#2! a#2!') }) },
    CADENCE: { len: 64, text: fifthPart('CADENCE', { timpani: n('./28 | . a#2! a#2! a#2! | d#2!/2 ./2 | . a#2! a#2! a#2! | d#2!/2 ./2 | . a#2! a#2! a#2! | d#2!/2 ./2 | ./12') }) },
    END: { len: 32, text: fifthPart('END') },
  },
  song: [['OPENING', 1], ['STORM', 1], ['HALT', 1], ['RISE', 1], ['PEAK', 1], ['CALL', 1], ['THEME', 1], ['CLIMB', 1], ['CLOSE', 1], ['CADENCE', 1], ['OPENING', 1], ['STORM', 1], ['END', 1]],
});

// ---------------------------------------------------------------- FUR ELISE
// Beethoven, WoO 59: the first section on a piano, with strings that only join later. Three
// eighths to the bar, so 48 steps are eight bars; every part starts with the two notes of the
// upbeat. The hesitation before the theme comes back is two bars longer than he wrote it.

/** The right hand of the theme (48 steps) and of the middle section. */
export const ELISE_TUNE = n('e5 d#5 | e5 d#5 e5 b4 d5 c5 | a4/2 . c4 e4 a4 | b4/2 . e4 g#4 b4 | c5/2 . e4 e5 d#5 | e5 d#5 e5 b4 d5 c5 | a4/2 . c4 e4 a4 | b4/2 . e4 c5 b4 | a4/4');
export const ELISE_MIDDLE = n('c5 d5 | e5/3 g4 f5 e5 | d5/3 f4 e5 d5 | c5/3 e4 d5 c5 | b4/2 . e4 e5 . | . e5 e6 . . d#5 | e5 . . d#5 e5 . | . d#5 e5 . . d#5 | e5 d#5 e5 d#5');
const ELISE_LEFT = n('. . | ./6 | a2 e3 a3/2 ./2 | e2 e3 g#3/2 ./2 | a2 e3 a3/2 ./2 | ./6 | a2 e3 a3/2 ./2 | e2 e3 g#3/2 ./2 | a2 e3 a3/2');
const ELISE_MIDDLE_LEFT = n('. . | c3 g3 c4/2 ./2 | g2 g3 b3/2 ./2 | a2 e3 a3/2 ./2 | e2 e3 . . e4 . | . e4 . . . . | ./6 | ./6 | ./4');
const ELISE_STRINGS = n('./8 | a3+c4/6 | g#3+b3/6 | a3+c4/6 | ./6 | a3+c4/6 | g#3+b3/6 | a3+c4/4');

const elise = () => {
  const theme = ELISE_TUNE;
  const lead = theme.replace(/_ _ _$/, '_ . b4'); // the way into the middle section
  return buildSong({
    name: 'FUR ELISE',
    bpm: 72,
    tracks: [
      ['RIGHT', 'piano', { amp: 0.62, pan: 0.08, revSend: 0.22 }, { hard: 0.34, decay: 3.4, release: 0.45, detune: 0.25 }],
      ['LEFT', 'piano', { amp: 0.5, pan: -0.08, revSend: 0.2 }, { hard: 0.24, decay: 3.6, release: 0.6, detune: 0.25 }],
      ['PEDAL', 'piano', { amp: 0.34, revSend: 0.25 }, { hard: 0.12, decay: 5, release: 1.4, detune: 0.2 }],
      ['VIOLINS', 'bow', { amp: 0.15, pan: -0.35, revSend: 0.5 }, { attack: 0.3, release: 0.8, ens: 0.5, bright: 0.4, vib: 0.45 }],
      ['VIOLAS', 'bow', { amp: 0.16, pan: 0.3, revSend: 0.5 }, { attack: 0.35, release: 0.8, ens: 0.55, bright: 0.3, vib: 0.35 }],
      ['CELLO', 'bow', { amp: 0.24, pan: 0.2, revSend: 0.4 }, { attack: 0.12, release: 0.6, ens: 0.2, bright: 0.4, vib: 0.5 }],
      ['BASS', 'pizz', { amp: 0.2, revSend: 0.25 }, { decay: 1.2, bright: 0.2, body: 0.85 }],
      ['HARP', 'pizz', { amp: 0.17, pan: -0.3, revSend: 0.4 }, { decay: 2.2, bright: 0.65, body: 0.3 }],
    ],
    master: { volume: 0.95, duck: 0, revSize: 0.72, revDamp: 0.5 },
    parts: {
      THEME: { len: 48, text: score({ right: theme, left: ELISE_LEFT }) },
      'THEME 2': { len: 48, text: score({ right: lead, left: ELISE_LEFT }) },
      MIDDLE: { len: 48, text: score({ right: ELISE_MIDDLE, left: ELISE_MIDDLE_LEFT }) },
      STRINGS: { len: 48, text: score({ right: lead, left: ELISE_LEFT, violas: ELISE_STRINGS, bass: n('./8 | a2/6 | e2/6 | a2/6 | ./6 | a2/6 | e2/6 | a2/4') }) },
      FULL: {
        len: 48,
        text: score({
          right: ELISE_MIDDLE, left: ELISE_MIDDLE_LEFT, violins: n('./2 | g4/6 | f4/6 | e4/6 | e4+g#4/8 | ./20'), violas: n('./2 | c4+e4/6 | b3+d4/6 | a3+c4/6 | b3/8 | ./20'),
          cello: n('./2 | c3/6 | g2/6 | a2/6 | e3/8 | ./20'), harp: n('./2 | . . c4 e4 g4 c5 | . . b3 d4 g4 b4 | . . a3 c4 e4 a4 | . . g#3 b3 e4 . | ./22'),
        }),
      },
      LAST: { len: 48, text: score({ right: theme, left: ELISE_LEFT, violins: n('./8 | e4+c5/6 | e4+b4/6 | e4+c5/6 | ./6 | e4+c5/6 | e4+b4/6 | c5/4'), violas: ELISE_STRINGS, cello: n('./8 | a2/6 | e2/6 | a2/6 | ./6 | a2/6 | e2/6 | a2/4') }) },
      END: { len: 16, text: score({ right: n('a4+c4/12 ./4'), pedal: n('a1+a2+e3/12 ./4'), violas: n('a3+c4/10 ./6') }) },
    },
    song: [['THEME', 1], ['THEME 2', 1], ['MIDDLE', 1], ['STRINGS', 1], ['FULL', 1], ['LAST', 1], ['END', 1]],
  });
};

// ---------------------------------------------------------------- MOUNTAIN KING
// Grieg, from Peer Gynt. One tune, first in B minor, then a fifth higher, over and over, each
// time with more of the orchestra. Grieg lets it get faster and faster; here the tempo doubles
// for the last round. An eighth note is two steps, and one step in the PRESTO parts.

/** The tune in B minor and its answer in F sharp, as eighth notes. */
export const KING_TUNE = 'b2 c#3 d3 e3 f#3 d3 f#3/2 | f3 c#3 f3/2 e3 c3 e3/2 | b2 c#3 d3 e3 f#3 d3 f#3 b3 | a3 f#3 d3 f#3 a3/4';
export const KING_ANSWER = 'f#3 g#3 a#3 b3 c#4 a#3 c#4/2 | d4 a#3 d4/2 c#4 a#3 c#4/2 | f#3 g#3 a#3 b3 c#4 a#3 c#4/2 | d4 a#3 d4/2 c#4/4';
/** The same with every length doubled: eighths as two steps. */
export const twice = (text) => text.replace(/([a-g.]#?\d?!?)(?:\/(\d+))?/g, (_, note, len = '1') => `${note}/${2 * len}`);
const KING_BASS = rep('b1 . . . f#2 . . .', 6) + ' d2 . . . a1 . . . d2 . . . a1 . . .';
const KING_BASS_UP = rep('f#1 . . . c#2 . . .', 8);
const off = (list) => list.map(([c, k]) => rep(`. . ${c} .`, k)).join(' ');
const KING_CHORDS = off([['b3+d4+f#4', 4], ['b3+c#4+f4', 2], ['c4+e4+g4', 2], ['b3+d4+f#4', 4], ['a3+d4+f#4', 4]]);
const KING_CHORDS_UP = off([['a#3+c#4+f#4', 4], ['a#3+d4+f#4', 2], ['a#3+c#4+f#4', 2], ['a#3+c#4+f#4', 4], ['a#3+d4+f#4', 2], ['a#3+c#4+f#4', 2]]);
const halve = (line) => { const w = line.split(' '); return w.filter((_, i) => i % 2 === 0).join(' '); };

const mountainKing = () => {
  const a = n(twice(KING_TUNE));
  const b = n(twice(KING_ANSWER));
  const [qa, qb] = [n(KING_TUNE), n(KING_ANSWER)];
  const hit = (d) => rep(`${d}! . . . ${d} . . .`, 4);
  return buildSong({
    name: 'MOUNTAIN KING',
    bpm: 138,
    tracks: [
      ['PIZZ', 'pizz', { amp: 0.4, pan: 0.2, revSend: 0.25 }, { decay: 0.4, bright: 0.45, body: 0.7 }],
      ['BASS', 'pizz', { amp: 0.34, pan: 0.05, revSend: 0.2 }, { decay: 0.8, bright: 0.25, body: 0.9 }],
      ['CELLOS', 'bow', { amp: 0.42, pan: 0.35, revSend: 0.25 }, { attack: 0.012, release: 0.1, ens: 0.45, bright: 0.6, vib: 0 }],
      ['VIOLINS', 'bow', { amp: 0.42, pan: -0.4, revSend: 0.28 }, { attack: 0.012, release: 0.11, ens: 0.55, bright: 0.72, vib: 0 }],
      ['OFFBEATS', 'bow', { amp: 0.32, pan: -0.1, revSend: 0.25 }, { attack: 0.008, release: 0.08, ens: 0.5, bright: 0.65, vib: 0 }],
      ['BRASS', 'brass', { amp: 0.29, pan: 0.15, revSend: 0.3 }, { attack: 0.012, release: 0.12, bright: 0.65, swell: 0, vib: 0 }],
      ['TIMPANI', 'timp', { amp: 0.62, revSend: 0.25 }, { decay: 0.8, hard: 0.7, tone: 0.5 }],
      ['CYMBAL', 'cym', { amp: 0.3, pan: -0.2, revSend: 0.3 }, { tone: 6500, decay: 1.4, metal: 0.4, bell: 0.05, wash: 0.8 }],
    ],
    master: { volume: 0.7, duck: 0, revSize: 0.68, revDamp: 0.5 },
    parts: {
      TIPTOE: { len: 64, text: score({ pizz: a, bass: KING_BASS }), locks: { pizz: { amp: 0.2 }, bass: { amp: 0.13 } } },
      'TIPTOE UP': { len: 64, text: score({ pizz: b, bass: KING_BASS_UP }), locks: { pizz: { amp: 0.23 }, bass: { amp: 0.15 } } },
      CREEP: { len: 64, text: score({ pizz: shift(a, 1), cellos: a, bass: KING_BASS, offbeats: KING_CHORDS }), locks: { offbeats: { amp: 0.17 }, cellos: { amp: 0.27 }, pizz: { amp: 0.28 }, bass: { amp: 0.22 } } },
      'CREEP UP': { len: 64, text: score({ pizz: shift(b, 1), cellos: b, bass: KING_BASS_UP, offbeats: KING_CHORDS_UP }), locks: { offbeats: { amp: 0.19 }, cellos: { amp: 0.29 }, pizz: { amp: 0.3 }, bass: { amp: 0.24 } } },
      MARCH: { len: 64, text: score({ violins: octaves(shift(a, 2)), cellos: a, bass: KING_BASS, offbeats: KING_CHORDS, timpani: rep('b2 . . . f#2 . . .', 6) + ' d2 . . . a2 . . . d2 . . . a2 . . .' }) },
      'MARCH UP': { len: 64, text: score({ violins: octaves(shift(b, 1)), cellos: b, brass: b, bass: KING_BASS_UP, offbeats: KING_CHORDS_UP, timpani: rep('f#2 . . . c#2 . . .', 8) }) },
      PRESTO: { len: 32, text: score({ violins: octaves(shift(qa, 2)), cellos: qa, pizz: shift(qa, 1), brass: qa, bass: halve(KING_BASS), offbeats: halve(KING_CHORDS), timpani: hit('b2'), cymbal: 'x... .... .... .... x... .... x... x...' }) },
      'PRESTO UP': { len: 32, text: score({ violins: octaves(shift(qb, 2)), cellos: qb, pizz: shift(qb, 1), brass: shift(qb, 0), bass: halve(KING_BASS_UP), offbeats: halve(KING_CHORDS_UP), timpani: hit('f#2'), cymbal: 'x... .... x... x... x... .... x... x...' }) },
      END: {
        len: 32,
        text: score({
          violins: n('b5+d5+f#5! . . . . . . . | b5+d5+f#5! . . . . . . . | b4 c#5 d5 e5 f#5 g5 a#5 b5 | b5+b4!/2 ./6'),
          cellos: n('b3+f#3! . . . . . . . | b3+f#3! . . . . . . . | b2 c#3 d3 e3 f#3 g3 a#3 b3 | b2+b3!/2 ./6'),
          brass: n('b3+d4+f#4! . . . . . . . | b3+d4+f#4! . . . . . . . | ./8 | b3+d4+f#4!/2 ./6'),
          bass: n('b1! . . . . . . . | b1! . . . . . . . | ./8 | b1!/2 ./6'),
          timpani: n('b2! . . . . . . . | b2! . . . . . . . | b2 b2 b2 b2 b2 b2! b2! b2! | b2!/2 ./6'),
          cymbal: 'x... .... x... .... .... .... X... ....',
        }),
      },
    },
    song: [['TIPTOE', 2], ['TIPTOE UP', 1], ['TIPTOE', 1], ['CREEP', 1], ['CREEP UP', 1], ['CREEP', 1], ['MARCH', 1], ['MARCH UP', 1], ['MARCH', 1],
      ['PRESTO', 2], ['PRESTO UP', 2], ['PRESTO', 2], ['PRESTO UP', 1], ['PRESTO', 1], ['END', 1]],
  });
};

// ---------------------------------------------------------------- PRELUDE IN C MINOR
// Bach, from the first book of the Well-Tempered Clavier (BWV 847). Sixteenth notes in both hands
// from start to end, one harmony a bar. The first eighteen bars and the G pedal; the free bars
// at the end are left out for a shortened close on his C major chord. Once on the harpsichord
// alone, then again with strings holding the harmony.

/** Bar by bar: the half bar of the right hand, of the left hand (each is played twice), the chord. */
const PRELUDE = [
  ['c5 d#4 d4 d#4 c4 d#4 d4 d#4', 'c3 g3 f3 g3 d#3 g3 f3 g3', 'g3+c4+d#4'],
  ['g#4 f4 e4 f4 c4 f4 e4 f4', 'c3 g#3 g3 g#3 f3 g#3 g3 g#3', 'g#3+c4+f4'],
  ['b4 f4 d#4 f4 d4 f4 d#4 f4', 'c3 g#3 g3 g#3 f3 g#3 g3 g#3', 'g#3+b3+f4'],
  ['c5 g4 f4 g4 d#4 g4 f4 g4', 'c3 d#3 d3 d#3 g3 d#3 d3 d#3', 'g3+c4+d#4'],
  ['d#5 g#4 g4 g#4 d#4 g#4 g4 g#4', 'c3 c4 a#3 c4 g#3 c4 a#3 c4', 'g#3+c4+d#4'],
  ['d5 f#4 e4 f#4 d4 f#4 e4 f#4', 'c3 a3 g3 a3 f#3 a3 g3 a3', 'a3+d4+f#4'],
  ['d5 g4 f#4 g4 d4 g4 f#4 g4', 'a#2 a#3 a3 a#3 g3 a#3 a3 a#3', 'a#3+d4+g4'],
  ['c5 e4 d4 e4 c4 e4 d4 e4', 'a#2 g3 f3 g3 e3 g3 f3 g3', 'g3+c4+e4'],
  ['c5 f4 e4 f4 c4 f4 e4 f4', 'g#2 g#3 g3 g#3 f3 g#3 g3 g#3', 'g#3+c4+f4'],
  ['a#4 f4 d#4 f4 d4 f4 d#4 f4', 'g#2 d3 c3 d3 f3 d3 c3 d3', 'a#3+d4+f4'],
  ['a#4 g4 f4 g4 d#4 g4 f4 g4', 'g2 d#3 d3 d#3 g3 d#3 d3 d#3', 'a#3+d#4+g4'],
  ['g#4 g4 f4 g4 d#4 g4 f4 g4', 'c3 d#3 d3 d#3 g#3 d#3 d3 d#3', 'g#3+d#4+g4'],
  ['g#4 d4 c4 d4 a#3 d4 c4 d4', 'd3 f3 d#3 f3 g#3 f3 d#3 f3', 'g#3+a#3+d4'],
  ['g4 a#3 g#3 a#3 d#4 a#3 g#3 a#3', 'd#3 g3 f3 g3 a#3 g3 f3 g3', 'g3+a#3+d#4'],
  ['f4 c4 a#3 c4 a3 c4 a#3 c4', 'd#3 a3 g3 a3 f3 a3 g3 a3', 'a3+c4+f4'],
  ['f4 d4 c4 d4 a#3 d4 c4 d4', 'd3 f3 d#3 f3 a#3 f3 d#3 f3', 'a#3+d4+f4'],
  ['f4 d4 c4 d4 b3 d4 c4 d4', 'c3 f3 d#3 f3 g#3 f3 d#3 f3', 'g#3+b3+f4'],
  ['d#4 c4 b3 c4 g3 c4 b3 c4', 'c3 d#3 d3 d#3 g3 d#3 d3 d#3', 'g3+c4+d#4'],
  ['d#4 c4 b3 c4 g3 c4 b3 c4', 'g2 d#3 d3 d#3 c3 d#3 d3 d#3', 'g3+c4+d#4'],
  ['f#4 c4 b3 c4 a3 c4 b3 c4', 'g2 d#3 d3 d#3 c3 d#3 d3 d#3', 'a3+d#4+f#4'],
  ['g4 c4 b3 c4 d4 c4 b3 c4', 'g2 d#3 d3 d#3 f3 d#3 d3 d#3', 'g3+d4+g4'],
  ['g#4 c4 b3 c4 d4 c4 b3 c4', 'g2 d#3 d3 d#3 f3 d#3 d3 d#3', 'g#3+d4+f4'],
];
/** Four bars from bar i on, for one hand or the chords (0 right, 1 left, 2 chords). */
export const preludeBars = (i, what, count = 4) => PRELUDE.slice(i, i + count).map((b) => (what === 2 ? n(`${b[2]}/16`) : `${b[what]} ${b[what]}`)).join(' ');

const prelude = () => {
  const roots = (i, count = 4) => PRELUDE.slice(i, i + count).map((b) => n(`${b[1].split(' ')[0]}/16`)).join(' ');
  const parts = {};
  const names = ['BARS 1', 'BARS 5', 'BARS 9', 'BARS 13', 'BARS 17'];
  names.forEach((name, k) => {
    parts[name] = { len: 64, text: score({ right: preludeBars(k * 4, 0), left: preludeBars(k * 4, 1) }) };
    parts[`${name} +`] = { len: 64, text: score({ right: preludeBars(k * 4, 0), left: preludeBars(k * 4, 1), violins: shift(preludeBars(k * 4, 2), 1), violas: preludeBars(k * 4, 2), cello: roots(k * 4), bass: roots(k * 4) }) };
  });
  const close = { right: `${preludeBars(20, 0, 2)} ${n('. . . . g3 c4 e4 g4 c5/20 ./4')}`, left: `${preludeBars(20, 1, 2)} ${n('c2 g2 c3 e3 g3/24 ./4')}` };
  parts['BARS 21'] = { len: 64, text: score(close) };
  parts['BARS 21 +'] = { len: 64, text: score({ ...close, violins: `${shift(preludeBars(20, 2, 2), 1)} ${n('g4+c5+e5/28 ./4')}`, violas: `${preludeBars(20, 2, 2)} ${n('g3+c4+e4/28 ./4')}`, cello: `${roots(20, 2)} ${n('c3/28 ./4')}`, bass: `${roots(20, 2)} ${n('c3/28 ./4')}` }) };
  return buildSong({
    name: 'PRELUDE IN C MINOR',
    bpm: 112,
    tracks: [
      ['RIGHT', 'harpsi', { amp: 0.42, pan: 0.18, revSend: 0.22 }, { bright: 0.62, four: 0.5, decay: 2.2, release: 0.07 }],
      ['LEFT', 'harpsi', { amp: 0.44, pan: -0.18, revSend: 0.2 }, { bright: 0.5, four: 0.35, decay: 2.4, release: 0.08 }],
      ['VIOLINS', 'bow', { amp: 0.2, pan: -0.4, revSend: 0.45 }, { attack: 0.25, release: 0.6, ens: 0.6, bright: 0.5, vib: 0.4 }],
      ['VIOLAS', 'bow', { amp: 0.2, pan: 0.3, revSend: 0.45 }, { attack: 0.25, release: 0.6, ens: 0.55, bright: 0.38, vib: 0.35 }],
      ['CELLO', 'bow', { amp: 0.3, pan: 0.2, revSend: 0.3 }, { attack: 0.08, release: 0.4, ens: 0.25, bright: 0.45, vib: 0.4 }],
      ['BASS', 'pizz', { amp: 0.24, revSend: 0.2, transpose: -12 }, { decay: 1.4, bright: 0.25, body: 0.85 }],
      ['TIMPANI', 'timp', { amp: 0.4, revSend: 0.3 }, { decay: 1.6, hard: 0.3, tone: 0.4 }],
      ['HARP', 'pizz', { amp: 0.3, pan: -0.3, revSend: 0.35 }, { decay: 2.2, bright: 0.7, body: 0.3 }],
    ],
    master: { volume: 0.84, duck: 0, revSize: 0.7, revDamp: 0.5 },
    parts,
    song: [...names, 'BARS 21', ...names.map((x) => `${x} +`), 'BARS 21 +'].map((x) => [x, 1]),
  });
};

export const CLASSICAL_SONGS = [
  { id: 'canon-in-d', name: 'CANON IN D', style: 'PACHELBEL · STRINGS', build: canon },
  { id: 'fifth-symphony', name: 'FIFTH SYMPHONY', style: 'BEETHOVEN · ORCHESTRA', build: fifth },
  { id: 'fur-elise', name: 'FUR ELISE', style: 'BEETHOVEN · PIANO', build: elise },
  { id: 'mountain-king', name: 'MOUNTAIN KING', style: 'GRIEG · ORCHESTRA', build: mountainKing },
  { id: 'prelude-in-c-minor', name: 'PRELUDE IN C MINOR', style: 'BACH · HARPSICHORD', build: prelude },
];
