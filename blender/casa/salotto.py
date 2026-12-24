# Divani, letti, sedie, tavoli e mobili del soggiorno, vissuti (24 dicembre): erano scatole in codice (catalog/casa/).
# Coordinate del gioco: davanti +x, schiena −x, larghezza lungo z, origine a terra. Collisori, punti d'appoggio e colori
# restano nel catalogo; `colore_…` è ciò che cambia da una casa all'altra.
#   blender -b --factory-startup --python blender/casa/rifai.py -- salotto [id ...]
import math, random
from mathutils import Matrix, Vector
import povero as T
from povero import (Pezzo, fk, scala, misto, giro_xyz, scatola_cartone, mattone, N, N_S, N_C, LEGNO, LEGNO_S, LEGNO_C, GRIGIO, FERRO, FERRO_S,
                    RUGGINE, NERO, CARTONE, CARTA, SCOTCH, TELA, GOMMAPIUMA, CROMO)

TRUCIOLATO = (0.58, 0.46, 0.31)
FODERA = (0.68, 0.64, 0.54)

MISURE = {
    'divano': (-0.4, 0.4, 0, 0.95, -1.2, 1.2),
    'poltrona': (-0.42, 0.4, 0, 1.0, -0.42, 0.42),
    'letto': (-1, 1, 0, 1.1, -1.1, 1.1),
    'letto-singolo': (-1, 1, 0, 0.95, -0.45, 0.45),
    'sedia': (-0.2, 0.2, 0, 0.95, -0.2, 0.2),
    'tavolo-pranzo': (-0.5, 0.5, 0, 0.77, -0.8, 0.8),
    'tavolino': (-0.35, 0.35, 0, 0.47, -0.65, 0.65),
    'libreria': (-0.15, 0.17, 0, 1.9, -0.45, 0.45),
    'parete-attrezzata': (-0.25, 0.295, 0, 2.36, -1.6, 1.6),
    'pianoforte': (-0.3, 0.3, 0, 1.45, -0.75, 0.75),
    'macchina-cucire': (-0.275, 0.275, 0, 0.99, -0.5, 0.5),
    'radiogrammofono': (-0.2, 0.235, -0.012, 0.846, -0.5, 0.5),
}


def impiallaccio(P, F, piano, x, y, z, a, b):
    """l'impiallacciatura saltata: sotto si vede il truciolato"""
    F.strati(piano, (x, y, z), a, b, [(1.0, scala(TRUCIOLATO, 0.75)), (0.85, TRUCIOLATO)], 0.002, 9, 0.35)


def libri(P, x0, x1, y, z0, z1, alto, seme, sdraiati=True):
    """una fila di libri consumati, qualcuno storto, gli ultimi sdraiati"""
    r = random.Random(seme)
    cols = [(0.42, 0.17, 0.14), (0.2, 0.27, 0.36), (0.5, 0.43, 0.29), (0.27, 0.33, 0.23), (0.62, 0.57, 0.45), (0.3, 0.22, 0.17)]
    z = z0
    while z < z1 - 0.03:
        t = r.uniform(0.032, 0.062)
        if sdraiati and z > z1 - 0.24:
            for i in range(r.randint(2, 4)):
                P.asse(x0 + r.uniform(0, 0.02), x1, y + i * 0.036, y + 0.033 + i * 0.036, z + r.uniform(0, 0.02), min(z1, z + 0.2), r.choice(cols), gira=(0, r.uniform(-0.12, 0.12), 0))
            return
        h = alto * r.uniform(0.72, 1.0)
        P.asse(x0 + r.uniform(0, 0.03), x1 - r.uniform(0, 0.012), y, y + h, z, min(z1, z + t - 0.003), r.choice(cols), gira=(r.choice((0, 0, 0, 0.1)), 0, 0))
        z += t


