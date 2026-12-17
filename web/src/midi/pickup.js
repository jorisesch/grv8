// Pickup (soft takeover) for controls that report where they are, like faders.
//
// A fader and the value it drives can disagree: a song loads, or a knob on the screen moves the
// same value. Instead of jumping to wherever the fader happens to be, the value waits until the
// fader reaches it (comes within `window`, or passes it), and from then on follows the fader.
// It lets go again as soon as something else changes the value.

export class Pickup {
  constructor(window = 0.03) {
    this.window = window;
    this.state = new Map(); // target id -> { caught, prev, wrote }
  }

  /**
   * A control moved to `incoming` (0..1) and its target is at `current` (0..1).
   * Returns true when the target should take the new value.
   */
  move(id, incoming, current) {
    const s = this.state.get(id) ?? { caught: false, prev: null, wrote: null };
    // something else moved the value since the control last wrote it: wait to catch it again
    if (s.caught && (s.wrote == null || Math.abs(current - s.wrote) > 0.002)) s.caught = false;
    if (!s.caught) {
      const near = Math.abs(incoming - current) <= this.window;
      const passed = s.prev != null && (s.prev - current) * (incoming - current) <= 0;
      if (near || passed) s.caught = true;
    }
    s.prev = incoming;
    if (s.caught) s.wrote = incoming;
    this.state.set(id, s);
    return s.caught;
  }

  /** Forget where the controls were, e.g. when the faders move to another bank of tracks. */
  reset() { this.state.clear(); }
}
