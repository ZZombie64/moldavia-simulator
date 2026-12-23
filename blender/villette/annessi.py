# Quello che sta attorno alle quattro case nuove (nuove.py; Phil, 23 dicembre): dove si va a rubare senza entrare in casa.
# Coordinate del gioco: x avanti, y su, z. Le rimesse hanno l'origine a terra in mezzo alla porta, la porta guarda +x e
# il dentro va verso -x; la porta è un modello a parte (anta-annesso) perché si muove.
#   garage-villa     del funzionario: mattoni, tetto piano, 3,5 × 5,5
#   beci             la cantina del vignaiolo: volta di pietra sotto un dosso di terra ed erba, 3,9 × 6,6
#   officina-villa   del meccanico: blocchi di cemento, tetto di lamiera, la fossa, 3,6 × 5,2
#   anta-annesso     garage (basculante, perno in alto), officina (saracinesca, origine in alto), beci (perno a z 0,55)
#   muro-cinta       un pezzo di 2 m lungo z, alto 2,4, coi cocci di vetro in cima
#   cancello-ferro   come cancello-villetta (stesse misure e punti), di lamiera nera coi pilastri del muro
#   ponteggio        5 × 1,2 lungo x, un piano a 3,3 e uno a 1,7, la scala a +x
#   scala-appoggiata contro il muro di cinta (il muro sta a x 0, i piedi a x 0,6)
#   gazebo           esagono di legno coi traforati
#   bottino-*        generatore, motoreAuto, batteria, vinoBuono: guardano +z
import math, random, builtins
from arsenale import G, gempty
import vk
from vk import gcol, cols_box, slab
import casa as C
import cortile as K
fk = builtins.fk
BRICK, CONC, IRON, METAL, RUST, WOOD, WOOD_D, WOOD_L, WHITE = C.BRICK, C.CONC, C.IRON, C.METAL, C.RUST, C.WOOD, C.WOOD_D, C.WOOD_L, C.WHITE
STONE, STONE_D = C.STONE, C.STONE_D
GRASS, EARTH = (0.27, 0.36, 0.15), (0.34, 0.26, 0.18)
BLACK = (0.07, 0.07, 0.08)


def tinta(rnd, c, a, b):
    """lo stesso colore un po' più chiaro o più scuro"""
    q = rnd.uniform(a, b)
    return tuple(v * q for v in c)


def nuovo(nome, k=0, off=0.0):
    r, col = fk.root(nome, off)
    P = fk.Part(3000 + k)
    return r, col, P, G(P)


def scatola(g, r, col, D, W, H, Dw, Dh, muro, dentro, corso=None):
    """quattro muri, pavimento e solaio; davanti il buco della porta (largo Dw, alto Dh)"""
    t = 0.18
    g.box(-D, 0.12, -0.5, 0.03, -W, W, CONC)
    gcol('col_pavimento', -D, 0.0, -0.3, 0.03, -W, W, r, col)
    pezzi = [(-D, 0, 0, H, -W, -W + t), (-D, 0, 0, H, W - t, W), (-D, -D + t, 0, H, -W + t, W - t),
             (-t, 0, 0, H, -W + t, -Dw / 2), (-t, 0, 0, H, Dw / 2, W - t), (-t, 0, Dh, H, -Dw / 2, Dw / 2)]
    for i, q in enumerate(pezzi):
        g.box(*q, muro)
        gcol(f'col_muro{i}', *q, r, col)
    e = 0.012
    for q in ((-D + t, -t, 0.03, H, -W + t, -W + t + e), (-D + t, -t, 0.03, H, W - t - e, W - t), (-D + t, -D + t + e, 0.03, H, -W + t, W - t),
              (-t - e, -t, 0.03, H, -W + t, -Dw / 2), (-t - e, -t, 0.03, H, Dw / 2, W - t), (-t - e, -t, Dh, H, -Dw / 2, Dw / 2)):
        g.box(*q, dentro)
    if corso:
        y, c = corso
        q = y
        while q < H - 0.05:
            for a, b in ((-W - 0.006, -W), (W, W + 0.006)):
                g.box(-D, 0, q, q + 0.02, a, b, c)
            g.box(-D - 0.006, -D, q, q + 0.02, -W, W, c)
            for a, b in ((-W, -Dw / 2), (Dw / 2, W)) if q < Dh else ((-W, W),):
                g.box(0, 0.006, q, q + 0.02, a, b, c)
            q += y
    gempty('punto_porta', (0, 0, 0), r, col)


