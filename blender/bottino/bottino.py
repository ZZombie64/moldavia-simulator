# Il bottino rifatto in Blender (catalogo `oggetti/bottino.ts`): un oggetto per funzione, coi pezzi di sputnik.py.
# Si scrive in coordinate del gioco (x, y su, z); origine alla base; misure come i vecchi modelli in codice
# (`size` in shared/src/items.ts) e lo stesso davanti di prima, così nelle case stanno girati come oggi.
# Colori pieni, che si leggano sotto il VHS. Si lancia: bottino.run(cartella blender/, [id...]).
import math, builtins
import sputnik as S
fk = builtins.fk
gbox, gcyl, gtube, text = S.gbox, S.gcyl, S.gtube, S.text
from mathutils import Matrix

k = dict(dirt=False)
BLACK = (0.07, 0.07, 0.08)
DARK = (0.15, 0.15, 0.16)
SILVER = (0.62, 0.63, 0.62)
CHROME = (0.78, 0.8, 0.82)
GOLD = (0.85, 0.66, 0.2)
WHITE = (0.92, 0.9, 0.86)
RED = (0.78, 0.1, 0.08)


def ball(P, x, y, z, rx, ry, rz, c, seg=8, rings=5):
    """palla in coordinate del gioco: raggi lungo x, y (su), z"""
    P.blob(x, -z, y, rx, rz, ry, c, seg=seg, rings=rings, **k)


def disc(P, x, y, z, r, c, axis='z', t=0.004, seg=14):
    """disco sottile: asse z (guarda +z), x (guarda +x) o y (guarda su)"""
    d = {'z': (0, 0, t), 'x': (t, 0, 0), 'y': (0, t, 0)}[axis]
    gtube(P, (x, y, z), (x + d[0], y + d[1], z + d[2]), r, c, seg=seg, **k)


# ============================================================ televisore (davanti +z, come prima)
def televisore():
    r, col = fk.root('bottino-televisore')
    P = fk.Part(1)
    WOOD = (0.35, 0.25, 0.18)
    for x in (-0.26, 0.26):  # piedini
        for z in (-0.18, 0.2):
            gbox(P, x - 0.025, x + 0.025, 0, 0.03, z - 0.025, z + 0.025, BLACK, **k)
    gbox(P, -0.31, 0.31, 0.03, 0.52, -0.05, 0.25, WOOD, **k)            # mobile di legno
    gbox(P, -0.315, 0.315, 0.515, 0.525, -0.055, 0.255, (0.3, 0.21, 0.15), **k)
    gbox(P, -0.25, 0.25, 0.07, 0.47, -0.25, -0.05, (0.22, 0.2, 0.18), **k)  # la gobba del tubo, dietro
    for j in range(6):                                                    # feritoie dietro
        y = 0.18 + j * 0.04
        gbox(P, -0.18, 0.18, y, y + 0.012, -0.252, -0.25, BLACK, **k)
    # davanti: la cornice scura, lo schermo bombato col riflesso
    gbox(P, -0.29, 0.16, 0.07, 0.49, 0.25, 0.258, (0.12, 0.12, 0.13), **k)
    SCR = (0.2, 0.24, 0.26)
    gbox(P, -0.27, 0.14, 0.1, 0.46, 0.258, 0.262, SCR, **k)
    ball(P, -0.065, 0.28, 0.262, 0.2, 0.17, 0.018, SCR, seg=20, rings=8)
    gbox(P, -0.2, -0.05, 0.36, 0.38, 0.27, 0.284, (0.48, 0.54, 0.56), rot=(0, 0, 0.35), **k)
    gbox(P, -0.2, -0.13, 0.33, 0.342, 0.27, 0.282, (0.42, 0.48, 0.5), rot=(0, 0, 0.35), **k)
    # il pannello dei comandi: manopola dei canali, volume, tasti, griglia dell'altoparlante
    gbox(P, 0.17, 0.3, 0.07, 0.49, 0.25, 0.258, SILVER, **k)
    gtube(P, (0.235, 0.4, 0.258), (0.235, 0.4, 0.29), 0.042, BLACK, seg=12, **k)
    gbox(P, 0.231, 0.239, 0.4, 0.44, 0.29, 0.293, WHITE, **k)
    for a in range(12):                                                   # zigrinatura
        an = a * math.pi / 6
        gbox(P, 0.235 + 0.042 * math.cos(an) - 0.004, 0.235 + 0.042 * math.cos(an) + 0.004,
             0.4 + 0.042 * math.sin(an) - 0.004, 0.4 + 0.042 * math.sin(an) + 0.004, 0.26, 0.288, BLACK, **k)
    gtube(P, (0.235, 0.3, 0.258), (0.235, 0.3, 0.28), 0.025, BLACK, seg=10, **k)
    for i in range(2):
        for j in range(3):
            x, y = 0.2 + j * 0.035, 0.22 + i * 0.03
            gbox(P, x - 0.012, x + 0.012, y - 0.008, y + 0.008, 0.258, 0.268, (0.85, 0.83, 0.78), **k)
    for j in range(5):
        y = 0.09 + j * 0.018
        gbox(P, 0.18, 0.29, y, y + 0.007, 0.258, 0.262, BLACK, **k)
    # sopra: il centrino all'uncinetto e l'antenna a corna
    gcyl(P, -0.06, 0.06, 0.525, 0.528, 0.15, WHITE, seg=18, **k)
    for a in range(18):
        an = a * math.pi / 9
        ball(P, -0.06 + 0.15 * math.cos(an), 0.527, 0.06 + 0.15 * math.sin(an), 0.022, 0.003, 0.022, WHITE, seg=6, rings=3)
    ax, az = 0.14, -0.08
    ball(P, ax, 0.545, az, 0.05, 0.025, 0.04, BLACK, seg=10)
    for s in (-1, 1):
        tip = (ax + s * 0.22, 0.9, az - 0.04)
        gtube(P, (ax, 0.56, az), tip, 0.005, CHROME, seg=5, **k)
        ball(P, *tip, 0.01, 0.01, 0.01, CHROME, seg=6, rings=3)
    P.make('televisore', r, col)
    L = fk.Part(2)
    gbox(L, 0.27, 0.285, 0.465, 0.475, 0.258, 0.264, (1, 0.25, 0.15), **k)
    L.make('luce_spia', r, col)
    return [r]


