// Sound presets per machine, and kits: whole sets of sounds that replace the
// project's sounds while its patterns stay. User presets and kits are kept in
// the browser (localStorage), next to the built-in ones.

import { storage } from '../storage.js';
import { MACHINES } from './machines.js';
import { setMachine } from './project.js';

export const PRESETS = {
  kick: [
    ['808 LONG', { tune: 42, sweep: 3, pdecay: 0.04, decay: 1.1, click: 0.15, drive: 0.1 }],
    ['909 PUNCH', { tune: 50, sweep: 5, pdecay: 0.05, decay: 0.4, click: 0.6, drive: 0.35 }],
    ['TECHNO RUMBLE', { tune: 42, sweep: 4, pdecay: 0.06, decay: 0.7, click: 0.3, drive: 0.65 }],
    ['HOUSE ROUND', { tune: 46, sweep: 3.5, pdecay: 0.05, decay: 0.5, click: 0.3, drive: 0.2 }],
    ['HARD', { tune: 55, sweep: 7, pdecay: 0.07, decay: 0.35, click: 0.8, drive: 0.85 }],
    ['TIGHT DNB', { tune: 58, sweep: 5, pdecay: 0.03, decay: 0.2, click: 0.6, drive: 0.4 }],
  ],
  clap: [
    ['909 CLAP', { tone: 1200, decay: 0.25, spread: 0.012, snap: 0.5 }],
    ['808 CLAP', { tone: 1000, decay: 0.4, spread: 0.011, snap: 0.3 }],
    ['TIGHT', { tone: 1800, decay: 0.12, spread: 0.007, snap: 0.7 }],
    ['BIG ROOM', { tone: 900, decay: 0.8, spread: 0.013, snap: 0.4 }],
  ],
  snare: [
    ['909 SNARE', { tune: 190, decay: 0.22, snap: 0.7, tone: 0.5 }],
    ['808 SNARE', { tune: 170, decay: 0.3, snap: 0.45, tone: 0.75 }],
    ['GATED', { tune: 170, decay: 0.34, snap: 0.75, tone: 0.6 }],
    ['RIMMY', { tune: 320, decay: 0.08, snap: 0.3, tone: 0.9 }],
    ['DNB CRACK', { tune: 220, decay: 0.16, snap: 0.9, tone: 0.55 }],
  ],
  hat: [
    ['CLOSED', { tone: 8000, decay: 0.04, metal: 0.5 }],
    ['OPEN', { tone: 9000, decay: 0.3, metal: 0.6 }],
    ['808 TICK', { tone: 6500, decay: 0.03, metal: 0.85 }],
    ['SHAKER', { tone: 5500, decay: 0.07, metal: 0.05 }],
    ['SIZZLE', { tone: 11000, decay: 0.55, metal: 0.35 }],
  ],
  perc: [
    ['RIM', { freq: 900, decay: 0.05, bend: 1.2, noise: 0.15, ring: 0.4 }],
    ['CONGA', { freq: 260, decay: 0.2, bend: 1.4, noise: 0.08, ring: 0.5 }],
    ['COWBELL', { freq: 560, decay: 0.22, bend: 1, noise: 0, ring: 1 }],
    ['CLAVE', { freq: 1150, decay: 0.06, bend: 1, noise: 0, ring: 0.7 }],
    ['ZAP', { freq: 180, decay: 0.15, bend: 4, noise: 0.05, ring: 0.1 }],
  ],
  tom: [
    ['LOW', { tune: 85, decay: 0.45, bend: 1.6, skin: 0.2, drive: 0.2 }],
    ['MID', { tune: 130, decay: 0.35, bend: 1.6, skin: 0.25, drive: 0.2 }],
    ['HIGH', { tune: 190, decay: 0.28, bend: 1.5, skin: 0.3, drive: 0.2 }],
    ['808 BOOM', { tune: 70, decay: 0.9, bend: 2.2, skin: 0.05, drive: 0.35 }],
  ],
  cym: [
    ['RIDE', { tone: 6000, decay: 0.9, metal: 0.55, bell: 0.35, wash: 0.25 }],
    ['CRASH', { tone: 5000, decay: 3, metal: 0.7, bell: 0.05, wash: 0.8 }],
    ['BELL', { tone: 4000, decay: 1.4, metal: 0.4, bell: 1, wash: 0.05 }],
    ['SPLASH', { tone: 8000, decay: 0.6, metal: 0.8, bell: 0, wash: 0.7 }],
  ],
  sweep: [
    ['RISER', { lo: 300, hi: 9000, res: 0.3, dir: 1 }],
    ['FALL', { lo: 200, hi: 10000, res: 0.3, dir: 0 }],
    ['WHISTLE', { lo: 800, hi: 14000, res: 0.85, dir: 1 }],
  ],
  bass: [
    ['SUB', { wave: 0.8, sub: 1, cutoff: 180, res: 0.1, envAmt: 0.2, fdecay: 0.2, drive: 0.2, release: 0.08 }],
    ['PLUCK BASS', { wave: 0.3, sub: 0.5, cutoff: 420, res: 0.35, envAmt: 0.6, fdecay: 0.15, drive: 0.3, release: 0.05 }],
    ['REESE', { wave: 0.15, sub: 0.7, cutoff: 520, res: 0.4, envAmt: 0.3, fdecay: 0.3, drive: 0.7, release: 0.1 }],
    ['RUMBLE', { wave: 0, sub: 0.9, cutoff: 180, res: 0.2, envAmt: 0.3, fdecay: 0.2, drive: 0.5, release: 0.15 }],
    ['SQUARE', { wave: 1, sub: 0.3, cutoff: 900, res: 0.25, envAmt: 0.35, fdecay: 0.2, drive: 0.25, release: 0.06 }],
    ['ROLLING', { wave: 0.2, sub: 0.6, cutoff: 500, res: 0.25, envAmt: 0.5, fdecay: 0.12, drive: 0.3, release: 0.04 }],
  ],
  acid: [
    ['303 SAW', { wave: 0, cutoff: 400, res: 0.8, envAmt: 0.7, fdecay: 0.18, accent: 0.6, slide: 0.06, drive: 0.4 }],
    ['303 SQUARE', { wave: 1, cutoff: 350, res: 0.78, envAmt: 0.65, fdecay: 0.22, accent: 0.6, slide: 0.06, drive: 0.35 }],
    ['SCREAM', { wave: 0, cutoff: 700, res: 0.95, envAmt: 0.9, fdecay: 0.3, accent: 0.9, slide: 0.08, drive: 0.8 }],
    ['RUBBER', { wave: 0.3, cutoff: 220, res: 0.6, envAmt: 0.45, fdecay: 0.1, accent: 0.4, slide: 0.12, drive: 0.2 }],
  ],
  fm: [
    ['FM BASS', { ratio: 1, index: 3, idecay: 0.2, feedback: 0.2, sub: 0.4, drive: 0.2, release: 0.08 }],
    ['DONK', { ratio: 2, index: 5, idecay: 0.09, feedback: 0.1, sub: 0.3, drive: 0.3, release: 0.05 }],
    ['GROWL', { ratio: 0.5, index: 8, idecay: 0.6, feedback: 0.7, sub: 0.5, drive: 0.5, release: 0.1 }],
    ['GLASS BASS', { ratio: 3, index: 2, idecay: 0.3, feedback: 0, sub: 0.6, drive: 0.05, release: 0.2 }],
    ['ORGAN', { ratio: 2, index: 1.2, idecay: 1.5, feedback: 0.05, sub: 0.7, drive: 0.1, release: 0.06 }],
  ],
  umbra: [
    ['OBSIDIAN', { detune: 0.14, cutoff: 245, res: 0.42, envAmt: 0.63, drive: 0.71, sub: 0.48, attack: 0.002, release: 0.085 }],
    ['CORONA', { detune: 0.62, cutoff: 1450, res: 0.28, envAmt: 0.52, drive: 0.36, sub: 0, attack: 0.008, release: 0.32 }],
    ['GLOAM', { detune: 0.47, cutoff: 970, res: 0.19, envAmt: 0.17, drive: 0.21, sub: 0, attack: 0.48, release: 2.3 }],
    ['ICE PICK', { detune: 0.31, cutoff: 510, res: 0.63, envAmt: 0.98, drive: 0.24, sub: 0, attack: 0.002, release: 0.12 }],
  ],
  umbrahs: [
    ['SOLAR FLARE', { density: 1, detune: 0.58, cutoff: 1480, res: 0.24, drive: 0.32, motion: 0.55, attack: 0.006, release: 0.34 }],
    ['HALO', { density: 0.68, detune: 0.29, cutoff: 810, res: 0.37, drive: 0.23, motion: 0.71, attack: 0.025, release: 0.62 }],
    ['NEON', { density: 0.83, detune: 0.76, cutoff: 2600, res: 0.18, drive: 0.52, motion: 0.33, attack: 0.002, release: 0.17 }],
  ],
  umbrava: [
    ['CARBON', { width: 0.51, sub: 0.55, cutoff: 262, res: 0.47, drive: 0.71, motion: 0.09, attack: 0.002, release: 0.09 }],
    ['MAGNET', { width: 0.81, sub: 0.32, cutoff: 470, res: 0.61, drive: 0.46, motion: 0.21, attack: 0.004, release: 0.17 }],
    ['DEEP END', { width: 0.25, sub: 0.78, cutoff: 175, res: 0.22, drive: 0.36, motion: 0.04, attack: 0.007, release: 0.24 }],
  ],
  umbrawt: [
    ['NACRE', { pos: 0.55, scan: 0.81, cutoff: 1900, res: 0.22, drive: 0.24, motion: 0.79, attack: 0.38, release: 2.1 }],
    ['MIRAGE', { pos: 0.39, scan: 0.52, cutoff: 980, res: 0.29, drive: 0.43, motion: 0.65, attack: 0.72, release: 2.8 }],
    ['ION', { pos: 0.81, scan: 0.37, cutoff: 3300, res: 0.35, drive: 0.19, motion: 0.44, attack: 0.055, release: 0.89 }],
  ],
  umbragr: [
    ['STARDUST', { size: 0.68, scatter: 0.44, cutoff: 2300, res: 0.24, drive: 0.32, motion: 0.68, attack: 0.31, release: 1.87 }],
    ['FROST', { size: 0.28, scatter: 0.84, cutoff: 4300, res: 0.19, drive: 0.25, motion: 0.43, attack: 0.09, release: 0.74 }],
    ['VEIL', { size: 0.91, scatter: 0.21, cutoff: 1150, res: 0.31, drive: 0.41, motion: 0.88, attack: 0.63, release: 2.6 }],
  ],
  u2hs: [
    ['ZENITH', { shape: 1, spread: 0.65, cutoff: 1340, res: 0.28, drive: 0.31, motion: 0.61, attack: 0.007, release: 0.37 }],
    ['BLUE HOUR', { shape: 0.74, spread: 0.43, cutoff: 760, res: 0.37, drive: 0.28, motion: 0.67, attack: 0.025, release: 0.49 }],
    ['NOVA', { shape: 0.9, spread: 0.72, cutoff: 2400, res: 0.19, drive: 0.33, motion: 0.34, attack: 0.003, release: 0.21 }],
    ['NIGHT FLIGHT', { shape: 1, spread: 0.82, cutoff: 2050, res: 0.21, drive: 0.39, motion: 0.25, attack: 0.009, release: 0.52 }],
    ['SUNDIAL', { shape: 0.95, spread: 0.54, cutoff: 870, res: 0.46, drive: 0.31, motion: 0.28, attack: 0.002, release: 0.19 }],
    ['CIRRUS', { shape: 1, spread: 0.47, cutoff: 1100, res: 0.14, drive: 0.16, motion: 0.48, attack: 0.23, release: 1.65 }],
  ],
  ssaw: [
    ['GATEWAY', { detune: 0.6, layer: 0.42, cutoff: 7500, res: 0.1, envAmt: 0.08, fdecay: 0.9, attack: 0.004, release: 0.35 }],
    ['ANTHEM', { detune: 0.72, layer: 0, cutoff: 11000, res: 0.1, envAmt: 0, fdecay: 0.9, attack: 0.012, release: 0.55 }],
    ['SUNRISE PLUCK', { detune: 0.55, layer: 0.5, cutoff: 540, res: 0.2, envAmt: 0.52, fdecay: 0.28, attack: 0.001, release: 0.35 }],
    ['HORIZON', { detune: 0.5, layer: -0.4, cutoff: 3600, res: 0.12, envAmt: 0.1, fdecay: 3, attack: 0.5, release: 2.2 }],
    ['OCTAVES', { detune: 0.5, layer: 0.95, cutoff: 8500, res: 0.1, envAmt: 0.05, fdecay: 0.4, attack: 0.002, release: 0.25 }],
  ],
  u2va: [
    ['GRAPHITE', { shape: 0.46, spread: 0.21, cutoff: 372, res: 0.34, drive: 0.48, motion: 0.05, attack: 0.002, release: 0.085 }],
    ['COIL', { shape: 0.71, spread: 0.36, cutoff: 290, res: 0.59, drive: 0.64, motion: 0.08, attack: 0.003, release: 0.13 }],
    ['SLATE', { shape: 0.34, spread: 0.22, cutoff: 580, res: 0.42, drive: 0.38, motion: 0.11, attack: 0.002, release: 0.12 }],
  ],
  u2wt: [
    ['OPAL', { shape: 0.44, spread: 0.87, cutoff: 1350, res: 0.19, drive: 0.25, motion: 0.77, attack: 0.33, release: 1.8 }],
    ['PRISM', { shape: 0.73, spread: 0.63, cutoff: 2450, res: 0.34, drive: 0.21, motion: 0.66, attack: 0.18, release: 1.32 }],
    ['FOG', { shape: 0.27, spread: 0.46, cutoff: 840, res: 0.21, drive: 0.19, motion: 0.78, attack: 0.65, release: 2.3 }],
  ],
  u2gr: [
    ['AFTERGLOW', { shape: 0.72, spread: 0.62, cutoff: 2150, res: 0.17, drive: 0.29, motion: 0.71, attack: 0.26, release: 1.95 }],
    ['RIME', { shape: 0.29, spread: 0.85, cutoff: 3350, res: 0.26, drive: 0.23, motion: 0.53, attack: 0.15, release: 1.28 }],
    ['SMOKE', { shape: 0.85, spread: 0.44, cutoff: 1080, res: 0.18, drive: 0.22, motion: 0.8, attack: 0.45, release: 2.5 }],
  ],
  u2pls: [
    ['RAZOR', { shape: 0.38, spread: 0.51, cutoff: 1130, res: 0.37, drive: 0.39, motion: 0.47, attack: 0.003, release: 0.22 }],
    ['WIRE', { shape: 0.71, spread: 0.68, cutoff: 1920, res: 0.26, drive: 0.28, motion: 0.32, attack: 0.005, release: 0.16 }],
    ['VELVET', { shape: 0.16, spread: 0.33, cutoff: 790, res: 0.41, drive: 0.24, motion: 0.72, attack: 0.035, release: 0.46 }],
  ],
  stab: [
    ['SUPERSAW', { detune: 0.45, cutoff: 2600, res: 0.2, envAmt: 0.3, fdecay: 0.2, attack: 0.003, release: 0.3 }],
    ['RAVE STAB', { detune: 0.25, cutoff: 3000, res: 0.2, envAmt: 0.4, fdecay: 0.2, attack: 0.003, release: 0.15 }],
    ['DUB CHORD', { detune: 0.2, cutoff: 900, res: 0.3, envAmt: 0.5, fdecay: 0.25, attack: 0.003, release: 0.4 }],
    ['KEYS', { detune: 0.15, cutoff: 1500, res: 0.15, envAmt: 0.3, fdecay: 0.3, attack: 0.003, release: 0.35 }],
    ['SOFT LEAD', { detune: 0.3, cutoff: 2400, res: 0.2, envAmt: 0.3, fdecay: 0.2, attack: 0.01, release: 0.3 }],
    ['HOOVER', { detune: 0.9, cutoff: 1800, res: 0.35, envAmt: 0.6, fdecay: 0.5, attack: 0.02, release: 0.25 }],
  ],
  vox: [
    ['TALKBOX', { vowel: 0.15, talk: 0.5, rate: 0.12, buzz: 0.4, detune: 0.2, bright: 0.5, attack: 0.01, release: 0.12 }],
    ['ROBOT', { vowel: 0.5, talk: 0, rate: 0.1, buzz: 0.9, detune: 0.05, bright: 0.7, attack: 0.003, release: 0.08 }],
    ['CHOIR', { vowel: 0.75, talk: -0.2, rate: 0.8, buzz: 0.2, detune: 0.6, bright: 0.3, attack: 0.4, release: 1.2 }],
    ['WAH BASS', { vowel: 0.9, talk: -0.8, rate: 0.08, buzz: 1, detune: 0.1, bright: 0.2, attack: 0.003, release: 0.06 }],
    ['SHOUT', { vowel: 0, talk: 0.3, rate: 0.05, buzz: 0.6, detune: 0.3, bright: 0.8, attack: 0.003, release: 0.1 }],
  ],
  // the orchestra
  bow: [
    ['VIOLINS', { attack: 0.12, release: 0.4, ens: 0.55, bright: 0.6, vib: 0.5, trem: 0 }],
    ['CELLOS', { attack: 0.16, release: 0.5, ens: 0.5, bright: 0.42, vib: 0.35, trem: 0 }],
    ['TREMOLO', { attack: 0.8, release: 0.9, ens: 0.6, bright: 0.65, vib: 0.2, trem: 0.8 }],
    ['SPICCATO', { attack: 0.01, release: 0.12, ens: 0.4, bright: 0.7, vib: 0, trem: 0 }],
  ],
  pizz: [
    ['PIZZICATO', { decay: 0.5, bright: 0.35, body: 0.7 }],
    ['HARP', { decay: 2.2, bright: 0.7, body: 0.3 }],
    ['BASS PIZZ', { decay: 0.9, bright: 0.2, body: 0.9 }],
  ],
  harpsi: [
    ['TWO STRINGS', { bright: 0.6, four: 0.5, decay: 2.5, release: 0.09 }],
    ['ONE STRING', { bright: 0.45, four: 0, decay: 2, release: 0.12 }],
    ['CLAVINET', { bright: 0.9, four: 0.15, decay: 0.8, release: 0.03 }],
  ],
  piano: [
    ['GRAND', { hard: 0.45, decay: 3, release: 0.3, detune: 0.3 }],
    ['SOFT', { hard: 0.15, decay: 3.5, release: 0.6, detune: 0.2 }],
    ['HOUSE', { hard: 0.85, decay: 1.6, release: 0.12, detune: 0.5 }],
  ],
  brass: [
    ['HORNS', { attack: 0.06, release: 0.5, bright: 0.3, swell: 0.1, vib: 0.1 }],
    ['TRUMPETS', { attack: 0.02, release: 0.2, bright: 0.75, swell: 0, vib: 0.15 }],
    ['SWELL', { attack: 0.8, release: 1.2, bright: 0.5, swell: 1, vib: 0.1 }],
  ],
  timp: [
    ['TIMPANI', { decay: 1.8, hard: 0.35, tone: 0.4 }],
    ['HARD STICKS', { decay: 1.4, hard: 0.8, tone: 0.6 }],
    ['DEEP', { decay: 3, hard: 0.2, tone: 0.2 }],
  ],
  // 808 drums (the 808 kit)
  bd8: [
    ['LONG', { tune: 49, decay: 1.2, tone: 0.4, drop: 0.25, drive: 0.1 }],
    ['SHORT', { tune: 52, decay: 0.35, tone: 0.6, drop: 0.2, drive: 0.15 }],
    ['BOOM', { tune: 42, decay: 2, tone: 0.25, drop: 0.35, drive: 0.25 }],
  ],
  sd8: [
    ['SNARE', { tune: 180, decay: 0.22, tone: 0.5, snap: 0.6 }],
    ['SNAPPY', { tune: 190, decay: 0.3, tone: 0.65, snap: 0.9 }],
    ['RIM', { tune: 240, decay: 0.08, tone: 0.9, snap: 0.25 }],
  ],
  cp8: [
    ['CLAP', { tone: 1000, decay: 0.35, spread: 0.0095 }],
    ['ROOMY', { tone: 900, decay: 0.75, spread: 0.011 }],
    ['TIGHT', { tone: 1300, decay: 0.15, spread: 0.007 }],
  ],
  hh8: [
    ['CLOSED', { decay: 0.045, tone: 0.5 }],
    ['OPEN', { decay: 0.35, tone: 0.5 }],
    ['TICK', { decay: 0.025, tone: 0.8 }],
  ],
  cy8: [
    ['CYMBAL', { decay: 1.4, tone: 0.5 }],
    ['LONG', { decay: 3.5, tone: 0.4 }],
    ['DARK', { decay: 2, tone: 0.15 }],
  ],
  cb8: [
    ['COWBELL', { tune: 540, decay: 0.35, tone: 2640 }],
    ['SHORT BELL', { tune: 560, decay: 0.12, tone: 3000 }],
    ['LOW BELL', { tune: 400, decay: 0.5, tone: 2000 }],
  ],
  tm8: [
    ['LOW TOM', { tune: 90, decay: 0.45, drop: 0.15, noise: 0.25 }],
    ['MID TOM', { tune: 130, decay: 0.35, drop: 0.15, noise: 0.25 }],
    ['HIGH TOM', { tune: 185, decay: 0.3, drop: 0.15, noise: 0.25 }],
    ['CONGA', { tune: 330, decay: 0.18, drop: 0.08, noise: 0 }],
  ],
  // one preset per sample, played whole; turn CUT on to chop it to the step
  smp: ['hey', 'ha', 'huh', 'orch', 'brass', 'choir', 'metal', 'anvil', 'hammer', 'glass', 'steam', 'boom', 'gate', 'radio', 'chain']
    .map((name, i) => [name.toUpperCase(), { smp: i, start: 0, tune: 0, len: 4, cut: 0, back: 0 }]),
  wave: [
    ['GLASS', { pos: 0.1, scan: 0.4, rate: 0.3, detune: 0.2, cutoff: 6000, res: 0.15, attack: 0.005, release: 0.4 }],
    ['VOCAL', { pos: 0.9, scan: -0.6, rate: 0.8, detune: 0.15, cutoff: 3000, res: 0.4, attack: 0.02, release: 0.3 }],
    ['DIGI BASS', { pos: 0.75, scan: -0.5, rate: 0.15, detune: 0.1, cutoff: 1400, res: 0.3, attack: 0.003, release: 0.1 }],
    ['SWEEP PAD', { pos: 0.2, scan: 0.8, rate: 2.5, detune: 0.5, cutoff: 2500, res: 0.2, attack: 0.6, release: 1.8 }],
    ['PWM LEAD', { pos: 0.7, scan: 0.3, rate: 1.2, detune: 0.35, cutoff: 5000, res: 0.2, attack: 0.005, release: 0.25 }],
  ],
  pad: [
    ['WARM', { attack: 0.5, release: 1.5, detune: 0.3, cutoff: 1500, res: 0.1, motion: 0.3 }],
    ['BRIGHT', { attack: 0.3, release: 1.2, detune: 0.4, cutoff: 4000, res: 0.15, motion: 0.4 }],
    ['DARK', { attack: 1.2, release: 3, detune: 0.25, cutoff: 700, res: 0.2, motion: 0.5 }],
    ['STRINGS', { attack: 0.15, release: 0.8, detune: 0.55, cutoff: 3000, res: 0.05, motion: 0.15 }],
  ],
  pluck: [
    ['FM PLUCK', { index: 1.8, ratio: 2, decay: 0.25, cutoff: 6500 }],
    ['BELL', { index: 3.5, ratio: 3.5, decay: 0.9, cutoff: 9000 }],
    ['MARIMBA', { index: 1.2, ratio: 4, decay: 0.2, cutoff: 4000 }],
    ['SOFT ARP', { index: 0.8, ratio: 1, decay: 0.3, cutoff: 3000 }],
  ],
};

