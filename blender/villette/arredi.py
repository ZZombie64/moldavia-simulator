# La roba nuova delle villette, dentro, in cantina e in cortile (elenco in docs/assets.md, «Le villette»). Coordinate del
# gioco: x avanti (davanti +x), y su, z; origine a terra al centro, o al muro per quello che si appende.
import math, random, builtins
from mathutils import Matrix
from arsenale import G, gempty
from vk import gcol, ring
import casa as C
fk = builtins.fk
N, ND, NL = C.N, C.ND, C.NL
RAME, RAME_D = (0.72, 0.4, 0.22), (0.55, 0.28, 0.15)
RED, LINEN = (0.66, 0.14, 0.13), (0.9, 0.87, 0.78)


def nuovo(nome, seme, x=0.0):
    r, col = fk.root(nome, x)
    P = fk.Part(seme)
    return r, col, P, G(P), random.Random(seme)


def doghe(g, a, b, rad, n, rnd, pancia=1.18, c=(0.5, 0.33, 0.18), cerchi=True):
    """una botte lungo l'asse a-b: doghe con la pancia, cerchi di ferro, i fondi"""
    A, B = [tuple(a[i] + (b[i] - a[i]) * t for i in range(3)) for t in (0, 1)]
    k = 6
    q = lambda t: rad * (1 + (pancia - 1) * math.sin(math.pi * t))
    p = lambda t: tuple(A[i] + (B[i] - A[i]) * t for i in range(3))
    for i in range(k):
        t0, t1 = i / k, (i + 1) / k
        v = rnd.uniform(0.94, 1.06)
        g.tube(p(t0), p(t1), q(t0), tuple(x * v for x in c), r1=q(t1), seg=n)
    if cerchi:
        for t in (0.03, 0.22, 0.74, 0.93):
            g.tube(p(t), p(t + 0.045), q(t) + 0.008, C.IRON, r1=q(t + 0.045) + 0.008, seg=n)


def botte():
    for i, v in enumerate(('grande', 'piccola')):
        r, col, P, g, rnd = nuovo('botte-' + v, 1110 + i, i * 1.8)
        L, rad = (0.55, 0.42) if v == 'grande' else (0.32, 0.23)
        y = rad * 1.18 + 0.16
        doghe(g, (-L, y, 0), (L, y, 0), rad, 16, rnd)
        for s in (-1, 1):  # i fondi, col bordo
            g.tube((s * (L - 0.03), y, 0), (s * (L + 0.002), y, 0), rad * 0.93, (0.42, 0.27, 0.15), seg=16)
            for k in range(3):
                g.box(*sorted((s * L, s * (L + 0.006))), y - rad * 0.8, y + rad * 0.8, -rad * 0.5 + k * rad * 0.45, -rad * 0.5 + k * rad * 0.45 + 0.01, C.WOOD_D)
            for z in (-1, 1):  # la sella
                g.sub(Matrix.Translation((s * L * 0.62, 0.13, z * rad * 0.72)) @ Matrix.Rotation(z * 0.5, 4, 'X')).box(-0.05, 0.05, -0.12, 0.12, -0.07, 0.07, C.WOOD)
            g.box(s * L * 0.62 - 0.06, s * L * 0.62 + 0.06, 0.0, 0.09, -rad * 1.1, rad * 1.1, C.WOOD_D)
        g.tube((L, y - rad * 0.7, 0), (L + 0.12, y - rad * 0.7, 0), 0.022, C.WOOD_L, seg=7)  # il rubinetto
        g.tube((L + 0.08, y - rad * 0.7 - 0.05, 0), (L + 0.08, y - rad * 0.7 + 0.06, 0), 0.014, C.WOOD_L, seg=6)
        g.tube((0, y + rad * 1.16, 0), (0, y + rad * 1.16 + 0.05, 0), 0.035, C.WOOD_L, seg=8)
        P.make('botte', r, col)
        gcol('col_botte', -L, L, 0.0, y + rad * 1.1, -rad * 1.1, rad * 1.1, r, col)
    return []


