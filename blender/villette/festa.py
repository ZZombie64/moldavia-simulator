# Le villette (docs/design.md, «Le villette», colpo 2): la festa di matrimonio nel cortile. Coordinate del gioco:
# x avanti, y su, z; origine a terra. Si lancia: festa.run(cartella blender/, [id...]).
#   tendone          il tendone 10 (x) × 6 (z): pali di tubo, il telo a due falde (colore colore_telo), i lati
#                    aperti, i fili di lampadine sotto il telo e fra i pali. Varianti accese (luce_lampadine),
#                    spente. Punto centro (dove si balla in cerchio, fuori dalle tavole).
#   tavolata         la tavola lunga 4 m (lungo x) con la tovaglia, le panche dai due lati, piatti, bicchieri,
#                    bottiglie, pane, insalate, sarmale. Varianti apparecchiata, finita (piatti sporchi, bottiglie
#                    vuote, una rovesciata). Punti posto1…posto8 (dove ci si siede, sulle panche).
#   strumenti-banda  gli strumenti della banda, uno per variante: fisarmonica, tromba, tamburo. Origine nel punto
#                    dove si tiene in mano (o, il tamburo, dove sta appeso al fianco); davanti +x.
#   cuscino-regalo   il cuscino ricamato su cui si tengono le buste del regalo; varianti pieno (le buste sotto il
#                    nastro e nella federa), vuoto. Si porta in mano: punto presa.
#   maiale-arrosto   il maiale arrosto sul vassoio di latta, con la mela in bocca.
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
IRON = (0.15, 0.15, 0.16)
METAL = (0.55, 0.56, 0.58)
WHITE = (0.92, 0.9, 0.85)
CLOTH = (0.88, 0.86, 0.8)
RED = (0.72, 0.14, 0.12)
GOLD = (0.8, 0.62, 0.25)
BRASS = (0.78, 0.6, 0.28)
GLASS = (0.6, 0.7, 0.68)
WINE = (0.4, 0.05, 0.08)
BREAD = (0.78, 0.55, 0.3)


