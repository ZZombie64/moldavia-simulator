# L'arredo del quartiere, metà est (22 dicembre): il busto del poeta e i pennoni davanti alla casa della cultura, la
# gru, la baracca, i tubi e la bobina del cantiere fermo, la macchina senza ruote sui mattoni, la tribunetta e gli
# attrezzi ginnici della scuola, il vecchio autobus dove abita il guardiano.
# Coordinate del gioco (x avanti, y su, z), davanti +x, origine a terra. Le basi scendono un poco sottoterra: il prato
# non è piano. Si lancia: quartiere_est.run(cartella blender/, [id...]).
import math, random, builtins
import bmesh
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
BRONZE_L = (0.38, 0.48, 0.39)
IRON = (0.14, 0.15, 0.16)
STEEL = (0.55, 0.56, 0.57)
RUST = (0.46, 0.27, 0.16)
WOOD = (0.5, 0.35, 0.2)
WOOD_L = (0.64, 0.48, 0.3)
WOOD_D = (0.33, 0.22, 0.13)
WHITE = (0.9, 0.89, 0.84)
RED = (0.72, 0.16, 0.12)
YELLOW = (0.88, 0.7, 0.2)
BLUE = (0.18, 0.36, 0.62)
GREEN = (0.24, 0.42, 0.18)
GREEN_L = (0.36, 0.54, 0.24)
BRICK = (0.6, 0.3, 0.22)
TYRE = (0.09, 0.09, 0.1)
GLASS = (0.2, 0.27, 0.33)
n_ = dict(dirt=False)


def tube(P, a, b, r, c, seg=8, r1=None, **kw):
    S.gtube(P, a, b, r, c, seg=seg, r1=r if r1 is None else r1, **kw)


def line(P, pts, r, c, seg=6, **kw):
    for a, b in zip(pts, pts[1:]):
        tube(P, a, b, r, c, seg, **kw)


def start(aid, seed=7, x=0.0):
    r, col = fk.root(aid, x)
    return r, col, fk.Part(seed), random.Random(seed)


def prof(P, pts, z0, z1, c, z2=None, z3=None, **kw):
    """un profilo x-y tirato lungo z da z0 a z1; z2, z3: per ogni punto, quanto rientra il fianco"""
    n = len(pts)
    ins = z2 or [0] * n
    v = [(x, -(z0 + i), y) for (x, y), i in zip(pts, ins)] + [(x, -(z1 - i), y) for (x, y), i in zip(pts, ins)]
    f = [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1))] + [(i, i + n, (i + 1) % n + n, (i + 1) % n) for i in range(n)]
    before = set(P.bm.faces)
    P._add(v, f, c, **kw)
    bmesh.ops.recalc_face_normals(P.bm, faces=[q for q in P.bm.faces if q not in before])


def arch(P, x, y, R, z, s, c=(0.07, 0.07, 0.07)):
    """il passaruota vuoto: mezzo disco scuro sul fianco (s = da che parte), dal bordo di sotto in su"""
    pts = [(x + R * math.cos(math.pi * i / 8), y + R * math.sin(math.pi * i / 8)) for i in range(9)]
    prof(P, pts, min(z, z - s * 0.12), max(z, z - s * 0.12), c, **n_)


def pipe(P, x, y, z0, z1, R, t, c, seg=14):
    """un tubo cavo coricato lungo z: fuori, dentro e i due anelli in testa"""
    v, f = [], []
    for z in (z0, z1):
        for q in (R, R - t):
            for i in range(seg):
                a = TAU * i / seg
                v.append((x + q * math.cos(a), -z, y + q * math.sin(a)))
    for i in range(seg):
        j = (i + 1) % seg
        A, B, C, D = 0, seg, 2 * seg, 3 * seg
        f += [(A + i, C + i, C + j, A + j), (B + j, D + j, D + i, B + i), (A + j, B + j, B + i, A + i), (C + i, D + i, D + j, C + j)]
    P._add(v, f, c, **n_)


