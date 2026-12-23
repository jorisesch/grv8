// Novation Launchkey MK4 (49 and 61 have the faders; 25 and 37 work without them).
//
// GRV-8 puts the keyboard in DAW mode on its DAW port and owns every light and the screen.
// Message numbers are from Novation's Launchkey MK4 Programmer's Reference Guide and Ardour's
// launchkey_4 control surface; not yet checked against a real unit.
//
//   pads, top row      parts 1-8 (◀ ▶ arrows next to the pads page through parts 9-16)
//   pads, bottom row   select a track (and hear it); Shift + pad: solo
//   buttons 1-8        mute the track of the fader above; Shift + button: F (fill arm)
//   track ◀ ▶          tracks 1-8 / 9-16 on the faders, buttons and bottom pads
//   faders 1-8         track levels, with pickup
//   fader 9            master volume, with pickup
//   button 9           next fill part
//   knobs 1-8          the eight screen knobs of the page shown; Shift: fine
//   knob page ▲ ▼      previous / next page (TRIG NOTE SRC MIX FX LFO GEN MST HOT)
//   scene ▶ (by pads)  FILL: tap = to the end of the bar, hold = as long as held
//   function           STUTTER loops the last sixteenth of the mix while held
//   play / stop        play / stop;  record: REC;  loop: SONG on/off
//   undo               undo; Shift + undo: redo
//   pitch wheel        hot FILTER (centre is off)
//   mod wheel          hot RISE
//   keys               play the selected track

const DAW = (on) => [0x9f, 0x0c, on ? 0x7f : 0x00];
const PAD_TOP = 0x60;
const PAD_BOTTOM = 0x70;
const BTN = 0x25; // buttons under faders 1-8, 0x2d is button 9
const BTN9 = 0x2d;
const KNOB = 0x55; // encoders 1-8: CC 0x55-0x5c (ch 16), touch on ch 15
const FADER = 0x05; // faders 1-9: CC 0x05-0x0d (ch 16)
const CC = {
  shift: 0x3f, scene: 0x68, func: 0x69, up: 0x6a, down: 0x6b, left: 0x67, right: 0x66, leftShift: 0x6d, rightShift: 0x6c,
  pageUp: 0x33, pageDown: 0x34, play: 0x73, stop: 0x74, rec: 0x75, loop: 0x76, undo: 0x4d,
};
// Novation's colour palette (shared with the Launchpads): bright index, dim is +2.
const COLOR = { off: 0, grey: 1, white: 3, red: 5, orange: 9, yellow: 13, green: 21, cyan: 33, blue: 45, purple: 49, pink: 53 };
const HUES = [[0, 5], [22, 9], [45, 13], [80, 17], [125, 21], [165, 29], [185, 33], [205, 37], [228, 41], [250, 45], [275, 49], [300, 53], [330, 57], [360, 5]];

/** Nearest palette colour for a CSS hex colour (parts carry one). */
export function paletteFor(hex, dim = false) {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex ?? '');
  if (!m) return dim ? COLOR.grey : COLOR.white;
  const n = parseInt(m[1], 16);
  const [r, g, b] = [n >> 16, (n >> 8) & 255, n & 255].map((v) => v / 255);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  if (max - min < 0.15) return dim ? COLOR.grey : COLOR.white;
  let hue;
  if (max === r) hue = ((g - b) / (max - min)) * 60;
  else if (max === g) hue = (2 + (b - r) / (max - min)) * 60;
  else hue = (4 + (r - g) / (max - min)) * 60;
  if (hue < 0) hue += 360;
  const best = HUES.reduce((a, x) => (Math.abs(x[0] - hue) < Math.abs(a[0] - hue) ? x : a));
  return best[1] + (dim ? 2 : 0);
}

const ascii = (s, n) => String(s ?? '').toUpperCase().replace(/[^\x20-\x7e]/g, '').slice(0, n);

export class LaunchkeyMk4 {
  static label = 'LAUNCHKEY MK4';

