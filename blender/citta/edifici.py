# Gli edifici della città che non sono palazzi: negozi, casa della cultura, scuola, magazzino della frutta, centrale
# termica, asilo abbandonato, cantiere fermo. Pezzi di facciata, di tetto e pezzi grandi; li mette world/city/small.ts,
# il catalogo è citta/edifici.ts. Coordinate del gioco (x fuori dal muro, y su, z lungo il muro), origine sul muro.
# La plastilina gonfia i muri fino a 4 cm: i vetri stanno a 11 cm dal muro, i telai a 16.
# Si lancia: edifici.run(cartella blender/, [id...]).
import math, random, builtins
import bpy
import sputnik as S
from bottino import ball
fk = builtins.fk
gbox, gcyl, gcol = S.gbox, S.gcyl, S.gcol
TAU = 2 * math.pi
n_ = dict(dirt=False)

PLASTER = (0.82, 0.78, 0.68)
PLASTER_D = (0.68, 0.63, 0.53)
CONC = (0.6, 0.58, 0.53)
CONC_D = (0.46, 0.45, 0.41)
CONC_L = (0.7, 0.68, 0.62)
BRICK = (0.56, 0.33, 0.25)
BRICK_D = (0.44, 0.26, 0.2)
IRON = (0.24, 0.25, 0.26)
STEEL = (0.55, 0.57, 0.57)
ZINC = (0.5, 0.53, 0.54)
RUST = (0.48, 0.28, 0.17)
REBAR = (0.42, 0.24, 0.16)
WOOD = (0.52, 0.38, 0.23)
WOOD_L = (0.66, 0.51, 0.32)
WOOD_D = (0.34, 0.23, 0.14)
FRAME = (0.84, 0.82, 0.75)
BLUE = (0.26, 0.42, 0.54)
RED = (0.66, 0.2, 0.15)
WHITE = (0.88, 0.86, 0.79)
GOLD = (0.82, 0.64, 0.24)
SOOT = (0.2, 0.18, 0.17)
BLACK = (0.05, 0.05, 0.06)
PANE = (0.07, 0.09, 0.12)
PANE_L = (0.16, 0.2, 0.24)
GREEN = (0.3, 0.42, 0.2)

# facce di fk.Part.box: sotto, sopra, +z, davanti, -z, dietro
FACES = {'d': (0, 3, 2, 1), 'u': (4, 5, 6, 7), 'r': (0, 1, 5, 4), 'f': (1, 2, 6, 5), 'l': (2, 3, 7, 6), 'b': (3, 0, 4, 7)}


def part(P, x0, x1, y0, y1, z0, z1, c, f='fudlr', rot=0.0, **kw):
    """scatola con le sole facce che si vedono (f); rot la gira nel piano del muro"""
    vs = [(x0, -z1, y0), (x1, -z1, y0), (x1, -z0, y0), (x0, -z0, y0), (x0, -z1, y1), (x1, -z1, y1), (x1, -z0, y1), (x0, -z0, y1)]
    if rot:
        cy, cz, s, k = -(z0 + z1) / 2, (y0 + y1) / 2, math.sin(rot), math.cos(rot)
        vs = [(x, cy + (y - cy) * k - (z - cz) * s, cz + (y - cy) * s + (z - cz) * k) for x, y, z in vs]
    P._add(vs, [FACES[q] for q in f], c, **{**n_, **kw})


def poly(P, x, pts, c, **kw):
    """una sagoma piana che guarda +x: punti (z, y) in senso antiorario visti da davanti"""
    P._add([(x, -z, y) for z, y in pts], [tuple(range(len(pts)))], c, **{**n_, **kw})


def disc(P, x, y, z, ry, rz, c, n=10, a0=0.0, a1=TAU):
    full = abs(a1 - a0 - TAU) < 1e-6
    pts = [(z - rz * math.cos(a0 + (a1 - a0) * i / n), y + ry * math.sin(a0 + (a1 - a0) * i / n)) for i in range(n if full else n + 1)]
    poly(P, x, pts, c)


def tube(P, a, b, r, c, seg=6, r1=None, **kw):
    S.gtube(P, a, b, r, c, seg=seg, r1=r if r1 is None else r1, **{**n_, **kw})


def line(P, pts, r, c, seg=5, **kw):
    for a, b in zip(pts, pts[1:]):
        tube(P, a, b, r, c, seg, **kw)


def start(name, seed, x=0.0):
    r, col = fk.root(name, x)
    return r, col, fk.Part(seed), random.Random(seed)


def letters(r, col, s, size, color, x, y, zc, tilt=None, depth=0.03, gap=0.14):
    """una scritta a lettere staccate sul muro, centrata in zc; tilt = {indice: (giro, quanto cala)} per quelle storte"""
    obs, widths = [], []
    for i, ch in enumerate(s):
        if ch == ' ':
            obs.append(None)
            widths.append(size * 0.35)
            continue
        dr, dy = (tilt or {}).get(i, (0, 0))
        o = S.text(f'let{i}', ch, size, r, col, color, S.Matrix.Identity(4), extrude=depth)
        o['m'] = (dr, dy)
        vs = [v.co.x for v in o.data.vertices]
        obs.append(o)
        widths.append(max(vs) - min(vs))
    z = zc + (sum(widths) + gap * size * (len(s) - 1)) / 2
    g2b = S.Matrix(((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, 0, 0), (0, 0, 0, 1)))
    for o, w in zip(obs, widths):
        if o:
            dr, dy = o['m']
            del o['m']
            o.data.transform(g2b @ S.face_x(x, y - dy, z - w / 2, dr) @ g2b.inverted())
        z -= w + gap * size


# ============================================================ finestre (origine sul muro, in basso al centro della luce)
def frame(P, w, h, c, t=0.09):
    """il telaio attorno alla luce: due montanti, sopra e sotto"""
    for s in (-1, 1):
        z = s * (w / 2 - t / 2)
        part(P, 0, 0.16, 0, h, z - t / 2, z + t / 2, c, 'fulr')
    part(P, 0, 0.16, h - t, h, -w / 2 + t, w / 2 - t, c, 'fud')
    part(P, 0, 0.16, 0, t, -w / 2 + t, w / 2 - t, c, 'fu')


def sill(P, w, c=CONC_L):
    part(P, 0, 0.27, -0.11, 0.0, -w / 2 - 0.1, w / 2 + 0.1, c)


FIN = ('scuola', 'tenda', 'cartone', 'fabbrica', 'fabbrica-rotta', 'cultura', 'assi', 'assi-storte')


def finestra():
    for i, v in enumerate(FIN):
        r, col, P, rnd = start(f'finestra-telaio-{v}', 7000 + i, i * 3.2)
        G = fk.Part(7050 + i)
        if v in ('scuola', 'tenda', 'cartone'):
            # 1,8 x 1,9: due ante e lo sportellino in alto da una parte
            w, h = 1.8, 1.9
            sill(P, w)
            frame(P, w, h, FRAME)
            part(P, 0.1, 0.155, 0.09, h - 0.09, 0.12, 0.2, FRAME, 'fl' if v == 'tenda' else 'flr')
            part(P, 0.1, 0.15, 1.3, 1.37, -0.81, 0.12, FRAME, 'fud')
            part(G, 0, 0.11, 0.05, 1.33, -0.85, 0.85, PANE, 'f')
            part(G, 0, 0.11, 1.33, h - 0.05, -0.85, 0.85, PANE_L, 'f')
            if v == 'tenda':
                for z0, z1 in ((-0.8, -0.42), (0.52, 0.8)):
                    part(P, 0, 0.125, 0.1, 1.8, z0, z1, (0.86, 0.8, 0.62), 'f')
                part(P, 0, 0.13, 0.09, 0.32, -0.3, -0.12, (0.6, 0.32, 0.2), 'f')
                disc(P, 0.135, 0.48, -0.21, 0.22, 0.2, GREEN, 6)
            if v == 'cartone':
                part(P, 0, 0.13, 0.12, 1.28, -0.78, 0.1, (0.62, 0.48, 0.3), 'f')
                part(P, 0, 0.135, 0.65, 0.72, -0.8, 0.12, (0.78, 0.74, 0.6), 'f', rot=0.05)
        elif v.startswith('fabbrica'):
            # 2,4 x 1,9: ferro e vetri piccoli, qualcuno dipinto, qualcuno rotto
            w, h = 2.4, 1.9
            sill(P, w)
            frame(P, w, h, IRON, 0.07)
            for z in (-0.6, 0, 0.6):
                part(P, 0.1, 0.15, 0.07, h - 0.07, z - 0.025, z + 0.025, IRON, 'f')
            for y in (0.64, 1.26):
                part(P, 0.1, 0.152, y - 0.025, y + 0.025, -1.13, 1.13, IRON, 'f')
            part(G, 0, 0.11, 0.05, 1.26, -1.15, 1.15, PANE, 'f')
            part(G, 0, 0.11, 1.26, h - 0.05, -1.15, 1.15, PANE_L, 'f')
            bad = ((0, 0), (2, 0), (3, 1)) if v == 'fabbrica' else ((1, 0), (1, 1), (3, 0), (0, 2))
            for j, (a, b) in enumerate(bad):
                z, y = -1.2 + a * 0.6, 0.02 + b * 0.62
                if v == 'fabbrica' or j == 3:
                    part(P, 0, 0.125, y + 0.05, y + 0.6, z + 0.04, z + 0.56, ((0.38, 0.48, 0.44), (0.5, 0.52, 0.48))[j % 2], 'f')
                else:                                                      # il vetro rotto: resta la scheggia
                    poly(G, 0.125, [(z + 0.56, y + 0.06), (z + 0.2, y + 0.06), (z + 0.36, y + 0.24), (z + 0.56, y + 0.44)], (0.3, 0.36, 0.4))
        elif v == 'cultura':
            # 1,8 x 3,6 con l'arco: la cornice di gesso e la chiave
            w, h, R = 1.8, 2.7, 0.9
            sill(P, w + 0.3, PLASTER)
            pts = lambda q, n=7: [(-q * math.cos(math.pi * i / n), h + q * math.sin(math.pi * i / n)) for i in range(n + 1)]
            poly(G, 0.11, [(0.92, 0.02), (-0.92, 0.02)] + pts(1.0), PANE)
            a, b = pts(R), pts(R + 0.22)
            for j in range(7):
                poly(P, 0.2, [a[j + 1], a[j], b[j], b[j + 1]], WHITE)
            for s in (-1, 1):
                part(P, 0, 0.2, 0, h, s * 1.01 - 0.11, s * 1.01 + 0.11, WHITE, 'flr')
            part(P, 0, 0.3, h + 0.8, h + 1.25, -0.14, 0.14, PLASTER, 'flrd')
            part(P, 0.1, 0.155, 0.02, h + 0.88, -0.04, 0.04, FRAME, 'f')
            for y in (0.95, 1.85, 2.7):
                part(P, 0.1, 0.15, y - 0.035, y + 0.035, -0.88, 0.88, FRAME, 'f')
        else:
            # il buco nero dell'asilo, un pezzo di telaio e le assi inchiodate
            w, h = 1.7, 1.8
            sill(P, w, CONC)
            part(G, 0, 0.1, 0, h, -w / 2, w / 2, BLACK, 'f')
            part(P, 0, 0.14, 0, h, -w / 2, -w / 2 + 0.09, FRAME, 'fr')
            rows = ((0.3, 0.05), (0.85, -0.09), (1.42, 0.12)) if v == 'assi' else ((0.5, 0.42), (1.2, -0.3), (1.55, 0.06))
            for j, (y, a) in enumerate(rows):
                part(P, 0.13, 0.19 + j * 0.015, y - 0.13, y + 0.13, -1.02 + 0.06 * j, 1.0 - 0.08 * j, (WOOD, WOOD_L, WOOD_D)[j], rot=a)
        P.make('telaio', r, col)
        G.make('luce_vetri', r, col)


