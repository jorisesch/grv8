// INFINITY and UMBRA: two sets of one generated song each, which plays forever. Each time it comes round it is written
// afresh from a seed (a house, techno, acid, EBM or melodic track, now and then on the 808, with a
// lead voice, hook, key and form of its own), its hats, percussion, bass and lead evolve while
// they play (G), and DJ mode mixes it into the next one. The
// key moves round the circle of fifths and the tempo rises and falls slowly, so hours of it
// still sound like one set.
//
// Every episode is an ordinary project: it can be edited, saved or stopped like any song.

import { buildSong, hold } from './song-build.js';
import { buildForm, chainBars, FORMS } from './forms.js';
import { SCALES, seeded } from './gen.js';
import { euclid } from './patterns.js';
import { KITS, applyKit } from './presets.js';
import { noteName } from './notation.js';

export const INFINITY_NAME = 'INFINITY';
export const UMBRA_NAME = 'UMBRA';

const MODES = { minor: 'MINOR', dorian: 'DORIAN', phryg: 'PHRYG' };
// Progressions as scale degrees, one chord per bar.
const PROGRESSIONS = [[0, 5, 2, 6], [0, 3, 4, 0], [0, 6, 5, 6], [0, 0, 5, 4], [0, 2, 5, 6], [0, 5, 3, 4], [0, 3, 0, 6], [0, 6, 3, 4], [0, 0, 3, 3]];

// Lead voices. `chords` leads play the bar's chord; the others play single notes.
const LEADS = {
  pluck: ['LEAD', 'pluck', { amp: 0.3, pan: 0.2, revSend: 0.3, dlySend: 0.45 }, { index: 1.5, ratio: 2, decay: 0.3, cutoff: 5000 }],
  saw: ['LEAD', 'wave', { amp: 0.28, revSend: 0.45, dlySend: 0.3 }, { pos: 0.9, scan: 0, rate: 0.5, detune: 0.7, cutoff: 6500, res: 0.15, attack: 0.003, release: 0.18 }],
  horn: ['LEAD', 'wave', { amp: 0.3, revSend: 0.4, dlySend: 0.3 }, { pos: 0.45, scan: 0.15, rate: 0.4, detune: 0.45, cutoff: 2600, res: 0.2, attack: 0.03, release: 0.2 }],
  bell: ['LEAD', 'fm', { amp: 0.28, pan: -0.2, revSend: 0.45, dlySend: 0.4 }, { ratio: 3.5, index: 2.5, idecay: 0.12, feedback: 0.05, sub: 0.1, drive: 0.05, release: 0.45 }],
  marimba: ['LEAD', 'fm', { amp: 0.36, pan: 0.1, revSend: 0.3, dlySend: 0.35 }, { ratio: 4, index: 3, idecay: 0.05, feedback: 0.05, sub: 0.15, drive: 0.1, release: 0.3 }],
  arp: ['LEAD', 'wave', { amp: 0.27, pan: -0.1, revSend: 0.45, dlySend: 0.45 }, { pos: 0.35, scan: 0.3, rate: 0.2, detune: 0.3, cutoff: 1800, res: 0.45, attack: 0.003, release: 0.14 },
    [{ dest: 'cutoff', wave: 0, rate: 128, depth: 0.4 }]],
  hoover: ['LEAD', 'wave', { amp: 0.26, pan: 0.1, revSend: 0.4, dlySend: 0.3, fxDist: 0.2 }, { pos: 0.9, scan: 0.3, rate: 3, detune: 0.5, cutoff: 6000, res: 0.6, attack: 0.003, release: 0.12 }],
  stab: ['LEAD', 'stab', { amp: 0.27, pan: 0.1, revSend: 0.5, dlySend: 0.6 }, { detune: 0.2, cutoff: 1000, envAmt: 0.5, release: 0.4 }],
  acid: ['LEAD', 'acid', { amp: 0.5, dlySend: 0.15 }, { wave: 0, cutoff: 400, res: 0.8, envAmt: 0.7, fdecay: 0.16, accent: 0.7, slide: 0.06, drive: 0.5 },
    [{ dest: 'cutoff', wave: 1, rate: 256, depth: 0.5 }]],
};

