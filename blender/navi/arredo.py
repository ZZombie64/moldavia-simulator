# L'arredo di Navi (Phil, 22 dicembre): il monumento all'operaio e la fontana della piazza, i lampioni a tre globi, la
# stele all'ingresso, il chiosco-botte, i tavolini, le aiuole, la balaustra del lungolago, la gru e la merce del porto,
# le reti, i giochi dei cortili, le biciclette, la bacheca, la staccionata delle case basse, il pullmino della fabbrica.
# Coordinate del gioco (x avanti, y su, z), davanti +x, origine a terra. Si lancia: arredo.run(cartella blender/, [id...]).
import math, random, builtins
import sputnik as S
from bottino import ball
fk = builtins.fk
gbox, gcyl, gcol = S.gbox, S.gcyl, S.gcol
TAU = 2 * math.pi

CONC = (0.62, 0.6, 0.55)
CONC_D = (0.47, 0.46, 0.42)
GRANITE = (0.42, 0.33, 0.31)
GRANITE_L = (0.52, 0.42, 0.39)
BRONZE = (0.27, 0.36, 0.3)
BRONZE_L = (0.36, 0.46, 0.38)
IRON = (0.13, 0.14, 0.15)
STEEL = (0.55, 0.56, 0.57)
WOOD = (0.5, 0.35, 0.2)
WOOD_L = (0.64, 0.48, 0.3)
WOOD_D = (0.33, 0.22, 0.13)
WHITE = (0.9, 0.89, 0.84)
RED = (0.72, 0.16, 0.12)
YELLOW = (0.88, 0.7, 0.2)
BLUE = (0.18, 0.36, 0.62)
GREEN = (0.24, 0.42, 0.18)
GREEN_L = (0.36, 0.54, 0.24)
GRAPE = (0.36, 0.16, 0.42)
SOIL = (0.24, 0.17, 0.11)
TYRE = (0.09, 0.09, 0.1)
GLASS = (0.2, 0.27, 0.33)
ROPE = (0.68, 0.58, 0.4)
n_ = dict(dirt=False)


def tube(P, a, b, r, c, seg=8, r1=None, **kw):
    S.gtube(P, a, b, r, c, seg=seg, r1=r if r1 is None else r1, **kw)


def line(P, pts, r, c, seg=6, **kw):
    for a, b in zip(pts, pts[1:]):
        tube(P, a, b, r, c, seg, **kw)


def ring(P, c, R, r, col, axis='z', n=14, seg=4, a0=0.0, a1=TAU, **kw):
    """un anello di tubo attorno a un asse"""
    f = {'z': lambda u, v: (c[0] + u, c[1] + v, c[2]), 'x': lambda u, v: (c[0], c[1] + v, c[2] + u), 'y': lambda u, v: (c[0] + u, c[1], c[2] + v)}[axis]
    line(P, [f(R * math.cos(a0 + (a1 - a0) * i / n), R * math.sin(a0 + (a1 - a0) * i / n)) for i in range(n + 1)], r, col, seg, **kw)


def grapes(P, x, y, z, s, c=GRAPE, face=None):
    """un grappolo che pende: s = altezza; face: schiacciato contro un muro (di quanto sporge)"""
    for j, (dy, n) in enumerate(((0.0, 4), (0.2, 5), (0.4, 4), (0.6, 3), (0.8, 1))):
        for i in range(n):
            a = TAU * i / n + j * 0.7
            r = 0.2 * s * (0 if n == 1 else (1 - dy * 0.55))
            f = 1.0 if (i + j) % 3 else 1.25
            q = r * math.cos(a) if face is None else abs(r * math.cos(a)) * 0.4
            ball(P, x + q, y - dy * s, z + r * math.sin(a), 0.13 * s, 0.13 * s, 0.13 * s, tuple(min(1, v * f) for v in c), seg=6, rings=4)


def start(aid, seed=7, x=0.0):
    r, col = fk.root(aid, x)
    return r, col, fk.Part(seed), random.Random(seed)


