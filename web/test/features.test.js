import test from 'node:test';
import assert from 'node:assert/strict';
import { MACHINES, FX_PARAMS } from '../src/model/machines.js';
import { applyLfos, lfoValue, LFO_WAVES } from '../src/model/lfo.js';
import { addTrack, copyTrack, demoProject, removeTrack, toggleFill, validateProject, MAX_TRACKS } from '../src/model/project.js';
import { KITS, PRESETS, restoreOriginalKit, applyKit, kitFromProject, roleOfTrack } from '../src/model/presets.js';
import { voiceMessages } from '../src/seq/sequencer.js';
import { SONGS, songFromSearch } from '../src/model/songs.js';
import { CLASSICAL_SONGS } from '../src/model/songs-classical.js';

const arg = (msg, key) => { const i = msg.indexOf(key, 5); return i < 0 ? undefined : msg[i + 1].v ?? msg[i + 1]; };

test('every preset stays inside its machine\'s ranges and every machine has presets', () => {
  for (const [id, m] of Object.entries(MACHINES)) {
    assert.ok(PRESETS[id]?.length >= 3, `${id} has presets`);
    for (const [name, params] of PRESETS[id]) {
      for (const [key, v] of Object.entries(params)) {
        const spec = m.params.find((s) => s.key === key);
        assert.ok(spec, `${id}/${name}: ${key} is a control`);
        assert.ok(v >= spec.min && v <= spec.max, `${id}/${name}: ${key} in range`);
      }
    }
  }
});

test('a kit changes the sounds of every song and leaves the patterns alone', () => {
  for (const song of SONGS) {
    for (const kit of KITS) {
      const p = song.build();
      const before = JSON.stringify(p.parts);
      const pitched = p.tracks.map((t) => t.pitched);
      const names = p.tracks.map((t) => t.name);
      const n = applyKit(p, kit);
      // samplers keep their samples under any kit, and the orchestra its instruments
      const swappable = p.tracks.filter((t) => t.machine !== 'smp' && !MACHINES[t.machine].orchestra).length;
      assert.ok(n >= Math.min(6, swappable), `${kit.name} on ${song.name} changed ${n} tracks`);
      assert.equal(JSON.stringify(p.parts), before);
      assert.deepEqual(p.tracks.map((t) => t.pitched), pitched, 'drums stay drums, notes stay notes');
      assert.deepEqual(p.tracks.map((t) => t.name), names);
      validateProject(p);
    }
  }
});

test('a kit saved from a song gives the same sounds back', () => {
  const a = SONGS[1].build();
  const kit = kitFromProject(a, 'MINE');
  const b = SONGS[1].build();
  applyKit(b, KITS[0]);
  applyKit(b, kit);
  b.tracks.forEach((t, i) => { if (roleOfTrack(a.tracks[i]) !== 'fx') assert.equal(t.machine, a.tracks[i].machine); });
});

test('LFO shapes stay in -1..1 and move the control they aim at', () => {
  for (let w = 0; w < LFO_WAVES.length; w++) {
    for (let pos = 0; pos < 64; pos++) {
      const v = lfoValue({ wave: w, rate: 16 }, pos);
      assert.ok(v >= -1 && v <= 1);
    }
  }
  const p = demoProject();
  const bass = p.tracks[5];
  bass.lfos[0] = { dest: 'cutoff', wave: 0, rate: 16, depth: 1 };
  const up = applyLfos(bass, 4).params.cutoff;
  const down = applyLfos(bass, 12).params.cutoff;
  assert.ok(up > bass.params.cutoff && down < bass.params.cutoff);
  assert.equal(applyLfos(bass, 0).params.cutoff.toFixed(3), bass.params.cutoff.toFixed(3));
  bass.lfos[1] = { dest: 'fxLpf', wave: 3, rate: 8, depth: -1 };
  assert.ok(applyLfos(bass, 0).mix.fxLpf < 20000);
  const spec = MACHINES.bass.params.find((s) => s.key === 'cutoff');
  for (let pos = 0; pos < 32; pos++) { const c = applyLfos(bass, pos).params.cutoff; assert.ok(c >= spec.min && c <= spec.max); }
});

