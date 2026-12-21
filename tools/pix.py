import math
W = H = 28

def hx(c):
    c = c.lstrip('#'); return [int(c[i:i+2], 16) for i in (0, 2, 4)]
def mix(a, b, t):
    A, B = hx(a), hx(b)
    return '#%02x%02x%02x' % tuple(round(A[i] + (B[i]-A[i])*t) for i in range(3))
def lt(c, t=.3): return mix(c, '#ffffff', t)
def dk(c, t=.2): return mix(c, '#000000', t)

def disc(cx, cy, r):
    return {(x, y) for x in range(W) for y in range(H) if (x+.5-cx)**2 + (y+.5-cy)**2 <= r*r}
def ell(cx, cy, rx, ry):
    return {(x, y) for x in range(W) for y in range(H) if ((x+.5-cx)/rx)**2 + ((y+.5-cy)/ry)**2 <= 1}
def rect(x0, y0, x1, y1):
    return {(x, y) for x in range(x0, x1+1) for y in range(y0, y1+1)}
def poly(pts):
    out = set()
    for x in range(W):
        for y in range(H):
            px, py = x+.5, y+.5; ins = False
            for i in range(len(pts)):
                (x1, y1), (x2, y2) = pts[i], pts[i-1]
                if (y1 > py) != (y2 > py) and px < (x2-x1)*(py-y1)/(y2-y1) + x1: ins = not ins
            if ins: out.add((x, y))
    return out
def pts(*p): return set(p)

class Sprite:
    def __init__(s, line):
        s.px = {}; s.line = line; s.noline = set()
    def put(s, cells, col, shade=None, hi=None, outline=True):
        cells = {c for c in cells if 0 <= c[0] < W and 0 <= c[1] < H}
        for (x, y) in cells:
            c = col
            if shade and (x, y+1) not in cells: c = shade
            elif shade and (x+1, y) not in cells and (x, y+2) not in cells: c = shade
            elif hi and (x, y-1) not in cells and (x-1, y) in cells and (x+1, y) in cells: c = hi
            s.px[(x, y)] = c
            if not outline: s.noline.add((x, y))
            else: s.noline.discard((x, y))
    def body(s, cells, col):
        s.put(cells, col, shade=dk(col, .16), hi=lt(col, .35))
    def outline(s):
        add = {}
        for (x, y) in list(s.px):
            if (x, y) in s.noline: continue
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                n = (x+dx, y+dy)
                if n not in s.px and 0 <= n[0] < W and 0 <= n[1] < H: add[n] = s.line
        s.px.update(add)
    def svg_inner(s):
        o = []
        for y in range(H):
            x = 0
            while x < W:
                c = s.px.get((x, y))
                if c is None: x += 1; continue
                x0 = x
                while x < W and s.px.get((x, y)) == c: x += 1
                o.append(f'<rect x="{x0}" y="{y}" width="{x-x0}" height="1" fill="{c}"/>')
        return ''.join(o)

# ------------------------------------------------------------- shared pieces
HEAD = disc(16, 11, 6.6)
BODY = ell(14, 19.6, 5.4, 4.2)

FRAME = 0  # 0 stand, 1 stride A, 2 stride B, 3 jump
LEGS = {
    0: (rect(10, 22, 11, 24), rect(15, 22, 16, 24)),
    1: (rect(8, 22, 9, 23) | pts((8, 24)), rect(16, 22, 17, 24)),
    2: (rect(11, 22, 12, 24), rect(14, 22, 15, 23)),
    3: (rect(9, 22, 10, 23), rect(16, 21, 17, 23) - pts((16, 23))),
}
def legs(s, c, two=True, back=None, front=None):
    b, f = LEGS[FRAME]
    s.put(b, back or dk(c, .32))
    s.put(f, front or dk(c, .14))
def arm(s, c):
    s.put(pts((17, 18), (18, 18), (17, 19), (18, 19), (18, 20)), dk(c, .08))
