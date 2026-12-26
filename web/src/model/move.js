// Bringing songs over from another address. A browser keeps songs per web address, so what was
// saved at esch.nyc/grv8 is out of reach at grv8.music. The page left at the old address packs its
// storage into a link (after the #, which is never sent to a server) or into a file, and this
// unpacks it here.
//
// Nothing here is ever replaced: what is already on this device stays, and whatever differs comes
// in next to it under a free name. Bringing the same songs twice adds nothing.

import { SONGS, songSets } from './songs.js';
import { arrange, freeName } from './sets.js';
import { validateProject } from './project.js';

const MARK = '#move=';
const K = {
  project: 'grv8.project.v1', sets: 'grv8.sets.v1', songs: 'grv8.songs.v1', songKits: 'grv8.songkits.v1',
  versions: 'grv8.versions.v1', presets: 'grv8.presets.v1', kits: 'grv8.kits.v1', unsaved: 'grv8.unsaved.v1',
};
/** How this device is set up: taken over only where nothing is set here yet. */
const SETTINGS = ['grv8.midiout.v1', 'grv8.strips.v1', 'grv8.live'];
/** What the page at the old address packs. */
export const MOVE_KEYS = [...Object.values(K), 'grv8.place.v1', 'grv8.mode.v1', ...SETTINGS];
const LIMIT = 40e6; // characters after unpacking; a browser holds about 5 million

const isObject = (x) => !!x && typeof x === 'object' && !Array.isArray(x);
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

export const isMove = (x) => isObject(x) && x.grv8move === 1 && isObject(x.data);
export const isMoveLink = (hash) => hash.startsWith(MARK);

/** The songs in a link made by the old address. Throws when it was cut off or is something else. */
export async function readMoveLink(hash) {
  const text = hash.slice(MARK.length).replaceAll('-', '+').replaceAll('_', '/');
  const bytes = Uint8Array.from(atob(text), (c) => c.charCodeAt(0));
  const reader = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip')).pipeThrough(new TextDecoderStream()).getReader();
  let json = '';
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    json += value;
    if (json.length > LIMIT) { reader.cancel(); throw new Error('too much to bring over'); }
  }
  const move = JSON.parse(json);
  if (!isMove(move)) throw new Error('no songs in this link');
  return move;
}

/**
 * Works out what `move` adds to what is in `store` (see storage.js), without changing anything.
 * Returns { writes: Map(key -> text), added: { songs, sets, kits, presets }, skipped }: `skipped`
 * counts songs that could not be read.
 */