# ============================================================ divano e poltrona
def divano():
    """divano letto: seduta sfondata a sinistra, un angolo dei braccioli che perde la gommapiuma, il copridivano
    all'uncinetto messo a coprire il peggio, due mattoni al posto di una gamba"""
    r, col = fk.root('divano')
    P, S, C, F = Pezzo(1, 0.7), Pezzo(2, 0.75), Pezzo(3, 0.5), Pezzo(4, 0.4)
    P.asse(-0.37, 0.36, 0.1, 0.2, -1.14, 1.14, LEGNO_S, n=(1, 1, 4))
    for x, z in ((0.3, -1.05), (-0.32, -1.05), (-0.32, 1.05)):
        P.asse(x - 0.03, x + 0.03, 0, 0.12, z - 0.03, z + 0.03, LEGNO_S)
    for h in (0, 0.066):
        mattone(P, 0.28, h, 1.0, 0.15 + h)
    # la fascia davanti, che si stacca
    S.asse(0.33, 0.37, 0.13, 0.36, -1.1, 1.1, N_S, n=(1, 1, 6), at=lambda p: p + Vector((0.012 * math.sin(p.z * 6), -0.02 * max(0, p.z - 0.6), 0)))

    def sfondo(p):  # la buca sta a sinistra di chi siede; davanti a destra (dove poggia la roba) resta piano
        d = max(0, 1 - math.hypot((p.x - 0.02) / 0.4, (p.z + 0.52) / 0.42))
        return p - Vector((0, (0.12 * d if p.y > 0.38 else 0), 0))
    for z0, z1 in ((-1.0, 0.0), (0.005, 1.0)):
        S.cuscino(0.07, 0.415, (z0 + z1) / 2, 0.64, 0.225, z1 - z0 + 0.03, N, n=(4, 2, 5), tondo=0.2, at=sfondo)
        for x in (0.385,):  # il cordoncino consumato
            S.filo((x - 0.01, 0.46, z0 + 0.07), (x - 0.01, 0.46, z1 - 0.07), 0.012, N_S, 0.02, 3)
    # schienale: due materassini a bottoni
    for z0, z1, t in ((-1.02, 0.0, 0.0), (0.0, 1.02, 0.02)):
        S.cuscino(-0.27, 0.7, (z0 + z1) / 2, 0.24, 0.5, z1 - z0 + 0.02, N, n=(2, 3, 5), tondo=0.2, gira=(t, 0, 0.13))
        for i in range(2):
            z = z0 + 0.3 + i * 0.42
            S.palla(-0.145, 0.72 + 0.02 * i, z, 0.012, 0.022, 0.022, N_S, 5, 3)
    # braccioli: imbottiti, col legno in cima graffiato dal gatto
    for s in (-1, 1):
        S.cuscino(-0.01, 0.4, s * 1.1, 0.74, 0.5, 0.2, N, n=(3, 3, 1), tondo=0.14, gira=(s * -0.02, 0, 0))
        P.asse(-0.3, 0.33, 0.635, 0.66, s * 1.1 - 0.075, s * 1.1 + 0.075, LEGNO, smusso=0.012, gira=(0, 0, -0.012))
    for i in range(5):
        F.nastro('x+', (0.372, 0.52 - i * 0.012, 1.04 + i * 0.03), (0.372, 0.3 - i * 0.02, 1.045 + i * 0.028), 0.01, FODERA)
    # la gommapiuma che esce
    P.cuscino(0.33, 0.5, -1.13, 0.12, 0.17, 0.12, GOMMAPIUMA, n=(2, 2, 2), tondo=0.6, gira=(0.3, 0.2, 0))
    F.strati('x+', (0.392, 0.36, -0.55), 0.13, 0.05, [(1, scala(FODERA, 0.7)), (0.8, GOMMAPIUMA)], 0.002, 9)
    # la toppa cucita e le macchie
    F.rett('x+', (0.375, 0.24, -0.2), 0.2, 0.14, (0.35, 0.33, 0.38), gira=0.12)
    F.macchia('y+', (0.2, 0.545, 0.78), 0.1, 0.12, (0.3, 0.22, 0.14), 9, 0.3)

    # il copridivano: scende dallo schienale, copre in mezzo e pende davanti di traverso
    def telo(v, u):
        z = -0.5 + v * 1.02 + 0.07 * (u - 0.5)
        if u < 0.12:
            return Vector((-0.33 + 0.16 * u / 0.12, 0.952, z))
        if u < 0.38:
            q = (u - 0.12) / 0.26
            return Vector((-0.158 + 0.052 * q, 0.93 - 0.37 * q, z))
        if u < 0.85:
            q = (u - 0.38) / 0.47
            p = Vector((-0.1 + 0.48 * q, 0.538 - 0.004 * math.sin(q * 3), z))
            d = max(0, 1 - math.hypot((p.x - 0.02) / 0.4, (p.z + 0.52) / 0.42))
            return p - Vector((0, 0.1 * d, 0))
        q = (u - 0.85) / 0.15
        return Vector((0.393 + 0.004 * math.sin(v * 17), 0.52 - q * (0.17 + 0.05 * math.sin(v * 5)), z))
    C.telo(telo, 10, 9, lambda v, u: N_C if (int(u * 9) + int(v * 10)) % 2 else scala(N, 0.92), quadri=True)
    # due cuscini diversi, uno schiacciato
    S.cuscino(-0.12, 0.67, 0.84, 0.11, 0.3, 0.36, N_C, n=(1, 3, 3), tondo=0.45, gira=(0.2, 0, 0.3))
    P.cuscino(-0.11, 0.63, -0.83, 0.1, 0.26, 0.34, (0.42, 0.36, 0.3), n=(1, 3, 3), tondo=0.45, gira=(-0.25, 0, 0.3))  # lascia libero il piano (0,53)
    P.fai('legno', r, col)
    S.fai('colore_stoffa', r, col, 0.9)
    C.fai('colore_copri', r, col, 0.9)
    F.fai('piatto_segni', r, col, 0)


def poltrona():
    """poltrona da pensionato: braccioli di legno, seduta scavata, il centrino unto dove poggia la testa, un libro sotto
    la gamba"""
    r, col = fk.root('poltrona')
    P, S, F = Pezzo(11, 0.7), Pezzo(12, 0.75), Pezzo(13, 0.4)
    for z in (-0.36, 0.36):
        P.asse(-0.38, -0.33, 0, 0.62, z - 0.025, z + 0.025, LEGNO, gira=(0, 0, 0.06))
        P.asse(0.31, 0.36, 0 if z < 0 else 0.045, 0.6, z - 0.025, z + 0.025, LEGNO, gira=(0, 0, -0.05))
        P.asse(-0.4, 0.4, 0.6, 0.64, z - 0.05, z + 0.05, scala(LEGNO, 1.1), smusso=0.012, gira=(0, 0, 0.02))
        P.asse(-0.34, 0.34, 0.2, 0.25, z - 0.015, z + 0.015, LEGNO_S)
    P.asse(0.27, 0.39, 0, 0.045, 0.27, 0.42, (0.42, 0.17, 0.14))  # il libro che pareggia
    P.asse(-0.34, 0.32, 0.2, 0.27, -0.34, 0.34, LEGNO_S)

    def buca(p):
        d = max(0, 1 - math.hypot((p.x - 0.05) / 0.33, p.z / 0.3))
        return p - Vector((0, 0.085 * d if p.y > 0.33 else 0, 0))
    S.cuscino(0.04, 0.37, 0, 0.7, 0.24, 0.66, N, n=(4, 2, 4), tondo=0.22, at=buca)
    S.cuscino(-0.27, 0.7, 0, 0.22, 0.62, 0.64, N, n=(2, 4, 4), tondo=0.2, gira=(0.015, 0, 0.16))
    S.filo((0.38, 0.4, -0.3), (0.38, 0.4, 0.3), 0.012, N_S, 0.03, 4)
    for z in (-0.12, 0.13):
        S.palla(-0.165, 0.72, z, 0.012, 0.022, 0.022, N_S, 5, 3)
    F.strati('x+', (0.395, 0.33, 0.14), 0.12, 0.055, [(1, scala(FODERA, 0.7)), (0.8, GOMMAPIUMA)], 0.002, 9)
    # la coperta sul bracciolo e il centrino
    P.telo(lambda u, v: Vector((-0.12 + 0.34 * v, 0.655 - 0.3 * max(0, abs(u - 0.4) - 0.18) / 0.6 * 1.6, 0.36 + (min(max(u, 0.22), 0.58) - 0.4) * 0.36 + 0.012 * math.sin(v * 12) * (abs(u - 0.4) > 0.2))), 6, 5, lambda u, v: ((0.3, 0.33, 0.28), (0.46, 0.4, 0.3), (0.36, 0.2, 0.17))[int(v * 5) % 3], doppio=True, quadri=True)
    F.telo(lambda u, v: Vector((-0.215 - 0.045 * u if u < 0.75 else -0.26 - 0.1 * (u - 0.75), 0.72 + 0.26 * u if u < 0.95 else 0.985, 0.2 - 0.4 * v)), 4, 3, lambda u, v: misto(TELA, (0.5, 0.42, 0.28), 0.8 * max(0, 1 - 3 * abs(v - 0.5))))
    P.fai('legno', r, col)
    S.fai('colore_stoffa', r, col, 0.9)
    F.fai('piatto_segni', r, col, 0)


