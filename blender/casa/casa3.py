# Il resto della roba sparsa per le case (24 dicembre): sedie coi vestiti, conserve, scatoloni, stufa a legna, stendino.
# Erano in codice (catalog/casa/), con le stesse misure; quasi tutti adesso pesano meno.
#   blender -b --factory-startup --python blender/casa/rifai.py -- casa3 [id ...]
import math, random
from mathutils import Matrix, Vector
import povero as T
from povero import (Pezzo, fk, scala, misto, ruggine, giro_xyz, scatola_cartone, gamba, N, N_S, N_C, LEGNO, LEGNO_S, LEGNO_C, GRIGIO, FERRO, FERRO_S,
                    RUGGINE, RUGGINE_C, SMALTO, NERO, CARTONE, CARTA, SCOTCH, NASTRO, TELA, CROMO, MUFFA, GOMMAPIUMA)

COTTO = (0.5, 0.28, 0.18)
VERDE = (0.22, 0.29, 0.15)
SECCO = (0.42, 0.34, 0.17)

MISURE = {
    'sgabello': (-0.17, 0.17, 0, 0.45, -0.17, 0.17),
    'tavolo-cucina': (-0.5, 0.5, 0, 0.775, -0.45, 0.45),
    'sedia-vestiti': (-0.24, 0.22, 0, 0.982, -0.23, 0.23),
    'ventilatore': (-0.18, 0.18, 0, 1.362, -0.241, 0.241),
    'scatoloni': (-0.221, 0.221, 0, 0.706, -0.203, 0.319),
    'cassetta-patate': (-0.18, 0.18, 0, 0.52, -0.272, 0.272),
    'paravento': (-0.097, 0.097, 0, 1.7, -0.634, 0.634),
    'dispensa': (-0.18, 0.18, 0, 1.79, -0.52, 0.52),
    'pianta': (-0.36, 0.36, 0, 1.16, -0.36, 0.36),
    'damigiane': (-0.212, 0.193, 0, 0.64, -0.392, 0.37),
    'stendino': (-0.215, 0.215, 0, 0.911, -0.512, 0.512),
    'mappamondo': (-0.288, 0.288, 0, 1.068, -0.21, 0.21),
    'asse-stiro': (-0.18, 0.18, 0, 0.965, -0.5, 0.56),
    'cucina-economica': (-0.3, 0.33, 0, 2.45, -0.45, 0.45),
    'dondolo': (-0.41, 0.41, 0.0, 1.128, -0.29, 0.29),
    'pila-roba-alta-a': (-0.291, 0.293, 0, 1.95, -0.54, 0.54),
    'pila-roba-alta-b': (-0.291, 0.293, 0, 1.95, -0.54, 0.54),
    'pila-roba-bassa-a': (-0.291, 0.29, 0, 1.05, -0.54, 0.54),
    'pila-roba-bassa-b': (-0.291, 0.29, 0, 1.05, -0.54, 0.54),
    'vaso-grande': (-0.173, 0.185, 0, 1.375, -0.176, 0.177),
    'passeggino': (-0.53, 0.501, 0, 0.9, -0.265, 0.265),
    'materasso': (-0.95, 0.95, 0, 0.28, -0.42, 0.45),
    'bici-appesa': (-0.08, 0.32, 1.167, 2.005, -0.833, 0.833),
    'tavolo-tondo': (-0.41, 0.41, 0, 1.04, -0.41, 0.41),
}


def sgabello():
    r, col = fk.root('sgabello')
    P, S = Pezzo(601, 0.6), Pezzo(602, 0.6, terra=False)
    S.tornio(0, 0, [(0.15, 0.4), (0.17, 0.41), (0.165, 0.44), (0.1, 0.45)], N, 8, at=giro_xyz((0.02, 0, -0.02), (0, 0.42, 0)))
    P.facce([(0.05, 0.4515, 0.02), (0.02, 0.4515, 0.09), (-0.04, 0.4515, 0.06), (-0.01, 0.4515, 0.0)], [(3, 2, 1, 0)], GOMMAPIUMA)  # la finta pelle è scoppiata
    for i in range(3):
        a = i * 2.094 + 0.5
        P.tubo((0.09 * math.cos(a), 0.41, 0.09 * math.sin(a)), (0.15 * math.cos(a), 0, 0.15 * math.sin(a)), 0.0145, ruggine((0.42, 0.42, 0.4), 0, 0.3, 0.8), 4)
    P.cerchio((0, 0.17, 0), 0.118, 0.007, FERRO, 'y', 3, 9)
    P.fai('gambe', r, col)
    S.fai('colore_seduta', r, col)


def tavolo_cucina():
    """formica scheggiata, la cerata a quadri consumata nel mezzo, una zeppa sotto una gamba, il cassetto che non chiude"""
    r, col = fk.root('tavolo-cucina')
    P, S, F = Pezzo(611, 0.6), Pezzo(612, 0.5, terra=False), Pezzo(613, 0.5, terra=False)
    S.asse(-0.5, 0.5, 0.735, 0.768, -0.45, 0.45, N, smusso=0.012, spigolo=N_S)
    fe = ruggine((0.42, 0.42, 0.39), 0, 0.35, 0.8)
    for x in (-0.44, 0.44):
        for z in (-0.39, 0.39):
            giu = 0.012 if (x > 0 and z > 0) else 0
            P.asse(x - 0.022, x + 0.022, giu, 0.735, z - 0.022, z + 0.022, fe, n=(1, 2, 1), gira=(0.012 if z > 0 else -0.01, 0, 0))
    P.asse(0.39, 0.49, 0, 0.013, 0.33, 0.45, CARTONE, gira=(0, 0.3, 0))
    for x in (-0.42, 0.42):
        P.asse(x - 0.01, x + 0.01, 0.65, 0.735, -0.38, 0.38, LEGNO_S)
    for z in (-0.37, 0.37):
        P.asse(-0.42, 0.42, 0.65, 0.735, z - 0.01, z + 0.01, LEGNO_S)
    P.asse(0.4, 0.468, 0.66, 0.73, -0.16, 0.16, LEGNO, gira=(0.03, 0.04, 0))
    P.tubo((0.465, 0.695, 0.0), (0.49, 0.695, 0.0), 0.013, CROMO, 5)
    q = lambda u, v: misto(((0.52, 0.2, 0.17), (0.66, 0.6, 0.48))[(int(v * 8 + 0.01) + int(u * 7 + 0.01)) % 2], (0.55, 0.49, 0.38), 0.75 * max(0, 1 - ((u - 0.5) ** 2 + (v - 0.55) ** 2) * 9))
    F.telo(lambda v, u: Vector((-0.44 + 0.86 * u, 0.7705, -0.41 + 0.8 * v + 0.02 * u)), 7, 8, lambda v, u: q(v, u), quadri=True)
    F.macchia('y+', (0.2, 0.7725, -0.22), 0.05, 0.05, (0.2, 0.13, 0.09), 9, 0.15)  # dove ci hanno posato la padella
    F.macchia('y+', (0.2, 0.7735, -0.22), 0.036, 0.036, (0.42, 0.3, 0.2), 9, 0.15)
    F.nastro('y+', (-0.35, 0.7735, 0.1), (-0.22, 0.7735, 0.3), 0.045, SCOTCH)
    P.asse(-0.02, 0.0, 0.7735, 0.775, 0.42, 0.44, CARTA)
    P.fai('gambe', r, col)
    S.fai('colore_piano', r, col)
    F.fai('piatto_cerata', r, col, 0)