# ============================================================ tendone
def tendone():
    for i, v in enumerate(('accese', 'spente')):
        r, col = fk.root('tendone-' + v, i * 12.0)
        rnd = random.Random(3000)
        P = fk.Part(3000)
        g = G(P)
        X, Z, HS, HR = 5.0, 3.0, 2.5, 3.5  # mezza lunghezza, mezza larghezza, gronda, colmo
        xs = [-X, -X / 2, 0.0, X / 2, X]
        for xx in xs:
            for zz in (-Z, Z):
                g.tube((xx, 0.0, zz), (xx, HS, zz), 0.035, METAL, seg=6)
                g.box(xx - 0.12, xx + 0.12, 0.0, 0.03, zz - 0.12, zz + 0.12, (0.4, 0.4, 0.42))  # il piedino
                # i tiranti con la corda al picchetto
                zo = zz + (1.0 if zz > 0 else -1.0)
                g.tube((xx, HS, zz), (xx, 0.02, zo), 0.006, (0.75, 0.72, 0.6), seg=3)
                g.tube((xx, 0.0, zo), (xx, 0.18, zo), 0.015, WOOD_D, seg=4)
            if xx in (-X, X):  # i pali di testa, fino al colmo
                g.tube((xx, 0.0, 0.0), (xx, HR, 0.0), 0.035, METAL, seg=6)
            for zz in (-Z, Z):  # i puntoni dalla gronda al colmo
                g.tube((xx, HS, zz), (xx, HR, 0.0), 0.03, METAL, seg=6)
        for zz in (-Z, Z):
            g.tube((-X, HS, zz), (X, HS, zz), 0.03, METAL, seg=6)
        g.tube((-X, HR, 0.0), (X, HR, 0.0), 0.03, METAL, seg=6)
        P.make('tendone', r, col)
        # il telo a due falde e le frange a festoni sulla gronda
        T = fk.Part(3001)
        for s in (-1, 1):
            slab(T, ((-X - 0.1, HR + 0.05, 0.0), (X + 0.1, HR + 0.05, 0.0), (X + 0.1, HS + 0.02, s * (Z + 0.15)),
                     (-X - 0.1, HS + 0.02, s * (Z + 0.15))), 0.02, CLOTH)
        for xx in (-X - 0.1, X + 0.1):
            for s in (-1, 1):
                pts = ((xx, HS + 0.02, s * (Z + 0.15)), (xx, HR + 0.05, 0.0), (xx, HS + 0.02, 0.0))
                vk.tri(T, pts, CLOTH)
                vk.tri(T, (pts[0], pts[2], pts[1]), CLOTH)
        T.make('colore_telo', r, col)
        F = fk.Part(3002)
        gf = G(F)
        for s in (-1, 1):
            zz = s * (Z + 0.16)
            x = -X
            k = 0
            while x < X - 0.01:
                gf.box(x, x + 0.5, HS - 0.25, HS + 0.02, zz - 0.005, zz + 0.005, RED if k % 2 else WHITE, taper=0.0)
                x += 0.5
                k += 1
        F.make('frange', r, col)
        # i fili delle lampadine: lungo il colmo, lungo le gronde e a zig-zag fra le due gronde
        L = fk.Part(3003)
        gl = G(L)
        W = fk.Part(3004)
        gw = G(W)
        lines = [((-X, HR - 0.15, 0.0), (X, HR - 0.15, 0.0)), ((-X, HS - 0.1, -Z), (X, HS - 0.1, -Z)), ((-X, HS - 0.1, Z), (X, HS - 0.1, Z))]
        for k, xx in enumerate(xs[:-1]):
            lines.append(((xx, HS - 0.1, -Z), (xs[k + 1], HS - 0.1, Z)))
        bulb = (1.0, 0.85, 0.45) if v == 'accese' else (0.75, 0.72, 0.62)
        cols = [(1.0, 0.85, 0.45), (1.0, 0.45, 0.3), (0.5, 0.8, 0.45), (0.45, 0.6, 1.0)]
        for a, b in lines:
            n = int(math.dist(a, b) / 0.5)
            prev = a
            for j in range(1, n + 1):
                t = j / n
                p = (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t)
                gw.tube(prev, p, 0.004, IRON, seg=3)
                c = cols[j % 4] if v == 'accese' else bulb
                gl.blob(p[0], p[1] - 0.06, p[2], 0.035, 0.05, 0.035, c, seg=6, rings=4)
                prev = p
        W.make('fili', r, col)
        L.make('luce_lampadine' if v == 'accese' else 'lampadine', r, col)
        gempty('punto_centro', (0.0, 0.0, 0.0), r, col)
        for xx in xs:
            for zz in (-Z, Z):
                gcol(f'col_palo_{xx:+.1f}_{zz:+.0f}'.replace('.', '_'), xx - 0.05, xx + 0.05, 0.0, HS, zz - 0.05, zz + 0.05, r, col)
        for xx in (-X, X):
            gcol(f'col_palo_mezzo_{"s" if xx < 0 else "d"}', xx - 0.05, xx + 0.05, 0.0, HR, -0.05, 0.05, r, col)
    return []


# ============================================================ tavolata
def bottle(g, x, y, z, c, h=0.3, lying=False):
    if lying:
        g.tube((x - h / 2, y + 0.04, z), (x + h / 2 - 0.08, y + 0.04, z), 0.04, c, seg=8)
        g.tube((x + h / 2 - 0.08, y + 0.04, z), (x + h / 2, y + 0.04, z), 0.014, c, seg=6)
        return
    g.tube((x, y, z), (x, y + h * 0.65, z), 0.04, c, seg=8)
    g.tube((x, y + h * 0.65, z), (x, y + h, z), 0.04, c, r1=0.013, seg=8)


