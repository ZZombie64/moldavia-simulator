# Il palazzo 11, la base della banda (docs/design.md: la facciata sul cortile è la bandiera moldava, dipinta da loro).
# Un palazzo a pannelli dei primi anni '70, di cinque piani, mai aggiustato: giunti neri di catrame, pannelli che non
# combaciano, piastrelline cadute, zoccolo umido, tubo giallo del gas a vista, pluviali arrugginiti, balconi chiusi ognuno a
# modo suo, tetto rattoppato. La bandiera è vernice data a rullo da ladri squattrinati: slavata, a chiazze, colata.
#
#   palazzo-11            i muri, il tetto e quello che ci sta attaccato, a pezzi: cortile, viale, fianchi, tetto. Origine a
#                         terra al centro del palazzo, davanti (+x) il cortile. I buchi delle finestre hanno la strombatura e il
#                         vetro lo mette il gioco (base.ts); dietro c'è il corpo del palazzo, 13 cm più in dentro
#   palazzo-11-finestra   il telaio e il davanzale (origine sul muro, al piano, al centro; il vetro sta a x = -0.08)
#   palazzo-11-balcone    origine sul muro all'altezza del pavimento; sporge 1.15, largo 2.9
#   palazzo-11-portone    al posto di `portone`: stesso posto, stessa lampada
#   palazzo-11-targa      il numero, una lamiera di 90 × 66 cm (origine sul muro, al centro)
#   palazzo-11-insegna    il numero sul tetto, due 1 di lamiera su un telaio di ferro angolare
#   stemma-moldavo        l'aquila dipinta, un foglio solo (origine sul muro, al centro)
#
# Si lancia senza finestra:  blender -b --python blender/palazzo-11/palazzo_11.py [-- id...]
import math, os, random, sys
HERE = os.path.dirname(os.path.abspath(__file__))
BLENDER = os.path.dirname(HERE)
sys.path[:0] = [HERE, os.path.join(BLENDER, 'persona')]
sys.dont_write_bytecode = True
import bpy
from mathutils import Matrix, Vector
import fredkit as fk
from muri import (FH, HX, HZ, Layer, Mesh, blob, inside, mix, mul, noise2, place, ragged, rect, sheet, steps, streak)

k = dict(dirt=False)
FLOORS = 5
TOP = FLOORS * FH  # 14.0; il muretto del tetto arriva a 14.75
PLINTH = 0.5
IN = -0.13  # dove comincia il corpo del palazzo, dietro il muro
WIN = (0.65, 0.8, 2.2)  # mezza larghezza, da, a (dal pavimento del piano)
DOORS = (-7.5, 7.5, 22.5)
DOOR = (0.66, 2.15)
GATE = (-27.1, -23.9, 2.3)  # la saracinesca (shared/src/garage.ts, GARAGE_DOOR)

CONC = (0.6, 0.575, 0.52)
CONC_D = (0.47, 0.45, 0.41)
CONC_L = (0.69, 0.665, 0.6)
MORTAR = (0.42, 0.385, 0.335)
TILE = (0.8, 0.755, 0.64)
TILE_G = (0.68, 0.72, 0.66)
BAND = (0.66, 0.4, 0.29)
TAR = (0.095, 0.085, 0.08)
RUST = (0.44, 0.25, 0.14)
RUST_L = (0.58, 0.34, 0.18)
IRON = (0.3, 0.31, 0.31)
TIN = (0.55, 0.56, 0.54)
TIN_D = (0.4, 0.42, 0.42)
GAS = (0.8, 0.62, 0.13)
WOOD = (0.46, 0.33, 0.2)
WOOD_D = (0.31, 0.21, 0.13)
PAINT_W = (0.82, 0.79, 0.7)
BLACK = (0.07, 0.07, 0.08)
DARKWIN = (0.05, 0.06, 0.09)
# la vernice: com'era nel barattolo e com'è dopo qualche estate
BLUE, BLUE_W = (0.12, 0.2, 0.4), (0.36, 0.43, 0.5)
YELLOW, YELLOW_W = (0.77, 0.58, 0.17), (0.75, 0.67, 0.45)
RED, RED_W = (0.54, 0.13, 0.11), (0.6, 0.36, 0.3)
FLAG = ((BLUE, BLUE_W), (YELLOW, YELLOW_W), (RED, RED_W))
G2B = Matrix(((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, 0, 0), (0, 0, 0, 1)))  # coordinate del gioco -> Blender


