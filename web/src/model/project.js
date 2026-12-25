// Project = tracks (sounds) + parts (patterns) + song (a chain of parts).
// A part holds steps for every track; a song lists parts with repeat counts.

import { FX_PARAMS, MACHINES, MASTER_PARAMS, MIX_PARAMS } from './machines.js';
import { makeLfo } from './lfo.js';
import { parsePart, trackSlug } from './notation.js';
import { registerProjectSynths } from './synthdef.js';
import { applyMoves } from './drum-moves.js';
import { SONG_MOVES } from './song-moves.js';

export const PART_COLORS = ['#ff4f2e', '#ffb02e', '#e8e8e8', '#38d9a9', '#4dabf7', '#b197fc', '#f783ac', '#8ce99a'];

const BASE_NOTES = { u2va: 33, u2hs: 57, u2pls: 57, u2gr: 57, u2wt: 57, umbrava: 33, umbra: 57, umbrahs: 57, umbrawt: 57, umbragr: 57, bass: 33, ssaw: 57, stab: 57, pad: 57, pluck: 69, acid: 33, fm: 33, wave: 57, smp: 60 };

export const MIN_TRACKS = 4;
export const MAX_TRACKS = 16;
export const SCENES = 4;

const mixDefaults = () => Object.fromEntries([...MIX_PARAMS, ...FX_PARAMS].map((s) => [s.key, s.def]));

export function makeTrack(name, machine, mix = {}, params = {}) {
  const m = MACHINES[machine];
  const defaults = mixDefaults();
  return {
    name,
    machine,
    pitched: !!m.pitched,
    baseNote: BASE_NOTES[machine] ?? 48,
    params: Object.fromEntries(m.params.map((s) => [s.key, params[s.key] ?? s.def])),
    mix: { ...defaults, ...mix },
    lfos: [makeLfo(), makeLfo()],
    mute: false,
  };
}

/** Changes a track's machine, keeping its name, mix and mute. `params` overrides the machine's defaults. */
export function setMachine(track, machine, params = {}) {
  const fresh = makeTrack(track.name, machine, track.mix, params);
  delete track.mix.kitGain; // A kit trim belongs to the outgoing sound, not the fader.
  Object.assign(track, { machine, pitched: fresh.pitched, baseNote: fresh.baseNote, params: fresh.params });
  // An LFO aimed at a control the new machine does not have is switched off.
  for (const lfo of track.lfos ?? []) if (lfo.dest && !(lfo.dest in track.params) && !(lfo.dest in track.mix)) lfo.dest = null;
}

/** A track name no other track uses (notation finds tracks by name). */
export function uniqueTrackName(project, base) {
  const taken = new Set(project.tracks.map((t) => t.name));
  if (!taken.has(base)) return base;
  for (let n = 2; ; n++) if (!taken.has(`${base}${n}`)) return `${base}${n}`;
}

/** Adds a track at the end, with an empty row in every part. Returns its index, or -1 when full. */
export function addTrack(project, machine) {
  if (project.tracks.length >= MAX_TRACKS) return -1;
  project.tracks.push(makeTrack(uniqueTrackName(project, MACHINES[machine].label), machine));
  for (const part of project.parts) { part.tracks.push(new Array(part.length).fill(null)); part.lens?.push(part.length); }
  for (const scene of project.scenes ?? []) { scene?.mutes.push(false); scene?.solos?.push(false); }
  return project.tracks.length - 1;
}

/** The sounds a project remembers for each track, for when a kit comes off (see presets.js). */
const keptSounds = (project) => [project.kit?.base, project.ownKit?.base].filter(Boolean);

