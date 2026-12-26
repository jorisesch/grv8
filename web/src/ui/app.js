// The instrument: layout, controls and wiring between store, sequencer and engines.

import { storage } from '../storage.js';
import { h } from './dom.js';
import { Knob } from './knob.js';
import { Screen } from './screen.js';
import { CodeView } from './code.js';
import { SynthView } from './synth.js';
import {
  FX_PARAMS, MACHINES, MIX_PARAMS, MASTER_PARAMS, formatParam, machineGroups, paramToUnit, trackParamSpecs, unitToParam,
} from '../model/machines.js';
import { LFO_RATES, LFO_WAVES, lfoSlots, rateLabel } from '../model/lfo.js';
import {
  KITS, PRESETS, activeKit, applyKit, kitName, restoreOriginalKit, deleteUserKit, deleteUserPreset, dropOwnKit, keepKit, kitFromProject, saveUserKit, saveUserPreset, userKits, userPresets,
} from '../model/presets.js';
import { noteName } from '../model/notation.js';
import {
  MAX_TRACKS, MIN_TRACKS, PART_COLORS, addTrack, clonePart, cloneStep, copyBar, copyTrack, emptyProject, endTrack, fillParts, makePart, reachStep, removeTrack, setMachine, setTrackLength, toggleFill, trackLen,
  validateProject,
} from '../model/project.js';
import {
  allSets, allSongs, createSet, deleteSet, draftOf, draftSlots, findSet, findSong, locate, makeSlot, placeOf, renameSet, savePartOf, saveSlots, saveSong, saveSongKit, setDraft, songOf, freeSongName, keepDraft, keepSong, dropDrafts, moreToSave, savedTwin,
} from '../model/sets.js';
import { bindListening } from './listening.js';
import { nextDjSong } from '../model/dj.js';
import { infinityLabel } from '../model/songs-infinity.js';
import { FORMS, addSlot, buildForm, chainBars, moveSlot } from '../model/forms.js';
import { randomFill } from '../model/drum-moves.js';
import { ARP_FIGURES, ARP_WAYS, startArp, euclidFill, randomize, reverse, shift, thin } from '../model/patterns.js';
import { dicePart, rollRole } from '../model/roll.js';
import { diceAbout, diceSong } from '../model/song-dice.js';
import { keyOf, pc, songKey } from '../model/key.js';
import { onHold } from './drag.js';
import { whatChanged } from '../model/changes.js';
import { ROOTS, SCALES, floorNote, genDefaults, genOf, generate, lockPattern, rootOf, setSongKey, withKey } from '../model/gen.js';
import { asking, askText, pick, pickGrouped, closeDialogs } from './dialog.js';
import { NO_ROOM, addSongs, keepOpenSong, newSet, pickFromSongs } from './sets.js';
import { MODES, Modes, SONG_PAGES, songName } from './modes.js';
import { usesSamples } from '../engine/samples.js';
import { Sequencer, stepDuration } from '../seq/sequencer.js';
import { b64 } from '../model/synthdef.js';
import { WasmEngine } from '../engine/wasm.js';
import { installUnlock, unlockAudio } from '../engine/unlock.js';
import { Midi } from '../midi/midi.js';
import { TRIM_MS } from '../midi/out.js';

const PLACE_KEY = 'grv8.place.v1';
const LOCK_KEY = 'grv8.editlock.v1';
const LOCK_TIMES = [5, 10, 20, 30, 60];
const MODE_KEY = 'grv8.mode.v1';
const UNSAVED_KEY = 'grv8.unsaved.v1'; // the song as it was saved, while it has changes, or LOOSE when it never was
const LOOSE = 'file';
const MAX_PARTS = 64; // four banks of the sixteen keys
const HOT_TRAVEL = 180; // pixels of drag from end to end: hot knobs are for playing, so they stay quick
const PAGES = ['trig', 'src', 'mix', 'fx', 'lfo', 'gen', 'mst', 'hot'];
const PAGE_NAMES = { trig: 'STEPS', src: 'SOUND' };

const hz = (f) => (f >= 1000 ? `${(f / 1000).toFixed(1)}k` : `${Math.round(f)}`);
/** Swing as people write it: 50% is straight, 75% as far as it goes; stored as 0 to 1. */
const swingText = (v) => `${Math.round(50 + v * 25)}%`;
const SWINGS = [50, 52, 54, 56, 58, 60, 62, 64, 67, 70, 75]; // to pick from, in SONG > MORE
const pct = (u) => (u < 0.005 ? 'OFF' : `${Math.round(u * 100)}%`);
const LOOPS = [['1/8', 2], ['1/16', 1], ['1/32', 1 / 2], ['1/64', 1 / 4]]; // what STUTTER repeats, in steps
const loopAt = (u) => (u < 0.04 ? null : LOOPS[Math.min(3, Math.floor(u * 4))]);
/**
 * The effects on the whole mix. Four of them sit on the strips (and on the knobs of the HOT page), see `strips`.
 * They last as long as a hand is on them: let go, and they slide back to `rest` (see releaseHot).
 * `plays` marks the ones that do nothing while the song stands still. `control` is the gb_master argument; the filter maps 0..1 to -1..1.
 */
const HOT = [
  {
    key: 'filter', control: 'hotFilter', label: 'FILTER', rest: 0.5, bipolar: true,
    title: 'One-knob filter on the whole mix: left closes a low pass, right opens a high pass, the middle is off. Slides back when you let go.',
    text: (u) => {
      const a = (Math.abs(u * 2 - 1) - 0.04) / 0.96;
      if (a <= 0) return 'OFF';
      return u < 0.5 ? `LP ${hz(18000 * (150 / 18000) ** a)}` : `HP ${hz(30 * (7000 / 30) ** a)}`;
    },
  },
  { key: 'echo', control: 'hotEcho', label: 'ECHO', rest: 0, text: pct, title: 'Throws the whole mix into the tempo delay and stretches its tail. Slides back when you let go.' },
  { key: 'wash', control: 'hotWash', label: 'WASH', rest: 0, text: pct, title: 'Dissolves the mix into a big reverb. Slides back when you let go.' },
  { key: 'rise', control: 'hotRise', label: 'RISE', rest: 0, text: pct, title: 'Build-up: the bass thins out while noise climbs. Slides back when you let go, for the drop.' },
  { key: 'swing', label: 'SWING', rest: 0, plays: true, text: (u, swing) => (u < 0.005 ? 'OFF' : swingText(swing)), title: 'Every second step comes later, up to 75%, from the swing the song has itself. Slides back when you let go.' },
  { key: 'stutter', label: 'STUTTER', rest: 0, plays: true, text: (u) => loopAt(u)?.[0] ?? 'OFF', title: 'Repeats the last moment of the mix, shorter and faster to the right. Stops when you let go (G).' },
];
const HOT_BACK = 180; // ms an effect takes to slide back when it is let go
const STRIPS_KEY = 'grv8.strips.v1';
const STRIPS = ['filter', 'echo', 'wash', 'rise'];
const RETRIGS = [1, 2, 3, 4, 6, 8];

/** Turns a track's M, S or FILL on or off. Off leaves no trace but M's, so on and off again is no change to the song. */
function flip(track, key) {
  if (key === 'mute' || !track[key]) track[key] = !track[key];
  else delete track[key];
}

export class App {
  constructor(root, store) {
    this.root = root;
    this.store = store;
    this.seq = new Sequencer(store);
    this.page = 'trig';
    this.view = 'grid';
    this.levelBank = 0; // LEVELS shows eight tracks at a time
    this.entry = 'grid'; // how steps are written: 'grid' or 'text'
    this.track = 0;
    this.stepPage = 0;
    this.ahead = null; // a part picked while another one plays: on the screen already, not heard yet
    this.lockTime = LOCK_TIMES.find((s) => String(s) === storage.get(LOCK_KEY)) ?? 10; // seconds of EDIT LOCK
    this.editUntil = 0;    // when the EDIT LOCK ends
    this.partLock = false; // the part goes round until you let go of it
    this.fingers = new Set(); // on the keys, the notes or the knobs now
    this.selSteps = new Set();
    this.hoverStep = null;
    this.playStep = -1;
    this.flash = new Float64Array(MAX_TRACKS);
    this.message = null;
    this.powered = false;
    this.mode = MODES.includes(storage.get(MODE_KEY)) ? storage.get(MODE_KEY) : 'set';
    this.cue = null; // the slot of the set that was asked to play next; otherwise it is the one after this
    this.dicedNext = null; // a diced song on its way in: it comes when the part that plays ends
    this.setUndo = []; // the set before each change: { id, draft }
    this.loose = false; // the open song was never saved, and there is no undo step that says so: from a file, or after a reload
    if (!store.preview) this.dropUnsaved();
    this.midi = new Midi(this);
    this.seq.midiOut = this.midi.out;
    this.build();
    this.renderMachine();
    this.bindSequencer();
    this.listening = bindListening(this.seq, () => this.stop());
    // where the song sits in a set, so DJ knows what is next (see model/sets.js)
    try { this.place = JSON.parse(storage.get(PLACE_KEY)); } catch { this.place = null; }
    this.bindDj();
    this.seq.startHere = this.inPart;
    this.seq.setPlayMode(this.plays, 0);
    this.bindLock();
    this.bindKeys();
    store.addEventListener('change', (e) => { this.onChange(e.detail.what); this.noteUnsaved(); });
    // undo and redo of KEEP KIT also reach the song in the list
    store.addEventListener('undone', ({ detail }) => {
      const { name, ownKit } = this.project;
      if (name === detail.name && ownKit?.key !== detail.ownKit?.key) saveSongKit(this.project);
    });
    this.renderAll();
    setInterval(() => this.pollStats(), 1000);
  }

  // ------------------------------------------------------------------ state helpers

  get project() { return this.store.project; }
  /**
   * The part the grid, knobs and step keys work on. Normally the one that plays, but while steps
   * are selected it stays the part they belong to, so a song moving on does not take the step away.
   */
  editPart() {
    const pinned = this.selSteps.size ? this.project.parts.find((p) => p.id === this.pinId) : null;
    const held = this.ahead ? this.project.parts.find((p) => p.id === this.ahead) : null;
    return pinned ?? held ?? this.project.parts.find((p) => p.id === this.seq.partId) ?? this.project.parts[0];
  }

  /** PART and TRACK: opens another part. While a part plays, the new one is on the screen at once and heard when the old one ends. */
  openPart(id, songIdx = null) {
    const { seq } = this;
    this.selSteps.clear();
    if (seq.playing && id === seq.partId) {
      // it is open already; another place in the order that repeats it still comes next
      if (songIdx != null && songIdx !== seq.songIndex) this.cuePart(id, songIdx);
      else seq.unqueue();
      this.leaveAhead();
      this.renderAll();
      return;
    }
    this.cuePart(id, songIdx);
    if (!seq.playing) return;
    this.ahead = id;
    this.message = null; // the line that says what you edit and what you hear says it all
    this.renderAll();
    this.codeView.syncFromPart(true);
  }

  /** The part you hear, when PART or TRACK shows another one: one that still has to come in, or the one of a selected step. */
  heardElsewhere() {
    if (!this.seq.playing || this.phone || !['part', 'track'].includes(this.mode)) return null;
    const heard = this.seq.part();
    return heard && heard !== this.editPart() ? heard : null;
  }

  /** Back to showing the part that plays. */
  leaveAhead() {
    if (!this.ahead) return;
    this.ahead = null;
    this.renderAll();
    this.codeView.syncFromPart(true);
  }

  /** Let go of the selected steps and go back to the part that plays. */
  clearSelection() {
    const moved = this.selSteps.size && this.pinId !== this.editPartIdAfterSelection();
    this.selSteps.clear();
    this.renderSteps();
    this.renderKnobs();
    if (moved) { this.renderParts(); this.codeView.syncFromPart(true); }
  }
  editPartIdAfterSelection() { return this.ahead ?? this.seq.partId; }
  curTrack() { return this.project.tracks[this.track]; }
  say(text, error = false, ms = 1800) {
    this.message = { text, error, until: performance.now() + ms };
    this.modes?.renderStatus();
  }

  get phone() { return !!this.phoneMq?.matches; }

  /** The mode on the screen. A phone is for playing: it has no TRACK. */
  get shown() { return this.phone && this.mode === 'track' ? 'part' : this.mode; }

  /** SET, SONG, PART or TRACK: what the screen shows, the keys play and SAVE keeps, and what goes round. */
  setMode(mode) {
    if (mode === this.mode && !SONG_PAGES.includes(this.page)) return;
    this.codeView.leave();
    if (SONG_PAGES.includes(this.page)) this.page = this.pageBack;
    const was = this.mode;
    const steps = (m) => m === 'part' || m === 'track'; // between these two the part on the screen stays, also when it is still to come
    if (!steps(mode) || !steps(this.mode)) this.ahead = null;
    // a part that was only opened to look at or work on is not one to play next
    if (!steps(mode) && steps(was) && this.seq.queued && this.seq.queuedSong == null) this.seq.unqueue();
    this.mode = mode;
    if (!steps(mode)) this.partLock = false;
    if (!steps(mode) || !steps(was)) this.editUntil = 0;
    this.heldKey = null;
    if (this.message && !this.message.error) this.message = null; // what was said about a press in the last mode
    storage.set(MODE_KEY, mode);
    this.modes.release();
    this.clearSelection();
    const { queued, queuedSong } = this.seq;
    this.syncPlayMode();
    // PART and TRACK open the part you hear; one that was picked in SONG still comes next, and the screen goes along
    if (steps(mode) && !steps(was) && queued && !this.seq.queued) this.seq.cue(queued, queuedSong);
    this.renderLock();
    this.modes.renderMode();
    this.showEntry();
    this.renderKnobs();
    this.renderSteps(); // PART pages through its longest track, TRACK through its own
  }

  /** Steps as a grid or as text, in PART (all tracks) and on the STEPS page of TRACK. */
  setEntry(entry) {
    this.codeView.leave();
    this.entry = entry;
    if (this.shown === 'track' && this.page !== 'trig') this.page = 'trig';
    this.showEntry();
    this.renderKnobs();
    if (this.view === 'code') this.codeView.text.focus();
  }

  /** Puts the grid or the text on the screen, whichever goes with the mode, the page and the choice. */
  showEntry() {
    const steps = this.shown === 'part' || (this.shown === 'track' && this.page === 'trig');
    this.view = steps && this.entry === 'text' && !this.phone ? 'code' : 'grid';
    if (this.view === 'code') this.codeView.syncFromPart(true);
    this.renderPages();
  }

  /** LEVELS or MASTER: a page of the whole song, in SONG in place of its parts. Again closes it. */
  toggleSongPage(pg) {
    const open = this.shown === 'song' && this.page === pg;
    this.setMode('song');
    if (open) return;
    this.pageBack = this.page;
    this.page = pg;
    this.levelBank = 0;
    this.renderPages();
    this.renderKnobs();
  }

  /** The song plays on in every mode; only PART on a phone goes round. So does a song without an order: it has just its parts. */
  get plays() { return this.project.song.length && (!this.phone || this.mode === 'set' || this.mode === 'song') ? 'dj' : 'part'; }

  syncPlayMode() {
    const { seq } = this;
    const left = seq.startHere && !this.inPart;
    seq.startHere = this.inPart;
    if (seq.playMode !== this.plays) seq.setPlayMode(this.plays);
    // stopped, back in SONG or SET: PLAY goes on from the part that was open
    else if (left && !seq.playing && seq.songMode && this.project.song[seq.songIndex]?.part !== seq.partId) {
      seq.findOpen();
      seq.slotGone = false;
      seq.partId = this.project.song[Math.min(seq.songIndex, this.project.song.length - 1)].part;
    }
  }

  /** Phone layout on or off, following the window size. */
  applyPhone() {
    document.documentElement.classList.toggle('phone', this.phone);
    if (this.phone && SONG_PAGES.includes(this.page)) this.page = this.pageBack;
    this.dropLocks();
    this.syncPlayMode();
    this.modes.arrange();
    this.modes.renderMode();
    this.showEntry();
  }

  flashLevel(ti) { return Math.max(0, 1 - (performance.now() - this.flash[ti]) / 180); }

  /** Lock values of the first selected step that is on, or null. */
  lockedValues() {
    if (!this.selSteps.size) return null;
    const part = this.editPart();
    for (const i of this.selSteps) {
      const s = part?.tracks[this.track][i];
      if (s) return s.locks ?? {};
    }
    return null;
  }

  /** True when step i of the selected track glides in from the note before (ACID: that note is 2+ long and reaches it). */
  slidesInto(part, i) {
    if (!MACHINES[this.curTrack().machine]?.glide) return false;
    const steps = part.tracks[this.track];
    if ((steps[i]?.notes?.length ?? 1) !== 1) return false;
    for (let j = i - 1; j >= 0; j--) {
      const prev = steps[j];
      if (prev) return (prev.len ?? 1) >= 2 && j + (prev.len ?? 1) >= i;
    }
    return false;
  }

  copyStep() {
    const src = this.selectedStepObjs()[0];
    if (!src) { this.say('SELECT A STEP FIRST, THEN COPY', true); return; }
    this.stepClip = structuredClone(src);
    const i = [...this.selSteps].sort((a, b) => a - b)[0];
    this.say(`COPIED STEP ${i + 1}. HOLD ANOTHER STEP AND PRESS PASTE`, false, 2600);
  }

  /** Paste the copied step onto every selected step: its settings, and with withNote its note too. */
  pasteStep(withNote) {
    const clip = this.stepClip;
    if (!clip) { this.say('NOTHING COPIED YET: SELECT A STEP AND PRESS COPY', true, 2400); return; }
    const targets = this.selectedStepObjs();
    if (!targets.length) { this.say('HOLD THE STEP TO PASTE ONTO', true); return; }
    this.store.edit('steps', () => {
      for (const s of targets) {
        const notes = s.notes;
        for (const k of Object.keys(s)) delete s[k];
        Object.assign(s, structuredClone(clip));
        if (!withNote || !this.curTrack().pitched) { if (notes) s.notes = notes; else delete s.notes; }
      }
    });
    this.say(`PASTED ONTO ${targets.length > 1 ? `${targets.length} STEPS` : 'THE STEP'}${withNote ? ' WITH ITS NOTE' : ''}`);
  }

  /** The locks of a step as readable text, e.g. "FREQ 1.2k, RES 0.80"; '' when it has none. */
  lockText(step) {
    if (!step?.locks) return '';
    const specs = trackParamSpecs(this.curTrack().machine);
    return Object.entries(step.locks).map(([key, v]) => {
      const spec = specs.find((x) => x.key === key);
      return spec ? `${spec.label} ${formatParam(spec, v)}` : null;
    }).filter(Boolean).join(', ');
  }

