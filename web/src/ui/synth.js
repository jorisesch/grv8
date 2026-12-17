// SC view: write SynthDefs in SuperCollider. sclang in the local Docker image
// compiles them; the compiled bytes are kept in the project, so the sound
// then works on both engines (WASM too) without the container.

import { storage } from '../storage.js';
import { h } from './dom.js';
import { highlightSc } from './sc-highlight.js';
import { parseSynthDefs, registerCustomMachine, b64 } from '../model/synthdef.js';
import { setMachine } from '../model/project.js';
import { assistSynth, getKey } from '../ai/assist.js';
import { MACHINES } from '../model/machines.js';
import { defSource, standaloneCopy } from '../model/def-source.js';

const STARTER = `// Write SynthDefs here, then press COMPILE (needs the LOCAL engine:
// docker compose up). Name them gbx_..., free them with doneAction: 2,
// and write to out / rev / dly. Then put one on a track with USE.

SynthDef(\\gbx_reese, { |out=16, rev=20, dly=22, amp=0.5, pan=0, revSend=0, dlySend=0,
	freq=55, sus=0.3, detune=0.4, cutoff=900, res=0.3, drive=0.4|
	var env = EnvGen.ar(Env([0, 1, 1, 0], [0.005, sus, 0.08]), doneAction: 2);
	var sig = Mix(Saw.ar(freq * [1 - (detune * 0.01), 1 + (detune * 0.01)])) * 0.5;
	sig = sig + SinOsc.ar(freq * 0.5, 0, 0.4);
	sig = RLPF.ar(sig, cutoff * LFTri.kr(0.3).range(0.6, 1.4), 1 - (res * 0.9));
	sig = (sig * (1 + (drive * 5))).tanh * env;
	sig = Pan2.ar(sig, pan) * amp;
	Out.ar(out, sig);
	Out.ar(rev, sig * revSend);
	Out.ar(dly, sig * dlySend);
}).add;
`;

