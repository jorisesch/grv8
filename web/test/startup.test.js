import test from 'node:test';
import assert from 'node:assert/strict';
import { songFromSearch } from '../src/model/songs.js';
import { usesSamples } from '../src/engine/samples.js';
import { WasmEngine } from '../src/engine/wasm.js';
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
