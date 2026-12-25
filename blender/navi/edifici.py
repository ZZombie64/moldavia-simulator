# Gli edifici pubblici di Navi (24 dicembre, Phil: «la Moldavia non è ricca»): municipio, milizia, posta, mensa, circolo,
# scuola, mercato, benzina, chiesa, torre dell'acqua. Muri che si scrostano, infissi uno diverso dall'altro, insegne con le
# lettere storte. Misure, porte, stanze vuote e scatole d'urto sono quelle di prima (assets/catalog/navi/citta.ts):
# dentro municipio e chiesa si cammina, i muri non si spostano.
#   blender -b --factory-startup --python blender/casa/rifai.py -- edifici [id ...]
import math, random
import povero as T
from mathutils import Vector
from povero import Pezzo, misto, scala, FERRO, FERRO_S, RUGGINE, RUGGINE_C, NERO, LEGNO, LEGNO_S, LEGNO_C, CARTONE, CARTA, MUFFA, TELA

CEM, CEM_S, CEM_C = (0.52, 0.5, 0.45), (0.38, 0.37, 0.33), (0.63, 0.61, 0.55)
PIETRA, PIETRA_S = (0.57, 0.54, 0.46), (0.37, 0.35, 0.31)
CALCE = (0.76, 0.74, 0.67)
MATTONE, MALTA = (0.44, 0.24, 0.16), (0.55, 0.5, 0.42)
LAMIERA, LAMIERA_S = (0.42, 0.44, 0.43), (0.31, 0.32, 0.31)
VETRO, ACCESA = (0.5, 0.6, 0.65), (0.95, 0.78, 0.42)
ROSSO, GIALLO, BLU, ORO = (0.5, 0.13, 0.1), (0.7, 0.55, 0.18), (0.15, 0.24, 0.42), (0.6, 0.46, 0.2)
INFISSI = [(0.66, 0.63, 0.54), (0.62, 0.6, 0.52), (0.7, 0.66, 0.56), (0.5, 0.42, 0.32), (0.4, 0.46, 0.48)]
TENDE = [(0.62, 0.56, 0.42), (0.5, 0.36, 0.3), (0.66, 0.64, 0.56), (0.4, 0.46, 0.4)]


class Casa:
    """un edificio: le facce sono x+ (davanti) x- z+ z-, a hx e hz dal centro; `t` è il posto lungo il muro, `d` quanto
    sporge"""

    def __init__(self, aid, seme, hx, hz, intonaco):
        (_, self.r, self.col), = T.radici(aid, [None])
        self.hx, self.hz, self.c = hx, hz, intonaco
        self.M, self.I = Pezzo(seme, 0.6), Pezzo(seme + 1, 0.5, terra=False)
        self.D, self.V, self.L = Pezzo(seme + 2, 0.4, terra=False), Pezzo(seme + 3, 0, terra=False), Pezzo(seme + 4, 0, terra=False)
        self.q = random.Random(seme)

    def p(self, lato, d, y, t):
        s = 1 if lato[1] == '+' else -1
        return Vector((s * (self.hx + d), y, t) if lato[0] == 'x' else (t, y, s * (self.hz + d)))

    def b(self, P, lato, d0, d1, y0, y1, t0, t1, c, **kw):
        a, b = self.p(lato, d0, y0, t0), self.p(lato, d1, y1, t1)
        fs = P.asse(min(a.x, b.x), max(a.x, b.x), y0, y1, min(a.z, b.z), max(a.z, b.z), c, **kw)
        if d0 <= 0:  # la faccia contro il muro non la vede nessuno
            w = Vector(T.PIANI[lato][2])
            for f in fs:
                f.normal_update()
                if f.normal.dot(w) < -0.9:
                    P.bm.faces.remove(f)

    def muro(self, c):
        """la tinta del muro: umida in basso, slavata in alto"""
        return lambda p: misto(c, (0.3, 0.27, 0.2), max(0, min(0.55, (2.2 - p.y) / 3.2)))

    def corpo(self, H, cornice, n=(4, 4, 8)):
        """muri pieni, zoccolo, cornicione e tetto piatto"""
        hx, hz = self.hx, self.hz
        self.M.asse(-hx, hx, 0, H, -hz, hz, self.muro(self.c), n=n)
        self.zoccolo_tetto(H, cornice)

    def zoccolo_tetto(self, H, cornice):
        hx, hz, M = self.hx, self.hz, self.M
        nz, nx = max(2, round(hz / 2)), max(2, round(hx / 2))
        for s in (-1, 1):
            M.asse(-hx - 0.06, hx + 0.06, 0, 0.7, s * hz - 0.06, s * hz + 0.06, PIETRA_S, n=(nx, 1, 1))
            M.asse(s * hx - 0.06, s * hx + 0.06, 0, 0.7, -hz - 0.06, hz + 0.06, PIETRA_S, n=(1, 1, nz)) if s < 0 else None
        self.cornice(H, cornice, nx, nz)
        M.asse(-hx, hx, H + 0.25, H + 0.6, -hz, hz, lambda p: misto(cornice, CEM_S, 0.5), n=(2, 1, 4))

    def cornice(self, H, c, nx, nz):
        hx, hz = self.hx, self.hz
        self.M.asse(-hx - 0.3, hx + 0.3, H, H + 0.25, -hz - 0.3, hz + 0.3, c, n=(nx, 1, nz), storta=0.05)

    # ---- finestre
    def finestra(self, lato, t, y, w, h, tipo=None, sbarre=False, telaio=None, colata=True):
        """tipo: None (a caso), 'accesa', 'tenda', 'cartone', 'assi', 'murata', 'vetro'"""
        q, I, D = self.q, self.I, self.D
        if tipo is None:
            k = q.random()
            tipo = 'accesa' if k < 0.07 else 'tenda' if k < 0.27 else 'cartone' if k < 0.33 else 'assi' if k < 0.36 else 'vetro'
        g = lambda: q.uniform(-0.02, 0.02)
        pi = lambda d, yy, tt: self.p(lato, d, yy, tt)
        if tipo == 'murata':
            self.b(I, lato, -0.02, 0.05, y, y + h, t - w / 2, t + w / 2, MATTONE)
            for i in range(1, int(h / 0.24)):
                D.rett(lato, pi(0.055, y + i * 0.24, t), w - 0.04, 0.03, MALTA, gira=g())
            return
        c = telaio or q.choice(INFISSI[:3] * 3 + INFISSI)
        self.b(I, lato, -0.02, 0.06, y + g(), y + h + g(), t - w / 2 + g(), t + w / 2 + g(), c)
        for i, s in enumerate((-1, 1)):
            pw, ph, m = w / 2 - 0.1, h - 0.15, t + s * (w / 4 + 0.005)
            o = pi(0.145, y + h / 2, m)
            if tipo == 'accesa':
                self.L.rett(lato, o, pw, ph, ACCESA)
            elif tipo == 'cartone' and i == q.randint(0, 1):
                I.rett(lato, o, pw, ph, CARTONE)
                D.nastro(lato, pi(0.15, y + h * 0.3, m - pw * 0.4), pi(0.15, y + h * 0.7, m + pw * 0.4), 0.07)
            elif tipo == 'tenda' and q.random() < 0.8:
                f = q.uniform(0.35, 1)
                self.V.rett(lato, pi(0.145, y + h * (1 - f) / 2 + 0.04, m), pw, ph * (1 - f), VETRO) if f < 0.92 else None
                I.rett(lato, pi(0.145, y + h - 0.075 - ph * f / 2, m), pw, ph * f, scala(q.choice(TENDE), 0.7))
            else:
                self.V.rett(lato, o, pw, ph, VETRO)
        if h > 1.6 and tipo != 'accesa' and colata:  # la traversa del vasistas
            self.b(I, lato, 0.06, 0.18, y + h * 0.68, y + h * 0.68 + 0.06, t - w / 2 + 0.05, t + w / 2 - 0.05, c)
        if tipo == 'assi':
            for f, a in ((0.3, 0.12), (0.62, -0.2)):
                A, B = pi(0.19, y + h * f - a, t - w * 0.55), pi(0.19, y + h * f + a, t + w * 0.55)
                I.giro([A, B], 0.09, LEGNO_C, 4)
        if colata:
            self.b(I, lato, -0.02, 0.2, y - 0.1, y, t - w / 2 - 0.1, t + w / 2 + 0.1, PIETRA_S, storta=0.02)
            for s in (-1, 1):
                if q.random() < 0.55:
                    D.colata(lato, pi(0.004, y - 0.1, t + s * w * q.uniform(0.3, 0.5)), q.uniform(0.08, 0.2), q.uniform(0.4, 1.2), scala(misto(self.c, (0.25, 0.2, 0.15), 0.4), 0.85))
        if sbarre:
            for i in range(max(3, round(w / 0.24))):
                tt = t - w / 2 + 0.1 + i * (w - 0.2) / (max(3, round(w / 0.24)) - 1)
                I.giro([pi(0.21, y - 0.02, tt), pi(0.21, y + h + 0.02, tt + g())], 0.02, FERRO_S, 3, tappi=False)
            for f in (0.25, 0.75):
                self.b(I, lato, 0.19, 0.22, y + h * f, y + h * f + 0.03, t - w / 2, t + w / 2, FERRO_S)

    def fila(self, lato, a, b, n, y, w, h, salta=None, **kw):
        for i in range(n):
            t = a + (i + 0.5) * (b - a) / n
            if not (salta and salta(t)):
                self.finestra(lato, t, y, w, h, **kw)

    # ---- i segni degli anni
    def __getattribute__(self, nome):
        f = object.__getattribute__(self, nome)
        return self._entro(f) if nome in ('scrostato', 'crepa', 'cola', 'toppa', 'verderame') else f

    def _entro(self, f):
        """i segni finiscono dove finisce il muro: quelli che escono dallo spigolo si tagliano lì"""
        def g(lato, *a, **kw):
            v = self.D.bm.verts
            prima = len(v)
            f(lato, *a, **kw)
            v.ensure_lookup_table()
            asse, m = (2, self.hz) if lato[0] == 'x' else (0, self.hx)
            for i in range(prima, len(v)):
                c = v[i].co
                c[asse] = max(-m - 0.05, min(m + 0.05, c[asse]))
                c.y = max(0.01, c.y)
        return g

    def scrostato(self, lato, t, y, ru, rv, sotto='mattoni'):
        """l'intonaco caduto: l'orlo, il muro sotto e le file di mattoni"""
        D, o = self.D, self.p(lato, 0.004, y, t)
        D.strati(lato, o, ru, rv, [(1, scala(self.c, 0.72)), (0.86, MATTONE if sotto == 'mattoni' else CEM_S)], 0.004, 11, 0.4)
        if sotto == 'mattoni':
            for i in range(int(-rv / 0.3), int(rv / 0.3) + 1):
                f = math.sqrt(max(0, 1 - (i * 0.3 / rv) ** 2)) * 0.6
                if f > 0.2:
                    D.rett(lato, o + Vector((0, i * 0.3, 0)) + Vector(T.PIANI[lato][2]) * 0.008, ru * 2 * f, 0.05, MALTA, gira=self.q.uniform(-0.02, 0.02))

    def crepa(self, lato, t, y, l, verso=1):
        a = self.p(lato, 0.005, y, t)
        for i in range(4):
            b = self.p(lato, 0.005, y - (i + 1) * l / 4, t + verso * l * (0.1 + 0.09 * i) + self.q.uniform(-0.12, 0.12))
            self.D.nastro(lato, a, b, 0.06 - i * 0.011, (0.2, 0.17, 0.13))
            a = b

    def cola(self, lato, t, y, largo, lungo, c=None):
        c = c or scala(misto(self.c, (0.24, 0.21, 0.16), 0.38), 0.86)
        for i, f in enumerate((-0.36, -0.02, 0.33)):  # tre rivoli: uno solo, largo, sembra una bandierina
            self.D.colata(lato, self.p(lato, 0.004, y, t + f * largo), largo * self.q.uniform(0.22, 0.4), lungo * (1 if i == 1 else self.q.uniform(0.35, 0.75)), c)

    def toppa(self, lato, t, y, w, h, c=CEM):
        self.D.rett(lato, self.p(lato, 0.004, y, t), w, h, c, gira=self.q.uniform(-0.05, 0.05))

    def pluviale(self, lato, t, H, rotto=None):
        """il tubo della grondaia; rotto: da che quota manca"""
        I, y0 = self.I, rotto or 0.25
        I.giro([self.p(lato, 0.36, H, t), self.p(lato, 0.12, H - 0.4, t), self.p(lato, 0.12, y0, t)] + ([] if rotto else [self.p(lato, 0.35, 0.08, t)]), 0.075, lambda p: misto(LAMIERA, RUGGINE, 0.5 + 0.5 * math.sin(p.y * 2.1)), 5)
        if rotto:
            self.cola(lato, t, y0, 0.7, y0 - 0.5, scala(misto(self.c, MUFFA, 0.75), 0.9))
        else:
            self.D.macchia(lato, self.p(lato, 0.065, 0.4, t), 0.7, 0.35, MUFFA, 8)

    def verderame(self, lato, a, b, n):
        """muffa allo zoccolo"""
        for _ in range(n):
            t = self.q.uniform(a, b)
            self.D.macchia(lato, self.p(lato, 0.066, self.q.uniform(0.1, 0.4), t), self.q.uniform(0.5, 1.4), self.q.uniform(0.15, 0.35), misto(MUFFA, PIETRA_S, self.q.uniform(0, 0.4)), 8)

    # ---- pezzi che tornano
    def gradini(self, x, n, hz):
        for i in range(n):
            top, w = (n - i) * 0.15, hz + i * 0.12
            self.M.asse(x, x + 0.9 + i * 0.36, top - 0.15 if i else 0, top, -w, w, PIETRA if i % 2 else misto(PIETRA, PIETRA_S, 0.5), n=(1, 1, 4), storta=0.02)

    def porta(self, x, y, w, h, c, anta=None):
        """due battenti chiusi nella cornice di pietra, sulla faccia x+"""
        I, D = self.I, self.D
        I.asse(x - 0.02, x + 0.1, y, y + h + 0.15, -w / 2 - 0.15, w / 2 + 0.15, PIETRA, storta=0.02)
        for s in (-1, 1):
            z0, z1 = sorted((s * 0.02, s * w / 2))
            I.asse(x + 0.08, x + 0.14, y, y + h, z0, z1, c if s < 0 or not anta else anta, storta=0.012)
            for a, b in ((0.25, h * 0.42), (h * 0.5, h - 0.25)):
                I.asse(x + 0.13, x + 0.155, y + a, y + b, z0 + 0.12, z1 - 0.12, scala(c, 0.75))
            D.macchia('x+', (x + 0.145, y + 0.12, s * w / 4), w * 0.2, 0.1, LEGNO_C, 8)
        I.asse(x + 0.14, x + 0.21, y + 1, y + 1.05, 0.05, 0.2, FERRO)
        I.asse(x + 0.14, x + 0.2, y + 0.98, y + 1.16, -0.16, -0.06, FERRO_S)

    def bandiera(self, x, y, z, h, storta=0.0):
        """il tricolore sbiadito e sfilacciato, su un'asta che parte da (x, y)"""
        cima = Vector((x + storta, y + h, z))
        self.I.giro([(x, y, z), cima], 0.05, FERRO, 5)
        self.I.palla(cima.x, cima.y, cima.z, 0.09, 0.09, 0.09, ORO, 5, 4)
        ry = lambda u: -0.95 * u - 0.12 * u * u
        for i, c in enumerate((BLU, GIALLO, ROSSO)):
            c = misto(c, (0.6, 0.57, 0.5), 0.3)
            fn = lambda u, v, i=i: (cima.x + math.sin((i + u) * 1.6) * 0.16, y + h - 0.12 - 0.95 * v - 0.1 * (i + u) + (0.14 * math.sin(v * 17) * (i == 2) * u), z - 0.05 - (i + u) * (0.52 if i < 2 or u < 0.9 else 0.5))
            self.I.telo(fn, 2, 3, c, doppio=True)

    def insegna(self, testo, x, y, alta, c, spess=0.07, largo=0.0, cade=None, manca=None, z=0.0):
        """lettere di lamiera; cade: quale lettera pende; manca: quale non c'è più (resta il segno)"""
        qui = self.D.scritta(testo, alta, 'x+', (x + 0.004, y, z), scala(misto(self.c, NERO, 0.35), 1), storta=0, tremolio=0, largo=largo)
        lett = [ch for ch in testo if ch != ' ']
        for i, (ch, p) in enumerate(zip(lett, qui)):
            if i == manca:
                self.I.asse(x, x + 0.05, y - 0.03, y + 0.03, p.z - 0.03, p.z + 0.03, RUGGINE)
                continue
            d = (0.42, -alta * 0.24) if i == cade else (0.0, 0.0)
            P = Pezzo(self.q.randint(1, 99), 0.7, terra=False)
            P.scritta(ch, alta, 'x+', (0, 0, 0), lambda q, c=c: misto(c, RUGGINE, max(0, min(0.7, 0.25 - q.y / alta * 0.8))), storta=0.0, tremolio=0.02, spess=spess, grossa=0.012)
            self._in(P, Vector((x + 0.03, y + d[1], p.z)), d[0] or self.q.uniform(-0.05, 0.05))

    def _in(self, P, o, a):
        """versa un pezzo in `I`, girato di `a` attorno a x"""
        ca, sa = math.cos(a), math.sin(a)
        P.bm.verts.ensure_lookup_table()
        lay = P.lay
        for f in P.bm.faces:
            vs = [self.I.bm.verts.new((o.x + v.co.x, o.y + v.co.y * ca - v.co.z * sa, o.z + v.co.y * sa + v.co.z * ca)) for v in f.verts]
            g = self.I.bm.faces.new(vs)
            for l, m in zip(g.loops, f.loops):
                l[self.I.lay] = m[lay]
        P.bm.free()

    def fine(self, extra=()):
        for P, nome, l in ((self.M, 'muri', 0), (self.I, 'infissi', 0), (self.D, 'piatto_segni', 0), (self.V, 'vetro_finestre', 0), (self.L, 'luce_finestre', 0)):
            if P.bm.verts:
                P.fai(nome, self.r, self.col, l)
        for P, nome, l in extra:
            P.fai(nome, self.r, self.col, l)