# ============================================================ letti
def guanciale(P, x, y, z, sx, sz, alto, gira=0.0, c=FODERA):
    """cuscino coi segni della testa"""
    P.cuscino(x, y + alto / 2, z, sx, alto * 1.25, sz, lambda p: misto(c, (0.55, 0.47, 0.33), max(0, 1 - math.hypot((p.x - x) / 0.14, (p.z - z) / 0.16)) * 0.6), n=(3, 2, 4), tondo=0.38, gira=(0, gira, 0),
              at=lambda p: p - Vector((0, 0.045 * max(0, 1 - math.hypot((p.x - x) / (sx * 0.4), (p.z - z) / (sz * 0.35))) if p.y > y + alto * 0.5 else 0, 0)))


def coperta(C, x0, x1, hz, y, giu, seme=0.0):
    """la coperta da tingere: piano a quota y (sopra ci si appoggia quella di chi dorme), i bordi che pendono a pieghe"""
    def fn(u, v):
        x = x0 + (x1 - x0) * u
        s = (v - 0.5) * 2
        a = abs(s)
        if a <= 0.72:
            return Vector((x, y - 0.012 * (1 + math.sin(u * 9 + s * 4 + seme)) - 0.02 * max(0, a - 0.6) * 8, s / 0.72 * (hz - 0.02)))
        q = (a - 0.72) / 0.28
        lun = giu * (0.8 + 0.35 * math.sin(u * 4.4 + seme + (2 if s > 0 else 0)))
        return Vector((x, y - 0.03 - q * lun, math.copysign(hz - 0.012 + 0.012 * math.sin(u * 25 + seme) * q, s)))
    # u va verso +x, v verso +z: x × z guarda in giù, quindi si scambiano
    C.telo(lambda v, u: fn(u, v), 12, 8, lambda v, u: scala(N, 1.12) if int(u * 8) % 4 == 1 else (N_S if int(u * 8) == 6 else N), quadri=True)


def letto():
    """matrimoniale: due materassi diversi uno accanto all'altro, la testiera impiallacciata che si apre, una scatola
    sotto"""
    r, col = fk.root('letto')
    P, W, C, F = Pezzo(21, 0.6), Pezzo(22, 0.75), Pezzo(23, 0.55), Pezzo(24, 0.4)
    # testiera: tre pannelli, uno più basso; pediera di una tavola
    for z0, z1, h in ((-1.1, -0.37, 1.06), (-0.36, 0.36, 1.1), (0.37, 1.1, 1.05)):
        W.asse(-1.0, -0.955, 0.2, h, z0, z1, N, n=(1, 2, 2), gira=(0.004, 0, 0.012))
    W.asse(-0.955, -0.935, 0.62, 0.67, -1.08, 1.08, N_S, n=(1, 1, 3))
    W.asse(0.95, 0.99, 0.12, 0.66, -1.08, 1.08, N, n=(1, 2, 4), storta=0.012)
    W.asse(0.94, 1.0, 0.64, 0.69, -1.1, 1.1, N_S, smusso=0.012)
    for s in (-1, 1):
        W.asse(-0.96, 0.96, 0.16, 0.38, s * 1.07 - 0.02, s * 1.07 + 0.02, N, n=(4, 1, 1), storta=0.008)
        for x in (-0.96, 0.95):
            W.asse(x - 0.035, x + 0.035, 0, 0.3, s * 1.06 - 0.035, s * 1.06 + 0.035, N_S)
    impiallaccio(P, F, 'x+', -0.948, 0.93, -0.55, 0.16, 0.1)
    impiallaccio(P, F, 'x+', 0.993, 0.27, 0.75, 0.2, 0.11)
    impiallaccio(P, F, 'x+', 0.993, 0.5, -0.95, 0.09, 0.13)
    # la rete, i materassi a righe con la buca in mezzo
    P.asse(-0.93, 0.93, 0.34, 0.38, -1.03, 1.03, FERRO_S)
    righe = lambda c: (lambda p: c if int((p.x + 2) / 0.12) % 2 else (0.42, 0.46, 0.52))
    for s, c in ((-1, FODERA), (1, (0.62, 0.52, 0.45))):
        P.cuscino(0, 0.49, s * 0.52, 1.9, 0.235, 1.05, righe(c), n=(8, 2, 3), tondo=0.07)
    # il lenzuolo ingrigito, tirato male, e la coperta
    P.telo(lambda v, u: Vector((-0.93 + 0.72 * u, 0.607 - 0.01 * math.sin(u * 14 + v * 7) - (0.09 * (abs(v - 0.5) - 0.46) / 0.04 if abs(v - 0.5) > 0.46 else 0), (v - 0.5) * 2.1)), 10, 5, lambda v, u: misto((0.67, 0.65, 0.57), (0.52, 0.47, 0.36), max(0, 1 - abs(v - 0.27) * 9) * (1 - u)))
    P.cuscino(-0.36, 0.635, 0, 0.17, 0.05, 2.04, (0.64, 0.62, 0.55), n=(1, 1, 6), tondo=0.2)  # il risvolto
    coperta(C, -0.42, 0.93, 1.06, 0.66, 0.24)
    guanciale(P, -0.68, 0.61, -0.5, 0.42, 0.66, 0.16, 0.08)
    guanciale(P, -0.66, 0.61, 0.52, 0.4, 0.62, 0.15, -0.14, (0.6, 0.55, 0.5))
    # una toppa sulla coperta, e la scatola delle scarpe d'inverno
    F.rett('y+', (0.42, 0.665, 0.55), 0.3, 0.24, (0.4, 0.33, 0.3), gira=0.2)
    scatola_cartone(P, F, 0.55, 0, 0.7, 0.5, 0.2, 0.55, 0.1)
    P.asse(-0.2, 0.5, 0, 0.14, -0.95, -0.5, (0.33, 0.24, 0.17), storta=0.01, smusso=0.015)  # la valigia
    P.fai('letto', r, col)
    W.fai('colore_legno', r, col)
    C.fai('colore_coperta', r, col, 0.9)
    F.fai('piatto_segni', r, col, 0)


