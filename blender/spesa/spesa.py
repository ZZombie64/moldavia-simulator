# La roba dello Sputnik (Phil, 27 dicembre: «rifai gli oggetti nello sputnik con animazione e modelli 3D»).
#   spesa-<cosa>: quello che si compra, sul bancone e in mano. I pezzi che spariscono a ogni morso si chiamano morso1, morso2;
#                 il tappo, tappo. Origine sotto, al centro; il salame è coricato lungo z, come gli altri attrezzi
#   scorta-<cosa>: quello che riempie scaffali e banchi frigo; leggera, il colore «tinta» lo sceglie il gioco
# Senza finestra: blender -b --factory-startup --python blender/spesa/spesa.py -- <cartella blender>
# Misure in millimetri: x davanti, y in su, z a destra. Gli attrezzi (M, finish…) sono quelli della berlina.
import importlib.util
import math
import os
import random
import sys

import bpy

HERE = os.path.dirname(os.path.abspath(__file__))
_argv, sys.argv = sys.argv, ['x']  # il file della berlina parte da solo se vede «--»
_s = importlib.util.spec_from_file_location('berlina', os.path.join(HERE, '..', 'berlina', 'carrozzeria.py'))
K = importlib.util.module_from_spec(_s)
_s.loader.exec_module(K)
sys.argv = _argv
TAU = K.TAU
COL = {
    'crosta': (0.56, 0.3, 0.11), 'crosta2': (0.42, 0.2, 0.07), 'crosta3': (0.68, 0.42, 0.17), 'carne': (0.8, 0.66, 0.5), 'osso': (0.82, 0.76, 0.62),
    'unto': (0.6, 0.47, 0.3), 'unto2': (0.45, 0.32, 0.17), 'giornale': (0.7, 0.67, 0.58), 'inchiostro': (0.24, 0.24, 0.24),
    'plastica': (0.56, 0.7, 0.76), 'plastica2': (0.45, 0.6, 0.68), 'blu': (0.13, 0.27, 0.5), 'bianco': (0.84, 0.83, 0.77),
    'buccia': (0.2, 0.36, 0.14), 'buccia2': (0.09, 0.2, 0.08), 'bianca': (0.76, 0.8, 0.6), 'polpa': (0.74, 0.17, 0.15), 'polpa2': (0.6, 0.11, 0.1), 'seme': (0.08, 0.05, 0.04),
    'bottiglia': (0.09, 0.17, 0.09), 'bottiglia2': (0.16, 0.28, 0.15), 'vino': (0.2, 0.03, 0.06), 'sughero': (0.62, 0.45, 0.27), 'nastro': (0.74, 0.68, 0.5), 'penna': (0.13, 0.18, 0.4),
    'pacco': (0.72, 0.6, 0.38), 'pacco2': (0.55, 0.13, 0.1), 'forno': (0.47, 0.28, 0.12), 'biscotto': (0.69, 0.48, 0.25), 'biscotto2': (0.77, 0.58, 0.34),
    'salame': (0.42, 0.13, 0.1), 'salame2': (0.55, 0.2, 0.15), 'grasso': (0.84, 0.7, 0.6), 'muffa': (0.72, 0.68, 0.6), 'spago': (0.76, 0.69, 0.52),
    'latta': (0.6, 0.6, 0.57), 'latta2': (0.42, 0.42, 0.4), 'carta': (0.82, 0.78, 0.66), 'sottaceto': (0.33, 0.4, 0.14), 'legno': (0.5, 0.36, 0.2),
    'pelle': (0.82, 0.68, 0.5), 'pelle2': (0.7, 0.54, 0.37), 'forma': (0.82, 0.62, 0.24), 'pasta': (0.9, 0.78, 0.46), 'rosa': (0.76, 0.42, 0.38), 'pesce': (0.5, 0.53, 0.54), 'pesce2': (0.26, 0.31, 0.35),
}
K.PAL.clear()
K.NAMES.clear()
for _n, _c in COL.items():
    K.PAL[_n] = ('clay', _c)
    K.NAMES.append(_n)
for _n, _v in (('tinta', 0.8), ('tinta2', 0.55)):  # il colore lo sceglie il gioco
    K.PAL[_n] = ('colore', (_v, _v, _v))
    K.NAMES.append(_n)


