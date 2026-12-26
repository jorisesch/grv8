// The four modes, as on the hardware: SET, SONG, PART and TRACK. The mode decides what the screen
// lists, what the sixteen keys play, what goes round, and what SAVE keeps:
//
//          screen                      keys                   plays
//   SET    the songs of the set        play a song next       the set, round and round
//   SONG   the fills, then the parts   play a part next       the set, from this song on
//          in their order, then the
//          next song, only to look at
//   PART   the tracks of the part      open a track           this part
//   TRACK  one track, sixteen steps    the steps              this part
//          at a time, large
//
// The kit belongs to the song, and so do the tracks: every part has the same ones, some of them
// empty. So the kit is picked in SONG, beside the name, and shows under SONG in every mode.
// FILL and the four strips with an effect each are there in every mode.
// Everything on the screen is a list from top to bottom, except the beats.

import { h } from './dom.js';
import { MENU_MS, bindDrag, eatClick } from './drag.js';
import { fillParts, trackLen } from '../model/project.js';
import { kitName } from '../model/presets.js';
import { infinityLabel } from '../model/songs-infinity.js';

/** Pages of the whole song: SONG shows them in place of its parts. */
export const SONG_PAGES = ['levels', 'mst'];
export const MODES = ['set', 'song', 'part', 'track'];
/** What the sequencer does in each mode: mix through the set, or repeat the part. */
export const KEYS = 16;
const BANKS = 4;

const TITLES = {
  set: 'The songs of the set, in order. PLAY goes through all of them and starts again (Z)',
  song: 'The parts of this song and the order they play in. PLAY goes through them and on to the next song of the set (X)',
  part: 'The tracks of one part. PLAY repeats the part (C)',
  track: 'One track: its steps and its sound. PLAY repeats the part (V)',
};

export const songName = (p) => (p.infinity ? infinityLabel(p.infinity) : p.name);
const bars = (part) => (part.length % 16 ? `${part.length} STEPS` : `${part.length / 16} BAR${part.length > 16 ? 'S' : ''}`);

export class Modes {
  constructor(app) {
    this.app = app;
    this.bank = { set: 0, song: 0, part: 0, fill: 0 };
    this.fillPresses = new Map(); // pointer -> index of the fill its key holds
    this.build();
  }

  get seq() { return this.app.seq; }
  get project() { return this.app.project; }
  get mode() { return this.app.shown; }

  /** What the sixteen keys stand for: the mode, or tracks for as long as TRACK is held, fills while FILL is. */
  get keysFor() { return this.peek?.keys ?? this.mode; }

  // ------------------------------------------------------------------ layout

