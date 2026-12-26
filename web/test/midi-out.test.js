import test from 'node:test';
import assert from 'node:assert/strict';
import { REST, knobValues } from '../src/midi/knobs.js';
import { MidiOut } from '../src/midi/out.js';
import { MACHINES } from '../src/model/machines.js';
import { Sequencer } from '../src/seq/sequencer.js';
import { demoProject, makePart, makeTrack, validateProject } from '../src/model/project.js';

globalThis.Worker ??= class { terminate() {} };

const memory = (init = {}) => { const m = { ...init }; return { get: (k) => m[k] ?? null, set: (k, v) => { m[k] = v; }, m }; };
const output = (id, name) => ({ id, name, state: 'connected', sent: [], send(data, at) { this.sent.push({ data: [...data], at }); } });
const access = (...ports) => ({ outputs: new Map(ports.map((p) => [p.id, p])) });

/** A song of one 16-step part on a pretend engine whose clock the test moves. */
function rig(tracks, notation, { store = memory(), port = output('a', 'SYNTH') } = {}) {
  const out = new MidiOut(store);
  out.refresh(access(port));
  if (!out.port) out.choose(port);
  const project = demoProject();
  project.tracks = tracks;
  project.parts = [makePart('A', tracks, notation)];
  project.song = [];
  project.bpm = 125; // a step is 120 ms
  const base = performance.now();
  let t = 0;
  const engine = {
    ready: true, latency: 0.1, outputLatency: 0, now: () => 1000 + t, bundles: [],
    bundle(at, m) { this.bundles.push([at, m]); }, resetLfos() {}, panic() {},
  };
  const seq = new Sequencer({ project, engine });
  seq.later = () => {};
  seq.midiOut = out;
  out.sync = () => { out.offset = 1000 * 1000 - base; }; // engine second 1000 is `base`
  const run = (seconds) => { for (const end = t + seconds; t < end - 1e-9;) { t += 0.02; seq.tick(); out.flush(engine); } };
  const notes = (from = port.sent) => from.filter((e) => (e.data[0] & 0xe0) === 0x80).map((e) => ({ on: e.data[0] >= 0x90, ch: (e.data[0] & 15) + 1, n: e.data[1], v: e.data[2], ms: Math.round(e.at - base) }));
  return { out, port, seq, engine, run, notes, project, start: 150 };
}
const track = (name, machine, ch) => ({ ...makeTrack(name, machine), ...(ch ? { midi: { ch } } : {}) });

test('a MIDI track sends its notes on its channel, in time, and leaves the engine alone', () => {
  const r = rig([track('BASS', 'bass', 3), track('KICK', 'kick')], 'bass: a1 . c2 _  . . . .  . . . .  . . . .\nkick: x... x... x... x...');
  r.seq.play();
  r.run(1);
  const n = r.notes();
  assert.deepEqual(n.filter((x) => x.on).map(({ ch, n: note, ms }) => [ch, note, ms - r.start]), [[3, 33, 0], [3, 36, 240]]);
  assert.deepEqual(n.filter((x) => !x.on).map((x) => x.ms - r.start), [110, 461]); // 0.92 of one step, then of two
  const defs = r.engine.bundles.flatMap(([, m]) => m.map((x) => x[1]));
  assert.ok(defs.length && defs.every((d) => d === 'gb_kick'));
});

test('start, 24 clocks a beat and stop go with the song, and no note is left hanging', () => {
  const r = rig([track('PAD', 'pad', 1), track('KICK', 'kick')], 'pad: a3+c4 _ _ _  _ _ _ _  _ _ _ _  _ _ _ _');
  r.seq.play();
  r.run(0.5);
  const first = r.port.sent.map((e) => e.data[0]);
  assert.ok(first.indexOf(0xfa) < first.indexOf(0xf8) && first.indexOf(0xf8) < first.indexOf(0x90));
  const clocks = r.port.sent.filter((e) => e.data[0] === 0xf8).map((e) => e.at);
  for (let i = 1; i < clocks.length; i++) assert.ok(Math.abs(clocks[i] - clocks[i - 1] - 20) < 0.01);
  r.seq.stop();
  const sent = r.port.sent;
  assert.ok(sent.some((e) => e.data[0] === 0xfc));
  const last = Math.max(...sent.filter((e) => e.data[0] === 0x90).map((e) => e.at));
  const offs = sent.filter((e) => e.data[0] === 0x80);
  assert.deepEqual(offs.map((e) => e.data[1]).sort(), [57, 60]);
  assert.ok(offs.every((e) => e.at > last));
  assert.ok(sent.some((e) => e.data[0] === 0xb0 && e.data[1] === 123));
  const count = sent.length;
  r.run(1);
  assert.equal(sent.length, count, 'silence after stop');
});

