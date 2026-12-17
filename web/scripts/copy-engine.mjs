// Copies the SuperSonic client and engine (scsynth in WebAssembly) out of
// node_modules into public/vendor/, so Vite serves them as static files.
// The AudioWorklet and workers must be loaded by URL, not bundled.
import { cpSync, rmSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const vendor = join(root, 'public', 'vendor');
const copies = [
  ['node_modules/supersonic-scsynth/dist', 'supersonic'],
  ['node_modules/supersonic-scsynth-core/wasm', 'supersonic-core/wasm'],
  ['node_modules/supersonic-scsynth-core/workers', 'supersonic-core/workers'],
];
rmSync(vendor, { recursive: true, force: true });
for (const [from, to] of copies) {
  const dest = join(vendor, to);
  mkdirSync(dirname(dest), { recursive: true });
  cpSync(join(root, from), dest, { recursive: true });
}
console.log('engine copied to public/vendor/');

// Pack the compiled SynthDefs into one JSON file (base64), so the app loads
// them in a single request and hosts that only serve common file types work.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
const defDir = join(root, 'public', 'synthdefs');
const packed = Object.fromEntries(readdirSync(defDir).filter((f) => f.endsWith('.scsyndef')).sort()
  .map((f) => [f.replace('.scsyndef', ''), readFileSync(join(defDir, f)).toString('base64')]));
writeFileSync(join(root, 'public', 'synthdefs.json'), JSON.stringify(packed));
console.log(`packed ${Object.keys(packed).length} synthdefs into public/synthdefs.json`);

// Pack the built-in samples (public/samples/NN-name.wav, rendered by synthdefs/build-samples.sh)
// the same way, in SMPL knob order.
const smpDir = join(root, 'public', 'samples');
const samples = readdirSync(smpDir).filter((f) => /^\d+-[\w]+\.wav$/.test(f)).sort()
  .map((f) => ({ name: f.replace(/^\d+-|\.wav$/g, ''), wav: readFileSync(join(smpDir, f)).toString('base64') }));
writeFileSync(join(root, 'public', 'samples.json'), JSON.stringify(samples));
console.log(`packed ${samples.length} samples into public/samples.json`);
