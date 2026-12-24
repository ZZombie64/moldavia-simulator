# La banca di Navi vista da fuori (rifatta il 24 dicembre): bugnato al piano terra, portico a quattro colonne col frontone,
# finestre ad arco con le inferriate, attico con la balaustra. Coordinate del gioco: origine al centro della pianta
# (12 × 20), a terra, la facciata guarda +x. La porta di strada sta a z 0, quella di servizio dietro a z −5: sono i punti di
# BANK_OUT (shared/src/heistPlan.ts); se si spostano, in tutti e due.
import math, random, builtins, os
from mathutils import Matrix
import sputnik as S
fk = builtins.fk
gbox, gcyl, gcol, gtube = S.gbox, S.gcyl, S.gcol, S.gtube
k = dict(dirt=False)

HX, HZ, H = 6.0, 10.0, 7.6
PORCH, PX = 0.45, 8.7           # il piano del portico e fin dove arriva
F1, F2 = 4.05, 7.0              # la fascia fra i due piani, e dove comincia il cornicione

LIME = (0.8, 0.74, 0.61)
LIME_L = (0.88, 0.83, 0.71)
LIME_D = (0.62, 0.56, 0.45)
JOINT = (0.47, 0.42, 0.34)
GRANITE = (0.35, 0.33, 0.32)
GRANITE_L = (0.45, 0.43, 0.41)
STEP = (0.64, 0.61, 0.55)
BRONZE = (0.33, 0.24, 0.13)
BRONZE_L = (0.52, 0.39, 0.2)
GOLD = (0.85, 0.65, 0.24)
COPPER = (0.33, 0.5, 0.43)
COPPER_D = (0.25, 0.4, 0.35)
IRON = (0.13, 0.14, 0.15)
STEEL = (0.55, 0.57, 0.58)
DARK = (0.1, 0.13, 0.17)
CURTAIN = (0.62, 0.55, 0.4)
GREEN = (0.2, 0.3, 0.26)
RED = (0.7, 0.13, 0.1)
WHITE = (0.9, 0.88, 0.82)


class Face:
    """una faccia dell'edificio: d = quanto sporge dal muro, y = quota, t = lungo il muro"""
    def __init__(self, P, side):
        self.P, self.s = P, side

    def b(self, d0, d1, y0, y1, t0, t1, c):
        ax, sg = self.s[0], 1 if self.s[1] == '+' else -1
        w = HX if ax == 'x' else HZ
        a, b = sorted((sg * (w + d0), sg * (w + d1)))
        t0, t1 = min(t0, t1), max(t0, t1)
        gbox(self.P, *((a, b, y0, y1, t0, t1) if ax == 'x' else (t0, t1, y0, y1, a, b)), c, **k)

    def p(self, d, y, t):
        ax, sg = self.s[0], 1 if self.s[1] == '+' else -1
        return (sg * (HX + d), y, t) if ax == 'x' else (t, y, sg * (HZ + d))

    def bar(self, a, b, r, c, seg=6):
        gtube(self.P, self.p(*a), self.p(*b), r, c, seg=seg, **k)

    def quad(self, d, pts, c):
        """un poligono convesso (y, t) sul piano d, visto da tutte e due le parti"""
        v = [(q[0], -q[2], q[1]) for q in (self.p(d, y, t) for y, t in pts)]
        n = tuple(range(len(v)))
        self.P._add(v, [n], c, mottle=0.0, dirt=False)
        self.P._add(v, [n[::-1]], c, mottle=0.0, dirt=False)


def ashlar(f, half, holes, rnd):
    """il bugnato del piano terra: corsi di pietre sfalsate, coi buchi di porte e finestre (t0, t1, y0, y1)"""
    f.b(0, 0.035, 0.7, F1 - 0.2, -half, half, JOINT)
    row, y = 0, 0.72
    while y < F1 - 0.25:
        y1 = min(y + 0.42, F1 - 0.22)
        cuts = sorted([(a, b) for a, b, q0, q1 in holes if y1 > q0 + 0.02 and y < q1 - 0.02])
        t, spans = -half, []
        for a, b in cuts:
            spans.append((t, a)); t = b
        spans.append((t, half))
        for a, b in spans:
            if b - a < 0.08:
                continue
            n = max(1, round((b - a) / 1.0))
            w = (b - a) / n
            edge = [a] + [a + w * (i + (0.0 if row % 2 else 0.5)) for i in range(n + 1)] + [b]
            edge = sorted(e for e in set(edge) if a <= e <= b)
            for t0, t1 in zip(edge, edge[1:]):
                if t1 - t0 < 0.06:
                    continue
                q = rnd.uniform(0.93, 1.05)
                f.b(0.03, 0.09, y + 0.014, y1 - 0.014, t0 + 0.014, t1 - 0.014, tuple(v * q for v in LIME))
        y, row = y1, row + 1