# ============================================================ la piazza
def monumento():
    r, col, P, _ = start('monumento-operaio', 6100)
    for i, (h, w) in enumerate(((0.18, 3.0), (0.36, 2.5), (0.54, 2.0))):
        gbox(P, -w, w, h - 0.18, h, -w, w, GRANITE if i % 2 else GRANITE_L)
        gcol(f'col_gradino{i}', -w, w, 0, h, -w, w, r, col)
    gbox(P, -1.15, 1.15, 0.54, 0.95, -1.15, 1.15, GRANITE)
    gbox(P, -0.95, 0.95, 0.95, 3.3, -0.95, 0.95, GRANITE_L, taper=0.12)
    gbox(P, -1.02, 1.02, 3.3, 3.5, -1.02, 1.02, GRANITE)
    gcol('col_piedistallo', -1.05, 1.05, 0.5, 3.5, -1.05, 1.05, r, col)
    # la targa e la corona di fiori
    gbox(P, 0.88, 0.94, 1.75, 2.6, -0.62, 0.62, BRONZE, **n_)
    S.text('targa', 'SLAVĂ', 0.3, r, col, (0.86, 0.72, 0.35), S.face_x(0.945, 2.24, 0))
    S.text('targa2', 'MUNCII', 0.26, r, col, (0.86, 0.72, 0.35), S.face_x(0.945, 1.9, 0))
    for i in range(12):
        a = TAU * i / 12
        ball(P, 1.12, 1.0 + 0.34 * math.sin(a), 0.34 * math.cos(a), 0.08, 0.1, 0.1, GREEN if i % 2 else RED, seg=6, rings=4)
    # l'operaio: stivali, pantaloni, la giubba aperta, il berretto; su il grappolo, giù il martello
    y = 3.5
    for s, dx in ((-1, 0.22), (1, -0.18)):
        ball(P, dx + 0.1, y + 0.1, s * 0.24, 0.27, 0.12, 0.13, BRONZE, seg=8, rings=4)
        tube(P, (dx, y + 0.08, s * 0.24), (dx * 0.8, y + 0.62, s * 0.23), 0.13, BRONZE, 10, 0.17)
        tube(P, (dx * 0.8, y + 0.6, s * 0.23), (0, y + 1.3, s * 0.16), 0.18, BRONZE_L, 10, 0.23)
    tube(P, (0, y + 1.02, 0), (0, y + 1.5, 0), 0.44, BRONZE, 12, 0.36)                  # la falda
    tube(P, (0, y + 1.45, 0), (0.02, y + 2.12, 0), 0.36, BRONZE, 12, 0.45)
    ball(P, 0.02, y + 2.12, 0, 0.36, 0.24, 0.5, BRONZE, seg=12, rings=6)
    for s in (-1, 1):                                                                   # i risvolti
        tube(P, (0.4, y + 1.35, s * 0.05), (0.3, y + 2.2, s * 0.16), 0.04, BRONZE_L, 5)
    tube(P, (0, y + 2.2, 0), (0.02, y + 2.5, 0), 0.14, BRONZE_L, 8)
    ball(P, 0.03, y + 2.62, 0, 0.21, 0.25, 0.19, BRONZE_L, seg=12, rings=8)
    ball(P, 0.24, y + 2.6, 0, 0.05, 0.07, 0.04, BRONZE_L, seg=6, rings=4)              # il naso
    ball(P, 0.18, y + 2.51, 0, 0.07, 0.03, 0.1, BRONZE, seg=8, rings=4)                # i baffi
    ball(P, 0.0, y + 2.82, 0, 0.27, 0.1, 0.25, BRONZE, seg=12, rings=5)
    gbox(P, 0.16, 0.4, y + 2.75, y + 2.785, -0.16, 0.16, BRONZE)
    line(P, [(0.02, y + 2.14, 0.45), (0.2, y + 2.45, 0.72), (0.34, y + 3.05, 0.66)], 0.13, BRONZE, 8)   # il braccio alzato
    ball(P, 0.2, y + 2.45, 0.72, 0.14, 0.14, 0.14, BRONZE, seg=8, rings=5)
    ball(P, 0.35, y + 3.12, 0.65, 0.11, 0.12, 0.11, BRONZE_L, seg=8, rings=5)
    tube(P, (0.36, y + 3.16, 0.65), (0.4, y + 3.34, 0.64), 0.03, BRONZE_L, 5)
    grapes(P, 0.42, y + 3.78, 0.64, 0.62, BRONZE_L)
    line(P, [(0.02, y + 2.12, -0.45), (-0.04, y + 1.66, -0.62), (0.18, y + 1.28, -0.6)], 0.13, BRONZE, 8)
    ball(P, -0.04, y + 1.66, -0.62, 0.14, 0.14, 0.14, BRONZE, seg=8, rings=5)
    ball(P, 0.2, y + 1.24, -0.6, 0.11, 0.11, 0.11, BRONZE_L, seg=8, rings=5)
    tube(P, (0.06, y + 1.5, -0.6), (0.52, y + 0.4, -0.6), 0.045, BRONZE_L, 7)
    gbox(P, 0.36, 0.7, y + 0.26, y + 0.48, -0.75, -0.45, BRONZE)
    P.make('monumento', r, col)


def fontana():
    r, col, P, _ = start('fontana-navi', 6110)
    W, WL = (0.2, 0.38, 0.42), (0.7, 0.82, 0.86)
    n = 16
    R = 3.0
    for i in range(n):
        a, b = TAU * i / n, TAU * (i + 1) / n
        p = lambda q, rr: (rr * math.cos(q), 0, rr * math.sin(q))
        m = (a + b) / 2
        L = 2 * R * math.sin(math.pi / n) + 0.1
        gbox(P, R * math.cos(m) - 0.2, R * math.cos(m) + 0.2, 0, 0.5, R * math.sin(m) - L / 2, R * math.sin(m) + L / 2, CONC, rot=(0, -m, 0))
        gbox(P, R * math.cos(m) - 0.27, R * math.cos(m) + 0.27, 0.5, 0.58, R * math.sin(m) - L / 2 - 0.02, R * math.sin(m) + L / 2 + 0.02, GRANITE_L, rot=(0, -m, 0))
    for x0, x1, z in ((-3.1, 3.1, 1.3), (-2.3, 2.3, 2.3), (-1.3, 1.3, 3.1)):       # la vasca non si scavalca a metà
        gcol(f'col_vasca{int(z * 10)}', x0, x1, 0, 0.58, -z, z, r, col)
    gcyl(P, 0, 0, 0.0, 0.42, 2.85, W, seg=24, **n_)
    gcyl(P, 0, 0, 0.3, 1.25, 0.34, GRANITE, seg=10, r1=0.24)
    gcyl(P, 0, 0, 1.2, 1.5, 0.35, GRANITE_L, seg=14, r1=1.25)
    gcyl(P, 0, 0, 1.46, 1.53, 1.12, WL, seg=14, **n_)
    gcyl(P, 0, 0, 1.4, 2.1, 0.16, GRANITE, seg=8, r1=0.12)
    gcyl(P, 0, 0, 2.05, 2.25, 0.16, GRANITE_L, seg=12, r1=0.55)
    grapes(P, 0, 2.95, 0, 0.75, BRONZE_L)
    gcol('col_fusto', -0.4, 0.4, 0.5, 2.9, -0.4, 0.4, r, col)
    for i in range(10):                                                            # l'acqua che cade dalle due coppe
        a = TAU * i / 10
        c, s = math.cos(a), math.sin(a)
        line(P, [(1.2 * c, 1.48, 1.2 * s), (1.45 * c, 1.3, 1.45 * s), (1.62 * c, 0.85, 1.62 * s), (1.68 * c, 0.4, 1.68 * s)], 0.035, WL, 4, **n_)
        ball(P, 1.68 * c, 0.43, 1.68 * s, 0.16, 0.05, 0.16, WL, seg=7, rings=3)
        if i % 2:
            line(P, [(0.52 * c, 2.22, 0.52 * s), (0.7 * c, 2.0, 0.7 * s), (0.76 * c, 1.5, 0.76 * s)], 0.028, WL, 4, **n_)
    P.make('fontana', r, col)


