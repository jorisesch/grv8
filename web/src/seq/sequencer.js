// The sequencer runs in the page and schedules ahead: every tick it sends
// timestamped OSC bundles for the steps due in the next `engine.latency`
// seconds, so timing is kept by the engine's clock, not by JS timers.

import { FX_PARAMS, MACHINES } from '../model/machines.js';
import { applyLfos, lfoSlots } from '../model/lfo.js';
import { arpNotes } from '../model/patterns.js';
import { fillParts, stepAt, trackLen } from '../model/project.js';
import { GenHomes, SCALES, evolve, genOf, withKey } from '../model/gen.js';
import { mixBpm, planMix, shapeTrack } from '../model/dj.js';
import { chordOn, keyOf, pc } from '../model/key.js';
import { BUS, GROUP_VOICES, lfoBus } from '../engine/engine.js';
import { f } from '../engine/osc.js';

const midicps = (n) => 440 * 2 ** ((n - 69) / 12);

// A worker's timer keeps ticking when the tab is in the background.
function makeTicker(ms, fn) {
  const src = `setInterval(() => postMessage(0), ${ms});`;
  const w = new Worker(URL.createObjectURL(new Blob([src], { type: 'text/javascript' })));
  w.onmessage = fn;
  return w;
}

/**
 * The ARP chord that sounds at step i of a track, or null: { step, k, next }. k counts the steps since it
 * began, next is the step right after it (null where the track starts again).
 */
export function arpAt(part, ti, i) {
  const len = trackLen(part, ti);
  const at = (i % part.length) % len;
  const row = part.tracks[ti] ?? [];
  let j = at;
  while (j > 0 && !row[j]) j--;
  const step = row[j];
  if (!step?.arp || !step.notes?.length || j + (step.len ?? 1) <= at) return null;
  const end = j + (step.len ?? 1);
  return { step, k: at - j, next: end < len ? row[end] : null };
}

export function stepDuration(bpm) { return 60 / bpm / 4; }

const MIX_KEYS = ['amp', 'pan', 'revSend', 'dlySend', 'transpose', ...FX_PARAMS.map((s) => s.key)];

/**
 * OSC /s_new messages for one step of one track.
 * ctx (optional): pos = position in steps for the LFOs, seed = track number,
 * from = the note a tied note slides from, lenScale = shorter notes for retrigs.
 */
export function voiceMessages(track, step, stepDur, ctx = {}) {
  const m = MACHINES[track.machine];
  const locks = step.locks ?? {};
  // ctx.buses: { control: bus } for LFOs running in the engine; those controls read the bus
  // unless this step locks them. Other LFOs are sampled here, at the note's start.
  const buses = ctx.buses ?? {};
  const moved = ctx.pos != null ? applyLfos(track, ctx.pos, ctx.seed ?? 0, buses) : track;
  const mix = { ...moved.mix, ...pick(locks, MIX_KEYS) };
  const params = { ...moved.params, ...pick(locks, m.params.map((p) => p.key)) };
  const val = (k, v) => (buses[k] != null && locks[k] == null ? `c${buses[k]}` : f(v));
  const amp = mix.amp * (step.vel ?? 0.8) * (mix.kitGain ?? 1);
  const args = [
    'out', m.kind === 'drum' ? BUS.drums : BUS.music,
    'rev', BUS.rev, 'dly', BUS.dly, 'key', BUS.key, 'keyAmt', f(m.key ? 1 : 0),
    'amp', f(amp), 'pan', val('pan', Math.max(-1, Math.min(1, mix.pan))),
    'revSend', val('revSend', mix.revSend), 'dlySend', val('dlySend', mix.dlySend),
    ...Object.entries(params).flatMap(([k, v]) => [k, val(k, v)]),
  ];
  // Insert effects only travel when they are in use.
  for (const s of FX_PARAMS) if (buses[s.key] != null || (mix[s.key] != null && mix[s.key] !== s.def)) args.push(s.key, val(s.key, mix[s.key]));
  if (m.pitched || m.sustained) args.push('sus', f(Math.max(0.02, (step.len ?? 1) * stepDur * 0.92 * (ctx.lenScale ?? 1))));
  if (m.accent) args.push('acc', f((step.vel ?? 0.8) >= 1 ? 1 : 0));
  if (m.glide && ctx.from != null) args.push('from', f(midicps(ctx.from + Math.round(mix.transpose ?? 0))));
  if (!m.pitched) return [['/s_new', m.def, -1, 0, GROUP_VOICES, ...args]];
  const notes = step.notes?.length ? step.notes : [track.baseNote];
  const gain = notes.length > 1 ? 1 / Math.sqrt(notes.length) : 1;
  return notes.map((n) => ['/s_new', m.def, -1, 0, GROUP_VOICES, ...args,
    'freq', f(midicps(n + Math.round(mix.transpose ?? 0))), 'amp', f(amp * gain)]);
}