def arched(f, t, y, w, h, lit=False):
    """finestra ad arco del piano terra: vetro, telaio, conci a raggiera con la chiave, davanzale, inferriata bombata"""
    hw, r = w / 2, w / 2
    top = y + h
    f.b(0.0, 0.05, y, top, t - hw, t + hw, DARK)
    n = 12
    arc = [(top + r * math.sin(math.pi * i / n), t + r * math.cos(math.pi * i / n)) for i in range(n + 1)]
    f.quad(0.05, arc, DARK)
    for s in (-1, 1):  # le tende dietro il vetro
        f.b(0.05, 0.056, y + 0.05, top, t + s * (hw - 0.02), t + s * (hw - 0.26), CURTAIN)
    for a in (-hw + 0.03, 0, hw - 0.03):
        f.b(0.05, 0.085, y, top + (r - 0.04 if a == 0 else 0), t + a - 0.03, t + a + 0.03, BRONZE)
    for q in (y + 0.03, y + h * 0.5, top):
        f.b(0.05, 0.085, q - 0.03, q + 0.03, t - hw, t + hw, BRONZE)
    m = 9
    for i in range(m):  # i conci
        a0, a1 = math.pi * i / m + 0.012, math.pi * (i + 1) / m - 0.012
        big = i == m // 2
        r1 = r + (0.42 if big else 0.3)
        d = 0.2 if big else 0.13
        pts = [(top + q * math.sin(a), t + q * math.cos(a)) for q, a in ((r, a0), (r1, a0), (r1, a1), (r, a1))]
        c = LIME_L if big else tuple(v * (1.0 if i % 2 else 0.94) for v in LIME)
        f.quad(d, pts, c)
        for (y0, t0), (y1, t1) in zip(pts, pts[1:] + pts[:1]):
            v = [(q[0], -q[2], q[1]) for q in (f.p(0.02, y0, t0), f.p(0.02, y1, t1), f.p(d, y1, t1), f.p(d, y0, t0))]
            f.P._add(v, [(0, 1, 2, 3)], LIME_D, mottle=0.0, dirt=False)
            f.P._add(v, [(3, 2, 1, 0)], LIME_D, mottle=0.0, dirt=False)
    f.b(0, 0.26, y - 0.12, y, t - hw - 0.16, t + hw + 0.16, LIME_L)
    for s in (-1, 1):
        f.b(0, 0.18, y - 0.3, y - 0.12, t + s * (hw - 0.02), t + s * (hw + 0.12), LIME_D)
    cnt = 7
    for i in range(cnt):  # l'inferriata: le sbarre si gonfiano in basso
        a = t - hw + 0.06 + (w - 0.12) * i / (cnt - 1)
        up = top + math.sqrt(max(0, r * r - (a - t) ** 2)) - 0.03
        f.bar((0.13, y + 0.62, a), (0.13, up, a), 0.013, IRON)
        f.bar((0.13, y + 0.62, a), (0.27, y + 0.32, a), 0.013, IRON)
        f.bar((0.27, y + 0.32, a), (0.13, y + 0.03, a), 0.013, IRON)
    for q, d in ((y + 0.32, 0.27), (y + 0.64, 0.13), (y + h * 0.62, 0.13), (top, 0.13)):
        f.bar((d, q, t - hw), (d, q, t + hw), 0.015, IRON)


def sash(f, t, y, w, h, hood='arco', lit=False, L=None):
    """finestra del primo piano: cornice a orecchie, timpano, davanzale sulle mensole, ringhierina"""
    hw = w / 2
    f.b(0, 0.02, y, y + h, t - hw, t + hw, DARK)
    if lit:
        Face(L, f.s).b(0.018, 0.026, y + 0.05, y + h - 0.05, t - hw + 0.05, t + hw - 0.05, (1.0, 0.8, 0.46))
    for s in (-1, 1):
        f.b(0, 0.1, y, y + h, t + s * hw, t + s * (hw + 0.17), LIME_L)
        f.b(0, 0.12, y + h - 0.22, y + h + 0.17, t + s * hw, t + s * (hw + 0.23), LIME_L)
        f.b(0.02, 0.05, y, y + h, t + s * hw, t + s * (hw - 0.055), WHITE)
    f.b(0, 0.1, y + h, y + h + 0.17, t - hw, t + hw, LIME_L)
    f.b(0.02, 0.055, y, y + h, t - 0.035, t + 0.035, WHITE)
    f.b(0.02, 0.055, y + h * 0.66, y + h * 0.66 + 0.06, t - hw, t + hw, WHITE)
    f.b(0, 0.24, y - 0.1, y, t - hw - 0.24, t + hw + 0.24, LIME_L)
    for s in (-1, 1):
        f.b(0, 0.17, y - 0.28, y - 0.1, t + s * (hw + 0.02), t + s * (hw + 0.16), LIME_D)
    q = y + h + 0.17
    e = hw + 0.3
    f.b(0, 0.22, q, q + 0.07, t - e, t + e, LIME_L)
    if hood == 'arco':
        n = 10
        for i in range(n):
            a0, a1 = math.pi * i / n, math.pi * (i + 1) / n
            p0, p1 = (q + 0.07 + 0.3 * math.sin(a0), t + e * math.cos(a0)), (q + 0.07 + 0.3 * math.sin(a1), t + e * math.cos(a1))
            f.quad(0.09, [(q + 0.07, p0[1]), p0, p1, (q + 0.07, p1[1])], LIME)
            f.bar((0.13, *p0), (0.13, *p1), 0.055, LIME_L)
    elif hood == 'punta':
        f.quad(0.09, [(q + 0.07, t - e), (q + 0.07, t + e), (q + 0.42, t)], LIME)
        for s in (-1, 1):
            f.bar((0.13, q + 0.08, t + s * e), (0.13, q + 0.42, t), 0.055, LIME_L)
    n = max(5, round(w / 0.15))
    for i in range(n + 1):
        a = t - hw + w * i / n
        f.bar((0.2, y, a), (0.2, y + 0.55, a), 0.01, IRON, 4)
    for u in (0.08, 0.55):
        f.bar((0.2, y + u, t - hw), (0.2, y + u, t + hw), 0.015, IRON, 5)
    for s in (-1, 1):
        f.bar((0, y + 0.55, t + s * hw), (0.2, y + 0.55, t + s * hw), 0.015, IRON, 5)


