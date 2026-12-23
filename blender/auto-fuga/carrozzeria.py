# L'auto della fuga del colpo in banca (docs/colpo-banca.md), rifatta il 23 dicembre: due volumi degli anni 80 tutta
# spigoli, lamiera continua con le giunture scavate, abitacolo completo, e i suoi cerchi e il suo volante a una razza.
# Senza finestra: blender -b --factory-startup --python blender/auto-fuga/carrozzeria.py -- <cartella blender>
# Assi, posti, mozzo del volante, specchietti e lancette stanno dove li ha la berlina della banda
# (catalog/veicoli/berlina.ts): vehicles/car.ts cambia la scocca e il resto continua a funzionare.
# Gli attrezzi (M, boolean, finish…) sono quelli della berlina. Coordinate del gioco: x avanti, y su, z a destra.
import importlib.util
import math
import os
import sys

import bpy
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))
_argv, sys.argv = sys.argv, ['x']  # il file della berlina parte da solo se vede «--»
_spec = importlib.util.spec_from_file_location('lamiera', os.path.join(HERE, '..', 'berlina', 'carrozzeria.py'))
K = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(K)
sys.argv = _argv
M, rpoly, rect, offset, boolean, smooth, finish, join, TAU = K.M, K.rpoly, K.rect, K.offset, K.boolean, K.smooth, K.finish, K.join, K.TAU

for n, layer, c in (
    ('plastica', 'clay', (0.115, 0.12, 0.128)), ('plastica2', 'clay', (0.18, 0.185, 0.195)), ('plastica3', 'clay', (0.27, 0.275, 0.285)),
    ('stoffa', 'clay', (0.33, 0.315, 0.3)), ('stoffa2', 'clay', (0.5, 0.46, 0.4)), ('riga', 'clay', (0.62, 0.24, 0.12)),
    ('pannello', 'clay', (0.24, 0.23, 0.225)), ('cielo', 'clay', (0.7, 0.68, 0.62)), ('moquette', 'clay', (0.17, 0.155, 0.145)),
    ('quadro', 'luce', (0.035, 0.05, 0.045)), ('verde', 'luce', (0.45, 0.95, 0.6)), ('ambra', 'luce', (1.0, 0.62, 0.15)),
    ('ago', 'luce', (1.0, 0.3, 0.08)), ('spia', 'luce', (0.5, 0.1, 0.06)), ('argento', 'clay', (0.6, 0.61, 0.62)),
    ('gomma2', 'clay', (0.11, 0.11, 0.112)), ('scuro', 'vetro', (0.3, 0.36, 0.38)),
):
    K.PAL[n] = (layer, c)
    K.NAMES.append(n)

FA, RA, HUB, AR = 1.385, -1.035, 0.33, 0.4
NOSE, TAIL = 2.06, -1.9
BELT = 0.885
SEAT_Z = 0.37


# ---------------------------------------------------------------- la forma
def top(x):
    """altezza della spalla: dritta sotto i vetri, poi giù verso il muso"""
    if x < 0.78:
        return BELT + 0.016 * smooth(-0.4, TAIL, x) if x > -0.4 else BELT + 0.016 * min(1, (-0.4 - x) / 1.5)
    t = (x - 0.78) / (NOSE - 0.78)
    return BELT - 0.205 * t - 0.018 * smooth(0, 0.25, t) + 0.01 * t * t


def half(x):
    T = top(x)
    ef, er = NOSE - x, x - TAIL
    e = min(ef, er)
    r = 1 - smooth(-0.004, 0.05, e)
    d = 0.034 * r + 0.02 * smooth(1.45, NOSE, x) + 0.012 * smooth(-1.3, TAIL, x) if x > 0 else 0.03 * r + 0.014 * min(1, max(0, (-1.2 - x) / 0.7))
    yc = 0.655 - 0.085 * smooth(0.6, NOSE, x)  # la piega del fianco scende col muso
    rib = smooth(0.95, 1.1, x)  # il cofano ha il pannello di mezzo più alto
    P = [(0.222, 0.0), (0.222, 0.62), (0.228, 0.735), (0.25, 0.768), (0.3, 0.782), (0.4, 0.795), (0.5, 0.802), (yc - 0.012, 0.8065), (yc, 0.8065), (yc + 0.012, 0.7985),
         (T - 0.05, 0.789), (T - 0.022, 0.782), (T - 0.007, 0.768), (T, 0.75), (T + 0.007, 0.62), (T + 0.008, 0.565), (T + 0.008 + 0.012 * rib, 0.545), (T + 0.012 + 0.014 * rib, 0.3), (T + 0.013 + 0.015 * rib, 0.0)]
    t = (0.035 if x > 0 else 0.022) * r
    return [(y - t * smooth(T - 0.2, T, y), z - d * min(1, z / 0.5)) for y, z in P]


def ring(x):
    h = half(x)
    return [(x, y, z) for y, z in h] + [(x, y, -z) for y, z in h[-2:0:-1]]


def ytop(x, z):
    h = half(x)[12:][::-1]
    z = abs(z)
    for (y0, z0), (y1, z1) in zip(h, h[1:]):
        if z <= z1:
            return y0 + (y1 - y0) * (z - z0) / (z1 - z0 or 1)
    return h[-1][0]


def zside(x, y):
    h = half(x)[1:14]
    if y <= h[1][0]:
        return h[1][1]
    for (y0, z0), (y1, z1) in zip(h[1:], h[2:]):
        if y0 <= y <= y1:
            return z0 + (z1 - z0) * (y - y0) / (y1 - y0 or 1)
    return h[-1][1]


xa = lambda y: 0.93 - (y - 0.885) * 1.5  # parabrezza
xc = lambda y: -1.8 + (y - 0.9) * 1.174  # portellone
wz = lambda y: 0.742 - (y - 0.885) * 0.21  # il fianco della serra stringe verso il tetto
TILT = 0.21
ROOF0 = 1.352
WF = rpoly([(0.735, 0.915), (0.155, 1.318), (-0.285, 1.318), (-0.285, 0.915)], [0.015, 0.03, 0.02, 0.015], 4)
WR = rpoly([(-0.36, 0.915), (-0.36, 1.318), (-0.925, 1.318), (-1.085, 0.915)], [0.015, 0.02, 0.03, 0.02], 4)
CP = rpoly([(-1.125, 0.908), (-0.962, 1.322), (-1.205, 1.322), (-1.62, 0.908)], [0.02, 0.02, 0.04, 0.03], 4)
STATIONS = sorted({TAIL + e for e in (0.0, 0.004, 0.012, 0.025, 0.045, 0.07, 0.14, 0.3, 0.6, 0.9)} | {-0.4, 0.0, 0.4, 0.6, 0.78, 0.86, 0.95, 1.02, 1.1, 1.25, 1.45, 1.65, 1.82} | {NOSE - e for e in (0.14, 0.09, 0.055, 0.03, 0.014, 0.004, 0.0)})


def slant(f, y0, y1, sgn):
    """piano di un vetro inclinato: (z, quota lungo il vetro, in fuori) -> spazio"""
    a, b = Vector((f(y0), y0, 0)), Vector((f(y1), y1, 0))
    u = (b - a).normalized()
    n = Vector((u.y, -u.x, 0)) * sgn
    return (lambda z, t, h: tuple(a + u * t + n * h + Vector((0, 0, z)))), (b - a).length


FR, LA = slant(xa, 0.885, ROOF0, 1)
RE, LC = slant(xc, 0.9, ROOF0, -1)
PA = rpoly([(-0.672, 0.045), (0.672, 0.045), (0.592, LA - 0.026), (-0.592, LA - 0.026)], 0.035, 4)
PC = rpoly([(-0.652, 0.06), (0.652, 0.06), (0.572, LC - 0.06), (-0.572, LC - 0.06)], 0.04, 4)
side = lambda s: (lambda x, y, h: (x, y, s * (wz(y) + h)))


def groove(c, pts, s, g=0.0035, dp=0.013):
    """giuntura scavata nel fianco lungo una linea (x, y)"""
    for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
        d = Vector((x1 - x0, y1 - y0)).normalized()
        n = Vector((-d.y, d.x)) * g
        a, b = Vector((x0, y0)) - d * g, Vector((x1, y1)) + d * g
        c.prism([tuple(p) for p in (a + n, b + n, b - n, a - n)], lambda x, y: (x, y, s * (zside(x, min(y, top(x) - 0.03)) - dp)), lambda x, y: (x, y, s * 0.95), 'fessura')


