# Il furgone aggiustato della banda (Phil, 26 dicembre): un furgoncino dell'Est degli anni 80, passo medio, muso corto col
# motore davanti, cinque posti veri e il vano di carico vuoto dietro la panca. Nessun marchio.
# Senza finestra: blender -b --factory-startup --python blender/furgone/carrozzeria.py -- <cartella blender>
# È il terzo mezzo del sistema della macchina (vehicles/car/): stessi nomi dei pezzi dell'auto della fuga. Le misure stanno
# anche in client/src/assets/catalog/veicoli/furgone.ts (VAN_BODY): se cambiano qui, cambiano lì.
# Gli attrezzi (M, boolean, finish…) sono quelli della berlina, cerchi e cifre quelli dell'auto della fuga.
# Coordinate del gioco: x avanti, y su, z a destra, origine a terra al centro.
import importlib.util
import math
import os
import sys

import bmesh
import bpy
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))
_argv, sys.argv = sys.argv, ['x']  # i file delle altre auto partono da soli se vedono «--»
_spec = importlib.util.spec_from_file_location('fuga', os.path.join(HERE, '..', 'auto-fuga', 'carrozzeria.py'))
F = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(F)
sys.argv = _argv
K = F.K
M, rpoly, rect, offset, boolean, smooth, join, TAU, pivot = K.M, K.rpoly, K.rect, K.offset, K.boolean, K.smooth, K.join, K.TAU, K.pivot

for n, layer, c in (
    ('legno', 'clay', (0.5, 0.37, 0.23)), ('legno2', 'clay', (0.42, 0.3, 0.18)), ('pelle', 'clay', (0.34, 0.2, 0.13)),
    ('pelle2', 'clay', (0.4, 0.245, 0.16)), ('nastro', 'clay', (0.55, 0.56, 0.56)), ('stucco', 'clay', (0.5, 0.48, 0.45)),
    ('fodera', 'clay', (0.62, 0.58, 0.48)), ('lamierino', 'clay', (0.33, 0.35, 0.34)), ('ruggine', 'clay', (0.36, 0.2, 0.12)),
):
    K.PAL[n] = (layer, c)
    K.NAMES.append(n)

NOSE, TAIL, HW, ROOF = 2.35, -2.35, 0.95, 2.135
FA, RA, HUB, TRACK = 1.62, -1.35, 0.33, 0.8
FLOOR, BELLY, BELT = 0.5, 0.3, 1.22
COWL = 1.45  # la base del parabrezza
SEATS = [(0.4, 0.86, -0.47), (0.4, 0.86, 0.47), (-0.52, 0.86, -0.54), (-0.52, 0.86, 0.54), (-0.52, 0.86, 0.0)]
STEER = (0.96, 1.3, -0.47)
BACK = -0.95  # la spalliera della panca: dietro comincia il carico
ARX, ARY = 0.43, 0.47  # mezza lunghezza e altezza dell'arco sopra il mozzo: la ruota sale di 12 cm


# ---------------------------------------------------------------- la forma
def top(x):
    """la linea di sopra: cofano corto, parabrezza dritto, tetto quasi piatto"""
    if x >= COWL:
        return 1.14 - 0.15 * ((x - COWL) / 0.9) ** 1.8
    if x >= 0.95:
        return 1.14 + (COWL - x) / 0.5 * 0.92
    pts = [(0.95, 2.06), (0.88, 2.1), (0.72, 2.125), (0.4, ROOF), (-2.05, ROOF), (-2.28, 2.12), (-2.335, 2.1), (-2.35, 2.075)]
    for (a, ya), (b, yb) in zip(pts, pts[1:]):
        if x >= b:
            return ya + (yb - ya) * (a - x) / (a - b)
    return 2.075


def wide(y):
    """mezza larghezza: fianco dritto fino alla cintura, poi stringe appena verso il tetto"""
    return HW - 0.095 * max(0, (y - 1.2)) / 0.9


def half(x):
    T = top(x)
    r = (1 - smooth(0, 0.06, NOSE - x)) * 0.045 + (1 - smooth(0, 0.03, x - TAIL)) * 0.015
    T -= r * 0.9
    q = 0.06 if x > 1.0 else 0.06 + 0.05 * smooth(1.0, 0.7, x) if x < 0.7 else 0.06 + 0.05 * (1.0 - x) / 0.3
    lo = [(BELLY, 0.0), (BELLY, 0.78), (0.315, 0.87), (0.36, 0.925), (0.45, 0.944), (0.62, HW)]
    hi = T - q
    side = [(0.62 + (hi - 0.62) * f, None) for f in (0.2, 0.4, 0.6, 0.8, 1.0)]
    P = lo + [(y, wide(y)) for y, _ in side]
    zc = wide(hi) - q
    P += [(hi + q * math.sin(a), zc + q * math.cos(a)) for a in (0.39, 0.785, 1.178, 1.5708)]
    P += [(T + 0.007, zc * 0.72), (T + 0.013, zc * 0.4), (T + 0.015, 0.0)]
    return [(y, max(0.0, z - r * min(1, z / 0.4))) for y, z in P]


def ring(x):
    h = half(x)
    return [(x, y, z) for y, z in h] + [(x, y, -z) for y, z in h[-2:0:-1]]


def lin(pts, v):
    for (a, p), (b, q) in zip(pts, pts[1:]):
        if a <= v <= b:
            return p + (q - p) * (v - a) / ((b - a) or 1)
    return pts[-1][1] if v > pts[-1][0] else pts[0][1]


zside = lambda x, y: lin([(y_, z_) for y_, z_ in half(x)[1:12]], y)
ytop = lambda x, z: lin(sorted((z_, y_) for y_, z_ in half(x)[11:]), abs(z))


def piega(x, z):
    """il muso è bombato in pianta e un filo più stretto; dal parabrezza in giù è dritto"""
    k = smooth(1.5, 2.25, x)
    return x - 0.13 * k * (min(1.1, abs(z) / HW)) ** 2.4, z * (1 - 0.035 * k)


def fin(o, *a, **k):
    """la piega del muso sulla mesh finita (prima si affettano le facce larghe, se no resterebbero piatte), poi le normali"""
    bm = bmesh.new()
    bm.from_mesh(o.data)
    if any(v.co.x > 1.7 for v in bm.verts):
        for i in range(-8, 9):
            g = [f for f in bm.faces if max(v.co.x for v in f.verts) > 1.9]
            geo = list({e for f in g for e in f.edges}) + list({v for f in g for v in f.verts}) + g
            bmesh.ops.bisect_plane(bm, geom=geo, plane_co=(0, i * 0.11 + 0.013, 0), plane_no=(0, 1, 0), dist=1e-5)
        for v in bm.verts:
            x, z = piega(v.co.x, -v.co.y)
            v.co.x, v.co.y = x, -z
    bm.to_mesh(o.data)
    bm.free()
    out = K.finish(o, *a, **k)
    for n in out:  # i tagli lasciano qualche faccia doppia: via, se no l'esportatore si lamenta
        if n.data.validate():
            print('RIPULITA', n.parent.name, n.name)
    return out


def copia(o):
    p = o.copy()
    p.data = o.data.copy()
    o.users_collection[0].objects.link(p)
    return p


def groove(c, pts, s, g=0.004, dp=0.012):
    """giuntura scavata nel fianco lungo una linea (x, y)"""
    for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
        d = Vector((x1 - x0, y1 - y0)).normalized()
        n = Vector((-d.y, d.x)) * g
        a, b = Vector((x0, y0)) - d * g, Vector((x1, y1)) + d * g
        c.prism([tuple(p) for p in (a + n, b + n, b - n, a - n)], lambda x, y: (x, y, s * (wide(y) - dp)), lambda x, y: (x, y, s * 1.1), 'fessura')


xa = lambda y: COWL - (y - 1.14) / 0.92 * 0.5  # il piano del parabrezza
FR, LA = F.slant(xa, 1.14, 2.06, 1)
PA = rpoly([(-0.8, 0.07), (0.8, 0.07), (0.735, LA - 0.055), (-0.735, LA - 0.055)], 0.05, 4)
WF = rpoly([(0.17, 1.24), (1.225, 1.24), (0.86, 1.91), (0.17, 1.91)], [0.025, 0.02, 0.05, 0.03], 4)
WR = rpoly([(-0.93, 1.24), (-0.04, 1.24), (-0.04, 1.91), (-0.93, 1.91)], 0.04, 4)
WD = [(0.165, 1.235), (1.03, 1.235), (1.03, 1.61), (0.865, 1.915), (0.165, 1.915)]  # quello che scende
WQ = [(1.045, 1.235), (1.23, 1.235), (1.045, 1.585)]  # il triangolo fisso
WT = lambda s: rect(*sorted((s * 0.13, s * 0.63)), 1.3, 1.82, 0.04, 4)  # i vetri dei portelloni
side = lambda s: (lambda x, y, h: (x, y, s * (wide(y) + h)))
arco = lambda ax, a=ARX, b=ARY, n=18: [(ax + a, 0.1), (ax + a, HUB)] + [(ax + a * math.cos(math.pi * i / n), HUB + b * math.sin(math.pi * i / n)) for i in range(1, n)] + [(ax - a, HUB), (ax - a, 0.1)]
DOOR = 0.765  # mezza luce dei portelloni
STATIONS = sorted({TAIL, -2.347, -2.335, -2.32, -2.28, -2.05, -1.75, -1.4, -1.05, -0.7, -0.35, 0.0, 0.4, 0.6, 0.72, 0.8, 0.88, 0.95, 1.05, 1.2, 1.35, COWL, 1.55, 1.7, 1.85, 2.0, 2.12, 2.22} | {NOSE - e for e in (0.06, 0.04, 0.022, 0.01, 0.003, 0.0)})


