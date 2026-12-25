# Gli abbellimenti del garage che si muovono (client/src/garage/decor/): come quelli di casa, ma tenuti bene e coi pezzi
# staccati (`pezzo_…`). Davanti +x; quelli a muro hanno il muro in x 0. Le lancette puntano alle dodici.
#   blender -b --factory-startup --python blender/casa/rifai.py -- lusso [id ...]
import math
from mathutils import Matrix, Vector
from povero import Pezzo, fk, scala, misto, mobile, NERO, CROMO, FERRO

OTTONE = (0.72, 0.55, 0.24)
NOCE = (0.34, 0.19, 0.1)
NOCE_C = (0.5, 0.3, 0.16)
AVORIO = (0.88, 0.84, 0.7)
VERDE = (0.36, 0.58, 0.55)
Q = 'x+'


def davanti(x, y, z=0.0):
    """porta in piedi, rivolto a +x, quello che si fa al tornio"""
    return Matrix.Translation((x, y, z)) @ Matrix.Rotation(-math.pi / 2, 4, 'Z')


def lancetta(tag, x, y, lunga, larga, r, col):
    L = Pezzo(1, 0, terra=False)
    L.facce([(x, y - lunga * 0.18, larga * 0.5), (x, y - lunga * 0.18, -larga * 0.5), (x, y + lunga * 0.6, -larga * 0.8), (x, y + lunga, 0), (x, y + lunga * 0.6, larga * 0.8)], [(0, 1, 2, 3, 4)], NERO)
    mobile(tag, (x, y, 0), r, col, [(L, 'piatto_' + tag, 0)])


def ventilatore():
    """a piantana, di plastica verdina e cromo: `testa` gira di qua e di là, `pale` fa vento"""
    r, col = fk.root('ventilatore-garage')
    P, H, B = Pezzo(631, 0.2), Pezzo(632, 0.15), Pezzo(633, 0.1)
    P.tornio(0, 0, [(0.2, 0), (0.2, 0.02), (0.17, 0.045), (0.05, 0.065), (0.03, 0.12)], VERDE, 16)
    P.cerchio((0, 0.022, 0), 0.2, 0.007, CROMO, 'y', 5, 18)
    P.tubo((0, 0.06, 0), (0, 1.06, 0), 0.015, CROMO, 9)
    P.tornio(0, 0, [(0.025, 0.56), (0.028, 0.58), (0.028, 0.62), (0.025, 0.64)], scala(VERDE, 0.8), 10)
    for i, c in enumerate(((0.75, 0.2, 0.14), AVORIO, AVORIO)):
        P.asse(0.085, 0.115, 0.047, 0.06, -0.045 + i * 0.035, -0.02 + i * 0.035, c, gira=(0, 0, -0.17))
    H.tornio(0, 0, [(0.03, -0.17), (0.062, -0.15), (0.072, -0.1), (0.072, -0.03), (0.045, 0.0)], VERDE, 14, at=davanti(0, 1.13))
    H.tornio(0, 0, [(0.075, -0.085), (0.075, -0.075)], CROMO, 14, at=davanti(0, 1.13))
    H.tornio(0, 0, [(0.032, 1.03), (0.03, 1.08)], scala(VERDE, 0.8), 10)
    c = Vector((0, 1.13, 0))
    for x, rr, q in ((0.03, 0.235, 0.0075), (0.115, 0.235, 0.0075), (0.0725, 0.25, 0.006), (0.15, 0.1, 0.004), (0.14, 0.165, 0.004)):
        H.cerchio((x, 1.13, 0), rr, q, CROMO, 'x', 4, 24)
    for i in range(18):
        a = i * math.pi / 9
        d = Vector((0, math.sin(a), math.cos(a)))
        X = lambda x, k: c + d * k + Vector((x, 0, 0))
        H.giro([X(0.157, 0.04), X(0.15, 0.1), X(0.14, 0.165), X(0.115, 0.235), X(0.0725, 0.25), X(0.03, 0.235), X(0.01, 0.06)], 0.0026, CROMO, 3)
    H.tornio(0, 0, [(0.045, 0), (0.042, 0.012), (0.0, 0.018)], (0.75, 0.2, 0.14), 14, at=davanti(0.152, 1.13))
    for i in range(4):
        g = Matrix.Translation((0.072, 1.13, 0)) @ Matrix.Rotation(i * math.pi / 2, 4, 'X')
        v = [(-0.014, 0.025, -0.022), (-0.026, 0.1, -0.078), (-0.026, 0.18, -0.085), (-0.01, 0.212, -0.02), (0.014, 0.2, 0.05), (0.022, 0.12, 0.055), (0.014, 0.025, 0.022)]
        B.facce([Vector(p) for p in v], [(0, 1, 2, 3, 4, 5, 6), (6, 5, 4, 3, 2, 1, 0)], lambda p: scala((0.5, 0.74, 0.7), 0.85 + p.y), g)
    B.tornio(0, 0, [(0.036, -0.02), (0.036, 0.025), (0.0, 0.035)], scala(VERDE, 0.7), 12, at=davanti(0.072, 1.13))
    P.fai('ventilatore', r, col)
    mobile('testa', (0, 1.06, 0), r, col, [(H, 'gabbia')])
    mobile('pale', (0.072, 1.13, 0), r, col, [(B, 'eliche')])


