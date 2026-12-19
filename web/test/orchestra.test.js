import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ORCHESTRA_NAME, buildOrchestra, orchestraLabel } from '../src/model/songs-orchestra.js';
import { validateProject } from '../src/model/project.js';
import { parsePart, printPart } from '../src/model/notation.js';
import { MACHINES } from '../src/model/machines.js';
import { roleOfTrack } from '../src/model/presets.js';

test('ORCHESTRA pieces are valid projects with whole-bar lines, for many seeds', () => {
  for (let seed = 1; seed <= 60; seed++) {
    const p = validateProject(buildOrchestra(seed));
    assert.equal(p.name, ORCHESTRA_NAME);
    assert.equal(p.tracks.length, 8);
    assert.ok(p.tracks.every((t) => MACHINES[t.machine].orchestra), 'only orchestra instruments');
    assert.ok(p.song.length >= 8);
    for (const part of p.parts) {
      for (const line of printPart(part, p.tracks).split('\n').slice(1)) {
        assert.equal(part.length % parsePart(line, p.tracks, null, 1).length, 0, `${seed} ${part.name}: ${line}`);
      }
    }
  }
});

test('every note sits in its instrument\'s range and in the key', () => {
  const ranges = { bow: [28, 100], pizz: [28, 103], wind: [50, 98], brass: [40, 84], piano: [21, 108], mallet: [55, 108], timp: [36, 60] };
  for (let seed = 1; seed <= 60; seed++) {
    const p = buildOrchestra(seed);
    const { root, mode } = p.orchestra;
    // the key's notes, plus the leading tone of the minor key
    const scale = { minor: [0, 2, 3, 5, 7, 8, 10, 11], major: [0, 2, 4, 5, 7, 9, 11], dorian: [0, 2, 3, 5, 7, 9, 10] }[mode];
    for (const part of p.parts) {
      part.tracks.forEach((steps, ti) => {
        const [lo, hi] = ranges[p.tracks[ti].machine];
        for (const s of steps) {
          for (const n of s?.notes ?? []) {
            assert.ok(n >= lo && n <= hi, `${seed} ${part.name} ${p.tracks[ti].name}: note ${n} outside ${lo}-${hi}`);
            assert.ok(scale.includes((((n - root) % 12) + 12) % 12), `${seed} ${part.name} ${p.tracks[ti].name}: note ${n} not in ${mode}`);
          }
        }
      });
    }
  }
});

test('the same seed writes the same piece; kits leave the orchestra alone', () => {
  assert.equal(JSON.stringify(buildOrchestra(42).parts.map((x) => x.tracks)), JSON.stringify(buildOrchestra(42).parts.map((x) => x.tracks)));
  const p = buildOrchestra(5);
  assert.ok(p.tracks.every((t) => roleOfTrack(t) === null));
  assert.match(orchestraLabel(p.orchestra), /^ORCHESTRA · [A-G]#? (MINOR|MAJOR|DORIAN) · \d+$/);
});