# ---------------------------------------------------------------- la scocca
def dentro_ring(x, floor=FLOOR):
    t = min(2.05, top(x) - 0.075)
    P = [(floor, wide(1) - 0.06), (1.2, wide(1.2) - 0.06), (t - 0.08, wide(t - 0.08) - 0.06), (t - 0.02, wide(t) - 0.095), (t, wide(t) - 0.16)]
    return [(x, y, z) for y, z in P] + [(x, y, -z) for y, z in P[::-1]]


def corpo(root):
    m = M()
    m.loft([ring(x) for x in STATIONS], 'vernice')
    o = m.obj()
    # l'abitacolo e il vano, meno le scatole delle ruote
    c = M()
    c.loft([dentro_ring(x) for x in (BACK - 0.02, 0.4, 0.7, 0.88, 0.95, 1.05, 1.2, 1.38)], 'fodera')
    cab = c.obj()
    c = M()
    c.loft([dentro_ring(x, FLOOR + 0.0005) for x in (-2.3, BACK - 0.0195)], 'vernice2')
    car = c.obj()
    for q in (cab, car):
        c = M()
        for s in (-1, 1):
            c.box(FA - ARX - 0.035, 2.4, 0.2, 0.835, s * 0.45, s * 1.0, 'moquette')
            c.box(RA - ARX - 0.03, RA + ARX + 0.03, 0.2, 0.835, s * 0.56, s * 1.0, 'lamierino')
        boolean(q, c.obj())
        boolean(o, q)
    # i vetri
    c = M()
    for w in (WF, WR):
        c.prism(w, lambda x, y: (x, y, -1.1), lambda x, y: (x, y, 1.1), 'gomma')
    c.prism(PA, lambda z, t: FR(z, t, -0.2), lambda z, t: FR(z, t, 0.1), 'gomma')
    boolean(o, c.obj())
    # i vani delle ruote
    c = M()
    for s in (-1, 1):
        c.prism(arco(FA), lambda x, y: (x, y, s * 0.48), lambda x, y: (x, y, s * 1.1), 'dentro')
        c.prism(arco(RA), lambda x, y: (x, y, s * 0.6), lambda x, y: (x, y, s * 1.1), 'dentro')
    boolean(o, c.obj())
    # davanti la calandra incassata, dietro i fanali
    c = M()
    c.prism(rect(-0.47, 0.47, 0.6, 0.85, 0.03, 3), lambda z, y: (NOSE - 0.03, y, z), lambda z, y: (NOSE + 0.2, y, z), 'nero')
    boolean(o, c.obj())
    # giunture: portiere davanti, la scorrevole a destra (la guida sul fianco), a sinistra un pannello liscio con le pieghe
    c = M()
    for s in (-1, 1):
        groove(c, [(0.09, 0.4), (0.09, 1.97)], s)
        groove(c, [(0.09, 0.4), (1.08, 0.4)], s)
        groove(c, [(1.08, 0.4), (1.13, 0.6), (1.25, 0.86), (1.27, 1.17)], s)
        groove(c, [(1.27, 1.17), (0.83, 1.97), (0.09, 1.97)], s)
        groove(c, [(1.27, 1.075), (1.5, 1.07)], s, 0.003, 0.01)
        for y in (0.98, 1.02):  # la piega della lamiera lungo il fianco di dietro
            groove(c, [(-2.26, y), (-1.02, y)] if s < 0 else [(-2.2, y), (-1.0, y)], s, 0.005, 0.007)
    groove(c, [(-0.99, 0.4), (-0.99, 1.97), (0.03, 1.97), (0.03, 0.4), (-0.99, 0.4)], 1)
    groove(c, [(-0.99, 0.4), (-0.99, 1.97)], -1)
    # sportellino del carburante, a sinistra
    groove(c, [(-1.98, 0.74), (-1.8, 0.74), (-1.8, 0.9), (-1.98, 0.9), (-1.98, 0.74)], -1, 0.003, 0.01)
    boolean(o, c.obj())
    cofano(o, root)
    portelloni(o, root)
    m = M()
    archi(m)
    fianchi(m)
    muso(m)
    coda(m)
    vetri(m)
    toppe(m)
    join(o, m.obj())
    fin(o, root)
    for sgn, name in ((1, 'davanti'), (-1, 'dietro')):
        m = M()
        paraurti(m, sgn)
        fin(m.obj(), pivot('pezzo_paraurti-' + name, root))
    m = M()
    m.tube([(-0.7, 0.27, 0.3), (-1.2, 0.27, 0.36), (-1.6, 0.25, 0.48), (-2.4, 0.22, 0.5)], [0.024, 0.024, 0.024, 0.027], 'ruggine', 10)
    m.lathe((-2.403, 0.22, 0.5), [(0, 0.021), (-0.001, 0.0)], 'nero', 'x', 10)
    m.obox((-1.98, 0.235, 0.49), (0.17, 0.05, 0.085), 'metallo', q=0.03)
    fin(m.obj(), pivot('pezzo_scarico-serie', root))


CERNIERA = (1.5, 1.12, 0)
COFANO = (1.515, 2.285, 0.74)


def cofano(o, root):
    """il cofano corto si stacca dalla lamiera, e sotto si scava il vano motore"""
    def vol(g):
        c = M()
        x0, x1, w = COFANO[0] - g, COFANO[1] + g, COFANO[2] + g
        X = [x0] + [1.6 + i * 0.1 for i in range(7)] + [x1]
        c.loft([[(x, top(x) - 0.05, -w), (x, 1.4, -w), (x, 1.4, w), (x, top(x) - 0.05, w)] for x in X], 'dentro')
        return c.obj()
    p = copia(o)
    boolean(p, vol(0), 'INTERSECT')
    boolean(o, vol(0.004))
    c = M()
    c.box(1.49, 2.27, 0.38, 1.4, -0.44, 0.44, 'dentro')
    boolean(o, c.obj())
    m = M()
    for z in (-0.5, 0.0, 0.5):  # i rinforzi sotto
        m.hull([(x, top(x) - d, z + e) for x in (1.58, 2.2) for d in (0.045, 0.07) for e in (-0.03, 0.03)], 'dentro')
    for z in (-0.5, 0.5):  # due nervature sopra: tengono ferma la lamiera
        m.loft([[(x, ytop(x, z) + h, z + e) for h, e in ((-0.01, -0.03), (0.012 * k, -0.016), (0.012 * k, 0.016), (-0.01, 0.03))] for x, k in ((1.58, 0.1), (1.66, 1), (2.1, 1), (2.2, 0.1))], 'vernice')
    join(p, m.obj())
    fin(p, pivot('pezzo_cofano', root, CERNIERA), 32, {'clay': 'cofano'})
    # attorno al motore: radiatore, batteria, vaschetta
    m = M()
    m.box(2.2, 2.255, 0.45, 0.88, -0.36, 0.36, 'nero', 0.01)
    for i in range(12):
        m.box(2.193, 2.2, 0.47 + i * 0.033, 0.483 + i * 0.033, -0.33, 0.33, 'metallo')
    m.box(1.54, 1.72, 0.62, 0.82, 0.27, 0.42, 'plastica2', 0.01)
    m.box(1.53, 1.73, 0.6, 0.62, 0.26, 0.43, 'metallo')
    for z in (0.305, 0.385):
        m.lathe((1.63, 0.82, z), [(0, 0.012), (0.014, 0.012)], 'metallo', 'y', 8)
    m.box(1.54, 1.66, 0.7, 0.86, -0.42, -0.31, 'indicatore', 0.02)
    m.lathe((1.6, 0.86, -0.365), [(0, 0.025), (0.02, 0.025), (0.022, 0.02)], 'rosso', 'y', 12)
    m.tube([(2.19, 0.84, -0.2), (2.08, 0.87, -0.3), (1.8, 0.84, -0.36), (1.66, 0.76, -0.37)], 0.02, 'gomma', 8)
    fin(m.obj(), root)


