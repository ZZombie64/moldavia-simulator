# Navi, la città sull'acqua (docs/design.md, «Navi, la città sull'acqua»): le navi dove abita la gente, tutte
# arrugginite e rattoppate, della flotta del fiume lasciata lì dopo il '91. Coordinate del gioco: x avanti (la prua),
# y su, z; origine al pelo dell'acqua, al centro della nave. Si lancia: navi.run(cartella blender/, [id...]).
#   chiatta            26 × 7, coperta a 1,4: la stiva aperta in mezzo (fondo a -0,6, la scaletta per scendere),
#                      mezza coperta dal telone; a poppa la casetta di lamiera dove si abita (porta a +x, oblò,
#                      dentro cuccetta, stufetta, tavolino), copertoni ai fianchi. Punti: stiva, porta, cuccetta,
#                      sirena (sul tetto della casetta), passerella_s / passerella_d (dove si attacca la passerella,
#                      a metà dei fianchi), scaletta.
#   rimorchiatore      14 × 5, coperta a 1,6 che sale a prua: la cabina dell'equipaggio (due cuccette) e sopra la
#                      timoneria a vetri col timone; il fumaiolo con la fascia rossa, i copertoni tutto attorno, il
#                      gancio di traino. Punti: porta, timone, cuccetta, passerella_s / passerella_d.
#   battello           28 × 6, coperta a 1,2: il salone dei passeggeri lungo, a finestroni, con le panche (porta
#                      a poppa); sopra il ponte all'aperto con le panche e la timoneria. Punti: porta, salone,
#                      timone, scala (la scaletta per il ponte di sopra), passerella_s / passerella_d.
#   nave-crociera      50 × 10, coperta a 2: tre ponti di sovrastrutture bianche e arrugginite. Il ponte di sotto è
#                      abitato: un corridoio in mezzo (z ±0,6) con le cabine dai due lati, ognuna con la porta, la
#                      cuccetta e l'oblò; porte del corridoio a poppa e a prua. Sopra i finestroni, il ponte coi
#                      salvagenti, la plancia, il fumaiolo. Punti: corridoio, cabina1…cabina16 (porte: pezzi porta1…porta16), plancia,
#                      passerella_s / passerella_d.
#   pontone            12 × 8, coperta a 0,8: il pontone piatto con la baracca di lamiera ondulata (porta, dentro
#                      la branda e la rete da rammendare), le reti appese ad asciugare. Punti: porta, branda,
#                      passerella_s / passerella_d.
#   scaletta-bordo     la scaletta di ferro appesa al bordo per risalire dall'acqua: origine in cima, sul bordo
#                      della coperta; scende verso -y fino a 0,6 sotto l'acqua, staccata dallo scafo verso +x.
#   rete-bordo         la rete da carico appesa al fianco: stessa origine della scaletta; ci si arrampica.
import math, random, builtins
import bpy
from mathutils import Matrix, Vector
from arsenale import G, gempty, tagged
import vk
from vk import gcol, cols_box, slab, tri
import nk
from nk import (sections, hull, deck_plate, rail, rail_cols, deck_cols, cabin, bunk, tyre, rust_streaks, bollard, coil,
                porthole, RUST, RUST_D, RUST_L, IRON, STEEL, DECK, WHITE, GLASS, WOOD, WOOD_L, WOOD_G, BRASS, RED, TYRE,
                ROPE, BLANKET, CLOTH)
fk = builtins.fk

HULL_BLUE = (0.2, 0.3, 0.38)
HULL_GREEN = (0.22, 0.32, 0.26)
HULL_BLACK = (0.14, 0.14, 0.15)
CABIN = (0.75, 0.73, 0.66)
CREAM = (0.82, 0.78, 0.66)
GREEN = (0.3, 0.42, 0.3)


def stove(g, x, y, z):
    """la stufetta di ghisa col tubo che esce dal tetto"""
    g.box(x - 0.2, x + 0.2, y, y + 0.55, z - 0.2, z + 0.2, IRON)
    g.box(x - 0.22, x + 0.22, y + 0.55, y + 0.6, z - 0.22, z + 0.22, (0.22, 0.22, 0.23))
    g.tube((x, y + 0.6, z), (x, y + 2.6, z), 0.06, (0.3, 0.3, 0.3), seg=6)


def table(g, x, y, z, rnd):
    """il tavolino ribaltabile con la bottiglia e il bicchiere"""
    g.box(x - 0.3, x + 0.3, y + 0.7, y + 0.74, z - 0.25, z + 0.25, WOOD)
    g.tube((x, y, z), (x, y + 0.7, z), 0.03, STEEL, seg=5)
    g.tube((x + 0.1, y + 0.74, z), (x + 0.1, y + 0.98, z), 0.035, (0.85, 0.88, 0.85), seg=7)
    g.tube((x - 0.1, y + 0.74, z + 0.1), (x - 0.1, y + 0.83, z + 0.1), 0.03, GLASS, seg=6)


def laundry(g, a, b, rnd):
    """il filo coi panni stesi"""
    g.tube(a, b, 0.005, (0.8, 0.8, 0.8), seg=3)
    n = int(math.dist(a, b) / 0.5)
    for k in range(1, n):
        t = k / n
        p = [a[j] + (b[j] - a[j]) * t for j in range(3)]
        c = rnd.choice([(0.85, 0.85, 0.8), (0.6, 0.2, 0.2), (0.3, 0.4, 0.6), (0.85, 0.75, 0.3)])
        g.box(p[0] - 0.15, p[0] + 0.15, p[1] - rnd.uniform(0.3, 0.5), p[1], p[2] - 0.01, p[2] + 0.01, c)


def antenna(g, x, y, z):
    """l'antenna della televisione, storta"""
    g.tube((x, y, z), (x + 0.05, y + 1.4, z), 0.015, STEEL, seg=4)
    for k in range(4):
        yy = y + 0.9 + k * 0.15
        g.tube((x + 0.04, yy, z - 0.3 + k * 0.05), (x + 0.04, yy, z + 0.3 - k * 0.05), 0.008, STEEL, seg=3)


def ship_points(r, col, secs, x, name='passerella'):
    """i punti dove si attaccano le passerelle, a metà dei due fianchi, sul bordo della coperta"""
    best = min(secs, key=lambda s: abs(s[0] - x))
    gempty(f'punto_{name}_s', (best[0], best[3], -best[1]), r, col)
    gempty(f'punto_{name}_d', (best[0], best[3], best[1]), r, col)


