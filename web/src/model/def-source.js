// The SuperCollider source of the built-in SynthDefs, cut out of synthdefs/groovebox.scd so the
// SC view can show what a track plays.

import all from '../../../synthdefs/groovebox.scd?raw';

const SOURCES = {};
{
  const re = /^(?:\/\/[^\n]*\n)*defs\.add\(SynthDef\(\\(\w+),[\s\S]*?^\}\)\);/gm;
  for (const m of all.matchAll(re)) SOURCES[m[1]] = m[0];
  const voice = all.match(/^var penumbra = [\s\S]*?^\};/m)?.[0];
  const oscillators = /^penumbra\.\(\\(gb_u2\w+),[\s\S]*?^\}, .*?\);/gm;
  for (const m of all.matchAll(oscillators)) SOURCES[m[1]] = voice + '\n\n' + m[0];
}

/** The source of a built-in SynthDef as it is in the repository, or null. */
export function defSource(name) { return SOURCES[name] ?? null; }