/** Append a silent, independent copy without renumbering any existing tracks. */
export function copyTrack(project, index) {
  const dest = project.tracks.length;
  const source = project.tracks[index];
  if (!source || dest >= MAX_TRACKS) return -1;

  // Notation ignores punctuation and also accepts track numbers.
  const taken = new Set(project.tracks.map(trackSlug));
  const copy = structuredClone(source);
  const base = /[a-z]/i.test(source.name.slice(0, 6)) ? source.name : 'TRACK';
  for (let n = 2; ; n++) {
    copy.name = base.slice(0, 8 - String(n).length) + n;
    if (!taken.has(trackSlug(copy))) break;
  }
  copy.mute = true;
  copy.solo = false;
  project.tracks.push(copy);
  for (const part of project.parts) {
    part.tracks.push(structuredClone(part.tracks[index]));
    part.lens?.push(trackLen(part, index));
    if (part.home?.[index]) part.home[dest] = structuredClone(part.home[index]);
  }
  for (const scene of project.scenes ?? []) {
    scene?.mutes.push(true);
    scene?.solos?.push(false);
  }
  for (const sounds of keptSounds(project)) if (sounds[index]) sounds[dest] = structuredClone(sounds[index]);
  return dest;
}

/** Removes a track and its steps from every part. */
export function removeTrack(project, index) {
  if (project.tracks.length <= MIN_TRACKS || !project.tracks[index]) return false;
  project.tracks.splice(index, 1);
  for (const sounds of keptSounds(project)) sounds.splice(index, 1);
  for (const part of project.parts) {
    part.tracks.splice(index, 1);
    part.lens?.splice(index, 1);
    if (part.home) {
      // Evolving tracks keep their original patterns by track number.
      for (let i = index; i < project.tracks.length; i++) {
        if (part.home[i + 1]) part.home[i] = part.home[i + 1];
        else delete part.home[i];
      }
      delete part.home[project.tracks.length];
    }
  }
  for (const scene of project.scenes ?? []) { scene?.mutes.splice(index, 1); scene?.solos?.splice(index, 1); }
  return true;
}

/** A scene of the tracks as they are now: which are muted and which are soloed. */
export function captureScene(project) {
  return { mutes: project.tracks.map((t) => !!t.mute), solos: project.tracks.map((t) => !!t.solo) };
}

/** Puts a scene's mutes and solos back on the tracks. Scenes saved before solos were stored have none. */
export function recallScene(project, scene) {
  project.tracks.forEach((t, ti) => { t.mute = !!scene.mutes[ti]; t.solo = !!scene.solos?.[ti]; });
}

/** True when the tracks are muted and soloed the way the scene has them. */
export function sceneIsOn(project, scene) {
  return project.tracks.every((t, ti) => !!t.mute === !!scene.mutes[ti] && !!t.solo === !!scene.solos?.[ti]);
}

/** The parts that can play as a fill, in the order they were marked. */
export function fillParts(project) {
  return (project.fills ?? []).map((id) => project.parts.find((p) => p.id === id)).filter(Boolean);
}

/** Marks or unmarks a part as a fill. project.fillPart stays the first one. */
export function toggleFill(project, partId) {
  const fills = (project.fills ?? []).filter((id) => project.parts.some((p) => p.id === id));
  project.fills = fills.includes(partId) ? fills.filter((id) => id !== partId) : [...fills, partId];
  project.fillPart = project.fills[0] ?? null;
  return project.fills.includes(partId);
}

let partSeq = 0;
export function newPartId() { return `p${Date.now().toString(36)}${(partSeq++).toString(36)}`; }

export function makePart(name, tracks, notation = '', length = 16, color = PART_COLORS[0]) {
  const part = { id: newPartId(), name, color, length, tracks: tracks.map(() => new Array(length).fill(null)) };
  if (notation) applyNotation(part, tracks, notation);
  return part;
}

/** Applies notation to a part in place. Tracks the text doesn't name are left as they are. */
export function applyNotation(part, tracks, text) {
  const parsed = parsePart(text, tracks, part.tracks, part.length);
  resizePart(part, parsed.length);
  for (const [ti, steps] of Object.entries(parsed.tracks)) part.tracks[ti] = steps;
  return parsed;
}

