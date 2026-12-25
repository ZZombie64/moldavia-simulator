# Lo stemma moldavo dipinto dalla banda sul palazzo 11: l'aquila con la croce nel becco, il ramo d'ulivo e lo scettro negli
# artigli, lo scudo rosso e blu con la testa del bue, la stella, la rosa e la mezzaluna. Fatto a pennello con gli avanzi di
# quattro barattoli: contorni scuri, un'ala finita meglio dell'altra, due penne mai riempite, colature. È un foglio solo.
# Origine al centro; u verso destra di chi guarda, v in su, metri veri (sul muro sta a 8.6 m da terra).
import math, random
from mathutils import Vector
import fredkit as fk
from muri import Layer, Mesh, blob, mul, noise2, rect, sheet, streak

INK = (0.17, 0.105, 0.075)
B1, B2, B3 = (0.4, 0.23, 0.11), (0.5, 0.31, 0.15), (0.33, 0.18, 0.09)
GOLD = (0.8, 0.5, 0.13)
CREAM = (0.86, 0.8, 0.64)
RED, BLUE = (0.6, 0.12, 0.1), (0.1, 0.19, 0.42)
GREEN, GREEN_D = (0.27, 0.42, 0.2), (0.17, 0.3, 0.15)
Y0 = 8.6


def worn(c, key):
    return lambda u, v: mul(c, 1 + 0.2 * noise2(u * 0.8, v * 0.8, key) + 0.1 * noise2(u * 2.5, v * 2.5, key + 3))


def ell(u, v, a, b, n=10, rot=0.0):
    c, s = math.cos(rot), math.sin(rot)
    pts = [(a * math.cos(2 * math.pi * i / n), b * math.sin(2 * math.pi * i / n)) for i in range(n)]
    return [(u + x * c - y * s, v + x * s + y * c) for x, y in pts]


def feather(u, v, length, w, a, grow=0.0):
    """una penna: parte da (u, v), scende girata di a verso fuori"""
    d, n = (math.sin(a), -math.cos(a)), (math.cos(a), math.sin(a))
    prof = ((-grow, 0.6 * w + grow), (0.6 * length, w + grow), (0.88 * length, 0.66 * w + grow))
    left = [(u + d[0] * l + n[0] * h, v + d[1] * l + n[1] * h) for l, h in prof]
    right = [(u + d[0] * l - n[0] * h, v + d[1] * l - n[1] * h) for l, h in prof]
    tip = length + grow * 1.2
    return left + [(u + d[0] * tip, v + d[1] * tip)] + right[::-1]


def grow(poly, k):
    cx, cy = sum(p[0] for p in poly) / len(poly), sum(p[1] for p in poly) / len(poly)
    out = []
    for x, y in poly:
        d = math.hypot(x - cx, y - cy) or 1
        out.append((x + (x - cx) / d * k, y + (y - cy) / d * k))
    return out


def bar(u0, v0, u1, v1, w):
    d = Vector((u1 - u0, v1 - v0)).normalized()
    n = (-d.y * w / 2, d.x * w / 2)
    return [(u0 - n[0], v0 - n[1]), (u1 - n[0], v1 - n[1]), (u1 + n[0], v1 + n[1]), (u0 + n[0], v0 + n[1])]


