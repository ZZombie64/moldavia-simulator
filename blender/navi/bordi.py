# I bordi e il porto di Navi (26 dicembre): posti di blocco, barriere, rete, container, macerie; il ponte, la banchina, la
# bitta, il cartello della città. Roba lasciata fuori vent'anni: ruggine, botte, toppe. Misure, attacchi fra un pezzo e
# l'altro e scatole d'urto sono quelli di prima (assets/catalog/navi/confini.ts e porto.ts: gli urti restano lì).
#   blender -b --factory-startup --python blender/casa/rifai.py -- bordi [id ...]
import math, random
import povero as T
from mathutils import Vector, noise
from povero import Pezzo, misto, scala, ruggine, FERRO, FERRO_S, RUGGINE, RUGGINE_C, NERO, LEGNO, LEGNO_S, LEGNO_C, CARTONE, MUFFA

ROSSO, ROSSO_V = (0.55, 0.12, 0.09), (0.48, 0.22, 0.18)
BIANCO, BIANCO_V = (0.8, 0.78, 0.7), (0.66, 0.63, 0.56)
CEM, CEM_S, CEM_C = (0.56, 0.54, 0.49), (0.4, 0.39, 0.35), (0.66, 0.64, 0.58)
MIL, MIL_S = (0.4, 0.48, 0.52), (0.28, 0.34, 0.37)
VETRO = (0.42, 0.52, 0.55)
TERRA, TERRA_S, TERRA_C = (0.33, 0.26, 0.18), (0.24, 0.19, 0.13), (0.42, 0.34, 0.24)
PIETRA, PIETRA_S = (0.5, 0.48, 0.43), (0.36, 0.35, 0.32)
ASFALTO, ASFALTO_S = (0.23, 0.23, 0.23), (0.16, 0.16, 0.165)
ALGA = (0.2, 0.26, 0.15)


class Cosa:
    """una variante di un asset: il corpo, le cose piatte, il vetro, le luci"""

    def __init__(self, r, col, seme, lercio=0.6, terra=True):
        self.r, self.col, self.q = r, col, random.Random(seme)
        self.M = Pezzo(seme, lercio, terra=terra)
        self.D, self.V, self.L = Pezzo(seme + 1, 0.3, terra=False), Pezzo(seme + 2, 0.2, terra=False), Pezzo(seme + 3, 0, terra=False)

    def fine(self, liscio=0.6):
        for P, n, l in ((self.M, 'corpo', liscio), (self.D, 'piatto_segni', 0), (self.V, 'vetro_lastre', 0), (self.L, 'luce_spie', 0)):
            if P.bm.verts:
                P.fai(n, self.r, self.col, l)


def cose(aid, varianti=(None,), **kw):
    for i, (v, r, col) in enumerate(T.radici(aid, varianti)):
        yield v, Cosa(r, col, sum(map(ord, aid)) % 97 + i * 11, **kw)


def estruso(P, profilo, z0, z1, n, c, trema=0.0, fissi=True):
    """un profilo chiuso [(x, y)] tirato lungo z; trema: quanto ballano i punti (gli estremi no, se fissi)"""
    k = len(profilo)
    vs = []
    for i in range(n + 1):
        z = z0 + (z1 - z0) * i / n
        for x, y in profilo:
            f = 0 if fissi and i in (0, n) or y <= 0.001 else trema
            vs.append((x + P.r.uniform(-f, f), y + P.r.uniform(-f, f) * 0.6, z))
    fs = [(i * k + j, (i + 1) * k + j, (i + 1) * k + (j + 1) % k, i * k + (j + 1) % k) for i in range(n) for j in range(k)]
    fs += [tuple(range(k)), tuple(n * k + j for j in reversed(range(k)))]
    import bmesh
    bmesh.ops.recalc_face_normals(P.bm, faces=P.facce(vs, fs, c))


# ============================================================ posto di blocco
def transenna():
    for _, C in cose('transenna-milizia', lercio=0.7):
        M, D, q = C.M, C.D, C.q
        for i in range(6):
            z = -1.2 + i * 0.4
            M.asse(-0.03, 0.03, 0.85 + q.uniform(-0.006, 0.006), 1.1 + q.uniform(-0.006, 0.006), z, z + 0.4, ROSSO if i % 2 else BIANCO)
        M.asse(-0.025, 0.025, 0.44, 0.6, -1.08, 1.02, LEGNO, storta=0.02, n=(1, 1, 3))
        for z in (-1.08, 1.08):
            for s in (-1, 1):
                M.asse(s * 0.12 - 0.025, s * 0.12 + 0.025, -0.01, 1.07, z - 0.03, z + 0.03, LEGNO, gira=(0, 0, s * 0.22), storta=0.012)
            M.asse(-0.21, 0.21, 0.19, 0.25, z - 0.05, z - 0.02, LEGNO_S, storta=0.02)
        # una gamba rotta e steccata col fil di ferro
        M.asse(0.13, 0.17, 0.2, 0.62, 1.11, 1.15, LEGNO_C, gira=(0, 0, 0.22))
        for y in (0.28, 0.33, 0.52):
            M.cerchio((0.15, y, 1.1), 0.055, 0.006, FERRO_S, 'y', 3, 7)
        for s, l in ((1, 'x+'), (-1, 'x-')):
            for z in (-0.95, -0.3, 0.42, 1.0):
                D.macchia(l, (s * 0.034, q.uniform(0.9, 1.05), z), q.uniform(0.05, 0.12), 0.035, LEGNO_C, 7, 0.45)
            for z in (-1.08, 1.08):
                for y in (0.92, 1.03):
                    D.macchia(l, (s * 0.036, y, z), 0.012, 0.012, RUGGINE, 5, 0.1)
                    D.colata(l, (s * 0.035, y, z), 0.014, 0.07, RUGGINE)
            D.scritta('MILIȚIA', 0.085, l, (s * 0.029, 0.52, 0), BIANCO_V, tremolio=0.04)
        C.fine(0)


