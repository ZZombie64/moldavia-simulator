# Altri cinque oggetti da rubare (Phil, 22 dicembre), coi pezzi di bottino.py: binocolo militare, violino con
# l'archetto, videogioco tascabile, proiettore di filmini, matrioske.
# Coordinate del gioco (x, y su, z), origine alla base, davanti +z; il lato più lungo è `size` in shared/src/items.ts.
# Si lancia: bottino3.run(cartella blender/, [id...]).
import math, builtins
import sputnik as S
from mathutils import Matrix
from bottino import ball, disc, k, BLACK, DARK, SILVER, CHROME, GOLD, WHITE, RED
fk = builtins.fk
gbox, gcyl, gtube = S.gbox, S.gcyl, S.gtube


# ============================================================ binocolo militare (sdraiato, le lenti grandi verso +z)
def binocolo():
    r, col = fk.root('bottino-binocolo')
    P = fk.Part(400)
    c = (0.27, 0.32, 0.2)          # verde esercito
    c2 = (0.2, 0.24, 0.15)
    for s in (-1, 1):
        x = 0.048 * s
        gtube(P, (x, 0.042, -0.02), (x, 0.042, 0.075), 0.034, c, seg=16, r1=0.04, **k)   # il tubo, più largo davanti
        gtube(P, (x, 0.042, 0.07), (x, 0.042, 0.088), 0.043, BLACK, seg=16, **k)         # la ghiera di gomma
        disc(P, x, 0.042, 0.088, 0.035, (0.3, 0.2, 0.42), t=0.002, seg=16)               # la lente, viola
        ball(P, x - 0.01, 0.054, 0.09, 0.011, 0.006, 0.002, (0.75, 0.7, 0.85), seg=8, rings=3)
        gbox(P, x - 0.032 - 0.004 * s, x + 0.032 - 0.004 * s, 0.008, 0.076, -0.055, -0.01, c2, **k)  # il prisma
        gtube(P, (x * 0.8, 0.045, -0.055), (x * 0.8, 0.045, -0.085), 0.02, c, seg=12, **k)
        gtube(P, (x * 0.8, 0.045, -0.083), (x * 0.8, 0.045, -0.1), 0.025, BLACK, seg=12, **k)  # l'oculare
        disc(P, x * 0.8, 0.045, -0.103, 0.015, (0.35, 0.42, 0.5), t=0.002, seg=10)
    gbox(P, -0.02, 0.02, 0.035, 0.05, -0.045, 0.045, c2, **k)                            # il ponte e la rotella
    gtube(P, (0, 0.052, -0.06), (0, 0.052, 0.03), 0.009, DARK, seg=10, **k)
    gtube(P, (0, 0.055, -0.05), (0, 0.055, -0.03), 0.017, BLACK, seg=12, **k)
    for i in range(5):                                                                   # la stella rossa
        gbox(P, 0.044, 0.05, 0.076, 0.079, -0.034, -0.018, RED, rot=(0, i * 2 * math.pi / 5, 0), **k)
    # la cinghia di cuoio, per terra di fianco
    leather = (0.36, 0.2, 0.1)
    pts = [(-0.088, 0.05, -0.03), (-0.112, 0.006, -0.02), (-0.118, 0.005, 0.05), (-0.085, 0.005, 0.105),
           (0.0, 0.005, 0.118), (0.085, 0.005, 0.105), (0.118, 0.005, 0.05), (0.112, 0.006, -0.02), (0.08, 0.05, -0.03)]
    for a, b in zip(pts, pts[1:]):
        gtube(P, a, b, 0.005, leather, seg=6, **k)
    P.make('binocolo', r, col)
    return [r]


