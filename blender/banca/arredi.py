# L'arredo della banca di Navi (docs/colpo-banca.md): quello che riempie le stanze, tutto da mettere lungo le pareti.
# Coordinate del gioco, davanti +x. La roba a muro ha la schiena a x = 0; il resto l'origine a terra al centro.
# Nomi e facce inventati. Si lancia: arredi.run(cartella blender/, [id...]).
import math
import sputnik as S
from arredo import tube, line, ring, start, n_, TAU
from bottino import ball
import banca as B_
fk = B_.fk
gbox, gcyl, gcol = S.gbox, S.gcyl, S.gcol
from banca import STEEL, STEEL_L, STEEL_D, CHROME, IRON, BLACK, BRASS, GOLD, GOLD_L, WOOD, WOOD_L, WOOD_D, MARBLE, MARBLE_D, GREEN, CREAM, RED, YELLOW, BLUE, WHITE
LEATHER, LEATHER_L = (0.36, 0.12, 0.09), (0.46, 0.17, 0.12)
CLOTH = (0.45, 0.09, 0.1)
SACK, SACK_D = (0.7, 0.6, 0.42), (0.55, 0.46, 0.31)
FELT = (0.13, 0.36, 0.24)
NOTE = ((0.5, 0.62, 0.48), (0.66, 0.5, 0.42), (0.48, 0.52, 0.66))


def scritta(name, txt, size, r, col, c, x, y, z):
    S.text(name, txt, size, r, col, c, S.Matrix.Translation((x, y, z)) @ S.Matrix.Rotation(math.pi / 2, 4, 'Y'), 0.003)


def panca():
    """panca d'attesa imbottita coi bottoni, piedi di legno e braccioli d'ottone, 1,9 m"""
    r, col, P, _ = start('panca-banca', 300)
    gbox(P, -0.3, 0.27, 0.12, 0.3, -0.95, 0.95, WOOD, **n_)
    for x in (-0.24, 0.2):
        for z in (-0.86, 0, 0.86):
            gbox(P, x - 0.04, x + 0.04, 0, 0.13, z - 0.04, z + 0.04, WOOD_D, **n_)
    for i in range(3):
        z = -0.62 + i * 0.62
        gbox(P, -0.22, 0.29, 0.3, 0.46, z - 0.3, z + 0.3, LEATHER, taper=0.05, **n_)
        gbox(P, -0.17, 0.24, 0.45, 0.485, z - 0.25, z + 0.25, LEATHER_L, taper=0.08, **n_)
        gbox(P, -0.31, -0.17, 0.44, 0.95, z - 0.3, z + 0.3, LEATHER, rot=(0, 0, 0.08), **n_)
        for j in range(2):
            for k in (-1, 0, 1):
                ball(P, -0.175 - j * 0.014, 0.6 + j * 0.2, z + k * 0.17, 0.012, 0.018, 0.018, BRASS, 7, 4)
    gbox(P, -0.36, -0.24, 0.93, 0.99, -0.95, 0.95, WOOD, **n_)
    for z in (-0.94, 0.94):
        line(P, [(-0.27, 0.66, z), (0.12, 0.66, z), (0.24, 0.6, z), (0.24, 0.28, z)], 0.02, BRASS, 8, **n_)
    P.make('panca', r, col)
    gcol('col_panca', -0.34, 0.28, 0, 0.5, -0.95, 0.95, r, col)
    gcol('col_schienale', -0.36, -0.2, 0.5, 0.98, -0.95, 0.95, r, col)


def finestra():
    """finestra alta con l'inferriata, i vetri smerigliati accesi dal lampione di fuori e le tende di velluto; 1,7 × 2,7"""
    r, col, P, _ = start('finestra-banca', 310)
    L = fk.Part(311)
    gbox(P, 0, 0.09, 0.85, 0.93, -0.8, 0.8, MARBLE, **n_)
    gbox(P, 0, 0.05, 0.93, 3.3, -0.7, -0.6, WOOD_D, **n_)
    gbox(P, 0, 0.05, 0.93, 3.3, 0.6, 0.7, WOOD_D, **n_)
    gbox(P, 0, 0.05, 3.2, 3.32, -0.7, 0.7, WOOD_D, **n_)
    for y in (1.7, 2.5):
        gbox(P, 0, 0.04, y - 0.025, y + 0.025, -0.6, 0.6, WOOD_D, **n_)
    gbox(P, 0, 0.045, 0.93, 3.2, -0.03, 0.03, WOOD_D, **n_)
    for z in (-0.315, 0.315):
        for k, (y0, y1) in enumerate(((0.93, 1.68), (1.72, 2.48), (2.52, 3.2))):
            f = 0.36 + 0.07 * k
            gbox(L, 0.004, 0.01, y0, y1, z - 0.285, z + 0.285, (0.34 * f, 0.4 * f, 0.52 * f), **n_)
            gbox(L, 0.01, 0.012, y0 + (y1 - y0) * 0.55, y1 - 0.03, z - 0.25, z + 0.25, (0.62 * f, 0.56 * f, 0.42 * f), **n_)
    for i in range(7):
        tube(P, (0.055, 0.95, -0.54 + i * 0.18), (0.055, 3.2, -0.54 + i * 0.18), 0.009, IRON, 6, **n_)
    for y in (1.3, 2.1, 2.9):
        tube(P, (0.055, y, -0.6), (0.055, y, 0.6), 0.009, IRON, 6, **n_)
    tube(P, (0.13, 3.42, -1.02), (0.13, 3.42, 1.02), 0.02, BRASS, 8, **n_)
    for s in (-1, 1):
        ball(P, 0.13, 3.42, s * 1.04, 0.035, 0.035, 0.035, GOLD_L, 9, 6)
        for i in range(6):  # le pieghe, raccolte da un cordone a metà
            z0 = s * (0.62 + i * 0.075)
            z1 = s * (0.76 + i * 0.036)
            c = CLOTH if i % 2 else (0.36, 0.06, 0.08)
            tube(P, (0.12, 3.4, z0), (0.12, 1.75, z1), 0.045, c, 7, 0.032, **n_)
            tube(P, (0.12, 1.75, z1), (0.12, 0.5, s * (0.68 + i * 0.058)), 0.032, c, 7, 0.046, **n_)
        gbox(P, 0.06, 0.18, 1.71, 1.79, min(s * 0.72, s * 0.98), max(s * 0.72, s * 0.98), GOLD, **n_)
    P.make('finestra', r, col)
    L.make('luce_vetri', r, col)


