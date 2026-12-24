// What a controller can see and do in GRV-8. Drivers talk only to this, never to the app's
// internals, so a new controller is one file in drivers/ and the app can change behind it.

import { MACHINES, MASTER_PARAMS, MIX_PARAMS, formatParam, paramToUnit, unitToParam } from '../model/machines.js';
import { stepDuration, voiceMessages } from '../seq/sequencer.js';
import { f } from '../engine/osc.js';

const LEVEL = MIX_PARAMS.find((s) => s.key === 'amp');
const VOLUME = MASTER_PARAMS.find((s) => s.key === 'volume');
export const PAGE_ORDER = ['trig', 'note', 'src', 'mix', 'fx', 'lfo', 'gen', 'mst', 'hot'];
const LIVE_NODES = [50000, 59999]; // node ids for notes held on a keyboard

export class Host {
  constructor(app) {
    this.app = app;
    this.voices = new Map(); // MIDI note -> node ids (or how to let go of it on MIDI out), for held keys
    this.nextNode = LIVE_NODES[0];
  }

  get project() { return this.app.project; }
  get seq() { return this.app.seq; }

  // ---------------------------------------------------------------- what is going on

  get playing() { return this.seq.playing; }
  get songMode() { return this.seq.songMode; }
  get recording() { return this.app.recording; }
  get page() { return this.app.page; }
  get trackIndex() { return this.app.track; }
  get trackCount() { return this.project.tracks.length; }
  get partCount() { return this.project.parts.length; }
  get hasFill() { return !!this.seq.fillPart(); }
  get filling() { return !!this.seq.fillHeld; }

  part(i) {
    const p = this.project.parts[i];
    if (!p) return null;
    return {
      name: p.name, color: p.color,
      current: p.id === this.seq.partId, queued: p.id === this.seq.queued,
      fill: (this.project.fills ?? []).includes(p.id),
    };
  }

  currentPart() { return this.project.parts.find((p) => p.id === this.seq.partId) ?? null; }

  track(i) {
    const t = this.project.tracks[i];
    if (!t) return null;
    return {
      name: t.name, mute: !!t.mute, solo: !!t.solo, arm: !!t.fillArm, selected: i === this.app.track,
      level: paramToUnit(LEVEL, t.mix.amp ?? LEVEL.def), levelText: formatParam(LEVEL, t.mix.amp ?? LEVEL.def),
      hit: this.app.flashLevel(i) > 0.3,
    };
  }

  /** The 8 on-screen knobs as they show now: label, 0..1 position, value text. */
  knob(i) {
    const k = this.app.knobs[i];
    if (!k || k.el.classList.contains('disabled')) return null;
    return { label: k.label.textContent, unit: k.unit, text: k.value.textContent, stepUnit: k.stepUnit, ticks: k.ticks };
  }

  masterVolume() { return paramToUnit(VOLUME, this.project.master.volume ?? VOLUME.def); }

  // ---------------------------------------------------------------- doing things

  wake() { if (!this.app.powered) this.app.powerOn(); }
  say(text, ms) { this.app.say(text, false, ms); }

  play() { this.app.play(); }
  stop() { this.app.stop(); }
  togglePlay() { this.app.togglePlay(); }
  toggleRec() { this.app.toggleRec(); }
  toggleSong() { this.seq.setPlayMode(this.seq.songMode ? 'part' : 'song'); }
  undo() { this.app.store.undo(); }
  redo() { this.app.store.redo(); }

  cuePart(i) { const p = this.project.parts[i]; if (p) this.app.cuePart(p.id); }
  selectTrack(i) { if (i < this.trackCount) this.app.selectTrack(i, true); }
  toggleMute(i) { if (i < this.trackCount) this.app.toggleMute(i); }
  toggleSolo(i) { if (i < this.trackCount) this.app.toggleSolo(i); }
  toggleArm(i) { if (i < this.trackCount) this.app.toggleArm(i); }
  fillDown() { this.app.fillOn(); }
  fillUp() { this.app.fillOff(); }
  stutterDown() { this.app.stutterOn('midi'); }
  stutterUp() { this.app.stutterOff('midi'); }
  cycleFill() { this.app.cycleFill(); }

