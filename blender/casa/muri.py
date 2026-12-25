# Quello che sta appeso ai muri e nell'ingresso (24 dicembre): cornici scrostate, foto ingiallite, orologi fermi. Erano in
# codice (catalog/casa/appesi.ts, arredi.ts, casa.ts). Davanti +x, il muro sta in x 0.
#   blender -b --factory-startup --python blender/casa/rifai.py -- muri [id ...]
import math
from mathutils import Matrix, Vector
import povero as T
from povero import (Pezzo, fk, scala, misto, ruggine, giro_xyz, N, N_S, N_C, LEGNO, LEGNO_S, LEGNO_C, GRIGIO, FERRO, FERRO_S, RUGGINE, RUGGINE_C,
                    SMALTO, NERO, CARTONE, CARTA, SCOTCH, TELA, CROMO, MUFFA)

PORPORINA = (0.5, 0.39, 0.2)
PELLE = (0.6, 0.45, 0.35)
Q = 'x+'

MISURE = {
    'quadro-paesaggio': (0.0025, 0.049, 1.345, 1.895, -0.4, 0.4),
    'quadro-paesaggio-b': (0.0025, 0.049, 1.345, 1.895, -0.4, 0.4),
    'quadro-natura-morta': (0.0025, 0.055, 1.345, 1.895, -0.4, 0.4),
    'quadro-natura-morta-b': (0.0025, 0.055, 1.345, 1.895, -0.4, 0.4),
    'quadro-ritratto': (0.0025, 0.062, 1.28, 1.96, -0.25, 0.25),
    'quadro-ritratto-b': (0.0025, 0.062, 1.28, 1.96, -0.25, 0.25),
    'specchio-parete': (0.005, 0.039, 1.23, 1.97, -0.34, 0.34),
    'calendario-casa': (0.004, 0.032, 1.37, 1.83, -0.15, 0.15),
    'mensola-ricordi': (0, 0.2, 1.42, 1.715, -0.45, 0.45),
    'cucu': (-0.01, 0.18, 1.043, 1.987, -0.157, 0.157),
    'attaccapanni': (-0.18, 0.2, 0, 1.88, -0.2, 0.2),
    'icona-parete': (0, 0.12, 1.42, 2.06, -0.265, 0.265),
    'bombola': (-0.15, 0.15, 0, 0.68, -0.15, 0.15),
    'piatti-dipinti': (0.005, 0.035, 1.39, 1.89, -0.31, 0.31),
    'attacchi-termosifone': (0, 0.135, 0, 0.675, -0.505, 0.494),
    'orologio-pendolo': (-0.15, 0.18, 0, 2.05, -0.25, 0.25),
    'portaombrelli': (-0.115, 0.115, 0, 0.91, -0.14, 0.148),
}


def cornice(P, y, z, h, w, largo, c, x0=0.0025, x1=0.04, g=None, manca=None):
    """quattro listelli inchiodati: la vernice è saltata agli angoli"""
    k = lambda p: misto(c, LEGNO_S, max(0, abs(p.y - y) / h + abs(p.z - z) / w - 0.82) * 5)
    for a, b, d, e in ((-w / 2, w / 2, h / 2 - largo, h / 2), (-w / 2, w / 2, -h / 2, -h / 2 + largo), (-w / 2, -w / 2 + largo, -h / 2 + largo, h / 2 - largo), (w / 2 - largo, w / 2, -h / 2 + largo, h / 2 - largo)):
        P.asse(x0, x1, y + d, y + e, z + a, z + b, k, at=g, n=(1, 1, 2) if e - d < largo * 1.1 else (1, 2, 1))


