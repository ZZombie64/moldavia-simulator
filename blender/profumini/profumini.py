# I profumini dello specchietto (Phil, 27 dicembre: «troppo cartoon» quelli di prima): oggetti veri da bancarella, vecchi e un po'
# scoloriti, senza faccine. Uno per variante (shared/src/fresheners.ts).
# Senza finestra: blender -b --factory-startup --python blender/profumini/profumini.py -- <cartella blender>
# Origine dove si lega il laccetto, davanti +x, l'oggetto pende fino a -165 mm.
# Misure in millimetri: x spessore, y in su, z a destra. Gli attrezzi (M, finish…) sono quelli della berlina.
import importlib.util
import math
import os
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
    'spago': (0.6, 0.55, 0.44),
    'abete': (0.13, 0.3, 0.19), 'abete2': (0.17, 0.36, 0.23), 'carta': (0.74, 0.7, 0.58), 'inchiostro': (0.12, 0.13, 0.13),
    'legno': (0.36, 0.22, 0.13), 'legno2': (0.27, 0.16, 0.09), 'legno3': (0.45, 0.29, 0.17),
    'crosta': (0.62, 0.41, 0.2), 'crosta2': (0.72, 0.51, 0.28), 'forno': (0.4, 0.23, 0.1),
    'dorso': (0.27, 0.26, 0.22), 'fianco': (0.52, 0.47, 0.35), 'pancia': (0.66, 0.59, 0.42), 'pinna': (0.38, 0.3, 0.19),
    'guscio': (0.13, 0.13, 0.14), 'finestra': (0.05, 0.05, 0.055), 'etichetta': (0.76, 0.72, 0.6), 'striscia': (0.6, 0.2, 0.15),
    'mozzo': (0.7, 0.69, 0.64), 'nastro': (0.2, 0.13, 0.09), 'penna': (0.13, 0.18, 0.4),
    'latta': (0.55, 0.55, 0.52), 'latta2': (0.42, 0.42, 0.4), 'oro': (0.55, 0.43, 0.2), 'sarda': (0.5, 0.53, 0.54), 'sarda2': (0.27, 0.32, 0.36), 'olio': (0.42, 0.33, 0.12),
    'gomma': (0.75, 0.59, 0.17), 'gomma2': (0.66, 0.5, 0.13), 'becco': (0.66, 0.3, 0.12),
    'ottone': (0.58, 0.43, 0.17), 'ottone2': (0.4, 0.28, 0.1), 'ottone3': (0.68, 0.54, 0.27), 'nero': (0.07, 0.065, 0.06), 'ceramica': (0.74, 0.7, 0.62), 'fiore': (0.55, 0.18, 0.15),
    'smalto': (0.7, 0.66, 0.55), 'smalto2': (0.58, 0.53, 0.42), 'ghisa': (0.17, 0.16, 0.155), 'ruggine': (0.37, 0.19, 0.1),
    'panno': (0.37, 0.4, 0.31), 'panno2': (0.3, 0.33, 0.25), 'cuoio': (0.31, 0.18, 0.1), 'pelle': (0.74, 0.55, 0.43), 'capelli': (0.56, 0.64, 0.56), 'capelli2': (0.45, 0.53, 0.46), 'fodera': (0.6, 0.32, 0.14),
}
K.PAL.clear()
K.NAMES.clear()
for _n, _c in COL.items():
    K.PAL[_n] = ('clay', _c)
    K.NAMES.append(_n)


class Mm(K.M):
    """in millimetri; dz sposta di lato quello che si aggiunge"""

    dz = 0

    def add(self, verts, faces, mat, closed=True):
        return super().add([(v[0] / 1000, v[1] / 1000, (v[2] + self.dz) / 1000) for v in verts], faces, mat, closed)

    def flat(self, poly, x, mat, q=0.4):
        """una sagoma (z, y) spessa due volte x, con lo spigolo appena smussato, uguale davanti e dietro"""
        inn = K.offset(poly, q)
        self.loft([[(-x, y, z) for z, y in inn], [(-x + q, y, z) for z, y in poly], [(x - q, y, z) for z, y in poly], [(x, y, z) for z, y in inn]], mat)

    def both(self, poly, x, mat, h=0.35):
        """una stampa in rilievo su tutte e due le facce"""
        for s in (-1, 1):
            self.prism(poly, lambda z, y: (s * (x - 0.3), y, s * z), lambda z, y: (s * (x + h), y, s * z), mat)

    def egg(self, c, r, mat, n=8, seg=16, rz=0.0):
        """uovo: centro e tre raggi; rz lo inclina avanti"""
        rings = []
        for i in range(n + 1):
            a = -math.pi / 2 + math.pi * i / n
            k = max(0.02, math.cos(a))
            ring = []
            for j in range(seg):
                b = TAU * j / seg
                x, y, z = r[0] * k * math.cos(b), r[1] * math.sin(a), r[2] * k * math.sin(b)
                ring.append((c[0] + x * math.cos(rz) - y * math.sin(rz), c[1] + x * math.sin(rz) + y * math.cos(rz), c[2] + z))
            rings.append(ring)
        self.loft(rings, mat)

    def stack(self, secs, mat, seg=16):
        """corpo a sezioni orizzontali: (y, x, z, raggio x, raggio z)"""
        self.loft([[(x + rx * math.cos(TAU * j / seg), y, z + rz * math.sin(TAU * j / seg)) for j in range(seg)] for y, x, z, rx, rz in secs], mat)