# ============================================================ radio a cassette (davanti +z)
def radio():
    r, col = fk.root('bottino-radio')
    P = fk.Part(10)
    c = (0.25, 0.25, 0.28)
    gbox(P, -0.24, 0.24, 0.0, 0.2, -0.06, 0.06, c, **k)
    gbox(P, -0.245, 0.245, 0.01, 0.19, -0.055, 0.055, c, **k)
    gbox(P, -0.24, 0.24, 0.0, 0.012, -0.06, 0.06, BLACK, **k)  # fascia gommata sotto
    for x in (-0.15, 0.15):  # gli altoparlanti: anello d'argento, griglia, cono
        disc(P, x, 0.1, 0.06, 0.075, SILVER, t=0.006, seg=20)
        disc(P, x, 0.1, 0.066, 0.066, BLACK, t=0.002, seg=20)
        for rr in (0.05, 0.034, 0.018):
            disc(P, x, 0.1, 0.068, rr, (0.22, 0.22, 0.24) if rr != 0.034 else BLACK, t=0.002, seg=16)
        disc(P, x, 0.1, 0.07, 0.01, SILVER, t=0.003, seg=10)
    # in mezzo la piastra: sportello con la finestrella e le bobine
    gbox(P, -0.065, 0.065, 0.03, 0.135, 0.06, 0.066, (0.4, 0.4, 0.42), **k)
    gbox(P, -0.05, 0.05, 0.06, 0.11, 0.066, 0.068, (0.12, 0.13, 0.15), **k)
    for x in (-0.025, 0.025):
        disc(P, x, 0.085, 0.068, 0.015, WHITE, t=0.002, seg=10)
        disc(P, x, 0.085, 0.07, 0.006, BLACK, t=0.002, seg=8)
    gbox(P, -0.03, 0.03, 0.04, 0.05, 0.066, 0.068, (0.85, 0.3, 0.2), **k)  # etichetta della cassetta
    # la scala della sintonia sopra la piastra, accesa, con l'ago rosso
    gbox(P, -0.075, 0.075, 0.145, 0.185, 0.06, 0.064, BLACK, **k)
    for j in range(9):
        x = -0.06 + j * 0.015
        gbox(P, x - 0.001, x + 0.001, 0.152, 0.158 if j % 2 else 0.162, 0.066, 0.068, BLACK, **k)
    gbox(P, 0.01, 0.014, 0.15, 0.18, 0.067, 0.069, RED, **k)
    # i tasti sopra, uno rosso (REC), le due manopole
    for j in range(6):
        x = -0.075 + j * 0.03
        gbox(P, x - 0.012, x + 0.012, 0.2, 0.215 if j != 2 else 0.208, 0.01, 0.05, RED if j == 0 else SILVER, **k)
    for x in (0.12, 0.19):
        gcyl(P, x, 0.02, 0.2, 0.22, 0.016, BLACK, seg=10, **k)
    # la maniglia cromata e l'antenna stesa dietro
    for x in (-0.2, 0.2):
        gtube(P, (x, 0.2, 0.0), (x, 0.26, 0.0), 0.008, CHROME, seg=6, **k)
    gtube(P, (-0.2, 0.26, 0.0), (0.2, 0.26, 0.0), 0.01, CHROME, seg=8, **k)
    gtube(P, (-0.23, 0.205, -0.045), (0.24, 0.205, -0.045), 0.005, CHROME, seg=5, **k)
    ball(P, 0.245, 0.205, -0.045, 0.008, 0.008, 0.008, CHROME, seg=6, rings=3)
    P.make('radio', r, col)
    L = fk.Part(11)
    gbox(L, -0.07, 0.07, 0.165, 0.18, 0.064, 0.066, (1, 0.8, 0.4), **k)
    L.make('luce_sintonia', r, col)
    return [r]


# ============================================================ videoregistratore (davanti +z)
def videoregistratore():
    r, col = fk.root('bottino-videoregistratore')
    P = fk.Part(20)
    c = (0.2, 0.2, 0.22)
    for x in (-0.18, 0.18):
        for z in (-0.12, 0.12):
            gcyl(P, x, z, 0, 0.012, 0.02, BLACK, seg=8, **k)
    gbox(P, -0.21, 0.21, 0.012, 0.09, -0.15, 0.15, c, **k)
    gbox(P, -0.205, 0.205, 0.09, 0.094, -0.145, 0.13, (0.28, 0.28, 0.3), **k)  # il coperchio
    for j in range(8):                                                       # feritoie sopra
        x = -0.15 + j * 0.02
        gbox(P, x - 0.004, x + 0.004, 0.094, 0.095, -0.12, -0.04, BLACK, **k)
    # davanti: lo sportello della cassetta, i tasti d'argento, il display
    gbox(P, -0.2, 0.2, 0.015, 0.088, 0.15, 0.155, (0.26, 0.26, 0.28), **k)
    gbox(P, -0.18, 0.03, 0.045, 0.075, 0.155, 0.16, BLACK, **k)
    gbox(P, -0.175, 0.025, 0.06, 0.07, 0.16, 0.163, (0.18, 0.18, 0.2), **k)
    for j in range(5):
        x = 0.06 + j * 0.028
        gbox(P, x - 0.01, x + 0.01, 0.022, 0.034, 0.155, 0.162, SILVER if j != 4 else RED, **k)
    gbox(P, 0.06, 0.19, 0.045, 0.078, 0.155, 0.158, BLACK, **k)
    for x in (-0.17, -0.12):  # due manopoline e la presa del microfono
        disc(P, x, 0.03, 0.155, 0.008, SILVER, t=0.004, seg=8)
    gbox(P, -0.2, 0.2, 0.08, 0.083, 0.155, 0.157, SILVER, **k)               # filetto
    # dietro: il cavo dell'antenna che pende
    gtube(P, (0.12, 0.05, -0.15), (0.14, 0.02, -0.18), 0.006, BLACK, seg=5, **k)
    gtube(P, (0.14, 0.02, -0.18), (0.08, 0.006, -0.2), 0.006, BLACK, seg=5, **k)
    P.make('videoregistratore', r, col)
    # il display verde che lampeggia 12:00, come in tutte le case
    text('luce_display', '12:00', 0.022, r, col, (0.3, 1, 0.4), Matrix.Translation((0.125, 0.053, 0.159)), extrude=0.0)
    L = fk.Part(21)
    gbox(L, 0.2, 0.206, 0.066, 0.072, 0.158, 0.16, (1, 0.25, 0.15), **k)
    L.make('luce_rec', r, col)
    return [r]


