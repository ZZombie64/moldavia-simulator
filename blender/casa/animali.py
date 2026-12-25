# Cane, gatto e piccione del quartiere (24 dicembre): randagi magri e spelacchiati, prima erano palle in codice
# (catalog/persone/persone.ts). Guardano verso −z, origine a terra. Il pelo è `colore_pelo` (lo sceglie il caso, nel
# catalogo). cane-steso: a pezzi staccati per characters/ragdoll.ts, coi perni di DOG_PIVOTS.
#   blender -b --factory-startup --python blender/casa/rifai.py -- animali [id ...]
import math
from mathutils import Vector
import povero as T
from povero import Pezzo, fk, scala, misto, N, N_S, N_C, NERO

PERNI = {'busto': (0, 0.42, 0), 'testa': (0, 0.6, -0.36), 'zampa-as': (-0.09, 0.17, -0.2), 'zampa-ad': (0.09, 0.17, -0.2), 'zampa-ps': (-0.09, 0.17, 0.2), 'zampa-pd': (0.09, 0.17, 0.2)}
SCURO = (0.055, 0.05, 0.05)
ROSA = (0.42, 0.25, 0.22)


def giri(ps, n=8, piatto=0.0):
    """sezioni ovali lungo z: [(z, y, mezza larghezza, mezza altezza)]"""
    return [[Vector((rx * math.cos(a), y + ry * math.sin(a) * (1 - piatto * (math.sin(a) < 0)), z)) for a in (2 * math.pi * (k + 0.5) / n for k in range(n))] for z, y, rx, ry in ps]


def pelo(p):
    """schiena scura, pancia e zampe chiare, una chiazza su un fianco"""
    f = 0.62 + 0.55 * max(0, min(1, (0.56 - p.y) / 0.3))
    if (p.z - 0.12) ** 2 + (p.y - 0.47) ** 2 < 0.013 and p.x > 0:
        f *= 0.55
    return scala(N, f)


