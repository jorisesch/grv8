// SC view: shows (read only) the SuperCollider SynthDef the selected track plays.
// Songs that carry their own compiled SynthDefs (project.synths) still play them,
// and the list under the code lets you put one on a track.

import { h } from './dom.js';
import { highlightSc } from './sc-highlight.js';
import { setMachine } from '../model/project.js';
import { MACHINES } from '../model/machines.js';
import { defSource } from '../model/def-source.js';

export class SynthView {
  constructor(app) {
    this.app = app;
    this.text = h('textarea.code-text', { spellcheck: false, autocomplete: 'off', wrap: 'off', readOnly: true });
    this.title = h('span.code-part.sc-title', '');
    this.hl = h('pre.code-hl', { 'aria-hidden': 'true' });
    this.status = h('div.code-status.hint', 'This is what the selected track plays (read only). It follows the track and the MACHINE menu; presets and kits change knob values, not this code.');
    this.list = h('div.synth-list');
    this.el = h('div.code.sc.readonly',
      h('div.code-head', h('span.mini-label', 'TRACK SOUND'), this.title),
      h('div.code-editor', this.hl, this.text),
      this.status,
      this.list);
    this.text.addEventListener('scroll', () => { this.hl.scrollTop = this.text.scrollTop; this.hl.scrollLeft = this.text.scrollLeft; });
    this.text.addEventListener('keydown', (e) => e.stopPropagation());
    this.showMode();
  }

  open() { this.showMode(); this.renderList(); }

  /** Fill the view for the selected track. Called when the track or its machine changes. */
  showMode() {
    const t = this.app.curTrack();
    const m = MACHINES[t.machine];
    const def = m?.def ?? t.machine;
    const custom = !!m?.custom;
    const src = custom ? (this.app.project.synths ?? []).find((s) => s.name === def)?.src : defSource(def);
    this.title.textContent = `T${this.app.track + 1} ${t.name} PLAYS ${def}${custom ? ' (FROM THIS SONG)' : ' (BUILT IN)'}`;
    const text = src ?? `// ${def} came compiled with this song; its source was not kept.\n`;
    if (this.text.value !== text) { this.text.value = text; this.text.scrollTop = 0; }
    this.hl.innerHTML = highlightSc(this.text.value);
  }

  /** Songs can carry their own compiled SynthDefs; only then is there a list. */
  renderList() {
    const synths = this.app.project.synths ?? [];
    const t = this.app.track;
    this.list.hidden = !synths.length;
    this.list.replaceChildren(
      h('span.mini-label', 'SONG SYNTHS'),
      ...synths.map((s) => h('div.synth-chip',
        h('span', s.name),
        h('button.mini', { on: { click: () => this.useOn(s.name) }, title: `Use on track ${t + 1}` }, `USE ON T${t + 1}`),
        h('button.mini', { on: { click: () => this.remove(s.name) } }, '×'))),
    );
  }

  useOn(name) {
    const ti = this.app.track;
    this.app.store.edit('tracks', (p) => setMachine(p.tracks[ti], `sc:${name}`));
    this.app.say(`T${ti + 1} NOW PLAYS ${name}`);
    this.app.seq.audition(ti);
    this.showMode();
    this.renderList();
  }

  remove(name) {
    const inUse = this.app.project.tracks.some((t) => t.machine === `sc:${name}`);
    if (inUse) { this.app.say(`${name} IS ON A TRACK; GIVE THAT TRACK ANOTHER MACHINE FIRST`, true); return; }
    this.app.store.edit('synths', (p) => { p.synths = p.synths.filter((s) => s.name !== name); });
    this.renderList();
  }
}