// Each style: its modes, swing, kit (kick, clap, hats, percussion, bass, pad), how its lead
// writes (hook, stab, acid, arp or riff) and which voices may play it.
const FLAVORS = {
  house: {
    label: 'HOUSE', modes: ['minor', 'dorian', 'dorian'], swing: 0.1, lead: 'hook', voices: ['pluck', 'horn', 'bell', 'saw'],
    kit: [
      ['KICK', 'kick', { amp: 0.96 }, { tune: 46, decay: 0.4, drive: 0.45, click: 0.5 }],
      ['CLAP', 'clap', { amp: 0.45, revSend: 0.3 }, { tone: 1400, decay: 0.28, spread: 0.01, snap: 0.6 }],
      ['C.HAT', 'hat', { amp: 0.24, pan: 0.15 }, { decay: 0.05, tone: 10000, metal: 0.3 }],
      ['O.HAT', 'hat', { amp: 0.24, pan: -0.1 }, { decay: 0.14, tone: 9500, metal: 0.6 }],
      ['PERC', 'tom', { amp: 0.3, pan: -0.25, revSend: 0.25, dlySend: 0.2 }, { tune: 190, decay: 0.15, bend: 1.3, skin: 0.4, drive: 0.15 }],
      ['BASS', 'bass', { amp: 0.6 }, { wave: 0.8, sub: 0.6, cutoff: 600, res: 0.18, envAmt: 0.4, fdecay: 0.1, drive: 0.3, release: 0.06 }],
      ['PAD', 'pad', { amp: 0.2, revSend: 0.65 }, { attack: 0.6, release: 1.8, cutoff: 1800, detune: 0.5, motion: 0.4 }],
    ],
  },
  techno: {
    label: 'TECHNO', modes: ['minor', 'phryg', 'minor'], swing: 0, lead: 'stab', voices: ['stab', 'stab', 'bell', 'hoover'],
    kit: [
      ['KICK', 'kick', { amp: 0.95 }, { tune: 42, decay: 0.6, drive: 0.6, click: 0.35 }],
      ['CLAP', 'clap', { amp: 0.4, revSend: 0.35 }, { tone: 1100, decay: 0.3, spread: 0.012, snap: 0.5 }],
      ['C.HAT', 'hat', { amp: 0.26, pan: -0.15 }, { decay: 0.03, tone: 9000 }],
      ['O.HAT', 'hat', { amp: 0.25, pan: 0.15 }, { decay: 0.25, tone: 8500, metal: 0.75 }],
      ['PERC', 'perc', { amp: 0.4, pan: 0.25, revSend: 0.25, dlySend: 0.3 }, { freq: 900, decay: 0.05, noise: 0.15, ring: 0.4 }],
      ['BASS', 'bass', { amp: 0.6, revSend: 0.2 }, { wave: 0, sub: 0.9, cutoff: 200, res: 0.2, envAmt: 0.3, fdecay: 0.2, drive: 0.5, release: 0.12 }],
      ['PAD', 'pad', { amp: 0.18, revSend: 0.7 }, { attack: 1, release: 2.2, cutoff: 1200, detune: 0.4, motion: 0.5 }],
    ],
  },
  acid: {
    label: 'ACID', modes: ['minor', 'phryg', 'dorian'], swing: 0.04, lead: 'acid', voices: ['acid'],
    kit: [
      ['KICK', 'kick', { amp: 0.95 }, { tune: 48, decay: 0.38, drive: 0.5, click: 0.5 }],
      ['CLAP', 'clap', { amp: 0.48, revSend: 0.25 }, { decay: 0.2 }],
      ['C.HAT', 'hat', { amp: 0.28, pan: 0.2 }, { decay: 0.035 }],
      ['O.HAT', 'hat', { amp: 0.28, pan: -0.2 }, { decay: 0.22, tone: 9500, metal: 0.7 }],
      ['PERC', 'perc', { amp: 0.38, pan: 0.3, revSend: 0.2, dlySend: 0.35 }, { freq: 820, decay: 0.06, noise: 0.1, ring: 0.5 }],
      ['BASS', 'bass', { amp: 0.55 }, { wave: 0.3, sub: 0.9, cutoff: 260, res: 0.1, envAmt: 0.25, fdecay: 0.15, drive: 0.3, release: 0.08 }],
      ['PAD', 'pad', { amp: 0.16, revSend: 0.7 }, { attack: 0.8, release: 2, cutoff: 1400, detune: 0.5, motion: 0.4 }],
    ],
  },
  // body music: a sixteenth-note sequencer bass under a short, hard riff
  ebm: {
    label: 'EBM', modes: ['phryg', 'minor', 'minor'], swing: 0, lead: 'riff', voices: ['saw', 'hoover', 'stab'],
    kit: [
      ['KICK', 'kick', { amp: 1 }, { tune: 45, decay: 0.35, drive: 0.8, click: 0.7 }],
      ['CLAP', 'snare', { amp: 0.5, revSend: 0.35 }, {}],
      ['C.HAT', 'hat', { amp: 0.22, pan: 0.2 }, { decay: 0.03, tone: 9000, metal: 0.4 }],
      ['O.HAT', 'hat', { amp: 0.22, pan: -0.2 }, { decay: 0.2, tone: 8000, metal: 0.8 }],
      ['PERC', 'perc', { amp: 0.4, pan: -0.3, revSend: 0.3, dlySend: 0.35 }, { freq: 600, decay: 0.08, noise: 0.3, ring: 0.7 }],
      ['BASS', 'bass', { amp: 0.58, fxDist: 0.25 }, { wave: 1, sub: 0.5, cutoff: 900, res: 0.35, envAmt: 0.6, fdecay: 0.05, drive: 0.7, release: 0.03 }],
      ['PAD', 'pad', { amp: 0.15, revSend: 0.7 }, { attack: 1.2, release: 2.5, cutoff: 1000, detune: 0.6, motion: 0.3 }],
    ],
  },
  // melodic house and techno: a rolling bass under an arpeggio
  melodic: {
    label: 'MELODIC', modes: ['minor', 'dorian', 'minor'], swing: 0, lead: 'arp', voices: ['arp', 'pluck', 'marimba', 'bell'],
    kit: [
      ['KICK', 'kick', { amp: 0.94 }, { tune: 44, decay: 0.5, drive: 0.3, click: 0.35 }],
      ['CLAP', 'clap', { amp: 0.4, revSend: 0.4 }, { tone: 1200, decay: 0.32, spread: 0.012, snap: 0.5 }],
      ['C.HAT', 'hat', { amp: 0.2, pan: 0.15 }, { decay: 0.04, tone: 11000, metal: 0.2 }],
      ['O.HAT', 'hat', { amp: 0.22, pan: -0.15 }, { decay: 0.18, tone: 9000, metal: 0.5 }],
      ['PERC', 'tom', { amp: 0.28, pan: 0.25, revSend: 0.35, dlySend: 0.3 }, { tune: 150, decay: 0.2, bend: 1.5, skin: 0.3, drive: 0.1 }],
      ['BASS', 'bass', { amp: 0.6 }, { wave: 0.6, sub: 0.7, cutoff: 420, res: 0.2, envAmt: 0.45, fdecay: 0.12, drive: 0.2, release: 0.07 }],
      ['PAD', 'pad', { amp: 0.22, revSend: 0.7 }, { attack: 0.8, release: 2.2, cutoff: 1600, detune: 0.45, motion: 0.5 }],
    ],
  },
};