# ============================================================ chiatta
def chiatta():
    r, col = fk.root('chiatta', 0.0)
    rnd = random.Random(4000)
    P = fk.Part(4000)
    g = G(P)
    V = fk.Part(4001)
    gv = G(V)
    L, W, D, DR = 26.0, 7.0, 1.4, 1.5
    secs = sections(L, W, D, DR, bow=0.12, stern=0.05, bow_w=0.8, stern_w=0.92, rake=1.0, n=26)
    hull(P, secs, HULL_BLACK, band=(0.0, 0.25, RUST))
    HOLD = (-7.0, 8.0, -2.7, 2.7)  # la stiva (x0, x1, z0, z1)
    deck_plate(P, secs, DECK, skip=HOLD)
    rust_streaks(g, secs, -1, rnd)
    rust_streaks(g, secs, 1, rnd)
    # la stiva: fondo, pareti e il bordo alto (mastra)
    HB = 0.06  # sopra il pelo dell'acqua, se no il lago si vede dentro la stiva
    g.box(HOLD[0], HOLD[1], HB - 0.1, HB, HOLD[2], HOLD[3], RUST_D)
    for zz, s in ((HOLD[2], -1), (HOLD[3], 1)):
        g.box(HOLD[0], HOLD[1], HB, D + 0.6, zz - (0.06 if s > 0 else 0.0), zz + (0.06 if s < 0 else 0.0), RUST)
    for xx, s in ((HOLD[0], -1), (HOLD[1], 1)):
        g.box(xx - (0.06 if s > 0 else 0.0), xx + (0.06 if s < 0 else 0.0), HB, D + 0.6, HOLD[2], HOLD[3], RUST)
    for k in range(7):
        x = rnd.uniform(HOLD[0] + 0.5, HOLD[1] - 0.5)
        z = rnd.uniform(-2.2, 2.2)
        g.box(x - 0.4, x + 0.4, HB, HB + 0.006, z - 0.3, z + 0.3, (0.22, 0.2, 0.17))
    # la scaletta per scendere nella stiva, sul lato a poppa
    sx = HOLD[0] + 0.1
    for zz in (-0.25, 0.25):
        g.tube((sx + 0.05, HB, zz), (sx + 0.05, D + 0.6, zz), 0.025, STEEL, seg=5)
    y = HB + 0.25
    while y < D + 0.55:
        g.tube((sx + 0.05, y, -0.25), (sx + 0.05, y, 0.25), 0.018, STEEL, seg=4)
        y += 0.3
    gempty('punto_scaletta', (sx + 0.4, HB, 0.0), r, col)
    gempty('punto_stiva', (0.5, HB, 0.0), r, col)
    # il telone tirato su metà stiva, sulle centine
    for k in range(5):
        x = 1.0 + k * 1.7
        if x > HOLD[1]:
            break
        pts = [(x, D + 0.6, -2.7), (x, D + 1.4, -1.5), (x, D + 1.7, 0.0), (x, D + 1.4, 1.5), (x, D + 0.6, 2.7)]
        for p, q in zip(pts, pts[1:]):
            g.tube(p, q, 0.025, STEEL, seg=4)
    T = fk.Part(4002)
    pts = [(-2.75, 0.6), (-1.5, 1.42), (0.0, 1.72), (1.5, 1.42), (2.75, 0.6)]
    for (z0, y0), (z1, y1) in zip(pts, pts[1:]):
        slab(T, ((1.0, D + y0, z0), (HOLD[1] + 0.1, D + y0, z0), (HOLD[1] + 0.1, D + y1, z1), (1.0, D + y1, z1)), 0.02,
             (0.3, 0.36, 0.25))
    T.make('telone', r, col)
    for k in range(6):  # le corde del telone ai golfari
        x = 1.3 + k * 1.3
        for s in (-1, 1):
            g.tube((x, D + 0.5, s * 2.75), (x, D + 0.02, s * 3.2), 0.01, ROPE, seg=3)
    # la casetta di poppa: 4,2 × 5, porta davanti (+x), oblò sui fianchi
    X0, X1, Z0, Z1, H = -12.6, -8.4, -2.5, 2.5, 2.1
    cabin(g, gv, X0, X1, Z0, Z1, D, H, CABIN, doors=[('davanti', -0.4, 0.4)],
          ports=[('s', -11.5), ('s', -9.5), ('d', -11.5), ('d', -9.5), ('dietro', -1.2), ('dietro', 1.2)], r=r, col=col,
          name='casetta', roof_color=RUST_D)
    g.box(X0 + 0.08, X1 - 0.08, D, D + 0.02, Z0 + 0.08, Z1 - 0.08, (0.42, 0.3, 0.2))  # il pavimento di linoleum
    bunk(g, X0 + 0.15, X0 + 1.05, Z0 + 0.15, Z0 + 2.1, D + 0.5, rnd, D)
    gempty('punto_cuccetta', (X0 + 0.6, D + 0.6, Z0 + 1.1), r, col)
    stove(g, X1 - 0.5, D, Z1 - 0.5)
    table(g, X0 + 1.4, D, Z1 - 0.7, rnd)
    g.box(X0 + 0.1, X0 + 0.5, D, D + 1.6, Z1 - 1.6, Z1 - 0.1, WOOD)  # l'armadietto
    gcol('col_armadietto', X0 + 0.1, X0 + 0.5, D, D + 1.6, Z1 - 1.6, Z1 - 0.1, r, col)
    gcol('col_cuccetta', X0 + 0.15, X0 + 1.05, D, D + 0.6, Z0 + 0.15, Z0 + 2.1, r, col)
    # la porta della casetta (pezzo porta, perno a z -0,4), di lamiera con la maniglia a leva
    Dd = fk.Part(4003)
    gd = G(Dd)
    gd.box(X1, X1 + 0.05, D + 0.02, D + 1.84, -0.4, 0.4, (0.55, 0.5, 0.42))
    gd.box(X1 + 0.05, X1 + 0.08, D + 0.95, D + 0.98, 0.15, 0.32, IRON)
    tagged(Dd, 'porta', (X1 + 0.025, D, -0.4), r, col)
    gempty('punto_porta', (X1 + 0.6, D, 0.0), r, col)
    # sul tetto: il tubo della stufa, l'antenna, i panni, la sirena
    antenna(g, X0 + 0.8, D + H + 0.08, -1.5)
    laundry(g, (X1 - 0.2, D + H + 0.9, 2.3), (HOLD[0] + 0.5, D + 1.6, 2.6), rnd)
    g.tube((X1 - 0.2, D + H, 2.3), (X1 - 0.2, D + H + 0.95, 2.3), 0.02, STEEL, seg=4)
    gempty('punto_sirena', (X0 + 2.0, D + H + 0.08, 1.2), r, col)
    # le bitte, le funi, i copertoni sui fianchi
    for x in (-10.8, -5.0, 9.5, 11.5):
        for s in (-1, 1):
            bollard(g, x, D, s * 2.9)
    coil(g, 10.0, D, 0.0)
    coil(g, -7.6, D, 2.5, rad=0.3)
    for x in (-10.0, -4.0, 2.0, 8.0):
        for s in (-1, 1):
            tyre(g, (x, D - 0.45, s * (W / 2 + 0.12)), axis='z', rad=0.32)
            g.tube((x, D, s * (W / 2 - 0.05)), (x, D - 0.15, s * (W / 2 + 0.12)), 0.012, ROPE, seg=3)
    # la ringhiera bassa solo a poppa e a prua (in mezzo il bordo è libero, per le passerelle)
    g.box(-L / 2, -L / 2 + 0.1, D, D + 0.5, -W / 2 + 0.2, W / 2 - 0.2, RUST)
    for x in (-12.9, 12.4):
        for zz in (-2.8, 2.8):
            g.tube((x, D, zz), (x, D + 0.9, zz), 0.03, STEEL, seg=5)
    P.make('chiatta', r, col)
    V.make('vetro_oblo', r, col)
    deck_cols(secs, r, col, 'coperta', skip=(HOLD[0] - 0.01, HOLD[1] + 0.01, HOLD[2], HOLD[3]))
    gcol('col_stiva_fondo', HOLD[0], HOLD[1], HB - 0.2, HB, HOLD[2], HOLD[3], r, col)
    gcol('col_stiva_s', HOLD[0], HOLD[1], HB, D + 0.6, HOLD[2] - 0.06, HOLD[2], r, col)
    gcol('col_stiva_d', HOLD[0], HOLD[1], HB, D + 0.6, HOLD[3], HOLD[3] + 0.06, r, col)
    gcol('col_stiva_dietro', HOLD[0] - 0.06, HOLD[0], HB, D + 0.6, HOLD[2], HOLD[3], r, col)
    gcol('col_stiva_davanti', HOLD[1], HOLD[1] + 0.06, HB, D + 0.6, HOLD[2], HOLD[3], r, col)
    gcol('col_telone', 1.0, HOLD[1], D + 0.6, D + 1.7, HOLD[2], HOLD[3], r, col)
    gcol('col_specchio', -L / 2, -L / 2 + 0.1, D, D + 0.5, -W / 2, W / 2, r, col)
    ship_points(r, col, secs, 0.0)
    return [r]


