// Endless-encoder style knob: drag up/down (shift for fine), wheel, arrow
// keys, double-click to reset. Works in the 0..1 unit range; the caller maps
// it to real values.

import { h } from './dom.js';

const ARC = 270;
const R = 17;
const C = 22;

function arcPath(from, to) {
  const a0 = ((from - 135 - 90) * Math.PI) / 180;
  const a1 = ((to - 135 - 90) * Math.PI) / 180;
  const p = (a) => [C + R * Math.cos(a), C + R * Math.sin(a)];
  const [x0, y0] = p(a0);
  const [x1, y1] = p(a1);
  const large = to - from > 180 ? 1 : 0;
  return `M${x0.toFixed(2)} ${y0.toFixed(2)} A${R} ${R} 0 ${large} 1 ${x1.toFixed(2)} ${y1.toFixed(2)}`;
}

export class Knob {
  constructor({ letter, onInput, onReset }) {
    this.onInput = onInput;
    this.onReset = onReset;
    this.unit = 0;
    this.bipolar = false;
    this.stepUnit = 0;
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 44 44');
    svg.innerHTML = `
      <circle cx="22" cy="22" r="13" class="knob-cap"/>
      <path class="knob-track" d="${arcPath(0, ARC)}"/>
      <path class="knob-arc" d=""/>
      <line class="knob-tick" x1="22" y1="22" x2="22" y2="11"/>`;
    this.arc = svg.querySelector('.knob-arc');
    this.tick = svg.querySelector('.knob-tick');
    this.label = h('div.knob-label', '');
    this.value = h('div.knob-value', '');
    this.letter = h('div.knob-letter', letter);
    this.el = h('div.knob', { tabindex: 0 }, this.label, svg, this.value, this.letter);
    this.bind();
  }

  set({ label, unit, text, bipolar = false, disabled = false, locked = false, stepMode = false, stepUnit = 0 }) {
    this.stepUnit = stepUnit;
    this.label.textContent = label ?? '';
    this.value.textContent = text ?? '';
    this.bipolar = bipolar;
    this.el.classList.toggle('disabled', disabled);
    this.el.classList.toggle('locked', locked);
    this.el.classList.toggle('step-mode', stepMode);
    this.draw(unit ?? 0);
  }

  draw(unit) {
    this.unit = unit;
    const deg = unit * ARC;
    if (this.bipolar) {
      const mid = ARC / 2;
      this.arc.setAttribute('d', Math.abs(deg - mid) < 1 ? '' : arcPath(Math.min(mid, deg), Math.max(mid, deg)));
    } else {
      this.arc.setAttribute('d', deg < 1 ? '' : arcPath(0, deg));
    }
    this.tick.setAttribute('transform', `rotate(${deg - 135} 22 22)`);
  }

  bind() {
    const el = this.el;
    let startY = 0;
    let startU = 0;
    el.addEventListener('pointerdown', (e) => {
      if (el.classList.contains('disabled')) return;
      el.setPointerCapture(e.pointerId);
      startY = e.clientY;
      startU = this.unit;
      el.classList.add('active');
      e.preventDefault();
      el.focus();
    });
    el.addEventListener('pointermove', (e) => {
      if (!el.hasPointerCapture(e.pointerId)) return;
      const range = e.shiftKey ? 900 : 180;
      const u = Math.min(1, Math.max(0, startU + (startY - e.clientY) / range));
      if (u !== this.unit) this.onInput(u);
    });
    // double click / double tap (without turning) resets
    let lastTap = 0;
    const end = (e) => {
      if (el.hasPointerCapture(e.pointerId)) el.releasePointerCapture(e.pointerId);
      el.classList.remove('active');
      if (e.type !== 'pointerup' || el.classList.contains('disabled')) return;
      const moved = Math.abs(e.clientY - startY) > 3;
      const now = performance.now();
      if (!moved && now - lastTap < 350) { lastTap = 0; this.onReset?.(); } else lastTap = moved ? 0 : now;
    };
    el.addEventListener('pointerup', end);
    el.addEventListener('pointercancel', end);
    el.addEventListener('wheel', (e) => {
      if (el.classList.contains('disabled')) return;
      e.preventDefault();
      const step = Math.max(this.stepUnit, e.shiftKey ? 0.002 : 0.012) * Math.sign(e.deltaY);
      this.onInput(Math.min(1, Math.max(0, this.unit - step)));
    }, { passive: false });
    el.addEventListener('keydown', (e) => {
      const d = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1 }[e.key];
      if (!d || el.classList.contains('disabled')) return;
      e.preventDefault();
      e.stopPropagation();
      this.onInput(Math.min(1, Math.max(0, this.unit + d * Math.max(this.stepUnit, e.shiftKey ? 0.002 : 0.01))));
    });
  }
}
