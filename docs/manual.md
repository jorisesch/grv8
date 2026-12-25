# GRV-8 manual

Everything the app does, page by page. The short version is in the [README](../README.md).
The illustrated manual for players is at [www.esch.nyc/grv8/manual](https://www.esch.nyc/grv8/manual/) (`web/public/manual/`); keep the two in step.

## Songs

**SONGS** is a flat list of every song. **SETS** is structured: a set is an ordered list of songs that DJ mode plays from top to bottom. The built-in sets are one table, `SETS` in [`web/src/model/songs.js`](../web/src/model/songs.js). Your own sets, changes to built-in sets and songs you kept are in localStorage (`grv8.sets.v1`, `grv8.songs.v1`), handled by [`web/src/model/sets.js`](../web/src/model/sets.js) and the dialogs in [`web/src/ui/sets.js`](../web/src/ui/sets.js).

A set can be made, renamed, copied, deleted, reordered (drag the grip) and given any song, twice if you like, also while it plays. **KEEP THE OPEN SONG** puts a copy of the project in the list; keeping it under the same name again replaces that copy. A changed built-in set stores only its own order, so RESET brings the original back. On a phone, sets are for playing only.

Both load a song (Ctrl+Z brings yours back). PLAY runs the whole arrangement; press PART to loop one part instead. UMBRA and INFINITY are sets of one song that plays forever, so picking one also switches DJ on. The built-in songs live in
[`web/src/model/songs.js`](../web/src/model/songs.js), [`songs-more.js`](../web/src/model/songs-more.js), [`songs-edm.js`](../web/src/model/songs-edm.js) and [`songs-prog.js`](../web/src/model/songs-prog.js) as plain notation, and are a good place to copy ideas from:

**NEW SONG** in the top bar starts a clean song: one empty 16-step part, no chain, fills or scenes. **EMPTY** uses the eight starter sounds at 120 BPM; **KEEP THESE SOUNDS** keeps the open song's tracks, tempo and master and clears every note. Ctrl+Z brings the old song back. (`emptyProject` in [`web/src/model/project.js`](../web/src/model/project.js).)

**FORM** in the song panel rearranges the song's parts into another shape: classic, short,
big build, double drop, breakdown, journey or DJ tool. It picks parts by name (INTRO, VERSE,
BUILD, DROP, BREAK, OUTRO and similar), so it works on your own songs too. Forms live in
[`web/src/model/forms.js`](../web/src/model/forms.js).

## On an iPad

The app is touch-ready: tap step keys, drag encoders, hold a step to lock a value, double-tap an
encoder to reset it. Three ways to get it onto the iPad:

* Serve the built app (`npm run build`, then host `web/dist/` anywhere with HTTPS) and use
  **Share → Add to Home Screen** in Safari. After one visit online it also works offline.
* On the same network as your computer: `npm run dev -- --host` and open `http://<computer>:5173`
  (no offline use, and Safari needs HTTPS for home-screen installs).

* As a real app that works with no network: [`ipad/`](../ipad/README.md) wraps the built app for Xcode.
  With a free Apple ID the install lasts 7 days; `./ipad/install.sh` puts it back with one command.

Songs are saved in the browser on each device; use **SAVE** / **LOAD** to move them between devices.

## Playing

* **Space** play / stop · **P** perform ⇄ edit · **1–0** select track (in PERFORM: play a part) · **Shift+number** mute · **Q W E R T Y** pages · **Tab** grid ⇄ code · **F** (hold) fill · **G** (hold) stutter · **Ctrl+Z** undo · **Ctrl+Shift+Z** redo (keyboard only: there are no buttons for them)
* **Step keys**: click to toggle a trig. Hold (or right-click / shift-click) to select steps, then turn encoders to **lock** a parameter on just those steps. Double-click an encoder to remove its lock.
* **TRIG** page: note, velocity, length, probability and retrig (2 to 8 hits inside the step) of the selected steps; part length, swing and tempo.
* **NOTE** page (key N): the notes of the selected track across the whole screen, sixteen steps at a time. Each row is a note of the scale (SCALE and ROOT on the GEN page; ALL 12 for every semitone), so a drag stays in key; Shift moves octaves. In a chord only the note you drag moves; the NOTE knob moves the whole chord. Tap an empty spot to add a note; above or below a note that makes a chord. Tap a note to remove it. Hold a note to select its step for the knobs. For higher or lower notes, drag an empty spot or the note names, scroll, or press ↑ ↓; an arrow at the edge marks a note out of view. A drum track shows how hard each step hits.
* **SRC** page: the track's sound (machine). **MIX**: level, pan, reverb/delay sends, transpose. **MST**: master bus, sidechain duck, reverb, delay, filters. The bars on the screen can be dragged too: on MIX each bar is one track's level, on SRC, FX, MST and HOT each bar is the knob below it.
* **Hot knobs** (the row above the step keys) work on the whole mix, for playing live: **FILTER** (left closes a low pass, right opens a high pass, the middle is off), **ECHO** (throws the mix into the tempo delay), **WASH** (dissolves it into a big reverb) and **RISE** (build-up noise while the bass thins out; it springs back to zero when you let go, for the drop). Double-click one to reset it. They are smoothed in the engine and are not saved with the song.
* **FX** page: insert effects for the track: overdrive, sample-rate crush, low pass and high pass. They lock per step like any other control.
* **LFO** page: two LFOs per track. The MOVES knob picks what the LFO moves: any SRC, MIX or FX control of that track. SHAPE is sine, triangle, ramp, square or random; EVERY is the length of one cycle in steps or bars; DEPTH is how far it swings around the control's own setting (negative turns it upside down). The screen shows the highest and lowest value it reaches and a dot running along the shape. LFOs run inside the engine in time with the tempo, so a note keeps moving while it sounds, a held pad included. Level and transpose are the exception: those are set once per note.
* **Step locks** (the red bars): a step can hold its own knob values. Hold a step key (or right-click it), open SRC, FX or MIX and turn a knob: only that step changes, and it gets a red bar. The line under the step keys lists what a selected or hovered step holds. Double-click a LOCKED knob to remove its value; tap the step again when done.
* **Copy a step**: hold a step, press COPY (Ctrl/Cmd+C), hold another step (shift-click for several) and press PASTE (Ctrl/Cmd+V). It copies accent and velocity, length, chance, retrig and the step's own knob values and keeps the target's note; PASTE+NOTE (Ctrl/Cmd+Shift+V) takes the note too.
* **Slides** (ACID machine only): a note of LEN 2 or more that reaches the next note makes that one slide in; such steps show a small arrow.
* **REC** records knob moves: while the song plays, turn a SRC, MIX or FX knob and the value is written into every trig of that track as it passes. TOOLS → CLEAR LOCKS removes them again.
* **TOOLS** (next to the parts) works on the selected track in the current part: euclidean rhythm, random pattern, shift left / right, reverse, thin out, clear, and double the part length. All of it can be undone.
* **Parts**: click a part to play it next (it switches at the end of the current one). **FILL** swaps in the fill part's steps while held, in time with the bar; a tap plays the fill to the end of the bar. **SONG** plays the form.
* **The form** is the row of slots under the play modes: which part plays, in what order, and how often. Drag a part key into the row to add it where it should play (the same part can go in as often as you like), drag a slot to move it, and drag it off the row (or press ×) to take it out. Click ×N to change its repeats. All of it works while the song plays: the slot you hear stays the slot you hear, and if you take that one out it finishes first. Escape cancels a drag. On a touch screen, a row long enough to scroll wants a short press before it drags. The code is in [`web/src/ui/form.js`](../web/src/ui/form.js) and `editForm` in the sequencer.
* **DJ** (next to SONG, or key **J**) plays the songs of a set in order, each mixed into the next. At its end a set of your own starts again; a built-in one carries on into the next. UMBRA and INFINITY mix one episode of themselves into the next, forever; in a set with other songs they play one episode and move on. Choose SONG to repeat the current song or episode, or PART to loop a part. The line under the play modes shows the set, the song and what comes next.
* **INFINITY** and **UMBRA** generate fresh episodes with gradual tempo changes and related keys. INFINITY explores several styles. UMBRA opens with granular pads and rotates through three PENUMBRA kits over synthesized 909 drums.
* After an hour of playback without user input, GRV-8 asks “Are you still there?” Playback continues while the question is open. Yes resets the hour and No stops playback.
* **Fills**: FILL PART ± marks the current part as a fill; a song can have several, and the button next to it picks which one FILL plays. Press **F** on a track to light it: with F lit on some tracks, FILL changes only those tracks and the rest carry on. With no F lit, FILL changes every track. Hold that button for a new drum fill, led by the kick: it is added to the song as one more fill part (FILL 4, FILL 5, ...) and nothing is replaced. Every built-in song keeps the fill and the build it was written with, and adds two drum fills (FILL 2, FILL 3) and a second build (BUILD 2, played the second time the chain builds); which moves a song gets is in [`web/src/model/song-moves.js`](../web/src/model/song-moves.js).
* **STUTTER** (hold) loops the last sixteenth note of the whole mix. Release to return to the live groove.
* **Tracks**: **+TRACK** adds a track (up to 16), CPY copies the selected one, NME renames it, DEL removes it. **+PART** makes a new empty part. **SCENES** 1 to 4 remember which tracks are muted and which are soloed. Mute or solo some tracks with M and S, then tap an empty scene number to save that; tap a lit number to get it back, hold a number to overwrite it, and CLR then a number empties it. The line under the row says what each scene holds, and hovering a scene outlines the M and S buttons it would change.

## Perform

**PERFORM | EDIT** in the top bar (key **P**) switches between a page for playing a set and the one for writing it; the choice is remembered (`grv8.mode.v1`). A phone has no switch: its one layout is for playing. The code is in [`web/src/ui/perform.js`](../web/src/ui/perform.js).

* The form runs, and from song to song. A part pad jumps to that part when the current one ends, onto its next slot in the form (`slotAhead`), and the form goes on from there. The pad that plays loops its part; tapped again it lets the form run on. If SONG was chosen under EDIT, the song repeats instead of moving on through the set.
* **NOW** and **NEXT** show the song that plays and the one that comes next, each with its kit. NEXT follows the set until a song is picked for it (`App.cueSong`); a song from outside the set is a guest, and after it the set goes on where it was. The kit picked for NEXT is worn from the first bar of the mix. While the music plays, SET also picks the next song.
* **MIX IN** starts the DJ mix when the part that plays ends (`Sequencer.mixNext`), out of that part when it has a kick. A second tap takes it back. Stopped, it reads LOAD and loads the next song.
* Each fill has its own pad: hold it, or tap for a fill to the end of the bar. Track pads mute on the press; while a track is soloed they end the solo. Scenes work as under EDIT. The four hot controls are faders that move with the finger from where they are.

## MIDI controllers

GRV-8 drives a **Novation Launchkey MK4** (built for the 49; the 61 works the same, the 25 and 37
have no faders). Plug it in and press power: GRV-8 finds it, puts it in DAW mode and lights it up.
It works in Chrome on a computer (Chrome asks once for permission to use MIDI devices: allow it,
the keyboard's screen needs it), and in the iPad and Mac apps ([`ipad/`](../ipad/README.md)). Safari
has no MIDI, so on an iPad or Mac without Chrome use the app.

| On the Launchkey | In GRV-8 |
| --- | --- |
| Pads, top row | Parts 1 to 8: tap to play next. The part playing is bright, the one queued flashes. ▲ ▼ next to the pads page to parts 9 to 16 |
| Pads, bottom row | Select a track and hear it (white is selected, dim red muted). Shift + pad: solo (yellow) |
| Buttons under faders 1 to 8 | Mute the track of the fader above: lit plays, dark is muted. Shift + button: F, the fill arm (orange) |
| Track ◀ ▶ | Move faders, buttons and bottom pads between tracks 1 to 8 and 9 to 16 |
| Faders 1 to 8 | Track levels |
| Fader 9 | Master volume |
| Button 9 | Pick the next fill part |
| Knobs 1 to 8 | The eight encoders of the page on screen, left to right. Shift turns them finely |
| Knob page ▲ ▼ | Previous / next page: TRIG NOTE SRC MIX FX LFO GEN MST HOT |
| Scene ▶ (right of the pads) | FILL: tap plays the fill to the end of the bar, hold keeps it going |
| Function | STUTTER loops the last sixteenth of the mix while held |
| Play, Stop, Record, Loop | Play, stop, REC, SONG on/off |
| Undo | Undo. Shift + Undo: redo |
| Pitch wheel | Hot FILTER: down closes a low pass, up opens a high pass, letting go turns it off |
| Mod wheel | Hot RISE |
| Keys | Play the selected track. Synths hold as long as the key is down |

A one-page printable manual is in [`docs/launchkey/`](launchkey/GRV-8-Launchkey-manual.pdf).

**Faders pick up.** A fader does nothing until it reaches the value it controls, so loading a
song or turning a knob on screen never makes the sound jump. The keyboard's screen says which
way to move it. The knobs turn the value from wherever it is, so they never jump either.

The code is in `web/src/midi/`. Each controller is one driver file in `web/src/midi/drivers/`;
see the notes at the top of `drivers/index.js` to add one.

## MIDI out

Any track can play an external synth. Select the track, choose **MIDI OUT…** at the bottom of the
machine menu and pick a channel. The same list has OUTPUT (which synth, remembered on this device)
and TIMING. The **MIDI** button next to the menu opens the list again; picking a machine brings the
built-in sound back. It works where MIDI in works: Chrome on a computer, and the Mac and iPad apps.

* **What is sent**: notes with velocity, CC 7 for LEVL and CC 10 for PAN on the track's channel. Drum
  tracks send their General MIDI note (kick 36, snare 38, clap 39, hat 42, open hat 46). When several
  tracks share a channel, LEVL scales the velocity instead. Tied ACID notes overlap, so a mono synth slides.
* **Clock**: while a song with a MIDI track plays, the output also gets start, clock (24 a beat) and stop.
* **Timing**: notes are stamped with the moment GRV-8's own sound is heard. A synth that answers late is
  pulled forward with a negative TIMING, in ms.
* **Unplugged**: the track plays its built-in sound (it reads `MIDI 3 OFF`) until the synth is back.
* **A synth app on the same Mac**: open Audio MIDI Setup, Window > Show MIDI Studio, double-click IAC
  Driver and tick "Device is online". It then shows up as an output, and the synth app listens to it.

The SRC and FX pages, reverb, delay and the HOT knobs work on GRV-8's own sound, so they do not reach
the external synth. The code is in `web/src/midi/out.js`.

## Kits and presets

**KITS** in the top bar swaps every sound in the song for a kit while the patterns stay: 808, 909, acid, trance, supersaw, techno, garage, synthwave and digital. The 808 kit's drums copy how the real machine's circuits work: a pulse rings a tuned filter for the kick, snare and toms, the hats and cymbal come from six square waves at the 808's odd pitches, the cowbell from two of them (540 and 800 Hz), and every hit drifts a hair in pitch. A kit finds each track by what it does (kick, snare, hat, bass, lead, pad...), so it works on any song. Every song comes with its own sounds: **ORIGINAL** at the top of the list brings them back, the dot marks what is on, and the button reads `KIT: 808` while a kit is on. SAVE AS KIT keeps the current song's sounds as your own kit.

**KEEP** (at the top of KITS while a kit is on) makes that kit the song's own: ORIGINAL now means this kit, and the song opens with it from then on, from SONGS, SETS and in DJ mode, on this device. **AS IT CAME** brings back the sounds from before. Undo takes back either one. UMBRA and INFINITY write themselves afresh, so there KEEP lasts for the open episode. Kept kits are in localStorage (`grv8.songkits.v1`), per song, see `saveSongKit` in [`web/src/model/sets.js`](../web/src/model/sets.js).

**PRESET** next to the machine list has ready-made sounds for the selected track's machine, and saves your own. Kits and presets you save stay in the browser on that device.

The machine list is in groups that fold (DRUMS, 808, SYNTHS, UMBRA, SAMPLES, FX) and opens at the group of the machine that is on.

Machines: kick, clap, snare, hat, perc, tom, cymbal, sweep; the 808 drums BD8, SD8, CP8, HH8 (closed or open by its decay), CY8, CB8 (cowbell) and TM8 (toms and congas); bass, acid (303 style: tie two notes and the second slides, accents open the filter), FM bass, stab (supersaw), ssaw (a wide supersaw of eighteen saws), wave (scans a row of waveforms like a wavetable), vox (a talkbox-like voice: VOWL picks a vowel, TALK moves it during each note, and an LFO on VOWL makes it speak), pad and pluck. The sampler (SMPL) plays 15 built-in samples: shouts (HEY, HA, HUH), an orchestra hit, a brass stab, a choir, metal, anvil, hammer, glass, steam, boom, a gated snare, radio chatter and a chain. SMPL picks the sample, notes set its speed (C4 = as recorded, so ORCH and BRASS play riffs), STRT moves the start point, BACK plays it backwards and CUT stops each hit at the end of its step for hard chopped stutters; lock SMPL on single steps to chop between samples. The samples are synthesized in [`synthdefs/samples.scd`](../synthdefs/samples.scd) (re-render with `synthdefs/build-samples.sh`), none are taken from records. Sources are in [`synthdefs/groovebox.scd`](../synthdefs/groovebox.scd); kits and presets in [`web/src/model/presets.js`](../web/src/model/presets.js).

## Live code

Press **CODE** (or Tab). Each line is a track, each token a 16th step:

While a part plays, the step that is sounding lights up on every line of the code view (a held note stays lit under its `_`), including on text you have not applied yet.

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

In the app, **SC** shows (read only) the SynthDef the selected track plays; it follows the
track and the MACHINE menu. A project that carries its own compiled SynthDefs still plays
them, and lists them under the code with **USE ON T#**.

## On a phone

On a phone-sized screen (up to 600 px wide, or a phone held sideways) GRV-8 is for playing only: the parts (tap to switch), FILL and STUTTER, the four hot knobs, a mute (M), fill (F) and evolve (G) button per track, and the song chain. The bar at the bottom has the name of the song (tap it for the song list), stop, play and the tempo; SONGS, KITS and LOAD are at the top.

There is no editing on a phone, and no scenes: the screen, the knob pages, the step keys, the code and SC views and the buttons that change a song are left to bigger screens. Messages appear as a strip above the bar. Tablets and desktops keep the full layout.

## Track length

**STPS** on the TRIG page is the length of the selected track in the current part: 4, 8, 16, 32, 48 or 64 steps. Going too short and straight back in one turn keeps the steps. The part is as long as its longest track; shorter tracks keep their steps and loop inside it (drawn fainter on the screen), so a 32-step bass line can run over 16-step drums, and a hat of 4 or 8 steps can loop under everything. A longer track starts as a repeat of what it had. TOOLS > DOUBLE LENGTH doubles every track.

## Generative tracks: G and the GEN page

Every track has a small **G** (for GEN) next to M, S and F. Lit, the track evolves: each time it
loops it changes a little (a hit moves, appears or leaves, an accent or ghost note, a note steps
to a neighbour in the scale). It wanders around its original rather than drifting away from it,
and the first step is never dropped.

- **Tap G again**: G goes off and the original pattern comes back, in every part.
- **Hold G** (or shift-click): G goes off and the track keeps what you hear, as ordinary steps
  you can edit by hand. That version is then the pattern.

A step you change by hand while G is lit becomes part of the original.

The **GEN** page (key U) holds the knobs, all for the selected track in the part you are editing:

| Knob | Does |
|---|---|
| HITS, ROT | spread that many hits evenly over the bar (a Euclidean rhythm), then turn the bar |
| DICE | a new phrase for every number: notes from the scale on bass and leads, accents and ghosts on drums. OFF keeps your own notes |
| RANGE, SCALE, ROOT | which notes NOTE, DICE and evolving use (ROOT AUTO is the song's root, worked out from all its melodic notes; the knob shows it) |
| EVOLVE | how much a G track changes per loop |
| BACK | hear one of the last 8 versions of an evolving track again. Hold G to keep it |

Turning HITS, ROT or DICE always starts from the pattern as it was before you touched them, so
turning back returns it, and UNDO takes back a whole knob move.

## AI help (optional)

The **AI** bar under the code editors asks Claude to write or change the current
part ("make the hats busier", "write a 32-step acid drop"), or to write a SynthDef.
Set your Anthropic API key with **KEY**; it is stored only in this browser's
localStorage and sent only to api.anthropic.com. Every change is undoable.

The key is an Anthropic API key from console.anthropic.com (it starts with
`sk-ant-`) on an account with credit. A Claude.ai login or subscription does not
include one. When a request fails, the status line says why and what to do
(no key, key rejected, no credit, rate limit, or api.anthropic.com unreachable).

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

GRV-8 is released under the GNU Affero General Public License v3.0 or later (see
[LICENSE](../LICENSE)). That matches its engine: SuperSonic (scsynth in WebAssembly) is AGPL-3.0,
and SuperCollider is GPL-3.0. If you host a changed GRV-8 for others, the AGPL asks you to
offer them its source.

All sounds are synthesized (no samples from records) and the built-in songs are original.
