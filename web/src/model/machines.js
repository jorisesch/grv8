// Machines: one per SynthDef in synthdefs/groovebox.scd. Each lists the
// controls shown on the SOUND page, in encoder order, with their ranges.
// `kind` decides routing (drum bus or ducked music bus) and whether steps
// carry notes.

const p = (key, label, min, max, def, curve = 'lin', unit = '') => ({ key, label, min, max, def, curve, unit });

function penumbra(id, label, role, shape, spread) {
  return {
    def: 'gb_' + id, label, role, kind: 'synth', pitched: true,
    params: [
      p('shape', shape, 0, 1, 0.5),
      p('spread', spread, 0, 1, 0.4),
      p('cutoff', 'CUTOFF', 80, 12000, 1000, 'exp', 'Hz'),
      p('res', 'RESONANCE', 0, 1, 0.3),
      p('drive', 'DRIVE', 0, 1, 0.35),
      p('motion', 'MOTION', 0, 1, 0.45),
      p('attack', 'ATTACK', 0.001, 3, 0.005, 'exp', 's'),
      p('release', 'RELEASE', 0.01, 5, 0.3, 'exp', 's'),
    ],
  };
}

export const MACHINES = {
  kick: {
    def: 'gb_kick', label: 'KICK', kind: 'drum', key: true,
    params: [
      p('tune', 'TUNE', 30, 90, 45, 'exp', 'Hz'),
      p('sweep', 'BEND', 1, 10, 4, 'exp'),
      p('pdecay', 'BEND TIME', 0.01, 0.3, 0.05, 'exp', 's'),
      p('decay', 'DECAY', 0.08, 2, 0.45, 'exp', 's'),
      p('click', 'CLICK', 0, 1, 0.4),
      p('drive', 'DRIVE', 0, 1, 0.3),
    ],
  },
  clap: {
    def: 'gb_clap', label: 'CLAP', kind: 'drum',
    params: [
      p('tone', 'TONE', 400, 4000, 1200, 'exp', 'Hz'),
      p('decay', 'DECAY', 0.05, 1.2, 0.25, 'exp', 's'),
      p('spread', 'SPREAD', 0.004, 0.02, 0.012, 'exp', 's'),
      p('snap', 'SNAP', 0, 1, 0.5),
    ],
  },
  snare: {
    def: 'gb_snare', label: 'SNARE', kind: 'drum',
    params: [
      p('tune', 'TUNE', 100, 400, 180, 'exp', 'Hz'),
      p('decay', 'DECAY', 0.05, 0.8, 0.2, 'exp', 's'),
      p('snap', 'SNAP', 0, 1, 0.6),
      p('tone', 'BODY', 0, 1, 0.5),
    ],
  },
  hat: {
    def: 'gb_hat', label: 'HAT', kind: 'drum',
    params: [
      p('tone', 'TONE', 3000, 14000, 8000, 'exp', 'Hz'),
      p('decay', 'DECAY', 0.01, 1.2, 0.05, 'exp', 's'),
      p('metal', 'METAL', 0, 1, 0.5),
    ],
  },
  perc: {
    def: 'gb_perc', label: 'PERC', kind: 'drum',
    params: [
      p('freq', 'PITCH', 60, 1200, 300, 'exp', 'Hz'),
      p('decay', 'DECAY', 0.03, 1, 0.18, 'exp', 's'),
      p('bend', 'BEND', 1, 4, 1.5, 'exp'),
      p('noise', 'NOISE', 0, 1, 0.2),
      p('ring', 'RING', 0, 1, 0.3),
    ],
  },
  sweep: {
    def: 'gb_sweep', label: 'SWEEP', kind: 'fx', sustained: true,
    params: [
      p('lo', 'LOW', 60, 2000, 300, 'exp', 'Hz'),
      p('hi', 'HIGH', 1000, 16000, 9000, 'exp', 'Hz'),
      p('res', 'RESONANCE', 0, 1, 0.3),
      p('dir', 'UPWARD', 0, 1, 1),
    ],
  },
  bass: {
    def: 'gb_bass', label: 'BASS', kind: 'synth', pitched: true,
    params: [
      p('wave', 'WAVE', 0, 1, 0.3),
      p('sub', 'SUB', 0, 1, 0.5),
      p('cutoff', 'CUTOFF', 40, 8000, 600, 'exp', 'Hz'),
      p('res', 'RESONANCE', 0, 1, 0.3),
      p('envAmt', 'ENVELOPE', 0, 1, 0.5),
      p('fdecay', 'ENV TIME', 0.02, 1, 0.15, 'exp', 's'),
      p('drive', 'DRIVE', 0, 1, 0.3),
      p('release', 'RELEASE', 0.01, 1, 0.05, 'exp', 's'),
    ],
  },
  umbra: {
    def: 'gb_umbra', label: 'UMBRA', kind: 'synth', pitched: true,
    params: [
      p('detune', 'DETUNE', 0, 1, 0.46),
      p('cutoff', 'CUTOFF', 80, 12000, 1600, 'exp', 'Hz'),
      p('res', 'RESONANCE', 0, 1, 0.3),
      p('envAmt', 'ENVELOPE', 0, 1, 0.45),
      p('drive', 'DRIVE', 0, 1, 0.35),
      p('sub', 'SUB', 0, 1, 0),
      p('attack', 'ATTACK', 0.001, 3, 0.005, 'exp', 's'),
      p('release', 'RELEASE', 0.01, 5, 0.27, 'exp', 's'),
    ],
  },
  umbrahs: {
    def: 'gb_umbrahs', label: 'U-HS', kind: 'synth', pitched: true, role: 'lead',
    params: [
      p('density', 'DENSITY', 0, 1, 1),
      p('detune', 'DETUNE', 0, 1, 0.58),
      p('cutoff', 'CUTOFF', 80, 12000, 1480, 'exp', 'Hz'),
      p('res', 'RESONANCE', 0, 1, 0.24),
      p('drive', 'DRIVE', 0, 1, 0.32),
      p('motion', 'MOTION', 0, 1, 0.55),
      p('attack', 'ATTACK', 0.001, 3, 0.006, 'exp', 's'),
      p('release', 'RELEASE', 0.01, 5, 0.34, 'exp', 's'),
    ],
  },
  umbrava: {
    def: 'gb_umbrava', label: 'U-VA', kind: 'synth', pitched: true, role: 'bass',
    params: [
      p('width', 'WIDTH', 0, 1, 0.51),
      p('sub', 'SUB', 0, 1, 0.55),
      p('cutoff', 'CUTOFF', 80, 12000, 262, 'exp', 'Hz'),
      p('res', 'RESONANCE', 0, 1, 0.47),
      p('drive', 'DRIVE', 0, 1, 0.71),
      p('motion', 'MOTION', 0, 1, 0.09),
      p('attack', 'ATTACK', 0.001, 3, 0.002, 'exp', 's'),
      p('release', 'RELEASE', 0.01, 5, 0.09, 'exp', 's'),
    ],
  },
  umbrawt: {
    def: 'gb_umbrawt', label: 'U-WT', kind: 'synth', pitched: true, role: 'pad',
    params: [
      p('pos', 'POSITION', 0, 1, 0.55),
      p('scan', 'SCAN', 0, 1, 0.81),
      p('cutoff', 'CUTOFF', 80, 12000, 1900, 'exp', 'Hz'),
      p('res', 'RESONANCE', 0, 1, 0.22),
      p('drive', 'DRIVE', 0, 1, 0.24),
      p('motion', 'MOTION', 0, 1, 0.79),
      p('attack', 'ATTACK', 0.001, 3, 0.38, 'exp', 's'),
      p('release', 'RELEASE', 0.01, 5, 2.1, 'exp', 's'),
    ],
  },
  umbragr: {
    def: 'gb_umbragr', label: 'U-GR', kind: 'synth', pitched: true, role: 'pad',
    params: [
      p('size', 'SIZE', 0, 1, 0.68),
      p('scatter', 'SPREAD', 0, 1, 0.44),
      p('cutoff', 'CUTOFF', 80, 12000, 2300, 'exp', 'Hz'),
      p('res', 'RESONANCE', 0, 1, 0.24),
      p('drive', 'DRIVE', 0, 1, 0.32),
      p('motion', 'MOTION', 0, 1, 0.68),
      p('attack', 'ATTACK', 0.001, 3, 0.31, 'exp', 's'),
      p('release', 'RELEASE', 0.01, 5, 1.87, 'exp', 's'),
    ],
  },
  u2hs: penumbra('u2hs', 'HS2', 'lead', 'DENSITY', 'DETUNE'),
  u2va: penumbra('u2va', 'VA2', 'bass', 'WIDTH', 'DETUNE'),
  u2wt: penumbra('u2wt', 'WT2', 'pad', 'POSITION', 'SCAN'),
  u2gr: penumbra('u2gr', 'GR2', 'pad', 'SIZE', 'SPREAD'),
  u2pls: penumbra('u2pls', 'PLS2', 'lead', 'SYNC', 'ENVELOPE'),
  // layer places the second stack of saws: octave down, unison (0) or octave up.
  ssaw: {
    def: 'gb_ssaw', label: 'SUPERSAW', kind: 'synth', pitched: true, role: 'lead',
    params: [
      p('detune', 'DETUNE', 0, 1, 0.6),
      p('layer', 'LAYER', -1, 1, 0.42),
      p('cutoff', 'CUTOFF', 80, 16000, 7500, 'exp', 'Hz'),
      p('res', 'RESONANCE', 0, 1, 0.1),
      p('envAmt', 'ENVELOPE', 0, 1, 0.08),
      p('fdecay', 'ENV TIME', 0.02, 3, 0.9, 'exp', 's'),
      p('attack', 'ATTACK', 0.001, 3, 0.004, 'exp', 's'),
      p('release', 'RELEASE', 0.01, 5, 0.35, 'exp', 's'),
    ],
  },
  stab: {
    def: 'gb_stab', label: 'STAB', kind: 'synth', pitched: true,
    params: [
      p('detune', 'DETUNE', 0, 1, 0.25),
      p('cutoff', 'CUTOFF', 100, 12000, 3000, 'exp', 'Hz'),
      p('res', 'RESONANCE', 0, 1, 0.2),
      p('envAmt', 'ENVELOPE', 0, 1, 0.4),
      p('fdecay', 'ENV TIME', 0.02, 1, 0.2, 'exp', 's'),
      p('attack', 'ATTACK', 0.001, 1, 0.003, 'exp', 's'),
      p('release', 'RELEASE', 0.01, 2, 0.15, 'exp', 's'),
    ],
  },
  pad: {
    def: 'gb_pad', label: 'PAD', kind: 'synth', pitched: true,
    params: [
      p('attack', 'ATTACK', 0.01, 4, 0.4, 'exp', 's'),
      p('release', 'RELEASE', 0.05, 6, 1.2, 'exp', 's'),
      p('detune', 'DETUNE', 0, 1, 0.3),
      p('cutoff', 'CUTOFF', 100, 10000, 1800, 'exp', 'Hz'),
      p('res', 'RESONANCE', 0, 1, 0.1),
      p('motion', 'MOTION', 0, 1, 0.3),
    ],
  },
  pluck: {
    def: 'gb_pluck', label: 'PLUCK', kind: 'synth', pitched: true,
    params: [
      p('index', 'FM DEPTH', 0, 8, 2),
      p('ratio', 'RATIO', 0.5, 8, 2, 'exp'),
      p('decay', 'DECAY', 0.05, 2, 0.3, 'exp', 's'),
      p('cutoff', 'CUTOFF', 200, 16000, 6000, 'exp', 'Hz'),
    ],
  },
  tom: {
    def: 'gb_tom', label: 'TOM', kind: 'drum',
    params: [
      p('tune', 'TUNE', 50, 400, 110, 'exp', 'Hz'),
      p('decay', 'DECAY', 0.05, 1.5, 0.35, 'exp', 's'),
      p('bend', 'BEND', 1, 4, 1.6, 'exp'),
      p('skin', 'SKIN', 0, 1, 0.25),
      p('drive', 'DRIVE', 0, 1, 0.2),
    ],
  },
  cym: {
    def: 'gb_cym', label: 'CYMBAL', kind: 'drum',
    params: [
      p('tone', 'TONE', 2000, 12000, 6000, 'exp', 'Hz'),
      p('decay', 'DECAY', 0.1, 6, 1.2, 'exp', 's'),
      p('metal', 'METAL', 0, 1, 0.6),
      p('bell', 'BELL', 0, 1, 0.2),
      p('wash', 'WASH', 0, 1, 0.5),
    ],
  },
  // glide: tied notes slide into the next one. accent: accented steps hit the filter harder.
  acid: {
    def: 'gb_acid', label: 'ACID', kind: 'synth', pitched: true, glide: true, accent: true,
    params: [
      p('wave', 'WAVE', 0, 1, 0),
      p('cutoff', 'CUTOFF', 60, 5000, 400, 'exp', 'Hz'),
      p('res', 'RESONANCE', 0, 1, 0.8),
      p('envAmt', 'ENVELOPE', 0, 1, 0.7),
      p('fdecay', 'ENV TIME', 0.03, 1.5, 0.18, 'exp', 's'),
      p('accent', 'ACCENT', 0, 1, 0.6),
      p('slide', 'SLIDE', 0.005, 0.3, 0.06, 'exp', 's'),
      p('drive', 'DRIVE', 0, 1, 0.4),
    ],
  },
  fm: {
    def: 'gb_fm', label: 'FM', kind: 'synth', pitched: true,
    params: [
      p('ratio', 'RATIO', 0.5, 8, 1, 'exp'),
      p('index', 'FM DEPTH', 0, 12, 3),
      p('idecay', 'FM TIME', 0.02, 2, 0.2, 'exp', 's'),
      p('feedback', 'FEEDBACK', 0, 1, 0.2),
      p('sub', 'SUB', 0, 1, 0.4),
      p('drive', 'DRIVE', 0, 1, 0.2),
      p('release', 'RELEASE', 0.01, 1.5, 0.08, 'exp', 's'),
    ],
  },
  wave: {
    def: 'gb_wave', label: 'WAVE', kind: 'synth', pitched: true,
    params: [
      p('pos', 'POSITION', 0, 1, 0.4),
      p('scan', 'SCAN', -1, 1, 0.3),
      p('rate', 'RATE', 0.02, 4, 0.5, 'exp', 's'),
      p('detune', 'DETUNE', 0, 1, 0.2),
      p('cutoff', 'CUTOFF', 100, 16000, 4000, 'exp', 'Hz'),
      p('res', 'RESONANCE', 0, 1, 0.2),
      p('attack', 'ATTACK', 0.001, 2, 0.005, 'exp', 's'),
      p('release', 'RELEASE', 0.01, 4, 0.25, 'exp', 's'),
    ],
  },
  // The 808 drums (gb_*8 in groovebox.scd): modelled on how the TR-808's circuits
  // make their sounds. `role` says which drum they stand in for, so kits and the DJ mix
  // treat a BD8 like a KICK.
  bd8: {
    def: 'gb_bd8', label: 'BD8', kind: 'drum', key: true, role: 'kick',
    params: [
      p('tune', 'TUNE', 35, 90, 49, 'exp', 'Hz'),
      p('decay', 'DECAY', 0.1, 2.5, 1.2, 'exp', 's'),
      p('tone', 'TONE', 0, 1, 0.4),
      p('drop', 'DROP', 0, 1, 0.25),
      p('drive', 'DRIVE', 0, 1, 0.1),
    ],
  },
  sd8: {
    def: 'gb_sd8', label: 'SD8', kind: 'drum', role: 'snare',
    params: [
      p('tune', 'TUNE', 120, 320, 180, 'exp', 'Hz'),
      p('decay', 'DECAY', 0.05, 0.8, 0.22, 'exp', 's'),
      p('tone', 'TONE', 0, 1, 0.5),
      p('snap', 'SNAP', 0, 1, 0.6),
    ],
  },
  cp8: {
    def: 'gb_cp8', label: 'CP8', kind: 'drum', role: 'clap',
    params: [
      p('tone', 'TONE', 500, 3000, 1000, 'exp', 'Hz'),
      p('decay', 'DECAY', 0.05, 1.2, 0.35, 'exp', 's'),
      p('spread', 'SPREAD', 0.004, 0.02, 0.0095, 'exp', 's'),
    ],
  },
  hh8: {
    def: 'gb_hh8', label: 'HH8', kind: 'drum', role: 'hat',
    params: [
      p('decay', 'DECAY', 0.01, 1.2, 0.045, 'exp', 's'),
      p('tone', 'TONE', 0, 1, 0.5),
    ],
  },
  cy8: {
    def: 'gb_cy8', label: 'CY8', kind: 'drum', role: 'cym',
    params: [
      p('decay', 'DECAY', 0.2, 6, 1.4, 'exp', 's'),
      p('tone', 'TONE', 0, 1, 0.5),
    ],
  },
  cb8: {
    def: 'gb_cb8', label: 'CB8', kind: 'drum', role: 'perc',
    params: [
      p('tune', 'TUNE', 300, 1000, 540, 'exp', 'Hz'),
      p('decay', 'DECAY', 0.05, 1.5, 0.35, 'exp', 's'),
      p('tone', 'TONE', 800, 6000, 2640, 'exp', 'Hz'),
    ],
  },
  tm8: {
    def: 'gb_tm8', label: 'TM8', kind: 'drum', role: 'tom',
    params: [
      p('tune', 'TUNE', 50, 450, 100, 'exp', 'Hz'),
      p('decay', 'DECAY', 0.05, 1.5, 0.4, 'exp', 's'),
      p('drop', 'DROP', 0, 1, 0.15),
      p('noise', 'NOISE', 0, 1, 0.25),
    ],
  },
  // Sampler: plays the built-in samples. Notes set the speed (C4 = as recorded), so a stab
  // plays riffs; CUT stops each hit at the end of its step for hard chopped stutters.
  smp: {
    def: 'gb_smp', label: 'SAMPLER', kind: 'drum', pitched: true,
    params: [
      p('smp', 'SAMPLE', 0, 14, 0),
      p('start', 'START', 0, 0.95, 0),
      p('tune', 'TUNE', -12, 12, 0),
      p('len', 'LENGTH', 0.02, 4, 4, 'exp', 's'),
      p('cut', 'CUT', 0, 1, 0),
      p('back', 'REVERSE', 0, 1, 0),
    ],
  },
  vox: {
    def: 'gb_vox', label: 'VOX', kind: 'synth', pitched: true,
    params: [
      p('vowel', 'VOWEL', 0, 1, 0.2),
      p('talk', 'TALK', -1, 1, 0.4),
      p('rate', 'RATE', 0.02, 2, 0.15, 'exp', 's'),
      p('buzz', 'BUZZ', 0, 1, 0.5),
      p('detune', 'DETUNE', 0, 1, 0.2),
      p('bright', 'BRIGHT', 0, 1, 0.5),
      p('attack', 'ATTACK', 0.001, 2, 0.01, 'exp', 's'),
      p('release', 'RELEASE', 0.01, 4, 0.15, 'exp', 's'),
    ],
  },
  // The orchestra (gb_bow ... gb_timp in groovebox.scd): acoustic instruments, synthesized, for the
  // CLASSICAL and REMAKES sets. They play notes like any synth; the timpani's note tunes the kettle.
  bow: {
    def: 'gb_bow', label: 'STRINGS', kind: 'synth', pitched: true, orchestra: true,
    params: [
      p('attack', 'ATTACK', 0.005, 3, 0.12, 'exp', 's'),
      p('release', 'RELEASE', 0.05, 4, 0.4, 'exp', 's'),
      p('ens', 'ENSEMBLE', 0, 1, 0.5),
      p('bright', 'BOW', 0, 1, 0.5),
      p('vib', 'VIBRATO', 0, 1, 0.4),
      p('trem', 'TREMOLO', 0, 1, 0),
    ],
  },
  pizz: {
    def: 'gb_pizz', label: 'PIZZICATO', kind: 'synth', pitched: true, orchestra: true,
    params: [
      p('decay', 'DECAY', 0.1, 4, 0.5, 'exp', 's'),
      p('bright', 'BRIGHT', 0, 1, 0.4),
      p('body', 'BODY', 0, 1, 0.5),
    ],
  },
  harpsi: {
    def: 'gb_harpsi', label: 'HARPSI', kind: 'synth', pitched: true, orchestra: true,
    params: [
      p('bright', 'BRIGHT', 0, 1, 0.6),
      p('four', 'OCTAVE', 0, 1, 0.5),
      p('decay', 'DECAY', 0.2, 8, 2.5, 'exp', 's'),
      p('release', 'RELEASE', 0.02, 2, 0.09, 'exp', 's'),
    ],
  },
  piano: {
    def: 'gb_piano', label: 'PIANO', kind: 'synth', pitched: true, orchestra: true,
    params: [
      p('hard', 'HAMMER', 0, 1, 0.5),
      p('decay', 'DECAY', 0.3, 8, 3, 'exp', 's'),
      p('release', 'RELEASE', 0.02, 3, 0.25, 'exp', 's'),
      p('detune', 'DETUNE', 0, 1, 0.3),
    ],
  },
  brass: {
    def: 'gb_brass', label: 'BRASS', kind: 'synth', pitched: true, orchestra: true,
    params: [
      p('attack', 'ATTACK', 0.005, 2, 0.05, 'exp', 's'),
      p('release', 'RELEASE', 0.02, 3, 0.25, 'exp', 's'),
      p('bright', 'BRIGHT', 0, 1, 0.4),
      p('swell', 'SWELL', 0, 1, 0),
      p('vib', 'VIBRATO', 0, 1, 0.15),
    ],
  },
  timp: {
    def: 'gb_timp', label: 'TIMPANI', kind: 'synth', pitched: true, orchestra: true,
    params: [
      p('decay', 'DECAY', 0.2, 5, 1.8, 'exp', 's'),
      p('hard', 'STICKS', 0, 1, 0.4),
      p('tone', 'TONE', 0, 1, 0.5),
    ],
  },
};