class Mm(K.M):
    """in millimetri"""

    def add(self, verts, faces, mat, closed=True):
        return super().add([(v[0] / 1000, v[1] / 1000, v[2] / 1000) for v in verts], faces, mat, closed)

    def slab(self, poly, x, mat, q=0.6):
        """una sagoma (z, y) spessa due volte x, smussata"""
        inn = K.offset(poly, q)
        self.loft([[(-x, y, z) for z, y in inn], [(-x + q, y, z) for z, y in poly], [(x - q, y, z) for z, y in poly], [(x, y, z) for z, y in inn]], mat)

    def both(self, poly, x, mat, h=0.4):
        """una stampa sulle due facce"""
        for s in (-1, 1):
            self.prism(poly, lambda z, y: (s * (x - 0.3), y, s * z), lambda z, y: (s * (x + h), y, s * z), mat)

    def egg(self, c, r, mat, n=6, seg=10):
        self.loft([[(c[0] + r[0] * k * math.cos(TAU * j / seg), c[1] + r[1] * s, c[2] + r[2] * k * math.sin(TAU * j / seg)) for j in range(seg)]
                   for k, s in ((max(0.03, math.cos(a)), math.sin(a)) for a in (-math.pi / 2 + math.pi * i / n for i in range(n + 1)))], mat)

    def turn(self, prof, mat, seg=18, c=(0, 0, 0)):
        """solido di rotazione in piedi: prof = [(altezza, raggio)…]"""
        self.lathe(c, prof, mat, 'y', seg)

    def lump(self, path, mat, amp, seed, seg=12):
        """un corpo bitorzoluto lungo una linea: path = [(x, y, z, raggio)…]"""
        rnd = random.Random(seed)
        rings = []
        for i, (x, y, z, r) in enumerate(path):
            a, b = path[max(0, i - 1)], path[min(len(path) - 1, i + 1)]
            d = K.Vector((b[0] - a[0], b[1] - a[1], b[2] - a[2])).normalized()
            u = d.cross(K.Vector((0.3, 0.1, 1))).normalized()
            v = d.cross(u)
            rings.append([tuple(K.Vector((x, y, z)) + (u * math.cos(TAU * j / seg) + v * math.sin(TAU * j / seg)) * r * (1 + rnd.uniform(-amp, amp))) for j in range(seg)])
        self.loft(rings, mat)


# ---------------------------------------------------------------- quello che si compra
def wing(m, at=(0, 0, 0), turn=0.0, seed=1, part=None):
    """un'aletta fritta, l'osso in basso e la polpa in su. part: 'osso', 1 o 2 per averne solo un pezzo"""
    c, s = math.cos(turn), math.sin(turn)
    def p(x, y, z, r):
        return (at[0] + x, at[1] + y * c - z * s, at[2] + y * s + z * c, r)
    if part in (None, 'osso'):
        m.lump([p(0, 0, 0, 3), p(0, 2, 1, 6.4), p(0, 7, 0, 6), p(0, 13, 0, 3.7), p(1, 40, 0, 3.3), p(1, 70, 1, 3.6), p(1, 78, 1, 5.2), p(1, 82, 1, 2)], 'osso', 0.08, seed, 8)
    if part in (None, 1):
        m.lump([p(0, 16, 0, 5), p(0, 18, 0, 8), p(0, 26, 1, 10.5), p(2, 36, 3, 14), p(3, 46, 6, 18), p(3, 53, 8, 19.5)], 'crosta', 0.17, seed + 1)
        m.lump([p(3, 52, 8, 18), p(3, 55, 7, 15), p(2, 56.5, 5, 7)], 'carne', 0.2, seed + 2)
    if part in (None, 2):
        m.lump([p(3, 50, 8, 17), p(3, 53, 8, 20), p(3, 63, 9, 23.5), p(2, 74, 6, 22), p(1, 85, -1, 17), p(0, 92, -10, 11), p(0, 95, -19, 7), p(0, 96, -24, 2)], 'crosta', 0.15, seed + 3)
    rnd = random.Random(seed)
    for i in range(16):  # la panatura: grumi più chiari e bruciacchiature
        y = rnd.uniform(26, 88)
        if part and (part == 'osso' or (y > 52) != (part == 2)):
            continue
        r = 20 - abs(y - 64) * (0.27 if y < 64 else 0.2)
        a = rnd.uniform(0, TAU)
        q = p(2 + r * math.cos(a), y, max(0, min(8, (y - 26) * 0.25)) * (1 if y < 78 else 0.3) + r * math.sin(a), 0)
        w = rnd.uniform(3.4, 6.2)
        m.egg(q[:3], (w, w * 0.8, w), 'crosta3' if i % 3 else 'crosta2', 4, 7)


def ala(m, pieces):
    wing(m, part='osso')
    m.lump([(1, 22, 0, 4), (1, 30, 1, 5.2), (1, 44, 0, 4.4), (1, 56, 1, 5)], 'carne', 0.3, 5, 7)
    wing(pieces('morso2'), part=1)
    wing(pieces('morso1'), part=2)


