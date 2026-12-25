# La roba da garage: banco, scaffale, radio, cassaforte e doppietta (24 dicembre). Erano in codice (catalog/citta/,
# casa/colpi.ts, oggetti/armi.ts): stessi ingombri, piani, pezzi mobili e perni.
#   blender -b --factory-startup --python blender/casa/rifai.py -- officina [id ...]
import math
from mathutils import Matrix, Vector
import povero as T
from povero import (Pezzo, fk, scala, misto, ruggine, giro_xyz, scatola_cartone, N, N_S, N_C, LEGNO, LEGNO_S, LEGNO_C, GRIGIO, FERRO, FERRO_S,
                    RUGGINE, RUGGINE_C, SMALTO, NERO, CARTONE, CARTA, SCOTCH, TELA, CROMO)

MISURE = {
    'banco-lavoro': (-0.35, 0.5, 0, 1.15, -0.9, 0.9),
    'scaffale': (-0.22, 0.22, 0, 2.02, -0.52, 0.52),
    'radio': (-0.1, 0.13, 0, 0.593, -0.18, 0.18),
    'cassaforte-chiusa': (-0.23, 0.3, 0, 0.62, -0.26, 0.26),
    'cassaforte-aperta': (-0.23, 0.68, 0, 0.62, -0.26, 0.355),
    'doppietta': (-0.051, 0.042, -0.065, 0.102, -0.438, 0.138),
}