// The synthesized 808 can stand in for any style's drums now and then.
const KIT_808 = [
  ['KICK', 'bd8', { amp: 1 }, { tune: 48, decay: 0.8, tone: 0.4, drop: 0.3, drive: 0.3 }],
  ['CLAP', 'cp8', { amp: 0.5, revSend: 0.3 }, { tone: 1100, decay: 0.35 }],
  ['C.HAT', 'hh8', { amp: 0.3, pan: 0.15 }, { decay: 0.04, tone: 0.5 }],
  ['O.HAT', 'hh8', { amp: 0.28, pan: -0.15 }, { decay: 0.3, tone: 0.5 }],
  ['PERC', 'cb8', { amp: 0.22, pan: 0.3, revSend: 0.25, dlySend: 0.3 }, { tune: 540, decay: 0.2 }],
];

// Hats and claps. Besides each style's own, the drum variants Infinite DJ's listening round 06
// approved: open hats, rolling sixteenths and warehouse (3-3-2 rim, clap on beat 4 only).
const VARIANTS = {
  open: { clap: '.... x... .... x...', chat: '...x ...x ...x ...x', ohat: '..x_ ..x_ ..x_ ..x_', perc: null },
  rolling: { clap: '.... x... .... x...', chat: 'oxXx oxXx oxXx oxXx', ohat: '.... .... .... ..x.', perc: null },
  warehouse: { clap: '.... .... .... x...', chat: '..x. ..x. ..x. ..x.', ohat: '.... .... .... ....', perc: 'x..x ..x. x..x ..x.' },
};
const DRUMS = {
  house: [
    { clap: '.... x... .... x...', chat: 'x.x. x.x. x.x. x.xx', ohat: '..x. ..x. ..x. ..x.' },
    { clap: '.... x... .... x..o', chat: 'xxox xxox xxox xxox', ohat: '..x. ..x. ..x. ..x.' },
    { clap: '.... x... .... x...', chat: '.x.x .x.x .x.x .xxx', ohat: '..x. ..x. ..x. ..xx' },
    VARIANTS.open, VARIANTS.rolling,
  ],
  techno: [
    { clap: '.... x... .... x...', chat: '..x. ..x. ..x. ..xo', ohat: '.... .... .... ..x.' },
    { clap: '.... .... .... x...', chat: 'xoxo xoxo xoxo xoxX', ohat: '..x. ..x. ..x. ..x.' },
    { clap: '.... x... .... x...', chat: 'x.xx x.xx x.xx x.xx', ohat: '..x. .... ..x. ....' },
    VARIANTS.warehouse, VARIANTS.rolling,
  ],
  acid: [
    { clap: '.... x... .... x...', chat: 'xox. xox. xox. xoxo', ohat: '..x. ..x. ..x. ..x.' },
    { clap: '.... x... .... x.x.', chat: 'xxxx xxxx xxxx xxxX', ohat: '..x. ..x. ..x. ..x.' },
    VARIANTS.open, VARIANTS.warehouse,
  ],
  ebm: [
    { clap: '.... x... .... x...', chat: 'x.x. x.x. x.x. x.x.', ohat: '.... .... .... ....', perc: '.... ..x. .... ..x.' },
    { clap: '.... x... .... x...', chat: '..x. ..x. ..x. ..x.', ohat: '.... .... .... ..x.', perc: '..x. .... ..x. x...' },
    { clap: '.... x... .... x..x', chat: 'xxxx xxxx xxxx xxxx', ohat: '.... .... .... ....', perc: '.... .... ...x ....' },
  ],
  melodic: [
    { clap: '.... x... .... x...', chat: '..x. ..x. ..x. ..x.', ohat: '.... .... .... ..x.' },
    { clap: '.... x... .... x...', chat: 'x.xx x.xx x.xx x.xx', ohat: '..x. ..x. ..x. ..x.' },
    VARIANTS.open, VARIANTS.rolling,
  ],
};