  build() {
    const { app } = this;
    this.modeBtns = Object.fromEntries(MODES.map((mode) => {
      const value = h('b');
      const el = h('button.mode', { title: TITLES[mode], dataset: { mode }, on: mode === 'track' ? {} : { click: () => this.pressMode(mode) } }, h('span', mode.toUpperCase()), value, mode === 'song' ? this.kitLine = h('small') : null);
      return [mode, { el, value }];
    }));
    this.bindTrackKey(this.modeBtns.track.el);
    this.bindFillKey(app.fillBtn);
    this.rail = h('nav.rail', { 'aria-label': 'Mode' }, ...MODES.map((m) => this.modeBtns[m].el));

    // the line over the list: what this is (press it for another one), and what can be done with it
    this.parts = []; // elements that belong to some modes only
    const on = (modes, el) => { this.parts.push({ modes: modes.split(' '), el }); return el; };
    const choose = (title, click) => {
      const value = h('b');
      return { value, el: h('button.choose', { title, on: { click } }, value) };
    };
    const key = (label, title, click) => h('button.head-key.edit', { title, on: { click } }, label);
    this.set = choose('Play another set', () => app.pickSet());
    this.song = choose('Open another song', () => app.pickSong());
    const kitText = h('b');
    this.kit = { value: kitText, el: h('button.choose.kit', { title: 'The sounds of this song, the same in every part. Swap them all for another kit; the patterns stay', on: { click: () => app.pickKit() } }, h('small', 'KIT'), kitText) };
    this.part = choose('Go to another part of this song', () => app.pickPart());
    this.track = choose('Go to another track', () => app.pickTrack());
    const beside = (label, title, by) => h('button.head-key', { title, 'aria-label': title, on: { click: () => app.stepTrack(by) } }, label);
    this.trackSeg = h('div.seg.beside', { role: 'group', 'aria-label': 'Track before or after' }, beside('‹', 'The track before', -1), beside('›', 'The track after', 1));
    const more = (mode, title) => {
      const el = on(mode, key('MORE', title, () => app.pickMore(mode)));
      el.classList.add('more');
      return el;
    };
    // the steps as a grid or as text; GEN on or its pattern locked
    const either = (label, ...choices) => h('div.seg', { role: 'group', 'aria-label': label }, ...choices);
    this.grid = h('button.head-key', { title: 'Steps as a picture (Tab)', on: { click: () => app.setEntry('grid') } }, 'GRID');
    this.text = h('button.head-key', { title: 'Steps as text (Tab)', on: { click: () => app.setEntry('text') } }, 'TEXT');
    this.entrySeg = either('How to write steps', this.grid, this.text);
    this.genOn = h('button.head-key.gen', { title: 'This track changes a little every time it loops', on: { click: () => app.genOn() } }, 'GEN ON');
    this.genLock = h('button.head-key', { title: 'Keep the pattern playing now', on: { click: () => app.genLock() } }, 'LOCK');
    this.genSeg = either('Let this track change by itself', this.genOn, this.genLock);
    this.master = on('song', key('MASTER', 'The sound of the whole song: volume, pumping, reverb, delay, filters (Y)', () => app.toggleSongPage('mst')));
    this.levels = on('song', key('LEVELS', 'How loud every track is, side by side. The same in every part', () => app.toggleSongPage('levels')));
    for (const el of [this.levels, this.master]) el.classList.add('master');
    // a song with more than eight tracks: the first eight or the rest
    this.banks = ['1-8', '9-16'].map((name, i) => h('button.head-key', { title: `Tracks ${name}`, on: { click: () => app.setLevelBank(i) } }, name));
    this.bankSeg = either('Which tracks', ...this.banks);
    // a solo or a mute is easy to forget: it shows in every mode, and one tap ends it
    // what keeps the part going round: EDIT LOCK counts down, a tap makes it a PART LOCK, another ends that
    this.lock = h('button.lock', { hidden: true, on: { click: () => app.togglePartLock() } });
    this.quiet = h('button.quiet', { hidden: true, on: { click: () => app.endQuiet() } });
    this.dice = on('song', key('NEW SONG', 'A whole song at random: style, key, tempo, sounds and parts. While a song plays, it mixes in when this part ends', async () => { await app.diceSong(); this.newDie.innerHTML = this.dieFace(); }));
    this.dice.prepend(this.newDie = h('span.die', { 'aria-hidden': 'true' }));
    this.newDie.innerHTML = this.dieFace(5);
    this.dice.classList.add('dice');
    this.head = h('header.scr-head',
      on('set', this.set.el), on('song', this.song.el), on('song', this.kit.el), on('part', this.part.el), on('track', this.trackSeg), on('track', this.track.el),
      on('track', app.machineBtn), on('track', app.presetBtn),
      this.entrySeg, app.lenBox, this.genSeg, h('span.break'),
      h('span.grow'),
      this.bankSeg, this.levels, this.master,
      this.dice,
      on('song', key('FORM', 'Put the parts in a ready-made order', () => app.pickForm())),
      more('set', 'New set, copy, rename, delete'), more('song', 'New song, rename, swing, files'),
      more('part', 'Copy, rename, make it a fill, clear, delete'), more('track', 'Pattern tools, copy, rename, delete, source'));

    this.setList = h('div.list.set-list', { role: 'group', 'aria-label': 'Songs of the set' });
    this.partList = h('div.list.part-list', { role: 'group', 'aria-label': 'Parts of the song' });
    const body = h('div.scr-body',
      on('set', this.setList),
      this.partList, app.trackList, app.display);
    this.status = h('div.scr-status', { role: 'status' });
    // one more of what the list holds, always in the same place under it
    const add = (mode, label, title, click) => on(mode, h('button.add.edit', { title, on: { click } }, label));
    this.addPart = add('song', '+ ADD PART', 'A new part, one to repeat, or a copy', () => app.addPart());
    this.fillRow = h('div.fill-row', { role: 'group', 'aria-label': 'Fills' });
    this.screen = h('main.scr', this.head, this.fillRow, body,
      add('set', '+ ADD SONG', 'Put songs into this set', () => app.addSongsToSet()),
      this.addPart,
      add('part', '+ ADD TRACK', 'Add a track to this song. Every part gets it, empty until you write it', () => app.addTrack()),
      h('div.scr-foot', this.status, this.lock, this.quiet), app.dials);
    // the eight knobs, right under their names on the screen, and in TRACK the keys that say what they turn
    this.desk = h('div.desk', this.screen, app.encoders, this.keyRow = h('div.key-row', app.pageList));
    bindDrag(app, {
      list: this.setList,
      what: (i) => { const s = app.setAt()?.set.slots[i]; return s && { name: s.song.name, color: 'var(--accent)', ref: s.k }; },
      land: (k, gap) => app.moveSetSlot(k, gap),
      out: (k) => app.removeSetSlot(k),
    });
    const entryOf = (ref) => this.entries().find((e) => (e.slot ?? e.part?.id) === ref);
    bindDrag(app, {
      list: this.partList,
      rows: '.row.slot', // what is not in the order stays below it
      what: (i) => { const e = this.entries()[i]; return e && { name: e.name, color: e.part?.color, ref: e.slot ?? e.part.id, only: !e.slot }; },
      // the song can have changed under the finger
      land: (ref, gap, name) => {
        const from = this.project.song.indexOf(ref);
        if (from >= 0) app.moveSlotTo(from, gap);
        else if (this.project.parts.some((p) => p.id === ref)) { app.addSlotAt(ref, gap); app.say(`${name} ADDED AS NUMBER ${gap + 1}`); }
      },
      out: (ref) => app.deleteEntry(entryOf(ref)),
      hold: (ref) => app.pickEntry(entryOf(ref)),
    });

    // right of the screen, like the modes on the left
    this.saves = h('b'); // what SAVE keeps
    this.save = h('button.deck-key', { title: 'Keep what you changed on this device', on: { click: () => app.save() } }, h('span', 'SAVE'), this.saves);
    this.undo = h('button.deck-key', { title: 'Take back the last change (Ctrl/Cmd+Z)', on: { click: () => app.undo() } }, h('span', 'UNDO'));
    this.deck = h('div.deck', { role: 'group', 'aria-label': 'Play, stop, save and undo' }, this.save, this.undo);
    this.under = h('div.under'); // on a phone, everything to press while playing

    // the hot controls on the whole mix
    this.faders = app.strips.map((_, i) => this.fader(i));
    this.renderStrips();
    this.knobRow = h('section.knob-row', h('div.faders', ...this.faders.map((f) => f.el)));

    this.pads = Array.from({ length: KEYS }, (_, k) => {
      const name = h('b');
      const state = h('small');
      const el = h('button.pad', { dataset: { k } }, h('span.pad-num'), name, state);
      this.hold(el, (id) => this.padDown(k, id), (id) => this.fillUp(id));
      // a press from the keyboard or a screen reader has no pointer
      el.addEventListener('click', (e) => { if (!e.detail) { this.padDown(k, 'click'); setTimeout(() => this.fillUp('click'), 60); } });
      return { el, name, state, num: el.firstChild };
    });
    new ResizeObserver(() => this.pads.forEach(({ el, name }) => this.fitName(el, name))).observe(this.pads[0].el);
    this.keyHint = h('div.key-hint');
    this.keys = h('footer.keys',
      this.padBox = h('div.pads', ...[0, 1, 2, 3].map((g) => h('div.step-group', ...this.pads.slice(g * 4, g * 4 + 4).map((p) => p.el)))),
      this.padFoot = h('div.key-foot', this.keyHint),
      app.steps);

    this.el = h('div.panel', this.rail, app.side, this.desk, this.deck, this.under, this.knobRow, app.stepPages, this.keys);
    this.arrange();
    window.addEventListener('blur', () => { this.release(); app.dropHot(); this.fillKeyUp(); if (this.peek) this.endPeek(); });
  }

  /** A mode key. A phone has the names only there, so pressing the lit one opens the list of its sets, songs or parts. */
  pressMode(mode) {
    const { app } = this;
    if (!app.phone && mode === this.mode && app.inPart) app.togglePartLock();
    else if (!app.phone || mode !== this.mode) app.setMode(mode);
    else if (mode === 'set') app.pickSet();
    else if (mode === 'song') app.pickSong();
    else app.pickPart();
  }

