# Il furgone delle armi del colpo in banca (docs/colpo-banca.md). Coordinate del gioco, davanti +x, origine a terra.
# Marchi e nomi inventati. L'auto della fuga sta in blender/auto-fuga/carrozzeria.py.
# Si lancia: mezzi.run(cartella blender/, [id...]).
import math, builtins
import sputnik as S
from arredo import tube, line, ring, start, n_, TAU
from bottino import ball
from strutture import loft, shade
fk = builtins.fk
gbox, gcol = S.gbox, S.gcol

BLACK = (0.06, 0.06, 0.065)
TYRE = (0.08, 0.08, 0.08)
STEEL = (0.62, 0.63, 0.62)
CHROME = (0.78, 0.79, 0.8)
LAMP = (0.95, 0.94, 0.82)
AMBER = (0.95, 0.5, 0.1)
RED = (0.7, 0.07, 0.06)
GLASS = (0.55, 0.68, 0.72)
SEAT = (0.3, 0.33, 0.4)
SEAT_L = (0.42, 0.45, 0.52)


def pane(P, pts, t, c):
    """lastra sottile fra quattro punti (x, y, z), spessa t lungo la normale"""
    (ax, ay, az), (bx, by, bz), _, (dx, dy, dz) = pts
    u, v = (bx - ax, by - ay, bz - az), (dx - ax, dy - ay, dz - az)
    n = (u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0])
    l = math.sqrt(sum(q * q for q in n)) or 1
    n = tuple(q / l * t / 2 for q in n)
    loft(P, [[(x + s * n[0], y + s * n[1], z + s * n[2]) for x, y, z in pts] for s in (-1, 1)], c, **n_)


def bar(P, a, b, w, h, c):
    """un montante: barra a sezione rettangolare (w lungo x, h lungo z) da a a b"""
    f = lambda p: [(p[0] - w / 2, p[1], p[2] - h / 2), (p[0] + w / 2, p[1], p[2] - h / 2), (p[0] + w / 2, p[1], p[2] + h / 2), (p[0] - w / 2, p[1], p[2] + h / 2)]
    loft(P, [f(a), f(b)], c, **n_)


def seat(P, x, y, z, w=0.24, back=0.62, lean=0.14):
    gbox(P, x - 0.24, x + 0.26, y - 0.14, y, z - w, z + w, SEAT, rot=(0, 0, 0.05), **n_)
    gbox(P, x - 0.17, x + 0.2, y - 0.02, y + 0.012, z - w * 0.62, z + w * 0.62, SEAT_L, rot=(0, 0, 0.05), **n_)
    gbox(P, x - 0.36, x - 0.24, y - 0.08, y + back, z - w, z + w, SEAT, rot=(0, 0, lean), **n_)
    gbox(P, x - 0.25, x - 0.215, y + 0.04, y + back - 0.08, z - w * 0.62, z + w * 0.62, SEAT_L, rot=(0, 0, lean), **n_)


