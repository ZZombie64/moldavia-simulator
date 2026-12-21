# I vestiti della gente: ogni funzione veste il corpo B (corpo.py) coi pezzi di anatomia.py. Lo slot «maglia» è il capo
# di sopra, «sotto» pantaloni o gonna: il loro colore lo sceglie il gioco, qui conta solo quanto è chiaro o scuro.
import math
from corpo import *
from anatomia import *


def colletto(B, col, slot=None, alto=0.03, off=0.012, aperto=0.16, punte=True):
    """il colletto della camicia: gira attorno al collo e scende a punta davanti"""
    n = 26
    A = [aperto + (TAU - 2 * aperto) * i / (n - 1) for i in range(n)]
    rs = []
    for a in A:
        p = lambda z, o: B.S(a, z, o)
        rs.append([p(1.262, 0.004), p(1.262 + alto, 0.012), p(1.262 + alto, 0.018), p(1.245, off + 0.014), p(1.24, off)])
    B.rings(rs, col, 'busto', slot)
    if punte:
        for sx in (-1, 1):
            w = lambda t: (sx * 0.10, sx * (0.55 - 0.42 * t)) if sx > 0 else (sx * (0.55 - 0.42 * t), sx * 0.10)
            B.plate(B.S, w, (1.262, 1.175), mul(col, 1.03), 'busto', slot, 4, 4, off + 0.014)


def camicia(B, slot='maglia', col=None, z0=0.72, off=0.004, bottoni=(0.9, 0.88, 0.82), **br):
    c = col or N
    B.shell(z0, 1.262, c, slot, off)
    B.sew(-0.07, 0.07, z0 + 0.02, 1.235, mul(c, 1.08), slot, off + 0.005, 2, 10)
    for i in range(6):
        B.button(0, z0 + 0.06 + (1.2 - z0 - 0.06) * i / 5, bottoni, off + 0.006, 0.0075)
    colletto(B, mul(c, 1.08), slot, off=off)
    braccia(B, slot, col, **br)


def maglione(B, slot='maglia', col=None, z0=0.70, disegno=None, collo='giro', off=0.012, **br):
    c = col or N
    B.shell(z0, 1.262, lambda a, z: mul(c, 1.0 + 0.05 * math.cos(a * 28)), slot, off, seg=36)
    # le coste in fondo e al collo
    ring = lambda z, o: [B.S(TAU * j / 40, z, o + 0.004 * (j % 2)) for j in range(40)]
    B.rings([ring(z0 - 0.01, 0.0), ring(z0 - 0.008, off - 0.002), ring(z0 + 0.045, off + 0.002), ring(z0 + 0.05, off - 0.008)], lambda i, j: mul(c, 0.95 if j % 2 else 0.74), 'busto', slot)
    up = 1.33 if collo == 'alto' else 1.272
    neck = lambda z, o: [B.S(TAU * j / 40, z, o + 0.0015 * (j % 2)) for j in range(40)]
    B.rings([neck(1.236, 0.004), neck(1.246, 0.013), neck(up, 0.010), neck(up + 0.004, 0.004), neck(up - 0.02, 0.0)], lambda i, j: mul(c, 0.98 if j % 2 else 0.78), 'collo' if collo == 'alto' else 'busto', slot)
    if disegno:      # i rombi fatti a mano, tutt'attorno al petto
        for i in range(18):
            a = TAU * i / 18
            for z, k in ((1.03, 1.0), (0.985, 0.55), (1.075, 0.55)):
                for d in ((0,) if k < 1 else (0,)):
                    p = B.S(a + (0 if k == 1 else TAU / 36), z, off + 0.002)
                    B.box(p, (0.017 * k, 0.004, 0.017 * k), disegno[i % len(disegno)] if k == 1 else disegno[0], 'busto', rot=(0, rad(45), -a))
    braccia(B, slot, col, off=0.006, **br)