// ---------------------------------------------------------------- kits

// A kit lists one sound per role. A track's role comes from its machine and
// settings (roleOfTrack), so a kit fits any song whatever order its tracks are in.
const k = (machine, preset, mix = {}) => ({ machine, params: Object.fromEntries([PRESETS[machine].find((x) => x[0] === preset)].map((x) => Object.entries(x[1])).flat()), mix });

const drums909 = {
    kick: k('kick', '909 PUNCH'), snare: k('snare', '909 SNARE'), clap: k('clap', '909 CLAP'), hat: k('hat', 'CLOSED'),
    ohat: k('hat', 'OPEN'), perc: k('perc', 'RIM'), tom: k('tom', 'MID'), cym: k('cym', 'CRASH'),
};

export const KITS = [
  // Every drum is a model of the TR-808 circuit (the BD8..TM8 machines).
  { id: '808', name: '808', detail: '808 circuit drums, sub bass', sounds: {
    kick: k('bd8', 'LONG'), snare: k('sd8', 'SNARE'), clap: k('cp8', 'CLAP'), hat: k('hh8', 'CLOSED'),
    ohat: k('hh8', 'OPEN'), perc: k('cb8', 'COWBELL'), tom: k('tm8', 'LOW TOM'), cym: k('cy8', 'CYMBAL'),
    bass: k('bass', 'SUB'), lead: k('pluck', 'SOFT ARP'), pad: k('pad', 'WARM') } },
  { id: '909', name: '909', detail: 'punchy kick, bright hats', sounds: {
    kick: k('kick', '909 PUNCH'), snare: k('snare', '909 SNARE'), clap: k('clap', '909 CLAP'), hat: k('hat', 'CLOSED'),
    ohat: k('hat', 'OPEN'), perc: k('perc', 'RIM'), tom: k('tom', 'MID'), cym: k('cym', 'CRASH'),
    bass: k('bass', 'PLUCK BASS'), lead: k('stab', 'RAVE STAB'), pad: k('pad', 'BRIGHT') } },
  { id: 'acid', name: 'ACID', detail: 'hard kick, 303 line', sounds: {
    kick: k('kick', 'HARD'), snare: k('snare', '909 SNARE'), clap: k('clap', 'TIGHT'), hat: k('hat', 'CLOSED'),
    ohat: k('hat', 'SIZZLE'), perc: k('perc', 'ZAP'), tom: k('tom', 'LOW'), cym: k('cym', 'SPLASH'),
    bass: k('acid', '303 SAW'), lead: k('stab', 'HOOVER'), pad: k('pad', 'DARK') } },
  { id: 'trance', name: 'TRANCE', detail: 'rolling bass, wide pad', sounds: {
    kick: k('kick', '909 PUNCH'), snare: k('snare', '909 SNARE'), clap: k('clap', 'BIG ROOM'), hat: k('hat', 'CLOSED'),
    ohat: k('hat', 'OPEN'), perc: k('perc', 'CLAVE'), tom: k('tom', 'MID'), cym: k('cym', 'CRASH'),
    bass: k('bass', 'ROLLING'), lead: k('stab', 'SUPERSAW'), pad: k('pad', 'BRIGHT') } },
  { id: 'supersaw', name: 'SUPERSAW', detail: 'eighteen-saw lead and pad', sounds: {
    ...drums909,
    bass: k('bass', 'ROLLING'), lead: k('ssaw', 'GATEWAY', { revSend: 0.34, dlySend: 0.26 }),
    pad: k('ssaw', 'HORIZON', { revSend: 0.45, dlySend: 0.1 }) } },
  { id: 'techno', name: 'TECHNO', detail: 'rumbling kick, dub chord', sounds: {
    kick: k('kick', 'TECHNO RUMBLE'), snare: k('snare', 'RIMMY'), clap: k('clap', 'TIGHT'), hat: k('hat', 'CLOSED'),
    ohat: k('hat', 'SIZZLE'), perc: k('perc', 'RIM'), tom: k('tom', 'LOW'), cym: k('cym', 'RIDE'),
    bass: k('bass', 'RUMBLE'), lead: k('stab', 'DUB CHORD'), pad: k('pad', 'DARK') } },
  { id: 'garage', name: 'GARAGE', detail: 'shaker, FM donk bass', sounds: {
    kick: k('kick', 'HOUSE ROUND'), snare: k('snare', 'DNB CRACK'), clap: k('clap', 'TIGHT'), hat: k('hat', 'SHAKER'),
    ohat: k('hat', 'OPEN'), perc: k('perc', 'CONGA'), tom: k('tom', 'HIGH'), cym: k('cym', 'RIDE'),
    bass: k('fm', 'DONK'), lead: k('stab', 'KEYS'), pad: k('pad', 'WARM') } },
  { id: 'synthwave', name: 'SYNTHWAVE', detail: 'gated snare, square bass', sounds: {
    kick: k('kick', 'HOUSE ROUND'), snare: k('snare', 'GATED', { revSend: 0.45 }), clap: k('clap', 'BIG ROOM'), hat: k('hat', 'CLOSED'),
    ohat: k('hat', 'OPEN'), perc: k('perc', 'COWBELL'), tom: k('tom', 'LOW', { revSend: 0.4 }), cym: k('cym', 'CRASH'),
    bass: k('bass', 'SQUARE'), lead: k('stab', 'SOFT LEAD'), pad: k('pad', 'STRINGS') } },
  { id: 'digital', name: 'DIGITAL', detail: 'FM growl, glass lead', sounds: {
    kick: k('kick', 'TIGHT DNB'), snare: k('snare', 'DNB CRACK'), clap: k('clap', 'TIGHT'), hat: k('hat', '808 TICK'),
    ohat: k('hat', 'SIZZLE'), perc: k('perc', 'ZAP'), tom: k('tom', 'HIGH'), cym: k('cym', 'BELL'),
    bass: k('fm', 'GROWL'), lead: k('wave', 'GLASS'), pad: k('wave', 'SWEEP PAD') } },
  { id: 'umbra', name: 'UMBRA', detail: 'nine saws, wavetable pad', sounds: {
    kick: k('kick', '909 PUNCH'), snare: k('snare', '909 SNARE'), clap: k('clap', '909 CLAP'), hat: k('hat', 'CLOSED'),
    ohat: k('hat', 'OPEN'), perc: k('perc', 'RIM'), tom: k('tom', 'MID'), cym: k('cym', 'CRASH'),
    bass: k('umbrava', 'CARBON'), lead: k('umbrahs', 'SOLAR FLARE', { revSend: 0.22, dlySend: 0.24 }),
    pad: k('umbrawt', 'NACRE', { revSend: 0.42, dlySend: 0.09 }) } },
  { id: 'umbra-gr', name: 'UMBRA GRAIN', detail: 'soft saws, FM grains', sounds: {
    kick: k('kick', '909 PUNCH'), snare: k('snare', '909 SNARE'), clap: k('clap', '909 CLAP'), hat: k('hat', 'CLOSED'),
    ohat: k('hat', 'OPEN'), perc: k('perc', 'RIM'), tom: k('tom', 'MID'), cym: k('cym', 'CRASH'),
    bass: k('umbrava', 'MAGNET'), lead: k('umbrahs', 'HALO', { revSend: 0.22, dlySend: 0.24 }),
    pad: k('umbragr', 'STARDUST', { revSend: 0.42, dlySend: 0.09 }) } },
  { id: 'umbra-dark', name: 'UMBRA DARK', detail: 'driven sub, drifting pad', sounds: {
    kick: k('kick', '909 PUNCH'), snare: k('snare', '909 SNARE'), clap: k('clap', '909 CLAP'), hat: k('hat', 'CLOSED'),
    ohat: k('hat', 'OPEN'), perc: k('perc', 'RIM'), tom: k('tom', 'MID'), cym: k('cym', 'CRASH'),
    bass: k('umbra', 'OBSIDIAN'), lead: k('umbra', 'CORONA', { revSend: 0.22, dlySend: 0.24 }),
    pad: k('umbra', 'GLOAM', { revSend: 0.42, dlySend: 0.09 }) } },
  { id: 'umbra-ii', name: 'PENUMBRA', detail: 'wide saws, opal pad', sounds: {
    ...drums909,
    bass: k('u2va', 'GRAPHITE'), lead: k('u2hs', 'ZENITH', { revSend: 0.2, dlySend: 0.21 }),
    pad: k('u2wt', 'OPAL', { revSend: 0.36, dlySend: 0.08 }) } },
  { id: 'umbra-ii-grain', name: 'PENUMBRA GRAIN', detail: 'octave grains, PWM bass', sounds: {
    ...drums909,
    bass: k('u2va', 'COIL'), lead: k('u2hs', 'BLUE HOUR', { revSend: 0.2, dlySend: 0.21 }),
    pad: k('u2gr', 'AFTERGLOW', { revSend: 0.36, dlySend: 0.08 }) } },
  { id: 'umbra-ii-sync', name: 'PENUMBRA SYNC', detail: 'sync lead, glass pad', sounds: {
    ...drums909,
    bass: k('u2va', 'SLATE'), lead: k('u2pls', 'RAZOR', { revSend: 0.2, dlySend: 0.21 }),
    pad: k('u2wt', 'PRISM', { kitGain: 10 ** (-2 / 20), revSend: 0.36, dlySend: 0.08 }) } },
];

