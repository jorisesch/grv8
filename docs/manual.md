# GRV8 manual

Everything the app does, page by page. The short version is in the [README](../README.md).
The illustrated manual for players is at [www.esch.nyc/grv8/manual](https://www.esch.nyc/grv8/manual/) (`web/public/manual/`); keep the two in step.

## Four modes

A set holds songs, a song holds parts, a part holds tracks. **SET**, **SONG**, **PART** and **TRACK** (keys Z X C V) decide what the screen shows, what goes round, what the sixteen keys do and what SAVE keeps. The choice is remembered (`grv8.mode.v1`). The code is [`web/src/ui/modes.js`](../web/src/ui/modes.js), dragging is [`drag.js`](../web/src/ui/drag.js).

| Mode | Screen | Plays | The sixteen keys | SAVE keeps |
| --- | --- | --- | --- | --- |
| SET | the songs of the set | the set, each song mixed into the next, from the top again at the end | make a song the next one: it comes when the song that plays is over, and SONG shows it below the line. In PART and TRACK it waits (SET pulses) while the part is locked or the song has unsaved changes; an edit also calls off a mix that has begun | the set |
| SONG | its fills in a row, its parts in order, then (below a line, only to look at) the next song of the set | on through the set, as in SET; a song alone in its set, or in none, goes round | a part plays next | the song |
| PART | its tracks, sixteen steps wide | on through the song and the set, until you edit (see EDIT LOCK) | open a track | the part, with the sound of its tracks |
| TRACK | one track, sixteen steps large | as PART | the steps | the part the track sits in |

Always there: play, stop, SAVE, UNDO and the tempo at the right; eight knobs under the screen, each right below its name and value; STEPS, SOUND, MIX, FX, LFO and GEN, which pick what the knobs turn (from any mode they open that page of the open track); FILL and the faders FILTER, ECHO, WASH and RISE; the section keys 1-16 to 49-64.

The panel only shows what a hardware panel could: a section key has one backlight (pale = shown, dark red = in use, off = past the end, pulsing on the beat = playing). The names on the sixteen keys are for the browser only.

## Sets and songs

The built-in sets are one table, `SETS` in [`web/src/model/songs.js`](../web/src/model/songs.js). Your own sets, changes to built-in sets and your songs are in localStorage (`grv8.sets.v1`, `grv8.songs.v1`), handled by [`web/src/model/sets.js`](../web/src/model/sets.js). Once you save a built-in set or song, it opens as you saved it; the app has no way back to how it came. SONG > MORE > SAVE AS A NEW SONG and SET > MORE > COPY SET keep both.

* **A new song**: + NEW SONG at the top of the song list (tap the song's name in SONG), or SONG > MORE > NEW SONG. In SET, + ADD SONG > + NEW SONG asks for a name and puts it in the set at once. EMPTY has the eight starter sounds at 120 BPM; KEEP THESE SOUNDS keeps the open song's tracks, tempo and master (`emptyProject` in [`web/src/model/project.js`](../web/src/model/project.js)). The first SAVE asks for a name. A new song that was never saved is kept when another one opens (`keepDraft`); other unsaved changes go when the next song comes in.
* **NOT SAVED**: SAVE flashes in every mode for as long as the open song (in SET also the set) has changes that were not saved. They are gone when the next song comes in. It stops after SAVE and after undoing everything. In SET, SAVE keeps the set and the open song.
* **UNDO** takes back changes, one at a time, and stops at the last SAVE, where it goes dim. Opening a song, or the set moving on, is not a change, so UNDO never brings back another song. A reload opens the song and the sets as they were saved (`grv8.unsaved.v1` holds the saved song while it has changes); only a new song that was never saved, or one from a file, stays as it was, with SAVE flashing. After saving one part of a song with more changes, one step takes back all the rest. In SET it takes back changes to the set first, then to the open song.
* **SAVE in PART and TRACK** writes only that part and the sounds, and says so when more of the song changed (`savePartOf`, `moreToSave`).
* **Adding**: the bar under each list, + ADD SONG, + ADD PART, + ADD TRACK. Your own songs are at the top of the song list.
* **REMAKES** has five classical pieces as club tracks ([`songs-remakes.js`](../web/src/model/songs-remakes.js)): Pachelbel's Canon, Beethoven's Fifth, Für Elise, In the Hall of the Mountain King and Bach's C minor prelude.
* **UMBRA** and **INFINITY** are sets of one song that write fresh episodes for ever, with gradual tempo changes and related keys. In a set with other songs they play one episode and move on.
* After an hour of playback without user input, GRV8 asks “Are you still there?” Playback continues while the question is open. Yes resets the hour and No stops playback.

The built-in songs live in `web/src/model/songs*.js` as plain notation, and are a good place to copy ideas from.

## Parts

* The song is one list: the parts in their order. The fills, which have no place in it, stand in a row over it: tap one to play it, hold it (or right-click) for COPY, RENAME and DELETE, + writes a new one. Below the line at the end is the next song. What you changed and did not save is gone when that one comes in; SAVE flashes until then. Drag a row to move it, tap ×1 for how many times in a row it plays, × deletes it. Hold a row (or right-click) for REPEAT, COPY, RENAME and DELETE. At most 64 parts.
* **REPEAT** is the same part again: change one and all change. **COPY** starts the same and then goes its own way.
* A tapped part plays when the current one ends and the song goes on from there. To write a part added while the song plays, press PART and pick it at the top.
* **FORM** puts the parts in a ready-made order by their names (INTRO, VERSE, BUILD, DROP, BREAK, OUTRO and similar): classic, short, big build, double drop, breakdown, journey or DJ tool. See [`web/src/model/forms.js`](../web/src/model/forms.js).
* **Fills**: every built-in song keeps the fill and the build it was written with, and adds two drum fills (FILL 2, FILL 3) and a second build (BUILD 2); which moves a song gets is in [`web/src/model/song-moves.js`](../web/src/model/song-moves.js). + at the end of the FILLS row writes one led by the kick; PART > MORE > MAKE IT A FILL turns any part into one.
* **For the whole song**, in SONG: KIT, LEVELS (the volume of all tracks side by side) and MASTER (key Y). MORE > SWING OF THE SONG sets how late every second step comes.

### Dice

Every part in SONG has a die: it gives every track of that part new steps, in key, in time and over the same chords; sounds and lengths stay. On the part you hear the change is there at once and the part plays one round more, so you hear all of it before the song goes on; tap another part's row to hear it next. UNDO goes back roll by roll. A track that is empty in this part but plays elsewhere stays empty; in a part without any steps every track joins in. Risers, cymbals and samples stay where they are. Hold a row in PART and choose KEEP for a track the dice have to leave as it is (it says KEPT): the next rolls work around it.

NEW SONG, the key with the die at the top of SONG, writes a whole song at random (style, tempo, key, sounds, parts, fills, name; see [`web/src/model/song-dice.js`](../web/src/model/song-dice.js)). While a song plays it is the next one and mixes in when the part you hear ends, then goes round until another is rolled or picked. Press again before it comes in for another. It is an ordinary song: SAVE keeps it, and one that was never changed or saved is gone when the next comes in. SET > + ADD SONG > + NEW SONG > DICE puts one at the end of the set. Trance has a writer of its own ([`web/src/model/song-trance.js`](../web/src/model/song-trance.js)): a long intro, an arpeggio (sixteenths, or going over into thirty-seconds) and a lead on tracks of their own, a break, a climb. The arpeggio is one chord per bar with ARP on, left and right is an LFO on PAN, the filter sweeps are CUTOFF values of the steps, which a part's die keeps.

## On an iPad

The app is touch-ready: tap step keys, turn knobs, hold a step to give it its own value, double-tap a
knob to reset it. Three ways to get it onto the iPad:

* Serve the built app (`npm run build`, then host `web/dist/` anywhere with HTTPS) and use
  **Share → Add to Home Screen** in Safari. After one visit online it also works offline.
* On the same network as your computer: `npm run dev -- --host` and open `http://<computer>:5173`
  (no offline use, and Safari needs HTTPS for home-screen installs).

* As a real app that works with no network: [`ipad/`](../ipad/README.md) wraps the built app for Xcode.
  With a free Apple ID the install lasts 7 days; `./ipad/install.sh` puts it back with one command.

Songs are saved in the browser on each device; use SONG > MORE > **SAVE TO A FILE** and **OPEN A FILE** to move them between devices.

## Tracks and steps

* Every part has the same tracks with the same sounds; a track can be empty in a part. PART shows them as rows with **M** (mute, in every part), **S** (solo) and **FILL**: lit on some tracks, the FILL key changes only those; lit on none, it changes all.
* **Hold a row** in PART to clear that track in this part only, to keep it from DICE, or to copy, rename or delete it in every part. While something is soloed or muted, a sign at the bottom right of the screen says so in every mode; a tap on it ends it.
* PART and TRACK open the part you hear (while stopped: the one you tapped or made last). Pick another at the top while the song plays and it is on the screen at once and comes in when the old one ends; until then an amber line says YOU EDIT DROP, YOU HEAR BUILD.
* **TRACK** shows one track, sixteen steps at a time. Tap an empty spot to add, tap a note to select it, double-tap it to remove it. Drag a note sideways to another step, up or down to another pitch; a drum hit goes sideways, or up and down for how hard. A note that is not selected moves alone, selected ones move together. Hold a note to select it beside the others, LET GO under the notes ends it. A selected note has a handle at its right end: drag it to make the note longer (up to the next note, also past step 16) or shorter, as the LENGTH knob does. The step keys work as before: tap is on or off, hold selects. Each row is a note of the scale (the key of the song, at the bottom right: tap it to choose another, AUTO follows the notes but never moves the rows of an open track; SCALE and ROOT on GEN set it for one track; ALL 12 for every semitone). Tapping above or below a note makes a chord; the NOTE knob moves the whole chord. For other octaves drag an empty spot or the note names, scroll, or press ↑ ↓.
* **From track to track**: hold the TRACK key, in any mode, and the sixteen keys are the tracks: tap one and it is open, let go and they are what they were (in TRACK: steps). ‹ and › before the track's name go to the one before or after; the page and the sixteen steps you look at stay. On a keyboard: 1–0. PART shows all of them again.
* **The keys move along**: while a song plays the section keys, the sixteen keys and the notes follow the playhead, and a running light goes over the sixteen keys in every mode.
* **EDIT LOCK**: an edit in PART or TRACK (or a section picked by hand) keeps the part going round and the keys where they are, counting down from 10 seconds (MORE > EDIT LOCK: 5 to 60). Every edit starts it again; a finger that is down and an open question count as one, mutes and the tempo do not. Then the song goes on. A part's rounds count while it is held.
* **PART LOCK**: tap that sign, or press the lit PART or TRACK key again: no countdown, until you do so once more. SET, SONG or another song ends it. On a phone PART always goes round.
* **Length**: 16, 32, 48 or 64 steps per track and part. − and + beside LENGTH, or hold a section key and let go to make the track end there; what is added repeats the last sixteen. Hold a section key and tap another to copy its sixteen steps there (with a mouse: MORE > PATTERN TOOLS > COPY TO). A note written further on makes the track that long, with its repeats written out. The part is as long as its longest track; shorter ones go round inside it, drawn fainter. Older songs with other lengths go up to the next multiple of 16.
* **One step**: tap its note on the screen or hold its key (or right-click it), then turn the knobs: velocity, length, chance, retrig and arp, or its own value for any SOUND, MIX or FX knob (a red bar). Double-tap the knob to remove that value. COPY, PASTE and PASTE+NOTE (Ctrl/Cmd+C, V, Shift+V) work while a step is selected. RETRIG 2 makes thirty-seconds. ARP plays the notes of a step one after another for its length (a single note: the chord of the song's key on it; a step of length 1 is held up to the next one when ARP is turned on; with no step selected ARP, and then RETRIG as its speed, work on the whole track in this part): UP, DOWN and UP+DOWN as fast as RETRIG says, RIPPLE, CASCADE, OCTAVES and FLUTTER as figures in thirty-seconds. One chord with LENGTH 16 is a bar; its own CUTOFF or PAN slides to that of the next ARP chord.
* **Slides** (ACID only): a note of LENGTH 2 or more that reaches the next note makes that one slide in.
* **MORE > PATTERN TOOLS**: euclid, random, shift, reverse, thin, clear, clear locks, double the part length.

## The knobs

* **SOUND** has the controls of the track's machine, **MIX** level, pan, reverb, delay and transpose, **FX** distort, crush, low pass and high pass. All of them, and the LFOs, belong to one track and are the same in every part.
* **LFO**: two per track. 1 MOVES and 2 MOVES pick any SOUND, MIX or FX knob of that track, SHAPE is sine, triangle, ramp, square or random, EVERY the length of a cycle, DEPTH how far it swings around the knob's own setting. They run inside the engine in time with the tempo, so a held pad keeps moving; level is set once per note.
* **MASTER**: volume, sidechain duck, reverb, delay feedback, low pass and high pass.
* **The faders** FILTER, ECHO, WASH and RISE work on the whole mix, are smoothed in the engine and are not saved. Let go and they slide back to neutral: FILTER to the middle, the others to the left. Key I in TRACK puts them on the knobs.
* **Another effect on a fader**: tap its name and pick FILTER, ECHO, WASH, RISE, SWING or STUTTER. One that is on another fader changes places. The choice is the same for every song and stays on the device. **SWING** makes every second step later, from the song's own swing up to 75%. **STUTTER** repeats the last moment of the mix, 1/8, 1/16, 1/32 or 1/64 from left to right, and stops when you let go; key G holds a sixteenth.
* **FILL**: a tap plays a fill to the end of the bar, holding it plays the fill for that long. While you hold it, in any mode, the sixteen keys are the fills of the song: press one and it takes over at once. FILL alone plays the last one picked. On a keyboard: hold F and press 1, 2 or 3.
* Names on knobs are whole words of at most nine letters, so that they fit above a knob on an upright iPad mini (`p(key, label, …)` in [`web/src/model/machines.js`](../web/src/model/machines.js)).

## Keys

**Space** play / stop · **Z X C V** SET SONG PART TRACK · **1–0** the first ten of the sixteen keys (in TRACK: open a track) · **Shift+number** mute · **Q W E R T U** STEPS SOUND MIX FX LFO GEN, **I** the faders (in TRACK) · **Y** MASTER · **← →** which sixteen steps · **Tab** grid ⇄ text · **F** (hold) fill · **G** (hold) stutter · **D** DICE (in SONG) · **Ctrl+Z** undo · **Ctrl+Shift+Z** redo

## MIDI controllers

GRV8 drives a **Novation Launchkey MK4** (built for the 49; the 61 works the same, the 25 and 37
have no faders). Plug it in and press power: GRV8 finds it, puts it in DAW mode and lights it up.
It works in Chrome on a computer (Chrome asks once for permission to use MIDI devices: allow it,
the keyboard's screen needs it), and in the iPad and Mac apps ([`ipad/`](../ipad/README.md)). Safari
has no MIDI, so on an iPad or Mac without Chrome use the app.

| On the Launchkey | In GRV8 |
| --- | --- |
| Pads, top row | Parts 1 to 8: tap to play next. The part playing is bright, the one queued flashes. ▲ ▼ next to the pads page to parts 9 to 16 |
| Pads, bottom row | Select a track and hear it (white is selected, dim red muted). Shift + pad: solo (yellow) |
| Buttons under faders 1 to 8 | Mute the track of the fader above: lit plays, dark is muted. Shift + button: FILL for that track (orange) |
| Track ◀ ▶ | Move faders, buttons and bottom pads between tracks 1 to 8 and 9 to 16 |
| Faders 1 to 8 | Track levels |
| Fader 9 | Master volume |
| Button 9 | Pick the next fill part |
| Knobs 1 to 8 | The eight knobs of the page on screen, left to right. Shift turns them finely |
| Knob page ▲ ▼ | Previous / next page: STEPS SOUND MIX FX LFO GEN MASTER and the four faders |
| Scene ▶ (right of the pads) | FILL: tap plays the fill to the end of the bar, hold keeps it going |
| Function | STUTTER loops the last sixteenth of the mix while held |
| Play, Stop, Loop | Play, stop, switch between SONG and PART |
| Undo | Undo. Shift + Undo: redo |
| Pitch wheel | The FILTER fader: down closes a low pass, up opens a high pass, letting go turns it off |
| Mod wheel | The RISE fader |
| Keys | Play the selected track. Synths hold as long as the key is down |

A one-page printable manual is in [`docs/launchkey/`](launchkey/GRV8-Launchkey-manual.pdf).

**Faders pick up.** A fader does nothing until it reaches the value it controls, so loading a
song or turning a knob on screen never makes the sound jump. The keyboard's screen says which
way to move it. The knobs turn the value from wherever it is, so they never jump either.

The code is in `web/src/midi/`. Each controller is one driver file in `web/src/midi/drivers/`;
see the notes at the top of `drivers/index.js` to add one.

## MIDI out

Any track can play an external synth. Open the track, tap its machine, choose **MIDI OUT…** at the bottom of the
list and pick a channel. The same list has OUTPUT (which synth, remembered on this device)
and TIMING. The **MIDI** button next to the menu opens the list again; picking a machine brings the
built-in sound back. It works where MIDI in works: Chrome on a computer, and the Mac and iPad apps.

* **What is sent**: notes with velocity, CC 7 for LEVEL and CC 10 for PAN on the track's channel. Drum
  tracks send their General MIDI note (kick 36, snare 38, clap 39, hat 42, open hat 46). When several
  tracks share a channel, LEVEL scales the velocity instead. Tied ACID notes overlap, so a mono synth slides.
* **Sound changes**: a step's own values and the LFOs go out just before the note, and an LFO keeps going while
  a note sounds. They are made for the GRV8 SYN and say how far the sound is from the track's own knob, 64 being no
  difference: CC 102 cutoff (FM DEPTH on FM), 103 resonance, 104 envelope, 105 envelope time, 106 decay, 107 attack,
  108 release, 109 position, shape or vowel, 110 tune. CC 111 and 112 are LOWPASS and HIGHPASS on the FX page as
  they stand. Tracks that share a channel don't send these.
* **Clock**: while a song with a MIDI track plays, the output also gets start, clock (24 a beat) and stop.
* **Timing**: notes are stamped with the moment GRV8's own sound is heard. A synth that answers late is
  pulled forward with a negative TIMING, in ms.
* **Unplugged**: the track plays its built-in sound (it reads `MIDI 3 OFF`) until the synth is back.
* **A synth app on the same Mac**: open Audio MIDI Setup, Window > Show MIDI Studio, double-click IAC
  Driver and tick "Device is online". It then shows up as an output, and the synth app listens to it.

Turning the SOUND knobs, DISTORT, CRUSH, reverb, delay and the four faders work on GRV8's own sound, so they do
not reach the external synth. The code is in `web/src/midi/out.js` and `knobs.js`.

## Kits and presets

**KIT** beside the song's name in SONG swaps every sound in the song for a kit while the patterns stay: 808, 909, acid, trance, supersaw, techno, garage, synthwave and digital. The 808 kit's drums copy how the real machine's circuits work: a pulse rings a tuned filter for the kick, snare and toms, the hats and cymbal come from six square waves at the 808's odd pitches, the cowbell from two of them (540 and 800 Hz), and every hit drifts a hair in pitch. A kit finds each track by what it does (kick, snare, hat, bass, lead, pad...), so it works on any song. Every song comes with its own sounds, a kit with **the song's name**: at the top of the list it brings them back, the dot marks what is on. SAVE AS KIT keeps the current song's sounds as your own kit.

**KEEP** (at the top of the list while a kit is on) makes that kit the song's own: it goes by the song's name from then on, and the song opens with it from then on, on this device. **AS IT CAME** brings back the sounds from before. Undo takes back either one. UMBRA and INFINITY write themselves afresh, so there KEEP lasts for the open episode. Kept kits are in localStorage (`grv8.songkits.v1`), per song, see `saveSongKit` in [`web/src/model/sets.js`](../web/src/model/sets.js).

**PRESET** in TRACK has ready-made sounds for the selected track's machine, and saves your own. Kits and presets you save stay in the browser on that device.

The machine list is in groups that fold (DRUMS, 808, SYNTHS, UMBRA, SAMPLES, FX) and opens at the group of the machine that is on.

Machines: kick, clap, snare, hat, perc, tom, cymbal, sweep; the 808 drums BD8, SD8, CP8, HH8 (closed or open by its decay), CY8, CB8 (cowbell) and TM8 (toms and congas); bass, acid (303 style: tie two notes and the second slides, accents open the filter), FM bass, stab (saw chords), supersaw (a wide one of eighteen saws), wave (scans a row of waveforms like a wavetable), vox (a talkbox-like voice: VOWEL picks a vowel, TALK moves it during each note, and an LFO on VOWEL makes it speak), pad and pluck; the orchestra: STRINGS (a bowed section: BOW is bow pressure, TREMOLO a fast bowed shake), PIZZICATO (plucked strings, a harp with a long decay), HARPSI (harpsichord, OCTAVE is its second, higher string), PIANO, BRASS (horns to trumpets, SWELL makes each note grow) and TIMPANI (the note tunes the kettle). Kits leave the orchestra's instruments alone. SAMPLER plays 15 built-in samples: shouts (HEY, HA, HUH), an orchestra hit, a brass stab, a choir, metal, anvil, hammer, glass, steam, boom, a gated snare, radio chatter and a chain. SAMPLE picks the sample, notes set its speed (C4 = as recorded, so ORCH and BRASS play riffs), START moves the start point, REVERSE plays it backwards and CUT stops each hit at the end of its step for hard chopped stutters; give single steps their own SAMPLE to chop between samples. The samples are synthesized in [`synthdefs/samples.scd`](../synthdefs/samples.scd) (re-render with `synthdefs/build-samples.sh`), none are taken from records. `node scripts/render-song.mjs <song id> out.wav` (in `web/`, needs SuperCollider's scsynth) renders a built-in song to a file. Sources are in [`synthdefs/groovebox.scd`](../synthdefs/groovebox.scd); kits and presets in [`web/src/model/presets.js`](../web/src/model/presets.js).

## Steps as text

**TEXT** in PART (or Tab) shows the whole part, a line for each track and a token for each step. In TRACK it shows only the open track, a line per sixteen steps; the number of lines is its length.

While a part plays, the step that is sounding lights up on every line (a held note stays lit under its `_`), including on text you have not applied yet.

```
@len 16
kick:  X... x... X... x...        x hit, X accent, o ghost, . rest, x? = 50%
chat:  xoxo xoxo xoxo xoxX
bass:  . a1 a2' a1   . c2 c3' c2  notes; ! accent, ' ghost
pad:   a3+c4+e4 _ _ _   . . . .   chords with +, _ holds the note
```

A short line repeats to fill the part (`kick: x...` is four on the floor).
**Ctrl+Enter** applies, or turn on **LIVE** to apply as you type.

### Step edit

Press **STEP** (or **Ctrl+E**) to type straight into the steps, like a tracker. A box marks the step cursor; every key is applied at once, sounds the step and can be undone on its own (Ctrl+Z).

| Key | Does |
| --- | --- |
| Arrows | move one step, or to the track above/below (Shift: four steps); a click puts the cursor on a step |
| `x` `X` `o` | hit, accent, ghost (on a melodic track: the last note again) |
| `a`–`g` | a note, the one closest to the last note; Shift makes it sharp |
| `0`–`8` | the octave of the note just written |
| `+` `-` / `[` `]` | a semitone / an octave up or down (drums: velocity up or down) |
| `!` `'` `?` | accent, ghost, 50% chance on or off |
| `.` Delete / Backspace | clear and move on / move back and clear |
| `_` | hold the note before on through this step |
| Space, Enter, Tab | play/stop, hear the track, back to the grid |

Writing moves the cursor on; the keys that change a step (`0`–`8`, `+ - [ ] ! ' ?`) change the one just written. With a MIDI keyboard (the Launchkey), the keys write their note at the cursor in step edit, and keys pressed together make a chord.

## SuperCollider

The built-in sounds are SynthDefs in [`synthdefs/groovebox.scd`](../synthdefs/groovebox.scd).
After changing them, run `./synthdefs/build.sh` (needs SuperCollider's `sclang`).

In the app, TRACK > MORE > **HOW IT IS MADE** shows (read only) the SynthDef the selected track plays; it follows the
track and its machine. A project that carries its own compiled SynthDefs still plays
them, and lists them under the code with **USE ON T#**.

## On a phone

On a phone-sized screen (up to 600 px wide, or a phone held sideways) GRV8 is for playing only: SET, SONG and PART, FILL, the four faders, stop, play and tempo, and a mute per track. The names of the set, the song and the part are on the mode keys; tapping the lit one opens its list. There is no TRACK, and no editing or saving. Tablets and desktops keep the full layout.

## Generative tracks

**GEN ON** on the GEN page (key U) lets a track change a little each time it goes round: a hit moves, appears or leaves, an accent or ghost note, a note steps to a neighbour in the scale. It wanders around its original rather than drifting away from it, and the first step is never dropped. **LOCK** keeps the pattern you hear, as ordinary steps; UNDO brings back the one before GEN. A step you change by hand while GEN is on becomes part of the original.

| Knob | Does |
|---|---|
| HITS, ROTATE | spread that many hits evenly over the bar (a Euclidean rhythm), then turn the bar |
| DICE | a new phrase for every number: notes from the scale on bass and leads, accents and ghosts on drums. OFF keeps your own notes |
| RANGE, SCALE, ROOT | which notes the steps, DICE and GEN use (ROOT AUTO is the song's root, worked out from all its melodic notes; the knob shows it) |
| EVOLVE | how much the track changes each time |

Turning HITS, ROTATE or DICE always starts from the pattern as it was before you touched them, so
turning back returns it, and UNDO takes back a whole knob move.

## Layout

```
synthdefs/      SynthDef sources (sclang) and build script
web/            the app (Vite, plain JS)
  src/engine/   OSC and the WASM engine (SuperSonic)
  src/seq/      lookahead sequencer
  src/model/    machines, project, notation, SynthDef parsing
  src/ui/       screen, encoders, views
  src/midi/     MIDI: Web MIDI or the apps' CoreMIDI bridge, MIDI out, pickup, and one driver per controller in drivers/
  public/synthdefs/   compiled .scsyndef files (committed)
```

## Licences

GRV8 is released under the GNU Affero General Public License v3.0 or later (see
[LICENSE](../LICENSE)). That matches its engine: SuperSonic (scsynth in WebAssembly) is AGPL-3.0,
and SuperCollider is GPL-3.0. If you host a changed GRV8 for others, the AGPL asks you to
offer them its source.

All sounds are synthesized (no samples from records) and the built-in songs are original.