def disc(z, y, r, n=20):
    return [(z + r * math.cos(TAU * i / n), y + r * math.sin(TAU * i / n)) for i in range(n)]


def alberello(m):
    """un abete di cartone fustellato, a cinque palchi, con la fascia stampata"""
    half = [(0, -64), (4, -70), (11, -81), (7, -80), (18, -96), (11, -94), (25, -112), (16, -109), (32, -129), (20, -126), (37, -146), (5, -142), (5, -162)]
    poly = [(z, y) for z, y in half] + [(-z, y) for z, y in half[:0:-1]]
    poly = poly[::-1]
    m.flat(poly, 1.3, 'abete')
    for y, w in ((-84, 5), (-99, 9), (-115, 13)):  # i rami, stampati più chiari
        m.both([(-w, y - 5), (0, y), (w, y - 5), (w, y - 6.6), (0, y - 2.4), (-w, y - 6.6)], 1.3, 'abete2', 0.2)
    m.both(K.rect(-22, 22, -139, -128, 1.5, 3), 1.3, 'carta')
    for i, w in enumerate((3, 5, 3, 4, 5, 3)):  # la scritta, che da lontano non si legge
        z = -17 + i * 6
        m.both(K.rect(z, z + w, -135.5 + (i % 2), -131.5), 1.6, 'inchiostro', 0.25)
    m.both(K.rect(-3, 3, -159, -149), 1.3, 'legno')


def gatto(m):
    """un gatto seduto, intagliato nel legno col coltello"""
    m.stack([(-163, 0, 0, 17, 18), (-160, 0, 0, 19, 20), (-148, 0, 0, 18, 19), (-132, 0, 0, 14, 15), (-116, 2, 0, 10.5, 11), (-106, 3, 0, 8.5, 9), (-102, 3, 0, 7, 8)], 'legno', 9)
    m.egg((5, -95, 0), (12, 10, 12), 'legno', 6, 9)
    m.egg((14, -98, 0), (6, 4.6, 6), 'legno3', 5, 8)
    for s in (-1, 1):
        m.hull([(0, -88, s * 2), (8, -88, s * 4), (1, -90, s * 11), (7, -91, s * 10), (3, -76, s * 9)], 'legno')
        m.tube([(9, -112, s * 6), (14, -135, s * 6.5), (15, -158, s * 7)], [4.5, 3.6, 3.8], 'legno', 7)
        m.egg((18, -160.5, s * 7), (6, 3, 4.6), 'legno3', 5, 8)
        m.tube([(14.6, -91, s * 7.6), (16.8, -92, s * 4.4), (17, -93.6, s * 2.8)], 0.9, 'legno2', 5)
    m.egg((20, -96.4, 0), (1.2, 1.2, 2), 'legno2', 4, 6)
    m.tube([(-14, -158, 4), (-8, -160, 20), (8, -160.5, 23), (17, -160.5, 17)], [4, 4, 3.6, 2.4], 'legno2', 7)
    for i in range(4):  # i colpi di sgorbia sul petto
        m.tube([(15.2 - i * 0.2, -120 - i * 6, -3.5), (16.2, -122.4 - i * 6, 0), (15.2 - i * 0.2, -120 - i * 6, 3.5)], 0.6, 'legno2', 4)
    m.lathe((2, -82, 0), [(0, 1.6), (4, 1.6)], 'ottone', 'y', 8)


