// Live-code view: the current part as text. Ctrl/Cmd+Enter applies it (or
// every keystroke with LIVE on). The AI bar asks Claude to rewrite the part.

import { storage } from '../storage.js';
import { h } from './dom.js';
import { printPart } from '../model/notation.js';
import { applyNotation } from '../model/project.js';
import { NO_KEY, assistPart, getKey, setKey } from '../ai/assist.js';
import { askText } from './dialog.js';
import { MACHINES } from '../model/machines.js';
import { VEL } from '../model/notation.js';
import { trackLen } from '../model/project.js';
import {
  addToChord, clearStep, lastNote, letterNote, nudgeVel, setOctave, tieStep, toggleChance, toggleVel, transposeStep, writeStep,
} from '../model/step-edit.js';

function escapeHtml(s) { return s.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c])); }

const DRUM_WORD = /^[xXo.\-~_?]+$/;
const DRUM_CLASS = { x: 'c-hit', X: 'c-acc', o: 'c-ghost', _: 'c-tie' };

/**
 * One track line's steps as HTML. Every step gets a span with its index on the
 * line (data-s), so the playhead can light it up; the split mirrors the
 * tokenizer in notation.js (a drum word is one step per character, anything
 * else is one step per word, a ? belongs to the step before it).
 */
function stepsHtml(body) {
  const com = body.indexOf('//');
  const code = com < 0 ? body : body.slice(0, com);
  let n = 0;
  const html = code.replace(/\S+/g, (word) => {
    if (DRUM_WORD.test(word)) {
      return [...word].map((ch) => (ch === '?' ? '<span class="c-mod">?</span>' : `<span class="st ${DRUM_CLASS[ch] ?? 'c-rest'}" data-s="${n++}">${ch}</span>`)).join('');
    }
    const m = /^([a-g#0-9+\-]+?)([!?']*)$/i.exec(word);
    const inner = m ? `<span class="c-note">${escapeHtml(m[1])}</span>${m[2] ? `<span class="c-mod">${m[2]}</span>` : ''}` : escapeHtml(word);
    return `<span class="st" data-s="${n++}">${inner}</span>`;
  });
  return html + (com < 0 ? '' : `<span class="c-com">${escapeHtml(body.slice(com))}</span>`);
}

export function highlight(text) {
  return text.split('\n').map((line) => {
    if (/^\s*(\/\/|#)/.test(line)) return `<span class="c-com">${escapeHtml(line)}</span>`;
    const m = /^(\s*@len\s+)(\d+)(.*)$/.exec(line);
    if (m) return `<span class="c-key">${escapeHtml(m[1])}</span><span class="c-num">${m[2]}</span>${escapeHtml(m[3])}`;
    const t = /^(\s*[\w.]+\s*[:|])(.*)$/.exec(line);
    if (!t) return escapeHtml(line);
    return `<span class="c-track">${escapeHtml(t[1])}</span><span class="row">${stepsHtml(t[2])}</span>`;
  }).join('\n') + '\n';
}

export class CodeView {
  constructor(app) {
    this.app = app;
    this.dirty = false;
    this.live = storage.get('grv8.live') === '1';
    this.text = h('textarea.code-text', { spellcheck: false, autocomplete: 'off', wrap: 'off' });
    this.hl = h('pre.code-hl', { 'aria-hidden': 'true' });
    this.status = h('div.code-status', '');
    this.stepEl = h('span.code-step', '');
    this.partEl = h('span.code-part', '');
    this.stepMode = false;
    this.cur = { ti: 0, s: 0 };
    this.stepBtn = h('button.small.toggle', { title: 'Step edit (Ctrl+E): type into the steps like a tracker. Arrows move, x X o write hits, letters write notes, . clears', on: { click: () => this.toggleStepMode() } }, 'STEP');
    this.liveBtn = h('button.small.toggle', { title: 'Apply on every keystroke', on: { click: () => this.toggleLive() } }, 'LIVE');
    this.prompt = h('input.ai-input', { placeholder: 'Ask Claude: "make the hats busier", "write a 32-step acid drop"…', on: { keydown: (e) => { if (e.key === 'Enter') this.askAi(); e.stopPropagation(); } } });
    this.aiBtn = h('button.small.ai', { on: { click: () => this.askAi() } }, 'ASK');
    this.keyBtn = h('button.small', { title: 'Set your Anthropic API key (kept in this browser only)', on: { click: () => this.setApiKey() } }, 'KEY');
    this.el = h('div.code',
      h('div.code-head', this.partEl, this.stepEl, h('span.grow'),
        this.hintEl = h('span.hint', 'CTRL+ENTER APPLIES'), this.stepBtn, this.liveBtn,
        h('button.small', { on: { click: () => this.apply() } }, 'APPLY'),
        h('button.small', { on: { click: () => this.syncFromPart(true) }, title: 'Discard edits and reload from the grid' }, 'REVERT')),
      h('div.code-editor', this.hl, this.text),
      this.status,
      h('div.ai-bar', h('span.ai-label', 'AI'), this.prompt, this.aiBtn, this.keyBtn));
    this.text.addEventListener('input', () => {
      this.dirty = true;
      this.renderHl();
      if (this.live) this.apply(true);
    });
    this.text.addEventListener('scroll', () => { this.hl.scrollTop = this.text.scrollTop; this.hl.scrollLeft = this.text.scrollLeft; });
    this.text.addEventListener('keydown', (e) => {
      e.stopPropagation();
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'e') { e.preventDefault(); this.toggleStepMode(); return; }
      if (this.stepMode) { this.stepKey(e); return; }
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); this.apply(); }
      if (e.key === 'Escape') this.text.blur();
      if (e.key === 'Tab') {
        e.preventDefault();
        document.execCommand('insertText', false, '  ');
      }
    });
    // in step edit a click puts the cursor on the step under the pointer
    this.text.addEventListener('click', () => { if (this.stepMode) this.cursorFromCaret(); });
    this.renderLive();
  }

  open() { this.syncFromPart(!this.dirty); setTimeout(() => this.text.focus(), 0); }

  renderHl() {
    this.hl.innerHTML = highlight(this.text.value);
    // the step spans of each track line, for the playhead
    this.rows = [...this.hl.querySelectorAll('.row')].map((row) => [...row.querySelectorAll('.st')]).filter((r) => r.length);
    this.lit = [];
    this.markStep(this.app.playStep ?? -1);
    this.renderCursor();
  }
  renderLive() { this.liveBtn.classList.toggle('on', this.live); }
  toggleLive() { this.live = !this.live; storage.set('grv8.live', this.live ? '1' : '0'); this.renderLive(); }

  setStatus(msg, kind = '') { this.status.textContent = msg; this.status.className = `code-status ${kind}`; }

  /** Reloads the text from the part, unless the user has unapplied edits. */
  syncFromPart(force = false) {
    const part = this.app.editPart();
    if (!part) return;
    this.partEl.textContent = part.name;
    this.partEl.style.setProperty('--part', part.color);
    if (this.dirty && !force) return;
    const text = printPart(part, this.app.project.tracks);
    if (text !== this.text.value) {
      const { selectionStart, selectionEnd } = this.text;
      this.text.value = text;
      if (document.activeElement === this.text) this.text.setSelectionRange(selectionStart, selectionEnd);
      this.renderHl();
    }
    this.dirty = false;
    if (force) this.setStatus('');
  }

  apply(quiet = false) {
    const part = this.app.editPart();
    try {
      // Tracks missing from the text are cleared, so the text is the whole part.
      const text = this.text.value;
      const { store } = this.app;
      store.checkpoint(quiet ? 'code' : null);
      const before = JSON.stringify(part);
      const tracks = this.app.project.tracks;
      const fresh = { ...part, lens: undefined, tracks: part.tracks.map(() => new Array(part.length).fill(null)) };
      applyNotation(fresh, tracks, text);
      // keep locks and retrigs from the old steps (the notation has no sign for them)
      fresh.tracks.forEach((steps, ti) => steps.forEach((s, i) => { const old = part.tracks[ti][i % Math.max(1, Math.min(part.lens?.[ti] ?? part.length, part.length))]; if (s && old?.locks) s.locks = { ...old.locks }; if (s && old?.retrig) s.retrig = old.retrig; }));
      // a track that looped inside the part keeps its length when the new text still loops that way
      const same = (a, b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
      const lens = fresh.tracks.map((steps, ti) => {
        const tl = Math.min(part.lens?.[ti] ?? fresh.length, fresh.length);
        return steps.every((st, i) => same(st, steps[i % tl])) ? tl : fresh.length;
      });
      part.length = fresh.length;
      part.tracks = fresh.tracks;
      if (lens.some((l) => l < fresh.length)) part.lens = lens; else delete part.lens;
      if (JSON.stringify(part) !== before) store.changed('code');
      this.dirty = false;
      this.setStatus(quiet ? '' : `applied to ${part.name}`, 'ok');
      this.app.renderSteps();
      this.app.renderParts();
      return true;
    } catch (e) {
      this.setStatus(e.message, 'error');
      this.dirty = true;
      return false;
    }
  }

  // ---------------------------------------------------------------- step edit

  toggleStepMode() {
    if (!this.stepMode && this.dirty && !this.apply()) return; // typed text that doesn't read stays text
    this.stepMode = !this.stepMode;
    this.text.readOnly = this.stepMode;
    this.el.classList.toggle('stepping', this.stepMode);
    this.stepBtn.classList.toggle('on', this.stepMode);
    this.hintEl.textContent = this.stepMode ? 'ARROWS MOVE · X O HITS · A-G NOTES · 0-8 OCTAVE · . CLEARS · _ HOLDS' : 'CTRL+ENTER APPLIES';
    if (this.stepMode) {
      this.cur.ti = Math.min(this.app.track, this.app.project.tracks.length - 1);
      this.syncFromPart(true);
      this.text.focus();
    }
    this.renderCursor();
    this.stepStatus();
  }

  renderCursor() {
    for (const el of this.hl.querySelectorAll('.cur')) el.classList.remove('cur');
    if (!this.stepMode || !this.rows) return;
    const row = this.rows[this.cur.ti];
    const el = row?.[this.cur.s % row.length];
    el?.classList.add('cur');
    // keep the cursor in view
    if (el) {
      const r = el.getBoundingClientRect();
      const box = this.text.getBoundingClientRect();
      if (r.right > box.right - 20) this.text.scrollLeft += r.right - box.right + 60;
      if (r.left < box.left + 60) this.text.scrollLeft -= box.left + 60 - r.left;
    }
  }

  stepStatus(msg = '') {
    if (!this.stepMode) { this.setStatus(''); return; }
    const t = this.app.project.tracks[this.cur.ti];
    const len = this.app.editPart()?.length ?? 16;
    this.setStatus(`STEP EDIT · ${t?.name ?? ''} · STEP ${this.cur.s + 1}/${len}${msg ? ` · ${msg}` : ''}`, 'ok');
  }

  /** Moves the step cursor; up and down change track (and the selected track with it). */
  moveCursor(ds, dt = 0, keepTarget = false) {
    if (!keepTarget) this.lastWrite = null;
    const part = this.app.editPart();
    const nT = this.app.project.tracks.length;
    this.cur.s = (((this.cur.s + ds) % part.length) + part.length) % part.length;
    if (dt) {
      this.cur.ti = (this.cur.ti + dt + nT) % nT;
      this.app.selectTrack(this.cur.ti);
    }
    this.renderCursor();
    this.stepStatus();
  }

  /** The caret's place in the text as a step cursor: which track line, which step on it. */
  cursorFromCaret() {
    const pos = this.text.selectionStart;
    const before = this.text.value.slice(0, pos);
    const lineNo = before.split('\n').length - 1;
    const lines = this.text.value.split('\n');
    const col = pos - (before.lastIndexOf('\n') + 1);
    // track lines are printed in track order after the @len line
    const trackLines = lines.map((l, i) => [l, i]).filter(([l]) => /^\s*[\w.]+\s*[:|]/.test(l));
    const ti = trackLines.findIndex(([, i]) => i === lineNo);
    if (ti < 0) return;
    const line = lines[lineNo];
    const body = line.indexOf(':') + 1;
    let n = 0;
    let found = 0;
    const re = /\S+/g;
    let m;
    while ((m = re.exec(line.slice(body)))) {
      const start = body + m.index;
      const word = m[0];
      if (/^[xXo.\-~_?]+$/.test(word)) {
        for (let k = 0; k < word.length; k++) {
          if (word[k] === '?') continue;
          if (start + k <= col) found = n;
          n++;
        }
      } else {
        if (start <= col) found = n;
        n++;
      }
    }
    this.cur.ti = ti;
    this.cur.s = found;
    this.lastWrite = null;
    if (this.app.track !== ti) this.app.selectTrack(ti);
    this.renderCursor();
    this.stepStatus();
  }

  /** One edit at the cursor: undoable on its own, the grid and text follow, the step sounds. */
  stepEdit(fn, advance = 1, hear = true, target = null) {
    const part = this.app.editPart();
    const { ti, s } = target ?? this.cur;
    let wrote = null;
    let ok = true;
    this.app.store.edit('steps', () => { const r = fn(part, ti, s); if (r === false) ok = false; else if (r && typeof r === 'object') wrote = r; });
    this.syncFromPart(true);
    if (advance && ok) this.lastWrite = { ti, s };
    if (ok && hear && wrote && !this.app.seq.playing && this.app.powered) this.app.seq.audition(ti, wrote);
    if (advance) this.moveCursor(advance, 0, true); else { this.renderCursor(); this.stepStatus(); }
    this.app.holdView?.();
  }

  stepKey(e) {
    const { key } = e;
    const part = this.app.editPart();
    if (!part) return;
    const { ti } = this.cur;
    const track = this.app.project.tracks[ti];
    const pitched = !!MACHINES[track.machine]?.pitched;
    const nav = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[key];
    if (nav) { e.preventDefault(); this.moveCursor(nav[0] * (e.shiftKey ? 4 : 1), nav[1]); return; }
    if (key === 'Home') { e.preventDefault(); this.moveCursor(-this.cur.s); return; }
    if (key === 'End') { e.preventDefault(); this.moveCursor(part.length - 1 - this.cur.s); return; }
    if (key === 'Escape') { this.text.blur(); return; }
    if (key === 'Tab') { e.preventDefault(); this.app.setView('grid'); return; }
    if ((e.ctrlKey || e.metaKey) && key.toLowerCase() === 'z') {
      e.preventDefault();
      e.shiftKey ? this.app.store.redo() : this.app.store.undo();
      this.syncFromPart(true);
      return;
    }
    if (e.ctrlKey || e.metaKey || e.altKey) return; // copy and the rest keep working
    if (key === ' ') { e.preventDefault(); this.app.togglePlay(); return; }
    if (key === 'Enter') { e.preventDefault(); if (this.app.powered) this.app.seq.audition(ti); return; }
    e.preventDefault();
    const near = lastNote(part, ti, this.cur.s, track.baseNote ?? 48);
    if (key === '.' || key === 'Delete') return this.stepEdit((p, t, s) => clearStep(p, t, s), 1, false);
    if (key === 'Backspace') { this.moveCursor(-1); return this.stepEdit((p, t, s) => clearStep(p, t, s), 0, false); }
    if (key === '_') return this.stepEdit((p, t, s) => tieStep(p, t, s), 1, false);
    if (key === 'x' || key === 'X' || key === 'o') {
      const vel = key === 'X' ? VEL.accent : key === 'o' ? VEL.ghost : VEL.hit;
      return this.stepEdit((p, t, s) => writeStep(p, t, s, { vel, notes: pitched ? [near] : null }));
    }
    if (pitched && /^[a-g]$/i.test(key)) {
      const n = letterNote(key, e.shiftKey, near);
      return this.stepEdit((p, t, s) => writeStep(p, t, s, { notes: [n] }));
    }
    // the edited step, for hearing it
    const step = () => (p, t, s) => p.tracks[t][s % trackLen(p, t)];
    // keys that change a step change the one just written (the cursor has moved on), else the cursor's
    const mod = (fn, hear = true) => this.stepEdit(fn, 0, hear, this.lastWrite);
    if (/^[0-8]$/.test(key)) return mod((p, t, s) => setOctave(p, t, s, Number(key)) && step()(p, t, s));
    if (key === '+' || key === '=' || key === '-') {
      const dir = key === '-' ? -1 : 1;
      return mod((p, t, s) => (pitched ? transposeStep(p, t, s, dir) : nudgeVel(p, t, s, dir)) && step()(p, t, s));
    }
    if (key === '[' || key === ']') return mod((p, t, s) => transposeStep(p, t, s, key === ']' ? 12 : -12) && step()(p, t, s));
    if (key === '!') return mod((p, t, s) => toggleVel(p, t, s, VEL.accent) && step()(p, t, s));
    if (key === "'") return mod((p, t, s) => toggleVel(p, t, s, VEL.ghost) && step()(p, t, s));
    if (key === '?') return mod((p, t, s) => toggleChance(p, t, s), false);
  }

  /**
   * A key on a MIDI keyboard while step editing: writes its note (a hit on a drum track) at the
   * cursor and moves on. Keys pressed together make a chord on one step.
   */
  midiNote(note, velocity) {
    if (!this.stepMode) return false;
    const now = performance.now();
    const track = this.app.project.tracks[this.cur.ti];
    const pitched = !!MACHINES[track.machine]?.pitched;
    const vel = velocity >= 110 ? VEL.accent : velocity < 45 ? VEL.ghost : VEL.hit;
    const chord = pitched && this.midiLast && now - this.midiLast.at < 90 && this.midiLast.ti === this.cur.ti;
    this.midiLast = { at: now, ti: this.cur.ti };
    if (chord) {
      const s = this.chordStep;
      const part = this.app.editPart();
      this.app.store.edit('steps', () => addToChord(part, this.cur.ti, s, note));
      this.syncFromPart(true);
      this.renderCursor();
      return true;
    }
    this.chordStep = this.cur.s;
    this.stepEdit((p, t, s) => writeStep(p, t, s, { vel, notes: pitched ? [note] : null }), 1, false);
    return true;
  }

  /**
   * Lights the step that is playing on every track line. A line shorter than
   * the part repeats, as it does when it plays; on a held step (_) the note it
   * continues stays lit too. Works on the text as typed, applied or not.
   */
  markStep(step) {
    const part = this.app.editPart();
    const on = step >= 0 && !!this.app.seq?.playing;
    this.stepEl.textContent = on ? `${String(step + 1).padStart(2, '0')}/${part?.length ?? 16}` : '';
    for (const el of this.lit ?? []) el.classList.remove('now', 'held');
    this.lit = [];
    if (!on || this.app.view !== 'code') return;
    for (const row of this.rows ?? []) {
      let i = step % row.length;
      row[i].classList.add('now');
      this.lit.push(row[i]);
      while (row[i].classList.contains('c-tie') && i > 0) i--;
      if (!row[i].classList.contains('now') && !row[i].classList.contains('c-tie')) { row[i].classList.add('held'); this.lit.push(row[i]); }
    }
  }

  async setApiKey() {
    const k = await askText('ANTHROPIC API KEY FROM CONSOLE.ANTHROPIC.COM (NOT A CLAUDE.AI LOGIN). KEPT IN THIS BROWSER ONLY; EMPTY REMOVES IT', '', { type: 'password', placeholder: getKey() ? 'a key is saved' : 'sk-ant-…' });
    if (k == null || (k === '' && !getKey())) { if (!getKey()) this.setStatus(NO_KEY, 'error'); return; }
    setKey(k);
    if (k && !k.trim().startsWith('sk-ant-')) this.setStatus('Saved, but this does not look like an Anthropic API key: those start with sk-ant-', 'error');
    else this.setStatus(k ? 'API key saved in this browser. Now type what you want and press ASK.' : 'API key removed', 'ok');
  }

  async askAi() {
    const request = this.prompt.value.trim();
    if (!request) { this.prompt.focus(); return; }
    if (!getKey()) { await this.setApiKey(); if (!getKey()) return; }
    const part = this.app.editPart();
    this.aiBtn.disabled = true;
    this.el.classList.add('thinking');
    this.setStatus('Claude is writing…', 'busy');
    try {
      const { notation, note } = await assistPart({ project: this.app.project, part, notation: this.text.value, request });
      this.text.value = notation.trim() + '\n';
      this.renderHl();
      if (this.apply()) {
        this.setStatus(`${note}  (ctrl+z undoes it)`, 'ok');
        this.prompt.value = '';
      }
    } catch (e) {
      this.setStatus(e.message, 'error');
    } finally {
      this.aiBtn.disabled = false;
      this.el.classList.remove('thinking');
    }
  }
}