def alette(m, _):
    """quattro alette nel cartoccio unto, fatto col giornale di ieri"""
    n = 28
    rnd = random.Random(4)
    def ring(k, y, w=0.0):
        return [((62 * k + rnd.uniform(-w, w)) * math.copysign(abs(math.cos(TAU * i / n)) ** 0.6, math.cos(TAU * i / n)), y + rnd.uniform(-w, w) * 1.4,
                 (88 * k + rnd.uniform(-w, w)) * math.copysign(abs(math.sin(TAU * i / n)) ** 0.6, math.sin(TAU * i / n))) for i in range(n)]
    m.loft([ring(0.62, 0), ring(0.78, 2), ring(0.96, 22, 3), ring(1.1, 40, 6), ring(1.07, 41, 5), ring(0.92, 22, 2), ring(0.74, 5), ring(0.5, 4)], 'giornale')
    m.lump([(0, 6, -55, 30), (0, 8, -20, 42), (0, 8, 20, 42), (0, 6, 55, 30)], 'unto2', 0.05, 2, 10)
    for i in range(7):  # colonne di stampa e macchie d'unto sul bordo
        a = -0.55 + i * 0.18
        z0 = 83 * math.sin(a)
        m.hull([(52.5 * math.cos(a) ** 0.6 + dx, y, z0 + dz) for y, dx in ((9, 0), (31, 5.4)) for dz in (-5, 4) for dx in (dx, dx + 1.2)], 'inchiostro' if i % 3 else 'unto')
    for i, (x, y, z, t, s) in enumerate(((-20, 34, -52, 1.45, 3), (16, 36, -44, 1.7, 9), (-14, 44, 48, -1.5, 15), (22, 38, 46, -1.7, 21), (0, 58, -34, 1.35, 27))):
        wing(m, (x, y, z), t, s)


def acqua(m, pieces):
    """mezzo litro di plastica, già un po' schiacciata, con la fascetta blu"""
    m.turn([(0, 20), (1, 28), (5, 31.5), (12, 32), (30, 32), (33, 30), (36, 32), (52, 32), (55, 30), (58, 32), (64, 32), (66, 31), (118, 31), (120, 32), (126, 32), (129, 30), (132, 32),
            (142, 31), (156, 26), (170, 17.5), (178, 13.5), (186, 12.6), (187, 15), (190, 15), (191, 12.4), (199, 12.4)], 'plastica', 20)
    m.turn([(67, 31), (67.6, 31.9), (116.4, 31.9), (117, 31)], 'blu', 20)
    m.turn([(83, 32), (83.2, 32.5), (100.8, 32.5), (101, 32)], 'bianco', 20)
    for i in range(6):  # le onde sulla fascetta
        a = -0.62 + i * 0.25
        m.egg((32.2 * math.cos(a), 91.5 + (i % 2) * 2.4, 32.2 * math.sin(a)), (1.2, 2.2, 4.6), 'blu', 4, 6)
    for i in range(5):  # il fondo a petali
        a = TAU * i / 5
        m.tube([(29 * math.cos(a), 4, 29 * math.sin(a)), (31.8 * math.cos(a), 16, 31.8 * math.sin(a)), (32 * math.cos(a), 28, 32 * math.sin(a))], [1.6, 1.9, 0.8], 'plastica2', 5)
    t = pieces('tappo')
    t.turn([(192, 13.4), (192.5, 14.6), (204, 14.4), (206, 13), (206.4, 4)], 'blu', 16)
    for i in range(16):
        a = TAU * i / 16
        t.tube([(14.4 * math.cos(a), 194, 14.4 * math.sin(a)), (14.4 * math.cos(a), 203, 14.4 * math.sin(a))], 0.8, 'blu', 4)