def sedia_vestiti():
    """la sedia non si vede quasi più: giacca, maglioni, una manica e un calzino"""
    r, col = fk.root('sedia-vestiti')
    P, W = Pezzo(621, 0.6), Pezzo(622, 0.6)
    for x, z, d in ((0.17, 0.17, 1), (0.17, -0.17, 1), (-0.18, 0.17, 0), (-0.18, -0.17, 0)):
        W.asse(x - 0.019, x + 0.019, 0, 0.44 if d else 0.95, z - 0.019, z + 0.019, N, gira=(0, 0, 0.0 if d else 0.04))
    W.asse(-0.2, 0.2, 0.43, 0.465, -0.2, 0.2, N)
    for y in (0.2,):
        W.asse(-0.17, 0.17, y, y + 0.025, 0.16, 0.18, N_S)
        W.asse(-0.17, 0.17, y, y + 0.025, -0.18, -0.16, N_S)
    # la giacca sullo schienale: davanti, le spalle, dietro, con le maniche giù
    gia = (0.25, 0.28, 0.33)

    def giacca(u, v):  # u: da davanti in basso a dietro in basso, v: di lato
        s = v * 2 - 1
        x, y = ((-0.125, 0.6), (-0.13, 0.8), (-0.155, 0.965), (-0.205, 0.982), (-0.235, 0.85), (-0.24, 0.56))[round(u * 5)]
        return Vector((x + 0.012 * math.sin(s * 8 + y * 5), y - 0.05 * abs(s) ** 2, s * (0.225 - 0.02 * (y < 0.7))))
    P.telo(lambda v, u: giacca(u, v), 4, 5, lambda v, u: scala(gia, 0.85 + 0.4 * abs(math.sin(v * 9))), doppio=True)
    for s in (-1, 1):
        P.giro([(-0.18, 0.92, s * 0.185), (-0.14, 0.7, s * 0.2), (-0.1, 0.5, s * 0.195)], 0.036, scala(gia, 0.8), 5, r1=0.03)
    P.cuscino(0.02, 0.53, 0.0, 0.38, 0.14, 0.39, (0.47, 0.41, 0.32), n=(3, 1, 3), tondo=0.45, gira=(0.05, 0.2, 0.04))
    P.cuscino(0.05, 0.61, -0.03, 0.27, 0.1, 0.3, (0.45, 0.21, 0.18), n=(3, 1, 3), tondo=0.4, gira=(-0.08, -0.4, 0))
    P.cuscino(0.0, 0.67, 0.05, 0.2, 0.07, 0.17, (0.28, 0.34, 0.27), n=(2, 1, 2), tondo=0.4, gira=(0.1, 0.5, 0.1))
    P.giro([(0.12, 0.6, 0.06), (0.2, 0.56, 0.08), (0.205, 0.4, 0.09), (0.19, 0.22, 0.08)], 0.032, (0.47, 0.41, 0.32), 5, r1=0.024)
    P.giro([(0.14, 0.58, -0.12), (0.21, 0.54, -0.13), (0.205, 0.42, -0.14)], 0.02, (0.55, 0.52, 0.43), 4)
    W.fai('colore_legno', r, col)
    P.fai('vestiti', r, col)


def ventilatore():
    """il ventilatore di plastica ingiallita: una pala col nastro, la gabbia storta, un mattone sulla base"""
    r, col = fk.root('ventilatore')
    P = Pezzo(631, 0.5)
    b = (0.42, 0.52, 0.49)
    P.tornio(0, 0, [(0.18, 0), (0.175, 0.025), (0.05, 0.05)], scala(b, 0.9), 9)
    T.mattone(P, -0.06, 0.04, 0.05, 0.4)
    P.tubo((0, 0.04, 0), (0.005, 1.05, 0), 0.016, ruggine((0.5, 0.5, 0.47), 0, 0.5, 0.7), 5)
    P.tornio(0.003, 0, [(0.026, 0.55), (0.026, 0.63)], SCOTCH, 6)
    P.tornio(0, 0, [(0.05, -0.16), (0.07, -0.13), (0.07, -0.02), (0.04, 0.0)], b, 7, at=Matrix.Translation((0.0, 1.12, 0)) @ Matrix.Rotation(-math.pi / 2, 4, 'Z'))
    for x, rr in ((0.03, 0.235), (0.1, 0.23)):
        P.cerchio((x, 1.121, 0), rr, 0.0065, CROMO, 'x', 3, 12, schiaccia=1.0 if x < 0.05 else 0.97)
    P.cerchio((0.15, 1.12, 0), 0.05, 0.006, CROMO, 'x', 3, 6)
    for i in range(6):
        a = i * math.pi / 3 + 0.2
        d = Vector((0, math.sin(a), math.cos(a)))
        if i != 4:
            P.filo(Vector((0.15, 1.12, 0)) + d * 0.05, Vector((0.1, 1.121, 0)) + d * 0.225, 0.003, CROMO, 0.0, 1)
        P.filo(Vector((0.02, 1.12, 0)) + d * 0.05, Vector((0.03, 1.121, 0)) + d * 0.23, 0.003, CROMO, 0.0, 1)
    for i in range(3):
        a = i * 2.094 + 0.4
        g = Matrix.Translation((0.065, 1.12, 0)) @ Matrix.Rotation(a, 4, 'X')
        P.facce([Vector(p) for p in ((-0.012, 0.02, -0.02), (-0.022, 0.19, -0.075), (-0.005, 0.2, 0.0), (0.018, 0.17, 0.065), (0.012, 0.02, 0.02))], [(0, 1, 2, 3, 4), (4, 3, 2, 1, 0)], scala(b, 1.1 if i else 0.85), g)
        if i == 1:
            P.asse(-0.014, 0.012, 0.1, 0.13, -0.06, 0.05, SCOTCH, at=g @ Matrix.Rotation(0.33, 4, 'Y'))
    P.tornio(0, 0, [(0.035, 0), (0.03, 0.03), (0.0, 0.04)], NERO, 6, at=Matrix.Translation((0.14, 1.12, 0)) @ Matrix.Rotation(-math.pi / 2, 4, 'Z'))
    P.giro([(-0.05, 0.06, 0.02), (-0.15, 0.02, 0.09), (-0.17, 0.01, -0.02)], 0.006, NERO, 3)
    P.fai('ventilatore', r, col)


def scatoloni():
    for i, (v, r, col) in enumerate(T.radici('scatoloni', ('a', 'b'))):
        P, F = Pezzo(641 + i, 0.6), Pezzo(643 + i, 0.4, terra=False)
        a = (0.12, -0.13)[i]
        schiaccia = lambda p: Vector((p.x, p.y - 0.03 * max(0, p.y - 0.3) * (1 + 3 * p.z), p.z))
        P.asse(-0.21, 0.21, 0, 0.4, -0.19, 0.31, CARTONE, n=(1, 2, 2), storta=0.012, gira=(0, a * 0.3, 0))
        F.rett('y+', (0, 0.402, 0.06), 0.07, 0.4, SCOTCH, gira=a * 0.3 + math.pi / 2)
        g = giro_xyz((0.02, a, -0.015), (0.02, 0.55, 0.02))
        P.asse(-0.15, 0.19, 0.4, 0.69, -0.18, 0.22, scala(CARTONE, 1.12), at=g, storta=0.012)
        if i == 0:
            F.facce([g @ Vector(p) for p in ((0.05, 0.704, -0.18), (0.05, 0.704, 0.22), (-0.01, 0.704, 0.22), (-0.01, 0.704, -0.18))], [(3, 2, 1, 0)], SCOTCH)
        else:  # aperto, con roba che spunta
            for s in (-1, 1):
                P.asse(-0.15, 0.19, 0.686, 0.692, 0.02 + s * 0.2 - 0.005, 0.02 + s * 0.2 + 0.09 * s + 0.005, scala(CARTONE, 1.2), at=g)
            P.asse(-0.13, 0.17, 0.688, 0.693, -0.16, 0.2, NERO, at=g)
            P.cuscino(0.05, 0.69, 0.08, 0.16, 0.05, 0.14, (0.42, 0.22, 0.19), n=(2, 1, 2), tondo=0.4)
            P.tubo((-0.08, 0.66, -0.08), (-0.04, 0.702, -0.12), 0.02, (0.4, 0.42, 0.38), 5)
        F.scritta(('КУХНЯ', 'КНИГИ')[i], 0.07, 'x+', (0.2235, 0.25, 0.06), (0.17, 0.16, 0.2), storta=0.1, largo=0.36)
        F.macchia('x+', (0.2225, 0.06, -0.08), 0.13, 0.09, (0.36, 0.26, 0.16), 9, 0.3)
        F.nastro('x+', g @ Vector((0.193, 0.6, -0.12)), g @ Vector((0.193, 0.5, 0.03)), 0.05, SCOTCH)
        P.fai('scatoloni', r, col)
        F.fai('piatto_segni', r, col, 0)