def stanza(C, x0, x1, z0, z1, y0, y1, t, porta, c, aperta=False, n=4):
    """quattro muri attorno a una stanza vuota, col buco della porta in mezzo alla faccia x+ (come le scatole d'urto)"""
    M, (w, h) = C.M, porta
    if not aperta:
        M.asse(x0, x0 + t, y0, y1, z0, z1, c, n=(1, 2, n * 2))
    d = x0 if aperta else x0 + t
    M.asse(d, x1, y0, y1, z0, z0 + t, c, n=(n, 2, 1))
    M.asse(d, x1, y0, y1, z1 - t, z1, c, n=(n, 2, 1))
    M.asse(x1 - t, x1, y0, y1, z0 + t, -w / 2, c, n=(1, 2, n))
    M.asse(x1 - t, x1, y0, y1, w / 2, z1 - t, c, n=(1, 2, n))
    M.asse(x1 - t, x1, y0 + h, y1, -w / 2, w / 2, c)


def cornice_porta(C, x, y, w, h):
    for s in (-1, 1):
        a, b = sorted((s * w / 2, s * (w / 2 + 0.15)))
        C.I.asse(x - 0.02, x + 0.1, y, y + h + 0.15, a, b, PIETRA)
    C.I.asse(x - 0.02, x + 0.1, y + h, y + h + 0.15, -w / 2, w / 2, PIETRA)