const FALLBACK = { clap: 'snare', snare: 'clap', tom: 'perc', perc: 'tom', cym: 'ohat', ohat: 'hat' };

/** What a track does in the song: kick, snare, clap, hat, ohat, perc, tom, cym, bass, lead, pad, fx, or null. */
export function roleOfTrack(track) {
  const m = track.machine;
  if (MACHINES[m]?.custom) return null;
  if (m === 'smp') return null; // a song's samples are its signature: kits leave them alone
  if (MACHINES[m]?.orchestra) return null; // so are the orchestra's instruments
  if (m === 'hat' || MACHINES[m]?.role === 'hat') return (track.params.decay ?? 0) > 0.12 ? 'ohat' : 'hat';
  if (m === 'stab' || m === 'pluck' || m === 'vox') return 'lead';
  if (m === 'umbra' && track.params.sub > 0.25) return 'bass';
  if (m === 'wave' || m === 'umbra' || m === 'ssaw') return (track.params.attack ?? 0) > 0.2 ? 'pad' : 'lead';
  if (m === 'acid' || m === 'fm') return 'bass';
  if (m === 'sweep') return 'fx';
  return MACHINES[m]?.role ?? m; // kick, snare, clap, perc, tom, cym, bass, pad
}

const soundOf = (track) => ({ machine: track.machine, params: { ...track.params }, mix: { ...track.mix } });