def garage():
    r, col, P, g = nuovo('garage-villa', 1)
    D, W, H = 5.5, 1.75, 2.5
    scatola(g, r, col, D, W, H, 2.5, 2.15, BRICK, (0.72, 0.7, 0.63), (0.17, (0.66, 0.44, 0.34)))
    g.box(-D - 0.15, 0.25, H, H + 0.16, -W - 0.15, W + 0.15, CONC)
    g.box(-D - 0.17, 0.27, H + 0.16, H + 0.19, -W - 0.17, W + 0.17, (0.2, 0.2, 0.21))
    gcol('col_tetto', -D, 0.2, H, H + 0.18, -W, W, r, col)
    for z in (-1.32, 1.32):  # gli spigoli bianchi
        g.box(0, 0.03, 0, 2.2, z - 0.07, z + 0.07, WHITE)
    g.box(0, 0.03, 2.15, 2.28, -1.39, 1.39, WHITE)
    # due mensole in fondo per la roba di riguardo
    for y in (0.95, 1.5):
        g.box(-D + 0.19, -D + 0.52, y, y + 0.035, -1.5, 1.5, WOOD_L)
        for z in (-1.3, 0, 1.3):
            g.box(-D + 0.19, -D + 0.48, y - 0.12, y, z - 0.02, z + 0.02, WOOD_D)
    gcol('col_mensole', -D + 0.18, -D + 0.5, 0.9, 1.54, -1.5, 1.5, r, col)
    g.tube((-2.4, H - 0.02, 0), (-2.4, H - 0.14, 0), 0.07, WHITE, seg=8)
    P.make('garage', r, col)
    return [r]


