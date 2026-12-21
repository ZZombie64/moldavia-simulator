# La casa con la soffitta abitata (docs/mappa/villette/README.md, n. 2) e la serra dell'orto. Si lancia da casa.py:
# casa.run(cartella blender/, ['casa-soffitta', 'serra']).
#   casa-soffitta      la casetta di casa.py (stessa impronta 10 × 8, stesse stanze di sotto, stessa cantina) col tetto di
#                      lamiera più ripido e la soffitta alta: nella stanza dietro a +z una scala di legno a 40° (dal piede
#                      a x -2,9 alla cima a x 0,3, z 3,7…4,7) sale a 3,3. Di sopra: il pianerottolo con l'abbaino sul
#                      retro (z 1,3…2,7), la camera dei genitori a -z (porta a x -1…-0,1), quella dei figli davanti
#                      (x > 1,4, porta a z 0,5…1,4). La grondaia scende sull'angolo dietro a +z.
#                      Punti in più: soffitta (la cima della scala), abbaino, grondaia.
#   serra              2,6 (z) × 1,8 (x), il telaio di legno coi vetri rotti e la plastica, i pomodori dentro
import math, random, builtins
from mathutils import Matrix
from arsenale import G, gempty
import vk
from vk import gcol, cols_box, slab
import casa as C
fk = builtins.fk

SEAM = (0.55, 0.55, 0.55)
IW = (0.86, 0.84, 0.76)
PLASTIC = (0.72, 0.78, 0.76)


