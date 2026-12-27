# I mobili delle stanze a tema (Phil, 27 dicembre: «stanze per gli edifici più variate»): la distilleria di samogon, l'orto in
# casa, la camera oscura, la palestra, il radioamatore, la piccionaia, la sala prove.
# Senza finestra: blender -b --factory-startup --python blender/tema/tema.py -- <cartella blender>
# Misure in millimetri: x davanti (il muro sta dietro, a -x), y in su, z a destra; origine per terra, al centro. I pannelli
# da parete hanno la loro altezza. «tavola» è il colore del legno della casa.
import importlib.util
import math
import os
import random
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
_argv, sys.argv = sys.argv, ['x']
_s = importlib.util.spec_from_file_location('trappole', os.path.join(HERE, '..', 'trappole', 'trappole.py'))
Q = importlib.util.module_from_spec(_s)
_s.loader.exec_module(Q)
sys.argv = _argv
K, Mm, TAU, tip = Q.K, Q.Mm, Q.TAU, Q.tip
COL = dict(Q.COL)
COL.update({
    'gomma': (0.68, 0.58, 0.42), 'mosto': (0.45, 0.33, 0.16), 'mosto2': (0.4, 0.14, 0.14), 'vaso': (0.52, 0.6, 0.56), 'coperchio': (0.5, 0.45, 0.3), 'cassa': (0.45, 0.33, 0.2), 'cassa2': (0.35, 0.25, 0.15),
    'foglia': (0.2, 0.36, 0.14), 'foglia2': (0.29, 0.44, 0.17), 'terra': (0.16, 0.1, 0.07), 'pomodoro': (0.6, 0.14, 0.08), 'pomodoro2': (0.55, 0.4, 0.12), 'canna': (0.58, 0.48, 0.28), 'smalto': (0.68, 0.67, 0.61), 'smalto2': (0.5, 0.48, 0.43), 'neon': (0.8, 0.82, 0.78),
    'plast_r': (0.5, 0.13, 0.1), 'plast_b': (0.62, 0.62, 0.58), 'plast_g': (0.32, 0.33, 0.33), 'grigio': (0.34, 0.36, 0.36), 'grigio2': (0.2, 0.21, 0.22), 'foto': (0.62, 0.61, 0.57), 'foto2': (0.24, 0.24, 0.24), 'foto3': (0.42, 0.42, 0.4),
    'pelle': (0.36, 0.14, 0.11), 'pelle2': (0.22, 0.09, 0.08), 'ghisa': (0.15, 0.15, 0.16), 'cemento': (0.46, 0.45, 0.42), 'cromato': (0.58, 0.58, 0.57), 'magnesia': (0.72, 0.71, 0.67),
    'martellato': (0.26, 0.33, 0.33), 'martellato2': (0.36, 0.38, 0.33), 'scala_': (0.76, 0.68, 0.42), 'mare': (0.36, 0.47, 0.52), 'terre': (0.58, 0.54, 0.36), 'terre2': (0.52, 0.36, 0.26),
    'rete': (0.42, 0.42, 0.4), 'piccione': (0.36, 0.38, 0.42), 'piccione2': (0.56, 0.56, 0.55), 'piccione3': (0.2, 0.28, 0.24), 'zampa': (0.55, 0.24, 0.18), 'juta': (0.52, 0.43, 0.28), 'juta2': (0.4, 0.32, 0.2), 'grano': (0.68, 0.53, 0.25), 'guano': (0.68, 0.67, 0.6),
    'fusto': (0.44, 0.1, 0.09), 'pelle_t': (0.72, 0.69, 0.6), 'ottone': (0.6, 0.47, 0.2), 'tela_a': (0.2, 0.18, 0.16), 'bordo_a': (0.09, 0.09, 0.09), 'chitarra': (0.55, 0.26, 0.07), 'chitarra2': (0.2, 0.09, 0.04), 'cartone': (0.5, 0.45, 0.38), 'cartone2': (0.42, 0.4, 0.38),
})
K.PAL.clear()
K.NAMES.clear()
for _n, _c in COL.items():
    K.PAL[_n] = ('clay', _c)
    K.NAMES.append(_n)
for _n, _v in (('tavola', 0.8), ('tavola2', 0.58)):
    K.PAL[_n] = ('colore', (_v, _v, _v))
    K.NAMES.append(_n)


def tavolo(m, d, w, h, top='tavola', leg='tavola2', shelf=None):
    """un banco da lavoro: profondo d, largo w, col piano a h"""
    a, b = d / 2, w / 2
    n = 4
    for i in range(n):  # il piano a tavole, una un po' più alta
        x0, x1 = -a + d * i / n, -a + d * (i + 1) / n - 3
        m.box(x0, x1, h - 34, h + (2 if i == 2 else 0), -b, b, top, 3)
    for sx in (-1, 1):
        for sz in (-1, 1):
            m.obox((sx * (a - 40), (h - 34) / 2, sz * (b - 45)), (26, (h - 34) / 2, 26), leg, 3)
    for sz in (-1, 1):
        m.box(-a + 40, a - 40, h - 110, h - 34, sz * (b - 45) - 11, sz * (b - 45) + 11, leg)
    m.box(-a + 30, -a + 52, h - 110, h - 34, -b + 45, b - 45, leg)
    if shelf:
        m.box(-a + 20, a - 20, shelf, shelf + 20, -b + 30, b - 30, leg, 2)


