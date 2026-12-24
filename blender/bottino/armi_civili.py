# Le armi dei civili armati (Phil, 24 dicembre): la compatta sovietica del comodino e la doppietta da caccia.
# Colori chiari apposta, perché si vedano in una casa buia: acciaio lucido, legno color miele, ottone.
# Coordinate del gioco (x, y su, z), origine alla base, canna verso +x; il lato più lungo è `size` in shared/src/items.ts.
# Si lancia: armi_civili.run(cartella blender/, [id...]).
import math, builtins
from mathutils import Matrix
from arsenale import G, gempty
fk = builtins.fk

STEEL = (0.62, 0.65, 0.7)
STEEL_L = (0.82, 0.85, 0.88)
STEEL_D = (0.36, 0.38, 0.43)
HOLE = (0.02, 0.02, 0.02)
HONEY = (0.72, 0.4, 0.15)
HONEY_L = (0.86, 0.55, 0.26)
HONEY_D = (0.45, 0.22, 0.08)
BRASS = (0.92, 0.7, 0.26)
LEATHER = (0.62, 0.17, 0.1)
RED = (0.85, 0.12, 0.08)
GRIP = (0.56, 0.17, 0.09)
GRIP_L = (0.7, 0.26, 0.14)
GRIP_D = (0.34, 0.09, 0.05)
RUBBER = (0.32, 0.1, 0.07)


def guard(g, cx, cy, r, rx, col):
    """il ponticello: mezzo anello sotto il grilletto"""
    p = [(cx + rx * math.cos(a), cy - r * math.sin(a), 0) for a in [math.pi * i / 8 for i in range(9)]]
    for a, b in zip(p, p[1:]):
        g.tube(a, b, 0.0032, col, seg=6)


def loft(P, cuts, col):
    """un pezzo solo che passa per tante sezioni a contorno chiuso: [[(x, y, z)…]…], dalla culatta alla bocca"""
    n = len(cuts[0])
    v = [(x, -z, y) for c in cuts for x, y, z in c]
    f = [tuple(reversed(range(n))), tuple(range(len(v) - n, len(v)))]
    for i in range(len(cuts) - 1):
        for j in range(n):
            f.append((i * n + j, i * n + (j + 1) % n, i * n + n + (j + 1) % n, i * n + n + j))
    P._add(v, f, col, dirt=False, mottle=0.05)


