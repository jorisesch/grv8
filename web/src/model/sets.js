// Sets: a set is an ordered list of songs that DJ mode plays from top to bottom. The built-in ones
// come from SETS in songs.js. Your own sets, your changes to the built-in ones and the songs you
// kept live on this device (localStorage), so all of it works offline.
//
// A set is made of slots, { k, song }: `song` is a song id and `k` names the slot, so the same song
// can sit in a set twice and the place you are in survives reordering while it plays.

import { storage } from '../storage.js';
import { SONGS, songSets } from './songs.js';

const SETS_KEY = 'grv8.sets.v1';
const SONGS_KEY = 'grv8.songs.v1';
export const NAME_MAX = 24;

const read = (key, empty) => {
  try { return { ...empty, ...JSON.parse(storage.get(key) ?? '{}') }; } catch { return { ...empty }; }
};
/** { own: [{ id, name, slots }], edited: { [built-in set name]: slots } } */
let sets = read(SETS_KEY, { own: [], edited: {} });
/** { list: [{ id, name, project }] } */
let kept = read(SONGS_KEY, { list: [] });

const newKey = () => Math.random().toString(36).slice(2, 10);
const cleanName = (name) => String(name ?? '').trim().replace(/\s+/g, ' ').toUpperCase().slice(0, NAME_MAX);
/** `name`, or `name 2`, `name 3`... when it is taken. */
export function freeName(name, taken) {
  if (!taken.includes(name)) return name;
  const base = name.replace(/ \d+$/, '').slice(0, NAME_MAX - 3);
  let n = 2;
  while (taken.includes(`${base} ${n}`)) n++;
  return `${base} ${n}`;
}

function writeSets(next) {
  if (!storage.set(SETS_KEY, JSON.stringify(next))) return false;
  sets = next;
  return true;
}
function writeSongs(list) {
  if (!storage.set(SONGS_KEY, JSON.stringify({ list }))) return false;
  kept = { list };
  return true;
}

// ---------------------------------------------------------------- songs

/** The songs you kept, in the same shape as the built-in ones. */
export function ownSongs() {
  return kept.list.map((s) => ({ id: s.id, name: s.name, own: true, style: `YOURS · ${s.project.bpm}`, build: () => structuredClone(s.project) }));
}

/** Every song there is, by name: the SONGS list. */
export function allSongs() {
  return [...ownSongs(), ...SONGS].sort((a, b) => a.name.localeCompare(b.name));
}

export const findSong = (id) => SONGS.find((s) => s.id === id) ?? ownSongs().find((s) => s.id === id) ?? null;

export const isBuiltInName = (name) => SONGS.some((s) => s.name === name);

/** A name to keep `project` under: its own, unless that belongs to a built-in song. */
export function keepName(project) {
  const name = cleanName(project.name) || 'MY SONG';
  return isBuiltInName(name) ? freeName(name, [...SONGS, ...kept.list].map((s) => s.name)) : name;
}

/**
 * Keeps a copy of the project among your songs and returns the song, or null when the device has no
 * room. Keeping it under the name of a song you kept before replaces that one. A song with no
 * arrangement gets one, its parts in order, because a set needs something to play through.
 */
export function keepSong(project, name) {
  name = cleanName(name);
  if (!name || isBuiltInName(name)) return null;
  const copy = structuredClone(project);
  copy.name = name;
  if (!copy.song.length) {
    const fills = new Set([copy.fillPart, ...(copy.fills ?? [])]);
    const parts = copy.parts.filter((p) => !fills.has(p.id));
    copy.song = (parts.length ? parts : copy.parts).map((p) => ({ part: p.id, repeat: 4 }));
  }
  const old = kept.list.find((s) => s.name === name);
  const entry = { id: old?.id ?? `my-${newKey()}`, name, project: copy };
  const list = old ? kept.list.map((s) => (s === old ? entry : s)) : [...kept.list, entry];
  return writeSongs(list) ? findSong(entry.id) : null;
}

/** Deletes a song you kept; sets that had it just skip it. */
export function deleteSong(id) { return writeSongs(kept.list.filter((s) => s.id !== id)); }

// ---------------------------------------------------------------- sets

const fill = (slots) => slots.map((s) => ({ k: s.k, song: findSong(s.song) })).filter((s) => s.song);

