# L'auto della fuga del colpo in banca (docs/colpo-banca.md), rifatta il 23 dicembre: due volumi degli anni 80 tutta
# spigoli, lamiera continua con le giunture scavate, abitacolo completo, e i suoi cerchi e il suo volante a una razza.
# Fuori: misure e foto di profilo di una due volumi francese vera (Phil, 24 dicembre): lunga 4,24, larga 1,68, alta 1,36,
# passo 2,65, ruote da 60 cm; lunotto quasi coricato, ruota dietro mezza coperta, fascia nera fra i fanali. Il cofano si
# apre sul vano motore. Il kit (kit()) e i cerchi in lega sono quelli della versione sportiva. Niente marchi.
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
M, rpoly, rect, offset, boolean, smooth, join, TAU = K.M, K.rpoly, K.rect, K.offset, K.boolean, K.smooth, K.join, K.TAU

for n, layer, c in (
    ('plastica', 'clay', (0.115, 0.12, 0.128)), ('plastica2', 'clay', (0.18, 0.185, 0.195)), ('plastica3', 'clay', (0.27, 0.275, 0.285)),
    ('stoffa', 'clay', (0.19, 0.2, 0.245)), ('stoffa2', 'clay', (0.4, 0.4, 0.42)), ('riga', 'clay', (0.62, 0.12, 0.09)),
    ('pannello', 'clay', (0.24, 0.23, 0.225)), ('cielo', 'clay', (0.7, 0.68, 0.62)), ('moquette', 'clay', (0.17, 0.155, 0.145)),
    ('quadro', 'luce', (0.035, 0.05, 0.045)), ('verde', 'luce', (0.45, 0.95, 0.6)), ('ambra', 'luce', (1.0, 0.62, 0.15)),
    ('ago', 'luce', (1.0, 0.3, 0.08)), ('spia', 'luce', (0.5, 0.1, 0.06)), ('argento', 'clay', (0.6, 0.61, 0.62)),
    ('gomma2', 'clay', (0.11, 0.11, 0.112)), ('scuro', 'vetro', (0.3, 0.36, 0.38)), ('oro', 'clay', (0.72, 0.55, 0.22)), ('antracite', 'clay', (0.2, 0.205, 0.215)), ('sfera', 'clay', (0.2, 0.5, 0.24)), ('indicatore', 'clay', (0.82, 0.8, 0.74)),
):
    K.PAL[n] = (layer, c)
    K.NAMES.append(n)

FA, RA, HUB = 1.385, -1.27, 0.30
NOSE, TAIL = 2.05, -2.0
BELT = 0.885
SEAT_Z = 0.37
WIDE = 0.036  # quanto è più largo ogni fianco rispetto alle misure scritte qui sotto (vedi largo)


def largo(z):
    """larga 1,68 come quella vera: i fianchi e quello che ci sta attaccato vanno in fuori, il mezzo (posti, plancia) no"""
    return z + math.copysign(WIDE * smooth(0.42, 0.74, abs(z)), z)


def finish(o, *a, **k):
    for v in o.data.vertices:
        v.co.y = -largo(-v.co.y)
    return K.finish(o, *a, **k)


def pivot(name, root, at=(0, 0, 0)):
    return K.pivot(name, root, (at[0], at[1], largo(at[2])))



# ---------------------------------------------------------------- la forma
def top(x):
    """altezza della spalla: dritta sotto i vetri, poi il cofano che scende sempre di più verso il muso"""
    if x < 0.98:
        return BELT + 0.016 * min(1, max(0, (-0.4 - x) / 1.5))
    t = (x - 0.98) / (NOSE - 0.98)
    return BELT - 0.105 * t - 0.085 * t ** 2.6


def half(x):
    T = top(x)
    r = 1 - smooth(-0.004, 0.04, min(NOSE - x, x - TAIL))
    d = 0.022 * r
    yc = 0.505  # la fascia nera sta sulla piega, alla stessa altezza dei paraurti
    P = [(0.222, 0.0), (0.222, 0.62), (0.228, 0.745), (0.25, 0.772), (0.3, 0.782), (0.38, 0.792), (0.46, 0.8), (yc - 0.012, 0.8045), (yc, 0.8065), (yc + 0.012, 0.8055),
         (T - 0.06, 0.788), (T - 0.022, 0.782), (T - 0.007, 0.774), (T, 0.762), (T + 0.004, 0.72), (T + 0.007, 0.66), (T + 0.012, 0.5), (T + 0.019, 0.25), (T + 0.021, 0.0)]
    t = 0.014 * r
    return [(y - t * smooth(T - 0.1, T, y), z - d * min(1, z / 0.5)) for y, z in P]


def piega(x, y, z):
    """dal muso e dalla coda dritti a quelli veri: bombati in pianta, più stretti, la fronte dei fari inclinata indietro"""
    k = smooth(1.35, 1.95, x)
    q = (abs(z) / 0.8) ** 2.3
    dx = -0.085 * k * q - 0.07 * smooth(1.925, 2.035, x) * max(0, min(1.15, (y - 0.515) / 0.18))
    w = 1 - 0.055 * smooth(1.35, NOSE, x) - 0.035 * smooth(-1.3, TAIL, x) if x > 0 else 1 - 0.035 * min(1, max(0, (-1.3 - x) / 0.7)) ** 1.5
    if x < 0:
        dx = 0.045 * min(1, max(0, (-1.6 - x) / 0.35)) * q
    # il tetto è appena arcuato: più alto a metà, scende davanti e soprattutto dietro
    y -= 0.03 * max(0, min(1, (y - 0.93) / 0.39)) * min(1.6, ((x + 0.15) / 0.85) ** 2) * (1 if -1.95 < x < 1 else 0)
    return x + dx, y, z * w


def pronto(o, *a, **k):
    """la piega, sulla mesh finita: prima si affettano le facce larghe, se no resterebbero piatte"""
    bm = K.bmesh.new()
    bm.from_mesh(o.data)
    for i in range(-7, 8):
        for near in (1.9, -1.9):
            g = [f for f in bm.faces if (max(v.co.x for v in f.verts) * near > 1.9 * 1.9 * 0.98 if near > 0 else min(v.co.x for v in f.verts) < -1.8)]
            geo = list({e for f in g for e in f.edges}) + list({v for f in g for v in f.verts}) + g
            K.bmesh.ops.bisect_plane(bm, geom=geo, plane_co=(0, i * 0.1 + 0.013, 0), plane_no=(0, 1, 0), dist=1e-5)
    for v in bm.verts:
        x, y, z = piega(v.co.x, v.co.z, -v.co.y)
        v.co = K.B((x, y, z))
    bm.to_mesh(o.data)
    bm.free()
    finish(o, *a, **k)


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


xa = lambda y: 0.995 - (y - 0.885) * 1.5  # parabrezza
xc = lambda y: -1.975 + (y - 0.93) * 2.33  # portellone: quasi coricato
TILT = 0.25
wz = lambda y: 0.742 - (y - 0.885) * TILT  # il fianco della serra stringe verso il tetto
ROOF0 = 1.318
WF = rpoly([(0.86, 0.912), (0.292, 1.285), (-0.222, 1.285), (-0.165, 0.912)], [0.015, 0.03, 0.02, 0.015], 4)
WR = rpoly([(-0.24, 0.912), (-0.297, 1.285), (-0.76, 1.285), (-1.2, 0.985), (-1.2, 0.912)], [0.015, 0.02, 0.03, 0.025, 0.015], 4)
BAR = (-0.88, -0.862)  # il montantino fra il vetro che scende e il triangolo fisso
WD = [(-0.24, 0.912), (-0.297, 1.285), (-0.76, 1.285), (-0.866, 1.2127), (-0.866, 0.912)]
WQ = [(-0.876, 0.912), (-0.876, 1.2059), (-1.2, 0.985), (-1.2, 0.912)]
STATIONS = sorted({TAIL + e for e in (0.0, 0.004, 0.012, 0.025, 0.045, 0.07, 0.14, 0.3, 0.6, 0.9)} | {-0.4, 0.0, 0.4, 0.7, 0.9, 0.98, 1.05, 1.15, 1.25, 1.35, 1.45, 1.55, 1.65, 1.74, 1.82, 1.88} | {NOSE - e for e in (0.14, 0.09, 0.055, 0.03, 0.014, 0.004, 0.0)})


def slant(f, y0, y1, sgn):
    """piano di un vetro inclinato: (z, quota lungo il vetro, in fuori) -> spazio"""
    a, b = Vector((f(y0), y0, 0)), Vector((f(y1), y1, 0))
    u = (b - a).normalized()
    n = Vector((u.y, -u.x, 0)) * sgn
    return (lambda z, t, h: tuple(a + u * t + n * h + Vector((0, 0, z)))), (b - a).length


