# I giochi e la roba dei cortili della città (Phil, 22 dicembre): altalena, castello, sabbiera, tavolo del domino,
# telaio dei tappeti, fili dei panni coi panni, campana di gesso, copertone coi fiori, orto, ringhiera.
# Coordinate del gioco (x avanti, y su, z), davanti +x, origine a terra. Si lancia: cortili_giochi.run(blender/, [id...]).
# Sedili, tavolo, sbarra e pali stanno dove li vuole npc/life.ts: non spostarli.
import math, random, builtins
from mathutils import Vector
import sputnik as S
from bottino import ball
fk = builtins.fk
gbox, gcyl, gcol = S.gbox, S.gcyl, S.gcol
TAU = 2 * math.pi

RED = (0.66, 0.2, 0.15)
BLUE = (0.2, 0.34, 0.58)
BLUE_L = (0.29, 0.44, 0.66)
YELLOW = (0.84, 0.66, 0.2)
WHITE = (0.88, 0.87, 0.81)
IRON = (0.24, 0.24, 0.24)
STEEL = (0.58, 0.59, 0.59)
RUST = (0.45, 0.27, 0.16)
WOOD = (0.42, 0.28, 0.17)
WOOD_L = (0.58, 0.42, 0.26)
WOOD_D = (0.3, 0.19, 0.12)
GREY_WOOD = (0.62, 0.57, 0.47)
SAND = (0.77, 0.67, 0.45)
SOIL = (0.33, 0.24, 0.16)
SOIL_D = (0.25, 0.18, 0.12)
GREEN = (0.25, 0.42, 0.18)
GREEN_L = (0.38, 0.54, 0.24)
PAINT = (0.28, 0.45, 0.33)
CHALK = (0.9, 0.9, 0.87)
ROPE = (0.76, 0.73, 0.64)
n_ = dict(dirt=False)


def tube(P, a, b, r, c, seg=6, r1=None, **kw):
    S.gtube(P, a, b, r, c, seg=seg, r1=r if r1 is None else r1, **kw)


def line(P, pts, r, c, seg=5, **kw):
    for a, b in zip(pts, pts[1:]):
        tube(P, a, b, r, c, seg, **kw)


def ring(P, c, R, r, col, axis='z', n=10, seg=4, **kw):
    f = {'z': lambda u, v: (c[0] + u, c[1] + v, c[2]), 'x': lambda u, v: (c[0], c[1] + v, c[2] + u), 'y': lambda u, v: (c[0] + u, c[1], c[2] + v)}[axis]
    line(P, [f(R * math.cos(TAU * i / n), R * math.sin(TAU * i / n)) for i in range(n + 1)], r, col, seg, **kw)


def poly(P, pts, c, toward=None, **kw):
    """una faccia sola, girata verso `toward` (di norma in su)"""
    v = [Vector((p[0], -p[2], p[1])) for p in pts]
    t = toward or (0, 1, 0)
    if (v[1] - v[0]).cross(v[2] - v[0]).dot(Vector((t[0], -t[2], t[1]))) < 0:
        v.reverse()
    P._add(v, [tuple(range(len(v)))], c, **kw)


def grid(P, f, nu, nv, paint, toward, **kw):
    """superficie a quadretti: f(u, v) punto del gioco con u, v da 0 a 1; paint(i, j) il colore"""
    for i in range(nu):
        for j in range(nv):
            q = [f((i + a) / nu, (j + b) / nv) for a, b in ((0, 0), (1, 0), (1, 1), (0, 1))]
            poly(P, q, paint(i, j), toward, **kw)


def start(aid, seed=7, x=0.0):
    r, col = fk.root(aid, x)
    return r, col, fk.Part(seed), random.Random(seed)


# ============================================================ i giochi
def altalena():
    r, col, P, rnd = start('altalena', 7100)
    for s in (-1, 1):
        for q in (-1, 1):
            tube(P, (q * 0.42, 0, s * 1.6), (0, 2.5, s * 1.6), 0.055, RED, 7)
            ball(P, q * 0.42, 0.03, s * 1.6, 0.13, 0.07, 0.13, (0.55, 0.53, 0.48), seg=7, rings=3)
        tube(P, (-0.25, 1.0, s * 1.6), (0.25, 1.0, s * 1.6), 0.035, YELLOW, 6)
        gbox(P, -0.09, 0.09, 2.4, 2.56, s * 1.6 - 0.08, s * 1.6 + 0.08, RUST)
        gcol(f'col_gamba{s}', -0.42, 0.42, 0, 2.5, s * 1.6 - 0.07, s * 1.6 + 0.07, r, col)
    for z0, z1, c in ((-1.78, -0.5, RED), (-0.5, 0.55, YELLOW), (0.55, 1.78, RED)):
        tube(P, (0, 2.5, z0), (0, 2.5, z1), 0.058, c, 8, **n_)
    # il posto che non c'è più: una catena sola, con l'asse che penzola
    ring(P, (0, 2.5, 1.08), 0.08, 0.018, IRON, 'z', n=7, seg=3, **n_)
    line(P, [(0, 2.43, 1.08), (0.02, 1.6, 1.09), (0.0, 0.95, 1.07)], 0.013, IRON, 4, **n_)
    gbox(P, -0.13, 0.13, 0.35, 0.95, 1.05, 1.09, WOOD_L, rot=(0.12, 0.3, 0.06))
    P.make('telaio', r, col)
    # quello buono: sbarra a 2,5, sedile a 0,6. Oggi sta fermo; il perno è sulla sbarra per chi vorrà muoverlo
    D = fk.Part(7101)
    for s in (-1, 1):
        ring(D, (0, 2.5, s * 0.35), 0.08, 0.018, IRON, 'z', n=7, seg=3, **n_)
        line(D, [(0, 2.43, s * 0.35), (0, 1.5, s * 0.352), (0, 0.63, s * 0.35)], 0.014, IRON, 4, **n_)
        for x in (-0.12, 0.12):
            tube(D, (0, 0.86, s * 0.35), (x, 0.61, s * 0.36), 0.011, IRON, 4, **n_)
    for x, c in ((-0.115, YELLOW), (0.0, WOOD_L), (0.115, YELLOW)):
        gbox(D, x - 0.052, x + 0.052, 0.575, 0.625, -0.41, 0.41, c, **n_)
    o = D.make('pezzo_dondolo', r, col)
    for v in o.data.vertices:
        v.co.z -= 2.5
    o.location.z = 2.5
    # la buca consumata dai piedi
    B = fk.Part(7102)
    for k, y, c in ((1.0, 0.024, SOIL), (0.62, 0.032, SOIL_D)):
        poly(B, [((0.95 if i % 2 else 0.8) * k * math.cos(TAU * i / 11), y, 0.46 * k * math.sin(TAU * i / 11)) for i in range(11)], c, **n_)
    B.make('piatto_buca', r, col)