# ============================================================ casa della cultura
def colonna():
    """alta 6,3, poggia sulla scalinata; origine al centro del fusto"""
    for i, v in enumerate(('sana', 'scrostata')):
        r, col, P, rnd = start(f'colonna-cultura-{v}', 7100 + i, i * 2.5)
        part(P, -0.52, 0.52, 0, 0.22, -0.52, 0.52, CONC_L, 'fblru')
        gcyl(P, 0, 0, 0.22, 0.36, 0.49, WHITE, seg=14, r1=0.47, **n_)
        gcyl(P, 0, 0, 0.36, 0.48, 0.41, WHITE, seg=14, **n_)
        n = 24                                                                  # il fusto scanalato
        R = [0.4, 0.385, 0.33]
        Y = [0.48, 2.4, 5.62]
        for (y0, a), (y1, b) in zip(zip(Y, R), list(zip(Y, R))[1:]):
            for j in range(n):
                q0, q1 = TAU * j / n, TAU * (j + 1) / n
                k0, k1 = (1.0, 0.9) if j % 2 else (0.9, 1.0)
                vs = [(a * k0 * math.cos(q0), a * k0 * math.sin(q0), y0), (a * k1 * math.cos(q1), a * k1 * math.sin(q1), y0),
                      (b * k1 * math.cos(q1), b * k1 * math.sin(q1), y1), (b * k0 * math.cos(q0), b * k0 * math.sin(q0), y1)]
                P._add(vs, [(0, 1, 2, 3)], WHITE if j % 2 else PLASTER, mottle=0.03, **n_)
        gcyl(P, 0, 0, 5.62, 5.7, 0.38, WHITE, seg=14, **n_)
        gcyl(P, 0, 0, 5.7, 6.02, 0.34, WHITE, seg=14, r1=0.5, **n_)
        for s in (-1, 1):                                                       # le volute
            tube(P, (-0.44, 5.96, s * 0.46), (0.44, 5.96, s * 0.46), 0.15, PLASTER, 9)
            for x in (-0.46, 0.46):
                tube(P, (x - 0.02, 5.96, s * 0.46), (x + 0.02, 5.96, s * 0.46), 0.06, WHITE, 6)
        part(P, -0.56, 0.56, 6.1, 6.32, -0.62, 0.62, CONC_L, 'fblrd')
        if v == 'scrostata':                                                    # l'intonaco caduto: sotto ci sono i mattoni
            for j in range(7):
                y = 0.55 + j * 0.13
                a0, a1 = -0.75 + 0.1 * (j % 3), 0.75 - 0.13 * ((j * 2) % 3) - j * 0.07
                for q in range(3):
                    b0, b1 = a0 + (a1 - a0) * q / 3 + 0.02, a0 + (a1 - a0) * (q + 1) / 3 - 0.02
                    k = 0.425
                    P._add([(k * math.cos(b), k * math.sin(b), yy) for b, yy in ((b0, y), (b1, y), (b1, y + 0.11), (b0, y + 0.11))], [(0, 1, 2, 3)], BRICK, mottle=0.18, **n_)
        P.make('colonna', r, col)


def frontone():
    """architrave e timpano, lunghi 28; origine sul muro a terra: poggia sulle colonne a 6,8"""
    r, col, P, rnd = start('frontone-cultura', 7120)
    Z, D = 14.0, 2.45
    part(P, -0.1, D, 6.8, 7.5, -Z, Z, PLASTER, 'fdlr')
    part(P, D, D + 0.07, 6.8, 6.98, -Z, Z, WHITE, 'fud')
    part(P, -0.1, D + 0.35, 7.5, 7.72, -Z - 0.2, Z + 0.2, WHITE, 'fudlr')
    for i in range(40):                                                         # i dentelli
        z = -Z + 0.35 + i * (2 * Z - 0.7) / 39
        if abs(z) > 4.9 and i not in (7, 8, 31):
            part(P, D, D + 0.2, 7.34, 7.5, z - 0.13, z + 0.13, WHITE, 'fdlr')
    A = 11.3                                                                    # la punta del timpano
    B0 = 7.72
    for x, c, flip in ((D - 0.1, (0.7, 0.45, 0.36), False), (-0.35, PLASTER_D, True)):
        pts = [(Z, B0), (-Z, B0), (-Z, B0 + 0.1), (0, A + 0.1), (Z, B0 + 0.1)]
        P._add([(x, -z, y) for z, y in (pts[::-1] if flip else pts)], [(0, 1, 2, 3, 4)], c, **n_)
    for s in (-1, 1):                                                           # le due falde, a tratti, un po' storte
        n = 6
        for i in range(n):
            t0, t1 = i / n, (i + 1) / n
            f = lambda t: (s * (Z + 0.25) * (1 - t), B0 + (A - B0) * t + (0, 0.04, -0.03, 0.03, 0, -0.03, 0)[round(t * n)])
            (z0, y0), (z1, y1) = f(t0), f(t1)
            x0, x1, th = -0.45, D + 0.35, 0.34
            vs = [(x0, -z0, y0), (x1, -z0, y0), (x1, -z1, y1), (x0, -z1, y1), (x0, -z0, y0 + th), (x1, -z0, y0 + th), (x1, -z1, y1 + th), (x0, -z1, y1 + th)]
            fs = [(4, 5, 6, 7), (1, 2, 6, 5), (3, 0, 4, 7), (0, 3, 2, 1)] + ([(0, 1, 5, 4)] if i == 0 else [])
            if s < 0:
                fs = [tuple(reversed(q)) for q in fs]
            for q, face in enumerate(fs):
                P._add(vs, [face], (ZINC, WHITE, WHITE, PLASTER_D, WHITE)[q], **n_)
    X = D - 0.1                                                                 # il rilievo: il sole, il libro, la vite
    for i in range(11):
        a = math.pi * i / 10
        q = 1.75 if i % 2 else 1.4
        c, s = math.cos(a), math.sin(a)
        poly(P, X + 0.1, [(0.85 * c + 0.12 * s, 8.75 + 0.85 * s - 0.12 * c), (q * c, 8.75 + q * s), (0.85 * c - 0.12 * s, 8.75 + 0.85 * s + 0.12 * c)][::-1], GOLD)
        poly(P, X + 0.1, [(0.85 * c + 0.12 * s, 8.75 + 0.85 * s - 0.12 * c), (q * c, 8.75 + q * s), (0.85 * c - 0.12 * s, 8.75 + 0.85 * s + 0.12 * c)], GOLD)
    disc(P, X + 0.14, 8.75, 0, 0.78, 0.78, GOLD, 10, 0, math.pi)
    for s in (-1, 1):
        q = [(0, 8.0), (s * 1.6, 8.22), (s * 1.6, 8.92), (0, 8.7)]
        poly(P, X + 0.2, q if s < 0 else q[::-1], WHITE)
        for y in (8.24, 8.42, 8.6):
            q = [(s * 0.2, y - 0.0), (s * 1.4, y + 0.15), (s * 1.4, y + 0.2), (s * 0.2, y + 0.05)]
            poly(P, X + 0.22, q if s < 0 else q[::-1], PLASTER_D)
        for i in range(4):                                                      # i grappoli e le foglie ai lati
            z = s * (2.7 + i * 1.5)
            y = 8.95 - i * 0.27
            for a, b in ((-0.16, 0), (0.16, 0), (0, -0.05), (-0.08, -0.25), (0.1, -0.26), (0, -0.48)):
                k = 1.0 - i * 0.12
                ball(P, X + 0.05, y + b * k - 0.2, z + a * k, 0.12 * k, 0.15 * k, 0.15 * k, (0.5, 0.3, 0.42), seg=6, rings=4)
            disc(P, X + 0.12, y + 0.04, z + s * 0.3, 0.2, 0.32, (0.42, 0.5, 0.3), 6)
            line(P, [(X + 0.05, y + 0.1, z), (X + 0.05, y - 0.1, z + s * 1.4)], 0.05, WOOD, 4)
    y = A + 0.3                                                                 # in cima la lira
    part(P, 0.7, 1.7, y - 0.1, y + 0.4, -0.55, 0.55, WHITE, 'fblru')
    for s in (-1, 1):
        line(P, [(1.2, y + 0.4, s * 0.15), (1.2, y + 0.75, s * 0.5), (1.2, y + 1.25, s * 0.5), (1.2, y + 1.65, s * 0.3), (1.2, y + 1.95, s * 0.5)], 0.085, GOLD, 6)
    tube(P, (1.2, y + 1.6, -0.42), (1.2, y + 1.6, 0.42), 0.06, GOLD)
    for z in (-0.16, 0, 0.16):
        tube(P, (1.2, y + 0.5, z), (1.2, y + 1.6, z), 0.018, IRON, 3)
    letters(r, col, 'CASA DE CULTURĂ', 0.62, (0.42, 0.2, 0.15), D + 0.02, 7.02, 0, {11: (0.32, 0.09), 3: (-0.06, 0)}, 0.03, 0.3)
    P.make('frontone', r, col)