def cucu():
    """casetta della foresta: l'`uccello` esce da dietro lo `sportello`, il `pendolo` a foglia va, i pesi sono pigne"""
    r, col = fk.root('cucu-garage')
    P, U, S, D = (Pezzo(470 + i, 0.2, terra=False) for i in range(4))
    # la cassa ha il buco dello sportellino: fondo, fianchi, sotto, e la facciata a pezzi
    P.asse(0, 0.012, 1.6, 1.87, -0.12, 0.12, NOCE)
    for s in (-1, 1):
        P.asse(0.01, 0.13, 1.6, 1.87, min(s * 0.12, s * 0.105), max(s * 0.12, s * 0.105), NOCE)
        P.asse(0.115, 0.13, 1.785, 1.87, min(s * 0.034, s * 0.11), max(s * 0.034, s * 0.11), NOCE)
    P.asse(0.01, 0.13, 1.59, 1.605, -0.125, 0.125, NOCE_C, smusso=0.003)
    P.asse(0.115, 0.13, 1.6, 1.787, -0.11, 0.11, NOCE)
    P.asse(0.02, 0.03, 1.78, 1.88, -0.05, 0.05, (0.05, 0.035, 0.03))
    P.facce([(x, y, z) for x in (0.0, 0.13) for y, z in ((1.86, -0.12), (1.86, 0.12), (1.965, 0.0))], [(0, 1, 2), (5, 4, 3)], NOCE)
    for s in (-1, 1):  # le due falde, e le scandole
        g = Matrix.Translation((0, 1.98, 0)) @ Matrix.Rotation(s * 0.72, 4, 'X')
        P.asse(-0.0, 0.17, -0.012, 0.01, 0 if s > 0 else -0.21, 0.21 if s > 0 else 0, NOCE_C, at=g, smusso=0.003)
        for i in range(4):
            a, b = sorted((s * (0.045 + i * 0.05), s * (0.052 + i * 0.05)))
            P.asse(0.0, 0.174, 0.009, 0.016, a, b, scala(NOCE, 0.8), at=g)
        # foglie intagliate ai lati
        for i in range(4):
            y = 1.63 + i * 0.055
            v = Matrix.Translation((0.132, y, s * (0.112 + 0.012 * (i % 2)))) @ Matrix.Rotation(s * (0.9 - i * 0.2), 4, 'X')
            P.palla(0, 0.02, 0, 0.012, 0.034, 0.017, (0.24, 0.36, 0.15) if i % 2 else (0.3, 0.42, 0.18), 6, 4, at=v)
        P.palla(0.137, 1.862, s * 0.075, 0.012, 0.012, 0.012, (0.62, 0.12, 0.1), 7, 5)
    P.palla(0.15, 1.99, 0, 0.022, 0.02, 0.02, (0.62, 0.12, 0.1), 8, 5)
    P.tornio(0, 0, [(0.074, 0), (0.07, 0.01)], NOCE_C, 20, at=davanti(0.129, 1.7))
    P.tornio(0, 0, [(0.062, 0), (0.06, 0.004)], AVORIO, 20, at=davanti(0.139, 1.7))
    F = Pezzo(3, 0, terra=False)
    for i in range(12):
        a = i * math.pi / 6
        F.rett(Q, (0.1445, 1.7 + 0.05 * math.cos(a), -0.05 * math.sin(a)), 0.005, 0.016 if i % 3 == 0 else 0.009, NERO, gira=-a)
    for z, y0 in ((-0.06, 1.17), (0.06, 1.3)):
        P.giro([(0.06, 1.6, z), (0.06, y0, z)], 0.0032, OTTONE, 4)
        P.tornio(0.06, z, [(0.0, y0 - 0.12), (0.016, y0 - 0.1), (0.026, y0 - 0.055), (0.022, y0 - 0.02), (0.006, y0)], NOCE, 8)
        for k in range(4):
            P.cerchio((0.06, y0 - 0.095 + k * 0.022, z), (0.019, 0.025, 0.026, 0.023)[k], 0.004, NOCE_C, 'y', 3, 8)
    # il pendolo: asticella e foglia di ottone
    D.asse(0.032, 0.037, 1.36, 1.6, -0.004, 0.004, OTTONE)
    D.palla(0.036, 1.35, 0, 0.006, 0.042, 0.03, OTTONE, 9, 5)
    # l'uccellino, chiuso dentro: esce lungo +x
    U.palla(0.075, 1.82, 0, 0.026, 0.017, 0.016, (0.2, 0.4, 0.62), 8, 6)
    U.palla(0.095, 1.837, 0, 0.0145, 0.014, 0.013, (0.24, 0.46, 0.68), 8, 6)
    U.palla(0.083, 1.812, 0, 0.018, 0.012, 0.0125, (0.85, 0.5, 0.2), 8, 5)
    U.tornio(0, 0, [(0.006, 0), (0.0, 0.02)], (0.9, 0.62, 0.15), 5, at=davanti(0.106, 1.836))
    for s in (-1, 1):
        U.palla(0.102, 1.841, s * 0.0105, 0.003, 0.003, 0.003, NERO, 5, 4)
        U.palla(0.068, 1.824, s * 0.0155, 0.02, 0.01, 0.004, (0.14, 0.3, 0.5), 6, 4)
    U.asse(0.03, 0.055, 1.818, 1.826, -0.009, 0.009, (0.14, 0.3, 0.5))
    U.tubo((-0.05, 1.808, 0), (0.075, 1.808, 0), 0.004, NOCE_C, 5)
    S.asse(0.13, 0.136, 1.788, 1.862, -0.033, 0.033, NOCE_C, smusso=0.002)
    S.palla(0.139, 1.825, -0.022, 0.004, 0.004, 0.004, OTTONE, 6, 4)
    P.fai('casetta', r, col)
    F.fai('piatto_ore', r, col, 0)
    mobile('uccello', (0.075, 1.82, 0), r, col, [(U, 'cuculo')])
    mobile('sportello', (0.13, 1.825, 0.033), r, col, [(S, 'anta')])
    mobile('pendolo', (0.034, 1.6, 0), r, col, [(D, 'foglia')])
    lancetta('ore', 0.1465, 1.7, 0.033, 0.008, r, col)
    lancetta('minuti', 0.1485, 1.7, 0.05, 0.006, r, col)


