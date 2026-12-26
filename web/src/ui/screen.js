// The display: a small monochrome canvas, redrawn every frame from app state.

import { FX_PARAMS, MACHINES, MASTER_PARAMS, MIX_PARAMS, formatParam, paramToUnit, trackParamSpecs, unitToParam } from '../model/machines.js';
import { LFO_WAVES, lfoValue, rateLabel } from '../model/lfo.js';
import { noteName } from '../model/notation.js';
import { trackLen } from '../model/project.js';
import { moveSteps, roomFor } from '../model/step-edit.js';
import { ROOTS, SCALES, rootOf, scaleStep } from '../model/gen.js';
import { pc } from '../model/key.js';
import { wheelPixels } from './knob.js';

const MIN_W = 560;
const MIN_H = 228;
let W = MIN_W;       // a wide, low box makes the screen wider (see resize)
const MAX_H = 900;   // a tall box gives the screen more height, up to this
const FG = '#ededed';
const DIM = '#5a5a5a';
const FAINT = '#262626';
const ACCENT = '#ff4f2e';
const FONT = '"JetBrains Mono", "SF Mono", ui-monospace, Menlo, Consolas, monospace';

const MAX_ROWS = 18; // on the STEPS page; a melody that spans more is scrolled
const MIN_ROW = 17;  // a row of notes is never flatter than this, for a finger
const HOLD_MS = 450; // a press this long on a note selects it beside the ones that are selected
const HANDLE = 7;    // how far the handle at the end of a selected note sticks out
const TWICE_MS = 350; // two taps on a note within this time take it out

/** A chord with one note more, lowest first. */
const withNote = (notes, n) => [...new Set([...notes, n])].sort((a, b) => a - b);

export class Screen {
  constructor(app) {
    this.app = app;
    this.canvas = document.createElement('canvas');
    this.canvas.className = 'screen-canvas';
    this.ctx = this.canvas.getContext('2d');
    this.fft = null;
    this.wave = null;
    this.H = MIN_H;     // how tall the screen is, in its own units; it follows the shape of its box
    this.resize();
    window.addEventListener('resize', () => this.resize());
    // the screen grows with the window: redraw at the size it is shown, so it stays sharp
    if (typeof ResizeObserver !== 'undefined') new ResizeObserver(() => this.resize()).observe(this.canvas);
    this.lane = null;   // where the steps sit on the STEPS page, set while drawing
    this.noteView = null; // which notes the STEPS page shows: { key, low, count }
    this.drag = null;
    this.dragCount = 0;
    this.bindLane();
    this.bars = null;   // the bar under a drag on SOUND, MIX, FX, MST and HOT
    this.bindBars();
    const loop = () => { this.draw(); requestAnimationFrame(loop); };
    requestAnimationFrame(loop);
  }

