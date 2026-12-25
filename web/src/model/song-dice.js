// DICE for a whole song: a new one from nothing, with a style, tempo, key, sounds, parts, fills and name of
// its own. Trance has a writer of its own (song-trance.js). For the others INFINITY's writer does the notes
// (songs-infinity.js); here it is told what to write, dressed in sounds taken from several kits, and its
// parts are arranged a little differently every time. What comes out is an ordinary song: nothing in it
// goes on changing by itself.

import { buildInfinity } from './songs-infinity.js';
import { buildTrance } from './song-trance.js';
import { BREAK_FILL_MOVES, BUILD_MOVES, FILL_MOVES, GARNISH } from './drum-moves.js';
import { FORMS } from './forms.js';
import { SCALES, seeded } from './gen.js';
import { setMachine } from './project.js';
import { KITS } from './presets.js';

const PLAIN = '.... x... .... x...';
const TWO_STEP = ['x... .... ..x. ....', 'x... .... ..x. ...x'];
// beats that are not four on the floor: [kick, the kick of every fourth bar, drums]
const GARAGE = [
  [...TWO_STEP, { clap: PLAIN, chat: 'x.xo x.x. x.xo x.xx', ohat: '..x. .... ..x. ....' }],
  ['x..x .... ..x. ....', 'x..x .... ..x. .x..', { clap: PLAIN, chat: '..x. x.x. ..xo x.x.', ohat: '.... ..x. .... ..x.' }],
];
const BREAKS = [
  ['x... ...x ..x. ....', 'x... ...x ..x. ..x.', { clap: '.... x..o .o.. x...', chat: 'x.x. x.x. x.x. x.xx', ohat: '.... .... .... ..x.' }],
  ['x.x. .... ..x. ....', 'x.x. .... ..xx ....', { clap: '.... x... .o.. x..o', chat: 'x.x. x.xo x.x. x.xo', ohat: '..x. .... .... ....' }],
  ['x..x ..x. ..x. ....', 'x..x ..x. ..x. x...', { clap: PLAIN, chat: 'xoxo xoxo xoxo xoxx', ohat: '.... ..x. .... ....' }],
];
const JUNGLE = [
  ['x... .... ..x. ....', 'x... .... ..x. x...', { clap: '.... x... .... x...', chat: 'x.x. x.x. x.x. x.x.', ohat: '.... .... .... ..x.' }],
  ['x.x. .... ..x. ....', 'x.x. .... ..xx ....', { clap: '.... x..o .o.. x..o', chat: 'xoxo xoxo xoxo xoxo', ohat: '.... .... .... ....' }],
  ['x... ..x. ..x. ....', 'x... ..x. ..x. ..x.', { clap: '.... x... .o.. x...', chat: 'x.xx x.xx x.xx x.xx', ohat: '..x. .... .... ....' }],
];
const NIGHT = [
  ['x... .... x... ....', 'x... .... x... ..x.', { clap: PLAIN, chat: 'x.x. x.x. x.x. x.x.', ohat: '.... .... .... ..x.' }],
  ['x... ..x. x... ....', 'x... ..x. x... x...', { clap: PLAIN, chat: 'xoxo xoxo xoxo xoxo', ohat: '..x. ..x. ..x. ..x.' }],
];

/**
 * The styles. `from` is the way INFINITY writes that comes closest, `bpm` the range of the tempo. The kits
 * its drums, bass, lead and pad can come from; null leaves the sound INFINITY has for it.
 * `trim` turns a style down that comes out louder than the others.
 */
