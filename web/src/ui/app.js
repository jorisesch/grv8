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
  MAX_TRACKS, MIN_TRACKS, PART_COLORS, SCENES, TRACK_LENGTHS, addTrack, captureScene, clonePart, cloneStep, copyTrack, emptyProject, fillParts, lengthAt, lengthStop, makePart, recallScene, removeTrack, restoreTrack, sceneIsOn, setMachine, setTrackLength, toggleFill, trackLen,
} from '../model/project.js';
import { allSets, findSet, findSong, locate, placeOf, saveSongKit } from '../model/sets.js';
import { bindListening } from './listening.js';
import { nextDjSong } from '../model/dj.js';
import { infinityLabel } from '../model/songs-infinity.js';
import { FORMS, addSlot, buildForm, chainBars, moveSlot } from '../model/forms.js';
import { randomFill } from '../model/drum-moves.js';
import { euclidFill, randomize, reverse, shift, thin } from '../model/patterns.js';
import { songKey } from '../model/key.js';
import { ROOTS, SCALES, HISTORY, floorNote, genDefaults, genOf, generate, rootOf, settle, withKey } from '../model/gen.js';
import { askText, pick, pickGrouped } from './dialog.js';
import { editSet, newSet, pickFromSongs } from './sets.js';
import { bindFormDrag } from './form.js';
import { Perform } from './perform.js';
import { usesSamples } from '../engine/samples.js';
import { Sequencer, stepDuration } from '../seq/sequencer.js';
import { b64 } from '../model/synthdef.js';
import { WasmEngine } from '../engine/wasm.js';
import { installUnlock, unlockAudio } from '../engine/unlock.js';
import { Midi } from '../midi/midi.js';
import { TRIM_MS } from '../midi/out.js';

const PLACE_KEY = 'grv8.place.v1';
const MODE_KEY = 'grv8.mode.v1';
const LOCK_MS = 10000; // how long the view stays put after a page pick or an edit while playing
const HOT_TRAVEL = 180; // pixels of drag from end to end: hot knobs are for playing, so they stay quick
const PAGES = ['trig', 'note', 'src', 'mix', 'fx', 'lfo', 'gen', 'mst', 'hot'];

const hz = (f) => (f >= 1000 ? `${(f / 1000).toFixed(1)}k` : `${Math.round(f)}`);
const pct = (u) => (u < 0.005 ? 'OFF' : `${Math.round(u * 100)}%`);
/** The hot knobs: on the HOT page (A to D), and in their own strip on a phone. `control` is the gb_master argument; the filter maps 0..1 to -1..1. */
const HOT = [
  {
    key: 'filter', control: 'hotFilter', label: 'FILTER', rest: 0.5, bipolar: true,
    title: 'One-knob filter on the whole mix: left closes a low pass, right opens a high pass, the middle is off. Double-click to reset.',
    text: (u) => {
      const a = (Math.abs(u * 2 - 1) - 0.04) / 0.96;
      if (a <= 0) return 'OFF';
      return u < 0.5 ? `LP ${hz(18000 * (150 / 18000) ** a)}` : `HP ${hz(30 * (7000 / 30) ** a)}`;
    },
  },
  { key: 'echo', control: 'hotEcho', label: 'ECHO', rest: 0, text: pct, title: 'Throws the whole mix into the tempo delay and stretches its tail. Double-click to reset.' },
  { key: 'wash', control: 'hotWash', label: 'WASH', rest: 0, text: pct, title: 'Dissolves the mix into a big reverb. Double-click to reset.' },
  { key: 'rise', control: 'hotRise', label: 'RISE', rest: 0, spring: true, text: pct, title: 'Build-up: the bass thins out while noise climbs. Springs back to zero when you let go, for the drop.' },
];
const RETRIGS = [1, 2, 3, 4, 6, 8];

export class App {
  constructor(root, store) {
    this.root = root;
    this.store = store;
    this.seq = new Sequencer(store);
    this.page = 'trig';
    this.view = 'grid';
    this.track = 0;
    this.stepPage = 0;
    // While the song plays, picking a step page or editing locks the screen, keys and code on that
    // part and page for LOCK_MS after the last touch, so the playhead does not take them away.
    this.hold = null; // { partId, until } while locked
    this.holdTimer = null;
    this.selSteps = new Set();
    this.hoverStep = null;
    this.playStep = -1;
    this.flash = new Float64Array(MAX_TRACKS);
    this.recording = false;
    this.message = null;
    this.powered = false;
    this.mode = storage.get(MODE_KEY) === 'perform' ? 'perform' : 'edit';
    this.cue = {}; // picked in PERFORM for what comes next: { song, kit }
    this.midi = new Midi(this);
    this.seq.midiOut = this.midi.out;
    this.build();
    this.renderMachine();
    this.bindSequencer();
    this.listening = bindListening(this.seq, () => this.stop());
    // where the song sits in a set, so DJ knows what is next (see model/sets.js)
    try { this.place = JSON.parse(storage.get(PLACE_KEY)); } catch { this.place = null; }
    this.bindDj();
    this.seq.setPlayMode('dj', 0);
    this.bindKeys();
    store.addEventListener('change', (e) => this.onChange(e.detail.what));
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
    const held = this.hold ? this.project.parts.find((p) => p.id === this.hold.partId) : null;
    return pinned ?? held ?? this.project.parts.find((p) => p.id === this.seq.partId) ?? this.project.parts[0];
  }

  /** Locks the view on what is on screen (or extends the lock) while the song plays. */
  holdView() {
    if (!this.seq.playing) return;
    const was = !!this.hold;
    this.hold = { partId: this.hold?.partId ?? this.editPart().id, until: performance.now() + LOCK_MS };
    clearTimeout(this.holdTimer);
    this.holdTimer = setTimeout(() => this.releaseView(), LOCK_MS + 20);
    if (!was) { this.renderParts(); this.renderSteps(); }
  }

  /** Ends the lock: back to following the part that plays and the playhead's page. */
  releaseView() {
    clearTimeout(this.holdTimer);
    if (!this.hold) return;
    const moved = this.hold.partId !== this.seq.partId;
    this.hold = null;
    if (this.selSteps.size) return; // a selected step keeps its own part (see editPart)
    if (this.seq.playing && this.playStep >= 0) {
      const tl = this.editLen() || 16;
      this.stepPage = Math.floor((this.playStep % tl) / 16);
    }
    this.renderAll();
    if (moved) this.codeView.syncFromPart(true);
  }

  /** Let go of the selected steps and go back to the part that plays. */
  clearSelection() {
    const moved = this.selSteps.size && this.pinId !== this.editPartIdAfterSelection();
    this.selSteps.clear();
    this.renderSteps();
    this.renderKnobs();
    if (moved) { this.renderParts(); this.codeView.syncFromPart(true); }
  }
  editPartIdAfterSelection() { return this.hold?.partId ?? this.seq.partId; }
  curTrack() { return this.project.tracks[this.track]; }
  say(text, error = false, ms = 1800) {
    this.message = { text, error, until: performance.now() + ms };
    if (this.performing) this.perform.renderStatus();
    // the screen is too small to read on a phone, so messages also show as a strip above the tab bar
    if (this.toast) {
      this.toast.textContent = text;
      this.toast.classList.toggle('error', !!error);
      this.toast.classList.add('show');
      clearTimeout(this.toastTimer);
      this.toastTimer = setTimeout(() => this.toast.classList.remove('show'), ms);
    }
  }

  /** Undo lives on the keyboard (and on the Launchkey), so messages mention it only where there is likely to be one. */
  get undoHint() { return window.matchMedia('(any-pointer: fine)').matches ? ' (CTRL+Z TO GO BACK)' : ''; }

  get phone() { return !!this.phoneMq?.matches; }

  /** PERFORM is on. A phone has one layout, which is for playing already. */
  get performing() { return this.mode === 'perform' && !this.phone; }

  /** PERFORM or EDIT: the page for playing the set, or the one for writing it. */
  setMode(mode) {
    if (mode === this.mode) return;
    this.mode = mode;
    storage.set(MODE_KEY, mode);
    this.perform.release();
    if (mode === 'perform') { this.releaseView(); this.clearSelection(); }
    this.renderMode();
  }

  renderMode() {
    if (!this.device) return;
    this.device.classList.toggle('performing', this.performing);
    for (const b of this.modeSwitch.children) {
      const on = b.dataset.mode === this.mode;
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', String(on));
    }
    this.perform.render();
  }

  /** Phone layout on or off, following the window size. */
  applyPhone() {
    document.documentElement.classList.toggle('phone', this.phone);
    if (this.phone && this.view !== 'grid') this.setView('grid');
    this.renderMode();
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
    if (!src) { this.say('HOLD A STEP FIRST, THEN COPY', true); return; }
    this.stepClip = structuredClone(src);
    const i = [...this.selSteps].sort((a, b) => a - b)[0];
    this.say(`COPIED STEP ${i + 1}. HOLD ANOTHER STEP AND PRESS PASTE`, false, 2600);
  }

  /** Paste the copied step onto every selected step: its settings, and with withNote its note too. */
  pasteStep(withNote) {
    const clip = this.stepClip;
    if (!clip) { this.say('NOTHING COPIED YET: HOLD A STEP AND PRESS COPY', true, 2400); return; }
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
      const glide = MACHINES[this.curTrack().machine]?.glide && ['trig', 'note'].includes(this.page);
      const away = this.seq.playing && part.id !== this.seq.partId ? ` IN ${part.name} (NOT PLAYING NOW)` : '';
      text = `${name}${away} SELECTED: ${glide ? 'LEN 2 OR MORE SLIDES INTO THE NEXT NOTE, VEL 100 IS AN ACCENT' : this.page === 'note' ? 'THE KNOBS CHANGE ITS NOTE, VELOCITY, LENGTH AND CHANCE' : pageOk ? 'KNOBS NOW CHANGE THIS STEP ONLY' : 'OPEN SRC OR FX, KNOBS THEN CHANGE THIS STEP ONLY'}. ${locks ? `OWN VALUES: ${locks}` : 'NO OWN VALUES YET'}. TAP IT AGAIN (OR ESC) WHEN DONE`;
      hot = true;
    } else if (this.hoverStep != null && steps[this.hoverStep]?.locks) {
      text = `STEP ${this.hoverStep + 1} HAS ITS OWN ${this.lockText(steps[this.hoverStep])}. HOLD IT TO CHANGE`;
      hot = true;
    } else if (steps.some((st) => st?.locks)) {
      text = 'RED BAR = THAT STEP HAS ITS OWN KNOB VALUES. HOLD A STEP TO SEE OR SET THEM';
    } else {
      text = 'HOLD A STEP (OR RIGHT-CLICK) TO GIVE IT ITS OWN KNOB VALUES';
    }
    this.stepTools.hidden = !sel.length;
    this.stepHint.textContent = text;
    this.stepHint.classList.toggle('hot', hot);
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