  /** STOP, PLAY, tempo and FILL: round the screen, or in one row on a phone. */
  arrange() {
    const { app } = this;
    if (app.phone) this.under.append(app.stopBtn, app.playBtn, app.bpmEl, app.fillBtn);
    else {
      this.deck.prepend(app.playBtn, app.stopBtn);
      this.keyRow.append(app.fillBtn);
      this.el.append(app.bpmEl);
    }
  }

  /** A key that works while it is held, also with several fingers. */
  hold(el, down, up) {
    el.addEventListener('pointerdown', (e) => { if (e.button) return; el.setPointerCapture(e.pointerId); down(e.pointerId); });
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(type, (e) => up(e.pointerId));
    el.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  /**
   * Strip i as a wide fader for the effect it has. It moves with the finger and never jumps to it;
   * let go, it slides back.
   * A tap on its name opens the list of effects; a slide may start there too.
   */
  fader(i) {
    const { app } = this;
    const bar = h('i');
    const text = h('b');
    const name = h('span');
    const el = h('div.fader', { tabindex: '0', role: 'slider', 'aria-valuemin': '0', 'aria-valuemax': '100' }, bar, name, text);
    const f = { el, bar, text, name, get spec() { return app.hotSpecs[i]; } };
    let from = null;
    let slid = false;
    const list = () => { from = null; app.releaseHot(f.spec.key); app.pickEffect(i); };
    // a new finger takes over from one that was never seen to leave
    el.addEventListener('pointerdown', (e) => {
      el.setPointerCapture(e.pointerId);
      const { spec } = f;
      slid = false;
      from = { id: e.pointerId, x: e.clientX, unit: app.hot[spec.key], spec };
    });
    el.addEventListener('pointermove', (e) => {
      if (e.pointerId !== from?.id) return;
      // a finger that taps rolls a few pixels; the slide starts after them, from where it then is
      if (!slid && Math.abs(e.clientX - from.x) > (e.pointerType === 'mouse' ? 3 : 8)) { slid = true; from.x = e.clientX; }
      if (slid) {
        app.setHot(from.spec.key, Math.min(1, Math.max(0, from.unit + (e.clientX - from.x) / el.clientWidth)));
        if (!from.spec.plays || this.seq.playing) app.say(`${from.spec.label} ${app.hotText(from.spec)}`, false, 900); // a real strip has no words on it: the screen says it
      }
    });
    const end = (e) => {
      if (e.pointerId !== from?.id) return;
      const { spec } = from;
      from = null;
      app.releaseHot(spec.key);
    };
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(type, end);
    // on click, not on pointerup: then the tap is over, and cannot press what the list puts under the finger
    el.addEventListener('click', (e) => { if (!slid && e.clientX < name.getBoundingClientRect().right + 16) list(); });
    el.addEventListener('contextmenu', (e) => { e.preventDefault(); if (e.pointerType !== 'touch') list(); });
    el.addEventListener('keydown', (e) => {
      const { spec } = f;
      if (e.key === 'Enter') { e.preventDefault(); list(); return; }
      const d = { ArrowLeft: -0.05, ArrowRight: 0.05 }[e.key];
      if (!d) return;
      e.preventDefault();
      app.setHot(spec.key, Math.min(1, Math.max(0, app.hot[spec.key] + d)));
    });
    el.addEventListener('blur', () => { if (!from) app.releaseHot(f.spec.key); });
    return f;
  }

  /** The names on the strips. */
  renderStrips() {
    for (const { el, name, spec } of this.faders) {
      name.textContent = spec.label;
      el.title = `${spec.title} Tap the name for another effect.`;
      el.setAttribute('aria-label', spec.label);
      el.classList.toggle('bipolar', !!spec.bipolar);
    }
  }

  // ------------------------------------------------------------------ the sixteen keys

  /**
   * The parts as SONG lists them: the order, where a part can be in several places, then what only
   * its key plays. The sixteen keys follow this list, number by number. The fills have a row of their own.
   */
  entries() {
    const { parts, song, fills = [] } = this.project;
    const order = song.map((slot, at) => {
      const part = parts.find((p) => p.id === slot.part);
      const first = song.findIndex((e) => e.part === slot.part);
      return { slot, at, part, name: part?.name ?? '??', repeats: first < at ? first : -1 };
    });
    const spare = parts.filter((p) => !fills.includes(p.id) && !song.some((e) => e.part === p.id));
    return [...order, ...spare.map((part) => ({ part, name: part.name }))];
  }

  fillEntries() { return fillParts(this.project).map((part) => ({ part, name: part.name, fill: true })); }

  /** What the keys stand for in this mode, all banks together. */
  keyed() {
    const { keysFor } = this;
    if (keysFor === 'set') return this.app.setAt()?.set.slots ?? [];
    if (keysFor === 'fill') return fillParts(this.project);
    return keysFor === 'song' ? this.entries() : keysFor === 'part' ? this.project.tracks : [];
  }

  /** How many of the four section keys have something for the sixteen keys. */
  bankCount() { return Math.min(BANKS, Math.max(1, Math.ceil(this.keyed().length / KEYS))); }

  pickBank(b) { this.bank[this.mode] = b; this.renderPads(); }

  /** The bank with the song or the part you hear, or -1. */
  heardBank() {
    const i = this.mode === 'set' ? (this.app.setAt()?.gone ? -1 : this.app.setAt()?.i ?? -1) : this.nowAt();
    const at = this.mode === 'song' && i >= 0 ? this.entries().findIndex((e) => e.slot && e.at === i) : i;
    return at < 0 ? -1 : Math.min(BANKS - 1, Math.floor(at / KEYS));
  }

  /** The running light on the sixteen keys, one step after another, in every mode. */
  renderRun(k) { this.pads.forEach(({ el }, i) => el.classList.toggle('run', i === k)); }

  /** The place in keyed() of key k. */
  at(k) { return this.bank[this.keysFor] * KEYS + k; }

  padDown(k, pointer) {
    const item = this.keyed()[this.at(k)];
    if (!item) return;
    if (this.peek) {
      this.peek.on.add(pointer);
      this.peek.used = true;
      if (this.peek.keys === 'fill') this.playFill(this.at(k));
      else this.app.openTrack(this.at(k));
    }
    else if (this.mode === 'set') this.app.playSlot(item.k);
    else if (this.mode === 'part') { this.app.selectTrack(this.at(k), true); this.opening = pointer; }
    else this.partDown(item, pointer);
  }

  /**
   * TRACK, tapped: that mode. Held: the sixteen keys pick a track, whatever they did before, and TRACK
   * opens it; they pick another for as long as TRACK is down.
   */
  bindTrackKey(el) {
    let timer = null;
    let at = 0;
    el.addEventListener('pointerdown', (e) => {
      if (e.button || this.app.phone || this.peek) return;
      el.setPointerCapture(e.pointerId);
      at = performance.now();
      timer = setTimeout(() => this.startPeek('part'), 160);
    });
    const up = (e) => {
      clearTimeout(timer);
      timer = null;
      if (e.type === 'pointerup' && at && !this.peek?.used && performance.now() - at < 600) this.pressMode('track');
      at = 0;
      if (this.peek?.keys !== 'part' || !this.peek.held) return;
      this.peek.held = false;
      if (!this.peek.on.size) this.endPeek(); // or once the finger is off the other key
    };
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(type, up);
    el.addEventListener('contextmenu', (e) => e.preventDefault());
    el.addEventListener('click', (e) => { if (!e.detail) this.pressMode('track'); }); // from the keyboard
  }

  /** Key k of the fills: that one plays, now and at every FILL after it. */
  playFill(k) {
    this.seq.fillIndex = k;
    if (this.seq.playing) this.app.fillOn();
    else this.app.say(`FILL IS ${this.seq.fillPart().name} NOW`);
    this.renderPads();
  }

  /**
   * FILL, tapped: the fill picked last, to the end of the bar. Held: for as long as it is down, and the
   * sixteen keys are the fills of the song, so another one can take over.
   */
  bindFillKey(el) {
    this.hold(el, () => this.fillKeyDown(), () => this.fillKeyUp());
  }

  fillKeyDown() {
    if (this.fillKey) return;
    this.fillKey = true;
    this.app.fillOn();
    this.fillTimer = setTimeout(() => { if (fillParts(this.project).length) this.startPeek('fill'); }, 160);
  }

  fillKeyUp() {
    if (!this.fillKey) return;
    this.fillKey = false;
    clearTimeout(this.fillTimer);
    if (this.peek?.keys === 'fill') {
      this.peek.held = false;
      if (this.peek.on.size) return; // the fill ends when the other finger goes too
      this.endPeek();
    }
    this.app.fillOff();
  }

  startPeek(keys) {
    if (this.peek || this.app.phone) return;
    this.peek = { keys, held: true, used: false, on: new Set() };
    this.showKeys();
  }

  endPeek() {
    // after the click that follows this press, or it would land on a step
    setTimeout(() => { this.peek = null; this.showKeys(); });
  }

  /** The sixteen keys as steps, or as songs, parts or tracks. */
  showKeys() {
    const steps = this.keysFor === 'track';
    this.padBox.hidden = steps;
    this.padFoot.hidden = steps;
    this.app.steps.hidden = !steps;
    this.modeBtns.track.el.classList.toggle('held', this.peek?.keys === 'part');
    this.renderPads();
    this.app.renderStepPages();
  }

  /** A part's key: a fill plays at once for as long as it is held, any other part comes next. */
  partDown(entry, pointer) {
    if (entry.slot) { this.tapSlot(entry); return; }
    const fill = entry.fill ? fillParts(this.project).indexOf(entry.part) : -1;
    if (fill < 0 || !this.seq.playing) { this.tapPart(entry.part.id); return; }
    this.fillPresses.set(pointer, fill);
    this.seq.fillIndex = fill;
    this.app.fillOn();
    this.renderHeld();
  }

  fillUp(pointer) {
    if (this.peek?.on.delete(pointer)) { if (!this.peek.held) { if (this.peek.keys === 'fill') this.app.fillOff(); this.endPeek(); } return; }
    // the steps come up once the finger is off the key, or it would be on one of them
    if (this.opening === pointer) { this.opening = null; setTimeout(() => this.app.openTrack(this.app.track, false)); return; }
    if (!this.fillPresses.delete(pointer)) return;
    const left = [...this.fillPresses.values()];
    if (left.length) this.seq.fillIndex = left.at(-1); // another finger still holds a fill
    else this.app.fillOff();
    this.renderHeld();
  }

  /** That place in the order comes next, and the song goes on from there. The same key again takes it back. */
  tapSlot({ at, name }) {
    const { seq, app } = this;
    if (this.leaving()) return;
    if (seq.playing && seq.queuedSong === at) { this.stay(); return; }
    const again = seq.playing && this.nowAt() === at;
    app.jumpSong(at);
    if (again) app.say(`${name} PLAYS AGAIN`);
  }

  /** The same for a part that is not in the order: a fill while stopped, or one left out. */
  tapPart(id) {
    if (this.leaving()) return;
    if (this.seq.playing && this.seq.queued === id) this.stay();
    else this.app.cuePart(id);
  }

  /** Is this song on its way out? Then its parts are no longer picked. */
  leaving() {
    if (this.seq.mix) this.app.say(`${songName(this.seq.mix.b)} IS MIXING IN: WAIT UNTIL IT IS THERE`, true);
    return !!this.seq.mix;
  }

  stay() {
    const { seq, app, project } = this;
    seq.unqueue();
    seq.refindSlot();
    app.say(`STAYING IN ${project.parts.find((p) => p.id === seq.partId)?.name}`);
  }

  /** The place in the order that plays, or is open; -1 when it is none of them. */
  nowAt() {
    const { seq, project } = this;
    if (seq.mix) return project.song.findLastIndex((e) => e.part === seq.partId); // it goes round under the mix
    return seq.songMode && !seq.slotGone && project.song[seq.songIndex]?.part === seq.partId ? seq.songIndex : -1;
  }

  /** Lets go of a held fill. The strips let go by themselves. */
  release() {
    if (this.fillPresses.size) { this.fillPresses.clear(); this.app.fillOff(); }
  }

  // ------------------------------------------------------------------ rendering

  /** Rebuilds the children of `box` only when `key` changes, so nothing goes away under a finger. */
  rebuild(box, key, make) {
    if (box.dataset.key === key) return;
    box.dataset.key = key;
    box.replaceChildren(...make());
  }

  /** The mode changed, or the window did: shows what belongs to it. */
  renderMode() {
    const { mode } = this;
    this.app.device.dataset.mode = mode;
    for (const { modes, el } of this.parts) el.hidden = !modes.includes(mode);
    for (const m of MODES) {
      this.modeBtns[m].el.classList.toggle('on', m === mode);
      this.modeBtns[m].el.setAttribute('aria-pressed', String(m === mode));
    }
    this.showKeys();
    this.layout();
    this.saves.textContent = mode === 'track' ? 'PART' : mode.toUpperCase();
    this.render();
  }

  /** What the screen shows can also depend on the page (MASTER in SONG) and on GRID or TEXT. */
  layout() {
    const { app, mode } = this;
    const text = app.view === 'code';
    const page = mode === 'song' && SONG_PAGES.includes(app.page) ? app.page : null;
    const steps = mode === 'track' && app.page === 'trig' && app.view !== 'synth';
    this.partList.hidden = mode !== 'song' || !!page;
    this.addPart.hidden = this.partList.hidden;
    this.fillRow.hidden = this.partList.hidden;
    app.trackList.hidden = mode !== 'part' || text;
    app.display.hidden = !(mode === 'track' || page || (mode === 'part' && text));
    app.encoders.hidden = !(mode === 'track' || page) || app.view === 'synth';
    app.dials.hidden = app.encoders.hidden;
    this.bankSeg.hidden = page !== 'levels' || this.project.tracks.length <= 8;
    this.banks.forEach((el, i) => el.classList.toggle('on', i === app.levelBank));
    this.entrySeg.hidden = app.phone || !(mode === 'part' || steps);
    app.lenBox.hidden = !steps;
    this.genSeg.hidden = !(mode === 'track' && app.page === 'gen' && app.view !== 'synth');
    this.grid.classList.toggle('on', !text);
    this.text.classList.toggle('on', text);
    this.levels.classList.toggle('on', page === 'levels');
    this.master.classList.toggle('on', page === 'mst');
  }

  /** SAVE flashes for as long as something is not saved, and UNDO is dim when there is nothing to take back. */
  renderSave() {
    const { app, mode } = this;
    this.save.classList.toggle('unsaved', app.unsaved || (mode === 'set' && !!app.setAt()?.set.unsaved));
    this.undo.classList.toggle('spent', !app.canUndo);
  }

  render() {
    const { app, project } = this;
    this.renderSave();
    const quiet = app.quiet();
    this.quiet.hidden = !quiet;
    this.quiet.classList.toggle('solo', quiet?.key === 'solo');
    this.quiet.textContent = quiet ? `${quiet.text} ×` : '';
    this.quiet.title = quiet ? `${quiet.names}. Tap: every track plays again` : '';
    const at = app.setAt();
    const part = app.editPart();
    const track = app.curTrack();
    this.modeBtns.set.value.textContent = at?.set.name ?? '';
    this.modeBtns.song.value.textContent = songName(project);
    this.modeBtns.part.value.textContent = part?.name ?? '';
    this.modeBtns.track.value.textContent = track?.name ?? '';
    this.set.value.textContent = at?.set.name ?? '';
    this.song.value.textContent = songName(project);
    this.kit.value.textContent = kitName(project);
    this.kitLine.textContent = `KIT ${kitName(project)}`;
    this.part.value.textContent = part?.name ?? '';
    this.track.value.textContent = track?.name ?? '';
    const gen = !!track?.gen?.on;
    this.genOn.classList.toggle('on', gen);
    this.genLock.classList.toggle('on', !gen);
    this.genLock.textContent = gen ? 'LOCK' : 'LOCKED';
    this.renderLists();
    this.renderPads();
    this.renderHot();
    this.renderStatus();
  }

  renderLists() {
    if (this.app.dragging) return; // the dragged row has to stay in the page; drawn when it is let go
    if (this.mode === 'set') this.renderSet();
    if (this.mode === 'song') { this.renderFills(); this.renderParts(); }
  }

  /** A row of a list: a wide button to play it, then smaller ones. */
  row(main, num, name, detail, color, ...more) {
    return h('div.row', { style: { '--part': color } },
      h('button.row-main', main, h('span.row-num', String(num)), h('b', name), h('small.row-detail', detail), h('small.row-state')), ...more);
  }

  renderSet() {
    const { app, seq } = this;
    const at = app.setAt();
    const slots = at?.set.slots ?? [];
    this.rebuild(this.setList, JSON.stringify(slots.map((s) => [s.k, s.song.name, s.song.changed])), () => (slots.length
      ? slots.map((s, i) => this.row(
        { title: 'This song comes next. Drag it to change the order', on: { click: () => app.playSlot(s.k) } },
        i + 1, s.song.name, s.song.changed ? `CHANGED BY YOU · ${s.song.style}` : s.song.style, 'var(--faint)',
        h('button.row-x.edit', { title: `Take ${s.song.name} out of the set`, 'aria-label': `Take ${s.song.name} out of the set`, on: { click: () => app.removeSetSlot(s.k) } }, '×'),
        h('span.grip.edit', { title: 'Drag to move' }, '≡')))
      : [h('div.empty', 'No songs in this set yet. Press + ADD SONG.')]));
    const next = app.nextUp()?.place;
    const { mix } = seq;
    slots.forEach((s, i) => {
      const el = this.setList.children[i];
      const cur = !at.gone && i === at.i;
      const up = next?.set === at.set.id && next.k === s.k && (!cur || slots.length === 1);
      el.classList.toggle('current', cur);
      el.classList.toggle('queued', up && seq.playing && (!!mix || app.cue === s.k));
      el.querySelector('.row-state').textContent = up && mix ? `MIXING IN ${Math.min(mix.plan.bars, Math.floor(mix.step / 16) + 1)}/${mix.plan.bars}`
        : cur ? (seq.playing ? 'PLAYING' : 'OPEN') : up ? (seq.playing && seq.comesNow ? 'NEXT, WHEN THE PART ENDS' : 'NEXT') : '';
    });
    app.follow(this.setList, at?.set.id, at?.i);
  }

  renderParts() {
    const { app, seq, project } = this;
    const all = this.entries();
    const ahead = app.nextSong();
    const key = all.map((e) => [e.slot ? 1 : 0, e.name, e.part?.id, e.part?.color, e.part?.length]);
    this.rebuild(this.partList, JSON.stringify([key, ahead]), () => {
      const made = all.map((e, i) => {
        const { part, name, slot } = e;
        const long = part ? bars(part) : '';
        const el = this.row({
          title: 'This part comes next, and the song goes on from there. Drag it to move it. Hold it to repeat, copy or delete it',
          on: { click: () => this.partDown(this.entries()[i], 'row') },
        }, i + 1, name, e.repeats >= 0 ? `REPEAT OF ${e.repeats + 1}` : long, part?.color ?? '#555',
        this.partDie(part),
        slot && h('button.row-rep', { title: 'How many times in a row it plays', on: { click: () => app.cycleRepeat(e.at) } }),
        h('button.row-x.edit', { title: `Delete ${name}`, 'aria-label': `Delete ${name}`, on: { click: () => app.deleteEntry(this.entries()[i]) } }, '×'),
        h('span.grip.edit', { title: 'Drag to move' }, '≡'));
        el.classList.toggle('slot', !!slot);
        return el;
      });
      const spare = all.findIndex((e) => !e.slot);
      if (spare >= 0) made.splice(spare, 0, h('h2.divide', 'NOT IN THE ORDER', h('small', 'PLAYS FROM ITS KEY, OR DRAG IT UP')));
      return ahead ? [...made, this.aheadBox(ahead)] : made;
    });
    const now = this.nowAt();
    const open = now < 0 ? app.editPart()?.id : null;
    const rows = this.partRows();
    all.forEach((e, i) => {
      const el = rows[i];
      const next = seq.playing && (e.slot ? seq.queuedSong === e.at : seq.queuedSong == null && seq.queued === e.part.id);
      const cur = e.slot ? e.at === now : e.part.id === open;
      el.classList.toggle('current', cur);
      el.classList.toggle('queued', next);
      el.querySelector('.row-state').textContent = next ? 'NEXT' : '';
      if (e.slot) el.querySelector('.row-rep').textContent = cur && seq.playing && !seq.mix ? `${seq.songRepeat + 1}/${e.slot.repeat}` : `×${e.slot.repeat}`;
    });
    const { mix } = seq;
    const state = this.partList.querySelector('.ahead-state');
    if (state) state.textContent = mix ? `MIXING IN ${Math.min(mix.plan.bars, Math.floor(mix.step / 16) + 1)}/${mix.plan.bars}` : '';
    app.follow(this.partList, project, now);
    this.renderHeld();
  }

  /** The die on a part. */
  partDie(part) {
    if (!part) return null;
    const el = h('button.row-die.edit', { title: `New steps for every track of ${part.name}, in key and in time. UNDO brings the old ones back. D rolls the part you hear`, 'aria-label': `Dice for ${part.name}`, on: { click: () => { this.app.dicePart(this.project.parts.find((p) => p.id === part.id)); el.firstChild.innerHTML = this.dieFace(); } } }, h('span.die'));
    el.firstChild.innerHTML = this.dieFace(5);
    return el;
  }

  /** Below the line: the song that comes after this one, to look at only. */
  aheadBox({ name, about, parts }) {
    return h('section.ahead', { 'aria-label': `Next song: ${name}` },
      h('h2.ahead-head', h('small', 'NEXT SONG'), h('b', name), h('small.ahead-about', about), h('small.ahead-state')),
      ...parts.map((p, i) => h('div.ahead-row', { style: { '--part': p.color } }, h('span.row-num', String(i + 1)), h('b', p.name), h('small', p.long), h('span.grow'), h('small', `×${p.repeat}`))));
  }

  /** The fills, in a row over the parts: they have no place in the order. A tap plays one, a hold opens its menu. */
  renderFills() {
    const { app, seq } = this;
    const all = this.fillEntries();
    this.fillRow.classList.toggle('none', !all.length);
    this.rebuild(this.fillRow, JSON.stringify(all.map((e) => [e.name, e.part.id])), () => [
      h('small', 'FILLS'),
      h('div.fill-chips', ...all.map((e, i) => {
        const el = h('button.chip', { title: 'Plays at once, to the end of the bar. Hold it to copy, rename or delete it' }, e.name);
        const entry = () => this.fillEntries()[i];
        let timer = null;
        el.addEventListener('pointerdown', (ev) => {
          if (ev.button || app.phone) return;
          timer = setTimeout(() => { window.addEventListener('pointerup', eatClick, { capture: true, once: true }); app.pickEntry(entry()); }, MENU_MS);
        });
        for (const type of ['pointerup', 'pointercancel', 'pointerleave']) el.addEventListener(type, () => clearTimeout(timer));
        el.addEventListener('contextmenu', (ev) => { ev.preventDefault(); if (ev.pointerType !== 'touch' && !app.phone) { clearTimeout(timer); app.pickEntry(entry()); } });
        el.addEventListener('click', () => { this.partDown(entry(), 'row'); setTimeout(() => this.fillUp('row'), 60); });
        return el;
      })),
      h('button.chip.plus.edit', { title: 'A new drum fill of one bar', 'aria-label': 'New drum fill', on: { click: () => app.newFill() } }, '+'),
    ]);
    const open = this.nowAt() < 0 ? app.editPart()?.id : null;
    this.fillRow.querySelectorAll('.fill-chips .chip').forEach((el, i) => {
      el.classList.toggle('on', all[i].part.id === open);
      el.classList.toggle('queued', seq.playing && seq.queuedSong == null && seq.queued === all[i].part.id);
    });
  }

  partRows() { return [...this.partList.children].filter((el) => el.classList.contains('row')); }

  /** Writes a key's name as large as it fits, on one or two lines; a very long word is narrowed, never cut. */
  fitName(el, out) {
    const { name } = el.dataset;
    const room = el.clientWidth - 6;
    const key = `${name}|${room}`;
    if (out.dataset.fit === key || room <= 0) return;
    out.dataset.fit = key;
    const pen = (this.pen ??= document.createElement('canvas').getContext('2d'));
    const { fontFamily, fontWeight } = getComputedStyle(out);
    const width = (text, size) => { pen.font = `${fontWeight} ${size}px ${fontFamily}`; return pen.measureText(text).width; };
    const words = name.split(' ');
    // every way to break it once, and not at all
    const ways = words.map((_, i) => [words.slice(0, i).join(' '), words.slice(i).join(' ')].filter(Boolean));
    const widest = (lines, size) => Math.max(...lines.map((l) => width(l, size)));
    const best = ways.reduce((a, b) => (widest(b, 10) < widest(a, 10) ? b : a));
    let size = 15;
    while (size > 11 && widest(best, size) > room) size--;
    const lines = widest([name], size) <= room ? [name] : best;
    out.textContent = lines.join('\n');
    out.style.fontSize = `${size}px`;
    out.style.transform = widest(lines, size) > room ? `scaleX(${(room / widest(lines, size)).toFixed(3)})` : '';
  }

  renderPads() {
    const { keysFor: mode, seq, project, app } = this;
    if (mode === 'track') return;
    const all = this.keyed();
    const heard = mode === this.mode && (mode === 'set' || mode === 'song') && !app.busy ? app.heardSection() : -1;
    this.bank[mode] = Math.min(heard < 0 ? this.bank[mode] : heard, this.bankCount() - 1);
    app.renderStepPages();
    this.keyHint.textContent = mode === 'set' ? 'KEYS: PLAY A SONG OF THE SET NEXT'
      : mode === 'song' ? 'KEYS: PLAY A PART NEXT. HOLD FILL AND THEY ARE THE FILLS'
        : mode === 'fill' ? 'KEYS: PLAY A FILL. FILL ALONE PLAYS THE LAST ONE PICKED' : this.peek ? 'KEYS: PICK A TRACK. LET GO OF TRACK AND THEY ARE THE STEPS AGAIN' : app.phone ? 'KEYS: HEAR A TRACK' : 'KEYS: OPEN A TRACK';
    const at = mode === 'set' ? app.setAt() : null;
    const next = mode === 'set' ? app.nextUp()?.place : null;
    const anySolo = project.tracks.some((t) => t.solo);
    const slotNow = mode === 'song' ? this.nowAt() : -1;
    const open = mode === 'song' && slotNow < 0 ? app.editPart()?.id : null;
    this.pads.forEach(({ el, name, state, num }, k) => {
      const i = this.at(k);
      const item = all[i];
      num.textContent = String(i + 1);
      const s = { name: '', state: '', on: false, next: false, off: false, fill: false, color: '' };
      if (item && mode === 'set') {
        s.name = item.song.name;
        s.on = !at.gone && i === at.i;
        s.next = !s.on && next?.k === item.k;
        s.state = s.next ? 'NEXT' : '';
      } else if (item && mode === 'song') {
        s.name = item.name;
        s.color = item.part?.color;
        s.on = item.slot ? item.at === slotNow : item.part.id === open;
        s.next = seq.playing && (item.slot ? seq.queuedSong === item.at : seq.queuedSong == null && seq.queued === item.part.id);
        s.state = s.next ? 'NEXT' : '';
      } else if (item && mode === 'fill') {
        s.name = item.name;
        s.color = item.color;
        s.fill = true;
        s.on = item === seq.fillPart();
      } else if (item) {
        s.name = item.name;
        s.off = !!item.mute || (anySolo && !item.solo);
        s.on = i === app.track;
        s.state = item.mute ? 'MUTED' : anySolo ? (item.solo ? 'SOLO' : 'OFF') : '';
      }
      el.dataset.name = s.name;
      this.fitName(el, name);
      state.textContent = s.state;
      el.disabled = !item;
      el.classList.toggle('on', s.on);
      el.classList.toggle('next', s.next);
      el.classList.toggle('off', s.off);
      el.classList.toggle('fill', s.fill);
      el.style.setProperty('--part', s.color || 'var(--text)');
    });
    this.renderHeld();
  }

  /** The keys that light up while they are held, and a tapped fill until its bar ends. */
  renderHeld() {
    const fills = this.keysFor === 'fill';
    if (this.mode !== 'song' && !fills) { this.pads.forEach(({ el }) => el.classList.remove('held')); return; }
    const { seq } = this;
    const filling = seq.playing && (seq.fillHeld || seq.pos < seq.fillUntil) ? seq.fillPart()?.id : null;
    const all = this.fillEntries();
    this.pads.forEach(({ el }, k) => el.classList.toggle('held', fills && !!filling && this.keyed()[this.at(k)]?.id === filling));
    this.fillRow.querySelectorAll('.fill-chips .chip').forEach((el, i) => el.classList.toggle('held', !!filling && all[i]?.part.id === filling));
  }

  renderHot() {
    for (const { el, bar, text, spec } of this.faders) {
      const u = this.app.hot[spec.key];
      const rest = spec.bipolar ? 0.5 : 0;
      bar.style.left = `${Math.min(u, rest) * 100}%`;
      bar.style.width = `${Math.abs(u - rest) * 100}%`;
      text.textContent = this.app.hotText(spec);
      el.classList.toggle('on', Math.abs(u - rest) > 0.001);
      el.setAttribute('aria-valuenow', String(Math.round(u * 100)));
      el.setAttribute('aria-valuetext', this.app.hotText(spec));
    }
  }

  /** Sixteen steps of every track, so a part reads at a glance. A shorter track repeats, fainter. */
  renderLanes() {
    const part = this.app.editPart();
    if (!part || this.mode !== 'part') return;
    const first = this.app.stepPage * 16;
    const last = first + 16; // past the end of the part everything repeats
    this.app.trackRows.forEach(({ lane, steps }, ti) => {
      const len = trackLen(part, ti);
      const d = ['', '']; // its own steps, and the repeats
      for (let i = 0; i < last; i++) {
        const s = part.tracks[ti]?.[i % len];
        const end = Math.min(last, i + (s?.len ?? 1));
        if (!s || end <= first) continue;
        const from = Math.max(i, first); // a long note from the steps before runs on
        const tall = 0.25 + 0.75 * Math.min(1, s.vel ?? 0.8);
        d[i < len ? 0 : 1] += `M${from - first} ${(1 - tall).toFixed(2)}h${(end - from - 0.12).toFixed(2)}V1H${from - first}z`;
      }
      const t = this.project.tracks[ti];
      steps.textContent = [t.keep && 'KEPT', t.keep ? `${len}` : `${len} STEPS`, t.gen?.on && 'GEN', t.midi && this.app.machineLabel(t)].filter(Boolean).join(' · ');
      if (lane.dataset.d === d.join('|')) return;
      lane.dataset.d = d.join('|');
      lane.innerHTML = `<svg viewBox="0 0 16 1" preserveAspectRatio="none" aria-hidden="true"><path d="${d[0]}"/><path class="again" d="${d[1]}"/></svg><i></i>`;
    });
  }

  /** A little die; every roll turns up a face at random. */
  dieFace(face = 1 + Math.floor(Math.random() * 6)) {
    const pips = { 1: [4], 2: [2, 6], 3: [2, 4, 6], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] }[face];
    return `<svg viewBox="0 0 18 18"><rect x="1" y="1" width="16" height="16" rx="3"/>${pips.map((p) => `<circle cx="${5 + (p % 3) * 4}" cy="${5 + Math.floor(p / 3) * 4}" r="1.35"/>`).join('')}</svg>`;
  }

