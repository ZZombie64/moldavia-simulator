# La piazza del mercato e la roba buttata nei cortili (Phil, 22 dicembre): banchi, angurie, kvas, cassette, sacchi, il
# televisore rotto, il divano sfondato, le gomme, la tanica, la saracinesca dei box; e, nuovi, la bilancia a colonna, il
# carretto a mano, le cassette vuote, i vestiti cinesi stesi a terra.
# Coordinate del gioco (x avanti, y su, z), davanti +x, origine a terra. Si lancia: mercato_strada.run(cartella blender/, [id...]).
import math, random, builtins
from mathutils import Matrix, Vector
import sputnik as S
from bottino import ball
fk = builtins.fk
gbox, gcyl, gcol = S.gbox, S.gcyl, S.gcol
TAU = 2 * math.pi
G2B = Matrix(((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, 0, 0), (0, 0, 0, 1)))
B2G = G2B.inverted()

IRON = (0.2, 0.2, 0.2)
STEEL = (0.52, 0.53, 0.52)
ZINC = (0.62, 0.64, 0.64)
RUST = (0.45, 0.27, 0.16)
WOOD = (0.5, 0.36, 0.22)
WOOD_L = (0.66, 0.5, 0.31)
WOOD_D = (0.34, 0.22, 0.14)
WHITE = (0.9, 0.88, 0.8)
CARD = (0.66, 0.52, 0.34)
RED = (0.74, 0.17, 0.12)
BLUE = (0.2, 0.33, 0.6)
YELLOW = (0.86, 0.66, 0.17)
GREEN = (0.22, 0.42, 0.18)
GREEN_L = (0.42, 0.6, 0.28)
GREEN_D = (0.1, 0.24, 0.1)
PULP = (0.86, 0.22, 0.2)
TYRE = (0.1, 0.1, 0.105)
SACK = (0.62, 0.52, 0.36)
SPUD = (0.6, 0.46, 0.28)
FOAM = (0.82, 0.68, 0.34)
GREY = (0.6, 0.6, 0.6)
n_ = dict(dirt=False)


# ============================================================ attrezzi
def start(aid, seed, x=0.0):
    r, col = fk.root(aid, x)
    return r, col, fk.Part(seed), random.Random(seed)


def T(x=0.0, y=0.0, z=0.0, yaw=0.0, rx=0.0, rz=0.0):
    """una posa in coordinate del gioco"""
    return Matrix.Translation((x, y, z)) @ Matrix.Rotation(yaw, 4, 'Y') @ Matrix.Rotation(rz, 4, 'Z') @ Matrix.Rotation(rx, 4, 'X')


def bx(P, M, x0, x1, y0, y1, z0, z1, c, **kw):
    """scatola dentro la posa M"""
    P.box(x0, x1, -z1, -z0, y0, y1, c, at=G2B @ M @ B2G, **kw)


def tint(c, k):
    """lo stesso colore, più chiaro o più scuro"""
    return tuple(v * k for v in c)


def tube(P, a, b, r, c, seg=6, r1=None, **kw):
    S.gtube(P, a, b, r, c, seg=seg, r1=r if r1 is None else r1, **kw)


def line(P, pts, r, c, seg=5, **kw):
    for a, b in zip(pts, pts[1:]):
        tube(P, a, b, r, c, seg, **kw)


def mesh(P, vs, faces, M=None):
    """facce sciolte: vs in coordinate del gioco, faces = [(indici in senso antiorario da fuori, colore)]"""
    bv = []
    for v in vs:
        p = Vector(v) if M is None else M @ Vector(v)
        bv.append(P.bm.verts.new((p.x, -p.z, p.y)))
    for f, c in faces:
        k = 1 + P.rnd.uniform(-0.06, 0.06)
        P.cols[P.bm.faces.new([bv[i] for i in f])] = tuple(min(1, max(0, v * k)) for v in c)


def lathe(P, M, prof, c, seg=12, caps=True, closed=False):
    """un solido tornito attorno a y: prof = [(raggio, y)] dal basso in alto; c = colore o funzione (fascia, spicchio)"""
    f = c if callable(c) else (lambda i, j: c)
    vs = [(r * math.cos(TAU * j / seg), y, -r * math.sin(TAU * j / seg)) for r, y in prof for j in range(seg)]
    n = len(prof)
    fs = []
    for i in range(n if closed else n - 1):
        a, b = i * seg, (i + 1) % n * seg
        for j in range(seg):
            q = (j + 1) % seg
            fs.append(((a + j, a + q, b + q, b + j), f(i, j)))
    if caps and not closed:
        fs.append((tuple(reversed(range(seg))), f(0, 0)))
        fs.append((tuple(range((n - 1) * seg, n * seg)), f(n - 2, 0)))
    mesh(P, vs, fs, M)


def soft(P, M, rx, ry, rz, c, e=0.5, seg=12, rings=6, warp=None):
    """un cuscino: palla squadrata (e piccolo = più scatola); warp(x, y, z) in -1..1 dà lo spostamento"""
    p = lambda v: math.copysign(abs(v) ** e, v)
    vs, fs = [], []
    for i in range(rings + 1):
        t = math.pi * i / rings
        for j in range(1 if i in (0, rings) else seg):
            a = TAU * j / seg
            u = [p(math.sin(t)) * p(math.cos(a)), -p(math.cos(t)), -p(math.sin(t)) * p(math.sin(a))]
            d = warp(*u) if warp else (0, 0, 0)
            vs.append((u[0] * rx + d[0], u[1] * ry + d[1], u[2] * rz + d[2]))
    at = lambda i, j: 0 if i == 0 else len(vs) - 1 if i == rings else 1 + (i - 1) * seg + j % seg
    f = c if callable(c) else (lambda i, j: c)
    for i in range(rings):
        for j in range(seg):
            q = [at(i, j), at(i, j + 1), at(i + 1, j + 1), at(i + 1, j)]
            fs.append((tuple(dict.fromkeys(q)), f(i, j)))
    mesh(P, vs, fs, M)


def melon(P, x, y, z, r, yaw=0.0, long=1.25, tilt=0.0, pale=False, low=False):
    """un'anguria coricata, a strisce"""
    a, b = (GREEN_L, GREEN) if pale else (GREEN, GREEN_D)
    M = T(x, y, z, yaw, 0, math.pi / 2 + tilt)
    prof = [(r * 0.3, -r * long), (r * 0.93, -r * long * 0.45), (r * 0.93, r * long * 0.45), (r * 0.3, r * long)] if low else \
        [(r * 0.12, -r * long), (r * 0.72, -r * long * 0.72), (r, 0), (r * 0.72, r * long * 0.72), (r * 0.12, r * long)]
    lathe(P, M, prof, lambda i, j: a if j % 2 else b, seg=8)


def slice_(P, M, r, bite=False):
    """mezza anguria col taglio in su, rosso coi semi"""
    lathe(P, M, [(r * 0.45, -r * 0.85), (r * 0.88, -r * 0.45), (r, 0)], lambda i, j: GREEN_L if j % 2 else GREEN_D, seg=10, caps=False)
    lathe(P, M @ T(0, -0.01), [(r * 0.995, 0), (r * 0.9, 0.012)], (0.86, 0.88, 0.7), seg=10, caps=False)
    lathe(P, M @ T(0, -0.01), [(r * 0.9, 0.01), (r * 0.88, 0.014)], PULP, seg=10)
    for i in range(6):
        a = TAU * i / 6 + 0.3
        ball(P, *(M @ Vector((r * 0.55 * math.cos(a), 0.004, r * 0.55 * math.sin(a)))), 0.014, 0.006, 0.014, (0.1, 0.06, 0.05), seg=4, rings=2)


def crate(P, M, L=0.7, W=0.5, H=0.2, c=WOOD_L, rnd=None, miss=-1):
    """una cassetta di assicelle, lunga lungo z"""
    q = lambda i: tuple(v * (0.88 + 0.24 * ((i * 0.618) % 1)) for v in c)
    hx, hz = W / 2, L / 2
    for i in range(3):
        if i != miss:
            x = -hx + W * (i + 0.5) / 3
            bx(P, M, x - W * 0.145, x + W * 0.145, 0.0, 0.02, -hz, hz, q(i), **n_)
    for sx in (-1, 1):
        for k, (y0, y1) in enumerate(((0.03, H * 0.48), (H * 0.62, H))):
            if miss != 3 + k + sx:
                bx(P, M, sx * hx - 0.012, sx * hx + 0.012, y0, y1, -hz, hz, q(3 + k + sx), **n_)
        for sz in (-1, 1):
            bx(P, M, sx * (hx - 0.03) - 0.018, sx * (hx - 0.03) + 0.018, 0.0, H + 0.03, sz * (hz - 0.03) - 0.018, sz * (hz - 0.03) + 0.018, q(7), **n_)
    for sz in (-1, 1):
        bx(P, M, -hx, hx, 0.02, H * 0.9, sz * hz - 0.012, sz * hz + 0.012, q(9 + sz), **n_)