def letto_singolo():
    """una piazza: testiera di listelli con uno che manca, il materasso a righe, la coperta tirata"""
    r, col = fk.root('letto-singolo')
    P, W, C, F = Pezzo(31, 0.6), Pezzo(32, 0.75), Pezzo(33, 0.55), Pezzo(34, 0.4)
    for z in (-0.42, 0.42):
        W.asse(-1.0, -0.94, 0, 0.93, z - 0.03, z + 0.03, N_S, n=(1, 2, 1), gira=(0, 0, 0.01))
        W.asse(0.93, 0.985, 0, 0.56, z - 0.03, z + 0.03, N_S)
        W.asse(-0.96, 0.95, 0.17, 0.36, z - 0.015, z + 0.015, N, n=(3, 1, 1), storta=0.008)
    for i, y in enumerate((0.52, 0.66, 0.8)):
        W.asse(-0.985, -0.955, y, y + 0.1, -0.41, 0.41, scala(N, 0.92 + 0.08 * i), gira=((0.0, 0.07, -0.01)[i], 0, 0))
    W.asse(0.945, 0.975, 0.2, 0.5, -0.41, 0.41, N, n=(1, 1, 2))
    impiallaccio(P, F, 'x+', 0.979, 0.33, -0.18, 0.13, 0.08)
    P.asse(-0.94, 0.92, 0.31, 0.35, -0.4, 0.4, FERRO_S)
    P.cuscino(0, 0.45, 0, 1.88, 0.21, 0.84, lambda p: FODERA if int((p.x + 2) / 0.12) % 2 else (0.42, 0.46, 0.52), n=(8, 2, 3), tondo=0.07)
    P.telo(lambda v, u: Vector((-0.92 + 0.66 * u, 0.558 - 0.008 * math.sin(u * 14 + v * 7) - (0.08 * (abs(v - 0.5) - 0.45) / 0.05 if abs(v - 0.5) > 0.45 else 0), (v - 0.5) * 0.85)), 8, 4, (0.66, 0.64, 0.56))
    P.cuscino(-0.31, 0.58, 0, 0.15, 0.04, 0.82, (0.63, 0.61, 0.54), n=(1, 1, 4), tondo=0.2)
    coperta(C, -0.36, 0.91, 0.43, 0.6, 0.2, 1.7)
    guanciale(P, -0.69, 0.555, 0.02, 0.4, 0.62, 0.14, 0.1)
    P.fai('letto', r, col)
    W.fai('colore_legno', r, col)
    C.fai('colore_coperta', r, col, 0.9)
    F.fai('piatto_segni', r, col, 0)


# ============================================================ sedia e tavoli
def sedia():
    """sedia da cucina: gambe che si aprono, un piolo legato col fil di ferro, il sedile sbeccato, lo schienale storto"""
    r, col = fk.root('sedia')
    P, W = Pezzo(41, 0.6), Pezzo(42, 0.8)
    W.asse(-0.19, 0.2, 0.435, 0.47, -0.195, 0.195, lambda p: misto(N, N_C, max(0, 1 - math.hypot(p.x - 0.02, p.z) * 5)), smusso=0.012, storta=0.006)
    W.asse(-0.165, 0.17, 0.39, 0.435, -0.165, 0.165, N_S)
    for x, z in ((0.155, -0.155), (0.155, 0.155)):
        W.asse(x - 0.018, x + 0.018, 0, 0.42, z - 0.018, z + 0.018, N, at=lambda p, z=z: p + Vector((0.026 * (1 - p.y / 0.42), 0, math.copysign(0.026, z) * (1 - p.y / 0.42))))
    for z in (-0.165, 0.165):  # gamba di dietro e montante in un pezzo solo
        W.asse(-0.172, -0.138, 0, 0.94, z - 0.017, z + 0.017, N, n=(1, 3, 1), at=lambda p, z=z: p + Vector((-0.028 * abs(p.y - 0.45) / 0.45, 0, math.copysign(0.016, z) * (1 - p.y / 0.94))))
    W.asse(-0.195, -0.172, 0.8, 0.915, -0.18, 0.18, N, n=(1, 1, 2), at=lambda p: p + Vector((-0.012 * (1 - (p.z / 0.18) ** 2), 0, 0)), gira=(0.02, 0, 0))
    W.asse(-0.185, -0.168, 0.62, 0.685, -0.17, 0.17, N_S, gira=(-0.075, 0, 0))
    W.asse(-0.15, 0.165, 0.2, 0.225, 0.148, 0.172, N_S)
    W.asse(-0.15, 0.165, 0.15, 0.175, -0.172, -0.148, N_S, gira=(0, 0, 0.06))
    W.asse(0.155, 0.178, 0.26, 0.285, -0.16, 0.16, N_S)
    P.tornio(0.168, 0.17, [(0.03, 0.255), (0.031, 0.295)], FERRO, 5, tappi=False)
    P.tubo((0.19, 0.29, 0.18), (0.2, 0.31, 0.2), 0.004, FERRO, 3)
    P.fai('filo', r, col)
    W.fai('colore_legno', r, col)


def tavolo_pranzo():
    """tavolo che si allunga (la fessura non chiude più), la tela cerata coi segni dei bicchieri, un cartoncino sotto la
    gamba corta"""
    r, col = fk.root('tavolo-pranzo')
    P, W, C, F = Pezzo(51, 0.6), Pezzo(52, 0.8), Pezzo(53, 0.4), Pezzo(54, 0.3)
    for z0, z1, dy in ((-0.785, -0.006, 0.0), (0.006, 0.785, -0.004)):
        W.asse(-0.485, 0.485, 0.725 + dy, 0.758 + dy, z0, z1, N, n=(1, 1, 2), storta=0.004)
    for z in (-0.68, 0.68):
        W.asse(-0.4, 0.4, 0.63, 0.725, z - 0.012, z + 0.012, N_S)
    for x in (-0.41, 0.41):
        W.asse(x - 0.012, x + 0.012, 0.63, 0.725, -0.68, 0.68, N_S)
    for i, (x, z) in enumerate(((-0.41, -0.7), (0.41, -0.7), (-0.41, 0.7), (0.41, 0.7))):
        W.asse(x - 0.035, x + 0.035, 0.014 if i == 3 else 0, 0.725, z - 0.035, z + 0.035, N, n=(1, 2, 1), at=lambda p, x=x, z=z: Vector((x + (p.x - x) * (0.65 + 0.35 * p.y / 0.72), p.y, z + (p.z - z) * (0.65 + 0.35 * p.y / 0.72))))
    P.asse(0.36, 0.46, 0, 0.014, 0.65, 0.76, CARTONE, gira=(0, 0.3, 0))

    def tela(v, u):
        x, z = -0.62 + 1.24 * u, -0.7 + 1.42 * v + 0.04 * (u - 0.5)
        if abs(x) > 0.492:
            q = abs(x) - 0.492
            return Vector((math.copysign(0.496 + 0.004 * math.sin(z * 22), x), 0.762 - q * (1.2 + 0.35 * math.sin(z * 4 + x)), z))
        return Vector((x, 0.767, z))
    C.telo(tela, 9, 8, lambda v, u: N_C if (int(u * 8) + int(v * 9)) % 2 else scala(N, 0.86), quadri=True)
    for x, z, a in ((0.2, 0.25, 0.045), (-0.17, -0.35, 0.05), (0.25, -0.42, 0.04)):  # cerchi di bicchiere
        F.macchia('y+', (x, 0.7685, z), a, a, (0.42, 0.3, 0.2), 8, 0.05)
        F.macchia('y+', (x, 0.7695, z), a * 0.8, a * 0.8, (0.62, 0.55, 0.42), 8, 0.05)
    F.macchia('y+', (-0.28, 0.7685, 0.3), 0.03, 0.05, (0.14, 0.1, 0.08), 7, 0.3)  # la bruciatura
    P.fai('spessore', r, col)
    W.fai('colore_legno', r, col)
    C.fai('colore_tovaglia', r, col, 0.9)
    F.fai('piatto_segni', r, col, 0)


