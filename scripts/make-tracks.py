"""Tyre tracks behind the Drag and Rally labels on the homepage cards: burnt rubber and a muddy tread. Usage: python scripts/make-tracks.py"""
import random
from pathlib import Path
out = Path(__file__).resolve().parent.parent / 'public/assets/cards'
W, H = 480, 170
# Everything fades in from nothing at the top, so the screenshot runs softly into the track.
MASK = f'<linearGradient id="mg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000"/><stop offset=".3" stop-color="#3a3a3a"/><stop offset=".62" stop-color="#b8b8b8"/><stop offset=".85" stop-color="#f4f4f4"/></linearGradient><mask id="m" maskUnits="userSpaceOnUse" x="0" y="0" width="{W}" height="{H}"><rect width="{W}" height="{H}" fill="url(#mg)"/></mask>'
def svg(defs, body): return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMax slice"><defs>{defs}{MASK}</defs><g mask="url(#m)">{body}</g></svg>\n'
def rough(i, freq, scale, seed): return f'<filter id="{i}" x="-5%" y="-20%" width="110%" height="140%"><feTurbulence type="fractalNoise" baseFrequency="{freq}" numOctaves="3" seed="{seed}"/><feDisplacementMap in="SourceGraphic" scale="{scale}" xChannelSelector="R" yChannelSelector="G"/></filter>'
def fade(c, a, b): return f'<linearGradient id="f" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{c}" stop-opacity="0"/><stop offset=".45" stop-color="{c}" stop-opacity="{a}"/><stop offset="1" stop-color="{c}" stop-opacity="{b}"/></linearGradient>'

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
grit = ''.join(f'<circle cx="{r.uniform(0, W):.0f}" cy="{r.uniform(26, H):.0f}" r="{r.uniform(.5, 1.5):.1f}" fill="{r.choice(["#8b9097", "#a5aab0", "#2b2e33"])}" opacity="{r.uniform(.3, .8):.2f}"/>' for _ in range(330))
asphalt = '<linearGradient id="f" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#565b62" stop-opacity="0"/><stop offset=".2" stop-color="#565b62" stop-opacity=".85"/><stop offset=".34" stop-color="#565b62"/><stop offset="1" stop-color="#454a50"/></linearGradient>'
(out / 'track-drag.svg').write_text(svg(asphalt, f'<rect width="{W}" height="{H}" fill="url(#f)"/>{grit}<g transform="rotate(-3 240 85)">{g}</g>'), encoding='utf8')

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
(out / 'track-rally.svg').write_text(svg(fade('#2e1b0a', .5, .9) + rough('r', '.06', 7, 8), f'<rect width="{W}" height="{H}" fill="url(#f)"/><g filter="url(#r)" transform="rotate(-3 240 85)">{g}{specks}</g>'), encoding='utf8')