  /** Finds the keyboard's DAW port (for control) and MIDI port (for the keys). */
  static find(access) {
    const lk = (p) => /launchkey/i.test(p.name) && /mk ?4/i.test(p.name);
    const isDaw = (p) => /daw|midi(in|out)2/i.test(p.name);
    const ins = [...access.inputs.values()].filter(lk);
    const outs = [...access.outputs.values()].filter(lk);
    const input = ins.find(isDaw);
    const output = outs.find(isDaw);
    if (!input || !output) return null;
    return { input, output, keys: ins.find((p) => !isDaw(p)) ?? null, mini: /mini/i.test(input.name) };
  }

  constructor(host, ports, { sysex = true, pickup }) {
    this.host = host;
    this.ports = ports;
    this.sysex = sysex;
    this.pickup = pickup;
    this.header = [0xf0, 0x00, 0x20, 0x29, 0x02, ports.mini ? 0x13 : 0x14];
    this.shift = false;
    this.partBank = 0;
    this.trackBank = 0;
    this.leds = new Map(); // what each light shows now, so only changes are sent
    this.texts = new Map(); // same for the screen
    this.fillHeld = false;
  }

  get id() { return this.ports.input.id; }

  open() {
    this.ports.input.onmidimessage = (e) => this.onDaw(e.data);
    if (this.ports.keys) this.ports.keys.onmidimessage = (e) => this.onKeys(e.data);
    this.send(DAW(true));
    this.send([0xb6, 0x1d, 0x02]); // pads: DAW layout
    this.send([0xb6, 0x1e, 0x02]); // encoders: plugin layout
    this.send([0xb6, 0x1f, 0x01]); // faders: volume layout
    this.send([0xb6, 0x45, 0x7f]); // encoders send relative steps
    this.send([0xb6, 0x47, 0x7f]); // encoders and faders say when they are touched
    if (this.sysex) {
      this.display(0x20, 0x01); // stationary: two lines
      this.display(0x21, 0x01); // pop-up messages: two lines
      for (let i = 0; i < 8; i++) this.display(0x15 + i, 0x62); // knobs: page, name, value when touched
      for (let i = 0; i < 9; i++) this.display(FADER + i, 0x61); // faders: name, value when moved
    }
    this.leds.clear();
    this.texts.clear();
    this.refresh();
  }

  close() {
    this.host.stutterUp();
    this.host.allNotesOff();
    try { this.send(DAW(false)); } catch { /* unplugged */ }
    this.ports.input.onmidimessage = null;
    if (this.ports.keys) this.ports.keys.onmidimessage = null;
  }

  send(bytes) { this.ports.output.send(bytes); }

  display(target, config) { this.send([...this.header, 0x04, target, config, 0xf7]); }

  /** Writes text to a screen field; `show` pops the display up now. */
  text(target, field, s, show = false) {
    if (!this.sysex) return;
    const key = `${target}:${field}`;
    if (!show && this.texts.get(key) === s) return;
    this.texts.set(key, s);
    this.send([...this.header, 0x06, target, show ? 0x40 | field : field, ...[...s].map((c) => c.charCodeAt(0)), 0xf7]);
  }

  /** A pop-up message on the keyboard's screen. */
  flash(top, bottom = '') {
    this.text(0x21, 0, ascii(top, 16));
    this.text(0x21, 1, ascii(bottom, 16), true);
  }

  // ---------------------------------------------------------------- lights

  /**
   * kind: 'pad' (note) or 'btn' (CC). With `flashFrom`, the light flashes between that colour and
   * `color` in time with the keyboard's clock.
   */
  light(kind, num, color, flashFrom = null) {
    const key = `${kind}${num}`;
    const v = `${color}:${flashFrom}`;
    if (this.leds.get(key) === v) return;
    this.leds.set(key, v);
    const status = kind === 'pad' ? 0x90 : 0xb0;
    if (flashFrom == null) { this.send([status, num, color]); return; }
    this.send([status, num, flashFrom]);
    this.send([status | 1, num, color]);
  }