# ============================================================ municipio
def municipio():
    hx, hz, H = 7, 18, 11.4
    C = Casa('municipio-navi', 11, hx, hz, (0.68, 0.59, 0.4))
    M, I, D = C.M, C.I, C.D
    M.asse(-hx, hx, 0, 0.9, -hz, hz, PIETRA, n=(2, 1, 6))
    M.asse(-hx, hx, 4.5, H, -hz, hz, C.muro(C.c), n=(4, 3, 10))
    stanza(C, -hx, hx, -hz, hz, 0.9, 4.5, 0.3, (2.2, 2.7), C.c, n=5)
    C.zoccolo_tetto(H, CALCE)
    for s in (-1, 1):  # lo zoccolo davanti, di qua e di là dalla gradinata
        a, b = sorted((s * 5.2, s * (hz + 0.06)))
        M.asse(hx - 0.06, hx + 0.06, 0, 0.7, a, b, PIETRA_S, n=(1, 1, 5))
    for lato, l in (('x+', hz), ('x-', hz), ('z+', hx), ('z-', hx)):
        C.b(M, lato, 0, 0.09, 4.4, 4.62, -l, l, CALCE, n=(1, 1, 1), storta=0.03)
    for i in range(9):
        z = -hz + 0.4 + i * (2 * hz - 0.8) / 8
        if abs(z) > 5.5:
            M.asse(hx, hx + 0.2, 0.7, H, z - 0.3, z + 0.3, CALCE, n=(1, 4, 1), storta=0.03)
    for f in range(3):
        y = 1.5 + f * 3.5
        for s in (-1, 1):
            C.fila('x+', s * 5.4, s * hz, 6, y, 1.2, 1.9)
            C.fila('z+' if s > 0 else 'z-', -hx, hx, 4, y, 1.2, 1.9)
        C.fila('x-', -hz, hz, 12, y, 1.2, 1.7, colata=False)
        if f:
            C.fila('x+', -5, 5, 3, y, 1.4, 2.1, tipo='tenda' if f == 1 else None)
    C.gradini(hx, 6, 5.2)
    cornice_porta(C, hx, 0.9, 2.2, 2.7)
    # le colonne, un po' panciute; a una è caduto l'intonaco
    for z in (-4.6, -1.9, 1.9, 4.6):
        M.tornio(hx + 0.55, z, [(0.35, 1.15), (0.36, 3.6), (0.31, 7), (0.29, 9.3)], CALCE, 9, tappi=False)
        for y0, y1 in ((0.9, 1.15), (9.3, 9.6)):
            M.asse(hx + 0.12, hx + 0.98, y0, y1, z - 0.43, z + 0.43, PIETRA, storta=0.02)
    for y0, y1, a0, a1 in ((1.3, 2.9, -0.9, 0.7), (4.6, 5.5, -0.2, 1.0)):
        vs = [(hx + 0.55 + math.cos(a) * 0.375, y, -1.9 + math.sin(a) * 0.375) for y in (y0, (y0 + y1) / 2 + 0.1, y1) for a in [a0 + (a1 - a0) * j / 3 for j in range(4)]]
        I.facce(vs, [(i * 4 + j, (i + 1) * 4 + j, (i + 1) * 4 + j + 1, i * 4 + j + 1) for i in range(2) for j in range(3)], MATTONE)
    # architrave, scritta e timpano
    M.asse(hx - 0.1, hx + 1.1, 9.6, 10.6, -5.4, 5.4, CALCE, n=(1, 1, 6), storta=0.03)
    C.insegna('PRIMARIA', hx + 1.1, 10.1, 0.62, ROSSO, cade=5)
    f0, f1, y0, y1 = hx - 1.5, hx + 1.12, 10.6, 13.55
    M.facce([(f0, y0, -5.4), (f0, y0, 5.4), (f0, y1, 0), (f1, y0, -5.4), (f1, y0, 5.4), (f1, y1, 0)], [(3, 5, 4), (0, 1, 2), (0, 3, 4, 1), (1, 4, 5, 2), (0, 2, 5, 3)], C.c)
    for s in (-1, 1):  # gli spioventi, di lamiera
        a = math.atan2(y1 - y0, 5.4)
        M.asse(f0 - 0.1, f1 + 0.22, -0.09, 0.09, -3.2, 3.2, lambda p: misto(LAMIERA, RUGGINE, 0.4 + 0.4 * math.sin(p.z * 2)), n=(1, 1, 4), at=lambda q, s=s, a=a: (q.x, (y0 + y1) / 2 + 0.05 + q.y * math.cos(a) - s * q.z * math.sin(a), s * 2.72 + q.z * math.cos(a) + s * q.y * math.sin(a)))
    M.asse(-3, hx - 1.5, H + 0.6, H + 2, -2.4, 2.4, CALCE, n=(3, 1, 2))
    # l'orologio, fermo alle quattro e venti
    I.facce([(f1 + 0.1, 11.7 + math.cos(i * math.pi / 5) * 0.92, math.sin(i * math.pi / 5) * 0.92) for i in range(10)] + [(f1 - 0.02, 11.7 + math.cos(i * math.pi / 5) * 0.92, math.sin(i * math.pi / 5) * 0.92) for i in range(10)],
            [tuple(range(10))] + [(i, 10 + i, 10 + (i + 1) % 10, (i + 1) % 10) for i in range(10)], FERRO_S)
    C.L.facce([(f1 + 0.145, 11.7 + math.cos(i * math.pi / 5) * 0.78, math.sin(i * math.pi / 5) * 0.78) for i in range(10)], [tuple(range(10))], (0.82, 0.76, 0.56))
    for l, a, g in ((0.42, 2.27, 0.09), (0.62, 2.1, 0.06)):
        d = Vector((0, math.cos(a), -math.sin(a)))
        I.giro([Vector((f1 + 0.19, 11.7, 0)) - d * 0.1, Vector((f1 + 0.19, 11.7, 0)) + d * l], g / 2, NERO, 4)
    C.bandiera(-1, H + 2, 0, 4.2, 0.2)
    # i vasi di cemento coi cespugli secchi, e i due lampioncini: uno è rotto
    for s in (-1, 1):
        M.tornio(hx + 1.4, s * 8, [(0.34, 0), (0.42, 0.2), (0.55, 0.66), (0.44, 0.66), (0.4, 0.52)], CEM, 8)
        for i in range(5):
            a = i * 1.26 + s
            I.giro([(hx + 1.4, 0.5, s * 8), (hx + 1.4 + math.cos(a) * 0.2, 0.95, s * 8 + math.sin(a) * 0.2), (hx + 1.4 + math.cos(a) * 0.42, 1.12 + 0.1 * (i % 2), s * 8 + math.sin(a) * 0.42)], 0.03, (0.33, 0.29, 0.17), 3, r1=0.015)
            I.palla(hx + 1.4 + math.cos(a) * 0.34, 1.02 + 0.12 * (i % 2), s * 8 + math.sin(a) * 0.34, 0.2, 0.15, 0.2, (0.29, 0.31, 0.16) if i % 3 else (0.4, 0.32, 0.17), 5, 3)
        I.asse(hx, hx + 0.35, 3.62, 3.68, s * 1.7 - 0.03, s * 1.7 + 0.03, FERRO_S)
        if s < 0:
            C.L.asse(hx + 0.17, hx + 0.35, 3.25, 3.58, s * 1.7 - 0.09, s * 1.7 + 0.09, ACCESA)
        else:
            I.filo((hx + 0.3, 3.6, s * 1.7), (hx + 0.32, 3.2, s * 1.7 + 0.05), 0.012, NERO, 0, 2)
    # gli anni
    for lato, t, y, ru, rv in (('x+', -11.7, 4.0, 0.55, 0.9), ('x+', 9.6, 7.6, 0.6, 1.1), ('x+', 16.6, 1.6, 0.5, 0.8), ('x+', -15.9, 9.3, 0.5, 0.8), ('z+', 3.5, 4.0, 0.7, 1.2), ('z-', -3.4, 7.6, 0.6, 1.1), ('x-', 6, 4.1, 1.6, 0.7), ('x-', -11, 1.2, 1.3, 0.7)):
        C.scrostato(lato, t, y, ru, rv)
    for lato, t, y, l, v in (('x+', 13.8, 11.2, 3, 1), ('x+', -7.4, 8.2, 2.6, -1), ('z+', -3.4, 8, 3, 1), ('x-', -3, 10.8, 3, 1)):
        C.crepa(lato, t, y, l, v)
    for lato, t, w, l in (('x+', -9.4, 0.9, 3.4), ('x+', 11.6, 0.7, 2.6), ('x+', 7.4, 0.8, 2), ('z+', 0, 1.1, 3.6), ('z-', 0, 0.9, 2.6), ('x-', 3, 1.4, 4), ('x-', -9, 1, 3)):
        C.cola(lato, t, H, w, l)
    for z, l in ((-3.4, 0.7), (0.9, 0.5), (3.1, 0.8)):
        D.colata('x+', (hx + 1.104, 9.95, z), 0.5, l * 0.45, (0.45, 0.4, 0.3))
    C.toppa('x-', 12.5, 3.4, 1.6, 1.1)
    for lato in ('x+', 'z+', 'z-', 'x-'):
        C.verderame(lato, *((-17, -7) if lato == 'x+' else (-6, 6) if lato[0] == 'z' else (-17, 17)), 4)
    C.pluviale('x+', -17.6, H)
    C.pluviale('x+', 17.6, H, rotto=5.4)
    C.pluviale('x-', 0.4, H)
    I.filo((hx + 0.1, 8.1, 17.3), (hx + 0.1, 8.3, 5.6), 0.025, NERO, 0.7, 6)
    C.fine()


# ============================================================ milizia
def milizia():
    hx, hz, H = 5, 10, 6.6
    C = Casa('milizia-navi', 31, hx, hz, (0.38, 0.45, 0.48))
    M, I, D, S = C.M, C.I, C.D, (0.23, 0.29, 0.34)
    C.corpo(H, S, (3, 4, 7))
    M.asse(hx - 0.06, hx + 0.06, 0, 0.7, -hz - 0.06, hz + 0.06, PIETRA_S, n=(1, 1, 6))
    for lato, l in (('x+', hz), ('x-', hz), ('z+', hx), ('z-', hx)):
        C.b(M, lato, 0, 0.03, 3.32, 3.74, -l, l, lambda p: misto(BLU, C.c, 0.3 + 0.25 * math.sin(p.x * 2 + p.z * 3)), n=(1, 1, 6) if lato[0] == 'x' else (4, 1, 1))
    for s in (-1, 1):
        lato = 'z+' if s > 0 else 'z-'
        C.fila('x+', s * 2.8, s * hz, 3, 1.4, 1.3, 1.4, sbarre=True, tipo='accesa' if s > 0 else 'tenda')
        C.fila(lato, -hx, hx, 3, 1.5, 1.1, 1.2, sbarre=True)
        C.fila(lato, -hx, hx, 3, 4.4, 1.1, 1.3)
    C.fila('x+', -hz, hz, 7, 4.4, 1.3, 1.4)
    C.fila('x-', -hz, hz, 7, 4.4, 1.2, 1.3, colata=False)
    C.gradini(hx, 2, 1.8)
    C.porta(hx, 0.3, 1.6, 2.2, S, anta=(0.33, 0.35, 0.33))
    # la pensilina di cemento coi ferri di fuori, e l'insegna: metà dei tubi non si accende
    M.asse(hx, hx + 1.3, 2.75, 2.9, -1.7, 1.7, CEM_S, n=(2, 1, 4), storta=0.05)
    for z in (-1.5, -1.2, -0.95):
        I.giro([(hx + 1.25, 2.78, z), (hx + 1.42, 2.72, z + 0.04)], 0.015, RUGGINE, 3)
    I.asse(hx + 0.02, hx + 0.15, 3.05, 3.95, -2.6, 2.6, LAMIERA_S)
    C.L.rett('x+', (hx + 0.19, 3.5, 0.95), 3.2, 0.8, (0.86, 0.85, 0.76))
    I.rett('x+', (hx + 0.19, 3.5, -1.62), 1.85, 0.8, (0.52, 0.51, 0.45))
    I.scritta('MILITIA', 0.52, 'x+', (hx + 0.21, 3.5, 0), BLU, storta=0.04, tremolio=0.03, largo=4.6, spess=0.03, grossa=0.02)
    M.post(hx + 1, 0, 2.9, 3.08, 0.1, BLU)
    # l'antenna, coi tiranti
    I.giro([(-2, H + 0.6, 6), (-1.9, H + 7.6, 6.15)], 0.05, FERRO_S, 5)
    for y, l in ((4.5, 2.4), (5.6, 1.8), (6.6, 1.2)):
        I.giro([(-1.95, H + 0.6 + y - 0.08, 6 - l / 2), (-1.95, H + 0.6 + y + 0.05, 6 + l / 2)], 0.025, FERRO_S, 3)
    for a in (0, 2.1, 4.2):
        I.filo((-2 + math.cos(a) * 2, H + 0.6, 6 + math.sin(a) * 2), (-1.95, H + 5, 6.1), 0.015, FERRO_S, 0.1, 2)
    C.bandiera(hx + 1.2, 0, 4.2, 5.6, 0.1)
    # la bacheca dei ricercati, la panchina di chi aspetta
    I.asse(hx, hx + 0.08, 1.2, 2.3, -2.62, -1.3, LEGNO_S, storta=0.03)
    for i, (z, y) in enumerate(((-1.58, 1.98), (-1.95, 1.93), (-2.32, 2.0), (-1.66, 1.5), (-2.05, 1.47))):
        D.rett('x+', (hx + 0.085, y, z), 0.28, 0.36, CARTA if i % 2 else (0.7, 0.68, 0.6), gira=(i % 3 - 1) * 0.08)
        D.rett('x+', (hx + 0.09, y + 0.04, z), 0.14, 0.16, (0.3, 0.29, 0.27), gira=(i % 3 - 1) * 0.08)
    for lato, t, y, ru, rv in (('x+', 9.3, 4.0, 0.5, 0.9), ('x+', -8.9, 0.95, 0.8, 0.45), ('z+', -1.7, 3.9, 0.7, 0.8), ('z-', 1.8, 1.2, 0.6, 0.8), ('x-', 4, 2, 1.5, 1.1), ('x-', -6, 3.6, 1, 0.8)):
        C.scrostato(lato, t, y, ru, rv, 'cemento' if ru > 0.7 else 'mattoni')
    C.crepa('x+', -4.3, 6.4, 2.2)
    C.crepa('z+', 2, 6.3, 2.6, -1)
    for lato, t, w, l in (('x+', 1.5, 0.8, 1.6), ('x+', -7.2, 0.7, 2), ('z+', 1.7, 0.8, 2), ('x-', 0, 1.2, 3), ('z-', -1.6, 0.8, 2.4)):
        C.cola(lato, t, H, w, l)
    for lato in ('x+', 'x-', 'z+', 'z-'):
        C.verderame(lato, -9 if lato[0] == 'x' else -4, -3 if lato[0] == 'x' else 4, 3)
    C.pluviale('x+', 9.75, H)
    C.pluviale('x+', -9.75, H, rotto=3.1)
    C.fine()


