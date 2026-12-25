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
  s.setPlayMode('song', 1);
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
  s.setPlayMode('song', 0);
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

test('PART holds the current part, SONG wraps the chain and with nothing picked DJ alone triggers a mix', () => {
  const s = seqFor(['INTRO', 'BUILD', 'DROP']);
  let mixes = 0;
  s.dj = { next: () => { mixes++; return null; } };
  s.setPlayMode('dj', 1);
  s.partId = 'BUILD';
  s.cue('DROP', 2);
  s.setPlayMode('part');
  s.advance();
  assert.equal(s.partId, 'BUILD');
  s.setPlayMode('song');
  s.advance();
  assert.equal(s.partId, 'DROP');
  s.advance();
  assert.equal(s.partId, 'INTRO');
  assert.equal(mixes, 0);
  s.setPlayMode('dj');
  s.advance();
  s.advance();
  assert.equal(mixes, 1);
});

test('changing between DJ and SONG preserves repeats and lets a mix that has begun go on', () => {
  const s = seqFor(['INTRO', 'DROP']);
  s.project.song[0].repeat = 4;
  s.setPlayMode('song', 0);
  s.advance();
  s.setPlayMode('dj');
  assert.equal(s.songRepeat, 1);
  s.setPlayMode('song');
  assert.equal(s.songRepeat, 1);
  s.setPlayMode('dj', 1);
  const mix = s.mix = {};
  s.setPlayMode('song');
  assert.equal(s.mix, mix);
  assert.equal(s.playMode, 'song');
});

test('empty arrangements stay in PART', () => {
  const s = seqFor([]);
  for (const mode of ['dj', 'song']) {
    s.setPlayMode(mode);
    assert.equal(s.playMode, 'part');
  }
});

test('PART honors a part cued from the grid and then repeats it', () => {
  const s = seqFor(['INTRO', 'BUILD', 'DROP']);
  s.setPlayMode('dj', 0);
  s.cue('BUILD');
  s.setPlayMode('part');
  s.advance();
  assert.equal(s.partId, 'BUILD');
  s.advance();
  assert.equal(s.partId, 'BUILD');
});

test('a part with something new to hear plays one round more, then the form goes on', () => {
  const s = seqFor(['INTRO', 'BUILD', 'DROP']);
  s.setPlayMode('song', 1);
  s.partId = 'BUILD';
  s.oneMore();
  s.oneMore(); // twice in one round is still one round more
  s.advance();
  assert.equal(s.partId, 'BUILD');
  assert.equal(s.songIndex, 1);
  s.advance();
  assert.equal(s.partId, 'DROP');
  s.oneMore();
  s.cue('INTRO', 0);
  s.advance();
  assert.equal(s.partId, 'INTRO', 'a part that was picked still comes next');
  s.advance();
  assert.equal(s.partId, 'BUILD');
});

test('the part you hear is the one that plays, and when stopped the one PLAY starts with', () => {
  const s = seqFor(['INTRO', 'BUILD', 'DROP']);
  s.setPlayMode('song', 2);
  s.partId = 'BUILD';
  assert.equal(s.heardPart().id, 'BUILD');
  s.playing = false;
  assert.equal(s.heardPart().id, 'DROP');
});