def orologio():
    r, col, P, _ = start('orologio-banca', 320)
    L = fk.Part(321)
    tube(P, (0, 0, 0), (0.07, 0, 0), 0.36, WOOD_D, 28, **n_)
    ring(P, (0.07, 0, 0), 0.33, 0.024, BRASS, 'x', 28, 7, **n_)
    tube(L, (0.06, 0, 0), (0.078, 0, 0), 0.31, (0.93, 0.89, 0.76), 28, **n_)
    for i in range(12):
        a = TAU * i / 12
        w = 0.05 if i % 3 == 0 else 0.03
        tube(P, (0.081, math.cos(a) * 0.28, math.sin(a) * 0.28), (0.081, math.cos(a) * (0.28 - w), math.sin(a) * (0.28 - w)), 0.007 if i % 3 else 0.011, BLACK, 5, **n_)
    for a, l, w in ((2 * TAU / 12 + 0.36, 0.15, 0.011), (TAU * 0.75, 0.24, 0.008)):
        tube(P, (0.088, -math.cos(a) * 0.03, -math.sin(a) * 0.03), (0.088, math.cos(a) * l, math.sin(a) * l), w, BLACK, 5, w * 0.5, **n_)
    ball(P, 0.09, 0, 0, 0.01, 0.02, 0.02, BRASS, 9, 5)
    P.make('orologio', r, col)
    L.make('luce_quadrante', r, col)


def lampadario():
    """lampadario d'ottone a otto globi; origine al soffitto, scende di 1,1"""
    r, col, P, _ = start('lampadario-banca', 330)
    L = fk.Part(331)
    gcyl(P, 0, 0, -0.06, 0, 0.14, BRASS, seg=16, r1=0.09, **n_)
    tube(P, (0, -0.05, 0), (0, -0.8, 0), 0.018, BRASS, 8, **n_)
    for y, a, b in ((-0.45, 0.06, 0.06), (-0.78, 0.1, 0.07), (-0.95, 0.06, 0.06)):
        ball(P, 0, y, 0, a, b, a, GOLD, 12, 7)
    ring(P, (0, -0.72, 0), 0.5, 0.016, BRASS, 'y', 32, 6, **n_)
    for i in range(8):
        a = TAU * i / 8
        c, s = math.cos(a), math.sin(a)
        line(P, [(c * 0.05, -0.78, s * 0.05), (c * 0.25, -0.88, s * 0.25), (c * 0.45, -0.8, s * 0.45), (c * 0.52, -0.68, s * 0.52)], 0.013, BRASS, 6, **n_)
        gcyl(P, c * 0.52, s * 0.52, -0.7, -0.66, 0.05, GOLD, seg=10, **n_)
        ball(L, c * 0.52, -0.585, s * 0.52, 0.085, 0.085, 0.085, (1, 0.9, 0.68), 12, 8)
        line(P, [(0, -0.42, 0), (c * 0.25, -0.62, s * 0.25), (c * 0.5, -0.71, s * 0.5)], 0.005, GOLD_L, 4, **n_)
    P.make('lampadario', r, col)
    L.make('luce_globi', r, col)


def mobile_cassa():
    """mobiletto basso dietro gli sportelli: cassetti, raccoglitori, la contabanconote, la cassetta dei contanti"""
    r, col, P, rnd = start('mobile-cassa', 340)
    gbox(P, 0, 0.36, 0, 0.08, -0.98, 0.98, BLACK)
    gbox(P, 0, 0.38, 0.08, 0.84, -1, 1, WOOD)
    gbox(P, 0, 0.41, 0.84, 0.88, -1.01, 1.01, WOOD_L, **n_)
    for i in range(4):
        for j in range(3):
            z, y = -0.75 + i * 0.5, 0.2 + j * 0.24
            gbox(P, 0.38, 0.392, y - 0.105, y + 0.105, z - 0.235, z + 0.235, WOOD_L, **n_)
            gbox(P, 0.392, 0.41, y - 0.012, y + 0.012, z - 0.05, z + 0.05, BRASS, **n_)
    for i in range(9):  # raccoglitori
        c = (GREEN, BLUE, (0.5, 0.2, 0.15), IRON)[i % 4]
        z = -0.95 + i * 0.075
        gbox(P, 0.04, 0.32, 0.88, 1.2, z, z + 0.068, c, rot=(0.0 if i < 8 else 0.12, 0, 0), **n_)
        gbox(P, 0.32, 0.324, 1.02, 1.13, z + 0.012, z + 0.056, WHITE, **n_)
    gbox(P, 0.05, 0.35, 0.88, 1.06, -0.12, 0.2, CREAM, taper=0.12, **n_)      # la contabanconote
    gbox(P, 0.2, 0.36, 1.03, 1.12, -0.06, 0.14, IRON, rot=(0, 0, -0.5), **n_)
    for i in range(4):
        gbox(P, 0.33, 0.345, 0.93, 0.95, -0.06 + i * 0.05, -0.03 + i * 0.05, (RED, GREEN, STEEL_D, STEEL_D)[i], **n_)
    gbox(P, 0.06, 0.34, 0.88, 0.95, 0.34, 0.8, STEEL_D, **n_)                 # la cassetta aperta coi mazzetti
    for i in range(5):
        for k in range(rnd.randint(1, 3)):
            gbox(P, 0.1, 0.3, 0.945 + k * 0.022, 0.966 + k * 0.022, 0.36 + i * 0.087, 0.435 + i * 0.087, NOTE[i % 3], **n_)
            gbox(P, 0.185, 0.215, 0.946 + k * 0.022, 0.968 + k * 0.022, 0.358 + i * 0.087, 0.437 + i * 0.087, WHITE, **n_)
    P.make('mobile', r, col)
    gcol('col_mobile', 0, 0.4, 0, 1.0, -1, 1, r, col)