/** Your sets first, then the built-in ones: [{ id, name, about, own, edited, slots: [{ k, song }] }]. */
export function allSets() {
  return [
    ...sets.own.map((s) => ({ id: s.id, name: s.name, about: 'YOUR SET', own: true, edited: false, slots: fill(s.slots) })),
    ...songSets().map((s) => {
      const edited = sets.edited[s.name];
      return { id: s.name, name: s.name, about: s.about, own: false, edited: !!edited, slots: edited ? fill(edited) : s.songs.map((song) => ({ k: song.id, song })) };
    }),
  ];
}

export const findSet = (id) => allSets().find((s) => s.id === id) ?? null;

const slim = (slots) => slots.map((s) => ({ k: s.k, song: s.song.id }));
export const makeSlot = (song) => ({ k: newKey(), song });

/** Makes a set of your own and returns it, or null when the device has no room. */
export function createSet(name, slots = []) {
  const set = { id: `set-${newKey()}`, name: freeName(cleanName(name) || 'MY SET', allSets().map((s) => s.name)), slots: slim(slots) };
  return writeSets({ ...sets, own: [...sets.own, set] }) ? findSet(set.id) : null;
}

/** Saves a set's songs. A built-in set keeps its original underneath, see resetSet. */
export function saveSlots(id, slots) {
  if (sets.own.some((s) => s.id === id)) return writeSets({ ...sets, own: sets.own.map((s) => (s.id === id ? { ...s, slots: slim(slots) } : s)) });
  return writeSets({ ...sets, edited: { ...sets.edited, [id]: slim(slots) } });
}

/** Renames one of your sets; returns the name it got (a taken name gets a number). */
export function renameSet(id, name) {
  const clean = cleanName(name);
  if (!clean) return findSet(id)?.name;
  const free = freeName(clean, allSets().filter((s) => s.id !== id).map((s) => s.name));
  writeSets({ ...sets, own: sets.own.map((s) => (s.id === id ? { ...s, name: free } : s)) });
  return findSet(id)?.name;
}

export function deleteSet(id) { return writeSets({ ...sets, own: sets.own.filter((s) => s.id !== id) }); }

/** Puts a built-in set back the way it came. */
export function resetSet(id) {
  const edited = { ...sets.edited };
  delete edited[id];
  return writeSets({ ...sets, edited });
}

// ---------------------------------------------------------------- where you are

/** Remembers that slot `i` of `set` is playing. */
export const placeOf = (set, i) => ({ set: set.id, k: set.slots[i].k, i, name: set.slots[i].song.name });

/**
 * The set and slot a project plays in: { set, i, gone }, or null for a song in no set. `place` is
 * where it was started from; without one (or when it was for another song) the first set that has
 * the song counts, built-in ones first. `gone` means its slot was taken out while it played: slot i
 * is then the one that moved up into its place.
 */
export function locate(project, place = null) {
  const list = allSets();
  if (place?.name === project.name) {
    const set = list.find((s) => s.id === place.set);
    const i = set ? set.slots.findIndex((s) => s.k === place.k) : -1;
    if (i >= 0) return { set, i, gone: false };
    if (set) return { set, i: place.i, gone: true };
  }
  for (const set of [...list.filter((s) => !s.own), ...list.filter((s) => s.own)]) {
    const i = set.slots.findIndex((s) => s.song.name === project.name);
    if (i >= 0) return { set, i, gone: false };
  }
  return null;
}

/**
 * The place after `at`, or null when there is nothing to play. At its end your own set starts again
 * from the top; a built-in set carries on into the next built-in one, passing over UMBRA and
 * INFINITY, which would never end.
 */
export function nextPlace(at) {
  const { set } = at;
  const i = at.gone ? at.i : at.i + 1;
  if (i < set.slots.length) return placeOf(set, i);
  if (set.own) return set.slots.length ? placeOf(set, 0) : null;
  const rest = allSets().filter((s) => !s.own && (s.id === set.id || s.slots.some((x) => !x.song.channel)));
  const from = rest.findIndex((s) => s.id === set.id);
  for (let n = 1; n <= rest.length; n++) {
    const next = rest[(from + n) % rest.length];
    if (next.slots.length) return placeOf(next, 0);
  }
  return null;
}