def scalinata():
    """tre gradini lunghi 27, i dadi ai capi"""
    r, col, P, rnd = start('scalinata-cultura', 7140)
    for i, (x1, y1) in enumerate(((2.9, 0.16), (2.55, 0.32), (2.2, 0.48))):
        z = -12.6
        while z < 12.59:                                                        # lastre di lunghezza diversa, qualcuna sbeccata
            q = min(12.6, z + rnd.uniform(1.6, 2.8))
            if 12.6 - q < 0.9:
                q = 12.6
            d = rnd.uniform(-0.025, 0.02)
            part(P, 0 if i == 2 else x1 - 0.4, x1 + d, y1 - 0.16, y1, z, q - 0.02, CONC_L if rnd.random() < 0.6 else CONC, 'fulr')
            z = q
        gcol(f'col_gradino{i}', -0.1, x1, 0, y1, -12.6, 12.6, r, col)
    for z, c in ((-7.3, 0), (3.1, 1), (9.4, 2)):                                # l'erba nelle fughe
        for q in range(3):
            tube(P, (2.57 - 0.35 * (c == 1), 0.16 + 0.16 * (c == 1), z + q * 0.09), (2.68, 0.5, z + q * 0.16 - 0.1), 0.03, GREEN, 3, 0.004)
    for s in (-1, 1):
        a, b = sorted((s * 12.6, s * 13.6))
        part(P, 0, 2.95, 0, 0.72, a, b, CONC, 'flru')
        part(P, 0, 3.0, 0.72, 0.84, a - 0.05, b + 0.05, CONC_L, 'fudlr')
        gcol(f'col_dado{s}', 0, 3.0, 0, 0.84, a, b, r, col)
    P.make('scalinata', r, col)


def portone_cultura():
    """tre porte a vetri sotto una cornice sola: largo 6,2, alto 3,9 dal piano della scalinata"""
    r, col, P, _ = start('portone-cultura', 7150)
    G = fk.Part(7151)
    for z in (-3.0, -1.0, 1.0, 3.0):
        part(P, 0, 0.3, 0, 3.4, z - 0.17, z + 0.17, WHITE, 'flr')
        part(P, 0, 0.36, 0, 0.35, z - 0.22, z + 0.22, CONC_L, 'flru')
    part(P, 0, 0.32, 3.3, 3.72, -3.25, 3.25, WHITE, 'fdlr')
    part(P, 0, 0.5, 3.72, 3.88, -3.4, 3.4, PLASTER, 'fudlr')
    for zc in (-2, 0, 2):
        part(G, 0, 0.11, 2.6, 3.3, zc - 0.83, zc + 0.83, PANE_L, 'f')
        part(P, 0, 0.17, 2.52, 2.62, zc - 0.83, zc + 0.83, WOOD_D, 'fud')
        for k in (-0.3, 0.3):
            part(P, 0, 0.15, 2.62, 3.3, zc + k - 0.025, zc + k + 0.025, WOOD_D, 'flr')
        for s in (-1, 1):
            a, b = sorted((zc + s * 0.01, zc + s * 0.83))
            part(P, 0, 0.14, 0, 0.85, a, b, WOOD_D, 'fulr')
            part(P, 0, 0.17, 0.16, 0.7, a + 0.13, b - 0.13, (0.42, 0.29, 0.18), 'fudlr')
            part(P, 0, 0.14, 0.85, 2.52, a, a + 0.11, WOOD_D, 'flr')
            part(P, 0, 0.14, 0.85, 2.52, b - 0.11, b, WOOD_D, 'flr')
            part(P, 0, 0.135, 2.4, 2.52, a, b, WOOD_D, 'fd')
            part(G, 0, 0.11, 0.85, 2.42, a + 0.1, b - 0.1, PANE, 'f')
            tube(P, (0.2, 0.95, zc + s * 0.07), (0.2, 1.5, zc + s * 0.07), 0.025, GOLD, 5)
    part(P, 0, 0.2, 1.45, 1.8, 1.55, 1.95, WHITE, 'fudlr', rot=0.09)             # il foglio «chiuso»
    line(P, [(0.24, 1.2, -0.12), (0.28, 1.08, 0), (0.24, 1.2, 0.12)], 0.025, STEEL, 4)
    P.make('portone', r, col)
    G.make('luce_vetri', r, col)


def locandine():
    """la bacheca a muro coi manifesti: larga 2,5, da 1 a 2,6"""
    r, col, P, rnd = start('locandine', 7160)
    part(P, 0, 0.12, 0.95, 2.6, -1.25, 1.25, (0.36, 0.4, 0.36), 'fudlr')
    for s in (-1, 1):
        part(P, 0, 0.2, 0.9, 2.65, s * 1.25 - 0.05, s * 1.25 + 0.05, WOOD_D, 'fudlr')
    for y in (0.92, 2.63):
        part(P, 0, 0.19, y - 0.05, y + 0.05, -1.25, 1.25, WOOD_D, 'fud')
    part(P, 0, 0.42, 2.68, 2.74, -1.4, 1.4, ZINC, 'fudlr')
    for i, (z, c, d, a) in enumerate(((0.8, (0.75, 0.25, 0.2), (0.95, 0.85, 0.4), 0.02), (0.0, (0.2, 0.3, 0.5), (0.9, 0.88, 0.8), -0.03), (-0.8, (0.85, 0.8, 0.62), (0.5, 0.2, 0.35), 0.05))):
        part(P, 0.1, 0.15, 1.1, 2.45, z - 0.34, z + 0.34, c, 'f', rot=a)
        disc(P, 0.165, 1.62, z, 0.28, 0.24, d, 9)
        if i == 1:                                                              # una chitarra, una coppia che balla: sagome
            part(P, 0.1, 0.175, 1.6, 2.1, -0.04, 0.04, WOOD_D, 'f', rot=0.4)
    S.text('t1', 'DISCO', 0.2, r, col, WHITE, S.face_x(0.165, 2.12, 0.8, 0.02), extrude=0)
    S.text('t2', 'FOLC', 0.2, r, col, WHITE, S.face_x(0.165, 1.16, 0.0, -0.03), extrude=0)
    S.text('t3', 'FILM', 0.22, r, col, (0.5, 0.2, 0.35), S.face_x(0.165, 2.1, -0.8, 0.05), extrude=0)
    part(P, 0.1, 0.19, 1.02, 1.3, -1.12, -0.72, (0.8, 0.78, 0.7), 'f', rot=-0.3)
    P.make('bacheca', r, col)


# ============================================================ scuola
def ingresso_scuola():
    """porta a due ante coi vetri di fianco, la pensilina su due pilastri, un gradino solo: largo 5,4, sporge 2,7"""
    r, col, P, _ = start('ingresso-scuola', 7200)
    G = fk.Part(7201)
    part(P, 0, 2.6, 0, 0.15, -2.7, 2.7, CONC, 'fulr')
    gcol('col_gradino', -0.1, 2.6, 0, 0.15, -2.7, 2.7, r, col)
    for z in (-2.5, -1.35, 1.35, 2.5):
        part(P, 0, 0.24, 0.15, 2.85, z - 0.1, z + 0.1, FRAME, 'flr')
    part(P, 0, 0.24, 2.6, 2.85, -2.6, 2.6, FRAME, 'fd')
    for s in (-1, 1):
        part(P, 0, 0.18, 0.15, 0.75, min(s * 1.45, s * 2.4), max(s * 1.45, s * 2.4), BLUE, 'fu')
        part(G, 0, 0.11, 0.75, 2.6, min(s * 1.45, s * 2.4), max(s * 1.45, s * 2.4), PANE_L, 'f')
        part(P, 0, 0.16, 1.65, 1.72, min(s * 1.45, s * 2.4), max(s * 1.45, s * 2.4), FRAME, 'fud')
        a, b = sorted((s * 0.015, s * 1.25))
        part(P, 0, 0.13, 0.15, 2.6, a, b, BLUE, 'flr')
        part(P, 0, 0.17, 0.3, 1.0, a + 0.16, b - 0.16, (0.32, 0.5, 0.62), 'fudlr')
        part(G, 0, 0.145, 1.25, 2.35, a + 0.2, b - 0.2, PANE, 'f')
        part(P, 0, 0.17, 1.78, 1.83, a + 0.2, b - 0.2, BLUE, 'f')
        tube(P, (0.22, 1.0, s * 0.12), (0.22, 1.35, s * 0.12), 0.022, STEEL, 5)
        # i pilastri della pensilina, con le mattonelle rotte
        part(P, 2.15, 2.5, 0.15, 2.95, s * 2.35 - 0.17, s * 2.35 + 0.17, CONC_L, 'fblr')
        for j in range(5):
            part(P, 2.13, 2.53, 0.2 + j * 0.27, 0.43 + j * 0.27, s * 2.35 - 0.2, s * 2.35 + 0.2, ((0.36, 0.5, 0.55), (0.7, 0.62, 0.42))[(j + (s > 0)) % 2], 'fblr' if (j + s) % 4 else 'blr')
        gcol(f'col_pilastro{s}', 2.13, 2.52, 0, 2.95, s * 2.35 - 0.19, s * 2.35 + 0.19, r, col)
    part(P, -0.1, 2.75, 2.95, 3.3, -3.0, 3.0, CONC_L, 'fudlr')
    part(P, 2.75, 2.83, 2.9, 3.4, -3.05, 3.05, BLUE, 'fudlrb')
    letters(r, col, 'ȘCOALA Nr. 3', 0.32, WHITE, 2.84, 3.04, 0, {5: (-0.25, 0.04)}, 0.012, 0.2)
    ball(P, 1.4, 3.46, 1.2, 0.17, 0.17, 0.17, (0.75, 0.35, 0.2), seg=8, rings=5)  # il pallone finito lassù
    P.make('ingresso', r, col)
    G.make('luce_vetri', r, col)