def sgabello_cassa():
    r, col, P, _ = start('sgabello-cassa', 350)
    gcyl(P, 0, 0, 0.62, 0.69, 0.18, LEATHER, seg=18, **n_)
    gcyl(P, 0, 0, 0.59, 0.625, 0.185, CHROME, seg=18, **n_)
    tube(P, (0, 0.06, 0), (0, 0.6, 0), 0.028, STEEL_L, 10, **n_)
    gcyl(P, 0, 0, 0, 0.05, 0.21, IRON, seg=18, r1=0.12, **n_)
    ring(P, (0, 0.28, 0), 0.15, 0.011, CHROME, 'y', 18, 6, **n_)
    for a in (0, TAU / 3, 2 * TAU / 3):
        tube(P, (0, 0.28, 0), (math.cos(a) * 0.15, 0.28, math.sin(a) * 0.15), 0.008, CHROME, 5, **n_)
    P.make('sgabello', r, col)


def insegne_sportelli():
    """la fascia con i sette numeri sopra il bancone, lunga 14 m, uno chiuso; origine al centro in basso"""
    r, col, P, _ = start('insegne-sportelli', 360)
    L = fk.Part(361)
    for i in range(7):
        z = 6 - i * 2
        shut = i in (2, 5)
        gbox(P, 0, 0.09, 0, 0.3, z - 0.42, z + 0.42, IRON, **n_)
        gbox(L, 0.09, 0.096, 0.03, 0.27, z - 0.39, z + 0.39, (0.42, 0.07, 0.05) if shut else (0.08, 0.32, 0.2), **n_)
        scritta(f'luce_n{i}', 'INCHIS' if shut else f'CASA {i + 1}', 0.17, r, col, (1, 0.72, 0.55) if shut else (0.85, 1, 0.86), 0.1, 0.09, z)
    P.make('fascia', r, col)
    L.make('luce_fascia', r, col)


def scaffale_archivio():
    """scaffalatura di ferro dell'archivio, 2 m, piena di faldoni e scatole"""
    r, col, P, rnd = start('scaffale-archivio', 370)
    for x in (0.03, 0.43):
        for z in (-0.98, 0, 0.98):
            gbox(P, x - 0.02, x + 0.02, 0, 2.45, z - 0.02, z + 0.02, STEEL_D, **n_)
    tones = ((0.5, 0.4, 0.26), (0.36, 0.42, 0.32), (0.55, 0.33, 0.22), (0.3, 0.34, 0.42), (0.62, 0.55, 0.4))
    for k in range(5):
        y = 0.12 + k * 0.48
        gbox(P, 0.01, 0.45, y - 0.025, y, -1, 1, STEEL, **n_)
        z = -0.94
        while z < 0.9:
            t = rnd.random()
            if t < 0.28 and z < 0.55:  # scatola di cartone con l'etichetta
                gbox(P, 0.05, 0.42, y, y + 0.3, z, z + 0.36, (0.62, 0.48, 0.3), **n_)
                gbox(P, 0.42, 0.424, y + 0.1, y + 0.2, z + 0.1, z + 0.26, WHITE, **n_)
                z += 0.39
            elif t < 0.36:
                z += 0.16
            else:
                w = rnd.uniform(0.06, 0.1)
                gbox(P, 0.08, 0.38, y, y + rnd.uniform(0.3, 0.36), z, z + w - 0.006, tones[rnd.randrange(5)], rot=(rnd.choice((0, 0, 0, 0.08)), 0, 0), **n_)
                gbox(P, 0.38, 0.384, y + 0.13, y + 0.21, z + 0.012, z + w - 0.018, WHITE, **n_)
                z += w
    P.make('scaffale', r, col)
    gcol('col_scaffale', 0, 0.45, 0, 2.45, -1, 1, r, col)


def scaffale_contanti():
    """lo scaffale blindato del caveau: mattoni di banconote, vaschette di monete, sacchetti legati; 2 m"""
    r, col, P, rnd = start('scaffale-contanti', 380)
    for x in (0.03, 0.47):
        for z in (-0.97, 0.97):
            gbox(P, x - 0.03, x + 0.03, 0, 2.1, z - 0.03, z + 0.03, STEEL_D, **n_)
    gbox(P, 0, 0.012, 0.1, 2.08, -0.97, 0.97, STEEL_D, **n_)
    for k in range(4):
        y = 0.16 + k * 0.52
        gbox(P, 0, 0.5, y - 0.035, y, -1, 1, STEEL, **n_)
        gbox(P, 0.49, 0.505, y - 0.035, y + 0.03, -1, 1, STEEL_L, **n_)
        for i in range(5):
            z = -0.78 + i * 0.39
            t = (i + k * 2) % 5
            if t in (0, 2, 3):
                for a in range(rnd.randint(2, 4)):
                    for b in (0, 1):
                        c = NOTE[(i + k) % 3]
                        gbox(P, 0.08, 0.44, y + a * 0.075, y + a * 0.075 + 0.07, z - 0.16 + b * 0.165, z - 0.005 + b * 0.165, c, **n_)
                        gbox(P, 0.23, 0.29, y + a * 0.075, y + a * 0.075 + 0.073, z - 0.162 + b * 0.165, z - 0.003 + b * 0.165, CREAM, **n_)
            elif t == 1:
                sacco(P, 0.26, y, z, 0.15, rnd)
            else:
                gbox(P, 0.08, 0.44, y, y + 0.08, z - 0.16, z + 0.16, IRON, **n_)
                for a in range(4):
                    for b in range(4):
                        gcyl(P, 0.13 + a * 0.085, z - 0.12 + b * 0.08, y + 0.03, y + 0.09 + 0.02 * ((a + b) % 3), 0.034, GOLD if (a + b) % 2 else STEEL_L, seg=10, **n_)
    P.make('scaffale', r, col)
    gcol('col_scaffale', 0, 0.5, 0, 2.1, -1, 1, r, col)