def scollo(B, col, z0=0.98, off=0.014, w=0.36, cravatta=None, bottoni=True):
    """quello che si vede nello scollo a V della giacca: camicia e cravatta"""
    B.plate(B.S, lambda t: (-0.03 - w * t, 0.03 + w * t), (z0, 1.25), col, 'busto', None, 8, 8, off)
    colletto(B, mul(col, 1.03), off=off, alto=0.026)
    if cravatta:
        B.plate(B.S, lambda t: (-0.05 - 0.05 * (1 - t) * (t < 0.95), 0.05 + 0.05 * (1 - t) * (t < 0.95)), (z0 - 0.01, 1.215), lambda u, v: mul(cravatta, 1.25 if int(v * 14 + u * 2) % 3 == 0 else 1), 'busto', None, 2, 10, off + 0.008)
        x, y, z = B.S(0, 1.222, off + 0.012)
        B.ell((x, y, z), (0.02, 0.012, 0.017), mul(cravatta, 0.9), 'busto', seg=8, n=6, p=3)
    elif bottoni:
        for i in range(3):
            B.button(0, z0 + 0.06 + 0.07 * i, mul(col, 0.8), off + 0.002, 0.007)


def giacca(B, slot='maglia', col=None, z0=0.55, camicia=(0.9, 0.89, 0.84), cravatta=None, off=0.018, medaglie=None, tasche=True, bottoni=(0.14, 0.11, 0.09), w=0.36, zv=0.98, falda=0.022, **br):
    c = col or N
    B.shell(z0, 1.255, lambda a, z: mul(c, 0.86 if abs(a) < 0.12 and z < zv else 1), slot, off, flare=lambda z: falda * sstep(0.74, 0.58, z))
    scollo(B, camicia, zv, off + 0.003, w, cravatta)
    for sx in (-1, 1):
        # i revers, con la tacca
        for t0, t1, k in ((0.0, 0.66, 1.0), (0.70, 1.0, 0.9)):
            def u(t, t0=t0, t1=t1, k=k):
                q = t0 + (t1 - t0) * t
                a, b = 0.03 + w * q, 0.03 + w * q + (0.1 + 0.32 * q if t0 == 0 else 0.30) * k
                return (a, b) if sx > 0 else (-b, -a)
            B.plate(B.S, u, (zv + (1.25 - zv) * t0, zv + (1.25 - zv) * t1), mul(c, 0.8), 'busto', slot, 3, 6, off + 0.012)
        if tasche:
            a = sx * 0.95
            fl = lambda a_, z, o: (lambda p: (p[0], p[1], z))(B.S(a_, max(z, 0.63), o + falda * sstep(0.74, 0.58, z)))
            B.plate(fl, (a - 0.3, a + 0.3), (0.70, 0.735), mul(c, 0.78), 'busto', slot, 4, 2, off + 0.01)
    B.sew(-1.05, -0.65, 1.045, 1.06, mul(c, 0.75), slot, off + 0.006, 3, 1)      # il taschino
    for i in range(2 if zv > 0.9 else 1):
        B.button(0.02, zv - 0.05 - 0.09 * i, bottoni, off + 0.006, 0.013)
    if medaglie:
        for i, m in enumerate(medaglie):
            a = -1.0 + 0.17 * i
            x, y, z = B.S(a, 1.09, off + 0.006)
            B.box((x, y, z), (0.012, 0.004, 0.016), m, 'busto', rot=(0, 0, -a))
            x, y, z = B.S(a, 1.06, off + 0.008)
            B.ell((x, y, z), (0.013, 0.005, 0.013), (0.86, 0.68, 0.28), 'busto', seg=8, n=5, rot=(0, 0, -a))
    braccia(B, slot, col, off=0.012, **br)
    for sx in (-1, 1):       # il polsino della camicia spunta dalla manica
        B.tube([(sx * WRX, 0.018, WR + 0.01), (sx * WRX, 0.018, WR - 0.02), (sx * WRX, 0.018, WR - 0.018)], [0.046, 0.044, 0.03], camicia, 'avambraccio', seg=12)