def eye(s, x=18, y=9, col='#1a1423', big=False):
    s.put(rect(x, y, x+1, y+1 + (1 if big else 0)), col)
    s.put(pts((x, y)), '#ffffff')
def cheek(s, col, x=19, y=12):
    if col: s.put(pts((x, y), (x+1, y)), col)
def mouth(s, line, x=21, y=13):
    s.put(pts((x, y)), line)

def std(s, c, belly=True, bodyc=None):
    bc = bodyc or c['main']
    legs(s, bc)
    s.body(BODY, bc)
    if belly: s.put(ell(15.4, 20.2, 2.8, 2.4), c['sub'])
    s.body(HEAD, c['main'])

# ------------------------------------------------------------- avatars
def fox(c, aurora=False):
    s = Sprite(c['line']); m = c['main']
    s.put(poly([(9.5, 21), (1.5, 15), (2, 8.5), (6, 13), (10.5, 17)]), m, shade=dk(m, .16))
    s.put(poly([(2, 8.5), (1.6, 13), (4.2, 12.4)]), c['tip'])
    s.put(poly([(16, 6), (19, -0.5), (21, 6)]), dk(m, .22))
    std(s, c)
    s.put(poly([(11, 7), (12.5, -0.5), (16.5, 5)]), m)
    s.put(pts((13, 2), (13, 3), (14, 3), (13, 4)), c['ear'])
    s.put(poly([(17, 11), (25.5, 11.6), (24, 14.5), (17, 15.5)]), c['sub'])
    s.put(poly([(19, 15), (11, 15), (13, 17.5), (18, 17)]), c['sub'])
    s.put(pts((25, 11), (25, 12)), c['line'])
    eye(s, 18, 8)
    cheek(s, c['cheek'], 19, 11)
    s.put(pts((22, 14), (23, 14)), dk(c['sub'], .25))
    if aurora:
        s.put(pts((11, 6), (12, 7), (13, 6), (14, 7), (15, 6), (16, 7)), c['acc'])
        s.put(pts((11, 8), (12, 9), (13, 8), (14, 9)), c['acc2'])
    else:
        s.put(pts((14, 6), (14, 7), (13, 7), (15, 7)), c['acc'])
    s.outline(); return s

def bunny(c):
    s = Sprite(c['line']); m = c['main']
    s.put(ell(5.5, 21, 2.6, 2.6), c['sub'])
    s.put(poly([(15, 5.5), (10, 2.5), (6.5, 3.5), (7, 5.5), (12, 7)]), dk(m, .2))
    std(s, c)
    s.put(ell(14, 1.8, 1.8, 6.5) | ell(14, 4, 1.8, 3), m)
    s.put(rect(14, -1, 14, 3), c['ear'])
    s.put(poly([(15.5, 4), (21, 0), (19, 4)]), m)
    s.put(pts((18, 2)), c['ear'])
    s.put(pts((14, 7), (13, 8), (13, 9), (14, 10)), c['acc'])
    s.put(ell(19, 10, 2.4, 2.6), c['sub'])
    eye(s, 18, 9)
    s.put(ell(21, 13, 2.4, 2), c['sub'])
    s.put(pts((22, 12)), '#ff8fb1')
    cheek(s, c['cheek'], 18, 12)
    s.outline(); return s

def golem(c):
    s = Sprite(c['line']); m = c['main']; st = c['bodyc']
    legs(s, st)
    s.body(ell(14, 19.4, 6, 4.6), st)
    s.put(pts((11, 18), (12, 18), (16, 21), (12, 21)), dk(st, .2))
    s.body(rect(10, 5, 22, 16) - pts((10, 5), (22, 5), (10, 16), (22, 16), (11, 5), (10, 6)), m)
    s.put(pts((12, 7), (13, 7), (12, 8), (20, 14), (21, 14), (11, 13)), c['sub'])
    s.put(pts((15, 6), (15, 7), (16, 8)), dk(m, .3))
    s.put(rect(18, 8, 19, 10), '#1a1423'); s.put(pts((18, 8)), '#ffe08a')
    s.put(pts((21, 13)), c['line'])
    s.put(pts((13, 4), (13, 3)), '#f1e3c8'); s.put(rect(12, 1, 14, 2) | pts((13, 0)), c['acc']); s.put(pts((12, 1)), '#ffffff')
    s.put(pts((19, 4)), '#f1e3c8'); s.put(rect(18, 2, 20, 3), c['acc']); s.put(pts((20, 2)), '#ffffff')
    s.put(pts((16, 4), (16, 3), (17, 2)), '#5a9b45')
    s.outline(); return s

