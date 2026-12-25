import test from 'node:test';
import assert from 'node:assert/strict';
import { SCALES } from '../src/model/gen.js';
import { pc } from '../src/model/key.js';
import { validateProject } from '../src/model/project.js';
import { DICE_STYLES, diceAbout, diceSong } from '../src/model/song-dice.js';
import { allSongs } from '../src/model/sets.js';

const plain = (p) => { const c = structuredClone(p); const ids = new Map(c.parts.map((x, i) => [x.id, i])); for (const x of c.parts) x.id = ids.get(x.id); for (const e of c.song) e.part = ids.get(e.part); c.fills = c.fills.map((x) => ids.get(x)); c.fillPart = ids.get(c.fillPart); return c; };

test('every rolled song is a whole, valid song in one key', () => {
  const styles = new Set();
  const names = new Set();
  for (let seed = 1; seed <= 300; seed++) {
    const p = diceSong(seed);
    styles.add(p.diced);
    names.add(p.name);
    const style = DICE_STYLES.find((s) => s.name === p.diced);
    assert.ok(p.bpm >= style.bpm[0] && p.bpm <= style.bpm[1], diceAbout(p));
    const scale = SCALES[p.key.scale][1];
    for (const part of p.parts) {
      part.tracks.forEach((row, ti) => row.forEach((s) => (s?.notes ?? []).forEach((n) => {
        assert.ok(n >= 24 && n <= 100, `${seed} ${p.tracks[ti].name} ${n}`);
        assert.ok(scale.includes(pc(n - p.key.root)), `${seed} ${diceAbout(p)} ${part.name} ${p.tracks[ti].name} ${n}`);
      })));
      assert.ok(part.tracks.some((row) => row.some(Boolean)), `${seed} ${part.name} is empty`);
      assert.equal(part.length % 16, 0);
    }
    assert.equal(p.fills.length, 3);
    assert.ok(p.song.length >= 6 && p.song.every((e) => p.parts.some((x) => x.id === e.part)));
    assert.ok(!p.infinity && p.tracks.every((t) => !t.gen));
    validateProject(structuredClone(p));
  }
  assert.equal(styles.size, DICE_STYLES.length);
  assert.ok(names.size > 270);
});

test('the same seed gives the same song, and a taken name is not given again', () => {
  assert.deepEqual(plain(diceSong(7)), plain(diceSong(7)));
  const { name } = diceSong(7);
  assert.notEqual(diceSong(7, { taken: [name] }).name, name);
  assert.ok(!allSongs().some((s) => s.name === name));
});
