# Attrezzi comuni dei modelli di Navi (docs/design.md, «Navi, la città sull'acqua»): lo scafo fatto a sezioni, la
# ringhiera, le cabine di lamiera con gli oblò, la ruggine. Coordinate del gioco: x avanti (la prua), y su, z; per
# le navi y = 0 è il pelo dell'acqua. Gli attrezzi di base (muri coi buchi, scatole d'urto) sono in
# blender/villette/vk.py.
import math, random, builtins
from mathutils import Vector
from arsenale import G, gempty, tagged
import vk
from vk import gcol, cols_box, slab
fk = builtins.fk

RUST = (0.45, 0.24, 0.12)
RUST_D = (0.3, 0.16, 0.09)
RUST_L = (0.6, 0.36, 0.18)
IRON = (0.15, 0.15, 0.16)
STEEL = (0.42, 0.43, 0.44)
DECK = (0.38, 0.36, 0.33)
WHITE = (0.85, 0.84, 0.78)
GLASS = (0.3, 0.38, 0.4)
WOOD = (0.48, 0.3, 0.16)
WOOD_L = (0.62, 0.45, 0.28)
WOOD_G = (0.5, 0.47, 0.42)
BRASS = (0.78, 0.6, 0.28)
RED = (0.62, 0.14, 0.1)
TYRE = (0.1, 0.1, 0.1)
ROPE = (0.7, 0.62, 0.45)
BLANKET = (0.5, 0.18, 0.15)
CLOTH = (0.6, 0.55, 0.45)


def sections(L, W, deck, draft, bow=0.22, stern=0.08, bow_w=0.35, stern_w=0.85, rake=0.0, sheer=0.0, n=14):
    """le sezioni dello scafo, da poppa (-x) a prua (+x): (x, mezza larghezza, fondo, coperta).
    rake: quanto sale il fondo a prua (le chiatte), sheer: quanto sale la coperta a prua"""
    out = []
    for i in range(n + 1):
        t = i / n
        x = -L / 2 + L * t
        if t > 1 - bow:
            u = (t - (1 - bow)) / bow
            hw = W / 2 * (1 - (1 - bow_w) * u ** 1.6)
        elif t < stern:
            u = (stern - t) / stern
            hw = W / 2 * (1 - (1 - stern_w) * u ** 2)
        else:
            hw = W / 2
        bot = -draft
        if rake and t > 1 - bow:
            bot = -draft + (draft + deck * 0.3) * rake * ((t - (1 - bow)) / bow) ** 1.3
        d = deck + sheer * max(0.0, (t - 0.5) / 0.5) ** 2
        out.append((x, hw, bot, d))
    return out


def _quad(P, pts, color, center):
    """un quadrilatero (punti del gioco) girato verso fuori rispetto a center"""
    a = [Vector(p) for p in pts]
    n = (a[1] - a[0]).cross(a[2] - a[0])
    c = sum(a, Vector()) / len(a)
    if n.dot(c - Vector(center)) < 0:
        a = a[::-1]
    P._add([(p.x, -p.z, p.y) for p in a], [tuple(range(len(a)))], color)


def hull(P, secs, color, below=RUST_D, band=None):
    """lo scafo aperto sopra: fianchi, fondo, specchio di poppa e la prua chiusa. Sotto l'acqua più scuro;
    band = (y0, y1, colore): la fascia dipinta sotto la coperta"""
    for (x0, w0, b0, d0), (x1, w1, b1, d1) in zip(secs, secs[1:]):
        cy = (b0 + d0) / 2
        for s in (-1, 1):
            # il fianco: sopra l'acqua e sotto, con la fascia
            ys0 = [b0, min(0.0, d0), d0]
            ys1 = [b1, min(0.0, d1), d1]
            for k in range(2):
                col = below if k == 0 else color
                p = [(x0, ys0[k], s * w0 * (0.9 if k == 0 else 1.0)), (x1, ys1[k], s * w1 * (0.9 if k == 0 else 1.0)),
                     (x1, ys1[k + 1], s * w1), (x0, ys0[k + 1], s * w0)]
                _quad(P, p, col, ((x0 + x1) / 2, cy, 0.0))
            if band:
                p = [(x0, d0 - band[1], s * (w0 + 0.01)), (x1, d1 - band[1], s * (w1 + 0.01)),
                     (x1, d1 - band[0], s * (w1 + 0.01)), (x0, d0 - band[0], s * (w0 + 0.01))]
                _quad(P, p, band[2], ((x0 + x1) / 2, cy, 0.0))
        p = [(x0, b0, -w0 * 0.9), (x1, b1, -w1 * 0.9), (x1, b1, w1 * 0.9), (x0, b0, w0 * 0.9)]
        _quad(P, p, below, ((x0 + x1) / 2, cy, 0.0))
    for (x, w, b, d), sgn in ((secs[0], -1), (secs[-1], 1)):
        p = [(x, b, -w * 0.9), (x, b, w * 0.9), (x, min(0.0, d), w), (x, min(0.0, d), -w)]
        _quad(P, p, below, (x - sgn, (b + d) / 2, 0.0))
        p = [(x, min(0.0, d), -w), (x, min(0.0, d), w), (x, d, w), (x, d, -w)]
        _quad(P, p, color, (x - sgn, (b + d) / 2, 0.0))