def axolotl(c):
    s = Sprite(c['line']); m = c['main']
    s.put(poly([(9.5, 21), (2, 19), (1.5, 15), (4, 17), (10, 18)]), m, shade=dk(m, .15))
    std(s, c)
    for gy in (6, 10, 14):
        s.put(ell(9.5, gy, 2.6, 1.2), c['acc'])
    s.put(ell(19.5, 14, 3.4, 1.8), c['sub'])
    eye(s, 18, 9)
    cheek(s, c['cheek'], 20, 12)
    s.put(pts((22, 13), (21, 14)), c['line'])
    s.put(poly([(10, 8), (11, 3), (16, 1.5), (21, 3), (23, 7.5)]), '#2ec4b6', shade='#1f9e92')
    s.put(rect(10, 7, 23, 7), '#fff8f0')
    s.put(poly([(14, 2.5), (14, -1), (18, -1), (16, 2.5)]), '#ff6f61')
    s.outline(); return s

def sheep(c):
    s = Sprite(c['line']); m = c['main']
    legs(s, '#33415c')
    wool = set()
    for cx, cy, r in ((14, 19.6, 4.4), (10.5, 18.6, 3), (17.5, 18.6, 3), (12, 21.5, 2.6), (16, 21.5, 2.6), (14, 16.6, 3)):
        wool |= disc(cx, cy, r)
    s.body(wool, m)
    head = set()
    for cx, cy, r in ((15, 10, 4.5), (11.5, 8.5, 3.2), (14.5, 5.5, 3.3), (18.5, 6.5, 3), (11.5, 12.5, 3), (15, 13.5, 3.2)):
        head |= disc(cx, cy, r)
    s.body(head, m)
    s.put(ell(19.5, 11, 3.6, 4), c['sub'], shade=dk(c['sub'], .08))
    s.put(disc(13, 10, 2.6), c['acc'], shade=dk(c['acc'], .18))
    s.put(pts((13, 10), (12, 10), (13, 9)), dk(c['acc'], .35))
    s.put(rect(19, 9, 19, 10), '#1a1423')
    s.put(pts((21, 13), (22, 13)), c['line'])
    cheek(s, c['cheek'], 18, 12)
    s.outline(); return s

def robot(c):
    s = Sprite(c['line']); m = c['main']
    legs(s, m, back=dk(m, .3), front=dk(m, .1))
    s.body(rect(9, 15, 19, 22), m)
    s.put(rect(12, 17, 16, 20), c['sub']); s.put(pts((13, 18)), c['acc']); s.put(pts((15, 18)), c['acc2'])
    s.put(pts((19, 17), (20, 17), (20, 18), (20, 19)), dk(m, .1))
    s.put(pts((15, 2), (15, 3)), c['line']); s.put(pts((15, 1)), c['acc2'], outline=True)
    s.body(rect(9, 4, 22, 14) - pts((9, 4), (22, 4), (9, 14), (22, 14)), m)
    s.put(rect(15, 6, 23, 12) - pts((23, 6), (23, 12)), c['sub'])
    s.put(rect(18, 7, 19, 9), c['acc']); s.put(pts((18, 7)), '#ffffff')
    s.put(pts((20, 11), (21, 10), (22, 11)), c['acc2'])
    s.put(rect(10, 8, 11, 10), c['acc2'])
    s.outline(); return s