def groove_top(c, pts, g=0.0035, dp=0.012):
    """la stessa, nella lamiera di sopra lungo una linea (x, z)"""
    for (x0, z0), (x1, z1) in zip(pts, pts[1:]):
        d = Vector((x1 - x0, z1 - z0)).normalized()
        n = Vector((-d.y, d.x)) * g
        a, b = Vector((x0, z0)) - d * g, Vector((x1, z1)) + d * g
        c.prism([tuple(p) for p in (a + n, b + n, b - n, a - n)], lambda x, z: (x, ytop(x, z) - dp, z), lambda x, z: (x, 1.0, z), 'fessura')


ARCH_F = [(FA + AR, 0.1), (FA + AR, HUB)] + [(FA + AR * math.copysign(abs(math.cos(math.pi * i / 26)) ** 0.86, math.cos(math.pi * i / 26)), HUB + (AR - 0.012) * math.sin(math.pi * i / 26) ** 0.9) for i in range(1, 26)] + [(FA - AR, HUB), (FA - AR, 0.1)]
ARCH_R = [(RA + 0.415, 0.1)] + rpoly([(RA + 0.415, 0.24), (RA + 0.375, 0.545), (RA - 0.365, 0.565), (RA - 0.425, 0.24)], [0.02, 0.07, 0.07, 0.02], 6) + [(RA - 0.425, 0.1)]


def corpo(root):
    m = M()
    m.loft([ring(x) for x in STATIONS], 'vernice')
    o = m.obj()
    # l'abitacolo col baule, meno le scatole delle ruote dietro
    c = M()
    c.box(-1.835, 0.82, 0.27, 0.84, -0.735, 0.735, 'moquette')
    cab = c.obj()
    c = M()
    for s in (-1, 1):
        c.box(RA - 0.45, RA + 0.45, 0.2, 0.755, s * 0.47, s * 0.8, 'moquette')
    boolean(cab, c.obj())
    boolean(o, cab)
    c = M()
    c.prism(rpoly([(-1.755, -0.675), (0.865, -0.675), (0.865, 0.675), (-1.755, 0.675)], 0.04, 3), lambda x, z: (x, 0.83, z), lambda x, z: (x, 1.0, z), 'pannello')
    boolean(o, c.obj())
    # vani delle ruote: davanti l'arco aperto, dietro la lamiera scende a coprire mezza ruota
    c = M()
    for s in (-1, 1):
        c.prism(ARCH_F, lambda x, y: (x, y, s * 0.37), lambda x, y: (x, y, s * 0.95), 'dentro')
        c.prism(ARCH_R, lambda x, y: (x, y, s * 0.6), lambda x, y: (x, y, s * 0.95), 'dentro')
    boolean(o, c.obj())
    c = M()
    for s in (-1, 1):
        well = [(RA + 0.412, 0.1), (RA + 0.412, HUB)] + [(RA + 0.412 * math.cos(math.pi * i / 16), HUB + 0.395 * math.sin(math.pi * i / 16)) for i in range(1, 16)] + [(RA - 0.412, HUB), (RA - 0.412, 0.1)]
        c.prism(well, lambda x, y: (x, y, s * 0.5), lambda x, y: (x, y, s * 0.779), 'dentro')
    boolean(o, c.obj())
    # incassi: la presa d'aria tutta da un lato, i fari, i fanali, la targa dietro
    c = M()
    c.prism(rect(-0.31, 0.2, 0.545, 0.632, 0.01, 3), lambda z, y: (2.02, y, z), lambda z, y: (2.2, y, z), 'nero')
    for s in (-1, 1):
        c.prism(rect(*sorted((s * 0.345, s * 0.7)), 0.525, 0.645, 0.01, 3), lambda z, y: (2.028, y, z), lambda z, y: (2.2, y, z), 'nero')
    c.prism(rect(-0.4, 0.4, 0.575, 0.765, 0.012, 3), lambda z, y: (TAIL + 0.022, y, z), lambda z, y: (TAIL - 0.1, y, z), 'plastica')
    boolean(o, c.obj())
    # le giunture: portiere, portellone, cofano, sportellino
    c = M()
    for s in (-1, 1):
        groove(c, [(0.79, 0.29), (0.79, 0.86)], s)
        groove(c, [(-0.32, 0.29), (-0.32, 0.86)], s)
        groove(c, [(-0.57, 0.29), (0.79, 0.29)], s)
        groove(c, [(-0.57, 0.29), (-0.59, 0.5), (-0.72, 0.64), (-1.02, 0.7), (-1.11, 0.86)], s)
        for x in (0.79, -0.32, -1.11):
            c.box(x - 0.0035, x + 0.0035, 0.83, 0.93, s * 0.72, s * 0.8, 'fessura')
        # il parafango davanti si stacca sotto la piega: è un pezzo di plastica
        groove(c, [(0.985, 0.25), (0.985, 0.36)], s)
        xs = [0.93, 1.1, 1.3, 1.5, 1.7, 1.9, 2.045]
        groove_top(c, [(x, s * (0.722 - 0.02 * smooth(1.45, NOSE, x))) for x in xs])
        groove(c, [(-1.79, 0.52), (-1.79, 0.87)], s)
    groove_top(c, [(2.03, z) for z in (-0.7, -0.5, -0.25, 0, 0.25, 0.5, 0.7)])
    c.prism(rect(-0.76, 0.76, 0.518, 0.525), lambda z, y: (TAIL + 0.012, y, z), lambda z, y: (TAIL - 0.1, y, z), 'fessura')
    fuel = rect(-1.56, -1.43, 0.735, 0.835, 0.012, 3)
    inn = offset(fuel, 0.005)
    c.loft([[(*fuel[i], 0.775), (*fuel[i], 0.9), (*inn[i], 0.9), (*inn[i], 0.775)] for i in range(len(fuel))], 'fessura', closed=True)
    boolean(o, c.obj())

    m = M()
    archi(m)
    fianchi(m)
    muso(m)
    coda(m)
    paraurti(m)
    sotto(m)
    o2 = m.obj()
    join(o, o2)
    finish(o, root)


def archi(m):
    """il labbro degli archi"""
    for s in (-1, 1):
        for poly in (ARCH_F, ARCH_R):
            p = [q for q in poly if q[1] > 0.235]
            p = [(p[0][0], 0.236)] + p + [(p[-1][0], 0.236)]
            rings = []
            for i, (x, y) in enumerate(p):
                a, b = Vector(p[max(0, i - 1)]), Vector(p[min(len(p) - 1, i + 1)])
                d = (b - a).normalized()
                n = Vector((d.y, -d.x))
                prof = [(-0.004, -0.03), (-0.004, 0.005), (0.004, 0.009), (0.017, 0.008), (0.024, 0.0), (0.024, -0.012)]
                rings.append([(x + n.x * k, y + n.y * k, s * (zside(min(NOSE, x + n.x * max(k, 0)), max(0.24, y + n.y * max(k, 0))) + h)) for k, h in prof])
            m.loft(rings, 'vernice2')