def torchio():
    r, col, P, g, rnd = nuovo('torchio', 1112)
    for z in (-0.4, 0.4):
        g.box(-0.4, 0.4, 0.0, 0.12, z - 0.06, z + 0.06, C.WOOD_D)
    g.tube((0, 0.12, 0), (0, 0.24, 0), 0.44, C.WOOD, seg=16)
    g.box(0.38, 0.58, 0.15, 0.2, -0.07, 0.07, C.WOOD)
    n = 20
    for k in range(n):  # la gabbia di doghe
        a = 2 * math.pi * k / n
        g.sub(Matrix.Rotation(a, 4, 'Y')).box(0.33, 0.355, 0.24, 0.86, -0.042, 0.042, C.WOOD_L if k % 2 else (0.55, 0.38, 0.24))
    for y in (0.32, 0.56, 0.78):
        ring(g, (0, y, 0), 0.36, 0.014, C.IRON, n=18, seg=4)
    g.tube((0, 0.26, 0), (0, 0.7, 0), 0.32, (0.25, 0.08, 0.16), seg=14)
    g.tube((0, 0.72, 0), (0, 0.8, 0), 0.31, C.WOOD, seg=14)
    for y, w in ((0.84, 0.3), (0.93, 0.22)):
        g.box(-0.07, 0.07, y - 0.04, y + 0.04, -w, w, C.WOOD_D)
    g.tube((0, 0.2, 0), (0, 1.45, 0), 0.035, C.METAL, seg=8)
    for k in range(9):
        ring(g, (0, 1.05 + k * 0.045, 0), 0.036, 0.006, C.IRON, n=8, seg=3)
    g.tube((0, 0.97, 0), (0, 1.05, 0), 0.075, C.IRON, seg=8)
    g.tube((0, 1.02, -0.62), (0, 1.02, 0.62), 0.022, C.IRON, seg=6)
    g.tube((0.5, 0.0, 0.0), (0.5, 0.14, 0.0), 0.12, (0.6, 0.62, 0.62), r1=0.14, seg=10)
    P.make('torchio', r, col)
    gcol('col_torchio', -0.42, 0.5, 0.0, 1.0, -0.44, 0.44, r, col)
    return [r]


def alambicco():
    r, col, P, g, rnd = nuovo('alambicco', 1114)
    # il fornello di mattoni con la brace, la caldaia di rame, il cappello, il collo che scende nel barile dell'acqua
    for k in range(5):
        for j in range(4):
            z = -0.98 + j * 0.21 + (k % 2) * 0.03
            g.box(-0.4, 0.4, k * 0.11, k * 0.11 + 0.1, z, z + 0.195, tuple(c * rnd.uniform(0.85, 1.1) for c in C.BRICK))
    g.box(-0.42, 0.42, 0.55, 0.6, -1.0, -0.1, C.CONC)
    g.box(0.4, 0.412, 0.12, 0.38, -0.7, -0.4, (0.06, 0.04, 0.03))
    z = -0.55
    for y0, y1, a, b in ((0.6, 0.7, 0.3, 0.36), (0.7, 1.0, 0.36, 0.36), (1.0, 1.14, 0.36, 0.2), (1.14, 1.22, 0.13, 0.13), (1.22, 1.36, 0.15, 0.22), (1.36, 1.52, 0.22, 0.06)):
        g.tube((0, y0, z), (0, y1, z), a, RAME, r1=b, seg=16)
    for y in (0.72, 0.98):
        ring(g, (0, y, z), 0.365, 0.014, RAME_D, n=18, seg=4)
    ring(g, (0, 1.22, z), 0.15, 0.02, RAME_D, n=12, seg=4)
    pts = [(0, 1.5, z), (0, 1.62, z + 0.08), (0, 1.64, z + 0.25), (0, 1.5, 0.3), (0, 1.2, 0.55)]
    for p, q in zip(pts, pts[1:]):
        g.tube(p, q, 0.035, RAME, seg=8)
    doghe(g, (0, 0.18, 0.62), (0, 0.98, 0.62), 0.3, 14, rnd, 1.1, (0.46, 0.32, 0.2))
    g.tube((0, 0.94, 0.62), (0, 0.95, 0.62), 0.27, (0.24, 0.34, 0.36), seg=14)
    for a in range(3):
        an = a * 2.1
        g.box(0.2 * math.cos(an) - 0.05, 0.2 * math.cos(an) + 0.05, 0.0, 0.18, 0.62 + 0.2 * math.sin(an) - 0.05, 0.62 + 0.2 * math.sin(an) + 0.05, C.BRICK)
    m = 12
    for k in range(m * 2):  # la serpentina che spunta dall'acqua
        a, b = 2 * math.pi * k / m, 2 * math.pi * (k + 1) / m
        y = 1.2 - k * 0.012
        g.tube((0.2 * math.cos(a), y, 0.62 + 0.2 * math.sin(a)), (0.2 * math.cos(b), y - 0.012, 0.62 + 0.2 * math.sin(b)), 0.016, RAME, seg=5)
    g.tube((0.3, 0.42, 0.62), (0.45, 0.38, 0.62), 0.016, RAME, seg=5)
    g.tube((0.47, 0.0, 0.62), (0.47, 0.22, 0.62), 0.09, (0.55, 0.66, 0.62), seg=9)  # il bottiglione sotto il beccuccio
    g.tube((0.47, 0.22, 0.62), (0.47, 0.34, 0.62), 0.09, (0.55, 0.66, 0.62), r1=0.03, seg=9)
    B = fk.Part(1115)
    G(B).box(0.41, 0.42, 0.12, 0.2, -0.68, -0.42, (1.0, 0.45, 0.12))
    B.make('luce_brace', r, col)
    P.make('alambicco', r, col)
    gcol('col_fornello', -0.42, 0.42, 0.0, 1.5, -1.0, -0.1, r, col)
    gcol('col_barile', -0.33, 0.33, 0.0, 1.1, 0.29, 0.95, r, col)
    return [r]