# ============================================================ telefono a disco (il disco verso +z, come prima)
def telefono():
    r, col = fk.root('bottino-telefono')
    P = fk.Part(30)
    c = (0.65, 0.15, 0.12)
    for x in (-0.07, 0.07):
        for z in (-0.08, 0.08):
            gcyl(P, x, z, 0, 0.006, 0.012, BLACK, seg=6, **k)
    gbox(P, -0.09, 0.09, 0.006, 0.075, -0.1, 0.1, c, taper=0.22, **k)
    # il disco sul davanti del piano, un po' inclinato verso chi lo usa: piatto chiaro, dieci buchi, cartellino,
    # il fermo cromato. Lo scrivo in un sistema suo (u, v sul disco, n fuori) e lo porto sul telefono
    A = 0.3
    n = (0, math.cos(A), math.sin(A))
    v = (0, -math.sin(A), math.cos(A))
    O = (0, 0.07, 0.035)
    pt = lambda u, vv, h: (O[0] + u, O[1] + vv * v[1] + h * n[1], O[2] + vv * v[2] + h * n[2])
    gtube(P, pt(0, 0, -0.01), pt(0, 0, 0.008), 0.048, (0.88, 0.86, 0.78), seg=20, **k)
    gtube(P, pt(0, 0, 0.008), pt(0, 0, 0.012), 0.044, (0.8, 0.8, 0.8), seg=20, **k)
    for i in range(10):
        a = math.radians(70 + i * 26)
        ball(P, *pt(0.031 * math.cos(a), 0.031 * math.sin(a), 0.012), 0.008, 0.004, 0.008, BLACK, seg=6, rings=3)
    gtube(P, pt(0, 0, 0.012), pt(0, 0, 0.015), 0.015, WHITE, seg=12, **k)
    gtube(P, pt(0.036, -0.026, 0.012), pt(0.04, -0.03, 0.022), 0.003, CHROME, seg=4, **k)
    # la forcella e la cornetta
    for x in (-0.07, 0.07):
        ball(P, x, 0.085, -0.05, 0.018, 0.022, 0.016, c, seg=8)
    gtube(P, (-0.095, 0.112, -0.05), (0.095, 0.112, -0.05), 0.017, c, seg=10, **k)
    for x in (-0.1, 0.1):
        ball(P, x, 0.105, -0.05, 0.032, 0.026, 0.036, c, seg=10)
        disc(P, x, 0.081, -0.05, 0.022, BLACK, axis='y', t=0.003, seg=10)
    # il filo arricciato che scende dalla cornetta al fianco
    a, b = (-0.11, 0.09, -0.05), (-0.09, 0.025, 0.02)
    n = 14
    for i in range(n):
        t0, t1 = i / n, (i + 1) / n
        p0 = [a[j] + (b[j] - a[j]) * t0 for j in range(3)]
        p1 = [a[j] + (b[j] - a[j]) * t1 for j in range(3)]
        o0, o1 = 0.007 * (1 if i % 2 else -1), 0.007 * (-1 if i % 2 else 1)
        gtube(P, (p0[0] + o0 - 0.01, p0[1], p0[2]), (p1[0] + o1 - 0.01, p1[1], p1[2]), 0.0035, BLACK, seg=4, **k)
    P.make('telefono', r, col)
    return [r]


# ============================================================ icona (davanti +z, in piedi sul suo puntello)
def icona():
    r, col = fk.root('bottino-icona')
    P = fk.Part(40)
    WOOD = (0.3, 0.18, 0.1)
    G = (0.8, 0.6, 0.2)
    G2 = (0.95, 0.8, 0.35)
    gbox(P, -0.12, 0.12, 0.02, 0.34, -0.015, 0.015, WOOD, **k)
    gbox(P, -0.12, 0.12, 0.02, 0.34, 0.015, 0.02, G, **k)                 # la riza d'oro
    gbox(P, -0.09, 0.09, 0.05, 0.31, 0.02, 0.022, (0.55, 0.38, 0.12), **k)  # il fondo dentro, un po' più scuro
    for x0, x1, y0, y1 in ((-0.12, 0.12, 0.31, 0.34), (-0.12, 0.12, 0.02, 0.05), (-0.12, -0.09, 0.02, 0.34), (0.09, 0.12, 0.02, 0.34)):
        gbox(P, x0, x1, y0, y1, 0.02, 0.026, G, **k)                       # cornice in rilievo
    for i in range(11):                                                     # puntini sbalzati sulla cornice
        x = -0.1 + i * 0.02
        for y in (0.035, 0.325):
            ball(P, x, y, 0.028, 0.004, 0.004, 0.003, G2, seg=5, rings=3)
    for i in range(14):
        y = 0.06 + i * 0.018
        for x in (-0.105, 0.105):
            ball(P, x, y, 0.028, 0.004, 0.004, 0.003, G2, seg=5, rings=3)
    for x in (-0.105, 0.105):                                              # rosette agli angoli
        for y in (0.035, 0.325):
            ball(P, x, y, 0.029, 0.011, 0.011, 0.005, G2, seg=8, rings=3)
    # la figura: aureola coi raggi, il volto, il manto rosso scuro col bordo d'oro, il libro
    disc(P, 0, 0.25, 0.022, 0.048, G2, t=0.003, seg=20)
    for a in range(16):
        an = a * math.pi / 8
        ball(P, 0.044 * math.cos(an), 0.25 + 0.044 * math.sin(an), 0.026, 0.004, 0.004, 0.002, G, seg=5, rings=3)
    CLOAK = (0.45, 0.12, 0.1)
    ball(P, 0, 0.243, 0.025, 0.033, 0.04, 0.006, CLOAK, seg=12)               # il velo attorno al volto
    ball(P, 0, 0.245, 0.03, 0.019, 0.025, 0.006, (0.78, 0.6, 0.45), seg=10)   # il volto
    for s in (-1, 1):                                                         # gli occhi grandi e scuri
        ball(P, s * 0.008, 0.252, 0.036, 0.0035, 0.003, 0.002, (0.2, 0.14, 0.1), seg=6, rings=3)
    gbox(P, -0.0015, 0.0015, 0.235, 0.25, 0.035, 0.037, (0.6, 0.42, 0.3), **k)  # il naso lungo
    gbox(P, -0.06, 0.06, 0.06, 0.215, 0.022, 0.03, CLOAK, taper=0.0, **k)
    for s in (-1, 1):  # le spalle che scendono
        gbox(P, s * 0.04 - 0.025, s * 0.04 + 0.025, 0.2, 0.22, 0.022, 0.03, CLOAK, rot=(0, 0, -s * 0.5), **k)
    gbox(P, -0.006, 0.006, 0.06, 0.2, 0.03, 0.032, G2, **k)
    for s in (-1, 1):
        gbox(P, s * 0.058 - 0.004, s * 0.058 + 0.004, 0.06, 0.21, 0.028, 0.031, G2, **k)
    gbox(P, -0.035, 0.03, 0.12, 0.16, 0.031, 0.036, (0.15, 0.3, 0.55), rot=(0, 0, 0.15), **k)  # il libro blu
    for s in (-1, 1):  # le mani
        ball(P, s * 0.03, 0.15, 0.037, 0.01, 0.009, 0.005, (0.78, 0.6, 0.45), seg=6, rings=3)
    # sotto il ripiano, dietro il puntello per stare in piedi
    gbox(P, -0.13, 0.13, 0.0, 0.02, -0.03, 0.035, WOOD, **k)
    gtube(P, (0, 0.25, -0.015), (0, 0.0, -0.11), 0.008, WOOD, seg=5, **k)
    P.make('icona', r, col)
    return [r]