def column(P, x, z, y0, y1):
    """colonna scanalata con la base attica e il capitello ionico"""
    gbox(P, x - 0.4, x + 0.4, y0, y0 + 0.13, z - 0.4, z + 0.4, LIME_L, **k)
    for a, b, r0, r1 in ((0.13, 0.22, 0.39, 0.39), (0.22, 0.28, 0.35, 0.33), (0.28, 0.36, 0.36, 0.36)):
        gcyl(P, x, z, y0 + a, y0 + b, r0, LIME_L, seg=20, r1=r1, **k)
    n, h0, h1 = 16, y0 + 0.36, y1 - 0.42
    rows = [(h0, 0.31), (h0 + (h1 - h0) * 0.35, 0.305), (h1, 0.262)]
    v = []
    for y, r in rows:
        for i in range(n * 2):
            a = math.pi * i / n
            q = r if i % 2 else r * 0.9
            v.append((x + q * math.cos(a), -(z + q * math.sin(a)), y))
    m = n * 2
    faces = [(j * m + i, j * m + (i + 1) % m, (j + 1) * m + (i + 1) % m, (j + 1) * m + i) for j in range(2) for i in range(m)]
    P._add(v, [tuple(reversed(f)) for f in faces], LIME, mottle=0.0, dirt=False)
    gcyl(P, x, z, h1, h1 + 0.07, 0.3, LIME_L, seg=20, **k)
    gcyl(P, x, z, h1 + 0.07, h1 + 0.2, 0.28, LIME, seg=20, r1=0.35, **k)
    for s in (-1, 1):  # le volute
        for q in (-1, 1):
            gtube(P, (x + q * 0.3, h1 + 0.15, z + s * 0.32), (x + q * 0.36, h1 + 0.15, z + s * 0.32), 0.13, LIME_L, seg=14, **k)
            gtube(P, (x + q * 0.36, h1 + 0.15, z + s * 0.32), (x + q * 0.375, h1 + 0.15, z + s * 0.32), 0.05, LIME_D, seg=10, **k)
        gtube(P, (x - 0.3, h1 + 0.15, z + s * 0.32), (x + 0.3, h1 + 0.15, z + s * 0.32), 0.1, LIME, seg=12, **k)
    gbox(P, x - 0.38, x + 0.38, y1 - 0.15, y1, z - 0.4, z + 0.4, LIME_L, **k)


def lion(P, x, z, y):
    """il leone accucciato sul muretto, che guarda la strada"""
    c, d = LIME_L, LIME_D
    B = lambda px, py, pz, rx, ry, rz, q=c, seg=12: P.blob(px, -pz, py, rx, rz, ry, q, seg=seg, rings=8, **k)
    gbox(P, x - 0.72, x + 0.62, y, y + 0.09, z - 0.3, z + 0.3, d, **k)
    y += 0.09
    B(x - 0.12, y + 0.24, z, 0.5, 0.22, 0.2)
    B(x - 0.45, y + 0.24, z, 0.25, 0.24, 0.24)
    B(x + 0.2, y + 0.38, z, 0.24, 0.32, 0.25, d)
    B(x + 0.28, y + 0.6, z, 0.2, 0.27, 0.26, d)
    B(x + 0.38, y + 0.62, z, 0.15, 0.17, 0.155)
    B(x + 0.51, y + 0.56, z, 0.085, 0.075, 0.09)
    B(x + 0.585, y + 0.6, z, 0.022, 0.025, 0.035, GRANITE, 8)
    for s in (-1, 1):
        B(x + 0.475, y + 0.67, z + s * 0.065, 0.025, 0.025, 0.025, GRANITE, 7)
        B(x + 0.3, y + 0.81, z + s * 0.14, 0.045, 0.06, 0.05, c, 8)
        gtube(P, (x + 0.12, y + 0.08, z + s * 0.17), (x + 0.52, y + 0.07, z + s * 0.17), 0.072, c, seg=10, **k)
        B(x + 0.55, y + 0.07, z + s * 0.17, 0.09, 0.07, 0.085)
        B(x - 0.35, y + 0.12, z + s * 0.22, 0.26, 0.12, 0.08)
    pts = [(-0.66, 0.2, 0), (-0.72, 0.1, 0.12), (-0.6, 0.06, 0.24), (-0.4, 0.06, 0.29)]
    for a, b in zip(pts, pts[1:]):
        gtube(P, (x + a[0], y + a[1], z + a[2]), (x + b[0], y + b[1], z + b[2]), 0.035, c, seg=8, **k)


def lamp(P, L, x, y, z, s=1.0):
    """lanterna di ferro a sei lati, con la luce dentro"""
    gcyl(P, x, z, y, y + 0.05 * s, 0.1 * s, IRON, seg=6, **k)
    gcyl(P, x, z, y + 0.42 * s, y + 0.47 * s, 0.17 * s, IRON, seg=6, **k)
    gcyl(P, x, z, y + 0.47 * s, y + 0.62 * s, 0.15 * s, IRON, seg=6, r1=0.02, **k)
    for i in range(6):
        a = i * math.pi / 3
        gtube(P, (x + 0.09 * s * math.cos(a), y + 0.05 * s, z + 0.09 * s * math.sin(a)), (x + 0.145 * s * math.cos(a), y + 0.42 * s, z + 0.145 * s * math.sin(a)), 0.009, IRON, seg=4, **k)
    gcyl(L, x, z, y + 0.06 * s, y + 0.4 * s, 0.07 * s, (1.0, 0.86, 0.56), seg=6, r1=0.11 * s, **k)