def portabottiglie():
    r, col, P, g, rnd = nuovo('portabottiglie', 1116)
    W, H, D = 0.6, 1.5, 0.17
    for z in (-W, -0.2, 0.2, W):
        g.box(-D, D, 0.0, H, z - 0.02, z + 0.02, C.WOOD)
    for k in range(6):
        y = 0.08 + k * 0.27
        g.box(-D, D, y, y + 0.025, -W, W, C.WOOD_L)
        if k == 5:
            break
        for j in range(3):
            for i in range(3):
                if rnd.random() < 0.8:
                    z = -W + 0.09 + j * 0.4 + i * 0.11
                    c = rnd.choice(((0.1, 0.2, 0.1), (0.12, 0.16, 0.08), (0.28, 0.12, 0.08), (0.55, 0.6, 0.55)))
                    g.tube((-0.14, y + 0.075, z), (0.07, y + 0.075, z), 0.043, c, seg=8)
                    g.tube((0.07, y + 0.075, z), (0.2, y + 0.075, z), 0.03, c, r1=0.014, seg=7)
                    g.tube((0.19, y + 0.075, z), (0.215, y + 0.075, z), 0.016, rnd.choice((C.WOOD_L, RED, (0.8, 0.75, 0.4))), seg=6)
    P.make('portabottiglie', r, col)
    gcol('col_portabottiglie', -D, D, 0.0, H, -W, W, r, col)
    return [r]


def trecce():
    """appese a un'asta contro il muro: granturco, aglio, peperoni, erbe. Origine a terra, al muro (-x)"""
    r, col, P, g, rnd = nuovo('trecce-appese', 1118)
    y0 = 2.05
    g.tube((0.09, y0, -0.65), (0.09, y0, 0.65), 0.018, C.WOOD, seg=6)
    for z in (-0.55, 0.55):
        g.tube((0.0, y0 + 0.02, z), (0.1, y0 - 0.005, z), 0.01, C.IRON, seg=4)
    for i, z in enumerate((-0.52, -0.3, -0.08, 0.14, 0.34, 0.54)):
        k = i % 3
        n = (9, 8, 11)[k]
        for j in range(n):
            y = y0 - 0.05 - j * 0.075
            s = 1 if j % 2 else -1
            if k == 0:  # pannocchie
                g.tube((0.09, y, z), (0.1, y - 0.12, z + s * 0.05), 0.026, (0.86, 0.62, 0.14), r1=0.014, seg=7)
                g.tube((0.09, y + 0.03, z), (0.09, y, z), 0.012, LINEN, seg=4)
            elif k == 1:
                g.blob(0.09, y, z + s * 0.03, 0.036, 0.034, 0.036, (0.9, 0.87, 0.8), seg=7, rings=4)
            else:
                g.tube((0.09, y, z), (0.11, y - 0.09, z + s * 0.045), 0.018, (0.68, 0.08, 0.06), r1=0.005, seg=5)
    P.make('trecce', r, col)
    return [r]