def tavolino():
    """tavolino basso: ripiano di sotto coi giornali, l'impiallacciatura gonfia d'acqua, il centrino, una gamba col
    nastro"""
    r, col = fk.root('tavolino')
    P, W, F = Pezzo(61, 0.6), Pezzo(62, 0.8), Pezzo(63, 0.35)
    W.asse(-0.35, 0.35, 0.425, 0.462, -0.65, 0.65, lambda p: misto(N, N_S, max(0, math.sin(p.z * 6)) * 0.5), smusso=0.01)
    for i, (x, z) in enumerate(((-0.27, -0.55), (0.27, -0.55), (-0.27, 0.55), (0.27, 0.55))):
        W.asse(x - 0.026, x + 0.026, 0, 0.43, z - 0.026, z + 0.026, N_S, at=lambda p, x=x, z=z: Vector((x + (p.x - x) * (0.6 + p.y) + math.copysign(0.03, x) * (0.43 - p.y), p.y, z + (p.z - z) * (0.6 + p.y) + math.copysign(0.05, z) * (0.43 - p.y))))
    P.tornio(0.283, 0.57, [(0.034, 0.17), (0.036, 0.27)], SCOTCH, 5, tappi=False)
    W.asse(-0.24, 0.24, 0.17, 0.19, -0.5, 0.5, N_S, gira=(0.02, 0, 0))
    for i, (z, a, c) in enumerate(((-0.18, 0.1, CARTA), (-0.15, -0.12, (0.6, 0.57, 0.5)), (0.25, 0.2, (0.42, 0.22, 0.18)))):
        P.asse(-0.15, 0.13, 0.19 + (i % 2) * 0.02, 0.21 + (i % 2) * 0.02, z - 0.17, z + 0.17, c, gira=(0.02, a, 0))
    F.telo(lambda v, u: Vector(((u - 0.5) * 0.42 * (1 - 0.12 * abs(math.sin(v * 9))), 0.4665, (v - 0.5) * 0.52 * (1 - 0.1 * abs(math.sin(u * 9))))), 6, 5, lambda v, u: TELA if (int(u * 5) + int(v * 6)) % 2 else scala(TELA, 0.82), quadri=True)
    F.strati('y+', (0.2, 0.464, 0.47), 0.13, 0.1, [(1.0, scala(TRUCIOLATO, 0.6)), (0.8, TRUCIOLATO)], 0.0015, 9)
    for x, z in ((-0.2, -0.42), (0.13, -0.5)):
        F.macchia('y+', (x, 0.4645, z), 0.045, 0.045, (0.7, 0.62, 0.48), 8, 0.05)
        F.macchia('y+', (x, 0.4655, z), 0.034, 0.034, (0.4, 0.28, 0.17), 8, 0.05)
    P.fai('roba', r, col)
    W.fai('colore_legno', r, col)
    F.fai('piatto_segni', r, col, 0)


# ============================================================ mobili grandi
def libreria():
    """libreria di truciolato coi ripiani che cedono sotto le opere complete; quattro modi di riempirla (a, b, c, d)"""
    for n, (v, r, col) in enumerate(T.radici('libreria', 'abcd')):
        P, W, F = Pezzo(71 + n, 0.55), Pezzo(75 + n, 0.75), Pezzo(79 + n, 0.35)
        rnd = random.Random(80 + n)
        for s in (-1, 1):
            W.asse(-0.15, 0.15, 0, 1.88, s * 0.435 - 0.013, s * 0.435 + 0.013, N, n=(1, 3, 1), gira=(0, 0, 0.002 * s))
        W.asse(-0.15, 0.155, 1.862, 1.89, -0.45, 0.45, N_S, n=(1, 1, 2), storta=0.004)
        W.asse(-0.15, -0.14, 0.05, 1.87, -0.43, 0.43, N_S, n=(1, 3, 2))
        W.asse(0.1, 0.13, 0, 0.09, -0.42, 0.42, N_S)
        for s in range(4):
            y = 0.1 + s * 0.45
            cede = 0.02 + 0.012 * ((s + n) % 3)
            W.asse(-0.14, 0.14, y - 0.022, y, -0.425, 0.425, N, n=(1, 1, 4), at=lambda p, cede=cede: p - Vector((0, cede * (1 - (p.z / 0.425) ** 2), 0)))
            meta = rnd.uniform(-0.05, 0.2)
            libri(P, -0.07, 0.145, y - 0.012, -0.41, 0.41 if (s + n) % 3 else meta, 0.3, n * 10 + s)
            if (s + n) % 3 == 0:  # dove mancano i libri, la roba
                z = meta + 0.12
                k = (s + n * 2) % 4
                if k == 0:
                    P.tornio(0.04, z, [(0.05, y - 0.01), (0.055, y + 0.12), (0.03, y + 0.16), (0.035, y + 0.18)], (0.4, 0.45, 0.4), 7)
                elif k == 1:
                    P.asse(-0.05, 0.1, y - 0.01, y + 0.1, z - 0.07, z + 0.1, (0.46, 0.35, 0.24), storta=0.008)
                elif k == 2:
                    P.asse(0.03, 0.045, y - 0.01, y + 0.17, z - 0.06, z + 0.06, LEGNO_S, gira=(0, 0, 0.15))
                    F.rett('x+', (0.055, y + 0.08, z), 0.09, 0.13, (0.55, 0.5, 0.42))
                else:
                    P.palla(0.04, y + 0.045, z, 0.05, 0.055, 0.05, (0.5, 0.3, 0.2), 6, 4)
        impiallaccio(P, F, 'x+', 0.137, 0.055, 0.2, 0.12, 0.025)
        # le strisce di carta dei quaderni che spuntano
        F.rett('x+', (0.158, 1.2, -0.1 + 0.07 * n), 0.07, 0.14, CARTA, gira=0.15)
        F.rett('x+', (0.168, 1.24, 0.18 - 0.05 * n), 0.05, 0.08, (0.62, 0.3, 0.24), gira=-0.1)
        P.fai('libri', r, col)
        W.fai('colore_legno', r, col)
        F.fai('piatto_segni', r, col, 0)