/** How many steps a track plays in a part before it loops. Tracks can be shorter than the part. */
export function trackLen(part, ti) {
  return Math.max(1, Math.min(part.lens?.[ti] ?? part.length, part.length));
}

/** The step a track plays at step i of the part. */
export function stepAt(part, ti, i) {
  return part.tracks[ti]?.[(i % part.length) % trackLen(part, ti)] ?? null;
}

// What a longer track is filled with: the bars it already has (whole bars when
// it has any, else the largest power of two), so growing one step at a time
// with the knob repeats the pattern instead of repeating its first step.
function loopBase(len) {
  if (len >= 16) return Math.floor(len / 16) * 16;
  return 2 ** Math.floor(Math.log2(Math.max(1, len)));
}

/**
 * Sets one track's length in a part. The part is as long as its longest track; shorter tracks
 * loop inside it and keep their steps. A longer track repeats what it had (base = how much of it).
 */
export function setTrackLength(part, ti, length, base = null) {
  const n = part.tracks.length;
  const lens = Array.from({ length: n }, (_, i) => trackLen(part, i));
  const old = lens[ti];
  const len = Math.max(1, Math.min(64, Math.round(length)));
  if (len === old) return;
  lens[ti] = len;
  const total = Math.max(...lens);
  const from = Math.min(old, base ?? loopBase(old));
  part.tracks = part.tracks.map((steps, i) => {
    const out = new Array(total).fill(null);
    const keep = i === ti ? Math.min(old, len) : lens[i];
    for (let k = 0; k < keep && k < total; k++) out[k] = steps[k] ?? null;
    if (i === ti) for (let k = old; k < len; k++) out[k] = cloneStep(steps[k % from]);
    return out;
  });
  part.length = total;
  part.lens = lens.every((l) => l === total) ? undefined : lens;
  if (!part.lens) delete part.lens;
}

/** The track lengths the STPS knob stops at. Any other length can still be written in the code view. */
export const TRACK_LENGTHS = [4, 8, 16, 32, 48, 64];

/** Where a length sits on that list, counted from 0. One between two stops (12) gives a half (1.5). */
export function lengthStop(len) {
  const i = TRACK_LENGTHS.findIndex((l) => l >= len);
  return TRACK_LENGTHS[i] === len || i <= 0 ? Math.max(0, i) : i - 0.5;
}

/** The length at a place on the list, turning from `len`: a length between two stops goes to the next one that way. */
export function lengthAt(stop, len) {
  const i = stop > lengthStop(len) ? Math.floor(stop + 1e-6) : Math.ceil(stop - 1e-6);
  return TRACK_LENGTHS[Math.max(0, Math.min(TRACK_LENGTHS.length - 1, i))];
}

/** Gives a track back the steps it had (a copy of all of them), and with them its length. */
export function restoreTrack(part, ti, steps) {
  setTrackLength(part, ti, steps.length);
  steps.forEach((s, k) => { part.tracks[ti][k] = cloneStep(s); });
}

/** Sets the length of the whole part: every track gets that length, looping tracks are written out. */
export function resizePart(part, length) {
  if (length === part.length && !part.lens) return;
  part.tracks = part.tracks.map((steps, ti) => {
    const tl = trackLen(part, ti);
    const out = new Array(length).fill(null);
    for (let i = 0; i < length; i++) out[i] = i < tl ? (steps[i] ?? null) : cloneStep(steps[i % tl]);
    return out;
  });
  part.length = length;
  delete part.lens;
}

export function cloneStep(s) {
  if (!s) return null;
  return { ...s, notes: s.notes ? [...s.notes] : undefined, locks: s.locks ? { ...s.locks } : undefined };
}

export function clonePart(part, name) {
  return { ...structuredClone(part), id: newPartId(), name: name ?? part.name };
}

