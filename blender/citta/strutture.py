# Le strutture dei cortili della città (catalogo citta/cortili.ts): piccionaia, pozzo, pergola, cabina elettrica,
# box di lamiera, porta da calcio, canestro. Coordinate del gioco (x avanti, y su, z), davanti +x, origine a terra.
# Collisori e ingombri come nella versione in codice. Si lancia: strutture.run(cartella blender/, [id...]).
import math, random, builtins
import bmesh
import sputnik as S
from arredo import tube, line, ring, start, n_, TAU
from bottino import ball
fk = builtins.fk
gbox, gcyl, gcol = S.gbox, S.gcyl, S.gcol

BLUE = (0.2, 0.42, 0.62)
BLUE_D = (0.15, 0.32, 0.5)
WHITE = (0.86, 0.85, 0.78)
LIME = (0.82, 0.81, 0.74)
WOOD = (0.62, 0.45, 0.28)
WOOD_D = (0.3, 0.18, 0.11)
RUST = (0.45, 0.3, 0.2)
RUST_L = (0.56, 0.35, 0.21)
METAL = (0.45, 0.45, 0.42)
CHROME = (0.7, 0.7, 0.68)
CONC = (0.56, 0.54, 0.5)
CONC_D = (0.44, 0.42, 0.38)
BLACK = (0.07, 0.07, 0.08)
ROPE = (0.6, 0.52, 0.36)
BRICK = (0.56, 0.34, 0.26)
YELLOW = (0.88, 0.72, 0.18)
RED = (0.7, 0.2, 0.15)
VINE = ((0.24, 0.38, 0.14), (0.3, 0.42, 0.16), (0.2, 0.32, 0.13), (0.4, 0.47, 0.17))
GRAPE = (0.32, 0.14, 0.36)
TYRE = (0.09, 0.09, 0.1)


def loft(P, rings, c, caps=True, close=True, **kw):
    """superficie fra più contorni (coordinate del gioco) con lo stesso numero di punti; le normali vanno in fuori"""
    n = len(rings[0])
    verts = [(p[0], -p[2], p[1]) for r in rings for p in r]
    faces = []
    for k in range(len(rings) - 1):
        for i in range(n if close else n - 1):
            j = (i + 1) % n
            faces.append((k * n + i, k * n + j, (k + 1) * n + j, (k + 1) * n + i))
    if caps:
        faces += [tuple(range(n)), tuple(range((len(rings) - 1) * n, len(rings) * n))]
    vs = P._add(verts, faces, c, **kw)
    bmesh.ops.recalc_face_normals(P.bm, faces=list({f for v in vs for f in v.link_faces}))
    return vs


def shade(c, f):
    return tuple(min(1, v * f) for v in c)


def torus(P, c, R, r, col, axis='y', n=12, seg=6, **kw):
    """anello chiuso senza giunture (gomme, cerchi)"""
    f = {'z': lambda u, v, w: (c[0] + u, c[1] + v, c[2] + w), 'x': lambda u, v, w: (c[0] + w, c[1] + v, c[2] + u), 'y': lambda u, v, w: (c[0] + u, c[1] + w, c[2] + v)}[axis]
    q = lambda a: [f((R + r * math.cos(TAU * j / seg)) * math.cos(a), (R + r * math.cos(TAU * j / seg)) * math.sin(a), r * math.sin(TAU * j / seg)) for j in range(seg)]
    loft(P, [q(TAU * i / n) for i in range(n + 1)], col, caps=False, **kw)


def sheet(P, x0, x1, z0, z1, ytop, c, waves=9, amp=0.035, parts=3, rust=RUST_L, seed=1, th=0.03):
    """lamiera ondulata: le onde corrono lungo x; ytop(x) è la quota. Fogli accostati, qualcuno arrugginito"""
    r = random.Random(seed)
    w = (z1 - z0) / parts
    for k in range(parts):
        a, b = z0 + k * w - 0.02, z0 + (k + 1) * w + 0.02
        n = waves * 2
        top = [(a + (b - a) * i / n, amp * (i % 2) + 0.012 * (k % 2)) for i in range(n + 1)]
        prof = top + [(top[-1][0], top[-1][1] - th), (top[0][0], top[0][1] - th)]
        dx0, dx1 = r.uniform(-0.05, 0.05), r.uniform(-0.05, 0.05)
        m = x0 + (x1 - x0) * r.uniform(0.35, 0.65)
        col = shade(c, r.uniform(0.92, 1.1))
        loft(P, [[(x, ytop(x) + y, z) for z, y in prof] for x in (x0 + dx0, m)], col, mottle=0.06)
        loft(P, [[(x, ytop(x) + y - 0.001, z) for z, y in prof] for x in (m, x1 + dx1)], rust if k % 2 else shade(col, 0.9), mottle=0.1)


def pigeon(P, x, y, z, a, c, peck=False):
    """un piccione appoggiato alla quota y, che guarda verso l'angolo a"""
    u, w = math.cos(a), math.sin(a)
    at = lambda d, h, s=0.0: (x + u * d - w * s, y + h, z + w * d + u * s)
    dark = shade(c, 0.72)
    tube(P, at(-0.13, 0.09), at(0.02, 0.1), 0.05, c, 6, 0.085, **n_)
    tube(P, at(0.02, 0.1), at(0.11, 0.13), 0.085, c, 6, 0.05, **n_)
    tube(P, at(-0.24, 0.06), at(-0.11, 0.1), 0.03, dark, 4, 0.05, **n_)
    h = at(0.17, 0.08) if peck else at(0.12, 0.23)
    tube(P, at(0.08, 0.13), h, 0.05, (0.3, 0.42, 0.4), 5, 0.04, **n_)
    ball(P, *h, 0.045, 0.045, 0.045, (0.36, 0.38, 0.46), seg=6, rings=4)
    e = (h[0] + u * 0.08, h[1] - (0.05 if peck else 0.01), h[2] + w * 0.08)
    tube(P, h, e, 0.018, YELLOW, 4, 0.004, **n_)
    for s in (-0.03, 0.03):
        tube(P, at(0, 0.0, s), at(0, 0.05, s), 0.01, RED, 3, **n_)