def banco_lavoro():
    """porte vecchie inchiodate su quattro travetti, la morsa arrugginita, i barattoli di viti"""
    r, col = fk.root('banco-lavoro')
    P, F = Pezzo(201, 0.8), Pezzo(202, 0.4)
    for i, (z0, z1, c) in enumerate(((-0.9, -0.31, LEGNO), (-0.3, 0.33, LEGNO_S), (0.34, 0.9, LEGNO))):
        P.asse(-0.35, 0.35 - 0.012 * (i % 2), 0.85, 0.92, z0, z1, scala(c, 0.95 + i * 0.05), smusso=0.01)
    for x in (-0.29, 0.29):
        for z in (-0.83, 0.83):
            P.asse(x - 0.04, x + 0.04, 0, 0.86, z - 0.04, z + 0.04, LEGNO_S, gira=(0.03 * (1 if z > 0 else -1), 0, 0))
    P.asse(0.27, 0.3, 0.68, 0.8, -0.86, 0.86, LEGNO_C, gira=(0.012, 0, 0))
    P.asse(-0.3, 0.3, 0.2, 0.23, -0.85, 0.85, (0.44, 0.36, 0.27), n=(1, 1, 3), storta=0.012)
    P.tubo((-0.3, 0.24, -0.82), (-0.3, 0.82, 0.8), 0.014, RUGGINE, 4)  # il tondino che lo tiene in squadra
    # sotto: una cassetta, una latta, uno straccio
    P.asse(-0.2, 0.2, 0.23, 0.45, -0.7, -0.25, LEGNO_C, storta=0.012)
    P.asse(-0.17, 0.17, 0.44, 0.452, -0.67, -0.28, NERO)
    P.tornio(0.0, 0.3, [(0.1, 0.23), (0.1, 0.5), (0.085, 0.505)], ruggine((0.36, 0.41, 0.34), 0.2, 0.45), 8)
    # la morsa
    fe = ruggine((0.32, 0.36, 0.38), 0.9, 1.06, 0.7)
    P.asse(0.16, 0.36, 0.92, 0.95, 0.56, 0.74, fe)
    P.asse(0.18, 0.27, 0.95, 1.06, 0.58, 0.72, fe, smusso=0.012)
    P.asse(0.31, 0.37, 0.94, 1.06, 0.58, 0.72, fe, smusso=0.012)
    P.tubo((0.2, 0.985, 0.65), (0.47, 0.985, 0.65), 0.018, FERRO, 6)
    P.tubo((0.47, 0.9, 0.62), (0.47, 1.07, 0.68), 0.009, CROMO, 4)
    P.palla(0.47, 1.07, 0.68, 0.016, 0.016, 0.016, CROMO, 5, 3)
    P.palla(0.47, 0.9, 0.62, 0.016, 0.016, 0.016, CROMO, 5, 3)
    # la cassetta degli attrezzi aperta, col manico di filo
    rosso = ruggine((0.46, 0.17, 0.13), 0.9, 1.1, 0.7)
    P.asse(-0.24, 0.02, 0.92, 1.05, -0.74, -0.28, rosso)
    P.asse(-0.22, 0.0, 1.045, 1.054, -0.72, -0.3, NERO)
    P.giro([(-0.11, 1.04, -0.72), (-0.11, 1.13, -0.68), (-0.11, 1.145, -0.5), (-0.11, 1.13, -0.34), (-0.11, 1.04, -0.3)], 0.008, FERRO, 4)
    P.tubo((-0.17, 1.06, -0.66), (-0.05, 1.085, -0.34), 0.014, LEGNO_C, 4)
    P.asse(-0.08, 0.0, 1.05, 1.085, -0.62, -0.56, FERRO, gira=(0.2, 0.4, 0))
    # la chiave, i barattoli di viti, lo straccio unto, il martello
    P.asse(0.02, 0.24, 0.921, 0.936, -0.02, 0.02, CROMO, gira=(0, 0.5, 0))
    P.asse(0.2, 0.25, 0.921, 0.938, -0.09, -0.03, CROMO, gira=(0, 0.5, 0))
    for x, z, c, h in ((-0.22, 0.3, (0.5, 0.53, 0.48), 0.12), (-0.24, 0.44, (0.42, 0.36, 0.27), 0.1), (-0.12, 0.4, (0.32, 0.4, 0.42), 0.08)):
        P.tornio(x, z, [(0.05, 0.92), (0.05, 0.92 + h)], c, 7)
        P.tornio(x, z, [(0.042, 0.921 + h), (0.0, 0.93 + h)], RUGGINE_C, 5, tappi=False)
    P.tubo((0.0, 0.935, 0.38), (0.23, 0.935, 0.47), 0.012, LEGNO_C, 5)
    P.asse(0.215, 0.25, 0.92, 0.955, 0.42, 0.54, FERRO_S, gira=(0, 0.38, 0))
    P.telo(lambda v, u: Vector((0.2 + 0.17 * u, 0.935 - (0.13 * max(0, u - 0.86) * 7 if u > 0.86 else 0) + 0.008 * math.sin(v * 9 + u * 4), -0.62 + 0.24 * v)), 3, 4, (0.38, 0.3, 0.24), doppio=True)
    for x, z, a, b in ((0.05, 0.62, 0.11, 0.16), (0.12, -0.15, 0.14, 0.1), (-0.05, 0.08, 0.06, 0.08)):
        F.macchia('y+', (x, 0.9225, z), b, a, (0.1, 0.08, 0.07), 9, 0.4)
    P.fai('banco', r, col)
    F.fai('piatto_olio', r, col, 0)


