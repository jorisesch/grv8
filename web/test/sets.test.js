import test, { beforeEach } from 'node:test';
import assert from 'node:assert/strict';

const saved = new Map();
let full = false;
globalThis.localStorage = {
  getItem: (k) => saved.get(k) ?? null,
  setItem: (k, v) => { if (full) throw new Error('quota'); saved.set(k, v); },
  removeItem: (k) => saved.delete(k),
};

const sets = await import('../src/model/sets.js');
const { nextDjSong } = await import('../src/model/dj.js');
const { SONGS } = await import('../src/model/songs.js');
const { emptyProject } = await import('../src/model/project.js');
const { allSets, allSongs, createSet, deleteSet, deleteSong, findSet, findSong, keepName, keepSong, locate, makeSlot, placeOf, renameSet, resetSet, saveSlots } = sets;

const slots = (...ids) => ids.map((id) => makeSlot(findSong(id)));
const names = (set) => set.slots.map((s) => s.song.name);
/** Plays on from slot i the way the app does, and returns the names that follow. */
function play(set, i, n) {
  let place = placeOf(set, i);
  let project = set.slots[i].song.build();
  return Array.from({ length: n }, () => {
    const next = nextDjSong(project, place);
    ({ place } = next);
    project = next.build();
    return project.name;
  });
}

beforeEach(() => {
  full = false;
  for (const s of allSets()) s.own ? deleteSet(s.id) : s.edited && resetSet(s.id);
  for (const s of allSongs()) if (s.own) deleteSong(s.id);
});

test('SONGS lists every song by name', () => {
  assert.equal(allSongs().length, SONGS.length);
  const list = allSongs().map((s) => s.name);
  assert.deepEqual(list, [...list].sort((a, b) => a.localeCompare(b)));
});

test('your own set plays in its order, a song may come twice, and it starts again at the end', () => {
  const set = createSet('plane', slots('voltage', 'terrace', 'voltage', 'skyline'));
  assert.equal(set.name, 'PLANE');
  assert.equal(allSets()[0].id, set.id, 'your sets come first');
  assert.deepEqual(play(set, 0, 5), ['TERRACE', 'VOLTAGE', 'SKYLINE', 'VOLTAGE', 'TERRACE']);
});

test('an endless song plays one episode among others, and forever on its own', () => {
  const mixed = createSet('MIXED', slots('umbra', 'terrace'));
  assert.deepEqual(play(mixed, 0, 3), ['TERRACE', 'UMBRA', 'TERRACE']);
  const alone = createSet('ALONE', slots('infinity'));
  assert.deepEqual(play(alone, 0, 3), ['INFINITY', 'INFINITY', 'INFINITY']);
});

test('reordering and taking songs out while the set plays keeps the place', () => {
  const set = createSet('LIVE', slots('voltage', 'terrace', 'skyline'));
  const [a, b, c] = set.slots;
  const place = placeOf(set, 1); // TERRACE plays
  saveSlots(set.id, [b, c, a]);
  assert.equal(nextDjSong(b.song.build(), place).name, 'SKYLINE');
  saveSlots(set.id, [a, c]); // TERRACE is out: what moved up into its place is next
  assert.equal(locate(b.song.build(), place).set.id, set.id);
  assert.equal(nextDjSong(b.song.build(), place).name, 'SKYLINE');
  saveSlots(set.id, [a]);
  assert.equal(nextDjSong(b.song.build(), place).name, 'VOLTAGE');
  saveSlots(set.id, []);
  assert.equal(nextDjSong(b.song.build(), place), null);
});

test('a built-in set can be changed and reset, and goes round like your own', () => {
  const festival = findSet('FESTIVAL');
  const before = names(festival);
  saveSlots('FESTIVAL', [festival.slots[2], makeSlot(findSong('terrace'))]);
  assert.ok(findSet('FESTIVAL').edited);
  assert.deepEqual(play(findSet('FESTIVAL'), 0, 2), ['TERRACE', festival.slots[2].song.name]);
  resetSet('FESTIVAL');
  assert.ok(!findSet('FESTIVAL').edited);
  assert.deepEqual(names(findSet('FESTIVAL')), before);
});

