import test from 'node:test';
import assert from 'node:assert/strict';
import { addToChord, clearStep, lastNote, letterNote, moveSteps, roomFor, nudgeVel, setOctave, tieStep, toggleChance, transposeStep, writeStep } from '../src/model/step-edit.js';
import { printPart } from '../src/model/notation.js';

const tracks = [{ name: 'KICK', machine: 'kick', pitched: false }, { name: 'BASS', machine: 'bass', pitched: true, baseNote: 36 }];
const part = () => ({ id: 'p', length: 16, tracks: [new Array(16).fill(null), new Array(16).fill(null)] });
const line = (p, ti) => printPart(p, tracks).split('\n')[ti + 1].split(':')[1].trim();

test('hits, rests and the velocity levels', () => {
  const p = part();
  writeStep(p, 0, 0);
  writeStep(p, 0, 4, { vel: 1 });
  writeStep(p, 0, 8, { vel: 0.45 });
  nudgeVel(p, 0, 8, 1);
  toggleChance(p, 0, 12) ; // nothing there: no change
  writeStep(p, 0, 12);
  toggleChance(p, 0, 12);
  assert.equal(line(p, 0), 'x... X... x... x?...');
  clearStep(p, 0, 4);
  assert.equal(line(p, 0), 'x... .... x... x?...');
});

test('notes, chords, octaves, holds', () => {
  const p = part();
  writeStep(p, 1, 0, { notes: [45] });
  tieStep(p, 1, 1);
  tieStep(p, 1, 2);
  writeStep(p, 1, 4, { notes: [letterNote('c', false, lastNote(p, 1, 4))] });
  addToChord(p, 1, 4, 52);
  writeStep(p, 1, 8, { notes: [45] });
  transposeStep(p, 1, 8, 12);
  setOctave(p, 1, 0, 1);
  assert.equal(line(p, 1).split(/\s+/).slice(0, 9).join(' '), 'a1 _ _ . c3+e3 . . . a3');
  // writing inside a held note cuts the hold there
  writeStep(p, 1, 1, { notes: [40] });
  assert.equal(line(p, 1).split(/\s+/).slice(0, 3).join(' '), 'a1 e2 .');
});

test('letters land on the note closest to the last one; shift is sharp', () => {
  assert.equal(letterNote('a', false, 48), 45); // a2 is closer to c3 than a3
  assert.equal(letterNote('f', true, 48), 54);
  assert.equal(letterNote('e', true, 48), 52, 'no e#');
});

test('a track shorter than the part writes into its loop', () => {
  const p = part();
  p.lens = [4, 16];
  writeStep(p, 0, 6);
  assert.ok(p.tracks[0][2]);
});

test('a dragged note leaves its chord with its settings, joins another one, and a group moves as one', () => {
  const row = () => { const r = new Array(16).fill(null); r[0] = { vel: 1, prob: 1, len: 3, notes: [60, 64], locks: { cutoff: 500 } }; r[4] = { vel: 0.5, prob: 1, len: 1, notes: [55] }; return r; };
  const from = row();
  const one = moveSteps(from, { steps: [0], note: 64, by: 2, pitch: (n) => n + 1, base: 48 });
  assert.deepEqual(one[0].notes, [60]);
  assert.deepEqual(one[2], { vel: 1, prob: 1, len: 3, notes: [65], locks: { cutoff: 500 } });
  assert.deepEqual(from, row(), 'the row it came from is not touched');
  const joined = moveSteps(from, { steps: [0], note: 60, by: 4, base: 48 });
  assert.deepEqual([joined[0].notes, joined[4].notes, joined[4].vel], [[64], [55, 60], 0.5]);
  const both = moveSteps(from, { steps: [0, 4], by: 11, pitch: (n) => n + 12, base: 48 });
  assert.deepEqual([both[0], both[4], both[11].notes, both[15].notes], [null, null, [72, 76], [67]]);
  assert.equal(moveSteps(from, { steps: [0], by: 15, base: 48 })[15].len, 1, 'cut at the end of the track');
  const up = moveSteps(from, { steps: [0], note: 60, pitch: () => 62, base: 48 });
  assert.deepEqual(up[0].notes, [62, 64]);
  const drums = moveSteps([{ vel: 1 }, { vel: 0.3 }], { steps: [0], by: 1 });
  assert.deepEqual([drums[0], drums[1].vel], [null, 1]);
});

test('a note can be stretched up to the next one or the end of the track', () => {
  const row = new Array(16).fill(null);
  row[2] = { len: 1 }; row[6] = { len: 1 }; row[10] = { len: 9 }; row[12] = { len: 1 };
  assert.deepEqual([roomFor(row, 2), roomFor(row, 6), roomFor(row, 12)], [4, 4, 4]);
  assert.equal(roomFor(row, 10), 9, 'longer by the knob stays');
  assert.equal(roomFor([{ len: 1 }, ...new Array(63).fill(null)], 0), 32);
});