def rect_rail(g, x0, x1, z0, z1, y, h=1.0, color=STEEL, skip=(), r=None, col=None, name='ringhiera', gap=None):
    """la ringhiera attorno a un rettangolo (il ponte di sopra); skip: lati senza ('davanti', 'dietro', 's', 'd');
    gap = (z0, z1): il varco nel lato dietro, dove arriva la scala"""
    sides = {'davanti': ((x1, z0), (x1, z1)), 'dietro': ((x0, z0), (x0, z1)), 's': ((x0, z0), (x1, z0)), 'd': ((x0, z1), (x1, z1))}
    runs = [(k, a, b) for k, (a, b) in sides.items() if k not in skip]
    if gap:
        runs = [x for x in runs if x[0] != 'dietro'] + [('dietro', (x0, z0), (x0, gap[0])), ('dietro2', (x0, gap[1]), (x0, z1))]
    for k, a, b in runs:
        if math.dist(a, b) < 0.15:
            continue
        g.tube((a[0], y + h, a[1]), (b[0], y + h, b[1]), 0.035, color, seg=5)
        g.tube((a[0], y + h / 2, a[1]), (b[0], y + h / 2, b[1]), 0.012, color, seg=4)
        n = max(1, int(math.dist(a, b) / 1.5))
        for i in range(n + 1):
            t = i / n
            g.tube((a[0] + (b[0] - a[0]) * t, y, a[1] + (b[1] - a[1]) * t), (a[0] + (b[0] - a[0]) * t, y + h, a[1] + (b[1] - a[1]) * t), 0.02, color, seg=4)
        if r is not None:
            gcol(f'col_{name}_{k}', min(a[0], b[0]) - 0.04, max(a[0], b[0]) + 0.04, y, y + h, min(a[1], b[1]) - 0.04, max(a[1], b[1]) + 0.04, r, col)


def stairs(g, x0, y0, x1, y1, z0, z1, color=STEEL, r=None, col=None, name='scala'):
    """una scala ripida di ferro da (x0, y0) a (x1, y1), larga da z0 a z1, coi corrimano"""
    n = max(2, int(abs(y1 - y0) / 0.22))
    for i in range(n):
        t = (i + 0.5) / n
        x, y = x0 + (x1 - x0) * t, y0 + (y1 - y0) * t
        g.box(x - 0.12, x + 0.12, y - 0.02, y + 0.02, z0, z1, color)
    for zz in (z0, z1):
        g.tube((x0, y0, zz), (x1, y1, zz), 0.03, color, seg=5)
        g.tube((x0, y0 + 0.9, zz), (x1, y1 + 0.9, zz), 0.022, color, seg=5)
    if r is not None:
        L = math.hypot(x1 - x0, y1 - y0)
        ang = math.atan2(y1 - y0, x1 - x0)
        cols_box(f'col_{name}', ((x0 + x1) / 2, (y0 + y1) / 2 - 0.05, (z0 + z1) / 2), (L, 0.1, z1 - z0), r, col, rz=ang)


def glazed(g, gv, x0, x1, z0, z1, y0, h, color, door=None, sill=0.9, top=None, r=None, col=None, name='timoneria',
           frame=0.08, roof_color=None, hole=None):
    """una cabina a finestroni tutto attorno (timoneria, salone): i vetri da sill a top, montanti ogni ~1,2 m.
    door: (lato, a0, a1); hole = (x0, x1, z0, z1): il buco nel tetto per la scala"""
    top = top if top is not None else h - 0.25
    doors = [door] if door else []
    holes = {'davanti': [], 'dietro': [], 's': [], 'd': []}
    for side, a0, a1 in doors:
        holes[side].append((a0, a1, y0, y0 + 1.85))
    spans = {'davanti': (z0, z1), 'dietro': (z0, z1), 's': (x0, x1), 'd': (x0, x1)}
    wins = {}
    for side, (a0, a1) in spans.items():
        n = max(1, int((a1 - a0) / 1.2))
        ws = []
        for i in range(n):
            b0 = a0 + 0.15 + i * (a1 - a0 - 0.3) / n
            b1 = a0 + 0.15 + (i + 1) * (a1 - a0 - 0.3) / n - frame
            if any(d0 - 0.05 < (b0 + b1) / 2 < d1 + 0.05 for _, d0, d1 in [d for d in doors if d[0] == side]):
                continue
            ws.append((b0, b1))
        wins[side] = ws
        for b0, b1 in ws:
            holes[side].append((b0, b1, y0 + sill, y0 + top))
    t = 0.08
    vk.wall(g, 'x', x1 - t, x1, z0, z1, y0, y0 + h, holes['davanti'], color, r=r, col=col, name=name + '_davanti')
    vk.wall(g, 'x', x0, x0 + t, z0, z1, y0, y0 + h, holes['dietro'], color, r=r, col=col, name=name + '_dietro')
    vk.wall(g, 'z', z0, z0 + t, x0 + t, x1 - t, y0, y0 + h, holes['s'], color, r=r, col=col, name=name + '_s')
    vk.wall(g, 'z', z1 - t, z1, x0 + t, x1 - t, y0, y0 + h, holes['d'], color, r=r, col=col, name=name + '_d')
    for side, ws in wins.items():
        for b0, b1 in ws:
            if side == 'davanti':
                gv.box(x1 - 0.05, x1 - 0.03, y0 + sill, y0 + top, b0, b1, GLASS)
            elif side == 'dietro':
                gv.box(x0 + 0.03, x0 + 0.05, y0 + sill, y0 + top, b0, b1, GLASS)
            elif side == 's':
                gv.box(b0, b1, y0 + sill, y0 + top, z0 + 0.03, z0 + 0.05, GLASS)
            else:
                gv.box(b0, b1, y0 + sill, y0 + top, z1 - 0.05, z1 - 0.03, GLASS)
            if r is not None:
                if side in ('davanti', 'dietro'):
                    xx = x1 - t if side == 'davanti' else x0
                    gcol(f'col_{name}_vetro_{side}_{b0:.1f}'.replace('.', '_').replace('-', 'm'), xx, xx + t, y0 + sill, y0 + top, b0, b1, r, col)
                else:
                    zz = z0 if side == 's' else z1 - t
                    gcol(f'col_{name}_vetro_{side}_{b0:.1f}'.replace('.', '_').replace('-', 'm'), b0, b1, y0 + sill, y0 + top, zz, zz + t, r, col)
    if hole:
        vk.floor_with_holes(g, x0 - 0.1, x1 + 0.1, z0 - 0.1, z1 + 0.1, y0 + h, y0 + h + 0.1, [hole], roof_color or color,
                            r=r, col=col, name=f'{name}_tetto')
        return
    g.box(x0 - 0.1, x1 + 0.1, y0 + h, y0 + h + 0.1, z0 - 0.1, z1 + 0.1, roof_color or color)
    if r is not None:
        gcol(f'col_{name}_tetto', x0, x1, y0 + h, y0 + h + 0.1, z0, z1, r, col)