def front(r, col, P, L, rnd):
    f = Face(P, 'x+')
    holes = []
    for s in (-1, 1):
        for t in (s * 5.75, s * 8.35):
            arched(f, t, 1.35, 1.35, 1.35)
            holes.append((t - 1.0, t + 1.0, 1.05, 3.8) if False else (t - 0.72, t + 0.72, 1.22, 2.72))
            holes.append((t - 0.98, t + 0.98, 2.7, 3.78))
    holes.append((-1.45, 1.45, 0, 3.6))
    ashlar(f, HZ, holes, rnd)
    # primo piano
    for i, t in enumerate((-8.35, -5.75, -2.7, 0, 2.7, 5.75, 8.35)):
        sash(f, t, 4.75, 1.2, 1.35, 'punta' if abs(t) in (5.75,) else 'arco', lit=i in (1, 4), L=L)
    # ---- il portone: cornice di pietra, due ante di bronzo a riquadri, il sopraluce coi raggi ----
    b0 = PORCH
    f.b(0, 0.06, b0, 3.3, -0.98, 0.98, IRON)
    for s in (-1, 1):
        f.b(0, 0.24, b0, 3.35, s * 0.98, s * 1.36, LIME_L)
        f.b(0, 0.3, b0, b0 + 0.32, s * 0.96, s * 1.42, GRANITE_L)
        f.b(0.24, 0.27, b0 + 0.45, 3.15, s * 1.08, s * 1.26, LIME)
        f.b(0, 0.34, 3.35, 3.62, s * 1.08, s * 1.3, LIME_D)       # le mensole
        f.b(0.06, 0.12, b0 + 0.02, 2.72, s * 0.012, s * 0.96, BRONZE)
        for y0, y1 in ((b0 + 0.12, 1.0), (1.1, 1.9), (2.0, 2.62)):
            f.b(0.12, 0.145, y0, y1, s * 0.1, s * 0.88, BRONZE_L)
            f.b(0.145, 0.155, y0 + 0.06, y1 - 0.06, s * 0.16, s * 0.82, BRONZE)
            for yy in (y0 + 0.03, y1 - 0.03):
                for tt in (0.13, 0.85):
                    P.blob(*[(q[0], -q[2], q[1]) for q in [f.p(0.15, yy, s * tt)]][0], 0.018, 0.018, 0.018, GOLD, seg=7, rings=4, **k)
        f.bar((0.24, 1.15, s * 0.07), (0.24, 1.75, s * 0.07), 0.02, GOLD, 8)
        for yy in (1.2, 1.7):
            f.bar((0.12, yy, s * 0.07), (0.24, yy, s * 0.07), 0.014, GOLD, 6)
        f.b(0.12, 0.14, b0 + 0.02, b0 + 0.1, s * 0.03, s * 0.94, GOLD)
    f.b(0, 0.26, 3.35, 3.62, -1.36, 1.36, LIME_L)
    f.b(0, 0.42, 3.62, 3.74, -1.52, 1.52, LIME_L)
    f.b(0, 0.36, 3.74, 3.8, -1.45, 1.45, LIME_D)
    f.b(0.06, 0.1, 2.72, 2.8, -0.98, 0.98, BRONZE_L)
    Face(L, 'x+').b(0.06, 0.07, 2.8, 3.32, -0.96, 0.96, (0.95, 0.75, 0.42))
    for i in range(9):
        a = math.pi * i / 8
        f.bar((0.09, 2.8, 0), (0.09, min(3.32, 2.8 + 0.95 * math.sin(a)), 0.95 * math.cos(a) if math.sin(a) < 0.55 else 0.52 * math.cos(a) / math.sin(a)), 0.012, BRONZE_L, 5)
    # zerbino, targa del cambio, orario, cassetta dei versamenti
    gbox(P, HX + 0.35, HX + 1.1, b0, b0 + 0.02, -0.85, 0.85, (0.33, 0.09, 0.09), **k)
    east = lambda d, y, t: Matrix.Translation(f.p(d, y, t)) @ Matrix.Rotation(math.pi / 2, 4, 'Y')
    f.b(0.08, 0.12, 1.5, 2.3, -2.62, -1.72, (0.12, 0.2, 0.16))
    f.b(0.07, 0.11, 1.46, 2.34, -2.66, -1.68, GOLD)
    for i, (t, sz, c) in enumerate((('SCHIMB VALUTAR', 0.085, GOLD), ('ОБМЕН ВАЛЮТЫ', 0.085, WHITE), ('USD   4.65', 0.1, WHITE), ('DEM   3.05', 0.1, WHITE))):
        S.text(f'scritta_cambio{i}', t, sz, r, col, c, east(0.125, 2.16 - i * 0.16, -2.17), extrude=0.0)
    f.b(0.07, 0.11, 1.55, 2.2, 1.78, 2.4, BRONZE)
    for i, t in enumerate(('L–V  9–16', 'ПН–ПТ', 'S, D  închis')):
        S.text(f'scritta_ora{i}', t, 0.085, r, col, GOLD, east(0.115, 2.02 - i * 0.17, 2.09), extrude=0.0)
    f.b(0.06, 0.2, 1.1, 1.62, -4.75, -4.3, STEEL)
    f.b(0.2, 0.23, 1.38, 1.5, -4.69, -4.36, IRON)
    f.b(0.2, 0.21, 1.16, 1.3, -4.66, -4.39, GREEN)
    # ---- il portico: piano, scalini, muretti coi leoni, colonne, trabeazione e frontone ----
    gbox(P, HX, PX - 0.02, 0, PORCH - 0.05, -4.1, 4.1, GRANITE_L, **k)
    n = 8
    for i in range(3):
        for j in range(n):
            x0, z0 = HX + i * 0.9, -4.15 + j * 8.3 / n
            q = 1.0 if (i + j) % 2 else 0.9
            gbox(P, x0, x0 + 0.895 + (0.03 if i == 2 else 0), PORCH - 0.05, PORCH, z0 + 0.004, z0 + 8.3 / n - 0.004, tuple(v * q for v in STEP), **k)
    for i in range(2):
        top, x1 = PORCH - 0.15 * (i + 1), PX + 0.34 * (i + 1)
        gbox(P, HX, x1 - 0.03, 0, top - 0.04, -4.1, 4.1, GRANITE_L, **k)
        gbox(P, PX - 0.1, x1, top - 0.04, top, -4.12, 4.12, STEP, **k)
        gcol(f'col_scalino{i}', PX - 0.05, x1, 0, top, -4.1, 4.1, r, col)
    gcol('col_portico', HX, PX, 0, PORCH, -4.1, 4.1, r, col)
    for s in (-1, 1):
        a, b = sorted((s * 4.1, s * 4.85))
        gbox(P, HX, 9.5, 0, 0.78, a, b, LIME, **k)
        gbox(P, HX, 9.56, 0, 0.2, a - 0.03, b + 0.03, GRANITE, **k)
        gbox(P, HX, 9.58, 0.78, 0.88, a - 0.05, b + 0.05, LIME_L, **k)
        lion(P, 8.8, s * 4.475, 0.88)
        gcol(f'col_muretto{s}', HX, 9.55, 0, 0.88, a, b, r, col)
        gcol(f'col_leone{s}', 8.1, 9.4, 0.88, 1.7, a + 0.1, b - 0.1, r, col)
    CY = 5.55
    for i, z in enumerate((-3.6, -1.75, 1.75, 3.6)):
        column(P, 8.2, z, PORCH, CY)
        gcol(f'col_colonna{i}', 7.88, 8.52, PORCH, CY, z - 0.32, z + 0.32, r, col)
        if abs(z) > 3:   # le lesene dietro
            f.b(0, 0.16, PORCH, CY, z - 0.28, z + 0.28, LIME)
            f.b(0, 0.2, PORCH, PORCH + 0.35, z - 0.32, z + 0.32, LIME_L)
            f.b(0, 0.2, CY - 0.2, CY, z - 0.32, z + 0.32, LIME_L)
    gbox(P, HX - 0.05, 8.55, CY, CY + 0.18, -4.0, 4.0, LIME_L, **k)
    gbox(P, HX - 0.05, 8.52, CY + 0.18, CY + 0.78, -3.97, 3.97, LIME, **k)
    gbox(P, HX - 0.05, 8.7, CY + 0.78, CY + 0.88, -4.15, 4.15, LIME_L, **k)
    z = -4.0
    while z < 3.95:
        gbox(P, 8.52, 8.66, CY + 0.69, CY + 0.78, z, z + 0.1, LIME_L, **k)
        z += 0.2
    gbox(P, HX - 0.05, 8.82, CY + 0.88, CY + 0.97, -4.27, 4.27, LIME_L, **k)
    S.text('scritta_banca', 'BANCA  NAVI', 0.56, r, col, BRONZE, Matrix.Translation((8.535, CY + 0.3, 0)) @ Matrix.Rotation(math.pi / 2, 4, 'Y'), extrude=0.035)
    y0, y1, e = CY + 0.97, CY + 2.35, 4.27
    def tri(x, a, b, w, c):
        v = [(x, w, a), (x, -w, a), (x, 0, b)]
        P._add(v, [(0, 1, 2)], c, mottle=0.0, dirt=False)
        P._add(v, [(2, 1, 0)], c, mottle=0.0, dirt=False)
    tri(8.5, y0, y1 - 0.1, e - 0.3, LIME)
    for s in (-1, 1):   # le cornici spioventi e le falde di rame
        for (dx, dy, t, c) in ((8.82, 0.0, 0.11, LIME_L), (8.7, -0.12, 0.09, LIME_D)):
            v = [(HX - 0.3, -s * e, y0 + dy), (dx, -s * e, y0 + dy), (dx, 0, y1 + dy), (HX - 0.3, 0, y1 + dy)]
            w = [(a, b, q + t) for a, b, q in v]
            faces = [(0, 1, 2, 3), (7, 6, 5, 4), (1, 5, 6, 2), (0, 4, 5, 1), (3, 2, 6, 7), (0, 3, 7, 4)]
            P._add(v + w, faces if s < 0 else [g[::-1] for g in faces], c, mottle=0.0, dirt=False)
        v = [(HX - 0.3, -s * (e + 0.05), y0 + 0.112), (8.86, -s * (e + 0.05), y0 + 0.112), (8.86, 0, y1 + 0.135), (HX - 0.3, 0, y1 + 0.135)]
        P._add(v, [(0, 1, 2, 3)], COPPER, mottle=0.0, dirt=False)
        P._add(v, [(3, 2, 1, 0)], COPPER, mottle=0.0, dirt=False)
        for i in range(6):
            q = (i + 0.5) / 6
            gtube(P, (HX, y0 + 0.13 + (y1 - y0) * q, s * e * (1 - q)), (8.86, y0 + 0.13 + (y1 - y0) * q, s * e * (1 - q)), 0.018, COPPER_D, seg=5, **k)
    # il timpano: la moneta col grappolo d'uva fra due rami
    for rr, d, c in ((0.46, 0.05, LIME_L), (0.39, 0.07, BRONZE_L), (0.34, 0.085, BRONZE)):
        gtube(P, (8.5, y0 + 0.56, 0), (8.5 + d, y0 + 0.56, 0), rr, c, seg=24, **k)
    for i, m in enumerate((4, 3, 2, 1)):
        for j in range(m):
            P.blob(8.6, -((j - (m - 1) / 2) * 0.115), y0 + 0.66 - i * 0.095, 0.04, 0.056, 0.056, GOLD, seg=8, rings=5, **k)
    gtube(P, (8.6, y0 + 0.7, 0), (8.6, y0 + 0.84, 0.05), 0.014, GOLD, seg=5, **k)
    for s in (-1, 1):
        for i in range(8):
            z, y = s * (0.62 + i * 0.27), y0 + 0.36 - i * 0.02
            for q in (-1, 1):
                P.blob(8.53, -(z + s * 0.05), y + q * 0.075 + 0.02, 0.025, 0.13, 0.045, LIME_L, seg=8, rings=5, **k)
        gtube(P, (8.52, y0 + 0.37, s * 0.5), (8.52, y0 + 0.2, s * 2.75), 0.018, LIME_D, seg=5, **k)
    # il soffitto del portico a cassettoni e la lanterna
    for i in range(6):
        for j in range(2):
            z0, x0 = -3.7 + i * 1.26, 6.25 + j * 1.1
            gbox(P, x0, x0 + 0.9, CY - 0.03, CY, z0, z0 + 1.08, LIME_D, **k)
    gtube(P, (7.3, CY, 0), (7.3, CY - 0.75, 0), 0.014, IRON, seg=5, **k)
    lamp(P, L, 7.3, CY - 1.35, 0, 1.0)
    for s in (-1, 1):  # le lanterne al muro ai lati del portone
        f.bar((0, 2.75, s * 1.62), (0.34, 2.82, s * 1.62), 0.02, IRON)
        f.bar((0, 2.5, s * 1.62), (0.34, 2.8, s * 1.62), 0.013, IRON)
        lamp(P, L, HX + 0.36, 2.2, s * 1.62, 0.85)
    # l'allarme con la lucina, e le due telecamere
    f.b(0.09, 0.32, 4.32, 4.9, 3.98 + 0.42, 4.4 + 0.5, WHITE)
    f.b(0.32, 0.34, 4.4, 4.6, 4.5, 4.8, RED)
    P2 = Face(L, 'x+')
    P2.b(0.32, 0.36, 4.7, 4.8, 4.6, 4.7, (1.0, 0.16, 0.1))
    for s in (-1, 1):
        t = s * 9.55
        f.bar((0.08, 3.62, t), (0.4, 3.7, t), 0.025, STEEL)
        f.b(0.3, 0.78, 3.58, 3.76, t - 0.08, t + 0.08, WHITE)
        f.b(0.78, 0.8, 3.61, 3.73, t - 0.055, t + 0.055, IRON)


