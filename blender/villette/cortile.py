# Le villette (docs/design.md, «Le villette»): il cortile. Coordinate del gioco: x avanti, y su, z; origine a terra.
# Gli animali guardano -z, come le persone e il cane randagio. Si lancia: cortile.run(cartella blender/, [id...]).
#   steccato-villetta  un pezzo di steccato lungo 2 m (z da -1 a 1), alto 1,3: le assi verso +x (la strada), le
#                      traverse dietro. Colore colore_steccato (le assi). Varianti dritto, rotto (un'asse caduta e una
#                      storta: il buco è troppo stretto per passare).
#   cancello-villetta  il cancello carraio largo 3,2 (z da -1,6 a 1,6), due ante di lamiera col sole a raggi sopra,
#                      i pilastri di mattoni. Pezzi anta_s (perno a z -1,55) e anta_d (perno a z 1,55): si aprono verso
#                      dentro (-x). La catena col lucchetto in mezzo, punto lucchetto. Colore colore_cancello.
#                      Varianti chiuso, aperto (ante spalancate, la catena appesa a un'anta).
#   capanno            il capanno degli attrezzi di assi, 3 (z) × 2,4 (x), la porta davanti (pezzo porta, perno a
#                      z -0,45), il tetto a una falda col cartone catramato. Dentro la branda del nonno di guardia
#                      (punto branda), zappa, rastrello e falce al muro, i sacchi. Varianti chiuso, aperto.
#   pollaio            la casetta delle galline sulle zampe, con la scaletta, e il recinto di rete (punto galline,
#                      in mezzo al recinto). La porticina del recinto è il pezzo porta (perno a z 0,9).
#   gallina            la gallina (alta 0,4): pezzo testa (perno sul collo, per beccare). Varianti bianca, rossa, nera.
#   cuccia             la cuccia di assi col tetto a due falde, la ciotola, il paletto con la catena (punto catena:
#                      il cane gira attorno a lui, la catena è lunga 2,5).
#   cane-cortile       il cane da guardia, grosso, col collare: pezzi testa, coda, zampa-as, zampa-ad, zampa-ps,
#                      zampa-pd (come il cane randagio). Colore colore_pelo. Varianti fermo, abbaia (la bocca aperta,
#                      la testa in su).
#   motocoltivatore    il motocoltivatore a due ruote col motore davanti (+x) e le stegole lunghe dietro (-x);
#                      colore colore_motore. Punto stegole (dove si spinge).
#   moto-sidecar       la vecchia moto col sidecar a destra (+z): colore colore_moto. Punti sella, sidecar, manubrio.
import math, random, builtins
import bpy
from mathutils import Matrix, Vector
from arsenale import G, gempty, tagged
import vk
from vk import gcol, cols_box, slab, tri
fk = builtins.fk

WOOD = (0.48, 0.3, 0.16)
WOOD_D = (0.34, 0.2, 0.1)
WOOD_L = (0.62, 0.45, 0.28)
WOOD_G = (0.5, 0.47, 0.42)  # legno vecchio, grigio
IRON = (0.15, 0.15, 0.16)
METAL = (0.45, 0.46, 0.48)
RUST = (0.45, 0.25, 0.12)
BRICK = (0.62, 0.3, 0.2)
CONC = (0.58, 0.56, 0.51)
WHITE = (0.9, 0.88, 0.82)
TAR = (0.18, 0.18, 0.2)
RED = (0.7, 0.16, 0.12)
YEL = (0.85, 0.65, 0.2)
CLOTH = (0.42, 0.38, 0.3)
BLANKET = (0.5, 0.18, 0.15)


def boardwall_z(g, x0, x1, z0, z1, y0, y1, holes, rnd, color, w=0.18):
    """parete di assi verticali che corre lungo z (spessa da x0 a x1), coi buchi (z0, z1, y0, y1)"""
    for a, b, s0, s1 in vk.split_wall(z0, z1, y0, y1, holes):
        z = a
        while z < b - 0.01:
            e = min(z + w, b)
            f = rnd.uniform(0.85, 1.12)
            c = tuple(v * f for v in color)
            g.box(x0, x1, s0, s1, z + 0.004, e - 0.004, c)
            z = e


def boardwall_x(g, z0, z1, x0, x1, y0, y1, holes, rnd, color, w=0.18):
    """parete di assi verticali che corre lungo x (spessa da z0 a z1)"""
    for a, b, s0, s1 in vk.split_wall(x0, x1, y0, y1, holes):
        x = a
        while x < b - 0.01:
            e = min(x + w, b)
            f = rnd.uniform(0.85, 1.12)
            c = tuple(v * f for v in color)
            g.box(x + 0.004, e - 0.004, s0, s1, z0, z1, c)
            x = e


def chain(g, a, b, sag, n=10, r=0.012):
    """una catena che pende fra a e b (anelli come tubetti alternati)"""
    pts = []
    for i in range(n + 1):
        t = i / n
        p = [a[j] + (b[j] - a[j]) * t for j in range(3)]
        p[1] -= sag * 4 * t * (1 - t)
        pts.append(p)
    for i, (p, q) in enumerate(zip(pts, pts[1:])):
        g.tube(p, q, r, METAL if i % 2 else (0.35, 0.36, 0.38), seg=4)


def padlock(g, c, open_=False):
    """il lucchetto: corpo d'ottone e l'arco di ferro"""
    x, y, z = c
    g.box(x - 0.015, x + 0.015, y - 0.07, y, z - 0.035, z + 0.035, (0.7, 0.55, 0.25))
    if open_:
        g.tube((x, y, z - 0.02), (x, y + 0.06, z - 0.02), 0.006, METAL, seg=4)
        g.tube((x, y + 0.06, z - 0.02), (x, y + 0.06, z + 0.03), 0.006, METAL, seg=4)
    else:
        for zz in (-0.02, 0.02):
            g.tube((x, y, z + zz), (x, y + 0.045, z + zz), 0.006, METAL, seg=4)
        g.tube((x, y + 0.045, z - 0.02), (x, y + 0.045, z + 0.02), 0.006, METAL, seg=4)


