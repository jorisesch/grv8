// PERFORM: the page for playing a set, with nothing on it that changes the song. On top the song that
// plays and the one that comes next, each with its kit; then the form, a pad per part, fills, stutter,
// mutes, scenes and the four hot controls.
//
// One rule for what plays: the form runs, and from song to song. A pad jumps to that part, and the form
// goes on from there. Only a tap on the part that already plays loops it, and one more lets it go.

import { h } from './dom.js';
import { fillParts, sceneIsOn, slotAhead } from '../model/project.js';
import { kitName } from '../model/presets.js';
import { locate } from '../model/sets.js';
import { infinityLabel } from '../model/songs-infinity.js';

const DOUBLE_TAP = 350;

/** How many columns `n` pads sit in, so they stay as large as they can and fill their rows. */
export function padColumns(n) {
  if (n <= 3) return Math.max(1, n);
  if (n === 4) return 2;
  if (n <= 6 || n === 9) return 3;
  if (n <= 12) return 4;
  return n <= 15 ? 5 : 6;
}

const songName = (p) => (p.infinity ? infinityLabel(p.infinity) : p.name);

export class Perform {
  constructor(app, hotSpecs) {
    this.app = app;
    this.chain = 'dj'; // how the form runs when no part loops: on through the set, or round the one song
    this.fillPresses = new Map(); // pointer -> index of the fill pad it holds
    this.build(hotSpecs);
  }

  get seq() { return this.app.seq; }
  get project() { return this.app.project; }
  /** The parts with a pad of their own; fills have their own pads. */
  parts() {
    const fills = this.project.fills ?? [];
    return this.project.parts.filter((p) => !fills.includes(p.id));
  }
  /** True while one part loops and the form stands still. */
  get looping() { return !this.seq.songMode; }

  // ------------------------------------------------------------------ layout

  build(hotSpecs) {
    const { app } = this;
    const picker = (label, title, click) => {
      const value = h('b');
      return { value, el: h('button.pf-pick', { title, on: { click } }, h('small', label), value) };
    };
    this.set = picker('SET', 'Pick a song from a set. While the music plays it comes next', () => app.pickSet());

    // the two songs, in the same shape; the next one is the one to work on, so it is the one that stands out
    const deck = (name, song, kit, ...more) => {
      const label = h('span.pf-deck-name', name);
      return { label, song, kit, el: h('div.pf-deck', { role: 'group', 'aria-label': `${name} song` }, label, song.el, kit.el, ...more) };
    };
    this.now = deck('NOW',
      picker('SONG', 'Load another song in place of this one', () => app.pickSong()),
      picker('KIT', 'Swap every sound of this song for a kit; the patterns stay', () => app.pickKit()));
    this.mixIn = h('button.pf-mixin', { on: { click: () => this.nextSong() } });
    this.next = deck('NEXT',
      picker('SONG', 'Pick the song that comes next', () => app.pickNextSong()),
      picker('KIT', 'Pick the kit the next song comes in with', () => app.pickNextKit()),
      this.mixIn);
    this.next.el.classList.add('next');

    this.form = h('div.pf-form', { role: 'group', 'aria-label': 'Form' });
    this.status = h('div.pf-status', { role: 'status' });
    this.pads = h('div.pf-pads', { role: 'group', 'aria-label': 'Parts' });
    this.fills = h('div.pf-fills', { role: 'group', 'aria-label': 'Fills' });

    this.stutter = h('button.pf-key.pf-stutter', { title: 'Hold to loop the last sixteenth of the mix (G)', 'aria-pressed': 'false' }, 'STUTTER');
    this.hold(this.stutter, (id) => {
      if (!this.seq.playing) app.say('STUTTER WORKS WHILE THE SONG PLAYS', true);
      app.stutterOn(id);
    }, (id) => app.stutterOff(id));

    this.mutes = h('div.pf-mutes', { role: 'group', 'aria-label': 'Tracks' });
    this.scenes = app.sceneBtns.map((_, i) => {
      const state = h('small');
      const el = h('button.pf-key.pf-scene', h('span', `SCENE ${i + 1}`), state);
      app.bindScene(el, i);
      return { el, state };
    });
    this.faders = hotSpecs.map((spec) => this.fader(spec));

    this.el = h('main.perform',
      h('div.pf-decks', this.now.el, this.next.el),
      this.form,
      this.status,
      h('div.pf-stage', this.pads, h('div.pf-moves', this.fills, this.stutter)),
      h('div.pf-mix', this.mutes, h('div.pf-scenes', ...this.scenes.map((s) => s.el))),
      h('div.pf-hot', ...this.faders.map((f) => f.el)));

    window.addEventListener('blur', () => this.release());
  }