def parete_attrezzata():
    """la стенка: ogni casa ce l'ha uguale. Un'anta fuori dai cardini, un pomello che è un rocchetto, il servizio buono
    spaiato in mostra, scatole in cima"""
    r, col = fk.root('parete-attrezzata')
    P, W, F, V = Pezzo(91, 0.55), Pezzo(92, 0.7), Pezzo(93, 0.35), Pezzo(94, 0.2)
    # il basso: cassa, quattro ante, una che pende
    W.asse(-0.25, 0.225, 0.05, 0.775, -1.59, 1.59, N_S, n=(1, 1, 4))
    P.asse(-0.24, 0.2, 0, 0.05, -1.56, 1.56, LEGNO_S)
    W.asse(-0.25, 0.25, 0.775, 0.8, -1.6, 1.6, N, n=(1, 1, 6), storta=0.004)
    for i, (z0, z1) in enumerate(((-1.585, -0.81), (-0.79, -0.01), (0.01, 0.79), (0.81, 1.585))):
        g = (0.018 if i == 2 else 0.0, 0.05 if i == 0 else 0, 0)
        W.asse(0.225, 0.245, 0.07 - (0.012 if i == 2 else 0), 0.765 - (0.01 if i == 2 else 0), z0, z1, N, n=(1, 2, 2), gira=g)
    for i, z in enumerate((-1.2, -0.4, 0.4, 1.2)):
        if i == 1:
            P.asse(0.245, 0.29, 0.53, 0.56, z - 0.03, z + 0.03, LEGNO_C)
        else:
            P.palla(0.262, 0.55, z, 0.025, 0.025, 0.025, CROMO, 6, 4)
    impiallaccio(P, F, 'x+', 0.252, 0.14, 1.1, 0.22, 0.06)
    impiallaccio(P, F, 'x+', 0.252, 0.68, -0.72, 0.05, 0.08)
    # le due colonne
    for s in (-1, 1):
        a, b = sorted((s * 0.7, s * 1.6))
        W.asse(-0.25, 0.18, 0.8, 2.09, a, b, N_S, n=(1, 3, 1))
        m = s * 1.15
        for k in (-1, 1):
            z0, z1 = sorted((m + k * 0.006, m + k * 0.44))
            aperta = s > 0 and k < 0
            W.asse(0.18, 0.198, 0.815, 2.075, z0, z1, N, n=(1, 3, 1), gira=(0.006 if aperta else 0, 0.035 if aperta else 0, 0))
        P.palla(0.215, 1.45, m - 0.07 * s, 0.022, 0.024, 0.024, CROMO, 6, 4)
    P.filo((0.21, 1.5, -1.12), (0.21, 1.5, -1.19), 0.006, SCOTCH, 0.05, 3)  # la maniglia è uno spago
    F.rett('x+', (0.205, 1.72, 1.33), 0.2, 0.28, (0.52, 0.47, 0.4), gira=0.04)  # il calendario vecchio
    F.rett('x+', (0.207, 1.77, 1.33), 0.17, 0.13, (0.4, 0.46, 0.46), gira=0.04)
    impiallaccio(P, F, 'x+', 0.203, 0.9, -1.45, 0.1, 0.07)
    # i ripiani di mezzo (le quote dove si appoggia la roba: 0,84 · 1,49 · 2,1) e il fondo
    W.asse(-0.25, -0.24, 0.8, 2.09, -0.7, 0.7, N_S, n=(1, 1, 2))
    for y0, y1 in ((0.8, 0.84), (1.45, 1.49), (2.05, 2.1)):
        W.asse(-0.25, 0.15, y0, y1, -0.7, 0.7, N, n=(1, 1, 3))
    # il servizio buono: tazze spaiate, il vaso di cristallo, il samovarino di latta
    for i, (z, c) in enumerate(((-0.62, (0.7, 0.67, 0.6)), (0.02, (0.7, 0.67, 0.6)), (0.2, (0.45, 0.5, 0.52)), (0.38, (0.7, 0.67, 0.6)))):
        V.tornio(0.0, z, [(0.03, 1.49), (0.055, 1.5), (0.06, 1.555), (0.05, 1.55), (0.02, 1.51)], c, 7)
    V.tornio(-0.1, 0.45, [(0.045, 0.84), (0.05, 0.86), (0.04, 0.94), (0.06, 1.02), (0.045, 1.0)], (0.6, 0.64, 0.62), 7)
    # la scatola di latta dei bottoni: qui sopra (1,57) si appoggia la roba da rubare
    P.asse(-0.11, 0.11, 1.49, 1.57, -0.43, -0.17, (0.42, 0.2, 0.17), smusso=0.01)
    V.asse(-0.18, -0.165, 1.5, 1.8, -0.25, 0.05, (0.5, 0.45, 0.38), gira=(0, 0, 0.12))  # la foto delle nozze
    F.rett('x+', (-0.155, 1.65, -0.1), 0.24, 0.24, (0.62, 0.58, 0.5))
    F.macchia('x+', (-0.152, 1.63, -0.13), 0.04, 0.08, (0.2, 0.2, 0.2), 7, 0.1)
    F.macchia('x+', (-0.152, 1.62, -0.06), 0.045, 0.075, (0.72, 0.7, 0.64), 7, 0.1)
    # in cima libri, una scatola e la valigia
    libri(P, -0.2, 0.05, 2.1, -0.62, -0.05, 0.26, 3)
    scatola_cartone(P, F, -0.04, 2.1, -1.2, 0.34, 0.2, 0.6, 0.06)
    P.asse(-0.2, 0.12, 2.1, 2.26, 0.75, 1.4, (0.36, 0.26, 0.18), smusso=0.02, gira=(0, -0.05, 0))
    P.asse(0.12, 0.15, 2.16, 2.19, 1.02, 1.14, NERO)
    P.fai('roba', r, col)
    V.fai('servizio', r, col)
    W.fai('colore_legno', r, col)
    F.fai('piatto_segni', r, col, 0)


