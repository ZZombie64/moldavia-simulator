# Le trappole di casa (Phil, 27 dicembre: «aggiungi più trappole… guarda anche tutte quelle esistenti»).
#   rifatte, stesse misure di quando erano in codice: bottiglie, barattoli, asse, topi, vetri, corrente
#   nuove: secchio, colla, biglie, campanello, pappagallo
# Senza finestra: blender -b --factory-startup --python blender/trappole/trappole.py -- <cartella blender>
# Misure in millimetri: x davanti (si passa lungo x), y in su, z a destra. Il pavimento delle case finisce a 20 mm: le cose
# piatte partono da F. Gli attrezzi (Mm, finish…) sono quelli della spesa e della berlina.
import importlib.util
import math
import os
import random
import sys

import bpy

HERE = os.path.dirname(os.path.abspath(__file__))
_argv, sys.argv = sys.argv, ['x']
_s = importlib.util.spec_from_file_location('spesa', os.path.join(HERE, '..', 'spesa', 'spesa.py'))
Z = importlib.util.module_from_spec(_s)
_s.loader.exec_module(Z)
sys.argv = _argv
K, Mm, TAU = Z.K, Z.Mm, Z.TAU
F = 22
COL = {
    'verde': (0.13, 0.26, 0.13), 'verde2': (0.2, 0.38, 0.2), 'bruno': (0.27, 0.14, 0.05), 'bruno2': (0.4, 0.22, 0.09), 'chiaro': (0.55, 0.63, 0.61), 'chiaro2': (0.68, 0.74, 0.71),
    'carta': (0.72, 0.68, 0.56), 'carta2': (0.55, 0.16, 0.12), 'carta3': (0.2, 0.3, 0.48), 'stagnola': (0.55, 0.55, 0.52), 'sughero': (0.55, 0.4, 0.24),
    'latta': (0.55, 0.55, 0.52), 'latta2': (0.36, 0.36, 0.34), 'ruggine': (0.4, 0.22, 0.12), 'dentro': (0.12, 0.11, 0.1), 'spago': (0.7, 0.62, 0.45), 'straccio': (0.55, 0.13, 0.1),
    'asse': (0.5, 0.33, 0.18), 'asse2': (0.62, 0.44, 0.25), 'crepa': (0.13, 0.08, 0.05), 'chiodo': (0.42, 0.41, 0.4),
    'legno': (0.58, 0.43, 0.26), 'legno2': (0.42, 0.29, 0.16), 'ferro': (0.5, 0.5, 0.48), 'ferro2': (0.3, 0.29, 0.28), 'formaggio': (0.8, 0.62, 0.22),
    'acqua': (0.2, 0.27, 0.3), 'acqua2': (0.27, 0.35, 0.38), 'filo': (0.52, 0.12, 0.09), 'rame': (0.66, 0.36, 0.18), 'nastro': (0.1, 0.1, 0.11), 'bachelite': (0.66, 0.62, 0.5), 'bruciato': (0.07, 0.06, 0.06),
    'zinco': (0.47, 0.5, 0.5), 'zinco2': (0.35, 0.37, 0.37), 'corda': (0.55, 0.45, 0.28), 'colla': (0.6, 0.45, 0.15), 'colla2': (0.72, 0.58, 0.24), 'ciabatta': (0.42, 0.2, 0.2), 'ciabatta2': (0.6, 0.5, 0.38),
    'vetro1': (0.16, 0.32, 0.5), 'vetro2': (0.55, 0.16, 0.12), 'vetro3': (0.2, 0.42, 0.22), 'vetro4': (0.72, 0.52, 0.16), 'vetro5': (0.7, 0.72, 0.68), 'tela': (0.5, 0.42, 0.3), 'tela2': (0.36, 0.29, 0.2),
    'zerbino': (0.4, 0.29, 0.17), 'zerbino2': (0.27, 0.19, 0.11), 'pila': (0.2, 0.28, 0.4), 'pila2': (0.66, 0.5, 0.18), 'campana': (0.6, 0.55, 0.42),
    'piuma': (0.24, 0.45, 0.2), 'piuma2': (0.16, 0.32, 0.15), 'piuma3': (0.66, 0.55, 0.16), 'piuma4': (0.55, 0.14, 0.1), 'becco': (0.24, 0.2, 0.17), 'occhio': (0.78, 0.74, 0.62), 'nero': (0.05, 0.05, 0.05),
    'panno': (0.3, 0.33, 0.42), 'panno2': (0.55, 0.5, 0.4),
}
K.PAL.clear()
K.NAMES.clear()
for _n, _c in COL.items():
    K.PAL[_n] = ('clay', _c)
    K.NAMES.append(_n)