def fianchi(m):
    for s in (-1, 1):
        # zoccolo e fascia di plastica, col filo chiaro
        xs = [-0.595, -0.3, 0.1, 0.5, 0.955]
        m.loft([[(x, y, s * (zside(x, max(y, 0.24)) + h)) for y, h in ((0.212, -0.04), (0.216, 0.008), (0.25, 0.016), (0.335, 0.014), (0.345, 0.006), (0.345, -0.01))] for x in xs], 'plastica')
        for x0, x1 in ((-0.6, 0.95),):
            X = [x0, x0 + 0.02, 0, 0.5, x1 - 0.02, x1]
            for mat, y0, y1, h in (('plastica', 0.435, 0.505, 0.019), ('argento', 0.467, 0.474, 0.021)):
                m.loft([[(x, y, s * (zside(x, 0.47) + q * (0.3 if x in (x0, x1) else 1))) for y, q in ((y0, -0.008), (y0, h * 0.7), (y0 + (y1 - y0) * 0.15, h), (y1 - (y1 - y0) * 0.15, h), (y1, h * 0.7), (y1, -0.008))] for x in X], mat)
        # maniglie a filo, nere, nella conca
        for x in (-0.2, -0.985):
            z, y = zside(x, 0.79), 0.79
            m.prism(rect(x - 0.085, x + 0.085, y - 0.026, y + 0.026, 0.008, 3), lambda u, v: (u, v, s * (z - 0.006)), lambda u, v: (u, v, s * (z + 0.005)), 'plastica')
            m.prism(rect(x - 0.078, x + 0.03, y - 0.019, y + 0.006, 0.006, 3), lambda u, v: (u, v, s * z), lambda u, v: (u, v, s * (z + 0.0062)), 'fessura')
            m.box(x - 0.078, x + 0.03, y + 0.003, y + 0.019, s * z, s * (z + 0.014), 'plastica2', 0.004)
            m.lathe((x + 0.057, y, s * z), [(0, 0.011), (s * 0.008, 0.011), (s * 0.0095, 0.007)], 'metallo', 'z', 10)
        # freccia sul parafango
        z = zside(0.9, 0.6)
        m.box(0.865, 0.925, 0.585, 0.612, s * (z - 0.004), s * (z + 0.009), 'arancio', 0.005)
        # raschiavetro sulla cintura e gocciolatoio
        m.loft([[(x, y, s * (wz(BELT) + h)) for y, h in ((0.878, -0.02), (0.878, 0.014), (0.89, 0.016), (0.9, 0.006), (0.9, -0.02))] for x in (-1.62, 0.80)], 'gomma')
        m.tube([(x, y, s * (wz(y) + 0.002)) for x, y in [(xa(0.93) - 0.035, 0.93), (xa(1.1) - 0.035, 1.1), (xa(1.3) - 0.035, 1.3), (xa(1.345) - 0.06, 1.345), (-0.4, 1.35), (xc(1.345) + 0.06, 1.345)]], 0.0065, 'plastica', 6)
        specchio(m, s)
    # griglia sotto il parabrezza, spruzzini, tergicristalli
    for i in range(34):
        z = -0.62 + i * 1.24 / 33
        m.obox((0.963, ytop(0.963, z) + 0.001, z), (0.017, 0.003, 0.0055), 'nero', rz=-0.17)
    for z in (-0.3, 0.3):
        m.obox((1.06, ytop(1.06, z) + 0.004, z), (0.014, 0.006, 0.011), 'nero', q=0.003, rz=-0.16)
    for z0, z1 in ((-0.58, -0.02), (-0.02, 0.5)):
        b = FR(z0 + 0.03, 0.02, 0.014)
        m.lathe((b[0], b[1] - 0.02, b[2]), [(0, 0.016), (0.022, 0.013), (0.027, 0.006)], 'nero', 'y', 10)
        m.tube([FR(z0 + 0.03, 0.022, 0.016), FR((z0 + z1) / 2 + 0.02, 0.068, 0.017)], 0.0048, 'nero', 5)
        m.obox(FR((z0 + z1) / 2 + 0.03, 0.074, 0.009), (0.0055, 0.004, 0.245), 'nero', rx=0.02)
    # antenna sul tetto, davanti
    m.lathe((0.1, 1.383, -0.4), [(0, 0.02), (0.012, 0.016), (0.022, 0.006)], 'nero', 'y', 10)
    m.tube([(0.1, 1.395, -0.4), (-0.12, 1.55, -0.4), (-0.3, 1.67, -0.4)], [0.0035, 0.0028, 0.002], 'nero', 5)


def specchio(m, s):
    """guscio squadrato di plastica attorno al punto dove la berlina ha lo specchio; il vetro ce lo mette car.ts"""
    cy, cz = 0.98, 0.895
    rings = []
    for x, k in ((0.696, 0.94), (0.698, 1.0), (0.72, 1.0), (0.75, 0.93), (0.775, 0.76), (0.785, 0.55)):
        rings.append([(x, cy + v * k, s * cz + u * k) for u, v in rect(-0.077, 0.077, -0.056, 0.056, 0.012, 3)])
    m.loft(rings, 'plastica')
    m.prism(rect(s * cz - 0.066, s * cz + 0.066, cy - 0.046, cy + 0.046, 0.008, 3), lambda z, y: (0.697, y, z), lambda z, y: (0.6945, y, z), 'specchio')
    m.hull([(x, y, s * z) for x, y, z in ((0.70, 0.94, 0.83), (0.76, 0.94, 0.83), (0.70, 0.99, 0.83), (0.76, 0.99, 0.83), (0.69, 0.925, 0.725), (0.79, 0.925, 0.725), (0.69, 0.985, 0.715), (0.755, 0.985, 0.715))], 'plastica')
    m.prism(offset([(0.795, 0.905), (0.61, 1.03), (0.61, 0.905)], 0.0), lambda x, y: side(s)(x, y, -0.02), lambda x, y: side(s)(x, y, 0.006), 'plastica')


def muso(m):
    F = lambda z, y, h: (NOSE + h - 0.0, y, z)
    # presa d'aria a listelli
    m.frame(rect(-0.314, 0.204, 0.541, 0.636, 0.012, 3), F, 0.006, -0.03, 0.002, 'plastica')
    for i in range(4):
        y = 0.556 + i * 0.0215
        m.obox((NOSE - 0.012, y, -0.055), (0.013, 0.0035, 0.25), 'plastica2', q=0.002, rz=0.5)
    for z in (-0.18, -0.055, 0.07):
        m.box(NOSE - 0.03, NOSE - 0.012, 0.545, 0.632, z - 0.003, z + 0.003, 'plastica')
    # un fregio senza nome dall'altra parte: due barrette cromate
    for i in range(2):
        m.box(NOSE - 0.004, NOSE + 0.005, 0.575 + i * 0.022, 0.585 + i * 0.022, 0.235, 0.31, 'cromo', 0.002)
    for s in (-1, 1):
        z0, z1 = 0.347, 0.698
        Z = lambda a, b: sorted((s * a, s * b))
        # il faro: cornice, parabola chiara, due lampade dietro un vetro rigato
        m.frame(rect(*Z(z0 - 0.004, z1 + 0.004), 0.521, 0.649, 0.012, 3), F, 0.007, -0.035, 0.005, 'plastica')
        a, b = Z(z0 + 0.004, z1 - 0.004)
        m.prism(rect(a, b, 0.529, 0.641, 0.008, 3), lambda z, y: F(z, y, -0.035), lambda z, y: F(z, y, -0.008), 'cromo')
        m.prism(rect(a, b, 0.529, 0.641, 0.008, 3), lambda z, y: F(z, y, -0.008), lambda z, y: F(z, y, -0.0015), 'faro')
        for i in range(1, 17):
            z = a + (b - a) * i / 17
            m.box(NOSE - 0.003, NOSE + 0.0002, 0.532, 0.638, z - 0.0011, z + 0.0011, 'specchio')
        m.box(NOSE - 0.003, NOSE + 0.0006, 0.531, 0.639, *Z(0.528, 0.534), 'argento')
        # la freccia che gira sul fianco
        x1, x2 = NOSE + 0.003, 1.905
        for mat, y0, y1, g in (('plastica', 0.519, 0.651, -0.002), ('arancio', 0.526, 0.644, 0.004)):
            zf = lambda x: zside(x, 0.58)
            plan = [(x1 + g, 0.708 - g), (x1 + g, zf(NOSE)), *[(NOSE - e + 0.004 * (1 - e / 0.055) + g, zf(NOSE - e) + 0.006 + g) for e in (0.004, 0.014, 0.03, 0.055)], (x2 + g, zf(x2) + 0.005 + g), (x2 + g, zf(x2) - 0.02), (NOSE - 0.04, 0.72)]
            m.prism(plan, lambda x, z: (x, y0, s * z), lambda x, z: (x, y1, s * z), mat)
        for i in range(4):
            y = 0.545 + i * 0.024
            m.box(x2 + 0.02, NOSE - 0.045, y - 0.0015, y + 0.0015, s * (zside(1.95, 0.58) + 0.002), s * (zside(1.95, 0.58) + 0.0115), 'arancio')