def cassetta_patate():
    """due cassette da mercato: sotto patate coi germogli, sopra cipolle"""
    r, col = fk.root('cassetta-patate')
    P = Pezzo(651, 0.7)
    q = random.Random(4)
    for j in range(2):
        y = j * 0.27
        c = scala(LEGNO_C, 0.95 + 0.1 * j)
        for x in (-0.168, 0.168):
            for h in (0.03, 0.14):
                if j and x > 0 and h > 0.1:
                    P.asse(x - 0.008, x + 0.008, y + h, y + h + 0.075, -0.26, 0.02, c, storta=0.008)  # stecca rotta
                    continue
                P.asse(x - 0.008, x + 0.008, y + h, y + h + 0.085, -0.262, 0.262, scala(c, q.uniform(0.85, 1.1)), storta=0.006)
        for z in (-0.262, 0.262):
            P.asse(-0.17, 0.17, y, y + 0.235, z - 0.009, z + 0.009, scala(c, 0.85), storta=0.004)
        P.asse(-0.16, 0.16, y + 0.1, y + 0.12, -0.25, 0.25, (0.2, 0.15, 0.1))
        for i in range(8):
            x, z = -0.08 + (i % 2) * 0.155 + q.uniform(-0.02, 0.02), -0.19 + (i >> 1) * 0.125 + q.uniform(-0.02, 0.02)
            if j:
                P.palla(x, y + 0.165, z, 0.055, 0.05, 0.055, scala((0.55, 0.33, 0.15), q.uniform(0.85, 1.15)), 6, 4)
                P.tubo((x, y + 0.21, z), (x + 0.01, y + 0.247, z + 0.01), 0.01, SECCO, 3, r1=0.003)
            else:
                P.palla(x, y + 0.15, z, 0.065, 0.048, 0.075, scala((0.43, 0.34, 0.21), q.uniform(0.8, 1.1)), 6, 4)
                if i % 3 == 0:
                    P.tubo((x, y + 0.19, z), (x + 0.015, y + 0.235, z - 0.01), 0.006, (0.6, 0.6, 0.42), 3)
    P.fai('cassette', r, col)


def paravento():
    """tre telai snodati, la tela rattoppata; i fiori dipinti si vedono appena"""
    r, col = fk.root('paravento')
    P, S, F = Pezzo(661, 0.6), Pezzo(662, 0.7), Pezzo(663, 0.5)
    for i in range(3):
        g = Matrix.Translation((0, 0, (i - 1) * 0.42)) @ Matrix.Rotation(0.35 if i % 2 else -0.35, 4, 'Y')
        S.telo(lambda u, v: Vector((0.004 + 0.012 * math.sin(v * 7 + i) * math.sin(u * 3.1), 0.08 + 1.54 * v, 0.19 - 0.38 * u)), 2, 4, lambda u, v: scala(N, 0.8 + 0.3 * v), doppio=True, at=g)
        for z in (-0.2, 0.2):
            P.asse(-0.014, 0.014, 0.0 if i != 1 else 0.02, 1.7 - 0.02 * (i == 0), z - 0.014, z + 0.014, LEGNO_S, at=g, n=(1, 2, 1))
        for y in (0.06, 0.86, 1.62):
            P.asse(-0.012, 0.012, y - 0.015, y + 0.015, -0.2, 0.2, LEGNO, at=g)
        pt = lambda y, z: g @ Vector((0.022, y, z))
        if i == 1:
            F.facce([pt(0.95, 0.06), pt(0.96, -0.11), pt(1.18, -0.1), pt(1.16, 0.08)], [(0, 1, 2, 3)], (0.42, 0.35, 0.28))
        else:
            for y0, z0, y1, z1 in ((0.95, 0.02, 1.35, -0.05), (1.1, 0.0, 1.28, 0.1)):
                F.facce([pt(y0, z0 + 0.008), pt(y0, z0 - 0.008), pt(y1, z1 - 0.006), pt(y1, z1 + 0.006)], [(0, 1, 2, 3)], (0.28, 0.36, 0.24))
                k = [pt(y1 + 0.055 * math.sin(a), z1 - 0.055 * math.cos(a)) for a in (t * math.pi / 3 for t in range(6))]
                F.facce([p + (g.to_3x3() @ Vector((0.001, 0, 0))) for p in k], [tuple(range(6))], (0.5, 0.24, 0.2))
    P.fai('telai', r, col)
    S.fai('colore_tela', r, col)
    F.fai('piatto_fiori', r, col, 0)


BARATTOLI = ((0.5, 0.17, 0.11), (0.28, 0.35, 0.15), (0.56, 0.4, 0.16), (0.34, 0.13, 0.2))


def dispensa():
    """le conserve: barattoli spaiati coi coperchi arrugginiti e la stoffa, un ripiano rotto tenuto da un mattone"""
    for i, (v, r, col) in enumerate(T.radici('dispensa', ('a', 'b', 'c'))):
        P, W, F = Pezzo(671 + i, 0.5, terra=False), Pezzo(674 + i, 0.6), Pezzo(677 + i, 0.4)
        q = random.Random(30 + i)
        for z in (-0.48, 0.48):
            W.asse(-0.16, 0.16, 0, 1.75, z - 0.018, z + 0.018, N, n=(1, 3, 1))
        W.asse(-0.18, 0.18, 1.75, 1.79, -0.52, 0.52, N, n=(1, 1, 2))
        for k, y in enumerate((0.12, 0.54, 0.96, 1.38)):
            sag = 0.03 if k == i else 0.008
            W.asse(-0.16, 0.16, y, y + 0.028, -0.465, 0.465, scala(N, 0.9 + 0.08 * (k % 2)), n=(1, 1, 4), at=lambda p, s=sag: p - Vector((0, s * (1 - (p.z / 0.465) ** 2), 0)))
            for j in range(5):
                if q.random() < 0.2:
                    if j % 2:  # al suo posto, un barattolo vuoto coricato
                        P.tubo((0.0, y + 0.075 - sag * 0.8, -0.38 + j * 0.19), (0.13, y + 0.075 - sag * 0.8, -0.36 + j * 0.19), 0.045, (0.42, 0.48, 0.44), 6)
                    continue
                z, h = -0.38 + j * 0.19 + q.uniform(-0.012, 0.012), q.uniform(0.14, 0.21)
                yy = y + 0.026 - sag * (1 - (z / 0.465) ** 2)
                rr = q.uniform(0.055, 0.074)
                c = scala(q.choice(BARATTOLI), q.uniform(0.85, 1.15))
                P.tornio(0.03, z, [(rr, yy), (rr, yy + h * 0.8), (rr * 0.8, yy + h)], c, 6, tappi=False)
                P.tornio(0.03, z, [(rr * 0.9, yy + h - 0.004), (rr * 0.88, yy + h + 0.018)], q.choice((RUGGINE_C, (0.5, 0.45, 0.3), (0.55, 0.52, 0.44), (0.44, 0.2, 0.18))), 6)
                if q.random() < 0.5:
                    F.rett('x+', (0.03 + rr + 0.002, yy + h * 0.42, z), rr * 0.95, h * 0.3, CARTA, gira=q.uniform(-0.15, 0.15))
        W.fai('colore_legno', r, col)
        P.fai('conserve', r, col)
        F.fai('piatto_etichette', r, col, 0)