function pick(obj, keys) {
  const out = {};
  for (const k of keys) if (obj[k] != null) out[k] = obj[k];
  return out;
}

export class Sequencer extends EventTarget {
  constructor(store) {
    super();
    this.store = store; // { project, engine }
    this.playing = false;
    this.partId = store.project.parts[0]?.id;
    this.queued = null;
    this.swingUp = 0; // the SWING effect, 0 to 1
    this.queuedSong = null; // song chain entry the queued part starts, when one was picked
    this.playMode = 'part';
    this.songIndex = 0;
    this.songRepeat = 0;
    this.slotGone = false; // the slot that plays was taken out of the form: songIndex is what follows it
    this.held = false;     // the part goes round for as long as this is on, and the next song waits
    this.startHere = false; // PLAY starts with the open part, wherever it is in the form
    this.extra = false;    // the part plays one round more than the form says (see oneMore)
    this.fillHeld = false;
    this.fillUntil = 0;    // FILL tapped: the fill runs until this.pos reaches this step
    this.stepIndex = 0;
    this.nextTime = 0;
    this.pos = 0;          // steps since play, the LFO clock
    this.fillIndex = 0;    // which of the project's fill parts FILL plays
    this.evolved = false;  // GEN wrote a change into the part
    this.genHomes = new GenHomes(); // what tracks with GEN on drift around
    this.tied = [];        // per track: { note, until } of the last note, for slides
    // DJ mode (see model/dj.js): { next() -> project, picked() -> bool, soon() -> bool, waits() -> bool, started(plan), handover(project, plan) }.
    // Without a pick only the 'dj' play mode goes on to the next song. A picked one also comes in while
    // a song goes round, but never into a part that is held to be edited (waits).
    this.dj = null;
    this.mix = null;       // while a song mixes into the next: { plan, b, step, tied }
    this.midiOut = null;   // tracks that play on an external synth (see midi/out.js)
    this.ticker = makeTicker(20, () => { this.tick(); this.midiOut?.flush(this.engine); });
  }

  get project() { return this.store.project; }
  get engine() { return this.store.engine; }
  part(id = this.partId) { return this.project.parts.find((p) => p.id === id); }

  /** The tempo now: the project's, or the glide while DJ mode mixes two songs. */
  tempo() { return this.mix ? mixBpm(this.mix.plan, this.mix.step / 16) : this.project.bpm; }

  emit(type, detail) { this.dispatchEvent(new CustomEvent(type, { detail })); }

  play() {
    if (!this.engine?.ready) return false;
    if (this.playing) return true;
    if (!this.part()) this.partId = this.project.parts[0]?.id;
    if (this.songMode && this.project.song.length) {
      this.songIndex = Math.min(this.songIndex, this.project.song.length - 1);
      this.songRepeat = 0;
      const { song } = this.project;
      if (!this.startHere || song[this.songIndex].part === this.partId) this.partId = song[this.songIndex].part;
      else this.findOpen();
    }
    this.playing = true;
    this.stepIndex = 0;
    this.pos = 0;
    this.tied = [];
    this.nextTime = this.engine.now() + this.engine.latency + 0.05;
    this.engine.resetLfos(this.nextTime);
    this.startedAt = performance.now() + (this.engine.latency + 0.05) * 1000;
    this.emit('transport', { playing: true });
    this.emit('part', { partId: this.partId });
    this.tick();
    return true;
  }

  /** The place in the form of the open part. One that is not in the form plays before the slot the song was at. */
  findOpen() {
    const at = this.project.song.findIndex((e) => e.part === this.partId);
    this.slotGone = at < 0;
    if (at >= 0) this.songIndex = at;
  }

