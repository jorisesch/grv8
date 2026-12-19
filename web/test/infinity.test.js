import { test } from 'node:test';
import assert from 'node:assert/strict';
import { INFINITY_SECONDS, buildInfinity, infinityContinues, infinityLabel, infinityNext } from '../src/model/songs-infinity.js';
import { validateProject } from '../src/model/project.js';
import { parsePart, printPart } from '../src/model/notation.js';
import { planMix } from '../src/model/dj.js';
import { nextSongId } from '../src/model/dj.js';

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

test('INFINITY keeps going for six hours, moving key by fifths and tempo slowly, then stops', () => {
  let p = buildInfinity(7);
  let episodes = 1;
  while (infinityContinues(p)) {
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
  const total = p.infinity.seconds + p.infinity.length;
  assert.ok(total >= INFINITY_SECONDS && total < INFINITY_SECONDS + 600, `played ${total} s`);
  assert.ok(episodes > 60, `${episodes} episodes`);
  assert.equal(infinityNext(p), null);
  // after INFINITY, the last album, DJ mode wraps to the first song
  assert.equal(nextSongId('infinity'), 'first-light');
});

test('a project that is not INFINITY never continues as INFINITY', () => {
  const p = buildInfinity(3);
  p.name = 'MY REMIX';
  assert.equal(infinityContinues(p), false);
  assert.equal(infinityContinues({ name: 'INFINITY' }), false);
});