def dote():
    """la dote: la cassa coi tappeti piegati e i cuscini ricamati fin quasi al soffitto. Il dietro (-x) al muro"""
    r, col, P, g, rnd = nuovo('dote', 1120)
    L = 0.62
    g.box(-0.26, 0.26, 0.06, 0.5, -L, L, C.WOOD)
    g.box(-0.28, 0.28, 0.5, 0.54, -L - 0.02, L + 0.02, C.WOOD_D)
    for z in (-L + 0.05, L - 0.05):
        for x in (-0.2, 0.2):
            g.box(x - 0.04, x + 0.04, 0.0, 0.06, z - 0.04, z + 0.04, C.WOOD_D)
    for z in (-0.35, 0.0, 0.35):  # i fiori dipinti davanti
        g.tube((0.26, 0.28, z), (0.268, 0.28, z), 0.07, (0.85, 0.72, 0.4), seg=8)
        for k in range(5):
            a = k * 2 * math.pi / 5
            g.tube((0.262, 0.28 + 0.085 * math.sin(a), z + 0.085 * math.cos(a)), (0.27, 0.28 + 0.085 * math.sin(a), z + 0.085 * math.cos(a)), 0.035, RED, seg=6)
    y = 0.54
    COL = (RED, (0.16, 0.14, 0.15), (0.2, 0.36, 0.26), (0.72, 0.5, 0.2), (0.3, 0.18, 0.36), (0.6, 0.16, 0.24))
    for k in range(7):  # i tappeti piegati
        h, w = rnd.uniform(0.07, 0.1), L - rnd.uniform(0.02, 0.1)
        c = COL[k % 6]
        g.box(-0.24, 0.24 - rnd.uniform(0, 0.03), y, y + h - 0.006, -w, w, c)
        for z in (-w + 0.12, 0, w - 0.12):
            g.box(0.2, 0.246, y + 0.015, y + h - 0.02, z - 0.05, z + 0.05, COL[(k + 3) % 6])
        y += h
    for j, n in enumerate((2, 2, 1)):  # i cuscini
        for i in range(n):
            z = (i - (n - 1) / 2) * 0.58
            g.blob(0.0, y + 0.09, z, 0.22, 0.11, 0.29 - j * 0.02, LINEN, seg=12, rings=6)
            for s in (-1, 1):
                g.box(0.17, 0.205, y + 0.06, y + 0.12, z + s * 0.09 - 0.03, z + s * 0.09 + 0.03, RED)
        y += 0.165
    P.make('dote', r, col)
    gcol('col_dote', -0.28, 0.28, 0.0, 1.5, -L, L, r, col)
    return [r]


def telaio():
    r, col, P, g, rnd = nuovo('telaio', 1122)
    X, W = 0.7, 0.6
    for z in (-W, W):
        for x in (-X, X):
            g.box(x - 0.04, x + 0.04, 0.0, 1.05 if x > 0 else 1.5, z - 0.04, z + 0.04, C.WOOD)
        g.box(-X, X, 0.25, 0.33, z - 0.03, z + 0.03, C.WOOD_D)
        g.box(-X, X, 0.8, 0.88, z - 0.03, z + 0.03, C.WOOD_D)
        g.box(-0.1, -0.04, 0.8, 1.55, z - 0.03, z + 0.03, C.WOOD)
    g.box(-0.12, -0.02, 1.5, 1.58, -W - 0.04, W + 0.04, C.WOOD_D)
    g.tube((X - 0.06, 0.78, -W), (X - 0.06, 0.78, W), 0.06, C.WOOD_L, seg=9)
    g.tube((-X, 1.0, -W), (-X, 1.0, W), 0.07, LINEN, seg=9)
    BANDE = (RED, (0.15, 0.13, 0.14), (0.85, 0.7, 0.35), (0.22, 0.4, 0.3), LINEN)
    for k in range(12):  # il tappeto già tessuto, poi l'ordito
        x = X - 0.08 - k * 0.045
        g.box(x - 0.045, x, 0.835, 0.845, -0.48, 0.48, BANDE[(k * 3) % 5])
    for k in range(24):
        z = -0.46 + k * 0.04
        g.tube((0.08, 0.84, z), (-X, 1.05, z), 0.003, LINEN, seg=3)
    for x in (-0.16, -0.24):  # i licci e il pettine
        for y in (0.78, 1.12):
            g.box(x - 0.01, x + 0.01, y, y + 0.03, -0.52, 0.52, C.WOOD_L)
        for k in range(24):
            g.box(x - 0.002, x + 0.002, 0.8, 1.13, -0.47 + k * 0.04, -0.467 + k * 0.04, LINEN)
    g.box(0.0, 0.04, 0.74, 1.05, -0.54, 0.54, C.WOOD)
    g.box(X + 0.2, X + 0.46, 0.46, 0.5, -0.45, 0.45, C.WOOD)  # la panca
    for z in (-0.38, 0.38):
        g.box(X + 0.24, X + 0.42, 0.0, 0.46, z - 0.025, z + 0.025, C.WOOD_D)
    for k, c in enumerate((RED, (0.2, 0.36, 0.5), (0.85, 0.7, 0.35))):
        g.blob(X + 0.33, 0.56, -0.25 + k * 0.17, 0.065, 0.065, 0.065, c, seg=8, rings=5)
    P.make('telaio', r, col)
    gcol('col_telaio', -X - 0.05, X + 0.05, 0.0, 1.5, -W, W, r, col)
    gcol('col_panca', X + 0.2, X + 0.46, 0.0, 0.5, -0.45, 0.45, r, col)
    return [r]