  stop() {
    this.playing = false;
    this.extra = false;
    this.slotGone = false;
    this.queued = null;
    this.queuedSong = null;
    this.fillUntil = 0;
    this.mix = null;
    this.engine?.panic();
    this.midiOut?.stop();
    this.emit('transport', { playing: false });
    this.emit('step', { partId: this.partId, step: -1 });
  }

  /**
   * Queue a part to start at the end of the current one (or now, when stopped). Queuing the part
   * that is playing starts it again from the top, also in song mode, where the chain would
   * otherwise move on. songIdx: the song chain entry to continue from, when one was picked.
   */
  cue(partId, songIdx = null) {
    if (!this.playing) {
      this.partId = partId;
      if (this.project.song[songIdx]?.part === partId) this.songIndex = songIdx;
      this.emit('part', { partId });
      return;
    }
    this.queued = partId;
    this.queuedSong = songIdx;
    this.emit('queue', { partId: this.queued });
  }

  /**
   * The part that plays has something new to hear: after this round it plays once more in full, whatever
   * the form says. A part picked to come next still comes, and a next song on its way in steps back.
   */
  oneMore() {
    if (!this.playing) return;
    this.cancelMix();
    this.extra = true;
  }

  /** The part you hear, or when stopped the one PLAY starts with. */
  heardPart() {
    const start = !this.playing && this.songMode && !this.startHere ? this.project.song[this.songIndex]?.part : null;
    return this.part(start ?? this.partId) ?? this.project.parts[0];
  }

  /** Takes back what was queued: the part that plays carries on. */
  unqueue() {
    this.queued = this.queuedSong = null;
    this.emit('queue', { partId: null });
  }

  /** Does the next song wait: a part is held, or there are changes it would take away? */
  get waits() { return this.held || !!this.dj?.waits?.(); }

  /** Is a next song asked for by hand? */
  get picked() { return !!this.dj?.picked?.(); }

  /** A picked song comes at the end of the form. A song without an order has none, so there it comes when this part ends; so does a diced one (soon). */
  get comesNow() { return !this.waits && this.picked && (!this.songMode || !!this.dj?.soon?.()); }

  /** How many more parts play before a picked song mixes in at the end of the form. */
  get partsLeft() { return this.songMode ? Math.max(0, this.project.song.length - 1 - this.songIndex) : 0; }

  /**
   * Changes the form (project.song) through `fn` and keeps the place in it: the slot that plays and
   * the one that is cued stay the same slots wherever they move. When the slot that plays is taken
   * out, its part finishes and the slot that moved up into its place comes next.
   */
  editForm(fn) {
    const before = this.project.song;
    const now = before[this.songIndex];
    const cued = this.queuedSong == null ? null : before[this.queuedSong];
    fn();
    const song = this.project.song;
    const at = now ? song.indexOf(now) : -1;
    // stopped at the top: PLAY still starts at the top, whatever slot is there now
    if (!this.playing && this.songIndex === 0) this.songRepeat = 0;
    else if (at >= 0) this.songIndex = at;
    else {
      if (now && this.playing && this.songMode) this.slotGone = true;
      this.songIndex = Math.max(0, Math.min(this.songIndex, this.slotGone ? song.length : song.length - 1));
      if (!this.slotGone) this.songRepeat = 0;
    }
    if (cued) {
      const i = song.indexOf(cued);
      this.queuedSong = i >= 0 ? i : null;
      if (i < 0) this.queued = null;
    }
  }

  /** After undo or redo: back onto the slot of the part that plays, the nearest one when there are several. */
  refindSlot() {
    if (!this.songMode || this.mix) return;
    const { song } = this.project;
    if (song[this.songIndex]?.part === this.partId) { this.slotGone = false; return; }
    const same = song.map((e, i) => i).filter((i) => song[i].part === this.partId);
    if (same.length) {
      this.songIndex = same.reduce((a, b) => (Math.abs(b - this.songIndex) < Math.abs(a - this.songIndex) ? b : a));
      this.slotGone = false;
    }
  }

  get songMode() { return this.playMode !== 'part'; }