def bee(c):
    s = Sprite(c['line']); m = c['main']
    s.put(poly([(13, 15), (5, 8.5), (3, 11), (6, 15.5)]), '#e6f4ff', outline=True)
    s.put(pts((4, 10), (5, 10)), '#ffffff')
    s.put(poly([(8.5, 20), (5, 21.5), (8.5, 22.5)]), c['line'])
    legs(s, c['line'])
    s.body(BODY, m)
    for x in (10, 13):
        s.put({(x, y) for y in range(15, 25) if (x, y) in BODY} | {(x+1, y) for y in range(15, 25) if (x+1, y) in BODY}, c['acc'])
    s.body(HEAD, m)
    s.put(pts((14, 4), (13, 3), (12, 2), (11, 1)), c['line']); s.put(pts((10, 0), (11, 0), (10, 1)), c['acc'])
    s.put(pts((18, 4), (19, 3), (20, 2)), c['line']); s.put(pts((21, 1), (21, 2), (20, 1)), c['acc'])
    s.put(rect(10, 7, 22, 7), '#5b3a29')
    s.put(rect(17, 6, 20, 9), '#c58b4c'); s.put(rect(18, 7, 19, 8), '#2ec4b6'); s.put(pts((18, 7)), '#ffffff')
    eye(s, 19, 10)
    cheek(s, c['cheek'], 17, 12)
    s.put(pts((21, 13), (22, 13), (22, 14)), c['line'])
    s.outline(); return s

def ghost(c):
    s = Sprite(c['line']); m = c['main']
    g = disc(15, 12, 7) | rect(8, 12, 22, 22)
    for x in range(8, 23):
        if x % 3 == 1: g.discard((x, 22))
    g |= ell(23, 17, 1.6, 2.4)
    s.body(g, m)
    s.put(pts((12, 16), (13, 17)), lt(c['acc'], .55))
    s.put(rect(17, 10, 18, 12), c['line']); s.put(pts((17, 10)), '#ffffff')
    s.put(pts((20, 11), (21, 11), (21, 12), (21, 13), (20, 14), (20, 15), (20, 16)), c['band'])
    s.put(pts((17, 15), (18, 15)), c['line'])
    cheek(s, c['cheek'], 16, 14)
    s.put(rect(9, 5, 22, 6), c['hat']); s.put(rect(11, -1, 20, 4), c['hat'], shade=dk(c['hat'], .2)); s.put(rect(11, 3, 20, 3), c['band'])
    s.outline(); return s

def gecko(c):
    s = Sprite(c['line']); m = c['main']
    s.put(poly([(9.5, 21.5), (1, 23.5), (0.5, 20.5), (3, 21), (9.5, 18)]), m, shade=dk(m, .16))
    s.put(pts((3, 21), (6, 20)), c['acc2'])
    legs(s, m)
    s.body(BODY, m)
    s.put(ell(15.4, 20.4, 2.8, 2.2), c['sub'])
    s.body(ell(17, 11, 7.6, 5.6), m)
    s.put(pts((12, 7), (14, 6), (16, 6), (13, 6), (15, 5)), c['acc2'])
    s.put(pts((12, 11), (10, 12), (11, 14), (9, 9)), c['acc'])
    s.put(rect(19, 8, 20, 10), '#1a1423'); s.put(pts((19, 8)), '#ffffff'); s.put(pts((20, 10)), '#ffd166')
    s.put(pts((21, 14), (22, 14), (23, 14), (24, 13)), c['line'])
    s.put(pts((25, 14), (26, 14), (26, 15)), '#ff6b8a', outline=False)
    cheek(s, c['cheek'], 18, 13)
    s.outline(); return s

