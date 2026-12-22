# La bicicletta e il fuoristrada della milizia (catalogo veicoli/veicoli.ts). Coordinate del gioco (x avanti, y su, z),
# davanti +x, origine a terra. Le misure del fuoristrada (ruote, fari, lampeggianti, ingombro) sono quelle della versione
# in codice: npc/militia.ts ci appoggia corpo, luce e agenti. Si lancia: veicoli_citta.run(cartella blender/, [id...]).
import math, builtins
import sputnik as S
from arredo import tube, line, ring, start, n_, TAU
from bottino import ball
from strutture import loft, shade, torus
fk = builtins.fk
gbox, gcyl = S.gbox, S.gcyl

BLACK = (0.07, 0.07, 0.07)
TYRE = (0.08, 0.08, 0.08)
TYRE_L = (0.12, 0.12, 0.12)
CHROME = (0.7, 0.7, 0.68)
STEEL = (0.22, 0.23, 0.22)
GREY = (0.45, 0.45, 0.42)
RUST = (0.45, 0.3, 0.2)


# ============================================================ la bicicletta (slot telaio)
def bicicletta():
    """la bici da città pesante: parafanghi, carter, portapacchi con la cassetta, la dinamo"""
    r, col, P, _ = start('bicicletta', 8200)
    F = fk.Part(8201)
    R, Y = 0.315, 0.345
    g = lambda f: (0.7 * f,) * 3
    for x in (-0.5, 0.5):
        torus(P, (x, Y, 0), R, 0.027, TYRE, 'z', n=18, seg=5, **n_)
        torus(P, (x, Y, 0), R - 0.03, 0.012, CHROME, 'z', n=18, seg=3, **n_)
        tube(P, (x, Y, -0.05), (x, Y, 0.05), 0.024, GREY, 6, **n_)
        for i in range(9):
            a = TAU * i / 9
            tube(P, (x + 0.02 * math.cos(a), Y + 0.02 * math.sin(a), 0.03 * (-1) ** i), (x + (R - 0.03) * math.cos(a + 0.12), Y + (R - 0.03) * math.sin(a + 0.12), 0), 0.0045, CHROME, 3, caps=False, **n_)
    # telaio da donna: due tubi bassi che scendono paralleli
    rear, bb, seat, head, fork = (-0.5, Y, 0), (-0.06, 0.3, 0), (-0.2, 0.78, 0), (0.33, 0.8, 0), (0.5, Y, 0)
    tube(F, bb, seat, 0.02, g(1), 6)
    tube(F, (0.31, 0.84, 0), (0.36, 0.68, 0), 0.027, g(1), 7)
    line(F, [(0.33, 0.78, 0), (0.08, 0.53, 0), (-0.11, 0.46, 0)], 0.018, g(1), 6)
    line(F, [(0.35, 0.7, 0), (0.12, 0.42, 0), bb], 0.021, g(1), 6)
    for s in (-1, 1):
        tube(F, (-0.5, Y, s * 0.05), (-0.2, 0.74, s * 0.02), 0.011, g(1), 5)
        tube(F, (-0.5, Y, s * 0.05), (-0.06, 0.3, s * 0.03), 0.012, g(1), 5)
        line(F, [(0.36, 0.68, s * 0.02), (0.41, 0.55, s * 0.045), (0.5, Y, s * 0.05)], 0.014, g(1), 5)
        for x, a in ((-0.5, 2.2), (0.5, 2.6)):                                    # le stecche dei parafanghi
            tube(P, (x, Y, s * 0.052), (x + 0.36 * math.cos(a), Y + 0.36 * math.sin(a), s * 0.035), 0.005, CHROME, 3, **n_)
    def guard(x, a0, a1, n):
        o = [a0 + (a1 - a0) * i / n for i in range(n + 1)]
        for a, b in zip(o, o[1:]):
            f = lambda t, q, z: (x + (R + q) * math.cos(t), Y + (R + q) * math.sin(t), z)
            loft(F, [[f(t, 0.045, -0.038), f(t, 0.062, 0), f(t, 0.045, 0.038), f(t, 0.052, 0)] for t in (a, b)], g(1.05), mottle=0.04, dirt=False)
    guard(-0.5, 0.55, 3.3, 9)
    guard(0.5, 1.2, 3.3, 7)
    gbox(P, 0.155, 0.185, 0.18, 0.32, -0.04, 0.04, TYRE_L, rot=(0, 0, -0.15), **n_)     # il paraspruzzi di gomma
    # carter della catena, pedivelle, pedali
    out = [(-0.56, 0.36), (-0.5, 0.41), (-0.06, 0.39), (0.03, 0.35), (0.04, 0.27), (-0.03, 0.21), (-0.1, 0.22), (-0.5, 0.29), (-0.55, 0.31)]
    loft(F, [[(x, y, z) for x, y in out] for z in (0.055, 0.075)], g(0.8))
    tube(P, (-0.06, 0.3, -0.1), (-0.06, 0.3, 0.11), 0.018, GREY, 6, **n_)
    for s, d in ((1, (0.13, -0.1)), (-1, (-0.13, 0.1))):
        tube(P, (-0.06, 0.3, s * 0.1), (-0.06 + d[0], 0.3 + d[1], s * 0.11), 0.011, CHROME, 5, **n_)
        gbox(P, -0.11 + d[0], -0.01 + d[0], 0.285 + d[1], 0.315 + d[1], s * 0.16 - 0.045, s * 0.16 + 0.045, TYRE_L, **n_)
    # sella a molle, col sacchetto annodato sopra perché piove
    tube(P, seat, (-0.23, 0.88, 0), 0.014, CHROME, 5, **n_)
    for s in (-1, 1):
        ring(P, (-0.33, 0.87, s * 0.06), 0.02, 0.007, CHROME, 'y', n=5, seg=3, **n_)
        tube(P, (-0.33, 0.85, s * 0.06), (-0.33, 0.9, s * 0.06), 0.013, GREY, 5, **n_)
    sad = lambda x, w, y, h: [(x, y - h, -w), (x, y, -w * 0.75), (x, y + 0.012, 0), (x, y, w * 0.75), (x, y - h, w)]
    loft(P, [sad(-0.385, 0.07, 0.915, 0.03), sad(-0.34, 0.1, 0.935, 0.045), sad(-0.25, 0.075, 0.925, 0.045), sad(-0.12, 0.022, 0.925, 0.035), sad(-0.09, 0.012, 0.91, 0.02)], (0.3, 0.17, 0.1))
    # manubrio largo, manopole, campanello, faro
    tube(P, (0.32, 0.82, 0), (0.29, 0.94, 0), 0.015, CHROME, 6, **n_)
    for s in (-1, 1):
        line(P, [(0.32, 0.94, 0), (0.33, 0.95, s * 0.1), (0.28, 1.0, s * 0.2), (0.17, 0.99, s * 0.25)], 0.0115, CHROME, 5, **n_)
        tube(P, (0.2, 0.993, s * 0.24), (0.1, 0.985, s * 0.262), 0.019, (0.55, 0.12, 0.1), 6, **n_)
    tube(P, (0.32, 0.955, 0.1), (0.32, 0.985, 0.1), 0.03, CHROME, 8, 0.018, **n_)
    tube(P, (0.35, 0.85, 0), (0.43, 0.84, 0), 0.028, CHROME, 8, 0.05, **n_)
    tube(P, (0.43, 0.84, 0), (0.437, 0.839, 0), 0.043, (0.92, 0.88, 0.7), 8, **n_)
    # portapacchi con la cassetta di legno e le bottiglie vuote da rendere
    for s in (-1, 1):
        tube(P, (-0.78, 0.735, s * 0.055), (-0.25, 0.745, s * 0.055), 0.008, GREY, 4, **n_)
        tube(P, (-0.7, 0.735, s * 0.055), (-0.5, Y, s * 0.055), 0.007, GREY, 4, **n_)
    W1 = (0.62, 0.46, 0.28)
    gbox(P, -0.79, -0.43, 0.745, 0.765, -0.13, 0.13, W1)
    for y in (0.79, 0.86):
        for s in (-1, 1):
            gbox(P, -0.79, -0.43, y, y + 0.05, s * 0.13 - 0.008, s * 0.13 + 0.008, shade(W1, 1.0 + 0.06 * s), **n_)
            gbox(P, -0.61 + s * 0.18 - 0.008, -0.61 + s * 0.18 + 0.008, y, y + 0.05, -0.13, 0.13, W1, **n_)
    for x, z, c in ((-0.7, -0.06, (0.18, 0.3, 0.17)), (-0.68, 0.06, (0.32, 0.18, 0.08)), (-0.57, -0.05, (0.18, 0.3, 0.17)), (-0.55, 0.065, (0.7, 0.72, 0.68))):
        gcyl(P, x, z, 0.765, 0.91, 0.035, c, seg=6, **n_)
        gcyl(P, x, z, 0.91, 0.99, 0.035, c, seg=6, r1=0.013, **n_)
    gbox(P, -0.835, -0.81, 0.6, 0.65, -0.03, 0.03, (0.75, 0.1, 0.07), **n_)
    tube(P, (-0.42, 0.33, -0.05), (-0.36, 0.0, -0.2), 0.012, GREY, 5, **n_)         # il cavalletto
    P.make('bici', r, col)
    F.make('colore_telaio', r, col)


