# Original line drawing of the Launchkey 49 MK4 panel, in the 2000 x 840 frame the callouts use.
INK = '#111114'
def draw():
    s = []
    R = lambda x, y, w, h, fill='#fff', rx=4, sw=2.4: s.append(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{rx}" fill="{fill}" stroke="{INK}" stroke-width="{sw}"/>')
    # body
    R(6, 84, 1988, 712, '#ececef', 14, 3.2)
    # pitch and mod wheels
    for x in (58, 150):
        R(x, 113, 40, 164, '#fff', 6)
        R(x + 6, 170, 28, 50, '#cfcfd4', 4, 1.6)
    # octave + and -
    R(223, 112, 39, 60); R(223, 220, 39, 60)
    s.append(f'<text x="242.5" y="150" text-anchor="middle" class="lblb" font-size="26">+</text>')
    s.append(f'<text x="242.5" y="258" text-anchor="middle" class="lblb" font-size="26">&#8722;</text>')
    # faders
    caps = [232, 200, 150, 166, 140, 215, 182, 168, 195]
    for i, c in enumerate(caps):
        x = 324 + i * 65.75
        for t in range(9):
            y = 128 + t * 16
            s.append(f'<line x1="{x-30}" y1="{y}" x2="{x-20}" y2="{y}" stroke="{INK}" stroke-width="1.2"/>')
        s.append(f'<rect x="{x-3}" y="115" width="6" height="148" rx="3" fill="{INK}"/>')
        R(x - 17, c - 9, 34, 18, '#fff', 3, 2.2)
        s.append(f'<line x1="{x-12}" y1="{c}" x2="{x+12}" y2="{c}" stroke="{INK}" stroke-width="2"/>')
    # fader buttons
    R(296, 315, 584, 37, '#fff', 5)
    for i in range(8):
        x = 324 + i * 65.75
        s.append(f'<line x1="{x-12}" y1="333" x2="{x+12}" y2="333" stroke="{INK}" stroke-width="3"/>')
        s.append(f'<line x1="{x+33}" y1="320" x2="{x+33}" y2="347" stroke="{INK}" stroke-width="1"/>')
    # screen block
    R(914, 113, 124, 84, '#fff', 5)
    R(946, 120, 62, 38, INK, 2, 1)
    s.append(f'<line x1="976" y1="164" x2="976" y2="192" stroke="{INK}" stroke-width="1"/>')
    s.append(f'<line x1="914" y1="164" x2="1038" y2="164" stroke="{INK}" stroke-width="1"/>')
    # track arrows
    R(914, 228, 124, 36, '#fff', 5)
    s.append(f'<path d="M952 238 l-8 8 l8 8 M1000 238 l8 8 l-8 8" fill="none" stroke="{INK}" stroke-width="2.4"/>')
    s.append(f'<line x1="976" y1="232" x2="976" y2="260" stroke="{INK}" stroke-width="1"/>')
    # scale / chord block
    R(914, 272, 124, 79, '#fff', 5)
    s.append(f'<path d="M976 276 V347 M918 311 H1034" stroke="{INK}" stroke-width="1"/>')
    # knobs
    for i in range(8):
        x = 1147 + i * 65.8
        s.append(f'<circle cx="{x}" cy="155" r="17" fill="#fff" stroke="{INK}" stroke-width="2.4"/>')
        s.append(f'<line x1="{x}" y1="155" x2="{x}" y2="140" stroke="{INK}" stroke-width="2.4"/>')
    # knob page arrows
    R(1643, 115, 37, 82, '#fff', 5)
    s.append(f'<path d="M1654 140 l7.5 -7 l7.5 7 M1654 172 l7.5 7 l7.5 -7" fill="none" stroke="{INK}" stroke-width="2.2"/>')
    # pad arrows (left) and right arrow / function
    R(1074, 228, 37, 123, '#fff', 5)
    s.append(f'<path d="M1085 262 l7.5 -7 l7.5 7 M1085 316 l7.5 7 l7.5 -7" fill="none" stroke="{INK}" stroke-width="2.2"/>')
    R(1643, 228, 37, 123, '#fff', 5)
    s.append(f'<path d="M1658 250 l7 7.5 l-7 7.5" fill="none" stroke="{INK}" stroke-width="2.2"/>')
    # pads
    for row, y in ((0, 229), (1, 294)):
        for i in range(8):
            x = 1147 + i * 65.8
            R(x - 27, y, 54, 55, '#f7f7f9', 4, 2.2)
    # right buttons: 2x2 then transport 2x2
    R(1716, 183, 125, 80, '#fff', 5); R(1716, 272, 125, 79, '#fff', 5)
    s.append(f'<path d="M1778.5 187 V259 M1720 223 H1837 M1778.5 276 V347 M1720 311.5 H1837" stroke="{INK}" stroke-width="1"/>')
    s.append(f'<rect x="1741" y="285" width="13" height="13" fill="{INK}"/>')
    s.append(f'<path d="M1741 322 l13 8 l-13 8 z" fill="{INK}"/>')
    s.append(f'<circle cx="1809" cy="330" r="7" fill="{INK}"/>')
    s.append(f'<path d="M1801 296 h16 v-9 h-16 m4 -4 l-4 4 l4 4" fill="none" stroke="{INK}" stroke-width="2"/>')
    # keys: 29 white keys, C to C
    x0, x1, y0, y1 = 60, 1940, 386, 766
    w = (x1 - x0) / 29
    s.append(f'<rect x="{x0}" y="{y0}" width="{x1-x0}" height="{y1-y0}" fill="#fff" stroke="{INK}" stroke-width="2.4"/>')
    for k in range(1, 29):
        x = x0 + k * w
        s.append(f'<line x1="{x:.1f}" y1="{y0}" x2="{x:.1f}" y2="{y1}" stroke="{INK}" stroke-width="1.6"/>')
    for k in range(28):
        if k % 7 in (2, 6):  # no black key after E and B
            continue
        x = x0 + (k + 1) * w
        s.append(f'<rect x="{x-w*0.3:.1f}" y="{y0}" width="{w*0.6:.1f}" height="240" rx="2" fill="{INK}"/>')
    return ''.join(s)
