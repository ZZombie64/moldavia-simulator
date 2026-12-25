# L'ufficio NAVI (26 dicembre): i computer del 1996 ingialliti, i mobili comprati usati, lo sporco di chi ci dorme. Misure e
# origini sono quelle di prima; le scatole d'urto restano nel catalogo (assets/catalog/navi/ufficio.ts). Niente marchi veri.
#   blender -b --factory-startup --python blender/casa/rifai.py -- ufficio [id ...]
import math, random
import povero as T
from mathutils import Vector, noise
from povero import Pezzo, misto, scala, ruggine, FERRO, FERRO_S, RUGGINE, NERO, LEGNO, LEGNO_S, LEGNO_C, CARTONE, CARTA, CROMO, SCOTCH, GOMMAPIUMA, N, N_S, N_C
from bordi import Cosa

NAVY, NAVY_C = (0.09, 0.13, 0.22), (0.16, 0.21, 0.31)
ARANCIO = (0.78, 0.36, 0.1)
PLAST = (0.13, 0.13, 0.135)
BEIGE, BEIGE_S = (0.7, 0.65, 0.52), (0.5, 0.46, 0.36)
LAM, LAM_S = (0.6, 0.58, 0.52), (0.42, 0.4, 0.36)
LATTE = ((0.2, 0.5, 0.25), (0.62, 0.16, 0.13), (0.18, 0.26, 0.55), (0.72, 0.6, 0.2), (0.6, 0.6, 0.58))
BIANCO = (0.8, 0.78, 0.71)


class Roba(Cosa):
    """come Cosa, più i pezzi che tinge il gioco (in grigio)"""

    def __init__(self, r, col, seme, slot=None, **kw):
        super().__init__(r, col, seme, **kw)
        self.slot, self.K = slot, Pezzo(seme + 5, kw.get('lercio', 0.5), terra=False)

    def fine(self, liscio=0.6):
        if self.K.bm.verts:
            self.K.fai('colore_' + self.slot, self.r, self.col, liscio)
        super().fine(liscio)


def robe(aid, varianti=(None,), **kw):
    for i, (v, r, col) in enumerate(T.radici(aid, varianti)):
        yield v, Roba(r, col, sum(map(ord, aid)) % 89 + i * 13, **{'terra': False, **kw})


# ============================================================ cose che tornano
def lattina(P, x, y, z, c, q, giu=False, scuro=False):
    if giu:  # schiacciata, coricata
        a = q.uniform(0, 3.14)
        d = Vector((math.cos(a), 0, math.sin(a))) * 0.055
        o = Vector((x, y + 0.026, z))
        P.giro([o - d, o - d * 0.3 + Vector((0, 0.004, 0)), o + d * 0.3 - Vector((0, 0.005, 0)), o + d], 0.029, c, 7)
        for s in (-1, 1):
            P.tubo(o + d * s, o + d * s * 1.06, 0.026, CROMO, 7)
    else:
        P.tornio(x, z, [(0.027, y), (0.032, y + 0.012, c), (0.032, y + 0.104, c), (0.026, y + 0.118, CROMO), (0.024, y + 0.114, FERRO)], CROMO, 7)


def tazza(P, x, y, z, c, q):
    P.tornio(x, z, [(0.033, y), (0.04, y + 0.085)], c, 8, tappi=False)
    P.tornio(x, z, [(0.034, y + 0.085), (0.034, y + 0.06), (0.0, y + 0.06, (0.16, 0.09, 0.05))], scala(c, 0.8), 8, tappi=False)
    P.tornio(x, z, [(0.04, y + 0.085), (0.034, y + 0.085)], c, 8, tappi=False)
    P.cerchio((x, y + 0.045, z + 0.045), 0.024, 0.006, c, 'x', 4, 8)


def foglio(D, x, y, z, a, c=CARTA, lu=0.21, lv=0.29, righe=4):
    """un foglio scritto, un po' alzato in un angolo"""
    u, v = Vector((math.cos(a), 0, math.sin(a))), Vector((-math.sin(a), 0, math.cos(a)))
    o = Vector((x, y, z))
    D.telo(lambda s, t: o + v * (s - 0.5) * lv + u * (t - 0.5) * lu + Vector((0, 0.02 * max(0, s + t - 1.5), 0)), 2, 2, c)
    for i in range(righe):
        w = D.r.uniform(0.09, 0.16)
        e = o + v * (-0.3 + i * 0.14) * lv + Vector((0, 0.0025, 0)) - u * lu * 0.4
        D.nastro('y+', e, e + u * w, 0.007, (0.3, 0.3, 0.38))


def posacenere(P, x, y, z, q):
    P.tornio(x, z, [(0.05, y), (0.062, y + 0.025), (0.05, y + 0.022), (0.042, y + 0.01, NERO), (0, y + 0.01, (0.3, 0.29, 0.27))], (0.36, 0.42, 0.42), 8)
    for i in range(4):
        a = q.uniform(0, 6.28)
        b = Vector((x + math.cos(a) * 0.02, y + 0.018, z + math.sin(a) * 0.02))
        e = b + Vector((math.cos(a) * 0.045, 0.014, math.sin(a) * 0.045))
        P.tubo(b, b.lerp(e, 0.55), 0.0045, (0.78, 0.76, 0.7), 4)
        P.tubo(b.lerp(e, 0.55), e, 0.0045, (0.62, 0.38, 0.16), 4)


def tubo_catodico(C, x, y, z, largo, alto, fondo, schermo='desktop', P=None, c=None):
    """monitor a tubo: x è il vetro davanti, y il piano, z il centro"""
    P, c = P or C.K, c or N
    q, L, D = C.q, C.L, C.D
    s = scala(c, 0.72)
    P.tornio(x - 0.17, z, [(0.12, y), (0.12, y + 0.018), (0.07, y + 0.03), (0.06, y + 0.06)], s, 9)  # il piede che gira
    y0, y1, w = y + 0.055, y + 0.055 + alto, largo / 2
    P.asse(x - 0.17, x - 0.03, y0, y1, z - w, z + w, c, smusso=0.012)
    # la cornice, col vetro incassato
    b = 0.035
    for a0, a1, e0, e1 in ((y0, y0 + b * 1.6, -w, w), (y1 - b, y1, -w, w), (y0 + b * 1.6, y1 - b, -w, -w + b), (y0 + b * 1.6, y1 - b, w - b, w)):
        P.asse(x - 0.03, x, a0, a1, z + e0, z + e1, scala(c, 1.05))
    # la pancia dietro, che si stringe
    v, k = [], 0.72
    for X, f, dy in ((x - 0.17, 0.93, 0), (x - 0.17 - fondo * 0.45, 0.86, 0.0), (x - 0.17 - fondo, 0.6, 0.02)):
        my = (y0 + y1) / 2 - dy
        v.append([(X, my + sy * alto / 2 * f, z + sz * w * f) for sy, sz in ((-1, -1), (-1, 1), (1, 1), (1, -1))])
    P.anelli(v, s)
    for i in range(4):  # le feritoie
        D.rett('y+', (x - 0.21 - i * 0.022, y1 - alto * (0.035 + 0.002 * i) + 0.004, z), largo * 0.55, 0.009, scala(BEIGE_S, 0.4))
    # il vetro: un cuscino appena gonfio, acceso
    a0, a1, hw = y0 + b * 1.6, y1 - b, w - b
    tinta = {'desktop': (0.02, 0.3, 0.3), 'prompt': (0.02, 0.025, 0.03), 'programma': (0.05, 0.1, 0.36), 'cassa': (0.03, 0.12, 0.05)}[schermo]
    pt = lambda u, t, d=0.0: (x - 0.024 + 0.012 * (1 - (2 * u - 1) ** 2) * (1 - (2 * t - 1) ** 2) + d, a0 + (a1 - a0) * t, z + hw - 2 * hw * u)
    L.telo(lambda u, t: pt(u, t), 4, 4, lambda u, t: scala(tinta, 1 - 0.35 * ((2 * u - 1) ** 2 + (2 * t - 1) ** 2) / 2))

    def seg(u, t, lu, lt, col):
        p = pt(u + lu / 2, t + lt / 2, 0.004)
        L.rett('x+', p, lu * 2 * hw, lt * (a1 - a0), col)
    if schermo == 'desktop':
        for i in range(4):
            seg(0.05, 0.8 - i * 0.19, 0.07, 0.09, ((0.7, 0.7, 0.62), (0.65, 0.6, 0.25), (0.5, 0.6, 0.7), (0.7, 0.7, 0.66))[i])
        seg(0, 0, 1, 0.075, (0.5, 0.5, 0.48))
        seg(0.01, 0.01, 0.15, 0.055, (0.62, 0.62, 0.6))
        seg(0.32, 0.3, 0.52, 0.48, (0.52, 0.52, 0.5))
        seg(0.32, 0.72, 0.52, 0.06, (0.05, 0.08, 0.35))
        for i in range(4):
            seg(0.36, 0.63 - i * 0.075, q.uniform(0.2, 0.42), 0.022, (0.14, 0.14, 0.16))
    elif schermo in ('prompt', 'cassa'):
        for i in range(8):
            seg(0.06, 0.88 - i * 0.095, q.uniform(0.12, 0.75), 0.035, (0.3, 0.62, 0.34) if schermo == 'cassa' else (0.5, 0.5, 0.47))
        seg(0.06, 0.1, 0.03, 0.05, (0.75, 0.75, 0.7))
    else:
        seg(0, 0.93, 1, 0.07, (0.5, 0.5, 0.48))
        for i in range(6):
            seg(0.05, 0.8 - i * 0.11, q.uniform(0.25, 0.55), 0.035, (0.6, 0.62, 0.4))
        seg(0.64, 0.25, 0.3, 0.58, (0.12, 0.42, 0.46))
        for i in range(5):
            seg(0.67, 0.75 - i * 0.1, 0.2, 0.03, (0.75, 0.75, 0.7))
    for i in range(3):
        P.asse(x, x + 0.006, y0 + 0.016, y0 + 0.028, z - w + 0.05 + i * 0.026, z - w + 0.068 + i * 0.026, s)
    L.rett('x+', (x + 0.003, y0 + 0.022, z + w - 0.05), 0.012, 0.008, (0.2, 0.85, 0.25))
    return y0, y1