def castello():
    r, col, P, rnd = start('castello-scivolo', 7110)
    H, F = 1.2, 2.0
    # i muri: blocchi dipinti, il portone finto sui lati
    def blocks(i, j):
        k = rnd.uniform(0.9, 1.08)
        return tuple(v * k for v in ((BLUE_L if (i + j) % 2 else BLUE) if rnd.random() > 0.06 else RUST))
    for s in (-1, 1):
        grid(P, lambda u, v: (-H + 2 * H * u, F * v, s * H), 6, 5, blocks, (0, 0, s))
        grid(P, lambda u, v: (s * H, F * v, -H + 2 * H * u), 6, 5, blocks, (s, 0, 0))
        arch = [(-0.45, 0), (0.45, 0), (0.45, 0.85), (0.27, 1.2), (0, 1.33), (-0.27, 1.2), (-0.45, 0.85)]
        poly(P, [(x * 1.25, y * 1.08, s * (H + 0.02)) for x, y in arch], YELLOW, (0, 0, s), **n_)
        poly(P, [(x, y, s * (H + 0.035)) for x, y in arch], (0.13, 0.11, 0.12), (0, 0, s), **n_)
        for x in (-0.2, 0.2):
            gbox(P, x - 0.02, x + 0.02, 0, 1.15, s * (H + 0.045) - 0.012, s * (H + 0.045) + 0.012, IRON, **n_)
    gbox(P, -1.3, 1.3, F - 0.06, F + 0.08, -1.3, 1.3, YELLOW)
    gcol('col_torre', -1.2, 1.2, 0, F, -1.2, 1.2, r, col)
    # il parapetto coi merli: aperto davanti (scivolo) e dietro (scaletta)
    T = F + 0.08
    for s in (-1, 1):
        gbox(P, -1.12, 1.12, T, T + 0.5, s * 1.2 - 0.05, s * 1.2 + 0.05, BLUE, **n_)
        for x in (-0.72, 0.0, 0.72):
            if s < 0 and x > 0.5:
                continue                                                            # il merlo che manca
            gbox(P, x - 0.18, x + 0.18, T + 0.5, T + 0.76, s * 1.2 - 0.055, s * 1.2 + 0.055, YELLOW, rot=(0, 0, rnd.uniform(-0.05, 0.05)), **n_)
        for q in (-1, 1):
            gbox(P, s * 1.2 - 0.05, s * 1.2 + 0.05, T, T + 0.5, q * 0.8 - 0.36, q * 0.8 + 0.36, BLUE, **n_)
            tube(P, (s * 1.18, F, q * 1.18), (s * 1.16, 3.35, q * 1.16), 0.075, RED, 7, **n_)
    # il tetto a punta, un po' storto, e la bandierina di latta
    top = (0.07, 4.35, -0.05)
    c4 = [(-1.34, 3.24, -1.34), (1.34, 3.28, -1.34), (1.34, 3.36, 1.34), (-1.34, 3.3, 1.34)]
    for i in range(4):
        a, b = Vector(c4[i]), Vector(c4[(i + 1) % 4])
        out = ((a + b) / 2)
        n = 5
        for j in range(n):
            p, q = a.lerp(b, j / n), a.lerp(b, (j + 1) / n)
            poly(P, [p, q, top], RUST if (i, j) in ((1, 3), (3, 0)) else RED if (i + j) % 2 else (0.78, 0.3, 0.2), (out.x, 1, out.z), **n_)
    poly(P, c4, WOOD_D, (0, -1, 0), **n_)
    tube(P, (top[0], 4.25, top[2]), (top[0] + 0.03, 4.95, top[2]), 0.02, IRON, 5, **n_)
    gbox(P, top[0] + 0.03, top[0] + 0.42, 4.68, 4.92, top[2] - 0.012, top[2] + 0.012, YELLOW, rot=(0, 0.3, -0.1), **n_)
    # la scaletta
    for s in (-1, 1):
        tube(P, (-1.42, 0, s * 0.32), (-1.28, 2.62, s * 0.32), 0.032, RED, 6)
    for i in range(5):
        x, y = -1.4 + i * 0.021, 0.36 + i * 0.4
        tube(P, (x, y, -0.32), (x, y + (0.05 if i == 3 else 0), 0.32), 0.024, YELLOW if i % 2 else STEEL, 5)
    # lo scivolo: lamiera lucida, sponde rosse, l'uscita piatta
    path = [(1.2, 2.06), (1.5, 1.98), (2.95, 0.5), (3.45, 0.3)]
    for (xa, ya), (xb, yb) in zip(path, path[1:]):
        m = 3 if ya - yb > 1 else 1
        grid(P, lambda u, v: (xa + (xb - xa) * u, ya + (yb - ya) * u, -0.36 + 0.72 * v), m, 1, lambda i, j: STEEL, (0.2, 1, 0), **n_)
        grid(P, lambda u, v: (xa + (xb - xa) * u, ya - 0.03 + (yb - ya) * u, -0.36 + 0.72 * v), 1, 1, lambda i, j: RUST, (-0.2, -1, 0), **n_)
        for s in (-1, 1):
            z0, z1 = s * 0.36, s * 0.42
            lo, hi = [(xa, ya - 0.06), (xb, yb - 0.06)], [(xb, yb + 0.19), (xa, ya + 0.19)]
            for z, t in ((z0, -s), (z1, s)):
                poly(P, [(x, y, z) for x, y in lo + hi], RED, (0, 0, t), **n_)
            poly(P, [(xa, ya + 0.19, z0), (xb, yb + 0.19, z0), (xb, yb + 0.19, z1), (xa, ya + 0.19, z1)], YELLOW, (0.2, 1, 0), **n_)
    for x, y in ((2.2, 1.2), (3.2, 0.36)):
        for s in (-1, 1):
            tube(P, (x, 0, s * 0.36), (x, y, s * 0.36), 0.03, IRON, 5)
    gcol('col_scivolo', 1.2, 2.2, 0, 1.3, -0.42, 0.42, r, col)
    P.make('castello', r, col)