# ============================================================ posta
def posta():
    hx, hz, H = 5, 6, 4.2
    C = Casa('posta-navi', 51, hx, hz, (0.47, 0.55, 0.57))
    M, I, D = C.M, C.I, C.D
    C.corpo(H, CALCE, (3, 3, 4))
    M.asse(hx - 0.06, hx + 0.06, 0, 0.7, -hz - 0.06, hz + 0.06, PIETRA_S, n=(1, 1, 4))
    C.finestra('x+', 3.7, 1.2, 2.2, 1.6, tipo='tenda', sbarre=True)
    C.finestra('x+', -3.7, 1.2, 2.2, 1.6, tipo='vetro', sbarre=True)
    C.fila('z+', -hx, hx, 3, 1.4, 1.2, 1.4)
    C.fila('z-', -hx, hx, 3, 1.4, 1.2, 1.4)
    C.finestra('x-', 2, 2.2, 1.2, 0.9, tipo='assi')
    C.finestra('x-', -2.6, 1.2, 1.2, 1.4, tipo='murata')
    C.gradini(hx, 2, 1.5)
    C.porta(hx, 0.3, 1.5, 2.2, (0.16, 0.27, 0.45), anta=(0.21, 0.3, 0.4))
    # la tettoia di lamiera ondulata che s'imbarca, su due puntelli
    imb = lambda z: -0.16 * max(0, math.sin((z + 5.2) / 10.4 * math.pi)) - (0.12 if z < -4 else 0)
    onda = lambda u, v: (hx + v * 1.5, 3.1 + imb(-5.2 + u * 10.4) - v * 0.1 + 0.035 * (round(u * 26) % 2), -5.2 + u * 10.4)
    M.telo(onda, 26, 1, lambda u, v: misto(LAMIERA, RUGGINE, 0.25 + 0.75 * max(0, math.sin(u * 19)) * v), doppio=True)
    for z in (-4.6, 4.6, -1.5, 1.5):
        I.giro([(hx, 2.35, z), (hx + 1.35, 2.9 + imb(z), z)], 0.03, FERRO_S, 4)
    C.insegna('POSTA', hx, 3.66, 0.62, (0.16, 0.27, 0.47), cade=3)
    # la cassetta delle lettere, il cartello degli orari, il telefono che non c'è più
    I.asse(hx, hx + 0.32, 1, 1.7, 1.45, 1.95, (0.18, 0.28, 0.45), storta=0.02)
    I.giro([(hx, 1.7, 1.7), (hx + 0.32, 1.7, 1.7)], 0.24, (0.18, 0.28, 0.45), 6)
    D.rett('x+', (hx + 0.325, 1.55, 1.7), 0.34, 0.05, NERO)
    D.macchia('x+', (hx + 0.325, 1.12, 1.62), 0.16, 0.1, RUGGINE)
    D.rett('x+', (hx + 0.006, 1.75, -1.5), 0.5, 0.7, CARTA, gira=0.05)
    for i in range(5):
        D.rett('x+', (hx + 0.012, 1.95 - i * 0.1, -1.5), 0.36, 0.035, (0.3, 0.3, 0.36), gira=0.05)
    for lato, t, y, ru, rv in (('x+', 5.3, 0.9, 0.5, 0.4), ('x+', -5.5, 3.5, 0.4, 0.5), ('z+', 1.7, 3, 0.7, 0.8), ('z-', -1.7, 1, 0.7, 0.7), ('x-', 4.4, 1.3, 1, 0.9)):
        C.scrostato(lato, t, y, ru, rv)
    C.crepa('z+', -1.8, 4, 2)
    C.crepa('x+', 2.4, 4.1, 0.9)
    for lato, t, w, l in (('x+', -2.6, 0.6, 0.9), ('z+', 3.6, 0.8, 1.6), ('z-', 1.6, 0.8, 1.7), ('x-', 0, 1.1, 2.2)):
        C.cola(lato, t, H, w, l)
    for lato in ('x+', 'z+', 'z-', 'x-'):
        C.verderame(lato, -5, -1.8 if lato == 'x+' else 4.5, 3)
    C.pluviale('z+', 4.7, H)
    C.pluviale('z-', -4.7, H, rotto=2)
    C.fine()


# ============================================================ mensa della fabbrica
def mensa():
    hx, hz, H = 8, 18, 5
    C = Casa('mensa-navi', 71, hx, hz, (0.58, 0.5, 0.4))
    M, I, D = C.M, C.I, C.D
    C.corpo(H, CEM_S, (3, 3, 9))
    M.asse(hx - 0.06, hx + 0.06, 0, 0.7, -hz - 0.06, hz + 0.06, PIETRA_S, n=(1, 1, 9))
    q = C.q
    # le vetrate a quadri: qualcuno è di compensato, uno di lamiera
    for s in (-1, 1):
        for i in range(5):
            t = s * (2 + (i + 0.5) * 16 / 5)
            C.b(I, 'x+', -0.02, 0.06, 1.1, 3.8, t - 1.35, t + 1.35, CEM_C)
            for a in range(3):
                for b in range(2):
                    o, w, h = C.p('x+', 0.145, 1.78 + b * 1.34, t - 0.88 + a * 0.88), 0.78, 1.24
                    k = q.random()
                    if k < 0.12:
                        I.rett('x+', o, w, h, LEGNO_C if k < 0.08 else LAMIERA)
                    elif k < 0.2:
                        C.L.rett('x+', o, w, h, scala(ACCESA, 0.8))
                    elif k < 0.4:
                        I.rett('x+', o, w, h, (0.36, 0.35, 0.3))  # imbiancato, per non far guardare dentro
                    else:
                        C.V.rett('x+', o, w, h, VETRO)
            C.b(I, 'x+', -0.02, 0.2, 1, 1.1, t - 1.45, t + 1.45, PIETRA_S)
            C.cola('x+', t + q.uniform(-1, 1), 1, 0.3, 0.7)
        C.fila('z+' if s > 0 else 'z-', -hx, hx, 4, 2.2, 1.8, 1.4)
    C.fila('x-', -hz, hz, 9, 3, 1.4, 1, colata=False)
    C.gradini(hx, 2, 2.2)
    C.porta(hx, 0.3, 2.2, 2.4, (0.33, 0.24, 0.17), anta=(0.4, 0.33, 0.24))
    M.asse(hx, hx + 1.8, 3.1, 3.25, -2.6, 2.6, CEM_S, n=(2, 1, 4), storta=0.06)
    I.giro([(hx + 1.6, 0, 2.3), (hx + 1.55, 3.12, 2.25)], 0.07, LEGNO, 4)  # il puntello
    C.insegna('CANTINA', hx, 4.32, 0.72, ROSSO, cade=5)
    # i comignoli della cucina, neri di grasso
    for i, z in enumerate((-11, -9.6, 10)):
        M.tornio(-5 + i * 0.03, z, [(0.35, H + 0.5), (0.34, H + 2.6 - 0.3 * (i == 1)), (0.36, H + 3.2 - 0.3 * (i == 1))], lambda p: misto(LAMIERA, (0.16, 0.13, 0.11), (p.y - H) / 3.4), 7)
        if i != 1:
            M.tornio(-5 + i * 0.03, z, [(0.6, H + 3.3), (0.06, H + 3.7)], RUGGINE, 7)
    M.asse(-7, -3.4, H + 0.6, H + 1.7, -3, 3, CEM, n=(2, 1, 2))
    for i in range(4):
        M.tornio(-hx - 0.8 + 0.05 * (i % 2), -8 + i * 1.1, [(0.4, 0), (0.42, 0.33), (0.39, 0.36), (0.42, 0.66), (0.4, 1)], T.ruggine(RUGGINE_C if i % 2 else LAMIERA, 0, 1.1), 8)
    I.asse(-hx - 0.1, -hx + 0.02, 0, 2.2, -4, -3, FERRO_S, storta=0.01)
    D.macchia('x-', C.p('x-', 0.004, 2.7, -3.5), 0.9, 0.9, (0.2, 0.17, 0.13))  # il fumo della cucina
    # il menù scritto a mano
    I.asse(hx, hx + 0.05, 1.3, 2.5, -2.05, -1.35, (0.13, 0.17, 0.15), storta=0.02)
    for i, r in enumerate(('БОРЩ', 'КАША', 'ЧАЙ')):
        D.scritta(r, 0.17, 'x+', (hx + 0.056, 2.22 - i * 0.32, -1.7), (0.66, 0.66, 0.6), largo=0.56)
    for lato, t, y, ru, rv in (('x+', 17.6, 1.2, 0.4, 0.7), ('x+', -17.5, 4.1, 0.45, 0.7), ('x+', 10, 4.4, 1, 0.35), ('z+', 0, 1.2, 1.3, 0.8), ('z-', 4, 1.3, 1.1, 0.7), ('x-', 7, 1.6, 2, 1.1), ('x-', -12, 1.5, 1.4, 1)):
        C.scrostato(lato, t, y, ru, rv, 'cemento' if ru > 1.2 else 'mattoni')
    C.crepa('x+', 5.3, 4.9, 1)
    C.crepa('z+', -4, 4.8, 2.8)
    C.crepa('x-', 2, 4.8, 3)
    for i, t in enumerate((-14, -7.5, 7, 13.5)):
        C.cola('x+', t, H, 0.7, 1.1)
        C.cola('x-', t + 1, H, 1.2, 1.7 + i * 0.4)
    for lato in ('x+', 'x-', 'z+', 'z-'):
        C.verderame(lato, *((-17, -4) if lato[0] == 'x' else (-7, 7)), 4)
    C.pluviale('z+', 7.6, H)
    C.pluviale('z-', 7.6, H, rotto=2.4)
    C.fine()