def lampione():
    r, col, P, _ = start('lampione-piazza', 6120)
    L = fk.Part(6121)
    gcyl(P, 0, 0, 0, 0.25, 0.26, IRON, seg=10, **n_)
    gcyl(P, 0, 0, 0.25, 0.9, 0.16, IRON, seg=10, r1=0.1, **n_)
    gcyl(P, 0, 0, 0.9, 3.5, 0.07, IRON, seg=8, r1=0.055, **n_)
    for y, w in ((0.9, 0.13), (2.1, 0.09), (3.0, 0.1), (3.45, 0.11)):
        gcyl(P, 0, 0, y, y + 0.08, w, IRON, seg=10, **n_)
    for s in (-1, 1):
        line(P, [(0, 3.0, 0), (0, 2.95, s * 0.3), (0, 3.08, s * 0.55), (0, 3.24, s * 0.6)], 0.03, IRON, 6, **n_)
        ring(P, (0, 3.13, s * 0.22), 0.12, 0.016, IRON, 'x', n=10, **n_)
        gcyl(P, 0, s * 0.6, 3.22, 3.28, 0.1, IRON, seg=8, **n_)
        ball(L, 0, 3.44, s * 0.6, 0.19, 0.19, 0.19, (1.0, 0.88, 0.62), seg=10, rings=7)
    ball(L, 0, 3.75, 0, 0.23, 0.23, 0.23, (1.0, 0.88, 0.62), seg=10, rings=7)
    ball(P, 0, 4.0, 0, 0.04, 0.07, 0.04, IRON, seg=6, rings=4)
    gcol('col_palo', -0.14, 0.14, 0, 3.4, -0.14, 0.14, r, col)
    P.make('palo', r, col)
    L.make('luce_globi', r, col)


def botte(P, x, y, z, R, L, c, axis='x', staves=16, hoops=True):
    """una botte coricata (asse x o z) o in piedi (y), bombata"""
    f = {'x': lambda t, u, v: (x + t, y + v, z + u), 'z': lambda t, u, v: (x + u, y + v, z + t), 'y': lambda t, u, v: (x + u, y + t, z + v)}[axis]
    prof = [(-L / 2, 0.86), (-L / 4, 0.97), (0, 1.0), (L / 4, 0.97), (L / 2, 0.86)]
    for (t0, k0), (t1, k1) in zip(prof, prof[1:]):
        tube(P, f(t0, 0, 0), f(t1, 0, 0), R * k0, c, staves, R * k1)
    if hoops:
        for t, q in ((-0.44, 0.9), (-0.2, 0.985), (0.2, 0.985), (0.44, 0.9)):
            tube(P, f(t * L - 0.03 * R - 0.015, 0, 0), f(t * L + 0.03 * R + 0.015, 0, 0), R * q + 0.012, IRON, staves, **n_)


def chiosco():
    """una botte da cognac grande come una stanza, col banco nel fondo davanti"""
    r, col, P, _ = start('chiosco-botte', 6130)
    R = 1.55
    gbox(P, -1.6, 1.6, 0, 0.22, -1.3, 1.3, CONC)
    for x in (-1.0, 1.0):
        gbox(P, x - 0.15, x + 0.15, 0.2, 0.7, -1.35, 1.35, WOOD_D)
    botte(P, 0, 1.72, 0, R, 3.2, WOOD, staves=22)
    # il fondo davanti: assi, la finestra col banco, la tenda a righe
    for i in range(9):
        z = -1.2 + i * 0.3
        h = math.sqrt(max(0.05, (R * 0.84) ** 2 - z * z))
        gbox(P, 1.58, 1.64, 1.72 - h, 1.72 + h, z - 0.14, z + 0.14, WOOD_L)
    gbox(P, 1.62, 1.68, 1.35, 2.3, -0.8, 0.8, (0.1, 0.08, 0.07), **n_)
    gbox(P, 1.6, 2.05, 1.27, 1.35, -0.95, 0.95, WOOD_D)
    for z, c in ((-0.55, (0.5, 0.12, 0.2)), (-0.4, (0.75, 0.62, 0.2)), (-0.2, (0.3, 0.45, 0.25)), (0.5, (0.5, 0.12, 0.2))):
        gcyl(P, 1.82, z, 1.35, 1.58, 0.04, c, seg=7, **n_)
        gcyl(P, 1.82, z, 1.58, 1.68, 0.015, c, seg=5, **n_)
    for i in range(8):
        z = -1.0 + i * 0.25
        gbox(P, 1.6, 2.35, 2.42, 2.45, z, z + 0.25, RED if i % 2 else WHITE, rot=(0, 0, -0.35), **n_)
    gbox(P, 1.62, 1.7, 2.62, 3.0, -0.72, 0.72, (0.2, 0.1, 0.07), **n_)
    S.text('vin', 'VIN', 0.34, r, col, (0.95, 0.8, 0.35), S.face_x(1.705, 2.69, 0))
    grapes(P, 1.72, 2.95, 0.98, 0.42)
    grapes(P, 1.72, 2.95, -0.98, 0.42)
    gcol('col_botte', -1.6, 1.68, 0, 3.2, -1.4, 1.4, r, col)
    gcol('col_banco', 1.6, 2.05, 0, 1.35, -0.95, 0.95, r, col)
    P.make('botte', r, col)


def tavolino():
    r, col, P, rnd = start('tavolino-ombrellone', 6140)
    gcyl(P, 0, 0, 0, 0.08, 0.3, CONC_D, seg=10)
    gcyl(P, 0, 0, 0.05, 2.45, 0.028, STEEL, seg=6, **n_)
    gcyl(P, 0, 0, 0.7, 0.75, 0.5, WHITE, seg=14, **n_)
    n = 8                                                                          # gli spicchi dell'ombrellone
    import mathutils
    for i in range(n):
        a, b = TAU * i / n, TAU * (i + 1) / n
        c = RED if i % 2 else WHITE
        vs = [P.bm.verts.new(v) for v in ((0, 0, 2.5), (1.35 * math.cos(a), 1.35 * math.sin(a), 2.05), (1.35 * math.cos(b), 1.35 * math.sin(b), 2.05), (0, 0, 2.44))]
        for f in ((0, 1, 2), (3, 2, 1)):
            P.cols[P.bm.faces.new([vs[k] for k in f])] = c if f[0] == 0 else tuple(v * 0.6 for v in c)
    for i, a in enumerate((0.4, 2.4, 4.5)):
        x, z = 0.85 * math.cos(a), 0.85 * math.sin(a)
        gcyl(P, x, z, 0.42, 0.47, 0.19, (BLUE, YELLOW, GREEN_L)[i], seg=10, **n_)
        for q in range(3):
            t = TAU * q / 3 + a
            tube(P, (x + 0.09 * math.cos(t), 0.43, z + 0.09 * math.sin(t)), (x + 0.17 * math.cos(t), 0, z + 0.17 * math.sin(t)), 0.014, IRON, 5, **n_)
    for x, z, c in ((0.18, 0.12, (0.3, 0.42, 0.2)), (-0.2, 0.05, (0.8, 0.75, 0.6)), (0.05, -0.25, (0.8, 0.75, 0.6))):
        gcyl(P, x, z, 0.75, 0.97 if c[1] < 0.5 else 0.85, 0.035, c, seg=7, **n_)
    gcol('col_tavolo', -0.45, 0.45, 0, 0.76, -0.45, 0.45, r, col)
    P.make('tavolo', r, col)