def sabbiera():
    r, col, P, rnd = start('sabbiera', 7120)
    W = 1.5
    for s in (-1, 1):
        a = rnd.uniform(-0.015, 0.015)
        gbox(P, -W, W, 0, 0.3, s * (W - 0.06) - 0.06, s * (W - 0.06) + 0.06, WOOD, rot=(0, a, 0))
        gbox(P, s * (W - 0.06) - 0.06, s * (W - 0.06) + 0.06, 0, 0.29, -W + 0.1, W - 0.1, WOOD_D, rot=(0, -a, 0))
    # i sedili agli angoli, dipinti; uno è saltato via
    for i, (sx, sz) in enumerate(((1, 1), (1, -1), (-1, -1))):
        y = 0.3
        for h0, h1, k in ((y, y + 0.045, 1),):
            t = [(sx * W, sz * W), (sx * (W - 0.62), sz * W), (sx * W, sz * (W - 0.62))]
            poly(P, [(x, h1, z) for x, z in t], (YELLOW, RED, BLUE)[i], **n_)
            d = ((sx * (W - 0.62), sz * W), (sx * W, sz * (W - 0.62)))
            poly(P, [(d[0][0], h0, d[0][1]), (d[1][0], h0, d[1][1]), (d[1][0], h1, d[1][1]), (d[0][0], h1, d[0][1])], WOOD_L, (-sx, 0, -sz), **n_)
            for q in ((t[0], t[1], (0, 0, sz)), (t[0], t[2], (sx, 0, 0))):
                poly(P, [(q[0][0], h0, q[0][1]), (q[1][0], h0, q[1][1]), (q[1][0], h1, q[1][1]), (q[0][0], h1, q[0][1])], WOOD_L, q[2], **n_)
    # la sabbia: in mezzo ci sta seduto il bambino (0,25-0,3)
    n = 8
    hh = {}
    for i in range(n + 1):
        for j in range(n + 1):
            x, z = (i / n - 0.5) * 2.66, (j / n - 0.5) * 2.66
            d = math.hypot(x, z)
            y = 0.21 + rnd.uniform(-0.025, 0.025) + 0.07 * math.exp(-d * d * 1.6) + 0.17 * math.exp(-((x + 0.8) ** 2 + (z - 0.75) ** 2) * 7)
            hh[i, j] = (x, y, z)
    for i in range(n):
        for j in range(n):
            k = rnd.uniform(0.93, 1.05)
            poly(P, [hh[i, j], hh[i + 1, j], hh[i + 1, j + 1], hh[i, j + 1]], tuple(v * k for v in SAND), **n_)
    # il secchiello dimenticato, la paletta, le formine, il camioncino senza una ruota
    gcyl(P, 0.6, -0.5, 0.22, 0.42, 0.075, RED, seg=8, r1=0.105, **n_)
    gcyl(P, 0.6, -0.5, 0.4, 0.425, 0.085, SAND, seg=8, **n_)
    line(P, [(0.6, 0.41, -0.6), (0.7, 0.5, -0.5), (0.6, 0.41, -0.4)], 0.009, WHITE, 4, **n_)
    tube(P, (0.3, 0.3, -0.72), (0.12, 0.31, -0.86), 0.014, BLUE, 5, **n_)
    gbox(P, 0.3, 0.44, 0.27, 0.3, -0.7, -0.59, BLUE, rot=(0, 0.65, 0.1), **n_)
    for x, z in ((0.85, 0.2), (0.68, 0.32), (0.9, 0.42)):
        gcyl(P, x, z, 0.2, 0.3, 0.085, (0.7, 0.59, 0.38), seg=7, r1=0.055, **n_)
    x, y, z = -0.72, 0.24, -0.7
    gbox(P, x - 0.2, x + 0.05, y + 0.05, y + 0.16, z - 0.09, z + 0.09, YELLOW, rot=(0.1, 0.4, 0.05), **n_)
    gbox(P, x + 0.06, x + 0.18, y + 0.03, y + 0.2, z - 0.15, z + 0.03, RED, rot=(0.1, 0.4, 0.05), **n_)
    for dx, dz in ((-0.14, 0.14), (0.14, 0.03), (-0.17, -0.06)):
        tube(P, (x + dx, y + 0.03, z + dz - 0.015), (x + dx, y + 0.03, z + dz + 0.02), 0.05, IRON, 7, **n_)
    P.make('sabbiera', r, col)