/** The kit that is on, or null when the song plays its own sounds. */
export function activeKit(project) { return project.kit?.name ?? null; }

/** What to call the sounds a project has now: the kit it wears, or the song's name when it plays its own. */
export function kitName(project) { return activeKit(project) ?? project.name; }

/** Puts back the sounds the song had before any kit. Returns how many tracks changed. */
export function restoreOriginalKit(project) {
  const base = project.kit?.base;
  if (!base) return 0;
  const changed = wear(project, base);
  delete project.kit;
  return changed;
}

/** Puts a list of sounds on the tracks, one for each. Returns how many tracks changed. */
function wear(project, sounds) {
  let changed = 0;
  project.tracks.forEach((track, i) => {
    const sound = sounds[i];
    if (!sound || !MACHINES[sound.machine]) return;
    setMachine(track, sound.machine, sound.params);
    track.mix = { ...track.mix, ...sound.mix };
    changed++;
  });
  return changed;
}

/**
 * KEEP KIT: the kit that is on becomes the song's own, and goes by the song's name from now on.
 * project.ownKit remembers its name, and the sounds the song came with for `dropOwnKit`. Returns
 * what to remember for the song (see keepSongKit in sets.js), or null when no kit is on.
 */
export function keepKit(project) {
  if (!project.kit) return null;
  const { name, base } = project.kit;
  project.ownKit = { name, key: Math.random().toString(36).slice(2, 10), base: project.ownKit?.base ?? base };
  delete project.kit;
  return ownKitOf(project);
}

