# Il guscio del negozio «Видишь туфли — видишь деньги» sul viale: fuori, dentro, aperto (di giorno), chiuso (di notte).
# Coordinate del gioco: origine al centro della pianta (CLOTHES_SHOP in shared), facciata verso −z, chi entra ha il
# bancone a sinistra (+x). Le misure stanno anche in client/src/world/city/clothesShop.ts: se cambiano, in tutti e due.
# Vestiti, scarpe e mobili sono in moda.py; insegna e logo in ../insegna-vestiti/negozio_vestiti.py.
import bpy, math, builtins, random, os
from mathutils import Matrix
import sputnik as S
import moda as M
from moda import (fk, gbox, gcyl, gcol, gtube, text, face_x, loft, soft, rv, shoe, folded, k,
                  BLACK, GOLD, GOLD_D, WOOD, WOOD_D, STEEL, CREAM, VELVET)

W, D = 16.0, 10.0
HW, HD = W / 2, D / 2
H, T, FL, RECESS = 3.6, 0.25, 0.25, 1.2
FZ = -HD + RECESS
DOOR_W, DOOR_H = 1.6, 2.4
WINS, WIN_W, SILL, WIN_H = (-4.4, 4.4), 4.4, FL + 0.5, 2.2
IN = HW - T          # filo dei muri di dentro
BACK = HD - T
FRONT = FZ + T

PLASTER = (0.87, 0.79, 0.6)
PLASTER_D = (0.76, 0.67, 0.49)
MOLD = (0.94, 0.9, 0.8)
STONE = (0.3, 0.27, 0.26)
STONE_L = (0.38, 0.34, 0.32)
STEP = (0.62, 0.6, 0.56)
ROOF = (0.27, 0.26, 0.26)
BRICK = (0.58, 0.3, 0.2)
STRIPE = (0.5, 0.09, 0.12)
WALL = (0.91, 0.85, 0.7)
WALL_D = (0.84, 0.75, 0.56)
TILE_A = (0.87, 0.84, 0.77)
TILE_B = (0.16, 0.14, 0.15)
LAMP = (1, 0.88, 0.62)
IRON = (0.15, 0.15, 0.16)


def south(x, y, z):
    """testo che si legge dalla strada (guarda −z)"""
    return Matrix.Translation((x, y, z)) @ Matrix.Rotation(math.pi, 4, 'Y')


def turned(P, z0, y0, y1, c, x0, x1, side):
    """un pezzo sui fianchi: side −1 ovest, 1 est; x0..x1 = quanto sporge"""
    a, b = sorted((side * (HW + x0), side * (HW + x1)))
    gbox(P, a, b, y0, y1, z0[0], z0[1], c, **k)