def tip(m0, at, yaw=0.0, lie=False, tilt=0.0, r=36):
    """un Mm che scrive in un altro: in piedi in `at`, o coricato (lie) girato di yaw"""
    class T(Mm):
        def __init__(self):
            pass

        def add(self, verts, faces, mat, closed=True):
            out = []
            c, s = math.cos(yaw), math.sin(yaw)
            for x, y, z in verts:
                if lie:
                    x, y, z = y, -x + r, z
                elif tilt:
                    x, y = x * math.cos(tilt) + y * math.sin(tilt), -x * math.sin(tilt) + y * math.cos(tilt)
                out.append((at[0] + x * c + z * s, at[1] + y, at[2] - x * s + z * c))
            return m0.add(out, faces, mat, closed)
    return T()


def blob(m, c, rx, rz, h, mat, seed, amp=0.18, n=18, dome=0.6):
    """una chiazza piatta coi bordi tondi e irregolari"""
    rnd = random.Random(seed)
    w = [1 + rnd.uniform(-amp, amp) for _ in range(n)]
    w = [(w[i - 1] + w[i] * 2 + w[(i + 1) % n]) / 4 for i in range(n)]
    ring = lambda k, y: [(c[0] + rx * k * w[i] * math.cos(TAU * i / n), y, c[2] + rz * k * w[i] * math.sin(TAU * i / n)) for i in range(n)]
    m.loft([ring(0.99, c[1]), ring(1, c[1] + h * 0.4), ring(0.97, c[1] + h * 0.85), ring(dome, c[1] + h)], mat)


# ---------------------------------------------------------------- bottiglie
def b_vodka(m):
    m.turn([(0, 26), (2, 31), (8, 33), (168, 33), (186, 28), (204, 15), (214, 12.5), (252, 12), (253, 14), (262, 14), (263, 11)], 'chiaro', 12)
    m.turn([(54, 33.4), (54.4, 34.4), (126, 34.4), (126.4, 33.4)], 'carta', 12)
    m.turn([(80, 34.4), (80.3, 35.2), (100, 35.2), (100.3, 34.4)], 'carta2', 12)


def b_vino(m):
    m.turn([(0, 25), (1, 34), (6, 37), (172, 37), (196, 30), (214, 18), (226, 14), (284, 13), (285, 15.5), (294, 15.5), (296, 12)], 'verde', 12)
    m.turn([(70, 37.4), (70.4, 38.4), (140, 38.4), (140.4, 37.4)], 'carta', 12)
    m.turn([(296, 9), (296.5, 10), (312, 11), (313, 8)], 'sughero', 8)


def b_birra(m):
    m.turn([(0, 24), (1, 30), (5, 32), (112, 32), (136, 27), (160, 15), (172, 13), (206, 12.5), (207, 14.5), (214, 14.5), (215, 10)], 'bruno', 12)
    m.turn([(38, 32.4), (38.4, 33.4), (84, 33.4), (84.4, 32.4)], 'pila2', 12)


def b_latte(m):
    m.turn([(0, 32), (2, 39), (8, 41), (120, 41), (150, 33), (180, 23), (196, 21), (206, 24), (214, 24), (215, 20)], 'chiaro2', 12)


BOT = (b_vino, b_birra, b_vodka, b_latte, b_birra, b_vodka)


def bottiglie_in_piedi(m, _):
    for i, (x, z) in enumerate(((0, 0), (86, -34), (-18, 92), (70, 60), (-84, 30), (-34, -84))):
        BOT[i](tip(m, (x, F - 2, z), i * 1.1))


def bottiglie_cadute(m, _):
    for i, (x, z, a) in enumerate(((-120, -40, 0.4), (60, -210, 1.9), (120, 60, -0.7), (-210, 190, 2.8), (40, 260, 0.1), (240, -90, 1.2))):
        BOT[i](tip(m, (x, F - 2, z), a, True, r=(38, 33, 34, 41, 33, 34)[i]))
    blob(m, (-60, F - 1, 70), 130, 90, 3, 'acqua2', 3)  # quello che c'era rimasto dentro


# ---------------------------------------------------------------- barattoli
def tin(m, col, label=True, h=108):
    m.turn([(0, 36), (0.6, 38), (4, 38), (6, 36.5), (h - 6, 36.5), (h - 4, 38), (h, 38), (h, 35), (8, 34.6), (7, 5)], 'latta', 12)
    if label:
        m.turn([(16, 36.8), (16.4, 37.7), (h - 18, 37.7), (h - 17.6, 36.8)], col, 12)
    m.obox((0, h + 26, 36), (34, 34, 0.8), 'latta2', rx=0.25)  # il coperchio aperto a metà


