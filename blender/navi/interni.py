# Gli interni di Navi aperti (Phil, 23 dicembre): municipio, mercato e chiesa. L'iconostasi, il candelabro a sabbia, il
# leggio, l'altare, il banco delle candele, la scrivania e il ritratto del sindaco, e la roba che si ruba lì.
# Coordinate del gioco, davanti +x, origine a terra; la roba a muro ha la schiena a x = 0. La roba da rubare guarda +z.
# Santi e facce inventati. Si lancia: interni.run(cartella blender/, [id...]).
import math
import sputnik as S
from arredo import tube, line, ring, start, n_, TAU
from bottino import ball, disc
import banca as B_
fk = B_.fk
gbox, gcyl, gcol = S.gbox, S.gcyl, S.gcol
from banca import STEEL, STEEL_D, CHROME, IRON, BLACK, BRASS, GOLD, GOLD_L, WOOD, WOOD_L, WOOD_D, GREEN, CREAM, RED, BLUE, WHITE
SILVER, SILVER_L, SILVER_D = (0.62, 0.63, 0.65), (0.78, 0.79, 0.8), (0.4, 0.41, 0.44)
WINE, LINEN, WAX, FLAME = (0.42, 0.07, 0.1), (0.88, 0.85, 0.77), (0.86, 0.72, 0.4), (1, 0.8, 0.4)
SKIN, SKIN_D = (0.72, 0.5, 0.33), (0.5, 0.32, 0.2)
ROBES = ((0.5, 0.1, 0.1), (0.12, 0.24, 0.46), (0.16, 0.36, 0.22), (0.5, 0.34, 0.12), (0.36, 0.14, 0.34), (0.2, 0.3, 0.4))


def santo(P, x, y, z, w, h, n=0, frame=GOLD):
    """un'icona che guarda +x, angolo in basso a (x, y), centrata in z: cornice, fondo d'oro, santo con l'aureola"""
    a, b = ROBES[n % 6], ROBES[(n * 5 + 2) % 6]
    gbox(P, x, x + 0.045, y, y + h, z - w / 2, z + w / 2, frame, **n_)
    gbox(P, x + 0.04, x + 0.052, y + 0.05 * h, y + 0.95 * h, z - w * 0.43, z + w * 0.43, (0.66, 0.47, 0.15), **n_)
    X = x + 0.055
    hy, r = y + h * 0.7, w * 0.15
    disc(P, X, hy, z, r * 1.75, GOLD_L, 'x', 0.008, 18)
    ball(P, X, y + h * 0.3, z, 0.02, h * 0.25, w * 0.31, a, 12, 7)                       # la veste
    gbox(P, X, X + 0.018, y + h * 0.06, y + h * 0.3, z - w * 0.3, z + w * 0.3, a, **n_)
    gbox(P, X + 0.014, X + 0.024, y + h * 0.07, y + h * 0.5, z - w * 0.09, z + w * 0.09, b, **n_)
    ball(P, X + 0.008, hy + r * 0.12, z, 0.014, r * 1.12, r * 0.98, (0.2, 0.12, 0.08) if n % 3 else b, 12, 7)
    ball(P, X + 0.017, hy, z, 0.014, r * 0.95, r * 0.72, SKIN, 12, 7)                     # la faccia
    if n % 2:
        ball(P, X + 0.022, hy - r * 0.65, z, 0.012, r * 0.55, r * 0.55, (0.42, 0.36, 0.3), 9, 5)
    for s in (-1, 1):
        ball(P, X + 0.031, hy + r * 0.12, z + s * r * 0.28, 0.004, r * 0.1, r * 0.13, BLACK, 6, 4)
    ball(P, X + 0.03, y + h * 0.36, z + w * 0.13, 0.012, h * 0.05, w * 0.05, SKIN, 7, 5)  # la mano che benedice
    gbox(P, X + 0.02, X + 0.036, y + h * 0.25, y + h * 0.4, z - w * 0.25, z - w * 0.09, (0.55, 0.12, 0.1), **n_)
    gbox(P, X + 0.036, X + 0.039, y + h * 0.27, y + h * 0.38, z - w * 0.18, z - w * 0.16, GOLD_L, **n_)