/** The song's own kit as it is remembered: { name, key, sounds }, each sound with its track's name; or null. */
export function ownKitOf(project) {
  if (!project.ownKit) return null;
  const { name, key } = project.ownKit;
  const sounds = project.kit?.base ?? project.tracks.map(soundOf);
  return { name, key, sounds: structuredClone(project.tracks.map((t, i) => ({ track: t.name, ...sounds[i] }))) };
}

/** Dresses a freshly built song in the kit that was kept for it. Tracks that are no longer the same keep their sound. */
export function wearOwnKit(project, kept) {
  const base = project.tracks.map(soundOf);
  wear(project, structuredClone(project.tracks.map((t, i) => (kept.sounds[i]?.track === t.name ? kept.sounds[i] : null))));
  project.ownKit = { name: kept.name, key: kept.key, base };
  return project;
}

/** Back to the sounds the song came with, before any KEEP KIT. Returns how many tracks changed. */
export function dropOwnKit(project) {
  const base = project.ownKit?.base;
  if (!base) return 0;
  const changed = wear(project, base);
  delete project.ownKit;
  delete project.kit;
  return changed;
}

/**
 * Replaces the sounds of a project with a kit's, track by track, by role.
 * Names, levels, pans, mutes, LFOs and all patterns stay; a kit sound's own mix
 * values (e.g. a reverb send) are applied on top. Returns how many tracks changed.
 */
