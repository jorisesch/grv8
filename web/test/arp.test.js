import test from 'node:test';
import assert from 'node:assert/strict';
import { Sequencer } from '../src/seq/sequencer.js';
import { ARP_WAYS, arpOrder } from '../src/model/patterns.js';
import { makeTrack, validateProject } from '../src/model/project.js';
import { FAST_ARPS, buildTrance } from '../src/model/song-trance.js';
import { seeded } from '../src/model/gen.js';

const midi = (hz) => Math.round(69 + 12 * Math.log2(hz / 440));
const freq = (msg) => { const x = msg[msg.indexOf('freq') + 1]; return midi(typeof x === 'object' ? Object.values(x)[0] : x); };

/** What a row of steps plays: [time in steps, note]. */
function played(steps) {
  const seq = Object.create(Sequencer.prototype);
  const track = makeTrack('ARP', 'ssaw', {}, {});
  const tied = [];
  const out = [];
  steps.forEach((step, i) => {
    seq.pos = i;
    const msgs = [];
    const later = [];
    const ctx = { pos: i, seed: 0, buses: {} };
    if (step) seq.voices(track, 0, step, tied, 1, i, ctx, msgs, later); else seq.arpGoesOn(track, 0, tied, 1, i, ctx, msgs, later);
    for (const m of msgs) out.push([i, freq(m)]);
    for (const [t, list] of later) for (const m of list) out.push([t, freq(m)]);
  });
  return out;
}
const chord = (more) => ({ vel: 0.8, prob: 1, len: 1, notes: [64, 60, 67], ...more });

test('an ARP step plays its chord one note after another, and RETRIG says how fast', () => {
  assert.deepEqual(played([chord({ len: 4, arp: 'up' }), null, null, null, null]), [[0, 60], [1, 64], [2, 67], [3, 60]]);
  assert.deepEqual(played([chord({ len: 2, arp: 'down', retrig: 2 }), null, null]), [[0, 67], [0.5, 64], [1, 60], [1.5, 67]]);
  assert.deepEqual(played([chord({ len: 8, arp: 'up' }), null, chord({ arp: 'down' }), null]), [[0, 60], [1, 64], [2, 67]]);
  assert.deepEqual(arpOrder([60, 64, 67, 72], 'updown'), [60, 64, 67, 72, 67, 64]);
});

test('without ARP a chord still sounds together, also with RETRIG', () => {
  assert.deepEqual(played([chord(), null]).map(([t]) => t), [0, 0, 0]);
  assert.deepEqual(played([chord({ retrig: 2 })]).map(([t]) => t), [0, 0, 0, 0.5, 0.5, 0.5]);
});

test('every fast arpeggio of a trance song is thirty-seconds in chords, and begins as sixteenths', () => {
  const moves = { build: 'gallop', fills: [['answer', 0], ['push', 1]] };
  for (const fast of Object.keys(FAST_ARPS)) for (let seed = 1; seed < 9; seed++) {
    const p = buildTrance({ name: 'X', bpm: 138, moves, rng: seeded(seed), fast });
    const row = (name) => p.parts.find((x) => x.name === name).tracks[p.tracks.findIndex((t) => t.name === 'ARP')];
    assert.ok(row('ARP IN').every((s) => s && !s.arp && !s.retrig));
    const quick = row('DROP').filter((s) => s.arp);
    assert.ok(quick.length >= 24, `${fast} ${quick.length}`);
    assert.ok(quick.every((s) => s.retrig === 2 && s.notes.length === 2 && s.notes[0] < s.notes[1] && ARP_WAYS.some(([way]) => way === s.arp)));
    validateProject(structuredClone(p));
  }
});