FR, LA = slant(xa, 0.885, ROOF0, 1)
RE, LC = slant(xc, 0.93, ROOF0, -1)
PA = rpoly([(-0.672, 0.045), (0.672, 0.045), (0.572, LA - 0.026), (-0.572, LA - 0.026)], 0.035, 4)
PC = rpoly([(-0.655, 0.05), (0.655, 0.05), (0.553, LC - 0.045), (-0.553, LC - 0.045)], 0.03, 4)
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


ARCH_F = rpoly([(FA + 0.385, 0.1), (FA + 0.385, 0.34), (FA + 0.235, 0.66), (FA - 0.235, 0.66), (FA - 0.4, 0.34), (FA - 0.4, 0.1)], [0.001, 0.2, 0.11, 0.11, 0.2, 0.001], 6)[5:-5]
ARCH_R = rpoly([(RA + 0.4, 0.1), (RA + 0.36, 0.26), (RA + 0.21, 0.435), (RA - 0.385, 0.435), (RA - 0.385, 0.1)], [0.001, 0.1, 0.09, 0.003, 0.001], 6)[5:-5]


FARO = lambda s: [(s * z, y) for z, y in rpoly([(0.355, 0.522), (0.655, 0.522), (0.655, 0.674), (0.385, 0.674)], [0.012, 0.01, 0.01, 0.016], 3)][::s]


# ---------------------------------------------------------------- il portellone
#   lunotto e pannello di coda si alzano insieme (vehicles/car.ts, lidAngle); il ripiano con le casse sale con loro
CARDINE = (-1.085, 1.305, 0)
_porton = {}


def portellone(root):
    if not _porton:
        _porton['baule'] = pivot('pezzo_baule', root, CARDINE)
    return _porton['baule']


def taglio(quale, g=0.0):
    """il volume del portellone nella lamiera o nella serra; g: di quanto è più largo (la fessura)"""
    c = M()
    if quale == 'corpo':
        a, b, y0, y1 = 0.488 + g, 0.742 + g, 0.521 - g, 0.762 - g
        c.prism([(-a, y0), (a, y0), (a, y1), (b, y1), (b, 1.0), (-b, 1.0), (-b, y1), (-a, y1)], lambda z, y: (-1.885 + g, y, z), lambda z, y: (-2.3, y, z), 'plastica')
    else:
        w = lambda y: wz(y) - 0.047 + g
        c.loft([[(xc(max(y, 0.93)) + 0.09 + g, y, -w(y)), (xc(max(y, 0.93)) + 0.09 + g, y, w(y)), (-2.4, y, w(y)), (-2.4, y, -w(y))] for y in (0.8, 0.93, 1.304 + g)], 'plastica')
    return c.obj()


def separa(o, quale, m, root):
    """toglie il portellone da o e lo mette sul suo perno, insieme alle finiture m"""
    p = o.copy()
    p.data = o.data.copy()
    o.users_collection[0].objects.link(p)
    boolean(p, taglio(quale), 'INTERSECT')
    boolean(o, taglio(quale, 0.0035))
    join(p, m.obj())
    pronto(p, portellone(root))


def corpo(root):
    m = M()
    m.loft([ring(x) for x in STATIONS], 'vernice')
    o = m.obj()
    # l'abitacolo col baule, meno le scatole delle ruote dietro
    c = M()
    c.box(-1.93, 0.82, 0.27, 0.84, -0.735, 0.735, 'moquette')
    cab = c.obj()
    c = M()
    for s in (-1, 1):
        c.box(RA - 0.45, RA + 0.45, 0.2, 0.755, s * 0.47, s * 0.8, 'moquette')
    boolean(cab, c.obj())
    boolean(o, cab)
    c = M()
    c.prism(rpoly([(-1.9, -0.67), (0.94, -0.67), (0.94, 0.67), (-1.9, 0.67)], 0.04, 3), lambda x, z: (x, 0.83, z), lambda x, z: (x, 1.0, z), 'pannello')
    boolean(o, c.obj())
    # vani delle ruote: davanti l'arco aperto, dietro la lamiera scende a coprire mezza ruota
    c = M()
    for s in (-1, 1):
        c.prism(ARCH_F, lambda x, y: (x, y, s * 0.37), lambda x, y: (x, y, s * 0.95), 'dentro')
        c.prism(ARCH_R, lambda x, y: (x, y, s * 0.6), lambda x, y: (x, y, s * 0.95), 'dentro')
    boolean(o, c.obj())
    c = M()
    for s in (-1, 1):
        for ax, z0, h in ((RA, 0.5, 0.4), (FA, 0.37, 0.43)):  # sopra la gomma c'è il posto per la sospensione
            well = [(ax + 0.4, 0.23), (ax + 0.4, HUB)] + [(ax + 0.4 * math.cos(math.pi * i / 16), HUB + h * math.sin(math.pi * i / 16)) for i in range(1, 16)] + [(ax - 0.4, HUB), (ax - 0.4, 0.23)]
            c.prism(well, lambda x, y: (x, y, s * z0), lambda x, y: (x, y, s * 0.775), 'dentro')
    boolean(o, c.obj())
    # incassi: la fessura nera fra i fari (niente griglia), i fari, la targa dietro
    c = M()
    c.box(NOSE - 0.035, 2.2, 0.505, 0.556, -0.35, 0.35, 'nero')
    for s in (-1, 1):
        c.prism(FARO(s), lambda z, y: (NOSE - 0.024, y, z), lambda z, y: (2.2, y, z), 'nero')
    c.prism(rect(-0.484, 0.484, 0.535, 0.742, 0.008, 3), lambda z, y: (TAIL + 0.01, y, z), lambda z, y: (TAIL - 0.1, y, z), 'plastica')
    boolean(o, c.obj())
    # le giunture: portiere, portellone, cofano, sportellino
    c = M()
    for s in (-1, 1):
        groove(c, [(0.945, 0.27), (0.945, 0.87)], s)
        groove(c, [(-0.135, 0.27), (-0.2, 0.87)], s)
        groove(c, [(-0.8, 0.27), (0.945, 0.27)], s)
        groove(c, [(-0.8, 0.27), (-1.2, 0.535), (-1.225, 0.6), (-1.225, 0.87)], s)
        for x in (0.945, -0.2, -1.225):
            c.box(x - 0.0035, x + 0.0035, 0.84, 0.93, s * 0.735, s * 0.8, 'fessura')
        groove(c, [(-1.13, 0.488), (-1.66, 0.488)], s)  # il pannello sopra la ruota si smonta
        groove_top(c, [(x, s * 0.735) for x in (1.0, 1.15, 1.3, 1.45, 1.6, 1.75, 1.88, 1.96, 2.03)])
        groove(c, [(-1.93, 0.52), (-1.93, 0.88)], s)
    c.prism(rect(-0.76, 0.76, 0.518, 0.524), lambda z, y: (TAIL + 0.012, y, z), lambda z, y: (TAIL - 0.1, y, z), 'fessura')
    fuel = rect(-1.76, -1.61, 0.63, 0.775, 0.014, 3)
    inn = offset(fuel, 0.005)
    c.loft([[(*fuel[i], 0.775), (*fuel[i], 0.9), (*inn[i], 0.9), (*inn[i], 0.775)] for i in range(len(fuel))], 'fessura', closed=True)
    boolean(o, c.obj())
    vano(o, root)
    q = M()
    coda_mobile(q)
    separa(o, 'corpo', q, root)

    m = M()
    archi(m)
    fianchi(m)
    muso(m)
    coda(m)
    sotto(m)
    o2 = m.obj()
    join(o, o2)
    pronto(o, root)
    # i paraurti a parte: quelli del kit prendono il loro posto; e il tubo di serie, che sparisce sotto le altre marmitte
    for sgn, name in ((1, 'davanti'), (-1, 'dietro')):
        m = M()
        paraurti(m, sgn)
        pronto(m.obj(), pivot('pezzo_paraurti-' + name, root))
    m = M()
    scarico(m)
    finish(m.obj(), pivot('pezzo_scarico-serie', root))
    e = pivot('punto_scarico', root, (-2.09, 0.2, 0.46))
    e = pivot('punto_motore', root, (1.36, 0.245, 0))


COFANO = (1.075, 1.972, 0.715)  # da dove a dove, e mezza larghezza
CERNIERA = (1.08, 0.875, 0)


