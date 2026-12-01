"""Nazmin Life Coaching logo, redrawn as a clean vector (SMR Digital, Dec 2026).
Mark: a gold figure rising from a crescent, arms opening into a canopy of leaves.
Wordmark: NAZMIN (Cormorant Garamond 600) over LIFE COACHING (Jost 500, tracked)."""
import os, sys, math
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen

D = os.path.dirname(os.path.abspath(__file__))
FONTS = os.path.join(D, 'ttf') if os.path.isdir(os.path.join(D, 'ttf')) else os.path.join(D, 'fonts')

def text_path(txt, font, size, track=0.0):
    f = TTFont(os.path.join(FONTS, font)); gs = f.getGlyphSet(); cmap = f.getBestCmap(); upm = f['head'].unitsPerEm
    s = size / upm; out = []; x = 0
    for i, ch in enumerate(txt):
        g = cmap[ord(ch)]
        pen = SVGPathPen(gs); gs[g].draw(TransformPen(pen, (s, 0, 0, -s, x, 0)))
        out.append(pen.getCommands())
        x += gs[g].width * s + (size * track if i < len(txt) - 1 else 0)
    return ' '.join(out), x

def leaf(cx, cy, ang, L=30, W=11):
    # pointed leaf, base at (cx,cy), pointing along ang (deg)
    a = math.radians(ang); ux, uy = math.cos(a), math.sin(a); px, py = -uy, ux
    tip = (cx + ux * L, cy + uy * L)
    c1 = (cx + ux * L * .45 + px * W, cy + uy * L * .45 + py * W)
    c2 = (cx + ux * L * .45 - px * W, cy + uy * L * .45 - py * W)
    return f'M{cx:.1f} {cy:.1f}Q{c1[0]:.1f} {c1[1]:.1f} {tip[0]:.1f} {tip[1]:.1f}Q{c2[0]:.1f} {c2[1]:.1f} {cx:.1f} {cy:.1f}Z'

def mark(gold='url(#g)', greens=('#2e6a4b', '#5d9461'), gold2='#d9b56c'):
    # crescent: outer circle minus offset inner circle, opened at the top
    cx, cy, R = 150, 158, 128
    def arc_pt(r, ang, ox=0, oy=0):
        a = math.radians(ang); return cx + ox + r * math.cos(a), cy + oy + r * math.sin(a)
    a0, a1 = 200, -20  # open between -20 and 200 deg through the top (angles in SVG: y down)
    o0 = arc_pt(R, a0); o1 = arc_pt(R, a1 + 360)
    i1 = arc_pt(R - 13, a1 + 360, 0, -9); i0 = arc_pt(R - 13, a0, 0, -9)
    cres = (f'M{o0[0]:.1f} {o0[1]:.1f}A{R} {R} 0 1 0 {o1[0]:.1f} {o1[1]:.1f}'
            f'Q{o1[0]+3:.1f} {o1[1]-8:.1f} {i1[0]:.1f} {i1[1]:.1f}'
            f'A{R-13} {R-13} 0 1 1 {i0[0]:.1f} {i0[1]:.1f}Q{o0[0]-3:.1f} {o0[1]-8:.1f} {o0[0]:.1f} {o0[1]:.1f}Z')
    # figure: two ribbons rising from the base of the crescent, crossing at the waist
    left = 'M150 284C118 250 176 214 140 172C126 156 104 136 82 108C112 126 136 148 152 168C176 198 132 246 150 284Z'
    right = 'M150 284C178 246 128 204 160 168C176 150 198 128 222 104C202 132 182 152 170 172C150 206 184 248 150 284Z'
    head = '<circle cx="151" cy="128" r="15"/>'
    leaves = []
    k = 0
    for r, a_from, a_to, cnt, L, W in [(84, 203, 337, 10, 36, 13), (56, 218, 322, 6, 31, 11.5)]:
        for j in range(cnt):
            ang = a_from + (a_to - a_from) * j / (cnt - 1)
            a = math.radians(ang); x = 151 + r * math.cos(a); y = 136 + r * math.sin(a)
            col = [greens[0], gold2, greens[1]][k % 3]; k += 1
            leaves.append(f'<path d="{leaf(x, y, ang + (8 if j % 2 else -8), L, W)}" fill="{col}"/>')
    star = '<path d="M258 40l4 11 11 4-11 4-4 11-4-11-11-4 11-4z" fill="{}"/>'.format(gold2)
    star2 = '<path d="M276 70l2.2 6 6 2.2-6 2.2-2.2 6-2.2-6-6-2.2 6-2.2z" fill="{}"/>'.format(gold2)
    return (f'<g><path d="{cres}" fill="{gold}"/>'
            f'<g fill="{gold}" stroke="{gold}" stroke-width="3.5" stroke-linejoin="round"><path d="{left}"/><path d="{right}"/>{head}</g>'
            f'{"".join(leaves)}{star}{star2}</g>')

