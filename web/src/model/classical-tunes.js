// Tunes by Pachelbel, Bach, Beethoven and Grieg (all long out of copyright), written out in the
// step notation of song-build.js, and the helpers that write them.

/**
 * Notes with lengths, as steps: n('f#5/4 e5/2 .') is "f#5 _ _ _ e5 _ .". A rest is . and takes a
 * length too, | is only there to read by, and an accent goes after the note as always (g4!/2).
 */
export const n = (text) => text.split(/[\s|]+/).filter(Boolean).map((tok) => {
  const [note, len = '1'] = tok.split('/');
  return [note, ...Array(Number(len) - 1).fill(note === '.' ? '.' : '_')].join(' ');
}).join(' ');
/** The same line in octaves: every note with the one `down` octaves below it. */
export const octaves = (line, down = 1) => line.replace(/([a-g]#?)(\d)/g, (note, name, oct) => `${note}+${name}${oct - down}`);
/** The line moved by whole octaves. */
export const shift = (line, by) => line.replace(/([a-g]#?)(\d)/g, (_, name, oct) => name + (Number(oct) + by));
/** Tracks as text: { violins: '...' } to "violins: ...", leaving out the empty ones. */
export const score = (lines) => '\n' + Object.entries(lines).filter(([, l]) => l).map(([t, l]) => `${t}: ${l}`).join('\n');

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

/** The tune in B minor and its answer in F sharp, as eighth notes. */
export const KING_TUNE = 'b2 c#3 d3 e3 f#3 d3 f#3/2 | f3 c#3 f3/2 e3 c3 e3/2 | b2 c#3 d3 e3 f#3 d3 f#3 b3 | a3 f#3 d3 f#3 a3/4';
export const KING_ANSWER = 'f#3 g#3 a#3 b3 c#4 a#3 c#4/2 | d4 a#3 d4/2 c#4 a#3 c#4/2 | f#3 g#3 a#3 b3 c#4 a#3 c#4/2 | d4 a#3 d4/2 c#4/4';
/** The same with every length doubled: eighths as two steps. */
export const twice = (text) => text.replace(/([a-g.]#?\d?!?)(?:\/(\d+))?/g, (_, note, len = '1') => `${note}/${2 * len}`);

/** Bar by bar: the half bar of the right hand, of the left hand (each is played twice), the chord. */
export const PRELUDE = [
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