def vano(o, root):
    """il cofano si stacca dalla lamiera e sotto si scava il vano motore"""
    def vol(g):
        c = M()
        x0, x1, w = COFANO[0] - g, COFANO[1] + g, COFANO[2] + g
        X = [x0] + [1.2 + i * 0.1 for i in range(8)] + [x1]
        c.loft([[(x, ytop(x, 0.0) - 0.042, -w), (x, 1.1, -w), (x, 1.1, w), (x, ytop(x, 0.0) - 0.042, w)] for x in X], 'dentro')
        return c.obj()
    p = o.copy()
    p.data = o.data.copy()
    o.users_collection[0].objects.link(p)
    boolean(p, vol(0), 'INTERSECT')
    boolean(o, vol(0.0035))
    c = M()
    c.box(1.03, 1.95, 0.235, 1.0, -0.355, 0.355, 'dentro')
    boolean(o, c.obj())
    m = M()
    for z in (-0.45, 0.0, 0.45):  # i rinforzi sotto il cofano
        m.hull([(x, ytop(x, 0) - d, z + e) for x in (1.15, 1.6) for d in (0.04, 0.056) for e in (-0.03, 0.03)], 'dentro')
    for z in (-0.3, 0.3):
        m.obox((1.12, ytop(1.12, z) + 0.004, z), (0.014, 0.006, 0.011), 'nero', q=0.003, rz=-0.1)
    join(p, m.obj())
    pronto(p, pivot('pezzo_cofano', root, CERNIERA), 32, {'clay': 'cofano'})
    # nel vano, attorno al motore: radiatore, batteria, serbatoio e le sfere verdi dell'impianto idraulico
    m = M()
    m.box(1.86, 1.93, 0.3, 0.68, -0.3, 0.3, 'nero', 0.01)
    for i in range(12):
        m.box(1.855, 1.861, 0.32 + i * 0.029, 0.332 + i * 0.029, -0.27, 0.27, 'metallo')
    m.box(1.66, 1.82, 0.3, 0.5, 0.14, 0.33, 'plastica2', 0.01)
    for z in (0.18, 0.29):
        m.lathe((1.74, 0.5, z), [(0, 0.012), (0.014, 0.012)], 'metallo', 'y', 8)
    m.box(1.7, 1.82, 0.3, 0.52, -0.33, -0.2, 'indicatore', 0.02)
    m.lathe((1.76, 0.52, -0.265), [(0, 0.025), (0.02, 0.025), (0.022, 0.02)], 'sfera', 'y', 12)
    for x, z in ((1.07, -0.28), (1.07, 0.28), (1.67, -0.1)):
        m.lathe((x, 0.36, z), [(0.055 * math.sin(a), 0.055 * math.cos(a)) for a in (-1.5, -1.0, -0.5, 0, 0.5, 1.0, 1.5)], 'sfera', 'y', 14)
        m.lathe((x, 0.41, z), [(0, 0.018), (0.12, 0.018)], 'metallo', 'y', 8)
    m.tube([(1.07, 0.52, -0.28), (1.06, 0.56, 0), (1.07, 0.52, 0.28)], 0.008, 'metallo', 6)
    m.tube([(1.67, 0.52, -0.1), (1.72, 0.56, -0.2), (1.76, 0.5, -0.265)], 0.008, 'nero', 6)
    finish(m.obj(), root)


def archi(m, out=0.0):
    """il labbro degli archi: una fascia larga e piatta che sporge (out: di quanto in più, i codolini del kit)"""
    for s in (-1, 1):
        for poly, w in ((ARCH_F, 0.05), (ARCH_R, 0.036)):
            p = [q for q in poly if q[1] > 0.235]
            p = [(p[0][0], 0.236)] + p + ([(p[-1][0], 0.236)] if poly is ARCH_F else [])
            rings = []
            for i, (x, y) in enumerate(p):
                a, b = Vector(p[max(0, i - 1)]), Vector(p[min(len(p) - 1, i + 1)])
                d = (b - a).normalized()
                n = Vector((d.y, -d.x)) if poly is ARCH_F or i < len(p) - 1 else Vector((0, 1))
                prof = [(-0.004, -0.03), (-0.004, 0.012 + out), (0.004, 0.017 + out), (w - 0.012 + out * 0.6, 0.012 + out * 0.7), (w + out, 0.0), (w + out, -0.012)]
                rings.append([(x + n.x * k, y + n.y * k, s * (zside(min(NOSE, x + n.x * max(k, 0)), max(0.24, y + n.y * max(k, 0))) + h)) for k, h in prof])
            m.loft(rings, 'vernice')


def fianchi(m):
    for s in (-1, 1):
        # zoccolo nero sottile
        m.loft([[(x, y, s * (zside(x, max(y, 0.24)) + h)) for y, h in ((0.2, -0.05), (0.205, -0.004), (0.235, 0.004), (0.252, 0.002), (0.252, -0.012))] for x in (-0.86, -0.3, 0.3, 0.94)], 'plastica')
        # la fascia nera sottile, dal paraurti davanti a quello dietro, interrotta dall'arco
        for x0, x1 in ((-1.665, 0.985),):
            X = [x0, -1.23, -1.22, -0.8, -0.28, -0.27, 0.3, 0.94, 0.95, x1]
            m.loft([[(x, y, s * (zside(x, 0.505) + q)) for y, q in ((0.482, -0.008), (0.483, 0.006), (0.488, 0.0105), (0.5, 0.0105), (0.505, 0.006), (0.506, -0.008))] for x in X], 'plastica')
        # maniglie: rettangolo nero sopra una conca
        for x in (0.0, -1.04):
            z, y = zside(x, 0.745), 0.745
            m.prism(rect(x - 0.075, x + 0.075, y - 0.045, y + 0.02, 0.006, 3), lambda u, v: (u, v, s * (z - 0.006)), lambda u, v: (u, v, s * (z + 0.002)), 'vernice2')
            m.prism(rect(x - 0.066, x + 0.066, y - 0.038, y - 0.008, 0.01, 3), lambda u, v: (u, v, s * z), lambda u, v: (u, v, s * (z + 0.0032)), 'gomma')
            m.box(x - 0.078, x + 0.078, y - 0.01, y + 0.026, s * z, s * (z + 0.017), 'plastica', 0.005)
        m.lathe((-0.06, 0.655, s * zside(-0.06, 0.655)), [(0, 0.012), (s * 0.004, 0.012), (s * 0.005, 0.008)], 'metallo', 'z', 10)
        # freccia quadrata sul parafango, serratura del tappo
        z = zside(1.03, 0.66)
        m.box(1.005, 1.06, 0.635, 0.685, s * (z - 0.004), s * (z + 0.009), 'arancio', 0.006)
        m.lathe((-1.685, 0.7, s * zside(-1.685, 0.7)), [(0, 0.01), (s * 0.003, 0.01), (s * 0.004, 0.006)], 'metallo', 'z', 10)
        # raschiavetro sulla cintura e gocciolatoio
        m.loft([[(x, y, s * (wz(BELT) + h)) for y, h in ((0.878, -0.02), (0.878, 0.01), (0.888, 0.012), (0.898, 0.004), (0.898, -0.02))] for x in (-1.21, 0.87)], 'gomma')
        specchio(m, s)
    # feritoie sotto il parabrezza, spruzzini, l'unico tergicristallo
    for i in range(34):
        z = -0.62 + i * 1.24 / 33
        m.obox((1.03, ytop(1.03, z) + 0.001, z), (0.02, 0.003, 0.0055), 'nero', rz=-0.08)
    b = FR(0.1, 0.015, 0.016)
    m.lathe((b[0], b[1] - 0.02, b[2]), [(0, 0.021), (0.024, 0.018), (0.031, 0.008)], 'nero', 'y', 12)
    m.tube([FR(0.1, 0.018, 0.02), FR(-0.12, 0.05, 0.022), FR(-0.3, 0.085, 0.02)], [0.009, 0.0065, 0.005], 'nero', 6)
    m.obox(FR(-0.27, 0.09, 0.011), (0.0055, 0.005, 0.3), 'nero', rx=0.03)
    # antenna in mezzo al tetto, davanti
    m.lathe((0.24, 1.35, 0), [(0, 0.02), (0.014, 0.016), (0.024, 0.006)], 'nero', 'y', 10)
    m.tube([(0.24, 1.367, 0), (0.05, 1.5, 0), (-0.12, 1.62, 0)], [0.0035, 0.0028, 0.002], 'nero', 5)


def specchio(m, s):
    """guscio squadrato di plastica attorno al punto dove la berlina ha lo specchio; il vetro ce lo mette car.ts"""
    cy, cz = 0.98, 0.895
    rings = []
    for x, k in ((0.696, 0.94), (0.698, 1.0), (0.72, 1.0), (0.75, 0.93), (0.775, 0.76), (0.785, 0.55)):
        rings.append([(x, cy + v * k, s * cz + u * k) for u, v in rect(-0.077, 0.077, -0.056, 0.056, 0.012, 3)])
    m.loft(rings, 'plastica')
    m.prism(rect(s * cz - 0.066, s * cz + 0.066, cy - 0.046, cy + 0.046, 0.008, 3), lambda z, y: (0.697, y, z), lambda z, y: (0.6945, y, z), 'specchio')
    m.hull([(x, y, s * z) for x, y, z in ((0.70, 0.94, 0.83), (0.76, 0.94, 0.83), (0.70, 0.99, 0.83), (0.76, 0.99, 0.83), (0.69, 0.925, 0.725), (0.79, 0.925, 0.725), (0.69, 0.985, 0.715), (0.755, 0.985, 0.715))], 'plastica')
    m.prism(offset([(0.9, 0.9), (0.665, 1.068), (0.665, 0.9)], 0.0), lambda x, y: side(s)(x, y, -0.02), lambda x, y: side(s)(x, y, 0.006), 'plastica')