def tavolata():
    for i, v in enumerate(('apparecchiata', 'finita')):
        r, col = fk.root('tavolata-' + v, i * 3.0)
        rnd = random.Random(3010)
        P = fk.Part(3010)
        g = G(P)
        X, Z, H = 2.0, 0.45, 0.76
        # le gambe a cavalletto e il piano di assi
        for xx in (-X + 0.2, X - 0.2):
            for s in (-1, 1):
                g.tube((xx, 0.0, s * 0.35), (xx, H - 0.03, s * 0.2), 0.03, WOOD_D, seg=5)
        g.box(-X, X, H - 0.04, H - 0.01, -Z + 0.03, Z - 0.03, WOOD)
        # la tovaglia bianca che scende ai lati e il runner ricamato rosso in mezzo
        g.box(-X - 0.03, X + 0.03, H - 0.01, H, -Z - 0.03, Z + 0.03, CLOTH)
        for s in (-1, 1):
            g.box(-X - 0.03, X + 0.03, H - 0.25, H, s * (Z + 0.03) - 0.005, s * (Z + 0.03) + 0.005, CLOTH)
        for xx in (-X - 0.03, X + 0.03):
            g.box(xx - 0.005, xx + 0.005, H - 0.25, H, -Z - 0.03, Z + 0.03, CLOTH)
        g.box(-X + 0.1, X - 0.1, H, H + 0.003, -0.1, 0.1, RED)
        # le panche
        for s in (-1, 1):
            zb = s * 0.75
            g.box(-X, X, 0.42, 0.46, zb - 0.14, zb + 0.14, WOOD_L)
            for xx in (-X + 0.25, 0.0, X - 0.25):
                g.box(xx - 0.03, xx + 0.03, 0.0, 0.42, zb - 0.12, zb + 0.12, WOOD_D)
        P.make('tavola', r, col)
        # la roba sopra
        S = fk.Part(3011)
        gs = G(S)
        k = 0
        for s in (-1, 1):
            for j in range(4):
                xx = -X + 0.5 + j * 1.0
                zz = s * 0.3
                k += 1
                gs.tube((xx, H, zz), (xx, H + 0.012, zz), 0.13, WHITE, r1=0.12, seg=12)  # il piatto
                if v == 'apparecchiata':
                    gs.blob(xx, H + 0.03, zz, 0.06, 0.02, 0.05, (0.55, 0.62, 0.3), seg=6, rings=3)  # la sarma
                    gs.box(xx - 0.005, xx + 0.005, H + 0.0, H + 0.006, zz - s * 0.16, zz - s * 0.16 + 0.02, METAL)
                else:
                    gs.box(xx - 0.05, xx + 0.04, H + 0.012, H + 0.016, zz - 0.04, zz + 0.05, (0.6, 0.35, 0.2))  # gli avanzi
                    gs.box(xx + 0.02, xx + 0.12, H + 0.013, H + 0.018, zz - 0.02, zz - 0.005, METAL, rot=(0, 0.6, 0))  # la forchetta
                gx = xx + 0.2
                full = v == 'apparecchiata' or rnd.random() < 0.3
                gs.tube((gx, H, zz - s * 0.1), (gx, H + 0.1, zz - s * 0.1), 0.03, GLASS, seg=7)  # il bicchiere
                if full:
                    gs.tube((gx, H + 0.005, zz - s * 0.1), (gx, H + 0.07, zz - s * 0.1), 0.028, WINE, seg=7)
                gempty(f'punto_posto{k}', (xx, 0.46, s * 0.75), r, col)
        # in mezzo: pane, insalate, bottiglie, la caraffa
        for j, xx in enumerate((-1.6, -0.8, 0.0, 0.8, 1.6)):
            if j % 2 == 0:
                gs.blob(xx, H + 0.06, 0.0, 0.16, 0.07, 0.12, BREAD, seg=8, rings=4)  # la pagnotta (colac)
                for t in range(5):
                    gs.blob(xx + (t - 2) * 0.06, H + 0.12, 0.0, 0.04, 0.025, 0.08, (0.68, 0.45, 0.22), seg=5, rings=3)
            else:
                gs.tube((xx, H, 0.0), (xx, H + 0.06, 0.0), 0.12, (0.85, 0.85, 0.82), r1=0.16, seg=10)  # l'insalatiera
                if v == 'apparecchiata':
                    gs.blob(xx, H + 0.06, 0.0, 0.13, 0.04, 0.13, (0.85, 0.3, 0.2), seg=8, rings=3)
        for j, xx in enumerate((-1.2, -0.4, 0.4, 1.2)):
            c = (0.2, 0.35, 0.2) if j % 2 else (0.85, 0.88, 0.85)
            if v == 'finita' and j == 2:
                bottle(gs, xx, H, 0.12, c, lying=True)
            else:
                bottle(gs, xx, H, 0.12 if j % 2 else -0.12, c)
        gs.tube((0.4, H, -0.15), (0.4, H + 0.22, -0.15), 0.07, GLASS, r1=0.06, seg=10)  # la caraffa
        if v == 'apparecchiata':
            gs.tube((0.4, H + 0.005, -0.15), (0.4, H + 0.15, -0.15), 0.065, WINE, seg=10)
        else:
            gs.box(0.3, 0.75, H, H + 0.002, 0.05, 0.3, WINE)  # la macchia di vino sulla tovaglia
        S.make('tavola_roba', r, col)
        gcol('col_tavola', -X - 0.03, X + 0.03, 0.0, H, -Z - 0.03, Z + 0.03, r, col)
        for s in (-1, 1):
            gcol(f'col_panca_{"s" if s < 0 else "d"}', -X, X, 0.0, 0.46, s * 0.75 - 0.14, s * 0.75 + 0.14, r, col)
    return []