  setPlayMode(mode, index) {
    const song = this.project.song;
    if (!['dj', 'song', 'part'].includes(mode)) throw new RangeError('Unknown play mode');
    if (!song.length) mode = 'part';
    if (mode === this.playMode && index == null) return;
    const wasChain = this.songMode;
    this.playMode = mode;
    // Drop a pending chain jump, but keep a part explicitly cued from the grid.
    if (mode === 'part' && this.queuedSong != null) {
      this.queued = this.queuedSong = null;
      this.emit('queue', { partId: null });
    }
    // Switching between DJ and SONG must preserve the current pass through a repeated part.
    if (index != null || !wasChain || !this.songMode) {
      this.slotGone = false;
      this.songIndex = Math.max(0, Math.min(index ?? this.songIndex, song.length - 1));
      this.songRepeat = 0;
      if (this.songMode) {
        if (index == null && song[this.songIndex]?.part !== this.partId) {
          this.songIndex = Math.max(0, song.findIndex(e => e.part === this.partId));
        }
        if (!this.playing && !this.startHere) {
          this.partId = song[this.songIndex].part;
          this.emit('part', { partId: this.partId });
        }
      }
    }
    this.emit('song', { on: this.songMode, index: this.songIndex, repeat: this.songRepeat });
  }

  tick() {
    if (!this.playing || !this.engine?.ready) return;
    const horizon = this.engine.now() + this.engine.latency;
    let guard = 0;
    while (this.nextTime < horizon && guard++ < 64) {
      let part = this.part();
      if (!part) { this.stop(); return; }
      if (this.stepIndex >= part.length) {
        this.advance();
        part = this.part();
        if (!part) { this.stop(); return; }
      }
      const dur = stepDuration(this.tempo());
      this.midiOut?.step(this.project.tracks, this.pos, this.nextTime, dur);
      this.scheduleStep(part, this.stepIndex, this.nextTime);
      if (this.mix) this.scheduleMix(this.nextTime);
      this.midiOut?.glide();
      this.stepIndex++;
      this.pos++;
      this.nextTime += dur;
      if (this.mix && this.mix.step >= this.mix.plan.bars * 16) this.handover();
    }
  }

  advance() {
    this.stepIndex = 0;
    const more = this.extra && !this.queued;
    this.extra = false;
    if (more) return;
    if (this.held && !this.queued && !this.mix) { // these rounds count: once let go, the song goes on to the next part
      if (this.songMode && !this.slotGone) this.songRepeat = Math.min(this.songRepeat + 1, (this.project.song[this.songIndex]?.repeat ?? 1) - 1);
      return;
    }
    const asked = this.comesNow && !this.queued && !this.mix;
    if (asked) this.startMix(this.partId);
    const gone = this.slotGone;
    const prevIdx = gone ? this.songIndex - 1 : this.songIndex;
    if (this.mix && !this.queued) {
      // A keeps looping the part it mixes out of until the mix is over
      this.partId = this.mix.plan.aPart;
    } else if (this.queued) {
      this.partId = this.queued;
      this.queued = null;
      if (this.songMode || this.queuedSong != null) { // PART keeps the place too, for when SONG goes on from here
        const song = this.project.song;
        // the entry that was picked; else the current one when it is this part; else its first entry
        let idx = song[this.queuedSong]?.part === this.partId ? this.queuedSong
          : song[this.songIndex]?.part === this.partId ? this.songIndex
            : song.findIndex((s) => s.part === this.partId);
        if (idx >= 0) { this.songIndex = idx; this.songRepeat = 0; this.slotGone = false; }
      }
      this.queuedSong = null;
    } else if (this.songMode && this.project.song.length) {
      const song = this.project.song;
      this.songRepeat++;
      if (gone) {
        this.slotGone = false;
        this.songRepeat = 0;
        this.songIndex %= song.length;
      } else if (this.songRepeat >= (song[this.songIndex]?.repeat ?? 1)) {
        this.songRepeat = 0;
        this.songIndex = (this.songIndex + 1) % song.length;
      }
      this.partId = song[this.songIndex].part;
      // DJ mode: reaching the last entry of the chain (or coming round to the top) starts the mix
      const last = song.length - 1;
      if ((this.playMode === 'dj' || this.picked) && this.dj && !this.mix && !this.waits && ((this.songIndex === last && prevIdx !== last) || (prevIdx === last && this.songIndex === 0))) this.startMix();
    }
    this.emit('queue', { partId: this.queued });
    const at = this.nextTime;
    this.later(at, () => {
      this.emit('part', { partId: this.partId });
      this.emit('song', { on: this.songMode, index: this.songIndex, repeat: this.songRepeat });
    });
  }

