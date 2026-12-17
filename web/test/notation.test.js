import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parsePart, printPart, parseNote, noteName } from '../src/model/notation.js';
import { demoProject } from '../src/model/project.js';

test('notes round-trip', () => {
  assert.equal(parseNote('a4'), 69);
  assert.equal(parseNote('eb2'), parseNote('d#2'));
  assert.equal(noteName(33), 'a1');
});

test('short lines repeat to fill the part', () => {
  const { tracks } = demoProject();
  const r = parsePart('kick: x...', tracks);
  assert.equal(r.length, 16);
  assert.deepEqual(r.tracks[0].map((s) => !!s), [...Array(16)].map((_, i) => i % 4 === 0));
});

test('ties extend note length, chords and modifiers parse', () => {
  const { tracks } = demoProject();
  const r = parsePart('pad: a3+c4+e4! _ _ . c4\'?', tracks, null, 8);
  const s = r.tracks[7];
  assert.deepEqual(s[0].notes, [57, 60, 64]);
  assert.equal(s[0].len, 3);
  assert.equal(s[0].vel, 1);
  assert.equal(s[4].prob, 0.5);
  assert.ok(s[4].vel < 0.5);
});

test('every demo part prints and parses back to the same steps', () => {
  const p = demoProject();
  for (const part of p.parts) {
    const text = printPart(part, p.tracks);
    const back = parsePart(text, p.tracks, part.tracks);
    assert.equal(back.length, part.length);
    for (let t = 0; t < 8; t++) {
      const a = part.tracks[t].map((s) => s && [s.vel, s.prob, s.len, s.notes?.join()]);
      const b = back.tracks[t].map((s) => s && [s.vel, s.prob, s.len, s.notes?.join()]);
      assert.deepEqual(b, a, `${part.name} track ${t}\n${text}`);
    }
  }
});

test('errors name the line', () => {
  const { tracks } = demoProject();
  assert.throws(() => parsePart('kick: x...\nnope: x', tracks), /line 2/);
  assert.throws(() => parsePart('bass: h2', tracks), /h2/);
});
