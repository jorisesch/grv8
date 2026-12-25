// Offline support: after one visit online, the app (including the WASM
// engine and SynthDefs) loads from this cache with no connection.
const CACHE = 'grv8-v3';
const CORE = ['./', 'manifest.webmanifest', 'icon-180.png', 'icon-512.png', 'favicon-32.png',
  'synthdefs.json', 'samples.json', 'manual/', 'vendor/supersonic/supersonic.js',
  'vendor/supersonic-core/wasm/clockwork-scsynth.wasm',
  'vendor/supersonic-core/workers/clockwork_audio_worklet.js'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(CORE)).catch(() => {}).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return; // e.g. the visit counter
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const cached = await cache.match(req, { ignoreSearch: req.mode === 'navigate' });
    // Pages and unhashed files: try the network first so updates arrive; hashed assets: cache first.
    const hashed = /\/assets\/.+-[\w-]{8}\./.test(url.pathname);
    if (cached && hashed) return cached;
    try {
      const res = await fetch(req);
      if (res.ok) cache.put(req, res.clone());
      return res;
    } catch (err) {
      if (cached) return cached;
      throw err;
    }
  })());
});
