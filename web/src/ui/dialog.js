// In-page dialogs (window.prompt and confirm don't exist everywhere the app
// runs, and are awkward on a touch screen).

import { h } from './dom.js';

const shown = new Set(); // cancels, of the dialogs on the screen

/** Cancels whatever is asked, because what it was asked about is gone. */
export function closeDialogs() { for (const cancel of [...shown]) cancel(); }

/** Is something being asked? */
export const asking = () => shown.size > 0;

export function open(content, onCancel = () => {}) {
  const back = h('div.dialog-back');
  const box = h('div.dialog', content);
  back.append(box);
  document.body.append(back);
  const close = () => { shown.delete(cancel); back.remove(); };
  const cancel = () => { close(); onCancel(); };
  shown.add(cancel);
  back.addEventListener('pointerdown', (e) => { if (e.target === back) cancel(); });
  back.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Escape') cancel(); });
  return { back, box, close };
}

/** Asks for a line of text. Resolves to the string, or null when cancelled. */
export function askText(title, value = '', { type = 'text', placeholder = '' } = {}) {
  return new Promise((resolve) => {
    const input = h('input.dialog-input', { type, value, placeholder, spellcheck: false, autocomplete: 'off' });
    let d;
    const done = (v) => { d.close(); resolve(v); };
    d = open([
      h('div.dialog-title', title),
      input,
      h('div.dialog-actions',
        h('button.small', { on: { click: () => done(null) } }, 'CANCEL'),
        h('button.small.primary', { on: { click: () => done(input.value) } }, 'OK')),
    ], () => resolve(null));
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter') done(input.value); });
    input.focus();
    input.select();
  });
}

/** Shows a list to pick from. items: [{ label, detail, value }]. Resolves to the value or null. */
export function pick(title, items) {
  return new Promise((resolve) => {
    let d;
    const done = (v) => { d.close(); resolve(v); };
    d = open([
      h('div.dialog-title', title),
      h('div.dialog-list', ...items.map((it) => h('button.dialog-item', { on: { click: () => done(it.value) } },
        h('span.dialog-item-label', it.label), h('span.dialog-item-detail', it.detail ?? '')))),
      h('div.dialog-actions', h('button.small', { on: { click: () => done(null) } }, 'CANCEL')),
    ], () => resolve(null));
  });
}

/**
 * A list in groups that fold open and shut. groups: [{ label, detail, count, items: [{ label, detail, value }] }];
 * `count` replaces the number of items shown on the right.
 * `open` is a Set of group labels shown open; it is changed in place, so the caller can keep it
 * and the dialog comes back the way it was left. An entry without items is picked itself:
 * { label, detail, value }. Resolves to the picked value or null.
 */
export function pickGrouped(title, groups, openSet = new Set()) {
  return new Promise((resolve) => {
    let d;
    const done = (v) => { d.close(); resolve(v); };
    const list = h('div.dialog-list');
    for (const g of groups) {
      if (!g.items) {
        list.append(h('button.dialog-group.single', { on: { click: () => done(g.value) } }, h('span.dialog-group-label', g.label), h('span.dialog-item-detail', g.detail ?? '')));
        continue;
      }
      const items = h('div.dialog-group-items', ...g.items.map((it) => h('button.dialog-item', { class: it.class, on: { click: () => done(it.value) } },
        h('span.dialog-item-label', it.label), h('span.dialog-item-detail', it.detail ?? ''))));
      const head = h('button.dialog-group', h('span.dialog-group-label', g.label), h('span.dialog-item-detail', g.detail ?? ''), h('span.dialog-group-count', String(g.count ?? g.items.length)));
      const show = () => { const on = openSet.has(g.label); items.hidden = !on; head.classList.toggle('open', on); };
      head.addEventListener('click', () => {
        openSet.has(g.label) ? openSet.delete(g.label) : openSet.add(g.label);
        show();
        if (openSet.has(g.label)) head.scrollIntoView({ block: 'nearest' });
      });
      show();
      list.append(head, items);
    }
    d = open([
      h('div.dialog-title', title),
      list,
      h('div.dialog-actions', h('button.small', { on: { click: () => done(null) } }, 'CANCEL')),
    ], () => resolve(null));
  });
}