// The kick: four bars, the fourth one answering. Plain, Infinite DJ's skipping kick (a soft
// extra kick before beat 3 or the next bar), a pickup, or a drop-out on the last beat.
const KICKS = [
  ['x... x... x... x...', 'x... x... x... x...'],
  ['x... x..o x... x...', 'x... x..o x... x.o.'],
  ['x... x... x... x...', 'x... x... x... x.xo'],
  ['x... x... x... x..o', 'x... x... x... ....'],
  ['x... x... x... x...', 'x... x... x..o x.x.'],
];
const kickLine = ([bar, last]) => `${bar}   ${bar}   ${bar}   ${last}`;

// One bar of bass: R the chord's root, 5 its fifth, O the octave above. The fourth bar of the
// progression can take a fill pattern instead.
const BASS = {
  house: ['..R. ..R. ..R. ..R.', '..R. .R.. ..R. ..5.', '..RR ..R. ..RO ..R.', 'R..R ..R. .R.. R.5.', '..R. ..RO ..R. ..RO', '.RR. .RR. .RR. .R5.'],
  techno: ['.RRR .RRR .RRR .RRR', '.R.R .R.R .R.R .R.R', '..RR .RRR ..RR .R5R', '.RRO .RRR .RRO .RR5', 'RR.R RR.R RR.R RR.R'],
  acid: ['R... R... R... R...', 'R..R ..R. R..R ..R.', 'R.R. ..R. R.R. ..5.', 'R..R R... R..R ..O.'],
  ebm: ['RRRR RRRR RRRR RRRR', 'RROR RROR RROR RROR', '.RRR .RRR .RRR .RRO', 'RRR5 RRRO RRR5 RRRO'],
  melodic: ['.RRR .RRR .RRR .RRR', '..RR ..RR ..RR ..R5', '.R.R .RR. .R.R .RO.', 'R.RR .RR. R.RR .R5.'],
};
const BASS_FILLS = ['..R. ..R. ..5. .O5.', '..R. ..R. .O.O .5.R', '..RR ..R. ..OO 5.R.'];