def jersey():
    for _, C in cose('new-jersey', lercio=0.8):
        M, D, q = C.M, C.D, C.q
        P = [(-0.3, 0), (-0.3, 0.14), (-0.135, 0.4), (-0.125, 0.8), (-0.09, 0.85), (0.09, 0.85), (0.125, 0.8), (0.135, 0.4), (0.3, 0.14), (0.3, 0)]
        estruso(M, P, -1.5, 1.5, 9, lambda p: misto(CEM, MUFFA, max(0, 0.45 - p.y) * 0.9), 0.011)
        # uno spigolo saltato, col tondino di fuori
        M.palla(0.1, 0.82, -1.08, 0.075, 0.06, 0.16, CEM_S, 6, 4)
        M.giro([(0.12, 0.8, -1.3), (0.155, 0.84, -1.14), (0.15, 0.82, -0.95), (0.1, 0.78, -0.86)], 0.009, RUGGINE, 4)
        M.palla(-0.2, 0.2, 1.1, 0.1, 0.06, 0.18, CEM_S, 6, 4)
        for z in (-0.8, 0.8):  # le staffe per alzarla
            M.giro([(0, 0.84, z - 0.09), (0, 0.93, z - 0.06), (0, 0.935, z + 0.05), (0, 0.84, z + 0.09)], 0.012, RUGGINE, 5)
        for s, l in ((1, 'x+'), (-1, 'x-')):
            for i in range(5):
                if (i, s) in ((2, 1), (4, -1)):
                    continue  # qui la vernice se n'è andata
                z = -1.2 + i * 0.6
                w = q.uniform(0.3, 0.52)
                D.rett(l, (s * 0.146, 0.62, z), w, q.uniform(0.09, 0.13), ROSSO_V if i % 2 else BIANCO_V, gira=q.uniform(-0.03, 0.03))
            D.macchia(l, (s * 0.147, 0.6, s * 0.1), 0.34, 0.05, NERO, 9, 0.6)  # la strisciata di un paraurti
            for z in (-0.6, 0.3, 1.2):
                D.colata(l, (s * 0.146, 0.8, z + s * 0.1), 0.05, 0.3, scala(CEM_S, 0.8))
        C.fine(0.5)


def sbarra():
    L, Y = 6.5, 1.0
    for _, C in cose('sbarra-blocco', lercio=0.6):
        M, D, q = C.M, C.D, C.q
        M.asse(-0.3, 0.3, 0, 0.12, -0.3, 0.3, CEM, n=(2, 1, 2), storta=0.03)
        M.asse(-0.1, 0.1, 0.12, 1.16, -0.1, 0.1, ruggine(MIL_S, 0.1, 0.7), n=(1, 4, 1), smusso=0.012)
        M.tubo((-0.16, Y, 0), (0.16, Y, 0), 0.07, FERRO_S, 8)
        for s in (-1, 1):
            M.tubo((s * 0.16, Y, 0), (s * 0.18, Y, 0), 0.035, RUGGINE_C, 6)
        # il contrappeso: un secchio di cemento legato col fil di ferro
        M.tubo((0, Y, 0.05), (0, Y + 0.02, -0.72), 0.045, FERRO, 6)
        M.tornio(0, -0.6, [(0.1, Y - 0.38), (0.14, Y - 0.06)], ruggine((0.42, 0.45, 0.42), Y - 0.4, Y), 9)
        M.tornio(0, -0.6, [(0.128, Y - 0.06), (0.05, Y - 0.03)], CEM_C, 9)
        for z in (-0.66, -0.55):
            M.giro([(-0.13, Y - 0.12, z), (-0.05, Y + 0.05, z), (0.05, Y + 0.05, z + 0.02), (0.13, Y - 0.12, z)], 0.006, FERRO_S, 3)
        # la sbarra, che pende un po' in mezzo
        piega = lambda z: Y - 0.035 * math.sin(math.pi * z / L)
        n = 13
        for i in range(n):
            a, b = 0.05 + i * (L - 0.05) / n, 0.05 + (i + 1) * (L - 0.05) / n
            c = BIANCO if i % 2 else ROSSO
            M.tubo((0, piega(a), a), (0, piega(b), b), 0.052, c if i != 7 else misto(c, RUGGINE, 0.5), 7)
        M.tubo((0, piega(3.9) - 0.002, 3.78), (0, piega(4.1) - 0.002, 4.12), 0.06, FERRO, 7)  # rappezzata con un manicotto
        # l'appoggio in fondo
        M.asse(-0.2, 0.2, 0, 0.05, L - 0.42, L - 0.08, CEM_S, storta=0.02)
        M.tubo((0, 0.03, L - 0.25), (0.01, Y - 0.1, L - 0.25), 0.035, ruggine(FERRO, 0, 0.8), 6)
        M.giro([(-0.1, Y + 0.08, L - 0.25), (-0.08, Y - 0.06, L - 0.25), (0, Y - 0.1, L - 0.25), (0.08, Y - 0.06, L - 0.25), (0.1, Y + 0.08, L - 0.25)], 0.016, FERRO, 5)
        # il cartello di latta appeso col filo
        z = L * 0.5
        for s in (-1, 1):
            M.tubo((0, piega(z) - 0.04, z + s * 0.22), (0, Y - 0.16, z + s * 0.24), 0.005, FERRO_S, 3)
        M.asse(-0.008, 0.008, Y - 0.46, Y - 0.14, z - 0.32, z + 0.32, ruggine(BIANCO, Y - 0.5, Y - 0.2, 0.6), storta=0.012)
        for s, l in ((1, 'x+'), (-1, 'x-')):
            D.scritta('STOP', 0.17, l, (s * 0.022, Y - 0.3, z), ROSSO, grossa=0.02, tremolio=0.05)
        C.fine(0.7)