export const DICE_STYLES = [
  { name: 'HOUSE', from: 'house', bpm: [119, 126], drums: [null, '909', '808', 'garage'], bass: [null, null, 'garage', '909'], lead: [null, null, 'garage', 'digital'], pad: [null, '808', 'umbra-gr'] },
  { name: 'TECHNO', from: 'techno', bpm: [128, 138], drums: [null, 'techno', '909'], bass: [null, 'techno', 'umbra-dark'], lead: [null, 'techno', 'digital', 'umbra-dark'], pad: [null, 'techno', 'digital'] },
  { name: 'ACID', from: 'acid', bpm: [124, 135], drums: [null, 'acid', '909', '808'], bass: [null], lead: [null], pad: [null, 'techno', 'umbra-dark'] },
  { name: 'BODY MUSIC', from: 'ebm', trim: 0.85, bpm: [114, 127], drums: [null, 'synthwave', 'techno'], bass: [null, null, 'synthwave', 'umbra-ii-sync'], lead: [null, 'umbra-ii-sync', 'acid'], pad: [null, 'techno', 'umbra-dark'] },
  { name: 'MELODIC', from: 'melodic', bpm: [120, 126], drums: [null, '909', 'umbra'], bass: [null, 'umbra', 'umbra-ii', 'umbra-ii-grain'], lead: [null, null, 'umbra', 'umbra-ii', 'umbra-ii-grain'], pad: [null, 'umbra', 'umbra-ii', 'umbra-ii-grain'] },
  { name: 'TRANCE', bpm: [134, 140], write: buildTrance }, // the only style with a writer of its own
  { name: 'GARAGE', from: 'house', bpm: [129, 134], swing: 0.3, beats: GARAGE, basses: ['R... .... ..R. ..O.', 'R..R .... ..R. .5..', '..R. .R.. ..R. .O.R'], drums: ['garage'], bass: ['garage', '808', null], lead: ['garage', null, '808'], pad: [null, 'garage'] },
  { name: 'BREAKS', from: 'acid', bpm: [124, 134], beats: BREAKS, drums: ['909', 'digital', null], bass: [null], lead: [null], pad: [null, 'umbra-gr'] },
  { name: 'DRUM & BASS', from: 'melodic', bpm: [170, 175], beats: JUNGLE, basses: ['R... .... ..R. ....', 'R... ..R. .... 5...', 'R..R .... ..R. O...'], snare: true, drums: ['digital', 'garage'], bass: ['umbra-dark', 'umbra', '808'], lead: [null, 'umbra-ii-grain', '808'], pad: ['umbra-gr', 'umbra-ii-grain', 'digital'] },
  { name: 'NIGHT DRIVE', from: 'house', bpm: [98, 112], swing: 0, beats: NIGHT, basses: ['R.R. R.R. R.R. R.O.', 'RRRR RRRR RRRR RROR', 'R.RR R.RR R.RR R.O5'], snare: true, drums: ['synthwave'], bass: ['synthwave', 'umbra-ii'], lead: ['synthwave', 'supersaw', null], pad: ['synthwave', 'umbra-ii'] },
];

const FIRST = ['AMBER', 'BLUE', 'BRASS', 'BROKEN', 'CARBON', 'CHROME', 'COLD', 'COPPER', 'CORAL', 'DEEP', 'DISTANT', 'DOUBLE', 'DRY', 'EARLY', 'ELECTRIC', 'EMPTY', 'FALSE', 'FAST', 'FOREIGN', 'FROZEN', 'GOLDEN', 'GREY', 'HIDDEN', 'HOLLOW', 'INNER', 'IVORY', 'LATE', 'LOST', 'LUCKY', 'LUNAR', 'MAGNETIC', 'MIDNIGHT', 'NARROW', 'NORTH', 'OPEN', 'ORANGE', 'PAPER', 'PLASTIC', 'QUIET', 'RAPID', 'SECOND', 'SECRET', 'SILVER', 'SLOW', 'SOFT', 'SOLAR', 'SOUTH', 'STATIC', 'SUDDEN', 'VACANT', 'VELVET', 'VIOLET', 'WARM', 'WHITE', 'WILD', 'WIRED'];
const SECOND = ['ARCADE', 'ATLAS', 'AVENUE', 'BRIDGE', 'CARGO', 'CIRCUIT', 'COAST', 'COMET', 'CORRIDOR', 'CURRENT', 'DELTA', 'DESERT', 'DISTRICT', 'ECHO', 'ELEVATOR', 'ENGINE', 'FERRY', 'FOUNTAIN', 'GARDEN', 'GHOST', 'HARBOR', 'HORIZON', 'HOTEL', 'ISLAND', 'LANTERN', 'LETTER', 'MACHINE', 'MERIDIAN', 'MIRROR', 'MOTEL', 'MOTION', 'NEEDLE', 'OCEAN', 'ORBIT', 'PALACE', 'PARADE', 'PILOT', 'PLANET', 'RADIO', 'RIVER', 'ROCKET', 'SATELLITE', 'SHADOW', 'SIGNAL', 'STATION', 'STREET', 'SUMMER', 'TEMPLE', 'THEORY', 'TOWER', 'TRAFFIC', 'TUNNEL', 'VALLEY', 'WEATHER', 'WINDOW', 'WINTER'];

const pick = (rng, list) => list[Math.floor(rng() * list.length)];

/** A name of two words that is not in `taken`. */
export function diceName(rng, taken = []) {
  let name;
  for (let i = 0; i < 200; i++) {
    name = `${pick(rng, FIRST)} ${pick(rng, SECOND)}`;
    if (!taken.includes(name)) return name;
  }
  return name;
}

// the eight tracks INFINITY writes, and which sound of a kit each takes
const ROLES = ['kick', 'clap', 'hat', 'ohat', 'perc', 'bass', 'lead', 'pad'];
const [KICK, CLAP, HAT, OHAT, PERC, BASS, LEAD, PAD] = ROLES.keys();