def build():
    r, col = fk.root('stemma-moldavo')
    rnd = random.Random(2708)
    L = []

    def shape(poly, color, line=0.1, key=0.0):
        if line:
            L.append(Layer(grow(poly, line), INK))
        L.append(Layer(poly, None if color is None else worn(color, key)))

    # le ali: le penne lunghe, le copritrici, il braccio
    for s in (-1, 1):
        for i in range(7, -1, -1):
            f = i / 7
            u, v = 0.95 + 3.0 * f, 2.05 + 1.25 * math.sin(f * 2.2)
            a = 0.06 + 1.12 * f ** 1.15
            ln = 3.9 - 1.15 * f + rnd.uniform(-0.16, 0.16)
            c = (B1, B2, B3)[(i + (s > 0)) % 3]
            if s > 0 and i in (6, 5):
                c = None  # finito il marrone: restano i contorni
            L.append(Layer(feather(s * u, v, ln, 0.36, s * a, 0.085), INK))
            L.append(Layer(feather(s * u, v, ln, 0.33, s * a), None if c is None else worn(c, i + s)))
        for i in range(4, -1, -1):
            f = i / 4
            u, v = 0.95 + 2.55 * f, 2.35 + 0.95 * math.sin(f * 2.2)
            a = 0.1 + 0.95 * f
            L.append(Layer(feather(s * u, v, 1.7 - 0.2 * f, 0.33, s * a, 0.075), INK))
            L.append(Layer(feather(s * u, v, 1.7 - 0.2 * f, 0.31, s * a), worn(GOLD if i % 2 == 0 else B2, i + 20)))
        arm = [(s * x, y) for x, y in ((0.4, 1.75), (1.6, 2.55), (2.9, 3.05), (4.25, 3.0), (4.65, 3.3), (4.1, 3.72), (2.8, 3.75), (1.4, 3.1), (0.35, 2.55))]
        shape(arm, B1, 0.0)
        for a, b in zip(arm, arm[1:] + arm[:1]):
            L.append(Layer(bar(*a, *b, 0.12), INK))
    # la coda
    for i in (-2, 2, -1, 1, 0):
        shape_c = (B1, B2)[i % 2]
        L.append(Layer(feather(i * 0.24, -1.9, 2.45 - abs(i) * 0.22, 0.36, i * 0.24, 0.085), INK))
        L.append(Layer(feather(i * 0.24, -1.9, 2.45 - abs(i) * 0.22, 0.33, i * 0.24), worn(shape_c, i + 30)))
    # zampe, ramo, scettro
    branch = [(-1.35, -3.25), (-2.5, -2.85), (-4.0, -2.35)]
    for a, b in zip(branch, branch[1:]):
        L.append(Layer(bar(*a, *b, 0.12), B3))
    for i in range(9):
        t = i / 8
        u, v = -1.7 - 2.4 * t, -3.12 + 0.78 * t
        s = 1 if i % 2 else -1
        L.append(Layer(ell(u, v + s * 0.27, 0.38, 0.15, 6, 0.55 * s - 0.35), worn(GREEN if i % 3 else GREEN_D, i)))
    shape(bar(1.2, -3.35, 4.0, -2.45, 0.24), GOLD, 0.0)
    for w in (-1, 1):
        L.append(Layer(bar(1.2 - 0.05 * w, -3.35 + 0.15 * w, 4.0 - 0.05 * w, -2.45 + 0.15 * w, 0.09), INK))
    shape(ell(4.2, -2.38, 0.3, 0.34, 8), GOLD, 0.09)
    for s in (-1, 1):
        shape(feather(s * 0.75, -1.75, 1.35, 0.27, s * 0.55), B2, 0.08)
        for i in (-1, 0, 1):
            L.append(Layer(feather(s * 1.42 + i * 0.16, -2.85, 0.55, 0.1, s * 0.2 + i * 0.35, 0.04), INK))
            L.append(Layer(feather(s * 1.42 + i * 0.16, -2.85, 0.5, 0.085, s * 0.2 + i * 0.35), GOLD))
    # il corpo, il collo, la testa girata a sinistra di chi guarda
    shape(ell(0, 0.1, 1.42, 2.6, 14), B1, 0.11)
    shape([(-0.62, 2.0), (0.6, 2.0), (0.55, 3.3), (0.45, 3.85), (0.05, 4.2), (-0.5, 4.12), (-0.75, 3.75), (-0.62, 3.2)], B2, 0.1)
    shape([(-0.68, 3.92), (-1.05, 3.86), (-1.32, 3.55), (-1.22, 3.42), (-0.95, 3.52), (-0.66, 3.42)], GOLD, 0.07)
    L.append(Layer(ell(-0.36, 3.82, 0.15, 0.14, 7), CREAM))
    L.append(Layer(ell(-0.39, 3.82, 0.07, 0.08, 5), INK))
    for v in (2.35, 2.75, 3.15):
        L.append(Layer(bar(-0.35, v + 0.1, 0.0, v - 0.1, 0.07), B3))
        L.append(Layer(bar(0.0, v - 0.1, 0.35, v + 0.1, 0.07), B3))
    # la croce nel becco
    for g, c in ((0.09, INK), (0.0, GOLD)):
        L.append(Layer(rect(-1.8 - g, -1.56 + g, 2.5 - g, 4.2 + g), c))
        L.append(Layer(rect(-2.2 - g, -1.16 + g, 3.42 - g, 3.68 + g), c))
    # lo scudo: rosso sopra, blu sotto, il filo d'oro
    sh = lambda g: [(-1.38 - g, 1.55 + g), (1.38 + g, 1.55 + g), (1.38 + g, -0.35), (1.0 + g * 0.8, -1.35 - g * 0.5), (0.0, -2.1 - g * 1.2),
                    (-1.0 - g * 0.8, -1.35 - g * 0.5), (-1.38 - g, -0.35)]
    L += [Layer(sh(0.24), INK), Layer(sh(0.14), worn(GOLD, 50)), Layer(sh(0.0), worn(BLUE, 51))]
    L.append(Layer([(-1.38, 1.55), (1.38, 1.55), (1.38, 0.05), (0.5, 0.1), (-0.4, 0.02), (-1.38, 0.08)], worn(RED, 52)))
    # la testa del bue: muso, orecchie, corna
    ox = [(-0.42, 0.28), (0.42, 0.28), (0.4, -0.15), (0.27, -0.8), (0.24, -1.12), (0.0, -1.26), (-0.24, -1.12), (-0.27, -0.8), (-0.4, -0.15)]
    for s in (-1, 1):
        horn = [(s * 0.2, 0.18), (s * 0.55, 0.24), (s * 0.82, 0.52), (s * 0.84, 0.92), (s * 0.62, 1.28), (s * 0.6, 0.86), (s * 0.44, 0.56), (s * 0.12, 0.44)]
        L += [Layer(grow(horn, 0.06), INK), Layer(horn, worn(GOLD, 53)),
              Layer(ell(s * 0.66, 0.02, 0.27, 0.12, 6, -s * 0.35), worn(GOLD, 54))]
    L += [Layer(grow(ox, 0.06), INK), Layer(ox, worn(GOLD, 55))]
    for s in (-1, 1):
        L += [Layer(ell(s * 0.2, -0.08, 0.075, 0.1, 6), INK), Layer(ell(s * 0.11, -1.02, 0.05, 0.07, 5), INK)]
    star = []
    for i in range(16):
        a, q = math.pi * i / 8, (0.4 if i % 2 == 0 else 0.15)
        star.append((math.sin(a) * q, 0.98 + math.cos(a) * q))
    L.append(Layer(star, worn(CREAM, 56)))
    for i in range(5):
        a = 2 * math.pi * i / 5
        L.append(Layer(ell(-0.88 + math.sin(a) * 0.17, -0.55 + math.cos(a) * 0.17, 0.13, 0.13, 6), CREAM))
    L.append(Layer(ell(-0.88, -0.55, 0.08, 0.08, 5), RED))
    moon = [(0.98 + 0.3 * math.cos(a), -0.58 + 0.3 * math.sin(a)) for a in [math.radians(q) for q in range(60, 301, 40)]]
    moon += [(1.06 + 0.2 * math.cos(a), -0.58 + 0.21 * math.sin(a)) for a in [math.radians(q) for q in range(290, 69, -44)]]
    L.append(Layer(moon, CREAM))

    # la mano non è ferma, e la scala nemmeno: tutto un po' storto
    def shake(p):
        u, v = p
        u, v = u + 0.09 * noise2(u * 0.7, v * 0.7, 61), v + 0.09 * noise2(u * 0.7, v * 0.7, 62)
        return (u * 1.12 - 0.016 * v, v * 1.08 + 0.016 * u - 0.1)
    for l in L:
        l.__init__([shake(p) for p in l.poly], l.color, l.mul)

    # le colature del marrone, sotto le penne e lo scudo
    for _ in range(17):
        s = rnd.choice((-1, 1))
        u = s * rnd.uniform(0.3, 3.7)
        v = -1.2 + 0.55 * abs(u) + rnd.uniform(-0.5, 0.3)
        L.append(Layer(streak(rnd, u, v, rnd.uniform(0.5, 1.5), rnd.uniform(0.05, 0.09)), rnd.choice((B3, INK, B1))))
    # la vernice saltata
    for _ in range(20):
        u, v = rnd.uniform(-4.8, 4.8), rnd.uniform(-3.8, 4.2)
        if abs(u) < 1.5 and -2 < v < 1.7:
            continue
        L.append(Layer(blob(rnd, u, v, rnd.uniform(0.1, 0.32), rnd.uniform(0.12, 0.4), 7, 0.4), None))
    for u, v in ((1.2, 1.3), (-1.15, -1.0), (0.55, -1.75)):
        L.append(Layer(blob(rnd, u, v, 0.16, 0.2, 6, 0.4), None))
    # i giunti dei pannelli si vedono sotto, e l'acqua che cola dal tetto
    for u in (-3.333, 0.0, 3.333):
        L.append(Layer(rect(u - 0.055, u + 0.055, -6, 6), (0.6, 0.6, 0.6), True))
    for v in (5.6 - Y0, 8.4 - Y0, 11.2 - Y0):
        L.append(Layer(rect(-7, 7, v - 0.05, v + 0.05), (0.6, 0.6, 0.6), True))
    for u in (-3.9, -2.2, 0.7, 2.6, 4.4):
        L.append(Layer(streak(rnd, u, 5.6, rnd.uniform(2.5, 5.5), rnd.uniform(0.25, 0.5)), (0.72, 0.7, 0.67), True))

    M = Mesh()
    sheet(M, None, rect(-6.6, 6.6, -5.6, 5.4), L, [], 0, to=lambda u, v: Vector((0.0, u, v)), toward=(1, 0, 0))
    M.make('piatto_stemma', r, col)

    # i due faretti che lo illuminano la notte: latte di conserva su un ferro angolare, col filo che pende
    P, G = fk.Part(2709), fk.Part(2710)
    k = dict(dirt=False)
    for s, a in ((-1, 0.0), (1, 0.05)):
        u, v = s * 2.83, -4.84 + a
        P.tube((-0.05, u, v), (1.3, u, v + 0.06), 0.035, (0.44, 0.25, 0.14), seg=4, **k)
        P.tube((0.0, u, v - 0.55), (0.75, u, v + 0.02), 0.022, (0.3, 0.31, 0.31), seg=4, **k)
        c, d = Vector((1.36, u, v + 0.06)), Vector((-0.55, 0, 0.83))
        P.tube(c, c + d * 0.34, 0.16, (0.5, 0.5, 0.46) if s < 0 else (0.5, 0.33, 0.22), seg=8, **k)
        G.tube(c + d * 0.34, c + d * 0.355, 0.13, (1, 0.94, 0.78), seg=8, **k)
        P.tube((1.3, u, v), (0.5, u, v - 0.2), 0.014, (0.07, 0.07, 0.08), seg=3, caps=False, **k)
        P.tube((0.5, u, v - 0.2), (0.0, u + s * 0.3, v - 0.05), 0.014, (0.07, 0.07, 0.08), seg=3, caps=False, **k)
    P.make('faretti', r, col)
    G.make('luce_faretti', r, col)
    return r
