// Extra fills for the built-in songs, by song name. Every song keeps its own FILL part (a FILL
// entry here replaces it, where two songs had the same one) and gets FILL 2 and FILL 3 from here
// (buildSong adds them; a FILL entry also replaces an own FILL that had a melody), so the button under FILL has something to pick from and no two songs
// share the same fill. These are drum fills led by the kick: FILL 2 is the kick against the
// backbeat, FILL 3 the kick with hats or the song's own percussion. No bass, chords or melody:
// a track left out of a fill is silent for that bar.
//
// A value is the part text, or { text, locks, hits } as in the song files.

export const SONG_FILLS = {
  // ------------------------------------------------------------ FESTIVAL
  'FIRST LIGHT': {
    'FILL 2': `
kick: x... x... x.x. xxxx
clap: .... x... .... x...`,
    'FILL 3': `
kick: x... x..x .x.x xxxx
ohat: x.x. x.x. x.x. x.x.`,
  },
  SKYLINE: {
    FILL: `
kick:  x... x... x.x. xxxx
snare: .... x... ...x ....
hat:   x.x. x.x. x.x. x.x.`,
    'FILL 2': `
kick:  x... x... x..x x.xx
snare: .... X... .... X...`,
    'FILL 3': `
kick: x... .x.x x... xxxx
hat:  ..x. ..x. .... ....`,
  },
  STARGATE: {
    FILL: `
kick:  x... x... x.x. ....
clap:  .... x... x.x. xxXX
ohat:  ..x. ..x. ..x. ....`,
    'FILL 2': `
kick: x.x. x... x.xx x.xx
clap: .... x... .... .x.X`,
    'FILL 3': `
kick: x.x. x.x. x.x. xxxx
ohat: ..x. ..x. ..x. ....`,
  },
  'PULSE CODE': {
    FILL: `
kick: x.x. x... x.xx x.xx
clap: .... x... .... x..x
hat:  xxxx xxxx .... ....`,
    'FILL 2': `
kick: xx.x x... xx.x xxxx
clap: .... x... ..x. ...X`,
    'FILL 3': `
kick: x... xxx. x... xxxx
tick: .x.. .x.. .x.. ....
hat:  xxxx xxxx .... ....`,
  },
  SLAPBACK: {
    FILL: `
kick: xx.x x... xx.x xxxx
clap: .... x... .... x...
hat:  ..x. ..x. .... ....`,
    'FILL 2': `
kick: x... x.x. xx.x x.x.
clap: .... x... ...x ....`,
    'FILL 3': `
kick: x..x ..x. x..x x.xx
snap: ..x. .... ..x. ...x
hat:  ..x. ..x. .... ....`,
  },
  'PAPER PLANES': {
    'FILL 2': `
kick:  xx.. .x.. x.x. xxxx
snare: .... x... .... ..xX`,
    'FILL 3': `
kick: x.x. ..x. .x.x xxxx
hat:  x.x. x.x. x.x. x.x.`,
  },
  HAMMERFALL: {
    FILL: `
kick: x.x. xx.. x.x. xx.x
clap: .... x... .... .x.X
hat:  x.x. x.x. x.x. x.x.`,
    'FILL 2': `
kick: x... x.x. x.x. xxxx
clap: .... x... .... x..x`,
    'FILL 3': `
kick: x... x... x.x. x.xx
hat:  ..x. ..x. .... ....`,
  },

  // ------------------------------------------------------------ HOUSE
  'GLASS HOUSE': {
    'FILL 2': `
kick: x..x x..x x..x xxxx
clap: .... x... .... x...`,
    'FILL 3': `
kick: x..x .x.. x.x. xxxx
chat: ..x. ..x. ..x. ....`,
  },
  HALOGEN: {
    'FILL 2': `
kick: x..x ..x. xx.x x.xx
clap: .... X... .... X...`,
    'FILL 3': `
kick: x... x... x... xxxX
shkr: ..x. ..x. ..x. ..x.`,
  },
  MIRAGE: {
    FILL: `
kick:  x... x... x..x ....
clap:  .... x... ...x ..xx
shkr:  xxxx xxxx xx.. xx..`,
    'FILL 2': `
kick: x... x... xx.. xxxx
clap: .... x... .... .x.X`,
    'FILL 3': `
kick: x.x. x.x. xxxx xxxx
chat: xxxx xxxx .... ....`,
  },
  SUNLIT: {
    'FILL 2': `
kick: x..x x... x.xx xxxx
clap: .... x... ..x. ...X`,
    'FILL 3': `
kick: x... ..x. x.x. xxxx
ohat: x.x. x.x. x.x. x.x.`,
  },

  // ------------------------------------------------------------ TRANCE
  'AURORA LINE': {
    'FILL 2': `
kick: x... x... xxxx xxxx
clap: .... x... ...x ....`,
    'FILL 3': `
kick: x... xx.. x.xx xxxX
chat: ..x. ..x. .... ....`,
  },
  'STROBE GARDEN': {
    FILL: `
kick:  x... x... x... x.x.
clap:  .... x... xxxx XXXX
ohat:  ..x. ..x. .... ....`,
    'FILL 2': `
kick: xx.. xx.. xx.x xxxx
clap: .... x... .... ..xX`,
    'FILL 3': `
kick: x.xx x... x.xx xxxx
ohat: ..x. ..x. ..x. ....`,
  },
  'NORTHERN LIGHT': {
    FILL: `
kick: xx.. xx.. xx.x xxxx
clap: .... x... .... .x.X
hat:  xxxx xxxx .... ....`,
    'FILL 2': `
kick: x... x..x .x.x xxxx
clap: .... x... .... x..x`,
    'FILL 3': `
kick: x... x... x..x xxxx
hat:  ..x. ..x. ..x. ..x.`,
  },
  'HIGH TIDE': {
    FILL: `
kick:  x... x..x .x.x xxxx
clap:  .... x... ..x. ...X
shake: ..x. ..x. .... ....`,
    'FILL 2': `
kick: x... .x.x x... xxxx
clap: .... x... .... x...`,
    'FILL 3': `
kick:  x... x... x.x. xxxx
shake: xxxx xxxx .... ....`,
  },
  'GLASS ARROW': {
    FILL: `
kick: x... .x.x x... xxxx
clap: .... x... ...x ....
ohat: ..x. ..x. ..x. ..x.`,
    'FILL 2': `
kick: x.x. x.x. x.x. xxxx
clap: .... X... .... X...`,
    'FILL 3': `
kick: x... x... x..x x.xx
hat:  x.x. x.x. x.x. x.x.`,
  },
  'RED SHIFT': {
    'FILL 2': `
kick:  x... xxx. x... xxxx
snare: .... x... .... .x.X`,
    'FILL 3': `
kick: x.x. x... x.xx x.xx
zap:  ..x. .... ..x. ...x
chat: x.x. x.x. x.x. x.x.`,
  },

  // ------------------------------------------------------------ TECHNO & ACID
  CONCRETE: {
    'FILL 2': `
kick: x..x ..x. x..x x.xx
tom:  ...x ..x. ...x ....`,
    'FILL 3': `
kick: xx.x x... xx.x xxxx
rim:  .x.. .x.. .x.. ....
ohat: ..x. ..x. ..x. ....`,
  },
  'RUST BELT': {
    'FILL 2': `
kick:  x... x... .xxx xxxx
snare: .... x... ...x ....`,
    'FILL 3': `
kick: x... x.x. xx.x x.x.
tom:  ..x. .... ..x. ...x
chat: xxxx xxxx .... ....`,
  },
  'BLACK ICE': {
    FILL: `
kick:  x... x... .... ....
clap:  x.x. x.xx xxxx xxXX
tom:   .... ..x. x.x. xxxx
ride:  .... .... x... x...`,
    'FILL 2': `
kick: x... x... x.x. x.xx
clap: .... x... .... ..xX`,
    'FILL 3': `
kick: x.x. xx.. x.x. xx.x
tom:  .x.. .x.. .x.. ....
ride: ..x. ..x. .... ....`,
  },
  'DEEP FIELD': {
    'FILL 2': `
kick: x..x .x.. x.x. xxxx
rim:  .... ..x. .... ..x.`,
    'FILL 3': `
kick: x... x.x. x.x. xxxx
rim:  ..x. .... ..x. ...x
hiss: ..x. ..x. ..x. ..x.`,
  },
  MONOLITH: {
    FILL: `
kick: x..x .x.. x.x. xxxx
clap: .... x... ..x. ...X
hat:  x.x. x.x. x.x. x.x.`,
    'FILL 2': `
kick: x... x... x... xxxX
clap: .... x... .... x...`,
    'FILL 3': `
kick: x..x x..x x..x xxxx
hat:  ..x. ..x. .... ....`,
  },
  'ACID RAIN': {
    'FILL 2': `
kick: x.x. x.x. xxxx xxxx
clap: .... X... .... X...`,
    'FILL 3': `
kick: x..x ..x. xx.x x.xx
rim:  ..x. .... ..x. ...x
ohat: ..x. ..x. ..x. ....`,
  },
  VOLTAGE: {
    'FILL 2': `
kick: x... ..x. x.x. xxxx
clap: .... x... .... .x.X`,
    'FILL 3': `
kick:    x... x... xx.. xxxx
cowbell: .x.. .x.. .x.. ....
ohat:    xxxx xxxx .... ....`,
  },

  // ------------------------------------------------------------ BODY MUSIC
  'BODY MACHINE': {
    'FILL 2': `
kick:  x... xx.. x.xx xxxX
snare: .... x... ..x. ...X`,
    'FILL 3': `
kick: x..x x... x.xx xxxx
tom:  ..x. .... ..x. ...x
chat: ..x. ..x. .... ....`,
  },
  'IRON LUNG': {
    'FILL 2': `
kick:  x.xx x... x.xx xxxx
snare: .... x... ...x ....`,
    'FILL 3': `
kick:  x... x... xxxx xxxx
clang: .x.. .x.. .x.. ....
chat:  ..x. ..x. ..x. ..x.`,
  },
  'COLD CHAIN': {
    'FILL 2': `
kick:  x... x... x..x xxxx
snare: .... x... .... ..xX`,
    'FILL 3': `
kick: xx.. xx.. xx.x xxxx
tom:  ..x. .... ..x. ...x
hat:  x.x. x.x. x.x. x.x.`,
  },
  'ZERO SECTOR': {
    'FILL 2': `
kick:  x... x... x.x. xxxx
snare: .... x... .... x..x`,
    'FILL 3': `
kick: x... x..x .x.x xxxx
tom:  .x.. .x.. .x.. ....
hat:  ..x. ..x. ..x. ....`,
  },
  SODIUM: {
    'FILL 2': `
kick:  x... ..x. x.x. ..xx
snare: .... x... .... x...`,
    'FILL 3': `
kick: xx.. .x.. x.x. xxxx
tom:  ..x. .... ..x. ...x
chat: xxxx xxxx .... ....`,
  },

  // ------------------------------------------------------------ STEEL AGE
  'KILL SWITCH': {
    'FILL 2': `
kick:  x.x. x... x.xx x.xx
snare: .... X... .... X...`,
    'FILL 3': `
kick:  x.x. x.x. x.x. xxxx
anvil: . c4 . .   . c4 . .   . c4 . .   . . . .
hat:   ..x. ..x. .... ....`,
  },
  'BLACK BOX': {
    'FILL 2': `
kick: x..x ..xx x... xxxx
gate: . . . .   c4 . . .   . . . .   . c4 . c4`,
    'FILL 3': `
kick:  x... ..x. xx.x xxxx
metal: . . c4 .   . . . .   . . c4 .   . . . c4
hat:   ..x. ..x. ..x. ..x.`,
  },
  'STATIC FAITH': {
    'FILL 2': `
kick:  x... x.x. xx.x x.x.
snare: .... x... ..x. ...X`,
    'FILL 3': `
kick:   x..x ..x. x..x x.xx
hammer: . c4 . .   . c4 . .   . c4 . .   . . . .
hat:    x.x. x.x. x.x. x.x.`,
  },
  'HARD CURRENCY': {
    'FILL 2': `
kick:  x.x. xx.. x.x. xx.x
snare: .... x... ...x ....`,
    'FILL 3': `
kick: x... x... .xxx xxxx
tom:  ..x. .... ..x. ...x
hat:  ..x. ..x. ..x. ....`,
  },
  'LAST RITES': {
    'FILL 2': `
kick: x... x.x. x.x. xxxx
gate: . . . .   c4 . . .   . . . .   . . c4 c4`,
    'FILL 3': `
kick: x... x... x.x. x.xx
hat:  ..x. ..x. ..x. ..x.`,
  },

  // ------------------------------------------------------------ ROBOT FUNK
  'VELVET ROPE': {
    FILL: `
kick:  x... x.x. x.x. xxxx
clap:  .... x... .... .x.X
shake: ..x. ..x. .... ....`,
    'FILL 2': `
kick: x..x x..x x..x xxxx
clap: .... x... .... x..x`,
    'FILL 3': `
kick:  x..x .x.. x.x. xxxx
shake: xxxx xxxx .... ....`,
  },
  'CHROME HEART': {
    FILL: `
kick:  x..x ..x. ..x. xxxx
snare: .... x... ..x. ...X
hat:   ..x. ..x. ..x. ..x.`,
    'FILL 2': `
kick:  x... ..x. xx.x xxxx
snare: .... x... .... x...`,
    'FILL 3': `
kick: x... .x.. x.xx ..xx
hat:  x.x. x.x. x.x. x.x.`,
  },
  'NEON STATIC': {
    'FILL 2': `
kick:  x... ..x. x... xxxx
snare: .... X... .... X...`,
    'FILL 3': `
kick: x... x..x ..xx x.xx
tom:  ..x. .... ..x. ...x
chat: x.x. x.x. x.x. x.x.`,
  },

  // ------------------------------------------------------------ LONG FORM
  'LONG EXPOSURE': {
    FILL: `
kick: x... x... xx.. xxxx
clap: .... x... .... ..xX
ohat: ..x. ..x. ..x. ....`,
    'FILL 2': `
kick: x..x x... x.xx xxxx
clap: .... x... .... .x.X`,
    'FILL 3': `
kick: x... ..x. x.x. xxxx
chat: ..x. ..x. ..x. ....`,
  },
  'GRID FAULT': {
    FILL: `
kick: x..x x... x.xx xxxx
clap: .... x... .... x..x
hat:  xxxx xxxx .... ....`,
    'FILL 2': `
kick: x... x... xxxx xxxx
clap: .... x... ..x. ...X`,
    'FILL 3': `
kick: x... xx.. x.xx xxxX
perc: ..x. .... ..x. ...x
hat:  xxxx xxxx .... ....`,
  },
  'TIDAL LOCK': {
    FILL: `
kick:  x... x... xxxx xxxx
clap:  .... x... .... x...
shake: ..x. ..x. .... ....`,
    'FILL 2': `
kick: xx.. xx.. xx.x xxxx
clap: .... x... ...x ....`,
    'FILL 3': `
kick: x.xx x... x.xx xxxx
hat:  xxxx xxxx .... ....`,
  },

  // ------------------------------------------------------------ MASKED BALL
  MASQUERADE: {
    FILL: `
kick: xx.. xx.. xx.x xxxx
clap: .... X... .... X...
ohat: ..x. ..x. ..x. ..x.`,
    'FILL 2': `
kick: x... x..x .x.x xxxx
clap: .... x... .... ..xX`,
    'FILL 3': `
kick: x... x... x..x xxxx
ohat: x.x. x.x. x.x. x.x.`,
  },
  'VIOLET HOUR': {
    FILL: `
kick: x... x..x .x.x xxxx
clap: .... x... .... .x.X
ohat: x.x. x.x. x.x. x.x.`,
    'FILL 2': `
kick: x... .x.x x... xxxx
clap: .... x... .... x..x`,
    'FILL 3': `
kick: x... x... x.x. xxxx
ohat: ..x. ..x. .... ....`,
  },
  TRICKSTER: {
    FILL: `
kick: x... .x.x x... xxxx
clap: .... x... ..x. ...X
hat:  ..x. ..x. ..x. ....`,
    'FILL 2': `
kick: x.x. x.x. x.x. xxxx
clap: .... x... .... x...`,
    'FILL 3': `
kick: x... x... x..x x.xx
tom:  ..x. .... ..x. ...x
hat:  ..x. ..x. ..x. ....`,
  },

  // ------------------------------------------------------------ SYNTH NOIR
  'HOLLOW SAINT': {
    'FILL 2': `
kick:  x..x .... x.x. x.xx
snare: .... X... .... X...`,
    'FILL 3': `
kick:  x... ..xx ..x. x.xx
clang: .x.. .x.. .x.. ....
hat:   xxxx xxxx .... ....`,
  },
  'TIN GOSPEL': {
    'FILL 2': `
kick:  x..x ..xx x... xxxx
snare: .... x... .... .x.X`,
    'FILL 3': `
kick:  x... ..x. xx.x xxxx
clang: ..x. .... ..x. ...x
hat:   ..x. ..x. .... ....`,
  },
  'PALE MACHINE': {
    'FILL 2': `
kick:  x... x... .xxx xxxx
snare: .... x... ..x. ...X`,
    'FILL 3': `
kick:  x... x.x. xx.x x.x.
clang: .x.. .x.. .x.. ....
hat:   ..x. ..x. ..x. ..x.`,
  },

  // ------------------------------------------------------------ WHITE ISLE
  TERRACE: {
    FILL: `
kick: x... x... .xxx xxxx
clap: .... x... .... x...
ohat: x.x. x.x. x.x. x.x.`,
    'FILL 2': `
kick: x... x... x.x. x.xx
clap: .... x... ...x ....`,
    'FILL 3': `
kick: x.x. xx.. x.x. xx.x
ohat: ..x. ..x. .... ....`,
  },
  BLACKOUT: {
    'FILL 2': `
kick: x..x .x.. x.x. xxxx
clap: .... x... .... ..xX`,
    'FILL 3': `
kick: x... x.x. x.x. xxxx
tom:  .x.. .x.. .x.. ....
ohat: ..x. ..x. ..x. ....`,
  },
  'SEVEN AM': {
    'FILL 2': `
kick: x... x... x... xxxX
clap: .... x... .... x..x`,
    'FILL 3': `
kick:  x..x x..x x..x xxxx
conga: ..x. .... ..x. ...x
shkr:  xxxx xxxx .... ....`,
  },
  'BACK DOOR': {
    'FILL 2': `
kick: x.x. x.x. xxxx xxxx
clap: .... x... .... x...`,
    'FILL 3': `
kick: x..x ..x. xx.x x.xx
tom:  .x.. .x.. .x.. ....
shkr: ..x. ..x. .... ....`,
  },

  // ------------------------------------------------------------ CLIFF EDGE
  'CLIFF LINE': {
    FILL: `
kick:   x.x. x.x. xxxx xxxx
clap:   .... x... ...x ....
shaker: ..x. ..x. ..x. ..x.`,
    'FILL 2': `
kick: x... ..x. x.x. xxxx
clap: .... X... .... X...`,
    'FILL 3': `
kick:   x... x... xx.. xxxx
shaker: x.x. x.x. x.x. x.x.`,
  },
  'HIGH PULPIT': {
    FILL: `
kick: x... ..x. x.x. xxxx
clap: .... x... .... ..xX
ohat: x.x. x.x. x.x. x.x.`,
    'FILL 2': `
kick: x... xx.. x.xx xxxX
clap: .... x... .... .x.X`,
    'FILL 3': `
kick: x..x x... x.xx xxxx
chat: ..x. ..x. .... ....`,
  },
  'FJORD GLASS': {
    FILL: `
kick:   x... xx.. x.xx xxxX
rim:    .... .... ..x. .x.x
shaker: ..x. ..x. ..x. ....`,
    'FILL 2': `
kick: x.xx x... x.xx xxxx
rim:  .... ..x. .... ..x.`,
    'FILL 3': `
kick:   x... x... xxxx xxxx
toms:   ..x. .... ..x. ...x
shaker: ..x. ..x. ..x. ....`,
  },
  'MIDNIGHT SUN': {
    FILL: `
kick: x.xx x... x.xx xxxx
clap: .... x... .... x...
hat:  xxxx xxxx .... ....`,
    'FILL 2': `
kick: x... x... x..x xxxx
clap: .... x... ...x ....`,
    'FILL 3': `
kick: xx.. xx.. xx.x xxxx
perc: .x.. .x.. .x.. ....
hat:  xxxx xxxx .... ....`,
  },

  // ------------------------------------------------------------ ST BARTHS
  'SALT LINEN': {
    FILL: `
kick:   x... x... x..x xxxx
conga:  .... .... ..x. .x.x
shaker: ..x. ..x. .... ....`,
    'FILL 2': `
kick:  x... x... x.x. xxxx
conga: .... ..x. .... ..x.`,
    'FILL 3': `
kick:   x... x..x .x.x xxxx
clave:  ..x. .... ..x. ...x
shaker: ..x. ..x. .... ....`,
  },
  SUNDOWNER: {
    FILL: `
kick:   x... x... x.x. xxxx
clap:   .... x... .... .x.X
shaker: ..x. ..x. ..x. ..x.`,
    'FILL 2': `
kick: x... x... x..x x.xx
clap: .... x... .... x..x`,
    'FILL 3': `
kick:   x... .x.x x... xxxx
toms:   .x.. .x.. .x.. ....
shaker: ..x. ..x. ..x. ..x.`,
  },
  'PALM SHADOW': {
    FILL: `
kick: x... x... x..x x.xx
clap: .... x... ..x. ...X
hat:  x.x. x.x. x.x. x.x.`,
    'FILL 2': `
kick: x.x. x... x.xx x.xx
clap: .... x... .... x...`,
    'FILL 3': `
kick:  x.x. x.x. x.x. xxxx
bongo: ..x. .... ..x. ...x
hat:   x.x. x.x. x.x. x.x.`,
  },

  // ------------------------------------------------------------ BASS & BREAKS
  'NIGHT BUS': {
    'FILL 2': `
kick:  x.x. ..x. .x.x xxxx
snare: .... x... .... x..x`,
    'FILL 3': `
kick: x... ..xx ..x. x.xx
ghst: .x.. .x.. .x.. ....
ride: ..x. ..x. ..x. ....`,
  },
  AFTERBURN: {
    'FILL 2': `
kick:  x.x. .... xx.x x.xx
snare: .... x... .... x...`,
    'FILL 3': `
kick: x... ..x. xx.x xxxx
hat:  ..x. ..x. ..x. ..x.`,
  },
  OVERPASS: {
    'FILL 2': `
kick:  x..x ..x. ..x. xxxx
ghost: .... x... ..x. ...X`,
    'FILL 3': `
kick: x... ..x. x... xxxx
chat: xxxx xxxx .... ....`,
  },
  'LOW TIDE': {
    'FILL 2': `
kick:  xx.. ..x. x..x xxxx
snare: .... x... ...x ....`,
    'FILL 3': `
kick: x.x. ...x x... xxxx
shkr: x.x. x.x. x.x. x.x.`,
  },
  'KITE STRING': {
    'FILL 2': `
kick:  x... ..x. x.x. ..xx
snare: .... x... ..x. ...X`,
    'FILL 3': `
kick: x.x. ..x. .x.x xxxx
rim:  .x.. .x.. .x.. ....
chat: x.x. x.x. x.x. x.x.`,
  },
  'LOW ORBIT': {
    FILL: `
kick:  x..x ..xx x... xxxx
snare: .... x... .... .x.X
hat:   ..x. ..x. ..x. ....`,
    'FILL 2': `
kick:  x... ..xx ..x. x.xx
snare: .... x... .... x..x`,
    'FILL 3': `
kick: x.x. .... xx.x x.xx
hat:  ..x. ..x. ..x. ....`,
  },
};
