# Le cantine delle villette, da mettere sotto una casa di case.py (stessa origine: a terra, al centro della casa). Hanno
# tutte allo stesso posto la finestrella sul retro con le cassette sotto, la botola con la scala a pioli e il pavimento
# a -2; cambia quanto sono grandi e di cosa sono fatte (RECT, uguale a CELLARS in world/apartments/villa.ts).
#   cantina-terra        3,4 × 3,9: pietra e terra battuta, sotto la stanza dietro a -z
#   cantina-volta        3,4 × 8,3: la cantina del vino, volta di mattoni e nicchie, sotto tutto il dietro della casa
#   cantina-distilleria  7,4 × 3,9: due stanze di cemento, quella davanti per l'alambicco
import math, random, builtins
from mathutils import Matrix
from arsenale import G, gempty
from vk import gcol, cols_box, wall, split_wall
import vk
import casa as C
fk = builtins.fk
CANT, FL, T, DX = C.CANT, C.FL, C.T, C.DX
TOP = FL - 0.15
RECT = {'terra': (-3.7, -0.3, -4.7, -0.8), 'volta': (-3.7, -0.3, -4.7, 3.6), 'distilleria': (-3.7, 3.7, -4.7, -0.8)}
GAP = (-2.7, -1.7)  # fra la finestrella e la botola il soffitto è piatto
BR = (0.58, 0.3, 0.2)


def mattoni(rnd, c=BR, v=0.1):
    k = rnd.uniform(1 - v, 1 + v)
    return tuple(a * k for a in c)