def domino():
    r, col, P, rnd = start('tavolo-domino', 7130)
    # il piano a 0,8: cinque assi, un angolo rosicchiato
    for i in range(5):
        z = -0.4 + i * 0.2
        gbox(P, -0.8 + rnd.uniform(-0.02, 0.02), 0.8 + rnd.uniform(-0.02, 0.02) - (0.12 if i == 4 else 0), 0.75, 0.797, z - 0.094, z + 0.094, (WOOD, WOOD_D, WOOD, WOOD_L, WOOD_D)[i], **n_)
    for x in (-0.58, 0.58):
        gbox(P, x - 0.05, x + 0.05, 0.67, 0.75, -0.44, 0.44, WOOD_D, **n_)
        for s in (-1, 1):
            tube(P, (x, 0, s * 0.4), (x, 0.7, -s * 0.24), 0.05, WOOD_D, 6)
    tube(P, (-0.58, 0.32, 0), (0.58, 0.32, 0), 0.035, WOOD_D, 5)
    # le panche a 0,25: due assi su ceppi, una rappezzata
    for s in (-1, 1):
        for q in (-1, 1):
            gbox(P, -0.8, 0.8, 0.225, 0.278, s * 0.9 + q * 0.09 - 0.08, s * 0.9 + q * 0.09 + 0.08, WOOD if q * s > 0 else (WOOD_L if s > 0 else PAINT), rot=(0, rnd.uniform(-0.01, 0.01), 0))
            gcyl(P, q * 0.58, s * 0.9, 0, 0.225, 0.13, WOOD_D, seg=8, r1=0.115)
    gcol('col_tavolo', -0.8, 0.8, 0, 0.8, -0.5, 0.5, r, col)
    # la partita: la fila che gira, quattro mani coperte, i doppi di traverso
    Y = 0.797
    IV = (0.92, 0.9, 0.81)
    snake = [(-0.4, -0.02, 0), (-0.29, -0.02, 0), (-0.205, -0.02, 1), (-0.12, -0.02, 0), (-0.01, -0.02, 0), (0.1, -0.01, 0), (0.185, 0.0, 1), (0.27, 0.0, 0), (0.335, 0.075, 1), (0.335, 0.185, 1)]
    for x, z, t in snake:
        a, b = (0.025, 0.05) if t else (0.05, 0.025)
        gbox(P, x - a, x + a, Y, Y + 0.016, z - b, z + b, IV, **n_)
        for q in (-1, 1):                                                          # i punti: due macchie scure
            poly(P, [(x + q * a * 0.5 * (1 - t) + u * 0.011, Y + 0.0175, z + q * b * 0.5 * t + v * 0.011) for u, v in ((-1, -1), (1, -1), (1, 1), (-1, 1))], IRON, **n_)
    for x, s in ((-0.4, -1), (0.4, -1), (-0.4, 1), (0.42, 1)):
        for i in range(3):
            gbox(P, x - 0.07 + i * 0.055, x - 0.025 + i * 0.055, Y, Y + 0.05, s * 0.36 - 0.01, s * 0.36 + 0.01, (0.2, 0.18, 0.18), rot=(0, rnd.uniform(-0.15, 0.15), 0), **n_)
    # il giornale coi semi, il posacenere di latta, la bottiglia e i bicchieri
    gbox(P, -0.72, -0.5, Y, Y + 0.008, -0.12, 0.2, (0.8, 0.78, 0.7), rot=(0, 0.25, 0), **n_)
    ball(P, -0.61, Y + 0.012, 0.05, 0.07, 0.03, 0.06, (0.2, 0.19, 0.18), seg=6, rings=3)
    gcyl(P, 0.02, 0.24, Y, Y + 0.035, 0.05, STEEL, seg=8, r1=0.06, **n_)
    gcyl(P, 0.6, -0.1, Y, Y + 0.17, 0.038, (0.2, 0.36, 0.2), seg=8, **n_)
    gcyl(P, 0.6, -0.1, Y + 0.17, Y + 0.27, 0.034, (0.2, 0.36, 0.2), seg=8, r1=0.014, **n_)
    for x, z in ((0.16, -0.27), (-0.14, 0.33), (0.66, 0.1)):
        gcyl(P, x, z, Y, Y + 0.09, 0.028, (0.62, 0.7, 0.68), seg=7, r1=0.036, **n_)
        gcyl(P, x, z, Y + 0.09, Y + 0.092, 0.03, (0.45, 0.12, 0.16), seg=7, **n_)
    P.make('tavolo', r, col)


# ============================================================ i panni e i tappeti
def battitappeti():
    r, col, P, rnd = start('battitappeti', 7140)
    for s in (-1, 1):
        tube(P, (0, 0, s * 1.5), (s * 0.02, 2.2, s * 1.5), 0.055, PAINT, 8)
        ball(P, s * 0.02, 2.2, s * 1.5, 0.06, 0.04, 0.06, RUST, seg=8, rings=3)
        tube(P, (0, 0.02, s * 1.5), (0, 0.16, s * 1.5), 0.13, (0.55, 0.53, 0.48), 8, 0.08)
        tube(P, (0, 1.45, s * 1.5), (0, 1.88, s * 1.12), 0.03, PAINT, 6, **n_)
        gcol(f'col_palo{s}', -0.07, 0.07, 0, 2.2, s * 1.5 - 0.07, s * 1.5 + 0.07, r, col)
    tube(P, (0, 1.9, -1.5), (0, 1.9, 1.5), 0.036, PAINT, 7, **n_)
    # il tappeto buono di casa, a cavallo della sbarra: bordo, rombi, frange
    z0, wide, n, m = -1.02, 1.55, 9, 9
    WINE, NAVY, CREAM, OCHRE = (0.5, 0.12, 0.13), (0.14, 0.17, 0.32), (0.84, 0.76, 0.58), (0.76, 0.5, 0.2)
    def paint(i, j):
        if i in (0, n - 1) or j == m - 1:
            return NAVY if (i + j) % 2 else OCHRE
        if i in (1, n - 2) or j == m - 2:
            return CREAM
        d = abs(i - 4) + abs((j % 6) - 3)
        return (NAVY, CREAM, OCHRE)[d] if d < 3 else WINE
    wave = lambda u: 0.02 * math.sin(u * 9)
    front = lambda u, v: (0.05 + 0.03 * v + wave(u) * v, 1.94 - 1.22 * v, z0 + wide * u)
    back = lambda u, v: (-0.05 - 0.03 * v + wave(u) * v, 1.94 - 0.8 * v, z0 + wide * u)
    grid(P, front, n, m, paint, (1, 0, 0), mottle=0.05, **n_)
    grid(P, back, n, 5, lambda i, j: paint(i, j + 4), (-1, 0, 0), mottle=0.05, **n_)
    grid(P, lambda u, v: (-0.05 + 0.1 * v, 1.94, z0 + wide * u), n, 1, lambda i, j: paint(i, 3), (0, 1, 0), **n_)
    DULL = (0.42, 0.28, 0.24)
    grid(P, lambda u, v: (front(u, v)[0] - 0.02, *front(u, v)[1:]), 1, 1, lambda i, j: DULL, (-1, 0, 0), **n_)
    grid(P, lambda u, v: (back(u, v)[0] + 0.02, *back(u, v)[1:]), 1, 1, lambda i, j: DULL, (1, 0, 0), **n_)
    for i in range(14):
        u = (i + 0.5) / 14
        for f, t in ((front, 1), (back, -1)):
            x, y, z = f(u, 1)
            poly(P, [(x, y, z - 0.035), (x, y, z + 0.035), (x + rnd.uniform(-0.01, 0.01), y - 0.08, z)], CREAM, (t, 0, 0), **n_)
    # il battipanni di vimini appoggiato al palo
    a, b = (0.32, 0.02, 1.36), (0.1, 0.78, 1.45)
    tube(P, a, b, 0.014, OCHRE, 5, **n_)
    for dz, dy in ((-0.085, 0.1), (0.085, 0.1), (0, 0.22)):
        ring(P, (0.09, b[1] + dy - 0.03, b[2] + dz), 0.085, 0.012, OCHRE, 'x', n=8, seg=3, **n_)
    P.make('telaio', r, col)