# ============================================================ steccato-villetta
def steccato():
    for i, v in enumerate(('dritto', 'rotto')):
        r, col = fk.root('steccato-villetta-' + v, i * 1.2)
        rnd = random.Random(2000)
        P = fk.Part(2000)
        g = G(P)
        H = 1.3
        for zz in (-1.0, 1.0):  # i pali
            g.box(-0.1, 0.0, 0.0, H + 0.1, zz - 0.05, zz + 0.05, WOOD_G)
        for yy in (0.3, 1.05):  # le traverse, dietro
            g.box(-0.08, -0.02, yy, yy + 0.08, -1.0, 1.0, WOOD_G)
        P.make('steccato', r, col)
        C = fk.Part(2001)
        gc = G(C)
        z = -0.95
        k = 0
        while z < 0.93:
            h = H + rnd.uniform(-0.06, 0.04)
            if v == 'rotto' and k == 6:
                # l'asse caduta, per terra davanti
                gc.box(0.05, 0.15, 0.0, 0.025, z - 0.5, z + 0.6, (0.6, 0.6, 0.55), rot=(0, 0.3, 0))
            elif v == 'rotto' and k == 7:
                gc.box(0.0, 0.025, 0.05, h, z, z + 0.1, (0.6, 0.6, 0.55), rot=(0.25, 0, 0))
            else:
                gc.box(0.0, 0.025, 0.05, h, z, z + 0.1, (0.6, 0.6, 0.55))
                gc.box(0.0, 0.025, h, h + 0.05, z + 0.02, z + 0.08, (0.6, 0.6, 0.55))  # la punta
            z += 0.14
            k += 1
        C.make('colore_steccato', r, col)
        gcol('col_steccato', -0.1, 0.03, 0.0, H, -1.0, 1.0, r, col)
    return []


# ============================================================ cancello-villetta
def leaf(gc, z_hinge, sign, rnd):
    """un'anta di lamiera larga 1,55 (dal perno verso il centro), alta 1,8, col sole a raggi sopra"""
    W = 1.55
    z0, z1 = (z_hinge, z_hinge + W) if sign > 0 else (z_hinge - W, z_hinge)
    # il telaio di tubo e la lamiera
    for zz in (z0 + 0.03, z1 - 0.03):
        gc.box(-0.03, 0.03, 0.08, 1.85, zz - 0.03, zz + 0.03, IRON)
    for yy in (0.1, 1.3, 1.83):
        gc.box(-0.03, 0.03, yy - 0.03, yy + 0.03, z0, z1, IRON)
    return z0, z1


def cancello():
    for i, v in enumerate(('chiuso', 'aperto')):
        r, col = fk.root('cancello-villetta-' + v, i * 4.0)
        rnd = random.Random(2010)
        P = fk.Part(2010)
        g = G(P)
        # i pilastri di mattoni intonacati a metà, col cappello
        for zc in (-1.78, 1.78):
            g.box(-0.18, 0.18, 0.0, 2.05, zc - 0.18, zc + 0.18, BRICK)
            g.box(-0.185, 0.185, 0.0, 0.9, zc - 0.185, zc + 0.185, (0.75, 0.73, 0.68))
            g.box(-0.24, 0.24, 2.05, 2.12, zc - 0.24, zc + 0.24, CONC)
            g.tube((0.0, 2.12, zc), (0.0, 2.32, zc), 0.12, CONC, r1=0.02, seg=8)
            for yy in (0.25, 1.65):  # i cardini
                g.tube((0.0, yy, zc - 0.2 * (1 if zc > 0 else -1)), (0.0, yy + 0.08, zc - 0.2 * (1 if zc > 0 else -1)), 0.02, IRON, seg=5)
        gcol('col_pilastro_s', -0.18, 0.18, 0.0, 2.12, -1.96, -1.6, r, col)
        gcol('col_pilastro_d', -0.18, 0.18, 0.0, 2.12, 1.6, 1.96, r, col)
        P.make('pilastri', r, col)
        for side, zh, sign in (('s', -1.58, 1), ('d', 1.58, -1)):
            F = fk.Part(2011 + (side == 'd'))
            gf = G(F)
            z0, z1 = leaf(gf, zh, sign, rnd)
            # le punte di ferro in cima
            zz = z0 + 0.1
            while zz < z1 - 0.05:
                gf.tube((0.0, 1.86, zz), (0.0, 1.98, zz), 0.012, IRON, r1=0.002, seg=4)
                zz += 0.13
            if v == 'aperto' and side == 's':
                # la catena e il lucchetto aperto, appesi all'anta vicino al bordo libero
                chain(gf, (0.05, 1.1, z1 - 0.15), (0.05, 0.78, z1 - 0.12), 0.02, n=6)
                padlock(gf, (0.06, 0.76, z1 - 0.12), open_=True)
            K = fk.Part(2013 + (side == 'd'))
            gk = G(K)
            gk.box(-0.012, 0.012, 0.13, 1.27, z0 + 0.06, z1 - 0.06, (0.3, 0.5, 0.4))
            # il sole a raggi della parte alta, mezzo cerchio verso il centro
            gk.box(-0.012, 0.012, 1.33, 1.8, z0 + 0.06, z1 - 0.06, (0.3, 0.5, 0.4))
            S = fk.Part(2015 + (side == 'd'))
            gs = G(S)
            cz = z1 - 0.06 if sign > 0 else z0 + 0.06
            for k in range(7):
                ang = (k + 0.5) / 7 * math.pi / 2
                ez = cz - sign * 0.55 * math.cos(ang)
                ey = 1.33 + 0.55 * math.sin(ang) * 0.85
                gs.tube((0.016, 1.33, cz), (0.016, ey, ez), 0.012, YEL, seg=4)
                gs.tube((-0.016, 1.33, cz), (-0.016, ey, ez), 0.012, YEL, seg=4)
            gs.box(-0.018, 0.018, 1.33, 1.43, cz - 0.12, cz + 0.12, YEL)
            pv = (0.0, 0.0, zh)
            ob = tagged(F, 'anta_' + side, pv, r, col)
            kob = K.make('colore_cancello', ob.parent, col)
            kob.matrix_parent_inverse = ob.parent.matrix_world.inverted()
            sob = S.make('sole_' + side, ob.parent, col)
            sob.matrix_parent_inverse = ob.parent.matrix_world.inverted()
            if v == 'aperto':
                # verso dentro (-x): l'anta s gira -90° su z di Blender, la d +90°
                ob.parent.rotation_euler = (0, 0, -math.pi / 2 if side == 's' else math.pi / 2)
                gcol('col_anta_' + side, -1.55, 0.0, 0.0, 1.9, zh - 0.04, zh + 0.04, r, col)
        # la catena col lucchetto
        L = fk.Part(2017)
        gl = G(L)
        if v == 'chiuso':
            gcol('col_ante', -0.04, 0.04, 0.0, 1.9, -1.58, 1.58, r, col)
            for zz in (-0.06, 0.06):
                gl.tube((0.05, 1.05, -0.08), (0.05, 1.05, 0.08), 0.012, METAL, seg=4)
            chain(gl, (0.05, 1.08, -0.1), (0.05, 1.08, 0.1), 0.12, n=6)
            padlock(gl, (0.07, 0.98, 0.0))
            gempty('punto_lucchetto', (0.08, 0.95, 0.0), r, col)
            L.make('lucchetto', r, col)
        else:
            # la catena e il lucchetto aperto restano appesi all'anta s (fatti con lei, più su)
            gempty('punto_lucchetto', (-1.45, 0.95, -1.58), r, col)
    return []


