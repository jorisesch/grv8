import test from 'node:test';
import assert from 'node:assert/strict';
import { ROOTS, SCALES, genDefaults, rootOf, scaleStep, withKey } from '../src/model/gen.js';
import { songKey } from '../src/model/key.js';
import { SONGS } from '../src/model/songs.js';
import { demoProject, emptyProject } from '../src/model/project.js';

const scale = (name) => SCALES.findIndex(([n]) => n === name);
const root = (p, ti, gen = {}) => {
  const t = p.tracks[ti];
  return ROOTS[rootOf(t, p.parts[2]?.tracks[ti] ?? [], withKey({ ...genDefaults(), ...gen }, p, t)) + 1];
};

// the keys the songs were written in
const KEYS = {
  'acid-rain': 'A', 'night-bus': 'E', 'aurora-line': 'F#', 'low-tide': 'C', 'neon-static': 'A', voltage: 'G', 'red-shift': 'E',
  sodium: 'B', mirage: 'D', 'kite-string': 'F', overpass: 'E', skyline: 'F', 'high-tide': 'B', slapback: 'G', hammerfall: 'E',
  'low-orbit': 'F', 'long-exposure': 'A', 'violet-hour': 'D', 'hollow-saint': 'D', 'tin-gospel': 'G', 'pale-machine': 'F',
  blackout: 'F', terrace: 'G', sundowner: 'F', 'kill-switch': 'E', 'last-rites': 'C', 'cliff-line': 'F', 'fjord-glass': 'C#', 'midnight-sun': 'B',
};

test('ROOT AUTO is the root of the song, not its lowest note', () => {
  for (const [id, want] of Object.entries(KEYS)) {
    const p = SONGS.find((s) => s.id === id).build();
    assert.equal(ROOTS[songKey(p).minor + 1], want, id);
  }
  for (const id of ['sunlit', 'stargate']) assert.equal(ROOTS[songKey(SONGS.find((s) => s.id === id).build()).major + 1], 'C', id);
  // the bass of FIRST LIGHT dips to G, the song is in A minor
  assert.equal(root(demoProject(), 5), 'A');
});

test('ROOT AUTO follows transpose, ignores diced notes, and a set root wins', () => {
  const p = demoProject();
  assert.equal(root(p, 5, { root: 4 }), 'D#');
  assert.equal(root(p, 5, { scale: scale('MAJOR') }), 'C');
  p.tracks[5].mix.transpose = 2; // written A sounds B: in the written notes home is now G
  assert.equal(root(p, 5), 'G');
  p.tracks[5].mix.transpose = 0;
  p.tracks[5].gen = { ...genDefaults(), seed: 7 };
  for (const part of p.parts) part.tracks[5] = part.tracks[5].map((s) => (s ? { ...s, notes: [37] } : null));
  assert.equal(root(p, 5), 'A');
  const empty = emptyProject();
  assert.equal(songKey(empty), null);
  const ti = empty.tracks.findIndex((t) => t.pitched);
  assert.equal(root(empty, ti), ROOTS[(empty.tracks[ti].baseNote % 12) + 1]);
});

test('a note moves along the scale and steps into it from outside', () => {
  const minor = scale('MINOR');
  assert.equal(scaleStep(57, 1, 9, minor), 59);
  assert.equal(scaleStep(57, 2, 9, minor), 60);
  assert.equal(scaleStep(57, -1, 9, minor), 55);
  assert.equal(scaleStep(58, 1, 9, minor), 59);
  assert.equal(scaleStep(57, 7, 9, minor), 69);
  assert.equal(scaleStep(57, 3, 9, scale('ALL 12')), 60);
  assert.equal(scaleStep(127, 5, 0, scale('ALL 12')), 127);
  assert.equal(scaleStep(0, -5, 0, scale('ALL 12')), 0);
});
