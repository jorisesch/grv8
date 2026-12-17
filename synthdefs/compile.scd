// Runs a SynthDef file and exits; reports the error and exits 1 if it fails.
// Usage: sclang compile.scd <file.scd> <outdir>
var args = thisProcess.argv;
~outDir = args[1];
try {
	thisProcess.interpreter.executeFile(args[0]);
} { |err|
	err.reportError;
	"FAILED".postln;
	1.exit;
};
0.exit;