def cardigan(B, slot='maglia', col=None, z0=0.64, camicetta=(0.93, 0.9, 0.84), bottoni=(0.85, 0.8, 0.66), spilla=None, off=0.014, tasche=True, falda=0.012, **br):
    c = col or N
    B.shell(z0, 1.255, lambda a, z: mul(c, 1.0 + 0.045 * math.cos(a * 24)), slot, off, seg=36, flare=lambda z: falda * sstep(0.74, 0.6, z))
    scollo(B, camicetta, 1.08, off + 0.003, 0.30)
    B.sew(-0.085, 0.085, z0 + 0.02, 1.085, mul(c, 0.8), slot, off + 0.006, 2, 12)
    for sx in (-1, 1):
        B.plate(B.S, lambda t: tuple(sorted((sx * (0.03 + 0.3 * t), sx * (0.14 + 0.3 * t)))), (1.08, 1.245), mul(c, 0.8), 'busto', slot, 2, 6, off + 0.009)
        if tasche:
            B.sew(sx * 0.75 - 0.26, sx * 0.75 + 0.26, 0.70, 0.80, mul(c, 0.88), slot, off + 0.01, 4, 3)
            B.sew(sx * 0.75 - 0.27, sx * 0.75 + 0.27, 0.79, 0.81, mul(c, 0.72), slot, off + 0.014, 4, 1)
    for i in range(5):
        B.button(0.0, z0 + 0.06 + (1.05 - z0 - 0.06) * i / 4, bottoni, off + 0.008, 0.0125)
    if spilla:
        a = -0.75
        x, y, z = B.S(a, 1.13, off + 0.006)
        for k in range(6):
            B.ell((x + 0.012 * math.cos(TAU * k / 6), y, z + 0.012 * math.sin(TAU * k / 6)), (0.008, 0.005, 0.008), spilla, 'busto', seg=6, n=4)
        B.ell((x, y + 0.003, z), (0.008, 0.006, 0.008), (0.75, 0.15, 0.2), 'busto', seg=7, n=4)
    braccia(B, slot, col, off=0.008, **br)


def abito(B, z0=0.30, slot='maglia', col=None, fiori=None, corte=True, collettino=WHITE, cinta=True, largo=0.06, off=0.008):
    """vestito intero di stoffa stampata"""
    c = col or N
    B.shell(0.74, 1.255, c, slot, off)
    F = gonna(B, z0, slot, col, largo=largo, off=off)
    if collettino:
        colletto(B, collettino, off=off, alto=0.012, aperto=0.12)
        for i in range(3):
            B.button(0, 1.14 - 0.06 * i, collettino, off + 0.002, 0.009)
    if cinta:
        fascia(B, 0.80, 0.016, mul(c, 0.7), off + 0.01, slot=slot)
    if fiori:
        stampa(B, F, z0 + 0.04, 0.74, fiori, 44)
        stampa(B, lambda a, z, o: B.S(a, z, off + o), 0.86, 1.2, fiori, 24)
    braccia(B, slot, col, corte=corte)
    return F


def stampa(B, F, z0, z1, cols, n):
    """fiorellini stampati su una superficie"""
    for i in range(n):
        a, z = TAU * ((i * 0.7549) % 1), z0 + (z1 - z0) * ((i * 0.5698 + 0.31) % 1)
        x, y, zz = F(a, z, 0.0012)
        for k in range(4):
            t = TAU * k / 4 + i
            q = F(a + 0.052 * math.cos(t), z + 0.0105 * math.sin(t), 0.0012)
            B.ell(q, (0.0085, 0.0085, 0.0085), cols[i % len(cols)], 'busto', seg=5, n=3)
        B.ell((x, y, zz), (0.0085, 0.0085, 0.0085), (0.95, 0.85, 0.4), 'busto', seg=5, n=3)