def beci():
    r, col, P, g = nuovo('beci', 2)
    D, wi, hi, wo, ho = 6.6, 1.45, 2.3, 1.95, 2.8
    rnd = random.Random(8)
    n = 12
    dentro = [(-wi, 0.0)] + [(-wi * math.cos(math.pi * k / n), 1.15 + (hi - 1.15) * math.sin(math.pi * k / n)) for k in range(n + 1)] + [(wi, 0.0)]
    fuori = [(-wo * math.cos(math.pi * k / n) * (1.12 - 0.12 * math.sin(math.pi * k / n)), ho * math.sin(math.pi * k / n) ** 0.7 - (0.4 if k in (0, n) else 0)) for k in range(n + 1)]
    g.box(-D, 0.1, -0.5, 0.03, -wi - 0.1, wi + 0.1, STONE_D)
    gcol('col_pavimento', -D, 0.0, -0.3, 0.03, -wi, wi, r, col)
    m = 9
    for i in range(m):  # la volta di conci e la terra sopra
        x0, x1 = -D * i / m, -D * (i + 1) / m
        for (za, ya), (zb, yb) in zip(dentro, dentro[1:]):
            c = tinta(rnd, (0.6, 0.55, 0.46), 0.86, 1.14)
            slab(P, [(x0 - 0.008, ya, za), (x0 - 0.008, yb, zb), (x1 + 0.008, yb, zb), (x1 + 0.008, ya, za)], 0.02, c)
        for (za, ya), (zb, yb) in zip(fuori, fuori[1:]):
            c = tinta(rnd, (GRASS if min(ya, yb) > 0.6 or rnd.random() < 0.5 else EARTH), 0.85, 1.15)
            slab(P, [(x0, ya, za), (x0, yb, zb), (x1, yb, zb), (x1, ya, za)], 0.1, c)
    # il fondo: pietra dentro, terra che scende fuori
    for k in range(n):
        za, zb = -wi + 2 * wi * k / n, -wi + 2 * wi * (k + 1) / n
        t = min(1.0, abs(za + zb) / 2 / wi)
        g.box(-D, -D + 0.1, 0, 1.15 + (hi - 1.15) * math.sqrt(1 - t * t) + 0.12, za, zb, STONE if k % 2 else (0.54, 0.51, 0.45))
    # (tutto dietro il muro di fondo: da dentro la terra non si deve vedere)
    for (za, ya), (zb, yb) in zip(fuori, fuori[1:]):
        slab(P, [(-D - 0.12, -0.2, za * 0.3), (-D - 0.12, ya, za), (-D - 0.12, yb, zb), (-D - 0.12, -0.2, zb * 0.3)], 0.12, tinta(rnd, EARTH, 0.85, 1.1))
    for k in range(5):
        g.blob(-D - 0.55, 0.4, -1.4 + k * 0.7, 0.5, 2.1 - 0.35 * abs(k - 2), 0.75, GRASS if k % 2 else (0.3, 0.38, 0.17), seg=10, rings=6)
    # la facciata di pietre a secco con l'arco
    aw, ah = 0.62, 2.0
    for j in range(13):
        y0 = j * 0.235
        z = -2.15 + (j % 2) * 0.17
        while z < 2.15:
            b = min(z + rnd.uniform(0.32, 0.5), 2.15)
            top = 3.0 - 0.1 * abs(z + b)
            for a0, a1 in ((z, min(b, -aw)), (max(z, aw), b)) if y0 < ah - 0.1 else ((z, b),):
                if a1 - a0 > 0.03 and y0 < top:
                    c = tinta(rnd, STONE, 0.82, 1.18)
                    g.box(-0.3, 0.02 + rnd.uniform(0, 0.05), y0, min(y0 + 0.225, top), a0 + 0.008, a1 - 0.008, c)
            z = b
    for k in range(9):  # i conci dell'arco
        a = math.pi * (k + 0.5) / 9
        g.cbox(0.03, 1.5 + 0.62 * math.sin(a), -0.76 * math.cos(a), 0.16, 0.24, 0.27, (0.66, 0.62, 0.53), rot=(math.pi / 2 - a, 0, 0))
    for s in (-1, 1):
        for j in range(6):
            g.box(-0.05, 0.11, j * 0.25, j * 0.25 + 0.24, *sorted((s * 0.62, s * (0.86 + 0.05 * (j % 2)))), (0.66, 0.62, 0.53))
    g.box(-0.3, -0.02, 1.5, 2.12, -0.62, -0.5, WOOD_D)
    g.box(-0.3, -0.02, 1.5, 2.12, 0.5, 0.62, WOOD_D)
    # le nicchie per il vino buono, in fondo: due ripiani dentro una cornice
    for y in (0.62, 1.02, 1.42):
        g.box(-D + 0.1, -D + 0.5, y, y + 0.05, -1.05, 1.05, WOOD)
    for z in (-1.05, -0.35, 0.35, 1.0):
        g.box(-D + 0.1, -D + 0.48, 0.03, 1.47, z, z + 0.05, WOOD_D)
    gcol('col_nicchie', -D, -D + 0.5, 0, 1.47, -1.05, 1.05, r, col)
    for s in (-1, 1):
        q = sorted((s * wi, s * (wo + 0.1)))
        gcol(f'col_fianco{s}', -D, 0, 0, 1.5, *q, r, col)
        cols_box(f'col_volta{s}', (-D / 2, 2.05, s * 1.3), (D, 0.3, 1.25), r, col, rx=s * 0.75)
        gcol(f'col_facciata{s}', -0.3, 0.05, 0, 2.6, *sorted((s * 0.6, s * 2.15)), r, col)
    gcol('col_chiave', -D, 0, 2.3, 2.75, -0.95, 0.95, r, col)
    gcol('col_arco', -0.3, 0.05, 2.08, 2.8, -0.62, 0.62, r, col)
    gcol('col_fondo', -D - 0.5, -D + 0.1, 0, 2.4, -1.5, 1.5, r, col)
    g.tube((-3.2, 2.27, 0), (-3.2, 2.0, 0), 0.008, BLACK, seg=4)
    g.blob(-3.2, 1.96, 0, 0.05, 0.06, 0.05, (1, 0.8, 0.45), seg=8, rings=5)
    P.make('beci', r, col)
    return [r]