// Hook rhythms: one bar each, the kind a person would hum (x note, - rest).
const HOOKS = [
  'x--x--x---x-x---', 'x-x--x-x--x-x---', 'x--x--x-x--x--x-', '--x---x---x-x-x-', 'x---x-x---x-x-x-',
  'x-xx--x-x-xx--x-', 'x--x--x--x--x---', '--x--x--x---x---', 'x-x-x---x--x----', 'x---x--x--x-x---',
];
// Stab rhythms for chord leads.
const STABS = ['---x---x---x----', '---x------x-----', 'x--x--x---------', '--x---x---x---x-', '---x--x----x--x-', 'x-----x---x-----'];
// Arpeggios: steps through the chord's tones (0 root, 1 third, 2 fifth, 3 octave, 4 tenth).
const ARPS = [[0, 1, 2, 3], [0, 2, 3, 1], [0, 1, 2, 1], [3, 2, 1, 0], [0, 2, 1, 3, 2, 4, 3, 2], [0, 3, 1, 3, 2, 3, 1, 3]];

// Every episode the kick and the lead sound a little different, so the set never settles on one kit.
const jitter = (rng, v, by, lo, hi) => Math.max(lo, Math.min(hi, +(v * (1 + (rng() * 2 - 1) * by)).toFixed(3)));
function vary(rng, [name, machine, mix, params, lfos]) {
  const out = { ...params };
  for (const key of ['tune', 'decay', 'cutoff', 'detune', 'index', 'pos']) if (out[key] != null) out[key] = jitter(rng, out[key], 0.18, 0.01, 20000);
  if (out.drive != null) out.drive = Math.min(0.9, jitter(rng, out.drive + 0.05, 0.4, 0, 0.9));
  if (out.click != null) out.click = jitter(rng, out.click, 0.4, 0.1, 0.9);
  if (out.pos != null) out.pos = Math.min(1, out.pos);
  return [name, machine, mix, out, lfos];
}

const pick = (rng, list) => list[Math.floor(rng() * list.length)];
const line = (slug, body) => `${slug}: ${body}`;

/** The scale degree `d` (any integer) above `root` in `scale`, as a MIDI note from `base`. */
function degree(scale, base, d) {
  const n = scale.length;
  return base + scale[((d % n) + n) % n] + 12 * Math.floor(d / n);
}

function bassBar(pattern, scale, base, chord) {
  let root = degree(scale, base, chord);
  while (root > base + 5) root -= 12; // the bass stays low whatever the chord
  const note = { R: root, 5: root + degree(scale, base, chord + 4) - degree(scale, base, chord), O: root + 12 };
  return pattern.replace(/\s/g, '').split('').map((c) => (note[c] != null ? noteName(note[c]) : '.')).join(' ');
}

const chordOf = (scale, base, chord, tones = [0, 2, 4]) => tones.map((k) => noteName(degree(scale, base, chord + k))).join('+');
// chords high in the scale are played below the root, so a lead keeps its register
const near = (scale, c) => (c > 3 ? c - scale.length : c);

/**
 * The lead: four bars over the progression, written the way the style's lead plays.
 *   hook  a hummable rhythm on chord tones, bars 1-3 the same motif over each chord, bar 4 an
 *         answer that comes home to the root (call, call, call, answer)
 *   stab  the bar's chord on an offbeat rhythm, the fourth bar pushing
 *   acid  a busy sixteenth line with accents, slides and octave jumps
 *   arp   the chord's tones in a repeating figure, every sixteenth or every eighth
 *   riff  short eighth-note stabs on the root, fifth and octave, the fourth bar climbing
 */
