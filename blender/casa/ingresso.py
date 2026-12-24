# Porte, lampade, bagno, stufa, acquario e tappeti, vissuti (24 dicembre): erano scatole in codice (catalog/casa/, citta/).
# Coordinate del gioco: davanti +x, origine a terra (le lampade: origine al soffitto). Collisori, luci e colori restano
# nel catalogo.
#   blender -b --factory-startup --python blender/casa/rifai.py -- ingresso [id ...]
import math, random
from mathutils import Matrix, Vector
import povero as T
from povero import (Pezzo, fk, scala, misto, ruggine, giro_xyz, scatola_cartone, mattone, N, N_S, N_C, LEGNO, LEGNO_S, LEGNO_C, GRIGIO, FERRO,
                    FERRO_S, RUGGINE, RUGGINE_C, SMALTO, NERO, CARTONE, CARTA, SCOTCH, TELA, GOMMAPIUMA, CROMO, MUFFA)

LUCE = (1, 0.9, 0.62)
SPENTA = (0.68, 0.67, 0.6)
CERAMICA = (0.74, 0.72, 0.64)

MISURE = {
    'porta-interna': (0, 0.105, 0, 2.08, -0.47, 0.47),
    'cassette-posta': (-0.12, 0.135, 0.9, 1.61, -0.6, 0.6),
    'contatori': (-0.08, 0.105, 1.5, 2.5, -0.4, 0.4),
    'lampadario': (-0.24, 0.24, -0.69, 0, -0.213, 0.213),
    'lampada-soffitto': (-0.075, 0.075, -0.21, 0, -0.075, 0.075),
    'lampada-stelo': (-0.24, 0.24, 0, 1.7, -0.24, 0.24),
    'lampadina': (-0.045, 0.045, -0.06, 0.06, -0.045, 0.045),
    'lavandino': (-0.28, 0.2, 0, 1.6, -0.28, 0.28),
    'lavatrice': (-0.3, 0.31, 0, 0.82, -0.3, 0.3),
    'scaldabagno': (-0.22, 0.23, 1.15, 2.16, -0.22, 0.22),
    'stufa-ceramica': (-0.3, 0.335, 0, 2.5, -0.42, 0.42),
    'acquario-intero': (-0.18, 0.19, 0, 1.09, -0.42, 0.42),
    'tappeto': (-1.3, 1.3, 0.02, 0.065, -1.5, 1.5),
    'tappeto-parete': (0, 0.04, 0.9, 2.3, -1, 1),
}