def tastiera(C, x, y, z, largo, P=None, c=None, tasti=10):
    P, c = P or C.K, c or N
    g = T.giro_xyz((0, 0, -0.09), (x, y, z))
    P.asse(x - 0.085, x + 0.085, y + 0.006, y + 0.03, z - largo / 2, z + largo / 2, c, smusso=0.006, at=g)
    for r in range(4):
        X = x - 0.055 + r * 0.032
        for i in range(tasti if r < 3 else 5):
            n = tasti if r < 3 else 5
            w = (largo - 0.05) / n
            zc = z - largo / 2 + 0.025 + w * (i + 0.5)
            if C.q.random() < 0.03:
                continue  # manca un tasto
            C.D.rett('y+', g @ Vector((X, y + 0.0335, zc)), w * 0.8, 0.023, scala((0.66, 0.62, 0.5), C.q.uniform(0.75, 1.1)))


def topo(C, x, y, z, P=None, c=None):
    P, c = P or C.K, c or N
    C.D.rett('y+', (x, y + 0.004, z), 0.22, 0.23, misto(NAVY_C, (0.3, 0.28, 0.26), 0.35), gira=0.06)
    P.palla(x, y + 0.012, z, 0.055, 0.024, 0.033, c, 7, 4)
    C.D.nastro('y+', (x - 0.03, y + 0.036, z), (x - 0.05, y + 0.031, z), 0.004, NERO)
    C.M.giro([(x - 0.05, y + 0.014, z), (x - 0.13, y + 0.006, z + 0.03), (x - 0.22, y + 0.006, z - 0.02), (x - 0.34, y + 0.006, z + 0.02)], 0.004, BEIGE_S, 3, tappi=False)


def torre(C, x, y, z, P=None, c=None):
    """il computer: x davanti (0), y a terra, z al centro"""
    P, c, D, L = P or C.K, c or N, C.D, C.L
    P.asse(x - 0.4, x + 0.005, y + 0.012, y + 0.42, z - 0.088, z + 0.088, scala(c, 0.94), smusso=0.006)
    P.asse(x + 0.005, x + 0.028, y, y + 0.42, z - 0.09, z + 0.09, c, smusso=0.007)
    s = scala(c, 0.8)
    for a, b in ((0.35, 0.39), (0.3, 0.34)):  # il lettore di CD, il cassetto vuoto
        P.asse(x + 0.026, x + 0.033, y + a, y + b, z - 0.075, z + 0.075, s if a > 0.32 else scala(c, 0.9))
    D.rett('x+', (x + 0.036, y + 0.372, z), 0.13, 0.004, NERO)
    P.asse(x + 0.026, x + 0.032, y + 0.245, y + 0.275, z - 0.055, z + 0.055, s)
    D.rett('x+', (x + 0.035, y + 0.263, z), 0.09, 0.006, NERO)
    for dz, w in ((-0.02, 0.034), (0.03, 0.02)):
        P.asse(x + 0.026, x + 0.036, y + 0.12, y + 0.145, z + dz - w / 2, z + dz + w / 2, s)
    L.rett('x+', (x + 0.032, y + 0.19, z - 0.03), 0.014, 0.008, (0.2, 0.9, 0.3))
    L.rett('x+', (x + 0.032, y + 0.19, z - 0.055), 0.014, 0.008, (0.9, 0.35, 0.1))
    for i in range(5):
        D.rett('x+', (x + 0.031, y + 0.035 + i * 0.014, z), 0.13, 0.005, scala(BEIGE_S, 0.45))
    D.rett('x+', (x + 0.031, y + 0.21, z + 0.045), 0.05, 0.03, (0.6, 0.2, 0.15), gira=0.12)  # un adesivo


def cornetta(C, x, y, z, P=None, c=None, g=None):
    """il telefono coi tasti: origine al centro della base, davanti +x"""
    P, c = P or C.K, c or N
    m = T.giro_xyz((0, g or 0, 0), (x, y, z))
    P.facce([(x + a, y + b, z + d) for a, b, d in ((-0.1, 0, -0.105), (0.1, 0, -0.105), (0.1, 0, 0.105), (-0.1, 0, 0.105), (-0.09, 0.062, -0.1), (0.095, 0.028, -0.1), (0.095, 0.028, 0.1), (-0.09, 0.062, 0.1))],
            [(0, 1, 2, 3), (4, 7, 6, 5), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)], c, m)
    for i in range(4):
        for j in range(3):
            X = x + 0.0 + i * 0.022
            P.asse(X - 0.008, X + 0.008, y + 0.04 - i * 0.004, y + 0.054 - i * 0.004, z - 0.035 + j * 0.03, z - 0.013 + j * 0.03, scala(c, 1.12), at=m)
    for s in (-1, 1):
        P.asse(x - 0.085, x - 0.035, y + 0.055, y + 0.072, z + s * 0.082 - 0.02, z + s * 0.082 + 0.02, scala(c, 0.85), at=m)
        P.palla(x - 0.06, y + 0.083, z + s * 0.088, 0.03, 0.021, 0.036, c, 7, 4, at=m)
    P.giro([(x - 0.06, y + 0.09, z - 0.09), (x - 0.06, y + 0.108, z - 0.045), (x - 0.06, y + 0.108, z + 0.045), (x - 0.06, y + 0.09, z + 0.09)], 0.017, c, 6, at=m)
    n = 22  # il filo a ricciolo
    C.M.giro([m @ Vector((x - 0.07 + 0.011 * math.cos(i * 1.6) - 0.02 * math.sin(math.pi * i / n), max(y + 0.012, y + 0.07 - 0.1 * i / n) + 0.011 * math.sin(i * 1.6), z - 0.125 - 0.09 * math.sin(math.pi * i / n))) for i in range(n + 1)], 0.0035, BEIGE_S, 3, tappi=False)


def faldone(P, D, x0, x1, y, z, w, h, c):
    P.asse(x0, x1, y, y + h, z, z + w, c, storta=0.004)
    D.rett('x+', (x1 + 0.004, y + h * 0.65, z + w / 2), w * 0.65, h * 0.35, CARTA)
    D.rett('x+', (x1 + 0.004, y + h * 0.2, z + w / 2), 0.018, 0.018, FERRO_S)


# ============================================================ i pezzi
def telefono():
    for _, C in robe('telefono-scrivania', slot='plastica'):
        cornetta(C, 0, 0, 0)
        C.fine()


def pc():
    for _, C in robe('pc-anni90', slot='plastica', lercio=0.55):
        torre(C, 0, 0, 0)
        C.fine(0.5)


def reception():
    L = 1.9
    for _, C in robe('bancone-reception', slot='plastica', terra=True, lercio=0.6):
        M, D, q = C.M, C.D, C.q
        # pannelli di truciolato laminato blu: gli spigoli gonfi si vedono
        for i in range(4):
            a, b = -L + i * L / 2, -L + (i + 1) * L / 2
            M.asse(0.3, 0.4, 0.06, 1.08, a + 0.006, b - 0.006, NAVY_C if i == 2 else scala(NAVY, 1.35), smusso=0.006, spigolo=LEGNO_C)
        M.asse(0.3, 0.37, 0, 0.06, -L, L, PLAST)
        for s in (-1, 1):
            a, b = sorted((s * (L - 0.05), s * (L + 0.05)))
            M.asse(-0.45, 0.39, 0, 1.08, a, b, scala(NAVY, 1.25), smusso=0.006, spigolo=LEGNO_C)
        M.asse(0.14, 0.51, 1.08, 1.12, -L - 0.05, L + 0.05, LEGNO_C, smusso=0.01, n=(1, 1, 4))
        M.asse(-0.45, 0.3, 0.71, 0.75, -L + 0.05, L - 0.05, LAM, smusso=0.006, spigolo=LEGNO)
        M.asse(-0.4, 0.28, 0.02, 0.71, 0.9, 1.6, LEGNO)
        for i in range(3):
            y = 0.06 + i * 0.22
            M.asse(-0.43, -0.4, y, y + 0.2, 0.93, 1.57, LEGNO if i != 1 else LEGNO_C, storta=0.008)
            M.asse(-0.455, -0.43, y + 0.09, y + 0.11, 1.18, 1.32, CROMO)
        # la riga arancio e l'ancora dipinta, scrostate
        D.rett('x+', (0.406, 0.6, -0.98), 1.8, 0.09, ARANCIO)
        D.rett('x+', (0.406, 0.6, 1.0), 1.75, 0.09, ARANCIO)
        ancora(D, 0.409, 0.72, 0, 0.3, BIANCO)
        for y, z, a in ((0.62, 1.2, 0.09), (0.3, -1.3, 0.13), (0.2, 0.55, 0.1), (0.95, -0.7, 0.05)):
            D.strati('x+', (0.41, y, z), a, a * 0.7, [(1, scala(NAVY, 0.7)), (0.8, LEGNO_C)], 0.002, 9)
        for i in range(5):  # le pedate
            D.macchia('x+', (0.408, q.uniform(0.1, 0.22), q.uniform(-1.7, 1.7)), 0.09, 0.03, PLAST, 7)
        # di là: il monitor (guarda chi sta dietro, −x) e la tastiera
        monitor_girato(C, -0.03, 0.75, -1.05)
        cornetta(C, -0.15, 0.75, 0.6, g=math.pi)
        for i in range(3):
            foglio(D, -0.22 + q.uniform(0, 0.1), 0.754 + i * 0.004, 0.02 + q.uniform(0, 0.25), q.uniform(0, 3))
        # sul ripiano: il campanello, il registro aperto con la penna legata, una coppetta, un calendario
        M.tornio(0.32, -0.5, [(0.055, 1.12), (0.055, 1.135, PLAST), (0.048, 1.14), (0.038, 1.17), (0.0, 1.182)], CROMO, 10)
        M.post(0.32, -0.5, 1.18, 1.198, 0.008, CROMO, seg=6)
        M.asse(0.19, 0.46, 1.12, 1.128, 0.28, 0.92, (0.22, 0.26, 0.4), storta=0.004)
        for s in (-1, 1):
            D.telo(lambda u, t, s=s: (0.21 + 0.23 * u, 1.131 + 0.02 * math.sin(t * math.pi * 0.9) * (1 - t * 0.6), 0.6 + s * (0.005 + 0.28 * t)), 1, 4, CARTA, doppio=True)
            for i in range(6):
                D.nastro('y+', (0.24 + i * 0.03, 1.157, 0.6 + s * 0.06), (0.24 + i * 0.03, 1.15, 0.6 + s * q.uniform(0.14, 0.24)), 0.006, (0.2, 0.22, 0.45))
        M.tubo((0.3, 1.165, 0.63), (0.36, 1.165, 0.76), 0.006, (0.12, 0.16, 0.4), 5)
        M.filo((0.3, 1.165, 0.63), (0.2, 1.125, 0.98), 0.002, CARTA, 0.02, 4)
        coppa(M, D, 0.32, 1.12, 1.4, 0.2, q)
        C.fine()


