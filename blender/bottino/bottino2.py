# Cinque oggetti nuovi da rubare (lista di fred, ramo `bottino-nuovo`), con gli stessi pezzi di bottino.py:
# macchina da scrivere, ferro da stiro, mangianastri doppio, scatola di medaglie, fisarmonica.
# Coordinate del gioco (x, y su, z), origine alla base, davanti +z come gli altri; il lato più lungo è `size` in
# shared/src/items.ts. Si lancia: bottino2.run(cartella blender/, [id...]).
import math, builtins
import sputnik as S
from bottino import ball, disc, k, BLACK, DARK, SILVER, CHROME, GOLD, WHITE, RED
fk = builtins.fk
gbox, gcyl, gtube = S.gbox, S.gcyl, S.gtube


# ============================================================ macchina da scrivere (la tastiera verso +z)
def macchinaScrivere():
    r, col = fk.root('bottino-macchinaScrivere')
    P = fk.Part(300)
    c = (0.33, 0.42, 0.37)       # verde grigio, smaltato
    c2 = (0.27, 0.35, 0.3)
    gbox(P, -0.2, 0.2, 0.0, 0.015, -0.17, 0.17, BLACK, **k)                       # i piedini gommati, in fila
    gbox(P, -0.2, 0.2, 0.015, 0.1, -0.17, 0.1, c, **k)                            # il corpo
    gbox(P, -0.19, 0.19, 0.015, 0.06, 0.1, 0.18, c, **k)                          # il davanti basso, sotto i tasti
    gbox(P, -0.19, 0.19, 0.055, 0.075, 0.03, 0.18, c2, rot=(-0.28, 0, 0), **k)    # il piano inclinato dei tasti
    for row in range(4):                                                         # i tasti tondi, quattro file
        z = 0.155 - row * 0.032
        y = 0.072 + row * 0.01
        n = 11 - (row == 3)
        for i in range(n):
            x = -0.15 + i * 0.03 + (row % 2) * 0.012
            gtube(P, (x, y, z), (x, y + 0.012, z), 0.011, BLACK, seg=8, **k)
            disc(P, x, y + 0.012, z, 0.009, WHITE, axis='y', t=0.002, seg=8)
    gbox(P, -0.09, 0.09, 0.064, 0.074, 0.168, 0.186, BLACK, **k)                  # la barra spaziatrice
    # il carrello in alto: il rullo nero, le due manopole, la leva per andare a capo, il foglio
    gbox(P, -0.21, 0.21, 0.1, 0.13, -0.12, -0.04, c2, **k)
    gtube(P, (-0.2, 0.15, -0.08), (0.2, 0.15, -0.08), 0.032, BLACK, seg=16, **k)
    for x in (-0.23, 0.23):
        gtube(P, (x - 0.02 if x < 0 else x, 0.15, -0.08), (x if x < 0 else x + 0.02, 0.15, -0.08), 0.026, DARK, seg=12, **k)
    gtube(P, (-0.2, 0.17, -0.05), (-0.25, 0.2, 0.0), 0.006, CHROME, seg=6, **k)
    ball(P, -0.25, 0.2, 0.0, 0.012, 0.012, 0.012, CHROME, seg=6, rings=3)
    gbox(P, -0.1, 0.1, 0.15, 0.36, -0.115, -0.112, WHITE, rot=(-0.12, 0, 0), **k)  # il foglio, scritto a metà
    for j in range(6):
        gbox(P, -0.08, 0.04 + 0.02 * (j % 3), 0.3 - j * 0.02, 0.304 - j * 0.02, -0.11, -0.108, (0.25, 0.25, 0.3),
             rot=(-0.12, 0, 0), **k)
    # dentro: il cesto dei martelletti a ventaglio, dietro il nastro rosso e nero
    for i in range(9):
        a = -0.8 + i * 0.2
        gbox(P, -0.004, 0.004, 0.1, 0.104, 0.0, 0.07, SILVER, rot=(0, a, 0), **k)
    gbox(P, -0.03, 0.03, 0.1, 0.112, -0.035, -0.025, RED, **k)
    gbox(P, -0.03, 0.03, 0.112, 0.118, -0.035, -0.025, BLACK, **k)
    for x in (-0.12, 0.12):                                                        # le bobine del nastro
        gcyl(P, x, -0.01, 0.1, 0.112, 0.03, DARK, seg=12, **k)
        gcyl(P, x, -0.01, 0.112, 0.116, 0.012, SILVER, seg=8, **k)
    P.make('macchinaScrivere', r, col)
    return [r]