def angolo(x0, x1, z0, y, g=0.0, sgn=1):
    """in pianta, un vetro che parte sulla fronte da z0 e gira sul fianco fino a x1 (sgn -1: la coda)"""
    E = NOSE if sgn > 0 else -TAIL
    zf = lambda x: zside(sgn * x, y)
    p = [(E + x0 + g, z0 - g), (E + x0 + g, zf(E) - 0.004)] + [(E - e + (x0 + g) * (1 - e / 0.055), zf(E - e) + 0.005 + g) for e in (0.004, 0.014, 0.03, 0.055)] + [(x1 - g, zf(x1) + 0.005 + g), (x1 - g, zf(x1) - 0.03), (E - 0.045, z0 - g)]
    return [(sgn * x, z) for x, z in p]


def muso(m):
    F = lambda z, y, h: (NOSE + h, y, z)
    for s in (-1, 1):
        P = FARO(s)
        # il faro alto e largo: cornice, parabola, il vetro a righe con la lente in mezzo
        m.frame(offset(P, -0.003), F, 0.006, -0.02, 0.003, 'plastica')
        m.prism(offset(P, 0.004), lambda z, y: F(z, y, -0.022), lambda z, y: F(z, y, -0.006), 'cromo')
        m.prism(offset(P, 0.004), lambda z, y: F(z, y, -0.006), lambda z, y: F(z, y, 0.001), 'faro')
        for i in range(1, 15):
            z = 0.39 + 0.26 * i / 15
            m.box(NOSE, NOSE + 0.0024, 0.53, 0.667, s * z - 0.001, s * z + 0.001, 'specchio')
        m.box(NOSE, NOSE + 0.0028, 0.592, 0.597, *sorted((s * 0.375, s * 0.647)), 'argento')
        # la freccia d'angolo, sulla stessa altezza
        for mat, y0, y1, g in (('plastica', 0.523, 0.677, 0.0), ('indicatore', 0.53, 0.671, 0.004)):
            m.prism(angolo(0.0, 1.925, 0.665 if mat == 'plastica' else 0.669, 0.6, g), lambda x, z: (x, y0, s * z), lambda x, z: (x, y1, s * z), mat)
        for i in range(5):
            y = 0.545 + i * 0.026
            m.box(NOSE + 0.001, NOSE + 0.0058, y - 0.0015, y + 0.0015, *sorted((s * 0.675, s * 0.755)), 'faro')
    for y in (0.522, 0.539):  # le due lamelle della calandra
        m.box(NOSE - 0.02, NOSE - 0.002, y - 0.003, y + 0.003, -0.35, 0.35, 'plastica3')
    # sul cofano, da un lato, una targhetta liscia senza nome
    m.box(NOSE - 0.002, NOSE + 0.004, 0.6, 0.612, 0.2, 0.29, 'cromo', 0.002)


def coda(m):
    F = lambda z, y, h: (TAIL - h, y, z)
    for s in (-1, 1):
        # i fanali a blocco negli angoli: sopra arancio fuori e bianco dentro, sotto tutto rosso
        m.prism(angolo(0.004, 1.915, 0.49, 0.62, 0.0, -1), lambda x, z: (x, 0.528, s * z), lambda x, z: (x, 0.738, s * z), 'plastica')
        m.prism(angolo(0.008, 1.92, 0.5, 0.62, 0.004, -1), lambda x, z: (x, 0.535, s * z), lambda x, z: (x, 0.63, s * z), 'rosso')
        m.prism(angolo(0.008, 1.92, 0.638, 0.62, 0.004, -1), lambda x, z: (x, 0.637, s * z), lambda x, z: (x, 0.731, s * z), 'arancio')
        m.prism(rect(*sorted((s * 0.497, s * 0.628)), 0.637, 0.731), lambda z, y: F(z, y, 0), lambda z, y: F(z, y, 0.012), 'bianco')
        for y0, y1, z0, z1, mat in ((0.535, 0.63, 0.5, 0.75, 'rosso'), (0.637, 0.731, 0.64, 0.75, 'arancio'), (0.637, 0.731, 0.5, 0.626, 'bianco')):
            for i in range(5):
                y = y0 + (y1 - y0) * (i + 0.5) / 5
                m.hull([F(s * z, y + p, h) for z in (z0, z1) for p, h in ((-0.0075, 0.0115), (0.0075, 0.0115), (0, 0.0165))], mat)


def coda_mobile(m):
    """quello che sta sul portellone: targa, serratura, labbro del lunotto, la cifra"""
    for s in (-1, 1):
        # due targhette nere lisce sopra i fanali
        m.box(TAIL - 0.004, TAIL + 0.004, 0.79, 0.822, *sorted((s * 0.52, s * 0.7)), 'nero', 0.002)
    K.targa(m, -1, TAIL + 0.004, 0.64)
    m.box(TAIL - 0.01, TAIL + 0.02, 0.712, 0.728, -0.16, 0.16, 'plastica2', 0.004)
    m.box(TAIL - 0.006, TAIL + 0.004, 0.785, 0.835, -0.024, 0.024, 'nero', 0.004)
    # il labbro nero in fondo al lunotto
    zs = [-0.735, -0.72, -0.5, -0.25, 0, 0.25, 0.5, 0.72, 0.735]
    m.loft([[(-1.88, 0.94, z), (-1.96, 0.946, z), (-2.012, 0.93, z), (-2.014, 0.916, z), (-1.99, 0.9, z), (-1.9, 0.9, z)] for z in zs], 'plastica')
    seg = {'1': 'bc', '9': 'abcdfg'}
    for i, ch in enumerate('19'):
        z, y, w, h, t = 0.6 + i * 0.024, 0.806, 0.007, 0.0105, 0.0018
        for q in seg[ch]:
            cz, cy, hz, hy = {'a': (0, h, w, t), 'g': (0, 0, w, t), 'd': (0, -h, w, t), 'b': (w, h / 2, t, h / 2 + t), 'c': (w, -h / 2, t, h / 2 + t), 'f': (-w, h / 2, t, h / 2 + t)}[q]
            m.box(TAIL - 0.0055, TAIL, y + cy - hy, y + cy + hy, z + cz - hz, z + cz + hz, 'cromo')


def giro(xx, side_x, zz, r, n=6):
    """in pianta attorno al muso: (x, z, fuori x, fuori z)"""
    p = [(side_x, -zz, 0, -1), ((side_x + xx - r) / 2, -zz, 0, -1)]
    for i in range(n + 1):
        a = -math.pi / 2 + math.pi / 2 * i / n
        p.append((xx - r + r * math.cos(a), -zz + r + r * math.sin(a), math.cos(a), math.sin(a)))
    p += [(xx, -0.4, 1, 0), (xx, 0, 1, 0)]
    return p + [(x, -z, nx, -nz) for x, z, nx, nz in p[-2::-1]]


def paraurti(m, sgn):
    """fascioni alti in tinta che sporgono come una mensola; il davanti rientra verso il basso. Sopra, il filo di gomma nera"""
    xx, sx = (NOSE + 0.045, FA + 0.385 + 0.012) if sgn > 0 else (-TAIL + 0.04, -(RA - 0.385) + 0.004)
    path = [(sgn * x, z, sgn * nx, nz) for x, z, nx, nz in giro(xx, sx, 0.79, 0.06)]
    lip = [(-0.13, 0.25), (-0.075, 0.236), (-0.02, 0.3), (0.018, 0.352)] if sgn > 0 else [(-0.13, 0.26), (-0.06, 0.25), (0.012, 0.31), (0.034, 0.36)]
    m.sweep(path, lip + [(0.05, 0.43), (0.046, 0.4335), (0.046, 0.4365), (0.0505, 0.44), (0.049, 0.478), (0.04, 0.484), (0.036, 0.5), (0.024, 0.512), (-0.13, 0.516)], 'vernice')
    m.sweep(path, [(0.03, 0.483), (0.046, 0.484), (0.047, 0.498), (0.034, 0.506), (0.03, 0.506)], 'plastica')
    X = lambda h: sgn * (xx + 0.05 + h)
    if sgn > 0:
        # la bocca nera di sotto e il labbro di plastica
        m.hull([(X(h), y, z) for z in (-0.5, 0.5) for h, y in ((-0.028, 0.356), (-0.066, 0.303), (-0.1, 0.35), (-0.1, 0.3))], 'nero')
        for i in range(2):
            m.box(X(-0.055 + i * 0.016), X(-0.045 + i * 0.016), 0.315 + i * 0.02, 0.32 + i * 0.02, -0.49, 0.49, 'plastica2')
        m.hull([(X(h), y, z) for z in (-0.62, 0.62) for h, y in ((-0.16, 0.25), (-0.1, 0.238), (-0.1, 0.212), (-0.24, 0.212))], 'plastica')
        K.targa(m, 1, X(-0.001), 0.42)


