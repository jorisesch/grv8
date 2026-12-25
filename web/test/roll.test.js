import test from 'node:test';
import assert from 'node:assert/strict';
import { SCALES, seeded, setSongKey } from '../src/model/gen.js';
import { keyOf, pc } from '../src/model/key.js';
import { emptyProject, trackLen, validateProject } from '../src/model/project.js';
import { dicePart, rollRole } from '../src/model/roll.js';
import { allSongs } from '../src/model/sets.js';

const songs = allSongs().map((s) => s.build());
const song = (name) => structuredClone(songs.find((p) => p.name === name));
const steps = (part, ti) => JSON.stringify(part.tracks[ti]);
const minor = SCALES[0][1];

test('a roll keeps every part of every song valid, in its key, and as long as it was', () => {
  songs.forEach((was, n) => {
    const p = structuredClone(was);
    const key = keyOf(p);
    const pick = p.key;
    p.parts.forEach((part, k) => {
      const lens = p.tracks.map((_, ti) => trackLen(part, ti));
      const rolled = dicePart(p, part, seeded(n * 100 + k + 1));
      assert.deepEqual(p.tracks.map((_, ti) => trackLen(part, ti)), lens, `${p.name} ${part.name}`);
      p.tracks.forEach((t, ti) => {
        const row = part.tracks[ti];
        assert.equal(row.length, part.length);
        if (!rolled.includes(ti)) { assert.equal(steps(part, ti), steps(was.parts[k], ti)); return; }
        assert.ok(row.some(Boolean), `${p.name} ${part.name} ${t.name} has steps`);
        row.forEach((s, i) => {
          if (!s) return;
          assert.ok(i + s.len <= lens[ti]);
          assert.equal(!!s.notes, t.pitched);
          for (const x of s.notes ?? []) {
            assert.ok(Number.isInteger(x) && x >= 12 && x <= 112, `${p.name} ${t.name} note ${x}`);
            if (key && k === 0 && (!pick || pick.scale === 0)) assert.ok(minor.includes(pc(x + Math.round(t.mix.transpose ?? 0) - key.minor)), `${p.name} ${t.name} in key`);
          }
        });
      });
    });
    validateProject(structuredClone(p));
  });
});

test('risers, cymbals, samples and kept tracks stay, and so does a track that is only empty here', () => {
  const p = song('ROOFTOPS');
  const intro = p.parts.find((x) => x.name === 'INTRO');
  const drop = p.parts.find((x) => x.name === 'DROP');
  const bass = p.tracks.findIndex((t) => t.name === 'BASS');
  const sweep = p.tracks.findIndex((t) => t.machine === 'sweep');
  assert.equal(rollRole(p.tracks[sweep]), null);
  dicePart(p, intro, seeded(1));
  assert.ok(!intro.tracks[bass].some(Boolean));
  p.tracks[bass].keep = true;
  const was = steps(drop, bass);
  const kick = steps(drop, 0);
  let changed = false;
  for (let n = 1; n < 6; n++) { dicePart(p, drop, seeded(n)); changed ||= steps(drop, 0) !== kick; assert.equal(steps(drop, bass), was); }
  assert.ok(changed);
});

test('an empty song gets a whole groove, and stays in one key and its octaves however often it is rolled', () => {
  const p = emptyProject(null);
  const rolled = dicePart(p, p.parts[0], seeded(3));
  assert.equal(rolled.length, p.tracks.filter(rollRole).length);
  assert.deepEqual(p.key, { root: 9, scale: 0 });
  const reach = () => p.tracks.map((t, ti) => { const all = p.parts[0].tracks[ti].flatMap((s) => s?.notes ?? []); return all.length ? [Math.min(...all), Math.max(...all)] : null; });
  for (let n = 0; n < 200; n++) {
    dicePart(p, p.parts[0], seeded(n));
    reach().forEach((r, ti) => { if (r) assert.ok(r[0] >= p.tracks[ti].baseNote - 6 && r[1] <= p.tracks[ti].baseNote + 18, `${p.tracks[ti].name} stays in its octave: ${r}`); });
  }
  assert.deepEqual(p.key, { root: 9, scale: 0 });
});

test('the chords follow a melodic track that is kept', () => {
  const p = emptyProject(null);
  setSongKey(p, { root: 9, scale: 0 });
  const part = p.parts[0];
  const pad = p.tracks.findIndex((t) => t.machine === 'pad');
  const bass = p.tracks.findIndex((t) => t.machine === 'bass');
  p.tracks[pad].keep = true;
  part.tracks[pad][0] = { vel: 0.8, prob: 1, len: 16, notes: [53, 57, 60] }; // F major
  for (let n = 0; n < 8; n++) {
    dicePart(p, part, seeded(n));
    assert.equal(pc(part.tracks[bass].find(Boolean).notes[0]), 5);
  }
});

test('four on the floor stays that, and a broken beat stays broken', () => {
  const four = (row) => [0, 4, 8, 12].every((k) => row[k]);
  const p = emptyProject(null);
  const [part] = p.parts;
  for (let n = 0; n < 20; n++) { dicePart(p, part, seeded(n)); assert.ok(four(part.tracks[0])); }
  part.tracks[0] = part.tracks[0].map((_, i) => ([0, 10].includes(i) ? { vel: 1, prob: 1, len: 1 } : null));
  for (let n = 0; n < 20; n++) { dicePart(p, part, seeded(n)); assert.ok(!four(part.tracks[0])); }
});