def sides(P, L, rnd):
    for q, s in enumerate(('z+', 'z-')):
        f = Face(P, s)
        ts = (-3.9, 0, 3.9)
        holes = [h for t in ts for h in ((t - 0.66, t + 0.66, 1.42, 2.62), (t - 0.92, t + 0.92, 2.6, 3.62))]
        for t in ts:
            arched(f, t, 1.55, 1.2, 1.15)
        ashlar(f, HX, holes, rnd)
        for i, t in enumerate(ts):
            sash(f, t, 4.75, 1.1, 1.35, 'piatto', lit=(q + i) == 2, L=L)
        # pluviali di rame coi collari
        for t in (-5.55, 5.55):
            f.bar((0.2, 0.25, t), (0.2, F2 - 0.1, t), 0.06, COPPER_D, 10)
            f.bar((0.2, 0.25, t), (0.42, 0.08, t), 0.06, COPPER_D, 10)
            f.b(0.08, 0.34, F2 - 0.32, F2 - 0.02, t - 0.15, t + 0.15, COPPER)
            for y in (1.2, 3.0, 5.0):
                f.b(0.05, 0.28, y, y + 0.05, t - 0.08, t + 0.08, IRON)
    # un manifesto strappato e il contatore, dove passa la gente
    f = Face(P, 'z+')
    f.b(0.09, 0.26, 1.1, 1.75, 1.7, 2.2, (0.5, 0.53, 0.5))
    f.b(0.26, 0.27, 1.42, 1.62, 1.8, 2.1, DARK)
    f.bar((0.16, 1.75, 1.95), (0.16, F1, 1.95), 0.02, IRON)
    f = Face(P, 'z-')
    for a, y, c in ((-2.4, 1.3, (0.75, 0.66, 0.4)), (-1.85, 1.42, (0.55, 0.3, 0.26))):
        f.b(0.09, 0.096, y, y + 0.66, a, a + 0.47, c)
        f.b(0.096, 0.1, y + 0.42, y + 0.56, a + 0.06, a + 0.41, IRON)
        for i in range(3):
            f.b(0.096, 0.1, y + 0.1 + i * 0.09, y + 0.13 + i * 0.09, a + 0.06, a + 0.38, WHITE)


