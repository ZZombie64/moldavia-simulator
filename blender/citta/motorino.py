# Il motorino di Fred rifatto (Phil, 22 dicembre): uno scooter anni 90 vissuto, stesse misure di guida di prima
# (vehicles/moped.ts: ruote da 0,2 a x ±0,6, sella a 0,74, sterzo a 0,5/0,62). Dietro il portapacchi con l'asse di legno,
# dove si lega un oggetto pesante; la cassetta del latte è passata davanti. E la cinghia elastica che lo tiene.
# Coordinate del gioco (x avanti, y su, z a destra). Si lancia: motorino.run(cartella blender/, [id...]).
import math, builtins
import sputnik as S
from arredo import start, tube, line, TAU, n_
fk = builtins.fk
gbox = S.gbox

BODY = (0.8, 0.8, 0.8)          # prende il colore dello slot: qui conta solo il chiaro e lo scuro
BODY_D = (0.55, 0.55, 0.55)
PLASTIC = (0.17, 0.17, 0.18)
BLACK = (0.07, 0.07, 0.08)
TYRE = (0.1, 0.1, 0.1)
CHROME = (0.68, 0.69, 0.7)
STEEL = (0.45, 0.46, 0.47)
RUST = (0.45, 0.27, 0.15)
SEAT = (0.13, 0.1, 0.09)
CREAM = (0.85, 0.82, 0.74)
WOOD = (0.55, 0.39, 0.23)
WOOD_D = (0.4, 0.27, 0.15)
MILK = (0.88, 0.7, 0.12)
TAPE = (0.6, 0.6, 0.58)
HEAD = (0.5, 0.62, 0.0)
X, R = 0.6, 0.2


def loft(P, rings, c, **kw):
    """pelle tesa fra anelli di punti (tutti con lo stesso numero di punti), chiusa ai capi"""
    n = len(rings[0])
    vs = [(p[0], -p[2], p[1]) for r in rings for p in r]
    fs = [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for i in range(len(rings) - 1) for j in range(n)]
    fs += [tuple(reversed(range(n))), tuple(range((len(rings) - 1) * n, len(rings) * n))]
    P._add(vs, fs, c, **{**n_, 'mottle': 0.03, **kw})


def oval(f, a, b, n=12, k=0.7):
    """un ovale squadrato di semiassi a, b; f(u, v) lo porta nello spazio"""
    s = lambda v: math.copysign(abs(v) ** k, v)
    return [f(a * s(math.cos(TAU * (i + 0.5) / n)), b * s(math.sin(TAU * (i + 0.5) / n))) for i in range(n)]


def along_x(P, secs, c, **kw):
    """secs: (x, y sotto, y sopra, mezza larghezza)"""
    loft(P, [oval(lambda u, v, x=x, m=(y0 + y1) / 2: (x, m + v, u), hw, (y1 - y0) / 2) for x, y0, y1, hw in secs], c, **kw)


def up_y(P, secs, c, **kw):
    """secs: (y, x centro, mezzo spessore, mezza larghezza)"""
    loft(P, [oval(lambda u, v, y=y, x=x: (x + v, y, -u), hw, t) for y, x, t, hw in secs], c, **kw)


def lathe(P, cx, cy, prof, c, n=18, **kw):
    """un profilo (raggio, z) girato attorno all'asse della ruota"""
    vs, m = [], len(prof)
    for i in range(n):
        a = TAU * i / n
        vs += [(cx + r * math.cos(a), -z, cy + r * math.sin(a)) for r, z in prof]
    fs = [(i * m + j, i * m + j + 1, ((i + 1) % n) * m + j + 1, ((i + 1) % n) * m + j) for i in range(n) for j in range(m - 1)]
    P._add(vs, fs, c, **{**n_, 'mottle': 0.03, **kw})