def corsia():
    """la passatoia tessuta a mano, 2,4 (x) × 0,7"""
    r, col = fk.root('tappeto-corsia')
    P, S = fk.Part(1124), fk.Part(1125)
    g, gs = G(P), G(S)
    gs.box(-1.2, 1.2, 0.0, 0.012, -0.35, 0.35, N)
    for k in range(24):
        x = -1.15 + k * 0.1
        g.box(x - 0.018, x + 0.018, 0.012, 0.014, -0.35, 0.35, ((0.85, 0.8, 0.68), RED, (0.16, 0.14, 0.15), (0.8, 0.62, 0.25))[k % 4])
    for k in range(8):
        x = -1.05 + k * 0.3
        g.sub(Matrix.Translation((x, 0.0145, 0)) @ Matrix.Rotation(math.pi / 4, 4, 'Y')).box(-0.075, 0.075, 0.0, 0.002, -0.075, 0.075, (0.9, 0.86, 0.74))
    for s in (-1, 1):
        for k in range(14):
            z = -0.33 + k * 0.05
            g.box(*sorted((s * 1.2, s * 1.26)), 0.0, 0.006, z - 0.006, z + 0.006, LINEN)
    S.make('colore_tappeto', r, col)
    P.make('corsia', r, col)
    return [r]


def latrina():
    r, col = fk.root('latrina')
    P, L = fk.Part(1126), fk.Part(1127)
    g, gl = G(P), G(L)
    W, H0, H1 = 0.55, 1.95, 2.2
    for k in range(8):  # assi in piedi: fianchi e dietro
        a, b = -W + k * 2 * W / 8, -W + (k + 1) * 2 * W / 8
        h = lambda x: H0 + (H1 - H0) * (x + W) / (2 * W)
        for z in (-W, W):
            gl.box(a + 0.005, b - 0.005, 0.03 * (k % 2), h((a + b) / 2), *sorted((z, z - 0.03 * (1 if z > 0 else -1))), N if k % 2 else ND)
        gl.box(-W, -W + 0.03, 0.03 * (k % 2), H0, a + 0.005, b - 0.005, N if k % 2 else ND)
        if -0.36 < (a + b) / 2 < 0.36:  # la porta, col cuore
            gl.box(W, W + 0.03, 0.1, 2.02, a + 0.006, b - 0.006, NL)
        else:
            gl.box(W - 0.03, W, 0.0, H1 - 0.02, a, b, ND)
    for y in (0.4, 1.6):
        gl.box(W + 0.03, W + 0.05, y, y + 0.09, -0.39, 0.39, ND)
    for s in (-1, 1):
        g.tube((W + 0.028, 1.28, s * 0.045), (W + 0.036, 1.28, s * 0.045), 0.055, (0.04, 0.03, 0.03), seg=9)
    g.sub(Matrix.Translation((W + 0.032, 1.235, 0)) @ Matrix.Rotation(math.pi / 4, 4, 'X')).box(-0.004, 0.005, -0.065, 0.065, -0.065, 0.065, (0.04, 0.03, 0.03))
    g.box(W + 0.03, W + 0.07, 0.95, 0.99, 0.24, 0.34, C.IRON)
    g.sub(Matrix.Translation((0.03, 2.12, 0)) @ Matrix.Rotation(math.atan2(H1 - H0, 2 * W), 4, 'Z')).box(-0.75, 0.78, 0.0, 0.03, -0.72, 0.72, (0.42, 0.43, 0.44))
    for k in range(8):
        g.sub(Matrix.Translation((0.03, 2.15, -0.63 + k * 0.18)) @ Matrix.Rotation(math.atan2(H1 - H0, 2 * W), 4, 'Z')).box(-0.75, 0.78, 0.0, 0.018, -0.03, 0.03, (0.5, 0.5, 0.5) if k % 3 else C.RUST)
    L.make('colore_legno', r, col)
    P.make('latrina', r, col)
    gcol('col_latrina', -W, W + 0.03, 0.0, 2.1, -W, W, r, col)
    return [r]