# ============================================================ ferro da stiro (la punta verso +x)
def ferroStiro():
    r, col = fk.root('bottino-ferroStiro')
    P = fk.Part(310)
    c = (0.8, 0.2, 0.15)          # plastica rossa
    cream = (0.88, 0.84, 0.72)
    # la piastra di metallo, a punta verso +x: il dietro dritto e la punta un quadrato girato di 45°
    gbox(P, -0.12, 0.04, 0.0, 0.018, -0.06, 0.06, SILVER, **k)
    gbox(P, 0.04 - 0.06, 0.04 + 0.06, 0.0, 0.018, -0.06, 0.06, SILVER, rot=(0, math.pi / 4, 0), **k)
    gbox(P, -0.115, 0.03, 0.018, 0.045, -0.052, 0.052, c, **k)
    gbox(P, 0.03 - 0.045, 0.03 + 0.045, 0.018, 0.045, -0.045, 0.045, c, rot=(0, math.pi / 4, 0), **k)
    for x in (-0.07, -0.02, 0.03):                                                 # i buchi del vapore
        for z in (-0.025, 0.025):
            disc(P, x, 0.0, z, 0.004, BLACK, axis='y', t=0.001, seg=6)
    ball(P, -0.01, 0.05, 0, 0.11, 0.025, 0.05, c, seg=14, rings=6)                 # la gobba
    # il manico, la manopola della temperatura, la spia, il filo
    gtube(P, (-0.1, 0.06, 0), (-0.1, 0.12, 0), 0.016, cream, seg=8, **k)
    gtube(P, (0.06, 0.06, 0), (0.04, 0.12, 0), 0.016, cream, seg=8, **k)
    gtube(P, (-0.11, 0.125, 0), (0.05, 0.125, 0), 0.018, cream, seg=10, **k)
    gcyl(P, 0.0, 0.0, 0.07, 0.085, 0.02, BLACK, seg=12, **k)
    gbox(P, -0.003, 0.003, 0.085, 0.088, 0.0, 0.018, WHITE, **k)
    ball(P, 0.05, 0.075, 0.03, 0.006, 0.006, 0.006, (0.95, 0.6, 0.1), seg=6, rings=3)
    gtube(P, (-0.12, 0.05, 0), (-0.17, 0.03, 0.03), 0.006, BLACK, seg=6, **k)
    gtube(P, (-0.17, 0.03, 0.03), (-0.13, 0.008, 0.08), 0.006, BLACK, seg=6, **k)
    gtube(P, (-0.13, 0.008, 0.08), (-0.05, 0.008, 0.09), 0.006, BLACK, seg=6, **k)
    gbox(P, -0.05, -0.02, 0.0, 0.02, 0.08, 0.1, DARK, **k)                        # la spina
    P.make('ferroStiro', r, col)
    return [r]