def wheel(g, x, y, z, rad=0.4, ring=True):
    """il timone a raggi, girato verso poppa (asse lungo x); ring=False: solo la colonnina (la ruota si ruba)"""
    if not ring:
        g.tube((x - 0.02, y, z), (x + 0.12, y, z), 0.05, BRASS, seg=8)
        g.box(x + 0.1, x + 0.5, y - 1.0, y - 0.1, z - 0.25, z + 0.25, (0.3, 0.32, 0.3))
        return
    vk.ring(g, (x, y, z), rad, 0.025, WOOD, axis='x', n=14, seg=5)
    for k in range(8):
        a = k * math.pi / 4
        g.tube((x, y, z), (x, y + (rad + 0.1) * math.sin(a), z + (rad + 0.1) * math.cos(a)), 0.015, WOOD, seg=4)
    g.tube((x - 0.06, y, z), (x + 0.12, y, z), 0.05, BRASS, seg=8)
    g.box(x + 0.1, x + 0.5, y - 1.0, y - 0.1, z - 0.25, z + 0.25, (0.3, 0.32, 0.3))  # la colonnina


def funnel(g, x, y, z, h, rad, band=RED):
    g.tube((x, y, z), (x - 0.15, y + h, z), rad, HULL_BLACK, r1=rad * 0.9, seg=12)
    g.tube((x - 0.1, y + h * 0.62, z), (x - 0.12, y + h * 0.78, z), rad * 1.02, band, r1=rad * 0.95, seg=12)
    g.tube((x - 0.15, y + h, z), (x - 0.16, y + h + 0.05, z), rad * 0.95, (0.05, 0.05, 0.05), seg=12)


def lifering(g, x, y, z, axis='z'):
    """il salvagente appeso, bianco e rosso"""
    for k in range(8):
        a0, a1 = k * math.pi / 4, (k + 1) * math.pi / 4
        c = RED if k % 2 else WHITE
        if axis == 'z':
            p = (x + 0.3 * math.cos(a0), y + 0.3 * math.sin(a0), z)
            q = (x + 0.3 * math.cos(a1), y + 0.3 * math.sin(a1), z)
        else:
            p = (x, y + 0.3 * math.sin(a0), z + 0.3 * math.cos(a0))
            q = (x, y + 0.3 * math.sin(a1), z + 0.3 * math.cos(a1))
        g.tube(p, q, 0.07, c, seg=6)


# ============================================================ rimorchiatore
def rimorchiatore():
    r, col = fk.root('rimorchiatore', 0.0)
    rnd = random.Random(4100)
    P = fk.Part(4100)
    g = G(P)
    V = fk.Part(4101)
    gv = G(V)
    L, W, D, DR = 14.0, 5.0, 1.6, 1.6
    secs = sections(L, W, D, DR, bow=0.35, stern=0.15, bow_w=0.15, stern_w=0.75, sheer=0.6, n=18)
    hull(P, secs, HULL_BLUE, band=(0.0, 0.2, WHITE))
    deck_plate(P, secs, DECK)
    rust_streaks(g, secs, -1, rnd, 8)
    rust_streaks(g, secs, 1, rnd, 8)
    # il bordo alto (murata) tutto attorno, con gli ombrinali
    for (x0, w0, b0, d0), (x1, w1, b1, d1) in zip(secs, secs[1:]):
        if -4.7 < (x0 + x1) / 2 < -3.1:  # dove si sale a bordo
            continue
        for s in (-1, 1):
            cols_box(f'col_murata{"s" if s < 0 else "d"}{x0:.0f}'.replace('-', 'm'), ((x0 + x1) / 2, (d0 + d1) / 2 + 0.4, s * ((w0 + w1) / 2 - 0.04)),
                     (math.hypot(x1 - x0, w1 - w0) + 0.02, 0.8, 0.08), r, col, ry=-math.atan2(s * (w1 - w0), x1 - x0))
            nk._quad(P, [(x0, d0, s * (w0 - 0.04)), (x1, d1, s * (w1 - 0.04)), (x1, d1 + 0.8, s * (w1 - 0.04)), (x0, d0 + 0.8, s * (w0 - 0.04))],
                     HULL_BLUE, ((x0 + x1) / 2, (d0 + d1) / 2, 0.0))
            nk._quad(P, [(x0, d0, s * (w0 - 0.1)), (x1, d1, s * (w1 - 0.1)), (x1, d1 + 0.8, s * (w1 - 0.1)), (x0, d0 + 0.8, s * (w0 - 0.1))],
                     RUST_L, ((x0 + x1) / 2, (d0 + d1) / 2, s * 9.0))
            g.box(x0, x1 + 0.01, d0 + 0.78, d0 + 0.84, s * w0 - 0.12, s * w0 + 0.02, WOOD)  # il capodibanda di legno
    # i copertoni tutto attorno e il grosso parabordo di prua
    for x in (-5.5, -3.5, -1.5, 0.5, 2.5):
        for s in (-1, 1):
            tyre(g, (x, D + 0.1, s * (W / 2 + 0.1)), axis='z', rad=0.3)
    g.tube((L / 2 - 0.1, D - 0.2, -0.5), (L / 2 - 0.1, D - 0.2, 0.5), 0.35, TYRE, seg=10)
    # la cabina dell'equipaggio: x -3..2, z ±1,6; porta a poppa; dentro due cuccette e la stufetta
    X0, X1, Z0, Z1, H = -3.0, 2.0, -1.6, 1.6, 2.0
    cabin(g, gv, X0, X1, Z0, Z1, D, H, WHITE, doors=[('dietro', -0.4, 0.4)],
          ports=[('s', -1.8), ('s', 0.6), ('d', -1.8), ('d', 0.6)], r=r, col=col, name='cabina', roof=False)
    g.box(X0 + 0.08, X1 - 0.08, D, D + 0.02, Z0 + 0.08, Z1 - 0.08, (0.42, 0.3, 0.2))
    bunk(g, X0 + 1.0, X1 - 0.15, Z0 + 0.15, Z0 + 0.95, D + 0.45, rnd, D)
    bunk(g, X0 + 1.0, X1 - 0.15, Z0 + 0.15, Z0 + 0.95, D + 1.4, rnd, D + 0.45)
    gempty('punto_cuccetta', (0.5, D + 0.55, Z0 + 0.55), r, col)
    gcol('col_cuccette', X0 + 1.0, X1 - 0.15, D, D + 1.55, Z0 + 0.15, Z0 + 0.95, r, col)
    stove(g, X1 - 0.4, D, Z1 - 0.4)
    table(g, -1.0, D, Z1 - 0.6, rnd)
    Dd = fk.Part(4102)
    gd = G(Dd)
    gd.box(X0 - 0.05, X0, D + 0.02, D + 1.84, -0.4, 0.4, WHITE)
    gd.box(X0 - 0.08, X0 - 0.05, D + 0.95, D + 0.98, 0.15, 0.32, IRON)
    tagged(Dd, 'porta', (X0 - 0.025, D, 0.4), r, col)
    gempty('punto_porta', (X0 - 0.7, D, 0.0), r, col)
    # il tetto della cabina, che è il pavimento della timoneria
    g.box(X0 - 0.1, X1 + 0.1, D + H, D + H + 0.1, Z0 - 0.1, Z1 + 0.1, WHITE)
    gcol('col_cabina_tetto', X0, X1, D + H, D + H + 0.1, Z0, Z1, r, col)
    # la timoneria a vetri, sopra la parte davanti; la scaletta da poppa
    Y2 = D + H + 0.1
    glazed(g, gv, -0.6, 2.0, -1.4, 1.4, Y2, 2.0, WHITE, door=('dietro', -0.4, 0.4), r=r, col=col, roof_color=RED)
    wheel(g, 1.2, Y2 + 1.1, 0.0, ring=False)
    gempty('punto_timone', (0.8, Y2, 0.0), r, col)
    g.box(1.6, 1.9, Y2, Y2 + 1.0, -1.2, -0.5, (0.3, 0.32, 0.3))  # il quadro coi manometri
    for k in range(3):
        g.tube((1.5, Y2 + 0.8, -1.1 + k * 0.2), (1.59, Y2 + 0.8, -1.1 + k * 0.2), 0.06, (0.85, 0.85, 0.8), seg=8)
    stairs(g, -5.5, D, -3.0, Y2, 0.85, 1.55, r=r, col=col, name='scala')
    rect_rail(g, X0, -0.6, Z0, Z1, Y2, 0.9, skip=('davanti',), r=r, col=col, name='ringhiera_tetto', gap=(0.8, 1.6))
    # il fumaiolo, l'albero coi fanali, la sirena
    funnel(g, -1.8, Y2, 0.0, 2.0, 0.4)
    g.tube((1.0, Y2 + 2.1, 0.0), (1.0, Y2 + 4.5, 0.0), 0.05, STEEL, seg=6)
    g.tube((1.0, Y2 + 3.6, -0.7), (1.0, Y2 + 3.6, 0.7), 0.03, STEEL, seg=4)
    for zz, c in ((-0.7, (0.8, 0.1, 0.1)), (0.7, (0.1, 0.7, 0.2))):
        g.box(0.9, 1.1, Y2 + 3.62, Y2 + 3.8, zz - 0.08, zz + 0.08, c)
    g.tube((0.2, Y2 + 2.1, 0.8), (0.6, Y2 + 2.3, 0.8), 0.08, BRASS, r1=0.15, seg=8)  # la tromba della sirena
    # a poppa: il gancio di traino, la bitta, la fune
    g.box(-4.6, -4.4, D, D + 0.7, -1.2, 0.6, IRON)
    g.tube((-4.5, D + 0.7, -1.2), (-4.5, D + 0.7, 0.6), 0.05, IRON, seg=6)
    g.box(-5.2, -4.9, D + 0.3, D + 0.5, -0.1, 0.1, IRON)
    coil(g, -5.6, D, 0.0, rad=0.45)
    bollard(g, 5.0, D + 0.1, 0.0)
    lifering(g, X1 + 0.06, D + 1.3, 1.1, axis='x')
    P.make('rimorchiatore', r, col)
    V.make('vetro_finestre', r, col)
    deck_cols(secs, r, col, 'coperta')
    ship_points(r, col, secs, -4.0)
    return [r]


