# Le case coi turni e i pezzi mancanti delle villette (docs/turni-navi.md). Coordinate del gioco: x avanti, y su, z di
# lato; origine a terra al centro, davanti +x.
# Si lancia: blender -b --factory-startup --python blender/casa/rifai.py -- turni [id ...]
#   tuta-stesa           la tuta blu della fabbrica stesa ad asciugare: origine sul muro all'altezza del filo, i due
#                        ferri escono verso +x, la tuta pende in giù di 1,15.
#   scarpe-porta         le scarpe sullo zerbino accanto alla porta; varianti scarponi (chi ci abita è in casa),
#                        ciabatte (è al lavoro). Punte verso +x.
#   bottino-cognacNudo   la bottiglia di cognac senza etichetta: vetro scuro, tappo di sughero, un cartellino a spago.
#   bottino-bustaPaga    la busta paga di carta marrone, col timbro e le banconote che spuntano.
#   cassa-vino           la cassa di legno della festa: bottiglie di vino di casa nella paglia, col nastro rosso.
import math, random, builtins
from arsenale import G
fk = builtins.fk

BLUE = (0.34, 0.46, 0.66)
BLUE_D = (0.24, 0.33, 0.5)
STAIN = (0.13, 0.14, 0.18)
IRON = (0.3, 0.29, 0.28)
ROPE = (0.62, 0.55, 0.42)
PEG = (0.66, 0.52, 0.34)
MAT = (0.36, 0.28, 0.2)
LEATHER = (0.2, 0.15, 0.11)
SOLE = (0.1, 0.09, 0.08)
FELT = (0.45, 0.2, 0.18)
FUR = (0.72, 0.66, 0.55)
GLASS_B = (0.3, 0.16, 0.06)
CORK = (0.66, 0.5, 0.33)
PAPER = (0.72, 0.6, 0.42)
PAPER_D = (0.6, 0.48, 0.32)
NOTE = (0.5, 0.58, 0.42)
STAMP = (0.55, 0.16, 0.14)
WOOD = (0.55, 0.42, 0.27)
WOOD_D = (0.42, 0.31, 0.2)
STRAW = (0.74, 0.64, 0.36)
WINE = (0.26, 0.07, 0.09)
GREEN = (0.16, 0.24, 0.14)
RIBBON = (0.7, 0.12, 0.12)


def tuta():
    r, col = fk.root('tuta-stesa', 0.0)
    P = fk.Part(7100)
    g = G(P)
    for z in (-0.62, 0.62):  # i ferri nel muro, uno piegato
        g.tube((0.0, 0.0, z), (0.3, 0.02 if z < 0 else -0.03, z), 0.012, IRON, seg=5)
    g.tube((0.26, 0.015, -0.62), (0.26, -0.03, 0.0), 0.006, ROPE, seg=4)
    g.tube((0.26, -0.03, 0.0), (0.26, -0.025, 0.62), 0.006, ROPE, seg=4)
    x = 0.26
    g.box(x - 0.035, x + 0.035, -0.55, -0.03, -0.2, 0.2, BLUE, taper=0.08)  # il busto, appeso per le spalle
    g.box(x - 0.045, x + 0.045, -0.6, -0.52, -0.19, 0.19, BLUE_D)  # la cintura
    for s in (-1, 1):
        # le maniche pendono in giù, una un po' aperta
        a, b = (x, -0.07, s * 0.2), (x + 0.02, -0.55, s * (0.27 if s < 0 else 0.33))
        g.tube(a, b, 0.055, BLUE, seg=7, r1=0.042)
        g.tube(b, (b[0], b[1] - 0.04, b[2]), 0.046, BLUE_D, seg=7)
        # le gambe
        a, b = (x, -0.56, s * 0.1), (x - 0.01, -1.1, s * 0.12)
        g.tube(a, b, 0.085, BLUE, seg=8, r1=0.065)
        g.tube(b, (b[0], b[1] - 0.04, b[2]), 0.07, BLUE_D, seg=8)
        g.box(x - 0.012, x + 0.012, -0.075, 0.0, s * 0.15 - 0.01, s * 0.15 + 0.01, PEG)  # le mollette
    g.box(x + 0.03, x + 0.042, -0.5, -0.07, -0.008, 0.008, (0.55, 0.55, 0.52))  # la lampo
    g.box(x + 0.03, x + 0.045, -0.26, -0.16, 0.06, 0.15, BLUE_D)  # il taschino
    g.box(x + 0.03, x + 0.04, -0.42, -0.34, -0.15, -0.07, STAIN)  # una macchia di grasso
    P.make('tuta', r, col)
    return [r]


