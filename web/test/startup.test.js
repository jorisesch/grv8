import test from 'node:test';
import { readdirSync, readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { songFromSearch } from '../src/model/songs.js';
import { parseWav, usesSamples } from '../src/engine/samples.js';
import { SAMPLE_POOL_BYTES, WasmEngine } from '../src/engine/wasm.js';
import { SAW_BUF, SAW_TABLES, sawTableMessages } from '../src/engine/engine.js';
import { SAMPLE_BUF } from '../src/engine/samples.js';
import { b64 } from '../src/model/synthdef.js';

test('only synth-only projects can start before sample buffers are ready', () => {
  for (const id of ['first-light', 'umbra', 'infinity']) {
    assert.equal(usesSamples(songFromSearch('?song=' + id).build()), false);
  }
  const p = songFromSearch('?song=high-pulpit').build();
  assert.equal(usesSamples(p), true);
  assert.equal(usesSamples({ tracks: [], synths: [{ name: 'user' }] }), true);
});

test('a stale sample upload cannot write to a replacement engine', async () => {
  const engine = new WasmEngine();
  const writes = [];
  engine.sonic = { async loadSample(id) {
    writes.push(id);
    engine.generation++;
  } };
  const sample = { bytes: Uint8Array.of(1, 2, 3) };
  await engine.loadSamples([sample, sample], engine.generation);
  assert.equal(writes.length, 1);
});

test('packed audio bytes survive decoding on browsers without fromBase64', () => {
  const bytes = Uint8Array.from({ length: 256 }, (_, i) => i);
  const encoded = b64.encode(bytes);
  assert.deepEqual(b64.decode(encoded), bytes);
  const native = Uint8Array.fromBase64;
  if (native) {
    try {
      Uint8Array.fromBase64 = undefined;
      assert.deepEqual(b64.decode(encoded), bytes);
    } finally { Uint8Array.fromBase64 = native; }
  }
});

test('the supersaw tables stay clear of other buffers and below 20 kHz', () => {
  assert.ok(SAW_BUF + SAW_TABLES <= 199 && 199 < SAMPLE_BUF, 'buffer 199 is the stutter history');
  const messages = sawTableMessages();
  assert.equal(messages.length, SAW_TABLES * 2);
  // the type tags of each /b_gen: buffer, command, flags, then one float per harmonic
  for (let i = 0; i < SAW_TABLES; i++) {
    const text = String.fromCharCode(...messages[i * 2 + 1]);
    const harmonics = text.slice(text.indexOf(',') + 1).match(/^isi(f+)/)[1].length;
    const highest = 55 * 2 ** (i / 2);
    assert.ok(harmonics * highest <= 20000 && (harmonics + 1) * highest > 20000);
  }
});

test('the whole sample bank fits the fixed WASM pool at 48 kHz with room for allocation overhead', () => {
  const dir = new URL('../public/samples/', import.meta.url);
  const samples = readdirSync(dir).filter(name => name.endsWith('.wav'));
  assert.ok(samples.length);
  let bytes = 0;
  for (const name of samples) {
    const { data, rate } = parseWav(readFileSync(new URL(name, dir)));
    bytes += Math.ceil(data.length * 48000 / rate) * Float32Array.BYTES_PER_ELEMENT;
  }
  assert.ok(bytes < SAMPLE_POOL_BYTES * 0.9, `sample bank needs ${bytes} bytes before overhead`);
});

test('memory pressure during reload retires the failed engine before one automatic retry', async () => {
  const engine = new WasmEngine();
  const events = [];
  engine.startSonic = async () => {
    assert.equal(engine.sonic, null);
    events.push('boot');
    engine.sonic = { async shutdown() { events.push('retire'); } };
    if (events.length === 1) throw new RangeError('Out of memory');
  };
  await engine.boot({}, () => false);
  assert.equal(engine.ready, true);
  assert.deepEqual(events, ['boot', 'retire', 'boot']);
  await engine.shutdown();
  assert.equal(engine.sonic, null);
});

test('persistent memory failure stops retrying, and Play can start a clean engine', async () => {
  const engine = new WasmEngine();
  let attempts = 0;
  engine.startSonic = async () => {
    attempts++;
    if (attempts <= 2) throw new RangeError('WebAssembly.Memory: Out of memory');
  };
  await assert.rejects(engine.boot({}, () => false), /Out of memory/);
  assert.equal(engine.status, 'error');
  assert.equal(attempts, 2);
  await engine.boot({}, () => false);
  assert.ok(engine.ready);
});

test('unrelated engine errors are reported immediately', async () => {
  const engine = new WasmEngine();
  let attempts = 0;
  engine.startSonic = async () => { attempts++; throw new Error('bad bank'); };
  await assert.rejects(engine.boot({}, () => false), /bad bank/);
  assert.equal(attempts, 1);
  assert.equal(engine.error, 'bad bank');
});
