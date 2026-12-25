// Live-code notation for a part. One line per track, one token per step:
//
//   @len 16
//   kick:  x... x... x... x...        drum chars: x hit, X accent, o ghost, . rest
//   chat:  ..x? ..x. ..x. ..xX        a ? after a hit makes it 50% likely
//   bass:  . a1 . a1  . a1 . c2       notes: c4, f#2, eb3, accent a1!, ghost a1'
//   pad:   a3+c4+e4 _ _ _  . . . .    chords join with +, _ holds the previous step
//
// A line shorter than the part repeats to fill it, so `kick: x...` is four on
// the floor. Tracks are named by their name (lowercase, letters and digits
// only) or by number 1-8. Lines starting with // or # are comments.
// Parameter locks set on the grid are kept when a step stays on.

const NOTE_NAMES = ['c', 'c#', 'd', 'd#', 'e', 'f', 'f#', 'g', 'g#', 'a', 'a#', 'b'];
const FLATS = { db: 'c#', eb: 'd#', gb: 'f#', ab: 'g#', bb: 'a#' };

export const VEL = { hit: 0.8, accent: 1, ghost: 0.45 };

export function trackSlug(track) {
  return track.name.toLowerCase().replace(/[^a-z0-9]/g, '');
}

export function noteName(n) {
  return NOTE_NAMES[((n % 12) + 12) % 12] + (Math.floor(n / 12) - 1);
}

