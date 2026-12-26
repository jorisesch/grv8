// DICE for a whole part: every track gets a new pattern at once. The tracks share one row of chords and
// each plays its own job (kick, hats, bass, chords, lead), so what comes out sounds like one idea. All of
// it is ordinary steps, to be edited, saved or undone like any other.

import { trackRole } from './dj.js';
import { SCALES, setSongKey } from './gen.js';
import { keyOf, pc } from './key.js';
import { MACHINES } from './machines.js';
import { ARP_WAYS, euclid } from './patterns.js';
import { trackLen } from './project.js';

// one bar as sixteen characters: X loud, x normal, o quiet
const VEL = { X: 1, x: 0.8, o: 0.45 };
const grid = (text) => [...text.replaceAll(' ', '')].map((c) => VEL[c] ?? 0);

const KICKS = ['X... x... X... x...', 'X... x... X... x...', 'X... x... X... x.o.', 'X... x..o X... x...', 'X... x... X..o x...'];
const BROKEN_KICKS = ['X... ...x ..x. ....', 'X..x ..x. ..x. ....', 'X... ..x. X... ....', 'X.x. .... ..x. ...o', 'X..x .... ..x. ..x.', 'X... .... ..X. .x..'];
const KICK_ENDS = ['X... x... X... x.xx', 'X... x... X... ....', 'X... x... X.x. x.x.'];
const CLAPS = ['.... X... .... X...', '.... X... .... X...', '.... X... .... X..o', '.... X..o .... X...', '.... X... ..o. X...'];
const CLAP_ENDS = ['.... X... .... X.xx', '.... X... ...x X.x.', '.... X... .... Xoxx'];
const HATS = ['xoxo xoxo xoxo xoxX', 'oxXx oxXx oxXx oxXx', 'x.x. x.x. x.x. x.xx', 'x.xx x.xx x.xx x.xx', '.xox .xox .xox .xxx', 'xxox xxox xxox xxoX', 'o.xo o.xo o.xo oxxo'];
const OPEN_HATS = ['..x. ..x. ..x. ..x.', '..x. ..x. ..x. ..x.', '..x. ..x. ..x. .xx.', '.... ..x. .... ..x.', '..x. .... ..x. ...x'];
const PERCS = ['...x ..x. ...x ....', '..x. ...x .... x.o.', 'x..x ..x. x..x ..x.', '.... ..xo .... .x.o', '.x.. x... .x.. x.o.', '...o ..x. .o.. x..x'];
const BASSES = ['..x. ..x. ..x. ..x.', '..xo ..xo ..xo ..xo', '.oxo .oxo .oxo .oxo', 'x..x ..x. x..x ..x.', 'x..x ..x. ..x. x...', '..x. x..x ..x. ..xx', 'x.xo x.xo x.xo x.xo', '...x ..x. .x.. x.x.'];
const ACIDS = ['x.xx x.x. xxxo x.xX', 'xxox .xxo xx.x oxxX', 'x..x xox. x.xx .xox', 'xoxX ox.x xoXo xx.x'];
const CHORDS = ['..x. ..x. ..x. ..x.', '..x. .... ..x. .x..', 'x..x ..x. .... ....', '...x ..x. .... x...', 'x..x ..x. .x.. x.x.', '.... ..x. ..o. ....', '..x. x... ..x. .o..'];
const LEADS = ['x..x ..x. x... ..x.', 'x.x. ..x. x.x. ....', '..x. x..x ..x. x...', 'x... ..x. ...x ..x.', 'x..x ..x. ..o. x.x.', 'x.xo .x.. x... ....', '.... x.x. ..x. x..o'];
const VOICES = ['x... .... .... ....', '.... .... x... ..x.', '.... x... .... ....', '...x ..x. .... ....'];
const ARPS = ['xoxo xoxo xoxo xoxo', 'x.xx .xx. x.xx .xx.', 'x..x ..x. x..x ..x.', '.xxo .xxo .xxo .xxo', 'xxox xoxx oxxo xxox'];

// chords as places in the scale, by how many bars go round. No diminished chord among them.
const MINOR_ROWS = {
  1: [[0]],
  2: [[0, 5], [0, 6], [0, 3], [0, 2], [0, 0]],
  3: [[0, 5, 6], [0, 3, 6]],
  4: [[0, 5, 2, 6], [0, 6, 5, 6], [0, 3, 5, 6], [0, 0, 5, 6], [0, 2, 5, 6], [0, 5, 3, 4], [0, 0, 3, 5]],
};
const MAJOR_ROWS = {
  1: [[0]],
  2: [[0, 3], [0, 5], [0, 4], [0, 0]],
  3: [[0, 3, 4], [0, 5, 3]],
  4: [[0, 4, 5, 3], [0, 5, 3, 4], [0, 3, 0, 4], [0, 0, 3, 4]],
};
const MINOR = SCALES[0][1];
const MAJOR = SCALES[1][1];

