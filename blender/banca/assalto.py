# L'assalto alla banca (docs/colpo-banca.md, «Il rumoroso rifatto»): lo scudo antisommossa che si spacca, la
# mitragliatrice e la visiera del tank, i blocchi stradali e la striscia chiodata. Le due guardie sono in blender/gente.
# Coordinate del gioco (x avanti, y su, z); in mano si guarda −z, i blocchi stanno di traverso: larghi lungo z, si
# arriva da ±x. Nessun marchio: al massimo «МИЛИЦИЯ». Si lancia: assalto.run(cartella blender/, [id...]).
import math, os, random, sys, builtins
import bmesh
from mathutils import Matrix
import sputnik as S
from arredo import tube, line, ring, n_, TAU
from bottino import ball
from arsenale import G, gempty, tagged
from strutture import loft, shade
fk = builtins.fk
gbox, gcol = S.gbox, S.gcol

STEEL, STEEL_L, STEEL_D = (0.5, 0.52, 0.55), (0.68, 0.7, 0.72), (0.27, 0.29, 0.32)
BLACK, RUBBER = (0.07, 0.07, 0.08), (0.1, 0.1, 0.11)
WHITE, RED, BRASS = (0.9, 0.89, 0.85), (0.75, 0.13, 0.1), (0.78, 0.6, 0.25)
SAND, SAND_D, BLUE, CANVAS = (0.85, 0.8, 0.5), (0.62, 0.58, 0.36), (0.15, 0.25, 0.6), (0.36, 0.38, 0.27)
WOOD, WOOD_L = (0.56, 0.4, 0.24), (0.76, 0.6, 0.38)


def liscia(ob, gradi=35):
    """sfuma le curve e lascia vivi gli spigoli"""
    ob.data.polygons.foreach_set('use_smooth', [True] * len(ob.data.polygons))
    ob.data.set_sharp_from_angle(angle=math.radians(gradi))


def luce(P, name, pivot, r, col):
    """come `tagged`, ma il pezzo è luminoso (strato glow)"""
    ob = tagged(P, name, pivot, r, col)
    ob.name = 'luce_' + name
    return ob


# ============================================================ scudo: alto 1,15, largo 0,62, curvo; l'impugnatura è l'origine
W, Y0, Y1, TH, RC = 0.31, -0.6, 0.55, 0.012, 0.5
WIN = (0.19, 0.2, 0.37)                       # finestrella: mezza larghezza, da y, a y
PAINT, PAINT_D = (0.25, 0.3, 0.45), (0.15, 0.18, 0.27)


def pelle(u, y, off=0.0):
    """punto della lastra: u di lato, off verso fuori (−z)"""
    return (u, y, -0.085 + RC - math.sqrt(RC * RC - u * u) - off)


def orlo(u, y0=Y0, y1=Y1, rag=0.07):
    """gli spigoli tondi: di quanto rientrano sopra e sotto a quella distanza dal centro"""
    d = max(0.0, abs(u) - (W - rag))
    k = rag - math.sqrt(max(0.0, rag * rag - d * d))
    return y0 + k, y1 - k


def lastra(P, vetro, sopra=None):
    """la lastra a colonne; `sopra`: funzione di u, dove finisce il pezzo rimasto"""
    us = [-W, -W + 0.02, -W + 0.07, -WIN[0], -0.1, 0.0, 0.1, WIN[0], W - 0.07, W - 0.02, W]
    for u0, u1 in zip(us, us[1:]):
        lo0, hi0 = orlo(u0)
        lo1, hi1 = orlo(u1)
        if sopra:
            hi0, hi1 = min(hi0, sopra(u0)), min(hi1, sopra(u1))
        win = abs(u0 + u1) / 2 < WIN[0]
        for part, a, b, c in ((P, -9, WIN[1], PAINT), (vetro if win else P, WIN[1], WIN[2], (0.62, 0.75, 0.8) if win else PAINT), (P, WIN[2], 9, PAINT)):
            q = [(u0, max(lo0, a)), (u1, max(lo1, a)), (u1, min(hi1, b)), (u0, min(hi0, b))]
            if q[3][1] - q[0][1] < 1e-3 and q[2][1] - q[1][1] < 1e-3:
                continue
            q[3] = (u0, max(q[3][1], q[0][1]))
            q[2] = (u1, max(q[2][1], q[1][1]))
            loft(part, [[pelle(u, y, o) for u, y in q] for o in (0.0, TH)], c, **n_)


def nastro(P, pts, w, c, off=TH, t=0.004):
    """una striscia sottile che segue la lastra (bordi, crepe): pts in (u, y)"""
    for (u0, y0), (u1, y1) in zip(pts, pts[1:]):
        d = math.hypot(u1 - u0, y1 - y0) or 1
        nx, ny = -(y1 - y0) / d * w / 2, (u1 - u0) / d * w / 2
        f = lambda u, y, o: pelle(max(-W - 0.004, min(W + 0.004, u)), y, o)
        q = [(u0 - nx, y0 - ny), (u1 - nx, y1 - ny), (u1 + nx, y1 + ny), (u0 + nx, y0 + ny)]
        loft(P, [[f(u, y, o) for u, y in q] for o in (off - 0.001, off + t)], c, **n_)