/**
 * The built-in samples, in SMPL knob order: web/public/samples/NN-name.wav, rendered from
 * synthdefs/samples.scd. All synthesized here (formant shouts, modal metal, noise), none
 * taken from a record. Add new ones at the end so saved songs keep their sounds.
 */
export const SAMPLE_NAMES = ['hey', 'ha', 'huh', 'orch', 'brass', 'choir', 'metal', 'anvil', 'hammer', 'glass', 'steam', 'boom', 'gate', 'radio', 'chain'];
/** SMPL knob value for a sample name: smp('orch') = 3. */
export const smp = (name) => {
  const i = SAMPLE_NAMES.indexOf(name);
  if (i < 0) throw new Error(`no sample ${name}`);
  return i;
};

/** Per-track mix controls, shown on the MIX page. */
export const MIX_PARAMS = [
  p('amp', 'LEVEL', 0, 1.2, 0.7),
  p('pan', 'PAN', -1, 1, 0),
  p('revSend', 'REVERB', 0, 1, 0),
  p('dlySend', 'DELAY', 0, 1, 0),
  p('transpose', 'TRANSPOSE', -24, 24, 0),
];

/** Per-track insert effects, shown on the FX page. Stored with the mix values; the keys are SynthDef controls. */
export const FX_PARAMS = [
  p('fxDist', 'DISTORT', 0, 1, 0),
  p('fxCrush', 'CRUSH', 0, 1, 0),
  p('fxLpf', 'LOWPASS', 100, 20000, 20000, 'exp', 'Hz'),
  p('fxHpf', 'HIGHPASS', 20, 8000, 20, 'exp', 'Hz'),
];

