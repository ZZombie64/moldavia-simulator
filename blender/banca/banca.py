# Il colpo alla banca di Navi (docs/colpo-banca.md): porte, sportelli, allarme, oro, armi 9mm, trapano, lavagna.
# Coordinate del gioco (x avanti, y su, z), davanti +x, origine a terra; le armi guardano −z come la rivoltella.
# Pezzi che si muovono: `pezzo_<nome>` col perno nell'origine. Marchi e nomi sono inventati.
# Si lancia senza finestra: banca.run(cartella blender/, [id...]).
import math, random, builtins
from mathutils import Matrix
import sputnik as S
from arredo import tube, line, ring, start, n_, TAU
from bottino import ball, disc
from arsenale import G, gempty, tagged
fk = builtins.fk
gbox, gcyl, gcol = S.gbox, S.gcyl, S.gcol

STEEL = (0.5, 0.52, 0.55)
STEEL_L = (0.68, 0.7, 0.72)
STEEL_D = (0.3, 0.32, 0.35)
CHROME = (0.8, 0.82, 0.84)
IRON = (0.16, 0.17, 0.19)
BLACK = (0.07, 0.07, 0.08)
BRASS = (0.78, 0.6, 0.25)
GOLD = (0.95, 0.72, 0.16)
GOLD_L = (1.0, 0.84, 0.36)
GOLD_D = (0.74, 0.5, 0.1)
WOOD = (0.42, 0.24, 0.13)
WOOD_L = (0.56, 0.35, 0.2)
WOOD_D = (0.27, 0.15, 0.09)
MARBLE = (0.8, 0.77, 0.7)
MARBLE_D = (0.58, 0.55, 0.5)
GREEN = (0.2, 0.36, 0.28)
CREAM = (0.86, 0.82, 0.7)
RED = (0.75, 0.13, 0.1)
YELLOW = (0.92, 0.74, 0.16)
BLUE = (0.16, 0.27, 0.45)
WHITE = (0.93, 0.92, 0.88)
CORK = (0.66, 0.46, 0.28)
OLIVE = (0.33, 0.35, 0.22)
BAKELITE = (0.32, 0.13, 0.08)


# ============================================================ porte
VR, VY = 1.04, 1.2  # il buco del caveau: raggio e altezza del centro


def porta_caveau():
    """porta tonda d'acciaio: la cornice nel muro (lungo z, 3 × 3), l'anta sul perno a z −, volante e perni a parte"""
    r, col, P, _ = start('porta-caveau', 10)
    n = 28
    H, W = 3.0, 1.5
    corners = [math.atan2(y - VY, z) % TAU for y, z in ((0, W), (0, -W), (H, W), (H, -W))]
    angs = sorted([TAU * i / n for i in range(n)] + corners) + [TAU]
    for i, (a0, a1) in enumerate(zip(angs, angs[1:])):  # la lastra attorno al buco, a spicchi fino al bordo quadrato
        if a1 - a0 < 1e-4:
            continue

        def edge(a):
            c, s = math.cos(a), math.sin(a)
            t = min(W / abs(c) if abs(c) > 1e-6 else 9, ((H - VY) if s > 0 else VY) / abs(s) if abs(s) > 1e-6 else 9)
            return (VY + s * t, c * t)
        (ya, za), (yb, zb) = edge(a0), edge(a1)
        ia, ib = (VY + VR * math.sin(a0), VR * math.cos(a0)), (VY + VR * math.sin(a1), VR * math.cos(a1))
        for x0, x1 in ((-0.25, 0.25),):
            v = [(x, p[0], p[1]) for x in (x0, x1) for p in (ia, ib, (yb, zb), (ya, za))]
            P._add([(p[0], -p[2], p[1]) for p in v], [(0, 1, 2, 3), (7, 6, 5, 4), (0, 4, 5, 1), (2, 6, 7, 3)], STEEL_D if i % 2 else (0.32, 0.34, 0.37), **n_)
    ring(P, (0.27, VY, 0), VR + 0.05, 0.05, STEEL_L, 'x', 28, 8, **n_)
    ring(P, (0.27, VY, 0), VR + 0.125, 0.018, BRASS, 'x', 28, 6, **n_)
    for i in range(20):
        a = TAU * (i + 0.5) / 20
        ball(P, 0.31, VY + (VR + 0.05) * math.sin(a), (VR + 0.05) * math.cos(a), 0.025, 0.03, 0.03, CHROME, 7, 4)
    gbox(P, -0.4, 0.45, 0, 0.12, -0.62, 0.62, STEEL, **n_)  # la soglia piana per passarci
    for i in range(6):
        gbox(P, -0.36 + i * 0.13, -0.32 + i * 0.13, 0.12, 0.128, -0.58, 0.58, YELLOW if i % 2 else BLACK, **n_)
    for y in (VY - 0.62, VY + 0.62):  # i cardini
        tube(P, (0.4, y - 0.2, -1.3), (0.4, y + 0.2, -1.3), 0.11, STEEL_L, 12, **n_)
        gbox(P, 0.2, 0.42, y - 0.14, y + 0.14, -1.42, -1.2, STEEL_D, **n_)
    P.make('cornice', r, col)
    gcol('col_su', -0.25, 0.25, 2.2, H, -W, W, r, col)
    gcol('col_s', -0.25, 0.25, 0, H, -W, -0.75, r, col)
    gcol('col_d', -0.25, 0.25, 0, H, 0.75, W, r, col)
    gcol('col_soglia', -0.4, 0.45, 0, 0.12, -0.62, 0.62, r, col)

    A = fk.Part(11)
    rr = VR - 0.02
    for x0, x1, q0, q1, c in ((-0.18, 0.05, rr - 0.08, rr - 0.04, STEEL), (0.05, 0.3, rr, rr + 0.02, STEEL_L), (0.3, 0.38, rr + 0.02, rr - 0.12, STEEL)):
        tube(A, (x0, VY, 0), (x1, VY, 0), q0, c, 32, q1, **n_)
    ring(A, (0.385, VY, 0), 0.82, 0.03, BRASS, 'x', 28, 6, **n_)
    tube(A, (0.38, VY, 0), (0.42, VY, 0), 0.6, STEEL_D, 28, **n_)
    for i in range(12):
        a = TAU * i / 12
        ball(A, 0.39, VY + 0.92 * math.sin(a), 0.92 * math.cos(a), 0.03, 0.04, 0.04, CHROME, 7, 4)
    # il braccio dei cardini, la serratura a combinazione, la targa
    for y in (VY - 0.62, VY + 0.62):
        gbox(A, 0.32, 0.45, y - 0.09, y + 0.09, -1.3, -0.45, STEEL_L, **n_)
    tube(A, (0.42, VY + 0.42, 0), (0.48, VY + 0.42, 0), 0.1, BLACK, 18, **n_)
    for i in range(12):
        a = TAU * i / 12
        gbox(A, 0.48, 0.484, VY + 0.42 + 0.08 * math.sin(a) - 0.006, VY + 0.42 + 0.08 * math.sin(a) + 0.006, 0.08 * math.cos(a) - 0.006, 0.08 * math.cos(a) + 0.006, WHITE, **n_)
    gbox(A, 0.42, 0.44, VY - 0.5, VY - 0.36, -0.2, 0.2, BRASS, **n_)
    # dietro: la gabbia dei perni
    ring(A, (-0.2, VY, 0), 0.75, 0.04, BRASS, 'x', 24, 6, **n_)
    for i in range(6):
        a = TAU * i / 6
        tube(A, (-0.2, VY, 0), (-0.2, VY + 0.72 * math.sin(a), 0.72 * math.cos(a)), 0.03, STEEL_L, 7, **n_)
    tagged(A, 'anta', (0.4, 0, -1.3), r, col)
    anta = [o for o in col.objects if o.name.startswith('pezzo_anta')][0]

    def child(Q, name, piv):
        tagged(Q, name, piv, r, col)
        e = [o for o in col.objects if o.name.startswith('pezzo_' + name)][0]
        return e
    V = fk.Part(12)
    ring(V, (0.62, VY, 0), 0.34, 0.03, CHROME, 'x', 24, 7, **n_)
    tube(V, (0.42, VY, 0), (0.64, VY, 0), 0.06, STEEL_L, 12, **n_)
    for i in range(5):
        a = TAU * i / 5 + math.pi / 2
        p = (0.62, VY + 0.46 * math.sin(a), 0.46 * math.cos(a))
        tube(V, (0.62, VY, 0), p, 0.022, CHROME, 7, **n_)
        ball(V, *p, 0.045, 0.045, 0.045, BLACK, 8, 5)
    child(V, 'volante', (0.62, VY, 0))
    B = fk.Part(13)
    for i in range(14):
        a = TAU * i / 14
        c, s = math.cos(a), math.sin(a)
        tube(B, (-0.06, VY + 0.84 * s, 0.84 * c), (-0.06, VY + 1.08 * s, 1.08 * c), 0.05, CHROME, 10, **n_)
    child(B, 'perni', (-0.06, VY, 0))


def porta_blindata():
    """la porta di ferro dei corridoi (1,1 × 2,2 nel muro lungo z): anta sul perno, spioncino, maniglione"""
    r, col, P, _ = start('porta-blindata', 20)
    for s in (-1, 1):
        gbox(P, -0.16, 0.16, 0, 2.3, s * 0.6 - 0.06, s * 0.6 + 0.06, STEEL_D, **n_)
        gcol(f'col_stipite{s}', -0.16, 0.16, 0, 2.3, s * 0.6 - 0.06, s * 0.6 + 0.06, r, col)
    gbox(P, -0.16, 0.16, 2.2, 2.32, -0.66, 0.66, STEEL_D, **n_)
    P.make('telaio', r, col)
    A = fk.Part(21)
    gbox(A, -0.05, 0.05, 0.02, 2.19, -0.53, 0.53, (0.36, 0.42, 0.4), **n_)
    for y0, y1 in ((0.14, 0.72), (0.86, 1.32), (1.78, 2.06)):
        gbox(A, 0.05, 0.065, y0, y1, -0.42, 0.42, (0.42, 0.48, 0.46), **n_)
        gbox(A, -0.065, -0.05, y0, y1, -0.42, 0.42, (0.42, 0.48, 0.46), **n_)
    for s in (-1, 1):
        for i in range(6):
            for z in (-0.48, 0.48):
                ball(A, s * 0.05, 0.12 + i * 0.39, z, 0.014, 0.022, 0.022, STEEL_L, 6, 4)
        gbox(A, s * 0.05 - 0.01, s * 0.05 + 0.01, 1.46, 1.66, -0.13, 0.13, STEEL_D, **n_)
        gbox(A, s * 0.055 - 0.01, s * 0.055 + 0.01, 1.5, 1.62, -0.09, 0.09, BLACK, **n_)
        tube(A, (s * 0.05, 1.04, 0.44), (s * 0.12, 1.04, 0.44), 0.02, CHROME, 8, **n_)
        tube(A, (s * 0.12, 1.04, 0.46), (s * 0.12, 1.04, 0.28), 0.018, CHROME, 8, **n_)
        gbox(A, s * 0.055 - 0.008, s * 0.055 + 0.008, 0.88, 0.97, 0.4, 0.48, BRASS, **n_)
    tagged(A, 'anta', (0, 0, -0.53), r, col)