def attico():
    """il coronamento al centro della scuola, da posare sul tetto a filo della facciata: largo 12, l'orologio fermo, la bandiera"""
    r, col, P, _ = start('attico-scuola', 7220)
    W1 = (0.78, 0.75, 0.64)
    for z, h in ((6.0, 0.9), (4.4, 1.7), (2.7, 2.7)):
        part(P, -0.55, 0.12 + (6 - z) * 0.03, 0, h, -z, z, W1, 'fblru')
        part(P, -0.65, 0.24 + (6 - z) * 0.03, h, h + 0.16, -z - 0.1, z + 0.1, WHITE, 'fbudlr')
    F = 0.22
    pts = [(-1.5 * math.cos(math.pi * i / 8), 2.86 + 1.1 * math.sin(math.pi * i / 8)) for i in range(9)]   # la lunetta
    for x, f in ((F, 1), (-0.5, -1)):
        poly(P, x, pts[::f], W1)
    for (z0, y0), (z1, y1) in zip(pts, pts[1:]):
        x0, x1 = -0.6, F + 0.12
        vs = [(x0, -z0, y0), (x1, -z0, y0), (x1, -z1, y1), (x0, -z1, y1)]
        o = [(x, y * 1.08, 2.86 + (z - 2.86) * 1.12) for x, y, z in vs]
        P._add(vs + o, [(7, 6, 5, 4), (6, 2, 1, 5), (3, 7, 4, 0)], WHITE, **n_)
    disc(P, F + 0.08, 2.35, 0, 1.0, 1.0, BLUE, 16)
    disc(P, F + 0.14, 2.35, 0, 0.86, 0.86, WHITE, 16)
    for i in range(12):
        a = TAU * i / 12
        part(P, 0, F + 0.17, 2.35 + 0.72 * math.cos(a) - 0.05, 2.35 + 0.72 * math.cos(a) + 0.05, 0.72 * math.sin(a) - 0.03, 0.72 * math.sin(a) + 0.03, IRON, 'f')
    part(P, 0, F + 0.18, 2.31, 2.39, -0.08, 0.42, IRON, 'f', rot=-0.5)
    part(P, 0, F + 0.2, 2.0, 2.4, -0.03, 0.03, IRON, 'f', rot=0.1)
    for s, t in ((1, '19'), (-1, '74')):
        S.text('anno' + t, t, 0.62, r, col, BLUE, S.face_x(F, 1.16, s * 3.5), extrude=0.03)
    for s in (-1, 1):                                                           # le palle di cemento sui gradoni
        ball(P, -0.2, 1.12 + 0.2, s * 5.3, 0.27, 0.27, 0.27, CONC_L, seg=8, rings=6)
        tube(P, (-0.5, 0.9, s * 2.2), (-2.2, 0, s * 2.2), 0.06, RUST, 5)
    tube(P, (-0.2, 3.9, 0), (-0.2, 8.0, 0), 0.06, STEEL, 6, 0.035)
    ball(P, -0.2, 8.05, 0, 0.1, 0.1, 0.1, GOLD, seg=7, rings=5)
    cs = ((0.2, 0.3, 0.6), (0.88, 0.74, 0.2), (0.72, 0.16, 0.14))               # la bandiera, a onde (verso -z)
    f = lambda i: (-0.2 + 0.16 * math.sin(i * 1.3), -0.05 - i * 0.55, -0.05 * i * i * 0.35)
    for i in range(4):
        (xa, za, da), (xb, zb, db) = f(i), f(i + 1)
        k = 0 if i < 1 else 2 if i > 2 else 1
        vs = [(xa, -za, 6.35 + da), (xb, -zb, 6.35 + db), (xb, -zb, 7.8 + db), (xa, -za, 7.8 + da)]
        for q in (vs, vs[::-1]):
            P._add(q, [(0, 1, 2, 3)], cs[k], **n_)
    P.make('attico', r, col)


# ============================================================ tetti
def sfiato():
    for i, v in enumerate(('camino', 'fungo', 'torrino', 'lucernario')):
        r, col, P, rnd = start(f'sfiato-tetto-{v}', 7300 + i, i * 4)
        if v == 'camino':
            for j in range(5):
                y = j * 0.36
                part(P, -0.4, 0.4, y, y + 0.36, -0.55, 0.55, BRICK if j % 2 else BRICK_D, 'fblr', mottle=0.12)
            part(P, -0.5, 0.5, 1.8, 1.95, -0.65, 0.65, CONC, 'fblrud')
            for z in (-0.25, 0.25):
                gcyl(P, 0, z, 1.95, 2.4, 0.14, RUST, seg=8, **n_)
                gcyl(P, 0, z, 2.45, 2.62, 0.24, ZINC, seg=8, r1=0.02, **n_)
            part(P, 0.39, 0.42, 1.1, 1.78, -0.35, 0.3, SOOT, 'f')
        elif v == 'fungo':
            gcyl(P, 0, 0, 0, 0.9, 0.2, ZINC, seg=8, **n_)
            gcyl(P, 0, 0, 0.92, 1.15, 0.42, ZINC, seg=10, r1=0.08, **n_)
            gcyl(P, 0, 0, 0.5, 0.56, 0.225, RUST, seg=8, **n_)
            part(P, -0.35, 0.35, 0, 0.12, -0.35, 0.35, CONC, 'fblru')
        elif v == 'torrino':
            # l'uscita sul tetto: porta di lamiera verso +x
            part(P, -1.5, 1.5, 0, 2.3, -1.8, 1.8, PLASTER_D, 'fblr')
            part(P, -1.8, 1.8, 2.3, 2.5, -2.1, 2.1, CONC, 'fblrud')
            part(P, 1.4, 1.62, 0.1, 2.0, -0.95, 0.0, RUST, 'fulr')
            part(P, 1.4, 1.64, 1.0, 1.1, -0.85, -0.7, IRON, 'fud')
            part(P, 1.4, 1.6, 1.0, 1.7, 0.5, 1.2, BLACK, 'fud')
            for y in (1.12, 1.3, 1.48):
                part(P, 1.5, 1.65, y, y + 0.1, 0.45, 1.25, ZINC, 'fu')
            gcyl(P, -0.6, 0.9, 2.5, 3.3, 0.13, ZINC, seg=7, **n_)
            gcyl(P, -0.6, 0.9, 3.35, 3.52, 0.25, RUST, seg=8, r1=0.03, **n_)
        else:
            # il lucernario delle fabbriche: vetri inclinati da due parti, lungo 4
            G = fk.Part(7310)
            for s in (-1, 1):
                part(P, -2.0, 2.0, 0, 0.45, min(s * 0.85, s * 1.0), max(s * 0.85, s * 1.0), CONC, 'fblru')
                for q in range(5):
                    x = -1.95 + q * 0.975
                    tube(P, (x, 0.42, s * 0.95), (x, 1.12, 0), 0.04, IRON, 4)
                for q in range(4):
                    x0, x1 = -1.93 + q * 0.975, -0.99 + q * 0.975
                    vs = [(x0, -s * 0.93, 0.43), (x1, -s * 0.93, 0.43), (x1, 0, 1.11), (x0, 0, 1.11)]
                    (P if (q + s) % 4 == 0 else G)._add(vs, [(0, 1, 2, 3) if s > 0 else (3, 2, 1, 0)], (0.4, 0.48, 0.45) if (q + s) % 4 == 0 else PANE_L, **n_)
            for x, f in ((2.0, 1), (-2.0, -1)):
                poly(P, x, [(1.0, 0), (-1.0, 0), (-0.95, 0.45), (0, 1.12), (0.95, 0.45)][::f], CONC_L)
            tube(P, (-2.05, 1.13, 0), (2.05, 1.13, 0), 0.06, IRON, 5)
            G.make('luce_vetri', r, col)
        P.make('sfiato', r, col)


def scritta():
    """lettere di lamiera su un traliccio verso +x; le gambe scendono 40 cm sotto l'origine, dietro il muretto del tetto"""
    for i, (v, s, size, c, tilt) in enumerate((('univermag', 'UNIVERMAG', 1.9, RED, {5: (0.2, 0.12)}), ('bar', 'BAR', 1.1, (0.85, 0.62, 0.18), {2: (-0.16, 0.06)}), ('posta', 'POȘTA', 1.2, (0.24, 0.4, 0.62), {}))):
        r, col, P, _ = start(f'scritta-tetto-{v}', 7340 + i, i * 3)
        letters(r, col, s, size, c, 0.06, 0.55, 0, tilt, 0.05, 0.16)
        hs = [(-v2.co.y) for o in bpy.data.objects if o.parent == r and o.type == 'MESH' for v2 in o.data.vertices]
        Z = max(hs) + 0.15
        top = 0.55 + size * 0.62
        for y in (0.6, top):
            part(P, -0.06, 0.0, y - 0.04, y + 0.04, -Z, Z, IRON, 'fbud')
        n = max(2, round(2 * Z / 1.7))
        for q in range(n + 1):
            z = -Z + 2 * Z * q / n
            tube(P, (-0.05, -0.4, z), (-0.05, top + 0.15, z), 0.035, IRON, 4)
            tube(P, (-0.05, top, z), (-0.9, -0.4, z), 0.03, RUST, 4)
        P.make('traliccio', r, col)