def candela(P, L, x, y, z, h, r=0.008):
    tube(P, (x, y, z), (x, y + h, z), r, WAX, 6, **n_)
    ball(L, x, y + h + r * 2.4, z, r * 1.1, r * 2.6, r * 1.1, FLAME, 6, 5)


def croce(P, x, y, z, h, c=GOLD_L, t=0.02):
    """la croce ortodossa, piatta, che guarda +x"""
    gbox(P, x - t, x + t, y, y + h, z - h * 0.05, z + h * 0.05, c, **n_)
    gbox(P, x - t, x + t, y + h * 0.6, y + h * 0.69, z - h * 0.29, z + h * 0.29, c, **n_)
    gbox(P, x - t, x + t, y + h * 0.8, y + h * 0.87, z - h * 0.15, z + h * 0.15, c, **n_)
    gbox(P, x - t, x + t, y + h * 0.27, y + h * 0.34, z - h * 0.17, z + h * 0.17, c, rot=(0.35, 0, 0), **n_)


def iconostasi():
    """la parete delle icone, 7,7 × 4: porte regali d'oro, tre file di santi; a destra (−z) la porticina è aperta"""
    r, col, P, _ = start('iconostasi', 700)
    L = fk.Part(701)
    W = 3.85
    gap = (-2.35, -1.45)                                                                   # da qui si passa dietro
    for a, b in ((-W, gap[0]), (gap[1], W)):
        gbox(P, -0.12, 0.05, 0, 2.3, a, b, WOOD, **n_)
        gbox(P, -0.12, 0.12, 0, 0.16, a, b, WOOD_D, **n_)
        gcol(f'col_{a:.0f}', -0.14, 0.12, 0, 2.3, a, b, r, col)
    gbox(P, -0.12, 0.05, 2.3, 3.75, -W, W, WOOD, **n_)
    gcol('col_sopra', -0.14, 0.12, 2.3, 4, -W, W, r, col)
    for y in (2.3, 3.05, 3.72):                                                            # i cornicioni dorati
        gbox(P, -0.14, 0.13, y, y + 0.09, -W, W, GOLD, **n_)
        for i in range(39):
            ball(P, 0.13, y + 0.045, -3.8 + i * 0.2, 0.02, 0.025, 0.045, GOLD_L, 6, 4)
    for z in (-3.75, -2.42, -1.38, -0.72, 0.72, 1.42, 2.4, 3.75):                          # le colonnine tortili
        gcyl(P, 0.1, -z if False else z, 0.16, 2.3, 0.05, GOLD, seg=9, **n_)
        for i in range(14):
            a = i * 0.9
            ball(P, 0.1 + math.cos(a) * 0.045, 0.3 + i * 0.14, z + math.sin(a) * 0.045, 0.022, 0.045, 0.022, GOLD_L, 6, 4)
    # le porte regali: due ante d'oro traforate, le icone piccole, la tenda rossa dietro
    gbox(P, 0.0, 0.06, 0.16, 2.2, -0.66, 0.66, WINE, **n_)
    for s in (-1, 1):
        z0, z1 = sorted((s * 0.015, s * 0.64))
        for y in (0.2, 0.95, 1.6):
            gbox(P, 0.06, 0.11, y, y + 0.06, z0, z1, GOLD, **n_)
        for z in (z0, z1 - 0.05):
            gbox(P, 0.06, 0.11, 0.2, 1.62, z, z + 0.05, GOLD, **n_)
        for i in range(5):                                                                 # l'arco che sale al centro
            gbox(P, 0.06, 0.11, 1.62, 1.72 + 0.09 * (4 - i), s * (0.07 + i * 0.13) - 0.06, s * (0.07 + i * 0.13) + 0.06, GOLD, **n_)
        for i in range(3):
            for j in range(3):
                ring(P, (0.09, 0.36 + j * 0.23, s * (0.14 + i * 0.185)), 0.08, 0.012, GOLD_L, 'x', 10, 4, **n_)
        santo(P, 0.07, 1.03, s * 0.33, 0.42, 0.55, 2 if s > 0 else 5)
    croce(P, 0.1, 2.05, 0, 0.24)
    # le icone grandi in basso
    for i, z in enumerate((-3.08, -1.05, 1.07, 3.08)):
        w = 1.0 if abs(z) > 2 else 0.5
        gbox(P, 0.05, 0.07, 0.25, 0.7, z - w / 2, z + w / 2, WOOD_L, **n_)
        croce(P, 0.075, 0.31, z, 0.32, GOLD, 0.012)
        santo(P, 0.06, 0.82, z, w, 1.32, i + 1)
    santo(P, 0.06, 0.3, 1.91, 0.85, 1.85, 7)                                               # la porticina chiusa, dipinta
    # la porticina aperta: l'anta girata di lato e la tenda raccolta
    gbox(P, -0.95, -0.12, 0.05, 2.25, gap[0] - 0.05, gap[0], WOOD_L, **n_)
    for i in range(4):
        tube(P, (-0.06, 2.26, gap[1] - 0.03 - i * 0.05), (-0.06, 0.3, gap[1] - 0.02 - i * 0.025), 0.03, WINE, 6, **n_)
    # le due file sopra: le feste e gli apostoli
    for i in range(13):
        santo(P, 0.05, 2.42, -3.48 + i * 0.58, 0.46, 0.6, i)
    for i in range(11):
        santo(P, 0.05, 3.17, -3.4 + i * 0.68, 0.52, 0.52, i * 2 + 3)
    for s in (-1, 1):                                                                      # i lumini appesi
        for z in (1.07, 3.08):
            tube(P, (0.12, 2.3, s * z), (0.26, 2.2, s * z), 0.007, BRASS, 5, **n_)
            tube(P, (0.26, 2.2, s * z), (0.26, 1.98, s * z), 0.005, BRASS, 5, **n_)
            gcyl(P, 0.26, s * z, 1.88, 1.98, 0.045, (0.55, 0.08, 0.08), seg=10, r1=0.055, **n_)
            ball(L, 0.26, 2.0, s * z, 0.02, 0.04, 0.02, FLAME, 7, 5)
    P.make('iconostasi', r, col)
    L.make('luce_lumini', r, col)