def officina():
    r, col, P, g = nuovo('officina-villa', 3)
    D, W, H = 5.2, 1.8, 2.6
    scatola(g, r, col, D, W, H, 2.5, 2.2, (0.56, 0.56, 0.53), (0.66, 0.66, 0.62), (0.24, (0.44, 0.44, 0.42)))
    slab(P, [(0.35, H + 0.28, -W - 0.2), (0.35, H + 0.28, W + 0.2), (-D - 0.2, H + 0.02, W + 0.2), (-D - 0.2, H + 0.02, -W - 0.2)], 0.04, (0.5, 0.36, 0.28))
    for k in range(17):
        z = -W - 0.15 + k * (2 * W + 0.3) / 16
        g.tube((0.35, H + 0.29, z), (-D - 0.2, H + 0.03, z), 0.03, (0.46, 0.32, 0.25) if k % 2 else (0.55, 0.4, 0.31), seg=5)
    gcol('col_tetto', -D, 0.2, H, H + 0.2, -W, W, r, col)
    # la fossa: il telaio di ferro, il buio, le assi sopra (ci si cammina)
    g.box(-3.7, -0.9, 0.028, 0.034, -0.4, 0.4, (0.06, 0.06, 0.06))
    for a, b, c, d in ((-3.76, -0.84, -0.46, -0.4), (-3.76, -0.84, 0.4, 0.46), (-3.76, -3.7, -0.4, 0.4), (-0.9, -0.84, -0.4, 0.4)):
        g.box(a, b, 0.03, 0.045, c, d, RUST)
    for k in range(9):
        if k not in (3, 4):
            g.box(-3.66 + k * 0.31, -3.4 + k * 0.31, 0.034, 0.05, -0.43, 0.43, WOOD_L if k % 2 else WOOD)
    rnd = random.Random(4)
    for k in range(7):  # le macchie d'olio
        x, z = rnd.uniform(-4.6, -0.5), rnd.choice((-1, 1)) * rnd.uniform(0.6, 1.3)
        g.tube((x, 0.03, z), (x, 0.032, z), rnd.uniform(0.08, 0.2), (0.12, 0.11, 0.1), seg=9)
    # la pannellata degli attrezzi sul muro -z
    g.box(-3.6, -1.6, 1.15, 1.95, -W + 0.19, -W + 0.21, (0.3, 0.42, 0.36))
    for k in range(9):
        x = -3.45 + k * 0.21
        L = 0.16 + 0.05 * (k % 4)
        g.box(x - 0.012, x + 0.012, 1.85 - L, 1.85, -W + 0.21, -W + 0.225, METAL)
        vk.ring(g, (x, 1.85 - L, -W + 0.218), 0.026, 0.008, METAL, 'z', 8, 4)
    g.tube((-2.4, H - 0.05, -0.25), (-2.4, H - 0.05, 0.25), 0.025, WHITE, seg=6)
    # l'insegna fatta a mano: una chiave e una ruota
    g.box(0.0, 0.04, 2.24, 2.56, -0.9, 0.9, (0.82, 0.74, 0.42))
    vk.ring(g, (0.06, 2.4, -0.6), 0.1, 0.03, BLACK, 'x', 12, 5)
    g.box(0.04, 0.06, 2.37, 2.43, -0.3, 0.45, BLACK)
    vk.ring(g, (0.055, 2.4, 0.53), 0.075, 0.025, BLACK, 'x', 8, 4)
    P.make('officina', r, col)
    return [r]


def anta():
    out = []
    # la basculante: perno in alto, pende
    r, col, P, g = nuovo('anta-annesso-garage', 4)
    g.box(-0.05, 0.0, -2.12, 0.0, -1.24, 1.24, (0.2, 0.3, 0.26))
    for k in range(12):
        g.box(0.0, 0.012, -2.1, -0.02, -1.2 + k * 0.2, -1.04 + k * 0.2, (0.24, 0.35, 0.3))
    g.tube((0.05, -1.15, -0.15), (0.05, -1.15, 0.15), 0.014, METAL, seg=5)
    P.make('anta', r, col)
    out.append(r)
    r, col, P, g = nuovo('anta-annesso-beci', 5, 3.0)
    for k in range(6):
        g.box(-0.06, 0.0, 0.05, 2.04 - 0.05 * abs(k - 2.5), -1.1 + k * 0.183 + 0.004, -1.1 + (k + 1) * 0.183 - 0.004, WOOD if k % 2 else WOOD_D)
    for y in (0.4, 1.6):
        g.box(0.0, 0.015, y, y + 0.07, -1.02, 0.0, IRON)
    K.padlock(g, (0.04, 1.02, -0.98))
    P.make('anta', r, col)
    out.append(r)
    r, col, P, g = nuovo('anta-annesso-officina', 6, 6.0)
    for k in range(18):
        g.box(-0.04, 0.0 if k % 2 else -0.012, -2.18 + k * 0.121, -2.18 + (k + 1) * 0.121 - 0.006, -1.24, 1.24, (0.42, 0.46, 0.5) if k % 2 else (0.36, 0.4, 0.44))
    g.box(-0.05, 0.02, -2.2, -2.12, -1.24, 1.24, IRON)
    P.make('anta', r, col)
    out.append(r)
    return out


MURO = (0.6, 0.3, 0.21)