def pianta():
    """il ficus nel secchio di vernice: a, vivo per miracolo e legato a un bastone; b, mezzo secco"""
    for i, (v, r, col) in enumerate(T.radici('pianta', ('a', 'b'))):
        P = Pezzo(681 + i, 0.6)
        q = random.Random(9 + i)
        if i:
            P.tornio(0, 0, [(0.12, 0), (0.165, 0.3), (0.18, 0.3), (0.18, 0.34), (0.155, 0.34), (0.15, 0.31)], COTTO, 9, tappi=False)
        else:
            P.tornio(0, 0, [(0.14, 0), (0.155, 0.33), (0.165, 0.335), (0.15, 0.33), (0.145, 0.3)], ruggine((0.4, 0.44, 0.42), 0, 0.3, 0.8), 9, tappi=False)
            P.giro([(0, 0.32, -0.158), (0.13, 0.26, -0.17), (0.16, 0.22, 0.0), (0.12, 0.26, 0.16), (0, 0.32, 0.158)], 0.004, FERRO_S, 3)
        P.facce([Vector((0.152 * math.cos(-a * 0.698), 0.305, 0.152 * math.sin(-a * 0.698))) for a in range(9)], [tuple(range(9))], (0.19, 0.14, 0.1))
        rami = [[(0, 0.3, 0), (0.02, 0.6, 0.01), (-0.01, 0.85, 0.0), (0.02, 1.05, 0.02)], [(0.0, 0.5, 0), (0.08, 0.68, -0.08), (0.12, 0.85, -0.13)]]
        for b in rami:
            P.giro(b, 0.014, (0.3, 0.23, 0.16), 4, r1=0.006)
        P.tubo((0.03, 0.3, 0.04), (0.02, 1.0, 0.03), 0.009, LEGNO_C, 4)
        for y in (0.6, 0.85):
            P.tornio(0.012, 0.015, [(0.022, y), (0.022, y + 0.02)], (0.55, 0.5, 0.4), 5)
        for k in range(13 if i == 0 else 9):
            a, y = k * 2.4 + i, 0.55 + 0.6 * ((k * 0.618) % 1)
            morta = q.random() < (0.12 if i == 0 else 0.55)
            l, w = q.uniform(0.22, 0.31), q.uniform(0.045, 0.07)
            cala = 0.16 if morta else q.uniform(-0.04, 0.05)
            o = Vector((0.01, y, 0.01))
            u, s = Vector((math.cos(a), 0, math.sin(a))), Vector((-math.sin(a), 0, math.cos(a)))
            c = scala(SECCO if morta else VERDE, q.uniform(0.85, 1.2))
            p = [o, o + u * 0.06 + Vector((0, 0.01, 0)), o + u * (0.06 + l * 0.45) + s * w + Vector((0, 0.03 - cala * 0.4, 0)), o + u * (0.06 + l) - Vector((0, cala, 0)), o + u * (0.06 + l * 0.45) - s * w + Vector((0, 0.03 - cala * 0.4, 0)), o + u * (0.06 + l * 0.45) + Vector((0, 0.012 - cala * 0.4, 0))]
            P.facce(p, [(1, 5, 2), (2, 5, 3), (3, 5, 4), (4, 5, 1), (2, 5, 1), (3, 5, 2), (4, 5, 3), (1, 5, 4)], c)
        if i:  # le foglie cadute
            for x, z, a in ((0.24, 0.05, 0.4), (-0.12, 0.24, 2), (0.1, -0.23, 4)):
                P.facce([(x, 0.004, z), (x + 0.05 * math.cos(a), 0.01, z + 0.05 * math.sin(a)), (x + 0.1 * math.cos(a + 0.4), 0.004, z + 0.1 * math.sin(a + 0.4)), (x + 0.04 * math.cos(a + 1.2), 0.008, z + 0.04 * math.sin(a + 1.2))], [(3, 2, 1, 0)], SECCO)
        P.fai('pianta', r, col)


def damigiane():
    r, col = fk.root('damigiane')
    P = Pezzo(691, 0.6)
    v = (0.17, 0.24, 0.17)
    for x, z, s, k in ((-0.02, -0.2, 1, 0), (0.03, 0.19, 0.85, 1)):
        P.tornio(x, z, [(0.15 * s, 0), (0.185 * s, 0.05 * s), (0.192 * s, 0.17 * s), (0.18 * s, 0.31 * s)], lambda p: scala((0.5, 0.39, 0.22), 0.75 + 0.45 * (math.sin(math.atan2(p.z - z, p.x - x) * 5 + p.y * 40) > 0)), 10, tappi=False)
        P.tornio(x, z, [(0.175 * s, 0.29 * s), (0.165 * s, 0.38 * s), (0.09 * s, 0.47 * s), (0.04 * s, 0.51 * s), (0.036 * s, 0.59 * s), (0.044 * s, 0.6 * s)], v, 9, tappi=False)
        for y in (0.08, 0.3):
            P.cerchio((x, y * s, z), 0.19 * s, 0.011, (0.38, 0.28, 0.16), 'y', 3, 10)
        if k == 0:
            P.tornio(x, z, [(0.032, 0.59), (0.027, 0.64)], (0.5, 0.37, 0.22), 6)
        else:  # lo straccio legato al posto del tappo
            P.tornio(x, z, [(0.055, 0.475), (0.042, 0.5), (0.046, 0.53), (0.0, 0.545)], (0.5, 0.45, 0.36), 6)
        for t in (0, math.pi):  # i manici di vimini
            P.cerchio((x + 0.185 * s * math.cos(t + 1.2), 0.3 * s, z + 0.185 * s * math.sin(t + 1.2)), 0.035, 0.009, (0.38, 0.28, 0.16), 'x', 3, 5, da=-1.6, a=1.6)
    P.fai('damigiane', r, col)


def stendino():
    """i panni di tutti: canottiera, pantaloni con la toppa, calzini spaiati, lo stendino raddrizzato col filo"""
    r, col = fk.root('stendino')
    P = Pezzo(701, 0.5)
    fe = ruggine((0.5, 0.5, 0.47), 0, 0.35, 0.8)
    for z in (-0.5, 0.5):
        for s in (-1, 1):
            P.tubo((s * 0.2, 0, z), (-s * 0.2, 0.9, z), 0.011, fe, 4)
    for x in (-0.2, -0.07, 0.07, 0.2):
        P.filo((x, 0.9, -0.51), (x, 0.9, 0.51), 0.006, CROMO, 0.02, 2)
    P.filo((-0.2, 0.02, -0.5), (-0.19, 0.02, 0.5), 0.005, FERRO_S, 0.0, 1)

    def panno(x, z0, z1, giu, c, onda=0.014, dietro=0.6, fn=None):
        """a cavallo del filo: davanti lungo, dietro più corto"""
        w = z1 - z0

        def p(u, v):
            z = z0 + w * u
            t = v * (1 + dietro)
            y, k = (0.9 - giu * (1 - t), 1) if t < 1 else (0.9 - giu * (t - 1), -1)
            if fn:
                y, z = fn(y, z, u)
            return Vector((x + k * (0.011 + onda * (1 + math.sin(u * 11 + x * 20)) * (0.9 - y) / giu * 0.6), y, z))
        P.telo(lambda u, v: p(1 - u, v), 3, 4, lambda u, v: scala(c, 0.85 + 0.25 * math.sin(u * 7) ** 2), doppio=True)
    panno(-0.2, -0.42, -0.04, 0.44, (0.63, 0.6, 0.5))
    panno(0.07, -0.38, -0.05, 0.34, (0.46, 0.24, 0.2))
    panno(0.2, -0.46, -0.16, 0.24, (0.55, 0.5, 0.3), dietro=0.9)
    for z in (0.14, 0.33):  # i pantaloni, le due gambe
        panno(-0.07, z - 0.085, z + 0.085, 0.56, (0.24, 0.29, 0.38), dietro=0.3)
    P.facce([(-0.045, 0.42, 0.17), (-0.045, 0.42, 0.1), (-0.045, 0.5, 0.09), (-0.045, 0.5, 0.18)], [(0, 1, 2, 3)], (0.42, 0.33, 0.24))
    for z, c in ((0.12, (0.58, 0.55, 0.46)), (0.25, (0.2, 0.2, 0.21)), (0.38, (0.5, 0.32, 0.22))):
        P.giro([(0.2, 0.9, z), (0.207, 0.76, z), (0.207, 0.72, z + 0.03), (0.207, 0.7, z + 0.07)], 0.022, c, 4)
        P.asse(0.19, 0.215, 0.885, 0.911, z - 0.006, z + 0.006, LEGNO_C)
    P.fai('stendino', r, col)