# ============================================================ il furgone delle armi
def van_armi():
    """furgone panciuto col muso corto, bianco sporco, la scritta di una ditta di frigoriferi che non esiste. Dietro, dai
    vetri, le casse. Si guida: cabina coi vetri veri, volante e cruscotto"""
    r, col, P, _ = start('van-armi', 9200)
    V = fk.Part(9202)
    C, D, BL = (0.83, 0.82, 0.76), (0.7, 0.68, 0.61), (0.2, 0.36, 0.52)
    m_ = dict(mottle=0.03)
    HW, FA, RA, R = 0.95, 1.5, -1.4, 0.35
    arch = lambda cx: [(cx - 0.47, 0.42), (cx - 0.44, 0.62), (cx - 0.28, 0.8), (cx + 0.28, 0.8), (cx + 0.44, 0.62), (cx + 0.47, 0.42)]
    low = [(-2.4, 0.42)] + arch(RA) + arch(FA) + [(2.36, 0.42), (2.42, 0.6), (2.4, 0.95), (2.3, 1.06), (1.66, 1.16), (-2.4, 1.16)]
    for s in (-1, 1):
        loft(P, [[(x, y, s * (HW - 0.07)) for x, y in low], [(x, y, s * (HW - 0.02)) for x, y in low], [(x * 0.995, y, s * HW) for x, y in low]], C, **m_)
        gbox(P, -2.38, 2.2, 0.86, 1.0, s * HW - 0.006, s * HW + 0.008, BL, **n_)       # la fascia blu
        # il cassone sopra la cintura: fianco pieno, che stringe verso il tetto
        loft(P, [[(-2.4, 1.15, z), (0.42, 1.15, z), (0.42, 1.98, z - s * 0.09), (-2.36, 1.98, z - s * 0.09)] for z in (s * (HW - 0.06), s * HW)], C, **m_)
        # la cabina: montanti, portiera, vetri, specchio
        bar(P, (1.7, 1.14, s * 0.9), (1.2, 1.97, s * 0.82), 0.08, 0.06, C)
        bar(P, (0.45, 1.14, s * 0.92), (0.45, 1.97, s * 0.84), 0.1, 0.06, C)
        gbox(P, 0.4, 1.68, 1.13, 1.17, s * 0.92 - 0.03, s * 0.92 + 0.03, C, **n_)
        for x in (0.44, 1.56):
            gbox(P, x - 0.007, x + 0.007, 0.5 if x < 1 else 0.86, 1.14, s * HW - 0.004, s * HW + 0.007, (0.35, 0.34, 0.31), **n_)
        gbox(P, 0.52, 0.66, 1.05, 1.08, s * HW, s * HW + 0.03, CHROME, **n_)
        pane(V, [(1.66, 1.17, s * 0.905), (0.5, 1.17, s * 0.915), (0.5, 1.94, s * 0.84), (1.2, 1.94, s * 0.825)], 0.006, GLASS)
        bar(P, (1.5, 1.2, s * 0.92), (1.55, 1.3, s * 1.06), 0.02, 0.02, BLACK)
        gbox(P, 1.52, 1.57, 1.24, 1.52, s * 1.1 - 0.075, s * 1.1 + 0.075, BLACK, **n_)
        gbox(P, 1.514, 1.52, 1.26, 1.5, s * 1.1 - 0.06, s * 1.1 + 0.06, (0.65, 0.74, 0.78), **n_)
        # ruote, dentro i passaruota
        for cx in (FA, RA):
            gbox(P, cx - 0.46, cx + 0.46, 0.42, 0.84, s * 0.6 - 0.02, s * 0.6 + 0.02, BLACK, **n_)
            gbox(P, cx - 0.46, cx + 0.46, 0.8, 0.84, min(s * 0.6, s * 0.9), max(s * 0.6, s * 0.9), BLACK, **n_)
            tube(P, (cx, R, s * 0.69), (cx, R, s * 0.91), R, TYRE, 18, **n_)
            tube(P, (cx, R, s * 0.9), (cx, R, s * 0.925), 0.2, STEEL, 14, 0.17, **n_)
            ball(P, cx, R, s * 0.925, 0.07, 0.07, 0.02, CHROME, 8, 4)
        # fari, frecce, luci dietro
        tube(P, (2.36, 0.82, s * 0.68), (2.44, 0.82, s * 0.68), 0.13, CHROME, 16, **n_)
        ball(P, 2.43, 0.82, s * 0.68, 0.035, 0.11, 0.11, LAMP, 12, 6)
        gbox(P, 2.38, 2.43, 0.58, 0.65, s * 0.7 - 0.1, s * 0.7 + 0.1, AMBER, **n_)
        for y0, y1, c in ((0.72, 0.86, RED), (0.87, 0.95, AMBER)):
            gbox(P, -2.44, -2.38, y0, y1, s * 0.86 - 0.06, s * 0.86 + 0.06, c, **n_)
    # pianale, tetto bombato con la presa d'aria, muso
    gbox(P, -2.36, 2.2, 0.42, 0.5, -0.88, 0.88, BLACK, **n_)
    roof = lambda x, y, w: [(x, y, -w), (x, y + 0.06, -w + 0.1), (x, y + 0.1, -0.3), (x, y + 0.1, 0.3), (x, y + 0.06, w - 0.1), (x, y, w)]
    loft(P, [roof(-2.38, 1.95, 0.86), roof(-1.2, 1.97, 0.87), roof(0.9, 1.97, 0.86), roof(1.26, 1.93, 0.83)], C, **m_)
    gbox(P, -0.9, -0.5, 2.05, 2.14, -0.2, 0.2, D, **n_)
    hood = lambda x, y, w: [(x, 0.8, -w), (x, y, -w), (x, y + 0.03, 0), (x, y, w), (x, 0.8, w)]
    loft(P, [hood(1.62, 1.17, 0.88), hood(2.0, 1.12, 0.88), hood(2.32, 1.03, 0.87), hood(2.4, 0.94, 0.86)], C, **m_)
    gbox(P, 2.33, 2.41, 0.5, 0.95, -0.88, 0.88, C, **m_)
    gbox(P, 2.4, 2.42, 0.62, 0.9, -0.42, 0.42, BLACK, **n_)
    for i in range(5):
        gbox(P, 2.415, 2.43, 0.64 + i * 0.054, 0.665 + i * 0.054, -0.41, 0.41, CHROME, **n_)
    for x in (2.47, -2.47):
        gbox(P, x - 0.05, x + 0.05, 0.4, 0.53, -0.93, 0.93, (0.4, 0.4, 0.38), **n_)
        gbox(P, x + (0.05 if x > 0 else -0.06), x + (0.06 if x > 0 else -0.05), 0.42, 0.52, -0.25, 0.25, (0.85, 0.85, 0.8), **n_)
    # parabrezza e tergicristalli
    pane(V, [(1.7, 1.17, -0.87), (1.7, 1.17, 0.87), (1.23, 1.93, 0.79), (1.23, 1.93, -0.79)], 0.006, GLASS)
    gbox(P, 1.62, 1.74, 1.13, 1.18, -0.88, 0.88, BLACK, **n_)
    for z in (-0.5, 0.15):
        bar(P, (1.72, 1.19, z), (1.52, 1.5, z + 0.3), 0.015, 0.02, BLACK)
    # dietro: due ante con gli oblò e la serratura
    for s in (-1, 1):
        gbox(P, -2.42, -2.36, 0.52, 1.36, min(s * 0.01, s * 0.86), max(s * 0.01, s * 0.86), C, **m_)
        gbox(P, -2.42, -2.36, 1.72, 1.97, min(s * 0.01, s * 0.8), max(s * 0.01, s * 0.8), C, **m_)
        for a, b in ((0.01, 0.13), (0.66, 0.83)):
            gbox(P, -2.42, -2.36, 1.34, 1.74, min(s * a, s * b), max(s * a, s * b), C, **m_)
        pane(V, [(-2.4, 1.36, s * 0.13), (-2.4, 1.36, s * 0.66), (-2.4, 1.72, s * 0.66), (-2.4, 1.72, s * 0.13)], 0.006, GLASS)
        for y in (0.7, 1.25, 1.85):
            gbox(P, -2.45, -2.41, y - 0.04, y + 0.04, s * 0.82 - 0.05, s * 0.82 + 0.05, (0.4, 0.4, 0.38), **n_)
    tube(P, (-2.45, 0.6, 0.06), (-2.45, 1.9, 0.06), 0.014, (0.4, 0.4, 0.38), 6, **n_)
    gbox(P, -2.47, -2.43, 1.05, 1.12, 0.02, 0.22, BLACK, **n_)
    # la paratia col finestrino, le casse, i fucili avvolti nella coperta
    gbox(P, 0.3, 0.34, 0.5, 1.5, -0.88, 0.88, (0.5, 0.5, 0.46), **n_)
    gbox(P, -2.3, 0.3, 0.5, 0.53, -0.86, 0.86, (0.42, 0.33, 0.24), **n_)
    for x, y, z, l, h, w in ((-1.9, 0.53, -0.28, 0.38, 0.42, 0.27), (-1.9, 0.95, -0.28, 0.36, 0.36, 0.25), (-1.9, 0.53, 0.31, 0.38, 0.56, 0.25), (-1.0, 0.53, -0.28, 0.44, 0.5, 0.27), (-1.0, 0.53, 0.31, 0.44, 0.34, 0.25), (-0.1, 0.53, 0, 0.32, 0.5, 0.6)):
        gbox(P, x - l, x + l, y, y + h, z - w, z + w, (0.3, 0.34, 0.2), **n_)
        for d in (-0.6, 0.6):
            gbox(P, x + d * l - 0.03, x + d * l + 0.03, y - 0.002, y + h + 0.012, z - w - 0.012, z + w + 0.012, (0.22, 0.25, 0.15), **n_)
        gbox(P, x - l - 0.012, x - l, y + h * 0.35, y + h * 0.65, z - 0.14, z + 0.14, (0.86, 0.8, 0.5), **n_)
    # dentro la cabina
    gbox(P, 0.34, 1.66, 0.5, 0.54, -0.86, 0.86, (0.17, 0.15, 0.14), **n_)
    gbox(P, 1.3, 1.66, 0.86, 1.14, -0.86, 0.86, (0.3, 0.33, 0.32), **n_)
    gbox(P, 1.24, 1.34, 1.02, 1.2, -0.68, -0.26, BLACK, **n_)
    for z in (-0.57, -0.38):
        tube(P, (1.24, 1.11, z), (1.234, 1.11, z), 0.07, (0.85, 0.85, 0.78), 16, **n_)
        bar(P, (1.231, 1.11, z), (1.231, 1.16, z + 0.03), 0.004, 0.008, RED)
    gbox(P, 1.1, 1.6, 0.54, 0.95, -0.1, 0.28, (0.3, 0.33, 0.32), **n_)                # il cofano del motore in cabina
    tube(P, (1.0, 0.54, -0.12), (0.98, 1.0, -0.1), 0.013, STEEL, 6, **n_)
    ball(P, 0.98, 1.02, -0.1, 0.03, 0.034, 0.03, BLACK, 8, 5)
    for z in (-0.47, 0.5):
        seat(P, 0.72, 0.95, z, 0.25, 0.66)
        gbox(P, 0.45, 0.95, 0.54, 0.82, z - 0.22, z + 0.22, BLACK, **n_)
    line(P, [(1.35, 0.95, -0.47), (1.13, 1.19, -0.47)], 0.025, BLACK, 7, **n_)
    W = fk.Part(9204)                                                            # il volante, quasi piatto
    ax, ay, az, k = 1.12, 1.2, -0.47, 0.95
    pt = lambda a, q=0.21: (ax + math.cos(a) * q * math.sin(k), ay + math.cos(a) * q * math.cos(k) * -1 * -1, az + math.sin(a) * q)
    line(W, [pt(TAU * i / 20) for i in range(21)], 0.014, BLACK, 6, **n_)
    for a in (1.2, -1.2, math.pi):
        tube(W, (ax, ay, az), pt(a), 0.011, BLACK, 5, **n_)
    ball(W, ax, ay, az, 0.04, 0.03, 0.045, (0.2, 0.2, 0.2), 8, 5)
    W.make('volante', r, col)
    S.text('scritta', 'FRIGO-SERVIS', 0.26, r, col, BL, S.Matrix.Translation((-0.95, 1.5, HW - 0.012)) @ S.Matrix.Rotation(-0.108, 4, 'X'))
    S.text('scritta2', 'FRIGO-SERVIS', 0.26, r, col, BL, S.Matrix.Translation((-0.95, 1.5, -HW + 0.012)) @ S.Matrix.Rotation(math.pi, 4, 'Y') @ S.Matrix.Rotation(-0.108, 4, 'X'))
    P.make('furgone', r, col)
    V.make('vetro_cabina', r, col)
    gcol('col_cassa', -2.4, 1.4, 0.35, 2.05, -0.95, 0.95, r, col)
    gcol('col_muso', 1.4, 2.45, 0.35, 1.15, -0.95, 0.95, r, col)
    fk.empty('punto_sella', (0.72, 0.47, 0.95), r, col)


ASSETS = {'van-armi': van_armi}


def run(base, only=None):
    import vk
    return vk.run_assets(ASSETS, base, only)