def sacco(P, x, y, z, s, rnd):
    """sacchetto di monete legato in cima"""
    ball(P, x, y + s * 0.85, z, s, s * 0.95, s, SACK, 12, 8)
    gcyl(P, x, z, y, y + s * 0.5, s * 0.8, SACK_D, seg=12, r1=s * 0.98, **n_)
    gcyl(P, x, z, y + s * 1.7, y + s * 1.95, s * 0.34, SACK, seg=9, r1=s * 0.2, **n_)
    gcyl(P, x, z, y + s * 1.92, y + s * 2.02, s * 0.23, RED, seg=9, **n_)
    gcyl(P, x, z, y + s * 2.0, y + s * 2.35, s * 0.2, SACK, seg=9, r1=s * 0.5, **n_)
    gbox(P, x + s * 0.9, x + s * 1.0, y + s * 0.6, y + s * 1.1, z - s * 0.3, z + s * 0.3, WHITE, **n_)


def sacchi_monete():
    r, col, P, rnd = start('sacchi-monete', 390)
    gbox(P, -0.4, 0.4, 0.1, 0.14, -0.6, 0.6, WOOD_L)
    for z in (-0.5, 0, 0.5):
        gbox(P, -0.4, 0.4, 0, 0.1, z - 0.05, z + 0.05, WOOD_D)
    for x, z, s in ((-0.17, -0.38, 0.2), (0.2, -0.36, 0.18), (-0.18, 0.04, 0.2), (0.2, 0.06, 0.2), (-0.16, 0.42, 0.19), (0.22, 0.4, 0.17)):
        sacco(P, x, 0.14, z, s, rnd)
    sacco(P, 0, 0.45, -0.17, 0.17, rnd)
    sacco(P, 0.02, 0.45, 0.24, 0.17, rnd)
    for i in range(14):
        a = i * 2.4
        gcyl(P, 0.44 + math.cos(a) * 0.08, 0.1 + math.sin(a) * 0.14, 0, 0.012, 0.022, GOLD if i % 2 else STEEL_L, seg=9, **n_)
    P.make('sacchi', r, col)
    gcol('col_sacchi', -0.4, 0.4, 0, 0.8, -0.6, 0.6, r, col)


def tavolo_cassette():
    """il tavolo dove si aprono le cassette: panno verde, lampada, una cassetta aperta coi gioielli"""
    r, col, P, _ = start('tavolo-cassette', 400)
    L = fk.Part(401)
    for x in (0.06, 0.6):
        for z in (-0.74, 0.74):
            gbox(P, x - 0.035, x + 0.035, 0, 0.74, z - 0.035, z + 0.035, WOOD_D, **n_)
    gbox(P, 0, 0.66, 0.68, 0.78, -0.82, 0.82, WOOD, **n_)
    gbox(P, 0.05, 0.61, 0.78, 0.786, -0.77, 0.77, FELT, **n_)
    gbox(P, 0.14, 0.52, 0.786, 0.8, -0.4, -0.14, STEEL_D, **n_)
    for a, b, c, d in ((0.14, 0.52, -0.4, -0.39), (0.14, 0.52, -0.15, -0.14), (0.14, 0.15, -0.4, -0.14), (0.51, 0.52, -0.4, -0.14)):
        gbox(P, a, b, 0.79, 0.89, c, d, STEEL, **n_)
    gbox(P, 0.13, 0.15, 0.89, 1.12, -0.4, -0.14, STEEL, rot=(0, 0, 0.25), **n_)
    ring(P, (0.3, 0.83, -0.27), 0.05, 0.008, GOLD, 'y', 14, 5, **n_)
    for i in range(7):
        ball(P, 0.4 + 0.03 * math.cos(i), 0.81, -0.3 + i * 0.018, 0.012, 0.012, 0.012, WHITE, 6, 4)
    gbox(P, 0.2, 0.42, 0.786, 0.79, 0.12, 0.42, WHITE, rot=(0, 0.2, 0), **n_)
    gcyl(P, 0.14, 0.62, 0.786, 0.81, 0.08, BRASS, seg=14, **n_)
    line(P, [(0.14, 0.8, 0.62), (0.13, 1.12, 0.62), (0.26, 1.2, 0.6)], 0.01, BRASS, 7, **n_)
    gcyl(P, 0.29, 0.6, 1.1, 1.22, 0.12, (0.12, 0.4, 0.26), seg=14, r1=0.05, **n_)
    gcyl(L, 0.29, 0.6, 1.095, 1.105, 0.1, (1, 0.92, 0.65), seg=12, **n_)
    P.make('tavolo', r, col)
    L.make('luce_lampada', r, col)
    gcol('col_tavolo', 0, 0.66, 0, 0.8, -0.82, 0.82, r, col)