def pezzo_muro(g, z0, z1, H, rnd):
    g.box(-0.13, 0.13, -0.6, 0.45, z0, z1, CONC)
    g.box(-0.1, 0.1, 0.45, H - 0.1, z0, z1, MURO)
    y = 0.6
    while y < H - 0.12:
        for x0, x1 in ((-0.105, -0.1), (0.1, 0.105)):
            g.box(x0, x1, y, y + 0.018, z0, z1, (0.68, 0.48, 0.38))
        y += 0.17
    g.box(-0.16, 0.16, H - 0.1, H, z0, z1, CONC)
    z = z0 + 0.04
    while z < z1 - 0.02:  # i cocci
        c = rnd.choice(((0.24, 0.45, 0.26), (0.5, 0.62, 0.6), (0.4, 0.26, 0.1)))
        g.tube((rnd.uniform(-0.09, 0.09), H - 0.01, z), (rnd.uniform(-0.1, 0.1), H + rnd.uniform(0.06, 0.14), z + rnd.uniform(-0.02, 0.02)), 0.028, c, r1=0.003, seg=3)
        z += rnd.uniform(0.05, 0.1)


def muro():
    r, col, P, g = nuovo('muro-cinta', 7)
    rnd = random.Random(12)
    pezzo_muro(g, -1.0, 1.0, 2.4, rnd)
    g.box(-0.19, 0.19, -0.6, 2.5, -1.17, -0.83, BRICK)
    g.box(-0.23, 0.23, 2.5, 2.58, -1.21, -0.79, CONC)
    gcol('col_muro', -0.13, 0.13, -0.5, 2.5, -1.0, 1.0, r, col)
    P.make('muro', r, col)
    return [r]


def cancello():
    out = []
    for i, v in enumerate(('chiuso', 'aperto')):
        r, col, P, g = nuovo('cancello-ferro-' + v, 8, i * 4.0)
        for s in (-1, 1):
            zc = s * 1.8
            g.box(-0.2, 0.2, -0.5, 2.5, zc - 0.2, zc + 0.2, BRICK)
            g.box(-0.25, 0.25, 2.5, 2.6, zc - 0.25, zc + 0.25, CONC)
            g.blob(0, 2.72, zc, 0.15, 0.15, 0.15, WHITE, seg=10, rings=6)
            gcol(f'col_pilastro{s}', -0.2, 0.2, 0, 2.6, zc - 0.2, zc + 0.2, r, col)
            # l'anta: chiusa verso il centro, aperta verso il cortile (-x)
            def q(u, x, y):
                return (x, y, s * (1.58 - u)) if v == 'chiuso' else (-u, y, s * 1.58 + x)
            def pan(u0, u1, y0, y1, th, c):
                a, b = q(u0, -th, 0), q(u1, th, 0)
                g.box(*sorted((a[0], b[0])), y0, y1, *sorted((a[2], b[2])), c)
            pan(0.02, 1.55, 0.12, 1.75, 0.015, (0.09, 0.1, 0.11))
            for y in (0.1, 0.92, 1.72):
                pan(0.0, 1.56, y, y + 0.06, 0.03, BLACK)
            for u in (0.0, 1.5):
                pan(u, u + 0.06, 0.08, 1.95, 0.03, BLACK)
            for k in range(11):  # le lance in cima
                u = 0.1 + k * 0.137
                h = 2.1 + 0.16 * math.sin(k / 10 * math.pi / 2)
                g.tube(q(u, 0, 1.75), q(u, 0, h), 0.014, BLACK, seg=5)
                g.tube(q(u, 0, h), q(u, 0, h + 0.1), 0.026, (0.7, 0.55, 0.2), r1=0.002, seg=5)
            for w in (-0.02, 0.02):  # il riccio d'ottone
                for k in range(10):
                    a, b = k * 0.6, (k + 1) * 0.6
                    p = lambda t: q(0.77 + 0.03 * t * math.cos(t), w, 1.3 + 0.03 * t * math.sin(t))
                    g.tube(p(a), p(b), 0.01, (0.7, 0.55, 0.2), seg=4)
        if v == 'chiuso':
            K.chain(g, (0.05, 1.15, -0.1), (0.05, 1.1, 0.1), 0.02, n=6)
            K.padlock(g, (0.07, 1.02, 0.0))
            gempty('punto_lucchetto', (0.07, 1.05, 0.0), r, col)
        P.make('cancello', r, col)
        out.append(r)
    return out


