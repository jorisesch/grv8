// Sets: a set is an ordered list of songs that DJ mode plays from top to bottom. The built-in ones
// come from SETS in songs.js. Your own sets, your changes to the built-in ones and the songs you
// kept live on this device (localStorage), so all of it works offline.
//
// A set is made of slots, { k, song }: `song` is a song id and `k` names the slot, so the same song
// can sit in a set twice and the place you are in survives reordering while it plays.

import { storage } from '../storage.js';
import { ownKitOf, wearOwnKit } from './presets.js';
import { toggleFill, trackLen } from './project.js';
import { SONGS, songSets } from './songs.js';

const SETS_KEY = 'grv8.sets.v1';
const SONGS_KEY = 'grv8.songs.v1';
const SONG_KITS_KEY = 'grv8.songkits.v1';
const VERSIONS_KEY = 'grv8.versions.v1';
export const NAME_MAX = 24;

const read = (key, empty) => {
  try { return { ...empty, ...JSON.parse(storage.get(key) ?? '{}') }; } catch { return { ...empty }; }
};
/**
 * { own: [{ id, name, slots }], edited: { [built-in set name]: slots }, draft: { [set id]: slots } }.
 * A draft is what was changed since SAVE: it plays, and outlives a restart, but UNDO can take it back.
 */
let sets = read(SETS_KEY, { own: [], edited: {}, draft: {} });
/** { list: [{ id, name, project }] } */
let kept = read(SONGS_KEY, { list: [] });
/** { [song id]: { name, key, sounds } }: the kits kept as a song's own (KEEP KIT) */
let songKits = read(SONG_KITS_KEY, {});
/** { [song id]: project }: built-in songs as they were saved here. The original stays underneath. */
let versions = read(VERSIONS_KEY, {});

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

function writeSongKits(next) {
  if (!storage.set(SONG_KITS_KEY, JSON.stringify(next))) return false;
  songKits = next;
  return true;
}

function writeVersions(next) {
  if (!storage.set(VERSIONS_KEY, JSON.stringify(next))) return false;
  versions = next;
  return true;
}

/**
 * A built-in song that was taken out of GRV8 lives on where someone saved a version of it: that version
 * becomes a song of their own, under the same id, so their sets still find it.
 */
function adoptOrphans() {
  const left = { ...versions };
  const list = [...kept.list];
  for (const [id, project] of Object.entries(versions)) {
    if (SONGS.some((s) => s.id === id)) continue;
    delete left[id];
    if (list.some((s) => s.id === id)) continue;
    const name = freeName(project.name, [...SONGS, ...list].map((s) => s.name));
    list.push({ id, name, project: { ...project, name } });
  }
  if (Object.keys(left).length !== Object.keys(versions).length && writeSongs(list)) writeVersions(left);
}
adoptOrphans();

// ---------------------------------------------------------------- songs

/** The song as it opens on this device: as it was saved here, and with the kit that was kept for it, if any. */
const dressed = (song) => {
  const mine = versions[song.id] ? { ...song, changed: true, build: () => structuredClone(versions[song.id]) } : song;
  return songKits[song.id] ? { ...mine, build: () => wearOwnKit(mine.build(), songKits[song.id]) } : mine;
};

/** The songs you kept, in the same shape as the built-in ones. */
export function ownSongs() {
  return kept.list.map((s) => ({ id: s.id, name: s.name, own: true, style: `YOURS · ${s.project.bpm}`, build: () => structuredClone(s.project) })).map(dressed);
}

/** Every song there is, by name: the SONGS list. */
export function allSongs() {
  return [...ownSongs(), ...SONGS.map(dressed)].sort((a, b) => a.name.localeCompare(b.name));
}

export function findSong(id) {
  const song = SONGS.find((s) => s.id === id);
  return song ? dressed(song) : ownSongs().find((s) => s.id === id) ?? null;
}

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
  delete copy.draft;
  delete copy.ownKit; // whatever it plays now is what the copy comes with
  if (!copy.song.length) {
    const fills = new Set([copy.fillPart, ...(copy.fills ?? [])]);
    const parts = copy.parts.filter((p) => !fills.has(p.id));
    copy.song = (parts.length ? parts : copy.parts).map((p) => ({ part: p.id, repeat: 4 }));
  }
  const old = kept.list.find((s) => s.name === name);
  const entry = { id: old?.id ?? `my-${newKey()}`, name, project: copy };
  const list = old ? kept.list.map((s) => (s === old ? entry : s)) : [...kept.list, entry];
  if (!writeSongs(list)) return null;
  if (songKits[entry.id]) forgetSongKit(entry.id);
  return findSong(entry.id);
}