def scritta(r, col, y, size):
    ob = S.text('scritta', 'МИЛИЦИЯ', size, r, col, WHITE, Matrix.Translation((0, y, 0)) @ Matrix.Rotation(math.pi, 4, 'Y'), extrude=0.0015)
    for v in ob.data.vertices:       # le lettere si piegano sulla lastra
        x, z = v.co.x, -v.co.y
        v.co.y = -(pelle(x, 0, TH + 0.002)[2] + z)


def manico(P, tutto=True):
    """dietro: la barra imbottita nell'origine, le due staffe, il cuscino e la cinghia dell'avambraccio"""
    tube(P, (0, -0.075, 0), (0, 0.075, 0), 0.017, RUBBER, 8, **n_)
    for y in (-0.085, 0.085):
        tube(P, (0, y, 0.006), (0, y, -0.086), 0.011, STEEL, 6, **n_)
        gbox(P, -0.035, 0.035, y - 0.022, y + 0.022, -0.088, -0.08, STEEL, **n_)
    if tutto:
        us = (0.09, 0.14, 0.19, 0.24)
        loft(P, [[pelle(u, y, o) for o, y in ((0.0, -0.09), (-0.03, -0.08), (-0.03, 0.04), (0.0, 0.05))] for u in us], RUBBER, **n_)
        line(P, [(0.1, -0.02, -0.06), (0.11, -0.02, 0.045), (0.2, -0.02, 0.06), (0.235, -0.02, -0.02)], 0.012, (0.2, 0.16, 0.11), 5, **n_)


def crepe(P, dal, seme, n=7, lung=0.2, sotto=-9.0, su=9.0):
    """una stella di crepe chiare attorno al colpo, col buco scuro in mezzo; davanti e dietro"""
    rnd = random.Random(seme)
    u, y = dal
    for i in range(n):
        a = TAU * (i + rnd.random() * 0.6) / n
        pts, q, l = [(u, y)], (u, y), lung * (0.5 + 0.7 * rnd.random())
        for _ in range(3):
            a += rnd.uniform(-0.5, 0.5)
            q = (q[0] + math.cos(a) * l / 3, q[1] + math.sin(a) * l / 3)
            if abs(q[0]) > W - 0.02 or not max(Y0 + 0.03, sotto) < q[1] < min(Y1 - 0.03, su):
                break
            pts.append(q)
        for k, (p0, p1) in enumerate(zip(pts, pts[1:])):
            nastro(P, [p0, p1], 0.0075 - 0.002 * k, (0.82, 0.85, 0.87), t=0.0015)
            nastro(P, [p0, p1], 0.005, (0.7, 0.73, 0.76), off=-0.002, t=0.0015)
    c = pelle(u, y, TH + 0.001)
    tube(P, c, (c[0], c[1], c[2] - 0.003), 0.019, STEEL_L, 7, **n_)
    tube(P, c, (c[0], c[1], c[2] - 0.0045), 0.011, BLACK, 6, **n_)


def scudo_intero(var='intero', x=0.0):
    r, col = fk.root('scudo-antisommossa-' + var, x)
    P, V = fk.Part(8400), fk.Part(8401)
    lastra(P, V)
    # bordo di gomma, cornice della finestrella, due nervature e la fascia bianca
    us = [-W, -W + 0.02, -W + 0.07, -0.1, 0.0, 0.1, W - 0.07, W - 0.02, W]
    giro = [(u, orlo(u)[1]) for u in us] + [(u, orlo(u)[0]) for u in reversed(us)]
    nastro(P, giro + giro[:1], 0.026, BLACK, off=-0.004, t=TH + 0.009)
    a, b, c = WIN
    for y in (b, c):
        nastro(P, [(-a - 0.012, y), (-0.1, y), (0, y), (0.1, y), (a + 0.012, y)], 0.024, PAINT_D, off=-0.003, t=TH + 0.007)
    for u in (-a, a):
        nastro(P, [(u, b), (u, c)], 0.024, PAINT_D, off=-0.003, t=TH + 0.007)
        for y in (b, c):
            p = pelle(u, y, TH + 0.004)
            tube(P, p, (p[0], p[1], p[2] - 0.004), 0.007, STEEL_L, 6, **n_)
    for u in (-0.24, 0.24):
        nastro(P, [(u, -0.5), (u, 0.12)], 0.022, PAINT_D, t=0.008)
    nastro(P, [(-0.2, -0.3), (-0.1, -0.3), (0, -0.3), (0.1, -0.3), (0.2, -0.3)], 0.02, WHITE, t=0.002)
    manico(P)
    if var == 'crepato':
        crepe(P, (0.07, 0.29), 5, 8, 0.24)
        crepe(P, (-0.13, 0.05), 11, 7, 0.24)
        crepe(P, (0.15, -0.38), 23, 7, 0.24)
        for i, (u, y) in enumerate(((-0.05, 0.44), (-0.22, -0.2), (0.02, -0.47), (0.2, 0.1))):  # colpi fermati
            p = pelle(u, y, TH)
            tube(P, p, (p[0], p[1], p[2] - 0.004), 0.016, STEEL_L if i % 2 else BLACK, 6, **n_)
    liscia(P.make('scudo', r, col))
    liscia(V.make('vetro_finestrella', r, col))
    scritta(r, col, -0.2, 0.085)
    gempty('punto_impugnatura', (0, 0, 0), r, col)