# ============================================================ capanno
def capanno():
    for i, v in enumerate(('chiuso', 'aperto')):
        r, col = fk.root('capanno-' + v, i * 4.0)
        rnd = random.Random(2020)
        P = fk.Part(2020)
        g = G(P)
        DX, DZ, T = 1.2, 1.5, 0.04
        HF, HB = 2.4, 2.0  # alto davanti e dietro (il tetto scende verso -x)
        DOOR = (-0.45, 0.45, 0.05, 1.95)
        WIN = (0.55, 1.1, 1.2, 1.6)
        # il pavimento di assi su due travetti
        g.box(-DX, DX, 0.0, 0.12, -DZ, DZ, WOOD_D)
        g.box(-DX, DX, 0.12, 0.15, -DZ, DZ, WOOD_G)
        boardwall_z(g, DX - T, DX, -DZ, DZ, 0.15, HF, [DOOR, WIN], rnd, WOOD_G)
        boardwall_z(g, -DX, -DX + T, -DZ, DZ, 0.15, HB, [], rnd, WOOD_G)
        for zz in (-DZ, DZ - T):
            boardwall_x(g, zz, zz + T, -DX, DX, 0.15, HB, [], rnd, WOOD_G)
            # il triangolo sopra, fra dietro e davanti
            tri(P, ((-DX, HB, zz + T / 2), (DX, HB, zz + T / 2), (DX, HF, zz + T / 2)), WOOD_G)
            tri(P, ((-DX, HB, zz + T / 2 + 0.01), (DX, HF, zz + T / 2 + 0.01), (DX, HB, zz + T / 2 + 0.01)), WOOD_G)
        # i montanti agli spigoli e la cornice della porta
        for xx in (-DX, DX - 0.08):
            for zz in (-DZ, DZ - 0.08):
                g.box(xx, xx + 0.08, 0.0, HF if xx > 0 else HB, zz, zz + 0.08, WOOD_D)
        g.box(DX, DX + 0.03, DOOR[3], DOOR[3] + 0.06, DOOR[0] - 0.06, DOOR[1] + 0.06, WOOD_D)
        # la finestrella col vetro sporco e la croce
        g.box(DX - 0.02, DX + 0.02, WIN[2] - 0.04, WIN[2], WIN[0], WIN[1], WOOD_D)
        g.box(DX - 0.02, DX + 0.02, WIN[2], WIN[3], (WIN[0] + WIN[1]) / 2 - 0.015, (WIN[0] + WIN[1]) / 2 + 0.015, WOOD_D)
        V = fk.Part(2021)
        G(V).box(DX - 0.01, DX, WIN[2], WIN[3], WIN[0], WIN[1], (0.35, 0.4, 0.38))
        V.make('vetro_finestra', r, col)
        # il tetto: cartone catramato sulle assi, sporge
        th = math.atan2(HF - HB, 2 * DX)
        slab(P, ((-DX - 0.25, HB - 0.25 * math.tan(th) + 0.04, DZ + 0.2), (DX + 0.3, HF + 0.3 * math.tan(th) + 0.04, DZ + 0.2),
                 (DX + 0.3, HF + 0.3 * math.tan(th) + 0.04, -DZ - 0.2), (-DX - 0.25, HB - 0.25 * math.tan(th) + 0.04, -DZ - 0.2)), 0.05, TAR)
        # un mattone sul tetto, contro il vento
        g.cbox(0.2, HB + (HF - HB) * (1.4 / 2.4) + 0.1, 0.6, 0.25, 0.07, 0.12, BRICK, rot=(0, 0.4, th))
        # dentro: la branda del nonno lungo il muro dietro
        bx = -DX + 0.5
        for zz in (-1.0, 0.9):
            for xx in (bx - 0.35, bx + 0.35):
                g.tube((xx, 0.15, zz), (xx, 0.55, zz), 0.015, METAL, seg=5)
        for xx in (bx - 0.35, bx + 0.35):
            g.tube((xx, 0.52, -1.05), (xx, 0.52, 0.95), 0.018, METAL, seg=5)
        g.box(bx - 0.36, bx + 0.36, 0.52, 0.56, -1.0, 0.9, CLOTH)
        g.box(bx - 0.34, bx + 0.34, 0.56, 0.66, -1.0, 0.9, (0.6, 0.55, 0.45))  # il materasso sottile
        g.box(bx - 0.38, bx + 0.38, 0.62, 0.69, -0.6, 0.85, BLANKET)  # la coperta di lana
        g.blob(bx, 0.72, -0.8, 0.22, 0.07, 0.15, WHITE)  # il cuscino
        gempty('punto_branda', (bx, 0.66, -0.1), r, col)
        gcol('col_branda', bx - 0.38, bx + 0.38, 0.15, 0.66, -1.05, 0.95, r, col)
        # gli attrezzi appesi al muro s (dentro), i sacchi, la tanica
        zi = -DZ + T + 0.02
        for k, (xx, kind) in enumerate(((0.75, 'zappa'), (0.35, 'rastrello'), (-0.05, 'falce'))):
            g.tube((xx, 0.3, zi + 0.02), (xx, 1.75, zi + 0.02), 0.016, WOOD_L, seg=5)
            if kind == 'zappa':
                g.box(xx - 0.09, xx + 0.09, 0.2, 0.32, zi, zi + 0.03, METAL)
            elif kind == 'rastrello':
                g.box(xx - 0.18, xx + 0.18, 0.28, 0.31, zi, zi + 0.05, METAL)
                for t in range(7):
                    g.box(xx - 0.17 + t * 0.055, xx - 0.16 + t * 0.055, 0.2, 0.28, zi + 0.02, zi + 0.04, METAL)
            else:
                g.tube((xx, 1.75, zi + 0.04), (xx + 0.45, 1.55, zi + 0.04), 0.012, METAL, seg=4)
        g.box(0.1, 0.4, 1.95, 1.97, zi - 0.01, zi + 0.25, WOOD_D)  # la mensola coi barattoli di chiodi
        for k in range(3):
            g.tube((0.15 + k * 0.1, 1.97, zi + 0.12), (0.15 + k * 0.1, 2.07, zi + 0.12), 0.035, RUST, seg=7)
        for k in range(3):  # i sacchi di patate e di concime
            g.blob(0.6 + k * 0.05, 0.42, DZ - 0.35 - k * 0.45, 0.22, 0.28, 0.2, (0.7, 0.62, 0.45) if k != 1 else (0.3, 0.45, 0.35))
        g.box(0.8, 1.0, 0.15, 0.5, 0.35, 0.6, (0.55, 0.15, 0.12))  # la tanica della benzina
        gcol('col_sacchi', 0.35, 0.85, 0.15, 0.7, DZ - 1.4, DZ - 0.1, r, col)
        P.make('capanno', r, col)
        # le pareti come scatole d'urto
        for k, (a, b, s0, s1) in enumerate(vk.split_wall(-DZ, DZ, 0.0, HF, [DOOR])):
            gcol(f'col_davanti{k}', DX - T, DX, s0, s1, a, b, r, col)
        gcol('col_dietro', -DX, -DX + T, 0.0, HB, -DZ, DZ, r, col)
        gcol('col_fianco_s', -DX, DX, 0.0, HB, -DZ, -DZ + T, r, col)
        gcol('col_fianco_d', -DX, DX, 0.0, HB, DZ - T, DZ, r, col)
        cols_box('col_tetto', (0.0, (HF + HB) / 2 + 0.05, 0.0), (2 * DX + 0.5, 0.06, 2 * DZ + 0.4), r, col, rz=th)
        gcol('col_pavimento', -DX, DX, 0.0, 0.15, -DZ, DZ, r, col)
        # la porta di assi con le traverse a Z, il chiavistello e il lucchetto
        D = fk.Part(2022)
        gd = G(D)
        boardwall_z(gd, DX, DX + 0.03, DOOR[0], DOOR[1], DOOR[2], DOOR[3], [], rnd, WOOD_L, w=0.15)
        for yy in (0.35, 1.65):
            gd.box(DX + 0.03, DX + 0.06, yy, yy + 0.1, DOOR[0] + 0.03, DOOR[1] - 0.03, WOOD)
        gd.box(DX + 0.03, DX + 0.06, 0.4, 1.7, -0.06, 0.06, WOOD, rot=(0.83, 0, 0))
        gd.box(DX + 0.06, DX + 0.08, 1.0, 1.04, 0.2, 0.42, IRON)
        padlock(gd, (DX + 0.1, 1.0, 0.36), open_=(v == 'aperto'))
        ob = tagged(D, 'porta', (DX + 0.015, 0.0, DOOR[0]), r, col)
        if v == 'aperto':
            ob.parent.rotation_euler = (0, 0, math.radians(100))  # verso fuori (+x)
        else:
            gcol('col_porta', DX - 0.01, DX + 0.06, 0.0, DOOR[3], DOOR[0], DOOR[1], r, col)
        gempty('punto_porta', (DX + 0.4, 0.0, 0.0), r, col)
    return []