def barattoli_teso(m, _):
    for z in (-1, 1):
        m.obox((0, 82, z * 500), (13, 82, 11), 'legno2', 2)
        m.tube([(14, 140, z * 500), (-14, 140, z * 500)], 3, 'chiodo', 5)
    n = 16
    m.tube([(0, 140 - 13 * math.sin(math.pi * i / n), -494 + 988 * i / n) for i in range(n + 1)], 2.6, 'spago', 5)
    for i, (z, c) in enumerate(((-392, 'carta2'), (-318, 'carta3'), (330, 'pila2'), (408, 'carta2'))):
        y = 140 - 13 * math.sin(math.pi * (z + 494) / 988)
        t = tip(m, (0, y - 112, z), i * 1.3)
        tin(t, c, i != 2, 80)
        m.tube([(0, y, z), (0, y - 34, z)], 2, 'spago', 4)
    m.loft([[(-1.2, 127, -8), (1.2, 127, -8), (1.2, 128, 22), (-1.2, 128, 22)], [(-8, 96, -20), (-6, 96, -20), (-5, 92, 30), (-7, 92, 30)], [(4, 66, -12), (6, 66, -12), (7, 58, 26), (5, 58, 26)]], 'straccio')


def barattoli_scattato(m, _):
    for z in (-1, 1):
        m.obox((0, 82, z * 500), (13, 82, 11), 'legno2', 2)
    for i, (x, z, c) in enumerate(((-260, -210, 'carta2'), (120, -330, 'carta3'), (300, 90, 'pila2'), (-120, 280, 'carta2'))):
        tin(tip(m, (x, F - 2, z), i * 1.7, True, r=38), c, i != 2, 80)
    m.tube([(0, 140, 494), (30, 70, 470), (50, F, 430), (-60, F, 330), (70, F, 200), (10, F, 80), (90, F, -60)], 2.6, 'spago', 5)


# ---------------------------------------------------------------- l'asse
def asse(m, _):
    """un'asse imbarcata, schiodata da una parte: più chiara delle altre dove è stata girata"""
    n = 9
    y = lambda t: F + 2 + 17 * (abs(t - 0.45) / 0.55) ** 2.2
    for a, b, c in ((-98, -3, 'asse2'), (3, 98, 'asse')):
        m.loft([[(-470 + 940 * i / n, y(i / n) + dy + (3 if c == 'asse' else 0), z) for dy, z in ((0, a), (12, a), (14, a + 4), (14, b - 4), (12, b), (0, b))] for i in range(n + 1)], c)
    for x, z in ((-430, -60), (-430, 55), (425, -50), (425, 62), (20, 48)):
        t = (x + 470) / 940
        m.turn([(y(t), 4), (y(t) + 24, 4), (y(t) + 25, 9), (y(t) + 28, 8)], 'chiodo', 7, (x, 0, z))
    for x0, x1, z in ((-250, 60, -48), (150, 380, 30), (-60, 120, 70)):
        m.hull([(x, y((x + 470) / 940) + 17.4 + h, z + d) for x, d in ((x0, 0), ((x0 + x1) / 2, 4), ((x0 + x1) / 2, -3), (x1, 2)) for h in (-3, 0.8)], 'crepa')


# ---------------------------------------------------------------- topi
def topi(m, shut):
    m.box(-92, 92, 1, 17, -44, 44, 'legno', 2)
    m.box(-91, 91, 17, 17.8, -8, 8, 'carta2')  # la marca stampata
    for z in (-30, 30):  # la molla
        m.tube([(-4 + 7 * math.cos(i * 1.05), 24 + 7 * math.sin(i * 1.05), z - 13 + i * 26 / 24) for i in range(25)], 1.9, 'ferro2', 4)
    m.tube([(-4, 24, -46), (-4, 24, 46)], 2.4, 'ferro', 5)
    a = 0.12 if shut else math.pi - 0.5
    p = lambda d, z: (-4 + d * math.cos(a), 24 + d * math.sin(a), z)
    m.tube([p(0, -40), p(70, -40), p(76, -34), p(76, 34), p(70, 40), p(0, 40)], 2.9, 'ferro', 5)
    m.box(30, 62, 18, 21, -15, 15, 'latta')
    if not shut:
        m.tube([(-86, 20, 6), (-40, 37, 6), (32, 24, 4)], 1.6, 'ferro', 4)
    m.hull([(34, 21, -11), (58, 21, -11), (34, 21, 12), (56, 21, 10), (36, 42, -9), (38, 38, 11), (54, 27, -10)], 'formaggio')


