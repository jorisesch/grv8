// Hooks MIDI controllers up to GRV-8: asks for MIDI, finds a known controller among the ports,
// starts its driver and keeps its lights in step. Plugging in or out is picked up as it happens.

import { requestMidi } from './access.js';
import { DRIVERS } from './drivers/index.js';
import { Host } from './host.js';
import { MidiOut } from './out.js';
import { Pickup } from './pickup.js';

export class Midi {
  constructor(app, drivers = DRIVERS) {
    this.app = app;
    this.drivers = drivers;
    this.host = new Host(app);
    this.out = new MidiOut(); // tracks that play on an external synth
    this.pickup = new Pickup();
    this.access = null;
    this.driver = null;
    // MIDI MONITOR: for the first minute after a controller connects, every message it sends
    // shows on screen (port, bytes), so a test on real hardware tells what actually arrives
    this.monitorUntil = 0;
  }

  /** Shows incoming MIDI on screen for `ms` from now. */
  monitor(ms = 60000) { this.monitorUntil = performance.now() + ms; }

  /** Wraps every input so the monitor sees what comes in, before the driver does. */
  tap() {
    for (const port of this.access.inputs.values()) {
      if (port.grv8Tapped === port.onmidimessage && port.onmidimessage) continue;
      const inner = port.onmidimessage;
      const tapped = (e) => {
        // Channel messages from a connected controller, excluding system traffic.
        if (inner && e.data[0] >= 0x80 && e.data[0] < 0xf0) this.app.listening?.input();
        // the Mac's IAC Driver hands back what MIDI out sends: that is not news
        const echo = !inner && port.name === this.out.port?.name;
        // clock and active sensing come many times a second: not worth showing
        if (!echo && performance.now() < this.monitorUntil && e.data[0] !== 0xf8 && e.data[0] !== 0xfe) {
          const hex = [...e.data].slice(0, 8).map((b) => b.toString(16).padStart(2, '0').toUpperCase()).join(' ');
          this.app.say(`MIDI ${shortName(port.name)}: ${hex}${inner ? '' : ' (NOT LISTENED TO)'}`, false, 2500);
        }
        inner?.(e);
      };
      port.onmidimessage = tapped;
      port.grv8Tapped = tapped;
    }
  }

  async start(access = null) {
    if (this.access) return true;
    this.access = access ?? await requestMidi();
    if (!this.access) return false;
    this.access.onstatechange = () => this.scan();
    this.scan();
    this.timer = setInterval(() => { try { this.driver?.refresh(); } catch (e) { console.warn('midi refresh', e); } }, 60);
    globalThis.addEventListener?.('pagehide', () => { this.driver?.close(); this.out.stop(); });
    return true;
  }

  /** Finds the external synth's output again. A controller's own control port is never offered. */
  scanOut() {
    const had = this.out.port?.name;
    this.out.refresh(this.access, this.drivers.map((D) => D.find(this.access)?.output.id).filter(Boolean));
    const has = this.out.port?.name;
    if (had === has) return;
    this.app.say(has ? `MIDI OUT: ${has}` : `MIDI OUT UNPLUGGED (${had}): ITS TRACKS PLAY THEIR OWN SOUNDS`, !has, 3000);
    this.app.midiOutChanged?.();
  }

  /** Looks for a known controller; starts or drops a driver when that changes. */
  scan() {
    this.scanOut();
    for (const D of this.drivers) {
      const ports = D.find(this.access);
      if (!ports) continue;
      if (this.driver instanceof D && this.driver.id === ports.input.id) return;
      this.driver?.close();
      this.pickup.reset();
      this.driver = new D(this.host, ports, { sysex: this.access.sysexEnabled !== false, pickup: this.pickup });
      this.driver.open();
      this.app.say(`${D.label} CONNECTED (${ports.input.name})`, false, 2500);
      this.monitor();
      this.tap();
      return;
    }
    this.tap();
    if (!this.driver && this.access.inputs.size && !this.listed) {
      // nothing known found: name the ports, so a controller with an unexpected name shows up
      this.listed = true;
      const names = [...this.access.inputs.values()].map((p) => p.name).join(', ');
      this.app.say(`MIDI IN: ${names}`, false, 6000);
    }
    if (this.driver) {
      this.host.allNotesOff();
      this.app.say(`${this.driver.constructor.label} UNPLUGGED`, true, 2500);
      this.driver = null;
    }
  }
}

const shortName = (n) => String(n ?? '').replace(/launchkey\s*(mini\s*)?mk\s*4\s*\d*/i, '').trim() || n;