def vino(m, pieces):
    """rosso della casa: una bottiglia riusata, un pezzo di nastro con l'anno a penna, il tappo tagliato col coltello"""
    m.turn([(3, 6), (0, 24), (0.6, 33), (4, 36.5), (12, 37.5), (150, 37.5), (172, 36.5), (190, 31), (205, 22), (216, 16.5), (232, 14.2), (268, 13.4), (270, 15.6), (278, 15.6), (280, 13.6), (290, 13.4), (291, 11)], 'bottiglia', 22)
    for a, w in ((0.9, 1.3), (1.15, 0.7), (-2.2, 1)):  # la luce lungo il vetro
        m.tube([(37.2 * math.cos(a), 18, 37.2 * math.sin(a)), (37.2 * math.cos(a), 150, 37.2 * math.sin(a)), (30 * math.cos(a), 191, 30 * math.sin(a))], [w, w * 1.5, w * 0.5], 'bottiglia2', 5)
    n = 9
    arc = [-0.72 + 1.44 * i / n for i in range(n + 1)]
    lo = [(38.1 * math.cos(a), 84 + 5 * a, 38.1 * math.sin(a)) for a in arc]
    hi = [(38.1 * math.cos(a), 108 + 5 * a, 38.1 * math.sin(a)) for a in arc]
    m.loft([[lo[i], hi[i], tuple(v * f for v, f in zip(hi[i], (0.97, 1, 0.97))), tuple(v * f for v, f in zip(lo[i], (0.97, 1, 0.97)))] for i in range(n + 1)], 'nastro')
    for i, (h, d) in enumerate(((9, 3), (12, 0), (7, 4), (12, -2), (10, 2))):
        a = -0.45 + i * 0.22
        m.tube([(38.4 * math.cos(a), 90 + 5 * a, 38.4 * math.sin(a)), (38.4 * math.cos(a + d * 0.02), 90 + 5 * a + h, 38.4 * math.sin(a + d * 0.02))], 0.9, 'penna', 4)
    rnd = random.Random(8)
    for i in range(6):  # colature e polvere sul collo
        a = rnd.uniform(0, TAU)
        m.egg((13.8 * math.cos(a), 262 - i * 5, 13.8 * math.sin(a)), (1.2, 5 + i, 2), 'vino', 4, 6)
    t = pieces('tappo')
    t.turn([(276, 10.6), (290, 10.8), (299, 11.6), (306, 11.2), (307.5, 8)], 'sughero', 12)
    t.egg((3, 307, 2), (3.4, 1.2, 2.6), 'vino', 4, 7)


SEEDS = [(-34, 58), (-14, 50), (10, 56), (31, 60), (-22, 74), (2, 78), (22, 76), (-9, 97), (12, 96), (1, 114)]


def fetta(m, pieces):
    """una fetta d'anguria: la buccia in basso, la punta in su; a ogni morso se ne va un pezzo"""
    R, c = 148, 150  # l'arco della buccia attorno alla punta
    def edge(r, half=0.58, n=14):
        return [(r * math.sin(-half + 2 * half * i / n), c - r * math.cos(-half + 2 * half * i / n)) for i in range(n + 1)]
    def side(y):  # mezza larghezza della polpa a quell'altezza
        return (c - y) * math.tan(0.58)
    def band(r0, r1, x, mat):
        m.slab(edge(r0) + edge(r1)[::-1], x, mat, 0.9)
    band(R, R - 7, 13, 'buccia')
    band(R - 6.5, R - 15, 12.6, 'bianca')
    for a in range(-5, 6, 2):  # le righe scure sulla buccia
        t = a * 0.1
        m.hull([((R + 0.8) * math.sin(t + dt), c - (R + 0.8) * math.cos(t + dt), 0) and (x, c - (R + e) * math.cos(t + dt), (R + e) * math.sin(t + dt)) for dt in (-0.03, 0.035) for x in (-11, 11) for e in (0.9, -2)], 'buccia2')
    def bitten(y, n, up):  # il bordo a morsi
        w = side(y)
        out = []
        for i in range(n):
            for k in range(5):
                u = (i + k / 5) / n
                out.append((-w + 2 * w * u, y - 7 * math.sin(math.pi * k / 5)))
        return out + [(w, y)]
    def flesh(o, low, high, mat='polpa'):
        o.slab(low + high[::-1], 11.8, mat, 1.1)
    one, two = bitten(66, 3, 1), bitten(98, 2, 1)
    flesh(m, edge(R - 14.6), one)
    flesh(pieces('morso2'), one, two)
    flesh(pieces('morso1'), two, [(-3, c - 4), (3, c - 4)])
    owner = {0: m, 1: pieces('morso2'), 2: pieces('morso1')}
    for z, y in SEEDS:
        o = owner[0 if y < 58 else 1 if y < 88 else 2]
        for s in (-1, 1):
            o.egg((s * 11.8, y, z * 0.9 + s * 3), (1.3, 3.6, 2.1), 'seme', 4, 7)