def fuori():
    r, col = fk.root('negozio-vestiti-fuori')
    P, F = fk.Part(1), fk.Part(2)
    rnd = random.Random(3)
    # ---- scalini di pietra col bordo consumato ----
    gbox(P, -HW, HW, 0, FL - 0.03, FZ - 0.58, FZ + 0.02, STONE_L, **k)
    n = 10
    for i in range(n):
        x0 = -HW + i * W / n
        gbox(P, x0 + 0.008, x0 + W / n - 0.008, FL - 0.03, FL, FZ - 0.62, FZ + 0.02, STEP, **k)
    gbox(P, -1.5, 1.5, 0, 0.12, FZ - 1.0, FZ - 0.6, STEP, **k)
    gbox(P, -1.52, 1.52, 0.095, 0.122, FZ - 1.03, FZ - 0.97, (0.68, 0.66, 0.62), **k)
    gcol('col_gradino', -HW, HW, 0, FL, FZ - 0.6, FZ, r, col)
    gcol('col_scalino', -1.5, 1.5, 0, 0.12, FZ - 1.0, FZ - 0.6, r, col)
    # ---- i muri; quello che si vede da fuori finisce prima, dentro c'è il rivestimento ----
    d0, d1 = -DOOR_W / 2, DOOR_W / 2
    e = [(w - WIN_W / 2, w + WIN_W / 2) for w in WINS]
    walls = [(-HW, HW, 0, H, HD - T, HD), (-HW, -HW + T, 0, H, FZ, HD), (HW - T, HW, 0, H, FZ, HD),
             (-HW, e[0][0], 0, H, FZ, FRONT), (e[0][1], d0, 0, H, FZ, FRONT), (d1, e[1][0], 0, H, FZ, FRONT), (e[1][1], HW, 0, H, FZ, FRONT),
             (d0, d1, FL + DOOR_H, H, FZ, FRONT)]
    for a, b in e:
        walls += [(a, b, 0, SILL, FZ, FRONT), (a, b, SILL + WIN_H, H, FZ, FRONT)]
    g = 0.05
    for i, (x0, x1, y0, y1, z0, z1) in enumerate(walls):
        sx0, sx1, sz0, sz1 = x0, x1, z0, z1
        if i == 0:
            sz0 += g
        elif i == 1:
            sx1 -= g
        elif i == 2:
            sx0 += g
        else:
            sz1 -= g
        gbox(P, sx0, sx1, y0, y1, sz0, sz1, PLASTER, **k)
        gcol(f'col_muro{i}', x0, x1, y0, y1, z0, z1, r, col)
    gbox(P, -HW - 0.12, HW + 0.12, H, H + 0.14, FZ - 0.05, HD + 0.12, ROOF, **k)
    gcol('col_tetto', -HW, HW, H, H + 0.15, FZ, HD, r, col)
    # ---- zoccolo a lastre di pietra ----
    def plinth(a, b, put):
        c = max(1, round((b - a) / 0.8))
        for i in range(c):
            x0, x1 = a + (b - a) * i / c, a + (b - a) * (i + 1) / c
            put(x0 + 0.006, x1 - 0.006, STONE if i % 2 else STONE_L)
    for a, b in ((-HW - 0.03, d0), (d1, HW + 0.03)):
        plinth(a, b, lambda x0, x1, c: gbox(P, x0, x1, FL, SILL - 0.08, FZ - 0.035, FZ, c, **k))
        gbox(P, a, b, SILL - 0.08, SILL - 0.035, FZ - 0.05, FZ, STONE, **k)
    for s in (-1, 1):
        plinth(FZ, HD, lambda z0, z1, c: turned(P, (z0, z1), 0, 0.62, c, 0, 0.035, s))
        turned(P, (FZ - 0.03, HD + 0.03), 0.62, 0.67, STONE, 0, 0.05, s)
    plinth(-HW, HW, lambda x0, x1, c: gbox(P, x0, x1, 0, 0.62, HD, HD + 0.035, c, **k))
    # ---- lesene scanalate con base e capitello ----
    for x in (-HW + 0.2, -1.5, 1.5, HW - 0.2):
        gbox(P, x - 0.22, x + 0.22, FL, FL + 0.3, FZ - 0.13, FZ, STONE, **k)
        gbox(P, x - 0.17, x + 0.17, FL + 0.3, 3.2, FZ - 0.09, FZ, MOLD, **k)
        for q in (-0.1, 0, 0.1):
            gbox(P, x + q - 0.022, x + q + 0.022, FL + 0.42, 3.06, FZ - 0.112, FZ - 0.09, PLASTER, **k)
        for y, o in ((3.2, 0.2), (3.25, 0.23), (3.3, 0.26)):
            gbox(P, x - o, x + o, y, y + 0.05, FZ - o * 0.6, FZ, MOLD, **k)
        P.blob(x, -(FZ - 0.11), 3.13, 0.07, 0.03, 0.05, GOLD_D, seg=10, rings=5, **k)
    # ---- cornicione coi dentelli, frontone a gradoni con la voluta ----
    for y, o in ((3.36, 0.1), (3.52, 0.2), (3.58, 0.27)):
        gbox(P, -HW - 0.05 - o * 0.4, HW + 0.05 + o * 0.4, y, y + 0.07, FZ - o, FZ + 0.02, MOLD, **k)
    x = -HW + 0.1
    while x < HW - 0.1:
        gbox(P, x, x + 0.11, 3.43, 3.52, FZ - 0.17, FZ, MOLD, **k)
        x += 0.23
    for s in (-1, 1):
        turned(P, (FZ - 0.2, HD + 0.1), H - 0.08, H + 0.14, MOLD, 0, 0.12, s)
        turned(P, (FZ - 0.05, HD + 0.05), H + 0.14, H + 0.5, PLASTER, -0.18, 0.02, s)
        turned(P, (FZ - 0.05, HD + 0.08), H + 0.5, H + 0.58, STONE_L, -0.21, 0.06, s)
    gbox(P, -HW, HW, H + 0.14, H + 0.5, HD - 0.16, HD + 0.02, PLASTER, **k)
    gbox(P, -HW - 0.05, HW + 0.05, H + 0.5, H + 0.58, HD - 0.2, HD + 0.06, STONE_L, **k)
    gbox(P, -HW - 0.02, HW + 0.02, H + 0.05, H + 0.85, FZ - 0.18, FZ + 0.1, PLASTER, **k)
    gbox(P, -HW - 0.06, HW + 0.06, H + 0.85, H + 0.94, FZ - 0.24, FZ + 0.14, MOLD, **k)
    gbox(P, -4.7, 4.7, H + 0.05, H + 1.4, FZ - 0.19, FZ + 0.12, PLASTER, **k)
    gbox(P, -4.8, 4.8, H + 1.4, H + 1.5, FZ - 0.27, FZ + 0.16, MOLD, **k)
    m = 12  # l'arco in cima
    for i in range(m):
        a0, a1 = math.pi * i / m, math.pi * (i + 1) / m
        xa, xb = -1.7 * math.cos(a0), -1.7 * math.cos(a1)
        h = 0.55 * math.sin((a0 + a1) / 2)
        gbox(P, min(xa, xb), max(xa, xb), H + 1.5, H + 1.5 + h, FZ - 0.17, FZ + 0.1, PLASTER, **k)
        gtube(P, (xa, H + 1.5 + 0.57 * math.sin(a0), FZ - 0.14), (xb, H + 1.5 + 0.57 * math.sin(a1), FZ - 0.14), 0.055, MOLD, seg=6, **k)
    text('scritta_anno', '1994', 0.3, r, col, GOLD_D, south(0, H + 1.6, FZ - 0.18), extrude=0.012)
    for s in (-1, 1):  # le palle di pietra sugli angoli
        for x in (4.55, HW - 0.15):
            top = H + (1.5 if x < 5 else 0.94)
            gbox(P, s * x - 0.13, s * x + 0.13, top, top + 0.1, FZ - 0.15, FZ + 0.09, MOLD, **k)
            P.blob(s * x, -(FZ - 0.03), top + 0.22, 0.13, 0.13, 0.13, MOLD, seg=12, rings=8, **k)
    # ---- tende a righe sopra le vetrine ----
    for w in WINS:
        cnt = 16
        aw = WIN_W + 0.3
        for i in range(cnt):
            x0 = w - aw / 2 + aw * i / cnt
            c = STRIPE if i % 2 == 0 else CREAM
            gbox(P, x0, x0 + aw / cnt, 3.03, 3.055, FZ - 1.0, FZ + 0.0, c, rot=(-0.4, 0, 0), **k)
            q = x0 + aw / cnt / 2
            loft(P, [((q, 2.83, FZ - 0.962), (aw / cnt / 2, 0, 0), (0, 0, 0.01)), ((q, 2.72, FZ - 0.965), (aw / cnt / 2, 0, 0), (0, 0, 0.01)),
                     ((q, 2.66, FZ - 0.965), (aw / cnt / 3.2, 0, 0), (0, 0, 0.008))], c, 6)
        for s in (-1, 1):
            gtube(P, (w + s * (aw / 2 - 0.05), 2.84, FZ - 0.94), (w + s * (aw / 2 - 0.05), 2.95, FZ), 0.014, IRON, seg=5, **k)
        gtube(P, (w - aw / 2, 2.84, FZ - 0.95), (w + aw / 2, 2.84, FZ - 0.95), 0.016, IRON, seg=6, **k)
    # ---- la porta: stipiti di legno, sopraluce, lampioncini d'ottone ----
    for s in (-1, 1):
        a, b = sorted((s * DOOR_W / 2, s * (DOOR_W / 2 + 0.13)))
        gbox(P, a, b, FL, FL + DOOR_H + 0.13, FZ - 0.07, FRONT + 0.03, WOOD, **k)
        a, b = sorted((s * (DOOR_W / 2 + 0.03), s * (DOOR_W / 2 + 0.1)))
        gbox(P, a, b, FL + 0.1, FL + DOOR_H, FZ - 0.09, FZ - 0.07, WOOD_D, **k)
        x = s * 1.12
        gtube(P, (x, 2.3, FZ), (x, 2.36, FZ - 0.2), 0.013, GOLD_D, seg=6, **k)
        gtube(P, (x, 2.2, FZ - 0.02), (x, 2.4, FZ - 0.02), 0.03, GOLD_D, seg=8, **k)
        gcyl(P, x, FZ - 0.2, 2.3, 2.33, 0.075, GOLD_D, seg=6, **k)
        P.cyl(x, -(FZ - 0.2), 2.02, 2.05, 0.05, GOLD_D, seg=6, **k)
        P.cyl(x, -(FZ - 0.2), 2.33, 2.43, 0.09, GOLD_D, r1=0.015, seg=6, **k)
        for a in range(6):
            t = a * math.pi / 3
            gtube(P, (x + 0.05 * math.cos(t), 2.04, FZ - 0.2 + 0.05 * math.sin(t)), (x + 0.072 * math.cos(t), 2.31, FZ - 0.2 + 0.072 * math.sin(t)), 0.006, GOLD_D, seg=4, **k)
        # i vasi col bosso ai lati della porta
        z = FZ - 0.33
        loft(P, [rv(s * 1.5, FL, z, 0.13, 0.13), rv(s * 1.5, FL + 0.06, z, 0.14, 0.14), rv(s * 1.5, FL + 0.32, z, 0.19, 0.19), rv(s * 1.5, FL + 0.38, z, 0.2, 0.2)], (0.5, 0.27, 0.19), 12)
        for n in range(9):
            t = n * 2.4
            P.blob(s * 1.5 + 0.1 * math.cos(t), -(z + 0.1 * math.sin(t)), FL + 0.5 + 0.05 * (n % 4), 0.13, 0.13, 0.12, (0.17 + 0.03 * (n % 3), 0.33 + 0.04 * (n % 3), 0.14), seg=7, rings=5, jitter=0.012, **k)
        gcol(f'col_vaso{s}', s * 1.5 - 0.18, s * 1.5 + 0.18, FL, FL + 0.8, z - 0.18, z + 0.18, r, col)
    gbox(P, d0 - 0.13, d1 + 0.13, FL + DOOR_H, FL + DOOR_H + 0.13, FZ - 0.07, FRONT + 0.03, WOOD, **k)
    gbox(P, d0 - 0.18, d1 + 0.18, FL + DOOR_H + 0.13, FL + DOOR_H + 0.19, FZ - 0.14, FZ, WOOD_D, **k)
    gbox(P, d0 + 0.1, d1 - 0.1, FL, FL + 0.018, FZ - 0.5, FZ - 0.08, (0.35, 0.1, 0.1), **k)  # zerbino
    text('piatto_zerbino', 'ДОБРО ПОЖАЛОВАТЬ', 0.1, r, col, GOLD_D, Matrix.Translation((0, FL + 0.021, FZ - 0.26)) @ Matrix.Rotation(-math.pi / 2, 4, 'X') @ Matrix.Rotation(math.pi, 4, 'Z'), extrude=0.0)
    # l'orario accanto alla porta
    gbox(P, -1.27, -0.99, 1.35, 1.75, FZ - 0.02, FZ, BLACK, **k)
    for i, t in enumerate(('ОТКРЫТО', '9 — 21', 'НОЧЬЮ НЕТ')):
        text(f'scritta_ora{i}', t, 0.05, r, col, GOLD, south(-1.13, 1.64 - i * 0.1, FZ - 0.036), extrude=0.0)
    # ---- il cavalletto dei saldi sul marciapiede ----
    for s in (-1, 1):
        gbox(P, 2.3, 2.9, 0.04, 1.0, FZ - 1.6 + s * 0.16 - 0.012, FZ - 1.6 + s * 0.16 + 0.012, WOOD, rot=(s * -0.3, 0, 0), **k)
        gbox(P, 2.36, 2.84, 0.16, 0.92, FZ - 1.6 + s * 0.176 - 0.012, FZ - 1.6 + s * 0.176 + 0.012, (0.12, 0.17, 0.14), rot=(s * -0.3, 0, 0), **k)
    lean = lambda y: Matrix.Translation((2.6, y, FZ - 1.6 - 0.205 + (y - 0.54) * 0.31)) @ Matrix.Rotation(math.pi, 4, 'Y') @ Matrix.Rotation(-0.3, 4, 'X')
    for t, y, sz, c in (('НОВЫЕ', 0.72, 0.12, CREAM), ('ТУФЛИ!', 0.56, 0.13, GOLD), ('-50%', 0.32, 0.2, (0.95, 0.35, 0.3))):
        text('scritta_' + str(y), t, sz, r, col, c, lean(y), extrude=0.002)
    gcol('col_cavalletto', 2.3, 2.9, 0, 0.95, FZ - 1.85, FZ - 1.35, r, col)
    # ---- fianco ovest (−x): la pubblicità dipinta a mano, il pluviale ----
    a = -HW - 0.004
    gbox(F, a - 0.004, a, 0.95, 3.15, -2.6, 3.4, (0.33, 0.1, 0.12), **k)
    gbox(F, a - 0.006, a - 0.003, 1.03, 3.07, -2.52, 3.32, (0.9, 0.82, 0.6), **k)
    gbox(F, a - 0.008, a - 0.005, 1.08, 3.02, -2.47, 3.27, (0.36, 0.11, 0.13), **k)
    west = lambda y, z: Matrix.Translation((a - 0.012, y, z)) @ Matrix.Rotation(-math.pi / 2, 4, 'Y')
    for t, y, sz in (('МОДНАЯ', 2.42, 0.5), ('ОБУВЬ', 1.82, 0.62), ('прямо с корабля', 1.36, 0.26)):
        text('piatto_' + str(y), t, sz, r, col, (0.93, 0.8, 0.45), west(y, 1.55), extrude=0.0)
    # la scarpa grande dipinta: strisce fra il profilo di sopra e quello di sotto, col filo d'oro attorno
    TOP = [(-1.0, 0.72), (-0.95, 0.82), (-0.85, 0.85), (-0.7, 0.76), (-0.45, 0.66), (-0.1, 0.62), (0.15, 0.56), (0.5, 0.4), (0.85, 0.27), (1.15, 0.18), (1.32, 0.09)]
    LOW = [(-1.0, 0.3), (-0.62, 0.3), (-0.4, 0.2), (-0.15, 0.1), (0.2, 0.05), (1.32, 0.05)]
    HEEL = ([(-1.0, 0.34), (-0.6, 0.34)], [(-1.0, -0.12), (-0.68, -0.12), (-0.6, 0.3)])
    def curve(c, z):
        for (z0, y0), (z1, y1) in zip(c, c[1:]):
            if z <= z1:
                return y0 + (y1 - y0) * (z - z0) / max(1e-6, z1 - z0)
        return c[-1][1]
    for grow, c, o in ((0.045, GOLD, 0.010), (0.0, BLACK, 0.013)):
        for top, low, z0, z1, n in ((TOP, LOW, -1.0, 1.32, 24), (*HEEL, -1.0, -0.6, 6)):
            for i in range(n):
                za, zb = z0 + (z1 - z0) * i / n, z0 + (z1 - z0) * (i + 1) / n
                if grow:
                    za, zb = za - grow, zb + grow
                q = lambda z: max(z0, min(z1, z))
                pts = [(za, curve(low, q(za)) - grow), (zb, curve(low, q(zb)) - grow), (zb, curve(top, q(zb)) + grow), (za, curve(top, q(za)) + grow)]
                v = [(a - o, -(-1.15 - z * 0.95), 1.62 + y * 1.1) for z, y in pts]
                F._add(v, [(0, 1, 2, 3)], c, mottle=0.0, dirt=False)
                F._add(v, [(3, 2, 1, 0)], c, mottle=0.0, dirt=False)
    for z in (4.6,):
        gtube(P, (-HW - 0.09, 0.15, z), (-HW - 0.09, H, z), 0.045, STEEL, seg=8, **k)
        for y in (0.8, 2.0, 3.2):
            gbox(P, -HW - 0.14, -HW, y, y + 0.03, z - 0.06, z + 0.06, IRON, **k)
    # ---- fianco est: finestrella con le sbarre, condizionatore, contatore, mattoni dove è caduto l'intonaco ----
    b = HW
    gbox(P, b - 0.01, b + 0.03, 1.7, 2.6, 1.6, 2.9, MOLD, **k)
    gbox(P, b, b + 0.035, 1.78, 2.52, 1.68, 2.82, (0.13, 0.15, 0.18), **k)
    for i in range(7):
        gtube(P, (b + 0.07, 1.72, 1.7 + i * 0.183), (b + 0.07, 2.58, 1.7 + i * 0.183), 0.011, IRON, seg=5, **k)
    for y in (1.85, 2.45):
        gtube(P, (b + 0.07, y, 1.6), (b + 0.07, y, 2.9), 0.011, IRON, seg=5, **k)
    gbox(P, b, b + 0.12, 1.62, 1.7, 1.52, 2.98, MOLD, **k)
    gbox(P, b + 0.06, b + 0.42, 2.55, 3.1, -1.6, -0.75, CREAM, **k)
    gtube(P, (b + 0.42, 2.82, -1.3), (b + 0.432, 2.82, -1.3), 0.21, IRON, seg=16, **k)
    for i in range(4):
        gtube(P, (b + 0.434, 2.65 + i * 0.115, -1.48), (b + 0.434, 2.65 + i * 0.115, -1.12), 0.006, STEEL, seg=4, **k)
    for z in (-1.5, -0.85):
        gbox(P, b, b + 0.42, 2.5, 2.55, z - 0.02, z + 0.02, IRON, **k)
    gbox(P, b, b + 0.14, 1.3, 1.85, -2.4, -1.95, (0.55, 0.57, 0.55), **k)
    gbox(P, b + 0.14, b + 0.15, 1.55, 1.75, -2.3, -2.05, (0.14, 0.16, 0.18), **k)
    gtube(P, (b + 0.06, 1.85, -2.18), (b + 0.06, H, -2.18), 0.018, IRON, seg=5, **k)
    for i in range(6):
        for j in range(5):
            if (i in (0, 5) and j in (0, 4)) or rnd.random() < 0.12:
                continue
            z = 3.5 + j * 0.2 + (0.1 if i % 2 else 0)
            gbox(P, b - 0.01, b + 0.012, 0.75 + i * 0.09, 0.83 + i * 0.09, z, min(z + 0.185, HD), tuple(q * rnd.uniform(0.85, 1.1) for q in BRICK), **k)
    # ---- retro: porta di servizio, pensilina, cartoni della merce, finestre murate di vetrocemento ----
    z = HD
    gbox(P, 5.3, 6.5, 0, 2.3, z, z + 0.05, MOLD, **k)
    gbox(P, 5.4, 6.4, 0.05, 2.2, z + 0.03, z + 0.08, (0.32, 0.36, 0.34), **k)
    for y in (0.2, 1.25):
        gbox(P, 5.5, 6.3, y, y + 0.85, z + 0.08, z + 0.095, (0.27, 0.31, 0.29), **k)
    gtube(P, (5.52, 1.05, z + 0.12), (5.52, 1.25, z + 0.12), 0.014, STEEL, seg=6, **k)
    text('scritta_servizio', 'СЛУЖЕБНЫЙ ВХОД', 0.1, r, col, CREAM, Matrix.Translation((5.9, 2.06, z + 0.085)), extrude=0.0)
    gbox(P, 5.1, 6.7, 2.42, 2.47, z, z + 0.7, STEEL, rot=(0.12, 0, 0), **k)
    gbox(P, 5.2, 6.6, 0, 0.1, z + 0.03, z + 0.8, STEP, **k)
    gcol('col_soglia', 5.2, 6.6, 0, 0.1, z, z + 0.8, r, col)
    for x in (-5.0, -1.0):
        gbox(P, x - 0.75, x + 0.75, 1.9, 2.7, z, z + 0.03, MOLD, **k)
        for i in range(6):
            for j in range(3):
                gbox(P, x - 0.69 + i * 0.23, x - 0.48 + i * 0.23, 1.95 + j * 0.235, 2.165 + j * 0.235, z + 0.01, z + 0.045, (0.5, 0.62, 0.62), **k)
    for x, y, dz, w, h, t in ((3.9, 0, 0.45, 0.35, 0.5, 0.1), (3.95, 0.5, 0.42, 0.3, 0.4, -0.12), (3.1, 0, 0.4, 0.32, 0.42, -0.2), (4.6, 0, 0.38, 0.28, 0.36, 0.25)):
        gbox(P, x - w, x + w, y, y + h, z + dz - 0.25, z + dz + 0.25, (0.66, 0.5, 0.33), rot=(0, t, 0), **k)
        gbox(P, x - w * 1.005, x + w * 1.005, y + h * 0.99, y + h * 1.012, z + dz - 0.04, z + dz + 0.04, (0.8, 0.72, 0.5), rot=(0, t, 0), **k)
    gcol('col_cartoni', 2.75, 4.9, 0, 0.7, z, z + 0.7, r, col)
    # ---- sul tetto: comignolo, sfiato, antenna ----
    gbox(P, -5.2, -4.6, H + 0.14, H + 0.95, 2.4, 2.9, BRICK, **k)
    gbox(P, -5.27, -4.53, H + 0.95, H + 1.03, 2.33, 2.97, STONE_L, **k)
    gcyl(P, 3.2, 2.0, H + 0.14, H + 0.6, 0.12, STEEL, seg=10, **k)
    P.cyl(3.2, -2.0, H + 0.62, H + 0.76, 0.22, STEEL, r1=0.02, seg=10, **k)
    gtube(P, (-3.6, H + 0.14, 3.6), (-3.6, H + 2.3, 3.6), 0.02, IRON, seg=5, **k)
    for i in range(5):
        gtube(P, (-3.6 - 0.35 + i * 0.04, H + 1.6 + i * 0.15, 3.6), (-3.6 + 0.35 - i * 0.04, H + 1.6 + i * 0.15, 3.6), 0.009, STEEL, seg=4, **k)
    soft(P, 'guscio', r, col, 0.6)
    F.make('piatto_dipinto', r, col)
    return [r]