  /** Steps through the pages (TRIG, SRC, ... HOT) by `d`. */
  movePage(d) {
    const i = PAGE_ORDER.indexOf(this.app.page);
    this.app.setPage(PAGE_ORDER[(i + d + PAGE_ORDER.length) % PAGE_ORDER.length]);
  }

  /** Turns on-screen knob i by `ticks` encoder clicks (relative, so it never jumps). */
  turnKnob(i, ticks, fine = false) {
    const k = this.knob(i);
    if (!k) return;
    if (k.ticks > 1) {
      // few, far apart steps: gather clicks, so a small turn is one step
      const same = this.gathered?.i === i && this.gathered.label === k.label && Math.sign(this.gathered.n) === Math.sign(ticks);
      const n = (same ? this.gathered.n : 0) + ticks;
      ticks = Math.trunc(n / k.ticks);
      this.gathered = { i, label: k.label, n: n - ticks * k.ticks };
      if (!ticks) return;
    }
    const step = k.stepUnit > 0 ? k.stepUnit : (fine ? 0.002 : 0.008);
    const u = Math.min(1, Math.max(0, k.unit + ticks * step));
    if (u !== k.unit) this.app.knobInput(i, u);
  }

  /** A hand left knob i: on the HOT page RISE springs back, as it does on the screen. */
  releaseKnob(i) {
    const item = this.app.knobSpecs()[i];
    if (item?.scope === 'hot' && item.hot.spring) this.app.setHot(item.hot.key, item.hot.rest);
  }

  setHot(key, unit) { this.app.setHot(key, unit); }

  setTrackLevel(i, unit) {
    if (i >= this.trackCount) return;
    this.app.store.edit('sound', (p) => { p.tracks[i].mix.amp = unitToParam(LEVEL, unit); }, `midi:level:${i}`);
  }

  setMasterVolume(unit) {
    this.app.store.edit('master', (p) => { p.master.volume = unitToParam(VOLUME, unit); }, 'midi:volume');
  }

  // ---------------------------------------------------------------- playing keys

  /**
   * A key went down: the selected track plays that note (drums ignore the pitch). Synths hold
   * until the key comes up; drums and plucks ring out as they do in the sequencer.
   */
  noteOn(note, velocity) {
    this.wake();
    const engine = this.app.store.engine;
    if (!engine?.ready) return;
    // step edit in CODE: the key also writes its note at the step cursor
    if (this.app.view === 'code') this.app.codeView?.midiNote(note, velocity);
    this.noteOff(note);
    const ti = this.app.track;
    const track = this.project.tracks[ti];
    const m = MACHINES[track.machine];
    if (!m) return;
    const out = this.app.midi?.out;
    if (out?.plays(track)) {
      this.voices.set(note, out.live(track, note, velocity));
      this.app.flash[ti] = performance.now();
      return;
    }
    const dur = stepDuration(this.project.bpm);
    // our own SynthDefs have a gate; a custom SC voice may not, so it plays a short note
    const held = m.kind === 'synth' && m.def.startsWith('gb_');
    const step = { vel: Math.max(0.05, velocity / 127), len: held ? 60 / dur : 2, ...(m.pitched ? { notes: [note] } : {}) };
    const msgs = voiceMessages(track, step, dur, { pos: this.seq.pos, seed: ti, buses: this.seq.lfoBuses(track, ti) });
    const ids = msgs.map((msg) => {
      const id = this.nextNode;
      this.nextNode = this.nextNode >= LIVE_NODES[1] ? LIVE_NODES[0] : this.nextNode + 1;
      msg[2] = id;
      if (held) msg.push('gateRel', f(track.params.release ?? 0.1));
      return id;
    });
    engine.bundle(engine.now() + 0.005, msgs);
    if (held) this.voices.set(note, ids);
    this.app.flash[ti] = performance.now();
  }

  noteOff(note) {
    const ids = this.voices.get(note);
    if (!ids) return;
    this.voices.delete(note);
    if (typeof ids === 'function') { ids(); return; } // held on the external synth
    for (const id of ids) this.app.store.engine?.send('/n_set', id, 'gate', f(0));
  }

  allNotesOff() { for (const note of [...this.voices.keys()]) this.noteOff(note); }
}