def acquamelone(m, _):
    """mezza anguria appoggiata sul bancone col taglio verso chi compra"""
    r, seg, n = 118, 28, 9
    tilt = 0.5
    cy = r * 0.9
    def put(u, v, w):  # u lungo l'asse del taglio
        return (u * math.cos(tilt) - v * math.sin(tilt), cy + u * math.sin(tilt) + v * math.cos(tilt), w)
    def dome(rad, mat, lo=0.0, off=0.0):
        rings = []
        for i in range(n + 1):
            a = lo + (math.pi / 2 - lo) * i / n
            rings.append([put(-rad * math.sin(a) + off, rad * max(0.02, math.cos(a)) * math.cos(TAU * j / seg), rad * max(0.02, math.cos(a)) * math.sin(TAU * j / seg)) for j in range(seg)])
        m.loft(rings, mat)
    dome(r, 'buccia')
    def plate(r0, u0, u1, mat):
        m.loft([[put(u, k * math.cos(TAU * j / seg), k * math.sin(TAU * j / seg)) for j in range(seg)] for u, k in ((u0, r0), (u1, r0 - 0.8))], mat)
    plate(r - 5, -2, 0.8, 'bianca')
    plate(r - 14, -2, 1.8, 'polpa')
    plate(r * 0.42, 0, 2.3, 'polpa2')
    for s in range(11):  # le righe: strisce a zig-zag dal taglio al picciolo
        b = TAU * s / 11
        pts = []
        for i in range(8):
            a = 0.03 + i * 0.19
            q = b + (0.05 if i % 2 else -0.05)
            pts.append(put(-(r - 1.6) * math.sin(a), (r - 1.6) * math.cos(a) * math.cos(q), (r - 1.6) * math.cos(a) * math.sin(q)))
        m.tube(pts, [4.4, 5.4, 5, 5.2, 4.4, 4, 3, 1.4], 'buccia2', 6)
    rnd = random.Random(3)
    for i in range(30):
        a, k = TAU * i / 30 + rnd.uniform(-0.1, 0.1), (r * 0.5) + rnd.uniform(0, r * 0.28)
        c = put(2, k * math.cos(a), k * math.sin(a))
        m.egg(c, (1.6, 3.4, 2.6), 'seme', 4, 6)


def scallop(w, y0, y1, bottom=True, top=True):
    """il contorno dentellato di un biscotto, fra due altezze"""
    pts = []
    def run(a, b, wavy):
        d = (b[0] - a[0], b[1] - a[1])
        ln = math.hypot(*d)
        k = max(1, round(ln / 5.4)) if wavy else 1
        for i in range(k * 2 if wavy else 1):
            u = i / (k * 2 if wavy else 1)
            o = 1.7 if wavy and i % 2 else 0
            pts.append((a[0] + d[0] * u + d[1] / ln * o, a[1] + d[1] * u - d[0] / ln * o))
    run((-w, y0), (w, y0), bottom)
    run((w, y0), (w, y1), True)
    run((w, y1), (-w, y1), top)
    run((-w, y1), (-w, y0), True)
    return pts


def biscotto(m, pieces):
    w = 31
    cut = [0, 32, 58, 84]
    def bite(y):
        return [(-w + 2 * w * i / 12, y - (5.5 * abs(math.sin(math.pi * i / 4)) if 0 < i < 12 else 0)) for i in range(13)]
    for i, o in enumerate((m, pieces('morso2'), pieces('morso1'))):
        lo = bite(cut[i]) if i else [(-w, 0), (w, 0)]
        hi = bite(cut[i + 1]) if i < 2 else [(-w, 84), (w, 84)]
        o.slab(lo + hi[::-1], 4, 'biscotto', 0.9)
        o.slab([(z * 1.045, y) for z, y in (scallop(w, cut[i], cut[i + 1] - (0 if i == 2 else 6), i == 0, i == 2))], 3.1, 'forno', 0.5)
        for a in range(4):
            for b in range(6):
                z, y = -19.5 + a * 13, 9 + b * 13.2
                if cut[i] + 1 < y < cut[i + 1] - 6 + (6 if i == 2 else 0):
                    o.both([(z + 1.7 * math.cos(TAU * q / 7), y + 1.7 * math.sin(TAU * q / 7)) for q in range(7)], 4, 'forno', 0.25)
    m.both(K.rect(-24, 24, 13, 18.4, 1, 2), 4, 'biscotto2', 0.5)


def biscotti(m, _):
    """il pacco strappato in cima, coi biscotti che spuntano"""
    rnd = random.Random(6)
    def ring(x, z, y, w=0.0):
        p = K.rect(-z, z, -x, x, 5, 3)
        return [(b + rnd.uniform(-w, w), y + rnd.uniform(-w, w) * 3, a + rnd.uniform(-w, w)) for a, b in p]
    m.loft([ring(20, 31, 0), ring(24, 35, 3), ring(24.6, 35.4, 60, 0.4), ring(24, 35, 126, 0.4), ring(25.4, 36.6, 143, 1.9), ring(23.4, 34.4, 142, 1.6), ring(22, 33, 124), ring(20, 31, 122)], 'pacco')
    m.loft([ring(24.9, 35.8, 34), ring(25.5, 36.3, 35), ring(25.5, 36.3, 96), ring(24.9, 35.8, 97)], 'pacco2')
    m.loft([ring(25.7, 36.5, 49), ring(26, 36.8, 49.6), ring(26, 36.8, 81.4), ring(25.7, 36.5, 82)], 'carta')
    m.both(scallop(13, 53, 78), 26, 'biscotto', 0.9)
    for i in range(5):
        for s in (-1, 1):
            m.both([(s * 23 + (i - 2) * 3.2 - 1, 60), (s * 23 + (i - 2) * 3.2 + 1, 60), (s * 23 + (i - 2) * 3.2 + 1, 67 + (i * 5) % 4), (s * 23 + (i - 2) * 3.2 - 1, 67 + (i * 5) % 4)], 26, 'pacco2', 0.3)
    for i in range(4):  # la fila dei biscotti, uno più alto degli altri
        x = -15 + i * 10
        top = (152, 148, 166, 150)[i]
        m.loft([[(x + e + (y - 110) * 0.03 * (i - 1.5), y, z) for z, y in scallop(29 if q else 28.4, 110, top)] for e, q in ((-3.8, 0), (-3, 1), (3, 1), (3.8, 0))], 'biscotto' if i % 2 else 'biscotto2')
    for i in range(3):
        m.egg((26, 128 - i * 34, -20 + i * 17), (0.8, 7, 9), 'unto', 4, 8)


