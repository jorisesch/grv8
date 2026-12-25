// The dialogs behind SONGS and SETS: the flat song list, and the set editor (model in model/sets.js).
// Every change is saved as it is made.

import { h } from './dom.js';
import { askText, open, pick } from './dialog.js';
import {
  NAME_MAX, allSongs, createSet, deleteSet, deleteSong, findSet, isBuiltInName, keepName, keepSong, makeSlot, renameSet, resetSet, saveSlots,
} from '../model/sets.js';

const NO_ROOM = 'NO ROOM LEFT ON THIS DEVICE TO SAVE THAT';

const text = (label, detail) => [h('span.dialog-item-label', label), h('span.dialog-item-detail', detail ?? '')];

/** Keeps the open song among your songs, under a name you choose. Resolves to the song or null. */
export async function keepOpenSong(app) {
  const name = (await askText('KEEP THIS SONG AS', keepName(app.project)))?.trim().toUpperCase().slice(0, NAME_MAX);
  if (!name) return null;
  if (isBuiltInName(name)) { app.say(`${name} IS A BUILT-IN SONG: PICK ANOTHER NAME`, true, 4000); return null; }
  const song = keepSong(app.project, name);
  if (!song) { app.say(NO_ROOM, true, 4000); return null; }
  // the open song goes by the name it was kept under, so keeping it again updates it
  if (app.project.name !== name) app.store.edit('all', (p) => { p.name = name; });
  app.say(`KEPT ${name} IN SONGS`, false, 3000);
  return song;
}

/** The SONGS list. Resolves to the id of the picked song or null. */
export function pickFromSongs(app, heading = 'SONGS', now = app.project.name) {
  return new Promise((resolve) => {
    let d;
    const done = (v) => { d.close(); resolve(v); };
    const list = h('div.dialog-list');
    const title = h('div.dialog-title');
    const render = () => {
      const songs = allSongs();
      title.textContent = `${heading}  ·  ${songs.length}`;
      list.replaceChildren(...songs.map((s) => h('div.song-row',
        h('button.dialog-item', { class: s.name === now ? 'now' : '', on: { click: () => done(s.id) } }, ...text(s.name, s.style)),
        s.own && !app.phone ? h('button.row-x', { title: `Delete ${s.name}`, 'aria-label': `Delete ${s.name}`, on: { click: async () => {
          const yes = await pick(`DELETE ${s.name}? SETS THAT HAVE IT WILL SKIP IT`, [{ label: 'DELETE', detail: 'cannot be undone', value: true }]);
          if (yes) { deleteSong(s.id); render(); }
        } } }, '×') : null)));
    };
    render();
    d = open([
      title,
      app.phone ? null : h('button.dialog-item.keep-song', { on: { click: async () => { if (await keepOpenSong(app)) render(); } } }, ...text('+ KEEP THE OPEN SONG', app.project.name)),
      list,
      h('div.dialog-actions', h('button.small', { on: { click: () => done(null) } }, 'CANCEL')),
    ], () => resolve(null));
    list.querySelector('.now')?.scrollIntoView({ block: 'center' });
  });
}

/** Asks for a name and makes an empty set. Resolves to its id or null. */
export async function newSet(app) {
  const name = await askText('NAME OF THE SET', 'MY SET');
  if (!name?.trim()) return null;
  const set = createSet(name);
  if (!set) app.say(NO_ROOM, true, 4000);
  return set?.id ?? null;
}

/** Songs to add to a set: the list stays open, so several can go in one after another. */
function addSongs(app, current, add) {
  return new Promise((resolve) => {
    let d;
    const done = () => { d.close(); resolve(); };
    const count = (id) => current().slots.filter((s) => s.song.id === id).length;
    const row = (s) => {
      const detail = h('span.dialog-item-detail');
      const show = () => { const n = count(s.id); detail.textContent = n ? `IN THE SET${n > 1 ? ` ×${n}` : ''}` : s.style; btn.classList.toggle('added', n > 0); };
      const btn = h('button.dialog-item', { on: { click: () => { add(s); show(); } } }, h('span.dialog-item-label', s.name), detail);
      show();
      return btn;
    };
    const list = h('div.dialog-list', ...allSongs().map(row));
    d = open([
      h('div.dialog-title', `ADD SONGS TO ${current().name}`),
      h('button.dialog-item.keep-song', { on: { click: async () => {
        const song = await keepOpenSong(app);
        if (!song) return;
        add(song);
        list.replaceChildren(...allSongs().map(row));
      } } }, ...text('+ THE OPEN SONG, AS IT IS NOW', app.project.name)),
      list,
      h('div.dialog-actions', h('button.small.primary', { on: { click: done } }, 'DONE')),
    ], resolve);
  });
}

