// Compiles live-coded SynthDefs for the bridge.
// Usage: sclang compile-live.scd <code.scd> <outdir>
// Every SynthDef the code adds is written to <outdir> as a .scsyndef.
var args = thisProcess.argv;
var before = SynthDescLib.global.synthDescs.keys.copy;
var ok = true;
try {
	var result = thisProcess.interpreter.compileFile(args[0]);
	if (result.isNil) { "GRV-COMPILE-FAILED: syntax error".postln; ok = false } { result.value };
} { |err|
	("GRV-COMPILE-FAILED: " ++ err.errorString).postln;
	ok = false;
};
if (ok) {
	SynthDescLib.global.synthDescs.keysValuesDo { |name, desc|
		if (before.includes(name).not and: { desc.def.notNil }) {
			desc.def.writeDefFile(args[1]);
			("GRV-WROTE: " ++ name).postln;
		};
	};
	"GRV-COMPILE-OK".postln;
};
0.exit;
