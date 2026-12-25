# The panel: an original line drawing of the Launchkey 49 MK4 (panel.py) with numbered
# callouts on top. Coordinates are in a 2000 x 840 frame.
from panel import draw
INK = '#111114'
o = []
def line(pts):
    d = ' '.join(f'{x},{y}' for x, y in pts)
    o.append(f'<polyline points="{d}" fill="none" stroke="#fff" stroke-width="7" stroke-linejoin="round"/>'
             f'<polyline points="{d}" fill="none" stroke="{INK}" stroke-width="2.6" stroke-linejoin="round"/>')
    x, y = pts[-1]
    o.append(f'<circle cx="{x}" cy="{y}" r="5.5" fill="{INK}" stroke="#fff" stroke-width="2"/>')
def bracket(x0, x1, y, up=True):
    t = 9 if up else -9
    o.append(f'<path d="M{x0} {y+t} V{y} H{x1} V{y+t}" fill="none" stroke="#fff" stroke-width="7"/>'
             f'<path d="M{x0} {y+t} V{y} H{x1} V{y+t}" fill="none" stroke="{INK}" stroke-width="2.6"/>')
def dot(n, x, y):
    o.append(f'<circle cx="{x}" cy="{y}" r="19" fill="#fff" stroke="{INK}" stroke-width="3.4"/>'
             f'<text x="{x}" y="{y+7.4}" text-anchor="middle" class="num">{n}</text>')
def call(n, x, y, *pts):
    if pts: line([(x, y), *pts])
    dot(n, x, y)
TOP, LOW = 26, 446
# what GRV8 shows on the pads
for i, t in enumerate(['INTRO', 'BUILD', 'DROP', 'BREAK', 'FILL', 'OUTRO']):
    o.append(f'<text x="{1147 + i * 65.8:.0f}" y="261" text-anchor="middle" class="pad">{t}</text>')
for i, t in enumerate(['KICK', 'CLAP', 'HAT', 'BASS', 'ACID', 'STAB', 'PAD']):
    o.append(f'<text x="{1147 + i * 65.8:.0f}" y="327" text-anchor="middle" class="pad">{t}</text>')
call(16, 77, TOP, (77, 108))
call(17, 170, TOP, (170, 108))
bracket(318, 790, 96); call(5, 554, TOP, (554, 96))
call(6, 850, TOP, (850, 106))
call(19, 975, TOP, (975, 112))
call(13, 886, 180, (926, 180))
call(4, 886, 247, (926, 247))
bracket(1128, 1627, 118); call(8, 1377, TOP, (1377, 118))
call(9, 1662, TOP, (1662, 110))
call(3, 520, LOW, (520, 346))
call(7, 848, LOW, (848, 346))
call(10, 1092, LOW, (1092, 350))
dot(1, 1607, 255)
dot(2, 1607, 321)
call(12, 1662, LOW, (1662, 348))
call(11, 1728, LOW, (1697, 400), (1697, 258), (1682, 258))
call(15, 1912, 203, (1852, 203))
o.append(f'<path d="M1862 280 H1872 V342 H1862" fill="none" stroke="#fff" stroke-width="7"/><path d="M1862 280 H1872 V342 H1862" fill="none" stroke="{INK}" stroke-width="2.6"/>')
call(14, 1912, 311, (1872, 311))
dot(18, 1300, 520)
svg = ('<svg viewBox="0 0 2000 600" xmlns="http://www.w3.org/2000/svg" class="kb">'
       '<defs><linearGradient id="fade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#fff"/></linearGradient></defs>'
       + draw() +
       '<rect x="0" y="548" width="2000" height="54" fill="url(#fade)"/>' + ''.join(o) + '</svg>')