def armadietti():
    """quattro armadietti delle guardie, uno socchiuso con la divisa e le foto"""
    r, col, P, _ = start('armadietti-guardie', 410)
    C, D = (0.34, 0.44, 0.47), (0.27, 0.36, 0.39)
    gbox(P, 0, 0.45, 0, 0.1, -0.8, 0.8, IRON)
    gbox(P, 0, 0.02, 0.1, 1.95, -0.82, 0.82, D, **n_)
    gbox(P, 0, 0.47, 1.92, 1.96, -0.82, 0.82, D, **n_)
    gbox(P, 0, 0.47, 0.1, 0.13, -0.82, 0.82, D, **n_)
    for i in range(5):
        z = -0.8 + i * 0.4
        gbox(P, 0, 0.46, 0.1, 1.93, z - 0.012, z + 0.012, D, **n_)
    for i in range(4):
        z = -0.6 + i * 0.4
        if i == 2:
            gbox(P, 0.46, 0.82, 0.14, 1.91, z - 0.2, z - 0.18, C, **n_)
            tube(P, (0.22, 1.7, z - 0.18), (0.22, 1.7, z + 0.18), 0.01, STEEL_L, 6, **n_)
            gbox(P, 0.08, 0.36, 0.95, 1.62, z - 0.1, z + 0.02, (0.16, 0.2, 0.33), taper=0.15, **n_)
            gbox(P, 0.1, 0.34, 0.13, 0.24, z - 0.12, z + 0.1, BLACK, **n_)
            gbox(P, 0.6, 0.72, 1.4, 1.56, z - 0.179, z - 0.176, YELLOW, **n_)
            gbox(P, 0.5, 0.58, 1.3, 1.42, z - 0.179, z - 0.176, WHITE, **n_)
            continue
        gbox(P, 0.455, 0.475, 0.14, 1.91, z - 0.185, z + 0.185, C, **n_)
        for k in range(4):
            gbox(P, 0.475, 0.479, 1.66 + k * 0.045, 1.675 + k * 0.045, z - 0.1, z + 0.1, IRON, **n_)
        gbox(P, 0.475, 0.5, 1.0, 1.1, z + 0.12, z + 0.145, CHROME, **n_)
        gbox(P, 0.475, 0.479, 1.46, 1.52, z - 0.06, z + 0.06, WHITE, **n_)
    gbox(P, 0.05, 0.35, 1.96, 2.12, -0.65, -0.25, (0.62, 0.48, 0.3), **n_)
    ball(P, 0.2, 2.0, 0.3, 0.13, 0.07, 0.13, (0.14, 0.17, 0.27), 14, 6)
    gbox(P, 0.28, 0.4, 1.965, 1.98, 0.2, 0.4, BLACK, **n_)
    P.make('armadietti', r, col)
    gcol('col_armadietti', 0, 0.47, 0, 1.96, -0.82, 0.82, r, col)


def ritratto():
    """il fondatore della banca, che non è mai esistito: cornice d'oro, baffi, targhetta"""
    r, col, P, _ = start('ritratto-fondatore', 420)
    for a, b, c, d in ((-0.55, -0.45, -0.7, 0.7), (0.45, 0.55, -0.7, 0.7), (-0.55, 0.55, -0.7, -0.6), (-0.55, 0.55, 0.6, 0.7)):
        gbox(P, 0, 0.07, c, d, a, b, GOLD, taper=0.1, **n_)
    gbox(P, 0, 0.03, -0.6, 0.6, -0.45, 0.45, (0.2, 0.17, 0.12), **n_)
    gbox(P, 0.03, 0.036, -0.6, -0.12, -0.36, 0.36, (0.1, 0.1, 0.13), taper=0.25, **n_)
    gbox(P, 0.036, 0.04, -0.45, -0.1, -0.08, 0.08, WHITE, **n_)
    gbox(P, 0.04, 0.044, -0.42, -0.12, -0.03, 0.03, RED, taper=0.3, **n_)
    skin = (0.82, 0.62, 0.48)
    ball(P, 0.035, 0.12, 0, 0.02, 0.22, 0.165, skin, 18, 10)
    ball(P, 0.032, 0.25, 0, 0.019, 0.12, 0.175, (0.3, 0.28, 0.27), 14, 8)
    ball(P, 0.045, 0.16, 0, 0.016, 0.16, 0.15, skin, 14, 8)
    for s in (-1, 1):
        ball(P, 0.06, 0.17, s * 0.06, 0.006, 0.016, 0.024, WHITE, 8, 5)
        ball(P, 0.064, 0.17, s * 0.06, 0.005, 0.012, 0.012, BLACK, 7, 4)
        tube(P, (0.06, 0.03, s * 0.01), (0.05, 0.05, s * 0.12), 0.024, (0.25, 0.23, 0.22), 7, 0.008, **n_)
        tube(P, (0.06, 0.215, s * 0.03), (0.058, 0.225, s * 0.1), 0.01, (0.25, 0.23, 0.22), 6, **n_)
        ball(P, 0.033, 0.12, s * 0.17, 0.012, 0.04, 0.02, skin, 8, 5)
    ball(P, 0.066, 0.1, 0, 0.018, 0.04, 0.024, (0.76, 0.54, 0.42), 8, 5)
    gbox(P, 0.03, 0.076, -0.82, -0.74, -0.2, 0.2, BRASS, **n_)
    P.make('ritratto', r, col)