def penguin(c):
    s = Sprite(c['line']); m = c['main']
    legs(s, '#ff9f1c')
    s.body(ell(14, 18.6, 6, 5.4), m)
    s.put(ell(16, 19.4, 3.4, 4.2), c['sub'])
    s.put(poly([(10, 15), (7, 20), (9, 21), (12, 17)]), dk(m, .2))
    s.body(HEAD, m)
    s.put(ell(19, 11.5, 3.6, 4.2), c['sub'])
    eye(s, 19, 9)
    s.put(poly([(21.5, 11), (25.5, 12), (21.5, 13.5)]), '#ff9f1c')
    cheek(s, c['cheek'], 18, 13)
    s.put(rect(12, 2, 19, 4) | pts((12, 1), (14, 0), (14, 1), (16, 0), (16, 1), (18, 0), (18, 1), (19, 1)), c['acc'], shade=dk(c['acc'], .2))
    s.put(pts((15, 3), (16, 3)), '#e63967'); s.put(pts((13, 3)), '#3ec1d3'); s.put(pts((18, 3)), '#3ec1d3')
    s.outline(); return s

def cat(c):
    s = Sprite(c['line']); m = c['main']
    s.put(pts((9, 21), (8, 21), (7, 21), (6, 20), (5, 19), (5, 18), (5, 17), (5, 16), (6, 15), (7, 15), (8, 21), (6, 21)), m)
    s.put(pts((4, 16), (4, 17), (4, 18)), m)
    s.put(poly([(16, 6), (19, 1), (21, 6.5)]), dk(m, .18))
    std(s, c)
    s.put(poly([(10.5, 8), (11.5, 1.5), (16, 5)]), m)
    s.put(pts((12, 4), (12, 5), (13, 5)), c['ear'])
    eye(s, 18, 9)
    cheek(s, c['cheek'], 19, 12)
    s.put(pts((22, 12)), '#ff6f91'); s.put(pts((21, 13), (22, 14)), c['line'])
    s.put(rect(12, 16, 19, 16), '#e63946'); s.put(rect(17, 17, 18, 18), '#ffc83d')
    s.put(pts((13, 3), (14, 2), (15, 3), (14, 4), (14, 3)), c['acc'])
    s.put(pts((14, 3)), '#ffffff')
    s.put(pts((8, 4), (9, 3), (8, 3)), '#ffb7c5', outline=False)
    s.outline(); return s

def dragon(c):
    s = Sprite(c['line']); m = c['main']
    s.put(poly([(9.5, 21), (2, 22.5), (0.5, 18), (3, 19.5), (9.5, 18)]), m, shade=dk(m, .15))
    s.put(pts((1, 17), (0, 16), (1, 16), (4, 18), (6, 17)), c['acc2'])
    s.put(poly([(12, 16), (3, 6), (4, 11), (1, 12), (6, 15), (9, 19)]), c['acc2'], shade=dk(c['acc2'], .2))
    std(s, c)
    s.put(poly([(12, 6), (8, 0.5), (14.5, 4.5)]), c['acc2'])
    s.put(poly([(16, 5), (14.5, -0.5), (18.5, 4.5)]), c['acc2'])
    for p in ((13, 9), (11, 12), (14, 14), (21, 7), (12, 19)):
        s.put(pts(p), c['acc'])
    s.put(rect(18, 9, 19, 11), '#1a1423'); s.put(pts((18, 9)), '#ffffff'); s.put(pts((19, 11)), c['acc'])
    s.put(pts((20, 14), (21, 14), (22, 13)), c['line']); s.put(pts((21, 15)), '#ffffff', outline=False)
    s.put(pts((23, 11)), c['line'])
    cheek(s, c['cheek'], 18, 12)
    s.outline(); return s

def deer(c):
    s = Sprite(c['line']); m = c['main']
    s.put(ell(8.6, 17.5, 1.8, 1.6), c['sub'])
    legs(s, m)
    s.body(BODY, m)
    s.put(ell(15.4, 20.2, 2.8, 2.4), c['sub'])
    s.body(HEAD, m)
    s.put(poly([(10, 9), (6, 7), (11.5, 6)]), m)
    s.put(pts((10, 8)), c['sub'])
    an = pts((13, 4), (13, 3), (12, 2), (12, 1), (11, 0), (13, 1), (14, 0), (11, 2), (10, 2), (17, 4), (18, 3), (18, 2), (19, 1), (19, 0), (17, 1), (20, 2), (21, 2))
    s.put(an, c['acc2'])
    s.put(pts((9, 1), (10, 1), (21, 1), (22, 1)), c['acc'])
    for p in ((14, 6), (12, 7), (15, 8), (12, 18), (10, 19)):
        s.put(pts(p), c['sub'])
    s.put(ell(20.5, 13, 3.2, 2.2), c['sub'])
    s.put(pts((23, 12), (23, 11)), c['line'])
    eye(s, 18, 9)
    cheek(s, c['cheek'], 17, 12)
    s.put(pts((21, 14), (22, 14)), c['line'])
    s.outline(); return s