def quadro():
    """stampe da mercatino sbiadite, in cornici di listello con la porporina che se ne va"""
    i = 0
    for v in ('paesaggio', 'ritratto', 'natura-morta'):
        for b in ('', '-b'):
            r, col = fk.root(f'quadro-{v}{b}', x=i * 1.4)
            i += 1
            P, F = Pezzo(400 + i, 0.5, terra=False), Pezzo(420 + i, 0.55, terra=False)
            w, h = (0.5, 0.68) if v == 'ritratto' else (0.8, 0.55)
            c = {0: PORPORINA, 1: (0.33, 0.21, 0.13), 2: (0.42, 0.42, 0.38)}[i % 3]
            cornice(P, 1.62, 0, h, w, 0.058, c)
            P.rett(Q, (0.026, 1.62, 0), w - 0.1, h - 0.1, (0.5, 0.46, 0.36))
            f = lambda x, y, z, lu, lv, k, n=(1, 1), g=0.0: F.rett(Q, (x, 1.62 + y, z), lu, lv, k, n=n, gira=g)
            m = lambda x, y, z, ru, rv, k, n=7, fr=0.12: F.macchia(Q, (x, 1.62 + y, z), ru, rv, k, n, fr)
            W, H = w - 0.116, h - 0.116
            if v == 'paesaggio' and not b:  # la casa in collina
                f(0.0275, 0, 0, W, H, lambda p: misto((0.52, 0.55, 0.45), (0.45, 0.54, 0.56), (p.y - 1.55) * 4), (1, 3))
                F.facce([(0.029, 1.62 + y, z) for z, y in ((0.34, -0.21), (0.34, -0.02), (0.2, 0.05), (0.02, -0.03), (-0.16, 0.0), (-0.34, -0.06), (-0.34, -0.21))], [(6, 5, 4, 3, 2, 1, 0)], (0.33, 0.4, 0.22))
                F.facce([(0.0305, 1.62 + y, z) for z, y in ((0.34, -0.21), (0.34, -0.12), (0.05, -0.1), (-0.34, -0.15), (-0.34, -0.21))], [(4, 3, 2, 1, 0)], (0.42, 0.4, 0.23))
                f(0.032, 0.0, 0.17, 0.11, 0.08, (0.66, 0.62, 0.5))
                F.facce([(0.0335, 1.655, 0.24), (0.0335, 1.655, 0.1), (0.0335, 1.71, 0.17)], [(0, 1, 2)], (0.45, 0.22, 0.15))
                for z, y, q in ((-0.14, 0.04, 0.05), (-0.24, 0.02, 0.06)):
                    f(0.032, y - 0.08, z, 0.014, 0.1, (0.24, 0.17, 0.11))
                    m(0.0335, y + 0.03, z, q, 0.075, (0.2, 0.28, 0.16))
            elif v == 'paesaggio':  # il mare, con la nave
                f(0.0275, 0, 0, W, H, lambda p: misto((0.6, 0.42, 0.3), (0.35, 0.37, 0.44), (p.y - 1.6) * 5), (1, 3))
                f(0.029, -0.12, 0, W, 0.19, lambda p: misto((0.18, 0.28, 0.3), (0.32, 0.38, 0.36), (p.y - 1.4) * 6), (4, 1))
                m(0.0285, 0.01, -0.16, 0.055, 0.055, (0.75, 0.52, 0.28), 8, 0.05)
                F.facce([(0.0305, 1.62 + y, z) for z, y in ((0.2, -0.03), (0.17, -0.075), (-0.02, -0.075), (-0.06, -0.03))], [(0, 1, 2, 3)], (0.3, 0.17, 0.12))
                for z0, z1, y1 in ((0.06, 0.18, 0.13), (0.05, -0.05, 0.1)):
                    F.facce([(0.0305, 1.61, z0), (0.0305, 1.61, z1), (0.0305, 1.62 + y1, z0)], [(0, 1, 2), (2, 1, 0)], (0.66, 0.62, 0.52))
            elif v == 'ritratto':
                f(0.0275, 0, 0, W, H, lambda p: misto((0.2, 0.17, 0.13), (0.33, 0.28, 0.2), (p.y - 1.4) * 2.4), (1, 2))
                abito = (0.14, 0.17, 0.2) if not b else (0.3, 0.32, 0.25)
                F.facce([(0.029, 1.62 + y, z) for z, y in ((0.18, -0.28), (0.165, -0.16), (0.07, -0.09), (-0.07, -0.09), (-0.165, -0.16), (-0.18, -0.28))], [(5, 4, 3, 2, 1, 0)], abito)
                ombra = lambda p: misto(PELLE, scala(PELLE, 0.55), (p.z + 0.02) * 9)
                f(0.03, -0.09, 0, 0.075, 0.09, scala(PELLE, 0.6))
                if not b:  # il nonno coi baffi e una medaglia
                    m(0.0305, 0.11, 0, 0.088, 0.055, (0.26, 0.25, 0.22), 9, 0.06)
                    m(0.032, 0.045, 0, 0.078, 0.1, ombra, 10, 0.03)
                    F.facce([(0.0345, 1.62 + y, z) for z, y in ((0.058, -0.005), (0.0, 0.018), (-0.058, -0.005), (-0.03, -0.012), (0.0, 0.0), (0.03, -0.012))], [(0, 5, 4, 1), (1, 4, 3, 2)], (0.27, 0.25, 0.21))
                    m(0.0335, -0.2, -0.09, 0.02, 0.02, (0.62, 0.48, 0.2), 6, 0)
                else:  # la nonna col fazzoletto annodato
                    m(0.0305, 0.045, 0, 0.108, 0.13, (0.42, 0.17, 0.14), 10, 0.04)
                    m(0.032, 0.035, 0, 0.066, 0.086, ombra, 10, 0.03)
                    F.facce([(0.032, 1.53, 0.075), (0.032, 1.53, -0.075), (0.032, 1.45, -0.03), (0.032, 1.45, 0.03)], [(0, 1, 2, 3)], (0.35, 0.14, 0.12))
                    f(0.0335, -0.012, 0, 0.035, 0.007, (0.4, 0.2, 0.17))
                for t in (-1, 1):
                    f(0.034, 0.062, t * 0.028, 0.02, 0.009, NERO)
                    f(0.034, 0.08, t * 0.03, 0.03, 0.007, (0.3, 0.24, 0.2), g=t * 0.2)
                f(0.034, 0.035, -0.004, 0.012, 0.035, scala(PELLE, 0.7))
            else:
                f(0.0275, 0, 0, W, H, lambda p: misto((0.17, 0.13, 0.11), (0.33, 0.25, 0.2), (p.y - 1.45) * 3), (1, 2))
                f(0.029, -0.155, 0, W, 0.13, (0.53, 0.48, 0.36))
                if not b:  # bottiglia, mele, un'aringa sul giornale
                    f(0.0305, 0.0, 0.2, 0.075, 0.24, (0.16, 0.24, 0.17))
                    f(0.0305, 0.15, 0.2, 0.03, 0.07, (0.16, 0.24, 0.17))
                    f(0.032, -0.02, 0.2, 0.07, 0.08, (0.6, 0.55, 0.42))
                    for z, y, k in ((-0.02, -0.08, (0.52, 0.2, 0.12)), (-0.13, -0.09, (0.53, 0.42, 0.16)), (-0.07, -0.02, (0.5, 0.24, 0.13))):
                        m(0.0315 + 0.0005 * (z < -0.05), y, z, 0.056, 0.053, lambda p, k=k, z=z: misto(k, scala(k, 0.55), (p.z - z + 0.02) * 12), 8, 0.05)
                    m(0.0325, -0.17, -0.18, 0.1, 0.022, (0.42, 0.44, 0.42), 8, 0.1)
                else:  # fiori di campo nel barattolo
                    f(0.0305, -0.1, 0.02, 0.1, 0.13, (0.45, 0.5, 0.46))
                    for z, y, k in ((0.1, 0.08, (0.6, 0.54, 0.4)), (0.02, 0.14, (0.55, 0.2, 0.16)), (-0.08, 0.09, (0.42, 0.33, 0.5)), (0.06, 0.02, (0.6, 0.46, 0.17)), (-0.03, 0.03, (0.62, 0.58, 0.48))):
                        F.nastro(Q, (0.0305, 1.56, 0.02), (0.0305, 1.62 + y, z), 0.01, (0.24, 0.32, 0.17))
                        m(0.032, y, z, 0.038, 0.036, k, 7, 0.3)
                        m(0.033, y, z, 0.012, 0.012, (0.5, 0.36, 0.13), 5, 0.1)
            # l'umido, uno strappo, il nastro
            if i % 2:
                m(0.0345, -H / 2 + 0.05, -W / 2 + 0.07, 0.08, 0.055, (0.42, 0.36, 0.24), 8, 0.4)
            else:
                F.nastro(Q, (0.035, 1.62 + H / 2 - 0.02, W / 2 - 0.12), (0.035, 1.62 + H / 2 - 0.13, W / 2 - 0.02), 0.03, SCOTCH)
            P.fai('quadro', r, col)
            F.fai('piatto_stampa', r, col, 0)