def mappamondo():
    """il mappamondo della scuola, coi confini sbagliati: una botta sull'Africa, il nastro sull'equatore"""
    r, col = fk.root('mappamondo')
    P = Pezzo(711, 0.5, terra=False)
    P.tornio(0, 0, [(0.2, 0), (0.19, 0.03), (0.05, 0.05), (0.028, 0.09), (0.032, 0.3), (0.02, 0.5), (0.03, 0.53)], LEGNO_S, 8)
    P.cerchio((0, 0.79, 0), 0.265, 0.013, (0.45, 0.37, 0.2), 'z', 4, 10, da=-1.75, a=1.35)
    P.tubo((-0.05, 0.53, 0), (-0.045, 0.575, 0), 0.012, (0.45, 0.37, 0.2), 4)
    g = Matrix.Translation((0, 0.8, 0)) @ Matrix.Rotation(-0.35, 4, 'Z')
    P.tubo((0, -0.255, 0), (0, 0.255, 0), 0.009, FERRO, 4, at=g)
    mare = (0.26, 0.35, 0.39)
    terre = ((0.5, 0.28, 0.2), (0.52, 0.45, 0.24), (0.34, 0.4, 0.24), (0.5, 0.36, 0.3))
    seg, an = 12, 8

    def pt(i, j):
        t, a = math.pi * i / an, 2 * math.pi * j / seg
        d = 0.21 - (0.03 if (i, j % seg) in ((4, 1), (5, 1)) else 0)
        return Vector((d * math.sin(t) * math.cos(a), -d * math.cos(t), d * math.sin(t) * math.sin(a)))
    mappa = {(2, 9): 0, (3, 9): 0, (4, 9): 0, (4, 10): 0, (5, 10): 1, (6, 9): 1, (6, 10): 1, (6, 8): 1, (3, 1): 2, (4, 1): 2, (4, 0): 2, (5, 0): 2, (5, 1): 2, (6, 0): 3, (6, 1): 0, (6, 2): 0, (5, 2): 3, (5, 3): 1, (6, 3): 0, (6, 4): 0, (5, 4): 1, (3, 5): 3}
    for i in range(an):
        for j in range(seg):
            q = [pt(i, j), pt(i + 1, j), pt(i + 1, j + 1), pt(i, j + 1)]
            c = (0.62, 0.6, 0.53) if i in (0, an - 1) else (terre[mappa[(i, j)]] if (i, j) in mappa else mare)
            P.facce(q, [(0, 1, 2, 3)], c, g)
    P.facce([p * 1.012 for p in (pt(4, 4), pt(4, 5), pt(4, 6))] + [p * 1.012 + Vector((0, 0.04, 0)) for p in (pt(4, 4), pt(4, 5), pt(4, 6))], [(1, 0, 3, 4), (2, 1, 4, 5)], SCOTCH, g)
    P.fai('mappamondo', r, col, 0.5)


def asse_stiro():
    r, col = fk.root('asse-stiro')
    P, F = Pezzo(721, 0.5), Pezzo(722, 0.4)
    fe = ruggine((0.45, 0.45, 0.42), 0, 0.3, 0.8)
    for s in (-1, 1):
        for x in (-0.1, 0.1) if s > 0 else (0.0,):
            P.tubo((x, 0.02, s * 0.33), (x, 0.82, -s * 0.28), 0.012, fe, 4)
        P.tubo((-0.16, 0.013, s * 0.33), (0.16, 0.013, s * 0.33), 0.013, fe, 4)
    t = [(-0.16, -0.5), (0.16, -0.5), (0.18, 0.2), (0.12, 0.42), (0.0, 0.56), (-0.12, 0.42), (-0.18, 0.2)]
    stoffa = lambda p: misto((0.42, 0.45, 0.46), (0.5, 0.42, 0.3), max(0, 0.6 - abs(p.z + 0.1) * 2.2))
    P.facce([Vector((x, y, z)) for y in (0.825, 0.862) for x, z in t], [tuple(range(7)), tuple(range(13, 6, -1))] + [(i, 7 + i, 7 + (i + 1) % 7, (i + 1) % 7) for i in range(7)], stoffa)
    # la bruciatura a forma di ferro
    F.facce([(x, 0.865, z) for x, z in ((-0.045, -0.12), (0.045, -0.12), (0.05, -0.01), (0.0, 0.09), (-0.05, -0.01))], [(4, 3, 2, 1, 0)], (0.24, 0.14, 0.08))
    F.nastro('y+', (-0.13, 0.866, 0.32), (0.0, 0.866, 0.45), 0.05, SCOTCH)
    # il ferro
    f = [(-0.055, -0.42), (0.055, -0.42), (0.055, -0.28), (0.0, -0.19), (-0.055, -0.28)]
    P.facce([Vector((x * k, y, z)) for y, k in ((0.863, 1), (0.9, 0.85)) for x, z in f], [tuple(range(9, 4, -1))] + [(i, 5 + i, 5 + (i + 1) % 5, (i + 1) % 5) for i in range(5)], CROMO)
    P.giro([(0, 0.895, -0.4), (0, 0.955, -0.4), (0, 0.955, -0.27), (0, 0.9, -0.26)], 0.013, NERO, 4)
    P.giro([(0, 0.95, -0.4), (0.03, 0.96, -0.46), (0.12, 0.87, -0.48), (0.17, 0.6, -0.45), (0.12, 0.2, -0.42)], 0.005, (0.45, 0.4, 0.33), 3)
    P.telo(lambda v, u: Vector((-0.17 + 0.36 * u, 0.872 + 0.012 * math.sin(v * 6 + u * 9) - (0.22 * (u - 0.84) / 0.16 if u > 0.84 else 0), 0.02 + 0.27 * v)), 3, 5, lambda v, u: scala((0.55, 0.55, 0.58), 0.85 + 0.2 * (int(v * 6) % 2)), doppio=True)
    P.fai('asse', r, col)
    F.fai('piatto_segni', r, col, 0)


def cucina_economica():
    """la stufa a legna di ghisa smaltata, sbeccata: la canna fumaria legata col filo di ferro, il bricco, la legna"""
    r, col = fk.root('cucina-economica')
    P, F, L = Pezzo(731, 0.6), Pezzo(732, 0.3), Pezzo(733, 0)
    sm = ruggine((0.64, 0.61, 0.51), 0.08, 0.3, 0.7)
    P.asse(-0.27, 0.27, 0.1, 0.8, -0.42, 0.42, sm, n=(1, 3, 2))
    P.asse(-0.3, 0.305, 0.8, 0.85, -0.45, 0.45, (0.13, 0.12, 0.115), smusso=0.012, spigolo=FERRO)
    for x in (-0.23, 0.23):
        for z in (-0.37, 0.37):
            P.tubo((x, 0, z * 1.03), (x, 0.11, z), 0.02, FERRO_S, 4)
    P.asse(0.265, 0.295, 0.5, 0.74, -0.37, -0.08, ruggine((0.14, 0.14, 0.13), 0.4, 0.75, 0.5), smusso=0.01, gira=(0.025, 0, 0))
    P.asse(0.265, 0.29, 0.38, 0.47, -0.36, -0.09, FERRO_S)
    L.asse(0.294, 0.298, 0.535, 0.555, -0.3, -0.15, (0.9, 0.4, 0.12))
    P.asse(0.265, 0.292, 0.2, 0.72, 0.0, 0.37, scala((0.64, 0.61, 0.51), 0.86), smusso=0.012)
    P.tubo((0.315, 0.67, 0.05), (0.315, 0.67, 0.32), 0.011, CROMO, 5)
    for z in (0.05, 0.32):
        P.tubo((0.285, 0.67, z), (0.318, 0.67, z), 0.009, CROMO, 4)
    P.tubo((0.29, 0.62, -0.1), (0.33, 0.62, -0.1), 0.01, CROMO, 4)
    for z in (-0.2, 0.2):
        P.cerchio((0.04, 0.852, z), 0.13, 0.006, FERRO, 'y', 3, 9)
        P.cerchio((0.04, 0.852, z), 0.07, 0.005, FERRO, 'y', 3, 7)
    canna = ruggine((0.24, 0.23, 0.22), 1.0, 2.4, 0.6)
    P.giro([(-0.2, 0.85, -0.25), (-0.2, 1.55, -0.25), (-0.19, 1.9, -0.24), (-0.2, 2.45, -0.25)], 0.056, canna, 7)
    for y in (1.2, 1.86):
        P.tornio(-0.197, -0.247, [(0.063, y), (0.063, y + 0.035)], RUGGINE, 7, tappi=False)
    P.filo((-0.2, 1.88, -0.19), (-0.29, 2.0, 0.0), 0.005, FERRO_S, 0.0, 1)
    # il bricco blu smaltato, ammaccato
    b = (0.24, 0.33, 0.42)
    P.tornio(0.04, 0.2, [(0.1, 0.855), (0.112, 0.89), (0.095, 0.98), (0.05, 1.01), (0.048, 1.02)], lambda p: NERO if p.y < 0.875 else b, 8, tappi=True)
    P.tubo((0.12, 0.92, 0.2), (0.2, 1.0, 0.2), 0.02, b, 5, r1=0.011)
    P.cerchio((0.03, 1.0, 0.2), 0.075, 0.007, FERRO_S, 'z', 3, 7, da=0.1, a=3.0)
    P.palla(0.04, 1.028, 0.2, 0.014, 0.012, 0.014, NERO, 4, 3)
    for x, z, a in ((0.02, -0.2, 0.3), (0.05, -0.28, -0.2)):  # due pezzi di legna ad asciugare
        P.tubo((x - 0.12 * math.cos(a), 0.885, z - 0.12 * math.sin(a)), (x + 0.12 * math.cos(a), 0.885, z + 0.12 * math.sin(a)), 0.03, LEGNO, 5)
    for y, z, a, c in ((0.3, -0.2, 0.09, 0), (0.13, 0.25, 0.13, 0), (0.76, 0.3, 0.06, 0)):
        F.strati('x+', (0.2715 if y != 0.13 else 0.273, y, z), a, a * 0.5, [(1, NERO), (0.8, RUGGINE)], 0.0015, 9)
    F.macchia('x+', (0.272, 0.77, -0.22), 0.13, 0.035, NERO, 9, 0.3)
    P.fai('stufa', r, col)
    F.fai('piatto_segni', r, col, 0)
    L.fai('luce_brace', r, col)