# ---------------------------------------------------------------- scatole e tubi, in coordinate del gioco o della facciata
def gbox(P, x0, x1, y0, y1, z0, z1, c, rot=None, **kw):
    at = None
    if rot:
        m = Matrix.Translation(((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2))
        r = Matrix.Rotation(rot[0], 4, 'X') @ Matrix.Rotation(rot[1], 4, 'Y') @ Matrix.Rotation(rot[2], 4, 'Z')
        at = G2B @ m @ r @ m.inverted() @ G2B.inverted()
    return P.box(x0, x1, -z1, -z0, y0, y1, c, at=at, **{**k, **kw})


def gtube(P, a, b, r, c, seg=6, **kw):
    return P.tube((a[0], -a[2], a[1]), (b[0], -b[2], b[1]), r, c, seg=seg, **{**k, **kw})


def gblob(P, x, y, z, rx, ry, rz, c, seg=6, rings=4):
    return P.blob(x, -z, y, rx, rz, ry, c, seg=seg, rings=rings, **k)


def make_flat(P, name, parent, col):
    """un pezzo attaccato al muro: le facce che guardano il muro non le vede nessuno"""
    P.bm.normal_update()
    for f in [f for f in P.bm.faces if f.normal.x < -0.92]:
        P.cols.pop(f, None)
        P.bm.faces.remove(f)
    return P.make(name, parent, col)


def wbox(P, side, t0, t1, v0, v1, o0, o1, c, lean=0.0):
    """scatola attaccata a una facciata; lean: storta nel piano del muro"""
    a, b = place(side, t0, v0, o0), place(side, t1, v1, o1)
    lo = [min(a[i], b[i]) for i in range(3)]
    hi = [max(a[i], b[i]) for i in range(3)]
    at = None
    if lean:
        mid = Matrix.Translation([(lo[i] + hi[i]) / 2 for i in range(3)])
        at = mid @ Matrix.Rotation(lean, 4, 'X' if side in 'sn' else 'Y') @ mid.inverted()
    return P.box(lo[0], hi[0], lo[1], hi[1], lo[2], hi[2], c, at=at, **k)


def wtube(P, side, pts, r, c, seg=5, caps=True):
    for a, b in zip(pts, pts[1:]):
        P.tube(place(side, *a), place(side, *b), r, c, seg=seg, caps=caps, **k)


# ---------------------------------------------------------------- i muri
def cols_of(side):
    """i pannelli di una facciata: i giunti, da sinistra a destra lungo t"""
    half, n = (HX, 18) if side in 'sn' else (HZ, 3)
    return [-half + 2 * half * i / n for i in range(n + 1)]


def windows_of(side):
    """dove building.ts mette una finestra: (t, piano)"""
    xs = cols_of(side)
    out = []
    for fl in range(FLOORS):
        for a, b in zip(xs, xs[1:]):
            t = (a + b) / 2
            if side == 's':
                if fl == 0 and (any(abs(d - t) < 2 for d in DOORS + (-22.5,)) or t < -21):
                    continue
                if fl and abs(t) < 5.9:
                    continue  # lì c'è lo stemma
            out.append((t, fl))
    return out


def win_rect(t, fl, m=0.0):
    w, a, b = WIN
    return rect(t - w - m, t + w + m, fl * FH + a - m, fl * FH + b + m)


def third(t):
    return 0 if t < -10 else 1 if t < 10 else 2


def flag_paint(i, tone=1.0, thin=0.0):
    """la vernice di una fascia: scolorita dal sole verso l'alto, sporca in basso, mai uguale; `thin`: quanto è tirata"""
    raw, washed = FLAG[i]

    def at(t, v):
        w = 0.16 + 0.44 * v / TOP + 0.5 * noise2(t * 0.16, v * 0.22, i) + 0.26 * noise2(t * 0.7, v * 0.7, i + 5)
        c = mix(raw, washed, max(0.0, min(1.0, w)))
        # dove la mano è tirata il cemento traspare, a chiazze
        c = mix(c, CONC_L, max(0.0, min(0.8, thin * (1 + 0.9 * noise2(t * 0.55, v * 0.8, i + 13)))))
        return mul(c, tone * (0.97 + 0.12 * noise2(t * 0.5, v * 0.3, i + 9)) * (0.82 + 0.18 * min(1.0, v / 1.6)))
    return at


def concrete(c, key=0.0, tone=1.0):
    return lambda t, v: mul(c, tone * (1 + 0.13 * noise2(t * 0.4, v * 0.4, key) + 0.07 * noise2(t * 1.7, v * 1.7, key + 2)))


def damp(top):
    """l'umido che sale da terra: verde scuro in basso, sfuma in alto"""
    def at(t, v):
        q = max(0.0, min(1.0, 1 - v / top))
        return mix((0.93, 0.93, 0.9), (0.52, 0.56, 0.46), q)
    return at


def reveal(M, side, poly, out, color, back=IN):
    """la strombatura di un buco: dal muro fino al corpo del palazzo"""
    cx, cy = sum(p[0] for p in poly) / len(poly), sum(p[1] for p in poly) / len(poly)
    for a, b in zip(poly, poly[1:] + poly[:1]):
        mid = place(side, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0)
        M.quad(place(side, *a, out), place(side, *b, out), place(side, *b, back), place(side, *a, back), color,
               place(side, cx, cy, 0) - mid)


def panels(M, side, rnd, layers, holes, tone, reveal_color):
    """un foglio per pannello, ognuno sporge un po' più o un po' meno del vicino"""
    xs = cols_of(side)
    offs = {}
    for fl in range(FLOORS):
        for c, (a, b) in enumerate(zip(xs, xs[1:])):
            v0, v1 = fl * FH + (PLINTH if fl == 0 else 0.0), (fl + 1) * FH
            o = rnd.uniform(0.004, 0.032)
            offs[c, fl] = o
            g = 0.012
            base = rect(a + (g if c else -0.025), b - (g if c < len(xs) - 2 else -0.025), v0 + (g if fl else 0), v1 - g)
            own = tone(c, fl)
            pts = [(a + (b - a) * (i + rnd.uniform(-0.2, 0.2)) / 2, v0 + (v1 - v0) * (j + rnd.uniform(-0.2, 0.2)) / 2)
                   for i in (0, 1, 2) for j in (0, 1, 2)]
            lo, hi = base[0], base[2]
            pts = [(max(lo[0] + 0.01, min(hi[0] - 0.01, x)), max(lo[1] + 0.01, min(hi[1] - 0.01, y))) for x, y in pts]
            sheet(M, side, base, [Layer(rect(a - 1, b + 1, v0 - 1, v1 + 1), own)] + layers, holes, o, pts)
    for t, fl in windows_of(side):
        c = min(range(len(xs) - 1), key=lambda i: abs((xs[i] + xs[i + 1]) / 2 - t))
        reveal(M, side, win_rect(t, fl), offs[c, fl], reveal_color(t, fl))
    return offs


def joints(M, side, rnd, gaps, color):
    """i giunti fra i pannelli: cordoni di catrame spalmati a mano. gaps: rettangoli da saltare"""
    xs = cols_of(side)

    def cord(pts, vertical):
        # tre file di punti: i bordi affondano nel muro, il colmo sporge
        n = len(pts)
        w = [rnd.uniform(0.045, 0.085) for _ in range(n)]
        for i in range(n - 1):
            (t0, v0), (t1, v1) = pts[i], pts[i + 1]
            mid = ((t0 + t1) / 2, (v0 + v1) / 2)
            if any(inside(g, *mid) for g in gaps):
                continue
            c = color(*mid, vertical)
            d = lambda p, s, q: place(side, p[0] + (s * w[q] if vertical else 0), p[1] + (0 if vertical else s * w[q]), 0.002 if s else 0.05)
            for s in (-1, 1):
                M.quad(d(pts[i], s, i), d(pts[i], 0, i), d(pts[i + 1], 0, i + 1), d(pts[i + 1], s, i + 1), c,
                       place(side, 0, 0, 1) - place(side, 0, 0, 0))

    for x in xs[1:-1]:
        v = [PLINTH] + [fl * FH + q for fl in range(FLOORS) for q in ((1.5,) if fl == 0 else (0.0, 1.4))] + [TOP]
        cord([(x + rnd.uniform(-0.025, 0.025), y) for y in v], True)
    for fl in range(1, FLOORS + 1):
        pts = []
        for a, b in zip(xs, xs[1:]):
            pts += [(a, fl * FH + rnd.uniform(-0.03, 0.03)), ((a + b) / 2, fl * FH + rnd.uniform(-0.03, 0.03))]
        pts.append((xs[-1], fl * FH))
        cord(pts, False)


def plinth(M, side, rnd, openings, drips=()):
    """lo zoccolo di cemento: sporge, bagnato, con le finestrelle della cantina"""
    xs = cols_of(side)
    o = 0.075
    lim = xs[-1] + o
    cuts = sorted(openings)
    spans, a = [], -lim
    for c0, c1 in cuts:
        spans.append((a, c0))
        a = c1
    spans.append((a, lim))
    vents = [Layer(rect(t - 0.28, t + 0.28, 0.16, 0.36), BLACK) for t in
             [(p + q) / 2 + rnd.uniform(-0.5, 0.5) for p, q in list(zip(xs, xs[1:]))[1::3]]]
    moss = [Layer(blob(rnd, rnd.uniform(-lim, lim), rnd.uniform(0.0, 0.14), rnd.uniform(0.5, 1.4), rnd.uniform(0.1, 0.26), 7),
                  (0.62, 0.72, 0.5), True) for _ in range(int(lim * 0.7))]
    chips = [Layer(blob(rnd, rnd.uniform(-lim, lim), rnd.uniform(0.2, 0.5), rnd.uniform(0.2, 0.6), rnd.uniform(0.08, 0.2), 6), MORTAR)
             for _ in range(int(lim * 0.4))]
    base = concrete(CONC_D, 40)
    for a, b in spans:
        n = max(1, round((b - a) / 3.3))
        for i in range(n):
            t0, t1 = a + (b - a) * i / n, a + (b - a) * (i + 1) / n
            sheet(M, side, rect(t0, t1, -0.05, PLINTH),
                  [Layer(rect(t0 - 1, t1 + 1, -1, 1), lambda t, v: mul(base(t, v), 0.62 + 0.76 * max(0, min(0.5, v))))]
                  + chips + list(drips) + moss + vents, [], o, [(t0 + (t1 - t0) * q / 3, 0.25) for q in (1, 2)])
            M.quad(place(side, t0, PLINTH, o), place(side, t1, PLINTH, o), place(side, t1, PLINTH + 0.05, 0.0),
                   place(side, t0, PLINTH + 0.05, 0.0), CONC_D, (0, 0, 1))
        for t in (a, b):
            if abs(t) < lim - 0.01:
                M.quad(place(side, t, -0.05, o), place(side, t, PLINTH + 0.05, o), place(side, t, PLINTH + 0.05, IN),
                       place(side, t, -0.05, IN), CONC_D, place(side, (cuts[0][0] + cuts[0][1]) / 2 if t < cuts[0][1] + 0.01 else
                       min((c for c in cuts), key=lambda c: min(abs(c[0] - t), abs(c[1] - t)))[0] + 0.5, 0, 0) - place(side, t, 0, 0))


def apron(M, side, rnd, openings):
    """il marciapiede di cemento attorno al palazzo: a lastre, spaccato, qualcuna manca"""
    half = (HX if side in 'sn' else HZ) + 0.85
    t = -half
    while t < half - 0.3:
        e = min(half, t + rnd.uniform(1.4, 2.6))
        if any(c0 - 0.1 < e and c1 + 0.1 > t for c0, c1 in openings) or rnd.random() < 0.13:
            t = e
            continue
        y0, y1, w = rnd.uniform(0.03, 0.055), rnd.uniform(0.015, 0.035), rnd.uniform(0.7, 0.88)
        w2 = w + rnd.uniform(-0.12, 0.08)
        c = mul(CONC_D, rnd.uniform(0.82, 1.08))
        a, b = t + 0.02, e - 0.02
        A, B, C, D = (place(side, a, y0, 0.05), place(side, b, y0, 0.05), place(side, b, y1, w), place(side, a, y1, w2))
        M.quad(A, B, C, D, [mul(c, 0.72), mul(c, 0.72), c, c], (0, 0, 1))
        M.quad(D, C, place(side, b, -0.06, w + 0.02), place(side, a, -0.06, w2 + 0.02), mul(c, 0.7), place(side, 0, 0, 1) - place(side, 0, 0, 0))
        t = e


def drain(P, side, t, rnd, broken=None):
    """il pluviale: lamiera arrugginita, i giunti, le staffe; broken: il piano dove ne manca un pezzo"""
    v, out = 0.28, 0.13
    x = t
    while v < TOP - 0.1:
        e = min(TOP - 0.1, v + rnd.uniform(1.6, 2.2))
        nx = t + rnd.uniform(-0.035, 0.035)
        if not (broken and broken[0] < (v + e) / 2 < broken[1]):
            c = mix(TIN_D, RUST, rnd.uniform(0.15, 0.95))
            P.tube(place(side, x, v, out), place(side, nx, e + 0.05, out + rnd.uniform(-0.02, 0.02)), 0.06, c, seg=6, caps=False, **k)
            wbox(P, side, nx - 0.085, nx + 0.085, e - 0.06, e - 0.01, 0.0, out + 0.075, RUST)
        x, v = nx, e
    P.tube(place(side, t, 0.3, out), place(side, t, 0.1, out + 0.24), 0.062, RUST, seg=6, **k)
    a = place(side, t, TOP - 0.1, 0.16)
    P.box(a.x - 0.17, a.x + 0.17, a.y - 0.17, a.y + 0.17, a.z - 0.1, a.z + 0.2, TIN_D, taper=-0.25, **k)


def cable(P, side, pts):
    wtube(P, side, pts, 0.018, BLACK, seg=3, caps=False)


# ---------------------------------------------------------------- la facciata sul cortile: la bandiera
LETTERS = {  # a pennello: linee spezzate in un quadrato largo 0.6 e alto 1
    'N': [[(0, 0), (0, 1), (0.55, 0), (0.55, 1)]], 'U': [[(0, 1), (0.02, 0.15), (0.28, 0), (0.54, 0.15), (0.55, 1)]],
    'P': [[(0, 0), (0, 1), (0.5, 0.9), (0.5, 0.55), (0, 0.45)]], 'A': [[(0, 0), (0.28, 1), (0.56, 0)], [(0.1, 0.36), (0.46, 0.36)]],
    'R': [[(0, 0), (0, 1), (0.5, 0.9), (0.48, 0.55), (0, 0.48), (0.55, 0)]], 'C': [[(0.55, 0.9), (0.2, 1), (0, 0.5), (0.2, 0), (0.55, 0.1)]],
    'T': [[(0, 1), (0.6, 1)], [(0.3, 1), (0.3, 0)]], 'I': [[(0.15, 0), (0.15, 1)]], '!': [[(0.12, 0.35), (0.14, 1)], [(0.12, 0.0), (0.12, 0.13)]],
}


def brush(pts, w):
    """un tratto di pennello largo w: un quadrilatero per pezzo, che copre anche i gomiti"""
    out = []
    for (ax, ay), (bx, by) in zip(pts, pts[1:]):
        d = Vector((bx - ax, by - ay))
        n = d.normalized()
        s = Vector((-n.y, n.x)) * w / 2
        a, b = Vector((ax, ay)) - n * w * 0.4, Vector((bx, by)) + n * w * 0.4
        out.append([tuple(a - s), tuple(b - s * 0.85), tuple(b + s * 0.85), tuple(a + s)])
    return out


def lettering(rnd, text, t, v, h, color, w=0.075, step=0.72):
    out = []
    for ch in text:
        if ch != ' ':
            dy, sc = rnd.uniform(-0.03, 0.03), h * rnd.uniform(0.93, 1.07)
            for line in LETTERS[ch]:
                out += [Layer(q, color) for q in brush([(t + x * sc, v + dy + y * sc) for x, y in line], w)]
        t += h * (step if ch not in 'I!' else 0.42)
    return out


def cortile():
    r, col = fk.root('palazzo-11-cortile')
    rnd = random.Random(1111)
    wins = windows_of('s')
    holes = [win_rect(t, fl) for t, fl in wins]
    gate = rect(GATE[0], GATE[1], -1, GATE[2])
    holes += [gate] + [rect(d - DOOR[0], d + DOOR[0], -1, DOOR[1]) for d in DOORS]
    raw = concrete(CONC, 3)
    L = []
    # dove una fascia passa sopra l'altra: il rullo non va mai dritto
    for x, i in ((-10, 0), (10, 2)):
        v = PLINTH
        edge = []
        while v < TOP:
            e = min(TOP, v + rnd.uniform(0.5, 1.3))
            d = rnd.uniform(-0.1, 0.38) * (1 if i == 0 else -1)
            edge += [(x + d, v), (x + d + rnd.uniform(-0.05, 0.05), e)]
            v = e
        far = x - 0.6 if i == 0 else x + 0.6
        L.append(Layer([(far, PLINTH - 1)] + edge + [(far, TOP + 1)], flag_paint(i)))
    # le strisciate di rullo: una seconda mano qua e là, o una mano annacquata
    for _ in range(56):
        t, v = rnd.uniform(-29.5, 29.5), rnd.uniform(0.6, 12.6)
        n, w = rnd.randint(1, 4), 0.32
        top = steps(rnd, t, t + n * w, v + rnd.uniform(0.8, 1.9), (0, 0.5), (w, w + 0.01))
        low = steps(rnd, t, t + n * w, v, (0, 0.5), (w, w + 0.01), up=False)
        q = rnd.choice((0.84, 0.88, 1.12, 1.18, 1.22))
        L.append(Layer(low + top[::-1], (q, q, q * (0.98 if q < 1 else 1.02)), True))
    # in cima il braccio non arrivava: il cemento resta fuori, a gradini
    for a, b in ((-30.1, -21.5), (-19.8, -12.9), (-11.5, -6.2), (-3.2, 4.4), (8.0, 14.6), (16.9, 24.6), (27.2, 30.1)):
        edge = steps(rnd, a, b, TOP, (0.08, 0.95), up=False, miss=0.12)
        L.append(Layer(edge + [(b, TOP + 1), (a, TOP + 1)], raw))
    # vicino a terra hanno finito la vernice, o la pazienza
    for a, b in ((-30.1, -27.3), (-21.6, -14.0), (-3.0, 2.6), (12.4, 20.2), (24.0, 30.1)):
        edge = steps(rnd, a, b, PLINTH, (0.03, 0.55), miss=0.2)
        L.append(Layer([(b, PLINTH - 1), (a, PLINTH - 1)] + edge, raw))
    # il cemento attorno alle finestre: lasciato fuori col rullo, qualcuna rifinita a pennello
    for t, fl in wins:
        q = rnd.random()
        if q < 0.6:
            m = [rnd.uniform(0.03, 0.26) for _ in range(4)]
            w, a, b = WIN
            y = fl * FH
            L.append(Layer(ragged(rnd, t - w - m[0], t + w + m[1], y + a - m[2], y + b + m[3], 0.045, 0.75), raw))
    # la vernice venuta via a scaglie: soprattutto sui giunti, sotto i davanzali e in cima
    xs = cols_of('s')
    for _ in range(46):
        q = rnd.random()
        if q < 0.45:
            t, v = rnd.choice(xs) + rnd.uniform(-0.3, 0.3), rnd.uniform(1, 13.6)
            s = (rnd.uniform(0.15, 0.4), rnd.uniform(0.3, 1.0))
        elif q < 0.75:
            t, v = rnd.uniform(-29, 29), rnd.randint(1, 4) * FH + rnd.uniform(-0.25, 0.25)
            s = (rnd.uniform(0.4, 1.2), rnd.uniform(0.12, 0.35))
        else:
            t, v = rnd.uniform(-29, 29), rnd.uniform(1, 13)
            s = (rnd.uniform(0.2, 0.55), rnd.uniform(0.2, 0.5))
        if abs(t) < 5.6 and 4.5 < v < 13:
            continue  # sullo stemma niente
        L.append(Layer(blob(rnd, t, v, *s, n=8, rough=0.35), raw))
    # un pannello rifatto: i vecchi mattoni e la malta
    L.append(Layer(blob(rnd, 19.3, 9.7, 0.75, 0.95, 9, 0.25), MORTAR))
    L.append(Layer(blob(rnd, -13.4, 4.4, 0.7, 0.5, 9, 0.25), MORTAR))
    # NU PARCATI, a pennello, accanto alla saracinesca
    L += lettering(rnd, 'NU', -29.65, 1.75, 0.42, PAINT_W, 0.085)
    L += lettering(rnd, 'PARCA!', -29.72, 1.14, 0.42, PAINT_W, 0.085)
    # le colature: della vernice stessa, e della ruggine sotto i davanzali
    for _ in range(52):
        t, v = rnd.uniform(-29.6, 29.6), rnd.uniform(1.5, 13.4)
        q = rnd.choice((0.72, 0.8, 0.8, 1.2))
        L.append(Layer(streak(rnd, t, v, rnd.uniform(0.5, 1.6), rnd.uniform(0.05, 0.1)), (q, q, q), True))
    for t, fl in wins:
        for _ in range(rnd.choice((0, 1, 1))):
            L.append(Layer(streak(rnd, t + rnd.uniform(-0.66, 0.66), fl * FH + 0.79, rnd.uniform(0.35, 1.1), rnd.uniform(0.07, 0.15)),
                           (0.8, 0.68, 0.56), True))
    # l'acqua nera che cola dal bordo del tetto
    for _ in range(34):
        t = rnd.uniform(-29.8, 29.8)
        L.append(Layer(streak(rnd, t, TOP + 0.05, rnd.uniform(0.6, 3.2) * (0.5 if abs(t) < 5 else 1), rnd.uniform(0.14, 0.42)), (0.66, 0.64, 0.6), True))
    # l'umido da terra
    edge = [(-30.5 + i * 1.45, rnd.uniform(0.75, 1.55)) for i in range(43)]
    L.append(Layer([(31, -1), (-31, -1)] + edge, damp(1.7), True))

    # i pannelli dati con quello che restava nel secchio (colonna, piano); attorno allo stemma no
    THIN = {(0, 4): 0.5, (2, 2): 0.42, (3, 4): 0.55, (4, 1): 0.38, (5, 3): 0.45, (1, 0): 0.35, (6, 0): 0.32, (11, 4): 0.42,
            (12, 3): 0.48, (13, 1): 0.36, (14, 4): 0.55, (15, 2): 0.46, (16, 0): 0.36, (17, 3): 0.5}
    odd = {(4, 3): 0.8, (1, 2): 1.16, (14, 1): 0.82, (16, 3): 1.14, (6, 4): 0.9, (11, 1): 1.08, (13, 4): 0.88}
    tones = {}

    def tone(c, fl):
        kt = tones.setdefault((c, fl), odd.get((c, fl), 1) * rnd.uniform(0.94, 1.06))
        return flag_paint(third(xs[c] + 1), kt, THIN.get((c, fl), 0.1))

    def side_of(t, fl):
        return mix(FLAG[third(t)][0], CONC_D, 0.35) if (int(t * 7) + fl) % 3 else CONC_D

    M = Mesh()
    offs = panels(M, 's', rnd, L, holes, tone, side_of)
    # il varco della saracinesca e quelli dei portoni
    for (a, b, h) in [(GATE[0], GATE[1], GATE[2])] + [(d - DOOR[0], d + DOOR[0], DOOR[1]) for d in DOORS]:
        for t, s in ((a, 1), (b, -1)):
            M.quad(place('s', t, -0.02, 0.03), place('s', t, h, 0.03), place('s', t, h, IN), place('s', t, -0.02, IN), CONC_D, (0, s, 0))
        M.quad(place('s', a, h, 0.03), place('s', b, h, 0.03), place('s', b, h, IN), place('s', a, h, IN), CONC_D, (0, 0, -1))
    gaps = [rect(GATE[0] - 0.05, GATE[1] + 0.05, -1, GATE[2] + 0.05)] + [rect(d - 0.8, d + 0.8, -1, 2.3) for d in DOORS]

    def tar(t, v, vertical):
        # metà dei giunti è rimasta sotto la vernice, l'altra metà è stata ripresa col catrame dopo
        q = noise2(t * 0.21, v * 0.33, 21) + (0.12 if not vertical else 0)
        paint = mul(flag_paint(third(t))(t, v), 0.62)
        return TAR if q > 0.02 else paint
    joints(M, 's', rnd, gaps, tar)
    opens = [(GATE[0], GATE[1])] + [(d - 0.75, d + 0.75) for d in DOORS]
    drips = []
    for _ in range(32):
        t = rnd.uniform(-29.5, 29.5)
        drips.append(Layer(streak(rnd, t, PLINTH + 0.02, rnd.uniform(0.1, 0.45), rnd.uniform(0.05, 0.16)), flag_paint(third(t), 1.0)))
    plinth(M, 's', rnd, opens, drips)
    apron(M, 's', rnd, [(GATE[0] - 0.2, GATE[1] + 0.2)] + [(d - 1.3, d + 1.3) for d in DOORS])
    M.make('muro-cortile', r, col)

    P = fk.Part(1112)
    drain(P, 's', -29.72, rnd, (5.0, 7.4))
    drain(P, 's', 29.72, rnd)
    drain(P, 's', 10.35, rnd, (1.0, 2.6))
    # il tubo del gas: giallo, a vista, scavalca la saracinesca e i portoni
    line, y, o = [(29.2, 0.0), (29.2, 2.5)], 2.5, 0.13
    for d in sorted(DOORS, reverse=True):
        line += [(d + 1.55, y), (d + 1.5, 3.12), (d - 1.5, 3.08), (d - 1.55, y - 0.04)]
        y -= 0.03
    line += [(-22.6, y), (-22.65, 2.82), (-28.9, 2.78), (-28.95, 2.45), (-29.3, 2.45)]
    for a, b in zip(line, line[1:]):
        n = max(1, round(math.dist(a, b) / 4.5))
        for i in range(n):
            p, q = [(a[0] + (b[0] - a[0]) * j / n, a[1] + (b[1] - a[1]) * j / n + (0.0 if j in (0, n) else -0.03)) for j in (i, i + 1)]
            c = GAS if rnd.random() < 0.7 else mix(GAS, RUST, 0.55)
            P.tube(place('s', *p, o), place('s', *q, o), 0.042, c, seg=6, caps=False, **k)
        if abs(a[0] - b[0]) > 1:
            for i in range(max(1, int(abs(a[0] - b[0]) / 3.3))):
                t = a[0] + (b[0] - a[0]) * (i + 0.5) / max(1, int(abs(a[0] - b[0]) / 3.3))
                v = a[1] + (b[1] - a[1]) * (t - a[0]) / (b[0] - a[0])
                wbox(P, 's', t - 0.02, t + 0.02, v - 0.09, v - 0.03, 0.0, o + 0.02, IRON)
    for a in line[1:-1]:
        p = place('s', *a, o)
        P.blob(p.x, p.y, p.z, 0.055, 0.055, 0.055, mix(GAS, RUST, 0.3), seg=6, rings=3, **k)
    # il contatore, nella sua cassetta senza sportello
    wbox(P, 's', 28.75, 29.12, 0.75, 1.25, 0.03, 0.24, (0.45, 0.47, 0.4), 0.05)
    wbox(P, 's', 28.8, 29.07, 0.85, 1.12, 0.24, 0.25, (0.68, 0.66, 0.58), 0.05)
    wbox(P, 's', 29.08, 29.3, 1.42, 1.47, 0.17, 0.2, (0.7, 0.13, 0.1), 0.3)
    # la cassa della saracinesca: lamiera ammaccata, col blu schizzato sopra e il ferro angolare attorno al varco
    P.box(6.03, 6.36, GATE[0] - 0.08, GATE[1] + 0.08, 2.27, 2.57, mix(TIN_D, BLUE_W, 0.35), rot=(0.012, 0, 0), jitter=0.02, **k)
    P.box(6.36, 6.375, GATE[0] + 0.5, GATE[0] + 1.5, 2.3, 2.5, RUST, rot=(0.03, 0, 0), **k)
    P.box(6.36, 6.375, GATE[1] - 0.9, GATE[1] - 0.45, 2.33, 2.56, mix(BLUE, BLUE_W, 0.4), rot=(-0.05, 0, 0), **k)
    for t in (GATE[0] - 0.05, GATE[1] + 0.05):
        wbox(P, 's', t - 0.05, t + 0.05, 0.0, 2.28, 0.03, 0.085, RUST if t < -25 else IRON, 0.004)
    # il filo della lampadina, dal buco nel muro
    cable(P, 's', [(-23.6, 2.36, 0.1), (-23.25, 2.7, 0.05), (-22.9, 3.4, 0.05), (-22.3, 3.7, 0.04)])
    # i cavi delle antenne, dal tetto alle finestre
    for t, fl, dt in ((-19.1, 3, 0.4), (-12.4, 2, -0.3), (9.0, 1, 0.5), (17.5, 2, -0.4), (24.3, 3, 0.3)):
        v = fl * FH + 2.1
        cable(P, 's', [(t + dt, TOP + 0.7, 0.12), (t + dt * 0.6, (TOP + v) / 2, 0.06), (t, v + 0.3, 0.07), (t - 0.12, v, -0.05)])
    # lo spigolo: cemento a vista, sbeccato
    for t in (-HX, HX):
        P.box(HZ - 0.02, HZ + 0.055, t - 0.055 if t < 0 else t - 0.02, t + 0.02 if t < 0 else t + 0.055, 0.0, TOP, CONC_D, **k)
    P.make('ferraglia-cortile', r, col)
    return r


# ---------------------------------------------------------------- dietro e i fianchi: piastrelline, toppe, umido
def back_wall(side, seed, name, r, col):
    rnd = random.Random(seed)
    wins = windows_of(side)
    holes = [win_rect(t, fl) for t, fl in wins]
    xs = cols_of(side)
    half = xs[-1]
    big = side == 'n'
    L = []
    # la fascia di piastrelle rosse sotto le finestre, a pezzi
    for fl in range(1, FLOORS):
        for a, b in zip(xs, xs[1:]):
            if rnd.random() < 0.12:
                continue
            y = fl * FH
            L.append(Layer(ragged(rnd, a, b, y + 0.12, y + 0.7, 0.03, 1.7), concrete(BAND, 8, rnd.uniform(0.82, 1.1))))
    # chi se l'è pitturato da solo: il suo pezzo di muro, fin dove arrivava dalla finestra
    if big:
        for t, fl, c in ((-11.67, 2, (0.42, 0.55, 0.52)), (18.33, 3, (0.68, 0.55, 0.3)), (1.67, 1, (0.55, 0.62, 0.68)), (-28.33, 3, (0.62, 0.47, 0.45))):
            y = fl * FH
            low = steps(rnd, t - 1.55, t + 1.5, y + 0.35, (0, 0.4), (0.35, 0.6), up=False)
            top = steps(rnd, t - 1.55, t + 1.5, y + 2.35, (0, 0.35), (0.35, 0.6))
            L.append(Layer(low + top[::-1], concrete(c, 12)))
    # piastrelline cadute: sotto c'è la malta, coi bordi a scaletta e qualcuna rimasta
    for _ in range(38 if big else 9):
        t, v = rnd.uniform(-half, half), rnd.uniform(0.8, 13.6)
        rt, rv = rnd.uniform(0.35, 1.2), rnd.uniform(0.25, 0.85)
        p = blob(rnd, t, v, rt, rv, 9, 0.3)
        L.append(Layer(p, concrete(rnd.choice((MORTAR, MORTAR, CONC_D)), 6)))
        for _ in range(3):
            a, b = t + rnd.uniform(-rt, rt) * 0.8, v + rnd.uniform(-rv, rv) * 0.8
            L.append(Layer(rect(a, a + 0.14, b, b + 0.12), mul(TILE, 1.02)))
    # la vernice della bandiera gira l'angolo, poi basta
    if not big:
        i = 0 if side == 'w' else 2
        v, edge = PLINTH, []
        while v < TOP:
            e = min(TOP, v + rnd.uniform(0.5, 1.2))
            t = HZ - rnd.choice((0.1, 0.35, 0.6, 0.7, 1.0, 1.35))
            edge += [(t, v), (t + rnd.uniform(-0.05, 0.05), e)]
            v = e
        L.append(Layer([(HZ + 1, PLINTH - 1)] + edge + [(HZ + 1, TOP + 1)], flag_paint(i)))
        for _ in range(9):
            t = HZ - rnd.uniform(0.2, 1.1)
            L.append(Layer(streak(rnd, t, rnd.uniform(2, 13), rnd.uniform(0.6, 1.5), 0.09), flag_paint(i, 0.9)))
    # l'acqua: dal tetto, sotto i davanzali, da terra
    for _ in range(int(half * 1.15)):
        t = rnd.uniform(-half, half)
        L.append(Layer(streak(rnd, t, TOP + 0.05, rnd.uniform(0.8, 4.5), rnd.uniform(0.16, 0.5)), (0.6, 0.59, 0.56), True))
    for t, fl in wins:
        for _ in range(rnd.choice((0, 1, 1))):
            L.append(Layer(streak(rnd, t + rnd.uniform(-0.68, 0.68), fl * FH + 0.79, rnd.uniform(0.4, 1.5), rnd.uniform(0.08, 0.18)),
                           rnd.choice(((0.68, 0.64, 0.58), (0.86, 0.66, 0.5))), True))
    edge = [(-half - 0.5 + i * 1.3, rnd.uniform(0.7, 1.9)) for i in range(int((2 * half + 1) / 1.3) + 2)]
    L.append(Layer([(edge[-1][0], -1), (edge[0][0], -1)] + edge, damp(2.0), True))
    tones = {}

    def tone(c, fl):
        if (c, fl) not in tones:
            q = rnd.random()
            tones[c, fl] = concrete(TILE_G if q < 0.2 else CONC_L if q < 0.32 else TILE, 1, rnd.uniform(0.84, 1.06))
        return tones[c, fl]

    M = Mesh()
    panels(M, side, rnd, L, holes, tone, lambda t, fl: CONC_D)
    joints(M, side, rnd, [], lambda t, v, vert: TAR if noise2(t * 0.3, v * 0.4, 31) > -0.22 else mul(MORTAR, 0.8))
    plinth(M, side, rnd, [(99, 100)] if False else [], [])
    apron(M, side, rnd, [])
    M.make('muro-' + name, r, col)
    return rnd


def viale():
    r, col = fk.root('palazzo-11-viale')
    rnd = back_wall('n', 2222, 'viale', r, col)
    P = fk.Part(2223)
    drain(P, 'n', -29.72, rnd)
    drain(P, 'n', 29.72, rnd, (3.0, 6.0))
    drain(P, 'n', -7.0, rnd, (0.2, 1.8))
    for t, fl, dt in ((-21.0, 3, 0.4), (3.0, 2, -0.3), (12.4, 3, 0.4), (22.4, 1, 0.5)):
        v = fl * FH + 2.1
        cable(P, 'n', [(t + dt, TOP + 0.7, 0.12), (t + dt * 0.6, (TOP + v) / 2, 0.06), (t, v + 0.3, 0.07), (t - 0.12, v, -0.05)])
    P.make('ferraglia-viale', r, col)
    return r


def fianchi():
    r, col = fk.root('palazzo-11-fianchi')
    rnd = back_wall('w', 3333, 'ovest', r, col)
    back_wall('e', 4444, 'est', r, col)
    P = fk.Part(3334)
    # la scala di ferro per il tetto, sul fianco ovest: comincia a tre metri, i primi pioli li hanno segati
    for t in (1.72, 2.18):
        wtube(P, 'w', [(t, 3.1, 0.22), (t, TOP + 0.9, 0.22)], 0.028, RUST, seg=5)
    for i in range(29):
        v = 3.3 + i * 0.4
        if i in (6, 17):
            continue
        wtube(P, 'w', [(1.72, v, 0.22), (2.18, v + (0.08 if i == 11 else 0), 0.22)], 0.018, RUST_L if i % 4 else IRON, seg=3)
    for v in (3.6, 6.4, 9.2, 12.0, 13.8):
        for t in (1.72, 2.18):
            wbox(P, 'w', t - 0.02, t + 0.02, v - 0.02, v + 0.02, -0.02, 0.22, IRON)
    P.make('scala-tetto', r, col)
    return r


# ---------------------------------------------------------------- il tetto
def tetto():
    r, col = fk.root('palazzo-11-tetto')
    rnd = random.Random(5555)
    M = Mesh()
    Y = TOP + 0.43
    L = []
    # i teli di catrame, le toppe, le pozze
    for i in range(13):
        a = -HX + i * 60 / 13
        L.append(Layer(rect(a, a + 60 / 13 + 0.02, -7, 7), concrete((0.235, 0.225, 0.215), i, rnd.uniform(0.82, 1.18))))
    for i in range(1, 13):
        a = -HX + i * 60 / 13
        L.append(Layer([(a - 0.06, -7), (a + 0.07, -7), (a + 0.05, 7), (a - 0.08, 7)], TAR))
    for _ in range(24):
        t, z = rnd.uniform(-28, 28), rnd.uniform(-5, 5)
        c = rnd.choice((TAR, TAR, (0.33, 0.31, 0.29), (0.3, 0.26, 0.22), (0.46, 0.47, 0.46)))
        w, d = rnd.uniform(0.5, 1.7), rnd.uniform(0.4, 1.3)
        L.append(Layer(ragged(rnd, t - w, t + w, z - d, z + d, 0.12, 1.2), c))
    for t, z, a, b in ((-15, 3.2, 1.8, 0.9), (4, -3.4, 1.4, 0.8), (21, 2.4, 1.6, 1.1)):
        L.append(Layer(blob(rnd, t, z, a * 1.25, b * 1.3, 9, 0.2), (0.17, 0.17, 0.16)))
        L.append(Layer(blob(rnd, t, z, a, b, 9, 0.2), (0.3, 0.36, 0.42)))  # una pozza: ci si vede il cielo
    for i in range(6):
        a, b = -HX + i * 10, -HX + (i + 1) * 10
        sheet(M, 's', rect(a, b, -5.85, 5.85), L, [], 0, [(a + 10 * p / 4, -5.85 + 11.7 * q / 4) for p in range(1, 4) for q in range(1, 4)],
              to=lambda t, z: Vector((z, t, Y)), toward=(0, 0, 1))
    # il muretto attorno: cemento, la scossalina di lamiera sopra, storta e in parte volata via
    for side, half in (('s', HX), ('n', HX), ('e', HZ), ('w', HZ)):
        n = 18 if side in 'sn' else 3
        for i in range(n):
            a, b = -half + 2 * half * i / n, -half + 2 * half * (i + 1) / n
            e0, e1 = (0.12 if i == 0 else 0), (0.12 if i == n - 1 else 0)
            top = TOP + rnd.uniform(0.72, 0.78)
            c = concrete(CONC, 14, rnd.uniform(0.82, 1.02))
            if side == 's' and rnd.random() < 0.0:
                c = flag_paint(third((a + b) / 2))
            L2 = [Layer(rect(a - 1, b + 1, TOP - 1, TOP + 2), c)]
            for _ in range(2):
                L2.append(Layer(streak(rnd, rnd.uniform(a, b), top + 0.02, rnd.uniform(0.4, 0.9), rnd.uniform(0.15, 0.4)), (0.6, 0.58, 0.55), True))
            sheet(M, side, rect(a - e0, b + e1, TOP - 0.02, top), L2, [], 0.09)
            M.quad(place(side, a - e0, TOP - 0.02, 0.09), place(side, b + e1, TOP - 0.02, 0.09), place(side, b + e1, TOP - 0.02, -0.02),
                   place(side, a - e0, TOP - 0.02, -0.02), CONC_D, (0, 0, -1))
            M.quad(place(side, a, Y - 0.05, -0.18), place(side, b, Y - 0.05, -0.18), place(side, b, top, -0.18), place(side, a, top, -0.18),
                   mul(CONC_D, 0.9), place(side, 0, 0, -1) - place(side, 0, 0, 0))
            M.quad(place(side, a - e0, top, 0.09), place(side, b + e1, top, 0.09), place(side, b, top, -0.18), place(side, a, top, -0.18), CONC, (0, 0, 1))
    M.make('catrame', r, col)

    P = fk.Part(5556)
    R = Vector
    for side, half in (('s', HX), ('n', HX), ('e', HZ), ('w', HZ)):
        t = -half - 0.1
        while t < half:
            e = min(half + 0.1, t + rnd.uniform(2.0, 3.4))
            if rnd.random() > 0.2:
                c = mix(TIN, RUST_L, rnd.uniform(0.1, 0.95))
                wbox(P, side, t + 0.01, e - 0.01, TOP + 0.75, TOP + 0.79, -0.22, 0.15, c, rnd.uniform(-0.008, 0.008))
                wbox(P, side, t + 0.01, e - 0.01, TOP + 0.62, TOP + 0.78, 0.13, 0.15, mul(c, 0.85), rnd.uniform(-0.008, 0.008))
            t = e

    def rbox(t0, t1, y0, y1, z0, z1, c, **kw):  # t = x del mondo, z = z del mondo
        return P.box(z0, z1, t0, t1, y0, y1, c, **{**k, **kw})
    # i camini della ventilazione: mattoni intonacati a metà, il cappello di cemento
    for i, t in enumerate((-24.4, -14.6, -4.6, 8.7, 18.4)):
        z, h = (-1.6, 1.4, -1.2, 1.5, -1.4)[i], (1.35, 1.6, 1.3, 1.55, 1.4)[i]
        w = 0.95 if i % 2 else 0.7
        c = ((0.52, 0.3, 0.22), CONC, (0.5, 0.31, 0.24), CONC_D, (0.55, 0.33, 0.24))[i]
        rbox(t - w, t + w, Y - 0.05, Y + h, z - 0.38, z + 0.38, c, jitter=0.02)
        rbox(t - w * 0.55, t + w + 0.01, Y + h * 0.35, Y + h * 0.85, z - 0.39, z + 0.39, mix(c, CONC_L, 0.6), jitter=0.02)
        rbox(t - w - 0.02, t + w + 0.02, Y - 0.05, Y + 0.16, z - 0.42, z + 0.42, TAR)
        for s in (-1, 1):
            rbox(t + s * w * 0.8 - 0.1, t + s * w * 0.8 + 0.1, Y + h, Y + h + 0.22, z - 0.3, z + 0.3, BLACK)
        if i != 2:
            rbox(t - w - 0.12, t + w + 0.12, Y + h + 0.2, Y + h + 0.32, z - 0.5, z + 0.5, CONC_D, rot=(0.03 * (i - 1.5), 0, 0))
        else:  # il cappello è scivolato di lato
            rbox(t - w - 0.12, t + w + 0.12, Y + 0.02, Y + 0.14, z + 0.5, z + 1.45, CONC_D, rot=(0, 0.5, 0))
    # il casotto delle scale: intonaco a pezzi, la porta di lamiera socchiusa, il tettuccio
    ct, cz = 2.4, 0.4
    rbox(ct - 1.7, ct + 1.7, Y - 0.05, Y + 2.35, cz - 1.5, cz + 1.5, CONC, jitter=0.03)
    rbox(ct - 1.72, ct - 0.6, Y + 0.05, Y + 1.2, cz - 1.2, cz + 0.6, (0.5, 0.31, 0.24))
    rbox(ct - 1.0, ct + 0.9, Y + 0.7, Y + 1.8, cz + 1.4, cz + 1.52, (0.5, 0.31, 0.24))
    rbox(ct - 1.95, ct + 1.95, Y + 2.33, Y + 2.45, cz - 1.75, cz + 1.8, TAR, rot=(0, 0.05, 0))
    rbox(ct + 0.55, ct + 1.4, Y + 0.02, Y + 1.9, cz + 1.5, cz + 1.56, BLACK)
    rbox(ct + 0.5, ct + 1.38, Y + 0.05, Y + 1.88, cz + 1.56, cz + 1.61, mix(TIN_D, RUST, 0.6), rot=(0, 0, 0.5), at=Matrix.Translation((0.2, -0.05, 0)))
    # l'argano e la sua cassa, il bidone, il divano e le bottiglie: di qui la banda tiene d'occhio il cortile
    rbox(-9.4, -8.2, Y, Y + 0.42, 3.6, 4.4, (0.42, 0.27, 0.2), jitter=0.03)
    rbox(-9.4, -8.2, Y + 0.38, Y + 0.95, 3.2, 3.62, (0.46, 0.3, 0.22), jitter=0.03)
    rbox(-7.5, -7.05, Y, Y + 0.36, 4.2, 4.65, WOOD, rot=(0, 0, 0.3))
    for t, z, c in ((-7.3, 4.35, (0.2, 0.36, 0.2)), (-7.7, 4.0, (0.35, 0.24, 0.12))):
        P.cyl(z, t, Y + (0.36 if t > -7.5 else 0), Y + (0.62 if t > -7.5 else 0.26), 0.05, c, r1=0.025, seg=5, **k)
    P.cyl(-3.9, 13.4, Y, Y + 0.9, 0.3, RUST, seg=9, jitter=0.02, **k)
    # le parabole fatte in casa: il coperchio di un pentolone, la rete, i tubi storti
    for t, z, a, rr, c in ((-20.3, 4.7, 0.4, 0.62, TIN), (11.6, 4.4, -0.3, 0.75, (0.62, 0.6, 0.52)), (26.2, 3.6, 0.2, 0.55, RUST_L)):
        base = Vector((z, t, Y))
        P.tube(base, base + Vector((0.05, 0.05, 1.05)), 0.035, IRON, seg=5, **k)
        n = Vector((math.cos(a) * 0.8, math.sin(a) * 0.8, 0.6)).normalized()
        c0 = base + Vector((0.05, 0.05, 1.1))
        rim, ctr = [], c0
        q = Vector((0, 0, 1)).rotation_difference(n)
        for i in range(9):
            g = 2 * math.pi * i / 9
            rim.append(c0 + q @ Vector((math.cos(g) * rr, math.sin(g) * rr, rr * 0.38 + 0.03 * (i % 2))))
        vs = [ctr] + rim
        fs = [(0, 1 + i, 1 + (i + 1) % 9) for i in range(9)]
        P._add(vs, fs, c, None, 0, dirt=False)
        P._add(vs, [f[::-1] for f in fs], mul(c, 0.7), None, 0, dirt=False)
        P.tube(rim[4], c0 + n * rr * 1.1, 0.014, IRON, seg=3, **k)
        P.tube(rim[7], c0 + n * rr * 1.1, 0.014, IRON, seg=3, **k)
        P.box(-0.05, 0.05, -0.05, 0.05, -0.05, 0.05, BLACK, at=Matrix.Translation(c0 + n * rr * 1.1), **k)
    # due pali col filo dei panni, i cavi per terra
    for t in (14.6, 24.0):
        P.tube((-3.0, t, Y), (-3.05, t + 0.05, Y + 1.7), 0.035, IRON, seg=5, **k)
    P.tube((-3.05, 14.65, Y + 1.65), (-3.0, 19.3, Y + 1.45), 0.012, PAINT_W, seg=3, caps=False, **k)
    P.tube((-3.0, 19.3, Y + 1.45), (-3.05, 24.05, Y + 1.65), 0.012, PAINT_W, seg=3, caps=False, **k)
    for t, w, h, c in ((16.0, 1.3, 1.05, (0.8, 0.77, 0.7)), (17.7, 0.5, 0.7, (0.45, 0.2, 0.2)), (18.6, 0.55, 0.8, (0.3, 0.38, 0.5)),
                       (20.6, 1.4, 1.1, (0.72, 0.68, 0.55)), (22.5, 0.7, 0.55, (0.6, 0.55, 0.25))):
        y = Y + 1.5 + abs(t - 19.3) * 0.03
        P.box(-3.03, -3.0, t - w / 2, t + w / 2, y - h, y, c, rot=(0, 0.06, 0), **k)
    P.make('roba-tetto', r, col)
    return r


# ---------------------------------------------------------------- i telai delle finestre
WINS = ('legno', 'tende', 'grata', 'raggi', 'cartone', 'plastica', 'cassetta', 'barattoli', 'condizionatore')
FRAME = (0.72, 0.69, 0.6)


def finestra():
    out = []
    for i, v in enumerate(WINS):
        r, col = fk.root('palazzo-11-finestra-' + v, x=i * 2)
        P = fk.Part(600 + i)
        rnd = random.Random(60 + i)
        F = [FRAME, (0.66, 0.62, 0.52), FRAME, (0.5, 0.42, 0.32), FRAME, (0.42, 0.5, 0.5), FRAME, (0.6, 0.5, 0.36), FRAME][i]
        B, X = -0.085, -0.022
        # il telaio: contorno e croce; lo sportellino in alto da una parte sola
        for z in (-0.65, 0.59):
            gbox(P, B, X, 0.8, 2.2, z, z + 0.06, F)
        gbox(P, B, X, 2.13, 2.2, -0.6, 0.6, F)
        m = rnd.uniform(-0.12, 0.1)
        gbox(P, B, X, 0.8, 2.15, m - 0.035, m + 0.035, F, rot=(rnd.uniform(-0.01, 0.01), 0, 0))
        gbox(P, B, X, 1.74, 1.79, (m if i % 2 else -0.6), (0.6 if i % 2 else m), F)
        # il davanzale di lamiera, piegato
        gbox(P, -0.1, 0.13, 0.755, 0.79, -0.72, 0.72, mix(TIN_D, RUST_L, rnd.uniform(0.0, 0.7)), rot=(rnd.uniform(-0.02, 0.02), 0, -0.1))
        if v == 'tende':
            C = fk.Part(620)
            gbox(C, -0.075, -0.07, 0.84, 2.14, -0.6, -0.26, (0.9, 0.85, 0.7), rot=(0.02, 0, 0))
            gbox(C, -0.075, -0.07, 0.84, 2.14, 0.4, 0.6, (0.9, 0.85, 0.7))
            make_flat(C, 'colore_tenda', r, col)
        elif v == 'grata':  # tondini saldati alla buona, la pancia in basso
            for j in range(6):
                z = -0.62 + j * 0.248
                gbox(P, 0.05, 0.075, 0.78, 2.24, z - 0.013, z + 0.013, RUST if j % 3 else IRON, rot=(rnd.uniform(-0.015, 0.015), 0, 0))
            for y in (0.95, 1.5, 2.08):
                gbox(P, 0.045, 0.08, y - 0.015, y + 0.015, -0.7, 0.7, IRON)
        elif v == 'raggi':  # la grata col sole che sorge, come se ne vedono dappertutto
            for j in range(7):
                a = math.pi * (j + 0.5) / 14
                L1 = min(1.33 / max(math.cos(a), 0.01), 1.42 / max(math.sin(a), 0.01))
                gtube(P, (0.065, 0.8, -0.67), (0.065, 0.8 + math.sin(a) * L1, -0.67 + math.cos(a) * L1), 0.014, RUST, seg=3)
            pts = [(0.065, 0.8 + 0.42 * math.sin(a), -0.67 + 0.42 * math.cos(a)) for a in (0, 0.4, 0.8, 1.2, 1.57)]
            for a, b in zip(pts, pts[1:]):
                gtube(P, a, b, 0.016, IRON, seg=3)
            for y in (0.79, 2.22):
                gbox(P, 0.045, 0.085, y - 0.015, y + 0.015, -0.7, 0.7, IRON)
            for z in (-0.68, 0.68):
                gbox(P, 0.045, 0.085, 0.78, 2.23, z - 0.015, z + 0.015, IRON)
        elif v == 'cartone':
            gbox(P, -0.03, -0.012, 0.84, 1.72, m + 0.03, 0.6, (0.58, 0.45, 0.29), rot=(0.02, 0, 0))
            gbox(P, -0.012, -0.008, 1.0, 1.06, m - 0.02, 0.63, (0.7, 0.67, 0.55), rot=(0.12, 0, 0))
            gbox(P, -0.012, -0.008, 1.45, 1.51, m - 0.02, 0.63, (0.7, 0.67, 0.55), rot=(-0.08, 0, 0))
        elif v == 'plastica':  # il telo di plastica inchiodato, contro gli spifferi
            gbox(P, -0.03, -0.012, 0.83, 2.16, -0.62, m, (0.5, 0.53, 0.52), rot=(0.01, 0, 0))
            for z in (-0.6, m - 0.05):
                gbox(P, -0.012, 0.0, 0.83, 2.16, z, z + 0.05, WOOD)
        elif v == 'cassetta':  # il frigo d'inverno: una cassetta di legno fuori dalla finestra, col telo
            gbox(P, 0.02, 0.42, 0.36, 0.76, -0.5, 0.35, WOOD, jitter=0.015)
            gbox(P, 0.42, 0.43, 0.46, 0.52, -0.52, 0.37, WOOD_D)
            gbox(P, 0.0, 0.46, 0.76, 0.8, -0.54, 0.39, (0.35, 0.42, 0.45), rot=(0, 0, -0.08))
            for z in (-0.4, 0.25):
                gtube(P, (0.4, 0.37, z), (0.02, 0.1, z), 0.014, IRON, seg=3)
        elif v == 'barattoli':  # i barattoli sotto sale e il geranio nella latta
            for j, (z, h, c) in enumerate(((-0.45, 0.22, (0.4, 0.45, 0.22)), (-0.25, 0.26, (0.62, 0.24, 0.13)), (-0.04, 0.2, (0.42, 0.46, 0.25)))):
                gtube(P, (0.04, 0.79, z), (0.04, 0.79 + h, z), 0.075, c, seg=6)
                gtube(P, (0.04, 0.79 + h, z), (0.04, 0.82 + h, z), 0.065, PAINT_W, seg=6)
            gtube(P, (0.04, 0.79, 0.35), (0.04, 0.99, 0.35), 0.1, RUST_L, seg=7)
            gblob(P, 0.04, 1.1, 0.35, 0.15, 0.12, 0.17, (0.25, 0.4, 0.2))
            gblob(P, 0.12, 1.18, 0.4, 0.05, 0.05, 0.05, (0.75, 0.16, 0.14), seg=5, rings=3)
        elif v == 'condizionatore':  # uno solo in tutto il palazzo: quello sovietico, incastrato al posto di un vetro
            gbox(P, -0.09, 0.38, 0.84, 1.28, -0.58, m - 0.03, (0.6, 0.58, 0.5), rot=(0, 0, -0.04))
            for j in range(4):
                gbox(P, 0.38, 0.395, 0.92 + j * 0.09, 0.95 + j * 0.09, -0.54, m - 0.08, TIN_D, rot=(0, 0, -0.04))
            gbox(P, -0.06, -0.02, 1.28, 2.15, -0.6, m, (0.5, 0.42, 0.3))
            for z in (-0.5, m - 0.1):
                gtube(P, (0.36, 0.83, z), (0.02, 0.45, z), 0.018, RUST, seg=3)
        make_flat(P, 'telaio', r, col)
        out.append(r)
    return out


# ---------------------------------------------------------------- i balconi
BALC = ('lamiera', 'vetri', 'assi', 'panni', 'parabola', 'mezzo', 'sfondato', 'roba')
W2, DEEP = 1.45, 1.15


def balcone():
    out = []
    for i, v in enumerate(BALC):
        r, col = fk.root('palazzo-11-balcone-' + v, x=i * 3.6)
        P, Q, G = fk.Part(700 + i), fk.Part(720 + i), fk.Part(740 + i)
        rnd = random.Random(70 + i)
        # la soletta mangiata sul bordo, coi ferri fuori, e la portafinestra accanto alla finestra
        gbox(P, 0, DEEP, -0.14, 0.0, -W2, W2, CONC_D, jitter=0.02)
        gbox(P, DEEP - 0.03, DEEP + 0.025, -0.16, -0.06, -0.9 + 0.3 * (i % 4), -0.1 + 0.3 * (i % 4), RUST, jitter=0.02)
        for z in (-0.9 + 0.3 * (i % 4), -0.4 + 0.3 * (i % 4)):
            gtube(P, (DEEP - 0.1, -0.1, z), (DEEP + 0.12, -0.17, z + 0.05), 0.012, RUST_L, seg=3)
        for z0 in (-W2 + 0.2, W2 - 0.4):  # l'umido sotto
            gbox(P, 0.02, 0.028, -1.1 if z0 < 0 else -0.8, -0.14, z0, z0 + 0.22, (0.36, 0.34, 0.29))
        gbox(P, 0.03, 0.07, 0.02, 2.12, 0.76, 1.36, (0.66, 0.62, 0.52))
        gbox(P, 0.07, 0.078, 0.95, 2.02, 0.84, 1.28, DARKWIN)
        gbox(P, 0.07, 0.08, 0.12, 0.8, 0.86, 1.26, mix(FRAME, WOOD, 0.4))
        H = 1.02
        zin = W2 - 0.03

        def panel(z0, z1, c=(0.55, 0.5, 0.45), lean=0.0, h=H, part=Q):  # un pezzo di parapetto davanti
            gbox(part, DEEP - 0.06, DEEP - 0.015, 0.02, h, z0, z1, c, rot=(lean, 0, 0), jitter=0.008)

        def flank(s, h=H, c=(0.55, 0.5, 0.45), part=Q):
            z = s * zin
            gbox(part, 0.02, DEEP - 0.05, 0.02, h, z - 0.02, z + 0.02, c, jitter=0.008)

        def post(z, y1, c=IRON):
            gbox(P, DEEP - 0.075, DEEP - 0.02, 0, y1, z - 0.028, z + 0.028, c)
        rail = lambda z0=-W2, z1=W2: gbox(P, DEEP - 0.09, DEEP + 0.0, H, H + 0.05, z0, z1, IRON, rot=(rnd.uniform(-0.012, 0.012), 0, 0))

        def roof(c, tilt=0.0):
            gbox(P, 0, DEEP + 0.14, 2.42, 2.47, -W2 - 0.08, W2 + 0.08, c, rot=(tilt, 0, -0.05))

        if v == 'lamiera':  # chiuso con la lamiera ondulata di un cantiere, una fessura di vetro in alto
            for j in range(7):
                z = -W2 + j * 2 * W2 / 7
                c = mix(TIN, RUST_L, (0.1, 0.5, 0.2, 0.75, 0.15, 0.35, 0.6)[j])
                gbox(P, DEEP - 0.05, DEEP + (0.03 if j % 2 else 0.0), -0.02, 1.62 + 0.05 * (j % 3), z, z + 2 * W2 / 7 + 0.01, c)
            for s in (-1, 1):
                flank(s, 1.62, TIN_D, P)
            gbox(G, DEEP - 0.05, DEEP - 0.03, 1.6, 2.42, -zin, zin, DARKWIN)
            for s in (-1, 1):
                gbox(G, 0.0, DEEP - 0.05, 1.6, 2.42, s * zin - 0.008, s * zin + 0.008, DARKWIN)
            for z in (-zin, -0.5, 0.45, zin):
                gbox(P, DEEP - 0.07, DEEP - 0.01, 1.58, 2.44, z - 0.03, z + 0.03, WOOD_D)
            roof(TIN_D, 0.02)
            gbox(P, 0.3, 0.75, 2.47, 2.52, -0.8, 0.2, RUST)
        elif v == 'vetri':  # telai di finestre buttate, ognuno di un'altra casa
            panel(-W2, W2)
            flank(-1), flank(1)
            gbox(G, DEEP - 0.05, DEEP - 0.035, H, 2.42, -zin, zin, DARKWIN)
            for s in (-1, 1):
                gbox(G, 0.0, DEEP - 0.05, H, 2.42, s * zin - 0.008, s * zin + 0.008, DARKWIN)
            z = -W2
            for w, c in ((0.85, FRAME), (0.55, (0.36, 0.47, 0.42)), (0.95, WOOD), (0.55, FRAME)):
                gbox(P, DEEP - 0.065, DEEP, H, 2.42, z, z + 0.06, c)
                gbox(P, DEEP - 0.065, DEEP, H, 2.42, z + w - 0.05, z + w, c)
                gbox(P, DEEP - 0.065, DEEP, H, H + 0.08, z, z + w, c)
                gbox(P, DEEP - 0.065, DEEP, 2.36, 2.42, z, z + w, c)
                gbox(P, DEEP - 0.06, DEEP - 0.005, 1.6 + w * 0.3, 1.65 + w * 0.3, z, z + w, c)
                z += w
            gbox(P, DEEP - 0.034, DEEP - 0.02, H + 0.08, 1.75, 0.02, 0.5, (0.58, 0.45, 0.29), rot=(0.03, 0, 0))
            roof((0.3, 0.29, 0.28), -0.015)
        elif v == 'assi':  # le assi inchiodate, una finestrella
            for j in range(9):
                z = -W2 + j * 2 * W2 / 9
                h = 2.4 if not 3 <= j <= 5 else 1.35
                gbox(P, DEEP - 0.05, DEEP - 0.01, rnd.uniform(-0.05, 0.02), h, z + 0.01, z + 2 * W2 / 9 - 0.005,
                     mix(WOOD, WOOD_D, rnd.uniform(0, 0.9)), rot=(rnd.uniform(-0.012, 0.012), 0, 0))
            for s in (-1, 1):
                flank(s, 2.4, mix(WOOD, WOOD_D, 0.5), P)
            z0, z1 = -W2 + 3 * 2 * W2 / 9, -W2 + 6 * 2 * W2 / 9
            gbox(G, DEEP - 0.045, DEEP - 0.03, 1.35, 2.3, z0, z1, DARKWIN)
            for z in (z0, (z0 + z1) / 2, z1):
                gbox(P, DEEP - 0.06, DEEP, 1.33, 2.32, z - 0.03, z + 0.03, FRAME)
            for y in (1.35, 2.3):
                gbox(P, DEEP - 0.06, DEEP, y - 0.03, y + 0.03, z0, z1, FRAME)
            gbox(P, DEEP - 0.01, DEEP + 0.02, 0.45, 0.55, -W2, W2, WOOD_D, rot=(0.01, 0, 0))
            roof(TAR, 0.02)
        elif v == 'panni':  # aperto, col bucato sui fili che sporgono
            panel(-W2, -0.02)
            panel(0.02, W2, lean=0.012)
            flank(-1), flank(1), rail()
            for s in (-1, 1):
                gtube(P, (DEEP, 0.95, s * 1.25), (DEEP + 0.5, 1.2, s * 1.25), 0.02, IRON, seg=3)
            for x in (0.22, 0.48):
                gtube(P, (DEEP + x, 1.06 + x * 0.3, -1.3), (DEEP + x, 1.06 + x * 0.3, 1.3), 0.008, PAINT_W, seg=3)
            for j, (x, z, w, h) in enumerate(((0.48, -0.65, 1.05, 1.0), (0.48, 0.45, 0.5, 0.75), (0.22, 0.95, 0.5, 0.6))):
                C = fk.Part(760 + j)
                y = 1.06 + x * 0.3
                gbox(C, DEEP + x - 0.012, DEEP + x + 0.012, y - h, y, z - w / 2, z + w / 2, (0.75, 0.7, 0.6), rot=(rnd.uniform(-0.05, 0.05), 0, 0.07))
                make_flat(C, f'colore_panno{j + 1}', r, col)
        elif v == 'parabola':  # la parabola è il coperchio di un bidone battuto a martello
            panel(-W2, W2, lean=0.01)
            flank(-1), flank(1), rail()
            gtube(P, (DEEP - 0.04, 0.7, 0.75), (DEEP + 0.34, 1.35, 0.75), 0.03, IRON, seg=5)
            c0, rr = Vector((DEEP + 0.36, -0.75, 1.42)), 0.56
            q = Vector((0, 0, 1)).rotation_difference(Vector((0.75, 0.25, 0.55)).normalized())
            rim = [c0 + q @ Vector((math.cos(a * math.pi / 4.5) * rr, math.sin(a * math.pi / 4.5) * rr, 0.2 + 0.03 * (a % 2))) for a in range(9)]
            fs = [(0, 1 + a, 1 + (a + 1) % 9) for a in range(9)]
            P._add([c0] + rim, fs, (0.62, 0.61, 0.56), None, 0, dirt=False)
            P._add([c0] + rim, [f[::-1] for f in fs], TIN_D, None, 0, dirt=False)
            tip = c0 + q @ Vector((0, 0, 0.62))
            for a in (1, 5):
                P.tube(rim[a], tip, 0.013, IRON, seg=3, **k)
            P.box(-0.05, 0.05, -0.05, 0.05, -0.05, 0.05, BLACK, at=Matrix.Translation(tip), **k)
            gbox(P, 0.3, 0.7, 0.0, 0.85, -1.2, -0.75, (0.6, 0.58, 0.52))  # la lavatrice vecchia
        elif v == 'mezzo':  # l'ha chiuso a metà, poi sono finiti i soldi
            panel(-W2, W2)
            flank(-1), flank(1), rail(0, W2)
            gbox(P, DEEP - 0.07, DEEP - 0.02, H, 2.44, -W2, -W2 + 0.07, WOOD)
            gbox(P, DEEP - 0.07, DEEP - 0.02, H, 2.44, -0.05, 0.02, WOOD)
            gbox(P, DEEP - 0.07, DEEP - 0.02, H, H + 0.07, -W2, 0, WOOD)
            gbox(P, DEEP - 0.07, DEEP - 0.02, 2.37, 2.44, -W2, W2, WOOD, rot=(0.02, 0, 0))
            gbox(P, DEEP - 0.045, DEEP - 0.03, H + 0.05, 2.4, -W2 + 0.05, -0.04, (0.5, 0.53, 0.52), rot=(0.008, 0, 0))
            gbox(P, 0.0, DEEP - 0.05, H, 2.4, -zin - 0.012, -zin + 0.012, (0.46, 0.49, 0.49))
            gtube(P, (DEEP - 0.05, 0, 1.38), (DEEP - 0.05, 2.4, 1.38), 0.025, IRON, seg=4)
            gbox(P, 0.25, 0.8, 0.0, 0.5, 0.3, 0.7, (0.5, 0.34, 0.2), rot=(0, 0.2, 0))
        elif v == 'sfondato':  # al parapetto mancano due lastre: rete di un letto e filo di ferro
            panel(-W2, -0.45)
            flank(-1), rail()
            for z in (-0.4, 0.15, 0.7, 1.25, W2 - 0.03):
                post(z, H, RUST)
            for j in range(4):
                gtube(P, (DEEP - 0.03, 0.12 + j * 0.24, -0.42), (DEEP - 0.03, 0.16 + j * 0.22, W2), 0.01, RUST_L, seg=3)
            gbox(P, DEEP - 0.03, DEEP - 0.012, 0.0, 0.85, 0.2, 0.95, (0.44, 0.38, 0.3), rot=(0.09, 0, 0))
            gbox(P, 0.02, DEEP - 0.05, 0.02, 0.1, zin - 0.02, zin + 0.02, CONC_D)
            gtube(P, (0.0, H + 0.02, zin), (DEEP - 0.05, H, zin), 0.02, RUST, seg=4)
        else:  # roba: quello che in casa non ci sta
            panel(-W2, W2, lean=-0.01)
            flank(-1), flank(1), rail()
            for z, h in ((-1.22, 1.9), (-1.08, 1.86)):  # gli sci
                gbox(P, 0.5, 0.56, 0, h, z - 0.04, z + 0.04, (0.55, 0.18, 0.14), rot=(0.03, 0, 0.05))
            gbox(P, 0.55, 1.0, 0.0, 1.3, -0.75, -0.2, WOOD, jitter=0.02)  # la credenza
            gbox(P, 0.5, 1.02, 1.3, 1.62, -0.7, -0.25, (0.58, 0.45, 0.29), rot=(0, 0.1, 0))
            for a in range(2):  # la bicicletta appesa fuori
                cz = 0.35 + a * 0.85
                pts = [(DEEP + 0.07, 0.62 + 0.3 * math.sin(b * math.pi / 4), cz + 0.3 * math.cos(b * math.pi / 4)) for b in range(9)]
                for p, q in zip(pts, pts[1:]):
                    gtube(P, p, q, 0.02, BLACK, seg=3)
            for a, b in (((0.62, 0.35), (0.98, 0.6)), ((0.98, 0.6), (1.02, 1.0)), ((0.62, 0.35), (0.62, 0.72)), ((0.62, 0.72), (0.98, 0.6)), ((0.62, 1.2), (1.05, 1.02))):
                gtube(P, (DEEP + 0.07, a[0], a[1]), (DEEP + 0.07, b[0], b[1]), 0.02, (0.2, 0.36, 0.3), seg=3)
        make_flat(P, 'balcone', r, col)
        if Q.bm.faces:
            make_flat(Q, 'colore_pannello', r, col)
        else:
            Q.bm.free()
        if G.bm.faces:
            lit = fk.empty('luce_dentro', (0, 0, 0), r, col)
            make_flat(G, 'colore_vetri', lit, col)
        else:
            G.bm.free()
        out.append(r)
    return out


# ---------------------------------------------------------------- il portone
def portone():
    out = []
    for i, v in enumerate(('luce-accesa', 'luce-spenta')):
        lit = v == 'luce-accesa'
        r, col = fk.root('palazzo-11-portone-' + v, x=i * 4)
        P = fk.Part(800)
        rnd = random.Random(80)
        D = (0.3, 0.2, 0.13)
        # il vano è incassato nel muro: un'anta di legno, l'altra rifatta con un foglio di lamiera
        gbox(P, -0.14, -0.05, 0, 2.15, -0.66, -0.58, WOOD_D)
        gbox(P, -0.14, -0.05, 0, 2.15, 0.58, 0.66, WOOD_D)
        gbox(P, -0.14, -0.05, 2.05, 2.15, -0.66, 0.66, WOOD_D)
        gbox(P, -0.12, -0.075, 0.05, 2.05, 0.01, 0.58, D)
        gbox(P, -0.075, -0.06, 0.16, 0.85, 0.09, 0.5, mix(D, WOOD, 0.5))
        gbox(P, -0.075, -0.066, 1.02, 1.93, 0.09, 0.5, DARKWIN)
        gbox(P, -0.066, -0.05, 1.42, 1.93, 0.07, 0.52, (0.52, 0.42, 0.28), rot=(0.05, 0, 0))  # il compensato al posto del vetro
        gbox(P, -0.12, -0.07, 0.04, 2.05, -0.58, -0.01, mix(TIN_D, (0.3, 0.36, 0.33), 0.6), rot=(0, 0, 0))
        gbox(P, -0.07, -0.064, 0.05, 0.42, -0.56, -0.03, RUST)
        gbox(P, -0.07, -0.063, 1.25, 1.45, -0.5, -0.3, RUST_L)
        gtube(P, (-0.03, 0.95, -0.08), (-0.03, 1.22, -0.08), 0.017, IRON, seg=5)
        gtube(P, (-0.07, 1.08, 0.07), (-0.02, 1.0, -0.08), 0.01, RUST_L, seg=3)  # il fil di ferro che la tiene chiusa
        # la cornice di cemento, sbeccata, e lo scalino
        gbox(P, 0.0, 0.07, 0, 2.24, -0.8, -0.66, CONC_D, jitter=0.012)
        gbox(P, 0.0, 0.07, 0, 2.24, 0.66, 0.8, CONC_D, jitter=0.012)
        gbox(P, 0.0, 0.07, 2.15, 2.3, -0.8, 0.8, CONC_D, jitter=0.012)
        gbox(P, -0.1, 0.85, -0.05, 0.1, -1.02, 0.98, CONC_D, rot=(0.008, 0, -0.01), jitter=0.02)
        gbox(P, 0.55, 0.88, 0.02, 0.112, 0.55, 1.0, MORTAR, rot=(0, 0.2, 0))
        # la tettoia: la soletta ha ceduto da una parte, un tubo è piegato, dall'altra parte c'è una trave
        gbox(P, 0.0, 1.34, 2.5, 2.63, -1.22, 1.2, CONC, rot=(0.075, 0, -0.045), jitter=0.02)
        gbox(P, 0.15, 1.36, 2.625, 2.655, -0.4, 1.1, mix(TIN, RUST_L, 0.6), rot=(0.075, 0.02, -0.045))
        gbox(P, 1.3, 1.37, 2.4, 2.6, -1.2, -0.45, RUST, rot=(0.075, 0, 0))
        for z in (-1.0, -0.72):
            gtube(P, (1.2, 2.45, z), (1.48, 2.3, z + 0.03), 0.012, RUST_L, seg=3)
        gtube(P, (1.14, 0.0, 1.06), (1.18, 1.3, 1.1), 0.042, RUST, seg=6)
        gtube(P, (1.18, 1.3, 1.1), (1.12, 2.6, 1.02), 0.042, RUST, seg=6)
        gbox(P, 1.05, 1.17, 0.0, 2.43, -1.12, -1.0, WOOD, rot=(0.02, 0, 0.012))
        gbox(P, 1.0, 1.22, 2.34, 2.42, -1.2, -0.9, WOOD_D)
        gtube(P, (1.1, 2.66, 0.95), (0.02, 3.3, 0.9), 0.01, IRON, seg=3)
        gtube(P, (0.7, 2.67, 0.55), (0.9, 2.68, 0.68), 0.035, (0.2, 0.34, 0.2), seg=5)
        # il citofono: il coperchio non c'è più, pende dai fili
        gbox(P, 0.0, 0.05, 1.28, 1.6, 0.94, 1.14, BLACK)
        gbox(P, 0.1, 0.15, 1.02, 1.32, 0.98, 1.16, (0.48, 0.49, 0.46), rot=(0.35, 0, 0.12))
        for j in range(6):
            gbox(P, 0.15, 0.156, 1.07 + (j // 2) * 0.075, 1.11 + (j // 2) * 0.075, 1.02 + (j % 2) * 0.06, 1.06 + (j % 2) * 0.06, BLACK,
                 rot=(0.35, 0, 0.12))
        for z, c in ((1.0, (0.7, 0.14, 0.1)), (1.06, (0.2, 0.3, 0.6)), (1.1, PAINT_W)):
            gtube(P, (0.05, 1.42, z), (0.12, 1.26, z + 0.03), 0.009, c, seg=3)
        # gli avvisi: uno sopra l'altro, strappati
        gbox(P, 0.035, 0.04, 1.35, 1.7, -1.16, -0.9, PAINT_W, rot=(0.07, 0, 0))
        gbox(P, 0.04, 0.045, 1.2, 1.48, -1.06, -0.86, (0.75, 0.7, 0.45), rot=(-0.12, 0, 0))
        gbox(P, 0.035, 0.041, 1.62, 1.82, -1.05, -0.88, (0.62, 0.66, 0.66), rot=(-0.04, 0, 0))
        # la lampada: il portalampada appeso al filo
        L = fk.Part(810 + i)
        gblob(L, 0.5, 2.3, 0, 0.065, 0.075, 0.065, (1, 0.93, 0.7) if lit else (0.45, 0.43, 0.37), seg=7)
        gtube(P, (0.5, 2.55, 0.02), (0.5, 2.36, 0), 0.028, BLACK, seg=5)
        gbox(P, 0.44, 0.56, 2.38, 2.41, -0.1, 0.1, mix(TIN_D, RUST, 0.5), rot=(0.1, 0, 0))
        L.make('luce_lampada' if lit else 'lampada', r, col)
        make_flat(P, 'portone', r, col)
        out.append(r)
    return out


# ---------------------------------------------------------------- i numeri
def one(t0, v0, h):
    """un 1 da mascherina: il contorno, largo 0.6 h"""
    p = [(0.1, 0), (0.5, 0), (0.5, 0.13), (0.38, 0.13), (0.38, 1), (0.22, 1), (0.08, 0.8), (0.14, 0.7), (0.22, 0.78), (0.22, 0.13), (0.1, 0.13)]
    return [(t0 + x * h, v0 + y * h) for x, y in p]


def flat(M, base, layers, x, holes=()):
    """un foglio che guarda +x, disegnato in (u verso destra di chi guarda, v)"""
    sheet(M, None, base, layers, list(holes), 0, to=lambda u, v: Vector((x, u, v)), toward=(1, 0, 0))


def targa():
    r, col = fk.root('palazzo-11-targa')
    rnd = random.Random(90)
    P = fk.Part(900)
    # il retro e le viti; davanti, smalto blu scrostato e i numeri fatti a mascherina
    gbox(P, 0.03, 0.055, -0.33, 0.33, -0.45, 0.45, RUST, jitter=0.006)
    for z in (-0.38, 0.38):
        gblob(P, 0.07, 0.26, z, 0.02, 0.025, 0.025, RUST, seg=5, rings=3)
    P.make('lamiera', r, col)
    M = Mesh()
    base = ragged(rnd, -0.44, 0.44, -0.32, 0.32, 0.008, 0.4)
    E, W = (0.09, 0.17, 0.36), (0.86, 0.83, 0.72)
    L = [Layer(rect(-1, 1, -1, 1), lambda u, v: mul(E, 1 + 0.25 * noise2(u * 3, v * 3, 3))),
         Layer(one(-0.31, -0.23, 0.46), W), Layer(one(0.04, -0.24, 0.47), W)]
    for u, v, a, b in ((-0.42, 0.28, 0.1, 0.09), (0.4, 0.27, 0.12, 0.08), (0.1, -0.31, 0.16, 0.06), (-0.36, -0.29, 0.09, 0.07), (0.42, -0.1, 0.05, 0.1)):
        L.append(Layer(blob(rnd, u, v, a, b, 7, 0.3), RUST))
    L.append(Layer(streak(rnd, -0.38, 0.25, 0.4, 0.05), (0.8, 0.6, 0.45), True))
    L.append(Layer(streak(rnd, 0.38, 0.25, 0.45, 0.05), (0.8, 0.6, 0.45), True))
    # il foglio va chiuso in un contorno convesso: i bordi mossi li dà la ruggine
    flat(M, rect(-0.44, 0.44, -0.32, 0.32), L, 0.062)
    M.make('smalto', r, col)
    return r


def insegna():
    r, col = fk.root('palazzo-11-insegna')
    P = fk.Part(950)
    H, Y = 3.1, 1.0
    half = 2.35
    # il telaio di ferro angolare, i puntoni, i sacchi di sabbia che lo tengono
    for z in (-half, 0.0, half):
        gbox(P, -0.12, -0.04, 0, Y + H + 0.1, z - 0.045, z + 0.045, RUST, rot=(0.012 * (z > 0), 0, 0))
        gtube(P, (-0.1, Y + H * 0.72, z), (-1.5, 0.02, z + 0.1), 0.045, IRON, seg=5)
        gblob(P, -1.45, 0.12, z + 0.1, 0.3, 0.14, 0.42, (0.45, 0.4, 0.3), seg=7, rings=4)
    for y in (Y - 0.05, Y + H * 0.5, Y + H + 0.05):
        gbox(P, -0.1, -0.03, y - 0.045, y + 0.045, -half - 0.1, half + 0.1, IRON, rot=(0.01, 0, 0))
    gtube(P, (-0.08, Y, half), (-0.08, Y + H * 0.5, 0), 0.025, RUST, seg=4)
    gtube(P, (-0.08, Y + H * 0.5, 0), (-0.08, Y + H, half), 0.025, RUST, seg=4)
    # il fondo: lamiere di recupero, ognuna del suo colore, tutte scure
    rn = random.Random(97)
    z = -half - 0.2
    for i, (w, c) in enumerate(((1.0, (0.12, 0.16, 0.24)), (1.25, (0.17, 0.13, 0.11)), (0.8, (0.11, 0.17, 0.25)), (1.3, (0.14, 0.17, 0.2)), (0.75, (0.2, 0.12, 0.09)))):
        gbox(P, -0.02, 0.02 + 0.015 * (i % 2), Y - 0.35 + rn.uniform(-0.12, 0.1), Y + H + rn.uniform(0.12, 0.42), z, z + w + 0.02, c,
             rot=(rn.uniform(-0.015, 0.015), 0, 0))
        z += w
    # i due 1: lamiera piegata, verniciata di bianco a mano, coi tubi al neon recuperati da un'altra insegna
    M, N = Mesh(), Mesh()
    WHT = (0.8, 0.77, 0.68)
    for j, (u0, v0) in enumerate(((-2.02, Y), (0.2, Y - 0.06))):
        p = one(u0, v0, H)
        rnd = random.Random(95 + j)
        L = [Layer(rect(-9, 9, -9, 9), lambda u, v: mul(WHT, 1 + 0.12 * noise2(u, v, 4)))]
        for _ in range(7):
            q = rnd.choice(p)
            L.append(Layer(blob(rnd, q[0] + rnd.uniform(-0.1, 0.1), q[1] + rnd.uniform(-0.2, 0.2), 0.22, 0.24, 7, 0.35), RUST_L))
        for piece in (rect(u0 + 0.1 * H, u0 + 0.5 * H, v0, v0 + 0.13 * H), rect(u0 + 0.22 * H, u0 + 0.38 * H, v0 + 0.13 * H, v0 + H),
                      [(u0 + 0.08 * H, v0 + 0.8 * H), (u0 + 0.14 * H, v0 + 0.7 * H), (u0 + 0.22 * H, v0 + 0.78 * H), (u0 + 0.22 * H, v0 + H)]):
            flat(M, piece, L, 0.16)
        for a, b in zip(p, p[1:] + p[:1]):
            m = Vector((0, -(b[1] - a[1]), b[0] - a[0]))
            M.quad((0.16, *a), (0.16, *b), (-0.02, *b), (-0.02, *a), mul(WHT, 0.6), -m)
        for piece in ([(0.27, 0.16), (0.33, 0.16), (0.33, 0.95), (0.27, 0.95)], [(0.14, 0.05), (0.46, 0.05), (0.46, 0.09), (0.14, 0.09)],
                      [(0.12, 0.78), (0.15, 0.74), (0.26, 0.88), (0.25, 0.94)]):
            if j == 1 and piece[0][0] == 0.12:
                continue  # questo pezzo è bruciato
            q = [(u0 + x * H, v0 + y * H) for x, y in piece]
            c = (1, 0.92, 0.7) if j == 0 else (1, 0.86, 0.62)
            flat(N, q, [Layer(rect(-9, 9, -9, 9), c)], 0.2)
    M.make('numeri', r, col)
    N.make('luce_neon', r, col)
    # il cavo, che pende
    gtube(P, (0.0, Y + 0.1, -1.0), (0.05, 0.4, -0.6), 0.02, BLACK, seg=3)
    gtube(P, (0.05, 0.4, -0.6), (-0.9, 0.02, 0.2), 0.02, BLACK, seg=3)
    P.make('telaio', r, col)
    return r


# ---------------------------------------------------------------- lo stemma
def stemma():
    from stemma import build
    return build()


def palazzo():
    return [cortile(), viale(), fianchi(), tetto()]


ASSETS = {'palazzo-11': palazzo, 'palazzo-11-finestra': finestra, 'palazzo-11-balcone': balcone, 'palazzo-11-portone': portone,
          'palazzo-11-targa': targa, 'palazzo-11-insegna': insegna, 'stemma-moldavo': stemma}


def run(only=()):
    import logging
    logging.disable(logging.INFO)
    for aid, fn in ASSETS.items():
        if only and aid not in only:
            continue
        fk.new_file()
        fn()
        fk.lay_out()
        for root in [o for o in bpy.data.objects if 'riga_x' in o]:
            n = sum(len(p.vertices) - 2 for o in root.children_recursive if o.type == 'MESH' for p in o.data.polygons)
            print('TRIANGOLI', root.name, n)
        fk.export_all(os.path.join(BLENDER, aid), aid)


if __name__ == '__main__':
    run(sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else ())