def portelloni(o, root):
    """due ante coi cardini ai lati: «baule» la sinistra, «baule-2» la destra (rotation.y −/+ per aprirle)"""
    Y0, Y1 = 0.43, 1.99
    lamiera = copia(o)
    c = M()
    c.box(TAIL - 0.2, TAIL + 0.051, Y0 - 0.004, Y1 + 0.004, -DOOR - 0.004, DOOR + 0.004, 'vernice2')
    boolean(o, c.obj())
    for s, name in ((-1, 'baule'), (1, 'baule-2')):
        p = copia(lamiera)
        c = M()
        c.box(TAIL - 0.2, TAIL + 0.047, Y0, Y1, s * 0.003, s * DOOR, 'vernice2')
        boolean(p, c.obj(), 'INTERSECT')
        c = M()
        c.prism(WT(s), lambda z, y: (TAIL - 0.2, y, z), lambda z, y: (TAIL + 0.2, y, z), 'gomma')
        boolean(p, c.obj())
        X = lambda z, y, h: (TAIL - h, y, z)
        m = M()
        m.frame(offset(WT(s), -0.014), X, 0.026, -0.052, 0.005, 'gomma')
        m.prism(WT(s), lambda z, y: X(z, y, -0.02), lambda z, y: X(z, y, -0.025), 'vetro')
        # dentro: il fondo di compensato e un tirante; fuori: le nervature, i cardini, la maniglia
        m.box(TAIL + 0.046, TAIL + 0.056, 0.56, 1.24, s * 0.05, s * 0.71, 'legno', 0.003)
        for y in (0.72, 1.1):
            m.hull([X(s * z, y + d, h) for z in (0.1, 0.67) for d, h in ((-0.022, -0.002), (-0.012, 0.01), (0.012, 0.01), (0.022, -0.002))], 'vernice')
        for y in (0.6, 1.24, 1.86):
            m.obox((TAIL - 0.012, y, s * 0.72), (0.007, 0.016, 0.055), 'metallo', q=0.004)
            m.tube([(TAIL - 0.014, y - 0.035, s * DOOR), (TAIL - 0.014, y + 0.035, s * DOOR)], 0.013, 'metallo', 8)
        if s > 0:
            m.box(TAIL - 0.012, TAIL, 0.86, 0.93, 0.03, 0.19, 'plastica', 0.005)
            m.box(TAIL - 0.032, TAIL - 0.01, 0.9, 0.922, 0.04, 0.18, 'cromo', 0.006)
            m.lathe((TAIL, 0.83, 0.07), [(0, 0.014), (-0.008, 0.014), (-0.009, 0.0)], 'metallo', 'x', 10)
        else:
            K.targa(m, -1, TAIL - 0.013, 0.88)
        # la guarnizione dove le ante si toccano
        if s > 0:
            m.box(TAIL - 0.007, TAIL + 0.01, Y0 + 0.02, Y1 - 0.02, -0.014, 0.014, 'gomma', 0.003)
        join(p, m.obj())
        fin(p, pivot('pezzo_' + name, root, (TAIL, 1.2, s * DOOR)), 32, {'clay': name, 'vetro': 'vetro_' + name})
    bpy.data.objects.remove(lamiera, do_unlink=True)


def archi(m, out=0.0, mat='vernice'):
    """il labbro degli archi (out: di quanto sporge in più, i codolini del kit)"""
    for s in (-1, 1):
        for ax in (FA, RA):
            p = [(x, max(y, 0.33 if x > ax else 0.33)) for x, y in arco(ax, n=20)[1:-1]]
            p = [(p[0][0], 0.335)] + p[1:-1] + [(p[-1][0], 0.335)]
            rings = []
            for i, (x, y) in enumerate(p):
                a, b = Vector(p[max(0, i - 1)]), Vector(p[min(len(p) - 1, i + 1)])
                d = (b - a).normalized()
                n = Vector((d.y, -d.x))
                w = 0.05 + out
                prof = [(-0.006, -0.05), (-0.006, 0.012 + out), (0.006, 0.019 + out), (w * 0.7, 0.014 + out * 0.7), (w, 0.001), (w, -0.02)]
                rings.append([(x + n.x * k, y + n.y * k, s * (zside(min(2.25, x), max(0.45, y)) + h)) for k, h in prof])
            m.loft(rings, mat)


def fianchi(m):
    for s in (-1, 1):
        # la fascia di gomma, interrotta alle portiere; il sottoporta nero
        for x0, x1 in ((-2.28, -1.83), (-0.86, 0.075), (0.105, 1.115)):
            y = 0.68
            m.hull([(x, y + d, s * (HW + h)) for x in (x0, x1) for d, h in ((-0.03, -0.01), (-0.02, 0.014), (0.02, 0.014), (0.03, -0.01))], 'plastica')
        m.hull([(x, y, s * z) for x in (-0.88, 1.15) for y, z in ((0.29, 0.86), (0.28, 0.9), (0.335, 0.945), (0.375, 0.945), (0.375, 0.92))], 'plastica')
        # maniglie
        for x in (0.22,) if s < 0 else (0.22, -0.13):
            m.prism(rect(x - 0.075, x + 0.075, 1.08, 1.135, 0.01, 3), lambda u, v: (u, v, s * (HW - 0.004)), lambda u, v: (u, v, s * (HW + 0.004)), 'plastica')
            m.box(x - 0.065, x + 0.065, 1.108, 1.128, s * (HW + 0.003), s * (HW + 0.026), 'cromo', 0.006)
            m.lathe((x - 0.055, 1.093, s * HW), [(0, 0.009), (s * 0.007, 0.009), (s * 0.008, 0.005)], 'metallo', 'z', 8)
        # freccia laterale, gocciolatoio
        z = zside(1.36, 0.98)
        m.box(1.33, 1.4, 0.965, 1.0, s * (z - 0.004), s * (z + 0.012), 'arancio', 0.006)
        X = [0.86, 0.4, -0.5, -1.4, -2.3]
        m.loft([[(x, y, s * (wide(y) + h)) for y, h in ((1.985, -0.02), (1.985, 0.012), (1.997, 0.022), (2.008, 0.01), (2.008, -0.02))] for x in X], 'gomma')
        specchio(m, s)
    # la guida della porta scorrevole
    m.box(-2.2, -1.0, 1.085, 1.115, HW - 0.004, HW + 0.012, 'metallo', 0.004)
    m.box(-2.19, -1.0, 1.094, 1.106, HW + 0.01, HW + 0.014, 'fessura')
    # tergicristalli, spruzzini, feritoie sotto il parabrezza
    for i in range(22):
        m.obox((1.482, 1.1395, -0.55 + i * 0.0524), (0.016, 0.004, 0.012), 'nero', rz=-0.05)
    for z in (-0.52, 0.2):
        b = FR(z, 0.045, 0.0)
        m.lathe(b, [(-0.02, 0.02), (0.02, 0.017), (0.026, 0.008)], 'nero', 'y', 10)
        m.tube([FR(z, 0.05, 0.02), FR(z + 0.18, 0.11, 0.022)], [0.008, 0.005], 'nero', 6)
        m.obox(FR(z + 0.22, 0.115, 0.01), (0.006, 0.006, 0.25), 'nero', rx=0.0)
    # antenna sul montante sinistro, storta
    m.tube([(1.38, 1.14, -0.85), (1.3, 1.5, -0.9), (1.15, 1.95, -0.97), (1.08, 2.2, -1.02)], [0.006, 0.0045, 0.0035, 0.0025], 'nero', 5)


MIRROR = (1.13, 1.42, 1.13)


def specchio(m, s):
    """specchio alto da furgone su due bracci; il vetro ce lo mette vehicles/car/looks.ts"""
    x, cy, cz = MIRROR
    rings = []
    for dx, k in ((0.002, 0.95), (0.004, 1.0), (0.03, 1.0), (0.05, 0.88), (0.06, 0.6)):
        rings.append([(x + dx, cy + v * k, s * cz + u * k) for u, v in rect(-0.078, 0.078, -0.12, 0.12, 0.02, 3)])
    m.loft(rings, 'plastica')
    m.prism(rect(s * cz - 0.068, s * cz + 0.068, cy - 0.108, cy + 0.108, 0.012, 3), lambda z, y: (x + 0.004, y, z), lambda z, y: (x + 0.0005, y, z), 'specchio')
    for dy, xb in ((0.075, 1.13), (-0.075, 1.2)):
        m.tube([(xb, cy + dy * 1.4 - 0.02, s * (wide(cy + dy) - 0.01)), (x + 0.045, cy + dy, s * (cz - 0.05))], 0.008, 'nero', 6)
        m.obox((xb, cy + dy * 1.4 - 0.02, s * wide(cy + dy)), (0.02, 0.018, 0.008), 'nero', q=0.004)


HEAD = (0.66, 0.735, 0.1)  # faro tondo: z, y, raggio


def muso(m):
    z0, y0, r = HEAD
    X = lambda h: NOSE + h
    # la mascherina nera da faro a faro e le lamelle
    m.frame(rect(-0.5, 0.5, 0.575, 0.875, 0.035, 3), lambda z, y, h: (X(h), y, z), 0.032, -0.02, 0.012, 'plastica')
    for i in range(5):
        y = 0.635 + i * 0.045
        m.hull([(X(h), y + d, z) for z in (-0.47, 0.47) for d, h in ((-0.008, -0.008), (0.008, -0.022), (0.011, -0.008))], 'plastica3')
    m.box(X(-0.02), X(-0.002), 0.6, 0.85, -0.012, 0.012, 'plastica3')
    m.lathe((X(-0.012), 0.725, 0), [(0, 0.05), (0.016, 0.05), (0.02, 0.043)], 'cromo', 'x', 6)  # uno stemma liscio, senza nome
    for s in (-1, 1):
        rr = lambda k: [(s * z0 + r * k * math.cos(TAU * i / 24), y0 + r * k * math.sin(TAU * i / 24)) for i in range(24)]
        m.prism(rect(*sorted((s * 0.525, s * 0.86)), 0.59, 0.875, 0.04, 3), lambda z, y: (X(-0.03), y, z), lambda z, y: (X(0.006), y, z), 'plastica')
        m.lathe((X(0), y0, s * z0), [(-0.02, r * 1.12), (0.018, r * 1.12), (0.022, r * 1.05), (0.014, r), (0.0, r)], 'cromo', 'x', 28)
        m.lathe((X(0), y0, s * z0), [(0.0, r * 0.99), (0.013, r * 0.97), (0.02, r * 0.7), (0.023, 0.0)], 'faro', 'x', 24)
        for i in range(-3, 4):
            w = math.sqrt(max(0, 0.85 - (i / 4.3) ** 2)) * r
            m.box(X(0.012), X(0.0245 - 0.0015 * abs(i)), y0 - w, y0 + w, s * z0 + i * 0.023 - 0.001, s * z0 + i * 0.023 + 0.001, 'specchio')
        # freccia sotto lo spigolo
        a, b = sorted((s * 0.79, s * 0.9))
        m.box(X(-0.02), X(0.016), 0.6, 0.86, a, b, 'arancio', 0.012)
    # sul faro sinistro, il nastro
    for a in (0.7, -0.35):
        m.obox((X(0.026), y0 + 0.01, -z0 + 0.01), (0.002, 0.012, r * 1.06), 'nastro', rx=a)