/**
 * Rolls the dice for a part and writes what comes out into it. Returns the numbers of the tracks that got
 * a new pattern. A song whose only notes stand in this part keeps its key as well, or it would wander off
 * with every roll.
 */
export function dicePart(project, part, rng = Math.random) {
  const rolled = rollPart(project, part, rng);
  const pitched = (ti) => project.tracks[ti].pitched && project.tracks[ti].machine !== 'smp';
  const elsewhere = project.parts.some((p) => p !== part && p.tracks.some((row, ti) => pitched(ti) && row.some(Boolean)));
  if (!project.key && !elsewhere && rolled.some(([ti]) => pitched(ti))) setSongKey(project, { root: homeOf(project), scale: 0 });
  for (const [ti, row] of rolled) {
    if (pitched(ti)) keepSweep(part.tracks[ti], row);
    part.tracks[ti] = row;
    delete part.home?.[ti]; // a track with GEN on goes on from here
  }
  return rolled.map(([ti]) => ti);
}

/** A filter sweep or a pan written into the steps goes on under the new notes: each takes what the step before it had. */
function keepSweep(old, row) {
  for (const key of ['cutoff', 'pan']) {
    let now = old.find((s) => s?.locks?.[key] != null)?.locks[key];
    if (now == null) continue;
    row.forEach((s, i) => {
      now = old[i]?.locks?.[key] ?? now;
      if (s) s.locks = { ...s.locks, [key]: now };
    });
  }
}

/** The root of a song read as minor; one without notes yet takes it from its first melodic track. */
function homeOf(project) {
  return keyOf(project)?.minor ?? pc(project.tracks.find((t) => t.pitched && t.machine !== 'smp')?.baseNote ?? 45);
}

/** What a track does in a roll, or null for one that is left alone: risers, crashes and samples stay where they were put. */
export function rollRole(track) {
  const { machine, name } = track;
  if (track.keep || machine === 'smp') return null;
  const m = MACHINES[machine];
  if (!m?.pitched) {
    const kind = m?.role ?? machine;
    if (kind === 'kick') return 'kick';
    if (kind === 'clap' || kind === 'snare') return /ghost|ghst/i.test(name) ? 'perc' : 'clap';
    if (kind === 'hat') return /^o|open|ride/i.test(name) || (track.params?.decay ?? 0) >= 0.12 ? 'open' : 'hat';
    return kind === 'perc' || kind === 'tom' ? 'perc' : null;
  }
  if (machine === 'acid') return 'acid';
  if (trackRole(track) === 'bass') return 'bass';
  if (machine === 'vox') return 'voice';
  if (/arp|seq/i.test(name)) return 'arp';
  if (/lead|hook|bell|pluck/i.test(name)) return 'lead';
  if (machine === 'pad' || m.role === 'pad' || /pad|choir|drone/i.test(name)) return 'pad';
  if (machine === 'stab' || /chord|stab|key|piano|organ|dub|chop/i.test(name)) return 'chords';
  return 'lead';
}

const median = (list) => [...list].sort((a, b) => a - b)[list.length >> 1];

/**
 * Where a track plays: its base note, moved by whole octaves to where its notes are here, else in the rest
 * of the song. Whole octaves, so that a track rolled many times doesn't wander off up or down.
 */
function register(project, part, ti, role) {
  const of = (p) => p.tracks[ti].flatMap((s) => s?.notes ?? []);
  const here = of(part);
  const notes = here.length ? here : project.parts.flatMap(of);
  const base = project.tracks[ti].baseNote ?? 48;
  if (!notes.length) return base;
  const now = LOW.includes(role) ? Math.min(...notes) : median(notes);
  return base + 12 * Math.round((now - base) / 12);
}
const LOW = ['bass', 'acid', 'arp']; // these build up from their lowest note, the others around their middle

/** The octave of pitch class `p` that is nearest to `at`. */
const near = (p, at) => at + ((((p - at) % 12) + 18) % 12) - 6;

/** The chord of the scale that fits best what the tracks that stay play in each bar: a row of chords made to measure. */
function heard(project, part, staying, bars, chordAt, degrees) {
  const weight = Array.from({ length: bars }, () => Array(12).fill(0));
  for (const ti of staying) {
    const up = Math.round(project.tracks[ti].mix?.transpose ?? 0);
    const len = trackLen(part, ti);
    for (let i = 0; i < part.length; i++) {
      const s = part.tracks[ti][i % len];
      for (const n of s?.notes ?? []) weight[Math.floor(i / 16) % bars][pc(n + up)] += s.len ?? 1;
    }
  }
  if (!weight.some((w) => w.some(Boolean))) return null;
  return weight.map((w) => {
    const fit = (d) => { const c = chordAt(d); return c.reduce((sum, p) => sum + w[p], 0) + w[c[0]] * 0.5 - d * 0.001; };
    return degrees.reduce((a, b) => (fit(b) > fit(a) ? b : a));
  });
}