  /** Brings the lights and the screen in line with GRV-8. Called a few times a second. */
  refresh() {
    const h = this.host;
    for (let x = 0; x < 8; x++) {
      const pi = this.partBank * 8 + x;
      const p = h.part(pi);
      if (!p) this.light('pad', PAD_TOP + x, COLOR.off);
      else if (p.queued) this.light('pad', PAD_TOP + x, paletteFor(p.color), paletteFor(p.color, true));
      else this.light('pad', PAD_TOP + x, paletteFor(p.color, !p.current));
      const ti = this.trackBank * 8 + x;
      const t = h.track(ti);
      let c = COLOR.off;
      if (t) c = t.selected ? COLOR.white : t.solo ? COLOR.yellow : t.mute ? COLOR.red + 2 : COLOR.green;
      this.light('pad', PAD_BOTTOM + x, c);
      // lit while the track plays, dark when muted, like a mixer's channel-on button
      this.light('btn', BTN + x, !t || t.mute ? COLOR.off : t.arm ? COLOR.orange : COLOR.white);
    }
    this.light('btn', BTN9, h.hasFill ? COLOR.purple : COLOR.off);
    this.light('btn', CC.play, h.playing ? 0x7f : 0);
    this.light('btn', CC.rec, h.recording ? 0x7f : 0);
    this.light('btn', CC.loop, h.songMode ? 0x7f : 0);
    this.light('btn', CC.scene, h.hasFill ? 0x7f : 0);
    if (!this.sysex) return;
    const part = h.currentPart();
    const t = h.track(h.trackIndex);
    this.text(0x20, 0, ascii(`GRV-8 ${part?.name ?? ''}`, 16));
    this.text(0x20, 1, ascii(`${h.page} T${h.trackIndex + 1} ${t?.name ?? ''}`, 16));
    for (let i = 0; i < 8; i++) {
      const k = h.knob(i);
      this.text(0x15 + i, 0, ascii(`${h.page} T${h.trackIndex + 1}`, 16));
      this.text(0x15 + i, 1, ascii(k?.label || '-', 16));
      this.text(0x15 + i, 2, ascii(k?.text ?? '', 16));
    }
    for (let i = 0; i < 8; i++) {
      const ft = h.track(this.trackBank * 8 + i);
      this.text(FADER + i, 0, ascii(ft ? `${this.trackBank * 8 + i + 1} ${ft.name}` : '-', 16));
      this.text(FADER + i, 1, ascii(ft?.levelText ?? '', 16));
    }
    this.text(FADER + 8, 0, 'MASTER');
    this.text(FADER + 8, 1, `${Math.round(h.masterVolume() * 100)}%`);
  }

  // ---------------------------------------------------------------- input

  onKeys(d) {
    const s = d[0] & 0xf0;
    if (d[0] === 0xfa) { this.host.play(); return; } // the keyboard's own transport, outside DAW mode
    if (d[0] === 0xfc) { this.host.stop(); return; }
    if (s === 0x90 && d[2] > 0) this.host.noteOn(d[1], d[2]);
    else if (s === 0x80 || (s === 0x90 && d[2] === 0)) this.host.noteOff(d[1]);
    else if (s === 0xe0) this.host.setHot('filter', ((d[2] << 7) | d[1]) / 16383);
    else if (s === 0xb0 && d[1] === 1) this.host.setHot('rise', d[2] / 127);
    // some buttons (function, and the transport if DAW mode did not take) report on this port too
    else if (s === 0xb0 && d[1] !== 64) this.onDaw(d);
  }

