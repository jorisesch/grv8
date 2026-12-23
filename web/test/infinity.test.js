import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildUmbra, buildInfinity, infinityContinues, infinityLabel, infinityNext } from '../src/model/songs-infinity.js';
import { validateProject } from '../src/model/project.js';
import { parsePart, printPart } from '../src/model/notation.js';
import { planMix } from '../src/model/dj.js';
import { songFromSearch } from '../src/model/songs.js';

const SIX_HOURS = 6 * 3600;

test('INFINITY episodes are valid projects with whole-bar lines, for many seeds', () => {
  for (let seed = 1; seed <= 60; seed++) {
    const p = validateProject(buildInfinity(seed));
    assert.equal(p.name, 'INFINITY');
    assert.equal(p.tracks.length, 8);
    assert.ok(p.song.length > 0);
    for (const part of p.parts) {
      for (const line of printPart(part, p.tracks).split('\n').slice(1)) {
        assert.equal(part.length % parsePart(line, p.tracks, null, 1).length, 0, `${seed} ${part.name}: ${line}`);
      }
    }
    assert.ok(p.tracks.filter((t) => t.gen?.on).length === 4, 'hats, percussion, bass and lead evolve');
  }
});

test('the same seed writes the same episode', () => {
  assert.deepEqual(JSON.stringify(buildInfinity(42).parts.map((p) => p.tracks)), JSON.stringify(buildInfinity(42).parts.map((p) => p.tracks)));
});

test('INFINITY keeps going past six hours, moving key by fifths and tempo slowly', () => {
  let p = buildInfinity(7);
  let episodes = 1;
  while (p.infinity.seconds < SIX_HOURS) {
    const next = infinityNext(p, 1000 + episodes);
    const a = p.infinity;
    const b = next.infinity;
    assert.equal(b.episode, a.episode + 1);
    assert.equal(b.seconds, a.seconds + a.length);
    assert.ok([0, 5, 7].includes((b.root - a.root + 12) % 12), 'same key or a fifth away');
    assert.ok(Math.abs(b.bpm - a.bpm) <= 2, 'tempo glides');
    assert.ok(b.bpm >= 118 && b.bpm <= 130);
    assert.ok(planMix(p, next).bars > 0);
    assert.ok(infinityLabel(b).startsWith(`INFINITY ${b.episode + 1} · `));
    p = next;
    episodes++;
  }
  assert.ok(episodes > 60);
  assert.ok(infinityContinues(p));
  assert.equal(infinityNext(p).name, 'INFINITY');
});

test('a project that is not INFINITY never continues as INFINITY', () => {
  const p = buildInfinity(3);
  p.name = 'MY REMIX';
  assert.equal(infinityContinues(p), false);
  assert.equal(infinityContinues({ name: 'INFINITY' }), false);
});

test('UMBRA keeps its own sounds through six hours of DJ transitions', () => {
  let p = buildUmbra(42);
  assert.equal(p.tracks[7].machine, 'u2gr');
  const palettes = new Set();
  for (let seed = 1; p.infinity.seconds < SIX_HOURS; seed++) {
    assert.ok(seed < 500);
    validateProject(p);
    assert.equal(p.name, 'UMBRA');
    assert.ok(infinityLabel(p.infinity).startsWith('UMBRA '));
    assert.equal(p.tracks[5].machine, 'u2va');
    assert.ok(['u2hs', 'u2pls'].includes(p.tracks[6].machine));
    assert.ok(['u2gr', 'u2wt'].includes(p.tracks[7].machine));
    palettes.add(p.infinity.palette);
    const next = infinityNext(p, seed);
    assert.notEqual(next.infinity.palette, p.infinity.palette);
    assert.equal(next.infinity.episode, p.infinity.episode + 1);
    assert.ok(!planMix(p, next).cut);
    p = next;
  }
  assert.equal(palettes.size, 3);
  assert.equal(infinityNext(p).name, 'UMBRA');
});

test('ordinary songs loop in place and channel links keep their chosen kit', () => {
  assert.equal(infinityNext(songFromSearch('?song=first-light').build()), null);
  const p = songFromSearch('?song=infinity&kit=umbra-gr').build();
  assert.equal(infinityNext(p).kit.name, 'UMBRA GRAIN');
});