  resize() {
    const box = this.canvas.getBoundingClientRect();
    W = box.height ? Math.max(MIN_W, Math.round((MIN_H * box.width) / box.height)) : MIN_W;
    this.H = box.width ? Math.round(Math.min(MAX_H, Math.max(MIN_H, (W * box.height) / box.width))) : MIN_H;
    const shown = Math.max(1, Math.min(box.width / W, box.height / this.H) || 1);
    const dpr = Math.min(4, Math.round(shown * (window.devicePixelRatio || 1) * 4) / 4);
    if (this.canvas.width === Math.round(W * dpr) && this.canvas.height === Math.round(this.H * dpr)) return;
    this.canvas.width = Math.round(W * dpr);
    this.canvas.height = Math.round(this.H * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  /** Top and height of the upright bars; the line under them is for what is selected. */
  get barBox() { return [12, this.H - 12 - 24]; }

  /** The height beyond the least the screen can be; every page gives it to its bars or its pattern. */
  get spare() { return this.H - MIN_H; }

  text(s, x, y, { size = 11, color = FG, align = 'left', weight = 500 } = {}) {
    const c = this.ctx;
    c.font = `${weight} ${size}px ${FONT}`;
    c.fillStyle = color;
    c.textAlign = align;
    c.textBaseline = 'alphabetic';
    c.fillText(s, x, y);
  }

  draw() {
    const { app } = this;
    const c = this.ctx;
    c.fillStyle = '#060606';
    c.fillRect(0, 0, W, this.H);
    if (!app.powered) return this.drawSplash();
    const p = app.store.project;
    const track = p.tracks[app.track];
    const part = app.editPart();

    if (['src', 'fx'].includes(app.page) && app.midi.out.plays(track)) this.drawOutside(track);
    else if (app.page === 'trig') this.drawNotes(track, part);
    else if (app.page === 'src') this.drawParams(MACHINES[track.machine].params, track.params, app.lockedValues());
    else if (app.page === 'mix') this.drawParams(MIX_PARAMS, track.mix, app.lockedValues());
    else if (app.page === 'levels') this.drawLevels(p);
    else if (app.page === 'fx') this.drawParams(FX_PARAMS, track.mix, app.lockedValues());
    else if (app.page === 'lfo') this.drawLfos(track);
    else if (app.page === 'gen') this.drawGen(track, part);
    else if (app.page === 'hot') this.drawHot(app);
    else this.drawMaster(p);

    // messages show on the line under the picture (see modes.js)
    if (app.selSteps.size) {
      const list = [...app.selSteps].sort((a, b) => a - b).map((s) => s + 1);
      const pageOk = ['trig', 'src', 'fx', 'mix'].includes(app.page);
      const what = list.length > 6 ? `${list.length} STEPS` : `STEP${list.length > 1 ? 'S' : ''} ${list.join(' ')}`;
      this.text(`${what} SELECTED: ${pageOk ? `KNOBS CHANGE ${list.length > 1 ? 'THESE' : 'IT'}${app.page === 'trig' && track.pitched ? '. DRAG THE END: LONGER' : ''}` : 'OPEN STEPS, SOUND OR FX TO CHANGE'}`, 10, this.H - 7, { color: ACCENT, weight: 700 });
      this.text('LET GO \u00d7', W - 12, this.H - 7, { color: FG, align: 'right', weight: 700 });
    }
  }

  drawSplash() {
    const t = performance.now() / 1000;
    const c = this.ctx;
    const y = 98 + this.spare / 2;
    this.text('GRV8', W / 2, y, { size: 34, weight: 800, align: 'center' });
    // the red dot of the logo
    c.fillStyle = ACCENT;
    c.beginPath();
    c.arc(W / 2 + c.measureText('GRV8').width / 2 + 9, y - 12, 4, 0, Math.PI * 2);
    c.fill();
    this.text('SUPERCOLLIDER GROOVEBOX', W / 2, 122 + this.spare / 2, { size: 10, color: DIM, align: 'center' });
    const blink = Math.floor(t * 2) % 2 === 0;
    this.text(this.app.bootMessage ?? 'PRESS ANY KEY TO POWER ON', W / 2, 168 + this.spare / 2, { size: 11, color: blink ? ACCENT : DIM, align: 'center', weight: 700 });
  }

  /**
   * The steps: sixteen of the selected track across the whole screen. Every row is a note
   * of the track's scale (SCALE and ROOT on the GEN page), so a drag stays in key; a note outside
   * the scale gets a row of its own. A drum track shows how hard each step hits instead.
   */
  drawNotes(track, part) {
    this.lane = null;
    if (!part) return;
    const c = this.ctx;
    const app = this.app;
    const ti = app.track;
    const tl = trackLen(part, ti);
    const row = part.tracks[ti];
    const first = app.stepPage * 16;
    const pitched = !!track.pitched;
    const [x0, y, h] = [40, 6, 198 + this.spare];
    const cw = (W - x0 - 12) / 16;
    const drag = this.drag?.ti === ti ? this.drag : null;
    const playing = app.seq.playing && app.playPart === part.id ? app.playStep % (first < tl ? tl : part.length) : -1;
    const lane = { page: 'trig', x0, y, h, cw, len: 16, tl, ti, first, pitched, partId: part.id };
    this.lane = lane;
    c.fillStyle = '#0c0c0c';
    c.fillRect(x0, y, 16 * cw, h);
    let label = 'VELOCITY';
    if (pitched) {
      const g = app.genKeyed();
      // the sampler's notes are playback speeds: every semitone counts
      lane.scale = track.machine === 'smp' ? SCALES.length - 1 : g.scale;
      lane.root = rootOf(track, row.slice(0, tl), g);
      const used = row.slice(0, tl).flatMap((s) => (s ? s.notes ?? [track.baseNote] : []));
      if (!used.length) used.push(track.baseNote);
      let lo = Math.min(...used);
      let hi = Math.max(...used);
      // room for two notes more on either side, and an octave at least
      lo = scaleStep(lo, -2, lane.root, lane.scale);
      hi = scaleStep(hi, 2, lane.root, lane.scale);
      while (hi - lo < 14 && hi < 127) hi = Math.min(127, hi + 1);
      const set = SCALES[lane.scale][1];
      lane.all = Array.from({ length: 128 }, (_, n) => n).filter((n) => set.includes(pc(n - lane.root)) || used.includes(n));
      // the page opens on the track's own notes and then stays where it is scrolled to, also while
      // notes come and go; another track, part or scale fits it again
      const key = [ti, part.id, lane.root, lane.scale, Math.floor(h / MIN_ROW)].join();
      if (this.noteView?.key !== key) {
        const fit = lane.all.filter((n) => n >= lo && n <= hi);
        const count = Math.min(MAX_ROWS, Math.floor(h / MIN_ROW), fit.length);
        this.noteView = { key, low: fit[Math.floor((fit.length - count) / 2)], count };
      }
      lane.start = this.viewStart(lane.all);
      lane.rows = lane.all.slice(lane.start, lane.start + this.noteView.count);
      lane.rh = h / lane.rows.length;
      // where the rows shown sit among all notes
      c.fillStyle = '#161616';
      c.fillRect(W - 9, y, 3, h);
      c.fillStyle = DIM;
      c.fillRect(W - 9, y + h * (1 - (lane.start + lane.rows.length) / lane.all.length), 3, (h * lane.rows.length) / lane.all.length);
      const { rows, rh } = lane;
      const size = Math.min(9, rh);
      rows.forEach((n, r) => {
        const top = y + h - (r + 1) * rh;
        const root = pc(n - lane.root) === 0;
        c.fillStyle = root ? '#21140f' : r % 2 ? '#0c0c0c' : '#121212';
        c.fillRect(x0, top, 16 * cw, Math.max(1, rh - 1));
        // with many rows only the roots are named, the notes themselves say the rest
        if (rh >= 7 || root) this.text(noteName(n).toUpperCase(), x0 - 6, top + rh / 2 + size * 0.36, { size, align: 'right', weight: 700, color: root ? ACCENT : DIM });
      });
      label = lane.scale === SCALES.length - 1 ? 'ALL 12 NOTES' : `${ROOTS[lane.root + 1]} ${SCALES[lane.scale][0]}`;
    }
    for (let i = 0; i <= 16; i++) { c.fillStyle = i % 4 ? '#1a1a1a' : '#343434'; c.fillRect(x0 + i * cw, y, 1, h); }
    if (playing >= first && playing < first + 16) { c.fillStyle = 'rgba(255,79,46,0.18)'; c.fillRect(x0 + (playing - first) * cw, y, cw, h); }
    const away = [];
    const again = first >= tl; // past its own length the track repeats, drawn fainter until it is changed there
    for (let i = 0; i < first + 16; i++) {
      const s = row[i % tl];
      if (!s) continue;
      const end = Math.min(i + (pitched ? s.len ?? 1 : 1), first + 16, (Math.floor(i / tl) + 1) * tl);
      if (end <= first) continue;
      const from = Math.max(i, first); // a long note from the page before runs on into this one
      const x = x0 + (from - first) * cw + 2;
      const w = (end - from) * cw - 3;
      const hot = drag?.at === i;
      const color = hot || app.selSteps.has(i) ? ACCENT : `rgba(237,237,237,${(0.4 + 0.55 * (s.vel ?? 0.8)) * (again ? 0.45 : 1)})`;
      if (!pitched) {
        const bh = Math.max(3, (s.vel ?? 0.8) * (h - 8));
        c.fillStyle = color;
        c.fillRect(x, y + h - bh, w, bh);
        this.text(String(Math.round((s.vel ?? 0.8) * 100)), x + w / 2, bh > 20 ? y + h - bh + 12 : y + h - bh - 4, { size: 9, align: 'center', weight: 700, color: bh > 20 ? '#060606' : DIM });
        continue;
      }
      for (const n of s.notes ?? [track.baseNote]) {
        const at = lane.rows.indexOf(n);
        if (at < 0) {
          // scrolled out of view: an arrow at the edge says where it is
          away.push([x + (cw - 3) / 2, n > lane.rows[0]]);
          continue;
        }
        c.fillStyle = color;
        const top = y + h - (at + 1) * lane.rh;
        c.fillRect(x, top + 0.5, w, Math.max(2, lane.rh - 2));
        // the end can be dragged: a selected note shows a handle, reaching into the next step if that is free
        if (app.selSteps.has(i) && i < tl && end === Math.min(i + (s.len ?? 1), tl)) {
          const hh = Math.max(2, lane.rh - 2);
          const hx = x + w - (end < tl && row[end] ? HANDLE : 0); // stays inside when a note starts there
          c.fillRect(hx, top + 0.5 + hh * 0.2, HANDLE, hh * 0.6);
          c.fillStyle = '#060606';
          for (const k of [-1, 2]) c.fillRect(hx + k, top + 0.5 + hh * 0.3, 1.5, hh * 0.4);
        }
        if (lane.rh >= 9) this.text(noteName(n).toUpperCase(), x + Math.min(w, cw - 3) / 2, top + lane.rh / 2 + 3, { size: 9, align: 'center', weight: 700, color: '#060606' });
      }
    }
    c.fillStyle = ACCENT;
    for (const [mid, up] of away) {
      const [edge, tip] = up ? [y + 6, y + 1] : [y + h - 6, y + h - 1];
      c.beginPath(); c.moveTo(mid - 5, edge); c.lineTo(mid + 5, edge); c.lineTo(mid, tip); c.fill();
    }
    if (app.selSteps.size) return; // the footer says what is selected
    const what = pitched ? 'TAP: ADD OR SELECT. TWICE: REMOVE. DRAG: MOVE, A GAP: SCROLL' : 'TAP: ADD OR SELECT. TWICE: REMOVE. DRAG: MOVE, UP: LOUDER';
    this.text(what, 12, this.H - 7, { size: 10, color: DIM });
    lane.keyed = pitched && track.machine !== 'smp';
    this.text(label, W - (lane.keyed ? 24 : 12), this.H - 7, { size: 10, color: lane.keyed ? FG : DIM, align: 'right', weight: 700 });
    if (!lane.keyed) return;
    // a tap on the key picks another one
    c.fillStyle = FG;
    c.beginPath(); c.moveTo(W - 19, this.H - 13); c.lineTo(W - 11, this.H - 13); c.lineTo(W - 15, this.H - 8); c.fill();
  }

  /** A tap on a note (or drum hit) selects it, a second one right after takes it out. Beside a note, a tap adds one. */
  tapNote(d) {
    const app = this.app;
    const row = app.editPart()?.tracks[d.ti];
    const s = row?.[d.step];
    if (!s) return;
    const now = performance.now();
    const last = this.lastTap;
    this.lastTap = null;
    if (d.add != null) {
      app.store.edit('steps', () => { s.notes = withNote(d.notes, d.add); }, d.group);
      this.sayNotes(d);
      app.seq.audition(d.ti, { ...s, len: 2 });
      return;
    }
    if (last && last.ti === d.ti && last.step === d.step && last.note === d.note && now - last.at < TWICE_MS) {
      const rest = d.notes?.filter((_, k) => k !== d.voice) ?? [];
      app.store.edit('steps', () => { if (rest.length) s.notes = rest; else row[d.step] = null; }, d.group);
      app.clearSelection();
      app.say(`${d.notes ? noteName(d.note).toUpperCase() : 'HIT'} REMOVED FROM STEP ${d.step + 1}`, false, 1400);
      return;
    }
    this.lastTap = { ti: d.ti, step: d.step, note: d.note, at: now };
    app.toggleOnly(d.step);
  }

  /** Names the notes a step holds after a tap. */
  sayNotes(d) {
    const notes = this.app.editPart()?.tracks[d.ti]?.[d.step]?.notes;
    this.app.say(`STEP ${d.step + 1}: ${notes ? notes.map(noteName).join(' ').toUpperCase() : 'EMPTY'}`, false, 1400);
  }

  /** The first of `all` rows that the STEPS page shows. */
  viewStart(all) {
    const { low, count } = this.noteView;
    const at = all.findIndex((n) => n >= low);
    return Math.max(0, Math.min(all.length - count, at < 0 ? all.length : at));
  }

  /** Scroll the STEPS page by `by` rows, up to higher notes. */
  scrollNotes(by) {
    const all = this.lane?.all;
    if (!all || !by) return;
    const last = all.length - this.noteView.count;
    this.noteView.low = all[Math.max(0, Math.min(last, this.viewStart(all) + by))];
  }

  /** Scroll just far enough to show `note`. */
  showNote(note) {
    const { all } = this.lane;
    const at = all.findIndex((n) => n >= note);
    const start = this.viewStart(all);
    if (at < start) this.scrollNotes(at - start);
    else if (at >= start + this.noteView.count) this.scrollNotes(at - start - this.noteView.count + 1);
  }

  /** The note of the row at height `y` on the STEPS page. */
  rowNote(y) {
    const L = this.lane;
    return L.rows[Math.min(L.rows.length - 1, Math.max(0, Math.floor((L.y + L.h - y) / L.rh)))];
  }

  /** From a pointer on the page to the canvas's own units, 560 wide and this.H high (the canvas is letterboxed). */
  toCanvas(e) {
    const r = this.canvas.getBoundingClientRect();
    const k = Math.min(r.width / W, r.height / this.H);
    return { x: (e.clientX - r.left - (r.width - W * k) / 2) / k, y: (e.clientY - r.top - (r.height - this.H * k) / 2) / k, k };
  }

  /** Whether a pointer is over the name of the key, at the foot of the STEPS page. */
  keyHit(e) {
    const L = this.lane;
    if (!L?.keyed || this.app.selSteps.size || this.app.page !== 'trig' || this.app.view !== 'grid' || !this.app.powered) return false;
    const { x, y } = this.toCanvas(e);
    return x > W - 130 && y > L.y + L.h;
  }

  /** Whether a pointer is over LET GO, at the foot of the screen while steps are selected. */
  letGoHit(e) {
    if (!this.app.selSteps.size || this.app.view !== 'grid' || !this.app.powered) return false;
    const { x, y } = this.toCanvas(e); // the whole line, for a finger
    return x >= 0 && x <= W && y > this.H - 24 && y <= this.H + 4;
  }

  /** Whether a pointer is over the note names on the STEPS page. */
  namesHit(e) {
    const L = this.lane;
    if (!L?.rows || this.app.page !== 'trig' || this.app.view !== 'grid' || !this.app.powered) return null;
    const { x, y } = this.toCanvas(e);
    return x < L.x0 && y >= L.y && y <= L.y + L.h ? { y } : null;
  }

  /**
   * The step whose end a pointer has hold of on the STEPS page, or null. A selected note's handle takes in most of
   * the step after it, unless a note stands there; of others it is the last bit, for a finger only of a long one.
   */
  endHit(e) {
    const L = this.lane;
    const app = this.app;
    if (!L?.rows || app.page !== 'trig' || app.view !== 'grid' || !app.powered) return null;
    const { x, y } = this.toCanvas(e);
    if (y < L.y || y > L.y + L.h || x < L.x0) return null;
    const row = app.editPart().tracks[L.ti];
    const note = this.rowNote(y);
    const notes = (s) => s?.notes ?? [app.project.tracks[L.ti].baseNote];
    for (let i = 0; i < Math.min(L.tl, L.first + 16); i++) {
      const s = row[i];
      if (!s || !notes(s).includes(note)) continue;
      const end = Math.min(i + (s.len ?? 1), L.tl);
      const at = L.x0 + (end - L.first) * L.cw;
      const lit = app.selSteps.has(i);
      const free = end >= L.tl || !row[end] || !notes(row[end]).includes(note);
      const before = lit || e.pointerType === 'mouse' || (s.len ?? 1) > 1 ? L.cw * 0.3 : 0;
      if (end > L.first && end <= L.first + 16 && x >= at - before && x < at + (lit && free ? L.cw * 0.75 : 0)) return { step: i, x, y, note, out: x >= at };
    }
    return null;
  }

  /** Which step a pointer is over on the STEPS page, or null. */
  laneHit(e) {
    const L = this.lane;
    if (!L || this.app.page !== L.page || this.app.view !== 'grid' || !this.app.powered) return null;
    const { x, y, k } = this.toCanvas(e);
    const slack = 6;   // a little room above and below for fingers
    if (y < L.y - slack || y > L.y + L.h + slack || x < L.x0 || x >= L.x0 + L.len * L.cw) return null;
    return { col: L.first + Math.floor((x - L.x0) / L.cw), x, y, k };
  }

  /**
   * Which on-screen bar a pointer is over, or null. Every bar stands for the knob right below it:
   * upright ones on SOUND, MIX, FX, LEVELS and HOT, flat ones on MST.
   * Returns where the bar sits so a drag can read a value.
   */
  barHit(e) {
    const app = this.app;
    if (!app.powered || app.view !== 'grid') return null;
    const { x, y } = this.toCanvas(e);
    const bw = W / 8;
    const i = Math.floor(x / bw);
    if (!['src', 'mix', 'fx', 'levels', 'hot', 'mst'].includes(app.page) || i < 0 || i >= 8 || !app.knobSpecs()[i]) return null;
    if (app.page === 'mst') return y < this.H - 60 ? null : { i, left: i * bw + 10, w: bw - 20 };
    const [top, h] = this.barBox;
    return y < top - 8 ? null : { i, top, h };
  }

  /** The value in 0..1 a pointer gives the bar it is dragging: the bar follows the finger. */
  barUnit(b, e) {
    const { x, y } = this.toCanvas(e);
    const u = b.w != null ? (x - b.left) / b.w : (b.top + b.h - y) / b.h;
    return Math.min(1, Math.max(0, u));
  }

  barInput(b, u) { this.app.knobInput(b.i, u); }

  /** Drag a bar on the screen to set it, like turning its knob. */
  bindBars() {
    const cv = this.canvas;
    cv.addEventListener('pointerdown', (e) => {
      if (e.button > 0 || this.drag || this.letGoHit(e)) return;
      const b = this.barHit(e);
      if (!b) return;
      e.preventDefault();
      b.id = e.pointerId;
      b.group = `bar${++this.dragCount}:${this.app.page}:${b.i}`;
      this.bars = b;
      cv.setPointerCapture(e.pointerId);
      this.barInput(b, this.barUnit(b, e));
    });
    cv.addEventListener('pointermove', (e) => {
      const b = this.bars;
      if (!b) {
        if (!this.drag && this.app.page !== 'trig') cv.style.cursor = this.barHit(e) ? (this.app.page === 'mst' ? 'ew-resize' : 'ns-resize') : '';
        return;
      }
      if (b.id !== e.pointerId) return;
      e.preventDefault();
      this.barInput(b, this.barUnit(b, e));
    });
    const end = (e) => {
      if (this.bars?.id !== e.pointerId) return;
      this.bars = null;
      if (cv.hasPointerCapture(e.pointerId)) cv.releasePointerCapture(e.pointerId);
    };
    cv.addEventListener('pointerup', end);
    cv.addEventListener('pointercancel', end);
  }

  bindLane() {
    const cv = this.canvas;
    const app = this.app;
    const stepAt = (L, col) => {
      const row = app.editPart()?.tracks[L.ti] ?? [];
      const i = col % L.tl;
      if (row[i]) return row[i];
      for (let j = i - 1; j >= 0; j--) if (row[j]) return j + (row[j].len ?? 1) > i ? row[j] : null;
      return null;
    };
    // a drag on an empty spot of the STEPS page, or on the note names, scrolls; a tap there adds `tap`
    const startScroll = (e, y, tap = null) => {
      this.drag = { id: e.pointerId, scroll: true, y, tap, done: 0, rh: this.lane.rh };
      cv.setPointerCapture(e.pointerId);
    };
    const addNote = ({ ti, step, note }) => {
      const part = app.editPart();
      if (!part?.tracks[ti]) return;
      app.store.edit('steps', () => {
        app.reach(part, ti, step);
        const row = part.tracks[ti];
        const s = row[step];
        if (s) s.notes = withNote(s.notes ?? [app.project.tracks[ti].baseNote], note);
        else row[step] = { vel: 0.8, prob: 1, len: 1, notes: [note] };
      }, `lane${++this.dragCount}`);
      app.touch();
      if (app.selSteps.size) app.clearSelection();
      this.sayNotes({ ti, step });
      app.seq.audition(ti, { ...part.tracks[ti][step], len: 2 });
    };
    cv.addEventListener('pointerdown', (e) => {
      if (e.button > 0 || this.keyHit(e) || this.letGoHit(e)) return;
      const names = this.namesHit(e);
      if (names) { e.preventDefault(); startScroll(e, names.y); return; }
      const end = this.endHit(e);
      if (end) {
        e.preventDefault();
        app.touch();
        const part = app.editPart();
        const row = part.tracks[this.lane.ti].slice(0, this.lane.tl);
        const steps = app.selSteps.has(end.step) ? [...app.selSteps].filter((i) => row[i]) : [end.step];
        this.drag = { id: e.pointerId, ti: this.lane.ti, step: end.step, at: end.step, x: end.x, note: end.note, notes: row[end.step].notes, out: end.out,
          voice: Math.max(0, row[end.step].notes?.indexOf(end.note) ?? 0), group: `lane${++this.dragCount}`, by: 0,
          stretch: steps.map((i) => ({ i, len: row[i].len ?? 1, room: roomFor(row, i) })) };
        cv.setPointerCapture(e.pointerId);
        return;
      }
      const hit = this.laneHit(e);
      if (!hit) return;
      e.preventDefault();
      const L = this.lane;
      const part = app.editPart();
      const track = app.project.tracks[L.ti];
      let i = hit.col;
      // a column under the tail of a long note belongs to that note
      const row = Array.from({ length: i + 1 }, (_, k) => part.tracks[L.ti][k % L.tl]);
      const start = i - (i % L.tl); // a note does not run on into the next time round
      if (!row[i]) for (let j = i - 1; j >= start; j--) if (row[j]) { if (j + (row[j].len ?? 1) > i) i = j; break; }
      if (L.rows) {
        const at = this.rowNote(hit.y);
        const near = row[i] && Math.min(...(row[i].notes ?? [track.baseNote]).map((n) => Math.abs(L.all.indexOf(n) - L.all.indexOf(at))));
        if (!row[i] || near > 1) { startScroll(e, hit.y, { ti: L.ti, step: i, note: at }); return; }
      }
      app.touch();
      const group = `lane${++this.dragCount}`;
      let added = false;
      if (row[i]) {
        if (i >= L.tl) app.store.edit('steps', () => app.reach(part, L.ti, i), group); // a repeat: from now on the track's own
      } else {
        // tap an empty column: a hit, and dragging on sets how hard (notes are added when the finger lifts)
        added = true;
        app.store.edit('steps', () => { app.reach(part, L.ti, i); part.tracks[L.ti][i] = { vel: 0.8, prob: 1, len: 1 }; }, group);
      }
      const s = part.tracks[L.ti][i];
      this.drag = { id: e.pointerId, ti: L.ti, step: i, x: hit.x, y: hit.y, group, at: i, by: 0,
        note: track.pitched ? s.notes?.[0] ?? track.baseNote : null, vel: s.vel ?? 0.8, last: null, added };
      if (L.rows) {
        // on the STEPS page every note of a chord is its own: the one under the finger moves. Right
        // beside a note it may be either, so a tap adds and a drag moves it.
        const at = this.rowNote(hit.y);
        const place = (n) => L.all.indexOf(n);
        const notes = s.notes ?? [track.baseNote];
        const gap = Math.min(...notes.map((n) => Math.abs(place(n) - place(at))));
        const voice = notes.reduce((b, n, k) => (Math.abs(place(n) - place(at)) < Math.abs(place(notes[b]) - place(at)) ? k : b), 0);
        Object.assign(this.drag, { add: gap === 1 ? at : null, notes: [...notes], voice, note: notes[voice], rh: Math.max(8, L.rh), root: L.root, scale: L.scale });
      }
      cv.setPointerCapture(e.pointerId);
      app.seq.audition(L.ti, { ...s, len: 2 });
      const d = this.drag;
      d.timer = setTimeout(() => {
        if (this.drag !== d || d.from || d.added) return;
        d.held = true;
        app.toggleSelect(d.step);
      }, HOLD_MS);
    });
    // what is lit moves together; a note that isn't moves alone
    const startMove = (d) => {
      const part = app.editPart();
      const tl = trackLen(part, d.ti);
      const lit = app.selSteps.has(d.step);
      d.from = part.tracks[d.ti].slice(0, tl).map((s) => (s ? structuredClone(s) : null));
      d.steps = lit ? [...app.selSteps].filter((i) => d.from[i]).sort((a, b) => a - b) : [d.step];
      d.alone = !lit && d.notes ? d.note : null;
      d.lit = lit;
      // on its own a note stays on the sixteen steps you see
      const page = this.lane?.first ?? 0;
      d.least = (lit ? 0 : Math.min(page, d.step)) - d.steps[0];
      d.most = (lit ? tl : Math.min(tl, page + 16)) - 1 - d.steps.at(-1);
    };
    cv.addEventListener('pointermove', (e) => {
      const d = this.drag;
      if (!d || d.id !== e.pointerId) {
        if (!d) { const hit = this.laneHit(e) ?? this.namesHit(e); cv.style.cursor = this.endHit(e) ? 'ew-resize' : hit ? (hit.col == null ? 'grab' : stepAt(this.lane, hit.col) ? 'grab' : 'copy') : ''; }
        return;
      }
      e.preventDefault();
      const L = this.lane;
      if (d.scroll) {
        // the rows follow the finger: pull down for higher notes
        const by = Math.round((this.toCanvas(e).y - d.y) / d.rh);
        if (by !== d.done) { this.scrollNotes(by - d.done); d.done = by; d.tap = null; }
        return;
      }
      if (!L || !app.editPart()?.tracks[d.ti]?.[d.at]) return;
      const at = this.toCanvas(e);
      const dx = at.x - d.x;
      if (d.stretch) {
        const by = Math.round(dx / L.cw);
        if (by === d.by) return;
        d.by = by;
        d.moved = true;
        app.store.edit('steps', () => {
          for (const { i, len, room } of d.stretch) app.editPart().tracks[d.ti][i].len = Math.max(1, Math.min(room, len + by));
        }, d.group);
        const own = d.stretch.find((x) => x.i === d.step);
        const len = app.editPart().tracks[d.ti][d.step].len;
        const next = d.step + own.room;
        app.say(`STEP ${d.step + 1}: LENGTH ${len}${own.len + by > own.room ? (next < L.tl && own.room < 32 ? '. THE NEXT NOTE STARTS THERE' : ', AS LONG AS IT GETS') : ''}`, false, 1600);
        return;
      }
      const dy = d.y - at.y; // up is positive
      const move = (by, up, change) => {
        if (!d.from) startMove(d);
        const to = Math.max(d.least, Math.min(d.most, by));
        if (to === d.by && up === d.up) return;
        d.by = to;
        d.up = up;
        d.at = d.step + to;
        const part = app.editPart();
        if (d.lit) app.selSteps = new Set(d.steps.map((i) => i + to));
        app.store.edit('steps', () => {
          moveSteps(d.from, { steps: d.steps, note: d.alone, by: to, ...change }).forEach((x, i) => { part.tracks[d.ti][i] = x; });
        }, d.group);
      };
      if (d.notes) {
        // a row of travel is one step of the scale, shift for octaves; a column is one step in time
        const up = Math.round(dy / d.rh);
        const by = Math.round(dx / L.cw);
        if (!d.from && !up && !by) return;
        const before = `${d.at}:${d.up ?? 0}`;
        const pitch = (n) => (!up ? n : e.shiftKey ? Math.min(127, Math.max(0, n + up * 12)) : scaleStep(n, up, d.root, d.scale));
        move(by, up * (e.shiftKey ? 100 : 1), { pitch, base: app.project.tracks[d.ti].baseNote });
        if (before === `${d.at}:${d.up}`) return;
        d.last = pitch(d.note);
        this.showNote(d.last); // past the edge the page follows
        const now = app.editPart().tracks[d.ti][d.at];
        if (now) app.seq.audition(d.ti, { ...now, ...(d.alone != null ? { notes: [d.last] } : {}), len: 2 });
        return;
      }
      // a drum hit goes sideways or gets louder and softer, whichever the finger does first
      d.axis ??= d.added || Math.abs(dy) > 8 ? 'vel' : Math.abs(dx) > L.cw / 2 ? 'time' : null;
      if (d.axis === 'time') move(Math.round(dx / L.cw), 0, {});
      else if (d.axis === 'vel') {
        const change = Math.round((dy / (L.h - 8)) * 100) / 100;
        if (change === d.last) return;
        if (!d.from) startMove(d);
        d.last = change;
        app.store.edit('steps', () => {
          for (const i of d.steps) app.editPart().tracks[d.ti][i].vel = Math.min(1, Math.max(0.05, Math.round(((d.from[i].vel ?? 0.8) + change) * 100) / 100));
        }, d.group);
      }
    });
    const end = (e) => {
      if (!this.drag || this.drag.id !== e.pointerId) return;
      const d = this.drag;
      this.drag = null;
      clearTimeout(d.timer);
      if (d.scroll) { if (d.tap && e.type === 'pointerup') addNote(d.tap); return; }
      if (d.stretch) {
        const s = app.editPart()?.tracks[d.ti]?.[d.step];
        if (d.moved) { if (s && !app.seq.playing) app.seq.audition(d.ti, s); }
        else if (e.type === 'pointerup') { if (d.out) { const step = d.step + (s.len ?? 1); if (step < this.lane.first + 16) addNote({ ti: d.ti, step, note: d.note }); } else this.tapNote(d); }
        return;
      }
      if (!d.from) {
        if (e.type === 'pointerup' && !d.added && !d.held) this.tapNote(d);
        return;
      }
      const s = app.editPart()?.tracks[d.ti]?.[d.at];
      if (s) app.say(this.lane?.pitched ? `STEP ${d.at + 1}: ${(s.notes ?? []).map(noteName).join(' ').toUpperCase()}` : `STEP ${d.at + 1}: VEL ${Math.round(s.vel * 100)}`, false, 1400);
    };
    cv.addEventListener('pointerup', end);
    cv.addEventListener('pointercancel', end);
    cv.addEventListener('pointerleave', () => { if (!this.drag) cv.style.cursor = ''; });
    // the wheel scrolls the notes; on a drum track it nudges how hard a step hits
    cv.addEventListener('click', (e) => { if (this.letGoHit(e)) app.clearSelection(); else if (this.keyHit(e)) app.pickKey(); });
    let scrolled = 0; // a trackpad sends many small scrolls: gather them into whole steps
    cv.addEventListener('wheel', (e) => {
      const hit = this.laneHit(e) ?? this.namesHit(e);
      if (!hit) return;
      const L = this.lane;
      const s = L.rows ? null : stepAt(L, hit.col);
      if (!s && !L.rows) return;
      e.preventDefault();
      const turn = -wheelPixels(e) / 30;
      scrolled = Math.sign(scrolled) === -Math.sign(turn) ? turn : scrolled + turn;
      if (Math.abs(scrolled) < 1) return;
      const dir = Math.sign(scrolled);
      scrolled = 0;
      if (L.rows) { this.scrollNotes(dir * Math.max(1, Math.round(Math.abs(turn)))); return; }
      app.store.edit('steps', () => {
        s.vel = Math.min(1, Math.max(0.05, Math.round(((s.vel ?? 0.8) + dir * 0.05) * 100) / 100));
      }, `wheel${L.ti}:${hit.col % L.tl}`);
    }, { passive: false });
  }

  /** An upright bar over knob i, filled to u; one that goes both ways grows from the middle. */
  drawBar(i, u, color, bipolar = false) {
    const c = this.ctx;
    const bw = W / 8;
    const [y, h] = this.barBox;
    const x = i * bw + 10;
    c.fillStyle = '#141414';
    c.fillRect(x, y, bw - 20, h);
    c.fillStyle = color;
    if (bipolar) c.fillRect(x, Math.min(y + h - 2, y + h * (1 - Math.max(u, 0.5))), bw - 20, Math.max(2, h * Math.abs(u - 0.5)));
    else c.fillRect(x, y + h * (1 - u), bw - 20, h * u);
  }

  /** The names and values are in the line at the foot of the screen, right above the knobs. */
  drawParams(specs, values, locked) {
    specs.forEach((spec, i) => {
      const isLock = locked && locked[spec.key] != null;
      this.drawBar(i, paramToUnit(spec, isLock ? locked[spec.key] : values[spec.key]), isLock ? ACCENT : FG, spec.min < 0);
    });
    const n = specs.length;
    if (n < 8) this.drawScope((n * W) / 8 + 10, this.barBox[0], ((8 - n) * W) / 8 - 20, this.barBox[1]);
  }

  /** SOUND and FX of a track that plays on an external synth: there is nothing to turn here. */
  drawOutside(track) {
    const y = 90 + this.spare / 2;
    this.text(`PLAYS ON ${this.app.midi.out.port.name.toUpperCase()}, CHANNEL ${track.midi.ch}`, W / 2, y, { align: 'center', weight: 700 });
    this.text('SHAPE THE SOUND ON THE SYNTH. LEVEL AND PAN ARE ON THE MIX PAGE', W / 2, y + 20, { align: 'center', color: DIM, size: 10 });
  }

  /** The HOT page: one bar per hot knob (the filter grows from the middle), then the scope. */
  drawHot(app) {
    app.hotSpecs.forEach((k, i) => {
      const u = app.hot[k.key];
      const amount = k.bipolar ? Math.abs(u - 0.5) * 2 : u;
      this.drawBar(i, u, amount > 0.001 ? ACCENT : FG, k.bipolar);
    });
    this.drawScope(W / 2 + 10, this.barBox[0], W / 2 - 20, this.barBox[1]);
  }

  /** LEVELS: how loud each track is, one over every knob; a muted one is dark, one that sounds flashes. */
  drawLevels(p) {
    const c = this.ctx;
    const [y, h] = this.barBox;
    this.app.levelTracks().forEach((ti, i) => {
      const t = p.tracks[ti];
      this.drawBar(i, paramToUnit(MIX_PARAMS[0], t.mix.amp), t.mute ? DIM : FG);
      const flash = this.app.flashLevel(ti);
      if (flash > 0) { c.fillStyle = `rgba(255,79,46,${flash})`; c.fillRect((i * W) / 8 + 10, y + h + 4, W / 8 - 20, 3); }
      if (t.mute) this.text('MUTED', ((i + 0.5) * W) / 8, y + h + 18, { align: 'center', size: 9, color: DIM, weight: 700 });
    });
  }

  /**
   * Both LFOs of the track. Each box says in words what the LFO moves and how,
   * draws two cycles of its shape between the lowest and highest value the
   * control will reach, and runs a dot along it in time with the engine.
   */
  drawLfos(track) {
    const c = this.ctx;
    const app = this.app;
    const specs = trackParamSpecs(track.machine);
    const stepDur = 60 / app.project.bpm / 4;
    // The engine's LFOs restart with play and otherwise run free; follow them by the clock.
    const pos = Math.max(0, (performance.now() - (app.seq.playing ? app.seq.startedAt : 0)) / 1000 / stepDur);
    const SHAPES = ['SINE', 'TRIANGLE', 'RAMP UP', 'SQUARE', 'RANDOM'];
    (track.lfos ?? []).forEach((lfo, n) => {
      const x = (n * W) / 2 + 10; // over its own four knobs
      const w = W / 2 - 20;
      const y = 28;
      const hgt = 106 + this.spare;
      const dest = specs.find((s) => s.key === lfo.dest);
      const depth = lfo.depth ?? 0;
      const live = dest && depth !== 0;
      this.text(`LFO ${n + 1}`, x, 18, { size: 10, weight: 700, color: live ? ACCENT : DIM });
      this.text(dest ? `MOVES ${dest.label}` : 'OFF', x + 44, 18, { size: 10, weight: 700, color: dest ? FG : DIM });
      c.strokeStyle = FAINT;
      c.strokeRect(x + 0.5, y + 0.5, w, hgt);
      if (!dest) {
        this.text(`TURN "${n + 1} MOVES" TO PICK`, x + w / 2, y + hgt / 2 - 4, { size: 10, color: DIM, align: 'center', weight: 700 });
        this.text('WHAT THIS LFO MOVES', x + w / 2, y + hgt / 2 + 12, { size: 10, color: DIM, align: 'center' });
        return;
      }
      const base = (lfo.dest in track.params ? track.params : track.mix)[lfo.dest] ?? dest.def;
      const u0 = paramToUnit(dest, base);
      const clamp = (u) => Math.min(1, Math.max(0, u));
      const at = (v) => clamp(u0 + v * depth * 0.5);          // LFO value -1..1 to the control's 0..1
      const py = (u) => y + hgt - 4 - u * (hgt - 8);
      const real = (u) => unitToParam(dest, u);
      // where the knob itself sits
      c.setLineDash([2, 3]); c.strokeStyle = DIM; c.beginPath(); c.moveTo(x, py(u0)); c.lineTo(x + w, py(u0)); c.stroke(); c.setLineDash([]);
      c.strokeStyle = live ? FG : DIM;
      c.lineWidth = 1.5;
      c.beginPath();
      const span = lfo.rate * 2;
      for (let i = 0; i <= w; i++) {
        const yy = py(at(lfoValue(lfo, (i / w) * span - 0.0001, app.track + n)));
        i ? c.lineTo(x + i, yy) : c.moveTo(x + i, yy);
      }
      c.stroke();
      c.lineWidth = 1;
      const lo = Math.min(at(-1), at(1));
      const hi = Math.max(at(-1), at(1));
      const unit = dest.unit ? ` ${dest.unit}` : '';
      this.text(`BETWEEN ${formatParam(dest, real(lo))}${unit} AND ${formatParam(dest, real(hi))}${unit}`, x, y + hgt + 31, { size: 10, color: DIM });
      if (live) {
        const ph = (pos % span) / span;
        const now = at(lfoValue(lfo, pos % span, app.track + n));
        c.fillStyle = 'rgba(255,79,46,0.35)'; c.fillRect(x + ph * w, y + 1, 1, hgt - 2);
        c.fillStyle = ACCENT; c.beginPath(); c.arc(x + ph * w, py(now), 3.5, 0, Math.PI * 2); c.fill();
        this.text(`NOW ${formatParam(dest, real(now))}`, x + w, 18, { size: 10, color: ACCENT, align: 'right', weight: 700 });
      }
      // a step that locks this control ignores the LFO: say so, or it looks broken
      const lockedSteps = (app.editPart()?.tracks[app.track] ?? []).filter((st) => st?.locks && lfo.dest in st.locks).length;
      if (lockedSteps && live) this.text(`${lockedSteps} STEPS IN THIS PART LOCK ${dest.label}: THEY IGNORE THE LFO`, x, y + hgt + 46, { size: 10, color: ACCENT });
      const perNote = lfo.dest === 'amp' || lfo.dest === 'transpose';
      this.text(depth === 0 ? 'DEPTH IS 0: TURN IT UP TO HEAR IT' : `${SHAPES[lfo.wave ?? 0]}, ONCE EVERY ${rateLabel(lfo.rate)}${perNote ? ', SET PER NOTE' : ''}`,
        x, y + hgt + 16, { size: 10, color: depth === 0 ? ACCENT : DIM });
    });
  }

  /**
   * The GEN page: the selected track's pattern drawn large (how loud each hit is, or how high
   * each note), whether it is evolving, and in words what the knobs below do.
   */
  drawGen(track, part) {
    const c = this.ctx;
    const app = this.app;
    if (!part) return;
    const ti = app.track;
    const g = app.genView();
    const tl = trackLen(part, ti);
    const steps = part.tracks[ti].slice(0, tl);
    const on = !!track.gen?.on;
    const pct = Math.round(g.amount * 100);
    this.text(on ? (pct ? `GEN IS ON: CHANGES ${pct}% EVERY TIME IT LOOPS. LOCK KEEPS THE ONE YOU HEAR` : 'GEN IS ON BUT EVOLVE IS 0%: TURN EVOLVE UP')
      : 'LOCKED: THE PATTERN STAYS AS IT IS. GEN ON LETS IT CHANGE BY ITSELF', 12, 18, { size: 10, weight: 700, color: on ? (pct ? FG : ACCENT) : DIM });

    const x0 = 12;
    const y0 = 28;
    const gw = W - 24;
    const gh = 90 + this.spare;
    const cw = gw / tl;
    c.strokeStyle = FAINT;
    c.strokeRect(x0 + 0.5, y0 + 0.5, gw, gh);
    const notes = steps.filter((s) => s?.notes?.length).map((s) => s.notes[0]);
    const lo = Math.min(...notes);
    const hi = Math.max(...notes);
    const playing = app.seq.playing && app.playPart === part.id ? app.playStep % tl : -1;
    for (let i = 0; i < tl; i++) {
      const x = x0 + i * cw;
      if (i % 4 === 0) { c.fillStyle = i % 16 === 0 ? '#2a2a2a' : '#141414'; c.fillRect(x, y0 + 1, 1, gh - 1); }
      if (i === playing) { c.fillStyle = 'rgba(255,79,46,0.18)'; c.fillRect(x, y0 + 1, cw, gh - 1); }
      const s = steps[i];
      if (!s) continue;
      const vel = s.vel ?? 0.8;
      c.fillStyle = i === playing ? ACCENT : `rgba(237,237,237,${0.3 + 0.7 * vel})`;
      const w = Math.max(2, cw - 3);
      if (track.pitched && notes.length) {
        // a note sits higher the higher it sounds
        const u = hi > lo ? ((s.notes?.[0] ?? lo) - lo) / (hi - lo) : 0.5;
        const y = y0 + gh - 10 - u * (gh - 26);
        c.fillRect(x + 1.5, y, w, 6);
        if (cw >= 26) this.text(noteName(s.notes?.[0] ?? lo).toUpperCase(), x + 1.5 + w / 2, y - 3, { size: 9, color: DIM, align: 'center' });
      } else {
        const bh = Math.max(4, vel * (gh - 10));
        c.fillRect(x + 1.5, y0 + gh - 2 - bh, w, bh);
      }
    }

    if (!steps.some(Boolean)) this.text('EMPTY: TURN HITS OR DICE TO MAKE A PATTERN', x0 + gw / 2, y0 + gh / 2 + 4, { size: 10, color: DIM, align: 'center', weight: 700 });
    const count = steps.slice(0, Math.min(16, tl)).filter(Boolean).length;
    let line = `${count} ${count === 1 ? 'HIT' : 'HITS'} IN ${Math.min(16, tl)} STEPS`;
    if (track.pitched) {
      line += `   NOTES: ${g.seed ? `DICE ${g.seed}` : 'YOUR OWN'}, SCALE ${app.rootName()} ${SCALES[g.scale][0]}`;
    } else if (g.seed) line += `   ACCENTS: DICE ${g.seed}`;
    this.text(line, 12, y0 + gh + 16, { size: 10, weight: 700 });
    const hints = [
      'HITS, ROTATE: SPREAD THAT MANY HITS EVENLY OVER THE BAR, THEN TURN THE BAR (EUCLIDEAN)',
      track.pitched ? 'DICE: A NEW PHRASE FOR EVERY NUMBER, FROM RANGE, SCALE AND ROOT. OFF = YOUR NOTES'
        : 'DICE: NEW ACCENTS AND GHOST HITS FOR EVERY NUMBER. OFF = AS YOU SET THEM',
      'EVOLVE: HOW MUCH IT CHANGES EVERY LOOP WHILE GEN IS ON',
    ];
    hints.forEach((t, k) => this.text(t, 12, y0 + gh + 32 + k * 14, { size: 10, color: DIM }));
  }

  drawMaster(p) {
    const c = this.ctx;
    const bw = W / 8;
    const y = this.H - 16;
    this.drawSpectrum(10, 10, W - 20, y - 26);
    MASTER_PARAMS.forEach((spec, i) => {
      c.fillStyle = '#141414';
      c.fillRect(i * bw + 10, y, bw - 20, 8);
      c.fillStyle = FG;
      c.fillRect(i * bw + 10, y, (bw - 20) * paramToUnit(spec, p.master[spec.key]), 8);
    });
  }

  analyser() { return this.app.store.engine?.analyser ?? null; }

  drawScope(x, y, w, h) {
    const c = this.ctx;
    c.strokeStyle = FAINT;
    c.strokeRect(x + 0.5, y + 0.5, w, h);
    const an = this.analyser();
    if (!an) { this.text('NO SCOPE', x + w / 2, y + h / 2 + 4, { align: 'center', size: 9, color: DIM }); return; }
    if (!this.wave || this.wave.length !== an.fftSize) this.wave = new Float32Array(an.fftSize);
    an.getFloatTimeDomainData(this.wave);
    c.strokeStyle = FG;
    c.lineWidth = 1;
    c.beginPath();
    const n = 512;
    for (let i = 0; i < n; i++) {
      const v = this.wave[i * 2] ?? 0;
      const px = x + (i / (n - 1)) * w;
      const py = y + h / 2 - Math.max(-1, Math.min(1, v)) * (h / 2 - 2);
      i ? c.lineTo(px, py) : c.moveTo(px, py);
    }
    c.stroke();
  }

  drawSpectrum(x, y, w, h) {
    const c = this.ctx;
    const an = this.analyser();
    if (!an) {
      c.fillStyle = FAINT;
      c.fillRect(x, y + h - 1, w, 1);
      this.text('SPECTRUM ON WASM ENGINE ONLY', x + w / 2, y + h / 2, { align: 'center', size: 9, color: DIM });
      return;
    }
    if (!this.fft || this.fft.length !== an.frequencyBinCount) this.fft = new Uint8Array(an.frequencyBinCount);
    an.getByteFrequencyData(this.fft);
    const bars = 64;
    const bw = w / bars;
    const nyq = (an.context?.sampleRate ?? 48000) / 2;
    for (let b = 0; b < bars; b++) {
      const f0 = 30 * (16000 / 30) ** (b / bars);
      const f1 = 30 * (16000 / 30) ** ((b + 1) / bars);
      const i0 = Math.floor((f0 / nyq) * this.fft.length);
      const i1 = Math.max(i0 + 1, Math.floor((f1 / nyq) * this.fft.length));
      let m = 0;
      for (let i = i0; i < i1; i++) m = Math.max(m, this.fft[i]);
      const v = m / 255;
      c.fillStyle = v > 0.85 ? ACCENT : FG;
      c.fillRect(x + b * bw + 1, y + h * (1 - v), bw - 2, h * v);
    }
  }
}