  /** The fill part FILL plays now: the project can mark several, fillIndex picks one. */
  fillPart() {
    const fills = fillParts(this.project);
    return fills.length ? fills[this.fillIndex % fills.length] : null;
  }

  /**
   * FILL was tapped rather than held: play the fill to the end of this bar, and through the next
   * one too when the bar is almost over, so a tap is always heard.
   */
  fillTap() {
    const left = 16 - (this.stepIndex % 16);
    this.fillUntil = this.pos + left + (left < 4 ? 16 : 0);
  }

  /** True when at least one track is armed to take its steps from the fill while FILL is held. */
  armed() { return this.project.tracks.some((t) => t.fillArm); }

  /** DJ mode: song A starts mixing into the next song, out of part `from` when that has a beat. */
  startMix(from = null) {
    const b = this.dj.next();
    if (!b?.parts?.length) return;
    const plan = planMix(this.project, b, from);
    this.mix = { plan, b, step: 0, tied: [] };
    this.partId = plan.aPart;
    this.dj.started?.(plan, b);
  }

  /** Ends a mix early: A just carries on, from the last place in its order of the part that plays. */
  cancelMix() {
    if (!this.mix) return;
    this.mix = null;
    const { song } = this.project;
    const at = song.findLastIndex((e) => e.part === this.partId);
    this.songIndex = at >= 0 ? at : Math.max(0, song.length - 1);
    this.songRepeat = 0;
  }

  /** How late every second step of a song comes, 0 to 1: its own swing, and what the SWING effect adds towards the most there is. */
  swing(project) {
    const own = project.swing ?? 0;
    return own + (1 - own) * this.swingUp;
  }

  /** Song B's step of the mix, on the same clock as A's. */
  scheduleMix(time) {
    const mix = this.mix;
    const { plan, b } = mix;
    const bar = mix.step / 16;
    const part = b.parts.find((p) => p.id === plan.bPart);
    const i = mix.step % part.length;
    const dur = stepDuration(this.tempo());
    const t = time + (i % 2 === 1 ? this.swing(b) * 0.5 * dur : 0);
    const msgs = [];
    const later = [];
    b.tracks.forEach((track, ti) => {
      if (track.mute) return;
      const shaped = shapeTrack(plan, 'b', ti, track, bar);
      if (!shaped) return;
      // B's LFOs are sampled per note: the engine's LFO slots belong to A until the handover
      this.playStep(part, i, shaped, ti, mix.tied, dur, t, { pos: this.pos, seed: ti, buses: {}, song: b }, msgs, later);
    });
    if (msgs.length) this.engine.bundle(t, msgs);
    for (const [at, m] of later) this.engine.bundle(at, m);
    mix.step++;
  }

  /** The mix is over: song B becomes the project and carries on from the entry after its mix part. */
  handover() {
    const { plan, b, tied } = this.mix;
    this.mix = null;
    this.dj.handover(b, plan); // replaces the project in place, so this.project is B from here on
    const song = this.project.song;
    this.slotGone = false;
    this.songIndex = song.length ? Math.min(plan.bNext, song.length - 1) : 0;
    this.songRepeat = 0;
    this.partId = song.length ? song[this.songIndex].part : this.project.parts[0].id;
    this.queued = null;
    this.queuedSong = null;
    this.stepIndex = 0;
    this.tied = tied;
    this.engine.resetLfos(this.nextTime);
    const at = this.nextTime;
    this.later(at, () => {
      this.emit('part', { partId: this.partId });
      this.emit('song', { on: this.songMode, index: this.songIndex, repeat: 0 });
    });
  }