def back(r, col, P, L, rnd):
    f = Face(P, 'x-')
    holes = [(-6.1, -3.9, 0, 3.0), (0.6, 4.4, 0, 3.4)]
    for t in (-8.4, -1.7, 7.9):
        arched(f, t, 1.7, 1.1, 0.95)
        holes += [(t - 0.61, t + 0.61, 1.57, 2.67), (t - 0.87, t + 0.87, 2.65, 3.55)]
    ashlar(f, HZ, holes, rnd)
    for i, t in enumerate((-8.4, -5.0, -1.7, 2.5, 7.9)):
        sash(f, t, 4.75, 1.1, 1.35, 'piatto', lit=i == 3, L=L)
    # ---- l'uscita sul retro (BANK_OUT.retro): porta blindata, pensilina di lamiera, faretto, campanello ----
    c = -5.0
    f.b(0, 0.07, 0.15, 2.75, c - 0.95, c + 0.95, LIME_L)
    f.b(0.05, 0.12, 0.15, 2.5, c - 0.68, c + 0.68, IRON)
    f.b(0.1, 0.17, 0.18, 2.45, c - 0.63, c + 0.63, GREEN)
    for y0, y1 in ((0.32, 1.15), (1.3, 2.3)):
        f.b(0.17, 0.19, y0, y1, c - 0.5, c + 0.5, (0.25, 0.36, 0.31))
    for y in (0.45, 0.95, 1.5, 2.15):
        for t in (-0.55, -0.18, 0.18, 0.55):
            P.blob(*[(q[0], -q[2], q[1]) for q in [f.p(0.19, y, c + t)]][0], 0.022, 0.022, 0.022, STEEL, seg=7, rings=4, **k)
    f.b(0.17, 0.22, 1.72, 1.86, c - 0.16, c + 0.16, IRON)
    f.b(0.17, 0.24, 1.15, 1.4, c + 0.42, c + 0.56, STEEL)
    f.bar((0.24, 1.3, c + 0.49), (0.24, 1.3, c + 0.3), 0.018, STEEL)
    f.b(0.09, 0.14, 1.35, 1.6, c + 1.12, c + 1.28, WHITE)
    f.b(0.14, 0.15, 1.45, 1.52, c + 1.17, c + 1.23, RED)
    S.text('scritta_servizio', 'INTRARE DE SERVICIU', 0.12, r, col, IRON, Matrix.Translation(f.p(0.075, 2.58, c)) @ Matrix.Rotation(-math.pi / 2, 4, 'Y'), extrude=0.0)
    gbox(P, -HX - 1.3, -HX, 0, 0.15, c - 1.2, c + 1.2, STEP, **k)
    gcol('col_soglia', -HX - 1.3, -HX, 0, 0.15, c - 1.2, c + 1.2, r, col)
    for i in range(9):
        t0 = c - 1.2 + i * 2.4 / 9
        gbox(P, -HX - 1.25, -HX - 0.02, 2.97, 3.0, t0, t0 + 0.24, COPPER if i % 2 else COPPER_D, rot=(0, 0, 0.14), **k)
    for s in (-1, 1):
        f.bar((0.05, 2.45, c + s * 1.08), (1.1, 2.86, c + s * 1.08), 0.02, IRON)
    f.b(0.09, 0.3, 3.3, 3.42, c - 0.1, c + 0.1, IRON)
    Face(L, 'x-').b(0.14, 0.32, 3.27, 3.3, c - 0.09, c + 0.09, (1.0, 0.9, 0.66))
    # ---- il portone del furgone dei valori: serranda chiusa, paracarri a strisce ----
    f.b(0, 0.12, 0, 3.4, 0.6, 0.85, LIME_L)
    f.b(0, 0.12, 0, 3.4, 4.15, 4.4, LIME_L)
    f.b(0, 0.14, 3.15, 3.4, 0.6, 4.4, LIME_L)
    y, i = 0.05, 0
    while y < 3.12:
        f.b(0.02, 0.075, y, y + 0.115, 0.85, 4.15, (0.42, 0.46, 0.47) if i % 2 else (0.37, 0.41, 0.42))
        y, i = y + 0.125, i + 1
    f.b(0.07, 0.11, 0.5, 0.62, 2.2, 2.8, IRON)
    f.b(0.09, 0.12, 0.35, 0.5, 2.42, 2.58, GOLD)
    for t in (0.72, 4.28):
        x = -HX - 0.45
        for i in range(5):
            gcyl(P, x, t, i * 0.18, (i + 1) * 0.18, 0.11, (0.85, 0.68, 0.14) if i % 2 else IRON, seg=10, **k)
        gcol(f'col_paracarro{t}', x - 0.12, x + 0.12, 0, 0.9, t - 0.12, t + 0.12, r, col)
    # il condizionatore, la scala antincendio che non arriva a terra
    f.b(0.09, 0.5, 3.0, 3.62, 5.6, 6.6, (0.82, 0.8, 0.74))
    f.bar((0.5, 3.31, 5.95), (0.515, 3.31, 5.95), 0.24, IRON, 16)
    for t in (5.65, 6.5):
        f.b(0.05, 0.52, 2.95, 3.0, t, t + 0.05, IRON)
    for t in (9.0, 9.5):
        f.bar((0.32, 2.7, t), (0.32, H + 1.1, t), 0.022, IRON)
        for y in (3.0, 5.2, 7.2):
            f.bar((0.0, y, t), (0.32, y, t), 0.018, IRON)
    for i in range(18):
        f.bar((0.32, 2.8 + i * 0.31, 9.0), (0.32, 2.8 + i * 0.31, 9.5), 0.014, IRON, 5)