def grembiule(B, F, col, z0=0.36, pettorina=True, unto=None, fiori=None, tasca=True, off=0.026):
    """F: la superficie su cui cade (la gonna, o le gambe dei pantaloni)"""
    B.plate(F, lambda t: (-0.95 + 0.12 * (1 - t), 0.95 - 0.12 * (1 - t)), (z0, 0.79), lambda u, v: mul(col, 0.97 + 0.05 * math.sin(u * 22)), 'busto', None, 14, 9, off)
    if pettorina:
        B.plate(B.S, lambda t: (-0.62 + 0.12 * t, 0.62 - 0.12 * t), (0.78, 1.13), col, 'busto', None, 8, 8, off + 0.012)
        for sx in (-1, 1):
            B.tube([B.S(sx * 0.48, 1.12, off + 0.014), B.S(sx * 0.75, 1.2, off + 0.012), B.S(sx * 1.5, 1.245, off + 0.012), B.S(sx * 2.6, 1.25, off + 0.012)], 0.009, mul(col, 0.92), 'busto', seg=6)
    fascia(B, 0.80, 0.013, mul(col, 0.86), off + 0.018)
    for sx in (-1, 1):       # il fiocco dietro
        x, y, z = B.S(math.pi, 0.8, off + 0.03)
        B.ell((x + sx * 0.035, y, z), (0.036, 0.012, 0.02), col, 'busto', seg=8, n=6, rot=(0, sx * 0.3, 0))
        B.tube([(x, y, z), (x + sx * 0.03, y - 0.008, z - 0.07), (x + sx * 0.04, y - 0.004, z - 0.15)], [0.008, 0.013, 0.01], col, 'busto', seg=6, flat=0.4)
    if tasca:
        B.plate(F, (-0.4, 0.4), (0.58, 0.68), mul(col, 0.9), 'busto', None, 6, 3, off + 0.01)
        B.plate(F, (-0.41, 0.41), (0.675, 0.69), mul(col, 0.78), 'busto', None, 6, 1, off + 0.013)
    if fiori:
        stampa(B, lambda a, z, o: F(math.atan2(math.sin(a), 1.6 + math.cos(a)), z, off + o), z0 + 0.03, 0.76, fiori, 26)
    for i in range(unto and 16 or 0):
        a, z = (((i * 0.7549) % 1) - 0.5) * 1.5, z0 + 0.05 + (1.05 - z0) * ((i * 0.5698 + 0.2) % 1)
        S = F if z < 0.77 else B.S
        if z > 0.77 and abs(a) > 0.45:
            continue
        r = 0.01 + 0.022 * ((i * 0.77) % 1)
        B.plate(S, lambda t: (a - r * 5 * math.sin(math.pi * (0.12 + 0.76 * t)), a + r * 5 * math.sin(math.pi * (0.12 + 0.76 * t))), (z - r, z + r), unto[i % len(unto)], 'busto', None, 3, 4, (off if z < 0.77 else off + 0.012) + 0.0022, off)


def cappotto(B, slot='maglia', col=None, z0=0.36, off=0.024, bottoni=(0.13, 0.1, 0.08), collo=None, cinta=None, sciarpa=None, doppio=False, **br):
    """il cappotto lungo: le falde seguono le gambe"""
    c = col or N
    B.shell(0.74, 1.258, lambda a, z: mul(c, 0.86 if abs(a) < 0.07 else 1), slot, off)
    F = gonna(B, z0, slot, col, largo=0.035, pieghe=0.005, off=off - 0.002)
    B.plate(F, (-0.05, 0.05), (z0 + 0.01, 0.78), mul(c, 0.8), 'busto', slot, 2, 9, 0.006)
    colletto(B, collo or mul(c, 0.82), None if collo else slot, alto=0.045, off=off + 0.006, aperto=0.2, punte=False)
    for sx in (-1, 1):
        B.plate(B.S, lambda t: tuple(sorted((sx * (0.03 + 0.24 * t), sx * (0.2 + 0.42 * t)))), (1.02, 1.235), mul(collo or c, 0.84), 'busto', None if collo else slot, 4, 6, off + 0.012)
        B.plate(F, (sx * 0.95 - 0.28, sx * 0.95 + 0.28), (0.62, 0.66), mul(c, 0.78), 'busto', slot, 4, 2, 0.012)
    for i in range(5):
        z = 1.0 - 0.115 * i
        for a in ((-0.2, 0.2) if doppio else (0.07,)):
            p = B.S(a, z, off + 0.008) if z > 0.76 else F(a, z, 0.008)
            B.ell(p, (0.015, 0.008, 0.015), bottoni, 'busto', seg=8, n=5, rot=(0, 0, -a))
    if cinta:
        fascia(B, 0.80, 0.022, cinta if cinta != 'stoffa' else mul(c, 0.72), off + 0.012, (0.6, 0.55, 0.45), None if cinta != 'stoffa' else slot)
    if sciarpa:
        ring = lambda z, o: [B.S(TAU * j / 26, z, o + 0.004 * math.sin(j * 1.9)) for j in range(26)]
        B.rings([ring(1.235, 0.01), ring(1.24, 0.05), ring(1.275, 0.055), ring(1.305, 0.04), ring(1.31, 0.012)], lambda i, j: mul(sciarpa, 1.1 if (i + j) % 3 else 0.85), 'collo')
        B.plate(B.S, (0.12, 0.42), (0.98, 1.25), lambda u, v: mul(sciarpa, 1.2 if int(v * 9) % 3 == 0 else 0.95), 'busto', None, 3, 9, off + 0.026)
    braccia(B, slot, col, off=0.017, **br)
    return F