/** The sounds: drums from one kit, bass, lead and pad each from one that suits the style. */
function dress(project, style, rng) {
  const from = (id) => KITS.find((k) => k.id === id)?.sounds;
  const drums = from(pick(rng, style.drums));
  const sounds = { bass: from(pick(rng, style.bass)), lead: from(pick(rng, style.lead)), pad: from(pick(rng, style.pad)) };
  project.tracks.forEach((track, i) => {
    if (style.trim) track.mix.amp *= style.trim;
    let role = ROLES[i];
    if (i === CLAP && style.snare) { role = 'snare'; track.name = 'SNARE'; }
    const sound = (sounds[role] ?? (i <= PERC ? drums : null))?.[role];
    if (!sound) return;
    setMachine(track, sound.machine, sound.params);
    Object.assign(track.mix, { fxDist: 0 }, sound.mix); // the drive was meant for the sound it had
  });
}

/** Who plays in the intro, the break and the outro differs from song to song. */
function arrange(project, rng) {
  const part = (name) => project.parts.find((p) => p.name === name);
  const drop = part('DROP');
  const only = (name, ...tracks) => {
    const p = part(name);
    p.tracks = p.tracks.map((row, ti) => (tracks.includes(ti) ? (row.some(Boolean) ? row : structuredClone(drop.tracks[ti])) : row.map(() => null)));
  };
  only('INTRO', ...pick(rng, [[KICK, HAT, PERC, PAD], [KICK, HAT, PERC], [KICK, HAT, BASS], [PAD, LEAD, HAT], [KICK, OHAT, PERC, LEAD]]));
  only('GROOVE', ...pick(rng, [[KICK, CLAP, HAT, OHAT, PERC, BASS], [KICK, CLAP, HAT, OHAT, PERC, BASS, PAD], [KICK, CLAP, HAT, PERC, BASS]]));
  only('BREAK', ...pick(rng, [[PERC, LEAD, PAD], [LEAD, PAD], [BASS, PAD, PERC], [HAT, LEAD, PAD], [CLAP, PERC, BASS, PAD]]));
  only('OUTRO', ...pick(rng, [[KICK, HAT, PERC, BASS], [KICK, HAT, PERC, PAD], [KICK, CLAP, HAT]]));
}

/** A song by INFINITY's writer, in the clothes of a style. */
function infinitySong(style, { name, bpm, moves, beat, rng }) {
  const project = buildInfinity(Math.floor(rng() * 2 ** 31), null, undefined, {
    name,
    flavor: style.from,
    bpm,
    swing: style.swing,
    kick: beat?.slice(0, 2),
    drums: beat?.[2],
    bass: style.basses && pick(rng, style.basses),
    form: pick(rng, FORMS).id,
    moves,
  });
  dress(project, style, rng);
  arrange(project, rng);

  // the second build goes the other way
  const id = (part) => project.parts.find((p) => p.name === part)?.id;
  const builds = project.song.filter((e) => e.part === id('BUILD'));
  if (builds[1] && id('BUILD 2')) builds[1].part = id('BUILD 2');
  // an ordinary song: nothing changes by itself, and it isn't an episode
  project.key = { root: project.infinity.root, scale: project.tracks[LEAD].gen.scale };
  for (const t of project.tracks) delete t.gen;
  delete project.infinity;
  return project;
}

/** A new song. The same seed (and the same names taken) gives the same song. */
export function diceSong(seed = Math.floor(Math.random() * 2 ** 31), { taken = [], style: wanted = null } = {}) {
  const rng = seeded(seed);
  const style = DICE_STYLES.find((s) => s.name === wanted) ?? pick(rng, DICE_STYLES);
  const beat = style.beats && pick(rng, style.beats);
  const fills = Object.keys(beat ? BREAK_FILL_MOVES : FILL_MOVES);
  const first = pick(rng, fills);
  const garnish = () => Math.floor(rng() * GARNISH.length);
  const name = diceName(rng, taken);
  const bpm = style.bpm[0] + Math.floor(rng() * (style.bpm[1] - style.bpm[0] + 1));
  const moves = { breaks: !!beat, build: pick(rng, Object.keys(BUILD_MOVES)), fills: [[first, garnish()], [pick(rng, fills.filter((f) => f !== first)), garnish()]] };
  const project = style.write ? style.write({ name, bpm, moves, rng }) : infinitySong(style, { name, bpm, moves, beat, rng });
  project.diced = style.name;
  return project;
}

/** "TECHNO · F MINOR · 132 BPM" */
export const diceAbout = (project) => {
  const { root, scale } = project.key;
  return `${project.diced} · ${['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'][root]} ${SCALES[scale][0]} · ${project.bpm} BPM`;
};