def cantina(tipo):
    r, col = fk.root('cantina-' + tipo)
    P = fk.Part(1100)
    g = G(P)
    rnd = random.Random(1100)
    x0, x1, z0, z1 = RECT[tipo]
    faccia = {'terra': C.STONE_D, 'volta': (0.5, 0.28, 0.19), 'distilleria': (0.5, 0.5, 0.47)}[tipo]
    fuori = C.CONC if tipo == 'distilleria' else C.STONE
    # i muri sotto terra e la loro faccia dentro (un centimetro più in qua dei muri di casa)
    wall(g, 'x', -DX, x0, z0 - T, z1 + T, CANT, 0.0, [], fuori)
    gcol('col_cantina_dietro', -DX, x0, CANT, 0.0, z0, z1, r, col)
    wall(g, 'x', x1, x1 + T, z0 - T, z1 + T, CANT, TOP, [], fuori, r=r, col=col, name='cantina_davanti')
    wall(g, 'z', z0 - T, z0, x0, x1, CANT, TOP, [], fuori, r=r, col=col, name='cantina_s')
    wall(g, 'z', z1, z1 + T, x0, x1, CANT, TOP, [], fuori, r=r, col=col, name='cantina_d')
    for a, b, s0, s1 in split_wall(z0, z1, CANT, TOP, [C.WIN_C]):
        g.box(x0, x0 + 0.012, s0, s1, a, b, faccia)
    g.box(x1 - 0.012, x1, CANT, TOP, z0, z1, faccia)
    for a, b in ((z0, z0 + 0.012), (z1 - 0.012, z1)):
        g.box(x0, x1, CANT, TOP, a, b, faccia)
    terra = {'terra': C.DIRT, 'volta': (0.42, 0.27, 0.2), 'distilleria': (0.46, 0.45, 0.42)}[tipo]
    g.box(x0, x1, CANT - 0.15, CANT, z0, z1, terra)
    gcol('col_cantina_terra', x0, x1, CANT - 0.15, CANT, z0, z1, r, col)
    # il soffitto: le assi del pavimento di casa viste da sotto, coi travetti
    vk.floor_with_holes(g, x0, x1, z0, z1, TOP - 0.02, TOP - 0.004, [C.BOT], (0.4, 0.27, 0.17))
    for z in [z0 + 0.35 + k * 0.62 for k in range(int((z1 - z0) / 0.62) + 1)]:
        if z < z1 - 0.1 and not (C.BOT[2] - 0.06 < z < C.BOT[3] + 0.06):
            g.box(x0, x1, TOP - 0.14, TOP - 0.02, z - 0.05, z + 0.05, C.WOOD_D)
    if tipo == 'terra':
        for i in range(60):  # le pietre
            y, h, w = rnd.uniform(CANT + 0.05, 0.1), rnd.uniform(0.1, 0.2), rnd.uniform(0.18, 0.38)
            c = tuple(a * rnd.uniform(0.75, 1.15) for a in C.STONE)
            z, x = rnd.uniform(z0, z1 - w), rnd.uniform(x0, x1 - w)
            k = i % 4
            if k == 0 and not (z < C.WIN_C[1] + 0.1 and z + w > C.WIN_C[0] - 0.1):
                g.box(x0, x0 + 0.03, y, y + h, z, z + w, c)
            elif k == 1:
                g.box(x1 - 0.03, x1, y, y + h, z, z + w, c)
            elif k == 2:
                g.box(x, x + w, y, y + h, z0, z0 + 0.03, c)
            elif k == 3:
                g.box(x, x + w, y, y + h, z1 - 0.03, z1, c)
        for x, z in ((-0.75, -0.95), (-0.75, -4.55)):  # i puntelli
            g.tube((x, CANT, z), (x, TOP - 0.14, z), 0.07, C.WOOD, seg=7)
    if tipo == 'volta':
        cx, a, b, y0 = (x0 + x1) / 2, (x1 - x0) / 2, 1.22, -0.85
        n = 14
        pt = lambda t: (cx - a * math.cos(math.pi * t / n), y0 + b * math.sin(math.pi * t / n))
        for za, zb in ((z0, GAP[0]), (GAP[1], z1)):
            m = max(3, round((zb - za) / 0.33))
            for i in range(n):
                p, q = pt(i), pt(i + 1)
                L, an = math.hypot(q[0] - p[0], q[1] - p[1]), math.atan2(q[1] - p[1], q[0] - p[0])
                M = Matrix.Translation(((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, 0)) @ Matrix.Rotation(an, 4, 'Z')
                for k in range(m):  # i corsi, sfalsati
                    u, w = za + (zb - za) * k / m, za + (zb - za) * (k + 1) / m
                    g.sub(M).box(-L / 2 - 0.01, L / 2 + 0.01, 0.0, 0.07, u, w, mattoni(rnd, BR, 0.16 if (i + k) % 2 else 0.08))
                if i in (0, 1, n - 2, n - 1):  # in basso, ai lati, la testa ci sbatte
                    cols_box(f'col_volta{round(za * 10)}_{i}', ((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (za + zb) / 2), (L, 0.06, zb - za), r, col, rz=an)
            for zz in (za, zb):  # l'arco in vista, e il muro sopra fino al soffitto
                if zz in GAP:
                    s = 1 if zz == GAP[0] else -1
                    for i in range(n):
                        p, q = pt(i), pt(i + 1)
                        g.box(min(p[0], q[0]), max(p[0], q[0]), min(p[1], q[1]), TOP - 0.02, *sorted((zz, zz - s * 0.06)), mattoni(rnd, (0.5, 0.28, 0.19)))
        # le nicchie delle bottiglie sul muro di fondo
        for k in range(2):
            x = cx - 0.62 + k * 1.24
            g.box(x - 0.42, x + 0.42, CANT + 0.55, CANT + 1.3, z1 - 0.02, z1 - 0.014, (0.12, 0.08, 0.07))
            for j in range(3):
                g.box(x - 0.42, x + 0.42, CANT + 0.55 + j * 0.25, CANT + 0.57 + j * 0.25, z1 - 0.12, z1, C.WOOD)
                for i in range(6):
                    g.tube((x - 0.34 + i * 0.136, CANT + 0.62 + j * 0.25, z1 - 0.13), (x - 0.34 + i * 0.136, CANT + 0.62 + j * 0.25, z1 - 0.02), 0.045,
                           (0.1, 0.18, 0.1) if (i + j) % 3 else (0.25, 0.1, 0.08), seg=7)
            for s in (-1, 1):
                g.box(x + s * 0.45 - 0.04, x + s * 0.45 + 0.04, CANT + 0.5, CANT + 1.36, z1 - 0.13, z1, mattoni(rnd))
        for i in range(int((z1 - z0) / 0.4)):  # il pavimento di mattoni a corsi
            g.box(x0, x1, CANT, CANT + 0.004, z0 + i * 0.4, z0 + i * 0.4 + 0.015, (0.28, 0.18, 0.14))
    if tipo == 'distilleria':
        xm, a, b = 0.0, -3.1, -1.9  # il muro in mezzo, col passaggio
        wall(g, 'x', xm - 0.1, xm + 0.1, z0, z1, CANT, TOP - 0.02, [(a, b, CANT, CANT + 2.0)], (0.56, 0.55, 0.5), r=r, col=col, name='cantina_mezzo')
        for z in (a, b):
            g.box(xm - 0.13, xm + 0.13, CANT, CANT + 2.06, z - 0.05, z + 0.05, C.WOOD_D)
        g.box(xm - 0.13, xm + 0.13, CANT + 2.0, CANT + 2.08, a, b, C.WOOD_D)
        for u, w in ((x0, xm - 0.1), (xm + 0.1, x1)):  # la calce verde fino a mezza altezza, sbeccata
            for z, s in ((z0 + 0.012, 1), (z1 - 0.012, -1)):
                g.box(u, w, CANT, CANT + 1.1, *sorted((z, z + s * 0.006)), (0.4, 0.5, 0.42))
        for i in range(14):
            x, z = rnd.uniform(x0 + 0.2, x1 - 0.5), rnd.choice((z0 + 0.018, z1 - 0.022))
            g.box(x, x + rnd.uniform(0.1, 0.3), CANT + rnd.uniform(0.1, 0.9), CANT + rnd.uniform(0.95, 1.12), z, z + 0.004, (0.5, 0.5, 0.47))
        for x in (0.9, 1.9, 2.9):
            g.box(x, x + 0.012, CANT, CANT + 0.003, z0, z1, (0.33, 0.32, 0.3))
        g.tube((3.4, CANT + 1.75, z0 + 0.1), (3.4, CANT + 1.75, z1 - 0.1), 0.03, C.RUST, seg=6)  # il tubo dell'acqua
        g.tube((3.4, CANT + 1.75, -1.2), (3.4, CANT + 0.7, -1.2), 0.03, C.RUST, seg=6)
        g.box(3.3, 3.42, CANT + 0.66, CANT + 0.74, -1.24, -1.16, (0.6, 0.5, 0.25))
    # ---- la scala a pioli sotto la botola
    B = C.BOT
    lx = (B[0] + B[1]) / 2 + 0.25
    for zz in (B[2] + 0.15, B[3] - 0.15):
        g.tube((lx + 0.35, CANT, zz), (lx - 0.05, FL - 0.05, zz), 0.03, C.WOOD, seg=5)
    for k in range(8):
        t = (k + 0.5) / 8
        x, y = lx + 0.35 - 0.4 * t, CANT + (FL - 0.05 - CANT) * t
        g.tube((x, y, B[2] + 0.15), (x, y, B[3] - 0.15), 0.018, C.WOOD_L, seg=4)
    cols_box('col_scala_cantina', (lx + 0.15, (CANT + FL) / 2, (B[2] + B[3]) / 2), (0.15, FL - CANT + 0.1, 0.6), r, col, rz=math.atan2(0.4, FL - CANT))
    # ---- le cassette a gradoni sotto la finestrella
    zc = (C.WIN_C[0] + C.WIN_C[1]) / 2
    for k, (a, b, y) in enumerate(((x0, x0 + 0.5, -0.4), (x0 + 0.5, x0 + 0.95, -1.0), (x0 + 0.95, x0 + 1.4, -1.55))):
        g.box(a, b, CANT, y, zc - 0.35, zc + 0.35, C.WOOD_L if k % 2 else C.WOOD)
        for yy in range(int((y - CANT) / 0.3)):
            g.box(b, b + 0.005, CANT + yy * 0.3 + 0.1, CANT + yy * 0.3 + 0.14, zc - 0.33, zc + 0.33, C.WOOD_D)
        gcol(f'col_cassette{k + 1}', a, b, CANT, y, zc - 0.35, zc + 0.35, r, col)
    # ---- le lampadine nude
    W = fk.Part(1106)
    for x, z in {'terra': [(-2.0, -3.5)], 'volta': [(-2.0, -3.6), (-2.0, 1.4)], 'distilleria': [(-2.0, -3.5), (1.9, -2.7)]}[tipo]:
        y = TOP - (0.3 if tipo == 'volta' else 0.12)
        g.tube((x, y, z), (x, y - 0.22, z), 0.006, C.IRON, seg=3)
        G(W).blob(x, y - 0.26, z, 0.04, 0.05, 0.04, (1.0, 0.82, 0.5), seg=8, rings=5)
    W.make('luce_cantina', r, col)
    P.make('cantina', r, col)
    return [r]


ASSETS = {'cantina-' + t: (lambda t=t: cantina(t)) for t in RECT}