def biscotto(m):
    """un biscotto secco da latte: bordo dentellato, buchi in fila, i bordi più cotti"""
    w, h, y0 = 30, 41, -120
    pts = []
    for a, b, n in (((-w, -h), (w, -h), 11), ((w, -h), (w, h), 15), ((w, h), (-w, h), 11), ((-w, h), (-w, -h), 15)):
        d = (b[0] - a[0], b[1] - a[1])
        ln = math.hypot(*d)
        nx, ny = d[1] / ln, -d[0] / ln
        for i in range(n * 2):
            k = i / (n * 2)
            o = 1.7 if i % 2 else 0
            pts.append((a[0] + d[0] * k + nx * o, y0 + a[1] + d[1] * k + ny * o))
    m.flat(pts, 3.4, 'forno', 0.9)
    m.both(K.rect(-w + 1.6, w - 1.6, y0 - h + 1.6, y0 + h - 1.6, 3, 3), 3.4, 'crosta', 0.4)
    m.both(K.rect(-w + 6, w - 6, y0 - h + 6, y0 + h - 6, 2, 3), 3.7, 'crosta2', 0.5)
    for i in range(4):
        for j in range(6):
            m.both(disc(-16.5 + i * 11, y0 - 28.5 + j * 11.4, 1.5, 8), 4.1, 'forno', 0.25)


def pesce(m):
    """un pesciolino salato e secco, di quelli da birra: appeso per la testa"""
    # (y, mezzo spessore, davanti, dietro) — il ventre guarda a destra
    S = [(-66, 1.6, 2, -3), (-70, 3.2, 6, -6), (-78, 4.6, 10, -9), (-88, 5, 14, -11), (-100, 4.6, 16, -12), (-114, 3.8, 13, -10), (-128, 2.8, 8, -7), (-140, 1.8, 4, -4.5), (-147, 1.5, 3.4, -3.8)]
    def body(a, b, mat, fat=1.0):
        rings = []
        for y, t, f, k in S:
            lo, hi = k + (f - k) * a, k + (f - k) * b
            c, r = (lo + hi) / 2, (hi - lo) / 2
            rings.append([(t * fat * math.sin(TAU * j / 14) * (1 - 0.25 * abs(math.cos(TAU * j / 14))), y, c + r * math.cos(TAU * j / 14)) for j in range(14)])
        m.loft(rings, mat)
    body(0, 1, 'fianco')
    body(0, 0.42, 'dorso', 0.93)
    body(0.62, 0.985, 'pancia', 0.94)
    tail = [(-3, -145), (3, -145), (15, -164), (5, -157), (0, -155), (-5, -158), (-14, -165)]
    m.flat(tail, 0.7, 'pinna', 0.2)
    m.flat([(-11, -92), (-20, -99), (-18, -112), (-10, -116)], 0.6, 'pinna', 0.2)
    m.flat([(12, -118), (19, -126), (8, -130)], 0.6, 'pinna', 0.2)
    for s in (-1, 1):
        m.hull([(s * 4.6, -90, 4), (s * 5.4, -90, 8), (s * 6.6, -103, 5), (s * 6.2, -101, 10)], 'pinna')
        m.lathe((s * 4.1, -77, 1), [(-0.8, 2.7), (0.8, 2.5), (0.9, 0)] if s > 0 else [(0.8, 2.7), (-0.8, 2.5), (-0.9, 0)], 'pancia', 'x', 12)
        m.lathe((s * 4.9, -77, 1), [(-0.5, 1.5), (0.4, 1.4), (0.5, 0)] if s > 0 else [(0.5, 1.5), (-0.4, 1.4), (-0.5, 0)], 'nero', 'x', 10)
        m.tube([(s * 3.4, -84, -8), (s * 5.2, -88, -1), (s * 4.7, -84, 9)], 0.5, 'dorso', 5)  # la branchia
        for i in range(5):  # le costole che si vedono sotto la pelle secca
            y = -94 - i * 7
            k = 1 - i * 0.14
            m.tube([(s * 4.75 * k, y, -4 * k), (s * 4.7 * k, y - 3, 4 * k), (s * 3.2 * k, y - 4, 10 * k)], 0.45, 'pinna', 4)