def rose(P, rnd, x0, x1, z0, z1, y, n, cols):
    for i in range(n):
        x, z = x0 + (x1 - x0) * ((i * 0.618) % 1), z0 + (z1 - z0) * ((i + 0.5) / n)
        h = rnd.uniform(0.2, 0.34)
        ball(P, x, y + h * 0.6, z, 0.2, h * 0.75, 0.22, GREEN if i % 2 else GREEN_L, seg=7, rings=4)
        for q in range(4):
            a = TAU * q / 4 + i
            ball(P, x + 0.13 * math.cos(a), y + h * rnd.uniform(1.0, 1.4), z + 0.14 * math.sin(a), 0.055, 0.05, 0.055, cols[(i + (q == 3)) % len(cols)], seg=6, rings=3)


def aiuola():
    r, col, P, rnd = start('aiuola-rose', 6150)
    X, Z = 0.8, 2.0
    gbox(P, -X + 0.1, X - 0.1, 0, 0.22, -Z + 0.1, Z - 0.1, SOIL)
    for s in (-1, 1):
        gbox(P, s * X - 0.09, s * X + 0.09, 0, 0.3, -Z - 0.09, Z + 0.09, CONC)
        gbox(P, -X, X, 0, 0.3, s * Z - 0.09, s * Z + 0.09, CONC)
    for x, c in ((-0.38, 0), (0.38, 2)):
        rose(P, rnd, x - 0.12, x + 0.12, -Z + 0.3, Z - 0.3, 0.2, 8, [RED, RED, YELLOW, WHITE][c:c + 2])
    gcol('col_aiuola', -X, X, 0, 0.32, -Z, Z, r, col)
    P.make('aiuola', r, col)


def fioriera():
    r, col, P, rnd = start('fioriera-cemento', 6160)
    gcyl(P, 0, 0, 0, 0.12, 0.34, CONC_D, seg=12)
    gcyl(P, 0, 0, 0.1, 0.55, 0.3, CONC, seg=14, r1=0.66)
    gcyl(P, 0, 0, 0.55, 0.62, 0.7, CONC, seg=14)
    gcyl(P, 0, 0, 0.6, 0.64, 0.58, SOIL, seg=12)
    for i in range(9):
        a, q = i * 2.4, 0.13 * math.sqrt(i) + 0.02
        x, z = q * math.cos(a) * 1.1, q * math.sin(a) * 1.1
        ball(P, x, 0.72, z, 0.13, 0.13, 0.13, GREEN if i % 2 else GREEN_L, seg=6, rings=4)
        ball(P, x, 0.86, z, 0.075, 0.05, 0.075, ((0.85, 0.4, 0.55), YELLOW, WHITE)[i % 3], seg=6, rings=3)
    gcol('col_vaso', -0.55, 0.55, 0, 0.64, -0.55, 0.55, r, col)
    P.make('vaso', r, col)


def balaustra():
    """tre metri di balaustra lungo z: i pilastrini a coppa del lungolago"""
    r, col, P, _ = start('balaustra', 6170)
    gbox(P, -0.17, 0.17, 0, 0.14, -1.5, 1.5, CONC)
    gbox(P, -0.17, 0.17, 0.82, 0.95, -1.5, 1.5, CONC)
    gbox(P, -0.2, 0.2, 0, 1.05, -1.5, -1.2, CONC)
    gbox(P, -0.24, 0.24, 1.05, 1.13, -1.54, -1.16, CONC_D)
    for i in range(7):
        z = -0.98 + i * 0.37
        for y0, y1, a, b in ((0.14, 0.34, 0.06, 0.115), (0.34, 0.62, 0.115, 0.05), (0.62, 0.82, 0.05, 0.09)):
            gcyl(P, 0, z, y0, y1, a, WHITE, seg=8, r1=b)
    gcol('col_balaustra', -0.17, 0.17, 0, 1.0, -1.5, 1.5, r, col)
    P.make('balaustra', r, col)


def stele():
    """all'ingresso della città: due vele di cemento, il nome in piedi, il grappolo, l'anno"""
    r, col, P, _ = start('stele-navi', 6180)
    gbox(P, -1.4, 1.4, 0, 0.35, -2.6, 2.6, GRANITE)
    gbox(P, -0.45, 0.35, 0.3, 8.6, -1.9, -0.3, CONC, taper=0.12)
    gbox(P, -0.35, 0.25, 0.3, 6.2, -0.1, 1.6, BLUE, taper=0.12, **n_)
    for i, ch in enumerate('NAVI'):
        S.text('let' + str(i), ch, 1.25, r, col, WHITE, S.face_x(0.36, 6.55 - i * 1.32, -1.1), extrude=0.05)
    grapes(P, 0.24, 5.0, 0.75, 1.5, face=True)
    ball(P, 0.34, 5.25, 0.45, 0.06, 0.3, 0.36, GREEN_L, seg=8, rings=4)
    line(P, [(0.34, 5.1, 0.62), (0.34, 5.7, 0.7)], 0.05, WOOD_D, 5)
    S.text('anno', '1957', 0.5, r, col, YELLOW, S.face_x(0.26, 1.5, 0.75), extrude=0.03)
    gcol('col_base', -1.4, 1.4, 0, 0.35, -2.6, 2.6, r, col)
    gcol('col_vele', -0.45, 0.4, 0, 8.6, -2.0, 1.7, r, col)
    P.make('stele', r, col)


