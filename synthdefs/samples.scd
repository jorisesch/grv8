// Renders GRV-8's built-in sample set into web/public/samples/*.wav (48 kHz mono).
// Every sample is synthesized here: shouts are formant synthesis, hits are modal
// metal, noise and filters. Nothing is taken from a record, film or broadcast.
// Usage: synthdefs/build-samples.sh  (calls sclang samples.scd <outdir>, then trims).
// The order of ~samples is the order of the SMPL knob: add new ones at the end.

var outDir = thisProcess.argv[0] ?? "../web/public/samples/";
var sr = 48000;

// A formant voice: f0 contour, vowel formants moving from a to b, a breathy start.
var voice = { |dur, f0a, f0b, va, vb, breath = 0.4, grit = 0.3|
	var f0 = EnvGen.ar(Env([f0a, f0b], [dur], -2));
	var src = Saw.ar(f0 * [1, 1.007, 0.994]).sum * 0.4 + (PinkNoise.ar * 0.08);
	var glide = EnvGen.ar(Env([0, 0, 1], [dur * 0.25, dur * 0.5], -2));
	var forms = va.collect { |fa, i|
		var ff = fa + ((vb[i] - fa) * glide);
		BPF.ar(src, ff, 0.09 + (i * 0.02)) * [1, 0.6, 0.35][i] * 4
	}.sum;
	var h = BPF.ar(WhiteNoise.ar, 2400, 0.8) * EnvGen.ar(Env([0, 1, 0], [0.005, 0.07], -3)) * breath;
	var env = EnvGen.ar(Env([0, 1, 0.85, 0], [0.04, dur * 0.65, dur * 0.3], [2, 0, -4]));
	var sig = (forms * env) + h;
	(sig * (1 + (grit * 6))).tanh * 0.7
};

