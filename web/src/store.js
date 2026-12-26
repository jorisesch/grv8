// App state: the project, undo history and autosave to localStorage.

import { demoProject, validateProject } from './model/project.js';

const KEY = 'grv8.project.v1';

export class Store extends EventTarget {
  constructor(linkedSong = null) {
    super();
    this.project = linkedSong ? linkedSong.build() : this.load() ?? demoProject();
    // Listening to a link, even through automatic DJ handovers, must not
    // replace the saved project. The first deliberate edit enables autosave.
    this.preview = !!linkedSong;
    this.engine = null;
    this.undoStack = [];
    this.redoStack = [];
    this.pending = null;
    this.saveTimer = null;
  }

  load() {
    try {
      const raw = localStorage.getItem(KEY);
      return raw ? validateProject(JSON.parse(raw)) : null;
    } catch (e) {
      console.warn('could not load saved project', e);
      return null;
    }
  }

  /** Whether a change under `group` now still belongs to the last undo step. */
  continues(group) {
    return !!group && this.pending?.group === group && performance.now() - this.pending.at < 1200;
  }

  /**
   * Call before a change. Changes in quick succession under the same `group`
   * (a knob drag, typing) collapse into one undo step.
   */
  checkpoint(group = null, what = 'project') {
    this.dispatchEvent(new CustomEvent('edit', { detail: { what } }));
    this.preview = false;
    const now = performance.now();
    if (this.continues(group)) {
      this.pending.at = now;
      return;
    }
    this.undoStack.push(JSON.stringify(this.project));
    if (this.undoStack.length > 200) this.undoStack.splice(1, 1); // the first one, the saved song, stays in reach
    this.redoStack = [];
    this.pending = { group, at: now };
  }

  /** Call after a change: notifies views and schedules a save. */
  changed(what = 'project') {
    this.settle();
    this.dispatchEvent(new CustomEvent('change', { detail: { what } }));
    if (this.preview) return;
    clearTimeout(this.saveTimer);
    this.saveTimer = setTimeout(() => this.save(), 400);
  }

  /** An edit that changed nothing leaves no step. A song that was turned back by hand to how it was saved has nothing left to undo. */
  settle() {
    const now = JSON.stringify(this.project);
    if (this.undoStack[0] === now) this.undoStack = [];
    else if (this.undoStack.at(-1) === now) this.undoStack.pop();
    else return;
    this.pending = null;
  }

  edit(what, fn, group = null) {
    this.checkpoint(group, what);
    fn(this.project);
    this.changed(what);
  }

  save() {
    try { localStorage.setItem(KEY, JSON.stringify(this.project)); } catch (e) { console.warn('autosave failed', e); }
  }

  /**
   * Starts afresh: nothing before now can come back. For another song, and after SAVE. `base` is the
   * saved song (as JSON) when what is open differs from it: the one step left leads back there.
   */
  forget(base = null) { this.undoStack = base ? [base] : []; this.redoStack = []; this.pending = null; }

  /** Is there something to undo, which is also something to save? */
  get dirty() { return this.undoStack.length > 0; }

  undo() { this.swap(this.undoStack, this.redoStack); }
  redo() { this.swap(this.redoStack, this.undoStack); }

  swap(from, to) {
    if (!from.length) return;
    to.push(JSON.stringify(this.project));
    const { name, ownKit } = this.project;
    this.replace(JSON.parse(from.pop()), false);
    this.dispatchEvent(new CustomEvent('undone', { detail: { name, ownKit } }));
  }

  replace(project, checkpoint = true) {
    if (checkpoint) this.checkpoint();
    // Mutate in place so the sequencer and views keep their reference.
    for (const k of Object.keys(this.project)) delete this.project[k];
    Object.assign(this.project, validateProject(project));
    this.pending = null;
    this.changed('all');
  }

  exportJson() { return JSON.stringify(this.project, null, 1); }
}