test('voices: a lock beats the LFO, effects travel only when used, acid slides and accents', () => {
  const p = demoProject();
  const bass = p.tracks[5];
  bass.lfos[0] = { dest: 'cutoff', wave: 0, rate: 16, depth: 1 };
  const [plain] = voiceMessages(bass, { vel: 0.8, notes: [33] }, 0.12, { pos: 4 });
  assert.ok(arg(plain, 'cutoff') > bass.params.cutoff);
  assert.equal(arg(plain, 'fxDist'), undefined);
  const [locked] = voiceMessages(bass, { vel: 0.8, notes: [33], locks: { cutoff: 100, fxDist: 0.5 } }, 0.12, { pos: 4 });
  assert.equal(arg(locked, 'cutoff'), 100);
  assert.equal(arg(locked, 'fxDist'), 0.5);
  const acid = addTrack(p, 'acid');
  const [slid] = voiceMessages(p.tracks[acid], { vel: 1, notes: [45] }, 0.12, { pos: 0, from: 33 });
  assert.equal(Math.round(arg(slid, 'from')), 55);
  assert.equal(arg(slid, 'acc'), 1);
  const [dry] = voiceMessages(p.tracks[acid], { vel: 0.8, notes: [45] }, 0.12, { pos: 0 });
  assert.equal(arg(dry, 'from'), undefined);
  assert.equal(arg(dry, 'acc'), 0);
});

test('tracks can be added up to 16 and removed, in every part', () => {
  const p = demoProject();
  while (p.tracks.length < MAX_TRACKS) assert.ok(addTrack(p, 'tom') >= 0);
  assert.equal(addTrack(p, 'tom'), -1);
  assert.equal(new Set(p.tracks.map((t) => t.name)).size, MAX_TRACKS, 'names stay unique');
  for (const part of p.parts) assert.equal(part.tracks.length, MAX_TRACKS);
  const kept = JSON.stringify(p.parts[2].tracks[5]);
  assert.ok(removeTrack(p, 0));
  assert.equal(JSON.stringify(p.parts[2].tracks[4]), kept);
  validateProject(p);
});

test('a project saved before these features still loads', () => {
  const p = JSON.parse(JSON.stringify(demoProject()));
  for (const t of p.tracks) { delete t.lfos; for (const s of FX_PARAMS) delete t.mix[s.key]; }
  delete p.fills;
  p.scenes = [{ mutes: p.tracks.map(() => true) }, null, null, null];
  validateProject(p);
  assert.equal(p.tracks[0].lfos.length, 2);
  assert.equal(p.tracks[0].mix.fxLpf, 20000);
  assert.deepEqual(p.fills, [p.fillPart]);
  assert.equal(p.scenes, undefined, 'the scenes GRV8 had are dropped');
  assert.ok(!p.tracks.some((t) => t.mute));
});

test('several parts can be fills', () => {
  const p = demoProject();
  const other = p.parts[0].id;
  const own = [...p.fills];
  assert.equal(toggleFill(p, other), true);
  assert.equal(p.fills.length, own.length + 1);
  for (const id of own) assert.equal(toggleFill(p, id), false);
  assert.equal(p.fillPart, other);
});

test('every built-in song keeps its own fill and adds two drum fills that no other song has', () => {
  const drums = new Set(['kick', 'clap', 'snare', 'hat', 'perc', 'tom', 'cym', 'smp', 'sweep']);
  const seen = new Map();
  for (const song of SONGS) {
    const p = song.build();
    if (p.infinity) continue; // generated on the spot
    if (CLASSICAL_SONGS.includes(song)) { assert.equal(p.fills.length, 0, song.name); continue; } // played straight
    assert.equal(p.fills.length, 3, song.name);
    assert.equal(p.fills[0], p.fillPart, song.name);
    for (const id of p.fills.slice(1)) {
      const part = p.parts.find((x) => x.id === id);
      assert.equal(part.length, 16, `${song.name} / ${part.name}`);
      part.tracks.forEach((t, i) => assert.ok(!t.some(Boolean) || drums.has(p.tracks[i].machine), `${song.name} / ${part.name} has ${p.tracks[i].name} in it`));
      assert.ok(part.tracks[0].filter(Boolean).length >= 3, `${song.name} / ${part.name} is not led by the kick`);
      const sig = JSON.stringify(part.tracks.map((t) => t.map((x) => (x ? [x.note ?? 0, x.vel] : 0))));
      assert.equal(seen.get(sig), undefined, `${song.name} / ${part.name} is the same as ${seen.get(sig)}`);
      seen.set(sig, `${song.name} / ${part.name}`);
    }
  }
});