def wheel(P, x):
    w = 0.05
    lathe(P, x, R, [(0.115, -w * 0.8), (0.15, -w), (0.185, -w * 0.85), (0.2, -w * 0.35), (0.2, w * 0.35), (0.185, w * 0.85), (0.15, w), (0.115, w * 0.8)], TYRE)
    lathe(P, x, R, [(0.118, -0.036), (0.1, -0.03), (0.1, 0.03), (0.118, 0.036)], CHROME)
    for i in range(5):                                      # cerchio a cinque razze larghe
        a = TAU * i / 5 + 0.3
        tube(P, (x + 0.02 * math.cos(a), R + 0.02 * math.sin(a), 0), (x + 0.108 * math.cos(a), R + 0.108 * math.sin(a), 0), 0.017, CHROME, 5, **n_)
    tube(P, (x, R, -0.06), (x, R, 0.06), 0.028, STEEL, 8, **n_)
    for i in range(18):                                     # i tasselli
        a = TAU * i / 18
        for z in ((-0.022,) if i % 2 else (0.022,)):
            gbox(P, x + 0.2 * math.cos(a) - 0.008, x + 0.2 * math.cos(a) + 0.008, R + 0.2 * math.sin(a) - 0.012, R + 0.2 * math.sin(a) + 0.012, z - 0.018, z + 0.018, TYRE, rot=(0, 0, a), **n_)


def hang(P, name, root, col, pivot=None):
    """chiude una mesh; pivot: il vuoto a cui è appesa, col perno in quel punto"""
    ob = P.make(name, pivot[0] if pivot else root, col)
    if pivot:
        x, y, z = pivot[1]
        ob.location = (-x, z, -y)
    return ob


def piece(tag, at, root, col):
    return fk.empty('pezzo_' + tag, (at[0], -at[2], at[1]), root, col), at