def scarpe():
    for i, v in enumerate(('scarponi', 'ciabatte')):
        r, col = fk.root('scarpe-porta-' + v, i * 1.5)
        P = fk.Part(7110 + i)
        g = G(P, small=True)
        g.box(-0.17, 0.17, 0.0, 0.015, -0.24, 0.24, MAT)  # lo zerbino
        for k in range(5):
            g.box(-0.16, 0.16, 0.015, 0.019, -0.2 + k * 0.1 - 0.012, -0.2 + k * 0.1 + 0.012, (0.28, 0.21, 0.15))
        for s in (-1, 1):
            z = s * 0.075 + (0.012 if v == 'ciabatte' else 0.0)
            dx = 0.025 * s
            if v == 'scarponi':
                g.box(dx - 0.14, dx + 0.14, 0.018, 0.045, z - 0.052, z + 0.052, SOLE)
                g.blob(dx + 0.07, 0.07, z, 0.085, 0.05, 0.053, LEATHER, seg=10, rings=6)  # la punta
                g.tube((dx - 0.075, 0.045, z), (dx - 0.085, 0.22, z), 0.056, LEATHER, seg=9, r1=0.06)  # il gambale
                g.tube((dx - 0.085, 0.215, z), (dx - 0.085, 0.222, z), 0.048, (0.07, 0.05, 0.04), seg=9)
                for k in range(3):  # i lacci
                    g.box(dx - 0.03 + 0.012 * -k, dx - 0.015 + 0.012 * -k, 0.1 + k * 0.035, 0.108 + k * 0.035, z - 0.03, z + 0.03, ROPE)
                g.blob(dx + 0.1, 0.055, z + 0.03, 0.03, 0.015, 0.02, (0.33, 0.29, 0.23), seg=6, rings=3)  # il fango
            else:
                g.box(dx - 0.13, dx + 0.12, 0.018, 0.035, z - 0.046, z + 0.046, SOLE)
                g.blob(dx + 0.055, 0.045, z, 0.085, 0.045, 0.05, FELT, seg=10, rings=6)
                g.blob(dx - 0.02, 0.06, z, 0.02, 0.025, 0.046, FUR, seg=8, rings=4)  # il pelo sul bordo
        P.make('scarpe', r, col)
    return []


def cognac():
    r, col = fk.root('bottino-cognacNudo', 0.0)
    P = fk.Part(7120)
    g = G(P, small=True)
    g.tube((0, 0, 0), (0, 0.17, 0), 0.043, GLASS_B, seg=12)
    g.tube((0, 0.17, 0), (0, 0.205, 0), 0.043, GLASS_B, seg=12, r1=0.017)
    g.tube((0, 0.205, 0), (0, 0.262, 0), 0.016, GLASS_B, seg=10)
    g.tube((0, 0.258, 0), (0, 0.286, 0), 0.013, CORK, seg=8)
    g.tube((0, 0.215, 0), (0, 0.222, 0), 0.02, ROPE, seg=8)  # lo spago col cartellino scritto a mano
    g.box(0.04, 0.046, 0.11, 0.17, -0.02, 0.022, (0.8, 0.75, 0.62), rot=(0.18, 0, 0))
    for k in range(3):
        g.box(0.046, 0.048, 0.125 + k * 0.014, 0.129 + k * 0.014, -0.013, 0.013, (0.2, 0.2, 0.35), rot=(0.18, 0, 0))
    P.make('bottiglia', r, col)
    return [r]