def dondolo():
    r, col = fk.root('dondolo')
    W, C, P = Pezzo(741, 0.6), Pezzo(742, 0.6, terra=False), Pezzo(743, 0.5, terra=False)
    for z in (-0.26, 0.26):
        W.giro([(-0.41, 0.09, z), (-0.2, 0.027, z), (0.0, 0.016, z), (0.2, 0.027, z), (0.39, 0.085, z)], 0.017, N, 4)
        for x in (-0.2, 0.2):
            W.tubo((x, 0.03, z), (x * 1.05, 0.61, z), 0.017, N, 5)
        W.asse(-0.26, 0.27, 0.6, 0.63, z - 0.032, z + 0.032, scala(N, 1.2), smusso=0.008, gira=(0, 0, 0.03))
    W.asse(-0.24, 0.24, 0.36, 0.4, -0.26, 0.26, N)
    g = giro_xyz((0, 0, 0.18), (-0.24, 0.4, 0))
    for i, z in enumerate((-0.23, -0.115, 0.0, 0.115, 0.23)):
        if i == 3:
            continue  # la stecca che manca
        W.asse(-0.255, -0.23, 0.38, 1.08, z - (0.022 if i in (0, 4) else 0.013), z + (0.022 if i in (0, 4) else 0.013), N, at=g)
    W.asse(-0.262, -0.225, 1.05, 1.14, -0.265, 0.265, scala(N, 1.1), at=g, smusso=0.012)
    P.tornio(0.2, 0.26, [(0.025, 0.3), (0.025, 0.38)], SCOTCH, 6)
    # la coperta all'uncinetto: dallo schienale al sedile e giù davanti
    prof = [(-0.36, 0.72), (-0.355, 1.0), (-0.325, 1.12), (-0.275, 1.1), (-0.225, 0.8), (-0.19, 0.5), (-0.12, 0.43), (0.18, 0.425), (0.26, 0.4), (0.275, 0.24)]

    def cop(u, v):
        x, y = prof[round(u * 9)]
        return Vector((x + 0.008 * math.sin(v * 14 + u * 9), y + 0.006 * math.sin(v * 9), -0.2 + 0.4 * v + 0.03 * math.sin(u * 5)))
    C.telo(cop, 9, 5, lambda u, v: scala(N, (1.35 if int(u * 9.01) % 3 == 1 else (0.6 if int(u * 9.01) % 3 == 2 else 1.0))), doppio=True, quadri=True)
    W.fai('colore_legno', r, col)
    C.fai('colore_coperta', r, col, 0)
    P.fai('nastro', r, col)


def pila_roba():
    """la roba dell'accumulatore: giornali legati con lo spago, valigie, scatole, una tv morta. Piena: il collisore è un
    blocco solo, si vede e si passa come se fosse un muretto"""
    k = 0
    for alt, H in (('alta', 1.95), ('bassa', 1.05)):
        for v in ('a', 'b'):
            r, col = fk.root(f'pila-roba-{alt}-{v}', x=k * 1.5)
            P, F = Pezzo(751 + k, 0.6), Pezzo(755 + k, 0.4)
            q = random.Random(60 + k * 7)
            k += 1
            P.asse(-0.2, 0.2, 0, H - 0.015, -0.5, 0.5, NERO)
            for z in (-0.27, 0.27):
                y, prima = 0.0, None
                while H - y > 0.01:
                    h = q.uniform(0.16, 0.34)
                    if H - y - h < 0.12:
                        h = H - y
                    tipo = q.choice([t for t in ('giornali', 'scatola', 'valigia', 'libri', 'giornali') if t != prima])
                    prima = tipo
                    j, a = q.uniform(-0.03, 0.03), q.uniform(-0.05, 0.05)
                    x0, x1 = j - 0.255, j + 0.255
                    g = giro_xyz((0, a, 0), (j, y, z))
                    if tipo == 'giornali':
                        c = scala((0.56, 0.52, 0.43), q.uniform(0.85, 1.1))
                        P.asse(x0, x1, y, y + h - 0.012, z - 0.25, z + 0.25, lambda p, c=c: scala(c, 0.8 + 0.25 * (int(p.y * 60) % 2)), n=(1, 3, 1), at=g, storta=0.018)
                        for dz in (-0.1, 0.12):
                            P.asse(x0 - 0.004, x1 + 0.006, y, y + h - 0.004, z + dz - 0.006, z + dz + 0.006, (0.42, 0.32, 0.2), at=g)
                    elif tipo == 'scatola':
                        P.asse(x0, x1, y, y + h - 0.006, z - 0.255, z + 0.255, scala(CARTONE, q.uniform(0.8, 1.15)), at=g, storta=0.018)
                        F.facce([g @ Vector((x1 + 0.0035, yy, zz)) for zz, yy in ((z + 0.03, y + 0.01), (z - 0.03, y + 0.01), (z - 0.03, y + h - 0.01), (z + 0.03, y + h - 0.01))], [(0, 1, 2, 3)], SCOTCH)
                    elif tipo == 'valigia':
                        c = q.choice(((0.3, 0.2, 0.15), (0.26, 0.31, 0.29), (0.4, 0.2, 0.17)))
                        P.asse(x0, x1, y, y + h - 0.008, z - 0.25, z + 0.25, c, at=g, smusso=0.025)
                        P.giro([g @ Vector(p) for p in ((x1, y + h * 0.5, z + 0.07), (x1 + 0.03, y + h * 0.42, z + 0.05), (x1 + 0.03, y + h * 0.42, z - 0.05), (x1, y + h * 0.5, z - 0.07))], 0.009, NERO, 3)
                        F.facce([g @ Vector((x1 + 0.002, yy, zz)) for zz, yy in ((z + 0.2, y + 0.03), (z + 0.12, y + 0.03), (z + 0.12, y + 0.09), (z + 0.2, y + 0.09))], [(0, 1, 2, 3)], CARTA)
                    else:
                        n = 3
                        for i in range(n):
                            c = q.choice(((0.42, 0.18, 0.15), (0.22, 0.28, 0.36), (0.26, 0.33, 0.24), (0.5, 0.42, 0.26)))
                            d = q.uniform(-0.025, 0.02)
                            P.asse(x0 + 0.01, x1 + d, y + h * i / n, y + h * (i + 1) / n - 0.006, z - 0.235, z + 0.235 + d, c, at=g)
                    y += h
            P.fai('pila', r, col)
            F.fai('piatto_segni', r, col, 0)