# ============================================================ davanti alla casa della cultura
def busto():
    """il poeta: capelli al vento, sciarpa, una foglia di vite in mano; in testa il solito piccione"""
    r, col, P, _ = start('busto-poeta', 7100)
    for i, (h, w) in enumerate(((0.16, 1.5), (0.32, 1.15))):
        gbox(P, -w, w, h - 0.4, h, -w, w, GRANITE if i else GRANITE_L)
        gcol(f'col_gradino{i}', -w, w, 0, h, -w, w, r, col)
    gbox(P, -0.6, 0.6, 0.32, 0.55, -0.6, 0.6, GRANITE)
    gbox(P, -0.46, 0.46, 0.55, 2.2, -0.46, 0.46, GRANITE_L, taper=0.1)
    gbox(P, -0.52, 0.52, 2.2, 2.34, -0.52, 0.52, GRANITE)
    gcol('col_piedistallo', -0.6, 0.6, 0.3, 3.6, -0.6, 0.6, r, col)
    gbox(P, 0.42, 0.455, 1.3, 1.85, -0.34, 0.34, BRONZE, **n_)
    S.text('targa', 'POETULUI', 0.13, r, col, (0.88, 0.74, 0.38), S.face_x(0.46, 1.62, 0))
    S.text('targa2', 'satul recunoscător', 0.075, r, col, (0.88, 0.74, 0.38), S.face_x(0.46, 1.42, 0))
    # i garofani lasciati sul gradino, coi gambi legati
    for i in range(5):
        z = -0.2 + i * 0.09
        tube(P, (0.68, 0.35, 0.02), (1.0, 0.36 + 0.02 * (i % 2), z), 0.012, GREEN, 4, **n_)
        ball(P, 1.03, 0.38, z, 0.045, 0.04, 0.045, RED, seg=6, rings=3)
    y = 2.34
    gbox(P, -0.17, 0.17, y, y + 0.38, -0.25, 0.25, BRONZE, taper=-0.6)                    # la giacca, le spalle
    ball(P, 0, y + 0.4, 0, 0.29, 0.2, 0.52, BRONZE, seg=12, rings=6)
    for s in (-1, 1):
        line(P, [(0.21, y + 0.06, s * 0.04), (0.3, y + 0.36, s * 0.13), (0.2, y + 0.6, s * 0.17)], 0.045, BRONZE_L, 5)  # i risvolti
        ball(P, 0.235, y + 1.025, s * 0.085, 0.045, 0.035, 0.045, (0.13, 0.18, 0.15), seg=6, rings=4)  # gli occhi
    tube(P, (0.02, y + 0.5, 0), (0.05, y + 0.8, 0), 0.15, BRONZE_L, 9)
    for q in range(7):                                                                   # la sciarpa
        a = TAU * q / 7
        ball(P, 0.05 + 0.16 * math.cos(a), y + 0.62 + 0.02 * (q % 2), 0.18 * math.sin(a), 0.09, 0.075, 0.09, BRONZE, seg=6, rings=4)
    ball(P, 0.07, y + 0.98, 0, 0.22, 0.27, 0.19, BRONZE_L, seg=12, rings=8)
    tube(P, (0.26, y + 1.06, 0), (0.33, y + 0.93, 0), 0.03, BRONZE_L, 5, 0.05)             # il naso
    for s in (-1, 1):
        ball(P, 0.24, y + 1.08, s * 0.085, 0.05, 0.022, 0.06, BRONZE, seg=6, rings=3)     # le sopracciglia
        ball(P, 0.255, y + 0.885, s * 0.06, 0.04, 0.026, 0.075, BRONZE, seg=6, rings=3)   # i baffi
    for i, (dx, dy, dz, q) in enumerate(((-0.05, 1.2, 0, 0.17), (-0.14, 1.08, 0.1, 0.15), (-0.14, 1.08, -0.1, 0.15), (-0.16, 0.92, 0, 0.16),
                                         (0.1, 1.23, 0.07, 0.1), (-0.02, 1.02, 0.19, 0.1), (-0.02, 1.02, -0.18, 0.1), (-0.3, 1.18, 0.06, 0.09), (-0.33, 1.02, -0.05, 0.08))):
        ball(P, dx, y + dy, dz, q * 1.1, q, q, BRONZE, seg=7, rings=4)                    # i capelli al vento
    # il piccione, e quello che lascia
    PG = (0.5, 0.52, 0.56)
    ball(P, -0.02, y + 1.42, 0, 0.13, 0.075, 0.075, PG, seg=8, rings=5)
    ball(P, 0.1, y + 1.52, 0, 0.045, 0.05, 0.045, (0.34, 0.42, 0.4), seg=6, rings=4)
    tube(P, (0.13, y + 1.52, 0), (0.18, y + 1.51, 0), 0.012, YELLOW, 4, 0.004, **n_)
    gbox(P, -0.24, -0.1, y + 1.41, y + 1.435, -0.04, 0.04, (0.3, 0.31, 0.35), **n_)
    for x, yy, z, h in ((0.18, 1.14, 0.09, 0.1), (0.12, 0.5, 0.36, 0.1), (0.24, 0.42, -0.3, 0.09)):
        ball(P, x, y + yy, z, 0.05, h, 0.035, WHITE, seg=6, rings=3)
    P.make('busto', r, col)