  /** What a track plays at step i: the step there, or the next notes of an ARP chord that is held. False when it is silent. */
  playStep(part, i, track, ti, tied, dur, t, ctx, msgs, later) {
    const step = stepAt(part, ti, i);
    const arp = MACHINES[track.machine].pitched ? arpAt(part, ti, i) : null;
    if (!step && !arp) return false;
    if (step && (step.prob ?? 1) < 1 && Math.random() > step.prob) {
      if (arp) tied[ti] = { note: track.baseNote, until: -1, ...tied[ti], missed: step }; // the whole chord stays out
      return false;
    }
    if (!arp) { this.voices(track, ti, step, tied, dur, t, ctx, msgs, later); return true; }
    if (step) tied[ti] = { note: step.notes[0], len: step.len ?? 1, until: this.pos + (step.len ?? 1) };
    else if (tied[ti]?.missed === arp.step) return false;
    this.arpHits(track, arp, dur, t, ctx, msgs, later);
    return true;
  }

  /**
   * Messages for one step of one track: ties carry the note on, slides need a tie, retrigs split
   * the step. Shared by the playing song and the song DJ mode mixes in.
   */
  voices(track, ti, step, tied, dur, t, ctx, msgs, later) {
    const m = MACHINES[track.machine];
    if (m.pitched && !step.notes && tied[ti]) step = { ...step, notes: [tied[ti].note] };
    if (m.glide) {
      const last = tied[ti];
      // A slide needs a tie: the note before is at least two steps long and reaches this one.
      if (last && last.len >= 2 && last.until >= this.pos && step.notes?.length === 1) ctx.from = last.note;
    }
    if (m.pitched && step.notes?.length) tied[ti] = { note: step.notes[0], len: step.len ?? 1, until: this.pos + (step.len ?? 1) };
    const n = Math.max(1, Math.min(8, Math.round(step.retrig ?? 1)));
    if (this.midiOut?.plays(track)) {
      for (let k = 0; k < n; k++) this.midiOut.note(track, k ? { ...step, vel: (step.vel ?? 0.8) * 0.85 } : step, dur, t + (k * dur) / n, { ...ctx, lenScale: 1 / n });
      return;
    }
    if (n === 1) { msgs.push(...voiceMessages(track, step, dur, ctx)); return; }
    ctx.lenScale = 1 / n;
    for (let k = 0; k < n; k++) {
      const hit = voiceMessages(track, k ? { ...step, vel: (step.vel ?? 0.8) * 0.85 } : step, dur, k ? { ...ctx, from: null } : ctx);
      k ? later.push([t + (k * dur) / n, hit]) : msgs.push(...hit);
    }
  }

  /**
   * ARP: the notes of a chord one after another for as long as the step is held. Its own CUTOFF and PAN
   * slide to those of the ARP step that follows, so a sweep over many bars needs one value per chord.
   */
  arpHits(track, { step, k, next }, dur, t, ctx, msgs, later) {
    const notes = arpNotes(step, k, (n) => this.keyChord(n, track, ctx.song));
    ctx.from = null;
    ctx.lenScale = 1 / notes.length;
    notes.forEach((note, i) => {
      const locks = { ...step.locks };
      const x = (k + i / notes.length) / (step.len ?? 1);
      const { cutoff, pan } = next?.arp ? next.locks ?? {} : {};
      if (cutoff > 0 && locks.cutoff > 0) locks.cutoff *= (cutoff / locks.cutoff) ** x;
      if (pan != null && locks.pan != null) locks.pan += (pan - locks.pan) * x;
      const hit = { ...step, notes: [note], len: 1, locks };
      const at = t + (i * dur) / notes.length;
      if (this.midiOut?.plays(track)) this.midiOut.note(track, hit, dur, at, ctx);
      else if (i) later.push([at, voiceMessages(track, hit, dur, ctx)]);
      else msgs.push(...voiceMessages(track, hit, dur, ctx));
    });
  }

  /** The chord of the song's key on a note, for ARP on a single note. The key is worked out again once a bar. */
  keyChord(note, track, song = this.project) {
    const bar = Math.floor(this.pos / 16);
    if (this.key?.song !== song || this.key.bar !== bar || !this.playing) {
      this.key = { song, bar, root: keyOf(song)?.minor ?? pc(note), scale: SCALES[song.key?.scale]?.[1] };
    }
    const up = Math.round(track.mix?.transpose ?? 0); // the key is that of what is heard
    return chordOn(note + up, this.key.root, this.key.scale).map((n) => n - up);
  }