def di_sopra(g, gm, r, col, ttop, ridge, pitch):
    """la scala, i tramezzi e il pianerottolo della soffitta, l'abbaino"""
    FL, CEIL, DX, DZ, T = C.FL, C.CEIL, C.DX, C.DZ, C.T
    x0, x1, z0, z1 = C.SCALA
    a = math.atan2(CEIL - FL, x1 - x0)
    L = math.hypot(x1 - x0, CEIL - FL)
    n = 14
    for k in range(n):  # gradini e alzate
        x = x0 + (x1 - x0) * k / n
        y = FL + (CEIL - FL) * (k + 1) / n
        g.box(x - 0.03, x + (x1 - x0) / n + 0.01, y - 0.04, y, z0 + 0.03, z1, C.WOOD_L if k % 5 else C.WOOD)
        g.box(x, x + 0.02, y - (CEIL - FL) / n, y - 0.04, z0 + 0.05, z1, C.WOOD_D)
        # sotto è chiusa di assi: niente posto dove incastrarsi
        g.box(x, x + (x1 - x0) / n - 0.008, FL, y - 0.04, z0 + 0.03, z0 + 0.06, C.WOOD)
    # l'urto è liscio: la faccia di sopra va dal piede alla cima
    cols_box('col_scala', ((x0 + x1) / 2 + math.sin(a) * 0.05, (FL + CEIL) / 2 - math.cos(a) * 0.05, (z0 + z1) / 2),
             (L, 0.1, z1 - z0), r, col, rz=a)
    for k in range(1, 6):
        xa, xb = x0 + (x1 - x0) * k / 6, x0 + (x1 - x0) * (k + 1) / 6
        gcol(f'col_sottoscala{k}', xa, xb, FL, FL + (CEIL - FL) * k / 6 - 0.12, z0 + 0.03, z1, r, col)
    # il corrimano della scala, e la ringhiera attorno al buco
    g.tube((x0, FL + 0.9, z0 + 0.04), (x1, CEIL + 0.9, z0 + 0.04), 0.03, C.WOOD, seg=6)
    for k in range(5):
        x = x0 + (x1 - x0) * k / 4
        y = FL + (CEIL - FL) * k / 4
        g.tube((x, y, z0 + 0.04), (x, y + 0.9, z0 + 0.04), 0.022, C.WOOD_D, seg=5)
    for za, zb, xa, xb in ((z0 - 0.05, z0 - 0.01, x0, x1), (z0, z1, x0 - 0.05, x0 - 0.01)):
        g.box(xa, xb, CEIL + 0.86, CEIL + 0.92, za, zb, C.WOOD)
        g.box(xa, xb, CEIL + 0.42, CEIL + 0.46, za, zb, C.WOOD_D)
    for k in range(9):
        x = x0 + (x1 - x0) * k / 8
        g.box(x - 0.02, x + 0.02, CEIL, CEIL + 0.88, z0 - 0.05, z0 - 0.01, C.WOOD_D)
    gcol('col_ringhiera1', x0, x1, CEIL, CEIL + 0.95, z0 - 0.06, z0, r, col)
    gcol('col_ringhiera2', x0 - 0.06, x0, CEIL, CEIL + 0.95, z0, z1, r, col)
    gempty('punto_soffitta', (x1 + 0.4, CEIL, (z0 + z1) / 2), r, col)

    # le assi del pavimento di sopra, e la calce sui muretti
    for i in range(1, 14):
        xx = -DX + T + i * (2 * DX - 2 * T) / 14
        g.box(xx, xx + 0.008, CEIL, CEIL + 0.003, -DZ + T, z0 - 0.06 if x0 - 0.06 < xx < x1 else DZ - T, (0.4, 0.27, 0.16))
    g.box(DX - T - 0.01, DX - T, CEIL, ttop, -DZ + T, DZ - T, IW)
    for p, q, s0, s1 in vk.split_wall(-DZ + T, DZ - T, CEIL, ttop, [(C.ABB[0] + 0.25, C.ABB[1] - 0.25, CEIL + 0.9, ttop)]):
        g.box(-DX + T, -DX + T + 0.01, s0, s1, p, q, IW)

    # i tramezzi, su fino alle falde: a fette, la cima dentro lo spessore del tetto
    def top(x):
        return ttop + (DX - abs(x)) * math.tan(pitch) - 0.1
    P = 0.05
    liscio = G(g.P)  # senza macchie di colore: le fette non si devono vedere
    liscio.kw = dict(dirt=False, mottle=0.0)
    dx0, dx1, dz0, dz1, dh = -1.0, -0.1, 0.5, 1.4, CEIL + 2.0
    zp, xp = -0.3, 1.4
    m = 37
    for k in range(m):
        xa = -DX + T + (2 * DX - 2 * T) * k / m
        xb = -DX + T + (2 * DX - 2 * T) * (k + 1) / m
        t = top((xa + xb) / 2)
        for p, q, s0, s1 in vk.split_wall(xa, xb, CEIL, t, [(dx0, dx1, CEIL, dh)]):
            liscio.box(p, q, s0, s1, zp - P, zp + P, IW)
            gcol(f'col_genitori{k}_{round(p * 100)}', p, q, s0, s1, zp - P, zp + P, r, col)
    for i, (p, q, s0, s1) in enumerate(vk.split_wall(zp + P, DZ - T, CEIL, top(xp), [(dz0, dz1, CEIL, dh)])):
        g.box(xp - P, xp + P, s0, s1, p, q, IW)
        gcol(f'col_figli{i}', xp - P, xp + P, s0, s1, p, q, r, col)
    for aa in (dx0 - 0.04, dx1):  # stipiti
        g.box(aa, aa + 0.04, CEIL, dh + 0.04, zp - P - 0.01, zp + P + 0.01, C.WOOD_D)
    g.box(dx0 - 0.04, dx1 + 0.04, dh, dh + 0.06, zp - P - 0.01, zp + P + 0.01, C.WOOD_D)
    for aa in (dz0 - 0.04, dz1):
        g.box(xp - P - 0.01, xp + P + 0.01, CEIL, dh + 0.04, aa, aa + 0.04, C.WOOD_D)
    g.box(xp - P - 0.01, xp + P + 0.01, dh, dh + 0.06, dz0 - 0.04, dz1 + 0.04, C.WOOD_D)
    # la canna della stufa passa nel tramezzo dei figli
    g.box(1.1, 1.5, CEIL, top(1.5) + 0.05, 2.0, 2.4, C.BRICK)
    gcol('col_canna', 1.1, 1.5, CEIL, top(1.5), 2.0, 2.4, r, col)

    # ---- l'abbaino, sopra il muro dietro
    b0, b1, h = C.ABB
    yt = ttop + h
    hole = (b0 + 0.25, b1 - 0.25, CEIL + 0.9, ttop + 0.95)
    for i, (p, q, s0, s1) in enumerate(vk.split_wall(b0, b1, ttop, yt, [hole])):
        gm.box(-DX, -DX + T, s0, s1, p, q, C.N)
        g.box(-DX + T, -DX + T + 0.01, s0, s1, p, q, IW)
        gcol(f'col_abbaino{i}', -DX, -DX + T, s0, s1, p, q, r, col)
    V = fk.Part(1008)
    C.window(g, V, 'x', -DX, *hole, -1, shutters=False)
    V.make('vetro_abbaino', r, col)
    gcol('col_abbaino_vetro', -DX + 0.05, -DX + 0.12, hole[2], hole[3], hole[0], hole[1], r, col)
    xe = -DX + h / math.tan(pitch)  # dove il tetto dell'abbaino incontra la falda
    n = 24
    guance = G(gm.P)
    guance.kw = dict(dirt=False, mottle=0.0)
    guancia_in = G(g.P)
    guancia_in.kw = guance.kw
    for za, zb in ((b0, b0 + 0.1), (b1 - 0.1, b1)):  # le guance
        for k in range(n):
            xa = -DX + (xe + DX) * k / n
            xb = -DX + (xe + DX) * (k + 1) / n
            y0 = ttop + ((xa + xb) / 2 + DX) * math.tan(pitch) - 0.08
            guance.box(xa, xb, y0, yt, za, zb, C.N)
            zi = zb if za == b0 else za - 0.01
            guancia_in.box(xa, xb, y0, yt, zi, zi + 0.01, IW)
            if k % 3 == 1:
                gcol(f'col_guancia{round(za * 100)}_{k}', xa - (xb - xa), xb + (xb - xa), y0, yt, za, zb, r, col)
    gempty('punto_abbaino', (-2.9, CEIL, (b0 + b1) / 2), r, col)

    # la grondaia: lungo il bordo dietro e giù per l'angolo a +z
    ye = ttop - C.OVER * math.tan(pitch)
    xg = -DX - C.OVER - 0.07
    g.tube((xg, ye - 0.05, -DZ - 0.5), (xg, ye - 0.09, DZ + 0.4), 0.06, C.METAL, seg=6)
    g.tube((xg, ye - 0.1, DZ + 0.3), (-3.75, ye - 0.6, DZ + 0.09), 0.045, C.METAL, seg=6)
    g.tube((-3.75, ye - 0.6, DZ + 0.09), (-3.75, 0.25, DZ + 0.09), 0.045, C.METAL, seg=6)
    g.tube((-3.75, 0.25, DZ + 0.09), (-3.75, 0.1, DZ + 0.3), 0.045, C.METAL, seg=6)
    for y in (0.7, 1.5, 2.3, 3.1):  # le staffe, per i piedi
        g.box(-3.84, -3.66, y, y + 0.05, DZ, DZ + 0.16, C.RUST)
    gempty('punto_grondaia', (-3.75, 1.2, DZ + 0.1), r, col)