# ============================================================ circolo
def circolo():
    hx, hz, H = 7, 14, 7.8
    C = Casa('circolo-navi', 91, hx, hz, (0.45, 0.25, 0.19))
    M, I, D, q = C.M, C.I, C.D, C.q
    C.corpo(H, CALCE, (4, 4, 8))
    M.asse(hx - 0.06, hx + 0.06, 0, 0.7, -hz - 0.06, hz + 0.06, PIETRA_S, n=(1, 1, 7))
    for s in (-1, 1):
        lato = 'z+' if s > 0 else 'z-'
        C.fila(lato, -hx, hx, 3, 1.4, 1.4, 1.7)
        C.fila(lato, -hx, hx, 3, 5, 1.4, 1.7)
        C.finestra('x+', s * 2.9, 0.9, 1.7, 2.1, tipo='accesa' if s > 0 else 'tenda')
        # il mosaico: un sole di tessere sul cemento; dove sono cadute si vede il fondo
        a, b = sorted((s * 6.2, s * 12.8))
        M.asse(hx, hx + 0.06, 1.2, 6.6, a, b, CEM, n=(1, 3, 3))
        for i in range(9):
            for j in range(7):
                if q.random() < 0.13 or (s > 0 and i > 5 and j < 2) or (s < 0 and i < 3 and j > 4):
                    continue
                d = math.hypot(i - 4, (j - 3) * 1.05)
                cielo = q.choice([(0.17, 0.27, 0.43), (0.27, 0.42, 0.5), (0.22, 0.34, 0.46)])
                c = GIALLO if d < 1.5 else ROSSO if d < 2.5 else (0.68, 0.5, 0.2) if d > 2.9 and (i - 4) * (j - 3) == 0 else cielo
                D.rett('x+', (hx + 0.064, 1.6 + j * 0.77, s * (6.6 + i * 0.725)), 0.64, 0.68, scala(c, q.uniform(0.75, 1.05)), gira=q.uniform(-0.05, 0.05))
    C.fila('x+', -5, 5, 3, 5.5, 1.6, 1.7)
    C.fila('x-', -hz, hz, 8, 4.9, 1.3, 1.6, colata=False)
    C.gradini(hx, 3, 4.4)
    C.porta(hx, 0.45, 2, 2.4, (0.27, 0.19, 0.13))
    M.asse(hx, hx + 1.6, 3.7, 4.1, -5.2, 5.2, CALCE, n=(1, 1, 5), storta=0.05)
    for z in (-5, 5):
        M.asse(hx + 1.1, hx + 1.5, 0, 3.7, z - 0.2, z + 0.2, CALCE, n=(1, 3, 1), storta=0.03)
        D.strati('x+', (hx + 1.504, 1.1 if z < 0 else 2.6, z), 0.15, 0.4, [(1, scala(CALCE, 0.7)), (0.8, MATTONE)], 0.004, 9)
    for i, z in enumerate((-4.1, -0.6, 2.7)):
        D.colata('x+', (hx + 1.604, 4.08, z), 0.6, 0.35, (0.4, 0.36, 0.28))
    I.giro([(hx + 1.5, 4.1, -1.5), (hx + 1.5, 4.3, -1.5)], 0.03, FERRO, 3)
    I.giro([(hx + 1.5, 4.1, 1.5), (hx + 1.5, 4.3, 1.5)], 0.03, FERRO, 3)
    I.giro([(hx + 1.5, 4.24, -1.8), (hx + 1.5, 4.24, 1.8)], 0.03, FERRO, 3)
    C.insegna('CLUB', hx + 1.47, 4.62, 0.82, (0.72, 0.6, 0.34), cade=1)
    # la stella sul tetto: a una punta manca la lamiera
    I.giro([(hx - 0.5, H + 0.6, 0), (hx - 0.5, H + 3.1, 0)], 0.07, FERRO_S, 5)
    pt = [Vector((0, math.cos(i * math.pi / 5 + 0.12), math.sin(i * math.pi / 5 + 0.12))) * (0.92 if i % 2 == 0 else 0.38) for i in range(10)]
    o = Vector((hx - 0.5, H + 2.65, 0))
    for s in (-1, 1):
        for i in range(10):
            if i in (4, 5):
                continue
            a, b = o + pt[i], o + pt[(i + 1) % 10]
            m = o + Vector((s * 0.17, 0, 0))
            I.facce([m, a, b] if s < 0 else [m, b, a], [(0, 1, 2)], T.ruggine((0.5, 0.11, 0.09), o.y - 1, o.y + 0.9, 0.8))
    for i in (4, 5):
        I.giro([o + pt[i], o + pt[i + 1]], 0.03, RUGGINE, 3)
    for lato, t, y, ru, rv in (('x+', 13.5, 5.6, 0.4, 0.9), ('z+', 2.3, 3.9, 0.8, 0.8), ('z-', -2.2, 1.3, 0.7, 0.8), ('x-', 5, 2, 1.7, 1.2), ('x-', -9, 3.6, 1.2, 0.9)):
        D.strati(lato, C.p(lato, 0.004, y, t), ru, rv, [(1, scala(C.c, 1.35)), (0.85, misto(C.c, CEM, 0.7))], 0.004, 11)
    C.crepa('x+', -4.2, 7.6, 1.8)
    C.crepa('z+', -2.4, 7.6, 3)
    for lato, t, w, l in (('x+', 3.6, 0.7, 1.4), ('x+', -13.4, 0.6, 3), ('z+', 0, 1, 1.6), ('z-', 2.4, 1, 2.8), ('x-', 2, 1.3, 3)):
        C.cola(lato, t, H, w, l, (0.27, 0.17, 0.13))
    for lato in ('x+', 'x-', 'z+', 'z-'):
        C.verderame(lato, *((-13, -5) if lato[0] == 'x' else (-6, 6)), 3)
    C.pluviale('x+', 5.75, H)
    C.pluviale('x+', -5.75, H, rotto=4.6)
    # i manifesti del film e del ballo, uno sull'altro
    for i, (z, y, c) in enumerate(((1.62, 1.75, (0.55, 0.42, 0.2)), (1.55, 1.5, (0.62, 0.58, 0.48)), (-1.6, 1.7, (0.45, 0.2, 0.17)))):
        D.rett('x+', (hx + 0.006 + i * 0.004, y, z), 0.5, 0.72, c, gira=(-0.07, 0.1, 0.03)[i])
    C.fine()


# ============================================================ scuola
def scuola():
    hx, hz, H = 8, 19, 10.8
    C = Casa('scuola-navi', 111, hx, hz, (0.64, 0.57, 0.46))
    M, I, D, q = C.M, C.I, C.D, C.q
    C.corpo(H, CEM, (4, 5, 9))
    M.asse(hx - 0.06, hx + 0.06, 0, 0.7, -hz - 0.06, hz + 0.06, PIETRA_S, n=(1, 1, 9))
    fasce = [None, (0.33, 0.47, 0.5), (0.6, 0.42, 0.23)]
    for f in range(3):
        y = 1.3 + f * 3.5
        C.fila('x+', -hz, hz, 14, y, 1.9, 1.9, salta=(lambda t: abs(t) < 2.8) if f == 0 else None)
        C.fila('x-', -hz, hz, 14, y, 1.9, 1.9, colata=False)
        for lato in ('z+', 'z-'):
            C.fila(lato, -hx, hx, 2, y, 1.4, 1.7)
        if f:
            c = fasce[f]
            M.asse(hx, hx + 0.05, y - 1.15, y - 0.25, -hz, hz, lambda p, c=c: misto(c, C.c, 0.25 + 0.3 * math.sin(p.z * 1.7 + p.y)), n=(1, 1, 12))
            for i in range(4):
                D.macchia('x+', (hx + 0.054, y - 0.7 + q.uniform(-0.25, 0.25), q.uniform(-17, 17)), q.uniform(0.4, 1.1), 0.25, C.c if i % 2 else CEM)
    # i fiocchi di carta e i disegni attaccati ai vetri
    for i in range(11):
        t = -hz + (q.randrange(14) + 0.5) * 2 * hz / 14
        y = 1.3 + q.randrange(3) * 3.5
        if y < 2 and abs(t) < 2.8:
            continue
        D.rett('x+', (hx + 0.15, y + q.uniform(0.6, 1.3), t + q.choice((-0.45, 0.45)) + q.uniform(-0.1, 0.1)), 0.3, 0.26, q.choice([CARTA, (0.6, 0.3, 0.25), (0.35, 0.5, 0.55), (0.7, 0.6, 0.3)]), gira=q.uniform(-0.3, 0.3))
    C.gradini(hx, 3, 2.4)
    C.porta(hx, 0.45, 2, 2.3, (0.23, 0.36, 0.3), anta=(0.27, 0.36, 0.29))
    M.asse(hx, hx + 2, 3.2, 3.4, -3.2, 3.2, CEM_S, n=(2, 1, 4), storta=0.06)
    for s in (-1, 1):
        I.giro([(hx + 1.8, 0, s * 3), (hx + 1.8, 3.2, s * 3)], 0.09, lambda p: misto((0.3, 0.42, 0.44), RUGGINE, 0.7 * max(0, 1 - p.y)), 6)
    C.insegna('SCOALA', hx + 1.95, 3.78, 0.62, (0.18, 0.28, 0.46), cade=4)
    for z in (-1.7, 1.7):
        I.giro([(hx + 1.95, 3.4, z), (hx + 1.95, 4.05, z)], 0.025, FERRO, 3)
    C.bandiera(hx + 3, 0, -5.5, 6, -0.15)
    D.scritta('7Б', 0.5, 'x+', (hx + 0.006, 1.15, -2.55), (0.28, 0.3, 0.4), storta=0.15)
    for lato, t, y, ru, rv in (('x+', 18.5, 1.5, 0.4, 0.9), ('x+', -18.5, 8.2, 0.4, 0.9), ('x+', 5.45, 4.4, 0.35, 0.5), ('z+', 0, 5, 1.5, 1.1), ('z-', 0, 2, 1.3, 1.3), ('z+', -6.6, 8.6, 0.8, 0.9), ('x-', 0, 4.1, 0.9, 0.5)):
        C.scrostato(lato, t, y, ru, rv, 'cemento' if ru > 1.2 else 'mattoni')
    C.crepa('z+', 1.5, 10.6, 4)
    C.crepa('z-', -1, 9, 3.6, -1)
    for lato, t, w, l in (('x+', -13.6, 0.7, 1), ('x+', 8.1, 0.7, 1), ('z+', 0, 1.6, 4), ('z-', 0.8, 1.2, 5), ('x-', 5, 0.8, 1.1), ('x-', -11, 0.9, 1)):
        C.cola(lato, t, H, w, l)
    for lato in ('x+', 'x-', 'z+', 'z-'):
        C.verderame(lato, *((-18, -4) if lato[0] == 'x' else (-7, 7)), 4)
    C.pluviale('x+', -13.55, H)
    C.pluviale('x+', 13.55, H, rotto=4)
    C.fine()


