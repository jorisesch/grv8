import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SONGS } from '../src/model/songs.js';
import { CLASSICAL_SONGS } from '../src/model/songs-classical.js';
import { FORMS, buildForm, chainBars, roleOf } from '../src/model/forms.js';
import { euclid, euclidFill, randomize, reverse, shift, thin } from '../src/model/patterns.js';

test('part names map to roles', () => {
  assert.equal(roleOf('INTRO'), 'intro');
  assert.equal(roleOf('PEAK'), 'drop');
  assert.equal(roleOf('BUILD'), 'build');
  assert.equal(roleOf('VERSE'), 'groove');
  assert.equal(roleOf('FILL'), null);
});

test('every form builds a playable chain for every song', () => {
  for (const song of SONGS.filter((s) => !CLASSICAL_SONGS.includes(s))) { // those have the form their composer gave them
    const p = song.build();
    for (const form of FORMS) {
      const chain = buildForm(p, form.id);
      assert.ok(chain.length >= 3, `${song.name} / ${form.name}`);
      for (const e of chain) {
        assert.ok(p.parts.some((x) => x.id === e.part));
        assert.ok(Number.isInteger(e.repeat) && e.repeat >= 1);
        assert.notEqual(e.part, p.fillPart, 'the fill part stays out of the chain');
      }
      const bars = chainBars(p, chain);
      assert.ok(bars >= 16 && bars <= 96, `${song.name} / ${form.name} is ${bars} bars`);
    }
  }
});

test('double drop uses the second drop part when a song has one', () => {
  const p = SONGS.find((s) => s.id === 'night-bus').build();
  const names = buildForm(p, 'double').map((e) => p.parts.find((x) => x.id === e.part).name);
  assert.ok(names.includes('DROP') && names.includes('ROLL'));
});

test('euclid spreads hits evenly', () => {
  const str = (a) => a.map((x) => (x ? 'x' : '.')).join('');
  assert.equal(str(euclid(16, 4)), 'x...x...x...x...');
  assert.equal(str(euclid(8, 3)), 'x..x..x.');
  assert.equal(euclid(16, 5).filter(Boolean).length, 5);
  assert.equal(euclid(16, 0).filter(Boolean).length, 0);
  assert.equal(euclid(16, 16).filter(Boolean).length, 16);
  assert.equal(str(euclid(16, 4, 2)), '..x...x...x...x.');
});

test('pattern tools keep length, notes and locks', () => {
  const track = { pitched: true, baseNote: 33 };
  const steps = new Array(16).fill(null);
  steps[0] = { vel: 1, prob: 1, len: 1, notes: [45], locks: { cutoff: 900 } };
  steps[3] = { vel: 0.8, prob: 1, len: 1, notes: [48] };
  assert.equal(shift(steps, 1)[1].notes[0], 45);
  assert.equal(shift(steps, -1)[15].notes[0], 45);
  assert.equal(reverse(steps)[15].notes[0], 45);
  const filled = euclidFill(steps, track, 4);
  assert.deepEqual(filled.map((s, i) => (s ? i : -1)).filter((i) => i >= 0), [0, 4, 8, 12]);
  assert.deepEqual(filled[0].locks, { cutoff: 900 });
  assert.equal(filled[4].notes[0], 48, 'new steps take the nearest earlier note');
  let seed = 1;
  const rng = () => ((seed = (seed * 48271) % 2147483647) / 2147483647);
  const rnd = randomize(steps, track, 0.5, rng);
  assert.equal(rnd.length, 16);
  assert.ok(rnd.some(Boolean));
  assert.ok(rnd.filter(Boolean).every((s) => [45, 48].includes(s.notes[0])));
  assert.ok(thin(filled).filter(Boolean).length < filled.filter(Boolean).length);
});