# ---------------------------------------------------------------- cocci
def vetri(m, _):
    rnd = random.Random(12)
    for i in range(30):
        a, r = i * 2.4 + rnd.uniform(-0.3, 0.3), 70 + 440 * math.sqrt(i / 30)
        c = (math.cos(a) * r, F, math.sin(a) * r)
        w, k = rnd.uniform(24, 58), rnd.uniform(0, TAU)
        col = ('verde', 'bruno', 'chiaro', 'verde2', 'chiaro2', 'bruno2')[i % 6]
        up = rnd.uniform(3, 20)
        tri = [(w * math.cos(k + b) * q, w * math.sin(k + b) * q) for b, q in ((0, 1.1), (2.0, 0.7), (4.0, 0.85))]
        m.hull([(c[0] + x, c[1] + (up if j == 0 else 0) + h, c[2] + z) for j, (x, z) in enumerate(tri) for h in (0, 4)], col)
    for x, z, a, col, g in ((40, 30, 0.6, 'verde', 0), (-250, 160, 2.4, 'bruno', 1), (210, -240, 4.0, 'verde', 2)):
        t = tip(m, (x, F, z), a, True, r=30)
        prof = [(0, 13), (52, 13.5), (56, 16), (66, 16), (67, 9)]
        t.turn(prof, col, 9)
        for j in range(5):  # il collo rotto a punte
            b = TAU * j / 5
            t.hull([(13 * math.cos(b - 0.5), 2, 13 * math.sin(b - 0.5)), (13 * math.cos(b + 0.5), 2, 13 * math.sin(b + 0.5)), (20 * math.cos(b), -14 - 22 * (j % 2), 20 * math.sin(b)), (10 * math.cos(b), 2, 10 * math.sin(b))], col)
    t = tip(m, (-60, F, -190), 0.4)
    t.turn([(0, 26), (1, 33), (22, 34), (22, 31), (6, 29), (5, 4)], 'verde', 10)


# ---------------------------------------------------------------- filo scoperto
def corrente(m, burnt):
    blob(m, (0, F - 1, 0), 500, 430, 5, 'acqua', 5, 0.3, 26, 0.93)
    blob(m, (310, F - 1, 290), 190, 150, 5, 'acqua', 8, 0.3, 18, 0.9)
    blob(m, (-60, F + 2.5, -70), 300, 220, 2.5, 'acqua2', 6, 0.35, 20, 0.92)
    c = 'bruciato' if burnt else 'filo'
    path = [(-780, 44, 0), (-700, 34, 20), (-600, 32, 90), (-470, 32, 60), (-360, 34, -40), (-250, 35, -60), (-130, 36, 10), (-30, 38, 20)]
    m.tube(path, 9, c, 6)
    m.tube([(-300, 35, -56), (-262, 36, -62), (-228, 36, -48)], 13, 'nastro', 7)  # la giunta col nastro
    for i, (dy, dz) in enumerate(((22, -26), (4, 6), (26, 34))):  # i fili di rame aperti
        m.tube([(-34, 38, 20), (10, 40 + dy * 0.5, 20 + dz * 0.5), (52, 38 + dy, 20 + dz)], 2.6, 'bruciato' if burnt else 'rame', 4)
    m.box(-900, -770, F, 64, -52, 52, 'bachelite', 6)
    for z in (-24, 24):
        m.turn([(64, 17), (66, 17), (66, 12), (62, 11)], 'nastro', 10, (-835, 0, z))
    if burnt:
        blob(m, (20, F + 5, 20), 130, 100, 2, 'bruciato', 2, 0.4, 14, 0.8)


# ---------------------------------------------------------------- secchio
def bucket(t, water=True):
    t.turn([(0, 88), (1, 98), (6, 100), (228, 138), (230, 146), (238, 146), (240, 138), (232, 134), (12, 96), (10, 5)], 'zinco', 18)
    for y in (70, 160):
        r = 100 + 38 * (y - 6) / 222
        t.turn([(y - 5, r), (y, r + 3.6), (y + 5, r + 1.6)], 'zinco2', 18)
    if water:
        t.turn([(196, 126), (200, 129), (201, 4)], 'acqua2', 18)
    for s in (-1, 1):
        t.obox((0, 214, s * 141), (16, 14, 5), 'zinco2', 2)
    for i, (a, y) in enumerate(((0.4, 40), (2.2, 120), (4.4, 60))):
        r = 100 + 38 * (y - 6) / 222
        t.egg((r * math.cos(a), y, r * math.sin(a)), (7, 20, 12), 'ruggine', 4, 7)