  /** One line under the step keys that says what the red bars are and what the knobs do right now. */
  renderStepHint() {
    const part = this.editPart();
    const steps = part?.tracks[this.track] ?? [];
    const sel = [...this.selSteps].sort((a, b) => a - b);
    let text;
    let hot = false;
    if (sel.length) {
      const locks = this.lockText(steps[sel[0]]);
      const name = sel.length > 1 ? `STEPS ${sel.map((i) => i + 1).join(' ')}` : `STEP ${sel[0] + 1}`;
      const pageOk = ['src', 'fx', 'mix'].includes(this.page);
      const glide = MACHINES[this.curTrack().machine]?.glide && this.page === 'trig';
      const away = this.seq.playing && part.id !== this.seq.partId ? ` IN ${part.name} (NOT PLAYING NOW)` : '';
      text = `${name}${away} SELECTED: ${glide ? 'LENGTH 2 OR MORE SLIDES INTO THE NEXT NOTE, VELOCITY 100 IS AN ACCENT' : this.page === 'trig' ? 'THE KNOBS CHANGE ITS NOTE, VELOCITY, LENGTH AND CHANCE' : pageOk ? 'KNOBS NOW CHANGE THIS STEP ONLY' : 'OPEN SOUND OR FX, KNOBS THEN CHANGE THIS STEP ONLY'}. ${locks ? `OWN VALUES: ${locks}` : 'NO OWN VALUES YET'}. ${this.selSteps.size > 1 ? 'LET GO' : 'TAP IT AGAIN'} (OR ESC) WHEN DONE`;
      hot = true;
    } else if (this.hoverStep != null && steps[this.hoverStep]?.locks) {
      text = `STEP ${this.hoverStep + 1} HAS ITS OWN ${this.lockText(steps[this.hoverStep])}. HOLD IT TO CHANGE`;
      hot = true;
    } else if (steps.some((st) => st?.locks)) {
      text = 'RED BAR = THAT STEP HAS ITS OWN KNOB VALUES. HOLD A STEP TO SEE OR SET THEM';
    } else {
      text = 'HOLD A STEP: ITS OWN KNOB VALUES. HOLD TRACK: THE KEYS PICK ANOTHER TRACK';
    }
    this.stepTools.hidden = !sel.length;
    this.stepHint.textContent = text;
    this.stepHint.classList.toggle('hot', hot);
  }

  /** The steps ARP and its RETRIG work on: the selected ones, else all of the track in this part. */
  arpSteps() {
    const part = this.editPart();
    const steps = part.tracks[this.track];
    const all = this.selSteps.size ? [...this.selSteps].sort((a, b) => a - b) : steps.slice(0, trackLen(part, this.track)).map((_, i) => i);
    return all.filter((i) => steps[i]);
  }

  selectedStepObjs() {
    const part = this.editPart();
    return [...this.selSteps].map((i) => part.tracks[this.track][i]).filter(Boolean);
  }

  // ------------------------------------------------------------------ layout

  build() {
    this.screen = new Screen(this);
    this.codeView = new CodeView(this);
    this.synthView = new SynthView(this);

    // engine and transport
    this.engineLed = h('span.led');
    this.engineText = h('span.engine-status', 'OFF');
    this.cpuText = h('span.cpu', '');
    // the play triangle breathes green until the song first plays, so the way in is obvious (see beckon in styles.css)
    this.playBtn = h('button.transport.play.beckon', { title: 'Play (space)', on: { click: () => this.togglePlay() } }, h('i.icon-play'));
    this.stopBtn = h('button.transport.stop', { title: 'Stop', on: { click: () => this.stop() } }, h('i.icon-stop'));
    this.fileInput = h('input', { type: 'file', accept: '.json,application/json', style: { display: 'none' }, on: { change: (e) => { this.importFile(e.target.files[0]); e.target.value = ''; } } });
    this.bpmEl = h('div.bpm', { title: 'Tempo of the song. Drag up or down to change it, double-tap to type' });
    this.bindBpm();
    // The manual opens in a new tab. The iPad/Mac app has no tabs, so there it opens in place (it links back), and it must
    // name index.html: Capacitor serves the app's own index.html for any path without a file extension, such as manual/.
    this.side = h('aside.side',
      h('div.engine', { title: 'Sound engine: SuperCollider (scsynth) running in this page' }, this.engineLed, this.engineText, this.cpuText),
      h('div.brand', h('span.logo', 'GRV8'),
        h('a.help', { title: 'The GRV8 manual', 'aria-label': 'Manual', ...(window.Capacitor ? { href: 'manual/index.html' } : { href: 'manual/', target: '_blank', rel: 'noopener' }) }, '?')));

    // the tracks: rows with their beats in PART, a narrow list in TRACK
    this.trackList = h('div.track-list');
    this.trackRows = [];

    // one track: the picture, its pages, encoders
    this.pageBtns = Object.fromEntries(PAGES.map((pg) => [pg, h('button.page', {
      on: { click: () => { if (this.shown !== 'track') this.setMode('track'); this.setPage(pg); } }, // from any mode: this page of the open track
      title: { trig: 'Sixteen steps of this track, large: tap to add or remove, drag to change (Q)', src: 'The sound (W)', mix: 'Level, pan, sends (E)', fx: 'Insert effects for this track (R)', lfo: 'Two LFOs for this track (T)', gen: 'Generate: Euclidean rhythm, dice, scale, and how much it changes by itself (U)', hot: 'Hot knobs on the whole mix: filter, echo, wash, rise (I). Lit while one is turned up.' }[pg],
    }, PAGE_NAMES[pg] ?? pg.toUpperCase())]));
    this.machineBtn = h('button.machine', { title: 'What makes the sound of this track', on: { click: () => this.pickMachine() } });
    this.knobs = Array.from({ length: 8 }, (_, i) => new Knob({
      onInput: (u) => this.knobInput(i, u),
      onReset: () => this.knobReset(i),
    }));
    // on the HOT page the effects slide back when let go, as they do on the strips
    this.knobs.forEach((k, i) => {
      const back = () => { if (this.page === 'hot' && this.hotSpecs[i]) this.releaseHot(this.hotSpecs[i].key); };
      k.el.addEventListener('pointerup', back);
      k.el.addEventListener('pointercancel', back);
      k.el.addEventListener('lostpointercapture', back);
    });
    this.screenWrap = h('div.screen', this.screen.canvas);
    this.codeWrap = h('div.code-wrap', this.codeView.el);
    this.synthWrap = h('div.code-wrap', this.synthView.el);
    this.presetBtn = h('button.head-key', { on: { click: () => (this.curTrack().midi ? this.pickMidiOut() : this.pickPreset()) } });
    this.encoders = h('div.encoders', ...this.knobs.map((k) => k.el));
    this.dials = h('div.dials', ...this.knobs.map((k) => k.dial)); // on the screen, each right above its knob
    this.display = h('div.display', this.screenWrap, this.codeWrap, this.synthWrap);
    this.pageList = h('div.page-list', { role: 'group', 'aria-label': 'Pages' }, ...PAGES.filter((pg) => !['mst', 'hot'].includes(pg)).map((pg) => this.pageBtns[pg]));

    this.followed = new Map(); // the item each list was last scrolled to, see follow()
    this.fillBtn = h('button.under-key.fill', { title: 'Hold (or key F) to play a fill in place of the pattern, and pick another fill on the sixteen keys; tap for a fill to the end of the bar. With FILL lit on some tracks, only those tracks switch.' }, 'FILL');
    this.bindFill();
    // step keys
    this.stepKeys = Array.from({ length: 16 }, (_, k) => {
      const led = h('span.step-led');
      const lbl = h('span.step-label');
      const lock = h('span.step-lock');
      const slide = h('span.step-slide', { hidden: true, title: 'This note slides in from the one before' }, '⤴');
      const el = h('button.step', { dataset: { k } }, led, lbl, lock, slide, h('span.step-num', String(k + 1)));
      this.bindStepKey(el, k);
      return { el, led, lbl, lock, slide, num: el.lastChild };
    });
    const size = (label, title, by) => h('button.head-key', { title, 'aria-label': title, on: { click: () => this.setLength(this.editLen() / 16 - 1 + by) } }, label);
    this.lenText = h('b');
    this.lenLess = size('−', 'Sixteen steps shorter', -1);
    this.lenMore = size('+', 'Sixteen steps longer: they repeat the last sixteen', 1);
    this.lenBox = h('div.seg.length', { role: 'group', 'aria-label': 'Length of this track' }, this.lenLess, this.lenText, this.lenMore);
    // four keys for sixteen each: of the steps in PART and TRACK, of the songs or parts in SET and SONG
    this.sections = Array.from({ length: 4 }, (_, pg) => {
      const el = h('button.section', `${pg * 16 + 1}-${pg * 16 + 16}`);
      this.bindSection(el, pg);
      return el;
    });
    this.stepPages = h('div.sections', { role: 'group', 'aria-label': 'Which sixteen' }, ...this.sections);
    const groups = [0, 1, 2, 3].map((g) => h('div.step-group', ...this.stepKeys.slice(g * 4, g * 4 + 4).map((s) => s.el)));
    this.stepHint = h('div.step-hint');
    // copy and paste of a step's settings; shown while a step is selected
    const tool = (label, title, fn) => h('button.step-page.step-tool', { title, on: { click: fn } }, label);
    this.stepTools = h('div.step-tools', { hidden: true },
      tool('COPY', 'Copy the selected step: accent and velocity, length, chance, retrig, arp and its own knob values (Ctrl/Cmd+C)', () => this.copyStep()),
      tool('PASTE', 'Paste those settings onto the selected steps and keep their notes (Ctrl/Cmd+V)', () => this.pasteStep(false)),
      tool('PASTE+NOTE', 'Paste the settings and the note as well (Ctrl/Cmd+Shift+V)', () => this.pasteStep(true)));
    const stepKeyRow = h('div.step-keys', ...groups);
    this.steps = h('div.steps', stepKeyRow, h('div.key-foot', this.stepHint, this.stepTools));

    // hot controls: four big performance controls on the whole mix. They are not saved with the song.
    this.hotBack = new Map(); // the effects that are sliding back, each with its timer
    this.hot = Object.fromEntries(HOT.map((k) => [k.key, k.rest]));
    // which effect each strip has: the same for every song, kept on this device
    const strips = (storage.get(STRIPS_KEY) ?? '').split(' ');
    const known = new Set(strips.filter((key) => HOT.some((k) => k.key === key)));
    this.strips = known.size === 4 ? [...known] : [...STRIPS];
    this.modes = new Modes(this);

    this.overlay = h('div.power', { on: { click: () => this.powerOn() } },
      h('div.power-inner', h('div.logo-big', 'GRV8'),
        this.store.preview ? h('div.power-song', '▶  ' + this.project.name) : null,
        h('div.power-sub', this.store.preview ? 'CLICK OR PRESS ANY KEY TO PLAY' : 'CLICK OR PRESS ANY KEY TO START THE ENGINE')));

    this.device = h('div.device', this.modes.el);
    this.root.append(this.device, this.overlay, this.fileInput);
    this.phoneMq = window.matchMedia('(max-width: 600px), (max-height: 500px) and (max-width: 960px)');
    this.phoneMq.addEventListener('change', () => this.applyPhone());
    this.applyPhone();
  }

  // ------------------------------------------------------------------ rendering

  /** The machine button for the selected track. A track on MIDI out shows its channel there. */
  renderMachine() {
    const t = this.curTrack();
    this.machineBtn.textContent = t.midi ? `MIDI CH ${t.midi.ch}` : MACHINES[t.machine].label;
    this.presetBtn.textContent = t.midi ? 'MIDI' : 'PRESET';
    this.presetBtn.title = t.midi ? 'Channel, output and timing of the external synth' : 'Sound presets for this machine';
  }

  /** What plays a track, in a word or two: its machine, or the MIDI channel. */
  machineLabel(t) {
    if (!t.midi) return MACHINES[t.machine].label;
    return `MIDI ${t.midi.ch}${this.midi.out.plays(t) ? '' : ' OFF'}`;
  }

  /** The external synth was connected or unplugged. */
  midiOutChanged() { this.renderTracks(); this.renderKnobs(); }

  onChange(what) {
    this.syncPlayMode();
    this.keyCache = undefined;
    if (what === 'all') {
      this.track = Math.min(this.track, this.project.tracks.length - 1);
      this.renderMachine();
      for (const syn of this.project.synths ?? []) this.store.engine?.addSynthDef(syn.name, b64.decode(syn.data)).catch(() => {});
      this.selSteps.clear();
      this.seq.genHomes.clear();
      this.genBase = null;
      if (!this.project.parts.some((p) => p.id === this.seq.partId)) this.seq.partId = this.project.parts[0]?.id;
      this.seq.refindSlot();
      this.store.engine?.setMaster(this.masterValues());
    }
    if (what === 'master' || what === 'tempo' || what === 'all') this.store.engine?.setMaster(this.masterValues());
    this.syncLfos();
    this.renderAll();
    if (what !== 'code') this.codeView.syncFromPart();
    if (this.view === 'synth') this.synthView.showMode();
  }

  renderAll() {
    this.renderBpm();
    this.renderTracks();
    this.renderPages();
    this.renderKnobs();
    this.renderHot();
    this.renderSteps();
    this.renderEngine();
    this.modes.render();
  }

  renderBpm() {
    this.bpmEl.innerHTML = `<b>${this.project.bpm.toFixed(1)}</b><small>BPM</small>`;
  }

  buildTrackRows() {
    this.trackRows = this.project.tracks.map((_, i) => {
      const led = h('span.trig-led');
      const name = h('span.tname');
      const btn = (label, title, fn) => h('button.tbtn', { title, on: { pointerdown: (e) => e.stopPropagation(), click: (e) => { e.stopPropagation(); fn(); } } }, label);
      const mute = h('button.tbtn.mute', {
        title: 'Mute (shift+number)',
        // on the press, not the release: a mute has to land on the beat
        on: { pointerdown: (e) => { if (!e.button) this.tapMute(i); }, click: (e) => { if (!e.detail) this.tapMute(i); } },
      }, 'M');
      const solo = btn('S', 'Solo', () => this.toggleSolo(i));
      const arm = btn('FILL', 'Lit: the FILL key changes only the lit tracks, the others carry on. None lit: it changes every track', () => this.toggleArm(i));
      solo.classList.add('solo');
      arm.classList.add('arm');
      const steps = h('span'); // how long it is, and what else to know
      const lane = h('div.lane');
      const row = h('div.track-row', { title: 'Open this track. Hold it to clear, keep, copy, rename or delete it', on: { click: (e) => { if (!e.target.closest('.tbtn')) this.openTrack(i); } } },
        h('span.tnum', String(i + 1)), led, h('div.tlabels', name, h('div.tmach', steps)), lane, mute, solo, arm);
      onHold(row, () => this.pickTrackMenu(i), (e) => !this.phone && !e.target.closest('.tbtn'));
      return { row, led, name, steps, lane, mute, solo, arm };
    });
    this.trackList.replaceChildren(...this.trackRows.map((r) => r.row));
  }

  renderTracks() {
    const tracks = this.project.tracks;
    if (this.trackRows.length !== tracks.length) this.buildTrackRows();
    const anySolo = tracks.some((t) => t.solo);
    tracks.forEach((t, i) => {
      const r = this.trackRows[i];
      r.name.textContent = t.name;
      r.row.classList.toggle('selected', i === this.track);
      r.row.classList.toggle('muted', t.mute || (anySolo && !t.solo));
      r.mute.classList.toggle('on', !!t.mute);
      r.mute.setAttribute('aria-pressed', String(!!t.mute));
      r.solo.classList.toggle('on', !!t.solo);
      r.arm.classList.toggle('on', !!t.fillArm);
    });
    this.renderMachine();
  }

  renderPages() {
    for (const pg of PAGES) this.pageBtns[pg].classList.toggle('on', this.shown === 'track' && this.page === pg && this.view !== 'synth');
    this.screenWrap.hidden = this.view !== 'grid';
    this.codeWrap.hidden = this.view !== 'code';
    this.synthWrap.hidden = this.view !== 'synth';
    if (this.stepHint) this.renderStepHint();
    this.modes?.layout();
  }

  /** The tracks the LEVELS page shows, one for every knob. */
  levelTracks() {
    const from = this.levelBank * 8;
    return this.project.tracks.map((_, ti) => ti).slice(from, from + 8);
  }

  setLevelBank(bank) {
    this.levelBank = bank;
    this.renderPages();
    this.renderKnobs();
  }

  knobSpecs() {
    const t = this.curTrack();
    // the sound of a track on MIDI out is made on the synth
    if (['src', 'fx'].includes(this.page) && this.midi.out.plays(t)) return [];
    if (this.page === 'src') return MACHINES[t.machine].params.map((s) => ({ spec: s, scope: 'param' }));
    if (this.page === 'mix') return MIX_PARAMS.map((s) => ({ spec: s, scope: 'mix' }));
    if (this.page === 'fx') return FX_PARAMS.map((s) => ({ spec: s, scope: 'mix' }));
    if (this.page === 'levels') {
      return this.levelTracks().map((ti) => ({ spec: { ...MIX_PARAMS[0], label: this.project.tracks[ti].name }, scope: 'level', ti }));
    }
    if (this.page === 'mst') return MASTER_PARAMS.map((s) => ({ spec: s, scope: 'master' }));
    if (this.page === 'hot') return this.hotSpecs.map((k) => ({ spec: { key: k.key, label: k.label, min: 0, max: 1, def: k.rest }, scope: 'hot', hot: k }));
    if (this.page === 'gen') {
      return [
        { spec: { key: 'hits', label: 'HITS', min: 0, max: 16, def: 4 }, scope: 'gen' },
        { spec: { key: 'rot', label: 'ROTATE', min: 0, max: 15, def: 0 }, scope: 'gen' },
        { spec: { key: 'seed', label: 'DICE', min: 0, max: 99, def: 0 }, scope: 'gen' },
        { spec: { key: 'range', label: 'RANGE', min: 1, max: 24, def: 12 }, scope: 'gen' },
        { spec: { key: 'scale', label: 'SCALE', min: 0, max: SCALES.length - 1, def: 0 }, scope: 'gen' },
        { spec: { key: 'root', label: 'ROOT', min: 0, max: ROOTS.length - 1, def: 0 }, scope: 'gen' },
        { spec: { key: 'amount', label: 'EVOLVE', min: 0, max: 1, def: 0.3 }, scope: 'gen' },
      ];
    }
    if (this.page === 'lfo') {
      const dests = this.lfoDests();
      return [0, 1].flatMap((n) => [
        { spec: { key: 'dest', label: `${n + 1} MOVES`, min: 0, max: dests.length - 1, def: 0 }, scope: 'lfo', lfo: n },
        { spec: { key: 'wave', label: 'SHAPE', min: 0, max: LFO_WAVES.length - 1, def: 0 }, scope: 'lfo', lfo: n },
        { spec: { key: 'rate', label: 'EVERY', min: 0, max: LFO_RATES.length - 1, def: LFO_RATES.indexOf(16) }, scope: 'lfo', lfo: n },
        { spec: { key: 'depth', label: 'DEPTH', min: -1, max: 1, def: 0.5 }, scope: 'lfo', lfo: n },
      ]);
    }
    return [
      { spec: { key: 'note', label: 'NOTE', min: 0, max: 127, def: 48 }, scope: 'step' },
      { spec: { key: 'vel', label: 'VELOCITY', min: 0.05, max: 1, def: 0.8 }, scope: 'step' },
      { spec: { key: 'len', label: 'LENGTH', min: 1, max: 32, def: 1 }, scope: 'step' },
      { spec: { key: 'prob', label: 'CHANCE', min: 0, max: 1, def: 1 }, scope: 'step' },
      { spec: { key: 'retrig', label: this.selSteps.size || !this.arpSteps().some((i) => this.editPart().tracks[this.track][i].arp) ? 'RETRIG' : 'RETRIG ALL', min: 0, max: RETRIGS.length - 1, def: 0 }, scope: 'step' },
      { spec: { key: 'arp', label: this.selSteps.size ? 'ARP' : 'ARP ALL', min: 0, max: ARP_WAYS.length - 1, def: 0 }, scope: 'step' },
    ];
  }