# ---------------------------------------------------------------- distilleria
def banco_mosto(m, _):
    """i vasi da dieci litri che fermentano: il guanto di gomma gonfio dice che non è ancora ora"""
    tavolo(m, 460, 1150, 620, shelf=150)
    for i, (z, c, up) in enumerate(((-380, 'mosto', 1.0), (0, 'mosto2', 0.35), (370, 'mosto', 0.85))):
        x = (10, -30, 20)[i]
        m.turn([(622, 90), (626, 112), (640, 118), (860, 118), (900, 104), (930, 62), (938, 56), (960, 56)], 'vaso', 16, (x, 0, z))
        m.turn([(650, 118.5), (651, 120.5), (836, 120.5), (838, 118.5)], c, 16, (x, 0, z))
        m.turn([(942, 57), (944, 62), (956, 62), (958, 57)], 'plast_r', 12, (x, 0, z))
        if up > 0.6:  # il guanto in piedi, con le dita
            m.lump([(x, 958, z, 40), (x, 985, z, 34), (x, 1015, z, 44), (x, 1050, z, 52), (x, 1080, z, 48), (x, 1094, z, 26)], 'gomma', 0.03, i, 9)
            for j in range(4):
                zz = z - 34 + 23 * j
                m.lump([(x, 1080, zz, 13), (x, 1120 + 12 * (j in (1, 2)), zz + (j - 1.5) * 5, 13), (x, 1150 + 16 * (j in (1, 2)), zz + (j - 1.5) * 9, 11), (x, 1160 + 16 * (j in (1, 2)), zz + (j - 1.5) * 10, 4)], 'gomma', 0.03, j, 7)
            m.lump([(x, 1030, z + 44, 13), (x, 1060, z + 72, 13), (x, 1082, z + 84, 10), (x, 1090, z + 88, 3)], 'gomma', 0.03, 9, 7)
        else:  # sgonfio, giù da un lato: pronto
            m.lump([(x, 958, z, 40), (x + 10, 982, z, 34), (x + 50, 990, z + 6, 26), (x + 96, 960, z + 10, 22), (x + 124, 900, z + 12, 18), (x + 130, 850, z + 14, 9)], 'gomma', 0.06, i, 8)
    for i, (z, c) in enumerate(((-420, 'chiaro'), (-300, 'verde'), (-190, 'chiaro'), (240, 'chiaro2'), (360, 'bruno'))):
        t = tip(m, (20 - 30 * (i % 2), 170, z), i)
        t.turn([(0, 30), (2, 38), (170, 38), (200, 26), (220, 14), (280, 13), (281, 15), (290, 15), (291, 10)], c, 10)
    m.lump([(-60, 172, 60, 60), (-60, 240, 64, 96), (-50, 330, 60, 88), (-50, 372, 60, 44), (-46, 396, 60, 50), (-46, 410, 60, 20)], 'juta', 0.08, 4, 10)  # lo zucchero
    m.obox((150, 634, 190), (40, 10, 70), 'carta', 2, ry=0.3)
    m.turn([(622, 34), (624, 40), (700, 44), (702, 40), (630, 34), (628, 3)], 'smalto', 12, (150, 0, -190))


def cassa_bottiglie(m, _):
    """due casse di bottiglie piene una sull'altra, pronte per il vicino"""
    for k in range(2):
        y, dx, dz, r = 270 * k, 8 * k, -14 * k, 0.05 * k
        t = tip(m, (dx, y, dz), r)
        for z in (-1, 1):
            for yy in (30, 110, 190):
                t.box(-170, 170, yy, yy + 52, z * 226 - 7, z * 226 + 7, 'cassa' if yy != 110 else 'cassa2', 2)
            for x in (-1, 1):
                t.box(x * 158 - 12, x * 158 + 12, 0, 246, z * 212 - 9, z * 212 + 9, 'cassa2')
        for x in (-1, 1):
            for yy in (30, 110, 190):
                t.box(x * 172 - 7, x * 172 + 7, yy, yy + 52, -232, 232, 'cassa2' if yy != 110 else 'cassa', 2)
        t.box(-165, 165, 10, 26, -220, 220, 'cassa2')
        for i in range(3):
            for j in range(4):
                if k and (i, j) in ((2, 1), (0, 3)):
                    continue
                u = tip(m, (dx + -105 + 105 * i, y + 26, dz + -156 + 104 * j), i + j)
                c = ('chiaro', 'chiaro2', 'verde')[(i * 2 + j) % 3]
                if k:
                    u.turn([(60, 36), (150, 38), (188, 28), (206, 14), (256, 14)], c, 7)
                    u.turn([(256, 9), (278, 11)], 'carta', 5)
                else:  # quelle sotto si vedono solo fra le assi
                    u.turn([(20, 36), (150, 37), (206, 15)], c, 6)


# ---------------------------------------------------------------- orto
def leaf_plant(m, x, y, z, h, seed, tomato=False):
    rnd = random.Random(seed)
    top = (x + rnd.uniform(-20, 20), y + h, z + rnd.uniform(-20, 20))
    m.tube([(x, y, z), ((x + top[0]) / 2 + rnd.uniform(-9, 9), y + h * 0.5, (z + top[2]) / 2), top], [4 if h > 200 else 2.4, 3 if h > 200 else 2, 1.4], 'foglia2', 4)
    k = 4 if h < 200 else 10
    for i in range(k):
        t = (0.35 if h < 200 else 0.2) + (0.65 if h < 200 else 0.8) * i / k
        a = i * 2.4 + seed
        w = (38 if h < 200 else 92) * (1.15 - 0.5 * t)
        c = (x + (top[0] - x) * t, y + h * t, z + (top[2] - z) * t)
        d = (math.cos(a), math.sin(a))
        p = lambda u, v, q: (c[0] + d[0] * u - d[1] * v, c[1] + q, c[2] + d[1] * u + d[0] * v)
        m.hull([p(0, 0, 0), p(w * 0.5, w * 0.32, 6), p(w * 0.5, -w * 0.32, 6), p(w, 0, -w * 0.18), p(w * 0.5, 0, w * 0.1)], 'foglia' if i % 3 else 'foglia2')
        if tomato and i % 2 and i > 1:
            for j in range(2):
                m.egg((c[0] + d[0] * 42 + 14 * j, c[1] - 26 - 26 * j, c[2] + d[1] * 42 + 16 * j), (19, 18, 19), 'pomodoro' if (i + j) % 3 else 'pomodoro2', 4, 6)


