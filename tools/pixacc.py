# Pixel accessories (side view, facing right) + per-avatar anchor points.
# Each accessory: rows of palette letters ('.' = empty), auto-outlined.
OUT = '#1a1423'

# anchor: where the accessory attaches on a 28x28 avatar sprite
#  head = (x, y) top-of-head centre     face = eye pixel (top-left of 2x2 eye)
#  neck = front of neck                 back = upper back     tail = tail root
DEFAULT_ANCHORS = dict(head=(16, 4), face=(18, 9), neck=(16, 16), back=(12, 15), tail=(10, 20))
ANCHORS = {
    'golem': dict(head=(16, 4)), 'robot': dict(head=(15, 3), face=(18, 7), neck=(15, 15)),
    'ghost': dict(head=(15, 4), face=(17, 10), neck=(16, 18), back=(9, 16), tail=(8, 21)),
    'sheep': dict(head=(15, 2), face=(19, 9)), 'gecko': dict(head=(16, 5), face=(19, 8)),
    'penguin': dict(head=(16, 1), face=(19, 9)), 'dragon': dict(face=(18, 9)),
    'frog': dict(head=(15, 4), face=(17, 6), neck=(16, 17)), 'owl': dict(head=(16, 4), face=(19, 9)),
    'chick': dict(head=(15, 1), face=(18, 10), neck=(16, 21), back=(9, 15)),
    'panda': dict(head=(16, 0)), 'jelly': dict(head=(15, 4), face=(17, 10), neck=(15, 15), back=(9, 11), tail=(9, 16)),
    'mushroom': dict(head=(15, 1), face=(18, 12), neck=(16, 18)), 'bear': dict(head=(16, 3), face=(18, 10)),
    'hamster': dict(head=(15, 7), face=(18, 10), neck=(16, 20), back=(9, 14), tail=(8, 19)),
    'slime': dict(head=(14, 5), face=(17, 14), neck=(16, 21), back=(6, 17), tail=(5, 22)),
}
def anchors(kind):
    a = dict(DEFAULT_ANCHORS); a.update(ANCHORS.get(kind, {})); return a

P = dict(K='#2b2440', P='#5a2a8c', Y='#ffc83d', y='#ffe066', R='#e63946', r='#ff8fab', B='#3a86ff', b='#9ad1ff',
         W='#ffffff', w='#e8e6f2', G='#5a9b45', g='#9be07a', S='#9aa5b1', s='#c9d1da', O='#c58b4c', o='#f4a261',
         C='#2ec4b6', c='#bff7ef', L='#c77dff', l='#e9d5ff', N='#4a2c2a', T='#ff7a3d', V='#7b2cbf', E='#f1e3c8', D='#3c2a6e', F='#ff9f1c', f='#ffd166',
         M='#ff5d8f', A='#a7c957', a='#6a994e', H='#2b2d42')