# ============================================================ mercato
def lastra(P, fn, nu, nv, c, onda=0.05, passo=2):
    """lamiera ondulata: fn(u, v) → punto e normale"""
    def f(u, v):
        p, n = fn(u, v)
        return Vector(p) + Vector(n) * (onda * (round(u * nu) % passo))
    P.telo(f, nu, nv, c, doppio=True)


def mercato():
    hx, hz, H = 8, 12, 4.4
    C = Casa('mercato-navi', 131, hx, hz, (0.64, 0.56, 0.42))
    M, I, D, q = C.M, C.I, C.D, C.q
    M.asse(-hx, hx, 0, 0.12, -hz, hz, CEM_S, n=(5, 1, 8))
    M.asse(-hx, -hx + 0.25, 0, H, -hz, hz, C.muro(C.c), n=(1, 3, 8))
    for i in range(9):  # il pavimento: pozze, bucce, unto
        D.macchia('y+', (q.uniform(-6, 7), 0.124, q.uniform(-11, 11)), q.uniform(0.4, 1.3), q.uniform(0.3, 0.9), q.choice([(0.24, 0.23, 0.2), (0.3, 0.27, 0.2), (0.27, 0.29, 0.2)]), 9)
    for x in (-2.6, 2.6, hx - 0.3):
        for z in (-hz + 0.3, -4, 4, hz - 0.3):
            I.tornio(x, z, [(0.2, 0.12), (0.2, 0.24), (0.12, 0.3), (0.12, H)], T.ruggine((0.27, 0.36, 0.35), 0, 2.2), 6, tappi=False)
            for s in (-1, 1):
                I.giro([(x, H - 0.9, z), (x, H - 0.05, z + s * 0.75)], 0.045, (0.25, 0.32, 0.31), 4, tappi=False) if abs(z + s) < hz else None
    # tre volte di lamiera: fogli di anni diversi, uno di plastica, un buco coperto col telone
    fogli = [LAMIERA, LAMIERA_S, RUGGINE, misto(LAMIERA, RUGGINE, 0.5), misto(LAMIERA, RUGGINE, 0.25), RUGGINE_C, (0.36, 0.43, 0.4)]
    for k, cz in enumerate((-8, 0, 8)):
        for j in range(4):
            x0, x1 = -8.5 + j * 4.25, -8.5 + (j + 1) * 4.25
            col = [q.choice(fogli) for _ in range(6)]
            giu = q.uniform(0, 0.05)

            def arco(u, v, x0=x0, x1=x1, cz=cz, giu=giu):
                a = v * math.pi
                return (x0 + (x1 - x0 + 0.1) * u, H + math.sin(a) * 1.5 - giu, cz + math.cos(a) * 4), (0, math.sin(a), math.cos(a))
            lastra(M, arco, 4, 6, lambda u, v, col=col: col[min(5, int(v * 6))], onda=0.07)
    I.telo(lambda u, v: (1 + u * 2.6, H + math.sin(1 + v * 0.9) * 1.62 + 0.03, math.cos(1 + v * 0.9) * 4.1), 2, 3, (0.2, 0.32, 0.42), doppio=True)
    # la fascia davanti, con la scritta a pennello
    M.asse(hx - 0.1, hx + 0.1, H - 0.1, H + 0.7, -hz, hz, lambda p: misto((0.6, 0.57, 0.48), RUGGINE, 0.35 + 0.35 * math.sin(p.z * 1.9)), n=(1, 1, 12), storta=0.05)
    D.scritta('PIATA', 0.62, 'x+', (hx + 0.104, H + 0.3, 0), ROSSO, storta=0.05, tremolio=0.05, grossa=0.02)
    D.scritta('ЦЕНЫ БАЗАРНЫЕ', 0.26, 'x+', (hx + 0.104, H + 0.28, -5.2), (0.27, 0.29, 0.38), storta=0.06)
    # le lampadine appese a un filo, e i secchi sotto dove piove
    I.filo((-7.6, H - 0.2, -4), (7.6, H - 0.15, -4), 0.02, NERO, 0.35, 8)
    I.filo((-4.4, H - 0.2, 4), (7.6, H - 0.15, 4), 0.02, NERO, 0.35, 6)
    for x, z in ((-4.8, -4), (-0.2, -4), (4.6, -4), (1.4, 4), (5.4, 4)):
        I.palla(x, H - 0.55, z, 0.06, 0.09, 0.06, (0.7, 0.66, 0.5), 5, 4)
    I.tornio(0.3, -5.9 + 0.4, [(0.13, 0.12), (0.17, 0.42)], (0.38, 0.44, 0.46), 7)
    # la baracca di lamiera con la cassa: stessi muri, fogli diversi
    bx0, bx1, bz0, bz1, porta = -7.75, -4.6, 7.2, 10.4, -5.6
    verde = (0.24, 0.35, 0.36)
    cv = lambda p: misto(verde, RUGGINE, max(0, min(0.85, 0.75 - p.y / 1.9 + 0.3 * math.sin(p.x * 3 + p.z * 4))))
    M.asse(bx0, porta - 0.475, 0.12, 2.6, bz0, bz0 + 0.1, cv, n=(2, 3, 1))
    M.asse(porta + 0.475, bx1, 0.12, 2.6, bz0, bz0 + 0.1, cv, n=(1, 3, 1))
    M.asse(porta - 0.475, porta + 0.475, 2.12, 2.6, bz0, bz0 + 0.1, cv)
    M.asse(bx0, bx1, 0.12, 2.6, bz1 - 0.1, bz1, cv, n=(3, 3, 1))
    M.asse(bx1 - 0.1, bx1, 0.12, 2.6, bz0 + 0.1, bz1 - 0.1, cv, n=(1, 3, 3))
    M.asse(bx0 - 0.1, bx1 + 0.12, 2.6, 2.7, bz0 - 0.15, bz1 + 0.1, RUGGINE, n=(2, 1, 2), storta=0.03)
    for z in [bz0 + 0.3 + i * 0.4 for i in range(8)]:
        I.asse(bx1, bx1 + 0.03, 0.14, 2.58, z, z + 0.09, cv, n=(1, 2, 1))
    for z, y, w in ((8.1, 0.9, 0.8), (9.6, 1.7, 0.6)):
        I.asse(bx1 + 0.03, bx1 + 0.05, y, y + w, z - w / 2, z + w / 2, q.choice([LAMIERA, (0.5, 0.42, 0.28)]), storta=0.04)
    I.asse(-7.4, -6.4, 1.15, 1.9, bz0 - 0.04, bz0, LEGNO_C, storta=0.02)
    D.scritta('КАССА', 0.2, 'z-', (-6.9, 1.52, bz0 - 0.045), (0.4, 0.13, 0.1), largo=0.85)
    for x, y in ((-6.5, 2.72), (-5.3, 2.74), (-7.2, 2.71)):  # i mattoni che tengono fermo il tetto
        T.mattone(I, x, y, 9 + (x % 1), x)
    # la bilancia
    I.asse(6.8, 7.4, 0.12, 0.95, 5.2, 5.9, LEGNO_S, storta=0.03)
    I.post(7.1, 5.55, 0.95, 1.45, 0.05, FERRO, r1=0.03, seg=5)
    I.giro([(7.1, 1.38, 5.1), (7.1, 1.46, 6.0)], 0.03, FERRO, 4)
    for s, y in ((-1, 1.05), (1, 1.13)):
        I.tornio(7.1, 5.55 + s * 0.43, [(0.1, y), (0.19, y + 0.05)], T.CROMO, 7)
        for k in (-1, 1):
            I.giro([(7.1 + k * 0.16, y + 0.05, 5.55 + s * 0.43), (7.1, 1.42 + s * 0.035, 5.55 + s * 0.43)], 0.008, FERRO_S, 3, tappi=False)
    for t, y, ru, rv in ((-8, 2.6, 1.6, 0.9), (1.5, 1.6, 1.8, 0.8)):
        D.strati('x+', (-hx + 0.254, y, t), ru, rv, [(1, scala(C.c, 0.72)), (0.86, MATTONE)], 0.004, 11)
    C.scrostato('x-', 4, 2.2, 1.8, 1)
    C.cola('x-', -5, H, 1.4, 2.6)
    C.verderame('x-', -11, 11, 5)
    C.fine()