# ============================================================ la piccionaia
def piccionaia():
    r, col, P, rnd = start('piccionaia', 8100)
    D = fk.Part(8101)
    H = [(-0.9, -0.9), (-0.9, 0.9), (0.9, -0.9), (0.9, 0.9)]
    for i, (x, z) in enumerate(H):
        tube(P, (x + 0.05 * (i - 1.5), 0, z), (x, 2.16, z), 0.095, WOOD_D, 7, 0.075)
        gcol(f'col_palo{i}', x - 0.08, x + 0.08, 0, 2.2, z - 0.08, z + 0.08, r, col)
    for s in (-1, 1):                                                             # le controventature
        tube(P, (-0.9, 0.9, s * 0.96), (0.9, 1.95, s * 0.96), 0.035, WOOD, 5)
        tube(P, (s * 0.96, 1.95, -0.9), (s * 0.96, 0.9, 0.9), 0.035, WOOD, 5)
        gbox(P, -1.12, 1.12, 2.02, 2.15, s * 0.9 - 0.05, s * 0.9 + 0.05, WOOD_D)
    for i in range(8):                                                             # il piano di assi
        z = -0.97 + i * 0.277
        gbox(P, -1.1 - rnd.uniform(0, 0.07), 1.1 + rnd.uniform(0, 0.1), 2.15, 2.26 + rnd.uniform(0, 0.015), z - 0.13, z + 0.13, shade(WOOD, rnd.uniform(0.82, 1.1)))
    gcol('col_piano', -1.1, 1.1, 2.15, 2.27, -1.1, 1.1, r, col)
    # la casetta: assi dipinte coi celesti avanzati, una presa da un'altra porta
    gbox(P, -0.97, 0.27, 2.26, 3.62, -0.97, 0.97, BLACK, **n_)
    for i in range(7):
        z = -0.857 + i * 0.2857
        c = RUST_L if i == 4 else shade(BLUE, rnd.uniform(0.85, 1.15))
        gbox(P, 0.27, 0.335, 2.27, 3.62 + rnd.uniform(-0.03, 0.03), z - 0.135, z + 0.135, c, rot=(rnd.uniform(-0.02, 0.02), 0, 0))
        gbox(P, -1.03, -0.97, 2.27, 3.7, z - 0.135, z + 0.135, shade(BLUE, rnd.uniform(0.8, 1.1)))
    for s in (-1, 1):
        for i in range(5):
            x = -0.86 + i * 0.255
            gbox(P, x - 0.12, x + 0.12, 2.27, 3.7 - 0.05 * i, s * 1.0 - 0.03, s * 1.0 + 0.03, shade((0.72, 0.68, 0.5) if (i + s) % 5 == 2 else BLUE, rnd.uniform(0.85, 1.12)))
    for z in (-0.6, 0.0, 0.6):                                                    # i buchi tondi, col bordo bianco
        for y in (3.28, 2.72):
            tube(P, (0.3, y, z), (0.365, y, z), 0.155, WHITE, 10, **n_)
            tube(P, (0.3, y, z), (0.38, y, z), 0.115, BLACK, 10, **n_)
    for y in (3.08, 2.52):
        gbox(P, 0.33, 0.6, y - 0.02, y + 0.02, -0.92, 0.92, WOOD, rot=(0.012, 0, 0))
        for z in (-0.8, 0.8):
            tube(P, (0.34, y - 0.17, z), (0.56, y - 0.01, z), 0.018, WOOD_D, 4)
    # la voliera di rete, con un buco rattoppato
    for z in (-1.02, -0.34, 0.34, 1.02):
        tube(P, (1.05, 2.26, z), (1.05, 3.62, z), 0.025, METAL, 5)
    for y in (2.3, 3.6):
        tube(P, (1.05, y, -1.02), (1.05, y, 1.02), 0.022, METAL, 5)
        for s in (-1, 1):
            tube(P, (0.32, y, s * 1.02), (1.05, y, s * 1.02), 0.02, METAL, 4)
    for i in range(1, 6):
        y = 2.3 + i * 0.217
        tube(P, (1.05, y, -1.02), (1.05, y, 1.02), 0.007, METAL, 3, **n_)
        for s in (-1, 1):
            tube(P, (0.32, y, s * 1.02), (1.05, y, s * 1.02), 0.007, METAL, 3, **n_)
    for i in range(1, 9):
        z = -1.02 + i * 0.227
        tube(P, (1.05, 2.3, z), (1.05, 3.6, z), 0.007, METAL, 3, **n_)
    gbox(P, 1.045, 1.075, 2.29, 2.55, -0.36, 0.3, WOOD, rot=(0.06, 0, 0))
    # il tetto di lamiera in pendenza, tenuto giù da un copertone e un mattone
    roof = lambda x: 3.86 - 0.1 * x
    sheet(P, -1.27, 1.27, -1.22, 1.22, roof, RUST, waves=6, parts=3, seed=4)
    for z in (-0.9, 0.9):
        tube(P, (-1.2, roof(-1.2) - 0.08, z), (1.2, roof(1.2) - 0.08, z), 0.04, WOOD_D, 4)
    torus(P, (-0.45, roof(-0.45) + 0.12, 0.55), 0.27, 0.085, TYRE, 'y', n=12, seg=6, **n_)
    gbox(P, 0.6, 0.85, roof(0.7) + 0.02, roof(0.7) + 0.13, -0.8, -0.67, BRICK, rot=(0, 0.4, 0))
    # la scala a pioli, uno rotto
    for z in (-0.21, 0.21):
        tube(P, (-1.62, 0, z), (-1.12, 2.4, z), 0.032, WOOD, 5)
    for i in range(7):
        t = 0.1 + i * 0.125
        b = -0.25 if i != 3 else 0.02
        tube(P, (-1.62 + 0.5 * t, 2.4 * t, 0.25), (-1.62 + 0.5 * t, 2.4 * t - (0.1 if i == 3 else 0), b), 0.02, WOOD_D, 4)
    # gli inquilini, e quello che lasciano
    GREY = (0.5, 0.51, 0.57)
    pigeon(P, 0.5, 3.1, -0.35, 0.3, GREY)
    pigeon(P, 0.48, 3.1, 0.3, -0.5, WHITE)
    pigeon(P, 0.5, 2.54, 0.62, 2.0, GREY, True)
    pigeon(P, -0.7, roof(-0.7) + 0.03, -0.5, 2.6, (0.55, 0.42, 0.36))
    for i in range(9):
        x, z = rnd.uniform(0.62, 1.0), rnd.uniform(-0.9, 0.9)
        gcyl(D, x, z, 2.28, 2.286, rnd.uniform(0.03, 0.07), WHITE, seg=6, **n_)
    for z, h in ((-0.62, 0.22), (0.04, 0.14), (0.57, 0.26)):
        gbox(D, 0.346, 0.35, 3.05 - h, 3.05, z - 0.03, z + 0.03, WHITE, **n_)
    P.make('piccionaia', r, col)
    D.make('piatto_guano', r, col)


