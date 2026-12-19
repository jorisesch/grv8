// Renders a built-in song to a WAV file offline, with the native scsynth in non-real-time
// mode, so a song can be heard (or measured) without a browser. A developer tool: it needs
// SuperCollider's scsynth on the PATH and plays the song chain straight through (no G
// evolving, no probabilities other than 1, no fills).
//
//   node scripts/render-song.mjs <song id> [out.wav] [--bars N] [--seed N] [--solo N]
//
// --solo N plays only track N (from 1), to check one instrument's level.
//
// The ORCHESTRA and INFINITY songs take --seed, so a piece can be rendered again.

import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SONGS } from '../src/model/songs.js';
import { buildOrchestra } from '../src/model/songs-orchestra.js';
import { buildInfinity } from '../src/model/songs-infinity.js';
import { stepAt } from '../src/model/project.js';
import { MACHINES } from '../src/model/machines.js';
import { voiceMessages, stepDuration } from '../src/seq/sequencer.js';
import { BUS, GROUP_VOICES, GROUP_FX, MASTER_NODE } from '../src/engine/engine.js';
import { encodeBundle, encodeMessage, f } from '../src/engine/osc.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const opt = (name) => { const i = args.indexOf(`--${name}`); return i < 0 ? null : Number(args.splice(i, 2)[1]); };
const maxBars = opt('bars') ?? Infinity;
const seed = opt('seed');
const solo = opt('solo');
const [id = 'orchestra', out = `${id}.wav`] = args;

const builders = { orchestra: buildOrchestra, infinity: buildInfinity };
const song = SONGS.find((s) => s.id === id);
if (!song) throw new Error(`no song ${id}`);
const project = seed != null && builders[id] ? builders[id](seed) : song.build();
if (solo != null) project.tracks.forEach((track, i) => { track.mute = i !== solo - 1; });

const bundles = [];
const at = (t, msgs) => bundles.push(encodeBundle(t === 1 ? 1.000001 : t, msgs));
at(0, [
  ['/d_loadDir', join(root, 'public', 'synthdefs')],
  ['/g_new', GROUP_VOICES, 0, 0],
  ['/g_new', GROUP_FX, 3, GROUP_VOICES],
  ['/s_new', 'gb_master', MASTER_NODE, 0, GROUP_FX, 'musicBus', BUS.music, 'drumBus', BUS.drums, 'rev', BUS.rev, 'dly', BUS.dly, 'key', BUS.key,
    'dlyTime', f((60 / project.bpm) * 0.75), ...Object.entries(project.master).flatMap(([k, v]) => [k, f(v)])],
]);

let t = 0.05;
let pos = 0;
const dur = stepDuration(project.bpm);
const chain = project.song.length ? project.song : [{ part: project.parts[0].id, repeat: 1 }];
const tied = [];
outer: for (const entry of chain) {
  const part = project.parts.find((p) => p.id === entry.part);
  for (let r = 0; r < entry.repeat; r++) {
    for (let i = 0; i < part.length; i++) {
      if (pos / 16 >= maxBars) break outer;
      const msgs = [];
      project.tracks.forEach((track, ti) => {
        let step = stepAt(part, ti, i);
        if (!step || track.mute) return;
        const m = MACHINES[track.machine];
        if (m.pitched && !step.notes && tied[ti]) step = { ...step, notes: [tied[ti]] };
        if (m.pitched && step.notes?.length) tied[ti] = step.notes[0];
        msgs.push(...voiceMessages(track, step, dur, { pos, seed: ti }));
      });
      const swing = i % 2 === 1 ? (project.swing ?? 0) * 0.5 * dur : 0;
      if (msgs.length) at(t + swing, msgs);
      t += dur;
      pos++;
    }
  }
}
at(t + 6, [['/c_set', 0, 0]]); // let the last notes and the reverb ring out

const dir = mkdtempSync(join(tmpdir(), 'grv8-render-'));
const score = join(dir, 'score.osc');
writeFileSync(score, Buffer.concat(bundles.map((b) => {
  const len = Buffer.alloc(4);
  len.writeInt32BE(b.length);
  return Buffer.concat([len, Buffer.from(b)]);
})));
execFileSync('scsynth', ['-N', score, '_', resolve(out), '48000', 'WAV', 'int16', '-o', '2'], { stdio: ['ignore', 'ignore', 'inherit'] });
console.log(`${resolve(out)}: ${project.name}${project.orchestra ? ` (seed ${project.orchestra.seed})` : ''}, ${(t + 6).toFixed(1)} s`);