def ancora(D, x, y, z, h, c):
    """l'ancora di Navi, dipinta sul piano x+; h: mezza altezza"""
    k = h / 0.5
    D.rett('x+', (x, y + 0.02 * k, z), 0.075 * k, 0.72 * k, c)
    D.rett('x+', (x, y + 0.24 * k, z), 0.4 * k, 0.07 * k, c)
    n = 12
    for i in range(n):
        a, b = 2 * math.pi * i / n, 2 * math.pi * (i + 1) / n
        D.nastro('x+', (x, y + 0.43 * k + 0.07 * k * math.sin(a), z + 0.07 * k * math.cos(a)), (x, y + 0.43 * k + 0.07 * k * math.sin(b), z + 0.07 * k * math.cos(b)), 0.045 * k, c)
    n = 9
    for i in range(n):
        a, b = math.pi * (1.1 + 0.8 * i / n), math.pi * (1.1 + 0.8 * (i + 1) / n)
        D.nastro('x+', (x, y + 0.02 * k + 0.4 * k * math.sin(a), z + 0.4 * k * math.cos(a)), (x, y + 0.02 * k + 0.4 * k * math.sin(b), z + 0.4 * k * math.cos(b)), 0.08 * k, c)
    for s in (-1, 1):
        o = Vector((x, y - 0.1 * k, z + s * 0.4 * k))
        D.facce([o + Vector((0, 0.13 * k, s * 0.03 * k)), o + Vector((0, -0.06 * k, s * 0.09 * k)), o + Vector((0, -0.02 * k, -s * 0.13 * k))], [(0, 1, 2) if s > 0 else (2, 1, 0)], c)


def monitor_girato(C, x, y, z):
    """un monitor che guarda −x: si disegna in un angolo a parte e si gira"""
    vivi = (C.K, C.L, C.D, C.M)
    tmp = Pezzo(3, 0.5, terra=False), Pezzo(4, 0, terra=False), Pezzo(5, 0.3, terra=False), Pezzo(6, 0.5, terra=False)
    C.K, C.L, C.D, C.M = tmp
    tubo_catodico(C, 0, 0, 0, 0.38, 0.3, 0.12, 'cassa')
    tastiera(C, 0.13, 0, 0, 0.42, tasti=9)
    C.K, C.L, C.D, C.M = vivi
    for P, Q in zip(tmp, vivi):
        for f in P.bm.faces:
            vs = [Q.bm.verts.new((x - v.co.x, y + v.co.y, z - v.co.z)) for v in f.verts]
            g = Q.bm.faces.new(vs)
            for l, m in zip(g.loops, f.loops):
                l[Q.lay] = m[P.lay]
        P.bm.free()


def coppa(M, D, x, y, z, h, q):
    oro = lambda p: misto((0.7, 0.52, 0.18), (0.36, 0.28, 0.14), 0.35 + noise.noise(p * 14) * 0.9)
    M.asse(x - 0.055, x + 0.055, y, y + 0.045, z - 0.055, z + 0.055, (0.24, 0.17, 0.12), smusso=0.006)
    D.rett('x+', (x + 0.058, y + 0.022, z), 0.06, 0.022, (0.62, 0.52, 0.28))
    b = y + 0.045
    M.tornio(x, z, [(0.034, b), (0.012, b + h * 0.12), (0.018, b + h * 0.25), (0.012, b + h * 0.36), (0.042, b + h * 0.52), (0.062, b + h * 0.78), (0.07, b + h), (0.058, b + h), (0.0, b + h * 0.6, (0.2, 0.15, 0.08))], oro, 9)
    for s in (-1, 1):
        if h < 0.24 and s < 0:
            continue  # un manico se n'è andato
        M.giro([(x, b + h * 0.92, z + s * 0.064), (x, b + h * 0.95, z + s * 0.1), (x, b + h * 0.72, z + s * 0.105), (x, b + h * 0.56, z + s * 0.05)], 0.0065, oro, 4)


def porta():
    W, H = 0.88, 2.45
    F = (0.2, 0.2, 0.21)
    for _, C in robe('porta-vetri', terra=True, lercio=0.5):
        M, D, V, q = C.M, C.D, C.V, C.q
        for y0, y1 in ((0, 0.14), (H - 0.08, H)):
            M.asse(-0.03, 0.03, y0, y1, 0, W, F, smusso=0.006)
        for z in (0, W - 0.06):
            M.asse(-0.03, 0.03, 0.14, H - 0.08, z, z + 0.06, F, smusso=0.006)
        V.asse(-0.008, 0.008, 0.14, H - 0.08, 0.06, W - 0.06, (0.35, 0.45, 0.42))
        for s in (-1, 1):  # il maniglione consumato dalle mani
            M.giro([(s * 0.02, 0.86, W - 0.145), (s * 0.075, 0.88, W - 0.145), (s * 0.075, 1.36, W - 0.145), (s * 0.02, 1.38, W - 0.145)], 0.014, lambda p: misto(CROMO, (0.5, 0.42, 0.26), 0.7 * math.exp(-((p.y - 1.12) / 0.15) ** 2)), 6)
            for y in (0.86, 1.38):
                M.tubo((s * 0.012, y, W - 0.145), (s * 0.024, y, W - 0.145), 0.026, FERRO, 7)
            M.asse(s * 0.03, s * 0.036, 0.02, 0.2, 0.03, W - 0.03, FERRO)  # la lastra per i calci
        # adesivo, orari a mano, una crepa col nastro
        ancora(D, 0.014, 1.68, W / 2, 0.13, ARANCIO)
        D.rett('x+', (0.013, 1.32, W / 2 + 0.02), 0.22, 0.15, CARTA, gira=0.05)
        D.scritta('9-18', 0.05, 'x+', (0.0155, 1.345, W / 2 + 0.02), (0.15, 0.15, 0.3))
        for i in range(2):
            D.nastro('x+', (0.0155, 1.3 - i * 0.022, W / 2 + 0.09), (0.0155, 1.3 - i * 0.022, W / 2 - 0.05), 0.007, (0.3, 0.3, 0.38))
        ps = [(0.07, 0.2), (0.16, 0.33), (0.2, 0.52), (0.34, 0.6), (0.38, 0.78)]
        for s, l in ((1, 'x+'), (-1, 'x-')):
            for a, b in zip(ps, ps[1:]):
                D.nastro(l, (s * 0.0125, a[1], a[0]), (s * 0.0125, b[1], b[0]), 0.007, (0.75, 0.8, 0.78))
            D.nastro(l, (s * 0.014, 0.22, 0.09), (s * 0.014, 0.5, 0.26), 0.05, SCOTCH)
        C.fine(0.5)


def insegna():
    w, h = 8.4, 2.4
    for _, C in robe('insegna-ufficio-navi', lercio=0.6):
        M, D, L, q = C.M, C.D, C.L, C.q
        M.asse(0, 0.12, 0, h, -w / 2 - 0.1, w / 2 + 0.1, scala(ARANCIO, 0.8), n=(1, 1, 6))
        for i in range(5):  # i pannelli, uno cambiato
            a, b = -w / 2 + i * w / 5, -w / 2 + (i + 1) * w / 5
            M.asse(0.03, 0.16, 0.1, h - 0.1, a + 0.008, b - 0.008, scala(NAVY, 1.25 if i != 1 else 1.9), storta=0.008)
        for z in (-3.6, -1.2, 1.2, 3.6):  # le staffe dietro
            M.tubo((0, h - 0.2, z), (-0.3, 0.06, z), 0.03, RUGGINE, 4)
        ez = w / 2 - 1.4
        M.cerchio((0.18, h / 2, ez), 0.95, 0.05, scala(ARANCIO, 0.95), 'x', 5, 20)
        ancora(L, 0.185, h / 2 - 0.05, ez, 0.72, (0.8, 0.84, 0.88))
        # le lettere: la V ha il tubo bruciato
        cz = -1.1
        passo = {'N': 1.75, 'A': 0.55, 'V': -0.62, 'I': -1.6}
        for ch, dz in passo.items():
            P, c = (L, (0.82, 0.86, 0.92)) if ch != 'V' else (M, (0.42, 0.43, 0.44))
            P.scritta(ch, 1.5, 'x+', (0.165, h / 2, cz + dz), c, storta=0.0 if ch != 'V' else 0.05, tremolio=0, spess=0.06, grossa=0.03)
        for i in range(9):
            z = q.uniform(-4, 4)
            D.colata('x+', (0.172, h - 0.12, z), q.uniform(0.08, 0.2), q.uniform(0.3, 1.0), (0.3, 0.21, 0.15))
        for y, z, a in ((0.35, -3.8, 0.22), (2.0, 0.75, 0.16), (0.3, 3.9, 0.2)):
            D.strati('x+', (0.174, y, z), a, a * 0.7, [(1, scala(NAVY, 0.6)), (0.8, RUGGINE)], 0.002, 9)
        C.fine(0.5)


