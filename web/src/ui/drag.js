// Dragging rows of the vertical lists, as on a touchscreen: a song along its set, a part along
// its song. Dropped off the list, a row is taken out. Works while playing.

import { h } from './dom.js';

export const MENU_MS = 550;  // a press that stays put this long opens the row's menu
const HOLD_MS = 220;  // on a touch screen, a list that scrolls is dragged from after this long
const SLOP = 6;       // pixels a press may wander and still be a tap
const REACH = 14;     // how far beside a list still counts as on it

const scrolls = (el) => el.scrollHeight > el.clientHeight + 1;
const inside = (box, x, y) => x >= box.left - REACH && x <= box.right + REACH && y >= box.top - REACH && y <= box.bottom + REACH;

/** The click that follows a drag or a hold must not also press the row, or what lies over it by then. */
export const eatClick = () => {
  const eat = (e) => { e.stopPropagation(); e.preventDefault(); };
  window.addEventListener('click', eat, { capture: true, once: true });
  setTimeout(() => window.removeEventListener('click', eat, { capture: true }), 60);
};

/** Calls `fn` when `el` is held still, or right-clicked, where `may(event)` allows it. */
export function onHold(el, fn, may = () => true) {
  let timer = null;
  let at = null;
  const off = () => { clearTimeout(timer); timer = null; };
  el.addEventListener('pointerdown', (e) => {
    off();
    if (e.button || !may(e)) return;
    at = [e.clientX, e.clientY];
    timer = setTimeout(() => { window.addEventListener('pointerup', eatClick, { capture: true, once: true }); fn(); }, MENU_MS);
  });
  el.addEventListener('pointermove', (e) => { if (timer && Math.hypot(e.clientX - at[0], e.clientY - at[1]) > SLOP) off(); });
  for (const type of ['pointerup', 'pointercancel', 'pointerleave']) el.addEventListener(type, off);
  el.addEventListener('contextmenu', (e) => { e.preventDefault(); if (e.pointerType !== 'touch' && may(e)) { off(); fn(); } });
}

/** The gap a height falls in: 0 before the first row, n after the last. */
export function gapAt(boxes, y) {
  const i = boxes.findIndex((b) => y < b.top + b.height / 2);
  return i < 0 ? boxes.length : i;
}

/**
 * Makes the rows of `list` draggable along it.
 *   rows                  selector of the rows that have an order; the others only come in
 *   what(index) -> { name, color, ref, only } of a row, or null when it stays put. `only`: it is not
 *                         in the order yet, so a drop below the ordered rows does nothing
 *   land(ref, gap, name)  it was dropped in a gap
 *   out(ref, name)        it was dropped off the list; leave out when that does nothing
 *   hold(ref)             it was pressed for a while without moving, or right-clicked; may be left out
 * A row's `.grip` drags at once; elsewhere on it, a finger rests a moment first when the list scrolls.
 */
