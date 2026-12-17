import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SONGS } from '../src/model/songs.js';
import { validateProject } from '../src/model/project.js';
import { parsePart, printPart } from '../src/model/notation.js';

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

test('every song is in exactly one album', async () => {
  const { ALBUMS, SONGS, songAlbums } = await import('../src/model/songs.js');
  const listed = ALBUMS.flatMap((a) => a.songs);
  assert.equal(new Set(listed).size, listed.length, 'no song is in two albums');
  assert.deepEqual([...listed].sort(), SONGS.map((x) => x.id).sort());
  const albums = songAlbums();
  assert.equal(albums.length, ALBUMS.length);
  assert.equal(albums.reduce((n, a) => n + a.songs.length, 0), SONGS.length);
});