def candelabro():
    """il candelabro a sabbia: vassoio tondo d'ottone su piede tornito, venti candele di cera; alto 1"""
    r, col, P, rnd = start('candelabro-chiesa', 710)
    L = fk.Part(711)
    for y0, y1, a, b in ((0, 0.05, 0.2, 0.18), (0.05, 0.1, 0.13, 0.06), (0.1, 0.72, 0.028, 0.028), (0.72, 0.84, 0.05, 0.27), (0.84, 0.92, 0.29, 0.3)):
        gcyl(P, 0, 0, y0, y1, a, BRASS, seg=20, r1=b, **n_)
    for y in (0.24, 0.44, 0.62):
        ball(P, 0, y, 0, 0.05, 0.035, 0.05, GOLD, 12, 6)
    gcyl(P, 0, 0, 0.9, 0.926, 0.275, (0.66, 0.56, 0.38), seg=20, **n_)
    for i in range(20):
        a = i * 2.399
        q = 0.05 + 0.2 * math.sqrt((i + 0.5) / 20)
        candela(P, L, math.cos(a) * q, 0.92, math.sin(a) * q, rnd.uniform(0.08, 0.24))
    P.make('candelabro', r, col)
    L.make('luce_fiamme', r, col)
    gcol('col_corpo', -0.25, 0.25, 0, 0.95, -0.25, 0.25, r, col)


