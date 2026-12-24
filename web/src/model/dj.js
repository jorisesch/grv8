// DJ mode: the built-in songs play one after another, forever, in album order. Each song mixes
// into the next while its last part runs, the way a DJ would blend two records:
//
//   bars 1-4   A plays; B's hats, claps and percussion fade in on B's pattern
//   bars 5-8   A's kick morphs into B's kick sound; the tempo glides to B's
//   bar 9      the swap: B's kick and bass take over, A's kick and bass stop (never two at once)
//   bars 9-16  A's drums fade out, B's music fades in; then B carries on after its intro
//
// When the tempos are far apart (house into drum & bass) a glide would sound wrong, so A echoes
// out over 4 bars and B starts from its top instead.
//
// Everything here is pure: the sequencer asks it how loud each track is and how it sounds.

import { MACHINES } from './machines.js';
import { infinityContinues, infinityNext } from './songs-infinity.js';
import { SONGS, songAlbums } from './songs.js';

export const MIX_BARS = 16;
export const CUT_BARS = 4;
export const SWAP_BAR = 8;
/** Tempos further apart than this cut instead of gliding. */
export const MAX_GLIDE = 20;

/** Built-in song ids in the order DJ mode plays them: album by album, as the SONGS list shows. */
export function djOrder() {
  return songAlbums().flatMap((a) => a.songs.filter(s => !s.channel).map((s) => s.id));
}

/** The song after `id` in DJ order (the first one when id is unknown), wrapping round. */
export function nextSongId(id, order = djOrder()) {
  const i = order.indexOf(id);
  return order[(i + 1) % order.length];
}

/** Channels are opt-in. Unlisted projects keep looping while being edited. */
export function nextDjSong(project) {
  if (infinityContinues(project)) {
    return {
      name: `${project.name} ${project.infinity.episode + 2}`,
      build: () => infinityNext(project),
    };
  }
  const current = SONGS.find(s => !s.channel && s.name === project.name);
  if (!current) return null;
  const id = nextSongId(current.id);
  return SONGS.find(s => s.id === id);
}

/** A track's job in a mix: kick and bass hand over, drums and music fade. */
export function trackRole(track) {
  const m = MACHINES[track.machine];
  if (track.machine === 'kick' || m?.role === 'kick') return 'kick';
  if (m?.pitched && (track.machine === 'bass' || m?.role === 'bass' || /bass|sub|reese/i.test(track.name))) return 'bass';
  if (m?.kind === 'drum' && track.machine !== 'smp') return 'drums';
  return 'music';
}

function roles(project) {
  const r = project.tracks.map(trackRole);
  // only the first kick and the first bass hand over; another one is just part of the music
  const firstKick = r.indexOf('kick');
  const firstBass = r.indexOf('bass');
  return r.map((x, i) => (x === 'kick' && i !== firstKick ? 'drums' : x === 'bass' && i !== firstBass ? 'music' : x));
}

const hasHits = (part, ti) => ti >= 0 && part.tracks[ti]?.some(Boolean);

/**
 * How A mixes into B. A loops the part of its last chain entry that has a kick (an outro without
 * a kick would leave nothing to carry over); B plays the first chain part where its kick and bass
 * both play, then carries on from the chain entry after it.
 */
export function planMix(a, b) {
  const ra = roles(a);
  const rb = roles(b);
  const chainParts = (p) => (p.song.length ? p.song.map((e) => e.part) : [p.parts[0].id]).map((id) => p.parts.find((x) => x.id === id)).filter(Boolean);
  const pa = chainParts(a);
  const pb = chainParts(b);
  const ka = ra.indexOf('kick');
  const kb = rb.indexOf('kick');
  const bb = rb.indexOf('bass');
  const aPart = [...pa].reverse().find((p) => hasHits(p, ka)) ?? pa[pa.length - 1];
  let bIdx = pb.findIndex((p) => hasHits(p, kb) && (bb < 0 || hasHits(p, bb)));
  if (bIdx < 0) bIdx = pb.findIndex((p) => hasHits(p, kb));
  if (bIdx < 0) bIdx = 0;
  const cut = Math.abs(a.bpm - b.bpm) > MAX_GLIDE;
  return {
    cut,
    bars: cut ? CUT_BARS : MIX_BARS,
    aPart: cut ? pa[pa.length - 1].id : aPart.id,
    bPart: pb[bIdx].id,
    // the chain entry B continues from once the mix is over
    bNext: cut ? 0 : Math.min(bIdx + 1, Math.max(0, b.song.length - 1)),
    rolesA: ra,
    rolesB: rb,
    kickA: ka,
    kickB: kb,
    bpmA: a.bpm,
    bpmB: b.bpm,
  };
}