def cassetta(m):
    """una C-60 vera, in piccolo: guscio, etichetta scritta a penna, finestrella e rocchetti"""
    y = -118
    m.flat(K.rect(-40, 40, y - 25, y + 25, 2.5, 3), 4, 'guscio', 0.6)
    m.both([(-27, y - 25), (27, y - 25), (24, y - 14), (-24, y - 14)], 4, 'guscio', 1.1)
    m.both(K.rect(-35, 35, y - 12, y + 21, 2, 3), 4, 'etichetta', 0.3)
    m.both(K.rect(-35, 35, y - 12, y - 7.5), 4.3, 'striscia', 0.12)
    for k, (a, b) in enumerate(((-29, 24), (-29, 12))):
        m.both(K.rect(a, b, y + 13.4 - k * 5, y + 14 - k * 5), 4.3, 'guscio', 0.1)
    for i in range(9):
        z = -27 + i * 4.6
        m.both([(z, y + 14.6), (z + 1, y + 14.6), (z + 3, y + 17.6 + (i % 3)), (z + 2, y + 17.6 + (i % 3))], 4.3, 'penna', 0.15)
    m.both(K.rect(-21, 21, y - 6, y + 6, 5.5, 5), 4.3, 'guscio', 0.25)
    m.both(K.rect(-9, 9, y - 4, y + 4, 1, 3), 4.5, 'finestra', 0.2)
    m.both(disc(-9, y, 3.6, 12)[3:10], 4.65, 'nastro', 0.15)
    for s in (-1, 1):
        m.both(disc(s * 14, y, 4.6), 4.5, 'mozzo', 0.3)
        m.both(disc(s * 14, y, 3), 4.8, 'finestra', 0.1)
        for i in range(6):
            a = TAU * i / 6
            c, d = math.cos(a), math.sin(a)
            m.both([(s * 14 + c * r - d * e, y + d * r + c * e) for r, e in ((1.7, -0.4), (3.1, -0.5), (3.1, 0.5), (1.7, 0.4))], 4.8, 'mozzo', 0.3)
        for v in (-1, 1):
            m.both(disc(s * 37, y + v * 22, 1.3, 8), 4, 'latta2', 0.2)
        m.both(disc(s * 17, y - 20, 1.7, 10), 5.1, 'finestra', 0.1)


def sardine(m):
    """una scatoletta aperta: il coperchio arrotolato sulla chiavetta, le sarde nell'olio"""
    y = -122
    tin = K.rect(-41, 41, y - 27, y + 27, 15, 7)
    m.loft([[(-7, b, a) for a, b in K.offset(tin, 2)], [(-6, b, a) for a, b in tin], [(6, b, a) for a, b in tin], [(6.6, b, a) for a, b in K.offset(tin, 0.6)], [(6, b, a) for a, b in K.offset(tin, 2)], [(3, b, a) for a, b in K.offset(tin, 2.4)]], 'latta')
    m.prism(K.offset(tin, 2.2), lambda z, v: (2, v, z), lambda z, v: (3.4, v, z), 'olio')
    m.prism(K.offset(tin, 5), lambda z, v: (-7.4, v, z), lambda z, v: (-6.8, v, z), 'oro')
    m.frame(tin, lambda z, v, h: (4.6 + h * 1.2, v, z), -0.9, 0, 1.6, 'latta2')
    for i in range(5):  # senza testa, come si mettono
        v = y - 16.5 + i * 7.6
        s = 1 if i % 2 else -1
        rings, back = [], []
        for u, r in ((-34, 1.4), (-31, 2.8), (-20, 4), (-4, 4.2), (14, 3.6), (26, 2.4), (32, 1.2)):
            rings.append([(4.6 + r * 0.75 * math.cos(TAU * j / 10), v + r * math.sin(TAU * j / 10), s * u) for j in range(10)])
            back.append([(4.9 + r * 0.72 * math.cos(TAU * j / 10), v + r * 0.45 + r * 0.5 * math.sin(TAU * j / 10), s * u * 0.97) for j in range(10)])
        m.loft(rings, 'sarda')
        m.loft(back, 'sarda2')
        m.hull([(4, v, s * 30), (5.4, v, s * 30), (4.6, v + 3.4, s * 36), (4.6, v - 3.4, s * 36)], 'sarda2')
    # la linguetta di latta fino al rotolo, che sta in alto con la chiavetta infilata
    m.hull([(6, y + 21, -26), (6, y + 21, 26), (9, y + 29, -26), (9, y + 29, 26), (7, y + 21, -26), (7, y + 21, 26), (10, y + 28, -26), (10, y + 28, 26)], 'oro')
    m.tube([(9, y + 31, -27), (9, y + 31, 27)], 4.6, 'oro', 14)
    m.tube([(9, y + 31, -28), (9, y + 31, 28)], 2.6, 'latta2', 10)
    m.tube([(9, y + 31, 27), (9, y + 31, 36), (9, y + 36, 40), (9, y + 31, 45), (9, y + 26, 40), (9, y + 31, 36)], 1.1, 'latta', 6)