def leggio():
    """il leggio col drappo ricamato e l'icona della festa da baciare; l'icona sta inclinata verso +x"""
    r, col, P, _ = start('leggio-chiesa', 720)
    gbox(P, -0.24, 0.24, 0, 0.06, -0.28, 0.28, WOOD_D, **n_)
    gbox(P, -0.18, 0.18, 0.06, 1.02, -0.22, 0.22, WOOD, **n_)
    gbox(P, -0.27, 0.27, 1.05, 1.1, -0.33, 0.33, WOOD_L, rot=(0, 0, -0.42), **n_)
    gbox(P, -0.28, 0.285, 1.1, 1.115, -0.26, 0.26, WINE, rot=(0, 0, -0.42), **n_)
    gbox(P, 0.255, 0.272, 0.42, 0.98, -0.26, 0.26, WINE, **n_)
    croce(P, 0.275, 0.55, 0, 0.34, GOLD_L, 0.006)
    for i in range(14):
        tube(P, (0.263, 0.43, -0.25 + i * 0.0385), (0.263, 0.36, -0.25 + i * 0.0385), 0.007, GOLD, 5, **n_)
    gbox(P, -0.17, 0.17, 1.125, 1.15, -0.14, 0.14, GOLD, rot=(0, 0, -0.42), **n_)
    gbox(P, -0.145, 0.145, 1.148, 1.158, -0.115, 0.115, ROBES[1], rot=(0, 0, -0.42), **n_)
    ball(P, -0.04, 1.176, 0, 0.055, 0.012, 0.055, GOLD_L, 12, 5)
    ball(P, -0.036, 1.184, 0, 0.034, 0.012, 0.028, SKIN, 10, 5)
    ball(P, 0.06, 1.133, 0, 0.055, 0.014, 0.075, ROBES[0], 10, 5)
    P.make('leggio', r, col)
    gcol('col_corpo', -0.25, 0.28, 0, 1.2, -0.3, 0.3, r, col)


def altare():
    """la santa mensa: tovaglia bianca e oro, il vangelo, la croce da tavolo, il tabernacolo; 1 × 1,4 × 1"""
    r, col, P, _ = start('altare-chiesa', 730)
    gbox(P, -0.5, 0.5, 0.02, 1, -0.7, 0.7, LINEN, taper=-0.02, **n_)
    gbox(P, -0.53, 0.53, 1, 1.03, -0.73, 0.73, GOLD, **n_)
    gbox(P, -0.525, 0.525, 0.06, 0.12, -0.725, 0.725, GOLD, **n_)
    for s in (-1, 1):
        croce(P, s * 0.515, 0.3, 0, 0.5, GOLD, 0.012)
    gbox(P, -0.4, -0.1, 1.03, 1.3, -0.17, 0.17, GOLD, **n_)                                 # il tabernacolo, una chiesetta
    gbox(P, -0.36, -0.14, 1.3, 1.42, -0.12, 0.12, GOLD_L, taper=0.3, **n_)
    ball(P, -0.25, 1.48, 0, 0.07, 0.09, 0.07, GOLD_L, 10, 6)
    croce(P, -0.25, 1.55, 0, 0.18, GOLD_L, 0.008)
    gbox(P, -0.1, -0.09, 1.07, 1.24, -0.07, 0.07, WOOD_D, **n_)
    gbox(P, 0.08, 0.4, 1.03, 1.09, -0.12, 0.12, WINE, **n_)                                 # il vangelo
    gbox(P, 0.09, 0.39, 1.09, 1.1, -0.11, 0.11, GOLD, **n_)
    gbox(P, 0.095, 0.385, 1.04, 1.08, -0.122, 0.122, CREAM, **n_)
    P.make('altare', r, col)
    gcol('col_corpo', -0.52, 0.52, 0, 1.05, -0.72, 0.72, r, col)