def handle(t, down):
    n = 10
    t.tube([((0 if not down else 150 * math.sin(math.pi * i / n)), 214 + (150 * math.sin(math.pi * i / n) if not down else -8), 141 * math.cos(math.pi * i / n)) for i in range(n + 1)], 3.6, 'ferro2', 5)


def secchio_teso(m, _):
    """in bilico sotto l'architrave della porta: chi passa dritto ci sbatte la testa, chi si china no"""
    t = tip(m, (-24, 1730, 0), 0, tilt=0.2)
    bucket(t)
    handle(t, False)
    m.tube([(38, 2050, 0), (52, 2080, 0)], 4, 'corda', 5)
    m.tube([(44, 2044, -8), (30, 2030, 0), (44, 2050, 8)], 5, 'corda', 5)
    m.box(-60, 60, 2028, 2050, -440, 440, 'legno2', 3)  # la traversa
    m.tube([(0, 2036, 60), (6, 1980, 250), (8, 1890, 420), (10, 1000, 436), (10, 420, 436)], 3.2, 'corda', 5)
    m.tube([(-12, 420, 436), (24, 420, 436)], 4, 'chiodo', 5)


def pozza(m, _=None):
    blob(m, (0, F - 1, 0), 420, 360, 5, 'acqua', 15, 0.34, 24, 0.93)
    blob(m, (-330, F - 1, 270), 110, 80, 4, 'acqua', 16, 0.3, 14, 0.9)
    blob(m, (60, F + 2.5, 40), 240, 180, 2.5, 'acqua2', 17, 0.35, 18, 0.92)


def secchio_caduto(m, _):
    pozza(m)
    t = tip(m, (120, F, -90), 0.7, True, r=138)
    bucket(t, False)
    handle(t, True)


def secchio_testa(m, _):
    """a rovescio, come un cappello: l'origine è in cima alla testa"""
    class R(Mm):
        def __init__(self):
            pass

        def add(self, verts, faces, mat, closed=True):
            return m.add([(x * 1.25, 20 - y * 1.2, z * 1.25) for x, y, z in verts], faces, mat, closed)
    bucket(R(), False)


# ---------------------------------------------------------------- colla
def colla(m, trod):
    blob(m, (0, F - 1, 0), 390, 330, 8, 'colla', 21, 0.3, 24, 0.94)
    blob(m, (40, F + 4, -30), 250, 200, 6, 'colla2', 22, 0.35, 18, 0.9)
    t = tip(m, (330, F - 2, 270), 0.4, True, r=62)  # il barattolo rovesciato
    t.turn([(0, 58), (1, 61), (6, 61), (8, 59), (120, 59), (122, 62), (128, 62), (128, 55), (8, 54), (7, 4)], 'latta', 14)
    t.turn([(24, 59.4), (24.5, 60.8), (104, 60.8), (104.5, 59.4)], 'pila2', 14)
    m.loft([[(300 - 40 * i, F + 4, 230 - 34 * i + d * (26 + 9 * i)) if h else (300 - 40 * i, F - 1, 230 - 34 * i + d * (34 + 10 * i)) for d, h in ((-1, 0), (-1, 1), (1, 1), (1, 0))] for i in range(5)], 'colla2')
    # una ciabatta rimasta attaccata: chi ci è passato prima
    s = [(-128, 0), (-118, -34), (-60, -40), (20, -44), (96, -50), (134, -30), (144, 0), (132, 28), (90, 42), (10, 34), (-70, 34), (-118, 28)]
    p = lambda u, v, y: (-90 + u * math.cos(0.5) + v * math.sin(0.5), y, -90 - u * math.sin(0.5) + v * math.cos(0.5))
    m.loft([[p(u, v, F + 6) for u, v in s], [p(u, v, F + 22) for u, v in s]], 'ciabatta2')
    m.loft([[p(u, r * math.cos(math.pi * j / 8), F + 20 + h * math.sin(math.pi * j / 8)) for j in range(9)] for u, r, h in ((10, 40, 44), (60, 46, 42), (108, 42, 28), (138, 22, 8))], 'ciabatta')
    if trod:
        for i, (u, v) in enumerate(((60, 90), (150, -80))):
            for du, w, l in ((0, 40, 80), (-120, 30, 34)):
                blob(m, (u + du, F + 9.5, v), l, w, 1.6, 'tela2', 30 + i, 0.08, 12, 0.9)
        for i in range(7):
            a = i * 0.9
            m.tube([(150 + 60 * math.cos(a), F + 6, -80 + 44 * math.sin(a)), (150 + 46 * math.cos(a), F + 30 + 6 * (i % 3), -80 + 34 * math.sin(a))], [6, 1.5], 'colla2', 4)