def vaso_grande():
    """il vaso di terracotta spaccato e ricucito col filo di ferro, le canne secche dell'altro anno"""
    r, col = fk.root('vaso-grande')
    P, F = Pezzo(761, 0.6), Pezzo(762, 0.3)
    P.tornio(0, 0, [(0.09, 0), (0.15, 0.12), (0.172, 0.27), (0.14, 0.42), (0.085, 0.5), (0.1, 0.56), (0.105, 0.575), (0.08, 0.57), (0.07, 0.5)], lambda p: misto(COTTO, (0.6, 0.52, 0.42), 0.75 * (0.24 < p.y < 0.3)), 10, tappi=False)
    P.tornio(0, 0, [(0.0, 0.52), (0.075, 0.521)], NERO, 8, tappi=False)
    pts = [(0.5, 0.075), (0.4, 0.13), (0.3, 0.1), (0.17, 0.12)]
    for (y0, z0), (y1, z1) in zip(pts, pts[1:]):
        rr = lambda y: 0.085 + (0.172 - 0.085) * max(0, min(1, (0.5 - y) / 0.23)) if y > 0.27 else 0.15 + 0.022 * (y - 0.12) / 0.15
        f = lambda y, z: Vector((math.sqrt(max(0.0001, (rr(y) + 0.004) ** 2 - z * z)), y, z))
        F.nastro('x+', f(y0, z0 * 0.8), f(y1, z1 * 0.8), 0.009, NERO)
    for y, z in ((0.42, 0.095), (0.28, 0.085)):
        P.tubo((0.13, y, z - 0.035), (0.125, y + 0.01, z + 0.03), 0.005, CROMO, 3)
    for i in range(6):
        a, l = i * 1.05 + 0.3, 0.11 + 0.05 * (i % 3) / 2
        h = 1.3 - 0.07 * (i % 4)
        rotta = i == 4
        b = Vector((math.cos(a) * l, h if not rotta else 0.98, math.sin(a) * l))
        P.giro([(math.cos(a) * 0.03, 0.52, math.sin(a) * 0.03), b], 0.007, (0.5, 0.42, 0.25), 3)
        if rotta:
            P.tubo(b, b + Vector((0.05, -0.18, 0.02)), 0.006, (0.5, 0.42, 0.25), 3)
            continue
        P.giro([b, b + Vector((0.01, 0.05, 0)), b + Vector((0.02, 0.13 - 0.02 * (i % 2), 0.005))], 0.021, (0.33, 0.22, 0.13), 5, r1=0.013)
        q = b.lerp(Vector((math.cos(a) * 0.03, 0.52, math.sin(a) * 0.03)), 0.45)
        P.facce([q, q + Vector((math.cos(a + 1) * 0.06, 0.1, math.sin(a + 1) * 0.06)), q + Vector((math.cos(a + 1) * 0.12, 0.04, math.sin(a + 1) * 0.12))], [(0, 1, 2), (2, 1, 0)], (0.48, 0.41, 0.26))
    P.fai('vaso', r, col)
    F.fai('piatto_crepa', r, col, 0)


def passeggino():
    """la carrozzina che ormai porta la spesa e la legna: una ruota è di un'altra, dentro un sacco"""
    r, col = fk.root('passeggino')
    P, S = Pezzo(771, 0.6), Pezzo(772, 0.6)
    giri = [[Vector((x * k + dx, y, z * k)) for x, z in ((-0.38, -0.2), (-0.3, -0.25), (0.2, -0.25), (0.3, -0.18), (0.3, 0.18), (0.2, 0.25), (-0.3, 0.25), (-0.38, 0.2))] for y, k, dx in ((0.34, 0.72, -0.02), (0.42, 0.9, -0.01), (0.63, 1.0, 0.0))]
    S.anelli(giri, lambda p: scala(N, 0.75 + 0.6 * (p.y - 0.34)))
    # la capotta, con una stecca di fuori
    def cap(u, v):
        t, a = -0.25 + 1.75 * u, math.pi * v
        return Vector((-0.16 - 0.33 * math.sin(max(0, t)) - 0.02, 0.62 + 0.275 * math.cos(t) * math.sin(a) ** 0.7 * (0.85 + 0.15 * math.sin(u * 3)), -0.262 * math.cos(a) * -1))
    S.telo(lambda u, v: cap(u, v), 3, 6, lambda u, v: scala(N, 0.9 + 0.2 * (round(u * 3) % 2)), doppio=True)
    P.cuscino(0.08, 0.66, 0.0, 0.34, 0.2, 0.36, (0.52, 0.44, 0.3), n=(3, 2, 2), tondo=0.5, gira=(0.1, 0.2, 0.1))  # il sacco
    P.tubo((0.2, 0.72, 0.03), (0.28, 0.8, 0.05), 0.03, (0.52, 0.44, 0.3), 5, r1=0.045)
    fe = ruggine(CROMO, 0.1, 0.5, 0.6)
    for x, z, k in ((-0.3, -0.25, 1), (-0.3, 0.25, 1), (0.25, -0.25, 1), (0.25, 0.25, 0.75)):
        c = Vector((x, 0.125 * k + 0.0, z))
        P.cerchio(c, 0.11 * k, 0.014, NERO, 'z', 3, 9)
        for a in (0.3, 1.35, 2.4) if k == 1 else ():
            d = Vector((math.cos(a), math.sin(a), 0)) * 0.1 * k
            P.filo(c - d, c + d, 0.0045, CROMO, 0.0, 1)
        if k < 1:
            P.tornio(0, 0, [(0.075, -0.008), (0.075, 0.008)], (0.42, 0.2, 0.16), 7, at=Matrix.Translation(c) @ Matrix.Rotation(math.pi / 2, 4, 'X'))
    for x in (-0.3, 0.25):
        P.tubo((x, 0.12, -0.25), (x, 0.12 if x < 0 else 0.1, 0.25), 0.009, fe, 4)
    for z in (-0.2, 0.2):
        P.giro([(-0.3, 0.13, z), (-0.05, 0.3, z), (0.25, 0.11, z)], 0.01, fe, 4)
        P.giro([(0.1, 0.4, z * 1.27), (0.36, 0.66, z * 1.2), (0.485, 0.84, z * 1.2)], 0.011, fe, 4)
    P.tubo((0.485, 0.84, -0.25), (0.485, 0.84, 0.25), 0.015, SCOTCH, 5)
    S.fai('colore_stoffa', r, col, 1.0)
    P.fai('telaio', r, col)


def materasso():
    """il materasso a righe per terra: una molla di fuori, le macchie, la coperta militare a mucchio"""
    r, col = fk.root('materasso')
    P, F = Pezzo(781, 0.9), Pezzo(782, 0.6)
    P.cuscino(0, 0.08, 0.0, 1.9, 0.16, 0.84, (0.58, 0.53, 0.41), n=(4, 1, 2), tondo=0.06)
    for i in range(9):
        x = -0.84 + i * 0.21
        F.rett('y+', (x, 0.162, 0), 0.8, 0.055, (0.33, 0.38, 0.47))
        F.rett('z+', (x, 0.08, 0.4215), 0.055, 0.14, (0.33, 0.38, 0.47))
    P.cuscino(0.22, 0.19, 0.06, 1.15, 0.15, 0.74, (0.26, 0.27, 0.2), n=(5, 1, 4), tondo=0.35, at=lambda p: p + Vector((0, 0.03 * math.sin(p.x * 9) * math.sin(p.z * 8), 0)))
    for x in (0.55, 0.62):
        P.asse(x - 0.015, x + 0.015, 0.21, 0.262, -0.2, 0.3, (0.46, 0.2, 0.17), gira=(0, 0.06, 0))
    P.cuscino(-0.68, 0.21, -0.02, 0.34, 0.12, 0.52, (0.6, 0.56, 0.45), n=(3, 1, 3), tondo=0.45, gira=(0, 0.2, 0.05))
    for i in range(3):
        P.cerchio((0.8, 0.165 + i * 0.022, -0.3), 0.035, 0.005, CROMO, 'y', 3, 6)
    F.macchia('y+', (-0.35, 0.1635, 0.1), 0.2, 0.13, (0.4, 0.31, 0.18), 10, 0.3)
    F.macchia('y+', (0.86, 0.1635, 0.2), 0.12, 0.09, (0.33, 0.25, 0.16), 9, 0.3)
    P.fai('materasso', r, col)
    F.fai('piatto_macchie', r, col, 0)