def porta_corazzata():
    """la porta corazzata del corridoio (1,82 × 2,52): lastra d'acciaio a strati, volantino e sei perni; i due lati sono uguali"""
    r, col, P, _ = start('porta-corazzata', 25)
    for s in (-1, 1):
        gbox(P, -0.2, 0.2, 0, 2.52, *sorted((s * 0.8, s * 0.91)), STEEL_D, **n_)
        gcol(f'col_stipite{s}', -0.2, 0.2, 0, 2.52, *sorted((s * 0.8, s * 0.91)), r, col)
        for x in (-0.205, 0.205):
            for i in range(9):
                ball(P, x, 0.16 + i * 0.28, s * 0.855, 0.012, 0.022, 0.022, STEEL_L, 6, 4)
    gbox(P, -0.2, 0.2, 2.4, 2.52, -0.91, 0.91, STEEL_D, **n_)
    for x0, x1 in ((-0.215, -0.2), (0.2, 0.215)):  # la fascia a righe gialle e nere sull'architrave
        for i in range(14):
            gbox(P, x0, x1, 2.42, 2.5, -0.91 + i * 0.13, -0.78 + i * 0.13, YELLOW if i % 2 else BLACK, **n_)
    gbox(P, -0.2, 0.2, 0, 0.02, -0.8, 0.8, STEEL, **n_)
    for y in (0.42, 1.2, 1.98):
        tube(P, (0.0, y - 0.13, -0.8), (0.0, y + 0.13, -0.8), 0.05, STEEL_L, 12, **n_)
    P.make('telaio', r, col)
    A = fk.Part(26)
    gbox(A, -0.09, 0.09, 0.025, 2.39, -0.77, 0.79, (0.34, 0.37, 0.4), **n_)
    for s in (-1, 1):
        f = lambda a, b: sorted((s * a, s * b))
        gbox(A, *f(0.085, 0.115), 0.12, 2.3, -0.68, 0.7, (0.42, 0.45, 0.48), **n_)
        gbox(A, *f(0.11, 0.128), 0.24, 0.62, -0.55, 0.57, (0.34, 0.37, 0.4), **n_)
        gbox(A, *f(0.11, 0.128), 1.86, 2.2, -0.55, 0.57, (0.34, 0.37, 0.4), **n_)
        for i in range(8):
            for z in (-0.63, 0.65):
                ball(A, s * 0.115, 0.18 + i * 0.29, z, 0.014, 0.024, 0.024, STEEL_L, 7, 4)
        for i in range(5):
            for y in (0.17, 2.25):
                ball(A, s * 0.115, y, -0.42 + i * 0.21, 0.014, 0.022, 0.022, STEEL_L, 7, 4)
        # la piastra della serratura, il volantino, le sbarre dei perni
        tube(A, (s * 0.11, 1.22, 0), (s * 0.15, 1.22, 0), 0.3, STEEL_D, 24, **n_)
        ring(A, (s * 0.15, 1.22, 0), 0.3, 0.014, BRASS, 'x', 24, 6, **n_)
        tube(A, (s * 0.15, 1.22, 0), (s * 0.25, 1.22, 0), 0.035, STEEL_L, 12, **n_)
        ring(A, (s * 0.24, 1.22, 0), 0.19, 0.018, CHROME, 'x', 22, 7, **n_)
        for i in range(3):
            a = TAU * i / 3 + 0.5
            tube(A, (s * 0.24, 1.22, 0), (s * 0.24, 1.22 + 0.19 * math.sin(a), 0.19 * math.cos(a)), 0.013, CHROME, 7, **n_)
        for y in (0.82, 1.22, 1.62):
            for z0, z1 in ((0.32, 0.76), (-0.72, -0.32)):
                tube(A, (s * 0.14, y, z0), (s * 0.14, y, z1), 0.026, CHROME, 9, **n_)
                gbox(A, *f(0.11, 0.165), y - 0.05, y + 0.05, (z0 + z1) / 2 - 0.035, (z0 + z1) / 2 + 0.035, STEEL_D, **n_)
        gbox(A, *f(0.128, 0.134), 1.94, 2.12, -0.3, 0.32, YELLOW, **n_)  # il cartello col fulmine
        gbox(A, *f(0.134, 0.138), 1.965, 2.095, -0.275, 0.295, BLACK, **n_)
        for i in range(3):
            gbox(A, *f(0.138, 0.141), 1.985 + i * 0.036, 2.005 + i * 0.036, -0.2, 0.22 - i * 0.09, YELLOW, **n_)
    tagged(A, 'anta', (0, 0, -0.8), r, col)


def lacrimogeno():
    """la bomboletta del lacrimogeno, sdraiata lungo x"""
    r, col, P, _ = start('lacrimogeno', 26)
    G = (0.27, 0.32, 0.24)
    tube(P, (-0.08, 0.035, 0), (0.06, 0.035, 0), 0.034, G, 16, **n_)
    tube(P, (-0.02, 0.035, 0), (0.005, 0.035, 0), 0.0355, (0.8, 0.2, 0.15), 16, **n_)
    tube(P, (0.06, 0.035, 0), (0.09, 0.035, 0), 0.026, STEEL_L, 14, 0.018, **n_)
    line(P, [(0.09, 0.05, 0), (0.05, 0.085, 0.004), (-0.03, 0.08, 0.01)], 0.006, STEEL, 6, **n_)
    ring(P, (0.1, 0.035, 0.03), 0.016, 0.003, STEEL, 'x', 12, 5, **n_)
    P.make('bomboletta', r, col)


def cancello_sbarre():
    """il cancello interno a sbarre, 1,6 × 2,4, col lucchettone; l'anta gira sul perno"""
    r, col, P, _ = start('cancello-sbarre', 30)
    for s in (-1, 1):
        gbox(P, -0.06, 0.06, 0, 2.5, s * 0.86 - 0.05, s * 0.86 + 0.05, IRON, **n_)
        gcol(f'col_stipite{s}', -0.06, 0.06, 0, 2.5, s * 0.86 - 0.05, s * 0.86 + 0.05, r, col)
    gbox(P, -0.06, 0.06, 2.42, 2.52, -0.91, 0.91, IRON, **n_)
    P.make('telaio', r, col)
    A = fk.Part(31)
    for y in (0.1, 1.05, 2.3):
        gbox(A, -0.025, 0.025, y, y + 0.07, -0.79, 0.79, IRON, **n_)
    for i in range(11):
        z = -0.77 + i * 0.154
        tube(A, (0, 0.08, z), (0, 2.38, z), 0.017, STEEL_D if i % 2 else IRON, 8, **n_)
    gbox(A, -0.05, 0.05, 0.95, 1.24, 0.6, 0.8, STEEL_D, **n_)
    for s in (-1, 1):
        gbox(A, s * 0.05 - 0.006, s * 0.05 + 0.006, 1.04, 1.12, 0.66, 0.72, BRASS, **n_)
    tagged(A, 'anta', (0, 0, -0.8), r, col)


# ============================================================ l'atrio
def sportello_banca():
    """un modulo di bancone lungo 2 m col vetro e la buca dei soldi; il cliente sta a +x"""
    r, col, P, _ = start('sportello-banca', 40)
    gbox(P, -0.3, 0.3, 0, 0.1, -1, 1, BLACK)
    gbox(P, -0.34, 0.34, 0.1, 1.02, -1, 1, WOOD)
    for i in range(3):
        z = -0.66 + i * 0.66
        gbox(P, 0.34, 0.365, 0.2, 0.92, z - 0.28, z + 0.28, WOOD_L, **n_)
        gbox(P, 0.36, 0.375, 0.28, 0.84, z - 0.2, z + 0.2, WOOD, **n_)
    gbox(P, -0.42, 0.44, 1.02, 1.1, -1, 1, MARBLE, **n_)
    gbox(P, 0.02, 0.4, 1.1, 1.106, -0.24, 0.24, BRASS, **n_)
    for z in (-0.97, 0.97):
        gbox(P, -0.04, 0.04, 1.1, 2.3, z - 0.03, z + 0.03, BRASS, **n_)
    gbox(P, -0.05, 0.05, 2.24, 2.34, -1, 1, WOOD_D, **n_)
    gbox(P, -0.03, 0.03, 1.22, 1.25, -0.95, 0.95, BRASS, **n_)
    # dalla parte dell'impiegato: timbri, un mazzetto, la lampada
    gbox(P, -0.4, -0.1, 1.1, 1.115, 0.3, 0.75, WHITE, rot=(0, 0.1, 0), **n_)
    for i in range(3):
        gcyl(P, -0.25, -0.5 - i * 0.12, 1.1, 1.18, 0.022, (RED, BLUE, WOOD_D)[i], seg=8, **n_)
    tube(P, (-0.3, 1.1, 0.85), (-0.3, 1.36, 0.85), 0.012, BRASS, 7, **n_)
    gbox(P, -0.36, -0.2, 1.34, 1.42, 0.68, 0.94, (0.12, 0.4, 0.26), taper=0.25, **n_)
    P.make('bancone', r, col)
    L = fk.Part(41)
    gbox(L, -0.34, -0.22, 1.325, 1.34, 0.72, 0.9, (1, 0.92, 0.65), **n_)
    L.make('luce_lampada', r, col)
    V = fk.Part(42)
    gbox(V, -0.008, 0.008, 1.25, 2.24, -0.94, 0.94, (0.6, 0.75, 0.75), **n_)
    vuoto = gempty('pezzo_vetro', (0, 0, 0), r, col)
    O = fk.Part(43)
    ring(O, (0, 1.62, 0), 0.13, 0.014, BRASS, 'x', 16, 5, **n_)
    O.make('oblo', vuoto, col)
    # il vetro nel gioco lo mette heist/interior.ts, trasparente e che lascia passare i colpi: qui serve alla galleria
    V.make('vetro_sportello', vuoto, col)
    gcol('col_banco', -0.34, 0.34, 0, 1.1, -1, 1, r, col)


def _coccio(V, B, at, pts, col=(0.62, 0.8, 0.8), edge=0.0028, open_=None):
    """un pezzo di vetro: pts (u, v) sul piano dato da at(u, v) -> (x, y, z), col filo chiaro lungo i bordi rotti"""
    p = [at(u, v) for u, v in pts]
    g = [(q[0], -q[2], q[1]) for q in p]
    n = tuple(range(len(g)))
    V._add(g, [n], col, **n_)
    V._add(g, [n[::-1]], col, **n_)
    for i in range(len(p)):
        if open_ and i not in open_:
            continue
        tube(B, p[i], p[(i + 1) % len(p)], edge, (0.86, 0.96, 0.95), 4, **n_)


def _sparso(V, B, rnd, x, y, z, s):
    """un coccio caduto, piatto e un po' storto"""
    a, m = rnd.uniform(0, TAU), rnd.choice((3, 3, 4))
    tx, tz = rnd.uniform(-0.1, 0.1), rnd.uniform(-0.1, 0.1)
    pts = []
    for i in range(m):
        b, r = a + TAU * i / m + rnd.uniform(-0.45, 0.45), s * rnd.uniform(0.5, 1.2)
        pts.append((r * math.cos(b), r * math.sin(b)))
    lift = 0.004 + max(abs(tx * u + tz * v) for u, v in pts)
    _coccio(V, B, lambda u, v: (x + u, y + lift + tx * u + tz * v, z + v), pts, edge=0.0022)


def _vetro_rotto(k):
    """la lastra di uno sportello dopo uno sparo (1,88 × 0,99, stessa origine di sportello-banca): le punte rimaste nella
    cornice, i cocci sul bancone e per terra dalle due parti"""
    r, col, _, rnd = start('vetro-sportello-rotto' + 'abc'[k], 420 + k, 3.0 * k)
    V, B = fk.Part(421), fk.Part(422)
    y0, y1, w = 1.25, 2.24, 0.94
    cy, cz = ((1.72, 0.15), (1.6, -0.35), (1.86, 0.4))[k]

    def rim(a):
        c, s = math.cos(a), math.sin(a)
        t = min((w - cz if c > 0 else w + cz) / max(abs(c), 1e-6), (y1 - cy if s > 0 else cy - y0) / max(abs(s), 1e-6))
        return (cy + s * t, cz + c * t)
    corners = [math.atan2(y - cy, z - cz) % TAU for y in (y0, y1) for z in (-w, w)]
    n = 17
    angs = sorted([(TAU * (i + rnd.uniform(-0.3, 0.3)) / n) % TAU for i in range(n)])
    for i, a0 in enumerate(angs):
        a1 = angs[(i + 1) % n] + (TAU if i == n - 1 else 0)
        inner = sorted(q for c in corners for q in (c, c + TAU) if a0 < q < a1)
        out = [rim(a) for a in [a0] + inner + [a1]]
        # le punte in alto sono più corte: quelle pesanti vengono giù
        up = math.sin((a0 + a1) / 2)
        keep = rnd.uniform(0.12, 0.5) if up > 0.35 else rnd.uniform(0.2, 0.78)
        ty, tz = rim(a0 + (a1 - a0) * rnd.uniform(0.2, 0.8))
        tip = (ty + (cy - ty) * keep, tz + (cz - tz) * keep)
        pts = out + [tip]
        m = len(out)
        _coccio(V, B, lambda u, v: (0, u, v), pts, open_=(m - 1, m))
        if keep > 0.45:  # una crepa dentro alle punte più lunghe
            g = rim(a0 + (a1 - a0) * 0.5)
            q = (tip[0] + (g[0] - tip[0]) * 0.25, tip[1] + (g[1] - tip[1]) * 0.25)
            tube(B, (0.002, *q), (0.002, *out[0 if rnd.random() < 0.5 else -1]), 0.0018, (0.8, 0.92, 0.91), 4, **n_)
    for s in (-1, 1):
        for _ in range(13):
            _sparso(V, B, rnd, s * rnd.uniform(0.06, 0.38), 1.107, cz * 0.6 + rnd.uniform(-0.6, 0.6), rnd.uniform(0.015, 0.06))
        for _ in range(16):
            _sparso(V, B, rnd, s * rnd.uniform(0.5, 1.25), 0.02, cz * 0.6 + rnd.uniform(-0.7, 0.7), rnd.uniform(0.018, 0.075))
    # l'anello d'ottone dell'oblò, caduto sul bancone
    ring(B, (0.2, 1.12, cz + 0.42), 0.13, 0.014, BRASS, 'y', 16, 5, **n_)
    V.make('vetro_cocci', r, col)
    B.make('bordi', r, col)