def motorino():
    r, col, P, _ = start('motorino', 9200)
    B, L, V = fk.Part(1), fk.Part(2), fk.Part(3)            # carrozzeria, luci, cose sottili
    # --- la coda: panciuta, con la sella sopra
    along_x(B, [(-0.03, 0.27, 0.6, 0.11), (-0.1, 0.27, 0.66, 0.16), (-0.3, 0.36, 0.67, 0.19), (-0.52, 0.45, 0.68, 0.2), (-0.72, 0.5, 0.69, 0.18), (-0.88, 0.55, 0.69, 0.12), (-0.95, 0.6, 0.68, 0.07)], BODY)
    along_x(P, [(0.02, 0.68, 0.74, 0.09), (-0.04, 0.66, 0.775, 0.14), (-0.22, 0.66, 0.765, 0.16), (-0.36, 0.66, 0.78, 0.16), (-0.42, 0.66, 0.82, 0.155), (-0.54, 0.66, 0.82, 0.14), (-0.58, 0.67, 0.78, 0.11)], SEAT)
    along_x(P, [(0.0, 0.655, 0.685, 0.12), (-0.2, 0.655, 0.685, 0.168), (-0.45, 0.655, 0.685, 0.165), (-0.59, 0.655, 0.685, 0.11)], CREAM)
    gbox(P, -0.24, -0.1, 0.764, 0.775, -0.13, 0.05, TAPE, rot=(0, 0.35, 0), **n_)            # lo strappo col nastro da pacchi
    # --- pedana, tappetino, tunnel e fianchi bassi
    gbox(P, -0.18, 0.33, 0.215, 0.27, -0.17, 0.17, PLASTIC, **n_)
    gbox(P, -0.12, 0.27, 0.268, 0.282, -0.14, 0.14, BLACK, **n_)
    for i in range(5):
        gbox(P, -0.08 + i * 0.075, -0.05 + i * 0.075, 0.28, 0.29, -0.12, 0.12, PLASTIC, **n_)
    for s in (-1, 1):
        gbox(B, -0.2, 0.32, 0.19, 0.3, s * 0.18 - 0.016, s * 0.18 + 0.016, BODY_D, taper=0.1, **n_)
    # --- lo scudo, col muso e la griglia del clacson
    up_y(B, [(0.24, 0.31, 0.035, 0.16), (0.4, 0.35, 0.04, 0.205), (0.6, 0.405, 0.045, 0.215), (0.78, 0.435, 0.045, 0.17), (0.9, 0.44, 0.035, 0.09)], BODY)
    up_y(B, [(0.42, 0.4, 0.03, 0.07), (0.55, 0.45, 0.05, 0.1), (0.75, 0.475, 0.045, 0.09), (0.86, 0.46, 0.03, 0.05)], BODY)
    for i in range(4):
        gbox(P, 0.49, 0.505, 0.58 + i * 0.032, 0.594 + i * 0.032, -0.05, 0.05, BLACK, **n_)
    for s in (-1, 1):
        gbox(L, 0.43, 0.46, 0.66, 0.71, s * 0.145 - 0.035, s * 0.145 + 0.035, (1.0, 0.55, 0.12), rot=(0, -s * 0.35, 0), **n_)
        gbox(L, -0.93, -0.89, 0.6, 0.64, s * 0.1 - 0.03, s * 0.1 + 0.03, (1.0, 0.5, 0.1), rot=(0, s * 0.5, 0), **n_)
    gbox(P, 0.3, 0.36, 0.52, 0.74, -0.13, 0.13, PLASTIC, rot=(0, 0, -0.22), **n_)            # il cassettino dietro lo scudo
    tube(P, (0.315, 0.66, 0.0), (0.27, 0.655, 0.0), 0.012, CHROME, 6, **n_)                  # il gancio per la borsa
    # --- motore, marmitta da smanettone, pedivella, cavalletto
    gbox(P, -0.66, -0.3, 0.19, 0.32, -0.14, -0.06, STEEL, taper=0.15, **n_)
    tube(P, (-0.6, 0.22, -0.15), (-0.6, 0.22, -0.06), 0.09, STEEL, 12, **n_)
    tube(P, (-0.36, 0.25, -0.15), (-0.36, 0.25, -0.06), 0.065, STEEL, 10, **n_)
    line(P, [(-0.45, 0.22, -0.155), (-0.33, 0.13, -0.17), (-0.33, 0.13, -0.24)], 0.011, CHROME, 5, **n_)
    gbox(P, -0.42, -0.24, 0.24, 0.42, -0.07, 0.09, (0.3, 0.3, 0.3), **n_)
    for i in range(4):
        gbox(P, -0.44, -0.22, 0.27 + i * 0.035, 0.28 + i * 0.035, -0.085, 0.105, STEEL, **n_)
    for a, b, r0, r1, c in (((-0.28, 0.2, 0.1), (-0.42, 0.17, 0.15), 0.022, 0.035, RUST), ((-0.42, 0.17, 0.15), (-0.55, 0.19, 0.16), 0.035, 0.055, RUST), ((-0.55, 0.19, 0.16), (-0.68, 0.23, 0.16), 0.055, 0.035, STEEL), ((-0.66, 0.225, 0.16), (-0.9, 0.31, 0.16), 0.047, 0.047, CHROME), ((-0.9, 0.31, 0.16), (-0.95, 0.327, 0.16), 0.022, 0.022, BLACK)):
        tube(P, a, b, r0, c, 10, r1=r1, **n_)
    line(P, [(-0.2, 0.2, 0.1), (-0.3, 0.05, 0.13), (-0.3, 0.05, -0.13), (-0.2, 0.2, -0.1)], 0.013, STEEL, 5, **n_)
    for s in (-1, 1):                                       # ammortizzatori
        tube(P, (-0.62, 0.24, s * 0.1), (-0.7, 0.53, s * 0.11), 0.012, CHROME, 6, **n_)
        for i in range(5):
            t = 0.25 + i * 0.13
            tube(P, (-0.62 - 0.08 * t, 0.24 + 0.29 * t, s * (0.1 + 0.01 * t)), (-0.625 - 0.08 * t, 0.258 + 0.29 * t, s * (0.1 + 0.01 * t)), 0.026, (0.75, 0.6, 0.12), 8, **n_)
    # --- fanale, parafanghino e targa
    gbox(L, -0.975, -0.93, 0.61, 0.67, -0.055, 0.055, (0.95, 0.12, 0.08), **n_)
    gbox(P, -0.99, -0.78, 0.49, 0.505, -0.06, 0.06, PLASTIC, rot=(0, 0, 0.45), **n_)
    gbox(P, -0.985, -0.97, 0.42, 0.53, -0.09, 0.09, CREAM, rot=(0, 0, -0.2), **n_)
    S.text('targa', 'FRED 50', 0.045, r, col, BLACK, S.Matrix.Translation((-0.989, 0.462, 0)) @ S.Matrix.Rotation(-math.pi / 2, 4, 'Y'))
    # --- il portapacchi: tubi saldati in cortile e un'asse di legno
    for s in (-1, 1):
        tube(P, (-0.56, 0.795, s * 0.17), (-1.02, 0.795, s * 0.17), 0.012, STEEL, 6, **n_)
        tube(P, (-0.6, 0.62, s * 0.17), (-0.6, 0.795, s * 0.17), 0.011, STEEL, 6, **n_)
        tube(P, (-0.8, 0.6, s * 0.14), (-1.0, 0.795, s * 0.17), 0.011, RUST, 6, **n_)
        line(P, [(-0.98, 0.79, s * 0.24), (-0.98, 0.75, s * 0.26), (-0.98, 0.77, s * 0.28)], 0.006, CHROME, 4, **n_)   # i ganci
        line(P, [(-0.62, 0.79, s * 0.24), (-0.62, 0.75, s * 0.26), (-0.62, 0.77, s * 0.28)], 0.006, CHROME, 4, **n_)
    tube(P, (-1.02, 0.795, -0.17), (-1.02, 0.795, 0.17), 0.012, STEEL, 6, **n_)
    for i, c in enumerate((WOOD, WOOD_D, WOOD, WOOD)):
        gbox(P, -0.665 - i * 0.112, -0.56 - i * 0.112, 0.804, 0.823, -0.24 + 0.008 * (i % 2), 0.24 - 0.01 * (i == 2), c, rot=(0, 0.02 * (i - 1.5), 0), **n_)
        for s in (-1, 1):
            tube(P, (-0.61 - i * 0.112, 0.82, s * 0.17), (-0.61 - i * 0.112, 0.827, s * 0.17), 0.009, STEEL, 5, **n_)
    # --- la grinta: strisce bianche e la scritta, che costano meno del motore
    for s in (-1, 1):
        for k in (0, 1):
            gbox(V, -0.62 + k * 0.06, -0.58 + k * 0.06, 0.5, 0.64, s * 0.2 - 0.004, s * 0.2 + 0.004, CREAM, rot=(0, 0, 0.6), **n_)
        S.text('scritta', 'TURBO', 0.085, r, col, CREAM, S.Matrix.Translation((-0.34, 0.545, s * 0.197)) @ (S.Matrix.Identity(4) if s > 0 else S.Matrix.Rotation(math.pi, 4, 'Y')))
    gbox(V, 0.372, 0.412, 0.42, 0.5, 0.1, 0.17, RUST, rot=(0, 0, -0.25), **n_)
    P.make('telaio', r, col)
    B.make('colore_carrozzeria', r, col)
    L.make('luce_frecce', r, col)
    V.make('adesivi', r, col)

    # --- ruota dietro
    g = piece('ruota-post', (-X, R, 0), r, col)
    W = fk.Part(4)
    wheel(W, -X)
    hang(W, 'ruota_dietro', r, col, g)

    # --- davanti, tutto quello che gira col manubrio
    g = piece('sterzo', HEAD, r, col)
    P, B, L = fk.Part(5), fk.Part(6), fk.Part(7)
    wheel(P, X)
    for s in (-1, 1):
        tube(P, (X, R, s * 0.075), (0.5, 0.6, s * 0.06), 0.017, CHROME, 8, **n_)
        tube(P, (X, R, s * 0.075), (X - 0.045, 0.38, s * 0.071), 0.026, PLASTIC, 8, **n_)
    tube(P, (0.5, 0.56, 0), (0.41, 0.98, 0), 0.028, STEEL, 8, **n_)
    arc = [math.radians(a) for a in range(8, 173, 16)]       # il parafango segue la ruota
    loft(B, [[(X + q * math.cos(a), R + q * math.sin(a), z) for q, z in ((0.222, -0.066), (0.25, -0.05), (0.258, 0), (0.25, 0.05), (0.222, 0.066), (0.236, 0))] for a in arc], BODY)
    # il coprimanubrio col faro doppio, il cupolino fumé
    along_x(B, [(0.3, 0.97, 1.05, 0.1), (0.36, 0.94, 1.09, 0.17), (0.44, 0.94, 1.1, 0.17), (0.51, 0.96, 1.08, 0.13), (0.54, 0.98, 1.06, 0.1)], BODY)
    gbox(P, 0.53, 0.55, 0.98, 1.06, -0.105, 0.105, PLASTIC, **n_)
    for s in (-1, 1):
        tube(L, (0.545, 1.02, s * 0.052), (0.562, 1.02, s * 0.052), 0.036, (1.0, 0.92, 0.68), 12, **n_)
    gbox(P, 0.44, 0.452, 1.07, 1.19, -0.11, 0.11, (0.16, 0.19, 0.22), rot=(0, 0, 0.45), taper=0.2, **n_)
    gbox(P, 0.33, 0.4, 1.075, 1.1, -0.08, 0.08, BLACK, rot=(0, 0, 0.3), **n_)                # il cruscotto
    tube(P, (0.352, 1.09, 0.02), (0.345, 1.104, 0.02), 0.028, CREAM, 10, **n_)
    for s in (-1, 1):
        tube(P, (0.39, 1.02, s * 0.14), (0.37, 1.03, s * 0.34), 0.012, CHROME, 6, **n_)
        tube(P, (0.38, 1.028, s * 0.23), (0.37, 1.03, s * 0.35), 0.022, BLACK, 8, **n_)
        line(P, [(0.41, 1.02, s * 0.19), (0.44, 1.02, s * 0.22), (0.42, 1.015, s * 0.33)], 0.007, CHROME, 5, **n_)
    # uno specchietto storto; l'altro è rimasto su un palo
    line(P, [(0.38, 1.04, -0.2), (0.39, 1.17, -0.25), (0.38, 1.24, -0.3)], 0.007, BLACK, 5, **n_)
    gbox(P, 0.37, 0.392, 1.21, 1.29, -0.36, -0.25, PLASTIC, rot=(0.25, 0.2, 0), **n_)
    gbox(P, 0.364, 0.371, 1.22, 1.28, -0.35, -0.26, (0.62, 0.7, 0.76), rot=(0.25, 0.2, 0), **n_)
    line(P, [(0.38, 1.04, 0.2), (0.39, 1.11, 0.22)], 0.007, BLACK, 5, **n_)
    # la cassetta del latte gialla, appesa davanti col fil di ferro
    x0, x1, y0, y1, w = 0.6, 0.82, 0.7, 0.9, 0.15
    gbox(P, x0, x1, y0, y0 + 0.015, -w, w, MILK, **n_)
    for y in (y0 + 0.03, y0 + 0.095, y1 - 0.03):
        h = 0.03 if y > y0 + 0.1 else 0.018
        for x in (x0, x1):
            gbox(P, x - 0.007, x + 0.007, y - 0.01, y - 0.01 + h, -w, w, MILK, **n_)
        for s in (-1, 1):
            gbox(P, x0, x1, y - 0.01, y - 0.01 + h, s * w - 0.007, s * w + 0.007, MILK, **n_)
    for x in (x0, (x0 + x1) / 2, x1):
        for s in (-1, 1):
            gbox(P, x - 0.012, x + 0.012, y0, y1, s * w - 0.009, s * w + 0.009, MILK, **n_)
    for x in (x0, x1):
        for z in (-0.05, 0.05):
            gbox(P, x - 0.009, x + 0.009, y0, y1, z - 0.012, z + 0.012, MILK, **n_)
    for s in (-1, 1):
        line(P, [(0.5, 0.97, s * 0.08), (0.6, 0.88, s * 0.1)], 0.006, STEEL, 4, **n_)
        line(P, [(0.485, 0.68, s * 0.05), (0.6, 0.71, s * 0.08)], 0.008, STEEL, 4, **n_)
    hang(P, 'davanti', r, col, g)
    hang(B, 'colore_carrozzeria', r, col, g)
    hang(L, 'luce_faro', r, col, g)


def cinghia():
    """un tratto di elastico lungo 1 (x da 0 a 1), a strisce come quelli da portapacchi: il gioco lo tende fra due punti"""
    r, col, P, _ = start('cinghia-motorino', 9210)
    for i in range(4):
        gbox(P, i / 4, (i + 1) / 4, -0.006, 0.006, -0.014, 0.014, (0.75, 0.16, 0.13) if i == 3 else (0.16, 0.24, 0.55), **n_)
    P.make('elastico', r, col)


ASSETS = {'motorino': motorino, 'cinghia-motorino': cinghia}


def run(base, only=None):
    import vk
    return vk.run_assets(ASSETS, base, only)