def specchio_parete():
    """lo specchio a raggi: listelli dati di porporina, qualcuno manca, il vetro crepato"""
    r, col = fk.root('specchio-parete')
    P, F = Pezzo(431, 0.5, terra=False), Pezzo(432, 0.3, terra=False)
    for i in range(12):
        if i in (4, 7):
            continue
        a = i / 12 * 2 * math.pi
        l = 0.34 if i % 3 == 0 else (0.3 if i % 2 else 0.37)
        l = 0.37 if i in (3, 9) else l
        g = giro_xyz((-a + (0.12 if i == 10 else 0), 0, 0), (0, 1.6, 0))
        P.asse(0.005, 0.02, 1.585, 1.615, 0.17, l, scala(PORPORINA, 0.8 + 0.3 * (i % 2)), at=g)
    zona = lambda rr, x: [Vector((x, 1.6 + rr * math.sin(-k * math.pi / 7), rr * math.cos(-k * math.pi / 7))) for k in range(14)]
    P.anelli([zona(0.21, 0.004), zona(0.214, 0.026), zona(0.178, 0.034)], scala(PORPORINA, 0.9))
    P.facce(zona(0.18, 0.0345), [tuple(range(14))], lambda p: misto((0.3, 0.35, 0.36), (0.55, 0.59, 0.57), (p.y - 1.42 + p.z * 0.4) * 2.6))
    for a, b in (((1.75, 0.05), (1.61, -0.02)), ((1.61, -0.02), (1.5, 0.12)), ((1.61, -0.02), (1.57, -0.17))):
        F.nastro(Q, (0.0355, *a), (0.0355, *b), 0.007, (0.72, 0.76, 0.74))
    for z, y, a in ((-0.1, 1.49, 0.045), (0.13, 1.67, 0.03)):
        F.macchia(Q, (0.036, y, z), a, a, (0.2, 0.19, 0.16), 7, 0.4)
    P.fai('specchio', r, col)
    F.fai('piatto_segni', r, col, 0)


def calendario_casa():
    """il calendario del '94 coi gattini, unto, l'angolo che si arriccia; i giorni segnati a penna"""
    r, col = fk.root('calendario-casa')
    P, F = Pezzo(441, 0.6, terra=False), Pezzo(442, 0.4, terra=False)
    curva = lambda u, v: Vector((0.012 + 0.02 * max(0, 0.35 - v) * (1.4 - u) * 2, 1.37 + 0.44 * v, 0.15 - 0.3 * u))
    P.telo(curva, 3, 3, lambda u, v: misto((0.66, 0.61, 0.48), (0.5, 0.42, 0.29), max(0, u - 0.5) * (1 - v)), doppio=True)
    P.asse(0.004, 0.018, 1.8, 1.818, -0.15, 0.15, FERRO)
    P.tubo((0.0, 1.822, 0.0), (0.02, 1.825, 0.0), 0.005, FERRO_S, 4)
    F.rett(Q, (0.0155, 1.7, 0), 0.26, 0.17, (0.36, 0.44, 0.35))
    for z, c in ((0.055, (0.62, 0.4, 0.2)), (-0.06, (0.3, 0.29, 0.28))):
        F.macchia(Q, (0.017, 1.665, z), 0.045, 0.05, c, 7, 0.1)
        F.macchia(Q, (0.0185, 1.725, z), 0.035, 0.03, scala(c, 1.15), 7, 0.05)
        for s in (-1, 1):
            F.facce([(0.0185, 1.742, z + s * 0.012), (0.0185, 1.74, z + s * 0.034), (0.0185, 1.775, z + s * 0.03)], [(0, 1, 2), (2, 1, 0)], scala(c, 0.8))
            F.rett(Q, (0.02, 1.727, z + s * 0.013), 0.009, 0.009, NERO)
    F.scritta('МАРТ', 0.026, Q, (0.0175, 1.592, 0.06), (0.5, 0.16, 0.12))
    for q in range(4):
        F.rett(Q, (curva(0.5, (1.55 - q * 0.036 - 1.37) / 0.44).x + 0.0035, 1.55 - q * 0.036, 0.0), 0.24, 0.007, (0.32, 0.3, 0.27))
    for i, (z, y) in enumerate(((0.1, 1.55), (0.065, 1.55), (0.03, 1.55), (-0.005, 1.55), (0.1, 1.514), (0.065, 1.514))):
        F.nastro(Q, (0.021, y - 0.012, z - 0.01), (0.021, y + 0.012, z + 0.01), 0.005, (0.55, 0.13, 0.1))
    P.fai('calendario', r, col)
    F.fai('piatto_stampa', r, col, 0)