def garitta():
    import edifici as E
    H, W = 2.45, 1.2
    C = E.Casa('garitta-milizia', 41, W, W, MIL)
    M, I, D, V, q = C.M, C.I, C.D, C.V, C.q
    # lamiera a doghe su un telaio, due pannelli di compensato dove è marcita
    c = lambda p: misto(MIL, RUGGINE, max(0, 0.55 - p.y) * 0.9)
    M.asse(-W, W, 0, H, -W, W, c, n=(1, 5, 1))
    for lato in ('x+', 'x-', 'z+', 'z-'):
        for i in range(8):
            t = -W + 0.15 + i * (2 * W - 0.3) / 7
            if lato == 'x-' and abs(t) < 0.55:
                continue
            C.b(M, lato, 0, 0.022, 0.02, 1.0, t - 0.03, t + 0.03, c)
            C.b(M, lato, 0, 0.022, 2.12, H, t - 0.03, t + 0.03, c)
        C.b(M, lato, 0, 0.03, 2.2, 2.3, -W - 0.02, W + 0.02, BIANCO_V)
    for lato, t, w in (('x+', 0, 1.75), ('z+', 0.3, 1.25), ('z-', 0.3, 1.25)):
        C.b(I, lato, -0.01, 0.05, 1.05, 2.1, t - w / 2, t + w / 2, scala(MIL_S, 1.1))
        n = 3 if w > 1.5 else 2
        for i in range(n):
            a = t - w / 2 + 0.06 + i * (w - 0.06) / n
            b = a + (w - 0.06) / n - 0.06
            o = C.p(lato, 0.056, 1.575, (a + b) / 2)
            if lato == 'z-' and i == 1:  # un vetro rotto, tappato
                I.rett(lato, o, b - a, 0.93, CARTONE)
                D.nastro(lato, C.p(lato, 0.062, 1.25, a), C.p(lato, 0.062, 1.95, b), 0.06)
            else:
                V.rett(lato, o, b - a, 0.93, VETRO)
        C.b(I, lato, 0, 0.12, 1.0, 1.06, t - w / 2 - 0.08, t + w / 2 + 0.08, MIL_S, storta=0.012)
    # la porta: un'altra tinta, col lucchetto
    C.b(I, 'x-', 0, 0.04, 0.05, 2.1, -0.45, 0.45, LEGNO, storta=0.01, n=(1, 3, 1))
    for y in (0.35, 1.7):
        C.b(I, 'x-', 0.04, 0.06, y, y + 0.1, -0.42, 0.42, LEGNO_S, storta=0.01)
    C.b(I, 'x-', 0.04, 0.09, 1.0, 1.05, 0.25, 0.37, FERRO)
    I.palla(-W - 0.075, 0.94, 0.33, 0.03, 0.04, 0.03, (0.6, 0.5, 0.25), 6, 4)
    M.asse(-W - 0.55, -W, 0, 0.08, -0.5, 0.5, CEM, storta=0.03)
    # il tetto di cartone catramato coi sassi sopra, il tubo della stufa, il lampeggiante spento
    M.asse(-W - 0.25, W + 0.25, H, H + 0.13, -W - 0.25, W + 0.25, (0.24, 0.23, 0.22), n=(3, 1, 3), storta=0.05)
    for x, z in ((-1.1, 0.9), (0.9, -1.1), (1.0, 0.95)):
        T.mattone(M, x, H + 0.13, z, q.uniform(0, 3))
    I.giro([(-0.8, 1.9, -W - 0.02), (-0.8, 1.92, -W - 0.2), (-0.8, H + 0.75, -W - 0.2)], 0.055, lambda p: misto(FERRO, RUGGINE, 0.55 + 0.4 * math.sin(p.y * 5)), 7)
    I.tornio(-0.8, -W - 0.2, [(0.11, H + 0.78), (0.0, H + 0.9)], RUGGINE, 7)
    I.post(0, 0, H + 0.12, H + 0.2, 0.11, FERRO_S, seg=9)
    V.tornio(0, 0, [(0.09, H + 0.2), (0.09, H + 0.31), (0.05, H + 0.37)], (0.1, 0.17, 0.38), 9)
    D.scritta('MILIȚIA', 0.15, 'x+', (W + 0.034, 0.72, 0.1), BIANCO_V, tremolio=0.03, largo=1.5)
    for lato, t, y in (('x+', 0.95, 0.35), ('z+', -0.8, 0.4), ('z-', 0.9, 0.3), ('x-', -0.9, 0.5)):
        D.strati(lato, C.p(lato, 0.026, y, t), 0.2, 0.26, [(1, scala(MIL_S, 0.8)), (0.8, RUGGINE), (0.5, RUGGINE_C)], 0.003, 10)
    for lato, t in (('x+', -0.95), ('z+', 0.9), ('z-', -0.5), ('z+', -0.4)):
        D.colata(lato, C.p(lato, 0.032, 2.2, t), 0.08, 0.7, RUGGINE)
    C.fine()