def papera(m):
    """la papera di gomma del bagno: scolorita, coi segni dello stampo"""
    m.dz = 3
    # appesa per un buco dietro il collo. Di profilo: guarda a sinistra, così dal posto di guida si riconosce
    rings = []
    for z, y, r, w in ((-31, -132, 3, 4), (-27, -136, 13, 13), (-15, -139, 21, 20), (2, -140, 23, 22), (18, -137, 19, 18), (29, -130, 11, 11), (36, -121, 4.5, 5), (39, -116, 1.2, 2)):
        rings.append([(w * math.cos(TAU * j / 18), max(-162, y + r * math.sin(TAU * j / 18)), z) for j in range(18)])
    m.loft(rings, 'gomma')
    m.stack([(-126, 0, -17, 11, 12), (-117, 0, -17, 12, 13), (-108, 0, -18, 16, 16.5), (-98, 0, -18, 17.5, 18), (-88, 0, -18, 15.5, 16), (-81, 0, -17.5, 9.5, 10), (-78.5, 0, -17, 3, 3)], 'gomma', 18)
    m.loft([[(w * math.cos(TAU * j / 12), y + h * math.sin(TAU * j / 12), z) for j in range(12)] for z, y, w, h in ((-32, -99, 8, 4), (-38, -99.5, 9, 3.2), (-45, -99, 7.5, 2), (-49, -98, 3, 0.8))], 'becco')
    m.tube([(-8, -99.6, -38), (-7.4, -99.2, -45), (0, -98.6, -49.2), (7.4, -99.2, -45), (8, -99.6, -38)], 0.5, 'nero', 4)
    for s in (-1, 1):
        m.egg((s * 13.4, -92, -27), (2, 3, 2.4), 'nero', 6, 10)
        m.loft([[(s * (18 + d * math.sin(math.pi * i / 6)), -136 + v * 0.7 + i * 1.7, -10 + i * 6 + 0) for v, d in ((-7, 1), (-3, 4), (3, 4), (7, 1), (0, -4))] for i in range(6)], 'gomma2')
    m.tube([(0, -78.2, -17), (0, -80.5, -8), (0, -90, -0.2), (0, -106, -1.6), (0, -114, -4.4)], 0.45, 'gomma2', 4)  # la giunta
    m.dz = 0


def luna(m):
    """una mezzaluna d'ottone sbalzata, annerita negli angoli"""
    y, R = -121, 37
    t = 0.42  # un po' inclinata, come pende
    rot = lambda z, v: (z * math.cos(t) - v * math.sin(t), y + z * math.sin(t) + v * math.cos(t))
    a0, d = 0.62, 15.5
    b0 = math.atan2(R * math.sin(a0), R * math.cos(a0) - d)
    r = R * math.sin(a0) / math.sin(b0)
    def falce(inset, x0, x1, mat):  # a fette, da punta a punta
        rings = []
        for i in range(41):
            k = i / 40
            a, b = a0 + (TAU - 2 * a0) * k, b0 + (TAU - 2 * b0) * k
            o, n = (R * math.cos(a), R * math.sin(a)), (d + r * math.cos(b), r * math.sin(b))
            w = math.hypot(o[0] - n[0], o[1] - n[1])
            f = min(0.42, inset / max(w, 0.1))
            mix = lambda e: rot(o[0] + (n[0] - o[0]) * e, o[1] + (n[1] - o[1]) * e)
            p, q = mix(f), mix(1 - f)
            p2, q2 = mix(min(0.45, f + 0.03)), mix(max(0.55, 1 - f - 0.03))
            rings.append([(x0, p[1], p[0]), (x0, q[1], q[0]), (x1, q2[1], q2[0]), (x1, p2[1], p2[0])])
        m.loft(rings, mat)
    falce(0, 0, 2.2, 'ottone2')
    falce(0, 0, -2.2, 'ottone2')
    for s in (-1, 1):
        falce(2.6, s * 2, s * 3.3, 'ottone')
    for i in range(9):  # una fila di punzonature
        a = 1.45 + (TAU - 2.9) * i / 8
        z, v = rot(28.5 * math.cos(a) - 1.5, 28.5 * math.sin(a))
        for s in (-1, 1):  # non both(): dietro la falce non è specchiata
            m.lathe((s * 3.1, v, z), [(0, 1.5), (s * 0.7, 1), (s * 0.8, 0)], 'ottone3', 'x', 8)
    m.tube([(0, y + 36 + 4 * math.cos(TAU * i / 12), 4 * math.sin(TAU * i / 12)) for i in range(12)], 0.9, 'ottone', 6, closed=True)