def salame(m, _):
    """il salame di casa, coricato lungo z: legato con lo spago, la muffa bianca, una punta già tagliata"""
    y0 = 42
    prof = [(-138, 6), (-134, 15), (-124, 27), (-106, 36), (-70, 40), (-20, 41.5), (40, 41), (88, 39.5), (104, 38.5)]
    m.lump([(2 * math.sin(z / 50), y0 + 1.5 * math.cos(z / 40), z, r) for z, r in prof], 'salame', 0.035, 11, 18)
    m.lathe((2, y0, 104), [(-1, 37.6), (1.4, 36.6), (1.6, 0)], 'salame2', 'z', 18)
    rnd = random.Random(5)
    for i in range(22):  # il grasso nella fetta
        a, k = i * 2.4, 6.2 * math.sqrt(i + 0.4)
        w = rnd.uniform(1.8, 3.6)
        m.lathe((2 + k * math.cos(a), y0 + k * math.sin(a), 105), [(0, w), (1.1, w * 0.9), (1.2, 0)], 'grasso', 'z', 6)
    for z, r in ((-108, 36), (-72, 40.4), (-34, 41.8), (4, 42), (42, 41.6), (78, 40.8)):  # lo spago
        cx, cy = 2 * math.sin(z / 50), y0 + 1.5 * math.cos(z / 40)
        m.tube([(cx + r * math.cos(TAU * i / 18), cy + r * math.sin(TAU * i / 18), z) for i in range(18)], 1.7, 'spago', 5, True)
        m.egg((cx, cy + r + 1, z), (3, 2.4, 3.4), 'spago', 4, 6)
    for a in (math.pi / 2, math.pi / 2 + TAU / 3, math.pi / 2 - TAU / 3):
        m.tube([(2 * math.sin(z / 50) + (r + 1) * math.cos(a), y0 + 1.5 * math.cos(z / 40) + (r + 1) * math.sin(a), z) for z, r in prof[1:]], 1.4, 'spago', 5)
    m.tube([(0, y0, -134), (0, y0 + 4, -146), (6, y0 + 3, -164), (2, y0, -176), (-6, y0 - 2, -164), (-1, y0, -146)], 1.8, 'spago', 5)
    for i in range(26):  # la muffa buona
        z, a = rnd.uniform(-118, 96), rnd.uniform(0, TAU)
        r = 40 - max(0, abs(z + 10) - 60) * 0.13
        w = rnd.uniform(4, 10)
        d = K.Vector((math.cos(a), math.sin(a)))
        m.egg((2 * math.sin(z / 50) + (r - 0.6) * d.x, y0 + (r - 0.6) * d.y, z), (1.4 + abs(d.y) * w * 0.55, 1.4 + abs(d.x) * w * 0.55, w), 'muffa', 4, 7)


# ---------------------------------------------------------------- quello che riempie scaffali e banchi (leggero)
def barattolo(m, _):
    m.turn([(0, 40), (0, 43), (3, 44), (6, 42.4), (114, 42.4), (117, 44), (120, 43), (118, 38)], 'latta', 10)
    m.turn([(11, 42), (12.5, 45), (107.5, 45), (109, 42)], 'tinta', 10)
    m.turn([(36, 44), (38.4, 48), (81.6, 48), (84, 44)], 'carta', 10)


def conserva(m, _):
    """una pila di scatolette di pesce"""
    for i in range(3):
        o = (i * 7 % 5 - 2) * 1.6
        m.loft([[(o + x, y, z + o) for z, x in K.rect(-52 + e, 52 - e, -34 + e, 34 - e, 16, 2)] for y, e in ((i * 27, 2), (i * 27 + 2, 0), (i * 27 + 23, 0), (i * 27 + 25.5, 2.5))], 'latta' if i % 2 else 'latta2')
        m.loft([[(o + x, y, z + o) for z, x in K.rect(-47, 47, -29, 29, 13, 2)] for y in (i * 27 + 25, i * 27 + 29)], 'tinta')