def scarico(m):
    m.tube([(-1.1, 0.2, 0.3), (-1.7, 0.2, 0.4), (-1.9, 0.205, 0.46), (-2.09, 0.2, 0.46)], [0.022, 0.022, 0.022, 0.026], 'metallo', 10)
    m.lathe((-2.092, 0.2, 0.46), [(0, 0.021), (-0.001, 0.0)], 'nero', 'x', 10)
    m.obox((-1.78, 0.215, 0.38), (0.12, 0.045, 0.12), 'metallo', q=0.03)


def sotto(m):
    m.box(1.15, 1.75, 0.17, 0.23, -0.3, 0.3, 'nero', 0.03)


# ---------------------------------------------------------------- il kit della versione sportiva
def kit_paraurti(m, sgn):
    """più bassi e squadrati, col filetto rosso; davanti presa d'aria larga e fendinebbia nelle nicchie, dietro il fondo che si allarga"""
    xx, sx = (NOSE + 0.05, FA + 0.385 + 0.012) if sgn > 0 else (-TAIL + 0.05, -(RA - 0.385) + 0.004)
    path = [(sgn * x, z, sgn * nx, nz) for x, z, nx, nz in giro(xx, sx, 0.795, 0.06)]
    if sgn > 0:
        prof = [(-0.13, 0.19), (0.028, 0.176), (0.044, 0.181), (0.046, 0.2), (0.02, 0.226), (0.026, 0.345), (0.05, 0.385), (0.0555, 0.44), (0.052, 0.486), (0.038, 0.505), (0.022, 0.514), (-0.13, 0.518)]
    else:
        prof = [(-0.13, 0.215), (0.03, 0.2), (0.052, 0.212), (0.036, 0.275), (0.036, 0.35), (0.05, 0.385), (0.0555, 0.44), (0.052, 0.486), (0.038, 0.505), (0.022, 0.514), (-0.13, 0.518)]
    m.sweep(path, prof, 'vernice')
    m.sweep(path, [(0.045, 0.4415), (0.0575, 0.442), (0.0575, 0.4485), (0.045, 0.449)], 'riga')
    X = lambda h: sgn * (xx + h)
    if sgn > 0:
        for z0, z1 in ((-0.34, 0.34),):
            m.box(X(0.0), X(0.0285), 0.236, 0.33, z0, z1, 'nero', 0.006)
            for i in range(4):
                m.box(X(0.026), X(0.032), 0.248 + i * 0.021, 0.254 + i * 0.021, z0 + 0.01, z1 - 0.01, 'plastica3')
        for s in (-1, 1):
            m.box(X(0.0), X(0.0285), 0.245, 0.33, *sorted((s * 0.4, s * 0.64)), 'nero', 0.006)
            m.box(X(0.02), X(0.034), 0.256, 0.319, *sorted((s * 0.44, s * 0.6)), 'faro', 0.005)
            for i in range(7):
                z = 0.455 + i * 0.0215
                m.box(X(0.034), X(0.0355), 0.262, 0.313, *sorted((s * z, s * (z + 0.003))), 'specchio')
        K.targa(m, 1, X(0.052), 0.42)
    else:
        for s in (-1, 1):  # le due feritoie e il fondo nero con le alette
            m.box(X(0.0), X(0.039), 0.292, 0.335, *sorted((s * 0.1, s * 0.6)), 'nero', 0.005)
        m.box(X(-0.06), X(0.035), 0.186, 0.214, -0.33, 0.33, 'nero', 0.005)
        for i in range(5):
            z = -0.26 + i * 0.13
            m.box(X(-0.05), X(0.045), 0.18, 0.226, z - 0.004, z + 0.004, 'nero')


def kit_alettone(m):
    """l'ala staccata dal lunotto: due spalle in tinta ai lati del portellone e la lama in mezzo, sopra il vetro"""
    n = 18
    W = 0.71
    lama = [(-1.835, 1.052), (-1.86, 1.066), (-1.95, 1.07), (-2.055, 1.058), (-2.07, 1.045), (-2.05, 1.036), (-1.95, 1.04), (-1.86, 1.042)]
    m.loft([[(x, y - 0.012 * (z / W) ** 2, z) for x, y in lama] for z in [-W + 2 * W * i / n for i in range(n + 1)]], 'vernice')
    for s in (-1, 1):
        a = [(-1.7, 1.02), (-1.835, 1.05), (-1.95, 1.066), (-2.065, 1.05), (-2.035, 0.95), (-1.98, 0.9), (-1.9, 0.93)]
        m.loft([[(x, y - (0.02 if k == 2 else 0), s * z) for x, y in a] for k, z in enumerate((0.652, 0.7, 0.722))], 'vernice')
    m.box(-2.066, -2.058, 1.044, 1.05, -0.5, 0.5, 'riga')


def kit_minigonne(m):
    """sottoporta bombati da arco ad arco e i codolini allargati"""
    X = [-0.845, -0.8, -0.3, 0.3, 0.9, 0.955]
    for s in (-1, 1):
        rings = []
        for i, x in enumerate(X):
            k = 0.45 if i in (0, len(X) - 1) else 1
            rings.append([(x, y, s * (zside(x, max(y, 0.24)) + h * k)) for y, h in ((0.18, -0.09), (0.172, 0.018), (0.186, 0.042), (0.235, 0.046), (0.292, 0.022), (0.318, 0.002), (0.318, -0.02))])
        m.loft(rings, 'vernice')
        m.loft([[(x, y, s * (zside(x, 0.24) + h)) for y, h in ((0.166, 0.012), (0.166, 0.036), (0.176, 0.036), (0.176, 0.012))] for x in X], 'plastica')
    archi(m, 0.019)


def kit_presa(m):
    """la presa bassa sul cofano, dalla parte del motore"""
    rings = []
    for x, h, w in ((1.32, 0.002, 0.13), (1.36, 0.02, 0.15), (1.46, 0.042, 0.165), (1.55, 0.05, 0.17), (1.565, 0.048, 0.17)):
        rings.append([(x, ytop(x, 0.18 + z * w) + v, 0.18 + z * w) for z, v in ((-1.12, -0.012), (-1.0, h * 0.35), (-0.82, h * 0.95), (0, h), (0.82, h * 0.95), (1.0, h * 0.35), (1.12, -0.012))])
    m.loft(rings, 'vernice')
    m.hull([(1.567, ytop(1.567, 0.18) + v, 0.18 + z) for z, v in ((-0.14, 0.007), (0.14, 0.007), (-0.135, 0.036), (0.135, 0.036))] + [(1.55, ytop(1.55, 0.18) + 0.02, 0.18)], 'nero')