# ============================================================ trapano (la punta verso +x)
def trapano():
    r, col = fk.root('bottino-trapano')
    P = fk.Part(50)
    c = (0.25, 0.4, 0.3)
    gtube(P, (-0.11, 0.12, 0), (0.06, 0.12, 0), 0.042, c, seg=12, **k)                 # il corpo del motore
    ball(P, -0.11, 0.12, 0, 0.02, 0.042, 0.042, c, seg=12)
    for j in range(5):                                                                 # feritoie
        x = -0.1 + j * 0.016
        gbox(P, x - 0.004, x + 0.004, 0.095, 0.145, 0.04, 0.044, BLACK, **k)
        gbox(P, x - 0.004, x + 0.004, 0.095, 0.145, -0.044, -0.04, BLACK, **k)
    gtube(P, (0.06, 0.12, 0), (0.09, 0.12, 0), 0.032, (0.35, 0.35, 0.37), seg=12, **k)  # il collo
    gtube(P, (0.09, 0.12, 0), (0.135, 0.12, 0), 0.022, SILVER, seg=10, **k)            # il mandrino
    for j in range(8):
        a = j * math.pi / 4
        gtube(P, (0.1, 0.12 + 0.022 * math.cos(a), 0.022 * math.sin(a)), (0.125, 0.12 + 0.022 * math.cos(a), 0.022 * math.sin(a)),
              0.003, (0.45, 0.45, 0.47), seg=4, **k)
    gtube(P, (0.135, 0.12, 0), (0.215, 0.12, 0), 0.005, (0.5, 0.5, 0.55), seg=6, **k)  # la punta
    for j in range(4):
        x = 0.145 + j * 0.017
        gtube(P, (x, 0.12, 0), (x + 0.008, 0.12, 0), 0.006, (0.4, 0.4, 0.45), seg=6, **k)
    # l'impugnatura a pistola, il grilletto, il cavo con la spina
    gbox(P, -0.09, -0.035, 0.0, 0.1, -0.028, 0.028, (0.18, 0.18, 0.2), rot=(0, 0, -0.25), **k)
    gbox(P, -0.035, -0.015, 0.06, 0.085, -0.01, 0.01, RED, rot=(0, 0, -0.25), **k)
    gtube(P, (-0.085, 0.005, 0), (-0.13, -0.0, 0.03), 0.006, BLACK, seg=5, **k)
    gtube(P, (-0.13, 0.0, 0.03), (-0.13, 0.0, 0.09), 0.006, BLACK, seg=5, **k)
    gbox(P, -0.145, -0.115, 0.0, 0.025, 0.09, 0.12, BLACK, **k)
    for s in (-1, 1):
        gtube(P, (-0.13 + s * 0.008, 0.012, 0.12), (-0.13 + s * 0.008, 0.012, 0.135), 0.002, SILVER, seg=4, **k)
    gtube(P, (0.01, 0.12, 0.042), (0.01, 0.12, 0.05), 0.012, BLACK, seg=8, **k)          # la manopola laterale
    P.make('trapano', r, col)
    return [r]


# ============================================================ macchina fotografica (l'obiettivo verso +z)
def macchinaFoto():
    r, col = fk.root('bottino-macchinaFoto')
    P = fk.Part(60)
    gbox(P, -0.07, 0.07, 0.005, 0.07, -0.03, 0.03, (0.12, 0.12, 0.13), **k)          # il corpo in finta pelle
    gbox(P, -0.07, 0.07, 0.07, 0.095, -0.03, 0.03, SILVER, **k)                     # la calotta d'argento
    gbox(P, -0.07, 0.07, 0.0, 0.005, -0.03, 0.03, SILVER, **k)
    for j in range(7):
        y = 0.012 + j * 0.008
        gbox(P, -0.068, 0.068, y, y + 0.002, 0.03, 0.031, (0.08, 0.08, 0.09), **k)   # la grana della pelle
    # l'obiettivo: anelli, ghiera zigrinata, la lente scura col riflesso
    gtube(P, (0, 0.045, 0.03), (0, 0.045, 0.045), 0.03, SILVER, seg=16, **k)
    gtube(P, (0, 0.045, 0.045), (0, 0.045, 0.06), 0.027, BLACK, seg=16, **k)
    for j in range(16):
        a = j * math.pi / 8
        gtube(P, (0.027 * math.cos(a), 0.045 + 0.027 * math.sin(a), 0.046), (0.027 * math.cos(a), 0.045 + 0.027 * math.sin(a), 0.059),
              0.002, (0.25, 0.25, 0.25), seg=3, **k)
    gtube(P, (0, 0.045, 0.06), (0, 0.045, 0.072), 0.024, SILVER, seg=16, **k)
    disc(P, 0, 0.045, 0.072, 0.018, (0.12, 0.18, 0.25), t=0.003, seg=16)
    gbox(P, -0.012, 0.0, 0.05, 0.056, 0.075, 0.077, (0.5, 0.6, 0.7), rot=(0, 0, 0.6), **k)
    # sopra: le finestre del mirino, il pulsante di scatto, la levetta, il riavvolgimento
    gbox(P, -0.06, -0.035, 0.075, 0.088, 0.03, 0.032, (0.2, 0.25, 0.3), **k)
    gbox(P, 0.035, 0.05, 0.075, 0.088, 0.03, 0.032, (0.2, 0.25, 0.3), **k)
    gcyl(P, 0.045, -0.01, 0.095, 0.103, 0.008, CHROME, seg=10, **k)
    gcyl(P, 0.045, -0.01, 0.103, 0.107, 0.004, BLACK, seg=8, **k)
    gbox(P, 0.02, 0.06, 0.097, 0.1, -0.02, -0.012, CHROME, rot=(0, 0.3, 0), **k)
    gcyl(P, -0.05, -0.005, 0.095, 0.105, 0.011, CHROME, seg=10, **k)
    for s in (-1, 1):  # gli attacchi della cinghia e la cinghia
        gbox(P, s * 0.07 - 0.003, s * 0.07 + 0.003, 0.075, 0.085, -0.004, 0.004, CHROME, **k)
    gtube(P, (-0.072, 0.08, 0), (-0.09, 0.02, 0.01), 0.004, (0.35, 0.22, 0.12), seg=4, **k)
    gtube(P, (-0.09, 0.02, 0.01), (-0.06, 0.004, -0.04), 0.004, (0.35, 0.22, 0.12), seg=4, **k)
    P.make('macchinaFoto', r, col)
    return [r]