# ============================================================ benzina
def benzina():
    C = Casa('benzina-navi', 151, 6, 7, (0.62, 0.55, 0.42))
    M, I, D, q = C.M, C.I, C.D, C.q
    M.asse(-6, 6, 0, 0.05, -7, 7, CEM_S, n=(5, 1, 6))
    for x, z, a, b in ((3.7, 1.5, 0.5, 0.35), (3.9, -1.4, 0.45, 0.65), (1.2, -2.7, 0.4, 0.3), (-1, 3, 0.6, 0.45), (4.4, 1.0, 0.25, 0.2)):
        D.macchia('y+', (x, 0.054, z), b, a, (0.23, 0.22, 0.2), 9, 0.4)
    for a, b in (((5.6, -6), (0.4, -4.8)), ((-0.2, 0.5), (-1.9, 5.8))):  # le crepe del piazzale
        D.nastro('y+', (a[0], 0.055, a[1]), (b[0], 0.055, b[1]), 0.06, (0.24, 0.26, 0.17))
    # la pensilina: la fascia rossa mezza andata, un angolo giù
    giu = lambda p: (p[0], p[1] - 0.22 * max(0, (p[2] - 3.6) / 2) * max(0, (p[0] - 2.4) / 3.2), p[2])
    M.asse(-0.5, 5.6, 3.9, 4.3, -5.5, 5.5, (0.62, 0.6, 0.52), n=(2, 1, 5), at=giu)
    fr = lambda p: misto(ROSSO, RUGGINE if math.sin(p.z * 2.3 + p.x) > 0 else (0.6, 0.57, 0.48), 0.55 * abs(math.sin(p.z * 1.7 + p.x * 2)))
    for s in (-1, 1):
        M.asse(-0.55, 5.65, 3.97, 4.17, s * 5.5, s * 5.56, fr, n=(4, 1, 1), at=giu)
    M.asse(5.6, 5.66, 3.97, 4.17, -5.5, 5.5, fr, n=(1, 1, 9), at=giu)
    M.asse(-0.56, -0.5, 3.97, 4.17, -5.5, 5.5, fr, n=(1, 1, 5))
    for s in (-1, 1):
        I.post(2.4, s * 3.6, 0, 3.9, 0.14, T.ruggine((0.3, 0.36, 0.38), 0, 1.6), seg=7)
        if s < 0:
            C.L.asse(2.15, 2.65, 3.83, 3.89, s * 2.2 - 0.6, s * 2.2 + 0.6, ACCESA)
        else:  # questo neon penzola, spento
            I.asse(2.15, 2.65, 3.6, 3.66, 1.6, 2.8, (0.5, 0.5, 0.46), gira=(0.25, 0, 0))
            I.filo((2.4, 3.9, 1.7), (2.4, 3.78, 1.65), 0.012, NERO, 0, 2)
    for z in (-1.6, 0, 1.6):
        I.giro([(5.5, 4.3, z), (5.5, 4.95, z)], 0.03, FERRO, 3)
    I.giro([(5.5, 4.45, -1.9), (5.5, 4.45, 1.9)], 0.03, FERRO, 3)
    C.insegna('BENZINA', 5.52, 4.62, 0.6, ROSSO, manca=4, cade=1)
    # l'isola e le due pompe, vecchie: una è fuori servizio
    M.asse(1.7, 3.1, 0, 0.2, -2.4, 2.4, CEM, n=(1, 1, 4), storta=0.03)
    for s in (-1, 1):
        z = s * 1.2
        c = T.ruggine((0.52, 0.14, 0.1) if s > 0 else (0.6, 0.5, 0.2), 0.2, 1.5, 0.7)
        I.asse(2.1, 2.7, 0.2, 1.62, z - 0.4, z + 0.4, c, n=(1, 3, 1), storta=0.015)
        I.asse(2.06, 2.74, 1.62, 1.95, z - 0.36, z + 0.36, (0.6, 0.58, 0.5), storta=0.03)
        I.asse(2.7, 2.72, 1.12, 1.52, z - 0.29, z + 0.29, NERO)
        D.rett('x+', (2.725, 1.32, z), 0.5, 0.32, (0.7, 0.68, 0.58))
        for i in range(4):
            D.rett('x+', (2.73, 1.36, z + 0.17 - i * 0.115), 0.09, 0.12, NERO)
        I.giro([(2.4, 1.3, z + s * 0.4), (2.4, 1.36, z + s * 0.56), (2.42, 0.85, z + s * 0.62), (2.5, 0.42, z + s * 0.56), (2.45, 0.5, z + s * 0.5), (2.4, 1.02, z + s * 0.47)], 0.032, NERO, 5)
        I.asse(2.33, 2.47, 0.95, 1.22, z + s * 0.41, z + s * 0.52, FERRO_S)
    I.asse(2.735, 2.76, 0.62, 0.98, -1.42, -0.95, CARTONE, gira=(0.07, 0, 0))
    D.scritta('НЕТ', 0.19, 'x+', (2.765, 0.8, -1.185), (0.36, 0.1, 0.08), largo=0.4)
    # il gabbiotto
    M.asse(-5.4, -2.4, 0, 2.7, -2.2, 2.2, C.muro(C.c), n=(2, 3, 3))
    M.asse(-5.7, -2.1, 2.7, 2.9, -2.5, 2.5, CEM_S, n=(2, 1, 2), storta=0.05)
    G = Casa.__new__(Casa)
    G.__dict__.update(C.__dict__)
    G.hx, G.hz = -2.4, 2.2
    G.finestra('x+', 1, 1.05, 1.7, 1.2, tipo='accesa', sbarre=True)
    G.finestra('z+', -3.9, 1.05, 1.2, 1.1, tipo='cartone')
    I.asse(-2.42, -2.32, 0.05, 2.1, -1.5, -0.6, (0.32, 0.36, 0.34), storta=0.015)
    I.asse(-2.32, -2.26, 1.0, 1.05, -0.8, -0.68, FERRO_S)
    I.asse(-2.4, -1.75, 2.3, 2.36, 0.1, 1.95, LAMIERA_S, gira=(0, 0, -0.12), storta=0.03)
    G.scrostato('x+', -1.9, 0.7, 0.25, 0.45)
    G.scrostato('z+', -2.9, 2.2, 0.35, 0.35)
    G.cola('x+', -0.3, 2.7, 0.4, 0.9)
    G.verderame('x+', -2, 2, 2)
    # i bidoni, i copertoni, la tanica è a parte
    for x, z, c, a in ((-4.6, 3.1, RUGGINE_C, 0), (-3.8, 3.2, (0.2, 0.3, 0.42), 1), (-4.3, 3.9, RUGGINE, 0)):
        I.tornio(x, z, [(0.31, 0.05), (0.33, 0.33), (0.3, 0.36), (0.33, 0.64), (0.3, 0.67), (0.31, 0.95)], T.ruggine(c, 0, 1.2), 8)
    for i in range(2):
        I.cerchio((-3.2, 0.13 + i * 0.17, 4.1 + 0.05 * i), 0.27, 0.1, NERO, asse='y', seg=5, n=9)
    C.fine()


# ============================================================ torre dell'acqua
def torre():
    C = Casa('torre-acqua', 171, 2, 2, CEM)
    M, I, D, q = C.M, C.I, C.D, C.q
    ce = lambda p: misto(CEM, CEM_S, 0.5 + 0.5 * math.sin(p.y * 2.1 + math.atan2(p.z, p.x) * 3))
    M.tornio(0, 0, [(3.4, -1), (3.4, 0.35), (3.15, 0.5)], CEM_S, 12)
    M.tornio(0, 0, [(2.1, 0.5), (2.0, 3), (1.95, 6), (1.93, 9), (1.95, 12), (2, 15.5)], ce, 12, tappi=False)
    for y in (3, 6, 9, 12, 15):
        M.tornio(0, 0, [(2.0, y - 0.06), (2.1, y), (2.1, y + 0.12), (2.0, y + 0.16)], CEM_S, 12, tappi=False)
    blu = lambda p: misto(misto(BLU, CEM, 0.35), CEM, 0.5 + 0.5 * math.sin(math.atan2(p.z, p.x) * 5 + 1))
    M.tornio(0, 0, [(2, 15.5), (2.9, 16.1), (4.2, 17.1), (5.2, 17.9), (5.3, 18.4)], ce, 12, tappi=False)
    M.tornio(0, 0, [(5.3, 18.4), (5.3, 19.3)], ce, 12, tappi=False)
    M.tornio(0, 0, [(5.34, 19.25), (5.34, 19.95)], blu, 12, tappi=False)
    M.tornio(0, 0, [(5.3, 19.9), (5.3, 21.5)], ce, 12, tappi=False)
    M.tornio(0, 0, [(5.55, 21.42), (5.6, 21.52), (3, 22.35), (0.05, 22.95)], lambda p: misto(LAMIERA, RUGGINE, 0.35 + 0.4 * math.sin(math.atan2(p.z, p.x) * 4)), 12, tappi=False)
    M.tornio(0, 0, [(5.3, 21.45), (5.55, 21.42)], CEM_S, 12, tappi=False)
    I.giro([(0, 22.7, 0), (0.05, 24.2, 0.03)], 0.06, FERRO_S, 5)
    C.L.palla(0.05, 24.3, 0.03, 0.24, 0.22, 0.24, (1, 0.15, 0.1), 6, 4)
    # la ruggine che cola dal serbatoio, tutt'intorno
    for i in range(12):
        a = (i + 0.5) * math.pi / 6
        if q.random() < 0.75:
            r0, l, w = 5.3 * math.cos(math.pi / 12) + 0.012, q.uniform(0.9, 2.6), q.uniform(0.35, 0.9)
            d, t = Vector((math.cos(a), 0, math.sin(a))), Vector((math.sin(a), 0, -math.cos(a)))
            y = 21.35 if q.random() < 0.6 else 19.2
            l = min(l, 0.8) if y < 20 else l
            o = d * r0 + Vector((0, y, 0))
            D.facce([o - t * w / 2, o - t * w * 0.3 - Vector((0, l * 0.5, 0)), o - Vector((0, l, 0)), o + t * w * 0.35 - Vector((0, l * 0.4, 0)), o + t * w / 2], [(0, 1, 2, 3, 4)], RUGGINE if i % 3 else (0.33, 0.3, 0.24))
            r1 = 1.96 * math.cos(math.pi / 12) + 0.03
            o = d * r1 + Vector((0, 15.3 - 3 * (i % 3), 0))
            D.facce([o - t * 0.22, o - t * 0.1 - Vector((0, 1.3, 0)), o - Vector((0, 2.4, 0)), o + t * 0.14 - Vector((0, 1.1, 0)), o + t * 0.22], [(0, 1, 2, 3, 4)], (0.33, 0.3, 0.24))
    # la porta di ferro, la scaletta con la gabbia (manca qualche piolo)
    I.asse(1.9, 2.14, 0.5, 2.5, -0.5, 0.5, T.ruggine((0.3, 0.34, 0.34), 0.5, 2.6), n=(1, 3, 1))
    I.asse(2.14, 2.2, 1.35, 1.5, -0.38, -0.2, FERRO_S)
    D.rett('x+', (2.146, 2.0, 0.05), 0.42, 0.3, (0.62, 0.5, 0.2), gira=0.04)
    D.scritta('НЕ ВЛЕЗАЙ', 0.1, 'x+', (2.15, 2.0, 0.05), NERO, largo=0.38)
    for s in (-1, 1):
        I.giro([(-2.37, 1, s * 0.28), (-2.35, 8, s * 0.28), (-2.38, 15.5, s * 0.28)], 0.035, RUGGINE, 4, tappi=False)
    for i in range(24):
        if i in (7, 15, 16):
            continue
        y = 1.3 + i * 0.6
        I.giro([(-2.37, y, -0.28), (-2.37, y + q.uniform(-0.06, 0.06), 0.28)], 0.022, RUGGINE, 3, tappi=False)
    for i in range(8):
        I.giro([(-2.37, 3.5 + i * 1.5, 0.3), (-2.8, 3.5 + i * 1.5, 0.34), (-3.05, 3.5 + i * 1.5, 0), (-2.8, 3.5 + i * 1.5, -0.34), (-2.37, 3.5 + i * 1.5, -0.3)], 0.025, RUGGINE, 3, tappi=False)
    for z in (-0.3, 0.3):
        I.giro([(-2.8, 3.5, z), (-2.8, 14, z)], 0.02, RUGGINE, 3, tappi=False)
    C.fine()