def foto_famiglia():
    """le foto di casa: matrimonio, militare, scuola. b: una non c'è più, resta il segno chiaro col chiodo"""
    posti = ((1.7, -0.22, 0.3, 0.22), (1.55, 0.06, 0.22, 0.28), (1.82, 0.1, 0.2, 0.16), (1.72, 0.32, 0.26, 0.2), (1.4, -0.24, 0.16, 0.2))
    for i, (v, r, col) in enumerate(T.radici('foto-famiglia', ('a', 'b'))):
        P, F = Pezzo(451 + i, 0.5, terra=False), Pezzo(453 + i, 0.4, terra=False)
        for k, (y, z, h, w) in enumerate(posti):
            if i and k == 1:
                F.rett(Q, (0.004, y, z), w, h, (0.66, 0.61, 0.5))
                P.tubo((0, y + h / 2 - 0.02, z), (0.022, y + h / 2 - 0.015, z), 0.004, FERRO_S, 4)
                continue
            a = ((0.05, -0.04, 0.06, -0.05, 0.03), (-0.06, 0, -0.03, 0.05, -0.09))[i][k]
            g = giro_xyz((a, 0, 0), (0, y, z))
            c = (LEGNO_S, (0.36, 0.28, 0.16), LEGNO, NERO, (0.45, 0.44, 0.4))[(k + i) % 5]
            cornice(P, y, z, h, w, 0.02, c, 0.001, 0.023, g)
            f = lambda x, dy, dz, lu, lv, cc: F.facce([g @ Vector((x, y + dy + b * lv / 2, z + dz - q * lu / 2)) for q, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))], [(0, 1, 2, 3)], cc)
            testa = lambda x, dy, dz, q, cc: F.facce([g @ Vector((x, y + dy + q * 1.2 * math.sin(t), z + dz - q * math.cos(t))) for t in (n * math.pi / 3 for n in range(6))], [tuple(range(6))], cc)
            seppia = scala((0.66, 0.59, 0.46), 0.86 + 0.07 * ((k * 2 + i) % 4))
            f(0.014, 0, 0, w - 0.036, h - 0.036, seppia)
            gente = {0: ((-0.035, 0), (0.035, 1)), 1: ((-0.08, 0), (-0.028, 1), (0.026, 0), (0.08, 1)), 2: ((0, 2),), 3: ((0, 0),), 4: ((-0.04, 1), (0.035, 2))}[k]
            for dz, tipo in gente:
                q = h * (0.1 if len(gente) > 2 else 0.12)
                f(0.0155, -h * 0.2, dz, q * 2.4, h * 0.36, ((0.2, 0.18, 0.15), (0.66, 0.62, 0.52), (0.3, 0.3, 0.24))[tipo])
                testa(0.0165, h * 0.09 + q * 0.3, dz, q * 0.95, (0.17, 0.14, 0.11))
                testa(0.018, h * 0.09, dz, q * 0.78, (0.44, 0.34, 0.25))
            if k == (3, 0)[i]:  # il nastro del lutto, o il vetro rotto
                f(0.0195, -h * 0.36, w * 0.3, 0.1, 0.02, NERO) if i == 0 else F.nastro(Q, g @ Vector((0.0195, y + h * 0.4, z + 0.02)), g @ Vector((0.0195, y - h * 0.3, z - 0.06)), 0.006, (0.75, 0.75, 0.7))
        P.fai('foto', r, col)
        F.fai('piatto_foto', r, col, 0)


def mensola_ricordi():
    """la mensola: matrioske scolorite (a una manca il coperchio), la nave nella bottiglia, la coppa ammaccata"""
    r, col = fk.root('mensola-ricordi')
    P, W, F = Pezzo(461, 0.5, terra=False), Pezzo(462, 0.6, terra=False), Pezzo(463, 0.3, terra=False)
    W.asse(0, 0.2, 1.5, 1.53, -0.45, 0.45, N, n=(1, 1, 3), at=lambda p: p - Vector((0, 0.008 * (1 - (p.z / 0.45) ** 2), 0)))
    P.asse(0, 0.012, 1.42, 1.5, -0.375, -0.35, FERRO)
    P.asse(0, 0.15, 1.488, 1.5, -0.375, -0.35, FERRO)
    P.asse(0, 0.15, 1.42, 1.5, 0.348, 0.372, LEGNO_C)
    for i, c in enumerate(((0.5, 0.18, 0.14), (0.27, 0.36, 0.26), (0.55, 0.42, 0.18))):
        s, z = 1 - i * 0.2, -0.36 + i * 0.105
        prof = [(0.03 * s, 1.523), (0.045 * s, 1.523 + 0.05 * s), (0.032 * s, 1.523 + 0.11 * s)]
        P.tornio(0.1, z, prof + ([(0.032 * s, 1.523 + 0.15 * s), (0.0, 1.523 + 0.18 * s)] if i != 1 else []), c, 7)
        if i != 1:
            P.palla(0.1 + 0.018 * s, 1.523 + 0.132 * s, z, 0.02 * s, 0.022 * s, 0.022 * s, PELLE, 6, 4)
        else:
            P.tornio(0.1, z, [(0.0, 1.523 + 0.1 * s), (0.025 * s, 1.5235 + 0.111 * s)], NERO, 7, tappi=False)
        F.macchia(Q, (0.1 + 0.047 * s, 1.523 + 0.05 * s, z), 0.02 * s, 0.022 * s, (0.62, 0.55, 0.4), 6, 0.1)
    coricata = Matrix.Translation((0.1, 1.57, 0.02)) @ Matrix.Rotation(math.pi / 2, 4, 'X')
    P.tornio(0, 0, [(0.034, -0.08), (0.04, -0.07), (0.04, 0.05), (0.014, 0.09), (0.014, 0.13)], (0.3, 0.4, 0.36), 8, at=coricata)
    F.rett(Q, (0.143, 1.56, 0.02), 0.085, 0.018, (0.5, 0.36, 0.22))
    F.facce([(0.1435, 1.57, 0.05), (0.1435, 1.57, 0.0), (0.1435, 1.603, 0.015)], [(0, 1, 2)], (0.7, 0.66, 0.55))
    for z in (-0.02, 0.07):
        P.asse(0.07, 0.13, 1.525, 1.535, z - 0.006, z + 0.006, LEGNO_S)
    P.tornio(0.1, 0.33, [(0.035, 1.527), (0.035, 1.555), (0.01, 1.565), (0.012, 1.6), (0.045, 1.65), (0.052, 1.715), (0.044, 1.712), (0.0, 1.64)], PORPORINA, 7)
    P.giro([(0.1, 1.695, 0.38), (0.1, 1.68, 0.412), (0.1, 1.64, 0.378)], 0.006, PORPORINA, 3)
    P.asse(0.03, 0.05, 1.525, 1.64, 0.13, 0.27, (0.52, 0.47, 0.36), gira=(0, 0, 0.18))  # la cartolina dal mar Nero
    F.rett(Q, (0.052, 1.59, 0.2), 0.12, 0.05, (0.28, 0.42, 0.48))
    W.fai('colore_legno', r, col)
    P.fai('ricordi', r, col)
    F.fai('piatto_segni', r, col, 0)