test('a song keeps its own build and builds another way the second time', async () => {
  const { BUILD_MOVES, buildLine, randomFill } = await import('../src/model/drum-moves.js');
  const { SONG_MOVES } = await import('../src/model/song-moves.js');
  // every move fits every build length
  for (const [name, move] of Object.entries(BUILD_MOVES)) {
    for (const n of [16, 32, 64]) for (const role of ['kick', 'snare', 'hat', 'perc']) {
      if (move[role]) assert.equal(buildLine(move[role], n, move.end?.[role]).length, n, `${name} ${role} ${n}`);
    }
  }
  const used = new Set(['clapRamp']); // the builds the songs wrote themselves
  for (const song of SONGS) {
    const moves = SONG_MOVES[song.name];
    if (!moves?.build) continue;
    used.add(moves.build);
    const p = song.build();
    const first = p.parts.find((x) => /^(BUILD|LIFT|RISE)$/.test(x.name));
    const second = p.parts.find((x) => x.name === `${first.name} 2`);
    assert.ok(second, `${song.name} has no ${first.name} 2`);
    assert.equal(second.length, first.length, song.name);
    assert.notDeepEqual(second.tracks, first.tracks, song.name);
    const inChain = (part) => p.song.filter((e) => e.part === part.id).length;
    if (inChain(first) + inChain(second) > 1) assert.equal(inChain(second), 1, `${song.name}: the second build is not in the chain`);
  }
  assert.deepEqual([...used].sort(), Object.keys(BUILD_MOVES).sort(), 'a build move is not used by any song');
  // a new fill for any song: one bar of drums, or nothing when there is no kick
  const p = SONGS[0].build();
  const made = randomFill(p.tracks, p.parts[1].tracks[0], () => 0.5);
  assert.match(made.text, /kick: /);
  assert.equal(randomFill(p.tracks.filter((t) => t.machine !== 'kick'), null), null);
});

test('a song\'s own sounds come back after one or more kits', async () => {
  const { activeKit, kitName, restoreOriginalKit } = await import('../src/model/presets.js');
  for (const song of SONGS) {
    const p = song.build();
    const before = JSON.stringify(p.tracks.map((t) => [t.machine, t.params, t.mix]));
    assert.equal(activeKit(p), null);
    applyKit(p, KITS[0]);
    applyKit(p, KITS[3]);
    assert.equal(activeKit(p), KITS[3].name);
    assert.equal(kitName(p), KITS[3].name);
    restoreOriginalKit(p);
    assert.equal(activeKit(p), null);
    assert.equal(kitName(p), p.name, 'its own sounds go by its name');
    assert.equal(JSON.stringify(p.tracks.map((t) => [t.machine, t.params, t.mix])), before, song.name);
  }
});