/** Deletes a song you kept; sets that had it just skip it. */
export function deleteSong(id) {
  if (!writeSongs(kept.list.filter((s) => s.id !== id))) return false;
  if (songKits[id]) forgetSongKit(id);
  return true;
}

/** The song in the list that a project is, by its name; or null. */
export const songOf = (project) => allSongs().find((s) => s.name === project.name) ?? null;

/**
 * SAVE: the song opens like this from now on. A built-in song keeps its original underneath (see
 * resetSong). A song of your own, and an episode of UMBRA or INFINITY, is kept among your songs.
 * Returns the song, or null when the device has no room.
 */
export function saveSong(project) {
  const song = songOf(project);
  if (!song || song.own || song.channel) return keepSong(project, keepName(project));
  const copy = structuredClone(project);
  delete copy.ownKit; // the sounds it has now are its own
  if (!writeVersions({ ...versions, [song.id]: copy })) return null;
  if (songKits[song.id]) forgetSongKit(song.id);
  return findSong(song.id);
}

/**
 * SAVE one part into the song, with the sound of its tracks, and leave the other parts, the order and
 * the tempo as they were saved. When the song is not in the list, or its tracks are no longer the
 * same ones, only the whole song can be saved. Returns { song, whole }.
 */
export function savePartOf(project, partId) {
  const song = songOf(project);
  const base = song && !song.channel ? song.build() : null;
  const same = base && base.tracks.length === project.tracks.length
    && base.tracks.every((t, i) => t.name === project.tracks[i].name);
  if (!same) return { song: saveSong(project), whole: true };
  const part = structuredClone(project.parts.find((p) => p.id === partId));
  const to = base.parts.find((p) => p.id === partId) ?? base.parts.find((p) => p.name === part.name);
  // sounds belong to the song's tracks, so they come along; a kit too, with the sounds from before it
  Object.assign(base, structuredClone({ tracks: project.tracks, kit: project.kit }));
  if (to) {
    for (const k of Object.keys(to)) if (k !== 'id') delete to[k];
    Object.assign(to, part, { id: to.id });
  } else base.parts.push(part);
  const id = to?.id ?? part.id;
  const fill = !!project.fills?.includes(partId);
  if (fill !== !!base.fills?.includes(id)) toggleFill(base, id);
  return { song: saveSong({ ...base, name: project.name }), whole: false };
}

/** The saved song with the part ids of the open one, so that going back to it does not lose the part that plays. */
export function savedTwin(song, project) {
  const base = song.build();
  const ids = new Map();
  for (const p of base.parts) {
    if (project.parts.some((x) => x.id === p.id)) continue;
    const twin = project.parts.find((x) => x.name === p.name && !base.parts.some((y) => y.id === x.id) && ![...ids.values()].includes(x.id));
    if (twin) ids.set(p.id, twin.id);
  }
  const to = (id) => ids.get(id) ?? id;
  for (const p of base.parts) p.id = to(p.id);
  for (const e of base.song) e.part = to(e.part);
  if (base.fills) base.fills = base.fills.map(to);
  if (base.fillPart) base.fillPart = to(base.fillPart);
  return base;
}

/** After SAVE of one part: is something else of the song still unsaved (its order, tempo, other parts, master)? */
export function moreToSave(project) {
  const base = songOf(project)?.build();
  if (!base) return true;
  // part ids can differ from one build to the next, names cannot
  const shape = (p) => {
    const name = (id) => p.parts.find((x) => x.id === id)?.name;
    return JSON.stringify([
      p.bpm, p.swing ?? 0, p.key ?? null, Object.entries(p.master ?? {}).sort(), p.song.map((e) => [name(e.part), e.repeat]), (p.fills ?? []).map(name).sort(),
      p.parts.map((x) => [x.name, x.length, x.tracks.map((row, i) => [trackLen(x, i), row.slice(0, trackLen(x, i))])]),
    ]);
  };
  return shape(base) !== shape(project);
}

/**
 * A song started from nothing and never saved is kept when another one takes its place. One started in
 * a set is among your songs from the start (`draft` is 'set'), and what was written since goes into it.
 * A diced song nobody wrote in (`draft` is 'dice') is not kept: SAVE does that.
 * Returns the song, or null when there is nothing to keep.
 */
export function keepDraft(project) {
  if (project.draft === 'dice') return null;
  if (!project.draft || (project.draft !== 'set' && songOf(project)) || !project.parts.some((p) => p.tracks.some((row) => row.some(Boolean)))) return null;
  return keepSong(project, keepName(project));
}