def scaffale():
    """lo scaffale di angolari coi ripiani imbarcati, un barattolo colato, lo scatolone, un faro di ricambio"""
    r, col = fk.root('scaffale')
    P, F = Pezzo(211, 0.8), Pezzo(212, 0.4)
    fe = ruggine((0.35, 0.38, 0.37), 0, 1.4, 0.9)
    for x in (-0.2, 0.2):
        for z in (-0.5, 0.5):
            P.asse(x - 0.02, x + 0.02, 0, 1.9, z - 0.005, z + 0.005, fe, n=(1, 3, 1))
            P.asse(x + (0.014 if x > 0 else -0.02), x + (0.02 if x > 0 else -0.014), 0, 1.9, min(z, z - 0.035 * (1 if z > 0 else -1)), max(z, z - 0.035 * (1 if z > 0 else -1)), fe, n=(1, 3, 1))
    P.tubo((-0.2, 0.3, -0.5), (-0.2, 1.8, 0.5), 0.007, FERRO_S, 3)
    P.tubo((-0.2, 1.8, -0.5), (-0.2, 0.3, 0.5), 0.007, FERRO_S, 3)
    for s in range(4):
        y = 0.2 + s * 0.55
        cala = (0.0, 0.022, 0.01, 0.0)[s]
        P.asse(-0.22, 0.22, y, y + 0.03, -0.52, 0.52, scala((0.37, 0.37, 0.34), 1 - 0.1 * (s % 2)), n=(1, 1, 4), at=lambda p, c=cala: p - Vector((0, c * (1 - (p.z / 0.52) ** 2), 0)))
    scatola_cartone(P, F, -0.01, 0.23, -0.23, 0.32, 0.22, 0.36, 0.1)
    P.tornio(0.0, 0.25, [(0.12, 0.23), (0.13, 0.4), (0.125, 0.41)], ruggine((0.3, 0.33, 0.28), 0.2, 0.4), 8)
    P.giro([(0, 0.4, 0.13), (0.09, 0.46, 0.2), (0.09, 0.46, 0.3), (0, 0.4, 0.37)], 0.005, FERRO_S, 3)
    for z, c, co in ((0.27, (0.5, 0.2, 0.15), (0.6, 0.27, 0.2)), (0.07, (0.3, 0.42, 0.33), (0.7, 0.68, 0.58))):
        P.tornio(0.0, z, [(0.08, 0.765), (0.08, 0.94)], c, 8)
        P.tornio(0.0, z, [(0.084, 0.94), (0.084, 0.952)], FERRO, 8)
        F.colata('x+', (0.0815, 0.95, z + 0.02), 0.07, 0.13, co)
    P.asse(-0.1, 0.12, 0.76, 0.86, -0.42, -0.16, LEGNO_C, storta=0.01, gira=(0, 0.2, 0))  # la cassettina delle viti
    for i in range(3):
        P.tubo((-0.02 + i * 0.03, 0.8, -0.35 + i * 0.05), (0.02 + i * 0.03, 0.97, -0.4 + i * 0.1), 0.008, (FERRO, LEGNO, CROMO)[i], 4)
    scatola_cartone(P, None, 0.0, 1.33, -0.02, 0.26, 0.15, 0.56, 0.06, True)
    P.giro([(0.02, 1.36, 0.36), (0.1, 1.38, 0.43), (0.0, 1.4, 0.47), (-0.09, 1.38, 0.4), (0.03, 1.42, 0.35)], 0.014, NERO, 4)
    # in cima: il faro di ricambio e un pezzo di tubo
    P.tornio(0, 0, [(0.03, 0.0), (0.1, 0.075), (0.105, 0.09)], CROMO, 8, at=Matrix.Translation((-0.03, 1.93, 0.2)) @ Matrix.Rotation(-1.35, 4, 'Z'))
    P.tornio(0, 0, [(0.092, 0.091), (0.05, 0.105)], (0.55, 0.57, 0.52), 8, at=Matrix.Translation((-0.03, 1.93, 0.2)) @ Matrix.Rotation(-1.35, 4, 'Z'))
    P.tubo((0.05, 1.915, -0.48), (-0.08, 1.915, 0.02), 0.032, ruggine((0.45, 0.43, 0.38), 1.8, 1.95), 6)
    P.fai('scaffale', r, col)
    F.fai('piatto_segni', r, col, 0)


