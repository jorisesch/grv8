// GRV-8 groovebox: SynthDef sources.
//
// Compile with ./synthdefs/build.sh (which runs it through compile.scd). It writes one .scsyndef per SynthDef into
// web/public/synthdefs/, which both engines load: SuperSonic (scsynth in WASM)
// in the browser, and the native scsynth in the Docker image.
//
// Bus layout, shared with web/src/engine/buses.js:
//   0-1   hardware out (master only)
//   16-17 music bus   (bass, stab, pad: ducked by the kick)
//   18-19 drum bus
//   20-21 reverb send
//   22-23 delay send
//   24    sidechain key (mono)
//
// Every voice takes the same routing args, so the sequencer can treat them alike:
//   out, rev, dly, key  : buses
//   amp, pan            : level and position
//   revSend, dlySend    : send levels 0..1
//   keyAmt              : how much this voice feeds the sidechain key (kick: 1)
//   sus                 : note length in seconds (pitched voices)
//   fxDist, fxCrush, fxLpf, fxHpf : per-track insert effects (see fx below)
//   gate, gateRel       : live key release (see fx below); sequenced notes leave gate at 1

(
var dir = ~outDir ? (PathName(thisProcess.nowExecutingPath).pathOnly +/+ "../web/public/synthdefs/");
var defs = List.new;
// Per-track insert effects (the FX page): overdrive, sample-rate crush, low and high pass.
// Named controls, so every voice has them without listing them in its arguments.
var fx = { |sig|
	var dist = \fxDist.kr(0), crush = \fxCrush.kr(0);
	var wet = (sig * (1 + (dist * 24))).tanh * (1 - (dist * 0.45));
	sig = XFade2.ar(sig, wet, (dist * 8).clip(0, 1) * 2 - 1);
	sig = Select.ar(crush > 0.001, [sig, Latch.ar(sig, Impulse.ar(SampleRate.ir * (0.012 ** crush)))]);
	sig = HPF.ar(LPF.ar(sig, \fxLpf.kr(20000).clip(100, 20000)), \fxHpf.kr(20).clip(10, 8000));
	// A gate for notes played live on a MIDI keyboard: it stays open (gate=1) for sequenced
	// notes, which end by their own envelope; a key let go sets gate 0 and the voice fades
	// out over gateRel seconds and frees itself.
	sig * EnvGen.ar(Env([1, 1, 0], [0.001, 1], -4, 1), \gate.kr(1), timeScale: \gateRel.kr(0.1), doneAction: 2);
};
var route = { |sig, out, rev, dly, key, amp, pan, revSend, dlySend, keyAmt|
	var st = Pan2.ar(fx.(sig), pan) * amp;
	Out.ar(out, st);
	Out.ar(rev, st * revSend);
	Out.ar(dly, st * dlySend);
	Out.ar(key, sig * keyAmt);
};

// ---------------------------------------------------------------- drums

defs.add(SynthDef(\gb_kick, { |out=18, rev=20, dly=22, key=24, amp=0.8, pan=0, revSend=0, dlySend=0, keyAmt=1,
	tune=45, sweep=4, pdecay=0.05, decay=0.45, click=0.4, drive=0.3|
	var pEnv = EnvGen.ar(Env([tune * sweep, tune * 1.3, tune], [pdecay * 0.3, pdecay * 2], [-4, -6]));
	var aEnv = EnvGen.ar(Env.perc(0.002, decay, 1, -5), doneAction: 2);
	var body = SinOsc.ar(pEnv, 0.5pi) * aEnv;
	var clk = HPF.ar(WhiteNoise.ar, 1800) * EnvGen.ar(Env.perc(0.0005, 0.008)) * click;
	var sig = body + clk;
	sig = (sig * (1 + (drive * 8))).tanh * (1 - (drive * 0.35));
	route.(sig, out, rev, dly, key, amp, pan, revSend, dlySend, keyAmt);
}));

defs.add(SynthDef(\gb_clap, { |out=18, rev=20, dly=22, key=24, amp=0.6, pan=0, revSend=0.15, dlySend=0, keyAmt=0,
	tone=1200, decay=0.25, spread=0.012, snap=0.5|
	var n = WhiteNoise.ar;
	// The hit is on the beat: the first burst is the loudest and the tail starts with it.
	// The later bursts are quieter flams on top (they used to carry the tail, which put
	// the weight of the clap three spreads late).
	var bursts = EnvGen.ar(Env([0, 1, 0, 0.6, 0, 0.45, 0, 0.3, 0], [0.0005, spread, 0.0005, spread, 0.0005, spread, 0.0005, spread], -6));
	var tail = EnvGen.ar(Env.perc(0.001, decay, 0.55, -6), doneAction: 2);
	var body = BPF.ar(n, tone, 0.6) * (bursts + tail) * 3;
	var top = HPF.ar(n, 4000) * EnvGen.ar(Env.perc(0.001, 0.04)) * snap;
	var sig = (body + top).tanh;
	route.(sig, out, rev, dly, key, amp, pan, revSend, dlySend, keyAmt);
}));

defs.add(SynthDef(\gb_snare, { |out=18, rev=20, dly=22, key=24, amp=0.6, pan=0, revSend=0.1, dlySend=0, keyAmt=0,
	tune=180, decay=0.2, snap=0.6, tone=0.5|
	var bodyEnv = EnvGen.ar(Env.perc(0.001, decay * 0.6));
	var body = SinOsc.ar(EnvGen.ar(Env([tune * 2, tune], [0.02])) ) * bodyEnv * tone;
	var noiseEnv = EnvGen.ar(Env.perc(0.001, decay), doneAction: 2);
	var nz = BPF.ar(WhiteNoise.ar, 5000, 1.2) * noiseEnv * snap * 2;
	var sig = (body + nz).tanh;
	route.(sig, out, rev, dly, key, amp, pan, revSend, dlySend, keyAmt);
}));

defs.add(SynthDef(\gb_hat, { |out=18, rev=20, dly=22, key=24, amp=0.4, pan=0, revSend=0, dlySend=0, keyAmt=0,
	tone=8000, decay=0.05, metal=0.5|
	var env = EnvGen.ar(Env.perc(0.0008, decay, 1, -6), doneAction: 2);
	var ratios = [1, 1.3420, 1.2312, 1.6532, 1.9523, 2.1523];
	var met = Mix(Pulse.ar(ratios * 205 * (1 + metal), 0.5)) * 0.25;
	var nz = WhiteNoise.ar;
	var sig = XFade2.ar(nz, met, metal * 2 - 1);
	sig = RHPF.ar(sig, tone, 0.7) * env;
	sig = HPF.ar(sig, tone * 0.8);
	route.(sig, out, rev, dly, key, amp, pan, revSend, dlySend, keyAmt);
}));

defs.add(SynthDef(\gb_perc, { |out=18, rev=20, dly=22, key=24, amp=0.5, pan=0, revSend=0.2, dlySend=0.1, keyAmt=0,
	freq=300, decay=0.18, bend=1.5, noise=0.2, ring=0.3|
	var env = EnvGen.ar(Env.perc(0.001, decay, 1, -4), doneAction: 2);
	var f = freq * EnvGen.ar(Env([bend, 1], [0.03], -4));
	var tonal = SinOsc.ar(f) + (Ringz.ar(Impulse.ar(0), f * 2.4, decay * ring) * 0.3);
	var nz = BPF.ar(WhiteNoise.ar, f * 3, 0.5) * noise * 2;
	var sig = ((tonal + nz) * env).tanh;
	route.(sig, out, rev, dly, key, amp, pan, revSend, dlySend, keyAmt);
}));

// Noise riser / sweep, for builds and transitions. sus = length in seconds.
defs.add(SynthDef(\gb_sweep, { |out=16, rev=20, dly=22, key=24, amp=0.35, pan=0, revSend=0.4, dlySend=0.2, keyAmt=0,
	sus=2, lo=300, hi=9000, res=0.3, dir=1|
	var env = EnvGen.ar(Env([0, 1, 0], [sus * 0.95, sus * 0.05], [3, -4]), doneAction: 2);
	var fenv = EnvGen.ar(Env([0, 1], [sus], 4));
	var up = lo * ((hi / lo) ** fenv);
	var down = hi * ((lo / hi) ** fenv);
	var cf = Select.ar(dir > 0, [down, up]);
	var sig = RLPF.ar(WhiteNoise.ar, cf.clip(40, 18000), 1 - (res * 0.9)) * env;
	var st = fx.([sig, DelayN.ar(sig, 0.02, 0.011)]) * amp;
	Out.ar(out, st);
	Out.ar(rev, st * revSend);
	Out.ar(dly, st * dlySend);
}));

// ---------------------------------------------------------------- 808 circuits
//
// A drum set modelled on how the TR-808's circuits make their sounds, used by the 808
// kit. The drums above are GRV-8's own sketches, used by the other kits and the songs.
//   - kick, snare, toms: a short trigger pulse rings a resonant filter (the 808's
//     bridged-T networks), so the body is a ringing filter, not an oscillator.
//     Ringz answers a one-sample impulse with a ring of height 1, so the ~1 ms pulse
//     (about 0.5 ms of area) is scaled by 1 / (0.0005 * SampleRate) so that it rings the same
//     whatever the sample rate.
//   - hats, cymbal, cowbell: six square waves at the 808's odd, unrelated pitches;
//     the cowbell uses two of them (540 and 800 Hz).
//   - clap: band-passed noise hit by a train of fast saw-shaped bursts, plus a tail.
// Every hit drifts a hair in pitch, like analog parts do. Accents come from step velocity.

defs.add(SynthDef(\gb_bd8, { |out=18, rev=20, dly=22, key=24, amp=0.8, pan=0, revSend=0, dlySend=0, keyAmt=1,
	tune=49, decay=1.2, tone=0.4, drop=0.25, drive=0.1|
	// The trigger: a pulse about a millisecond long. It rings the filter and, low-passed by
	// TONE, leaks through as the click at the front of the hit.
	var trig = EnvGen.ar(Env([0, 1, 0], [0.0002, 0.0011], [0, -3]));
	// The ring starts a little sharp and settles: the 808 kick's slight pitch drop.
	var f = tune * Rand(0.994, 1.006) * EnvGen.ar(Env([1 + drop, 1], [0.035 + (decay * 0.02)], -4));
	var body = Ringz.ar(trig, f, decay) * (2.3 / (SampleRate.ir * 0.0005));
	var click = LPF.ar(trig, 150 + (tone * 5000)) * tone * 0.6;
	var sig = ((body + click) * (1 + (drive * 4))).tanh * (1 - (drive * 0.3));
	sig = sig * EnvGen.ar(Env([1, 1, 0], [decay * 1.1, 0.03]), doneAction: 2);
	route.(LeakDC.ar(sig), out, rev, dly, key, amp, pan, revSend, dlySend, keyAmt);
}));

defs.add(SynthDef(\gb_sd8, { |out=18, rev=20, dly=22, key=24, amp=0.6, pan=0, revSend=0.1, dlySend=0, keyAmt=0,
	tune=180, decay=0.22, tone=0.5, snap=0.6|
	var trig = EnvGen.ar(Env([0, 1, 0], [0.0002, 0.0012], [0, -3]));
	var drift = Rand(0.994, 1.006);
	// Two ringing bodies, the upper one shorter. TONE leans from the low one to the high one.
	var lo = Ringz.ar(trig, tune * drift, 0.14) * (1.2 - (tone * 0.7));
	var hi = Ringz.ar(trig, tune * 1.85 * drift, 0.07) * (0.5 + (tone * 0.7));
	var body = (lo + hi) * (1.2 / (SampleRate.ir * 0.0005));
	// SNAPPY: high-passed noise with its own envelope, which sets how long the snare lasts.
	var nz = HPF.ar(WhiteNoise.ar, 1800) * EnvGen.ar(Env.perc(0.0008, decay, 1, -5)) * snap * 0.6;
	var sig = (body + nz).tanh;
	sig = sig * EnvGen.ar(Env([1, 1, 0], [decay.max(0.15) * 1.05, 0.02]), doneAction: 2);
	route.(sig, out, rev, dly, key, amp, pan, revSend, dlySend, keyAmt);
}));

defs.add(SynthDef(\gb_cp8, { |out=18, rev=20, dly=22, key=24, amp=0.6, pan=0, revSend=0.15, dlySend=0, keyAmt=0,
	tone=1000, decay=0.35, spread=0.0095|
	var n = WhiteNoise.ar;
	// Three fast saw-shaped bursts and a fourth that opens into the tail, as in the 808.
	// The first is the loudest so the clap lands on the beat.
	var saw = Env([0, 1, 0.15, 0.85, 0.15, 0.75, 0.15, 0.7, 0], [0.0003, spread, 0.0003, spread, 0.0003, spread, 0.0003, spread], -3);
	var bursts = EnvGen.ar(saw);
	var tail = EnvGen.ar(Env([0, 0, 0.6, 0], [spread * 3, 0.002, decay], [0, 0, -5]));
	var sig = (BPF.ar(n, tone, 0.45) * bursts * 3.2) + (BPF.ar(n, tone * 1.05, 0.3) * tail * 3.5);
	sig = sig.tanh * EnvGen.ar(Env([1, 1, 0], [(spread * 3) + decay, 0.02]), doneAction: 2);
	route.(sig, out, rev, dly, key, amp, pan, revSend, dlySend, keyAmt);
}));

// Hats: the six squares through a high band-pass, then a high pass after the envelope.
// One machine for closed and open: DEC picks which (open is anything over 120 ms).
defs.add(SynthDef(\gb_hh8, { |out=18, rev=20, dly=22, key=24, amp=0.4, pan=0, revSend=0, dlySend=0, keyAmt=0,
	decay=0.045, tone=0.5|
	var metal = Mix(Pulse.ar([205.3, 304.4, 369.6, 522.7, 540, 800] * Rand(0.997, 1.003), 0.5)) / 6;
	var env = EnvGen.ar(Env.perc(0.0005, decay, 1, -7), doneAction: 2);
	var band = BPF.ar(metal, 7000 + (tone * 4000), 0.55);
	var sig = HPF.ar(HPF.ar(band * env, 6000 + (tone * 2000)), 6000) * 9;
	route.(sig, out, rev, dly, key, amp, pan, revSend, dlySend, keyAmt);
}));

// Cymbal: the same six squares split into a low and a high band with their own decays.
// TONE leans from the low, clangy band to the high, hissy one.
defs.add(SynthDef(\gb_cy8, { |out=18, rev=20, dly=22, key=24, amp=0.4, pan=0, revSend=0.2, dlySend=0, keyAmt=0,
	decay=1.4, tone=0.5|
	var metal = Mix(Pulse.ar([205.3, 304.4, 369.6, 522.7, 540, 800] * Rand(0.997, 1.003), 0.5)) / 6;
	var low = BPF.ar(metal, 3440, 0.5) * EnvGen.ar(Env.perc(0.001, decay * 0.45, 1, -5)) * (1.2 - tone);
	var high = BPF.ar(metal, 7100, 0.5) * EnvGen.ar(Env.perc(0.001, decay, 1, -4)) * (0.4 + tone);
	var sig = HPF.ar((low * 0.8) + high, 2500) * 5;
	sig = sig * EnvGen.ar(Env([1, 1, 0], [decay, 0.02]), doneAction: 2);
	route.(sig, out, rev, dly, key, amp, pan, revSend, dlySend, keyAmt);
}));

// Cowbell: two of the squares (540 and 800 Hz) through a band pass, with the 808's two-part
// envelope: a sharp spike, then a softer ring.
defs.add(SynthDef(\gb_cb8, { |out=18, rev=20, dly=22, key=24, amp=0.5, pan=0, revSend=0.15, dlySend=0, keyAmt=0,
	tune=540, decay=0.35, tone=2640|
	var f = tune * Rand(0.997, 1.003);
	var sq = Mix(Pulse.ar([f, f * 1.4815], 0.5)) * 0.5;
	var env = EnvGen.ar(Env([0, 1, 0.3, 0], [0.0005, 0.015, decay], [0, -4, -5]), doneAction: 2);
	var sig = (BPF.ar(sq, tone, 0.8) * 3.2) + (LPF.ar(sq, 1500) * 0.55);
	route.(sig * env, out, rev, dly, key, amp, pan, revSend, dlySend, keyAmt);
}));

// Toms and congas: a ringing filter like the kick, with a quicker drop and a puff of pink noise.
defs.add(SynthDef(\gb_tm8, { |out=18, rev=20, dly=22, key=24, amp=0.6, pan=0, revSend=0.15, dlySend=0, keyAmt=0,
	tune=100, decay=0.4, drop=0.15, noise=0.25|
	var trig = EnvGen.ar(Env([0, 1, 0], [0.0002, 0.0011], [0, -3]));
	var f = tune * Rand(0.994, 1.006) * EnvGen.ar(Env([1 + drop, 1], [0.05], -4));
	var body = Ringz.ar(trig, f, decay) * (1.6 / (SampleRate.ir * 0.0005));
	var nz = BPF.ar(PinkNoise.ar, f * 4, 1) * EnvGen.ar(Env.perc(0.001, decay * 0.4, 1, -6)) * noise * 2;
	var sig = (body + nz).tanh * EnvGen.ar(Env([1, 1, 0], [decay * 1.05, 0.02]), doneAction: 2);
	route.(sig, out, rev, dly, key, amp, pan, revSend, dlySend, keyAmt);
}));

// ---------------------------------------------------------------- pitched

defs.add(SynthDef(\gb_bass, { |out=16, rev=20, dly=22, key=24, amp=0.6, pan=0, revSend=0, dlySend=0, keyAmt=0,
	freq=55, sus=0.2, wave=0.3, sub=0.5, cutoff=600, res=0.3, envAmt=0.5, fdecay=0.15, drive=0.3, release=0.05|
	var env = EnvGen.ar(Env([0, 1, 1, 0], [0.003, sus, release], [0, 0, -4]), doneAction: 2);
	var fenv = EnvGen.ar(Env.perc(0.002, fdecay, 1, -4));
	var osc = XFade2.ar(Saw.ar(freq), Pulse.ar(freq, 0.5), wave * 2 - 1);
	var sig = osc + (SinOsc.ar(freq * 0.5) * sub);
	var cf = (cutoff * (1 + (envAmt * fenv * 8))).clip(30, 18000);
	sig = RLPF.ar(sig, cf, 1 - (res * 0.92));
	sig = (sig * (1 + (drive * 6))).tanh;
	sig = LeakDC.ar(sig) * env * 0.7;
	route.(sig, out, rev, dly, key, amp, pan, revSend, dlySend, keyAmt);
}));

// Supersaw-ish stab / lead.
defs.add(SynthDef(\gb_stab, { |out=16, rev=20, dly=22, key=24, amp=0.4, pan=0, revSend=0.25, dlySend=0.2, keyAmt=0,
	freq=440, sus=0.15, detune=0.25, cutoff=3000, res=0.2, envAmt=0.4, fdecay=0.2, attack=0.003, release=0.15|
	var env = EnvGen.ar(Env([0, 1, 1, 0], [attack, sus, release], [0, 0, -4]), doneAction: 2);
	var fenv = EnvGen.ar(Env.perc(0.002, fdecay, 1, -4));
	var dt = [-1, -0.6, -0.25, 0, 0.25, 0.6, 1] * detune * 0.02;
	var saws = Saw.ar(freq * (1 + dt));
	var sig = [Mix(saws[[0, 2, 4, 6]]), Mix(saws[[1, 3, 5]]) * 1.2] * 0.3;
	var cf = (cutoff * (1 + (envAmt * fenv * 6))).clip(60, 18000);
	sig = RLPF.ar(sig, cf, 1 - (res * 0.9)) * env;
	sig = fx.(Balance2.ar(sig[0], sig[1], pan)) * amp;
	Out.ar(out, sig);
	Out.ar(rev, sig * revSend);
	Out.ar(dly, sig * dlySend);
}));

// Slow, wide pad.
defs.add(SynthDef(\gb_pad, { |out=16, rev=20, dly=22, key=24, amp=0.3, pan=0, revSend=0.5, dlySend=0.1, keyAmt=0,
	freq=220, sus=1, attack=0.4, release=1.2, detune=0.3, cutoff=1800, res=0.1, motion=0.3|
	var env = EnvGen.ar(Env([0, 1, 1, 0], [attack, sus, release], [2, 0, -3]), doneAction: 2);
	var dt = [-1, -0.3, 0.4, 1] * detune * 0.012;
	var lfo = SinOsc.kr([0.13, 0.17], [0, 1]).range(1 - motion, 1);
	var l = Mix(Saw.ar(freq * (1 + dt[[0, 2]]))) + Pulse.ar(freq * 0.5, 0.3, 0.4);
	var r = Mix(Saw.ar(freq * (1 + dt[[1, 3]]))) + Pulse.ar(freq * 0.501, 0.3, 0.4);
	var sig = RLPF.ar([l, r] * 0.25, (cutoff * lfo).clip(60, 18000), 1 - (res * 0.85)) * env;
	sig = fx.(Balance2.ar(sig[0], sig[1], pan)) * amp;
	Out.ar(out, sig);
	Out.ar(rev, sig * revSend);
	Out.ar(dly, sig * dlySend);
}));

// Plucky FM, good for arps and hooks.
defs.add(SynthDef(\gb_pluck, { |out=16, rev=20, dly=22, key=24, amp=0.4, pan=0, revSend=0.2, dlySend=0.3, keyAmt=0,
	freq=440, sus=0.1, index=2, ratio=2, decay=0.3, cutoff=6000|
	var env = EnvGen.ar(Env.perc(0.002, decay + sus, 1, -5), doneAction: 2);
	var ienv = EnvGen.ar(Env.perc(0.001, decay * 0.5));
	var mod = SinOsc.ar(freq * ratio) * freq * index * ienv;
	var sig = SinOsc.ar(freq + mod);
	sig = LPF.ar(sig, cutoff) * env;
	route.(sig, out, rev, dly, key, amp, pan, revSend, dlySend, keyAmt);
}));

// Tom: a pitched drum with a falling tune and a little skin noise.
defs.add(SynthDef(\gb_tom, { |out=18, rev=20, dly=22, key=24, amp=0.6, pan=0, revSend=0.15, dlySend=0, keyAmt=0,
	tune=110, decay=0.35, bend=1.6, skin=0.25, drive=0.2|
	var env = EnvGen.ar(Env.perc(0.001, decay, 1, -5), doneAction: 2);
	var f = tune * EnvGen.ar(Env([bend, 1, 0.92], [0.06, decay], [-5, -2]));
	var body = SinOsc.ar(f, 0.5pi) + (SinOsc.ar(f * 1.5) * 0.15);
	var nz = BPF.ar(WhiteNoise.ar, f * 4, 0.8) * EnvGen.ar(Env.perc(0.001, 0.04)) * skin * 3;
	var sig = ((body + nz) * env * (1 + (drive * 5))).tanh * (1 - (drive * 0.3));
	route.(sig, out, rev, dly, key, amp, pan, revSend, dlySend, keyAmt);
}));

// Cymbal: ride, crash or bell. Six detuned squares, ring-modulated, through band and high pass.
defs.add(SynthDef(\gb_cym, { |out=18, rev=20, dly=22, key=24, amp=0.4, pan=0, revSend=0.2, dlySend=0, keyAmt=0,
	tone=6000, decay=1.2, metal=0.6, bell=0.2, wash=0.5|
	var env = EnvGen.ar(Env.perc(0.001, decay, 1, -4), doneAction: 2);
	var hit = EnvGen.ar(Env.perc(0.0005, 0.06, 1, -6));
	var ratios = [1, 1.4471, 1.6170, 1.9265, 2.5028, 2.6637];
	var sq = Pulse.ar(ratios * 320 * (1 + metal), 0.5);
	var ring = (sq[0] * sq[3]) + (sq[1] * sq[4]) + (sq[2] * sq[5]);
	var shimmer = BPF.ar(ring, tone, 0.5) + HPF.ar(ring, tone * 1.4);
	var noise = HPF.ar(WhiteNoise.ar, tone) * wash;
	var ping = SinOsc.ar([540, 800] * (1 + metal)).sum * bell * 0.5 * EnvGen.ar(Env.perc(0.001, decay * 0.5));
	var sig = ((shimmer * 0.5) + noise) * (env + (hit * 0.6)) * 0.5 + (ping * 0.5);
	route.(HPF.ar(sig, 300), out, rev, dly, key, amp, pan, revSend, dlySend, keyAmt);
}));

// Acid: one oscillator into a squelchy resonant low pass. `from` is the pitch of the note
// before; when the notes are tied the sequencer sends it and the pitch slides. acc = accent.
defs.add(SynthDef(\gb_acid, { |out=16, rev=20, dly=22, key=24, amp=0.6, pan=0, revSend=0, dlySend=0.1, keyAmt=0,
	freq=110, sus=0.12, from=0, acc=0, wave=0, cutoff=400, res=0.8, envAmt=0.7, fdecay=0.18, accent=0.6, slide=0.06, drive=0.4|
	var f = Select.kr(from > 0, [freq, XLine.kr(from.max(20), freq, slide.max(0.005))]);
	var env = EnvGen.ar(Env([0, 1, 0.8, 0], [0.003, sus, 0.03], [0, -2, -4]), doneAction: 2);
	var fenv = EnvGen.ar(Env.perc(0.003, fdecay * (1 - (acc * accent * 0.5)), 1, -4));
	var osc = XFade2.ar(Saw.ar(f), Pulse.ar(f, 0.5), wave * 2 - 1);
	var amt = envAmt * (1 + (acc * accent));
	var cf = (cutoff * (1 + (amt * fenv * 10))).clip(40, 16000);
	var sig = RLPF.ar(osc, cf, (1 - (res * 0.95)).max(0.04));
	sig = RLPF.ar(sig, (cf * 1.2).clip(40, 18000), 0.7);
	sig = (sig * (1 + (drive * 8)) * (1 + (acc * accent * 0.7))).tanh;
	sig = LeakDC.ar(sig) * env * 0.5;
	route.(sig, out, rev, dly, key, amp, pan, revSend, dlySend, keyAmt);
}));

// FM bass: a sine carrier, a modulator with its own decay, and feedback on the modulator.
defs.add(SynthDef(\gb_fm, { |out=16, rev=20, dly=22, key=24, amp=0.6, pan=0, revSend=0, dlySend=0, keyAmt=0,
	freq=55, sus=0.2, ratio=1, index=3, idecay=0.2, feedback=0.2, sub=0.4, drive=0.2, release=0.08|
	var env = EnvGen.ar(Env([0, 1, 1, 0], [0.003, sus, release], [0, 0, -4]), doneAction: 2);
	var ienv = EnvGen.ar(Env.perc(0.001, idecay, 1, -4)) * 0.85 + 0.15;
	var mod = SinOscFB.ar(freq * ratio, feedback * 1.4) * index * ienv;
	var car = SinOsc.ar(freq, mod);
	var sig = car + (SinOsc.ar(freq * 0.5) * sub);
	sig = (sig * (1 + (drive * 5))).tanh;
	sig = LeakDC.ar(sig) * env * 0.6;
	route.(sig, out, rev, dly, key, amp, pan, revSend, dlySend, keyAmt);
}));

// Wave: scans through a row of waveforms (sine, triangle, saw, square, narrow pulse, folded
// sine) like a wavetable. pos picks the place in the row, scan moves it during the note.
defs.add(SynthDef(\gb_wave, { |out=16, rev=20, dly=22, key=24, amp=0.4, pan=0, revSend=0.2, dlySend=0.2, keyAmt=0,
	freq=220, sus=0.2, pos=0.4, scan=0.3, rate=0.5, detune=0.2, cutoff=4000, res=0.2, attack=0.005, release=0.25|
	var env = EnvGen.ar(Env([0, 1, 1, 0], [attack, sus, release], [0, 0, -4]), doneAction: 2);
	var move = EnvGen.ar(Env.perc(0.005, rate.max(0.02) * 2, 1, -3)) + (SinOsc.kr(rate * 4, 0, 0.25));
	var where = ((pos + (scan * move * 0.6)).clip(0, 1) * 5);
	var voice = { |f|
		SelectX.ar(where, [SinOsc.ar(f), LFTri.ar(f), Saw.ar(f), Pulse.ar(f, 0.5), Pulse.ar(f, 0.12), (SinOsc.ar(f) * 3).fold2(1)]);
	};
	var l = voice.(freq * (1 - (detune * 0.008)));
	var r = voice.(freq * (1 + (detune * 0.008)));
	var sig = RLPF.ar([l, r] * 0.4, cutoff.clip(60, 18000), 1 - (res * 0.9)) * env;
	sig = fx.(Balance2.ar(sig[0], sig[1], pan)) * amp;
	Out.ar(out, sig);
	Out.ar(rev, sig * revSend);
	Out.ar(dly, sig * dlySend);
}));

// Vox: a talkbox or vocoder-like voice. Two saws and a low pulse go through three formant
// filters; vowel picks a place in the row A E I O U and talk moves it during each note.
defs.add(SynthDef(\gb_vox, { |out=16, rev=20, dly=22, key=24, amp=0.4, pan=0, revSend=0.2, dlySend=0.2, keyAmt=0,
	freq=220, sus=0.2, vowel=0.2, talk=0.4, rate=0.15, buzz=0.5, detune=0.2, bright=0.5, attack=0.01, release=0.15|
	var env = EnvGen.ar(Env([0, 1, 1, 0], [attack, sus, release], [0, 0, -4]), doneAction: 2);
	var move = EnvGen.kr(Env.perc(0.005, rate.max(0.02) * 2, 1, -3));
	var where = (vowel + (talk * move)).clip(0, 1) * 4;
	var src = (Saw.ar(freq * (1 - (detune * 0.006))) + Saw.ar(freq * (1 + (detune * 0.006))) + (Pulse.ar(freq * 0.5, 0.3) * buzz)) * 0.4;
	var f1 = SelectX.kr(where, [800, 400, 270, 450, 325]).lag(0.02);
	var f2 = SelectX.kr(where, [1150, 1600, 2140, 800, 700]).lag(0.02);
	var f3 = SelectX.kr(where, [2900, 2700, 2950, 2830, 2700]).lag(0.02);
	var sig = BPF.ar(src, f1, 0.14) + (BPF.ar(src, f2, 0.1) * 0.7) + (BPF.ar(src, f3, 0.08) * bright * 0.8);
	sig = (sig * 7) + (HPF.ar(src, 5000) * bright * 0.12);
	sig = sig.tanh * env * 0.7;
	route.(sig, out, rev, dly, key, amp, pan, revSend, dlySend, keyAmt);
}));

// Sampler: plays one of the built-in samples (buffers 200 + smp, loaded at boot from
// web/public/samples). The note sets the speed, C4 = as recorded. start picks where in the
// sample to begin, back plays it backwards, len is the longest it may sound and cut stops
// it at the end of the step, for hard chopped stutters.
defs.add(SynthDef(\gb_smp, { |out=18, rev=20, dly=22, key=24, amp=0.6, pan=0, revSend=0, dlySend=0, keyAmt=0,
	freq=261.6256, sus=0.2, smp=0, start=0, tune=0, len=2, cut=0, back=0|
	var buf = 200 + smp.round;
	var frames = BufFrames.kr(buf).max(1);
	var speed = freq / 261.6256 * tune.midiratio;
	var dir = Select.kr(back > 0.5, [1, -1]);
	var pos = Select.kr(back > 0.5, [start, 1 - start]).clip(0, 0.999) * frames;
	var left = Select.kr(back > 0.5, [frames - pos, pos]) / (BufSampleRate.kr(buf).max(1) * speed.max(0.01));
	var dur = Select.kr(cut > 0.5, [len, len.min(sus)]).min(left).max(0.005);
	var env = EnvGen.ar(Env([0, 1, 1, 0], [0.001, dur, 0.012], [0, 0, -3]), doneAction: 2);
	var sig = PlayBuf.ar(1, buf, BufRateScale.kr(buf) * speed * dir, 1, pos, 0);
	route.(sig * env, out, rev, dly, key, amp, pan, revSend, dlySend, keyAmt);
}));

// ---------------------------------------------------------------- orchestra
// Acoustic instruments for the ORCHESTRA album, synthesized like the rest: they sound like a
// stylized chamber synth, not a sampled orchestra. All pitched; the note sets the pitch.

// Strings: a bowed section. Several sawtooth players drift a little apart (ens), each with a
// vibrato that comes in after the bow has started, through a wooden body. bright is bow
// pressure, trem a fast bowed tremolo.
defs.add(SynthDef(\gb_bow, { |out=16, rev=20, dly=22, key=24, amp=0.4, pan=0, revSend=0.4, dlySend=0, keyAmt=0,
	freq=220, sus=1, attack=0.25, release=0.6, ens=0.5, bright=0.5, vib=0.4, trem=0|
	var env = EnvGen.ar(Env([0, 1, 1, 0], [attack, sus, release], [2, 0, -3]), doneAction: 2);
	var vibOn = EnvGen.kr(Env([0, 0, 1], [attack * 0.6, 0.5], [0, 2]));
	var players = Array.fill(6, { |i|
		var wob = (SinOsc.kr(Rand(4.8, 5.9), Rand(0, 2pi)) * vib * 0.0045 * vibOn) + (LFNoise2.kr(Rand(0.3, 0.8)) * ens * 0.004);
		Saw.ar(freq * (1 + wob + ((i - 2.5) * ens * 0.0018)))
	});
	var sig = [Mix(players[[0, 2, 4]]), Mix(players[[1, 3, 5]])] * 0.6;
	var tr = 1 - (trem * 0.85 * (SinOsc.kr(LFNoise1.kr(1).range(11, 14)) * 0.5 + 0.5));
	var cf = ((900 + (bright * 5000)) * (0.45 + (env * 0.55)) + (freq * 2)).clip(200, 16000);
	sig = LPF.ar(LPF.ar(sig, cf), cf * 1.6);
	sig = MidEQ.ar(MidEQ.ar(MidEQ.ar(sig, 290, 0.8, 5), 1150, 1, -3), 2700, 1.2, bright * 4);
	sig = sig + (BPF.ar(PinkNoise.ar ! 2, (freq * 3).clip(100, 12000), 0.5) * bright * 0.05);
	sig = HPF.ar(sig, 60) * env * tr;
	sig = fx.(Balance2.ar(sig[0], sig[1], pan)) * amp;
	Out.ar(out, sig);
	Out.ar(rev, sig * revSend);
	Out.ar(dly, sig * dlySend);
}));

// Pizzicato: a plucked string (Karplus-Strong) through a small body. A long decay and a bright
// pluck make it a harp.
defs.add(SynthDef(\gb_pizz, { |out=16, rev=20, dly=22, key=24, amp=0.5, pan=0, revSend=0.3, dlySend=0, keyAmt=0,
	freq=220, sus=0.2, decay=0.5, bright=0.4, body=0.5|
	var free = EnvGen.kr(Env([1, 1, 0], [decay * 2 + 0.05, 0.05]), doneAction: 2);
	var burst = LPF.ar(WhiteNoise.ar, 1200 + (bright * 9000)) * EnvGen.ar(Env.perc(0.0005, 0.006));
	var str = Pluck.ar(burst, Impulse.ar(0), 0.05, freq.max(21).reciprocal, decay * 2, 0.05 + ((1 - bright) * 0.55));
	var sig = MidEQ.ar(MidEQ.ar(LPF.ar(str, (freq * 6 + (bright * 5000)).clip(500, 16000)), 240, 0.9, body * 8), 900, 1, body * 3);
	sig = LeakDC.ar(HPF.ar(sig, 40)) * free * 2.5;
	route.(sig, out, rev, dly, key, amp, pan, revSend, dlySend, keyAmt);
}));

// Winds: reed picks the instrument, from flute (a breathy sine) through clarinet (odd
// harmonics) to oboe (a narrow, nasal reed). breath is the air in the tone.
defs.add(SynthDef(\gb_wind, { |out=16, rev=20, dly=22, key=24, amp=0.4, pan=0, revSend=0.35, dlySend=0, keyAmt=0,
	freq=440, sus=0.5, reed=0.4, breath=0.3, vib=0.4, bright=0.5, attack=0.06, release=0.15|
	var env = EnvGen.ar(Env([0, 1, 1, 0], [attack, sus, release], [1, 0, -3]), doneAction: 2);
	var vibOn = EnvGen.kr(Env([0, 0, 1], [0.2, 0.4]));
	var f = freq * (1 + (SinOsc.kr(Rand(4.9, 5.5)) * vib * 0.005 * vibOn) + (LFNoise2.kr(2) * 0.0012));
	var flute = SinOsc.ar(f) + (SinOsc.ar(f * 2) * 0.22) + (SinOsc.ar(f * 3) * 0.06);
	var clar = LPF.ar(Pulse.ar(f, 0.5), (f * (3 + (bright * 6))).clip(100, 16000)) * 1.2;
	var oboe = (BPF.ar(Pulse.ar(f, 0.16), 1350, 0.9) * 2.2) + (LPF.ar(Pulse.ar(f, 0.16), f * 2.5) * 0.4);
	var tone = SelectX.ar(reed.clip(0, 1) * 2, [flute * 0.3, clar * 0.66, oboe * 0.65]);
	var chiff = EnvGen.ar(Env.perc(0.003, 0.07)) * (1 - reed) * 0.6;
	var air = BPF.ar(PinkNoise.ar, (f * 1.5).clip(100, 14000), 0.4) * (breath * 0.5 + chiff);
	var sig = (LPF.ar(tone, (f * (2 + (bright * 10))).clip(200, 18000) * (0.5 + (env * 0.5))) + air) * env;
	route.(HPF.ar(sig, 80) * 0.8, out, rev, dly, key, amp, pan, revSend, dlySend, keyAmt);
}));

// Brass: horn to trumpet section. The tone gets brighter as it gets louder, the pitch
// settles in from just below, and swell makes each note grow over its length.
defs.add(SynthDef(\gb_brass, { |out=16, rev=20, dly=22, key=24, amp=0.4, pan=0, revSend=0.35, dlySend=0, keyAmt=0,
	freq=220, sus=0.5, attack=0.05, release=0.25, bright=0.4, swell=0, vib=0.15|
	var env = EnvGen.ar(Env([0, 1, 0.8, 0.8, 0], [attack, 0.12, sus, release], [2, -2, 0, -3]), doneAction: 2);
	var grow = EnvGen.ar(Env([1 - (swell * 0.85), 1], [attack + sus + 0.12], [2]));
	var level = env * grow;
	var f = freq * EnvGen.kr(Env([0.985, 1], [0.05])) * (1 + (SinOsc.kr(5.3) * vib * 0.004 * EnvGen.kr(Env([0, 0, 1], [0.3, 0.4]))));
	var osc = Mix(Saw.ar(f * [1, 1.0025, 0.9975])) * 0.3;
	var cf = (freq * (1 + (bright * 5)) * (0.4 + (level * 1.6))).clip(150, 14000);
	var sig = LPF.ar(LPF.ar(osc, cf), cf * 1.3);
	sig = MidEQ.ar(sig, 1100, 1, bright * 4) * level;
	route.(HPF.ar(sig, 50) * 3, out, rev, dly, key, amp, pan, revSend, dlySend, keyAmt);
}));

// Piano: two slightly detuned strings per note, eight partials each a little sharp of
// harmonic (stretched, as on a real piano), higher partials dying first, and a hammer thump.
// hard is how hard the keys are struck; the note ends with the damper.
defs.add(SynthDef(\gb_piano, { |out=16, rev=20, dly=22, key=24, amp=0.5, pan=0, revSend=0.25, dlySend=0, keyAmt=0,
	freq=261.6256, sus=0.5, hard=0.5, decay=3, release=0.25, detune=0.3|
	var damp = EnvGen.ar(Env([1, 1, 0], [sus, release], [0, -4]), doneAction: 2);
	var short = (261.6256 / freq).clip(0.25, 3) ** 0.5;
	var sig = Mix.fill(8, { |i|
		var n = i + 1;
		var fn = freq * n * (1 + (0.0004 * n * n)).sqrt;
		var a = (1 / n) ** (1.6 - (hard * 0.9)) * (fn < 16000);
		var d = decay * short / (1 + (i * 0.45));
		SinOsc.ar(fn * [1 - (detune * 0.0006), 1 + (detune * 0.0006)], Rand(0, 2pi)) * a * EnvGen.ar(Env.perc(0.002, d, 1, -4))
	});
	var thump = LPF.ar(WhiteNoise.ar, (freq * 6).clip(200, 8000)) * EnvGen.ar(Env.perc(0.001, 0.02)) * (0.2 + (hard * 0.5));
	sig = (sig * 0.5) + thump;
	sig = fx.(Balance2.ar(sig[0], sig[1], pan) * damp) * amp;
	Out.ar(out, sig);
	Out.ar(rev, sig * revSend);
	Out.ar(dly, sig * dlySend);
}));

// Mallets: material runs from marimba (wooden bar, short) through vibraphone to glockenspiel
// (steel bar, long and glassy). trem is the vibraphone's motor.
defs.add(SynthDef(\gb_mallet, { |out=16, rev=20, dly=22, key=24, amp=0.5, pan=0, revSend=0.35, dlySend=0, keyAmt=0,
	freq=523.25, sus=0.2, material=0.5, hard=0.5, decay=1.2, trem=0|
	var m = material.clip(0, 1);
	var ratios = ([1, 3.99, 9.9, 15.4] * (1 - m)) + ([1, 2.76, 5.4, 8.93] * m);
	var amps = ([1, 0.35, 0.12, 0.04] * (1 - m)) + ([1, 0.6, 0.35, 0.2] * m) * [1, 0.6 + (hard * 0.8), 0.3 + (hard * 1.4), hard * 1.5];
	var times = decay * (0.35 + (m * 0.9)) * [1, 0.35, 0.18, 0.1];
	var hit = LPF.ar(Impulse.ar(0) + (WhiteNoise.ar * EnvGen.ar(Env.perc(0, 0.002)) * 0.3), (1500 + (hard * 9000)).clip(500, 16000));
	var free = EnvGen.kr(Env([1, 1, 0], [decay * 1.3 + 0.05, 0.05]), doneAction: 2);
	var sig = Mix(Ringz.ar(hit, (freq * ratios).clip(20, 18000), times, amps * (freq * ratios < 18000)));
	sig = sig * (1 - (trem * 0.6 * (SinOsc.kr(5.5) * 0.5 + 0.5))) * free * (0.6 - (m * 0.3));
	route.(sig, out, rev, dly, key, amp, pan, revSend, dlySend, keyAmt);
}));

// Timpani: a tuned kettle drum. The note sets the head's pitch; its overtones sit at the
// ratios of a real kettle, and hard decides between a soft felt and a hard stick.
defs.add(SynthDef(\gb_timp, { |out=16, rev=20, dly=22, key=24, amp=0.6, pan=0, revSend=0.35, dlySend=0, keyAmt=0,
	freq=98, sus=0.2, decay=1.8, hard=0.4, tone=0.5|
	var ratios = [1, 1.504, 1.742, 2.0, 2.245, 2.494];
	var amps = [1, 0.6, 0.4, 0.3, 0.2, 0.15] * [1, 1, 0.5 + tone, 0.4 + tone, 0.3 + tone, 0.2 + tone];
	var times = decay * [1, 0.6, 0.45, 0.35, 0.28, 0.22];
	var hit = LPF.ar(Impulse.ar(0) + (WhiteNoise.ar * EnvGen.ar(Env.perc(0.0005, 0.004)) * 0.4), (300 + (hard * 3500)));
	var free = EnvGen.kr(Env([1, 1, 0], [decay * 1.3 + 0.05, 0.05]), doneAction: 2);
	var sig = Mix(Ringz.ar(hit, freq * ratios, times, amps));
	var thud = SinOsc.ar(freq * 0.5) * EnvGen.ar(Env.perc(0.002, 0.12)) * 0.25;
	var slap = HPF.ar(WhiteNoise.ar, 1500) * EnvGen.ar(Env.perc(0.0005, 0.015)) * hard * 0.15;
	sig = ((sig * 0.3) + ((thud + slap) * 0.15)) * free;
	route.(LeakDC.ar(sig), out, rev, dly, key, amp, pan, revSend, dlySend, keyAmt);
}));

// ---------------------------------------------------------------- master

// Sidechain-ducks the music bus with the key bus, adds reverb and tempo delay,
// glues everything with a soft limiter. One instance, at the tail of the tree.
defs.add(SynthDef(\gb_master, { |musicBus=16, drumBus=18, rev=20, dly=22, key=24,
	volume=0.8, duck=0.6, duckRelease=0.18, revSize=0.7, revDamp=0.5, revMix=1,
	dlyTime=0.375, dlyFb=0.45, dlyMix=1, lpf=20000, hpf=20,
	hotFilter=0, hotEcho=0, hotWash=0, hotRise=0|
	// The four hot knobs. Lagged here so a turn is smooth however coarse the messages are.
	var hf = hotFilter.lag(0.08), he = hotEcho.lag(0.08), hw = hotWash.lag(0.1), hr = hotRise.lag(0.08);
	var lpAmt = ((hf.neg - 0.04) / 0.96).clip(0, 1), hpAmt = ((hf - 0.04) / 0.96).clip(0, 1);
	var keySig = In.ar(key, 1);
	var keyEnv = Amplitude.ar(keySig, 0.002, duckRelease).clip(0, 1);
	var gain = (1 - (keyEnv * duck * 1.5)).clip(1 - duck, 1);
	var music = In.ar(musicBus, 2) * gain;
	var drums = In.ar(drumBus, 2);
	var revIn = In.ar(rev, 2);
	var dlyIn = In.ar(dly, 2);
	var fb = LocalIn.ar(2);
	var dry, delayed, wet, sig, room;
	// RISE: the bass thins out while a band of noise climbs
	dry = HPF.ar(music + drums, hr.linexp(0, 1, 20, 500));
	dry = dry + (BPF.ar({ WhiteNoise.ar } ! 2, hr.linexp(0, 1, 400, 9000), 0.35) * hr.squared * 0.6);
	// ECHO: throws the whole mix into the tempo delay and lengthens its tail
	delayed = DelayC.ar(dlyIn + (dry * he * 0.8) + (fb.reverse * (dlyFb + (he * (0.85 - dlyFb).max(0)))), 2, dlyTime.clip(0.01, 2));
	delayed = LPF.ar(HPF.ar(delayed, 200), 6000);
	LocalOut.ar(delayed);
	// WASH: the mix dissolves into a bigger room
	room = revSize + (hw * (0.93 - revSize).max(0));
	wet = FreeVerb2.ar(revIn[0] + (dry[0] * hw), revIn[1] + (dry[1] * hw), 1, room, revDamp) * revMix;
	sig = (dry * (1 - (hw * 0.45))) + wet + (delayed * dlyMix);
	// FILTER: low pass to the left, high pass to the right, nothing in the middle
	sig = XFade2.ar(sig, RLPF.ar(sig, lpAmt.linexp(0, 1, 18000, 150), lpAmt.linlin(0, 0.3, 1, 0.4)), (lpAmt * 16).clip(0, 1) * 2 - 1);
	sig = XFade2.ar(sig, RHPF.ar(sig, hpAmt.linexp(0, 1, 30, 7000), hpAmt.linlin(0, 0.3, 1, 0.4)), (hpAmt * 16).clip(0, 1) * 2 - 1);
	sig = HPF.ar(LPF.ar(sig, lpf.clip(200, 20000)), hpf.clip(20, 2000));
	sig = Limiter.ar(sig * volume, 0.95, 0.005);
	Out.ar(0, sig);
}));

// One per LFO slot (two per track). Writes the moved value of one control to a
// control bus; notes read that bus for the control (the "c<bus>" form in
// /s_new), so a note keeps moving while it sounds. Works in the control's own
// range: base and depth are in 0..1, lo/hi/curve map that to real units.
defs.add(SynthDef(\gb_lfo, { |bus=0, base=0.5, depth=0, lo=0, hi=1, curve=0, freq=1, wave=0, t_reset=0|
	var ph = Phasor.kr(t_reset, freq / ControlRate.ir, 0, 1, 0);
	var wrap = (ph < Delay1.kr(ph)) + t_reset;
	var shapes = [
		(ph * 2pi).sin,
		(1 - ((ph * 2) - 1).abs) * 2 - 1,
		ph * 2 - 1,
		(ph < 0.5) * 2 - 1,
		Latch.kr(WhiteNoise.kr, wrap + Impulse.kr(0))
	];
	var u = (base + (Select.kr(wave, shapes) * depth * 0.5)).clip(0, 1);
	var lin = lo + ((hi - lo) * u);
	var exp = lo.max(0.0001) * ((hi / lo.max(0.0001)).max(0.0001) ** u);
	Out.kr(bus, Lag.kr(Select.kr(curve, [lin, exp]), 0.01));
}));

dir.mkdir;
defs.do { |d| d.writeDefFile(dir); ("wrote " ++ d.name).postln };
"DONE".postln;
)