def vasetto(m, _):
    """cetrioli sottaceto: il vetro non si vede, si vede quello che c'è dentro"""
    m.turn([(0, 34), (3, 39), (88, 39), (99, 33), (102, 32)], 'sottaceto', 10)
    for i in range(6):
        a = TAU * i / 6 + 0.2
        m.egg((33 * math.cos(a), 44 + (i % 2) * 7, 33 * math.sin(a)), (11, 33, 11), 'tinta2', 4, 6)
    m.turn([(101, 34), (102, 36), (115, 36), (117, 33), (117.4, 5)], 'tinta', 10)
    m.slab([(-22, 30), (22, 30), (22, 66), (-22, 66)], 45, 'carta', 2)


def pacco(m, _):
    """un pacco di pasta o di farina: la carta ripiegata in cima"""
    m.loft([[(x, y, z) for z, x in K.rect(-w, w, -d, d, 4, 1)] for y, w, d in ((0, 58, 32), (3, 62, 36), (170, 62, 35), (192, 60, 20), (204, 59, 5), (216, 59, 4))], 'tinta')
    m.obox((7, 209, 0), (3.4, 9, 59), 'tinta2', rz=0.35)
    m.both(K.rect(-43, 43, 48, 128, 6, 2), 35, 'carta', 5)
    m.both([(-32, 92), (32, 92), (32, 106), (-32, 106)], 39.5, 'tinta2', 4)
    m.both([(-24, 66), (24, 66), (24, 72), (-24, 72)], 39.5, 'tinta2', 4)


def scatola(m, _):
    """tè, zucchero in zollette, fiammiferi: un cartone con la finestra stampata"""
    m.box(-36, 36, 0, 128, -46, 46, 'tinta', 1.6)
    m.box(-40, 40, 26, 84, -50, 50, 'carta')
    m.both([(28 * math.cos(TAU * i / 10), 55 + 20 * math.sin(TAU * i / 10)) for i in range(10)], 40, 'tinta2', 4)
    m.box(-39.5, 39.5, 99, 106, -49.5, 49.5, 'carta')


def bottiglia(m, _):
    m.turn([(0, 32), (3, 35), (150, 35), (178, 26), (200, 13.5), (244, 12.4)], 'tinta', 10)
    m.turn([(243, 15), (246, 15.6), (262, 15), (264, 10)], 'latta2', 8)
    m.turn([(47, 34.5), (48.6, 38.5), (117, 38.5), (119, 34.5)], 'carta', 10)
    m.turn([(69, 38), (70.4, 42), (90, 42), (91.4, 38)], 'tinta2', 10)


def sacchetto(m, _):
    """un chilo di grano saraceno legato con lo spago"""
    m.lump([(0, 0, 0, 50), (0, 5, 0, 66), (0, 40, 0, 74), (0, 92, 0, 70), (0, 132, 0, 48), (0, 154, 0, 19), (0, 166, 0, 18), (0, 190, 0, 34), (0, 192, 0, 20)], 'tinta', 0.05, 7, 11)
    m.tube([(20 * math.cos(TAU * i / 9), 159, 20 * math.sin(TAU * i / 9)) for i in range(9)], 3.4, 'spago', 4, True)
    m.obox((73, 84, 10), (4, 19, 24), 'carta', rz=0.06, rx=0.12)


def mortadella(m, _):
    """mezza mortadella sul fianco, con tre fette cadute davanti"""
    m.lathe((0, 50, 0), [(-86, 20), (-80, 38), (-64, 48), (40, 49)], 'pacco2', 'z', 12)
    m.lathe((0, 50, 40), [(-1, 46), (1.4, 45.5), (1.6, 0)], 'rosa', 'z', 12)
    for i, (x, y) in enumerate(((-18, 64), (14, 72), (22, 40), (-10, 34), (2, 54), (-30, 46))):
        m.lathe((x, y, 41), [(0, 5.5), (4, 5), (4.2, 0)], 'grasso', 'z', 6)
    for i in range(3):
        m.lathe((4 - i * 5, 2 + i * 3.6, 66 + i * 9), [(0, 41), (3.4, 41), (3.6, 0)], 'rosa', 'y', 12)


