import test from 'node:test';
import assert from 'node:assert/strict';
import { Sequencer } from '../src/seq/sequencer.js';
import { ARP_FIGURES, ARP_WAYS, arpNotes, startArp } from '../src/model/patterns.js';
import { chordOn } from '../src/model/key.js';
import { makeTrack, validateProject } from '../src/model/project.js';
import { buildTrance } from '../src/model/song-trance.js';
import { seeded } from '../src/model/gen.js';

const midi = (hz) => Math.round(69 + 12 * Math.log2(hz / 440));
const freq = (msg) => { const x = msg[msg.indexOf('freq') + 1]; return midi(typeof x === 'object' ? Object.values(x)[0] : x); };

const locked = (msg, key) => { const at = msg.indexOf(key); return at < 0 ? null : Object.values(msg[at + 1])[0]; };

/** What a row of steps plays: [time in steps, note, cutoff]. */
function played(steps, rng = null) {
  const seq = Object.create(Sequencer.prototype);
  seq.store = { project: { key: { root: 5, scale: 0 }, tracks: [], parts: [] } }; // F minor
  const track = makeTrack('ARP', 'ssaw', {}, {});
  const row = Array.from({ length: Math.ceil(steps.length / 16) * 16 }, (_, i) => steps[i] ?? null);
  const part = { id: 1, length: row.length, tracks: [row] };
  const tied = [];
  const out = [];
  const { random } = Math;
  if (rng) Math.random = rng;
  for (let i = 0; i < row.length; i++) {
    seq.pos = i;
    const msgs = [];
    const later = [];
    seq.playStep(part, i, track, 0, tied, 1, i, { pos: i, seed: 0, buses: {} }, msgs, later);
    for (const m of msgs) out.push([i, freq(m), locked(m, 'cutoff')]);
    for (const [t, list] of later) for (const m of list) out.push([t, freq(m), locked(m, 'cutoff')]);
  }
  Math.random = random;
  return out;
}
const heard = (steps) => played(steps).map(([t, n]) => [t, n]);
const chord = (more) => ({ vel: 0.8, prob: 1, len: 1, notes: [64, 60, 67], ...more });

test('an ARP step plays its chord one note after another, and RETRIG says how fast', () => {
  assert.deepEqual(heard([chord({ len: 4, arp: 'up' }), null, null, null, null]), [[0, 60], [1, 64], [2, 67], [3, 60]]);
  assert.deepEqual(heard([chord({ len: 2, arp: 'down', retrig: 2 }), null, null]), [[0, 67], [0.5, 64], [1, 60], [1.5, 67]]);
  assert.deepEqual(heard([chord({ len: 8, arp: 'up' }), null, chord({ arp: 'down' }), null]), [[0, 60], [1, 64], [2, 67]]);
  assert.deepEqual([0, 1, 2, 3, 4, 5, 6].flatMap((k) => arpNotes({ notes: [60, 64, 67, 72], arp: 'updown' }, k)), [60, 64, 67, 72, 67, 64, 60]);
});

test('without ARP a chord still sounds together, also with RETRIG', () => {
  assert.deepEqual(heard([chord(), null]).map(([t]) => t), [0, 0, 0]);
  assert.deepEqual(heard([chord({ retrig: 2 })]).map(([t]) => t), [0, 0, 0, 0.5, 0.5, 0.5]);
});

test('on a single note ARP goes through the chord of the key', () => {
  assert.deepEqual(heard([chord({ notes: [65], len: 5, arp: 'up' })]).map(([, n]) => n), [65, 68, 72, 77, 65]);
  assert.deepEqual(chordOn(68, 5), [68, 72, 75, 80]); // A flat major in F minor
  assert.deepEqual(chordOn(67, 5), [67, 70, 75, 79]); // no diminished fifth on G
  assert.equal(new Set(heard([chord({ notes: [65], len: 16, arp: 'ripple' })]).map(([, n]) => n)).size, 7);
  // two notes stay those two; a figure needs more than a note and its octave
  assert.deepEqual(heard([chord({ notes: [65, 77], len: 4, arp: 'up' })]).map(([, n]) => n), [65, 77, 65, 77]);
  assert.ok(heard([chord({ notes: [65, 77], len: 16, arp: 'ripple' })]).every(([, n]) => [0, 5, 8].includes(n % 12)));
});

test('turning ARP on makes room for it', () => {
  const row = [chord({ notes: [65, 77] }), null, null, chord(), chord({ len: 8 }), ...Array(11).fill(null)];
  startArp(row, 0, 16, 'up');
  assert.deepEqual([row[0].len, row[0].retrig], [3, 2]);
  startArp(row, 3, 16, 'up');
  assert.deepEqual([row[3].len, row[3].retrig], [1, 2]);
  startArp(row, 4, 16, 'down');
  assert.deepEqual([row[4].len, row[4].retrig], [8, undefined]);
  const alone = [chord(), ...Array(63).fill(null)];
  startArp(alone, 0, 64, 'up');
  assert.deepEqual([alone[0].len, alone[0].retrig], [16, undefined]);
});

test('one chord with a figure is a whole bar, and another chord gives the same figure on its own notes', () => {
  for (const arp of ARP_FIGURES) {
    const bar = heard([chord({ len: 16, arp })]);
    assert.ok(bar.length >= 23 && bar.length <= 32, `${arp} ${bar.length}`);
    assert.ok(bar.every(([, n]) => [0, 4, 7].includes(n % 12)));
    const up = heard([chord({ len: 16, arp, notes: [62, 66, 69] })]);
    assert.deepEqual(up, bar.map(([t, n]) => [t, n + 2]));
  }
});

test('the CUTOFF of an ARP chord slides to that of the next one', () => {
  const cut = played([chord({ len: 4, arp: 'up', locks: { cutoff: 400 } }), null, null, null, chord({ len: 4, arp: 'up', locks: { cutoff: 1600 } })]).map(([, , c]) => Math.round(c));
  assert.deepEqual(cut, [400, 566, 800, 1131, 1600, 1600, 1600, 1600]);
});

test('an ARP chord that CHANCE leaves out stays out as a whole', () => {
  const row = [chord({ len: 8, arp: 'up', prob: 0.5 })];
  assert.equal(played(row, () => 0.9).length, 0);
  assert.equal(played(row, () => 0.1).length, 8);
});

test('the arpeggio of a trance song is one chord per bar', () => {
  const moves = { build: 'gallop', fills: [['answer', 0], ['push', 1]] };
  for (const fast of [null, ...ARP_FIGURES]) for (let seed = 1; seed < 9; seed++) {
    const p = buildTrance({ name: 'X', bpm: 138, moves, rng: seeded(seed), fast });
    const row = (name) => p.parts.find((x) => x.name === name).tracks[p.tracks.findIndex((t) => t.name === 'ARP')].filter(Boolean);
    for (const name of ['ARP IN', 'BREAK', 'DROP']) assert.ok(row(name).length === 4 && row(name).every((s) => s.len === 16 && ARP_WAYS.some(([way]) => way && way === s.arp)));
    assert.ok(!ARP_FIGURES.includes(row('ARP IN')[0].arp));
    assert.equal(row('DROP')[0].arp, fast ?? row('ARP IN')[0].arp);
    validateProject(structuredClone(p));
  }
});
