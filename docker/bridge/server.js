// GRV-8 bridge: serves the web app, relays OSC between WebSocket clients and
// scsynth (UDP), answers clock pings, and compiles SynthDefs with sclang.
//
//   GET  /        the web app (from WEB_ROOT)
//   WS   /osc     binary frames = OSC packets to/from scsynth
//                 text frames   = JSON requests: hello, clock, compile

import { createServer } from 'node:http';
import { createSocket } from 'node:dgram';
import { spawn } from 'node:child_process';
import { readFile, mkdtemp, mkdir, writeFile, readdir, rm, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, extname, normalize, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { WebSocketServer } from 'ws';

const here = dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT ?? 8080);
const HOST = process.env.HOST ?? '0.0.0.0';
const WEB_ROOT = resolve(process.env.WEB_ROOT ?? '/app/web');
const SC_PORT = Number(process.env.SC_PORT ?? 57110);
const SCSYNTH = process.env.SCSYNTH ?? 'scsynth';
const SCLANG = process.env.SCLANG ?? 'sclang';
const START_SCSYNTH = process.env.START_SCSYNTH !== '0';

// ------------------------------------------------------------------ scsynth

let scsynth = null;
let scsynthLog = [];

function startScsynth() {
  if (!START_SCSYNTH) return;
  const args = ['-u', String(SC_PORT), '-B', '127.0.0.1', '-i', '0', '-o', '2', '-a', '256', '-m', '65536', '-R', '0', '-l', '8',
    ...(process.env.SC_HW_DEVICE ? ['-H', process.env.SC_HW_DEVICE] : []),
    ...(process.env.SC_BLOCK ? ['-Z', process.env.SC_BLOCK] : [])];
  console.log(`starting scsynth ${args.join(' ')}`);
  scsynth = spawn(SCSYNTH, args, { stdio: ['ignore', 'pipe', 'pipe'] });
  const log = (d) => {
    const lines = d.toString().split('\n').filter(Boolean);
    for (const l of lines) console.log(`[scsynth] ${l}`);
    scsynthLog = [...scsynthLog, ...lines].slice(-40);
  };
  scsynth.stdout.on('data', log);
  scsynth.stderr.on('data', log);
  scsynth.on('exit', (code) => {
    console.log(`scsynth exited (${code}); restarting in 2s`);
    scsynth = null;
    setTimeout(startScsynth, 2000);
  });
}

// ------------------------------------------------------------------ http

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css',
  '.json': 'application/json', '.wasm': 'application/wasm', '.svg': 'image/svg+xml', '.png': 'image/png',
  '.scsyndef': 'application/octet-stream', '.map': 'application/json',
};

const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://x');
    let path = normalize(decodeURIComponent(url.pathname)).replace(/^(\.\.[/\\])+/, '');
    if (path.endsWith('/')) path += 'index.html';
    const file = join(WEB_ROOT, path);
    if (!file.startsWith(WEB_ROOT)) { res.writeHead(403).end(); return; }
    const info = await stat(file).catch(() => null);
    if (!info?.isFile()) { res.writeHead(404).end('not found'); return; }
    res.writeHead(200, {
      'Content-Type': TYPES[extname(file)] ?? 'application/octet-stream',
      'Cross-Origin-Opener-Policy': 'same-origin',
      'Cross-Origin-Embedder-Policy': 'require-corp',
      'Cross-Origin-Resource-Policy': 'cross-origin',
      'Cache-Control': 'no-cache',
    });
    res.end(await readFile(file));
  } catch (e) {
    res.writeHead(500).end(String(e));
  }
});

// ------------------------------------------------------------------ websocket

// Only pages served from this machine may connect: compiling runs sclang code,
// so a random website must not be able to reach this socket.
const ALLOWED = new Set([
  `http://localhost:${PORT}`, `http://127.0.0.1:${PORT}`,
  'http://localhost:5173', 'http://127.0.0.1:5173', 'http://localhost:4173', 'http://127.0.0.1:4173',
  ...(process.env.ALLOWED_ORIGINS ?? '').split(',').map((s) => s.trim()).filter(Boolean),
]);