# ============================================================ vaso di cristallo
def cristalli():
    r, col = fk.root('bottino-cristalli')
    P = fk.Part(70)
    c = (0.75, 0.85, 0.9)
    c2 = (0.62, 0.74, 0.82)
    gcyl(P, 0, 0, 0, 0.02, 0.07, c2, r1=0.06, seg=12, **k)                           # il piede
    gcyl(P, 0, 0, 0.02, 0.05, 0.035, c, r1=0.05, seg=12, **k)
    gcyl(P, 0, 0, 0.05, 0.12, 0.05, c, r1=0.085, seg=12, **k)                        # la pancia
    gcyl(P, 0, 0, 0.12, 0.22, 0.085, c, r1=0.065, seg=12, **k)
    gcyl(P, 0, 0, 0.22, 0.27, 0.065, c, r1=0.09, seg=12, **k)                        # la bocca che si apre
    for j in range(12):                                                              # i denti del bordo
        a = j * math.pi / 6
        gbox(P, 0.085 * math.cos(a) - 0.008, 0.085 * math.cos(a) + 0.008, 0.265, 0.28, 0.085 * math.sin(a) - 0.008,
             0.085 * math.sin(a) + 0.008, c, rot=(0, -a + math.pi / 4, 0), **k)
    # il taglio a diamante: rombi più scuri e stelle sulla pancia
    for j in range(12):
        a = j * math.pi / 6 + math.pi / 12
        for yy, rr in ((0.1, 0.071), (0.165, 0.076)):
            x, z = rr * math.cos(a), rr * math.sin(a)
            gbox(P, x - 0.004, x + 0.004, yy - 0.018, yy + 0.018, z - 0.014, z + 0.014, c2, rot=(0, -a, 0), **k)
    for j in range(6):
        a = j * math.pi / 3
        ball(P, 0.082 * math.cos(a), 0.13, 0.082 * math.sin(a), 0.012, 0.012, 0.012, (0.88, 0.95, 0.98), seg=6, rings=3)
    # un garofano rosso dentro, che spunta
    gtube(P, (0, 0.2, 0), (0.02, 0.34, 0.01), 0.004, (0.25, 0.45, 0.2), seg=4, **k)
    ball(P, 0.02, 0.345, 0.01, 0.022, 0.016, 0.022, (0.78, 0.12, 0.15), seg=8)
    P.make('cristalli', r, col)
    return [r]


# ============================================================ servizio di piatti buono
def servizio():
    r, col = fk.root('bottino-servizio')
    P = fk.Part(80)
    BL = (0.2, 0.3, 0.65)
    for j in range(4):                                                               # la pila di piatti
        y = j * 0.018
        gcyl(P, -0.02, 0, y, y + 0.006, 0.08, WHITE, r1=0.13, seg=20, **k)
        gcyl(P, -0.02, 0, y + 0.006, y + 0.016, 0.13, WHITE, r1=0.13, seg=20, **k)
        gcyl(P, -0.02, 0, y + 0.0161, y + 0.0165, 0.128, GOLD, r1=0.122, seg=20, **k)  # filo d'oro
    gcyl(P, -0.02, 0, 0.0725, 0.0735, 0.1, BL, r1=0.1, seg=20, **k)                   # il bordo blu dell'ultimo
    gcyl(P, -0.02, 0, 0.0736, 0.074, 0.085, WHITE, r1=0.085, seg=20, **k)
    for j in range(8):                                                               # i fiorellini blu
        a = j * math.pi / 4
        ball(P, -0.02 + 0.092 * math.cos(a), 0.0745, 0.092 * math.sin(a), 0.009, 0.002, 0.009, BL, seg=6, rings=3)
    ball(P, -0.02, 0.0745, 0, 0.02, 0.002, 0.02, BL, seg=8, rings=3)
    # la teiera sopra a destra: pancia, coperchio col pomolo, beccuccio, manico
    tx, ty = 0.11, 0.0
    gcyl(P, tx, 0.06, ty, ty + 0.01, 0.04, WHITE, seg=14, **k)
    ball(P, tx, ty + 0.06, 0.06, 0.06, 0.055, 0.06, WHITE, seg=14, rings=8)
    gcyl(P, tx, 0.06, ty + 0.105, ty + 0.115, 0.035, WHITE, seg=14, **k)
    ball(P, tx, ty + 0.12, 0.06, 0.01, 0.01, 0.01, GOLD, seg=6, rings=3)
    gcyl(P, tx, 0.06, ty + 0.06, ty + 0.064, 0.0605, BL, seg=14, **k)
    gtube(P, (tx + 0.05, ty + 0.05, 0.06), (tx + 0.1, ty + 0.1, 0.06), 0.011, WHITE, seg=8, **k)
    for j in range(5):
        a = j * math.pi / 5
        p0 = (tx - 0.058 - 0.025 * math.sin(a), ty + 0.04 + 0.06 * (1 - math.cos(a)) / 2, 0.06)
        a2 = (j + 1) * math.pi / 5
        p1 = (tx - 0.058 - 0.025 * math.sin(a2), ty + 0.04 + 0.06 * (1 - math.cos(a2)) / 2, 0.06)
        gtube(P, p0, p1, 0.007, WHITE, seg=6, **k)
    # due tazzine coi piattini davanti
    for cx, cz in ((0.08, -0.08), (0.0, -0.1)):
        gcyl(P, cx, cz, 0, 0.006, 0.045, WHITE, seg=14, **k)
        gcyl(P, cx, cz, 0.006, 0.045, 0.022, WHITE, r1=0.032, seg=14, **k)
        gcyl(P, cx, cz, 0.04, 0.045, 0.0325, GOLD, seg=14, **k)
        gtube(P, (cx + 0.03, 0.035, cz), (cx + 0.045, 0.025, cz), 0.006, WHITE, seg=5, **k)
    P.make('servizio', r, col)
    return [r]