def catasta():
    """la legna tagliata sotto la tettoia, contro il muro (dietro -x), 1,8 lungo z"""
    r, col, P, g, rnd = nuovo('catasta-legna', 1128)
    for z in (-0.92, 0.92):
        g.box(-0.22, -0.16, 0.0, 1.62, z - 0.03, z + 0.03, C.WOOD_D)
        g.box(0.2, 0.26, 0.0, 1.4, z - 0.03, z + 0.03, C.WOOD_D)
    g.sub(Matrix.Translation((0.05, 1.53, 0)) @ Matrix.Rotation(-0.45, 4, 'Z')).box(-0.4, 0.42, 0.0, 0.03, -1.05, 1.05, (0.45, 0.3, 0.24))
    y = 0.08
    row = 0
    while y < 1.2:
        z = -0.82 + (row % 2) * 0.07
        while z < 0.84:
            q = rnd.uniform(0.058, 0.08)
            d = rnd.uniform(-0.03, 0.03)
            c = rnd.choice(((0.36, 0.26, 0.18), (0.42, 0.32, 0.22), (0.3, 0.22, 0.17)))
            g.tube((-0.18, y, z), (0.2 + d, y, z), q, c, seg=7)
            g.tube((0.2 + d, y, z), (0.206 + d, y, z), q * 0.86, (0.74, 0.58, 0.38), seg=7)
            z += 0.148
        y += 0.128
        row += 1
    g.tube((0.62, 0.0, 0.45), (0.62, 0.38, 0.45), 0.2, (0.4, 0.3, 0.2), seg=10)  # il ceppo con l'accetta
    g.tube((0.62, 0.38, 0.45), (0.62, 0.386, 0.45), 0.18, (0.74, 0.58, 0.38), seg=10)
    g.tube((0.6, 0.42, 0.45), (0.86, 0.72, 0.5), 0.016, C.WOOD_L, seg=5)
    g.sub(Matrix.Translation((0.6, 0.42, 0.45)) @ Matrix.Rotation(0.85, 4, 'Z')).box(-0.03, 0.05, -0.09, 0.06, -0.015, 0.015, C.METAL)
    P.make('catasta', r, col)
    gcol('col_catasta', -0.24, 0.26, 0.0, 1.5, -0.95, 0.95, r, col)
    gcol('col_ceppo', 0.44, 0.8, 0.0, 0.4, 0.27, 0.63, r, col)
    return [r]


def aiuola():
    """1,8 (z) × 0,5: dalie, tagete e tulipani dietro i mattoni messi di punta"""
    r, col, P, g, rnd = nuovo('aiuola-fiori', 1130)
    g.box(-0.24, 0.2, 0.0, 0.07, -0.88, 0.88, C.DIRT)
    for k in range(13):
        z = -0.86 + k * 0.143
        g.sub(Matrix.Translation((0.23, 0.05, z)) @ Matrix.Rotation(0.6, 4, 'X')).box(-0.03, 0.03, -0.07, 0.07, -0.05, 0.05, LINEN if k % 2 else C.BRICK)
    for k in range(34):
        x, z = rnd.uniform(-0.18, 0.15), rnd.uniform(-0.82, 0.82)
        h = 0.14 + (0.15 - x) * 1.1 * rnd.uniform(0.7, 1.1)
        g.tube((x, 0.05, z), (x, h + 0.06, z), 0.008, (0.25, 0.42, 0.18), seg=4)
        g.blob(x, 0.07 + h * 0.35, z, 0.07, h * 0.34 + 0.02, 0.07, (0.22, rnd.uniform(0.36, 0.46), 0.17), seg=6, rings=4)
        c = rnd.choice(((0.86, 0.2, 0.2), (0.92, 0.6, 0.12), (0.85, 0.35, 0.6), (0.94, 0.88, 0.4), (0.9, 0.88, 0.85), (0.55, 0.25, 0.6)))
        g.blob(x, h + 0.08, z, 0.05, 0.032, 0.05, c, seg=8, rings=4)
        g.blob(x, h + 0.105, z, 0.018, 0.012, 0.018, (0.85, 0.7, 0.2), seg=5, rings=3)
    P.make('aiuola', r, col)
    return [r]