def pendolo():
    """di noce lucidata, col fondo buio dietro al pendolo d'ottone e i due pesi"""
    r, col = fk.root('pendolo-garage')
    P, D, V = Pezzo(511, 0.15), Pezzo(512, 0.05, terra=False), Pezzo(3, 0, terra=False)
    P.asse(-0.15, 0.15, 0, 0.09, -0.26, 0.26, scala(NOCE, 0.8), smusso=0.01)
    P.asse(-0.14, 0.13, 0.09, 0.4, -0.235, 0.235, NOCE, smusso=0.008)
    P.asse(0.128, 0.14, 0.14, 0.35, -0.18, 0.18, NOCE_C, smusso=0.008)
    P.asse(-0.15, 0.145, 0.4, 0.43, -0.25, 0.25, NOCE_C, smusso=0.008)
    # il fusto: cavo davanti
    P.asse(-0.13, -0.02, 0.43, 1.34, -0.2, 0.2, (0.1, 0.055, 0.035))
    for s in (-1, 1):
        P.asse(-0.13, 0.12, 0.43, 1.34, min(s * 0.165, s * 0.2), max(s * 0.165, s * 0.2), NOCE, n=(1, 3, 1))
        P.tubo((0.122, 0.45, s * 0.185), (0.122, 1.32, s * 0.185), 0.011, NOCE_C, 8)
        P.tornio(0.13, s * 0.225, [(0.018, 1.36), (0.012, 1.4), (0.014, 1.6), (0.012, 1.83), (0.018, 1.87)], OTTONE, 8)
    for y0, y1 in ((0.43, 0.47), (1.3, 1.34)):
        P.asse(-0.13, 0.12, y0, y1, -0.2, 0.2, NOCE)
    P.asse(-0.15, 0.15, 1.34, 1.365, -0.26, 0.26, NOCE_C, smusso=0.008)
    P.asse(-0.14, 0.12, 1.365, 1.87, -0.235, 0.235, NOCE, smusso=0.006)
    P.asse(-0.15, 0.15, 1.87, 1.9, -0.26, 0.26, NOCE_C, smusso=0.008)
    arco = [(-0.24, 1.9), (0.24, 1.9), (0.22, 1.95), (0.12, 1.97), (0.06, 2.03), (0, 2.05), (-0.06, 2.03), (-0.12, 1.97), (-0.22, 1.95)]
    n = len(arco)
    P.facce([(x, y, z) for x in (-0.12, 0.13) for z, y in arco], [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1))] + [(i, n + i, n + (i + 1) % n, (i + 1) % n) for i in range(n)], NOCE_C)
    P.palla(0.132, 1.96, 0, 0.012, 0.028, 0.028, OTTONE, 10, 5)
    # il quadrante
    P.asse(0.118, 0.13, 1.395, 1.845, -0.21, 0.21, OTTONE, smusso=0.004)
    P.tornio(0, 0, [(0.185, 0), (0.18, 0.01)], AVORIO, 28, at=davanti(0.129, 1.62))
    for z, y in ((0.18, 1.815), (-0.18, 1.815), (0.18, 1.425), (-0.18, 1.425)):
        P.palla(0.132, y, z, 0.008, 0.02, 0.02, scala(OTTONE, 1.15), 8, 4)
    for i in range(12):
        a = i * math.pi / 6
        V.rett(Q, (0.1405, 1.62 + 0.15 * math.cos(a), -0.15 * math.sin(a)), 0.011, 0.04 if i % 3 == 0 else 0.022, NERO, gira=-a)
    for i in range(60):
        a = i * math.pi / 30
        V.rett(Q, (0.1405, 1.62 + 0.174 * math.cos(a), -0.174 * math.sin(a)), 0.003, 0.006, NERO, gira=-a)
    P.tornio(0, 0, [(0.012, 0), (0.0, 0.012)], OTTONE, 8, at=davanti(0.146, 1.62))
    for z, y in ((-0.1, 0.86), (0.1, 0.98)):
        P.giro([(0.02, 1.32, z), (0.02, y, z)], 0.003, OTTONE, 4)
        P.tornio(0.02, z, [(0.006, y - 0.18), (0.024, y - 0.17), (0.026, y - 0.03), (0.022, y - 0.01), (0.006, y)], OTTONE, 12)
    D.asse(0.066, 0.072, 0.68, 1.3, -0.007, 0.007, OTTONE)
    D.tornio(0, 0, [(0.075, -0.006), (0.078, 0.0), (0.06, 0.012), (0.0, 0.018)], OTTONE, 22, at=davanti(0.069, 0.64))
    P.fai('cassa', r, col)
    V.fai('piatto_ore', r, col, 0)
    mobile('pendolo', (0.069, 1.3, 0), r, col, [(D, 'disco')])
    lancetta('ore', 0.143, 1.62, 0.095, 0.014, r, col)
    lancetta('minuti', 0.145, 1.62, 0.15, 0.01, r, col)


ASSETS = {'ventilatore-garage': ventilatore, 'cucu-garage': cucu, 'pendolo-garage': pendolo}