LAMP = (0.8, 0.905, 0.74, 1.14)


def coda(m):
    z0, z1, y0, y1 = LAMP
    for s in (-1, 1):
        a, b = sorted((s * z0, s * z1))
        m.box(TAIL - 0.014, TAIL + 0.01, y0 - 0.012, y1 + 0.012, a - 0.01, b + 0.01, 'plastica', 0.008)
        for u0, u1, mat in ((0.0, 0.42, 'rosso'), (0.44, 0.74, 'arancio'), (0.76, 1.0, 'bianco')):
            m.box(TAIL - 0.028, TAIL - 0.01, y0 + (y1 - y0) * u0, y0 + (y1 - y0) * u1, a, b, mat, 0.006)
    # il fanalino della targa e il gradino antiscivolo sopra il paraurti
    m.box(TAIL - 0.03, TAIL + 0.002, 0.395, 0.424, -0.7, 0.7, 'plastica2', 0.005)


def toppe(m):
    """aggiustato, non nuovo: lamiere rivettate, stucco lisciato e mai verniciato"""
    def toppa(x0, x1, y0, y1, s, mat, rivetti, rz=0.0):
        P = rect(x0, x1, y0, y1, 0.012, 2)
        cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
        q = lambda x, y: (cx + (x - cx) * math.cos(rz) - (y - cy) * math.sin(rz), cy + (x - cx) * math.sin(rz) + (y - cy) * math.cos(rz))
        f = lambda h: (lambda x, y: (*q(x, y), s * (wide(q(x, y)[1]) + h)))
        m.prism(P, f(-0.006), f(0.0045), mat)
        if rivetti:
            for u in (0.1, 0.5, 0.9):
                for v in (0.1, 0.9):
                    x, y = q(x0 + (x1 - x0) * u, y0 + (y1 - y0) * v)
                    m.lathe((x, y, s * (wide(y) + 0.003)), [(0, 0.008), (s * 0.004, 0.007), (s * 0.006, 0.003)], 'metallo', 'z', 8)
    toppa(-2.24, -1.9, 1.3, 1.6, -1, 'vernice2', True)
    toppa(-1.6, -1.22, 0.86, 0.94, -1, 'stucco', False, 0.03)
    toppa(-1.75, -1.2, 1.42, 1.7, 1, 'lamierino', True, 0.02)
    toppa(0.32, 0.62, 0.45, 0.6, 1, 'stucco', False, -0.05)
    toppa(-0.7, -0.45, 0.42, 0.58, -1, 'vernice2', True, 0.04)


def giro(xx, side_x, zz, r, n=6):
    return F.giro(xx, side_x, zz, r, n)


def paraurti(m, sgn):
    """una trave di lamiera grigia coi rostri di gomma"""
    xx, sx = NOSE + 0.02, (FA + ARX + 0.09 if sgn > 0 else 1.9)
    path = [(sgn * x, z, sgn * nx, nz) for x, z, nx, nz in giro(xx, sx, 0.94, 0.07)]
    m.sweep(path, [(-0.05, 0.345), (0.02, 0.345), (0.05, 0.365), (0.05, 0.4), (0.043, 0.425), (0.05, 0.45), (0.05, 0.49), (0.02, 0.51), (-0.05, 0.51)], 'metallo')
    X = lambda h: sgn * (xx + 0.05 + h)
    for z in (-0.52, 0.52):
        m.obox((X(0.005), 0.43, z), (0.022, 0.1, 0.03), 'gomma', q=0.012)
    if sgn > 0:
        K.targa(m, 1, X(0.002), 0.43)
        for s in (-1, 1):
            m.hull([(x, y, s * z) for x in (2.1, 2.3) for y in (0.4, 0.45) for z in (0.4, 0.46)], 'nero')
    else:
        # il lato destro ha preso una botta: un pezzo di tubo saldato sotto
        m.tube([(X(-0.01), 0.35, 0.3), (X(-0.005), 0.335, 0.6), (X(-0.03), 0.35, 0.85)], 0.014, 'ruggine', 8)


def vetri(m):
    m.frame(offset(PA, -0.016), FR, 0.034, -0.05, 0.006, 'gomma')
    F.lastra(m, PA, FR, 'vetro', w=0.8)
    for s in (-1, 1):
        f = side(s)
        for w in (WF, WR):
            m.frame(offset(w, -0.013), f, 0.024, -0.064, 0.005, 'gomma')
        m.prism([(1.03, 1.235), (1.05, 1.235), (1.05, 1.575), (1.03, 1.61)], lambda x, y: f(x, y, -0.05), lambda x, y: f(x, y, -0.004), 'gomma')
        m.prism(WQ, lambda x, y: f(x, y, -0.03), lambda x, y: f(x, y, -0.025), 'vetro')


# ---------------------------------------------------------------- dentro
def sedile(m, x, y, z):
    """seggiola di finta pelle su una cassa di lamiera; quella di chi guida ha il nastro sullo strappo"""
    s = 1 if z > 0 else -1
    m.box(x - 0.2, x + 0.19, FLOOR, y - 0.15, z - 0.2, z + 0.2, 'lamierino', 0.012)
    m.obox((x, y - 0.085, z), (0.255, 0.075, 0.245), 'pelle', q=0.04, rz=0.05)
    for i in range(5):
        m.obox((x - 0.17 + i * 0.085, y - 0.015 + (i - 2) * 0.004, z), (0.039, 0.016, 0.2), 'pelle2', q=0.013, rz=0.05)
    R = 0.17
    ux, uy = -math.sin(R), math.cos(R)
    P = lambda t, h: (x - 0.265 + ux * t + uy * h, y - 0.05 + uy * t - ux * h)
    m.obox((*P(0.33, 0), z), (0.05, 0.33, 0.235), 'pelle', q=0.04, rz=R)
    for i in range(6):
        m.obox((*P(0.1 + i * 0.092, 0.05), z), (0.014, 0.041, 0.185), 'pelle2', q=0.012, rz=R)
    for k in (-1, 1):
        a, b = P(0.64, 0), P(0.73, 0)
        m.tube([(*a, z + k * 0.06), (*b, z + k * 0.06)], 0.007, 'metallo', 6)
    m.obox((*P(0.76, 0.0), z), (0.035, 0.065, 0.12), 'pelle', q=0.025, rz=R)
    m.obox((*P(0.31, -0.051), z), (0.004, 0.28, 0.205), 'plastica', q=0.003, rz=R)
    m.lathe((x - 0.24, y - 0.06, z + s * 0.235), [(0, 0.03), (s * 0.022, 0.028), (s * 0.026, 0.018)], 'nero', 'z', 12)
    if s < 0:
        m.obox((x + 0.09, y + 0.006, z + 0.06), (0.09, 0.005, 0.022), 'nastro', q=0.002, ry=0.4)
        m.obox((*P(0.42, 0.066), z - 0.07), (0.004, 0.085, 0.022), 'nastro', q=0.002, rz=R, rx=0.3)


def panca(m):
    """tre posti: seduta unica su una cassa, spalliera in tre cuscini; dietro il tavolato che la divide dal carico"""
    x, y = SEATS[2][0], SEATS[2][1]
    m.box(x - 0.24, x + 0.17, FLOOR, y - 0.15, -0.76, 0.76, 'lamierino', 0.012)
    m.box(x + 0.168, x + 0.176, FLOOR + 0.03, y - 0.18, -0.7, 0.7, 'plastica2', 0.003)
    m.obox((x, y - 0.085, 0), (0.255, 0.075, 0.83), 'pelle', q=0.04, rz=0.05)
    R = 0.13
    ux, uy = -math.sin(R), math.cos(R)
    P = lambda t, h: (x - 0.27 + ux * t + uy * h, y - 0.05 + uy * t - ux * h)
    for z in (-0.55, 0.0, 0.55):
        for i in range(5):
            m.obox((x - 0.17 + i * 0.085, y - 0.015 + (i - 2) * 0.004, z), (0.039, 0.016, 0.235), 'pelle2', q=0.013, rz=0.05)
        m.obox((*P(0.31, 0), z), (0.05, 0.31, 0.268), 'pelle', q=0.035, rz=R)
        for i in range(5):
            m.obox((*P(0.11 + i * 0.098, 0.05), z), (0.013, 0.043, 0.2), 'pelle2', q=0.012, rz=R)
        # la fibbia della cintura
        m.obox((x - 0.17, y + 0.02, z + 0.25), (0.02, 0.035, 0.012), 'plastica', q=0.004, rz=0.4)
    m.box(BACK - 0.02, BACK, FLOOR, 1.42, -0.53, 0.53, 'legno', 0.003)
    m.box(BACK - 0.02, BACK, 0.855, 1.42, -0.86, 0.86, 'legno', 0.003)
    m.tube([(BACK - 0.01, 1.43, -0.87), (BACK - 0.01, 1.43, 0.87)], 0.017, 'metallo', 8)