def coda(m):
    F = lambda z, y, h: (TAIL - h, y, z)
    for s in (-1, 1):
        a, b = sorted((s * 0.408, s * 0.777))
        m.prism(rect(a, b, 0.57, 0.77, 0.014, 3), lambda z, y: F(z, y, -0.02), lambda z, y: F(z, y, 0.008), 'plastica')
        # i fanali larghi: arancio fuori, rosso, retromarcia; tutti a costolette per lungo
        for z0, z1, y0, y1, mat in ((0.672, 0.77, 0.578, 0.762, 'arancio'), (0.505, 0.666, 0.65, 0.762, 'rosso'), (0.505, 0.666, 0.578, 0.644, 'rosso'), (0.416, 0.499, 0.578, 0.762, 'bianco')):
            a, b = sorted((s * z0, s * z1))
            m.prism(rect(a, b, y0, y1, 0.006, 3), lambda z, y: F(z, y, 0), lambda z, y: F(z, y, 0.015), mat)
            n = max(3, round((y1 - y0) / 0.02))
            for i in range(n):
                y = y0 + 0.006 + (y1 - y0 - 0.012) * (i + 0.5) / n
                w = (y1 - y0 - 0.012) / n * 0.42
                m.hull([F(z, y + p, h) for z in (a + 0.006, b - 0.006) for p, h in ((-w, 0.0145), (w, 0.0145), (0, 0.0195))], mat)
    # targa nel pannello nero, luce della targa, serratura
    K.targa(m, -1, TAIL + 0.016, 0.655)
    m.box(TAIL - 0.012, TAIL + 0.03, 0.742, 0.76, -0.17, 0.17, 'plastica2', 0.004)
    m.lathe((TAIL + 0.02, 0.735, 0.24), [(0, 0.014), (-0.018, 0.014), (-0.021, 0.009)], 'metallo', 'x', 12)
    # l'alettone di gomma in fondo al portellone
    xs = [(-0.7, 0.6), (-0.66, 1), (-0.3, 1), (0, 1), (0.3, 1), (0.66, 1), (0.7, 0.6)]
    m.loft([[(-1.80, 0.9, z), (-1.815, 0.93, z), (-1.915 - 0.02 * k, 0.918 + 0.045 * k, z), (-1.93 - 0.02 * k, 0.914 + 0.04 * k, z), (-1.925, 0.9, z), (-1.88, 0.885, z)] for z, k in xs], 'plastica')
    # un numero, nessuna marca: «19» in cromo
    seg = {'1': 'bc', '9': 'abcdfg'}
    for i, ch in enumerate('19'):
        z, y, w, h, t = 0.56 + i * 0.03, 0.82, 0.009, 0.017, 0.0027
        for q in seg[ch]:
            cz, cy, hz, hy = {'a': (0, h, w, t), 'g': (0, 0, w, t), 'd': (0, -h, w, t), 'b': (w, h / 2, t, h / 2 + t), 'c': (w, -h / 2, t, h / 2 + t), 'f': (-w, h / 2, t, h / 2 + t)}[q]
            m.box(TAIL - 0.005, TAIL + 0.004, y + cy - hy, y + cy + hy, z + cz - hz, z + cz + hz, 'cromo')


def giro(xx, side_x, zz, r, n=6):
    """in pianta attorno al muso: (x, z, fuori x, fuori z)"""
    p = [(side_x, -zz, 0, -1), ((side_x + xx - r) / 2, -zz, 0, -1)]
    for i in range(n + 1):
        a = -math.pi / 2 + math.pi / 2 * i / n
        p.append((xx - r + r * math.cos(a), -zz + r + r * math.sin(a), math.cos(a), math.sin(a)))
    p += [(xx, -0.4, 1, 0), (xx, 0, 1, 0)]
    return p + [(x, -z, nx, -nz) for x, z, nx, nz in p[-2::-1]]


def paraurti(m):
    """fascioni di plastica fino all'arco, col filo chiaro a metà e la presa d'aria di sotto"""
    for sgn, xx, sx in ((1, NOSE, FA + AR + 0.028), (-1, -TAIL, -(RA - 0.425) + 0.028)):
        path = [(sgn * x, z, sgn * nx, nz) for x, z, nx, nz in giro(xx, sx, 0.785, 0.055)]
        m.sweep(path, [(-0.05, 0.22), (0.018, 0.205), (0.042, 0.235), (0.05, 0.3), (0.05, 0.445), (0.052, 0.45), (0.052, 0.487), (0.04, 0.503), (0.0, 0.51), (-0.05, 0.51)], 'plastica')
        m.sweep(path[1:-1], [(0.045, 0.442), (0.0545, 0.443), (0.0545, 0.45), (0.045, 0.451)], 'argento')
        X = lambda h: sgn * (xx + 0.05 + h)
        if sgn > 0:
            m.prism(rect(-0.62, 0.62, 0.238, 0.29, 0.014, 3), lambda z, y: (X(-0.03), y, z), lambda z, y: (X(0.0012), y, z), 'fessura')
            for i in range(25):
                z = -0.6 + i * 0.05
                m.box(X(-0.01), X(0.003), 0.24, 0.288, z - 0.004, z + 0.004, 'plastica2')
            K.targa(m, 1, NOSE + 0.05, 0.365)
            for s in (-1, 1):  # i fendinebbia
                a, b = sorted((s * 0.4, s * 0.58))
                m.prism(rect(a, b, 0.32, 0.41, 0.014, 3), lambda z, y: (X(-0.01), y, z), lambda z, y: (X(0.004), y, z), 'nero')
                m.prism(rect(a + 0.008, b - 0.008, 0.328, 0.402, 0.01, 3), lambda z, y: (X(0), y, z), lambda z, y: (X(0.007), y, z), 'faro')
                for i in range(1, 8):
                    z = a + 0.008 + (b - a - 0.016) * i / 8
                    m.box(X(0.005), X(0.0082), 0.332, 0.398, z - 0.001, z + 0.001, 'specchio')
        else:
            for s in (-1, 1):
                a, b = sorted((s * 0.52, s * 0.7))
                m.prism(rect(a, b, 0.33, 0.375, 0.008, 3), lambda z, y: (X(-0.01), y, z), lambda z, y: (X(0.005), y, z), 'rosso')


def sotto(m):
    m.tube([(-1.1, 0.2, 0.3), (-1.6, 0.2, 0.36), (-1.85, 0.195, 0.42), (-1.975, 0.19, 0.42)], [0.024, 0.024, 0.024, 0.027], 'metallo', 10)
    m.lathe((-1.977, 0.19, 0.42), [(0, 0.022), (-0.001, 0.0)], 'nero', 'x', 10)
    m.obox((-1.5, 0.205, 0.35), (0.2, 0.05, 0.1), 'metallo', q=0.03)
    m.box(1.15, 1.75, 0.17, 0.23, -0.3, 0.3, 'nero', 0.03)


# ---------------------------------------------------------------- la serra
def lastra(m, P, f, mat='vetro', h=-0.012, bow=0.008, w=0.66):
    """vetro appena bombato, due facce"""
    q = offset(P, 0.003)
    ct = sum(p[1] for p in q) / len(q)
    n = len(q)
    b = lambda z: bow * max(0, 1 - (z / w) ** 2)
    rings = [[(z * k, ct + (t - ct) * k) for z, t in q] for k in (1, 0.75, 0.4)]
    N = K.B(f(0, 0, 1)) - K.B(f(0, 0, 0))
    for hh, flip in ((h, False), (h - 0.005, True)):
        V = [f(z, t, hh + b(z)) for r in rings for z, t in r]
        F = [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for i in range(2) for j in range(n)] + [tuple(range(2 * n, 3 * n))]
        fs = m.add(V, F, mat, closed=False)
        m.bm.normal_update()
        if (sum((x.normal for x in fs), Vector()).dot(N) > 0) == flip:
            K.bmesh.ops.reverse_faces(m.bm, faces=fs)