def samovar(m):
    """il samovar di casa, in ottone: piede, corpo, manici, rubinetto e teiera sopra"""
    L = lambda y0, prof, mat, n=22: m.lathe((0, y0, 0), prof, mat, 'y', n)
    m.box(-14, 14, -165, -161, -14, 14, 'ottone2', 0.8)
    L(-161, [(0, 12), (2, 12), (4, 7.5), (8, 6), (11, 9), (13, 15)], 'ottone')
    L(-148, [(0, 14), (4, 20), (12, 24), (24, 26), (33, 24.5), (39, 20), (42, 19)], 'ottone')
    L(-124.6, [(-1.2, 25.8), (0, 27), (1.2, 25.8)], 'ottone3')
    L(-110, [(0, 21), (1.8, 23), (3.4, 21), (6, 14), (8, 11)], 'ottone3')
    L(-102, [(0, 9), (7, 9), (8, 11.5), (10, 11.5), (10.2, 0)], 'ottone2')
    for i in range(12):  # le baccellature
        a = TAU * i / 12
        m.tube([(math.cos(a) * r, y, math.sin(a) * r) for y, r in ((-145, 18), (-138, 22.6), (-129, 25.2))], 0.8, 'ottone3', 4)
    L(-92, [(0, 7), (2, 11), (7, 12.5), (11, 10), (13, 5)], 'ceramica', 18)
    L(-79, [(0, 5.6), (1.5, 5), (2.6, 1.8), (5, 1.8), (6, 0.2)], 'fiore', 12)
    m.tube([(0, -88, 11), (0, -85, 17), (0, -80.6, 19)], [2.4, 1.7, 1.3], 'ceramica', 8)
    m.tube([(0, -81.6, -10), (0, -81, -17), (0, -87, -18), (0, -89, -11)], 1.1, 'ceramica', 6)
    for s in (-1, 1):
        m.tube([(0, -113, s * 22), (0, -110, s * 30), (0, -117, s * 34), (0, -127, s * 32), (0, -129, s * 25)], 1.3, 'ottone', 7)
        m.tube([(0, -114, s * 33.4), (0, -121, s * 34)], 2.6, 'legno2', 9)
    m.tube([(20, -141, 0), (31, -141, 0), (34, -143, 0), (34, -148, 0)], [2.6, 2.2, 2.2, 1.7], 'ottone3', 8)
    m.tube([(29, -140, 0), (29, -134, 0)], 1.2, 'ottone', 6)
    m.tube([(29, -133.6, -4), (29, -133.6, 4)], 1.5, 'legno2', 7)