export function applyKit(project, kit) {
  let changed = 0;
  // Remember the song's own sounds the first time a kit goes on, so that they can come back.
  project.kit = { name: kit.name, base: project.kit?.base ?? project.tracks.map(soundOf) };
  for (const track of project.tracks) {
    const role = roleOfTrack(track);
    const sound = kit.sounds[role] ?? kit.sounds[FALLBACK[role]];
    if (!sound || !MACHINES[sound.machine]) continue;
    setMachine(track, sound.machine, sound.params);
    Object.assign(track.mix, sound.mix ?? {});
    changed++;
  }
  return changed;
}

/** Turns the project's current sounds into a kit (first track of each role wins). */
export function kitFromProject(project, name) {
  const sounds = {};
  for (const track of project.tracks) {
    const role = roleOfTrack(track);
    if (role && role !== 'fx' && !sounds[role]) sounds[role] = { machine: track.machine, params: { ...track.params }, mix: track.mix.kitGain == null ? {} : { kitGain: track.mix.kitGain } };
  }
  return { id: `user:${name}`, name, detail: 'saved from a song', user: true, sounds };
}

// ---------------------------------------------------------------- user library (this browser)

const PRESET_KEY = 'grv8.presets.v1';
const KIT_KEY = 'grv8.kits.v1';
const read = (key, empty) => { try { return JSON.parse(storage.get(key) ?? 'null') ?? empty; } catch { return empty; } };

export const userPresets = (machine) => read(PRESET_KEY, {})[machine] ?? [];
export function saveUserPreset(machine, name, params) {
  const all = read(PRESET_KEY, {});
  all[machine] = [...(all[machine] ?? []).filter((x) => x[0] !== name), [name, { ...params }]];
  storage.set(PRESET_KEY, JSON.stringify(all));
}
export function deleteUserPreset(machine, name) {
  const all = read(PRESET_KEY, {});
  all[machine] = (all[machine] ?? []).filter((x) => x[0] !== name);
  storage.set(PRESET_KEY, JSON.stringify(all));
}
export const userKits = () => read(KIT_KEY, []);
export function saveUserKit(kit) { storage.set(KIT_KEY, JSON.stringify([...userKits().filter((x) => x.name !== kit.name), kit])); }
export function deleteUserKit(name) { storage.set(KIT_KEY, JSON.stringify(userKits().filter((x) => x.name !== name))); }