items = [
  ('PARTS & FILLS', [
    (1, 'Top pads', 'Parts 1–8. Tap: play next, at the end of the part. <b>Bright</b> plays, <b>striped and flashing</b> is next, dim waits.'),
    (10, 'Pad ▲ ▼ (left of the pads)', 'Page the top pads to parts 9–16.'),
    (11, '▶ right of the pads', '<b>FILL.</b> Tap: the fill plays to the end of the bar. Hold: it plays until you let go.'),
    (7, 'Button 9 (Arm/Select)', 'Choose the next fill part.'),
  ]),
  ('TRACKS', [
    (2, 'Bottom pads', 'Select a track and hear it: tap them like drum pads. Shift + pad: solo.'),
    (3, 'Buttons under faders 1–8', '<b>Mute</b> the track of the fader above: <b>lit</b> plays, <b>dark</b> is muted. Shift + button: <b>FILL</b> for that track.'),
    (4, 'Track ◀ ▶', 'Move pads, faders and buttons between tracks 1–8 and 9–16.'),
    (5, 'Faders 1–8', 'Track levels, with pickup.'),
    (6, 'Fader 9', 'Master volume, with pickup.'),
  ]),
  ('SOUND', [
    (8, 'Knobs 1–8', 'The eight knobs of the page on screen. Shift + turn: fine.'),
    (9, 'Knob ▲ ▼ (right of the knobs)', 'Previous / next page: STEPS, SOUND, MIX, FX, LFO, GEN, MASTER, faders.'),
    (19, 'Screen', 'Part, page and track. Touch a control to see its name and value.'),
  ]),
  ('PLAY LIVE', [
    (18, 'Keys', 'Play the selected track. Synths hold while the key is down; velocity counts.'),
    (16, 'Pitch wheel', '<b>FILTER</b>: down closes a low pass, up opens a high pass. Let go: off.'),
    (17, 'Mod wheel', '<b>RISE</b>, the build-up. Back to zero for the drop.'),
    (12, 'Function', '<b>STUTTER</b>: loops the last sixteenth of the mix while held.'),
  ]),
  ('TRANSPORT', [
    (14, '■ ▶ and loop', 'Stop and play. <b>Loop</b>: SONG or PART.'),
    (15, 'Undo', 'Undo. Shift + Undo: redo.'),
    (13, 'Shift', 'Hold for the second function of pads, buttons and knobs.'),
  ]),
]
cols = ''.join(
  f'<section class="col"><h3>{h}</h3>' + ''.join(
    f'<div class="it"><span class="n">{n}</span><div><b class="t">{t}</b><span>{d}</span></div></div>' for n, t, d in its
  ) + '</section>' for h, its in items)