def ponteggio():
    r, col, P, g = nuovo('ponteggio', 9)
    rnd = random.Random(21)
    x0, x1, z0, z1 = -2.5, 2.5, -1.2, 0.0  # la casa sta a z > 0
    for x in (x0, -0.8, 0.9, x1):
        for z in (z0 + 0.06, z1 - 0.12):
            g.tube((x, 0, z), (x, 4.35, z), 0.03, RUST if rnd.random() < 0.4 else METAL, seg=6)
            g.box(x - 0.1, x + 0.1, 0, 0.03, z - 0.1, z + 0.1, WOOD_D)
            gcol(f'col_palo{round(x * 10)}_{round(z * 10)}', x - 0.04, x + 0.04, 0, 4.3, z - 0.04, z + 0.04, r, col)
        for y in (1.62, 3.2):
            g.tube((x, y, z0), (x, y, z1 - 0.06), 0.025, METAL, seg=5)
    for y in (1.62, 3.2, 3.75, 4.25):
        g.tube((x0 - 0.1, y, z0 + 0.06), (x1 + 0.1, y, z0 + 0.06), 0.025, METAL, seg=5)
    g.tube((x0, 0.1, z0 + 0.03), (-0.8, 3.2, z0 + 0.03), 0.022, RUST, seg=5)
    g.tube((x1, 0.1, z0 + 0.03), (0.9, 3.2, z0 + 0.03), 0.022, RUST, seg=5)
    for y, a, b in ((1.65, x0, 1.3), (3.23, x0, x1)):  # le tavole
        for k in range(5):
            z = z0 + 0.12 + k * 0.215
            c = tinta(rnd, WOOD_L, 0.85, 1.12)
            g.box(a - rnd.uniform(0, 0.15), b + rnd.uniform(0, 0.1), y, y + 0.045, z, z + 0.2, c)
        gcol(f'col_piano{y > 2}', a, b, y - 0.02, y + 0.05, z0 + 0.1, z1, r, col)
    gcol('col_parapetto', x0, x1, 3.27, 4.27, z0, z0 + 0.1, r, col)
    gcol('col_parapetto_s', x0 - 0.05, x0 + 0.05, 3.27, 4.27, z0, z1, r, col)
    for z in (-0.82, -0.42):  # la scala a pioli
        g.tube((x1 + 0.55, 0, z), (x1 + 0.02, 4.1, z), 0.025, WOOD, seg=6)
    for k in range(13):
        y = 0.28 + k * 0.29
        x = x1 + 0.55 - 0.53 * y / 4.1
        g.tube((x, y, -0.82), (x, y, -0.42), 0.017, WOOD_L, seg=5)
    g.tube((-1.6, 3.28, -0.9), (-1.6, 3.55, -0.9), 0.14, (0.3, 0.32, 0.34), r1=0.17, seg=9)  # il secchio della malta
    g.tube((-1.6, 3.5, -0.9), (-1.6, 3.52, -0.9), 0.15, CONC, seg=9)
    P.make('ponteggio', r, col)
    return [r]


def scala():
    r, col, P, g = nuovo('scala-appoggiata', 15)
    for z in (-0.22, 0.22):
        g.tube((0.6, 0, z), (0.02, 2.85, z), 0.028, WOOD, seg=6)
    for k in range(9):
        y = 0.25 + k * 0.29
        x = 0.6 - 0.58 * y / 2.85
        g.tube((x, y, -0.22), (x, y, 0.22), 0.018, WOOD_L if k % 3 else WOOD_D, seg=5)
    P.make('scala', r, col)
    return [r]