def pistola():
    """compatta d'ordinanza sovietica (chiesta da Phil sul tipo della PMM): carrello tondo, canna fissa che sporge
    appena, ponticello grande, sicura sul carrello, guancia unica marrone-rossa che gira dietro, niente scritte"""
    r, col = fk.root('bottino-pistolaVecchia')
    P = fk.Part(700)
    g = G(P, small=True)

    # il carrello: fianchi dritti e schiena tonda; il muso si stringe
    def slide(x, lo, hi, w):
        h = hi - lo
        side = [(lo, 0.86), (lo + h * 0.12, 1), (lo + h * 0.55, 1), (lo + h * 0.78, 0.86), (lo + h * 0.93, 0.55), (hi, 0.2)]
        return [(x, y, z * w) for y, z in side] + [(x, y, -z * w) for y, z in reversed(side)]
    loft(P, [slide(-0.098, 0.119, 0.146, 0.0125), slide(-0.093, 0.115, 0.151, 0.0155), slide(0.05, 0.115, 0.151, 0.0155),
             slide(0.086, 0.114, 0.15, 0.015), slide(0.095, 0.117, 0.147, 0.0125)], STEEL)
    for z in (-1, 1):
        for i in range(8):  # le righe per tirarlo
            g.cbox(-0.087 + i * 0.0048, 0.127, z * 0.0156, 0.0021, 0.021, 0.0014, STEEL_D)
    for i in range(16):  # la schiena zigrinata contro i riflessi
        g.cbox(-0.066 + i * 0.0085, 0.1511, 0, 0.0028, 0.0014, 0.0065, STEEL_D)
    # a destra la finestra col bossolo, a sinistra la sicura e il fermo del carrello
    g.box(-0.014, 0.026, 0.131, 0.1465, 0.0095, 0.0162, HOLE)
    g.tube((-0.009, 0.136, 0.0125), (0.02, 0.136, 0.0125), 0.0048, BRASS)
    g.tube((-0.066, 0.137, -0.0145), (-0.066, 0.137, -0.0185), 0.0068, STEEL_L, seg=10)
    g.cbox(-0.077, 0.1335, -0.0178, 0.024, 0.0065, 0.004, STEEL_L, rot=(0, 0, 0.32))
    g.tube((-0.056, 0.144, -0.0138), (-0.056, 0.144, -0.0158), 0.0026, RED, seg=8)
    g.cbox(-0.026, 0.1105, -0.0158, 0.04, 0.005, 0.0035, STEEL_L)
    g.cbox(-0.044, 0.114, -0.0166, 0.009, 0.0085, 0.005, STEEL_L)
    # canna fissa, mirini piccoli, cane tondo
    g.tube((0.09, 0.136, 0), (0.1, 0.136, 0), 0.0083, STEEL_L, seg=14)
    g.tube((0.1, 0.136, 0), (0.1005, 0.136, 0), 0.0052, HOLE, seg=12)
    g.cbox(0.084, 0.153, 0, 0.012, 0.006, 0.0035, BRASS)
    for z in (-0.0052, 0.0052):
        g.cbox(-0.084, 0.1535, z, 0.009, 0.007, 0.0045, STEEL_D)
    g.cbox(-0.1, 0.127, 0, 0.01, 0.022, 0.0075, STEEL_D, rot=(0, 0, 0.35))
    g.tube((-0.105, 0.14, -0.0045), (-0.105, 0.14, 0.0045), 0.0062, STEEL_L, seg=10)

    # fusto e ponticello grande, che davanti scende dritto
    g.box(-0.088, 0.062, 0.1, 0.116, -0.0125, 0.0125, STEEL_D)
    pts = [(0.056, 0.106), (0.053, 0.082), (0.043, 0.069), (0.024, 0.0625), (0.002, 0.0625), (-0.017, 0.069), (-0.03, 0.08)]
    for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
        g.cbox((x0 + x1) / 2, (y0 + y1) / 2, 0, math.dist((x0, y0), (x1, y1)) + 0.004, 0.0055, 0.0125, STEEL_D, rot=(0, 0, math.atan2(y1 - y0, x1 - x0)))
    curve = [(0.012, 0.102), (0.0085, 0.093), (0.0085, 0.084), (0.012, 0.0755), (0.018, 0.069)]  # il grilletto
    loft(P, [[(x + dx, y, z) for dx, z in ((-0.0035, -0.003), (0.0035, -0.004), (0.0035, 0.004), (-0.0035, 0.003))] for x, y in reversed(curve)], STEEL_L)

    # impugnatura cicciotta: il ferro davanti, la guancia unica che abbraccia il dietro, la mensola del pollice
    def grip(y, back, front, w, k=0.7):
        x = lambda u: back + (front - back) * u
        return [(x(u), y, z * w) for u, z in ((0, -0.45), (0.14, -k - 0.15), (0.4, -1), (1, -0.8), (1, 0.8), (0.4, 1), (0.14, k + 0.15), (0, 0.45))]
    core = [(0.006, -0.103, -0.046), (0.03, -0.098, -0.042), (0.075, -0.086, -0.033), (0.104, -0.084, -0.026)]
    loft(P, [grip(y, a + 0.004, f + 0.003, 0.0125) for y, a, f in core], STEEL_D)
    skin = [(0.007, -0.108, -0.053, 0.0165), (0.02, -0.107, -0.051, 0.0182), (0.045, -0.099, -0.045, 0.019), (0.07, -0.0925, -0.04, 0.0185), (0.088, -0.0925, -0.037, 0.0175), (0.101, -0.096, -0.035, 0.0165), (0.108, -0.1, -0.034, 0.015)]
    loft(P, [grip(*q) for q in skin], GRIP)
    for z in (-1, 1):
        for i in range(8):  # zigrinatura
            y = 0.018 + i * 0.0092
            x = -0.0775 + (y - 0.018) * 0.17
            g.cbox(x, y, z * 0.0187, 0.034, 0.0024, 0.0022, GRIP_D, rot=(0, 0, 0.1))
        g.tube((-0.069, 0.055, z * 0.0175), (-0.069, 0.055, z * 0.0212), 0.0088, GRIP_L, seg=14)
        g.tube((-0.069, 0.055, z * 0.021), (-0.069, 0.055, z * 0.0218), 0.0042, BRASS, seg=10)
    # il fondo del caricatore, col dentino davanti e il fermo dietro
    g.cbox(-0.079, 0.0035, 0, 0.062, 0.007, 0.0285, STEEL, rot=(0, 0, 0.02))
    g.cbox(-0.046, 0.0055, 0, 0.012, 0.009, 0.025, STEEL, rot=(0, 0, 0.35))
    g.cbox(-0.106, 0.0095, 0, 0.008, 0.009, 0.014, STEEL_L)
    P.make('pistola', r, col)
    gempty('punto_bocca', (0.101, 0.136, 0), r, col)
    return [r]


UP = 0.035  # la cinghia tocca terra