  /** What an LFO on the selected track can move: null (off), then every sound, mix and FX control. */
  lfoDests() { return [null, ...trackParamSpecs(this.curTrack().machine)]; }

  renderKnobs() {
    const specs = this.knobSpecs();
    const t = this.curTrack();
    const locks = this.lockedValues();
    const part = this.editPart();
    this.knobs.forEach((k, i) => {
      const item = specs[i];
      if (!item) { k.set({ label: '', text: '', disabled: true }); return; }
      const { spec, scope } = item;
      let v;
      let locked = false;
      let stepMode = false;
      let disabled = false;
      let text;
      let stepUnit = 0;
      let travel = null;
      if (scope === 'param' || scope === 'mix') {
        const base = scope === 'param' ? t.params[spec.key] : t.mix[spec.key];
        stepMode = locks != null;
        locked = locks != null && locks[spec.key] != null;
        v = locked ? locks[spec.key] : base;
        if (spec.key === 'transpose') stepUnit = 1 / 48;
      } else if (scope === 'level') {
        v = this.project.tracks[item.ti].mix.amp;
      } else if (scope === 'master') {
        v = this.project.master[spec.key];
      } else if (scope === 'hot') {
        v = this.hot[spec.key];
        travel = HOT_TRAVEL;
        text = this.hotText(item.hot);
      } else if (scope === 'lfo') {
        const lfo = t.lfos[item.lfo];
        const dests = this.lfoDests();
        if (spec.key === 'dest') {
          v = Math.max(0, dests.findIndex((d) => (d?.key ?? null) === lfo.dest));
          text = dests[v]?.label ?? 'OFF';
        } else if (spec.key === 'wave') { v = lfo.wave; text = LFO_WAVES[v]; }
        else if (spec.key === 'rate') { v = Math.max(0, LFO_RATES.indexOf(lfo.rate)); text = rateLabel(lfo.rate); }
        else { v = lfo.depth; text = `${v > 0 ? '+' : ''}${Math.round(v * 100)}`; }
        if (spec.key !== 'depth') stepUnit = 1 / spec.max;
        if (spec.key !== 'dest') disabled = !lfo.dest;
      } else if (scope === 'gen') {
        const g = this.genView();
        v = g[spec.key];
        text = spec.key === 'scale' ? SCALES[v][0] : spec.key === 'root' ? (v || !t.pitched ? ROOTS[v] : `AUTO (${this.rootName()})`)
          : spec.key === 'amount' ? `${Math.round(v * 100)}%` : spec.key === 'seed' ? (v ? String(v) : 'OFF') : String(v);
        if (['range', 'scale', 'root'].includes(spec.key)) disabled = !t.pitched;
        if (spec.key !== 'amount') stepUnit = 1 / (spec.max - spec.min);
      } else {
        // with no step selected ARP is for the whole track, and RETRIG is the speed of what it turned on
        const s = this.selectedStepObjs()[0] ?? (spec.key === 'retrig' ? this.arpSteps().map((i) => this.editPart().tracks[this.track][i]).find((x) => x.arp) : undefined);
        if (spec.key === 'note') {
          disabled = !t.pitched;
          v = s?.notes?.[0] ?? t.baseNote;
          text = t.pitched ? noteName(v).toUpperCase() + (s?.notes?.length > 1 ? `+${s.notes.length - 1}` : '') : '--';
          stepUnit = 1 / 127;
          travel = 127 * 12; // a semitone every 12 pixels
        } else {
          disabled = !s;
          v = s ? (s[spec.key] ?? spec.def) : spec.def;
          if (spec.key === 'len') { text = s ? String(v) : '--'; stepUnit = 1 / 31; }
          else if (spec.key === 'retrig') {
            const n = s?.retrig ?? 1;
            v = Math.max(0, RETRIGS.indexOf(n));
            const own = ARP_FIGURES.includes(s?.arp); // this arpeggio has a speed of its own
            disabled ||= own;
            text = s && !own ? (n > 1 ? `×${n}` : 'OFF') : '--';
            stepUnit = 1 / spec.max;
          } else if (spec.key === 'arp') {
            const steps = this.arpSteps().map((i) => this.editPart().tracks[this.track][i]);
            const now = steps[0]?.arp ?? '';
            disabled = !steps.length || !t.pitched;
            v = Math.max(0, ARP_WAYS.findIndex(([way]) => way === now));
            text = disabled ? '--' : steps.every((x) => (x.arp ?? '') === now) ? ARP_WAYS[v][1] : 'MIXED';
            stepUnit = 1 / spec.max;
          }
          else text = s ? `${Math.round(v * 100)}${spec.key === 'prob' ? '%' : ''}` : '--';
        }
      }
      k.set({
        label: spec.label,
        unit: paramToUnit(spec, v),
        text: text ?? formatParam(spec, v),
        bipolar: item.hot ? !!item.hot.bipolar : spec.min < 0,
        locked,
        stepMode,
        disabled,
        stepUnit,
        travel,
      });
    });
  }

  renderSteps() {
    const part = this.editPart();
    if (!part) return;
    const t = this.curTrack();
    const tlen = trackLen(part, this.track);
    // opening another track or part shows steps it has; from there any section can be looked at
    const at = `${this.shown}:${part.id}:${this.track}`;
    if (at !== this.pageOf) this.stepPage = Math.min(this.stepPage, Math.ceil(this.shownLen() / 16) - 1);
    this.pageOf = at;
    this.stepKeys.forEach((key, k) => {
      const i = this.stepPage * 16 + k;
      const s = part.tracks[this.track][i % tlen];
      key.num.textContent = String(i + 1);
      key.el.classList.toggle('again', i >= tlen);
      key.el.classList.toggle('on', !!s);
      key.el.classList.toggle('accent', !!s && s.vel >= 1);
      key.el.classList.toggle('ghost', !!s && s.vel <= 0.45);
      key.el.classList.toggle('maybe', !!s && (s.prob ?? 1) < 1);
      key.el.classList.toggle('held', !!s && (s.len ?? 1) > 1);
      key.el.classList.toggle('selected', this.selSteps.has(i));
      key.el.classList.toggle('beat', k % 4 === 0);
      key.slide.hidden = !(s && this.slidesInto(part, i % tlen));
      const lockText = this.lockText(s);
      key.lock.hidden = !lockText;
      key.el.title = lockText ? `Step ${i + 1} has its own ${lockText}. Hold (or right-click) to change.` : 'Click: step on or off. Hold or right-click: select it, then the knobs change this step only.';
      key.lbl.textContent = s && t.pitched ? (s.notes ?? [t.baseNote]).map(noteName).join('+').toUpperCase() : '';
    });
    this.renderStepPages();
    this.renderLength();
    this.renderStepHint();
    this.modes.renderLanes();
    this.renderPlayhead();
  }

  /** How many steps there are to page through: of the open track, or in PART of its longest one. */
  shownLen() { return this.shown === 'track' ? this.editLen() : this.editPart()?.length ?? 16; }

  /** The four section keys, one backlight each: red as far as the length goes, white the sixteen shown, pulsing where the part is now. */
  renderStepPages() {
    const part = this.editPart();
    const { modes } = this;
    if (!modes || !part) return;
    const steps = this.shown === 'part' || this.shown === 'track';
    const pages = steps ? Math.ceil(this.shownLen() / 16) : modes.bankCount();
    const on = steps ? this.stepPage : modes.bank[modes.mode];
    const now = this.heardSection();
    this.stepPages.style.setProperty('--beat', `${(60 / this.project.bpm).toFixed(3)}s`);
    this.sections.forEach((el, pg) => {
      el.classList.toggle('lit', pg < pages);
      el.classList.toggle('on', pg === on);
      el.classList.toggle('playing', pg === now);
      el.disabled = !steps && pg >= pages;
      el.title = this.shown === 'track' ? 'Tap: show these sixteen steps. Hold and let go: the track ends here. Hold and tap another: copy these steps there'
        : steps ? 'Show these sixteen steps of every track' : `The ${this.shown === 'set' ? 'songs' : 'parts'} the keys play`;
    });
  }

  /**
   * A section key: a tap shows its sixteen. In TRACK, holding it and letting go makes the track end
   * there; tapping another one while it is held copies its sixteen to that one.
   */
  bindSection(el, pg) {
    let timer = null;
    let held = false; // this press was more than a tap: no click after it
    el.addEventListener('pointerdown', (e) => {
      held = false;
      if (e.button || this.shown !== 'track') return;
      const from = this.heldSection;
      if (from && from.pg !== pg) { held = true; from.used = true; this.copySection(from.pg, pg); return; }
      const mine = { pg, long: false, used: false };
      this.heldSection = mine;
      timer = setTimeout(() => {
        if (mine.used) return;
        mine.long = held = true;
        const end = pg * 16 + 16;
        this.say(`${end === this.editLen() ? '' : `LET GO: ${this.curTrack().name} ENDS AT ${end}. `}TAP ANOTHER 16 TO COPY ${end - 15}-${end} THERE`, false, 6000);
      }, 550);
    });
    for (const type of ['pointerup', 'pointercancel', 'pointerleave']) {
      el.addEventListener(type, (e) => {
        clearTimeout(timer);
        const mine = this.heldSection;
        if (mine?.pg !== pg) return;
        this.heldSection = null;
        if (mine.used) held = true;
        else if (mine.long && type === 'pointerup' && this.shown === 'track' && el.contains(document.elementFromPoint(e.clientX, e.clientY))) this.setLength(pg);
      });
    }
    el.addEventListener('contextmenu', (e) => e.preventDefault());
    el.addEventListener('click', () => {
      if (held) { held = false; return; }
      this.pickSection(pg);
      if (this.shown === 'set' || this.shown === 'song') return;
      const len = this.shownLen();
      if (pg * 16 >= len) this.say(this.shown === 'track' ? `${this.curTrack().name} IS ${len} STEPS, THIS IS A REPEAT. ADD A NOTE OR HOLD THE KEY TO MAKE IT ${pg * 16 + 16}` : `${this.editPart().name} IS ${len} STEPS, THIS IS A REPEAT`, false, 3500);
    });
  }

  /**
   * The section that plays now: of the open track's own steps, of the part in PART, or the sixteen songs
   * or parts the one you hear is among. -1 when stopped, or when the part on the screen is not the one you hear.
   */
  heardSection() {
    if (!this.seq.playing || this.playStep < 0) return -1;
    if (this.shown === 'set' || this.shown === 'song') return this.modes.heardBank();
    const part = this.editPart();
    return part?.id === this.playPart ? Math.floor((this.playStep % (this.shown === 'track' ? this.editLen() : part.length)) / 16) : -1;
  }

  /** The keys and the notes go to the section that plays, but never under a finger, away from a selected step or while you edit. */
  moveAlong() {
    if (this.busy || this.selSteps.size || this.screen.drag || (this.shown !== 'track' && this.shown !== 'part')) return;
    const pg = this.heardSection();
    if (pg < 0 || pg === this.stepPage) return;
    this.stepPage = pg;
    this.hoverStep = null;
    this.renderSteps();
  }

  /** A section picked by hand. While the song plays that is the start of an edit: it stays for the time of the EDIT LOCK. */
  pickSection(pg) {
    this.touch();
    if (this.shown === 'set' || this.shown === 'song') this.modes.pickBank(pg);
    else this.showSection(pg);
  }

  // ------------------------------------------------------------------ EDIT LOCK and PART LOCK

  /** Did you edit something a moment ago? Then the keys stay where they are. */
  get busy() { return this.editUntil > performance.now(); }

  /** PART or TRACK, where the part can be locked. A phone only plays, there PART goes round by itself. */
  get inPart() { return !this.phone && (this.mode === 'part' || this.mode === 'track'); }

  /** What keeps the part going round: 'part' until you let go of it, 'edit' for a while after every edit, or null. */
  get lock() { return !this.inPart ? null : this.partLock ? 'part' : this.busy && this.seq.playing ? 'edit' : null; }

  /** Every edit comes by here: the part goes round and the keys stay for another few seconds. */
  touch() {
    const was = this.lock;
    this.editUntil = performance.now() + this.lockTime * 1000;
    if (this.inPart && this.seq.playing) this.callOffMix();
    if (this.lock !== was) this.renderLock();
    else this.modes?.renderLock();
  }

  /** What you change has to stay: a song on its way in steps back and waits. */
  callOffMix() {
    if (!this.seq.mix) return;
    const { name } = this.djNext;
    this.seq.cancelMix();
    this.renderBpm();
    this.modes.render();
    this.say(`${name} WAITS: YOU ARE CHANGING ${songName(this.project)}`, false, 4000);
  }

  /** PART LOCK on or off: the lit PART or TRACK key pressed again, or a tap on the sign. */
  togglePartLock() {
    if (!this.inPart) return;
    this.partLock = !this.partLock;
    this.editUntil = 0;
    if (this.partLock && this.seq.playing) this.callOffMix();
    if (!this.partLock) this.clearSelection();
    this.renderLock();
    this.moveAlong();
    this.say(this.partLock ? `${this.editPart().name} GOES ROUND UNTIL YOU PRESS ${this.mode.toUpperCase()} AGAIN` : this.seq.playing ? 'THE SONG GOES ON AFTER THIS PART' : 'THE SONG PLAYS ON AFTER THIS PART', false, 3000);
  }

  /** Neither lock: another mode, another song. */
  dropLocks() {
    this.partLock = false;
    this.editUntil = 0;
    this.renderLock();
  }

  renderLock() {
    this.seq.held = !!this.lock;
    this.modes?.renderLock();
    this.modes?.renderStatus();
  }

  /** Counts the EDIT LOCK down. A finger that is still down, or an open question, is still an edit. */
  tickLock() {
    if (!this.editUntil) return;
    if (this.busy && (this.fingers.size || asking())) { this.touch(); return; }
    if (this.busy) { this.modes.renderLock(); return; }
    this.codeView.leave(); // text typed but not applied yet: that is an edit
    if (this.busy) return;
    this.editUntil = 0;
    if (!this.partLock && this.inPart && this.seq.playing && this.selSteps.size) this.clearSelection();
    this.renderLock();
    if (this.shown === 'set' || this.shown === 'song') this.modes.renderPads();
    this.moveAlong();
  }

  bindLock() {
    const on = (e) => { if (e.target.closest?.('canvas, .keys, .sections, .encoders')) this.fingers.add(e.pointerId); };
    const off = (e) => { if (this.fingers.delete(e.pointerId) && this.lock) this.touch(); };
    window.addEventListener('pointerdown', on, true);
    for (const type of ['pointerup', 'pointercancel']) window.addEventListener(type, off, true);
    this.store.addEventListener('edit', (e) => { if (!['tempo', 'mute'].includes(e.detail.what)) this.touch(); }); // those two are playing, not editing
    this.seq.addEventListener('transport', () => {
      // an edit made just before PLAY counts too
      if (this.seq.playing && this.busy) this.touch(); else this.editUntil = 0;
      this.renderLock();
    });
    setInterval(() => this.tickLock(), 200);
  }

  /** How long EDIT LOCK lasts after the last edit. */
  async pickLockTime() {
    const secs = await pick('EDIT LOCK: AFTER YOUR LAST EDIT THE PART GOES ROUND FOR', LOCK_TIMES.map((s) => ({ label: `${s === this.lockTime ? '● ' : ''}${s} SECONDS`, value: s })));
    if (!secs) return;
    this.lockTime = secs;
    storage.set(LOCK_KEY, String(secs));
    this.touch();
  }

  /** Shows another sixteen steps. A step that is no longer on the screen is no longer selected, or the knobs would still turn it. */
  showSection(pg) {
    const moved = pg !== this.stepPage;
    this.stepPage = pg;
    if (moved && this.selSteps.size) this.clearSelection();
    else this.renderSteps();
  }

  /** The length in words, over the steps: − and + take away or add sixteen. */
  renderLength() {
    const part = this.editPart();
    if (!part) return;
    const len = trackLen(part, this.track);
    this.lenText.textContent = `LENGTH ${len}`;
    this.lenLess.disabled = len <= 16;
    this.lenMore.disabled = len >= 64;
  }

  /** Makes the open track end after section pg. */
  setLength(pg) {
    const part = this.editPart();
    const ti = this.track;
    const len = (pg + 1) * 16;
    const old = trackLen(part, ti);
    this.touch();
    const lost = part.tracks[ti].slice(len, old).some(Boolean);
    if (len !== old) this.store.edit('steps', () => endTrack(part, ti, len));
    for (const i of [...this.selSteps]) if (i >= len) this.selSteps.delete(i);
    this.showSection(pg);
    this.say(`${this.curTrack().name} IS ${len} STEPS${lost ? '. UNDO BRINGS THE NOTES AFTER IT BACK' : len > old ? `, ${old + 1}-${len} REPEAT ${old - 15}-${old}` : ''}`, false, 3500);
  }