def roof(P, L, rnd):
    # cornicione su tutti e quattro i lati, coi modiglioni; attico, balaustra, tetto di rame
    for s in ('x+', 'x-', 'z+', 'z-'):
        f = Face(P, s)
        half = HZ if s[0] == 'x' else HX
        f.b(0, 0.09, F1 - 0.2, F1 + 0.12, -half - 0.09, half + 0.09, LIME_L)
        f.b(0, 0.16, F1 + 0.12, F1 + 0.2, -half - 0.16, half + 0.16, LIME_L)
        f.b(0, 0.05, 4.32, 4.45, -half - 0.05, half + 0.05, LIME_D)
        for y0, y1, d in ((F2, F2 + 0.14, 0.08), (F2 + 0.3, F2 + 0.42, 0.46), (F2 + 0.42, F2 + 0.52, 0.55), (F2 + 0.52, F2 + 0.6, 0.6)):
            f.b(-0.05, d, y0, y1, -half - d, half + d, LIME_L)
        n = round(half * 2 / 0.5)
        for i in range(n + 1):
            t = -half + 0.1 + i * (half * 2 - 0.2) / n
            if s == 'x+' and abs(t) < 4.3:
                continue
            f.b(0, 0.38, F2 + 0.16, F2 + 0.3, t - 0.08, t + 0.08, LIME)
        # il primo piano: gli spigoli a conci
        for e in (-1, 1):
            for i in range(6):
                w = 0.62 if i % 2 else 0.42
                f.b(0, 0.05, 4.47 + i * 0.42, 4.86 + i * 0.42, e * (half + 0.05), e * (half - w), LIME_L)
        # balaustra: plinti, balaustrini, corrimano
        y = F2 + 0.6
        f.b(-0.32, 0.02, y, y + 0.16, -half, half, LIME)
        f.b(-0.3, 0.0, y + 0.68, y + 0.8, -half, half, LIME_L)
        step = 2.5 if s[0] == 'x' else 2.4
        m = round(half * 2 / step)
        for i in range(m + 1):
            t = -half + 0.16 + i * (half * 2 - 0.32) / m
            f.b(-0.35, 0.05, y, y + 0.88, t - 0.2, t + 0.2, LIME_L)
        for i in range(round(half * 2 / 0.27)):
            t = -half + 0.14 + i * 0.27
            q = f.p(-0.15, 0, t)
            for a, b, r0, r1 in ((0.16, 0.36, 0.045, 0.085), (0.36, 0.68, 0.085, 0.04)):
                gcyl(P, q[0], q[2], y + a, y + b, r0, LIME_L, seg=7, r1=r1, **k)
    y = F2 + 0.6
    gbox(P, -HX + 0.3, HX - 0.3, y, y + 0.12, -HZ + 0.3, HZ - 0.3, GRANITE, **k)
    # il lucernario, i camini, l'antenna
    gbox(P, -1.6, 1.6, y + 0.1, y + 0.7, -3, 3, LIME_D, **k)
    for s in (-1, 1):
        v = [(s * 1.7, 3.1, y + 0.7), (s * 1.7, -3.1, y + 0.7), (0, -2.2, y + 1.6), (0, 2.2, y + 1.6)]
        P._add(v, [(0, 1, 2, 3)], (0.3, 0.42, 0.46), mottle=0.0, dirt=False)
        P._add(v, [(3, 2, 1, 0)], (0.3, 0.42, 0.46), mottle=0.0, dirt=False)
        v = [(-1.7, s * 3.1, y + 0.7), (1.7, s * 3.1, y + 0.7), (0, s * 2.2, y + 1.6)]
        P._add(v, [(0, 1, 2)], (0.27, 0.39, 0.43), mottle=0.0, dirt=False)
        P._add(v, [(2, 1, 0)], (0.27, 0.39, 0.43), mottle=0.0, dirt=False)
        for i in range(7):
            q = -3 + i
            gtube(P, (s * 1.7, y + 0.71, q), (0, y + 1.61, q * 0.72), 0.03, COPPER_D, seg=5, **k)
        gbox(P, -3.9, -3.1, y + 0.1, y + 1.7, s * 6.5 - 0.4, s * 6.5 + 0.4, (0.55, 0.32, 0.22), **k)
        gbox(P, -4.0, -3.0, y + 1.7, y + 1.84, s * 6.5 - 0.5, s * 6.5 + 0.5, LIME_L, **k)
        for q in (-0.18, 0.18):
            gcyl(P, -3.5 + q, s * 6.5, y + 1.84, y + 2.15, 0.11, (0.6, 0.34, 0.24), seg=9, **k)
    gtube(P, (0, y + 1.6, -2.2), (0, y + 1.6, 2.2), 0.05, COPPER, seg=8, **k)
    gtube(P, (-2.6, y, 3.8), (-2.6, y + 3.2, 3.8), 0.025, STEEL, seg=6, **k)
    for i in range(5):
        gtube(P, (-2.6, y + 2.2 + i * 0.2, 3.4 + i * 0.04), (-2.6, y + 2.2 + i * 0.2, 4.2 - i * 0.04), 0.01, STEEL, seg=4, **k)


