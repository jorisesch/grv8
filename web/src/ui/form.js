// Arranging the form by dragging, as on a touchscreen: a part key dragged into the row adds a slot,
// a slot dragged along the row moves, and one dragged off the row is taken out. Works while playing.

import { h } from './dom.js';

const HOLD_MS = 220;  // on a touch screen, a list that scrolls is dragged from after this long
const SLOP = 6;       // pixels a press may wander and still be a tap

const scrolls = (el) => el.scrollHeight > el.clientHeight + 1;
const inside = (box, x, y, by) => x >= box.left - by && x <= box.right + by && y >= box.top - by && y <= box.bottom + by;

/** The gap a point falls in: 0 before the first slot, n after the last. Slots run in rows, left to right. */
export function gapAt(boxes, x, y) {
  const i = boxes.findIndex((b) => y < b.top || (y <= b.bottom && x < b.left + b.width / 2));
  return i < 0 ? boxes.length : i;
}

export function bindFormDrag(app) {
  const { partGrid, songList } = app;
  let press = null; // { list, el, index, id, x, y, timer, live, ghost, gap }

  const chips = () => [...songList.querySelectorAll('.chip')];

  /** Moves the ghost and marks where a drop would land. */
  const show = () => {
    const { x, y, ghost, name, list } = press;
    const all = chips();
    const over = inside(songList.getBoundingClientRect(), x, y, 14);
    press.gap = over ? gapAt(all.map((c) => c.getBoundingClientRect()), x, y) : null;
    songList.classList.toggle('drop', over);
    all.forEach((c, i) => {
      c.classList.toggle('drop-before', press.gap === i);
      c.classList.toggle('drop-after', press.gap === all.length && i === all.length - 1);
    });
    const out = !over && list === songList;
    ghost.textContent = out ? `TAKE OUT ${name}` : name;
    ghost.classList.toggle('out', out);
    // above the finger, and never past the right edge
    const left = Math.max(4, Math.min(x - ghost.offsetWidth / 2, window.innerWidth - ghost.offsetWidth - 4));
    ghost.style.transform = `translate(${left}px, ${Math.max(4, y - 46)}px)`;
  };

  const lift = () => {
    clearTimeout(press.timer);
    if (!press.el.isConnected) { drop(false); return; } // the list was drawn afresh under the finger
    press.live = true;
    app.formDrag = true;
    press.el.classList.add('lifted');
    press.ghost = h('div.form-ghost', { style: { '--part': press.el.style.getPropertyValue('--part') } }, press.name);
    document.body.append(press.ghost);
    // near its top or bottom edge a long row scrolls along
    press.timer = setInterval(() => {
      const b = songList.getBoundingClientRect();
      if (!inside(b, press.x, press.y, 14) || !scrolls(songList)) return;
      const by = press.y < b.top + 16 ? -6 : press.y > b.bottom - 16 ? 6 : 0;
      if (by) { songList.scrollTop += by; show(); }
    }, 16);
    show();
  };

  /** Ends the press; with `land`, does what the drag asked for. */
  const drop = (land) => {
    const p = press;
    if (!p) return;
    press = null;
    clearTimeout(p.timer);
    clearInterval(p.timer);
    window.removeEventListener('pointermove', move);
    window.removeEventListener('pointerup', up);
    window.removeEventListener('pointercancel', cancel);
    window.removeEventListener('keydown', key, true);
    if (!p.live) return;
    p.ghost.remove();
    songList.classList.remove('drop');
    app.formDrag = false;
    // the click that follows the drag must not also press the key
    const eat = (e) => { e.stopPropagation(); e.preventDefault(); };
    window.addEventListener('click', eat, { capture: true, once: true });
    setTimeout(() => window.removeEventListener('click', eat, { capture: true }), 60);
    if (land && p.list === partGrid && p.gap != null && app.project.parts.some((x) => x.id === p.id)) {
      app.addSlotAt(p.id, p.gap);
      app.say(`${p.name} ADDED AS SLOT ${p.gap + 1}`);
    } else if (land && p.list === songList) {
      const from = app.project.song.indexOf(p.slot); // the song can have changed under the finger
      if (from >= 0 && p.gap != null) app.moveSlotTo(from, p.gap);
      else if (from >= 0) { app.removeSong(from); app.say(`${p.name} TAKEN OUT OF THE SONG (UNDO TO GO BACK)`, false, 2600); }
    }
    app.renderParts();
    app.renderSong();
  };

  const move = (e) => {
    if (e.pointerId !== press?.pointer) return;
    const far = Math.hypot(e.clientX - press.x0, e.clientY - press.y0) > SLOP;
    press.x = e.clientX;
    press.y = e.clientY;
    if (press.live) show();
    else if (far) press.waits ? drop(false) : lift();
  };
  const up = (e) => { if (e.pointerId === press?.pointer) drop(true); };
  const cancel = (e) => { if (e.pointerId === press?.pointer) drop(false); };
  const key = (e) => { if (e.key === 'Escape' && press?.live) { e.stopPropagation(); drop(false); } };

  const down = (e, list) => {
    if (press || app.phone || e.button) return;
    const el = e.target.closest(list === partGrid ? '.part' : '.chip');
    if (!el || e.target.closest('.chip-x')) return;
    const index = [...list.children].indexOf(el);
    const slot = list === songList ? app.project.song[index] : null;
    const part = slot ? app.project.parts.find((p) => p.id === slot.part) : app.project.parts[index];
    if (!part) return;
    press = {
      list, el, slot, id: part.id, name: part.name, pointer: e.pointerId, live: false, gap: null,
      x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY,
      // a finger on a list that scrolls has to rest a moment first, or it could not scroll
      waits: e.pointerType !== 'mouse' && scrolls(list),
    };
    if (press.waits) press.timer = setTimeout(lift, HOLD_MS);
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', cancel);
    window.addEventListener('keydown', key, true);
  };

  for (const list of [partGrid, songList]) {
    list.addEventListener('pointerdown', (e) => down(e, list));
    // keeps the browser from scrolling with the finger that drags, which would end the drag
    list.addEventListener('touchmove', (e) => { if (press && (press.live || !press.waits)) e.preventDefault(); }, { passive: false });
    list.addEventListener('contextmenu', (e) => e.preventDefault());
  }
}