# ============================================================ mangianastri doppio (davanti +z)
def mangianastri():
    r, col = fk.root('bottino-mangianastri')
    P = fk.Part(320)
    c = (0.16, 0.16, 0.18)
    gbox(P, -0.27, 0.27, 0.0, 0.24, -0.07, 0.07, c, **k)
    gbox(P, -0.275, 0.275, 0.01, 0.23, -0.065, 0.065, c, **k)
    gbox(P, -0.27, 0.27, 0.0, 0.012, -0.07, 0.07, BLACK, **k)
    gbox(P, -0.27, 0.27, 0.2, 0.215, 0.07, 0.072, SILVER, **k)                   # la striscia cromata in alto
    for x in (-0.19, 0.19):  # gli altoparlanti grandi e i tweeter
        disc(P, x, 0.1, 0.07, 0.07, SILVER, t=0.006, seg=22)
        disc(P, x, 0.1, 0.076, 0.062, BLACK, t=0.002, seg=22)
        for rr in (0.045, 0.028):
            disc(P, x, 0.1, 0.078, rr, (0.25, 0.25, 0.27), t=0.002, seg=16)
        disc(P, x, 0.1, 0.08, 0.012, SILVER, t=0.003, seg=10)
        disc(P, x, 0.19, 0.07, 0.018, SILVER, t=0.004, seg=12)
        disc(P, x, 0.19, 0.074, 0.013, BLACK, t=0.002, seg=12)
    # in mezzo: le due piastre, coi finestrini e le bobine
    for x in (-0.055, 0.055):
        gbox(P, x - 0.05, x + 0.05, 0.045, 0.125, 0.07, 0.074, (0.3, 0.3, 0.32), **k)
        gbox(P, x - 0.035, x + 0.035, 0.07, 0.1, 0.074, 0.076, (0.2, 0.24, 0.26), **k)
        for dx in (-0.017, 0.017):
            disc(P, x + dx, 0.085, 0.076, 0.009, WHITE, t=0.002, seg=8)
    # i tasti grossi sopra le piastre, il cursore della radio, le lucine del volume
    for i in range(12):
        x = -0.1 + i * 0.018
        gbox(P, x - 0.007, x + 0.007, 0.24, 0.252, 0.015, 0.05, SILVER if i % 6 else RED, **k)
    gbox(P, -0.1, 0.1, 0.14, 0.18, 0.07, 0.074, (0.55, 0.52, 0.4), **k)
    gbox(P, -0.003, 0.003, 0.142, 0.178, 0.074, 0.076, RED, **k)
    for i in range(5):
        disc(P, -0.08 + i * 0.04, 0.03, 0.07, 0.008, SILVER, t=0.006, seg=8)
    # la maniglia e l'antenna
    for x in (-0.18, 0.18):
        gbox(P, x - 0.012, x + 0.012, 0.24, 0.3, -0.015, 0.015, SILVER, **k)
    gbox(P, -0.19, 0.19, 0.29, 0.31, -0.015, 0.015, SILVER, **k)
    gtube(P, (0.24, 0.24, -0.05), (0.3, 0.52, -0.05), 0.004, CHROME, seg=5, **k)
    ball(P, 0.3, 0.52, -0.05, 0.007, 0.007, 0.007, CHROME, seg=6, rings=3)
    P.make('mangianastri', r, col)
    return [r]


# ============================================================ scatola di medaglie (aperta, il coperchio dietro)
def medaglie():
    r, col = fk.root('bottino-medaglie')
    P = fk.Part(330)
    wood = (0.35, 0.18, 0.1)
    vel = (0.55, 0.06, 0.08)
    gbox(P, -0.1, 0.1, 0.0, 0.045, -0.065, 0.065, wood, **k)
    gbox(P, -0.092, 0.092, 0.036, 0.042, -0.057, 0.057, vel, **k)                  # il velluto rosso
    # il coperchio aperto, appoggiato indietro, col velluto dentro
    gbox(P, -0.1, 0.1, 0.05, 0.16, -0.078, -0.068, wood, rot=(-0.3, 0, 0), **k)
    gbox(P, -0.09, 0.09, 0.06, 0.15, -0.068, -0.064, vel, rot=(-0.3, 0, 0), **k)
    for x0, x1, z0, z1 in ((-0.1, 0.1, 0.058, 0.066), (-0.1, 0.1, -0.066, -0.058),   # il filo d'ottone sul bordo
                           (-0.101, -0.093, -0.066, 0.066), (0.093, 0.101, -0.066, 0.066)):
        gbox(P, x0, x1, 0.04, 0.047, z0, z1, GOLD, **k)
    # le medaglie: nastrino a pentagono e la medaglia sotto, una con la stella
    RIB = [((0.85, 0.2, 0.15), (0.95, 0.85, 0.2)), ((0.2, 0.3, 0.6), (0.92, 0.9, 0.86)), ((0.85, 0.6, 0.15), (0.1, 0.1, 0.1))]
    for i, x in enumerate((-0.06, 0.0, 0.06)):
        a, b = RIB[i]
        gbox(P, x - 0.018, x + 0.018, 0.042, 0.046, -0.04, -0.005, a, **k)
        gbox(P, x - 0.005, x + 0.005, 0.046, 0.047, -0.04, -0.005, b, **k)
        if i == 1:
            for j in range(5):                                                     # la stella
                an = j * 2 * math.pi / 5
                gbox(P, x - 0.005, x + 0.005, 0.042, 0.05, 0.0, 0.03, GOLD, rot=(0, an, 0), **k)
        else:
            gcyl(P, x, 0.018, 0.042, 0.05, 0.017, GOLD if i == 0 else SILVER, seg=14, **k)
            gcyl(P, x, 0.018, 0.05, 0.052, 0.01, (0.7, 0.5, 0.15) if i == 0 else (0.5, 0.5, 0.52), seg=10, **k)
    # una spilla piccola in un angolo
    gcyl(P, 0.075, 0.045, 0.042, 0.048, 0.009, RED, seg=10, **k)
    P.make('medaglie', r, col)
    return [r]