def banco_piantine(m, _):
    """il semenzaio: scaffale di tavole, cartoni del latte tagliati, il neon legato col fil di ferro"""
    for z in (-560, 560):
        for x in (-170, 170):
            m.box(x - 18, x + 18, 0, 1500, z - 14, z + 14, 'tavola2', 2)
    for k, y in enumerate((260, 840)):
        for i in range(3):
            m.box(-196 + 132 * i, -68 + 132 * i, y, y + 22, -580, 580, 'tavola', 2)
        m.box(-190, 190, y + 22, y + 25, -560, 560, 'carta')
        for j in range(7):
            for i in range(2):
                z, x = -470 + 156 * j + (i * 30 - 15), -90 + 176 * i
                kind = (j * 2 + i + k) % 3
                if kind == 0:
                    m.obox((x, y + 70, z), (40, 45, 40), 'smalto' if j % 2 else 'carta3', 2, ry=0.1 * j)
                    m.obox((x, y + 113, z), (36, 3, 36), 'terra', ry=0.1 * j)
                elif kind == 1:
                    m.turn([(y + 25, 38), (y + 110, 50), (y + 112, 44), (y + 104, 42)], 'plast_r' if j % 2 else 'latta', 7, (x, 0, z))
                else:
                    m.turn([(y + 25, 40), (y + 100, 41), (y + 112, 34)], 'chiaro', 7, (x, 0, z))
                    m.turn([(y + 112, 31), (y + 114, 30)], 'terra', 7, (x, 0, z))
                leaf_plant(m, x, y + 108, z, 120 + 60 * ((j * 3 + i) % 3), j * 5 + i + 20 * k)
    m.box(-60, 60, 1440, 1470, -540, 540, 'grigio', 4)
    m.tube([(-24, 1424, -500), (-24, 1424, 500)], 13, 'neon', 8)
    m.tube([(24, 1424, -500), (24, 1424, 500)], 13, 'neon', 8)
    for z in (-560, 560):
        m.box(-188, 188, 1470, 1500, z - 12, z + 12, 'tavola2')
    m.turn([(0, 105), (4, 112), (190, 128), (192, 120), (186, 116), (185, 4)], 'smalto2', 14, (0, 0, -300))  # l'annaffiatoio di fortuna
    m.lump([(20, 0, 260, 90), (20, 70, 260, 120), (10, 150, 262, 104), (10, 190, 262, 40)], 'juta2', 0.1, 3, 10)


def vasca_pomodori(m, _):
    """la vasca da bagno smaltata coi pomodori legati alle canne"""
    n = 26
    ring = lambda k, y: [(230 * k * math.copysign(abs(math.cos(TAU * i / n)) ** 0.7, math.cos(TAU * i / n)), y, 540 * k * math.copysign(abs(math.sin(TAU * i / n)) ** 0.62, math.sin(TAU * i / n))) for i in range(n)]
    m.loft([ring(0.66, 90), ring(0.84, 120), ring(0.94, 300), ring(0.98, 440), ring(1.04, 452), ring(1.05, 468), ring(0.99, 474), ring(0.93, 462), ring(0.9, 440), ring(0.6, 430)], 'smalto')
    m.loft([ring(0.905, 420), ring(0.9, 446), ring(0.8, 455), ring(0.3, 462)], 'terra')
    for x in (-130, 130):
        for z in (-360, 360):
            m.lump([(x, 0, z, 26), (x, 14, z, 30), (x * 0.95, 60, z, 18), (x * 0.9, 110, z, 28)], 'ruggine', 0.05, 2, 7)
    for i, (x, z, y) in enumerate(((236, 200, 330), (238, -260, 250), (220, 420, 400))):
        m.egg((x - 8, y, z), (4, 44, 24), 'ruggine', 4, 7)
    for i, z in enumerate((-390, -140, 120, 370)):
        x = (-40, 40, -30, 30)[i]
        m.tube([(x - 30, 440, z), (x - 18, 1560 - 60 * (i % 2), z + 10)], 8, 'canna', 5)
        leaf_plant(m, x, 450, z, 900 + 90 * (i % 3), 40 + i, True)
        for y in (760, 1080):
            m.obox((x - 18, y, z + 4), (20, 7, 14), 'straccio' if i % 2 else 'panno2', 1, ry=0.4)
    m.tube([(-50, 1500, -400), (0, 1512, 0), (-40, 1500, 390)], 4, 'spago', 4)