def plaid(P, M, sx, sy, sz, full=1.0):
    """la borsa a quadri dei cinesi: tela plastificata bianca, rossa e blu"""
    def cc(i, j):
        a, b = i % 3 == 0, j % 3 == 0
        return (0.4, 0.2, 0.42) if a and b else RED if a else BLUE if b else (0.86, 0.85, 0.82)
    nz, nx, ny = 7, 4, 5
    def side(o, u, v, nu, nv):
        o, u, v = Vector(o), Vector(u), Vector(v)
        g = lambda i, j: tuple(o + u * (i / nu) + v * (j / nv) + u.cross(v).normalized() * 0.05 * math.sin(math.pi * i / nu) * math.sin(math.pi * (0.15 + 0.85 * j / nv)))
        vs = [g(i, j) for j in range(nv + 1) for i in range(nu + 1)]
        mesh(P, vs, [((j * (nu + 1) + i, j * (nu + 1) + i + 1, (j + 1) * (nu + 1) + i + 1, (j + 1) * (nu + 1) + i), cc(i, j)) for j in range(nv) for i in range(nu)], M)
    X, Z = sx / 2, sz / 2
    side((X, 0, Z), (0, 0, -sz), (0, sy, 0), nz, ny)
    side((-X, 0, -Z), (0, 0, sz), (0, sy, 0), nz, ny)
    side((-X, 0, Z), (sx, 0, 0), (0, sy, 0), nx, ny)
    side((X, 0, -Z), (-sx, 0, 0), (0, sy, 0), nx, ny)
    side((-X, sy, Z), (sx, 0, 0), (0, 0, -sz), nx, nz)
    bx(P, M, -0.012, 0.012, sy + 0.03, sy + 0.06, -Z * 0.9, Z * 0.9, IRON, **n_)       # la cerniera
    for s in (-1, 1):                                                                  # i manici
        pts = [M @ Vector((s * 0.1, sy + dy, dz)) for dy, dz in ((0.0, -0.13), (0.12, -0.08), (0.12, 0.08), (0.0, 0.13))]
        line(P, pts, 0.012, BLUE, 4, **n_)


def sign(r, col, P, M, lines, w, h, c=CARD, ink=(0.12, 0.1, 0.12), size=0.1, name='cartello'):
    """un cartone scritto a mano: guarda +x nella posa M"""
    bx(P, M, -0.008, 0.008, 0, h, -w / 2, w / 2, c, **n_)
    for i, t in enumerate(lines):
        y = h - (i + 0.5) * h / len(lines) - size * 0.36
        A = M @ S.face_x(0.017, y, 0, 0.03 if i % 2 else -0.02)
        ob = S.text(f'{name}{i}', t, size, r, col, ink, A, extrude=0)
        A = G2B @ A
        q = [A.inverted() @ v.co for v in ob.data.vertices]                                 # se non ci sta, si stringe
        k = min(1.0, 0.9 * w / (max(v.x for v in q) - min(v.x for v in q)))
        for v, u in zip(ob.data.vertices, q):
            v.co = A @ Vector((u.x * k, u.y, u.z))


def sackful(P, M, h, r, top, seed=1):
    """un sacco di iuta aperto, pieno"""
    rd = random.Random(seed)
    lathe(P, M, [(r * 0.85, 0), (r * 1.05, h * 0.25), (r * 0.98, h * 0.7), (r * 0.9, h * 0.94), (r * 1.06, h), (r * 0.9, h * 1.03), (r * 0.7, h * 0.93)], SACK, seg=9)
    for i in range(9):
        a, q = i * 2.4, r * 0.24 * math.sqrt(i)
        p = M @ Vector((q * math.cos(a), h * 0.98 + (0.05 if i < 4 else 0.0), q * math.sin(a)))
        ball(P, p.x, p.y, p.z, r * 0.3, r * 0.22, r * 0.25, tint(top, rd.uniform(0.8, 1.12)), seg=6, rings=3)