def giubbotto(B, slot='maglia', col=None, z0=0.71, off=0.022, kind='bomber', dentro=(0.85, 0.84, 0.8), righe=None, zip_=(0.72, 0.72, 0.74), aperto=False, **br):
    """bomber, pelle, tuta: corto in vita, con la cerniera"""
    c = col or N
    B.shell(z0, 1.255, c, slot, off + (0.006 if kind == 'bomber' else 0))
    ring = lambda z, o: [B.S(TAU * j / 40, z, o + 0.003 * (j % 2)) for j in range(40)]
    B.rings([ring(z0 - 0.02, 0.0), ring(z0 - 0.018, off - 0.006), ring(z0 + 0.03, off + 0.004), ring(z0 + 0.034, off - 0.01)], lambda i, j: mul(c, 0.86 if j % 2 else 0.66), 'busto', slot)
    if aperto:
        B.plate(B.S, lambda t: (-0.22 - 0.25 * t, 0.22 + 0.25 * t), (z0, 1.245), dentro, 'busto', None, 8, 10, off + 0.012)
        for sx in (-1, 1):
            B.plate(B.S, lambda t: tuple(sorted((sx * (0.2 + 0.25 * t), sx * (0.27 + 0.25 * t)))), (z0, 1.24), zip_, 'busto', None, 1, 10, off + 0.019)
    else:
        B.sew(-0.028, 0.028, z0, 1.24, zip_, None, off + 0.01, 1, 12)
        x, y, z = B.S(0, 1.17, off + 0.014)
        B.box((x, y, z - 0.012), (0.006, 0.004, 0.014), mul(zip_, 1.15), 'busto')
    if kind == 'pelle':
        for sx in (-1, 1):
            B.plate(B.S, lambda t: tuple(sorted((sx * (0.14 + 0.25 * t), sx * (0.42 + 0.35 * t)))), (1.06, 1.24), mul(c, 1.25), 'busto', slot, 3, 5, off + 0.014)
            B.sew(sx * 0.8 - 0.22, sx * 0.8 + 0.22, 0.86, 0.872, zip_, None, off + 0.006, 4, 1)
        colletto(B, mul(c, 1.15), slot, alto=0.035, off=off + 0.008, punte=False, aperto=0.3)
    else:
        B.rings([ring(1.24, 0.006), ring(1.25, 0.02), ring(1.30, 0.016), ring(1.303, 0.006)], lambda i, j: mul(c, 0.9 if j % 2 else 0.7), 'collo', slot)
        for sx in (-1, 1):
            B.plate(B.S, tuple(sorted((sx * 0.72, sx * 0.84))), (0.80, 0.90), mul(c, 0.68), 'busto', slot, 2, 4, off + 0.012)
    braccia(B, slot, col, off=0.018, **br)
    for i, r in enumerate(righe or ()):      # le righe della tuta sulle maniche
        for sx in (-1, 1):
            path = [(SHX - 0.02, 1.15), (0.292, 1.06), (0.311, 0.99), (ELX, EL), (0.334, 0.86), (0.34, 0.77), (WRX, WR + 0.04)]
            rr = [0.096, 0.084, 0.082, 0.077, 0.076, 0.068, 0.064]
            d = (i - (len(righe) - 1) / 2) * 0.026
            B.tube([(sx * (x + q * 0.98), d, z) for (x, z), q in zip(path, rr)], 0.0085, r, 'braccio', seg=5, flat=0.6)