def serra(root):
    def plan(y, ins, wide, r=0.05):
        q = min(y, ROOF0)
        return [(x, y, z) for x, z in rpoly([(xc(q) + ins, -wide), (xa(q) - ins, -wide), (xa(q) - ins, wide), (xc(q) + ins, wide)], r, 4)]
    W = wz(ROOF0)
    m = M()
    m.loft([plan(0.86, 0, wz(0.86)), plan(1.1, 0, wz(1.1)), plan(ROOF0, 0, W), plan(1.366, 0.006, W - 0.005), plan(1.377, 0.02, W - 0.018), plan(1.384, 0.05, W - 0.05), plan(1.39, 0.12, W - 0.14), plan(1.394, 0.24, W - 0.3)], 'vernice')
    o = m.obj()
    c = M()
    c.loft([[(x, y, z) for x, z in rpoly([(xc(y) + 0.05, -wz(y) + 0.042), (xa(y) - 0.038, -wz(y) + 0.042), (xa(y) - 0.038, wz(y) - 0.042), (xc(y) + 0.05, wz(y) - 0.042)], 0.03, 3)] for y in (0.8, 1.343)], 'cielo')
    boolean(o, c.obj())
    c = M()
    for w in (WF, WR):
        c.prism(w, lambda x, y: (x, y, -0.95), lambda x, y: (x, y, 0.95), 'plastica')
    boolean(o, c.obj())
    c = M()
    for P, f in ((PA, FR), (PC, RE)):
        c.prism(P, lambda z, t: f(z, t, -0.15), lambda z, t: f(z, t, 0.1), 'plastica')
    boolean(o, c.obj())
    m = M()
    for P, f, w in ((PA, FR, 0.016), (PC, RE, 0.03)):
        m.frame(offset(P, -0.014), f, w + 0.014, -0.03, 0.0035, 'gomma')
        lastra(m, P, f, 'vetro' if f is FR else 'scuro')
    # i fili del lunotto termico
    for i in range(9):
        t = 0.13 + i * (LC - 0.24) / 8
        w = 0.6 - 0.09 * t / LC
        m.prism([(-w, t - 0.0012), (w, t - 0.0012), (w, t + 0.0012), (-w, t + 0.0012)], lambda z, q: RE(z, q, -0.0195), lambda z, q: RE(z, q, -0.0205), 'riga')
    # tergilunotto
    b = RE(0.0, 0.035, 0.006)
    m.lathe((b[0] + 0.01, b[1], 0), [(0, 0.022), (-0.03, 0.018), (-0.034, 0.008)], 'nero', 'x', 10)
    m.tube([RE(0, 0.04, 0.018), RE(0.2, 0.085, 0.016)], 0.0045, 'nero', 5)
    m.obox(RE(0.2, 0.09, 0.008), (0.005, 0.005, 0.19), 'nero', rx=-0.06)
    for s in (-1, 1):
        f = side(s)
        for w in (WF, WR):
            m.frame(offset(w, -0.012), f, 0.02, -0.034, 0.004, 'gomma')
        # montante di mezzo nero, vetrino fisso dietro
        m.prism([(-0.276, 0.905), (-0.276, 1.33), (-0.369, 1.33), (-0.369, 0.905)], lambda x, y: f(x, y, -0.035), lambda x, y: f(x, y, 0.003), 'plastica')
        # il montante dietro: pannello nero di plastica con le feritoie, il segno di quest'auto
        m.prism(CP, lambda x, y: f(x, y, -0.01), lambda x, y: f(x, y, 0.007), 'plastica')
        m.frame(offset(CP, 0.001), f, 0.012, 0, 0.0115, 'plastica2')
        for i in range(8):
            y = 0.95 + i * 0.042
            lo = lambda v: -1.125 + (v - 0.908) * 0.394 - 0.03
            hi = lambda v: -1.62 + (v - 0.908) * 1.002 + 0.04
            m.prism([(lo(y), y), (hi(y), y), (hi(y + 0.02), y + 0.02), (lo(y + 0.02), y + 0.02)], lambda x, v: f(x, v, 0.005), lambda x, v: f(x, v, 0.0125 if v > y + 0.01 else 0.0072), 'plastica2')
        # maniglie di sostegno sopra le portiere
        for x in (0.0, -0.72):
            m.tube([(x + 0.09, 1.322, s * 0.59), (x + 0.07, 1.3, s * 0.575), (x - 0.07, 1.3, s * 0.575), (x - 0.09, 1.322, s * 0.59)], 0.008, 'cielo', 6)
        # aletta parasole
        m.obox((0.06, 1.33, s * 0.33), (0.075, 0.008, 0.18), 'stoffa2', q=0.006, rz=-0.04)
        # cintura: dal montante alla fibbia
        m.box(-0.35, -0.31, 1.16, 1.2, s * 0.628, s * 0.648, 'plastica2', 0.005)
        m.prism([(0, 0), (0.045, 0), (0.045, 1), (0, 1)], lambda u, v: (-0.352 + u, 1.17 - 0.87 * v, s * (0.632 + 0.045 * v)), lambda u, v: (-0.352 + u, 1.17 - 0.87 * v, s * (0.6355 + 0.045 * v)), 'nero')
    # specchietto di dentro e plafoniera
    m.obox((0.297, 1.3, 0), (0.0105, 0.037, 0.107), 'plastica', q=0.006)
    m.tube([(0.297, 1.31, 0), (0.272, 1.342, 0)], 0.007, 'plastica', 6)
    m.box(-0.03, 0.08, 1.325, 1.346, -0.05, 0.05, 'plastica2', 0.006)
    m.box(-0.02, 0.07, 1.321, 1.33, -0.035, 0.035, 'faro', 0.004)
    join(o, m.obj())
    finish(o, root)


# ---------------------------------------------------------------- dentro
def cuscino(m, c, h, mat, q=0.03, **r):
    m.obox(c, h, mat, q=q, **r)


def sedile(m, x, y, z):
    """seduta coi fianchi alti, schienale a coste, poggiatesta sui due ferri"""
    m.box(x - 0.2, x + 0.2, 0.285, y - 0.13, z - 0.2, z + 0.2, 'plastica', 0.01)
    for s in (-1, 1):
        m.box(x - 0.24, x + 0.24, 0.283, 0.3, z + s * 0.17 - 0.012, z + s * 0.17 + 0.012, 'metallo')
    m.obox((x + 0.01, y - 0.075, z), (0.255, 0.062, 0.225), 'stoffa', q=0.035, rz=0.06)
    for i in range(4):  # coste della seduta
        m.obox((x - 0.115 + i * 0.092, y - 0.012 + (i - 1.3) * 0.0055, z), (0.043, 0.014, 0.135), 'stoffa2', q=0.011, rz=0.06)
    for s in (-1, 1):
        m.obox((x + 0.02, y - 0.02, z + s * 0.19), (0.235, 0.036, 0.038), 'stoffa', q=0.026, rz=0.06)
    R = 0.17
    ux, uy = -math.sin(R), math.cos(R)
    bx, by = x - 0.275, y - 0.03
    P = lambda t, h: (bx + ux * t + uy * h, by + uy * t - ux * h)
    a = P(0.3, 0)
    m.obox((*a, z), (0.05, 0.315, 0.215), 'stoffa', q=0.035, rz=R)
    for i in range(5):
        a = P(0.1 + i * 0.092, 0.052)
        m.obox((*a, z), (0.013, 0.043, 0.13), 'stoffa2', q=0.011, rz=R)
    for s in (-1, 1):
        a = P(0.27, 0.05)
        m.obox((*a, z + s * 0.182), (0.034, 0.24, 0.036), 'stoffa', q=0.026, rz=R)
        a, b = P(0.58, 0), P(0.7, 0)
        m.tube([(*a, z + s * 0.055), (*b, z + s * 0.055)], 0.006, 'argento', 6)
    m.obox((*P(0.555, 0.047), z), (0.006, 0.006, 0.17), 'riga', q=0.003, rz=R)
    a = P(0.735, 0.012)
    m.obox((*a, z), (0.04, 0.07, 0.115), 'stoffa', q=0.028, rz=R)
    a = P(0.28, -0.052)
    m.obox((*a, z), (0.004, 0.26, 0.185), 'plastica', q=0.003, rz=R)  # il dorso
    # la manopola dello schienale
    s = 1 if z > 0 else -1
    m.lathe((x - 0.25, y - 0.03, z + s * 0.21), [(0, 0.03), (s * 0.022, 0.028), (s * 0.026, 0.018)], 'nero', 'z', 12)


