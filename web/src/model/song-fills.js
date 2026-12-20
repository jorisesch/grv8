// Extra fills for the built-in songs, by song name. Every song keeps its own FILL part (a FILL
// entry here replaces it, where two songs had the same one) and gets FILL 2 and FILL 3 from here (buildSong adds them), so the button under FILL has something to
// pick from and no two songs share the same fill. Each one is a single bar in the song's own key
// and style: a stop, a run on the song's own percussion, a bass or lead pickup, a kick drop...
// A track left out of a fill is silent for that bar.
//
// A value is the part text, or { text, locks, hits } as in the song files.

export const SONG_FILLS = {
  // ------------------------------------------------------------ FESTIVAL
  'FIRST LIGHT': {
    'FILL 2': `
kick:  x... x... .... ....
clap:  .... x... .... ..xX
bass:  . . . .   . . . .   a1 a1 c2 c2   e2 e2 a2! a2!
stab:  a3+c4+e4! . . .   . . . .   . . . .   . . . .`,
    'FILL 3': `
ohat:  ..x. ..x. ..x. ..x.
chat:  xxxx xxxx x.x. x.x.
sweep: x___ ____ ____ ____
pad:   a3+c4+e4 _ _ _   _ _ _ _   _ _ _ _   . . . .`,
  },
  SKYLINE: {
    'FILL 2': `
kick:  x..x ..x. x..x ..x.
snare: .... .... x.x. xxxX
lead:  f5 . . f5   . . g#5 .   c6! _ _ _   . . . .`,
    'FILL 3': `
kick:  x... .... .... ....
hat:   ..x. ..x. ..x. ....
bass:  f1 _ _ _   . . . .   f1 f1 f1 f1   g#1 g#1 c2! c2!
sweep: ....  x___ ____ ____`,
  },
  STARGATE: {
    FILL: `
kick:  x... x... x... ....
clap:  .... x... x.x. xxXX
ohat:  ..x. ..x. ..x. ....
lead:  . . . .   . . . .   f5 . a5 .   c6! . . .`,
    'FILL 2': `
kick:  x... x... .... ....
ohat:  ..x. ..x. .... ....
keys:  . . . .   . . . .   f5 a5 c6 f6   a6! . . .
clap:  .... x... .... ..x.`,
    'FILL 3': `
kick:  x... .x.. x... .x.x
clap:  .... x... .... xxxX
bass:  f1 . . f1   . f2' . .   g1 . . g1   a1 a1 c2! c2`,
  },
  'PULSE CODE': {
    'FILL 2': `
kick:  x... x... x... x...
tick:  x.xx x.xx xxxx xxXX
bass:  g1 . g2! .   g1 . g2! .   g1 g2 g1 g2   a#2! a#2 d3! d3`,
    'FILL 3': `
kick:  x... .... x... ....
clap:  .... x... .... x.x.
hook:  g4 . . g4   . . a#4 .   d5! _ _ .   c5 a#4 g4 .`,
  },
  SLAPBACK: {
    'FILL 2': `
kick:  x... x... .... x...
snap:  ..x. ..x. x.x. ..xx
bass:  . . g1 .   g2 . g1 .   a#1 . c2 .   d2! . . .`,
    'FILL 3': `
kick:  x... .... .... ....
clap:  .... x... .... ....
chop:  g4 . g4 .   a#4 . g4 .   d5! . c5 .   a#4 g4 . .
hat:   .... .... xxxx xxxx`,
  },
  'PAPER PLANES': {
    'FILL 2': `
kick:  x... .... x.x. ....
snare: .... x... .... x.xX
arp:   d#5 g5 a#5 d#6   g5 a#5 d#6 g6   a#5 d#6 g6 a#6!   . . . .`,
    'FILL 3': `
kick:  x... .... .... x...
snare: .... x... ..x. ....
hat:   xx.x xx.x xxxx ....
chord: d#4+g4+a#4! . . d#4+g4+a#4   . . . .   c4+d#4+g4! _ _ _   . . . .`,
  },
  HAMMERFALL: {
    'FILL 2': `
kick:  xx.. xx.. xx.. xxxx
clap:  .... x... .... x...
saws:  e4+g4+b4! . . .   e4+g4+b4! . . .   e4+g4+b4! . e4+g4+b4! .   . . . .`,
    'FILL 3': `
kick:  x... .... .... ....
hat:   x.x. x.x. xxxx xxxx
lead:  e5 . g5 .   b5 . e6 .   g6! _ _ _   . . . .
sweep: x___ ____ ____ ____`,
  },

  // ------------------------------------------------------------ HOUSE
  'GLASS HOUSE': {
    'FILL 2': `
kick:  x... x... .... ....
chat:  ..x. ..x. ..x. ....
arp:   d5 f5 a5 d6   f5 a5 d6 f6   a5! . . .   . . . .
clap:  .... x... .... ..x.`,
    'FILL 3': `
kick:  x... ..x. .... x...
shkr:  xxxx xxxx xxXx xxXx
bass:  d2 . . d2   . . f2 .   a2 . . a2   . c3! . .`,
  },
  HALOGEN: {
    'FILL 2': `
kick:  x... x... x... ....
shkr:  xxxx xxxx .... ....
pluck: a4 c5 e5 a5   c5 e5 a5 c6   e5! . . .   . . . .`,
    'FILL 3': `
kick:  x... .... .... ..x.
clap:  .... x... .... x...
lead:  a4 _ _ .   c5 _ _ .   e5 _ g5 _   a5! _ . .
chat:  ..x. ..x. ..x. ..x.`,
  },
  MIRAGE: {
    FILL: `
kick:  x... x... x... ....
clap:  .... x... ...x ..xx
shkr:  xxxx xxxx xx.. xx..
vox:   . . . .   . . . .   d5 _ f5 _   . . . .`,
    'FILL 2': `
kick:  x... .... x... ....
clap:  .... x... .... x..x
keys:  d4+f4+a4 . . d4+f4+a4   . . . .   c4+e4+g4 . . c4+e4+g4   . . . .`,
    'FILL 3': `
shkr:  xxxx xxxx xxxx xxxx
chat:  ..x. ..x. ..xx ..xx
bass:  d2 . . .   . . d2 .   . a1 . c2   . d2! . .`,
  },
  SUNLIT: {
    'FILL 2': `
kick:  x... x... .... ....
clap:  .... x... .... ....
piano: f4+a4+c5! . . f4+a4+c5   . . g4+a#4+d5 .   . a4+c5+e5! . .   . . . .`,
    'FILL 3': `
kick:  x..x ..x. x... ....
ohat:  ..x. ..x. ..x. xxxx
hook:  c5 . d5 .   f5 . a5 .   c6! _ _ _   . . . .`,
  },

  // ------------------------------------------------------------ TRANCE
  'AURORA LINE': {
    'FILL 2': `
kick:  x... x... x... x...
clap:  .... x... .... x.xx
arp:   f#5 c#5 a4 f#4   a4 c#5 f#5 a5   c#6 a5 f#5 c#5   f#6! . . .`,
    'FILL 3': `
kick:  x... .... .... ....
ohat:  ..x. ..x. ..x. ..x.
bass:  . . . .   f#1 f#1 f#1 f#1   a1 a1 a1 a1   c#2! c#2 c#2! c#2
pad:   f#3+a3+c#4 _ _ _   _ _ _ _   . . . .   . . . .`,
  },
  'STROBE GARDEN': {
    FILL: `
kick:  x... x... x... ....
clap:  .... x... xxxx XXXX
ohat:  ..x. ..x. .... ....
bass:  . c2 c2 c2   . c2 c2 c2   . . . .   . . . .`,
    'FILL 2': `
kick:  x... x... .... ....
gate:  c4+d#4+g4 . c4+d#4+g4 .   c4+d#4+g4 . c4+d#4+g4 .   c4+d#4+g4 c4+d#4+g4 c4+d#4+g4 c4+d#4+g4   . . . .
clap:  .... x... .... ..xX`,
    'FILL 3': `
kick:  x... x... x.x. x.x.
ohat:  ..x. ..x. .... ....
lead:  g5 _ . g5   _ . d#5 _   g5 _ c6! _   _ _ . .`,
  },
  'NORTHERN LIGHT': {
    'FILL 2': `
kick:  x... x... x... ....
hat:   ..x. ..x. xxxx xxxx
bass:  . a1 a1 a1   . a1 a1 a1   c2 c2 e2 e2   a2! . . .`,
    'FILL 3': `
kick:  x... .... .... ....
clap:  .... x... .... ....
gate:  a3+c4+e4 . . a3+c4+e4   . . a3+c4+e4 .   . a3+c4+e4 . a3+c4+e4   a3+c4+e4! . . .
lead:  . . . .   . . . .   e5 _ a5 _   c6! _ . .`,
  },
  'HIGH TIDE': {
    'FILL 2': `
kick:  x... x... .... x...
shake: xxxx xxxx xxxx ....
lead:  b4 . d5 .   f#5 . b5 .   a5! _ f#5 _   . . . .`,
    'FILL 3': `
kick:  x... .... x... ....
clap:  .... x... ..x. ..xx
bass:  . b1 b1 b1   . . . .   . b1 b1 b1   d2 d2 f#2! f#2
hat:   ..x. ..x. ..x. ....`,
  },
  'GLASS ARROW': {
    'FILL 2': `
kick:  x... x... x... x...
ohat:  ..x. ..x. ..x. ..x.
acid:  f#2 f#3! f#2 f#2   a2 f#3! f#2 e3   f#3! f#3 a3! a3   c#4! c#4! . .`,
    'FILL 3': `
kick:  x.x. .... x.x. ....
clap:  .... x... .... x...
stab:  f#3+a3+c#4! . . .   . . . .   f#3+a3+c#4! . . f#3+a3+c#4   . . . .
sweep: .... .... x___ ____`,
  },
  'RED SHIFT': {
    'FILL 2': `
kick:  x... x... x... ....
zap:   ..x. ..x. ..x. xxxx
bass:  . e1 e1 e1   . e1 e1 e1   . g1 g1 g1   b1! b1 b1! b1`,
    'FILL 3': `
kick:  x... .... .... ....
snare: .... x... .... ..xx
acid:  e3 e4! e3 e3   g3 e4! e3 d4   e4! _ b3 _   e4! . . .
alien: . . . .   . . . .   e5 _ _ _   _ _ . .`,
  },

  // ------------------------------------------------------------ TECHNO & ACID
  CONCRETE: {
    'FILL 2': `
kick:  x... x... x... ....
tom:   ..x. ..xx .x.x xxxx
rumble: . d1 d1' .   . d1 d1' .   . d1 d1 d1   f1! . . .`,
    'FILL 3': `
chat:  xxxx xxxx xxxx xxxx
rim:   ..x. ..x. ..x. x.xx
chord: . . . d4+f4+a4   . . . .   . . . d#4+g4+a#4'   . . . .
sweep: x___ ____ ____ ____`,
  },
  'RUST BELT': {
    'FILL 2': `
kick:  x... x... .... x.x.
anvil: x... ..x. x.x. ....
tom:   .... .... ..xx xxxx
bass:  c1 c1 . c1   c1 . c1 c1   . . . .   d#1! d#1 . .`,
    'FILL 3': `
kick:  x..x ..x. x..x ..x.
snare: .... x... .... xxXX
siren: c5 _ _ _   d#5 _ _ _   g5 _ _ _   c6! _ . .`,
  },
  'BLACK ICE': {
    FILL: `
kick:  x... x... .... ....
clap:  x.x. x.xx xxxx xxXX
tom:   .... ..x. x.x. xxxx
ride:  .... .... x... x...`,
    'FILL 2': `
kick:  x... x... x... x...
ride:  x.x. x.x. xxxx ....
bass:  . . f1 .   . f1 . f1'   . f1 g#1 f1   c2! . . .`,
    'FILL 3': `
kick:  x... .... .... ....
tom:   x..x ..x. .x.x x.xx
clap:  .... x... .... ...X
drone: f3+g#3+c4 _ _ _   _ _ _ _   . . . .   . . . .`,
  },
  'DEEP FIELD': {
    'FILL 2': `
kick:  x... x... .... ....
ohat:  ..x. ..x. ..x. ..x.
chord: g3+a#3+d4 . . .   . . g3+a#3+d4' .   . . . g3+a#3+d4   . . . .`,
    'FILL 3': `
kick:  x... .... x... ....
rim:   .x.. .x.x ..x. .xxx
bass:  g1 . . .   . . g1 .   . a#1 . .   d2' . g1 .
hiss:  x... .... x... ....`,
  },
  MONOLITH: {
    'FILL 2': `
kick:  x... x... .... ....
hat:   ..x. ..x. ..x. ..x.
arp:   d4 f4 a4 d5   f4 a4 d5 f5   a4 d5 f5 a5   d6! . . .`,
    'FILL 3': `
kick:  x... x... x... x...
clap:  .... x... .... x.xx
bass:  d1 . d1 d1'   . d1 d1 .   f1 . f1 f1'   a1! a1 . .
sweep: .... .... x___ ____`,
  },
  'ACID RAIN': {
    'FILL 2': {
      text: `
kick:  x... x... x... ....
ohat:  ..x. ..x. ..x. ....
acid:  a1 a2! a1 a2   a1 c3! a1 a2   a2! a2 c3! c3   e3! e3! a3! .`,
      locks: { acid: { cutoff: 1200, res: 0.9 } },
    },
    'FILL 3': `
kick:  x... .... .... ....
rim:   ..x. .x.x x.x. xxxx
clap:  .... x... .... ..xX
stab:  a3+c4+e4! . . .   . . . .   . . . .   . . . .`,
  },
  VOLTAGE: {
    'FILL 2': `
kick:  x... x... x... x...
cowbell: ..x. x..x ..x. x.xx
acid:  g1 g2! g1 a#1   g1 g2! f2 g1   g2! _ a#2! _   d3! _ . .`,
    'FILL 3': `
kick:  x... .... x.x. ....
clap:  .... x... .... x.x.
ohat:  ..x. ..x. ..x. ..x.
organ: g3+a#3+d4 . . g3+a#3+d4   . . . .   g3+a#3+d4 . g3+a#3+d4 .   . . . .`,
  },

  // ------------------------------------------------------------ BASS & BREAKS
  'NIGHT BUS': {
    'FILL 2': `
kick:  x... .... ..x. ....
snare: .... x... .... x.xx
ghst:  ..x. .x.. x..x .x..
reese: e1 _ _ _   . . . .   g1 _ _ .   b1! _ . .`,
    'FILL 3': `
kick:  x... ..x. .... ....
ride:  x.x. x.x. x.x. xxxx
snare: .... x... ..x. ..x.
stab:  . . . .   . . e4+g4+b4 .   . . . .   e4+g4+b4! . . .`,
  },
  'LOW TIDE': {
    'FILL 2': `
kick:  x... ...x ..x. ....
snare: .... x... .... x..x
bass:  c2 _ . .   . . c3' .   d#2 . g2 .   c3! . . .`,
    'FILL 3': `
kick:  x... .... .... x...
shkr:  xxxx xxxx xx.x xx.x
pluck: c5 . d#5 .   g5 . c6 .   a#5 . g5 .   d#5 . . .
snare: .... x... .... ....`,
  },
  'KITE STRING': {
    'FILL 2': `
kick:  x... ..x. ..x. ....
snare: .... x... .... x.x.
chop:  f4+g#4+c5 . . f4+g#4+c5   . . . .   d#4+g4+a#4 . . d#4+g4+a#4   . . . .`,
    'FILL 3': `
kick:  x... .... x..x ....
rim:   .x.x ..x. .x.x .xxx
bass:  f1 . . f2'   . . g#1 .   . c2 . d#2   f2! . . .`,
  },
  OVERPASS: {
    'FILL 2': `
kick:  x... ..x. .... ..x.
snare: .... x... .x.. x...
ghost: ..o. .o.o o.oo .ooo
keys:  e4 g4 b4 e5   . . . .   d5 b4 g4 e4   . . . .`,
    'FILL 3': `
kick:  x... .... ..x. ....
snare: .... x... .... xxxX
sub:   e1 _ _ .   . . e1 .   g1 _ _ .   . . . .
lead:  . . . .   . . . .   b4 _ e5 _   g5! _ . .`,
  },
  'LOW ORBIT': {
    'FILL 2': `
kick:  x... .... x... ....
snare: .... x... .... x.xx
wob:   f1 _ _ _   . . f1 _   g#1 _ _ _   c2! _ . .`,
    'FILL 3': `
kick:  x... .... .... x.x.
snare: .... x... .... ....
hat:   x.x. x.x. xxxx xxxx
growl: c3 c3 . c3   . g#2 . .   f2 f2 . f2   . c3! _ .`,
  },
  AFTERBURN: {
    'FILL 2': `
kick:  x... ..x. ..x. ....
snare: .... x... .... x.x.
arp:   a4 c5 e5 a5   c5 e5 a5 c6   e5 a5 c6 e6!   . . . .`,
    'FILL 3': `
kick:  x... .... .x.. ....
snare: .... x..x .... xxXX
reese: a1 _ _ _   _ _ . .   c2 _ _ _   e2! _ . .`,
  },

  // ------------------------------------------------------------ BODY MUSIC
  'BODY MACHINE': {
    'FILL 2': `
kick:  x... x... x.x. x.x.
metal: ..x. ..x. ..x. ..xx
seq:   e1 e1 e2 e1   e1 e1 e2 e1   g1 g1 g2 g1   b1! b1 b2! b1`,
    'FILL 3': `
kick:  x... .... x... ....
snare: .... x... .... x...
tom:   ..x. .x.x ..x. .xxx
shout: e4+g4+b4! . . .   . . . .   e4+g4+b4! . . .   . . . .`,
  },
  'IRON LUNG': {
    'FILL 2': `
kick:  x... x... .... ....
clang: x.x. ..x. x.xx x.x.
bass:  a1 . a1 a1   . a1 a1 .   c2 . c2 c2   e2! . . .`,
    'FILL 3': `
kick:  x... .... x.x. ....
snare: .... x... .... x.xX
hit:   a3+c4+e4! . . .   . . . .   a3+c4+e4! . . a3+c4+e4   . . . .
bell:  . . e5 .   c5 . a4 .   . . . .   . . . .`,
  },
  SODIUM: {
    'FILL 2': `
kick:  x... ..x. x... ..x.
cowbell: x.xx .x.x x.xx .xxx
bass:  b1 . b1 b2!   . b1 . .   d2 . d2 d3!   f#2! . . .`,
    'FILL 3': `
kick:  x... .... .... ....
snare: .... x... .... x..x
robot: b4 . . b4   . . d5 .   f#5 . e5 .   b5! _ . .
tom:   .... .... x.x. .x.x`,
  },
  'COLD CHAIN': {
    'FILL 2': `
kick:  x... x... x... x...
metal: x..x ..x. x..x .xxx
seq:   a1 a1 a2 a1   c2 c2 c3 c2   e2 e2 e3 e2   a2! a2 . .`,
    'FILL 3': `
kick:  x... .... .... x...
snare: .... x... x... ....
bark:  a3 . a3 .   c4 _ . .   a3 . a3 .   e4! _ . .
tom:   .... ..x. .... ..xx`,
  },
  'ZERO SECTOR': {
    'FILL 2': `
kick:  x... x... .... ....
snare: .... x... .... xxxX
alarm: a4 . a4 .   a4 . a4 .   d5 d5 d5 d5   f5! . . .`,
    'FILL 3': `
kick:  x.x. .... x.x. ....
tom:   ..x. .x.x ..x. xx.x
seq:   d1 d2 d1 d1   . . . .   f1 f2 f1 f1   a1! a2 . .
voice: . . . .   d4 _ . .   . . . .   . . f4 .`,
  },

  // ------------------------------------------------------------ ROBOT FUNK
  'NEON STATIC': {
    'FILL 2': `
kick:  x... .... x... ....
snare: .... x... .... x...
tom:   .... ..x. .x.x .xxx
arp:   a4 c5 e5 a5   e5 c5 a4 e4   a4 c5 e5 a5   c6! . . .`,
    'FILL 3': `
kick:  x... .... .... ....
snare: .... x... .... x.xx
bass:  a1 . a1 .   a1 . a1 a1'   c2 . c2 .   e2! . g2! .
lead:  . . . .   . . . .   e5 _ g5 _   a5! _ . .`,
  },
  'VELVET ROPE': {
    'FILL 2': {
      text: `
kick:  x... x... x... ....
shake: xxxx xxxx xxxx ....
chords: d4+f4+a4+c5 . . d4+f4+a4+c5   . . d4+f4+a4+c5 .   . d4+f4+a4+c5 . .   . . . .
clap:  .... x... .... ..xx`,
      locks: { chords: { cutoff: 500 } },
    },
    'FILL 3': `
kick:  x... .... x... ....
clap:  .... x... .... x...
bass:  d1 . . d1'   . d2 . d1   . f1 . g1   a1! . c2! .
hat:   ..x. ..x. ..x. ..x.`,
  },
  'CHROME HEART': {
    'FILL 2': `
kick:  x... ..x. .... ....
snare: .... x... .... x.xX
arp:   e4 g4 b4 e5   g4 b4 e5 g5   b4 e5 g5 b5!   . . . .`,
    'FILL 3': `
kick:  x... .... x... ..x.
snare: .... x... .... x...
chop:  e4+g4+b4 . . e4+g4+b4   . . . .   d4+f#4+a4 . . d4+f#4+a4   . . . .
bass:  e1 . e1 .   . e2' e1 .   d1 . d1 .   . b0! . .`,
  },

  // ------------------------------------------------------------ LONG FORM
  'LONG EXPOSURE': {
    'FILL 2': `
kick:  x... x... .... ....
ohat:  ..x. ..x. ..x. ....
pluck: a4 e5 a5 e5   c5 e5 c6 e5   a5! . . .   . . . .`,
    'FILL 3': `
kick:  x... .... x... ..x.
clap:  .... x... .... x...
chat:  xxxx xxxx xxxx xxxx
bass:  . . a1 .   . . a1 .   . . c2 .   e2! . . .`,
  },
  'GRID FAULT': {
    'FILL 2': `
kick:  x... x... x... x...
perc:  .x.x ..x. .x.x .xxx
hook:  e4 . e5 .   e4 . g4 .   b4! _ d5 _   e5! . . .`,
    'FILL 3': `
kick:  x... .... .... ....
clap:  .... x... .... xxXX
stab:  e3+g3+b3! . . e3+g3+b3   . . . .   . . . .   . . . .
sweep: .... x___ ____ ____`,
  },
  'TIDAL LOCK': {
    'FILL 2': `
kick:  x... x... .... x...
shake: xxxx xxxx xxxx xxxx
lead:  d5 _ . f5   _ . a5 _   c6 _ a5 _   d6! _ . .`,
    'FILL 3': `
kick:  x... .... x... ....
clap:  .... x... .... x..x
bass:  a#1 _ _ _   . . a#1 .   c2 _ _ _   d2! . . .
hat:   ..x. ..x. ..xx ..xx`,
  },

  // ------------------------------------------------------------ MASKED BALL
  MASQUERADE: {
    'FILL 2': `
kick:  x... x... x... x...
ohat:  ..x. ..x. ..x. ..x.
blip:  a5 . . a5   . . e5 .   . a5 . c6   . e6! . .
clap:  .... x... .... x.x.`,
    'FILL 3': `
kick:  x... .... .... ....
chat:  xxxx xxxx xxxx xxxx
joker: a3 c4 e4 a4   c4 e4 a4 c5   e4 a4 c5 e5   a5! . . .`,
  },
  'VIOLET HOUR': {
    'FILL 2': `
kick:  x... x... .... ....
ohat:  ..x. ..x. ..x. ..x.
seq:   d4+f4+a4 . d4+f4+a4 .   . d4+f4+a4 . .   d4+f4+a4 . d4+f4+a4 d4+f4+a4   . . . .`,
    'FILL 3': `
kick:  x... .... x... x...
clap:  .... x... .... ..x.
bass:  . . d1 .   . . d1 d2'   . . f1 .   a1! a1 . .
voice: d4 _ _ .   . . . .   f4 _ _ .   . . . .`,
  },
  TRICKSTER: {
    'FILL 2': `
kick:  x... x... x... x...
tom:   .x.. .x.x .x.. xx.x
whistle: g5 . a#5 .   d6 . a#5 .   g5 . d6 .   g6! . . .`,
    'FILL 3': `
kick:  x... .... x.x. ....
clap:  .... x... .... x...
hat:   ..x. ..x. ..x. xxxx
hook:  g3+a#3+d4! . . .   . . g3+a#3+d4 .   . . . .   g3+a#3+d4! . . .`,
  },

  // ------------------------------------------------------------ SYNTH NOIR
  'HOLLOW SAINT': {
    'FILL 2': `
kick:  x... ..x. x... ..x.
snare: .... x... .... x...
bell:  d5 . a5 .   f5 . d5 .   a5 . f5 .   d6! . . .`,
    'FILL 3': `
kick:  x... .... .... ....
clang: x..x ..x. x..x .x.x
bass:  d1 d1 d2 d1   . . . .   f1 f1 f2 f1   a1! a1 a2! .
snare: .... x... .... ..xX`,
  },
  'TIN GOSPEL': {
    'FILL 2': `
kick:  x... ..x. .... ....
snare: .... x... x... x.x.
choir: g3+a#3+d4 _ _ _   _ _ _ _   a#3+d4+f4 _ _ _   . . . .`,
    'FILL 3': `
kick:  x... .... x... ....
clang: ..x. x... ..x. xxx.
lead:  g4 . a#4 .   d5 . . g4   . a#4 . d5   f5! _ . .
snare: .... x... .... x...`,
  },
  'PALE MACHINE': {
    'FILL 2': `
kick:  x... x... x... x...
snare: .... x... .... x.xX
arp:   f4 g#4 c5 f5   g#4 c5 f5 g#5   c5 f5 g#5 c6   f6! . . .`,
    'FILL 3': `
kick:  x... .... .... ....
clang: .... x... x.x. ..x.
bass:  f1 f1 f2 f1   f1 f2 f1 f1   g#1 g#1 g#2 g#1   c2! c2 c3! .`,
  },

  // ------------------------------------------------------------ WHITE ISLE
  BLACKOUT: {
    'FILL 2': `
kick:  x... .... .... ....
tom:   x.x. .x.x x.xx .xxx
riff:  c#5 . . c#5   . . e5 .   g#5! _ _ _   . . . .
sweep: x___ ____ ____ ____`,
    'FILL 3': `
kick:  x..x ..x. x..x ..x.
clap:  .... x... .... x.x.
ohat:  ..x. ..x. ..x. ....
bass:  . . c#2 .   . . c#2 .   . . e2 .   g#2! . . .`,
  },
  'BACK DOOR': {
    'FILL 2': `
kick:  x... x... x... x...
shkr:  xxxx xxxx xxxx xxxx
acid:  d2 d3! d2 d2   f2 d3! d2 c3   d3! _ f3! _   a3! _ d4! .`,
    'FILL 3': `
kick:  x... .... x... ....
clap:  .... x... .... ..x.
chop:  d4 . d4 .   . f4 . d4   . a4! . .   . . . .
tom:   .... .... ..x. xx.x`,
  },
  TERRACE: {
    'FILL 2': `
kick:  x... x... .... ....
clap:  .... x... .... ....
chords: g3+a#3+d4! . . g3+a#3+d4   . . g3+a#3+d4 .   g3+a#3+d4 g3+a#3+d4 g3+a#3+d4 g3+a#3+d4   . . . .
sweep: .... .... x___ ____`,
    'FILL 3': `
kick:  x... .x.. x... .x.x
ohat:  ..x. ..x. ..x. ..x.
bass:  . . d#2 d#2'   . . d#2 d#2'   . . f2 f2'   g2! g2 . .`,
  },
  'SEVEN AM': {
    'FILL 2': `
kick:  x... x... x... x...
conga: .x.x ..x. .xx. x.xx
talk:  a4 _ . a4   _ . c5 _   e5! _ _ .   . . . .`,
    'FILL 3': `
kick:  x... .... .... x...
clap:  .... x... .... ....
shkr:  xxxx xxxx xxxx xxxx
bass:  . . a1 a1'   . a1 . c2   . . e2 .   g2! . a2! .`,
  },

  // ------------------------------------------------------------ ST BARTHS
  'SALT LINEN': {
    'FILL 2': `
kick:  x... x... .... ....
shaker: xxxx xxxx xxxx xxxx
clave: x..x ..x. ..x. x...
voice: . . a4 .   . . c5! .   e5 _ d5 _   c5 . . .`,
    'FILL 3': `
kick:  x... .... x... ....
conga: x.x. .xx. x.x. xx.x
bass:  . a1 a2' a1   . . . .   . c2 c3' c2   e2! . . .`,
  },
  SUNDOWNER: {
    'FILL 2': `
kick:  x... x... x... x...
shaker: xxxx xxxx xxxx xxxx
kalimba: c6 g#5 f5 c6   g#5 f5 c6 g#5   f5 c6 d#6 f6!   . . . .`,
    'FILL 3': `
kick:  x... .... .... ....
toms:  ..x. x.x. .xx. xxx.
horn:  f5 _ . g#5   _ . c6 _   d#6! _ _ _   . . . .
clap:  .... x... .... x...`,
  },
  'PALM SHADOW': {
    'FILL 2': `
kick:  x... x... .... ....
hat:   ..x. ..x. ..x. ..x.
arp:   d5 a4 f4 d4   f4 a4 d5 f5   a5 f5 d5 a4   d6! . . .`,
    'FILL 3': `
kick:  x... .... x... x...
bongo: x.x. .x.x x.x. .xxx
dub:   d4+f4+a4 . . .   . . d4+f4+a4' .   . . . .   c4+e4+g4! . . .`,
  },

  // ------------------------------------------------------------ STEEL AGE
  'KILL SWITCH': {
    'FILL 2': `
kick:  x... x... .... ....
anvil: c4 . c4 .   c4 . c4 .   c4 c4 c4 c4   . . . .
shout: . . . .   . . . .   . . . .   c4 . c4 .
snare: .... x... .... ....`,
    'FILL 3': `
kick:  x.x. .... x.x. ....
snare: .... x... .... x.xX
orch:  e4 . . e4   . . g4 .   . . . .   b4 . . .
bass:  e1 . e1 e1   . . . .   e1 . e1 e1   g1! g1 . .`,
  },
  'BLACK BOX': {
    'FILL 2': `
kick:  X... .... X... ....
radio: c4 . . .   . . . .   . . . .   . . . .
metal: . . c4 .   . . c4 .   c4 . c4 .   c4 c4 c4 .
gate:  . . . .   c4 . . .   . . . .   c4 . . c4`,
    'FILL 3': `
kick:  x... ..x. x... ..x.
chop:  a3 . a3 a3   . c4 . a3   g3 . a3 .   c4 c4 c4 c4
gate:  . . . .   c4 . . .   . . . .   c4 . . .`,
  },
  'STATIC FAITH': {
    'FILL 2': `
kick:  x... x... x... x...
hammer: . . c4 .   . . c4 .   . . c4 .   c4 . c4 .
acid:  d2 d3! d2 d2   f2 d3! d2 d2   a2 d3! a2! d3   d4! _ . .`,
    'FILL 3': `
kick:  x... .... .... ....
snare: .... x... .... x...
brass: d4 . d4 .   f4 . . d4   . . a4 .   . . . .
shout: . . . .   . . . .   . . . .   . . c4 .`,
  },
  'HARD CURRENCY': {
    'FILL 2': `
kick:  X... x... .... ....
tom:   x.x. ..x. x.xx .xxx
orch:  g3 . . g3   . . a#3 .   . . . .   d4 . . .
fx:    . . . .   . . . .   c4 . . .   . . . .`,
    'FILL 3': `
kick:  x..x ..x. x..x ..x.
snare: .... x... .... x.x.
bass:  g1 g1 g2 g1   . . . .   a#1 a#1 a#2 a#1   d2! d2 d3! .
shout: . . . .   c4 . . .   . . . .   . . . .`,
  },
  'LAST RITES': {
    'FILL 2': `
kick:  x... x... .... ....
gate:  . . . .   c4 . . .   . . c4 .   . c4 . c4
choir: c4 . . .   . . . .   d#4 . . .   . . . .
shout: . . . .   . . . .   . . . .   . . c4 .`,
    'FILL 3': `
kick:  x... .x.. x... .x.x
orch:  c4 . . c4   . . d#4 .   . . g4 .   . . . .
bass:  c2 c3 c2 c2   c3 c2 c2 c3   d#2 d#3 d#2 d#2   g2! g3! . .`,
  },

  // ------------------------------------------------------------ CLIFF EDGE
  'CLIFF LINE': {
    'FILL 2': `
kick:  x... x... .... ....
hat:   ..x. ..x. ..x. ..x.
arp:   f4 g#4 c5 f5   c5 g#4 f4 c5   f5 g#5 c6 f6!   . . . .`,
    'FILL 3': `
kick:  x... .... x... x...
clap:  .... x... .... ..xx
bass:  . f1 f1 f2   . . . .   . g#1 g#1 g#2   c2! c2 . .
shaker: xxxx xxxx xxxx xxxx`,
  },
  'HIGH PULPIT': {
    'FILL 2': `
kick:  x... x... x... x...
ohat:  ..x. ..x. ..x. ..x.
bell:  e6 . e6 d6   . c6 . d6   e6 . g6 .   a6! . . .`,
    'FILL 3': `
kick:  x... .... .... ....
clap:  .... x... .... x.x.
choir: c4 . . .   . . . .   . . . .   . . . .
bass:  . a1 a2 a1   . . . .   . c2 c3 c2   e2! e2 . .`,
  },
  'FJORD GLASS': {
    'FILL 2': `
kick:  x... x... .... ....
rim:   ..x. .x.. x..x .x.x
piano: c#4+e4+g#4 . . c#4+e4+g#4   . . . .   b3+e4+g#4 . . a3+c#4+e4!   . . . .`,
    'FILL 3': `
kick:  x... .... x... ....
shaker: xxxx xxxx xxxx xxxx
toms:  .... ..x. .... x.xx
bass:  . . c#1 .   . c#1 c#2' .   . . e1 .   g#1! . . .`,
  },
  'MIDNIGHT SUN': {
    'FILL 2': `
kick:  x... x... .... ....
hat:   ..x. ..x. ..x. ..x.
bell:  b5 . f#5 .   d5 . b4 .   d5 . f#5 .   b5! . . .`,
    'FILL 3': `
kick:  x... .... x... x...
perc:  x.x. .x.x x.xx .x.x
clap:  .... x... .... x...
bass:  . b0 b1 b0   . . . .   . d1 d2 d1   f#1! f#1 . .`,
  },
};
