import test from 'node:test';
import assert from 'node:assert/strict';
import { SCALES, seeded } from '../src/model/gen.js';
import { MACHINES } from '../src/model/machines.js';
import { dicePart } from '../src/model/roll.js';
import { pc } from '../src/model/key.js';
import { validateProject } from '../src/model/project.js';
import { DICE_STYLES, diceAbout, diceSong } from '../src/model/song-dice.js';
import { allSongs } from '../src/model/sets.js';

const plain = (p) => { const c = structuredClone(p); const ids = new Map(c.parts.map((x, i) => [x.id, i])); for (const x of c.parts) x.id = ids.get(x.id); for (const e of c.song) e.part = ids.get(e.part); c.fills = c.fills.map((x) => ids.get(x)); c.fillPart = ids.get(c.fillPart); return c; };

test('every rolled song is a whole, valid song in one key', () => {
  const styles = new Set();
  const names = new Set();
  for (let seed = 1; seed <= 300; seed++) {
    const p = diceSong(seed);
    styles.add(p.diced);
    names.add(p.name);
    const style = DICE_STYLES.find((s) => s.name === p.diced);
    assert.ok(p.bpm >= style.bpm[0] && p.bpm <= style.bpm[1], diceAbout(p));
    const scale = SCALES[p.key.scale][1];
    for (const part of p.parts) {
      part.tracks.forEach((row, ti) => row.forEach((s) => (s?.notes ?? []).forEach((n) => {
        assert.ok(n >= 24 && n <= 100, `${seed} ${p.tracks[ti].name} ${n}`);
        assert.ok(scale.includes(pc(n - p.key.root)), `${seed} ${diceAbout(p)} ${part.name} ${p.tracks[ti].name} ${n}`);
      })));
      assert.ok(part.tracks.some((row) => row.some(Boolean)), `${seed} ${part.name} is empty`);
      assert.equal(part.length % 16, 0);
    }
    assert.equal(p.fills.length, 3);
    assert.ok(p.song.length >= 6 && p.song.every((e) => p.parts.some((x) => x.id === e.part)));
    assert.ok(!p.infinity && p.tracks.every((t) => !t.gen));
    validateProject(structuredClone(p));
  }
  assert.equal(styles.size, DICE_STYLES.length);
  assert.ok(names.size > 270);
});

test('a trance song opens slowly, sweeps its filters on from part to part and has an arpeggio and a lead of its own', () => {
  for (let seed = 1; seed <= 60; seed++) {
    const p = diceSong(seed, { style: 'TRANCE' });
    const ti = (name) => p.tracks.findIndex((t) => t.name === name);
    const part = (name) => p.parts.find((x) => x.name === name);
    const seconds = (list) => list.reduce((sum, e) => sum + e.repeat * p.parts.find((x) => x.id === e.part).length, 0) * 15 / p.bpm;
    const plays = (e, name) => p.parts.find((x) => x.id === e.part).tracks[ti(name)].some(Boolean);
    const lead = p.song.findIndex((e) => plays(e, 'LEAD'));
    assert.ok(seconds(p.song.slice(0, p.song.findIndex((e) => plays(e, 'ARP')))) > 38, 'the arpeggio waits');
    assert.ok(seconds(p.song.slice(0, lead)) > 65, 'the lead waits longer');
    assert.ok(seconds(p.song) > 180 && seconds(p.song) < 270, `${seconds(p.song)} s`);
    assert.ok(part('DROP').tracks[ti('ARP')].some(Boolean) && part('DROP').tracks[ti('LEAD')].some(Boolean));
    const cutoffs = ['ARP IN', 'ARP UP'].flatMap((n) => part(n).tracks[ti('ARP')].filter(Boolean).map((s) => s.locks.cutoff));
    assert.ok(cutoffs.every((c, i) => !i || c >= cutoffs[i - 1]) && cutoffs.at(-1) > cutoffs[0] * 4);
    assert.ok(part('BUILD').tracks[ti('CLAP')].slice(56).every((s) => s.retrig === 2));
    const pans = (name) => part('DROP').tracks[ti(name)].filter(Boolean).map((s) => s.locks?.pan ?? p.tracks[ti(name)].mix.pan);
    assert.ok(Math.min(...pans('ARP')) < -0.4 && Math.max(...pans('ARP')) > 0.4, 'the arpeggio moves from left to right');
    for (const name of ['KICK', 'BASS', 'LEAD']) assert.ok(pans(name).every((x) => x === 0), `${name} in the middle`);
    assert.ok(p.parts.every((x) => p.song.some((e) => e.part === x.id) || p.fills.includes(x.id)), 'no part is left over');
    for (const t of p.tracks) for (const c of MACHINES[t.machine].params) for (const x of p.parts) for (const s of x.tracks[p.tracks.indexOf(t)]) {
      const v = s?.locks?.[c.key] ?? t.params[c.key];
      assert.ok(v >= c.min && v <= c.max, `${t.name} ${c.key} ${v}`);
    }
  }
});

test('the dice for a part leave its filter sweep in place', () => {
  const p = diceSong(3, { style: 'TRANCE' });
  const part = p.parts.find((x) => x.name === 'ARP UP');
  const arp = p.tracks.findIndex((t) => t.name === 'ARP');
  dicePart(p, part, seeded(5));
  const cutoffs = part.tracks[arp].filter(Boolean).map((s) => s.locks.cutoff);
  assert.ok(cutoffs.every((c, i) => !i || c >= cutoffs[i - 1]) && cutoffs.at(-1) > cutoffs[0]);
});

test('the same seed gives the same song, and a taken name is not given again', () => {
  assert.deepEqual(plain(diceSong(7)), plain(diceSong(7)));
  const { name } = diceSong(7);
  assert.notEqual(diceSong(7, { taken: [name] }).name, name);
  assert.ok(!allSongs().some((s) => s.name === name));
});