# ============================================================ chiesa
def cipolla(C, x, y, r, c, toppe=3):
    """la cupola: tamburo, pancia, collo, punta con la croce; (x, y) è la base"""
    M, I, q = C.M, C.I, C.q
    M.tornio(x, 0, [(r * 0.78, y), (r * 0.75, y + r * 0.3)], CALCE, 10, tappi=False)
    prof = [(0.7, 0.28), (0.94, 0.5), (1.03, 0.85), (0.96, 1.2), (0.74, 1.55), (0.46, 1.85), (0.24, 2.1), (0.1, 2.38)]
    fogli = [q.uniform(-0.5, 0.75) for _ in range(10)]
    cc = lambda p: misto(c, RUGGINE if fogli[int((math.atan2(p.z, p.x - x) / (2 * math.pi) + 1.05) * 10) % 10] > 0.3 else scala(c, 0.75), max(0, fogli[int((math.atan2(p.z, p.x - x) / (2 * math.pi) + 1.05) * 10) % 10]))
    M.tornio(x, 0, [(a * r, y + b * r) for a, b in prof], cc, 10)
    top = y + r * 2.4
    I.palla(x, top, 0, 0.13, 0.13, 0.13, ORO, 6, 4)
    I.asse(x - 0.04, x + 0.04, top, top + 1.3, -0.045, 0.045, ORO, gira=(0.03, 0, 0))
    I.asse(x - 0.04, x + 0.04, top + 0.83, top + 0.93, -0.38, 0.38, ORO, gira=(0.03, 0, 0))
    I.asse(x - 0.04, x + 0.04, top + 1.04, top + 1.12, -0.2, 0.2, ORO, gira=(0.03, 0, 0))
    I.asse(x - 0.04, x + 0.04, top + 0.38, top + 0.46, -0.21, 0.21, ORO, gira=(0.38, 0, 0))


def chiesa():
    hz, H = 4.2, 5
    CIELO = (0.27, 0.4, 0.49)
    C = Casa('chiesa-navi', 191, 5, hz, (0.72, 0.71, 0.66))
    M, I, D, q = C.M, C.I, C.D, C.q
    calce = lambda p: misto(C.c, (0.42, 0.4, 0.32), max(0, min(0.6, (1.7 - p.y) / 2.4)))
    M.asse(-7, 5, -0.4, 0.3, -hz, hz, PIETRA_S, n=(4, 1, 3))
    stanza(C, -7, 5, -hz, hz, 0.3, H, 0.3, (1.6, 2.5), calce, n=5)
    M.asse(-7, 5, H - 0.12, H, -hz + 0.01, hz - 0.01, CIELO, n=(3, 1, 2))
    for s in (-1, 1):
        a, b = sorted((s * (hz - 0.05), s * (hz + 0.08)))
        M.asse(-7.08, 5.08, -0.4, 0.6, a, b, PIETRA, n=(6, 1, 1), storta=0.02)
        a, b = sorted((s * 1.85, s * hz))
        M.asse(4.95, 5.08, -0.4, 0.6, a, b, PIETRA)
    M.asse(-7.08, -6.95, -0.4, 0.6, -hz, hz, PIETRA)
    M.asse(-7.1, 5.1, H - 0.3, H, -hz - 0.15, hz + 0.15, CIELO, n=(5, 1, 1), storta=0.03)
    # il tetto: fogli di lamiera, qualcuno cambiato con quel che c'era
    rise, a = 2.9, math.atan2(2.9, hz)
    fogli = [CIELO] * 5 + [scala(CIELO, 0.8), misto(CIELO, RUGGINE, 0.45), LAMIERA, RUGGINE_C]
    for s in (-1, 1):
        for i in range(8):
            for j in range(2):
                x0, x1 = -7.3 + i * 1.575, -7.3 + (i + 1) * 1.575
                l0, l1 = (0, 0.52) if j == 0 else (0.48, 1.0)
                L = math.hypot(hz, rise) + 0.35
                dy = 0.05 * (1 - j) + q.uniform(0, 0.03)
                f = lambda u, v: Vector((x0 + (x1 - x0) * u, H + rise + 0.1 + dy - math.sin(a) * L * (l0 + (l1 - l0) * v), s * math.cos(a) * L * (l0 + (l1 - l0) * v)))
                pts = [f(0, 0), f(1, 0), f(1, 1), f(0, 1)]
                M.facce(pts + [p - Vector((0, 0.06, 0)) for p in pts], [(0, 1, 2, 3)[::-s], (4, 5, 6, 7)[::s], (3, 2, 6, 7)[::-s]], q.choice(fogli))
    M.asse(-7.3, 5.3, H + rise + 0.06, H + rise + 0.2, -0.16, 0.16, scala(CIELO, 0.75), n=(5, 1, 1), storta=0.03)
    M.facce([(-7, H, -hz), (-7, H, hz), (-7, H + rise, 0), (5, H, -hz), (5, H, hz), (5, H + rise, 0)], [(0, 1, 2), (3, 5, 4)], C.c)
    # l'abside tonda
    n = 8
    for r, y0, y1, c in ((2.7, -0.1, 4.9, calce), (2.8, -0.1, 0.6, PIETRA)):
        an = [math.pi / 2 + i * math.pi / n for i in range(n + 1)]
        ys = [y0, 1.6, y1] if y1 > 2 else [y0, y1]
        vs = [(-7 + math.cos(t) * r, y, math.sin(t) * r) for y in ys for t in an]
        M.facce(vs, [(k * (n + 1) + i, (k + 1) * (n + 1) + i, (k + 1) * (n + 1) + i + 1, k * (n + 1) + i + 1) for k in range(len(ys) - 1) for i in range(n)], c)
    M.tornio(-7, 0, [(3, 4.86), (0.05, 6.6)], lambda p: misto(CIELO, RUGGINE, 0.3 + 0.4 * math.sin(p.z * 3)), 12)
    M.tornio(-2.6, 0, [(1.5, H + 1.6), (1.5, H + 4.2)], CALCE, 10, tappi=False)
    for i in range(5):  # le finestrelle del tamburo
        t = (i * 2) * math.pi / 5
        o = Vector((-2.6 + math.cos(t) * 1.46, H + 3.5, math.sin(t) * 1.46))
        w = Vector((-math.sin(t), 0, math.cos(t)))
        I.giro([o - Vector((0, 0.45, 0)), o + Vector((0, 0.45, 0))], 0.2, (0.17, 0.19, 0.21), 6)
    cipolla(C, -2.6, H + 4.2, 1.7, CIELO)
    # il campanile: stanza sotto, muro pieno, la cella della campana
    M.asse(5, 8.4, -0.4, 0.3, -1.9, 1.9, PIETRA_S)
    stanza(C, 4.98, 8.4, -1.9, 1.9, 0.3, 3.4, 0.3, (1.4, 2.3), calce, aperta=True, n=2)
    M.asse(5, 8.4, 3.4, 8.6, -1.9, 1.9, C.c, n=(2, 3, 2))
    M.asse(4.9, 8.5, 8.4, 8.7, -2, 2, CIELO, storta=0.04)
    for x in (5.25, 8.15):
        for z in (-1.65, 1.65):
            M.asse(x - 0.25, x + 0.25, 8.7, 11, z - 0.25, z + 0.25, CALCE, storta=0.02)
    M.asse(4.9, 8.5, 11, 11.3, -2, 2, CIELO, storta=0.04)
    cipolla(C, 6.7, 11.3, 1.5, (0.58, 0.45, 0.2))
    C.gradini(8.4, 2, 1.4)
    cornice_porta(C, 8.4, 0.3, 1.4, 2.3)
    # l'icona sopra la porta, col lumino e la tettoietta
    I.asse(8.4, 8.48, 2.98, 4.02, -0.42, 0.42, ORO, storta=0.01)
    D.rett('x+', (8.484, 3.5, 0), 0.66, 0.86, (0.38, 0.15, 0.12))
    D.macchia('x+', (8.488, 3.62, 0), 0.24, 0.26, (0.68, 0.52, 0.22), 10, 0.05)
    D.macchia('x+', (8.492, 3.3, 0), 0.22, 0.24, (0.2, 0.25, 0.36), 8, 0.1)
    D.macchia('x+', (8.496, 3.62, 0), 0.11, 0.15, (0.62, 0.45, 0.32), 8, 0.05)
    for s in (-1, 1):
        I.asse(8.4, 8.85, 4.18, 4.23, -0.36 + s * 0.3, 0.36 + s * 0.3, CIELO, gira=(s * 0.5, 0, 0))
    C.L.asse(8.55, 8.65, 2.79, 2.91, -0.05, 0.05, ACCESA)
    I.asse(8.4, 8.68, 2.74, 2.79, -0.1, 0.1, LEGNO_S)
    # le finestre strette, con l'arco
    for s in (-1, 1):
        lato = 'z+' if s > 0 else 'z-'
        for x in (-5, -2.4, 0.4, 3):
            C.finestra(lato, x, 1.9, 0.8, 2, tipo='accesa' if (x, s) in ((-2.4, 1), (3, -1)) else 'cartone' if (x, s) == (0.4, 1) else 'vetro', telaio=CIELO)
            I.giro([C.p(lato, 0.05, 3.9, x - 0.5), C.p(lato, 0.05, 4.22, x - 0.28), C.p(lato, 0.05, 4.32, x), C.p(lato, 0.05, 4.22, x + 0.28), C.p(lato, 0.05, 3.9, x + 0.5)], 0.08, scala(CIELO, 0.85), 4)
    # la calce che si sfoglia
    for lato, t, y, ru, rv in (('z+', -3.7, 1.2, 0.7, 0.55), ('z+', 1.7, 3.4, 0.4, 0.8), ('z-', -0.9, 1.3, 0.8, 0.6), ('z-', 4.2, 3.6, 0.4, 0.7)):
        C.scrostato(lato, t, y, ru, rv)
    for y, z, a, b in ((6.4, 1.2, 0.4, 0.9), (4.9, -1.3, 0.35, 0.5), (1.1, 1.4, 0.3, 0.5)):
        D.strati('x+', (8.404, y, z), a, b, [(1, scala(C.c, 0.72)), (0.86, MATTONE)], 0.004, 11)
    for lato, t, w, l in (('z+', -1, 0.7, 1.6), ('z-', 1.8, 0.7, 1.9), ('z+', 4.3, 0.6, 1.8)):
        C.cola(lato, t, H - 0.3, w, l)
    for z in (-0.9, 0.7):
        D.colata('x+', (8.404, 8.4, z), 0.35, 1.5, (0.5, 0.48, 0.41))
    for lato in ('z+', 'z-'):
        for t in (-5.5, -1.5, 2.5):
            D.macchia(lato, C.p(lato, 0.084, 0.35, t), 0.9, 0.2, MUFFA, 8)
    C.fine()


ASSETS = {'municipio-navi': municipio, 'milizia-navi': milizia, 'posta-navi': posta, 'mensa-navi': mensa, 'circolo-navi': circolo, 'scuola-navi': scuola,
          'mercato-navi': mercato, 'benzina-navi': benzina, 'torre-acqua': torre, 'chiesa-navi': chiesa}
