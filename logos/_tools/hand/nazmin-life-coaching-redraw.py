"""Nazmin Life Coaching logo (redone 1 Dec 2026 at owner request: keep it close to her original): faithful clean-up of her original (SMR Digital, Dec 2026).
The mark is traced from her own logo (nazmin-life-coaching-source.jpg; body traced with potrace, leaves/head/stars refitted as clean shapes at their traced positions), so the figure, leaves, crescent and stars keep their exact shapes.
Wordmark: NAZMIN (Cinzel 600) over LIFE COACHING (Montserrat 500) with rules, as in the original."""
import os, sys, json, math
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
D = os.path.dirname(os.path.abspath(__file__))
FONTS = os.path.join(D, 'ttf') if os.path.isdir(os.path.join(D, 'ttf')) else os.path.join(D, 'fonts')
DATA = os.path.join(D, 'nazmin-life-coaching-data') if os.path.isdir(os.path.join(D, 'nazmin-life-coaching-data')) else D

def text_path(txt, font, size, track=0.0):
    f = TTFont(os.path.join(FONTS, font)); gs = f.getGlyphSet(); cmap = f.getBestCmap(); upm = f['head'].unitsPerEm
    s = size / upm; out = []; x = 0
    for i, ch in enumerate(txt):
        g = cmap[ord(ch)]; pen = SVGPathPen(gs); gs[g].draw(TransformPen(pen, (s, 0, 0, -s, x, 0)))
        out.append(pen.getCommands()); x += gs[g].width * s + (size * track if i < len(txt) - 1 else 0)
    return ' '.join(out), x

ITEMS = json.load(open(os.path.join(DATA, 'naz_items.json')))
BODY = open(os.path.join(DATA, 'naz_body.txt')).read()
PAL = {'dg': '#2e6b4e', 'sg': '#5f9068', 'ol': '#a3ae76', 'pg': '#e3c283', 'dgold': '#d1a159'}
def klass(rgb):
    r, g, b = rgb
    if g > r and r < 75: return 'dg'
    if g > r and r < 125: return 'sg'
    if g > r: return 'ol'
    return 'pg' if r > 208 else 'dgold'
def leaves():
    out = []
    for it in ITEMS:
        if it['i'] in (5, 7, 11, 13, 14, 15): continue
        x, y, w, h, a = it['ell']
        L, Wd, ang = (h, w, a + 90) if h > w else (w, h, a)
        out.append((x, y, L * 1.12, min(Wd * .72, L * .5), ang, klass(it['rgb'])))
    out += [(227.7, 103.3, 54, 23, -57, 'ol'), (248.5, 124.2, 52, 23, -36.5, 'pg'),
            (397.5, 187.7, 62, 27, 2, 'dg'), (365.2, 219, 50, 22, 41.5, 'pg')]
    return out
def leaf_path(cx, cy, L, W, ang):
    a = math.radians(ang); ux, uy = math.cos(a), math.sin(a); px, py = -uy, ux
    P = lambda t, n: (cx + ux * t + px * n, cy + uy * t + py * n)
    t0, t1 = P(-L / 2, 0), P(L / 2, 0)
    c1, c2 = P(-L * .05, W * 1.02), P(L * .3, W * .7)
    c3, c4 = P(L * .3, -W * .7), P(-L * .05, -W * 1.02)
    f = lambda p: f'{p[0]:.1f} {p[1]:.1f}'
    rib = f'M{f(P(-L*.42,0))}Q{f(P(0,W*.08))} {f(P(L*.36,0))}'
    return f'M{f(t0)}C{f(c1)} {f(c2)} {f(t1)}C{f(c3)} {f(c4)} {f(t0)}Z', rib
def star(cx, cy, r):
    k = r * .2
    return (f'M{cx} {cy-r}C{cx+k*.4} {cy-k} {cx+k} {cy-k*.4} {cx+r} {cy}C{cx+k} {cy+k*.4} {cx+k*.4} {cy+k} {cx} {cy+r}'
            f'C{cx-k*.4} {cy+k} {cx-k} {cy+k*.4} {cx-r} {cy}C{cx-k} {cy-k*.4} {cx-k*.4} {cy-k} {cx} {cy-r}Z')