html = f'''<!DOCTYPE html>
<html><head><meta charset="utf-8"><title>GRV8 with the Launchkey 49 MK4</title>
<style>
@page {{ size: 297mm 210mm; margin: 0; }}
* {{ box-sizing: border-box; }}
html, body {{ margin: 0; }}
body {{ width: 297mm; height: 210mm; padding: 7.5mm 11mm 7mm; font: 500 7.3pt/1.28 Inter, sans-serif; color: #111114; background: #fff;
  display: flex; flex-direction: column; gap: 2.4mm; letter-spacing: 0.01em; overflow: hidden; }}
header {{ display: flex; align-items: flex-end; justify-content: space-between; border-bottom: 2.2pt solid #111114; padding-bottom: 2mm; }}
h1 {{ font: 800 22pt/1 "Inter Display", Inter, sans-serif; letter-spacing: -0.02em; margin: 0; }}
h1 .dot {{ display: inline-block; width: 0.2em; height: 0.2em; border-radius: 50%; background: #ff4f2e; margin-left: 0.1em; vertical-align: 0.24em; }}
h1 .x {{ font-weight: 300; margin: 0 0.18em; }}
h1 .lk {{ font-weight: 600; }}
.sub {{ font: 500 8pt/1.3 Inter, sans-serif; text-align: right; color: #45454b; }}
.sub b {{ color: #111114; font-family: "JetBrains Mono", monospace; letter-spacing: 0.06em; }}
.kb {{ width: 100%; height: auto; display: block; }}
.kbwrap {{ height: 82mm; display: flex; justify-content: center; }}
.kbwrap svg {{ height: 100%; width: auto; }}
.lbl {{ font-family: Inter, sans-serif; font-weight: 600; letter-spacing: 0.04em; }}
.lblb {{ font-family: Inter, sans-serif; font-weight: 800; letter-spacing: 0.03em; }}
.num {{ font: 800 21px Inter, sans-serif; fill: #111114; }}
.pad {{ font: 800 14.5px Inter, sans-serif; fill: #111114; letter-spacing: 0.02em; }}
.scr {{ font: 700 15px "JetBrains Mono", monospace; fill: #111114; letter-spacing: 0.04em; }}
.cols {{ display: grid; grid-template-columns: 1.05fr 1.15fr 1fr 1.1fr 1fr; gap: 4mm; }}
.col h3 {{ font: 800 7.4pt Inter, sans-serif; letter-spacing: 0.14em; margin: 0 0 1.6mm; padding-bottom: 1mm; border-bottom: 0.8pt solid #111114; }}
.it {{ display: flex; gap: 1.8mm; margin-bottom: 1.1mm; }}
.it .n {{ flex: none; width: 4.6mm; height: 4.6mm; border-radius: 50%; border: 1.1pt solid #111114; font: 800 6.8pt/4.2mm Inter, sans-serif; text-align: center; }}
.it .t {{ display: block; font-weight: 700; font-size: 7.4pt; }}
.it span {{ color: #2a2a30; }}
.foot {{ display: grid; grid-template-columns: 1.15fr 1.25fr 1.2fr; gap: 4mm; margin-top: auto; }}
.box {{ border: 0.9pt solid #111114; border-radius: 1.2mm; padding: 1.6mm 2.6mm; }}
.box h4 {{ margin: 0 0 1.2mm; font: 800 7pt Inter, sans-serif; letter-spacing: 0.14em; }}
.lights {{ display: grid; grid-template-columns: repeat(3, 1fr); gap: 1.2mm 3mm; }}
.sw {{ display: flex; align-items: center; gap: 1.6mm; }}
.sw i {{ flex: none; width: 6mm; height: 4mm; border: 0.9pt solid #111114; border-radius: 0.8mm; display: grid; place-items: center; font: 800 6pt Inter; font-style: normal; }}
.pick {{ display: flex; gap: 3mm; align-items: center; }}
.steps {{ margin: 0; padding-left: 4mm; }}
.steps li {{ margin-bottom: 0.6mm; }}
code {{ font: 600 7pt "JetBrains Mono", monospace; background: #ececf0; padding: 0 0.6mm; border-radius: 0.6mm; }}
.note {{ font-size: 6.4pt; color: #6a6a72; text-align: right; margin-top: -1.6mm; }}
</style></head><body>
<header>
  <h1>GRV8<span class="dot"></span><span class="x">×</span><span class="lk">Launchkey 49 MK4</span></h1>
  <div class="sub">One-page controller manual<br><b>PLUG IN · PRESS POWER · PLAY</b></div>
</header>
<div class="kbwrap">{svg}</div>
<div class="note">The pads show an example song: parts on the top row, tracks on the bottom. Settings, Scale, Chord Map, Arp, Fixed Chord, Capture MIDI, Quantise, Metronome and Octave keep their Novation functions.</div>
<div class="cols">{cols}</div>
<div class="foot">
  <div class="box"><h4>READING THE LIGHTS</h4><div class="lights">
    <div class="sw"><i style="background:#fbfbfd"></i>Part playing</div>
    <div class="sw"><i style="background:repeating-linear-gradient(45deg,#77777e 0 1.2mm,#d8d8de 1.2mm 2.4mm)"></i>Part next (flashes)</div>
    <div class="sw"><i style="background:#9a9aa2"></i>Part waiting</div>
    <div class="sw"><i style="background:#fff;border-width:1.8pt"></i>Track selected</div>
    <div class="sw"><i style="background:#4a4a50;color:#fff">M</i>Track muted</div>
    <div class="sw"><i style="background:#dcdce2">S</i>Track solo</div>
  </div><div style="margin-top:1.2mm;color:#45454b">On the keyboard, top pads take each part's colour. Bottom pads: white selected, green plays, dim red muted, yellow solo. A button under a fader goes dark when its track is muted.</div></div>
  <div class="box"><h4>FADERS PICK UP</h4><div class="pick">
    <svg viewBox="0 0 120 56" width="30mm" style="flex:none"><rect x="8" y="26" width="104" height="5" rx="2.5" fill="#fff" stroke="#111114"/>
      <line x1="80" y1="14" x2="80" y2="42" stroke="#111114" stroke-width="2" stroke-dasharray="3 2"/><text x="80" y="10" text-anchor="middle" font-size="9" font-family="Inter" font-weight="800">VALUE</text>
      <rect x="22" y="21" width="16" height="15" rx="2" fill="#4a4a51" stroke="#111114"/><line x1="24" y1="28.5" x2="36" y2="28.5" stroke="#fff" stroke-width="2"/>
      <path d="M42 28.5 H72" stroke="#111114" stroke-width="1.6" marker-end="url(#ah)"/><defs><marker id="ah" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto"><path d="M0 0 L6 3 L0 6z" fill="#111114"/></marker></defs>
      <text x="30" y="50" text-anchor="middle" font-size="9" font-family="Inter" font-weight="800">FADER</text></svg>
    <div>A fader changes nothing until it reaches the value, so the sound never jumps. The keyboard's screen says <b>MOVE UP</b> or <b>MOVE DOWN</b>. Knobs never jump: they turn from where the value is.</div></div></div>
  <div class="box"><h4>START</h4><ol class="steps">
    <li><b>Chrome</b> (Mac or PC): <code>npm run dev</code>, press power, allow MIDI devices when Chrome asks.</li>
    <li><b>iPad / Mac app</b>: <code>./ipad/install.sh --open</code>, pick your iPad or My&nbsp;Mac (Designed for iPad), press Run.</li>
    <li>Plug in the Launchkey by USB. GRV8 says <b>LAUNCHKEY MK4 CONNECTED</b> and lights it up. Safari has no MIDI: use Chrome or the app.</li>
  </ol></div>
</div>
</body></html>'''
open('manual.html', 'w').write(html)
