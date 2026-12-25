// What differs between two states of a song, in a few words, for what UNDO says.

import { trackLen } from './project.js';

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/** 'BASS IN DROP', 'DROP' (more of its tracks), 'BASS' (its sound), or null when it is the song at large. */
export function whatChanged(a, b) {
  if (a.tracks.length !== b.tracks.length || a.parts.length !== b.parts.length) return null;
  const { parts, tracks, ...rest } = a;
  if (Object.keys({ ...rest, ...b }).some((k) => k !== 'parts' && k !== 'tracks' && !same(a[k], b[k]))) return null;
  const sounds = b.tracks.filter((t, i) => !same(t, tracks[i]));
  const changed = b.parts.filter((p, i) => !same(p, parts[i]));
  if (!changed.length) return sounds.length === 1 ? sounds[0].name : null;
  if (changed.length > 1 || sounds.length) return null;
  const [part] = changed;
  const was = parts[b.parts.indexOf(part)];
  if (was.id !== part.id) return null;
  const steps = (p, i) => p.tracks[i].slice(0, trackLen(p, i));
  const rows = b.tracks.filter((t, i) => !same(steps(part, i), steps(was, i)));
  return rows.length === 1 ? `${rows[0].name} IN ${part.name}` : part.name;
}