# ============================================================ il pozzo
def pozzo():
    r, col, P, rnd = start('pozzo', 8110)
    gcyl(P, 0, 0, 0, 0.07, 0.84, CONC_D, seg=14)
    gcyl(P, 0, 0, 0.05, 0.8, 0.66, shade(LIME, 0.72), seg=14)
    for k in range(3):                                                             # le pietre imbiancate, la calce che salta
        for i in range(11):
            a = TAU * (i + 0.5 * (k % 2)) / 11
            c = shade((0.58, 0.55, 0.47) if rnd.random() < 0.22 else LIME, rnd.uniform(0.92, 1.05))
            x, z = 0.63 * math.cos(a), 0.63 * math.sin(a)
            h = 0.08 + k * 0.245
            gbox(P, x - 0.1, x + 0.1, h, h + 0.225, z - 0.17, z + 0.17, c, rot=(0, -a, rnd.uniform(-0.05, 0.05)), jitter=0.012)
    n = 14
    rr = lambda R, y: [(R * math.cos(TAU * i / n), y, R * math.sin(TAU * i / n)) for i in range(n)]
    loft(P, [rr(0.76, 0.81), rr(0.79, 0.86), rr(0.77, 0.94), rr(0.55, 0.95), rr(0.52, 0.8)], (0.6, 0.57, 0.5), caps=False)
    gcyl(P, 0, 0, 0.8, 0.815, 0.56, (0.05, 0.07, 0.09), seg=12, **n_)
    gcol('col_vera', -0.72, 0.72, 0, 0.85, -0.72, 0.72, r, col)
    # i due pali torniti e dipinti
    for s in (-1, 1):
        z = s * 0.85
        gbox(P, -0.085, 0.085, 0, 2.24, z - 0.07, z + 0.07, BLUE)
        for y in (0.35, 1.05, 1.95):
            gbox(P, -0.11, 0.11, y, y + 0.08, z - 0.095, z + 0.095, WHITE)
        tube(P, (0, 1.95, z), (0.42, 2.22, z), 0.035, BLUE_D, 5)
        tube(P, (0, 1.95, z), (-0.42, 2.22, z), 0.035, BLUE_D, 5)
        gcol(f'col_palo{s}', -0.07, 0.07, 0, 2.2, z - 0.07, z + 0.07, r, col)
    # il rullo con la corda avvolta, la manovella, il secchio
    tube(P, (0, 1.55, -0.95), (0, 1.55, 1.0), 0.09, WOOD_D, 9)
    for i in range(6):
        z = -0.16 + i * 0.062
        tube(P, (0, 1.55, z), (0, 1.55, z + 0.058), 0.115 + 0.012 * (i % 2), ROPE, 8, **n_)
    line(P, [(0, 1.55, 0.98), (0, 1.55, 1.08), (0.26, 1.42, 1.1), (0.26, 1.42, 1.3)], 0.022, METAL, 5)
    tube(P, (0.26, 1.42, 1.15), (0.26, 1.42, 1.31), 0.035, WOOD, 6)
    line(P, [(0.115, 1.55, 0.02), (0.12, 1.28, 0.02)], 0.014, ROPE, 4, **n_)
    ring(P, (0.12, 1.14, 0.02), 0.14, 0.01, METAL, 'x', n=7, a0=0.05, a1=math.pi - 0.05, **n_)
    tube(P, (0.1, 0.92, 0.02), (0.12, 1.16, 0.02), 0.105, (0.6, 0.62, 0.62), 9, 0.15, **n_)
    tube(P, (0.12, 1.155, 0.02), (0.1205, 1.166, 0.02), 0.13, (0.2, 0.3, 0.34), 9, **n_)
    # la tazza smaltata appesa al palo, per chi passa
    tube(P, (0.12, 1.24, 0.85), (0.14, 1.34, 0.85), 0.05, WHITE, 7, **n_)
    tube(P, (0.09, 1.4, 0.85), (0.13, 1.32, 0.85), 0.008, METAL, 3, **n_)
    # il tetto a due falde, a scaglie di latta; la mantovana traforata
    ang = 0.6
    for s in (-1, 1):
        P0 = lambda d: (s * d * math.cos(ang), 2.79 - d * math.sin(ang))
        x, y = P0(0.56)
        gbox(P, x - 0.6, x + 0.6, y - 0.05, y - 0.01, -1.12, 1.12, WOOD, rot=(0, 0, -s * ang))
        for k in range(4):
            x, y = P0(1.0 - k * 0.29)
            for i in range(6):
                z = -0.96 + i * 0.384 + (0.0 if k % 2 else 0.03)
                c = shade(RUST_L if rnd.random() < 0.25 else (0.5, 0.26, 0.18), rnd.uniform(0.85, 1.12))
                gbox(P, x - 0.18, x + 0.18, y + 0.012, y + 0.04, z - 0.18, z + 0.18, c, rot=(0, rnd.uniform(-0.03, 0.03), -s * (ang - 0.09)))
        for i in range(8):
            z = -1.0 + i * 0.286
            gbox(P, s * 0.97 - 0.015, s * 0.97 + 0.015, 2.02, 2.17, z - 0.075, z + 0.075, BLUE if i % 2 else WHITE, rot=(math.pi / 4, 0, 0), **n_)
        gbox(P, s * 0.96 - 0.02, s * 0.96 + 0.02, 2.13, 2.2, -1.16, 1.16, WHITE)
        # il timpano: assi celesti e il sole
        loft(P, [[(-0.75, 2.24, s * q), (0.75, 2.24, s * q), (0, 2.74, s * q)] for q in (1.02, 1.07)], BLUE)
        tube(P, (0, 2.42, s * 1.06), (0, 2.42, s * 1.1), 0.1, YELLOW, 9, **n_)
        for i in range(5):
            a = math.pi * i / 4
            gbox(P, 0.18 * math.cos(a) - 0.055, 0.18 * math.cos(a) + 0.055, 2.42 + 0.15 * math.sin(a) - 0.016, 2.42 + 0.15 * math.sin(a) + 0.016, s * 1.08 - 0.012, s * 1.08 + 0.012, YELLOW, rot=(0, 0, a), **n_)
    tube(P, (0, 2.82, -1.18), (0, 2.82, 1.18), 0.045, WHITE, 6)
    # il galletto di latta in cima
    G = (0.62, 0.62, 0.58)
    tube(P, (0, 2.82, 0), (0, 3.02, 0), 0.015, METAL, 4)
    pts = [(-0.2, 3.3), (-0.15, 3.12), (-0.05, 3.02), (0.07, 3.03), (0.13, 3.14), (0.12, 3.26), (0.19, 3.28), (0.13, 3.35), (0.06, 3.33), (0.03, 3.2), (-0.06, 3.17), (-0.1, 3.32)]
    loft(P, [[(q, y, z) for q, y in pts] for z in (-0.012, 0.012)], G, **n_)
    loft(P, [[(q, y, z) for q, y in ((0.05, 3.33), (0.13, 3.34), (0.12, 3.42), (0.09, 3.37), (0.06, 3.42))] for z in (-0.014, 0.014)], RED, **n_)
    P.make('pozzo', r, col)