def capitana(m):
    """Căpitana Zamă in divisa, una statuina di gomma dipinta da portachiavi"""
    for s in (-1, 1):
        m.stack([(-165, 2.5, s * 5.2, 6.4, 3.8), (-162, 2, s * 5.2, 6, 3.6), (-159, 0, s * 5.2, 3.8, 3.4), (-147, 0, s * 5, 4, 3.8), (-145, 0, s * 5, 4.3, 4.1)], 'nero', 12)
        m.stack([(-146, 0, s * 5, 3.8, 3.6), (-138, 0, s * 5.8, 5.6, 5.6), (-129, 0, s * 4.6, 6, 5.6)], 'panno2', 12)
    m.stack([(-134, 0, 0, 8.4, 12.2), (-126, 0, 0, 6.8, 9.6), (-122, 0, 0, 6.2, 8.8), (-113, 0, 0, 7.4, 10.4), (-107, 0, 0, 6.4, 11), (-104, 0, 0, 3.6, 5)], 'panno', 16)
    m.stack([(-124.4, 0, 0, 7.2, 9.9), (-121, 0, 0, 7, 9.6)], 'cuoio', 16)
    m.box(6.6, 7.8, -124.6, -120.8, -2, 2, 'ottone', 0.4)
    m.tube([(5.6, -106, -7.4), (7.9, -113, -1.6), (7.3, -122, 6.2)], 0.9, 'cuoio', 6)
    m.hull([(5, -104, -2.6), (5, -104, 2.6), (7.7, -112, 0), (3, -104, 0)], 'nero')
    for i, c in enumerate(('fiore', 'ottone', 'penna')):
        m.egg((7.4, -112.6, 3.4 + i * 2.1), (0.7, 1, 1), c, 4, 6)
    # la mantella, aperta davanti
    prof = [(-104, 5, 6.4), (-107, 8, 12.6), (-120, 10, 15.4), (-138, 12, 18.6)]
    arc = [math.pi * (0.42 + 1.16 * i / 14) for i in range(15)]
    m.loft([[(math.cos(a) * rx, y, math.sin(a) * rz) for a in arc] + [(math.cos(a) * (rx - 1), y, math.sin(a) * (rz - 1)) for a in arc[::-1]] for y, rx, rz in prof], 'nero')
    m.loft([[(math.cos(a) * (rx - 1), y + 0.3, math.sin(a) * (rz - 1)) for a in arc] + [(math.cos(a) * (rx - 1.5), y + 0.3, math.sin(a) * (rz - 1.5)) for a in arc[::-1]] for y, rx, rz in prof], 'fodera')
    # braccia: una sul fianco, l'altra alza il mestolo
    m.tube([(1, -107, 10), (3, -114, 15.6), (6.4, -121, 10)], [3.2, 2.9, 2.5], 'panno', 9)
    m.egg((7, -122, 9.4), (2.4, 2.4, 2.2), 'nero', 5, 8)
    m.tube([(1, -107, -10), (5, -112, -16), (8, -102, -18.6)], [3.2, 2.9, 2.5], 'panno', 9)
    m.egg((8.6, -99.6, -18.8), (2.4, 2.6, 2.4), 'nero', 5, 8)
    m.tube([(8.6, -106, -18.6), (8.6, -84, -19.4)], 0.75, 'latta', 6)
    m.lathe((8.6, -84, -19.6), [(0, 1.6), (1.4, 3.6), (3.4, 4.4), (3.6, 3.7), (1.8, 0)], 'latta', 'y', 12)
    # testa, capelli, berretto
    m.tube([(0.4, -106, 0), (0.6, -100, 0)], 2.7, 'pelle', 9)
    m.egg((1.6, -94, 0), (8, 9, 7.6), 'pelle', 10, 16)
    m.egg((-1.2, -91.6, 0), (8.8, 8.8, 8.8), 'capelli', 9, 16)
    m.egg((2.2, -87.4, 0), (8.2, 4.2, 8.2), 'capelli', 8, 16)
    for z, x in ((-5, 7.4), (-1.8, 9.2), (1.8, 9.2), (5, 7.4)):
        m.hull([(x - 2, -88, z - 1.9), (x - 2, -88, z + 1.9), (x + 1, -88.6, z - 1.6), (x + 1, -88.6, z + 1.6), (x + 1, -93, z + 0.4), (x - 0.6, -92.6, z)], 'capelli')
    for s in (-1, 1):
        for i in range(8):  # il boccolo: anelli inclinati, sempre più stretti
            k = i / 7
            m.egg((-0.5 + k * 1.5, -91 - i * 3.4, s * (11 + math.sin(k * 3.1) * 3)), (4.3 * (1 - k * 0.72), 2.5, 4.3 * (1 - k * 0.72)), 'capelli' if i % 2 else 'capelli2', 5, 10)
        m.hull([(0, -89, s * 8.6), (1.6, -85.4, s * 13.4), (1.6, -91.6, s * 13.4), (-1.6, -88.6, s * 13)], 'nero')
        m.egg((9, -94.6, s * 3.1), (0.75, 1.5, 1.1), 'nero', 5, 8)
        m.tube([(9.2, -92.2, s * 1.8), (8.9, -91.8, s * 4.8)], 0.3, 'capelli2', 4)
    m.tube([(9.1, -98.6, -1.3), (9.3, -99, 0), (9.1, -98.6, 1.3)], 0.3, 'fiore', 4)
    m.stack([(-86.6, 0.4, 0, 9, 8.9), (-83.4, 0.4, 0, 9, 8.9)], 'nero', 18)
    m.stack([(-83.6, 0.4, 0, 9, 9), (-80, 0.6, 0, 11.6, 11.8), (-77.6, 1, 0, 10.6, 10.8), (-76.6, 1, 0, 6, 6)], 'panno', 18)
    m.hull([(8, -86, -6.4), (8, -86, 6.4), (8, -85, -6.4), (8, -85, 6.4), (13.4, -88.4, -3), (13.4, -88.4, 3), (13.4, -87.8, -3), (13.4, -87.8, 3)], 'nero')
    m.lathe((11, -80.8, 0), [(-2, 2), (0.4, 1.9), (0.6, 0)], 'ottone', 'x', 10)
    m.tube([(1, -73.4 + 1.8 * math.cos(TAU * i / 10), 1.8 * math.sin(TAU * i / 10)) for i in range(10)], 0.6, 'latta', 5, closed=True)
    m.tube([(1, -77, 0), (1, -75, 0)], 0.9, 'latta', 6)


