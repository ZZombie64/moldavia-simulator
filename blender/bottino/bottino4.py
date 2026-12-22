# La radio sovietica che suona nelle case finché non la rubi (Phil, 22 dicembre): portatile degli anni 80 ancora in
# servizio nei 90, impiallacciata, scala luminosa, tasti delle onde, griglia d'alluminio. Marca inventata, «НИСТРУ».
# Coordinate del gioco (x, y su, z), origine alla base, davanti +z; il lato più lungo è `size` in shared/src/items.ts.
# Si lancia: bottino4.run(cartella blender/, [id...]).
import math, builtins
import sputnik as S
from mathutils import Matrix
from bottino import ball, disc, k, BLACK, DARK, SILVER, CHROME, GOLD, WHITE, RED
fk = builtins.fk
gbox, gcyl, gtube = S.gbox, S.gcyl, S.gtube

WOOD = (0.44, 0.23, 0.11)
WOOD_D = (0.31, 0.15, 0.07)
LEATHER = (0.13, 0.09, 0.07)
ALU = (0.7, 0.7, 0.67)


def radio():
    r, col = fk.root('bottino-radioSovietica')
    P = fk.Part(500)
    W, H, D = 0.18, 0.235, 0.05
    # la cassa: guscio nero, fianchi di legno con le venature, piedini
    gbox(P, -W + 0.012, W - 0.012, 0.008, H, -D, D - 0.006, DARK, **k)
    for s in (-1, 1):
        gbox(P, s * (W - 0.006) - 0.008, s * (W - 0.006) + 0.008, 0.006, H + 0.004, -D - 0.003, D + 0.003, WOOD, **k)
        for i, z in enumerate((-0.034, -0.018, 0.001, 0.02, 0.037)):
            gbox(P, s * (W + 0.0025) - 0.0008, s * (W + 0.0025) + 0.0008, 0.012, H - 0.002 - 0.012 * (i % 2), z - 0.0016, z + 0.0016, WOOD_D, **k)
        for z in (-0.034, 0.034):
            gcyl(P, s * 0.14, z, 0.0, 0.01, 0.011, BLACK, seg=8, **k)
    gbox(P, -W + 0.014, W - 0.014, H - 0.004, H + 0.003, -D, D, WOOD, **k)                     # il coperchio
    # cornice cromata del davanti
    for y in (0.014, 0.142, H - 0.006):
        gbox(P, -W + 0.014, W - 0.014, y - 0.0022, y + 0.0022, D - 0.006, D + 0.001, CHROME, **k)
    # la griglia: fondo nero, stecche d'alluminio, l'altoparlante che si intravede
    gx0, gx1 = -0.16, 0.066
    gbox(P, gx0, gx1, 0.02, 0.137, D - 0.007, D - 0.005, BLACK, **k)
    disc(P, (gx0 + gx1) / 2, 0.078, D - 0.005, 0.052, (0.22, 0.19, 0.16), t=0.001, seg=22)
    disc(P, (gx0 + gx1) / 2, 0.078, D - 0.004, 0.02, (0.32, 0.27, 0.22), t=0.001, seg=14)
    for i in range(12):
        y = 0.0235 + i * 0.0098
        bent = 0.0016 if i == 4 else 0                                                          # una stecca piegata
        gbox(P, gx0, gx1, y, y + 0.0042, D - 0.003 + bent, D + 0.0015 + bent, ALU, **k)
    for x in (gx0, gx1):
        gbox(P, x - 0.002, x + 0.002, 0.018, 0.14, D - 0.005, D + 0.003, CHROME, **k)
    gbox(P, -0.157, -0.057, 0.1115, 0.1345, D, D + 0.0035, BLACK, **k)                          # la targhetta della marca
    # a destra: sintonia grande, volume e tono, la lucina rossa
    gbox(P, 0.071, 0.162, 0.018, 0.139, D - 0.007, D - 0.002, (0.2, 0.2, 0.21), **k)
    for x, y, q in ((0.117, 0.094, 0.032), (0.095, 0.039, 0.015), (0.139, 0.039, 0.015)):
        disc(P, x, y, D - 0.003, q * 1.12, CHROME, t=0.004, seg=22)
        disc(P, x, y, D, q, BLACK, t=0.012, seg=22)
        disc(P, x, y, D + 0.012, q * 0.78, ALU, t=0.0015, seg=20)
        for a in range(int(q * 700)):                                                           # la zigrinatura
            an = a * 2 * math.pi / int(q * 700)
            gbox(P, x + q * math.cos(an) - 0.0012, x + q * math.cos(an) + 0.0012, y + q * math.sin(an) - 0.0012,
                 y + q * math.sin(an) + 0.0012, D + 0.001, D + 0.011, DARK, **k)
        an = 0.9 if q > 0.02 else 2.2
        disc(P, x + q * 0.55 * math.cos(an), y + q * 0.55 * math.sin(an), D + 0.0135, q * 0.1, RED, t=0.001, seg=6)
    # la scala: cornice scura, le righe delle onde e l'ago (il vetro acceso è a parte)
    sx0, sx1, sy0, sy1 = -0.158, 0.16, 0.152, 0.22
    gbox(P, sx0 - 0.003, sx1 + 0.003, sy0 - 0.004, sy1 + 0.004, D - 0.006, D - 0.002, BLACK, **k)
    for b in range(4):
        y = sy0 + 0.011 + b * 0.0145
        gbox(P, sx0 + 0.028, sx1 - 0.01, y - 0.0006, y + 0.0006, D, D + 0.0008, DARK, **k)
        for i in range(27):
            x = sx0 + 0.032 + i * 0.0104
            h = 0.006 if i % 5 == b % 5 else 0.003
            gbox(P, x - 0.0006, x + 0.0006, y, y + h, D, D + 0.0008, DARK, **k)
        gbox(P, sx0 + 0.007, sx0 + 0.021, y - 0.002, y + 0.005, D, D + 0.0008, RED if b == 1 else DARK, **k)
    gbox(P, 0.032, 0.0342, sy0 + 0.002, sy1 - 0.002, D + 0.001, D + 0.003, RED, **k)
    # sopra: i tasti delle onde (uno premuto), il maniglione di similpelle, l'antenna aperta
    for i in range(7):
        x = -0.128 + i * 0.021
        dn = 0.005 if i == 2 else 0
        gbox(P, x - 0.009, x + 0.009, H, H + 0.013 - dn, 0.016, 0.04, WHITE if i else RED, **k)
    for s in (-1, 1):
        gtube(P, (s * 0.15, H - 0.004, -0.008), (s * 0.15, H + 0.032, -0.008), 0.0065, CHROME, seg=8, **k)
        gtube(P, (s * 0.15, H + 0.03, -0.008), (s * 0.118, H + 0.047, -0.008), 0.0065, CHROME, seg=8, **k)
    gbox(P, -0.12, 0.12, H + 0.04, H + 0.054, -0.021, 0.005, LEATHER, **k)
    for i in range(9):
        gbox(P, -0.1 + i * 0.025, -0.096 + i * 0.025, H + 0.0535, H + 0.0555, -0.018, 0.002, (0.32, 0.22, 0.15), **k)
    a = (0.155, H + 0.004, -0.038)
    ball(P, *a, 0.009, 0.009, 0.009, CHROME, seg=8, rings=4)
    dx, dy, at = -0.5, 0.86, a
    for n, (ln, q) in enumerate(((0.09, 0.0036), (0.08, 0.0027), (0.07, 0.0018))):
        b = (at[0] + dx * ln, at[1] + dy * ln, at[2])
        gtube(P, at, b, q, CHROME, seg=6, **k)
        at = b
    ball(P, *at, 0.0045, 0.0045, 0.0045, CHROME, seg=6, rings=3)
    # dietro: lo sportello delle pile, le viti, il nastro isolante che lo tiene
    gbox(P, -0.1, 0.06, 0.03, 0.11, -D - 0.002, -D, BLACK, **k)
    for i in range(6):
        gbox(P, -0.12, 0.12, 0.135 + i * 0.012, 0.14 + i * 0.012, -D - 0.0015, -D, BLACK, **k)
    gbox(P, 0.03, 0.085, 0.06, 0.078, -D - 0.0035, -D - 0.001, (0.16, 0.32, 0.55), rot=(0, 0, 0.12), **k)
    for x in (-0.15, 0.15):
        for y in (0.03, 0.21):
            disc(P, x, y, -D - 0.002, 0.004, SILVER, t=0.002, seg=8)
    P.make('radio', r, col)
    G = fk.Part(501)                                                                            # la scala accesa
    gbox(G, sx0, sx1, sy0, sy1, D - 0.003, D - 0.0002, (0.86, 0.84, 0.5), **k)
    G.make('luce_scala', r, col)
    S.text('marca', 'НИСТРУ', 0.0185, r, col, CHROME, Matrix.Translation((-0.107, 0.1165, D + 0.0042)), extrude=0.0008)
    return [r]


ASSETS = {'bottino-radioSovietica': radio}


def run(base, only=None):
    import logging, os
    logging.disable(logging.INFO)
    out = {}
    for aid, fn in ASSETS.items():
        if only and aid not in only:
            continue
        builtins.fk_new()
        fn()
        fk.lay_out()
        out[aid] = fk.export_all(os.path.join(base, aid), aid)
    return out