# ============================================================ il mercato
def goods(P, rnd, kind, x, y, z, slot):
    """la merce dentro una cassetta: centro del fondo, slot = quale delle tre"""
    X, Z = 0.23, 0.26
    if kind == 'angurie':
        if slot == 1:
            slice_(P, T(x + 0.06, y + 0.24, z + 0.1, 0.4, 0, -0.5), 0.17)
            melon(P, x - 0.06, y + 0.17, z - 0.14, 0.17, 0.4)
        else:
            melon(P, x - 0.05, y + 0.16, z - 0.13, 0.165, 0.5 + slot, pale=slot == 2)
            melon(P, x + 0.07, y + 0.16, z + 0.15, 0.155, 1.3 - slot)
            melon(P, x + 0.02, y + 0.37, z + 0.01, 0.15, 0.9 + slot, pale=slot == 0)
        return
    base = {'pomodori': (0.5, 0.12, 0.08), 'uva': (0.26, 0.12, 0.28), 'peperoni': (0.6, 0.34, 0.1)}[kind]
    gbox(P, x - X, x + X, y + 0.02, y + 0.12, z - Z, z + Z, base, **n_)
    if kind == 'pomodori':
        for i in range(4):
            for j in range(4):
                c = (0.8, 0.15, 0.1) if slot < 2 else (0.85, 0.32, 0.12)
                h = 0.15 + (0.05 if i in (1, 2) and j in (1, 2) else 0)
                ball(P, x - 0.165 + i * 0.11, y + h, z - 0.19 + j * 0.127 + rnd.uniform(-0.01, 0.01), 0.068, 0.06, 0.068, c, seg=6, rings=3)
        ball(P, x + 0.02, y + 0.265, z, 0.07, 0.06, 0.07, (0.82, 0.17, 0.1), seg=7, rings=4)
        gcyl(P, x + 0.02, z, y + 0.31, y + 0.345, 0.03, GREEN, seg=4, r1=0.008, **n_)
    elif kind == 'uva':
        for g, (dx, dz) in enumerate(((-0.12, -0.15), (0.11, -0.1), (-0.09, 0.12), (0.12, 0.17))):
            c = (0.56, 0.62, 0.27) if (g + slot) % 3 == 0 else (0.34, 0.14, 0.36)
            for i in range(7):
                a = i * 2.4
                q = 0.034 * math.sqrt(i)
                ball(P, x + dx + q * math.cos(a), y + 0.21 - 0.012 * i, z + dz + q * 1.3 * math.sin(a), 0.045, 0.042, 0.045, tuple(v * (1.15 if i % 3 == 0 else 1) for v in c), seg=5, rings=3)
        ball(P, x + 0.02, y + 0.2, z + 0.02, 0.09, 0.015, 0.08, GREEN, seg=5, rings=2)
    else:
        for i in range(14):
            c = (YELLOW, (0.82, 0.2, 0.1), (0.9, 0.5, 0.12), (0.45, 0.58, 0.2))[(i + slot) % 4]
            dx, dz = -0.165 + (i % 4) * 0.11, -0.19 + (i // 4) * 0.127
            a = rnd.uniform(-0.6, 0.6)
            p0 = Vector((x + dx - 0.07 * math.cos(a), y + 0.17, z + dz - 0.07 * math.sin(a)))
            p1 = Vector((x + dx + 0.06 * math.cos(a), y + 0.2, z + dz + 0.06 * math.sin(a)))
            tube(P, p0, p1, 0.028, c, 5, 0.052, **n_)
            tube(P, p1, p1 + (p1 - p0) * 0.35, 0.03, GREEN, 4, 0.008, **n_)


PRICES = {'angurie': ('80 БАНЬ', 'КГ'), 'pomodori': ('РОШИЙ', '1,50'), 'uva': ('МОЛДОВА', '2 ЛЕЯ'), 'peperoni': ('ГОГОШАР', '1,20')}


def banco():
    for v, kind in enumerate(('angurie', 'pomodori', 'uva', 'peperoni')):
        r, col, P, rnd = start('banco-mercato-' + kind, 7000 + v * 3, v * 3.2)
        A = fk.Part(7001 + v * 3)
        # il banco: cavalletti, assi sul davanti con le fessure, il piano, la tela cerata che pende
        for i in range(9):
            z = -1.2 + (i + 0.5) * 2.4 / 9
            c = tint((WOOD, WOOD_D, WOOD)[i % 3], rnd.uniform(0.85, 1.15))
            gbox(P, 0.44, 0.475, rnd.uniform(0.03, 0.12), 0.84, z - 0.122, z + 0.122, c, rot=(rnd.uniform(-0.02, 0.02), 0, 0))
        for s in (-1, 1):
            for y in (0.16, 0.46, 0.74):
                gbox(P, -0.48, 0.45, y - 0.1, y + 0.1, s * 1.17 - 0.015, s * 1.17 + 0.015, WOOD_D)
        gbox(P, -0.46, -0.42, 0.62, 0.8, -1.16, 1.16, WOOD_D)
        gbox(P, -0.42, 0.42, 0.12, 0.15, -1.14, 1.14, WOOD_D)
        for i in range(4):
            x = -0.375 + i * 0.25
            gbox(P, x - 0.122, x + 0.122, 0.84, 0.9, -1.2 - rnd.uniform(0, 0.03), 1.2, tint(WOOD, rnd.uniform(0.9, 1.12)))
        n = 8
        oil = [(0.82, 0.8, 0.72), (0.5, 0.62, 0.7), (0.8, 0.68, 0.5), (0.62, 0.72, 0.6)][v]
        for i in range(n):
            z0, z1 = -1.1 + i * 2.2 / n, -1.1 + (i + 1) * 2.2 / n
            gbox(P, 0.485, 0.5, 0.66 - 0.05 * (i % 2) - 0.03 * (i % 3), 0.905, z0, z1, oil if i % 2 else tuple(k * 0.86 for k in oil), **n_)
        gbox(P, -0.16, 0.5, 0.9, 0.915, -1.1, 1.1, oil, **n_)
        # i tubi e il telone che fa la pancia, a strisce, con la balza davanti
        for x, h in ((-0.45, 2.40), (0.45, 2.49)):
            for s in (-1, 1):
                gcyl(P, x, s * 1.1, 0, h, 0.028, ZINC if s > 0 else RUST, seg=6)
            tube(P, (x, h, -1.2), (x, h, 1.2), 0.024, ZINC, 5, **n_)
        for s in (-1, 1):
            tube(P, (-0.6, 2.385, s * 1.1), (0.62, 2.52, s * 1.1), 0.02, ZINC, 5, **n_)
        W = 10
        xs = [-0.65, -0.3, 0.1, 0.45, 0.66]
        def y(k, t):
            sag = 0.05 * math.sin(math.pi * k / 4) * abs(math.sin(math.pi * t * 2))
            return 2.53 + xs[k] * 0.12 - sag + (0.012 if k in (0, 3) else 0)
        for i in range(W):
            z0, z1 = -1.2 + i * 0.24, -0.96 + i * 0.24
            Q, c = (A, GREY) if i % 2 == 0 else (P, WHITE)
            vs = []
            for dy in (0.0, -0.014):
                for k in range(5):
                    vs += [(xs[k], y(k, i / W) + dy, z0), (xs[k], y(k, (i + 1) / W) + dy, z1)]
            fs = []
            for k in range(4):
                a = 2 * k
                fs.append(((a, a + 1, a + 3, a + 2), c))
                fs.append(((a + 10, a + 12, a + 13, a + 11), tuple(q * 0.72 for q in c)))
            mesh(Q, vs, fs)
            yb = y(4, i / W)
            d = 0.2 + 0.03 * (i % 3)
            zz = (z0 + z1) / 2
            bal = [(0.66, yb + 0.004, z1), (0.66, yb + 0.004, z0), (0.7, yb - d * 0.7, z0), (0.71, yb - d, zz), (0.7, yb - d * 0.7, z1)]
            mesh(Q, bal, [((0, 4, 3, 2, 1), c), ])
            mesh(Q, [(p[0] - 0.012, p[1], p[2]) for p in bal], [((0, 1, 2, 3, 4), tuple(q * 0.75 for q in c))])
        gbox(P, -0.1, 0.16, 2.52, 2.575, 0.42, 0.7, CARD, rot=(0.05, 0.3, 0.1), **n_)          # il cartone sul buco del telone
        # la merce: tre cassette inclinate verso chi compra
        for s in range(3):
            z = -0.75 + s * 0.75
            crate(P, T(0.14, 0.93, z, rnd.uniform(-0.04, 0.04), 0, -0.06), 0.64, 0.54, 0.15, WOOD_L, miss=-1)
            goods(P, rnd, kind, 0.14, 0.94, z, s)
        # il lato di chi vende: la bilancia col piatto, i pesi, la scatola dei soldi, il rotolo dei sacchetti
        gbox(P, -0.44, -0.2, 0.9, 1.0, 0.18, 0.5, (0.45, 0.6, 0.62), taper=0.12, **n_)
        gcyl(P, -0.32, 0.34, 1.0, 1.05, 0.03, STEEL, seg=6, **n_)
        gcyl(P, -0.32, 0.34, 1.05, 1.08, 0.1, ZINC, seg=10, r1=0.15, **n_)
        gbox(P, -0.42, -0.36, 1.0, 1.24, 0.24, 0.44, (0.45, 0.6, 0.62), **n_)
        for i, w in enumerate((0.03, 0.024, 0.018)):
            gcyl(P, -0.3, 0.6 + i * 0.07, 0.9, 0.9 + w * 2.2, w, IRON, seg=6, **n_)
        gbox(P, -0.44, -0.24, 0.9, 0.98, -0.62, -0.32, (0.5, 0.2, 0.18), **n_)
        gbox(P, -0.42, -0.3, 0.98, 0.99, -0.55, -0.42, (0.5, 0.6, 0.45), **n_)
        # il prezzo sullo stecco
        gbox(P, 0.36, 0.38, 0.95, 1.38, 0.365, 0.385, WOOD_L, **n_)
        sign(r, col, P, T(0.4, 1.24, 0.375, 0, 0, 0.1), PRICES[kind], 0.36, 0.26, (0.8, 0.72, 0.55), size=0.085, name='prezzo')
        # sacchetti appesi al palo
        for i in range(3):
            ball(P, -0.45, 1.55 - i * 0.02, 1.15 + i * 0.012, 0.03 + i * 0.008, 0.14, 0.03, ((0.85, 0.85, 0.82), (0.55, 0.7, 0.8), (0.85, 0.6, 0.6))[i], seg=5, rings=3)
        gcol('col_banco', -0.5, 0.5, 0, 0.9, -1.2, 1.2, r, col)
        P.make('banco', r, col)
        A.make('colore_tendone', r, col)


def gabbia():
    r, col, P, rnd = start('gabbia-angurie', 7020)
    X, Z, H = 1.5, 1.3, 1.2
    gbox(P, -X, X, 0.03, 0.09, -Z, Z, WOOD_D)
    gbox(P, -X + 0.42, X - 0.42, 0.05, 0.95, -Z + 0.42, Z - 0.42, GREEN_D, **n_)           # sotto è buio
    # ferro: montanti, tre correnti, i tondini
    for sx in (-1, 1):
        for sz in (-1, 1):
            gbox(P, sx * X - 0.03, sx * X + 0.03, 0, H + 0.04, sz * Z - 0.03, sz * Z + 0.03, RUST)
    for y in (0.12, 0.62, H):
        for s in (-1, 1):
            c = RUST if y == 0.62 else IRON
            gbox(P, -X, X, y - 0.018, y + 0.018, s * Z - 0.018, s * Z + 0.018, c)
            gbox(P, s * X - 0.018, s * X + 0.018, y - 0.018, y + 0.018, -Z, Z, c)
    for s in (-1, 1):
        for i in range(1, 10):
            x = -X + i * 0.3
            d = 0.07 if (i, s) == (6, 1) else 0
            tube(P, (x, 0.1, s * Z), (x + d, H, s * Z), 0.011, IRON, 4, caps=False)
        for i in range(1, 9):
            z = -Z + i * 2.6 / 9
            tube(P, (s * X, 0.1, z), (s * X, H, z), 0.011, IRON, 4, caps=False)
    # le angurie: contro le sbarre tutto attorno, poi la cupola
    def one(x, y, z):
        melon(P, x + rnd.uniform(-0.03, 0.03), y + rnd.uniform(-0.02, 0.03), z + rnd.uniform(-0.03, 0.03), rnd.uniform(0.19, 0.225), rnd.uniform(0, 3), 1.2, rnd.uniform(-0.3, 0.3), rnd.random() < 0.35, low=y < 1.4)
    for lay, y in enumerate((0.3, 0.66, 1.0)):
        q = 0.04 * lay
        nx, nz = ((6, 5), (5, 6), (5, 5))[lay]
        for i in range(nx):
            for s in (-1, 1):
                one(-1.2 + i * 2.4 / (nx - 1), y, s * (1.03 - q))
        for i in range(1, nz - 1):
            for s in (-1, 1):
                one(s * (1.22 - q), y, -1.03 + i * 2.06 / (nz - 1))
    for i in range(4):
        for j in range(3):
            one(-0.75 + i * 0.5, 1.13 + 0.1 * (i in (1, 2)), -0.5 + j * 0.5)
    one(0.1, 1.47, 0.05)
    slice_(P, T(1.06, 1.3, 0.5, 0, 0, -0.75), 0.21)
    # il cartone legato alle sbarre
    sign(r, col, P, T(X + 0.035, 0.42, -0.45, 0, 0.05), ('АРБУЗЫ', 'НА ВЫРЕЗ'), 0.95, 0.52, size=0.19)
    gcol('col_gabbia', -X, X, 0, H, -Z, Z, r, col)
    P.make('gabbia', r, col)


def wrap(ob, R, cy, out=1):
    """piega una scritta attorno a un cilindro coricato lungo z (asse a y = cy)"""
    for v in ob.data.vertices:
        d = v.co.z - cy
        v.co.x = out * (math.sqrt(max(0.0, R * R - d * d)))


def kvas():
    r, col, P, _ = start('cisterna-kvas', 7030)
    Y, YD, O = (0.88, 0.67, 0.16), (0.72, 0.5, 0.12), 1.1
    R = 0.75
    M = T(0, O, 0, 0, math.pi / 2)                                                         # il tornio coricato: y -> z
    prof = [(0.38, -1.3), (0.62, -1.24), (R, -1.1), (R, -0.7), (R, -0.02), (R, 0.7), (R, 1.1), (0.62, 1.24), (0.38, 1.3)]
    lathe(P, M, prof, lambda i, j: YD if i in (0, 1, 6, 7) else Y, seg=18)
    for z in (-1.08, 1.08):
        lathe(P, M @ T(0, z), [(R + 0.015, -0.04), (R + 0.02, 0.0), (R + 0.015, 0.04)], (0.6, 0.4, 0.1), seg=18, caps=False)
    for s in (1, -1):
        at = S.face_x(0.8, O - 0.12, 0) if s > 0 else Matrix.Rotation(math.pi, 4, 'Y') @ S.face_x(0.8, O - 0.12, 0)
        wrap(S.text(f'kvas{s}', 'КВАС', 0.62, r, col, (0.45, 0.14, 0.08), at, extrude=0), R + 0.014, O, s)
    # il boccaporto col lucchetto, la targa, la ruggine che cola
    gcyl(P, 0, -0.1, O + R - 0.05, O + R + 0.1, 0.26, YD, seg=12, **n_)
    gcyl(P, 0, -0.1, O + R + 0.1, O + R + 0.14, 0.3, Y, seg=12, **n_)
    tube(P, (-0.12, O + R + 0.17, -0.1), (0.12, O + R + 0.17, -0.1), 0.018, IRON, 5, **n_)
    # il carrello: telaio, un asse solo con due ruote e i parafanghi, il timone col piedino
    for x in (-0.42, 0.42):
        gbox(P, x - 0.05, x + 0.05, 0.36, 0.46, -1.2, 1.25, IRON)
        for z in (-0.75, 0.75):
            gbox(P, x - 0.06, x + 0.06, 0.44, 0.72, z - 0.07, z + 0.07, IRON)
        line(P, [(x, 0.41, 1.2), (0, 0.42, 1.85)], 0.04, IRON, 5)
    tube(P, (0, 0.42, 1.8), (0, 0.42, 2.1), 0.035, IRON, 6)
    gcyl(P, 0, 1.75, 0, 0.44, 0.03, STEEL, seg=6)
    gcyl(P, 0, 1.75, 0, 0.03, 0.09, STEEL, seg=8)
    for x in (-0.36, 0.36):
        gcyl(P, x, -1.1, 0, 0.4, 0.03, STEEL, seg=6)
    tube(P, (-0.7, 0.31, -0.1), (0.7, 0.31, -0.1), 0.04, IRON, 6)
    for s in (-1, 1):
        W = T(s * 0.68, 0.31, -0.1, 0, 0, -s * math.pi / 2)
        lathe(P, W, [(0.24, -0.09), (0.31, -0.06), (0.31, 0.06), (0.24, 0.09)], lambda i, j: TYRE, seg=12)
        lathe(P, W @ T(0, 0.09), [(0.15, -0.01), (0.12, 0.012)], (0.7, 0.66, 0.5), seg=9)
        for k in range(5):
            a0, a1 = math.pi * (0.1 + 0.16 * k), math.pi * (0.1 + 0.16 * (k + 1))
            m = (a0 + a1) / 2
            gbox(P, s * 0.68 - 0.13, s * 0.68 + 0.13, 0.31 + 0.38 * math.sin(m) - 0.01, 0.31 + 0.38 * math.sin(m) + 0.01, -0.1 + 0.38 * math.cos(m) - 0.105, -0.1 + 0.38 * math.cos(m) + 0.105, YD, rot=(math.pi / 2 - m, 0, 0), **n_)
    # il ripiano col rubinetto, i boccali e lo sciacquabicchieri
    gbox(P, 0.62, 1.0, 0.72, 0.76, 0.3, 1.02, ZINC, **n_)
    for z in (0.36, 0.96):
        tube(P, (0.95, 0.72, z), (0.6, 0.5, z), 0.016, STEEL, 5)
    line(P, [(0.68, 1.02, 0.62), (0.86, 1.02, 0.62), (0.88, 0.95, 0.62)], 0.022, (0.7, 0.55, 0.25), 6, **n_)
    gbox(P, 0.8, 0.83, 1.03, 1.11, 0.57, 0.67, (0.7, 0.55, 0.25), **n_)
    for i, (x, z) in enumerate(((0.9, 0.62), (0.9, 0.4), (0.78, 0.36), (0.8, 0.48))):      # i boccali: uno è pieno
        gcyl(P, x, z, 0.76, 0.87, 0.04, (0.42, 0.22, 0.08) if i == 0 else (0.72, 0.8, 0.8), seg=7, **n_)
        if i == 0:
            gcyl(P, x, z, 0.87, 0.89, 0.042, (0.9, 0.82, 0.62), seg=7, **n_)
        gbox(P, x + 0.035, x + 0.065, 0.79, 0.85, z - 0.008, z + 0.008, (0.72, 0.8, 0.8), **n_)
    gcyl(P, 0.84, 0.86, 0.76, 0.8, 0.09, STEEL, seg=9, **n_)
    gcyl(P, 0.84, 0.86, 0.8, 0.84, 0.02, STEEL, seg=5, **n_)
    sign(r, col, P, T(0.62, 0.0, 1.5, 0.15, 0, 0.2), ('0,5 = 60', 'ДОЛИВА НЕТ'), 0.6, 0.44, (0.16, 0.2, 0.17), (0.88, 0.88, 0.84), 0.095, 'lavagna')
    # il posto della venditrice: sgabello col cuscino, il barattolo delle monete, l'ombrellone sbiadito
    x, z = 1.4, -0.2
    gbox(P, x - 0.22, x + 0.22, 0.44, 0.49, z - 0.22, z + 0.22, WOOD_L)
    for sx in (-1, 1):
        for sz in (-1, 1):
            tube(P, (x + sx * 0.15, 0.45, z + sz * 0.15), (x + sx * 0.21, 0, z + sz * 0.21), 0.022, WOOD, 5)
        tube(P, (x + sx * 0.18, 0.2, z - 0.18), (x + sx * 0.18, 0.2, z + 0.18), 0.014, WOOD, 4)
    soft(P, T(x, 0.53, z, 0.2), 0.2, 0.05, 0.2, lambda i, j: (0.72, 0.3, 0.36) if (i + j) % 3 else (0.85, 0.78, 0.6), 0.5, 10, 4)
    px, pz = x - 0.02, z - 0.34
    gcyl(P, px, pz, 0, 0.1, 0.2, (0.5, 0.49, 0.45), seg=9)
    gcyl(P, px, pz, 0.05, 2.5, 0.022, ZINC, seg=6)
    n = 8
    for i in range(n):
        a, b = TAU * i / n, TAU * (i + 1) / n
        c = (0.78, 0.36, 0.28) if i % 2 else (0.86, 0.82, 0.7)
        pt = lambda q, R_, y: (px + R_ * math.cos(q), y, pz - R_ * math.sin(q))
        vs = [(px, 2.52, pz), pt(a, 0.55, 2.4), pt(b, 0.55, 2.4), pt(a, 1.0, 2.16), pt(b, 1.0, 2.16), pt(a, 1.01, 2.04), pt(b, 1.01, 2.04)]
        fs = [((0, 1, 2), c), ((1, 3, 4, 2), c), ((3, 5, 6, 4), c)]
        mesh(P, vs, fs)
        mesh(P, [(v[0], v[1] - 0.012, v[2]) for v in vs], [(tuple(reversed(f)), tuple(k * 0.7 for k in q)) for f, q in fs])
    gcol('col_cisterna', -0.8, 0.8, 0.3, 1.9, -1.3, 1.3, r, col)
    gcol('col_sgabello', 1.15, 1.65, 0, 0.7, -0.45, 0.05, r, col)
    P.make('cisterna', r, col)


def cassetta():
    for v, kind in enumerate(('pomodori', 'angurie', 'uva', 'peperoni')):
        r, col, P, rnd = start('cassetta-frutta-' + kind, 7040 + v, v * 1.1)
        crate(P, T(), 0.7, 0.5, 0.2, WOOD_L)
        if kind == 'angurie':
            melon(P, -0.02, 0.19, -0.16, 0.165, 0.25)
            melon(P, 0.02, 0.19, 0.17, 0.155, -0.5, pale=True)
        else:
            gbox(P, -0.23, 0.23, 0.02, 0.13, -0.33, 0.33, {'pomodori': (0.5, 0.12, 0.08), 'uva': (0.26, 0.12, 0.28), 'peperoni': (0.6, 0.34, 0.1)}[kind], **n_)
        if kind == 'pomodori':
            for i in range(3):
                for j in range(5):
                    ball(P, -0.15 + i * 0.15, 0.17 + 0.03 * (i == 1), -0.265 + j * 0.132, 0.075, 0.062, 0.068, (0.82, 0.16, 0.1) if (i + j) % 5 else (0.85, 0.36, 0.14), seg=7, rings=4)
            for i, j in ((0, 1), (1, 3), (2, 2)):
                gcyl(P, -0.15 + i * 0.15, -0.265 + j * 0.132, 0.225 + 0.03 * (i == 1), 0.255 + 0.03 * (i == 1), 0.03, GREEN, seg=4, r1=0.006, **n_)
        elif kind == 'uva':
            for g, (dx, dz) in enumerate(((-0.12, -0.2), (0.11, -0.16), (-0.11, 0.05), (0.12, 0.08), (0.0, 0.22))):
                c = (0.56, 0.62, 0.27) if g == 3 else (0.34, 0.14, 0.36)
                for i in range(8):
                    a, q = i * 2.4, 0.036 * math.sqrt(i)
                    ball(P, dx + q * math.cos(a), 0.205 - 0.01 * i, dz + q * math.sin(a), 0.046, 0.042, 0.046, tuple(k * (1.2 if i % 3 == 0 else 1) for k in c), seg=5, rings=3)
            ball(P, 0.02, 0.215, -0.05, 0.1, 0.014, 0.09, GREEN, seg=5, rings=2)
        elif kind == 'peperoni':
            for i in range(15):
                c = (YELLOW, (0.82, 0.2, 0.1), (0.9, 0.5, 0.12))[(i * 2 + i // 3) % 3]
                dx, dz, a = -0.15 + (i % 3) * 0.15, -0.265 + (i // 3) * 0.132, rnd.uniform(-0.5, 0.5)
                p0, p1 = Vector((dx - 0.08 * math.cos(a), 0.16, dz - 0.08 * math.sin(a))), Vector((dx + 0.06 * math.cos(a), 0.19, dz + 0.06 * math.sin(a)))
                tube(P, p0, p1, 0.03, c, 6, 0.058, **n_)
                tube(P, p1, p1 + (p1 - p0) * 0.32, 0.032, GREEN, 4, 0.008, **n_)
        P.make('cassetta', r, col)


# ============================================================ la roba buttata
def sacco():
    """due sacchi: legato, e quello che i cani hanno già aperto"""
    for v, name in enumerate(('legato', 'strappato')):
        r, col, P, rnd = start('sacco-spazzatura-' + name, 7050 + v, v * 0.9)
        V = fk.Part(7055 + v)
        lumps = [(rnd.uniform(0, TAU), rnd.uniform(-0.6, 0.7), rnd.uniform(0.02, 0.05)) for _ in range(7)]
        def warp(x, y, z):
            a = math.atan2(z, x)
            k = sum(h * max(0.0, math.cos(a - q)) ** 3 * max(0.0, 1 - abs(y - yy)) for q, yy, h in lumps) - 0.03 * abs(math.sin(a * 4)) * max(0, y)
            d = 0.05 * (y > 0) * y                                                            # le pieghe verso il nodo
            b = 0.05 * max(0.0, 1 - abs(y + 0.55) * 1.6) - 0.05 * max(0, y)               # la pancia si siede
            return (x * (k * 1.6 - d + b), 0.03 * k * 10 * (y > -0.5), z * (k * 1.6 - d + b))
        shade = lambda i, j: tuple(q * (0.92 + 0.16 * (j % 2)) for q in GREY)
        lean = 0.0 if v == 0 else 0.25
        soft(V, T(0, 0.22, 0, 0, lean), 0.265, 0.22, 0.265, shade, 0.68, 12, 7, warp)
        M = T(0, 0.43, 0, 0, lean + 0.1) if v == 0 else T(0, 0.42, 0.09, 0, 0.5)
        lathe(V, M, [(0.085, -0.02), (0.03, 0.04), (0.03, 0.055), (0.075, 0.12)], shade, seg=7)
        lathe(P, M @ T(0, 0.035), [(0.036, 0), (0.04, 0.012), (0.036, 0.024)], (0.7, 0.62, 0.45), seg=6, caps=False)
        if v == 1:                                                                          # lo strappo: esce un po' di tutto
            ball(P, 0.25, 0.17, 0, 0.1, 0.1, 0.13, (0.22, 0.17, 0.12), seg=7, rings=4)
            tube(P, (0.2, 0.17, 0.06), (0.36, 0.05, 0.12), 0.035, (0.25, 0.42, 0.24), 6, **n_)      # bottiglia
            tube(P, (0.36, 0.05, 0.12), (0.42, 0.025, 0.14), 0.014, (0.25, 0.42, 0.24), 5, **n_)
            tube(P, (0.3, 0.03, -0.1), (0.36, 0.032, -0.03), 0.032, (0.72, 0.6, 0.4), 7, **n_)      # scatoletta di sprats
            gbox(P, 0.22, 0.36, 0.1, 0.112, -0.09, 0.03, (0.8, 0.78, 0.7), rot=(0.3, 0.5, -0.6), **n_)  # il giornale
            ball(P, 0.31, 0.02, 0.02, 0.05, 0.02, 0.03, (0.8, 0.66, 0.2), seg=5, rings=3)
        P.make('roba', r, col)
        V.make('colore_sacco', r, col)


def tv():
    r, col, P, rnd = start('tv-rotta', 7060)
    C, CD = (0.42, 0.26, 0.15), (0.3, 0.18, 0.11)
    M = T(0, 0.02, 0, 0, 0.03)
    # il mobile: quattro assi attorno al buco, il tubo dietro
    bx(P, M, -0.08, 0.25, 0.44, 0.49, -0.3, 0.3, C)
    bx(P, M, -0.08, 0.25, 0.0, 0.05, -0.3, 0.3, C)
    for z0, z1 in ((-0.3, -0.26), (0.26, 0.3)):
        bx(P, M, -0.08, 0.25, 0.05, 0.44, z0, z1, C)
    bx(P, M, -0.08, -0.05, 0.05, 0.44, -0.26, 0.26, (0.1, 0.09, 0.09), **n_)
    bx(P, M, -0.17, -0.07, 0.03, 0.46, -0.27, 0.27, (0.2, 0.19, 0.18), taper=0.0)
    lathe(P, M @ T(-0.165, 0.25, 0, 0, 0, math.pi / 2), [(0.2, 0), (0.11, 0.075), (0.05, 0.08)], (0.16, 0.15, 0.15), seg=8)
    for i in range(4):
        bx(P, M, -0.175, -0.165, 0.07 + i * 0.025, 0.08 + i * 0.025, 0.05, 0.25, (0.08, 0.08, 0.08), **n_)
    # la cornice dello schermo e quel che resta del vetro (il pannello dei comandi sta a -z)
    z0, z1, y0, y1, xf = -0.13, 0.25, 0.09, 0.42, 0.235
    bx(P, M, 0.2, 0.262, 0.05, y0, -0.26, 0.26, (0.72, 0.68, 0.58), **n_)
    bx(P, M, 0.2, 0.262, y1, 0.445, -0.26, 0.26, (0.72, 0.68, 0.58), **n_)
    bx(P, M, 0.2, 0.262, y0, y1, z1, 0.265, (0.72, 0.68, 0.58), **n_)
    bx(P, M, 0.2, 0.262, y0, y1, -0.265, z0, CD, **n_)
    GL = (0.45, 0.54, 0.54)
    edge = [(z0, y0), (0.0, y0), (0.12, y0), (z1, y0), (z1, 0.25), (z1, y1), (0.1, y1), (0.0, y1), (z0, y1), (z0, 0.27)]
    cz, cy = 0.05, 0.27
    for i, (a, b) in enumerate(zip(edge, edge[1:] + edge[:1])):                             # le schegge ancora nella cornice
        k = (0.45, 0.62, 0.3, 0.55, 0.38, 0.72, 0.3, 0.5, 0.66, 0.35)[i]
        t = (0.3, 0.7, 0.5, 0.2, 0.6, 0.5, 0.4, 0.8, 0.3, 0.5)[i]
        m = (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)
        tip = (m[0] + (cz - m[0]) * k, m[1] + (cy - m[1]) * k)
        c = tuple(q * (0.8 + 0.1 * (i % 4)) for q in GL)
        vs = [(xf, a[1], a[0]), (xf, b[1], b[0]), (xf + 0.012, tip[1], tip[0])]
        mesh(P, vs + vs, [((0, 2, 1), c), ((3, 4, 5), c)], M)
    for i in range(3):                                                                      # dentro: bobina, lampade, fili
        p = [M @ Vector(q) for q in ((-0.04, 0.1 + 0.09 * i, -0.05 + 0.1 * i), (0.06, 0.16 + 0.05 * i, 0.0 + 0.07 * i), (0.12, 0.08 + 0.04 * i, 0.05 * i))]
        line(P, p, 0.008, (RED, YELLOW, (0.3, 0.5, 0.65))[i], 4, **n_)
    tube(P, M @ Vector((-0.05, 0.28, 0.06)), M @ Vector((0.06, 0.28, 0.06)), 0.075, (0.6, 0.36, 0.18), 9, 0.05, **n_)
    # manopole, altoparlante a fessure, la targhetta
    for y, rr in ((0.37, 0.04), (0.28, 0.034)):
        tube(P, M @ Vector((0.255, y, -0.2)), M @ Vector((0.295, y, -0.2)), rr, (0.8, 0.78, 0.7), 8, **n_)
        bx(P, M, 0.293, 0.303, y - 0.03, y + 0.03, -0.206, -0.194, CD, **n_)
    for i in range(4):
        bx(P, M, 0.262, 0.274, 0.1 + i * 0.032, 0.115 + i * 0.032, -0.25, -0.15, (0.72, 0.68, 0.58), **n_)
    # l'antenna di casa: una stampella storta
    p = [M @ Vector(q) for q in ((-0.02, 0.48, 0.05), (-0.04, 0.6, 0.12), (0.02, 0.63, 0.3))]
    line(P, p, 0.007, STEEL, 4, **n_)
    p = [M @ Vector(q) for q in ((-0.02, 0.48, 0.03), (0.0, 0.66, -0.08))]
    line(P, p, 0.007, STEEL, 4, **n_)
    for x, z, a in ((0.36, 0.12, 0.3), (0.4, -0.04, 1.4), (0.31, 0.2, 2.2)):                 # i vetri per terra
        mesh(P, [(x, 0.036, z), (x + 0.05 * math.cos(a), 0.03, z - 0.05 * math.sin(a)), (x + 0.05 * math.cos(a + 1.2), 0.032, z - 0.05 * math.sin(a + 1.2))], [((0, 1, 2), GL)])
    P.make('televisore', r, col)


def divano():
    r, col, P, rnd = start('divano-sfondato', 7070)
    V = fk.Part(7071)
    G, GD = GREY, (0.5, 0.5, 0.5)
    # il fusto: traverse, tre piedi e un mattone
    gbox(P, -0.4, 0.38, 0.09, 0.16, -0.95, 0.95, WOOD_D)
    for x, z in ((0.34, 0.88), (-0.36, 0.88), (-0.36, -0.88)):
        gcyl(P, x, z, 0, 0.1, 0.025, WOOD_L, seg=6, r1=0.04)
    gbox(P, 0.24, 0.4, 0, 0.09, -0.95, -0.83, (0.6, 0.28, 0.18), rot=(0, 0.3, 0))
    gbox(V, -0.43, 0.42, 0.13, 0.3, -0.94, 0.94, G)
    # i braccioli arrotondati
    for s in (-1, 1):
        soft(V, T(0, 0.34, s * 0.91), 0.45, 0.21, 0.09, G, 0.35, 12, 6)
        tube(V, (-0.4, 0.53, s * 0.91), (0.44, 0.53 - 0.02 * (s > 0), s * 0.91), 0.082, G, 8)
        tube(P, (0.438, 0.53 - 0.02 * (s > 0), s * 0.91), (0.45, 0.53 - 0.02 * (s > 0), s * 0.91), 0.05, WOOD, 8, **n_)
    gbox(V, -0.425, -0.36, 0.14, 0.83, -0.86, 0.86, GD, rot=(0, 0, 0.06))
    # lo schienale: tre imbottiture inclinate, coi bottoni; quella in mezzo è aperta
    for i in range(3):
        z = (i - 1) * 0.55
        dent = lambda x, y, zz, i=i: (-0.03 * max(0, x) * (1 - zz * zz), -0.05 * (y > 0.5) * (1 - zz * zz) * (i == 1), 0)
        soft(V, T(-0.3, 0.6, z, 0, 0, 0.1), 0.115, 0.31, 0.278, G if i != 1 else GD, 0.45, 12, 6, dent)
        if i != 1:
            for dy, dz in ((0.07, -0.1), (0.07, 0.1)):
                ball(P, -0.185, 0.6 + dy, z + dz, 0.014, 0.022, 0.022, WOOD_D, seg=5, rings=3)
    ball(P, -0.205, 0.62, 0.04, 0.045, 0.13, 0.09, FOAM, seg=7, rings=5)                     # la gommapiuma
    ball(P, -0.18, 0.55, -0.02, 0.04, 0.05, 0.05, FOAM, seg=6, rings=4)
    gbox(P, -0.2, -0.178, 0.62, 0.8, 0.44, 0.62, (0.6, 0.48, 0.22), rot=(0.12, 0, 0.1), **n_)    # la toppa
    # la seduta: uno schiacciato, il buco con le molle, uno di traverso
    soft(V, T(0.1, 0.345, -0.55), 0.31, 0.085, 0.275, G, 0.45, 12, 6, lambda x, y, z: (0, -0.055 * (y > 0) * (1 - x * x) * (1 - z * z), 0))
    soft(V, T(0.13, 0.36, 0.54, 0.09, 0, -0.05), 0.31, 0.09, 0.27, GD, 0.45, 12, 6, lambda x, y, z: (0, -0.02 * (y > 0) * (1 - x * x), 0))
    gbox(P, -0.18, 0.38, 0.27, 0.315, -0.26, 0.25, (0.5, 0.42, 0.28), **n_)
    ball(P, 0.24, 0.315, 0.13, 0.12, 0.03, 0.1, FOAM, seg=7, rings=3)
    for x, z, h, t in ((-0.05, -0.13, 0.13, 0.0), (0.17, -0.1, 0.19, 0.25), (-0.03, 0.12, 0.1, -0.15)):
        pts = [(x + 0.045 * math.cos(k * TAU / 6) + t * h * k / 15, 0.31 + h * k / 15, z + 0.045 * math.sin(k * TAU / 6)) for k in range(16)]
        line(P, pts, 0.007, STEEL, 3, caps=False, **n_)
    gcol('col_seduta', -0.45, 0.45, 0, 0.35, -1.0, 1.0, r, col)
    gcol('col_schienale', -0.45, -0.2, 0.35, 0.88, -1.0, 1.0, r, col)
    P.make('fusto', r, col)
    V.make('colore_stoffa', r, col)


def gomme():
    for n in (3, 4, 5):
        r, col, P, rnd = start(f'gomme-{n}', 7080 + n, (n - 3) * 1.0)
        for i in range(n):
            last = i == n - 1
            M = T(rnd.uniform(-0.04, 0.04), i * 0.21, rnd.uniform(-0.035, 0.035), rnd.uniform(0, 1), 0.05 if last else 0)
            tread = lambda k, j: tuple(q * (2.0 if j % 2 else 0.9) for q in TYRE) if k == 1 else tuple(q * (1.6 if k in (0, 2) else 0.7) for q in TYRE)
            out = [(0.29, 0.0), (0.33, 0.045), (0.33, 0.155), (0.29, 0.2)]
            if last:
                lathe(P, M, out + [(0.19, 0.19), (0.2, 0.1), (0.19, 0.01)], tread, seg=14, closed=True)
            else:
                lathe(P, M, out, tread, seg=14, caps=False)
                lathe(P, M, [(0.29, 0.2), (0.2, 0.19)], (0.13, 0.13, 0.13), seg=14, caps=False)
        gcyl(P, 0, 0, (n - 1) * 0.21, (n - 1) * 0.21 + 0.07, 0.2, (0.16, 0.2, 0.17), seg=10, **n_)      # l'acqua piovana
        y = (n - 1) * 0.21 + 0.075
        ball(P, 0.05, y, 0.06, 0.05, 0.008, 0.03, (0.62, 0.5, 0.2), seg=5, rings=2)
        tube(P, (-0.08, y, -0.03), (-0.03, y, -0.06), 0.009, WHITE, 4, **n_)
        gcol('col_gomme', -0.33, 0.33, 0, n * 0.21, -0.33, 0.33, r, col)
        P.make('gomme', r, col)


def tanica():
    r, col, P, _ = start('tanica', 7090)
    V = fk.Part(7091)
    soft(V, T(0, 0.225, 0), 0.078, 0.228, 0.17, GREY, 0.22, 12, 6)
    for s in (-1, 1):                                                                       # la croce stampata nella lamiera
        for a in (-1, 1):
            gbox(V, s * 0.079 - 0.006, s * 0.079 + 0.006, 0.21, 0.235, -0.17, 0.17, (0.46, 0.46, 0.46), rot=(a * 0.93, 0, 0), **n_)
    gbox(V, -0.012, 0.012, 0.02, 0.43, -0.176, 0.176, (0.46, 0.46, 0.46), **n_)              # la saldatura
    for x in (-0.045, 0.0, 0.045):                                                          # i tre manici
        line(V, [(x, 0.43, -0.11), (x, 0.505, -0.09), (x, 0.505, 0.03), (x, 0.43, 0.05)], 0.011, (0.66, 0.66, 0.66), 5, **n_)
    tube(P, (0, 0.43, 0.115), (0, 0.49, 0.14), 0.035, STEEL, 8, **n_)
    tube(P, (0, 0.485, 0.138), (0, 0.51, 0.148), 0.042, IRON, 8, **n_)
    gbox(P, 0.074, 0.087, 0.05, 0.11, -0.13, -0.05, RUST, rot=(0.2, 0, 0), **n_)
    P.make('tappo', r, col)
    V.make('colore_colore', r, col)


def saracinesca():
    """la serranda dei box; il davanti è il muro: x da 0 a circa 0,1"""
    W, H = 1.4, 2.1
    for v, name in enumerate(('ruggine', 'scritta', 'ammaccata')):
        r, col, P, rnd = start('saracinesca-' + name, 7100 + v, 0.0)
        for o in (r,):
            o['riga_x'] = v * 1.2
        V = fk.Part(7105 + v)
        n, m = 14, 6
        top = H - 0.2
        def pt(i, k):
            z = W - 0.05 - (2 * W - 0.1) * k / m
            y = 0.07 + (top - 0.07) * i / (2 * n)
            x = 0.035 if i % 2 else 0.062
            if name == 'ammaccata':
                q = math.exp(-((z - 0.35) / 0.4) ** 2 - ((y - 0.6) / 0.35) ** 2)
                x, y = x - 0.03 * q, y + 0.035 * q * (-1 if y > 0.6 else 1)
            return (x, y, z)
        for i in range(2 * n):
            for k in range(m):
                low = i < 7 and rnd.random() < (0.75 - i * 0.11)
                spot = name != 'scritta' and rnd.random() < 0.05
                Q, c = (P, tint(RUST, rnd.uniform(0.75, 1.15))) if low or spot else (V, tuple(q * (1.12 if i % 2 else 0.86) for q in GREY))
                mesh(Q, [pt(i, k), pt(i, k + 1), pt(i + 1, k + 1), pt(i + 1, k)], [((0, 1, 2, 3), c)])
        for s in (-1, 1):                                                                   # le guide e il cassone del rullo
            gbox(P, 0, 0.09, 0, H, s * W - 0.05, s * W + 0.05, (0.34, 0.34, 0.33))
        gbox(V, 0, 0.13, top, H + 0.02, -W - 0.03, W + 0.03, (0.52, 0.52, 0.52))
        gbox(P, 0.02, 0.09, 0.0, 0.08, -W + 0.05, W - 0.05, (0.3, 0.28, 0.26))
        gbox(P, 0.08, 0.12, 0.42, 0.45, -0.12, 0.12, IRON, **n_)                              # la maniglia
        gbox(P, 0.06, 0.1, 0.1, 0.2, 0.62, 0.7, STEEL, **n_)                                  # il lucchetto
        gbox(P, 0.085, 0.115, 0.03, 0.12, 0.61, 0.71, (0.6, 0.5, 0.25), **n_)
        if name == 'ruggine':
            sign(r, col, P, T(0.075, 1.32, 0.0), ('НЕ СТАВИТЬ!',), 0.95, 0.26, (0.78, 0.76, 0.68), (0.62, 0.12, 0.1), 0.14)
        elif name == 'scritta':
            S.text('piatto_gesso1', 'ВИТЯ', 0.42, r, col, (0.88, 0.88, 0.84), S.face_x(0.076, 1.2, 0.25, 0.08), extrude=0)
            S.text('piatto_gesso2', 'ДОЛЖЕН 5$', 0.26, r, col, (0.88, 0.88, 0.84), S.face_x(0.076, 0.86, 0.0, -0.04), extrude=0)
        else:
            gbox(P, 0.05, 0.08, 1.25, 1.62, -0.95, -0.5, RUST, rot=(0.08, 0, 0), **n_)         # la toppa saldata
        P.make('ferro', r, col)
        V.make('colore_lamiera', r, col)


# ============================================================ roba nuova per la piazza
def bilancia():
    """la bilancia a colonna del mercato, quella «di controllo»: la pedana davanti, la colonna dietro (-x)"""
    r, col, P, _ = start('bilancia-colonna', 7120)
    BL, BD = (0.36, 0.5, 0.52), (0.26, 0.38, 0.4)
    gbox(P, -0.36, 0.42, 0.04, 0.15, -0.3, 0.3, BD)
    for x in (-0.28, 0.32):
        for z in (-0.26, 0.26):
            gcyl(P, x, z, 0, 0.05, 0.05, IRON, seg=6)
    gbox(P, -0.2, 0.44, 0.16, 0.2, -0.32, 0.32, STEEL)
    for i in range(5):
        gbox(P, -0.12 + i * 0.11, -0.09 + i * 0.11, 0.2, 0.212, -0.29, 0.29, ZINC, **n_)
    gbox(P, -0.38, -0.26, 0.12, 1.12, -0.1, 0.1, BL, taper=0.15)
    gbox(P, -0.4, -0.24, 1.1, 1.17, -0.13, 0.13, BD, **n_)
    for s in (-1, 1):
        gbox(P, -0.35, -0.29, 1.15, 1.31, s * 0.2 - 0.015, s * 0.2 + 0.015, BL, **n_)
    gbox(P, -0.35, -0.29, 1.14, 1.17, -0.22, 0.4, BL, **n_)
    gbox(P, -0.33, -0.31, 1.235, 1.27, -0.36, 0.5, (0.78, 0.76, 0.68), rot=(0.04, 0, 0), **n_)     # l'asta con le tacche
    for i in range(9):
        z = -0.14 + i * 0.045
        gbox(P, -0.312, -0.303, 1.24, 1.262, z - 0.004, z + 0.004, IRON, **n_)
    gbox(P, -0.36, -0.28, 1.2, 1.31, 0.08, 0.14, IRON, **n_)                                      # il romano
    tube(P, (-0.32, 1.25, -0.33), (-0.32, 0.98, -0.33), 0.008, STEEL, 4, **n_)
    gcyl(P, -0.32, -0.33, 0.94, 0.97, 0.08, IRON, seg=9, **n_)
    gcyl(P, -0.32, -0.33, 0.97, 1.02, 0.06, (0.4, 0.38, 0.34), seg=8, **n_)
    sackful(P, T(0.14, 0.205, -0.06, 0.4), 0.42, 0.18, SPUD, 3)
    sign(r, col, P, T(-0.262, 0.72, 0, 0, 0.04, 0.06), ('ВЕСЫ', 'ЧЕСТНЫЕ'), 0.36, 0.24, (0.85, 0.8, 0.66), (0.62, 0.12, 0.1), 0.082)
    gcol('col_pedana', -0.4, 0.44, 0, 0.62, -0.32, 0.32, r, col)
    gcol('col_colonna', -0.42, -0.22, 0.62, 1.3, -0.3, 0.3, r, col)
    P.make('bilancia', r, col)


def carretto():
    """il carretto a mano dei contadini: il pianale davanti, le stanghe verso -x; carico"""
    r, col, P, rnd = start('carretto-mano', 7130)
    for i in range(5):
        z = -0.36 + i * 0.18
        gbox(P, -0.7, 0.7 + rnd.uniform(-0.03, 0.03), 0.5, 0.535, z - 0.085, z + 0.085, tint(WOOD, rnd.uniform(0.85, 1.12)))
    for s in (-1, 1):
        tube(P, (0.72, 0.47, s * 0.4), (-0.68, 0.48, s * 0.4), 0.028, RUST, 6)
        line(P, [(-0.66, 0.48, s * 0.4), (-1.1, 0.74, s * 0.34), (-1.32, 0.86, s * 0.33)], 0.025, RUST, 6)
        gbox(P, -0.7, 0.68, 0.6, 0.7, s * 0.44 - 0.012, s * 0.44 + 0.012, WOOD_L)
        gbox(P, -0.7, 0.68, 0.74, 0.82, s * 0.44 - 0.012, s * 0.44 + 0.012, WOOD, rot=(0, 0, 0.015 * s))
        for x in (-0.64, 0.0, 0.62):
            gbox(P, x - 0.022, x + 0.022, 0.48, 0.84, s * 0.465 - 0.015, s * 0.465 + 0.015, WOOD_D)
        tube(P, (-0.52, 0.48, s * 0.36), (-0.6, 0, s * 0.38), 0.022, RUST, 5)
        # le ruote di una carrozzina sovietica troppo piccole: raggi, cerchio, gomma
        W = T(0.14, 0.3, s * 0.52, 0, s * math.pi / 2)
        lathe(P, W, [(0.25, -0.025), (0.295, -0.022), (0.295, 0.022), (0.25, 0.025)], TYRE, seg=14, closed=True)
        for k in range(4):
            a = math.pi * k / 4 + 0.2
            d = Vector((0.26 * math.cos(a), 0.26 * math.sin(a), 0))
            c = Vector((0.14, 0.3, s * 0.52))
            tube(P, c - d, c + d, 0.009, ZINC, 4, caps=False, **n_)
        tube(P, (0.14, 0.3, s * 0.48), (0.14, 0.3, s * 0.57), 0.04, STEEL, 7, **n_)
        tube(P, (0.14, 0.3, s * 0.38), (0.14, 0.49, s * 0.38), 0.03, IRON, 5)
    tube(P, (-1.32, 0.86, -0.36), (-1.32, 0.86, 0.36), 0.028, (0.24, 0.3, 0.36), 6, **n_)
    tube(P, (0.14, 0.3, -0.5), (0.14, 0.3, 0.5), 0.022, IRON, 5)
    # il carico: due sacchi, la borsa a quadri, una cassetta di traverso, la corda
    sackful(P, T(0.44, 0.535, -0.19, 0.3), 0.46, 0.2, SPUD, 4)
    sackful(P, T(0.42, 0.535, 0.22, 1.2, 0.06), 0.4, 0.19, (0.78, 0.72, 0.5), 5)
    plaid(P, T(-0.02, 0.535, 0.02, 0.05), 0.36, 0.42, 0.66)
    crate(P, T(-0.46, 0.54, 0.0, 0.06), 0.68, 0.4, 0.18, WOOD_L)
    crate(P, T(-0.46, 0.75, 0.02, -0.12, 0, 0.04), 0.68, 0.4, 0.18, WOOD_L)
    for i in range(6):
        ball(P, -0.56 + (i % 2) * 0.19, 0.86, -0.2 + (i // 2) * 0.21, 0.085, 0.085, 0.1, ((0.44, 0.58, 0.26), (0.56, 0.66, 0.36))[i % 2], seg=7, rings=4)   # cavoli
    gcol('col_pianale', -0.7, 0.72, 0, 1.0, -0.5, 0.5, r, col)
    gcol('col_stanghe', -1.34, -0.7, 0.4, 0.9, -0.38, 0.38, r, col)
    P.make('carretto', r, col)


def vuote():
    """le cassette vuote dietro ai banchi: tre pile storte e una rovesciata"""
    r, col, P, rnd = start('cassette-vuote', 7140)
    B = (0.24, 0.4, 0.58)
    for k, (x, z, n) in enumerate(((-0.24, -0.38, 5), (-0.22, 0.38, 3), (0.32, -0.3, 2))):
        for i in range(n):
            c = B if (k, i) in ((0, 2), (1, 0)) else tint(WOOD_L, rnd.uniform(0.72, 1.1))
            crate(P, T(x + rnd.uniform(-0.03, 0.03), 0.005 + i * 0.232, z + rnd.uniform(-0.03, 0.03), rnd.uniform(-0.09, 0.09)), 0.7, 0.5, 0.2, c, miss=(1 if (k, i) == (1, 2) else -1))
    crate(P, T(0.12, 0.27, 0.43, 0.06, 0, -1.2), 0.66, 0.5, 0.2, WOOD)                          # appoggiata alla pila bassa
    crate(P, T(-0.2, 0.92, 0.4, 0.5, 0.0, math.pi), 0.66, 0.48, 0.2, WOOD_L)                     # a pancia in su
    for i, (x, z) in enumerate(((0.5, 0.22), (0.56, 0.3), (0.3, 0.02))):                        # foglie di cavolo e un pomodoro andato
        ball(P, x, 0.032, z, 0.08, 0.014, 0.06, ((0.44, 0.58, 0.26), (0.5, 0.6, 0.3), (0.7, 0.16, 0.1))[i], seg=6, rings=2)
    gcol('col_pile', -0.5, 0.06, 0, 1.16, -0.75, 0.75, r, col)
    gcol('col_bassa', 0.06, 0.6, 0, 0.47, -0.68, 0.7, r, col)
    P.make('cassette', r, col)


def flat(P, M, pts, th, c):
    """una sagoma di stoffa stesa: pts (x, z) in senso antiorario visti da sopra"""
    n = len(pts)
    vs = [(x, th, z) for x, z in pts] + [(x, 0, z) for x, z in pts]
    fs = [(tuple(range(n)), c)] + [((i + n, (i + 1) % n + n, (i + 1) % n, i), tuple(q * 0.8 for q in c)) for i in range(n)]
    mesh(P, vs, fs, M)


def ccw(pts):
    """li mette nel verso giusto (visti da sopra, con z che scende)"""
    a = sum(p[0] * -q[1] + q[0] * p[1] for p, q in zip(pts, pts[1:] + pts[:1]))
    return pts if a > 0 else pts[::-1]


def vestiti():
    """la roba cinese stesa su un telo: chi compra sta a +x, la venditrice a -x"""
    r, col, P, rnd = start('vestiti-terra', 7150)
    nx, nz = 7, 9
    X, Z = 0.95, 1.35
    hgt = lambda i, j: 0.036 + 0.012 * abs(math.sin(i * 1.9 + j * 1.3)) + (0.02 if i in (0, nx) or j in (0, nz) else 0) * ((i + j) % 2)
    vs = [(-X + 2 * X * i / nx + 0.03 * math.sin(j * 2.1), hgt(i, j), -Z + 2 * Z * j / nz + 0.03 * math.sin(i * 1.7)) for j in range(nz + 1) for i in range(nx + 1)]
    at = lambda i, j: j * (nx + 1) + i
    mesh(P, vs, [((at(i, j), at(i, j + 1), at(i + 1, j + 1), at(i + 1, j)), (0.3, 0.42, 0.56) if (i * 2 + j) % 5 else (0.26, 0.37, 0.5)) for i in range(nx) for j in range(nz)])
    y = 0.052
    # una maglia: sagoma, il collo, le strisce
    def shirt(M, c, c2, th=0.022):
        flat(P, M, ccw([(0.27, -0.17), (0.27, 0.17), (-0.13, 0.17), (0.02, 0.4), (-0.12, 0.45), (-0.27, 0.17), (-0.3, 0.07), (-0.3, -0.07), (-0.27, -0.17), (-0.12, -0.45), (0.02, -0.4), (-0.13, -0.17)]), th, c)
        flat(P, M, ccw([(-0.31, -0.07), (-0.22, 0.0), (-0.31, 0.07)]), th + 0.01, tuple(q * 0.45 for q in c))
        for x in (-0.02, 0.08):
            bx(P, M, x - 0.022, x + 0.022, th * 0.5, th + 0.01, -0.172, 0.172, c2, **n_)
    shirt(T(0.55, y, -0.95, 0.1), (0.62, 0.16, 0.42), (0.9, 0.82, 0.3))
    shirt(T(0.52, y, 0.02, -0.12), (0.14, 0.32, 0.3), (0.86, 0.86, 0.82))
    # la tuta: pantaloni con due strisce (la terza costava di più)
    M = T(0.5, y, 0.92, 0.06)
    flat(P, M, ccw([(-0.38, -0.17), (-0.38, 0.17), (0.38, 0.24), (0.38, 0.08), (-0.1, 0.0), (0.38, -0.08), (0.38, -0.24)]), 0.024, (0.16, 0.18, 0.44))
    for s in (-1, 1):
        for d in (0.0, 0.035):
            bx(P, M @ T(0, 0, s * (0.18 - d), -s * 0.09), -0.36, 0.36, 0.012, 0.033, -0.009, 0.009, WHITE, **n_)
    # pile di maglioni piegati
    tints = [(0.72, 0.2, 0.18), (0.85, 0.68, 0.25), (0.3, 0.48, 0.34), (0.5, 0.3, 0.55), (0.85, 0.83, 0.76), (0.2, 0.42, 0.62), (0.82, 0.45, 0.2)]
    for k, (x, z, n) in enumerate(((-0.12, -1.0, 5), (-0.14, -0.58, 3), (-0.1, 0.42, 4))):
        for i in range(n):
            soft(P, T(x + rnd.uniform(-0.02, 0.02), y + 0.03 + i * 0.055, z, rnd.uniform(-0.12, 0.12)), 0.165, 0.034, 0.15, tints[(k * 3 + i) % 7], 0.3, 8, 4)
    # le ciabatte in fila
    for i in range(4):
        c = (BLUE, (0.85, 0.5, 0.6), (0.3, 0.55, 0.4), YELLOW)[i]
        for s in (-1, 1):
            z = 0.8 + i * 0.155 + s * 0.034
            gbox(P, -0.27, -0.03, y, y + 0.022, z - 0.028, z + 0.028, (0.2, 0.2, 0.2), **n_)
            gbox(P, -0.13, -0.04, y + 0.02, y + 0.055, z - 0.032, z + 0.032, c, taper=0.2, **n_)
    # la borsa da cui esce tutto, lo sgabellino, il cartello
    plaid(P, T(-0.62, 0.02, -0.72, 0.12), 0.42, 0.46, 0.74)
    gbox(P, -0.82, -0.52, 0.3, 0.34, 0.16, 0.46, WOOD_L)
    for sx in (-1, 1):
        for sz in (-1, 1):
            gbox(P, -0.67 + sx * 0.11 - 0.018, -0.67 + sx * 0.11 + 0.018, 0.02, 0.3, 0.31 + sz * 0.11 - 0.018, 0.31 + sz * 0.11 + 0.018, WOOD)
    sign(r, col, P, T(-0.3, 0.03, -0.12, 0, 0, 0.25), ('ФИРМА', '15 ЛЕЙ'), 0.5, 0.32, size=0.115)
    gcol('col_borsa', -0.86, -0.38, 0, 0.5, -1.12, -0.32, r, col)
    P.make('telo', r, col)


ASSETS = {
    'banco-mercato': banco, 'gabbia-angurie': gabbia, 'cisterna-kvas': kvas, 'cassetta-frutta': cassetta,
    'sacco-spazzatura': sacco, 'tv-rotta': tv, 'divano-sfondato': divano, 'gomme': gomme, 'tanica': tanica,
    'saracinesca': saracinesca, 'bilancia-colonna': bilancia, 'carretto-mano': carretto, 'cassette-vuote': vuote,
    'vestiti-terra': vestiti,
}


def run(base, only=None):
    import vk
    return vk.run_assets(ASSETS, base, only)