def libreria():
    """la libreria della direzione, di noce, vetrinetta sopra e ante sotto, coi libri mai aperti; 1,8 m"""
    r, col, P, rnd = start('libreria-direzione', 430)
    gbox(P, 0, 0.42, 0, 0.1, -0.9, 0.9, WOOD_D)
    gbox(P, 0, 0.42, 0.1, 0.9, -0.9, 0.9, WOOD)
    gbox(P, 0, 0.46, 0.9, 0.95, -0.93, 0.93, WOOD_L, **n_)
    gbox(P, 0, 0.03, 0.95, 2.4, -0.88, 0.88, WOOD_D, **n_)
    gbox(P, 0, 0.4, 2.36, 2.48, -0.95, 0.95, WOOD_L, **n_)
    for i in range(4):
        z = -0.88 + i * 0.5867
        gbox(P, 0, 0.32, 0.95, 2.36, z - 0.02, z + 0.02, WOOD, **n_)
    for i in range(3):
        z = -0.587 + i * 0.587
        gbox(P, 0.42, 0.436, 0.16, 0.84, z - 0.26, z + 0.26, WOOD_L, **n_)
        gbox(P, 0.436, 0.446, 0.24, 0.76, z - 0.18, z + 0.18, WOOD, **n_)
        ball(P, 0.455, 0.52, z + 0.22, 0.016, 0.016, 0.016, BRASS, 8, 5)
        for k in range(3):
            y = 0.97 + k * 0.47
            gbox(P, 0.02, 0.31, y - 0.02, y, z - 0.28, z + 0.28, WOOD, **n_)
            q = z - 0.265
            while q < z + 0.22:
                if (i, k) == (1, 1):
                    break
                w = rnd.uniform(0.035, 0.06)
                c = ((0.42, 0.1, 0.1), (0.12, 0.25, 0.2), (0.14, 0.17, 0.32), (0.4, 0.28, 0.14))[(i + k + int(q * 5)) % 4]
                h = rnd.uniform(0.28, 0.36)
                gbox(P, 0.06, 0.27, y, y + h, q, q + w - 0.003, c, **n_)
                gbox(P, 0.27, 0.273, y + h * 0.75, y + h * 0.82, q + 0.003, q + w - 0.006, GOLD, **n_)
                q += w
    gcyl(P, 0.16, 0, 1.44, 1.48, 0.08, MARBLE_D, seg=12, **n_)      # la coppa del torneo di domino fra banche
    gcyl(P, 0.16, 0, 1.48, 1.56, 0.02, GOLD, seg=8, **n_)
    gcyl(P, 0.16, 0, 1.56, 1.74, 0.05, GOLD, seg=14, r1=0.1, **n_)
    for s in (-1, 1):
        ring(P, (0.16, 1.66, s * 0.11), 0.045, 0.009, GOLD_L, 'x', 12, 5, **n_)
    P.make('libreria', r, col)
    gcol('col_libreria', 0, 0.44, 0, 2.48, -0.93, 0.93, r, col)


def fotocopiatrice():
    r, col, P, _ = start('fotocopiatrice', 440)
    L = fk.Part(441)
    C = (0.72, 0.7, 0.62)
    gbox(P, 0.04, 0.62, 0, 0.12, -0.42, 0.42, IRON)
    gbox(P, 0.02, 0.64, 0.12, 0.88, -0.45, 0.45, C, **n_)
    for y in (0.24, 0.44):
        gbox(P, 0.64, 0.655, y - 0.08, y + 0.08, -0.38, 0.38, (0.6, 0.58, 0.51), **n_)
        gbox(P, 0.65, 0.66, y + 0.02, y + 0.05, -0.12, 0.12, IRON, **n_)
    gbox(P, 0.05, 0.6, 0.88, 0.93, -0.42, 0.42, (0.35, 0.36, 0.38), **n_)
    gbox(P, 0.06, 0.5, 0.93, 0.98, -0.4, 0.3, C, rot=(0, 0, 0.03), **n_)
    gbox(P, 0.5, 0.65, 0.88, 0.93, -0.44, 0.44, (0.5, 0.5, 0.48), rot=(0, 0, -0.25), **n_)
    for i in range(8):
        gbox(P, 0.55, 0.59, 0.925, 0.94, -0.05 + i * 0.04, -0.022 + i * 0.04, (GREEN if i == 7 else STEEL_L), rot=(0, 0, -0.25), **n_)
    gbox(L, 0.54, 0.6, 0.932, 0.939, -0.3, -0.14, (0.3, 0.75, 0.45), rot=(0, 0, -0.25), **n_)
    gbox(P, 0.1, 0.5, 0.62, 0.65, 0.45, 0.72, (0.5, 0.5, 0.48), rot=(0.2, 0, 0), **n_)
    for i in range(3):
        gbox(P, 0.14, 0.45, 0.68 + i * 0.008, 0.686 + i * 0.008, 0.46, 0.68, WHITE, rot=(0.2, 0.06 * i, 0), **n_)
    gbox(P, 0.12, 0.42, 0.98, 1.04, -0.32, -0.08, WHITE, rot=(0, 0.1, 0), **n_)
    P.make('macchina', r, col)
    L.make('luce_display', r, col)
    gcol('col_macchina', 0, 0.65, 0, 0.98, -0.45, 0.45, r, col)


def manifesti():
    """tre cornici coi manifesti della banca; origine al centro in basso"""
    r, col, P, _ = start('manifesti-banca', 450)
    for i, (bg, big, small, ink) in enumerate((((0.13, 0.3, 0.5), 'CREDIT', '240 % PE AN', (1, 0.9, 0.5)), ((0.75, 0.6, 0.2), 'DEPOZIT', 'AI INCREDERE', (0.35, 0.08, 0.08)), ((0.6, 0.12, 0.1), 'NU FUMATI', 'BANII ARD', (1, 0.95, 0.88)))):
        z = 0.95 - i * 0.95
        gbox(P, 0, 0.035, 0, 1.12, z - 0.4, z + 0.4, WOOD_D, **n_)
        gbox(P, 0.035, 0.04, 0.04, 1.08, z - 0.36, z + 0.36, bg, **n_)
        scritta(f'grande{i}', big, 0.15, r, col, ink, 0.042, 0.86, z)
        scritta(f'piccola{i}', small, 0.085, r, col, WHITE, 0.042, 0.12, z)
        if i == 0:    # una casetta
            gbox(P, 0.04, 0.05, 0.32, 0.56, z - 0.17, z + 0.17, CREAM, **n_)
            for k in range(6):
                gbox(P, 0.04, 0.052, 0.56 + k * 0.03, 0.59 + k * 0.03, z - 0.21 + k * 0.035, z + 0.21 - k * 0.035, RED, **n_)
            gbox(P, 0.05, 0.055, 0.32, 0.48, z - 0.04, z + 0.04, WOOD_D, **n_)
        elif i == 1:  # il salvadanaio
            ball(P, 0.045, 0.5, z, 0.02, 0.13, 0.19, (0.9, 0.6, 0.58), 16, 8)
            ball(P, 0.055, 0.5, z + 0.16, 0.02, 0.05, 0.05, (0.8, 0.48, 0.48), 10, 6)
            for d in (-0.09, 0.08):
                gbox(P, 0.04, 0.056, 0.33, 0.42, z + d - 0.025, z + d + 0.025, (0.8, 0.48, 0.48), **n_)
            tube(P, (0.04, 0.72, z), (0.05, 0.72, z), 0.045, GOLD, 14, **n_)
        else:         # la sigaretta barrata
            ring(P, (0.045, 0.53, z), 0.2, 0.02, WHITE, 'x', 24, 6, **n_)
            tube(P, (0.045, 0.53, z - 0.13), (0.045, 0.53, z + 0.08), 0.022, WHITE, 8, **n_)
            tube(P, (0.045, 0.53, z + 0.08), (0.045, 0.53, z + 0.13), 0.022, YELLOW, 8, **n_)
            tube(P, (0.05, 0.4, z - 0.14), (0.05, 0.66, z + 0.14), 0.016, WHITE, 6, **n_)
    P.make('cornici', r, col)


