import test from 'node:test';
import assert from 'node:assert/strict';
import { whatChanged } from '../src/model/changes.js';
import { endTrack } from '../src/model/project.js';
import { findSong } from '../src/model/sets.js';

test('UNDO names the track and the part it changed, or only the song', () => {
  const a = findSong('rooftops').build();
  const after = (fn) => { const b = structuredClone(a); fn(b); return whatChanged(a, b); };
  const hit = { vel: 0.8, prob: 1, len: 1 };
  const [kick, clap] = a.tracks.map((t) => t.name);
  const { name } = a.parts[2];
  assert.equal(after((b) => { b.parts[2].tracks[0][1] = hit; }), `${kick} IN ${name}`);
  assert.equal(after((b) => { b.parts[2].tracks[0][1] = hit; b.parts[2].tracks[1][1] = hit; }), name);
  assert.equal(after((b) => { b.tracks[1].mix.amp = 0.111; }), clap);
  assert.equal(after((b) => { endTrack(b.parts[2], 0, 16); }), `${kick} IN ${name}`);
  assert.equal(after((b) => { b.bpm = 99; }), null);
  assert.equal(after((b) => { b.parts.pop(); }), null);
  assert.equal(after((b) => { b.key = { root: 3, scale: 0 }; }), null);
});