export function parseNote(s) {
  const m = /^([a-g])([#b]?)(-?\d)$/i.exec(s);
  if (!m) return null;
  let name = (m[1] + m[2]).toLowerCase();
  name = FLATS[name] ?? name;
  const idx = NOTE_NAMES.indexOf(name);
  if (idx < 0) return null; // e.g. "cb"/"fb": not supported
  return idx + (parseInt(m[3], 10) + 1) * 12;
}

/** Splits one track line into step tokens. */
export function tokenize(body, pitched) {
  const out = [];
  for (const word of body.trim().split(/\s+/).filter(Boolean)) {
    if (/^[xXo.\-~_?]+$/.test(word) && !(pitched && /^[a-g]/i.test(word))) {
      for (const ch of word) {
        if (ch === '?') {
          const prev = out[out.length - 1];
          if (prev && typeof prev === 'object') prev.prob = 0.5;
        } else if (ch === '_') out.push('tie');
        else if ('.-~'.includes(ch)) out.push(null);
        else out.push({ vel: ch === 'X' ? VEL.accent : ch === 'o' ? VEL.ghost : VEL.hit, prob: 1 });
      }
      continue;
    }
    const m = /^([a-g#0-9+\-]+?)([!?']*)$/i.exec(word);
    const notes = m ? m[1].split('+').map(parseNote) : [null];
    if (notes.some((n) => n == null)) throw new Error(`can't read "${word}"`);
    const mods = m[2];
    out.push({
      notes,
      vel: mods.includes('!') ? VEL.accent : mods.includes("'") ? VEL.ghost : VEL.hit,
      prob: mods.includes('?') ? 0.5 : 1,
    });
  }
  return out;
}

/** Every track is one to four bars of 16 steps, so any length goes up to the next of those. */
export const wholeBars = (len) => Math.max(1, Math.min(4, Math.ceil(len / 16))) * 16;

/**
 * Parses notation into { length, tracks: { [trackIndex]: steps[] } }.
 * Only tracks named in the text are returned; `prev` (the part's current
 * steps) supplies parameter locks for steps that stay on.
 */
export function parsePart(text, tracks, prev = null, defaultLength = 16) {
  const lookup = new Map();
  tracks.forEach((t, i) => { lookup.set(trackSlug(t), i); lookup.set(String(i + 1), i); });
  let length = null;
  const lines = [];
  text.split('\n').forEach((raw, lineNo) => {
    const line = raw.replace(/\/\/.*$/, '').trim();
    if (!line || line.startsWith('#')) return;
    const len = /^@len\s+(\d+)$/i.exec(line);
    if (len) { length = wholeBars(parseInt(len[1], 10)); return; }
    const m = /^([\w.]+)\s*[:|]\s*(.*)$/.exec(line);
    if (!m) throw new Error(`line ${lineNo + 1}: expected "track: steps"`);
    const key = m[1].toLowerCase().replace(/[^a-z0-9]/g, '');
    const ti = lookup.get(key);
    if (ti == null) throw new Error(`line ${lineNo + 1}: no track called "${m[1]}"`);
    try {
      lines.push([ti, tokenize(m[2], tracks[ti].pitched)]);
    } catch (e) {
      throw new Error(`line ${lineNo + 1}: ${e.message}`);
    }
  });
  if (length == null) length = wholeBars(Math.max(defaultLength, ...lines.map(([, t]) => t.length)));
  const result = {};
  for (const [ti, toks] of lines) result[ti] = stepsOf(toks, length, tracks[ti], prev?.[ti]);
  return { length, tracks: result };
}

/** Tokens as `length` steps; fewer of them go round. Locks are kept from `prev` for steps that stay on. */
function stepsOf(toks, length, track, prev = null) {
  const steps = new Array(length).fill(null);
  let last = null;
  for (let i = 0; i < length; i++) {
    const tok = toks.length ? toks[i % toks.length] : null;
    if (tok === 'tie') {
      if (last) last.len += 1;
      continue;
    }
    last = null;
    if (!tok) continue;
    const step = { vel: tok.vel, prob: tok.prob, len: 1 };
    if (tok.notes) step.notes = tok.notes;
    else if (track.pitched) step.notes = [track.baseNote ?? 48];
    const old = prev?.[i];
    if (old?.locks) step.locks = { ...old.locks };
    steps[i] = step;
    last = step;
  }
  return steps;
}

/**
 * Parses one track written as in printTrack: every line is a bar of 16 steps, a shorter line goes
 * round until its bar is full. As many bars as lines, so the text is also the length.
 */
export function parseTrack(text, track, prev = null) {
  const toks = [];
  text.split('\n').forEach((raw, lineNo) => {
    const line = raw.replace(/\/\/.*$/, '').trim();
    if (!line || line.startsWith('#')) return;
    let row;
    try { row = tokenize(line.replace(/^\w+\s*[:|]/, ''), track.pitched); } catch (e) { throw new Error(`line ${lineNo + 1}: ${e.message}`); }
    const long = wholeBars(row.length);
    for (let i = 0; i < long; i++) toks.push(row.length ? row[i % row.length] : null);
  });
  if (toks.length > 64) throw new Error('a track is 64 steps at most: four lines of 16');
  return stepsOf(toks, wholeBars(toks.length), track, prev);
}

/** The steps of a track as words, `length` of them: a track shorter than that goes round. */
function wordsOf(part, t, ti, length) {
  const steps = part.tracks[ti] ?? [];
  const tl = Math.max(1, Math.min(part.lens?.[ti] ?? part.length, part.length));
  const toks = [];
  let hold = 0;
  for (let i = 0; i < length; i++) {
    const s = steps[i % tl];
    if (hold > 0 && !s) { toks.push('_'); hold--; continue; }
    hold = 0;
    if (!s) { toks.push('.'); continue; }
    if (t.pitched) {
      const mod = (s.vel >= VEL.accent ? '!' : s.vel <= VEL.ghost ? "'" : '') + (s.prob < 1 ? '?' : '');
      toks.push((s.notes ?? [t.baseNote ?? 48]).map(noteName).join('+') + mod);
    } else {
      toks.push((s.vel >= VEL.accent ? 'X' : s.vel <= VEL.ghost ? 'o' : 'x') + (s.prob < 1 ? '?' : ''));
    }
    hold = (s.len ?? 1) - 1;
  }
  return toks;
}

/** Words in fours: drum hits run together, notes stand apart. */
function inFours(toks, pitched) {
  const groups = [];
  for (let i = 0; i < toks.length; i += 4) groups.push(toks.slice(i, i + 4).join(pitched ? ' ' : ''));
  return groups.join(pitched ? '   ' : ' ');
}

/** Prints one track: a line for every sixteen steps, starting with the number of its first step. */
export function printTrack(part, t, ti) {
  const toks = wordsOf(part, t, ti, Math.min(part.lens?.[ti] ?? part.length, part.length));
  const lines = [];
  for (let i = 0; i < toks.length; i += 16) lines.push(`${`${i + 1}:`.padEnd(4)} ${inFours(toks.slice(i, i + 16), t.pitched)}`);
  return lines.join('\n');
}

/** Prints one part as notation. */
export function printPart(part, tracks) {
  const width = Math.max(...tracks.map((t) => trackSlug(t).length)) + 1;
  const lines = [`@len ${part.length}`];
  tracks.forEach((t, ti) => {
    // a track shorter than the part loops; the text shows what is heard
    const toks = wordsOf(part, t, ti, part.length);
    const body = toks.every((x) => x === '.' || x === '_') ? '....' : inFours(toks, t.pitched);
    lines.push(`${(trackSlug(t) + ':').padEnd(width + 1)} ${body}`);
  });
  return lines.join('\n');
}