  /** Where the part is, as a line through the lanes. */
  renderPlayhead(at) { this.app.trackList.style.setProperty('--at', at < 0 ? '-1' : at.toFixed(4)); }

  /** SONG in a set: what plays, and what comes when the song is over. */
  songStatus(part, next, left) {
    const { app, seq } = this;
    if (!seq.playing) return `THE PARTS PLAY IN THIS ORDER, THEN ${next}${app.phone ? '' : '. HOLD A PART TO REPEAT OR COPY IT'}`;
    const when = left ? `AFTER ${left} MORE PART${left > 1 ? 'S' : ''}` : `WHEN ${part} ENDS`;
    return `NOW IN ${part}. ${next} COMES ${when}`;
  }

  /** What plays, and what a press does, in a sentence. A message takes its place for a moment. */
  /** The sign of the lock, and the key that ends it: the lit one. */
  renderLock() {
    const { app } = this;
    const { lock } = app;
    this.lock.hidden = !lock;
    this.lock.className = `lock ${lock ?? ''}`;
    if (lock) this.lock.textContent = lock === 'part' ? 'PART LOCK ×' : `EDIT LOCK ${String(Math.ceil((app.editUntil - performance.now()) / 1000)).padStart(2, ' ')}`;
    this.lock.title = lock === 'part' ? 'The part goes round. Tap: the song goes on' : 'The song goes on when this is over; every edit starts it again. Tap: stay in this part';
    for (const m of MODES) {
      this.modeBtns[m].el.classList.toggle('locked', lock === 'part' && m === this.mode);
      this.modeBtns[m].el.classList.toggle('locking', lock === 'edit' && m === this.mode);
    }
  }