def gazebo():
    r, col, P, g = nuovo('gazebo', 10)
    R = 1.35
    pt = lambda k, q=R: (q * math.cos(math.pi * k / 3), q * math.sin(math.pi * k / 3))
    W_, G_ = (0.86, 0.85, 0.8), (0.24, 0.4, 0.3)
    g.tube((0, -0.3, 0), (0, 0.12, 0), R + 0.12, CONC, seg=6)
    for k in range(6):
        (xa, za), (xb, zb) = pt(k), pt(k + 1)
        g.tube((xa, 0.1, za), (xa, 2.2, za), 0.05, W_, seg=6)
        gcol(f'col_palo{k}', xa - 0.05, xa + 0.05, 0, 2.2, za - 0.05, za + 0.05, r, col)
        for y in (2.2,):
            g.tube((xa, y, za), (xb, y, zb), 0.045, G_, seg=5)
        if k == 0 or k == 5:
            continue
        for y in (0.3, 0.85):
            g.tube((xa, y, za), (xb, y, zb), 0.03, G_, seg=5)
        for j in range(5):  # la croce di listelli
            t, u = j / 5, (j + 1) / 5
            L = lambda t, y: (xa + (xb - xa) * t, y, za + (zb - za) * t)
            g.tube(L(t, 0.3), L(u, 0.85), 0.012, W_, seg=4)
            g.tube(L(u, 0.3), L(t, 0.85), 0.012, W_, seg=4)
        c, s = (xa + xb) / 2 * 0.86, (za + zb) / 2 * 0.86
        an = math.atan2(-(zb - za), xb - xa)
        g.cbox(c, 0.5, s, 1.1, 0.04, 0.3, WOOD_L, rot=(0, an, 0))
        cols_box(f'col_lato{k}', ((xa + xb) / 2 * 0.93, 0.48, (za + zb) / 2 * 0.93), (1.3, 0.75, 0.3), r, col, ry=an)
    for k in range(6):
        (xa, za), (xb, zb) = pt(k, R + 0.3), pt(k + 1, R + 0.3)
        slab(P, [(xa, 2.2, za), (xb, 2.2, zb), (0.001, 3.0, 0.001), (0, 3.0, 0)], 0.04, G_ if k % 2 else (0.28, 0.45, 0.34))
    g.tube((0, 2.98, 0), (0, 3.25, 0), 0.05, W_, r1=0.01, seg=6)
    g.tube((0, 0.1, 0), (0, 0.72, 0), 0.05, WOOD_D, seg=6)
    g.tube((0, 0.72, 0), (0, 0.76, 0), 0.4, WOOD_L, seg=14)
    gcol('col_tavolo', -0.3, 0.3, 0, 0.76, -0.3, 0.3, r, col)
    P.make('gazebo', r, col)
    return [r]


# ---------------------------------------------------------------- la roba da rubare (guarda +z)
def generatore():
    r, col, P, g = nuovo('bottino-generatore', 11)
    red = (0.62, 0.14, 0.1)
    for x in (-0.33, 0.33):
        for y in (0.018, 0.5):
            g.tube((x, y, -0.24), (x, y, 0.24), 0.018, BLACK, seg=6)
        for z in (-0.24, 0.24):
            g.tube((x, 0.0, z), (x, 0.5, z), 0.018, BLACK, seg=6)
    for y in (0.018, 0.5):
        for z in (-0.24, 0.24):
            g.tube((-0.33, y, z), (0.33, y, z), 0.018, BLACK, seg=6)
    g.box(-0.27, 0.12, 0.36, 0.52, -0.2, 0.2, red)
    g.tube((-0.08, 0.52, 0), (-0.08, 0.55, 0), 0.045, BLACK, seg=9)
    g.tube((-0.28, 0.22, 0), (-0.02, 0.22, 0), 0.14, (0.42, 0.43, 0.45), seg=12)
    for k in range(5):
        g.tube((0.0 + k * 0.035, 0.22, 0), (0.018 + k * 0.035, 0.22, 0), 0.15, (0.55, 0.56, 0.58), seg=12)
    g.tube((0.2, 0.22, 0), (0.27, 0.22, 0), 0.13, red, seg=12)
    g.box(-0.24, 0.2, 0.07, 0.1, -0.15, 0.15, BLACK)
    g.box(0.02, 0.3, 0.3, 0.46, 0.2, 0.235, (0.2, 0.21, 0.22))
    for x in (0.09, 0.2):
        g.tube((x, 0.37, 0.235), (x, 0.37, 0.243), 0.032, WHITE, seg=9)
    g.tube((-0.18, 0.4, 0.0), (-0.18, 0.4, 0.26), 0.012, METAL, seg=5)
    g.box(-0.24, -0.12, 0.38, 0.42, 0.25, 0.27, BLACK)
    P.make('generatore', r, col)
    return [r]