def radio():
    """la radio a valvole del garage: cassa scollata, l'antenna è una gruccia con la stagnola"""
    r, col = fk.root('radio')
    P, W, L, F = Pezzo(221, 0.5, terra=False), Pezzo(222, 0.6, terra=False), Pezzo(223, 0.3, terra=False), Pezzo(224, 0.3, terra=False)
    W.asse(-0.1, 0.1, 0.012, 0.22, -0.18, 0.18, N, smusso=0.016, spigolo=N_C)
    for z in (-0.14, 0.14):
        P.asse(-0.07, 0.07, 0, 0.014, z - 0.02, z + 0.02, NERO)
    P.asse(0.098, 0.104, 0.035, 0.195, -0.155, 0.025, (0.5, 0.42, 0.28))
    for i in range(5):
        F.rett('x+', (0.1055, 0.055 + i * 0.03, -0.065), 0.17, 0.009, (0.3, 0.23, 0.15))
    F.nastro('x+', (0.107, 0.17, -0.14), (0.107, 0.06, -0.09), 0.026, SCOTCH)
    P.asse(0.098, 0.104, 0.12, 0.185, 0.038, 0.162, FERRO_S)
    L.rett('x+', (0.1055, 0.153, 0.1), 0.105, 0.045, (0.85, 0.66, 0.32))
    F.rett('x+', (0.107, 0.153, 0.085), 0.006, 0.042, (0.55, 0.14, 0.1))
    for z, c in ((0.065, NERO), (0.135, (0.5, 0.46, 0.38))):  # le manopole spaiate
        P.tubo((0.1, 0.07, z), (0.13, 0.07, z), 0.024, c, 7)
    P.giro([(-0.05, 0.2, 0.12), (-0.05, 0.34, 0.115), (-0.045, 0.44, 0.04), (-0.05, 0.59, 0.02)], 0.005, CROMO, 4)
    P.asse(-0.062, -0.036, 0.5, 0.58, 0.005, 0.045, (0.7, 0.7, 0.68), storta=0.01)
    F.strati('y+', (0.05, 0.2215, -0.1), 0.05, 0.03, [(1, NERO)], 0.001, 8)
    P.fai('radio', r, col)
    W.fai('colore_legno', r, col)
    L.fai('luce_scala', r, col)
    F.fai('piatto_segni', r, col, 0)