export class SynthView {
  constructor(app) {
    this.app = app;
    this.text = h('textarea.code-text', { spellcheck: false, autocomplete: 'off', wrap: 'off' });
    this.mine = storage.get('grv8.sc') ?? STARTER;
    // 'track' shows (read-only) the SynthDef the selected track plays; 'mine' is the editor for your own
    this.mode = 'track';
    this.title = h('span.code-part.sc-title', '');
    this.tabs = {
      track: h('button.small', { on: { click: () => this.setMode('track') }, title: 'Show the SynthDef the selected track plays' }, 'TRACK SOUND'),
      mine: h('button.small', { on: { click: () => this.setMode('mine') }, title: 'Write and compile your own SynthDefs' }, 'YOUR CODE'),
    };
    this.copyBtn = h('button.small', { on: { click: () => this.editCopy() }, title: 'Put a copy of this SynthDef into YOUR CODE to change it' }, 'EDIT A COPY');
    this.compileHint = h('span.hint', 'CTRL+ENTER COMPILES');
    this.hl = h('pre.code-hl', { 'aria-hidden': 'true' });
    this.status = h('div.code-status', '');
    this.compileBtn = h('button.small', { on: { click: () => this.compile() }, title: 'Compile with sclang (ctrl+enter)' }, 'COMPILE');
    this.list = h('div.synth-list');
    this.prompt = h('input.ai-input', { placeholder: 'Ask Claude: "a wobbly dubstep bass with an LFO on the filter"…', on: { keydown: (e) => { if (e.key === 'Enter') this.askAi(); e.stopPropagation(); } } });
    this.aiBtn = h('button.small.ai', { on: { click: () => this.askAi() } }, 'ASK');
    this.el = h('div.code.sc',
      h('div.code-head', this.tabs.track, this.tabs.mine, this.title, h('span.grow'), this.compileHint, this.copyBtn, this.compileBtn),
      h('div.code-editor', this.hl, this.text),
      this.status,
      this.list,
      h('div.ai-bar', h('span.ai-label', 'AI'), this.prompt, this.aiBtn));
    this.text.addEventListener('input', () => {
      this.renderHl();
      if (this.mode === 'mine') { this.mine = this.text.value; storage.set('grv8.sc', this.mine); }
    });
    this.text.addEventListener('scroll', () => { this.hl.scrollTop = this.text.scrollTop; this.hl.scrollLeft = this.text.scrollLeft; });
    this.text.addEventListener('keydown', (e) => {
      e.stopPropagation();
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); this.compile(); }
      if (e.key === 'Tab') { e.preventDefault(); document.execCommand('insertText', false, '\t'); }
    });
    this.showMode();
  }

  open() { this.showMode(); this.renderList(); this.renderStatus(); }

  setMode(mode) { this.mode = mode; this.showMode(); this.renderStatus(); }

  /** What the selected track plays: its machine, SynthDef name and, where we have it, the source. */
  trackSound() {
    const t = this.app.curTrack();
    const m = MACHINES[t.machine];
    const def = m?.def ?? t.machine;
    const custom = !!m?.custom;
    const stored = custom ? (this.app.project.synths ?? []).find((s) => s.name === def)?.src : null;
    const src = custom ? stored : defSource(def);
    return { t, def, custom, src };
  }

  /** Fill the editor for the current mode. Called when the mode, track or machine changes. */
  showMode() {
    const track = this.mode === 'track';
    for (const [k, b] of Object.entries(this.tabs)) b.classList.toggle('on', k === this.mode);
    this.text.readOnly = track;
    this.el.classList.toggle('readonly', track);
    this.compileBtn.hidden = track;
    this.compileHint.hidden = track;
    if (track) {
      const { t, def, custom, src } = this.trackSound();
      const n = this.app.track + 1;
      this.title.textContent = `T${n} ${t.name} PLAYS ${def}${custom ? ' (YOURS)' : ' (BUILT IN)'}`;
      this.copyBtn.hidden = custom || !src;
      const text = src ?? `// ${def} is one of your own synths. Its source was not kept with this song;\n// it is in YOUR CODE if you compiled it on this computer.\n`;
      if (this.text.value !== text) { this.text.value = text; this.text.scrollTop = 0; }
    } else {
      this.title.textContent = 'YOUR SYNTHDEFS';
      this.copyBtn.hidden = true;
      if (this.text.value !== this.mine) this.text.value = this.mine;
    }
    this.renderHl();
  }

  editCopy() {
    const { def } = this.trackSound();
    const copy = standaloneCopy(def);
    if (!copy) return;
    this.mine = `${copy}\n\n${this.mine}`;
    storage.set('grv8.sc', this.mine);
    this.setMode('mine');
    this.setStatus(`Copied ${def} as ${def.replace(/^gb_/, 'gbx_my')} to the top. Change it, COMPILE, then USE it on a track.`, 'ok');
  }
  renderHl() { this.hl.innerHTML = highlightSc(this.text.value); }
  setStatus(msg, kind = '') { this.status.textContent = msg; this.status.className = `code-status ${kind}`; }

  renderStatus() {
    const e = this.app.store.engine;
    const can = e?.id === 'local' && e.ready && e.canCompile;
    this.compileBtn.disabled = !can;
    this.compileBtn.title = can ? 'Compile with sclang (ctrl+enter)' : 'Compiling needs the LOCAL engine (docker compose up)';
    if (!this.status.textContent || this.status.classList.contains('hint')) {
      if (this.mode === 'track') this.setStatus('This is what the selected track plays (read only). It follows the track and the MACHINE menu; presets and kits change knob values, not this code.', 'hint');
      else this.setStatus(can ? 'sclang ready' : 'Switch to the LOCAL engine to compile. Compiled synths keep working on WASM.', 'hint');
    }
  }

  renderList() {
    const synths = this.app.project.synths ?? [];
    const t = this.app.track;
    this.list.replaceChildren(
      h('span.mini-label', 'YOUR SYNTHS'),
      ...(synths.length ? synths.map((s) => h('div.synth-chip',
        h('span', s.name),
        h('button.mini', { on: { click: () => this.useOn(s.name) }, title: `Use on track ${t + 1}` }, `USE ON T${t + 1}`),
        h('button.mini', { on: { click: () => this.remove(s.name) } }, '×'))) : [h('span.empty', 'none yet')]),
    );
  }

  async compile() {
    const engine = this.app.store.engine;
    if (!(engine?.id === 'local' && engine.ready)) { this.setStatus('Compiling needs the LOCAL engine (docker compose up).', 'error'); return; }
    this.setStatus('compiling…', 'busy');
    try {
      const source = this.mine;
      const defs = await engine.compile(source);
      if (!defs.length) throw new Error('no SynthDef found (end each with .add)');
      const names = [];
      const parsed = defs.map((d) => ({ ...d, info: parseSynthDefs(d.bytes)[0] }));
      this.app.store.edit('synths', (p) => {
        p.synths ??= [];
        for (const d of parsed) {
          p.synths = p.synths.filter((s) => s.name !== d.name);
          p.synths.push({ name: d.name, data: b64.encode(d.bytes), src: source });
          registerCustomMachine(d.info);
          names.push(d.name);
        }
      });
      for (const d of parsed) await engine.addSynthDef(d.name, d.bytes);
      this.app.refreshMachines();
      this.setStatus(`compiled ${names.join(', ')}`, 'ok');
      this.renderList();
    } catch (e) {
      this.setStatus(e.message, 'error');
    }
  }

  useOn(name) {
    const ti = this.app.track;
    this.app.store.edit('tracks', (p) => setMachine(p.tracks[ti], `sc:${name}`));
    this.app.say(`T${ti + 1} NOW PLAYS ${name}`);
    this.app.seq.audition(ti);
    this.showMode();
    this.renderList();
  }

  remove(name) {
    const inUse = this.app.project.tracks.some((t) => t.machine === `sc:${name}`);
    if (inUse) { this.setStatus(`${name} is used by a track; give that track another machine first`, 'error'); return; }
    this.app.store.edit('synths', (p) => { p.synths = p.synths.filter((s) => s.name !== name); });
    this.renderList();
  }

  async askAi() {
    const request = this.prompt.value.trim();
    if (!request) { this.prompt.focus(); return; }
    if (!getKey()) { await this.app.codeView.setApiKey(); if (!getKey()) return; }
    this.aiBtn.disabled = true;
    this.setStatus('Claude is writing…', 'busy');
    try {
      if (this.mode !== 'mine') this.setMode('mine');
      const { code, note } = await assistSynth({ code: this.mine, request });
      this.mine = code.trim() + '\n';
      storage.set('grv8.sc', this.mine);
      this.showMode();
      this.prompt.value = '';
      this.setStatus(`${note}  Press COMPILE to hear it.`, 'ok');
    } catch (e) {
      this.setStatus(e.message, 'error');
    } finally {
      this.aiBtn.disabled = false;
    }
  }
}