# ============================================================ facciata: porte, tettoie, condizionatore, tende, scala a pioli
def porte():
    for i, v in enumerate(('scorrevole', 'officina', 'servizio', 'legno', 'sprangata')):
        r, col, P, rnd = start(f'porta-edificio-{v}', 7400 + i, i * 5)
        if v == 'scorrevole':
            # il portone del magazzino: 3,8 x 3,5, due lastre di lamiera sulla rotaia
            C = (0.36, 0.44, 0.38)
            part(P, 0, 0.1, 0, 3.55, -2.05, 2.05, CONC_D, 'fulr')
            for s in (-1, 1):
                x = 0.2 if s > 0 else 0.26
                a, b = sorted((s * 0.0 - 0.04 * (s < 0), s * 1.92))
                part(P, 0.05, x, 0.06, 3.4, a, b, C, 'fudlr')
                for q in range(6):
                    z = a + 0.18 + q * (b - a - 0.36) / 5
                    part(P, x, x + 0.045, 0.35, 3.15, z - 0.05, z + 0.05, (0.31, 0.38, 0.33), 'flr')
                for y in (0.1, 1.65, 3.2):
                    part(P, x, x + 0.06, y, y + 0.15, a, b, IRON, 'fud')
                part(P, x, x + 0.05, 0.27, 0.27 + rnd.uniform(0.3, 0.6), a + 0.3, b - 0.5, RUST, 'fu')
            part(P, 0, 0.36, 3.45, 3.62, -2.5, 2.5, IRON, 'fudlr')
            for z in (-1.6, -0.4, 0.4, 1.6):
                tube(P, (0.24, 3.42, z), (0.34, 3.42, z), 0.11, STEEL, 7)
            part(P, 0.2, 0.36, 1.35, 1.6, -0.12, 0.12, GOLD, 'fudlr')
            for s in (-1, 1):                                                   # i copertoni per i camion
                for y in (0.45, 1.15):
                    tube(P, (0.02, y, s * 2.4), (0.24, y, s * 2.4), 0.34, (0.1, 0.1, 0.11), 10)
                    tube(P, (0.2, y, s * 2.4), (0.25, y, s * 2.4), 0.16, CONC_D, 7)
        elif v == 'officina':
            # due ante di ferro 2,3 x 2,7, col portoncino e il teschio della corrente
            part(P, 0, 0.12, 0, 2.85, -1.3, 1.3, CONC_D, 'fulr')
            for s in (-1, 1):
                a, b = sorted((s * 0.015, s * 1.15))
                part(P, 0, 0.18, 0.05, 2.7, a, b, RUST, 'fulr')
                for y in (0.15, 1.3, 2.45):
                    part(P, 0, 0.23, y, y + 0.14, a + 0.03, b - 0.03, (0.4, 0.23, 0.15), 'fud')
                part(P, 0, 0.225, 0.2, 2.5, (a + b) / 2 - 0.05, (a + b) / 2 + 0.05, (0.4, 0.23, 0.15), 'flr')
                for y in (0.5, 2.2):
                    tube(P, (0.2, y, s * 1.17), (0.2, y + 0.22, s * 1.17), 0.045, IRON, 5)
            poly(P, 0.25, [(0.85, 1.6), (0.35, 1.6), (0.6, 2.05)], (0.9, 0.75, 0.15))
            part(P, 0, 0.26, 1.67, 1.9, 0.57, 0.63, IRON, 'f', rot=0.2)
            tube(P, (0.26, 1.2, -0.1), (0.26, 1.5, -0.1), 0.025, STEEL, 5)
        elif v == 'servizio':
            # la porta di lamiera sul retro: il gradino, la lampada in gabbia, la tettoia piccola
            part(P, 0, 0.12, 0, 2.3, -0.68, 0.68, CONC, 'fulr')
            part(P, 0, 0.17, 0.12, 2.15, -0.55, 0.55, (0.4, 0.42, 0.4), 'fudlr')
            for y in (0.35, 1.25):
                part(P, 0, 0.2, y, y + 0.7, -0.4, 0.4, (0.35, 0.37, 0.36), 'fudlr')
            part(P, 0, 0.22, 0.12, 0.34, -0.5, 0.5, RUST, 'fu')
            part(P, 0, 0.24, 1.0, 1.2, 0.36, 0.48, STEEL, 'fudlr')
            part(P, 0, 0.6, 0, 0.12, -0.75, 0.75, CONC_L, 'fulr')
            part(P, 0, 0.75, 2.5, 2.56, -0.85, 0.85, ZINC, 'fudlr')
            for s in (-1, 1):
                tube(P, (0.05, 2.15, s * 0.75), (0.68, 2.5, s * 0.75), 0.025, IRON, 4)
            part(P, 0, 0.2, 1.75, 2.1, 0.95, 1.15, (0.8, 0.77, 0.6), 'fudlr')
        elif v == 'legno':
            part(P, 0, 0.12, 0, 2.4, -0.95, 0.95, CONC, 'fulr')
            for q in range(8):
                z = -0.7 + q * 0.2
                part(P, 0, 0.16 + 0.015 * (q % 2), 0.08, 2.22 - 0.05 * (q == 2), z - 0.09, z + 0.09, (0.36, 0.42, 0.34) if q != 5 else WOOD, 'fulr')
            for y in (0.4, 1.8):
                part(P, 0, 0.23, y, y + 0.16, -0.76, 0.76, (0.3, 0.35, 0.29), 'fudlr')
            tube(P, (0.24, 1.0, 0.1), (0.24, 1.25, 0.1), 0.02, IRON, 4)
        else:
            # l'ingresso dell'asilo: le ante scrostate, le assi in croce, la catena, i due gradini
            part(P, 0, 0.5, 0, 0.15, -1.3, 1.3, CONC, 'fulr')
            part(P, 0, 0.14, 0, 2.7, -1.15, 1.15, CONC_L, 'fulr')
            for s in (-1, 1):
                a, b = sorted((s * 0.02, s * 0.95))
                part(P, 0, 0.18, 0.15, 2.5, a, b, (0.5, 0.58, 0.5), 'fulr')
                part(P, 0, 0.21, 0.35, 1.05, a + 0.15, b - 0.15, (0.42, 0.5, 0.43), 'fudlr')
                part(P, 0, 0.19, 1.3, 2.3, a + 0.15, b - 0.15, BLACK, 'f')
            for y, a, c, x in ((1.0, 0.5, WOOD_L, 0.3), (1.55, -0.46, WOOD, 0.36), (2.1, 0.05, WOOD_D, 0.27)):
                part(P, 0.18, x, y - 0.13, y + 0.13, -1.2, 1.2, c, 'fudlr', rot=a)
            line(P, [(0.24, 1.3, -0.16), (0.38, 1.12, 0), (0.24, 1.3, 0.16)], 0.03, STEEL, 4)
            part(P, 0.3, 0.42, 1.0, 1.15, -0.07, 0.07, GOLD, 'fudlr')
        P.make('porta', r, col)


def tettoia():
    """tre metri di tettoia di lamiera ondulata sulle mensole, larga 1,8; origine sul muro, all'attacco alto"""
    for i, v in enumerate(('dritta', 'piegata')):
        r, col, P, rnd = start(f'tettoia-lamiera-{v}', 7450 + i, i * 2.6)
        n = 14
        for q in range(n):                                                      # l'onda è una riga chiara e una scura
            z0, z1 = -1.5 + q * 3 / n, -1.5 + (q + 1) * 3 / n
            sag = -0.38 * max(0, q - 9) / 4 if v == 'piegata' else 0
            sag1 = -0.38 * max(0, q - 8) / 4 if v == 'piegata' else 0
            h0, h1 = (0.05, 0) if q % 2 else (0, 0.05)
            c = RUST if q in (3, 4, 11) else ZINC if q % 2 else (0.42, 0.45, 0.46)
            vs = [(0, -z0, h0), (1.85, -z0, h0 - 0.42 + sag), (1.85, -z1, h1 - 0.42 + sag1), (0, -z1, h1)]
            P._add(vs, [(3, 2, 1, 0)], c, **n_)
            P._add([(x, y, z - 0.025) for x, y, z in vs], [(0, 1, 2, 3)], tuple(k * 0.6 for k in c), **n_)
        for z in (-1.3, 1.3):
            tube(P, (0, -0.06, z), (1.7, -0.45, z), 0.04, IRON, 4)
            tube(P, (0, -1.0, z), (1.3, -0.36, z), 0.035, IRON, 4)
        tube(P, (1.65, -0.46, -1.45), (1.65, -0.46, 1.45), 0.035, IRON, 4)
        P.make('tettoia', r, col)


def condizionatore():
    """il condizionatore a cassetta (BK) sulla staffa, col filo d'acqua sul muro; origine sul muro, sotto la staffa"""
    r, col, P, _ = start('condizionatore', 7470)
    part(P, 0, 0.55, 0.05, 0.48, -0.36, 0.36, (0.74, 0.73, 0.67), 'fudlr')
    part(P, 0.4, 0.57, 0.1, 0.43, -0.31, 0.1, IRON, 'f')
    for q in range(4):
        part(P, 0.5, 0.6, 0.13 + q * 0.08, 0.17 + q * 0.08, -0.31, 0.1, (0.62, 0.61, 0.56), 'fu')
    part(P, 0, 0.62, 0.52, 0.55, -0.42, 0.42, ZINC, 'fudlr')
    for z in (-0.28, 0.28):
        part(P, 0, 0.5, 0, 0.05, z - 0.02, z + 0.02, IRON, 'fdlr')
        tube(P, (0.02, -0.35, z), (0.45, 0.02, z), 0.02, IRON, 3)
    part(P, 0, 0.075, -1.5, 0.0, 0.1, 0.2, (0.36, 0.34, 0.28), 'f')
    P.make('condizionatore', r, col)


