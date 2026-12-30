# Navi, la città sull'acqua: la scaletta e la rete appese ai bordi, e i pezzi di nave che usano anche il molo e le barche
# (molo.py). Le navi vere e proprie stanno in flotta.py, rifatte il 30 dicembre 2026. Coordinate del gioco: x avanti, y su, z.
# Si lancia: navi.run(cartella blender/, [id...]).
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



def stove(g, x, y, z):
    """la stufetta di ghisa col tubo che esce dal tetto"""
    g.box(x - 0.2, x + 0.2, y, y + 0.55, z - 0.2, z + 0.2, IRON)
    g.box(x - 0.22, x + 0.22, y + 0.55, y + 0.6, z - 0.22, z + 0.22, (0.22, 0.22, 0.23))
    g.tube((x, y + 0.6, z), (x, y + 2.6, z), 0.06, (0.3, 0.3, 0.3), seg=6)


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


SHIPS = {'scaletta-bordo': scaletta, 'rete-bordo': rete}

ASSETS = SHIPS  # per blender/casa/rifai.py


def run(base, only=None):
    return vk.run_assets(SHIPS, base, only)