def cartello_alt():
    for _, C in cose('cartello-alt', lercio=0.5):
        M, D, q = C.M, C.D, C.q
        Y = 1.78
        M.tubo((-0.075, 0, 0.02), (-0.05, 2.15, -0.02), 0.032, ruggine(FERRO, 0, 1), 7)
        M.tornio(-0.075, 0.02, [(0.16, 0), (0.12, 0.05), (0.05, 0.07)], CEM_S, 7)
        # il disco di latta, con una botta sul bordo
        n = 16
        orlo = [1 - 0.1 * max(0, math.cos(2 * math.pi * i / n - 2.2)) ** 6 for i in range(n)]
        for x, r, c in ((-0.012, 0.42, BIANCO), (0.0, 0.37, ROSSO)):
            pts = [(x + 0.012 + 0.03 * (1 - orlo[i]) * 8, Y + math.sin(2 * math.pi * i / n) * r * orlo[i], -math.cos(2 * math.pi * i / n) * r * orlo[i]) for i in range(n)]
            M.facce([(x + 0.012, Y, 0)] + pts, [(0, 1 + i, 1 + (i + 1) % n) for i in range(n)], c)
            if r > 0.4:
                M.facce([(x + 0.008, Y, 0)] + [(p[0] - 0.004, p[1], p[2]) for p in pts], [(0, 1 + (i + 1) % n, 1 + i) for i in range(n)], (0.5, 0.5, 0.48))
        for y in (-0.12, 0.14):
            M.asse(-0.09, -0.004, Y + y - 0.02, Y + y + 0.02, -0.06, 0.06, FERRO_S)
        D.scritta('STOP', 0.2, 'x+', (0.02, Y, 0), BIANCO, storta=0, tremolio=0.0, grossa=0.02, largo=0.62)
        for y, z in ((0.2, 0.12), (-0.21, -0.1), (0.03, -0.27)):  # le pallottole di qualcuno
            D.strati('x+', (0.024, Y + y, z), 0.035, 0.035, [(1, RUGGINE), (0.55, NERO)], 0.003, 8, 0.25)
            D.colata('x+', (0.023, Y + y - 0.02, z), 0.025, 0.12, RUGGINE)
        C.fine(0.5)


