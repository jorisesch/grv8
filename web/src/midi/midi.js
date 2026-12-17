// Hooks MIDI controllers up to GRV-8: asks for MIDI, finds a known controller among the ports,
// starts its driver and keeps its lights in step. Plugging in or out is picked up as it happens.

import { requestMidi } from './access.js';
import { DRIVERS } from './drivers/index.js';
import { Host } from './host.js';
import { Pickup } from './pickup.js';

export class Midi {
  constructor(app, drivers = DRIVERS) {
    this.app = app;
    this.drivers = drivers;
    this.host = new Host(app);
    this.pickup = new Pickup();
    this.access = null;
    this.driver = null;
  }

  async start(access = null) {
    if (this.access) return true;
    this.access = access ?? await requestMidi();
    if (!this.access) return false;
    this.access.onstatechange = () => this.scan();
    this.scan();
    this.timer = setInterval(() => { try { this.driver?.refresh(); } catch (e) { console.warn('midi refresh', e); } }, 60);
    globalThis.addEventListener?.('pagehide', () => this.driver?.close());
    return true;
  }

  /** Looks for a known controller; starts or drops a driver when that changes. */
  scan() {
    for (const D of this.drivers) {
      const ports = D.find(this.access);
      if (!ports) continue;
      if (this.driver instanceof D && this.driver.id === ports.input.id) return;
      this.driver?.close();
      this.pickup.reset();
      this.driver = new D(this.host, ports, { sysex: this.access.sysexEnabled !== false, pickup: this.pickup });
      this.driver.open();
      this.app.say(`${D.label} CONNECTED`, false, 2500);
      return;
    }
    if (this.driver) {
      this.host.allNotesOff();
      this.app.say(`${this.driver.constructor.label} UNPLUGGED`, true, 2500);
      this.driver = null;
    }
  }
}