def dentro():
    r, col = fk.root('negozio-vestiti-dentro')
    P, F, L = fk.Part(5), fk.Part(6), fk.Part(7)
    rnd = random.Random(12)
    # ---- pavimento a scacchi col bordo, tappeto rosso ----
    gbox(P, -HW, HW, 0, FL, FZ, HD, TILE_A, **k)
    gcol('col_pavimento', -HW, HW, 0, FL, FZ, HD, r, col)
    y = FL + 0.004
    nx, nz = 24, 13
    x0, x1, z0, z1 = -IN + 0.25, IN - 0.25, FRONT + 0.25, BACK - 0.25
    sx, sz = (x1 - x0) / nx, (z1 - z0) / nz
    for i in range(nx):
        for j in range(nz):
            # sotto il tappeto niente mattonelle: le decalcomanie lo bucherebbero (il bordo cade sulla griglia)
            if (i + j) % 2 and not (abs(x0 + (i + 0.5) * sx) < 0.625 and z0 + (j + 0.5) * sz < 0.9):
                gbox(F, x0 + i * sx, x0 + (i + 1) * sx, y - 0.003, y, z0 + j * sz, z0 + (j + 1) * sz, TILE_B, **k)
    for a in ((-IN, -0.625, FRONT, z0 - 0.06), (0.625, IN, FRONT, z0 - 0.06), (-IN, IN, z1 + 0.06, BACK), (-IN, x0 - 0.06, z0 - 0.06, z1 + 0.06), (x1 + 0.06, IN, z0 - 0.06, z1 + 0.06)):
        gbox(F, a[0], a[1], y - 0.003, y, a[2], a[3], (0.42, 0.2, 0.16), **k)
    gbox(P, -0.625, 0.625, FL, FL + 0.014, FRONT - 0.1, 0.9, (0.52, 0.07, 0.1), **k)
    for s in (-1, 1):
        a, b = sorted((s * 0.53, s * 0.58))
        gbox(P, a, b, FL + 0.012, FL + 0.018, FRONT - 0.1, 0.9, GOLD_D, **k)
    # ---- rivestimento: carta a righe sopra, boiserie di noce sotto, cornice al soffitto ----
    t = 0.03
    d = DOOR_W / 2
    e = [(w - WIN_W / 2, w + WIN_W / 2) for w in WINS]
    spans = [(-IN, e[0][0]), (e[0][1], -d), (d, e[1][0]), (e[1][1], IN)]
    gbox(P, -IN, IN, FL, H, BACK - t, BACK + 0.02, WALL, **k)
    for s in (-1, 1):
        a, b = sorted((s * (IN - t), s * (IN + 0.02)))
        gbox(P, a, b, FL, H, FRONT, BACK, WALL, **k)
    for a, b in spans:
        gbox(P, a, b, FL, H, FRONT - 0.02, FRONT + t, WALL, **k)
    for a, b in e:
        gbox(P, a, b, SILL + WIN_H, H, FRONT - 0.02, FRONT + t, WALL, **k)
        gbox(P, a, b, FL, SILL, FRONT - 0.02, FRONT + t, WOOD, **k)
    gbox(P, -d, d, FL + DOOR_H, H, FRONT - 0.02, FRONT + t, WALL, **k)
    WY = FL + 0.95
    def stripes(a, b, put):
        c = round((b - a) / 0.32)
        for i in range(c):
            q = a + (i + 0.5) * (b - a) / c
            put(q - 0.06, q + 0.06)
    stripes(-IN, IN, lambda a, b: gbox(F, a, b, WY, 3.3, BACK - t - 0.004, BACK - t, WALL_D, **k))
    for s in (-1, 1):
        stripes(FRONT, BACK, lambda a, b: gbox(F, *sorted((s * (IN - t - 0.004), s * (IN - t))), WY, 3.3, a, b, WALL_D, **k))
    def wains(a, b, put):
        """boiserie fra a e b: put(da, a, basso, alto, sporgenza, colore)"""
        put(a, b, FL, WY - 0.05, 0.02, WOOD)
        put(a, b, FL, FL + 0.12, 0.04, WOOD_D)
        put(a, b, WY - 0.05, WY, 0.05, WOOD_D)
        c = max(1, round((b - a) / 0.75))
        for i in range(c):
            q0, q1 = a + (b - a) * i / c + 0.09, a + (b - a) * (i + 1) / c - 0.09
            put(q0, q1, FL + 0.2, WY - 0.13, 0.03, WOOD_D)
            put(q0 + 0.04, q1 - 0.04, FL + 0.24, WY - 0.17, 0.036, WOOD)
    wains(-IN, IN, lambda a, b, y0, y1, o, c: gbox(P, a, b, y0, y1, BACK - t - o, BACK - t, c, **k))
    for s in (-1, 1):
        wains(FRONT, BACK, lambda a, b, y0, y1, o, c: gbox(P, *sorted((s * (IN - t - o), s * (IN - t))), y0, y1, a, b, c, **k))
    for a, b in spans[1:3]:
        wains(a, b, lambda a, b, y0, y1, o, c: gbox(P, a, b, y0, y1, FRONT + t, FRONT + t + o, c, **k))
    gbox(P, -IN, IN, H - 0.03, H + 0.02, FRONT - 0.02, BACK, (0.94, 0.92, 0.86), **k)
    for y0, o in ((3.3, 0.05), (3.4, 0.1), (3.48, 0.17)):
        gbox(P, -IN, IN, y0, H, BACK - t - o, BACK, MOLD, **k)
        gbox(P, -IN, IN, y0, H, FRONT, FRONT + t + o, MOLD, **k)
        for s in (-1, 1):
            gbox(P, *sorted((s * (IN - t - o), s * IN)), y0, H, FRONT, BACK, MOLD, **k)
    for x in (-4.6, 0, 4.4):  # rosoni di stucco
        for q, h in ((0.6, 0.02), (0.45, 0.035), (0.2, 0.06)):
            gcyl(P, x, 0.7, H - 0.03 - h, H - 0.02, q, MOLD, seg=24, **k)
        for n in range(12):
            a = n * math.pi / 6
            P.blob(x + 0.52 * math.cos(a), -(0.7 + 0.52 * math.sin(a)), H - 0.055, 0.06, 0.06, 0.02, WALL_D, seg=6, rings=4, **k)
    # ---- le vetrine: pedana col drappo di velluto ----
    for w in WINS:
        gbox(P, w - 2.1, w + 2.1, FL, SILL - 0.04, FRONT + t, FRONT + 0.9, WOOD, **k)
        gbox(P, w - 2.13, w + 2.13, SILL - 0.04, SILL, FRONT + t, FRONT + 0.93, VELVET, **k)
        for i in range(28):  # il drappo a pieghe sul davanti
            x = w - 2.1 + (i + 0.5) * 0.15
            P.cyl(x, -(FRONT + 0.92), FL + 0.03, SILL - 0.02, 0.05, VELVET, r1=0.035, seg=6, **k)
        gbox(P, w - 2.13, w + 2.13, SILL - 0.05, SILL + 0.004, FRONT + 0.93, FRONT + 0.96, GOLD_D, **k)
        gcol(f'col_pedana{w}', w - 2.13, w + 2.13, FL, SILL, FRONT, FRONT + 0.95, r, col)
        for i, x in enumerate((-0.5, 0.5)):  # cubi con le scarpe in mostra
            h = 0.3 + 0.16 * i
            gbox(P, w + x - 0.16, w + x + 0.16, SILL, SILL + h, FRONT + 0.3, FRONT + 0.62, CREAM, **k)
            gbox(P, w + x - 0.165, w + x + 0.165, SILL + h - 0.02, SILL + h + 0.002, FRONT + 0.295, FRONT + 0.625, GOLD_D, **k)
            kind, c = (('tacchi', (0.75, 0.08, 0.12)), ('punta', BLACK), ('stivale', (0.4, 0.2, 0.1)), ('tacchi', GOLD))[i + (2 if w > 0 else 0)]
            for s in (-1, 1):
                shoe(P, P, kind, w + x + s * 0.055, SILL + h + 0.01, FRONT + 0.47, s, 1.05, math.pi / 2 + s * 0.12, up=c)
    # ---- la scarpa d'oro sul piedistallo, col cordone attorno ----
    cz = 1.75
    loft(P, [rv(0, FL, cz, 0.42, 0.42), rv(0, FL + 0.08, cz, 0.42, 0.42)], STONE, 24)
    loft(P, [rv(0, FL + 0.08, cz, 0.33, 0.33), rv(0, FL + 0.14, cz, 0.27, 0.27), rv(0, FL + 0.82, cz, 0.24, 0.24), rv(0, FL + 0.88, cz, 0.32, 0.32), rv(0, FL + 0.93, cz, 0.32, 0.32)], (0.88, 0.86, 0.82), 20)
    loft(P, [rv(0, FL + 0.93, cz, 0.26, 0.26), rv(0, FL + 0.97, cz, 0.3, 0.3), rv(0, FL + 1.02, cz, 0.22, 0.22)], VELVET, 16)
    shoe(P, P, 'punta', 0.05, FL + 1.05, cz, 1, 2.3, math.pi / 2 + 0.75, sole=GOLD_D, up=GOLD, heel=GOLD_D)
    gbox(P, -0.19, 0.19, FL + 0.45, FL + 0.6, cz - 0.275, cz - 0.24, GOLD_D, **k)
    text('scritta_oro', 'ВИДИШЬ?', 0.075, r, col, BLACK, south(0, FL + 0.5, cz - 0.288), extrude=0.0)
    posts = [(0.72 * math.cos(a), cz + 0.72 * math.sin(a)) for a in (math.pi / 4 + i * math.pi / 2 for i in range(4))]
    for i, (x, z) in enumerate(posts):
        P.cyl(x, -z, FL, FL + 0.03, 0.1, GOLD_D, r1=0.08, seg=12, **k)
        gtube(P, (x, FL + 0.03, z), (x, FL + 0.7, z), 0.016, GOLD_D, seg=8, **k)
        P.blob(x, -z, FL + 0.73, 0.035, 0.035, 0.035, GOLD, seg=8, rings=6, **k)
        q = posts[(i + 1) % 4]
        prev = (x, FL + 0.66, z)
        for n in range(1, 7):
            f = n / 6
            cur = (x + (q[0] - x) * f, FL + 0.66 - 0.17 * math.sin(math.pi * f), z + (q[1] - z) * f)
            gtube(P, prev, cur, 0.018, VELVET, seg=6, **k)
            prev = cur
    gcol('col_scarpa', -0.55, 0.55, FL, FL + 1.3, cz - 0.55, cz + 0.55, r, col)
    # ---- i camerini in fondo a sinistra guardando il fondo (−x): due, uno con la tenda chiusa e i piedi sotto ----
    bx, bz = (-6.1, -4.9, -3.7), BACK - 1.25
    for x in bx:
        gbox(P, x - 0.03, x + 0.03, FL, FL + 2.2, bz, BACK, WOOD, **k)
        gbox(P, x - 0.045, x + 0.045, FL, FL + 2.25, bz - 0.04, bz + 0.05, WOOD_D, **k)
        P.blob(x, -(bz), FL + 2.3, 0.05, 0.05, 0.06, GOLD_D, seg=8, rings=6, **k)
        gcol(f'col_camerino{x}', x - 0.04, x + 0.04, FL, FL + 2.2, bz, BACK, r, col)
    gbox(P, bx[0] - 0.05, bx[2] + 0.05, FL + 2.2, FL + 2.45, bz - 0.05, bz - 0.01, WOOD, **k)
    text('scritta_camerini', 'ПРИМЕРОЧНАЯ', 0.16, r, col, GOLD, south((bx[0] + bx[2]) / 2, FL + 2.26, bz - 0.056), extrude=0.004)
    gtube(P, (bx[0], FL + 2.1, bz + 0.05), (bx[2], FL + 2.1, bz + 0.05), 0.015, GOLD_D, seg=8, **k)
    def tenda(a, b, n):
        for i in range(n):
            x = a + (i + 0.5) * (b - a) / n
            q = (b - a) / n * 0.72
            loft(P, [rv(x, FL + 2.09, bz + 0.05, q * 0.7, 0.025), rv(x, FL + 1.2, bz + 0.05 + 0.015 * (-1) ** i, q, 0.045), rv(x + 0.01, FL + 0.28, bz + 0.05, q, 0.06)], VELVET, 8)
    tenda(bx[0] + 0.05, bx[1] - 0.05, 11)
    tenda(bx[2] - 0.38, bx[2] - 0.05, 6)
    gcol('col_tenda', bx[0], bx[1], FL, FL + 2.1, bz, bz + 0.12, r, col)
    for s in (-1, 1):
        shoe(P, P, 'punta', -5.5 + s * 0.1, FL + 0.012, bz + 0.35, s, 1.1, math.pi / 2 + s * 0.2, up=(0.35, 0.2, 0.12))
        M.limb(P, [(-5.5 + s * 0.1, FL + 0.55, bz + 0.42, 0.075), (-5.5 + s * 0.1, FL + 0.08, bz + 0.42, 0.065)], (0.25, 0.27, 0.34), 8)
    gbox(P, -4.55, -4.15, FL + 0.42, FL + 0.48, BACK - 0.45, BACK - 0.1, WOOD, **k)  # sgabello, specchio e grucce nel camerino aperto
    for x in (-4.5, -4.2):
        for z in (BACK - 0.4, BACK - 0.15):
            gtube(P, (x, FL, z), (x, FL + 0.42, z), 0.017, WOOD_D, seg=6, **k)
    gbox(P, -4.6, -4.1, FL + 0.95, FL + 1.95, BACK - t - 0.03, BACK - t - 0.004, GOLD_D, **k)
    gbox(F, -4.56, -4.14, FL + 0.99, FL + 1.91, BACK - t - 0.034, BACK - t - 0.031, (0.68, 0.77, 0.8), mottle=0, dirt=False)
    # ---- la panca per provare le scarpe, col misurapiede ----
    bnx, bnz = -6.0, 0.6
    gbox(P, bnx - 0.24, bnx + 0.24, FL + 0.08, FL + 0.36, bnz - 0.72, bnz + 0.72, WOOD, **k)
    for i in range(4):
        z = bnz - 0.54 + i * 0.36
        P.blob(bnx, -z, FL + 0.4, 0.26, 0.185, 0.09, VELVET, seg=14, rings=8, **k)
        P.blob(bnx, -z, FL + 0.487, 0.016, 0.016, 0.008, GOLD, seg=6, rings=4, **k)
    for x in (-0.2, 0.2):
        for z in (-0.66, 0.66):
            P.blob(bnx + x, -(bnz + z), FL + 0.045, 0.045, 0.045, 0.045, GOLD_D, seg=8, rings=6, **k)
    gcol('col_panca', bnx - 0.26, bnx + 0.26, FL, FL + 0.48, bnz - 0.74, bnz + 0.74, r, col)
    gbox(P, bnx + 0.5, bnx + 0.62, FL, FL + 0.02, bnz + 0.1, bnz + 0.45, STEEL, rot=(0, 0.3, 0), **k)
    gbox(P, bnx + 0.5, bnx + 0.62, FL + 0.02, FL + 0.06, bnz + 0.41, bnz + 0.45, STEEL, rot=(0, 0.3, 0), **k)
    gbox(P, bnx + 0.42, bnx + 0.6, FL, FL + 0.1, bnz - 0.6, bnz - 0.28, (0.75, 0.6, 0.42), rot=(0, -0.25, 0), **k)
    # ---- il tavolo delle maglie piegate, in mezzo a destra ----
    tx, tz = 2.35, 2.75
    gbox(P, tx - 0.8, tx + 0.8, FL + 0.74, FL + 0.8, tz - 0.42, tz + 0.42, WOOD, **k)
    gbox(P, tx - 0.74, tx + 0.74, FL + 0.6, FL + 0.74, tz - 0.36, tz + 0.36, WOOD_D, **k)
    gbox(P, tx - 0.7, tx + 0.7, FL + 0.18, FL + 0.21, tz - 0.32, tz + 0.32, WOOD, **k)
    for x in (-0.7, 0.7):
        for z in (-0.32, 0.32):
            loft(P, [rv(tx + x, FL + 0.62, tz + z, 0.045, 0.045), rv(tx + x, FL + 0.4, tz + z, 0.028, 0.028), rv(tx + x, FL + 0.2, tz + z, 0.042, 0.042), rv(tx + x, FL, tz + z, 0.025, 0.025)], WOOD, 8)
    SW = [(0.55, 0.12, 0.13), (0.2, 0.28, 0.42), (0.85, 0.78, 0.62), (0.25, 0.35, 0.25), (0.7, 0.5, 0.2), (0.35, 0.2, 0.35)]
    for i in range(4):
        for row in (0, 1):
            C = SW[(i * 2 + row) % 6]
            for j in range(3 + (i + row) % 3):
                keep = M.N
                M.N = tuple(q * rnd.uniform(0.9, 1.05) for q in (C if j % 3 else SW[(i + row + j) % 6]))
                folded(P, tx - 0.57 + i * 0.38, FL + 0.8 + j * 0.04, tz - 0.2 + row * 0.4, 0.15, 0.16, rnd.uniform(-0.08, 0.08))
                M.N = keep
    for i in range(4):
        gbox(P, tx - 0.62 + i * 0.4, tx - 0.32 + i * 0.4, FL + 0.21, FL + 0.33, tz - 0.25, tz + 0.2, ((0.75, 0.6, 0.42), VELVET, (0.85, 0.82, 0.78), BLACK)[i], **k)
    gcol('col_tavolo', tx - 0.8, tx + 0.8, FL, FL + 0.9, tz - 0.42, tz + 0.42, r, col)
    # ---- parete di fondo a destra: cappelli, cinture, cravatte ----
    hx, hz = 1.9, BACK - t
    for y0 in (FL + 1.55, FL + 1.95):
        gbox(P, hx - 0.95, hx + 0.95, y0, y0 + 0.03, hz - 0.3, hz, WOOD, **k)
        gbox(P, hx - 0.95, hx + 0.95, y0 - 0.01, y0 + 0.035, hz - 0.31, hz - 0.3, GOLD_D, **k)
        for x in (-0.8, 0.8):
            gbox(P, hx + x - 0.015, hx + x + 0.015, y0 - 0.16, y0, hz - 0.22, hz, WOOD_D, **k)
    HATS = [BLACK, (0.45, 0.32, 0.2), (0.85, 0.78, 0.6), (0.35, 0.35, 0.38), VELVET]
    for n in range(8):
        x, y0 = hx - 0.72 + (n % 4) * 0.48, FL + (1.58 if n < 4 else 1.98)
        c = HATS[n % 5]
        z = hz - 0.16
        if n % 3 == 1:  # colbacco
            loft(P, [rv(x, y0, z, 0.115, 0.115), rv(x, y0 + 0.09, z, 0.13, 0.13), rv(x, y0 + 0.13, z, 0.1, 0.1)], tuple(q * 0.8 + 0.04 for q in c), 12, 0.06, 6)
        else:
            loft(P, [rv(x, y0 + 0.004, z, 0.19, 0.15), rv(x, y0 + 0.014, z, 0.185, 0.147)], c, 16)
            loft(P, [rv(x, y0 + 0.012, z, 0.115, 0.1, GOLD_D if n % 2 else STONE), rv(x, y0 + 0.045, z, 0.112, 0.098), rv(x, y0 + 0.13, z, 0.095, 0.072), rv(x, y0 + 0.12, z, 0.05, 0.03)], c, 14)
    gtube(P, (hx - 0.9, FL + 1.42, hz - 0.1), (hx + 0.9, FL + 1.42, hz - 0.1), 0.012, GOLD_D, seg=6, **k)
    for n in range(12):
        x = hx - 0.82 + n * 0.149
        if n < 6:  # cinture con la fibbia
            c = ((0.35, 0.18, 0.09), BLACK, (0.55, 0.36, 0.2))[n % 3]
            gbox(P, x - 0.018, x + 0.018, FL + 0.55 + 0.05 * (n % 2), FL + 1.42, hz - 0.106, hz - 0.098, c, **k)
            gbox(P, x - 0.028, x + 0.028, FL + 1.36, FL + 1.42, hz - 0.112, hz - 0.104, GOLD, **k)
        else:  # cravatte
            c = SW[n % 6]
            gbox(P, x - 0.022, x + 0.022, FL + 0.78, FL + 1.42, hz - 0.106, hz - 0.098, c, taper=0.3, **k)
            gbox(P, x - 0.02, x + 0.02, FL + 0.755, FL + 0.795, hz - 0.106, hz - 0.098, c, rot=(0, 0, 0.785), **k)
            for y0 in (0.88, 1.0, 1.12):
                gbox(P, x - 0.02, x + 0.02, FL + y0, FL + y0 + 0.02, hz - 0.109, hz - 0.105, GOLD_D, rot=(0, 0, 0.5), **k)
    # ---- la porta del magazzino, dietro il bancone ----
    gbox(P, 5.75, 6.95, FL, FL + 2.2, hz - 0.06, hz, WOOD_D, **k)
    gbox(P, 5.85, 6.85, FL, FL + 2.1, hz - 0.08, hz, WOOD, **k)
    for y0, y1 in ((0.2, 0.95), (1.1, 1.95)):
        gbox(P, 6.0, 6.7, FL + y0, FL + y1, hz - 0.095, hz, WOOD_D, **k)
        gbox(P, 6.05, 6.65, FL + y0 + 0.05, FL + y1 - 0.05, hz - 0.105, hz, WOOD, **k)
    P.blob(5.95, -(hz - 0.12), FL + 1.02, 0.03, 0.03, 0.03, GOLD, seg=8, rings=6, **k)
    text('scritta_magazzino', 'СКЛАД', 0.12, r, col, GOLD, south(6.35, FL + 2.24, hz - 0.055), extrude=0.0)
    # ---- dietro Franciscu: la scaffalatura con scatole e maglie ----
    qx = IN - t
    for z in (-0.4, 0.55, 1.5, 2.45):
        gbox(P, qx - 0.36, qx, FL, FL + 1.85, z - 0.02, z + 0.02, WOOD_D, **k)
    for y0 in (0.06, 0.5, 0.95, 1.4, 1.83):
        gbox(P, qx - 0.36, qx, FL + y0, FL + y0 + 0.03, -0.4, 2.45, WOOD, **k)
        gbox(P, qx - 0.375, qx - 0.36, FL + y0 - 0.005, FL + y0 + 0.035, -0.42, 2.47, GOLD_D, **k)
    BOX = [(0.75, 0.6, 0.42), VELVET, (0.85, 0.82, 0.78), BLACK, (0.55, 0.35, 0.22)]
    for a in range(3):
        for b, y0 in enumerate((0.09, 0.53, 0.98, 1.43)):
            zc = -0.4 + 0.95 * a + 0.475
            if (a + b) % 2:
                for i in range(2):
                    for j in range(3 if b < 3 else 2):
                        c = BOX[rnd.randrange(5)]
                        z = zc - 0.22 + i * 0.43 + rnd.uniform(-0.015, 0.015)
                        gbox(P, qx - 0.33, qx - 0.03, FL + y0 + j * 0.115, FL + y0 + j * 0.115 + 0.085, z - 0.185, z + 0.185, c, **k)
                        gbox(P, qx - 0.335, qx - 0.025, FL + y0 + j * 0.115 + 0.08, FL + y0 + j * 0.115 + 0.112, z - 0.19, z + 0.19, tuple(q * 0.85 for q in c), **k)
                        gbox(P, qx - 0.337, qx - 0.334, FL + y0 + j * 0.115 + 0.02, FL + y0 + j * 0.115 + 0.06, z - 0.05, z + 0.05, CREAM, **k)
            else:
                for i in range(2):
                    for j in range(5):
                        keep = M.N
                        M.N = SW[(a + i * 2 + j) % 6]
                        folded(P, qx - 0.19, FL + y0 + 0.002 + j * 0.04, zc - 0.22 + i * 0.43, 0.17, 0.14, rnd.uniform(-0.05, 0.05))
                        M.N = keep
    gcol('col_scatole', qx - 0.38, qx, FL, FL + 1.86, -0.42, 2.47, r, col)
    # ---- la pianta, i manifesti di moda, l'attaccapanni ----
    px, pz = 7.1, -1.7
    loft(P, [rv(px, FL, pz, 0.17, 0.17), rv(px, FL + 0.34, pz, 0.23, 0.23), rv(px, FL + 0.38, pz, 0.24, 0.24)], (0.55, 0.5, 0.46), 14)
    gcyl(P, px, pz, FL + 0.36, FL + 0.385, 0.21, (0.2, 0.13, 0.09), seg=14, **k)
    for i in range(11):  # foglie lunghe ad arco
        a = i * 2.4
        n0, ln = 0.55 + 0.09 * (i % 4), 0.26 + 0.05 * (i % 3)
        pts = [(0.02, 0.38), (ln * 0.35, 0.38 + n0 * 0.75), (ln * 0.8, 0.38 + n0), (ln * 1.25, 0.38 + n0 * 0.82)]
        c = (0.16 + 0.03 * (i % 3), 0.36 + 0.05 * (i % 3), 0.16)
        loft(P, [((px + q * math.cos(a), FL + h, pz + q * math.sin(a)), (-math.sin(a) * w, 0, math.cos(a) * w), (math.cos(a) * 0.004, 0.006, math.sin(a) * 0.004)) for (q, h), w in zip(pts, (0.015, 0.05, 0.045, 0.004))], c, 6)
    gcol('col_pianta', px - 0.22, px + 0.22, FL, FL + 0.9, pz - 0.22, pz + 0.22, r, col)
    for z, t1, t2, c in ((-0.95, 'МОДА', "'96", (0.16, 0.3, 0.42)), (-2.6, 'ИТАЛИЯ', 'ПОЧТИ', (0.62, 0.2, 0.16))):
        x = qx - 0.012
        gbox(P, x, qx + 0.0, 1.55, 2.75, z - 0.4, z + 0.4, GOLD_D, **k)
        gbox(P, x - 0.006, x, 1.59, 2.71, z - 0.36, z + 0.36, c, **k)
        # una figura elegante di profilo, ritagliata
        for y0, y1, w, q in ((1.65, 2.15, 0.13, CREAM), (2.13, 2.3, 0.09, CREAM), (2.36, 2.46, 0.045, (0.85, 0.65, 0.5)), (2.45, 2.475, 0.12, BLACK), (2.47, 2.53, 0.055, BLACK)):
            gbox(P, x - 0.01, x - 0.006, y0, y1, z - w, z + w, q, taper=0.25 if y0 < 2.3 else 0, **k)
        at = lambda y0: Matrix.Translation((x - 0.012, y0, z)) @ Matrix.Rotation(-math.pi / 2, 4, 'Y')
        text('scritta_m' + str(z), t1, 0.13, r, col, GOLD, at(2.57), extrude=0.0)
        text('scritta_n' + str(z), t2, 0.09, r, col, CREAM, at(1.615), extrude=0.0)
    soft(P, 'interno', r, col, 0.6)
    F.make('piatto_disegni', r, col)
    return [r]