def taglio(u):
    """dove si è spaccato: in diagonale, a denti"""
    denti = {-W: 0.0, -W + 0.02: 0.03, -W + 0.07: -0.02, -WIN[0]: 0.09, -0.1: 0.045, 0.0: 0.15, 0.1: 0.1, WIN[0]: 0.24, W - 0.07: 0.17, W - 0.02: 0.3, W: 0.27}
    return denti[min(denti, key=lambda k: abs(k - u))]


def scudo_rotto():
    """resta la metà di sotto, col bordo frastagliato e l'impugnatura"""
    r, col = fk.root('scudo-antisommossa-rotto', 2.0)
    P, V = fk.Part(8402), fk.Part(8403)
    lastra(P, V, taglio)
    us = [-W, -W + 0.02, -W + 0.07, -0.1, 0.0, 0.1, W - 0.07, W - 0.02, W]
    nastro(P, [(-W, taglio(-W))] + [(u, orlo(u)[0]) for u in us] + [(W, taglio(W))], 0.026, BLACK, off=-0.004, t=TH + 0.009)
    cut = [-W, -W + 0.02, -W + 0.07, -WIN[0], -0.1, 0.0, 0.1, WIN[0], W - 0.07, W - 0.02, W]
    nastro(P, [(u, taglio(u) - 0.004) for u in cut], 0.012, STEEL_L, off=-0.001, t=TH + 0.002)  # il metallo vivo
    for u in (-0.24, 0.24):
        nastro(P, [(u, -0.5), (u, 0.0)], 0.022, PAINT_D, t=0.008)
    nastro(P, [(-0.2, -0.3), (-0.1, -0.3), (0, -0.3), (0.1, -0.3), (0.2, -0.3)], 0.02, WHITE, t=0.002)
    crepe(P, (0.13, -0.05), 11, 6, 0.17, su=0.06)
    crepe(P, (-0.12, -0.42), 23, 7, 0.22)
    manico(P, False)
    liscia(P.make('scudo', r, col))
    liscia(V.make('vetro_finestrella', r, col))
    scritta(r, col, -0.2, 0.085)
    gempty('punto_impugnatura', (0, 0, 0), r, col)


def scudo_scheggia():
    """un coccio dello scudo, centrato nell'origine: vola via quando si spacca"""
    r, col = fk.root('scudo-antisommossa-scheggia', 3.0)
    P = fk.Part(8404)
    q = [(-0.13, -0.05), (-0.03, -0.1), (0.05, -0.06), (0.14, -0.08), (0.09, 0.02), (0.11, 0.1), (0.0, 0.06), (-0.06, 0.11), (-0.08, 0.02)]
    f = lambda k, o: [(x * k, y * k, 1.2 * x * x - 0.01 - o) for x, y in q]
    loft(P, [f(1.0, 0), f(1.0, TH)], STEEL_L, **n_)
    loft(P, [f(0.93, TH - 0.001), f(0.9, TH + 0.002)], PAINT, **n_)
    loft(P, [f(0.93, 0.001), f(0.9, -0.002)], PAINT_D, **n_)
    P.make('scheggia', r, col)


def scudo():
    scudo_intero('intero', 0.0)
    scudo_intero('crepato', 1.0)
    scudo_rotto()
    scudo_scheggia()