def fucile():
    """doppietta da caccia: canne lunghe affiancate, cani esterni, calcio color miele, cinghia di cuoio rosso"""
    r, col = fk.root('bottino-fucileCaccia')
    P = fk.Part(710)
    g = G(P, Matrix.Translation((0, UP, 0)), small=True)
    # canne, bindella, fascette, bocche, mirino
    for z in (-1, 1):
        g.tube((-0.1, 0.112, z * 0.0155), (0.535, 0.112, z * 0.0125), 0.0165, STEEL, seg=12, r1=0.0125)
        g.tube((0.53, 0.112, z * 0.0126), (0.549, 0.112, z * 0.0126), 0.0145, STEEL_L, seg=12)
        g.tube((0.549, 0.112, z * 0.0126), (0.55, 0.112, z * 0.0126), 0.0095, HOLE, seg=10)
    g.box(-0.1, 0.54, 0.121, 0.1275, -0.005, 0.005, STEEL_L)
    g.blob(0.533, 0.132, 0, 0.006, 0.006, 0.006, BRASS)
    for x in (0.17, 0.4):
        g.cbox(x, 0.111, 0, 0.014, 0.034, 0.064, BRASS)
    # astina a barchetta con le tacche
    g.cbox(0.05, 0.087, 0, 0.2, 0.034, 0.05, HONEY, taper=0.12)
    g.blob(0.15, 0.089, 0, 0.034, 0.016, 0.024, HONEY)
    for i in range(6):
        for z in (-1, 1):
            g.cbox(-0.02 + i * 0.024, 0.088, z * 0.0255, 0.004, 0.024, 0.002, HONEY_D, rot=(0, 0, 0.5))
    # bascula incisa, cartelle, cani, chiave, grilletti
    g.box(-0.185, -0.09, 0.072, 0.13, -0.031, 0.031, STEEL_L)
    g.box(-0.17, -0.1, 0.13, 0.135, -0.016, 0.016, STEEL)
    for z in (-1, 1):
        g.box(-0.2, -0.1, 0.082, 0.118, *sorted((z * 0.031, z * 0.035)), STEEL)
        g.blob(-0.14, 0.102, z * 0.035, 0.022, 0.009, 0.0022, BRASS)
        g.blob(-0.115, 0.109, z * 0.035, 0.008, 0.006, 0.0022, BRASS)
        g.cbox(-0.176, 0.142, z * 0.02, 0.013, 0.036, 0.011, STEEL_D, rot=(0, 0, 0.45))
        g.tube((-0.187, 0.158, z * 0.02 - 0.0075), (-0.187, 0.158, z * 0.02 + 0.0075), 0.0065, STEEL_L)
    for x in (-0.165, -0.14):
        g.cbox(x, 0.062, 0, 0.005, 0.026, 0.006, BRASS, rot=(0, 0, 0.35))
    guard(g, -0.152, 0.072, 0.034, 0.04, STEEL_D)
    # impugnatura all'inglese e calcio che scende, più chiaro sopra, calciolo di gomma
    pts = [(-0.18, 0.1, 0.05, 0.044), (-0.235, 0.093, 0.045, 0.036), (-0.29, 0.082, 0.062, 0.038), (-0.38, 0.068, 0.092, 0.042), (-0.485, 0.054, 0.108, 0.043)]
    # un pezzo solo, sezione a otto lati, con gli angoli smussati
    def cut(q):
        x, y, h, w = q
        h, w = h / 2, w / 2
        return [(x, y + UP + dy * h, dz * w) for dy, dz in ((1, 0.45), (0.6, 1), (-0.6, 1), (-1, 0.45), (-1, -0.45), (-0.6, -1), (0.6, -1), (1, -0.45))]
    # più tagli, con la curva morbida fra un punto e l'altro
    fine = []
    for q0, q1 in zip(pts, pts[1:]):
        fine += [tuple(u + (v - u) * (3 * s * s - 2 * s * s * s) if j else u + (v - u) * s for j, (u, v) in enumerate(zip(q0, q1))) for s in (0, 0.25, 0.5, 0.75)]
    fine.append(pts[-1])
    loft(P, [cut(q) for q in fine], HONEY)
    for z in (-1, 1):  # le venature
        for dy, c in ((-0.026, HONEY_D), (0.003, HONEY_L), (0.03, HONEY_D)):
            g.cbox(-0.41, 0.0635 + dy, z * 0.0212, 0.13, 0.003, 0.002, c, rot=(0, 0, 0.13))
    for i in range(5):
        for z in (-1, 1):
            g.cbox(-0.212 - i * 0.012, 0.094 - i * 0.002, z * 0.0212, 0.003, 0.03, 0.002, HONEY_D, rot=(0, 0, 0.5))
    g.cbox(-0.4925, 0.053, 0, 0.015, 0.112, 0.046, RUBBER, rot=(0, 0, 0.12))
    # la cinghia, molle sotto
    n = 16
    s = [(-0.42 + 0.82 * i / n, 0.02 + (0.093 - 0.02) * i / n - 0.085 * math.sin(math.pi * i / n), 0) for i in range(n + 1)]
    for a, b in zip(s, s[1:]):
        g.cbox((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0, math.dist(a, b) + 0.004, 0.006, 0.026, LEATHER, rot=(0, 0, math.atan2(b[1] - a[1], b[0] - a[0])))
    for x, y in ((-0.42, 0.022), (0.4, 0.092)):
        g.cbox(x, y, 0, 0.012, 0.014, 0.032, BRASS)
    P.make('fucile', r, col)
    gempty('punto_bocca', (0.55, 0.112 + UP, 0), r, col)
    return [r]


ASSETS = {'bottino-pistolaVecchia': pistola, 'bottino-fucileCaccia': fucile}


def run(base, only=None):
    import logging, os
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
