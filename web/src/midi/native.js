// Web MIDI look-alike on top of the native MidiBridge plugin (ipad/ios/App/App/MidiBridge.swift),
// for the Mac and iPad apps, whose web view has no Web MIDI.
//
// The plugin: list() -> { inputs: [{ id, name }], outputs: [{ id, name }] }; send({ id, data, at })
// (at: wall clock ms to play it at, 0 for now);
// events "message" { id, data: number[] } and "devices" (something was plugged in or out).

class NativeInput {
  constructor(id, name) { this.id = id; this.name = name; this.type = 'input'; this.onmidimessage = null; }
}

class NativeOutput {
  constructor(plugin, id, name) { this.plugin = plugin; this.id = id; this.name = name; this.type = 'output'; }
  /** timestamp is performance.now() time, as in Web MIDI. */
  send(data, timestamp = 0) {
    const wait = timestamp - performance.now();
    this.plugin.send({ id: this.id, data: Array.from(data), at: wait > 0 ? Date.now() + wait : 0 })?.catch?.(() => {}); // unplugged meanwhile
  }
}

export async function nativeMidiAccess(plugin) {
  const access = { inputs: new Map(), outputs: new Map(), sysexEnabled: true, onstatechange: null };

  async function refresh() {
    const { inputs = [], outputs = [] } = await plugin.list();
    const keepIn = new Map(inputs.map((p) => [p.id, access.inputs.get(p.id) ?? new NativeInput(p.id, p.name)]));
    const keepOut = new Map(outputs.map((p) => [p.id, access.outputs.get(p.id) ?? new NativeOutput(plugin, p.id, p.name)]));
    access.inputs.clear();
    access.outputs.clear();
    keepIn.forEach((v, k) => access.inputs.set(k, v));
    keepOut.forEach((v, k) => access.outputs.set(k, v));
  }

  await refresh();
  await plugin.addListener('message', ({ id, data }) => {
    access.inputs.get(id)?.onmidimessage?.({ data: Uint8Array.from(data), timeStamp: performance.now() });
  });
  await plugin.addListener('devices', async () => {
    await refresh();
    access.onstatechange?.({});
  });
  return access;
}