  /** A pad that works while it is held, also with several fingers. */
  hold(el, down, up) {
    el.addEventListener('pointerdown', (e) => { el.setPointerCapture(e.pointerId); down(e.pointerId); });
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(type, (e) => up(e.pointerId));
    el.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  /** A hot control as a wide fader. It moves with the finger and never jumps to it. */
  fader(spec) {
    const { app } = this;
    const bar = h('i');
    const text = h('b');
    const el = h('div.pf-fader', {
      title: spec.title, tabindex: '0', role: 'slider', 'aria-label': spec.label, 'aria-valuemin': '0', 'aria-valuemax': '100',
    }, bar, h('span', spec.label), text);
    if (spec.bipolar) el.classList.add('bipolar');
    let from = null;
    let lastTap = 0;
    el.addEventListener('pointerdown', (e) => {
      if (from) return;
      el.setPointerCapture(e.pointerId);
      from = { id: e.pointerId, x: e.clientX, unit: app.hot[spec.key], moved: false };
    });
    el.addEventListener('pointermove', (e) => {
      if (e.pointerId !== from?.id) return;
      const d = e.clientX - from.x;
      if (Math.abs(d) > 3) from.moved = true;
      if (from.moved) app.setHot(spec.key, Math.min(1, Math.max(0, from.unit + d / el.clientWidth)));
    });
    const end = (e) => {
      if (e.pointerId !== from?.id) return;
      const { moved } = from;
      from = null;
      if (spec.spring) { app.setHot(spec.key, spec.rest); return; }
      const now = performance.now();
      if (!moved && now - lastTap < DOUBLE_TAP) app.setHot(spec.key, spec.rest);
      lastTap = moved ? 0 : now;
    };
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(type, end);
    el.addEventListener('keydown', (e) => {
      const d = { ArrowLeft: -0.05, ArrowRight: 0.05 }[e.key];
      if (!d) return;
      e.preventDefault();
      app.setHot(spec.key, Math.min(1, Math.max(0, app.hot[spec.key] + d)));
    });
    if (spec.spring) el.addEventListener('blur', () => app.setHot(spec.key, spec.rest));
    return { el, bar, text, spec };
  }

  // ------------------------------------------------------------------ playing

  /** A part pad: that part comes next and the song goes on from there. The pad that plays loops, or stops looping. */
  tapPart(id) {
    const { seq, app, project } = this;
    const name = project.parts.find((p) => p.id === id)?.name;
    if (id === seq.partId) {
      if (seq.queued) {
        // something else was coming up: stay here instead
        seq.unqueue();
        seq.refindSlot();
        app.say(`STAYING IN ${name}`);
        this.render();
      } else if (this.looping && project.song.length) {
        seq.setPlayMode(this.chain);
        app.say(`${name} PLAYS TO ITS END, THEN THE SONG GOES ON`);
      } else {
        seq.setPlayMode('part');
        app.say(`${name} LOOPS`);
      }
      return;
    }
    const slot = slotAhead(project.song, id, seq.songIndex);
    if (slot >= 0) { this.tapSlot(slot); return; }
    // a part the form does not use: played once on the way, or looped when there is no way on
    if (this.looping || !seq.playing) seq.setPlayMode(seq.playing ? this.chain : 'part');
    app.cuePart(id);
  }

  /** A slot of the form: the song goes on from there. */
  tapSlot(idx) {
    const slot = this.project.song[idx];
    if (!slot) return;
    if (this.looping || !this.seq.playing) this.seq.setPlayMode(this.chain, idx);
    this.app.cuePart(slot.part, idx);
    this.render();
  }

  /** MIX IN: starts the next song when this part ends, without waiting for the end of the song. */
  nextSong() {
    const { seq, app } = this;
    if (seq.mix) return;
    if (seq.mixSoon) { seq.mixNext(false); app.say('STAYING IN THIS SONG'); return; }
    const next = app.nextUp();
    if (!next) return;
    if (!seq.playing) {
      app.loadNext();
      return;
    }
    seq.unqueue();
    seq.setPlayMode('dj');
    seq.mixNext();
    app.say(`${next.name} MIXES IN WHEN THIS PART ENDS`, false, 2600);
  }

  /** A track pad: mutes or unmutes. While a track is soloed (a scene can do that) it ends the solo. */
  tapTrack(i) {
    const { tracks } = this.project;
    if (!tracks.some((t) => t.solo)) { this.app.toggleMute(i); return; }
    this.app.store.edit('tracks', (p) => { for (const t of p.tracks) t.solo = false; });
    this.app.say('SOLO OFF');
  }

  fillDown(pointer, i) {
    this.fillPresses.set(pointer, i);
    this.seq.fillIndex = i;
    this.app.fillOn();
    this.renderHeld();
  }

  fillUp(pointer) {
    if (!this.fillPresses.delete(pointer)) return;
    const left = [...this.fillPresses.values()];
    if (left.length) this.seq.fillIndex = left.at(-1); // another finger still holds a fill
    else this.app.fillOff();
    this.renderHeld();
  }

  /** Lets go of everything that is held. */
  release() {
    if (this.fillPresses.size) { this.fillPresses.clear(); this.app.fillOff(); }
    for (const { spec } of this.faders) if (spec.spring) this.app.setHot(spec.key, spec.rest);
  }

  // ------------------------------------------------------------------ rendering

  /** Rebuilds the children of `box` only when `key` changes, so a key never goes away under a finger. */
  rebuild(box, key, make) {
    if (box.dataset.key === key) return false;
    box.dataset.key = key;
    box.replaceChildren(...make());
    return true;
  }

  render() {
    const { app, seq, project } = this;
    if (seq.songMode) this.chain = seq.playMode;
    if (!app.performing) return;
    const at = locate(project, app.place);
    this.set.value.textContent = at?.set.name ?? 'NONE';
    this.now.song.value.textContent = songName(project);
    this.now.kit.value.textContent = kitName(project);
    this.renderForm();
    this.renderPads();
    this.renderMutes();
    this.renderNext();
    this.renderHeld();
    this.renderHot();
    this.renderStatus();
  }

  renderForm() {
    const { seq, project } = this;
    const partOf = (e) => project.parts.find((p) => p.id === e.part);
    this.rebuild(this.form, JSON.stringify(project.song.map((e) => [partOf(e)?.name, partOf(e)?.color])), () => (project.song.length
      ? project.song.map((e, i) => h('button.pf-slot', {
        style: { '--part': partOf(e)?.color ?? '#555' }, title: 'Go on with the song from here', on: { click: () => this.tapSlot(i) },
      }, h('small', String(i + 1)), h('span', partOf(e)?.name ?? '??'), h('small.pf-rep')))
      : [h('div.pf-empty', 'This song has no form yet. Drag parts into the row under EDIT.')]));
    let now = null;
    project.song.forEach((e, i) => {
      const el = this.form.children[i];
      const queued = seq.playing && seq.queuedSong === i;
      const on = seq.songMode && !seq.slotGone && !seq.mix && i === seq.songIndex && !queued;
      if (on) now = i;
      el.classList.toggle('on', on);
      el.classList.toggle('next', queued);
      el.querySelector('.pf-rep').textContent = on && seq.playing ? `${seq.songRepeat + 1}/${e.repeat}` : `×${e.repeat}`;
    });
    // a long form scrolls along with the song
    if (now !== null && (now !== this.shownSlot || project !== this.shownIn)) {
      const el = this.form.children[now];
      this.form.scrollTo({ left: el.offsetLeft - this.form.offsetLeft - (this.form.clientWidth - el.offsetWidth) / 2, behavior: 'smooth' });
    }
    this.shownSlot = now;
    this.shownIn = project;
  }

  renderPads() {
    const { seq } = this;
    const parts = this.parts();
    this.rebuild(this.pads, JSON.stringify(parts.map((p) => [p.id, p.name, p.color])), () => {
      const cols = padColumns(parts.length);
      this.pads.style.setProperty('--cols', cols);
      this.pads.classList.toggle('small', cols > 4);
      return parts.map((p) => h('button.pf-pad', {
        style: { '--part': p.color }, title: 'This part comes next, and the song goes on from there. The part that plays: loop it, or let it go', on: { click: () => this.tapPart(p.id) },
      }, h('span', p.name), h('small')));
    });
    parts.forEach((p, i) => {
      const el = this.pads.children[i];
      const on = p.id === seq.partId;
      const queued = seq.playing && p.id === seq.queued;
      el.classList.toggle('on', on);
      el.classList.toggle('next', queued);
      el.lastChild.textContent = queued ? 'NEXT' : on && this.looping ? 'LOOP' : '';
    });

    const fills = fillParts(this.project);
    this.rebuild(this.fills, JSON.stringify(fills.map((p) => [p.id, p.name])), () => {
      this.fills.style.setProperty('--cols', Math.min(3, fills.length || 1));
      if (!fills.length) return [h('div.pf-empty', 'No fills yet. Mark a part with FILL PART ± under EDIT.')];
      return fills.map((p, i) => {
        const el = h('button.pf-key.pf-fill', { title: 'Hold: the fill plays until you let go. Tap: to the end of the bar' }, h('span', p.name), h('small', 'HOLD OR TAP'));
        this.hold(el, (id) => this.fillDown(id, i), (id) => this.fillUp(id));
        return el;
      });
    });
  }

  renderMutes() {
    const { tracks } = this.project;
    this.rebuild(this.mutes, JSON.stringify(tracks.map((t) => t.name)), () => {
      this.mutes.classList.toggle('two', tracks.length > 8);
      this.mutes.style.setProperty('--cols', tracks.length > 8 ? Math.ceil(tracks.length / 2) : tracks.length);
      return tracks.map((t, i) => h('button.pf-key.pf-mute', {
        title: 'Mute (shift+number)',
        // on the press, not the release: a mute has to land on the beat
        on: { pointerdown: (e) => { if (!e.button) this.tapTrack(i); }, click: (e) => { if (!e.detail) this.tapTrack(i); } },
      }, h('span', t.name), h('small')));
    });
    const anySolo = tracks.some((t) => t.solo);
    tracks.forEach((t, i) => {
      const el = this.mutes.children[i];
      const off = !!t.mute || (anySolo && !t.solo);
      el.classList.toggle('off', off);
      el.setAttribute('aria-pressed', String(!off));
      el.lastChild.textContent = t.mute ? 'MUTED' : anySolo ? (t.solo ? 'SOLO' : 'OFF') : 'ON';
    });
    this.scenes.forEach(({ el, state }, i) => {
      const sc = this.project.scenes?.[i];
      el.classList.toggle('stored', !!sc);
      el.classList.toggle('on', !!sc && sceneIsOn(this.project, sc));
      state.textContent = !sc ? 'EMPTY' : sceneIsOn(this.project, sc) ? 'ON' : 'RECALL';
      el.title = sc ? `${this.app.sceneText(sc)}. Tap: recall. Hold: save the mutes as they are now` : 'Tap to save the mutes as they are now';
    });
  }

  renderNext() {
    const { app, seq, next } = this;
    const { mix } = seq;
    const up = mix ? null : app.nextUp();
    next.song.value.textContent = mix ? songName(mix.b) : up?.name ?? 'PICK A SONG';
    next.kit.value.textContent = mix ? kitName(mix.b) : up ? app.nextKitName() : 'ORIGINAL';
    // once it is mixing in there is nothing left to choose
    next.song.el.disabled = !!mix;
    next.kit.el.disabled = !!mix || !up;
    this.mixIn.disabled = !!mix || !up;
    this.mixIn.textContent = mix ? `BAR ${Math.min(mix.plan.bars, Math.floor(mix.step / 16) + 1)}/${mix.plan.bars}` : !seq.playing ? 'LOAD' : seq.mixSoon ? 'CANCEL' : 'MIX IN';
    this.mixIn.title = seq.mixSoon ? 'Stay in this song' : seq.playing ? 'Mix into the next song when this part ends' : 'Load the next song';
    next.el.classList.toggle('mixing', !!mix || seq.mixSoon);
  }

  /** The keys that light up while they are held, and a tapped fill until its bar ends. */
  renderHeld() {
    const { seq } = this;
    const filling = seq.playing && (seq.fillHeld || seq.pos < seq.fillUntil) ? seq.fillPart()?.id : null;
    fillParts(this.project).forEach((p, i) => this.fills.children[i]?.classList.toggle('on', p.id === filling));
    const on = this.app.stutterBtn.classList.contains('on');
    this.stutter.classList.toggle('on', on);
    this.stutter.setAttribute('aria-pressed', String(on));
  }

  renderHot() {
    for (const { el, bar, text, spec } of this.faders) {
      const u = this.app.hot[spec.key];
      const rest = spec.bipolar ? 0.5 : 0;
      bar.style.left = `${Math.min(u, rest) * 100}%`;
      bar.style.width = `${Math.abs(u - rest) * 100}%`;
      text.textContent = spec.text(u);
      el.classList.toggle('on', Math.abs(u - rest) > 0.001);
      el.setAttribute('aria-valuenow', String(Math.round(u * 100)));
      el.setAttribute('aria-valuetext', spec.text(u));
    }
  }

  /** What plays and how to change that, in a sentence. A message takes its place for a moment. */
  renderStatus() {
    const { app, seq, project } = this;
    const msg = app.message;
    const show = msg && msg.until > performance.now();
    clearTimeout(this.statusTimer);
    if (show) this.statusTimer = setTimeout(() => this.renderStatus(), msg.until - performance.now() + 20);
    this.status.classList.toggle('error', !!(show && msg.error));
    this.status.classList.toggle('news', !!show);
    const name = (id) => project.parts.find((p) => p.id === id)?.name ?? '';
    const part = name(seq.partId);
    this.status.textContent = show ? msg.text
      : seq.mix ? `${songName(seq.mix.b)} IS MIXING IN`
        : seq.mixSoon ? `${app.nextUp()?.name} MIXES IN WHEN ${part} ENDS`
        : seq.playing && seq.queued ? `${name(seq.queued)} COMES NEXT, WHEN ${part} ENDS`
        : this.looping ? `${part} LOOPS. ${project.song.length ? 'TAP IT AGAIN AND THE SONG GOES ON' : 'TAP ANOTHER PART TO SWITCH'}`
          : `THE SONG PLAYS IN ORDER${this.chain === 'dj' ? ', THEN THE NEXT ONE' : ' AND REPEATS'}. TAP A PART TO JUMP THERE${seq.playing ? `, OR ${part} TO LOOP IT` : ''}`;
  }

  /** A step played: the tracks that hit flash, and a tapped fill goes out at the end of its bar. */
  step(hits) {
    if (!this.app.performing) return;
    this.renderHeld();
    for (const ti of hits ?? []) {
      const el = this.mutes.children[ti];
      el?.classList.add('hit');
      setTimeout(() => el?.classList.remove('hit'), 90);
    }
  }
}