# ============================================================ violino (sdraiato lungo x, il manico verso +x, con l'archetto)
def violino():
    r, col = fk.root('bottino-violino')
    P = fk.Part(410)
    c = (0.62, 0.27, 0.1)          # vernice rossiccia
    side = (0.42, 0.17, 0.07)
    # la cassa: due pance e la vita stretta
    for x, rx, rz in ((-0.2, 0.082, 0.1), (-0.055, 0.066, 0.082)):
        for y0, y1, g, cc in ((0.0, 0.006, 0.0, c), (0.006, 0.036, -0.006, side), (0.036, 0.042, 0.0, c)):
            P_ell(P, x, 0, y0, y1, rx + g, rz + g, cc)
    gbox(P, -0.16, -0.08, 0.0, 0.0415, -0.056, 0.056, c, **k)
    ball(P, -0.13, 0.041, 0, 0.13, 0.009, 0.05, c, seg=16, rings=5)                      # la tavola bombata
    for s in (-1, 1):                                                                    # le effe
        gbox(P, -0.15, -0.1, 0.046, 0.0495, 0.033 * s - 0.0025, 0.033 * s + 0.0025, BLACK, **k)
        for x in (-0.152, -0.098):
            gcyl(P, x, 0.033 * s, 0.044, 0.049, 0.005, BLACK, seg=8, **k)
    # manico, tastiera nera, cavigliere coi piroli, il riccio
    gbox(P, 0.0, 0.17, 0.022, 0.044, -0.013, 0.013, side, **k)
    gbox(P, -0.075, 0.165, 0.052, 0.059, -0.015, 0.015, BLACK, **k)
    gbox(P, 0.0, 0.165, 0.043, 0.053, -0.012, 0.012, side, **k)
    gbox(P, 0.165, 0.235, 0.022, 0.046, -0.012, 0.012, c, rot=(0, 0, -0.12), **k)
    gtube(P, (0.245, 0.03, -0.014), (0.245, 0.03, 0.014), 0.017, c, seg=12, **k)
    gtube(P, (0.245, 0.03, -0.018), (0.245, 0.03, 0.018), 0.007, side, seg=8, **k)
    for i, x in enumerate((0.18, 0.194, 0.208, 0.222)):
        s = 1 if i % 2 else -1
        gtube(P, (x, 0.036, 0), (x, 0.036, 0.036 * s), 0.003, BLACK, seg=6, **k)
        ball(P, x, 0.036, 0.04 * s, 0.007, 0.004, 0.008, BLACK, seg=8, rings=4)
    # ponticello, cordiera, mentoniera e le quattro corde
    gbox(P, -0.128, -0.123, 0.045, 0.068, -0.02, 0.02, (0.85, 0.7, 0.48), **k)
    gbox(P, -0.262, -0.165, 0.05, 0.058, -0.014, 0.014, BLACK, **k)
    ball(P, -0.25, 0.05, 0.05, 0.03, 0.012, 0.03, BLACK, seg=10, rings=5)
    for z in (-0.0095, -0.0032, 0.0032, 0.0095):
        gtube(P, (-0.168, 0.058, z), (-0.1255, 0.069, z), 0.0012, CHROME, seg=4, **k)
        gtube(P, (-0.1255, 0.069, z), (0.168, 0.0605, z), 0.0012, CHROME, seg=4, **k)
    # l'archetto, per terra davanti
    gtube(P, (-0.29, 0.014, 0.135), (0.28, 0.012, 0.135), 0.0045, (0.4, 0.18, 0.08), seg=6, **k)
    gbox(P, -0.27, 0.27, 0.004, 0.006, 0.131, 0.139, WHITE, **k)
    gbox(P, -0.285, -0.255, 0.002, 0.015, 0.128, 0.142, BLACK, **k)
    gbox(P, 0.268, 0.282, 0.002, 0.014, 0.131, 0.139, (0.4, 0.18, 0.08), **k)
    P.make('violino', r, col)
    return [r]


def P_ell(P, x, z, y0, y1, rx, rz, c):
    """un cilindro basso a base ovale"""
    P.cyl(0, 0, y0, y1, rx, c, seg=26, at=Matrix.Translation((x, -z, 0)) @ Matrix.Diagonal((1, rz / rx, 1, 1)), **k)