def cane():
    for v, r, col in T.radici('cane', ('', 'steso')):
        steso = v == 'steso'
        B, H, D = Pezzo(301, 0.5, terra=False), Pezzo(302, 0.4, terra=False), Pezzo(303, 0.2, terra=False)
        B.anelli(giri([(0.315, 0.475, 0.05, 0.05), (0.27, 0.465, 0.095, 0.095), (0.15, 0.475, 0.078, 0.08), (0.03, 0.45, 0.098, 0.115), (-0.12, 0.435, 0.115, 0.14), (-0.24, 0.455, 0.105, 0.125), (-0.315, 0.52, 0.075, 0.085)]), pelo)
        for s in (-1, 1):  # le costole
            for i in range(4):
                z = 0.02 - i * 0.055
                B.giro([(s * 0.092, 0.51, z), (s * 0.116, 0.44, z + 0.008), (s * 0.085, 0.36, z + 0.03)], 0.006, scala(N, 0.5), 3, tappi=False)
            B.cuscino(s * 0.075, 0.42, 0.225, 0.07, 0.2, 0.15, pelo, n=(1, 2, 2), tondo=0.6)  # cosce
            B.cuscino(s * 0.085, 0.43, -0.19, 0.06, 0.18, 0.12, pelo, n=(1, 2, 2), tondo=0.6)
        # testa e collo
        H.anelli(giri([(-0.25, 0.51, 0.07, 0.075), (-0.31, 0.585, 0.068, 0.075), (-0.355, 0.625, 0.088, 0.088), (-0.43, 0.615, 0.075, 0.075), (-0.475, 0.58, 0.046, 0.046), (-0.555, 0.562, 0.036, 0.034), (-0.58, 0.565, 0.022, 0.02)]),
                 lambda p: scala(N, 0.75 if p.z > -0.46 else 1.35))
        H.telo(lambda u, w: Vector(((w - 0.5) * 0.05, 0.532 - 0.006 * u, -0.45 - 0.11 * u)), 1, 1, N_S, doppio=True)
        for s in (-1, 1):
            su = s > 0  # un orecchio dritto, l'altro giù e mangiato
            a, b, c = ((s * 0.03, 0.695, -0.34), (s * 0.088, 0.66, -0.33), (s * 0.095, 0.809, -0.325)) if su else ((s * 0.035, 0.695, -0.34), (s * 0.085, 0.665, -0.33), (s * 0.135, 0.63, -0.37))
            a, b, c = Vector(a), Vector(b), Vector(c)
            d = Vector((0, 0.01, 0.022))
            H.facce([a, b, c, (a + b) / 2 + d], [(0, 1, 2), (2, 1, 0), (0, 2, 3), (1, 3, 2), (0, 3, 1)], scala(N, 0.42))
            D.palla(s * 0.05, 0.645, -0.438, 0.014, 0.004 if steso else 0.013, 0.013, SCURO, 6, 4)
        D.palla(0, 0.577, -0.582, 0.022, 0.018, 0.018, SCURO, 6, 4)
        coda = Pezzo(304, 0.4, terra=False)
        coda.giro([(0, 0.495, 0.295), (0, 0.55, 0.365), (0.01, 0.6, 0.41), (0.0, 0.68, 0.44), (-0.01, 0.705, 0.49)], 0.028, lambda p: scala(N, 0.7 if p.z < 0.44 else 1.2), 5, r1=0.012)
        zampe = {}
        for nome, s, dietro in (('zampa-as', -1, 0), ('zampa-ad', 1, 0), ('zampa-ps', -1, 1), ('zampa-pd', 1, 1)):
            Z = Pezzo(305 + len(zampe), 0.6)
            q = [(0.088, 0.38, 0.23), (0.092, 0.25, 0.185), (0.09, 0.15, 0.245), (0.09, 0.03, 0.222)] if dietro else [(0.088, 0.38, -0.2), (0.09, 0.2, -0.188), (0.09, 0.03, -0.205)]
            Z.giro([(s * x, y, z) for x, y, z in q], 0.036, pelo, 6, r1=0.02)
            Z.cuscino(s * 0.09, 0.02, q[-1][2] - 0.022, 0.056, 0.04, 0.085, scala(N, 0.95), n=(1, 1, 2), tondo=0.3)
            zampe[nome] = Z
        if steso:
            T.mobile('busto', PERNI['busto'], r, col, [(B, 'colore_pelo', 3), (coda, 'colore_pelo.001', 3)])
            T.mobile('testa', PERNI['testa'], r, col, [(H, 'colore_pelo.002', 3), (D, 'muso', 3)])
            for i, (k, Z) in enumerate(zampe.items()):
                T.mobile(k, PERNI[k], r, col, [(Z, f'colore_pelo.{i + 10:03d}', 3)])
        else:
            for i, Q in enumerate((B, H, *zampe.values())):
                Q.fai(f'colore_pelo.{i + 10:03d}', r, col, 3)
            D.fai('muso', r, col, 3)
            T.mobile('coda', (0, 0.5, 0.3), r, col, [(coda, 'colore_pelo', 3)])