# ============================================================ fisarmonica (la tastiera verso +z, in piedi)
def fisarmonica():
    r, col = fk.root('bottino-fisarmonica')
    P = fk.Part(340)
    body = (0.7, 0.12, 0.12)       # rosso perlato
    bel = (0.12, 0.12, 0.14)
    # le due casse in piedi, ai lati, e il mantice a pieghe in mezzo (bianco e nero)
    gbox(P, -0.24, -0.15, 0.0, 0.42, -0.1, 0.1, body, **k)
    gbox(P, 0.15, 0.24, 0.0, 0.42, -0.1, 0.1, body, **k)
    for i in range(10):
        x = -0.15 + i * 0.03
        gbox(P, x, x + 0.015, 0.01, 0.41, -0.095, 0.095, bel, **k)
        gbox(P, x + 0.015, x + 0.03, 0.02, 0.4, -0.085, 0.085, WHITE if i % 2 else (0.85, 0.15, 0.15), **k)
    for x in (-0.15, 0.15):                                                        # le cornici cromate
        gbox(P, x - 0.006, x + 0.006, 0.0, 0.42, -0.102, 0.102, CHROME, **k)
    # a destra la tastiera: tasti bianchi lunghi e neri corti, verso +z
    gbox(P, 0.24, 0.28, 0.04, 0.4, -0.04, 0.1, (0.9, 0.88, 0.82), **k)
    for j in range(14):
        y = 0.05 + j * 0.025
        gbox(P, 0.26, 0.29, y, y + 0.021, -0.035, 0.098, WHITE, **k)
        if j % 7 not in (2, 6):
            gbox(P, 0.285, 0.3, y + 0.016, y + 0.03, -0.03, 0.05, BLACK, **k)
    # a sinistra i bassi: file di bottoni
    for i in range(5):
        for j in range(6):
            y, z = 0.12 + j * 0.035, -0.06 + i * 0.03
            gtube(P, (-0.24, y, z), (-0.255, y, z), 0.008, WHITE if (i + j) % 5 else BLACK, seg=8, **k)
    # la griglia sopra la tastiera, le fibbie, le cinghie di cuoio e la scritta a lustrini (solo un motivo)
    for j in range(6):
        gbox(P, 0.15, 0.24, 0.3 + j * 0.018, 0.306 + j * 0.018, 0.1, 0.104, CHROME, **k)
    for y in (0.12, 0.3):
        gbox(P, -0.02, 0.02, y, y + 0.03, -0.102, 0.102, CHROME, **k)
    leather = (0.3, 0.17, 0.08)
    gtube(P, (0.12, 0.43, -0.06), (0.12, 0.02, -0.11), 0.012, leather, seg=6, **k)
    gtube(P, (-0.12, 0.43, -0.06), (-0.12, 0.02, -0.11), 0.012, leather, seg=6, **k)
    for i in range(7):
        ball(P, 0.195, 0.08 + i * 0.03, 0.102, 0.006, 0.006, 0.003, GOLD, seg=6, rings=3)
    P.make('fisarmonica', r, col)
    return [r]


ASSETS = {'bottino-macchinaScrivere': macchinaScrivere, 'bottino-ferroStiro': ferroStiro,
          'bottino-mangianastri': mangianastri, 'bottino-medaglie': medaglie, 'bottino-fisarmonica': fisarmonica}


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