# ============================================================ pollaio
def pollaio():
    r, col = fk.root('pollaio', 0.0)
    rnd = random.Random(2030)
    P = fk.Part(2030)
    g = G(P)
    # la casetta sulle zampe (dietro, -x), 1,4 × 1,6
    X0, X1, Z0, Z1, Y0, Y1 = -1.9, -0.5, -0.8, 0.8, 0.5, 1.5
    for xx in (X0 + 0.05, X1 - 0.05):
        for zz in (Z0 + 0.05, Z1 - 0.05):
            g.box(xx - 0.04, xx + 0.04, 0.0, Y0, zz - 0.04, zz + 0.04, WOOD_D)
    g.box(X0, X1, Y0, Y0 + 0.05, Z0, Z1, WOOD_D)
    boardwall_z(g, X1 - 0.03, X1, Z0, Z1, Y0, Y1, [(-0.15, 0.15, Y0, Y0 + 0.35)], rnd, WOOD_G, w=0.16)
    boardwall_z(g, X0, X0 + 0.03, Z0, Z1, Y0, Y1 - 0.2, [], rnd, WOOD_G, w=0.16)
    for zz in (Z0, Z1 - 0.03):
        boardwall_x(g, zz, zz + 0.03, X0, X1, Y0, Y1 - 0.2, [], rnd, WOOD_G, w=0.16)
        tri(P, ((X0, Y1 - 0.2, zz + 0.015), (X1, Y1 - 0.2, zz + 0.015), (X1, Y1, zz + 0.015)), WOOD_G)
        tri(P, ((X0, Y1 - 0.2, zz + 0.025), (X1, Y1, zz + 0.025), (X1, Y1 - 0.2, zz + 0.025)), WOOD_G)
    slab(P, ((X0 - 0.15, Y1 - 0.24, Z1 + 0.12), (X1 + 0.15, Y1 + 0.04, Z1 + 0.12), (X1 + 0.15, Y1 + 0.04, Z0 - 0.12),
             (X0 - 0.15, Y1 - 0.24, Z0 - 0.12)), 0.04, (0.55, 0.5, 0.45))  # la lamiera ondulata del tetto
    for k in range(9):
        zz = Z0 - 0.1 + k * (Z1 - Z0 + 0.2) / 8
        g.tube((X0 - 0.15, Y1 - 0.2 + 0.005, zz), (X1 + 0.15, Y1 + 0.08, zz), 0.015, (0.5, 0.46, 0.42), seg=4)
    # la scaletta delle galline, con i listelli
    ramp_len = math.hypot(0.75, Y0)
    a = math.atan2(Y0, 0.75)
    g.cbox(X1 + 0.375, Y0 / 2, 0.0, ramp_len, 0.03, 0.26, WOOD_L, rot=(0, 0, -a))
    for k in range(5):
        t = (k + 0.5) / 5
        g.cbox(X1 + 0.75 * (1 - t), Y0 * t + 0.025, 0.0, 0.03, 0.02, 0.26, WOOD_D, rot=(0, 0, -a))
    # la paglia sporca e il beverino nel recinto
    for k in range(10):
        g.cbox(rnd.uniform(-0.3, 1.2), 0.01, rnd.uniform(-1.1, 1.1), 0.3, 0.02, 0.2, (0.78, 0.68, 0.4), rot=(0, rnd.uniform(0, 3), 0))
    g.tube((0.6, 0.0, 0.7), (0.6, 0.06, 0.7), 0.18, (0.55, 0.56, 0.5), seg=10)
    g.tube((0.6, 0.06, 0.7), (0.6, 0.3, 0.7), 0.12, (0.6, 0.62, 0.58), seg=10)
    g.tube((0.2, 0.0, -0.8), (0.2, 0.08, -0.8), 0.15, RUST, seg=10)  # la ciotola del becchime
    # il recinto: pali e rete (da x -0,5 a 1,6, z ±1,3), alto 1,5
    RX0, RX1, RZ = -0.5, 1.6, 1.3
    posts = [(RX1, -RZ), (RX1, 0.0), (RX1, RZ), (0.55, -RZ), (0.55, RZ), (RX0, -RZ), (RX0, RZ)]
    for xx, zz in posts:
        g.box(xx - 0.04, xx + 0.04, 0.0, 1.55, zz - 0.04, zz + 0.04, WOOD_G)
    M = fk.Part(2031)
    gm = G(M)

    def net(p0, p1, h=1.5, step=0.12):
        """la rete a maglie: fili verticali e orizzontali fra p0 e p1"""
        L = math.hypot(p1[0] - p0[0], p1[1] - p0[1])
        n = max(1, int(L / step))
        for k in range(n + 1):
            t = k / n
            x, z = p0[0] + (p1[0] - p0[0]) * t, p0[1] + (p1[1] - p0[1]) * t
            gm.tube((x, 0.0, z), (x, h, z), 0.004, (0.55, 0.57, 0.58), seg=3)
        for k in range(int(h / step) + 1):
            y = k * step
            gm.tube((p0[0], y, p0[1]), (p1[0], y, p1[1]), 0.004, (0.55, 0.57, 0.58), seg=3)

    net((RX0, -RZ), (RX1, -RZ))
    net((RX0, RZ), (RX1, RZ))
    net((RX1, -RZ), (RX1, 0.0))
    net((RX0, -RZ), (RX0, Z0))
    net((RX0, Z1), (RX0, RZ))
    M.make('rete', r, col)
    # la porticina del recinto, da 0 a 0,9 su z, perno a z 0,9
    D = fk.Part(2032)
    gd = G(D)
    for zz in (0.05, 0.85):
        gd.box(RX1 - 0.02, RX1 + 0.02, 0.0, 1.45, zz - 0.02, zz + 0.02, WOOD_L)
    for yy in (0.05, 0.7, 1.4):
        gd.box(RX1 - 0.02, RX1 + 0.02, yy - 0.02, yy + 0.02, 0.05, 0.85, WOOD_L)
    for k in range(8):
        zz = 0.1 + k * 0.1
        gd.tube((RX1, 0.05, zz), (RX1, 1.4, zz), 0.004, (0.55, 0.57, 0.58), seg=3)
    gd.tube((RX1 + 0.03, 0.7, 0.08), (RX1 + 0.03, 0.75, 0.08), 0.02, IRON, seg=4)  # il fil di ferro che la chiude
    tagged(D, 'porta', (RX1, 0.0, 0.9), r, col)
    P.make('pollaio', r, col)
    gempty('punto_galline', (0.55, 0.0, 0.0), r, col)
    gempty('punto_porta', (RX1 + 0.4, 0.0, 0.45), r, col)
    gcol('col_casetta', X0, X1, 0.0, Y1, Z0, Z1, r, col)
    gcol('col_rete_s', RX0, RX1, 0.0, 1.55, -RZ - 0.03, -RZ + 0.03, r, col)
    gcol('col_rete_d', RX0, RX1, 0.0, 1.55, RZ - 0.03, RZ + 0.03, r, col)
    gcol('col_rete_davanti', RX1 - 0.03, RX1 + 0.03, 0.0, 1.55, -RZ, 0.0, r, col)
    gcol('col_rete_dietro_s', RX0 - 0.03, RX0 + 0.03, 0.0, 1.55, -RZ, Z0, r, col)
    gcol('col_rete_dietro_d', RX0 - 0.03, RX0 + 0.03, 0.0, 1.55, Z1, RZ, r, col)
    gcol('col_porticina', RX1 - 0.03, RX1 + 0.03, 0.0, 1.45, 0.0, 0.9, r, col)
    return [r]