def carico(m):
    """il vano vuoto: tavole sul fondo, i montanti della lamiera, compensato sulle fiancate, gli anelli per legare"""
    for i in range(8):
        z = -0.49 + i * 0.14
        m.box(-2.29, BACK - 0.022, FLOOR, FLOOR + 0.02, z - 0.067, z + 0.067, 'legno' if i % 3 else 'legno2', 0.004)
    for s in (-1, 1):
        # le strisce davanti e dietro la scatola della ruota
        for x0, x1 in ((-2.29, -1.815),):
            m.box(x0, x1, FLOOR, FLOOR + 0.018, s * 0.565, s * 0.88, 'legno2', 0.004)
        w = lambda y: wide(y) - 0.06
        for x in (-2.2, -1.62, -1.04):
            m.hull([(x + e, y, s * (w(y) + h)) for y in (0.85, 1.2) for e, h in ((-0.035, 0.004), (-0.025, -0.028), (0.025, -0.028), (0.035, 0.004))], 'vernice2')
            m.hull([(x + e, y, s * (w(y) + h)) for y in (1.2, 1.97) for e, h in ((-0.035, 0.004), (-0.025, -0.028), (0.025, -0.028), (0.035, 0.004))], 'vernice2')
        m.box(-2.17, -1.065, 0.86, 1.2, s * (w(1) - 0.012), s * (w(1) + 0.002), 'legno', 0.003)
        for x in (-2.05, -1.15):
            m.tube([(x + 0.03 * math.cos(TAU * i / 10), 0.62 + 0.03 * math.sin(TAU * i / 10), s * 0.553) for i in range(10)], 0.006, 'metallo', 5, closed=True)
    for x in (-2.2, -1.62, -1.04):  # le centine del tetto
        m.hull([(x + e, 2.052 - h, z) for z in (-0.72, 0.72) for e, h in ((-0.035, 0), (-0.025, 0.026), (0.025, 0.026), (0.035, 0))], 'vernice2')
    m.box(-1.75, -1.55, 2.012, 2.028, -0.05, 0.05, 'plastica2', 0.005)
    m.box(-1.735, -1.565, 2.006, 2.014, -0.036, 0.036, 'faro', 0.004)


QX, QY, QZ, GR = 1.14, 1.3, SEATS[0][2], 0.075
DX = 1.085  # la faccia della plancia