def _oblo():
    """l'anello d'ottone in mezzo alla lastra intera (il vetro lo mette il gioco)"""
    r, col, _, _ = start('vetro-sportello-oblo', 433, 12.0)
    B = fk.Part(434)
    ring(B, (0, 1.62, 0), 0.13, 0.014, BRASS, 'x', 16, 5, **n_)
    B.make('oblo', r, col)


def _scheggia():
    """un coccio solo, quello che vola quando la lastra si rompe"""
    r, col, _, _ = start('vetro-sportello-scheggia', 430, 9.0)
    V, B = fk.Part(431), fk.Part(432)
    _coccio(V, B, lambda u, v: (u, v, 0), [(-0.05, -0.03), (0.06, -0.04), (0.02, 0.07)])
    V.make('vetro_scheggia', r, col)
    B.make('bordi', r, col)


def colonna_banca():
    r, col, P, _ = start('colonna-banca', 50)
    gbox(P, -0.42, 0.42, 0, 0.18, -0.42, 0.42, MARBLE_D)
    gcyl(P, 0, 0, 0.18, 0.3, 0.38, MARBLE, seg=16, r1=0.32, **n_)
    gcyl(P, 0, 0, 0.3, 3.55, 0.3, MARBLE, seg=16, r1=0.26, **n_)
    for i in range(16):
        a = TAU * i / 16
        gbox(P, 0.27 * math.cos(a) - 0.012, 0.27 * math.cos(a) + 0.012, 0.4, 3.45, 0.27 * math.sin(a) - 0.012, 0.27 * math.sin(a) + 0.012, MARBLE_D, **n_)
    gcyl(P, 0, 0, 3.55, 3.68, 0.28, MARBLE, seg=16, r1=0.4, **n_)
    gbox(P, -0.42, 0.42, 3.68, 4.0, -0.42, 0.42, MARBLE_D, **n_)
    ring(P, (0, 3.5, 0), 0.29, 0.025, BRASS, 'y', 18, 6, **n_)
    P.make('colonna', r, col)
    gcol('col_colonna', -0.32, 0.32, 0, 4, -0.32, 0.32, r, col)


def paletto_cordone():
    """due paletti d'ottone e il cordone rosso, 1,6 m lungo z"""
    r, col, P, _ = start('paletto-cordone', 60)
    for z in (-0.8, 0.8):
        gcyl(P, 0, z, 0, 0.04, 0.16, BRASS, seg=16, r1=0.13, **n_)
        tube(P, (0, 0.04, z), (0, 0.92, z), 0.022, BRASS, 10, **n_)
        ball(P, 0, 0.96, z, 0.045, 0.05, 0.045, GOLD_L, 10, 6)
    pts = [(0, 0.86 - 0.26 * (1 - ((i - 5) / 5) ** 2), -0.78 + 1.56 * i / 10) for i in range(11)]
    line(P, pts, 0.026, (0.6, 0.08, 0.1), 7, **n_)
    P.make('cordone', r, col)


def banco_moduli():
    """il tavolo alto dei moduli, con le penne legate e i fogli"""
    r, col, P, rnd = start('banco-moduli', 70)
    for x in (-0.24, 0.24):
        gbox(P, x - 0.05, x + 0.05, 0, 1.0, -0.6, -0.5, WOOD_D)
        gbox(P, x - 0.05, x + 0.05, 0, 1.0, 0.5, 0.6, WOOD_D)
    gbox(P, -0.24, 0.24, 0.28, 0.33, -0.55, 0.55, WOOD_L)
    gbox(P, -0.36, 0.36, 1.0, 1.07, -0.75, 0.75, WOOD, **n_)
    gbox(P, -0.03, 0.03, 1.07, 1.26, -0.65, 0.65, WOOD_L, **n_)
    for s in (-1, 1):
        for i in range(4):
            z = -0.5 + i * 0.33
            gbox(P, s * 0.2 - 0.09, s * 0.2 + 0.09, 1.07, 1.076 + 0.008 * i, z - 0.07, z + 0.07, WHITE if i % 2 else (0.85, 0.88, 0.8), rot=(0, rnd.uniform(-0.2, 0.2), 0), **n_)
        tube(P, (s * 0.1, 1.1, 0.2), (s * 0.2, 1.08, 0.3), 0.007, BLUE, 6, **n_)
    P.make('banco', r, col)
    gcol('col_banco', -0.36, 0.36, 0, 1.07, -0.75, 0.75, r, col)


def tabellone_cambi():
    """il tabellone dei cambi del 1996, appeso al muro (guarda +x); origine al centro in basso"""
    r, col, P, _ = start('tabellone-cambi', 80)
    gbox(P, 0, 0.06, 0, 1.3, -1.0, 1.0, WOOD_D, **n_)
    gbox(P, 0.06, 0.075, 0.06, 1.24, -0.94, 0.94, (0.1, 0.16, 0.13), **n_)
    P.make('tabellone', r, col)
    S.text('titolo', 'CURS VALUTAR', 0.15, r, col, YELLOW, S.face_x(0.08, 1.04, 0))
    for i, (a, b) in enumerate((('USD', '4,65'), ('DEM', '3,02'), ('RUB', '0,85'), ('ROL', '0,13'))):
        S.text(f'v{i}', a, 0.15, r, col, WHITE, S.face_x(0.08, 0.8 - i * 0.2, 0.5))
        S.text(f'c{i}', b, 0.15, r, col, (0.95, 0.55, 0.2), S.face_x(0.08, 0.8 - i * 0.2, -0.45))


# ============================================================ sorveglianza
def _camera(name, x, broken):
    r, col = fk.root(name, x)
    P = fk.Part(90)
    gbox(P, 0, 0.03, -0.09, 0.09, -0.07, 0.07, STEEL_D, **n_)
    tube(P, (0.02, 0, 0), (0.2, -0.05, 0), 0.02, STEEL_D, 8, **n_)
    ball(P, 0.2, -0.05, 0, 0.035, 0.035, 0.035, STEEL_L, 8, 5)
    P.make('staffa', r, col)
    T = fk.Part(91)
    rot = (0, 0, 0)
    gbox(T, 0.08, 0.46, -0.16, -0.04, -0.065, 0.065, CREAM, rot=rot, **n_)
    gbox(T, 0.06, 0.52, -0.045, -0.025, -0.08, 0.08, WHITE, **n_)
    tube(T, (0.46, -0.1, 0), (0.53, -0.1, 0), 0.045, BLACK, 14, **n_)
    if broken:
        for i in range(5):
            a = TAU * i / 5
            tube(T, (0.53, -0.1, 0), (0.57 + 0.02 * (i % 2), -0.1 + 0.05 * math.sin(a), 0.05 * math.cos(a)), 0.006, STEEL_L, 4, **n_)
        line(T, [(0.1, -0.16, 0.03), (0.08, -0.26, 0.05), (0.13, -0.33, 0.02)], 0.006, RED, 5, **n_)
        line(T, [(0.12, -0.16, -0.03), (0.15, -0.24, -0.05), (0.12, -0.3, -0.06)], 0.006, BLUE, 5, **n_)
    else:
        tube(T, (0.53, -0.1, 0), (0.532, -0.1, 0), 0.032, (0.2, 0.25, 0.45), 14, **n_)
        line(T, [(0.08, -0.1, 0), (0.0, -0.14, 0), (0.0, -0.03, 0)], 0.008, BLACK, 6, **n_)
    tagged(T, 'testa', (0.2, -0.05, 0), r, col)
    if not broken:
        L = fk.Part(92)
        ball(L, 0.47, -0.05, 0.045, 0.012, 0.012, 0.012, (1, 0.1, 0.06), 7, 4)
        o = L.make('luce_spia', r, col)
        e = [o for o in col.objects if o.name.startswith('pezzo_testa')][0]
        import bpy
        bpy.context.view_layer.update()
        o.parent = e
        o.matrix_parent_inverse = e.matrix_world.inverted()


def telecamera():
    _camera('telecamera-banca', 0, False)
    _camera('telecamera-banca-rotta', 1.2, True)


def quadro_allarme():
    """il quadro dell'allarme a muro (guarda +x): lo sportello, i fili colorati, la spia. Origine al centro"""
    r, col, P, rnd = start('quadro-allarme', 100)
    gbox(P, 0, 0.03, -0.38, 0.38, -0.28, 0.28, STEEL_D, **n_)
    for a, b, c, d in ((-0.38, 0.38, -0.28, -0.25), (-0.38, 0.38, 0.25, 0.28), (-0.38, -0.35, -0.28, 0.28), (0.35, 0.38, -0.28, 0.28)):
        gbox(P, 0, 0.16, a, b, c, d, (0.55, 0.56, 0.5), **n_)
    gbox(P, 0.03, 0.06, 0.08, 0.3, -0.2, 0.2, GREEN, **n_)
    for i in range(10):
        gbox(P, 0.06, 0.08, 0.1 + 0.05 * (i % 4), 0.13 + 0.05 * (i % 4), -0.18 + 0.036 * i, -0.155 + 0.036 * i, (BLACK, YELLOW, STEEL_L)[i % 3], **n_)
    gbox(P, 0.03, 0.07, -0.34, -0.22, -0.2, 0.2, BLACK, **n_)
    for k in (0, 1):
        tube(P, (0.0, 0.38, -0.12 + 0.24 * k), (0.0, 0.7, -0.12 + 0.24 * k), 0.018, STEEL_L, 7, **n_)
    P.make('quadro', r, col)
    for i, c in enumerate((RED, YELLOW, BLUE, (0.2, 0.6, 0.3))):
        W = fk.Part(101 + i)
        z = -0.15 + i * 0.1
        line(W, [(0.07, 0.09, z), (0.1, 0.0, z + 0.03), (0.1, -0.12, z - 0.03), (0.06, -0.24, z)], 0.011, c, 7, **n_)
        tagged(W, f'filo-{i}', (0.08, 0, z), r, col)
    A = fk.Part(106)
    gbox(A, 0.16, 0.18, -0.38, 0.38, -0.28, 0.28, (0.6, 0.61, 0.55), **n_)
    gbox(A, 0.18, 0.186, 0.08, 0.28, -0.12, 0.12, YELLOW, **n_)
    gbox(A, 0.186, 0.19, 0.13, 0.24, -0.02, 0.02, BLACK, rot=(0.35, 0, 0), **n_)
    tube(A, (0.18, -0.05, 0.22), (0.2, -0.05, 0.22), 0.02, CHROME, 8, **n_)
    tagged(A, 'anta', (0.17, 0, -0.28), r, col)
    L = fk.Part(107)
    ball(L, 0.075, -0.28, 0.14, 0.02, 0.02, 0.02, (0.2, 1, 0.3), 8, 5)
    L.make('luce_spia', r, col)


def sirena_allarme():
    """la campana dell'allarme col lampeggiante, a muro (guarda +x). Origine al centro"""
    r, col, P, _ = start('sirena-allarme', 110)
    gbox(P, 0, 0.08, -0.2, 0.2, -0.16, 0.16, RED, **n_)
    for x, q in ((0.08, 0.15), (0.12, 0.14), (0.16, 0.09)):
        tube(P, (x, -0.03, 0), (x + 0.04, -0.03, 0), q, (0.82, 0.18, 0.14), 18, q * 0.92, **n_)
    ball(P, 0.21, -0.03, 0, 0.025, 0.03, 0.03, CHROME, 8, 5)
    P.make('sirena', r, col)
    L = fk.Part(111)
    ball(L, 0.1, 0.24, 0, 0.055, 0.07, 0.055, (1, 0.25, 0.1), 10, 6)
    L.make('luce_lampo', r, col)