def tenda():
    """la tenda a righe sopra la vetrina: larga 2,8, sporge 1,1; origine sul muro all'attacco alto"""
    r, col, P, _ = start('tenda-negozio', 7480)
    Q = fk.Part(7481)
    n = 9
    for q in range(n):
        z0, z1 = -1.4 + q * 2.8 / n, -1.4 + (q + 1) * 2.8 / n
        T, c = (Q, (0.7, 0.7, 0.7)) if q % 2 == 0 else (P, WHITE)
        vs = [(0.03, -z0, 0), (1.1, -z0, -0.38), (1.1, -z1, -0.38), (0.03, -z1, 0)]
        T._add(vs, [(3, 2, 1, 0)], c, mottle=0.05, **n_)
        T._add([(x, y, z - 0.02) for x, y, z in vs], [(0, 1, 2, 3)], tuple(k * 0.6 for k in c), mottle=0.05, **n_)
        zm = (z0 + z1) / 2
        pts = [(z1, -0.38), (z1, -0.54), (zm, -0.62), (z0, -0.54), (z0, -0.38)]   # la frangia a smerlo
        poly(T, 1.1, pts[::-1], c, mottle=0.05)
        poly(T, 1.095, pts, tuple(k * 0.7 for k in c), mottle=0.05)
    for s in (-1, 1):
        tube(P, (0.03, -0.55, s * 1.38), (1.08, -0.4, s * 1.38), 0.018, IRON, 4)
    part(P, 0, 0.12, -0.02, 0.06, -1.45, 1.45, IRON, 'fudlr')
    P.make('righe', r, col)
    Q.make('colore_tela', r, col)


def scala_pioli():
    """tre metri di scala a pioli di ferro contro il muro; «gabbia» coi cerchi, «cima» coi corrimano sul tetto"""
    for i, v in enumerate(('tratto', 'gabbia', 'cima')):
        r, col, P, _ = start(f'scala-pioli-{v}', 7490 + i, i * 1.6)
        for s in (-1, 1):
            part(P, 0.2, 0.26, 0, 3, s * 0.25 - 0.025, s * 0.25 + 0.025, IRON, 'fblr')
            part(P, 0, 0.2, 1.4, 1.46, s * 0.25 - 0.02, s * 0.25 + 0.02, IRON, 'udlr')
        for q in range(8 if v != 'cima' else 7):
            y = 0.2 + q * 0.38
            part(P, 0.21, 0.25, y, y + 0.04, -0.23, 0.23, RUST if q == 3 else IRON, 'fbud')
        if v == 'gabbia':
            pts = [(0.23 + 0.62 * math.sin(math.pi * k / 6), -0.36 * math.cos(math.pi * k / 6)) for k in range(7)]
            for y in (0.4, 1.4, 2.4):
                for (x0, z0), (x1, z1) in zip(pts, pts[1:]):
                    tube(P, (x0, y, z0), (x1, y, z1), 0.022, IRON, 3)
            for k in (1, 3, 5):
                tube(P, (pts[k][0], 0, pts[k][1]), (pts[k][0], 3, pts[k][1]), 0.02, IRON, 3)
        if v == 'cima':
            for s in (-1, 1):
                line(P, [(0.23, 3, s * 0.25), (0.23, 3.8, s * 0.25), (-0.5, 3.8, s * 0.3), (-0.7, 3.0, s * 0.3)], 0.03, IRON, 4)
        P.make('scala', r, col)


# ============================================================ centrale termica
def ciminiera():
    """alta 22 (il parafulmine passa i 23), dado di 2,2, tonda sopra. Il condotto dei fumi va verso +x, al muro (1,6)"""
    r, col, P, rnd = start('ciminiera', 7500)
    for j in range(6):                                                          # il dado di mattoni
        part(P, -1.12, 1.12, j * 0.42, j * 0.42 + 0.42, -1.12, 1.12, BRICK if j % 2 else BRICK_D, 'fblr', mottle=0.14)
    part(P, -1.2, 1.2, 2.52, 2.74, -1.2, 1.2, CONC, 'fblrud')
    n = 16
    def R(y):
        return 1.08 - 0.32 * (y - 2.7) / 17.7
    def ringed(y0, r0, y1, r1, c, m=0.1):
        for j in range(n):
            q0, q1 = TAU * j / n, TAU * (j + 1) / n
            P._add([(r0 * math.cos(q0), r0 * math.sin(q0), y0), (r0 * math.cos(q1), r0 * math.sin(q1), y0), (r1 * math.cos(q1), r1 * math.sin(q1), y1), (r1 * math.cos(q0), r1 * math.sin(q0), y1)], [(0, 1, 2, 3)], c, mottle=m, **n_)
    ys = [2.7 + 0.98 * k for k in range(19)]
    for k, (a, b) in enumerate(zip(ys, ys[1:])):
        c = (BRICK, BRICK_D, (0.6, 0.37, 0.28))[(k * 2) % 3]
        if k in (12, 14, 16):
            c = WHITE
        elif k in (13, 15):
            c = RED
        ringed(a, R(a), b, R(b), c, 0.13 if c not in (WHITE, RED) else 0.07)
    top = ys[-1]
    for y0, a, y1, b, c in ((top, 0.76, top + 0.35, 0.98, BRICK_D), (top + 0.35, 0.98, top + 0.75, 1.0, BRICK), (top + 0.75, 1.08, top + 0.95, 1.08, CONC), (top + 0.95, 0.86, 21.75, 0.8, BRICK_D), (21.75, 0.88, 22.0, 0.88, SOOT)):
        ringed(y0, a, y1, b, c)
    for y, a, b in ((top + 0.75, 1.0, 1.08), (top + 0.95, 1.08, 0.86), (21.75, 0.8, 0.88), (22.0, 0.88, 0.6)):   # i ripiani della corona
        ringed(y, a, y, b, SOOT if y > 21 else CONC)
    ringed(22.0, 0.6, 20.8, 0.55, BLACK)
    gcyl(P, 0, 0, 20.7, 20.8, 0.56, BLACK, seg=n, **n_)
    for y in (4.6, 6.6, 8.6, 10.6, 12.6, 14.45, 16.4, 18.3):                    # i cerchi di ferro col tirante
        a = R(y) + 0.05
        ringed(y - 0.07, a, y + 0.07, a, IRON, 0.04)
        ringed(y + 0.07, a, y + 0.07, a - 0.09, IRON, 0.04)
        ringed(y - 0.07, a - 0.09, y - 0.07, a, IRON, 0.04)
        part(P, a - 0.05, a + 0.09, y - 0.12, y + 0.12, 0.3, 0.45, RUST, 'fudlr')
    # la scala verso +z, dal dado in su, coi cerchi di protezione
    f = lambda y: R(min(y, top)) + 0.2
    for s in (-1, 1):
        line(P, [(s * 0.22, 3.0, f(3)), (s * 0.22, 11.5, f(11.5)), (s * 0.22, top + 0.2, f(top)), (s * 0.22, top + 0.9, 1.3), (s * 0.22, 22.3, 1.25)], 0.03, IRON, 4)
    y = 3.2
    while y < 21.9:
        z = f(y) if y < top + 0.2 else 1.28
        part(P, -0.22, 0.22, y, y + 0.045, z - 0.025, z + 0.025, IRON, 'rlud')
        y += 0.42
    for q in range(9):
        y = 5.4 + q * 1.8
        z = f(y) if y < top else 1.28
        pts = [(-0.34 * math.cos(math.pi * k / 4), y, z + 0.6 * math.sin(math.pi * k / 4)) for k in range(5)]
        line(P, pts, 0.025, IRON, 3)
    for x in (-0.24, 0.24):
        line(P, [(x, 5.4, f(5.4) + 0.43), (x, top - 0.5, f(top) + 0.43), (x, 19.8, 1.28 + 0.43)], 0.022, IRON, 3)
    for a in (0.6, 2.7, 4.8):                                                   # i parafulmini
        tube(P, (0.84 * math.cos(a), 21.8, 0.84 * math.sin(a)), (0.84 * math.cos(a), 23.3, 0.84 * math.sin(a)), 0.03, IRON, 4, 0.01)
    # l'anno in mattoni chiari, in piedi, verso +x
    for i, ch in enumerate('1968'):
        yy = 12.4 - i * 1.5
        o = S.text('anno' + str(i), ch, 1.25, r, col, WHITE, S.face_x(R(yy) + 0.1, yy, 0), extrude=0.02)
        for v in o.data.vertices:                                               # si piega attorno alla canna
            v.co.x += -(R(yy) - math.sqrt(max(0.01, R(yy) ** 2 - v.co.y ** 2)))
    # il condotto dei fumi e lo sportello della fuliggine
    part(P, 0.9, 1.7, 0, 1.9, -0.75, 0.75, BRICK_D, 'lr', mottle=0.12)
    vs = [(0.9, -0.75, 1.9), (1.7, -0.75, 1.9), (1.7, 0.75, 1.9), (0.9, 0.75, 1.9), (0.9, 0, 2.35), (1.7, 0, 2.35)]
    P._add(vs, [(0, 1, 5, 4), (2, 3, 4, 5)], CONC, **n_)
    gcol('col_condotto', 0.9, 1.7, 0, 2.2, -0.75, 0.75, r, col)
    part(P, -1.2, -1.1, 0.35, 1.15, -0.4, 0.4, RUST, 'budlr')
    part(P, -1.24, -1.1, 0.7, 0.8, -0.45, 0.45, IRON, 'budlr')
    P.make('ciminiera', r, col)


def carbone():
    """il mucchio di carbone dietro la centrale, largo 3, fra due assi, con la pala"""
    r, col, P, rnd = start('mucchio-carbone', 7520)
    K = (0.11, 0.11, 0.12)
    for x, z, a, h, b in ((0, 0, 1.0, 1.0, 1.1), (0.25, 0.85, 0.75, 0.6, 0.7), (0.1, -0.85, 0.8, 0.7, 0.7)):
        P.blob(x, -z, 0, a, b, h, K, seg=9, rings=6, jitter=0.07, mottle=0.35, **n_)
    for _ in range(12):
        x, z, s = rnd.uniform(0.5, 1.5), rnd.uniform(-1.4, 1.4), rnd.uniform(0.05, 0.11)
        part(P, x - s, x + s, 0, s * 1.5, z - s, z + s, (0.15, 0.15, 0.16), 'fblru', mottle=0.3)
    for s in (-1, 1):
        gbox(P, -1.0, 0.9, 0, 0.55, s * 1.5 - 0.04, s * 1.5 + 0.04, WOOD)
        gbox(P, 0.6, 0.7, 0, 0.75, s * 1.56 - 0.05, s * 1.56 + 0.05, WOOD_D)
    tube(P, (0.75, 0.35, 0.3), (1.25, 1.35, 0.55), 0.025, WOOD_L, 5)
    gbox(P, 0.6, 0.82, 0.1, 0.42, 0.12, 0.42, STEEL, rot=(0, 0.3, -0.4), **n_)
    gcol('col_carbone', -0.9, 0.85, 0, 0.8, -1.5, 1.5, r, col)
    P.make('carbone', r, col)