# ============================================================ battello
def battello():
    r, col = fk.root('battello', 0.0)
    rnd = random.Random(4200)
    P = fk.Part(4200)
    g = G(P)
    V = fk.Part(4201)
    gv = G(V)
    L, W, D, DR = 28.0, 6.0, 1.2, 1.0
    secs = sections(L, W, D, DR, bow=0.25, stern=0.12, bow_w=0.2, stern_w=0.7, sheer=0.3, n=24)
    hull(P, secs, CREAM, band=(0.0, 0.3, HULL_BLUE))
    deck_plate(P, secs, (0.45, 0.32, 0.2))  # la coperta di legno
    rust_streaks(g, secs, -1, rnd, 14)
    rust_streaks(g, secs, 1, rnd, 14)
    rail(g, secs, 1.0, skip_x=((-3.0, -1.0),))
    rail_cols(secs, 1.0, r, col, 'ringhiera', skip_x=((-3.0, -1.0),))
    # il salone dei passeggeri: x -10..9, z ±2,4, finestroni, porta a poppa
    X0, X1, Z0, Z1, H = -10.0, 9.0, -2.4, 2.4, 2.3
    glazed(g, gv, X0, X1, Z0, Z1, D, H, CREAM, door=('dietro', -0.5, 0.5), sill=0.85, top=1.9, r=r, col=col,
           name='salone', roof_color=(0.6, 0.58, 0.52))
    g.box(X0 + 0.08, X1 - 0.08, D, D + 0.02, Z0 + 0.08, Z1 - 0.08, (0.35, 0.3, 0.26))
    # le file di panche di legno coi corridoio in mezzo, qualcuna rotta; il banco del bar in fondo
    for k in range(9):
        x = X0 + 1.5 + k * 1.6
        for s in (-1, 1):
            if k == 4 and s > 0:
                g.box(x - 0.2, x + 0.2, D, D + 0.25, s * 0.8, s * 2.1, WOOD_L, rot=(0.2, 0.3, 0.0))
                continue
            g.box(x - 0.2, x + 0.2, D + 0.4, D + 0.45, min(s * 0.7, s * 2.2), max(s * 0.7, s * 2.2), WOOD_L)
            g.box(x - 0.25, x - 0.2, D + 0.45, D + 0.9, min(s * 0.7, s * 2.2), max(s * 0.7, s * 2.2), WOOD_L)
            g.box(x - 0.05, x + 0.05, D, D + 0.4, s * 1.4 - 0.05, s * 1.4 + 0.05, STEEL)
    for s in (-1, 1):
        gcol(f'col_panche_{"s" if s < 0 else "d"}', X0 + 1.2, X0 + 1.5 + 8 * 1.6 + 0.2, D, D + 0.45, min(s * 0.7, s * 2.2), max(s * 0.7, s * 2.2), r, col)
    g.box(X1 - 1.6, X1 - 1.0, D, D + 1.05, Z0 + 0.1, Z1 - 1.5, WOOD)
    gcol('col_bar', X1 - 1.6, X1 - 1.0, D, D + 1.05, Z0 + 0.1, Z1 - 1.5, r, col)
    for k in range(4):
        g.tube((X1 - 1.3, D + 1.05, Z0 + 0.4 + k * 0.4), (X1 - 1.3, D + 1.33, Z0 + 0.4 + k * 0.4), 0.035, (0.25, 0.35, 0.25), seg=7)
    # la gente che ci vive: una tenda tirata fra due panche e i materassi per terra
    g.box(-2.0, 0.2, D, D + 0.15, 0.8, 2.2, (0.6, 0.55, 0.42))
    g.box(-2.0, -1.2, D + 0.15, D + 0.25, 0.9, 2.1, BLANKET)
    gempty('punto_salone', (-1.0, D, 0.0), r, col)
    Dd = fk.Part(4202)
    gd = G(Dd)
    gd.box(X0 - 0.05, X0, D + 0.02, D + 1.84, -0.5, 0.5, CREAM)
    tagged(Dd, 'porta', (X0 - 0.025, D, -0.5), r, col)
    gempty('punto_porta', (X0 - 0.7, D, 0.0), r, col)
    # il ponte di sopra: ringhiera, panche, la timoneria davanti, il fumaiolo, i salvagenti
    Y2 = D + H + 0.1
    rect_rail(g, X0, X1, Z0, Z1, Y2, 1.0, r=r, col=col, name='ringhiera_sopra', gap=(1.55, 2.4))
    stairs(g, X0 - 2.2, D, X0, Y2, 1.6, 2.3, r=r, col=col, name='scala')
    gempty('punto_scala', (X0 - 2.4, D, 1.95), r, col)
    glazed(g, gv, 4.5, 8.5, -1.6, 1.6, Y2, 2.0, CREAM, door=('dietro', -0.4, 0.4), r=r, col=col, roof_color=HULL_BLUE)
    wheel(g, 7.5, Y2 + 1.1, 0.0)
    gempty('punto_timone', (7.0, Y2, 0.0), r, col)
    funnel(g, 1.5, Y2, 0.0, 1.6, 0.45, band=HULL_BLUE)
    for k in range(4):
        x = -8.0 + k * 2.6
        for s in (-1, 1):
            g.box(x - 0.8, x + 0.8, Y2 + 0.4, Y2 + 0.45, s * 1.8 - 0.2, s * 1.8 + 0.2, WOOD_L)
            g.box(x - 0.8, x + 0.8, Y2 + 0.45, Y2 + 0.85, s * 2.0 - 0.03, s * 2.0 + 0.03, WOOD_L)
            for dx in (-0.7, 0.7):
                g.box(x + dx - 0.03, x + dx + 0.03, Y2, Y2 + 0.4, s * 1.8 - 0.15, s * 1.8 + 0.15, STEEL)
    for x in (-6.0, 0.0, 6.0):
        for s in (-1, 1):
            lifering(g, x, D + 1.4, s * (Z1 + 0.05))
    gcol('col_fumaiolo', 1.0, 2.0, Y2, Y2 + 1.6, -0.5, 0.5, r, col)
    for x in (-12.5, 12.0):
        bollard(g, x, D + (0.1 if x > 0 else 0.0), 0.0)
    P.make('battello', r, col)
    V.make('vetro_finestre', r, col)
    deck_cols(secs, r, col, 'coperta')
    ship_points(r, col, secs, -2.0)
    return [r]