def banco_candele():
    """il banco delle candele all'ingresso: fasci di candele per misura, iconcine, la cassetta delle offerte; largo 1,5"""
    r, col, P, rnd = start('banco-candele', 740)
    gbox(P, -0.3, 0.3, 0, 0.82, -0.75, 0.75, WOOD, **n_)
    gbox(P, -0.34, 0.34, 0.82, 0.87, -0.79, 0.79, WOOD_L, **n_)
    for z in (-0.5, 0, 0.5):
        gbox(P, 0.3, 0.315, 0.12, 0.72, z - 0.2, z + 0.2, WOOD_D, **n_)
    for k in range(4):                                                                     # i cassettini delle candele
        z = -0.6 + k * 0.23
        gbox(P, -0.2, 0.28, 0.87, 0.93, z - 0.1, z + 0.1, WOOD_D, **n_)
        for i in range(9):
            y = 0.935 + rnd.random() * 0.03
            tube(P, (-0.18, y, z - 0.08 + i * 0.02), (0.05 + k * 0.06, y, z - 0.08 + i * 0.02), 0.007 + k * 0.001, WAX, 5, **n_)
        gbox(P, 0.28, 0.284, 0.875, 0.925, z - 0.05, z + 0.05, WHITE, **n_)
    gbox(P, -0.12, 0.12, 0.87, 1.1, 0.42, 0.68, WOOD, **n_)                                 # la cassetta, vuota
    gbox(P, -0.13, 0.13, 1.1, 1.12, 0.41, 0.69, BRASS, **n_)
    gbox(P, -0.05, 0.05, 1.119, 1.123, 0.54, 0.56, BLACK, **n_)
    gbox(P, 0.12, 0.13, 0.95, 1.02, 0.52, 0.58, BRASS, **n_)
    for i in range(3):
        santo(P, -0.3, 0.9 + (i % 2) * 0.02, -0.5 + i * 0.32, 0.2, 0.28, i + 4)
    P.make('banco', r, col)
    gcol('col_corpo', -0.34, 0.34, 0, 0.95, -0.78, 0.78, r, col)


def scrivania_sindaco():
    """la scrivania del sindaco, di noce col piano di cuoio: lampada verde, telefono, bandierina, carte; 1 × 2,2. Si sta a −x"""
    r, col, P, rnd = start('scrivania-sindaco', 750)
    L = fk.Part(751)
    for s in (-1, 1):
        gbox(P, -0.46, 0.46, 0.05, 0.74, s * 0.78 - 0.27, s * 0.78 + 0.27, WOOD, **n_)
        gbox(P, -0.48, 0.48, 0, 0.06, s * 0.78 - 0.29, s * 0.78 + 0.29, WOOD_D, **n_)
        for j in range(3):
            y = 0.12 + j * 0.2
            gbox(P, -0.475, -0.46, y, y + 0.17, s * 0.78 - 0.22, s * 0.78 + 0.22, WOOD_L, **n_)
            gbox(P, -0.49, -0.475, y + 0.075, y + 0.095, s * 0.78 - 0.05, s * 0.78 + 0.05, BRASS, **n_)
        gbox(P, 0.46, 0.475, 0.14, 0.66, s * 0.78 - 0.19, s * 0.78 + 0.19, WOOD_L, **n_)
        gbox(P, 0.475, 0.485, 0.2, 0.6, s * 0.78 - 0.13, s * 0.78 + 0.13, WOOD, **n_)
    gbox(P, 0.38, 0.44, 0.12, 0.74, -0.52, 0.52, WOOD, **n_)
    gbox(P, -0.5, 0.5, 0.74, 0.79, -1.1, 1.1, WOOD_L, **n_)
    gbox(P, -0.4, 0.4, 0.785, 0.803, -0.95, 0.95, (0.12, 0.26, 0.17), **n_)
    # la lampada da banchiere
    gcyl(P, 0.2, 0.62, 0.79, 0.81, 0.09, BRASS, seg=16, **n_)
    tube(P, (0.2, 0.8, 0.62), (0.2, 1.08, 0.62), 0.011, BRASS, 8, **n_)
    gbox(P, 0.12, 0.28, 1.06, 1.15, 0.46, 0.78, (0.08, 0.4, 0.22), taper=0.3, **n_)
    gbox(L, 0.14, 0.26, 1.052, 1.062, 0.48, 0.76, (1, 0.85, 0.55), **n_)
    # il telefono grigio, la bandierina, le carte
    gbox(P, -0.08, 0.14, 0.79, 0.87, -0.86, -0.66, STEEL_D, taper=0.12, **n_)
    disc(P, 0.02, 0.872, -0.76, 0.06, CREAM, 'y', 0.006, 14)
    tube(P, (0.1, 0.915, -0.9), (0.1, 0.915, -0.62), 0.02, STEEL_D, 8, **n_)
    for z in (-0.88, -0.64):
        ball(P, 0.1, 0.9, z, 0.032, 0.025, 0.032, STEEL_D, 9, 5)
    gcyl(P, 0.3, 0.05, 0.79, 0.81, 0.04, BRASS, seg=12, **n_)
    tube(P, (0.3, 0.8, 0.05), (0.3, 1.08, 0.05), 0.004, BRASS, 6, **n_)
    for i, c in enumerate(((0.14, 0.26, 0.55), (0.85, 0.68, 0.18), (0.6, 0.12, 0.1))):
        gbox(P, 0.297, 0.303, 0.97, 1.07, 0.05 + i * 0.055, 0.105 + i * 0.055, c, **n_)
    for i in range(7):
        gbox(P, -0.32 + rnd.random() * 0.02, -0.03 + rnd.random() * 0.02, 0.804 + i * 0.004, 0.807 + i * 0.004, -0.16, 0.06, WHITE, rot=(0, rnd.uniform(-0.15, 0.15), 0), **n_)
    gbox(P, -0.3, 0.02, 0.794, 0.85, 0.72, 0.94, WINE, **n_)
    gbox(P, -0.28, 0.03, 0.85, 0.89, 0.73, 0.95, GREEN, rot=(0, 0.1, 0), **n_)
    P.make('scrivania', r, col)
    L.make('luce_lampada', r, col)
    gcol('col_corpo', -0.5, 0.5, 0, 0.8, -1.1, 1.1, r, col)