/** Everything on a track that a step can lock and an LFO can move. */
export function trackParamSpecs(machine) {
  return [...(MACHINES[machine]?.params ?? []), ...MIX_PARAMS.filter((s) => s.key !== 'transpose'), ...FX_PARAMS];
}

/** Global controls on the master (MST) page; the keys are gb_master args. */
export const MASTER_PARAMS = [
  p('volume', 'VOLUME', 0, 1.2, 0.8),
  p('duck', 'DUCK', 0, 0.95, 0.6),
  p('duckRelease', 'DUCK TIME', 0.03, 0.6, 0.18, 'exp', 's'),
  p('revSize', 'ROOM SIZE', 0, 1, 0.7),
  p('revDamp', 'ROOM DAMP', 0, 1, 0.5),
  p('dlyFb', 'FEEDBACK', 0, 0.9, 0.45),
  p('lpf', 'LOWPASS', 200, 20000, 20000, 'exp', 'Hz'),
  p('hpf', 'HIGHPASS', 20, 2000, 20, 'exp', 'Hz'),
];

export const MACHINE_ORDER = Object.keys(MACHINES);

/** The machine list as the menu shows it: groups that fold, each machine with a few words on its sound where the name does not say it. */
export const MACHINE_GROUPS = [
  { label: 'DRUMS', detail: 'kick to cymbal', machines: {
    kick: '', snare: '', clap: '', hat: '', tom: '', cym: '', perc: 'percussion',
  } },
  { label: '808', detail: 'the 808 circuits', machines: {
    bd8: 'kick', sd8: 'snare', cp8: 'clap', hh8: 'hi-hat', tm8: 'tom, conga', cy8: 'cymbal', cb8: 'cowbell',
  } },
  { label: 'SYNTHS', detail: 'bass, leads, chords', machines: {
    bass: '', acid: '303 line', fm: 'FM bass', ssaw: 'wide supersaw', stab: 'chord stab', wave: 'wavetable', pluck: '', pad: '', vox: 'talking voice',
  } },
  { label: 'UMBRA', detail: 'umbra, penumbra', machines: {
    umbra: 'five saws, sub', umbrahs: 'stacked saws', umbrava: 'pulse, saw, sub', umbrawt: 'harmonic frames', umbragr: 'FM grains',
    u2hs: 'penumbra saws', u2va: 'penumbra bass', u2wt: 'penumbra frames', u2gr: 'penumbra grains', u2pls: 'penumbra sync',
  } },
  { label: 'ORCHESTRA', detail: 'strings, keys, brass', machines: {
    bow: 'bowed section', pizz: 'plucked strings', harpsi: 'harpsichord', piano: '', brass: 'horns, trumpets', timp: 'tuned drums',
  } },
  { label: 'SAMPLES, FX', detail: 'sampler, sweep', machines: { smp: '15 samples', sweep: 'noise sweep' } },
];