# slot, name, rows, (dx, dy) fine offset
ACC = [
 # ---------------- head (bottom row sits on the head anchor)
 ('head', 'tophat', '마술사 실크햇', ['..PPPPP..', '..PPPPP..', '..PPPPP..', '..YYYYY..', 'PPPPPPPPP'], (0, 1)),
 ('head', 'crown', '왕관', ['Y..Y..Y', 'YY.Y.YY', 'YYYYYYY', 'YRYBYRY', 'YYYYYYY'], (0, 1)),
 ('head', 'flowers', '꽃 화관', ['r.y.L.r.y', 'GgGgGgGgG'], (0, 2)),
 ('head', 'viking', '바이킹 투구', ['E.......E', 'E..sss..E', 'EESSSSSEE', '.SSSSSSS.', 'OOOOOOOOO'], (0, 2)),
 ('head', 'goggles', '탐험가 고글', ['NNNNNNOOO.', 'NNNNNNOCcO', '......OCCO', '.......OO.'], (1, 4)),
 ('head', 'catband', '고양이 귀 머리띠', ['.H....H..', 'HrH..HrH.', 'HHHHHHHHH'], (0, 2)),
 ('head', 'halo', '천사 고리', ['.yyyyy.', 'y.....y', '.yyyyy.', '.......', '.......'], (0, 0)),
 ('head', 'pirate', '해적 두건', ['....RRRRR.', '..RRWRRWRR', 'RRRRRRRRRR', 'RR........', '.R........'], (-1, 3)),
 ('head', 'sprout', '새싹', ['gg.gg', '.gGg.', '..G..', '..G..'], (0, 1)),
 ('head', 'beanie', '방울 비니', ['...W...', '..BBB..', '.BBBBB.', 'BBBBBBB', 'WwWwWwW'], (0, 3)),
 ('head', 'party', '파티 고깔', ['..f..', '..M..', '.MfM.', '.MMM.', 'fMMMf', 'MMMMM'], (0, 1)),
 ('head', 'witch', '마녀 모자', ['......D....', '.....DD....', '....DDD....', '...DDDD....', '..FFFFFF...', 'DDDDDDDDDDD'], (0, 2)),
 ('head', 'headphones', '헤드폰', ['..RRRRR..', '.R.....R.', 'R.......R', 'R........', 'RRR......', 'RRR......', 'RRR......'], (-2, 7)),
 ('head', 'chef', '셰프 모자', ['.WW.WW.', 'WWWWWWW', 'WWWWWWW', '.WWWWW.', '.wwwww.'], (0, 2)),
 # ---------------- face (rows placed so that the marked lens covers the eye)
 ('face', 'heartglasses', '하트 선글라스', ['.....M.M', 'KKKKMMMM', '.....MM.'], (-5, -1)),
 ('face', 'roundglasses', '동글 안경', ['.....KKKK', 'KKKKKKccK', '.....KccK', '.....KKKK'], (-5, -1)),
 ('face', 'monocle', '외눈 안경', ['YYYY', 'Yc.Y', 'Y..Y', 'YYYY', '.Y..', '.Y..'], (-1, -1)),
 ('face', 'mask', '가면무도회 가면', ['..VVVVV', 'VVVV..V', '..VVVVV'], (-3, -1)),
 ('face', 'mustache', '콧수염', ['NNNN.', '.NNNN'], (2, 4)),
 ('face', 'starsticker', '별 스티커', ['.Y.', 'YYY', '.Y.'], (-1, 3)),
 ('face', 'facepaint', '전사 페인트', ['BBB', '...', 'BBB'], (-1, 3)),
 # ---------------- neck (top row at the neck anchor)
 ('neck', 'scarf', '목도리', ['RRRRRRRRR', 'RWRWRWRWR', '.RR......', '.RR......', 'RRR......'], (0, 0)),
 ('neck', 'bell', '방울 목걸이', ['RRRRRRRR', '.....YY.', '.....YY.'], (0, 0)),
 ('neck', 'bowtie', '나비넥타이', ['BB.BB', 'BBBBB', 'BB.BB'], (2, 0)),
 ('neck', 'pearls', '진주 목걸이', ['W.W.W.W.W', '.W.W.W.W.'], (0, 0)),
 ('neck', 'medal', '금메달', ['B.....B', '.B...B.', '..B.B..', '...Y...', '..YfY..', '...Y...'], (1, 0)),
 ('neck', 'leis', '꽃 목걸이', ['ryGryGryG', '.yGryGry.'], (0, 0)),
 ('neck', 'brooch', '망토 브로치', ['OOROO'], (1, 0)),
 # ---------------- back (right edge at the back anchor)
 ('back', 'angel', '천사 날개', ['....WWWW', '..WWWWWW', 'WWWwWWW.', '.WWWwW..', '...WWW..'], (0, -4)),
 ('back', 'bat', '박쥐 날개', ['....DDDD', '..DDDDDD', 'DDDDDDD.', 'D.D.DD..'], (0, -3)),
 ('back', 'butterfly', '나비 날개', ['FFFF....', 'FWFFF...', '.FFFFF..', '...BBBB.', '..BbBB..', '...BB...'], (1, -4)),
 ('back', 'jetpack', '제트팩', ['ss.', 'SS.', 'RS.', 'SS.', 'SS.', 'Ff.', '.F.'], (1, -1)),
 ('back', 'backpack', '탐험 배낭', ['oooo', 'oNNo', 'oooo', 'oooo'], (1, -1)),
 ('back', 'shell', '거북 등껍질', ['.aaaa.', 'aAaaAa', 'aaAAaa', '.aaaa.'], (2, -1)),
 ('back', 'capeback', '영웅 망토', ['....RR', '...RRR', '..RRRR', '.RRRRR', 'RRRRRR', 'RRRRR.'], (2, -1)),
 # ---------------- tail (right-centre at the tail anchor)
 ('tail', 'foxtail', '여우 꼬리', ['WW.....', 'WTTT...', '.TTTTT.', '..TTTTT', '....TTT'], (0, -3)),
 ('tail', 'cattail', '고양이 꼬리', ['H....', 'H....', '.H...', '..HHH'], (0, -3)),
 ('tail', 'dragontail', '용 꼬리', ['f......', 'LL.f.f.', '.LLLLLL', '...LLLL'], (0, -2)),
 ('tail', 'peacock', '공작 꼬리', ['C.B.C..', 'fCfBfC.', 'CCBBCC.', '.CCBCCC', '...CCCC'], (0, -3)),
 ('tail', 'bolt', '번개 꼬리', ['Y.....', 'YY....', '.YYY..', '...YY.', '...YYY'], (0, -3)),
 ('tail', 'octo', '문어 다리', ['L.....', '.L....', '.LL.L.', '..LLLL', '...LLL'], (0, -3)),
 ('tail', 'cloud', '구름 꼬리', ['.WW....', 'WWWWW..', 'WWWWWWW', '.wwwww.'], (0, -2)),
]