# ============================================================ gallina
def gallina():
    COLS = {'bianca': ((0.92, 0.9, 0.84), (0.85, 0.82, 0.75)), 'rossa': ((0.6, 0.28, 0.12), (0.4, 0.18, 0.08)),
            'nera': ((0.16, 0.15, 0.16), (0.24, 0.24, 0.3))}
    for i, (v, (c, cd)) in enumerate(COLS.items()):
        r, col = fk.root('gallina-' + v, i * 0.6)
        P = fk.Part(2040)
        g = G(P)
        g.blob(0.0, 0.24, 0.02, 0.11, 0.11, 0.16, c, seg=10, rings=6)  # il corpo
        g.blob(0.0, 0.3, 0.14, 0.07, 0.1, 0.07, cd, seg=8, rings=5)  # la coda, dietro (+z)
        for s in (-1, 1):
            g.blob(s * 0.1, 0.25, 0.04, 0.025, 0.07, 0.11, cd, seg=6, rings=4)  # le ali
            g.tube((s * 0.04, 0.15, 0.03), (s * 0.04, 0.02, 0.02), 0.008, YEL, seg=4)
            for dz in (-0.04, 0.0):
                g.tube((s * 0.04, 0.01, 0.02), (s * 0.04 + s * dz * 0.3, 0.005, 0.02 + dz - 0.02), 0.005, YEL, seg=3)
        P.make('gallina', r, col)
        H = fk.Part(2041)
        gh = G(H)
        gh.blob(0.0, 0.34, -0.1, 0.05, 0.08, 0.05, c, seg=8, rings=5)  # il collo
        gh.blob(0.0, 0.4, -0.12, 0.045, 0.045, 0.05, c, seg=8, rings=5)  # la testa
        gh.box(-0.008, 0.008, 0.43, 0.48, -0.15, -0.09, RED)  # la cresta
        gh.box(-0.01, 0.01, 0.35, 0.38, -0.16, -0.14, RED)  # i bargigli
        gh.tube((0.0, 0.395, -0.16), (0.0, 0.39, -0.2), 0.012, YEL, r1=0.002, seg=4)  # il becco
        for s in (-1, 1):
            gh.blob(s * 0.04, 0.41, -0.14, 0.008, 0.008, 0.008, (0.05, 0.05, 0.05), seg=5, rings=3)
        tagged(H, 'testa', (0.0, 0.3, -0.06), r, col)
        gcol('col_gallina', -0.1, 0.1, 0.0, 0.42, -0.18, 0.2, r, col)
    return []