const wss = new WebSocketServer({
  server,
  path: '/osc',
  maxPayload: 4 * 1024 * 1024,
  verifyClient: ({ origin }) => {
    const ok = !origin || ALLOWED.has(origin);
    if (!ok) console.log(`refused connection from origin ${origin}`);
    return ok;
  },
});

wss.on('connection', (ws, req) => {
  console.log(`client connected from ${req.socket.remoteAddress}`);
  // One UDP socket per client so scsynth's replies find their way back.
  const udp = createSocket('udp4');
  udp.bind(0, '127.0.0.1');
  udp.on('message', (msg) => { if (ws.readyState === 1) ws.send(msg, { binary: true }); });

  ws.on('message', async (data, isBinary) => {
    if (isBinary) {
      udp.send(data, SC_PORT, '127.0.0.1');
      return;
    }
    let msg;
    try { msg = JSON.parse(data.toString()); } catch { return; }
    const reply = (body) => ws.readyState === 1 && ws.send(JSON.stringify({ id: msg.id, ...body }));
    try {
      if (msg.type === 'clock') reply({ now: Date.now() + performance.now() % 1 });
      else if (msg.type === 'hello') reply({ sclang: true, scsynth: !!scsynth || !START_SCSYNTH, log: scsynthLog.slice(-10) });
      else if (msg.type === 'compile') reply({ defs: await compile(String(msg.code ?? '')) });
      else reply({ error: `unknown request ${msg.type}` });
    } catch (e) {
      reply({ error: e.message });
    }
  });
  ws.on('close', () => { udp.close(); console.log('client disconnected'); });
});

// ------------------------------------------------------------------ sclang

let compileQueue = Promise.resolve();

function compile(code) {
  const job = compileQueue.then(() => runCompile(code));
  compileQueue = job.catch(() => {});
  return job;
}

async function runCompile(code) {
  if (code.length > 200_000) throw new Error('code too long');
  const dir = await mkdtemp(join(tmpdir(), 'grv-'));
  try {
    const src = join(dir, 'live.scd');
    const out = join(dir, 'out');
    await writeFile(src, code);
    await mkdir(out);
    const output = await new Promise((resolve, reject) => {
      const p = spawn(SCLANG, [join(here, 'compile-live.scd'), src, `${out}/`], {
        env: { ...process.env, QT_QPA_PLATFORM: 'offscreen' },
        stdio: ['ignore', 'pipe', 'pipe'],
      });
      let text = '';
      p.stdout.on('data', (d) => { text += d; });
      p.stderr.on('data', (d) => { text += d; });
      const timer = setTimeout(() => { p.kill('SIGKILL'); reject(new Error('sclang timed out')); }, 45000);
      p.on('exit', () => { clearTimeout(timer); resolve(text); });
      p.on('error', (e) => { clearTimeout(timer); reject(e); });
    });
    if (!output.includes('GRV-COMPILE-OK')) {
      const lines = output.split('\n');
      const start = lines.findIndex((l) => l.startsWith('ERROR'));
      const detail = start >= 0 ? lines.slice(start, start + 8).join('\n').trim() : 'sclang failed';
      throw new Error(detail.replace(/in file '[^']*live\.scd'/g, 'in your code'));
    }
    const files = (await readdir(out)).filter((f) => f.endsWith('.scsyndef'));
    return Promise.all(files.map(async (f) => ({
      name: f.replace(/\.scsyndef$/, ''),
      data: (await readFile(join(out, f))).toString('base64'),
    })));
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

// ------------------------------------------------------------------ go

for (const sig of ['SIGINT', 'SIGTERM']) {
  process.on(sig, () => {
    if (scsynth) { scsynth.removeAllListeners('exit'); scsynth.kill(); }
    process.exit(0);
  });
}

startScsynth();
server.listen(PORT, HOST, () => console.log(`GRV-8 bridge on http://localhost:${PORT}  (OSC over ws://localhost:${PORT}/osc)`));