export function planMove(move, store) {
  const parse = (text, empty) => {
    try { const v = JSON.parse(text ?? 'null'); return Array.isArray(v) === Array.isArray(empty) && v && typeof v === 'object' ? v : empty; } catch { return empty; }
  };
  const theirs = (key, empty) => parse(typeof move.data[key] === 'string' ? move.data[key] : null, empty);
  const ours = (key, empty) => parse(store.get(key), empty);
  const list = (x) => (Array.isArray(x) ? x : []);
  const writes = new Map();
  const added = { songs: 0, sets: 0, kits: 0, presets: 0 };
  let skipped = 0;
  const song = (project) => {
    try { return validateProject(structuredClone(project)); } catch { skipped++; return null; }
  };
  const newId = (kind) => `${kind}-${Math.random().toString(36).slice(2, 10)}`;

  // your songs. `ids` is what each one is called here, for the sets that play it
  const songs = list(ours(K.songs, {}).list);
  const ids = new Map(SONGS.map((s) => [s.id, s.id]));
  /** A song without its name, the way it reads after opening, so that older saves compare equal. */
  const bare = (project) => {
    const { name, ...rest } = validateProject(structuredClone(project));
    return rest;
  };
  const twins = (a, b) => { try { return same(bare(a), bare(b)); } catch { return false; } };
  const addSong = (id, name, project) => {
    const twin = songs.find((s) => (s.name === name || s.name.startsWith(name.slice(0, 20))) && twins(s.project, project));
    if (twin) return twin.id;
    const free = freeName(name, [...SONGS, ...songs].map((s) => s.name));
    const entry = { id: id && !songs.some((s) => s.id === id) ? id : newId('my'), name: free, project: { ...project, name: free } };
    songs.push(entry);
    added.songs++;
    return entry.id;
  };
  for (const s of list(theirs(K.songs, {}).list)) {
    if (!isObject(s) || typeof s.name !== 'string' || typeof s.id !== 'string') continue;
    const project = song(s.project);
    if (project) ids.set(s.id, addSong(s.id, s.name, project));
  }

  // built-in songs as they were saved: next to one saved here, it becomes a song of yours
  const versions = ours(K.versions, {});
  for (const [id, saved] of Object.entries(theirs(K.versions, {}))) {
    const builtIn = SONGS.find((s) => s.id === id);
    const project = builtIn && song(saved);
    if (!project || (versions[id] && twins(versions[id], project))) continue;
    if (versions[id]) addSong(null, builtIn.name, project);
    else { versions[id] = project; added.songs++; }
  }

  const songKits = ours(K.songKits, {});
  for (const [id, kit] of Object.entries(theirs(K.songKits, {}))) {
    const here = ids.get(id);
    if (here && isObject(kit) && isObject(kit.sounds) && !songKits[here]) songKits[here] = kit;
  }

  // sets
  const slotsOf = (slots) => list(slots).filter((s) => isObject(s) && ids.has(s.song)).map((s) => ({ k: String(s.k), song: ids.get(s.song) }));
  const sets = { own: [], edited: {}, draft: {}, ...ours(K.sets, {}) };
  const old = theirs(K.sets, {});
  const addSet = (id, name, slots) => {
    if (sets.own.some((s) => (s.name === name || s.name.startsWith(name.slice(0, 20))) && same(s.slots, slots))) return;
    const free = freeName(name, [...songSets(), ...sets.own].map((s) => s.name));
    sets.own.push({ id: id && !sets.own.some((s) => s.id === id) ? id : newId('set'), name: free, slots });
    added.sets++;
  };
  for (const s of list(old.own)) if (isObject(s) && typeof s.name === 'string' && typeof s.id === 'string') addSet(s.id, s.name, slotsOf(s.slots));
  for (const [name, saved] of Object.entries(isObject(old.edited) ? old.edited : {})) {
    const slots = slotsOf(saved);
    if (!songSets().some((s) => s.name === name) || same(sets.edited[name], slots)) continue;
    if (sets.edited[name]) addSet(null, name, slots);
    else { sets.edited[name] = slots; added.sets++; }
  }

  // kits and presets
  const kits = ours(K.kits, []);
  for (const kit of theirs(K.kits, [])) {
    if (!isObject(kit) || typeof kit.name !== 'string' || !isObject(kit.sounds)) continue;
    if (kits.some((x) => x.name.startsWith(kit.name.slice(0, 20)) && same(x.sounds, kit.sounds))) continue;
    const name = freeName(kit.name, kits.map((x) => x.name));
    kits.push({ ...kit, name, id: `user:${name}` });
    added.kits++;
  }
  const presets = ours(K.presets, {});
  for (const [machine, saved] of Object.entries(theirs(K.presets, {}))) {
    const here = list(presets[machine]);
    for (const p of list(saved)) {
      if (!Array.isArray(p) || typeof p[0] !== 'string' || !isObject(p[1])) continue;
      if (here.some((x) => x[0].startsWith(p[0].slice(0, 20)) && same(x[1], p[1]))) continue;
      here.push([freeName(p[0], here.map((x) => x[0])), p[1]]);
      added.presets++;
    }
    if (here.length) presets[machine] = here;
  }

  // the song that was open: it stays open when nothing was made here yet. Otherwise it only comes
  // along, as a song of yours, when it had changes that were in no other place.
  const open = theirs(K.project, null);
  const note = move.data[K.unsaved];
  const project = open && song(open);
  const keepOpen = () => {
    const copy = arrange(structuredClone(project));
    delete copy.draft;
    delete copy.ownKit; // whatever it plays now is what the copy comes with
    addSong(null, String(project.name || 'MY SONG'), copy);
  };
  if (project && store.get(K.project) == null) {
    writes.set(K.project, JSON.stringify(project));
    for (const key of [K.unsaved, 'grv8.place.v1', 'grv8.mode.v1']) if (typeof move.data[key] === 'string') writes.set(key, move.data[key]);
    // the app opens it as it was saved (unless it never was), so changes to it are kept in a copy
    if (note && note !== 'file' && !project.draft) keepOpen();
  } else if (project && note) keepOpen();

  if (added.songs) { writes.set(K.songs, JSON.stringify({ list: songs })); writes.set(K.versions, JSON.stringify(versions)); }
  if (added.sets) writes.set(K.sets, JSON.stringify(sets));
  if (added.kits) writes.set(K.kits, JSON.stringify(kits));
  if (added.presets) writes.set(K.presets, JSON.stringify(presets));
  if (!same(songKits, ours(K.songKits, {}))) writes.set(K.songKits, JSON.stringify(songKits));
  for (const key of SETTINGS) if (store.get(key) == null && typeof move.data[key] === 'string') writes.set(key, move.data[key]);
  return { writes, added, skipped };
}

/** Writes a plan, all of it or nothing. Returns false when the device has no room. */
export function applyMove(plan, store) {
  const before = new Map([...plan.writes.keys()].map((key) => [key, store.get(key)]));
  for (const [key, text] of plan.writes) {
    if (store.set(key, text)) continue;
    for (const k of before.keys()) store.remove(k); // makes room to put everything back
    for (const [k, was] of before) if (was != null) store.set(k, was);
    return false;
  }
  return true;
}

/** '3 SONGS, 1 SET', or '' when there is nothing new. */
export function moveText({ songs, sets, kits, presets }) {
  return [[songs, 'SONG'], [sets, 'SET'], [kits, 'KIT'], [presets, 'PRESET']]
    .filter(([n]) => n).map(([n, what]) => `${n} ${what}${n > 1 ? 'S' : ''}`).join(', ');
}