  onDaw(d) {
    const s = d[0] & 0xf0;
    const ch = d[0] & 0x0f;
    if (s === 0x90 || s === 0x80) { this.onPad(d[1], s === 0x90 && d[2] > 0); return; }
    if (s !== 0xb0) return;
    const [, cc, v] = d;
    if (ch === 6) return; // the keyboard reporting a layout change
    if (ch === 14) { // touch
      if (cc >= KNOB && cc < KNOB + 8 && v === 0) this.host.releaseKnob(cc - KNOB);
      return;
    }
    if (ch === 15 && cc >= KNOB && cc < KNOB + 8) {
      this.host.turnKnob(cc - KNOB, v - 64, this.shift);
      return;
    }
    if (ch === 15 && cc >= FADER && cc < FADER + 9) { this.onFader(cc - FADER, v / 127); return; }
    this.onButton(cc, v > 0);
  }

  onPad(note, down) {
    if (!down) return;
    const h = this.host;
    h.wake();
    if (note >= PAD_TOP && note < PAD_TOP + 8) {
      const pi = this.partBank * 8 + note - PAD_TOP;
      const p = h.part(pi);
      if (!p) return;
      h.cuePart(pi);
      this.flash(h.playing ? 'NEXT' : 'PART', p.name);
    } else if (note >= PAD_BOTTOM && note < PAD_BOTTOM + 8) {
      const ti = this.trackBank * 8 + note - PAD_BOTTOM;
      if (this.shift) h.toggleSolo(ti); else h.selectTrack(ti);
    }
  }

  onFader(i, unit) {
    const h = this.host;
    if (i === 8) {
      if (this.pickup.move('master', unit, h.masterVolume())) h.setMasterVolume(unit);
      else this.flash('MASTER: PICK UP', `MOVE ${unit < h.masterVolume() ? 'UP' : 'DOWN'} TO ${Math.round(h.masterVolume() * 100)}%`);
      return;
    }
    const ti = this.trackBank * 8 + i;
    const t = h.track(ti);
    if (!t) return;
    if (this.pickup.move(`level:${ti}`, unit, t.level)) h.setTrackLevel(ti, unit);
    else this.flash(`${t.name}: PICK UP`, `MOVE ${unit < t.level ? 'UP' : 'DOWN'} TO ${t.levelText}`);
  }

  onButton(cc, down) {
    const h = this.host;
    if (cc === CC.shift) { this.shift = down; return; }
    // hold buttons act on press and release
    if (cc === CC.scene) { if (down) { h.wake(); h.fillDown(); } else h.fillUp(); return; }
    if (cc === CC.func) { if (down) h.stutterDown(); else h.stutterUp(); return; }
    if (!down) return;
    h.wake();
    if (cc >= BTN && cc < BTN + 8) {
      const ti = this.trackBank * 8 + cc - BTN;
      if (this.shift) h.toggleArm(ti); else h.toggleMute(ti);
      return;
    }
    switch (cc) {
      case BTN9: h.cycleFill(); break;
      case CC.up: case CC.down: {
        const banks = Math.max(1, Math.ceil(h.partCount / 8));
        this.partBank = (this.partBank + (cc === CC.down ? 1 : banks - 1)) % banks;
        this.flash('PARTS', `${this.partBank * 8 + 1}-${this.partBank * 8 + 8}`);
        break;
      }
      case CC.left: case CC.right: case CC.leftShift: case CC.rightShift: {
        const banks = Math.max(1, Math.ceil(h.trackCount / 8));
        this.trackBank = (this.trackBank + (cc === CC.right || cc === CC.rightShift ? 1 : banks - 1)) % banks;
        this.pickup.reset();
        this.flash('TRACKS', `${this.trackBank * 8 + 1}-${this.trackBank * 8 + 8}`);
        break;
      }
      case CC.pageUp: h.movePage(-1); break;
      case CC.pageDown: h.movePage(1); break;
      case CC.play: h.play(); break;
      case CC.stop: h.stop(); break;
      case CC.rec: h.toggleRec(); break;
      case CC.loop: h.toggleSong(); break;
      case CC.undo: if (this.shift) h.redo(); else h.undo(); break;
      default: break;
    }
  }
}