def cucu():
    """il cucù fermo: l'uccellino penzola dalla molla, al posto di un peso c'è un lucchetto"""
    r, col = fk.root('cucu')
    P, W, F = Pezzo(471, 0.4, terra=False), Pezzo(472, 0.6, terra=False), Pezzo(473, 0.3, terra=False)
    W.asse(0, 0.13, 1.6, 1.86, -0.11, 0.11, N, n=(1, 2, 1))
    W.facce([(x, y, z) for x in (0.0, 0.13) for y, z in ((1.86, -0.11), (1.86, 0.11), (1.96, 0.0))], [(0, 1, 2), (5, 4, 3)], N)
    for s in (-1, 1):
        W.asse(-0.01, 0.16, -0.012, 0.012, 0.0, 0.2, scala(N, 1.25), n=(1, 1, 2), at=Matrix.Translation((0, 1.975, 0)) @ Matrix.Rotation(0 if s > 0 else math.pi, 4, 'Y') @ Matrix.Translation((0 if s > 0 else -0.15, 0, 0)) @ Matrix.Rotation(0.72, 4, 'X'))
    P.tornio(0, 0, [(0.075, 0), (0.072, 0.012)], (0.62, 0.58, 0.46), 10, at=Matrix.Translation((0.128, 1.7, 0)) @ Matrix.Rotation(-math.pi / 2, 4, 'Z'))
    for i in range(12):
        if i in (4, 9):
            continue
        a = i * math.pi / 6
        F.rett(Q, (0.1415, 1.7 + 0.058 * math.cos(a), -0.058 * math.sin(a)), 0.006, 0.013, NERO, gira=-a)
    F.nastro(Q, (0.143, 1.7, 0), (0.143, 1.735, -0.025), 0.009, NERO)
    F.rett(Q, (0.1315, 1.83, 0), 0.06, 0.062, NERO)
    P.asse(0.13, 0.136, 1.8, 1.862, 0.032, 0.085, LEGNO_C, gira=(0.1, 0.5, 0))
    P.giro([(0.125, 1.83, 0), (0.15, 1.825, 0.008), (0.16, 1.8, -0.006), (0.165, 1.785, 0.0)], 0.004, FERRO, 3)
    P.palla(0.163, 1.77, 0, 0.017, 0.017, 0.024, (0.6, 0.48, 0.18), 6, 4)
    P.facce([(0.163, 1.775, 0.02), (0.163, 1.765, 0.02), (0.166, 1.768, 0.038)], [(0, 1, 2), (2, 1, 0)], (0.6, 0.27, 0.12))
    P.giro([(0.06, 1.6, -0.05), (0.06, 1.16, -0.05)], 0.004, FERRO, 3)
    P.giro([(0.06, 1.6, 0.05), (0.06, 1.3, 0.052)], 0.004, FERRO, 3)
    P.giro([(0.08, 1.6, 0.03), (0.08, 1.38, 0.035)], 0.003, FERRO, 3)
    P.tornio(0.06, -0.05, [(0.004, 1.043), (0.022, 1.075), (0.024, 1.13), (0.01, 1.165)], (0.3, 0.2, 0.12), 6)
    P.asse(0.045, 0.075, 1.245, 1.29, 0.03, 0.075, (0.45, 0.39, 0.25), smusso=0.006)
    P.giro([(0.06, 1.288, 0.038), (0.06, 1.315, 0.045), (0.06, 1.315, 0.06), (0.06, 1.288, 0.067)], 0.005, CROMO, 4)
    W.fai('colore_legno', r, col)
    P.fai('orologio', r, col)
    F.fai('piatto_segni', r, col, 0)


def icona_parete():
    """l'icona di carta incollata su un'asse, l'asciugamano ricamato, il lumino col nerofumo sopra"""
    r, col = fk.root('icona-parete')
    P, F, L = Pezzo(481, 0.5, terra=False), Pezzo(482, 0.4, terra=False), Pezzo(483, 0, terra=False)
    P.asse(0.002, 0.035, 1.57, 1.99, -0.16, 0.16, lambda p: misto(PORPORINA, LEGNO_S, max(0, 1.7 - p.y) * 4), n=(1, 3, 1), storta=0.004)
    F.rett(Q, (0.037, 1.78, 0), 0.25, 0.35, (0.36, 0.16, 0.11))
    F.macchia(Q, (0.0385, 1.85, 0), 0.078, 0.078, (0.62, 0.47, 0.2), 10, 0)
    F.macchia(Q, (0.04, 1.845, 0), 0.04, 0.054, (0.47, 0.32, 0.22), 8, 0)
    F.facce([(0.0395, y, z) for z, y in ((0.11, 1.61), (0.09, 1.72), (0.04, 1.79), (-0.04, 1.79), (-0.09, 1.72), (-0.11, 1.61))], [(5, 4, 3, 2, 1, 0)], (0.16, 0.2, 0.28))
    for s in (-1, 1):
        F.rett(Q, (0.0415, 1.855, s * 0.015), 0.012, 0.007, NERO)
    F.rett(Q, (0.041, 1.7, -0.02), 0.05, 0.07, (0.55, 0.45, 0.3), gira=0.2)
    F.macchia(Q, (0.0425, 1.63, 0), 0.05, 0.06, (0.17, 0.12, 0.09), 8, 0.3)  # il nerofumo
    # l'asciugamano: passa sopra e scende dai due lati, uno più lungo
    P.telo(lambda u, v: Vector((0.018 + 0.022 * math.sin(u * math.pi) ** 0.5, 2.0 + 0.06 * v - 0.02 * abs(math.sin(u * 3 * math.pi)), 0.26 - 0.52 * u)), 6, 1, TELA, doppio=True)
    for s, giu in ((-1, 1.42), (1, 1.49)):
        P.telo(lambda u, v, s=s, giu=giu: Vector((0.02 + 0.016 * math.sin(u * 9 + v * 2), giu + (2.03 - giu) * v, s * 0.215 + 0.05 - 0.1 * u)), 3, 3, scala(TELA, 0.95), doppio=True)
        for k in range(2):
            F.rett(Q, (0.042, giu + 0.05 + k * 0.05, s * 0.215), 0.096, 0.018, (0.5, 0.15, 0.12))
    P.asse(0, 0.12, 1.5, 1.518, -0.1, 0.1, LEGNO_S, gira=(0.02, 0, 0))
    P.tornio(0.07, 0, [(0.02, 1.518), (0.027, 1.56), (0.023, 1.557), (0.0, 1.545)], (0.45, 0.13, 0.1), 7)
    L.palla(0.07, 1.575, 0, 0.007, 0.02, 0.007, (1, 0.72, 0.3), 5, 3)
    P.giro([(0.045, 1.52, 0.06), (0.03, 1.62, 0.1), (0.035, 1.72, 0.12)], 0.004, (0.4, 0.36, 0.2), 3)  # il rametto benedetto
    for y, z in ((1.63, 0.105), (1.68, 0.115), (1.715, 0.12)):
        P.palla(0.036, y, z + 0.012, 0.006, 0.014, 0.009, (0.42, 0.4, 0.24), 4, 3)
    P.fai('icona', r, col)
    F.fai('piatto_icona', r, col, 0)
    L.fai('luce_lumino', r, col)


