// Which drum moves each built-in song plays (the moves themselves are in drum-moves.js).
//   build: [first, second]  the drums of BUILD, and of BUILD 2 (the second build in the chain)
//   fills: [[move, garnish], [move, garnish]]  FILL 2 and FILL 3: a kick-led fill and which
//          bit of the song's own hats or percussion goes around it (GARNISH, 0 to 7)
//   fill:  [move, garnish]  replaces the song's own FILL, where that had a melody in it or
//          had the same kick as other songs' fills
//   breaks: true  the song has a broken beat: its fills come from BREAK_FILL_MOVES
// To change a song, swap a name here. A song that is not listed keeps its parts as written.

export const SONG_MOVES = {
  // FESTIVAL
  'FIRST LIGHT': { build: ['clapRamp', 'halfTimeLift'], fills: [['kickRamp', 0], ['doubles', 1]] },
  SKYLINE: { build: ['gallop', 'snareRush'], fill: ['skip', 2], fills: [['sway', 3], ['gallop', 4]] },
  STARGATE: { build: ['snareRush', 'gallop'], fill: ['offbeat', 5], fills: [['push', 6], ['kickRoll', 7]] },
  'PULSE CODE': { build: ['kickRamp', 'doubleRamp'], fill: ['stumble', 0], fills: [['lurch', 1], ['trip', 2]] },
  SLAPBACK: { build: ['gallop', 'stopStart'], fill: ['tresillo', 3], fills: [['halt', 4], ['hammer', 5]] },
  'PAPER PLANES': { breaks: true, build: ['kickRamp', 'threes'], fill: ['tumble', 0], fills: [['cross', 1], ['early', 2]] },
  HAMMERFALL: { build: ['threes', 'kickRamp'], fill: ['dropRoll', 6], fills: [['threes', 7], ['late', 0]] },

  // HOUSE
  'GLASS HOUSE': { build: ['drive', 'stopStart'], fill: ['stutter', 1], fills: [['air', 2], ['bursts', 3]] },
  HALOGEN: { build: ['hatLift', 'subtract'], fill: ['climb', 4], fills: [['answer', 5], ['swell', 6]] },
  MIRAGE: { build: ['doubleRamp', 'snareSwell'], fill: ['pairs', 7], fills: [['kickRamp', 1], ['doubles', 2]] },
  SUNLIT: { build: ['snareSwell', 'doubleRamp'], fill: ['skip', 3], fills: [['sway', 4], ['gallop', 5]] },

  // TRANCE
  'AURORA LINE': { build: ['subtract', 'hatLift'], fills: [['offbeat', 6], ['push', 7]] },
  'STROBE GARDEN': { build: ['clapRamp', 'halfTimeLift'], fill: ['kickRoll', 0], fills: [['stumble', 1], ['lurch', 2]] },
  'NORTHERN LIGHT': { build: ['gallop', 'snareRush'], fill: ['trip', 3], fills: [['tresillo', 4], ['halt', 5]] },
  'HIGH TIDE': { build: ['snareRush', 'gallop'], fill: ['hammer', 6], fills: [['dropRoll', 7], ['threes', 0]] },
  'GLASS ARROW': { build: ['halfTimeLift', 'clapRamp'], fill: ['late', 1], fills: [['stutter', 2], ['air', 3]] },
  'RED SHIFT': { build: ['doubleRamp', 'drive'], fill: ['bursts', 4], fills: [['climb', 5], ['answer', 6]] },

  // TECHNO & ACID
  CONCRETE: { build: ['kickRamp', 'gallop'], fill: ['swell', 7], fills: [['pairs', 0], ['kickRamp', 2]] },
  'RUST BELT': { build: ['gallop', 'drive'], fill: ['doubles', 3], fills: [['skip', 4], ['sway', 5]] },
  'BLACK ICE': { build: ['snareRush', 'gallop'], fill: ['gallop', 6], fills: [['offbeat', 7], ['push', 0]] },
  'DEEP FIELD': { build: ['hatLift', 'subtract'], fill: ['kickRoll', 1], fills: [['stumble', 2], ['lurch', 3]] },
  MONOLITH: { build: ['doubleRamp', 'snareSwell'], fill: ['trip', 4], fills: [['tresillo', 5], ['halt', 6]] },
  'ACID RAIN': { build: ['percLead', 'hatLift'], fills: [['hammer', 7], ['dropRoll', 0]] },
  VOLTAGE: { build: ['halfTimeLift', 'percLead'], fills: [['threes', 1], ['late', 2]] },

  // BODY MUSIC
  'BODY MACHINE': { build: ['subtract', 'snareRush'], fill: ['stutter', 3], fills: [['air', 4], ['bursts', 5]] },
  'IRON LUNG': { build: ['drive', 'tomClimb'], fill: ['climb', 6], fills: [['answer', 7], ['swell', 0]] },
  'COLD CHAIN': { build: ['tomClimb', 'snareRush'], fill: ['pairs', 1], fills: [['kickRamp', 3], ['doubles', 4]] },
  'ZERO SECTOR': { build: ['stopStart', 'tomClimb'], fill: ['skip', 5], fills: [['sway', 6], ['gallop', 7]] },
  SODIUM: { breaks: true, build: ['clapRamp', 'halfTimeLift'], fill: ['swell', 3], fills: [['dropRoll', 4], ['doubles', 5]] },

  // STEEL AGE
  'KILL SWITCH': { build: ['kickRamp', 'threes'], fill: ['offbeat', 0], fills: [['push', 1], ['kickRoll', 2]] },
  'BLACK BOX': { breaks: true, build: ['threes', 'kickRamp'], fill: ['hop', 6], fills: [['duck', 7], ['shove', 0]] },
  'STATIC FAITH': { build: ['drive', 'stopStart'], fill: ['stumble', 3], fills: [['lurch', 4], ['trip', 5]] },
  'HARD CURRENCY': { build: ['gallop', 'stopStart'], fill: ['tresillo', 6], fills: [['halt', 7], ['hammer', 0]] },
  'LAST RITES': { build: ['doubleRamp', 'snareSwell'], fill: ['dropRoll', 1], fills: [['threes', 2], ['late', 3]] },

  // ROBOT FUNK
  'VELVET ROPE': { build: ['snareSwell', 'doubleRamp'], fill: ['stutter', 4], fills: [['air', 5], ['bursts', 6]] },
  'CHROME HEART': { breaks: true, build: ['subtract', 'hatLift'], fill: ['scatter', 1], fills: [['tumble', 3], ['cross', 4]] },
  'NEON STATIC': { breaks: true, build: ['percLead', 'kickRamp'], fill: ['early', 5], fills: [['swell', 6], ['dropRoll', 7]] },

  // LONG FORM
  'LONG EXPOSURE': { build: ['gallop', 'snareRush'], fill: ['climb', 7], fills: [['answer', 0], ['swell', 1]] },
  'GRID FAULT': { build: ['subtract', 'kickRamp'], fill: ['pairs', 2], fills: [['kickRamp', 4], ['doubles', 5]] },
  'TIDAL LOCK': { build: ['halfTimeLift', 'clapRamp'], fill: ['skip', 6], fills: [['sway', 7], ['gallop', 0]] },

  // MASKED BALL
  MASQUERADE: { build: ['stopStart', 'drive'], fill: ['offbeat', 1], fills: [['push', 2], ['kickRoll', 3]] },
  'VIOLET HOUR': { build: ['kickRamp', 'threes'], fill: ['stumble', 4], fills: [['lurch', 5], ['trip', 6]] },
  TRICKSTER: { build: ['clapRamp', 'threes'], fill: ['tresillo', 7], fills: [['halt', 0], ['hammer', 1]] },

  // SYNTH NOIR
  'HOLLOW SAINT': { breaks: true, build: ['hatLift', 'clapRamp'], fill: ['doubles', 0], fills: [['hop', 1], ['duck', 2]] },
  'TIN GOSPEL': { breaks: true, build: ['doubleRamp', 'drive'], fill: ['shove', 3], fills: [['scatter', 4], ['tumble', 6]] },
  'PALE MACHINE': { build: ['kickRamp', 'gallop'], fill: ['dropRoll', 2], fills: [['threes', 3], ['late', 4]] },

  // WHITE ISLE
  TERRACE: { build: ['snareSwell', 'doubleRamp'], fill: ['stutter', 5], fills: [['air', 6], ['bursts', 7]] },
  BLACKOUT: { build: ['snareRush', 'gallop'], fill: ['climb', 0], fills: [['answer', 1], ['swell', 2]] },
  'SEVEN AM': { fill: ['pairs', 3], fills: [['kickRamp', 5], ['doubles', 6]] },
  'BACK DOOR': { fill: ['skip', 7], fills: [['sway', 0], ['gallop', 1]] },

  // CLIFF EDGE
  'CLIFF LINE': { build: ['snareRush', 'gallop'], fill: ['offbeat', 2], fills: [['push', 3], ['kickRoll', 4]] },
  'HIGH PULPIT': { build: ['halfTimeLift', 'clapRamp'], fill: ['stumble', 5], fills: [['lurch', 6], ['trip', 7]] },
  'FJORD GLASS': { build: ['subtract', 'snareRush'], fill: ['tresillo', 0], fills: [['halt', 1], ['hammer', 2]] },
  'MIDNIGHT SUN': { build: ['drive', 'tomClimb'], fill: ['dropRoll', 3], fills: [['threes', 4], ['late', 5]] },

  // ST BARTHS
  'SALT LINEN': { build: ['tomClimb', 'snareRush'], fill: ['stutter', 6], fills: [['air', 7], ['bursts', 0]] },
  SUNDOWNER: { build: ['stopStart', 'tomClimb'], fill: ['climb', 1], fills: [['answer', 2], ['swell', 3]] },
  'PALM SHADOW': { build: ['clapRamp', 'halfTimeLift'], fill: ['pairs', 4], fills: [['kickRamp', 6], ['doubles', 7]] },

  // BASS & BREAKS
  'NIGHT BUS': { breaks: true, build: ['hatLift', 'doubleRamp'], fill: ['cross', 7], fills: [['early', 0], ['swell', 1]] },
  AFTERBURN: { breaks: true, build: ['snareSwell', 'doubleRamp'], fills: [['dropRoll', 2], ['doubles', 3]] },
  OVERPASS: { breaks: true, build: ['subtract', 'hatLift'], fill: ['hop', 4], fills: [['duck', 5], ['shove', 6]] },
  'LOW TIDE': { breaks: true, build: ['clapRamp', 'halfTimeLift'], fill: ['scatter', 7], fills: [['tumble', 1], ['cross', 2]] },
  'KITE STRING': { breaks: true, build: ['snareRush', 'snareSwell'], fill: ['early', 3], fills: [['swell', 4], ['dropRoll', 5]] },
  'LOW ORBIT': { breaks: true, build: ['snareRush', 'gallop'], fill: ['doubles', 6], fills: [['hop', 7], ['duck', 0]] },
};