def pianoforte():
    """verticale scordato: tasti che mancano, un candeliere solo, lo spartito, il coperchio graffiato, una rotella via"""
    r, col = fk.root('pianoforte')
    P, W, F = Pezzo(101, 0.55), Pezzo(102, 0.7), Pezzo(103, 0.3)
    W.asse(-0.3, 0.02, 0.04, 1.2, -0.73, 0.73, N_S, n=(1, 3, 3))
    for s in (-1, 1):
        W.asse(-0.3, 0.05, 0, 1.22, s * 0.735 - 0.015, s * 0.735 + 0.015, N, n=(1, 2, 1))
        W.asse(0.03, 0.3, 0.64, 0.77, s * 0.7 - 0.03, s * 0.7 + 0.03, N, smusso=0.012)
        W.asse(0.23, 0.28, 0.03, 0.66, s * 0.69 - 0.025, s * 0.69 + 0.025, N, n=(1, 3, 1), at=lambda p: p + Vector((0.03 * math.sin(p.y * 4.5), 0, 0)))
        W.asse(0.0, 0.3, 0, 0.05, s * 0.69 - 0.04, s * 0.69 + 0.04, N_S)
    W.asse(-0.3, 0.075, 1.22, 1.25, -0.75, 0.75, N, n=(1, 1, 4), smusso=0.0, storta=0.004)
    W.asse(0.02, 0.05, 0.8, 1.2, -0.7, 0.7, N, n=(1, 1, 3), gira=(0, 0, 0.05))
    W.asse(0.02, 0.04, 0.12, 0.62, -0.68, 0.68, N, n=(1, 1, 3))
    W.asse(0.02, 0.29, 0.64, 0.7, -0.68, 0.68, N_S)
    # la tastiera: ingiallita, tre tasti non ci sono più, uno resta giù
    manca, giu = {5, 17, 18}, {11}
    w = 1.32 / 26
    for i in range(26):
        z = -0.66 + i * w
        if i in manca:
            continue
        h = 0.765 if i not in giu else 0.748
        P.asse(0.07, 0.275, 0.7, h, z + 0.002, z + w - 0.002, scala((0.7, 0.64, 0.5), 0.9 + 0.12 * ((i * 7) % 3) / 2))
    for i in range(25):
        if i % 7 in (2, 6) or i in (8, 17):
            continue
        z = -0.66 + (i + 1) * w
        P.asse(0.07, 0.19, 0.76, 0.785, z - 0.013, z + 0.013, NERO)
    P.asse(0.04, 0.075, 0.7, 0.8, -0.67, 0.67, (0.34, 0.12, 0.1))
    # leggio con lo spartito scollato, il candeliere, i pedali, il vaso coi fiori finti
    W.asse(0.045, 0.07, 0.93, 0.95, -0.32, 0.32, N_S)
    P.asse(0.06, 0.066, 0.95, 1.17, -0.17, 0.0, CARTA, gira=(0, 0, 0.14))
    P.asse(0.062, 0.068, 0.945, 1.16, 0.0, 0.16, scala(CARTA, 0.92), gira=(0.08, 0, 0.12))
    for i in range(4):
        F.rett('x+', (0.077, 1.12 - i * 0.045, -0.085), 0.13, 0.008, (0.25, 0.23, 0.22))
    P.giro([(0.045, 1.05, 0.52), (0.13, 1.03, 0.52), (0.15, 1.08, 0.52)], 0.012, (0.42, 0.34, 0.18), 5)
    P.post(0.15, 0.52, 1.08, 1.15, 0.018, (0.7, 0.66, 0.55), seg=6)
    for z in (-0.08, 0.06):
        P.asse(0.03, 0.17, 0.06, 0.075, z - 0.022, z + 0.022, (0.4, 0.33, 0.18), gira=(0, 0, -0.12))
    P.tornio(-0.12, 0.5, [(0.04, 1.25), (0.052, 1.3), (0.035, 1.38), (0.045, 1.4)], (0.5, 0.52, 0.48), 7)
    for i in range(4):
        a = i * 1.7
        t = Vector((-0.12 + 0.06 * math.cos(a), 1.42 + 0.01 * i, 0.5 + 0.07 * math.sin(a)))
        P.tubo((-0.12, 1.36, 0.5), t, 0.005, (0.3, 0.33, 0.2), 3)
        P.palla(*t, 0.022, 0.018, 0.022, ((0.55, 0.3, 0.3), (0.58, 0.5, 0.36))[i % 2], 5, 3)
    impiallaccio(P, F, 'x+', 0.042, 0.2, -0.4, 0.16, 0.06)
    F.nastro('x+', (0.053, 1.12, 0.3), (0.058, 0.88, 0.62), 0.012, (0.6, 0.5, 0.36))
    F.nastro('x+', (0.053, 1.05, 0.28), (0.058, 0.9, 0.45), 0.008, (0.6, 0.5, 0.36))
    P.fai('tasti', r, col)
    W.fai('colore_legno', r, col)
    F.fai('piatto_segni', r, col, 0)