  /** Copies sixteen steps of the open track over another sixteen, and shows those. */
  copySection(from, to) {
    const part = this.editPart();
    const name = (pg) => `${pg * 16 + 1}-${pg * 16 + 16}`;
    this.selSteps.clear();
    this.touch();
    this.store.edit('steps', () => copyBar(part, this.track, from, to));
    this.stepPage = to;
    this.renderSteps();
    this.codeView.syncFromPart(true);
    this.say(`${this.curTrack().name}: ${name(to)} IS A COPY OF ${name(from)} NOW`, false, 3000);
  }

  /** Before writing at step i of a track: makes it long enough. Call inside store.edit. */
  reach(part, ti, i) {
    const old = trackLen(part, ti);
    reachStep(part, ti, i);
    const len = trackLen(part, ti);
    if (len > old) this.say(`${this.project.tracks[ti].name} IS ${len} STEPS NOW`, false, 2600);
  }

  renderPlayhead() {
    const part = this.editPart();
    // a looping track shows its own steps going round; its repeats, where the part is
    const tlen = part ? trackLen(part, this.track) : 16;
    const at = part && this.playStep >= 0 ? this.playStep % (this.stepPage * 16 < tlen ? tlen : part.length) : -1;
    const k = this.seq.playing && this.playPart === part?.id && Math.floor(at / 16) === this.stepPage ? at % 16 : -1;
    this.stepKeys.forEach((key, i) => key.el.classList.toggle('play', i === k));
    this.modes.renderRun(this.seq.playing && this.playStep >= 0 ? this.playStep % 16 : -1);
    const step = part && this.playStep >= 0 && this.playPart === part.id ? this.playStep % part.length : -1;
    this.modes.renderPlayhead(Math.floor(step / 16) === this.stepPage ? (step % 16) / 16 : -1);
  }

  /** The parts, the order they play in and the set, on the screen and on the keys. */
  renderParts() { this.modes.render(); }

  /**
   * Scrolls a long list to its current item when that item changes. Not on every render, so a list the
   * user has scrolled stays put until the song moves on.
   */
  follow(list, project, current) {
    const was = this.followed.get(list);
    if (was && was.project === project && was.current === current) return;
    this.followed.set(list, { project, current });
    const el = list.querySelector('.current');
    if (!el) return;
    const box = list.getBoundingClientRect();
    const at = el.getBoundingClientRect();
    if (at.top >= box.top && at.bottom <= box.bottom) return;
    list.scrollTop += at.top + at.height / 2 - (box.top + box.height / 2);
  }

  // ------------------------------------------------------------------ DJ mode

  /** Where the song sits: { set, i, gone }. A song that is in no set has the first set on the screen. */
  setAt() {
    const at = locate(this.project, this.place);
    if (at) return at;
    const set = findSet(this.place?.set) ?? allSets()[0];
    return set ? { set, i: 0, gone: true } : null;
  }

  /** The song that comes next: the one that was asked for, else the one after this in the set. */
  nextUp() {
    const diced = this.dicedNext;
    if (diced) return { name: diced.name, place: this.besidePlace(), build: () => diced };
    const at = this.cue && this.setAt();
    const i = at ? at.set.slots.findIndex((s) => s.k === this.cue) : -1;
    return i >= 0 ? { ...at.set.slots[i].song, place: placeOf(at.set, i) } : nextDjSong(this.project, this.place);
  }

  /** The song after this one as SONG shows it below its own parts, or null when this one goes round. */
  nextSong() {
    const { mix } = this.seq;
    const up = mix ? this.djNext : this.nextUp();
    // UMBRA and INFINITY go on by themselves
    if (!up || (up.place?.k === this.place?.k && up.place?.set === this.place?.set)) return null;
    const key = JSON.stringify([this.project.name, up.place, up.name, !!up.changed, !!mix]);
    if (this.aheadSong?.key === key) return this.aheadSong.song;
    const b = mix ? mix.b : up.channel ? null : up.build(); // an endless song is only written when it comes in
    const song = {
      name: up.name,
      about: b ? `KIT ${kitName(b)} · ${b.bpm} BPM` : 'WRITTEN WHEN IT COMES IN',
      parts: (b?.song ?? []).map((e) => {
        const p = b.parts.find((x) => x.id === e.part);
        return { name: p?.name ?? '??', color: p?.color ?? '#555', long: p ? `${p.length / 16} BAR${p.length > 16 ? 'S' : ''}` : '', repeat: e.repeat };
      }),
    };
    this.aheadSong = { key, song };
    return song;
  }

  /** Was the song changed since it was opened or saved? */
  get unsaved() { return this.loose || this.store.dirty; }

  /** Has UNDO something to take back? In SET that is the set first, then the open song, as SAVE keeps both. */
  get canUndo() { return this.store.undoStack.length > 0 || (this.shown === 'set' && !!this.setAt()?.set.unsaved); }

  /** From here on, changes to the song are changes since now, and UNDO goes back no further. */
  markSaved(base = null) {
    this.loose = false;
    this.store.forget(base && JSON.stringify(base));
    this.noteUnsaved();
  }

  /** Notes how the open song was saved, for as long as it has changes: a reload goes back to that. */
  noteUnsaved() {
    if (this.project.draft === 'dice' && this.store.dirty) this.project.draft = true; // yours now: it is kept like any song you started
    const note = !this.unsaved ? '' : this.loose || this.project.draft ? LOOSE : this.store.undoStack[0];
    if (!this.store.preview && note !== this.noted) { this.noted = note; storage.set(UNSAVED_KEY, note); }
    this.modes.renderSave();
  }

  /**
   * Another song takes the place of this one, stopped and at its top. That is not a change, so UNDO
   * does not go back over it.
   */
  openSong(project) {
    this.stop();
    this.dicedNext = null;
    this.selSteps.clear();
    this.ahead = null;
    this.track = 0;
    this.store.preview = false;
    this.heldKey = null;
    this.store.replace(project, false);
    this.markSaved();
    const { song, parts } = this.project;
    this.seq.fillIndex = 0;
    this.dropLocks();
    this.seq.setPlayMode(this.plays, 0);
    this.seq.partId = song[0]?.part ?? parts[0].id;
  }

  /**
   * After a reload the song and the sets are as they were saved: what was not saved is gone. A song
   * that was never saved has nothing to go back to, so it stays as it is, and SAVE flashes for it.
   */
  dropUnsaved() {
    dropDrafts();
    const note = storage.get(UNSAVED_KEY);
    if (!note) return;
    if (note === LOOSE || this.project.draft) { this.loose = true; return; }
    try {
      const was = note === '1' ? this.project : JSON.parse(note); // '1': how this was noted at first
      const song = songOf(was);
      this.store.replace(validateProject(song && !song.channel ? song.build() : was), false);
    } catch (e) { console.warn('could not go back to the saved song', e); }
    this.store.forget();
  }

  /** A song of the set, picked on the screen or on a key: it is the next one, and comes when the song that plays is over. */
  playSlot(k) {
    const at = this.setAt();
    const i = at?.set.slots.findIndex((s) => s.k === k) ?? -1;
    if (i < 0) return;
    const { song } = at.set.slots[i];
    if (!this.seq.playing) { this.loadSong(song.id, placeOf(at.set, i)); return; }
    if (this.seq.mix) { this.say('A SONG IS MIXING IN: WAIT UNTIL IT IS THERE', true); return; }
    if (!at.gone && i === at.i) {
      this.cue = null; // back to the order of the set
      this.say(`${song.name} IS PLAYING`);
    } else this.cue = k;
    this.dicedNext = null;
    this.modes.render();
  }

  /** Changes the songs of the set on the screen. It plays that way at once; SAVE SET keeps it, UNDO takes it back. */
  editSetSlots(fn) {
    const at = this.setAt();
    if (!at) return;
    // a song that was in no set is in this one from now on
    if (!locate(this.project, this.place)) this.showSet(at.set);
    const slots = [...at.set.slots];
    fn(slots);
    const draft = draftOf(at.set.id);
    if (!draftSlots(at.set.id, slots)) { this.say(NO_ROOM, true, 4000); return; }
    this.setUndo.push({ id: at.set.id, draft });
    this.modes.render();
  }

  moveSetSlot(k, to) {
    this.editSetSlots((slots) => {
      const from = slots.findIndex((s) => s.k === k);
      if (from < 0) return;
      const [slot] = slots.splice(from, 1);
      slots.splice(to > from ? to - 1 : to, 0, slot);
    });
  }

  removeSetSlot(k) {
    const slot = this.setAt()?.set.slots.find((s) => s.k === k);
    if (!slot) return;
    this.editSetSlots((slots) => slots.splice(slots.findIndex((s) => s.k === k), 1));
    this.say(`${slot.song.name} TAKEN OUT OF THE SET`, false, 2600);
  }

  addSongsToSet() {
    return addSongs(this, () => this.setAt().set, (song) => {
      this.editSetSlots((slots) => slots.push(makeSlot(song)));
      // the open song joined the set: the set goes on from there
      const at = this.setAt();
      if (at.gone && song.name === this.project.name) this.showSet(at.set);
    }, () => this.newSong(true));
  }

  /** Puts another set on the screen. What plays carries on, and the set comes after it from its first song. */
  showSet(set) {
    const { name } = this.project;
    const i = set.slots.findIndex((s) => s.song.name === name);
    this.cue = null;
    this.setPlace(i >= 0 ? placeOf(set, i) : { set: set.id, k: '', i: 0, name });
    this.modes.render();
  }

  // ------------------------------------------------------------------ save and undo

  /** SAVE keeps what the mode is about: the set, the song, or the part; in TRACK the part the track sits in. */
  async save() {
    const mode = this.shown;
    if (mode === 'set') {
      const set = this.setAt()?.set;
      if (!set?.unsaved && !this.unsaved) { this.say(`NOTHING NEW TO SAVE IN ${set?.name ?? 'THE SET'}`); return; }
      if (set?.unsaved) {
        if (!saveSlots(set.id, set.slots)) { this.say(NO_ROOM, true, 4000); return; }
        this.setUndo = [];
        this.say(`${set.name} SAVED`, false, 2600);
        this.modes.render();
      }
      if (!this.unsaved) return; // else the key flashes for the song that plays, and saves that too
    }
    if (!songOf(this.project) && !await this.nameNewSong()) return;
    const part = this.editPart();
    const { song, whole } = mode === 'song' || mode === 'set' ? { song: saveSong(this.project), whole: true }
      : savePartOf(this.project, part.id);
    if (!song) { this.say(NO_ROOM, true, 4000); return; }
    // the name of an endless song stays with the built-in one, so what was saved goes by its own
    if (whole && song.name !== this.project.name) this.renameSong(song.name);
    if (this.project.draft) { delete this.project.draft; this.store.save(); } // from here on SAVE decides what is kept
    const rest = !whole && moreToSave(this.project);
    this.markSaved(rest ? savedTwin(song, this.project) : null);
    this.say(whole ? `${song.name} SAVED: IT OPENS LIKE THIS FROM NOW ON`
      : rest ? `ONLY ${part.name} IS SAVED. MORE OF ${song.name} CHANGED: SAVE IN SONG KEEPS IT ALL`
        : `${part.name} SAVED IN ${song.name}, WITH THE SOUND OF ITS TRACKS`, false, rest ? 5000 : 3000);
    this.modes.render();
  }

  /** The first SAVE of a song asks what it is called, so that it never lands on top of another. */
  async nameNewSong() {
    const name = (await askText('NAME OF THE SONG', this.project.name))?.trim().toUpperCase().slice(0, 24);
    if (!name) return false; // also when the next song came in meanwhile
    if (songOf({ name })) { this.say(`THERE IS A ${name} ALREADY: PICK ANOTHER NAME`, true, 4000); return false; }
    if (name !== this.project.name) this.renameSong(name);
    return true;
  }

  /** UNDO takes back the last change, to the set first in SET, and stops at what was saved. It never opens another song. */
  undo() {
    if (this.shown === 'set') {
      const set = this.setAt()?.set;
      const i = this.setUndo.findLastIndex((x) => x.id === set?.id);
      if (set?.unsaved) {
        setDraft(set.id, i >= 0 ? this.setUndo.splice(i, 1)[0].draft : null);
        this.modes.render();
        this.say(`UNDONE IN ${set.name}`, false, 1200);
        return;
      }
    }
    if (!this.store.undoStack.length) { this.say('NOTHING TO UNDO'); return; }
    const was = structuredClone(this.project);
    this.touch();
    this.store.undo();
    const what = whatChanged(was, this.project);
    this.say(what ? `UNDONE: ${what}` : `UNDONE IN ${songName(this.project)}`, false, 2000);
  }

  /** The open song goes by another name, and keeps its place in the set. */
  renameSong(name) {
    const at = locate(this.project, this.place);
    this.store.edit('meta', (p) => { p.name = name; });
    if (at && !at.gone) this.setPlace({ ...placeOf(at.set, at.i), name });
    this.modes.render();
  }

  /** What the sequencer asks DJ mode for: the next song, and the handover when the mix is over. */
  bindDj() {
    this.seq.dj = {
      picked: () => !!this.cue || !!this.dicedNext,
      soon: () => !!this.dicedNext,
      waits: () => (this.mode === 'part' || this.mode === 'track') && (this.phone || this.unsaved), // it would take your changes away
      next: () => {
        this.djNext = this.nextUp();
        const b = this.djNext?.build();
        // INFINITY's next episode is built from this one; the name says which episode it is
        if (b?.infinity) this.djNext = { ...this.djNext, name: infinityLabel(b.infinity) };
        return b;
      },
      started: (plan) => {
        this.djBar = -1;
        this.say(`MIXING INTO ${this.djNext.name}${plan.cut ? ' (ECHO OUT, TEMPOS TOO FAR APART)' : ''}`, false, 4000);
        this.modes.render();
      },
      handover: (b) => {
        closeDialogs(); // they are about the song that goes
        this.setPlace(this.djNext.place);
        this.cue = null;
        const diced = this.dicedNext === b;
        if (diced) this.dicedNext = null;
        keepDraft(this.project);
        this.heldKey = null;
            this.store.replace(b, false);
        this.markSaved();
        if (diced) this.freshDice();
        this.track = 0;
        this.dropLocks();
        this.selSteps.clear();
        this.stepPage = 0;
        this.renderAll();
        this.codeView.syncFromPart(true);
        const next = this.nextUp();
        this.say(`NOW PLAYING ${b.infinity ? infinityLabel(b.infinity) : b.name}  ·  ${next ? 'NEXT ' + next.name : diced ? 'GOES ROUND. SAVE KEEPS IT' : 'LOOPING'}`, false, 4000);
      },
    };
  }

  renderEngine() {
    const e = this.store.engine;
    const status = e?.status ?? 'off';
    this.engineLed.className = `led ${status}`;
    this.engineText.textContent = status === 'error' ? 'ERROR' : status.toUpperCase();
    this.engineText.title = e?.error ?? '';
    this.playBtn.classList.toggle('on', this.seq.playing);
    if (this.seq.playing) this.playBtn.classList.remove('beckon');
  }

  pollStats() {
    const e = this.store.engine;
    const show = (text) => { this.cpuText.textContent = text; };
    if (!e?.ready) { show(''); return; }
    e.send('/status');
    if (e.stats) show(`CPU ${e.stats.cpu.toFixed(0)}%  ${e.stats.synths}V`);
  }

  // ------------------------------------------------------------------ engine + transport

  async powerOn() {
    if (this.powered || this.booting) return;
    this.overlay.classList.add('gone');
    // the overlay keeps catching taps for a moment: on touch screens the tap that starts the engine
    // is followed by a click, which must not press whatever lies underneath
    setTimeout(() => this.overlay.classList.add('off'), 450);
    this.powered = true;
    // MIDI controllers (Chrome asks once for permission; the Mac and iPad apps use CoreMIDI)
    this.midi.start().catch((e) => console.warn('MIDI unavailable', e));
    await this.startEngine();
    if (this.store.preview && this.store.engine?.ready && !this.seq.playing) this.play();
  }

  /** Tells the engine's LFO synths what each track's LFOs are doing now. */
  syncLfos() {
    const dur = stepDuration(this.project.bpm);
    this.store.engine?.setLfos(this.project.tracks.flatMap((track, ti) =>
      lfoSlots(track, dur).map(({ n, dest, ...v }) => ({ slot: ti * 2 + n, ...v }))));
  }

  masterValues() {
    return { ...this.project.master, dlyTime: stepDuration(this.project.bpm) * 3, ...this.hotValues() };
  }

  hotValues() {
    return Object.fromEntries(HOT.filter((k) => k.control).map((k) => [k.control, k.bipolar ? this.hot[k.key] * 2 - 1 : this.hot[k.key]]));
  }

  /** A hand on effect `key`: it goes where the hand says, also when it was sliding back. */
  setHot(key, unit) {
    clearTimeout(this.hotBack.get(key));
    this.hotBack.delete(key);
    const { label, rest, plays } = HOT.find((k) => k.key === key);
    if (plays && unit !== rest && !this.seq.playing) { this.say(`${label} WORKS WHILE THE SONG PLAYS`, true); return; }
    this.moveHot(key, unit);
  }

  /** The hand let go: the effect slides back to rest, and its sound with it. STUTTER stops at once. */
  releaseHot(key) {
    if (this.hotBack.has(key)) return;
    const { rest } = HOT.find((k) => k.key === key);
    const from = this.hot[key];
    if (from === rest) return;
    if (key === 'stutter') { this.setHot(key, rest); return; }
    const start = performance.now();
    const move = () => {
      const left = Math.max(0, 1 - (performance.now() - start) / HOT_BACK) ** 2;
      this.moveHot(key, rest + (from - rest) * left);
      if (left) this.hotBack.set(key, setTimeout(move, 16));
      else this.hotBack.delete(key);
    };
    move();
  }

  moveHot(key, unit) {
    const k = HOT.find((x) => x.key === key);
    // a small notch in the middle of the filter so "off" is easy to find
    if (k.bipolar && Math.abs(unit - 0.5) < 0.02) unit = 0.5;
    if (this.hot[key] === unit) return;
    if (key === 'stutter') {
      const [now, was] = [loopAt(unit), loopAt(this.hot[key])];
      if (now !== was) this.store.engine?.setMaster(now ? { stutter: 1, sliceTime: stepDuration(this.seq.tempo()) * now[1] } : { stutter: 0 });
    } else if (key === 'swing') this.seq.swingUp = unit;
    else this.store.engine?.setMaster({ [k.control]: k.bipolar ? unit * 2 - 1 : unit });
    this.hot[key] = unit;
    this.renderHot();
  }

