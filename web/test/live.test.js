import test from 'node:test';
import assert from 'node:assert/strict';
import { Sequencer } from '../src/seq/sequencer.js';
import { nextDjSong, planMix } from '../src/model/dj.js';
import { allSets, findSong } from '../src/model/sets.js';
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

test('a song asked for twice mixes when the part ends, out of the part that plays', () => {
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

test('NEXT SONG is taken back by a second press, a cued part or STOP', () => {
  const s = playing();
  s.dj = { next: () => assert.fail('no mix') };
  s.mixNext();
  s.mixNext(false);
  s.advance();
  s.mixNext();
  s.cue(s.project.parts[1].id);
  s.advance();
  s.mixNext();
  s.stop();
  assert.equal(s.mixSoon, false);
});

test('without a next song a mix that was asked for just goes on with the form', () => {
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

test('SONG lists the order, then what is left out of it; the fills have a row of their own', async () => {
  const { Modes } = await import('../src/ui/modes.js');
  const part = (id) => ({ id, name: id });
  const project = {
    parts: ['A', 'F', 'B', 'C'].map(part), fills: ['F'],
    song: [{ part: 'B', repeat: 1 }, { part: 'A', repeat: 2 }, { part: 'B', repeat: 1 }],
  };
  const all = Modes.prototype.entries.call({ project });
  assert.deepEqual(all.map((e) => e.name), ['B', 'A', 'B', 'C']);
  assert.deepEqual(all.slice(0, 3).map((e) => e.repeats), [-1, -1, 0]);
  assert.deepEqual(all.map((e) => !!e.slot), [true, true, true, false]);
  assert.deepEqual(Modes.prototype.fillEntries.call({ project }).map((e) => e.name), ['F']);
});

test('every button of the modes calls something the app has', async () => {
  const { readFile } = await import('node:fs/promises');
  const read = (name) => readFile(new URL(`../src/ui/${name}`, import.meta.url), 'utf8');
  const app = await read('app.js');
  const called = new Set([...`${await read('modes.js')}${await read('drag.js')}`.matchAll(/\bapp\.(\w+)\(/g)].map((m) => m[1]));
  assert.ok(called.size > 20);
  for (const name of called) assert.match(app, new RegExp(`^  (async )?${name}\\(|this\\.${name} = `, 'm'), `app.${name} is missing`);
});

test('a picked song comes in SET and SONG, and waits while a part is edited', () => {
  const b = findSong('skyline').build();
  let mixes; let editing;
  const start = (mode, index = 0) => {
    const s = playing();
    mixes = 0; editing = false;
    s.dj = { next: () => { mixes++; return b; }, picked: () => true, waits: () => editing };
    s.setPlayMode(mode, index);
    return s;
  };
  const plays = (s) => s.project.song.reduce((n, e) => n + e.repeat, 0) + 1;
  const form = playing().project.song;
  for (const mode of ['song', 'dj']) {
    for (let at = 0; at < form.length; at++) {
      const s = start(mode, at);
      for (let i = 0; i < plays(s) && !s.mix; i++) s.advance();
      assert.equal(mixes, 1, `${mode} from ${at}`);
    }
  }
  // PART and TRACK hold it for as long as they are open, asked for once or twice
  for (const twice of [false, true]) {
    const s = start('dj', 2);
    if (twice) s.mixNext();
    editing = true;
    s.setPlayMode('part');
    const held = s.partId;
    for (let i = 0; i < 50; i++) { s.advance(); assert.equal(s.partId, held); }
    assert.equal(mixes, 0);
    editing = false;
    s.setPlayMode('dj');
    if (twice) { s.advance(); assert.equal(mixes, 1, 'back in SET it comes when the part ends'); }
    for (let i = 0; i < plays(s) && !s.mix; i++) s.advance();
    assert.equal(mixes, 1);
  }
  // a song without an order has only its part, and still lets a picked song in
  const bare = start('part');
  bare.project.song = [];
  bare.advance();
  assert.equal(mixes, 1);
});

test('nothing picked: a song and a part go round, and a mix that has begun ends in the next song', () => {
  const s = playing();
  const b = findSong('skyline').build();
  s.dj = { next: () => b, picked: () => false };
  s.setPlayMode('song');
  for (let i = 0; i < 100; i++) s.advance();
  assert.equal(s.mix, null);
  s.setPlayMode('part');
  s.advance();
  assert.equal(s.mix, null);
  s.setPlayMode('dj');
  s.mixNext();
  s.advance();
  assert.ok(s.mix);
  s.setPlayMode('part');
  assert.ok(s.mix, 'opening another mode does not cut it off');
});

test('SWING goes from what the song has itself to the most there is, and back', () => {
  const s = playing();
  for (const own of [0, 0.12, 1]) {
    s.swingUp = 0;
    assert.equal(s.swing({ swing: own }), own);
    s.swingUp = 1;
    assert.equal(s.swing({ swing: own }), 1);
  }
  s.swingUp = 0;
  assert.equal(s.swing({}), 0);
});