def forno():
    """il forno di terra cruda del cortile, sotto la sua tettoia; la bocca davanti (+x)"""
    r, col, P, g, rnd = nuovo('forno-cortile', 1132)
    g.box(-0.65, 0.65, 0.0, 0.7, -0.65, 0.65, (0.86, 0.84, 0.77))
    g.box(-0.67, 0.67, 0.0, 0.18, -0.67, 0.67, (0.3, 0.42, 0.56))
    g.box(-0.7, 0.72, 0.7, 0.76, -0.7, 0.7, C.STONE)
    g.box(0.65, 0.66, 0.22, 0.62, -0.32, 0.32, (0.1, 0.08, 0.07))
    for k in range(5):
        g.tube((0.4, 0.27 + (k % 2) * 0.1, -0.22 + k * 0.11), (0.68, 0.27 + (k % 2) * 0.1, -0.22 + k * 0.11), 0.045, (0.42, 0.32, 0.22), seg=6)
    g.blob(-0.08, 0.76, 0, 0.56, 0.56, 0.58, (0.8, 0.72, 0.58), seg=16, rings=9)
    g.box(0.25, 0.56, 0.76, 1.12, -0.3, 0.3, (0.78, 0.7, 0.56))
    g.tube((0.3, 0.92, 0), (0.565, 0.92, 0), 0.2, (0.07, 0.05, 0.05), seg=12)
    g.box(0.5, 0.566, 0.77, 0.92, -0.2, 0.2, (0.07, 0.05, 0.05))
    g.box(-0.38, -0.12, 1.1, 1.95, -0.13, 0.13, C.BRICK)
    g.box(-0.42, -0.08, 1.95, 2.0, -0.17, 0.17, C.CONC)
    g.tube((0.85, 0.02, 0.62), (0.72, 1.7, 0.5), 0.016, C.WOOD_L, seg=5)  # la pala del pane
    g.box(0.7, 0.72, 1.6, 1.95, 0.38, 0.62, C.WOOD_L)
    P.make('forno', r, col)
    gcol('col_forno', -0.7, 0.72, 0.0, 1.3, -0.7, 0.7, r, col)
    return [r]


def bidone():
    r, col, P, g, rnd = nuovo('bidone-pioggia', 1134)
    c = (0.3, 0.42, 0.46)
    g.tube((0, 0.02, 0), (0, 0.88, 0), 0.29, c, seg=16)
    for y in (0.04, 0.3, 0.58, 0.86):
        ring(g, (0, y, 0), 0.295, 0.014, C.RUST if y < 0.5 else (0.26, 0.36, 0.4), n=16, seg=4)
    g.tube((0, 0.88, 0), (0, 0.884, 0), 0.27, (0.16, 0.24, 0.26), seg=16)
    for k in range(3):
        g.blob(0.1 * math.cos(k * 2), 0.888, 0.12 * math.sin(k * 2), 0.03, 0.003, 0.02, (0.5, 0.45, 0.18), seg=6, rings=3)
    g.tube((0.3, 0.0, 0.34), (0.3, 0.24, 0.34), 0.1, (0.55, 0.57, 0.56), r1=0.12, seg=10)  # l'annaffiatoio
    g.tube((0.36, 0.06, 0.42), (0.5, 0.3, 0.56), 0.018, (0.55, 0.57, 0.56), seg=5)
    P.make('bidone', r, col)
    gcol('col_bidone', -0.28, 0.28, 0.0, 0.9, -0.28, 0.28, r, col)
    return [r]


ASSETS = {'botte': botte, 'torchio': torchio, 'alambicco': alambicco, 'portabottiglie': portabottiglie,
          'trecce-appese': trecce, 'dote': dote, 'telaio': telaio, 'tappeto-corsia': corsia, 'latrina': latrina,
          'catasta-legna': catasta, 'aiuola-fiori': aiuola, 'forno-cortile': forno, 'bidone-pioggia': bidone}