def deck_plate(P, secs, color, skip=None):
    """la coperta di lamiera sopra lo scafo; skip = (x0, x1, z0, z1) il buco della stiva"""
    for (x0, w0, b0, d0), (x1, w1, b1, d1) in zip(secs, secs[1:]):
        if skip and x0 >= skip[0] - 1e-6 and x1 <= skip[1] + 1e-6:
            for z0, z1 in ((-w0, skip[2]), (skip[3], w0)):
                P._add([(x0, -z0, d0), (x1, -z0, d1), (x1, -z1, d1), (x0, -z1, d0)], [(3, 2, 1, 0)], color)
            continue
        P._add([(x0, w0, d0), (x1, w1, d1), (x1, -w1, d1), (x0, -w0, d0)], [(3, 2, 1, 0)], color)


def edge_points(secs, side):
    return [(x, d, side * w) for x, w, b, d in secs]


def rail(g, secs, h=1.0, color=STEEL, posts=1.5, skip_x=(), both=True, top=0.04):
    """la ringhiera lungo il bordo della coperta: montanti, corrimano e un filo in mezzo.
    skip_x: tratti (x0, x1) senza ringhiera (dove si sale)"""
    def skip(x):
        return any(a <= x <= b for a, b in skip_x)
    for s in ((-1, 1) if both else (1,)):
        pts = edge_points(secs, s)
        pts = [(p[0], p[1], p[2] - s * 0.05) for p in pts]
        acc = 0.0
        for p, q in zip(pts, pts[1:]):
            mid = ((p[0] + q[0]) / 2)
            if skip(mid):
                continue
            g.tube((p[0], p[1] + h, p[2]), (q[0], q[1] + h, q[2]), top, color, seg=5)
            g.tube((p[0], p[1] + h * 0.5, p[2]), (q[0], q[1] + h * 0.5, q[2]), 0.012, color, seg=4)
            seg_len = math.dist(p, q)
            k = 0.0
            while k < seg_len:
                t = k / seg_len
                x, y, z = (p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t)
                if not skip(x):
                    g.tube((x, y, z), (x, y + h, z), 0.022, color, seg=5)
                k += posts


def rail_cols(secs, h, r, col, name, skip_x=()):
    """scatole d'urto della ringhiera (una per tratto fra due sezioni)"""
    for s in (-1, 1):
        for i, ((x0, w0, b0, d0), (x1, w1, b1, d1)) in enumerate(zip(secs, secs[1:])):
            if any(a <= (x0 + x1) / 2 <= b for a, b in skip_x):
                continue
            c = ((x0 + x1) / 2, (d0 + d1) / 2 + h / 2, s * (w0 + w1) / 2 - s * 0.05)
            L = math.hypot(x1 - x0, (w1 - w0))
            ang = math.atan2(s * (w1 - w0), x1 - x0)
            cols_box(f'col_{name}{"s" if s < 0 else "d"}{i}', c, (L, h, 0.08), r, col, ry=-ang)


def deck_cols(secs, r, col, name, skip=None):
    """le scatole d'urto della coperta (spesse 0,2 sotto la lamiera), a pezzi lungo x"""
    for i, ((x0, w0, b0, d0), (x1, w1, b1, d1)) in enumerate(zip(secs, secs[1:])):
        w = min(w0, w1)
        d = (d0 + d1) / 2
        if skip and x0 >= skip[0] - 1e-6 and x1 <= skip[1] + 1e-6:
            gcol(f'col_{name}{i}a', x0, x1, d - 0.2, d, -w, skip[2], r, col)
            gcol(f'col_{name}{i}b', x0, x1, d - 0.2, d, skip[3], w, r, col)
            continue
        gcol(f'col_{name}{i}', x0, x1, d - 0.2, d, -w, w, r, col)


def porthole(g, axis, plane, a, y, out, rad=0.16, glass=None):
    """un oblò d'ottone sul muro: axis 'x' = muro che corre lungo z (a = z), 'z' = lungo x (a = x); out = ±1"""
    if axis == 'x':
        p0, p1 = (plane, y, a), (plane + out * 0.04, y, a)
    else:
        p0, p1 = (a, y, plane), (a, y, plane + out * 0.04)
    g.tube(p0, p1, rad, BRASS, seg=12)
    if glass is not None:
        if axis == 'x':
            glass.tube((plane + out * 0.041, y, a), (plane + out * 0.045, y, a), rad * 0.75, GLASS, seg=12)
        else:
            glass.tube((a, y, plane + out * 0.041), (a, y, plane + out * 0.045), rad * 0.75, GLASS, seg=12)