# ============================================================ il fuoristrada della milizia
def poly_cut(a0, a1, b0, b1, q):
    """rettangolo con gli angoli smussati"""
    return [(a0 + q, b0), (a1 - q, b0), (a1, b0 + q), (a1, b1 - q), (a1 - q, b1), (a0 + q, b1), (a0, b1 - q), (a0, b0 + q)]


def inset(pts, d):
    """contorno (antiorario) stretto verso l'interno di d"""
    n, out = len(pts), []
    for i in range(n):
        (ax, ay), (bx, by), (cx, cy) = pts[i - 1], pts[i], pts[(i + 1) % n]
        u = (bx - ax, by - ay); v = (cx - bx, cy - by)
        lu, lv = math.hypot(*u) or 1, math.hypot(*v) or 1
        n1, n2 = (-u[1] / lu, u[0] / lu), (-v[1] / lv, v[0] / lv)
        k = max(0.45, 1 + n1[0] * n2[0] + n1[1] * n2[1])
        out.append((bx + d * (n1[0] + n2[0]) / k, by + d * (n1[1] + n2[1]) / k))
    return out


def fuoristrada():
    r, col, P, _ = start('fuoristrada-milizia', 8210)
    G = fk.Part(8211)                                                              # i vetri scuri
    PAINT, DARKP = (0.85, 0.8, 0.5), (0.62, 0.58, 0.36)
    ROOF = (0.47, 0.47, 0.36)
    BLUE = (0.15, 0.25, 0.6)
    WHITE = (0.88, 0.87, 0.8)
    GLASS, SHINE = (0.05, 0.06, 0.08), (0.13, 0.16, 0.2)
    HL, HW, R = 1.95, 0.875, 0.38
    m_ = dict(mottle=0.025, dirt=False)
    # telaio, ponti, balestre, marmitta
    gbox(P, -HL + 0.1, HL - 0.1, 0.4, 0.54, -0.6, 0.6, BLACK, **n_)
    for x in (-1.25, 1.25):
        tube(P, (x, R, -0.74), (x, R, 0.74), 0.055, STEEL, 7, **n_)
        for s in (-1, 1):
            line(P, [(x - 0.42, 0.42, s * 0.48), (x, 0.31, s * 0.48), (x + 0.42, 0.42, s * 0.48)], 0.028, BLACK, 3, caps=False, **n_)
    tube(P, (-0.7, 0.33, -0.35), (-1.9, 0.36, -0.42), 0.04, RUST, 7, **n_)
    # il cassone in mezzo
    gbox(P, -HL + 0.02, 0.72, 0.52, 1.19, -0.61, 0.61, PAINT, **m_)
    # fianchi e parafanghi, un pezzo solo: archi delle ruote schiacciati, muso tondo
    def arch(cx, y0):
        return [(cx + 0.5 * k, y) for k, y in ((1.0, y0), (0.98, 0.66), (0.72, 0.86), (0.4, 0.92), (-0.4, 0.92), (-0.72, 0.86), (-0.98, 0.66), (-1.0, y0))]
    prof = [(-HL, 0.56)] + list(reversed(arch(-1.25, 0.5))) + list(reversed(arch(1.25, 0.5))) + [(1.93, 0.56), (HL, 0.93), (1.9, 1.03), (1.78, 1.07), (0.74, 1.13), (0.72, 1.2), (-HL + 0.01, 1.2)]
    i0 = inset(prof, 0.03)
    for s in (-1, 1):
        loft(P, [[(x, y, s * z) for x, y in q] for z, q in ((0.6, prof), (HW - 0.03, prof), (HW, i0))], PAINT, **m_)
        for cx in (-1.25, 1.25):                                                  # il labbro dell'arco e il passaruota
            a = arch(cx, 0.52)
            line(P, [(x, y, s * (HW + 0.004)) for x, y in a], 0.022, DARKP, 3, caps=False, **n_)
            gbox(P, cx - 0.5, cx + 0.5, 0.5, 0.93, s * 0.6, s * 0.615, BLACK, **n_)
    # il cofano, più alto dei parafanghi, con la nervatura in mezzo e le cerniere
    hood = lambda x, y, w: [(x, 0.75, -w), (x, y - 0.05, -w), (x, y - 0.012, -w + 0.05), (x, y + 0.012, -0.2), (x, y + 0.012, 0.2), (x, y - 0.012, w - 0.05), (x, y - 0.05, w), (x, 0.75, w)]
    loft(P, [hood(0.7, 1.215, 0.65), hood(1.3, 1.195, 0.62), hood(1.82, 1.15, 0.585), hood(1.9, 1.09, 0.57)], PAINT, **m_)
    loft(P, [[(x, y, -w), (x, y + 0.028, -w * 0.6), (x, y + 0.028, w * 0.6), (x, y, w)] for x, y, w in ((0.76, 1.222, 0.26), (1.3, 1.202, 0.23), (1.78, 1.158, 0.17))], shade(PAINT, 1.04), **m_)
    for s in (-1, 1):
        gbox(P, 0.69, 0.8, 1.22, 1.245, s * 0.45 - 0.05, s * 0.45 + 0.05, DARKP, **n_)
        gbox(P, 1.36, 1.5, 1.0, 1.08, s * 0.605 - 0.012, s * 0.605 + 0.02, STEEL, **n_)   # i ganci del cofano
        for i in range(3):                                                        # le feritoie di fianco
            gbox(P, 0.9 + i * 0.1, 0.96 + i * 0.1, 1.05, 1.15, s * 0.632 - 0.012, s * 0.632 + 0.006, BLACK, **n_)
    # la calandra: pannello piatto fra i fari, bocca scura con le stecche orizzontali, lo stemma senza niente scritto
    gbox(P, 1.86, HL - 0.005, 0.55, 1.05, -0.62, 0.62, PAINT, **m_)
    mouth = poly_cut(-0.5, 0.5, 0.64, 0.99, 0.05)
    loft(P, [[(x, y, z) for z, y in mouth] for x in (HL - 0.02, HL + 0.006)], BLACK, **n_)
    for i in range(6):
        y = 0.68 + i * 0.054
        gbox(P, HL - 0.005, HL + 0.022, y, y + 0.024, -0.485, 0.485, PAINT, **n_)
    for z in (-0.17, 0.17):
        gbox(P, HL, HL + 0.028, 0.645, 0.985, z - 0.014, z + 0.014, PAINT, **n_)
    tube(P, (HL + 0.02, 0.82, 0), (HL + 0.04, 0.82, 0), 0.055, (0.7, 0.14, 0.1), 5, **n_)
    for s in (-1, 1):                                                             # fari tondi, freccia sopra il parafango
        z = s * 0.74
        tube(P, (HL - 0.05, 0.86, z), (HL + 0.03, 0.86, z), 0.125, PAINT, 10, 0.118, **n_)
        torus(P, (HL + 0.03, 0.86, z), 0.1, 0.018, (0.75, 0.75, 0.72), 'x', n=12, seg=3, **n_)
        ball(P, HL + 0.02, 0.86, z, 0.035, 0.094, 0.094, (0.95, 0.92, 0.75), seg=8, rings=4)
        gbox(P, 1.8, 1.9, 1.045, 1.1, z - 0.055, z + 0.055, (0.95, 0.55, 0.12), **n_)
        tube(P, (HL - 0.03, 0.66, z), (HL + 0.012, 0.66, z), 0.045, (0.9, 0.88, 0.8), 8, **n_)
    # la cabina: fianchi che stringono verso l'alto, tetto bombato, parabrezza quasi dritto
    def sec(x, dx, top=2.0, k=0.0):
        """sezione della cabina; dx: quanto rientra in alto"""
        f = lambda y: x + dx * (y - 1.19) / 0.8
        zy = [(0.835 - k, 1.19), (0.815 - k, 1.6), (0.785 - k, 1.9), (0.72 - k, top - 0.03), (0.4, top + 0.012), (0, top + 0.02)]
        ring_ = zy + [(-z, y) for z, y in reversed(zy[:-1])]
        return [(f(y), y, z) for z, y in ring_]
    loft(P, [sec(-HL, 0.03, 1.985, 0.02), sec(-HL + 0.03, 0.03), sec(-0.6, 0.0, 2.005), sec(0.68, -0.08), sec(0.7, -0.085, 1.985, 0.015)], PAINT, **m_)
    # il tetto di tela cerata con le centine che si vedono sotto, e la gocciolatoia
    roof = lambda x, h: [(x, y + h, z) for z, y in ((-0.76, 1.93), (-0.72, 1.975), (-0.4, 2.012), (0, 2.02), (0.4, 2.012), (0.72, 1.975), (0.76, 1.93))]
    xs = (-1.96, -1.55, -1.1, -0.66, -0.2, 0.25, 0.64)
    for i, (a, b) in enumerate(zip(xs, xs[1:])):
        loft(P, [roof(a, 0.018), roof(b, 0.006)], shade(ROOF, 1 - 0.04 * (i % 2)), mottle=0.04, dirt=False)
    for s in (-1, 1):
        tube(P, (-1.95, 1.93, s * 0.785), (0.62, 1.93, s * 0.785), 0.02, DARKP, 4, **n_)
    zside = lambda y: 0.835 - (y - 1.19) * 0.05 / 0.41 if y < 1.6 else 0.815 - (y - 1.6) * 0.1
    def slab(part, a, b, to, c):
        """lastra sottile appoggiata: il bordo e la faccia fuori, dietro niente"""
        n = len(a)
        loft(part, [a, b], c, caps=False, **n_)
        vs = part._add([(x, -z, y) for x, y, z in b], [tuple(range(n))], c, **n_)
        f = vs[0].link_faces[0]
        f.normal_update()
        if f.normal.x * to[0] - f.normal.y * to[2] < 0:
            f.normal_flip()
    def pane(part, pts, s, off, th, c):
        slab(part, *[[(x, y, s * (zside(y) + o)) for x, y in pts] for o in (off, off + th)], (0, 0, s), c)
    for s in (-1, 1):
        for a, b, front in ((-1.78, -1.12, 0), (-1.0, -0.38, 0), (-0.26, 0.56, 1)):
            q = poly_cut(a, b, 1.3, 1.86, 0.045)
            if front:
                q = [(x - (y - 1.3) * 0.12 if x > 0.4 else x, y) for x, y in q]
            pane(P, inset(q, -0.022), s, -0.004, 0.01, BLACK)
            pane(G, q, s, 0.004, 0.01, GLASS)
            w = b - a
            pane(G, [(a + w * 0.3, 1.36), (a + w * 0.42, 1.36), (a + w * 0.66, 1.8), (a + w * 0.54, 1.8)], s, 0.012, 0.006, SHINE)
        pane(P, [(0.24, 1.31), (0.262, 1.31), (0.262, 1.85), (0.24, 1.85)], s, 0.012, 0.012, PAINT)   # il deflettore
    f = lambda y: 0.7 - 0.085 * (y - 1.19) / 0.8                                 # il piano del parabrezza
    def front(part, pts, off, th, c):
        slab(part, *[[(f(y) + o, y, z) for z, y in pts] for o in (off, off + th)], (1, 0, 0), c)
    def back(part, pts, off, th, c):
        slab(part, *[[(-HL + 0.03 * (y - 1.19) / 0.8 - o, y, z) for z, y in pts] for o in (off, off + th)], (-1, 0, 0), c)
    for s in (-1, 1):
        a, b = (0.03, 0.71) if s > 0 else (-0.71, -0.03)
        q = poly_cut(a, b, 1.3, 1.85, 0.045)
        front(P, inset(q, -0.022), 0.0, 0.012, BLACK)
        front(G, q, 0.01, 0.012, GLASS)
        front(G, [(a + 0.2, 1.36), (a + 0.3, 1.36), (a + 0.48, 1.8), (a + 0.38, 1.8)], 0.02, 0.006, SHINE)
        line(P, [(f(1.9) + 0.03, 1.88, s * 0.22), (f(1.6) + 0.035, 1.62, s * 0.36)], 0.009, BLACK, 4, **n_)      # i tergicristalli, appesi in alto
        tube(P, (f(1.75) + 0.034, 1.8, s * 0.3), (f(1.5) + 0.036, 1.44, s * 0.4), 0.012, BLACK, 4, **n_)
        # dietro: due finestrini, i fanali, le cerniere
        q = poly_cut(*((0.06, 0.66) if s > 0 else (-0.66, -0.06)), 1.42, 1.82, 0.05)
        back(P, inset(q, -0.022), 0.0, 0.012, BLACK)
        back(G, q, 0.01, 0.012, GLASS)
        gbox(P, -HL - 0.035, -HL + 0.01, 0.87, 1.03, s * 0.75 - 0.055, s * 0.75 + 0.055, (0.8, 0.08, 0.05), **n_)
        gbox(P, -HL - 0.035, -HL + 0.01, 0.76, 0.85, s * 0.75 - 0.055, s * 0.75 + 0.055, (0.95, 0.55, 0.12), **n_)
        for y in (0.7, 1.08):
            gbox(P, -HL - 0.025, -HL + 0.01, y, y + 0.05, s * 0.52 - 0.08, s * 0.52 + 0.08, DARKP, **n_)
        # la fascia blu, che gira sui parafanghi; le fughe delle porte, cerniere e maniglie
        B = 0.008
        for a, b, y0, y1 in ((-HL + 0.03, 0.76, 0.94, 1.1), (0.76, 1.84, 0.94, 1.045)):
            gbox(P, a, b, y0, y1, s * HW - 0.01, s * HW + B, BLUE, **n_)
            gbox(P, a, b, y0 - 0.022, y0, s * HW - 0.01, s * HW + B * 0.8, WHITE, **n_)
        for x, y0, y1 in ((0.66, 0.56, 1.19), (-0.3, 0.56, 1.19), (-0.74, 0.96, 1.19)):
            gbox(P, x - 0.007, x + 0.007, y0, y1, s * HW - 0.01, s * HW + 0.013, (0.35, 0.33, 0.22), **n_)
        gbox(P, -0.72, 0.66, 0.555, 0.567, s * HW - 0.01, s * HW + 0.013, (0.35, 0.33, 0.22), **n_)
        for x in (0.68, -0.28):
            for y in (0.68, 1.12):
                gbox(P, x - 0.045, x + 0.045, y, y + 0.045, s * HW - 0.01, s * HW + 0.022, DARKP, **n_)
        for x in (-0.18, -0.62):
            tube(P, (x - 0.06, 1.145, s * (HW + 0.025)), (x + 0.06, 1.145, s * (HW + 0.025)), 0.013, STEEL, 5, **n_)
        # la pedana, lo specchietto sul braccio
        gbox(P, -0.7, 0.66, 0.42, 0.455, s * (HW + 0.03) - 0.055, s * (HW + 0.03) + 0.055, BLACK, **n_)
        for x in (-0.5, 0.46):
            tube(P, (x, 0.43, s * 0.6), (x, 0.43, s * (HW + 0.02)), 0.02, BLACK, 4, **n_)
        line(P, [(0.66, 1.3, s * 0.82), (0.68, 1.42, s * 0.97), (0.68, 1.5, s * 1.0)], 0.011, STEEL, 4, **n_)
        loft(P, [[(x, y, s * 1.0 + z) for z, y in poly_cut(-0.055, 0.055, 1.47, 1.65, 0.02)] for x in (0.66, 0.7)], BLACK, **n_)
        loft(P, [[(x, y, s * 1.0 + z) for z, y in poly_cut(-0.043, 0.043, 1.485, 1.635, 0.015)] for x in (0.652, 0.662)], (0.55, 0.6, 0.64), **n_)
    # la ruota di scorta sul portellone, la targa
    def flat(q, to, frm, c):
        """una faccia sola, che guarda da frm verso to"""
        u, v = [q[1][i] - q[0][i] for i in range(3)], [q[2][i] - q[0][i] for i in range(3)]
        m = (u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0])
        ok = sum(m[i] * (to[i] - frm[i]) for i in range(3)) > 0
        P._add([(x, -z, y) for x, y, z in q], [(0, 1, 2, 3) if ok else (3, 2, 1, 0)], c, **n_)
    def wheel(c, s, axis, w, out):
        """ruota con centro c, larga w; il cerchio sta dal lato s; axis 'z' o 'x'"""
        at = (lambda t, u, v: (c[0] + u, c[1] + v, c[2] + s * t)) if axis == 'z' else (lambda t, u, v: (c[0] + s * t, c[1] + v, c[2] + u))
        n = 12
        rr = lambda t, q: [at(t, q * math.cos(TAU * i / n), q * math.sin(TAU * i / n)) for i in range(n)]
        loft(P, [rr(-w / 2, 0.1), rr(-w * 0.4, 0.362), rr(w * 0.4, 0.362), rr(w / 2, 0.33), rr(w / 2, 0.235)], TYRE, caps=False, **n_)
        for i in range(n):                                                        # i tasselli, sfalsati
            a = TAU * (i + 0.5) / n
            t0, t1 = (-0.42, 0.2) if i % 2 else (-0.2, 0.42)
            p = lambda t, k, rad: at(t * w, rad * math.cos(a + k), rad * math.sin(a + k))
            loft(P, [[p(t0, -0.13, 0.35), p(t1, -0.13, 0.35), p(t1, 0.13, 0.35), p(t0, 0.13, 0.35)],
                     [p(t0, -0.1, R), p(t1, -0.1, R), p(t1, 0.1, R), p(t0, 0.1, R)]], TYRE_L, caps=False, **n_)
            q = [p(t0, -0.1, R), p(t1, -0.1, R), p(t1, 0.1, R), p(t0, 0.1, R)]
            flat(q, at(0, math.cos(a), math.sin(a)), c, TYRE_L)
        loft(P, [rr(w / 2 - 0.005, 0.245), rr(w / 2 + 0.012, 0.22), rr(w / 2 - 0.04, 0.19), rr(w / 2 - 0.04, 0.06)], out, caps=False, **n_)
        for i in range(6):
            a = TAU * i / 6
            q = [at(w / 2 - 0.034, 0.14 * math.cos(a) + 0.03 * u, 0.14 * math.sin(a) + 0.03 * v) for u, v in ((-1, 0), (0, -1), (1, 0), (0, 1))]
            flat(q, at(1, 0, 0), c, BLACK)
        tube(P, at(w / 2 - 0.05, 0, 0), at(w / 2 + 0.02, 0, 0), 0.075, GREY, 6, 0.055, **n_)
    for x in (-1.25, 1.25):
        for s in (-1, 1):
            wheel((x, R, s * 0.82), s, 'z', 0.24, shade(PAINT, 0.85))
    wheel((-HL - 0.12, 1.0, 0), -1, 'x', 0.2, STEEL)
    gbox(P, -HL - 0.02, -HL + 0.01, 0.6, 0.72, -0.62, -0.34, WHITE, **n_)
    # paraurti di ferro nero, ganci, il gancio di traino
    loft(P, [[(HL + a, y, z) for a, y in ((0.0, 0.46), (0.1, 0.46), (0.12, 0.49), (0.12, 0.58), (0.1, 0.61), (0.0, 0.61))] for z in (-HW - 0.02, HW + 0.02)], BLACK, **n_)
    for s in (-1, 1):
        ring(P, (HL + 0.13, 0.54, s * 0.42), 0.035, 0.013, STEEL, 'y', n=4, seg=4, a0=-math.pi / 2, a1=math.pi / 2, **n_)
        gbox(P, -HL - 0.1, -HL, 0.45, 0.58, s * 0.62 - 0.2, s * 0.62 + 0.2, BLACK, **n_)
    gbox(P, -HL - 0.05, -HL + 0.02, 0.46, 0.57, -0.45, 0.45, BLACK, **n_)
    tube(P, (-HL - 0.16, 0.45, 0), (-HL - 0.16, 0.55, 0), 0.04, STEEL, 7, **n_)
    tube(P, (-HL - 0.16, 0.48, 0), (-HL, 0.48, 0), 0.028, STEEL, 5, **n_)
    # la barra dei lampeggianti: base, altoparlante a tromba in mezzo; le due cupole sono pezzi a parte
    gbox(P, -0.3, -0.1, 2.035, 2.075, -0.55, 0.55, BLACK, **n_)
    for z in (-0.5, 0.5):
        gbox(P, -0.42, 0.02, 2.0, 2.045, z - 0.03, z + 0.03, STEEL, **n_)
    tube(P, (-0.27, 2.13, 0), (-0.17, 2.13, 0), 0.04, (0.75, 0.75, 0.72), 8, **n_)
    tube(P, (-0.17, 2.13, 0), (-0.09, 2.13, 0), 0.045, (0.75, 0.75, 0.72), 9, 0.075, **n_)
    tube(P, (-0.09, 2.13, 0), (-0.085, 2.13, 0), 0.06, BLACK, 9, **n_)
    for name, z in (('A', -0.3), ('B', 0.3)):
        tube(P, (-0.2, 2.07, z), (-0.2, 2.095, z), 0.15, STEEL, 8, 0.14, **n_)
        L = fk.Part(8212)
        n = 12
        loft(L, [[(-0.2 + q * 1.1 * math.cos(TAU * i / n), y, z + q * math.sin(TAU * i / n)) for i in range(n)] for y, q in ((2.09, 0.135), (2.15, 0.13), (2.19, 0.105), (2.21, 0.055))], (0.3, 0.5, 1.0), **n_)
        hold = fk.empty('pezzo_lamp' + name, (0, 0, 0), r, col)
        L.make('luce_lamp' + name, hold, col)
    # l'antenna della radio, un po' piegata
    gcyl(P, -1.6, -0.7, 1.98, 2.06, 0.03, BLACK, seg=6, **n_)
    line(P, [(-1.6, 2.02, -0.7), (-1.61, 2.5, -0.7), (-1.66, 2.91, -0.7)], 0.009, BLACK, 4, **n_)
    P.make('fuoristrada', r, col)
    G.make('luce_vetri', r, col)


ASSETS = {'bicicletta': bicicletta, 'fuoristrada-milizia': fuoristrada}


def run(base, only=None):
    import vk
    return vk.run_assets(ASSETS, base, only)