def sag(z):
    """di quanto scende il filo a z: la stessa formula sta nel catalogo (stendipanni)"""
    return 0.12 * (1 - ((abs(z) - 2) / 2) ** 2)


def stendipanni():
    r, col, P, rnd = start('stendipanni', 7150)
    for s in (-1, 1):
        tube(P, (0, 0, s * 4), (0, 2.2, s * 4.03), 0.05, STEEL, 7)
        tube(P, (-0.36, 2.0, s * 4), (0.36, 2.0, s * 4), 0.03, RUST, 5, **n_)
        for q in (-1, 1):
            tube(P, (q * 0.3, 2.0, s * 4), (0, 1.7, s * 4), 0.018, RUST, 4, **n_)
        gcol(f'col_palo{s}', -0.07, 0.07, 0, 2.2, s * 4 - 0.07, s * 4 + 0.07, r, col)
    zs = [-4, -3, -2, -1, 0, 1, 2, 3, 4]
    line(P, [(0, 2.0 - sag(z), z) for z in zs], 0.011, ROPE, 3, **n_)
    line(P, [(0.3, 2.0 - 1.5 * sag(z), z) for z in zs[::2]], 0.009, ROPE, 3, **n_)
    line(P, [(-0.3, 2.0 - 0.8 * sag(z), z) for z in zs[::2]], 0.009, ROPE, 3, **n_)
    # il bastone a forcella che tiene su il filo in mezzo
    tube(P, (0.42, 0, 0.1), (0.02, 1.94, 0.0), 0.026, WOOD_L, 5)
    for q in (-1, 1):
        tube(P, (0.03, 1.9, 0), (0, 2.08, q * 0.06), 0.016, WOOD_L, 4, **n_)
    # la catinella col sacchetto delle mollette
    gcyl(P, 0.5, 2.5, 0, 0.17, 0.2, (0.42, 0.58, 0.68), seg=9, r1=0.28)
    gcyl(P, 0.5, 2.5, 0.12, 0.175, 0.24, (0.8, 0.78, 0.74), seg=9)
    P.make('fili', r, col)


def panni():
    """i panni uno per uno, appesi a y 0 (il filo) e giù; il colore lo dà chi li stende"""
    L, D = (0.62, 0.62, 0.62), (0.5, 0.5, 0.5)
    def cloth(V, outline, x_of, k=1.0):
        """una sagoma di stoffa coi due lati: lista di quadrilateri (z, y)"""
        for i, q in enumerate(outline):
            c = tuple(v * k for v in (L if i % 2 else D))
            for t in (1, -1):
                poly(V, [(x_of(z, y) + t * 0.012, y, z) for z, y in q], c, (t, 0, 0), **n_)
    def pegs(P, zs):
        for z in zs:
            gbox(P, -0.022, 0.022, -0.05, 0.035, z - 0.011, z + 0.011, WOOD_L, **n_)
    for v, name in enumerate(('lenzuolo', 'camicia', 'pantaloni', 'canottiera')):
        r, col, P, rnd = start('panno-steso-' + name, 7160 + v, v * 1.4)
        V = fk.Part(7170 + v)
        if name == 'lenzuolo':
            n = 6
            zz = lambda i: -0.5 + i / n
            low = lambda i: -0.95 + 0.05 * math.sin(i * 1.3)
            bow = lambda z, y: 0.05 * math.sin(z * 13) * min(1, -y * 1.4)
            cloth(V, [q for i in range(n) for q in ([(zz(i), 0), (zz(i + 1), 0), (zz(i + 1), -0.45), (zz(i), -0.45)],
                                                  [(zz(i + 1), -0.45), (zz(i), -0.45), (zz(i), low(i)), (zz(i + 1), low(i + 1))])], bow)
            pegs(P, (-0.45, 0.0, 0.46))
        elif name == 'camicia':                                                    # appesa per l'orlo, a testa in giù
            bow = lambda z, y: 0.04 * math.sin(z * 11 + y * 3)
            cloth(V, [[(-0.27, 0), (0, 0.0), (0, -0.62), (-0.25, -0.6)], [(0, 0), (0.27, 0), (0.25, -0.6), (0, -0.62)],
                      [(-0.25, -0.6), (-0.25, -0.38), (-0.43, -0.72), (-0.35, -0.8)], [(0.25, -0.38), (0.25, -0.6), (0.36, -0.82), (0.44, -0.73)],
                      [(-0.43, -0.72), (-0.35, -0.8), (-0.37, -1.0), (-0.47, -0.98)], [(0.36, -0.82), (0.44, -0.73), (0.49, -0.97), (0.39, -1.02)]], bow)
            gbox(V, -0.02, 0.02, -0.69, -0.6, -0.1, 0.1, L, **n_)
            for y in (-0.12, -0.28, -0.44):
                gbox(P, 0.02, 0.05, y - 0.012, y + 0.012, 0.0, 0.024, WHITE, **n_)
            pegs(P, (-0.24, 0.24))
        elif name == 'pantaloni':
            bow = lambda z, y: 0.05 * y * math.sin(z * 9 + 1)
            cloth(V, [[(-0.23, 0), (0, 0), (0, -0.26), (-0.25, -0.28)], [(0, 0), (0.23, 0), (0.25, -0.28), (0, -0.26)],
                      [(-0.25, -0.28), (0, -0.26), (-0.05, -0.98), (-0.24, -1.0)], [(0, -0.26), (0.25, -0.28), (0.27, -0.94), (0.08, -0.98)]], bow)
            gbox(P, -0.022, 0.022, -0.055, -0.02, -0.232, 0.232, IRON, **n_)
            gbox(P, 0.01, 0.03, -0.75, -0.6, -0.21, -0.09, (0.5, 0.4, 0.3), rot=(0.12, 0, 0), **n_)   # la toppa
            pegs(P, (-0.2, 0.2))
        else:                                                                      # canottiera e, accanto, due calzini
            bow = lambda z, y: 0.03 * math.sin(z * 14 + 2)
            cloth(V, [[(-0.38, -0.02), (-0.31, 0), (-0.18, -0.24), (-0.42, -0.24)], [(-0.05, 0), (0.02, -0.02), (0.06, -0.24), (-0.18, -0.24)],
                      [(-0.42, -0.24), (-0.18, -0.24), (-0.18, -0.66), (-0.41, -0.68)], [(-0.18, -0.24), (0.06, -0.24), (0.06, -0.65), (-0.18, -0.66)]], bow)
            for z, c in ((0.24, RED), (0.4, IRON)):
                gbox(P, -0.018, 0.018, -0.3, 0, z - 0.045, z + 0.045, c, **n_)
                gbox(P, -0.018, 0.018, -0.36, -0.27, z - 0.045, z + 0.11, c, rot=(0.15, 0, 0), **n_)
            pegs(P, (-0.345, -0.015, 0.24, 0.4))
        V.make('colore_tessuto', r, col)
        P.make('mollette', r, col)