def cabin(g, glass, x0, x1, z0, z1, y0, h, color, doors=(), ports=(), r=None, col=None, name='cabina', t=0.08,
          roof=True, roof_color=None):
    """una cabina di lamiera, cava: quattro muri coi buchi, il tetto. doors: (lato, a0, a1) con lato in
    'davanti' (+x), 'dietro' (-x), 's' (-z), 'd' (+z), alte 1,85; ports: (lato, a) gli oblò a 1,3 dal pavimento.
    Fa anche gli urti se r è dato."""
    holes = {'davanti': [], 'dietro': [], 's': [], 'd': []}
    for side, a0, a1 in doors:
        holes[side].append((a0, a1, y0, y0 + 1.85))
    py = y0 + min(1.3, h - 0.45)
    for side, a in ports:
        holes[side].append((a - 0.12, a + 0.12, py - 0.12, py + 0.12))
    vk.wall(g, 'x', x1 - t, x1, z0, z1, y0, y0 + h, holes['davanti'], color, r=r, col=col, name=name + '_davanti')
    vk.wall(g, 'x', x0, x0 + t, z0, z1, y0, y0 + h, holes['dietro'], color, r=r, col=col, name=name + '_dietro')
    vk.wall(g, 'z', z0, z0 + t, x0 + t, x1 - t, y0, y0 + h, holes['s'], color, r=r, col=col, name=name + '_s')
    vk.wall(g, 'z', z1 - t, z1, x0 + t, x1 - t, y0, y0 + h, holes['d'], color, r=r, col=col, name=name + '_d')
    for side, a in ports:
        if side == 'davanti':
            porthole(g, 'x', x1, a, py, 1, rad=0.17, glass=glass)
        elif side == 'dietro':
            porthole(g, 'x', x0, a, py, -1, rad=0.17, glass=glass)
        elif side == 's':
            porthole(g, 'z', z0, a, py, -1, rad=0.17, glass=glass)
        else:
            porthole(g, 'z', z1, a, py, 1, rad=0.17, glass=glass)
    if roof:
        g.box(x0 - 0.05, x1 + 0.05, y0 + h, y0 + h + 0.08, z0 - 0.05, z1 + 0.05, roof_color or color)
        if r is not None:
            gcol(f'col_{name}_tetto', x0, x1, y0 + h, y0 + h + 0.08, z0, z1, r, col)
    for side, a0, a1 in doors:  # le soglie alte delle porte stagne
        if side in ('davanti', 'dietro'):
            xx = x1 - t if side == 'davanti' else x0
            g.box(xx - 0.02, xx + t + 0.02, y0, y0 + 0.15, a0, a1, color)
        else:
            zz = z0 if side == 's' else z1 - t
            g.box(a0, a1, y0, y0 + 0.15, zz - 0.02, zz + t + 0.02, color)


def bunk(g, x0, x1, z0, z1, y, rnd, floor, color=STEEL):
    """una cuccetta di ferro col materasso e la coperta, sulle gambe dal pavimento (floor)"""
    g.box(x0, x1, y - 0.05, y, z0, z1, color)
    for xx in (x0 + 0.03, x1 - 0.03):
        for zz in (z0 + 0.03, z1 - 0.03):
            g.tube((xx, floor, zz), (xx, y - 0.05, zz), 0.02, color, seg=4)
    g.box(x0 + 0.02, x1 - 0.02, y, y + 0.1, z0 + 0.02, z1 - 0.02, (0.62, 0.58, 0.48))
    g.box(x0 + 0.02, x1 - 0.02, y + 0.08, y + 0.14, z0 + 0.02, (z0 + z1) / 2 + 0.3 * (z1 - z0) / 2, BLANKET if rnd.random() < 0.5 else (0.3, 0.35, 0.45))


def tyre(g, c, axis='x', rad=0.32):
    """un copertone appeso come parabordo"""
    vk.ring(g, c, rad, 0.1, TYRE, axis=axis, n=10, seg=5)


def rust_streaks(g, secs, side, rnd, n=12):
    """le colate di ruggine sotto gli ombrinali, sul fianco"""
    for k in range(n):
        i = rnd.randint(1, len(secs) - 2)
        x, w, b, d = secs[i]
        h = rnd.uniform(0.3, max(0.35, d - 0.2))
        g.box(x - 0.06, x + 0.06, d - h, d - 0.05, side * w - 0.01 * side, side * w + 0.012 * side, RUST_L if k % 2 else RUST)


def bollard(g, x, y, z):
    """la bitta doppia per le funi"""
    g.box(x - 0.3, x + 0.3, y, y + 0.06, z - 0.15, z + 0.15, IRON)
    for dx in (-0.18, 0.18):
        g.tube((x + dx, y, z), (x + dx, y + 0.4, z), 0.09, IRON, seg=8)
        g.tube((x + dx, y + 0.4, z), (x + dx, y + 0.44, z), 0.11, IRON, seg=8)


def coil(g, x, y, z, rad=0.35, color=ROPE):
    """una fune arrotolata sulla coperta"""
    for k in range(3):
        vk.ring(g, (x, y + 0.04 + k * 0.05, z), rad - k * 0.06, 0.035, color, axis='y', n=10, seg=4)