def postazione():
    top = 0.74
    vs = [f'{s}-{l}' for s in ('desktop', 'prompt', 'programma') for l in ('a', 'b')]
    for v, C in robe('postazione-computer', vs, slot='plastica', terra=True, lercio=0.65):
        M, D, q = C.M, C.D, C.q
        schermo, lato = v.split('-')
        s = 1 if lato == 'a' else -1  # la torre sta a +z o a −z
        mz = -s * q.uniform(0.03, 0.12)
        # la scrivania di laminato, col bordo che si stacca
        M.asse(-0.8, 0, top - 0.035, top, -0.8, 0.8, LAM, smusso=0.005, spigolo=LEGNO_S)
        M.asse(-0.004, 0.004, top - 0.036, top - 0.004, -0.8, 0.45, (0.3, 0.22, 0.16))
        for z in (-0.77, 0.77):
            M.asse(-0.78, -0.02, 0, top - 0.035, z - 0.018, z + 0.018, LAM_S, storta=0.006)
        M.asse(-0.79, -0.77, 0.25, top - 0.035, -0.75, 0.75, LAM_S)
        tubo_catodico(C, -0.14, top, mz, 0.4, 0.35, 0.33, schermo)
        # foglietti gialli sul bordo
        for i in range(q.randint(0, 2)):
            D.rett('x+', (-0.136, top + 0.36 - i * 0.08, mz - 0.185), 0.055, 0.055, (0.78, 0.7, 0.25), gira=q.uniform(-0.25, 0.25))
        x = -0.025 - 0.075
        tastiera(C, x - 0.005, top, mz - 0.02, 0.42)
        topo(C, -0.13, top, mz - s * 0.36)
        torre(C, -0.3, top, s * 0.62)
        az = -s * 0.62
        posacenere(M, -0.5, top, az, q)
        tazza(M, -0.3, top, az + s * 0.02, q.choice((BIANCO, ARANCIO, NAVY_C)), q)
        for i in range(q.randint(1, 3)):
            lattina(M, -0.66 + i * 0.09, top, az + s * (0.02 + i * 0.05), q.choice(LATTE), q, giu=i == 1)
        foglio(D, -0.12, top + 0.003, -s * 0.66, q.uniform(1.2, 1.9), righe=5)
        foglio(D, -0.62, top + 0.003, s * 0.34, q.uniform(0, 3))
        # le cuffie buttate lì, i cavi che scendono dietro, briciole e un cerchio di caffè
        M.cerchio((-0.6, top + 0.02, s * 0.36), 0.075, 0.009, PLAST, 'y', 4, 9, 0.4, 5.0)
        for a in (0.4, 5.0):
            M.palla(-0.6 + math.sin(a) * 0.075, top + 0.026, s * 0.36 + math.cos(a) * 0.075, 0.03, 0.024, 0.034, (0.2, 0.2, 0.21), 6, 4)
        for z in (mz, s * 0.6):
            M.giro([(-0.7, top + 0.06, z), (-0.81, top - 0.02, z + 0.03), (-0.82, 0.3, z - 0.05), (-0.8, 0.012, z + 0.08)], 0.009, PLAST, 4, tappi=False)
        for i in range(8):
            a, b = 2 * math.pi * i / 8, 2 * math.pi * (i + 1) / 8
            D.nastro('y+', (-0.2 + 0.04 * math.cos(b), top + 0.002, az - s * 0.1 + 0.04 * math.sin(b)), (-0.2 + 0.04 * math.cos(a), top + 0.002, az - s * 0.1 + 0.04 * math.sin(a)), 0.006, (0.34, 0.23, 0.14))
        C.fine()


def sedia():
    for v, C in robe('sedia-ufficio', ('buona', 'rotta'), slot='stoffa', terra=True, lercio=0.6):
        M, K, D, q = C.M, C.K, C.D, C.q
        for i in range(5):
            a = i / 5 * math.pi * 2
            c, s = math.cos(a), math.sin(a)
            M.giro([(c * 0.03, 0.1, s * 0.03), (c * 0.16, 0.085, s * 0.16), (c * 0.275, 0.062, s * 0.275)], 0.021, PLAST, 4, r1=0.015)
            if not (v == 'rotta' and i == 2):
                M.tubo((c * 0.275 - s * 0.018, 0.027, s * 0.275 + c * 0.018), (c * 0.275 + s * 0.018, 0.027, s * 0.275 - c * 0.018), 0.027, (0.2, 0.2, 0.2), 7)
        M.post(0, 0, 0.06, 0.3, 0.032, PLAST)
        M.post(0, 0, 0.3, 0.44, 0.018, CROMO)
        M.asse(-0.15, 0.15, 0.43, 0.46, -0.11, 0.11, FERRO_S)
        M.tubo((0.02, 0.43, -0.1), (0.04, 0.42, -0.25), 0.008, PLAST, 4)
        M.asse(-0.225, 0.225, 0.455, 0.475, -0.225, 0.225, PLAST, smusso=0.01)
        cala = lambda p: Vector((p.x, p.y - 0.022 * math.exp(-((p.x / 0.16) ** 2 + (p.z / 0.16) ** 2)) * (p.y > 0.5), p.z))
        K.cuscino(0, 0.51, 0, 0.5, 0.085, 0.5, lambda p: misto(N, N_S, 0.8 * math.exp(-((p.x / 0.18) ** 2 + (p.z / 0.18) ** 2))), n=(4, 2, 4), tondo=0.17, at=cala)
        # lo schienale: guscio nero e imbottitura, un po' piegato all'indietro
        g = T.giro_xyz((0, 0, 0.12 if v != 'rotta' else 0.2), (-0.26, 0.6, 0))
        M.giro([(-0.12, 0.45, 0), (-0.25, 0.46, 0), (-0.3, 0.56, 0), (-0.3, 0.72, 0)], 0.018, FERRO_S, 5)
        curva = lambda p: g @ Vector((p.x + 0.5 * p.z * p.z, p.y, p.z))
        M.cuscino(-0.3, 0.83, 0, 0.03, 0.42, 0.44, PLAST, n=(1, 3, 4), tondo=0.16, at=curva)
        K.cuscino(-0.268, 0.83, 0, 0.065, 0.4, 0.42, lambda p: misto(N, N_S, max(0, p.y - 0.95) * 3), n=(1, 3, 4), tondo=0.18, at=curva)
        for s in (-1, 1):
            if v == 'rotta' and s > 0:
                M.tubo((0.0, 0.47, 0.24), (0.0, 0.56, 0.27), 0.014, PLAST, 5)  # il bracciolo non c'è più
                continue
            M.giro([(0.0, 0.465, s * 0.2), (0.0, 0.5, s * 0.265), (0.0, 0.69, s * 0.265)], 0.014, PLAST, 5)
            M.asse(-0.16, 0.12, 0.69, 0.722, s * 0.265 - 0.028, s * 0.265 + 0.028, (0.19, 0.19, 0.19), smusso=0.01)
        if v == 'rotta':  # la gommapiuma di fuori e il nastro
            D.macchia('y+', (0.1, 0.548, -0.08), 0.09, 0.06, GOMMAPIUMA, 9, 0.4)
            D.nastro('y+', (0.03, 0.552, -0.16), (0.2, 0.552, -0.05), 0.045, (0.5, 0.5, 0.48))
            D.nastro('y+', (0.0, 0.553, -0.02), (0.18, 0.553, -0.13), 0.045, (0.46, 0.46, 0.45))
        C.fine(0.9)


def manifesto():
    w, h = 0.6, 0.85
    fondo = {'mirino': (0.14, 0.14, 0.16), 'bomba': (0.5, 0.38, 0.2), 'squadra': (0.22, 0.25, 0.28), 'pianta': (0.68, 0.6, 0.42), 'classifica': (0.13, 0.13, 0.2)}
    for v, C in robe('manifesto-tattico', tuple(fondo), lercio=0.5):
        D, q = C.D, C.q
        D.lercio = 0.55
        c0 = fondo[v]
        carta = lambda u, t: misto(c0, (0.6, 0.55, 0.44), 0.12 + 0.5 * max(0, abs(t - 0.5) - 0.42) * 6 + (0.25 if abs(t - 0.5) < 0.01 or abs(u - 0.5) < 0.01 else 0))
        # la carta: pieghe, un angolo che si stacca
        D.telo(lambda u, t: (0.003 + 0.05 * max(0, u + t - 1.72) ** 1.2 * 2.2, (t - 0.5) * h, (0.5 - u) * w), 8, 8, carta, doppio=False)
        X = 0.0085
        on = lambda y, z, sy, sz, c, g=0.0, x=X: D.rett('x+', (x, y, z), sz, sy, c, gira=g)

        def tondo(y, z, r, sp, c, n=18, x=X):
            for i in range(n):
                a, b = 2 * math.pi * i / n, 2 * math.pi * (i + 1) / n
                D.nastro('x+', (x, y + r * math.sin(a), z + r * math.cos(a)), (x, y + r * math.sin(b), z + r * math.cos(b)), sp, c)
        chiaro = (0.78, 0.75, 0.66)
        if v == 'mirino':
            r = (0.66, 0.16, 0.12)
            tondo(0.07, 0, 0.18, 0.018, r)
            tondo(0.07, 0, 0.09, 0.008, scala(r, 0.8), 14)
            for y, z, sy, sz in ((0.07, 0.17, 0.014, 0.16), (0.07, -0.17, 0.014, 0.16), (0.24, 0, 0.16, 0.014), (-0.1, 0, 0.16, 0.014)):
                on(y, z, sy, sz, r)
            D.scritta('OCHI DE VULTUR', 0.052, 'x+', (X, -0.27, 0), chiaro, largo=0.5)
            D.scritta('CHIȘINĂU 1996', 0.032, 'x+', (X, -0.35, 0), scala(chiaro, 0.7), largo=0.4)
        elif v == 'bomba':
            for i in range(3):  # tre candelotti legati, con la sveglia
                on(-0.05, (i - 1) * 0.11, 0.32, 0.095, (0.52, 0.16, 0.12))
                on(-0.05, (i - 1) * 0.11 + 0.025, 0.32, 0.014, (0.68, 0.3, 0.22), x=X + 0.002)
            for y in (0.05, -0.15):
                on(y, 0, 0.035, 0.35, NERO, 0.03, X + 0.004)
            D.macchia('x+', (X + 0.006, -0.04, 0), 0.085, 0.085, chiaro, 14, 0.02)
            tondo(-0.04, 0, 0.085, 0.014, NERO, 14, X + 0.008)
            on(-0.015, 0, 0.055, 0.01, NERO, 0, X + 0.008)
            on(-0.04, -0.025, 0.01, 0.05, NERO, 0, X + 0.008)
            D.nastro('x+', (X + 0.004, 0.12, 0.1), (X + 0.004, 0.2, 0.02), 0.012, (0.2, 0.35, 0.6))
            D.nastro('x+', (X + 0.004, 0.2, 0.02), (X + 0.004, 0.12, -0.11), 0.012, (0.62, 0.5, 0.15))
            D.scritta('TIC TAC', 0.095, 'x+', (X, 0.31, 0), (0.14, 0.1, 0.07), largo=0.5, grossa=0.01)
            D.scritta('NU TĂIA ROȘU', 0.05, 'x+', (X, -0.32, 0), (0.45, 0.1, 0.08), largo=0.5)
        elif v == 'squadra':
            for i in range(5):
                on(0.34 - i * 0.07, 0, 0.072, w - 0.05, misto((0.7, 0.34, 0.15), (0.35, 0.22, 0.22), i / 4))
            D.macchia('x+', (X + 0.001, 0.12, 0.05), 0.11, 0.11, (0.8, 0.6, 0.3), 14, 0.02)
            for i in range(5):
                z, s = 0.21 - i * 0.105, (0.92, 1.0, 1.12, 0.97, 0.9)[i]
                n = (0.055, 0.055, 0.06)
                x = X + 0.003 + 0.0006 * i
                D.facce([(x, -0.27, z + 0.05), (x, -0.27, z + 0.012), (x, -0.1, z), (x, -0.27, z - 0.012), (x, -0.27, z - 0.05), (x, 0.08 * s, z - 0.058), (x, 0.13 * s, z), (x, 0.08 * s, z + 0.058)], [(0, 1, 2, 7), (2, 3, 4, 5), (2, 5, 6, 7)], n)
                D.macchia('x+', (x, 0.17 * s, z), 0.034, 0.042, n, 8, 0.04)
                D.nastro('x+', (x + 0.001, -0.05, z + 0.07), (x + 0.001, 0.09, z - 0.07), 0.018, scala(n, 1.6))
            D.scritta('ECHIPA', 0.075, 'x+', (X, -0.345, 0), chiaro, largo=0.45)
        elif v == 'pianta':
            m = (0.33, 0.26, 0.18)
            for a, b in (((0.3, 0.24), (0.3, -0.24)), ((-0.25, 0.24), (-0.25, -0.24)), ((0.3, 0.24), (-0.25, 0.24)), ((0.3, -0.24), (-0.05, -0.24)), ((0.14, 0.24), (0.14, 0.06)), ((0.14, -0.06), (0.14, -0.24)), ((-0.08, 0.12), (-0.08, -0.24)), ((0.14, 0.06), (-0.0, 0.06)), ((-0.08, 0.0), (-0.25, 0.0))):
                D.nastro('x+', (X, *a), (X, *b), 0.016, m)
            r = (0.62, 0.15, 0.12)
            for t, y, z in (('A', 0.22, 0.15), ('B', -0.17, -0.13)):
                tondo(y, z, 0.05, 0.01, r, 12)
                D.scritta(t, 0.05, 'x+', (X, y, z), r, storta=0.1)
            ps = [(-0.2, 0.16), (-0.02, 0.17), (0.07, -0.02), (0.22, -0.0), (0.22, 0.08)]
            for a, b in zip(ps, ps[1:]):
                p, d = Vector((X + 0.002, *a)), Vector((0, b[0] - a[0], b[1] - a[1]))
                for i in range(3):
                    D.nastro('x+', p + d * (i / 3 + 0.05), p + d * (i / 3 + 0.24), 0.014, (0.2, 0.3, 0.6))
            D.scritta('HARTA DEPOZIT', 0.05, 'x+', (X, 0.365, 0), m, largo=0.46)
            D.macchia('x+', (X + 0.002, -0.33, 0.14), 0.07, 0.06, (0.5, 0.37, 0.22), 12, 0.08)
        else:
            D.scritta('TURNEU', 0.085, 'x+', (X, 0.33, 0), (0.7, 0.56, 0.2), largo=0.42, grossa=0.01)
            for i, t in enumerate(('NAVI', 'LUPII', 'CAZAN', 'BLOC 9', 'RAIONUL', 'BUTOI')):
                y = 0.2 - i * 0.095
                on(y, 0, 0.075, 0.5, (0.5, 0.4, 0.16) if i == 0 else (0.22, 0.23, 0.32) if i % 2 else (0.27, 0.28, 0.37))
                D.scritta(t, 0.042, 'x+', (X + 0.003, y, 0.1), chiaro, storta=0.02, largo=0.22)
                D.scritta(str(31 - i * 5), 0.042, 'x+', (X + 0.003, y, -0.18), chiaro, storta=0.02)
        for sy in (-1, 1):  # lo scotch
            for sz in (-1, 1):
                if (sy, sz) != (1, -1):
                    D.rett('x+', (0.013, sy * h * 0.485, sz * w * 0.47), 0.1, 0.045, (0.66, 0.6, 0.42), gira=sy * sz * 0.7 + q.uniform(-0.1, 0.1))
        C.fine(0)


