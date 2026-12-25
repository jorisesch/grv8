import test from 'node:test';
import assert from 'node:assert/strict';
import { Store } from '../src/store.js';
import { findSong, savedTwin } from '../src/model/sets.js';

const open = (id = 'rooftops') => {
  const store = new Store(findSong(id));
  store.save = () => {};
  return store;
};
const bpm = (store, n) => store.edit('tempo', (p) => { p.bpm = n; });

test('another song starts with nothing to undo, and undo stops at how it was opened', () => {
  const store = open();
  bpm(store, 100);
  store.replace(findSong('skyline').build(), false);
  store.forget();
  store.undo();
  assert.equal(store.project.name, 'SKYLINE');
  const was = store.project.bpm;
  bpm(store, 90);
  bpm(store, 91);
  for (let i = 0; i < 5; i++) store.undo();
  assert.equal(store.project.name, 'SKYLINE');
  assert.equal(store.project.bpm, was);
  clearTimeout(store.saveTimer);
});

test('after very many changes the saved song is still the last step of undo', () => {
  const store = open();
  const was = store.project.bpm;
  for (let i = 0; i < 260; i++) bpm(store, 150 + i / 2);
  assert.equal(store.undoStack.length, 200);
  while (store.undoStack.length) store.undo();
  assert.equal(store.project.bpm, was);
  clearTimeout(store.saveTimer);
});

test('the saved song takes over the part ids of the open one', () => {
  const song = findSong('rooftops');
  const project = song.build();
  const names = project.song.map((e) => project.parts.find((p) => p.id === e.part).name);
  const id = new Map(project.parts.map((p, i) => [p.id, `x${i}`]));
  for (const p of project.parts) p.id = id.get(p.id);
  for (const e of project.song) e.part = id.get(e.part);
  project.fills = project.fills?.map((f) => id.get(f));
  const twin = savedTwin(song, project);
  assert.deepEqual(twin.parts.map((p) => p.id), project.parts.map((p) => p.id));
  assert.deepEqual(twin.song.map((e) => twin.parts.find((p) => p.id === e.part).name), names);
  assert.deepEqual(twin.fills, project.fills);
});

test('an edit that changes nothing is no step, and one turned back by hand leaves nothing to save', () => {
  const store = open();
  const was = store.project.bpm;
  bpm(store, was);
  assert.equal(store.undoStack.length, 0);
  bpm(store, was + 1);
  assert.equal(store.dirty, true);
  bpm(store, was);
  assert.equal(store.dirty, false);
  bpm(store, was + 2);
  store.undo();
  assert.equal(store.project.bpm, was);
  assert.equal(store.dirty, false);
  clearTimeout(store.saveTimer);
});

test('SAVE goes dark only while the song is what was saved, whatever was undone or changed after it', () => {
  const store = open();
  let saved = JSON.stringify(store.project);
  const save = () => { saved = JSON.stringify(store.project); store.forget(); };
  const same = (what) => assert.equal(store.dirty, JSON.stringify(store.project) !== saved, what);
  // saved, undone, then changed in another way
  bpm(store, 150);
  save();
  store.undo();
  bpm(store, 160);
  assert.ok(store.dirty);
  let seed = 7;
  const roll = (n) => { seed = (seed * 1103515245 + 12345) % 2147483648; return Math.floor((seed / 2147483648) * n); };
  for (let i = 0; i < 600; i++) {
    const what = roll(8);
    if (what === 0) save();
    else if (what < 3) store.undo();
    else if (what === 3) store.redo();
    else if (what < 6) bpm(store, 150 + roll(4));
    else store.edit('steps', (p) => { const row = p.parts[0].tracks[roll(3)]; const k = roll(4); row[k] = row[k] ? null : { vel: 0.8, prob: 1, len: 1 }; });
    same(`${i}: ${what}`);
  }
  clearTimeout(store.saveTimer);
});