def bici_appesa():
    """la bicicletta appesa a due staffe: una ruota sgonfia e storta, la sella col sacchetto di plastica"""
    r, col = fk.root('bici-appesa')
    P, S = Pezzo(791, 0.5, terra=False), Pezzo(792, 0.6, terra=False)
    y, X = 1.5, 0.12
    for k, z in enumerate((-0.5, 0.5)):
        P.cerchio((X, y, z), 0.312, 0.02, (0.12, 0.115, 0.11), 'x', 4, 14, schiaccia=1.0 if k else 0.97)
        P.cerchio((X, y, z), 0.285, 0.009, ruggine(CROMO, 1.1, 1.8, 0.8), 'x', 3, 12)
        for a in (0.1, 0.65, 1.2, 1.75, 2.3, 2.85):
            if k and a == 1.2:
                continue
            d = Vector((0, math.cos(a), math.sin(a))) * 0.28
            P.filo(Vector((X, y, z)) - d, Vector((X, y, z)) + d, 0.003, CROMO, 0.0, 1)
        P.tubo((X - 0.05, y, z), (X + 0.05, y, z), 0.014, CROMO, 5)
        P.asse(0, X + 0.02, y + 0.268, y + 0.282, z - 0.016, z + 0.016, FERRO_S)
        P.asse(X + 0.012, X + 0.026, y + 0.268, y + 0.32, z - 0.016, z + 0.016, FERRO_S)
    bar = lambda y0, z0, y1, z1, q=0.016: S.tubo((X, y + y0, z0), (X, y + y1, z1), q, N, 5)
    bar(0.0, -0.5, 0.42, -0.36)
    bar(0.34, -0.38, -0.03, 0.02)
    bar(0.37, -0.37, 0.35, 0.14)
    bar(-0.03, 0.02, 0.44, 0.18)
    bar(0.0, 0.5, 0.35, 0.14, 0.011)
    bar(0.0, 0.5, -0.03, 0.02, 0.011)
    P.cuscino(X, y + 0.475, 0.2, 0.13, 0.06, 0.25, (0.5, 0.52, 0.5), n=(2, 1, 3), tondo=0.4)
    P.tornio(X, 0.18, [(0.02, y + 0.42), (0.03, y + 0.455)], (0.5, 0.52, 0.5), 5)
    P.giro([(X - 0.2, y + 0.4, -0.27), (X - 0.12, y + 0.46, -0.35), (X, y + 0.455, -0.37), (X + 0.12, y + 0.46, -0.35), (X + 0.2, y + 0.4, -0.27)], 0.012, CROMO, 4)
    for s in (-1, 1):
        P.tubo((X + s * 0.17, y + 0.422, -0.3), (X + s * 0.2, y + 0.4, -0.27), 0.018, NERO, 5)
    P.cerchio((X + 0.04, y - 0.03, 0.02), 0.085, 0.008, FERRO, 'x', 3, 9)
    P.filo((X + 0.04, y + 0.055, 0.03), (X + 0.04, y + 0.035, 0.5), 0.006, RUGGINE, 0.0, 1)
    P.filo((X + 0.04, y - 0.115, 0.03), (X + 0.04, y - 0.035, 0.5), 0.006, RUGGINE, 0.04, 3)
    for s in (-1, 1):
        P.tubo((X + s * 0.05, y - 0.03, 0.02), (X + s * 0.07, y - 0.03 - s * 0.16, 0.05), 0.009, CROMO, 4)
        P.asse(X + s * 0.075, X + s * 0.15, y - 0.045 - s * 0.16, y - 0.02 - s * 0.16, 0.02, 0.09, NERO)
    P.cuscino(X, y + 0.2, 0.33, 0.05, 0.17, 0.2, (0.38, 0.28, 0.2), n=(1, 2, 2), tondo=0.3)  # la borsa del portapacchi
    P.fai('ruote', r, col)
    S.fai('colore_telaio', r, col)


def tavolo_tondo():
    """la tovaglia fino a mezza gamba, il centrino di plastica, i fiori finti nel barattolo"""
    r, col = fk.root('tavolo-tondo')
    P, C, F = Pezzo(801, 0.5), Pezzo(802, 0.6, terra=False), Pezzo(803, 0.4, terra=False)
    P.tornio(0, 0, [(0.05, 0.1), (0.04, 0.2), (0.045, 0.66)], LEGNO_S, 6)
    for i in range(4):
        a = i * math.pi / 2 + 0.4
        P.giro([(0, 0.16, 0), (0.12 * math.cos(a), 0.1, 0.12 * math.sin(a)), (0.22 * math.cos(a), 0.012, 0.22 * math.sin(a))], 0.02, LEGNO_S, 4)
    n = 16
    anello = lambda y, q, onda: [Vector(((q + onda * (1 if j % 2 else -1)) * math.cos(-2 * math.pi * j / n), y + (0.02 * math.sin(j * 1.3) if onda else 0), (q + onda * (1 if j % 2 else -1)) * math.sin(-2 * math.pi * j / n))) for j in range(n)]
    top, sotto, orlo = anello(0.7, 0.385, 0), anello(0.68, 0.398, 0), anello(0.45, 0.39, 0.022)
    C.facce(top, [tuple(range(n))], scala(N, 1.05))
    for a, b, c in ((top, sotto, N), (sotto, orlo, lambda p: scala(N, 0.65 + 0.5 * ((p.x ** 2 + p.z ** 2) ** 0.5 > 0.395)))):
        C.facce(a + b, [(j, n + j, n + (j + 1) % n, (j + 1) % n) for j in range(n)], c)
    C.facce(sotto + orlo, [((j + 1) % n, n + (j + 1) % n, n + j, j) for j in range(n)], N_S, lambda p: Vector((p.x * 0.985, p.y, p.z * 0.985)))
    F.macchia('y+', (0.05, 0.7025, -0.05), 0.24, 0.24, (0.6, 0.56, 0.45), 12, 0.05)
    F.macchia('y+', (0.27, 0.7035, 0.12), 0.05, 0.04, (0.24, 0.1, 0.12), 8, 0.3)
    P.tornio(-0.12, 0.12, [(0.045, 0.7), (0.048, 0.83), (0.04, 0.85)], (0.42, 0.47, 0.44), 7)
    F.rett('x+', (-0.07, 0.77, 0.12), 0.06, 0.06, (0.5, 0.3, 0.2))
    for i in range(5):
        a = i * 1.35
        b = Vector((-0.12 + 0.075 * math.cos(a), 0.96 + 0.045 * (i % 2), 0.12 + 0.075 * math.sin(a)))
        P.filo((-0.12, 0.84, 0.12), b, 0.005, VERDE, 0, 1)
        P.palla(b.x, b.y, b.z, 0.034, 0.028, 0.034, ((0.55, 0.24, 0.26), (0.62, 0.52, 0.24), (0.58, 0.54, 0.5))[i % 3], 5, 3)
    P.facce([(-0.12, 0.85, 0.12), (-0.03, 0.92, 0.17), (0.0, 0.88, 0.2)], [(0, 1, 2), (2, 1, 0)], VERDE)
    P.fai('gamba', r, col)
    C.fai('colore_tovaglia', r, col, 0.5)
    F.fai('piatto_centrino', r, col, 0)


ASSETS = {'sgabello': sgabello, 'tavolo-cucina': tavolo_cucina, 'sedia-vestiti': sedia_vestiti, 'ventilatore': ventilatore, 'scatoloni': scatoloni,
          'cassetta-patate': cassetta_patate, 'paravento': paravento, 'dispensa': dispensa, 'pianta': pianta, 'damigiane': damigiane,
          'stendino': stendino, 'mappamondo': mappamondo, 'asse-stiro': asse_stiro, 'cucina-economica': cucina_economica, 'dondolo': dondolo,
          'pila-roba': pila_roba, 'vaso-grande': vaso_grande, 'passeggino': passeggino, 'materasso': materasso, 'bici-appesa': bici_appesa,
          'tavolo-tondo': tavolo_tondo}
