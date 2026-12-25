// The dialogs behind SET and SONG: the flat song list, and the list to fill a set from (model in model/sets.js).

import { h } from './dom.js';
import { askText, open, pick } from './dialog.js';
import { NAME_MAX, allSongs, createSet, deleteSong, isBuiltInName, keepName, keepSong } from '../model/sets.js';

export const NO_ROOM = 'NO ROOM LEFT ON THIS DEVICE TO SAVE THAT';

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

/** Over a list of songs, where it stays when the list scrolls. */
const newSongKey = (click) => h('button.add', { on: { click } }, '+ NEW SONG');

/** The SONGS list. Resolves to the id of the picked song, 'new' for a new one, or null. */
export function pickFromSongs(app) {
  const now = app.project.name;
  return new Promise((resolve) => {
    let d;
    const done = (v) => { d.close(); resolve(v); };
    const list = h('div.dialog-list');
    const title = h('div.dialog-title');
    const render = () => {
      const songs = allSongs();
      title.textContent = `SONGS  ·  ${songs.length}`;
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
      app.phone ? null : newSongKey(() => done('new')),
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

/** Songs to add to a set: the list stays open, so several can go in one after another. `fresh` starts a new one instead. */
export function addSongs(app, current, add, fresh) {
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
    const list = h('div.dialog-list', ...allSongs().sort((a, b) => !!b.own - !!a.own).map(row));
    d = open([
      h('div.dialog-title', `ADD SONGS TO ${current().name}`),
      newSongKey(() => { done(); fresh(); }),
      list,
      h('div.dialog-actions', h('button.small.primary', { on: { click: done } }, 'DONE')),
    ], resolve);
  });
}
