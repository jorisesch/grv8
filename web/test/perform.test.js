import test from 'node:test';
import assert from 'node:assert/strict';
import { Sequencer } from '../src/seq/sequencer.js';
import { nextDjSong, planMix } from '../src/model/dj.js';
import { allSets, findSong } from '../src/model/sets.js';
import { padColumns } from '../src/ui/perform.js';
import { slotAhead } from '../src/model/project.js';

globalThis.Worker ??= class { terminate() {} };

function playing(id = 'first-light') {
  const s = new Sequencer({ project: findSong(id).build(), engine: null });
  s.later = () => {};
  s.playing = true;
  s.setPlayMode('dj', 0);
  s.partId = s.project.song[0].part;
  return s;
}

test('NEXT SONG mixes when the part ends, out of the part that plays', () => {
  const s = playing();
  const b = findSong('skyline').build();
  let mixes = 0;
  s.dj = { next: () => { mixes++; return b; } };
  const drop = s.project.song.findIndex((e) => s.part(e.part).name === 'DROP');
  s.songIndex = drop;
  s.partId = s.project.song[drop].part;
  const from = s.partId;
  s.mixNext();
  assert.equal(mixes, 0, 'nothing happens in the middle of a part');
  s.advance();
  assert.equal(mixes, 1);
  assert.equal(s.partId, from, 'the drop keeps looping under the mix');
  assert.equal(s.mixSoon, false);
  s.advance();
  assert.equal(mixes, 1, 'one press, one mix');
});

test('NEXT SONG is taken back by a second press, a cued part, a loop or STOP', () => {
  const s = playing();
  s.dj = { next: () => assert.fail('no mix') };
  s.mixNext();
  s.mixNext(false);
  s.advance();
  s.mixNext();
  s.cue(s.project.parts[1].id);
  s.advance();
  s.mixNext();
  s.setPlayMode('part');
  s.advance();
  s.setPlayMode('dj');
  s.mixNext();
  s.stop();
  assert.equal(s.mixSoon, false);
});

test('without a next song NEXT SONG just goes on with the form', () => {
  const s = playing();
  s.dj = { next: () => null };
  s.project.song[0].repeat = 1;
  s.mixNext();
  s.advance();
  assert.equal(s.mix, null);
  assert.equal(s.songIndex, 1);
});

test('a mix asked for in a part without a kick loops one that has it', () => {
  const a = findSong('first-light').build();
  const b = findSong('skyline').build();
  const kick = a.tracks.findIndex((t) => t.machine === 'kick');
  const quiet = a.parts[0];
  quiet.tracks[kick] = quiet.tracks[kick].map(() => null);
  assert.equal(planMix(a, b, quiet.id).aPart, planMix(a, b).aPart);
});

test('unqueue lets the part that plays carry on', () => {
  const s = playing();
  s.setPlayMode('part');
  const now = s.partId;
  s.cue(s.project.parts[2].id);
  s.unqueue();
  s.advance();
  assert.equal(s.partId, now);
});

test('pads fill their rows', () => {
  assert.deepEqual([1, 2, 4, 6, 7, 8, 9, 12, 17].map(padColumns), [1, 2, 2, 3, 4, 4, 3, 4, 6]);
});

test('a jump to a part lands on its next slot, and wraps', () => {
  const song = ['A', 'B', 'C', 'B', 'C'].map((part) => ({ part }));
  assert.equal(slotAhead(song, 'B', 0), 1);
  assert.equal(slotAhead(song, 'B', 2), 3);
  assert.equal(slotAhead(song, 'B', 3), 1);
  assert.equal(slotAhead(song, 'X', 0), -1);
});

test('after a guest song the set goes on where it was', () => {
  const set = allSets().find((s) => s.name === 'FESTIVAL');
  const guest = findSong('acid-rain');
  assert.ok(guest && !set.slots.some((x) => x.song.id === guest.id));
  const place = { set: set.id, k: '', i: 1, name: guest.name };
  assert.equal(nextDjSong(guest.build(), place).id, set.slots[1].song.id);
});
