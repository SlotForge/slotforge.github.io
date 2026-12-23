"""The surfaces behind the four racing labels on the homepage cards: slot rails, circuit traces, burnt rubber and a muddy tread. Each is only the drawing; colour, fade and strength are in design.css, the same for all four. Usage: python scripts/make-tracks.py"""
import random
from pathlib import Path
out = Path(__file__).resolve().parent.parent / 'public/assets/cards'
W, H = 480, 170
def svg(defs, body): return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMax slice"><defs>{defs}</defs>{body}</svg>\n'
def rough(i, freq, scale, seed): return f'<filter id="{i}" x="-5%" y="-20%" width="110%" height="140%"><feTurbulence type="fractalNoise" baseFrequency="{freq}" numOctaves="3" seed="{seed}"/><feDisplacementMap in="SourceGraphic" scale="{scale}" xChannelSelector="R" yChannelSelector="G"/></filter>'

# Burnout: two wide slicks laid down on grey asphalt.
r = random.Random(4); g = ''
def slick(top, h):
    edge = lambda y, d: ' '.join(f'{x},{y + d * r.uniform(0, 3.5):.1f}' for x in range(-20, W + 21, 10))
    a = edge(top, -1); b = ' '.join(reversed(edge(top + h, 1).split()))
    return f'<polygon points="{a} {b}" fill="#0b0b0d" opacity=".96"/>'
for top, h in ((42, 40), (101, 54)):
    g += slick(top, h)
    for _ in range(20):  # fine grooves, where the asphalt shows through the rubber
        y = top + r.uniform(3, h - 3); x = r.uniform(-60, W * .85); l = r.uniform(80, 340)
        g += f'<rect x="{x:.0f}" y="{y:.1f}" width="{l:.0f}" height="{r.uniform(.6, 1.5):.1f}" fill="#8d9299" opacity="{r.uniform(.12, .38):.2f}"/>'
    for _ in range(16):  # rubber feathering out along the edges
        y = r.choice([top - r.uniform(2, 7), top + h + r.uniform(1, 6)]); x = r.uniform(-40, W * .85)
        g += f'<rect x="{x:.0f}" y="{y:.1f}" width="{r.uniform(50, 220):.0f}" height="{r.uniform(.8, 2):.1f}" fill="#0b0b0d" opacity="{r.uniform(.35, .8):.2f}"/>'
(out / 'track-drag.svg').write_text(svg('', f'<g transform="rotate(-3 240 85)"><rect x="-20" y="-20" width="{W+40}" height="{H+40}" fill="#7fae95" opacity=".75"/>{g}</g>'), encoding='utf8')

# Rally: two knobbly tyres through the dirt.
r = random.Random(11); g = ''
for top, h in ((30, 52), (92, 66)):
    g += f'<rect x="-20" y="{top}" width="{W+40}" height="{h}" fill="#4a2e14" opacity=".95"/>'
    m = top + h / 2; b = h / 2 - 3
    for x in range(-40, W + 40, 23):  # tread blocks: an arrow of two knobs and a shoulder block on each side
        for s in (-1, 1):
            g += f'<path d="M{x+15} {m+s*2:.1f}h11l-9 {s*b*.58:.1f}h-11z" fill="#2b190c" opacity=".8"/><path d="M{x+3} {m+s*b*.7:.1f}h13l-3 {s*b*.3:.1f}h-13z" fill="#2b190c" opacity=".8"/>'
            g += f'<path d="M{x+15} {m+s*2:.1f}l-9 {s*b*.58:.1f}" stroke="#94663a" stroke-width="1.2" opacity=".45"/>'
specks = ''
for _ in range(150):  # thrown-up dirt
    y = r.choice([r.gauss(26, 9), r.gauss(87, 4), r.uniform(8, 60)]); q = r.uniform(.7, 3.4) * (1 if y > 16 else .6)
    specks += f'<ellipse cx="{r.uniform(0, W):.0f}" cy="{y:.0f}" rx="{q*1.3:.1f}" ry="{q:.1f}" fill="{r.choice(["#4a2e14", "#6b4522", "#3a220e"])}" opacity="{r.uniform(.6, 1):.2f}"/>'
(out / 'track-rally.svg').write_text(svg(rough('r', '.06', 7, 8), f'<g filter="url(#r)" transform="rotate(-3 240 85)">{g}{specks}</g>'), encoding='utf8')

# Analogue: two slots, each between its pair of metal rails.
g = ''
for m in (62, 128):
    g += f'<rect x="-20" y="{m-21}" width="{W+40}" height="42" fill="#1a0a05" opacity=".75"/><rect x="-20" y="{m-3.5}" width="{W+40}" height="7" fill="#050201"/>'
    for y in (m - 12, m + 9): g += f'<rect x="-20" y="{y}" width="{W+40}" height="3.4" fill="#c98a5c"/><rect x="-20" y="{y}" width="{W+40}" height="1" fill="#ffe0bd"/>'
(out / 'track-analogue.svg').write_text(svg('', f'<g transform="rotate(-3 240 85)">{g}</g>'), encoding='utf8')

# Digital: circuit traces that step up and down, ending in a pad.
r = random.Random(21); g = ''
for i, y in enumerate(range(26, 172, 13)):
    x = r.uniform(-30, 60); d = f'M{x:.0f} {y}'; yy = y
    for _ in range(r.randint(2, 3)):
        x += r.uniform(60, 130); s = r.choice([-13, 13]); d += f'H{x:.0f}l13 {s}'; x += 13; yy += s
    x += r.uniform(30, 110); d += f'H{x:.0f}'
    c = r.choice(['#1fb6d0', '#27d3ee', '#148aa3'])
    g += f'<path d="{d}" fill="none" stroke="{c}" stroke-width="2.4"/><circle cx="{x+5:.0f}" cy="{yy}" r="4.5" fill="none" stroke="{c}" stroke-width="2.4"/>'
(out / 'track-digital.svg').write_text(svg('', f'<g transform="rotate(-3 240 85)">{g}</g>'), encoding='utf8')