def tastierino():
    r, col, P, _ = start('tastierino', 120)
    gbox(P, 0, 0.04, -0.14, 0.14, -0.09, 0.09, STEEL_D, **n_)
    gbox(P, 0.04, 0.048, 0.06, 0.12, -0.07, 0.07, BLACK, **n_)
    for i in range(12):
        y, z = 0.025 - (i // 3) * 0.042, 0.046 - (i % 3) * 0.046
        gbox(P, 0.04, 0.052, y - 0.014, y + 0.014, z - 0.016, z + 0.016, (0.75, 0.74, 0.68) if i != 9 else RED, **n_)
    P.make('tastierino', r, col)
    L = fk.Part(121)
    for i in range(4):
        gbox(L, 0.048, 0.051, 0.075, 0.105, 0.035 - i * 0.025, 0.051 - i * 0.025, (1, 0.2, 0.1), **n_)
    L.make('luce_cifre', r, col)


def monitor_guardie():
    """la parete dei monitor delle guardie: otto tubi, il banco coi tasti, la tazza"""
    r, col, P, _ = start('monitor-guardie', 130)
    gbox(P, -0.45, 0.35, 0, 0.72, -1.3, 1.3, STEEL_D)
    gbox(P, -0.45, 0.45, 0.72, 0.77, -1.35, 1.35, WOOD_L, **n_)
    gbox(P, -0.45, -0.38, 0.77, 2.1, -1.3, 1.3, IRON, **n_)
    L = fk.Part(131)
    for i in range(8):
        y, z = 0.98 + (i // 4) * 0.55, -0.96 + (i % 4) * 0.64
        gbox(P, -0.4, 0.02, y - 0.12, y + 0.36, z - 0.28, z + 0.28, CREAM if i % 3 else (0.4, 0.4, 0.42), **n_)
        gbox(P, 0.02, 0.03, y - 0.07, y + 0.31, z - 0.24, z + 0.16, BLACK, **n_)
        for j in range(3):
            tube(P, (0.02, y + 0.02 + j * 0.09, z + 0.22), (0.035, y + 0.02 + j * 0.09, z + 0.22), 0.016, IRON, 7, **n_)
        gbox(L, 0.03, 0.034, y - 0.04, y + 0.28, z - 0.21, z + 0.13, (0.45, 0.62, 0.6) if i != 5 else (0.2, 0.25, 0.26), **n_)
        gbox(L, 0.034, 0.037, y - 0.04, y + 0.02 + 0.03 * (i % 3), z - 0.21, z + 0.13, (0.25, 0.36, 0.36), **n_)
    gbox(P, 0.08, 0.38, 0.77, 0.82, -0.7, 0.7, BLACK, rot=(0, 0, -0.1), **n_)
    for i in range(16):
        ball(P, 0.18 + 0.1 * (i % 2), 0.835, -0.62 + i * 0.08, 0.016, 0.012, 0.016, (RED, YELLOW, STEEL_L, GREEN)[i % 4], 6, 4)
    gcyl(P, 0.25, 1.0, 0.77, 0.87, 0.04, WHITE, seg=10, **n_)
    P.make('monitor', r, col)
    L.make('luce_schermi', r, col)
    gcol('col_monitor', -0.45, 0.4, 0, 2.1, -1.3, 1.3, r, col)


# ============================================================ il caveau
def ingot(P, x, y, z, along='z', c=GOLD, s=1.0):
    """un lingotto con la base in y: 24 cm, bordi inclinati, il punzone"""
    l, w, h = 0.125 * s, 0.05 * s, 0.045 * s
    if along == 'z':
        gbox(P, x - w, x + w, y, y + h, z - l, z + l, c, taper=0.16, **n_)
        gbox(P, x - w * 0.5, x + w * 0.5, y + h, y + h + 0.002, z - l * 0.5, z + l * 0.5, GOLD_L, **n_)
    else:
        gbox(P, x - l, x + l, y, y + h, z - w, z + w, c, taper=0.16, **n_)
        gbox(P, x - l * 0.5, x + l * 0.5, y + h, y + h + 0.002, z - w * 0.5, z + w * 0.5, GOLD_L, **n_)


def lingotto():
    r, col, P, _ = start('lingotto-oro', 150)
    ingot(P, 0, 0, 0)
    P.make('lingotto', r, col)


def pila():
    """il carrello coi lingotti: 40, 24, 8 o nessuno"""
    for k, (v, n) in enumerate((('piena', 40), ('meta', 24), ('poca', 8), ('vuota', 0))):
        r, col = fk.root('pila-lingotti-' + v, k * 1.5)
        P = fk.Part(160)
        for z in (-0.4, 0.4):
            gbox(P, -0.4, 0.4, 0.06, 0.14, z - 0.05, z + 0.05, STEEL_D)
        gbox(P, -0.45, 0.45, 0.14, 0.2, -0.55, 0.55, STEEL, **n_)
        for x in (-0.36, 0.36):
            for z in (-0.44, 0.44):
                tube(P, (x, 0.05, z - 0.025), (x, 0.05, z + 0.025), 0.05, BLACK, 10, **n_)
        i = 0
        y = 0.2
        layer = 0
        while i < n:
            for j in range(8):
                if i >= n:
                    break
                if layer % 2 == 0:
                    ingot(P, -0.255 + (j % 4) * 0.17, y, -0.2 + (j // 4) * 0.4, 'z', GOLD if (i % 3) else GOLD_D, 1.55)
                else:
                    ingot(P, -0.2 + (j // 4) * 0.4, y, -0.255 + (j % 4) * 0.17, 'x', GOLD if (i % 3) else GOLD_D, 1.55)
                i += 1
            y += 0.073
            layer += 1
        P.make('pila', r, col)
        gcol('col_carrello', -0.45, 0.45, 0, 0.5, -0.55, 0.55, r, col)


def samovar_oro():
    """il samovar d'oro: un grappolo d'uva sul davanti, manici ritorti, la teiera in cima. Alto 62 cm"""
    r, col, P, _ = start('samovar-oro', 170)
    for x in (-0.11, 0.11):
        for z in (-0.11, 0.11):
            ball(P, x, 0.02, z, 0.03, 0.022, 0.03, GOLD_D, 8, 5)
    gbox(P, -0.13, 0.13, 0.03, 0.06, -0.13, 0.13, GOLD, **n_)
    prof = [(0.06, 0.07), (0.1, 0.055), (0.13, 0.09), (0.17, 0.135), (0.25, 0.155), (0.34, 0.15), (0.4, 0.125), (0.43, 0.135), (0.45, 0.13), (0.47, 0.08), (0.5, 0.06)]
    for (y0, a), (y1, b) in zip(prof, prof[1:]):
        gcyl(P, 0, 0, y0, y1, a, GOLD if int(y0 * 100) % 3 else GOLD_L, seg=20, r1=b, **n_)
    for i in range(20):
        a = TAU * i / 20
        ball(P, 0.15 * math.cos(a), 0.41, 0.15 * math.sin(a) * 0.93, 0.012, 0.012, 0.012, GOLD_L, 6, 4)
    for s in (-1, 1):  # manici
        pts = [(0, 0.36, s * 0.14), (0, 0.39, s * 0.2), (0, 0.33, s * 0.24), (0, 0.26, s * 0.2), (0, 0.24, s * 0.15)]
        line(P, pts, 0.013, GOLD_D, 8, **n_)
    tube(P, (0.13, 0.15, 0), (0.23, 0.14, 0), 0.016, GOLD_D, 8, **n_)  # il rubinetto
    tube(P, (0.22, 0.145, 0), (0.22, 0.1, 0), 0.012, GOLD_D, 8, **n_)
    tube(P, (0.2, 0.15, 0), (0.2, 0.2, 0), 0.008, GOLD_D, 6, **n_)
    gbox(P, 0.192, 0.208, 0.195, 0.21, -0.03, 0.03, GOLD_L, **n_)
    for j, (dy, n) in enumerate(((0, 4), (0.024, 3), (0.048, 2), (0.07, 1))):  # il grappolo sul davanti
        for i in range(n):
            ball(P, 0.155, 0.35 - dy, (i - (n - 1) / 2) * 0.027, 0.014, 0.014, 0.014, (0.55, 0.12, 0.35), 7, 5)
    # la teierina
    ball(P, 0, 0.55, 0, 0.075, 0.055, 0.075, GOLD_L, 14, 8)
    ball(P, 0, 0.61, 0, 0.018, 0.02, 0.018, RED, 8, 5)
    tube(P, (0.06, 0.55, 0), (0.12, 0.59, 0), 0.014, GOLD, 8, 0.009, **n_)
    ring(P, (-0.08, 0.555, 0), 0.035, 0.008, GOLD_D, 'z', 12, 6, **n_)
    P.make('samovar', r, col)


def teca():
    for k, v in enumerate(('intera', 'rotta')):
        r, col = fk.root('teca-samovar-' + v, k * 1.4)
        P = fk.Part(180)
        gbox(P, -0.42, 0.42, 0, 0.12, -0.42, 0.42, MARBLE_D)
        gbox(P, -0.36, 0.36, 0.12, 0.9, -0.36, 0.36, MARBLE, **n_)
        gbox(P, -0.42, 0.42, 0.9, 0.97, -0.42, 0.42, MARBLE_D, **n_)
        gbox(P, -0.3, 0.3, 0.97, 1.0, -0.3, 0.3, (0.5, 0.06, 0.1), **n_)
        gbox(P, 0.36, 0.375, 0.45, 0.62, -0.2, 0.2, BRASS, **n_)
        for x in (-0.38, 0.38):
            for z in (-0.38, 0.38):
                gbox(P, x - 0.014, x + 0.014, 0.97, 1.8, z - 0.014, z + 0.014, BRASS, **n_)
        for a in (-0.38, 0.38):
            gbox(P, -0.394, 0.394, 1.79, 1.82, a - 0.014, a + 0.014, BRASS, **n_)
            gbox(P, a - 0.014, a + 0.014, 1.79, 1.82, -0.394, 0.394, BRASS, **n_)
        if v == 'rotta':
            rnd = random.Random(5)
            for i in range(16):
                x, z = rnd.uniform(0.3, 0.9), rnd.uniform(-0.6, 0.6)
                gbox(P, x - 0.05, x + 0.05, 0.004, 0.012, z - 0.03, z + 0.03, (0.62, 0.78, 0.78), rot=(0, rnd.uniform(0, 3), 0), **n_)
        P.make('teca', r, col)
        V = fk.Part(181)
        g = (0.6, 0.78, 0.8)
        if v == 'intera':
            for a in (-0.38, 0.38):
                gbox(V, a - 0.005, a + 0.005, 0.98, 1.79, -0.37, 0.37, g, **n_)
                gbox(V, -0.37, 0.37, 0.98, 1.79, a - 0.005, a + 0.005, g, **n_)
            gbox(V, -0.37, 0.37, 1.8, 1.81, -0.37, 0.37, g, **n_)
        else:
            for a in (-0.38, 0.38):
                gbox(V, -0.37, 0.37, 0.98, 1.79, a - 0.005, a + 0.005, g, **n_)
            gbox(V, 0.375, 0.385, 0.98, 1.1, -0.37, -0.1, g, **n_)
        V.make('vetro_teca', r, col)
        gempty('punto_samovar', (0, 1.0, 0), r, col)
        gcol('col_teca', -0.42, 0.42, 0, 1.8, -0.42, 0.42, r, col)


def borsone():
    for k, v in enumerate(('vuoto', 'pieno')):
        r, col = fk.root('borsone-' + v, k * 1.2)
        P = fk.Part(190)
        h = 0.14 if v == 'vuoto' else 0.27
        for i in range(9):  # la sacca: una fila di tondi schiacciati
            z = -0.32 + i * 0.08
            q = 1 - 0.25 * abs(i - 4) / 4
            ball(P, 0, h / 2, z, 0.19 * q, h / 2 * (1.04 if i % 2 else 0.96), 0.09, OLIVE if i % 2 else (0.29, 0.31, 0.2), 12, 7)
        for z in (-0.16, 0.16):
            line(P, [(-0.18, h * 0.5, z), (-0.1, h * 0.98, z), (0.1, h * 0.98, z), (0.18, h * 0.5, z)], 0.017, (0.2, 0.2, 0.14), 6, **n_)
        for s in (-1, 1):
            line(P, [(s * 0.06, h * 0.95, -0.16), (s * 0.09, h + 0.1, -0.08), (s * 0.09, h + 0.1, 0.08), (s * 0.06, h * 0.95, 0.16)], 0.013, (0.2, 0.2, 0.14), 6, **n_)
        gbox(P, -0.012, 0.012, h - 0.012, h + 0.004, -0.27, 0.27, BLACK, **n_)
        if v == 'pieno':
            for i in range(4):
                ingot(P, -0.03 + 0.06 * (i % 2), h - 0.03 + 0.012 * i, -0.12 + 0.08 * i, 'x' if i % 2 else 'z', GOLD if i % 2 else GOLD_L)
        P.make('borsone', r, col)


# ============================================================ le armi 9mm (davanti −z, come la rivoltella)
def pistola9():
    """pistola d'ordinanza 9mm: pezzo_carrello, pezzo_caricatore, pezzo_grilletto; punti bocca e finestra"""
    r, col = fk.root('pistola9')
    P = fk.Part(200)
    g = G(P, small=True)
    D, L = (0.15, 0.16, 0.18), (0.25, 0.26, 0.29)
    g.box(-0.0115, 0.0115, 0.036, 0.055, -0.145, 0.012, D)
    g.box(-0.01, 0.01, 0.03, 0.037, -0.075, 0.0, D)
    for i in range(9):
        a0, a1 = math.pi * i / 9, math.pi * (i + 1) / 9
        f = lambda a: (0, 0.034 - 0.028 * math.sin(a), -0.045 - 0.026 * math.cos(a))
        g.tube(f(a0), f(a1), 0.0028, D, seg=6)
    gr = (-0.24, 0, 0)
    g.cbox(0, -0.012, 0.012, 0.021, 0.098, 0.036, D, rot=gr)
    for x in (-1, 1):
        g.cbox(x * 0.0125, -0.012, 0.013, 0.007, 0.088, 0.035, BAKELITE, rot=gr)
        for i in range(8):
            g.cbox(x * 0.0163, 0.022 - i * 0.0098, 0.005 + i * 0.0024, 0.0012, 0.003, 0.029, (0.22, 0.09, 0.05), rot=gr)
        disc_c = (x * 0.0165, -0.01, 0.0125)
        g.tube(disc_c, (x * 0.0178, -0.01, 0.0125), 0.0075, BAKELITE, seg=10)
    g.cbox(0.0125, 0.05, 0.0, 0.003, 0.006, 0.022, L)
    g.cbox(0, 0.057, 0.017, 0.006, 0.016, 0.007, L, rot=(-0.5, 0, 0))  # il cane
    P.make('telaio', r, col)
    C = fk.Part(201)
    c = G(C, small=True)
    c.box(-0.0125, 0.0125, 0.055, 0.079, -0.155, 0.014, L)
    c.box(-0.0095, 0.0095, 0.079, 0.0835, -0.152, 0.012, L)
    for x in (-1, 1):
        for i in range(8):
            c.cbox(x * 0.0128, 0.067, -0.012 + i * 0.003, 0.0012, 0.019, 0.0013, D)
    c.box(0.0085, 0.0132, 0.066, 0.0795, -0.085, -0.055, (0.55, 0.45, 0.2))
    c.cbox(0, 0.086, -0.145, 0.003, 0.006, 0.008, D)
    c.cbox(-0.005, 0.086, 0.006, 0.004, 0.006, 0.006, D)
    c.cbox(0.005, 0.086, 0.006, 0.004, 0.006, 0.006, D)
    c.tube((0, 0.067, -0.155), (0, 0.067, -0.161), 0.0075, STEEL_L, seg=12)
    c.tube((0, 0.067, -0.161), (0, 0.067, -0.1614), 0.0047, BLACK, seg=10)
    tagged(C, 'carrello', (0, 0.067, 0), r, col)
    M = fk.Part(202)
    m = G(M, small=True)
    m.cbox(0, -0.022, 0.0145, 0.016, 0.092, 0.026, L, rot=gr)
    m.cbox(0, -0.067, 0.0255, 0.026, 0.008, 0.042, D, rot=gr)
    m.tube((0, 0.028, -0.006), (0, 0.03, 0.012), 0.0045, BRASS, seg=8)
    tagged(M, 'caricatore', (0, 0, 0.01), r, col)
    T = fk.Part(203)
    t = G(T, small=True)
    t.cbox(0, 0.022, -0.036, 0.006, 0.024, 0.005, L, rot=(0.3, 0, 0))
    tagged(T, 'grilletto', (0, 0.034, -0.036), r, col)
    gempty('punto_bocca', (0, 0.067, -0.162), r, col)
    gempty('punto_finestra', (0.014, 0.073, -0.07), r, col)


def silenziatore():
    """il silenziatore del tornitore: si avvita sulla bocca (origine), va verso −z"""
    r, col = fk.root('silenziatore9')
    P = fk.Part(210)
    g = G(P, small=True)
    g.tube((0, 0, 0.004), (0, 0, -0.018), 0.0125, STEEL_L, seg=14)
    g.tube((0, 0, -0.018), (0, 0, -0.165), 0.0185, (0.13, 0.13, 0.15), seg=18)
    for z in (-0.022, -0.09, -0.158):
        g.tube((0, 0, z), (0, 0, z - 0.005), 0.0192, STEEL_D, seg=18)
    g.tube((0, 0, -0.165), (0, 0, -0.1655), 0.006, BLACK, seg=10)
    P.make('silenziatore', r, col)
    gempty('punto_bocca', (0, 0, -0.166), r, col)


def mitraglietta9():
    """la mitraglietta 9mm dell'Armato, compatta col calcio pieghevole; pezzo_otturatore, pezzo_caricatore"""
    r, col = fk.root('mitraglietta9')
    P = fk.Part(220)
    g = G(P, small=True)
    D, L = (0.13, 0.14, 0.15), (0.24, 0.25, 0.27)
    g.box(-0.019, 0.019, 0.05, 0.092, -0.21, 0.085, D)
    g.box(-0.016, 0.016, 0.092, 0.1, -0.2, 0.08, L)
    for i in range(6):
        g.box(-0.0195, 0.0195, 0.093, 0.097, -0.185 + i * 0.045, -0.175 + i * 0.045, D)
    g.tube((0, 0.074, -0.21), (0, 0.074, -0.285), 0.011, L, seg=12)
    g.tube((0, 0.074, -0.285), (0, 0.074, -0.3), 0.0145, D, seg=12)
    g.tube((0, 0.074, -0.3), (0, 0.074, -0.3005), 0.006, BLACK, seg=10)
    g.box(-0.021, 0.021, 0.028, 0.05, -0.2, -0.085, BAKELITE)
    for i in range(5):
        g.box(-0.0222, 0.0222, 0.032, 0.046, -0.19 + i * 0.022, -0.183 + i * 0.022, (0.2, 0.08, 0.05))
    g.box(-0.0155, 0.0155, 0.012, 0.052, -0.078, -0.03, D)
    for i in range(9):
        a0, a1 = math.pi * i / 9, math.pi * (i + 1) / 9
        f = lambda a: (0, 0.045 - 0.032 * math.sin(a), 0.0 - 0.027 * math.cos(a))
        g.tube(f(a0), f(a1), 0.003, D, seg=6)
    g.cbox(0, 0.0, 0.043, 0.027, 0.098, 0.036, BAKELITE, rot=(-0.28, 0, 0))
    g.cbox(0, 0.021, 0.0, 0.006, 0.026, 0.006, L, rot=(0.3, 0, 0))
    for x in (-1, 1):  # il calcio di ferro aperto
        g.tube((x * 0.017, 0.082, 0.08), (x * 0.017, 0.07, 0.27), 0.0045, L, seg=7)
    g.tube((-0.017, 0.07, 0.27), (0.017, 0.07, 0.27), 0.0045, L, seg=7)
    g.box(-0.017, 0.017, 0.0, 0.075, 0.265, 0.275, D)
    g.cbox(0, 0.108, -0.19, 0.004, 0.018, 0.008, D)
    g.cbox(0, 0.107, 0.06, 0.018, 0.014, 0.006, D)
    P.make('corpo', r, col)
    O = fk.Part(221)
    o = G(O, small=True)
    o.box(0.0185, 0.0205, 0.066, 0.084, -0.12, -0.06, STEEL_L)
    o.tube((0.02, 0.078, -0.1), (0.042, 0.082, -0.1), 0.005, L, seg=8)
    tagged(O, 'otturatore', (0, 0.075, -0.09), r, col)
    M = fk.Part(222)
    m = G(M, small=True)
    for i in range(5):
        a = -0.02 - 0.05 * i
        m.cbox(0, 0.01 - 0.034 * i, -0.055 - 0.0035 * i * i, 0.021, 0.037, 0.034, L if i % 2 else D, rot=(0.05 * i, 0, 0))
    m.cbox(0, -0.146, -0.113, 0.026, 0.008, 0.04, BLACK, rot=(0.22, 0, 0))
    tagged(M, 'caricatore', (0, 0.02, -0.055), r, col)
    gempty('punto_bocca', (0, 0.074, -0.302), r, col)
    gempty('punto_finestra', (0.022, 0.075, -0.09), r, col)


def munizioni():
    """la scatola di cartone delle 9mm, aperta, coi caricatori accanto"""
    r, col, P, _ = start('munizioni9', 230)
    gbox(P, -0.09, 0.09, 0, 0.07, -0.13, 0.13, (0.6, 0.45, 0.28), **n_)
    gbox(P, -0.08, 0.08, 0.068, 0.072, -0.12, 0.12, WOOD_D, **n_)
    for i in range(5):
        for j in range(8):
            gcyl(P, -0.062 + i * 0.031, -0.105 + j * 0.03, 0.07, 0.092, 0.0095, BRASS, seg=7, **n_)
            ball(P, -0.062 + i * 0.031, 0.093, -0.105 + j * 0.03, 0.007, 0.009, 0.007, (0.7, 0.4, 0.25), 6, 4)
    gbox(P, 0.09, 0.093, 0.015, 0.055, -0.08, 0.08, WHITE, **n_)
    gbox(P, -0.13, -0.1, 0, 0.12, -0.13, 0.13, (0.56, 0.42, 0.26), rot=(0, 0, 0.5), **n_)
    P.make('scatola', r, col)
    S.text('scritta', '9 mm', 0.035, r, col, RED, S.face_x(0.095, 0.023, 0))


# ============================================================ attrezzi
def trapano_caveau(aid='trapano-caveau', GAMBE=YELLOW, MOTORE=(0.2, 0.42, 0.5), ANELLI=(0.14, 0.3, 0.36), vecchio=False):
    """il trapano da caveau sul treppiede con la calamita: buca verso −x (davanti alla porta); pezzo_punta gira"""
    r, col, P, _ = start(aid, 240)
    y = 1.0
    for a in (0.5, 2.6, 4.7):
        tube(P, (0.3, y - 0.12, 0), (0.3 + 0.42 * math.cos(a), 0.02, 0.42 * math.sin(a)), 0.022, GAMBE, 8, **n_)
        ball(P, 0.3 + 0.42 * math.cos(a), 0.02, 0.42 * math.sin(a), 0.04, 0.02, 0.04, BLACK, 8, 4)
    gbox(P, 0.12, 0.5, y - 0.16, y - 0.1, -0.1, 0.1, STEEL_D, **n_)
    tube(P, (0.12, y, 0), (0.5, y, 0), 0.115, MOTORE, 18, **n_)
    for i in range(5):
        ring(P, (0.2 + i * 0.06, y, 0), 0.117, 0.008, ANELLI, 'x', 18, 5, **n_)
    tube(P, (0.5, y, 0), (0.56, y, 0), 0.1, BLACK, 18, 0.07, **n_)
    tube(P, (-0.02, y, 0), (0.12, y, 0), 0.06, STEEL_L, 14, 0.09, **n_)
    for s in (-1, 1):
        tube(P, (0.36, y, s * 0.1), (0.36, y + 0.02, s * 0.3), 0.017, STEEL_L, 8, **n_)
        tube(P, (0.36, y + 0.02, s * 0.22), (0.36, y + 0.02, s * 0.36), 0.026, BLACK, 9, **n_)
    gbox(P, 0.24, 0.42, y + 0.1, y + 0.17, -0.06, 0.06, BLACK, **n_)
    line(P, [(0.55, y, 0), (0.7, y - 0.3, 0.05), (0.66, 0.1, 0.2), (0.8, 0.02, 0.4)], 0.014, BLACK, 7, **n_)
    if vecchio:
        # il filo rattoppato col nastro, una pezza di lamiera sul motore, le macchie di grasso
        tube(P, (0.2, y, 0), (0.29, y, 0), 0.122, STEEL_L, 18, **n_)
        for x, h in ((0.7, y - 0.3), (0.69, y - 0.5)):
            tube(P, (x, h - 0.05, 0.05), (x, h + 0.03, 0.06), 0.024, (0.75, 0.13, 0.1), 8, **n_)
        for q, w in ((0.4, 0.05), (0.46, 0.035), (0.34, 0.03)):
            ball(P, q, y + 0.06, 0.1, w, w * 0.7, 0.014, (0.12, 0.08, 0.06), 9, 5)
    P.make('trapano', r, col)
    L = fk.Part(241)
    ball(L, 0.42, y + 0.16, 0.03, 0.014, 0.014, 0.014, (0.3, 1, 0.3), 7, 4)
    L.make('luce_spia', r, col)
    B = fk.Part(242)
    tube(B, (-0.38, y, 0), (-0.02, y, 0), 0.02, CHROME, 10, **n_)
    tube(B, (-0.42, y, 0), (-0.38, y, 0), 0.006, BRASS, 10, 0.03, **n_)
    for i in range(22):
        a = i * 0.9
        ball(B, -0.36 + i * 0.015, y + 0.02 * math.sin(a), 0.02 * math.cos(a), 0.012, 0.009, 0.009, STEEL_L, 5, 4)
    tagged(B, 'punta', (0, y, 0), r, col)


def trapano_vecchio():
    """lo stesso trapano dopo vent'anni di cantiere: ruggine, una pezza sul motore, il filo rattoppato"""
    trapano_caveau('trapano-vecchio', (0.45, 0.25, 0.15), (0.42, 0.3, 0.22), (0.3, 0.19, 0.13), True)


def piante_banca():
    """le piante della banca dal municipio: tre fogli azzurri arrotolati con l'elastico, uno mezzo aperto; lungo z, 0,6"""
    r, col, P, _ = start('bottino-pianteBanca', 252)
    BLU, BLU_L, CARTA = (0.16, 0.3, 0.55), (0.6, 0.74, 0.9), (0.9, 0.88, 0.8)
    for x, y, s in ((-0.036, 0.034, 0.29), (0.036, 0.034, 0.27), (0, 0.094, 0.28)):
        tube(P, (x, y, -s), (x, y, s), 0.033, CARTA, 14, **n_)
        for e in (-1, 1):
            tube(P, (x, y, e * s), (x, y, e * (s + 0.002)), 0.026, BLU, 12, **n_)
            tube(P, (x, y, e * (s + 0.002)), (x, y, e * (s + 0.004)), 0.012, BLACK, 10, **n_)
    for z in (-0.16, 0.16):
        line(P, [(-0.07, 0.03, z), (-0.03, 0.115, z), (0, 0.129, z), (0.03, 0.115, z), (0.07, 0.03, z)], 0.004, RED, 6, **n_)
    # il lembo aperto, col disegno in bianco: i muri, il caveau
    gbox(P, 0.068, 0.24, 0.002, 0.007, -0.25, 0.25, BLU, **n_)
    for x0, x1, z0, z1 in ((0.09, 0.225, -0.225, -0.219), (0.09, 0.225, 0.219, 0.225), (0.09, 0.096, -0.225, 0.225), (0.219, 0.225, -0.225, 0.225),
                           (0.09, 0.17, -0.06, -0.054), (0.165, 0.171, -0.225, -0.1), (0.13, 0.225, 0.08, 0.086)):
        gbox(P, x0, x1, 0.007, 0.0095, z0, z1, BLU_L, **n_)
    ring(P, (0.178, 0.008, 0.155), 0.022, 0.003, BLU_L, 'y', 16, 5, **n_)
    P.make('piante', r, col)


def sacco_cadavere():
    """il sacco nero chiuso, con dentro qualcuno: lungo lungo x, testa verso +x; origine al centro in basso"""
    r, col, P, _ = start('sacco-cadavere', 244)
    TELO, PIEGA = (0.13, 0.135, 0.15), (0.2, 0.205, 0.225)
    # il corpo sotto il telo: testa, spalle, pancia, ginocchia, piedi (x, mezza larghezza, altezza)
    forma = ((-0.98, 0.1, 0.05), (-0.92, 0.22, 0.24), (-0.8, 0.23, 0.25), (-0.5, 0.21, 0.19), (-0.1, 0.25, 0.24), (0.25, 0.29, 0.31),
             (0.5, 0.3, 0.29), (0.66, 0.21, 0.21), (0.8, 0.19, 0.25), (0.92, 0.15, 0.2), (0.99, 0.09, 0.05))
    from strutture import loft
    giri = []
    for k in range(41):
        x = -0.98 + 1.97 * k / 40
        i = max(i for i, f in enumerate(forma[:-1]) if f[0] <= x + 1e-9)
        (a, wa, ha), (b, wb, hb) = forma[i], forma[i + 1]
        t = (x - a) / (b - a)
        t = t * t * (3 - 2 * t)
        w, h = wa + (wb - wa) * t, ha + (hb - ha) * t
        # sotto è piatto; il telo fa qualche grinza
        giri.append([(x, max(0.004, h * (0.45 + 0.55 * math.sin(q))) + 0.004 * math.sin(k * 2.1 + q * 3),
                      w * math.cos(q) * (1 + 0.03 * math.sin(k * 1.3 + q * 5))) for q in (math.tau * n / 18 for n in range(18))])
    loft(P, giri, TELO)
    for x, w in ((-0.62, 0.22), (-0.2, 0.25), (0.12, 0.28), (0.58, 0.27)):  # le pieghe che tirano
        line(P, [(x - 0.05, 0.05, -w), (x, 0.13, -w * 0.97), (x + 0.03, 0.2, -w * 0.72)], 0.011, PIEGA, 6, **n_)
        line(P, [(x + 0.05, 0.05, w), (x, 0.13, w * 0.97), (x - 0.03, 0.2, w * 0.72)], 0.011, PIEGA, 6, **n_)
    # la cerniera, dalla testa ai piedi, col cursore
    zip_ = [(x, h * 1.0 + 0.006, 0.0) for x, w, h in forma[1:-1]]
    line(P, zip_, 0.012, STEEL_D, 6, **n_)
    ball(P, 0.86, 0.245, 0, 0.022, 0.014, 0.016, STEEL_L, 8, 5)
    # le maniglie di fettuccia, due per lato
    for s in (-1, 1):
        for x in (-0.55, 0.35):
            w = 0.24 if x < 0 else 0.31
            line(P, [(x - 0.12, 0.1, s * w), (x - 0.08, 0.05, s * (w + 0.06)), (x + 0.08, 0.05, s * (w + 0.06)), (x + 0.12, 0.1, s * w)], 0.013, (0.3, 0.31, 0.33), 6, **n_)
    P.make('sacco', r, col)


def scatola_sacchi():
    """lo scatolone dei sacchi dietro la farmacia: aperto, coi sacchi neri piegati dentro; origine al centro in basso"""
    r, col, P, _ = start('scatola-sacchi', 246)
    CART, CART_D = (0.66, 0.49, 0.3), (0.5, 0.36, 0.21)
    gbox(P, -0.26, 0.26, 0, 0.02, -0.19, 0.19, CART_D, **n_)
    for x in (-0.25, 0.25):
        gbox(P, x - 0.01, x + 0.01, 0, 0.28, -0.19, 0.19, CART, **n_)
    for z in (-0.18, 0.18):
        gbox(P, -0.26, 0.26, 0, 0.28, z - 0.01, z + 0.01, CART, **n_)
        gbox(P, -0.25, 0.25, 0.27, 0.28, z + (0 if z > 0 else -0.13), z + (0.13 if z > 0 else 0), CART, rot=(0.5 if z > 0 else -0.5, 0, 0), **n_)
        gbox(P, -0.14, 0.14, 0.09, 0.19, z - 0.013, z + 0.013, WHITE, **n_)
        gbox(P, -0.1, 0.02, 0.14, 0.155, z - 0.016, z + 0.016, BLACK, **n_)
        gbox(P, -0.1, 0.09, 0.115, 0.125, z - 0.016, z + 0.016, (0.4, 0.4, 0.4), **n_)
    for i in range(3):
        y = 0.12 + i * 0.075
        gbox(P, -0.22 + i * 0.01, 0.21, y, y + 0.06, -0.15, 0.15 - i * 0.01, (0.075, 0.08, 0.09), rot=(0, 0, 0.02 * (i - 1)), **n_)
        tube(P, (-0.21, y + 0.062, -0.02), (0.2, y + 0.062, -0.02), 0.006, STEEL_D, 6, **n_)
    P.make('scatola', r, col)


def chiavi():
    r, col, P, _ = start('mazzo-chiavi', 250)
    ring(P, (0, 0.008, 0), 0.035, 0.004, STEEL_L, 'y', 16, 5, **n_)
    for i, c in enumerate((BRASS, STEEL_L, GOLD_D)):
        a = 0.4 + i * 0.6
        dx, dz = math.cos(a), math.sin(a)
        ring(P, (dx * 0.055, 0.008, dz * 0.055), 0.017, 0.004, c, 'y', 12, 5, **n_)
        tube(P, (dx * 0.07, 0.008, dz * 0.07), (dx * 0.13, 0.008, dz * 0.13), 0.005, c, 6, **n_)
        for t in (0.112, 0.124):
            tube(P, (dx * t, 0.008, dz * t), (dx * t - dz * 0.014, 0.008, dz * t + dx * 0.014), 0.004, c, 5, **n_)
    gbox(P, -0.07, -0.035, 0.002, 0.008, -0.03, 0.03, RED, rot=(0, 0.3, 0), **n_)
    P.make('chiavi', r, col)


def biglietto():
    """il biglietto col codice del caveau, sotto il fermacarte"""
    r, col, P, _ = start('biglietto-codice', 260)
    gbox(P, -0.06, 0.06, 0, 0.004, -0.08, 0.08, (0.95, 0.88, 0.45), **n_)
    for i in range(4):
        gbox(P, -0.02, 0.02, 0.004, 0.006, 0.05 - i * 0.034, 0.066 - i * 0.034, RED, rot=(0, 0.15, 0), **n_)
    ball(P, -0.045, 0.018, 0.05, 0.02, 0.018, 0.02, (0.3, 0.5, 0.65), 9, 6)
    P.make('biglietto', r, col)


def medicazione():
    r, col, P, _ = start('medicazione', 270)
    gbox(P, -0.09, 0.09, 0, 0.18, -0.14, 0.14, (0.86, 0.84, 0.76), **n_)
    gbox(P, -0.094, 0.094, 0.115, 0.125, -0.144, 0.144, (0.6, 0.58, 0.5), **n_)
    gbox(P, 0.09, 0.096, 0.03, 0.105, -0.0125, 0.0125, RED, **n_)
    gbox(P, 0.09, 0.096, 0.055, 0.08, -0.0375, 0.0375, RED, **n_)
    line(P, [(0, 0.18, -0.05), (0, 0.22, -0.035), (0, 0.22, 0.035), (0, 0.18, 0.05)], 0.008, BLACK, 7, **n_)
    P.make('cassetta', r, col)


# ============================================================ la lavagna del colpo
def lavagna_colpo():
    """bacheca di sughero a muro, 2,6 × 1,5 (guarda +x), col filo rosso e la lampada; origine al centro in basso.
    Le foto dei setup (`pezzo_foto-…`) si accendono quando il setup è fatto"""
    r, col, P, rnd = start('lavagna-colpo', 280)
    gbox(P, 0, 0.05, 0, 1.5, -1.3, 1.3, CORK, **n_)
    for i in range(70):
        y, z = rnd.uniform(0.08, 1.42), rnd.uniform(-1.2, 1.2)
        gbox(P, 0.05, 0.053, y - 0.015, y + 0.015, z - 0.02, z + 0.02, rnd.choice(((0.56, 0.38, 0.22), (0.74, 0.54, 0.34))), **n_)
    for y0, y1, z0, z1 in ((-0.05, 0.05, -1.36, 1.36), (1.45, 1.55, -1.36, 1.36), (-0.05, 1.55, -1.36, -1.26), (-0.05, 1.55, 1.26, 1.36)):
        gbox(P, 0, 0.09, y0, y1, z0, z1, WOOD_D, **n_)
    # al centro la banca: il disegno a matita, sotto la pianta
    gbox(P, 0.053, 0.06, 0.82, 1.34, -0.36, 0.36, WHITE, rot=(0.03, 0, 0), **n_)
    gbox(P, 0.06, 0.064, 0.9, 1.16, -0.26, 0.26, (0.62, 0.62, 0.58), **n_)
    gbox(P, 0.064, 0.068, 1.16, 1.22, -0.3, 0.3, (0.45, 0.45, 0.42), **n_)
    for i in range(4):
        gbox(P, 0.064, 0.068, 0.92, 1.14, -0.2 + i * 0.12, -0.17 + i * 0.12, WHITE, **n_)
    gbox(P, 0.053, 0.06, 0.18, 0.68, -0.4, 0.4, (0.6, 0.72, 0.82), rot=(-0.02, 0, 0), **n_)
    for y0, y1, z0, z1 in ((0.24, 0.255, -0.32, 0.32), (0.6, 0.615, -0.32, 0.32), (0.24, 0.615, -0.32, -0.305), (0.24, 0.615, 0.305, 0.32), (0.42, 0.432, -0.32, 0.1), (0.24, 0.44, 0.09, 0.105)):
        gbox(P, 0.06, 0.064, y0, y1, z0, z1, WHITE, **n_)
    for y, z in ((1.3, 0), (0.64, 0), (1.12, 0.86), (1.12, -0.86), (0.42, 0.86), (0.42, -0.86), (0.12, -0.27), (0.12, 0.27)):
        ball(P, 0.085, y, z, 0.018, 0.018, 0.018, RED, 8, 5)
    for a, b in (((1.12, 0.86), (1.3, 0)), ((1.12, -0.86), (1.3, 0)), ((0.42, 0.86), (0.64, 0)), ((0.42, -0.86), (0.64, 0)), ((0.12, -0.27), (0.64, 0)), ((0.12, 0.27), (0.64, 0))):
        tube(P, (0.088, *a), (0.088, *b), 0.005, RED, 5, **n_)
    # la lampada sopra
    for z in (-0.5, 0.5):
        tube(P, (0.03, 1.55, z), (0.28, 1.72, z), 0.012, BRASS, 7, **n_)
    tube(P, (0.28, 1.72, -0.6), (0.28, 1.72, 0.6), 0.045, (0.16, 0.32, 0.24), 12, **n_)
    P.make('bacheca', r, col)
    L = fk.Part(281)
    tube(L, (0.27, 1.69, -0.55), (0.27, 1.69, 0.55), 0.025, (1, 0.9, 0.6), 8, **n_)
    L.make('luce_lampada', r, col)
    # i setup: il cartoncino vuoto resta, la foto col timbro arriva quando è fatto
    places = {'van': (0.92, 0.86), 'auto': (0.92, -0.86), 'trapano': (0.24, 0.86), 'recon': (0.24, -0.86)}
    C = fk.Part(282)
    for y, z in places.values():
        gbox(C, 0.053, 0.058, y - 0.12, y + 0.2, z - 0.26, z + 0.26, (0.78, 0.74, 0.62), **n_)
        for i in range(3):
            gbox(C, 0.058, 0.06, y - 0.08 + i * 0.06, y - 0.07 + i * 0.06, z - 0.2, z + 0.2, (0.5, 0.48, 0.42), **n_)
    for z in (-0.27, 0.27):
        gbox(C, 0.053, 0.058, 0.07, 0.17, z - 0.24, z + 0.24, (0.78, 0.74, 0.62), **n_)
    C.make('cartoncini', r, col)

    def photo(name, y, z, draw, w=0.24, h=0.16):
        F = fk.Part(283)
        gbox(F, 0.062, 0.068, y + 0.04 - h, y + 0.04 + h, z - w, z + w, WHITE, rot=(0.05, 0, 0), **n_)
        gbox(F, 0.068, 0.072, y + 0.04 - h + 0.035, y + 0.04 + h - 0.02, z - w + 0.02, z + w - 0.02, (0.32, 0.38, 0.4), rot=(0.05, 0, 0), **n_)
        draw(F, y + 0.03, z)
        for d in (-1, 1):  # il timbro: due righe rosse di sbieco
            gbox(F, 0.079, 0.082, y - 0.075 + d * 0.028 - 0.006, y - 0.075 + d * 0.028 + 0.006, z - 0.13, z + 0.13, RED, rot=(0.2, 0, 0), **n_)
        gbox(F, 0.079, 0.082, y - 0.088, y - 0.062, z - 0.1, z + 0.1, RED, rot=(0.2, 0, 0), **n_)
        tagged(F, 'foto-' + name, (0.06, y, z), r, col)

    def van(F, y, z):
        gbox(F, 0.072, 0.077, y - 0.03, y + 0.09, z - 0.15, z + 0.11, (0.85, 0.83, 0.75), **n_)
        gbox(F, 0.072, 0.077, y - 0.03, y + 0.03, z + 0.11, z + 0.17, (0.85, 0.83, 0.75), **n_)
        for d in (-0.09, 0.09):
            disc(F, 0.077, y - 0.035, z + d, 0.028, BLACK, 'x')

    def auto(F, y, z):
        gbox(F, 0.072, 0.077, y - 0.03, y + 0.02, z - 0.17, z + 0.17, RED, **n_)
        gbox(F, 0.072, 0.077, y + 0.02, y + 0.07, z - 0.11, z + 0.08, RED, **n_)
        for d in (-0.1, 0.1):
            disc(F, 0.077, y - 0.035, z + d, 0.026, BLACK, 'x')

    def trap(F, y, z):
        gbox(F, 0.072, 0.077, y, y + 0.06, z - 0.06, z + 0.12, YELLOW, **n_)
        gbox(F, 0.072, 0.077, y + 0.02, y + 0.04, z - 0.17, z - 0.06, STEEL_L, **n_)
        gbox(F, 0.072, 0.077, y - 0.06, y, z + 0.04, z + 0.08, YELLOW, **n_)

    def recon(F, y, z):
        for yy, zz in ((0.05, -0.08), (0.05, 0.08), (-0.02, 0.0)):
            gbox(F, 0.072, 0.077, y + yy - 0.03, y + yy + 0.03, z + zz - 0.06, z + zz + 0.06, (0.7, 0.72, 0.66), **n_)

    def sil(F, y, z):
        gbox(F, 0.074, 0.079, y - 0.015, y + 0.015, z - 0.14, z + 0.1, BLACK, **n_)
    photo('van', *places['van'], van)
    photo('auto', *places['auto'], auto)
    photo('trapano', *places['trapano'], trap)
    photo('recon', *places['recon'], recon)

    def sacchi(F, y, z):
        gbox(F, 0.074, 0.079, y - 0.025, y + 0.02, z - 0.15, z + 0.15, BLACK, **n_)
        gbox(F, 0.079, 0.081, y - 0.004, y + 0.001, z - 0.13, z + 0.13, STEEL_L, **n_)

    def moto(F, y, z):  # la moto del quinto: sta fra le armi e il trapano, senza cartoncino (serve solo in cinque)
        GREEN = (0.3, 0.42, 0.26)
        gbox(F, 0.074, 0.079, y + 0.005, y + 0.03, z - 0.09, z + 0.1, GREEN, **n_)
        gbox(F, 0.077, 0.081, y - 0.03, y + 0.012, z - 0.06, z + 0.07, GREEN, **n_)
        gbox(F, 0.074, 0.079, y + 0.03, y + 0.055, z + 0.07, z + 0.085, STEEL_L, **n_)
        for d in (-0.11, 0.11):
            disc(F, 0.077, y - 0.028, z + d, 0.028, BLACK, 'x')
    photo('moto', 0.585, 0.86, moto, 0.22, 0.12)
    photo('silenziatori', 0.11, -0.27, sil, 0.22, 0.075)
    photo('sacchi', 0.11, 0.27, sacchi, 0.22, 0.075)


# ============================================================ il colpo in silenzio (docs/colpo-silenzioso.md)
def cassone_banca():
    """il cassone dei registri vecchi, dove sta un sacco: 0,72 × 1,9, alto 0,95; il coperchio si alza sul perno dietro (x −)"""
    r, col, P, _ = start('cassone-banca', 300)
    LEGNO, LEGNO_D, FERRO = (0.33, 0.37, 0.28), (0.24, 0.27, 0.2), (0.2, 0.21, 0.2)
    gbox(P, -0.33, 0.33, 0.06, 0.12, -0.9, 0.9, LEGNO_D, **n_)
    for x0, x1, z0, z1 in ((-0.34, -0.3, -0.92, 0.92), (0.3, 0.34, -0.92, 0.92), (-0.34, 0.34, -0.92, -0.88), (-0.34, 0.34, 0.88, 0.92)):
        gbox(P, x0, x1, 0.06, 0.86, z0, z1, LEGNO, **n_)
    for y in (0.33, 0.6):  # le assi
        gbox(P, 0.34, 0.346, y - 0.006, y + 0.006, -0.9, 0.9, LEGNO_D, **n_)
    for z in (-0.84, -0.3, 0.3, 0.84):  # i montanti coi bulloni
        gbox(P, 0.34, 0.36, 0.06, 0.86, z - 0.045, z + 0.045, LEGNO_D, **n_)
        for y in (0.16, 0.46, 0.76):
            ball(P, 0.362, y, z, 0.008, 0.014, 0.014, STEEL, 7, 4)
    for s in (-1, 1):
        for a in (-1, 1):
            gbox(P, s * 0.27 - 0.05, s * 0.27 + 0.05, 0, 0.06, a * 0.8 - 0.05, a * 0.8 + 0.05, WOOD_D, **n_)
        line(P, [(-0.12, 0.62, s * 0.93), (-0.1, 0.54, s * 0.98), (0.1, 0.54, s * 0.98), (0.12, 0.62, s * 0.93)], 0.014, FERRO, 8, **n_)
        for x in (-0.31, 0.31):
            gbox(P, x - 0.045, x + 0.045, 0.06, 0.14, s * 0.89 - 0.045, s * 0.89 + 0.045, FERRO, **n_)
    gbox(P, 0.36, 0.366, 0.42, 0.58, -0.2, 0.2, CREAM, **n_)
    for i, w in enumerate((0.15, 0.11, 0.13)):
        gbox(P, 0.366, 0.369, 0.545 - i * 0.045, 0.557 - i * 0.045, -w, w, BLACK if i == 0 else (0.45, 0.43, 0.38), **n_)
    P.make('cassone', r, col)
    A = fk.Part(301)
    gbox(A, -0.36, 0.36, 0.86, 0.93, -0.95, 0.95, LEGNO, **n_)
    for z in (-0.6, 0.6):
        gbox(A, -0.365, 0.365, 0.925, 0.945, z - 0.05, z + 0.05, FERRO, **n_)
        gbox(A, 0.355, 0.372, 0.8, 0.93, z - 0.05, z + 0.05, FERRO, **n_)
    gbox(A, 0.36, 0.385, 0.74, 0.88, -0.05, 0.05, BRASS, **n_)
    tube(A, (0.385, 0.79, 0), (0.392, 0.79, 0), 0.014, BLACK, 10, **n_)
    tagged(A, 'coperchio', (-0.34, 0.86, 0), r, col)
    gcol('col_cassone', -0.36, 0.36, 0, 0.94, -0.95, 0.95, r, col)


def leva_raggi():
    """la leva a coltello dei raggi, a muro (guarda +x): su è accesa, giù spenta. Origine al centro; perno in basso"""
    r, col, P, _ = start('leva-raggi', 310)
    gbox(P, 0, 0.03, -0.34, 0.34, -0.22, 0.22, (0.3, 0.32, 0.33), **n_)
    gbox(P, 0.03, 0.05, -0.27, 0.27, -0.16, 0.16, (0.16, 0.13, 0.12), **n_)
    for y in (-0.29, 0.29):
        for z in (-0.17, 0.17):
            ball(P, 0.032, y, z, 0.01, 0.016, 0.016, CHROME, 8, 4)
    for s in (-1, 1):  # i morsetti di rame, sopra e sotto
        gbox(P, 0.05, 0.075, 0.1, 0.22, s * 0.08 - 0.022, s * 0.08 + 0.022, (0.75, 0.42, 0.24), **n_)
        for e in (-1, 1):
            gbox(P, 0.075, 0.115, 0.12, 0.19, s * 0.08 + e * 0.014 - 0.004, s * 0.08 + e * 0.014 + 0.004, (0.85, 0.5, 0.3), **n_)
        gbox(P, 0.05, 0.11, -0.16, -0.09, s * 0.08 - 0.024, s * 0.08 + 0.024, (0.75, 0.42, 0.24), **n_)
        line(P, [(0.06, 0.22, s * 0.08), (0.06, 0.32, s * 0.09), (0.03, 0.42, s * 0.05), (0.02, 0.6, s * 0.03)], 0.013, BLACK if s > 0 else RED, 8, **n_)
    gbox(P, 0.05, 0.054, -0.25, -0.19, -0.13, 0.13, YELLOW, **n_)
    for i in range(5):
        gbox(P, 0.054, 0.056, -0.25, -0.19, -0.12 + i * 0.055, -0.1 + i * 0.055, BLACK, rot=(0.45, 0, 0), **n_)
    P.make('quadretto', r, col)
    A = fk.Part(311)
    for s in (-1, 1):
        gbox(A, 0.085, 0.098, -0.13, 0.18, s * 0.08 - 0.009, s * 0.08 + 0.009, (0.85, 0.5, 0.3), **n_)
    gbox(A, 0.08, 0.108, 0.17, 0.205, -0.11, 0.11, BAKELITE, **n_)
    tube(A, (0.095, 0.19, 0), (0.24, 0.22, 0), 0.017, BLACK, 12, **n_)
    ball(A, 0.27, 0.226, 0, 0.042, 0.036, 0.036, RED, 14, 9)
    tagged(A, 'leva', (0.09, -0.125, 0), r, col)
    L = fk.Part(312)
    ball(L, 0.055, 0.0, 0.0, 0.022, 0.026, 0.026, (1, 0.25, 0.12), 12, 7)
    L.make('luce_spia', r, col)


def emettitore_raggi():
    """la colonnina dei raggi, contro il muro (guarda +x): tre occhi rossi a 0,45, 0,95 e 1,45"""
    r, col, P, _ = start('emettitore-raggi', 320)
    gbox(P, 0, 0.13, 0, 0.05, -0.11, 0.11, IRON, **n_)
    gbox(P, 0, 0.09, 0.05, 1.68, -0.07, 0.07, STEEL_D, **n_)
    gbox(P, 0.09, 0.096, 0.08, 1.65, -0.045, 0.045, (0.2, 0.21, 0.24), **n_)
    gbox(P, 0, 0.1, 1.68, 1.72, -0.08, 0.08, STEEL_L, **n_)
    line(P, [(0.03, 1.72, 0), (0.03, 1.95, 0.0), (0.0, 2.05, 0)], 0.014, BLACK, 8, **n_)
    L = fk.Part(321)
    for y in (0.45, 0.95, 1.45):
        ring(P, (0.1, y, 0), 0.034, 0.009, CHROME, 'x', 18, 7, **n_)
        tube(P, (0.09, y, 0), (0.102, y, 0), 0.032, BLACK, 16, **n_)
        ball(L, 0.104, y, 0, 0.012, 0.02, 0.02, (1, 0.14, 0.08), 12, 7)
        gbox(P, 0.096, 0.1, y + 0.13, y + 0.17, -0.035, 0.035, YELLOW, **n_)
    P.make('colonnina', r, col)
    L.make('luce_occhi', r, col)


def tessera_banca():
    """la tessera del cancello, col laccetto; piatta su un tavolo"""
    r, col, P, _ = start('tessera-banca', 330)
    gbox(P, -0.043, 0.043, 0, 0.005, -0.028, 0.028, WHITE, **n_)
    gbox(P, -0.043, 0.043, 0.005, 0.0062, 0.012, 0.028, GREEN, **n_)
    gbox(P, -0.034, -0.012, 0.005, 0.0064, -0.02, 0.006, (0.62, 0.55, 0.48), **n_)
    ball(P, -0.023, 0.0066, -0.003, 0.006, 0.0012, 0.007, (0.3, 0.2, 0.14), 8, 4)
    for i, w in enumerate((0.03, 0.022, 0.026)):
        gbox(P, -0.004, -0.004 + w, 0.005, 0.0062, 0.002 - i * 0.008, 0.005 - i * 0.008, BLACK, **n_)
    gbox(P, 0.028, 0.04, 0.005, 0.0066, -0.006, 0.006, GOLD, **n_)
    line(P, [(-0.043, 0.004, 0), (-0.08, 0.004, 0.02), (-0.14, 0.004, 0.05), (-0.2, 0.004, 0.02), (-0.19, 0.004, -0.04), (-0.12, 0.004, -0.05), (-0.07, 0.004, -0.015), (-0.043, 0.004, 0)], 0.004, RED, 6, **n_)
    P.make('tessera', r, col)


def cercapersone():
    """il cercapersone delle guardie: grande come in tasca, lo schermo verso l'alto, la clip sotto"""
    r, col, P, _ = start('cercapersone', 340)
    gbox(P, -0.026, 0.026, 0.004, 0.021, -0.036, 0.036, BLACK, **n_)
    gbox(P, -0.022, 0.022, 0.021, 0.024, -0.032, 0.032, IRON, **n_)
    gbox(P, -0.02, 0.02, 0, 0.004, -0.014, 0.014, STEEL, **n_)
    for i, c in enumerate((RED, STEEL_L, STEEL_L)):
        ball(P, 0.013, 0.025, -0.02 + i * 0.019, 0.0055, 0.003, 0.007, c, 10, 5)
    for i in range(4):
        gbox(P, -0.02 + i * 0.005, -0.0175 + i * 0.005, 0.021, 0.0245, 0.033, 0.036, STEEL_D, **n_)
    P.make('cercapersone', r, col)
    L = fk.Part(341)
    gbox(L, -0.018, 0.003, 0.024, 0.0252, -0.028, 0.028, (0.55, 0.9, 0.45), **n_)
    L.make('luce_schermo', r, col)


def armadio_elettrico():
    """l'armadio dei quadri elettrici, contro il muro (guarda +x): file di interruttori, strumenti, cavi in alto; 1,3 × 2,1"""
    r, col, P, rnd = start('armadio-elettrico', 350)
    GR, GR_D = (0.52, 0.56, 0.52), (0.4, 0.44, 0.41)
    gbox(P, 0, 0.42, 0, 0.1, -0.63, 0.63, IRON, **n_)
    gbox(P, 0, 0.4, 0.1, 2.06, -0.64, 0.64, GR, **n_)
    gbox(P, 0, 0.42, 2.06, 2.1, -0.65, 0.65, GR_D, **n_)
    # a sinistra l'anta chiusa col cartello, a destra i pannelli in vista
    gbox(P, 0.4, 0.43, 0.14, 2.02, 0.03, 0.61, GR, **n_)
    for y in (0.3, 0.38, 0.46):
        gbox(P, 0.43, 0.434, y, y + 0.03, 0.12, 0.52, GR_D, **n_)
    tube(P, (0.43, 1.05, 0.08), (0.47, 1.05, 0.08), 0.022, BLACK, 12, **n_)
    gbox(P, 0.43, 0.436, 1.35, 1.65, 0.18, 0.46, YELLOW, **n_)
    line(P, [(0.44, 1.61, 0.34), (0.44, 1.51, 0.285), (0.44, 1.5, 0.35), (0.44, 1.39, 0.3)], 0.013, BLACK, 6, **n_)
    gbox(P, 0.4, 0.412, 0.14, 2.02, -0.61, 0.01, (0.17, 0.18, 0.19), **n_)
    L = fk.Part(351)
    for z in (-0.46, -0.3, -0.14):  # gli strumenti ad ago
        tube(P, (0.41, 1.84, z), (0.43, 1.84, z), 0.062, STEEL_D, 18, **n_)
        tube(P, (0.43, 1.84, z), (0.433, 1.84, z), 0.052, WHITE, 18, **n_)
        a = 0.7 + rnd.random() * 1.6
        line(P, [(0.436, 1.81, z), (0.436, 1.81 + 0.055 * math.sin(a), z + 0.055 * math.cos(a))], 0.003, RED, 5, **n_)
    for k in range(4):
        y = 0.42 + k * 0.31
        gbox(P, 0.41, 0.42, y - 0.07, y + 0.1, -0.57, -0.03, STEEL_L, **n_)
        for i in range(8):
            z = -0.535 + i * 0.067
            on = rnd.random() > 0.25
            gbox(P, 0.42, 0.445, y - 0.05, y + 0.05, z - 0.026, z + 0.026, BLACK, **n_)
            gbox(P, 0.445, 0.468, y + (0.004 if on else -0.03), y + (0.03 if on else -0.004), z - 0.013, z + 0.013, (0.86, 0.86, 0.82) if i % 4 else RED, **n_)
            if (i + k) % 3 == 0:
                ball(L, 0.424, y + 0.078, z, 0.008, 0.011, 0.011, (0.3, 1, 0.35) if on else (1, 0.35, 0.15), 8, 5)
    for i, z in enumerate((-0.45, -0.2, 0.05, 0.32)):
        tube(P, (0.18, 2.1, z), (0.18, 2.9, z), 0.03 + 0.008 * (i % 2), (BLACK, STEEL_L, BLACK, STEEL)[i], 10, **n_)
        ring(P, (0.18, 2.12, z), 0.045, 0.012, STEEL_D, 'y', 14, 6, **n_)
    P.make('armadio', r, col)
    L.make('luce_spie', r, col)
    gcol('col_armadio', 0, 0.42, 0, 2.1, -0.64, 0.64, r, col)


def banco_conta():
    """il banco dove si contano i soldi: contabanconote, mazzette, bilancia delle monete, vassoi; 0,84 × 1,8, piano a 0,9"""
    r, col, P, rnd = start('banco-conta', 360)
    gbox(P, -0.4, 0.4, 0.86, 0.9, -0.9, 0.9, (0.24, 0.42, 0.33), **n_)
    gbox(P, -0.42, 0.42, 0.83, 0.87, -0.92, 0.92, STEEL_L, **n_)
    for x in (-0.36, 0.36):
        for z in (-0.84, 0.84):
            gbox(P, x - 0.03, x + 0.03, 0, 0.83, z - 0.03, z + 0.03, STEEL_D, **n_)
    gbox(P, -0.36, 0.36, 0.2, 0.24, -0.86, 0.86, STEEL, **n_)
    NOTE = ((0.45, 0.62, 0.46), (0.66, 0.5, 0.42), (0.45, 0.52, 0.68))
    for i in range(3):  # le scatole sul ripiano
        z = -0.55 + i * 0.52
        gbox(P, -0.25, 0.25, 0.24, 0.5, z - 0.19, z + 0.19, (0.62, 0.47, 0.3), **n_)
        gbox(P, 0.25, 0.254, 0.33, 0.42, z - 0.09, z + 0.09, WHITE, **n_)
    # la contabanconote
    gbox(P, -0.17, 0.15, 0.9, 1.02, -0.2, 0.16, CREAM, **n_)
    gbox(P, -0.17, 0.02, 1.02, 1.13, -0.18, 0.14, (0.78, 0.74, 0.62), rot=(0, 0, -0.22), **n_)
    gbox(P, 0.15, 0.19, 0.91, 0.93, -0.12, 0.08, STEEL_D, **n_)
    gbox(P, -0.12, -0.04, 1.12, 1.19, -0.11, 0.07, NOTE[0], rot=(0, 0, -0.3), **n_)
    for i in range(6):
        ball(P, 0.1, 1.025, -0.15 + i * 0.03, 0.009, 0.006, 0.009, RED if i == 5 else BLACK, 8, 4)
    # le mazzette, con la fascetta
    for i in range(14):
        x, z, k = -0.24 + (i % 3) * 0.12, 0.36 + (i // 3 % 3) * 0.17, i // 9
        y = 0.9 + k * 0.032
        c = NOTE[(i * 5) % 3]
        gbox(P, x - 0.045, x + 0.045, y, y + 0.03, z - 0.075, z + 0.075, c, rot=(0, (rnd.random() - 0.5) * 0.16, 0), **n_)
        gbox(P, x - 0.047, x + 0.047, y - 0.001, y + 0.031, z - 0.014, z + 0.014, WHITE, **n_)
    # la bilancia e le colonnine di monete
    gbox(P, -0.12, 0.12, 0.9, 0.94, -0.74, -0.46, STEEL_D, **n_)
    gcyl(P, 0, -0.6, 0.94, 0.955, 0.1, CHROME, seg=20, **n_)
    for i in range(9):
        x, z = 0.2 + (i % 3) * 0.05, -0.72 + (i // 3) * 0.055
        h = 0.03 + rnd.random() * 0.06
        tube(P, (x, 0.9, z), (x, 0.9 + h, z), 0.018, BRASS if i % 2 else STEEL_L, 12, **n_)
    P.make('banco', r, col)
    L = fk.Part(361)
    gbox(L, 0.02, 0.09, 1.021, 1.026, -0.05, 0.12, (1, 0.3, 0.15), **n_)
    L.make('luce_cifre', r, col)
    gcol('col_banco', -0.42, 0.42, 0, 0.9, -0.92, 0.92, r, col)


ASSETS = {
    'porta-caveau': porta_caveau, 'porta-blindata': porta_blindata, 'porta-corazzata': porta_corazzata, 'lacrimogeno': lacrimogeno, 'cancello-sbarre': cancello_sbarre,
    'sportello-banca': sportello_banca, 'colonna-banca': colonna_banca, 'paletto-cordone': paletto_cordone,
    'banco-moduli': banco_moduli, 'tabellone-cambi': tabellone_cambi, 'telecamera-banca': telecamera,
    'quadro-allarme': quadro_allarme, 'sirena-allarme': sirena_allarme, 'tastierino': tastierino,
    'monitor-guardie': monitor_guardie, 'lingotto-oro': lingotto,
    'pila-lingotti': pila, 'samovar-oro': samovar_oro, 'teca-samovar': teca, 'borsone': borsone,
    'pistola9': pistola9, 'silenziatore9': silenziatore, 'mitraglietta9': mitraglietta9, 'munizioni9': munizioni,
    'trapano-caveau': trapano_caveau, 'mazzo-chiavi': chiavi, 'biglietto-codice': biglietto,
    'medicazione': medicazione, 'lavagna-colpo': lavagna_colpo, 'sacco-cadavere': sacco_cadavere,
    'scatola-sacchi': scatola_sacchi, 'trapano-vecchio': trapano_vecchio, 'bottino-pianteBanca': piante_banca,
    'cassone-banca': cassone_banca, 'leva-raggi': leva_raggi, 'emettitore-raggi': emettitore_raggi, 'tessera-banca': tessera_banca,
    'cercapersone': cercapersone, 'armadio-elettrico': armadio_elettrico, 'banco-conta': banco_conta,
    'vetro-sportello': lambda: [_vetro_rotto(i) for i in range(3)] + [_scheggia(), _oblo()],
}


def run(base, only=None):
    import vk
    return vk.run_assets(ASSETS, base, only)