# ============================================================ il porto
def gru():
    """la gru a portale: quattro gambe sui binari, la cabina, il braccio verso +x"""
    r, col, P, _ = start('gru-porto', 6200)
    Y, YD = (0.82, 0.6, 0.14), (0.62, 0.43, 0.1)
    for sx in (-1, 1):
        gbox(P, sx * 2.6 - 0.35, sx * 2.6 + 0.35, 0.1, 0.65, -3.0, 3.0, YD)
        for sz in (-1, 1):
            for q in (-0.3, 0.3):
                tube(P, (sx * 2.6 - 0.12, 0.25, sz * 2.5 + q), (sx * 2.6 + 0.12, 0.25, sz * 2.5 + q), 0.25, IRON, 10, **n_)
            tube(P, (sx * 2.6, 0.6, sz * 2.5), (sx * 1.5, 7.6, sz * 1.5), 0.2, Y, 6)
            gcol(f'col_gamba{sx}{sz}', sx * 2.5 - 0.35, sx * 2.5 + 0.35, 0, 4, sz * 2.4 - 0.5, sz * 2.4 + 0.5, r, col)
        tube(P, (sx * 2.1, 3.6, -2.05), (sx * 2.1, 3.6, 2.05), 0.1, Y, 6)
        for sz in (-1, 1):
            tube(P, (sx * 2.05, 3.9, -sz * 2.0), (sx * 1.55, 7.4, sz * 1.5), 0.06, YD, 5)
    for sz in (-1, 1):
        tube(P, (-2.05, 3.9, sz * 2.05), (2.05, 3.9, sz * 2.05), 0.1, Y, 6)
    gbox(P, -1.9, 1.9, 7.5, 7.9, -1.9, 1.9, YD)
    gcyl(P, 0, 0, 7.9, 8.4, 1.1, IRON, seg=14, **n_)
    gbox(P, -3.2, 1.4, 8.4, 8.75, -1.2, 1.2, YD)
    gbox(P, -2.9, 0.1, 8.75, 10.6, -1.1, 0.5, Y)                                   # la sala dell'argano
    gbox(P, -3.6, -2.7, 8.5, 10.0, -1.15, 1.15, CONC_D)                             # il contrappeso
    gbox(P, 0.1, 1.5, 8.75, 10.5, 0.0, 1.3, Y)                                     # la cabina
    gbox(P, 1.45, 1.53, 9.3, 10.3, 0.1, 1.2, GLASS, **n_)
    gbox(P, 0.3, 1.4, 9.4, 10.3, 1.27, 1.33, GLASS, **n_)
    A, B = (1.2, 9.0, -0.5), (15.5, 17.5, -0.5)                                    # il braccio a traliccio
    pt = lambda t, dy, dz: (A[0] + (B[0] - A[0]) * t - dy * 0.5, A[1] + (B[1] - A[1]) * t + dy * 0.86, A[2] + dz)
    n = 9
    for dy, dz in ((0, -0.45), (0, 0.45), (0.9, 0)):
        k0, k1 = 1.0, 0.25
        line(P, [pt(i / n, dy * (k0 + (k1 - k0) * i / n), dz * (k0 + (k1 - k0) * i / n)) for i in range(n + 1)], 0.07, Y, 5)
    for i in range(n):
        f = lambda j: 1.0 - 0.75 * j / n
        for s in (-1, 1):
            tube(P, pt(i / n, 0, s * 0.45 * f(i)), pt((i + 0.5) / n, 0.9 * f(i + 0.5), 0), 0.035, Y, 4)
            tube(P, pt((i + 0.5) / n, 0.9 * f(i + 0.5), 0), pt((i + 1) / n, 0, s * 0.45 * f(i + 1)), 0.035, Y, 4)
    line(P, [(-2.0, 10.6, -0.5), (-1.2, 13.6, -0.5), (0.0, 10.6, -0.5)], 0.1, Y, 6)
    tube(P, (-1.2, 13.6, -0.5), B, 0.03, IRON, 4, **n_)
    tube(P, B, (15.5, 5.6, -0.5), 0.025, IRON, 4, **n_)                             # il cavo e il gancio
    gbox(P, 15.3, 15.7, 5.1, 5.65, -0.65, -0.35, RED, **n_)
    ring(P, (15.5, 4.85, -0.5), 0.2, 0.05, IRON, 'z', n=8, a0=-2.6, a1=1.6, **n_)
    for i in range(18):                                                            # la scaletta
        gbox(P, -2.35 + i * 0.045, -2.3 + i * 0.045, 0.8 + i * 0.38, 0.84 + i * 0.38, 1.9 - i * 0.03, 2.4 - i * 0.03, IRON, **n_)
    P.make('gru', r, col)


def merce():
    for v, name in enumerate(('casse', 'botti', 'sacchi', 'bancali')):
        r, col, P, rnd = start('merce-porto-' + name, 6210 + v, v * 6.0)
        def cassa(x, y, z, sx, sy, sz, a=0.0, c=WOOD_L):
            gbox(P, x - sx, x + sx, y, y + 2 * sy, z - sz, z + sz, c, rot=(0, a, 0))
            for s in (-1, 1):
                for q in (0.06, 2 * sy - 0.14):
                    gbox(P, x - sx - 0.02, x + sx + 0.02, y + q, y + q + 0.08, z + s * sz - 0.02, z + s * sz + 0.02, WOOD, rot=None if not a else (0, a, 0)) if not a else None
                    gbox(P, x + s * sx - 0.02, x + s * sx + 0.02, y + q, y + q + 0.08, z - sz, z + sz, WOOD) if not a else None
        if name == 'casse':
            cassa(0, 0, -0.75, 0.55, 0.5, 0.65)
            cassa(0.05, 0, 0.65, 0.6, 0.42, 0.6, c=WOOD)
            cassa(-0.05, 1.0, -0.7, 0.45, 0.36, 0.5, 0.2)
            gbox(P, 0.56, 0.58, 0.35, 0.65, -1.0, -0.5, RED, **n_)
            gcol('col_casse', -0.65, 0.65, 0, 1.0, -1.4, 1.25, r, col)
            gcol('col_sopra', -0.5, 0.45, 1.0, 1.7, -1.2, -0.2, r, col)
        elif name == 'botti':
            for z in (-0.95, 0.0, 0.95):
                botte(P, 0, 0.46, z, 0.45, 1.15, WOOD if z else WOOD_L, staves=12)
            for z in (-0.47, 0.48):
                botte(P, 0, 1.22, z, 0.45, 1.15, WOOD_L if z < 0 else WOOD, staves=12)
            for z in (-1.45, 1.45):
                gbox(P, -0.5, 0.5, 0, 0.16, z - 0.08, z + 0.08, WOOD_D)
            gcol('col_botti', -0.58, 0.58, 0, 0.95, -1.45, 1.45, r, col)
            gcol('col_botti2', -0.58, 0.58, 0.95, 1.65, -0.9, 0.9, r, col)
        elif name == 'sacchi':
            gbox(P, -0.6, 0.6, 0, 0.12, -1.1, 1.1, WOOD_D)
            for j in range(3):
                for i in range(4 - j):
                    for x in (-0.3, 0.3):
                        z = (i - (3 - j) / 2) * 0.55
                        ball(P, x + rnd.uniform(-0.03, 0.03), 0.28 + j * 0.27, z, 0.33, 0.17, 0.31, (0.72, 0.62, 0.44) if (i + j) % 2 else (0.64, 0.54, 0.38), seg=9, rings=5)
            gcol('col_sacchi', -0.62, 0.62, 0, 0.65, -1.1, 1.1, r, col)
            gcol('col_sacchi2', -0.55, 0.55, 0.65, 0.95, -0.6, 0.6, r, col)
        else:
            for j in range(6):
                y = j * 0.15
                a = rnd.uniform(-0.06, 0.06)
                for x in (-0.5, 0, 0.5):
                    gbox(P, x - 0.05, x + 0.05, y, y + 0.09, -0.6, 0.6, WOOD_D, rot=(0, a, 0))
                for q in range(5):
                    z = -0.5 + q * 0.25
                    gbox(P, -0.6, 0.6, y + 0.09, y + 0.12, z - 0.09, z + 0.09, WOOD_L if (q + j) % 3 else WOOD, rot=(0, a, 0))
            gcol('col_bancali', -0.62, 0.62, 0, 0.92, -0.62, 0.62, r, col)
        P.make('merce', r, col)