function leadLine(rng, style, scale, base, prog) {
  const bars = prog.map((c) => near(scale, c));
  const tone = (chord, d) => noteName(degree(scale, base, chord + d));
  if (style === 'stab') {
    const r = pick(rng, STABS);
    const last = pick(rng, STABS);
    return bars.map((chord, bar) => [...(bar === 3 ? last : r)].map((ch, i) => (ch === 'x' ? chordOf(scale, base, chord) + (i % 4 === 0 ? '' : "'") : '.')).join(' ')).join('   ');
  }
  if (style === 'arp') {
    const fig = pick(rng, ARPS);
    const every = rng() < 0.6 ? 1 : 2;
    const deg = [0, 2, 4, 7, 9];
    return bars.map((chord) => Array.from({ length: 16 }, (_, i) => (i % every ? '.' : tone(chord, deg[fig[(i / every) % fig.length]]) + (i % 4 === 0 ? '!' : ''))).join(' ')).join('   ');
  }
  if (style === 'riff') {
    const shape = Array.from({ length: 8 }, () => pick(rng, [0, 0, 0, 4, 7, null]));
    return bars.map((chord, bar) => Array.from({ length: 16 }, (_, i) => {
      if (i % 2) return '.';
      const d = shape[i / 2];
      if (d == null) return '.';
      return tone(chord, d + (bar === 3 && i >= 8 ? 2 : 0)) + (i % 8 === 0 ? '!' : '');
    }).join(' ')).join('   ');
  }
  if (style === 'acid') {
    const mask = euclid(16, 9 + Math.floor(rng() * 4), Math.floor(rng() * 4));
    let walk = 0;
    const moves = mask.map((on, i) => {
      if (!on) return null;
      const r = rng();
      walk = i === 0 || r < 0.3 ? 0 : r < 0.6 ? walk + 1 : r < 0.85 ? walk - 1 : Math.floor(rng() * 7) - 2;
      walk = Math.max(-2, Math.min(7, walk));
      return { d: walk + (rng() < 0.15 ? 7 : 0), mod: r > 0.8 ? '!' : r < 0.15 ? "'" : '', tie: rng() < 0.3 };
    });
    return bars.map((chord, bar) => moves.map((m, i) => {
      if (!m) return i > 0 && moves[i - 1]?.tie ? '_' : '.';
      return tone(chord, m.d + (bar === 3 && i >= 8 ? 2 : 0)) + m.mod;
    }).join(' ')).join('   ');
  }
  // hook: call, call, call, answer
  const motif = (rhythm, home) => {
    const hits = [...rhythm].map((ch, i) => (ch === 'x' ? i : -1)).filter((i) => i >= 0);
    const tones = [0, 2, 4, 7, 4, 2];
    let at = Math.floor(rng() * 3);
    const out = Array(16).fill(null);
    hits.forEach((i, k) => {
      const r = rng();
      at = r < 0.5 ? at + 1 : r < 0.8 ? at - 1 : at;
      at = Math.max(0, Math.min(tones.length - 1, at));
      // a chord tone, now and then the scale note beside it
      out[i] = tones[at] + (rng() < 0.2 ? 1 : 0);
      if (home && k === hits.length - 1) out[i] = 0;
    });
    return out;
  };
  const call = motif(pick(rng, HOOKS), false);
  const answer = motif(pick(rng, HOOKS), true);
  return bars.map((chord, bar) => (bar === 3 ? answer : call).map((d, i) => (d == null ? '.' : tone(chord, d) + (i % 4 === 0 ? '!' : ''))).join(' ')).join('   ');
}

function padLine(scale, base, prog) {
  return prog.map((c) => hold([0, 2, 4].map((k) => noteName(degree(scale, base + 12, c + k))).join('+'))).join('   ');
}

/** The key, mode and tempo of the episode after `prev`: a fifth up or down now and then, the tempo on a slow wave. */
function nextKey(rng, prev, seconds) {
  const move = rng();
  const root = prev ? (prev.root + (move < 0.45 ? 0 : move < 0.75 ? 7 : 5)) % 12 : Math.floor(rng() * 12);
  // the tempo rises and falls over three hours, between 118 and 130
  const bpm = Math.round(124 + 6 * Math.sin((2 * Math.PI * seconds) / (3 * 3600)));
  return { root, bpm };
}

// Build the voices by role before writing notes. A sync lead can play a
// riff or an arpeggio, and a granular pad stays a pad through every mix.
function umbraTracks(id) {
  const { sounds } = KITS.find((kit) => kit.id === id);
  const track = (name, role, amp, pan = 0, lfos) => {
    const { machine, params, mix } = sounds[role];
    return [name, machine, { amp, pan, ...mix }, params, lfos];
  };
  return [
    track('KICK', 'kick', 0.92), track('CLAP', 'clap', 0.46),
    track('C.HAT', 'hat', 0.24, 0.14), track('O.HAT', 'ohat', 0.22, -0.14),
    track('PERC', 'perc', 0.24, -0.21), track('BASS', 'bass', 0.6),
    track('LEAD', 'lead', 0.3, 0.06, [{ dest: 'cutoff', wave: 0, rate: 128, depth: 0.23 }]),
    track('PAD', 'pad', 0.24, 0, [{ dest: 'shape', wave: 0, rate: 256, depth: 0.26 }]),
  ];
}