def formaggio(m, _):
    """una forma gialla con lo spicchio tagliato"""
    n, r, a0 = 14, 82, 0.55
    arc = [(r * math.cos(a0 + (TAU - 2 * a0) * i / n), r * math.sin(a0 + (TAU - 2 * a0) * i / n)) for i in range(n + 1)] + [(0, 0)]
    m.prism(arc, lambda x, z: (x, 0, z), lambda x, z: (x, 72, z), 'forma')
    inn = K.offset(arc, 6)
    m.prism(inn, lambda x, z: (x + 5, 71, z), lambda x, z: (x + 5, 76, z), 'pasta')
    for s in (-1, 1):  # la pasta coi buchi nel taglio
        c, d = math.cos(a0) * r, math.sin(a0) * r * s
        for k, y, w in ((0.35, 26, 6), (0.62, 48, 8), (0.76, 20, 5)):
            m.egg((c * k, y, d * k), (w * 0.7, w, w * 0.7), 'pasta', 4, 7)
    m.hull([(102 + x * 0.9, y, z * 0.9 + 8) for x, z in ((-52, 0), (12, -30), (22, 0), (12, 30)) for y in (0, 66)], 'pasta')


def salsicce(m, _):
    """una fila di salsicce arrotolata"""
    for i in range(7):
        a = i * TAU / 6 if i < 6 else 0.4
        r = 58 if i < 6 else 26
        y = 17 if i < 6 else 40
        d = 0.52 if i < 6 else 1
        m.lump([(r * math.cos(a + k), y + 2 * math.sin(k * 9), r * math.sin(a + k), w) for k, w in ((-d, 4), (-d * 0.8, 13), (0, 17), (d * 0.8, 13), (d, 4))], 'salame2' if i % 2 else 'rosa', 0.05, i, 8)


def pollo(m, _):
    """un pollo spennato, zampe in su"""
    m.lump([(-88, 46, 0, 10), (-78, 48, 0, 34), (-46, 50, 0, 52), (0, 52, 0, 56), (40, 48, 0, 44), (66, 44, 0, 20), (72, 44, 0, 6)], 'pelle', 0.04, 3, 11)
    for s in (-1, 1):
        m.lump([(28, 50, s * 40, 24), (4, 72, s * 47, 23), (-14, 92, s * 42, 13), (-24, 106, s * 32, 7), (-30, 114, s * 26, 8)], 'pelle2', 0.05, 4, 8)
        m.lump([(-40, 60, s * 46, 14), (-14, 40, s * 62, 13), (-46, 28, s * 64, 9), (-52, 28, s * 60, 5)], 'pelle2', 0.05, 5, 7)
    m.lump([(62, 44, 0, 15), (88, 34, 8, 11), (104, 22, 20, 9), (108, 18, 24, 4)], 'pelle2', 0.06, 6, 7)


def pesci(m, _):
    """tre pesci di fiume in fila su una foglia di carta"""
    m.box(-80, 80, 0, 3, -88, 88, 'carta')
    for i in range(3):
        z = -54 + i * 54
        m.lump([(76, 17, z, 5), (66, 18, z, 14), (34, 19, z, 21), (-12, 18, z, 19), (-48, 15, z, 9), (-62, 14, z, 6)], 'pesce', 0.03, i, 8)
        m.hull([(-58, 14, z), (-60, 17, z), (-86, 12, z - 20), (-84, 16, z + 20), (-76, 13, z)], 'pesce2')
        m.lump([(50, 29, z, 8), (20, 32, z, 9), (-20, 28, z, 8), (-44, 19, z, 5)], 'pesce2', 0.05, i, 6)
        m.egg((62, 28, z + 4), (4, 2.4, 4), 'bianco', 4, 6)


BUY = (alette, ala, acqua, acquamelone, fetta, vino, biscotti, biscotto, salame)
SHELF = (barattolo, conserva, vasetto, pacco, scatola, bottiglia, sacchetto, mortadella, formaggio, salsicce, pollo, pesci)


def run(base):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    for row, (kind, list_) in enumerate((('spesa', BUY), ('scorta', SHELF))):
        for i, f in enumerate(list_):
            r = bpy.data.objects.new(f'{kind}-{f.__name__}-radice', None)
            bpy.context.scene.collection.objects.link(r)
            bpy.context.view_layer.update()
            m, parts = Mm(), {}
            f(m, lambda n: parts.setdefault(n, Mm()))
            tris = 0
            for tag, o in [(None, m), *parts.items()]:
                up = K.pivot(f'pezzo_{tag}', r) if tag else r
                for x in K.finish(o.obj(), up, 45 if kind == 'spesa' else 50, {'colore': 'colore_tinta', 'clay': 'roba'}):
                    x.data.validate()
                    tris += sum(len(p.vertices) - 2 for p in x.data.polygons)
            print('MODELLO', kind, f.__name__, tris, 'triangoli', *parts)
            bpy.context.view_layer.update()
            os.makedirs(os.path.join(base, kind), exist_ok=True)
            K.export(r.name, os.path.join(base, kind, f'{kind}-{f.__name__}.glb'))
            r.location = (row * 0.6, -i * 0.3, 0)
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(HERE, 'spesa.blend'))


if '--' in sys.argv:
    run(os.path.abspath(sys.argv[sys.argv.index('--') + 1]))