/** A name for a song that has none yet: NEW SONG, NEW SONG 2 and so on. */
export const freeSongName = (name) => freeName(name, allSongs().map((s) => s.name));

/** Puts a built-in song back the way it came. */
export function resetSong(id) {
  const next = { ...versions };
  delete next[id];
  return writeVersions(next) && (!songKits[id] || forgetSongKit(id));
}

function forgetSongKit(id) {
  const next = { ...songKits };
  delete next[id];
  return writeSongKits(next);
}

/**
 * Makes the song in the list agree with the open project's own kit: remembers it, or forgets it when
 * the project has none. Songs are found by name. UMBRA and INFINITY are written afresh every time,
 * and a song that is not in the list has nowhere to remember it: for those the kit stays in the open
 * project only. Returns 'saved', 'project' (only in the project) or 'full' (no room on the device).
 */
export function saveSongKit(project) {
  const song = songOf(project);
  if (!song || song.channel) return 'project';
  const kit = ownKitOf(project);
  if (!kit && !songKits[song.id]) return 'saved';
  return (kit ? writeSongKits({ ...songKits, [song.id]: kit }) : forgetSongKit(song.id)) ? 'saved' : 'full';
}

// ---------------------------------------------------------------- sets

const fill = (slots) => slots.map((s) => ({ k: s.k, song: findSong(s.song) })).filter((s) => s.song);

/** Your sets first, then the built-in ones: [{ id, name, about, own, edited, unsaved, slots: [{ k, song }] }]. */
export function allSets() {
  const one = (id, slots, more) => ({ id, ...more, unsaved: !!sets.draft[id] && String(sets.draft[id].map((s) => s.k)) !== String(slots().map((s) => s.k)), slots: sets.draft[id] ? fill(sets.draft[id]) : slots() });
  return [
    ...sets.own.map((s) => one(s.id, () => fill(s.slots), { name: s.name, about: 'YOUR SET', own: true, edited: false })),
    ...songSets().map((s) => {
      const edited = sets.edited[s.name];
      return one(s.name, () => (edited ? fill(edited) : s.songs.map((song) => ({ k: song.id, song: dressed(song) }))), { name: s.name, about: s.about, own: false, edited: !!edited });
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

const without = (map, id) => { const next = { ...map }; delete next[id]; return next; };

/** Saves a set's songs. A built-in set keeps its original underneath, see resetSet. */
export function saveSlots(id, slots) {
  const draft = without(sets.draft, id);
  if (sets.own.some((s) => s.id === id)) return writeSets({ ...sets, draft, own: sets.own.map((s) => (s.id === id ? { ...s, slots: slim(slots) } : s)) });
  return writeSets({ ...sets, draft, edited: { ...sets.edited, [id]: slim(slots) } });
}

/** What was changed in a set since SAVE, or null; for UNDO, which puts it back with setDraft. */
export const draftOf = (id) => sets.draft[id] ?? null;
export const setDraft = (id, draft) => writeSets({ ...sets, draft: draft ? { ...sets.draft, [id]: draft } : without(sets.draft, id) });
/** Forgets what was changed in every set and not saved. */
export const dropDrafts = () => Object.keys(sets.draft).length > 0 && writeSets({ ...sets, draft: {} });
/** Changes a set's songs until SAVE makes it so for good. */
export const draftSlots = (id, slots) => setDraft(id, slim(slots));

/** Renames one of your sets; returns the name it got (a taken name gets a number). */
export function renameSet(id, name) {
  const clean = cleanName(name);
  if (!clean) return findSet(id)?.name;
  const free = freeName(clean, allSets().filter((s) => s.id !== id).map((s) => s.name));
  writeSets({ ...sets, own: sets.own.map((s) => (s.id === id ? { ...s, name: free } : s)) });
  return findSet(id)?.name;
}

export function deleteSet(id) { return writeSets({ ...sets, draft: without(sets.draft, id), own: sets.own.filter((s) => s.id !== id) }); }

/** Puts a built-in set back the way it came. */
export function resetSet(id) {
  return writeSets({ ...sets, draft: without(sets.draft, id), edited: without(sets.edited, id) });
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

/** The place after `at`, or null when the set is empty. At its end a set starts again from the top. */
export function nextPlace(at) {
  const { set } = at;
  if (!set.slots.length) return null;
  const i = at.gone ? at.i : at.i + 1;
  return placeOf(set, i < set.slots.length ? i : 0);
}