def kit(base):
    for name, f, tag, at in (
        ('paraurti', lambda m: kit_paraurti(m, 1), None, None), ('paraurti-dietro', lambda m: kit_paraurti(m, -1), None, None),
        ('spoiler', kit_alettone, 'baule', CARDINE), ('minigonne', kit_minigonne, None, None), ('presa', kit_presa, 'cofano', CERNIERA),
    ):
        r = radice(f'kit-{name}-radice')
        m = M()
        f(m)
        pronto(m.obj(), pivot('pezzo_' + tag, r, at) if tag else r)
        K.export(r.name, os.path.join(base, 'auto-fuga-kit', f'auto-fuga-kit-{name}.glb'))
        r.location = (0, 4, 0)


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
        return [(x, y, z) for x, z in rpoly([(xc(max(q, 0.93)) + ins, -wide), (xa(q) - ins, -wide), (xa(q) - ins, wide), (xc(max(q, 0.93)) + ins, wide)], r, 4)]
    W = wz(ROOF0)
    m = M()
    m.loft([plan(0.86, 0, wz(0.86)), plan(1.1, 0, wz(1.1)), plan(ROOF0, 0, W), plan(1.329, 0.006, W - 0.004), plan(1.337, 0.02, W - 0.016), plan(1.343, 0.06, W - 0.05), plan(1.35, 0.18, W - 0.14), plan(1.355, 0.36, W - 0.3)], 'vernice')
    o = m.obj()
    c = M()
    c.loft([[(x, y, z) for x, z in rpoly([(xc(y) + 0.075, -wz(y) + 0.042), (xa(y) - 0.038, -wz(y) + 0.042), (xa(y) - 0.038, wz(y) - 0.042), (xc(y) + 0.075, wz(y) - 0.042)], 0.03, 3)] for y in (0.8, 1.313)], 'cielo')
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
    m.frame(offset(PA, -0.014), FR, 0.03, -0.03, 0.0035, 'gomma')
    lastra(m, PA, FR, 'vetro')
    fisso, m = m, M()
    m.frame(offset(PC, -0.014), RE, 0.044, -0.03, 0.0035, 'gomma')
    lastra(m, PC, RE, 'scuro')
    # i fili del lunotto termico
    for i in range(9):
        t = 0.16 + i * (LC - 0.28) / 8
        w = 0.6 - 0.09 * t / LC
        m.prism([(-w, t - 0.0012), (w, t - 0.0012), (w, t + 0.0012), (-w, t + 0.0012)], lambda z, q: RE(z, q, -0.0195), lambda z, q: RE(z, q, -0.0205), 'riga')
    # tergilunotto
    b = RE(0.0, 0.07, 0.0)
    m.lathe(b, [(-0.02, 0.026), (0.016, 0.022), (0.024, 0.01)], 'nero', 'y', 12)
    m.tube([RE(0, 0.075, 0.018), RE(0.3, 0.13, 0.014)], [0.008, 0.005], 'nero', 6)
    m.obox(RE(0.26, 0.135, 0.006), (0.006, 0.005, 0.24), 'nero', rx=0.03)
    separa(o, 'serra', m, root)
    m = fisso
    for s in (-1, 1):
        f = side(s)
        for w in (WF, WR):
            m.frame(offset(w, -0.012), f, 0.02, -0.034, 0.004, 'gomma')
        # montante di mezzo nero, triangolo di vetro fisso col suo montantino
        m.prism([(-0.156, 0.9), (-0.215, 1.297), (-0.305, 1.297), (-0.248, 0.9)], lambda x, y: f(x, y, -0.035), lambda x, y: f(x, y, 0.003), 'plastica')
        m.prism([(BAR[1], 0.912), (BAR[1], 1.21), (BAR[0], 1.198), (BAR[0], 0.912)], lambda x, y: f(x, y, -0.03), lambda x, y: f(x, y, 0.001), 'plastica')
        m.prism(WQ, lambda x, y: f(x, y, -0.02), lambda x, y: f(x, y, -0.0155), 'vetro')
        # dietro le portiere, sotto il montante in tinta: le feritoie
        lo, hi = -1.262, lambda v: -1.748 + (v - 0.912) * 0.45
        m.prism([(lo, 0.906), (hi(0.906) - 0.006, 0.906), (hi(0.99) - 0.006, 0.99), (lo, 0.99)], lambda x, y: f(x, y, -0.01), lambda x, y: f(x, y, 0.0025), 'nero')
        for i in range(5):
            y = 0.9105 + i * 0.0162
            m.hull([f(x, v, h) for v, h in ((y, 0.001), (y, 0.0085), (y + 0.0085, 0.0045), (y + 0.0085, 0.001)) for x in (lo, hi(v))], 'vernice')
        # maniglie di sostegno sopra le portiere
        for x in (0.02, -0.6):
            m.tube([(x + 0.09, 1.292, s * 0.575), (x + 0.07, 1.27, s * 0.56), (x - 0.07, 1.27, s * 0.56), (x - 0.09, 1.292, s * 0.575)], 0.008, 'cielo', 6)
        # aletta parasole
        m.obox((0.1, 1.299, s * 0.33), (0.075, 0.008, 0.18), 'stoffa2', q=0.006, rz=-0.04)
        # cintura: dal montante alla fibbia
        m.box(-0.285, -0.245, 1.13, 1.17, s * 0.61, s * 0.635, 'plastica2', 0.005)
        m.prism([(0, 0), (0.045, 0), (0.045, 1), (0, 1)], lambda u, v: (-0.287 + u, 1.14 - 0.84 * v, s * (0.612 + 0.065 * v)), lambda u, v: (-0.287 + u, 1.14 - 0.84 * v, s * (0.6155 + 0.065 * v)), 'nero')
    # specchietto di dentro e plafoniera
    m.obox((0.297, 1.27, 0), (0.0105, 0.037, 0.107), 'plastica', q=0.006)
    m.tube([(0.297, 1.28, 0), (0.272, 1.312, 0)], 0.007, 'plastica', 6)
    m.box(-0.03, 0.08, 1.295, 1.316, -0.05, 0.05, 'plastica2', 0.006)
    m.box(-0.02, 0.07, 1.291, 1.3, -0.035, 0.035, 'faro', 0.004)
    join(o, m.obj())
    pronto(o, root)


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
        m.box(RA + 0.1, RA + 0.455, 0.72, 0.768, s * 0.462, s * 0.72, 'moquette', 0.02)
    for s in (-1, 1):
        porta(m, s)
    finish(m.obj(), root)


