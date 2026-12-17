// The SuperCollider source of the built-in SynthDefs, cut out of synthdefs/groovebox.scd so the
// SC view can show what a track plays.

import all from '../../../synthdefs/groovebox.scd?raw';

const SOURCES = {};
{
  const re = /^(?:\/\/[^\n]*\n)*defs\.add\(SynthDef\(\\(\w+),[\s\S]*?^\}\)\);/gm;
  for (const m of all.matchAll(re)) SOURCES[m[1]] = m[0];
}

/** The source of a built-in SynthDef as it is in the repository, or null. */
export function defSource(name) { return SOURCES[name] ?? null; }

/**
 * A copy that compiles on its own: renamed gbx_..., ended with .add, and the shared routing
 * helper written out (without the per-track FX chain and sidechain key, which live in that helper).
 */
export function standaloneCopy(name) {
  const src = SOURCES[name];
  if (!src) return null;
  const fresh = name.replace(/^gb_/, 'gbx_my');
  return src
    .replace(/defs\.add\(SynthDef\(\\\w+,/, `SynthDef(\\${fresh},`)
    .replace(/^\}\)\);$/m, '}).add;')
    .replace(/\bfx\.\(([^()]*(?:\([^()]*\)[^()]*)*)\)/g, '$1')
    .replace(/^(\s*)route\.\((.*), out, rev, dly,[^\n]*\);$/m, (_, ind, sig) => [
      `${ind}sig = Pan2.ar(${sig.trim()}, pan) * amp;`,
      `${ind}Out.ar(out, sig);`,
      `${ind}Out.ar(rev, sig * revSend);`,
      `${ind}Out.ar(dly, sig * dlySend);`,
    ].join('\n'));
}