def antincendio():
    """estintore al muro e la cassetta rossa della manichetta"""
    r, col, P, _ = start('antincendio-banca', 460)
    gbox(P, 0, 0.18, 0.9, 1.55, -0.1, 0.5, RED, **n_)
    gbox(P, 0.18, 0.185, 0.97, 1.48, -0.03, 0.43, (0.45, 0.55, 0.58), **n_)
    ring(P, (0.188, 1.22, 0.2), 0.16, 0.022, CREAM, 'x', 18, 6, **n_)
    ring(P, (0.188, 1.22, 0.2), 0.1, 0.022, CREAM, 'x', 14, 6, **n_)
    gcyl(P, 0.11, -0.35, 0.72, 1.18, 0.085, RED, seg=16, **n_)
    ball(P, 0.11, 1.18, -0.35, 0.085, 0.06, 0.085, RED, 14, 6)
    gcyl(P, 0.11, -0.35, 1.22, 1.3, 0.025, IRON, seg=8, **n_)
    gbox(P, 0.09, 0.22, 1.28, 1.3, -0.365, -0.335, IRON, **n_)
    line(P, [(0.13, 1.25, -0.35), (0.2, 1.18, -0.28), (0.2, 0.9, -0.26)], 0.012, BLACK, 6, **n_)
    gbox(P, 0, 0.03, 1.0, 1.1, -0.43, -0.27, STEEL_D, **n_)
    gbox(P, 0.194, 0.198, 0.86, 1.02, -0.39, -0.31, WHITE, **n_)
    P.make('antincendio', r, col)


def tubi():
    """quattro metri di impianti al soffitto: condotto d'aria con la griglia, due tubi, la canalina; lungo z, origine al soffitto"""
    r, col, P, _ = start('tubi-banca', 470)
    gbox(P, -0.25, 0.25, -0.42, -0.1, -2, 2, STEEL, **n_)
    for i in range(5):
        z = -1.98 + i * 0.99
        gbox(P, -0.27, 0.27, -0.44, -0.08, z - 0.02, z + 0.02, STEEL_D, **n_)
    gbox(P, 0.25, 0.262, -0.36, -0.16, 0.2, 0.75, IRON, **n_)
    for i in range(5):
        gbox(P, 0.262, 0.27, -0.345 + i * 0.038, -0.33 + i * 0.038, 0.22, 0.73, STEEL_L, **n_)
    for x, y, a, c in ((0.42, -0.16, 0.05, (0.62, 0.22, 0.14)), (0.55, -0.16, 0.05, (0.25, 0.4, 0.5)), (-0.42, -0.12, 0.022, BRASS)):
        tube(P, (x, y, -2), (x, y, 2), a, c, 12, **n_)
        for z in (-1.4, 0.0, 1.4):
            tube(P, (x, y, z - 0.03), (x, y, z + 0.03), a + 0.013, STEEL_D, 12, **n_)
            tube(P, (x, 0, z), (x, y, z), 0.008, IRON, 5, **n_)
    for z in (-1.2, 1.2):
        for x in (-0.22, 0.22):
            tube(P, (x, 0, z), (x, -0.1, z), 0.008, IRON, 5, **n_)
    P.make('tubi', r, col)


def carrello():
    """il carrello dei portavalori: sacchi coi sigilli, cassette di metallo"""
    r, col, P, rnd = start('carrello-valori', 480)
    for y in (0.2, 0.62):
        gbox(P, -0.32, 0.32, y - 0.02, y, -0.55, 0.55, STEEL, **n_)
        for x in (-0.32, 0.32):
            gbox(P, x - 0.01, x + 0.01, y, y + 0.07, -0.55, 0.55, STEEL_L, **n_)
    for x in (-0.3, 0.3):
        for z in (-0.53, 0.53):
            tube(P, (x, 0.12, z), (x, 0.66 if z > 0 else 0.98, z), 0.016, STEEL_L, 7, **n_)
            tube(P, (x - 0.02, 0.06, z), (x + 0.02, 0.06, z), 0.06, BLACK, 12, **n_)
    tube(P, (-0.3, 0.98, -0.53), (0.3, 0.98, -0.53), 0.018, STEEL_L, 7, **n_)
    for i in range(3):
        gbox(P, -0.24, 0.24, 0.21, 0.42, -0.48 + i * 0.33, -0.2 + i * 0.33, (0.3, 0.38, 0.3), **n_)
        gbox(P, 0.24, 0.25, 0.29, 0.35, -0.37 + i * 0.33, -0.31 + i * 0.33, BRASS, **n_)
        sacco(P, -0.02, 0.62, -0.34 + i * 0.33, 0.17, rnd)
    P.make('carrello', r, col)
    gcol('col_carrello', -0.32, 0.32, 0, 0.95, -0.55, 0.55, r, col)