# ============================================================ asilo
def murale():
    """il disegno sbiadito dell'asilo, 5,4 x 2,7: il coniglio, il fungo, il sole; mezzo intonaco è venuto via"""
    r, col, P, _ = start('murale-asilo', 7600)
    X = 0.07
    part(P, 0, X, 0, 2.7, -2.7, 2.7, (0.6, 0.72, 0.74), 'fudlr')
    pts = [(-2.7 + i * 0.9, 0.55 + (0.18, 0.4, 0.3, 0.12, 0.3, 0.42, 0.2)[i]) for i in range(7)]
    poly(P, X + 0.015, [(2.7, 0.02), (-2.7, 0.02)] + pts, (0.5, 0.6, 0.38))
    for i in range(8):                                                          # il sole coi raggi e la faccia
        a = TAU * i / 8 + 0.2
        part(P, 0, X + 0.02, 2.05 + 0.6 * math.sin(a) - 0.035, 2.05 + 0.6 * math.sin(a) + 0.035, 1.8 + 0.6 * math.cos(a) - 0.13, 1.8 + 0.6 * math.cos(a) + 0.13, (0.85, 0.68, 0.32), 'f', rot=-a)
    disc(P, X + 0.03, 2.05, 1.8, 0.42, 0.42, (0.87, 0.72, 0.36), 12)
    W = (0.84, 0.82, 0.77)
    z = 0.35                                                                    # il coniglio: un orecchio in giù
    for dz, y, a, b in ((0.17, 2.1, 0.42, 0.12), (-0.22, 2.0, 0.4, 0.12)):
        disc(P, X + 0.03, y, z + dz, a, b, W, 8)
        disc(P, X + 0.04, y - 0.02, z + dz, a * 0.7, b * 0.5, (0.8, 0.55, 0.52), 8)
    disc(P, X + 0.035, 0.72, z, 0.55, 0.42, W, 12)
    disc(P, X + 0.045, 0.7, z, 0.36, 0.26, (0.75, 0.6, 0.5), 10)
    disc(P, X + 0.05, 1.45, z, 0.38, 0.4, W, 12)
    for s in (-1, 1):
        disc(P, X + 0.06, 1.52, z + s * 0.15, 0.09, 0.07, BLACK, 7)
        disc(P, X + 0.05, 0.22, z + s * 0.26, 0.12, 0.22, W, 8)
    disc(P, X + 0.06, 1.38, z, 0.05, 0.07, (0.75, 0.3, 0.3), 6)
    disc(P, X + 0.06, 1.24, z, 0.05, 0.16, (0.4, 0.2, 0.2), 8, math.pi, TAU)
    z = -1.5                                                                    # il fungo coi puntini
    part(P, 0, X + 0.03, 0.4, 1.2, z - 0.22, z + 0.22, W, 'f')
    disc(P, X + 0.04, 1.12, z, 0.72, 0.8, (0.68, 0.3, 0.24), 10, 0, math.pi)
    for dz, y in ((-0.4, 1.32), (0.05, 1.55), (0.42, 1.28), (-0.12, 1.22)):
        disc(P, X + 0.05, y, z + dz, 0.09, 0.11, W, 7)
    for pts in ([(2.7, 0.0), (1.55, 0.0), (1.3, 0.35), (1.7, 0.75), (2.2, 0.7), (2.7, 1.15)],                  # l'intonaco caduto
                [(-1.75, 2.7), (-2.0, 2.2), (-2.45, 2.05), (-2.7, 1.6), (-2.7, 2.7)]):
        poly(P, X + 0.06, pts, BRICK)
    for y, z0, z1 in ((0.2, 1.6, 2.65), (0.42, 1.55, 2.6), (0.62, 1.8, 2.6)):
        part(P, 0, X + 0.075, y - 0.015, y + 0.015, z0, z1, CONC_L, 'f')
    P.make('murale', r, col)


def tetto_sfondato():
    """il buco nel tetto dell'asilo, 6 x 5: le capriate a nudo, le tegole rimaste, un alberello che è cresciuto"""
    r, col, P, rnd = start('tetto-sfondato', 7620)
    part(P, -2.5, 2.5, 0, 0.12, -3.0, 3.0, (0.14, 0.12, 0.11), 'fblru')
    for i in range(6):
        z = -2.7 + i * 1.08
        h = 1.75
        for s in (-1, 1):
            if (i, s) in ((2, 1), (3, 1)):                                      # spezzate, cadute dentro
                tube(P, (s * 2.5, 0.05, z), (s * 1.2, 0.7, z + 0.2), 0.08, WOOD_D, 4)
                continue
            tube(P, (s * 2.6, 0.05, z), (0, h, z), 0.08, WOOD if i % 2 else WOOD_D, 4)
        if i in (0, 5):
            tube(P, (-2.4, 0.15, z), (2.4, 0.15, z), 0.08, WOOD_D, 4)
            tube(P, (0, 0.1, z), (0, h, z), 0.08, WOOD_D, 4)
    tube(P, (0, 1.75, -2.9), (0, 1.75, -0.4), 0.08, WOOD_D, 4)
    tube(P, (0, 1.75, 1.5), (0, 1.72, 2.9), 0.08, WOOD_D, 4)
    for s, holes in ((-1, ((2, 1), (3, 2), (2, 2))), (1, ((1, 2), (2, 0), (2, 1), (2, 2), (3, 0), (3, 1), (3, 2), (1, 1)))):
        for a in range(5):                                                      # le lastre di eternit
            for b in range(3):
                if (a, b) in holes:
                    continue
                t0, t1 = b / 3, (b + 1.12) / 3
                z0, z1 = -2.85 + a * 1.14, -2.85 + (a + 1) * 1.14 - 0.03
                d = rnd.uniform(0.09, 0.15)
                g = lambda t: (s * 2.75 * (1 - t), 1.75 * t + d)
                (x0, y0), (x1, y1) = g(t0), g(min(t1, 1.0))
                vs = [(x0, -z0, y0), (x1, -z0, y1), (x1, -z1, y1), (x0, -z1, y0)]
                c = ((0.5, 0.5, 0.47), (0.44, 0.45, 0.42), (0.42, 0.46, 0.36))[(a + b) % 3]
                P._add(vs, [(0, 1, 2, 3)[::s]], c, **n_)
                P._add([(x, y, zz - 0.04) for x, y, zz in vs], [(0, 1, 2, 3)[::-s]], tuple(k * 0.6 for k in c), **n_)
    line(P, [(0.7, 0.1, 0.2), (0.75, 1.3, 0.1), (0.95, 2.3, 0.3)], 0.05, WOOD_D, 5)
    for x, y, z, q in ((0.95, 2.6, 0.3, 0.6), (0.6, 2.1, -0.15, 0.42), (1.25, 2.1, 0.55, 0.4)):
        ball(P, x, y, z, q, q * 0.8, q, GREEN, seg=7, rings=5)
    P.make('tetto', r, col)


# ============================================================ cantiere fermo
def ferri():
    """i ferri d'attesa: sopra un pilastro (0,5 x 0,5) o in fila dal bordo di un solaio verso +x (3 m)"""
    for i, v in enumerate(('pilastro', 'solaio')):
        r, col, P, rnd = start(f'ferri-cantiere-{v}', 7700 + i, i * 2.5)
        if v == 'pilastro':
            for a in (-0.17, 0.17):
                for b in (-0.17, 0.17):
                    h = rnd.uniform(0.8, 1.15)
                    k = rnd.uniform(-0.16, 0.16)
                    line(P, [(a, -0.05, b), (a, h * 0.6, b), (a + k, h, b + k * 0.6)], 0.022, REBAR, 4)
            for y in (0.18, 0.42):
                for s in (-1, 1):
                    tube(P, (-0.19, y, s * 0.19), (0.19, y, s * 0.19), 0.013, REBAR, 3)
                    tube(P, (s * 0.19, y, -0.19), (s * 0.19, y, 0.19), 0.013, REBAR, 3)
            part(P, -0.23, 0.2, -0.02, 0.05, -0.2, 0.23, CONC_D, 'fblru')
        else:
            for q in range(9):
                z = -1.4 + q * 0.35
                L = rnd.uniform(0.35, 0.75)
                line(P, [(-0.05, 0, z), (L * 0.6, rnd.uniform(-0.02, 0.02), z), (L, rnd.uniform(-0.25, 0.2), z + rnd.uniform(-0.08, 0.08))], 0.02, REBAR, 4)
        P.make('ferri', r, col)


def cassero():
    """le tavole rimaste attorno a un pilastro di mezzo metro, alte 2,8"""
    r, col, P, rnd = start('cassero-pilastro', 7710)
    for s in (-1, 1):
        for q in range(4):
            z = -0.27 + q * 0.18
            h = (2.7, 2.5, 2.75, 1.9)[(q + (s > 0)) % 4]
            a, b = sorted((s * 0.27, s * 0.32))
            part(P, a, b, 0.05, h, z - 0.08, z + 0.08, WOOD_L if q % 2 else WOOD, 'fblru')
            part(P, z - 0.08, z + 0.08, 0.05, h - 0.2, a, b, WOOD if q % 2 else WOOD_L, 'fblru')
    for y in (0.5, 1.4, 2.2):
        for s in (-1, 1):
            a, b = sorted((s * 0.33, s * 0.41))
            part(P, a, b, y, y + 0.1, -0.5, 0.5, WOOD_D)
            part(P, a, b, y, y + 0.1, -0.5, 0.5, WOOD_D, 'b')
            part(P, -0.5, 0.5, y + 0.11, y + 0.21, a, b, WOOD_D, 'fblrud')
    tube(P, (0.35, 1.7, 0.0), (1.5, 0.0, 0.1), 0.05, WOOD, 4)
    P.make('cassero', r, col)


