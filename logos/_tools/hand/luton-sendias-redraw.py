"""Redraw the Luton SENDIAS logo as a clean vector (SMR Digital, Dec 2026)."""
import os, sys
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen

D = os.path.dirname(os.path.abspath(__file__))
NAVY = '#1d2a6e'
INK = '#1d1d1b'
COLS = ['#e2382b', '#f08a24', '#8aa52a', '#2fa04a', '#1f6fd1', '#7a3fb0']

def text_path(txt, font, size, x, y):
    f = TTFont(font); gs = f.getGlyphSet(); cmap = f.getBestCmap(); upm = f['head'].unitsPerEm
    s = size / upm; out = []; cx = x
    for ch in txt:
        g = cmap[ord(ch)]
        pen = SVGPathPen(gs)
        tp = TransformPen(pen, (s, 0, 0, -s, cx, y))
        gs[g].draw(tp)
        out.append(pen.getCommands())
        cx += gs[g].width * s
    return ' '.join(out), cx - x

def capsule(cx, w, h, base, col):
    x = cx - w / 2; y = base - h; r = w / 2
    return f'<rect x="{x:.1f}" y="{y:.1f}" width="{w:.1f}" height="{h:.1f}" rx="{r:.1f}" fill="none" stroke="{col}" stroke-width="7"/>'

def stick(cx, top, h, arms='down'):
    hr = h * 0.11; hy = top + hr
    neck = hy + hr; hip = top + h * 0.62; foot = top + h
    sh = neck + h * 0.08
    p = [f'<circle cx="{cx}" cy="{hy:.1f}" r="{hr:.1f}"/>', f'<path d="M{cx} {neck:.1f}V{hip:.1f}']
    aw = h * 0.2
    if arms == 'up':
        p[1] += f'M{cx - aw * 1.1:.1f} {sh - h * 0.14:.1f}L{cx} {sh + h * 0.05:.1f}L{cx + aw * 1.1:.1f} {sh - h * 0.14:.1f}'
    else:
        p[1] += f'M{cx - aw:.1f} {sh + h * 0.17:.1f}L{cx} {sh:.1f}L{cx + aw:.1f} {sh + h * 0.17:.1f}'
    lw = h * 0.16
    p[1] += f'M{cx - lw:.1f} {foot:.1f}L{cx} {hip:.1f}L{cx + lw:.1f} {foot:.1f}"/>'
    return ''.join(p)

def wheelchair(cx, base, h, flip=False):
    k = -1 if flip else 1
    wr = h * 0.25; wx = cx + k * h * 0.02; wy = base - wr
    hr = h * 0.1; hx = cx - k * h * 0.02; hy = base - h + hr
    seat_y = wy - wr * 0.15; back_x = cx - k * h * 0.16
    knee_x = cx + k * h * 0.2
    s = [f'<circle cx="{wx:.1f}" cy="{wy:.1f}" r="{wr:.1f}"/>',
         f'<circle cx="{hx:.1f}" cy="{hy:.1f}" r="{hr:.1f}"/>',
         f'<circle cx="{cx + k * h * 0.3:.1f}" cy="{base - 5:.1f}" r="5"/>',
         f'<path d="M{hx:.1f} {hy + hr:.1f}L{back_x + k * 6:.1f} {seat_y:.1f}L{knee_x:.1f} {seat_y:.1f}L{knee_x + k * 4:.1f} {base - 10:.1f}',
         f'M{back_x - k * 8:.1f} {hy + hr * 1.2:.1f}L{back_x:.1f} {seat_y + 4:.1f}L{cx + k * h * 0.28:.1f} {seat_y + 4:.1f}',
         f'M{hx + k * 2:.1f} {hy + hr * 3:.1f}L{cx + k * h * 0.14:.1f} {hy + hr * 4.2:.1f}"/>']
    return ''.join(s)

def build(textcol=NAVY, ink=INK, cols=COLS, bg=None):
    base = 250
    spec = [  # cx, w, h, kind
        (60, 92, 140, 'wc'), (160, 86, 205, 'stick'), (255, 86, 215, 'stick'),
        (365, 112, 235, 'up'), (475, 90, 225, 'stick'), (575, 92, 150, 'wcf')]
    shapes = []
    figs = []
    for (cx, w, h, k), col in zip(spec, cols):
        shapes.append(capsule(cx, w, h, base, col))
        top = base - h
        if k == 'wc': figs.append(wheelchair(cx, base - 22, 100, flip=True))
        elif k == 'wcf': figs.append(wheelchair(cx, base - 22, 100))
        elif k == 'up': figs.append(stick(cx, top + 26, h - 46, 'up'))
        else: figs.append(stick(cx, top + 24, h - 44))
    p1, w1 = text_path('Luton', f'{D}/fonts/figtree-500.ttf', 104, 0, 0)
    p2, w2 = text_path('SENDIAS', f'{D}/fonts/figtree-700.ttf', 104, w1 + 2, 0)
    tw = w1 + 2 + w2
    W = 640
    sc = (W - 10) / tw
    tx = (W - tw * sc) / 2
    text = f'<g transform="translate({tx:.1f} 362) scale({sc:.4f})" fill="{textcol}"><path d="{p1}"/><path d="{p2}"/></g>'
    bgr = f'<rect x="-20" y="-20" width="680" height="420" fill="{bg}"/>' if bg else ''
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 380">{bgr}'
            f'<g stroke-linecap="round" stroke-linejoin="round">{"".join(shapes)}</g>'
            f'<g fill="none" stroke="{ink}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round">{"".join(figs)}</g>'
            f'{text}</svg>')

if __name__ == '__main__':
    out = sys.argv[1]
    os.makedirs(out, exist_ok=True)
    open(f'{out}/luton-sendias-logo.svg', 'w').write(build())
    open(f'{out}/luton-sendias-logo-white.svg', 'w').write(build('#ffffff', '#ffffff', ['#ffffff'] * 6))
    open(f'{out}/luton-sendias-logo-black.svg', 'w').write(build('#111111', '#111111', ['#111111'] * 6))
    open(f'{out}/luton-sendias-logo-on-dark.svg', 'w').write(build('#ffffff', '#ffffff', COLS))