  /** What an effect does now, in a few letters. */
  hotText(spec) { return spec.text(this.hot[spec.key], this.seq.swing(this.project)); }

  /** The effects on the four strips, from left to right. */
  get hotSpecs() { return this.strips.map((key) => HOT.find((k) => k.key === key)); }

  /** Lets go of all the effects. */
  dropHot() { for (const k of HOT) this.releaseHot(k.key); }

  /** Another effect for strip i. One that sits on another strip changes places with it. */
  async pickEffect(i) {
    const key = await pick(`EFFECT ON STRIP ${i + 1}`, HOT.map((k) => {
      const at = this.strips.indexOf(k.key);
      return { label: `${at === i ? '● ' : ''}${k.label}`, detail: at === i ? 'on this strip' : at >= 0 ? `on strip ${at + 1}, changes places` : '', value: k.key };
    }));
    const was = this.strips[i];
    if (!key || key === was) return;
    const at = this.strips.indexOf(key);
    if (at >= 0) this.strips[at] = was;
    else this.setHot(was, HOT.find((k) => k.key === was).rest); // off the panel, so it may not go on unseen
    this.strips[i] = key;
    storage.set(STRIPS_KEY, this.strips.join(' '));
    this.modes.renderStrips();
    this.renderHot();
  }

  renderHot() {
    // the HOT page key glows while any hot knob is away from rest, so it is not forgotten on another page
    const heat = Math.max(...HOT.map((k) => (k.bipolar ? Math.abs(this.hot[k.key] - 0.5) * 2 : this.hot[k.key])));
    this.pageBtns.hot.classList.toggle('live', heat > 0.001);
    if (this.page === 'hot') this.renderKnobs();
    this.modes.renderHot();
  }

  async startEngine() {
    this.pendingPlay = null;
    this.booting = true;
    const wasPlaying = this.seq.playing;
    if (wasPlaying) this.seq.stop();
    await this.store.engine?.shutdown();
    const engine = new WasmEngine();
    for (const syn of this.project.synths ?? []) engine.extraDefs.set(syn.name, b64.decode(syn.data));
    this.store.engine = engine;
    engine.addEventListener('status', () => {
      this.renderEngine();
      if (engine.status === 'error' && this.seq.playing) this.seq.stop();
    });
    this.renderEngine();
    this.say(`STARTING ${engine.label} ENGINE`);
    try {
      await engine.boot(this.masterValues(), () => usesSamples(this.project));
      this.syncLfos();
      this.say(`${engine.label} ENGINE READY`);
      if (wasPlaying) this.play();
    } catch (e) {
      console.error(e);
      this.say(`ENGINE ERROR: ${e.message} · TAP PLAY TO RETRY`.toUpperCase(), true, 6000);
    }
    this.booting = false;
  }

  togglePlay() { this.seq.playing || this.pendingPlay ? this.stop() : this.play(); }

  play() {
    if (!this.powered) { this.powerOn().then(() => this.play()); return; }
    unlockAudio();
    if (this.store.engine?.status === 'error' && !this.booting) {
      this.startEngine().then(() => { if (this.store.engine?.ready) this.play(); });
      return;
    }
    this.store.engine?.resume?.();
    // A sampler song may have been selected while a synth-only boot was finishing.
    const engine = this.store.engine;
    if (engine?.samplesPending && usesSamples(this.project)) {
      const project = this.project;
      this.pendingPlay = project;
      this.say('LOADING SAMPLES');
      engine.samplesPending.then(() => {
        if (this.pendingPlay !== project || engine !== this.store.engine) return;
        this.pendingPlay = null;
        if (project === this.project) this.play();
      });
      return;
    }
    if (!this.seq.play()) this.say('ENGINE NOT READY', true);
    else if (!this.midi.out.port && this.project.tracks.some((t) => t.midi)) this.say('NO MIDI OUT CONNECTED: ITS TRACKS PLAY THEIR OWN SOUNDS', true, 3000);
  }

  stop() {
    this.pendingPlay = null;
    const open = this.ahead;
    const slot = this.seq.queuedSong;
    this.seq.stop(); this.playStep = -1;
    this.ahead = null;
    if (open) { // the part on the screen is the one PLAY starts with
      if (slot != null) this.seq.songIndex = slot;
      this.cuePart(open, slot);
    }
    this.cue = null;
    this.dicedNext = null;
    this.renderPlayhead(); this.codeView.markStep(-1);
  }

  bindSequencer() {
    const { seq } = this;
    seq.addEventListener('step', (e) => {
      const { step, partId } = e.detail;
      this.playStep = step;
      this.playPart = partId;
      // the lights belong to the tracks on the screen: a part that still waits has none
      const waits = (this.mode === 'part' || this.mode === 'track') && this.editPart()?.id !== partId;
      const hits = waits ? null : e.detail.hits;
      if (this.seq.evolved) { this.seq.evolved = false; this.store.changed('steps'); }
      const now = performance.now();
      hits?.forEach((ti) => { this.flash[ti] = now; this.trackRows[ti].led.classList.add('hit'); });
      setTimeout(() => hits?.forEach((ti) => { this.trackRows[ti]?.led.classList.remove('hit'); }), 90);
      this.modes.step(hits);
      this.codeView.markStep(waits ? -1 : step);
      if (this.seq.mix) {
        const bar = Math.floor(this.seq.mix.step / 16);
        if (bar !== this.djBar) { this.djBar = bar; this.modes.render(); this.bpmEl.innerHTML = `<b>${this.seq.tempo().toFixed(1)}</b><small>BPM</small>`; }
      }
      this.moveAlong();
      if (step >= 0 && step % 16 === 0) this.renderStepPages();
      this.renderPlayhead();
    });
    for (const type of ['part', 'queue', 'song', 'transport']) seq.addEventListener(type, () => this.modes.render());
    seq.addEventListener('part', () => {
      if (this.ahead === seq.partId) this.ahead = null;
      if (this.ahead) { this.renderParts(); this.renderPlayhead(); return; }
      // while playing, a selected step keeps its part on the keys and knobs (see editPart)
      if (this.selSteps.size && this.seq.playing) { this.renderParts(); this.renderSteps(); return; }
      this.selSteps.clear(); this.renderParts(); this.renderSteps(); this.renderKnobs(); this.codeView.syncFromPart(true);
    });
    seq.addEventListener('transport', () => { this.renderEngine(); this.renderSteps(); });
  }

  // ------------------------------------------------------------------ editing actions

  /** From PART straight into the steps of one track. A phone has no TRACK: there it only plays the sound. */
  openTrack(i, audition = true) {
    this.selectTrack(i, audition);
    if (!this.phone) this.setMode('track');
  }

  /** A track row of PART, held: what can be done with the track, in this part first. */
  async pickTrackMenu(i) {
    this.touch();
    const t = this.project.tracks[i];
    const part = this.editPart();
    const run = await pick(`${t.name} IN ${part.name}`, [
      { label: 'CLEAR', detail: `takes its steps out of ${part.name} only`, value: () => this.clearTrack(i, part) },
      t.keep
        ? { label: 'DON\'T KEEP', detail: 'DICE changes this track again', value: () => this.toggleKeep(i) }
        : { label: 'KEEP', detail: 'DICE leaves this track as it is, in every part', value: () => this.toggleKeep(i) },
      { label: 'COPY', detail: 'a new track with this sound and these steps, in all parts, muted at first', value: () => { this.selectTrack(i); this.copyTrack(); } },
      { label: 'RENAME', detail: 'in all parts', value: () => { this.selectTrack(i); return this.renameTrack(); } },
      { label: 'DELETE', detail: 'from all parts', value: () => { this.selectTrack(i); this.removeTrack(); } },
    ]);
    if (run && this.project.tracks[i] === t) await run();
  }

  clearTrack(i, part) {
    const { name } = this.project.tracks[i];
    if (!part.tracks[i].some(Boolean)) { this.say(`${name} IS EMPTY IN ${part.name} ALREADY`); return; }
    this.selSteps.clear();
    this.store.edit('steps', () => { part.tracks[i] = part.tracks[i].map(() => null); delete part.home?.[i]; });
    this.renderAll();
    this.codeView.syncFromPart(true);
    this.say(`${name} IS OUT OF ${part.name}. UNDO BRINGS IT BACK`, false, 3000);
  }

  toggleKeep(i) {
    this.store.edit('tracks', (p) => flip(p.tracks[i], 'keep'));
    this.modes.render();
    const t = this.project.tracks[i];
    this.say(t.keep ? `${t.name} IS KEPT: DICE LEAVES IT AS IT IS` : `DICE CHANGES ${t.name} AGAIN`, false, 3000);
  }

  /**
   * The die on a part in SONG: new steps at once for every track of it. The part you hear then plays one
   * round more, so you hear all of it before the song goes on. Each roll is one UNDO.
   */
  dicePart(part = this.seq.heardPart()) {
    const { seq } = this;
    const heard = part === seq.heardPart();
    if (!this.project.tracks.some(rollRole)) { this.say('DICE HAS NO TRACK TO CHANGE: ALL ARE KEPT, OR EFFECTS AND SAMPLES', true, 3500); return; }
    this.selSteps.clear();
    let rolled = [];
    this.store.edit('steps', (p) => { rolled = dicePart(p, part); });
    if (rolled.length && heard) seq.oneMore();
    this.renderBpm();
    this.renderAll();
    this.codeView.syncFromPart(true);
    const more = !seq.playing ? '' : !heard ? ' TAP IT TO HEAR IT NEXT.' : seq.songMode && !seq.queued ? ' IT PLAYS ONCE MORE.' : '';
    this.say(rolled.length ? `NEW STEPS IN ${part.name}.${more} UNDO BRINGS THE OLD ONES BACK` : `NOTHING IN ${part.name} FOR DICE TO CHANGE`, !rolled.length, 3000);
  }

  async pickTrack() {
    const i = await pick(`TRACKS OF ${this.project.name}`, this.project.tracks.map((t, k) => ({
      label: `${k === this.track ? '● ' : ''}${k + 1}  ${t.name}`, detail: t.mute ? 'muted' : '', value: k,
    })));
    if (i != null) this.selectTrack(i, true);
  }

  /** The track before or after, round at the ends. The page stays, and the sixteen steps too where that track has them. */
  stepTrack(by) {
    const n = this.project.tracks.length;
    this.selectTrack((this.track + by + n) % n, true);
  }

  selectTrack(i, audition = false) {
    if (this.track !== i) { this.selSteps.clear(); this.codeView.leave(); }
    this.track = i;
    if (audition && !this.seq.playing && this.powered) this.seq.audition(i);
    this.renderTracks();
    this.renderKnobs();
    this.renderSteps();
    this.modes.render();
    if (this.view === 'synth') { this.synthView.showMode(); this.synthView.renderList(); }
    if (this.view === 'code' && this.shown === 'track') this.codeView.syncFromPart(true);
  }

  toggleMute(i) {
    this.store.edit('mute', (p) => { p.tracks[i].mute = !p.tracks[i].mute; });
    if (this.mode === 'part' && !this.phone && this.project.tracks[i].mute) this.say(`${this.project.tracks[i].name} IS MUTED IN EVERY PART. TO TAKE IT OUT OF THIS ONE, HOLD ITS ROW`, false, 3500);
  }
  /** M on a row. A phone has no S, so there it first ends a solo that keeps tracks quiet. */
  tapMute(i) {
    if (!this.phone || !this.project.tracks.some((t) => t.solo)) { this.toggleMute(i); return; }
    this.store.edit('mute', (p) => { for (const t of p.tracks) delete t.solo; });
    this.say('SOLO OFF');
  }
  /** What keeps tracks quiet, for the sign on the screen: a solo first, then the mutes. Null when nothing does. */
  quiet() {
    const names = (key) => this.project.tracks.filter((t) => t[key]).map((t) => t.name);
    const key = names('solo').length ? 'solo' : 'mute';
    const list = names(key);
    return list.length ? { key, text: `${key === 'solo' ? 'SOLO' : 'MUTED'} ${list.length > 1 ? list.length : list[0]}`, names: list.join(', ') } : null;
  }

  /** A tap on that sign: every track plays again. */
  endQuiet() {
    const q = this.quiet();
    if (!q) return;
    this.store.edit('mute', (p) => { for (const t of p.tracks) if (t[q.key]) flip(t, q.key); });
    this.say(q.key === 'solo' ? 'SOLO OFF' : `${q.names} ${q.names.includes(',') ? 'PLAY' : 'PLAYS'} AGAIN`);
  }

  toggleSolo(i) { this.store.edit('mute', (p) => { flip(p.tracks[i], 'solo'); }); }
  toggleArm(i) {
    this.store.edit('tracks', (p) => { flip(p.tracks[i], 'fillArm'); });
    const lit = this.project.tracks.filter((t) => t.fillArm).map((t) => t.name);
    this.say(lit.length ? `THE FILL KEY CHANGES ONLY ${lit.join(', ')}. THE OTHER TRACKS CARRY ON` : 'THE FILL KEY CHANGES EVERY TRACK', false, 3200);
  }

  /** The machines as groups for a dialog, with a dot at machine `on`. */
  machineItems(on) {
    return machineGroups().map((g) => ({
      label: g.label, detail: g.detail, items: g.machines.map((m) => ({ label: `${m.id === on ? '● ' : ''}${m.label}`, detail: m.about, value: m.id })),
    }));
  }

  /** The machine list for the selected track, open at the group of the machine it plays. */
  async pickMachine() {
    const t = this.curTrack();
    const on = t.midi ? null : t.machine;
    const home = machineGroups().find((g) => g.machines.some((m) => m.id === t.machine));
    const choice = await pickGrouped(`MACHINE · ${t.name}`, [
      ...this.machineItems(on),
      { label: `${t.midi ? '● ' : ''}MIDI OUT…`, detail: t.midi ? `channel ${t.midi.ch}` : 'an external synth', value: 'midi' },
    ], new Set(home ? [home.label] : []));
    if (choice === 'midi') this.pickMidiOut();
    else if (choice && choice !== on) this.setMachine(choice); // the same machine again would reset its sound
  }

  async addTrack() {
    if (this.project.tracks.length >= MAX_TRACKS) { this.say(`${MAX_TRACKS} TRACKS AT MOST`, true); return; }
    const machine = await pickGrouped('NEW TRACK', this.machineItems());
    if (!machine) return;
    let index = -1;
    this.store.edit('all', (p) => { index = addTrack(p, machine); });
    if (index >= 0) { this.selectTrack(index, true); this.say(`TRACK ${index + 1}: ${this.project.tracks[index].name}, IN EVERY PART`); }
  }

  copyTrack() {
    if (this.project.tracks.length >= MAX_TRACKS) { this.say(`${MAX_TRACKS} TRACKS AT MOST`, true); return; }
    let index;
    this.store.edit('all', (p) => { index = copyTrack(p, this.track); });
    this.selectTrack(index);
    this.trackRows[index].row.scrollIntoView({ block: 'nearest' });
    this.say(`COPIED TO ${this.curTrack().name} · MUTED`);
  }

  removeTrack() {
    if (this.project.tracks.length <= MIN_TRACKS) { this.say(`KEEP AT LEAST ${MIN_TRACKS} TRACKS`, true); return; }
    const name = this.curTrack().name;
    this.store.edit('all', (p) => removeTrack(p, this.track));
    this.say(`REMOVED ${name} FROM EVERY PART`, false, 3000);
  }