/**
 * New patterns for the part, as [track number, its steps]. A track that is empty here but plays elsewhere
 * in the song stays empty, so an intro stays an intro; in a part without any steps everything joins in.
 */
export function rollPart(project, part, rng = Math.random) {
  const pick = (list) => list[Math.floor(rng() * list.length)];
  const roles = project.tracks.map(rollRole);
  const plays = (p, ti) => p.tracks[ti].some(Boolean);
  const blank = !roles.some((r, ti) => r && plays(part, ti));
  const rolled = roles.flatMap((r, ti) => (r && (blank || plays(part, ti) || !project.parts.some((p) => plays(p, ti))) ? [ti] : []));

  // the key, and a row of chords that is never longer than the shortest melodic track
  const scale = SCALES[project.key?.scale]?.[1] ?? MINOR;
  const seven = scale.length === 7 ? scale : scale.includes(4) && !scale.includes(3) ? MAJOR : MINOR;
  const root = homeOf(project);
  const chordAt = (d) => [0, 2, 4].map((k) => pc(root + seven[(d + k) % 7]));
  const bars = Math.min(4, part.length / 16, ...rolled.filter((ti) => project.tracks[ti].pitched).map((ti) => trackLen(part, ti) / 16));
  const all = seven.includes(4) ? MAJOR_ROWS : MINOR_ROWS;
  const rows = all[bars];
  const staying = project.tracks.flatMap((t, ti) => (t.pitched && t.machine !== 'smp' && !rolled.includes(ti) ? [ti] : []));
  const row = heard(project, part, staying, bars, chordAt, [...new Set(all[4].flat())]) ?? pick(rows);
  const chords = row.map(chordAt);

  return rolled.map((ti) => {
    const track = project.tracks[ti];
    const len = trackLen(part, ti);
    const count = len / 16;
    const up = Math.round(track.mix?.transpose ?? 0);
    const out = new Array(part.length).fill(null);
    const at = register(project, part, ti, roles[ti]);
    const put = (i, vel, notes = null, long = 1) => {
      if (i < len) out[i] = { vel, prob: 1, len: Math.min(long, len - i), ...(notes ? { notes: notes.map((n) => n - up) } : {}) };
    };
    const hits = (text, bar, each) => {
      const g = Array.isArray(text) ? text : grid(text);
      const on = g.flatMap((v, k) => (v ? [k] : []));
      on.forEach((k, n) => each(bar * 16 + k, g[k], n, (on[n + 1] ?? 16 + on[0]) - k, k));
    };
    const drum = (text, end = text) => { for (let b = 0; b < count; b++) hits(count > 1 && b === count - 1 ? end : text, b, (i, v) => put(i, v)); };
    const old = part.tracks[ti];

    switch (roles[ti]) {
      case 'kick': {
        // four on the floor stays that; a broken beat stays broken
        const straight = !plays(part, ti) || [0, 4, 8, 12].every((k) => old[k]);
        if (straight) drum(pick(KICKS), rng() < 0.4 ? pick(KICK_ENDS) : undefined);
        else { const a = pick(BROKEN_KICKS); drum(a, rng() < 0.5 ? pick(BROKEN_KICKS) : a); }
        break;
      }
      case 'clap': {
        const half = plays(part, ti) && old[8] && !old[4] && !old[12]; // half time keeps its one backbeat
        if (half) drum(pick(['.... .... X... ....', '.... .... X... ..o.', '...o .... X... ....']));
        else drum(pick(CLAPS), rng() < 0.4 ? pick(CLAP_ENDS) : undefined);
        break;
      }
      case 'hat': drum(pick(HATS), rng() < 0.4 ? pick(HATS) : undefined); break;
      case 'open': drum(pick(OPEN_HATS)); break;
      case 'perc': {
        const e = euclid(16, 3 + Math.floor(rng() * 4), 1 + Math.floor(rng() * 3)).map((on, k) => (on ? (k % 3 ? 0.8 : 0.45) : 0));
        const a = rng() < 0.4 ? e : pick(PERCS);
        drum(a, rng() < 0.3 ? pick(PERCS) : a);
        break;
      }
      case 'bass': {
        const g = pick(BASSES);
        const moves = Array.from({ length: 16 }, rng); // the same moves in every bar, over that bar's chord
        for (let b = 0; b < count; b++) {
          const c = chords[b % bars];
          const low = near(c[0], at);
          hits(g, b, (i, v, n, gap) => {
            const m = moves[n];
            put(i, v, [n === 0 || m < 0.62 ? low : m < 0.82 ? low + 12 : near(c[2], low + 6)], gap > 2 && m < 0.5 ? 2 : 1);
          });
        }
        break;
      }
      case 'acid': {
        const g = pick(ACIDS);
        const moves = Array.from({ length: 16 }, () => [rng(), rng()]);
        for (let b = 0; b < count; b++) {
          const c = chords[b % bars];
          const low = near(c[0], at);
          hits(g, b, (i, v, n, gap) => {
            const [m, slide] = moves[n];
            const note = n === 0 || m < 0.45 ? low : m < 0.65 ? low + 12 : m < 0.8 ? near(c[1], low + 6) : near(c[2], low + 6);
            put(i, v, [note], gap === 1 && slide < 0.35 ? 2 : 1); // two long and reaching the next note: a slide
          });
        }
        break;
      }
      case 'pad': {
        const gated = rng() < 0.25;
        for (let b = 0; b < count; b++) {
          const notes = chords[b % bars].map((p) => near(p, at)).sort((x, y) => x - y);
          if (gated) hits('x... ..x. .... x...', b, (i, v, n, gap) => put(i, v, notes, gap));
          else put(b * 16, 0.8, notes, 16);
        }
        break;
      }
      case 'chords': {
        const g = pick(CHORDS);
        // a track that always played single notes keeps doing that
        const all = project.parts.flatMap((p) => p.tracks[ti].filter((s) => s?.notes));
        const single = all.length > 0 && all.every((s) => s.notes.length === 1);
        for (let b = 0; b < count; b++) {
          const c = chords[b % bars];
          const notes = c.map((p) => near(p, at)).sort((x, y) => x - y);
          hits(g, b, (i, v, n) => put(i, v, single ? [near(c[n % 3], at)] : notes));
        }
        break;
      }
      case 'arp': {
        // one that is written as held chords with ARP stays that way
        if (old.some((s) => s?.arp)) {
          const arp = pick(ARP_WAYS.slice(1))[0];
          for (let b = 0; b < count; b++) {
            const c = chords[b % bars];
            const first = near(c[0], at);
            put(b * 16, 0.8, [first, first + pc(c[1] - c[0]), first + pc(c[2] - c[0])], 16);
            out[b * 16].arp = arp;
          }
          break;
        }
        const g = pick(ARPS);
        const way = pick([[0, 1, 2, 3], [0, 1, 2, 3, 2, 1], [0, 2, 1, 3], [3, 2, 1, 0], [0, 3, 1, 2, 3]]);
        for (let b = 0; b < count; b++) {
          const c = chords[b % bars];
          const first = near(c[0], at);
          const ladder = [first, first + pc(c[1] - c[0]), first + pc(c[2] - c[0]), first + 12];
          hits(g, b, (i, v, n) => put(i, v, [ladder[way[n % way.length]]]));
        }
        break;
      }
      default: { // lead, voice
        // a phrase of one bar that comes back, with another ending every second bar
        const g = pick(roles[ti] === 'voice' ? VOICES : LEADS);
        const other = rng() < 0.5 ? g : pick(roles[ti] === 'voice' ? VOICES : LEADS);
        const pool = [];
        for (let n = at - 6; n <= at + 5; n++) if (scale.includes(pc(n - root))) pool.push(n);
        const moves = Array.from({ length: 32 }, rng);
        const start = Math.floor(pool.length * (0.35 + 0.3 * rng()));
        for (let b = 0; b < count; b++) {
          const turn = b % 2 === 1;
          const c = chords[b % bars];
          let w = start;
          hits(turn ? other : g, b, (i, v, n, gap, k) => {
            const m = moves[n + (turn && n > 1 ? 16 : 0)];
            if (n) w += m < 0.35 ? 1 : m < 0.7 ? -1 : m < 0.82 ? 2 : m < 0.94 ? -2 : 0;
            w = Math.max(0, Math.min(pool.length - 1, w));
            // on the beat, and on the first note, a note of the chord
            const inChord = n === 0 || k % 4 === 0;
            const note = inChord ? pool.filter((x) => c.includes(pc(x))).reduce((a, x) => (Math.abs(x - pool[w]) < Math.abs(a - pool[w]) ? x : a), pool[w] + 99) : pool[w];
            put(i, v, [note > pool.at(-1) ? pool[w] : note], Math.min(gap, 3));
          });
        }
      }
    }
    return [ti, out];
  });
}