def ritratto_sindaco():
    """il ritratto ufficiale del sindaco con la fascia tricolore, a muro: 1,1 × 1,5; origine al centro"""
    r, col, P, _ = start('ritratto-sindaco', 760)
    gbox(P, 0, 0.06, -0.75, 0.75, -0.55, 0.55, GOLD, **n_)
    gbox(P, 0.05, 0.075, -0.68, 0.68, -0.48, 0.48, GOLD_L, **n_)
    gbox(P, 0.06, 0.08, -0.63, 0.63, -0.43, 0.43, (0.24, 0.19, 0.14), **n_)
    ball(P, 0.08, -0.33, 0, 0.05, 0.33, 0.38, (0.13, 0.14, 0.2), 16, 9)
    gbox(P, 0.07, 0.115, -0.63, -0.4, -0.38, 0.38, (0.13, 0.14, 0.2), **n_)
    gbox(P, 0.115, 0.13, -0.33, -0.02, -0.06, 0.06, WHITE, **n_)
    gbox(P, 0.125, 0.138, -0.36, -0.05, -0.022, 0.022, WINE, **n_)
    for i, c in enumerate(((0.14, 0.26, 0.55), (0.85, 0.68, 0.18), (0.6, 0.12, 0.1))):    # la fascia
        gbox(P, 0.11, 0.142 + i * 0.001, -0.34 - i * 0.055, -0.285 - i * 0.055, -0.4, 0.36, c, rot=(0.62, 0, 0), **n_)
    ball(P, 0.1, 0.2, 0, 0.06, 0.2, 0.155, SKIN, 14, 9)
    ball(P, 0.09, 0.09, 0, 0.055, 0.11, 0.15, SKIN, 12, 7)                                  # il doppio mento
    for s in (-1, 1):
        ball(P, 0.085, 0.24, s * 0.15, 0.05, 0.1, 0.035, (0.36, 0.34, 0.33), 9, 6)          # capelli solo ai lati
        ball(P, 0.155, 0.235, s * 0.06, 0.008, 0.014, 0.02, BLACK, 7, 4)
        gbox(P, 0.15, 0.163, 0.27, 0.285, s * 0.06 - 0.035, s * 0.06 + 0.035, (0.25, 0.22, 0.2), rot=(s * 0.15, 0, 0), **n_)
        ball(P, 0.15, 0.115, s * 0.045, 0.02, 0.02, 0.05, (0.25, 0.22, 0.2), 9, 5)          # i baffi
    ball(P, 0.165, 0.175, 0, 0.022, 0.04, 0.028, (0.78, 0.5, 0.38), 9, 5)
    P.make('ritratto', r, col)