# ============================================================ tappeto da parete (in mano arrotolato, in posto appeso)
def tappeto():
    roots = []
    RED_C = (0.55, 0.15, 0.12)
    NAVY = (0.12, 0.1, 0.25)
    OCHRE = (0.85, 0.65, 0.3)
    CREAM = (0.9, 0.85, 0.72)
    # appeso: 1,6 × 1,1, centrato sull'origine, davanti +z
    r, col = fk.root('bottino-tappeto-in-posto', x=0)
    P = fk.Part(90)
    gbox(P, -0.8, 0.8, -0.55, 0.55, -0.015, 0.015, NAVY, **k)
    gbox(P, -0.7, 0.7, -0.45, 0.45, 0.015, 0.018, RED_C, **k)
    for y in (-0.45, 0.45):                                                          # le greche dei bordi
        for j in range(15):
            x = -0.7 + j * 0.1
            gbox(P, x, x + 0.05, y - 0.04 if y > 0 else y + 0.01, y - 0.01 if y > 0 else y + 0.04, 0.015, 0.019, OCHRE, **k)
    for x in (-0.75, 0.75):
        for j in range(9):
            y = -0.4 + j * 0.1
            gbox(P, x - 0.02, x + 0.02, y, y + 0.05, 0.015, 0.019, OCHRE, **k)
    # il medaglione in mezzo e i quattro mezzi medaglioni agli angoli, a rombi
    for (cx, cy, s) in ((0, 0, 0.26), (-0.7, 0.45, 0.14), (0.7, 0.45, 0.14), (-0.7, -0.45, 0.14), (0.7, -0.45, 0.14)):
        for f, c in ((1.0, NAVY), (0.72, OCHRE), (0.45, CREAM), (0.2, RED_C)):
            gbox(P, cx - s * f, cx + s * f, cy - s * f, cy + s * f, 0.018, 0.02 + (1 - f) * 0.004, c, rot=(0, 0, math.pi / 4), **k)
    for (cx, cy) in ((-0.38, 0.22), (0.38, 0.22), (-0.38, -0.22), (0.38, -0.22)):    # le stelline
        for a in (0, math.pi / 4):
            gbox(P, cx - 0.05, cx + 0.05, cy - 0.012, cy + 0.012, 0.018, 0.021, CREAM, rot=(0, 0, a), **k)
            gbox(P, cx - 0.012, cx + 0.012, cy - 0.05, cy + 0.05, 0.018, 0.021, CREAM, rot=(0, 0, a), **k)
    for x in (-0.8, 0.8):                                                            # le frange
        for j in range(22):
            y = -0.52 + j * 0.05
            gbox(P, x - 0.035 if x < 0 else x, x if x < 0 else x + 0.035, y - 0.006, y + 0.006, -0.004, 0.004, CREAM, **k)
    P.make('tappeto', r, col)
    roots.append(r)
    # arrotolato: lungo x, 1,5, con la spirale alle teste e due spaghi
    r, col = fk.root('bottino-tappeto-in-mano', x=2.5)
    P = fk.Part(91)
    gtube(P, (-0.75, 0.13, 0), (0.75, 0.13, 0), 0.13, RED_C, seg=16, **k)
    for j in range(7):                                                               # il disegno che si vede fuori
        x = -0.6 + j * 0.2
        gtube(P, (x, 0.13, 0), (x + 0.06, 0.13, 0), 0.132, NAVY if j % 2 else OCHRE, seg=16, **k)
    for s in (-1, 1):
        xe = s * 0.75
        for j, (rr, c) in enumerate(((0.13, NAVY), (0.105, RED_C), (0.08, OCHRE), (0.055, NAVY), (0.03, RED_C), (0.012, BLACK))):
            gtube(P, (xe, 0.13, 0), (xe + s * (0.003 + j * 0.001), 0.13, 0), rr, c, seg=16, **k)
        for j in range(12):                                                          # le frange che pendono
            a = j * math.pi / 6
            gtube(P, (xe, 0.13 + 0.1 * math.sin(a), 0.1 * math.cos(a)), (xe + s * 0.05, 0.12 + 0.1 * math.sin(a) - 0.02, 0.1 * math.cos(a)),
                  0.004, CREAM, seg=3, **k)
    for x in (-0.4, 0.4):                                                            # gli spaghi
        gtube(P, (x, 0.13, 0), (x + 0.015, 0.13, 0), 0.136, (0.7, 0.62, 0.45), seg=16, **k)
        gtube(P, (x, 0.268, 0), (x + 0.02, 0.29, 0.03), 0.006, (0.7, 0.62, 0.45), seg=4, **k)
    P.make('tappeto', r, col)
    roots.append(r)
    return roots


# ============================================================ i piccoli
def orologio():
    """da polso, steso: cinturino di cuoio, cassa d'oro, quadrante bianco con le lancette"""
    r, col = fk.root('bottino-orologio')
    P = fk.Part(100)
    STRAP = (0.35, 0.22, 0.12)
    gbox(P, -0.03, 0.03, 0.0, 0.006, -0.01, 0.01, STRAP, **k)  # il cinturino steso
    for s in (-1, 1):  # le punte che si alzano un po'
        gbox(P, s * 0.04 - 0.012, s * 0.04 + 0.012, 0.004, 0.008, -0.01, 0.01, STRAP, rot=(0, 0, s * 0.35), **k)
    for j in range(4):  # i buchi
        gbox(P, 0.024 + j * 0.005, 0.026 + j * 0.005, 0.006, 0.007, -0.002, 0.002, BLACK, **k)
    gbox(P, -0.03, -0.026, 0.0, 0.009, -0.012, 0.012, GOLD, **k)  # la fibbia
    gcyl(P, 0, 0, 0.012, 0.024, 0.021, GOLD, seg=16, **k)
    gcyl(P, 0, 0, 0.024, 0.026, 0.018, WHITE, seg=16, **k)
    for i in range(12):
        a = i * math.pi / 6
        gbox(P, 0.015 * math.cos(a) - 0.0015, 0.015 * math.cos(a) + 0.0015, 0.026, 0.027,
             0.015 * math.sin(a) - 0.0015, 0.015 * math.sin(a) + 0.0015, BLACK, **k)
    gbox(P, -0.001, 0.001, 0.027, 0.028, -0.012, 0.0, BLACK, **k)
    gbox(P, 0.0, 0.008, 0.027, 0.028, -0.001, 0.001, BLACK, **k)
    gtube(P, (0.021, 0.018, 0), (0.027, 0.018, 0), 0.003, GOLD, seg=6, **k)  # la corona
    P.make('orologio', r, col)
    return [r]


def anello():
    r, col = fk.root('bottino-anello')
    P = fk.Part(110)
    n = 20
    for i in range(n):  # la fascia, in piedi
        a0, a1 = 2 * math.pi * i / n, 2 * math.pi * (i + 1) / n
        gtube(P, (0.021 * math.sin(a0), 0.025 + 0.021 * math.cos(a0), 0), (0.021 * math.sin(a1), 0.025 + 0.021 * math.cos(a1), 0),
              0.0045, GOLD, seg=6, **k)
    gcyl(P, 0, 0, 0.044, 0.05, 0.01, GOLD, r1=0.012, seg=8, **k)  # il castone con le griffe
    for j in range(4):
        a = j * math.pi / 2 + math.pi / 4
        gtube(P, (0.009 * math.cos(a), 0.048, 0.009 * math.sin(a)), (0.008 * math.cos(a), 0.06, 0.008 * math.sin(a)), 0.0015, GOLD, seg=4, **k)
    gcyl(P, 0, 0, 0.05, 0.056, 0.011, (0.7, 0.1, 0.15), r1=0.011, seg=8, **k)
    gcyl(P, 0, 0, 0.056, 0.062, 0.011, (0.8, 0.15, 0.2), r1=0.004, seg=8, **k)
    P.make('anello', r, col)
    return [r]


def banconote():
    r, col = fk.root('bottino-banconote')
    P = fk.Part(120)
    c = (0.45, 0.6, 0.4)
    rr = P.rnd
    for j in range(10):  # le banconote un po' storte
        y = j * 0.0055
        gbox(P, -0.075, 0.075, y, y + 0.005, -0.038, 0.038, c if j % 3 else (0.55, 0.45, 0.6), rot=(0, rr.uniform(-0.06, 0.06), 0), **k)
    yt = 0.055
    gbox(P, -0.072, 0.072, yt, yt + 0.002, -0.036, 0.036, (0.55, 0.7, 0.5), **k)    # quella sopra, col disegno
    gbox(P, 0.02, 0.06, yt + 0.002, yt + 0.003, -0.025, 0.025, (0.35, 0.5, 0.32), **k)
    ball(P, 0.04, yt + 0.003, 0, 0.014, 0.001, 0.018, (0.75, 0.8, 0.65), seg=8, rings=3)   # l'ovale col ritratto
    for x in (-0.06, -0.035):
        gbox(P, x, x + 0.018, yt + 0.002, yt + 0.003, 0.02, 0.03, (0.3, 0.42, 0.28), **k)  # i numeri
    gbox(P, -0.02, 0.0, 0.0, yt + 0.004, -0.039, 0.039, (0.85, 0.3, 0.25), **k)   # la fascetta
    P.make('banconote', r, col)
    return [r]