var specs = [
	// name, dur, function
	[\hey, 0.42, { voice.(0.42, 210, 165, [560, 1800, 2500], [300, 2250, 3000], 0.6, 0.4) }],
	[\ha, 0.32, { voice.(0.32, 230, 170, [820, 1180, 2850], [760, 1150, 2800], 0.8, 0.45) }],
	[\huh, 0.24, { voice.(0.24, 130, 105, [650, 1200, 2400], [600, 1150, 2350], 0.7, 0.6) }],
	[\orch, 1.1, {
		// orchestra-style hit, rooted on C: brass and strings on a fifth chord, a timpani thump
		var notes = [48, 55, 60, 67, 72].midicps;
		var fenv = EnvGen.ar(Env([5000, 9000, 1400, 700], [0.004, 0.08, 0.6], -3));
		var brass = notes.collect { |f| Saw.ar(f * [1, 1.004, 0.997]).sum }.sum * 0.12;
		var str = notes.collect { |f| Pulse.ar(f * 1.002, 0.35) }.sum * 0.06;
		var timp = SinOsc.ar(EnvGen.ar(Env([110, 65], [0.08], -4))) * EnvGen.ar(Env.perc(0.002, 0.6)) * 0.8;
		var nz = HPF.ar(WhiteNoise.ar, 1500) * EnvGen.ar(Env.perc(0.001, 0.05)) * 0.5;
		var body = RLPF.ar(brass + str, fenv, 0.6) * EnvGen.ar(Env([0, 1, 0.35, 0], [0.004, 0.15, 0.9], -3));
		var sig = body + timp + nz;
		(sig + (FreeVerb.ar(sig, 0.35, 0.8, 0.4))).tanh * 0.8
	}],
	[\brass, 0.6, {
		// one brass stab on C4, for riffs played on the keys
		var f = 60.midicps;
		var fenv = EnvGen.ar(Env([600, 4500, 1800], [0.03, 0.3], -3));
		var sig = RLPF.ar(Saw.ar(f * [1, 1.006, 0.995, 0.5]).sum * 0.3, fenv, 0.5);
		(sig * EnvGen.ar(Env([0, 1, 0.6, 0], [0.012, 0.25, 0.3], -3)) * 1.6).tanh * 0.8
	}],
	[\choir, 1.2, {
		// an "aah" choir on a C fifth chord
		var notes = [48, 55, 60, 67].midicps;
		var src = notes.collect { |f| Saw.ar(f * [1, 1.01, 0.99] * LFNoise1.kr(5).range(0.997, 1.003)).sum }.sum * 0.15;
		var forms = [[750, 1], [1150, 0.6], [2800, 0.25]].collect { |fa| BPF.ar(src, fa[0], 0.12) * fa[1] * 5 }.sum;
		var sig = forms * EnvGen.ar(Env([0, 1, 0.8, 0], [0.06, 0.6, 0.5], [2, 0, -3]));
		(sig + FreeVerb.ar(sig, 0.4, 0.85, 0.3)).tanh * 0.8
	}],
	[\metal, 1.4, {
		// a struck steel sheet: inharmonic modes, long ring
		var exc = (Impulse.ar(0) * 0.6) + (WhiteNoise.ar * EnvGen.ar(Env.perc(0.0005, 0.01)));
		var modes = Klank.ar(`[[211, 489, 734, 1123, 1597, 2210, 3301, 4672], [1, 0.8, 0.7, 0.6, 0.5, 0.4, 0.3, 0.2], [1.3, 1.1, 0.9, 0.8, 0.6, 0.5, 0.35, 0.25]], exc);
		(modes * 0.25).tanh * EnvGen.ar(Env([1, 1, 0], [1.2, 0.2]))
	}],
	[\anvil, 0.45, {
		var exc = (Impulse.ar(0) * 0.8) + (WhiteNoise.ar * EnvGen.ar(Env.perc(0.0005, 0.004)));
		var modes = Klank.ar(`[[1062, 1543, 2740, 3819, 5210], [1, 0.7, 0.5, 0.4, 0.3], [0.4, 0.3, 0.2, 0.15, 0.1]], exc);
		(modes * 0.5).tanh * EnvGen.ar(Env([1, 1, 0], [0.35, 0.1]))
	}],
	[\hammer, 0.5, {
		// a machine press: low thud, a metal click and a puff of air
		var thud = SinOsc.ar(EnvGen.ar(Env([140, 48], [0.05], -5))) * EnvGen.ar(Env.perc(0.001, 0.25));
		var click = Klank.ar(`[[880, 1990, 3500], nil, [0.08, 0.06, 0.04]], Impulse.ar(0)) * 0.3;
		var air = BPF.ar(WhiteNoise.ar, 900, 1) * EnvGen.ar(Env.perc(0.01, 0.3)) * 0.4;
		((thud * 1.5) + click + air).tanh * 0.85
	}],
	[\glass, 0.8, {
		var seed = RandSeed.ir(1, 242);
		var shards = Ringz.ar(Dust.ar(EnvGen.ar(Env([400, 60, 5], [0.15, 0.5], -3))), TExpRand.ar(2500, 9000, Dust.ar(300)), 0.05) * 0.15;
		var crash = HPF.ar(WhiteNoise.ar, 3000) * EnvGen.ar(Env.perc(0.001, 0.12)) * 0.6;
		(shards + crash).tanh * EnvGen.ar(Env([1, 1, 0], [0.6, 0.2]))
	}],
	[\steam, 0.8, {
		var cf = EnvGen.ar(Env([5000, 2500, 1800], [0.1, 0.6], -2));
		BPF.ar(WhiteNoise.ar, cf, 0.6) * EnvGen.ar(Env([0, 1, 0.5, 0], [0.01, 0.2, 0.55], -3)) * 1.4
	}],
	[\boom, 1.2, {
		// an industrial impact: a sub drop under a dirty noise blast
		var sub = SinOsc.ar(EnvGen.ar(Env([90, 32], [0.5], -4))) * EnvGen.ar(Env.perc(0.002, 1.1, 1, -3));
		var blast = LPF.ar(WhiteNoise.ar, EnvGen.ar(Env([6000, 300], [0.4], -4))) * EnvGen.ar(Env.perc(0.001, 0.5)) * 0.8;
		((sub * 1.6) + blast).tanh * 0.9
	}],
	[\gate, 0.42, {
		// a big gated snare: body, noise, then a room cut off hard
		var body = SinOsc.ar(EnvGen.ar(Env([260, 180], [0.03]))) * EnvGen.ar(Env.perc(0.001, 0.1)) * 0.7;
		var nz = BPF.ar(WhiteNoise.ar, 3000, 1.2) * EnvGen.ar(Env.perc(0.001, 0.2)) * 0.9;
		var dry = body + nz;
		var room = FreeVerb.ar(dry, 1, 0.95, 0.2) * 3;
		var gate = EnvGen.ar(Env([1, 1, 0], [0.33, 0.03]));
		((dry + room) * gate).tanh * 0.85
	}],
	[\radio, 0.8, {
		// shortwave chatter: static and telemetry chirps, no speech
		var seed = RandSeed.ir(1, 7);
		var stat = BPF.ar(WhiteNoise.ar, 1800, 1.5) * LFNoise0.kr(30).range(0.05, 0.4);
		var chirp = SinOsc.ar(TRand.kr(600, 2400, Impulse.kr(12)).lag(0.01)) * LFPulse.kr(12, 0, 0.5) * 0.3;
		(stat + chirp) * EnvGen.ar(Env([0, 1, 1, 0], [0.01, 0.7, 0.09]))
	}],
	[\chain, 0.6, {
		var seed = RandSeed.ir(1, 3);
		var clicks = Ringz.ar(Dust.ar(EnvGen.ar(Env([120, 10], [0.5], -3))), TRand.ar(1800, 4800, Dust.ar(200)), 0.03) * 0.25;
		clicks.tanh * EnvGen.ar(Env([1, 1, 0], [0.45, 0.15]))
	}],
];

fork {
	specs.do { |s, i|
		var name = s[0], dur = s[1], fn = s[2];
		var def = SynthDef(("smp_" ++ name).asSymbol, { Out.ar(0, LeakDC.ar(fn.value) * Line.kr(1, 1, dur, doneAction: 2)) });
		var path = outDir +/+ "%-%.wav".format((i + 1).asString.padLeft(2, "0"), name);
		var score = Score([
			[0.0, [\d_recv, def.asBytes]],
			[0.0, [\s_new, def.name, 1000, 0, 0]],
			[dur + 0.05, [\c_set, 0, 0]],
		]);
		var cond = Condition.new;
		var opts = ServerOptions.new.numOutputBusChannels_(1).sampleRate_(sr).memSize_(65536);
		score.recordNRT(nil, path, sampleRate: sr, headerFormat: "wav", sampleFormat: "int16", options: opts, duration: dur + 0.05, action: { cond.unhang });
		cond.hang;
		("wrote " ++ path).postln;
	};
	"DONE".postln;
	0.exit;
};