  renderStatus() {
    const { app, seq, project, mode } = this;
    const msg = app.message;
    const show = msg && msg.until > performance.now();
    clearTimeout(this.statusTimer);
    if (show) this.statusTimer = setTimeout(() => this.renderStatus(), msg.until - performance.now() + 20);
    this.status.classList.toggle('error', !!(show && msg.error));
    this.status.classList.toggle('news', !!show);
    const name = (id) => project.parts.find((p) => p.id === id)?.name ?? '';
    const part = name(seq.partId);
    const heard = app.heardElsewhere();
    this.status.classList.toggle('apart', !!heard && !show);
    this.modeBtns.part.el.classList.toggle('apart', !!heard);
    this.part.el.classList.toggle('apart', !!heard);
    const edit = name(app.editPart()?.id);
    const loop = `${edit} ${!seq.playing ? 'IS OPEN' : app.lock || !seq.songMode ? 'GOES ROUND' : 'PLAYS'}`;
    const up = seq.playing && (app.cue || app.dicedNext);
    const last = app.inPart && seq.playing && seq.songMode && !app.lock && !seq.partsLeft; // the next song is near
    const next = mode === 'set' || mode === 'song' || up || last ? app.nextUp()?.name : null;
    const left = seq.partsLeft;
    this.modeBtns.set.el.classList.toggle('waiting', !!(up && next && seq.waits && !seq.mix));
    // a repeated part is one part: say where else a change will be heard (a phone changes nothing)
    const places = project.song.flatMap((e, i) => (e.part === app.editPart()?.id ? [i + 1] : []));
    const shared = places.length > 1 && !app.phone ? `. IT IS NUMBER ${places.slice(0, -1).join(', ')} AND ${places.at(-1)} OF THE SONG: A CHANGE IS IN ${places.length > 2 ? 'ALL' : 'BOTH'}` : '';
    // the pages whose reach is easy to get wrong say so
    const reach = mode === 'track' && !app.selSteps.size ? { mix: 'THE SAME IN EVERY PART OF THE SONG', src: 'THE SAME IN EVERY PART OF THE SONG', fx: 'THE SAME IN EVERY PART OF THE SONG', lfo: 'MOVES THIS TRACK ONLY, IN EVERY PART' }[app.page]
      : mode === 'song' ? { levels: 'HOW LOUD EACH TRACK IS, THE SAME IN EVERY PART', mst: 'THE WHOLE SONG GOES THROUGH THESE' }[app.page] : null;
    this.status.textContent = show ? msg.text
      : seq.mix ? `${songName(seq.mix.b)} IS MIXING IN`
        : heard ? `YOU EDIT ${edit}, YOU HEAR ${part}${seq.queued === app.editPart().id ? `. ${edit} COMES WHEN ${part} ENDS` : ''}`
        : seq.playing && seq.queued ? `${name(seq.queued)} COMES NEXT, WHEN ${part} ENDS`
          : (up || last) && next && seq.waits ? `${next} WAITS${app.lock ? ` WHILE ${part} IS LOCKED` : app.phone ? ` WHILE ${part} GOES ROUND. SET OR SONG MOVES ON` : ': SAVE OR UNDO YOUR CHANGES FIRST'}`
          : last && next && project.song.length ? `${next} COMES WHEN THE SONG ENDS`
          : up && next && (seq.comesNow || !left) ? `${next} COMES WHEN ${part} ENDS`
            : up && next ? `${next} COMES AFTER ${left} MORE PART${left > 1 ? 'S' : ''}`
            : reach ? reach
            : mode === 'set' && seq.playing && !project.song.length ? `${songName(project)} HAS NO ORDER YET, SO ${part} GOES ROUND. TAP A SONG TO PLAY IT NEXT`
            : mode === 'set' ? `${songName(project)}${next ? `, THEN ${next}. ${seq.playing ? 'TAP A SONG TO PLAY IT NEXT' : 'TAP A SONG TO OPEN IT'}` : ' PLAYS ROUND AND ROUND'}`
              : mode === 'song' && next && project.song.length ? this.songStatus(part, next, left)
              : mode === 'song' ? (project.song.length ? `THE SONG GOES ROUND IN THIS ORDER${seq.playing ? `, NOW IN ${part}` : app.phone ? '' : '. HOLD A PART TO REPEAT OR COPY IT'}` : `${part} GOES ROUND UNTIL THERE IS AN ORDER`)
                : `${loop}${shared || (mode === 'part' ? app.phone ? '' : '. TAP A TRACK TO OPEN IT' : '')}`;
  }

  /** A step played: the tracks that hit flash, and a tapped fill goes out at the end of its bar. */
  step(hits) {
    this.renderHeld();
    if (this.keysFor !== 'part') return;
    for (const ti of hits ?? []) {
      const el = this.pads[ti - this.bank.part * KEYS]?.el;
      el?.classList.add('hit');
      setTimeout(() => el?.classList.remove('hit'), 90);
    }
  }

}