# ---------------------------------------------------------------- biglie
def biglie(m, wide):
    rnd = random.Random(33)
    for i in range(54):
        a, r = i * 2.4, (60 + (650 if wide else 400) * math.sqrt(i / 54)) * rnd.uniform(0.85, 1.1)
        q = 12.5 if i % 7 else 19
        m.egg((r * math.cos(a) + 30, F - 2 + q, r * math.sin(a)), (q, q, q), f'vetro{i % 5 + 1}', 4, 6)
    # il sacchetto di tela da cui sono uscite
    x, z = -330, 120
    m.lump([(x - 140, 46, z, 10), (x - 118, 56, z, 38), (x - 70, 62, z + 6, 46), (x - 14, 52, z, 36), (x + 14, 46, z, 24), (x + 40, 46, z - 4, 36)], 'tela', 0.13, 4, 10)
    m.turn([(0, 25), (2, 29), (9, 29), (11, 25)], 'corda', 10, (x + 14, 20, z))
    m.lump([(x + 38, 46, z - 4, 30), (x + 42, 46, z - 4, 26), (x + 43, 46, z - 4, 3)], 'dentro', 0.05, 4, 10)


# ---------------------------------------------------------------- campanello
def campanello(m, off):
    """lo zerbino coi contatti sotto, la pila piatta e il campanello della bicicletta sull'assicella"""
    rnd = random.Random(8)
    n = 12
    m.loft([[(-290 + 580 * i / n, y + 5 * math.sin(i * 1.4) + (12 if i in (0, n) else 0), z) for y, z in ((F, -210), (F + 13, -210), (F + 15, -200), (F + 15, 200), (F + 13, 210), (F, 210))] for i in range(n + 1)], 'zerbino')
    for i in range(5):
        for z in (-140, 0, 140):
            x = -210 + i * 105
            m.obox((x, F + 17 + 5 * math.sin((x + 290) / 580 * n * 1.4), z), (34, 2.4, 44), 'zerbino2', 1, ry=0.78)
    m.box(-150, 150, F + 8, F + 11, 206, 246, 'rame', 1)  # la lamina che spunta
    m.box(-120, 130, F - 2, F + 14, 300, 450, 'legno', 3)
    m.box(-104, -30, F + 14, F + 90, 322, 366, 'pila', 3)
    m.box(-104, -30, F + 60, F + 80, 321, 367, 'pila2')
    for x in (-88, -48):
        m.obox((x, F + 97, 344), (7, 9, 1.4), 'rame', rz=0.4)
    if off:
        m.tube([(-48, F + 104, 344), (-10, F + 118, 372), (10, F + 60, 392)], 3, 'filo', 5)
        m.tube([(-20, F + 12, 250), (-30, F + 26, 280), (-50, F + 18, 296)], 3, 'filo', 5)
    else:
        m.tube([(-48, F + 104, 344), (-10, F + 118, 372), (30, F + 60, 392), (50, F + 24, 392)], 3, 'filo', 5)
        m.tube([(-88, F + 104, 344), (-130, F + 80, 330), (-140, F + 12, 280), (-120, F + 10, 240)], 3, 'filo', 5)
        m.tube([(60, F + 20, 420), (170, F + 8, 370), (150, F + 8, 300), (120, F + 10, 240)], 3, 'filo', 5)
    for x, r in ((74, 50),):  # la campana
        m.turn([(F + 14, 8), (F + 36, 8), (F + 36, r), (F + 42, r + 2), (F + 60, r * 0.88), (F + 72, r * 0.6), (F + 79, r * 0.25), (F + 80, 3)], 'campana', 16, (x, 0, 382))
        m.turn([(F + 78, 9), (F + 86, 8), (F + 88, 3)], 'ferro2', 8, (x, 0, 382))
    m.tube([(10, F + 22, 420), (18, F + 50, 424), (28, F + 52, 408)], 2.4, 'ferro', 5)
    m.egg((26, F + 52, 404), (8, 8, 8), 'ferro', 4, 8)
    for i in range(40):  # i peli dello zerbino
        s = rnd.choice((-1, 1))
        x, z = s * 292, rnd.uniform(-200, 200)
        m.tube([(x, F + 14, z), (x + s * rnd.uniform(8, 22), F + 4, z + rnd.uniform(-6, 6))], 2, 'zerbino2', 3)