def macchina_cucire():
    """macchina da cucire a pedale: la ghisa arrugginita, la ruota con la cinghia, la testa nera coi fregi mangiati, una
    pezza sotto l'ago"""
    r, col = fk.root('macchina-cucire')
    P, W, F = Pezzo(111, 0.6), Pezzo(112, 0.8), Pezzo(113, 0.35)
    ghisa = lambda p: misto((0.12, 0.12, 0.12), RUGGINE, max(0, 0.55 - p.y) * 0.9)
    W.asse(-0.275, 0.275, 0.712, 0.75, -0.5, 0.5, lambda p: misto(N, N_C, max(0, 0.6 - abs(p.z + 0.1))), smusso=0.01, storta=0.004)
    W.asse(-0.2, 0.24, 0.62, 0.712, -0.49, -0.3, N_S)
    P.palla(0.25, 0.665, -0.395, 0.018, 0.018, 0.018, (0.45, 0.37, 0.2), 5, 3)
    for z in (-0.4, 0.4):  # i fianchi di ghisa: due esse incrociate
        P.giro([(-0.23, 0.02, z), (-0.17, 0.12, z), (-0.05, 0.34, z), (0.09, 0.52, z), (0.18, 0.7, z)], 0.02, ghisa, 4)
        P.giro([(0.23, 0.02, z), (0.17, 0.12, z), (0.05, 0.34, z), (-0.09, 0.52, z), (-0.18, 0.7, z)], 0.02, ghisa, 4)
        P.asse(-0.25, 0.25, 0, 0.03, z - 0.022, z + 0.022, ghisa)
    P.asse(-0.02, 0.02, 0.32, 0.36, -0.4, 0.4, ghisa)
    P.asse(-0.1, 0.22, 0.09, 0.115, -0.24, 0.2, ghisa, gira=(0, 0, -0.17), n=(2, 1, 1))
    for i in range(4):
        P.asse(-0.07 + i * 0.075, -0.045 + i * 0.075, 0.113 - i * 0.012, 0.13 - i * 0.012, -0.21, 0.17, NERO)
    # la ruota, coi raggi, e la cinghia
    c = Vector((0.02, 0.33, 0.33))
    ring = [c + Vector((0.17 * math.cos(2 * math.pi * i / 10), 0.17 * math.sin(2 * math.pi * i / 10), 0)) for i in range(11)]
    P.giro(ring, 0.014, ghisa, 4, tappi=False)
    for i in range(3):
        a = i * math.pi / 3 + 0.3
        P.tubo(c - Vector((0.16 * math.cos(a), 0.16 * math.sin(a), 0)), c + Vector((0.16 * math.cos(a), 0.16 * math.sin(a), 0)), 0.009, ghisa, 3)
    for s in (-1, 1):
        P.tubo((0.02 + s * 0.165, 0.35, 0.345), (s * 0.05, 0.86, 0.47), 0.006, (0.33, 0.22, 0.13), 3)
    # la testa della macchina, che sta da un lato: in mezzo resta posto
    nero = (0.1, 0.1, 0.11)
    P.asse(-0.1, 0.1, 0.75, 0.785, 0.17, 0.48, nero, smusso=0.012)
    P.cuscino(0, 0.85, 0.42, 0.1, 0.2, 0.09, nero, n=(1, 2, 1), tondo=0.2)
    P.cuscino(0, 0.94, 0.3, 0.085, 0.085, 0.33, nero, n=(1, 1, 3), tondo=0.2)
    P.cuscino(0, 0.87, 0.18, 0.07, 0.15, 0.06, nero, n=(1, 1, 1), tondo=0.1)
    P.tubo((0, 0.81, 0.18), (0, 0.77, 0.18), 0.008, CROMO, 4)
    P.tubo((0, 0.9, 0.465), (0, 0.9, 0.495), 0.06, (0.4, 0.4, 0.38), 8)
    P.tornio(0, 0.36, [(0.018, 0.975), (0.018, 0.99)], (0.5, 0.2, 0.17), 6)
    for i, z in enumerate((0.24, 0.31, 0.37)):
        F.rett('x+', (0.046, 0.942, z), 0.04, 0.025, (0.6, 0.47, 0.2), gira=0.4 * (i - 1))
    # la pezza, il rocchetto, le forbici
    P.telo(lambda v, u: Vector((-0.13 + 0.38 * u if u < 0.95 else 0.27, 0.756 + 0.008 * math.sin(u * 8 + v * 5) if u < 0.95 else 0.72, 0.02 + 0.2 * v)), 3, 5, (0.44, 0.33, 0.35), doppio=True)
    P.tornio(-0.17, -0.38, [(0.022, 0.75), (0.014, 0.76), (0.014, 0.79), (0.022, 0.8)], (0.55, 0.2, 0.16), 6)
    F.strati('y+', (0.12, 0.7515, -0.33), 0.09, 0.07, [(1, scala(TRUCIOLATO, 0.6)), (0.8, TRUCIOLATO)], 0.0012, 8)
    P.fai('macchina', r, col)
    W.fai('colore_legno', r, col)
    F.fai('piatto_segni', r, col, 0)


def radiogrammofono():
    """la radiola: la tela dell'altoparlante sfondata, una manopola che è un tappo, il disco storto sul piatto"""
    r, col = fk.root('radiogrammofono')
    P, W, F, L = Pezzo(121, 0.5), Pezzo(122, 0.7), Pezzo(123, 0.3), Pezzo(124, 0)
    for x in (-0.12, 0.12):
        for z in (-0.4, 0.4):
            P.tubo((x, 0.36, z), (x * 1.45, -0.01, z * 1.12), 0.02, NERO, 5, r1=0.012)
    P.tornio(0.174, 0.448, [(0.022, 0.05), (0.024, 0.12)], SCOTCH, 5, tappi=False)
    W.asse(-0.2, 0.19, 0.345, 0.8, -0.5, 0.5, N, smusso=0.018, storta=0.004)
    W.asse(0.188, 0.2, 0.36, 0.385, -0.48, 0.48, N_S)
    P.asse(0.188, 0.2, 0.4, 0.76, -0.46, 0.08, lambda p: misto((0.55, 0.46, 0.31), (0.36, 0.28, 0.18), max(0, 1 - (p.y - 0.4) * 4)), n=(1, 2, 3))
    for i in range(5):
        P.asse(0.2, 0.208, 0.44 + i * 0.066, 0.452 + i * 0.066, -0.45, 0.07, LEGNO_S, gira=(0.09 if i == 2 else 0, 0, 0))
    F.strati('x+', (0.2015, 0.53, -0.3), 0.07, 0.09, [(1, (0.42, 0.33, 0.2)), (0.85, NERO)], 0.0015, 9)
    # la scala delle stazioni, fioca, e il vetro crepato
    L.rett('x+', (0.2, 0.66, 0.285), 0.34, 0.14, (0.72, 0.56, 0.3))
    for i in range(3):
        F.rett('x+', (0.2025, 0.62 + i * 0.04, 0.285), 0.3, 0.006, (0.24, 0.17, 0.1))
    F.rett('x+', (0.204, 0.66, 0.26), 0.009, 0.13, (0.6, 0.15, 0.1))
    F.nastro('x+', (0.2045, 0.72, 0.36), (0.2045, 0.6, 0.42), 0.005, (0.85, 0.8, 0.68))
    for z, c, q in ((0.16, (0.66, 0.62, 0.52), 0.034), (0.29, (0.66, 0.62, 0.52), 0.034), (0.42, (0.36, 0.2, 0.14), 0.024)):
        P.tubo((0.19, 0.48, z), (0.235, 0.48, z), q, c, 7, r1=q * 0.85)
    # sopra: il piatto col disco imbarcato e il braccetto; a destra resta posto
    P.tornio(0, 0, [(0.155, 0), (0.15, 0.012)], NERO, 12, at=Matrix.Translation((0, 0.806, -0.2)) @ Matrix.Rotation(0.03, 4, 'X'))
    P.tornio(0, -0.2, [(0.05, 0.818), (0.048, 0.824)], (0.55, 0.22, 0.17), 8)
    P.post(0, -0.2, 0.82, 0.84, 0.006, CROMO, seg=4)
    P.tornio(-0.12, 0.02, [(0.022, 0.8), (0.022, 0.835)], (0.5, 0.48, 0.42), 6)
    P.tubo((-0.12, 0.838, 0.02), (0.05, 0.834, -0.1), 0.008, (0.5, 0.48, 0.42), 4)
    impiallaccio(P, F, 'x+', 0.1925, 0.37, 0.42, 0.07, 0.022)
    P.fai('radiola', r, col)
    W.fai('colore_legno', r, col)
    F.fai('piatto_segni', r, col, 0)
    L.fai('luce_scala', r, col, 0)


ASSETS = {'divano': divano, 'poltrona': poltrona, 'letto': letto, 'letto-singolo': letto_singolo, 'sedia': sedia, 'tavolo-pranzo': tavolo_pranzo,
          'tavolino': tavolino, 'libreria': libreria, 'parete-attrezzata': parete_attrezzata, 'pianoforte': pianoforte,
          'macchina-cucire': macchina_cucire, 'radiogrammofono': radiogrammofono}
