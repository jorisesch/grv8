// GRV8 groovebox: SynthDef sources.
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

// UMBRA FX. Saturate before the moving all-pass stages. Mix a short
// modulated delay in parallel and keep the dry attack on both channels.
var umbraFX = { |sig, motion, drive|
	var lfo = SinOsc.kr([0.23, 0.31], [0, 1.57]);
	var wet;
	sig = (sig * (1 + (drive * 3))).tanh / (1 + (drive * 1.4));
	wet = sig;
	4.do({ |i|
		var a = 0.68 + (lfo * 0.19) + (i * 0.032);
		wet = FOS.ar(wet, a.neg, 1, a);
	});
	wet = wet + DelayL.ar(sig, 0.023, 0.015 + (lfo * 0.003));
	sig + ((wet - sig) * motion * 0.32);
};

// PENUMBRA. Each oscillator callback builds a separate graph at compile time.
// Each side has its own filter envelope. Motion blends in two offset delay taps.
var penumbra = { |name, source, level, parallel=false, sweepDepth=4, chorusMix=0.29|
	defs.add(SynthDef(name, { |out=16, rev=20, dly=22, key=24, amp=0.4, pan=0, revSend=0.2, dlySend=0.2, keyAmt=0,
		freq=220, sus=0.2, shape=0.5, spread=0.4, cutoff=1000, res=0.3, drive=0.35, motion=0.45, attack=0.005, release=0.3|
		var env = EnvGen.ar(Env([0,1,1,0], [attack,sus,release], [1,0,-4]), doneAction: 2);
		var sweep = [0.95,1.05].collect({ |k| EnvGen.kr(Env.perc(attack*k, (0.12 + (release*0.48))*k)) });
		var drift = SinOsc.kr([0.13,0.19], Rand(0,6.28));
		var cf = (cutoff * (1 + (sweep * sweepDepth)) * (1 + (drift * motion * 0.22)) + (freq * 0.7)).clip(60,16500);
		var dry = source.(freq, shape, spread, sweep, drift);
		var sig = RLPF.ar(dry, cf, 1 - (res * 0.81));
		var chorus;
		sig = (sig * (1 + (drive * 4))).tanh / (1 + (drive * 1.25));
		sig = if(parallel, {
			(sig * 0.76) + (BPF.ar(dry, (cf * 1.6).clip(100,15000), 0.44) * 0.82)
		}, {
			LPF.ar(sig, (cf * 1.45).clip(120,18000))
		});
		chorus = DelayL.ar(sig.reverse, 0.024, 0.014 + (drift * 0.004))
			+ DelayL.ar(sig, 0.024, 0.009 + (SinOsc.kr([0.41,0.33], [0,1.7]) * 0.002));
		sig = sig + ((chorus - sig) * motion * chorusMix);
		sig = fx.(Balance2.ar(sig[0],sig[1],pan)) * amp * env * level;
		Out.ar(out,sig);
		Out.ar(rev,sig*revSend);
		Out.ar(dly,sig*dlySend);
	}));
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
	// The filters sit well below TONE so the hat keeps body in the 4-8 kHz range, where
	// laptop speakers and most ears still hear it (they used to cut at TONE itself).
	sig = RHPF.ar(sig, tone * 0.55, 0.7) * env;
	sig = HPF.ar(sig, tone * 0.4) * 1.5;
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
// kit. The drums above are GRV8's own sketches, used by the other kits and the songs.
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
	// Kept wide and not too high, so the hats cut through on small speakers and older ears.
	var band = BPF.ar(metal, 5500 + (tone * 4000), 1.1);
	var sig = HPF.ar(band * env, 3500 + (tone * 2500)) * 16;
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

// Umbra: anchored saw, two opposing detuned pairs and a centred octave sub.
// The first filter shapes the attack into the saturator. The second rolls
// off its harmonics, drifting independently on each side of the stereo field.
defs.add(SynthDef(\gb_umbra, { |out=16, rev=20, dly=22, key=24, amp=0.4, pan=0, revSend=0.2, dlySend=0.2, keyAmt=0,
	freq=220, sus=0.2, detune=0.46, cutoff=1600, res=0.3, envAmt=0.45, drive=0.35, sub=0, attack=0.005, release=0.27|
	var env = EnvGen.ar(Env([0, 1, 1, 0], [attack, sus, release], [1, 0, -4]), doneAction: 2);
	var sweep = EnvGen.kr(Env.perc(attack, 0.16 + (release * 0.45), 1, -4));
	var drift = SinOsc.kr([0.19, 0.23], Rand(0, 6.28));
	var spread = detune * (1 + (drift * 0.09)) * [-0.015, 0.015];
	var centre = Saw.ar(freq) * 0.34;
	var sides = Saw.ar(freq * (1 + spread)) + Saw.ar(freq * (1 - (spread * 0.37)));
	var cf = cutoff * (1 + (sweep * envAmt * 8)) + (freq * 0.55);
	var sig = RLPF.ar(centre + (sides * 0.23), cf.clip(60, 16000), 1 - (res * 0.85));
	sig = (sig * (1 + (drive * 4))).tanh / (1 + (drive * 1.6));
	sig = LPF.ar(sig, (cf * (1.65 + (drift * detune * 0.6))).clip(90, 17000));
	sig = sig + (SinOsc.ar(freq * 0.5) * sub * 0.48);
	sig = fx.(Balance2.ar(sig[0], sig[1], pan)) * env * amp;
	Out.ar(out, sig);
	Out.ar(rev, sig * revSend);
	Out.ar(dly, sig * dlySend);
}));

// Nine saws. Fade in four pairs successively while keeping the centre stable.
defs.add(SynthDef(\gb_umbrahs, { |out=16, rev=20, dly=22, key=24, amp=0.4, pan=0, revSend=0.2, dlySend=0.2, keyAmt=0,
	freq=220, sus=0.2, density=1, detune=0.58, cutoff=1480, res=0.24, drive=0.32, motion=0.55, attack=0.006, release=0.34|
	var env = EnvGen.ar(Env([0, 1, 1, 0], [attack, sus, release], [1, 0, -4]), doneAction: 2);
	var sweep = EnvGen.kr(Env.perc(attack, 0.15 + (release * 0.38)));
	var cf = (cutoff * (1 + (sweep * 3)) + (freq * 0.6)).clip(60, 16000);
	var count = density * 4;
	var sides = Mix.fill(4, { |i|
		var offset = [-1, 1] * [0.0023, -0.0061, 0.011, -0.018][i] * detune;
		Saw.ar(freq * (1 + offset)) * (count - i).clip(0, 1);
	});
	var sig = (Saw.ar(freq) + sides) * (0.54 / (count + 1).sqrt);
	sig = RLPF.ar(sig, cf, 1 - (res * 0.84));
	sig = umbraFX.(sig, motion, drive);
	sig = LPF.ar(sig, (cf * 1.8).clip(90, 17500));
	sig = fx.(Balance2.ar(sig[0], sig[1], pan)) * env * amp;
	Out.ar(out, sig);
	Out.ar(rev, sig * revSend);
	Out.ar(dly, sig * dlySend);
}));

// Pulse width modulation, a detuned saw and a centred octave below.
defs.add(SynthDef(\gb_umbrava, { |out=16, rev=20, dly=22, key=24, amp=0.4, pan=0, revSend=0.2, dlySend=0.2, keyAmt=0,
	freq=220, sus=0.2, width=0.51, sub=0.55, cutoff=262, res=0.47, drive=0.71, motion=0.09, attack=0.002, release=0.09|
	var env = EnvGen.ar(Env([0, 1, 1, 0], [attack, sus, release], [1, 0, -4]), doneAction: 2);
	var sweep = EnvGen.kr(Env.perc(attack, 0.15 + (release * 0.38)));
	var cf = (cutoff * (1 + (sweep * 3)) + (freq * 0.6)).clip(60, 16000);
	var pwm = SinOsc.kr(0.63, [0, 0.45]) * width * 0.39 + 0.5;
	var sig = Pulse.ar(freq, pwm) * 0.24 + (Saw.ar(freq * [0.998, 1.002]) * 0.29);
	sig = LeakDC.ar(sig) + (SinOsc.ar(freq * 0.5) * sub * 0.43);
	sig = RLPF.ar(sig, cf, 1 - (res * 0.84));
	sig = umbraFX.(sig, motion, drive);
	sig = LPF.ar(sig, (cf * 1.8).clip(90, 17500));
	sig = fx.(Balance2.ar(sig[0], sig[1], pan)) * env * amp;
	Out.ar(out, sig);
	Out.ar(rev, sig * revSend);
	Out.ar(dly, sig * dlySend);
}));

// Four periodic frames sharing phase-locked sine table lookups. Interpolate adjacent frames.
defs.add(SynthDef(\gb_umbrawt, { |out=16, rev=20, dly=22, key=24, amp=0.4, pan=0, revSend=0.2, dlySend=0.2, keyAmt=0,
	freq=220, sus=0.2, pos=0.55, scan=0.81, cutoff=1900, res=0.22, drive=0.24, motion=0.79, attack=0.38, release=2.1|
	var env = EnvGen.ar(Env([0, 1, 1, 0], [attack, sus, release], [1, 0, -4]), doneAction: 2);
	var sweep = EnvGen.kr(Env.perc(attack, 0.15 + (release * 0.38)));
	var cf = (cutoff * (1 + (sweep * 3)) + (freq * 0.6)).clip(60, 16000);
	var h = SinOsc.ar(freq * [1, 2, 3, 4, 5, 7]);
	var frames = [
		h[0],
		(h[0] + (h[1] * 0.52) + (h[2] * 0.26)) * 0.82,
		(h[0] + (h[2] * 0.6) + (h[4] * 0.37)) * 0.76,
		(h[0] + (h[1] * 0.13) + (h[3] * 0.4) + (h[5] * 0.55)) * 0.72
	];
	var index = (pos + (SinOsc.kr([0.17, 0.21], [0, 0.9]) * scan * 0.5)).clip(0, 1);
	var sig = index.collect({ |i| SelectX.ar(i * 3, frames) }) * 0.48;
	sig = RLPF.ar(sig, cf, 1 - (res * 0.84));
	sig = umbraFX.(sig, motion, drive);
	sig = LPF.ar(sig, (cf * 1.8).clip(90, 17500));
	sig = fx.(Balance2.ar(sig[0], sig[1], pan)) * env * amp * (-10.3).dbamp;
	Out.ar(out, sig);
	Out.ar(rev, sig * revSend);
	Out.ar(dly, sig * dlySend);
}));

// Overlapping Hann-windowed FM grains. Keep four grains active as duration changes.
defs.add(SynthDef(\gb_umbragr, { |out=16, rev=20, dly=22, key=24, amp=0.4, pan=0, revSend=0.2, dlySend=0.2, keyAmt=0,
	freq=220, sus=0.2, size=0.68, scatter=0.44, cutoff=2300, res=0.24, drive=0.32, motion=0.68, attack=0.31, release=1.87|
	var env = EnvGen.ar(Env([0, 1, 1, 0], [attack, sus, release], [1, 0, -4]), doneAction: 2);
	var sweep = EnvGen.kr(Env.perc(attack, 0.15 + (release * 0.38)));
	var cf = (cutoff * (1 + (sweep * 3)) + (freq * 0.6)).clip(60, 16000);
	var dur = 0.035 + (size * 0.18);
	var trig = Impulse.ar(4 / dur);
	var ratio = TRand.ar(-1, 1, trig) * scatter * 0.029 + 1;
	var place = TRand.ar(-0.78, 0.78, trig) * scatter;
	var sig = GrainFM.ar(2, trig, dur, freq * ratio, freq * 2, scatter * 1.6, place, -1, 16) * 0.36;
	sig = RLPF.ar(sig, cf, 1 - (res * 0.84));
	sig = umbraFX.(sig, motion, drive);
	sig = LPF.ar(sig, (cf * 1.8).clip(90, 17500));
	sig = fx.(Balance2.ar(sig[0], sig[1], pan)) * env * amp;
	Out.ar(out, sig);
	Out.ar(rev, sig * revSend);
	Out.ar(dly, sig * dlySend);
}));

// Each side has four detuned saws. Offset each by a fraction of its own
// period for independent starts without changing pitch. Keep a mono core.
penumbra.(\gb_u2hs, { |f,x,w,e,d|
	var count = x * 4;
	var pairs = Mix.fill(4, { |i|
		var det = [[0.002,-0.0024],[-0.0057,0.0051],[0.0107,-0.0119],[-0.018,0.017]][i];
		var wander = SinOsc.kr([0.21,0.27] + (i * 0.074), { Rand(0, 2pi) } ! 2);
		var hz = f * (1 + ((det + (wander * 0.0012)) * w));
		var phase = { Rand(0.02, 0.98) } ! 2;
		DelayC.ar(Saw.ar(hz), 0.009, (phase / hz).clip(0.0001,0.0089)) * (count - i).clip(0,1);
	});
	var core = Saw.ar(f) * (1 - (x * 0.42));
	var lower = Saw.ar(f * ([0.499,0.501] + (d * w * 0.0005))) * x * 0.34;
	var upper = Saw.ar(f * [1.992,2.007]) * x * (0.18 + (e * 0.32));
	(core + pairs + lower + upper) * (0.55 / (1 + count).sqrt)
}, 1.27, true, 6, 0.15);

// Bass. Keep the fundamental in the centre and put width in the harmonics.
penumbra.(\gb_u2va, { |f,x,w,e,d|
	var pwm = 0.43 + (SinOsc.kr(0.43) * x * 0.31);
	var body = (Saw.ar(f) * 0.43) + (SinOsc.ar(f) * 0.27);
	var edge = Pulse.ar(f * (2 + ([-0.009,0.009] * w)), pwm);
	LeakDC.ar(body + (edge * (0.08 + (x * 0.14)))) + (SinOsc.ar(f*0.5)*0.11)
}, 1.23);

// Move through harmonic groups with a slowly shifting formant.
penumbra.(\gb_u2wt, { |f,x,w,e,d|
	var index = (x + (d*w*0.39) + (e*0.18)).clip(0,1);
	var h = SinOsc.ar(f * [1,2,3,4,5,7,9,11]);
	var frames = [h[0], h[0] + (h[1]*0.58), h[0] + (h[2]*0.65) + (h[4]*0.31),
		h[0] + (h[3]*0.58) + (h[5]*0.37), h[0] + (h[6]*0.45) + (h[7]*0.33)];
	index.collect({ |i| SelectX.ar(i*4,frames) }) * 0.32
}, 0.42, true);

// A quiet tone anchors a cloud of drifting grains with occasional octaves.
penumbra.(\gb_u2gr, { |f,x,w,e,d|
	var dur = 0.065 + (x*0.21);
	var trig = Impulse.ar(5/dur);
	var pitch = f * (1 + (TRand.ar(-0.023,0.023,trig)*w)) * (1 + (TRand.ar(0,1,trig) < (w*0.31)));
	var cloud = GrainFM.ar(2,trig,dur,pitch,f*2,(SinOsc.kr(0.23)*0.48 + 0.87)*w,TRand.ar(-0.92,0.92,trig),-1,16);
	(cloud*0.22) + (SinOsc.ar(f)*0.115)
}, 0.76, true);

// Hard sync sweep layered with pulse width modulation.
penumbra.(\gb_u2pls, { |f,x,w,e,d|
	var sync = SyncSaw.ar(f, f * (1.01 + (x*2) + (e*w*3)));
	var pulse = Pulse.ar(f, 0.48 + (d*w*0.32));
	LeakDC.ar((sync*0.27) + (pulse*0.24))
}, 0.90);

// Supersaw, for big trance chords and leads: two stacks of nine detuned saws, eighteen in all.
// The size comes from the panning: of each stack, four saws are only on the left, four only on
// the right and one is in the middle. The saws are read from tables (buffers 180-195, filled by
// setupGraph in web/src/engine/engine.js), which is cheap and lets every one start at its own
// point in the wave, so chords don't click or sweep at the front.
// layer places the second stack: an octave up (above 0), an octave down (below 0), or in unison (0).
defs.add(SynthDef(\gb_ssaw, { |out=16, rev=20, dly=22, key=24, amp=0.4, pan=0, revSend=0.3, dlySend=0.25, keyAmt=0,
	freq=220, sus=0.2, detune=0.6, layer=0.42, cutoff=7500, res=0.1, envAmt=0.08, fdecay=0.9, attack=0.004, release=0.35|
	var env = EnvGen.ar(Env([0, 1, 1, 0], [attack, sus, release], [0, 0, -4]), doneAction: 2);
	var fenv = EnvGen.kr(Env([0, 1, 0.12], [0.001, fdecay], -4));
	var hit = 1 + (EnvGen.ar(Env.perc(0.0005, 0.035, 1, -5)) * 0.5);
	var width = (detune.squared * 0.75) + (detune * 0.05); // semitones to the outermost saw
	var offsets = [-1, -0.78, -0.53, -0.26, 0, 0.25, 0.51, 0.8, 1];
	var stack = { |f|
		// Two tables per octave, each with as many harmonics as fit below 20 kHz at its highest note
		var table = 180 + ((f / 55).max(0.01).log2 * 2).ceil.clip(0, 15);
		var saws = offsets.collect({ |x| Osc.ar(table, f * (x * width).midiratio, Rand(0, 2pi)) });
		[saws[0] + saws[2] + saws[5] + saws[7], saws[1] + saws[3] + saws[6] + saws[8]] + (saws[4] * 0.7)
	};
	var unison = layer.abs < 0.05;
	var ratio = Select.kr(unison, [Select.kr(layer > 0, [0.5, 2]), 0.09.midiratio]);
	var sig = stack.(freq) + (stack.(freq * ratio) * Select.kr(unison, [layer.abs, 0.85]));
	var cf = (cutoff * (2 ** (envAmt * fenv * 8)) * ((freq / 261.6) ** 0.3)).clip(40, 18000);
	var rq = 1 - (res * 0.93);
	// Two filters in a row for a steep slope, then a high pass that follows the note and leaves
	// room for the bass
	sig = RLPF.ar(RLPF.ar(sig * 0.25, cf, rq), (cf * 1.15).clip(40, 19000), 0.75);
	sig = HPF.ar(sig, (130 * ((freq / 261.6) ** 0.6)).clip(20, 2000));
	sig = BHiShelf.ar((sig * 0.8).tanh, 5200, 1, 2) * env * hit;
	sig = fx.(Balance2.ar(sig[0], sig[1], pan)) * amp;
	Out.ar(out, sig);
	Out.ar(rev, sig * revSend);
	Out.ar(dly, sig * dlySend);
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
// Acoustic instruments for the CLASSICAL and REMAKES sets, synthesized like the rest. All
// pitched; the note sets the pitch.

// Strings: a bowed section. Six sawtooth players drift apart (ens), each starting a touch late
// or early and with a vibrato that comes in after the bow has started, through the fixed
// resonances of a wooden body. bright is bow pressure, trem a fast bowed tremolo.
defs.add(SynthDef(\gb_bow, { |out=16, rev=20, dly=22, key=24, amp=0.4, pan=0, revSend=0.4, dlySend=0, keyAmt=0,
	freq=220, sus=1, attack=0.25, release=0.6, ens=0.5, bright=0.5, vib=0.4, trem=0|
	var env = EnvGen.ar(Env([0, 1, 0.86, 0], [attack, sus, release], [2, -1, -3]), doneAction: 2);
	var vibOn = EnvGen.kr(Env([0, 0, 1], [attack * 0.6 + 0.12, 0.45], [0, 2]));
	var players = Array.fill(6, { |i|
		var wob = (SinOsc.kr(Rand(4.9, 6.1), Rand(0, 2pi)) * vib * 0.0048 * vibOn) + (LFNoise2.kr(Rand(0.4, 1.1)) * ens * 0.0035);
		var scoop = EnvGen.kr(Env([Rand(-0.012, -0.002), 0], [Rand(0.03, 0.09)]));
		Saw.ar(freq * (1 + wob + scoop + ((i - 2.5) * ens * 0.0021))) * Rand(0.8, 1)
	});
	var bite = EnvGen.ar(Env.perc(0.004, 0.09)) * (0.12 / attack.max(0.02)).clip(0, 1);
	var bow = PinkNoise.ar(1 ! 2) * (0.02 + (bright * 0.05) + (bite * 0.25));
	var sig = ([Mix(players[[0, 2, 4]]) + (players[3] * 0.4), Mix(players[[1, 3, 5]]) + (players[2] * 0.4)] * 0.42) + bow;
	var tr = 1 - (trem * 0.85 * (SinOsc.kr(LFNoise1.kr(1).range(11, 14)) * 0.5 + 0.5));
	var cf = ((1500 + (bright * 7500)) * (0.4 + (env * 0.6) + (bite * 0.5)) + (freq * 2)).clip(200, 17000);
	sig = LPF.ar(LPF.ar(sig, cf), cf * 1.7);
	sig = BPeakEQ.ar(sig, 280, 0.7, 4);
	sig = BPeakEQ.ar(sig, 480, 0.6, 3);
	sig = BPeakEQ.ar(sig, 1500, 1, -5);
	sig = BPeakEQ.ar(sig, 2900, 0.9, 1 + (bright * 5));
	sig = HPF.ar(sig, (freq * 0.7).clip(30, 400)) * env * tr;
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
	var burst = LPF.ar(WhiteNoise.ar, 1200 + (bright * 9000)) * EnvGen.ar(Env([1, 1, 0], [freq.max(21).reciprocal, 0.0002]));
	var coef = 0.05 + ((1 - bright) * 0.55);
	// the damping in the loop delays by a few samples: a shorter string keeps high notes in tune
	var str = Pluck.ar(burst, Impulse.ar(0), 0.05, freq.max(21).reciprocal - (coef / (1 - coef) * SampleDur.ir), decay * 2, coef);
	var sig = MidEQ.ar(MidEQ.ar(LPF.ar(str, (freq * 6 + (bright * 5000)).clip(500, 16000)), 240, 0.9, body * 8), 900, 1, body * 3);
	sig = LeakDC.ar(HPF.ar(sig, 40)) * free * 2.2;
	route.(sig, out, rev, dly, key, amp, pan, revSend, dlySend, keyAmt);
}));

// Harpsichord: a quill plucks two strings, one an octave higher (four). The tone is bright from
// the start, hardly gets quieter while the key is down, and stops with a small clack when the
// jack falls back.
defs.add(SynthDef(\gb_harpsi, { |out=16, rev=20, dly=22, key=24, amp=0.5, pan=0, revSend=0.25, dlySend=0, keyAmt=0,
	freq=261.6256, sus=0.3, bright=0.6, four=0.5, decay=2.5, release=0.09|
	var damp = EnvGen.ar(Env([1, 1, 0], [sus, release], [0, -3]), doneAction: 2);
	var len = decay * ((261.6256 / freq).clip(0.2, 4) ** 0.4);
	var coef = 0.02 + ((1 - bright) * 0.4);
	var shared = WhiteNoise.ar;
	var string = { |f, level|
		var burst = LPF.ar((shared * 0.8) + (WhiteNoise.ar * 0.45), 2200 + (bright * 11000)) * EnvGen.ar(Env([1, 1, 0], [f.max(21).reciprocal, 0.0002]));
		Pluck.ar(burst, Impulse.ar(0), 0.05, f.max(21).reciprocal - (coef / (1 - coef) * SampleDur.ir), len, coef) * level
	};
	var sig = [string.(freq, 1) + string.(freq * 2.002, four * 0.6), string.(freq * 1.0012, 1) + string.(freq * 2, four * 0.6)];
	var clack = EnvGen.ar(Env([0, 0, 1, 0], [sus, 0.001, 0.02])) * BPF.ar(WhiteNoise.ar, 2600, 0.5) * 0.12;
	sig = BPeakEQ.ar(BLowShelf.ar(LeakDC.ar(HPF.ar(sig, (freq * 0.5).clip(40, 400))), 420, 1, 5), 2600, 1, bright * 3);
	sig = (sig * damp * 1.6) + clack;
	sig = fx.(Balance2.ar(sig[0], sig[1], pan)) * amp;
	Out.ar(out, sig);
	Out.ar(rev, sig * revSend);
	Out.ar(dly, sig * dlySend);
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

// Piano: twelve partials a little sharp of harmonic (stretched, as on a real piano), each on two
// strings that beat slowly against each other and that ring in two stages: a quick drop, then a
// long quiet tail. The hammer strikes at an eighth of the string, so every eighth partial is
// missing. hard is how hard the keys are struck; the note ends with the damper.
defs.add(SynthDef(\gb_piano, { |out=16, rev=20, dly=22, key=24, amp=0.5, pan=0, revSend=0.25, dlySend=0, keyAmt=0,
	freq=261.6256, sus=0.5, hard=0.5, decay=3, release=0.25, detune=0.3|
	var damp = EnvGen.ar(Env([1, 1, 0], [sus, release], [0, -4]), doneAction: 2);
	var short = (261.6256 / freq).clip(0.15, 4) ** 0.6;
	var bend = 0.00035 * ((freq / 261.6256).clip(0.5, 6) ** 0.9);
	var place = (freq / 261.6256).clip(0.12, 8).log2 * 0.1; // low notes left, high notes right
	var sig = Mix.fill(12, { |i|
		var n = i + 1;
		var fn = freq * n * (1 + (bend * n * n)).sqrt;
		var a = (n ** (hard.neg * 0.1 - 0.35)) * (pi * n / 8).sin.abs.max(0.05) * exp((n - 1).neg * (0.42 - (hard * 0.27)) * ((freq / 261.6256).clip(0.3, 4) ** 0.35)) * (fn < 15000);
		var d = decay * short / (1 + (i * 0.32));
		var ring = EnvGen.ar(Env([0, 1, 0.32, 0], [0.0015, d * 0.22, d], [0, -3, -4]));
		SinOsc.ar(fn * [1 - (detune * 0.0005), 1 + (detune * Rand(0.0003, 0.0007))], Rand(0, 0.6)) * a * ring
	});
	var knock = BPF.ar(WhiteNoise.ar, (freq * 2.5).clip(180, 3500), 0.9) * EnvGen.ar(Env.perc(0.0008, 0.03)) * (0.25 + (hard * 0.6));
	var wood = SinOsc.ar(95) * EnvGen.ar(Env.perc(0.001, 0.06)) * 0.12 * hard;
	sig = (sig * 0.85) + knock + wood;
	sig = fx.(Balance2.ar(sig[0] * (1 - place), sig[1] * (1 + place), pan) * damp) * amp;
	Out.ar(out, sig);
	Out.ar(rev, sig * revSend);
	Out.ar(dly, sig * dlySend);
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
	hotFilter=0, hotEcho=0, hotWash=0, hotRise=0, stutter=0, sliceTime=0.125|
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
	// Capture stereo audio before the limiter. Freeze the write head while
	// held, reading only the slice behind it so the reserved frame is never heard.
	var history = 199;
	var head = Phasor.ar(0, 1 - stutter, 0, 32768);
	var frames = (sliceTime * SampleRate.ir).round(1).clip(512, 32767);
	var phase = Phasor.ar(K2A.ar(stutter), 1, 0, frames, 0);
	var edge = phase.min(frames - phase) / (SampleRate.ir * 0.002);
	var loop, blend = stutter.lag(0.008);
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
	BufWr.ar(sig, history, head);
	loop = BufRd.ar(2, history, (head + phase - frames).wrap(0, 32768), 1, 1);
	sig = sig + (((loop * edge.clip(0, 1)) - sig) * blend);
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