def falda(R, gr, r, col, s, ttop, ridge, pitch):
    """una falda di lamiera aggraffata; dietro (s = -1) col buco dell'abbaino e il suo tetto"""
    DX, DZ, O = C.DX, C.DZ, C.OVER
    t = math.tan(pitch)
    xe = DX + O

    def pezzo(name, xa, xb, za, zb):  # xa più in basso (verso la gronda), xb verso il colmo; positivi
        y = lambda x: ttop + (DX - x) * t
        slab(R, [(s * xa, y(xa), za), (s * xa, y(xa), zb), (s * xb, y(xb), zb), (s * xb, y(xb), za)], 0.12, C.N)
        cols_box(name, (s * (xa + xb) / 2, (y(xa) + y(xb)) / 2 - 0.06, (za + zb) / 2),
                 (math.hypot(xa - xb, y(xb) - y(xa)), 0.12, zb - za), r, col, rz=-s * pitch)
        k = math.ceil(za / 0.55)
        while k * 0.55 <= zb:  # le aggraffature
            gr.tube((s * xa, y(xa) + 0.02, k * 0.55), (s * xb, y(xb) + 0.02, k * 0.55), 0.022, SEAM, seg=4)
            k += 1
    if s > 0:
        return pezzo('col_tettod', xe, 0.0, -DZ - O, DZ + O)
    b0, b1, h = C.ABB
    xi = DX - h / t
    pezzo('col_tettos1', xe, 0.0, -DZ - O, b0)
    pezzo('col_tettos2', xe, 0.0, b1, DZ + O)
    pezzo('col_tettos3', xi, 0.0, b0, b1)
    pezzo('col_tettos4', xe, DX, b0, b1)
    yt = ttop + h
    # il tetto dell'abbaino: una lastra quasi piatta che entra nella falda
    slab(R, [(-DX - 0.25, yt - 0.02, b0 - 0.12), (-DX - 0.25, yt - 0.02, b1 + 0.12), (-xi + 0.2, yt + 0.16, b1 + 0.12),
             (-xi + 0.2, yt + 0.16, b0 - 0.12)], 0.08, C.ND)
    gcol('col_tetto_abbaino', -DX - 0.2, -xi + 0.1, yt - 0.05, yt + 0.08, b0, b1, r, col)