  async renameTrack() {
    const t = this.curTrack();
    const name = (await askText('TRACK NAME', t.name))?.toUpperCase().replace(/[^A-Z0-9.#_-]/g, '').slice(0, 8);
    if (!name || name === t.name) return;
    if (this.project.tracks.some((x) => x !== t && x.name === name)) { this.say('ANOTHER TRACK HAS THAT NAME', true); return; }
    this.store.edit('all', () => { t.name = name; });
  }

  /** Sound presets for the selected track's machine: built in, plus the ones saved in this browser. */
  async pickPreset() {
    const t = this.curTrack();
    const m = t.machine;
    const mine = userPresets(m);
    const items = [
      ...(PRESETS[m] ?? []).map(([name, params]) => ({ label: name, detail: MACHINES[m].label, value: { params } })),
      ...mine.map(([name, params]) => ({ label: `★ ${name}`, detail: 'saved here', value: { params } })),
      { label: 'SAVE AS PRESET…', detail: 'keep this sound in this browser', value: { save: true } },
      ...(mine.length ? [{ label: 'DELETE A SAVED PRESET…', detail: '', value: { del: true } }] : []),
    ];
    const choice = await pick(`PRESETS · ${MACHINES[m].label}`, items);
    if (!choice) return;
    if (choice.save) {
      const name = (await askText('PRESET NAME', t.name))?.toUpperCase().slice(0, 16);
      if (name) { saveUserPreset(m, name, t.params); this.say(`SAVED PRESET ${name}`); }
    } else if (choice.del) {
      const name = await pick('DELETE PRESET', mine.map(([n]) => ({ label: n, value: n })));
      if (name) { deleteUserPreset(m, name); this.say(`DELETED PRESET ${name}`); }
    } else {
      this.store.edit('sound', (p) => { p.tracks[this.track].params = { ...p.tracks[this.track].params, ...choice.params }; });
      this.seq.audition(this.track);
    }
  }

  /** Kits swap every sound by its role (kick, snare, bass, lead...); the patterns stay. */
  async pickKit() {
    const mine = userKits();
    const on = activeKit(this.project);
    const own = this.project.ownKit?.name;
    const mark = (name) => (name === on ? '● ' : '');
    const choice = await pick('KITS', [
      ...(on ? [{ label: `KEEP ${on}`, detail: 'make it this song\'s own kit', value: { keep: true } }] : []),
      { label: `${on ? '' : '● '}${this.project.name}`, detail: own ? `the song's own: ${own}, kept` : 'the song\'s own sounds', value: { original: true } },
      ...(own ? [{ label: 'AS IT CAME', detail: 'the sounds from before KEEP', value: { drop: true } }] : []),
      ...KITS.map((kit) => ({ label: `${mark(kit.name)}${kit.name}`, detail: kit.detail, value: { kit } })),
      ...mine.map((kit) => ({ label: `${mark(kit.name)}★ ${kit.name}`, detail: 'saved here', value: { kit } })),
      { label: 'SAVE AS KIT…', detail: 'kept in this browser', value: { save: true } },
      ...(mine.length ? [{ label: 'DELETE A SAVED KIT…', detail: '', value: { del: true } }] : []),
    ]);
    if (!choice) return;
    if (choice.keep) {
      let where;
      this.store.edit('all', (p) => { keepKit(p); where = saveSongKit(p); });
      if (where === 'full') this.say('KEPT FOR NOW, BUT NO ROOM ON THIS DEVICE TO REMEMBER IT', true, 4000);
      else this.say(`${on} IS NOW ${this.project.name}'S OWN KIT`, false, 3500);
    } else if (choice.drop) {
      this.store.edit('all', (p) => { dropOwnKit(p); saveSongKit(p); });
      this.say(`${this.project.name} SOUNDS AS IT CAME`, false, 3500);
    } else if (choice.original) {
      if (!on) { this.say('ALREADY THE SONG\'S OWN SOUNDS'); return; }
      let n = 0;
      this.store.edit('all', (p) => { n = restoreOriginalKit(p); });
      this.say(`KIT ${this.project.name}: THE SONG'S OWN SOUNDS ARE BACK ON ${n} TRACKS`, false, 3000);
    } else if (choice.save) {
      const name = (await askText('KIT NAME', this.project.name))?.toUpperCase().slice(0, 16);
      if (name) { saveUserKit(kitFromProject(this.project, name)); this.say(`SAVED KIT ${name}`); }
    } else if (choice.del) {
      const name = await pick('DELETE KIT', mine.map((kit) => ({ label: kit.name, value: kit.name })));
      if (name) { deleteUserKit(name); this.say(`DELETED KIT ${name}`); }
    } else {
      let n = 0;
      this.store.edit('all', (p) => { n = applyKit(p, choice.kit); });
      this.say(n ? `KIT ${choice.kit.name}: ${n} SOUNDS CHANGED` : 'THE ORCHESTRA KEEPS ITS OWN SOUNDS', false, 3000);
    }
  }

  setPage(pg) {
    if (pg === 'mst') { if (this.page !== 'mst') this.toggleSongPage('mst'); return; }
    if (SONG_PAGES.includes(this.page)) this.setMode('track');
    if (pg !== this.page) this.screen.noteView = null; // the STEPS page opens on the track's own notes
    this.codeView.leave();
    this.page = pg;
    this.showEntry();
    this.renderKnobs();
    this.modes.renderStatus();
  }

  /** The source of the open track's sound, in place of the picture. */
  showSource() {
    this.setMode('track');
    this.view = 'synth';
    this.renderPages();
    this.synthView.open();
  }

  /** Puts the selected track on an external synth: channel, output and timing in one list. */
  async pickMidiOut() {
    const { out } = this.midi;
    const t = this.curTrack();
    if (!await this.midi.start()) { this.say('NO MIDI HERE: USE CHROME, OR THE MAC OR IPAD APP', true, 4000); return; }
    if (!out.port && out.ports.length === 1) { out.choose(out.ports[0]); this.midiOutChanged(); }
    const users = (ch) => this.project.tracks.filter((x) => x.midi?.ch === ch).map((x) => x.name).join(', ');
    const choice = await pick(`MIDI OUT · ${t.name}`, [
      { label: 'OUTPUT', detail: out.port?.name ?? (out.ports.length ? 'choose' : 'nothing connected'), value: { output: true } },
      { label: 'TIMING', detail: `${out.trim > 0 ? '+' : ''}${out.trim} ms`, value: { timing: true } },
      ...Array.from({ length: 16 }, (_, i) => ({ label: `${t.midi?.ch === i + 1 ? '● ' : ''}CHANNEL ${i + 1}`, detail: users(i + 1), value: { ch: i + 1 } })),
    ]);
    if (!choice) return;
    if (choice.output) {
      const port = await pick(out.ports.length ? 'MIDI OUTPUT' : 'NO MIDI OUTPUT FOUND. CONNECT THE SYNTH AND TRY AGAIN. FOR A SYNTH APP ON THIS MAC, SWITCH ON THE IAC DRIVER IN AUDIO MIDI SETUP (WINDOW, SHOW MIDI STUDIO)', out.ports.map((p) => ({ label: p.name, detail: p === out.port ? 'in use' : '', value: p })));
      if (port) { out.choose(port); this.midiOutChanged(); }
      this.pickMidiOut();
    } else if (choice.timing) {
      const ms = await askText(`TIMING IN MS, ${-TRIM_MS} TO ${TRIM_MS}. MINUS PLAYS THE SYNTH EARLIER`, String(out.trim));
      if (ms != null && Number.isFinite(Number(ms))) out.setTrim(Number(ms));
      this.pickMidiOut();
    } else {
      const ti = this.project.tracks.indexOf(t);
      if (ti < 0) return; // another song was loaded meanwhile
      this.store.edit('tracks', (p) => { p.tracks[ti].midi = { ch: choice.ch }; });
      this.renderKnobs();
      this.say(out.port ? `${t.name} PLAYS ON ${out.port.name}, CHANNEL ${choice.ch}` : `${t.name}: MIDI CHANNEL ${choice.ch}, NO OUTPUT CONNECTED YET`, !out.port, 3000);
      if (!this.seq.playing) this.seq.audition(ti);
    }
  }

  setMachine(machine) {
    this.store.edit('tracks', (p) => {
      const t = p.tracks[this.track];
      const back = t.midi && t.machine === machine; // back from MIDI out: the sound it had
      delete t.midi;
      if (!back) setMachine(t, machine);
    });
    this.say(`T${this.track + 1} MACHINE: ${MACHINES[machine].label}`);
    this.seq.audition(this.track);
  }

  knobInput(i, u) {
    const item = this.knobSpecs()[i];
    if (!item) return;
    const { spec, scope } = item;
    const raw = unitToParam(spec, u);
    const ti = this.track;
    const group = `knob${i}:${scope}:${spec.key}:${ti}`;
    if (scope === 'hot') { this.setHot(spec.key, u); return; }
    if (scope === 'level') { this.store.edit('sound', (p) => { p.tracks[item.ti].mix.amp = raw; }, `knob${i}:level:${item.ti}`); return; }
    if (scope === 'gen') { this.genInput(spec, raw, group); return; }
    if (scope === 'lfo') {
      const n = Math.round(raw);
      this.store.edit('sound', (p) => {
        const lfo = p.tracks[ti].lfos[item.lfo];
        if (spec.key === 'dest') lfo.dest = this.lfoDests()[n]?.key ?? null;
        else if (spec.key === 'wave') lfo.wave = n;
        else if (spec.key === 'rate') lfo.rate = LFO_RATES[n];
        else lfo.depth = Math.abs(raw) < 0.02 ? 0 : raw;
      }, group);
      return;
    }
    if ((scope === 'param' || scope === 'mix') && this.selSteps.size) {
      // parameter lock on the selected steps
      const v = spec.key === 'transpose' ? Math.round(raw) : raw;
      this.store.edit('steps', () => {
        for (const s of this.selectedStepObjs()) s.locks = { ...(s.locks ?? {}), [spec.key]: v };
      }, group);
      this.say(`LOCK ${spec.label} ${formatParam(spec, v)}`, false, 600);
      return;
    }
    if (scope === 'param') this.store.edit('sound', (p) => { p.tracks[ti].params[spec.key] = raw; }, group);
    else if (scope === 'mix') this.store.edit('sound', (p) => { p.tracks[ti].mix[spec.key] = spec.key === 'transpose' ? Math.round(raw) : raw; }, group);
    else if (scope === 'master') this.store.edit('master', (p) => { p.master[spec.key] = raw; }, group);
    else if (scope === 'step') {
      const t = this.curTrack();
      if (spec.key === 'note') {
        const n = Math.round(raw);
        const steps = this.selectedStepObjs();
        this.store.edit('steps', (p) => {
          if (!steps.length) { p.tracks[ti].baseNote = n; return; }
          for (const s of steps) {
            const root = s.notes?.[0] ?? t.baseNote;
            s.notes = (s.notes ?? [root]).map((x) => x + (n - root));
          }
        }, group);
        if (steps.length) this.seq.audition(ti, { ...steps[0], len: 2 });
      } else {
        const v = spec.key === 'len' ? Math.round(raw) : spec.key === 'retrig' ? RETRIGS[Math.round(raw)] : spec.key === 'arp' ? ARP_WAYS[Math.round(raw)][0] : raw;
        if (spec.key === 'arp') { this.setArp(v, group); return; }
        this.store.edit('steps', () => {
          const chosen = this.selSteps.size || spec.key !== 'retrig' ? this.selectedStepObjs() : this.arpSteps().map((i) => this.editPart().tracks[this.track][i]).filter((s) => s.arp);
          for (const s of chosen) { if (v === (spec.key === 'retrig' ? 1 : '')) delete s[spec.key]; else s[spec.key] = v; }
        }, group);
      }
    }
  }

  /** ARP on the selected steps, or without any on the whole track in this part. Turned back to OFF in the same go, a step is as long as it was. */
  setArp(way, group) {
    const part = this.editPart();
    const steps = part.tracks[this.track];
    const chosen = this.arpSteps();
    if (!chosen.length || chosen.every((i) => (steps[i].arp ?? '') === way)) return;
    const was = this.arpFrom?.group === group && this.arpFrom.steps === steps ? this.arpFrom : (this.arpFrom = { group, steps, of: {} });
    this.store.edit('steps', () => {
      for (const i of chosen) {
        const s = steps[i];
        if (way) {
          const before = { len: s.len, retrig: s.retrig };
          const off = !s.arp;
          startArp(steps, i, trackLen(part, this.track), way);
          if (off) was.of[i] = { ...before, made: s.len };
        } else {
          delete s.arp;
          if (was.of[i]?.made === s.len) { s.len = was.of[i].len; if (was.of[i].retrig) s.retrig = was.of[i].retrig; else delete s.retrig; }
        }
      }
    }, group);
    if (!this.selSteps.size) this.say(`ARP ${ARP_WAYS.find(([w]) => w === way)[1]} ON ALL OF ${this.curTrack().name} IN ${part.name}. SELECT NOTES TO CHANGE ONLY THOSE`, false, 3000);
    if (!this.seq.playing) this.seq.audition(this.track, steps[chosen[0]]);
  }

  /** The selected track's GEN settings with the root that AUTO stands for (see model/key.js). */
  genKeyed() {
    return withKey(this.genView(), this.project, this.curTrack(), this.project.key ? keyOf(this.project) : this.autoKey());
  }

  /**
   * The key AUTO stands for. It stays the same for as long as TRACK is open, or the rows of the notes
   * would move under the finger while a line is written. A song without notes starts at the note of the track.
   */
  autoKey() {
    if (this.heldKey) return this.heldKey;
    if (this.keyCache === undefined) this.keyCache = songKey(this.project);
    const t = this.curTrack();
    if (this.mode !== 'track' || !t.pitched) return this.keyCache;
    const root = pc((t.baseNote ?? 48) + Math.round(t.mix?.transpose ?? 0));
    this.heldKey = this.keyCache ?? { minor: root, major: root };
    return this.heldKey;
  }

  /** The key of the song: a note and a scale, or AUTO. */
  async pickKey() {
    const now = this.project.key;
    const g = this.genKeyed();
    const scale = SCALES[g.scale][0];
    const dot = (on) => (on ? '● ' : '');
    const root = await pick('KEY OF THE SONG', [
      { label: `${dot(!now)}AUTO`, detail: 'worked out from the notes', value: -1 },
      ...ROOTS.slice(1).map((name, i) => ({ label: `${dot(now?.root === i)}${name}`, detail: '', value: i })),
    ]);
    if (root == null) return;
    let key = null;
    if (root >= 0) {
      const s = await pick(`${ROOTS[root + 1]} WHAT?`, SCALES.map(([name], i) => ({ label: `${dot(name === scale)}${name}`, detail: '', value: i })));
      if (s == null) return;
      key = { root, scale: s };
    }
    this.heldKey = null;
    this.store.edit('all', (p) => setSongKey(p, key));
    this.say(key ? `THE SONG IS IN ${ROOTS[root + 1]} ${SCALES[key.scale][0]}. THE NOTES STAY AS THEY ARE` : 'THE KEY FOLLOWS THE NOTES', false, 3000);
  }

  /** The name of the root in use on the selected track. */
  rootName() {
    const part = this.editPart();
    const steps = part ? part.tracks[this.track].slice(0, trackLen(part, this.track)) : [];
    return ROOTS[rootOf(this.curTrack(), steps, this.genKeyed()) + 1];
  }

  /** The GEN settings of the selected track. Until HITS is set, it shows the hits the track has. */
  genView() {
    const t = this.curTrack();
    const g = genOf(t);
    if (t.gen?.scale == null && this.project.key) g.scale = this.project.key.scale;
    if (t.gen?.hits == null) {
      const part = this.editPart();
      const bar = part ? Math.min(16, trackLen(part, this.track)) : 16;
      g.hits = part ? part.tracks[this.track].slice(0, bar).filter(Boolean).length : 0;
    }
    return g;
  }

  /** GEN on: the open track changes a little every time it loops. */
  genOn() {
    const i = this.track;
    const t = this.curTrack();
    if (t.gen?.on) return;
    const part = this.editPart();
    this.store.edit('tracks', (p) => {
      const g = { ...genDefaults(), ...this.genView(), on: true };
      if (g.amount < 0.01) g.amount = genDefaults().amount; // on means it changes
      // the key and register it drifts in are taken from what the track plays as GEN goes on
      if (part && p.tracks[i].pitched) g.low = floorNote(p.tracks[i], part.tracks[i].slice(0, trackLen(part, i)));
      p.tracks[i].gen = g;
      lockPattern(p, i); // it starts from what it plays now
    });
    this.say(`${t.name} NOW CHANGES A LITTLE EVERY TIME IT LOOPS. LOCK KEEPS THE ONE YOU HEAR`, false, 3200);
    this.renderKnobs();
  }

  /** LOCK: the pattern playing now becomes ordinary steps and stays. */
  genLock() {
    const i = this.track;
    const t = this.curTrack();
    if (!t.gen?.on) return;
    this.store.edit('steps', (p) => { p.tracks[i].gen.on = false; lockPattern(p, i); });
    this.say(`${t.name} IS LOCKED: IT KEEPS PLAYING THIS`, false, 3200);
    this.renderKnobs();
  }

  /** A GEN knob moved. HITS, ROTATE and DICE write a new pattern; the others shape it and the evolving. */
  genInput(spec, raw, group) {
    const ti = this.track;
    const part = this.editPart();
    if (!part) return;
    const t = this.curTrack();
    const tl = trackLen(part, ti);
    const cur = () => part.tracks[ti].slice(0, tl);
    const write = (steps) => { for (let k = 0; k < part.length; k++) part.tracks[ti][k] = k < tl ? (steps[k] ?? null) : null; };
    const g = this.genView();
    const v = spec.key === 'amount' ? (raw < 0.01 ? 0 : raw) : Math.round(raw);
    if (g[spec.key] === v && t.gen?.[spec.key] != null) return;
    g[spec.key] = v;
    // DICE on an empty track: give it some hits to put notes on
    if (spec.key === 'seed' && v > 0 && g.hits === 0) g.hits = t.pitched ? 8 : 4;
    const makes = ['hits', 'rot', 'seed'].includes(spec.key) || (g.seed > 0 && t.pitched && spec.key !== 'amount');
    this.store.edit(makes ? 'steps' : 'tracks', (p) => {
      p.tracks[ti].gen = g;
      if (!makes) return;
      // every turn starts from the pattern as it was before GEN touched it, so turning back
      // gives it back, and DICE at OFF returns your own notes
      const now = JSON.stringify(cur());
      const b = this.genBase;
      if (!b || b.part !== part.id || b.ti !== ti || b.out !== now) {
        this.genBase = { part: part.id, ti, steps: cur().map((s) => (s ? JSON.parse(JSON.stringify(s)) : null)) };
        if (t.pitched) g.low = floorNote(t, this.genBase.steps);
      }
      const out = generate(p.tracks[ti], tl, withKey(g, p, p.tracks[ti]), this.genBase.steps);
      write(out);
      this.genBase.out = JSON.stringify(cur());
    }, group);
    for (const i of [...this.selSteps]) if (!part.tracks[ti][i]) this.selSteps.delete(i);
  }

  knobReset(i) {
    const item = this.knobSpecs()[i];
    if (!item) return;
    const { spec, scope } = item;
    if ((scope === 'param' || scope === 'mix') && this.selSteps.size) {
      this.store.edit('steps', () => {
        for (const s of this.selectedStepObjs()) if (s.locks) { delete s.locks[spec.key]; if (!Object.keys(s.locks).length) delete s.locks; }
      });
      this.say(`UNLOCK ${spec.label}`);
      return;
    }
    this.knobInput(i, paramToUnit(spec, spec.def));
  }

  bindStepKey(el, k) {
    let timer = null;
    let longPressed = false;
    // A ctrl-click on a Mac and a long press on Android also send 'contextmenu' after the
    // pointer events have already selected the step; without this it would be deselected again.
    let skipMenu = false;
    const select = (fn) => { skipMenu = true; fn(); };
    el.addEventListener('pointerdown', (e) => {
      skipMenu = false;
      if (e.button === 2) return;
      this.touch();
      const i = this.stepPage * 16 + k;
      if (e.shiftKey || e.metaKey || e.ctrlKey) { select(() => this.toggleSelect(i)); return; }
      longPressed = false;
      timer = setTimeout(() => { longPressed = true; select(() => this.holdSelect(i)); }, 280);
    });
    el.addEventListener('pointerup', (e) => {
      if (e.button === 2 || e.shiftKey || e.metaKey || e.ctrlKey) return;
      clearTimeout(timer);
      const i = this.stepPage * 16 + k;
      if (longPressed) return;
      if (this.selSteps.has(i)) { this.clearSelection(); return; }
      this.toggleStep(i);
    });
    el.addEventListener('pointerleave', () => { clearTimeout(timer); if (this.hoverStep != null) { this.hoverStep = null; this.renderStepHint(); } });
    el.addEventListener('pointercancel', () => clearTimeout(timer));
    el.addEventListener('pointerenter', (e) => {
      if (e.pointerType !== 'mouse') return;
      this.hoverStep = this.stepPage * 16 + k;
      this.renderStepHint();
    });
    el.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      clearTimeout(timer);
      if (skipMenu) { skipMenu = false; return; }
      const i = this.stepPage * 16 + k;
      this.toggleSelect(i);
    });
  }

  /** Steps of the selected track in the part being edited. */
  editLen() { const part = this.editPart(); return part ? trackLen(part, this.track) : 0; }