# ============================================================ strumenti-banda
def strumenti():
    for i, v in enumerate(('fisarmonica', 'tromba', 'tamburo')):
        r, col = fk.root('strumenti-banda-' + v, i * 1.0)
        P = fk.Part(3020 + i)
        g = G(P)
        if v == 'fisarmonica':
            # la tastiera a destra (+z), il mantice in mezzo (lungo z), i bassi a sinistra; tenuta per le cinghie
            g.box(-0.1, 0.1, -0.2, 0.2, 0.12, 0.2, RED)
            g.box(0.1, 0.12, -0.18, 0.18, 0.13, 0.17, WHITE)  # i tasti
            for k in range(9):
                y = -0.16 + k * 0.04
                g.box(0.12, 0.125, y, y + 0.02, 0.16, 0.175, (0.1, 0.1, 0.1))
            for k in range(7):  # le pieghe del mantice
                z = -0.12 + k * 0.035
                g.box(-0.095, 0.095, -0.19, 0.19, z, z + 0.02, (0.15, 0.15, 0.15) if k % 2 else RED)
            g.box(-0.1, 0.1, -0.2, 0.2, -0.2, -0.12, RED)
            for k in range(12):  # i bottoni dei bassi
                g.blob(-0.05 + (k % 3) * 0.05, -0.12 + (k // 3) * 0.07, -0.205, 0.012, 0.012, 0.008, WHITE, seg=5, rings=3)
            for zz in (-0.16, 0.16):
                g.box(-0.11, 0.1, 0.2, 0.205, zz - 0.02, zz + 0.02, GOLD)
            g.box(-0.13, -0.1, -0.15, 0.15, -0.16, -0.13, (0.25, 0.15, 0.1))  # le cinghie dietro
            g.box(-0.13, -0.1, -0.15, 0.15, 0.13, 0.16, (0.25, 0.15, 0.1))
            gempty('punto_presa', (-0.12, 0.0, 0.0), r, col)
        elif v == 'tromba':
            # la tromba lungo x: bocchino dietro (-x), campana davanti (+x); presa ai pistoni
            g.tube((-0.25, 0.0, 0.0), (0.2, 0.0, 0.0), 0.012, BRASS, seg=8)
            g.tube((0.2, 0.0, 0.0), (0.33, 0.0, 0.0), 0.012, BRASS, r1=0.065, seg=12)
            g.tube((-0.28, 0.0, 0.0), (-0.25, 0.0, 0.0), 0.012, (0.75, 0.75, 0.72), r1=0.006, seg=8)
            g.tube((-0.15, -0.06, 0.0), (0.15, -0.06, 0.0), 0.012, BRASS, seg=8)
            for xx in (-0.15, 0.15):
                g.tube((xx, -0.06, 0.0), (xx, 0.0, 0.0), 0.012, BRASS, seg=6)
            for k in range(3):
                xx = -0.04 + k * 0.035
                g.tube((xx, -0.07, 0.0), (xx, 0.06, 0.0), 0.013, BRASS, seg=8)
                g.tube((xx, 0.06, 0.0), (xx, 0.075, 0.0), 0.009, (0.85, 0.85, 0.8), seg=6)
            gempty('punto_presa', (-0.0, -0.03, 0.0), r, col)
        else:
            # il tamburo grande col piatto sopra, appeso di traverso: pelli a ±z, origine alla cinghia
            g.tube((0.0, 0.0, -0.17), (0.0, 0.0, 0.17), 0.3, RED, seg=16)
            for zz in (-0.175, 0.175):
                g.tube((0.0, 0.0, zz), (0.0, 0.0, zz + (0.005 if zz > 0 else -0.005)), 0.29, (0.9, 0.86, 0.75), seg=16)
            for k in range(12):  # le corde a zig-zag
                a0 = k * math.pi / 6
                a1 = a0 + math.pi / 12
                g.tube((0.305 * math.cos(a0), 0.305 * math.sin(a0), -0.17), (0.305 * math.cos(a1), 0.305 * math.sin(a1), 0.17), 0.005, WHITE, seg=3)
            g.tube((0.0, 0.3, 0.0), (0.0, 0.42, 0.0), 0.008, METAL, seg=4)
            g.tube((0.0, 0.42, 0.0), (0.0, 0.425, 0.0), 0.16, BRASS, seg=14)  # il piatto
            g.tube((0.25, 0.2, 0.2), (0.32, 0.45, 0.24), 0.01, WOOD_L, seg=5)  # la mazza
            g.blob(0.32, 0.47, 0.24, 0.035, 0.035, 0.035, WHITE, seg=6, rings=4)
            gempty('punto_presa', (-0.32, 0.25, 0.0), r, col)
        P.make(v, r, col)
    return []


# ============================================================ cuscino-regalo
def cuscino():
    for i, v in enumerate(('pieno', 'vuoto')):
        r, col = fk.root('cuscino-regalo-' + v, i * 0.8)
        rnd = random.Random(3030)
        P = fk.Part(3030)
        g = G(P)
        g.box(-0.24, 0.24, 0.0, 0.09, -0.24, 0.24, WHITE)
        g.blob(0.0, 0.09, 0.0, 0.23, 0.03, 0.23, WHITE, seg=12, rings=4)
        # il ricamo: la croce rossa e nera dei motivi, i fiori agli angoli, le nappe
        for k in range(5):
            d = (k - 2) * 0.05
            g.box(d - 0.015, d + 0.015, 0.115, 0.12, -0.015, 0.015, RED if k % 2 == 0 else (0.1, 0.1, 0.1))
            g.box(-0.015, 0.015, 0.115, 0.12, d - 0.015, d + 0.015, RED if k % 2 == 0 else (0.1, 0.1, 0.1))
        for sx in (-1, 1):
            for sz in (-1, 1):
                g.blob(sx * 0.14, 0.1, sz * 0.14, 0.03, 0.01, 0.03, RED, seg=6, rings=3)
                g.tube((sx * 0.24, 0.05, sz * 0.24), (sx * 0.27, 0.0, sz * 0.27), 0.012, GOLD, r1=0.022, seg=6)
        # il nastro rosso legato in croce
        g.box(-0.26, 0.26, 0.105, 0.125, 0.08, 0.11, RED)
        if v == 'pieno':
            for k in range(9):  # le buste infilate sotto il nastro, a ventaglio
                a = (k - 4) * 0.18
                c = WHITE if k % 3 else (0.85, 0.8, 0.65)
                g.cbox(0.06 * math.sin(a), 0.13 + k * 0.004, 0.12 + 0.03 * math.cos(a), 0.16, 0.006, 0.11, c, rot=(0, a, 0))
            for k in range(4):  # e quelle sotto, che spuntano dalla federa
                g.cbox(-0.2 + k * 0.03, 0.04, -0.18 + k * 0.05, 0.15, 0.005, 0.1, WHITE, rot=(0, 0.3 + k * 0.2, 0))
        P.make('cuscino', r, col)
        gempty('punto_presa', (0.0, 0.06, 0.0), r, col)
        gcol('col_cuscino', -0.25, 0.25, 0.0, 0.14, -0.25, 0.25, r, col)
    return []


# ============================================================ maiale-arrosto
def maiale():
    r, col = fk.root('maiale-arrosto', 0.0)
    P = fk.Part(3040)
    g = G(P)
    g.box(-0.5, 0.5, 0.0, 0.02, -0.3, 0.3, (0.6, 0.6, 0.62))  # il vassoio di latta
    g.box(-0.52, 0.52, 0.02, 0.05, -0.32, -0.3, (0.6, 0.6, 0.62))
    g.box(-0.52, 0.52, 0.02, 0.05, 0.3, 0.32, (0.6, 0.6, 0.62))
    SKIN = (0.62, 0.32, 0.14)
    g.blob(-0.05, 0.16, 0.0, 0.36, 0.14, 0.17, SKIN, seg=12, rings=6)  # il corpo
    g.blob(0.3, 0.15, 0.0, 0.13, 0.11, 0.12, SKIN, seg=10, rings=5)  # la testa, verso +x
    g.blob(0.43, 0.13, 0.0, 0.05, 0.05, 0.06, (0.55, 0.28, 0.12), seg=8, rings=4)  # il grugno
    g.blob(0.49, 0.13, 0.0, 0.045, 0.045, 0.045, (0.75, 0.2, 0.12), seg=8, rings=4)  # la mela
    for s in (-1, 1):
        g.cbox(0.3, 0.25, s * 0.07, 0.07, 0.02, 0.06, (0.5, 0.25, 0.1), rot=(s * 0.5, 0, 0.3))  # le orecchie
        for xx in (-0.3, 0.15):  # le zampe ripiegate
            g.blob(xx, 0.05, s * 0.15, 0.08, 0.04, 0.04, SKIN, seg=6, rings=3)
    for k in range(10):  # il prezzemolo e le patate attorno
        a = k * math.pi / 5
        g.blob(0.42 * math.cos(a), 0.04, 0.24 * math.sin(a), 0.04, 0.03, 0.04, (0.3, 0.55, 0.2) if k % 2 else (0.85, 0.65, 0.3), seg=5, rings=3)
    P.make('maiale', r, col)
    gcol('col_vassoio', -0.52, 0.52, 0.0, 0.3, -0.32, 0.32, r, col)
    return [r]


ASSETS = {'tendone': tendone, 'tavolata': tavolata, 'strumenti-banda': strumenti, 'cuscino-regalo': cuscino,
          'maiale-arrosto': maiale}


def run(base, only=None):
    return vk.run_assets(ASSETS, base, only)