def felpa(B, slot='maglia', col=None, off=0.02, z0=0.69, laccetti=(0.92, 0.91, 0.87), **br):
    c = col or N
    B.shell(z0, 1.255, c, slot, off)
    ring = lambda z, o: [B.S(TAU * j / 40, z, o + 0.003 * (j % 2)) for j in range(40)]
    B.rings([ring(z0 - 0.02, 0.0), ring(z0 - 0.018, off - 0.006), ring(z0 + 0.03, off + 0.002), ring(z0 + 0.034, off - 0.01)], lambda i, j: mul(c, 0.86 if j % 2 else 0.7), 'busto', slot)
    B.plate(B.S, lambda t: (-0.72 + 0.26 * t ** 2, 0.72 - 0.26 * t ** 2), (0.76, 0.92), mul(c, 0.86), 'busto', slot, 8, 5, off + 0.012)
    # il cappuccio buttato dietro le spalle
    B.tube([B.S(a, 1.235 + 0.02 * max(0, -math.cos(a)), 0.035 + 0.02 * max(0, -math.cos(a))) for a in [rad(18 + 324 * i / 16) for i in range(17)]],
           [0.018] + [0.024 + 0.022 * math.sin(math.pi * i / 16) for i in range(1, 16)] + [0.018], mul(c, 0.9), 'busto', slot, seg=9)
    B.ell((0, -0.135, 1.185), (0.13, 0.055, 0.075), mul(c, 0.82), 'busto', slot, seg=14, n=8, rot=(0.25, 0, 0))
    for sx in (-1, 1):
        B.tube([B.S(sx * 0.3, 1.215, off + 0.012), B.S(sx * 0.33, 1.13, off + 0.01), B.S(sx * 0.3, 1.05, off + 0.009)], 0.0052, laccetti, 'busto', seg=5)
        x, y, z = B.S(sx * 0.3, 1.045, off + 0.009)
        B.ell((x, y, z), (0.008, 0.008, 0.012), mul(laccetti, 0.8), 'busto', seg=6, n=5)
    braccia(B, slot, col, off=0.014, **br)


def fufaika(B, slot='maglia', col=None, z0=0.56, off=0.034):
    """la giacca imbottita, a righe cucite"""
    c = col or N
    puff = lambda a: 0.007 * abs(math.sin(a * 11))
    zs = [z0 + (1.25 - z0) * i / 18 for i in range(19)]
    rs = [[B.S(TAU * j / 66, z0 + 0.04, 0.0) for j in range(66)]]
    for z in zs:
        rs.append([(lambda p: (p[0], p[1], z))(B.S(TAU * j / 66, max(z, 0.62), off - 0.008 + puff(TAU * j / 66) * 2.2 + 0.012 * sstep(0.7, 0.56, z))) for j in range(66)])
    B.rings(rs, lambda i, j: mul(c, 0.72 if puff(TAU * j / 66) < 0.0025 else 1), 'busto', slot)
    B.sew(-0.06, 0.06, z0 + 0.04, 1.23, mul(c, 0.8), slot, off + 0.014, 2, 10)
    for i in range(5):
        B.button(0, 0.68 + 0.12 * i, (0.1, 0.1, 0.1), off + 0.016, 0.014)
    colletto(B, mul(c, 0.85), slot, alto=0.045, off=off + 0.004, punte=False, aperto=0.12)
    braccia(B, slot, col, off=0.024)
    for sx in (-1, 1):
        for i in range(6):
            z = 1.09 - 0.066 * i
            x = tab([(0.69, 0.34), (0.93, 0.325), (1.06, 0.292), (1.12, 0.272)], z)[0]
            r = tab([(0.69, 0.07), (0.86, 0.083), (0.93, 0.085), (1.06, 0.093), (1.12, 0.1)], z)[0]
            B.tube([(sx * x + (r) * math.cos(TAU * j / 14), r * math.sin(TAU * j / 14), z) for j in range(15)], 0.004, mul(c, 0.68), 'braccio', slot, seg=4, cap=(False, False))


