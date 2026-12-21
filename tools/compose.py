from pix import DRAW, Sprite, W, H
from pixacc import acc_list, anchors, TRAILS
ACCS = {a['key']: a for a in acc_list()}
BEHIND = ()
def compose(kind, c, keys=(), trail=None):
    base = DRAW[kind](c).px
    an = anchors(kind)
    out = {}
    def stamp(a):
        ax, ay = an[a['slot']]
        for x, y, col in a['px']: out[(ax + a['ox'] + x, ay + a['oy'] + y)] = col
    if trail:
        t = [t for t in TRAILS if t[0] == trail][0]
        spots = [(-9, 15, 0, 0), (-5, 9, 1, 1), (-12, 21, 0, 1), (-3, 19, 1, 0), (-14, 11, 1, 0)]
        for i, (x, y, si, ci) in enumerate(spots):
            shape = t[3][si % len(t[3])]; col = t[2][(i) % len(t[2])]
            if trail == 'rainbow':
                for k, cc in enumerate(t[2]):
                    for xx in range(-15, 2): out[(xx, 12 + k + (1 if (xx // 3) % 2 else 0))] = cc
                break
            for yy, r in enumerate(shape):
                for xx, ch in enumerate(r):
                    if ch == 'X': out[(x + xx, y + yy)] = col
    for k in keys:
        if ACCS[k]['slot'] in BEHIND: stamp(ACCS[k])
    out.update(base)
    for k in keys:
        if ACCS[k]['slot'] not in BEHIND: stamp(ACCS[k])
    return out
def to_svg(px, vb=None, label='', shadow=None):
    xs = [p[0] for p in px]; ys = [p[1] for p in px]
    if vb is None: vb = (min(xs) - 1, min(ys) - 1, max(xs) - min(xs) + 3, max(ys) - min(ys) + 3)
    o = []
    for y in sorted(set(ys)):
        row = sorted(x for (x, yy) in px if yy == y)
        i = 0
        while i < len(row):
            x0 = row[i]; col = px[(x0, y)]; j = i
            while j + 1 < len(row) and row[j + 1] == row[j] + 1 and px[(row[j + 1], y)] == col: j += 1
            o.append(f'<rect x="{x0}" y="{y}" width="{row[j] - x0 + 1}" height="1" fill="{col}"/>')
            i = j + 1
    lab = f'role="img" aria-label="{label}"' if label else 'aria-hidden="true"'
    sh = f'<rect x="5" y="26" width="16" height="1" fill="{shadow}" fill-opacity=".15"/>' if shadow else ''
    return f'<svg viewBox="{vb[0]} {vb[1]} {vb[2]} {vb[3]}" width="100%" height="100%" shape-rendering="crispEdges" {lab} xmlns="http://www.w3.org/2000/svg">{sh}{"".join(o)}</svg>'

def mannequin(c):
    from pix import std, eye, Sprite
    s = Sprite(c['line']); std(s, c); eye(s, 18, 9, col='#8a83a3'); s.outline(); return s
DRAW['base'] = mannequin
BASE_C = dict(main='#dcd8ea', sub='#efecf7', line='#b3acc9', acc='#ffffff')