def banca_navi():
    r, col = fk.root('banca-navi')
    P, L = fk.Part(11), fk.Part(12)
    rnd = random.Random(8)
    gbox(P, -HX, HX, 0, F2 + 0.6, -HZ, HZ, LIME, **k)
    # lo zoccolo di granito a lastre
    for s in ('x+', 'x-', 'z+', 'z-'):
        f = Face(P, s)
        half = HZ if s[0] == 'x' else HX
        n = round(half * 2 / 1.25)
        for i in range(n):
            a, b = -half + i * half * 2 / n, -half + (i + 1) * half * 2 / n
            if s == 'x-' and (b > 0.85 and a < 4.15 or b > -5.68 and a < -4.32):
                continue
            f.b(0, 0.14, 0, 0.62, a + 0.008, b - 0.008, GRANITE if i % 2 else GRANITE_L)
        if s != 'x-':
            f.b(0, 0.17, 0.62, 0.7, -half - 0.17, half + 0.17, GRANITE)
    front(r, col, P, L, rnd)
    sides(P, L, rnd)
    back(r, col, P, L, rnd)
    roof(P, L, rnd)
    P.make('guscio', r, col)
    L.make('luce_finestre', r, col)
    gcol('col_corpo', -HX, HX, 0, H + 0.6, -HZ, HZ, r, col)
    gcol('col_tettoia', HX, 8.6, 5.55, 6.6, -4, 4, r, col)
    return [r]


ASSETS = {'banca-navi': banca_navi}


def run(base, only=None):
    import logging
    logging.disable(logging.INFO)
    out = {}
    for aid, fn in ASSETS.items():
        if only and aid not in only:
            continue
        builtins.fk_new()
        fn()
        fk.lay_out()
        out[aid] = fk.export_all(os.path.join(base, aid), aid)
    return out