# ============================================================ videogioco tascabile (in piedi, lo schermo verso +z)
def videogioco():
    r, col = fk.root('bottino-videogioco')
    P = fk.Part(420)
    c = (0.86, 0.3, 0.12)          # plastica arancione
    gbox(P, -0.065, 0.065, 0.004, 0.08, -0.01, 0.01, c, **k)
    for x in (-0.065, 0.065):
        gtube(P, (x, 0.004, 0), (x, 0.08, 0), 0.01, c, seg=10, **k)
    gbox(P, -0.042, 0.042, 0.016, 0.072, 0.01, 0.013, SILVER, **k)                       # la mascherina
    gbox(P, -0.034, 0.034, 0.022, 0.062, 0.013, 0.015, (0.62, 0.68, 0.52), **k)          # lo schermo a cristalli
    # il disegno: un lupo in mezzo, le uova che scendono dagli scivoli
    gbox(P, -0.008, 0.008, 0.026, 0.044, 0.015, 0.0162, DARK, **k)
    gbox(P, -0.011, 0.011, 0.044, 0.052, 0.015, 0.0162, DARK, **k)
    for s in (-1, 1):
        gbox(P, 0.007 * s - 0.0025, 0.007 * s + 0.0025, 0.052, 0.057, 0.015, 0.0162, DARK, **k)
        for y in (0.034, 0.05):
            gbox(P, 0.023 * s - 0.009, 0.023 * s + 0.009, y, y + 0.002, 0.015, 0.0162, DARK, rot=(0, 0, 0.4 * s), **k)
            ball(P, 0.025 * s, y + 0.006, 0.0155, 0.003, 0.0038, 0.0012, DARK, seg=6, rings=3)
        for y in (0.028, 0.055):                                                         # quattro tasti rossi
            gtube(P, (0.058 * s, y, 0.01), (0.058 * s, y, 0.016), 0.009, (0.7, 0.08, 0.07), seg=12, **k)
    for i in range(3):                                                                   # i tastini sopra lo schermo
        gbox(P, -0.02 + i * 0.016, -0.01 + i * 0.016, 0.0655, 0.0695, 0.013, 0.016, BLACK, **k)
    gbox(P, -0.03, 0.03, 0.0, 0.03, -0.03, -0.008, c, rot=(0.25, 0, 0), **k)             # il piedino dietro
    P.make('videogioco', r, col)
    return [r]


# ============================================================ proiettore di filmini (l'obiettivo verso +z)
def proiettore():
    r, col = fk.root('bottino-proiettore')
    P = fk.Part(430)
    c = (0.46, 0.52, 0.5)          # grigio martellato
    c2 = (0.3, 0.34, 0.34)
    for x in (-0.06, 0.06):
        for z in (-0.1, 0.1):
            gbox(P, x - 0.014, x + 0.014, 0.0, 0.014, z - 0.014, z + 0.014, BLACK, **k)
    gbox(P, -0.08, 0.08, 0.012, 0.045, -0.13, 0.13, c2, **k)                             # la base coi comandi
    gbox(P, -0.06, 0.03, 0.045, 0.2, -0.1, 0.07, c, **k)                                 # il corpo
    gbox(P, -0.055, 0.025, 0.2, 0.215, -0.09, 0.02, c2, **k)                             # il camino della lampada
    for i in range(5):
        gbox(P, -0.045, 0.015, 0.215, 0.219, -0.08 + i * 0.02, -0.07 + i * 0.02, BLACK, **k)
        gbox(P, -0.063, -0.059, 0.07 + i * 0.02, 0.08 + i * 0.02, -0.08, -0.01, BLACK, **k)
    # l'obiettivo
    gtube(P, (-0.01, 0.135, 0.07), (-0.01, 0.135, 0.12), 0.026, DARK, seg=14, **k)
    gtube(P, (-0.01, 0.135, 0.115), (-0.01, 0.135, 0.14), 0.031, CHROME, seg=14, **k)
    disc(P, -0.01, 0.135, 0.14, 0.023, (0.95, 0.85, 0.5), t=0.002, seg=14)
    # i due bracci e le bobine, di fianco (guardano +x)
    for (y, z, rr), (by, bz) in (((0.27, 0.1, 0.075), (0.18, 0.05)), ((0.25, -0.12, 0.085), (0.18, -0.07))):
        gtube(P, (0.036, by, bz), (0.036, y, z), 0.01, c2, seg=8, **k)
        gtube(P, (0.036, y, z), (0.066, y, z), 0.006, CHROME, seg=8, **k)
        gtube(P, (0.046, y, z), (0.058, y, z), rr * 0.72, (0.2, 0.12, 0.08), seg=20, **k)    # la pellicola
        for x in (0.043, 0.058):
            gtube(P, (x, y, z), (x + 0.003, y, z), rr, SILVER, seg=22, **k)
        for a in range(3):
            an = a * 2 * math.pi / 3 + 0.4
            disc(P, 0.061, y + rr * 0.55 * math.cos(an), z + rr * 0.55 * math.sin(an), rr * 0.2, DARK, axis='x', t=0.002, seg=10)
        disc(P, 0.061, y, z, rr * 0.18, CHROME, axis='x', t=0.004, seg=10)
    # la pellicola che passa davanti alla lampada, i rulli, le manopole
    gtube(P, (0.05, 0.2, 0.125), (0.05, 0.16, 0.055), 0.003, (0.2, 0.12, 0.08), seg=4, **k)
    gtube(P, (0.05, 0.16, 0.055), (0.05, 0.09, 0.055), 0.003, (0.2, 0.12, 0.08), seg=4, **k)
    gtube(P, (0.05, 0.09, 0.055), (0.05, 0.172, -0.1), 0.003, (0.2, 0.12, 0.08), seg=4, **k)
    for y in (0.09, 0.16):
        gtube(P, (0.03, y, 0.05), (0.056, y, 0.05), 0.011, CHROME, seg=10, **k)
    gtube(P, (0.03, 0.075, -0.04), (0.052, 0.075, -0.04), 0.022, BLACK, seg=14, **k)
    gbox(P, 0.052, 0.054, 0.075, 0.095, -0.042, -0.038, WHITE, **k)
    gbox(P, 0.0, 0.016, 0.02, 0.035, 0.13, 0.136, RED, **k)
    gbox(P, -0.03, -0.014, 0.02, 0.035, 0.13, 0.136, BLACK, **k)
    P.make('proiettore', r, col)
    return [r]