def pennoni():
    """tre pennoni in fila lungo z: due bandiere e quello di mezzo con la corda e basta"""
    r, col, P, rnd = start('pennoni', 7110)
    gbox(P, -0.45, 0.45, -0.25, 0.28, -2.7, 2.7, CONC)
    gbox(P, -0.32, 0.32, 0.28, 0.36, -2.55, 2.55, CONC_D)
    gcol('col_base', -0.45, 0.45, 0, 0.36, -2.7, 2.7, r, col)

    def flag(z, y, stripes, L=1.75, H=1.05):
        n = 7
        pts = []
        for i in range(n + 1):
            t = i / n
            pts.append((0.06 + L * t * 0.62, z + 0.05 + L * t * 0.62 + 0.13 * math.sin(t * 7), y - 0.42 * t * t))
        for i in range(n):
            a, b = pts[i], pts[i + 1]
            c = stripes[min(len(stripes) - 1, i * len(stripes) // n)]
            for s in (0, 1):
                o = 0.012 if s else -0.012
                v = [(a[0] + o, -a[1], a[2] - H), (b[0] + o, -b[1], b[2] - H), (b[0] + o, -b[1], b[2]), (a[0] + o, -a[1], a[2])]
                P._add(v, [(0, 1, 2, 3) if s else (3, 2, 1, 0)], c, **n_)

    for i, z in enumerate((-2.0, 0.0, 2.0)):
        tube(P, (0, 0.3, z), (0.05 * (i - 1), 6.9, z + 0.06 * (i % 2)), 0.055, WHITE if i != 1 else (0.72, 0.71, 0.66), 7, 0.035, **n_)
        ball(P, 0.05 * (i - 1), 6.95, z + 0.06 * (i % 2), 0.09, 0.09, 0.09, YELLOW, seg=7, rings=5)
        gbox(P, -0.1, 0.1, 0.34, 0.5, z - 0.1, z + 0.1, IRON, **n_)
        tube(P, (0.09, 1.2, z), (0.05 * (i - 1) + 0.05, 6.8, z + 0.02), 0.01, (0.75, 0.72, 0.62), 3, **n_)
        gcol(f'col_palo{i}', -0.09, 0.09, 0.3, 4, z - 0.09, z + 0.09, r, col)
    flag(-2.0, 6.75, ((0.14, 0.26, 0.6), (0.92, 0.76, 0.16), (0.76, 0.14, 0.14)))
    flag(2.0, 5.7, ((0.55, 0.16, 0.2), (0.88, 0.85, 0.74), (0.55, 0.16, 0.2)))           # quella del coro, a mezz'asta per la carrucola
    line(P, [(0.06, 1.25, 0.0), (0.2, 0.9, 0.12), (0.1, 0.62, 0.2), (0.22, 0.42, 0.05)], 0.014, (0.75, 0.72, 0.62), 4, **n_)
    P.make('pennoni', r, col)


# ============================================================ il cantiere fermo
def lattice(P, f, n, w, r, c, seg=4):
    """un traliccio quadrato: f(t, a, b) porta t 0..1 e i due scarti nel mondo"""
    for a in (-w, w):
        for b in (-w, w):
            tube(P, f(0, a, b), f(1, a, b), r, c, seg + 1, **n_)
    for i in range(n):
        t, u = i / n, (i + 1) / n
        s = 1 if i % 2 else -1
        for k in (-w, w):
            tube(P, f(t, s * w, k), f(u, -s * w, k), r * 0.55, c, 3, **n_)
            tube(P, f(t, k, -s * w), f(u, k, s * w), r * 0.55, c, 3, **n_)


def gru():
    """la gru a torre ferma dall'89: braccio verso +x, il gancio che pende, un nido di cicogna in cima"""
    r, col, P, rnd = start('gru-cantiere', 7120)
    Y, YD = (0.8, 0.58, 0.16), (0.56, 0.36, 0.14)
    for s in (-1, 1):
        gbox(P, -2.0, 2.0, -0.3, 0.22, s * 1.5 - 0.22, s * 1.5 + 0.22, IRON)
        gbox(P, s * 1.5 - 0.22, s * 1.5 + 0.22, 0.2, 0.5, -1.9, 1.9, YD)
    for i, (x, z) in enumerate(((-1.3, -1.25), (-1.3, 1.25), (1.3, -1.25), (1.3, 1.25))):   # le zavorre
        gbox(P, x - 0.55, x + 0.55, 0.5, 1.15, z - 0.5, z + 0.5, CONC if i % 3 else CONC_D, jitter=0.02)
    gcol('col_base', -2.0, 2.0, 0, 1.2, -1.95, 1.95, r, col)
    gcol('col_torre', -0.7, 0.7, 1.0, 17, -0.7, 0.7, r, col)
    lattice(P, lambda t, a, b: (a, 0.5 + 17.0 * t, b), 11, 0.62, 0.075, Y)
    for i in range(22):                                                                 # la scaletta
        gbox(P, -0.7, -0.66, 0.9 + i * 0.72, 0.94 + i * 0.72, -0.22, 0.22, IRON, **n_)
    gbox(P, -0.95, 0.95, 17.5, 17.8, -0.95, 0.95, YD, **n_)
    gcyl(P, 0, 0, 17.8, 18.1, 0.7, IRON, seg=10, **n_)
    gbox(P, 0.3, 1.7, 18.1, 19.7, 0.75, 2.0, Y, **n_)                                     # la cabina, un vetro rotto
    gbox(P, 1.68, 1.74, 18.6, 19.5, 0.85, 1.9, GLASS, **n_)
    gbox(P, 0.5, 1.5, 18.7, 19.5, 1.98, 2.04, GLASS, **n_)
    gbox(P, 0.25, 1.75, 19.7, 19.8, 0.7, 2.05, YD, **n_)
    lattice(P, lambda t, a, b: (0.0 + a * (1 - 0.75 * t), 18.1 + 4.6 * t, b * (1 - 0.75 * t)), 3, 0.6, 0.065, Y)
    lattice(P, lambda t, a, b: (0.6 + 15.4 * t, 18.7 + a * (1 - 0.35 * t), b * (1 - 0.35 * t)), 13, 0.45, 0.05, Y)
    lattice(P, lambda t, a, b: (-0.6 - 6.0 * t, 18.7 + a, b), 5, 0.45, 0.05, Y)
    for i in range(3):
        gbox(P, -6.5 + i * 0.75, -5.85 + i * 0.75, 16.9, 18.9, -0.55, 0.55, CONC if i % 2 else CONC_D)
    S.text('anno', '1989', 0.7, r, col, (0.75, 0.2, 0.15), S.Matrix.Translation((-5.4, 17.6, 0.565)), extrude=0.01)
    for a, b in (((0, 22.6, 0), (9.5, 19.2, 0)), ((0, 22.6, 0), (15.2, 19.1, 0)), ((0, 22.6, 0), (-6.0, 19.2, 0))):
        tube(P, a, b, 0.035, IRON, 4, **n_)
    gbox(P, 10.6, 11.5, 18.0, 18.25, -0.5, 0.5, RUST, **n_)                                # il carrello, il gancio
    for s in (-0.18, 0.18):
        tube(P, (11.05, 18.0, s), (11.05, 11.4, s * 0.6), 0.02, IRON, 3, **n_)
    gbox(P, 10.9, 11.2, 10.9, 11.45, -0.2, 0.2, YD, **n_)
    line(P, [(11.05, 10.95, 0), (11.05, 10.6, 0), (11.2, 10.42, 0), (11.33, 10.58, 0)], 0.045, IRON, 5, **n_)
    # il nido
    for i in range(22):
        a = TAU * i / 22 + rnd.uniform(-0.2, 0.2)
        q = 0.42 + 0.1 * (i % 3)
        tube(P, (q * math.cos(a), 22.75 + 0.1 * (i % 3), q * math.sin(a)), (q * math.cos(a + 1.3), 22.8 + 0.12 * (i % 2), q * math.sin(a + 1.3)), 0.035, WOOD_D if i % 2 else WOOD, 3, **n_)
    gcyl(P, 0, 0, 22.7, 22.85, 0.5, WOOD_D, seg=9, **n_)
    P.make('gru', r, col)


def baracca():
    """il vagoncino degli operai: ruote sgonfie, scaletta, la stufa col tubo, la tenda a fiori"""
    r, col, P, rnd = start('baracca-cantiere', 7130)
    G1, G2 = (0.38, 0.52, 0.5), (0.31, 0.43, 0.42)
    L, W = 2.7, 1.15                                                                     # lungo z, la porta su +x
    for z in (-1.8, 1.8):
        gbox(P, -W + 0.1, W - 0.1, 0.35, 0.5, z - 0.07, z + 0.07, IRON, **n_)
        for s in (-1, 1):
            tube(P, (s * (W - 0.32), 0.3, z), (s * (W - 0.08), 0.3, z), 0.36, TYRE, 11, **n_)
            tube(P, (s * (W - 0.1), 0.3, z), (s * (W - 0.05), 0.3, z), 0.17, RUST, 8, **n_)
    gbox(P, -W, W, 0.5, 0.66, -L, L, IRON, **n_)
    gbox(P, -W, W, 0.66, 2.55, -L, L, G1, **n_)
    n = 15
    for i in range(n):                                                                  # le assi
        z = -L + (i + 0.5) * 2 * L / n
        for s in (-1, 1):
            if s > 0 and 0.5 < z < 1.65:
                continue
            gbox(P, s * W - 0.02, s * W + 0.02, 0.62 + rnd.uniform(-0.04, 0.03), 2.5, z - 0.15, z + 0.15, G2 if i % 2 else G1, **n_)
    prof(P, [(-W - 0.14, 2.5), (W + 0.14, 2.5), (W * 0.72, 2.84), (0, 2.98), (-W * 0.72, 2.84)], -L - 0.12, L + 0.12, (0.4, 0.36, 0.34), **n_)
    gbox(P, W * 0.3, W * 0.95, 2.76, 2.84, -1.6, -0.6, RUST, rot=(0, 0, -0.38), **n_)        # la toppa
    # la porta, socchiusa storta, e la scaletta
    gbox(P, W - 0.02, W + 0.04, 0.68, 2.36, 0.62, 1.5, (0.1, 0.09, 0.08), **n_)
    gbox(P, W + 0.02, W + 0.07, 0.68, 2.34, 0.66, 1.48, (0.55, 0.3, 0.2), rot=(0.02, 0.1, 0), **n_)
    ball(P, W + 0.13, 1.5, 0.76, 0.03, 0.03, 0.03, STEEL, seg=6, rings=3)
    for i in range(2):
        gbox(P, W, W + 0.32 + 0.3 * (1 - i), 0.0 + i * 0.3 - 0.12 * (1 - i), 0.22 + i * 0.24, 0.62, 1.5, WOOD if i else WOOD_D)
    gcol('col_scalino', W, W + 0.62, 0, 0.22, 0.62, 1.5, r, col)
    gcol('col_scalino2', W, W + 0.32, 0, 0.46, 0.62, 1.5, r, col)
    # la finestra con la tenda e il vaso
    gbox(P, W, W + 0.05, 1.3, 2.1, -1.5, -0.3, WHITE, **n_)
    gbox(P, W + 0.03, W + 0.07, 1.37, 2.03, -1.43, -0.37, GLASS, **n_)
    gbox(P, W + 0.05, W + 0.085, 1.37, 2.03, -1.43, -1.05, (0.8, 0.5, 0.42), **n_)
    gbox(P, W + 0.05, W + 0.085, 1.37, 2.03, -0.6, -0.37, (0.8, 0.5, 0.42), **n_)
    gbox(P, W, W + 0.2, 1.24, 1.3, -1.55, -0.25, WOOD_L, **n_)
    gcyl(P, W + 0.13, -0.75, 1.3, 1.44, 0.07, BRICK, seg=7, **n_)
    ball(P, W + 0.13, 1.54, -0.75, 0.11, 0.12, 0.11, GREEN_L, seg=6, rings=4)
    S.text('sigla', 'SMC-7', 0.36, r, col, WHITE, S.face_x(W + 0.03, 0.82, -0.9))
    # la stufa: il tubo esce dal fianco e sale
    line(P, [(-0.3, 1.9, -L + 0.05), (-0.3, 1.95, -L - 0.3), (-0.3, 3.4, -L - 0.34)], 0.075, RUST, 7, **n_)
    gcyl(P, -0.3, -L - 0.34, 3.42, 3.56, 0.15, RUST, seg=8, r1=0.03, **n_)
    tube(P, (0, 0.45, L), (0, 0.12, L + 1.1), 0.05, IRON, 5, **n_)                        # il timone
    gbox(P, -0.25, 0.25, -0.1, 0.12, L + 0.9, L + 1.25, BRICK)
    # il casco appeso e il secchio
    ball(P, W + 0.08, 1.95, 1.85, 0.08, 0.1, 0.14, (0.88, 0.5, 0.14), seg=8, rings=4)
    gcyl(P, W + 0.35, 2.1, 0, 0.3, 0.13, STEEL, seg=8, r1=0.17)
    gcol('col_baracca', -W, W, 0, 2.9, -L, L, r, col)
    P.make('baracca', r, col)


def materiali():
    # i tubi di cemento: tre sotto e due sopra, uno è la tana di qualcuno
    r, col, P, _ = start('materiali-cantiere-tubi', 7140)
    R = 0.62
    for i, (x, y, dz) in enumerate(((-1.28, R, 0.05), (0, R, -0.08), (1.28, R, 0.0), (-0.64, R + 1.1, 0.1), (0.64, R + 1.1, -0.18))):
        c = (CONC, CONC_D, (0.58, 0.57, 0.53))[i % 3]
        pipe(P, x, y, -1.3 + dz, 1.3 + dz, R, 0.1, c)
        pipe(P, x, y, 1.12 + dz, 1.34 + dz, R + 0.045, 0.1, c)                            # il bicchiere
    for s in (-1, 1):
        gbox(P, s * 1.95 - 0.16, s * 1.95 + 0.16, -0.05, 0.28, -0.5, 0.0, WOOD_D, rot=(0, 0, s * 0.5))
    gbox(P, -0.4, 0.4, 0.16, 0.3, -1.1, 0.9, (0.62, 0.5, 0.42), **n_)                      # il materasso, il cuscino
    ball(P, 0, 0.36, 0.75, 0.26, 0.09, 0.16, (0.75, 0.72, 0.64), seg=8, rings=4)
    gcyl(P, 0.32, 1.05, 0.22, 0.46, 0.04, (0.2, 0.42, 0.24), seg=6, **n_)
    gcol('col_sotto', -1.9, 1.9, 0, 1.24, -1.35, 1.35, r, col)
    gcol('col_sopra', -1.2, 1.2, 1.2, 2.3, -1.3, 1.35, r, col)
    P.make('tubi', r, col)
    # la bobina coricata a fare da tavolo: carte, bottiglia, cetriolo; due cassette per sedersi
    r, col, P, rnd = start('materiali-cantiere-bobina', 7141, 6.0)
    for y in (0.0, 0.68):
        gcyl(P, 0, 0, y, y + 0.09, 0.82, WOOD_L if y else WOOD, seg=16)
        for i in range(5):
            z = -0.62 + i * 0.31
            h = math.sqrt(0.8 ** 2 - z * z)
            if y:
                gbox(P, -h, h, 0.768, 0.776, z - 0.008, z + 0.008, WOOD_D, **n_)
    gcyl(P, 0, 0, 0.09, 0.68, 0.36, WOOD_D, seg=10)
    for i in range(4):
        gcyl(P, 0, 0, 0.12 + i * 0.09, 0.19 + i * 0.09, 0.42 - 0.02 * (i % 2), IRON, seg=10, **n_)
    line(P, [(0.4, 0.42, 0.1), (0.7, 0.2, 0.5), (1.05, 0.04, 0.55), (1.3, 0.03, 0.25)], 0.035, IRON, 5, **n_)
    gcyl(P, 0.15, 0.1, 0.77, 0.98, 0.04, (0.62, 0.72, 0.68), seg=7, **n_)
    gcyl(P, 0.15, 0.1, 0.98, 1.08, 0.016, (0.62, 0.72, 0.68), seg=5, **n_)
    for x, z in ((0.4, -0.1), (-0.2, 0.42), (-0.42, -0.2)):
        gcyl(P, x, z, 0.77, 0.85, 0.032, (0.75, 0.8, 0.78), seg=6, **n_)
    for i in range(6):
        a = rnd.uniform(0, 3)
        x, z = rnd.uniform(-0.3, 0.3), rnd.uniform(-0.4, 0.2)
        gbox(P, x - 0.04, x + 0.04, 0.775 + i * 0.002, 0.781 + i * 0.002, z - 0.06, z + 0.06, WHITE if i % 3 else RED, rot=(0, a, 0), **n_)
    gbox(P, -0.12, 0.12, 0.77, 0.782, -0.62, -0.42, (0.85, 0.82, 0.72), **n_)
    ball(P, 0, 0.8, -0.52, 0.09, 0.025, 0.028, GREEN_L, seg=6, rings=4)
    for x, z, a in ((1.15, -0.45, 0.4), (-1.05, 0.5, -0.5)):
        for i in range(3):
            gbox(P, x - 0.2, x + 0.2, 0.02 + i * 0.13, 0.12 + i * 0.13, z - 0.27, z + 0.27, WOOD_L if i % 2 else WOOD, rot=(0, a, 0))
        gcol(f'col_cassetta{int(x > 0)}', x - 0.22, x + 0.22, 0, 0.38, z - 0.26, z + 0.26, r, col)
    gcol('col_bobina', -0.7, 0.7, 0, 0.78, -0.7, 0.7, r, col)
    P.make('bobina', r, col)


# ============================================================ i parcheggi
def macchina():
    """la macchina che il signor Vasile ripara dal 1987: niente ruote, quattro pile di mattoni, il cofano su"""
    r, col, P, rnd = start('macchina-mattoni', 7150)
    C, CD = (0.62, 0.5, 0.26), (0.5, 0.4, 0.22)
    W = 0.78
    k = 0.3                                                                              # quanto sta su
    for sx in (-1.25, 1.2):
        for s in (-1, 1):
            for i in range(4):
                a = rnd.uniform(-0.15, 0.15) + (math.pi / 2 if i % 2 else 0)
                gbox(P, sx - 0.17, sx + 0.17, i * 0.115 - (0.1 if i == 0 else 0), i * 0.115 + 0.108, s * 0.55 - 0.13, s * 0.55 + 0.13, BRICK if (i + s) % 3 else (0.68, 0.4, 0.3), rot=(0, a, 0))
    body = [(-2.02, 0.2), (2.0, 0.2), (2.06, 0.42), (2.02, 0.62), (0.95, 0.7), (-1.2, 0.72), (-2.0, 0.68), (-2.08, 0.45)]
    prof(P, [(x, y + k) for x, y in body], -W, W, C, z2=[0.06, 0.06, 0, 0.05, 0.04, 0.04, 0.05, 0], **n_)
    cab = [(0.98, 0.68), (0.42, 1.18), (-0.82, 1.2), (-1.32, 0.7)]
    prof(P, [(x, y + k) for x, y in cab], -W, W, C, z2=[0.06, 0.17, 0.17, 0.06], **n_)
    # i passaruota vuoti, coi mozzi arrugginiti
    for sx in (-1.25, 1.2):
        for s in (-1, 1):
            arch(P, sx, 0.2 + k, 0.4, s * (W + 0.012), s)
            tube(P, (sx, 0.3 + k, s * (W - 0.1)), (sx, 0.3 + k, s * (W + 0.05)), 0.12, RUST, 8, **n_)
    # i vetri: davanti, dietro, ai lati; dietro a sinistra il cartone
    gbox(P, 0.64, 0.68, 0.74 + k, 1.16 + k, -0.56, 0.56, GLASS, rot=(0, 0, 0.84), **n_)
    gbox(P, -1.1, -1.06, 0.76 + k, 1.17 + k, -0.54, 0.54, GLASS, rot=(0, 0, -0.78), **n_)
    for s in (-1, 1):
        for q, (x0, x1) in enumerate(((-0.17, 0.47), (-0.85, -0.25))):
            gbox(P, x0, x1, 0.79 + k, 1.11 + k, s * 0.7 - 0.015, s * 0.7 + 0.015, (0.62, 0.5, 0.34) if s < 0 and q else GLASS, rot=(-s * 0.22, 0, 0), **n_)
        gbox(P, -0.215, -0.205, 0.3 + k, 1.1 + k, s * W - 0.012, s * W + 0.01, CD, **n_)
        gbox(P, 0.0, 0.14, 0.6 + k, 0.625 + k, s * W - 0.03, s * W + 0.03, STEEL, **n_)
        gbox(P, -1.9, 1.9, 0.26 + k, 0.31 + k, s * W - 0.02, s * W + 0.014, RUST, **n_)
    gbox(P, -0.2, 0.55, 0.28 + k, 0.68 + k, W - 0.03, W + 0.012, (0.32, 0.4, 0.42), **n_)       # una portiera di un'altra
    # il cofano alzato col bastone, il motore non c'è: ci sta una gallina
    gbox(P, 1.05, 1.95, 0.6 + k, 0.7 + k, -0.62, 0.62, (0.08, 0.08, 0.08), **n_)
    gbox(P, 0.95, 1.0, 0.7 + k, 1.72 + k, -0.66, 0.66, CD, rot=(0, 0, 0.32), **n_)
    tube(P, (1.7, 0.68 + k, 0.5), (0.95, 1.4 + k, 0.5), 0.018, WOOD_L, 4, **n_)
    ball(P, 1.5, 0.82 + k, -0.15, 0.19, 0.14, 0.12, (0.72, 0.44, 0.24), seg=8, rings=5)
    ball(P, 1.66, 0.99 + k, -0.15, 0.06, 0.08, 0.055, (0.78, 0.5, 0.28), seg=6, rings=4)
    ball(P, 1.66, 1.08 + k, -0.15, 0.04, 0.035, 0.015, RED, seg=5, rings=3)
    tube(P, (1.71, 0.99 + k, -0.15), (1.77, 0.98 + k, -0.15), 0.016, YELLOW, 4, 0.004, **n_)
    ball(P, 1.32, 0.95 + k, -0.15, 0.07, 0.1, 0.04, (0.3, 0.2, 0.14), seg=6, rings=4)
    for s in (-1, 1):                                                                   # fari: uno c'è, uno no
        tube(P, (1.98, 0.47 + k, s * 0.55), (2.075, 0.47 + k, s * 0.55), 0.12, (0.9, 0.88, 0.76) if s > 0 else (0.08, 0.08, 0.08), 10, **n_)
        gbox(P, -2.1, -2.03, 0.4 + k, 0.56 + k, s * 0.6 - 0.1, s * 0.6 + 0.1, (0.6, 0.14, 0.1), **n_)
    gbox(P, 2.03, 2.07, 0.4 + k, 0.54 + k, -0.38, 0.38, IRON, **n_)
    gbox(P, 2.02, 2.14, 0.24 + k, 0.34 + k, -0.76, 0.72, STEEL, rot=(0.07, 0, 0), **n_)
    gbox(P, -2.15, -2.05, 0.26 + k, 0.36 + k, -0.74, 0.74, STEEL, **n_)
    # sul tetto la targa di cartone, un sasso la tiene
    gbox(P, -0.55, 0.05, 1.21 + k, 1.225 + k, -0.3, 0.35, (0.66, 0.54, 0.36), rot=(0, 0.2, 0), **n_)
    ball(P, -0.3, 1.27 + k, 0.1, 0.1, 0.06, 0.08, CONC_D, seg=6, rings=4)
    S.text('vendo', 'DE VÂNZARE', 0.14, r, col, (0.2, 0.1, 0.08), S.Matrix.Translation((0.17, 0.42 + k, W + 0.013)))
    gcol('col_scocca', -2.1, 2.1, 0, 1.02, -W, W, r, col)
    gcol('col_tetto', -1.1, 0.8, 1.0, 1.5, -0.68, 0.68, r, col)
    P.make('macchina', r, col)


# ============================================================ la scuola
def tribunetta():
    """tre gradoni di assi su cavalletti di ferro, lunga 7 lungo z; si guarda verso +x"""
    r, col, P, rnd = start('tribunetta', 7160)
    H = 3.5
    COL = ((0.3, 0.46, 0.6), (0.74, 0.66, 0.3), (0.62, 0.28, 0.22))
    for z in (-3.1, -1.05, 1.05, 3.1):
        tube(P, (0.95, -0.2, z), (0.95, 0.4, z), 0.035, IRON, 5, **n_)
        tube(P, (-1.05, -0.2, z), (-1.05, 2.15, z), 0.04, IRON, 5, **n_)
        tube(P, (1.0, 0.2, z), (-1.05, 1.35, z), 0.035, IRON, 5, **n_)
        for i in range(3):
            tube(P, (0.7 - i * 0.72, -0.2, z), (0.7 - i * 0.72, 0.4 + i * 0.42, z), 0.03, RUST, 5, **n_)
    for i in range(3):
        x, y = 0.72 - i * 0.72, 0.42 + i * 0.42
        for q in (-1, 1):
            z = -H
            while z < H - 0.1:
                L = 7 / 3
                if not (i == 1 and q > 0 and z > 1):                                     # un'asse se la sono portata via
                    a = rnd.uniform(-0.012, 0.012)
                    f = 0.85 + 0.15 * rnd.random()
                    gbox(P, x + q * 0.13 - 0.115, x + q * 0.13 + 0.115, y, y + 0.05, z + 0.02, z + L - 0.02, tuple(v * f for v in COL[i]), rot=(a, 0, 0), **n_)
                z += L
        gcol(f'col_gradone{i}', x - 0.36, x + 0.27 if i == 0 else x + 0.36, 0, y + 0.05, -H, H, r, col)
        if i:                                                                          # la pedana per i piedi
            gbox(P, x + 0.28, x + 0.4, y - 0.36, y - 0.32, -H, H, WOOD_D, **n_)
    for y in (1.75, 2.12):
        tube(P, (-1.05, y, -H), (-1.05, y + 0.02, H), 0.03, (0.3, 0.46, 0.6), 5, **n_)
    gcol('col_spalliera', -1.12, -0.98, 0, 2.15, -H, H, r, col)
    for z, h in ((-2.4, 0.18), (2.0, 0.12)):                                               # il giornale e la bottiglia
        gbox(P, 0.6, 0.85, 0.475, 0.485, z - 0.2, z + 0.15, (0.82, 0.8, 0.72), rot=(0, h, 0), **n_)
    gcyl(P, 0.0, -1.6, 0.89, 1.12, 0.04, (0.24, 0.42, 0.24), seg=7, **n_)
    P.make('tribunetta', r, col)


def ginnica():
    """gli attrezzi di tubo della scuola, in fila lungo z: sbarre a tre altezze, la scala orizzontale, le parallele"""
    r, col, P, _ = start('attrezzi-ginnici', 7170)
    A, B, C = (0.25, 0.45, 0.62), (0.8, 0.65, 0.2), (0.68, 0.24, 0.18)

    def pole(x, z, h, c, i):
        tube(P, (x, -0.25, z), (x, h, z), 0.045, c, 6, **n_)
        gbox(P, x - 0.1, x + 0.1, -0.2, 0.04, z - 0.1, z + 0.1, CONC_D)
        gcol(f'col_palo{i}', x - 0.06, x + 0.06, 0, h, z - 0.06, z + 0.06, r, col)

    hs = (2.45, 2.05, 1.5)
    zs = (-5.6, -4.2, -2.8, -1.4)
    for i, z in enumerate(zs):
        pole(0, z, max(hs[max(0, i - 1)], hs[min(2, i)]) + 0.04, A if i % 2 else B, i)
    for i, h in enumerate(hs):
        sag = -0.09 if i == 1 else 0                                                     # quella di mezzo l'ha piegata lo zio di qualcuno
        line(P, [(0, h, zs[i]), (0, h + sag, (zs[i] + zs[i + 1]) / 2), (0, h, zs[i + 1])], 0.026, STEEL, 6, **n_)
    for j, (x, z) in enumerate(((-0.45, 0.0), (0.45, 0.0), (-0.45, 2.8), (0.45, 2.8))):      # la scala orizzontale
        pole(x, z, 2.3, C, 10 + j)
    for x in (-0.45, 0.45):
        tube(P, (x, 2.3, 0), (x, 2.3, 2.8), 0.04, C, 6, **n_)
        for q in range(5):
            tube(P, (x, 0.35 + q * 0.4, 0.0), (0, 0.35 + q * 0.4, 0.0), 0.02, C, 4, **n_)
    for q in range(8):
        if q != 5:                                                                       # il piolo che manca
            tube(P, (-0.45, 2.3, 0.18 + q * 0.35), (0.45, 2.3, 0.18 + q * 0.35), 0.022, B, 5, **n_)
    for j, (x, z) in enumerate(((-0.32, 4.0), (0.32, 4.0), (-0.32, 5.6), (0.32, 5.6))):      # le parallele
        pole(x, z, 1.35, B, 20 + j)
    for x in (-0.32, 0.32):
        tube(P, (x, 1.36, 3.75), (x, 1.36, 5.85), 0.035, WOOD_L, 6, **n_)
    # un copertone mezzo interrato in fondo, e lo zaino dimenticato
    for i in range(12):
        a, b = math.pi * i / 12, math.pi * (i + 1) / 12
        tube(P, (0, 0.52 * math.sin(a) - 0.02, 7.0 + 0.52 * math.cos(a)), (0, 0.52 * math.sin(b) - 0.02, 7.0 + 0.52 * math.cos(b)), 0.13, C if i // 2 % 2 else WHITE, 6, **n_)
    gcol('col_copertone', -0.14, 0.14, 0, 0.6, 6.4, 7.6, r, col)
    ball(P, 0.3, 0.17, -1.3, 0.13, 0.19, 0.16, (0.5, 0.3, 0.16), seg=8, rings=5)
    P.make('attrezzi', r, col)


# ============================================================ l'autobus dove si abita
def autobus():
    """un autobus panciuto degli anni 60 sceso dalle ruote: tende, stufa, veranda di assi, i panni, l'antenna"""
    r, col, P, rnd = start('autobus-baracca', 7180)
    C, B = (0.84, 0.78, 0.6), (0.64, 0.24, 0.18)
    L, W = 3.7, 1.2                                                                      # lungo x, il muso a +x; la porta su +z
    body = [(-L, 0.3), (L - 0.1, 0.3), (L + 0.12, 0.7), (L + 0.05, 1.35), (L - 0.45, 2.35), (L - 0.95, 2.62), (-L + 0.55, 2.62), (-L + 0.08, 2.25), (-L - 0.08, 1.35)]
    ins = [0.05, 0.1, 0.12, 0.08, 0.2, 0.34, 0.34, 0.2, 0.05]
    prof(P, body, -W, W, C, z2=ins, **n_)
    for s in (-1, 1):                                                                  # la fascia rossa e la ruggine
        gbox(P, -L + 0.05, L - 0.15, 0.95, 1.2, s * W - 0.03, s * W + 0.012, B, **n_)
        gbox(P, -L + 0.05, L - 0.3, 0.3, 0.46, s * W - 0.03, s * W + 0.01, RUST, **n_)
        for x in (-2.35, 2.2):                                                          # passaruota vuoti, ceppi
            arch(P, x, 0.3, 0.56, s * (W + 0.02), s)
            tube(P, (x, -0.15, s * 0.8), (x, 0.4, s * 0.8), 0.26, WOOD_D, 8)
        for i in range(6):
            x = -3.05 + i * 0.98
            if s > 0 and i == 4:
                continue
            c = GLASS if i % 3 != 1 else (0.6, 0.5, 0.36)
            gbox(P, x - 0.4, x + 0.4, 1.4, 2.12, s * (W - 0.09) - 0.02, s * (W - 0.09) + 0.02, c, rot=(-s * 0.12, 0, 0), **n_)
            if i % 3 != 1:                                                              # le tendine
                t = ((0.82, 0.8, 0.72), (0.7, 0.34, 0.3), (0.42, 0.55, 0.6))[i % 3]
                for q in (-1, 1):
                    gbox(P, x + q * 0.27 - 0.12, x + q * 0.27 + 0.12, 1.42, 2.1, s * (W - 0.075) - 0.02, s * (W - 0.075) + 0.02, t, rot=(-s * 0.12, 0, 0), **n_)
        ball(P, L + 0.08, 0.86, s * 0.78, 0.08, 0.16, 0.16, (0.9, 0.88, 0.76) if s > 0 else (0.12, 0.12, 0.12), seg=9, rings=5)
    for s in (-1, 1):
        gbox(P, L - 0.24, L - 0.18, 1.46, 2.3, s * 0.5 - 0.44, s * 0.5 + 0.44, GLASS if s > 0 else (0.7, 0.68, 0.6), rot=(0, 0, 0.46), **n_)
    gbox(P, L - 0.62, L - 0.4, 2.32, 2.56, -0.62, 0.62, (0.12, 0.12, 0.12), rot=(0, 0, 0.5), **n_)
    for i in range(5):
        gbox(P, L + 0.09, L + 0.13, 0.56 + i * 0.09, 0.6 + i * 0.09, -0.45, 0.45, IRON, **n_)
    gbox(P, L + 0.02, L + 0.2, 0.36, 0.5, -1.05, 1.05, STEEL, rot=(0.05, 0, 0), **n_)
    S.text('linea', '12  DEPOU', 0.2, r, col, YELLOW, S.Matrix.Translation((L - 0.35, 2.45, 0)) @ S.FACE_X @ S.Matrix.Rotation(-0.5, 4, 'X'), extrude=0.01)
    # la porta di casa: una porta d'appartamento, col numero
    X = 0.87
    gbox(P, X - 0.45, X + 0.45, 0.5, 2.25, W - 0.16, W + 0.03, (0.4, 0.27, 0.17), **n_)
    gbox(P, X - 0.36, X + 0.36, 0.6, 1.25, W + 0.02, W + 0.045, (0.5, 0.35, 0.22), **n_)
    gbox(P, X - 0.36, X + 0.36, 1.38, 2.12, W + 0.02, W + 0.045, (0.5, 0.35, 0.22), **n_)
    ball(P, X + 0.34, 1.32, W + 0.07, 0.03, 0.03, 0.03, YELLOW, seg=6, rings=3)
    S.text('num', '12 A', 0.16, r, col, WHITE, S.Matrix.Translation((X, 1.88, W + 0.048)))
    # la veranda: la pedana, due pali storti, l'onduline
    Z = 3.0
    gbox(P, -0.9, 2.6, -0.2, 0.2, W + 0.05, Z, WOOD_D)
    for i in range(7):
        gbox(P, -0.9 + i * 0.5, -0.42 + i * 0.5, 0.2, 0.24, W + 0.02, Z + 0.05 * (i % 2), WOOD if i % 2 else WOOD_L)
    for x, e in ((-0.75, 0.08), (2.45, -0.06)):
        tube(P, (x, 0.2, Z - 0.12), (x + e, 2.18, Z - 0.15), 0.05, WOOD, 6, **n_)
        gcol(f'col_palo{int(x > 0)}', x - 0.08, x + 0.08, 0, 2.2, Z - 0.22, Z - 0.05, r, col)
    for i in range(9):
        gbox(P, -1.05 + i * 0.42, -0.65 + i * 0.42, 2.26 + 0.03 * (i % 2), 2.29 + 0.03 * (i % 2), W - 0.25, Z + 0.15, RUST if i in (2, 7) else (0.5, 0.54, 0.52), rot=(0.12, 0, 0), **n_)
    gcol('col_pedana', -0.9, 2.6, 0, 0.24, W, Z, r, col)
    # sulla veranda: la poltrona del bus, il geranio nella latta
    gbox(P, -0.55, 0.05, 0.24, 0.62, 1.5, 2.1, (0.36, 0.2, 0.18), **n_)
    gbox(P, -0.62, -0.42, 0.55, 1.25, 1.5, 2.1, (0.42, 0.23, 0.2), rot=(0, 0, 0.12), **n_)
    gcol('col_poltrona', -0.62, 0.05, 0.2, 1.0, 1.5, 2.1, r, col)
    for x in (1.75, 2.15):
        gcyl(P, x, 2.75, 0.24, 0.46, 0.12, (STEEL if x < 2 else BLUE), seg=8, **n_)
        ball(P, x, 0.6, 2.75, 0.17, 0.17, 0.17, GREEN if x < 2 else GREEN_L, seg=7, rings=4)
        for q in range(4):
            ball(P, x + 0.12 * math.cos(q * 1.6), 0.7, 2.75 + 0.12 * math.sin(q * 1.6), 0.05, 0.045, 0.05, RED, seg=5, rings=3)
    # il filo dei panni fra i due pali
    tube(P, (-0.7, 1.95, Z - 0.13), (2.42, 1.92, Z - 0.13), 0.01, WHITE, 3, **n_)
    for x, w, h, c in ((-0.35, 0.3, 0.55, WHITE), (0.15, 0.2, 0.32, BLUE), (0.42, 0.2, 0.32, BLUE)):
        gbox(P, x - w / 2, x + w / 2, 1.94 - h, 1.95, Z - 0.145, Z - 0.115, c, **n_)
    # sul tetto: il tubo della stufa, l'antenna di forchette, il copertone, due assi
    gcyl(P, -2.3, 0.3, 2.55, 3.4, 0.08, RUST, seg=7, **n_)
    gcyl(P, -2.3, 0.3, 3.45, 3.6, 0.17, RUST, seg=8, r1=0.03, **n_)
    tube(P, (-0.6, 2.6, -0.4), (-0.55, 4.1, -0.4), 0.02, STEEL, 4, **n_)
    for i, w in enumerate((0.5, 0.4, 0.3)):
        tube(P, (-0.57 , 3.6 + i * 0.2, -0.4 - w), (-0.57, 3.62 + i * 0.2, -0.4 + w), 0.012, STEEL, 3, **n_)
    for i in range(10):
        a, b = TAU * i / 10, TAU * (i + 1) / 10
        tube(P, (1.2 + 0.3 * math.cos(a), 2.72, -0.1 + 0.3 * math.sin(a)), (1.2 + 0.3 * math.cos(b), 2.72, -0.1 + 0.3 * math.sin(b)), 0.1, TYRE, 5, **n_)
    gbox(P, -1.8, 0.2, 2.62, 2.67, 0.35, 0.5, WOOD_L, rot=(0, 0.1, 0), **n_)
    gcol('col_autobus', -L, L + 0.1, 0, 2.62, -W, W, r, col)
    P.make('autobus', r, col)


ASSETS = {
    'busto-poeta': busto, 'pennoni': pennoni, 'gru-cantiere': gru, 'baracca-cantiere': baracca,
    'materiali-cantiere': materiali, 'macchina-mattoni': macchina, 'tribunetta': tribunetta,
    'attrezzi-ginnici': ginnica, 'autobus-baracca': autobus,
}


def run(base, only=None):
    import vk
    return vk.run_assets(ASSETS, base, only)