export function defaultTracks() {
  return [
    makeTrack('KICK', 'kick', { amp: 0.9 }),
    makeTrack('CLAP', 'clap', { amp: 0.55, revSend: 0.2 }),
    makeTrack('C.HAT', 'hat', { amp: 0.27, pan: 0.15 }),
    makeTrack('O.HAT', 'hat', { amp: 0.24, pan: -0.15 }, { decay: 0.28, tone: 9000 }),
    makeTrack('SWEEP', 'sweep', { amp: 0.25, revSend: 0.4, dlySend: 0.15 }),
    makeTrack('BASS', 'bass', { amp: 0.6 }, { cutoff: 420, envAmt: 0.6, res: 0.35 }),
    makeTrack('STAB', 'stab', { amp: 0.32, revSend: 0.3, dlySend: 0.25 }),
    makeTrack('PAD', 'pad', { amp: 0.25, revSend: 0.5 }),
  ];
}

// The demo song: 126 BPM in A minor.
const DEMO = {
  INTRO: `
kick:  x... x... x... x...
chat:  ..x. ..x. ..x. ..xo
pad:   a3+c4+e4 _ _ _   _ _ _ _   _ _ _ _   _ _ . .`,
  BUILD: `
kick:  x... x... x... x...
clap:  .... x... ..x. x.xx
chat:  x.x. x.x. xxx. xxxX
sweep: x___ ____ ____ ____
stab:  . . a4+c5+e5' .   . . a4+c5+e5' .   . . a4+c5+e5 .   a4+c5+e5 . a4+c5+e5 a4+c5+e5!
pad:   a3+c4+e4 _ _ _   _ _ _ _   g3+c4+e4 _ _ _   _ _ _ _`,
  DROP: `
kick:  X... x... X... x...
clap:  .... X... .... X...
chat:  xoxo xoxo xoxo xoxX
ohat:  ..x. ..x. ..x. ..x.
bass:  . a1 a2' a1   . a1 a2' a1   . c2 c3' c2   . g1 g2' g1
stab:  . . a4+c5+e5 .   . . . a4+c5+e5   . . c5+e5+g5 .   . . g4+b4+d5 .
pad:   a3+c4+e4 _ _ _   _ _ _ _   c4+e4+g4 _ _ _   g3+b3+d4 _ _ _`,
  BREAK: `
chat:  .... .... .... ..o.
stab:  a4+c5+e5' . . .   . . . .   . . . .   . . c5+e5+g5' .
pad:   f3+a3+c4 _ _ _   _ _ _ _   e3+g3+c4 _ _ _   _ _ _ _`,
  FILL: `
kick:  x... x... x.x. xxxx
clap:  x.x. x.x. xxxx XXXX
chat:  xxxx xxxx xxxx xxxx
sweep: ..x_ ____ ____ ____`,
  OUTRO: `
kick:  x... x... x... x...
chat:  ..x. ..x. ..x. ..x.
ohat:  .... .... .... ..x.`,
};

const DEMO_SONG = [['INTRO', 2], ['BUILD', 1], ['DROP', 4], ['BREAK', 2], ['BUILD', 1], ['DROP', 4], ['OUTRO', 2]];

export function demoProject() {
  const tracks = defaultTracks();
  // builds and fills get their drum moves, as in the other built-in songs (drum-moves.js)
  const moved = applyMoves({
    parts: Object.fromEntries(Object.entries(DEMO).map(([name, text]) => [name, { text }])),
    song: DEMO_SONG, fill: 'FILL', tracks, moves: SONG_MOVES['FIRST LIGHT'],
  });
  const parts = Object.entries(moved.parts).map(([name, spec], i) => makePart(name, tracks, spec.text, 16, PART_COLORS[i % PART_COLORS.length]));
  const byName = Object.fromEntries(parts.map((p) => [p.name, p.id]));
  // The FILL sweep falls instead of rising.
  const fill = parts.find((p) => p.name === 'FILL');
  const sw = fill.tracks[4].find(Boolean);
  if (sw) sw.locks = { dir: 0 };
  return {
    version: 1,
    name: 'FIRST LIGHT',
    synths: [],
    bpm: 126,
    swing: 0,
    tracks,
    parts,
    fillPart: byName.FILL,
    fills: moved.fills.map((n) => byName[n]),
    scenes: [null, null, null, null],
    song: moved.song.map(([n, repeat]) => ({ part: byName[n], repeat })),
    master: Object.fromEntries(MASTER_PARAMS.map((s) => [s.key, s.def])),
  };
}