    // top bar
    this.engineLed = h('span.led');
    this.engineText = h('span.engine-status', 'OFF');
    // the readout sits in the top bar, or beside the TRACKS title where that bar has no room (iPad portrait)
    this.cpuTexts = [h('span.cpu', ''), h('span.cpu.cpu-tracks', '')];
    // the play triangle breathes green until the song first plays, so the way in is obvious (see beckon in styles.css)
    this.playBtn = h('button.transport.play.beckon', { title: 'Play (space)', on: { click: () => this.togglePlay() } }, h('i.icon-play'));
    this.stopBtn = h('button.transport.stop', { title: 'Stop', on: { click: () => this.stop() } }, h('i.icon-stop'));
    this.bpmEl = h('div.bpm', { title: 'Drag or scroll to change tempo, double-click to type' });
    this.bindBpm();
    this.nameEl = h('input.project-name', { spellcheck: false, on: { change: (e) => this.store.edit('meta', (p) => { p.name = e.target.value.toUpperCase().slice(0, 24); }) } });
    const fileInput = h('input', { type: 'file', accept: '.json,application/json', style: { display: 'none' }, on: { change: (e) => this.importFile(e.target.files[0]) } });
    this.menu = h('div.menu',
      h('button.small', { on: { click: () => this.newSong() }, title: 'Start a new empty song' }, 'NEW SONG'),
      h('button.small', { on: { click: () => this.exportFile() }, title: 'Save the project as a JSON file' }, 'SAVE'),
      h('button.small', { on: { click: () => fileInput.click() }, title: 'Load a project JSON file' }, 'LOAD'),
      h('button.small.songs', { on: { click: () => this.pickSong() }, title: 'Every song, in one list' }, 'SONGS'),
      h('button.small', { on: { click: () => this.pickSet() }, title: 'Sets: play one, make your own, change the songs and their order' }, 'SETS'),
      (this.kitBtn = h('button.small', { on: { click: () => this.pickKit() }, title: 'Swap every sound for a kit; the patterns stay. ORIGINAL brings the song\'s own sounds back.' }, 'KITS')),
      // The manual opens in a new tab. The iPad/Mac app has no tabs, so there it opens in place (it links back), and it must
      // name index.html: Capacitor serves the app's own index.html for any path without a file extension, such as manual/.
      h('a.small.help', { title: 'The GRV-8 manual', ...(window.Capacitor ? { href: 'manual/index.html' } : { href: 'manual/', target: '_blank', rel: 'noopener' }) }, '?'),
      fileInput);

    this.modeSwitch = h('div.mode-switch', { role: 'group', 'aria-label': 'Perform or edit' },
      ...Object.entries({ perform: 'Play the set: parts, fills, mutes and hot controls, large (P)', edit: 'Write songs and sounds (P)' })
        .map(([mode, title]) => h('button', { title, dataset: { mode }, on: { click: () => this.setMode(mode) } }, mode.toUpperCase())));
    const pickers = h('div.pf-picks-slot'); // filled once PERFORM is built, below
    const top = h('header.topbar',
      h('div.brand', h('span.logo', 'GRV-8'), this.modeSwitch, this.nameEl),
      pickers,
      h('div.engine', { title: 'Sound engine: SuperCollider (scsynth) running in this page' }, this.engineLed, this.engineText, this.cpuTexts[0]),
      this.menu,
      h('div.transport-group', this.stopBtn, this.playBtn, this.bpmEl));

    // track strip
    this.trackList = h('div.track-list');
    this.trackRows = [];
    this.sceneBtns = Array.from({ length: SCENES }, (_, i) => {
      const b = h('button.mini.scene', String(i + 1));
      this.bindScene(b, i);
      return b;
    });
    const action = (label, title, click) => h('button.mini', { title, 'aria-label': `${label} — ${title}`, on: { click } }, label);
    const strip = h('aside.tracks',
      h('div.panel-title.edit-head', 'TRACKS', this.cpuTexts[1], h('div.title-actions',
        action('+TRACK', `New track (up to ${MAX_TRACKS})`, () => this.addTrack()),
        action('CPY', 'Copy this track across all parts, initially muted', () => this.copyTrack()),
        action('NME', 'Rename the selected track', () => this.renameTrack()),
        action('DEL', 'Delete this track from all parts', () => this.removeTrack()))),
      this.trackList,
      h('div.scene-row', h('span.mini-label', 'SCENES'), ...this.sceneBtns, this.sceneClr = h('button.mini.scene-clr', {
        title: 'Empty a scene: press CLR, then the scene',
        on: { click: () => { this.sceneClearing = !this.sceneClearing; this.renderScenes(); } },
      }, 'CLR')),
      this.sceneHint = h('div.scene-hint'));

    // centre: screen, page keys, encoders
    this.pageBtns = Object.fromEntries(PAGES.map((pg) => [pg, h('button.page', {
      on: { click: () => this.setPage(pg) },
      title: { trig: 'Steps: note, velocity, length, chance, retrig (Q)', note: 'The notes of the selected track, large: drag them along the scale (N). On a drum track, how hard each step hits', src: 'The sound (W)', mix: 'Level, pan, sends (E)', fx: 'Insert effects for this track (R)', lfo: 'Two LFOs for this track (T)', gen: 'Generate: Euclidean rhythm, dice, scale, and how much a G track evolves (U)', mst: 'Master (Y)', hot: 'Hot knobs on the whole mix: filter, echo, wash, rise (I). Lit while one is turned up.' }[pg],
    }, pg.toUpperCase())]));
    this.recBtn = h('button.mini.toggle.rec', { on: { click: () => this.toggleRec() }, title: 'Record knob moves: while playing, SRC, MIX and FX knobs are written into the steps as they pass' }, 'REC');
    this.viewBtns = Object.fromEntries(['grid', 'code', 'synth'].map((v) => [v, h('button.page.view', {
      on: { click: () => this.setView(v) },
      title: { grid: 'Step grid (tab)', code: 'Live-code the part (tab)', synth: 'Write SynthDefs in SuperCollider' }[v],
    }, v === 'synth' ? 'SC' : v.toUpperCase())]));
    this.machineBtn = h('button.machine', { title: 'Machine (sound engine) for this track', on: { click: () => this.pickMachine() } });
    this.knobs = Array.from({ length: 8 }, (_, i) => new Knob({
      onInput: (u) => this.knobInput(i, u),
      onReset: () => this.knobReset(i),
    }));
    // on the HOT page, RISE springs back to zero when let go, as it does in the phone strip
    this.knobs.forEach((k, i) => {
      const back = () => { if (this.page === 'hot' && HOT[i]?.spring) this.setHot(HOT[i].key, HOT[i].rest); };
      k.el.addEventListener('pointerup', back);
      k.el.addEventListener('pointercancel', back);
    });
    this.screenWrap = h('div.screen', this.screen.canvas);
    this.codeWrap = h('div.code-wrap', this.codeView.el);
    this.synthWrap = h('div.code-wrap', this.synthView.el);
    const encoders = h('div.encoders', ...this.knobs.map((k) => k.el));
    const centre = h('main.centre',
      h('div.display', this.screenWrap, this.codeWrap, this.synthWrap),
      h('div.controls-row',
        h('div.pages', ...PAGES.map((pg) => this.pageBtns[pg])),
        h('div.machine-wrap', h('span.mini-label', 'MACHINE'), this.machineBtn,
          this.presetBtn = h('button.mini', { on: { click: () => (this.curTrack().midi ? this.pickMidiOut() : this.pickPreset()) } }), this.recBtn),
        h('div.pages', ...['grid', 'code', 'synth'].map((v) => this.viewBtns[v]))),
      encoders);

    // parts + song
    this.partGrid = h('div.part-grid');
    this.followed = new Map(); // the item each list was last scrolled to, see follow()
    this.fillBtn = h('button.fill', { title: 'Hold (or key F) to play the fill part in place of the pattern; tap for a fill to the end of the bar. With F lit on some tracks, only those tracks switch.' }, 'FILL');
    this.stutterBtn = h('button.fill.stutter', { title: 'Hold to loop the last sixteenth of the mix (G)', 'aria-pressed': 'false' }, 'STUTTER');
    this.fillPick = h('button.mini', { title: 'Which fill part FILL plays; click for the next one. Hold for a new drum fill: it is added to the song, the others stay' }, 'NO FILL');
    this.bindFillPick();
    this.bindFill();
    this.songList = h('div.song-list');
    this.playModes = h('div.play-modes', { role: 'group', 'aria-label': 'Play mode' },
      ...Object.entries({
        dj: 'Mix the songs of the set one into the next, then the next set; UMBRA and INFINITY play forever (J)',
        song: 'Repeat the song arrangement',
        part: 'Repeat the selected part',
      }).map(([mode, title]) => h('button.small.toggle', {
        title, dataset: { mode }, on: { click: () => this.seq.setPlayMode(mode) },
      }, mode.toUpperCase())));
    bindFormDrag(this);
    this.djLine = h('div.dj-line');
    const side = h('aside.side',
      h('div.panel-title.edit-head.parts-head', 'PARTS', h('div.title-actions',
        action('+PART', 'New empty part', () => this.newPart()),
        action('CPY', 'Copy this part', () => this.copyPart()),
        action('NME', 'Rename this part', () => this.renamePart(this.editPart().id)),
        action('CLR', 'Clear all steps of this part', () => this.clearPart()),
        action('DEL', 'Delete this part', () => this.deletePart()))),
      this.partGrid,
      h('div.fill-row', this.fillBtn, this.stutterBtn),
      h('div.fill-row', this.fillPick,
        h('button.mini', { on: { click: () => this.setFillPart() }, title: 'Mark or unmark the current part as a fill; a song can have several' }, 'FILL PART ±')),
      h('div.panel-title', this.playModes, h('div.title-actions',
        h('button.mini', { on: { click: () => this.pickForm() }, title: 'Rebuild the row from a ready-made song form' }, 'FORM'),
        h('button.mini', { on: { click: () => this.addToSong() }, title: 'Add the current part at the end. Or drag any part into the row, to where it should play' }, '+ADD'))),
      this.djLine,
      this.songList);