/** The groups above as entries for the menu; machines a song brings along get a group of their own. */
export function machineGroups() {
  const entry = (id, about) => ({ id, label: MACHINES[id].label, about });
  const own = MACHINE_ORDER.filter((id) => MACHINES[id].custom);
  return [
    ...MACHINE_GROUPS.map((g) => ({ label: g.label, detail: g.detail, machines: Object.entries(g.machines).map(([id, about]) => entry(id, about)) })),
    ...(own.length ? [{ label: '★ OWN', detail: 'from this song', machines: own.map((id) => entry(id, MACHINES[id].pitched ? 'plays notes' : 'drum')) }] : []),
  ];
}
export const SYNTHDEF_NAMES = [...new Set(Object.values(MACHINES).map((m) => m.def)), 'gb_master', 'gb_lfo'];

export function paramToUnit(spec, v) {
  const x = spec.curve === 'exp'
    ? Math.log(v / spec.min) / Math.log(spec.max / spec.min)
    : (v - spec.min) / (spec.max - spec.min);
  return Math.min(1, Math.max(0, x));
}

export function unitToParam(spec, u) {
  u = Math.min(1, Math.max(0, u));
  return spec.curve === 'exp' ? spec.min * (spec.max / spec.min) ** u : spec.min + (spec.max - spec.min) * u;
}

export function formatParam(spec, v) {
  if (spec.key === 'transpose') return (v > 0 ? '+' : '') + Math.round(v);
  if (spec.key === 'pan') return Math.abs(v) < 0.02 ? 'C' : (v < 0 ? 'L' : 'R') + Math.round(Math.abs(v) * 64);
  if (spec.unit === 'Hz') return v >= 1000 ? (v / 1000).toFixed(v >= 10000 ? 1 : 2) + 'k' : Math.round(v) + '';
  if (spec.key === 'smp') return (SAMPLE_NAMES[Math.round(v)] ?? '?').toUpperCase();
  if (spec.key === 'cut' || spec.key === 'back') return v > 0.5 ? 'ON' : 'OFF';
  if (spec.key === 'tune' && spec.min < 0) return (v > 0 ? '+' : '') + v.toFixed(1);
  if (spec.key === 'scan' || spec.key === 'layer') return (v > 0 ? '+' : '') + Math.round(v * 100);
  if (spec.unit === 's') return v < 1 ? Math.round(v * 1000) + 'ms' : v.toFixed(2) + 's';
  if (spec.max <= 1.2 && spec.min >= -1) return Math.round(v * 100) + '';
  return v.toFixed(v < 10 ? 2 : 1);
}
