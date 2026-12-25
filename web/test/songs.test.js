import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SONGS, songFromSearch } from '../src/model/songs.js';
import { Store } from '../src/store.js';
import { validateProject } from '../src/model/project.js';
import { parsePart, printPart } from '../src/model/notation.js';

test('song links accept encoded titles, mixed case, extra spaces and library ids', () => {
  for (const search of ['?song=high%20pulpit', '?song=HIGH+Pulpit', '?x=1&song=+high++pulpit%20', '?song=high-pulpit']) {
    assert.equal(songFromSearch(search)?.id, 'high-pulpit');
  }
  for (const song of SONGS) {
    assert.equal(songFromSearch('?song=' + encodeURIComponent(song.name)), song);
    assert.equal(songFromSearch('?song=' + encodeURIComponent(song.id)), song);
  }
});

test('missing, invalid and partial song names leave normal startup alone', () => {
  for (const search of ['', '?song=', '?song=++', '?song=unknown', '?song=%E0%AA', '?song=high', '?other=high-pulpit']) {
    assert.equal(songFromSearch(search), null);
  }
});

test('a song link and DJ handovers leave autosave alone until the first edit', () => {
  const store = new Store(songFromSearch('?song=high%20pulpit'));
  assert.equal(store.project.name, 'HIGH PULPIT');
  assert.equal(store.project.bpm, 125);
  assert.equal(store.saveTimer, null);
  store.replace(songFromSearch('?song=fjord-glass').build(), false);
  assert.equal(store.saveTimer, null);
  store.edit('meta', (project) => { project.name = 'MY REMIX'; });
  assert.ok(store.saveTimer);
  clearTimeout(store.saveTimer);
});

for (const song of SONGS) {
  test(`${song.name} builds a valid project with whole-bar lines`, () => {
    const p = validateProject(song.build());
    assert.equal(p.tracks.length, 8);
    assert.ok(p.song.length > 0);
    for (const entry of p.song) assert.ok(p.parts.some((x) => x.id === entry.part), 'chain names a real part');
    for (const part of p.parts) {
      assert.ok([16, 32, 64].includes(part.length), `${part.name} is ${part.length} steps`);
      assert.ok(part.tracks.some((t) => t.some(Boolean)), `${part.name} has steps`);
      // every printed line must parse back to the same length (no line longer than its part)
      for (const line of printPart(part, p.tracks).split('\n').slice(1)) {
        const n = parsePart(line, p.tracks, null, 1).length;
        assert.equal(part.length % n, 0, `${part.name}: "${line}" has ${n} steps`);
      }
    }
  });
}

test('every song is in exactly one set', async () => {
  const { SETS, SONGS, songSets } = await import('../src/model/songs.js');
  const listed = SETS.flatMap((a) => a.songs);
  assert.equal(new Set(listed).size, listed.length, 'no song is in two sets');
  assert.deepEqual([...listed].sort(), SONGS.map((x) => x.id).sort());
  const sets = songSets();
  assert.equal(sets.length, SETS.length);
  assert.equal(sets.reduce((n, a) => n + a.songs.length, 0), SONGS.length);
});

test('Penumbra set songs are editable standalone projects apart from the endless one', async () => {
  const { songSets } = await import('../src/model/songs.js');
  const set = songSets().find(a => a.name === 'PENUMBRA');
  assert.equal(set.songs.length, 5);
  for (const song of set.songs) {
    const p = song.build();
    assert.equal(p.name, song.name);
    assert.ok(!p.infinity);
    assert.ok(p.tracks.some(t => t.machine.startsWith('u2')));
    const hits = p.parts.flatMap(part => part.tracks.flat()).filter(Boolean);
    assert.equal(new Set(hits).size, hits.length, song.name);
    assert.ok(!song.build().parts.some(part => part.tracks.flat().includes(hits[0])));
  }
  assert.ok(songFromSearch('?song=umbra').build().infinity);
});

test('Event Horizon and Blindfold open from their set and song links', async () => {
  const { songSets } = await import('../src/model/songs.js');
  for (const [set, id, title] of [['TRANCE', 'event-horizon', 'EVENT HORIZON'], ['MASKED BALL', 'blindfold', 'BLINDFOLD']]) {
    const song = songFromSearch('?song=' + id);
    assert.ok(songSets().find(a => a.name === set).songs.includes(song));
    assert.equal(song.build().name, title);
  }
});

test('UMBRA and INFINITY are sets of one song that plays forever', async () => {
  const { setOfSong, songSets } = await import('../src/model/songs.js');
  const { nextDjSong } = await import('../src/model/dj.js');
  for (const name of ['UMBRA', 'INFINITY']) {
    const set = songSets().find((s) => s.name === name);
    assert.deepEqual(set.songs.map((s) => s.name), [name]);
    let p = set.songs[0].build();
    for (let i = 1; i <= 3; i++) {
      p = nextDjSong(p).build();
      assert.equal(p.infinity.episode, i);
      assert.equal(setOfSong(p).name, name);
    }
  }
  assert.equal(setOfSong({ name: 'MY SESSION' }), null);
});