test('a note played again gets its note off first', () => {
  const r = rig([track('PAD', 'pad', 1), track('LEAD', 'pad', 1)], 'pad: a3 _ _ _  . . . .  . . . .  . . . .\nlead: . . a3 .  . . . .  . . . .  . . . .');
  r.seq.play();
  r.run(1);
  assert.deepEqual(r.notes().map((x) => x.on), [true, false, true, false]);
});

test('a tied acid note overlaps the next, so a mono synth slides', () => {
  const r = rig([track('ACID', 'acid', 1), track('KICK', 'kick')], 'acid: a1 _ c2 .  . . . .  . . . .  . . . .');
  r.seq.play();
  r.run(1);
  assert.deepEqual(r.notes().map((x) => [x.on, x.n]), [[true, 33], [true, 36], [false, 33], [false, 36]]);
});

test('level and pan are CC 7 and 10; tracks that share a channel put level in the velocity', () => {
  const solo = rig([track('BASS', 'bass', 2), track('KICK', 'kick')], 'bass: a1 a1 a1 a1  . . . .  . . . .  . . . .');
  solo.seq.play();
  solo.run(1);
  assert.deepEqual(solo.port.sent.filter((e) => e.data[0] === 0xb1).map((e) => e.data.slice(1)), [[7, 74], [10, 64]]); // once, not per note
  const kick = track('KICK', 'kick', 10);
  const hat = track('HAT', 'hat', 10);
  hat.mix.amp = 0.35;
  const kit = rig([kick, hat], 'kick: x... x... x... x...\nhat: x... x... x... x...');
  kit.seq.play();
  kit.run(0.3);
  assert.equal(kit.port.sent.filter((e) => e.data[0] === 0xb9).length, 0);
  const hits = kit.notes().filter((x) => x.on);
  assert.deepEqual(hits.map((x) => x.n), [36, 42]); // General MIDI kick and closed hat
  assert.ok(Math.abs(hits[1].v - hits[0].v / 2) <= 1);
});

test('with the synth unplugged the track plays its built-in sound', () => {
  const r = rig([track('BASS', 'bass', 1), track('KICK', 'kick')], 'bass: a1 . . .  . . . .  . . . .  . . . .');
  r.out.refresh(access());
  r.seq.play();
  r.run(0.5);
  assert.equal(r.port.sent.length, 0);
  assert.ok(r.engine.bundles.some(([, m]) => m.some((x) => x[1] === 'gb_bass')));
});

test('the output and the trim are remembered, and a controller port is not offered', () => {
  const store = memory();
  const a = output('a', 'Launchkey DAW');
  const b = output('b', 'IAC Driver Bus 1');
  const one = new MidiOut(store);
  one.refresh(access(a, b), ['a']);
  assert.deepEqual(one.ports, [b]);
  one.choose(b);
  one.setTrim(-999);
  const two = new MidiOut(store);
  two.refresh(access(output('new id', 'IAC Driver Bus 1')));
  assert.equal(two.port.id, 'new id'); // same name, other id
  assert.equal(two.trim, -200);
});

test('a key held on a controller sounds outside until it is let go', () => {
  const port = output('a', 'SYNTH');
  const out = new MidiOut(memory());
  out.refresh(access(port));
  out.choose(port);
  const release = out.live(track('LEAD', 'stab', 5), 60, 90);
  release();
  assert.deepEqual(port.sent.map((e) => e.data), [[0x94, 60, 90], [0x84, 60, 0]]);
});

test('a project keeps a good channel and drops a bad one', () => {
  const p = demoProject();
  p.tracks[0].midi = { ch: 16 };
  p.tracks[1].midi = { ch: 17 };
  const q = validateProject(JSON.parse(JSON.stringify(p)));
  assert.deepEqual(q.tracks[0].midi, { ch: 16 });
  assert.equal(q.tracks[1].midi, undefined);
});

