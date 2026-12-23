// The display: a small monochrome canvas, redrawn every frame from app state.

import { FX_PARAMS, MACHINES, MASTER_PARAMS, MIX_PARAMS, formatParam, paramToUnit, trackParamSpecs, unitToParam } from '../model/machines.js';
import { LFO_WAVES, lfoValue, rateLabel } from '../model/lfo.js';
import { noteName } from '../model/notation.js';
import { trackLen } from '../model/project.js';
import { ROOTS, SCALES, rootOf, scaleStep } from '../model/gen.js';
import { pc } from '../model/key.js';
import { wheelPixels } from './knob.js';

const W = 560;
const MIN_H = 228;
const MAX_H = 400;   // a tall box gives the screen more height, up to this
const FG = '#ededed';
const DIM = '#5a5a5a';
const FAINT = '#262626';
const ACCENT = '#ff4f2e';
const FONT = '"JetBrains Mono", "SF Mono", ui-monospace, Menlo, Consolas, monospace';

const MAX_ROWS = 18; // on the NOTE page; a melody that spans more is scrolled
const HOLD_MS = 280; // a press this long selects the step, as on the step keys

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
    this.lane = null;   // where the note lane sits on the TRIG page, set while drawing
    this.noteView = null; // which notes the NOTE page shows: { key, low, count }
    this.drag = null;
    this.dragCount = 0;
    this.bindLane();
    this.bars = null;   // the bar under a drag on SRC, MIX, FX, MST and HOT
    this.bindBars();
    const loop = () => { this.draw(); requestAnimationFrame(loop); };
    requestAnimationFrame(loop);
  }

  resize() {
    const box = this.canvas.getBoundingClientRect();
    this.H = box.width ? Math.round(Math.min(MAX_H, Math.max(MIN_H, (W * box.height) / box.width))) : MIN_H;
    const shown = Math.max(1, Math.min(box.width / W, box.height / this.H) || 1);
    const dpr = Math.min(4, Math.round(shown * (window.devicePixelRatio || 1) * 4) / 4);
    if (this.canvas.width === W * dpr && this.canvas.height === this.H * dpr) return;
    this.canvas.width = W * dpr;
    this.canvas.height = this.H * dpr;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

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
    const seq = app.seq;

    // header
    this.text(`T${app.track + 1}`, 10, 18, { color: ACCENT, weight: 700 });
    const nx = app.track >= 9 ? 42 : 34;
    this.text(`${track.name}`, nx, 18, { weight: 700 });
    const mlabel = app.machineLabel(track);
    if (mlabel !== track.name) this.text(mlabel, nx + track.name.length * 7 + 10, 18, { color: DIM });
    this.text(app.page.toUpperCase(), 280, 18, { color: DIM, align: 'center' });
    const songTxt = seq.songMode && p.song.length ? `  ${seq.songIndex + 1}.${seq.songRepeat + 1}` : '';
    const lockTxt = app.hold ? `LOCK ${Math.max(1, Math.ceil((app.hold.until - performance.now()) / 1000))}s  ` : '';
    this.text(`${lockTxt}${part?.name ?? '--'}${songTxt}`, W - 76, 18, { align: 'right', weight: 700, color: app.hold ? '#39d98a' : FG });
    this.text(`${p.bpm.toFixed(1)}`, W - 10, 18, { align: 'right', color: seq.playing ? ACCENT : FG });
    c.fillStyle = FAINT;
    c.fillRect(10, 26, W - 20, 1);

    if (['src', 'fx'].includes(app.page) && app.midi.out.plays(track)) this.drawOutside(track);
    else if (app.page === 'trig') this.drawTrig(p, part);
    else if (app.page === 'note') this.drawNotes(track, part);
    else if (app.page === 'src') this.drawParams(MACHINES[track.machine].params, track.params, app.lockedValues());
    else if (app.page === 'mix') this.drawMix(p);
    else if (app.page === 'fx') this.drawParams(FX_PARAMS, track.mix, app.lockedValues());
    else if (app.page === 'lfo') this.drawLfos(track);
    else if (app.page === 'gen') this.drawGen(track, part);
    else if (app.page === 'hot') this.drawHot(app);
    else this.drawMaster(p);

    // footer message
    const msg = app.message;
    if (msg && performance.now() < msg.until) {
      c.fillStyle = msg.error ? ACCENT : FG;
      c.fillRect(0, this.H - 20, W, 20);
      this.text(msg.text, 10, this.H - 6, { color: '#060606', weight: 700 });
    } else if (app.selSteps.size) {
      const list = [...app.selSteps].sort((a, b) => a - b).map((s) => s + 1).join(' ');
      const pageOk = ['src', 'fx', 'mix'].includes(app.page);
      this.text(`STEP ${list} SELECTED: ${app.page === 'note' ? 'THE KNOBS CHANGE IT' : pageOk ? 'KNOBS CHANGE THIS STEP ONLY' : 'OPEN SRC OR FX TO LOCK KNOBS TO IT'}`, 10, this.H - 7, { color: ACCENT, weight: 700 });
      this.text('TAP IT AGAIN WHEN DONE', W - 10, this.H - 7, { color: DIM, align: 'right' });
    }
  }

  drawSplash() {
    const t = performance.now() / 1000;
    this.text('GRV-8', W / 2, 98 + this.spare / 2, { size: 34, weight: 800, align: 'center' });
    this.text('SUPERCOLLIDER GROOVEBOX', W / 2, 122 + this.spare / 2, { size: 10, color: DIM, align: 'center' });
    const blink = Math.floor(t * 2) % 2 === 0;
    this.text(this.app.bootMessage ?? 'PRESS ANY KEY TO POWER ON', W / 2, 168 + this.spare / 2, { size: 11, color: blink ? ACCENT : DIM, align: 'center', weight: 700 });
  }

  drawTrig(p, part) {
    const c = this.ctx;
    if (!part) return;
    const app = this.app;
    const len = part.length;
    const x0 = 34;
    const y0 = 38;
    const gw = W - x0 - 12;
    const cw = gw / len;
    const n = p.tracks.length;
    const rh = Math.min(16, (88 + this.spare * 0.65) / n);
    const playing = app.seq.playing && app.seq.partId === part.id ? app.playStep : -1;
    for (let ti = 0; ti < n; ti++) {
      const tr = p.tracks[ti];
      const y = y0 + ti * rh;
      const sel = ti === app.track;
      this.text(String(ti + 1), 12, y + rh - 4, { color: sel ? ACCENT : tr.mute ? FAINT : DIM, size: n > 10 ? 8 : 10, weight: 700 });
      const flash = app.flashLevel(ti);
      if (flash > 0) { c.fillStyle = `rgba(255,79,46,${flash})`; c.fillRect(26, y + 2, 4, rh - 5); }
      const tl = trackLen(part, ti);
      for (let i = 0; i < len; i++) {
        // past its own length a track loops: the repeats are drawn fainter
        const s = part.tracks[ti][i % tl];
        const loop = i >= tl;
        const x = x0 + i * cw;
        const inPage = !loop && Math.floor(i / 16) === app.stepPage;
        if (i % 4 === 0) { c.fillStyle = '#111'; c.fillRect(x, y, 1, rh - 2); }
        if (s) {
          const a = (tr.mute ? 0.25 : 0.35 + 0.65 * (s.vel ?? 0.8)) * (loop ? 0.4 : 1);
          c.fillStyle = sel ? `rgba(237,237,237,${a})` : `rgba(160,160,160,${a * 0.8})`;
          const w = Math.max(2, cw * (s.len ?? 1) - 2);
          c.fillRect(x + 1, y + 2, Math.min(w, (len - i) * cw - 2), Math.max(2, rh - 6));
          if (s.retrig > 1) { c.fillStyle = '#060606'; for (let k = 1; k < Math.min(s.retrig, 4); k++) c.fillRect(x + 1 + (k * (cw - 2)) / Math.min(s.retrig, 4), y + 2, 1, Math.max(2, rh - 6)); c.fillStyle = FG; }
          if (!loop && s.locks && Object.keys(s.locks).length) { c.fillStyle = ACCENT; c.fillRect(x + 1, y + rh - 4, Math.max(2, cw - 2), 2); }
        } else if (sel && inPage) {
          c.fillStyle = '#1b1b1b';
          c.fillRect(x + cw / 2 - 1, y + rh / 2 - 2, 2, 2);
        }
      }
      if (sel) { c.strokeStyle = '#3a3a3a'; c.strokeRect(x0 - 0.5, y - 0.5, tl * cw, rh - 2); }
    }
    // edit page bracket
    if (trackLen(part, app.track) > 16) {
      c.fillStyle = DIM;
      c.fillRect(x0 + app.stepPage * 16 * cw, y0 + n * rh + 2, 16 * cw, 2);
    }
    if (playing >= 0) {
      c.fillStyle = 'rgba(255,79,46,0.28)';
      c.fillRect(x0 + playing * cw, y0 - 2, cw, n * rh);
    }
    const laneY = y0 + n * rh + 6;
    // few tracks leave some of the spare height over: the lane takes it
    const laneH = 42 + this.spare - Math.max(0, n * rh - 88);
    this.drawLane(p.tracks[app.track], part, x0, laneY, cw, laneH, playing);
    // selected step detail
    const tr = p.tracks[app.track];
    const sel = [...app.selSteps].map((i) => part.tracks[app.track][i]).filter(Boolean);
    const yInfo = laneY + laneH + 16;
    if (sel.length) {
      const s = sel[0];
      const notes = tr.pitched ? (s.notes ?? [tr.baseNote]).map(noteName).join(' ').toUpperCase() : '--';
      const locks = app.lockText(s);
      this.text(`NOTE ${notes}   VEL ${Math.round((s.vel ?? 0.8) * 100)}   LEN ${s.len ?? 1}   PROB ${Math.round((s.prob ?? 1) * 100)}%${s.retrig > 1 ? `   RETRIG ×${s.retrig}` : ''}`, 12, yInfo, { color: FG });
      if (yInfo + 14 < this.H - 22) this.text(locks ? `OWN VALUES: ${locks}` : 'NO OWN KNOB VALUES ON THIS STEP YET', 12, yInfo + 14, { color: locks ? ACCENT : DIM, size: 10 });
    } else if (app.hoverStep != null && part.tracks[app.track][app.hoverStep]?.locks) {
      this.text(`STEP ${app.hoverStep + 1} HAS ITS OWN ${app.lockText(part.tracks[app.track][app.hoverStep])}`, 12, yInfo, { color: ACCENT });
    } else {
      const tl = trackLen(part, app.track);
      const trigs = part.tracks[app.track].slice(0, tl).filter(Boolean).length;
      this.text(`${part.name}  ${len} STEPS  ${trigs} TRIGS ON T${app.track + 1}${tl < len ? ` (${tl} STEPS, LOOPS)` : ''}   SWING ${Math.round(50 + (p.swing ?? 0) * 25)}%`, 12, yInfo, { color: DIM });
      this.text(tr.pitched ? 'DRAG A NOTE UP OR DOWN' : 'DRAG A BAR: HOW HARD IT HITS', W - 12, yInfo, { color: '#444', size: 10, align: 'right' });
    }
  }

  /**
   * The note lane under the TRIG grid: the selected track's steps, drawn higher the higher
   * they sound (or, on a drum track, the louder they hit). Drag a bar up or down to change it,
   * tap an empty column to add a step there.
   */
  drawLane(track, part, x0, y, cw, h, playing) {
    const c = this.ctx;
    const app = this.app;
    const ti = app.track;
    const len = part.length;
    const tl = trackLen(part, ti);
    const row = part.tracks[ti];
    const pitched = !!track.pitched;
    // the pitch range shown: at least an octave, and frozen while a drag is on so bars don't jump
    let lo, hi;
    if (pitched) {
      const ns = row.slice(0, tl).filter((s) => s).map((s) => s.notes?.[0] ?? track.baseNote);
      if (this.drag && this.drag.ti === ti) ({ lo, hi } = this.drag);
      else if (!ns.length) { lo = track.baseNote - 6; hi = track.baseNote + 6; }
      else {
        lo = Math.min(...ns); hi = Math.max(...ns);
        const pad = Math.max(0, 12 - (hi - lo));
        lo -= Math.floor(pad / 2); hi += Math.ceil(pad / 2);
      }
    }
    this.lane = { page: 'trig', first: 0, x0, y, h, cw, len, tl, ti, partId: part.id, pitched, lo, hi };
    c.fillStyle = '#0c0c0c';
    c.fillRect(x0, y, len * cw, h);
    for (let i = 0; i < len; i += 4) { c.fillStyle = i % 16 === 0 ? '#222' : '#161616'; c.fillRect(x0 + i * cw, y, 1, h); }
    if (pitched) {
      // faint line on every C so the octave is readable
      for (let m = Math.ceil(lo / 12) * 12; m <= hi; m += 12) { c.fillStyle = '#1a1a1a'; c.fillRect(x0, this.laneY(m), len * cw, 1); }
    }
    this.text(pitched ? 'NOTE' : 'VEL', x0 - 4, y + 9, { size: 8, color: DIM, align: 'right', weight: 700 });
    if (pitched) this.text(noteName(hi).toUpperCase(), x0 - 4, y + 19, { size: 7, color: '#444', align: 'right' });
    if (pitched) this.text(noteName(lo).toUpperCase(), x0 - 4, y + h - 1, { size: 7, color: '#444', align: 'right' });
    const w = Math.max(2, cw - 2);
    for (let i = 0; i < len; i++) {
      const s = row[i % tl];
      if (!s) continue;
      const loop = i >= tl;
      const x = x0 + i * cw + 1;
      const hot = this.drag?.step === i % tl && this.drag.ti === ti;
      const selected = !loop && app.selSteps.has(i);
      const color = hot || i === playing ? ACCENT : selected ? FG : `rgba(237,237,237,${loop ? 0.25 : 0.4 + 0.5 * (s.vel ?? 0.8)})`;
      if (pitched) {
        const note = s.notes?.[0] ?? track.baseNote;
        const yy = this.laneY(note);
        c.fillStyle = color;
        c.fillRect(x, yy - 2, Math.max(2, Math.min(cw * (s.len ?? 1), (len - i) * cw) - 2), 5);
        // the other notes of a chord, faint, above it
        if (s.notes?.length > 1) { c.fillStyle = 'rgba(237,237,237,0.25)'; for (const m of s.notes.slice(1)) c.fillRect(x, this.laneY(m) - 1, w, 2); }
        if (!loop && (cw >= 26 || hot)) this.text(noteName(note).toUpperCase(), x + w / 2, Math.max(y + 8, yy - 4), { size: 8, color: hot ? ACCENT : DIM, align: 'center', weight: hot ? 700 : 500 });
      } else {
        const bh = Math.max(3, (s.vel ?? 0.8) * (h - 4));
        c.fillStyle = color;
        c.fillRect(x, y + h - bh, w, bh);
        if (hot) this.text(String(Math.round((s.vel ?? 0.8) * 100)), x + w / 2, Math.max(y + 8, y + h - bh - 3), { size: 8, color: ACCENT, align: 'center', weight: 700 });
      }
    }
  }

  /**
   * The NOTE page: sixteen steps of the selected track across the whole screen. Every row is a note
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
    const [x0, y, h] = [40, 32, 172 + this.spare];
    const cw = (W - x0 - 12) / 16;
    const drag = this.drag?.ti === ti ? this.drag : null;
    const playing = app.seq.playing && app.seq.partId === part.id ? app.playStep % tl : -1;
    const lane = { page: 'note', x0, y, h, cw, len: 16, tl, ti, first, pitched, partId: part.id };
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
      const key = [ti, part.id, lane.root, lane.scale].join();
      if (this.noteView?.key !== key) {
        const fit = lane.all.filter((n) => n >= lo && n <= hi);
        const count = Math.min(MAX_ROWS, fit.length);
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
    } else this.text('VEL', x0 - 6, y + 9, { size: 9, align: 'right', weight: 700, color: DIM });
    for (let i = 0; i <= 16; i++) { c.fillStyle = i % 4 ? '#1a1a1a' : '#343434'; c.fillRect(x0 + i * cw, y, 1, h); }
    if (playing >= first && playing < first + 16) { c.fillStyle = 'rgba(255,79,46,0.18)'; c.fillRect(x0 + (playing - first) * cw, y, cw, h); }
    // past the track's own length there is nothing to edit
    if (tl < first + 16) { c.fillStyle = 'rgba(6,6,6,0.75)'; c.fillRect(x0 + (tl - first) * cw + 1, y, (first + 16 - tl) * cw, h); }
    const away = [];
    for (let i = 0; i < Math.min(tl, first + 16); i++) {
      const s = row[i];
      if (!s) continue;
      const end = Math.min(i + (pitched ? s.len ?? 1 : 1), first + 16, tl);
      if (end <= first) continue;
      const from = Math.max(i, first); // a long note from the page before runs on into this one
      const x = x0 + (from - first) * cw + 2;
      const w = (end - from) * cw - 3;
      const hot = drag?.step === i;
      const color = hot || app.selSteps.has(i) ? ACCENT : `rgba(237,237,237,${0.4 + 0.55 * (s.vel ?? 0.8)})`;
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
        if (lane.rh >= 9) this.text(noteName(n).toUpperCase(), x + Math.min(w, cw - 3) / 2, top + lane.rh / 2 + 3, { size: 9, align: 'center', weight: 700, color: '#060606' });
      }
    }
    c.fillStyle = ACCENT;
    for (const [mid, up] of away) {
      const [edge, tip] = up ? [y + 6, y + 1] : [y + h - 6, y + h - 1];
      c.beginPath(); c.moveTo(mid - 5, edge); c.lineTo(mid + 5, edge); c.lineTo(mid, tip); c.fill();
    }
    if (app.selSteps.size) return; // the footer says what is selected
    const what = pitched ? 'TAP: ADD, REMOVE. DRAG A NOTE: MOVE IT, A GAP: SCROLL. HOLD: SELECT' : 'TAP: ADD OR REMOVE A HIT. DRAG: HOW HARD. HOLD: SELECT';
    this.text(what, 12, this.H - 7, { size: 10, color: DIM });
    this.text(label, W - 12, this.H - 7, { size: 10, color: DIM, align: 'right', weight: 700 });
  }

  /** Where a note sits in the lane. */
  laneY(note) {
    const { y, h, lo, hi } = this.lane;
    const u = Math.min(1, Math.max(0, (note - lo) / Math.max(1, hi - lo)));
    return y + h - 4 - u * (h - 8);
  }

  /** A tap on a step of the NOTE page: adds a note beside one, else removes the note (or drum hit) itself. */
  tapNote(d) {
    const app = this.app;
    const row = app.editPart()?.tracks[d.ti];
    const s = row?.[d.step];
    if (!s) return;
    const rest = d.notes?.filter((_, k) => k !== d.voice) ?? [];
    app.store.edit('steps', () => {
      if (d.add != null) s.notes = withNote(d.notes, d.add);
      else if (rest.length) s.notes = rest;
      else row[d.step] = null;
    }, d.group);
    if (d.notes) this.sayNotes(d);
    if (row[d.step]) app.seq.audition(d.ti, { ...s, len: 2 });
    else if (app.selSteps.delete(d.step)) app.clearSelection();
  }

  /** Names the notes a step holds after a tap. */
  sayNotes(d) {
    const notes = this.app.editPart()?.tracks[d.ti]?.[d.step]?.notes;
    this.app.say(`STEP ${d.step + 1}: ${notes ? notes.map(noteName).join(' ').toUpperCase() : 'EMPTY'}`, false, 1400);
  }

  /** The first of `all` rows that the NOTE page shows. */
  viewStart(all) {
    const { low, count } = this.noteView;
    const at = all.findIndex((n) => n >= low);
    return Math.max(0, Math.min(all.length - count, at < 0 ? all.length : at));
  }

  /** Scroll the NOTE page by `by` rows, up to higher notes. */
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

  /** The note of the row at height `y` on the NOTE page. */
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

  /** Whether a pointer is over the note names on the NOTE page. */
  namesHit(e) {
    const L = this.lane;
    if (!L?.rows || this.app.page !== 'note' || this.app.view !== 'grid' || !this.app.powered) return null;
    const { x, y } = this.toCanvas(e);
    return x < L.x0 && y >= L.y && y <= L.y + L.h ? { y } : null;
  }

  /** Which step a pointer is over in the lane (TRIG) or on the NOTE page, or null. */
  laneHit(e) {
    const L = this.lane;
    if (!L || this.app.page !== L.page || this.app.view !== 'grid' || !this.app.powered) return null;
    const { x, y, k } = this.toCanvas(e);
    const slack = 6;   // a little room above and below for fingers
    if (y < L.y - slack || y > L.y + L.h + slack || x < L.x0 || x >= L.x0 + L.len * L.cw) return null;
    return { col: L.first + Math.floor((x - L.x0) / L.cw), x, y, k };
  }

  /**
   * Which on-screen bar a pointer is over, or null. SRC, FX and HOT draw eight
   * vertical bars that stand for the eight knobs, MIX one level bar per track,
   * MST eight horizontal bars. Returns where the bar sits so a drag can read a value.
   */
  barHit(e) {
    const app = this.app;
    if (!app.powered || app.view !== 'grid') return null;
    const { x, y } = this.toCanvas(e);
    const page = app.page;
    if (page === 'mix') {
      const n = app.project.tracks.length;
      const bw = (W - 24) / n;
      const i = Math.floor((x - 12) / bw);
      if (i < 0 || i >= n || y < 30 || y > 160 + this.spare) return null;
      return { kind: 'level', i, top: 36, h: 110 + this.spare };
    }
    if (page === 'src' || page === 'fx' || page === 'hot') {
      const bw = (W - 24) / 8;
      const i = Math.floor((x - 12) / bw);
      if (i < 0 || i >= 8 || y < 32 || y > 175 + this.spare || !app.knobSpecs()[i]) return null;
      return { kind: 'knob', i, top: 40, h: 96 + this.spare };
    }
    if (page === 'mst') {
      const bw = (W - 24) / 8;
      const i = Math.floor((x - 12) / bw);
      if (i < 0 || i >= 8 || y < 108 + this.spare || y > 162 + this.spare || !app.knobSpecs()[i]) return null;
      return { kind: 'knob', i, left: 12 + i * bw + 8, w: bw - 16 };
    }
    return null;
  }

  /** The value in 0..1 a pointer gives the bar it is dragging: the bar follows the finger. */
  barUnit(b, e) {
    const { x, y } = this.toCanvas(e);
    const u = b.w != null ? (x - b.left) / b.w : (b.top + b.h - y) / b.h;
    return Math.min(1, Math.max(0, u));
  }

  barInput(b, u) {
    const app = this.app;
    if (b.kind === 'knob') { app.knobInput(b.i, u); return; }
    if (app.track !== b.i) app.selectTrack(b.i);
    app.store.edit('sound', (p) => { p.tracks[b.i].mix.amp = unitToParam(MIX_PARAMS[0], u); }, b.group);
  }

  /** Drag a bar on the screen to set it, like turning its knob. */
  bindBars() {
    const cv = this.canvas;
    cv.addEventListener('pointerdown', (e) => {
      if (e.button > 0 || this.drag) return;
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
        if (!this.drag && !['trig', 'note'].includes(this.app.page)) cv.style.cursor = this.barHit(e) ? (this.app.page === 'mst' ? 'ew-resize' : 'ns-resize') : '';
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
    // a drag on an empty spot of the NOTE page, or on the note names, scrolls; a tap there adds `tap`
    const startScroll = (e, y, tap = null) => {
      this.drag = { id: e.pointerId, scroll: true, y, tap, done: 0, rh: this.lane.rh };
      cv.setPointerCapture(e.pointerId);
    };
    const addNote = ({ ti, step, note }) => {
      const row = app.editPart()?.tracks[ti];
      if (!row) return;
      app.store.edit('steps', () => {
        const s = row[step];
        if (s) s.notes = withNote(s.notes ?? [app.project.tracks[ti].baseNote], note);
        else row[step] = { vel: 0.8, prob: 1, len: 1, notes: [note] };
      }, `lane${++this.dragCount}`);
      this.sayNotes({ ti, step });
      app.seq.audition(ti, { ...row[step], len: 2 });
    };
    cv.addEventListener('pointerdown', (e) => {
      if (e.button > 0) return;
      const names = this.namesHit(e);
      if (names) { e.preventDefault(); startScroll(e, names.y); return; }
      const hit = this.laneHit(e);
      if (!hit) return;
      e.preventDefault();
      const L = this.lane;
      const part = app.editPart();
      const track = app.project.tracks[L.ti];
      let i = hit.col % L.tl;
      // a column under the tail of a long note belongs to that note
      const row = part.tracks[L.ti];
      if (!row[i]) for (let j = i - 1; j >= 0; j--) if (row[j]) { if (j + (row[j].len ?? 1) > i) i = j; break; }
      if (L.rows) {
        if (hit.col >= L.tl) { startScroll(e, hit.y); return; }
        const at = this.rowNote(hit.y);
        const near = row[i] && Math.min(...(row[i].notes ?? [track.baseNote]).map((n) => Math.abs(L.all.indexOf(n) - L.all.indexOf(at))));
        if (!row[i] || near > 1) { startScroll(e, hit.y, { ti: L.ti, step: i, note: at }); return; }
      }
      const group = `lane${++this.dragCount}`;
      let added = false;
      if (!part.tracks[L.ti][i]) {
        if (hit.col >= L.tl) return;
        // tap an empty column: a step at that height
        const u = Math.min(1, Math.max(0, (L.y + L.h - 4 - hit.y) / (L.h - 8)));
        const note = L.pitched ? Math.round(L.lo + u * (L.hi - L.lo)) : null;
        added = true;
        app.store.edit('steps', () => {
          part.tracks[L.ti][i] = { vel: L.pitched ? 0.8 : Math.max(0.05, Math.round(u * 100) / 100), prob: 1, len: 1,
            ...(L.pitched ? { notes: [note] } : {}) };
        }, group);
      }
      const s = part.tracks[L.ti][i];
      this.drag = { id: e.pointerId, ti: L.ti, step: i, y: hit.y, group, lo: L.lo, hi: L.hi,
        note: s.notes?.[0] ?? track.baseNote, vel: s.vel ?? 0.8, last: null, added };
      if (L.rows) {
        // on the NOTE page every note of a chord is its own: the one under the finger moves. Right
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
      if (L.page === 'note') {
        // holding selects the step, as on the step keys
        const d = this.drag;
        d.timer = setTimeout(() => {
          if (this.drag !== d || d.last != null || d.added) return;
          d.held = true;
          app.toggleOnly(d.step);
        }, HOLD_MS);
      }
    });
    cv.addEventListener('pointermove', (e) => {
      const d = this.drag;
      if (!d || d.id !== e.pointerId) {
        if (!d) { const hit = this.laneHit(e) ?? this.namesHit(e); cv.style.cursor = hit ? (hit.col == null ? 'grab' : stepAt(this.lane, hit.col) ? 'ns-resize' : 'copy') : ''; }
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
      const s = app.editPart()?.tracks[d.ti]?.[d.step];
      if (!s || !L) return;
      const dy = d.y - this.toCanvas(e).y;   // up is positive
      if (d.notes) {
        // a row of travel is one step of the scale, shift for octaves
        const by = Math.round(dy / d.rh);
        const n = e.shiftKey ? Math.min(127, Math.max(0, d.note + by * 12)) : scaleStep(d.note, by, d.root, d.scale);
        if (n === (d.last ?? d.note)) return;
        d.last = n;
        app.store.edit('steps', () => { s.notes = [...new Set(d.notes.map((x, k) => (k === d.voice ? n : x)))]; }, d.group);
        this.showNote(n); // past the edge the page follows
        app.seq.audition(d.ti, { ...s, len: 2 });
      } else if (L.pitched) {
        // 5 screen units a semitone, shift for octaves; the lane grows if the note leaves it
        const shift = e.shiftKey ? Math.round(dy / 24) * 12 : Math.round(dy / 5);
        const n = Math.min(127, Math.max(0, d.note + shift));
        if (n === d.last) return;
        d.last = n;
        d.lo = Math.min(d.lo, n); d.hi = Math.max(d.hi, n);
        app.store.edit('steps', () => {
          const root = s.notes?.[0] ?? app.project.tracks[d.ti].baseNote;
          s.notes = (s.notes ?? [root]).map((x) => Math.min(127, Math.max(0, x + n - root)));
        }, d.group);
        app.seq.audition(d.ti, { ...s, len: 2 });
      } else {
        const v = Math.min(1, Math.max(0.05, Math.round((d.vel + dy / (L.h - 8)) * 100) / 100));
        if (v === d.last) return;
        d.last = v;
        app.store.edit('steps', () => { s.vel = v; }, d.group);
      }
    });
    const end = (e) => {
      if (!this.drag || this.drag.id !== e.pointerId) return;
      const d = this.drag;
      this.drag = null;
      clearTimeout(d.timer);
      if (d.scroll) { if (d.tap && e.type === 'pointerup') addNote(d.tap); return; }
      if (d.last == null) {
        if (e.type === 'pointerup' && app.page === 'note' && !d.added && !d.held) this.tapNote(d);
        return;
      }
      const s = app.editPart()?.tracks[d.ti]?.[d.step];
      if (s) app.say(this.lane?.pitched ? `STEP ${d.step + 1}: ${(s.notes ?? []).map(noteName).join(' ').toUpperCase()}` : `STEP ${d.step + 1}: VEL ${Math.round(s.vel * 100)}`, false, 1400);
    };
    cv.addEventListener('pointerup', end);
    cv.addEventListener('pointercancel', end);
    cv.addEventListener('pointerleave', () => { if (!this.drag) cv.style.cursor = ''; });
    // the wheel nudges one semitone (on drums 5 velocity) at a time; on the NOTE page it scrolls the notes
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
      if (L.rows) { app.holdView(); this.scrollNotes(dir * Math.max(1, Math.round(Math.abs(turn)))); return; }
      app.store.edit('steps', () => {
        if (L.pitched) s.notes = (s.notes ?? [app.project.tracks[L.ti].baseNote]).map((x) => Math.min(127, Math.max(0, x + dir)));
        else s.vel = Math.min(1, Math.max(0.05, Math.round(((s.vel ?? 0.8) + dir * 0.05) * 100) / 100));
      }, `wheel${L.ti}:${hit.col % L.tl}`);
      if (L.pitched) app.seq.audition(L.ti, { ...s, len: 2 });
    }, { passive: false });
  }

  drawParams(specs, values, locked) {
    const c = this.ctx;
    const n = specs.length;
    const x0 = 12;
    const bw = (W - 24) / 8;
    for (let i = 0; i < 8; i++) {
      const x = x0 + i * bw;
      const spec = specs[i];
      if (!spec) { c.fillStyle = FAINT; c.fillRect(x + 6, 120 + this.spare, bw - 12, 1); continue; }
      const isLock = locked && locked[spec.key] != null;
      const v = isLock ? locked[spec.key] : values[spec.key];
      const u = paramToUnit(spec, v);
      const bh = 96 + this.spare;
      const y = 40;
      c.fillStyle = '#141414';
      c.fillRect(x + 10, y, bw - 20, bh);
      c.fillStyle = isLock ? ACCENT : FG;
      c.fillRect(x + 10, y + bh * (1 - u), bw - 20, bh * u);
      this.text(spec.label, x + bw / 2, y + bh + 18, { align: 'center', color: isLock ? ACCENT : DIM, size: 10, weight: 700 });
      this.text(formatParam(spec, v), x + bw / 2, y + bh + 33, { align: 'center', size: 11 });
    }
    if (n < 8) this.drawScope(x0 + n * bw + 8, 40, (8 - n) * bw - 16, 96 + this.spare);
  }

  /** SRC and FX of a track that plays on an external synth: there is nothing to turn here. */
  drawOutside(track) {
    const y = 90 + this.spare / 2;
    this.text(`PLAYS ON ${this.app.midi.out.port.name.toUpperCase()}, CHANNEL ${track.midi.ch}`, W / 2, y, { align: 'center', weight: 700 });
    this.text('SHAPE THE SOUND ON THE SYNTH. LEVEL AND PAN ARE ON THE MIX PAGE', W / 2, y + 20, { align: 'center', color: DIM, size: 10 });
  }

  /** The HOT page: one bar per hot knob (the filter grows from the middle), then the scope. */
  drawHot(app) {
    const c = this.ctx;
    const bw = (W - 24) / 8;
    const [y, bh] = [40, 96 + this.spare];
    app.hotSpecs.forEach((k, i) => {
      const x = 12 + i * bw;
      const u = app.hot[k.key];
      const amount = k.bipolar ? Math.abs(u - 0.5) * 2 : u;
      const on = amount > 0.001;
      c.fillStyle = '#141414';
      c.fillRect(x + 10, y, bw - 20, bh);
      c.fillStyle = on ? ACCENT : FG;
      if (k.bipolar) {
        const top = y + bh * (1 - Math.max(u, 0.5));
        c.fillRect(x + 10, top, bw - 20, Math.max(1, bh * Math.abs(u - 0.5)));
      } else c.fillRect(x + 10, y + bh * (1 - u), bw - 20, bh * u);
      this.text(k.label, x + bw / 2, y + bh + 18, { align: 'center', color: on ? ACCENT : DIM, size: 10, weight: 700 });
      this.text(k.text(u), x + bw / 2, y + bh + 33, { align: 'center', size: 11 });
    });
    this.drawScope(12 + 4 * bw + 8, y, 4 * bw - 16, bh);
  }

  drawMix(p) {
    const c = this.ctx;
    const n = p.tracks.length;
    const bw = (W - 24) / n;
    const pad = n > 8 ? bw * 0.22 : 16;
    p.tracks.forEach((t, i) => {
      const x = 12 + i * bw;
      const sel = i === this.app.track;
      const u = paramToUnit(MIX_PARAMS[0], t.mix.amp);
      const bh = 110 + this.spare;
      const y = 36;
      c.fillStyle = '#141414';
      c.fillRect(x + pad, y, bw - pad * 2, bh);
      c.fillStyle = t.mute ? DIM : sel ? FG : '#9a9a9a';
      c.fillRect(x + pad, y + bh * (1 - u), bw - pad * 2, bh * u);
      const flash = this.app.flashLevel(i);
      if (flash > 0) { c.fillStyle = `rgba(255,79,46,${flash})`; c.fillRect(x + pad, y + bh + 3, bw - pad * 2, 3); }
      const color = sel ? ACCENT : t.mute ? DIM : FG;
      if (n > 8) { this.text(String(i + 1), x + bw / 2, y + bh + 20, { align: 'center', size: 10, weight: 700, color }); return; }
      this.text(t.name, x + bw / 2, y + bh + 20, { align: 'center', size: 10, weight: 700, color });
      const pan = formatParam(MIX_PARAMS[1], t.mix.pan);
      this.text(`${pan} ${Math.round(t.mix.revSend * 100)}/${Math.round(t.mix.dlySend * 100)}`, x + bw / 2, y + bh + 34, { align: 'center', size: 9, color: DIM });
    });
    if (n > 8) { const t = p.tracks[this.app.track]; this.text(`${t.name}   PAN ${formatParam(MIX_PARAMS[1], t.mix.pan)}   REV ${Math.round(t.mix.revSend * 100)}   DLY ${Math.round(t.mix.dlySend * 100)}`, 12, 36 + 110 + this.spare + 36, { size: 10, color: DIM }); }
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
      const x = 12 + n * (W / 2 - 6);
      const w = W / 2 - 30;
      const y = 50;
      const hgt = 84 + this.spare;
      const dest = specs.find((s) => s.key === lfo.dest);
      const depth = lfo.depth ?? 0;
      const live = dest && depth !== 0;
      this.text(`LFO ${n + 1}`, x, 36, { size: 10, weight: 700, color: live ? ACCENT : DIM });
      this.text(dest ? `MOVES ${dest.label}` : 'OFF', x + 44, 36, { size: 10, weight: 700, color: dest ? FG : DIM });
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
        this.text(`NOW ${formatParam(dest, real(now))}`, x + w, 36, { size: 10, color: ACCENT, align: 'right', weight: 700 });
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
    const hist = app.seq.genHistory.of(part.id, ti);
    const on = !!track.gen?.on;
    const pct = Math.round(g.amount * 100);
    this.text(on ? 'G ON' : 'G OFF', 12, 40, { size: 10, weight: 700, color: on ? ACCENT : DIM });
    this.text(on
      ? (pct ? `EVOLVING ${pct}% A LOOP. TAP G: THE ORIGINAL RETURNS. HOLD G: KEEP THIS` : 'BUT EVOLVE IS 0%: TURN THE EVOLVE KNOB UP')
      : 'THE PATTERN STAYS AS IT IS. PRESS G ON THE TRACK TO LET IT CHANGE BY ITSELF',
    52, 40, { size: 10, color: on && !pct ? ACCENT : on ? FG : DIM });

    const x0 = 12;
    const y0 = 48;
    const gw = W - 24;
    const gh = 70 + this.spare;
    const cw = gw / tl;
    c.strokeStyle = FAINT;
    c.strokeRect(x0 + 0.5, y0 + 0.5, gw, gh);
    const notes = steps.filter((s) => s?.notes?.length).map((s) => s.notes[0]);
    const lo = Math.min(...notes);
    const hi = Math.max(...notes);
    const playing = app.seq.playing && app.seq.partId === part.id ? app.playStep % tl : -1;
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
    let line = `${count} HITS IN ${Math.min(16, tl)} STEPS`;
    if (track.pitched) {
      line += `   NOTES: ${g.seed ? `DICE ${g.seed}` : 'YOUR OWN'}, SCALE ${app.rootName()} ${SCALES[g.scale][0]}`;
    } else if (g.seed) line += `   ACCENTS: DICE ${g.seed}`;
    this.text(line, 12, y0 + gh + 16, { size: 10, weight: 700 });
    const back = hist.past.length;
    this.text(hist.at ? `${hist.at} BACK OF ${back}` : back ? `${back} EARLIER VERSION${back > 1 ? 'S' : ''} KEPT` : '', W - 12, y0 + gh + 16, { size: 10, align: 'right', color: hist.at ? ACCENT : DIM, weight: 700 });
    const hints = [
      'HITS, ROT: SPREAD THAT MANY HITS EVENLY OVER THE BAR, THEN TURN THE BAR (EUCLIDEAN)',
      track.pitched ? 'DICE: A NEW PHRASE FOR EVERY NUMBER, FROM RANGE, SCALE AND ROOT. OFF = YOUR NOTES'
        : 'DICE: NEW ACCENTS AND GHOST HITS FOR EVERY NUMBER. OFF = AS YOU SET THEM',
      'EVOLVE: HOW MUCH A G TRACK CHANGES PER LOOP.  BACK: HEAR AN EARLIER VERSION',
    ];
    hints.forEach((t, k) => this.text(t, 12, y0 + gh + 32 + k * 14, { size: 10, color: DIM }));
  }

  drawMaster(p) {
    this.drawSpectrum(12, 34, W - 24, 70 + this.spare);
    const c = this.ctx;
    const bw = (W - 24) / 8;
    MASTER_PARAMS.forEach((spec, i) => {
      const x = 12 + i * bw;
      const u = paramToUnit(spec, p.master[spec.key]);
      c.fillStyle = '#141414';
      c.fillRect(x + 8, 118 + this.spare, bw - 16, 6);
      c.fillStyle = FG;
      c.fillRect(x + 8, 118 + this.spare, (bw - 16) * u, 6);
      this.text(spec.label, x + bw / 2, 142 + this.spare, { align: 'center', size: 10, color: DIM, weight: 700 });
      this.text(formatParam(spec, p.master[spec.key]), x + bw / 2, 157 + this.spare, { align: 'center', size: 11 });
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