def calzino():
    r, col = fk.root('bottino-calzino')
    P = fk.Part(130)
    c = (0.6, 0.55, 0.5)
    ball(P, 0, 0.06, 0, 0.06, 0.07, 0.06, c, seg=12, rings=7)                    # la pancia piena di soldi
    gcyl(P, 0, 0, 0.08, 0.2, 0.055, c, r1=0.045, seg=12, **k)
    for j in range(4):  # il bordo a coste
        y = 0.19 + j * 0.008
        gcyl(P, 0, 0, y, y + 0.006, 0.048, (0.6, 0.15, 0.12), seg=12, **k)
    for y in (0.12, 0.15):
        gcyl(P, 0, 0, y, y + 0.01, 0.0525, (0.6, 0.15, 0.12), seg=12, **k)
    ball(P, 0.0, 0.025, 0.06, 0.045, 0.03, 0.05, (0.45, 0.42, 0.38), seg=10)     # la punta del piede
    ball(P, 0, 0.02, -0.04, 0.04, 0.03, 0.03, (0.45, 0.42, 0.38), seg=8)
    gbox(P, 0.015, 0.03, 0.05, 0.06, 0.05, 0.065, (0.85, 0.8, 0.7), **k)        # un rammendo
    for j, (dx, dz, a) in enumerate(((-0.015, 0.0, 0.2), (0.012, 0.01, -0.25), (0.0, -0.015, 0.05))):  # i soldi che spuntano
        gbox(P, dx - 0.025, dx + 0.025, 0.2, 0.26, dz - 0.002, dz + 0.002, (0.45, 0.6, 0.4) if j != 1 else (0.55, 0.45, 0.6),
             rot=(0.15, 0, a), **k)
    P.make('calzino', r, col)
    return [r]


def videocassetta():
    r, col = fk.root('bottino-videocassetta')
    P = fk.Part(140)
    c = (0.1, 0.1, 0.12)
    gbox(P, -0.095, 0.095, 0, 0.025, -0.052, 0.052, c, **k)
    gbox(P, -0.093, 0.093, 0.025, 0.026, -0.05, 0.05, (0.14, 0.14, 0.16), **k)
    for x in (-0.045, 0.045):  # le due finestrelle con le bobine di nastro
        gbox(P, x - 0.03, x + 0.03, 0.026, 0.027, -0.02, 0.02, (0.2, 0.22, 0.25), **k)
        gcyl(P, x, 0, 0.027, 0.0275, 0.017 if x < 0 else 0.01, (0.3, 0.22, 0.15), seg=12, **k)
        gcyl(P, x, 0, 0.0275, 0.028, 0.005, WHITE, seg=8, **k)
    gbox(P, -0.07, 0.07, 0.026, 0.027, 0.025, 0.048, WHITE, **k)                 # l'etichetta scritta a mano
    for j, w in enumerate((0.1, 0.07)):
        gbox(P, -0.06, -0.06 + w, 0.027, 0.0275, 0.03 + j * 0.008, 0.033 + j * 0.008, (0.15, 0.2, 0.55), **k)
    gbox(P, -0.095, 0.095, 0.004, 0.022, 0.052, 0.054, (0.14, 0.14, 0.16), **k)  # lo sportello del nastro
    gbox(P, 0.06, 0.08, 0.008, 0.016, 0.054, 0.055, WHITE, **k)                  # la linguetta
    P.make('videocassetta', r, col)
    return [r]


def bottiglia(P, c, label, cap, h=0.29, flat=False):
    """bottiglia alta: corpo, spalle, collo, tappo; etichetta davanti (+z)"""
    rz = 0.028 if flat else 0.034
    gtube(P, (0, 0.0, 0), (0, 0.18, 0), 0.034, c, seg=14, **k) if not flat else None
    if flat:
        gbox(P, -0.042, 0.042, 0.0, 0.18, -rz, rz, c, **k)
        ball(P, 0, 0.18, 0, 0.042, 0.03, rz, c, seg=12)
    else:
        ball(P, 0, 0.18, 0, 0.034, 0.03, 0.034, c, seg=14)
    gcyl(P, 0, 0, 0.19, h - 0.03, 0.013, c, seg=10, **k)
    gcyl(P, 0, 0, h - 0.035, h, 0.016, cap, seg=10, **k)
    gcyl(P, 0, 0, h - 0.06, h - 0.035, 0.0145, cap, seg=10, **k)
    if label:
        gbox(P, -0.03, 0.03, 0.05, 0.13, rz, rz + 0.003, label, **k)
    return rz


def cognac():
    r, col = fk.root('bottino-cognac')
    P = fk.Part(150)
    c = (0.55, 0.3, 0.1)
    G = (0.85, 0.75, 0.45)
    rz = bottiglia(P, c, G, (0.75, 0.6, 0.2), flat=True)
    gbox(P, -0.026, 0.026, 0.06, 0.12, rz + 0.003, rz + 0.004, (0.3, 0.12, 0.08), **k)
    for j in range(5):  # le cinque stelle
        ball(P, -0.02 + j * 0.01, 0.105, rz + 0.005, 0.004, 0.004, 0.001, GOLD, seg=5, rings=3)
    disc(P, 0, 0.078, rz + 0.004, 0.012, GOLD, t=0.002, seg=12)                 # il medaglione
    gbox(P, -0.02, 0.02, 0.15, 0.17, rz - 0.004, rz + 0.001, G, **k)            # la fascetta sul collo
    P.make('cognac', r, col)
    return [r]


def vodka():
    r, col = fk.root('bottino-vodka')
    P = fk.Part(160)
    c = (0.8, 0.88, 0.9)
    rz = bottiglia(P, c, None, RED)
    gcyl(P, 0, 0, 0.05, 0.13, 0.0355, WHITE, seg=14, **k)                       # l'etichetta tutta attorno
    gcyl(P, 0, 0, 0.1, 0.112, 0.036, RED, seg=14, **k)
    gbox(P, -0.01, 0.01, 0.07, 0.076, 0.0, 0.037, (0.55, 0.45, 0.2), **k)
    for j in range(3):
        gbox(P, -0.012, 0.012 - j * 0.005, 0.083 + j * 0.005, 0.085 + j * 0.005, 0.0, 0.037, (0.3, 0.3, 0.3), **k)
    P.make('vodka', r, col)
    return [r]