    // step keys
    this.stepKeys = Array.from({ length: 16 }, (_, k) => {
      const led = h('span.step-led');
      const lbl = h('span.step-label');
      const lock = h('span.step-lock');
      const slide = h('span.step-slide', { hidden: true, title: 'This note slides in from the one before' }, '⤴');
      const el = h('button.step', { dataset: { k } }, led, lbl, lock, slide, h('span.step-num', String(k + 1)));
      this.bindStepKey(el, k);
      return { el, led, lbl, lock, slide };
    });
    this.stepPages = h('div.step-pages');
    const groups = [0, 1, 2, 3].map((g) => h('div.step-group', ...this.stepKeys.slice(g * 4, g * 4 + 4).map((s) => s.el)));
    this.stepHint = h('div.step-hint');
    // copy and paste of a step's settings; shown while a step is selected
    const tool = (label, title, fn) => h('button.step-page.step-tool', { title, on: { click: fn } }, label);
    this.stepTools = h('div.step-tools', { hidden: true },
      tool('COPY', 'Copy the selected step: accent and velocity, length, chance, retrig and its own knob values (Ctrl/Cmd+C)', () => this.copyStep()),
      tool('PASTE', 'Paste those settings onto the selected steps and keep their notes (Ctrl/Cmd+V)', () => this.pasteStep(false)),
      tool('PASTE+NOTE', 'Paste the settings and the note as well (Ctrl/Cmd+Shift+V)', () => this.pasteStep(true)));
    const stepKeyRow = h('div.step-keys', ...groups);
    // editing while the song plays locks the view for a while (see holdView); the HOT page is performing, not editing
    const touch = () => this.holdView();
    stepKeyRow.addEventListener('pointerdown', touch, true);
    this.screenWrap.addEventListener('pointerdown', touch, true);
    this.screenWrap.addEventListener('wheel', touch, { capture: true, passive: true });
    encoders.addEventListener('pointerdown', () => { if (this.page !== 'hot') touch(); }, true);
    this.codeWrap.addEventListener('keydown', touch, true);
    const patternTools = action('TOOLS', 'Edit the selected track in this part', () => this.pickTool());
    const steps = h('footer.steps', stepKeyRow, h('div.step-foot', patternTools, this.stepHint, this.stepTools, this.stepPages));

    // hot knobs: four big performance controls on the whole mix. They are not saved with the song.
    this.hot = Object.fromEntries(HOT.map((k) => [k.key, k.rest]));
    this.hotSpecs = HOT; // the screen draws the HOT page from these
    this.hotKnobs = HOT.map((k) => {
      const knob = new Knob({ onInput: (u) => this.setHot(k.key, u), onReset: () => this.setHot(k.key, k.rest) });
      knob.el.classList.add('hot');
      knob.el.title = k.title;
      if (k.spring) {
        const back = () => this.setHot(k.key, k.rest);
        knob.el.addEventListener('pointerup', back);
        knob.el.addEventListener('pointercancel', back);
      }
      return knob;
    });
    const hotRow = h('section.hot-row', ...this.hotKnobs.map((k) => k.el));

    this.perform = new Perform(this, HOT);
    pickers.replaceWith(this.perform.set.el);

    this.overlay = h('div.power', { on: { click: () => this.powerOn() } },
      h('div.power-inner', h('div.logo-big', 'GRV-8'),
        this.store.preview ? h('div.power-song', '▶  ' + this.project.name) : null,
        h('div.power-sub', this.store.preview ? 'CLICK OR PRESS ANY KEY TO PLAY' : 'CLICK OR PRESS ANY KEY TO START THE ENGINE')));

    // phone: for playing only (parts, fills, hot knobs, mutes, the chain); writing is left to bigger screens.
    // The bar at the bottom holds the song (tap for the song list) next to the transport.
    this.phoneSong = h('button.phone-song', { on: { click: () => this.pickSong() }, title: 'Every song, in one list' });
    this.phoneBar = h('nav.phone-bar', this.phoneSong);
    this.toast = h('div.phone-toast');
    this.device = h('div.device', top, this.perform.el, h('div.body', strip, centre, side), hotRow, steps, this.phoneBar, this.toast);
    this.root.append(this.device, this.overlay);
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
    if (!this.project.song.length && this.seq.songMode) this.seq.setPlayMode('part', 0);
    this.keyCache = undefined;
    if (what === 'all') {
      this.cueSeen = null;
      this.track = Math.min(this.track, this.project.tracks.length - 1);
      this.renderMachine();
      for (const syn of this.project.synths ?? []) this.store.engine?.addSynthDef(syn.name, b64.decode(syn.data)).catch(() => {});
      this.selSteps.clear();
      this.seq.genHistory.clear();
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
    const p = this.project;
    this.nameEl.value = p.name;
    this.phoneSong.textContent = p.name;
    this.renderBpm();
    this.renderTracks();
    this.renderPages();
    this.renderKnobs();
    this.renderHot();
    const kit = activeKit(p);
    this.kitBtn.textContent = kit ? `KIT: ${kit}` : 'KITS';
    this.kitBtn.classList.toggle('kit-on', !!kit);
    this.renderSteps();
    this.renderParts();
    this.renderSong();
    this.renderEngine();
    this.perform.render();
  }

  renderBpm() { this.bpmEl.innerHTML = `<b>${this.project.bpm.toFixed(1)}</b><small>BPM</small>`; }

  buildTrackRows() {
    this.trackRows = this.project.tracks.map((_, i) => {
      const led = h('span.trig-led');
      const name = h('span.tname');
      const mach = h('span.tmach');
      const btn = (label, title, fn) => h('button.tbtn', { title, on: { pointerdown: (e) => e.stopPropagation(), click: (e) => { e.stopPropagation(); fn(); } } }, label);
      const mute = btn('M', 'Mute (shift+number)', () => this.toggleMute(i));
      const solo = btn('S', 'Solo', () => this.toggleSolo(i));
      const arm = btn('F', 'F lit: FILL changes only the lit tracks and the others carry on. No F lit anywhere: FILL changes every track.', () => this.toggleArm(i));
      const evo = this.evolveBtn(i);
      arm.classList.add('arm');
      evo.classList.add('evo');
      const row = h('div.track-row', { on: { pointerdown: () => this.selectTrack(i, true) } },
        h('span.tnum', String(i + 1)), led, h('div.tlabels', name, mach), mute, solo, arm, evo);
      return { row, led, name, mach, mute, solo, arm, evo };
    });
    this.trackList.replaceChildren(...this.trackRows.map((r) => r.row));
    this.trackList.classList.toggle('dense', this.trackRows.length > 8);
    this.trackList.style.setProperty('--rows', this.trackRows.length);
  }

  /** The G button: a tap switches evolving on, or off and back to the original; a hold keeps the version. */
  evolveBtn(i) {
    let timer = null;
    let held = false;
    const el = h('button.tbtn', {
      title: 'G (GEN) lit: this track evolves, changing a little every time it loops. Click again: the original returns. Hold (or shift-click): G goes off and the track keeps what you hear. GEN page: how much it changes, and BACK to earlier versions.',
      on: {
        pointerdown: (e) => {
          e.stopPropagation();
          held = false;
          clearTimeout(timer);
          timer = setTimeout(() => { held = true; this.toggleEvolve(i, true); }, 500);
        },
        pointerup: () => clearTimeout(timer),
        pointerleave: () => clearTimeout(timer),
        pointercancel: () => clearTimeout(timer),
        contextmenu: (e) => e.preventDefault(),
        click: (e) => { e.stopPropagation(); if (held) { held = false; return; } this.toggleEvolve(i, e.shiftKey); },
      },
    }, 'G');
    return el;
  }

  renderTracks() {
    const tracks = this.project.tracks;
    if (this.trackRows.length !== tracks.length) this.buildTrackRows();
    const anySolo = tracks.some((t) => t.solo);
    tracks.forEach((t, i) => {
      const r = this.trackRows[i];
      r.name.textContent = t.name;
      r.mach.textContent = this.machineLabel(t);
      r.row.classList.toggle('selected', i === this.track);
      r.row.classList.toggle('muted', t.mute || (anySolo && !t.solo));
      r.mute.classList.toggle('on', !!t.mute);
      r.solo.classList.toggle('on', !!t.solo);
      r.arm.classList.toggle('on', !!t.fillArm);
      r.evo.classList.toggle('on', !!t.gen?.on);
    });
    this.renderScenes();
    this.renderMachine();
    this.recBtn.classList.toggle('on', this.recording);
  }

  renderPages() {
    for (const pg of PAGES) this.pageBtns[pg].classList.toggle('on', this.page === pg && this.view === 'grid');
    for (const v of ['grid', 'code', 'synth']) this.viewBtns[v].classList.toggle('on', this.view === v);
    this.screenWrap.hidden = this.view !== 'grid';
    this.codeWrap.hidden = this.view !== 'code';
    this.synthWrap.hidden = this.view !== 'synth';
    if (this.stepHint) this.renderStepHint();
  }

