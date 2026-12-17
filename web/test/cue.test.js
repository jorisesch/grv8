import test from 'node:test';
import assert from 'node:assert/strict';
import { Sequencer } from '../src/seq/sequencer.js';

// the sequencer's clock runs in a browser Worker; these tests never start it
globalThis.Worker ??= class { terminate() {} };

// A sequencer with no engine: only the part/chain bookkeeping of advance() is exercised.
function seqFor(song) {
  const parts = ['INTRO', 'BUILD', 'DROP'].map((id) => ({ id, name: id, length: 16, tracks: [] }));
  const s = new Sequencer({ project: { parts, song: song.map((part) => ({ part, repeat: 1 })) }, engine: null });
  s.later = () => {};
  s.playing = true;
  return s;
}

test('cueing the part that plays repeats it, also in song mode', () => {
  const s = seqFor(['INTRO', 'BUILD', 'DROP']);
  s.setSongMode(true, 1);
  s.partId = 'BUILD';
  s.cue('BUILD');
  assert.equal(s.queued, 'BUILD');
  s.advance();
  assert.equal(s.partId, 'BUILD');
  assert.equal(s.songIndex, 1);
  s.advance();
  assert.equal(s.partId, 'DROP', 'then the chain carries on');
});

test('jumping to a later entry of a part that is in the chain twice lands on that entry', () => {
  const s = seqFor(['INTRO', 'BUILD', 'DROP', 'BUILD', 'DROP']);
  s.setSongMode(true, 0);
  s.partId = 'INTRO';
  s.cue('BUILD', 3);
  assert.equal(s.songIndex, 0, 'the chain moves only when the part ends');
  s.advance();
  assert.equal(s.songIndex, 3);
  s.advance();
  assert.equal(s.partId, 'DROP');
  assert.equal(s.songIndex, 4);
});

test('outside song mode, cueing the playing part keeps it looping and drops another cue', () => {
  const s = seqFor([]);
  s.partId = 'BUILD';
  s.cue('DROP');
  s.cue('BUILD');
  s.advance();
  assert.equal(s.partId, 'BUILD');
});
