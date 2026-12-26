import test from 'node:test';
import assert from 'node:assert/strict';
import { gzipSync } from 'node:zlib';

globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const { applyMove, isMove, moveText, planMove, readMoveLink } = await import('../src/model/move.js');
const { emptyProject } = await import('../src/model/project.js');
const { findSong } = await import('../src/model/sets.js');

const store = (room = Infinity) => {
  const map = new Map();
  return {
    map,
    get: (k) => map.get(k) ?? null,
    set(k, v) { if ([...map].reduce((n, [key, x]) => n + (key === k ? 0 : x.length), v.length) > room) return false; map.set(k, v); return true; },
    remove: (k) => map.delete(k),
  };
};
const named = (name, bpm = 120) => { const p = emptyProject(); return { ...p, name, bpm, song: [{ part: p.parts[0].id, repeat: 4 }] }; };
const pack = (data) => ({ grv8move: 1, data: Object.fromEntries(Object.entries(data).map(([k, v]) => [k, typeof v === 'string' ? v : JSON.stringify(v)])) });
const bring = (move, to) => { const plan = planMove(move, to); assert.ok(applyMove(plan, to)); return plan; };
const read = (s, key) => JSON.parse(s.get(key));

const sky = named('SKY');
const saved = { ...findSong('first-light').build(), bpm: 99 };
const full = pack({
  'grv8.songs.v1': { list: [{ id: 'my-1', name: 'SKY', project: sky }] },
  'grv8.versions.v1': { 'first-light': saved },
  'grv8.sets.v1': { own: [{ id: 'set-1', name: 'PLANE', slots: [{ k: 'a', song: 'my-1' }, { k: 'b', song: 'terrace' }] }], edited: { TRANCE: [{ k: 'c', song: 'my-1' }] }, draft: {} },
  'grv8.kits.v1': [{ id: 'user:MINE', name: 'MINE', user: true, sounds: { kick: { machine: 'kick', params: {} } } }],
  'grv8.presets.v1': { kick: [['HARD', { tune: 40 }]] },
  'grv8.strips.v1': 'filter',
});

test('everything arrives on an empty device, and a second time adds nothing', () => {
  const to = store();
  assert.equal(moveText(bring(full, to).added), '2 SONGS, 2 SETS, 1 KIT, 1 PRESET');
  assert.equal(read(to, 'grv8.songs.v1').list[0].id, 'my-1');
  assert.equal(read(to, 'grv8.versions.v1')['first-light'].bpm, 99);
  assert.deepEqual(read(to, 'grv8.sets.v1').own[0].slots.map((s) => s.song), ['my-1', 'terrace']);
  assert.equal(to.get('grv8.strips.v1'), 'filter');
  assert.equal(planMove(full, to).writes.size, 0);
});

test('what is here stays, and what differs comes in next to it', () => {
  const to = store();
  to.set('grv8.songs.v1', JSON.stringify({ list: [{ id: 'my-1', name: 'SKY', project: named('SKY', 140) }] }));
  to.set('grv8.versions.v1', JSON.stringify({ 'first-light': { ...saved, bpm: 101 } }));
  to.set('grv8.strips.v1', 'echo');
  bring(full, to);
  const { list } = read(to, 'grv8.songs.v1');
  assert.deepEqual(list.map((s) => [s.name, s.project.name, s.project.bpm]), [['SKY', 'SKY', 140], ['SKY 2', 'SKY 2', 120], ['FIRST LIGHT 2', 'FIRST LIGHT 2', 99]]);
  assert.equal(read(to, 'grv8.versions.v1')['first-light'].bpm, 101);
  assert.equal(read(to, 'grv8.sets.v1').own[0].slots[0].song, list[1].id, 'the set plays the song that came with it');
  assert.equal(to.get('grv8.strips.v1'), 'echo');
  assert.equal(planMove(full, to).writes.size, 0);
});

test('the open song comes along with its unsaved changes', () => {
  const open = { ...sky, bpm: 133 };
  const changed = pack({ 'grv8.songs.v1': { list: [{ id: 'my-1', name: 'SKY', project: sky }] }, 'grv8.project.v1': open, 'grv8.unsaved.v1': sky });
  const to = store();
  bring(changed, to);
  assert.deepEqual(read(to, 'grv8.songs.v1').list.map((s) => [s.name, s.project.bpm]), [['SKY', 120], ['SKY 2', 133]]);

  const loose = pack({ 'grv8.project.v1': { ...named('NEW'), song: [], draft: true }, 'grv8.unsaved.v1': 'file' });
  const fresh = store();
  bring(loose, fresh);
  assert.equal(read(fresh, 'grv8.project.v1').name, 'NEW');
  assert.equal(fresh.get('grv8.unsaved.v1'), 'file');
  const used = store();
  used.set('grv8.project.v1', JSON.stringify(named('OTHER')));
  bring(loose, used);
  assert.equal(read(used, 'grv8.project.v1').name, 'OTHER');
  const [kept] = read(used, 'grv8.songs.v1').list;
  assert.equal(kept.name, 'NEW');
  assert.equal(kept.project.draft, undefined);
  assert.ok(kept.project.song.length);
});

test('a full device is left as it was', () => {
  const to = store(3000);
  to.set('grv8.kits.v1', '[]');
  const before = [...to.map];
  assert.equal(applyMove(planMove(full, to), to), false);
  assert.deepEqual([...to.map], before);
});

test('songs that make no sense are left out, the rest comes', () => {
  const to = store();
  const plan = bring(pack({ 'grv8.songs.v1': { list: [{ id: 'my-9', name: 'BAD', project: { tracks: 3 } }, null, { id: 'my-1', name: 'SKY', project: sky }] }, 'grv8.sets.v1': '{', 'grv8.kits.v1': '{"a":1}' }), to);
  assert.equal(plan.skipped, 1);
  assert.equal(read(to, 'grv8.songs.v1').list.length, 1);
});

test('the link from the old address opens, and one that was cut off does not', async () => {
  const link = `#move=${gzipSync(JSON.stringify(full)).toString('base64url')}`;
  assert.deepEqual(await readMoveLink(link), full);
  await assert.rejects(readMoveLink(link.slice(0, -400)));
  await assert.rejects(readMoveLink(`#move=${gzipSync('{"a":1}').toString('base64url')}`));
  assert.equal(isMove(sky), false);
});