# ============================================================ le cose del tank
def mitragliatrice():
    """la mitragliatrice a sei canne: impugnatura dietro nell'origine, maniglia sopra per l'altra mano, canne verso −z"""
    r, col = fk.root('mitragliatrice-tank')
    P = fk.Part(8410)
    g = G(P, small=True)
    D, M, L = (0.15, 0.16, 0.17), (0.25, 0.27, 0.28), (0.4, 0.42, 0.44)
    Y = 0.045
    # impugnatura, grilletto, il telaio che la porta alla cassa
    g.cbox(0, -0.02, 0.008, 0.034, 0.13, 0.044, RUBBER, rot=(-0.22, 0, 0))
    g.cbox(0, 0.012, -0.034, 0.008, 0.034, 0.008, L, rot=(0.3, 0, 0))
    line(P, [(0, 0.03, -0.075), (0, -0.03, -0.07), (0, -0.05, -0.025)], 0.005, D, 5, **n_)
    g.box(-0.03, 0.03, Y + 0.0, Y + 0.05, -0.1, 0.06, M)
    # la cassa del motore, tonda, con le alette; la cassa quadrata dell'alimentazione
    g.tube((0, Y, 0.0), (0, Y, -0.05), 0.07, D, 12, r1=0.088)
    g.tube((0, Y, -0.05), (0, Y, -0.2), 0.088, M, 12)
    for i in range(4):
        g.tube((0, Y, -0.07 - i * 0.032), (0, Y, -0.083 - i * 0.032), 0.094, D, 12)
    g.tube((0, Y, -0.2), (0, Y, -0.235), 0.096, L, 12)
    g.box(-0.075, 0.075, Y - 0.115, Y - 0.03, -0.2, -0.07, D)
    # il nastro dei colpi, che gira a sinistra e va verso il serbatoio
    pts = [(-0.075, Y - 0.075, -0.135), (-0.14, Y - 0.085, -0.13), (-0.19, Y - 0.13, -0.11), (-0.205, Y - 0.2, -0.07), (-0.19, Y - 0.26, -0.02)]
    for (x0, y0, z0), (x1, y1, z1) in zip(pts, pts[1:]):
        a = math.atan2(y1 - y0, x1 - x0)
        for k in (0.25, 0.75):
            x, y, z = x0 + (x1 - x0) * k, y0 + (y1 - y0) * k, z0 + (z1 - z0) * k
            g.cbox(x, y, z, 0.028, 0.012, 0.085, BRASS if k < 0.5 else (0.62, 0.45, 0.18), rot=(0, 0, a))
    # la maniglia per la sinistra, di traverso sopra; la tacca rossa
    for z in (-0.17, -0.06):
        g.tube((0, Y + 0.08, z), (0, Y + 0.16, z), 0.011, D, 6)
    g.tube((0, Y + 0.165, -0.185), (0, Y + 0.165, -0.045), 0.019, RUBBER, 8)
    g.box(0.085, 0.097, Y - 0.02, Y + 0.02, -0.19, -0.13, RED)
    # le due aste che reggono l'anello davanti
    for s in (-1, 1):
        g.tube((s * 0.088, Y, -0.2), (s * 0.088, Y, -0.56), 0.008, D, 5)
    ring(P, (0, Y, -0.56), 0.086, 0.01, D, 'z', n=14, seg=4, **n_)
    P.make('corpo', r, col)
    C = fk.Part(8411)
    c = G(C, small=True)
    c.tube((0, Y, -0.23), (0, Y, -0.77), 0.016, D, 6)
    for i in range(6):
        a = TAU * i / 6
        x, y = 0.05 * math.cos(a), Y + 0.05 * math.sin(a)
        c.tube((x, y, -0.23), (x, y, -0.84), 0.0145, L if i % 2 else M, 7)
        c.tube((x, y, -0.84), (x, y, -0.8405), 0.009, BLACK, 6)
    for z, h in ((-0.27, 0.03), (-0.5, 0.018), (-0.74, 0.03)):
        c.tube((0, Y, z), (0, Y, z - h), 0.07, D, 12)
    tagged(C, 'canne', (0, Y, -0.5), r, col)
    gempty('punto_bocca', (0, Y, -0.845), r, col)
    gempty('punto_finestra', (0.08, Y - 0.07, -0.13), r, col)
    gempty('punto_mano', (0, Y + 0.165, -0.115), r, col)


def visiera_tank():
    """la piastra del viso, da appendere alla testa del tank: l'origine è il perno della testa (il collo)"""
    sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'gente'))
    from corpo import Body, NECK
    B = Body('visiera', {'mascella': 2.0})         # la stessa mascella di guardia-banca-tank
    rad = math.radians
    r, col = fk.root('visiera-tank')
    P, L = fk.Part(8420), fk.Part(8421)

    def h(a, e, o):
        x, y, z = B.H(rad(a), rad(e), o)
        return (x, z - NECK, -y)

    def piastra(part, a0, a1, e0, e1, o0, o1, c, n):
        """una lastra che segue la testa, chiusa sui bordi"""
        es = [e0 + (e1 - e0) * i / 4 for i in range(5)]
        loft(part, [[h(a, e, o1) for e in es] + [h(a, e, o0) for e in reversed(es)] for a in [a0 + (a1 - a0) * i / n for i in range(n + 1)]], c, mottle=0, dirt=False)
    V, VL, VD = (0.25, 0.27, 0.23), (0.35, 0.37, 0.31), (0.12, 0.13, 0.12)
    piastra(P, -72, 72, -50, 0, 0.072, 0.09, V, 14)              # sotto la feritoia
    piastra(P, -72, 72, 15, 34, 0.072, 0.09, V, 14)              # la fronte
    for s in (-1, 1):
        piastra(P, *sorted((s * 50, s * 72)), 0, 15, 0.072, 0.09, V, 3)
        for e in (-36, -10, 25):
            x, y, z = h(s * 64, e, 0.092)
            ball(P, x, y, z, 0.009, 0.009, 0.009, STEEL, 6, 4)
        for i in range(4):                                       # i fori per respirare
            x, y, z = h(s * (12 + i * 7), -28, 0.09)
            ball(P, x, y, z, 0.008, 0.013, 0.008, BLACK, 6, 4)
    piastra(P, -52, 52, 12.5, 19, 0.088, 0.1, VL, 10)            # i labbri della feritoia
    piastra(P, -52, 52, -4, 2, 0.088, 0.1, VL, 10)
    piastra(P, -7, 7, -48, -8, 0.088, 0.1, VL, 2)
    liscia(P.make('visiera', r, col))
    piastra(L, -51, 51, 0, 15, 0.074, 0.08, (0.09, 0.11, 0.13), 10)
    piastra(L, -40, -31, 3, 12, 0.079, 0.082, (0.4, 0.5, 0.55), 2)
    L.make('feritoia', r, col)