def reti():
    """la rete stesa ad asciugare fra tre pali, coi galleggianti; per terra il cesto"""
    r, col, P, rnd = start('reti-stese', 6220)
    for z in (-2.0, 0, 2.0):
        gcyl(P, 0, z, 0, 2.0, 0.06, WOOD_D, seg=6, r1=0.045)
        gcol(f'col_palo{int(z)}', -0.08, 0.08, 0, 2.0, z - 0.08, z + 0.08, r, col)
    sag = lambda z: 1.9 - 0.22 * (1 - ((abs(z) - 1.0) / 1.0) ** 2)
    N = (0.2, 0.42, 0.4)
    top = [(-2.0 + 4 * i / 16) for i in range(17)]
    line(P, [(0, sag(z), z) for z in top], 0.022, ROPE, 4, **n_)
    for i, z in enumerate(top):
        for s in (-1, 1):
            j = i + s * 5
            t = 1.0 if 0 <= j <= 16 else abs((0 if j < 0 else 16) - i) / 5
            z2 = top[max(0, min(16, j))]
            if t > 0:
                y0, y1 = sag(z), sag(z) + (0.45 - sag(z)) * t
                tube(P, (0.0, y0, z), (0.12 * t, y1, z2), 0.009, N, 3, **n_)
        if i % 2 == 0:
            ball(P, 0, sag(z) + 0.02, z, 0.06, 0.06, 0.08, (0.85, 0.5, 0.15) if i % 4 else WHITE, seg=6, rings=4)
    gcyl(P, 0.6, 0.9, 0, 0.4, 0.28, WOOD, seg=10, r1=0.36)
    ball(P, 0.6, 0.42, 0.9, 0.3, 0.14, 0.3, N, seg=8, rings=4)
    P.make('reti', r, col)


# ============================================================ i cortili
def razzo():
    """il razzo dei giardinetti: la gabbia da arrampicarsi, l'ogiva, le alette, lo scivolo"""
    r, col, P, _ = start('razzo-giochi', 6230)
    prof = [(0.3, 0.75), (1.4, 0.95), (2.6, 0.95), (3.6, 0.72), (4.4, 0.4)]
    for i in range(10):
        a = TAU * i / 10
        if abs(math.cos(a) - 1) < 0.1:
            continue                                                               # davanti si entra
        line(P, [(q * math.cos(a), y, q * math.sin(a)) for y, q in prof], 0.032, RED if i % 2 else YELLOW, 5, **n_)
    for y, q in prof + [(2.0, 0.96), (0.85, 0.86)]:
        ring(P, (0, y, 0), q, 0.03, BLUE, 'y', n=14, seg=4, **n_)
    gcyl(P, 0, 0, 1.36, 1.42, 0.92, WOOD_L, seg=12)
    gcyl(P, 0, 0, 4.4, 5.3, 0.4, RED, seg=12, r1=0.05, **n_)
    ball(P, 0, 5.34, 0, 0.09, 0.09, 0.09, YELLOW, seg=6, rings=4)
    for i in range(4):
        a = TAU * i / 4 + 0.78
        gbox(P, 0.7, 1.5, 0.0, 1.1, -0.04, 0.04, BLUE, rot=None, **n_) if False else None
        c, s = math.cos(a), math.sin(a)
        for y, q in ((0.05, 1.45), (0.35, 1.3), (0.65, 1.12), (0.95, 0.98)):
            tube(P, (0.75 * c, y + 0.15, 0.75 * s), (q * c, y, q * s), 0.05, BLUE, 5, **n_)
        tube(P, (1.45 * c, 0, 1.45 * s), (0.9 * c, 1.2, 0.9 * s), 0.05, BLUE, 5, **n_)
    A, B = (-0.8, 1.42, 0), (-3.0, 0.25, 0)                                         # lo scivolo, dietro
    ang = math.atan2(A[1] - B[1], A[0] - B[0])
    L = math.hypot(A[0] - B[0], A[1] - B[1])
    m = ((A[0] + B[0]) / 2, (A[1] + B[1]) / 2)
    gbox(P, m[0] - L / 2, m[0] + L / 2, m[1] - 0.02, m[1] + 0.02, -0.3, 0.3, STEEL, rot=(0, 0, ang), **n_)
    for s in (-1, 1):
        gbox(P, m[0] - L / 2, m[0] + L / 2, m[1], m[1] + 0.16, s * 0.3 - 0.02, s * 0.3 + 0.02, RED, rot=(0, 0, ang), **n_)
    tube(P, (-2.9, 0, 0), (-2.9, 0.3, 0), 0.05, IRON, 5, **n_)
    gcol('col_razzo', -0.8, 0.8, 0, 4.4, -0.8, 0.8, r, col)
    gcol('col_scivolo', -2.0, -0.8, 0, 0.9, -0.32, 0.32, r, col)
    P.make('razzo', r, col)