const clamp = (x) => Math.max(0, Math.min(1, x));
/** 0 before bar `from`, 1 after bar `to`, a straight line in between. */
const ramp = (x, from, to) => clamp((x - from) / (to - from));
const lerp = (a, b, t) => a + (b - a) * t;

/** How loud a track is at `bar` (a fraction: step / 16) of the mix. side 'a' or 'b'. */
export function mixGain(plan, side, role, bar) {
  if (plan.cut) {
    if (side === 'b') return 0;
    // the kick and bass stop half way, everything else fades out into the echo
    if (role === 'kick' || role === 'bass') return bar < 2 ? 1 : 0;
    return 1 - ramp(bar, 1, 4);
  }
  if (side === 'a') {
    if (role === 'kick' || role === 'bass') return bar < SWAP_BAR ? 1 : 0;
    if (role === 'drums') return 1 - ramp(bar, 8, 12);
    return 1 - ramp(bar, 6, 10);
  }
  if (role === 'kick' || role === 'bass') return bar < SWAP_BAR ? 0 : 1;
  if (role === 'drums') return 0.25 + 0.75 * ramp(bar, 0, 3);
  return ramp(bar, 10, 14);
}

/** The tempo at `bar` of the mix: A's until bar 5, B's from the swap on. */
export function mixBpm(plan, bar) {
  if (plan.cut) return plan.bpmA;
  return Math.round(lerp(plan.bpmA, plan.bpmB, ramp(bar, 4, SWAP_BAR)) * 10) / 10;
}

/**
 * A's kick as it sounds at `bar`: its own sound until bar 5, then morphing into B's kick sound,
 * so when B's kick takes over on the swap nobody hears a new drum. Only when both are the same
 * machine; a different machine just hands over on the downbeat.
 */
export function morphKick(aTrack, bTrack, bar) {
  if (!bTrack || aTrack.machine !== bTrack.machine) return aTrack;
  const t = ramp(bar, 4, SWAP_BAR);
  if (t <= 0) return aTrack;
  const mixNum = (k) => typeof aTrack.mix[k] === 'number' && typeof bTrack.mix[k] === 'number';
  const params = { ...aTrack.params };
  for (const [k, v] of Object.entries(bTrack.params)) if (typeof v === 'number' && typeof params[k] === 'number') params[k] = lerp(params[k], v, t);
  const mix = { ...aTrack.mix };
  for (const k of Object.keys(bTrack.mix)) if (mixNum(k)) mix[k] = lerp(aTrack.mix[k], bTrack.mix[k], t);
  return { ...aTrack, params, mix };
}

/**
 * The track as the sequencer should play it at `bar` of the mix, or null when it is silent.
 * Echo-out (cut) raises the delay send so A trails off.
 */
export function shapeTrack(plan, side, ti, track, bar, other = null) {
  const role = (side === 'a' ? plan.rolesA : plan.rolesB)[ti];
  const g = mixGain(plan, side, role, bar);
  if (g <= 0.001) return null;
  let t = track;
  if (side === 'a' && role === 'kick' && !plan.cut) t = morphKick(track, other, bar);
  const mix = { ...t.mix, amp: (t.mix.amp ?? 1) * g };
  if (plan.cut && side === 'a') mix.dlySend = Math.max(mix.dlySend ?? 0, 0.6 * ramp(bar, 1, 3));
  return { ...t, mix };
}