# ============================================================ la roba da rubare (origine alla base, davanti +z)
def candeliere():
    """candeliere d'argento a tre braccia, 0,34"""
    r, col, P, _ = start('bottino-candeliere', 770)
    for y0, y1, a, b in ((0, 0.012, 0.066, 0.062), (0.012, 0.035, 0.05, 0.016), (0.035, 0.2, 0.009, 0.008)):
        gcyl(P, 0, 0, y0, y1, a, SILVER, seg=18, r1=b, **n_)
    for y, q in ((0.05, 0.018), (0.1, 0.014), (0.15, 0.017), (0.2, 0.014)):
        ball(P, 0, y, 0, q, q * 0.75, q, SILVER_L, 12, 6)
    for x, y in ((-0.1, 0.24), (0, 0.27), (0.1, 0.24)):
        if x:
            line(P, [(0, 0.17, 0), (x * 0.5, 0.155, 0), (x * 0.92, 0.175, 0), (x, y - 0.015, 0)], 0.006, SILVER, 7, **n_)
        else:
            tube(P, (0, 0.2, 0), (0, y, 0), 0.007, SILVER, 7, **n_)
        gcyl(P, x, 0, y - 0.015, y - 0.008, 0.024, SILVER_L, seg=14, r1=0.028, **n_)
        gcyl(P, x, 0, y - 0.008, y + 0.012, 0.012, SILVER, seg=10, r1=0.015, **n_)
        tube(P, (x, y + 0.01, 0), (x, y + 0.055, 0), 0.0085, LINEN, 8, **n_)
        tube(P, (x, y + 0.055, 0), (x, y + 0.065, 0), 0.0015, BLACK, 4, **n_)
    P.make('candeliere', r, col)


def calice():
    """il calice della messa: argento dorato, le pietre rosse e blu, 0,26"""
    r, col, P, _ = start('bottino-calice', 780)
    for y0, y1, a, b in ((0, 0.014, 0.068, 0.066), (0.014, 0.045, 0.052, 0.014), (0.045, 0.13, 0.01, 0.01), (0.13, 0.165, 0.014, 0.048),
                         (0.165, 0.25, 0.048, 0.056)):
        gcyl(P, 0, 0, y0, y1, a, GOLD, seg=22, r1=b, **n_)
    ball(P, 0, 0.088, 0, 0.026, 0.017, 0.026, GOLD_L, 14, 7)
    ring(P, (0, 0.25, 0), 0.055, 0.0035, GOLD_L, 'y', 24, 6, **n_)
    gcyl(P, 0, 0, 0.246, 0.2485, 0.051, (0.22, 0.05, 0.07), seg=20, **n_)
    for i in range(8):
        a = TAU * i / 8
        ball(P, math.sin(a) * 0.052, 0.2, math.cos(a) * 0.052, 0.008, 0.011, 0.008, ((0.6, 0.05, 0.08), (0.08, 0.15, 0.5))[i % 2], 8, 5)
        ball(P, math.sin(a) * 0.06, 0.013, math.cos(a) * 0.06, 0.006, 0.006, 0.006, GOLD_L, 7, 4)
    P.make('calice', r, col)