def gilet(B, col, z0=0.70, off=0.016, bottoni=(0.85, 0.7, 0.3), slot=None):
    B.plate(B.S, (rad(24), rad(336)), (z0, 1.0), col, 'busto', slot, 34, 7, off)
    for sx in (-1, 1):
        B.plate(B.S, lambda t: tuple(sorted((sx * (0.40 + 0.22 * t), sx * (1.25 - 0.15 * t)))), (0.99, 1.235), col, 'busto', slot, 6, 6, off)
        B.plate(B.S, lambda t: tuple(sorted((sx * 0.06, sx * 0.45))), (z0 - 0.02, 0.99), col, 'busto', slot, 4, 7, off)
    B.plate(B.S, lambda t: (rad(108), rad(252)), (0.99, 1.24), col, 'busto', slot, 14, 6, off)
    for i in range(4):
        B.button(0.1, 0.74 + 0.075 * i, bottoni, off + 0.006, 0.011)


def ricamo(B, cols, off=0.010):
    """il ricamo della camicia della festa: petto, collo e polsi"""
    for sx in (-1, 1):
        for i in range(9):
            z = 0.86 + 0.042 * i
            for k, a in enumerate((0.14, 0.235)):
                x, y, zz = B.S(sx * a, z + 0.02 * k, off)
                B.box((x, y, zz), (0.0125, 0.004, 0.0125), cols[(i + k) % len(cols)], 'busto', rot=(0, rad(45), -sx * a))
        B.tube([(sx * WRX + 0.0525 * math.cos(TAU * j / 12), 0.018 + 0.0525 * math.sin(TAU * j / 12), WR + 0.012) for j in range(13)], 0.007, cols[0], 'avambraccio', seg=5, cap=(False, False))


def prosop(B, off=0.03, sx=1):
    """l'asciugamano ricamato dei padrini, di traverso dalla spalla al fianco"""
    def band(f):
        return lambda t: tuple(sorted((sx * (1.15 - 2.0 * t + f - 0.2), sx * (1.15 - 2.0 * t + f + 0.2))))
    RED = (0.75, 0.13, 0.13)
    F = lambda a, z, o: B.S(a, z, o)
    def cloth(u, v):
        if u < 0.14 or u > 0.86:
            return RED
        return RED if (int(v * 26) % 6 == 0) else WHITE
    B.plate(F, band(0), (1.225, 0.72), cloth, 'busto', None, 7, 26, off)
    B.plate(F, lambda t: tuple(sorted((sx * 0.95, sx * (2.4 - 0.4 * t)))), (1.246, 1.19), WHITE, 'busto', None, 8, 3, off)
    x, y, z = B.S(-sx * 0.95, 0.73, off + 0.012)
    B.ell((x, y, z), (0.035, 0.02, 0.03), WHITE, 'busto', seg=10, n=6)
    for k, d in enumerate((-0.028, 0.028)):
        B.tube([(x, y, z), (x + d, y + 0.004, z - 0.09), (x + d * 1.4, y + 0.004, z - 0.19)], [0.02, 0.032, 0.034], WHITE, 'busto', seg=8, flat=0.3)
        B.tube([(x + d * 1.33, y + 0.004, z - 0.15), (x + d * 1.37, y + 0.004, z - 0.175)], 0.0352, RED, 'busto', seg=8, flat=0.34)


def spalline(B, col, bordo=None, off=0.03):
    for sx in (-1, 1):
        p = [(sx * 0.125, -0.012, 1.258), (sx * 0.19, -0.01, 1.246), (sx * 0.245, -0.006, 1.222)]
        B.tube([(x, y, z + off - 0.022) for x, y, z in p], [0.032, 0.036, 0.034], col, 'busto', seg=8, flat=0.28)
        if bordo:
            B.tube([(x, y, z + off - 0.013) for x, y, z in p], 0.007, bordo, 'busto', seg=5, flat=0.6)


def tracolla(B, col, off=0.03, sx=1):
    """una cinghia di traverso: dalla spalla sinistra al fianco destro (sx = 1)"""
    for front in (1, -1):
        pts = []
        for i in range(9):
            t = i / 8
            a = -sx * (1.0 - 2.15 * t)
            pts.append(B.S(a if front > 0 else math.pi - a, 1.235 - 0.5 * t, off))
        B.tube(pts, 0.013, col, 'busto', seg=6, flat=0.4)