export function bindDrag(app, { list, rows: ordered = '.row', what, land, out, hold }) {
  let press = null;

  const rows = () => [...list.children].filter((el) => el.matches(ordered));

  /** Moves the ghost and marks where a drop would land. */
  const show = () => {
    const { x, y, ghost, item } = press;
    const all = rows();
    const over = inside(list.getBoundingClientRect(), x, y);
    const below = item.only && (!all.length || y > all.at(-1).getBoundingClientRect().bottom + 8);
    press.gap = over && !below ? gapAt(all.map((r) => r.getBoundingClientRect()), y) : null;
    list.classList.toggle('drop', over);
    all.forEach((r, i) => {
      r.classList.toggle('drop-before', press.gap === i);
      r.classList.toggle('drop-after', press.gap === all.length && i === all.length - 1);
    });
    const leaves = !over && !!out;
    press.leaves = leaves;
    ghost.textContent = leaves ? `DELETE ${item.name}` : item.name;
    ghost.classList.toggle('out', leaves);
    // above the finger, and never past the right edge
    const left = Math.max(4, Math.min(x - ghost.offsetWidth / 2, window.innerWidth - ghost.offsetWidth - 4));
    ghost.style.transform = `translate(${left}px, ${Math.max(4, y - 50)}px)`;
  };

  const lift = () => {
    clearTimeout(press.timer);
    if (!press.el.isConnected) { drop(false); return; } // the list was drawn afresh under the finger
    press.live = true;
    app.dragging = true;
    press.el.classList.add('lifted');
    press.ghost = h('div.drag-ghost', { style: { '--part': press.item.color } }, press.item.name);
    document.body.append(press.ghost);
    // near its top or bottom edge a long list scrolls along
    press.timer = setInterval(() => {
      const b = list.getBoundingClientRect();
      if (!inside(b, press.x, press.y) || !scrolls(list)) return;
      const by = press.y < b.top + 28 ? -7 : press.y > b.bottom - 28 ? 7 : 0;
      if (by) { list.scrollTop += by; show(); }
    }, 16);
    show();
  };

  /** The press stayed where it was: the row's menu, while the finger is still down. */
  const menu = () => {
    const { ref } = press.item;
    drop(false);
    window.addEventListener('pointerup', eatClick, { capture: true, once: true });
    hold(ref);
  };

  /** Ends the press; with `keep`, does what the drag asked for. */
  const drop = (keep) => {
    const p = press;
    if (!p) return;
    press = null;
    clearTimeout(p.timer);
    clearInterval(p.timer);
    clearTimeout(p.menu);
    window.removeEventListener('pointermove', move);
    window.removeEventListener('pointerup', up);
    window.removeEventListener('pointercancel', cancel);
    window.removeEventListener('keydown', key, true);
    if (!p.live) return;
    p.ghost.remove();
    list.classList.remove('drop');
    app.dragging = false;
    eatClick();
    if (keep && p.gap != null) land(p.item.ref, p.gap, p.item.name);
    else if (keep && p.leaves) out(p.item.ref, p.item.name);
    app.modes.renderLists();
  };

  const move = (e) => {
    if (e.pointerId !== press?.pointer) return;
    const far = Math.hypot(e.clientX - press.x0, e.clientY - press.y0) > SLOP;
    press.x = e.clientX;
    press.y = e.clientY;
    if (far) clearTimeout(press.menu);
    if (press.live) show();
    else if (far) press.waits ? drop(false) : lift();
  };
  const up = (e) => { if (e.pointerId === press?.pointer) drop(true); };
  const cancel = (e) => { if (e.pointerId === press?.pointer) drop(false); };
  const key = (e) => { if (e.key === 'Escape' && press?.live) { e.stopPropagation(); drop(false); } };

  list.addEventListener('pointerdown', (e) => {
    if (press || app.dragging || app.phone || e.button) return;
    const el = e.target.closest('.row');
    if (!el || e.target.closest('.row-x')) return;
    const item = what([...list.children].filter((r) => r.classList.contains('row')).indexOf(el));
    if (!item) return;
    press = {
      el, item, pointer: e.pointerId, live: false, gap: null,
      x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY,
      // a finger on a list that scrolls has to rest a moment first, or it could not scroll
      waits: e.pointerType !== 'mouse' && scrolls(list) && !e.target.closest('.grip'),
    };
    if (press.waits) press.timer = setTimeout(lift, HOLD_MS);
    if (hold && !e.target.closest('.row-rep')) press.menu = setTimeout(menu, MENU_MS);
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', cancel);
    window.addEventListener('keydown', key, true);
  });
  // keeps the browser from scrolling with the finger that drags, which would end the drag
  list.addEventListener('touchmove', (e) => { if (press && (press.live || !press.waits)) e.preventDefault(); }, { passive: false });
  list.addEventListener('contextmenu', (e) => {
    e.preventDefault();
    const el = e.target.closest('.row');
    if (!hold || !el || app.phone || press || e.pointerType === 'touch') return;
    const item = what([...list.children].filter((r) => r.classList.contains('row')).indexOf(el));
    if (item) hold(item.ref);
  });
}