def lampadari(r, col, on):
    P, L = fk.Part(8), fk.Part(9)
    c = LAMP if on else (0.6, 0.57, 0.5)
    for x in (-4.6, 0, 4.4):
        z, y = 0.7, 2.95
        gtube(P, (x, y - 0.1, z), (x, H - 0.05, z), 0.012, GOLD_D, seg=6, **k)
        P.blob(x, -z, y - 0.05, 0.07, 0.07, 0.09, GOLD_D, seg=10, rings=6, **k)
        for i in range(6):
            a = i * math.pi / 3
            e = (x + 0.36 * math.cos(a), y - 0.06, z + 0.36 * math.sin(a))
            m = (x + 0.2 * math.cos(a), y - 0.15, z + 0.2 * math.sin(a))
            gtube(P, (x, y - 0.06, z), m, 0.01, GOLD_D, seg=5, **k)
            gtube(P, m, e, 0.01, GOLD_D, seg=5, **k)
            P.cyl(e[0], -e[2], e[1], e[1] + 0.025, 0.03, GOLD_D, r1=0.045, seg=8, **k)
            L.blob(e[0], -e[2], e[1] + 0.085, 0.06, 0.06, 0.07, c, seg=10, rings=7, **k)
    for w in WINS:  # i faretti delle vetrine
        for dx in (-1.4, 0, 1.4):
            gtube(P, (w + dx, H - 0.2, FRONT + 1.0), (w + dx, H - 0.05, FRONT + 1.0), 0.012, BLACK, seg=5, **k)
            gtube(P, (w + dx, H - 0.18, FRONT + 1.04), (w + dx, H - 0.3, FRONT + 0.9), 0.05, BLACK, seg=8, **k)
            gtube(L, (w + dx, H - 0.301, FRONT + 0.899), (w + dx, H - 0.306, FRONT + 0.893), 0.04, c, seg=8, **k)
    for s in (-1, 1):  # le lanterne ai lati della porta
        P.cyl(s * 1.12, -(FZ - 0.2), 2.05, 2.1, 0.015, GOLD_D, seg=6, **k)
        L.blob(s * 1.12, -(FZ - 0.2), 2.17, 0.035, 0.035, 0.07, c, seg=8, rings=6, **k)
    P.make('lampadari', r, col)
    L.make('luce_lampade' if on else 'lampade_spente', r, col)