test('a changed set plays at once, and is only kept by SAVE', () => {
  const set = createSet('DRAFT', slots('voltage', 'terrace'));
  const [a, b] = set.slots;
  sets.draftSlots(set.id, [b, a]);
  assert.deepEqual(names(findSet(set.id)), ['TERRACE', 'VOLTAGE']);
  assert.ok(findSet(set.id).unsaved);
  sets.setDraft(set.id, null); // UNDO
  assert.deepEqual(names(findSet(set.id)), ['VOLTAGE', 'TERRACE']);
  sets.draftSlots(set.id, [b]);
  saveSlots(set.id, findSet(set.id).slots); // SAVE
  assert.ok(!findSet(set.id).unsaved);
  assert.deepEqual(names(findSet(set.id)), ['TERRACE']);
});

test('SAVE SONG: a built-in song opens as it was saved, also from its set, and can go back', () => {
  const p = findSong('skyline').build();
  p.bpm = 99;
  assert.equal(sets.saveSong(p).id, 'skyline');
  assert.equal(findSong('skyline').build().bpm, 99);
  assert.equal(allSets().flatMap((s) => s.slots).find((s) => s.song.id === 'skyline').song.build().bpm, 99);
  assert.equal(allSongs().length, SONGS.length, 'no second song appears');
  full = true;
  p.bpm = 98;
  assert.equal(sets.saveSong(p), null);
  full = false;
  assert.equal(findSong('skyline').build().bpm, 99);
  assert.ok(sets.resetSong('skyline'));
  assert.notEqual(findSong('skyline').build().bpm, 99);
});

test('SAVE PART keeps that part and leaves the rest of the song', () => {
  const p = findSong('skyline').build();
  const was = findSong('skyline').build();
  p.bpm = 99;
  p.parts[0].tracks[0] = p.parts[0].tracks[0].map(() => null);
  p.parts[1].tracks[0] = p.parts[1].tracks[0].map(() => null);
  p.tracks[0].mix.amp = 0.123;
  assert.equal(sets.savePartOf(p, p.parts[1].id).whole, false);
  const now = findSong('skyline').build();
  assert.equal(now.bpm, was.bpm);
  assert.deepEqual(now.parts[0].tracks[0], was.parts[0].tracks[0]);
  assert.ok(now.parts[1].tracks[0].every((s) => !s));
  assert.equal(now.tracks[0].mix.amp, 0.123);
  assert.deepEqual(now.song.map((e) => now.parts.findIndex((x) => x.id === e.part)), was.song.map((e) => was.parts.findIndex((x) => x.id === e.part)));
  // a new part joins, a fill as a fill
  p.parts.push({ ...structuredClone(p.parts[1]), id: 'new', name: 'EXTRA' });
  p.fills = [...p.fills, 'new'];
  sets.savePartOf(p, 'new');
  assert.ok(findSong('skyline').build().fills.includes('new'));
  sets.resetSong('skyline');
});

test('SAVE SONG on a new song keeps it among yours', () => {
  const p = emptyProject();
  p.name = 'FRESH';
  assert.equal(sets.savePartOf(p, p.parts[0].id).whole, true);
  assert.ok(findSong(allSongs().find((s) => s.name === 'FRESH').id).own);
});

test('set names stay unique', () => {
  const a = createSet('FESTIVAL');
  assert.equal(a.name, 'FESTIVAL 2');
  const b = createSet('SUNDAY');
  assert.equal(renameSet(b.id, 'festival'), 'FESTIVAL 3');
  assert.equal(renameSet(b.id, '  '), 'FESTIVAL 3');
});

test('a kept song is a copy, gets an arrangement, and leaves its sets when deleted', () => {
  const p = emptyProject();
  p.name = 'MINE';
  const song = keepSong(p, 'mine');
  p.bpm = 99;
  assert.equal(song.build().bpm, 120);
  assert.equal(song.build().song.length, 1, 'one part becomes the arrangement');
  const again = keepSong(p, 'MINE');
  assert.equal(again.id, song.id, 'keeping it again replaces it');
  assert.equal(findSong(song.id).build().bpm, 99);
  const set = createSet('S', [makeSlot(again), ...slots('voltage')]);
  assert.deepEqual(play(set, 1, 1), ['MINE']);
  deleteSong(song.id);
  assert.deepEqual(names(findSet(set.id)), ['VOLTAGE']);
});

test('a changed built-in song is kept under a name of its own', () => {
  const p = findSong('skyline').build();
  assert.equal(keepName(p), 'SKYLINE 2');
  assert.equal(keepSong(p, 'SKYLINE'), null);
});