def scrivania():
    top = 0.75
    for v, C in robe('scrivania-ufficio', ('a', 'b'), slot='plastica', terra=True, lercio=0.65):
        M, D, q = C.M, C.D, C.q
        legno = lambda p: misto((0.5, 0.37, 0.23), (0.36, 0.25, 0.15), 0.5 + noise.noise(Vector((p.x * 9, p.y * 5, p.z * 1.5))))
        M.asse(-0.8, 0, top - 0.04, top, -0.7, 0.7, legno, n=(2, 1, 4))
        M.asse(-0.01, 0.006, top - 0.045, top + 0.002, -0.7, 0.7, LEGNO_S, storta=0.003)
        M.asse(-0.78, -0.03, 0.03, top - 0.04, 0.25, 0.68, legno)
        M.asse(-0.76, -0.05, 0, 0.03, 0.27, 0.66, PLAST)
        for i, y in enumerate((0.15, 0.37, 0.58)):
            fuori = 0.05 if (v == 'b' and i == 2) else 0
            M.asse(-0.03, fuori, y - 0.09, y + 0.09, 0.265, 0.665, legno, smusso=0.006, storta=0.005)
            if fuori:
                M.asse(-0.3, fuori - 0.01, y - 0.06, y + 0.06, 0.28, 0.65, CARTA)
            M.giro([(fuori, y + 0.02, 0.4), (fuori + 0.022, y + 0.02, 0.41), (fuori + 0.022, y + 0.02, 0.52), (fuori, y + 0.02, 0.53)], 0.006, CROMO, 4)
        for x in (-0.75, -0.05):
            M.asse(x - 0.03, x + 0.03, 0, top - 0.04, -0.68, -0.62, legno)
        M.asse(-0.77, -0.755, 0.3, top - 0.04, -0.62, 0.25, LEGNO_S)
        tubo_catodico(C, -0.34, top, -0.22, 0.38, 0.33, 0.24, 'programma' if v == 'a' else 'desktop')
        tastiera(C, -0.2, top, -0.2, 0.4)
        cornetta(C, -0.17, top, 0.53, P=M, c=(0.42, 0.14, 0.12), g=0.2)
        # le pile di fogli storte, i faldoni, la tazza
        for i in range(2):
            x, z = -0.52 + i * 0.05, 0.16 + i * 0.24
            for j in range(3 + 2 * i):
                y = top + j * 0.016
                M.asse(x - 0.145, x + 0.145, y, y + 0.015, z - 0.1, z + 0.1, scala(CARTA, q.uniform(0.8, 1)), gira=(0, q.uniform(-0.2, 0.2), 0))
            foglio(D, x, top + (3 + 2 * i) * 0.016 + 0.004, z, 1.5 + q.uniform(-0.2, 0.2))
        for i, c in enumerate(((0.18, 0.25, 0.45), (0.45, 0.15, 0.12), (0.2, 0.34, 0.22), (0.15, 0.15, 0.15))[: 4 if v == 'a' else 3]):
            faldone(M, D, -0.79, -0.68, top, 0.4 + i * 0.066, 0.058, q.uniform(0.27, 0.31), c)
        tazza(M, -0.12, top, -0.56, BIANCO, q)
        if v == 'b':
            posacenere(M, -0.32, top, -0.58, q)
        foglio(D, -0.16, top + 0.003, 0.2, 1.9, righe=5)
        C.fine()


def schedario():
    for v, C in robe('schedario', ('chiuso', 'aperto', 'basso'), terra=True, lercio=0.6):
        M, D, q = C.M, C.D, C.q
        g = lambda p: misto((0.43, 0.46, 0.43), RUGGINE, max(0, 0.18 - p.y) * 3 + max(0, noise.noise(p * 4) - 0.35))
        apre = {'chiuso': -1, 'aperto': 2, 'basso': 0}[v]
        M.asse(-0.6, -0.022, 0, 1.32, -0.23, 0.23, g, n=(1, 3, 1), smusso=0.006, spigolo=scala((0.43, 0.46, 0.43), 1.15))
        for i in range(4):
            y = 0.05 + i * 0.315
            o = 0.27 if i == apre else 0.0
            st = 0.02 if (v == 'chiuso' and i == 3) else 0  # uno storto non chiude più
            M.asse(o - 0.024 + st, o + st, y, y + 0.29, -0.215, 0.215, g, smusso=0.007, gira=(st * 1.2, 0, 0))
            M.giro([(o + st, y + 0.2, -0.06), (o + st + 0.024, y + 0.2, -0.05), (o + st + 0.024, y + 0.2, 0.05), (o + st, y + 0.2, 0.06)], 0.008, CROMO, 5)
            D.rett('x+', (o + st + 0.004, y + 0.25, 0), 0.09, 0.038, CARTA, gira=q.uniform(-0.05, 0.05))
            D.nastro('x+', (o + st + 0.006, y + 0.25, 0.03), (o + st + 0.006, y + 0.25, -0.025), 0.007, (0.25, 0.25, 0.4))
            D.rett('x+', (o + st + 0.003, y + 0.2, -0.16), 0.018, 0.018, NERO)
            if o:  # il cassetto, con le cartelle che spuntano
                for s in (-1, 1):
                    M.asse(-0.02, o - 0.02, y + 0.02, y + 0.2, s * 0.2 - 0.004, s * 0.2 + 0.004, scala((0.43, 0.46, 0.43), 0.7))
                M.asse(-0.02, o - 0.02, y + 0.02, y + 0.03, -0.2, 0.2, FERRO_S)
                for k in range(8):
                    x = 0.0 + k * 0.03
                    M.asse(x - 0.006, x + 0.006, y + 0.04, y + 0.24 + q.uniform(0, 0.07), -0.17, 0.17, misto(CARTA, CARTONE, q.uniform(0, 0.8)), gira=(q.uniform(-0.07, 0.07), 0, q.uniform(-0.15, 0.1)))
        for y, z, a in ((0.9, 0.14, 0.05), (0.4, -0.12, 0.07)):
            D.strati('x+', (0.003, y, z), a, a * 0.7, [(1, FERRO_S), (0.7, RUGGINE)], 0.0015, 8)
        # sopra: uno scatolone o i faldoni
        if v == 'chiuso':
            T.scatola_cartone(M, D, -0.32, 1.32, 0.0, 0.34, 0.2, 0.32, 0.12)
        elif v == 'aperto':
            for k in range(3):
                M.asse(-0.45, -0.17, 1.32 + k * 0.05, 1.368 + k * 0.05, -0.17, 0.17, ((0.18, 0.25, 0.45), (0.4, 0.15, 0.12), (0.22, 0.34, 0.22))[k], gira=(0, q.uniform(-0.25, 0.25), 0))
        C.fine()