# ============================================================ per terra
DIGITS = {
    1: [[(-0.4, 0.5), (0.1, 1), (0.1, 0)]],
    2: [[(-0.5, 0.8), (0, 1), (0.45, 0.75), (-0.5, 0), (0.5, 0.03)]],
    3: [[(-0.5, 0.95), (0.4, 0.95), (-0.05, 0.55), (0.45, 0.3), (0, 0), (-0.5, 0.12)]],
    4: [[(0.0, 1), (-0.5, 0.35), (0.5, 0.4)], [(0.25, 0.7), (0.2, 0)]],
    5: [[(0.45, 1), (-0.4, 0.97), (-0.45, 0.55), (0.3, 0.6), (0.45, 0.25), (0, 0), (-0.5, 0.1)]],
    6: [[(0.35, 1), (-0.35, 0.55), (-0.4, 0.15), (0.05, 0), (0.42, 0.25), (0.1, 0.5), (-0.38, 0.35)]],
    7: [[(-0.5, 0.95), (0.45, 1), (-0.1, 0)], [(-0.25, 0.5), (0.35, 0.52)]],
    8: [[(0.35, 0.85), (-0.05, 1), (-0.4, 0.78), (0.4, 0.25), (0, 0), (-0.4, 0.22), (0.35, 0.85)]],
}


def campana():
    r, col, P, rnd = start('campana', 7180)
    Y = 0.035
    def stroke(a, b, w=0.02):
        """un tratto di gesso: largo a caso, un po' storto"""
        a, b = Vector(a), Vector(b)
        d = (b - a).normalized()
        o = Vector((-d.y, d.x))
        m = a.lerp(b, 0.5) + o * rnd.uniform(-0.012, 0.012)
        ws = [w * rnd.uniform(0.7, 1.15) for _ in range(3)]
        k = rnd.uniform(0.86, 1.02)
        for (p, wp), (q, wq) in (((a - d * 0.01, ws[0]), (m, ws[1])), ((m, ws[1]), (b + d * 0.01, ws[2]))):
            poly(P, [(v.x, Y, v.y) for v in (p - o * wp, p + o * wp, q + o * wq, q - o * wq)], tuple(c * k for c in CHALK), **n_)
    cells = [(0, 0), (0, 0.7), (-0.35, 1.4), (0.35, 1.4), (0, 2.1), (-0.35, 2.8), (0.35, 2.8), (0, 3.5)]
    j = lambda: rnd.uniform(-0.02, 0.02)
    seen = set()
    for i, (x, z) in enumerate(cells):
        h = 0.35
        q = [(x - h, z - h), (x + h, z - h), (x + h, z + h), (x - h, z + h)]
        for a, b in zip(q, q[1:] + q[:1]):
            key = tuple(sorted((tuple(round(v, 2) for v in a), tuple(round(v, 2) for v in b))))
            if key in seen:
                continue
            seen.add(key)
            stroke((a[0] + j(), a[1] + j()), (b[0] + j(), b[1] + j()))
        for s in DIGITS[i + 1]:                                                    # si leggono arrivando da -z: la destra è -x
            for a, b in zip(s, s[1:]):
                f = lambda p: (x - p[0] * 0.24, z - 0.16 + p[1] * 0.32)
                stroke(f(a), f(b), 0.017)
    arc = [(0.35 * math.cos(math.pi * i / 6) * 1.3, 3.85 + 0.42 * math.sin(math.pi * i / 6)) for i in range(7)]
    for a, b in zip(arc, arc[1:]):                                                 # il cielo, col sole
        stroke(a, b)
    for i in range(5):
        a = math.pi * (i + 0.5) / 5
        stroke((0.07 * math.cos(a), 3.95 + 0.07 * math.sin(a)), (0.19 * math.cos(a), 3.95 + 0.19 * math.sin(a)), 0.013)
    P.make('piatto_gesso', r, col)
    Q = fk.Part(7181)                                                              # il sasso sul sei e il gesso finito
    ball(Q, -0.22, 0.045, 2.68, 0.06, 0.035, 0.05, (0.5, 0.45, 0.4), seg=6, rings=3)
    tube(Q, (0.55, 0.045, -0.1), (0.6, 0.045, -0.02), 0.02, CHALK, 5, **n_)
    Q.make('sasso', r, col)


