// scsynth compiled to WebAssembly, running in an AudioWorklet in this page
// (SuperSonic, https://github.com/samaaron/supersonic).

import { BaseEngine } from './engine.js';
import { wallNtp } from './osc.js';
import { SAMPLE_BUF, fetchSamples } from './samples.js';
import { releaseAudio, unlockAudio } from './unlock.js';

const vendor = (p) => new URL(`vendor/${p}`, document.baseURI).href;

// Only the bundled bank uses the sample pool. Avoid reserving SuperSonic's
// default 768 MiB growth limit in WebKit when a reload overlaps the old page.
export const SAMPLE_POOL_BYTES = 4 * 1024 * 1024;

export class WasmEngine extends BaseEngine {
  constructor() {
    super();
    this.id = 'wasm';
    this.label = 'WASM';
    this.latency = 0.1;
    this.sonic = null;
    this.analyser = null;
    this.generation = 0;
    this.onVisibility = () => {
      if (!document.hidden && this.sonic) this.sonic.recover().catch(() => {});
    };
  }

  async boot(master, needsSamples = () => true) {
    this.setStatus('booting');
    // Overlap sample I/O with WASM startup. setupGraph handles optional sample failures.
    if (needsSamples()) fetchSamples().catch(() => {});
    for (let attempt = 0; ; attempt++) {
      try {
        await this.startSonic(master, needsSamples);
        globalThis.document?.addEventListener('visibilitychange', this.onVisibility);
        this.setStatus('ready');
        return;
      } catch (e) {
        await this.disposeSonic();
        const message = e.message ?? String(e);
        if (attempt === 0 && /out of memory|cannot allocate memory|memory allocation failed/i.test(message)) {
          // Keep the gesture-unlocked context. Give the previous page time to retire.
          await new Promise(resolve => setTimeout(resolve, 500));
          if (this.status !== 'booting') throw e;
          continue;
        }
        releaseAudio();
        this.setStatus('error', message);
        throw e;
      }
    }
  }

  async startSonic(master, needsSamples) {
    const { SuperSonic } = await import(/* @vite-ignore */ vendor('supersonic/supersonic.js'));
    this.sonic = new SuperSonic({
      workerBaseURL: vendor('supersonic/workers/'),
      coreBaseURL: vendor('supersonic-core/'),
      baseURL: vendor('supersonic/'),
      // Our own context, created inside the first tap so iOS lets it play.
      audioContext: unlockAudio(),
      bufferPoolSize: SAMPLE_POOL_BYTES,
      maxBufferMemory: SAMPLE_POOL_BYTES,
      scsynthOptions: { numOutputBusChannels: 2, numAudioBusChannels: 128, realTimeMemorySize: 16384 },
    });
    this.sonic.on('in', (msg) => this.onReply(msg));
    // 'setup' fires on first boot and whenever a recovery brings back a
    // fresh engine, so the node tree is rebuilt in both cases.
    this.masterValues = master;
    this.sonic.on('setup', async () => {
      const generation = ++this.generation;
      this.samplesPending = null;
      const deferSamples = !needsSamples();
      await this.setupGraph(this.masterValues, { deferSamples });
      if (deferSamples && generation === this.generation) {
        this.samplesPending = this.prepareSamples(generation).finally(() => {
          if (generation === this.generation) this.samplesPending = null;
        });
      }
    });
    await this.sonic.init();
    await this.sonic.clock?.settled?.();
    const ctx = this.sonic.audioContext;
    this.analyser = ctx.createAnalyser();
    this.analyser.fftSize = 2048;
    this.analyser.smoothingTimeConstant = 0.6;
    this.sonic.node.connect(this.analyser);
  }

  onReply(msg) {
    if (Array.isArray(msg) && msg[0] === '/status.reply') {
      this.stats = { synths: msg[3], cpu: msg[5], peak: msg[6] };
    }
    if (Array.isArray(msg) && msg[0] === '/fail') console.warn('scsynth:', msg.slice(1).join(' '));
  }

  /**
   * Seconds from rendering a sound to hearing it, as far as the browser knows (Bluetooth adds a lot):
   * baseLatency gets it to the audio system, outputLatency from there to the speaker.
   */
  get outputLatency() {
    const ctx = this.sonic?.audioContext;
    return (ctx?.baseLatency || 0) + (ctx?.outputLatency || 0);
  }

  now() { return this.sonic?.clock?.now?.() || wallNtp(); }

  sendRaw(bytes) { this.sonic?.sendOSC(bytes); }

  setMaster(values) {
    this.masterValues = { ...this.masterValues, ...values };
    super.setMaster(values);
  }

  async loadDefs(defs) {
    for (const d of defs) await this.sonic.loadSynthDef(d.bytes);
  }

  async sync() { await this.sonic.sync(); }

  async loadSamples(samples, generation) {
    for (const [i, s] of samples.entries()) {
      if (generation !== this.generation) return;
      await this.sonic.loadSample(SAMPLE_BUF + i, s.bytes.slice().buffer);
    }
  }

  async resume() { await this.sonic?.audioContext?.resume(); }

  async disposeSonic() {
    this.generation++;
    this.samplesPending = null;
    globalThis.document?.removeEventListener('visibilitychange', this.onVisibility);
    this.analyser?.disconnect();
    try { await this.sonic?.shutdown(); } catch { /* already gone */ }
    this.sonic = null;
    this.analyser = null;
  }

  async shutdown() {
    this.setStatus('off');
    await this.disposeSonic();
  }
}