# ============================================================ la strada della fuga
def gira(P):
    """il pezzo scritto col davanti a +x si mette di traverso: davanti a +z"""
    bmesh.ops.transform(P.bm, matrix=Matrix.Rotation(-math.pi / 2, 4, 'Z'), verts=P.bm.verts)


def bande(P, x0, x1, y0, y1, z, s, passo=0.3, t=0.02):
    """asse a strisce bianche e rosse oblique, lungo x; s: il lato che si guarda"""
    n = max(2, round((x1 - x0) / passo))
    gbox(P, x0, x1, y0, y1, *sorted((z, z + s * t)), WHITE, **n_)
    w = (x1 - x0) / n
    sk = min(0.12, w * 0.4)
    for i in range(n):
        a = x0 + i * w
        q = [(a, y0), (a + w / 2, y0), (min(x1, a + w / 2 + sk), y1), (a + sk, y1)]
        loft(P, [[(x, y, z + s * o) for x, y in q] for o in (t * 0.5, t + 0.004)], RED, **n_)


def blocco_pesante():
    """il camion della milizia messo di traverso: 7 m lungo z, il muso a +z, le lamiere fino a terra sui fianchi"""
    r, col = fk.root('blocco-pesante')
    P, GL = fk.Part(8430), fk.Part(8431)
    m_ = dict(mottle=0.025, dirt=False)
    HW, R = 1.15, 0.5
    gbox(P, -3.4, 3.2, 0.62, 0.82, -0.45, 0.45, BLACK, **n_)
    for x in (2.45, -1.35, -2.55):
        tube(P, (x, R, -0.9), (x, R, 0.9), 0.09, STEEL_D, 6, **n_)
        for s in (-1, 1):
            z = s * 0.96
            tube(P, (x, R, z - 0.17), (x, R, z + 0.17), R, RUBBER, 14, **n_)
            tube(P, (x, R, z + s * 0.165), (x, R, z + s * 0.18), 0.3, SAND_D, 10, 0.27, **n_)
            tube(P, (x, R, z + s * 0.175), (x, R, z + s * 0.23), 0.12, STEEL_D, 8, 0.09, **n_)
    # il cassone di lamiera con le coste, il telone sulle centine
    gbox(P, -3.5, 0.95, 0.95, 1.12, -HW, HW, SAND_D, **m_)
    gbox(P, -3.5, 0.95, 1.12, 1.68, -HW, HW, SAND, **m_)
    arco = lambda x, k: [(x, y, z * k) for z, y in ((-1.13, 1.66), (-1.13, 2.45), (-1.0, 2.72), (-0.6, 2.88), (0, 2.93), (0.6, 2.88), (1.0, 2.72), (1.13, 2.45), (1.13, 1.66))]
    xs = [-3.46 + i * 4.36 / 5 for i in range(6)]
    for a, b in zip(xs, xs[1:]):       # il telone cala un po' fra una centina e l'altra
        mid = [(x, y - (0.05 if y > 2.5 else 0), z * 0.985) for x, y, z in arco((a + b) / 2, 1)]
        loft(P, [arco(a, 1), mid, arco(b, 1)], CANVAS, mottle=0.04, dirt=False)
        line(P, [(x, y + 0.004, z * 1.006) for x, y, z in arco(a, 1)], 0.022, shade(CANVAS, 0.75), 4, **n_)
    line(P, [(x, y + 0.004, z * 1.006) for x, y, z in arco(xs[-1], 1)], 0.022, shade(CANVAS, 0.75), 4, **n_)
    for s in (-1, 1):
        for x in (-3.44, -2.6, 0.03, 0.89):   # in mezzo c'è la scritta
            gbox(P, x - 0.03, x + 0.03, 1.12, 1.7, *sorted((s * HW, s * (HW + 0.035))), SAND_D, **n_)
        gbox(P, -3.5, 0.95, 1.64, 1.71, *sorted((s * (HW - 0.02), s * (HW + 0.03))), SAND_D, **n_)
        gbox(P, -3.5, 0.95, 1.13, 1.2, *sorted((s * HW, s * (HW + 0.012))), BLUE, **n_)
        # le lamiere saldate a coprire le ruote dietro, con l'asse a strisce
        gbox(P, -3.3, 0.8, 0.12, 0.98, *sorted((s * (HW + 0.02), s * (HW + 0.045))), STEEL_D, **n_)
        for x in (-3.3, -1.95, -0.6, 0.76):
            gbox(P, x, x + 0.05, 0.1, 1.0, *sorted((s * (HW + 0.03), s * (HW + 0.065))), STEEL, **n_)
        bande(P, -3.3, 0.8, 0.42, 0.72, s * (HW + 0.06), s, 0.42)
    # la cabina: porte, tetto tondo, parabrezza in due
    cab = lambda x, k: [(x, y, z * k) for z, y in ((-1.08, 0.75), (-1.1, 1.6), (-1.02, 2.28), (-0.85, 2.4), (0.85, 2.4), (1.02, 2.28), (1.1, 1.6), (1.08, 0.75))]
    loft(P, [cab(1.02, 1), [(x + (0.1 if y < 2 else 0), y, z) for x, y, z in cab(2.12, 1)], [(x + (0.22 if y < 2 else 0), y, z) for x, y, z in cab(2.15, 0.96)]], SAND, **m_)
    fz = lambda y: 2.37 - max(0, y - 1.6) * 0.32
    for s in (-1, 1):
        a, b = sorted((s * 0.05, s * 0.9))
        for part, d, k, c in ((P, 0.0, 0.03, BLACK), (GL, 0.012, 0.0, (0.05, 0.06, 0.08))):
            q = [(1.66 - k, a - k), (1.66 - k, b + k), (2.24 + k, b - 0.05 + k), (2.24 + k, a - k)]
            loft(part, [[(fz(y) + o, y, z) for y, z in q] for o in (d - 0.05, d + 0.012)], c, **n_)
        for part, d, k, c in ((P, 0.0, 0.03, BLACK), (GL, 0.01, 0.0, (0.05, 0.06, 0.08))):
            q = [(1.3 - k, 1.62 - k), (2.0 + k, 1.62 - k), (1.93 + k, 2.22 + k), (1.3 - k, 2.22 + k)]
            loft(part, [[(x, y, s * (1.1 - max(0, y - 1.6) * 0.118 + o)) for x, y in q] for o in (d - 0.04, d + 0.01)], c, **n_)
        gbox(P, 1.05, 2.18, 1.2, 1.4, *sorted((s * 1.08, s * 1.105)), BLUE, **n_)
        gbox(P, 1.05, 2.18, 1.165, 1.2, *sorted((s * 1.08, s * 1.103)), WHITE, **n_)
        for x in (1.2, 2.08):
            gbox(P, x - 0.008, x + 0.008, 0.85, 1.6, *sorted((s * 1.08, s * 1.112)), SAND_D, **n_)
        gbox(P, 1.28, 1.42, 1.47, 1.5, *sorted((s * 1.09, s * 1.14)), STEEL_D, **n_)
        gbox(P, 1.1, 2.0, 0.5, 0.56, *sorted((s * 0.8, s * 1.18)), BLACK, **n_)
        line(P, [(2.1, 1.7, s * 1.08), (2.2, 1.8, s * 1.27), (2.2, 2.1, s * 1.27)], 0.014, STEEL_D, 4, **n_)
        gbox(P, 2.18, 2.22, 1.8, 2.12, *sorted((s * 1.19, s * 1.35)), BLACK, **n_)
        # parafango squadrato, faro con la griglia
        fen = [(1.86, 0.72), (1.95, 1.0), (2.15, 1.14), (3.2, 1.14), (3.3, 1.0), (3.3, 0.78), (3.18, 0.78), (3.1, 0.98), (2.9, 1.06), (2.1, 1.05), (1.98, 0.72)]
        loft(P, [[(x, y, z) for x, y in fen] for z in sorted((s * 0.7, s * 1.13))], SAND_D, **m_)
        tube(P, (3.2, 1.28, s * 0.86), (3.33, 1.28, s * 0.86), 0.1, SAND, 9, 0.125, **n_)
        ball(GL, 3.33, 1.28, s * 0.86, 0.03, 0.1, 0.1, (0.95, 0.92, 0.75), 8, 4)
    cof = lambda x, y, w: [(x, 0.8, -w), (x, y - 0.12, -w), (x, y, -w + 0.16), (x, y + 0.03, 0), (x, y, w - 0.16), (x, y - 0.12, w), (x, 0.8, w)]
    loft(P, [cof(2.2, 1.6, 0.84), cof(2.9, 1.54, 0.74), cof(3.28, 1.46, 0.68), cof(3.34, 1.38, 0.64)], SAND, **m_)
    gbox(P, 3.33, 3.355, 0.86, 1.32, -0.52, 0.52, BLACK, **n_)
    for i in range(7):
        z = -0.48 + i * 0.16
        gbox(P, 3.34, 3.375, 0.86, 1.32, z - 0.022, z + 0.022, SAND, **n_)
    gbox(P, 3.32, 3.5, 0.5, 0.74, -1.15, 1.15, BLACK, **n_)      # il paraurti, coi ganci
    for s in (-1, 1):
        gbox(P, 3.48, 3.56, 0.56, 0.66, s * 0.6 - 0.05, s * 0.6 + 0.05, STEEL, **n_)
    gbox(P, 1.42, 1.62, 2.4, 2.46, -0.75, 0.75, BLACK, **n_)
    for Q in (P, GL):
        gira(Q)
    liscia(P.make('camion', r, col), 25)
    GL.make('vetri', r, col)
    for name, z in (('A', -0.5), ('B', 0.5)):                    # le cupole blu: pezzi luminosi, come il fuoristrada
        L = fk.Part(8432)
        n = 10
        loft(L, [[(1.52 + q * math.cos(TAU * i / n), y, z + q * math.sin(TAU * i / n)) for i in range(n)] for y, q in ((2.46, 0.15), (2.54, 0.145), (2.6, 0.11), (2.63, 0.05))], (0.3, 0.5, 1.0), **n_)
        gira(L)
        luce(L, 'lamp' + name, (-z, 2.46, 1.52), r, col)
    for s in (-1, 1):
        S.text(f'scritta{s}', 'МИЛИЦИЯ', 0.42, r, col, BLUE, Matrix.Translation((s * (HW + 0.004), 1.27, -1.28)) @ Matrix.Rotation(s * math.pi / 2, 4, 'Y'))
    gcol('col_cassone', -1.21, 1.21, 0, 2.9, -3.5, 0.95, r, col)
    gcol('col_cabina', -1.12, 1.12, 0, 2.42, 0.95, 2.35, r, col)
    gcol('col_muso', -1.15, 1.15, 0, 1.5, 2.35, 3.5, r, col)