def copertone():
    r, col, P, rnd = start('copertone-fiori', 7190)
    V = fk.Part(7191)
    n = 10
    L, D = (0.62, 0.62, 0.62), (0.5, 0.5, 0.5)
    c = lambda i, q: (q * math.cos(TAU * i / n), q * math.sin(TAU * i / n))
    # la gomma rovesciata e tagliata a petali
    for i in range(n):
        o = c(i + 0.5, 1)
        ps = [(0.40, 0.0), (0.46, 0.12), (0.41, 0.24)]
        for (ra, ya), (rb, yb) in zip(ps, ps[1:]):
            poly(V, [(c(i, ra)[0], ya, c(i, ra)[1]), (c(i + 1, ra)[0], ya, c(i + 1, ra)[1]), (c(i + 1, rb)[0], yb, c(i + 1, rb)[1]), (c(i, rb)[0], yb, c(i, rb)[1])], L if i % 2 else D, (o[0], 0.1, o[1]))
        a, b, t, u = c(i, 0.41), c(i + 1, 0.41), c(i + 0.72, 0.56), c(i + 0.28, 0.56)
        tri = [(a[0], 0.24, a[1]), (b[0], 0.24, b[1]), (t[0], 0.31, t[1]), (u[0], 0.31, u[1])]
        poly(V, tri, L, (-o[0] * 0.3, 1, -o[1] * 0.3), **n_)
        poly(V, [(x, y - 0.012, z) for x, y, z in tri], D, (o[0] * 0.3, -1, o[1] * 0.3), **n_)
    poly(P, [(c(i, 0.425)[0], 0.232, c(i, 0.425)[1]) for i in range(n)], SOIL, **n_)
    for x, z, q in ((0.02, 0.03, 0.2), (0.17, -0.14, 0.14), (-0.2, -0.05, 0.15), (0.05, 0.22, 0.14)):
        ball(P, x, 0.27, z, q, q * 0.75, q, GREEN if q > 0.14 else GREEN_L, seg=6, rings=4)
    P.make('verde', r, col)
    for i, (x, z, h) in enumerate(((0.05, 0.02, 0.48), (0.2, -0.14, 0.4), (-0.21, -0.07, 0.42), (0.05, 0.25, 0.39))):
        F = fk.Part(7192 + i)
        ball(F, x, h, z, 0.085, 0.045, 0.085, L, seg=6, rings=2)
        ball(F, x + 0.1, h - 0.05, z + 0.06, 0.055, 0.035, 0.055, D, seg=5, rings=2)
        F.make(f'colore_fiore{i}', r, col)
    V.make('colore_vernice', r, col)


def girasole():
    """alto due metri: l'altezza vera la dà k.n, stirando"""
    r, col, P, rnd = start('girasole', 7200)
    ST = (0.34, 0.47, 0.2)
    line(P, [(0, 0, 0), (-0.05, 1.0, 0.02), (-0.03, 1.86, 0), (0.06, 1.97, 0)], 0.026, ST, 4)
    for y, a, q in ((0.55, 0.9, 0.42), (0.85, 3.7, 0.44), (1.15, 2.0, 0.4), (1.45, 5.2, 0.32)):
        d, e = Vector((math.cos(a), 0, math.sin(a))), Vector((-math.sin(a), 0, math.cos(a)))
        b = Vector((-0.04, y, 0.01))
        mid, tip = b + d * q * 0.6 + Vector((0, 0.07, 0)), b + d * q + Vector((0, -0.09, 0))
        for s in (-1, 1):
            w = mid + e * s * q * 0.42 - Vector((0, 0.03, 0))
            for up in (1, -1):
                poly(P, [b, w, tip, mid], GREEN if s > 0 else GREEN_L, (0, up, 0), **n_)
    # la testa guarda +x, un po' in giù
    n, cx, cy = 9, 0.1, 1.98
    tilt = lambda dx, y, z: (cx + dx + y * 0.18, cy + y, z)
    for i in range(n):
        a = TAU * i / n
        p = lambda q, da: (q * math.cos(a + da), q * math.sin(a + da))
        e = 0.31 * rnd.uniform(0.9, 1.08)
        q = [tilt(0, *p(0.13, -0.33)), tilt(-0.02, *p(e * 0.78, -0.27)), tilt(-0.03, *p(e, 0.05)), tilt(0, *p(0.13, 0.33))]
        poly(P, q, (0.93, 0.7, 0.12) if i % 2 else (0.86, 0.58, 0.1), (1, 0, 0), **n_)
        poly(P, q, (0.7, 0.52, 0.14), (-1, 0, 0), **n_)
    disc = [(0.155 * math.cos(TAU * i / 7), 0.155 * math.sin(TAU * i / 7)) for i in range(7)]
    for i in range(7):
        a, b = disc[i], disc[(i + 1) % 7]
        poly(P, [tilt(0.012, *a), tilt(0.012, *b), tilt(0.055, 0, 0)], (0.3, 0.2, 0.1) if i % 2 else (0.36, 0.24, 0.12), (1, 0, 0), **n_)
        poly(P, [tilt(-0.012, *a), tilt(-0.012, *b), tilt(-0.06, 0, 0)], ST, (-1, 0, 0), **n_)
    P.make('girasole', r, col)