def porta(m, s):
    """i pannelli delle quattro portiere: stoffa, bracciolo, maniglia, tasca"""
    Z = lambda d: s * (0.737 - d)
    for x0, x1, y0, tasca in ((-0.26, 0.93, 0.3, True), (-0.81, -0.28, 0.3, False), (-1.24, -0.81, 0.76, False)):
        m.box(x0, x1, y0, 0.872, Z(0), Z(0.018), 'pannello', 0.005)
        m.box(x0, x1, 0.845, 0.923, Z(-0.004), Z(0.08), 'plastica', 0.012)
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
    m.box(0.8, 0.945, 0.832, 0.876, -0.668, 0.668, 'plastica', 0.004)
    m.prism(lo, lambda x, y: (x, y, -0.72), lambda x, y: (x, y, 0.72), 'plastica2')
    # il quadro: palpebra squadrata, fondo nero acceso
    # davanti segue il parabrezza, che lì è inclinato e bombato: più in fuori lo bucherebbe
    hood = [(0.80, 0.87), (0.755, 0.985), (0.675, 1.054), (0.54, 1.082), (0.532, 1.076), (0.532, 1.066), (0.61, 1.058), (0.615, 0.87)]
    m.prism(hood, lambda x, y: (x, y, QZ - 0.222), lambda x, y: (x, y, QZ + 0.222), 'plastica')
    for s in (-1, 1):
        m.prism([(0.63, 0.872), (0.575, 0.872), (0.535, 1.07), (0.63, 1.06)], lambda x, y: (x, y, QZ + s * 0.208), lambda x, y: (x, y, QZ + s * 0.222), 'plastica')
    m.box(QX, QX + 0.016, 0.885, 1.058, QZ - 0.208, QZ + 0.208, 'quadro')
    at = lambda v, mx: -2.36 + v / mx * 4.72
    P = lambda z, a, r, x: (x, QY - 0.012 + math.cos(a) * r, z + math.sin(a) * r)
    for z, mx, big, lab, red in ((QZ - 0.105, 7000, 1000, lambda v: str(v // 1000), 5800), (QZ + 0.105, 240, 20, lambda v: '' if v % 40 else str(v), None)):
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
    m.box(X - 0.003, X + 0.01, 0.632, 0.687, -0.115, 0.155, 'plastica2', 0.004)
    for i in range(3):  # aria e riscaldamento: tre manopole tonde col segno bianco
        z = -0.07 + i * 0.09
        m.lathe((X - 0.003, 0.66, z), [(0, 0.026), (-0.002, 0.025)], ('riga', 'bianco', 'bianco')[i], 'x', 24)
        m.lathe((X - 0.004, 0.66, z), [(0, 0.022), (-0.004, 0.022), (-0.005, 0.02)], 'nero', 'x', 24)
        m.obox((X - 0.015, 0.66, z), (0.008, 0.019, 0.005), 'plastica3', q=0.003, rx=(-0.7, 0.5, 0.9)[i])
    for z0, z1 in ((-0.115, -0.03), (-0.025, 0.06)):
        m.box(X - 0.004, X + 0.01, 0.6, 0.628, z0, z1, 'plastica2', 0.003)
        m.box(X - 0.0055, X, 0.612, 0.617, (z0 + z1) / 2 - 0.008, (z0 + z1) / 2 + 0.008, 'argento')
    m.box(X - 0.004, X + 0.01, 0.6, 0.628, 0.065, 0.155, 'nero', 0.003)  # porte e luci: l'auto vista da sopra
    m.box(X - 0.005, X, 0.607, 0.621, 0.085, 0.135, 'argento', 0.002)
    m.box(X - 0.0055, X, 0.609, 0.619, 0.098, 0.122, 'quadro')
    for z in (0.094, 0.126):
        m.box(X - 0.006, X, 0.606, 0.609, z - 0.004, z + 0.004, 'spia')
    # il lato del passeggero: bocchetta, cassetto, il filetto arancio
    m.box(0.576, 0.6, 0.642, 0.75, 0.25, 0.62, 'plastica3', 0.006)
    m.box(0.568, 0.585, 0.725, 0.739, 0.4, 0.47, 'nero', 0.004)
    for s in (-1, 1):
        m.box(0.566, 0.59, 0.832, 0.872, s * 0.6 - 0.055, s * 0.6 + 0.055, 'nero', 0.004)
        for i in range(3):
            m.obox((0.566, 0.841 + i * 0.011, s * 0.6), (0.006, 0.0015, 0.05), 'plastica3', rz=0.4)
    m.box(0.57, 0.576, 0.848, 0.858, 0.2, 0.45, 'riga', 0.002)
    m.box(0.5765, 0.6, 0.886, 0.94, 0.0, 0.26, 'plastica', 0.008)
    m.box(0.573, 0.58, 0.895, 0.931, 0.018, 0.242, 'nero', 0.004)
    m.prism([(0.6, 0.884), (0.6, 0.94), (0.8, 0.884)], lambda x, y: (x, y, 0.0), lambda x, y: (x, y, 0.26), 'plastica')
    # una cartina piegata lasciata sul ripiano
    m.obox((0.63, 0.829, 0.36), (0.045, 0.006, 0.1), 'bianco', q=0.002, ry=0.2)
    m.obox((0.63, 0.8365, 0.355), (0.043, 0.003, 0.05), 'stoffa2', q=0.001, ry=0.2)
    # consolle fra i sedili
    m.hull([(x, y, z * k) for z in (-1, 1) for x, y, k in ((0.66, 0.28, 0.09), (0.66, 0.6, 0.085), (0.56, 0.6, 0.085), (0.43, 0.41, 0.08), (0.43, 0.28, 0.09))], 'plastica2')
    m.hull([(x, y, z * k) for z in (-1, 1) for x, y, k in ((0.44, 0.28, 0.09), (0.44, 0.41, 0.08), (-0.42, 0.4, 0.075), (-0.44, 0.28, 0.085))], 'plastica2')
    m.box(0.13, 0.37, 0.41, 0.421, -0.06, 0.06, 'plastica', 0.004)
    m.box(-0.2, 0.06, 0.402, 0.412, -0.045, 0.045, 'nero', 0.003)
    m.box(-0.09, 0.05, 0.41, 0.415, -0.0625, -0.0405, 'plastica3', 0.002)
    m.box(-0.08, 0.04, 0.4145, 0.4165, -0.055, -0.048, 'fessura')
    m.lathe((0.0, 0.41, 0.02), [(0, 0.03), (0.03, 0.03), (0.032, 0.027), (0.018, 0.026), (0.018, 0)], 'plastica3', 'y', 14)


def mossi(root):
    """i pezzi che muove vehicles/car.ts, coi nomi della berlina"""
    def tag(name, at, build, layer=None, fine=finish):
        piv = pivot('pezzo_' + name, root, at)
        m = M()
        build(m)
        fine(m.obj(), piv, 40, layer)
    def leva(m):
        m.lathe((0.25, 0.418, 0), [(0, 0.055), (0.02, 0.045), (0.032, 0.046), (0.05, 0.034), (0.06, 0.035), (0.085, 0.02), (0.11, 0.012)], 'nero', 'y', 12)
        m.tube([(0.25, 0.47, 0), (0.243, 0.6, 0)], 0.0065, 'argento', 8)
        m.lathe((0.243, 0.595, 0), [(0, 0.012), (0.012, 0.018), (0.04, 0.025), (0.058, 0.024), (0.07, 0.012)], 'plastica', 'y', 12)
        m.lathe((0.243, 0.6655, 0), [(0, 0.014), (0.001, 0.013)], 'bianco', 'y', 10)
        # lo schema: 1-2, 3-4, 5-R
        for z in (-0.007, 0, 0.007):
            m.box(0.235, 0.251, 0.6664, 0.6669, z - 0.0008, z + 0.0008, 'nero')
        m.box(0.2422, 0.2438, 0.6664, 0.6669, -0.007, 0.007, 'nero')
    tag('leva', (0.25, 0.415, 0), leva)
    def mano(m):
        m.tube([(-0.36, 0.41, 0), (-0.25, 0.432, 0), (-0.13, 0.452, 0)], [0.012, 0.012, 0.011], 'plastica', 8)
        m.tube([(-0.2, 0.441, 0), (-0.09, 0.46, 0)], [0.017, 0.016], 'nero', 10)
        m.lathe((-0.09, 0.46, 0), [(0, 0.008), (0.012, 0.007)], 'argento', 'x', 8)
    tag('freno-mano', (-0.36, 0.41, 0), mano)
    def assetto(m):
        m.tube([(-0.02, 0.385, -0.0515), (-0.02, 0.455, -0.0515)], 0.0045, 'argento', 8)
        m.lathe((-0.02, 0.45, -0.0515), [(0, 0.006), (0.004, 0.011), (0.022, 0.012), (0.03, 0.007)], 'riga', 'y', 12)
    tag('leva-assetto', (-0.02, 0.385, -0.0515), assetto)
    for name, k in (('assetto-su', 1), ('assetto-giu', -1)):  # nel quadro: la freccia accesa quando non è ad altezza normale
        tag(name, (QX, 1.036, QZ), lambda m: m.hull([(x, 1.036 + y * k, QZ + z) for x in (QX - 0.003, QX) for y, z in ((0.009, 0), (-0.006, -0.011), (-0.006, 0.011))], 'ambra'))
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
    def ripiano(m):
        m.box(-1.86, -1.3, 0.872, 0.89, -0.655, 0.655, 'pannello', 0.004)
        for s in (-1, 1):
            m.obox((-1.55, 0.905, s * 0.42), (0.1, 0.014, 0.14), 'plastica', q=0.008)
            for i in range(7):
                m.box(-1.625 + i * 0.025 - 0.004, -1.625 + i * 0.025 + 0.004, 0.917, 0.922, s * 0.42 - 0.12, s * 0.42 + 0.12, 'plastica2')
    tag('ripiano', (-1.3, 0.881, 0), ripiano)
    tag('radio-luce', (0.555, 0.744, 0.02), lambda m: cifre(m, '98 4', 0.5495, 0.744, 0.03, 0.021, 'ambra', 0.001))
    for g in 'RN12345':
        tag('marcia-' + g, (QX, 0.99, QZ), lambda m: cifre(m, g, QX - 0.002, 0.992, QZ, 0.038, 'ambra', 0.001))
    # i vetri che scendono: il perno sta sulla cintura, sul piano del vetro, così car.ts li accorcia lungo l'inclinazione
    for i in range(4):
        s = 1 if i % 2 else -1
        w = offset(WF, -0.004) if i < 2 else WD
        def vetro(m):
            m.prism(w, lambda x, y: (x, y, s * (wz(y) - 0.02)), lambda x, y: (x, y, s * (wz(y) - 0.0245)), 'vetro')
        tag(f'vetro-{i}', (0, 0.9, s * (wz(0.9) - 0.022)), vetro, {'vetro': f'vetro_v{i}'}, pronto)
        x, y = (0.18, 0.545) if i < 2 else (-0.45, 0.62)
        def man(m):
            z = s * 0.717
            m.lathe((x, y, z), [(0, 0.024), (-s * 0.012, 0.02), (-s * 0.018, 0.012)], 'plastica', 'z', 12)
            m.obox((x + 0.045, y, z - s * 0.02), (0.05, 0.008, 0.005), 'plastica3', q=0.003)
            m.lathe((x + 0.088, y, z - s * 0.022), [(0, 0.009), (-s * 0.026, 0.011), (-s * 0.03, 0.006)], 'nero', 'z', 10)
        tag(f'manovella-{i}', (x, y, s * 0.717), man)


def luci(root):
    piv = pivot('pezzo_fari', root)
    m = M()
    for s in (-1, 1):
        m.prism(offset(FARO(s), 0.006), lambda z, y: (NOSE - 0.002, y, z), lambda z, y: (NOSE + 0.0045, y, z), 'acceso')
    pronto(m.obj(), piv, 60, {'luce': 'luce_fari'})
    piv = pivot('pezzo_stop', root)
    m = M()
    for s in (-1, 1):
        a, b = sorted((s * 0.503, s * 0.752))
        m.prism(rect(a, b, 0.538, 0.627, 0.006, 3), lambda z, y: (TAIL, y, z), lambda z, y: (TAIL - 0.018, y, z), 'stop')
    pronto(m.obj(), piv, 60, {'luce': 'luce_stop'})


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
def ruota(root, tipo='serie'):
    """raggio 0,30, il lato +z è quello fuori. serie: coppa di plastica grigia a tre settori; sportive: lega scura a cinque
    finestre col bordo tornito; lega: otto razze larghe argento; corsa: a rete dorata, canale lucido"""
    m = M()
    R, H = 0.3, 0.0925
    spalla = {'serie': 0.262, 'sportive': 0.268, 'lega': 0.272, 'corsa': 0.276}[tipo]
    r0 = {'serie': 0.196, 'sportive': 0.2, 'lega': 0.206, 'corsa': 0.214}[tipo]
    m.lathe((0, 0, 0), [(-H + 0.01, r0), (-H, r0 + 0.015), (-H - 0.004, (r0 + spalla) / 2 + 0.01), (-H + 0.008, spalla + 0.016), (-H + 0.024, R), (H - 0.024, R), (H - 0.008, spalla + 0.016), (H + 0.004, (r0 + spalla) / 2 + 0.01), (H, r0 + 0.015), (H - 0.01, r0)], 'gomma', 'z', 40)
    for i in range(36):  # il battistrada
        a = TAU * i / 36
        for k in (-1, 1):
            b = a + k * 0.03
            m.obox((math.cos(b) * R, math.sin(b) * R, k * 0.036), (0.0035, 0.02, 0.03), 'gomma2', rz=b)
    bordo = {'serie': 'metallo', 'sportive': 'cromo', 'lega': 'argento', 'corsa': 'cromo'}[tipo]
    m.lathe((0, 0, 0), [(H - 0.05, r0 + 0.006), (H - 0.004, r0 + 0.006), (H + 0.003, r0 - 0.002), (H + 0.001, r0 - 0.014), (H - 0.03, r0 - 0.02), (H - 0.05, r0 - 0.02)], bordo, 'z', 40)
    m.lathe((0, 0, 0), [(-H + 0.02, r0 + 0.004), (H - 0.045, r0 + 0.004)], 'fessura', 'z', 24)
    def giro_(poly, a, z0, z1, mat, cava=0.0):
        c, s = math.cos(a), math.sin(a)
        f = lambda z: (lambda x, y: (c * x - s * y, s * x + c * y, z - cava * max(0, 1 - math.hypot(x, y) / r0)))
        m.prism(poly, f(z0), f(z1), mat)
    if tipo == 'serie':
        # un piatto bombato, tre settori svasati con due aperture ciascuno
        m.lathe((0, 0, 0), [(H - 0.03, 0.186), (H - 0.002, 0.186), (H + 0.005, 0.176), (H + 0.01, 0.12), (H + 0.011, 0.05), (H + 0.004, 0.042), (H + 0.004, 0.0)], 'argento', 'z', 40)
        for i in range(3):
            a = TAU * i / 3
            for s in (-1, 1):
                q = rpoly([(0.085, s * 0.012), (0.168, s * 0.012), (0.142, s * 0.09), (0.082, s * 0.05)][::s], [0.006, 0.01, 0.012, 0.01][::s], 4)
                giro_(q, a, H, H + 0.0122, 'fessura')
            m.lathe((math.cos(a + 0.5) * 0.06, math.sin(a + 0.5) * 0.06, 0), [(H, 0.009), (H + 0.0125, 0.009)], 'nero', 'z', 10)
    elif tipo == 'sportive':
        m.lathe((0, 0, 0), [(H - 0.05, 0.186), (H - 0.014, 0.186), (H - 0.01, 0.18), (H - 0.002, 0.1), (H + 0.002, 0.06), (H - 0.001, 0.0)], 'antracite', 'z', 40)
        for i in range(5):
            a = TAU * i / 5
            q = rpoly([(0.088, -0.026), (0.165, -0.062), (0.176, 0.0), (0.165, 0.062), (0.088, 0.026)], [0.01, 0.012, 0.05, 0.012, 0.01], 4)
            giro_(q, a, H - 0.02, H - 0.0045, 'fessura')
            giro_([(0.075, -0.0035), (0.18, -0.0035), (0.18, 0.0035), (0.075, 0.0035)], a + TAU / 10, H - 0.02, H + 0.0015, 'metallo')
    elif tipo == 'lega':
        m.lathe((0, 0, 0), [(H - 0.05, 0.19), (H - 0.045, 0.19), (H - 0.045, 0.0)], 'nero', 'z', 32)
        for i in range(8):
            q = [(0.04, -0.021), (0.12, -0.0225), (0.198, -0.034), (0.198, 0.034), (0.12, 0.0225), (0.04, 0.021)]
            giro_(q, TAU * i / 8, H - 0.045, H - 0.004, 'argento')
        m.lathe((0, 0, 0), [(H - 0.045, 0.062), (H - 0.002, 0.058), (H, 0.05), (H, 0.0)], 'argento', 'z', 24)
    else:
        m.lathe((0, 0, 0), [(H - 0.05, 0.196), (H - 0.046, 0.196), (H - 0.046, 0.0)], 'nero', 'z', 32)
        n = 16
        for i in range(n):
            for s in (-1, 1):
                a0, a1 = TAU * i / n, TAU * i / n + s * 0.42
                p0, p1 = (math.cos(a0) * 0.05, math.sin(a0) * 0.05), (math.cos(a1) * 0.196, math.sin(a1) * 0.196)
                m.tube([(*p0, H - 0.012), ((p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2, H - 0.014), (*p1, H - 0.018)], 0.0055, 'oro', 6)
        m.lathe((0, 0, 0), [(H - 0.046, 0.064), (H - 0.01, 0.06), (H - 0.004, 0.05), (H - 0.004, 0.0)], 'oro', 'z', 24)
    m.lathe((0, 0, 0), [(H - 0.01, 0.028), (H + 0.007, 0.028), (H + 0.01, 0.022), (H + 0.01, 0.0)], 'plastica2', 'z', 16)
    if tipo != 'serie':
        for i in range(4):
            a = TAU * i / 4 + 0.4
            m.lathe((math.cos(a) * 0.044, math.sin(a) * 0.044, 0), [(H - 0.01, 0.0075), (H + 0.006, 0.0075), (H + 0.008, 0.005)], 'cromo', 'z', 6)
    m.tube([(0.188, 0, H - 0.004), (0.2, 0, H + 0.012)], 0.004, 'nero', 5)
    K.finish(m.obj(), root)


def volante(root):
    """una razza sola, larga, che scende dal mozzo; nel piano YZ, chi guida sta verso -x"""
    m = M()
    R = 0.187
    n = 40
    m.tube([(0, math.cos(TAU * i / n) * R, math.sin(TAU * i / n) * R) for i in range(n)], 0.0135, 'nero', 10, closed=True)
    # la razza sola, larga, e il cuscino grande che la copre fin quasi alla corona
    rings = []
    for y, w, x, t in ((0.06, 0.062, 0.02, 0.014), (-0.03, 0.066, 0.016, 0.014), (-0.1, 0.058, 0.01, 0.012), (-0.15, 0.05, 0.003, 0.01), (-0.186, 0.058, 0.0, 0.009)):
        rings.append([(x + a * t, y, b * w) for a, b in ((-1, -0.8), (-1, 0.8), (-0.4, 1), (0.6, 1), (1, 0.8), (1, -0.8), (0.6, -1), (-0.4, -1))])
    m.loft(rings, 'plastica')
    m.hull([(x, y, z) for x, k in ((0.02, 1.0), (-0.012, 1.0), (-0.026, 0.86)) for y, z in rect(-0.112 * k - 0.004, 0.066 * k, -0.084 * k, 0.084 * k, 0.018, 3)], 'plastica2')
    m.box(-0.0275, -0.02, -0.036, -0.033, -0.07, 0.012, 'fessura')
    m.box(-0.0275, -0.02, -0.098, -0.033, 0.0095, 0.0125, 'fessura')
    m.box(-0.0285, -0.02, -0.068, -0.05, 0.03, 0.056, 'riga', 0.002)
    m.tube([(0.02, 0, 0), (0.075, 0, 0)], 0.026, 'plastica', 12)
    for i in range(24):  # la corona cucita, dalla parte di dietro
        a = TAU * i / 24
        m.obox((0.012, math.cos(a) * R, math.sin(a) * R), (0.002, 0.0025, 0.007), 'plastica3', rx=a)
    K.finish(m.obj(), root)


def radice(name):
    e = bpy.data.objects.new(name, None)
    bpy.context.scene.collection.objects.link(e)
    bpy.context.view_layer.update()
    return e


def run(base):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    _porton.clear()
    r = radice('auto-fuga-radice')
    for f in (corpo, serra, interni, mossi, luci, urti):
        f(r)
    a = radice('auto-fuga-ruota-radice')
    ruota(a)
    for i, tipo in enumerate(('sportive', 'lega', 'corsa')):
        w = radice(f'auto-fuga-ruota-{tipo}-radice')
        ruota(w, tipo)
        K.export(w.name, os.path.join(base, 'auto-fuga', f'auto-fuga-ruota-{tipo}.glb'))
        w.location = (3 + (i + 1) * 0.7, 0, 0.3)
    kit(base)
    v = radice('auto-fuga-volante-radice')
    volante(v)
    for name in ('auto-fuga', 'auto-fuga-ruota', 'auto-fuga-volante'):
        K.export(name + '-radice', os.path.join(base, 'auto-fuga', name + '.glb'))
    a.location, v.location = (3, 0, 0.3), (3, 1, 0.95)
    bpy.ops.outliner.orphans_purge(do_recursive=True)
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(HERE, 'auto-fuga.blend'))


if '--' in sys.argv:
    run(os.path.abspath(sys.argv[sys.argv.index('--') + 1]))
