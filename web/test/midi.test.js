import test from 'node:test';
import assert from 'node:assert/strict';
import { Pickup } from '../src/midi/pickup.js';
import { LaunchkeyMk4, paletteFor } from '../src/midi/drivers/launchkey-mk4.js';

test('a fader picks up only once it reaches the value', () => {
  const p = new Pickup();
  assert.equal(p.move('a', 0.1, 0.7), false); // far below: nothing happens
  assert.equal(p.move('a', 0.4, 0.7), false);
  assert.equal(p.move('a', 0.69, 0.7), true); // close enough
  assert.equal(p.move('a', 0.5, 0.69), true); // now it follows
});

test('a fast fader that jumps past the value still picks it up', () => {
  const p = new Pickup();
  assert.equal(p.move('a', 0.2, 0.5), false);
  assert.equal(p.move('a', 0.9, 0.5), true);
});

test('pickup lets go when something else moves the value', () => {
  const p = new Pickup();
  assert.equal(p.move('a', 0.5, 0.5), true);
  assert.equal(p.move('a', 0.52, 0.9), false); // a song loaded, the value is now 0.9
});

test('part colours map to palette colours, dim is two on', () => {
  assert.equal(paletteFor('#ff0000'), 5);
  assert.equal(paletteFor('#ff0000', true), 7);
  assert.equal(paletteFor('#00ff00'), 21);
  assert.equal(paletteFor('#777777'), 3);
});

// A pretend keyboard and a pretend GRV-8, to check the driver's wiring.
function rig(names = ['Launchkey MK4 49 MIDI', 'Launchkey MK4 49 DAW']) {
  const sent = [];
  const port = (name, i) => ({ id: `p${i}`, name, onmidimessage: null, send: (b) => sent.push([...b]) });
  const ins = names.map(port);
  const outs = names.map(port);
  const access = { inputs: new Map(ins.map((p) => [p.id, p])), outputs: new Map(outs.map((p) => [p.id, p])) };
  const calls = [];
  const log = (name) => (...a) => calls.push([name, ...a]);
  const host = {
    playing: false, songMode: false, recording: false, page: 'trig', trackIndex: 0, trackCount: 10, partCount: 3, hasFill: true,
    part: (i) => (i < 3 ? { name: `P${i}`, color: '#ff0000', current: i === 0, queued: i === 1 } : null),
    currentPart: () => ({ name: 'P0' }),
    track: (i) => (i < 10 ? { name: `T${i}`, mute: i === 2, solo: false, arm: false, selected: i === 0, level: 0.5, levelText: '50%' } : null),
    knob: () => ({ label: 'VEL', unit: 0.5, text: '80' }),
    masterVolume: () => 0.6,
    wake() {}, allNotesOff() {},
    ...Object.fromEntries(['cuePart', 'toggleMute', 'toggleSolo', 'selectTrack', 'toggleArm', 'turnKnob', 'releaseKnob', 'setTrackLevel',
      'setMasterVolume', 'noteOn', 'noteOff', 'setHot', 'play', 'stop', 'fillDown', 'fillUp', 'stutterDown', 'stutterUp', 'movePage', 'undo', 'redo'].map((n) => [n, log(n)])),
  };
  const ports = LaunchkeyMk4.find(access);
  const d = new LaunchkeyMk4(host, ports, { sysex: true, pickup: new Pickup() });
  d.open();
  return { d, sent, calls, ports, daw: (...b) => ports.input.onmidimessage({ data: b }), keys: (...b) => ports.keys.onmidimessage({ data: b }) };
}

test('finds the DAW and keys ports and switches DAW mode on', () => {
  const { ports, sent } = rig();
  assert.equal(ports.input.name, 'Launchkey MK4 49 DAW');
  assert.equal(ports.keys.name, 'Launchkey MK4 49 MIDI');
  assert.deepEqual(sent[0], [0x9f, 0x0c, 0x7f]);
  // part 1 plays (bright red), part 2 is queued (flashes), part 4 does not exist (off)
  assert.ok(sent.some((m) => m.join() === [0x90, 0x60, 5].join()));
  assert.ok(sent.some((m) => m.join() === [0x91, 0x61, 5].join()));
  assert.ok(sent.some((m) => m.join() === [0x90, 0x63, 0].join()));
  // track 3 is muted: dim red pad, and the button under its fader is dark
  assert.ok(sent.some((m) => m.join() === [0x90, 0x72, 7].join()));
  assert.ok(sent.some((m) => m.join() === [0xb0, 0x27, 0].join()));
  assert.ok(sent.some((m) => m.join() === [0xb0, 0x26, 3].join()));
});

test('an older Launchkey is left alone', () => {
  const access = { inputs: new Map([['a', { id: 'a', name: 'LKMK3 DAW Out' }]]), outputs: new Map() };
  assert.equal(LaunchkeyMk4.find(access), null);
});