# ============================================================ la pergola
def leaf(P, x, y, z, s, a, tilt, c):
    """una foglia di vite: cinque punte piegate sulla nervatura"""
    u, w = math.cos(a), math.sin(a)
    f = lambda p, q, h: (x + (u * p - w * q) * s, y + h * s - tilt * p * s, z + (w * p + u * q) * s)
    pts = [f(-0.4, 0, 0), f(-0.35, 0.5, -0.12), f(0.2, 0.55, -0.16), f(0.65, 0, 0.02), f(0.2, -0.55, -0.16), f(-0.35, -0.5, -0.12)]
    for i, fc in enumerate(((0, 1, 2, 3), (0, 3, 4, 5))):
        for w, f_ in ((fc, 1.0), (fc[::-1], 0.82)):                              # il gioco disegna solo il davanti: servono due facce
            P._add([(p[0], -p[2], p[1]) for p in pts], [w], shade(c, (1.0 + 0.12 * i) * f_))


def pergola():
    r, col, P, rnd = start('pergola', 8120)
    V = fk.Part(8121)
    for i, x in enumerate((-1.6, 0, 1.6)):
        for z in (-1.3, 1.3):
            tube(P, (x, 0, z), (x + 0.02 * (i - 1), 2.32, z), 0.05, BLUE, 7)
            gcyl(P, x, z, 0, 0.07, 0.11, CONC, seg=7)
            gcol(f'col_palo{i}{int(z > 0)}', x - 0.05, x + 0.05, 0, 2.3, z - 0.05, z + 0.05, r, col)
    for z in (-1.3, 1.3):
        tube(P, (-1.82, 2.33, z), (1.82, 2.31, z), 0.038, BLUE_D, 6)
    for i in range(7):
        x = -1.65 + i * 0.55
        gbox(P, x - 0.028, x + 0.028, 2.35, 2.41, -1.52 - rnd.uniform(0, 0.08), 1.52, shade(WOOD, rnd.uniform(0.85, 1.1)), rot=(0, rnd.uniform(-0.03, 0.03), 0))
    # il tronco che si avvita ai pali, i tralci sopra
    for z in (-1.3, 1.3):
        pts = [(-1.6 + 0.1 * math.cos(k * 1.3 + z), 0.3 * k, z + 0.1 * math.sin(k * 1.3 + z)) for k in range(9)]
        for k in range(8):
            tube(V, pts[k], pts[k + 1], 0.055 - k * 0.003, WOOD_D, 5)
        line(V, [pts[-1], (-0.7, 2.46, z * 0.7), (0.4, 2.44, z * 0.85), (1.5, 2.46, z * 0.5)], 0.024, WOOD_D, 4)
    for i in range(24):                                                            # la massa di foglie, e le foglie staccate attorno
        x = -1.65 + (i % 6) * 0.66 + rnd.uniform(-0.18, 0.18)
        z = -1.25 + (i // 6) * 0.83 + rnd.uniform(-0.2, 0.2)
        V.blob(x, -z, 2.47 + rnd.uniform(-0.02, 0.05), rnd.uniform(0.42, 0.56), rnd.uniform(0.42, 0.56), rnd.uniform(0.1, 0.17), VINE[i % 3], seg=7, rings=4, jitter=0.035, mottle=0.16)
    for i in range(66):
        a = rnd.uniform(0, TAU)
        if i % 5 < 2:                                                              # il bordo che pende
            t = rnd.uniform(-1, 1)
            x, z = (t * 1.85, rnd.choice((-1, 1)) * 1.6) if i % 2 else (rnd.choice((-1, 1)) * 1.95, t * 1.5)
            y = 2.38 - rnd.uniform(0, 0.22)
        else:
            x, z, y = rnd.uniform(-1.85, 1.85), rnd.uniform(-1.5, 1.5), 2.62 + rnd.uniform(-0.02, 0.07)
        leaf(V, x, y, z, rnd.uniform(0.15, 0.23), a, rnd.uniform(0.0, 0.7), VINE[(i * 7) % 4])
    for i in range(12):
        z = rnd.choice((-1.3, 1.3))
        y = 0.7 + (i % 6) * 0.28
        a = rnd.uniform(0, TAU)
        leaf(V, -1.6 + 0.16 * math.cos(a), y, z + 0.16 * math.sin(a), 0.16, a, 0.8, VINE[i % 4])
    for x, z in ((-1.2, -0.7), (-0.8, 0.75), (-0.35, -0.2), (0.15, 0.9), (0.3, -0.95), (0.75, 0.3), (1.2, -0.45), (1.3, 0.8)):
        y = 2.3
        c = GRAPE if x < 0.7 else (0.55, 0.6, 0.24)
        tube(V, (x, 2.42, z), (x, y, z), 0.012, WOOD_D, 3, **n_)
        for k, (n, q) in enumerate(((3, 0.055), (3, 0.045), (1, 0.0))):
            for j in range(n):
                a = TAU * j / 3 + k
                ball(V, x + q * math.cos(a), y - 0.05 - k * 0.075, z + q * math.sin(a), 0.048, 0.048, 0.048, shade(c, rnd.uniform(0.85, 1.25)), seg=5, rings=3)
    # il tavolo con la tela cerata a quadri, le panche
    for x in (-0.75, 0.75):
        for s in (-1, 1):
            tube(P, (x, 0, s * 0.3), (x, 0.7, -s * 0.24), 0.04, WOOD_D, 5)
    gbox(P, -0.92, 0.92, 0.68, 0.725, -0.4, 0.4, WOOD)
    nx, nz = 9, 4
    for i in range(nx):
        for j in range(nz):
            x, z = -0.9 + i * 0.2, -0.4 + j * 0.2
            y = 0.757
            P._add([(x, -z, y), (x + 0.2, -z, y), (x + 0.2, -z - 0.2, y), (x, -z - 0.2, y)], [(3, 2, 1, 0)], (0.72, 0.24, 0.19) if (i + j) % 2 else (0.86, 0.8, 0.7))
    for s in (-1, 1):                                                              # i lembi che cadono
        for i in range(nx):
            x = -0.9 + i * 0.2
            h = 0.6 - 0.035 * ((i * 3) % 4)
            q = [(x, 0.757, s * 0.4), (x + 0.2, 0.757, s * 0.4), (x + 0.2, h, s * 0.43), (x, h, s * 0.43)]
            fc = (0, 1, 2, 3) if s < 0 else (3, 2, 1, 0)
            P._add([(p[0], -p[2], p[1]) for p in q], [fc], (0.7, 0.23, 0.18) if (i + (s > 0)) % 2 else (0.8, 0.74, 0.64))
    gcol('col_tavolo', -0.9, 0.9, 0.7, 0.76, -0.4, 0.4, r, col)
    for k, z in enumerate((-0.8, 0.8)):
        for q in (-0.08, 0.08):
            gbox(P, -0.92, 0.92, 0.41, 0.46, z + q - 0.07, z + q + 0.07, shade(WOOD, rnd.uniform(0.85, 1.1)))
        for x in (-0.7, 0.7):
            gbox(P, x - 0.045, x + 0.045, 0, 0.41, z - 0.12, z + 0.12, WOOD_D, taper=0.1)
        gcol(f'col_panca{k}', -0.9, 0.9, 0.4, 0.46, z - 0.15, z + 0.15, r, col)
    # il fiasco impagliato, i bicchieri, l'anguria tagliata
    y = 0.757
    gcyl(P, 0.2, 0.05, y, y + 0.17, 0.09, ROPE, seg=8, r1=0.1, **n_)
    gcyl(P, 0.2, 0.05, y + 0.17, y + 0.24, 0.1, (0.16, 0.26, 0.15), seg=8, r1=0.03, **n_)
    gcyl(P, 0.2, 0.05, y + 0.24, y + 0.35, 0.03, (0.16, 0.26, 0.15), seg=6, **n_)
    for x, z in ((0.42, -0.2), (0.02, 0.24), (-0.3, -0.24)):
        gcyl(P, x, z, y, y + 0.085, 0.033, (0.42, 0.1, 0.14), seg=6, r1=0.042, **n_)
    gcyl(P, -0.45, 0.1, y, y + 0.015, 0.2, WHITE, seg=10, **n_)
    for a, q in ((0.4, 0.0), (1.0, 0.09)):
        m = [(-0.17, 0.1), (-0.12, 0.02), (0, -0.02), (0.12, 0.02), (0.17, 0.1)]
        for zz, c, f in ((0.035, (0.25, 0.42, 0.2), 1.0), (0.04, (0.82, 0.25, 0.22), 0.86)):
            loft(P, [[(-0.45 + math.cos(a) * u * f - math.sin(a) * d, y + 0.035 + (v * f + 0.012 if f < 1 else v), 0.06 + q + math.sin(a) * u * f + math.cos(a) * d) for u, v in m] for d in (-zz, zz)], c, **n_)
    P.make('pergola', r, col)
    V.make('vite', r, col)


# ============================================================ la cabina elettrica
def cabina():
    r, col, P, rnd = start('cabina-elettrica', 8130)
    X, Z = 1.5, 1.9
    gbox(P, -X + 0.03, X - 0.03, 0, 3, -Z + 0.03, Z - 0.03, shade(BRICK, 0.92), mottle=0.03)
    gbox(P, -1.56, 1.56, 0, 0.35, -1.96, 1.96, CONC)
    # i corsi di mattoni: strisce sfalsate, qualche mattone più cotto; lesene agli angoli
    def wall(side, a0, a1, y0, y1, skip=lambda a, y: False):
        h = 0.18
        k = 0
        y = y0
        while y < y1 - 0.05:
            a = a0 - (0.22 if k % 2 else 0)
            while a < a1:
                b0, b1 = max(a, a0) + 0.012, min(a + 0.44, a1) - 0.012
                if b1 - b0 > 0.05 and not skip((b0 + b1) / 2, y + h / 2):
                    c = shade(BRICK if rnd.random() > 0.14 else rnd.choice(((0.42, 0.24, 0.2), (0.68, 0.47, 0.35), (0.5, 0.36, 0.3))), rnd.uniform(0.9, 1.1))
                    face(side, b0, b1, y + 0.012, min(y + h, y1) - 0.012, c)
                a += 0.44
            y += h
            k += 1

    def face(side, a, b, y0, y1, c):
        if side in ('x+', 'x-'):
            s = 1 if side == 'x+' else -1
            q = [(s * X, y0, a), (s * X, y0, b), (s * X, y1, b), (s * X, y1, a)]
            out = (3, 2, 1, 0) if s > 0 else (0, 1, 2, 3)
        else:
            s = 1 if side == 'z+' else -1
            q = [(a, y0, s * Z), (b, y0, s * Z), (b, y1, s * Z), (a, y1, s * Z)]
            out = (0, 1, 2, 3) if s > 0 else (3, 2, 1, 0)
        P._add([(p[0], -p[2], p[1]) for p in q], [out], c, mottle=0.02)
    wall('x+', -Z, Z, 0.35, 2.82, lambda a, y: 0.1 < abs(a) < 1.62 and y < 2.35)
    wall('x-', -Z, Z, 0.35, 2.82)
    wall('z+', -X, X, 0.35, 2.82, lambda a, y: abs(a) < 0.5 and 1.9 < y < 2.6)
    wall('z-', -X, X, 0.35, 2.82)
    for i in range(9):                                                             # la cornice a dentelli
        z = -1.8 + i * 0.45
        for s in (-1, 1):
            gbox(P, s * X - 0.06, s * X + 0.06, 2.84, 3.0, z - 0.1, z + 0.1, shade(BRICK, 0.85))
    for i in range(7):
        x = -1.35 + i * 0.45
        for s in (-1, 1):
            gbox(P, x - 0.1, x + 0.1, 2.84, 3.0, s * Z - 0.06, s * Z + 0.06, shade(BRICK, 0.85))
    gbox(P, -1.75, 1.75, 3.0, 3.18, -2.15, 2.15, CONC)
    gbox(P, -1.66, 1.66, 3.17, 3.21, -2.06, 2.06, (0.2, 0.19, 0.19), **n_)        # il catrame
    gcol('col_cabina', -X, X, 0, 3, -Z, Z, r, col)
    # le due porte di lamiera: telaio, feritoie, catenaccio, il triangolo col fulmine
    DOOR, DD = (0.36, 0.42, 0.38), (0.26, 0.31, 0.28)
    for s in (-1, 1):
        z = s * 0.85
        tilt = 0.012 * s
        gbox(P, 1.46, 1.53, 0.2, 2.36, z - 0.78, z + 0.78, DD, **n_)
        gbox(P, 1.5, 1.56, 0.22, 2.3, z - 0.72, z + 0.72, DOOR, rot=(tilt, 0, 0), mottle=0.02)
        for q in (-0.66, 0.66):
            gbox(P, 1.55, 1.585, 0.25, 2.27, z + q - 0.04, z + q + 0.04, DOOR)
        for y in (0.29, 1.62, 2.23):
            gbox(P, 1.55, 1.585, y - 0.04, y + 0.04, z - 0.66, z + 0.66, DOOR)
        gbox(P, 1.555, 1.57, 1.68, 2.18, z - 0.55, z + 0.55, BLACK, **n_)
        for i in range(5):
            y = 1.72 + i * 0.1
            gbox(P, 1.56, 1.6, y, y + 0.055, z - 0.56, z + 0.56, DOOR, rot=(0, 0, 0.5))
        for y in (0.6, 1.4):
            gcyl(P, 1.58, z + s * 0.74, y, y + 0.16, 0.03, DD, seg=6)
        tri = lambda k, x: [(x, 1.16 + 0.3 * k * v, z + 0.27 * k * u) for u, v in ((-1, -0.62), (1, -0.62), (0, 1.1))]
        loft(P, [tri(1.0, 1.565), tri(1.0, 1.58)], BLACK, **n_)
        loft(P, [tri(0.8, 1.578), tri(0.8, 1.592)], YELLOW, **n_)
        bolt = [(0.02, 0.17), (-0.07, 0.0), (0.0, 0.0), (-0.03, -0.14), (0.07, 0.04), (0.0, 0.04), (0.06, 0.17)]
        loft(P, [[(x, 1.15 + v, z + u) for u, v in bolt] for x in (1.59, 1.604)], BLACK, **n_)
    gbox(P, 1.57, 1.61, 0.98, 1.06, -0.24, 0.24, METAL)
    gbox(P, 1.6, 1.66, 0.86, 1.0, -0.06, 0.06, CHROME, **n_)
    S.text('sigla', 'ТП-127', 0.3, r, col, WHITE, S.face_x(1.504, 2.46, 0.1, 0.03), extrude=0.008)
    # di fianco: la griglia dell'aria e il volantino di chi compra di tutto
    gbox(P, -0.46, 0.46, 1.93, 2.52, 1.88, 1.92, BLACK, **n_)
    for i in range(5):
        y = 1.97 + i * 0.11
        gbox(P, -0.48, 0.48, y, y + 0.05, 1.9, 1.95, METAL, rot=(0.5, 0, 0))
    gbox(P, -0.42, 0.02, 1.1, 1.68, 1.9, 1.915, (0.9, 0.88, 0.76), rot=(0, 0, 0.06), **n_)
    S.text('avviso', 'CUMPĂR\nPĂR', 0.115, r, col, (0.15, 0.15, 0.4), S.Matrix.Translation((-0.2, 1.42, 1.92)) @ S.Matrix.Rotation(0.06, 4, 'Z'), extrude=0.006)
    for i in range(4):
        gbox(P, -0.4 + i * 0.11, -0.31 + i * 0.11, 0.97 - 0.02 * i, 1.1, 1.9, 1.912, (0.9, 0.88, 0.76), rot=(0.1 * (i % 2), 0, 0), **n_) if i != 2 else None
    # sul tetto gli isolatori coi fili, il tubo che scende
    for i, z in enumerate((-0.8, 0, 0.8)):
        gcyl(P, -0.8, z, 3.18, 3.72, 0.04, METAL, seg=6)
        for y, q in ((3.38, 0.13), (3.48, 0.11), (3.58, 0.09)):
            gcyl(P, -0.8, z, y, y + 0.06, q, (0.5, 0.3, 0.2), seg=9, r1=q * 0.55, **n_)
    line(P, [(-0.8, 3.68, -0.8), (-0.8, 3.6, -0.4), (-0.8, 3.68, 0), (-0.8, 3.58, 0.4), (-0.8, 3.68, 0.8)], 0.016, BLACK, 4, **n_)
    line(P, [(-0.8, 3.66, 0.8), (-0.95, 3.45, 1.5), (-0.95, 3.25, 2.2), (-0.95, 2.9, 2.2), (-0.95, 2.8, 1.97), (-0.95, 0.35, 1.97)], 0.035, METAL, 6)
    tube(P, (0.4, 3.18, -0.9), (0.4, 3.45, -0.9), 0.13, METAL, 8)
    gcyl(P, 0.4, -0.9, 3.42, 3.56, 0.22, RUST, seg=8, r1=0.02)
    P.make('cabina', r, col)


# ============================================================ il box di lamiera (slot lamiera)
def box_lamiera():
    r, col, P, rnd = start('box-lamiera', 8140)
    T = fk.Part(8141)                                                              # la lamiera, col colore dello slot
    G = 0.72
    g = lambda f: (G * f,) * 3
    X, Z = 2.6, 1.45
    # la pianta con le nervature sui fianchi e dietro, tirata su
    n = 12
    pts = []
    for i in range(n):
        a = -X + 5.2 * i / n
        w = 5.2 / n
        pts += [(a + 0.02, Z), (a + w * 0.55, Z), (a + w * 0.65, Z + 0.045), (a + w * 0.95, Z + 0.045)]
    pts += [(X, Z), (X, -Z)]
    side = [(-x, -z) for x, z in pts[:-2]]
    pts += side + [(-X, -Z), (-X, Z)]
    for y0, y1, f in ((0.0, 0.22, 0.8), (0.22, 1.1, 1.0), (1.1, 2.06, 1.04)):
        loft(T, [[(x, y, z) for x, z in pts] for y in (y0, y1)], g(f), mottle=0.07, dirt=False)
    gcol('col_box', -X, X, 0, 2.05, -Z, Z, r, col)
    # il tetto bombato, a fogli, con la gronda
    for k in range(4):
        a, b = -2.68 + k * 1.33, -2.68 + (k + 1) * 1.33 + 0.05
        lift = 0.012 * (k % 2)
        arc = [(-1.56, 2.02), (-1.3, 2.13), (-0.7, 2.2), (0, 2.225), (0.7, 2.2), (1.3, 2.13), (1.56, 2.02)]
        prof = [(z, y + lift) for z, y in arc] + [(z, y - 0.05) for z, y in reversed(arc)]
        loft(T, [[(x, y, z) for z, y in prof] for x in (a, b)], g(0.76 if k != 2 else 0.68), mottle=0.06)
        line(T, [(a + 0.05, y + 0.02, z) for z, y in arc], 0.022, g(0.66), 4)
    # il davanti: le due ante col telaio e le croci, le cerniere, il pannello sopra
    gbox(P, 2.58, 2.62, 0.06, 1.99, -1.38, 1.38, BLACK, **n_)
    for s in (-1, 1):
        rot = (0.008 * s, 0, 0)
        a, b = (0.02, 1.34) if s > 0 else (-1.34, -0.02)
        gbox(T, 2.6, 2.645, 0.09, 1.95, a, b, g(0.86), rot=rot, mottle=0.03)
        for z in (a + 0.05, b - 0.05):
            gbox(T, 2.64, 2.68, 0.1, 1.94, z - 0.045, z + 0.045, g(0.74), rot=rot)
        for y in (0.15, 1.0, 1.89):
            gbox(T, 2.64, 2.68, y - 0.045, y + 0.045, a, b, g(0.74), rot=rot)
        zi, zo = (a, b) if s > 0 else (b, a)
        tube(T, (2.655, 0.17, zi + s * 0.08), (2.655, 0.96, zo - s * 0.08), 0.022, g(0.74), 4)
        for y in (0.4, 1.6):
            gcyl(P, 2.67, s * 1.38, y, y + 0.17, 0.035, RUST, seg=6)
    # il catenaccio col lucchetto sotto mezza bottiglia di plastica: così non ci piove
    gbox(P, 2.68, 2.71, 1.02, 1.08, -0.3, 0.26, METAL)
    gbox(P, 2.7, 2.76, 0.84, 0.98, -0.055, 0.055, CHROME, **n_)
    ring(P, (2.73, 0.98, 0), 0.04, 0.012, CHROME, 'x', n=6, a0=0, a1=math.pi, **n_)
    tube(P, (2.735, 0.9, 0), (2.735, 1.12, 0), 0.085, (0.42, 0.55, 0.42), 8, 0.075, caps=False, **n_)
    gcyl(P, 2.735, 0, 1.12, 1.17, 0.075, (0.42, 0.55, 0.42), seg=8, r1=0.03, **n_)
    # il numero a pennello e l'avviso; la toppa; i mattoni sotto; il tubo della stufetta
    S.text('numero', '47', 0.42, r, col, WHITE, S.face_x(2.652, 1.3, 0.68, 0.05), extrude=0.008)
    S.text('avviso', 'NU PARCA!', 0.2, r, col, WHITE, S.face_x(2.652, 1.4, -0.68, -0.05), extrude=0.008)
    gbox(P, 0.3, 1.0, 0.7, 1.25, Z + 0.04, Z + 0.062, RUST_L, rot=(0, 0, 0.09))
    gbox(P, -1.9, -1.1, 0.12, 0.5, -Z - 0.062, -Z - 0.04, (0.36, 0.4, 0.44), rot=(0, 0, -0.05))
    for x, z in ((2.62, -1.3), (2.62, 1.3), (-2.5, 1.44), (-2.5, -1.44)):
        gbox(P, x - 0.14, x + 0.14, 0, 0.09, z - 0.1, z + 0.1, BRICK)
    line(P, [(-2.6, 1.7, 0.7), (-2.78, 1.7, 0.7), (-2.78, 2.55, 0.7)], 0.055, METAL, 7)
    gcyl(P, -2.78, 0.7, 2.5, 2.62, 0.12, RUST, seg=7, r1=0.02)
    # la ruggine che sale dal basso
    R = fk.Part(8142)
    for i in range(12):
        x = -2.4 + i * 0.44 + rnd.uniform(-0.08, 0.08)
        s = 1 if i % 2 else -1
        h = rnd.uniform(0.2, 0.55)
        gbox(R, x, x + rnd.uniform(0.1, 0.2), 0.02, h, s * (Z + 0.052) - 0.004, s * (Z + 0.052) + 0.004, RUST if i % 3 else RUST_L, **n_)
    for z, w, h in ((-1.05, 0.3, 0.3), (-0.4, 0.2, 0.22), (0.3, 0.34, 0.26), (1.0, 0.26, 0.4)):
        gbox(R, 2.652, 2.656, 0.1, h, z - w / 2, z + w / 2, RUST, **n_)
    P.make('box', r, col)
    T.make('colore_lamiera', r, col)
    R.make('piatto_ruggine', r, col)


# ============================================================ la porta da calcio
def porta_calcio():
    r, col, P, rnd = start('porta-calcio', 8150)
    N = (0.76, 0.75, 0.68)
    Y = lambda t: 2.0 - 0.07 * math.exp(-((t - 0.35) / 0.4) ** 2)                 # la traversa piegata da chi ci si appende
    for i, s in enumerate((-1, 1)):
        z = s * 1.5
        for y0, y1, c in ((0, 0.18, RUST), (0.18, 0.95, WHITE), (0.95, 1.05, RUST_L), (1.05, 2.0, WHITE)):
            tube(P, (0, y0, z), (0, y1, z), 0.052, c, 8, **n_)
        ball(P, 0, 2.0, z, 0.062, 0.062, 0.062, WHITE, seg=7, rings=4)
        tube(P, (-0.04, 1.96, z), (-0.92, 0.04, z), 0.028, METAL, 5)
        tube(P, (0, 0.05, z), (-0.95, 0.05, z), 0.028, METAL, 5)
        gcol(f'col_palo{i}', -0.05, 0.05, 0, 2, z - 0.05, z + 0.05, r, col)
    tube(P, (-0.93, 0.05, -1.5), (-0.93, 0.05, 1.5), 0.026, METAL, 5)
    zs = [-1.5, -0.9, -0.3, 0.1, 0.35, 0.7, 1.1, 1.5]
    for k, (a, b) in enumerate(zip(zs, zs[1:])):
        tube(P, (0, Y(a), a), (0, Y(b), b), 0.052, RUST_L if k == 3 else WHITE, 8, **n_)
    # quel che resta della rete: rombi, col buco grosso in mezzo e un lembo che pende
    q = lambda u, v: (-0.05 - 0.87 * v - 0.07 * math.sin(math.pi * v), 1.97 - 1.9 * v, -1.46 + 2.92 * u)
    nu, nv = 10, 7
    gone = {(i, j) for i in range(5, 8) for j in range(2, 6)} | {(4, 3), (4, 4), (8, 4), (8, 5), (9, 5), (9, 6), (6, 6), (7, 6), (2, 6)}
    for j in range(nv):
        for i in range(nu):
            if (i, j) in gone:
                continue
            u0, u1, v0, v1 = i / nu, (i + 1) / nu, j / nv, (j + 1) / nv
            a, b = ((u0, v0), (u1, v1)), ((u1, v0), (u0, v1))
            for e in (a, b):
                tube(P, q(*e[0]), q(*e[1]), 0.0085, N, 3, caps=False, **n_)
    for u, l in ((0.52, 0.5), (0.63, 0.75), (0.78, 0.4)):
        a = q(u, 2 / nv)
        line(P, [a, (a[0] + 0.04, a[1] - l * 0.5, a[2] + 0.03), (a[0] + 0.02, a[1] - l, a[2] + 0.1)], 0.009, N, 3, **n_)
    P.make('porta', r, col)


# ============================================================ il canestro
def canestro():
    r, col, P, rnd = start('canestro', 8160)
    ORANGE = (0.75, 0.3, 0.12)
    torus(P, (-0.7, 0.1, 0), 0.3, 0.1, TYRE, 'y', n=12, seg=6, **n_)                # il copertone col cemento dentro
    gcyl(P, -0.7, 0, 0, 0.16, 0.26, CONC, seg=10)
    for y0, y1, c in ((0.1, 1.5, METAL), (1.5, 1.62, RUST_L), (1.62, 3.12, shade(METAL, 1.05))):
        tube(P, (-0.7, y0, 0), (-0.7, y1, 0), 0.08, c, 8, **n_)
    gcyl(P, -0.7, 0, 3.1, 3.15, 0.09, RUST, seg=8, **n_)
    gcol('col_palo', -0.78, -0.62, 0, 3.1, -0.08, 0.08, r, col)
    for y in (2.98, 3.45):
        for s in (-1, 1):
            tube(P, (-0.7, min(y, 3.05), 0), (-0.02, y, s * 0.42), 0.028, METAL, 5)
    tube(P, (-0.7, 2.35, 0), (-0.04, 2.92, 0), 0.03, METAL, 5)
    # il tabellone di assi, una spezzata; il riquadro ripassato a pennello
    for i in range(6):
        y = 2.7 + i * 0.168
        z0, z1 = -0.8 + rnd.uniform(-0.02, 0.02), 0.8 + rnd.uniform(-0.02, 0.02)
        if i == 4:
            z1 = 0.42
        gbox(P, 0, 0.045, y, y + 0.158, z0, z1, shade((0.72, 0.68, 0.58) if i % 2 else (0.66, 0.6, 0.48), rnd.uniform(0.92, 1.08)), rot=(rnd.uniform(-0.012, 0.012), 0, 0))
    gbox(P, 0, 0.045, 3.38, 3.5, 0.5, 0.79, (0.66, 0.6, 0.48), rot=(-0.35, 0, 0))
    for z in (-0.6, 0.6):
        gbox(P, -0.045, 0.0, 2.68, 3.7, z - 0.05, z + 0.05, WOOD)
    for y0, y1, z0, z1 in ((2.94, 2.99, -0.3, 0.3), (3.33, 3.38, -0.3, 0.3), (2.94, 3.38, -0.3, -0.25), (2.94, 3.38, 0.25, 0.3)):
        gbox(P, 0.044, 0.06, y0, y1, z0, z1, RED, **n_)
    for y0, y1, z0, z1 in ((2.71, 2.76, -0.77, 0.77), (3.63, 3.68, -0.77, 0.77), (2.71, 3.68, -0.79, -0.74), (2.71, 3.35, 0.74, 0.79)):
        gbox(P, 0.042, 0.056, y0, y1, z0, z1, (0.25, 0.35, 0.5), **n_)
    # il ferro, un po' giù per le schiacciate, e i resti della retina
    n = 14
    hp = [(0.32 + 0.24 * math.cos(TAU * i / n), 2.95 - 0.1 * (0.08 + 0.24 * math.cos(TAU * i / n) + 0.24) + 0.02, 0.24 * math.sin(TAU * i / n)) for i in range(n + 1)]
    line(P, hp, 0.017, ORANGE, 5, **n_)
    gbox(P, 0.045, 0.1, 2.86, 3.0, -0.09, 0.09, ORANGE, **n_)
    for s in (-1, 1):
        tube(P, (0.07, 2.88, s * 0.06), (0.26, 2.93, s * 0.21), 0.012, ORANGE, 4, **n_)
    for i in (1, 2, 3, 4, 8, 9, 10):
        a = hp[i]
        l = 0.34 if i not in (4, 8) else 0.16
        f = 0.62
        b = (0.32 + (a[0] - 0.32) * f, a[1] - l, a[2] * f)
        tube(P, a, b, 0.008, WHITE, 3, **n_)
        if i in (1, 2, 3, 8, 9):
            c = hp[i + 1]
            tube(P, (0.32 + (a[0] - 0.32) * 0.85, a[1] - 0.14, a[2] * 0.85), (0.32 + (c[0] - 0.32) * 0.8, c[1] - 0.17, c[2] * 0.8), 0.008, WHITE, 3, **n_)
    P.make('canestro', r, col)


ASSETS = {
    'piccionaia': piccionaia, 'pozzo': pozzo, 'pergola': pergola, 'cabina-elettrica': cabina,
    'box-lamiera': box_lamiera, 'porta-calcio': porta_calcio, 'canestro': canestro,
}


def run(base, only=None):
    import vk
    return vk.run_assets(ASSETS, base, only)