# ============================================================ cuccia
def cuccia():
    r, col = fk.root('cuccia', 0.0)
    rnd = random.Random(2050)
    P = fk.Part(2050)
    g = G(P)
    W2, D2, H = 0.45, 0.55, 0.75  # mezza larghezza (z), mezza profondità (x), muri
    g.box(-D2, D2, 0.0, 0.08, -W2, W2, WOOD_D)
    boardwall_z(g, D2 - 0.03, D2, -W2, W2, 0.08, H, [(-0.2, 0.2, 0.08, 0.55)], rnd, WOOD, w=0.12)
    boardwall_z(g, -D2, -D2 + 0.03, -W2, W2, 0.08, H, [], rnd, WOOD, w=0.12)
    for zz in (-W2, W2 - 0.03):
        boardwall_x(g, zz, zz + 0.03, -D2, D2, 0.08, H, [], rnd, WOOD, w=0.12)
    for xx in (-D2 + 0.015, D2 - 0.015):
        tri(P, ((xx, H, -W2), (xx, H, W2), (xx, H + 0.35, 0.0)), WOOD)
        tri(P, ((xx, H, W2), (xx, H, -W2), (xx, H + 0.35, 0.0)), WOOD)
    for s in (-1, 1):  # le due falde di cartone catramato
        slab(P, ((-D2 - 0.1, H + 0.38, 0.0), (D2 + 0.12, H + 0.38, 0.0), (D2 + 0.12, H - 0.05, s * (W2 + 0.12)),
                 (-D2 - 0.1, H - 0.05, s * (W2 + 0.12))), 0.03, TAR)
    g.box(-D2 + 0.05, D2 - 0.05, 0.08, 0.14, -W2 + 0.05, W2 - 0.05, (0.7, 0.6, 0.35))  # la paglia dentro
    g.box(D2, D2 + 0.005, 0.58, 0.66, -0.12, 0.12, (0.85, 0.82, 0.72))  # la tavoletta col nome, scritto a mano
    # la ciotola ammaccata e l'osso
    g.tube((D2 + 0.45, 0.0, 0.45), (D2 + 0.45, 0.07, 0.45), 0.13, (0.5, 0.52, 0.55), r1=0.15, seg=10)
    g.tube((D2 + 0.45, 0.06, 0.45), (D2 + 0.45, 0.065, 0.45), 0.12, (0.75, 0.72, 0.62), seg=10)
    g.tube((D2 + 0.3, 0.02, -0.5), (D2 + 0.45, 0.02, -0.38), 0.02, WHITE, seg=5)
    # il paletto della catena, piantato davanti a destra, e la catena che va fin dentro
    px, pz = D2 + 0.25, -0.45
    g.tube((px, 0.0, pz), (px, 0.35, pz), 0.03, RUST, seg=6)
    g.tube((px, 0.33, pz), (px, 0.33, pz + 0.001), 0.05, RUST, seg=6)
    chain(g, (px, 0.3, pz), (D2 - 0.1, 0.12, -0.05), 0.0, n=8)
    chain(g, (px, 0.3, pz), (px + 0.4, 0.02, pz + 0.3), 0.05, n=6)
    gempty('punto_catena', (px, 0.3, pz), r, col)
    gempty('punto_dentro', (0.0, 0.14, 0.0), r, col)
    P.make('cuccia', r, col)
    gcol('col_cuccia', -D2, D2, 0.0, H + 0.3, -W2, W2, r, col)
    return [r]


# ============================================================ cane-cortile
def cane():
    for i, v in enumerate(('fermo', 'abbaia')):
        r, col = fk.root('cane-cortile-' + v, i * 1.2)
        P = fk.Part(2060)
        g = G(P)
        C, CD = (0.55, 0.42, 0.28), (0.35, 0.26, 0.17)
        # il corpo, grosso, coi colori nel pezzo colore_pelo e le macchie scure a parte
        B = fk.Part(2061)
        gb = G(B)
        gb.blob(0.0, 0.55, 0.0, 0.17, 0.18, 0.4, C, seg=10, rings=6)
        gb.blob(0.0, 0.6, -0.28, 0.18, 0.2, 0.2, C, seg=10, rings=6)  # il petto
        B.make('colore_pelo', r, col)
        g.blob(0.0, 0.66, 0.1, 0.12, 0.1, 0.22, CD, seg=8, rings=5)  # la sella scura
        P.make('cane', r, col)
        # la testa (pezzo testa, perno sul collo)
        Hh = fk.Part(2062)
        gh = G(Hh)
        up = 0.08 if v == 'abbaia' else 0.0
        gh.blob(0.0, 0.8 + up, -0.45, 0.12, 0.12, 0.13, C, seg=10, rings=6)
        gh.blob(0.0, 0.76 + up, -0.58, 0.07, 0.06, 0.1, CD, seg=8, rings=5)  # il muso
        gh.blob(0.0, 0.79 + up, -0.67, 0.03, 0.025, 0.025, (0.05, 0.05, 0.05), seg=6, rings=3)  # il naso
        if v == 'abbaia':
            gh.blob(0.0, 0.69 + up, -0.58, 0.055, 0.025, 0.08, CD, seg=8, rings=4)  # la mascella giù
            gh.box(-0.035, 0.035, 0.715 + up, 0.73 + up, -0.64, -0.52, (0.7, 0.25, 0.25))  # la lingua
            for s in (-1, 1):
                gh.tube((s * 0.03, 0.74 + up, -0.63), (s * 0.03, 0.715 + up, -0.63), 0.006, WHITE, seg=3)
        for s in (-1, 1):
            gh.blob(s * 0.05, 0.86 + up, -0.55, 0.018, 0.018, 0.012, (0.05, 0.05, 0.05), seg=5, rings=3)
            gh.cbox(s * 0.11, 0.86 + up, -0.42, 0.03, 0.12, 0.08, CD, rot=(0.2, 0, s * 0.9))  # le orecchie a mezzo, che cadono di lato
        ring = [(0.13 * math.cos(a), 0.68 + 0.1 * math.sin(a), -0.36 + 0.04 * math.sin(a)) for a in [k * math.pi / 6 for k in range(13)]]
        for p, q in zip(ring, ring[1:]):
            gh.tube(p, q, 0.018, (0.6, 0.15, 0.12), seg=4)
        gh.tube((0.0, 0.58, -0.4), (0.0, 0.55, -0.42), 0.02, METAL, seg=5)  # l'anello della catena
        tagged(Hh, 'testa', (0.0, 0.68, -0.32), r, col)
        # le zampe (pezzi, perno in alto)
        for name, s, z in (('as', -1, -0.28), ('ad', 1, -0.28), ('ps', -1, 0.26), ('pd', 1, 0.26)):
            Z = fk.Part(2063)
            gz = G(Z)
            gz.tube((s * 0.1, 0.5, z), (s * 0.1, 0.06, z + (0.03 if z > 0 else 0.0)), 0.05, C, r1=0.04, seg=7)
            gz.blob(s * 0.1, 0.04, z - 0.03, 0.05, 0.04, 0.07, CD, seg=6, rings=4)
            tagged(Z, 'zampa-' + name, (s * 0.1, 0.5, z), r, col)
        # la coda arrotolata
        T = fk.Part(2064)
        gt = G(T)
        pts = [(0.0, 0.62, 0.38), (0.0, 0.75, 0.45), (0.0, 0.86, 0.42), (0.0, 0.88, 0.34)]
        for p, q in zip(pts, pts[1:]):
            gt.tube(p, q, 0.04, C, r1=0.035, seg=6)
        tagged(T, 'coda', (0.0, 0.62, 0.38), r, col)
        gempty('punto_collare', (0.0, 0.55, -0.42), r, col)
        gcol('col_cane', -0.2, 0.2, 0.0, 0.95, -0.7, 0.45, r, col)
    return []