def timbri():
    """i timbri del municipio: la rastrelliera di legno coi sei timbri tondi e il tampone viola, 0,3"""
    r, col, P, _ = start('bottino-timbri', 790)
    gbox(P, -0.15, 0.15, 0, 0.018, -0.07, 0.07, WOOD_D, **n_)
    for s in (-1, 1):
        gbox(P, s * 0.142 - 0.006, s * 0.142 + 0.006, 0.018, 0.11, -0.055, 0.01, WOOD, **n_)
    gbox(P, -0.14, 0.14, 0.088, 0.1, -0.055, 0.008, WOOD, **n_)
    for i in range(6):
        x = -0.112 + i * 0.045
        gcyl(P, x, -0.023, 0.035, 0.052, 0.017, (0.45, 0.08, 0.09) if i % 2 else (0.15, 0.16, 0.2), seg=12, **n_)
        gcyl(P, x, -0.023, 0.052, 0.115, 0.009, WOOD_L, seg=9, r1=0.007, **n_)
        ball(P, x, 0.125, -0.023, 0.014, 0.016, 0.014, WOOD_L, 9, 6)
    gbox(P, -0.09, 0.03, 0.018, 0.034, 0.018, 0.062, STEEL_D, **n_)
    gbox(P, -0.082, 0.022, 0.033, 0.037, 0.023, 0.057, (0.24, 0.14, 0.44), **n_)
    gcyl(P, 0.09, 0.04, 0.018, 0.05, 0.02, (0.24, 0.14, 0.44), seg=10, **n_)
    gcyl(P, 0.09, 0.04, 0.05, 0.06, 0.012, BLACK, seg=8, **n_)
    P.make('timbri', r, col)


def cassetta_soldi():
    """la cassa dei soldi del mercato: cassetta di ferro verde ammaccata, strabordante di lei, 0,36"""
    r, col, P, rnd = start('bottino-cassettaSoldi', 800)
    G, GD = (0.2, 0.34, 0.24), (0.13, 0.23, 0.17)
    gbox(P, -0.18, 0.18, 0.004, 0.13, -0.125, 0.125, G, taper=-0.02, **n_)
    gbox(P, -0.185, 0.185, 0.12, 0.134, -0.13, 0.13, GD, **n_)
    for i in range(8):                                                                     # i mazzetti che tengono su il coperchio
        x = -0.15 + (i % 4) * 0.095
        z = -0.06 + (i // 4) * 0.1
        c = ((0.5, 0.62, 0.48), (0.66, 0.5, 0.42), (0.48, 0.52, 0.66))[i % 3]
        gbox(P, x - 0.036, x + 0.036, 0.13, 0.15 + rnd.random() * 0.015, z - 0.05, z + 0.055, c, rot=(0, rnd.uniform(-0.3, 0.3), 0), **n_)
    gbox(P, -0.183, 0.183, 0.165, 0.19, -0.128, 0.128, G, rot=(-0.12, 0, 0), taper=0.03, **n_)
    tube(P, (-0.05, 0.19, 0), (-0.05, 0.215, 0), 0.006, CHROME, 6, **n_)
    tube(P, (0.05, 0.19, 0), (0.05, 0.215, 0), 0.006, CHROME, 6, **n_)
    tube(P, (-0.055, 0.215, 0), (0.055, 0.215, 0), 0.008, BLACK, 8, **n_)
    gbox(P, -0.022, 0.022, 0.07, 0.12, 0.128, 0.142, BRASS, **n_)
    gbox(P, -0.004, 0.004, 0.08, 0.098, 0.141, 0.144, BLACK, **n_)
    gbox(P, 0.06, 0.15, 0.04, 0.09, 0.127, 0.13, CREAM, **n_)
    for i in range(5):
        disc(P, -0.13 + i * 0.03, 0.03 + (i % 2) * 0.02, 0.128, 0.011, BRASS, t=0.003, seg=10)
    P.make('cassetta', r, col)


ASSETS = {
    'iconostasi': iconostasi, 'candelabro-chiesa': candelabro, 'leggio-chiesa': leggio, 'altare-chiesa': altare,
    'banco-candele': banco_candele, 'scrivania-sindaco': scrivania_sindaco, 'ritratto-sindaco': ritratto_sindaco,
    'bottino-candeliere': candeliere, 'bottino-calice': calice, 'bottino-timbri': timbri,
    'bottino-cassettaSoldi': cassetta_soldi,
}


def run(base, only=None):
    import vk
    return vk.run_assets(ASSETS, base, only)