def cetriolini():
    r, col = fk.root('bottino-cetriolini')
    P = fk.Part(170)
    GL = (0.75, 0.82, 0.7)
    gcyl(P, 0, 0, 0, 0.15, 0.055, GL, seg=16, **k)
    rr = P.rnd
    for j in range(9):  # i cetriolini schiacciati contro il vetro, l'aneto, l'aglio
        a = j * 2 * math.pi / 9
        y = 0.02 + (j % 3) * 0.045
        ball(P, 0.049 * math.cos(a), y + 0.02, 0.049 * math.sin(a), 0.009, 0.024, 0.009, (0.3, 0.45, 0.18), seg=6, rings=4)
    for j in range(3):
        a = j * 2.1
        gtube(P, (0.055 * math.cos(a), 0.03, 0.055 * math.sin(a)), (0.056 * math.cos(a + 0.3), 0.13, 0.056 * math.sin(a + 0.3)), 0.002,
              (0.35, 0.5, 0.2), seg=3, **k)
    ball(P, 0.05, 0.11, 0.025, 0.008, 0.01, 0.008, (0.95, 0.93, 0.85), seg=6, rings=3)
    gcyl(P, 0, 0, 0.15, 0.162, 0.058, GOLD, seg=16, **k)                         # il coperchio
    gcyl(P, 0, 0, 0.162, 0.17, 0.05, GOLD, seg=16, **k)
    gbox(P, -0.03, 0.03, 0.06, 0.1, 0.054, 0.058, WHITE, **k)                     # l'etichetta scritta a mano
    gbox(P, -0.02, 0.02, 0.078, 0.082, 0.058, 0.059, (0.15, 0.2, 0.55), **k)
    P.make('cetriolini', r, col)
    return [r]


def cellulare():
    r, col = fk.root('bottino-cellulare')
    P = fk.Part(180)
    c = (0.12, 0.12, 0.13)
    gbox(P, -0.032, 0.032, 0, 0.22, -0.02, 0.02, c, **k)
    gbox(P, -0.03, 0.03, 0.005, 0.03, 0.02, 0.022, (0.2, 0.2, 0.22), **k)        # il microfono
    for j in range(3):
        gbox(P, -0.015, 0.015, 0.012 + j * 0.005, 0.014 + j * 0.005, 0.022, 0.023, BLACK, **k)
    for row in range(4):  # i tasti
        for c_ in range(3):
            x, y = -0.018 + c_ * 0.018, 0.045 + row * 0.02
            gbox(P, x - 0.007, x + 0.007, y - 0.006, y + 0.006, 0.02, 0.025, (0.55, 0.55, 0.55) if row else (0.35, 0.55, 0.35), **k)
    gbox(P, -0.026, 0.026, 0.14, 0.19, 0.02, 0.022, (0.25, 0.25, 0.26), **k)      # la cornice dello schermino
    for j in range(4):  # l'altoparlante
        gbox(P, -0.012, 0.012, 0.197 + j * 0.005, 0.199 + j * 0.005, 0.02, 0.022, BLACK, **k)
    gcyl(P, 0.02, -0.005, 0.22, 0.33, 0.006, BLACK, seg=6, **k)                   # l'antenna
    ball(P, 0.02, 0.335, -0.005, 0.01, 0.01, 0.01, BLACK, seg=6, rings=3)
    P.make('cellulare', r, col)
    L = fk.Part(181)
    gbox(L, -0.022, 0.022, 0.148, 0.182, 0.022, 0.024, (0.45, 0.75, 0.35), **k)
    L.make('luce_schermo', r, col)
    return [r]


def collana():
    r, col = fk.root('bottino-collana')
    P = fk.Part(190)
    c = (0.92, 0.88, 0.8)
    n = 26
    for i in range(n):  # le perle, a goccia un po' molle
        a = 2 * math.pi * i / n
        x = math.cos(a) * 0.045 + 0.012 * math.cos(2 * a)
        z = math.sin(a) * 0.038
        ball(P, x, 0.006, z, 0.0065, 0.0065, 0.0065, c, seg=7, rings=4)
    gbox(P, -0.052, -0.04, 0.002, 0.01, -0.004, 0.004, GOLD, **k)                   # il fermaglio
    ball(P, 0.068, 0.008, 0, 0.012, 0.008, 0.01, (0.5, 0.1, 0.15), seg=8)          # il pendente
    gcyl(P, 0.068, 0, 0.0, 0.006, 0.014, GOLD, seg=10, **k)
    P.make('collana', r, col)
    return [r]


def rame():
    r, col = fk.root('bottino-rame')
    P = fk.Part(200)
    c = (0.78, 0.42, 0.22)
    c2 = (0.85, 0.5, 0.28)
    for z, y in ((-0.032, 0.016), (0.0, 0.016), (0.032, 0.016), (-0.016, 0.044), (0.016, 0.044)):  # il fascio
        gtube(P, (-0.17, y, z), (0.17, y, z), 0.015, c, seg=10, **k)
        disc(P, 0.17, y, z, 0.009, (0.25, 0.15, 0.1), axis='x', t=0.002, seg=8)
    gtube(P, (0.17, 0.044, 0.016), (0.2, 0.074, 0.016), 0.015, c2, seg=10, **k)   # uno piegato, con la curva
    gtube(P, (-0.18, 0.044, -0.016), (-0.17, 0.044, -0.016), 0.018, c2, seg=10, **k)  # un manicotto saldato
    for x in (-0.09, 0.09):  # il filo di ferro che li tiene
        for j in range(3):
            gtube(P, (x + j * 0.006, 0.0, -0.05), (x + j * 0.006, 0.065, -0.05), 0.0025, (0.35, 0.35, 0.37), seg=4, **k)
            gtube(P, (x + j * 0.006, 0.065, -0.05), (x + j * 0.006, 0.065, 0.05), 0.0025, (0.35, 0.35, 0.37), seg=4, **k)
    for x in (-0.12, 0.03):  # macchie verdi di ossido
        ball(P, x, 0.03, 0.045, 0.012, 0.008, 0.004, (0.35, 0.55, 0.45), seg=6, rings=3)
    P.make('rame', r, col)
    return [r]


ASSETS = {'bottino-televisore': televisore, 'bottino-radio': radio, 'bottino-videoregistratore': videoregistratore,
          'bottino-telefono': telefono, 'bottino-icona': icona, 'bottino-trapano': trapano,
          'bottino-macchinaFoto': macchinaFoto, 'bottino-cristalli': cristalli, 'bottino-servizio': servizio,
          'bottino-tappeto': tappeto, 'bottino-orologio': orologio, 'bottino-anello': anello,
          'bottino-banconote': banconote, 'bottino-calzino': calzino, 'bottino-videocassetta': videocassetta,
          'bottino-cognac': cognac, 'bottino-vodka': vodka, 'bottino-cetriolini': cetriolini,
          'bottino-cellulare': cellulare, 'bottino-collana': collana, 'bottino-rame': rame}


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