# ============================================================ motocoltivatore
def motocoltivatore():
    r, col = fk.root('motocoltivatore', 0.0)
    P = fk.Part(2070)
    g = G(P)
    O = fk.Part(2071)
    go = G(O)
    # le due ruote coi tacchetti, asse a x 0,2
    for s in (-1, 1):
        zc = s * 0.36
        vk.wheel(g, (0.2, 0.3, zc), 0.3, 0.16, tire=(0.12, 0.12, 0.12), rim=(0.55, 0.15, 0.1))
        for k in range(12):  # i tacchetti a spina
            a = k * math.pi / 6
            g.cbox(0.2 + 0.3 * math.cos(a), 0.3 + 0.3 * math.sin(a), zc, 0.05, 0.05, 0.16, (0.12, 0.12, 0.12), rot=(0, 0, a))
    g.tube((0.2, 0.3, -0.45), (0.2, 0.3, 0.45), 0.03, IRON, seg=6)  # l'assale
    # il cambio e il telaio
    go.box(0.0, 0.45, 0.25, 0.6, -0.14, 0.14, (0.6, 0.15, 0.12))
    # il motore sopra e davanti, col serbatoio e il filtro dell'aria
    g.box(0.35, 0.8, 0.45, 0.8, -0.18, 0.18, (0.3, 0.3, 0.32))
    for k in range(6):  # le alette del cilindro
        g.box(0.4 + k * 0.05, 0.42 + k * 0.05, 0.55, 0.85, -0.2, 0.2, (0.38, 0.38, 0.4))
    go.box(0.3, 0.75, 0.85, 1.05, -0.16, 0.16, (0.6, 0.15, 0.12))  # il serbatoio
    g.tube((0.5, 1.05, 0.0), (0.5, 1.08, 0.0), 0.04, IRON, seg=6)
    g.tube((0.78, 0.75, 0.2), (0.78, 0.75, 0.35), 0.08, (0.2, 0.2, 0.2), seg=8)  # il filtro
    g.tube((0.8, 0.6, -0.2), (0.85, 0.95, -0.24), 0.03, RUST, seg=6)  # lo scarico
    g.box(0.82, 0.9, 0.2, 0.75, -0.25, 0.25, IRON)  # il paraurti davanti
    g.tube((0.95, 0.35, 0.0), (1.05, 0.35, 0.0), 0.03, IRON, seg=5)  # il gancio
    # le stegole lunghe dietro (-x), con le leve e il filo dell'acceleratore
    for s in (-1, 1):
        g.tube((0.0, 0.55, s * 0.1), (-1.1, 0.95, s * 0.3), 0.022, IRON, seg=6)
        g.tube((-1.1, 0.95, s * 0.3), (-1.3, 0.98, s * 0.33), 0.03, (0.1, 0.1, 0.1), seg=6)  # le manopole
        g.tube((-1.05, 0.98, s * 0.28), (-1.2, 1.05, s * 0.3), 0.008, METAL, seg=4)  # le leve
    g.tube((-0.5, 0.75, -0.18), (-0.5, 0.75, 0.18), 0.018, IRON, seg=5)
    g.tube((-1.1, 0.98, 0.3), (0.5, 0.8, 0.15), 0.004, (0.1, 0.1, 0.1), seg=3)
    # la fresa dietro, sporca di terra
    g.box(-0.4, -0.05, 0.1, 0.25, -0.3, 0.3, (0.3, 0.25, 0.2))
    for k in range(5):
        g.blob(-0.25 + 0.05 * k, 0.08, -0.2 + 0.1 * k, 0.06, 0.03, 0.05, (0.36, 0.28, 0.2), seg=5, rings=3)
    P.make('motocoltivatore', r, col)
    O.make('colore_motore', r, col)
    gempty('punto_stegole', (-1.2, 0.97, 0.0), r, col)
    gcol('col_corpo', -0.4, 1.05, 0.0, 1.1, -0.52, 0.52, r, col)
    cols_box('col_stegole', (-0.65, 0.78, 0.0), (1.3, 0.1, 0.7), r, col, rz=math.atan2(-0.4, 1.1))
    return [r]