test('the code view marks one step span per step, like the parser counts them', async () => {
  const { highlight } = await import('../src/ui/code.js');
  const { printPart, tokenize } = await import('../src/model/notation.js');
  for (const song of SONGS) {
    const p = song.build();
    for (const part of p.parts) {
      for (const [ti, line] of printPart(part, p.tracks).split('\n').slice(1).entries()) {
        const spans = (highlight(line).match(/class="st/g) ?? []).length;
        assert.equal(spans, tokenize(line.slice(line.indexOf(':') + 1), p.tracks[ti].pitched).length, `${song.name} / ${part.name}: ${line}`);
      }
    }
  }
  assert.equal((highlight('kick: x..x? ..x. // fill').match(/class="st/g) ?? []).length, 8);
  assert.equal((highlight("bass: a1 . a1' _ c2+e2! .").match(/class="st/g) ?? []).length, 6);
});

test('an engine LFO makes the note read its bus, unless the step locks that control', async () => {
  const { lfoSlots } = await import('../src/model/lfo.js');
  const p = demoProject();
  const track = p.tracks.find((t) => t.machine === 'bass');
  track.lfos[0] = { dest: 'cutoff', wave: 0, rate: 16, depth: 0.5 };
  track.lfos[1] = { dest: 'amp', wave: 0, rate: 4, depth: 1 };
  const slots = lfoSlots(track, 0.125);
  assert.deepEqual(slots.map((s) => s.dest), ['cutoff']); // level is worked out per note
  assert.equal(slots[0].freq, 0.5); // 16 steps of 1/8 s
  assert.ok(slots[0].base > 0 && slots[0].base < 1 && slots[0].curve === 1);
  const arg = (msg, k) => msg[msg.lastIndexOf(k) + 1];
  const [free] = voiceMessages(track, { vel: 0.8, len: 1, notes: [36] }, 0.125, { pos: 1, seed: 0, buses: { cutoff: 70 } });
  assert.equal(arg(free, 'cutoff'), 'c70');
  const [locked] = voiceMessages(track, { vel: 0.8, len: 1, notes: [36], locks: { cutoff: 900 } }, 0.125, { pos: 1, seed: 0, buses: { cutoff: 70 } });
  assert.equal(arg(locked, 'cutoff').v, 900);
  // the level LFO still moves the note's level at its start
  const amp = (pos) => arg(voiceMessages(track, { vel: 0.8, len: 1, notes: [36] }, 0.125, { pos, seed: 0, buses: { cutoff: 70 } })[0], 'amp').v;
  assert.notEqual(amp(1), amp(3));
});

test('a track can be longer or shorter than the others in a part', async () => {
  const { setTrackLength, trackLen, stepAt, resizePart } = await import('../src/model/project.js');
  const p = demoProject();
  const part = p.parts[0];
  const before = JSON.stringify(part.tracks[4]);
  const six = JSON.stringify(part.tracks[5]);
  // grown one step at a time, the way the knob does it
  for (let len = 17; len <= 32; len++) setTrackLength(part, 5, len);
  assert.equal(part.length, 32);
  assert.equal(trackLen(part, 5), 32);
  assert.equal(trackLen(part, 4), 16);
  assert.equal(JSON.stringify(part.tracks[4].slice(0, 16)), before, 'the other track keeps its steps');
  assert.ok(part.tracks[4].slice(16).every((s) => s == null), 'and gets no new ones');
  assert.equal(JSON.stringify(part.tracks[5].slice(0, 16)), six);
  assert.equal(JSON.stringify(part.tracks[5].slice(16)), six, 'the longer track repeats its bar, not its first step');
  for (let i = 0; i < 32; i++) assert.deepEqual(stepAt(part, 4, i), part.tracks[4][i % 16]);
  // back to 16: the part shrinks again
  for (let len = 31; len >= 16; len--) setTrackLength(part, 5, len);
  assert.equal(part.length, 16);
  assert.equal(part.lens, undefined);
  // a short track loops inside the part
  setTrackLength(part, 4, 32);
  assert.equal(part.length, 32);
  assert.deepEqual(stepAt(part, 2, 17), part.tracks[2][1]);
  resizePart(part, 32);
  assert.equal(part.lens, undefined);
  assert.deepEqual(part.tracks[2][17], part.tracks[2][1]);
});

test('every track is 16, 32, 48 or 64 steps long', async () => {
  const { setTrackLength, trackLen, validateProject } = await import('../src/model/project.js');
  const { parsePart } = await import('../src/model/notation.js');
  const p = demoProject();
  const part = p.parts[0];
  setTrackLength(part, 2, 4);
  assert.equal(trackLen(part, 2), 16);
  assert.equal(parsePart('@len 8', p.tracks).length, 16);
  assert.equal(parsePart('@len 24', p.tracks).length, 32);
  setTrackLength(part, 2, 24);
  assert.equal(trackLen(part, 2), 32);
  // a song saved with an 8 step part, one of its tracks 4 steps long: both repeat until the bar is full
  const hit = { vel: 0.8, prob: 1, len: 1 };
  part.length = 8;
  part.lens = p.tracks.map((_, ti) => (ti === 1 ? 4 : 8));
  part.tracks = p.tracks.map((_, ti) => Array.from({ length: 8 }, (_, i) => (i === (ti === 1 ? 1 : 6) ? { ...hit } : null)));
  const old = validateProject(p).parts[0];
  const on = (ti) => old.tracks[ti].flatMap((s, i) => (s ? [i] : []));
  assert.equal(old.length, 16);
  assert.equal(old.lens, undefined);
  assert.deepEqual(on(0), [6, 14]);
  assert.deepEqual(on(1), [1, 5, 9, 13]);
});

test('a note in a higher section makes a track that long, and the longer track sounds the same', async () => {
  const { copyBar, endTrack, reachStep, stepAt, trackLen } = await import('../src/model/project.js');
  const part = demoProject().parts[0];
  const on = () => part.tracks[2].flatMap((s, i) => (s ? [i] : []));
  part.tracks[2] = part.tracks[2].map((_, i) => (i === 3 ? { vel: 0.8, prob: 1, len: 1 } : null));
  reachStep(part, 2, 12);
  assert.equal(trackLen(part, 2), 16, 'inside its length nothing changes');
  reachStep(part, 2, 37);
  assert.equal(trackLen(part, 2), 48);
  assert.equal(part.length, 48, 'the longest track sets the length of the part');
  assert.deepEqual(on(), [3, 19, 35], 'what it repeated until now is written out');
  assert.equal(trackLen(part, 0), 16);
  assert.deepEqual(stepAt(part, 0, 32), part.tracks[0][0]);
  // set by hand: it ends there, and what that adds is empty
  endTrack(part, 2, 16);
  assert.equal(part.length, 16);
  assert.deepEqual(on(), [3]);
  endTrack(part, 2, 64);
  assert.deepEqual([part.length, on()], [64, [3, 19, 35, 51]], 'a longer loop repeats the last sixteen');
  part.tracks[2][20] = { vel: 0.8, prob: 1, len: 1 };
  endTrack(part, 2, 32);
  endTrack(part, 2, 48);
  assert.deepEqual(on(), [3, 19, 20, 35, 36], 'the last sixteen, not the first');
  copyBar(part, 2, 1, 0);
  assert.deepEqual(on(), [3, 4, 19, 20, 35, 36]);
  part.tracks[2][3].vel = 0.1;
  assert.equal(part.tracks[2][19].vel, 0.8, 'a copy goes its own way');
  endTrack(part, 2, 16);
  copyBar(part, 2, 0, 2);
  assert.deepEqual([part.length, on()], [48, [3, 4, 19, 20, 35, 36]], 'copying past the end makes the track longer');
});

test('GEN: a pattern from a few numbers, the same every time, in the scale', async () => {
  const { generate, genDefaults, scaleNotes } = await import('../src/model/gen.js');
  const drum = { pitched: false };
  for (let hits = 0; hits <= 16; hits++) {
    const out = generate(drum, 16, { ...genDefaults(), hits }, []);
    assert.equal(out.filter(Boolean).length, hits);
  }
  // 32 steps repeat the 16-step bar; a turned bar keeps its number of hits
  const long = generate(drum, 32, { ...genDefaults(), hits: 5, rot: 3, seed: 7 }, []);
  assert.equal(long.filter(Boolean).length, 10);
  assert.deepEqual(long.slice(0, 16).map(Boolean), long.slice(16).map(Boolean));

  const bass = { pitched: true, baseNote: 36 };
  const own = Array.from({ length: 16 }, (_, i) => (i % 4 === 0 ? { vel: 0.8, len: 2, notes: [36 + i], locks: { cutoff: 900 } } : null));
  const gen = { ...genDefaults(), hits: 7, seed: 12, scale: 4, range: 12 };
  const a = generate(bass, 16, gen, own);
  assert.deepEqual(a, generate(bass, 16, gen, own));
  assert.notDeepEqual(a, generate(bass, 16, { ...gen, seed: 13 }, own));
  const pool = scaleNotes(bass, own, gen);
  for (const s of a.filter(Boolean)) assert.ok(pool.includes(s.notes[0]), `note ${s.notes[0]} is in the scale`);
  // steps that stay keep their length and locked knobs; DICE off keeps the track's own notes
  assert.deepEqual(a[0].locks, { cutoff: 900 });
  assert.equal(a[0].len, 2);
  const kept = generate(bass, 16, { ...gen, seed: 0, hits: 4 }, own);
  assert.deepEqual(kept.filter(Boolean).map((s) => s.notes[0]), [36, 40, 44, 48]);
  assert.equal(own[0].notes[0], 36, 'the pattern given is not changed');
});

test('GEN: a track with GEN on drifts in small steps and stays in the scale', async () => {
  const { evolve, genDefaults, generate, scaleNotes, seeded } = await import('../src/model/gen.js');
  const bass = { pitched: true, baseNote: 36 };
  const gen = { ...genDefaults(), hits: 6, seed: 3, amount: 0.6, low: 36 };
  const first = generate(bass, 16, gen, []);
  const pool = scaleNotes(bass, first, gen);
  assert.equal(evolve(bass, first, { ...gen, amount: 0 }, seeded(1)), null);
  const rng = seeded(5);
  let cur = first;
  let changes = 0;
  for (let loop = 0; loop < 200; loop++) {
    const next = evolve(bass, cur, gen, rng);
    if (!next) continue;
    changes++;
    assert.ok(next[0], 'the first step stays');
    assert.equal(next.length, 16);
    for (const s of next.filter(Boolean)) assert.ok(pool.includes(s.notes[0]));
    const moved = next.filter((s, i) => JSON.stringify(s) !== JSON.stringify(cur[i])).length;
    assert.ok(moved <= 8, `one loop changes little (${moved} steps)`);
    cur = next;
  }
  assert.ok(changes > 50);
  assert.ok(cur.filter(Boolean).length >= 2 && cur.filter(Boolean).length <= 12);

  const kick = { pitched: false };
  let k = generate(kick, 16, { ...genDefaults(), hits: 4 }, []);
  const r2 = seeded(9);
  for (let loop = 0; loop < 300; loop++) k = evolve(kick, k, { ...genDefaults(), amount: 1 }, r2) ?? k;
  assert.ok(k[0], 'the downbeat is never dropped');
  assert.ok(k.filter(Boolean).length <= 12);

  // with a home pattern, a track at a gentle amount stays close to it however long it runs
  const home = generate(kick, 16, { ...genDefaults(), hits: 4 }, []);
  let cur2 = home;
  let far = 0;
  const r3 = seeded(11);
  for (let loop = 0; loop < 2000; loop++) {
    cur2 = evolve(kick, cur2, { ...genDefaults(), amount: 0.3 }, r3, home) ?? cur2;
    far += cur2.filter((s, i) => !!s !== !!home[i]).length;
  }
  assert.ok(far / 2000 < 2.5, `on average ${(far / 2000).toFixed(2)} steps differ from home`);
});

test('GEN: LOCK keeps what plays as the pattern', async () => {
  const { GenHomes, lockPattern } = await import('../src/model/gen.js');
  const p = demoProject();
  const part = p.parts[0];
  const homes = new GenHomes();
  const now = part.tracks[0].slice(0, 16);
  const same = (a, b) => assert.equal(JSON.stringify(a), JSON.stringify(b));
  same(homes.home(part, 0, now), now);
  // the track evolves: what it drifts around stays put, also through a save and load
  const evolved = now.map((s, i) => (i === 3 ? { vel: 0.45, prob: 1, len: 1 } : s));
  homes.wrote(part.id, 0, evolved);
  for (let k = 0; k < 16; k++) part.tracks[0][k] = evolved[k];
  same(homes.home(part, 0, evolved), now);
  assert.ok(validateProject(JSON.parse(JSON.stringify(p))).parts[0].home[0]);
  // a change by hand while evolving becomes the new centre
  const edited = evolved.map((s, i) => (i === 5 ? { vel: 1, prob: 1, len: 1 } : s));
  assert.ok(homes.home(part, 0, edited)[5]);
  lockPattern(p, 0);
  assert.ok(part.tracks[0][3], 'the changed step stays');
  assert.equal(part.home, undefined);
});

test('text of one track: a line is a bar, and the lines are its length', async () => {
  const { parseTrack, printTrack } = await import('../src/model/notation.js');
  const drum = { name: 'Kick', pitched: false };
  const lead = { name: 'Lead', pitched: true, baseNote: 60 };
  const steps = parseTrack('1:  X... x... x?... o...\n17: x...', drum);
  assert.equal(steps.length, 32);
  assert.deepEqual(steps.map((s, i) => (s ? i : -1)).filter((i) => i >= 0), [0, 4, 8, 12, 16, 20, 24, 28]);
  const text = printTrack({ length: 32, tracks: [steps] }, drum, 0);
  assert.equal(text, '1:   X... x... x?... o...\n17:  x... x... x... x...');
  assert.deepEqual(parseTrack(text, drum), steps);
  // a track shorter than its part prints its own length only; notes and holds come back as they were
  const notes = parseTrack('c3 _ _ .  e3+g3! . . .', lead);
  const part = { length: 64, lens: [16], tracks: [notes] };
  assert.equal(printTrack(part, lead, 0).split('\n').length, 1);
  assert.deepEqual(parseTrack(printTrack(part, lead, 0), lead), notes);
  assert.equal(parseTrack('', drum).length, 16);
  assert.throws(() => parseTrack('x...\nq', drum), /line 2/);
  assert.throws(() => parseTrack('x\nx\nx\nx\nx', drum), /64/);
  // locks stay on steps that stay on
  steps[4].locks = { cutoff: 1 };
  assert.deepEqual(parseTrack(text, drum, steps)[4].locks, { cutoff: 1 });
});

test('the sampler knob covers exactly the built-in sample files, in order', async () => {
  const { readdirSync } = await import('node:fs');
  const { SAMPLE_NAMES, MACHINES } = await import('../src/model/machines.js');
  const files = readdirSync(new URL('../public/samples/', import.meta.url)).filter((f) => f.endsWith('.wav')).sort();
  assert.deepEqual(files.map((f) => f.replace(/^\d+-|\.wav$/g, '')), SAMPLE_NAMES);
  assert.equal(MACHINES.smp.params.find((s) => s.key === 'smp').max, SAMPLE_NAMES.length - 1);
});

test('parseWav reads the built-in samples', async () => {
  const { readFileSync } = await import('node:fs');
  const { parseWav, resample } = await import('../src/engine/samples.js');
  const w = parseWav(new Uint8Array(readFileSync(new URL('../public/samples/04-orch.wav', import.meta.url))));
  assert.equal(w.rate, 48000);
  assert.ok(w.data.length > 40000 && w.data.some((x) => Math.abs(x) > 0.5));
  assert.equal(resample(w.data, 48000, 44100).length, Math.round((w.data.length * 44100) / 48000));
});

test('a new song is empty: one blank part, no chain, and it can keep the old song\'s sounds', async () => {
  const { emptyProject } = await import('../src/model/project.js');
  const fresh = validateProject(emptyProject());
  assert.equal(fresh.parts.length, 1);
  assert.equal(fresh.song.length, 0);
  assert.deepEqual(fresh.fills, []);
  assert.ok(fresh.parts[0].tracks.every((row) => row.length === 16 && row.every((s) => s === null)));
  assert.equal(fresh.parts[0].tracks.length, fresh.tracks.length);
  const song = SONGS.find((x) => x.name === 'FIRST LIGHT').build();
  const kept = validateProject(emptyProject(song));
  assert.deepEqual(kept.tracks.map((t) => t.machine), song.tracks.map((t) => t.machine));
  assert.equal(kept.bpm, song.bpm);
  assert.ok(kept.parts[0].tracks.flat().every((s) => s === null));
  assert.notEqual(kept.tracks, song.tracks, 'the sounds are copied, not shared');
});

test('808 circuit drums keep their roles, so another kit can replace them again', () => {
  const circuit = KITS.find((k) => k.id === '808');
  const p = SONGS[0].build();
  const before = p.tracks.map(roleOfTrack);
  applyKit(p, circuit);
  assert.deepEqual(p.tracks.map(roleOfTrack), before);
  assert.ok(p.tracks.some((t) => t.machine === 'bd8'), 'the kick became a BD8');
  applyKit(p, KITS.find((k) => k.id === '909'));
  assert.ok(!p.tracks.some((t) => /^(bd|sd|cp|hh|cy|cb|tm)8$/.test(t.machine)), 'the 909 kit replaced every 808 circuit drum');
});

test('UMBRA keeps bass, lead and pad distinct when changing kits', () => {
  const project = SONGS.find((s) => s.id === 'first-light').build();
  const roles = project.tracks.map(roleOfTrack);
  applyKit(project, KITS.find((k) => k.id === 'umbra'));
  const voices = project.tracks.filter((t) => t.machine.startsWith('umbra'));
  assert.deepEqual(voices.map(roleOfTrack).sort(), ['bass', 'lead', 'pad']);
  applyKit(project, KITS.find((k) => k.id === '909'));
  assert.deepEqual(project.tracks.map(roleOfTrack), roles);
});

test('kit links change only the linked song and ignore unknown kits', () => {
  const original = songFromSearch('?song=first-light');
  for (const id of ['umbra', 'umbra-gr', 'umbra-dark']) {
    const p = songFromSearch('?song=first-light&kit=' + id).build();
    assert.equal(p.kit.name, KITS.find((k) => k.id === id).name);
    assert.equal(p.tracks.filter((t) => t.machine.startsWith('umbra')).length, 3);
  }
  assert.equal(original.build().kit, undefined);
  assert.equal(songFromSearch('?song=first-light&kit=missing'), original);
  assert.equal(songFromSearch('?kit=umbra'), null);
});

test('Sync pad trim follows the kit without stacking or changing the fader', () => {
  const p = songFromSearch('?song=first-light').build();
  const pad = p.tracks.find((t) => roleOfTrack(t) === 'pad');
  const level = pad.mix.amp;
  const gain = () => arg(voiceMessages(pad, { notes: [60], vel: 1 }, 0.125)[0], 'amp');
  for (const id of ['umbra-ii-sync', 'umbra-ii-sync', 'umbra-ii', 'umbra-ii-grain']) {
    applyKit(p, KITS.find((k) => k.id === id));
    assert.equal(pad.mix.amp, level);
    assert.ok(Math.abs(gain() / level - (id === 'umbra-ii-sync' ? 10 ** (-2 / 20) : 1)) < 1e-6);
  }
});

test('Songs saved with an UMBRA II kit open with its new name, PENUMBRA', () => {
  for (const id of ['umbra-ii', 'umbra-ii-grain', 'umbra-ii-sync']) {
    const kit = KITS.find((k) => k.id === id);
    const p = songFromSearch('?song=first-light').build();
    applyKit(p, kit);
    p.kit.name = kit.name.replace('PENUMBRA', 'UMBRA II');
    assert.equal(validateProject(p).kit.name, kit.name);
  }
});

test('the machine menu lists every built-in machine once', async () => {
  const { MACHINE_GROUPS } = await import('../src/model/machines.js');
  const listed = MACHINE_GROUPS.flatMap((g) => Object.keys(g.machines));
  assert.deepEqual([...listed].sort(), Object.keys(MACHINES).filter((m) => !MACHINES[m].custom).sort());
});

test('copying a track preserves every pattern, independent lengths, locks and original sounds', () => {
  const p = demoProject();
  p.tracks[0].name = 'LONGKICK';
  p.tracks[1].name = 'LONGKIC2';
  p.tracks[0].solo = true;
  p.tracks[0].midi = { ch: 7 };
  const part = p.parts[0];
  part.lens = p.tracks.map((_, i) => i ? part.length : 4);
  part.tracks[0][0] = { notes: [36], locks: { amp: 0.4 } };
  part.home = { 0: structuredClone(part.tracks[0]) };
  const original = structuredClone(p.tracks[0].params);
  applyKit(p, KITS[0]);
  const i = copyTrack(p, 0);
  const copy = p.tracks[i];
  assert.equal(i, 8);
  assert.equal(copy.name, 'LONGKIC3');
  assert.ok(copy.mute && !copy.solo);
  assert.equal(part.lens[i], 4);
  for (const a of p.parts) assert.deepEqual(a.tracks[i], a.tracks[0]);
  assert.deepEqual(part.home[i], part.home[0]);
  assert.notEqual(part.home[i], part.home[0]);
  assert.notEqual(copy.lfos[0], p.tracks[0].lfos[0]);
  assert.notEqual(copy.mix, p.tracks[0].mix);
  copy.midi.ch = 8;
  assert.equal(p.tracks[0].midi.ch, 7);
  part.tracks[i][0].locks.amp = 1;
  assert.equal(part.tracks[0][0].locks.amp, 0.4);
  assert.ok(removeTrack(p, 0));
  assert.ok(part.home[i - 1]);
  restoreOriginalKit(p);
  assert.deepEqual(copy.params, original);
});

test('copying respects the track limit', () => {
  const p = demoProject();
  assert.equal(copyTrack(p, -1), -1);
  while (p.tracks.length < MAX_TRACKS) assert.ok(copyTrack(p, 0) >= 0);
  assert.equal(copyTrack(p, 0), -1);
  assert.equal(p.tracks.length, MAX_TRACKS);
  assert.equal(new Set(p.tracks.map(t => t.name)).size, MAX_TRACKS);
});