def piatti_dipinti():
    """tre piatti: uno incollato, uno sbeccato"""
    r, col = fk.root('piatti-dipinti')
    P, F = Pezzo(491, 0.4, terra=False), Pezzo(492, 0.4, terra=False)
    for i, (y, z, q, c) in enumerate(((1.75, 0, 0.14, (0.22, 0.32, 0.48)), (1.5, -0.2, 0.11, (0.5, 0.22, 0.16)), (1.5, 0.2, 0.11, (0.25, 0.38, 0.27)))):
        n = 11
        giro = lambda k, x, beccato=False: [Vector((x, y + q * k * (0.84 if beccato and i == 1 and j == 3 else 1) * math.sin(j * 2 * math.pi / n), z - q * k * math.cos(j * 2 * math.pi / n))) for j in range(n)]
        a, b, d = giro(1, 0.03, True), giro(0.66, 0.018), giro(0.34, 0.018)
        P.facce(a + b, [(j, (j + 1) % n, n + (j + 1) % n, n + j) for j in range(n)], (0.66, 0.62, 0.51))
        P.facce(b, [tuple(range(n))], c)
        P.facce(giro(0.6, 0.005) + a, [(j, (j + 1) % n, n + (j + 1) % n, n + j) for j in range(n)], (0.5, 0.47, 0.39))
        F.facce([p + Vector((0.002, 0, 0)) for p in d], [tuple(range(n))], (0.62, 0.54, 0.36))
        for j in range(0, n, 2):  # il fregio sul bordo
            t = (j + 0.5) * 2 * math.pi / n
            F.rett(Q, (0.0265, y + q * 0.83 * math.sin(t), z - q * 0.83 * math.cos(t)), q * 0.2, q * 0.13, c, gira=t - math.pi / 2)
        if i == 0:
            for u, w in (((1.86, 0.06), (1.77, 0.01)), ((1.77, 0.01), (1.63, -0.05))):
                F.nastro(Q, (0.031, *u), (0.031, *w), 0.007, (0.3, 0.24, 0.17))
    P.fai('piatti', r, col)
    F.fai('piatto_fregi', r, col, 0)


def attacchi_termosifone():
    """i due tubi col raccordo, verniciati col muro e colati di ruggine; la valvola col volantino rosso"""
    r, col = fk.root('attacchi-termosifone')
    P, F = Pezzo(501, 0.6), Pezzo(502, 0.4)
    for z, y in ((-0.47, 0.62), (0.47, 0.14)):
        c = ruggine((0.62, 0.59, 0.49), 0.0, 0.25, 0.8)
        P.giro([(0.03, 0, z), (0.03, y - 0.03, z + 0.004), (0.045, y, z), (0.12, y, z)], 0.0155, c, 5)
        P.tubo((0.09, y, z), (0.118, y, z), 0.024, (0.42, 0.36, 0.25), 6)
        P.tornio(0.03, z, [(0.027, 0), (0.024, 0.02)], RUGGINE, 6)
        P.palla(0.11, y - 0.02, z, 0.012, 0.014, 0.014, (0.52, 0.47, 0.34), 5, 3)  # la canapa
    P.tubo((0.1, 0.63, -0.47), (0.1, 0.66, -0.47), 0.008, CROMO, 4)
    P.tornio(0.1, -0.47, [(0.035, 0.66), (0.035, 0.672)], (0.45, 0.14, 0.11), 6)
    for z in (-0.3, 0.3):
        P.asse(0, 0.04, 0.645, 0.66, z - 0.012, z + 0.012, FERRO_S)
        P.asse(0.034, 0.04, 0.655, 0.675, z - 0.012, z + 0.012, FERRO_S)
    for z, y, l in ((-0.3, 0.64, 0.18), (0.3, 0.64, 0.1)):
        F.colata(Q, (0.003, y, z), 0.025, l, RUGGINE_C)
    P.fai('tubi', r, col)
    F.fai('piatto_segni', r, col, 0)


