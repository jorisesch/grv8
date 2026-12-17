// Minimal OSC 1.0 encoder/decoder. Both engines take the same bytes:
// SuperSonic through sendOSC(), the local scsynth through the WebSocket bridge.

const NTP_EPOCH_OFFSET = 2208988800; // seconds from 1900 to 1970

/** Wraps a number so it is sent as a float even when it is whole. */
export class Float { constructor(v) { this.v = v; } }
export const f = (v) => new Float(v);

const enc = new TextEncoder();
const dec = new TextDecoder();

function pad4(n) { return (n + 3) & ~3; }

function strBytes(s) {
  const b = enc.encode(s);
  const out = new Uint8Array(pad4(b.length + 1));
  out.set(b);
  return out;
}

function argInfo(a) {
  if (a instanceof Float) return ['f', a.v];
  if (typeof a === 'number') return Number.isInteger(a) && Math.abs(a) < 2 ** 31 ? ['i', a] : ['f', a];
  if (typeof a === 'string') return ['s', a];
  if (a instanceof Uint8Array || a instanceof ArrayBuffer) return ['b', new Uint8Array(a)];
  if (typeof a === 'boolean') return ['i', a ? 1 : 0];
  throw new Error(`OSC: unsupported argument ${a}`);
}

export function encodeMessage(address, args = []) {
  const parts = [strBytes(address)];
  let tags = ',';
  const data = [];
  for (const a of args) {
    const [t, v] = argInfo(a);
    tags += t;
    if (t === 'i' || t === 'f') {
      const b = new Uint8Array(4);
      const dv = new DataView(b.buffer);
      t === 'i' ? dv.setInt32(0, v) : dv.setFloat32(0, v);
      data.push(b);
    } else if (t === 's') {
      data.push(strBytes(v));
    } else {
      const b = new Uint8Array(4 + pad4(v.length));
      new DataView(b.buffer).setInt32(0, v.length);
      b.set(v, 4);
      data.push(b);
    }
  }
  parts.push(strBytes(tags), ...data);
  return concat(parts);
}

/** time: NTP seconds (float), or 1 / null for "now". */
export function encodeBundle(time, messages) {
  const head = new Uint8Array(16);
  head.set(strBytes('#bundle'));
  const dv = new DataView(head.buffer);
  if (time == null || time === 1) {
    dv.setUint32(8, 0); dv.setUint32(12, 1);
  } else {
    const sec = Math.floor(time);
    dv.setUint32(8, sec >>> 0);
    dv.setUint32(12, Math.floor((time - sec) * 2 ** 32) >>> 0);
  }
  const parts = [head];
  for (const m of messages) {
    const bytes = m instanceof Uint8Array ? m : encodeMessage(m[0], m.slice(1));
    const len = new Uint8Array(4);
    new DataView(len.buffer).setInt32(0, bytes.length);
    parts.push(len, bytes);
  }
  return concat(parts);
}

export function decodeMessage(buf) {
  const b = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  const dv = new DataView(b.buffer, b.byteOffset, b.byteLength);
  let p = 0;
  const readStr = () => {
    let end = p;
    while (end < b.length && b[end] !== 0) end++;
    const s = dec.decode(b.subarray(p, end));
    p = pad4(end + 1);
    return s;
  };
  const address = readStr();
  if (address === '#bundle') return null;
  const tags = p < b.length ? readStr() : ',';
  const out = [address];
  for (const t of tags.slice(1)) {
    if (t === 'i') { out.push(dv.getInt32(p)); p += 4; }
    else if (t === 'f') { out.push(dv.getFloat32(p)); p += 4; }
    else if (t === 's') out.push(readStr());
    else if (t === 'b') { const n = dv.getInt32(p); p += 4; out.push(b.slice(p, p + n)); p += pad4(n); }
  }
  return out;
}

export function ntpFromMs(ms) { return ms / 1000 + NTP_EPOCH_OFFSET; }
export function wallNtp() { return ntpFromMs(performance.timeOrigin + performance.now()); }

function concat(parts) {
  const n = parts.reduce((s, p) => s + p.length, 0);
  const out = new Uint8Array(n);
  let o = 0;
  for (const p of parts) { out.set(p, o); o += p.length; }
  return out;
}
