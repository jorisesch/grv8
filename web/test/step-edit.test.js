import test from 'node:test';
import assert from 'node:assert/strict';
import { addToChord, clearStep, lastNote, letterNote, nudgeVel, setOctave, tieStep, toggleChance, transposeStep, writeStep } from '../src/model/step-edit.js';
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
