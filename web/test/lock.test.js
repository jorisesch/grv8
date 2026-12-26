// EDIT LOCK and PART LOCK: a held part goes round, and the song goes on from it (see seq/sequencer.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { Sequencer } from '../src/seq/sequencer.js';
import { findSong } from '../src/model/sets.js';

globalThis.Worker ??= class { terminate() {} postMessage() {} };

const open = (at = 0) => {
  const project = findSong('skyline').build();
  const engine = { ready: true, now: () => 0, latency: 0, resetLfos() {}, panic() {} };
  const s = new Sequencer({ project, engine });
  s.tick = () => {};
  s.later = (t, fn) => fn();
  s.setPlayMode('dj', at);
  return s;
};

test('a held part goes round; let go, the song goes on to the next part', () => {
  const s = open(1);
  s.playing = true;
  s.project.song[1].repeat = 4;
  s.held = true;
  for (let i = 0; i < 9; i++) { s.advance(); assert.equal(s.songIndex, 1); }
  s.held = false;
  s.advance();
  assert.equal(s.songIndex, 2);
  assert.equal(s.partId, s.project.song[2].part);
});

test('let go early, a repeated part plays the rounds it has left', () => {
  const s = open(1);
  s.playing = true;
  s.project.song[1].repeat = 4;
  s.held = true;
  s.advance();
  s.held = false;
  s.advance(); s.advance();
  assert.equal(s.songIndex, 1);
  s.advance();
  assert.equal(s.songIndex, 2);
});

test('a part picked by hand still comes, and is held then', () => {
  const s = open(0);
  s.playing = true;
  s.held = true;
  const to = s.project.song[3].part;
  s.cue(to, 3);
  s.advance();
  assert.equal(s.partId, to);
  s.advance();
  assert.equal(s.songIndex, 3);
});

test('the next song waits for a held part and for unsaved changes, then comes at the end of the song', () => {
  const s = open();
  const last = s.project.song.length - 1;
  let mixes = 0; let unsaved = false;
  s.dj = { next: () => { mixes++; return findSong('skyline').build(); }, picked: () => false, waits: () => unsaved };
  s.setPlayMode('dj', last);
  s.playing = true;
  s.held = true;
  for (let i = 0; i < 9; i++) s.advance();
  assert.equal(mixes, 0);
  s.held = false;
  unsaved = true;
  for (let i = 0; i < 200; i++) s.advance();
  assert.equal(mixes, 0, 'the song goes round instead');
  unsaved = false;
  for (let i = 0; i < 200 && !mixes; i++) s.advance();
  assert.equal(mixes, 1);
});

test('PLAY in PART starts with the open part, also one that is not in the order', () => {
  const s = open(0);
  s.startHere = true;
  s.cue(s.project.song[4].part);
  s.play();
  assert.equal(s.partId, s.project.song[4].part);
  assert.equal(s.project.song[s.songIndex].part, s.partId);
  s.stop();
  const spare = s.project.parts.find((p) => !s.project.song.some((e) => e.part === p.id));
  const at = s.songIndex;
  s.cue(spare.id);
  s.play();
  assert.equal(s.partId, spare.id);
  s.advance();
  assert.equal(s.songIndex, at, 'then the song goes on where it was');
  assert.equal(s.partId, s.project.song[at].part);
});