def gatto():
    """seduto, tigrato, un orecchio smozzicato"""
    r, col = fk.root('gatto')
    B, D = Pezzo(321, 0.4, terra=False), Pezzo(322, 0.2, terra=False)
    seg = 8

    def anello(y, z, rx, rz):
        return [Vector((rx * math.cos(a), y, z - rz * math.sin(a))) for a in (2 * math.pi * k / seg for k in range(seg))]
    corpo = [(0.0, 0.03, 0.085, 0.1), (0.06, 0.03, 0.112, 0.122), (0.1, 0.028, 0.107, 0.117), (0.2, 0.0, 0.078, 0.085), (0.24, -0.01, 0.068, 0.073), (0.31, -0.03, 0.05, 0.052)]
    tigre = lambda p: scala(N, 1.3 if p.z < -0.06 and p.y < 0.3 else (0.45 if round(p.y * 100) in (6, 20, 31) else 1.1))
    B.anelli([anello(*q) for q in corpo], tigre)
    B.anelli([anello(y, z, a, b) for y, z, a, b in ((0.29, -0.035, 0.05, 0.05), (0.325, -0.045, 0.082, 0.075), (0.37, -0.045, 0.088, 0.08), (0.42, -0.035, 0.066, 0.06), (0.44, -0.03, 0.03, 0.03))], lambda p: scala(N, 0.6 if p.y > 0.4 else 1.0))
    B.cuscino(0, 0.335, -0.115, 0.06, 0.04, 0.04, scala(N, 1.4), n=(2, 1, 1), tondo=0.4)
    for s in (-1, 1):
        p = [Vector(q) for q in ((s * 0.02, 0.42, -0.05), (s * 0.075, 0.405, -0.045), (s * 0.062, 0.485 if s > 0 else 0.45, -0.04), (s * 0.05, 0.42, -0.015))]
        B.facce(p, [(0, 1, 2), (2, 1, 0), (0, 2, 3), (3, 2, 0), (1, 3, 2), (2, 3, 1)], scala(N, 0.55))
        B.giro([(s * 0.035, 0.2, -0.065), (s * 0.038, 0.1, -0.09), (s * 0.038, 0.012, -0.1)], 0.026, scala(N, 1.1), 5, r1=0.02)
        B.cuscino(s * 0.038, 0.01, -0.108, 0.042, 0.03, 0.05, scala(N, 1.4), n=(1, 1, 1), tondo=0.2)
        B.cuscino(s * 0.082, 0.055, 0.03, 0.075, 0.12, 0.15, scala(N, 0.95), n=(1, 2, 2), tondo=0.6)
        D.palla(s * 0.034, 0.382, -0.108, 0.018, 0.014, 0.014, (0.55, 0.6, 0.2), 6, 4)
        D.palla(s * 0.034, 0.382, -0.118, 0.005, 0.011, 0.006, SCURO, 4, 3)
    D.palla(0, 0.35, -0.134, 0.009, 0.007, 0.006, ROSA, 5, 3)
    coda = [(0.02, 0.04, 0.13), (0.08, 0.03, 0.165), (0.13, 0.025, 0.11), (0.135, 0.022, 0.03), (0.105, 0.02, -0.05)]
    for i, (a, b) in enumerate(zip(coda, coda[1:])):
        B.tubo(a, b, 0.024, scala(N, 0.62 if i % 2 else 1.05), 5, r1=0.024)
    B.fai('colore_pelo', r, col, 3)
    D.fai('muso', r, col, 3)


def piccione():
    r, col = fk.root('piccione')
    P = Pezzo(331, 0.35, terra=False)
    grigio, scuro = (0.4, 0.42, 0.45), (0.2, 0.21, 0.24)
    P.anelli(giri([(0.075, 0.105, 0.03, 0.02), (0.045, 0.1, 0.052, 0.04), (-0.01, 0.1, 0.064, 0.058), (-0.055, 0.115, 0.054, 0.052), (-0.075, 0.15, 0.034, 0.034)], 7), lambda p: misto(grigio, (0.33, 0.25, 0.33), (-p.z - 0.02) * 14))
    P.anelli(giri([(-0.055, 0.155, 0.03, 0.028), (-0.07, 0.185, 0.034, 0.033), (-0.1, 0.193, 0.026, 0.026), (-0.115, 0.19, 0.012, 0.012)], 6), lambda p: (0.22, 0.31, 0.29) if p.y < 0.175 else (0.3, 0.32, 0.35))
    P.facce([(-0.008, 0.19, -0.112), (0.008, 0.19, -0.112), (0, 0.198, -0.112), (0, 0.182, -0.145)], [(0, 2, 3), (2, 1, 3), (1, 0, 3)], (0.5, 0.47, 0.42))
    P.asse(-0.032, 0.032, 0.094, 0.102, 0.06, 0.15, scuro, gira=(0.12, 0, 0), n=(1, 1, 1))
    for s in (-1, 1):
        P.cuscino(s * 0.055, 0.112, 0.015, 0.026, 0.075, 0.15, lambda p: scuro if p.z > 0.045 or 0.0 < p.z < 0.02 else (0.47, 0.49, 0.52), n=(1, 1, 4), tondo=0.35, gira=(0.12, s * 0.08, 0))
        P.palla(s * 0.026, 0.197, -0.093, 0.004, 0.006, 0.006, (0.6, 0.27, 0.1), 5, 3)
        P.tubo((s * 0.025, 0.06, -0.005), (s * 0.028, 0.004, -0.012), 0.005, (0.5, 0.25, 0.22), 3)
        P.asse(s * 0.028 - 0.014, s * 0.028 + 0.014, 0, 0.006, -0.038, 0.004, (0.5, 0.25, 0.22))
    P.fai('piccione', r, col, 3)


ASSETS = {'cane': cane, 'gatto': gatto, 'piccione': piccione}
