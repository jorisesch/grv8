import { defineConfig } from 'vite';

// Cross-origin isolation lets SuperSonic use SharedArrayBuffer (its
// lowest-latency mode). Without it, it falls back to postMessage.
const isolation = {
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Cross-Origin-Embedder-Policy': 'require-corp',
};

export default defineConfig({
  base: './',
  // fs.allow: the SC view shows the SynthDef sources, which live one level up in synthdefs/
  server: { headers: isolation, port: 5173, fs: { allow: ['..'] } },
  preview: { headers: isolation, port: 4173 },
  build: { target: 'es2022' },
});