DEFS = ('<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">'
        '<stop offset="0" stop-color="#e3c07a"/><stop offset=".55" stop-color="#c39543"/><stop offset="1" stop-color="#9c6f2a"/></linearGradient></defs>')

def build(layout='h', word='#3a2a1f', sub='#5b4a3d', rule='#c39543', gold='url(#g)', greens=('#2e6a4b', '#5d9461'), gold2='#d9b56c'):
    n, nw = text_path('NAZMIN', 'cormorant-600.ttf', 150, 0.06)
    l, lw = text_path('LIFE COACHING', 'jost-500.ttf', 40, 0.22)
    m = mark(gold, greens, gold2)
    if layout == 'h':
        tx = 330; W = tx + nw + 20
        lx = tx + (nw - lw) / 2
        rules = (f'<path d="M{tx+4:.1f} 204H{lx-22:.1f}M{lx+lw+22:.1f} 204H{tx+nw-4:.1f}" stroke="{rule}" stroke-width="3" stroke-linecap="round"/>')
        body = (f'<g transform="translate(0 0)">{m}</g>'
                f'<path transform="translate({tx} 160)" d="{n}" fill="{word}"/>'
                f'<path transform="translate({lx:.1f} 218)" d="{l}" fill="{sub}"/>{rules}')
        return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W:.0f} 300">{DEFS}{body}</svg>'
    # stacked
    W = max(nw, 300) + 40; mx = (W - 300) / 2
    nx = (W - nw) / 2; lx = (W - lw) / 2
    rules = (f'<path d="M{nx+4:.1f} 468H{lx-22:.1f}M{lx+lw+22:.1f} 468H{nx+nw-4:.1f}" stroke="{rule}" stroke-width="3" stroke-linecap="round"/>')
    body = (f'<g transform="translate({mx:.1f} 0)">{m}</g>'
            f'<path transform="translate({nx:.1f} 428)" d="{n}" fill="{word}"/>'
            f'<path transform="translate({lx:.1f} 482)" d="{l}" fill="{sub}"/>{rules}')
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W:.0f} 500">{DEFS}{body}</svg>'

if __name__ == '__main__':
    out = sys.argv[1]; os.makedirs(out, exist_ok=True)
    for lay, suf in [('h', ''), ('v', '-stacked')]:
        open(f'{out}/nazmin-life-coaching-logo{suf}.svg', 'w').write(build(lay))
        open(f'{out}/nazmin-life-coaching-logo{suf}-on-dark.svg', 'w').write(build(lay, word='#fbf3e4', sub='#efe2cc', greens=('#6fb185', '#9bd0a0')))
        open(f'{out}/nazmin-life-coaching-logo{suf}-white.svg', 'w').write(build(lay, '#fff', '#fff', '#fff', '#fff', ('#fff', '#fff'), '#fff'))
        open(f'{out}/nazmin-life-coaching-logo{suf}-black.svg', 'w').write(build(lay, '#111', '#111', '#111', '#111', ('#111', '#111'), '#111'))