def pomodori():
    r, col, P, rnd = start('pianta-pomodori', 7210)
    tube(P, (0, 0, 0), (0.05, 1.08, 0.02), 0.02, WOOD_L, 4)
    gbox(P, -0.02, 0.07, 0.68, 0.73, -0.035, 0.05, (0.75, 0.72, 0.66), **n_)        # lo straccio che lega la pianta
    for x, y, z, q, h in ((0.02, 0.3, 0.0, 0.27, 0.26), (-0.08, 0.58, 0.09, 0.2, 0.2), (0.07, 0.74, -0.06, 0.17, 0.19)):
        ball(P, x, y, z, q, h, q * 0.95, GREEN if h > 0.25 else GREEN_L, seg=6 if h > 0.25 else 5, rings=4 if h > 0.25 else 3)
    for i, (a, y, q) in enumerate(((0.2, 0.3, 0.26), (1.9, 0.42, 0.23), (3.4, 0.26, 0.27), (4.6, 0.62, 0.2), (5.6, 0.45, 0.24))):
        ball(P, q * math.cos(a), y, q * math.sin(a), 0.055, 0.052, 0.055, (0.55, 0.6, 0.2) if i == 3 else (0.84, 0.17 + 0.1 * (i % 2), 0.1), seg=5, rings=2)
    P.make('pianta', r, col)


def orto():
    """la terra, i solchi e lo steccato; le piante le mette il catalogo a z -1 e 0,6"""
    r, col, P, rnd = start('orto', 7220)
    Q = fk.Part(7221)
    edge = [(-3.5, -1.95), (-1, -2.03), (1.5, -1.93), (3.5, -2.0), (3.42, 0), (3.5, 1.95), (0.8, 2.03), (-1.6, 1.94), (-3.5, 2.0), (-3.4, 0.2)]
    poly(Q, [(x, 0.02, z) for x, z in edge], SOIL, **n_)
    Q.make('piatto_terra', r, col)
    for z in (-1.0, 0.6):                                                          # le porche rialzate
        n = 7
        for i in range(n):
            a, b = -3.3 + 6.6 * i / n, -3.3 + 6.6 * (i + 1) / n
            h = lambda t: 0.12 + 0.03 * math.sin(t * 4 + z)
            for s in (-1, 1):
                poly(P, [(a, 0, z + s * 0.36), (b, 0, z + s * 0.36), (b, h(b), z), (a, h(a), z)], SOIL_D if s < 0 else SOIL, (0, 1, s))
        for e in (-1, 1):
            poly(P, [(e * 3.3, 0, z - 0.36), (e * 3.3, 0, z + 0.36), (e * 3.3, 0.12 + 0.03 * math.sin(e * 13.2 + z), z)], SOIL_D, (e, 0, 0))
    for i in range(6):                                                             # la fila dei cavoli
        x = -2.9 + i * 1.12
        ball(P, x, 0.1, 1.45 + rnd.uniform(-0.06, 0.06), 0.19, 0.13, 0.19, (0.45, 0.6, 0.36), seg=6, rings=3)
        ball(P, x + 0.01, 0.17, 1.45, 0.1, 0.11, 0.1, (0.62, 0.72, 0.46), seg=5, rings=2)
    # lo steccato: assi di recupero, storte, una mancante per lato
    for s in (-1, 1):
        gbox(P, -3.5, 3.5, 0.6, 0.66, s * 2.1 - 0.05 * s - 0.02, s * 2.1 - 0.05 * s + 0.02, GREY_WOOD, rot=(0, 0, s * 0.006), **n_)
        for i in range(15):
            if (i, s) in ((4, 1), (10, -1)):
                continue
            x = -3.5 + i * 0.5
            h = 0.9 + rnd.uniform(-0.1, 0.07)
            k = rnd.uniform(0.82, 1.08)
            c = PAINT if (i + s) % 9 == 3 else tuple(v * k for v in GREY_WOOD)
            w = 0.05 + rnd.uniform(0, 0.02)
            gbox(P, x - w, x + w, 0, h, s * 2.1 - 0.018, s * 2.1 + 0.018, c, rot=(0, 0, rnd.uniform(-0.07, 0.07)))
            if (i, s) in ((2, -1), (7, -1), (12, 1)):                              # i barattoli messi ad asciugare
                gcyl(P, x, s * 2.1, h - 0.1, h + 0.12, 0.062, (0.6, 0.7, 0.66) if i != 7 else (0.72, 0.4, 0.25), seg=7, **n_)
    P.make('orto', r, col)


def ringhiera():
    """quattro metri da z 0 a z 4: tondini saldati, uno piegato, uno sparito; il palo è a z 0"""
    r, col, P, rnd = start('ringhiera', 7230)
    for z in (0, 2.0):
        tube(P, (0, 0, z), (0, 0.6, z), 0.032, PAINT, 6)
        ball(P, 0, 0.61, z, 0.045, 0.04, 0.045, RUST, seg=6, rings=3)
    line(P, [(0, 0.55, 0), (0, 0.56, 1.4), (0.03, 0.52, 2.8), (0, 0.55, 4)], 0.023, PAINT, 5, **n_)
    tube(P, (0, 0.13, 0), (0, 0.13, 4), 0.017, PAINT, 4)
    for i in range(1, 16):
        z = i * 0.25
        if i in (8, 11):
            continue
        c = RUST if i in (5, 14) else PAINT
        if i == 12:
            line(P, [(0, 0.13, z), (0.09, 0.33, z + 0.05), (0, 0.53, z)], 0.011, c, 4)
        else:
            tube(P, (0, 0.13, z), (0, 0.545, z), 0.011, c, 4)
    for q in (0, 2.0):                                                             # il rombo al centro di ogni metà
        pts = [(0, 0.2, q + 1), (0, 0.34, q + 1.13), (0, 0.48, q + 1), (0, 0.34, q + 0.87), (0, 0.2, q + 1)]
        line(P, pts, 0.012, YELLOW, 4, **n_)
    P.make('ringhiera', r, col)


ASSETS = {
    'altalena': altalena, 'castello-scivolo': castello, 'sabbiera': sabbiera, 'tavolo-domino': domino,
    'battitappeti': battitappeti, 'stendipanni': stendipanni, 'panno-steso': panni, 'campana': campana,
    'copertone-fiori': copertone, 'girasole': girasole, 'pianta-pomodori': pomodori, 'orto': orto, 'ringhiera': ringhiera,
}


def run(base, only=None):
    import vk
    return vk.run_assets(ASSETS, base, only)