# ============================================================ nave-crociera
def crociera():
    r, col = fk.root('nave-crociera', 0.0)
    rnd = random.Random(4300)
    P = fk.Part(4300)
    g = G(P)
    V = fk.Part(4301)
    gv = G(V)
    L, W, D, DR = 50.0, 10.0, 2.0, 1.6
    secs = sections(L, W, D, DR, bow=0.16, stern=0.1, bow_w=0.12, stern_w=0.7, sheer=0.6, n=30)
    hull(P, secs, WHITE, band=(0.0, 0.35, HULL_BLUE))
    deck_plate(P, secs, (0.45, 0.32, 0.2))
    rust_streaks(g, secs, -1, rnd, 30)
    rust_streaks(g, secs, 1, rnd, 30)
    rail(g, secs, 1.0, skip_x=((-4.0, -2.0),))
    rail_cols(secs, 1.0, r, col, 'ringhiera', skip_x=((-4.0, -2.0),))
    # il ponte di sotto: x -18..16, z ±4,1 (fuori ci si passa), il corridoio in mezzo, le cabine ai lati
    X0, X1, Z0, Z1, H = -18.0, 16.0, -4.1, 4.1, 2.3
    CW = 0.6  # mezza larghezza del corridoio
    edges = [X0 + 1.0 + k * 4.0 for k in range(9)]  # i muri fra le cabine: 8 cabine per lato, larghe 4
    ports = []
    for a, b in zip(edges, edges[1:]):
        ports += [('s', (a + b) / 2), ('d', (a + b) / 2)]
    cabin(g, gv, X0, X1, Z0, Z1, D, H, WHITE, doors=[('dietro', -CW, CW), ('davanti', -CW, CW)], ports=ports, r=r,
          col=col, name='ponte1', roof=False)
    g.box(X0 + 0.08, X1 - 0.08, D, D + 0.02, Z0 + 0.08, Z1 - 0.08, (0.45, 0.2, 0.18))  # la passatoia rossa, consumata
    # i muri del corridoio con le porte delle cabine, e i muri fra le cabine
    cdoors = [((a + b) / 2 - 0.4, (a + b) / 2 + 0.4, D, D + 1.85) for a, b in zip(edges, edges[1:])]
    for s, zz in ((-1, -CW), (1, CW)):
        t0, t1 = (zz - 0.06, zz) if s < 0 else (zz, zz + 0.06)
        vk.wall(g, 'z', t0, t1, X0 + 0.08, X1 - 0.08, D, D + H, cdoors, (0.8, 0.76, 0.66), r=r, col=col,
                name=f'corridoio_{"s" if s < 0 else "d"}')
        for a in edges:
            z0, z1 = (Z0 + 0.08, -CW - 0.06) if s < 0 else (CW + 0.06, Z1 - 0.08)
            g.box(a - 0.04, a + 0.04, D, D + H, z0, z1, (0.8, 0.76, 0.66))
            gcol(f'col_tramezzo_{"s" if s < 0 else "d"}{a:.0f}'.replace('-', 'm'), a - 0.04, a + 0.04, D, D + H, z0, z1, r, col)
    # dentro ogni cabina: la cuccetta contro il muro fuori, il lavandino, un armadietto; le porte (pezzo porta1…16)
    k = 0
    for i, (a, b) in enumerate(zip(edges, edges[1:])):
        for s in (-1, 1):
            k += 1
            zo = Z0 + 0.1 if s < 0 else Z1 - 0.1
            zi = zo - s * 0.85
            bunk(g, a + 0.15, b - 0.9, min(zo, zi), max(zo, zi), D + 0.5, rnd, D)
            gcol(f'col_cuccetta{k}', a + 0.15, b - 0.9, D, D + 0.6, min(zo, zi), max(zo, zi), r, col)
            zm = s * (CW + 0.5)
            g.box(b - 0.55, b - 0.1, D + 0.8, D + 0.85, zm - 0.2, zm + 0.2, (0.85, 0.85, 0.82))  # il lavandino
            g.box(b - 0.6, b - 0.08, D, D + 1.8, (s * (CW + 1.5)) - 0.35, (s * (CW + 1.5)) + 0.35, WOOD)
            gcol(f'col_armadietto{k}', b - 0.6, b - 0.08, D, D + 1.8, (s * (CW + 1.5)) - 0.35, (s * (CW + 1.5)) + 0.35, r, col)
            if rnd.random() < 0.5:  # roba di chi ci abita: una valigia, i vestiti appesi
                g.box(a + 0.3, a + 1.0, D, D + 0.25, zi - s * 0.2 - 0.25, zi - s * 0.2 + 0.25, (0.35, 0.25, 0.18))
            gempty(f'punto_cabina{k}', ((a + b) / 2 - 0.3, D, s * (CW + 1.2)), r, col)
            # la porta della cabina, spalancata verso dentro contro il tramezzo
            zd = s * (CW + 0.06)
            xd = (a + b) / 2 - 0.4
            g.box(xd - 0.05, xd, D + 0.02, D + 1.84, min(zd, zd + s * 0.78), max(zd, zd + s * 0.78), (0.62, 0.45, 0.3))
            g.box(xd, xd + 0.03, D + 0.95, D + 0.98, min(zd + s * 0.6, zd + s * 0.72), max(zd + s * 0.6, zd + s * 0.72), BRASS)
    gempty('punto_corridoio', (0.0, D, 0.0), r, col)
    g.box(X0 - 0.1, X1 + 0.1, D + H, D + H + 0.12, Z0 - 0.1, Z1 + 0.1, WHITE)
    gcol('col_ponte1_tetto', X0, X1, D + H, D + H + 0.12, Z0, Z1, r, col)
    # il secondo ponte: il salone a finestroni (vuoto, i vetri rotti qua e là), la passeggiata attorno
    Y2 = D + H + 0.12
    glazed(g, gv, -16.0, 12.0, -3.6, 3.6, Y2, 2.3, WHITE, door=('dietro', -0.5, 0.5), sill=0.8, top=2.0, r=r, col=col,
           name='ponte2', roof_color=WHITE, hole=(-12.7, -9.3, -3.5, -2.5))
    rect_rail(g, X0, X1, Z0, Z1, Y2, 1.0, r=r, col=col, name='ringhiera2', gap=(2.5, 3.5))
    stairs(g, X0 - 2.4, D, X0, Y2, 2.6, 3.4, r=r, col=col, name='scala1')
    for x in (-12.0, -4.0, 4.0, 10.0):
        for s in (-1, 1):
            lifering(g, x, Y2 + 0.7, s * (Z1 + 0.06))
    # il terzo ponte: la plancia davanti, il fumaiolo grande, le scialuppe sui due lati
    Y3 = Y2 + 2.3 + 0.1
    glazed(g, gv, 6.0, 11.5, -3.0, 3.0, Y3, 2.1, WHITE, door=('dietro', -0.4, 0.4), r=r, col=col, name='plancia',
           roof_color=WHITE)
    wheel(g, 10.3, Y3 + 1.1, 0.0, ring=False)
    gempty('punto_plancia', (9.5, Y3, 0.0), r, col)
    rect_rail(g, -16.0, 12.0, -3.6, 3.6, Y3, 1.0, r=r, col=col, name='ringhiera3')
    # la scala per la plancia sta dentro al salone e sbuca dal tetto
    stairs(g, -9.2, Y2, -12.7, Y3, -3.4, -2.6, r=r, col=col, name='scala2')
    funnel(g, -4.0, Y3, 0.0, 3.0, 0.9, band=HULL_BLUE)
    gcol('col_fumaiolo', -5.0, -3.0, Y3, Y3 + 3.0, -0.9, 0.9, r, col)
    for s in (-1, 1):  # le scialuppe sulle gru
        zc = s * 2.6
        g.blob(1.0, Y3 + 1.0, zc, 2.0, 0.35, 0.6, (0.85, 0.5, 0.15), seg=12, rings=5)
        g.box(-0.6, 2.6, Y3 + 1.15, Y3 + 1.2, zc - 0.45, zc + 0.45, (0.3, 0.32, 0.3))
        for x in (-0.5, 2.5):
            g.tube((x, Y3, zc - s * 0.3), (x, Y3 + 1.6, zc), 0.05, STEEL, seg=5)
        gcol(f'col_scialuppa_{"s" if s < 0 else "d"}', -1.0, 3.0, Y3, Y3 + 1.4, zc - 0.65, zc + 0.65, r, col)
    # a prua l'argano dell'ancora, le bitte; il pennone con la bandiera sbiadita a poppa
    for s in (-1, 1):
        bollard(g, 20.0, D + 0.3, s * 3.0)
        bollard(g, -21.5, D, s * 3.5)
    g.box(19.0, 20.0, D + 0.3, D + 0.9, -0.6, 0.6, IRON)
    g.tube((19.5, D + 0.75, -0.7), (19.5, D + 0.75, 0.7), 0.25, IRON, seg=10)
    g.tube((-24.0, D, 0.0), (-24.0, D + 3.5, 0.0), 0.04, STEEL, seg=5)
    g.box(-24.0, -23.0, D + 2.8, D + 3.4, -0.01, 0.01, (0.55, 0.5, 0.45))
    P.make('nave-crociera', r, col)
    V.make('vetro_finestre', r, col)
    deck_cols(secs, r, col, 'coperta')
    ship_points(r, col, secs, -3.0)
    return [r]