def serra():
    r, col = fk.root('serra')
    P, V = fk.Part(1090), fk.Part(1091)
    g, gv = G(P), G(V)
    rnd = random.Random(1090)
    X, Z, H, K = 0.9, 1.3, 1.25, 1.85
    for z in (-Z, -Z / 3, Z / 3, Z):
        for x in (-X, X):
            g.tube((x, 0, z), (x, H, z), 0.035, C.WOOD, seg=5)
            g.tube((x, H, z), (0, K, z), 0.03, C.WOOD, seg=5)
    for x, y in ((-X, H), (X, H), (0, K), (-X, 0.12), (X, 0.12)):
        g.tube((x, y, -Z), (x, y, Z), 0.03, C.WOOD_D, seg=5)
    for i in range(3):  # i pannelli: vetro o plastica, qualcuno manca
        a, b = -Z + i * 2 * Z / 3 + 0.04, -Z + (i + 1) * 2 * Z / 3 - 0.04
        for sx in (-1, 1):
            if not (sx < 0 and i == 1):
                gg = gv if (i + sx) % 2 else g
                gg.box(sx * X - 0.006, sx * X + 0.006, 0.15, H - 0.05, a, b, C.GLASS if gg is gv else PLASTIC)
            if not (sx > 0 and i == 2):
                slab(P, [(sx * X, H + 0.03, a), (sx * X, H + 0.03, b), (0, K + 0.03, b), (0, K + 0.03, a)], 0.012, PLASTIC)
    g.box(-X, X, 0.15, H, -Z - 0.006, -Z + 0.006, PLASTIC)
    # dentro: la terra smossa e le piante di pomodoro coi bastoni
    g.box(-X + 0.05, X - 0.05, 0.0, 0.12, -Z + 0.05, Z - 0.05, C.DIRT)
    for x in (-0.45, 0.45):
        for k in range(4):
            z = -0.95 + k * 0.6
            h = rnd.uniform(0.7, 1.0)
            g.tube((x, 0.1, z), (x, h + 0.1, z), 0.012, C.WOOD_L, seg=4)
            for j in range(3):
                g.blob(x + rnd.uniform(-0.08, 0.08), 0.3 + j * h * 0.28, z + rnd.uniform(-0.08, 0.08), 0.15, 0.13, 0.15,
                       (0.24, rnd.uniform(0.38, 0.48), 0.16), seg=6, rings=4)
            for j in range(2):
                g.blob(x + rnd.uniform(-0.15, 0.15), rnd.uniform(0.35, 0.75), z + 0.13, 0.04, 0.04, 0.04, (0.8, 0.16, 0.1),
                       seg=6, rings=4)
    P.make('serra', r, col)
    V.make('vetro_serra', r, col)
    gcol('col_serra', -X, X, 0.0, H + 0.2, -Z, Z, r, col)
    return [r]