def anta(P, G, s, open_):
    """un'anta della porta: cardine in x = s·0,8; aperta sta verso dentro, chiusa nel vano"""
    w, h = DOOR_W / 2 - 0.01, DOOR_H - 0.03
    if open_:
        put = lambda a, b, y0, y1, o0, o1, c, Q=P: gbox(Q, *sorted((s * (0.79 - o1), s * (0.79 - o0))), y0, y1, FRONT + a, FRONT + b, c, **k)
    else:
        put = lambda a, b, y0, y1, o0, o1, c, Q=P: gbox(Q, *sorted((s * (0.79 - a), s * (0.79 - b))), y0, y1, FZ + 0.06 + o0, FZ + 0.06 + o1, c, **k)
    y = FL + 0.012
    for a, b in ((0, 0.11), (w - 0.11, w)):
        put(a, b, y, y + h, 0, 0.05, WOOD)
    for y0, y1 in ((0, 0.42), (0.95, 1.03), (h - 0.12, h)):
        put(0.1, w - 0.1, y + y0, y + y1, 0.002, 0.048, WOOD)
    put(0.18, w - 0.18, y + 0.1, y + 0.34, -0.005, 0.055, WOOD_D)
    put(0.02, w - 0.02, y + 0.02, y + 0.09, -0.006, 0.056, GOLD_D)
    if not open_:
        put(0.1, w - 0.1, y + 0.4, y + h - 0.1, 0.02, 0.03, (0.13, 0.15, 0.18))
    else:
        put(0.3, 0.33, y + 1.2, y + 2.0, 0.02, 0.024, (0.86, 0.92, 0.95))
    put(w - 0.085, w - 0.045, y + 0.85, y + 1.35, -0.05, -0.03, GOLD)
    for q in (0.9, 1.3):
        put(w - 0.075, w - 0.055, y + q - 0.01, y + q + 0.01, -0.035, 0.0, GOLD_D)