# ============================================================ pontone
def pontone():
    r, col = fk.root('pontone', 0.0)
    rnd = random.Random(4400)
    P = fk.Part(4400)
    g = G(P)
    V = fk.Part(4401)
    gv = G(V)
    L, W, D, DR = 12.0, 8.0, 0.8, 0.8
    secs = sections(L, W, D, DR, bow=0.06, stern=0.06, bow_w=0.95, stern_w=0.95, n=8)
    hull(P, secs, HULL_GREEN)
    deck_plate(P, secs, (0.4, 0.38, 0.34))
    rust_streaks(g, secs, -1, rnd, 6)
    rust_streaks(g, secs, 1, rnd, 6)
    # la baracca di lamiera ondulata: x -5..-1, z -3,5..0, porta a +x
    X0, X1, Z0, Z1, H = -5.2, -1.2, -3.6, 0.0, 2.2
    cabin(g, gv, X0, X1, Z0, Z1, D, H, (0.55, 0.55, 0.5), doors=[('davanti', -2.2, -1.4)], ports=[('d', -3.2)], r=r,
          col=col, name='baracca', roof_color=RUST)
    for k in range(int((X1 - X0) / 0.15)):  # le onde della lamiera, sui fianchi
        x = X0 + k * 0.15
        for zz in (Z0 - 0.015, Z1 + 0.005):
            g.box(x, x + 0.05, D, D + H, zz, zz + 0.01, (0.48, 0.48, 0.44))
    bunk(g, X0 + 0.15, X0 + 1.05, Z0 + 0.15, Z0 + 2.1, D + 0.45, rnd, D)
    gempty('punto_branda', (X0 + 0.6, D + 0.55, Z0 + 1.1), r, col)
    gcol('col_branda', X0 + 0.15, X0 + 1.05, D, D + 0.55, Z0 + 0.15, Z0 + 2.1, r, col)
    stove(g, X1 - 0.5, D, -0.5)
    g.blob(X0 + 2.2, D + 0.2, -1.0, 0.5, 0.2, 0.5, (0.35, 0.42, 0.35))  # la rete da rammendare per terra
    g.box(X0 + 2.0, X0 + 2.4, D, D + 0.45, -2.8, -2.4, WOOD_L)  # lo sgabello
    Dd = fk.Part(4402)
    gd = G(Dd)
    gd.box(X1, X1 + 0.04, D + 0.02, D + 1.84, -2.2, -1.4, (0.5, 0.5, 0.46))
    tagged(Dd, 'porta', (X1 + 0.02, D, -2.2), r, col)
    gempty('punto_porta', (X1 + 0.6, D, -1.8), r, col)
    # le reti appese ad asciugare fra due pali, i galleggianti, le cassette del pesce, la barca capovolta
    for x in (0.5, 5.0):
        g.tube((x, D, 2.5), (x, D + 2.2, 2.5), 0.05, WOOD_G, seg=5)
    g.tube((0.5, D + 2.1, 2.5), (5.0, D + 2.1, 2.5), 0.02, ROPE, seg=4)
    for k in range(10):
        x = 0.7 + k * 0.42
        g.box(x, x + 0.4, D + 0.9 + rnd.uniform(-0.15, 0.1), D + 2.1, 2.48, 2.52, (0.35, 0.42, 0.35))
        g.blob(x + 0.2, D + 2.05, 2.5, 0.05, 0.05, 0.05, (0.85, 0.55, 0.15), seg=5, rings=3)
    for k in range(4):
        x, z = 1.0 + (k % 2) * 0.7, -2.0 + (k // 2) * 0.55
        g.box(x - 0.3, x + 0.3, D + (k // 2) * 0.0, D + 0.25, z - 0.22, z + 0.22, (0.55, 0.42, 0.25))
    g.blob(3.8, D + 0.35, -2.0, 1.8, 0.35, 0.6, (0.3, 0.42, 0.5), seg=10, rings=4)  # la barca capovolta
    gcol('col_barca', 2.0, 5.6, D, D + 0.7, -2.6, -1.4, r, col)
    for x in (-5.5, 5.5):
        for s in (-1, 1):
            bollard(g, x, D, s * 3.6)
    for x in (-3.0, 3.0):
        for s in (-1, 1):
            tyre(g, (x, D - 0.3, s * (W / 2 + 0.1)), axis='z', rad=0.3)
    P.make('pontone', r, col)
    V.make('vetro_oblo', r, col)
    deck_cols(secs, r, col, 'coperta')
    ship_points(r, col, secs, 2.0)
    return [r]


# ============================================================ scaletta-bordo, rete-bordo
def scaletta():
    r, col = fk.root('scaletta-bordo', 0.0)
    P = fk.Part(4500)
    g = G(P)
    H = 2.6  # dal bordo a 0,6 sotto l'acqua (bordo a 2)
    for zz in (-0.22, 0.22):
        g.tube((0.0, 0.0, zz), (0.25, -0.1, zz), 0.025, STEEL, seg=5)  # i ganci sul bordo
        g.tube((0.25, -0.1, zz), (0.25, 0.9, zz), 0.025, STEEL, seg=5)  # i corrimano sopra il bordo
        g.tube((0.25, -0.1, zz), (0.3, -H, zz), 0.025, STEEL, seg=5)
    y = -0.35
    while y > -H:
        t = -y / H
        g.tube((0.25 + 0.05 * t, y, -0.22), (0.25 + 0.05 * t, y, 0.22), 0.018, RUST_L, seg=4)
        y -= 0.3
    P.make('scaletta', r, col)
    gempty('punto_acqua', (0.6, -0.4, 0.0), r, col)
    gempty('punto_bordo', (-0.5, 0.0, 0.0), r, col)
    gcol('col_scaletta', 0.2, 0.35, -H, 0.9, -0.25, 0.25, r, col)
    return [r]


def rete():
    r, col = fk.root('rete-bordo', 0.0)
    P = fk.Part(4510)
    g = G(P)
    H, Wd = 2.6, 1.0
    rnd = random.Random(4510)
    g.tube((0.05, 0.0, -Wd), (0.05, 0.0, Wd), 0.03, ROPE, seg=5)
    n = 8
    for i in range(n + 1):
        z = -Wd + 2 * Wd * i / n
        pts = [(0.08 + 0.1 * math.sin(k * 0.7 + i) * 0.5, -k * 0.3, z + 0.05 * math.sin(k + i)) for k in range(int(H / 0.3) + 1)]
        for p, q in zip(pts, pts[1:]):
            g.tube(p, q, 0.015, ROPE, seg=4)
    for k in range(1, int(H / 0.3) + 1):
        y = -k * 0.3
        g.tube((0.08, y, -Wd), (0.08, y, Wd), 0.015, ROPE, seg=4)
    P.make('rete', r, col)
    gempty('punto_acqua', (0.6, -0.4, 0.0), r, col)
    gempty('punto_bordo', (-0.5, 0.0, 0.0), r, col)
    gcol('col_rete', 0.0, 0.2, -H, 0.0, -Wd, Wd, r, col)
    return [r]


# ============================================================ passerella-molo
def passerella_molo():
    """la passerella dalla coperta al molo, in discesa: origine sul bordo della coperta, scende verso +x"""
    for i, (v, (L, H)) in enumerate({'nave': (4.4, 0.8), 'rimorchiatore': (2.6, 0.4), 'chiatta': (2.4, 0.2)}.items()):
        r, col = fk.root('passerella-molo-' + v, i * 6.0)
        rnd = random.Random(4600 + i)
        P = fk.Part(4600 + i)
        g = G(P)
        W = 0.6
        at = lambda x, y=0.0: y - H * x / L
        ang = math.atan2(-H, L)
        for s in (-1, 1):
            g.tube((0.0, at(0, -0.06), s * W), (L, at(L, -0.02), s * W), 0.05, RUST, seg=5)
        n = int(L / 0.24)
        for k in range(n):  # le assi in traverso, una ogni tanto manca o è di un altro legno
            x = (k + 0.5) * L / n
            c = rnd.choice([WOOD, WOOD_L, WOOD_G])
            j = rnd.uniform(-0.04, 0.04)
            g.box(x - 0.105, x + 0.105, at(x, -0.045), at(x, -0.005), -W + j, W + j, c, rot=(0.0, 0.0, ang))
        for s in (-1, 1):  # i paletti e il corrimano di corda
            m = 4 if L > 3 else 3
            pts = []
            for k in range(m):
                x = 0.15 + k * (L - 0.4) / (m - 1)
                g.tube((x, at(x), s * W), (x + rnd.uniform(-0.03, 0.03), at(x, 0.95), s * W), 0.02, STEEL, seg=4)
                pts.append((x, at(x, 0.93), s * W))
            for p, q in zip(pts, pts[1:]):
                mid = ((p[0] + q[0]) / 2, (p[1] + q[1]) / 2 - 0.1, p[2])
                g.tube(p, mid, 0.016, ROPE, seg=4)
                g.tube(mid, q, 0.016, ROPE, seg=4)
        P.make('passerella', r, col)
        cols_box('col_passerella', (L / 2, -H / 2 - 0.05, 0.0), (math.hypot(L, H), 0.1, 2 * W), r, col, rz=ang)


SHIPS = {'passerella-molo': passerella_molo, 'chiatta': chiatta, 'rimorchiatore': rimorchiatore, 'battello': battello, 'nave-crociera': crociera,
         'pontone': pontone, 'scaletta-bordo': scaletta, 'rete-bordo': rete}

ASSETS = SHIPS  # per blender/casa/rifai.py


def run(base, only=None):
    return vk.run_assets(SHIPS, base, only)
