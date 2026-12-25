import test from 'node:test';
import assert from 'node:assert/strict';
import { Sequencer } from '../src/seq/sequencer.js';
import { addSlot, moveSlot } from '../src/model/forms.js';
import { gapAt } from '../src/ui/form.js';

globalThis.Worker ??= class { terminate() {} };

function playing(names, at) {
  const parts = ['A', 'B', 'C', 'D'].map((id) => ({ id, name: id, length: 16, tracks: [] }));
  const s = new Sequencer({ project: { parts, song: names.map((part) => ({ part, repeat: 1 })) }, engine: null });
  s.later = () => {};
  s.setPlayMode('song', at);
  s.playing = true;
  return s;
}
const row = (s) => s.project.song.map((e) => e.part).join('');
const next = (s) => { s.advance(); return s.partId; };

test('a slot moves to the gap it is dropped in, and a part can be added anywhere', () => {
  const p = { song: [...'ABCD'].map((part) => ({ part, repeat: 1 })) };
  const now = () => p.song.map((e) => e.part).join('');
  moveSlot(p, 0, 3); assert.equal(now(), 'BCAD');
  moveSlot(p, 3, 0); assert.equal(now(), 'DBCA');
  assert.equal(moveSlot(p, 1, 1), false);
  assert.equal(moveSlot(p, 1, 2), false);
  addSlot(p, 'A', 1); assert.equal(now(), 'DABCA');
  addSlot(p, 'B'); assert.equal(now(), 'DABCAB');
});

test('the slot that plays stays the one that plays when the form changes around it', () => {
  const s = playing([...'ABAC'], 2);
  s.editForm(() => moveSlot(s.project, 2, 0)); // the second A goes first
  assert.equal(row(s), 'AABC');
  assert.equal(s.songIndex, 0);
  assert.equal(next(s), 'A');
  s.editForm(() => s.project.song.splice(0, 1));
  assert.equal(s.songIndex, 0);
  assert.equal(next(s), 'B');
});

test('taking out the slot that plays lets it finish, then plays what moved up', () => {
  const s = playing([...'ABCD'], 1);
  s.editForm(() => s.project.song.splice(1, 1));
  assert.equal(s.partId, 'B');
  assert.equal(next(s), 'C');
  assert.equal(next(s), 'D');
  s.editForm(() => s.project.song.splice(2, 1)); // the last one: round to the top
  assert.equal(next(s), 'A');
});

test('DJ still mixes on when the last slot is taken out while it plays', () => {
  const s = playing([...'ABC'], 2);
  let mixes = 0;
  s.dj = { next: () => { mixes++; return null; } };
  s.playMode = 'dj';
  s.editForm(() => s.project.song.splice(2, 1));
  s.advance();
  assert.equal(mixes, 1);
});

test('a cued slot is followed when it moves and dropped when it goes', () => {
  const s = playing([...'ABCB'], 0);
  s.cue('B', 3);
  s.editForm(() => moveSlot(s.project, 3, 1));
  assert.equal(s.queuedSong, 1);
  s.editForm(() => s.project.song.splice(1, 1));
  assert.equal(s.queued, null);
  assert.equal(next(s), 'B');
});

test('undo finds the playing part again', () => {
  const s = playing([...'ABCD'], 2);
  const before = structuredClone(s.project.song);
  s.editForm(() => moveSlot(s.project, 2, 0));
  s.project.song = before;
  s.refindSlot();
  assert.equal(s.songIndex, 2);
  assert.equal(next(s), 'D');
});

test('gaps are read row by row', () => {
  const box = (c, r) => ({ left: c * 90, top: r * 26, width: 86, bottom: r * 26 + 22 });
  const boxes = [box(0, 0), box(1, 0), box(2, 0), box(0, 1), box(1, 1)];
  assert.equal(gapAt(boxes, 5, 10), 0);
  assert.equal(gapAt(boxes, 80, 10), 1);
  assert.equal(gapAt(boxes, 265, 10), 3);
  assert.equal(gapAt(boxes, 5, 36), 3);
  assert.equal(gapAt(boxes, 250, 36), 5);
});

test('stopped at the top, the song still starts at the top after its first slot moves', () => {
  const s = playing([...'ABC'], 0);
  s.playing = false;
  s.editForm(() => moveSlot(s.project, 0, 3));
  assert.equal(s.songIndex, 0);
});