def frog(c):
    s = Sprite(c['line']); m = c['main']
    legs(s, m, back=dk(m, .3), front=dk(m, .14))
    s.body(BODY, m)
    s.put(ell(15.4, 20.4, 3, 2.4), c['sub'])
    s.body(ell(15.6, 12.2, 7.4, 5.2), m)
    s.body(disc(17.5, 7.4, 3.4), m)
    s.put(rect(17, 6, 19, 8), '#1a1423'); s.put(pts((17, 6)), '#ffffff'); s.put(pts((18, 6)), '#ffd166')
    s.put(pts((14, 14), (15, 14), (16, 15), (17, 15), (18, 15), (19, 15), (20, 15), (21, 14), (22, 14)), c['line'])
    cheek(s, c['cheek'], 20, 12)
    s.put(poly([(9, 7.5), (11, 2.5), (14.5, 1.8), (13.2, 6.8)]), '#ff6b81')
    s.put(pts((10, 7), (11, 7), (12, 7), (13, 6), (12, 6)), '#3aa655')
    s.put(pts((12, 4), (11, 5)), c['line'])
    s.outline(); return s

def owl(c):
    s = Sprite(c['line']); m = c['main']
    legs(s, '#f7b801')
    s.put(poly([(9, 16), (6, 22), (11, 21)]), dk(m, .2))
    s.body(ell(14, 18.6, 6, 5.4), m)
    s.put(ell(16, 19.6, 3.4, 3.8), c['sub'])
    for p in ((15, 18), (17, 20), (15, 21)):
        s.put(pts(p), dk(c['sub'], .2))
    s.body(HEAD, m)
    s.put(poly([(12, 6), (9, -0.5), (15, 4.5)]), dk(m, .15))
    s.put(disc(19, 10, 3.2), c['sub'])
    s.put(rect(19, 9, 20, 11), c['acc']); s.put(rect(20, 10, 20, 11), '#15102e'); s.put(pts((19, 9)), '#ffffff')
    s.put(pts((22, 12), (22, 13), (23, 13)), '#f7b801')
    s.put(pts((13, 9), (12, 11), (14, 12)), lt(m, .25))
    s.outline(); return s

def chick(c):
    s = Sprite(c['line']); m = c['main']
    legs(s, '#ff9f1c')
    s.body(disc(15, 14.6, 8.8), m)
    s.put(poly([(10, 15), (5.5, 18), (8, 20), (12, 18)]), dk(m, .08))
    s.put(rect(6, 6, 9, 7) | pts((7, 5), (8, 5)), m)
    s.put(poly([(7, 7), (11, 0.5), (15, 3), (19, 0.5), (23, 6.5), (21, 6), (19, 7.5), (17, 6), (15, 7.5), (13, 6), (11, 7.5), (9, 6)]), '#fffdf5', shade='#ece5cf')
    s.put(rect(18, 10, 19, 11), '#1a1423'); s.put(pts((18, 10)), '#ffffff')
    s.put(poly([(21.5, 12), (25.5, 13), (21.5, 14.5)]), c['acc'])
    cheek(s, c['cheek'], 18, 14)
    s.outline(); return s

