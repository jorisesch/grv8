import test from 'node:test';
import assert from 'node:assert/strict';
import { Sequencer } from '../src/seq/sequencer.js';
import { SONGS, songSets } from '../src/model/songs.js';
import { MIX_BARS, SWAP_BAR, mixBpm, mixGain, nextDjSong, planMix, shapeTrack } from '../src/model/dj.js';

globalThis.Worker ??= class { terminate() {} };

const build = (id) => SONGS.find((s) => s.id === id).build();

/** The regular built-in songs in the order DJ mode reaches them, from the first one on. */
function djOrder() {
  const order = [];
  for (let id = 'first-light'; !order.includes(id); id = nextDjSong(build(id)).id) order.push(id);
  return order;
}
const nextSongId = (id) => nextDjSong(build(id)).id;

test('DJ goes round the songs of a set; UMBRA and INFINITY keep playing themselves', () => {
  assert.equal(nextDjSong(build('first-light')).id, 'skyline');
  assert.equal(nextDjSong(build('afterglow')).id, 'wire');
  for (const set of songSets().filter((x) => !x.songs[0].channel)) {
    const ids = set.songs.map((x) => x.id);
    assert.deepEqual(ids.map(nextSongId), [...ids.slice(1), ids[0]], set.name);
  }
  assert.equal(nextDjSong({ name: 'MY SESSION' }), null);
  for (const id of ['umbra', 'infinity']) {
    const p = build(id);
    const next = nextDjSong(p).build();
    assert.equal(next.name, p.name);
    assert.equal(next.infinity.episode, p.infinity.episode + 1);
  }
});

test('every song can mix into the next: a kick on both sides, a part to loop and one to carry on from', () => {
  const club = songSets().filter((s) => s.name !== 'CLASSICAL' && !s.songs[0].channel).flatMap((s) => s.songs.map((x) => x.id));
  assert.ok(club.length > djOrder().length);
  for (const id of club) {
    const a = build(id);
    const b = build(nextSongId(id));
    const plan = planMix(a, b);
    assert.ok(plan.kickA >= 0 && plan.kickB >= 0, `${id}: kicks`);
    assert.ok(a.parts.some((p) => p.id === plan.aPart), `${id}: A part`);
    assert.ok(b.parts.some((p) => p.id === plan.bPart), `${id}: B part`);
    assert.ok(plan.bNext >= 0 && plan.bNext < Math.max(1, b.song.length), `${id}: B carries on`);
    // the mix is a whole number of B's part, so B is on its first step at the handover
    const bLen = b.parts.find((p) => p.id === plan.bPart).length;
    assert.equal((plan.bars * 16) % bLen, 0, `${id}: B part fits the mix`);
  }
});

test('a song without a kick plays to its end, and one with a kick echoes out into it', () => {
  const classical = songSets().find((s) => s.name === 'CLASSICAL').songs.map((x) => x.id);
  for (const id of classical) {
    const a = build(id);
    const plan = planMix(a, build(nextSongId(id)));
    const last = a.parts.find((p) => p.id === a.song.at(-1).part);
    assert.ok(plan.cut && plan.playOut, id);
    assert.equal(plan.aPart, last.id, id);
    assert.equal(plan.bars * 16, last.length, `${id}: its last part once`);
    assert.equal(plan.bNext, 0, `${id}: the next piece starts at its top`);
    const track = a.tracks[0];
    assert.deepEqual(shapeTrack(plan, 'a', 0, track, plan.bars - 0.1).mix, track.mix, `${id}: no fade, no echo`);
    assert.equal(mixGain(plan, 'b', 'music', 0), 0);
  }
  const into = planMix(build('skyline'), build('canon-in-d'));
  assert.ok(into.cut && !into.playOut);
  const outOf = planMix(build('canon-in-d'), build('skyline'));
  assert.ok(outOf.playOut);
  assert.equal(outOf.bNext, 0);
});

test('kick and bass hand over on the swap bar, never two at once', () => {
  const plan = planMix(build('first-light'), build('skyline'));
  for (let bar = 0; bar < MIX_BARS; bar += 0.25) {
    for (const role of ['kick', 'bass']) {
      const a = mixGain(plan, 'a', role, bar);
      const b = mixGain(plan, 'b', role, bar);
      assert.ok(!(a > 0 && b > 0), `${role} doubled at bar ${bar}`);
      assert.ok(a > 0 || b > 0, `${role} missing at bar ${bar}`);
    }
  }
  assert.equal(mixGain(plan, 'b', 'kick', SWAP_BAR), 1);
  assert.equal(mixGain(plan, 'a', 'drums', MIX_BARS), 0);
  assert.equal(mixGain(plan, 'b', 'music', MIX_BARS), 1);
});

test('the tempo glides to the next song by the swap; far apart tempos cut instead', () => {
  const plan = planMix(build('first-light'), build('skyline')); // 126 -> 128
  assert.equal(mixBpm(plan, 0), 126);
  assert.equal(mixBpm(plan, 6), 127);
  assert.equal(mixBpm(plan, SWAP_BAR), 128);
  const cut = planMix(build('palm-shadow'), build('night-bus')); // 124 -> 174
  assert.ok(cut.cut);
  assert.equal(cut.bNext, 0, 'B starts from its top after a cut');
  assert.equal(mixGain(cut, 'b', 'drums', 1), 0);
});

test("A's kick turns into B's kick sound before the swap", () => {
  const a = build('first-light');
  const b = build('skyline');
  const plan = planMix(a, b);
  const ka = a.tracks[plan.kickA];
  const kb = { ...b.tracks[plan.kickB], params: { ...b.tracks[plan.kickB].params } };
  const key = Object.keys(kb.params).find((k) => typeof kb.params[k] === 'number');
  kb.params[key] = ka.params[key] + 10;
  assert.equal(shapeTrack(plan, 'a', plan.kickA, ka, 2, kb).params[key], ka.params[key]);
  assert.equal(shapeTrack(plan, 'a', plan.kickA, ka, 6, kb).params[key], ka.params[key] + 5);
  assert.equal(shapeTrack(plan, 'a', plan.kickA, ka, SWAP_BAR, kb), null, 'B plays the kick from the swap');
});

test('the sequencer mixes at the end of the chain and hands over to the next song', () => {
  const store = { project: build('first-light') };
  const sent = [];
  let clock = 0;
  store.engine = { ready: true, latency: 0.1, now: () => clock, bundle: (t, msgs) => sent.push(...msgs), resetLfos() {}, panic() {} };
  const seq = new Sequencer(store);
  seq.later = () => {};
  const next = build('skyline');
  let handedOver = null;
  seq.dj = {
    next: () => JSON.parse(JSON.stringify(next)),
    handover: (b, plan) => { handedOver = plan; for (const k of Object.keys(store.project)) delete store.project[k]; Object.assign(store.project, b); },
  };
  seq.setPlayMode('dj', store.project.song.length - 2);
  seq.play();
  let mixSeen = false;
  for (let guard = 0; guard < 20000 && !handedOver; guard++) {
    clock += 0.02;
    seq.tick();
    if (seq.mix) mixSeen = true;
  }
  assert.ok(mixSeen, 'a mix started');
  assert.ok(handedOver, 'and handed over');
  assert.equal(store.project.name, next.name);
  assert.equal(seq.songIndex, handedOver.bNext);
  assert.equal(seq.partId, store.project.song[handedOver.bNext].part);
  assert.equal(seq.tempo(), next.bpm);
  assert.ok(sent.some((m) => m[1] === 'gb_kick'));
  seq.ticker?.terminate?.();
});