export function buildUmbra(seed) {
  return buildInfinity(seed, null, UMBRA_NAME);
}

/**
 * One episode of INFINITY. `prev` is the episode before (its project's `infinity` field), so the
 * set keeps a thread through it; without it the set starts. `seed` makes it repeatable.
 * `want` fixes some of the choices for a song of its own (see song-dice.js): name, flavor, bpm, swing,
 * drums { clap, chat, ohat, perc }, kick [bar, fourth bar], bass, form and moves.
 */
export function buildInfinity(seed = Math.floor(Math.random() * 2 ** 31), prev = null, channel = prev?.channel ?? INFINITY_NAME, want = {}) {
  const rng = seeded(seed);
  const episode = prev ? prev.episode + 1 : 0;
  const seconds = prev ? prev.seconds + prev.length : 0;
  const umbra = channel === UMBRA_NAME;
  const flavors = umbra ? ['melodic', 'techno', 'ebm'] : Object.keys(FLAVORS);
  const flavor = want.flavor ?? (umbra && !prev ? 'melodic' : prev && rng() < 0.5 ? prev.flavor : pick(rng, flavors));
  const { root, bpm: wave } = nextKey(rng, prev, seconds);
  const bpm = want.bpm ?? wave;
  const mode = pick(rng, FLAVORS[flavor].modes);
  const scaleIdx = SCALES.findIndex(([name]) => name === MODES[mode]);
  const scale = SCALES[scaleIdx][1];
  const prog = pick(rng, PROGRESSIONS);
  const bassBase = 36 + (root > 5 ? root - 12 : root); // between f#1 and f2
  const leadBase = 60 + root;
  const drums = want.drums ?? pick(rng, DRUMS[flavor]);
  const bassPat = want.bass ?? pick(rng, BASS[flavor]);
  const bassFill = flavor !== 'ebm' && rng() < 0.5 ? pick(rng, BASS_FILLS) : bassPat;
  const percHits = pick(rng, [3, 5, 5, 7]);
  const perc = drums.perc ?? euclid(16, percHits, 1 + Math.floor(rng() * 3)).map((on, i) => (on ? (i % 4 === 2 ? 'x' : 'o') : '.')).join('');

  const bass = prog.map((c, bar) => bassBar(bar === 3 ? bassFill : bassPat, scale, bassBase, c)).join('   ');
  // the peak's bass answers in the other register now and then
  const bass2 = prog.map((c, bar) => bassBar(bar === 3 ? pick(rng, BASS_FILLS) : bassPat, scale, bassBase, c)).join('   ');
  const style = FLAVORS[flavor];
  const voice = pick(rng, style.voices);
  const chords = voice === 'stab';
  const leadStyle = chords ? 'stab' : style.lead === 'stab' ? 'hook' : style.lead;
  const lead = leadLine(rng, leadStyle, scale, leadBase - (leadStyle === 'acid' || leadStyle === 'riff' ? 12 : 0), prog);
  const lead2 = leadLine(rng, leadStyle, scale, leadBase - (leadStyle === 'acid' || leadStyle === 'riff' ? 12 : 0), prog);
  const palette = umbra && (!prev ? 'umbra-ii-grain'
    : pick(rng, ['umbra-ii-grain', 'umbra-ii-sync', 'umbra-ii'].filter((id) => id !== prev.palette)));
  const drums808 = !umbra && !want.flavor && flavor !== 'techno' && rng() < 0.25;
  const kit = umbra ? umbraTracks(palette) : [...(drums808 ? KIT_808 : style.kit.slice(0, 5)), ...style.kit.slice(5, 6), LEADS[voice], style.kit[6]];
  kit[0] = vary(rng, kit[0]);
  kit[6] = vary(rng, kit[6]);
  const pad = padLine(scale, leadBase - 24, prog);
  const kick = kickLine(want.kick ?? pick(rng, KICKS));
  const groove = [line('kick', kick), line('clap', `${drums.clap}   ${drums.clap}   ${drums.clap}   ${drums.clap.slice(0, -1)}o`), line('chat', drums.chat), line('ohat', drums.ohat), line('perc', perc)];

  const project = buildSong({
    name: want.name ?? channel,
    bpm,
    swing: want.swing ?? FLAVORS[flavor].swing,
    moves: want.moves,
    tracks: kit,
    master: { duck: 0.6, duckRelease: 0.2, revSize: 0.75, dlyFb: 0.5 },
    parts: {
      INTRO: { len: 64, text: [line('kick', kick), line('chat', drums.chat), line('perc', perc), line('pad', pad)].join('\n'), locks: { pad: { cutoff: 700 } } },
      GROOVE: { len: 64, text: [...groove, line('bass', bass)].join('\n') },
      BUILD: {
        len: 64,
        text: [
          line('kick', 'x... x... x... x...   x... x... x... x...   x... x... x... x...   x... x... x.x. xxxx'),
          line('clap', '.... x... .... x...   .... x... .... x...   x.x. x.x. x.x. x.x.   xxxx xxxx xxxx XXXX'),
          line('chat', 'xxxx'), line('bass', bass), line('lead', lead), line('pad', pad),
        ].join('\n'),
        locks: chords || leadStyle === 'acid' ? { lead: { cutoff: leadStyle === 'acid' ? 800 : 2500 } } : {},
      },
      DROP: { len: 64, text: [...groove, line('bass', bass), line('lead', lead), line('pad', pad)].join('\n') },
      PEAK: { len: 64, text: [...groove, line('bass', bass2), line('lead', lead2), line('pad', pad)].join('\n') },
      BREAK: { len: 64, text: [line('perc', '...x .... ..x. ....'), line('lead', lead), line('pad', pad)].join('\n'), locks: { lead: { amp: 0.2 } } },
      FILL: { text: [line('kick', 'x... x... x.x. xxxx'), line('clap', '.... x... x.x. XXXX'), line('chat', 'xxxx xxxx xxxx xxxx')].join('\n') },
      OUTRO: { len: 64, text: [line('kick', kick), line('chat', drums.chat), line('perc', perc), line('bass', bass)].join('\n') },
    },
    fill: 'FILL',
    song: [['INTRO', 1]],
  });
  // every form but SHORT CUT: an episode should have time to settle before the next mix
  project.song = buildForm(project, want.form ?? pick(rng, FORMS.filter((f) => f.id !== 'short')).id);

  // G on the hats, percussion, bass and lead: they drift a little each time they come round (the
  // way Infinite DJ's Mutation did), and keep being pulled back towards what they started as.
  // The bass drifts least and only within its own octave, so it stays under the chords.
  const lowest = (ti) => Math.min(...project.parts.flatMap((p) => p.tracks[ti].flatMap((s) => s?.notes ?? [])));
  const gen = (amount, extra = {}) => ({ on: true, hits: 4, rot: 0, seed: 0, range: 14, scale: scaleIdx, root: root + 1, amount, ...extra });
  project.tracks[2].gen = gen(0.35);
  project.tracks[4].gen = gen(0.35);
  project.tracks[5].gen = gen(0.15, { low: lowest(5), range: 12 });
  project.tracks[6].gen = gen(0.25, { low: lowest(6) });

  const length = (chainBars(project, project.song) * 4 * 60) / bpm;
  project.infinity = { episode, seconds, length, seed, root, mode, bpm, flavor, voice, drums808 };
  if (umbra) Object.assign(project.infinity, { channel, palette, voice: kit[6][1] });
  return project;
}

/** A short line about an episode: "INFINITY 3 · ACID · F MINOR · 126". */
export function infinityLabel(info) {
  const key = noteName(info.root + 12).replace(/\d+$/, '').toUpperCase();
  return `${info.channel ?? INFINITY_NAME} ${info.episode + 1} · ${FLAVORS[info.flavor].label}${info.drums808 ? ' 808' : ''} · ${key} ${MODES[info.mode]} · ${info.bpm}`;
}

/** Renaming a generated project makes it an ordinary song. */
export function infinityContinues(project) {
  const info = project?.infinity;
  const channel = info?.channel ?? INFINITY_NAME;
  return !!info && [INFINITY_NAME, UMBRA_NAME].includes(channel) && project.name === channel;
}

export function infinityNext(project, seed) {
  if (!infinityContinues(project)) return null;
  const next = buildInfinity(seed, project.infinity);
  const kit = project.kit && KITS.find((k) => k.name === project.kit.name);
  if (kit) applyKit(next, kit);
  return next;
}