  holdSelect(i) {
    this.touch();
    const part = this.editPart();
    this.ownStep(part, i);
    this.pinId = part.id;
    this.selSteps = new Set([i]);
    if (SONG_PAGES.includes(this.page) || this.page === 'hot') this.page = 'trig';
    this.renderPages();
    this.renderSteps();
    this.renderKnobs();
  }

  /** Select just this step, or let go of it when it is the one selected. */
  toggleOnly(i) {
    if (this.selSteps.size === 1 && this.selSteps.has(i)) this.clearSelection();
    else this.holdSelect(i);
  }

  toggleSelect(i) {
    this.touch();
    const part = this.editPart();
    this.ownStep(part, i);
    this.pinId = part.id;
    this.selSteps.has(i) ? this.selSteps.delete(i) : this.selSteps.add(i);
    if (!this.selSteps.size) { this.selSteps.add(i); this.clearSelection(); return; }
    this.renderSteps();
    this.renderKnobs();
  }

  /** Makes sure there is a step at i to select: a repeat becomes the track's own, an empty one gets a note. */
  ownStep(part, i) {
    const ti = this.track;
    if (!part.tracks[ti][i % trackLen(part, ti)]) this.toggleStep(i);
    else if (i >= trackLen(part, ti)) this.store.edit('steps', () => this.reach(part, ti, i));
  }

  toggleStep(i) {
    this.codeView.leave(); // text typed but not applied yet comes first
    const part = this.editPart();
    const t = this.curTrack();
    const had = !!part.tracks[this.track][i % trackLen(part, this.track)];
    this.selSteps.clear();
    this.store.edit('steps', () => {
      this.reach(part, this.track, i);
      if (had) { part.tracks[this.track][i] = null; return; }
      const prevNote = part.tracks[this.track].slice(0, i).reverse().find((s) => s?.notes)?.notes;
      part.tracks[this.track][i] = { vel: 0.8, prob: 1, len: 1, ...(t.pitched ? { notes: prevNote ? [...prevNote] : [t.baseNote] } : {}) };
    });
    if (!had && !this.seq.playing) this.seq.audition(this.track, part.tracks[this.track][i]);
  }

  cuePart(id, songIdx = null) {
    this.seq.cue(id, songIdx);
    if (!this.seq.playing) { this.selSteps.clear(); this.renderAll(); this.codeView.syncFromPart(true); }
    else this.say(`NEXT: ${this.project.parts.find((p) => p.id === id)?.name}`);
  }

  /** True, with a message, when there is no key left for another part. */
  get partsFull() {
    if (this.project.parts.length < MAX_PARTS) return false;
    this.say(`${MAX_PARTS} PARTS AT MOST`, true);
    return true;
  }

  /** One more part, at the end of the order. A repeat is the same part again; a copy is a part of its own. */
  async addPart() {
    const { parts, fills = [] } = this.project;
    const how = await pick('ADD A PART', [
      { label: 'NEW', detail: 'empty', value: 'new' },
      { label: 'REPEAT', detail: 'the same part again: change one and all change', value: 'repeat' },
      { label: 'COPY', detail: 'starts the same, then goes its own way', value: 'copy' },
    ]);
    if (how === 'new') this.newPart();
    if (how !== 'repeat' && how !== 'copy') return;
    const from = parts.filter((p) => how === 'copy' || !fills.includes(p.id));
    const part = from.length < 2 ? from[0] : await pick(`${how.toUpperCase()} WHICH PART?`, from.map((p) => ({ label: p.name, detail: fills.includes(p.id) ? 'fill' : '', value: p })));
    if (!part) return;
    if (how === 'copy') { this.copyPart(part, this.project.song.length); return; }
    this.addSlotAt(part.id);
    this.say(`${part.name} REPEATS AS NUMBER ${this.project.song.length}. DRAG IT TO WHERE IT SHOULD PLAY`, false, 3500);
  }

  newPart() {
    if (this.partsFull) return;
    const { tracks, parts } = this.project;
    let n = 1;
    while (parts.some((p) => p.name === `PART ${n}`)) n++;
    const part = makePart(`PART ${n}`, tracks, '', 16, PART_COLORS[parts.length % PART_COLORS.length]);
    const at = this.project.song.length;
    this.putPart(part, at);
    if (!this.seq.playing) this.jumpSong(at);
    this.say(`${part.name} IS NUMBER ${at + 1}, STILL EMPTY. ${this.seq.playing ? 'TO WRITE IT, PRESS PART AND PICK IT AT THE TOP' : 'PRESS PART TO WRITE IT'}`, false, 3500);
  }

  /** A new part and its place in the order, as one change. */
  putPart(part, at) {
    this.store.edit('parts', (p) => { p.parts.push(part); this.seq.editForm(() => addSlot(p, part.id, at)); });
  }

  /** A copy with a name of its own, right after the part it comes from unless `at` says where. */
  copyPart(src = this.editPart(), at = null) {
    if (this.partsFull) return;
    const { parts, song } = this.project;
    const base = src.name.replace(/ \d+$/, '').slice(0, 7);
    let n = 2;
    while (parts.some((p) => p.name === `${base} ${n}`)) n++;
    const copy = clonePart(src, `${base} ${n}`);
    if (this.project.fills?.includes(src.id)) { // a copy of a fill is a fill
      this.store.edit('parts', (p) => { p.parts.push(copy); toggleFill(p, copy.id); });
      if (at == null) this.openPart(copy.id);
      this.say(`${copy.name} IS A COPY OF ${src.name}`, false, 3000);
      return;
    }
    const now = song[this.seq.songIndex]?.part === src.id ? this.seq.songIndex : song.findIndex((e) => e.part === src.id);
    const to = at ?? (now < 0 ? song.length : now + 1);
    this.putPart(copy, to);
    if (at == null) this.openPart(copy.id, to);
    else if (!this.seq.playing) this.jumpSong(to);
    this.say(`${copy.name} IS A COPY OF ${src.name}, NUMBER ${to + 1} OF THE SONG`, false, 3500);
  }

  /** PART: any part of the song, fills too. */
  async pickPart() {
    const { parts, fills = [], name } = this.project;
    const open = this.editPart().id;
    const id = await pick(`PARTS OF ${name}`, parts.map((p) => ({
      label: `${p.id === open ? '● ' : ''}${p.name}`, detail: fills.includes(p.id) ? 'fill' : '', value: p.id,
    })));
    if (id && this.project.parts.some((p) => p.id === id)) this.openPart(id);
  }

  async renamePart(id = this.seq.partId) {
    const part = this.project.parts.find((p) => p.id === id);
    const name = await askText('PART NAME', part.name);
    if (name) this.store.edit('parts', () => { part.name = name.toUpperCase().slice(0, 10); });
  }

  clearPart() {
    const part = this.editPart();
    this.store.edit('steps', () => { part.tracks = part.tracks.map(() => new Array(part.length).fill(null)); });
    this.say(`CLEARED ${part.name}`);
  }

  /** What a long press on a part offers. A repeat or a copy lands right under it. */
  async pickEntry(entry) {
    if (!entry?.part) return;
    const { slot, part, name, fill } = entry;
    const after = () => { const i = this.project.song.indexOf(slot); return i < 0 ? this.project.song.length : i + 1; };
    const run = await pick(name, [
      ...(fill ? [] : [{ label: 'REPEAT', detail: 'the same part again: change one and all change', value: () => {
        const at = after();
        this.addSlotAt(part.id, at);
        this.say(`${name} REPEATS AS NUMBER ${at + 1}`, false, 3000);
      } }]),
      { label: 'COPY', detail: 'starts the same, then goes its own way', value: () => this.copyPart(part, after()) },
      { label: 'RENAME', detail: slot && this.project.song.some((e) => e !== slot && e.part === part.id) ? 'its repeats too' : '', value: () => this.renamePart(part.id) },
      { label: 'DELETE', detail: '', value: () => this.deleteEntry(entry) },
    ]);
    if (run) await run();
  }

  /** Deletes a row of the song. A repeat only leaves its place; the last one of a part takes the part along. */
  deleteEntry(entry) {
    if (!entry) return;
    const { song } = this.project;
    const { slot, part, name } = entry;
    const stays = slot && (!part || song.some((e) => e !== slot && e.part === part.id) || this.project.fills?.includes(part.id));
    if (slot && song.length <= 1) { this.say('KEEP AT LEAST ONE PART', true); return; }
    if (!stays) { this.deletePart(part); return; }
    this.removeSong(song.indexOf(slot));
    this.say(`DELETED ${name}. UNDO BRINGS IT BACK`, false, 3000);
  }

  deletePart(part = this.editPart()) {
    const { parts, song } = this.project;
    const { seq } = this;
    const inOrder = song.some((e) => e.part === part.id);
    if (parts.length <= 1 || (inOrder && song.every((e) => e.part === part.id))) { this.say('KEEP AT LEAST ONE PART', true); return; }
    const idx = parts.indexOf(part);
    const open = seq.partId === part.id;
    if (seq.queued === part.id) seq.unqueue();
    this.store.edit('parts', (p) => {
      p.parts.splice(idx, 1);
      seq.editForm(() => { p.song = p.song.filter((s) => s.part !== part.id); });
      p.fills = (p.fills ?? []).filter((id) => id !== part.id);
      p.fillPart = p.fills[0] ?? null;
    });
    if (open) {
      // what was playing is gone: the part that follows takes over at once
      const { song: left } = this.project;
      if (inOrder && left.length) { seq.songIndex %= left.length; seq.songRepeat = 0; seq.slotGone = false; }
      seq.partId = (inOrder && left[seq.songIndex]?.part) || this.project.parts[Math.max(0, idx - 1)].id;
    }
    if (this.ahead === part.id) this.ahead = null;
    this.say(`DELETED ${part.name}. UNDO BRINGS IT BACK`, false, 3000);
    this.renderAll();
    this.codeView.syncFromPart(true);
  }

  setFillPart() {
    const part = this.editPart();
    let on = false;
    this.store.edit('parts', (p) => { on = toggleFill(p, part.id); });
    if (on) this.seq.fillIndex = this.project.fills.indexOf(part.id);
    this.renderParts();
    this.say(on ? `${part.name} IS A FILL` : `${part.name} IS NO LONGER A FILL`);
  }

  cycleFill() {
    const n = fillParts(this.project).length;
    if (!n) { this.say('NO FILL YET: OPEN A PART AND PICK MAKE IT A FILL UNDER MORE', true); return; }
    this.seq.fillIndex = (this.seq.fillIndex + 1) % n;
    this.renderParts();
  }

  /** Adds a new one-bar drum fill to the song and makes it the one FILL plays. Nothing is replaced. */
  newFill() {
    if (this.partsFull) return;
    const { tracks, parts } = this.project;
    const kick = tracks.findIndex((t) => t.machine === 'kick');
    const now = parts.find((p) => p.id === this.seq.partId);
    const made = randomFill(tracks, kick < 0 ? null : now?.tracks[kick]);
    if (!made) { this.say('A NEW FILL NEEDS A KICK TRACK', true); return; }
    let n = parts.some((p) => p.name === 'FILL') ? 2 : 1; // some songs have a FILL without a number
    while (parts.some((p) => p.name === `FILL ${n}`)) n++;
    const part = makePart(`FILL ${n}`, tracks, made.text, 16, PART_COLORS[parts.length % PART_COLORS.length]);
    this.store.edit('parts', (p) => { p.parts.push(part); toggleFill(p, part.id); });
    this.seq.fillIndex = this.project.fills.indexOf(part.id);
    this.renderParts();
    this.say(`${part.name} IS A NEW DRUM FILL: TAP IT IN SONG, OR HOLD FILL`, false, 3500);
  }