def cassaforte():
    """la cassaforte dell'ufficio paghe: vernice verde scrostata, i segni del piede di porco, il quadrante d'ottone
    nero; aperta: lo sportello spalancato coi catenacci, qualche carta rimasta"""
    for v, r, col in T.radici('cassaforte', ('chiusa', 'aperta')):
        P, F = Pezzo(231, 0.6), Pezzo(232, 0.3)
        verde = (0.21, 0.27, 0.24)
        c = ruggine(verde, 0.0, 0.3, 0.7)
        P.asse(-0.23, 0.2, 0.04, 0.09, -0.26, 0.26, c)
        P.asse(-0.23, 0.2, 0.57, 0.62, -0.26, 0.26, c, smusso=0.008, spigolo=RUGGINE)
        P.asse(-0.23, 0.2, 0.09, 0.57, -0.26, -0.21, c, n=(1, 2, 1))
        P.asse(-0.23, 0.2, 0.09, 0.57, 0.21, 0.26, c, n=(1, 2, 1))
        P.asse(-0.23, -0.19, 0.09, 0.57, -0.21, 0.21, (0.12, 0.13, 0.12))
        for x in (-0.18, 0.14):
            for z in (-0.2, 0.2):
                P.post(x, z, 0, 0.045, 0.035, FERRO_S, seg=6)
        for z, y, a, b in ((0.05, 0.6205, 0.1, 0.07), (-0.17, 0.6205, 0.05, 0.08)):
            F.strati('y+', (0.0, y, z), a, b, [(1, RUGGINE), (0.75, FERRO)], 0.0015, 9)
        for s in (-1, 1):
            F.strati('z+' if s > 0 else 'z-', (-0.06 * s, 0.4, s * 0.261), 0.09, 0.07, [(1, RUGGINE), (0.7, FERRO)], 0.0015, 9)
        # lo sportello, disegnato chiuso e poi girato sul cardine
        g = Matrix() if v == 'chiusa' else Matrix.Translation((0.45, 0, 0.055)) @ Matrix.Rotation(-math.pi / 2, 4, 'Y')
        D, G = Pezzo(233, 0.6), Pezzo(234, 0.3)
        D.asse(0.19, 0.24, 0.08, 0.58, -0.23, 0.23, c, at=g, n=(1, 2, 2))
        D.asse(0.24, 0.252, 0.13, 0.53, -0.18, 0.18, ruggine(scala(verde, 1.2), 0.05, 0.4, 0.6), at=g, n=(1, 2, 1))
        for y in (0.16, 0.5):
            D.tubo((0.235, y - 0.035, 0.238), (0.235, y + 0.035, 0.238), 0.016, RUGGINE, 5, at=g)
        tond = lambda y, z, prof, k, seg=9: D.tornio(0, 0, prof, k, seg, at=g @ Matrix.Translation((0.25, y, z)) @ Matrix.Rotation(-math.pi / 2, 4, 'Z'))
        tond(0.42, 0.0, [(0.066, 0.0), (0.062, 0.022)], (0.4, 0.38, 0.32), 10)
        tond(0.42, 0.0, [(0.042, 0.022), (0.036, 0.05)], NERO, 8)
        tond(0.25, 0.02, [(0.022, 0.0), (0.02, 0.045)], CROMO, 6)
        for a in (0.5, 0.5 + 2.094, 0.5 + 4.189):  # la maniglia a tre bracci
            D.tubo((0.28, 0.25, 0.02), (0.285, 0.25 + 0.075 * math.sin(a), 0.02 + 0.075 * math.cos(a)), 0.009, CROMO, 4, at=g)
        for i in range(8):
            a = i * math.pi / 4
            q = [g @ Vector((0.2735, 0.42 + rr * math.sin(a + d), rr * math.cos(a + d))) for rr, d in ((0.046, 0.05), (0.059, 0.05), (0.059, -0.05), (0.046, -0.05))]
            G.facce(q, [(3, 2, 1, 0)], (0.68, 0.65, 0.55))
        # scrostature, graffi del piede di porco lungo il bordo, l'adesivo dell'inventario
        cart = [[(0.2535, 0.17 + 0.05 * math.sin(a) * f, -0.1 + 0.06 * math.cos(a) * f) for a in (0, 0.8, 1.6, 2.5, 3.4, 4.3, 5.4)] for f in (1, 0.7)]
        for k, (q, cc) in enumerate(zip(cart, (RUGGINE, FERRO))):
            G.facce([g @ (Vector(p) + Vector((k * 0.001, 0, 0))) for p in q], [tuple(reversed(range(7)))], cc)
        for y0, y1 in ((0.3, 0.33), (0.36, 0.35), (0.4, 0.45)):
            G.facce([g @ Vector(p) for p in ((0.2415, y0, -0.228), (0.2415, y0 + 0.014, -0.228), (0.2415, y1 + 0.012, -0.185), (0.2415, y1, -0.185))], [(0, 1, 2, 3), (3, 2, 1, 0)], CROMO)
        G.facce([g @ Vector(p) for p in ((0.2535, 0.475, 0.15), (0.2535, 0.475, 0.07), (0.2535, 0.52, 0.066), (0.2535, 0.52, 0.146))], [(0, 1, 2, 3)], CARTA)
        if v == 'aperta':
            P.asse(-0.19, 0.12, 0.31, 0.33, -0.21, 0.21, (0.36, 0.3, 0.22))
            P.asse(-0.12, 0.08, 0.33, 0.34, -0.12, 0.06, CARTA, gira=(0, 0.3, 0))
            P.asse(-0.1, 0.05, 0.09, 0.13, -0.05, 0.15, (0.42, 0.33, 0.22), gira=(0, -0.2, 0))
            for y in (0.2, 0.33, 0.46):  # i catenacci
                D.tubo((0.205, y, -0.2), (0.205, y, -0.255), 0.013, CROMO, 5, at=g)
            D.asse(0.182, 0.192, 0.18, 0.48, -0.15, 0.1, FERRO, at=g)
            G.facce([g @ Vector(p) for p in ((0.1805, 0.25, -0.1), (0.1805, 0.25, 0.04), (0.1805, 0.42, 0.04), (0.1805, 0.42, -0.1))], [(0, 1, 2, 3)], (0.58, 0.53, 0.42))
        P.fai('cassa', r, col)
        D.fai('sportello', r, col)
        F.fai('piatto_segni', r, col, 0)
        G.fai('piatto_sportello', r, col, 0)


ACC = (0.17, 0.175, 0.19)
ACC_L = (0.3, 0.31, 0.33)
USATO = (0.48, 0.48, 0.47)
BUCO = (0.02, 0.02, 0.02)
OTTONE = (0.62, 0.47, 0.2)
NOCE = (0.37, 0.2, 0.1)
NASTRO_N = (0.09, 0.09, 0.1)
BOSSOLO = (0.58, 0.14, 0.11)