def tavolino_guardie():
    """il tavolo delle guardie: tè, carte in mano, pagnotta, la radiolina; due sgabelli"""
    r, col, P, rnd = start('tavolo-guardie', 490)
    for x in (0.1, 0.62):
        for z in (-0.42, 0.42):
            tube(P, (x, 0, z), (x, 0.72, z), 0.02, STEEL_L, 7, **n_)
    gbox(P, 0.04, 0.68, 0.72, 0.76, -0.5, 0.5, CREAM, **n_)
    gbox(P, 0.08, 0.64, 0.76, 0.764, -0.46, 0.46, (0.55, 0.2, 0.16), **n_)
    for i in range(5):
        gbox(P, 0.08, 0.64, 0.764, 0.766, -0.42 + i * 0.2, -0.38 + i * 0.2, WHITE, **n_)
    for x, z in ((0.5, 0.25), (0.2, -0.3)):
        gcyl(P, x, z, 0.766, 0.85, 0.036, STEEL_L, seg=12, **n_)
        gcyl(P, x, z, 0.85, 0.852, 0.03, (0.5, 0.22, 0.06), seg=10, **n_)
    for i in range(9):
        gbox(P, 0.34 + rnd.uniform(-0.1, 0.1), 0.4 + rnd.uniform(-0.02, 0.02), 0.767 + i * 0.001, 0.769 + i * 0.001, -0.06 + rnd.uniform(-0.1, 0.1), 0.02, WHITE if i % 3 else RED, rot=(0, i * 0.7, 0), **n_)
    gbox(P, 0.12, 0.2, 0.766, 0.94, 0.1, 0.38, (0.3, 0.16, 0.1), **n_)
    tube(P, (0.2, 0.86, 0.18), (0.205, 0.86, 0.18), 0.055, BRASS, 14, **n_)
    tube(P, (0.14, 0.94, 0.36), (0.1, 1.25, 0.42), 0.004, CHROME, 4, **n_)
    ball(P, 0.52, 0.8, -0.28, 0.07, 0.045, 0.13, (0.6, 0.38, 0.18), 12, 6)
    gbox(P, 0.42, 0.44, 0.766, 0.774, -0.42, -0.2, STEEL_L, **n_)
    for x, z in ((0.36, -0.72), (0.36, 0.72)):
        gcyl(P, x, z, 0.41, 0.46, 0.17, (0.28, 0.32, 0.4), seg=16, **n_)
        for a in range(4):
            q = TAU * a / 4 + 0.78
            tube(P, (x + math.cos(q) * 0.1, 0.42, z + math.sin(q) * 0.1), (x + math.cos(q) * 0.17, 0, z + math.sin(q) * 0.17), 0.012, STEEL_L, 6, **n_)
    P.make('tavolo', r, col)
    gcol('col_tavolo', 0.04, 0.68, 0, 0.77, -0.5, 0.5, r, col)


def cassetta_fiori():
    """vaso di marmo con la palma"""
    r, col, P, rnd = start('palma-banca', 500)
    gbox(P, -0.24, 0.24, 0, 0.08, -0.24, 0.24, MARBLE_D, **n_)
    gcyl(P, 0, 0, 0.08, 0.5, 0.17, MARBLE, seg=16, r1=0.25, **n_)
    ring(P, (0, 0.5, 0), 0.24, 0.025, MARBLE_D, 'y', 18, 6, **n_)
    gcyl(P, 0, 0, 0.46, 0.49, 0.22, (0.16, 0.11, 0.08), seg=14, **n_)
    for i in range(6):
        gcyl(P, 0.01 * i, 0.005 * i, 0.48 + i * 0.12, 0.62 + i * 0.12, 0.055 - i * 0.004, (0.38, 0.27, 0.16) if i % 2 else (0.3, 0.21, 0.12), seg=8, r1=0.045, **n_)
    for i in range(13):
        a = i * 2.4
        L_ = 0.4 + 0.1 * (i % 3)
        up = 0.6 - 0.4 * (i % 4) / 3
        c, s = math.cos(a), math.sin(a)
        pts = [(0.05 + c * L_ * t, 1.18 + up * math.sin(t * 2.4) * 0.8 - 0.25 * t * t, s * L_ * t) for t in (0, 0.25, 0.5, 0.75, 1)]
        g = (0.16, 0.38, 0.16) if i % 2 else (0.22, 0.46, 0.2)
        line(P, pts, 0.008, g, 4, **n_)
        for (p, q) in zip(pts, pts[1:]):
            for f in (0.2, 0.6):
                m = [p[k] + (q[k] - p[k]) * f for k in range(3)]
                for d in (-1, 1):
                    tube(P, m, (m[0] - s * d * 0.14 + c * 0.1, m[1] - 0.07, m[2] + c * d * 0.14 + s * 0.1), 0.017, g, 4, 0.002, **n_)
    P.make('palma', r, col)
    gcol('col_vaso', -0.24, 0.24, 0, 0.55, -0.24, 0.24, r, col)


ASSETS = {
    'panca-banca': panca, 'finestra-banca': finestra, 'orologio-banca': orologio, 'lampadario-banca': lampadario,
    'mobile-cassa': mobile_cassa, 'sgabello-cassa': sgabello_cassa, 'insegne-sportelli': insegne_sportelli,
    'scaffale-archivio': scaffale_archivio, 'scaffale-contanti': scaffale_contanti, 'sacchi-monete': sacchi_monete,
    'tavolo-cassette': tavolo_cassette, 'armadietti-guardie': armadietti, 'ritratto-fondatore': ritratto,
    'libreria-direzione': libreria, 'fotocopiatrice': fotocopiatrice, 'manifesti-banca': manifesti,
    'antincendio-banca': antincendio, 'tubi-banca': tubi, 'carrello-valori': carrello,
    'tavolo-guardie': tavolino_guardie, 'palma-banca': cassetta_fiori,
}


def run(base, only=None):
    import vk
    return vk.run_assets(ASSETS, base, only)