const ccs = (port, ch, num) => port.sent.filter((e) => e.data[0] === (0xb0 | (ch - 1)) && (num == null || e.data[1] === num));

test('a step\'s own sound goes out just before its note, as the distance from the knob', () => {
  const r = rig([track('ACID', 'acid', 3), track('KICK', 'kick')], 'acid: a1 a1 a1 a1  . . . .  . . . .  . . . .');
  const steps = r.project.parts[0].tracks[0];
  steps[1].locks = { cutoff: 1600, res: 0.3, release: 1 }; // the knob is at 400 and 0.8; acid has no release
  steps[2].locks = { cutoff: 1600, fdecay: 0.09, fxLpf: 100 };
  r.seq.play();
  r.run(0.6);
  const ms = (e) => Math.round(e.at - r.out.heardAt(1000)) - r.start;
  const sent = ccs(r.port, 3).filter((e) => e.data[1] > 100);
  assert.deepEqual(sent.map((e) => [ms(e), e.data[1], e.data[2]]), [
    [120, 102, 88], [120, 103, 33], // two octaves up, resonance down by half
    [240, 103, 64], [240, 105, 56], [240, 111, 0],
    [360, 102, 64], [360, 105, 64], [360, 111, 127], // a step without: back to the knob
  ]);
  for (const c of sent) {
    const note = r.port.sent.findIndex((e) => e.data[0] === 0x92 && e.at === c.at);
    assert.ok(note > r.port.sent.indexOf(c));
  }
});

test('stop puts the synth back at rest', () => {
  const r = rig([track('BASS', 'bass', 2), track('KICK', 'kick')], 'bass: a1 . . .  . . . .  . . . .  . . . .');
  r.project.parts[0].tracks[0][0].locks = { cutoff: 1200 };
  r.seq.play();
  r.run(0.5);
  r.seq.stop();
  assert.deepEqual(ccs(r.port, 2, 102).map((e) => e.data[2]), [76, 64]);
});

test('an LFO keeps turning its knob under a long note, but not under a note with its own value', () => {
  const pad = { ...track('PAD', 'pad', 1), lfos: [{ dest: 'cutoff', wave: 2, rate: 16, depth: 1 }] };
  const r = rig([pad, track('KICK', 'kick')], 'pad: a3 _ _ _  _ _ _ _  a3 _ _ _  _ _ _ _');
  r.project.parts[0].tracks[0][8].locks = { cutoff: 3600 }; // an octave over the knob
  r.seq.play();
  r.run(1.9);
  const ms = (e) => Math.round(e.at - r.out.heardAt(1000)) - r.start;
  const cut = ccs(r.port, 1, 102);
  const first = cut.filter((e) => ms(e) < 960);
  assert.ok(first.length > 15);
  for (let i = 1; i < first.length; i++) assert.ok(first[i].data[2] > first[i - 1].data[2]);
  assert.deepEqual(cut.filter((e) => ms(e) >= 960).map((e) => [ms(e), e.data[2]]), [[960, 76]]);
});

test('FM depth goes where cutoff does, and tune is in semitones for drums and samples', () => {
  const values = (machine, locks) => Object.fromEntries(knobValues(track('X', machine), locks, null, 0));
  assert.equal(values('fm', { index: 7 })[102], 76); // from 3: 1 + depth doubles
  assert.equal(values('pluck', { index: 7 })[102], 64); // a pluck has a cutoff
  assert.equal(values('tom', { tune: 220 })[110], 76);
  assert.equal(values('smp', { tune: -5 })[110], 59);
  assert.equal(values('stab', { release: 0.01, attack: 1 })[108], 33);
});

test('every machine is at rest when nothing moves its knobs', () => {
  for (const m of Object.keys(MACHINES)) assert.deepEqual(new Map(knobValues(track('X', m), {}, 0, 0)), REST);
});

test('tracks that share a channel send no sound knobs', () => {
  const r = rig([track('KICK', 'kick', 10), track('HAT', 'hat', 10)], 'kick: x... x... x... x...\nhat: x.x. x.x. x.x. x.x.');
  r.project.parts[0].tracks[1][0].locks = { decay: 0.5 };
  r.seq.play();
  r.run(0.5);
  assert.equal(ccs(r.port, 10).length, 0);
});