def interni(root):
    m = M()
    # tappeti e tunnel
    m.box(-0.62, 0.82, 0.268, 0.283, -0.68, 0.68, 'moquette')
    for z in (-0.4, 0.4):
        m.box(0.12, 0.66, 0.28, 0.291, z - 0.2, z + 0.2, 'gomma2', 0.004)
        for i in range(9):
            m.box(0.15, 0.6, 0.289, 0.295, z - 0.16 + i * 0.04 - 0.006, z - 0.16 + i * 0.04 + 0.006, 'nero')
    m.hull([(x, y, z) for x in (-0.62, 0.78) for y, z in ((0.27, -0.12), (0.27, 0.12), (0.355, -0.085), (0.355, 0.085))], 'moquette')
    plancia(m)
    for z in (-SEAT_Z, SEAT_Z):
        sedile(m, -0.15, 0.47, z)
    # il divano: seduta fra i passaruota, schienale in due pezzi, ripiano con le casse
    m.box(-1.16, -0.6, 0.28, 0.34, -0.455, 0.455, 'plastica')
    m.obox((-0.87, 0.395, 0), (0.27, 0.07, 0.455), 'stoffa', q=0.035, rz=0.05)
    for s in (-1, 1):
        for i in range(4):
            m.obox((-1.02 + i * 0.1, 0.464 + i * 0.005, s * 0.235), (0.046, 0.012, 0.17), 'stoffa2', q=0.01, rz=0.05)
        R = 0.2
        ux, uy = -math.sin(R), math.cos(R)
        P = lambda t, h: (-1.17 + ux * t + uy * h, 0.42 + uy * t - ux * h)
        m.obox((*P(0.27, 0), s * 0.322), (0.05, 0.27, 0.315), 'stoffa', q=0.035, rz=R)
        for i in range(4):
            m.obox((*P(0.12 + i * 0.1, 0.05), s * 0.32), (0.013, 0.046, 0.2), 'stoffa2', q=0.011, rz=R)
        m.obox((*P(0.515, 0.047), s * 0.32), (0.006, 0.006, 0.26), 'riga', q=0.003, rz=R)
        # passaruota foderato
        m.box(RA - 0.13, RA + 0.44, 0.7, 0.768, s * 0.462, s * 0.72, 'moquette', 0.02)
        # le casse sul ripiano
        m.obox((-1.55, 0.905, s * 0.42), (0.1, 0.014, 0.14), 'plastica', q=0.008)
        for i in range(7):
            m.box(-1.625 + i * 0.025 - 0.004, -1.625 + i * 0.025 + 0.004, 0.917, 0.922, s * 0.42 - 0.12, s * 0.42 + 0.12, 'plastica2')
    m.box(-1.74, -1.3, 0.872, 0.892, -0.655, 0.655, 'pannello', 0.004)
    for s in (-1, 1):
        porta(m, s)
    finish(m.obj(), root)


def porta(m, s):
    """i pannelli delle quattro portiere: stoffa, bracciolo, maniglia, tasca"""
    Z = lambda d: s * (0.737 - d)
    for x0, x1, y0, tasca in ((-0.3, 0.775, 0.3, True), (-0.56, -0.335, 0.3, False), (-1.09, -0.56, 0.75, False)):
        m.box(x0, x1, y0, 0.872, Z(0), Z(0.018), 'pannello', 0.005)
        m.box(x0, x1, 0.845, 0.917, Z(0.0), Z(0.08), 'plastica', 0.012)
    for x0, x1, xh in ((-0.24, 0.6, 0.38), (-1.05, -0.4, -0.5)):
        m.box(x0, x1, 0.655 if x0 > -0.5 else 0.78, 0.825, Z(0.012), Z(0.025), 'stoffa2', 0.004)
        if x0 > -0.5:
            m.box(-0.22, 0.42, 0.59, 0.635, Z(0.01), Z(0.075), 'plastica', 0.014)
            m.box(0.05, 0.3, 0.632, 0.64, Z(0.03), Z(0.072), 'plastica2', 0.004)
            m.box(-0.2, 0.62, 0.31, 0.42, Z(0.01), Z(0.055), 'plastica', 0.008)
            m.lathe((0.655, 0.52, Z(0.016)), [(0, 0.07), (-s * 0.01, 0.067), (-s * 0.012, 0.05)], 'plastica', 'z', 18)
            for i in range(5):
                m.box(0.61, 0.7, 0.485 + i * 0.0175, 0.491 + i * 0.0175, Z(0.024), Z(0.031), 'plastica2')
        m.box(xh - 0.05, xh + 0.05, 0.775, 0.815, Z(0.02), Z(0.03), 'nero', 0.004)
        m.box(xh - 0.04, xh + 0.035, 0.79, 0.803, Z(0.028), Z(0.042), 'argento', 0.004)
        m.lathe((xh - 0.6 if x0 > -0.5 else -0.43, 0.9, Z(0.03)), [(0, 0.007), (0.035, 0.007), (0.04, 0.004)], 'nero', 'y', 8)


QX, QY, QZ, GR = 0.6, 0.985, -SEAT_Z, 0.078


def cifre(m, txt, x, y, z, h, mat, d=0.002):
    seg = {'0': 'abcdef', '1': 'bc', '2': 'abged', '3': 'abgcd', '4': 'fgbc', '5': 'afgcd', '6': 'afgedc', '7': 'abc', '8': 'abcdefg', '9': 'abcdfg', 'N': 'ecg', 'R': 'eg', ' ': '', '-': 'g'}
    w, t = h * 0.27, h * 0.065
    for i, ch in enumerate(txt):
        cz = z + (i - (len(txt) - 1) / 2) * h * 0.78
        for q in seg[ch]:
            dz, dy, hz, hy = {'a': (0, h / 2 - t, w, t), 'g': (0, 0, w, t), 'd': (0, t - h / 2, w, t), 'b': (w - t, h / 4, t, h / 4), 'c': (w - t, -h / 4, t, h / 4), 'f': (t - w, h / 4, t, h / 4), 'e': (t - w, -h / 4, t, h / 4)}[q]
            m.box(x - d, x, y + dy - hy, y + dy + hy, cz + dz - hz, cz + dz + hz, mat)