def cavalletto(P, x, z, w, h=1.0, rot=None):
    """cavalletto di legno: due A e l'asse a strisce da tutti e due i lati"""
    Q = fk.Part(1) if rot else P
    for s in (-1, 1):
        for d in (-1, 1):
            tube(Q, (z + s * (w / 2 - 0.15), 0.0, -x + d * 0.3), (z + s * (w / 2 - 0.15), h, -x + d * 0.03), 0.035, WOOD, 4, **n_)
        gbox(Q, z + s * (w / 2 - 0.15) - 0.025, z + s * (w / 2 - 0.15) + 0.025, 0.3, 0.36, -x - 0.23, -x + 0.23, WOOD_L, **n_)
    for s in (-1, 1):
        bande(Q, z - w / 2, z + w / 2, h - 0.2, h + 0.02, -x + s * 0.06, s, 0.36)


def transenna(P, z, w=1.9, h=1.08, posa=None):
    """transenna di ferro; posa: matrice (gioco) per buttarla a terra"""
    f = lambda p: tuple(posa @ __import__('mathutils').Vector(p)) if posa else p
    T = lambda a, b, r_, c, seg=5: tube(P, f(a), f(b), r_, c, seg, **n_)
    a, b = z - w / 2, z + w / 2
    c = (0.72, 0.73, 0.72)
    for (p, q) in (((a, 0.05), (a, h)), ((a, h), (b, h)), ((b, h), (b, 0.05)), ((a, 0.22), (b, 0.22))):
        T((p[0], p[1], 0), (q[0], q[1], 0), 0.024, c, 6)
    n = 9
    for i in range(1, n):
        x = a + w * i / n
        T((x, 0.22, 0), (x, h, 0), 0.011, STEEL_L, 4)
    for x in (a + 0.12, b - 0.12):
        T((x, 0.03, -0.3), (x, 0.03, 0.3), 0.022, STEEL_D, 5)
        T((x, 0.03, 0), (x, 0.24, 0), 0.022, STEEL_D, 5)
    if not posa:
        for s in (-1, 1):
            bande(P, a + 0.35, b - 0.35, 0.66, 0.86, s * 0.012, s, 0.3, 0.012)