def orologio_pendolo():
    """fermo alle tre meno dieci: la cassa inclinata su una zeppa, il vetro tenuto dal nastro"""
    r, col = fk.root('orologio-pendolo')
    P, W, F = Pezzo(511, 0.4), Pezzo(512, 0.7), Pezzo(513, 0.3)
    W.asse(-0.15, 0.15, 0, 0.36, -0.25, 0.25, N, smusso=0.012)
    W.asse(-0.13, 0.13, 0.36, 1.34, -0.2, 0.2, scala(N, 0.92), n=(1, 3, 1))
    W.asse(-0.15, 0.15, 1.34, 1.9, -0.25, 0.25, N, smusso=0.012)
    W.facce([(x, y, z) for x in (-0.14, 0.15) for z, y in ((-0.25, 1.9), (0.25, 1.9), (0.13, 1.98), (0, 2.05), (-0.13, 1.98))], [(0, 1, 2, 3, 4), (9, 8, 7, 6, 5), (1, 6, 7, 2), (2, 7, 8, 3), (3, 8, 9, 4), (4, 9, 5, 0)], scala(N, 1.15))
    F.rett(Q, (0.132, 0.86, 0), 0.29, 0.86, (0.09, 0.08, 0.07))
    for a, b, c, d in ((-0.17, 0.17, 1.29, 1.32), (-0.17, 0.17, 0.4, 0.43), (-0.17, -0.14, 0.43, 1.29), (0.14, 0.17, 0.43, 1.29)):
        W.asse(0.13, 0.15, c, d, a, b, scala(N, 1.2))
    P.asse(0.134, 0.139, 0.66, 1.27, 0.022, 0.034, PORPORINA, gira=(0.05, 0, 0))
    P.tornio(0, 0, [(0.07, 0), (0.06, 0.014)], PORPORINA, 8, at=Matrix.Translation((0.134, 0.64, 0.06)) @ Matrix.Rotation(-math.pi / 2, 4, 'Z'))
    for z, y in ((-0.07, 0.98), (-0.02, 0.86)):
        P.tubo((0.136, y, z), (0.136, y + 0.14, z), 0.018, (0.4, 0.35, 0.24), 5)
        F.nastro(Q, (0.137, y + 0.14, z), (0.137, 1.29, z), 0.005, FERRO)
    F.nastro(Q, (0.154, 1.05, 0.15), (0.154, 0.62, -0.14), 0.007, (0.6, 0.64, 0.6))
    F.nastro(Q, (0.155, 0.87, 0.02), (0.155, 0.78, -0.03), 0.035, SCOTCH)
    P.tornio(0, 0, [(0.165, 0), (0.155, 0.018)], (0.6, 0.55, 0.42), 12, at=Matrix.Translation((0.148, 1.6, 0)) @ Matrix.Rotation(-math.pi / 2, 4, 'Z'))
    for i in range(12):
        a = i * math.pi / 6
        F.rett(Q, (0.168, 1.6 + 0.13 * math.cos(a), -0.13 * math.sin(a)), 0.01, 0.034 if i % 3 == 0 else 0.018, NERO, gira=-a)
    F.nastro(Q, (0.17, 1.6, 0), (0.17, 1.65, 0.1), 0.01, NERO)
    F.nastro(Q, (0.171, 1.6, 0), (0.171, 1.612, -0.075), 0.014, NERO)
    P.asse(0.166, 0.18, 1.592, 1.608, -0.008, 0.008, PORPORINA)
    P.asse(0.02, 0.16, 0, 0.014, 0.15, 0.24, CARTONE, gira=(0, 0.2, 0))
    F.strati(Q, (0.152, 0.12, 0.12), 0.09, 0.05, [(1, LEGNO_S), (0.8, LEGNO_C)], 0.0012, 9)
    F.macchia(Q, (0.152, 0.22, -0.18), 0.05, 0.08, LEGNO_S, 8, 0.4)
    W.fai('colore_legno', r, col)
    P.fai('orologio', r, col)
    F.fai('piatto_segni', r, col, 0)


def attaccapanni():
    """il cappotto buono di dieci inverni fa, la sciarpa, il colbacco; una gamba legata col filo di ferro"""
    r, col = fk.root('attaccapanni')
    P, W, C = Pezzo(521, 0.5), Pezzo(522, 0.6), Pezzo(523, 0.6, terra=False)
    W.tubo((0, 0.08, 0), (0.005, 1.78, 0), 0.022, N, 6)
    for i in range(3):
        a = i * 2.094 + math.pi
        u = Vector((math.cos(a), 0, math.sin(a)))
        W.giro([Vector((0, 0.2, 0)), u * 0.1 + Vector((0, 0.13, 0)), u * 0.185 + Vector((0, 0.012, 0))], 0.017, N, 5)
    P.tornio(0, 0, [(0.028, 0.18), (0.028, 0.24)], FERRO, 6)
    for i in range(4):
        a = i * math.pi / 2 + 0.3
        u = Vector((math.cos(a), 0, math.sin(a)))
        W.giro([Vector((0, 1.66, 0)), u * 0.09 + Vector((0, 1.68, 0)), u * 0.13 + Vector((0, 1.75, 0))], 0.011, N, 4)
    # il cappotto: appeso al gancio davanti, spalle cadenti, orlo storto
    def sez(y, rx, rz, x, dz=0.0, g=0.0):
        return [Vector((x + rx * math.cos(t) * (1 if math.cos(t) > 0 else 0.7), y + g * math.sin(t), dz + rz * math.sin(t))) for t in (2 * math.pi * k / 9 for k in range(9))]
    C.anelli([sez(1.7, 0.03, 0.03, 0.08), sez(1.62, 0.07, 0.12, 0.07), sez(1.52, 0.095, 0.165, 0.07), sez(1.25, 0.1, 0.15, 0.08), sez(0.95, 0.12, 0.175, 0.075, 0.01), sez(0.78, 0.115, 0.17, 0.07, 0.01, 0.03)], lambda p: scala(N, 0.92 + 0.35 * math.sin(p.z * 34) * max(0, 1.4 - p.y)))
    for s in (-1, 1):  # le maniche vuote
        C.giro([(0.08, 1.56, s * 0.13), (0.1, 1.3, s * 0.175), (0.125, 1.04, s * 0.155)], 0.046, scala(N, 0.85), 6, r1=0.038)
    C.asse(0.155, 0.17, 1.42, 1.6, -0.05, 0.01, scala(N, 1.2), gira=(0.25, 0, 0.35))
    for y in (1.36, 1.22, 1.08):
        P.asse(0.178, 0.19, y - 0.011, y + 0.011, -0.012, 0.01, NERO if y != 1.22 else (0.5, 0.2, 0.16))  # un bottone è di un altro
    P.asse(0.165, 0.2, 1.1, 1.2, 0.05, 0.13, (0.33, 0.26, 0.2), gira=(0.08, 0, 0))  # la toppa
    P.giro([(0.02, 1.7, -0.13), (0.07, 1.66, -0.15), (0.09, 1.4, -0.17), (0.08, 1.2, -0.16)], 0.025, (0.42, 0.2, 0.17), 5)
    P.cuscino(-0.02, 1.8, 0.03, 0.24, 0.13, 0.23, (0.24, 0.2, 0.17), n=(3, 2, 3), tondo=0.6)
    P.cuscino(-0.02, 1.86, 0.03, 0.17, 0.05, 0.16, (0.3, 0.26, 0.22), n=(2, 1, 2), tondo=0.5)
    W.fai('colore_legno', r, col)
    C.fai('colore_cappotto', r, col, 1.2)
    P.fai('roba', r, col)


