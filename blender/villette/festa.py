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
    """rifatto il 22 dicembre (Phil): cuscino gonfio col volant di pizzo e il punto croce, la pila delle buste legata
    col fiocco di raso, i lei che spuntano, le fedi. Stesso ingombro e stesso punto presa di prima"""
    SATIN, SATIN_L, INK = (0.76, 0.1, 0.13), (0.9, 0.24, 0.25), (0.1, 0.09, 0.1)
    PAPER, KRAFT, LEI_V, LEI_B = (0.95, 0.93, 0.87), (0.86, 0.78, 0.6), (0.45, 0.6, 0.45), (0.5, 0.55, 0.72)
    K = dict(dirt=False, mottle=0.03)
    HALF = 0.215
    # la federa: gonfia al centro, stretta sui bordi, gli angoli un po' tirati in fuori
    side = lambda u, v: (HALF * u * (1 - 0.07 * (1 - v * v)), HALF * v * (1 - 0.07 * (1 - u * u)))
    puff = lambda u, v: ((1 - u ** 4) * (1 - v ** 4)) ** 0.5
    MID, UP_, DOWN = 0.055, 0.068, 0.053
    top = lambda u, v: MID + UP_ * puff(u, v)
    for i, vv in enumerate(('pieno', 'vuoto')):
        full = vv == 'pieno'
        r, col = fk.root('cuscino-regalo-' + vv, i * 0.8)
        rnd = random.Random(3030)
        P = fk.Part(3030)
        g = G(P, small=True)
        add = lambda pts, faces, c: P._add([(p[0], -p[2], p[1]) for p in pts], faces, c, **K)
        # al centro, sotto la pila, la federa cede
        dip = lambda u, v: (0.022 if full else 0.0) * math.exp(-(u * u + v * v) * 3)
        N = 16
        for s, h in ((1, lambda u, v: top(u, v) - dip(u, v)), (-1, lambda u, v: MID - DOWN * puff(u, v))):
            pts = []
            for a in range(N + 1):
                for b in range(N + 1):
                    u, v = 2 * a / N - 1, 2 * b / N - 1
                    x, z = side(u, v)
                    pts.append((x, h(u, v), z))
            faces = [(a * (N + 1) + b, a * (N + 1) + b + 1, (a + 1) * (N + 1) + b + 1, (a + 1) * (N + 1) + b) for a in range(N) for b in range(N)]
            add(pts, [f if s > 0 else f[::-1] for f in faces], WHITE)
        # il giro del bordo: cordoncino d'oro e volant di pizzo a onde, coi buchini rossi
        edge = []
        M = 22
        for k in range(4 * M):
            q, t = divmod(k, M)
            e = 2 * t / M - 1
            u, v = ((e, -1), (1, e), (-e, 1), (-1, -e))[q]
            x, z = side(u, v)
            edge.append((x, z, math.atan2(z, x)))
        L = len(edge)
        for k in range(L):
            (x0, z0, _), (x1, z1, _) = edge[k], edge[(k + 1) % L]
            g.tube((x0, MID, z0), (x1, MID, z1), 0.007, GOLD if k % 2 else (0.68, 0.5, 0.18), seg=6)
        inn, out = [], []
        for k, (x, z, a) in enumerate(edge):
            w = 0.03 + 0.006 * abs(math.sin(k * math.pi / 4))
            wave = 0.009 * math.sin(k * math.pi / 2)
            d = math.hypot(x, z)
            inn.append((x, MID, z))
            out.append((x + x / d * w, MID - 0.012 + wave, z + z / d * w))
        n0 = len(inn)
        ring_f = [(k, (k + 1) % n0, n0 + (k + 1) % n0, n0 + k) for k in range(n0)]
        add(inn + out, ring_f + [f[::-1] for f in ring_f], (0.97, 0.95, 0.9))
        for k in range(2, L, 4):
            p, q = inn[k], out[k]
            g.blob(p[0] * .4 + q[0] * .6, p[1] * .4 + q[1] * .6 + .001, p[2] * .4 + q[2] * .6, .004, .003, .004, SATIN, seg=5, rings=3)
        # le nappe agli angoli
        for sx in (-1, 1):
            for sz in (-1, 1):
                x, z = sx * 0.222, sz * 0.222
                g.blob(x, MID, z, 0.013, 0.013, 0.013, GOLD, seg=8, rings=5)
                g.tube((x + sx * .004, MID - .006, z + sz * .004), (x + sx * .017, 0.004, z + sz * .017), 0.008, SATIN, seg=8, r1=0.016)
                g.tube((x + sx * .006, MID - .016, z + sz * .006), (x + sx * .0075, MID - .021, z + sz * .0075), 0.0105, GOLD, seg=8)
        # il punto croce: una cornice di rombi e la stella a otto punte moldava, quadratini cuciti sulla federa
        q = 0.0135
        def stitch(ix, iz, c):
            x, z = ix * q, iz * q
            ps = []
            for dx, dz in ((-.46, -.46), (-.46, .46), (.46, .46), (.46, -.46)):
                X, Z = x + dx * q, z + dz * q
                u, v = X / HALF, Z / HALF
                ps.append((X, top(u, v) - dip(u, v) + 0.0022, Z))
            add(ps, [(0, 1, 2, 3)], c)
        for ix in range(-12, 13):
            for iz in range(-12, 13):
                a, b = abs(ix), abs(iz)
                m, l = max(a, b), min(a, b)
                if m in (9, 10, 11) and l <= 11:
                    k = l % 6
                    ch = {9: k == 3, 10: k in (2, 4), 11: k == 3}[m] if l < 9 else m == l
                    if ch: stitch(ix, iz, SATIN)
                    elif m == 10 and k in (0, 3) and l < 9: stitch(ix, iz, INK)
                elif m <= 6 and (a == b or (m >= 3 and l <= 6 - m) or m + l == 6):
                    stitch(ix, iz, SATIN if (a + b) % 3 else INK)
        # le fedi legate al nastrino, sull'angolo davanti
        def ring_(c, R, rr, tilt):
            M_ = Matrix.Translation(c) @ Matrix.Rotation(tilt[1], 4, 'Y') @ Matrix.Rotation(tilt[0], 4, 'X')
            gg = g.sub(M_)
            for k in range(16):
                a0, a1 = math.tau * k / 16, math.tau * (k + 1) / 16
                gg.tube((R * math.cos(a0), 0, R * math.sin(a0)), (R * math.cos(a1), 0, R * math.sin(a1)), rr, (0.92, 0.72, 0.24), seg=6)
        hx, hz = 0.135, 0.13
        hy = top(hx / HALF, hz / HALF)
        ring_((hx, hy + .008, hz), 0.017, 0.0032, (0.12, 0))
        ring_((hx + .017, hy + .009, hz - .012), 0.015, 0.003, (-0.5, 0.6))
        for s in (-1, 1):
            g.blob(hx - .016 + s * .014, hy + .006, hz + .012, .013, .004, .008, SATIN_L, seg=8, rings=4)
        if full:
            # la pila: ogni busta girata a modo suo, coi bordi, il lembo e la ceralacca su quella in cima
            y = top(0, 0) - 0.022 + 0.003
            env = [(PAPER, -.30), (KRAFT, .22), (PAPER, .07), ((0.93, 0.8, 0.78), -.16), (PAPER, .34), (KRAFT, -.07), (PAPER, .13)]
            for k, (c, a) in enumerate(env):
                th = 0.0085 + 0.0025 * (k % 3)
                M_ = Matrix.Translation((rnd.uniform(-.01, .01), y, rnd.uniform(-.008, .008))) @ Matrix.Rotation(a, 4, 'Y')
                e = g.sub(M_)
                e.box(-0.098, 0.098, 0, th, -0.066, 0.066, c)
                e.box(-0.0985, 0.0985, th * .42, th * .56, -0.0665, 0.0665, tuple(x * .78 for x in c))       # la fessura fra le due facce
                if k in (1, 3, 5):    # i lei che spuntano
                    for j, (lc, sh) in enumerate(((LEI_V, .03), (LEI_B, .018))):
                        sx = 1 if k != 3 else -1
                        e.box(min(sx * .06, sx * (.098 + sh)), max(sx * .06, sx * (.098 + sh)), th * .5 + j * .0016, th * .5 + j * .0016 + .0013, -.03 + j * .008, .03 + j * .008, lc)
                        e.box(min(sx * (.09 + sh), sx * (.0945 + sh)), max(sx * (.09 + sh), sx * (.0945 + sh)), th * .5 + j * .0016 + .0011, th * .5 + j * .0016 + .0018, -.02 + j * .008, .02 + j * .008, PAPER)
                y += th + 0.0012
                last = (M_, th)
            t = g.sub(last[0])
            th = last[1]
            # il lembo della busta in cima: due righe che scendono a punta, e la ceralacca col cuore
            for s in (-1, 1):
                t.cbox(s * .048, th + .0008, -.032, .1105, .0012, .0022, (0.7, 0.66, 0.58), rot=(0, s * .6, 0))
            # il nastro di raso che stringe la pila, in croce
            yb, yt = top(0, 0) - 0.022, y + 0.001
            for ax in (0, 1):
                W = 0.0125
                hw = 0.103 if ax == 0 else 0.0715
                bx = lambda a0, a1, y0, y1: t_.box(a0, a1, y0, y1, -W, W, SATIN) if ax == 0 else t_.box(-W, W, y0, y1, a0, a1, SATIN)
                t_ = g.sub(Matrix.Rotation(.06, 4, 'Y'))
                bx(-hw, hw, yt, yt + .0024)
                bx(-hw - .0024, -hw, yb, yt + .0024)
                bx(hw, hw + .0024, yb, yt + .0024)
            # il fiocco: due orecchie piene, le pieghe, il nodo, due code con la punta tagliata
            f = g.sub(Matrix.Translation((0, yt + .003, 0)) @ Matrix.Rotation(.5, 4, 'Y'))
            for s in (-1, 1):
                sect = 9
                pts, wd = [], []
                for k in range(sect + 1):
                    a = math.pi * 2 * k / sect
                    pts.append((s * (.036 - .036 * math.cos(a)), .014 + .02 * math.sin(a) * (1 - .25 * math.cos(a)) + .006 * (1 - math.cos(a)) / 2, 0))
                    wd.append(.008 + .017 * (1 - math.cos(a)) / 2)
                V, F = [], []
                for (x, yy, z), w in zip(pts, wd):
                    for zz in (-w, w): V.append(f.pt((x, yy, zz)))
                for k in range(sect): F.append((2 * k, 2 * k + 1, 2 * k + 3, 2 * k + 2))
                add(V, F + [q_[::-1] for q_ in F], SATIN_L if s > 0 else SATIN)
                tail = [(s * .004, .012, .006), (s * .03, .006, .03), (s * .05, .001, .055), (s * .066, -.006, .078)]
                V, F = [], []
                for k, p in enumerate(tail):
                    d = Vector((s * .8, 0, -.6)) * (.008 + .0025 * k)
                    V += [f.pt((p[0] - d.x, p[1], p[2] - d.z)), f.pt((p[0] + d.x, p[1], p[2] + d.z))]
                V.append(f.pt((s * .056, -.0045, .066)))
                F = [(0, 1, 3, 2), (2, 3, 5, 4), (4, 5, 8), (4, 8, 6), (5, 7, 8)]
                add(V, F + [q_[::-1] for q_ in F], SATIN)
            f.blob(0, .014, 0, .012, .011, .013, SATIN_L, seg=10, rings=6)
            # due buste sciolte appoggiate davanti, una con la ceralacca
            for (x, z, a, c) in ((-0.1, 0.118, .45, PAPER), (-0.128, -0.12, -.5, KRAFT)):
                u, v = x / HALF, z / HALF
                e = g.sub(Matrix.Translation((x, top(u, v) + .004, z)) @ Matrix.Rotation(a, 4, 'Y') @ Matrix.Rotation(.14 if z > 0 else -.14, 4, 'X') @ Matrix.Rotation(.12, 4, 'Z'))
                e.box(-.055, .055, 0, .006, -.038, .038, c)
                for s in (-1, 1): e.cbox(s * .027, .0066, -.018, .062, .001, .0018, tuple(q_ * .75 for q_ in c), rot=(0, s * .62, 0))
                e.tube((0, .006, 0), (0, .0095, 0), .0095, SATIN, seg=10)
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