# ============================================================ moto-sidecar
def sidecar():
    r, col = fk.root('moto-sidecar', 0.0)
    P = fk.Part(2080)
    g = G(P)
    O = fk.Part(2081)
    go = G(O)
    TIRE, RIM = (0.1, 0.1, 0.1), (0.55, 0.56, 0.58)
    # la moto: ruote a x ±0,72, z 0
    vk.wheel(g, (0.72, 0.32, 0.0), 0.32, 0.1, tire=TIRE, rim=RIM)
    vk.wheel(g, (-0.72, 0.32, 0.0), 0.32, 0.11, tire=TIRE, rim=RIM)
    # parafanghi colorati
    for xc in (0.72, -0.72):
        for k in range(7):
            a0 = math.pi * (0.1 + k * 0.12)
            a1 = a0 + math.pi * 0.12
            p = (xc + 0.38 * math.cos(a0), 0.32 + 0.38 * math.sin(a0), 0.0)
            q = (xc + 0.38 * math.cos(a1), 0.32 + 0.38 * math.sin(a1), 0.0)
            go.box(min(p[0], q[0]) - 0.01, max(p[0], q[0]) + 0.01, min(p[1], q[1]) - 0.01, max(p[1], q[1]) + 0.01, -0.07, 0.07, (0.25, 0.32, 0.22))
    # la forcella e il manubrio largo
    for s in (-1, 1):
        g.tube((0.72, 0.32, s * 0.08), (0.5, 0.95, s * 0.09), 0.025, METAL, seg=6)
    g.tube((0.45, 1.02, -0.38), (0.45, 1.02, 0.38), 0.016, METAL, seg=6)
    for s in (-1, 1):
        g.tube((0.45, 1.02, s * 0.33), (0.45, 1.02, s * 0.42), 0.022, (0.1, 0.1, 0.1), seg=6)
    g.tube((0.52, 0.93, 0.0), (0.6, 0.93, 0.0), 0.08, (0.85, 0.85, 0.75), seg=10)  # il faro
    g.tube((0.6, 0.93, 0.0), (0.61, 0.93, 0.0), 0.07, (0.95, 0.92, 0.7), seg=10)
    # il serbatoio, il motore a cilindri contrapposti, la sella
    go.blob(0.18, 0.88, 0.0, 0.3, 0.12, 0.15, (0.25, 0.32, 0.22), seg=10, rings=5)
    g.box(-0.15, 0.3, 0.3, 0.6, -0.14, 0.14, (0.35, 0.35, 0.37))
    for s in (-1, 1):
        g.tube((0.15, 0.45, s * 0.1), (0.15, 0.45, s * 0.36), 0.08, (0.45, 0.45, 0.47), seg=10)
        for k in range(4):
            g.tube((0.15, 0.45, s * (0.18 + k * 0.05)), (0.15, 0.45, s * (0.2 + k * 0.05)), 0.1, (0.4, 0.4, 0.42), seg=10)
        g.tube((0.15, 0.4, s * 0.3), (-0.9, 0.3, s * 0.22), 0.03, METAL, seg=6)  # gli scarichi
    g.box(-0.5, 0.0, 0.78, 0.86, -0.13, 0.13, (0.15, 0.1, 0.08))  # la sella
    g.box(-0.75, -0.5, 0.75, 0.82, -0.12, 0.12, (0.15, 0.1, 0.08))  # il sellino dietro
    g.tube((-0.9, 0.32, 0.0), (-0.2, 0.72, 0.0), 0.03, IRON, seg=6)  # il telaio
    g.tube((-0.2, 0.72, 0.0), (0.45, 0.85, 0.0), 0.03, IRON, seg=6)
    # il sidecar a destra (+z): la barchetta, la ruota, il parabrezza, la coperta
    SZ = 0.75
    vk.wheel(g, (-0.3, 0.27, SZ + 0.15), 0.27, 0.1, tire=TIRE, rim=RIM)
    go.blob(-0.1, 0.62, SZ, 0.85, 0.24, 0.3, (0.25, 0.32, 0.22), seg=12, rings=6)
    g.blob(-0.25, 0.8, SZ, 0.35, 0.05, 0.22, (0.05, 0.05, 0.05), seg=10, rings=3)  # il buco per sedersi
    g.box(-0.4, -0.15, 0.78, 0.83, SZ - 0.2, SZ + 0.2, (0.35, 0.28, 0.2))  # la coperta piegata
    g.tube((-0.5, 0.86, SZ), (-0.48, 1.05, SZ), 0.2, (0.15, 0.1, 0.08), r1=0.18, seg=10)  # lo schienale
    for zz in (SZ - 0.2, SZ + 0.2):
        g.tube((0.2, 0.84, zz), (0.15, 1.05, zz), 0.008, METAL, seg=4)
    V = fk.Part(2082)
    G(V).box(0.13, 0.16, 0.84, 1.06, SZ - 0.22, SZ + 0.22, (0.5, 0.55, 0.55), rot=(0, 0, 0.3))
    V.make('vetro_parabrezza', r, col)
    for xx in (0.3, -0.6):  # i bracci che lo tengono alla moto
        g.tube((xx, 0.4, 0.05), (xx, 0.45, SZ - 0.25), 0.025, IRON, seg=5)
    g.box(0.5, 0.75, 0.5, 0.56, SZ - 0.1, SZ + 0.1, (0.6, 0.6, 0.55))  # la ruota di scorta sul muso
    g.box(-1.05, -0.95, 0.5, 0.6, -0.1, 0.1, (0.7, 0.1, 0.1))  # il fanalino
    g.box(-1.0, -0.98, 0.35, 0.5, -0.1, 0.1, (0.85, 0.85, 0.8))  # la targa
    P.make('moto', r, col)
    O.make('colore_moto', r, col)
    gempty('punto_sella', (-0.25, 0.86, 0.0), r, col)
    gempty('punto_sidecar', (-0.25, 0.75, SZ), r, col)
    gempty('punto_manubrio', (0.45, 1.02, 0.0), r, col)
    gcol('col_moto', -1.05, 1.05, 0.0, 1.0, -0.22, 0.22, r, col)
    gcol('col_sidecar', -0.95, 0.75, 0.0, 0.86, 0.22, SZ + 0.3, r, col)
    return [r]


ASSETS = {'steccato-villetta': steccato, 'cancello-villetta': cancello, 'capanno': capanno, 'pollaio': pollaio,
          'gallina': gallina, 'cuccia': cuccia, 'cane-cortile': cane, 'motocoltivatore': motocoltivatore,
          'moto-sidecar': sidecar}


def run(base, only=None):
    return vk.run_assets(ASSETS, base, only)
