// Song forms: arrangements that rebuild the chain from the parts a song
// already has. A form is a list of [role, bars]; each part gets a role from
// its name, so a form works on any song whose parts are named the usual way.

export const ROLES = ['intro', 'groove', 'build', 'drop', 'break', 'outro'];

/** The role a part plays, from its name. FILL parts have none. */
export function roleOf(name) {
  const n = name.toUpperCase();
  if (/FILL/.test(n)) return null;
  if (/INTRO|START/.test(n)) return 'intro';
  if (/OUTRO|END/.test(n)) return 'outro';
  if (/BUILD|RISE/.test(n)) return 'build';
  if (/BREAK|SPACE|BRIDGE/.test(n)) return 'break';
  if (/DROP|PEAK|HOOK|CHORUS|LIFT|ROLL/.test(n)) return 'drop';
  return 'groove';
}

// 'drop2' is the song's second drop part (PEAK next to DROP, ROLL next to
// DROP) and falls back to the first.
export const FORMS = [
  { id: 'classic', name: 'CLASSIC', detail: 'intro, groove, build, drop, break, build, drop',
    plan: [['intro', 4], ['groove', 8], ['build', 1], ['drop', 8], ['break', 4], ['build', 1], ['drop', 8], ['outro', 4]] },
  { id: 'short', name: 'SHORT CUT', detail: 'straight to the drop, twice',
    plan: [['intro', 2], ['build', 1], ['drop', 8], ['break', 2], ['build', 1], ['drop', 8], ['outro', 2]] },
  { id: 'bigbuild', name: 'BIG BUILD', detail: 'longer builds before each drop',
    plan: [['intro', 4], ['groove', 8], ['build', 2], ['drop', 8], ['break', 4], ['build', 4], ['drop', 16], ['outro', 4]] },
  { id: 'double', name: 'DOUBLE DROP', detail: 'each drop moves on to the second drop part',
    plan: [['intro', 4], ['groove', 4], ['build', 1], ['drop', 8], ['drop2', 8], ['break', 4], ['build', 2], ['drop', 8], ['drop2', 8], ['outro', 4]] },
  { id: 'breakdown', name: 'LONG BREAKDOWN', detail: 'an early drop, a long break, one big return',
    plan: [['intro', 4], ['groove', 8], ['drop', 8], ['break', 8], ['build', 2], ['drop', 16], ['outro', 4]] },
  { id: 'journey', name: 'JOURNEY', detail: 'two breaks, the groove returns between drops',
    plan: [['intro', 4], ['groove', 8], ['break', 4], ['build', 1], ['drop', 8], ['groove', 4], ['break', 4], ['build', 2], ['drop', 8], ['drop2', 8], ['outro', 4]] },
  { id: 'djtool', name: 'DJ TOOL', detail: 'long intro and outro for mixing',
    plan: [['intro', 8], ['groove', 16], ['build', 1], ['drop', 16], ['break', 4], ['build', 1], ['drop', 16], ['outro', 8]] },
];

const FALLBACK = { intro: ['groove', 'drop'], groove: ['drop', 'intro'], drop: ['groove'], outro: ['intro', 'groove', 'drop'], build: [], break: [] };

/** Returns the chain ([{ part, repeat }]) of a form for this project. */
export function buildForm(project, formId) {
  const form = FORMS.find((f) => f.id === formId);
  if (!form) throw new Error(`no form called ${formId}`);
  const byRole = Object.fromEntries(ROLES.map((r) => [r, []]));
  for (const part of project.parts) {
    const role = part.id === project.fillPart ? null : roleOf(part.name);
    if (role) byRole[role].push(part);
  }
  const find = (role) => {
    if (role === 'drop2') return byRole.drop[1] ?? find('drop');
    if (byRole[role].length) return byRole[role][0];
    for (const alt of FALLBACK[role]) if (byRole[alt].length) return byRole[alt][0];
    return null;
  };
  const chain = [];
  for (const [role, bars] of form.plan) {
    const part = find(role);
    if (!part) continue; // a song without a build or break just skips it
    const repeat = Math.max(1, Math.round((bars * 16) / part.length));
    const last = chain[chain.length - 1];
    if (last && last.part === part.id) last.repeat += repeat;
    else chain.push({ part: part.id, repeat });
  }
  return chain;
}

/** Length of a chain in bars. */
export function chainBars(project, chain) {
  return chain.reduce((sum, e) => sum + ((project.parts.find((p) => p.id === e.part)?.length ?? 0) * e.repeat) / 16, 0);
}

// ---------------------------------------------------------------- arranging by hand
// The form is project.song: an ordered row of slots, { part, repeat }. A part can sit in several.

/** Puts a part in the form before slot `at` (at the end when `at` is the number of slots). */
export function addSlot(project, partId, at = project.song.length) {
  project.song.splice(at, 0, { part: partId, repeat: 1 });
}

/** Moves slot `from` to the gap before slot `to`, counted before the move. Returns false when it stays put. */
export function moveSlot(project, from, to) {
  if (to === from || to === from + 1 || !project.song[from]) return false;
  const [slot] = project.song.splice(from, 1);
  project.song.splice(to > from ? to - 1 : to, 0, slot);
  return true;
}
