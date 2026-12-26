// Which drum moves each built-in song adds to what it wrote itself (the moves are in drum-moves.js).
// A song's own BUILD and FILL always stay as written.
//   build: move  the drums of BUILD 2, which the chain plays the second time the song builds
//   fills: [[move, garnish], [move, garnish]]  FILL 2 and FILL 3: a kick-led fill and which
//          bit of hats or percussion goes around it (GARNISH, 0 to 7)
//   breaks: true  the song has a broken beat: its fills come from BREAK_FILL_MOVES
// To change a song, swap a name here. A song that is not listed keeps its parts as written.

export const SONG_MOVES = {
  // FESTIVAL
  'FIRST LIGHT': { build: 'kickRamp', fills: [['kickRamp', 0], ['doubles', 1]] },
  SKYLINE: { build: 'threes', fills: [['skip', 2], ['sway', 3]] },
  STARGATE: { build: 'drive', fills: [['gallop', 4], ['offbeat', 5]] },
  'PULSE CODE': { build: 'halfTimeLift', fills: [['push', 6], ['kickRoll', 7]] },
  SLAPBACK: { build: 'subtract', fills: [['stumble', 0], ['lurch', 1]] },
  'PAPER PLANES': { breaks: true, build: 'hatLift', fills: [['tumble', 0], ['cross', 1]] },
  HAMMERFALL: { build: 'doubleRamp', fills: [['trip', 2], ['tresillo', 3]] },

  // HOUSE
  'GLASS HOUSE': { build: 'halfTimeLift', fills: [['halt', 4], ['hammer', 5]] },
  HALOGEN: { build: 'stopStart', fills: [['dropRoll', 6], ['threes', 7]] },
  MIRAGE: { build: 'snareSwell', fills: [['late', 0], ['stutter', 1]] },
  SUNLIT: { build: 'subtract', fills: [['air', 2], ['bursts', 3]] },

  // TRANCE
  ROOFTOPS: { build: 'snareSwell', fills: [['kickRamp', 5], ['sway', 0]] },
  'AURORA LINE': { build: 'kickRamp', fills: [['climb', 4], ['answer', 5]] },
  'STROBE GARDEN': { build: 'threes', fills: [['swell', 6], ['pairs', 7]] },
  'NORTHERN LIGHT': { build: 'drive', fills: [['kickRamp', 1], ['doubles', 2]] },
  'HIGH TIDE': { build: 'gallop', fills: [['skip', 3], ['sway', 4]] },
  'GLASS ARROW': { build: 'snareRush', fills: [['gallop', 5], ['offbeat', 6]] },
  'RED SHIFT': { build: 'halfTimeLift', fills: [['push', 7], ['kickRoll', 0]] },

  // TECHNO & ACID
  CONCRETE: { build: 'subtract', fills: [['stumble', 1], ['lurch', 2]] },
  'RUST BELT': { build: 'drive', fills: [['trip', 3], ['tresillo', 4]] },
  'BLACK ICE': { build: 'hatLift', fills: [['halt', 5], ['hammer', 6]] },
  'DEEP FIELD': { build: 'snareSwell', fills: [['dropRoll', 7], ['threes', 0]] },
  MONOLITH: { build: 'subtract', fills: [['late', 1], ['stutter', 2]] },
  'ACID RAIN': { build: 'threes', fills: [['air', 3], ['bursts', 4]] },
  VOLTAGE: { build: 'percLead', fills: [['climb', 5], ['answer', 6]] },

  // BODY MUSIC
  'BODY MACHINE': { build: 'tomClimb', fills: [['swell', 7], ['pairs', 0]] },
  'IRON LUNG': { build: 'stopStart', fills: [['kickRamp', 2], ['doubles', 3]] },
  'COLD CHAIN': { build: 'kickRamp', fills: [['skip', 4], ['sway', 5]] },
  'ZERO SECTOR': { build: 'gallop', fills: [['gallop', 6], ['offbeat', 7]] },
  SODIUM: { breaks: true, build: 'snareRush', fills: [['early', 2], ['swell', 3]] },

  // STEEL AGE
  'KILL SWITCH': { build: 'halfTimeLift', fills: [['push', 0], ['kickRoll', 1]] },
  'BLACK BOX': { breaks: true, build: 'stopStart', fills: [['dropRoll', 4], ['doubles', 5]] },
  'STATIC FAITH': { build: 'snareSwell', fills: [['stumble', 2], ['lurch', 3]] },
  'HARD CURRENCY': { build: 'hatLift', fills: [['trip', 4], ['tresillo', 5]] },
  'LAST RITES': { build: 'kickRamp', fills: [['halt', 6], ['hammer', 7]] },

  // ROBOT FUNK
  'VELVET ROPE': { build: 'threes', fills: [['dropRoll', 0], ['threes', 1]] },
  'CHROME HEART': { breaks: true, build: 'drive', fills: [['hop', 6], ['duck', 7]] },
  'NEON STATIC': { breaks: true, build: 'percLead', fills: [['shove', 0], ['scatter', 1]] },

  // LONG FORM
  'LONG EXPOSURE': { build: 'snareRush', fills: [['late', 2], ['stutter', 3]] },
  'GRID FAULT': { build: 'stopStart', fills: [['air', 4], ['bursts', 5]] },
  'TIDAL LOCK': { build: 'doubleRamp', fills: [['climb', 6], ['answer', 7]] },

  // MASKED BALL
  MASQUERADE: { build: 'halfTimeLift', fills: [['swell', 0], ['pairs', 1]] },
  'VIOLET HOUR': { build: 'stopStart', fills: [['kickRamp', 3], ['doubles', 4]] },
  TRICKSTER: { build: 'halfTimeLift', fills: [['skip', 5], ['sway', 6]] },

  // SYNTH NOIR
  'HOLLOW SAINT': { breaks: true, build: 'subtract', fills: [['tumble', 3], ['cross', 4]] },
  'TIN GOSPEL': { breaks: true, build: 'drive', fills: [['early', 5], ['swell', 6]] },
  'PALE MACHINE': { build: 'hatLift', fills: [['gallop', 7], ['offbeat', 0]] },

  // WHITE ISLE
  TERRACE: { build: 'drive', fills: [['push', 1], ['kickRoll', 2]] },
  BLACKOUT: { build: 'snareSwell', fills: [['stumble', 3], ['lurch', 4]] },
  'SEVEN AM': { fills: [['trip', 5], ['tresillo', 6]] },
  'BACK DOOR': { fills: [['halt', 7], ['hammer', 0]] },

  // CLIFF EDGE
  'CLIFF LINE': { build: 'doubleRamp', fills: [['dropRoll', 1], ['threes', 2]] },
  'HIGH PULPIT': { build: 'halfTimeLift', fills: [['late', 3], ['stutter', 4]] },
  'FJORD GLASS': { build: 'kickRamp', fills: [['air', 5], ['bursts', 6]] },
  'MIDNIGHT SUN': { build: 'gallop', fills: [['climb', 7], ['answer', 0]] },

  // ST BARTHS
  'SALT LINEN': { build: 'snareRush', fills: [['swell', 1], ['pairs', 2]] },
  SUNDOWNER: { build: 'halfTimeLift', fills: [['kickRamp', 4], ['doubles', 5]] },
  'PALM SHADOW': { build: 'subtract', fills: [['skip', 6], ['sway', 7]] },

  // REMAKES
  'GROUND BASS': { build: 'gallop', fills: [['offbeat', 2], ['climb', 1]] },
  'BAITHOVEN': { fills: [['hammer', 3], ['push', 2]] },
  'FUN ELISE': { fills: [['late', 5], ['skip', 0]] },
  'ACID KING': { build: 'snareRush', fills: [['kickRoll', 0], ['stutter', 5]] },
  'WELL TEMPERED': { build: 'tomClimb', fills: [['tresillo', 7], ['pairs', 4]] },
  VAIVAILDI: { fills: [['gallop', 0], ['bursts', 1]] },
  BAICH: { fills: [['kickRoll', 4], ['threes', 5]] },
  MOZAIRT: { fills: [['stumble', 6], ['halt', 0]] },
  WAIGNER: { fills: [['gallop', 2], ['kickRamp', 6]] },
  TCHAIKOVSKY: { fills: [['doubles', 6], ['trip', 7]] },

  // BASS & BREAKS
  'NIGHT BUS': { breaks: true, build: 'drive', fills: [['dropRoll', 7], ['doubles', 0]] },
  AFTERBURN: { breaks: true, build: 'gallop', fills: [['hop', 1], ['duck', 2]] },
  OVERPASS: { breaks: true, build: 'snareRush', fills: [['shove', 3], ['scatter', 4]] },
  'LOW TIDE': { breaks: true, build: 'hatLift', fills: [['tumble', 6], ['cross', 7]] },
  'KITE STRING': { breaks: true, build: 'threes', fills: [['early', 0], ['swell', 1]] },
  'LOW ORBIT': { breaks: true, build: 'halfTimeLift', fills: [['dropRoll', 2], ['doubles', 3]] },
};