  bindFill() {
    let downAt = 0;
    const on = () => {
      const fill = this.seq.fillPart();
      if (!fill) { this.say('NO FILL YET: OPEN A PART AND PICK MAKE IT A FILL UNDER MORE', true, 2600); return; }
      if (!this.seq.playing) { this.say('FILL WORKS WHILE THE SONG PLAYS', true); return; }
      downAt = performance.now();
      this.seq.fillHeld = true;
      this.fillBtn.classList.add('on');
      const armed = this.project.tracks.map((t, i) => (t.fillArm ? i + 1 : 0)).filter(Boolean);
      this.say(`FILL: ${fill.name} ON ${armed.length ? `F TRACKS ${armed.join(' ')}` : 'ALL TRACKS'}`, false, 1500);
    };
    const off = () => {
      if (this.seq.fillHeld) {
        this.seq.fillHeld = false;
        // a short tap plays the fill to the end of the bar; a hold ends when you let go
        if (performance.now() - downAt < 350) this.seq.fillTap();
      }
      this.fillBtn.classList.remove('on');
    };
    this.fillOn = on;
    this.fillOff = off;
    // STUTTER from a key: its middle speed, a sixteenth
    this.stutterOn = () => this.setHot('stutter', 0.4);
    this.stutterOff = () => this.setHot('stutter', 0);
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.dropHot(); });
    this.seq.addEventListener('transport', () => { if (!this.seq.playing) this.stutterOff(); });
  }

  /** The form: put a part in, move a slot, take one out. All of it also while the song plays. */
  addSlotAt(partId, at = this.project.song.length) { this.store.edit('song', (p) => this.seq.editForm(() => addSlot(p, partId, at))); }
  moveSlotTo(from, to) {
    if (to === from || to === from + 1) return;
    this.store.edit('song', (p) => this.seq.editForm(() => moveSlot(p, from, to)));
  }

  jumpSong(idx) {
    if (!this.seq.songMode) this.seq.setPlayMode('song', idx);
    else if (!this.seq.playing) { this.seq.songIndex = idx; this.seq.songRepeat = 0; }
    this.cuePart(this.project.song[idx].part, idx); // while playing, the jump happens when the part ends
    this.modes.render();
  }

  cycleRepeat(idx) {
    const order = [1, 2, 4, 8];
    this.store.edit('song', (p) => {
      const e = p.song[idx];
      e.repeat = order[(order.indexOf(e.repeat) + 1) % order.length] ?? 1;
    });
  }

  removeSong(idx) { this.store.edit('song', (p) => this.seq.editForm(() => p.song.splice(idx, 1))); }

  /** Rebuilds the chain from a song form, using the parts by their names. */
  async pickForm() {
    const id = await pick('SONG FORM', FORMS.map((f) => ({
      label: f.name, detail: `${f.detail} · ${chainBars(this.project, buildForm(this.project, f.id))} bars`, value: f.id,
    })));
    if (!id) return;
    const chain = buildForm(this.project, id);
    this.seq.slotGone = false;
    this.store.edit('song', (p) => { p.song = chain; });
    if (this.seq.songMode) { this.seq.songIndex = 0; this.seq.songRepeat = 0; }
    this.modes.render();
    this.say(`FORM: ${FORMS.find((f) => f.id === id).name} · ${chainBars(this.project, chain)} BARS`, false, 3000);
  }

  /** Pattern tools for the selected track in the current part. */
  async pickTool() {
    const t = this.curTrack();
    const part = this.editPart();
    const now = this.stepPage;
    const tool = await pick(`TOOLS · ${t.name} · ${part.name}`, [
      { label: `COPY ${now * 16 + 1}-${now * 16 + 16} TO...`, detail: 'the sixteen steps on the screen, over another sixteen', value: 'section' },
      { label: 'EUCLID', detail: 'spread a number of hits evenly over each bar', value: 'euclid' },
      { label: 'RANDOM', detail: 'a new pattern from the notes this track uses', value: 'random' },
      { label: 'SHIFT LEFT', detail: 'one step earlier', value: 'left' },
      { label: 'SHIFT RIGHT', detail: 'one step later', value: 'right' },
      { label: 'REVERSE', detail: 'play the track backwards', value: 'reverse' },
      { label: 'THIN', detail: 'drop every other hit', value: 'thin' },
      { label: 'CLEAR TRACK', detail: 'remove this track\'s steps in this part', value: 'clear' },
      { label: 'CLEAR LOCKS', detail: 'remove the steps\' own knob values from this track in this part', value: 'unlock' },
      { label: 'DOUBLE PART LENGTH', detail: 'repeat the whole part to twice its length', value: 'double' },
    ]);
    if (!tool || !this.project.parts.includes(part) || t !== this.curTrack()) return;
    // the tools work on the track's own steps, which can be fewer than the part's
    const steps = part.tracks[this.track].slice(0, trackLen(part, this.track));
    let next = null;
    if (tool === 'section') {
      const to = await pick(`COPY ${now * 16 + 1}-${now * 16 + 16} TO`, [0, 1, 2, 3].filter((pg) => pg !== now).map((pg) => ({
        label: `${pg * 16 + 1}-${pg * 16 + 16}`, detail: pg * 16 < steps.length ? '' : `${t.name} gets ${pg * 16 + 16} steps`, value: pg,
      })));
      if (to != null && this.project.parts.includes(part) && t === this.curTrack()) this.copySection(now, to);
      return;
    }
    if (tool === 'euclid') {
      const n = parseInt(await askText('HITS PER BAR (1-16)', '5', { type: 'number' }), 10);
      if (!(n >= 1 && n <= 16)) return;
      next = euclidFill(steps, t, n);
    } else if (tool === 'random') {
      const pct = parseInt(await askText('DENSITY % (5-100)', '40', { type: 'number' }), 10);
      if (!(pct >= 5 && pct <= 100)) return;
      next = randomize(steps, t, pct / 100);
    } else if (tool === 'left') next = shift(steps, -1);
    else if (tool === 'right') next = shift(steps, 1);
    else if (tool === 'reverse') next = reverse(steps);
    else if (tool === 'thin') next = thin(steps);
    else if (tool === 'clear') next = [];
    else if (tool === 'unlock') next = steps.map((st) => { if (!st) return st; const { locks, ...rest } = st; return rest; });
    this.selSteps.clear();
    if (tool === 'double') {
      if (part.length > 32) { this.say('A PART CAN BE 64 STEPS AT MOST', true); return; }
      // every track doubles, so tracks that loop inside the part still do
      this.store.edit('steps', () => { const lens = part.tracks.map((_, i) => trackLen(part, i)); lens.forEach((l, i) => setTrackLength(part, i, l * 2, l)); });
    } else {
      this.store.edit('steps', () => { part.tracks[this.track] = Array.from({ length: part.length }, (_, i) => next[i] ?? null); });
    }
    this.renderAll();
    this.codeView.syncFromPart(true);
    this.say(tool === 'double' ? `${part.name} IS ${part.length} STEPS NOW, EVERY TRACK REPEATS` : `${tool.toUpperCase()} · ${t.name}`);
  }

  /** A number that is dragged up and down, scrolled, or typed after a double tap: the tempo. */
  bindNumber(el, { get, set, perPixel, fine, ask }) {
    let startY = 0;
    let start = 0;
    el.addEventListener('pointerdown', (e) => { el.setPointerCapture(e.pointerId); startY = e.clientY; start = get(); });
    el.addEventListener('pointermove', (e) => { if (el.hasPointerCapture(e.pointerId)) set(start + (startY - e.clientY) * perPixel * (e.shiftKey ? fine : 1)); });
    el.addEventListener('wheel', (e) => { e.preventDefault(); set(get() - Math.sign(e.deltaY) * (e.shiftKey ? 0.1 : 1)); }, { passive: false });
    let lastTap = 0;
    el.addEventListener('pointerup', async (e) => {
      const moved = Math.abs(e.clientY - startY) > 3;
      const now = performance.now();
      if (!moved && now - lastTap < 350) {
        lastTap = 0;
        const v = parseFloat(await askText(ask, String(get()), { type: 'number' }));
        if (Number.isFinite(v)) set(v);
      } else lastTap = moved ? 0 : now;
    });
  }

  bindBpm() {
    this.bindNumber(this.bpmEl, {
      ask: 'TEMPO (BPM)', perPixel: 0.25, fine: 0.08,
      get: () => this.project.bpm,
      set: (v) => {
        const bpm = Math.round(Math.min(200, Math.max(60, v)) * 10) / 10;
        if (bpm !== this.project.bpm) this.store.edit('tempo', (p) => { p.bpm = bpm; }, 'bpm');
      },
    });
  }

  // ------------------------------------------------------------------ menus

  /** MORE: what else can be done with the set, the song, the part or the track. */
  async pickMore(mode) {
    const { project } = this;
    const set = this.setAt()?.set;
    const part = this.editPart();
    const track = this.curTrack();
    const item = (label, detail, value) => ({ label, detail, value });
    if (mode === 'part' || mode === 'track') this.touch();
    const lockTime = item('EDIT LOCK', `the song goes on ${this.lockTime} seconds after your last edit. Longer or shorter`, () => this.pickLockTime());
    const items = {
      set: () => [
        item('NEW SET', 'empty, any songs in your order', () => this.newSet()),
        item('COPY SET', `your own set with the songs of ${set.name}`, () => this.copySet(set)),
        ...(set.own ? [item('RENAME SET', '', () => this.renameSet(set)), item('DELETE SET', 'the songs stay', () => this.deleteSet(set))] : []),
      ],
      song: () => [
        item('NEW SONG', 'start empty', () => this.newSong()),
        item('SAVE AS A NEW SONG', 'under another name', async () => {
          const at = locate(project, this.place);
          if (!await keepOpenSong(this)) return;
          if (at && !at.gone) this.setPlace({ ...placeOf(at.set, at.i), name: project.name });
          this.markSaved();
          this.modes.render();
        }),
        item('RENAME SONG', '', () => this.askSongName()),
        item('SWING OF THE SONG', swingText(project.swing), () => this.pickSwing()),
        item('SAVE TO A FILE', '', () => this.exportFile()),
        item('OPEN A FILE', '', () => this.fileInput.click()),
      ],
      part: () => [
        item('COPY PART', 'starts the same, then goes its own way', () => this.copyPart()),
        item('RENAME PART', '', () => this.renamePart(part.id)),
        item((project.fills ?? []).includes(part.id) ? 'NOT A FILL ANY MORE' : 'MAKE IT A FILL', 'a fill plays at once', () => this.setFillPart()),
        item('CLEAR PART', 'takes out all its steps', () => this.clearPart()),
        item('DELETE PART', 'everywhere in the song', () => this.deletePart()),
        lockTime,
      ],
      track: () => [
        item('PATTERN TOOLS', 'euclid, random, shift, clear, double', () => this.pickTool()),
        item('COPY TRACK', 'in all parts, muted at first', () => this.copyTrack()),
        item('RENAME TRACK', '', () => this.renameTrack()),
        item('DELETE TRACK', 'from all parts', () => this.removeTrack()),
        ...(this.view === 'synth' ? [item('STEPS AND KNOBS', 'back to the picture', () => this.showEntry())] : []),
        item('HOW IT IS MADE', 'the SuperCollider source of this sound', () => this.showSource()),
        lockTime,
      ],
    }[mode]();
    const name = { set: set?.name, song: project.name, part: part.name, track: track.name }[mode];
    const run = await pick(`${mode.toUpperCase()} ${name}`, items);
    if (run) await run();
  }

  async newSet() {
    const id = await newSet(this);
    if (id) this.showSet(findSet(id));
  }

  copySet(set) {
    const copy = createSet(set.name, set.slots.map((s) => makeSlot(s.song)));
    if (!copy) { this.say(NO_ROOM, true, 4000); return; }
    this.showSet(copy);
    this.say(`${copy.name} IS YOUR COPY`, false, 2600);
  }

  async renameSet(set) {
    const name = await askText('NAME OF THE SET', set.name);
    if (name?.trim()) { renameSet(set.id, name); this.modes.render(); }
  }

  async deleteSet(set) {
    if (!await pick(`DELETE THE SET ${set.name}?`, [{ label: 'DELETE', detail: 'cannot be undone', value: true }])) return;
    deleteSet(set.id);
    this.setUndo = [];
    this.setPlace(null);
    this.modes.render();
  }

  /** The swing the song has itself. The SWING effect goes up from there. */
  async pickSwing() {
    const now = Math.round(50 + this.project.swing * 25);
    const v = await pick('SWING OF THE SONG', [...new Set([...SWINGS, now])].sort((a, b) => a - b).map((n) => ({
      label: `${n === now ? '● ' : ''}${n}%`, detail: { 50: 'straight', 67: 'triplets', 75: 'the most' }[n] ?? '', value: n,
    })));
    if (v && v !== now) this.store.edit('meta', (p) => { p.swing = (v - 50) / 25; }, 'swing');
  }

  async askSongName() {
    const name = (await askText('SONG NAME', this.project.name))?.trim().toUpperCase().slice(0, 24);
    if (!name || name === this.project.name) return;
    if (songOf({ name })) { this.say('ANOTHER SONG HAS THAT NAME', true); return; }
    this.renameSong(name);
  }

  // ------------------------------------------------------------------ files

  async exportFile() {
    // Inside a frame that blocks downloads (e.g. a hosted viewer), copy the project instead.
    if (window.top !== window) {
      try { await navigator.clipboard.writeText(this.store.exportJson()); this.say('PROJECT COPIED TO THE CLIPBOARD AS JSON', false, 3000); }
      catch { this.say('COULD NOT COPY THE PROJECT HERE', true, 3000); }
      return;
    }
    const fileName = `${this.project.name.toLowerCase().replace(/\W+/g, '-') || 'song'}.grv8.json`;
    // Inside the iPad app shell there are no downloads: hand the file to the share sheet (Save to Files, AirDrop...).
    if (window.Capacitor) {
      const file = new File([this.store.exportJson()], fileName, { type: 'application/json' });
      try {
        if (navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file] }); return; }
        await navigator.clipboard.writeText(this.store.exportJson());
        this.say('PROJECT COPIED TO THE CLIPBOARD AS JSON', false, 3000);
      } catch (e) { if (e.name !== 'AbortError') this.say('COULD NOT SHARE THE PROJECT', true, 3000); }
      return;
    }
    const blob = new Blob([this.store.exportJson()], { type: 'application/json' });
    const a = h('a', { href: URL.createObjectURL(blob), download: fileName });
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    this.say('SAVED TO FILE');
  }

  async importFile(file) {
    if (!file) return;
    try {
      const project = validateProject(JSON.parse(await file.text())); // a bad file leaves the open song alone
      const wasPlaying = this.seq.playing || !!this.pendingPlay;
      keepDraft(this.project);
      this.openSong(project);
      this.loose = true;
      this.noteUnsaved();
      this.say(`LOADED ${this.project.name}`);
      this.renderAll();
      this.codeView.syncFromPart(true);
      if (wasPlaying) this.play();
    } catch (e) {
      this.say(`LOAD FAILED: ${e.message}`.toUpperCase(), true, 4000);
    }
  }

  /** SONGS: every song in one long list, yours among them. */
  async pickSong() {
    const id = await pickFromSongs(this);
    if (id === 'new') this.newSong();
    else if (id) this.loadSong(id);
  }

  /** SET: another set. Stopped, its first song opens; while the music plays, it comes next. */
  async pickSet() {
    const now = this.setAt()?.set.id;
    const id = await pick('SETS', [
      // a phone is for playing only: sets are made and changed on bigger screens
      ...(this.phone ? [] : [{ label: '+ NEW SET', detail: 'any songs, in your order', value: 'new' }]),
      ...allSets().map((s) => ({ label: `${s.id === now ? '● ' : ''}${s.name}`, detail: `${s.about} · ${s.slots.length === 1 && s.slots[0].song.channel ? '∞' : s.slots.length}`, value: s.id })),
    ]);
    if (id === 'new') { this.newSet(); return; }
    const set = id && findSet(id);
    if (!set) return;
    if (this.seq.playing || !set.slots.length) this.showSet(set);
    else this.loadSong(set.slots[0].song.id, placeOf(set, 0));
  }

  setPlace(place) {
    this.place = place ?? null;
    storage.set(PLACE_KEY, JSON.stringify(this.place));
  }

  /** Replaces the project with an empty song, on the starter sounds or on this song's sounds. `inSet`: it also joins the set on the screen, under a name you choose. */
  async newSong(inSet = false) {
    const choice = await pick('NEW SONG', [
      { label: 'EMPTY', detail: 'one empty part, the eight starter sounds, 120 BPM', value: 'starter' },
      { label: 'DICE', detail: 'a whole song at random: style, key, tempo, sounds and parts', value: 'dice' },
      { label: 'KEEP THESE SOUNDS', detail: `one empty part, ${this.project.name}'s tracks and tempo, no notes`, value: 'keep' },
    ]);
    if (!choice) return;
    if (choice === 'dice') { if (inSet) this.diceIntoSet(); else await this.diceSong(); return; }
    const fresh = emptyProject(choice === 'keep' ? this.project : null);
    fresh.name = freeSongName(fresh.name);
    fresh.song = [{ part: fresh.parts[0].id, repeat: 1 }];
    let joined = null;
    if (inSet) {
      const name = (await askText('NAME OF THE SONG', fresh.name))?.trim().toUpperCase().slice(0, 24);
      if (!name) return;
      if (songOf({ name })) { this.say(`THERE IS A ${name} ALREADY: PICK ANOTHER NAME`, true, 4000); return; }
      fresh.name = name;
      joined = keepSong(fresh, name);
      if (!joined) { this.say(NO_ROOM, true, 4000); return; }
      this.editSetSlots((slots) => slots.push(makeSlot(joined)));
    }
    const set = this.setAt()?.set;
    fresh.draft = joined ? 'set' : true; // until it is saved
    this.cue = null;
    keepDraft(this.project);
    this.openSong(fresh);
    if (joined) this.setPlace(placeOf(set, set.slots.length - 1));
    this.page = 'trig';
    this.setMode('track'); // nothing to put in order yet: write the one part
    this.renderAll();
    this.codeView.syncFromPart(true);
    this.say(`${fresh.name}${joined ? ` IS IN ${set.name}` : ''}: TAP STEPS TO WRITE. PART SHOWS ALL ITS TRACKS`, false, 4000);
  }

  /** A song at random that no other goes by the name of. */
  rollSong() {
    return { ...diceSong(undefined, { taken: [...allSongs().map((s) => s.name), this.project.name] }), draft: 'dice' };
  }

  /**
   * DICE for a whole song. While a song plays, the new one mixes in when the part that plays ends, and
   * then goes round until another is picked. While nothing plays it is opened. The song it takes the
   * place of stays as it was saved; changes that were not saved are asked about first.
   */
  async diceSong() {
    if (this.store.dirty && !this.project.draft) {
      const { name } = this.project;
      const what = await pick(`${name} HAS CHANGES THAT ARE NOT SAVED`, [
        { label: 'SAVE THEM FIRST', detail: `${name} opens like this from now on`, value: 'save' },
        { label: 'LET THEM GO', detail: `${name} stays as it was saved`, value: 'go' },
      ]);
      if (!what || this.project.name !== name) return;
      if (what === 'save') await this.save();
    }
    const song = this.rollSong();
    if (this.seq.playing) {
      this.cue = null;
      this.dicedNext = song;
      this.modes.render();
      this.say(`${song.name}: ${diceAbout(song)}. ${this.seq.mix ? `IT COMES AFTER ${songName(this.seq.mix.b)}` : `IT MIXES IN WHEN ${this.seq.heardPart().name} ENDS`}`, false, 4000);
      return;
    }
    const kept = keepDraft(this.project);
    const place = this.besidePlace();
    this.openSong(song);
    this.setPlace(place);
    this.freshDice();
    this.renderAll();
    this.codeView.syncFromPart(true);
    this.say(`${song.name}: ${diceAbout(song)}. ${kept ? `${kept.name} IS KEPT AMONG YOUR SONGS` : 'SAVE KEEPS IT'}`, false, 4000);
  }

  /** For a song that is in no set: the set on the screen stays. */
  besidePlace() { return { set: this.setAt()?.set.id, k: '', i: 0, name: '' }; }

  /** The open song was just diced: it was never saved, and nobody wrote in it yet. */
  freshDice() {
    this.project.draft = 'dice';
    this.loose = true;
    this.noteUnsaved();
  }

  /** SET: a diced song at the end of the set. It is among your songs from then on. */
  diceIntoSet() {
    const { draft, ...song } = this.rollSong();
    const joined = keepSong(song, song.name);
    if (!joined) { this.say(NO_ROOM, true, 4000); return; }
    this.editSetSlots((slots) => slots.push(makeSlot(joined)));
    this.modes.render();
    this.say(`${song.name} IS IN ${this.setAt()?.set.name}: ${diceAbout(song)}`, false, 4000);
  }

  /** Replaces the project with a song from the lists. `place` is its slot in the set it was picked from. */
  loadSong(id, place = null) {
    const song = findSong(id);
    if (!song) return;
    // picked from SONGS: stay in the set that is playing when it has this song too
    const now = place ? null : locate(this.project, this.place)?.set;
    const i = now ? now.slots.findIndex((x) => x.song.id === id) : -1;
    this.setPlace(place ?? (i >= 0 ? placeOf(now, i) : null));
    const wasPlaying = this.seq.playing || !!this.pendingPlay;
    const project = song.build();
    const kept = keepDraft(this.project);
    this.openSong(project);
    this.renderAll();
    this.codeView.syncFromPart(true);
    this.say(kept ? `${song.name} IS OPEN. ${kept.name} IS KEPT AMONG YOUR SONGS` : `${song.name} IS OPEN`, false, kept ? 4000 : undefined);
    if (wasPlaying) this.play();
  }

  // ------------------------------------------------------------------ keyboard

  bindKeys() {
    window.addEventListener('keydown', (e) => {
      const typing = e.target.closest?.('textarea, input, select');
      if (!this.powered && !typing) { this.powerOn(); }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !typing) {
        e.preventDefault();
        e.shiftKey ? this.store.redo() : this.undo();
        return;
      }
      if (typing) return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'c' && this.selSteps.size) { e.preventDefault(); this.copyStep(); return; }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'v' && this.selSteps.size) { e.preventDefault(); this.pasteStep(e.shiftKey); return; }
      if (e.ctrlKey || e.metaKey) return;
      if (e.code === 'Space') { e.preventDefault(); this.togglePlay(); return; }
      const mode = { z: 'set', x: 'song', c: 'part', v: 'track' }[e.key.toLowerCase()];
      if (mode && !e.repeat) { this.modes.pressMode(mode); return; }
      const editing = this.shown === 'track';
      if (e.key === 'Tab' && (editing || this.shown === 'part')) { e.preventDefault(); this.setEntry(this.entry === 'grid' ? 'text' : 'grid'); return; }
      if (e.key.toLowerCase() === 'y' && !this.phone) { this.toggleSongPage('mst'); return; }
      if (e.key.toLowerCase() === 'd') { if (!e.repeat && this.mode === 'song' && !this.phone) this.dicePart(); return; }
      if (e.key === 'Escape') { this.clearSelection(); return; }
      if (e.key.toLowerCase() === 'f') { if (!e.repeat) this.modes.fillKeyDown(); return; }
      if (e.key.toLowerCase() === 'g') { if (!e.repeat) this.stutterOn(); return; }
      if (e.code.startsWith('Digit')) {
        // the first ten of the sixteen keys; in TRACK, where those are the steps, the tracks
        const k = (parseInt(e.code.slice(5), 10) || 10) - 1;
        if (this.modes.peek && !e.shiftKey) { if (!e.repeat) this.modes.padDown(k, e.code); } // F is held: the fills
        else if (e.shiftKey || editing) {
          if (k < this.project.tracks.length) e.shiftKey ? this.toggleMute(k) : this.selectTrack(k, true);
        } else if (!e.repeat) this.modes.padDown(k, e.code);
        return;
      }
      if (!editing) return;
      const pageKey = { q: 'trig', w: 'src', e: 'mix', r: 'fx', t: 'lfo', u: 'gen', i: 'hot' }[e.key.toLowerCase()];
      if (pageKey) this.setPage(pageKey);
      if ((e.key === 'ArrowUp' || e.key === 'ArrowDown') && this.page === 'trig' && this.view === 'grid') {
        e.preventDefault();
        this.screen.scrollNotes(e.key === 'ArrowUp' ? 1 : -1);
      }
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        this.pickSection((this.stepPage + (e.key === 'ArrowRight' ? 1 : 3)) % 4);
      }
    });
    window.addEventListener('keyup', (e) => {
      if (e.key.toLowerCase() === 'f') this.modes.fillKeyUp();
      if (e.key.toLowerCase() === 'g') this.stutterOff();
      this.modes.fillUp(e.code);
      if (e.code === 'Space' && !e.target.closest?.('textarea, input')) e.preventDefault();
    });
    // Buttons give focus back after a click, so space/enter never re-press them.
    window.addEventListener('click', (e) => { const b = e.target.closest?.('button'); if (b && e.detail > 0) b.blur(); });
    // Power on from touchend/click (not pointerdown): iOS only unlocks audio there.
    installUnlock((state) => { if (state !== 'running' && this.powered) this.say('TAP ANYWHERE TO TURN SOUND BACK ON', true, 6000); });
    for (const ev of ['touchend', 'click']) window.addEventListener(ev, () => { if (!this.powered) this.powerOn(); }, { capture: true });
  }
}