def aperto():
    r, col = fk.root('negozio-vestiti-aperto')
    P = fk.Part(60)
    for s in (-1, 1):
        anta(P, P, s, True)
        gcol(f'col_anta{s}', *sorted((s * 0.73, s * 0.8)), FL, FL + DOOR_H, FRONT, FRONT + 0.78, r, col)
    P.make('ante', r, col)
    lampadari(r, col, True)
    return [r]


def chiuso():
    r, col = fk.root('negozio-vestiti-chiuso')
    P = fk.Part(61)
    for s in (-1, 1):
        anta(P, P, s, False)
    gbox(P, -DOOR_W / 2 - 0.02, DOOR_W / 2 + 0.02, FL, FL + DOOR_H + 0.02, FZ + 0.12, FZ + 0.15, BLACK, **k)
    gbox(P, 0.2, 0.6, 1.62, 1.82, FZ + 0.03, FZ + 0.045, (0.7, 0.1, 0.1), **k)
    text('scritta_chiuso', 'ЗАКРЫТО', 0.075, r, col, CREAM, south(0.4, 1.69, FZ + 0.027), extrude=0.0)
    gtube(P, (0.22, 1.82, FZ + 0.037), (0.4, 1.95, FZ + 0.037), 0.004, STEEL, seg=4, **k)
    gtube(P, (0.58, 1.82, FZ + 0.037), (0.4, 1.95, FZ + 0.037), 0.004, STEEL, seg=4, **k)
    for w in WINS:  # le saracinesche a doghe, col lucchetto
        a, b = w - WIN_W / 2, w + WIN_W / 2
        gbox(P, a, b, SILL, SILL + WIN_H, FZ - 0.08, FZ - 0.06, (0.34, 0.35, 0.37), **k)  # il fondo: niente fessure
        y, i = SILL + 0.06, 0
        while y < SILL + WIN_H - 0.02:
            gbox(P, a + 0.03, b - 0.03, y, y + 0.1, FZ - 0.11, FZ - 0.085, (0.55, 0.56, 0.58) if i % 2 else (0.5, 0.51, 0.53), rot=(0.12, 0, 0), **k)
            y, i = y + 0.107, i + 1
        gbox(P, a, b, SILL, SILL + 0.07, FZ - 0.13, FZ - 0.07, (0.4, 0.41, 0.43), **k)
        for x in (a, b):
            gbox(P, x - 0.035, x + 0.035, SILL, SILL + WIN_H, FZ - 0.13, FZ - 0.06, (0.4, 0.41, 0.43), **k)
        gbox(P, w - 0.04, w + 0.04, SILL - 0.03, SILL + 0.05, FZ - 0.16, FZ - 0.13, GOLD_D, **k)
    P.make('chiusura', r, col)
    lampadari(r, col, False)
    return [r]


def negozio():
    return fuori() + dentro() + aperto() + chiuso()


ASSETS = {'negozio-vestiti': negozio, 'vetrata-vestiti': M.vetrata, 'stender-vestiti': M.stender, 'manichino': M.manichino,
          'scaffale-scarpe': M.scaffale_scarpe, 'specchio-negozio': M.specchio, 'banco-vestiti': M.banco}
# le varianti si guardano in fila (l'esportazione le riporta nell'origine)
ROW = {'negozio-vestiti-dentro': 19, 'negozio-vestiti-aperto': 38, 'negozio-vestiti-chiuso': 57}


def run(base, only=None):
    import logging
    logging.disable(logging.INFO)
    out = {}
    for aid, fn in ASSETS.items():
        if only and aid not in only:
            continue
        builtins.fk_new()
        for r in fn():
            r['riga_x'] = ROW.get(r.name, r['riga_x'])
        fk.lay_out()
        out[aid] = fk.export_all(os.path.join(base, aid), aid)
    return out
