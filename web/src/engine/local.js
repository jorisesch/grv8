// scsynth running natively on this machine, in the Docker image (see docker/).
// The image runs a small bridge that passes OSC between a WebSocket and
// scsynth's UDP port, and answers clock pings so bundles land on time.

import { BaseEngine } from './engine.js';
import { decodeMessage, encodeMessage, wallNtp } from './osc.js';

export function defaultBridgeUrl() {
  // When the page is served by the container itself, the bridge is same-origin.
  if (location.port === '8080') return `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/osc`;
  return 'ws://localhost:8080/osc';
}

export class LocalEngine extends BaseEngine {
  constructor(url = defaultBridgeUrl()) {
    super();
    this.id = 'local';
    this.label = 'LOCAL';
    this.url = url;
    this.latency = 0.2;
    this.ws = null;
    this.offset = 0; // container clock minus browser clock, seconds
    this.waiters = new Map();
    this.syncId = 1;
    this.analyser = null;
    this.canCompile = false;
  }

  boot(master) {
    this.setStatus('booting');
    return new Promise((resolve, reject) => {
      let settled = false;
      const fail = (msg) => {
        this.setStatus('error', msg);
        if (!settled) { settled = true; reject(new Error(msg)); }
      };
      let ws;
      try { ws = new WebSocket(this.url); } catch (e) { fail(e.message); return; }
      ws.binaryType = 'arraybuffer';
      this.ws = ws;
      const timer = setTimeout(() => { ws.close(); fail(`no bridge at ${this.url}`); }, 4000);
      ws.onerror = () => {};
      ws.onclose = () => {
        clearTimeout(timer);
        if (this.ws === ws) { this.ws = null; fail(settled ? 'bridge disconnected' : `no bridge at ${this.url}`); }
      };
      ws.onmessage = (ev) => this.onMessage(ev.data);
      ws.onopen = async () => {
        clearTimeout(timer);
        try {
          const hello = await this.request({ type: 'hello' });
          this.canCompile = !!hello.sclang;
          await this.measureClock();
          await this.setupGraph(master);
          this.setStatus('ready');
          this.clockTimer = setInterval(() => this.measureClock().catch(() => {}), 10000);
          settled = true;
          resolve();
        } catch (e) { fail(e.message); ws.close(); }
      };
    });
  }

  onMessage(data) {
    if (typeof data === 'string') {
      const msg = JSON.parse(data);
      const w = this.waiters.get(msg.id);
      if (w) { this.waiters.delete(msg.id); msg.error ? w.reject(new Error(msg.error)) : w.resolve(msg); }
      return;
    }
    const msg = decodeMessage(new Uint8Array(data));
    if (!msg) return;
    if (msg[0] === '/synced') {
      const w = this.waiters.get(`sync${msg[1]}`);
      if (w) { this.waiters.delete(`sync${msg[1]}`); w.resolve(); }
    } else if (msg[0] === '/b_info') {
      const w = this.waiters.get(`binfo${msg[1]}`);
      if (w) { this.waiters.delete(`binfo${msg[1]}`); w.resolve({ frames: msg[2], chans: msg[3], rate: msg[4] }); }
    } else if (msg[0] === '/status.reply') {
      this.stats = { synths: msg[3], cpu: msg[5], peak: msg[6] };
    } else if (msg[0] === '/fail') {
      console.warn('scsynth:', msg.slice(1).join(' '));
    }
  }

  request(body, timeout = 5000) {
    const id = `r${this.syncId++}`;
    return new Promise((resolve, reject) => {
      this.waiters.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ ...body, id }));
      setTimeout(() => { if (this.waiters.delete(id)) reject(new Error(`bridge did not answer ${body.type}`)); }, timeout);
    });
  }

  /** NTP-style offset estimate from a few round trips; keeps the best (shortest) one. */
  async measureClock() {
    let best = null;
    for (let i = 0; i < 5; i++) {
      const t0 = performance.timeOrigin + performance.now();
      const { now } = await this.request({ type: 'clock' });
      const t1 = performance.timeOrigin + performance.now();
      const rtt = t1 - t0;
      if (!best || rtt < best.rtt) best = { rtt, offset: (now - (t0 + t1) / 2) / 1000 };
    }
    this.offset = best.offset;
    this.rtt = best.rtt;
  }

  now() { return wallNtp() + this.offset; }

  sendRaw(bytes) { if (this.ws?.readyState === 1) this.ws.send(bytes); }

  sync(timeout = 8000) {
    const n = this.syncId++;
    return new Promise((resolve, reject) => {
      this.waiters.set(`sync${n}`, { resolve, reject });
      this.sendRaw(encodeMessage('/sync', [n]));
      setTimeout(() => { if (this.waiters.delete(`sync${n}`)) reject(new Error('scsynth did not answer /sync: is it running?')); }, timeout);
    });
  }

  /** { frames, chans, rate } of a buffer, from /b_query; null if the server does not answer. */
  bufferInfo(buf, timeout = 3000) {
    return new Promise((resolve) => {
      this.waiters.set(`binfo${buf}`, { resolve, reject: () => resolve(null) });
      this.sendRaw(encodeMessage('/b_query', [buf]));
      setTimeout(() => { if (this.waiters.delete(`binfo${buf}`)) resolve(null); }, timeout);
    });
  }

  async loadDefs(defs) {
    for (const d of defs) this.sendRaw(encodeMessage('/d_recv', [d.bytes]));
    await this.sync();
  }

  /** Compiles SuperCollider code with sclang in the container; returns [{name, bytes}]. */
  async compile(code) {
    const res = await this.request({ type: 'compile', code }, 60000);
    return res.defs.map((d) => ({ name: d.name, bytes: Uint8Array.from(atob(d.data), (c) => c.charCodeAt(0)) }));
  }

  async resume() {}

  async shutdown() {
    clearInterval(this.clockTimer);
    const ws = this.ws;
    this.ws = null;
    ws?.close();
    this.setStatus('off');
  }
}