def mark(mode='colour'):
    one = mode != 'colour'
    g = mode if one else 'url(#ng)'
    out = [f'<path d="{BODY}" fill="{g}" fill-rule="evenodd"/>',
           f'<circle cx="265.8" cy="180.6" r="24.5" fill="{mode if one else "url(#nh)"}"/>',
           f'<path d="{star(395.2, 91.5, 27)}" fill="{mode if one else "#d9ae62"}"/>',
           f'<path d="{star(437.5, 125.5, 13.5)}" fill="{mode if one else "#d9ae62"}"/>']
    for cx, cy, L, W, ang, k in leaves():
        d, rib = leaf_path(cx, cy, L, W, ang)
        out.append(f'<path d="{d}" fill="{mode if one else PAL[k]}"/>')
        if not one: out.append(f'<path d="{rib}" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".45"/>')
    return f'<g transform="translate(-40 -26)">{"".join(out)}</g>'

DEFS = ('<defs><linearGradient id="ng" x1="0" y1="0" x2=".9" y2="1">'
        '<stop offset="0" stop-color="#e8c886"/><stop offset=".5" stop-color="#cf9f55"/><stop offset="1" stop-color="#a9772f"/></linearGradient><radialGradient id="nh" cx=".38" cy=".35" r=".7"><stop offset="0" stop-color="#efd39a"/><stop offset="1" stop-color="#c2913f"/></radialGradient></defs>')

def build(layout='h', word='#3b2a1e', sub='#3b2a1e', rule='#3b2a1e', mode='colour'):
    n, nw = text_path('NAZMIN', 'cinzel.ttf', 200, 0.02)
    l, lw = text_path('LIFE COACHING', 'montserrat6.ttf', 84, 0.04)
    m = mark(mode)
    if layout == 'h':
        tx = 500; cx = tx + nw / 2; lx = cx - lw / 2; R = 95
        W = tx + nw + 20
        rules = f'<path d="M{lx-26-R:.1f} 307H{lx-26:.1f}M{lx+lw+26:.1f} 307H{lx+lw+26+R:.1f}" stroke="{rule}" stroke-width="6" stroke-linecap="round"/>'
        W = max(W, lx + lw + 26 + R + 10)
        body = (f'{m}<path transform="translate({tx} 228)" d="{n}" fill="{word}"/>'
                f'<path transform="translate({lx:.1f} 338)" d="{l}" fill="{sub}"/>{rules}')
        return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W:.0f} 430">{DEFS}{body}</svg>'
    W = max(nw, lw + 300) + 60; mx = (W - 460) / 2
    cx = W / 2; lx = cx - lw / 2; R = 110
    rules = f'<path d="M{lx-24-R:.1f} 646H{lx-24:.1f}M{lx+lw+24:.1f} 646H{lx+lw+24+R:.1f}" stroke="{rule}" stroke-width="5" stroke-linecap="round"/>'
    body = (f'<g transform="translate({mx:.1f} 0)">{m}</g><path transform="translate({(W-nw)/2:.1f} 600)" d="{n}" fill="{word}"/>'
            f'<path transform="translate({lx:.1f} 672)" d="{l}" fill="{sub}"/>{rules}')
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W:.0f} 700">{DEFS}{body}</svg>'

if __name__ == '__main__':
    out = sys.argv[1]; os.makedirs(out, exist_ok=True)
    for lay, suf in [('h', ''), ('v', '-stacked')]:
        open(f'{out}/nazmin-life-coaching-logo{suf}.svg', 'w').write(build(lay))
        open(f'{out}/nazmin-life-coaching-logo{suf}-on-dark.svg', 'w').write(build(lay, '#fbf3e4', '#efe2cc', '#efe2cc'))
        open(f'{out}/nazmin-life-coaching-logo{suf}-white.svg', 'w').write(build(lay, '#fff', '#fff', '#fff', '#fff'))
        open(f'{out}/nazmin-life-coaching-logo{suf}-black.svg', 'w').write(build(lay, '#111', '#111', '#111', '#111'))