test('sets and songs survive a restart, and a full device changes nothing', async () => {
  const set = createSet('KEPT', slots('voltage'));
  const fresh = await import('../src/model/sets.js?again');
  assert.deepEqual(names(fresh.findSet(set.id)), ['VOLTAGE']);
  full = true;
  assert.equal(createSet('NO'), null);
  assert.equal(keepSong(emptyProject(), 'NO'), null);
  assert.equal(saveSlots(set.id, []), false);
  assert.deepEqual(names(findSet(set.id)), ['VOLTAGE']);
});

test('KEEP KIT: a song opens with the kit that was kept, wherever it is played from', async () => {
  const { KITS, applyKit, dropOwnKit, keepKit, restoreOriginalKit } = await import('../src/model/presets.js');
  const machines = (p) => p.tracks.map((t) => t.machine).join();
  const p = findSong('skyline').build();
  const came = machines(p);
  assert.equal(keepKit(p), null, 'no kit is on');
  applyKit(p, KITS.find((k) => k.id === '808'));
  const with808 = machines(p);
  assert.notEqual(with808, came);
  keepKit(p);
  assert.equal(sets.saveSongKit(p), 'saved');
  for (const song of [findSong('skyline'), allSongs().find((s) => s.id === 'skyline'), findSet('FESTIVAL').slots.find((s) => s.song.id === 'skyline')?.song].filter(Boolean)) {
    assert.equal(machines(song.build()), with808);
  }
  assert.equal(machines(SONGS.find((s) => s.id === 'skyline').build()), came, 'the built-in song itself is untouched');
  // another kit on top: the song's own is the kept one, and AS IT CAME is still there
  const q = findSong('skyline').build();
  applyKit(q, KITS.find((k) => k.id === 'acid'));
  restoreOriginalKit(q);
  assert.equal(machines(q), with808);
  dropOwnKit(q);
  assert.equal(machines(q), came);
  assert.equal(sets.saveSongKit(q), 'saved');
  assert.equal(machines(findSong('skyline').build()), came);
});

test('KEEP KIT on an endless song stays in the open episode', async () => {
  const { KITS, applyKit, keepKit } = await import('../src/model/presets.js');
  const p = findSong('infinity').build();
  applyKit(p, KITS[0]);
  keepKit(p);
  assert.equal(sets.saveSongKit(p), 'project');
});

test('after SAVE of a part, the app knows whether more of the song is unsaved', () => {
  const p = sets.findSong('rooftops').build();
  assert.equal(sets.moreToSave(p), false);
  p.parts[0].tracks[0][1] = { vel: 0.8, prob: 1, len: 1, retrig: 1 };
  assert.equal(sets.moreToSave(p), true);
  sets.savePartOf(p, p.parts[0].id);
  assert.equal(sets.moreToSave(p), false);
  p.song.push({ part: p.parts[0].id, repeat: 1 });
  sets.savePartOf(p, p.parts[0].id);
  assert.equal(sets.moreToSave(p), true, 'the order is not part of the part');
  sets.saveSong(p);
  assert.equal(sets.moreToSave(p), false);
});

test('a second new song does not take the name of the first', () => {
  const name = sets.freeSongName('NEW SONG');
  sets.keepSong({ ...sets.findSong('rooftops').build(), name }, name);
  assert.notEqual(sets.freeSongName('NEW SONG'), name);
});

test('a new song that was never saved is kept when another takes its place', () => {
  const p = { ...sets.findSong('rooftops').build(), name: 'SCRATCH', draft: true };
  const kept = sets.keepDraft(p);
  assert.equal(kept.name, 'SCRATCH');
  assert.equal(kept.build().draft, undefined);
  assert.equal(sets.keepDraft(p), null, 'once it is among the songs SAVE decides');
  assert.equal(sets.keepDraft({ ...emptyProject(), draft: true }), null, 'nothing written, nothing kept');
  // one started in a set is among the songs already: what was written since goes into it
  const inSet = { ...structuredClone(p), name: 'STARTED IN A SET', draft: 'set' };
  const first = sets.keepSong(emptyProject(), inSet.name);
  assert.equal(sets.keepDraft(inSet).id, first.id);
  assert.ok(first.build() && sets.findSong(first.id).build().parts[0].tracks.some((row) => row.some(Boolean)));
});

test('a song that is alone in its set goes round', () => {
  const set = createSet('ALONE', slots('voltage'));
  assert.equal(nextDjSong(set.slots[0].song.build(), placeOf(set, 0)), null);
});