test('pads, buttons, knobs, faders and keys reach GRV-8', () => {
  const { daw, keys, calls } = rig();
  daw(0x90, 0x61, 100); // top pad 2: cue part 2
  daw(0x90, 0x72, 100); // bottom pad 3: select track 3
  daw(0xb0, 0x3f, 127); daw(0x90, 0x70, 100); daw(0xb0, 0x3f, 0); // shift + bottom pad 1: solo
  daw(0xb0, 0x26, 127); // button under fader 2: mute track 2
  daw(0xbf, 0x56, 66); // knob 2: two clicks right
  daw(0xbe, 0x56, 0); // knob 2 let go
  daw(0xbf, 0x05, 64); // fader 1 at the level: picks up
  daw(0xb0, 0x68, 127); daw(0xb0, 0x68, 0); // FILL tap
  daw(0xb0, 0x34, 127); // next page
  keys(0x90, 60, 100); keys(0x80, 60, 0);
  keys(0xe0, 0, 64); // pitch wheel centre
  const names = calls.map((c) => c[0]);
  assert.deepEqual(calls.find((c) => c[0] === 'cuePart'), ['cuePart', 1]);
  assert.deepEqual(calls.find((c) => c[0] === 'toggleMute'), ['toggleMute', 1]);
  assert.deepEqual(calls.find((c) => c[0] === 'toggleSolo'), ['toggleSolo', 0]);
  assert.deepEqual(calls.find((c) => c[0] === 'selectTrack'), ['selectTrack', 2]);
  assert.deepEqual(calls.find((c) => c[0] === 'turnKnob'), ['turnKnob', 1, 2, false]);
  assert.deepEqual(calls.find((c) => c[0] === 'releaseKnob'), ['releaseKnob', 1]);
  assert.equal(calls.find((c) => c[0] === 'setTrackLevel')[1], 0);
  assert.ok(names.includes('fillDown') && names.includes('fillUp'));
  assert.deepEqual(calls.find((c) => c[0] === 'movePage'), ['movePage', 1]);
  assert.deepEqual(calls.find((c) => c[0] === 'noteOn'), ['noteOn', 60, 100]);
  assert.deepEqual(calls.find((c) => c[0] === 'noteOff'), ['noteOff', 60]);
  assert.deepEqual(calls.find((c) => c[0] === 'setHot'), ['setHot', 'filter', 8192 / 16383]);
});

test('a fader far from the value waits and says so', () => {
  const { daw, calls, sent } = rig();
  daw(0xbf, 0x05, 10);
  assert.equal(calls.some((c) => c[0] === 'setTrackLevel'), false);
  assert.ok(sent.some((m) => m[0] === 0xf0 && String.fromCharCode(...m.slice(9, -1)).includes('MOVE UP')));
});

test('track arrows move the faders, buttons and bottom pads to tracks 9-16', () => {
  const { daw, calls } = rig();
  daw(0xb0, 0x66, 127);
  daw(0x90, 0x71, 100);
  daw(0xb0, 0x25, 127);
  assert.deepEqual(calls.find((c) => c[0] === 'selectTrack'), ['selectTrack', 9]);
  assert.deepEqual(calls.find((c) => c[0] === 'toggleMute'), ['toggleMute', 8]);
});

test('the native bridge looks like Web MIDI to the drivers', async () => {
  const { nativeMidiAccess } = await import('../src/midi/native.js');
  const listeners = {};
  const sent = [];
  let ports = { inputs: [{ id: '1', name: 'Launchkey MK4 49 DAW' }], outputs: [{ id: '2', name: 'Launchkey MK4 49 DAW' }] };
  const plugin = {
    list: async () => ports,
    send: (x) => sent.push(x),
    addListener: async (ev, fn) => { listeners[ev] = fn; },
  };
  const access = await nativeMidiAccess(plugin);
  const got = [];
  access.inputs.get('1').onmidimessage = (e) => got.push([...e.data]);
  listeners.message({ id: '1', data: [0x90, 0x60, 100] });
  access.outputs.get('2').send([0x9f, 0x0c, 0x7f]);
  assert.deepEqual(got, [[0x90, 0x60, 100]]);
  assert.deepEqual(sent, [{ id: '2', data: [0x9f, 0x0c, 0x7f], at: 0 }]);
  let changed = false;
  access.onstatechange = () => { changed = true; };
  ports = { inputs: [], outputs: [] };
  await listeners.devices();
  assert.equal(access.inputs.size, 0);
  assert.ok(changed);
});

test('the MIDI monitor shows what comes in and still hands it to the driver', async () => {
  const { Midi } = await import('../src/midi/midi.js');
  const said = [];
  const got = [];
  const input = { id: 'a', name: 'Launchkey MK4 49 DAW Out', onmidimessage: null };
  const output = { id: 'b', name: 'Launchkey MK4 49 DAW In', send() {} };
  class Fake {
    static label = 'FAKE';
    static find() { return { input, output }; }
    constructor() {}
    get id() { return input.id; }
    open() { input.onmidimessage = (e) => got.push([...e.data]); }
    refresh() {}
    close() {}
  }
  const app = { say: (t) => said.push(t) };
  const midi = new Midi(app, [Fake]);
  midi.access = { inputs: new Map([['a', input]]), outputs: new Map([['b', output]]) };
  midi.scan();
  input.onmidimessage({ data: Uint8Array.from([0xb0, 0x73, 0x7f]) });
  assert.deepEqual(got, [[0xb0, 0x73, 0x7f]]);
  assert.match(said.at(-1), /DAW Out: B0 73 7F/);
});

test('Launchkey Function holds stutter and releases it on disconnect', () => {
  const { d, daw, calls } = rig();
  daw(0xb0, 0x69, 127);
  daw(0xb0, 0x69, 0);
  daw(0xb0, 0x69, 127);
  d.close();
  assert.deepEqual(calls.filter(([name]) => name.startsWith('stutter')).map(([name]) => name),
    ['stutterDown', 'stutterUp', 'stutterDown', 'stutterUp']);
});