# ---------------------------------------------------------------- pappagallo
CY, CR = 1330, 165


def trespolo(m):
    m.turn([(F - 2, 170), (F + 8, 172), (F + 16, 160), (F + 26, 40), (F + 60, 18)], 'legno2', 16)
    m.turn([(F + 50, 17), (700, 15), (704, 21), (724, 21), (728, 15), (1860, 13), (1864, 20), (1884, 18), (1890, 4)], 'legno2', 10)
    m.tube([(0, 1840, 0), (60, 1890, 0), (150, 1890, 0), (196, 1850, 0), (196, 1812, 0)], 7, 'ferro2', 6)


def pappagallo_gabbia(m, pieces):
    trespolo(m)
    x0 = 196
    n = 16
    m.turn([(CY, CR + 6), (CY + 4, CR + 10), (CY + 34, CR + 10), (CY + 38, CR + 4), (CY + 38, CR - 4), (CY + 8, CR - 6), (CY + 7, 4)], 'latta', 20, (x0, 0, 0))
    for i in range(n):
        a = TAU * i / n
        m.tube([(x0 + CR * c * math.cos(a), y, CR * c * math.sin(a)) for y, c in ((CY + 30, 1), (CY + 300, 1), (CY + 370, 0.9), (CY + 420, 0.66), (CY + 448, 0.34), (CY + 456, 0.06))], 2.6, 'ferro', 4)
    for y in (CY + 130, CY + 300):
        m.tube([(x0 + CR * math.cos(TAU * i / 20), y, CR * math.sin(TAU * i / 20)) for i in range(20)], 3, 'ferro', 4, True)
    m.turn([(CY + 450, 26), (CY + 458, 24), (CY + 466, 8), (CY + 484, 7)], 'latta', 10, (x0, 0, 0))
    m.tube([(x0, CY + 150, -CR), (x0, CY + 150, CR)], 7, 'legno', 6)  # il posatoio
    m.box(x0 + 70, x0 + 130, CY + 36, CY + 74, 60, 120, 'bachelite', 3)  # la vaschetta
    for i in range(6):
        m.egg((x0 - 60 + 24 * i, CY + 12, -70 + 27 * (i % 4)), (7, 3, 7), 'piuma3', 3, 5)
    # lui: verde, spelacchiato, l'aria di chi ha già capito tutto. Il perno è sul posatoio
    b = pieces('pappagallo')
    b.lump([(x0 - 34, CY + 60, 0, 6), (x0 - 28, CY + 100, 0, 14), (x0 - 16, CY + 140, 0, 27), (x0 - 4, CY + 176, 0, 43), (x0 + 6, CY + 216, 0, 45), (x0 + 12, CY + 250, 0, 36), (x0 + 18, CY + 280, 0, 34), (x0 + 22, CY + 304, 0, 29), (x0 + 20, CY + 320, 0, 10)], 'piuma', 0.05, 6, 10)
    b.lump([(x0 + 28, CY + 176, 0, 22), (x0 + 36, CY + 214, 0, 24), (x0 + 34, CY + 246, 0, 16)], 'piuma3', 0.08, 7, 8)
    b.lump([(x0 + 24, CY + 306, 0, 25), (x0 + 28, CY + 318, 0, 17), (x0 + 26, CY + 324, 0, 5)], 'piuma4', 0.06, 8, 8)
    for s in (-1, 1):
        b.hull([(x0 + 14, CY + 236, s * 36), (x0 - 4, CY + 238, s * 38), (x0 + 24, CY + 196, s * 46), (x0 - 22, CY + 190, s * 47), (x0 + 8, CY + 156, s * 38), (x0 - 34, CY + 122, s * 26), (x0 - 40, CY + 112, s * 20), (x0 - 10, CY + 200, s * 30)], 'piuma2')
        b.egg((x0 + 38, CY + 292, s * 25), (10, 11, 5), 'occhio', 5, 8)
        b.egg((x0 + 41, CY + 292, s * 29), (4.5, 5, 3), 'nero', 4, 6)
        b.tube([(x0 - 2, CY + 146, s * 15), (x0 + 10, CY + 156, s * 15), (x0 + 12, CY + 146, s * 15)], 4, 'becco', 4)
    b.lump([(x0 + 42, CY + 290, 0, 14), (x0 + 60, CY + 288, 0, 15), (x0 + 72, CY + 274, 0, 10), (x0 + 70, CY + 258, 0, 2)], 'becco', 0.03, 3, 8)
    for i, z in enumerate((-10, 0, 10)):
        b.hull([(x0 - 30, CY + 112, z - 6), (x0 - 24, CY + 112, z + 6), (x0 - 62 - 6 * (i % 2), CY + 6 + 14 * (i % 2), z - 5), (x0 - 56, CY + 8, z + 5), (x0 - 40, CY + 100, z)], 'piuma2' if i != 1 else 'piuma4')