/** The set editor: drag to reorder, × to take out, add, rename, copy. Resolves to the set's name, or null when it was deleted. */
export function editSet(app, id) {
  return new Promise((resolve) => {
    let set = findSet(id);
    let d;
    const list = h('div.dialog-list.slots');
    const finish = () => resolve(findSet(id)?.name ?? null);
    const done = () => { d.close(); finish(); };
    const save = () => {
      if (!saveSlots(id, set.slots)) app.say(NO_ROOM, true, 4000);
      set = findSet(id);
      app.renderDj();
      actions();
    };
    const number = () => [...list.querySelectorAll('.slot-no')].forEach((n, i) => { n.textContent = i + 1; });
    /** Takes the order of the rows on screen. */
    const commit = () => {
      const order = [...list.children].map((r) => r.dataset.k);
      if (order.every((k, i) => set.slots[i]?.k === k)) return;
      set.slots = order.map((k) => set.slots.find((s) => s.k === k));
      save();
    };
    const row = (slot) => {
      const grip = h('button.slot-grip', { title: 'Drag to move (or the up and down keys)', 'aria-label': `Move ${slot.song.name}` }, '≡');
      const el = h('div.slot-row', { dataset: { k: slot.k } }, grip, h('span.slot-no'), ...text(slot.song.name, slot.song.style),
        h('button.row-x', { title: `Take ${slot.song.name} out of the set`, 'aria-label': `Take ${slot.song.name} out of the set`, on: { click: () => {
          set.slots = set.slots.filter((s) => s.k !== slot.k);
          save();
          render();
        } } }, '×'));
      grip.addEventListener('pointerdown', (e) => { e.preventDefault(); drag(el, e); });
      grip.addEventListener('keydown', (e) => {
        const up = e.key === 'ArrowUp';
        if (!up && e.key !== 'ArrowDown') return;
        e.preventDefault();
        const other = up ? el.previousElementSibling : el.nextElementSibling;
        if (!other) return;
        up ? el.after(other) : el.before(other); // the neighbour moves, so the grip keeps its focus
        number();
        commit();
      });
      return el;
    };
    /** The dragged row stays in the page and its neighbours hop over it, which keeps the touch alive. */
    const drag = (el, start) => {
      let y = start.clientY;
      el.classList.add('dragging');
      const place = () => {
        for (;;) {
          const prev = el.previousElementSibling;
          const next = el.nextElementSibling;
          const mid = (r) => { const b = r.getBoundingClientRect(); return b.top + b.height / 2; };
          if (prev && y < mid(prev)) el.after(prev);
          else if (next && y > mid(next)) el.before(next);
          else break;
        }
        number();
      };
      const move = (e) => { if (e.pointerId === start.pointerId) { y = e.clientY; place(); } };
      // near the top or bottom edge a long list scrolls along
      const timer = setInterval(() => {
        const b = list.getBoundingClientRect();
        const by = y < b.top + 30 ? -8 : y > b.bottom - 30 ? 8 : 0;
        if (by) { list.scrollTop += by; place(); }
      }, 16);
      const end = (e) => {
        if (e.pointerId !== start.pointerId) return;
        clearInterval(timer);
        window.removeEventListener('pointermove', move);
        window.removeEventListener('pointerup', end);
        window.removeEventListener('pointercancel', end);
        el.classList.remove('dragging');
        commit();
      };
      window.addEventListener('pointermove', move);
      window.addEventListener('pointerup', end);
      window.addEventListener('pointercancel', end);
    };
    const render = () => {
      list.replaceChildren(...(set.slots.length ? set.slots.map(row) : [h('div.slots-empty', 'No songs yet. ADD SONGS puts them in, and you can drag them into order.')]));
      number();
    };
    const extra = h('div.dialog-actions.split');
    const actions = () => extra.replaceChildren(
      h('button.small', { title: 'Make a set of your own with the same songs', on: { click: () => {
        const copy = createSet(set.name, set.slots.map((s) => makeSlot(s.song)));
        if (!copy) { app.say(NO_ROOM, true, 4000); return; }
        d.close();
        editSet(app, copy.id).then(resolve);
      } } }, 'COPY SET'),
      ...(set.own ? [h('button.small', { on: { click: async () => {
        const yes = await pick(`DELETE THE SET ${set.name}?`, [{ label: 'DELETE', detail: 'the songs stay in SONGS', value: true }]);
        if (yes) { deleteSet(id); app.renderDj(); done(); }
      } } }, 'DELETE SET')] : []),
      ...(set.edited ? [h('button.small', { title: 'Back to the songs and order it came with', on: { click: () => {
        resetSet(id);
        set = findSet(id);
        app.renderDj();
        render();
        actions();
      } } }, 'RESET')] : []),
      h('button.small.primary', { on: { click: done } }, 'DONE'));
    const name = set.own ? h('input.dialog-input.set-name', {
      value: set.name, 'aria-label': 'Name of the set', spellcheck: false, autocomplete: 'off',
      on: { change: () => { name.value = renameSet(id, name.value); set = findSet(id); app.renderDj(); }, keydown: (e) => { if (e.key === 'Enter') name.blur(); } },
    }) : null;
    render();
    actions();
    d = open([
      h('div.dialog-title', set.own ? 'EDIT SET' : `EDIT SET  ·  ${set.name}`),
      name,
      list,
      h('button.dialog-item.keep-song', { on: { click: async () => {
        await addSongs(app, () => set, (song) => { set.slots = [...set.slots, makeSlot(song)]; save(); });
        render();
        list.scrollTop = list.scrollHeight;
      } } }, ...text('+ ADD SONGS', 'any song, yours too')),
      extra,
    ], finish);
  });
}