def blocco_leggero():
    """due transenne ai lati e il cavalletto in mezzo, largo 5,6 m: la macchina ci passa attraverso"""
    r, col = fk.root('blocco-leggero')
    P = fk.Part(8440)
    transenna(P, -1.82)
    transenna(P, 1.82)
    cavalletto(P, 0, 0, 1.6)
    # la lanterna rossa sul cavalletto
    tube(P, (0, 1.02, 0), (0, 1.06, 0), 0.05, BLACK, 8, **n_)
    tube(P, (0, 1.17, 0), (0, 1.2, 0), 0.055, BLACK, 8, 0.03, **n_)
    gira(P)
    P.make('transenne', r, col)
    L = fk.Part(8441)
    tube(L, (0, 1.06, 0), (0, 1.17, 0), 0.042, (1.0, 0.25, 0.12), 8, **n_)
    L.make('luce_lanterna', r, col)
    gcol('col_blocco', -0.32, 0.32, 0, 1.08, -2.8, 2.8, r, col)


def blocco_leggero_rotto():
    """quello che resta dopo: transenne piegate a terra, assi spezzate; niente da urtare"""
    r, col = fk.root('blocco-leggero-rotto', 3.0)
    P = fk.Part(8442)
    rnd = random.Random(4)
    for x, z, yaw, tilt in ((-1.75, -0.5, 0.35, 1.5), (1.9, 0.35, -0.5, -1.52)):
        transenna(P, 0, posa=Matrix.Translation((x, 0.06, z)) @ Matrix.Rotation(yaw, 4, 'Y') @ Matrix.Rotation(tilt, 4, 'X'))
    for i in range(7):                 # pezzi d'asse a strisce, coi capi scheggiati
        x, z, yaw, l = rnd.uniform(-1.5, 1.5), rnd.uniform(-0.8, 0.9), rnd.uniform(0, TAU), rnd.uniform(0.3, 0.7)
        M = Matrix.Translation((x, 0.03 + 0.025 * (i % 3), z)) @ Matrix.Rotation(yaw, 4, 'Y') @ Matrix.Rotation(rnd.uniform(-0.05, 0.05), 4, 'Z')
        den = [(-l / 2, -0.1), (l / 2 - 0.04, -0.1), (l / 2 + 0.05, -0.04), (l / 2 - 0.02, 0.0), (l / 2 + 0.03, 0.05), (l / 2 - 0.03, 0.1), (-l / 2 + 0.05, 0.1), (-l / 2 - 0.05, 0.03)]
        g = G(P, M, small=True)
        loft(P, [[tuple(g.pt((u, y, v))) for u, v in den] for y in (-0.011, 0.011)], WHITE if i % 3 else WOOD_L, **n_)
        if i % 3:
            for u in (-l * 0.25, l * 0.2):
                g.box(u - 0.06, u + 0.06, -0.014, 0.014, -0.098, 0.098, RED)
    for i in range(6):                 # le gambe del cavalletto e qualche scheggia
        x, z, a, l = rnd.uniform(-1.2, 1.2), rnd.uniform(-1.0, 1.0), rnd.uniform(0, TAU), 0.5 if i < 3 else 0.16
        tube(P, (x, 0.035, z), (x + l * math.cos(a), 0.05 + 0.03 * (i % 2), z + l * math.sin(a)), 0.034 if i < 3 else 0.014, WOOD, 4, **n_)
    gira(P)
    P.make('rottami', r, col)