def betoniera():
    """la betoniera a bicchiere, ferma da anni: il cemento le si è seccato dentro"""
    r, col, P, _ = start('betoniera', 7720)
    O, OD = (0.78, 0.46, 0.16), (0.6, 0.34, 0.13)
    for s in (-1, 1):                                                           # il telaio, le due ruote, il timone
        line(P, [(-0.75, 0.32, s * 0.38), (0.55, 0.32, s * 0.38), (0.55, 0.05, s * 0.38)], 0.04, IRON, 5)
        line(P, [(-0.35, 0.32, s * 0.38), (0.0, 1.05, s * 0.48), (0.35, 0.32, s * 0.38)], 0.045, OD, 5)
        tube(P, (-0.4, 0.27, s * 0.44), (-0.4, 0.27, s * 0.56), 0.27, (0.1, 0.1, 0.11), 12)
        tube(P, (-0.4, 0.27, s * 0.555), (-0.4, 0.27, s * 0.58), 0.13, RUST, 8)
    tube(P, (0.55, 0.32, -0.38), (0.55, 0.32, 0.38), 0.04, IRON, 5)
    tube(P, (-0.7, 0.32, -0.38), (-0.7, 0.32, 0.38), 0.04, IRON, 5)
    A = (0.62, 0.78)                                                            # l'asse del bicchiere, verso +x e in su
    c = lambda t: (0.0 + A[0] * t, 1.05 + A[1] * t, 0)
    prof = [(-0.5, 0.24), (-0.42, 0.42), (-0.05, 0.52), (0.12, 0.52), (0.62, 0.3)]
    for q, ((t0, a), (t1, b)) in enumerate(zip(prof, prof[1:])):
        tube(P, c(t0), c(t1), a, (OD, O, O, O)[q], 14, b, caps=(q == 0))
    tube(P, c(0.0), c(0.07), 0.57, IRON, 18)                                    # la corona dentata
    tube(P, c(0.6), c(0.66), 0.32, OD, 14)
    tube(P, c(0.655), c(0.665), 0.27, SOOT, 14)
    tube(P, c(0.64), c(0.68), 0.2, CONC, 7)
    ball(P, 0.42, 1.2, 0.18, 0.16, 0.2, 0.14, CONC, seg=6, rings=4)              # gli schizzi secchi
    ball(P, 0.6, 0.05, 0.1, 0.5, 0.09, 0.4, CONC, seg=8, rings=4)
    gbox(P, -0.72, -0.3, 0.38, 0.85, -0.3, 0.2, (0.36, 0.42, 0.4), **n_)         # il motore
    for q in range(3):
        part(P, -0.74, -0.7, 0.48 + q * 0.1, 0.53 + q * 0.1, -0.22, 0.12, IRON, 'bud')
    n = 10                                                                      # il volante per girarla
    pts = [(0.05 + 0.3 * math.cos(TAU * i / n), 1.05 + 0.3 * math.sin(TAU * i / n), 0.68) for i in range(n + 1)]
    line(P, pts, 0.022, RED, 4)
    for a in (0.3, 0.3 + math.pi / 2):
        tube(P, (0.05 - 0.3 * math.cos(a), 1.05 - 0.3 * math.sin(a), 0.68), (0.05 + 0.3 * math.cos(a), 1.05 + 0.3 * math.sin(a), 0.68), 0.018, RED, 4)
    tube(P, (0, 1.05, 0.45), (0.05, 1.05, 0.7), 0.04, IRON, 5)
    gcol('col_betoniera', -0.75, 0.75, 0, 1.55, -0.58, 0.7, r, col)
    P.make('betoniera', r, col)


def pila():
    """le pile del cantiere: blocchi di cemento forati, sacchi di cemento induriti, travetti di legno"""
    for i, v in enumerate(('blocchi', 'cemento', 'tavole')):
        r, col, P, rnd = start(f'pila-cantiere-{v}', 7740 + i, i * 2.6)
        for z in (-0.5, 0, 0.5):
            part(P, -0.6, 0.6, 0, 0.1, z - 0.06, z + 0.06, WOOD_D, 'fblru')
        if v == 'blocchi':
            top = 0
            for y in range(5):
                for a in range(3):
                    for b in range(3):
                        if y == 4 and (a + b) % 3 != 0 or y == 3 and (a, b) == (2, 2):
                            continue
                        x0, z0 = -0.6 + a * 0.41, -0.66 + b * 0.45
                        d = rnd.uniform(-0.02, 0.02)
                        out = (a == 2, a == 0, b == 2, b == 0)
                        f = ''.join(q for q, on in zip('fbrl', (out[0] or y > 2, out[1] or y > 2, out[2] or y > 2, out[3] or y > 2)) if on) + ('u' if y > 1 else '')
                        if f:
                            part(P, x0 + d, x0 + 0.405 + d, 0.1 + y * 0.21, 0.31 + y * 0.21, z0 + d, z0 + 0.445 + d, CONC_L if (a + b + y) % 3 else CONC, f, mottle=0.1)
                        if a == 2:                                              # i fori
                            for q in (0.06, 0.23):
                                part(P, x0, x0 + 0.41 + d, 0.14 + y * 0.21, 0.26 + y * 0.21, z0 + d + q, z0 + d + q + 0.13, SOOT, 'f')
            gbox(P, 0.85, 1.25, 0, 0.2, 0.2, 0.62, CONC_L, rot=(0, 0.5, 0))
            gcol('col_pila', -0.62, 0.65, 0, 1.0, -0.68, 0.7, r, col)
        elif v == 'cemento':
            for y in range(4):
                for b in range(3):
                    if y == 3 and b == 0:
                        continue
                    z = -0.45 + b * 0.45 + 0.03 * (y % 2)
                    P.blob(0.02 * (y % 2), -z, 0.2 + y * 0.17, 0.5, 0.25, 0.115, (0.6, 0.56, 0.47) if (b + y) % 2 else (0.52, 0.49, 0.42), seg=8, rings=4, jitter=0.012, **n_)
            P.blob(0.75, 0.35, 0.1, 0.3, 0.45, 0.13, CONC_L, seg=8, rings=4, jitter=0.015, **n_)
            poly(P, 0.51, [(0.2, 0.3), (-0.1, 0.32), (-0.1, 0.42), (0.2, 0.4)][::-1], (0.3, 0.38, 0.55))
            gcol('col_pila', -0.5, 0.5, 0, 0.85, -0.68, 0.72, r, col)
        else:
            for y in range(4):
                for a in range(5 - y):
                    x = -0.5 + a * 0.23 + y * 0.07
                    L = rnd.uniform(1.35, 1.6)
                    part(P, x, x + 0.2, 0.1 + y * 0.09, 0.18 + y * 0.09, -L, L + rnd.uniform(-0.3, 0.1), (WOOD, WOOD_L, WOOD_D)[(a + y) % 3], 'fblru')
            tube(P, (0.75, 0.05, -1.3), (0.5, 0.55, 1.0), 0.05, WOOD_L, 4)
            gcol('col_pila', -0.55, 0.65, 0, 0.45, -1.5, 1.5, r, col)
        P.make('pila', r, col)


def muro_grezzo():
    """il tamponamento cominciato fra due pilastri: 5,4 lungo z, col buco della finestra; in alto finisce a gradoni"""
    r, col, P, rnd = start('muro-grezzo', 7760)
    H = 0.22
    for y in range(12):
        z = -2.7 - (0.22 if y % 2 else 0)
        end = 2.7 if y < 10 else 2.7 - (y - 9) * 1.1
        while z < end - 0.05:
            a, b = max(z, -2.7), min(z + 0.62, 2.7)
            z += 0.64
            if b - a < 0.08 or (4 <= y <= 9 and a < 0.55 and b > -0.75 and (a + b) / 2 > -0.85 and (a + b) / 2 < 0.75):
                continue
            c = BRICK if (y + round(a * 3)) % 4 else (0.64, 0.42, 0.3)
            d = rnd.uniform(-0.012, 0.012)
            part(P, -0.1 + d, 0.1 + d, y * H, y * H + H - 0.025, a, b, c, 'fbulr', mottle=0.12)
    part(P, -0.085, 0.085, 0, 0.88, -2.7, 2.7, CONC_L, 'fblr')                   # la malta, dietro
    part(P, -0.12, 0.12, 2.0 + H, 2.12 + H, -1.3, 1.2, CONC, 'fbudlr')
    gcol('col_muro', -0.12, 0.12, 0, 2.6, -2.7, 0.2, r, col)
    gcol('col_muro2', -0.12, 0.12, 0, 2.2, 0.2, 2.7, r, col)
    P.make('muro', r, col)


ASSETS = {
    'finestra-telaio': finestra, 'colonna-cultura': colonna, 'frontone-cultura': frontone, 'scalinata-cultura': scalinata,
    'portone-cultura': portone_cultura, 'locandine': locandine, 'ingresso-scuola': ingresso_scuola, 'attico-scuola': attico,
    'sfiato-tetto': sfiato, 'scritta-tetto': scritta, 'porta-edificio': porte, 'tettoia-lamiera': tettoia,
    'condizionatore': condizionatore, 'tenda-negozio': tenda, 'scala-pioli': scala_pioli, 'ciminiera': ciminiera,
    'mucchio-carbone': carbone, 'murale-asilo': murale, 'tetto-sfondato': tetto_sfondato, 'ferri-cantiere': ferri,
    'cassero-pilastro': cassero, 'betoniera': betoniera, 'pila-cantiere': pila, 'muro-grezzo': muro_grezzo,
}


def run(base, only=None):
    import vk
    return vk.run_assets(ASSETS, base, only)