def busta():
    r, col = fk.root('bottino-bustaPaga', 0.0)
    P = fk.Part(7130)
    g = G(P, small=True)
    g.box(-0.09, 0.09, 0.0, 0.016, -0.055, 0.055, PAPER)
    g.box(-0.09, 0.09, 0.016, 0.019, 0.02, 0.055, PAPER_D)  # la linguetta strappata
    for k in range(3):  # le banconote che spuntano
        g.box(0.06, 0.125 - k * 0.012, 0.004 + k * 0.004, 0.0075 + k * 0.004, -0.04 + k * 0.006, 0.034 + k * 0.004, NOTE if k % 2 else (0.6, 0.45, 0.4))
    g.tube((-0.05, 0.016, -0.02), (-0.05, 0.018, -0.02), 0.02, STAMP, seg=12)
    g.tube((-0.05, 0.018, -0.02), (-0.05, 0.0188, -0.02), 0.014, PAPER, seg=12)
    for k in range(3):
        g.box(-0.01, 0.05, 0.016, 0.0176, -0.04 + k * 0.016, -0.036 + k * 0.016, (0.22, 0.2, 0.3))
    P.make('busta', r, col)
    return [r]


def vino():
    r, col = fk.root('cassa-vino', 0.0)
    rnd = random.Random(7140)
    P = fk.Part(7140)
    g = G(P)
    X, Z, H = 0.2, 0.27, 0.24
    g.box(-X, X, 0.0, 0.02, -Z, Z, WOOD_D)
    for k in range(2):  # le doghe dei fianchi, con la fessura
        y0, y1 = 0.02 + k * 0.115, 0.12 + k * 0.115
        c = WOOD if k else (0.5, 0.38, 0.25)
        for s in (-1, 1):
            g.box(s * X - 0.009, s * X + 0.009, y0, y1, -Z, Z, c)
            g.box(-X, X, y0, y1, s * Z - 0.009, s * Z + 0.009, c)
    for sx in (-1, 1):
        for sz in (-1, 1):
            g.box(sx * (X - 0.02) - 0.014, sx * (X - 0.02) + 0.014, 0.0, H + 0.01, sz * (Z - 0.02) - 0.014, sz * (Z - 0.02) + 0.014, WOOD_D)
    g.box(-X + 0.01, X - 0.01, 0.1, 0.17, -Z + 0.01, Z - 0.01, STRAW)
    for k in range(16):
        x, z, a = rnd.uniform(-0.15, 0.15), rnd.uniform(-0.22, 0.22), rnd.uniform(0, 3)
        g.box(x - 0.05, x + 0.05, 0.17, 0.176, z - 0.006, z + 0.006, (0.8, 0.7, 0.42), rot=(0, a, 0.15))
    for i in range(3):
        for j in range(4):
            if (i, j) == (0, 3):
                continue  # una l'hanno già bevuta
            x, z = -0.125 + i * 0.125, -0.19 + j * 0.127
            c = WINE if (i + j) % 3 else GREEN
            g.tube((x, 0.1, z), (x, 0.26, z), 0.038, c, seg=9)
            g.tube((x, 0.26, z), (x, 0.295, z), 0.038, c, seg=9, r1=0.015)
            g.tube((x, 0.295, z), (x, 0.35, z), 0.014, c, seg=7)
            g.tube((x, 0.345, z), (x, 0.365, z), 0.012, CORK, seg=6)
    for s in (-1, 1):  # il nastro della festa attorno alla cassa
        g.box(s * (X + 0.012) - 0.003, s * (X + 0.012) + 0.003, 0.0, H, -0.022, 0.022, RIBBON)
    g.box(X + 0.012, X + 0.03, 0.12, 0.17, -0.055, -0.005, RIBBON, rot=(0.4, 0, 0))
    g.box(X + 0.012, X + 0.03, 0.12, 0.17, 0.005, 0.055, RIBBON, rot=(-0.4, 0, 0))
    P.make('cassa', r, col)
    return [r]


ASSETS = {'tuta-stesa': tuta, 'scarpe-porta': scarpe, 'bottino-cognacNudo': cognac, 'bottino-bustaPaga': busta, 'cassa-vino': vino}