def blocchi_leggeri():
    blocco_leggero()
    blocco_leggero_rotto()


def striscia():
    """la striscia chiodata: 5 m lungo z, maglie di gomma gialle e nere, tre file di chiodi, i capi coi manici"""
    r, col = fk.root('striscia-chiodata')
    P = fk.Part(8450)
    n = 20
    for i in range(n):
        z0 = -2.5 + 5.0 * i / n
        c = (0.88, 0.7, 0.14) if i % 2 else (0.13, 0.13, 0.14)
        loft(P, [[(x, y, z) for x, y in ((-0.21, 0.0), (-0.17, 0.028), (0.17, 0.028), (0.21, 0.0))] for z in (z0 + 0.008, z0 + 0.242)], c, **n_)
        for j in range(6):
            x, z = (-0.12, 0.0, 0.12)[j % 3], z0 + 0.0625 + 0.125 * (j // 3)
            P._add([(x - 0.017, -z - 0.017, 0.028), (x + 0.017, -z - 0.017, 0.028), (x + 0.017, -z + 0.017, 0.028), (x - 0.017, -z + 0.017, 0.028), (x + 0.012, -z, 0.095)],
                   [(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4)], STEEL_L, **n_)
    for x in (-0.12, 0.12):
        gbox(P, x - 0.006, x + 0.006, 0.006, 0.02, -2.5, 2.5, STEEL_D, **n_)
    for s in (-1, 1):
        gbox(P, -0.22, 0.22, 0.0, 0.05, *sorted((s * 2.5, s * 2.58)), RED, **n_)
        line(P, [(-0.08, 0.03, s * 2.58), (-0.08, 0.03, s * 2.7), (0.08, 0.03, s * 2.7), (0.08, 0.03, s * 2.58)], 0.013, BLACK, 5, **n_)
    P.make('striscia', r, col)


ASSETS = {
    'scudo-antisommossa': scudo, 'mitragliatrice-tank': mitragliatrice, 'visiera-tank': visiera_tank,
    'blocco-pesante': blocco_pesante, 'blocco-leggero': blocchi_leggeri, 'striscia-chiodata': striscia,
}


def run(base, only=None):
    import vk
    return vk.run_assets(ASSETS, base, only)