def portaombrelli():
    """un bidone di vernice tagliato: un ombrello con le stecche di fuori, uno chiuso col filo, il bastone"""
    r, col = fk.root('portaombrelli')
    P, F = Pezzo(531, 0.7), Pezzo(532, 0.3)
    c = ruggine((0.27, 0.36, 0.33), 0, 0.25, 0.9)
    P.tornio(0, 0, [(0.105, 0), (0.108, 0.1), (0.112, 0.11), (0.108, 0.12), (0.108, 0.46), (0.115, 0.475), (0.102, 0.47), (0.098, 0.3)], c, 9, tappi=False)
    P.facce([Vector((0.1 * math.cos(-a * 0.698), 0.31, 0.1 * math.sin(-a * 0.698))) for a in range(9)], [tuple(range(9))], NERO)
    F.colata('x+', (0.114, 0.45, 0.02), 0.06, 0.2, (0.6, 0.57, 0.48))
    for (x, z, X, Z, k) in ((0.02, 0.03, 0.05, 0.085, (0.13, 0.13, 0.14)), (-0.03, -0.02, -0.06, -0.05, (0.38, 0.16, 0.15))):
        d = Vector((X - x, 0.55, Z - z)).normalized()
        a = Vector((x, 0.3, z))
        P.giro([a, a + d * 0.12, a + d * 0.36, a + d * 0.42], 0.034, k, 6, r1=0.012)
        P.giro([a + d * 0.4, a + d * 0.54, a + d * 0.58 + Vector((0, 0.012, 0.03)), a + d * 0.56 + Vector((0, 0.0, 0.06)), a + d * 0.52 + Vector((0, 0, 0.06))], 0.009, LEGNO_S, 4)
    for i, (dx, dz) in enumerate(((0.045, 0.05), (0.06, 0.01), (0.0, 0.06))):  # le stecche
        P.filo((0.03, 0.62, 0.05), (0.03 + dx, 0.52 + 0.06 * i, 0.05 + dz), 0.003, CROMO, -0.01, 2)
    P.giro([(0.02, 0.31, -0.05), (0.035, 0.84, -0.1), (0.03, 0.9, -0.112), (0.0, 0.91, -0.12), (-0.03, 0.88, -0.118)], 0.011, LEGNO, 5)
    P.fai('bidone', r, col)
    F.fai('piatto_segni', r, col, 0)


def bombola():
    """la bombola del gas: rosso graffiato fino al ferro, il regolatore col tubo arancione e la fascetta"""
    r, col = fk.root('bombola')
    P, F = Pezzo(541, 0.7), Pezzo(542, 0.4)
    c = ruggine((0.5, 0.16, 0.12), 0.0, 0.22, 0.95)
    P.tornio(0, 0, [(0.13, 0), (0.132, 0.03), (0.146, 0.05), (0.15, 0.09), (0.147, 0.27), (0.15, 0.3), (0.149, 0.46), (0.125, 0.54), (0.06, 0.585), (0.03, 0.59)], c, 10)
    for a in (0.4, 0.4 + math.pi):  # il colletto tagliato
        q = [(0.075 * math.cos(a + t), 0.57, 0.075 * math.sin(a + t)) for t in (-0.9, -0.3, 0.3, 0.9)]
        P.facce([Vector(p) for p in q] + [Vector(p) + Vector((0, 0.075, 0)) for p in q], [(j, j + 1, j + 5, j + 4) for j in range(3)] + [(j + 4, j + 5, j + 1, j) for j in range(3)], c)
    P.post(0, 0, 0.585, 0.64, 0.018, (0.5, 0.44, 0.28), seg=6)
    P.tornio(0, 0, [(0.03, 0.645), (0.028, 0.68)], (0.32, 0.36, 0.38), 6)
    P.tubo((0, 0.625, 0), (0.07, 0.625, 0.02), 0.013, (0.5, 0.44, 0.28), 5)
    P.giro([(0.06, 0.625, 0.018), (0.12, 0.62, 0.04), (0.14, 0.56, 0.05), (0.1, 0.5, 0.115), (0.0, 0.52, 0.148)], 0.0095, (0.55, 0.3, 0.13), 5)
    F.scritta('ГАЗ', 0.085, 'x+', (0.1535, 0.38, 0.0), (0.62, 0.58, 0.46), storta=0.08)
    for y, z, a, b in ((0.2, 0.05, 0.05, 0.035), (0.13, -0.06, 0.045, 0.05)):
        X = math.sqrt(0.15 ** 2 - z * z)
        F.strati('x+', (X + 0.003, y, z), a, b, [(1, RUGGINE), (0.7, FERRO)], 0.0015, 9)
    P.fai('bombola', r, col)
    F.fai('piatto_segni', r, col, 0)


ASSETS = {'quadro': quadro, 'specchio-parete': specchio_parete, 'calendario-casa': calendario_casa, 'foto-famiglia': foto_famiglia,
          'mensola-ricordi': mensola_ricordi, 'cucu': cucu, 'icona-parete': icona_parete, 'piatti-dipinti': piatti_dipinti,
          'attacchi-termosifone': attacchi_termosifone, 'orologio-pendolo': orologio_pendolo, 'attaccapanni': attaccapanni,
          'portaombrelli': portaombrelli, 'bombola': bombola}