# ---------------------------------------------------------------- camera oscura
def banco_oscura(m, _):
    """l'ingranditore, le tre bacinelle, le bottiglie dei bagni"""
    tavolo(m, 560, 1200, 760, shelf=260)
    m.box(-210, 200, 762, 790, -560, -180, 'grigio', 4)  # la base dell'ingranditore
    m.box(-90, 130, 790, 794, -480, -260, 'foto')
    m.tube([(-170, 780, -370), (-150, 1390, -370)], 19, 'cromato', 9)
    m.box(-200, -70, 1130, 1210, -410, -330, 'grigio2', 6)
    m.turn([(1040, 36), (1046, 40), (1090, 42), (1092, 62), (1120, 84), (1180, 88), (1300, 84), (1340, 62), (1356, 40), (1358, 4)], 'martellato', 16, (10, 0, -370))
    m.turn([(1010, 26), (1012, 30), (1044, 30), (1046, 20)], 'nero', 12, (10, 0, -370))
    m.box(-60, 80, 1086, 1094, -440, -300, 'cromato', 1)
    for i, (z, c) in enumerate(((-40, 'plast_r'), (190, 'plast_b'), (420, 'plast_g'))):
        p = lambda k, y: [(20 + 180 * k * a, y, z + 96 * k * b) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
        m.loft([p(0.86, 762), p(1, 826), p(1.04, 828), p(1.0, 832), p(0.97, 826), p(0.85, 772)], c)
        m.loft([p(0.95, 800), p(0.955, 806), p(0.7, 807)], 'acqua2')
        if i != 1:
            m.obox((30, 809, z), (70, 1.4, 50), 'foto2' if i else 'foto', ry=0.3)
        m.tube([(120, 812, z + 40), (205, 850, z + 74)], 4, 'canna', 4)
    for i, (z, c) in enumerate(((-400, 'bruno'), (-300, 'bruno'), (-190, 'chiaro2'), (60, 'bruno2'), (170, 'bruno'))):
        t = tip(m, (-20 + 36 * (i % 2), 280, z), i)
        t.turn([(0, 38), (3, 46), (150, 46), (180, 30), (196, 18), (210, 18), (212, 22), (232, 22), (233, 6)], c, 10)
        t.turn([(50, 46.4), (51, 47.6), (110, 47.6), (111, 46.4)], 'carta', 10)
    for i in range(4):
        m.obox((10, 290 + 26 * i, 390), (120, 12, 90), ('foto2', 'plast_r', 'carta', 'foto2')[i], 2, ry=0.08 * (i % 3))


def filo_foto(m, _):
    """le stampe ad asciugare, con le mollette (da parete)"""
    y0 = 1880
    m.tube([(-14, y0 - 40 * math.sin(math.pi * i / 12), -640 + 1280 * i / 12) for i in range(13)], 2.6, 'spago', 4)
    for z in (-640, 640):
        m.tube([(-30, y0 + 4, z), (0, y0 + 6, z)], 5, 'chiodo', 5)
    rnd = random.Random(6)
    for i in range(7):
        z = -540 + 178 * i
        y = y0 - 40 * math.sin(math.pi * (z + 640) / 1280)
        w, h = (64, 92) if i % 3 else (92, 66)
        a = rnd.uniform(-0.07, 0.07)
        m.obox((-13, y - h - 6, z), (2, h, w), 'foto', rx=a)
        m.obox((-10.4, y - h - 6, z), (1.4, h - 9, w - 9), 'foto3' if i % 2 else 'foto2', rx=a)
        # chi c'è nella foto: una faccia, un palazzo, una macchina
        if i % 3 == 0:
            m.box(-9.6, -7, y - h - 40, y - h + 20, z - 42, z + 30, 'foto', 1)
            for j in range(3):
                m.box(-7.6, -5.6, y - h - 30 + 16 * j, y - h - 22 + 16 * j, z - 34, z + 22, 'foto2')
        else:
            m.box(-9.6, -7, y - h - 78, y - h - 34, z - 36, z + 36, 'foto', 8)
            m.obox((-8.4, y - h - 2, z), (1.4, 30, 23), 'foto', 1)
        m.obox((-10, y + 4, z), (9, 17, 5), 'canna', 1)


# ---------------------------------------------------------------- palestra
def plate(m, z, r, w, c='ghisa'):
    m.lathe((0, 0, 0), [(z - w, r - 8), (z - w + 3, r), (z + w - 3, r), (z + w, r - 8), (z + w, r * 0.45), (z + w + 5, r * 0.4), (z + w + 5, 16)], c, 'z', 18)


def panca_pesi(m, _):
    """la panca saldata in cantiere, il bilanciere coi dischi spaiati, uno è di cemento"""
    m.box(-250, 560, 400, 420, -115, 115, 'cassa2')
    m.loft([[(-260 + e, y, z) if s else (560 - e, y, z) for z, y in ((-130, 420), (-136, 440), (-120, 470), (0, 476), (120, 470), (136, 440), (130, 420))] for s, e in ((1, 12), (1, 0), (0, 0), (0, 12))], 'pelle')
    m.box(60, 190, 477, 480, -128, 128, 'nastro', 1)
    for x in (-160, 470):
        for s in (-1, 1):
            m.tube([(x, 400, s * 80), (x, 16, s * 190)], 17, 'grigio', 7)
        m.tube([(x, 16, -230), (x, 16, 230)], 17, 'grigio', 7)
    m.tube([(-160, 120, 0), (470, 120, 0)], 15, 'grigio', 7)
    for s in (-1, 1):  # i sostegni del bilanciere
        m.tube([(-330, 16, s * 330), (-330, 1010, s * 330)], 19, 'grigio', 7)
        m.tube([(-500, 16, s * 330), (-90, 16, s * 330)], 17, 'grigio', 7)
        m.tube([(-330, 990, s * 330), (-276, 978, s * 330), (-262, 1030, s * 330)], 11, 'grigio2', 6)
    m.tube([(-330, 300, -330), (-330, 300, 330)], 15, 'grigio', 7)

    class Up(Mm):
        def __init__(self):
            pass

        def add(self, verts, faces, mat, closed=True):
            return m.add([(x - 296, y + 1006, z) for x, y, z in verts], faces, mat, closed)
    b = Up()
    b.tube([(0, 0, -800), (0, 0, 800)], 13, 'cromato', 9)
    for s in (-1, 1):
        plate(b, s * 560, 165, 20)
        plate(b, s * 612, 118 if s > 0 else 150, 24, 'ghisa' if s > 0 else 'cemento')
        plate(b, s * 664, 80, 14, 'ruggine')
        b.lathe((0, 0, 0), [(s * 690 - 12, 12), (s * 690 - 11, 25), (s * 690 + 11, 25), (s * 690 + 12, 12)], 'cromato', 'z', 8)
    t = tip(m, (380, 0, 330), 0.3)
    t.turn([(0, 70), (3, 78), (150, 78), (152, 70), (140, 68), (139, 4)], 'latta', 12)
    t.turn([(138, 68), (146, 40), (152, 4)], 'magnesia', 10)
    m.lump([(150, 478, 90, 20), (150, 482, 130, 34), (150, 440, 150, 24), (150, 330, 156, 30), (150, 270, 156, 14)], 'panno2', 0.12, 5, 8)  # l'asciugamano


def spalliera(m, _):
    for z in (-460, 0, 460):
        m.box(-70, 40, 0, 2240, z - 17, z + 17, 'tavola', 4)
    for i in range(13):
        y = 130 + 165 * i
        if i == 7:  # una stecca rotta
            m.tube([(6, y, -460), (6, y, -40)], 17, 'tavola2', 7)
            m.tube([(6, y, 0), (6, y - 6, 190), (14, y - 20, 250)], [17, 17, 7], 'tavola2', 7)
        else:
            m.tube([(6, y, -460), (6, y, 460)], 17, 'tavola2', 7)
    m.box(-70, -56, 2180, 2230, -460, 460, 'tavola')
    m.tube([(16, 1950, 240), (40, 1700, 236), (44, 1300, 250), (30, 1190, 262)], [7, 5, 5, 8], 'corda', 5)  # la corda per saltare
    m.lump([(20, 1420, -250, 12), (28, 1380, -250, 60), (30, 1300, -250, 66), (28, 1190, -236, 58), (24, 1160, -230, 16)], 'panno', 0.12, 4, 9)


def manubri(m, _):
    """i manubri fatti coi barattoli pieni di cemento"""
    for z in (-1, 1):
        m.box(-160, 160, 0, 520, z * 420 - 16, z * 420 + 16, 'tavola2', 3)
    for y in (120, 440):
        m.box(-150, 150, y, y + 24, -404, 404, 'tavola', 3)

    def dumb(x, y, z, r, c, l=80):
        for s in (-1, 1):
            m.lathe((x + s * l, y + r, z), [(-42, r - 5), (-40, r), (40, r), (42, r - 5)], c, 'x', 12)
            m.lathe((x + s * l, y + r, z), [(-36, r * 0.9), (s * 43, r * 0.88), (s * 44, 4)], 'cemento', 'x', 12)
        m.tube([(x - l, y + r, z), (x + l, y + r, z)], 12, 'ferro', 6)
    for i, (y, z, r, c) in enumerate(((464, -290, 46, 'latta'), (464, -150, 46, 'pila2'), (464, 20, 58, 'carta2'), (464, 190, 62, 'latta'), (144, -260, 76, 'plast_r'), (144, -60, 70, 'latta2'))):
        dumb(4 * (i % 3) - 4, y, z, r, c)
    m.egg((0, 226, 210), (82, 82, 82), 'ghisa', 8, 12)  # la ghiria
    m.tube([(0, 280, 160), (0, 350, 168), (0, 366, 210), (0, 350, 252), (0, 280, 260)], 14, 'ghisa', 7)
    m.turn([(464, 44), (466, 52), (570, 52), (580, 44), (600, 44), (601, 4)], 'vaso', 12, (0, 0, 330))
    m.turn([(490, 52.4), (491, 54), (550, 54), (551, 52.4)], 'carta2', 12, (0, 0, 330))


# ---------------------------------------------------------------- radioamatore
def banco_radio(m, _):
    """il banco di chi parla con Vladivostok: ricevitore, trasmettitore, tasto del morse, cuffie"""
    tavolo(m, 560, 1200, 740)
    m.box(-250, 60, 742, 1010, -540, -20, 'martellato', 10)
    m.box(56, 66, 756, 996, -526, -34, 'martellato2', 3)
    m.box(64, 69, 890, 976, -500, -250, 'scala_', 2)
    m.box(68, 71, 896, 970, -392, -388, 'plast_r')
    for i in range(9):
        m.box(68, 70.4, 944, 962, -486 + 26 * i, -483 + 26 * i, 'nero')
    for y, z, r in ((836, -430, 38), (836, -300, 24), (836, -220, 24), (930, -170, 30), (930, -90, 30), (820, -130, 18), (820, -70, 18)):
        m.lathe((66, y, z), [(0, r), (18, r * 0.92), (22, r * 0.7), (22.5, 3)], 'nero', 'x', 12)
        m.box(86, 90, y, y + r * 0.8, z - 2, z + 2, 'smalto')
    m.box(-240, 30, 742, 930, 30, 390, 'grigio', 8)
    m.lathe((30, 850, 130), [(0, 50), (6, 50), (8, 44), (8.5, 3)], 'foto', 'x', 16)
    m.obox((40, 852, 124), (1.6, 30, 2), 'plast_r', rx=0.7)
    for i in range(4):
        m.lathe((30, 800, 230 + 40 * i), [(0, 12), (14, 11), (15, 3)], 'nero', 'x', 9)
        m.egg((32, 860, 230 + 40 * i), (5, 7, 7), 'plast_r' if i % 2 else 'scala_', 4, 7)
    for i in range(3):
        m.turn([(930, 24), (934, 27), (990, 27), (1010, 20), (1016, 4)], 'chiaro', 10, (-120, 0, 110 + 90 * i))  # le valvole fuori
        m.turn([(932, 10), (980, 12), (982, 3)], 'rame', 8, (-120, 0, 110 + 90 * i))
    m.box(110, 230, 742, 756, -150, -80, 'nero', 2)  # il tasto
    m.tube([(120, 772, -115), (226, 768, -115)], 4, 'ottone', 6)
    m.turn([(764, 13), (782, 15), (786, 6)], 'nero', 9, (222, 0, -115))
    n = 10  # le cuffie
    m.tube([(150 - 78 * math.sin(math.pi * i / n), 756, 170 + 76 * math.cos(math.pi * i / n)) for i in range(n + 1)], 6, 'grigio2', 5)
    for s in (-1, 1):
        m.turn([(742, 34), (746, 38), (770, 36), (776, 24), (777, 4)], 'nero', 12, (160, 0, 170 + s * 78))
    m.turn([(742, 40), (750, 42), (754, 12), (800, 9)], 'grigio2', 12, (170, 0, 330))  # il microfono
    m.tube([(170, 796, 330), (176, 900, 330), (186, 930, 330)], 7, 'cromato', 6)
    m.lump([(178, 920, 330, 10), (186, 944, 330, 25), (196, 976, 330, 27), (202, 996, 330, 12)], 'grigio', 0.02, 3, 9)
    m.obox((190, 746, -330), (74, 6, 104), 'carta', 1, ry=0.15)
    m.obox((190, 753, -330), (70, 1, 50), 'smalto', ry=0.15)
    m.tube([(200, 757, -290), (214, 757, -390)], 3.4, 'plast_r', 5)
    m.tube([(-240, 960, -60), (-262, 1200, -60), (-262, 1330, -40)], 5, 'nero', 5)
    # l'antenna a molla
    m.tube([(-200 + 34 * (1 - i / 80) * math.cos(i * 0.9), 1010 + 360 * i / 60, -420 + 34 * (1 - i / 80) * math.sin(i * 0.9)) for i in range(61)], 3, 'rame', 4)


def mappa_antenne(m, _):
    """il mappamondo appeso, con gli spilli e i fili dei collegamenti, e le cartoline degli altri radioamatori"""
    m.box(-24, -16, 1290, 1960, -560, 560, 'mare', 1)
    for y in (1284, 1966):
        m.tube([(-18, y, -580), (-18, y, 580)], 9, 'legno2', 6)
    land = (((-470, 1800), (-350, 1880), (-210, 1850), (-250, 1740), (-330, 1690), (-360, 1640), (-420, 1720)), ((-310, 1620), (-220, 1590), (-190, 1520), (-250, 1400), (-280, 1360), (-300, 1480)),
            ((-60, 1840), (30, 1890), (240, 1900), (440, 1860), (470, 1780), (380, 1700), (330, 1620), (250, 1660), (180, 1600), (120, 1690), (40, 1720), (-40, 1740)),
            ((-70, 1690), (40, 1700), (120, 1610), (90, 1540), (50, 1420), (10, 1400), (-10, 1540), (-80, 1600)), ((330, 1500), (420, 1530), (460, 1460), (400, 1410), (330, 1440)))
    for i, poly in enumerate(land):
        m.prism(poly, lambda z, y: (-18, y, z), lambda z, y: (-13, y, z), 'terre' if i % 2 else 'terre2')
    home = (-11, 1775, 60)
    for z, y in ((-380, 1790), (-250, 1500), (440, 1800), (400, 1460), (20, 1480), (300, 1650), (-20, 1800)):
        m.tube([home, (-8, y, z)], 2, 'plast_r', 3)
        m.egg((-7, y, z), (7, 8, 8), 'smalto', 4, 6)
    m.egg((-5, home[1], home[2]), (9, 11, 11), 'plast_r', 4, 7)
    rnd = random.Random(3)
    for i in range(8):  # le cartoline
        z, y = -500 + 143 * i, 1200 + 14 * rnd.uniform(-1, 1)
        m.obox((-20, y, z), (2, 42, 60), ('smalto', 'carta', 'carta3', 'pila2', 'smalto', 'carta2', 'carta', 'foto')[i], rx=rnd.uniform(-0.09, 0.09))
        m.box(-18, -15.6, y - 8, y + 8, z - 36, z + 30, ('plast_r', 'nero')[i % 2])


# ---------------------------------------------------------------- piccionaia
def piccione(m, at, yaw, seed, down=False):
    t = tip(m, at, yaw)
    c = 'piccione2' if seed % 3 == 0 else 'piccione'
    t.lump([(-120, 58, 0, 5), (-92, 62, 0, 18), (-50, 66, 0, 38), (0, 74, 0, 48), (36, 88, 0, 42), (52, 112, 0, 26), (56, 132, 0, 21)], c, 0.04, seed, 9)
    t.lump([(48, 104, 0, 29), (56, 126, 0, 23)], 'piccione3', 0.05, seed, 8)
    t.egg((62, 150, 0), (25, 22, 20), c, 6, 9)
    t.hull([(82, 154, -6), (82, 154, 6), (106, 144, 0), (82, 143, 0)], 'becco')
    for s in (-1, 1):
        t.egg((70, 154, s * 17), (5, 5, 4), 'plast_r', 3, 6)
        t.hull([(30, 104, s * 38), (-20, 92, s * 50), (-104, 62, s * 18), (-60, 52, s * 38), (20, 66, s * 46)], 'piccione3' if seed % 2 else 'piccione2')
        t.tube([(0, 30, s * 16), (6, 0, s * 18), (26, 0, s * 20)], 4, 'zampa', 4)


def gabbia_piccioni(m, _):
    """quattro gabbie di tavole e rete, coi piccioni viaggiatori"""
    for z in (-560, 0, 560):
        m.box(-240, 230, 120, 1440, z - 14, z + 14, 'cassa')
    for y in (120, 760, 1420):
        m.box(-240, 236, y, y + 24, -574, 574, 'cassa2', 2)
    m.box(-240, -228, 120, 1440, -560, 560, 'cassa')
    for x in (-210, 200):
        for z in (-530, 530):
            m.box(x - 24, x + 24, 0, 124, z - 24, z + 24, 'cassa2')
    for i in range(2):
        for j in range(2):
            y0, z0 = 144 + 640 * i, -546 + 560 * j
            y1, z1 = y0 + 616, z0 + 532
            for k in range(1, 8):
                m.tube([(222, y0, z0 + 532 * k / 8), (222, y1, z0 + 532 * k / 8)], 2.6, 'rete', 3)
            for k in range(1, 6):
                m.tube([(222, y0 + 616 * k / 6, z0), (222, y0 + 616 * k / 6, z1)], 2.6, 'rete', 3)
            m.box(214, 230, y0 + 20, y0 + 240, z0 + 150, z0 + 168, 'legno2')
            m.box(214, 230, y0 + 20, y0 + 240, z0 + 370, z0 + 388, 'legno2')
            m.obox((228, y0 + 130, z0 + 384), (9, 16, 14), 'ferro', 2)
            m.tube([(-20, y0 + 210, z0 + 6), (-20, y0 + 210, z1 - 6)], 11, 'legno', 6)
            for k in range(5):
                m.tube([(-150 + 40 * k, y0 + 4, z0 + 60 + 47 * ((k * 3) % 9)), (-90 + 40 * k, y0 + 10, z0 + 90 + 47 * ((k * 3) % 9))], 4, 'canna', 3)
    for i, (x, y, z, a) in enumerate(((-20, 366, -400, 0.4), (-20, 366, -190, -0.5), (30, 148, 260, 2.6), (-20, 1006, -300, 0.1), (-20, 1006, 200, -0.7), (-20, 1006, 400, 0.6), (60, 786, -420, 1.2))):
        piccione(m, (x, y, z), a, i + 1)
    for i in range(12):
        m.egg((60 + 14 * (i % 4), 1447, -500 + 90 * i), (16 + 5 * (i % 3), 4, 14), 'guano', 3, 6)
    m.obox((-60, 1466, 260), (90, 22, 130), 'carta', 3, ry=0.2)


def sacchi_mangime(m, _):
    m.lump([(0, 0, -140, 130), (0, 60, -140, 168), (-4, 230, -136, 160), (0, 390, -140, 142), (4, 440, -140, 150), (4, 452, -140, 140)], 'juta', 0.06, 3, 12)
    m.turn([(440, 132), (448, 126), (470, 60), (474, 4)], 'grano', 12, (4, 0, -140))
    m.lump([(10, 0, 190, 130), (10, 60, 190, 160), (0, 200, 194, 150), (4, 300, 196, 104), (6, 352, 196, 44), (8, 380, 196, 52), (8, 410, 196, 60), (8, 412, 196, 20)], 'juta2', 0.07, 5, 12)
    m.turn([(340, 48), (344, 52), (360, 52), (364, 46)], 'corda', 9, (6, 0, 196))
    m.obox((152, 210, 190), (4, 60, 66), 'carta3', 1)
    m.tube([(30, 480, -100), (110, 560, -60)], 10, 'legno', 6)
    m.lump([(-10, 462, -120, 30), (10, 470, -110, 36), (34, 486, -98, 20)], 'latta', 0.04, 2, 8)
    rnd = random.Random(5)
    for i in range(26):
        m.egg((rnd.uniform(140, 230), 4, rnd.uniform(-260, 60)), (6, 4, 6), 'grano', 3, 5)


# ---------------------------------------------------------------- sala prove
def tamburo(m, c, r, h, tilt=0.0, yaw=0.0, legs=0.0):
    t = tip(m, c, yaw, tilt=tilt)
    t.turn([(0, r - 6), (1, r), (h - 1, r), (h, r - 6)], 'fusto', 18)
    t.turn([(h - 14, r + 0.5), (h - 12, r + 6), (h + 5, r + 6), (h + 7, r), (h + 3, r - 4), (h + 2.6, 4)], 'cromato', 18)
    t.turn([(h + 2.7, r - 5), (h + 4.4, r - 7), (h + 4.6, 4)], 'pelle_t', 18)
    for i in range(6):
        a = TAU * i / 6
        t.tube([(math.cos(a) * (r + 5), h * 0.35, math.sin(a) * (r + 5)), (math.cos(a) * (r + 5), h, math.sin(a) * (r + 5))], 4, 'cromato', 4)
    if legs:
        for i in range(3):
            a = TAU * i / 3 + 0.5
            t.tube([(math.cos(a) * (r + 8), h * 0.5, math.sin(a) * (r + 8)), (math.cos(a) * (r + 20), -legs, math.sin(a) * (r + 20))], 7, 'cromato', 5)


def piatto(m, c, r, tilt, y0=0):
    m.tube([(c[0], 200, c[2]), (c[0], c[1], c[2])], 8, 'cromato', 6)
    for i in range(3):
        a = TAU * i / 3 + 0.3
        m.tube([(c[0], 330, c[2]), (c[0] + 190 * math.cos(a), 6, c[2] + 190 * math.sin(a))], 7, 'cromato', 5)
    t = tip(m, c, 0.5, tilt=tilt)
    t.turn([(0, r), (2, r), (12, r * 0.35), (22, r * 0.18), (26, 6), (24, 4)], 'ottone', 20)
    t.turn([(24, 8), (38, 8), (39, 3)], 'nero', 7)


def batteria_musica(m, _):
    """la batteria messa insieme coi pezzi della casa della cultura"""
    # la grancassa, coricata verso davanti
    m.lathe((-40, 270, 0), [(-190, 250), (-186, 262), (186, 262), (190, 250)], 'fusto', 'x', 22)
    for x in (-184, 184):
        m.lathe((-40 + x, 270, 0), [(-14, 262), (-12, 272), (12, 272), (14, 262), (14, 246), (8, 244), (7, 4)], 'nero', 'x', 22)
    m.lathe((158, 270, 0), [(-6, 246), (-1, 244), (0, 4)], 'pelle_t', 'x', 22)
    m.prism([(-150 + 300 * i / 5, 40 * (1 if i % 2 else -1)) for i in range(6)] + [(150 - 300 * i / 5, 40 * (1 if (5 - i) % 2 else -1) - 26) for i in range(6)], lambda z, y: (157, 290 + y, z), lambda z, y: (161, 290 + y, z), 'plast_r')
    for s in (-1, 1):
        m.tube([(100, 150, s * 240), (150, 4, s * 300)], 8, 'cromato', 5)
    tamburo(m, (-60, 560, -160), 130, 180, 0.35)
    tamburo(m, (-60, 560, 160), 140, 190, 0.35)
    m.tube([(-60, 520, 0), (-60, 700, 0)], 10, 'cromato', 6)
    m.tube([(-60, 660, -60), (-60, 660, 60)], 8, 'cromato', 6)
    tamburo(m, (-280, 250, 430), 200, 340, legs=246)
    tamburo(m, (-330, 520, -380), 172, 130, 0.0)
    m.tube([(-330, 60, -380), (-330, 520, -380)], 9, 'cromato', 6)
    for i in range(3):
        a = TAU * i / 3
        m.tube([(-330, 300, -380), (-330 + 170 * math.cos(a), 6, -380 + 170 * math.sin(a))], 7, 'cromato', 5)
        m.tube([(-330, 440, -380), (-330 + 160 * math.cos(a), 520, -380 + 160 * math.sin(a))], 7, 'cromato', 5)
    piatto(m, (-120, 1150, -430), 210, 0.25)
    piatto(m, (-160, 1080, 460), 190, 0.3)
    m.tube([(-420, 660, -460), (-250, 672, -300)], 7, 'legno', 5)
    m.tube([(-420, 660, -300), (-240, 672, -450)], 7, 'legno', 5)
    m.turn([(0, 26), (400, 22), (402, 130), (420, 150), (470, 150), (482, 120), (484, 4)], 'nero', 14, (-560, 0, 0))
    m.turn([(0, 160), (12, 160), (26, 30)], 'grigio2', 14, (-560, 0, 0))


def amplificatore(m, _):
    """l'amplificatore di una scuola, con la chitarra elettrica appoggiata"""
    m.box(-170, 150, 0, 640, -330, 200, 'bordo_a', 12)
    m.box(148, 156, 40, 480, -300, 170, 'tela_a', 3)
    for z in (-180, 50):
        m.lathe((156, 260, z), [(0, 104), (3, 104), (3.4, 90), (-1, 88), (-1.2, 4)], 'grigio2', 'x', 18)
        m.lathe((155, 260, z), [(0, 34), (6, 26), (8, 4)], 'nero', 'x', 12)
    m.box(148, 157, 510, 610, -300, 170, 'cromato', 3)
    for i in range(6):
        m.lathe((157, 560, -260 + 74 * i), [(0, 17), (16, 15), (17, 3)], 'nero', 'x', 9)
    m.egg((160, 590, 140), (5, 8, 8), 'plast_r', 4, 7)
    m.tube([(-40, 640, -160), (-40, 676, -150), (-40, 680, 20), (-40, 640, 30)], 10, 'nero', 5)
    m.obox((-20, 650, -240), (60, 10, 50), 'carta', 1, ry=0.3)

    class L(Mm):  # la chitarra, in piedi e un po' inclinata
        def __init__(self):
            pass

        def add(self, verts, faces, mat, closed=True):
            a = 0.2
            return m.add([(x * math.cos(a) - y * math.sin(a) + 190, x * math.sin(a) + y * math.cos(a) + 16, z + 330) for x, y, z in verts], faces, mat, closed)
    g = L()
    body = [(-20, 0), (60, 6), (118, 50), (128, 120), (96, 190), (104, 250), (130, 330), (112, 378), (84, 350), (50, 300), (-30, 300), (-64, 350), (-98, 356), (-104, 300), (-92, 230), (-112, 150), (-122, 80), (-90, 22)]
    g.loft([[(-20, y, z) for z, y in K.offset(body, 8)], [(-14, y, z) for z, y in body], [(14, y, z) for z, y in body], [(20, y, z) for z, y in K.offset(body, 8)]], 'chitarra')
    g.box(20, 24, 70, 290, -50, 62, 'smalto', 2)
    for y in (130, 190, 250):
        g.box(24, 30, y, y + 22, -40, 40, 'nero', 2)
    g.box(10, 28, 280, 900, -26, 26, 'chitarra2', 4)
    for i in range(12):
        g.box(28, 30, 320 + 46 * i, 324 + 46 * i, -25, 25, 'cromato')
    g.obox((14, 966, 4), (10, 78, 40), 'chitarra', 4, rx=0.1)
    for i in range(6):
        g.egg((14, 910 + 24 * i, 50 + 2 * i), (7, 8, 11), 'cromato', 3, 6)
    for i in range(4):
        g.tube([(33, 90, -18 + 12 * i), (31, 900, -16 + 11 * i)], 1.6, 'cromato', 3)
    m.tube([(170, 560, -260), (240, 300, -200), (260, 14, -60), (240, 12, 160), (280, 14, 260), (230, 80, 380)], 6, 'nero', 5)


def cartoni_uova(m, _):
    """i cartoni delle uova al muro, perché la vicina non senta (sente lo stesso). Da parete"""
    rnd = random.Random(9)
    for i in range(4):
        for j in range(3):
            if (i, j) == (3, 0):
                continue
            z, y, a = -465 + 310 * i, 1230 + 300 * j, rnd.uniform(-0.05, 0.05)
            c = 'cartone' if (i + j) % 2 else 'cartone2'
            m.obox((-22, y, z), (5, 143, 148), c, 1, rx=a)
            for u in range(4):
                for v in range(4):
                    du, dv = -108 + 72 * u, -108 + 72 * v
                    yy, zz = y + dv * math.cos(a) - du * math.sin(a), z + du * math.cos(a) + dv * math.sin(a)
                    a4 = ((-1, -1), (1, -1), (1, 1), (-1, 1))
                    m.add([(-18, yy + 33 * s, zz + 33 * q) for s, q in a4] + [(24, yy + 8 * s, zz + 8 * q) for s, q in a4],
                          [(4, 5, 6, 7)] + [(w, (w + 1) % 4, 4 + (w + 1) % 4, 4 + w) for w in range(4)], c)
    m.obox((-14, 1540, 160), (3, 150, 105), 'carta2', rx=-0.06)
    m.obox((-10, 1580, 156), (2, 60, 80), 'nero', rx=-0.06)
    m.obox((-9, 1464, 164), (2, 16, 84), 'smalto', rx=-0.06)


ALL = {
    'banco-mosto': banco_mosto, 'cassa-bottiglie': cassa_bottiglie, 'banco-piantine': banco_piantine, 'vasca-pomodori': vasca_pomodori, 'banco-oscura': banco_oscura, 'filo-foto': filo_foto,
    'panca-pesi': panca_pesi, 'spalliera': spalliera, 'manubri': manubri, 'banco-radio': banco_radio, 'mappa-antenne': mappa_antenne, 'gabbia-piccioni': gabbia_piccioni,
    'sacchi-mangime': sacchi_mangime, 'batteria-musica': batteria_musica, 'amplificatore': amplificatore, 'cartoni-uova': cartoni_uova,
}

if '--' in sys.argv:
    Q.run(os.path.abspath(sys.argv[sys.argv.index('--') + 1]), {k: {'': f} for k, f in ALL.items()}, os.path.join(HERE, 'tema.blend'), 2.4, 45, {'clay': 'roba', 'colore': 'colore_legno'})