def motore_auto():
    r, col, P, g = nuovo('bottino-motoreAuto', 12)
    A, D_ = (0.5, 0.5, 0.49), (0.33, 0.32, 0.3)
    # il pancale
    for z in (-0.2, 0.0, 0.2):
        g.box(-0.42, 0.42, 0.06, 0.085, z - 0.07, z + 0.07, WOOD_L)
    for x in (-0.36, 0.36):
        g.box(x - 0.04, x + 0.04, 0, 0.06, -0.27, 0.27, WOOD)
    g.box(-0.27, 0.24, 0.13, 0.4, -0.14, 0.14, A)
    g.box(-0.25, 0.22, 0.085, 0.14, -0.11, 0.11, D_)
    g.box(-0.26, 0.23, 0.4, 0.5, -0.12, 0.12, (0.58, 0.58, 0.57))
    g.box(-0.24, 0.21, 0.5, 0.56, -0.09, 0.09, (0.2, 0.24, 0.32))
    for k in range(4):
        x = -0.18 + k * 0.12
        g.tube((x, 0.45, 0.12), (x, 0.42, 0.2), 0.022, RUST, seg=6)
        g.tube((x, 0.48, -0.12), (x, 0.54, -0.17), 0.012, WHITE, seg=5)
        g.tube((x, 0.54, -0.17), (-0.02, 0.6, -0.2), 0.007, BLACK, seg=4)
    g.tube((-0.22, 0.4, 0.21), (0.22, 0.4, 0.21), 0.03, RUST, seg=6)
    g.tube((0.24, 0.26, 0), (0.3, 0.26, 0), 0.15, D_, seg=14)
    g.tube((-0.27, 0.2, 0), (-0.32, 0.2, 0), 0.08, D_, seg=12)
    g.tube((-0.27, 0.42, 0.04), (-0.32, 0.42, 0.04), 0.06, A, seg=10)
    for a, b in (((-0.3, 0.28, 0.0), (-0.3, 0.48, 0.04)), ((-0.3, 0.13, 0.05), (-0.3, 0.38, 0.1))):
        g.tube(a, b, 0.01, BLACK, seg=4)
    g.tube((0.02, 0.56, 0), (0.02, 0.66, 0), 0.05, (0.62, 0.6, 0.5), seg=9)
    g.tube((0.02, 0.66, 0), (0.02, 0.72, 0), 0.12, BLACK, seg=12)
    P.make('motore', r, col)
    return [r]


def batteria():
    r, col, P, g = nuovo('bottino-batteria', 13)
    g.box(-0.12, 0.12, 0, 0.15, -0.085, 0.085, BLACK)
    g.box(-0.124, 0.124, 0.15, 0.175, -0.089, 0.089, (0.16, 0.17, 0.2))
    for k in range(6):
        g.tube((-0.095 + k * 0.038, 0.175, 0.035), (-0.095 + k * 0.038, 0.185, 0.035), 0.013, (0.75, 0.62, 0.15), seg=7)
    for x, c in ((-0.09, (0.7, 0.12, 0.1)), (0.09, (0.15, 0.25, 0.5))):
        g.tube((x, 0.175, -0.045), (x, 0.205, -0.045), 0.014, (0.6, 0.6, 0.62), seg=7)
        g.tube((x, 0.176, -0.045), (x, 0.184, -0.045), 0.023, c, seg=8)
    g.box(-0.085, 0.085, 0.035, 0.12, 0.085, 0.088, (0.8, 0.72, 0.3))
    g.box(-0.06, 0.06, 0.08, 0.1, 0.088, 0.09, (0.6, 0.12, 0.1))
    P.make('batteria', r, col)
    return [r]


def vino():
    r, col, P, g = nuovo('bottino-vinoBuono', 14)
    for y in (0.02, 0.11):
        for z in (-0.13, 0.12):
            g.box(-0.2, 0.2, y, y + 0.07, z, z + 0.012, WOOD_L)
        for x in (-0.2, 0.188):
            g.box(x, x + 0.012, y, y + 0.07, -0.13, 0.13, WOOD_L)
    g.box(-0.2, 0.2, 0, 0.015, -0.13, 0.13, WOOD)
    for x in (-0.19, 0.175):
        for z in (-0.118, 0.105):
            g.box(x, x + 0.018, 0, 0.19, z, z + 0.018, WOOD_D)
    rnd = random.Random(6)
    for i in range(4):
        for j in range(2):
            x, z = -0.135 + i * 0.09, -0.055 + j * 0.11
            c = rnd.choice(((0.12, 0.2, 0.1), (0.2, 0.13, 0.06), (0.1, 0.17, 0.11)))
            g.tube((x, 0.015, z), (x, 0.19, z), 0.036, c, seg=9)
            g.tube((x, 0.19, z), (x, 0.235, z), 0.036, c, r1=0.014, seg=9)
            g.tube((x, 0.235, z), (x, 0.3, z), 0.014, c, seg=7)
            g.tube((x, 0.275, z), (x, 0.31, z), 0.017, (0.5, 0.1, 0.12), seg=7)
    P.make('vino', r, col)
    return [r]


ASSETS = {'garage-villa': garage, 'beci': beci, 'officina-villa': officina, 'anta-annesso': anta, 'muro-cinta': muro,
          'cancello-ferro': cancello, 'ponteggio': ponteggio, 'gazebo': gazebo, 'scala-appoggiata': scala, 'bottino-generatore': generatore,
          'bottino-motoreAuto': motore_auto, 'bottino-batteria': batteria, 'bottino-vinoBuono': vino}