def plancia(m):
    # il corpo: imbottitura sopra, un ripiano lungo, la parte bassa che rientra
    up = [(0.87, 0.868), (0.72, 0.886), (0.6, 0.884), (0.578, 0.872), (0.572, 0.85), (0.585, 0.822), (0.64, 0.815), (0.8, 0.815)]
    lo = [(0.8, 0.82), (0.68, 0.82), (0.66, 0.765), (0.585, 0.755), (0.575, 0.735), (0.6, 0.64), (0.66, 0.56), (0.8, 0.54)]
    m.prism(up, lambda x, y: (x, y, -0.7), lambda x, y: (x, y, 0.7), 'plastica')
    m.prism(lo, lambda x, y: (x, y, -0.72), lambda x, y: (x, y, 0.72), 'plastica2')
    # il quadro: palpebra squadrata, fondo nero acceso
    hood = [(0.84, 0.87), (0.80, 1.0), (0.72, 1.066), (0.54, 1.082), (0.532, 1.076), (0.532, 1.066), (0.61, 1.058), (0.615, 0.87)]
    m.prism(hood, lambda x, y: (x, y, QZ - 0.222), lambda x, y: (x, y, QZ + 0.222), 'plastica')
    for s in (-1, 1):
        m.prism([(0.63, 0.872), (0.575, 0.872), (0.535, 1.07), (0.63, 1.07)], lambda x, y: (x, y, QZ + s * 0.208), lambda x, y: (x, y, QZ + s * 0.222), 'plastica')
    m.box(QX, QX + 0.016, 0.885, 1.058, QZ - 0.208, QZ + 0.208, 'quadro')
    at = lambda v, mx: -2.36 + v / mx * 4.72
    P = lambda z, a, r, x: (x, QY - 0.012 + math.cos(a) * r, z + math.sin(a) * r)
    for z, mx, big, lab, red in ((QZ - 0.105, 7000, 1000, lambda v: str(v // 1000), 5800), (QZ + 0.105, 160, 20, lambda v: '' if v % 40 else str(v), None)):
        m.lathe((QX - 0.004, QY - 0.012, z), [(0.004, GR + 0.004), (0.001, GR + 0.004), (0, GR)], 'argento', 'x', 28)
        m.lathe((QX - 0.0075, QY - 0.012, z), [(0.006, GR), (0, GR)], 'quadro', 'x', 28)
        k = 0
        while k <= mx:
            a, long = at(k, mx), k % big == 0
            r1, r0 = GR * 0.95, GR * (0.76 if long else 0.86)
            w = 0.0022 if long else 0.0012
            mat = 'ago' if red and k >= red else 'verde'
            u = Vector((0, -math.sin(a), math.cos(a))) * w
            A, B_ = Vector(P(z, a, r0, QX - 0.008)), Vector(P(z, a, r1, QX - 0.008))
            m.hull([p + e for p in (A - u, A + u, B_ - u, B_ + u) for e in (Vector((0, 0, 0)), Vector((-0.001, 0, 0)))], mat)
            if long and lab(k):
                q = P(z, a, GR * 0.57, 0)
                cifre(m, lab(k), QX - 0.008, q[1], q[2], 0.017 if k >= 100 else 0.02, 'verde', 0.001)
            k += big // 2
    for i in range(3):  # le spie, spente
        m.box(QX - 0.0015, QX, 0.905 + i * 0.013, 0.914 + i * 0.013, QZ - 0.009, QZ + 0.009, 'spia')
    m.box(QX - 0.002, QX, 0.965, 1.02, QZ - 0.017, QZ + 0.017, 'fessura')
    # i due «satelliti» ai lati del volante, coi comandi: niente levette
    for s in (-1, 1):
        z = QZ + s * 0.25
        m.obox((0.535, 0.93, z), (0.05, 0.055, 0.03), 'plastica2', q=0.012, rz=-0.25)
        m.tube([(0.56, 0.9, z), (0.62, 0.86, z)], 0.024, 'plastica', 8)
        for i in range(3):
            m.obox((0.489 - i * 0.0085, 0.962 - i * 0.032, z), (0.005, 0.012, 0.021), ('ambra', 'plastica3', 'plastica3')[i] if s > 0 else 'plastica3', q=0.003, rz=-0.25)
    # il piantone
    m.tube([(0.72, 0.8, QZ), (0.5, 0.905, QZ), (0.432, 0.938, QZ)], [0.045, 0.042, 0.03], 'plastica', 12)
    # al centro: bocchette, orologio acceso, radio, cursori, posacenere
    m.obox((0.6, 0.72, 0.02), (0.045, 0.125, 0.155), 'plastica', q=0.012, rz=0.0)
    X = 0.555
    for z in (-0.055, 0.095):
        m.box(X - 0.004, X + 0.01, 0.782, 0.836, z - 0.066, z + 0.066, 'nero', 0.004)
        for i in range(4):
            m.obox((X - 0.004, 0.791 + i * 0.012, z), (0.006, 0.0015, 0.06), 'plastica3', rz=0.4)
        m.box(X - 0.013, X - 0.004, 0.804, 0.814, z - 0.006, z + 0.006, 'plastica3', 0.002)
    m.box(X - 0.004, X + 0.01, 0.694, 0.768, -0.075, 0.115, 'nero', 0.004)
    m.box(X - 0.0055, X, 0.728, 0.76, -0.04, 0.08, 'quadro')
    for z in (-0.058, 0.098):
        m.lathe((X - 0.004, 0.744, z), [(0, 0.012), (-0.014, 0.011), (-0.016, 0.007)], 'argento', 'x', 12)
    for i in range(6):
        m.box(X - 0.01, X, 0.702, 0.716, -0.055 + i * 0.026, -0.036 + i * 0.026, 'plastica3', 0.003)
    for i in range(3):
        y = 0.678 - i * 0.017
        m.box(X - 0.0045, X, y - 0.002, y + 0.002, -0.08, 0.12, 'fessura')
        z = (-0.03, 0.06, 0.01)[i]
        m.box(X - 0.014, X, y - 0.006, y + 0.006, z - 0.008, z + 0.008, ('riga', 'plastica3', 'plastica3')[i], 0.002)
    m.box(X - 0.007, X + 0.01, 0.603, 0.63, -0.05, 0.09, 'plastica2', 0.004)
    # il lato del passeggero: bocchetta, cassetto, il filetto arancio
    m.box(0.576, 0.6, 0.642, 0.75, 0.25, 0.62, 'plastica3', 0.006)
    m.box(0.568, 0.585, 0.725, 0.739, 0.4, 0.47, 'nero', 0.004)
    for s in (-1, 1):
        m.box(0.566, 0.59, 0.832, 0.872, s * 0.6 - 0.055, s * 0.6 + 0.055, 'nero', 0.004)
        for i in range(3):
            m.obox((0.566, 0.841 + i * 0.011, s * 0.6), (0.006, 0.0015, 0.05), 'plastica3', rz=0.4)
    m.box(0.57, 0.576, 0.848, 0.858, 0.2, 0.45, 'riga', 0.002)
    # una cartina piegata lasciata sul ripiano
    m.obox((0.63, 0.829, 0.36), (0.045, 0.006, 0.1), 'bianco', q=0.002, ry=0.2)
    m.obox((0.63, 0.8365, 0.355), (0.043, 0.003, 0.05), 'stoffa2', q=0.001, ry=0.2)
    # consolle fra i sedili
    m.hull([(x, y, z * k) for z in (-1, 1) for x, y, k in ((0.62, 0.28, 0.09), (0.62, 0.6, 0.08), (0.52, 0.6, 0.08), (0.42, 0.42, 0.08), (-0.42, 0.4, 0.075), (-0.44, 0.28, 0.085))], 'plastica2')
    m.box(0.13, 0.37, 0.41, 0.421, -0.06, 0.06, 'plastica', 0.004)
    m.box(-0.2, 0.06, 0.402, 0.412, -0.045, 0.045, 'nero', 0.003)
    m.lathe((0.0, 0.41, 0.015), [(0, 0.03), (0.03, 0.03), (0.032, 0.027), (0.018, 0.026), (0.018, 0)], 'plastica3', 'y', 14)


def mossi(root):
    """i pezzi che muove vehicles/car.ts, coi nomi della berlina"""
    def tag(name, at, build, layer=None):
        piv = K.pivot('pezzo_' + name, root, at)
        m = M()
        build(m)
        finish(m.obj(), piv, 40, layer)
    def leva(m):
        m.lathe((0.25, 0.418, 0), [(0, 0.055), (0.02, 0.045), (0.032, 0.046), (0.05, 0.034), (0.06, 0.035), (0.085, 0.02), (0.11, 0.012)], 'nero', 'y', 12)
        m.tube([(0.25, 0.47, 0), (0.243, 0.6, 0)], 0.0065, 'argento', 8)
        m.lathe((0.243, 0.595, 0), [(0, 0.012), (0.012, 0.018), (0.04, 0.025), (0.058, 0.024), (0.07, 0.012)], 'plastica', 'y', 12)
        m.lathe((0.243, 0.6655, 0), [(0, 0.014), (0.001, 0.013)], 'bianco', 'y', 10)
    tag('leva', (0.25, 0.415, 0), leva)
    def mano(m):
        m.tube([(-0.36, 0.41, 0), (-0.25, 0.432, 0), (-0.13, 0.452, 0)], [0.012, 0.012, 0.011], 'plastica', 8)
        m.tube([(-0.2, 0.441, 0), (-0.09, 0.46, 0)], [0.017, 0.016], 'nero', 10)
        m.lathe((-0.09, 0.46, 0), [(0, 0.008), (0.012, 0.007)], 'argento', 'x', 8)
    tag('freno-mano', (-0.36, 0.41, 0), mano)
    for name, z, w in (('pedale-frizione', -0.48, 0.03), ('pedale-freno', -0.375, 0.034), ('pedale-gas', -0.275, 0.022)):
        def ped(m):
            m.tube([(0.69, 0.6, z), (0.675, 0.48, z), (0.655, 0.41, z)], 0.007, 'metallo', 6)
            m.obox((0.647, 0.4, z), (0.007, 0.036, w), 'gomma', q=0.004, rz=0.35)
            for i in range(4):
                m.obox((0.64 + (i - 1.5) * -0.006, 0.4 + (i - 1.5) * 0.016, z), (0.003, 0.003, w * 0.85), 'plastica3', rz=0.35)
        tag(name, (0.69, 0.6, z), ped)
    for name, z in (('ago-giri', QZ - 0.105), ('ago-vel', QZ + 0.105)):
        def ago(m):
            y = QY - 0.012
            m.hull([(x, y + dy, z + dz) for x in (QX - 0.013, QX - 0.011) for dy, dz in ((-0.016, -0.003), (-0.016, 0.003), (GR * 0.86, -0.001), (GR * 0.86, 0.001))], 'ago')
            m.lathe((QX - 0.0145, y, z), [(0.006, 0.011), (0, 0.011), (-0.002, 0.007)], 'fessura', 'x', 12)
        tag(name, (QX - 0.01, QY - 0.012, z), ago)
    tag('radio-luce', (0.555, 0.744, 0.02), lambda m: cifre(m, '98 4', 0.5495, 0.744, 0.03, 0.021, 'ambra', 0.001))
    for g in 'RN1234':
        tag('marcia-' + g, (QX, 0.99, QZ), lambda m: cifre(m, g, QX - 0.002, 0.992, QZ, 0.038, 'ambra', 0.001))
    # i vetri che scendono: il perno sta sulla cintura, sul piano del vetro, così car.ts li accorcia lungo l'inclinazione
    for i in range(4):
        s = 1 if i % 2 else -1
        w = offset(WF if i < 2 else WR, -0.004)
        def vetro(m):
            m.prism(w, lambda x, y: (x, y, s * (wz(y) - 0.02)), lambda x, y: (x, y, s * (wz(y) - 0.0245)), 'vetro')
        tag(f'vetro-{i}', (0, 0.9, s * (wz(0.9) - 0.022)), vetro, {'vetro': f'vetro_v{i}'})
        x, y = (0.18, 0.545) if i < 2 else (-0.45, 0.62)
        def man(m):
            z = s * 0.717
            m.lathe((x, y, z), [(0, 0.024), (-s * 0.012, 0.02), (-s * 0.018, 0.012)], 'plastica', 'z', 12)
            m.obox((x + 0.045, y, z - s * 0.02), (0.05, 0.008, 0.005), 'plastica3', q=0.003)
            m.lathe((x + 0.088, y, z - s * 0.022), [(0, 0.009), (-s * 0.026, 0.011), (-s * 0.03, 0.006)], 'nero', 'z', 10)
        tag(f'manovella-{i}', (x, y, s * 0.717), man)


def luci(root):
    piv = K.pivot('pezzo_fari', root)
    m = M()
    for s in (-1, 1):
        a, b = sorted((s * 0.353, s * 0.692))
        m.prism(rect(a, b, 0.531, 0.639, 0.007, 3), lambda z, y: (NOSE - 0.004, y, z), lambda z, y: (NOSE + 0.002, y, z), 'acceso')
    finish(m.obj(), piv, 60, {'luce': 'luce_fari'})
    piv = K.pivot('pezzo_stop', root)
    m = M()
    for s in (-1, 1):
        a, b = sorted((s * 0.505, s * 0.666))
        m.prism(rect(a, b, 0.65, 0.762, 0.006, 3), lambda z, y: (TAIL, y, z), lambda z, y: (TAIL - 0.0205, y, z), 'stop')
    finish(m.obj(), piv, 60, {'luce': 'luce_stop'})


def urti(root):
    for name, x0, x1, y0, y1, z in (('col_scocca', -2, 2, 0.25, 0.95, 0.8), ('col_serra', -1.7, 0.5, 0.95, 1.42, 0.68)):
        m = M()
        m.box(x0, x1, y0, y1, -z, z, 'nero')
        o = m.obj()
        me = o.data
        n = bpy.data.objects.new(name, me)
        bpy.data.objects.remove(o)
        K.place(n, root)
        n.display_type = 'WIRE'


# ---------------------------------------------------------------- cerchi e volante
def ruota(root):
    """gomma larga e coppa di plastica grigia piatta, a feritoie inclinate; il lato +z è quello fuori"""
    m = M()
    R, H = 0.326, 0.085
    m.lathe((0, 0, 0), [(-H + 0.01, 0.205), (-H, 0.225), (-H - 0.004, 0.265), (-H + 0.012, 0.308), (-H + 0.028, R), (H - 0.028, R), (H - 0.012, 0.308), (H + 0.004, 0.265), (H, 0.225), (H - 0.01, 0.205)], 'gomma', 'z', 36)
    for i in range(36):  # il battistrada
        a = TAU * i / 36
        for k in (-1, 1):
            b = a + k * 0.03
            m.obox((math.cos(b) * R, math.sin(b) * R, k * 0.034), (0.004, 0.022, 0.026), 'gomma2', rz=b)
    m.lathe((0, 0, 0), [(H - 0.03, 0.212), (H - 0.004, 0.212), (H + 0.002, 0.204), (H + 0.001, 0.19), (H - 0.012, 0.182)], 'metallo', 'z', 36)
    m.lathe((0, 0, 0), [(-H + 0.02, 0.2), (H - 0.02, 0.2)], 'fessura', 'z', 24)
    # la coppa: un piatto quasi pieno
    m.lathe((0, 0, 0), [(H - 0.024, 0.19), (H - 0.004, 0.19), (H + 0.004, 0.178), (H + 0.01, 0.12), (H + 0.012, 0.066), (H + 0.008, 0.06), (H + 0.008, 0.0)], 'argento', 'z', 36)
    for i in range(16):
        a = TAU * i / 16
        c, s = math.cos(a), math.sin(a)
        q = [(0.092, -0.008), (0.168, -0.02), (0.168, 0.004), (0.092, 0.008)]
        m.prism([(c * r - s * t, s * r + c * t) for r, t in q], lambda x, y: (x, y, H), lambda x, y: (x, y, H + 0.0125 - max(0, math.hypot(x, y) - 0.12) * 0.13), 'fessura')
    m.lathe((0, 0, 0), [(H, 0.05), (H + 0.014, 0.05), (H + 0.018, 0.044), (H + 0.018, 0.0)], 'plastica2', 'z', 20)
    for i in range(3):
        a = TAU * i / 3 + 0.4
        m.lathe((math.cos(a) * 0.03, math.sin(a) * 0.03, 0), [(H, 0.0075), (H + 0.0215, 0.0075), (H + 0.023, 0.005)], 'cromo', 'z', 6)
    m.tube([(0.198, 0, H + 0.002), (0.206, 0, H + 0.014)], 0.004, 'nero', 5)
    finish(m.obj(), root)


def volante(root):
    """una razza sola, larga, che scende dal mozzo; nel piano YZ, chi guida sta verso -x"""
    m = M()
    R = 0.187
    n = 40
    m.tube([(0, math.cos(TAU * i / n) * R, math.sin(TAU * i / n) * R) for i in range(n)], 0.0135, 'nero', 10, closed=True)
    # la razza: dal mozzo in giù, si allarga verso la corona
    rings = []
    for y, w, x, t in ((0.04, 0.05, 0.018, 0.016), (-0.03, 0.052, 0.014, 0.016), (-0.09, 0.04, 0.008, 0.012), (-0.14, 0.036, 0.003, 0.01), (-0.186, 0.044, 0.0, 0.009)):
        rings.append([(x + a * t, y, b * w) for a, b in ((-1, -0.8), (-1, 0.8), (-0.4, 1), (0.6, 1), (1, 0.8), (1, -0.8), (0.6, -1), (-0.4, -1))])
    m.loft(rings, 'plastica')
    m.obox((0.0, 0.0, 0), (0.024, 0.052, 0.062), 'plastica2', q=0.014)
    m.box(-0.0265, -0.022, -0.012, 0.012, -0.03, 0.03, 'argento', 0.002)
    for i in range(2):
        m.box(-0.0275, -0.024, -0.006 + i * 0.008, -0.002 + i * 0.008, -0.022, 0.022, 'riga')
    m.tube([(0.02, 0, 0), (0.075, 0, 0)], 0.026, 'plastica', 12)
    for a in (0.55, -0.55):  # le impronte dei pollici
        m.tube([(-0.004, math.cos(a + k * 0.12) * R, math.sin(a + k * 0.12) * R) for k in (-1, -0.5, 0, 0.5, 1)], 0.0158, 'plastica3', 8)
    finish(m.obj(), root)


def radice(name):
    e = bpy.data.objects.new(name, None)
    bpy.context.scene.collection.objects.link(e)
    bpy.context.view_layer.update()
    return e


def run(base):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    r = radice('auto-fuga-radice')
    for f in (corpo, serra, interni, mossi, luci, urti):
        f(r)
    a = radice('auto-fuga-ruota-radice')
    ruota(a)
    v = radice('auto-fuga-volante-radice')
    volante(v)
    for name in ('auto-fuga', 'auto-fuga-ruota', 'auto-fuga-volante'):
        K.export(name + '-radice', os.path.join(base, 'auto-fuga', name + '.glb'))
    a.location, v.location = (3, 0, 0.33), (3, 1, 0.95)
    bpy.ops.outliner.orphans_purge(do_recursive=True)
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(HERE, 'auto-fuga.blend'))


if '--' in sys.argv:
    run(os.path.abspath(sys.argv[sys.argv.index('--') + 1]))