# ============================================================ matrioske: tre in fila, dalla più grande (la faccia verso +z)
def matrioska():
    r, col = fk.root('bottino-matrioska')
    P = fk.Part(440)
    skin = (0.93, 0.74, 0.58)
    for x, z, h, scarf, dress in ((-0.05, -0.01, 0.2, (0.8, 0.12, 0.1), (0.92, 0.7, 0.16)),
                                  (0.045, 0.0, 0.145, (0.14, 0.36, 0.6), (0.8, 0.14, 0.12)),
                                  (0.107, 0.012, 0.1, (0.9, 0.62, 0.12), (0.18, 0.46, 0.26))):
        b = h * 0.24                                                                     # raggio della pancia
        gcyl(P, x, z, 0.0, h * 0.05, b * 0.8, dress, seg=16, **k)
        ball(P, x, h * 0.32, z, b, h * 0.32, b, dress, seg=16, rings=7)
        gcyl(P, x, z, h * 0.33, h * 0.35, b * 1.015, BLACK, seg=18, **k)                 # dove si apre
        ball(P, x, h * 0.78, z, b * 0.74, h * 0.22, b * 0.74, scarf, seg=14, rings=6)    # la testa nel fazzoletto
        ball(P, x, h * 0.6, z, b * 0.8, h * 0.07, b * 0.8, scarf, seg=14, rings=4)
        ball(P, x, h * 0.78, z + b * 0.36, b * 0.52, h * 0.135, b * 0.44, skin, seg=12, rings=6)
        f = z + b * 0.79
        ball(P, x, h * 0.87, z + b * 0.52, b * 0.42, h * 0.045, b * 0.22, (0.28, 0.15, 0.07), seg=10, rings=4)
        for s in (-1, 1):
            ball(P, x + s * b * 0.19, h * 0.79, f - b * 0.02, b * 0.07, h * 0.017, b * 0.04, BLACK, seg=6, rings=3)
            ball(P, x + s * b * 0.3, h * 0.745, f - b * 0.09, b * 0.1, h * 0.016, b * 0.05, (0.9, 0.4, 0.36), seg=6, rings=3)
        ball(P, x, h * 0.725, f - b * 0.05, b * 0.09, h * 0.012, b * 0.04, RED, seg=6, rings=3)
        # il grembiule bianco col fiore
        ball(P, x, h * 0.32, z + b * 0.3, b * 0.66, h * 0.23, b * 0.74, WHITE, seg=12, rings=6)
        g = z + b * 1.03
        for a in range(5):
            an = a * 2 * math.pi / 5
            ball(P, x + b * 0.22 * math.cos(an), h * 0.32 + b * 0.22 * math.sin(an), g - b * 0.02,
                 b * 0.14, b * 0.14, b * 0.05, scarf, seg=5, rings=3)
        ball(P, x, h * 0.32, g, b * 0.1, b * 0.1, b * 0.06, GOLD, seg=6, rings=3)
    P.make('matrioska', r, col)
    return [r]


ASSETS = {'bottino-binocolo': binocolo, 'bottino-violino': violino, 'bottino-videogioco': videogioco,
          'bottino-proiettore': proiettore, 'bottino-matrioska': matrioska}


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