def pappagallo_coperto(m, _):
    """la gabbia sotto lo straccio: per lui è notte, e tace"""
    trespolo(m)
    x0, n = 196, 24
    rnd = random.Random(2)
    w = [rnd.uniform(-1, 1) for _ in range(n)]
    ring = lambda y, r, k: [(x0 + (r + k * (7 * (-1) ** i + 5 * w[i])) * math.cos(TAU * i / n), y + k * 10 * w[i], (r + k * (7 * (-1) ** i + 5 * w[i])) * math.sin(TAU * i / n)) for i in range(n)]
    m.loft([ring(CY - 46, CR + 26, 1.6), ring(CY + 120, CR + 18, 1), ring(CY + 300, CR + 9, 0.6), ring(CY + 378, CR * 0.93, 0.4), ring(CY + 430, CR * 0.7, 0.3), ring(CY + 462, CR * 0.36, 0.2), ring(CY + 474, 18, 0)], 'panno')
    for i in range(6):
        a = i * 1.05 + 0.2
        y = CY + 40 + 90 * (i % 3)
        r = CR + 22 - (y - CY) * 0.05
        m.obox((x0 + r * math.cos(a), y, r * math.sin(a)), (5, 26, 26), 'panno2', 1, ry=-a, rz=0.0)


ALL = {
    'trappola-bottiglie': {'in-piedi': bottiglie_in_piedi, 'cadute': bottiglie_cadute},
    'trappola-barattoli': {'teso': barattoli_teso, 'scattato': barattoli_scattato},
    'asse-che-scricchiola': {'': asse},
    'trappola-topi': {'armata': lambda m, _: topi(m, False), 'scattata': lambda m, _: topi(m, True)},
    'trappola-vetri': {'': vetri},
    'trappola-corrente': {'attivo': lambda m, _: corrente(m, False), 'bruciato': lambda m, _: corrente(m, True)},
    'trappola-secchio': {'teso': secchio_teso, 'pozza': pozza, 'caduto': secchio_caduto, 'testa': secchio_testa},
    'trappola-colla': {'fresca': lambda m, _: colla(m, False), 'pestata': lambda m, _: colla(m, True)},
    'trappola-biglie': {'sparse': lambda m, _: biglie(m, False), 'rotolate': lambda m, _: biglie(m, True)},
    'trappola-campanello': {'attaccato': lambda m, _: campanello(m, False), 'staccato': lambda m, _: campanello(m, True)},
    'trappola-pappagallo': {'gabbia': pappagallo_gabbia, 'coperta': pappagallo_coperto},
}
PIVOT = {'pappagallo': (0.196, (CY + 150) / 1000, 0)}


def run(base, all_=ALL, blend=os.path.join(HERE, 'trappole.blend'), step=2.0, sharp=45, names=None):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    for row, (kind, vs) in enumerate(all_.items()):
        for i, (v, f) in enumerate(vs.items()):
            name = f'{kind}-{v}' if v else kind
            r = bpy.data.objects.new(f'{name}-radice', None)
            bpy.context.scene.collection.objects.link(r)
            bpy.context.view_layer.update()
            m, parts = Mm(), {}
            f(m, lambda n: parts.setdefault(n, Mm()))
            tris = 0
            for tag, o in [(None, m), *parts.items()]:
                up = r
                ob = o.obj()
                if tag:
                    at = PIVOT[tag]  # i punti restano dove sono: il gioco li sposta da sé attorno al perno
                    up = K.pivot(f'pezzo_{tag}', r, at)
                for x in K.finish(ob, up, sharp, names or {'clay': 'roba'}):
                    x.data.validate()
                    tris += sum(len(p.vertices) - 2 for p in x.data.polygons)
            print('MODELLO', name, tris, 'triangoli', *parts)
            bpy.context.view_layer.update()
            K.export(r.name, os.path.join(base, kind, f'{name}.glb'))
            r.location = (i * step, -row * step, 0)
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=blend)


if '--' in sys.argv:
    run(os.path.abspath(sys.argv[sys.argv.index('--') + 1]))