/**
 * A clean song to start from: one empty 16-step part, no chain, no fills or scenes.
 * With `from`, it keeps that project's tracks (sounds, mix, LFOs), tempo, swing and master;
 * otherwise it starts on the eight starter sounds at 120 BPM.
 */
export function emptyProject(from = null) {
  const tracks = from ? structuredClone(from.tracks).map((t) => ({ ...t, mute: false })) : defaultTracks();
  const part = makePart('PART 1', tracks, '', 16, PART_COLORS[0]);
  return {
    version: 1,
    name: 'NEW SONG',
    synths: from ? structuredClone(from.synths ?? []) : [],
    bpm: from?.bpm ?? 120,
    swing: from?.swing ?? 0,
    tracks,
    parts: [part],
    fillPart: null,
    fills: [],
    scenes: [null, null, null, null],
    song: [],
    master: from ? structuredClone(from.master) : Object.fromEntries(MASTER_PARAMS.map((s) => [s.key, s.def])),
  };
}

export function validateProject(p) {
  if (!p || typeof p !== 'object' || !Array.isArray(p.tracks) || !Array.isArray(p.parts)) throw new Error('not a groovebox project');
  if (p.tracks.length < 1 || p.tracks.length > MAX_TRACKS) throw new Error(`a project has 1 to ${MAX_TRACKS} tracks`);
  p.synths ??= [];
  registerProjectSynths(p);
  for (const t of p.tracks) if (!MACHINES[t.machine]) throw new Error(`unknown machine ${t.machine}`);
  p.song ??= [];
  p.master = { ...Object.fromEntries(MASTER_PARAMS.map((s) => [s.key, s.def])), ...(p.master ?? {}) };
  p.swing ??= 0;
  // The PENUMBRA kits were called UMBRA II; songs saved then carry the old name.
  if (/^UMBRA II( GRAIN| SYNC)?$/.test(p.kit?.name)) p.kit.name = p.kit.name.replace('UMBRA II', 'PENUMBRA');
  // Older projects: no insert effects, LFOs, scenes or list of fills yet.
  for (const t of p.tracks) {
    t.mix = { ...mixDefaults(), ...t.mix };
    // MIDI out: the channel (1 to 16) of an external synth this track plays on
    if (t.midi && !(Number.isInteger(t.midi.ch) && t.midi.ch >= 1 && t.midi.ch <= 16)) delete t.midi;
    t.lfos = [0, 1].map((i) => ({ ...makeLfo(), ...(t.lfos?.[i] ?? {}) }));
  }
  for (const part of p.parts) {
    while (part.tracks.length < p.tracks.length) part.tracks.push(new Array(part.length).fill(null));
    part.tracks.length = p.tracks.length;
    if (part.lens && part.lens.length !== p.tracks.length) delete part.lens;
  }
  p.fills = (p.fills ?? (p.fillPart ? [p.fillPart] : [])).filter((id) => p.parts.some((x) => x.id === id));
  p.fillPart = p.fills[0] ?? null;
  p.scenes = Array.from({ length: SCENES }, (_, i) => {
    const sc = p.scenes?.[i];
    return sc ? { mutes: p.tracks.map((_, ti) => !!sc.mutes?.[ti]), solos: p.tracks.map((_, ti) => !!sc.solos?.[ti]) } : null;
  });
  return p;
}

/** The slot of the form a jump to `partId` lands on: the first one after slot `from`, else the first of all; -1 when there is none. */
export function slotAhead(song, partId, from = -1) {
  const ahead = song.findIndex((e, i) => i > from && e.part === partId);
  return ahead >= 0 ? ahead : song.findIndex((e) => e.part === partId);
}