def strumenti(m):
    at = lambda v, mx: -2.36 + v / mx * 4.72
    P = lambda z, a, r, x: (x, QY + math.cos(a) * r, z + math.sin(a) * r)
    for z, mx, big, lab, red in ((QZ - 0.1, 7000, 1000, lambda v: str(v // 1000), 5800), (QZ + 0.1, 160, 20, lambda v: '' if v % 40 else str(v), None)):
        m.lathe((QX - 0.004, QY, z), [(0.004, GR + 0.006), (-0.001, GR + 0.006), (-0.002, GR)], 'cromo', 'x', 28)
        m.lathe((QX - 0.0075, QY, z), [(0.006, GR), (0, GR)], 'quadro', 'x', 28)
        k = 0
        while k <= mx:
            a, long = at(k, mx), k % big == 0
            r1, r0 = GR * 0.95, GR * (0.76 if long else 0.86)
            w = 0.0022 if long else 0.0012
            u = Vector((0, -math.sin(a), math.cos(a))) * w
            A, B_ = Vector(P(z, a, r0, QX - 0.008)), Vector(P(z, a, r1, QX - 0.008))
            m.hull([p + e for p in (A - u, A + u, B_ - u, B_ + u) for e in (Vector((0, 0, 0)), Vector((-0.001, 0, 0)))], 'ago' if red and k >= red else 'indicatore')
            if long and lab(k):
                q = P(z, a, GR * 0.57, 0)
                F.cifre(m, lab(k), QX - 0.008, q[1], q[2], 0.017 if k >= 100 else 0.02, 'indicatore', 0.001)
            k += big // 2


def plancia(m):
    # un mobile di lamiera dipinta con sopra l'imbottitura crepata
    m.prism([(1.4, 1.1), (1.15, 1.17), (1.08, 1.17), (1.06, 1.15), (1.062, 1.125), (1.09, 1.115), (1.4, 1.05)], lambda x, y: (x, y, -0.87), lambda x, y: (x, y, 0.87), 'plastica')
    m.prism([(1.4, 1.07), (1.15, 1.12), (DX, 1.12), (DX, 0.96), (1.13, 0.92), (1.4, 0.92)], lambda x, y: (x, y, -0.87), lambda x, y: (x, y, 0.87), 'vernice2')
    m.prism([(1.4, 0.95), (1.13, 0.93), (1.16, 0.9), (1.4, 0.86)], lambda x, y: (x, y, -0.45), lambda x, y: (x, y, 0.45), 'plastica')
    # il quadro sopra il volante
    hood = [(1.3, 1.13), (1.27, 1.36), (1.2, 1.395), (1.085, 1.402), (1.08, 1.392), (1.15, 1.385), (1.155, 1.16)]
    m.prism(hood, lambda x, y: (x, y, QZ - 0.215), lambda x, y: (x, y, QZ + 0.215), 'plastica')
    for s in (-1, 1):
        m.prism([(1.2, 1.15), (1.115, 1.16), (1.082, 1.395), (1.2, 1.395)], lambda x, y: (x, y, QZ + s * 0.2), lambda x, y: (x, y, QZ + s * 0.215), 'plastica')
    m.box(QX, QX + 0.016, 1.17, 1.387, QZ - 0.202, QZ + 0.202, 'quadro')
    strumenti(m)
    for i in range(3):
        m.box(QX - 0.0015, QX, 1.215 + i * 0.013, 1.224 + i * 0.013, QZ - 0.008, QZ + 0.008, 'spia')
    m.box(QX - 0.002, QX, 1.275, 1.33, QZ - 0.017, QZ + 0.017, 'fessura')
    # il piantone e la leva delle frecce (a sinistra) e dei fari
    m.tube([(1.3, 1.0, QZ), (1.03, 1.235, QZ), (0.985, 1.283, QZ)], [0.04, 0.04, 0.028], 'plastica', 12)
    m.tube([(1.02, 1.245, QZ - 0.03), (0.985, 1.28, QZ - 0.17)], 0.006, 'nero', 6)
    # radio, bocchette, cassetto, manopole
    X = DX
    m.box(X - 0.006, X + 0.02, 1.04, 1.105, -0.08, 0.12, 'nero', 0.004)
    m.box(X - 0.0075, X, 1.068, 1.098, -0.04, 0.08, 'quadro')
    for z in (-0.061, 0.101):
        m.lathe((X - 0.006, 1.083, z), [(0, 0.013), (-0.016, 0.012), (-0.018, 0.007)], 'argento', 'x', 12)
    for i in range(5):
        m.box(X - 0.012, X, 1.045, 1.059, -0.035 + i * 0.023, -0.018 + i * 0.023, 'plastica3', 0.003)
    for i in range(3):
        z = -0.05 + i * 0.07
        m.lathe((X - 0.001, 0.995, z), [(0, 0.024), (-0.012, 0.022), (-0.014, 0.018)], 'nero', 'x', 16)
        m.obox((X - 0.016, 0.995, z), (0.003, 0.016, 0.003), 'bianco', rx=(-0.7, 0.4, 0.9)[i])
    m.box(X - 0.008, X + 0.01, 0.975, 1.1, 0.24, 0.72, 'plastica2', 0.006)  # il cassetto, chiuso con lo spago
    m.box(X - 0.016, X - 0.006, 1.07, 1.084, 0.44, 0.52, 'metallo', 0.003)
    for z in (-0.78, 0.8):
        m.box(X - 0.006, X + 0.01, 1.03, 1.1, z - 0.06, z + 0.06, 'nero', 0.004)
        for i in range(4):
            m.obox((X - 0.007, 1.041 + i * 0.016, z), (0.006, 0.0018, 0.052), 'plastica3', rz=0.4)
    # sopra: un pacchetto dimenticato e la cartina
    m.obox((1.2, 1.172, 0.42), (0.07, 0.008, 0.12), 'bianco', q=0.002, ry=0.2, rz=-0.27)
    m.obox((1.19, 1.183, 0.12), (0.03, 0.011, 0.045), 'riga', q=0.003, ry=-0.4, rz=-0.27)


def porta(m, s):
    """i pannelli di dentro: masonite, bracciolo, maniglia"""
    W = HW - 0.06
    Z = lambda d: s * (W - d)
    for x0, x1, y0 in ((0.12, 1.14, 0.53), (-0.9, 0.05, 0.53)):
        if x0 < 0:
            m.box(x0, x1, 0.86, 1.19, Z(-0.004), Z(0.014), 'plastica3', 0.004)
            m.box(-0.87, x1, y0, 0.86, Z(-0.004), Z(0.014), 'plastica3', 0.004)
        else:
            m.box(x0, x1, 0.845, 1.19, Z(-0.004), Z(0.014), 'plastica3', 0.004)
            m.box(x0, 1.1, y0, 0.85, Z(-0.004), Z(0.014), 'plastica3', 0.004)
        m.box(x0, x1, 1.185, 1.225, Z(-0.03), Z(0.024), 'plastica', 0.008)
        c = (x0 + x1) / 2
        m.box(c - 0.24, c + 0.14, 1.03, 1.065, Z(0.0), Z(0.06), 'plastica', 0.012)
        m.box(c + 0.24, c + 0.34, 1.09, 1.13, Z(0.01), Z(0.022), 'nero', 0.004)
        m.box(c + 0.25, c + 0.325, 1.104, 1.118, Z(0.02), Z(0.036), 'cromo', 0.004)
    m.box(0.3, 1.0, 0.56, 0.68, Z(0.005), Z(0.06), 'plastica', 0.01)  # la tasca
    # maniglione sul montante e cintura
    m.tube([(0.1, 1.55, s * 0.835), (0.075, 1.53, s * 0.8), (0.075, 1.35, s * 0.82), (0.1, 1.33, s * 0.86)], 0.011, 'plastica', 6)
    for x, y in ((0.1, 1.86), (-0.97, 1.86)):
        m.box(x - 0.025, x + 0.02, y - 0.03, y + 0.03, s * (wide(y) - 0.085), s * (wide(y) - 0.055), 'plastica2', 0.005)
        m.prism([(0, 0), (0.045, 0), (0.045, 1), (0, 1)], lambda u, v: (x - 0.02 + u, y - (y - 0.9) * v, s * (wide(y) - 0.075 + 0.012 * v)), lambda u, v: (x - 0.02 + u, y - (y - 0.9) * v, s * (wide(y) - 0.079 + 0.012 * v)), 'nero')


def interni(root):
    m = M()
    # tappeto di gomma e il tunnel basso in mezzo
    m.box(BACK + 0.01, 1.378, FLOOR - 0.004, FLOOR + 0.012, -0.452, 0.452, 'gomma2')
    m.box(-0.88, 1.158, FLOOR - 0.004, FLOOR + 0.012, -0.885, 0.885, 'gomma2')
    for s in (-1, 1):
        for i in range(8):
            z = s * 0.47 - 0.17 + i * 0.048
            m.box(0.68, 1.08, FLOOR + 0.01, FLOOR + 0.018, z - 0.007, z + 0.007, 'nero')
    m.hull([(x, y, z) for x in (0.0, 1.36) for y, z in ((FLOOR, -0.17), (FLOOR, 0.17), (0.58, -0.13), (0.58, 0.13))], 'moquette')
    plancia(m)
    for p in SEATS[:2]:
        sedile(m, *p)
    panca(m)
    carico(m)
    for s in (-1, 1):
        porta(m, s)
        m.obox((0.8, 2.0, s * 0.42), (0.085, 0.009, 0.24), 'fodera', q=0.007, rz=-0.12)  # aletta
    # specchietto di dentro, plafoniera, un albero profumato
    m.obox((0.992, 1.92, 0), (0.011, 0.04, 0.11), 'plastica', q=0.006)
    m.tube([(0.995, 1.93, 0), (0.975, 1.99, 0)], 0.008, 'plastica', 6)
    m.box(0.05, 0.2, 2.03, 2.052, -0.06, 0.06, 'plastica2', 0.006)
    m.box(0.062, 0.188, 2.024, 2.032, -0.045, 0.045, 'faro', 0.004)
    m.tube([(0.998, 1.88, 0.03), (1.0, 1.82, 0.03)], 0.0015, 'nero', 4)
    m.hull([(1.0 + e, y, 0.03 + z) for e in (-0.002, 0.002) for y, z in ((1.82, 0), (1.75, -0.03), (1.75, 0.03))], 'sfera')
    fin(m.obj(), root)


def mossi(root):
    """i pezzi che muove vehicles/car/, coi nomi delle altre auto"""
    def tag(name, at, build, layer=None):
        piv = pivot('pezzo_' + name, root, at)
        m = M()
        build(m)
        fin(m.obj(), piv, 40, layer)
    LX = 0.8
    def leva(m):
        m.lathe((LX, 0.575, 0), [(0, 0.075), (0.03, 0.062), (0.05, 0.062), (0.075, 0.045), (0.09, 0.045), (0.12, 0.022), (0.15, 0.013)], 'nero', 'y', 12)
        m.tube([(LX, 0.66, 0), (LX + 0.01, 0.8, 0), (LX - 0.06, 0.98, 0)], 0.0085, 'argento', 8)
        m.lathe((LX - 0.063, 0.97, 0), [(0, 0.012), (0.01, 0.02), (0.035, 0.029), (0.055, 0.027), (0.068, 0.013)], 'nero', 'y', 12)
        m.lathe((LX - 0.063, 1.0365, 0), [(0, 0.014), (0.002, 0.013)], 'bianco', 'y', 10)
    tag('leva', (LX, 0.58, 0), leva)
    def mano(m):
        m.box(0.02, 0.12, 0.575, 0.64, -0.03, 0.03, 'plastica2', 0.006)
        m.tube([(0.06, 0.63, 0), (0.2, 0.665, 0), (0.34, 0.695, 0)], [0.013, 0.013, 0.012], 'metallo', 8)
        m.tube([(0.27, 0.68, 0), (0.41, 0.709, 0)], [0.018, 0.017], 'nero', 10)
        m.lathe((0.41, 0.709, 0), [(0, 0.008), (0.014, 0.007)], 'argento', 'x', 8)
    tag('freno-mano', (0.06, 0.62, 0), mano)
    def assetto(m):  # il furgone non ha l'assetto: è il riduttore, sta lì e basta
        m.tube([(0.62, 0.575, 0.08), (0.62, 0.68, 0.08)], 0.006, 'argento', 8)
        m.lathe((0.62, 0.675, 0.08), [(0, 0.007), (0.004, 0.014), (0.026, 0.015), (0.034, 0.008)], 'riga', 'y', 12)
    tag('leva-assetto', (0.62, 0.575, 0.08), assetto)
    for name, k in (('assetto-su', 1), ('assetto-giu', -1)):
        tag(name, (QX, 1.355, QZ), lambda m: m.hull([(x, 1.355 + y * k, QZ + z) for x in (QX - 0.003, QX) for y, z in ((0.009, 0), (-0.006, -0.011), (-0.006, 0.011))], 'ambra'))
    for name, z, w in (('pedale-frizione', QZ - 0.13, 0.036), ('pedale-freno', QZ, 0.04), ('pedale-gas', QZ + 0.13, 0.026)):
        def ped(m):
            m.tube([(1.2, 0.93, z), (1.17, 0.78, z), (1.115, 0.69, z)], 0.009, 'metallo', 6)
            m.obox((1.1, 0.675, z), (0.009, 0.045, w), 'gomma', q=0.004, rz=0.45)
            for i in range(4):
                m.obox((1.091 + (i - 1.5) * -0.0095, 0.679 + (i - 1.5) * 0.0195, z), (0.003, 0.003, w * 0.85), 'plastica3', rz=0.45)
        tag(name, (1.2, 0.93, z), ped)
    for name, z in (('ago-giri', QZ - 0.1), ('ago-vel', QZ + 0.1)):
        def ago(m):
            m.hull([(x, QY + dy, z + dz) for x in (QX - 0.013, QX - 0.011) for dy, dz in ((-0.016, -0.003), (-0.016, 0.003), (GR * 0.86, -0.001), (GR * 0.86, 0.001))], 'ago')
            m.lathe((QX - 0.0145, QY, z), [(0.006, 0.011), (0, 0.011), (-0.002, 0.007)], 'fessura', 'x', 12)
        tag(name, (QX - 0.01, QY, z), ago)
    tag('radio-luce', (DX, 1.083, 0.02), lambda m: F.cifre(m, '98 4', DX - 0.0085, 1.083, 0.03, 0.021, 'ambra', 0.001))
    for g in 'RN1234':
        tag('marcia-' + g, (QX, 1.302, QZ), lambda m: F.cifre(m, g, QX - 0.002, 1.302, QZ, 0.038, 'ambra', 0.001))
    # i vetri che scendono: il perno sulla cintura, sul piano del vetro
    for i in range(4):
        s = 1 if i % 2 else -1
        w = WD if i < 2 else offset(WR, -0.004)
        def vetro(m):
            m.prism(w, lambda x, y: (x, y, s * (wide(y) - 0.03)), lambda x, y: (x, y, s * (wide(y) - 0.035)), 'vetro')
        tag(f'vetro-{i}', (0, 1.225, s * (wide(1.225) - 0.0325)), vetro, {'vetro': f'vetro_v{i}'})
        x, y = (0.76, 0.93) if i < 2 else (-0.28, 0.93)
        def man(m):
            z = s * (HW - 0.074)
            m.lathe((x, y, z), [(0, 0.026), (-s * 0.012, 0.022), (-s * 0.018, 0.013)], 'plastica', 'z', 12)
            m.obox((x + 0.05, y, z - s * 0.02), (0.055, 0.009, 0.006), 'argento', q=0.003)
            m.lathe((x + 0.097, y, z - s * 0.022), [(0, 0.01), (-s * 0.03, 0.013), (-s * 0.034, 0.007)], 'nero', 'z', 10)
        tag(f'manovella-{i}', (x, y, s * (HW - 0.074)), man)


def luci(root):
    z0, y0, r = HEAD
    m = M()
    for s in (-1, 1):
        m.lathe((NOSE, y0, s * z0), [(0.005, r * 0.985), (0.0165, r * 0.97), (0.0238, r * 0.7), (0.027, 0.0)], 'acceso', 'x', 24)
    fin(m.obj(), pivot('pezzo_fari', root), 60, {'luce': 'luce_fari'})
    z0, z1, y0, y1 = LAMP
    m = M()
    for s in (-1, 1):
        m.box(TAIL - 0.0305, TAIL - 0.012, y0 + 0.005, y0 + (y1 - y0) * 0.41, *sorted((s * (z0 + 0.005), s * (z1 - 0.005))), 'stop', 0.005)
    fin(m.obj(), pivot('pezzo_stop', root), 60, {'luce': 'luce_stop'})


def punti(root):
    for name, p in {
        'motore': (1.86, 0.42, 0), 'scarico': (-2.4, 0.22, 0.5), 'specchio-s': (MIRROR[0], MIRROR[1], -MIRROR[2]), 'specchio-d': MIRROR, 'specchio-c': (0.98, 1.92, 0),
        'radio': (DX - 0.02, 1.083, 0.02), 'baule-dentro': (-1.62, FLOOR + 0.02, 0), 'scaffali': (-1.62, FLOOR + 0.02, 0), 'volante': STEER, 'tetto': (-0.6, 2.15, 0),
        **{f'posto-{i}': p for i, p in enumerate(SEATS)},
    }.items():
        pivot('punto_' + name, root, p)


def urti(root):
    for name, x0, x1, y0, y1, z in (('col_scocca', -2.35, 2.35, 0.3, 1.14, 0.93), ('col_serra', -2.35, 1.2, 1.14, 2.15, 0.86)):
        m = M()
        m.box(x0, x1, y0, y1, -z, z, 'nero')
        o = m.obj()
        n = bpy.data.objects.new(name, o.data)
        bpy.data.objects.remove(o)
        K.place(n, root)
        n.display_type = 'WIRE'


# ---------------------------------------------------------------- il kit
def kit_paraurti(m, sgn):
    """in tinta e più pieni; davanti il tubo di protezione e due fendinebbia, dietro il gradino e gli occhi di traino"""
    xx, sx = NOSE + 0.03, (FA + ARX + 0.07 if sgn > 0 else 1.88)
    path = [(sgn * x, z, sgn * nx, nz) for x, z, nx, nz in giro(xx, sx, 0.95, 0.08)]
    m.sweep(path, [(-0.08, 0.25), (0.01, 0.24), (0.04, 0.26), (0.05, 0.33), (0.075, 0.38), (0.08, 0.46), (0.07, 0.51), (0.045, 0.54), (-0.08, 0.545)], 'vernice')
    m.sweep(path, [(0.06, 0.425), (0.0845, 0.427), (0.0845, 0.452), (0.06, 0.455)], 'plastica')
    X = lambda h: sgn * (xx + h)
    if sgn > 0:
        K.targa(m, 1, X(0.086), 0.44)
        m.box(X(0.0), X(0.052), 0.27, 0.345, -0.32, 0.32, 'nero', 0.006)
        for i in range(3):
            m.box(X(0.05), X(0.056), 0.283 + i * 0.022, 0.29 + i * 0.022, -0.31, 0.31, 'plastica3')
        for s in (-1, 1):
            m.lathe((X(0.03), 0.315, s * 0.55), [(0, 0.055), (0.03, 0.055), (0.034, 0.047)], 'plastica', 'x', 18)
            m.lathe((X(0.05), 0.315, s * 0.55), [(0, 0.045), (0.014, 0.045), (0.019, 0.03), (0.02, 0)], 'faro', 'x', 16)
        # il tubo davanti alla calandra
        for y, w in ((0.9, 0.42), (0.7, 0.46)):
            m.tube([(X(0.03), y - 0.06, -w), (X(0.1), y, -w + 0.05), (X(0.1), y, w - 0.05), (X(0.03), y - 0.06, w)], 0.02, 'nero', 8)
        for s in (-1, 1):
            m.tube([(X(0.05), 0.5, s * 0.4), (X(0.1), 0.6, s * 0.4), (X(0.1), 0.9, s * 0.38)], 0.02, 'nero', 8)
    else:
        m.box(X(-0.05), X(0.1), 0.538, 0.556, -0.6, 0.6, 'lamierino', 0.005)
        for i in range(12):
            m.box(X(-0.03), X(0.09), 0.554, 0.56, -0.555 + i * 0.1 - 0.012, -0.555 + i * 0.1 + 0.012, 'metallo')
        for s in (-1, 1):
            m.box(X(0.06), X(0.083), 0.3, 0.35, *sorted((s * 0.62, s * 0.78)), 'rosso', 0.006)
            m.tube([(X(0.02), 0.27 + 0.035 * math.sin(TAU * i / 10), s * 0.4 + 0.035 * math.cos(TAU * i / 10)) for i in range(10)], 0.01, 'riga', 6, closed=True)


def kit_alettone(m):
    """l'ala in fondo al tetto, sopra i portelloni: sta sulla scocca, le ante si aprono sotto"""
    W, n = 0.8, 12
    prof = [(-2.02, 2.21), (-2.08, 2.235), (-2.25, 2.262), (-2.47, 2.285), (-2.495, 2.272), (-2.47, 2.255), (-2.25, 2.225), (-2.08, 2.2)]
    m.loft([[(x, y - 0.014 * (z / W) ** 2, z) for x, y in prof] for z in [-W + 2 * W * i / n for i in range(n + 1)]], 'vernice')
    for s in (-1, 1):
        m.loft([[(x, y, s * z) for x, y in ((-1.98, 2.1), (-2.05, 2.235), (-2.25, 2.275), (-2.49, 2.3), (-2.49, 2.24), (-2.32, 2.09))] for z in (0.785, 0.8, 0.815)], 'vernice')
    m.hull([(x, y, z) for z in (-0.02, 0.02) for x, y in ((-2.05, 2.13), (-2.1, 2.22), (-2.25, 2.24), (-2.2, 2.12))], 'nero')
    m.box(-2.497, -2.488, 2.264, 2.272, -0.6, 0.6, 'riga')


def kit_portapacchi(m):
    """due longheroni sui gocciolatoi, sei traverse, la scala legata e la gomma di scorta"""
    Y = 2.25
    for s in (-1, 1):
        m.tube([(0.5, Y + 0.09, s * 0.72), (0.42, Y, s * 0.76), (-1.9, Y, s * 0.76), (-1.98, Y + 0.09, s * 0.72)], 0.016, 'nero', 8)
        m.tube([(0.5, Y + 0.09, s * 0.72), (-1.98, Y + 0.09, s * 0.72)], 0.013, 'nero', 8)
        for x in (0.3, -0.75, -1.75):
            m.tube([(x, Y, s * 0.76), (x, 2.06, s * 0.88), (x, 2.0, s * (wide(2.0) + 0.022))], 0.013, 'metallo', 6)
            m.tube([(x, Y, s * 0.76), (x, Y + 0.09, s * 0.72)], 0.011, 'nero', 6)
    for i in range(7):
        x = 0.38 - i * 0.375
        m.tube([(x, Y, -0.76), (x, Y, 0.76)], 0.013, 'nero', 6)
    for z in (0.2, 0.56):
        m.box(-1.9, 0.4, Y + 0.015, Y + 0.06, z - 0.018, z + 0.018, 'legno', 0.005)
    for i in range(8):
        x = 0.25 - i * 0.29
        m.box(x - 0.016, x + 0.016, Y + 0.024, Y + 0.05, 0.2, 0.56, 'legno2', 0.004)
    m.lathe((-0.9, Y + 0.015, -0.3), [(0.0, 0.2), (0.0, 0.3), (0.03, 0.325), (0.13, 0.325), (0.16, 0.3), (0.16, 0.2)], 'gomma', 'y', 28)
    m.lathe((-0.9, Y + 0.05, -0.3), [(0, 0.205), (0.08, 0.205), (0.085, 0.19), (0.05, 0.15), (0.05, 0.06), (0.075, 0.04), (0.075, 0)], 'metallo', 'y', 24)
    for z in (-0.02, 0.02):
        m.tube([(-0.9 + z, Y, -0.66), (-0.9 + z, Y + 0.17, -0.58), (-0.9 + z, Y + 0.18, -0.02), (-0.9 + z, Y, 0.06)], 0.007, 'riga', 6)


def kit_minigonne(m):
    X = [-0.885, -0.83, 0.0, 0.6, 1.09, 1.15]
    for s in (-1, 1):
        rings = []
        for i, x in enumerate(X):
            k = 0.4 if i in (0, len(X) - 1) else 1
            rings.append([(x, y, s * (HW + h * k)) for y, h in ((0.24, -0.12), (0.225, 0.02), (0.245, 0.05), (0.34, 0.055), (0.42, 0.028), (0.45, 0.003), (0.45, -0.03))])
        m.loft(rings, 'vernice')
        m.loft([[(x, y, s * (HW + h)) for y, h in ((0.215, 0.0), (0.215, 0.05), (0.232, 0.053), (0.232, 0.0))] for x in X[1:-1]], 'plastica')
        for x in (-0.45, 0.6):  # le pedane
            m.box(x - 0.2, x + 0.2, 0.338, 0.35, s * (HW + 0.01), s * (HW + 0.05), 'lamierino', 0.004)
    archi(m, 0.024)


def kit_presa(m):
    rings = []
    for x, h, w in ((1.62, 0.002, 0.17), (1.68, 0.03, 0.19), (1.82, 0.062, 0.2), (2.0, 0.078, 0.205), (2.02, 0.075, 0.205)):
        rings.append([(x, ytop(x, z * w) + v, z * w) for z, v in ((-1.12, -0.014), (-1.0, h * 0.35), (-0.84, h * 0.95), (0, h), (0.84, h * 0.95), (1.0, h * 0.35), (1.12, -0.014))])
    m.loft(rings, 'vernice')
    m.hull([(x, ytop(x, 0) + v, z) for x, z, v in ((2.023, -0.175, 0.012), (2.023, 0.175, 0.012), (2.023, -0.168, 0.06), (2.023, 0.168, 0.06), (2.0, 0, 0.03))], 'nero')
    for i in range(3):
        m.box(2.02, 2.026, ytop(2.02, 0) + 0.02 + i * 0.013, ytop(2.02, 0) + 0.024 + i * 0.013, -0.165, 0.165, 'plastica3')


def kit_scaffali(m):
    """due scaffali di angolare e tavole contro le fiancate, col bordo che tiene la roba; in mezzo si passa"""
    for s in (-1, 1):
        z0, z1 = 0.5, 0.815
        for x in (-2.2, -1.62, -1.04):
            m.box(x - 0.018, x + 0.018, FLOOR + 0.02, 1.86, s * (z0 - 0.004), s * z0, 'metallo')
            m.box(x - 0.018, x - 0.014, FLOOR + 0.02, 1.86, s * z0, s * (z0 + 0.03), 'metallo')
            m.box(x - 0.018, x + 0.018, 0.86, 1.86, s * z1, s * (z1 + 0.004), 'metallo')
        for y in (0.875, 1.26, 1.62):
            m.box(-2.215, -1.025, y, y + 0.02, s * z0, s * z1, 'legno' if y > 1 else 'legno2', 0.003)
            m.box(-2.22, -1.02, y - 0.012, y + 0.055, s * (z0 - 0.008), s * (z0 - 0.003), 'lamierino')
            for x in (-2.2, -1.62, -1.04):
                m.lathe((x, y + 0.02, s * (z0 - 0.008)), [(0, 0.009), (-s * 0.006, 0.008), (-s * 0.007, 0.004)], 'argento', 'z', 6)
        m.tube([(-2.2, 0.9, s * (z1 + 0.006)), (-1.04, 1.8, s * (z1 + 0.006))], 0.006, 'metallo', 5)


KIT = (('paraurti', lambda m: kit_paraurti(m, 1), None), ('paraurti-dietro', lambda m: kit_paraurti(m, -1), None), ('spoiler', kit_alettone, None),
       ('minigonne', kit_minigonne, None), ('presa', kit_presa, 'cofano'), ('portapacchi', kit_portapacchi, None), ('scaffali', kit_scaffali, None))


def kit(base):
    for name, f, tag in KIT:
        r = F.radice(f'kit-{name}-radice')
        m = M()
        f(m)
        fin(m.obj(), pivot('pezzo_' + tag, r, CERNIERA) if tag else r)
        K.export(r.name, os.path.join(base, 'furgone', f'furgone-banda-kit-{name}.glb'))
        r.location = (0, 5, 0)


# ---------------------------------------------------------------- ruote e volante
def ruota_serie(root):
    """cerchio di lamiera color crema coi fori e la borchia, gomma alta; il lato +z è quello fuori"""
    m = M()
    R, H = 0.33, 0.098
    # la gomma è un anello vero: un solido pieno coprirebbe il cerchio incassato
    prof = [(-H + 0.01, 0.2), (-H, 0.215), (-H - 0.003, 0.26), (-H + 0.008, 0.302), (-H + 0.024, R), (H - 0.024, R), (H - 0.008, 0.302), (H + 0.003, 0.26), (H, 0.215), (H - 0.01, 0.2)]
    m.loft([[(math.cos(TAU * i / 36) * r, math.sin(TAU * i / 36) * r, z) for z, r in prof] for i in range(36)], 'gomma', closed=True)
    for i in range(30):
        a = TAU * i / 30
        for k in (-1, 1):
            b = a + k * 0.045
            m.obox((math.cos(b) * R, math.sin(b) * R, k * 0.04), (0.005, 0.024, 0.032), 'gomma2', rz=b)
    m.lathe((0, 0, 0), [(H - 0.06, 0.206), (H - 0.004, 0.206), (H + 0.003, 0.2), (H - 0.002, 0.187), (H - 0.035, 0.18), (H - 0.04, 0.16), (H - 0.012, 0.11), (H - 0.012, 0.0)], 'fodera', 'z', 32)
    m.lathe((0, 0, 0), [(-H + 0.02, 0.204), (H - 0.055, 0.204)], 'fessura', 'z', 20)
    for i in range(8):
        a = TAU * i / 8
        m.lathe((math.cos(a) * 0.143, math.sin(a) * 0.143, 0), [(H - 0.045, 0.02), (H - 0.0265, 0.02)], 'fessura', 'z', 12)
    for i in range(5):
        a = TAU * i / 5 + 0.3
        m.lathe((math.cos(a) * 0.082, math.sin(a) * 0.082, 0), [(H - 0.014, 0.011), (H + 0.001, 0.011), (H + 0.003, 0.007)], 'metallo', 'z', 6)
    m.lathe((0, 0, 0), [(H - 0.014, 0.055), (H + 0.008, 0.052), (H + 0.016, 0.04), (H + 0.017, 0.0)], 'cromo', 'z', 18)
    m.tube([(0.188, 0, H - 0.015), (0.198, 0, H + 0.01)], 0.004, 'nero', 5)
    K.finish(m.obj(), root)


def ruote(base):
    r = F.radice('furgone-banda-ruota-radice')
    ruota_serie(r)
    K.export(r.name, os.path.join(base, 'furgone', 'furgone-banda-ruota.glb'))
    r.location = (3.2, 0, HUB)
    for i, tipo in enumerate(('sportive', 'lega', 'corsa')):  # le altre sono quelle dell'auto della fuga, portate a 66 cm
        w = F.radice(f'furgone-banda-ruota-{tipo}-radice')
        F.ruota(w, tipo)
        for o in w.children_recursive:
            for v in o.data.vertices:
                v.co *= 0.33 / 0.3
        K.export(w.name, os.path.join(base, 'furgone', f'furgone-banda-ruota-{tipo}.glb'))
        w.location = (3.2 + (i + 1) * 0.8, 0, HUB)


def volante(base):
    """grande e sottile, due razze larghe e il tasto tondo; nel piano YZ, chi guida sta verso -x"""
    root = F.radice('furgone-banda-volante-radice')
    m = M()
    R, n = 0.205, 40
    m.tube([(0, math.cos(TAU * i / n) * R, math.sin(TAU * i / n) * R) for i in range(n)], 0.0125, 'nero', 10, closed=True)
    for s in (-1, 1):
        a = s * 1.75
        rings = []
        for r, w, x in ((0.03, 0.03, 0.012), (0.1, 0.022, 0.012), (0.17, 0.019, 0.004), (0.204, 0.024, 0.0)):
            c, k = math.cos(a), math.sin(a)
            rings.append([(x + h, c * r - k * v * w, k * r + c * v * w) for h, v in ((-0.006, -0.8), (-0.006, 0.8), (0, 1), (0.006, 0.8), (0.006, -0.8), (0, -1))])
        m.loft(rings, 'plastica')
    m.lathe((0.02, 0, 0), [(0, 0.058), (-0.024, 0.058), (-0.034, 0.046), (-0.038, 0.0)], 'plastica', 'x', 24)
    m.lathe((-0.016, 0, 0), [(0, 0.032), (-0.006, 0.031), (-0.009, 0.0)], 'plastica3', 'x', 18)
    m.tube([(0.015, 0, 0), (0.07, 0, 0)], 0.027, 'plastica', 12)
    for a in (0.75, 0.87, 0.99):  # il nastro attorno alla corona
        m.obox((0, math.cos(a) * R, math.sin(a) * R), (0.0138, 0.0138, 0.011), 'nastro', q=0.005, rx=a)
    K.finish(m.obj(), root)
    K.export(root.name, os.path.join(base, 'furgone', 'furgone-banda-volante.glb'))
    root.location = (3.2, 1, 1.3)


def run(base):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    r = F.radice('furgone-banda-radice')
    for f in (corpo, interni, mossi, luci, punti, urti):
        f(r)
    K.export(r.name, os.path.join(base, 'furgone', 'furgone-banda.glb'))
    kit(base)
    ruote(base)
    volante(base)
    bpy.ops.outliner.orphans_purge(do_recursive=True)
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(HERE, 'furgone.blend'))


if '--' in sys.argv:
    run(os.path.abspath(sys.argv[sys.argv.index('--') + 1]))