def panda(c):
    s = Sprite(c['line']); m = c['main']; k = c['line']
    legs(s, '#2b2b33', back='#1d1d24', front='#2b2b33')
    s.body(BODY, '#2b2b33')
    s.put(ell(15.6, 20.2, 2.6, 2.4), '#fafafa')
    s.body(HEAD, m)
    s.put(disc(11.4, 5.6, 2.4), '#2b2b33')
    s.put(ell(18.4, 9.8, 2, 2.6), '#2b2b33')
    s.put(pts((18, 9)), '#ffffff'); s.put(pts((19, 10)), '#ffffff')
    s.put(pts((22, 12), (22, 13)), k); s.put(pts((21, 14)), k)
    cheek(s, c['cheek'], 17, 13)
    s.put(rect(11, 16, 19, 16), '#e63946'); s.put(rect(12, 17, 13, 19), '#e63946')
    s.put(rect(11, 3, 21, 4), '#ffffff', shade='#e3e3ea')
    s.put(disc(13, 1.5, 2.2) | disc(16.5, 0.8, 2.4) | disc(20, 1.5, 2.2), '#ffffff', shade='#e3e3ea')
    s.outline(); return s

def jelly(c):
    s = Sprite(c['line']); m = c['main']
    for x in (10, 13, 16, 19):
        tl = {(x + (1 if (y // 2) % 2 else 0), y) for y in range(15, 26)}
        s.put(tl, c['acc'])
    d = {(x, y) for (x, y) in disc(15, 12, 8) if y <= 14}
    s.body(d, m)
    s.put({(x, 15) for x in range(8, 23) if x % 3 != 0}, m)
    s.put(pts((10, 8), (11, 7), (12, 6)), '#ffffff')
    s.put(rect(17, 10, 18, 11), c['line']); s.put(pts((17, 10)), '#ffffff')
    s.put(rect(20, 10, 21, 11), c['line']); s.put(pts((20, 10)), '#ffffff')
    s.put(pts((19, 13)), c['line'])
    cheek(s, c['cheek'], 16, 12); s.put(pts((22, 12)), c['cheek'])
    s.put(pts((13, 5), (12, 9)), lt(c['acc'], .3), outline=False)
    s.outline(); return s

def mushroom(c):
    s = Sprite(c['line']); m = c['main']
    legs(s, m)
    s.body(BODY, m)
    s.body(ell(16, 13, 5.6, 5), m)
    s.put(rect(18, 12, 19, 13), '#1a1423'); s.put(pts((18, 12)), '#ffffff')
    s.put(pts((20, 16)), c['line'])
    cheek(s, c['cheek'], 19, 15)
    cap = {(x, y) for (x, y) in ell(15, 10, 10, 8) if y <= 9}
    s.body(cap, c['acc'])
    for p in ((10, 5), (11, 5), (10, 6), (16, 3), (17, 3), (20, 6), (21, 7), (13, 8), (7, 8)):
        s.put(pts(p), '#fff4e6')
    s.outline(); return s

def raccoon(c):
    s = Sprite(c['line']); m = c['main']
    tail = poly([(10, 20), (3, 17), (1.5, 12), (4, 12), (6, 16), (10, 17)])
    s.put(tail, m)
    s.put({(x, y) for (x, y) in tail if (x + y) % 4 == 0}, c['acc2'])
    s.put(disc(17.5, 4.6, 2.2), c['acc2'])
    std(s, c)
    s.put(disc(12.6, 4.6, 2.4), m); s.put(pts((12, 4)), c['acc2'])
    s.put(rect(14, 9, 21, 11) | pts((22, 10)), c['acc2'])
    s.put(rect(18, 9, 19, 10), '#ffffff'); s.put(pts((19, 10)), '#1a1423')
    s.put(ell(21, 13.5, 2.6, 1.8), c['sub']); s.put(pts((23, 12), (23, 13)), c['line'])
    cheek(s, c['cheek'], 17, 13)
    s.put(rect(11, 6, 21, 7) - pts((21, 6)), '#2b2d42')
    s.put(poly([(11, 6), (7, 4), (6.5, 8), (11, 8)]), '#2b2d42')
    s.put(pts((13, 6), (16, 6), (19, 6)), '#edf2f4')
    s.outline(); return s

def bear(c):
    s = Sprite(c['line']); m = c['main']
    std(s, c)
    hood = {(x, y) for (x, y) in disc(16, 11, 7.6) if not (x >= 17 and y >= 8)}
    s.put(hood - disc(18.5, 12, 4.5), c['acc'], shade=dk(c['acc'], .18))
    for p in ((11, 6), (14, 4), (17, 3), (10, 10), (13, 8), (20, 5), (11, 14)):
        s.put(pts(p), '#ffe8a3')
    s.put(pts((15, 2), (16, 2), (17, 1), (14, 1), (18, 2), (16, 1), (16, 0)), '#5fb85a')
    s.put(rect(18, 10, 19, 11), '#1a1423'); s.put(pts((18, 10)), '#ffffff')
    s.put(ell(21.5, 13.5, 2.2, 1.6), c['sub']); s.put(pts((23, 13)), c['line']); s.put(pts((21, 15)), c['line'])
    cheek(s, c['cheek'], 18, 13)
    s.outline(); return s

def hamster(c):
    s = Sprite(c['line']); m = c['main']
    legs(s, m)
    s.body(disc(15, 15.4, 8), m)
    s.put(ell(17.5, 18, 4.4, 4.4), c['sub'])
    s.put(disc(12, 5.2, 2.6), m); s.put(disc(12, 5.2, 1.3), c['ear'])
    s.put(rect(18, 10, 19, 11), '#1a1423'); s.put(pts((18, 10)), '#ffffff')
    s.put(pts((23, 13)), c['line']); s.put(pts((22, 15), (21, 15)), c['line'])
    s.put(ell(20, 14.5, 2, 1.4), '#ff8a8a')
    s.put(rect(8, 8, 22, 9) - pts((22, 8)), c['acc'], shade=dk(c['acc'], .15))
    s.put(pts((16, 5), (15, 6), (16, 6), (15, 7), (14, 8), (17, 6), (16, 7)), c['acc'])
    s.put(pts((15, 8), (16, 8)), '#ffffff')
    s.outline(); return s

def slime(c):
    s = Sprite(c['line']); m = c['main']
    b = {(x, y) for (x, y) in ell(14, 20, 10.5, 15) if y <= 24}
    s.body(b, m)
    s.put(pts((8, 10), (8, 11), (9, 9), (7, 12)), '#ffffff')
    s.put(pts((19, 9), (20, 10)), lt(m, .6))
    s.put(rect(17, 14, 18, 16), c['line']); s.put(pts((17, 14)), '#ffffff')
    s.put(rect(21, 14, 22, 16), c['line']); s.put(pts((21, 14)), '#ffffff')
    s.put(pts((19, 18), (20, 18), (19, 19), (20, 19)), c['line']); s.put(pts((20, 19)), '#ff6f91')
    cheek(s, c['cheek'], 15, 17); s.put(pts((23, 17)), c['cheek'])
    s.put(pts((11, 21), (12, 21), (12, 20)), dk(m, .1))
    s.outline(); return s

DRAW = dict(fox=fox, bunny=bunny, golem=golem, axolotl=axolotl, sheep=sheep, robot=robot, bee=bee, ghost=ghost,
            gecko=gecko, penguin=penguin, cat=cat, dragon=dragon, deer=deer, frog=frog, owl=owl, chick=chick,
            panda=panda, jelly=jelly, mushroom=mushroom, raccoon=raccoon, bear=bear, hamster=hamster,
            aurora=lambda c: fox(c, aurora=True), slime=slime)

def sprite_svg(kind, c, label='', size=None):
    s = DRAW[kind](c)
    lab = f'role="img" aria-label="{label}"' if label else 'aria-hidden="true"'
    return (f'<svg viewBox="0 -1 {W} {H+1}" width="100%" height="100%" shape-rendering="crispEdges" {lab} xmlns="http://www.w3.org/2000/svg">'
            f'<rect x="5" y="26" width="16" height="1" fill="{c["line"]}" fill-opacity=".15"/>{s.svg_inner()}</svg>')
