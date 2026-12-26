import test from 'node:test';
import assert from 'node:assert/strict';

// What a device holds from when BAITHOVEN was a built-in song.
const { SONGS, songFromSearch } = await import('../src/model/songs.js');
const version = { ...SONGS[0].build(), name: 'BAITHOVEN', bpm: 99 };
const slot = (song) => ({ k: `k-${song}`, song });
const boot = async (tag, versions) => {
  const saved = new Map([
    ['grv8.versions.v1', JSON.stringify(versions)],
    ['grv8.sets.v1', JSON.stringify({
      own: [{ id: 'set-a', name: 'MINE', slots: ['skyline', 'baithoven', 'concrete'].map(slot) }, { id: 'set-b', name: 'ONLY', slots: [slot('baithoven')] }],
      edited: { REMAKES: ['baithoven', 'fun-elise'].map(slot) }, draft: {},
    })],
  ]);
  globalThis.localStorage = { getItem: (k) => saved.get(k) ?? null, setItem: (k, v) => saved.set(k, v), removeItem: (k) => saved.delete(k) };
  return { saved, sets: await import(`../src/model/sets.js?${tag}`) };
};
const ids = (set) => set.slots.map((s) => s.song.id);

test('a song that was taken out is skipped by the sets that had it, and its link opens nothing', async () => {
  const { sets } = await boot('plain', {});
  assert.equal(songFromSearch('?song=baithoven'), null);
  assert.equal(sets.findSong('baithoven'), null);
  assert.deepEqual(ids(sets.findSet('set-a')), ['skyline', 'concrete']);
  assert.deepEqual(ids(sets.findSet('set-b')), []);
  assert.deepEqual(ids(sets.findSet('REMAKES')), ['fun-elise']);
  // it was open, or playing in a set, when the app updated
  const at = sets.locate(version, { set: 'set-a', k: 'k-baithoven', i: 1, name: 'BAITHOVEN' });
  assert.equal(at.gone, true);
  assert.equal(sets.nextPlace(at).name, 'CONCRETE');
  assert.equal(sets.nextPlace({ set: sets.findSet('set-b'), i: 0, gone: true }), null);
  assert.equal(sets.saveSong(version).own, true, 'and SAVE keeps it as a song of your own');
});

test('a version someone saved of it becomes a song of their own, in the same places', async () => {
  const { sets, saved } = await boot('version', { baithoven: version, skyline: { ...SONGS.find((s) => s.id === 'skyline').build(), bpm: 101 } });
  const song = sets.findSong('baithoven');
  assert.equal(song.own, true);
  assert.equal(song.build().bpm, 99);
  assert.deepEqual(ids(sets.findSet('set-a')), ['skyline', 'baithoven', 'concrete']);
  assert.deepEqual(Object.keys(JSON.parse(saved.get('grv8.versions.v1'))), ['skyline'], 'versions of built-in songs stay');
  assert.equal(sets.deleteSong('baithoven'), true);
  assert.equal(sets.findSong('baithoven'), null);
});