def distributore():
    for _, C in robe('distributore-bibite', terra=True, lercio=0.6):
        M, D, L, V, q = C.M, C.D, C.L, C.V, C.q
        r = lambda p: misto((0.45, 0.12, 0.11), RUGGINE, max(0, 0.25 - p.y) * 2.5)
        M.asse(-0.8, -0.05, 0.05, 1.85, -0.45, 0.45, r, n=(1, 3, 1), smusso=0.012)
        M.asse(-0.75, -0.06, 0, 0.05, -0.42, 0.42, PLAST)
        # la cornice davanti, il vano illuminato
        z0, z1, y0, y1 = -0.4, 0.15, 0.5, 1.72
        M.asse(-0.05, 0.01, y1, 1.85, -0.45, 0.45, r)
        M.asse(-0.05, 0.01, 0.05, y0, -0.45, 0.45, r, n=(1, 2, 1))
        M.asse(-0.05, 0.01, y0, y1, -0.45, z0, r)
        M.asse(-0.05, 0.01, y0, y1, z1, 0.45, r)
        L.rett('x+', (-0.044, (y0 + y1) / 2, (z0 + z1) / 2), z1 - z0, y1 - y0, lambda p: scala((0.62, 0.66, 0.7), 0.7 + 0.3 * (p.y - y0) / (y1 - y0)))
        for k in range(5):  # i ripiani: qualche posto è vuoto
            y = y0 + 0.03 + k * 0.236
            M.asse(-0.043, 0.004, y - 0.012, y, z0, z1, FERRO)
            for i in range(5):
                if q.random() < 0.72:
                    c = LATTE[(k + i // 2) % 5]
                    z = z0 + 0.065 + i * 0.105
                    M.tornio(-0.012, z, [(0.026, y), (0.031, y + 0.012, c), (0.031, y + 0.1, c), (0.025, y + 0.115, CROMO)], CROMO, 7)
            for i in range(5):
                D.rett('x+', (0.007, y - 0.006, z0 + 0.065 + i * 0.105), 0.04, 0.014, CARTA)
        # la tastiera, la gettoniera, lo sportello, un cartello «non va»
        M.asse(0.005, 0.02, 0.95, 1.45, 0.2, 0.41, PLAST, smusso=0.006)
        for i in range(4):
            for j in range(3):
                M.asse(0.018, 0.026, 1.31 - i * 0.045, 1.342 - i * 0.045, 0.24 + j * 0.048, 0.276 + j * 0.048, (0.5, 0.5, 0.47))
        L.rett('x+', (0.0215, 1.4, 0.305), 0.14, 0.04, (0.5, 0.16, 0.08))
        M.asse(0.018, 0.026, 1.0, 1.1, 0.27, 0.34, CROMO)
        D.rett('x+', (0.028, 1.05, 0.305), 0.008, 0.05, NERO)
        M.asse(0.0, 0.016, 0.16, 0.37, -0.33, 0.12, PLAST, smusso=0.006)
        D.rett('x+', (0.0185, 0.255, -0.105), 0.36, 0.14, NERO)
        D.scritta('RECE', 0.13, 'x+', (0.0135, 1.785, 0), (0.74, 0.7, 0.6), largo=0.7, tremolio=0.01, storta=0.01)
        D.rett('x+', (0.0145, 0.72, 0.3), 0.2, 0.14, CARTA, gira=-0.08)
        D.scritta('LOVEȘTE', 0.034, 'x+', (0.017, 0.735, 0.3), (0.5, 0.12, 0.1), largo=0.17)
        D.scritta('AICI', 0.034, 'x+', (0.017, 0.685, 0.3), (0.5, 0.12, 0.1), largo=0.12)
        for k in range(4):  # e infatti è ammaccato
            D.macchia('x+', (0.0135, 0.42 + q.uniform(-0.05, 0.05), 0.3 + q.uniform(-0.07, 0.07)), 0.05, 0.035, scala((0.45, 0.12, 0.11), 0.6), 8)
        C.fine()


def break_():
    top = 0.9
    for _, C in robe('bancone-break', terra=True, lercio=0.75):
        M, D, L, q = C.M, C.D, C.L, C.q
        M.asse(-0.6, -0.02, 0.08, top, -1.2, 1.2, (0.62, 0.6, 0.53), n=(1, 2, 4))
        M.asse(-0.58, -0.06, 0, 0.08, -1.18, 1.18, PLAST)
        # le ante: una pende, una manca
        for i in range(4):
            z0 = -1.19 + i * 0.6
            if i == 2:
                M.asse(-0.018, -0.014, 0.1, top - 0.05, z0 + 0.03, z0 + 0.55, (0.12, 0.1, 0.08))
                for k in range(3):
                    M.tornio(-0.01 - 0.05, z0 + 0.12 + k * 0.13, [(0.045, 0.12), (0.045, 0.3), (0.016, 0.38), (0.016, 0.42)], (0.24, 0.34, 0.24), 7)
                continue
            g = (0.05, 0, 0) if i == 1 else None
            M.asse(-0.02, 0.0, 0.1, top - 0.04, z0 + 0.012, z0 + 0.578, BEIGE if i else (0.6, 0.6, 0.52), smusso=0.006, gira=g)
            M.tubo((0.006, 0.62, z0 + (0.1 if i % 2 else 0.48)), (0.006, 0.74, z0 + (0.1 if i % 2 else 0.48)), 0.008, CROMO, 5)
        # il piano, col buco del lavello
        p = (0.33, 0.29, 0.25)
        for a, b in ((-1.22, -1.0), (-0.5, 1.22)):
            M.asse(-0.62, 0.02, top, top + 0.04, a, b, p, n=(1, 1, 3))
        M.asse(-0.62, -0.5, top, top + 0.04, -1.0, -0.5, p)
        M.asse(-0.1, 0.02, top, top + 0.04, -1.0, -0.5, p)
        M.asse(-0.62, -0.6, top + 0.04, top + 0.16, -1.22, 1.22, (0.6, 0.62, 0.6))
        # il lavello: la vasca, il rubinetto che gocciola, i piatti in ammollo da una settimana
        ac = lambda p: misto((0.5, 0.5, 0.48), (0.3, 0.22, 0.14), 0.4 + noise.noise(p * 9))
        for a in ((-0.5, -0.49, -1.0, -0.5), (-0.11, -0.1, -1.0, -0.5), (-0.5, -0.1, -1.0, -0.99), (-0.5, -0.1, -0.51, -0.5)):
            M.asse(a[0], a[1], top - 0.09, top + 0.046, a[2], a[3], ac)
        M.asse(-0.5, -0.1, top - 0.095, top - 0.085, -1.0, -0.5, ac)
        D.rett('y+', (-0.3, top - 0.02, -0.75), 0.47, 0.37, (0.3, 0.28, 0.2))
        M.giro([(-0.55, top + 0.04, -0.75), (-0.55, top + 0.28, -0.75), (-0.5, top + 0.33, -0.75), (-0.4, top + 0.32, -0.75), (-0.36, top + 0.26, -0.75)], 0.014, CROMO, 6)
        for s in (-1, 1):
            M.palla(-0.55, top + 0.08, -0.75 + s * 0.09, 0.025, 0.022, 0.025, (0.2, 0.3, 0.5) if s < 0 else (0.5, 0.15, 0.12), 6, 4)
        for i in range(4):
            y = top - 0.02 + i * 0.016
            M.tornio(-0.3 + q.uniform(-0.02, 0.02), -0.86 + q.uniform(-0.02, 0.02), [(0.05, y), (0.095, y + 0.02), (0.05, y + 0.012, (0.5, 0.38, 0.24))], BIANCO, 9)
        for i in range(4):
            tazza(M, -0.4 + (i % 2) * 0.13, top - 0.03 + q.uniform(0, 0.02), -0.68 + (i // 2) * 0.09, q.choice((BIANCO, ARANCIO, NAVY_C)), q)
        # la macchinetta del caffè, con la caraffa
        M.asse(-0.55, -0.42, top + 0.04, top + 0.45, -0.2, 0.1, PLAST, smusso=0.012)
        M.asse(-0.42, -0.24, top + 0.36, top + 0.45, -0.19, 0.09, PLAST, smusso=0.012)
        M.asse(-0.42, -0.24, top + 0.04, top + 0.065, -0.19, 0.09, FERRO_S)
        M.tornio(-0.33, -0.05, [(0.06, top + 0.067), (0.075, top + 0.11), (0.075, top + 0.17, (0.1, 0.06, 0.04)), (0.05, top + 0.23, (0.42, 0.45, 0.44)), (0.055, top + 0.245, PLAST)], (0.09, 0.05, 0.03), 9)
        M.giro([(-0.27, top + 0.22, -0.05), (-0.21, top + 0.21, -0.05), (-0.21, top + 0.12, -0.05), (-0.26, top + 0.1, -0.05)], 0.01, PLAST, 4)
        L.rett('x+', (-0.236, top + 0.4, -0.13), 0.022, 0.022, (0.85, 0.18, 0.08))
        # il microonde, lo sportello unto
        M.asse(-0.58, -0.19, top + 0.045, top + 0.32, 0.4, 0.95, (0.66, 0.64, 0.57), smusso=0.01)
        M.asse(-0.195, -0.175, top + 0.06, top + 0.305, 0.52, 0.94, (0.55, 0.53, 0.47), smusso=0.006)
        D.rett('x+', (-0.172, top + 0.185, 0.73), 0.32, 0.16, (0.1, 0.1, 0.1))
        D.macchia('x+', (-0.169, top + 0.17, 0.68), 0.06, 0.03, (0.3, 0.2, 0.12), 9)
        L.rett('x+', (-0.186, top + 0.27, 0.46), 0.08, 0.03, (0.1, 0.55, 0.3))
        for i in range(2):
            M.tubo((-0.19, top + 0.2 - i * 0.07, 0.46), (-0.172, top + 0.2 - i * 0.07, 0.46), 0.02, FERRO, 7)
        # sopra e accanto: latte, zucchero, noccioli di tè, una lattina, uno straccio
        M.asse(-0.32, -0.25, top + 0.04, top + 0.22, 0.2, 0.27, (0.68, 0.68, 0.62), gira=(0, 0.3, 0))
        M.tornio(-0.42, 0.24, [(0.045, top + 0.04), (0.05, top + 0.14), (0.03, top + 0.155, (0.45, 0.15, 0.12))], (0.55, 0.57, 0.5), 8)
        lattina(M, -0.1, top + 0.04, 1.08, LATTE[1], q)
        lattina(M, -0.2, top + 0.04, 1.12, LATTE[2], q, True)
        M.telo(lambda u, t: (0.025 + 0.012 * math.sin(u * 9) if t > 0.4 else -0.12 + 0.36 * t, top + 0.046 if t <= 0.4 else top + 0.046 - (t - 0.4) * 0.35, 0.02 + u * 0.24), 5, 5, (0.46, 0.42, 0.34), doppio=True)
        D.macchia('y+', (-0.12, top + 0.043, -0.2), 0.09, 0.06, (0.18, 0.11, 0.07), 10)
        for z, l in ((-0.75, 0.35), (0.1, 0.2)):
            D.colata('x+', (0.004, top - 0.06, z), 0.06, l, (0.34, 0.26, 0.17))
        C.fine()


def cartone_pizza(M, D, x, y, z, a, q, c=(0.62, 0.5, 0.34)):
    m = T.giro_xyz((0, a, 0), (x, y, z))
    M.asse(x - 0.2, x + 0.2, y, y + 0.04, z - 0.2, z + 0.2, c, at=m, storta=0.006)
    return m


def pizza():
    for v, C in robe('cartoni-pizza', ('pila', 'aperto', 'pila-b'), lercio=0.7):
        M, D, q = C.M, C.D, C.q
        c = (0.62, 0.5, 0.34)
        if v == 'aperto':
            # la vasca coi bordi, il coperchio alzato, mezza pizza e le croste
            M.asse(-0.2, 0.2, 0, 0.006, -0.2, 0.2, c)
            for a in ((-0.2, 0.2, -0.2, -0.194), (-0.2, 0.2, 0.194, 0.2), (0.194, 0.2, -0.2, 0.2), (-0.2, -0.194, -0.2, 0.2)):
                M.asse(a[0], a[1], 0, 0.042, a[2], a[3], scala(c, 0.92))
            g = T.giro_xyz((0, 0, 0.32), (-0.2, 0.04, 0))
            M.asse(-0.205, -0.199, 0.04, 0.44, -0.2, 0.2, scala(c, 1.05), at=g)
            D.macchia('x+', g @ Vector((-0.19, 0.22, 0.03)), 0.1, 0.09, (0.45, 0.32, 0.18), 10)
            D.macchia('y+', (0.0, 0.009, 0.0), 0.16, 0.16, (0.46, 0.33, 0.18), 11, 0.12)
            for k, (da, a) in enumerate(((0.5, 1.25), (1.35, 2.1), (3.6, 4.3))):
                n = 4
                ox, oz = (0.015 * math.cos((da + a) / 2), 0.015 * math.sin((da + a) / 2)) if k < 2 else (0.03, -0.02)
                arco = [(ox + 0.165 * math.cos(da + (a - da) * i / n), oz + 0.165 * math.sin(da + (a - da) * i / n)) for i in range(n + 1)]
                pts = [(ox, 0.012, oz)] + [(p[0], 0.012, p[1]) for p in arco] + [(ox, 0.022, oz)] + [(p[0], 0.024, p[1]) for p in arco]
                j = n + 2
                M.facce(pts, [(j, *[j + i for i in range(n + 1, 0, -1)]), (0, j, j + 1, 1), (0, n + 1, j + n + 1, j)], (0.7, 0.45, 0.18))
                M.giro([(p[0], 0.022, p[1]) for p in arco], 0.014, (0.55, 0.36, 0.17), 5)
                for i in range(3):
                    t, r = da + (a - da) * (0.25 + 0.25 * i), 0.07 + 0.03 * (i % 2)
                    D.macchia('y+', (ox + r * math.cos(t), 0.0275, oz + r * math.sin(t)), 0.017, 0.017, (0.5, 0.13, 0.08), 7, 0.1)
            M.giro([(-0.12, 0.02, -0.12), (-0.06, 0.02, -0.15), (0.0, 0.02, -0.15)], 0.013, (0.5, 0.33, 0.17), 5)
            M.palla(0.13, 0.03, -0.12, 0.04, 0.028, 0.035, (0.74, 0.72, 0.66), 6, 4)
        else:
            n = 6 if v == 'pila' else 4
            for i in range(n):
                x, z, a = q.uniform(-0.025, 0.035), q.uniform(-0.025, 0.035), q.uniform(-0.22, 0.22)
                m = cartone_pizza(M, D, x, i * 0.0425, z, a, q, scala(c, q.uniform(0.88, 1.08)))
                D.nastro('x+', m @ Vector((x + 0.2035, i * 0.0425 + 0.026, z + 0.18)), m @ Vector((x + 0.2035, i * 0.0425 + 0.026, z - 0.18)), 0.003, scala(c, 0.5))
            o = Vector((x, n * 0.0425 + 0.002, z))
            D.scritta('PIZZA', 0.085, 'y+', o + Vector((-0.06, 0, 0)), (0.5, 0.14, 0.1), largo=0.3)
            D.macchia('y+', o + Vector((0.09, 0, 0.04)), 0.07, 0.05, (0.44, 0.32, 0.18), 10)
            if v == 'pila-b':
                lattina(M, 0.04, n * 0.0425, -0.1, LATTE[3], q)
        C.fine(0.5)


def sparse():
    for v, C in robe('lattine-sparse', ('7', '10', '13'), lercio=0.7):
        M, D, q = C.M, C.D, C.q
        r = int(v) / 10
        n = {'7': 6, '10': 8, '13': 11}[v]
        for i in range(n):
            a, d = i * 2.4 + q.uniform(-0.4, 0.4), math.sqrt((i + 0.4) / n) * r
            x, z = math.cos(a) * d, math.sin(a) * d
            k = i % 5
            if k in (0, 3):
                lattina(M, x, 0, z, LATTE[q.randrange(5)], q, True)
            elif k == 1:
                foglio(D, x, 0.004, z, q.uniform(0, 3), scala(CARTA, 0.85))
            elif k == 2:  # un foglio appallottolato
                M.palla(x, 0.03, z, 0.036, 0.03, 0.033, CARTA, 5, 4, at=lambda p: p + Vector((noise.noise(p * 40), noise.noise(p * 40 + Vector((9, 0, 0))), noise.noise(p * 40 + Vector((0, 9, 0))))) * 0.012)
            else:  # il sacchetto delle patatine
                g = q.uniform(0, 3)
                M.telo(lambda u, t: (x + math.cos(g) * (u - 0.5) * 0.19 - math.sin(g) * (t - 0.5) * 0.14, 0.008 + 0.03 * math.sin(u * math.pi) * math.sin(t * math.pi) + 0.008 * math.sin(u * 14 + t * 9), z + math.sin(g) * (u - 0.5) * 0.19 + math.cos(g) * (t - 0.5) * 0.14)[:3], 4, 3, ((0.62, 0.5, 0.16), (0.5, 0.15, 0.12))[i % 2], doppio=True)
        if v != '7':
            M.tornio(-0.15, 0.1, [(0.03, 0.0), (0.04, 0.09), (0.035, 0.09), (0.028, 0.01)], (0.68, 0.66, 0.6), 8, at=T.giro_xyz((1.5, 0.6, 0), (-0.15, 0.03, 0.1)))
        C.fine()


def cavi():
    for v, C in robe('groviglio-cavi', ('a', 'b', 'corto'), lercio=0.6):
        M, D, L, q = C.M, C.D, C.L, C.q
        l = 1 if v == 'corto' else 2
        # ogni cavo entra ed esce allo stesso posto: i pezzi si mettono in fila
        for i in range(5):
            x0 = (i - 2) * 0.07
            n = 4 * l + 1
            ps = []
            for k in range(n + 1):
                t = k / n
                f = math.sin(math.pi * t)
                ps.append((x0 + f * q.uniform(-0.16, 0.16), 0.009 + 0.012 * (i % 3) * f, -l / 2 + l * t + (0 if k in (0, n) else q.uniform(-0.04, 0.04))))
            M.giro(ps, 0.008, (PLAST, (0.55, 0.53, 0.47), (0.2, 0.22, 0.36), PLAST, (0.42, 0.4, 0.35))[i], 4, tappi=False)
        z = q.uniform(-0.3, 0.3) * l / 2
        g = T.giro_xyz((0, q.uniform(-0.3, 0.3), 0), (0, 0, z))
        M.asse(-0.032, 0.032, 0.0, 0.042, z - 0.19, z + 0.19, (0.62, 0.6, 0.52), smusso=0.006, at=g)  # la ciabatta
        for k in range(5):
            zz = z - 0.13 + k * 0.062
            if k in (0, 2, 3):
                M.asse(-0.02, 0.02, 0.042, 0.082, zz - 0.02, zz + 0.02, PLAST, smusso=0.006, at=g)
                e = g @ Vector((0.0, 0.08, zz))
                M.giro([e, e + Vector((0.05, 0.03, 0.01)), e + Vector((0.14, -0.05, 0.04)), e + Vector((0.2, -0.07, -0.02 + 0.06 * k))], 0.007, PLAST, 4, tappi=False)
            else:
                D.rett('y+', g @ Vector((0, 0.044, zz)), 0.032, 0.032, (0.2, 0.2, 0.2))
        L.rett('y+', g @ Vector((0, 0.045, z + 0.165)), 0.016, 0.022, (0.9, 0.2, 0.1))
        if v != 'a':
            for k in range(2):  # un rotolo legato
                M.cerchio((0.14, 0.012 + k * 0.014, -0.3), 0.075 + k * 0.006, 0.007, (0.5, 0.48, 0.42), 'y', 3, 11)
        C.fine(0.8)


def server():
    for v, C in robe('armadio-server', ('a', 'b'), terra=True, lercio=0.5):
        M, D, L, q = C.M, C.D, C.L, C.q
        for a in ((-0.8, -0.03, 0, 1.9, -0.3, -0.275), (-0.8, -0.03, 0, 1.9, 0.275, 0.3), (-0.8, -0.03, 1.86, 1.9, -0.3, 0.3), (-0.8, -0.775, 0, 1.9, -0.3, 0.3), (-0.8, 0, 0, 0.12, -0.3, 0.3)):
            M.asse(*a, PLAST, n=(1, 2, 1))
        for a in ((1.82, 1.9, -0.3, 0.3), (0.12, 1.82, -0.3, -0.265), (0.12, 1.82, 0.265, 0.3)):
            M.asse(-0.03, 0, *a, (0.16, 0.16, 0.17), smusso=0.004)
        y = 0.15
        k = 0
        while y < 1.7:
            h = (0.09, 0.135, 0.18, 0.09)[(k + (v == 'b')) % 4]
            buco = k in ((5,) if v == 'a' else (3, 8))
            if buco:
                M.asse(-0.5, -0.45, y, y + h, -0.26, 0.26, (0.05, 0.05, 0.05))
            else:
                x = -0.02 - q.uniform(0, 0.03)
                c = (0.2, 0.2, 0.21) if k % 3 else (0.42, 0.4, 0.34)
                M.asse(-0.5, x, y + 0.004, y + h - 0.004, -0.262, 0.262, c)
                for i in range(4):  # le feritoie
                    D.rett('x+', (x + 0.003, y + h * (0.25 + 0.17 * i), -0.13), 0.2, h * 0.07, (0.05, 0.05, 0.05))
                for i in range(6):
                    if q.random() < 0.7:
                        L.rett('x+', (x + 0.004, y + h * (0.35 if i % 2 else 0.65), 0.03 + (i // 2) * 0.03), 0.014, 0.014, (0.2, 0.85, 0.3) if q.random() < 0.7 else (0.9, 0.45, 0.1))
                for s in (-1, 1):
                    M.tubo((x, y + h / 2 - 0.02, s * 0.245), (x + 0.012, y + h / 2 + 0.02, s * 0.245), 0.005, CROMO, 4)
            y += h + 0.006
            k += 1
        # i cavi di rete che scappano fuori
        for i in range(6):
            a, b = 0.35 + q.uniform(0, 0.4), 1.0 + q.uniform(0, 0.55)
            z = 0.14 + i * 0.018
            M.giro([(-0.02, b, z), (0.012, b - 0.03, z + 0.02), (0.018, (a + b) / 2, 0.25 - 0.004 * i), (0.012, a + 0.03, z + 0.01), (-0.02, a, z)], 0.005, ((0.2, 0.28, 0.5), (0.55, 0.52, 0.45), (0.6, 0.48, 0.15), (0.45, 0.14, 0.12))[i % 4], 4, tappi=False)
        D.rett('x+', (0.003, 1.86, 0.1), 0.18, 0.045, CARTA, gira=0.04)
        D.scritta('NU STINGE', 0.026, 'x+', (0.0055, 1.86, 0.1), (0.5, 0.12, 0.1), largo=0.16)
        if v == 'b':  # il ventilatore da tavolo appoggiato sopra, che fa da impianto
            M.tornio(-0.3, 0, [(0.09, 1.9), (0.08, 1.92), (0.015, 1.935), (0.015, 2.02)], (0.6, 0.58, 0.5), 9)
            M.cerchio((-0.27, 2.12, 0), 0.125, 0.007, CROMO, 'x', 4, 12)
            for i in range(6):
                a = math.pi * i / 6
                d = Vector((0, math.cos(a), math.sin(a))) * 0.125
                M.tubo(Vector((-0.25, 2.12, 0)) - d, Vector((-0.25, 2.12, 0)) + d, 0.003, CROMO, 3, tappi=False)
            for i in range(3):
                a = 2 * math.pi * i / 3
                M.asse(-0.285, -0.279, 2.13, 2.225, -0.035, 0.035, (0.25, 0.36, 0.42), at=T.giro_xyz((a, 0, 0), (-0.28, 2.12, 0)))
        C.fine()


def lavagna():
    for v, C in robe('lavagna-tattica', ('a', 'b'), terra=True, lercio=0.5):
        M, D, q = C.M, C.D, C.q
        for z in (-0.75, 0.75):
            M.tubo((0, 0.06, z), (0, 1.9, z), 0.02, FERRO, 7)
            M.asse(-0.25, 0.25, 0.05, 0.085, z - 0.02, z + 0.02, FERRO, smusso=0.005)
            for x in (-0.23, 0.23):
                M.tubo((x, 0.026, z - 0.012), (x, 0.026, z + 0.012), 0.026, PLAST, 8)
        M.tubo((0, 0.35, -0.75), (0, 0.35, 0.75), 0.014, FERRO, 5)
        M.asse(-0.016, 0.016, 0.92, 1.88, -0.78, 0.78, lambda p: misto((0.74, 0.74, 0.7), (0.55, 0.56, 0.6), 0.4 + noise.noise(Vector((0, p.y * 3, p.z * 3)))), n=(1, 4, 6))
        for y in (0.9, 1.88):
            M.asse(-0.022, 0.024, y, y + 0.025, -0.8, 0.8, CROMO)
        for z in (-0.8, 0.775):
            M.asse(-0.022, 0.024, 0.9, 1.905, z, z + 0.025, CROMO)
        M.asse(0.02, 0.075, 0.89, 0.9, -0.4, 0.4, CROMO)  # la vaschetta coi pennarelli
        for i, c in enumerate(((0.55, 0.13, 0.1), (0.15, 0.2, 0.5), (0.1, 0.1, 0.1))):
            M.tubo((0.05, 0.909, -0.28 + i * 0.16), (0.045, 0.909, -0.17 + i * 0.16), 0.008, c, 5)
        M.asse(0.03, 0.07, 0.9, 0.925, 0.2, 0.3, (0.3, 0.26, 0.22))
        R, B, K = (0.6, 0.13, 0.1), (0.14, 0.2, 0.52), (0.12, 0.12, 0.13)
        X = 0.021

        def riga(ps, c, sp=0.011, punta=False):
            for a, b in zip(ps, ps[1:]):
                D.nastro('x+', (X, *a), (X, *b), sp, c)
            if punta:
                a, b = Vector((X, *ps[-2])), Vector((X, *ps[-1]))
                d = (b - a).normalized()
                for s in (-1, 1):
                    e = Vector((X, b.y - d.y * 0.06 + s * d.z * 0.04, b.z - d.z * 0.06 - s * d.y * 0.04))
                    D.nastro('x+', e, b, sp, c)

        def giro(y, z, r, c, n=11):
            riga([(y + r * math.sin(2 * math.pi * i / n) * q.uniform(0.92, 1.08), z + r * math.cos(2 * math.pi * i / n)) for i in range(n + 1)], c)
        D.macchia('x+', (0.0185, 1.3, 0.3), 0.3, 0.16, (0.62, 0.62, 0.66), 11)  # cancellato male
        if v == 'a':
            riga([(1.75, 0.65), (1.75, 0.1), (1.55, 0.1), (1.55, -0.2), (1.78, -0.2), (1.78, -0.65), (1.1, -0.65), (1.1, -0.1), (1.28, -0.1)], K)
            riga([(1.75, 0.65), (1.05, 0.65), (1.05, 0.2), (1.3, 0.2)], K)
            for t, y, z in (('A', 1.65, 0.42), ('B', 1.25, -0.42)):
                giro(y, z, 0.085, R)
                D.scritta(t, 0.09, 'x+', (X, y, z), R, storta=0.12)
            riga([(1.12, 0.45), (1.35, 0.42), (1.48, 0.44)], B, punta=True)
            riga([(1.14, 0.3), (1.4, 0.05), (1.44, -0.3), (1.36, -0.36)], B, punta=True)
            for y, z in ((1.12, 0.5), (1.15, 0.35), (1.62, -0.45), (1.5, -0.52)):
                for s in (-1, 1):
                    riga([(y - 0.025, z - s * 0.025), (y + 0.025, z + s * 0.025)], B if z > 0 else R)
            D.scritta('REPEDE!', 0.075, 'x+', (X, 0.99, 0.35), R, storta=0.12, largo=0.45)
        else:
            D.scritta('PLAN', 0.1, 'x+', (X, 1.77, 0.45), K, storta=0.08)
            for i, t in enumerate(('1 SCARA', '2 FUM', '3 STRIGI', '4 FUGI')):
                D.scritta(t, 0.065, 'x+', (X, 1.6 - i * 0.12, 0.42), (B, B, R, K)[i], storta=0.07, largo=0.5)
            riga([(1.36, 0.68), (1.36, 0.2)], R)
            riga([(1.7, -0.1), (1.7, -0.65), (1.2, -0.65), (1.2, -0.1), (1.7, -0.1)], K)
            riga([(1.45, -0.1), (1.45, -0.35)], K)
            giro(1.58, -0.5, 0.06, R)
            riga([(1.1, 0.0), (1.32, -0.02), (1.32, -0.3), (1.52, -0.42)], B, punta=True)
            riga([(1.0, -0.2), (1.04, -0.35), (1.0, -0.5), (1.07, -0.62)], R)
        C.fine(0.5)


def mensola():
    for v, C in robe('mensola-coppe', ('a', 'b'), lercio=0.7):
        M, D, q = C.M, C.D, C.q
        M.asse(0, 0.28, -0.03, 0, -0.7, 0.7, LEGNO_S, smusso=0.006, storta=0.006)
        for z in (-0.5, 0.5):
            M.giro([(0.004, -0.16, z), (0.02, -0.03, z), (0.2, -0.032, z)], 0.009, FERRO_S, 4)
            M.tubo((0.01, -0.14, z), (0.17, -0.034, z), 0.007, FERRO_S, 4)
        n = 5 if v == 'a' else 3
        for i in range(n):
            coppa(M, D, 0.13 + q.uniform(-0.02, 0.02), 0, -0.55 + i * 1.1 / (n - 1), (0.36, 0.22, 0.3, 0.2, 0.26)[i], q)
        if v == 'b':  # una foto in cornice e una coppa caduta
            M.asse(0.08, 0.095, 0.0, 0.18, -0.36, -0.2, LEGNO, gira=(0, 0, 0.15))
            D.rett('x+', (0.103, 0.09, -0.28), 0.12, 0.14, (0.5, 0.46, 0.38), gira=0)
            for k in range(3):
                D.macchia('x+', (0.107, 0.075, -0.315 + k * 0.035), 0.013, 0.035, NAVY_C, 7, 0.1)
        # la polvere davanti e la medaglia appesa
        D.rett('y+', (0.23, 0.003, 0), 1.3, 0.06, (0.42, 0.37, 0.31))
        M.giro([(0.284, -0.01, 0.3), (0.286, -0.13, 0.325), (0.284, -0.01, 0.35)], 0.005, (0.45, 0.14, 0.12), 3)
        M.tubo((0.28, -0.15, 0.325), (0.29, -0.15, 0.325), 0.028, (0.6, 0.46, 0.18), 9)
        C.fine()


ASSETS = {'telefono-scrivania': telefono, 'pc-anni90': pc, 'bancone-reception': reception, 'porta-vetri': porta, 'insegna-ufficio-navi': insegna,
          'postazione-computer': postazione, 'sedia-ufficio': sedia, 'manifesto-tattico': manifesto, 'scrivania-ufficio': scrivania, 'schedario': schedario,
          'distributore-bibite': distributore, 'bancone-break': break_, 'cartoni-pizza': pizza, 'lattine-sparse': sparse, 'groviglio-cavi': cavi,
          'armadio-server': server, 'lavagna-tattica': lavagna, 'mensola-coppe': mensola}