def calorifero(m):
    """il termosifone di ghisa sotto la finestra, in piccolo: cinque elementi, lo smalto scrostato e la valvola"""
    n, step, y0, y1 = 5, 14.4, -158, -88
    for i in range(n):
        z = (i - (n - 1) / 2) * step
        # ogni elemento è un anello: due colonne, una davanti e una dietro, che si chiudono tonde in alto e in basso
        giro = [(5.6 * math.cos(a), y1 - 7 + 6 * math.sin(a), z) for a in [math.pi * k / 6 for k in range(7)]]
        giro += [(-5.6, (y0 + y1) / 2, z)] + [(-5.6 * math.cos(a), y0 + 7 - 6 * math.sin(a), z) for a in [math.pi * k / 6 for k in range(7)]] + [(5.6, (y0 + y1) / 2, z)]
        m.tube(giro, [5.2] * 7 + [4.7] + [5.2] * 7 + [4.7], 'smalto', 12, closed=True)
        m.tube([(0, y1 - 14, z), (0, y0 + 14, z)], 2.2, 'smalto2', 6)
        if i % (n - 1) == 0:  # i piedini sotto il primo e l'ultimo
            for x in (-6, 6):
                m.hull([(x + a, y0 + 1, z + b) for a in (-2.4, 2.4) for b in (-2.6, 2.6)] + [(x * 1.2 + a, -165, z + b) for a in (-2.8, 2.8) for b in (-3, 3)], 'smalto2')
    end = (n - 1) / 2 * step
    for y in (y1 - 6, y0 + 6):  # i raccordi che li tengono insieme
        m.tube([(0, y, -end - 7), (0, y, end + 7)], 4.6, 'smalto2', 10)
        m.lathe((0, y, -end - 7), [(-1.6, 3.6), (-1.2, 5), (0.6, 5.2)], 'ghisa', 'z', 6)
    m.lathe((0, y0 + 6, end + 7), [(-0.6, 5.2), (1.2, 5), (1.6, 3.6)], 'ghisa', 'z', 6)
    # la valvola, col volantino rosso
    v = y1 - 6
    m.tube([(0, v, end + 6), (0, v, end + 13)], 2.8, 'ottone', 8)
    m.tube([(0, v - 7, end + 13), (0, v + 5, end + 13)], [3, 3.6], 'ottone', 8)
    m.tube([(0, v + 5, end + 13), (0, v + 9, end + 13)], 1.2, 'ottone2', 6)
    m.lathe((0, v + 8, end + 13), [(0, 4.6), (0.4, 5.6), (2.2, 5.6), (2.8, 4.4), (2.9, 0)], 'fiore', 'y', 10)
    # dove lo smalto è saltato: ghisa col bordo di ruggine
    for z, y, h, w in ((-28.8, -103, 7, 3.6), (-14.4, -144, 9, 4.1), (0, -117, 5, 3), (14.4, -98, 4.6, 3.2), (28.8, -128, 10, 4), (14.4, -149, 4, 2.8)):
        for s in (-1, 1):  # a filo della colonna: spunta solo una macchia, senza rilievo
            m.egg((s * 5.6, y, z), (5.15, h, w), 'ruggine', 5, 10)
            m.egg((s * 5.6, y + h * 0.12, z), (5.3, h * 0.68, w * 0.72), 'ghisa', 5, 10)
    # il fil di ferro che lo tiene, girato attorno al raccordo di mezzo
    m.tube([(0, -76, 0), (7, -82, 4.5), (11, -92, 7.2), (6, -101, 7.2), (-6, -101, 7.2), (-11, -92, 7.2), (-7, -82, 4.5)], 0.8, 'latta2', 5, closed=True)


def run(base):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    for i, (f, top) in enumerate(((alberello, 68), (gatto, 80), (biscotto, 84), (pesce, 70), (cassetta, 96), (sardine, 90), (papera, 121), (luna, 81), (samovar, 76), (capitana, 73), (calorifero, 77))):
        name = f.__name__
        r = bpy.data.objects.new(f'profumino-{name}-radice', None)
        bpy.context.scene.collection.objects.link(r)
        bpy.context.view_layer.update()
        m = Mm()
        f(m)
        m.tube([(0, 0, 0), (0, -top, 0)], 0.8, 'spago', 6)
        m.egg((0, -2, 0), (2.4, 2.4, 2.4), 'spago', 5, 8)
        for o in K.finish(m.obj(), r, 40):
            print(name, len(o.data.polygons), 'facce', 'RIPULITA' if o.data.validate() else '')
        bpy.context.view_layer.update()
        K.export(r.name, os.path.join(base, 'profumini', f'profumino-{name}.glb'))
        r.location = (0, -i * 0.12, 0)
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(HERE, 'profumini.blend'))


if '--' in sys.argv:
    run(os.path.abspath(sys.argv[sys.argv.index('--') + 1]))