# trails: particle pixel shapes + colours (drawn behind the runner in game)
TRAILS = [
 ('fire', '불꽃', ['#ff7b00', '#ffb703', '#ff4800'], [['.X.', 'XXX', '.X.'], ['X']]),
 ('rainbow', '무지개', ['#ff595e', '#ffca3a', '#8ac926', '#1982c4', '#6a4c93'], [['XX']]),
 ('stardust', '별가루', ['#ffe45e', '#fff3b0'], [['.X.', 'XXX', '.X.'], ['X']]),
 ('petals', '꽃잎', ['#ffb7c5', '#ff8fab'], [['XX', '.X'], ['X.', 'XX']]),
 ('bubbles', '비눗방울', ['#9ad1ff', '#4cc9f0'], [['.X.', 'X.X', '.X.'], ['X']]),
 ('notes', '음표', ['#7b2cbf', '#c77dff'], [['.XX', '.X.', 'XX.'], ['X']]),
 ('pixels', '픽셀', ['#00f5d4', '#f15bb5', '#fee440', '#00bbf9'], [['XX', 'XX'], ['X']]),
]

def build(rows):
    """returns (w, h, cells) with a one-pixel outline added around filled pixels; origin shifted by 1"""
    h = len(rows); w = max(len(r) for r in rows)
    cells = {}
    for y, r in enumerate(rows):
        for x, ch in enumerate(r):
            if ch != '.': cells[(x + 1, y + 1)] = P[ch]
    out = {}
    for (x, y) in cells:
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            n = (x + dx, y + dy)
            if n not in cells: out[n] = OUT
    cells.update(out)
    return w + 2, h + 2, cells

def placement(slot, w, h, d):
    """top-left offset (relative to the anchor) of the outlined map"""
    dx, dy = d
    iw, ih = w - 2, h - 2
    if slot == 'head': return -(iw // 2) - 1 + dx, -ih + dy - 1
    if slot == 'face': return dx - 1, dy - 1
    if slot == 'neck': return -(iw // 2) - 1 + dx, dy - 1
    if slot in ('back', 'tail'): return -iw - 1 + dx, -(ih // 2) - 1 + dy
    return 0, 0

def acc_list():
    res = []
    for slot, key, name, rows, d in ACC:
        w, h, cells = build(rows)
        ox, oy = placement(slot, w, h, d)
        res.append(dict(slot=slot, key=key, name=name, w=w, h=h, ox=ox, oy=oy,
                        px=[[x, y, c] for (x, y), c in sorted(cells.items())]))
    return res