def doppietta():
    """canne segate col ferro da officina, il calcio tagliato e fasciato di nastro; tenuta insieme da una fascetta"""
    r, col = fk.root('doppietta')
    P, B, H = Pezzo(241, 0.35, terra=False), Pezzo(242, 0.35, terra=False), Pezzo(243, 0.2, terra=False)
    lungo = Matrix.Rotation(-math.pi / 2, 4, 'X')

    def giro_z(Q, x, y, prof, c, seg=10, **kw):  # profilo [(raggio, z)] da dietro verso la bocca
        Q.tornio(x, y, [(p[0], -p[1], *p[2:]) for p in prof], c, seg, at=lungo, **kw)

    # ---- canne: ruotano sul perno della bascula
    for s in (-1, 1):
        x = s * 0.0205
        logora = lambda p: misto(ACC, USATO, 0.55 * max(0, (p.y - 0.36) / 0.07))  # p.y: quanto si è avanti
        giro_z(B, x, 0.056, [(0.021, -0.08), (0.0208, -0.12), (0.0192, -0.16), (0.0188, -0.41), (0.0196, -0.434)], logora, tappi=False)
        giro_z(B, x, 0.056, [(0.0196, -0.434), (0.0145, -0.4375 + 0.002 * s)], USATO, tappi=False)  # il taglio, storto
        giro_z(B, x, 0.056, [(0.0145, -0.4355), (0.0, -0.4)], BUCO, tappi=False)
        giro_z(B, x, 0.056, [(0.0, -0.0765), (0.0205, -0.0775)], ACC_L, tappi=False)
        giro_z(B, x, 0.056, [(0.0, -0.0757), (0.0135, -0.076)], OTTONE, 8, tappi=False)
        giro_z(B, x, 0.056, [(0.0, -0.0745), (0.0042, -0.075)], USATO, 6, tappi=False)
    B.asse(-0.0045, 0.0045, 0.069, 0.077, -0.42, -0.085, ACC_L, n=(1, 1, 3))
    B.palla(0, 0.08, -0.415, 0.0045, 0.005, 0.0045, OTTONE, 6, 4)
    B.asse(-0.0415, 0.0415, 0.036, 0.07, -0.349, -0.337, USATO, smusso=0.004)  # la fascetta da idraulico
    B.asse(0.0405, 0.042, 0.045, 0.06, -0.353, -0.333, ACC)
    B.cuscino(0, 0.029, -0.2, 0.05, 0.034, 0.19, NOCE, n=(3, 2, 5), tondo=0.3)
    for s in (-1, 1):  # le tacche della presa
        for i in range(5):
            B.asse(s * 0.0225 - 0.0012, s * 0.0225 + 0.0012, 0.02, 0.036, -0.15 - i * 0.022 - 0.0015, -0.15 - i * 0.022 + 0.0015, (0.2, 0.1, 0.05), gira=(0.6, 0, 0))
    # ---- bascula: ferro consumato, un'incisione che non si legge più
    P.asse(-0.03, 0.03, 0.018, 0.072, -0.077, -0.004, lambda p: misto(USATO, ACC_L, 0.5 + 0.5 * math.sin(p.z * 90 + p.y * 60)), smusso=0.006, spigolo=USATO)
    P.asse(-0.014, 0.014, 0.07, 0.079, -0.06, 0.0, ACC_L, smusso=0.003)
    for s in (-1, 1):
        x = s * 0.031
        P.asse(min(x, x - s * 0.002), max(x, x - s * 0.002), 0.026, 0.06, -0.07, -0.012, (0.4, 0.4, 0.39))
        P.palla(s * 0.0315, 0.045, -0.044, 0.0016, 0.007, 0.014, ACC, 6, 4)
        P.palla(s * 0.0315, 0.052, -0.058, 0.0016, 0.0045, 0.005, ACC, 5, 3)
        for y, z in ((0.03, -0.064), (0.032, -0.016)):
            P.tubo((s * 0.03, y, z), (s * 0.0335, y, z), 0.0038, ACC, 6)
        H.asse(s * 0.019 - 0.0045, s * 0.019 + 0.0045, 0.068, 0.096, -0.01, 0.0, ACC, gira=(-0.45, 0, 0), smusso=0.0025)
        H.tubo((s * 0.019 - 0.006, 0.096, 0.0045), (s * 0.019 + 0.006, 0.096, 0.0045), 0.0062, ACC_L, 6)
    P.asse(-0.002, 0.008, 0.079, 0.0855, -0.006, 0.03, ACC_L, gira=(0, 0.25, 0), smusso=0.002)
    # ---- grilletti, ponticello di tondino
    for z in (-0.045, -0.024):
        P.giro([(0, 0.022, z + 0.003), (0, 0.008, z + 0.001), (0, -0.002, z - 0.005)], 0.0028, USATO, 4)
    P.giro([(0, 0.022, -0.068), (0, 0.0, -0.066), (0, -0.014, -0.05), (0, -0.017, -0.03), (0, -0.01, -0.008), (0, 0.012, 0.004)], 0.004, ACC_L, 5)
    # ---- il calcio segato: noce, nastro isolante, il taglio chiaro
    def sez(z, y, w, h):
        return [Vector((w * math.cos(a) * (1.12 - 0.12 * abs(math.sin(a))), y + h * math.sin(a), z)) for a in (k * math.pi / 5 for k in range(10))]
    calcio = [sez(-0.006, 0.044, 0.024, 0.027), sez(0.02, 0.034, 0.02, 0.025), sez(0.05, 0.012, 0.019, 0.026), sez(0.085, -0.014, 0.0205, 0.029), sez(0.122, -0.032, 0.022, 0.032)]
    P.anelli(calcio, lambda p: misto(NOCE, (0.24, 0.12, 0.06), 0.5 + 0.5 * math.sin(p.z * 160 + p.y * 40)))
    t = calcio[-1]
    P.facce([p + Vector((0, 0, 0.0006)) for p in t], [tuple(range(10))], (0.55, 0.4, 0.25))
    for i, k in enumerate((0.42, 0.62, 0.85)):  # tre giri di nastro, sovrapposti male
        a, b = calcio[2], calcio[3]
        q0 = [p.lerp(w, k - 0.13) for p, w in zip(a, b)]
        q1 = [p.lerp(w, k + 0.14) for p, w in zip(a, b)]
        ce = lambda q: sum(q, Vector()) / 10
        f = 1.07 + 0.03 * i
        q0, q1 = [ce(q0) + (p - ce(q0)) * f for p in q0], [ce(q1) + (p - ce(q1)) * (f + 0.03) for p in q1]
        P.anelli([q0, q1], scala(NASTRO_N, 1 + 0.4 * i))
    P.asse(0.019, 0.0235, -0.03, -0.004, 0.066, 0.084, NASTRO_N, gira=(0.9, 0, 0.35))  # il nastro che si scolla
    for i in range(4):  # le tacche
        P.asse(-0.0225, -0.0205, 0.03 - i * 0.004, 0.044 - i * 0.004, 0.008 + i * 0.006, 0.0095 + i * 0.006, (0.62, 0.45, 0.28), gira=(0.3, 0, 0))
    # ---- tre cartucce infilate in un elastico
    P.asse(-0.0365, -0.0325, 0.04, 0.054, -0.066, -0.002, NASTRO_N)
    for i in range(3):
        P.tornio(-0.0425, -0.054 + i * 0.02, [(0.0085, 0.0235), (0.0085, 0.033)], OTTONE, 7)
        P.tornio(-0.0425, -0.054 + i * 0.02, [(0.008, 0.033), (0.008, 0.063 + 0.003 * (i == 1))], BOSSOLO, 7)
    T.mobile('canne', (0, 0.028, -0.085), r, col, [(B, 'canne', 0.75)])
    T.mobile('cani', (0, 0.07, -0.008), r, col, [(H, 'cani')])
    P.fai('fusto', r, col, 0.75)


ASSETS = {'banco-lavoro': banco_lavoro, 'scaffale': scaffale, 'radio': radio, 'cassaforte': cassaforte, 'doppietta': doppietta}
