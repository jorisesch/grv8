// Saved GRV-8 sessions. Each lane references sparse 16-step bars. Expand
// each occurrence independently so edits never leak across sections.
import blindfold from './blindfold.json' with { type: 'json' };
import afterglow from './umbra/afterglow.json' with { type: 'json' };
import wire from './umbra/wire.json' with { type: 'json' };
import penumbra from './umbra/penumbra.json' with { type: 'json' };
import horizon from './umbra/event-horizon.json' with { type: 'json' };
import matter from './umbra/dark-matter.json' with { type: 'json' };
import { MORE_SONGS } from './songs-more.js';
import { KITS, applyKit } from './presets.js';
import { makePart, PART_COLORS } from './project.js';
import { fillText } from './drum-moves.js';

function withFills(p, moves) {
  for (const [move, garnish] of moves) {
    const text = fillText(p.tracks, move, garnish);
    const part = makePart('FILL ' + (p.fills.length + 1), p.tracks, text, 16, PART_COLORS[p.parts.length % PART_COLORS.length]);
    p.parts.push(part);
    p.fills.push(part.id);
  }
  return p;
}

function session(id, style, { bars, ...data }, moves = []) {
  return { id, name: data.name, style: style + ' · ' + data.bpm, build() {
    const p = structuredClone(data);
    for (const part of p.parts) {
      part.tracks = part.tracks.map(lane => lane.flatMap(index => {
        const steps = Array(16).fill(null);
        for (const [i, step] of Object.entries(bars[index])) steps[i] = structuredClone(step);
        return steps;
      }));
    }
    return withFills(p, moves);
  } };
}

function blackIceMix() {
  const p = MORE_SONGS.find(song => song.id === 'black-ice').build();
  p.name = 'BLACK ICE (UMBRA MIX)';
  applyKit(p, KITS.find(kit => kit.id === 'umbra-ii-sync'));
  delete p.kit; // The remix is the starting point for ORIGINAL.
  for (const entry of p.song) entry.repeat *= 3;
  const replaced = p.fills.splice(1);
  p.parts = p.parts.filter(part => !replaced.includes(part.id));
  return withFills(p, [['air', 2], ['pairs', 5]]);
}

export const SESSION_SONGS = [
  session('blindfold', 'PROGRESSIVE TRANCE', blindfold),
  session('afterglow', 'GRANULAR TECHNO', afterglow, [['late', 6], ['answer', 2]]),
  session('wire', 'SYNC TECHNO', wire, [['hammer', 4], ['push', 5]]),
  session('penumbra', 'DEEP TECHNO', penumbra, [['swell', 4], ['trip', 0]]),
  { id: 'black-ice-umbra', name: 'BLACK ICE (UMBRA MIX)', style: 'DARK TECHNO · 136', build: blackIceMix },
  session('event-horizon', 'SUPERSAW', horizon, [['climb', 2], ['kickRoll', 6]]),
  session('dark-matter', 'MINIMAL TECHNO', matter, [['halt', 3], ['skip', 2]]),
];