  scheduleStep(part, i, time) {
    const { project } = this;
    const dur = stepDuration(this.tempo());
    const swingOffset = i % 2 === 1 ? this.swing(project) * 0.5 * dur : 0;
    const t = time + swingOffset;
    const anySolo = project.tracks.some((tr) => tr.solo);
    // FILL: while it is held (or, after a tap, until the bar ends) tracks take their steps from the
    // fill part, in time with the bar. With F on some tracks only those do; with no F, all do.
    const filling = this.fillHeld || this.pos < this.fillUntil;
    const trackFill = filling ? this.fillPart() : null;
    const anyArmed = this.armed();
    const msgs = [];
    const later = []; // [time, messages] for retrigs inside the step
    const hits = [];
    project.tracks.forEach((track, ti) => {
      const src = trackFill && (track.fillArm || !anyArmed) && trackFill.id !== part.id ? trackFill : part;
      // GEN on: each time the track comes round it changes a little. The change is written into the
      // part as ordinary steps, so LOCK keeps what is there.
      if (track.gen?.on && src === part && this.pos > 0) {
        const tl = trackLen(part, ti);
        if (i % tl === 0) {
          const now = part.tracks[ti].slice(0, tl);
          const next = evolve(track, now, withKey(genOf(track), project, track), Math.random, this.genHomes.home(part, ti, now));
          if (next) {
            this.genHomes.wrote(part.id, ti, next);
            for (let k = 0; k < part.length; k++) part.tracks[ti][k] = k < tl ? next[k] : null;
            this.evolved = true;
          }
        }
      }
      if (track.mute || (anySolo && !track.solo)) return;
      // DJ mode: while mixing into the next song this track fades, hands over or morphs
      const mix = this.mix;
      const played = mix ? shapeTrack(mix.plan, 'a', ti, track, mix.step / 16, mix.b.tracks[mix.plan.kickB]) : track;
      if (!played) return;
      const hit = this.playStep(src, i, played, ti, this.tied, dur, t, { pos: this.pos, seed: ti, buses: this.lfoBuses(track, ti) }, msgs, later);
      if (hit) hits.push(ti);
    });
    this.engine.bundle(t, msgs);
    for (const [at, m] of later) this.engine.bundle(at, m);
    const partId = part.id;
    this.later(t, () => this.emit('step', { partId, step: i, hits }));
  }

  /** Runs fn when the engine's clock reaches `time`, for UI that follows the sound. */
  later(time, fn) {
    const delay = (time - this.engine.now()) * 1000;
    setTimeout(fn, Math.max(0, delay));
  }

  /** { control: bus } for this track's LFOs that run in the engine. */
  lfoBuses(track, ti) {
    const out = {};
    for (const slot of lfoSlots(track, 1)) out[slot.dest] = lfoBus(ti, slot.n);
    return out;
  }

  /** Plays one track now: for step keys and track pads while auditioning. */
  audition(ti, step = { vel: 0.8, len: 2 }) {
    if (!this.engine?.ready) return;
    const track = this.project.tracks[ti];
    const s = track.pitched && !step.notes ? { ...step, notes: [track.baseNote] } : step;
    const at = this.engine.now() + 0.03;
    const dur = stepDuration(this.project.bpm);
    if (s.arp && s.notes?.length && MACHINES[track.machine].pitched) {
      // an arpeggio: its first beat at most
      if (this.midiOut?.plays(track)) this.midiOut.follow(this.project.tracks);
      for (let k = 0; k < Math.min(4, s.len ?? 1); k++) {
        const msgs = [];
        const later = [];
        this.arpHits(track, { step: s, k }, dur, at + k * dur, { pos: this.pos, seed: ti, buses: this.lfoBuses(track, ti) }, msgs, later);
        if (msgs.length) this.engine.bundle(at + k * dur, msgs);
        for (const [t, m] of later) this.engine.bundle(t, m);
      }
      this.midiOut?.flush(this.engine);
    } else if (this.midiOut?.plays(track)) {
      this.midiOut.follow(this.project.tracks);
      this.midiOut.note(track, s, dur, at, { pos: this.pos, seed: ti });
      this.midiOut.flush(this.engine);
    } else this.engine.bundle(at, voiceMessages(track, s, dur, { pos: this.pos, seed: ti, buses: this.lfoBuses(track, ti) }));
    this.emit('audition', { track: ti });
  }
}