  knobSpecs() {
    const t = this.curTrack();
    // the sound of a track on MIDI out is made on the synth
    if (['src', 'fx'].includes(this.page) && this.midi.out.plays(t)) return [];
    if (this.page === 'src') return MACHINES[t.machine].params.map((s) => ({ spec: s, scope: 'param' }));
    if (this.page === 'mix') return MIX_PARAMS.map((s) => ({ spec: s, scope: 'mix' }));
    if (this.page === 'fx') return FX_PARAMS.map((s) => ({ spec: s, scope: 'mix' }));
    if (this.page === 'mst') return MASTER_PARAMS.map((s) => ({ spec: s, scope: 'master' }));
    if (this.page === 'hot') return HOT.map((k) => ({ spec: { key: k.key, label: k.label, min: 0, max: 1, def: k.rest }, scope: 'hot', hot: k }));
    if (this.page === 'gen') {
      return [
        { spec: { key: 'hits', label: 'HITS', min: 0, max: 16, def: 4 }, scope: 'gen' },
        { spec: { key: 'rot', label: 'ROT', min: 0, max: 15, def: 0 }, scope: 'gen' },
        { spec: { key: 'seed', label: 'DICE', min: 0, max: 99, def: 0 }, scope: 'gen' },
        { spec: { key: 'range', label: 'RANGE', min: 1, max: 24, def: 12 }, scope: 'gen' },
        { spec: { key: 'scale', label: 'SCALE', min: 0, max: SCALES.length - 1, def: 0 }, scope: 'gen' },
        { spec: { key: 'root', label: 'ROOT', min: 0, max: ROOTS.length - 1, def: 0 }, scope: 'gen' },
        { spec: { key: 'amount', label: 'EVOLVE', min: 0, max: 1, def: 0.3 }, scope: 'gen' },
        { spec: { key: 'back', label: 'BACK', min: 0, max: HISTORY, def: 0 }, scope: 'gen' },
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
      { spec: { key: 'vel', label: 'VEL', min: 0.05, max: 1, def: 0.8 }, scope: 'step' },
      { spec: { key: 'len', label: 'LEN', min: 1, max: 32, def: 1 }, scope: 'step' },
      { spec: { key: 'prob', label: 'PROB', min: 0, max: 1, def: 1 }, scope: 'step' },
      { spec: { key: 'retrig', label: 'RTRG', min: 0, max: RETRIGS.length - 1, def: 0 }, scope: 'step' },
      { spec: { key: 'length', label: 'STPS', min: 0, max: TRACK_LENGTHS.length - 1, def: lengthStop(16) }, scope: 'part' },
      { spec: { key: 'swing', label: 'SWNG', min: 0, max: 1, def: 0 }, scope: 'project' },
      { spec: { key: 'bpm', label: 'BPM', min: 60, max: 200, def: 126 }, scope: 'project' },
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
      let ticks = 1;
      if (scope === 'param' || scope === 'mix') {
        const base = scope === 'param' ? t.params[spec.key] : t.mix[spec.key];
        stepMode = locks != null;
        locked = locks != null && locks[spec.key] != null;
        v = locked ? locks[spec.key] : base;
        // while a knob move is being recorded, the knob shows the value going into the steps
        if (this.recShow?.key === spec.key && performance.now() < this.recShow.until) { v = this.recShow.value; locked = true; }
        if (spec.key === 'transpose') stepUnit = 1 / 48;
      } else if (scope === 'master') {
        v = this.project.master[spec.key];
      } else if (scope === 'hot') {
        v = this.hot[spec.key];
        travel = HOT_TRAVEL;
        text = item.hot.text(v);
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
        const hist = part ? this.seq.genHistory.of(part.id, this.track) : { past: [], at: 0 };
        if (spec.key === 'back') {
          v = hist.at;
          text = v ? `-${v}` : 'NOW';
          disabled = !hist.past.length;
        } else {
          v = g[spec.key];
          text = spec.key === 'scale' ? SCALES[v][0] : spec.key === 'root' ? (v || !t.pitched ? ROOTS[v] : `AUTO (${this.rootName()})`)
            : spec.key === 'amount' ? `${Math.round(v * 100)}%` : spec.key === 'seed' ? (v ? String(v) : 'OFF') : String(v);
          if (['range', 'scale', 'root'].includes(spec.key)) disabled = !t.pitched;
        }
        if (spec.key !== 'amount') stepUnit = 1 / (spec.max - spec.min);
      } else if (scope === 'part') {
        const len = part ? trackLen(part, this.track) : 16;
        v = lengthStop(len);
        text = String(len);
        stepUnit = 1 / spec.max;
        ticks = 4;
      } else if (scope === 'project') {
        v = this.project[spec.key];
        text = spec.key === 'bpm' ? v.toFixed(1) : `${Math.round(50 + v * 25)}%`;
        if (spec.key === 'bpm') travel = 560; // 4 pixels a beat per minute
      } else {
        const s = this.selectedStepObjs()[0];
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
            text = s ? (n > 1 ? `×${n}` : 'OFF') : '--';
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
        ticks,
      });
    });
  }

  renderSteps() {
    const part = this.editPart();
    if (!part) return;
    const t = this.curTrack();
    const tlen = trackLen(part, this.track);
    const pages = Math.ceil(tlen / 16);
    if (this.stepPage >= pages) this.stepPage = pages - 1;
    const playPage = this.playStep >= 0 ? Math.floor((this.playStep % tlen) / 16) : -1;
    this.stepKeys.forEach((key, k) => {
      const i = this.stepPage * 16 + k;
      const s = i < tlen ? part.tracks[this.track][i] : null;
      key.el.classList.toggle('out', i >= tlen);
      key.el.classList.toggle('on', !!s);
      key.el.classList.toggle('accent', !!s && s.vel >= 1);
      key.el.classList.toggle('ghost', !!s && s.vel <= 0.45);
      key.el.classList.toggle('maybe', !!s && (s.prob ?? 1) < 1);
      key.el.classList.toggle('held', !!s && (s.len ?? 1) > 1);
      key.el.classList.toggle('selected', this.selSteps.has(i));
      key.el.classList.toggle('beat', k % 4 === 0);
      key.slide.hidden = !(s && this.slidesInto(part, i));
      const lockText = this.lockText(s);
      key.lock.hidden = !lockText;
      key.el.title = lockText ? `Step ${i + 1} has its own ${lockText}. Hold (or right-click) to change.` : 'Click: step on or off. Hold or right-click: select it, then the knobs change this step only.';
      key.lbl.textContent = s && t.pitched ? (s.notes ?? [t.baseNote]).map(noteName).join('+').toUpperCase() : '';
    });
    this.stepPages.replaceChildren(...Array.from({ length: 4 }, (_, pg) => h('button.step-page', {
      class: [pg === this.stepPage ? 'on' : '', pg === this.stepPage && this.hold ? 'locked' : '', pg >= pages ? 'out' : '', pg === playPage && this.seq.playing ? 'playing' : ''].join(' ').trim() || null,
      disabled: pg >= pages,
      on: { click: () => { this.stepPage = pg; this.holdView(); this.renderSteps(); } },
    }, `${pg * 16 + 1}-${pg * 16 + 16}`)));
    this.renderStepHint();
    this.renderPlayhead();
  }

  renderPlayhead() {
    const part = this.editPart();
    const at = part && this.playStep >= 0 ? this.playStep % trackLen(part, this.track) : -1;
    const k = this.seq.playing && this.seq.partId === part?.id && Math.floor(at / 16) === this.stepPage ? at % 16 : -1;
    this.stepKeys.forEach((key, i) => key.el.classList.toggle('play', i === k));
  }

  renderParts() {
    if (this.formDrag) return; // the dragged key has to stay in the page; drawn when it is let go
    const { seq } = this;
    const fills = this.project.fills ?? [];
    const fillNow = seq.fillPart();
    this.fillPick.textContent = fillNow ? `FILL: ${fillNow.name}${fills.length > 1 ? ' ▸' : ''}` : 'NO FILL';
    this.partGrid.replaceChildren(...this.project.parts.map((p) => h('button.part', {
      class: [p.id === seq.partId ? 'current' : '', p.id === seq.queued ? 'queued' : '', fills.includes(p.id) ? 'is-fill' : '', this.hold?.partId === p.id ? 'held' : ''].join(' ').trim() || null,
      style: { '--part': p.color },
      title: 'Click to play next (switches at the end of the current part). Drag it into the row below to add it to the song',
      on: { click: () => this.cuePart(p.id) },
    }, h('span.part-name', p.name), h('span.part-len', `${p.length}`))));
    this.partGrid.classList.toggle('many', this.project.parts.length > 12);
    this.follow(this.partGrid, this.project, seq.partId);
  }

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

  renderSong() {
    if (this.formDrag) return;
    const { seq } = this;
    for (const button of this.playModes.children) {
      const active = button.dataset.mode === seq.playMode;
      button.classList.toggle('on', active);
      button.setAttribute('aria-pressed', String(active));
      button.disabled = !this.project.song.length && button.dataset.mode !== 'part';
    }
    this.renderDj();
    const song = this.project.song;
    if (!song.length) {
      this.songList.replaceChildren(h('div.empty', this.phone ? 'This song has no arrangement.' : 'Drag parts here, in the order they should play.'));
      return;
    }
    this.songList.replaceChildren(...song.map((entry, idx) => {
      const p = this.project.parts.find((x) => x.id === entry.part);
      const cur = seq.songMode && !seq.slotGone && idx === seq.songIndex;
      const next = seq.playing && seq.queuedSong === idx;
      return h('div.chip', { class: [cur ? 'current' : '', next ? 'queued' : ''].join(' ').trim() || null, style: { '--part': p?.color ?? '#555' } },
        h('button.chip-name', { on: { click: () => this.jumpSong(idx) }, title: `Slot ${idx + 1} of ${song.length}. Click: play from here. Drag: move it, or off the row to take it out` }, p?.name ?? '??'),
        h('button.chip-rep', { on: { click: () => this.cycleRepeat(idx) }, title: 'Repeats' },
          cur && seq.playing ? `${seq.songRepeat + 1}/${entry.repeat}` : `×${entry.repeat}`),
        h('button.chip-x', { on: { click: () => this.removeSong(idx) }, title: 'Remove' }, '×'));
    }));
    this.follow(this.songList, this.project, seq.songMode && !seq.slotGone ? seq.songIndex : -1);
  }

  // ------------------------------------------------------------------ DJ mode

  /** The song that comes next: the one picked in PERFORM, else what the set says. */
  nextUp() { return this.cue.song ?? nextDjSong(this.project, this.place); }

  /** Builds the next song, in the kit that was picked for it. */
  buildNext(next) {
    const b = next.build();
    const { kit } = this.cue;
    if (kit === 'original') restoreOriginalKit(b);
    else if (kit) applyKit(b, kit);
    return b;
  }

  /** The kit the next song comes in with. */
  nextKitName() {
    const { kit } = this.cue;
    const next = this.nextUp();
    if (kit?.name) return kit.name;
    if (!next?.id) return 'ORIGINAL'; // a fresh episode is written when its turn comes
    // built only to read its kit, so once per song
    if (this.cueSeen?.id !== next.id || this.cueSeen.kit !== kit) this.cueSeen = { id: next.id, kit, name: kitName(this.buildNext(next)) };
    return this.cueSeen.name;
  }

  /** Makes a song the next one. From outside the set that plays it is a guest: after it the set goes on where it was. */
  cueSong(id, place = null) {
    const song = findSong(id);
    if (!song) return;
    const at = locate(this.project, this.place);
    if (!place && at) {
      const i = at.set.slots.findIndex((x) => x.song.id === id);
      place = i >= 0 ? placeOf(at.set, i) : { set: at.set.id, k: '', i: at.gone ? at.i : at.i + 1, name: song.name };
    }
    this.cue = { song: { ...song, place } };
    // a next song was asked for, so the one that plays does not repeat
    if (this.perform.chain === 'song') this.perform.chain = 'dj';
    if (this.seq.playMode === 'song') this.seq.setPlayMode('dj');
    this.say(`NEXT SONG: ${song.name}`);
    this.renderDj();
    this.perform.render();
  }

  async pickNextSong() {
    const id = await pickFromSongs(this, 'NEXT SONG', this.nextUp()?.name);
    if (id && !this.seq.mix) this.cueSong(id);
  }

  async pickNextKit() {
    const next = this.nextUp();
    if (!next) return;
    const now = this.nextKitName();
    const mark = (name) => (name === now ? '● ' : '');
    const kit = await pick(`KIT FOR ${next.name}`, [
      { label: `${mark('ORIGINAL')}ORIGINAL`, detail: 'the song\'s own sounds', value: 'original' },
      ...[...KITS, ...userKits()].map((k) => ({ label: `${mark(k.name)}${k.user ? '★ ' : ''}${k.name}`, detail: k.user ? 'saved here' : k.detail, value: k })),
    ]);
    // the song may have moved on while the list was open
    if (!kit || this.seq.mix || this.nextUp()?.name !== next.name) return;
    this.cue = { ...this.cue, kit };
    this.say(`${next.name} COMES IN WITH ${kit === 'original' ? 'ITS OWN SOUNDS' : `KIT ${kit.name}`}`, false, 2600);
    this.perform.render();
  }

  /** Stopped: the next song becomes the one that is loaded, in its kit. */
  loadNext() {
    const next = this.nextUp();
    if (!next) return;
    if (!next.id) { this.say('PRESS PLAY FIRST', true); return; }
    this.loadSong(next.id, next.place, () => this.buildNext(next));
  }

  toggleDj() {
    this.seq.setPlayMode(this.seq.playMode === 'dj' ? 'song' : 'dj');
  }

  /** What the sequencer asks DJ mode for: the next song, and the handover when the mix is over. */
  bindDj() {
    this.seq.dj = {
      next: () => {
        this.djNext = this.nextUp();
        const b = this.djNext && this.buildNext(this.djNext);
        // INFINITY's next episode is built from this one; the name says which episode it is
        if (b?.infinity) this.djNext = { ...this.djNext, name: infinityLabel(b.infinity) };
        return b;
      },
      started: (plan) => {
        this.djBar = -1;
        this.say(`MIXING INTO ${this.djNext.name}${plan.cut ? ' (ECHO OUT, TEMPOS TOO FAR APART)' : ''}`, false, 4000);
        this.renderDj();
      },
      handover: (b) => {
        this.setPlace(this.djNext.place);
        this.cue = {};
        this.store.replace(b, false);
        this.track = 0;
        this.selSteps.clear();
        this.stepPage = 0;
        this.renderAll();
        this.codeView.syncFromPart(true);
        const next = this.nextUp();
        this.say(`NOW PLAYING ${b.infinity ? infinityLabel(b.infinity) : b.name}  ·  ${next ? 'NEXT ' + next.name : 'LOOPING'}`, false, 4000);
      },
    };
  }

  /** The line under the play modes: the set and song you are in and what comes next, or how far the mix is. */
  renderDj() {
    const mix = this.seq.mix;
    if (mix) {
      const bar = Math.min(mix.plan.bars, Math.floor(mix.step / 16) + 1);
      this.djLine.textContent = `MIXING INTO ${mix.b.infinity ? infinityLabel(mix.b.infinity) : mix.b.name} · BAR ${bar}/${mix.plan.bars}`;
      this.djLine.classList.add('mixing');
    } else {
      const p = this.project;
      const set = locate(p, this.place)?.set.name;
      const next = this.seq.playMode === 'dj' && this.nextUp();
      // UMBRA and INFINITY are sets of one song with the same name: say it once
      this.djLine.textContent = `${set && set !== p.name ? `${set} › ` : ''}${p.name}${next ? ` · NEXT ${next.name}` : this.seq.playMode === 'dj' ? ' · LOOPS' : ''}`;
      this.djLine.classList.remove('mixing');
    }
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
    const show = (text) => { for (const el of this.cpuTexts) el.textContent = text; };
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
    return Object.fromEntries(HOT.map((k) => [k.control, k.bipolar ? this.hot[k.key] * 2 - 1 : this.hot[k.key]]));
  }

  setHot(key, unit) {
    const k = HOT.find((x) => x.key === key);
    // a small notch in the middle of the filter so "off" is easy to find
    if (k.bipolar && Math.abs(unit - 0.5) < 0.02) unit = 0.5;
    if (this.hot[key] === unit) return;
    this.hot[key] = unit;
    this.store.engine?.setMaster({ [k.control]: k.bipolar ? unit * 2 - 1 : unit });
    this.renderHot();
  }

  renderHot() {
    HOT.forEach((k, i) => {
      const u = this.hot[k.key];
      const knob = this.hotKnobs[i];
      knob.set({ label: k.label, unit: u, text: k.text(u), bipolar: k.bipolar, travel: HOT_TRAVEL });
      const amount = k.bipolar ? Math.abs(u - 0.5) * 2 : u;
      knob.el.classList.toggle('on', amount > 0.001);
      knob.el.style.setProperty('--heat', amount.toFixed(3));
    });
    // the HOT page key glows while any hot knob is away from rest, so it is not forgotten on another page
    const heat = Math.max(...HOT.map((k) => (k.bipolar ? Math.abs(this.hot[k.key] - 0.5) * 2 : this.hot[k.key])));
    this.pageBtns.hot.classList.toggle('live', heat > 0.001);
    if (this.page === 'hot') this.renderKnobs();
    if (this.performing) this.perform.renderHot();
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
    this.seq.stop(); this.playStep = -1;
    if (this.hold) { clearTimeout(this.holdTimer); this.hold = null; this.renderAll(); } // the page stays where it is
    this.renderPlayhead(); this.codeView.markStep(-1);
  }

  bindSequencer() {
    const { seq } = this;
    seq.addEventListener('step', (e) => {
      const { step, hits } = e.detail;
      this.playStep = step;
      if (this.seq.recorded) { this.seq.recorded = false; this.store.changed('steps'); }
      const now = performance.now();
      hits?.forEach((ti) => { this.flash[ti] = now; this.trackRows[ti].led.classList.add('hit'); });
      setTimeout(() => hits?.forEach((ti) => this.trackRows[ti].led.classList.remove('hit')), 90);
      this.perform.step(hits);
      this.codeView.markStep(step);
      if (this.seq.mix) {
        const bar = Math.floor(this.seq.mix.step / 16);
        if (bar !== this.djBar) { this.djBar = bar; this.renderDj(); this.perform.render(); this.bpmEl.innerHTML = `<b>${this.seq.tempo().toFixed(1)}</b><small>BPM</small>`; }
      }
      // follow the playhead across pages
      const part = this.editPart();
      const tlen = part ? trackLen(part, this.track) : 0;
      if (step >= 0 && tlen > 16 && !this.selSteps.size && !this.hold) {
        const at = step % tlen;
        const pg = Math.floor(at / 16);
        if (pg !== this.stepPage && at % 16 === 0) { this.stepPage = pg; this.renderSteps(); return; }
      }
      this.renderPlayhead();
    });
    for (const type of ['part', 'queue', 'song', 'transport']) seq.addEventListener(type, () => this.perform.render());
    seq.addEventListener('part', () => {
      if (this.hold) { this.renderParts(); this.renderPlayhead(); return; }
      // while playing, a selected step keeps its part on the keys and knobs (see editPart)
      if (this.selSteps.size && this.seq.playing) { this.renderParts(); this.renderSteps(); return; }
      this.selSteps.clear(); this.renderParts(); this.renderSteps(); this.renderKnobs(); this.codeView.syncFromPart(true);
    });
    seq.addEventListener('queue', () => { this.renderParts(); this.renderSong(); });
    seq.addEventListener('song', () => this.renderSong());
    seq.addEventListener('transport', () => { this.renderEngine(); this.renderSong(); this.renderSteps(); });
  }

  // ------------------------------------------------------------------ editing actions

  selectTrack(i, audition = false) {
    if (this.track !== i) this.selSteps.clear();
    this.track = i;
    if (audition && !this.seq.playing && this.powered) this.seq.audition(i);
    this.renderTracks();
    this.renderKnobs();
    this.renderSteps();
    if (this.view === 'synth') { this.synthView.showMode(); this.synthView.renderList(); }
  }

  toggleMute(i) { this.store.edit('tracks', (p) => { p.tracks[i].mute = !p.tracks[i].mute; }); }
  toggleSolo(i) { this.store.edit('tracks', (p) => { p.tracks[i].solo = !p.tracks[i].solo; }); }
  toggleArm(i) { this.store.edit('tracks', (p) => { p.tracks[i].fillArm = !p.tracks[i].fillArm; }); }

  /** What a scene holds, in words: "MUTES CLAP, C.HAT", "SOLOS BASS", both, or "ALL TRACKS ON". */
  sceneText(sc) {
    const names = (flags) => this.project.tracks.filter((_, ti) => flags?.[ti]).map((t) => t.name).join(', ');
    const mutes = names(sc.mutes);
    const solos = names(sc.solos);
    return [mutes && `MUTES ${mutes}`, solos && `SOLOS ${solos}`].filter(Boolean).join(' · ') || 'ALL TRACKS ON';
  }

  /** Scene buttons: lit when they hold something, inverted when their mutes and solos are on now; plus the hint under them. */
  renderScenes() {
    const tracks = this.project.tracks;
    const scenes = this.project.scenes ?? [];
    let active = -1;
    this.sceneBtns.forEach((b, i) => {
      const sc = scenes[i];
      const on = !!sc && sceneIsOn(this.project, sc);
      if (on && active < 0) active = i;
      b.classList.toggle('stored', !!sc);
      b.classList.toggle('on', on);
      b.title = sc ? `Scene ${i + 1} ${this.sceneText(sc).toLowerCase()}. Tap: recall. Hold: save the mutes and solos as they are now.` : `Empty. Tap to save which tracks are muted and soloed right now as scene ${i + 1}.`;
    });
    this.sceneClr.classList.toggle('on', !!this.sceneClearing);
    const hover = this.sceneHover;
    const preview = hover != null && scenes[hover] ? scenes[hover] : null;
    this.trackRows.forEach((r, ti) => {
      r.mute.classList.toggle('preview', !!preview && !!preview.mutes[ti] !== !!tracks[ti]?.mute);
      r.solo.classList.toggle('preview', !!preview && !!preview.solos?.[ti] !== !!tracks[ti]?.solo);
    });
    let text;
    if (this.sceneClearing) text = 'TAP THE SCENE TO EMPTY (CLR AGAIN TO CANCEL)';
    else if (hover != null) text = scenes[hover] ? `SCENE ${hover + 1} ${this.sceneText(scenes[hover])}. TAP: RECALL` : `SCENE ${hover + 1} IS EMPTY. TAP TO SAVE THE MUTES AND SOLOS AS THEY ARE NOW`;
    else if (!scenes.some(Boolean)) text = 'A SCENE REMEMBERS WHICH TRACKS ARE MUTED OR SOLOED. PRESS M OR S ON SOME TRACKS, THEN TAP 1 TO SAVE';
    else if (active >= 0) text = `SCENE ${active + 1} IS ON: ${this.sceneText(scenes[active])}. TAP: RECALL, HOLD: SAVE`;
    else text = 'TAP A LIT NUMBER: RECALL ITS MUTES AND SOLOS. HOLD: SAVE THEM AS THEY ARE NOW';
    this.sceneHint.textContent = text;
  }

  /** Scenes (mutes and solos): a tap recalls a stored scene (or stores into an empty one), a hold or shift-click stores. */
  bindScene(el, i) {
    let timer = null;
    let held = false;
    el.addEventListener('pointerdown', (e) => {
      held = false;
      if (this.sceneClearing) return;
      if (e.shiftKey) { held = true; this.storeScene(i); return; }
      timer = setTimeout(() => { held = true; this.storeScene(i); }, 450);
    });
    el.addEventListener('pointerup', () => {
      clearTimeout(timer);
      if (held) return;
      const sc = this.project.scenes?.[i];
      if (this.sceneClearing) {
        this.sceneClearing = false;
        if (sc) { this.store.edit('tracks', (p) => { p.scenes[i] = null; }); this.say(`SCENE ${i + 1} EMPTIED`); } else this.renderScenes();
        return;
      }
      if (!sc) { this.storeScene(i); return; }
      this.store.edit('tracks', (p) => recallScene(p, sc));
      this.say(`SCENE ${i + 1}: ${this.sceneText(sc)}`, false, 2200);
    });
    el.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') { this.sceneHover = i; this.renderScenes(); } });
    el.addEventListener('pointerleave', () => { clearTimeout(timer); if (this.sceneHover != null) { this.sceneHover = null; this.renderScenes(); } });
    el.addEventListener('pointercancel', () => clearTimeout(timer));
    el.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  storeScene(i) {
    this.store.edit('tracks', (p) => { p.scenes ??= []; p.scenes[i] = captureScene(p); });
    this.say(`SCENE ${i + 1} SAVED: ${this.sceneText(this.project.scenes[i])}. TAP ${i + 1} TO GET IT BACK`, false, 2600);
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
    if (index >= 0) { this.selectTrack(index, true); this.say(`TRACK ${index + 1}: ${this.project.tracks[index].name}`); }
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
    this.say(`REMOVED ${name}${this.undoHint}`, false, 3000);
  }

  async renameTrack() {
    const t = this.curTrack();
    const name = (await askText('TRACK NAME', t.name))?.toUpperCase().replace(/[^A-Z0-9.#_-]/g, '').slice(0, 8);
    if (!name || name === t.name) return;
    if (this.project.tracks.some((x) => x !== t && x.name === name)) { this.say('ANOTHER TRACK HAS THAT NAME', true); return; }
    this.store.edit('all', () => { t.name = name; });
  }

  toggleRec() {
    this.recording = !this.recording;
    if (!this.recording) this.seq.rec = null;
    this.renderTracks();
    this.say(this.recording ? 'REC ON: PLAY AND TURN SRC, MIX OR FX KNOBS' : 'REC OFF');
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
      { label: `${on ? '' : '● '}ORIGINAL`, detail: own ? `${own}, kept as the song's own` : 'the song\'s own sounds', value: { original: true } },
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
      else this.say(`${on} IS NOW ${this.project.name}'S OWN KIT${this.undoHint}`, false, 3500);
    } else if (choice.drop) {
      this.store.edit('all', (p) => { dropOwnKit(p); saveSongKit(p); });
      this.say(`${this.project.name} SOUNDS AS IT CAME${this.undoHint}`, false, 3500);
    } else if (choice.original) {
      if (!on) { this.say('ALREADY THE SONG\'S OWN SOUNDS'); return; }
      let n = 0;
      this.store.edit('all', (p) => { n = restoreOriginalKit(p); });
      this.say(`ORIGINAL SOUNDS: ${n} TRACKS RESTORED`, false, 3000);
    } else if (choice.save) {
      const name = (await askText('KIT NAME', this.project.name))?.toUpperCase().slice(0, 16);
      if (name) { saveUserKit(kitFromProject(this.project, name)); this.say(`SAVED KIT ${name}`); }
    } else if (choice.del) {
      const name = await pick('DELETE KIT', mine.map((kit) => ({ label: kit.name, value: kit.name })));
      if (name) { deleteUserKit(name); this.say(`DELETED KIT ${name}`); }
    } else {
      let n = 0;
      this.store.edit('all', (p) => { n = applyKit(p, choice.kit); });
      this.say(`KIT ${choice.kit.name}: ${n} SOUNDS CHANGED${this.undoHint}`, false, 3000);
    }
  }

  setPage(pg) {
    if (pg !== this.page) this.screen.noteView = null; // the NOTE page opens on the track's own notes
    this.page = pg;
    if (this.view !== 'grid') this.view = 'grid';
    this.renderPages();
    this.renderKnobs();
  }

  setView(v) {
    this.view = v;
    this.renderPages();
    if (v === 'code') this.codeView.open();
    if (v === 'synth') this.synthView.open();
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
    if ((scope === 'param' || scope === 'mix') && this.recording && this.seq.playing && !this.selSteps.size && spec.key !== 'transpose') {
      // recording: the sequencer writes the value into each trig of this track as it plays
      this.store.checkpoint(`rec:${ti}`);
      const prev = this.seq.rec?.track === ti ? this.seq.rec.values : {};
      this.seq.rec = { track: ti, values: { ...prev, [spec.key]: raw }, until: performance.now() + 450 };
      this.recShow = { key: spec.key, value: raw, until: performance.now() + 450 };
      this.knobs[i].draw(u);
      this.say(`REC ${spec.label} ${formatParam(spec, raw)}`, false, 600);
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
    else if (scope === 'project') {
      this.store.edit(spec.key === 'bpm' ? 'tempo' : 'meta', (p) => { p[spec.key] = spec.key === 'bpm' ? Math.round(raw * 10) / 10 : raw; }, group);
    } else if (scope === 'part') {
      const part = this.editPart();
      const old = trackLen(part, ti);
      const len = lengthAt(raw, old);
      if (len === old) return;
      // one turn of the knob starts from the steps the track had, so going too short and back loses nothing
      const turn = `${group}:${part.id}`;
      if (!this.store.continues(turn)) this.lenFrom = part.tracks[ti].slice(0, old).map(cloneStep);
      this.store.edit('steps', () => { restoreTrack(part, ti, this.lenFrom); setTrackLength(part, ti, len); }, turn);
      for (const i of [...this.selSteps]) if (i >= len) this.selSteps.delete(i);
      const name = this.project.tracks[ti].name;
      this.say(len < part.length ? `${name}: ${len} STEPS, LOOPS INSIDE THE ${part.length}-STEP PART` : `${name}: ${len} STEPS. SHORTER TRACKS KEEP THEIR LENGTH AND LOOP`, false, 2600);
    } else if (scope === 'step') {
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
        const v = spec.key === 'len' ? Math.round(raw) : spec.key === 'retrig' ? RETRIGS[Math.round(raw)] : raw;
        this.store.edit('steps', () => {
          for (const s of this.selectedStepObjs()) { if (spec.key === 'retrig' && v === 1) delete s.retrig; else s[spec.key] = v; }
        }, group);
      }
    }
  }

  /** The selected track's GEN settings with the root that AUTO stands for (see model/key.js). */
  genKeyed() {
    if (this.keyCache === undefined) this.keyCache = songKey(this.project);
    return withKey(this.genView(), this.project, this.curTrack(), this.keyCache);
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
    if (t.gen?.hits == null) {
      const part = this.editPart();
      const bar = part ? Math.min(16, trackLen(part, this.track)) : 16;
      g.hits = part ? part.tracks[this.track].slice(0, bar).filter(Boolean).length : 0;
    }
    return g;
  }

  /**
   * G on a track: on, it evolves. Off, its original comes back in every part; with `keep`
   * (hold G, or shift-click) it goes off and stays as it sounds now.
   */
  toggleEvolve(i, keep = false) {
    const on = !this.project.tracks[i].gen?.on;
    if (!on || keep) { this.stopEvolve(i, keep); return; }
    const part = this.editPart();
    this.store.edit('tracks', (p) => {
      const g = { ...genDefaults(), ...this.genViewOf(i), on: true };
      // the key and register it drifts in are taken from what the track plays as G goes on
      if (part && p.tracks[i].pitched) g.low = floorNote(p.tracks[i], part.tracks[i].slice(0, trackLen(part, i)));
      p.tracks[i].gen = g;
      settle(p, i, true); // what it plays now is the original it will return to
    });
    const t = this.project.tracks[i];
    this.say(t.gen.amount > 0
      ? `G ON: ${t.name} EVOLVES. TAP G: THE ORIGINAL RETURNS. HOLD G: KEEP WHAT YOU HEAR`
      : `G ON: ${t.name}, BUT EVOLVE IS 0%: TURN IT UP ON THE GEN PAGE`, false, 3200);
    this.renderKnobs();
  }

  stopEvolve(i, keep) {
    const t = this.project.tracks[i];
    if (!t.gen?.on) { if (keep) this.say(`${t.name}: G IS OFF, NOTHING TO KEEP`, false, 1800); return; }
    this.store.edit('steps', (p) => { p.tracks[i].gen.on = false; settle(p, i, keep); });
    this.say(keep ? `G OFF: ${t.name} KEEPS WHAT IT PLAYS NOW` : `G OFF: ${t.name} IS BACK TO ITS ORIGINAL (HOLD G INSTEAD TO KEEP A VERSION)`, false, 3200);
    this.renderKnobs();
  }

  genViewOf(i) {
    const keep = this.track;
    this.track = i;
    const g = this.genView();
    this.track = keep;
    return g;
  }

  /** A GEN knob moved. HITS, ROT and DICE write a new pattern; the others shape it and the evolving. */
  genInput(spec, raw, group) {
    const ti = this.track;
    const part = this.editPart();
    if (!part) return;
    const t = this.curTrack();
    const tl = trackLen(part, ti);
    const cur = () => part.tracks[ti].slice(0, tl);
    const write = (steps) => { for (let k = 0; k < part.length; k++) part.tracks[ti][k] = k < tl ? (steps[k] ?? null) : null; };
    if (spec.key === 'back') {
      const steps = this.seq.genHistory.go(part.id, ti, raw, cur());
      if (!steps) return;
      const at = this.seq.genHistory.of(part.id, ti).at;
      this.store.edit('steps', () => write(steps), group);
      // an earlier version is still the track's own evolving, not a new original
      this.seq.genHistory.wrote(part.id, ti, cur());
      this.say(at ? `${t.name}: ${at} VERSION${at > 1 ? 'S' : ''} BACK${t.gen?.on ? '. HOLD G TO KEEP IT' : ''}` : `${t.name}: THE NEWEST VERSION`, false, 2600);
      return;
    }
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
      const i = this.stepPage * 16 + k;
      if (i >= this.editLen()) return;
      if (e.shiftKey || e.metaKey || e.ctrlKey) { select(() => this.toggleSelect(i)); return; }
      longPressed = false;
      timer = setTimeout(() => { longPressed = true; select(() => this.holdSelect(i)); }, 280);
    });
    el.addEventListener('pointerup', (e) => {
      if (e.button === 2 || e.shiftKey || e.metaKey || e.ctrlKey) return;
      clearTimeout(timer);
      const i = this.stepPage * 16 + k;
      if (i >= this.editLen()) return;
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
      if (i < this.editLen()) this.toggleSelect(i);
    });
  }

  /** Steps of the selected track in the part being edited. */
  editLen() { const part = this.editPart(); return part ? trackLen(part, this.track) : 0; }

  holdSelect(i) {
    const part = this.editPart();
    if (!part.tracks[this.track][i]) this.toggleStep(i);
    this.pinId = part.id;
    this.selSteps = new Set([i]);
    if (this.page === 'mst' || this.page === 'hot') this.page = 'trig';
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
    const part = this.editPart();
    if (!part.tracks[this.track][i]) this.toggleStep(i);
    this.pinId = part.id;
    this.selSteps.has(i) ? this.selSteps.delete(i) : this.selSteps.add(i);
    if (!this.selSteps.size) { this.selSteps.add(i); this.clearSelection(); return; }
    this.renderSteps();
    this.renderKnobs();
  }

  toggleStep(i) {
    const part = this.editPart();
    const t = this.curTrack();
    const had = !!part.tracks[this.track][i];
    this.selSteps.clear();
    this.store.edit('steps', () => {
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

  newPart() {
    const n = this.project.parts.length;
    const part = makePart(`PART ${n + 1}`, this.project.tracks, '', 16, PART_COLORS[n % PART_COLORS.length]);
    this.store.edit('parts', (p) => p.parts.push(part));
    this.cuePart(part.id);
  }

  copyPart() {
    const src = this.editPart();
    const copy = clonePart(src, `${src.name.slice(0, 8)}+`);
    this.store.edit('parts', (p) => p.parts.splice(p.parts.indexOf(src) + 1, 0, copy));
    this.cuePart(copy.id);
  }

  async renamePart(id = this.seq.partId) {
    const part = this.project.parts.find((p) => p.id === id);
    const name = await askText('PART NAME', part.name);
    if (name) this.store.edit('parts', () => { part.name = name.toUpperCase().slice(0, 10); });
  }

  clearPart() {
    const part = this.editPart();
    this.store.edit('steps', () => { part.tracks = part.tracks.map(() => new Array(part.length).fill(null)); });
    this.say(`CLEARED ${part.name}${this.undoHint}`);
  }

  deletePart() {
    if (this.project.parts.length <= 1) { this.say('KEEP AT LEAST ONE PART', true); return; }
    const part = this.editPart();
    const idx = this.project.parts.indexOf(part);
    this.store.edit('parts', (p) => {
      p.parts.splice(idx, 1);
      this.seq.editForm(() => { p.song = p.song.filter((s) => s.part !== part.id); });
      p.fills = (p.fills ?? []).filter((id) => id !== part.id);
      p.fillPart = p.fills[0] ?? null;
    });
    this.seq.partId = this.project.parts[Math.max(0, idx - 1)].id;
    if (this.hold) this.hold.partId = this.seq.partId;
    this.seq.queued = null;
    this.seq.queuedSong = null;
    this.say(`DELETED ${part.name}${this.undoHint}`);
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
    if (!n) { this.say('MARK A PART WITH FILL PART ± FIRST', true); return; }
    this.seq.fillIndex = (this.seq.fillIndex + 1) % n;
    this.renderParts();
  }

  /** The fill picker: a click steps to the next fill, a hold adds a new drum fill to the song. */
  bindFillPick() {
    let timer = null;
    let held = false;
    const clear = () => { clearTimeout(timer); timer = null; };
    this.fillPick.addEventListener('pointerdown', () => {
      held = false;
      clear();
      timer = setTimeout(() => { held = true; this.newFill(); }, 500);
    });
    this.fillPick.addEventListener('pointerup', clear);
    this.fillPick.addEventListener('pointerleave', clear);
    this.fillPick.addEventListener('contextmenu', (e) => e.preventDefault());
    this.fillPick.addEventListener('click', () => { if (!held) this.cycleFill(); held = false; });
  }

  /** Adds a new one-bar drum fill to the song and makes it the one FILL plays. Nothing is replaced. */
  newFill() {
    const { tracks, parts } = this.project;
    const kick = tracks.findIndex((t) => t.machine === 'kick');
    const now = parts.find((p) => p.id === this.seq.partId);
    const made = randomFill(tracks, kick < 0 ? null : now?.tracks[kick]);
    if (!made) { this.say('A NEW FILL NEEDS A KICK TRACK', true); return; }
    let n = 2;
    while (parts.some((p) => p.name === `FILL ${n}`)) n++;
    const part = makePart(`FILL ${n}`, tracks, made.text, 16, PART_COLORS[parts.length % PART_COLORS.length]);
    this.store.edit('parts', (p) => { p.parts.push(part); toggleFill(p, part.id); });
    this.seq.fillIndex = this.project.fills.indexOf(part.id);
    this.renderParts();
    this.say(`NEW FILL: ${part.name}${this.undoHint}`);
  }

  bindFill() {
    let downAt = 0;
    const on = () => {
      const fill = this.seq.fillPart();
      if (!fill) { this.say('NO FILL PART YET: PICK A PART AND PRESS FILL PART ±', true, 2600); return; }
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
    this.fillBtn.addEventListener('pointerdown', on);
    this.fillBtn.addEventListener('pointerup', off);
    this.fillBtn.addEventListener('pointerleave', off);
    this.fillOn = on;
    this.fillOff = off;
    const button = this.stutterBtn;
    const held = new Set();
    const update = () => {
      const on = held.size > 0;
      if (on === button.classList.contains('on')) return;
      this.store.engine?.setMaster(on ? { stutter: 1, sliceTime: stepDuration(this.seq.tempo()) } : { stutter: 0 });
      button.classList.toggle('on', on);
      button.setAttribute('aria-pressed', String(on));
      this.perform.renderHeld();
    };
    this.stutterOn = (source) => {
      if (!this.seq.playing) return;
      held.add(source);
      update();
    };
    this.stutterOff = (source) => {
      held.delete(source);
      update();
    };
    const reset = () => { held.clear(); update(); };
    button.addEventListener('pointerdown', (event) => {
      button.setPointerCapture(event.pointerId);
      this.stutterOn(event.pointerId);
    });
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
      button.addEventListener(type, (event) => this.stutterOff(event.pointerId));
    }
    window.addEventListener('blur', reset);
    document.addEventListener('visibilitychange', () => { if (document.hidden) reset(); });
    this.seq.addEventListener('transport', () => { if (!this.seq.playing) reset(); });
  }

  addToSong() {
    const id = this.seq.partId;
    this.addSlotAt(id);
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
    this.renderSong();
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
    else if (!this.seq.playing) this.seq.setPlayMode('song', 0);
    this.renderSong();
    this.say(`FORM: ${FORMS.find((f) => f.id === id).name} · ${chainBars(this.project, chain)} BARS${this.undoHint}`, false, 3000);
  }

  /** Pattern tools for the selected track in the current part. */
  async pickTool() {
    const t = this.curTrack();
    const part = this.editPart();
    const tool = await pick(`TOOLS · ${t.name} · ${part.name}`, [
      { label: 'EUCLID', detail: 'spread a number of hits evenly over each bar', value: 'euclid' },
      { label: 'RANDOM', detail: 'a new pattern from the notes this track uses', value: 'random' },
      { label: 'SHIFT LEFT', detail: 'one step earlier', value: 'left' },
      { label: 'SHIFT RIGHT', detail: 'one step later', value: 'right' },
      { label: 'REVERSE', detail: 'play the track backwards', value: 'reverse' },
      { label: 'THIN', detail: 'drop every other hit', value: 'thin' },
      { label: 'CLEAR TRACK', detail: 'remove this track\'s steps in this part', value: 'clear' },
      { label: 'CLEAR LOCKS', detail: 'remove locked and recorded knob values from this track in this part', value: 'unlock' },
      { label: 'DOUBLE PART LENGTH', detail: 'repeat the whole part to twice its length', value: 'double' },
    ]);
    if (!tool || !this.project.parts.includes(part) || t !== this.curTrack()) return;
    // the tools work on the track's own steps, which can be fewer than the part's
    const steps = part.tracks[this.track].slice(0, trackLen(part, this.track));
    let next = null;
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
    this.say(`${tool.toUpperCase()} · ${t.name}${this.undoHint}`);
  }

  bindBpm() {
    let startY = 0;
    let start = 0;
    const el = this.bpmEl;
    el.addEventListener('pointerdown', (e) => { el.setPointerCapture(e.pointerId); startY = e.clientY; start = this.project.bpm; });
    el.addEventListener('pointermove', (e) => {
      if (!el.hasPointerCapture(e.pointerId)) return;
      const bpm = Math.round(Math.min(200, Math.max(60, start + (startY - e.clientY) * (e.shiftKey ? 0.02 : 0.25))) * 10) / 10;
      if (bpm !== this.project.bpm) this.store.edit('tempo', (p) => { p.bpm = bpm; }, 'bpm');
    });
    el.addEventListener('pointerup', (e) => el.releasePointerCapture(e.pointerId));
    el.addEventListener('wheel', (e) => {
      e.preventDefault();
      const bpm = Math.round(Math.min(200, Math.max(60, this.project.bpm - Math.sign(e.deltaY) * (e.shiftKey ? 0.1 : 1))) * 10) / 10;
      this.store.edit('tempo', (p) => { p.bpm = bpm; }, 'bpm');
    }, { passive: false });
    // double click / double tap to type a tempo
    let lastTap = 0;
    el.addEventListener('pointerup', async (e) => {
      const moved = Math.abs(e.clientY - startY) > 3;
      const now = performance.now();
      if (!moved && now - lastTap < 350) {
        lastTap = 0;
        const v = parseFloat(await askText('TEMPO (BPM)', String(this.project.bpm), { type: 'number' }));
        if (v >= 60 && v <= 200) this.store.edit('tempo', (p) => { p.bpm = Math.round(v * 10) / 10; });
      } else lastTap = moved ? 0 : now;
    });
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
      this.store.replace(JSON.parse(await file.text()));
      this.seq.partId = this.project.parts[0].id;
      this.say(`LOADED ${this.project.name}`);
      this.renderAll();
      this.codeView.syncFromPart(true);
    } catch (e) {
      this.say(`LOAD FAILED: ${e.message}`.toUpperCase(), true, 4000);
    }
  }

  /** SONGS: every song in one long list, yours among them. */
  async pickSong() {
    const id = await pickFromSongs(this);
    if (id) this.loadSong(id);
  }

  /** SETS: the sets fold open to their songs in playing order; picking one plays the set from there. */
  async pickSet() {
    for (;;) {
      const sets = allSets();
      const at = locate(this.project, this.place);
      // the dialog comes back as it was left; the first time, the set of the loaded song is open
      this.setsOpen ??= new Set(at ? [at.set.name] : []);
      // a phone is for playing only: sets are made and changed on bigger screens
      const make = this.phone ? [] : [{ label: '+ NEW SET', detail: 'any songs, in your order', value: { make: true } }];
      const picked = await pickGrouped(`SETS  ·  ${sets.length}`, [...make, ...sets.map((s) => ({
        label: s.name, detail: s.edited ? `CHANGED BY YOU · ${s.about}` : s.about, count: s.slots.length && s.slots.every((x) => x.song.channel) ? '∞' : s.slots.length,
        items: [
          ...s.slots.map((x, i) => ({ label: `${i + 1}  ${x.song.name}`, detail: x.song.style, value: { set: s.id, i }, class: at?.set.id === s.id && at.i === i && !at.gone ? 'now' : '' })),
          ...(this.phone ? [] : [{ label: 'EDIT THIS SET', detail: 'order, songs, copy', value: { edit: s.id }, class: 'edit-set' }]),
        ],
      }))], this.setsOpen);
      if (!picked) return;
      if (picked.set) {
        const set = findSet(picked.set);
        // in PERFORM the music goes on: the song that is picked comes next
        if (this.performing && this.seq.playing) {
          if (!this.seq.mix) this.cueSong(set.slots[picked.i].song.id, placeOf(set, picked.i));
          return;
        }
        this.loadSong(set.slots[picked.i].song.id, placeOf(set, picked.i));
        return;
      }
      const id = picked.make ? await newSet(this) : picked.edit;
      if (id) {
        const name = await editSet(this, id);
        if (name) this.setsOpen.add(name);
      }
      this.renderDj();
    }
  }

  setPlace(place) {
    this.place = place ?? null;
    storage.set(PLACE_KEY, JSON.stringify(this.place));
  }

  /** Replaces the project with an empty song, on the starter sounds or on this song's sounds (undo brings the old one back). */
  async newSong() {
    const choice = await pick('NEW SONG', [
      { label: 'EMPTY', detail: 'one empty part, the eight starter sounds, 120 BPM', value: 'starter' },
      { label: 'KEEP THESE SOUNDS', detail: `one empty part, ${this.project.name}'s tracks and tempo, no notes`, value: 'keep' },
    ]);
    if (!choice) return;
    this.cue = {};
    this.seq.cancelMix();
    this.seq.stop();
    this.store.replace(emptyProject(choice === 'keep' ? this.project : null));
    this.seq.partId = this.project.parts[0].id;
    // nothing to chain yet: loop the one part, DJ off
    this.seq.setPlayMode('part', 0);
    this.track = 0;
    this.seq.fillIndex = 0;
    this.selSteps.clear();
    this.renderAll();
    this.codeView.syncFromPart(true);
    this.say(`NEW SONG: TAP STEPS TO WRITE${this.undoHint}`, false, 4000);
  }

  /** Replaces the project with a song from the lists (undo brings the old one back). `place` is its slot in the set it was picked from. */
  loadSong(id, place = null, build = null) {
    const song = findSong(id);
    if (!song) return;
    // picked from SONGS: stay in the set that is playing when it has this song too
    const now = place ? null : locate(this.project, this.place)?.set;
    const i = now ? now.slots.findIndex((x) => x.song.id === id) : -1;
    this.setPlace(place ?? (i >= 0 ? placeOf(now, i) : null));
    const wasPlaying = this.seq.playing || !!this.pendingPlay;
    // a part that loops in PERFORM is a stop on the way: the next song runs in the set again
    const mode = this.performing ? this.perform.chain : this.seq.playMode;
    this.pendingPlay = null;
    this.seq.stop();
    const project = build ? build() : song.build();
    this.cue = {};
    this.store.replace(project);
    this.seq.partId = this.project.parts[0].id;
    // A picked song starts in song mode, so PLAY runs the whole arrangement. UMBRA and INFINITY
    // need DJ mode to play forever.
    this.seq.setPlayMode(song.channel || mode === 'dj' ? 'dj' : 'song', 0);
    this.track = 0;
    this.seq.fillIndex = 0;
    this.renderAll();
    this.codeView.syncFromPart(true);
    this.say(song.channel ? `LOADED ${song.name}: EACH EPISODE MIXES INTO A NEW ONE`
      : `LOADED ${song.name}${this.performing ? '' : ': PLAY RUNS THE WHOLE SONG (PART LOOPS ONE PART)'}`, false, 4000);
    if (wasPlaying) this.play();
  }

  // ------------------------------------------------------------------ keyboard

  bindKeys() {
    window.addEventListener('keydown', (e) => {
      const typing = e.target.closest?.('textarea, input, select');
      if (!this.powered && !typing) { this.powerOn(); }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !typing) {
        e.preventDefault();
        e.shiftKey ? this.store.redo() : this.store.undo();
        return;
      }
      if (typing) return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'c' && this.selSteps.size) { e.preventDefault(); this.copyStep(); return; }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'v' && this.selSteps.size) { e.preventDefault(); this.pasteStep(e.shiftKey); return; }
      if (e.ctrlKey || e.metaKey) return;
      if (e.code === 'Space') { e.preventDefault(); this.togglePlay(); return; }
      if (e.key.toLowerCase() === 'p' && !e.repeat && !this.phone) { this.setMode(this.performing ? 'edit' : 'perform'); return; }
      if (e.key === 'Tab' && !this.performing) { e.preventDefault(); this.setView(this.view === 'grid' ? 'code' : 'grid'); return; }
      if (e.key === 'Escape') { this.clearSelection(); return; }
      if (e.key.toLowerCase() === 'f' && !e.repeat) { this.fillOn(); return; }
      if (e.key.toLowerCase() === 'g' && !e.repeat) { this.stutterOn('keyboard'); return; }
      if (e.key.toLowerCase() === 'j' && !e.repeat) { this.toggleDj(); return; }
      const n = parseInt(e.code.replace('Digit', ''), 10) || 10;
      if (this.performing) {
        // the page is all pads: numbers play the parts, and the keys that edit do nothing
        if (!e.code.startsWith('Digit') || e.repeat) return;
        const part = this.perform.parts()[n - 1];
        if (e.shiftKey) { if (n <= this.project.tracks.length) this.toggleMute(n - 1); } else if (part) this.perform.tapPart(part.id);
        return;
      }
      if (e.code.startsWith('Digit') && n <= this.project.tracks.length) {
        e.shiftKey ? this.toggleMute(n - 1) : this.selectTrack(n - 1, true);
        return;
      }
      const pageKey = { q: 'trig', n: 'note', w: 'src', e: 'mix', r: 'fx', t: 'lfo', u: 'gen', y: 'mst', i: 'hot' }[e.key.toLowerCase()];
      if (pageKey) this.setPage(pageKey);
      if ((e.key === 'ArrowUp' || e.key === 'ArrowDown') && this.page === 'note' && this.view === 'grid') {
        e.preventDefault();
        this.holdView();
        this.screen.scrollNotes(e.key === 'ArrowUp' ? 1 : -1);
      }
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        const pages = Math.ceil((this.editLen() || 16) / 16);
        this.stepPage = (this.stepPage + (e.key === 'ArrowRight' ? 1 : pages - 1)) % pages;
        this.holdView();
        this.renderSteps();
      }
    });
    window.addEventListener('keyup', (e) => {
      if (e.key.toLowerCase() === 'f') this.fillOff();
      if (e.key.toLowerCase() === 'g') this.stutterOff('keyboard');
      if (e.code === 'Space' && !e.target.closest?.('textarea, input')) e.preventDefault();
    });
    // Buttons give focus back after a click, so space/enter never re-press them.
    window.addEventListener('click', (e) => { const b = e.target.closest?.('button'); if (b && e.detail > 0) b.blur(); });
    // Power on from touchend/click (not pointerdown): iOS only unlocks audio there.
    installUnlock((state) => { if (state !== 'running' && this.powered) this.say('TAP ANYWHERE TO TURN SOUND BACK ON', true, 6000); });
    for (const ev of ['touchend', 'click']) window.addEventListener(ev, () => { if (!this.powered) this.powerOn(); }, { capture: true });
  }
}