def giostra():
    r, col, P, _ = start('giostra-girevole', 6240)
    C = (RED, YELLOW, BLUE, GREEN_L, RED, YELLOW, BLUE, GREEN_L)
    gcyl(P, 0, 0, 0, 0.95, 0.06, IRON, seg=8, **n_)
    gcyl(P, 0, 0, 0.2, 0.26, 1.3, WOOD_L, seg=16)
    ring(P, (0, 0.24, 0), 1.31, 0.03, IRON, 'y', n=16, **n_)
    for i in range(4):
        a = TAU * i / 4
        c, s = math.cos(a), math.sin(a)
        line(P, [(1.2 * c, 0.26, 1.2 * s), (1.2 * c, 0.85, 1.2 * s), (0.05 * c, 0.92, 0.05 * s)], 0.028, C[i], 6, **n_)
        b = a + TAU / 8
        gbox(P, 0.8 * math.cos(b) - 0.13, 0.8 * math.cos(b) + 0.13, 0.48, 0.52, 0.8 * math.sin(b) - 0.38, 0.8 * math.sin(b) + 0.38, C[i], rot=(0, -b, 0), **n_)
        tube(P, (0.8 * math.cos(b), 0.26, 0.8 * math.sin(b)), (0.8 * math.cos(b), 0.5, 0.8 * math.sin(b)), 0.03, IRON, 5, **n_)
    gcol('col_giostra', -1.0, 1.0, 0, 0.55, -1.0, 1.0, r, col)
    P.make('giostra', r, col)


def bici(P, x0, z0, c, lean=0.12, basket=False):
    """una bicicletta lungo x, le ruote a x0 ± 0,52"""
    f = lambda x, y: (x0 + x, y, z0 + lean * y)
    R = 0.33
    for s in (-1, 1):
        pts = [f(s * 0.52 + R * math.cos(TAU * i / 14), R + 0.02 + R * math.sin(TAU * i / 14)) for i in range(15)]
        line(P, pts, 0.022, TYRE, 4, **n_)
        for i in range(6):
            tube(P, f(s * 0.52, R + 0.02), pts[i * 2], 0.005, STEEL, 3, **n_)
    a, b, s, h, w = f(-0.52, 0.35), f(-0.08, 0.3), f(-0.2, 0.78), f(0.36, 0.8), f(0.52, 0.35)
    for p, q in ((a, b), (a, s), (b, s), (b, h), (s, h), (h, w)):
        tube(P, p, q, 0.018, c, 5, **n_)
    tube(P, s, f(-0.22, 0.92), 0.014, STEEL, 5, **n_)
    ball(P, *f(-0.24, 0.95), 0.13, 0.04, 0.08, WOOD_D, seg=7, rings=4)
    top = f(0.33, 0.98)
    tube(P, h, top, 0.014, STEEL, 5, **n_)
    for q in (-1, 1):
        tube(P, top, (top[0] - 0.1, top[1] + 0.03, top[2] + q * 0.24), 0.013, STEEL, 5, **n_)
    gbox(P, x0 - 0.75, x0 - 0.4, 0.7, 0.72, z0 + 0.03, z0 + 0.14, IRON, **n_)
    if basket:
        gbox(P, x0 + 0.45, x0 + 0.72, 0.72, 0.94, z0 - 0.03, z0 + 0.25, ROPE)


def rastrelliera():
    r, col, P, _ = start('biciclette', 6250)
    for z in (-1.5, 1.5):
        gcyl(P, 0.55, z, 0, 0.6, 0.03, STEEL, seg=6, **n_)
    for y in (0.6, 0.12):
        tube(P, (0.55, y, -1.5), (0.55, y, 1.5), 0.025, STEEL, 6, **n_)
    for i, (z, c, l) in enumerate(((-1.1, (0.2, 0.36, 0.3), 0.1), (-0.5, RED, 0.14), (0.35, (0.25, 0.3, 0.5), -0.1), (1.05, (0.15, 0.15, 0.16), 0.12))):
        bici(P, 0.0, z, c, l, basket=i == 1)
    gcol('col_bici', -0.8, 0.75, 0, 0.95, -1.35, 1.35, r, col)
    P.make('biciclette', r, col)


def bacheca():
    r, col, P, rnd = start('bacheca-manifesti', 6260)
    for z in (-1.15, 1.15):
        gbox(P, -0.06, 0.06, 0, 2.2, z - 0.06, z + 0.06, BLUE, **n_)
    gbox(P, -0.05, 0.05, 0.75, 2.05, -1.1, 1.1, (0.75, 0.72, 0.62))
    for s in (-1, 1):
        gbox(P, -0.02 + s * 0.17 - 0.22, -0.02 + s * 0.17 + 0.22, 2.24, 2.28, -1.35, 1.35, RED, rot=(0, 0, -s * 0.45))
    paper = [((0.92, 0.88, 0.75), RED), ((0.8, 0.25, 0.2), WHITE), ((0.9, 0.9, 0.86), BLUE), ((0.93, 0.8, 0.35), IRON), ((0.85, 0.9, 0.85), GREEN)]
    for i, (y, z, w, h) in enumerate(((1.45, -0.75, 0.52, 0.62), (1.42, -0.1, 0.55, 0.75), (1.5, 0.62, 0.7, 0.5), (0.95, 0.55, 0.45, 0.32), (0.93, -0.72, 0.4, 0.28))):
        c, ink = paper[i]
        a = rnd.uniform(-0.05, 0.05)
        gbox(P, 0.05, 0.075, y - h / 2 + 0.05, y + h / 2 + 0.05, z - w / 2, z + w / 2, c, rot=(a, 0, 0), **n_)
        gbox(P, 0.07, 0.095, y + h * 0.22, y + h * 0.36, z - w * 0.36, z + w * 0.36, ink, rot=(a, 0, 0), **n_)
        for q in range(3):
            yy = y + h * (0.06 - q * 0.14)
            gbox(P, 0.07, 0.095, yy, yy + h * 0.05, z - w * 0.34, z + w * (0.34 - 0.12 * (q == 2)), tuple(v * 0.5 for v in c), rot=(a, 0, 0), **n_)
    gcol('col_bacheca', -0.1, 0.1, 0, 2.3, -1.2, 1.2, r, col)
    P.make('bacheca', r, col)