# ============================================================ porte
def porta_appartamento():
    """la porta sul pianerottolo, cardine in z 0, la faccia verso la scala a −x; `sx` è la stessa allo specchio (il
    lato dell'appartamento, k.n)"""
    n = 0
    for v in ('legno', 'imbottita', 'blindata'):
        for lato in ('dx', 'sx'):
            r, col = fk.root(f'porta-appartamento-{v}-{lato}', x=n * 1.5)
            n += 1
            P, F = Pezzo(1 + n // 2, 0.7), Pezzo(5 + n // 2, 0.4)
            f = -0.036
            if v == 'legno':
                c = (0.4, 0.23, 0.15)
                P.asse(-0.024, 0.035, 0.01, 2.04, 0.01, 0.89, ruggine(c, 0, 0.7, 0.5, (0.22, 0.14, 0.1)), n=(1, 4, 2))
                for a, b, y0, y1 in ((0.01, 0.13, 0.01, 2.04), (0.77, 0.89, 0.01, 2.04), (0.13, 0.77, 1.9, 2.04), (0.13, 0.77, 1.05, 1.18), (0.13, 0.77, 0.01, 0.14)):
                    P.asse(-0.036, -0.024, y0, y1, a, b, scala(c, 1.12), n=(1, 2 if y1 - y0 > 1 else 1, 1))
                P.asse(-0.043, -0.03, 0.03, 0.42, 0.06, 0.84, LEGNO_C, gira=(0.012, 0, 0), n=(1, 1, 2))  # il compensato dove l'hanno sfondata
                for z in (0.1, 0.45, 0.8):
                    for y in (0.07, 0.38):
                        P.asse(-0.047, -0.042, y - 0.008, y + 0.008, z - 0.008, z + 0.008, FERRO_S)
                F.strati('x-', (f - 0.001, 1.52, 0.06), 0.045, 0.2, [(1, scala(c, 0.7)), (0.85, LEGNO_C)], 0.0015, 9)
                F.strati('x-', (f - 0.001, 1.08, 0.7), 0.08, 0.06, [(1, scala(c, 0.7)), (0.85, LEGNO_C)], 0.0015, 9)
                P.asse(-0.042, -0.034, 0.86, 1.14, 0.74, 0.82, FERRO)
                F.macchia('x-', (-0.0435, 0.9, 0.78), 0.012, 0.018, NERO, 6, 0.1)
                F.macchia('x-', (f - 0.001, 1.25, 0.8), 0.02, 0.02, (0.65, 0.6, 0.48), 7, 0.2)  # il buco della serratura vecchia, stuccato
            elif v == 'imbottita':
                c = (0.33, 0.17, 0.12)
                P.asse(-0.02, 0.035, 0.01, 2.04, 0.01, 0.89, LEGNO_S, n=(1, 2, 1))

                def gonfia(u, w):  # la finta pelle tirata dai chiodi
                    y, z = 0.02 + 2.01 * u, 0.015 + 0.87 * w
                    q = abs(math.sin(u * 5 * math.pi)) * abs(math.sin(w * 3 * math.pi))
                    return Vector((-0.024 - 0.022 * q ** 0.5, y, z))
                P.telo(lambda w, u: gonfia(u, w), 6, 10, lambda w, u: scala(c, 1.25 if (int(w * 6 + 0.5) % 2 and int(u * 10 + 0.5) % 2) else 0.85))
                for i in range(6):
                    for j in range(4):
                        y, z = 0.02 + 0.402 * i, 0.015 + 0.29 * j
                        P.palla(-0.03, min(2.02, max(0.03, y)), min(0.875, max(0.025, z)), 0.007, 0.014, 0.014, (0.42, 0.36, 0.22), 5, 3)
                for a in (0, 1):  # il filo di nylon a croce fra i chiodi
                    P.filo((-0.043, 0.42 + a * 0.8, 0.02), (-0.043, 0.82 + a * 0.8, 0.87), 0.003, (0.5, 0.45, 0.35), 0.0, 1)
                    P.filo((-0.043, 0.82 + a * 0.8, 0.02), (-0.043, 0.42 + a * 0.8, 0.87), 0.003, (0.5, 0.45, 0.35), 0.0, 1)
                F.strati('x-', (-0.048, 0.62, 0.35), 0.05, 0.11, [(1, scala(c, 0.6)), (0.8, GOMMAPIUMA)], 0.002, 9)
                F.nastro('x-', (-0.052, 0.72, 0.27), (-0.052, 0.6, 0.44), 0.05, SCOTCH)
                P.asse(-0.05, -0.02, 0.88, 1.12, 0.74, 0.83, FERRO, smusso=0.008)
            else:
                c = (0.36, 0.38, 0.36)
                P.asse(-0.03, 0.035, 0.01, 2.04, 0.01, 0.89, ruggine(c, 0, 0.8), n=(1, 4, 2))
                for a, b, y0, y1 in ((0.01, 0.06, 0.01, 2.04), (0.84, 0.89, 0.01, 2.04), (0.06, 0.84, 1.98, 2.04), (0.06, 0.84, 0.01, 0.07), (0.06, 0.84, 1.24, 1.29), (0.06, 0.84, 0.62, 0.67)):
                    P.asse(-0.047, -0.03, y0, y1, a, b, ruggine((0.3, 0.31, 0.3), 0, 1.6), n=(1, 3 if y1 - y0 > 1 else 1, 1 if b - a < 0.2 else 2))
                for y in (0.35, 1.75):  # i cardini saldati, colati
                    P.tubo((-0.04, y - 0.07, 0.02), (-0.04, y + 0.07, 0.02), 0.02, RUGGINE_C, 5)
                P.asse(-0.062, -0.03, 1.0, 1.2, 0.66, 0.83, FERRO, smusso=0.01)
                P.asse(-0.068, -0.062, 1.07, 1.14, 0.72, 0.76, NERO)
                F.colata('x-', (-0.032, 1.23, 0.3), 0.3, 0.45, RUGGINE)
                F.colata('x-', (-0.032, 0.61, 0.6), 0.24, 0.4, RUGGINE)
                F.rett('x-', (-0.033, 1.62, 0.3), 0.26, 0.16, CARTA, gira=0.07)  # l'avviso del palazzo
                for i in range(3):
                    F.rett('x-', (-0.035, 1.66 - i * 0.035, 0.3), 0.19 - 0.05 * (i == 2), 0.01, (0.25, 0.25, 0.3), gira=0.07)
            # maniglia e spioncino: dov'erano
            P.tubo((-0.03, 1.0, 0.78), (-0.09, 1.0, 0.78), 0.011, CROMO, 5)
            P.asse(-0.118, -0.085, 0.985, 1.012, 0.7, 0.85, (0.45, 0.44, 0.4), gira=(0.07, 0, 0), smusso=0.006)
            P.tubo((-0.03, 1.55, 0.45), (-0.052, 1.55, 0.45), 0.018, (0.4, 0.34, 0.2), 6)
            P.tubo((-0.05, 1.55, 0.45), (-0.054, 1.55, 0.45), 0.01, NERO, 5)
            for ob in (P.fai('anta', r, col), F.fai('piatto_segni', r, col, 0)):
                if lato == 'sx':
                    T.specchia(ob)


def porta_interna():
    """la porta del bagno: smalto bianco a mani su mani, il vetro crepato con dietro il giornale, il gancetto"""
    r, col = fk.root('porta-interna')
    P, F = Pezzo(11, 0.7), Pezzo(12, 0.4)
    c = (0.68, 0.66, 0.57)
    P.asse(0.0, 0.045, 0.01, 2.0, -0.395, 0.395, ruggine(c, 0, 0.5, 0.55, (0.36, 0.31, 0.23)), n=(1, 4, 2))
    for s in (-1, 1):
        P.asse(0, 0.072, 0, 2.06, s * 0.43 - 0.038, s * 0.43 + 0.038, ruggine((0.58, 0.56, 0.47), 0, 0.6, 0.5, (0.33, 0.28, 0.2)), n=(1, 4, 1))
    P.asse(0, 0.074, 2.0, 2.08, -0.47, 0.47, (0.58, 0.56, 0.47), n=(1, 1, 2), storta=0.006)
    for z0, z1, y0, y1 in ((-0.3, 0.3, 0.16, 0.24), (-0.3, 0.3, 0.86, 0.93), (-0.3, -0.24, 0.24, 0.86), (0.24, 0.3, 0.24, 0.86), (-0.29, 0.29, 1.11, 1.15), (-0.29, 0.29, 1.8, 1.84), (-0.29, -0.25, 1.15, 1.8), (0.25, 0.29, 1.15, 1.8)):
        P.asse(0.045, 0.058, y0, y1, z0, z1, scala(c, 1.06))
    F.rett('x+', (0.047, 1.475, 0), 0.5, 0.65, lambda p: misto((0.45, 0.48, 0.44), (0.3, 0.32, 0.29), (1.8 - p.y)), n=(2, 3))
    F.rett('x+', (0.049, 1.32, 0.06), 0.36, 0.33, (0.6, 0.57, 0.47), gira=0.05)  # il giornale
    for i in range(4):
        F.rett('x+', (0.0505, 1.42 - i * 0.06, 0.06), 0.28, 0.02, (0.36, 0.35, 0.32), gira=0.05)
    for a, b in (((1.78, -0.2), (1.58, -0.05)), ((1.58, -0.05), (1.5, 0.22)), ((1.58, -0.05), (1.38, -0.13))):
        F.nastro('x+', (0.052, *a), (0.052, *b), 0.009, (0.72, 0.74, 0.68))
    F.nastro('x+', (0.054, 1.7, 0.0), (0.054, 1.46, 0.06), 0.045, SCOTCH)
    P.asse(0.05, 0.056, 1.86, 1.95, -0.08, 0.08, (0.27, 0.35, 0.48), gira=(0.1, 0, 0))
    F.scritta('WC', 0.05, 'x+', (0.0575, 1.905, 0), (0.7, 0.68, 0.6))
    P.tubo((0.04, 1.0, 0.32), (0.095, 1.0, 0.32), 0.011, CROMO, 5)
    P.asse(0.08, 0.105, 0.985, 1.01, 0.23, 0.36, (0.5, 0.48, 0.42), gira=(-0.1, 0, 0))
    P.giro([(0.05, 1.12, 0.37), (0.075, 1.1, 0.4), (0.075, 1.08, 0.43)], 0.005, FERRO_S, 3)
    for y, z, a, b in ((0.5, -0.05, 0.05, 0.09), (0.12, 0.3, 0.09, 0.05), (1.02, 0.12, 0.05, 0.03)):
        F.strati('x+', (0.0465, y, z), a, b, [(1, (0.45, 0.5, 0.42)), (0.7, LEGNO)], 0.0015, 9)
    P.fai('porta', r, col)
    F.fai('piatto_segni', r, col, 0)


def cassette_posta():
    """le cassette dell'androne: una senza sportello, una piegata, una bruciata, i numeri a vernice, bollette che
    spuntano"""
    r, col = fk.root('cassette-posta')
    P, F = Pezzo(21, 0.8, terra=False), Pezzo(22, 0.4, terra=False)
    verde = (0.27, 0.37, 0.32)
    sporco = ruggine(verde, 0.85, 1.35, 0.75)
    P.asse(-0.12, 0.085, 0.9, 1.6, -0.6, 0.6, scala(verde, 0.55), n=(1, 2, 4))
    for z in (-0.595, -0.3, 0, 0.3, 0.595):
        P.asse(-0.12, 0.112, 0.9, 1.6, z - 0.008, z + 0.008, sporco, n=(1, 2, 1))
    for y in (0.905, 1.13, 1.36, 1.595):
        P.asse(-0.12, 0.112, y - 0.008, y + 0.008, -0.6, 0.6, sporco, n=(1, 1, 3))
    num = 0
    for q in range(3):
        for k in range(4):
            num += 1
            y, z = 1.02 + (2 - q) * 0.228, 0.448 - k * 0.298
            if num == 7:
                F.rett('x+', (0.087, y, z), 0.27, 0.2, NERO)
                P.asse(0.0, 0.1, y - 0.1, y - 0.085, z - 0.1, z + 0.08, CARTA, gira=(0, 0.2, 0.08))
                continue
            g = {4: (0, -0.33, 0), 10: (0.05, 0, 0.05)}.get(num, (0, 0, 0))
            c = sporco if num != 9 else (lambda p: misto(NERO, verde, max(0, (p.y - 0.95) * 4)))
            P.asse(0.105, 0.116, y - 0.095, y + 0.095, z - 0.132, z + 0.132, c, gira=g, storta=0.004)
            if num != 4:
                F.rett('x+', (0.118, y + 0.055, z), 0.16, 0.016, NERO, gira=g[0])
                F.scritta(str(num), 0.06, 'x+', (0.118, y - 0.02, z - 0.02), (0.62, 0.6, 0.5), storta=0.12)
            if num in (2, 5, 12):
                P.asse(0.1, 0.135, y + 0.045, y + 0.052, z - 0.06, z + 0.05, CARTA, gira=(0, 0.1, -0.3))
            if num in (3, 11):
                F.macchia('x+', (0.1175, y - 0.05, z + 0.08), 0.03, 0.03, RUGGINE, 7, 0.4)
    P.asse(-0.1, 0.09, 1.6, 1.61, -0.25, 0.05, CARTA, gira=(0, 0.3, 0))
    P.fai('cassette', r, col)
    F.fai('piatto_segni', r, col, 0)


def contatori():
    """il quadro della luce: sportello che non c'è più, due contatori, i fusibili col filo di rame e i cavi scoperti"""
    r, col = fk.root('contatori')
    P, F = Pezzo(31, 0.8, terra=False), Pezzo(32, 0.4, terra=False)
    c = ruggine((0.42, 0.43, 0.39), 1.45, 2.0, 0.7)
    P.asse(-0.08, 0.0, 1.5, 2.1, -0.4, 0.4, c, n=(1, 2, 2))
    for z0, z1, y0, y1 in ((-0.4, -0.37, 1.5, 2.1), (0.37, 0.4, 1.5, 2.1), (-0.4, 0.4, 1.5, 1.525), (-0.4, 0.4, 2.075, 2.1)):
        P.asse(0.0, 0.08, y0, y1, z0, z1, c)
    for z, y in ((-0.2, 1.84), (0.16, 1.82)):
        P.asse(0.0, 0.085, y - 0.13, y + 0.11, z - 0.1, z + 0.1, (0.13, 0.13, 0.13), smusso=0.015, gira=(0.03 if z > 0 else 0, 0, 0))
        F.rett('x+', (0.088, y + 0.03, z), 0.14, 0.09, (0.62, 0.62, 0.55))
        F.rett('x+', (0.0895, y + 0.04, z), 0.11, 0.028, NERO)
        P.asse(0.08, 0.105, y - 0.11, y - 0.07, z - 0.03, z + 0.03, (0.45, 0.16, 0.13))
    for i in range(4):  # fusibili di porcellana, uno è un pezzo di filo
        z = -0.29 + i * 0.13
        if i == 2:
            P.giro([(0.02, 1.62, z), (0.07, 1.6, z), (0.02, 1.57, z)], 0.006, (0.6, 0.36, 0.18), 3)
            continue
        P.tubo((0.0, 1.6, z), (0.06, 1.6, z), 0.03, (0.66, 0.64, 0.56), 6)
    for a, b, k in (((0.03, 1.7, -0.2), (0.03, 1.63, -0.29), (0.45, 0.15, 0.12)), ((0.03, 1.69, 0.16), (0.04, 1.63, -0.03), NERO), ((0.04, 1.94, -0.12), (0.04, 1.92, 0.1), (0.24, 0.3, 0.42))):
        P.filo(a, b, 0.006, k, 0.03, 3)
    P.giro([(0.0, 2.08, 0.3), (0.01, 2.25, 0.3), (-0.01, 2.5, 0.29)], 0.02, NERO, 5)
    P.giro([(0.0, 2.08, 0.2), (0.03, 2.2, 0.17), (0.0, 2.5, 0.24)], 0.011, (0.45, 0.42, 0.34), 4)
    P.giro([(0.02, 2.09, -0.1), (0.06, 2.2, -0.02), (0.05, 2.3, 0.12), (0.0, 2.5, 0.2)], 0.009, (0.42, 0.16, 0.13), 3)
    F.scritta('НЕ ТРОГАТЬ', 0.05, 'x+', (0.003, 2.02, 0.0), (0.5, 0.14, 0.11), largo=0.4)
    P.fai('quadro', r, col)
    F.fai('piatto_segni', r, col, 0)


# ============================================================ lampade
def lampadario():
    """quattro bracci di finto ottone: tre paralumi di vetro e uno che non c'è più, una lampadina fulminata, il filo
    attorcigliato alla catena"""
    for i, (v, r, col) in enumerate(T.radici('lampadario', ('spento', 'acceso'))):
        P, L = Pezzo(41, 0.5, terra=False), Pezzo(42, 0, terra=False)
        ott = (0.4, 0.33, 0.2)
        P.tornio(0, 0, [(0.02, -0.07), (0.07, -0.03), (0.075, 0.0)], ott, 7)
        P.giro([(0, -0.05, 0), (0.008, -0.2, 0.004), (0, -0.4, 0)], 0.009, FERRO, 4)
        P.giro([(0.01, -0.03, 0.01), (-0.02, -0.15, 0.015), (0.022, -0.27, -0.012), (0.0, -0.41, 0.01)], 0.006, (0.6, 0.57, 0.48), 3)
        P.tornio(0, 0, [(0.01, -0.53), (0.035, -0.5), (0.028, -0.42), (0.012, -0.38)], ott, 6)
        for k in range(4):
            a = k * math.pi / 2
            u = Vector((math.cos(a), 0, math.sin(a)))
            giu = (0.0, -0.02, 0.012, -0.006)[k]
            e = u * 0.17 + Vector((0, -0.47 + giu, 0))
            P.giro([Vector((0, -0.47, 0)), u * 0.09 + Vector((0, -0.52 + giu, 0)), e], 0.009, ott, 4)
            P.tornio(e.x, e.z, [(0.022, e.y - 0.05), (0.022, e.y)], NERO, 6)
            fulminata = k == 2
            acc = v == 'acceso' and not fulminata
            Q = L if acc else P
            if k == 1:  # senza paralume: la lampadina nuda
                Q.tornio(e.x, e.z, [(0.014, e.y - 0.06), (0.032, e.y - 0.1), (0.03, e.y - 0.125), (0.0, e.y - 0.145)], LUCE if acc else SPENTA, 6)
            else:
                Q.tornio(e.x, e.z, [(0.03, e.y - 0.045), (0.052, e.y - 0.09), (0.07, e.y - 0.16), (0.066, e.y - 0.2), (0.0, e.y - 0.185)], LUCE if acc else (0.62, 0.6, 0.5), 7)
        P.fai('lampadario', r, col)
        if v == 'acceso':
            L.fai('luce_vetri', r, col)


def lampada_soffitto():
    """la lampadina che pende dal filo, col portalampada di bachelite e il gancio del lampadario mai comprato"""
    for v, r, col in T.radici('lampada-soffitto', ('accesa', 'spenta')):
        P, L = Pezzo(51, 0.4, terra=False), Pezzo(52, 0, terra=False)
        P.tornio(0, 0, [(0.075, -0.012), (0.06, 0.0)], (0.6, 0.57, 0.49), 6, tappi=True)
        P.giro([(0.03, -0.01, 0.0), (0.045, -0.035, 0.0), (0.025, -0.05, 0.0)], 0.005, FERRO_S, 3)
        P.giro([(0, -0.01, 0), (0.006, -0.05, 0.004), (0, -0.09, 0)], 0.006, (0.5, 0.47, 0.4), 3)
        P.tornio(0, 0, [(0.022, -0.125), (0.022, -0.1), (0.01, -0.085)], NERO, 6)
        (L if v == 'accesa' else P).tornio(0, 0, [(0.0, -0.21), (0.028, -0.2), (0.036, -0.175), (0.026, -0.145), (0.016, -0.122)], LUCE if v == 'accesa' else SPENTA, 6)
        P.fai('filo', r, col, 3)
        if v == 'accesa':
            L.fai('luce_lampadina', r, col, 3)


def lampadina():
    r, col = fk.root('lampadina')
    P, L = Pezzo(53, 0.4, terra=False), Pezzo(54, 0, terra=False)
    P.tornio(0, 0, [(0.026, 0.018), (0.028, 0.045), (0.012, 0.06)], NERO, 6)
    L.tornio(0, 0, [(0.0, -0.06), (0.032, -0.05), (0.045, -0.024), (0.034, 0.002), (0.02, 0.022)], (1.0, 0.86, 0.55), 7)
    P.fai('portalampada', r, col, 3)
    L.fai('luce_bulbo', r, col, 3)


def lampada_stelo():
    """il paralume bruciacchiato e storto con le frange, lo stelo raddrizzato col nastro"""
    for v, r, col in T.radici('lampada-stelo', ('spenta', 'accesa')):
        P, S, F = Pezzo(61, 0.6), Pezzo(62, 0.5 if v == 'spenta' else 0.25, terra=False), Pezzo(63, 0.3, terra=False)
        P.tornio(0, 0, [(0.16, 0), (0.15, 0.03), (0.04, 0.05), (0.02, 0.08)], LEGNO_S, 9)
        P.giro([(0, 0.06, 0), (0.012, 0.7, 0.008), (0.0, 1.42, 0)], 0.016, ruggine((0.45, 0.42, 0.35), 0, 1.0, 0.7), 5)
        P.tornio(0.012, 0.008, [(0.024, 0.66), (0.025, 0.78)], SCOTCH, 6, tappi=False)
        P.tornio(0, 0, [(0.02, 1.4), (0.02, 1.47)], NERO, 6)
        g = Matrix.Translation((0, 1.4, 0)) @ Matrix.Rotation(0.07, 4, 'Z')
        tubi = 10
        for i in range(tubi):
            a0, a1 = 2 * math.pi * i / tubi, 2 * math.pi * (i + 1) / tubi
            q = [Vector((rr * math.cos(a), y, rr * math.sin(a))) for a in (a0, a1) for rr, y in ((0.232, 0.0), (0.11, 0.285))]
            c = N if i % 2 else scala(N, 1.1)
            S.facce(q, [(0, 1, 3, 2)], c, g)
            S.facce([p * 0.985 for p in q], [(2, 3, 1, 0)], scala(c, 1.1), g)
            m = [Vector((0.236 * math.cos(a), y, 0.236 * math.sin(a))) for a, y in ((a0, 0.002), (a1, 0.002), ((a0 + a1) / 2, -0.055))]
            S.facce(m, [(0, 1, 2), (2, 1, 0)], N_S, g)
        F.facce([g @ Vector((r0 * math.cos(a) * 1.01, y, r0 * math.sin(a) * 1.01)) for a, r0, y in ((0.2, 0.2, 0.08), (0.42, 0.2, 0.08), (0.4, 0.17, 0.15), (0.24, 0.17, 0.15))], [(3, 2, 1, 0)], (0.2, 0.13, 0.08))
        P.giro([(0.1, 0.04, 0.06), (0.17, 0.008, 0.1), (0.16, 0.008, 0.18)], 0.006, NERO, 3)
        P.fai('stelo', r, col)
        F.fai('piatto_bruciatura', r, col, 0)
        if v == 'accesa':
            S.fai('colore_paralume', T.vuoto('luce_paralume', r, col), col, 0)
        else:
            S.fai('colore_paralume', r, col, 0)


# ============================================================ bagno
def lavandino():
    """il lavandino di ghisa smaltata, sbeccato: sifone a vista col secchiello sotto, la riga di ruggine del rubinetto
    che perde, lo specchio macchiato, la mensola col bicchiere"""
    r, col = fk.root('lavandino')
    P, F = Pezzo(71, 0.6), Pezzo(72, 0.3)
    sm = lambda p: misto(CERAMICA, (0.45, 0.4, 0.3), max(0, 0.86 - p.y) * 1.8)
    # vasca: bordo, fuori, dentro
    fuori = [(0.19, -0.26), (0.2, 0.0), (0.19, 0.26), (0.05, 0.28), (-0.25, 0.28), (-0.25, -0.28), (0.05, -0.28)]
    anello = lambda k, y, dx=0.0: [Vector(((x - 0.0) * k + dx, y, z * k)) for x, z in fuori]
    P.anelli([anello(0.42, 0.66, -0.02), anello(0.8, 0.72, -0.01), anello(1.0, 0.8), anello(1.0, 0.85)], sm)
    q = [anello(1.0, 0.852), anello(0.84, 0.853, 0.01), anello(0.7, 0.76, 0.01), anello(0.2, 0.73, 0.01)]
    for a, b, c in ((q[0], q[1], scala(CERAMICA, 1.06)), (q[1], q[2], (0.56, 0.55, 0.47)), (q[2], q[3], (0.45, 0.42, 0.34))):
        P.facce(a + b, [(i, 7 + i, 7 + (i + 1) % 7, (i + 1) % 7) for i in range(7)], c)
    P.facce(q[3], [tuple(reversed(range(7)))], (0.16, 0.15, 0.13))
    F.facce([Vector(p) for p in ((-0.17, 0.835, -0.02), (-0.17, 0.835, 0.03), (-0.06, 0.758, 0.045), (0.0, 0.752, 0.0), (-0.06, 0.758, -0.03))], [(0, 1, 2, 3, 4)], RUGGINE)
    F.strati('y+', (0.14, 0.855, -0.2), 0.045, 0.04, [(1, (0.3, 0.27, 0.23)), (0.6, NERO)], 0.0015, 8)
    # sifone, staffe, il secchio
    P.giro([(-0.02, 0.68, 0), (-0.02, 0.45, 0), (-0.08, 0.4, 0), (-0.13, 0.45, 0), (-0.25, 0.47, 0)], 0.026, ruggine((0.45, 0.45, 0.42), 0.3, 0.8), 6)
    P.tornio(-0.02, 0, [(0.036, 0.5), (0.036, 0.54)], (0.6, 0.57, 0.47), 6)  # lo straccio che tiene la perdita
    for z in (-0.22, 0.22):
        P.tubo((-0.26, 0.45, z), (0.08, 0.72, z), 0.012, RUGGINE, 4)
    P.tornio(-0.01, 0.0, [(0.085, 0), (0.11, 0.17), (0.105, 0.17), (0.08, 0.1)], (0.4, 0.46, 0.45), 8)
    P.facce([Vector((-0.01 + 0.088 * math.cos(-a * 0.785), 0.11, 0.088 * math.sin(-a * 0.785))) for a in range(8)], [tuple(range(8))], (0.3, 0.32, 0.3))
    for z, k in ((-0.05, (0.42, 0.42, 0.4)), (0.05, (0.42, 0.42, 0.4))):  # i tubi al rubinetto
        P.giro([(-0.262, 0.0, z * 3), (-0.262, 0.7, z * 3), (-0.245, 0.98, z)], 0.011, ruggine(k, 0, 0.7), 4)
    # il rubinetto lungo che gira, coi pomelli spaiati
    P.tubo((-0.25, 0.98, -0.07), (-0.25, 0.98, 0.07), 0.018, CROMO, 6)
    P.giro([(-0.24, 0.98, 0.0), (-0.21, 1.04, 0.0), (-0.12, 1.03, 0.012), (-0.08, 0.97, 0.016)], 0.011, CROMO, 5)
    P.asse(-0.235, -0.205, 0.965, 0.995, -0.1, -0.06, (0.35, 0.42, 0.52), smusso=0.006)
    P.asse(-0.235, -0.205, 0.965, 0.995, 0.06, 0.1, (0.55, 0.22, 0.17), gira=(0.6, 0, 0))
    # specchio e mensola
    P.asse(-0.28, -0.265, 1.15, 1.6, -0.19, 0.19, lambda p: misto((0.36, 0.41, 0.41), (0.58, 0.62, 0.6), (p.y - 1.15) / 0.45), n=(1, 2, 2), gira=(0.02, 0, 0))
    for z, y, a, b in ((-0.15, 1.2, 0.05, 0.07), (0.16, 1.55, 0.05, 0.07), (0.12, 1.18, 0.09, 0.025)):
        F.macchia('x+', (-0.262, y, z), a, b, (0.2, 0.2, 0.17), 8, 0.4)
    F.nastro('x+', (-0.261, 1.58, -0.08), (-0.261, 1.38, 0.17), 0.008, (0.78, 0.82, 0.8))
    P.asse(-0.28, -0.18, 1.1, 1.112, -0.2, 0.2, (0.5, 0.42, 0.3), gira=(0.02, 0, 0))
    P.tornio(-0.225, 0.1, [(0.024, 1.112), (0.028, 1.18)], (0.5, 0.55, 0.52), 6)
    for i, k in enumerate(((0.55, 0.2, 0.17), (0.25, 0.38, 0.5))):
        P.tubo((-0.225, 1.12, 0.1), (-0.21 - 0.02 * i, 1.25, 0.075 + 0.05 * i), 0.005, k, 3)
    P.asse(-0.26, -0.2, 1.112, 1.15, -0.13, -0.05, (0.62, 0.58, 0.45), smusso=0.01)
    P.asse(0.08, 0.14, 0.855, 0.885, 0.14, 0.21, (0.62, 0.5, 0.31), smusso=0.01, gira=(0, 0.3, 0))  # il pezzo di sapone
    P.fai('lavandino', r, col)
    F.fai('piatto_segni', r, col, 0)


def lavatrice():
    """la lavatrice a bidone col coperchio di plastica, il tubo di gomma agganciato al bordo, la pinza di legno"""
    r, col = fk.root('lavatrice')
    P, F = Pezzo(81, 0.7), Pezzo(82, 0.3)
    c = ruggine((0.62, 0.64, 0.59), 0.05, 0.4, 0.8)
    P.tornio(0, 0, [(0.26, 0.07), (0.285, 0.1), (0.288, 0.32), (0.28, 0.36), (0.288, 0.4), (0.29, 0.7), (0.295, 0.735), (0.28, 0.75)], c, 12)
    for i in range(3):
        a = i * 2.094 + 0.4
        P.tubo((0.2 * math.cos(a), 0.12, 0.2 * math.sin(a)), (0.25 * math.cos(a), 0, 0.25 * math.sin(a)), 0.022, FERRO_S, 5)
    P.tornio(0, 0, [(0.292, 0.748), (0.285, 0.775), (0.1, 0.79)], (0.33, 0.43, 0.49), 12, at=giro_xyz((0.02, 0, -0.02), (0, 0.76, 0)))
    P.asse(-0.06, 0.06, 0.785, 0.82, -0.018, 0.018, (0.24, 0.32, 0.38))
    # il motore, la manopola del tempo, la targa staccata
    P.asse(0.26, 0.29, 0.5, 0.66, -0.09, 0.09, (0.5, 0.52, 0.48), smusso=0.01)
    P.tubo((0.28, 0.59, 0.02), (0.31, 0.59, 0.02), 0.032, NERO, 7)
    P.asse(0.305, 0.31, 0.59, 0.62, 0.015, 0.025, (0.7, 0.66, 0.55))
    F.rett('x+', (0.292, 0.525, 0.0), 0.12, 0.025, (0.5, 0.2, 0.16), gira=0.06)
    F.colata('x+', (0.294, 0.49, -0.05), 0.05, 0.28, RUGGINE)
    F.macchia('x+', (0.292, 0.23, 0.05), 0.08, 0.05, RUGGINE_C, 9, 0.4)
    # il tubo di scarico, il filo, la pinza e il calzino dimenticato
    P.giro([(0.05, 0.14, 0.28), (0.12, 0.1, 0.3 - 0.01), (0.14, 0.4, 0.275), (0.12, 0.72, 0.27), (0.09, 0.79, 0.24), (0.06, 0.77, 0.2)], 0.02, (0.24, 0.23, 0.22), 5)
    P.giro([(-0.27, 0.3, -0.08), (-0.29, 0.06, -0.12), (-0.24, 0.01, -0.22), (-0.1, 0.01, -0.28)], 0.008, NERO, 3)
    for s in (-1, 1):
        P.tubo((0.13, 0.8 - 0.002 * s, -0.22 + s * 0.012), (-0.16, 0.805, -0.12 + s * 0.02), 0.01, LEGNO_C, 4)
    P.telo(lambda v, u: Vector((0.2 + 0.095 * min(1, u * 2.2), 0.79 - 0.14 * max(0, u - 0.4), -0.12 + 0.08 * v)), 2, 4, (0.5, 0.47, 0.4), doppio=True)
    P.fai('bidone', r, col)
    F.fai('piatto_segni', r, col, 0)


def scaldabagno():
    """il boiler: smalto con le colate di ruggine, la reggetta, i raccordi con la canapa che gocciolano"""
    r, col = fk.root('scaldabagno')
    P, F, L = Pezzo(91, 0.6, terra=False), Pezzo(92, 0.3, terra=False), Pezzo(93, 0)
    c = ruggine((0.68, 0.67, 0.6), 1.35, 1.6, 0.7)
    P.tornio(0, 0, [(0.12, 1.4), (0.2, 1.43), (0.215, 1.48), (0.216, 1.75), (0.215, 2.04), (0.19, 2.12), (0.08, 2.16)], c, 12)
    for y in (1.6, 1.95):
        P.tornio(0, 0, [(0.219, y), (0.219, y + 0.03)], RUGGINE, 12, tappi=False)
    P.asse(-0.22, -0.18, 1.5, 2.05, -0.13, 0.13, FERRO_S)
    for z, k in ((-0.08, (0.36, 0.4, 0.45)), (0.08, (0.48, 0.3, 0.25))):
        P.giro([(0, 1.42, z), (0.0, 1.28, z), (-0.01, 1.15, z * 1.2)], 0.014, ruggine((0.45, 0.45, 0.42), 1.1, 1.5), 5)
        P.tornio(0, z, [(0.024, 1.34), (0.024, 1.38)], (0.5, 0.42, 0.27), 6)
        P.asse(0.01, 0.05, 1.25, 1.27, z - 0.02, z + 0.02, k)
    P.tubo((0.2, 1.52, 0.0), (0.23, 1.52, 0.0), 0.03, (0.45, 0.44, 0.4), 7)
    L.palla(0.212, 1.65, 0.0, 0.016, 0.018, 0.018, (0.8, 0.2, 0.15), 5, 3)
    for z, y, l in ((0.07, 1.59, 0.13), (-0.09, 1.94, 0.24)):
        a = math.asin(z / 0.22)
        F.colata('x+', (0.222 * math.cos(a) + 0.002, y, z), 0.05, l, RUGGINE)
    F.rett('x+', (0.224, 1.84, 0.0), 0.11, 0.07, (0.55, 0.52, 0.42), gira=0.1)
    P.giro([(0.05, 1.41, 0.05), (0.1, 1.3, 0.11), (0.02, 1.2, 0.16), (-0.16, 1.24, 0.17)], 0.007, NERO, 3)
    P.fai('boiler', r, col)
    F.fai('piatto_segni', r, col, 0)
    L.fai('luce_spia', r, col)


# ============================================================ stufa e acquario
def stufa_ceramica():
    """la stufa di maiolica: piastrelle che mancano, una crepa rattoppata con l'argilla, il fumo sopra lo sportello, la
    reggetta di ferro che la tiene insieme"""
    r, col = fk.root('stufa-ceramica')
    P, A, B, F, L = Pezzo(101, 0.6), Pezzo(102, 0.45), Pezzo(103, 0.45), Pezzo(104, 0.3), Pezzo(105, 0)
    argilla = (0.45, 0.35, 0.25)
    rnd = random.Random(6)
    P.asse(-0.27, 0.262, 0.14, 2.06, -0.374, 0.374, argilla, n=(1, 4, 2))
    A.asse(-0.29, 0.29, 0, 0.16, -0.41, 0.41, N_S, smusso=0.02)
    A.asse(-0.2, 0.2, 2.05, 2.5, -0.25, 0.25, scala(N, 0.92), n=(1, 1, 1), storta=0.01)
    for y in (0.16, 0.98, 1.98):  # cornici, sbeccate
        B.asse(-0.3, 0.3, y, y + 0.07, -0.42, 0.42, N, smusso=0.02, storta=0.008)
    P.asse(0.2, 0.31, 0.975, 1.055, 0.3, 0.43, argilla, storta=0.02)  # l'angolo rifatto
    righe = [(0.24, 0.42), (0.43, 0.61), (0.62, 0.79), (0.8, 0.97), (1.06, 1.28), (1.29, 1.51), (1.52, 1.74), (1.75, 1.97)]
    manca = {(5, 0), (6, 3), (2, 3)}
    for i, (y0, y1) in enumerate(righe):
        for j in range(4):
            z0 = -0.37 + j * 0.187
            if (i, j) in manca or (i < 2 and j in (1, 2)):
                continue
            c = scala(N, rnd.uniform(0.86, 1.1))
            A.asse(0.262, 0.278 + rnd.uniform(-0.003, 0.003), y0, y1, z0, z0 + 0.178, c)
            if i > 3 and (i + j) % 2:
                m = Vector((0.284, (y0 + y1) / 2, z0 + 0.089))
                B.facce([m + Vector((0, 0.06, 0)), m + Vector((0, 0, 0.055)), m + Vector((0, -0.06, 0)), m + Vector((0, 0, -0.055))], [(3, 2, 1, 0)], N_S)
        for s in (-1, 1):  # i fianchi, a piastre larghe
            for k in range(2):
                a, b = -0.26 + k * 0.26, -0.01 + k * 0.26
                if (i + k * 3) % 9 == 4:
                    continue
                q = sorted((s * 0.374, s * 0.384))
                A.asse(a, b, y0, y1, q[0], q[1], scala(N, rnd.uniform(0.84, 1.08)))
    # sportello di ghisa, la brace, il cassetto della cenere
    P.asse(0.25, 0.3, 0.3, 0.63, -0.19, 0.18, ruggine((0.12, 0.12, 0.12), 0.2, 0.7, 0.5), smusso=0.012, gira=(0.02, 0, 0))
    for y in (0.35, 0.57):
        P.tubo((0.305, y, -0.19), (0.305, y, -0.1), 0.012, FERRO_S, 4)
    P.tubo((0.3, 0.46, 0.13), (0.335, 0.46, 0.13), 0.009, CROMO, 4)
    P.asse(0.325, 0.335, 0.4, 0.5, 0.12, 0.14, CROMO)
    L.asse(0.3, 0.303, 0.385, 0.405, -0.1, 0.09, (0.9, 0.38, 0.12))
    P.asse(0.25, 0.295, 0.2, 0.275, -0.17, 0.17, FERRO_S)
    for i, (a, b) in enumerate((((0.68, 0.0), (0.16, 0.12)), ((0.8, 0.02), (0.1, 0.09)))):
        F.macchia('x+', (0.2805 + i * 0.001, *a), b[0], b[1], (0.2, 0.18, 0.15) if i == 0 else (0.33, 0.29, 0.23), 9, 0.3)
    # la reggetta e la crepa stuccata
    for x0, x1, z0, z1 in ((0.279, 0.287, -0.386, 0.386), (-0.27, 0.285, -0.392, -0.384), (-0.27, 0.285, 0.384, 0.392)):
        P.asse(x0, x1, 1.4, 1.43, z0, z1, RUGGINE)
    pts = [(1.96, 0.1), (1.8, 0.03), (1.66, 0.13), (1.5, 0.07), (1.44, 0.16)]
    for a, b in zip(pts, pts[1:]):
        F.nastro('x+', (0.2855, *a), (0.2855, *b), 0.035, argilla)
    P.fai('stufa', r, col)
    A.fai('colore_a', r, col)
    B.fai('colore_b', r, col)
    F.fai('piatto_segni', r, col, 0)
    L.fai('luce_brace', r, col)


def acquario():
    """la vasca di ferro sul comodino: acqua verde mai cambiata, gli angoli ripresi col mastice, il coperchio di
    compensato; `rotto`: il vetro in terra coi pesci"""
    for v, r, col in T.radici('acquario', ('intero', 'rotto')):
        P, W, L, F = Pezzo(111, 0.6), Pezzo(112, 0.7), Pezzo(113, 0.2, terra=False), Pezzo(114, 0.2)
        W.asse(-0.18, 0.165, 0.03, 0.62, -0.41, 0.41, N_S, n=(1, 2, 2))
        W.asse(-0.18, 0.18, 0.62, 0.65, -0.42, 0.42, N, smusso=0.01)
        P.asse(-0.17, 0.15, 0, 0.03, -0.39, 0.39, LEGNO_S)
        for s, g in ((-1, (0, 0, 0)), (1, (0.02, 0.03, 0))):
            W.asse(0.165, 0.18, 0.05, 0.605, *sorted((s * 0.01, s * 0.395)), N, gira=g)
            P.palla(0.183, 0.36, s * 0.06, 0.012, 0.015, 0.015, CROMO, 5, 3)
        F.strati('x+', (0.1815, 0.1, 0.27), 0.1, 0.04, [(1, (0.35, 0.26, 0.17)), (0.8, (0.55, 0.44, 0.3))], 0.0015, 9)
        ferro = ruggine((0.42, 0.42, 0.39), 0.6, 1.0, 0.8)
        for x in (-0.16, 0.16):
            for z in (-0.39, 0.39):
                P.asse(x - 0.011, x + 0.011, 0.65, 1.045, z - 0.014, z + 0.014, ferro, n=(1, 2, 1))
        for x in (-0.16, 0.16):
            P.asse(x - 0.01, x + 0.01, 0.65, 0.67, -0.39, 0.39, ferro)
            if v == 'intero' or x < 0:
                P.asse(x - 0.01, x + 0.01, 1.025, 1.045, -0.39, 0.39, ferro)
        P.asse(-0.155, 0.155, 0.652, 0.7, -0.385, 0.385, (0.48, 0.4, 0.27), n=(1, 1, 5), at=lambda p: p + Vector((0, 0.012 * math.sin(p.z * 15) if p.y > 0.68 else 0, 0)))
        alga = (0.16, 0.3, 0.15)
        if v == 'intero':
            acqua = lambda p: misto((0.12, 0.27, 0.23), (0.27, 0.42, 0.33), (p.y - 0.68) / 0.33)
            L.asse(-0.15, 0.15, 0.7, 1.0, -0.38, 0.38, acqua, n=(1, 3, 4))
            for i, (z, h) in enumerate(((-0.33, 0.24), (-0.26, 0.17), (0.3, 0.26), (0.34, 0.15))):
                L.telo(lambda q, u, z=z, h=h, i=i: Vector((0.154, 0.69 + h * u, z + 0.03 * math.sin(u * 5 + i) + (q - 0.5) * 0.035 * (1.1 - u))), 1, 4, alga)
            for z, y, c, s in ((-0.13, 0.84, (0.85, 0.45, 0.15), 1), (0.07, 0.91, (0.75, 0.66, 0.35), -1), (0.17, 0.78, (0.85, 0.45, 0.15), -1)):
                L.palla(0.153, y, z, 0.008, 0.02, 0.042, c, 6, 4)
                L.facce([Vector((0.156, y, z - s * 0.035)), Vector((0.156, y + 0.022, z - s * 0.072)), Vector((0.156, y - 0.022, z - s * 0.072))], [(0, 1, 2), (2, 1, 0)], scala(c, 0.8))
            for z in (-0.365, 0.365):  # il mastice agli angoli e il nastro
                P.asse(0.15, 0.158, 0.67, 1.03, z - 0.018, z + 0.018, (0.55, 0.52, 0.44), storta=0.006)
            F.nastro('x+', (0.1735, 1.03, 0.12), (0.1735, 0.93, 0.26), 0.04, SCOTCH)
            P.asse(-0.175, 0.175, 1.045, 1.065, -0.41, 0.41, (0.5, 0.41, 0.28), n=(1, 1, 3), storta=0.008)
            P.asse(-0.09, 0.07, 1.065, 1.09, -0.2, 0.18, (0.2, 0.2, 0.2), smusso=0.008)
            P.asse(-0.12, 0.02, 1.065, 1.085, 0.24, 0.34, (0.5, 0.22, 0.17), gira=(0, 0.3, 0))  # la scatola del mangime
            L.fai('luce_acqua', r, col)
        else:
            vetro = (0.5, 0.6, 0.58)
            acqua = (0.15, 0.24, 0.22)
            for z, h, l in ((-0.33, 0.15, 0.1), (-0.14, 0.07, 0.12), (0.05, 0.2, 0.09), (0.24, 0.1, 0.13), (0.35, 0.17, 0.06)):
                P.facce([(0.16, 0.67, z - l / 2), (0.16, 0.67, z + l / 2), (0.16, 0.67 + h, z + l * 0.15)], [(0, 1, 2), (2, 1, 0)], vetro)
            P.facce([(-0.16, 0.8, 0.05), (-0.16, 0.8, 0.36), (-0.16, 1.02, 0.36), (-0.16, 1.02, 0.18)], [(0, 1, 2, 3), (3, 2, 1, 0)], vetro)
            for i, z in enumerate((-0.3, -0.22, 0.29)):
                P.asse(-0.08, 0.13, 0.7, 0.712, z - 0.014, z + 0.014, alga, gira=(0, z * 2, 0))
            P.asse(-0.2, 0.16, 0.98, 1.0, -0.38, 0.4, (0.5, 0.41, 0.28), gira=(0.32, 0, -0.5))
            # l'acqua che è colata giù dalle ante e per terra
            F.strati('y+', (0.58, 0.003, 0.05), 0.56, 0.42, [(1, scala(acqua, 0.85)), (0.8, acqua)], 0.0015, 14, 0.2)
            F.macchia('y+', (0.98, 0.003, -0.32), 0.2, 0.15, acqua, 9, 0.3)
            for z, l in ((-0.12, 0.5), (0.05, 0.58), (0.2, 0.4)):
                F.colata('x+', (0.184, 0.62, z), 0.1, l, acqua)
            for x, z, a in ((0.32, -0.25, 0.3), (0.45, 0.12, 1.2), (0.6, -0.05, 2.1), (0.38, 0.3, 0.7), (0.72, 0.2, 2.6), (0.55, -0.38, 1.7), (0.85, -0.12, 0.4)):
                q = [Vector((x + s * math.cos(a + t), 0.012, z + s * math.sin(a + t))) for s, t in ((0.075, 0), (0.05, 1.9), (0.06, 3.7))]
                P.facce(q, [(0, 1, 2), (2, 1, 0)], vetro)
            for x, z, a, c in ((0.5, -0.12, 0.4, (0.85, 0.45, 0.15)), (0.78, 0.15, 2, (0.75, 0.66, 0.35)), (0.36, 0.22, -0.9, (0.85, 0.45, 0.15)), (0.66, -0.3, 1.2, (0.75, 0.66, 0.35))):
                g = Matrix.Translation((x, 0.02, z)) @ Matrix.Rotation(a, 4, 'Y')
                P.palla(0, 0, 0, 0.055, 0.016, 0.026, c, 6, 4, at=g)
                P.facce([(-0.045, 0.004, 0), (-0.09, 0.004, 0.028), (-0.09, 0.004, -0.028)], [(0, 1, 2), (2, 1, 0)], scala(c, 0.8), g)
                P.palla(0.035, 0.012, 0.008, 0.006, 0.006, 0.006, NERO, 4, 3, at=g)
        P.fai('vasca', r, col)
        W.fai('colore_legno', r, col)
        F.fai('piatto_segni', r, col, 0)


# ============================================================ tappeti
def tessuto(slot, fn, nu, nv, disegno, consumo):
    """un quadretto di stoffa per ogni punto del disegno: slot {lettera: Pezzo}"""
    for i in range(nu):
        for j in range(nv):
            k = disegno(i, j)
            q = [fn(a / nu, b / nv) for a, b in ((i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1))]
            slot[k].facce(q, [(0, 1, 2, 3)], scala(N, 1 + consumo((i + 0.5) / nu, (j + 0.5) / nv)))


def tappeto():
    """il tappeto rosso di ogni salotto: liso dove si passa, un angolo che si alza, la bruciatura della sigaretta"""
    r, col = fk.root('tappeto')
    S = {k: Pezzo(121 + i, 0.45, terra=False) for i, k in enumerate('abc')}
    F = Pezzo(125, 0.3, terra=False)
    nx, nz = 13, 15

    def dis(i, j):  # i lungo z, j lungo x
        a, b = min(i, nz - 1 - i), min(j, nx - 1 - j)
        d = min(a, b)
        if d == 0:
            return 'a'
        if d == 1:
            return 'c' if (i + j) % 2 else 'b'
        q = abs(i - 7) + abs(j - 6)
        if q <= 1 or q == 4:
            return 'c'
        if q <= 3:
            return 'a'
        return 'c' if d == 2 and a == b else ('a' if q == 7 else 'b')
    piega = lambda u, v: 0.04 * max(0, (u + v - 1.82) / 0.18)
    fn = lambda u, v: Vector((-1.3 + 2.6 * v, 0.022 + 0.003 * math.sin(u * 9) ** 2 + piega(u, v), -1.5 + 3 * u + 0.012 * math.sin(v * 21)))
    consumo = lambda u, v: 0.38 * max(0, 1 - abs(v - 0.35 - 0.3 * u) / 0.2)
    tessuto(S, fn, nz, nx, dis, consumo)
    for s in (-1, 1):  # le frange, dove ci sono ancora
        for i in range(24):
            if (i * 7 + (s > 0)) % 5 == 0:
                continue
            x = -1.28 + i * 0.107
            z = s * 1.49
            F.facce([Vector((x, 0.021, z - s * 0.03)), Vector((x + 0.05, 0.021, z - s * 0.03)), Vector((x + 0.03, 0.021, z + s * 0.01))], [(0, 1, 2) if s < 0 else (2, 1, 0)], TELA)
    F.macchia('y+', (0.45, 0.032, -0.6), 0.035, 0.03, (0.1, 0.08, 0.07), 7, 0.3)
    F.macchia('y+', (-0.6, 0.031, 0.75), 0.2, 0.15, (0.24, 0.16, 0.12), 10, 0.3)
    base = T.vuoto('piatto_tappeto', r, col)
    for k, P in S.items():
        P.fai('colore_' + k, base, col, 0)
    F.fai('piatto_frange', r, col, 0)


CERVO = ('aaaaaaaaaaaaaaaaaaaa', 'acacacacacacacacacaa', 'abbbbbbbbbbbbbbbbbba', 'abbcbcbbbbbbbbcbbbba', 'abbbcbcbbbbbbcccbbba', 'abbbccbbbbbbbbcbbbba',
         'abbccccbbbbbbcccbbba', 'abbbbccccccccbcbbbba', 'abbbbbcccccccbcbbbba', 'abbbbbccccccbbcbbbba', 'abbbbbcbbbbcbcccbbba', 'abbbbbcbbbbcbbcbbbba',
         'aacacacacacacacacaca', 'aaaaaaaaaaaaaaaaaaaa')


def tappeto_parete():
    """il tappeto col cervo, inchiodato al muro: il bordo di sopra cala fra un chiodo e l'altro, sotto è stinto"""
    r, col = fk.root('tappeto-parete')
    S = {k: Pezzo(131 + i, 0.45, terra=False) for i, k in enumerate('abc')}
    F = Pezzo(135, 0.3, terra=False)
    nu, nv = 20, 14

    def fn(u, v):  # u verso −z (la destra di chi guarda), v in su
        cala = 0.035 * abs(math.sin(u * 4 * math.pi)) * v ** 3
        return Vector((0.006 + 0.022 * (0.5 + 0.5 * math.sin(u * 17 + v * 2)) * (1 - v) + 0.006, 0.95 + 1.35 * v - cala, 1 - 2 * u))
    tessuto(S, fn, nu, nv, lambda i, j: CERVO[nv - 1 - j][i], lambda u, v: 0.3 * max(0, 0.5 - v) + 0.12 * math.sin(u * 6))
    for i in range(20):
        if i % 6 == 4:
            continue
        z = 1 - (i + 0.2) * 0.1
        F.facce([Vector((0.02, 0.955, z)), Vector((0.02, 0.955, z - 0.055)), Vector((0.022, 0.9, z - 0.03))], [(2, 1, 0)], TELA)
    for i in range(5):
        F.macchia('x+', (0.04, 2.28, 0.98 - i * 0.49), 0.014, 0.014, (0.3, 0.28, 0.25), 6, 0.1)
    base = T.vuoto('piatto_tappeto', r, col)
    for k, P in S.items():
        P.fai('colore_' + k, base, col, 0)
    F.fai('piatto_frange', r, col, 0)


ASSETS = {'porta-appartamento': porta_appartamento, 'porta-interna': porta_interna, 'cassette-posta': cassette_posta, 'contatori': contatori,
          'lampadario': lampadario, 'lampada-soffitto': lampada_soffitto, 'lampadina': lampadina, 'lampada-stelo': lampada_stelo,
          'lavandino': lavandino, 'lavatrice': lavatrice, 'scaldabagno': scaldabagno, 'stufa-ceramica': stufa_ceramica, 'acquario': acquario,
          'tappeto': tappeto, 'tappeto-parete': tappeto_parete}