# ============================================================ recinti e macerie
def rete():
    H = 2.4
    for v, C in cose('recinzione-rete', (None, 'bucata'), lercio=0.6):
        M, D, q = C.M, C.D, C.q
        M.asse(-0.08, 0.08, 0, H, -2.08, -1.92, CEM, n=(1, 3, 1), storta=0.012)
        M.asse(0.175, 0.225, H - 0.08, H + 0.52, -2.025, -1.975, CEM_S, gira=(0, 0, -0.73))
        if v:
            M.palla(0.07, 1.5, -1.95, 0.05, 0.12, 0.06, CEM_S, 5, 4)
        for k, (x, y) in enumerate(((0.07, H + 0.07), (0.2, H + 0.22), (0.33, H + 0.37))):
            giu = 0.05 if not (v and k == 1) else 0.32
            M.filo((x, y, -2), (x, y, 2), 0.008, RUGGINE, giu, 6)
            for i in range(7):  # le spine
                z = -1.8 + i * 0.6
                yy = y - giu * math.sin(math.pi * (z + 2) / 4)
                M.tubo((x - 0.03, yy - 0.025, z), (x + 0.03, yy + 0.025, z + 0.02), 0.005, FERRO_S, 3, tappi=False)
        # la rete a rombi, con la pancia; i tre fili che la tengono
        pancia = lambda y, z: 0.05 * math.sin(math.pi * (z + 2) / 4) * math.sin(math.pi * min(1, max(0, y / H)))
        buco = lambda y, z: bool(v) and ((z - 0.7) / 0.4) ** 2 + ((y - 0.2) / 0.4) ** 2 < 1
        passo = 0.4
        for verso in (-1, 1):
            for i in range(-6, 11):
                zy = lambda y: -2 + i * passo + (y if verso > 0 else H - y)
                ys = [y for y in (0.05 + j * (H - 0.1) / 24 for j in range(25)) if abs(zy(y)) <= 2.01]
                if len(ys) < 3:
                    continue
                # un filo storto in due pezzi; dove la rete è tagliata si ferma
                giu, su = [y for y in ys if y < 0.62 and not buco(y, zy(y))], [y for y in ys if y >= 0.62]
                taglio = any(buco(y, zy(y)) for y in ys)
                tratti = [t for t in ((giu, su) if taglio else (ys,)) if len(t) > 1]
                for t in tratti:
                    ps = [t[0], t[-1]] if len(t) < 12 else [t[0], t[len(t) // 2], t[-1]]
                    M.giro([(pancia(y, zy(y)), y, zy(y)) for y in ps], 0.008, lambda p: misto((0.4, 0.41, 0.4), RUGGINE, max(0, 0.9 - p.y) * 0.8), 3, tappi=False)
        for y in (0.06, H / 2, H - 0.06):
            M.giro([(pancia(y, z), y, z) for z in (-2, -1, 0, 1, 2)], 0.011, FERRO, 3, tappi=False)
        if v:  # il lembo tagliato, piegato in fuori, e un sacchetto rimasto preso
            for i in range(3):
                M.giro([(0.02, 0.1 + i * 0.17, 1.1), (0.12, 0.08 + i * 0.16, 0.95), (0.22, 0.04 + i * 0.15, 0.88)], 0.008, RUGGINE, 3, tappi=False)
            M.telo(lambda a, b: (0.06 + 0.12 * math.sin(a * 4 + b * 3), 1.62 - b * 0.42 + 0.05 * math.sin(a * 7), -0.9 + a * 0.32 * (1 - 0.4 * b)), 3, 3, (0.72, 0.72, 0.7), doppio=True)
        C.fine(0)


CONTAINER = {'rosso': (0.42, 0.13, 0.09), 'blu': (0.13, 0.21, 0.35), 'verde': (0.18, 0.31, 0.2), 'ruggine': (0.42, 0.25, 0.15)}


def container():
    L, W, H = 6.1, 1.22, 2.6
    for v, C in cose('container', tuple(CONTAINER), lercio=0.6):
        M, D, q = C.M, C.D, C.q
        c0 = CONTAINER[v]
        tanto = 0.75 if v == 'ruggine' else 0.4
        c = lambda p: misto(c0, RUGGINE, tanto * max(0, min(1, (0.9 - p.y) / 0.9 + 0.5 * noise.noise(Vector((p.x * 0.9, p.y * 1.3, p.z * 2 + 7))))))
        sc = lambda p: scala(c(p), 0.72)
        botta = (q.uniform(-2, 2), q.choice((-1, 1)))
        for s in (-1, 1):
            # la lamiera ondulata: dentro e fuori di 4 cm, con un'ammaccatura
            xs, n = [], 13
            for i in range(n):
                a = -L / 2 + 0.12 + i * (L - 0.24) / n
                w = (L - 0.24) / n
                xs += [(a, 0.0), (a + w * 0.12, 0.045), (a + w * 0.5, 0.045), (a + w * 0.62, 0.0)]
            xs.append((L / 2 - 0.12, 0.0))
            ys = (0.12, 0.95, 1.7, H - 0.12)
            fa = lambda x, y, d: s * (W + d - 0.02 - 0.12 * (s == botta[1]) * math.exp(-((x - botta[0]) / 0.45) ** 2 - ((y - 1.0) / 0.5) ** 2))
            vs = [(x, y, fa(x, y, d)) for x, d in xs for y in ys]
            k = len(ys)
            fs = []
            for i in range(len(xs) - 1):
                for j in range(k - 1):
                    f = (i * k + j, (i + 1) * k + j, (i + 1) * k + j + 1, i * k + j + 1)
                    fs.append(f if s > 0 else f[::-1])
            M.facce(vs, fs, c)
        # tetto, fondo e testata cieca
        M.asse(-L / 2 + 0.05, L / 2 - 0.02, H - 0.1, H - 0.02, -W, W, sc, n=(3, 1, 1))
        M.asse(-L / 2 + 0.02, -L / 2 + 0.08, 0.1, H - 0.1, -W, W, c, n=(1, 2, 2))
        for z in (-0.8, -0.27, 0.27, 0.8):
            M.asse(-L / 2 - 0.01, -L / 2 + 0.03, 0.12, H - 0.12, z - 0.13, z + 0.13, c)
        for y0, y1 in ((0, 0.13), (H - 0.12, H)):
            for s in (-1, 1):
                a, b = sorted((s * (W - 0.08), s * (W + 0.05)))
                M.asse(-L / 2, L / 2, y0, y1, a, b, sc, n=(4, 1, 1))
            for s in (-1, 1):
                a, b = sorted((s * (L / 2 - 0.1), s * (L / 2 + 0.02)))
                M.asse(a, b, y0, y1, -W, W, sc)
        for sx in (-1, 1):
            for sz in (-1, 1):
                M.asse(sx * (L / 2 - 0.05) - 0.07, sx * (L / 2 - 0.05) + 0.07, 0, H, sz * (W - 0.03) - 0.09, sz * (W - 0.03) + 0.09, sc, n=(1, 3, 1))
                for y in (0.0, H - 0.17):  # i blocchi d'angolo
                    M.asse(sx * (L / 2 - 0.05) - 0.09, sx * (L / 2 - 0.05) + 0.09, y, y + 0.17, sz * (W - 0.03) - 0.1, sz * (W - 0.03) + 0.1, FERRO_S)
        # le due ante, con le aste, i ganci e le maniglie
        for s in (-1, 1):
            a, b = sorted((s * 0.015, s * (W - 0.12)))
            M.asse(L / 2 - 0.03, L / 2 + 0.025, 0.14, H - 0.14, a, b, c, n=(1, 3, 1), storta=0.012)
            for y in (0.55, 1.3, 2.05):
                M.asse(L / 2 + 0.02, L / 2 + 0.04, y - 0.12, y + 0.12, a + 0.06, b - 0.06, sc)
        for i, z in enumerate((-0.85, -0.35, 0.35, 0.85)):
            M.tubo((L / 2 + 0.06, 0.12, z), (L / 2 + 0.06, H - 0.12, z), 0.02, FERRO, 5)
            for y in (0.2, 0.9, 1.7, H - 0.2):
                M.asse(L / 2 + 0.03, L / 2 + 0.085, y - 0.03, y + 0.03, z - 0.04, z + 0.04, FERRO_S)
            M.tubo((L / 2 + 0.085, 1.08, z), (L / 2 + 0.1, 1.05 - (0.12 if i == 1 else 0), z + 0.24), 0.014, FERRO, 4)
        M.palla(L / 2 + 0.11, 1.0, 0.56, 0.035, 0.045, 0.025, (0.55, 0.45, 0.22), 6, 4)
        # numero, toppe, ruggine che cola
        num = {'rosso': 'NVU 447126', 'blu': 'NVU 208813', 'verde': 'NVU 731054', 'ruggine': 'NVU 100397'}[v]
        D.scritta(num, 0.13, 'x+', (L / 2 + 0.047, 2.2, -0.6), BIANCO_V, storta=0, tremolio=0, largo=0.85)
        for s, l in ((1, 'z+'), (-1, 'z-')):
            for i in range(7 if v == 'ruggine' else 4):
                x, y = q.uniform(-2.6, 2.6), q.uniform(0.5, 2.1)
                D.strati(l, (x, y, s * (W + 0.034)), q.uniform(0.12, 0.35), q.uniform(0.1, 0.3), [(1, scala(c0, 0.6)), (0.8, RUGGINE), (0.45, RUGGINE_C)], 0.003, 10)
            for i in range(6):
                x = q.uniform(-2.8, 2.8)
                D.colata(l, (x, H - 0.13, s * (W + 0.033)), q.uniform(0.06, 0.16), q.uniform(0.5, 1.5), RUGGINE)
        l = 'z+' if botta[1] < 0 else 'z-'
        D.rett(l, (q.uniform(-2.2, 2.2), q.uniform(0.7, 1.9), -botta[1] * (W + 0.036)), q.uniform(0.5, 1.1), q.uniform(0.4, 0.8), (0.4, 0.41, 0.39), gira=q.uniform(-0.05, 0.05))  # una pezza saldata
        C.fine(0)


def cumulo():
    for _, C in cose('cumulo-macerie', lercio=0.8, terra=False):
        M, D, q = C.M, C.D, C.q

        def alto(x, z):
            d = math.sqrt((x / 2.5) ** 2 + (z / 2.0) ** 2)
            h = 1.55 * max(0, 1 - d) ** 0.8 * 1.0
            h += 0.45 * math.exp(-((x + 1.3) / 0.7) ** 2 - ((z - 0.8) / 0.6) ** 2) + 0.4 * math.exp(-((x - 1.4) / 0.7) ** 2 - ((z + 0.7) / 0.6) ** 2)
            k = max(0, min(1, (1 - d) * 5))
            return (h + 0.16 * noise.noise(Vector((x * 1.9, z * 1.9, 3)))) * k
        nr, ns = 8, 22
        vs, fs = [(0, alto(0, 0), 0)], []
        for i in range(1, nr + 1):
            for j in range(ns):
                a = 2 * math.pi * j / ns
                f = i / nr * (1 + 0.09 * noise.noise(Vector((math.cos(a) * 1.7, math.sin(a) * 1.7, 9))) * (i == nr))
                x, z = 2.5 * f * math.cos(a), 2.0 * f * math.sin(a)
                vs.append((x, alto(x, z) if i < nr else -0.03, z))
        fs += [(0, 1 + (j + 1) % ns, 1 + j) for j in range(ns)]
        fs += [(1 + i * ns + j, 1 + i * ns + (j + 1) % ns, 1 + (i + 1) * ns + (j + 1) % ns, 1 + (i + 1) * ns + j) for i in range(nr - 1) for j in range(ns)]
        tinta = lambda p: misto(misto(TERRA, TERRA_S, 0.5 + noise.noise(p * 1.4)), TERRA_C, max(0, noise.noise(p * 2.7 + Vector((5, 5, 5))) * 1.6))
        M.facce(vs, fs, tinta)
        # solai rotti coi tondini, mattoni, un copertone, un'asse, una porta
        for x, z, s, rot in ((0.9, -0.2, (0.9, 0.2, 0.7), (0.3, 0.5, 0.25)), (-0.8, -0.5, (0.8, 0.18, 0.9), (-0.25, 1.1, 0.4)), (1.8, 1.0, (0.8, 0.22, 0.5), (0.1, -0.6, -0.45)), (-1.9, -0.9, (0.6, 0.25, 0.6), (0.3, 0.4, 0.2)), (0.1, 0.75, (0.6, 0.18, 0.5), (0.5, 0.2, -0.3))):
            y = alto(x, z) + 0.05
            M.asse(x - s[0] / 2, x + s[0] / 2, y - s[1] / 2, y + s[1] / 2, z - s[2] / 2, z + s[2] / 2, CEM if x > 0 else CEM_S, gira=rot, storta=0.12, n=(2, 1, 2))
            for _ in range(2):
                a = Vector((x + q.uniform(-0.25, 0.25), y, z + q.uniform(-0.2, 0.2)))
                b = a + Vector((q.uniform(-0.3, 0.3), q.uniform(0.3, 0.5), q.uniform(-0.3, 0.3)))
                M.giro([a, b, b + Vector((q.uniform(-0.25, 0.25), 0.08, q.uniform(-0.25, 0.25)))], 0.012, RUGGINE_C, 4)
        for i in range(11):
            a, f = q.uniform(0, 6.28), q.uniform(0.45, 0.98)
            x, z = 2.35 * f * math.cos(a), 1.85 * f * math.sin(a)
            T.mattone(M, x, max(0, alto(x, z) - 0.015), z, q.uniform(0, 3), (0.46, 0.25, 0.17) if i % 3 else CEM_C)
        M.cerchio((-1.35, alto(-1.35, 0.95) + 0.12, 0.95), 0.27, 0.09, NERO, 'y', 6, 12, at=T.giro_xyz((0.35, 0, 0.25), (-1.35, alto(-1.35, 0.95) + 0.1, 0.95)))
        M.asse(-0.2, 1.9, 0.72, 0.76, -1.02, -0.86, LEGNO, gira=(0.1, 0.25, -0.32), n=(3, 1, 1), storta=0.03)
        M.asse(-1.0, -0.2, 0.55, 0.6, 0.75, 1.75, (0.42, 0.46, 0.44), gira=(0.55, 0.2, 0.1), storta=0.02)
        C.fine(0.7)


# ============================================================ porto
def campata():
    L, W, S, K = 23.5, 8.5, 7.75, 0.15
    for _, C in cose('ponte-campata', lercio=0.6, terra=False):
        M, D, q = C.M, C.D, C.q
        # i pezzi si toccano uno dopo l'altro: la soletta e il cordolo restano dritti
        M.asse(0, L, -0.7, -0.1, -W, W, CEM, n=(8, 1, 3))
        asf = lambda p: misto(ASFALTO, ASFALTO_S, 0.5 + noise.noise(Vector((p.x * 0.5, 0, p.z * 0.7))) * 1.3)
        M.asse(0, L, -0.1, 0.01, -S, S, asf, n=(16, 1, 10))
        for s in (-1, 1):
            for f in (0.25, 0.7):
                M.asse(0, L, -1.4, -0.7, s * W * f - 0.4, s * W * f + 0.4, CEM_S, n=(6, 1, 1))
            a, b = sorted((s * S, s * W))
            M.asse(0, L, -0.1, K, a, b, lambda p: misto(CEM, CEM_S, 0.4 + noise.noise(p * 1.3)), n=(16, 1, 1))
            zr = s * (W - 0.08)
            ferro = lambda p: misto((0.34, 0.4, 0.4), RUGGINE, 0.6 + noise.noise(p * 1.1) * 1.2)
            # la ringhiera: un tempo celeste; un tratto è stato rifatto con un tubo
            storto = 10.5 if s > 0 else 16.5
            piega = lambda x: s * 0.13 * math.exp(-((x - storto) / 1.1) ** 2)
            for y, r in ((K + 0.98, 0.045), (K + 0.42, 0.028)):
                n = 16
                M.giro([(L * i / n, y - abs(piega(L * i / n)) * 0.4, zr + piega(L * i / n)) for i in range(n + 1)], r, ferro, 5, tappi=False)
            for i in range(16):
                x = i * 1.5
                M.asse(x - 0.035, x + 0.035, K, K + 0.98 - abs(piega(x)) * 0.4, zr - 0.035, zr + 0.035, ferro, at=lambda p, x=x, y0=K: Vector((p.x, p.y, p.z + piega(x) * max(0, p.y - y0))))
                if i < 15 and (i, s) not in ((4, 1), (12, -1)):
                    M.tubo((x, K + 0.42, zr + piega(x) * 0.42), (x + 1.5, K + 0.98, zr + piega(x + 1.5)), 0.014, ferro, 3, tappi=False)
        # la pila: due coppie di colonne e la traversa
        M.asse(L - 0.9, L + 0.9, -1.9, -1.4, -W + 0.2, W - 0.2, CEM_S, n=(1, 1, 6), storta=0.05)
        alga = lambda p: misto(CEM_S, ALGA, max(0, min(1, (-0.75 - p.y) / 0.6)))
        for s in (-1, 1):
            for f in (0.25, 0.7):
                M.tornio(L, s * W * f, [(0.75, -4.5), (0.75, -2.6), (0.74, -1.9)], alga, 10, tappi=False)
        # sull'asfalto: la riga che se ne va, toppe, crepe, il giunto
        x = 0.6
        while x < L - 0.8:
            if q.random() < 0.82:
                D.rett('y+', (x + 0.5, 0.0145, 0), 0.12, q.uniform(0.55, 1), scala(BIANCO, q.uniform(0.72, 0.95)), gira=q.uniform(-0.02, 0.02))
            x += 2
        for x, z, a, b in ((4.2, 3.1, 1.5, 1.1), (12.7, -4.4, 2.1, 0.9), (18.4, 5.2, 1.0, 1.7)):
            D.strati('y+', (x, 0.013, z), b, a, [(1, ASFALTO_S), (0.93, scala(ASFALTO, 1.25))], 0.002, 9, 0.16)
        for x, z, l in ((8, -1.5, 3), (15.2, 2.2, 3.6), (20.5, -5.5, 2.4), (2.6, -5.6, 2.6)):
            a = Vector((x, 0.0135, z))
            for i in range(5):
                b = a + Vector((l / 5 * q.uniform(0.4, 1), 0, q.uniform(-0.45, 0.45)))
                D.nastro('y+', a, b, 0.05 - i * 0.006, NERO)
                a = b
        for s, l in ((1, 'z+'), (-1, 'z-')):  # l'acqua che cola sul fianco
            for i in range(9):
                D.colata(l, (1.2 + i * 2.6 + q.uniform(-0.5, 0.5), -0.05, s * (W + 0.006)), q.uniform(0.15, 0.4), q.uniform(0.3, 0.6), scala(CEM_S, 0.65))
        C.fine(0.6)


def banchina():
    L = 10
    for v, C in cose('banchina', (None, 'scala'), lercio=0.5, terra=False):
        M, D, q = C.M, C.D, C.q
        # la muraglia: corsi di pietre, ognuna del suo colore; in basso le alghe
        M.asse(-1.2, -0.06, -3.2, -0.12, -L / 2, L / 2, PIETRA_S)
        y, riga = -3.2, 0
        while y < -0.16:
            h = 0.5 if riga < 6 else 0.08
            y1 = min(-0.12, y + h)
            z = -L / 2
            while z < L / 2 - 0.01:
                w = q.uniform(0.75, 1.35)
                z1 = L / 2 if L / 2 - z - w < 0.6 else z + w
                c = misto(PIETRA, PIETRA_S, q.uniform(0, 1))
                k = max(0, min(1, (-0.7 - (y + y1) / 2) / 0.4))
                c = misto(c, ALGA, 0.75 * k)
                M.asse(-0.12, q.uniform(-0.03, 0.0), y + 0.012, y1 - 0.012, z + 0.012, z1 - 0.012, c)
                z = z1
            y, riga = y1, riga + 1
        z = -L / 2
        while z < L / 2 - 0.01:
            c = misto(PIETRA, PIETRA_S, 1 if q.random() < 0.25 else q.uniform(0, 0.35))
            M.asse(-0.9, 0.05, -0.12, 0.04, z + 0.012, z + 1.238, c, storta=0.012)
            z += 1.25
        # i copertoni appesi alle catene, un anello, la gomena marcia
        for z in (-2.5, 2.5):
            M.cerchio((0.13, -0.62 + q.uniform(-0.06, 0.06), z), 0.3, 0.095, lambda p: misto(NERO, ALGA, max(0, min(0.6, (-0.75 - p.y) * 3))), 'x', 6, 12)
            for s in (-1, 1):
                M.tubo((0.12, -0.36, z + s * 0.08), (0.02, 0.045, z + s * 0.2), 0.016, RUGGINE, 4)
        M.cerchio((0.06, -0.3, 0.5), 0.09, 0.016, RUGGINE, 'x', 4, 9)
        M.giro([(0.06, -0.38, 0.5), (0.05, -0.8, 0.54), (0.09, -1.35, 0.44)], 0.022, (0.42, 0.38, 0.27), 5)
        if v:  # la scaletta di ferro
            for s in (-1, 1):
                M.giro([(-0.3, 0.05, -0.6 + s * 0.2), (-0.1, 0.42, -0.6 + s * 0.2), (0.12, 0.3, -0.6 + s * 0.2), (0.12, -1.9, -0.6 + s * 0.2)], 0.022, ruggine((0.6, 0.5, 0.15), -1.4, 0.3), 5)
            for i in range(6):
                if i != 3:
                    M.tubo((0.12, -0.05 - i * 0.3, -0.8), (0.12, -0.05 - i * 0.3, -0.4), 0.015, RUGGINE, 4)
        for i in range(5):
            D.colata('x+', (0.006, -0.13, q.uniform(-4.6, 4.6)), q.uniform(0.08, 0.2), q.uniform(0.3, 0.6), scala(ALGA, 0.8) if i % 2 else RUGGINE)
        C.fine(0.4)


def bitta():
    for _, C in cose('bitta', lercio=0.5):
        M = C.M
        g = lambda p: misto((0.2, 0.21, 0.22), RUGGINE, 0.35 + 0.9 * noise.noise(p * 6))
        M.asse(-0.24, 0.24, 0, 0.04, -0.24, 0.24, g)
        for x in (-0.18, 0.18):
            for z in (-0.18, 0.18):
                M.post(x, z, 0.04, 0.065, 0.028, RUGGINE_C, seg=6)
        M.tornio(0, 0, [(0.19, 0.04), (0.14, 0.12), (0.125, 0.34), (0.2, 0.42), (0.235, 0.49), (0.2, 0.545), (0.08, 0.57)], g, 11)
        corda = (0.52, 0.46, 0.33)
        for i in range(3):  # la cima girata tre volte, che finisce per terra
            M.cerchio((0, 0.17 + i * 0.045, 0), 0.155, 0.024, scala(corda, 0.9 + 0.1 * (i % 2)), 'y', 5, 11)
        M.giro([(0.15, 0.19, 0.06), (0.26, 0.05, 0.2), (0.33, 0.024, 0.34), (0.2, 0.024, 0.46), (0.05, 0.024, 0.4)], 0.024, corda, 5)
        C.fine(0.7)


def cartello_navi():
    w = 2.52
    for _, C in cose('cartello-navi', lercio=0.5, terra=False):
        M, D, q = C.M, C.D, C.q
        for s in (-1, 1):
            z = s * (w / 2 - 0.2)
            M.tubo((-0.06, 0, z + s * 0.03), (-0.06, 2.5, z), 0.045, ruggine(FERRO, 0, 1.3), 7)
            M.tornio(-0.06, z + s * 0.03, [(0.2, 0), (0.15, 0.08), (0.06, 0.1)], CEM_S, 7)
        M.asse(-0.055, -0.025, 1.55, 2.55, -w / 2 - 0.12, w / 2 + 0.12, BIANCO, n=(1, 1, 3), storta=0.02)
        blu = lambda p: misto((0.18, 0.29, 0.46), (0.4, 0.46, 0.5), 0.35 + 0.8 * noise.noise(Vector((3, p.y * 1.7, p.z * 1.5))))
        M.asse(-0.03, 0.012, 1.61, 2.49, -w / 2 - 0.05, w / 2 + 0.05, blu, n=(1, 3, 5), storta=0.012)
        for y in (1.75, 2.35):
            M.asse(-0.1, -0.05, y - 0.025, y + 0.025, -w / 2, w / 2, FERRO_S)
        D.scritta('NAVI', 0.56, 'x+', (0.034, 2.08, 0), BIANCO, storta=0.01, tremolio=0.01, grossa=0.02, largo=2.1)
        D.rett('x+', (0.034, 1.71, 0), 1.7, 0.025, BIANCO_V)
        for y, z, r in ((2.3, 1.05, 0.05), (1.78, -0.95, 0.04), (2.2, -1.1, 0.035)):  # sassate e pallini
            D.strati('x+', (0.034, y, z), r * 1.6, r * 1.6, [(1, RUGGINE), (0.5, NERO)], 0.003, 8, 0.3)
            D.colata('x+', (0.033, y - r, z), r * 0.8, 0.2, RUGGINE)
        for z in (-1.0, 0.2, 1.1):
            D.colata('x+', (0.0335, 1.68, z), 0.1, 0.12, RUGGINE)
        D.rett('x+', (0.036, 1.86, 0.98), 0.24, 0.17, (0.78, 0.75, 0.64), gira=0.15)  # un annuncio incollato
        C.fine(0.5)


ASSETS = {'transenna-milizia': transenna, 'new-jersey': jersey, 'sbarra-blocco': sbarra, 'garitta-milizia': garitta, 'cartello-alt': cartello_alt,
          'recinzione-rete': rete, 'container': container, 'cumulo-macerie': cumulo, 'ponte-campata': campata, 'banchina': banchina, 'bitta': bitta,
          'cartello-navi': cartello_navi}