def staccionata():
    """due metri di staccionata bassa lungo z, davanti alle case; la variante col cancelletto"""
    for v, name in enumerate(('dritta', 'cancelletto')):
        r, col, P, rnd = start('staccionata-bassa-' + name, 6270 + v, v * 4.0)
        V = fk.Part(6275 + v)
        N1, N2 = (0.62, 0.62, 0.62), (0.54, 0.54, 0.54)
        if name == 'dritta':
            for y in (0.28, 0.68):
                gbox(V, -0.05, -0.01, y, y + 0.07, -1.0, 1.0, N2)
            for i in range(11):
                z = -0.91 + i * 0.182
                h = 0.92 + rnd.uniform(-0.02, 0.02)
                gbox(V, -0.01, 0.02, 0.08, h, z - 0.045, z + 0.045, N1 if i % 3 else N2)
                gbox(V, -0.01, 0.02, h - 0.032, h + 0.032, z - 0.032, z + 0.032, N1 if i % 3 else N2, rot=(0.785, 0, 0))
            gcol('col_staccionata', -0.06, 0.05, 0, 0.98, -1.0, 1.0, r, col)
        else:
            for s in (-1, 1):
                gbox(P, -0.07, 0.07, 0, 1.25, s * 0.95 - 0.06, s * 0.95 + 0.06, WOOD_D)
                ball(P, 0, 1.3, s * 0.95, 0.08, 0.08, 0.08, WHITE, seg=8, rings=5)
                gcol(f'col_palo{s}', -0.07, 0.07, 0, 1.25, s * 0.95 - 0.07, s * 0.95 + 0.07, r, col)
            # aperto verso il giardino (-x)
            for y in (0.3, 0.7):
                gbox(V, -1.6, -0.02, y, y + 0.07, -0.9, -0.86, N2, **n_)
            for i in range(8):
                x = -0.12 - i * 0.2
                gbox(V, x - 0.05, x + 0.05, 0.08, 0.86 + 0.12 * math.sin(math.pi * i / 7), -0.86, -0.83, N1)
        if len(P.bm.faces):
            P.make('pali', r, col)
        V.make('colore_vernice', r, col)


def pullmino():
    r, col, P, _ = start('pullmino-fabbrica', 6280)
    C, B = (0.86, 0.84, 0.76), (0.55, 0.16, 0.2)
    L, W = 2.45, 0.95
    gbox(P, -L, L, 0.38, 1.05, -W, W, C, **n_)
    gbox(P, -L - 0.01, L + 0.01, 0.72, 0.92, -W - 0.012, W + 0.012, B, **n_)          # la fascia color vino
    gbox(P, -L, L - 0.25, 1.05, 1.95, -W + 0.03, W - 0.03, C, taper=0.08, **n_)
    gbox(P, -L + 0.12, L - 0.45, 1.93, 2.02, -W + 0.14, W - 0.14, WHITE, **n_)
    gbox(P, L - 0.36, L - 0.2, 1.1, 1.84, -W + 0.12, W - 0.12, GLASS, rot=(0, 0, 0.14), **n_)
    gbox(P, -L - 0.005, -L + 0.12, 1.2, 1.78, -W + 0.22, W - 0.22, GLASS, **n_)
    for s in (-1, 1):
        for x0, x1 in ((-2.15, -1.3), (-1.2, -0.35), (-0.25, 0.6), (0.75, 1.65)):
            gbox(P, x0, x1, 1.18, 1.76, s * (W - 0.05) - 0.03, s * (W - 0.05) + 0.03, GLASS, rot=(-s * 0.08, 0, 0), **n_)
        for x in (-1.5, 1.45):
            tube(P, (x, 0.34, s * (W - 0.2)), (x, 0.34, s * (W + 0.02)), 0.34, TYRE, 14, **n_)
            tube(P, (x, 0.34, s * W), (x, 0.34, s * (W + 0.035)), 0.17, STEEL, 10, **n_)
        for x in (0.68, 1.72):
            gbox(P, x - 0.008, x + 0.008, 0.45, 1.8, s * W - 0.016, s * W + 0.016, (0.4, 0.38, 0.35), **n_)
        ball(P, L, 0.82, s * 0.66, 0.05, 0.14, 0.14, (0.95, 0.93, 0.8), seg=10, rings=6)
        gbox(P, L - 0.01, L + 0.03, 0.55, 0.63, s * 0.7 - 0.12, s * 0.7 + 0.12, (0.9, 0.5, 0.15), **n_)
        gbox(P, -L - 0.03, -L + 0.01, 0.75, 0.98, s * 0.8 - 0.07, s * 0.8 + 0.07, RED, **n_)
        gbox(P, 1.75, 1.85, 1.35, 1.6, s * (W + 0.14) - 0.06, s * (W + 0.14) + 0.06, IRON, **n_)
    for x in (-L - 0.06, L + 0.06):
        gbox(P, x - 0.06, x + 0.06, 0.36, 0.5, -W, W, STEEL, **n_)
    gbox(P, L, L + 0.03, 0.62, 0.68, -0.4, 0.4, IRON, **n_)
    S.text('scritta', 'COMBINAT NAVI', 0.2, r, col, WHITE, S.Matrix.Translation((0.2, 0.75, W + 0.014)))
    S.text('scritta2', 'COMBINAT NAVI', 0.2, r, col, WHITE, S.Matrix.Translation((0.2, 0.75, -W - 0.014)) @ S.Matrix.Rotation(math.pi, 4, 'Y'))
    gcol('col_cassa', -L, L, 0.2, 2.0, -W, W, r, col)
    P.make('pullmino', r, col)


ASSETS = {
    'monumento-operaio': monumento, 'fontana-navi': fontana, 'lampione-piazza': lampione, 'chiosco-botte': chiosco,
    'tavolino-ombrellone': tavolino, 'aiuola-rose': aiuola, 'fioriera-cemento': fioriera, 'balaustra': balaustra,
    'stele-navi': stele, 'gru-porto': gru, 'merce-porto': merce, 'reti-stese': reti, 'razzo-giochi': razzo,
    'giostra-girevole': giostra, 'biciclette': rastrelliera, 'bacheca-manifesti': bacheca,
    'staccionata-bassa': staccionata, 'pullmino-fabbrica': pullmino,
}


def run(base, only=None):
    import vk
    return vk.run_assets(ASSETS, base, only)
