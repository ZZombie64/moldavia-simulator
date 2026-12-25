# Invecchia i mobili già fatti in Blender (24 dicembre, Phil: «la Moldavia non è ricca»): sporco, vernice saltata,
# ruggine, nastro, rimedi di fortuna. Forma, misure, varianti e nomi degli oggetti restano quelli di chi li ha fatti: si
# scuriscono i colori (una volta sola) e si aggiungono i pezzi `piatto_vissuto` e `vissuto`, che a rilanciarlo si
# rifanno da capo.
#   blender -b --factory-startup --python blender/casa/vissuto.py -- [id ...]
import builtins, math, os, random, sys

HERE = os.path.dirname(os.path.abspath(__file__))
BASE = os.path.dirname(HERE)
for d in ('persona', 'casa'):
    sys.path.insert(0, os.path.join(BASE, d))
sys.dont_write_bytecode = True
import fredkit as fk  # noqa: E402

builtins.fk = fk
import bpy  # noqa: E402
from mathutils import Matrix, Vector, noise  # noqa: E402
from mathutils.bvhtree import BVHTree  # noqa: E402
import povero as T  # noqa: E402
from povero import (PIANI, Pezzo, scala, misto, LEGNO, LEGNO_S, LEGNO_C, FERRO, FERRO_S, RUGGINE, RUGGINE_C, NERO, CARTONE, CARTA, SCOTCH, TELA,  # noqa: E402
                    CROMO, MUFFA, GOMMAPIUMA)

# niente bordo scuro: da lontano sembrerebbe un adesivo
SOTTO = {'legno': (misto(LEGNO, LEGNO_C, 0.45), LEGNO_C), 'smalto': (RUGGINE, misto(RUGGINE, NERO, 0.6))}


def l2s(c):
    return 12.92 * c if c <= 0.0031308 else 1.055 * c ** (1 / 2.4) - 0.055


class Vecchio:
    """un mobile (una variante) da invecchiare. I punti si danno in frazioni della faccia vista da davanti: u da sinistra
    a destra, v da sotto in su; la profondità la trova da solo tirando un raggio"""

    def __init__(self, r, col, seme):
        self.r, self.col = r, col
        self.F, self.P = Pezzo(seme, 0.4, terra=False), Pezzo(seme + 1, 0.5)
        self.q = random.Random(seme)
        inv = r.matrix_world.inverted()
        vs, fs = [], []
        for o in r.children_recursive:
            if o.type != 'MESH' or o.name.startswith('col_'):
                continue
            m, k = inv @ o.matrix_world, len(vs)
            vs += [(lambda p: Vector((p.x, p.z, -p.y)))(m @ v.co) for v in o.data.vertices]
            fs += [[i + k for i in p.vertices] for p in o.data.polygons]
        self.lo = Vector([min(v[i] for v in vs) for i in range(3)])
        self.hi = Vector([max(v[i] for v in vs) for i in range(3)])
        self.bvh = BVHTree.FromPolygons(vs, fs)

    def pt(self, piano, u, v, su=0.0015):
        a, b, w = (Vector(q) for q in PIANI[piano])
        c = (self.lo + self.hi) / 2
        d = self.hi - self.lo
        p = c + a * (u - 0.5) * abs(d.dot(a)) + b * (v - 0.5) * abs(d.dot(b)) + w * (abs(d.dot(w)) / 2 + 0.1)
        hit = self.bvh.ray_cast(p, -w)[0]
        return (hit if hit else p - w * 0.1) + w * su

    # ---- segni
    def scheggia(self, piano, u, v, ru, rv, tipo='legno'):
        a, b = SOTTO[tipo]
        self.F.strati(piano, self.pt(piano, u, v), ru, rv, [(1, a), (0.55, b)], 0.0008, 8, 0.45)

    def macchia(self, piano, u, v, ru, rv, c, n=8, su=0.0015):
        self.F.macchia(piano, self.pt(piano, u, v, su), ru, rv, c, n, 0.3)

    def colata(self, piano, u, v, largo, lungo, c=RUGGINE):
        self.F.colata(piano, self.pt(piano, u, v), largo, lungo, c)

    def rett(self, piano, u, v, lu, lv, c, gira=0.0, su=0.0018):
        self.F.rett(piano, self.pt(piano, u, v, su), lu, lv, c, gira=gira)

    def nastro(self, piano, u, v, lu, gira, largo=0.045, c=SCOTCH):
        self.rett(piano, u, v, lu, largo, c, gira, 0.0024)

    def tondo(self, u, v, r, c=(0.2, 0.14, 0.1)):
        """il segno del bicchiere sul piano"""
        self.F.macchia('y+', self.pt('y+', u, v), r, r, c, 9, 0.06)
        self.F.macchia('y+', self.pt('y+', u, v, 0.0022), r * 0.8, r * 0.8, misto(c, LEGNO, 0.7), 9, 0.06)

    def spago(self, u, v, l=0.05, c=TELA):
        """la maniglia persa: un pezzo di spago annodato"""
        p = self.pt('x+', u, v, 0.0)
        self.P.giro([p, p + Vector((0.012, -l * 0.5, 0.006)), p + Vector((0.004, -l, 0)), p + Vector((0.01, -l * 0.5, -0.008)), p], 0.0045, c, 3, tappi=False)

    def fine(self):
        for P, nome, l in ((self.F, 'piatto_vissuto', 0), (self.P, 'vissuto', 0.6)):
            if not P.bm.verts:
                P.bm.free()
                continue
            for v in P.bm.verts:  # mai oltre l'ingombro di prima: da lì si sistemano le case
                v.co = [max(self.lo[i], min(self.hi[i], v.co[i])) for i in range(3)]
            P.fai(nome, self.r, self.col, l)


def sporca(o, forza, seme):
    """scurisce e ingiallisce i colori che ci sono, più in basso e a chiazze"""
    if o.data.get('vissuto') or not o.data.color_attributes:
        return
    o.data['vissuto'] = 1
    at = o.data.color_attributes.active_color
    off = Vector((seme * 1.7 % 9, seme * 3.1 % 7, 0))
    root = o
    while root.parent:
        root = root.parent
    m = root.matrix_world.inverted() @ o.matrix_world
    zmin = min((m @ v.co).z for v in o.data.vertices)
    for p in o.data.polygons:
        for li, vi in zip(p.loop_indices, p.vertices):
            co = m @ o.data.vertices[vi].co
            c = [l2s(x) for x in at.data[li].color[:3]]
            n = noise.noise(co * 2.3 + off) * 0.6 + noise.noise(co * 6 + off) * 0.4
            f = 1 + 0.28 * forza * n - 0.05 * forza
            if co.z < 0.35:
                f *= 1 - 0.4 * forza * (0.35 - co.z) / 0.35
            lum = sum(c) / 3
            c = [x * f for x in c]
            if lum > 0.62:  # il bianco di fabbrica ingiallisce
                c = misto(c, (0.62 * f, 0.58 * f, 0.47 * f), min(1, 0.55 + (lum - 0.62) * 2) * forza)
            sat = max(c) - min(c)
            if sat > 0.35:  # i colori vivi si spengono
                g = sum(c) / 3
                c = [g + (x - g) * (1 - 0.3 * forza) for x in c]
            at.data[li].color = (*[fk.s2l(max(0, min(1, x))) for x in c], 1)


# ============================================================ mobile per mobile (a: Vecchio; chiuso: ante e cassetti chiusi)
def armadio(a, chiuso):
    a.scheggia('x+', 0.05, 0.1, 0.05, 0.12)
    a.scheggia('x+', 0.94, 0.62, 0.03, 0.11)
    a.scheggia('x+', 0.6, 0.18, 0.11, 0.05)
    a.scheggia('z+', 0.2, 0.08, 0.08, 0.1)
    a.nastro('x+', 0.3, 0.66, 0.26, 0.5)
    a.rett('x+', 0.7, 0.72, 0.17, 0.23, (0.42, 0.45, 0.4), 0.06)  # il manifesto ritagliato
    a.rett('x+', 0.7, 0.74, 0.12, 0.1, (0.5, 0.24, 0.19), 0.06, 0.0028)
    a.spago(0.44, 0.52, 0.08)
    p = a.pt('x+', 0.93, 0.02)
    a.P.asse(p.x - 0.1, p.x - 0.005, 0, 0.03, p.z - 0.03, p.z + 0.05, CARTONE)


def comodino(a, chiuso):
    a.scheggia('x+', 0.08, 0.12, 0.03, 0.045)
    a.scheggia('z+', 0.8, 0.3, 0.05, 0.03)
    a.tondo(0.25, 0.35, 0.035)
    if chiuso:
        a.nastro('x+', 0.4, 0.34, 0.16, -0.5, 0.035)
        a.macchia('x+', 0.75, 0.16, 0.05, 0.03, LEGNO_S)


def cassettiera(a, chiuso):
    a.scheggia('x+', 0.06, 0.06, 0.04, 0.06)
    a.scheggia('z+', 0.3, 0.2, 0.06, 0.05)
    a.nastro('x+', 0.62, 0.84, 0.2, 0.9, 0.04)
    a.rett('x+', 0.4, 0.8, 0.09, 0.07, CARTA, 0.12)
    a.rett('x+', 0.4, 0.8, 0.06, 0.04, (0.35, 0.33, 0.3), 0.12, 0.0026)
    if chiuso:
        a.scheggia('x+', 0.86, 0.2, 0.06, 0.03)
        a.spago(0.3, 0.27)


def mobile_tv(a, chiuso):
    a.scheggia('x+', 0.05, 0.3, 0.03, 0.07)
    a.scheggia('z+', 0.6, 0.35, 0.09, 0.05)
    a.scheggia('y+', 0.9, 0.12, 0.06, 0.04)
    a.tondo(0.15, 0.3, 0.045)
    a.tondo(0.22, 0.45, 0.04)
    if chiuso:
        a.nastro('x+', 0.4, 0.5, 0.24, 0.4)
        a.scheggia('x+', 0.8, 0.28, 0.1, 0.03)
        a.macchia('x+', 0.3, 0.3, 0.07, 0.05, LEGNO_S)


def scrivania(a, chiuso):
    a.scheggia('y+', 0.5, 0.12, 0.09, 0.04)
    a.macchia('y+', 0.62, 0.4, 0.05, 0.07, (0.12, 0.13, 0.22))  # l'inchiostro
    a.scheggia('x+', 0.93, 0.2, 0.03, 0.08)
    a.F.scritta('7+5=13', 0.05, 'x+', a.pt('x+', 0.93, 0.62), (0.28, 0.2, 0.14), 0.2, largo=0.1)
    a.scheggia('z+', 0.7, 0.2, 0.08, 0.06)
    if chiuso:
        a.nastro('x+', 0.2, 0.45, 0.17, 0.3, 0.04)
        a.spago(0.27, 0.3)


def scarpiera(a, chiuso):
    a.scheggia('x+', 0.08, 0.2, 0.05, 0.08)
    a.scheggia('x+', 0.9, 0.7, 0.05, 0.05)
    a.macchia('x+', 0.45, 0.22, 0.2, 0.05, (0.24, 0.18, 0.12))  # il fango dell'ingresso
    a.macchia('x+', 0.7, 0.16, 0.12, 0.04, (0.24, 0.18, 0.12))
    a.tondo(0.7, 0.5, 0.04)
    if chiuso:
        a.nastro('x+', 0.3, 0.7, 0.2, -0.3)


def frigo(a, chiuso):
    a.scheggia('x+', 0.12, 0.12, 0.05, 0.08, 'smalto')
    a.scheggia('x+', 0.85, 0.3, 0.035, 0.06, 'smalto')
    a.scheggia('z+', 0.7, 0.07, 0.08, 0.06, 'smalto')
    a.scheggia('z-', 0.4, 0.1, 0.1, 0.07, 'smalto')
    a.colata('x+', 0.84, 0.66, 0.05, 0.22)
    a.colata('x+', 0.15, 0.08, 0.06, 0.1)
    a.macchia('x+', 0.78, 0.52, 0.06, 0.09, (0.42, 0.37, 0.28))  # dove lo si apre con le mani unte
    a.rett('x+', 0.35, 0.72, 0.1, 0.13, CARTA, -0.1)
    for i in range(3):
        a.rett('x+', 0.35, 0.735 - i * 0.017, 0.07, 0.007, (0.25, 0.25, 0.32), -0.1, 0.0028)
    p = a.pt('x+', 0.9, 0.5)
    a.P.giro([Vector((p.x - 0.12, 0.62, a.hi.z)), Vector((p.x, 0.62, a.hi.z - 0.02)), Vector((p.x, 0.62, a.lo.z + 0.02)), Vector((p.x - 0.12, 0.62, a.lo.z))], 0.008, (0.2, 0.19, 0.18), 4)  # la corda elastica: la guarnizione non tiene


def lavello(a, chiuso):
    a.scheggia('x+', 0.1, 0.2, 0.05, 0.07, 'smalto')
    a.scheggia('x+', 0.72, 0.7, 0.06, 0.03, 'smalto')
    a.scheggia('z+', 0.3, 0.12, 0.08, 0.07, 'smalto')
    a.macchia('x+', 0.4, 0.12, 0.16, 0.05, (0.3, 0.27, 0.19))
    a.colata('x+', 0.33, 0.86, 0.035, 0.04, RUGGINE_C)
    a.colata('x+', 0.3, 0.7, 0.07, 0.25, (0.46, 0.41, 0.3))
    a.nastro('x+', 0.78, 0.4, 0.22, 0.6)
    a.colata('x+', 0.35, 0.93, 0.03, 0.12, RUGGINE_C)


def pensile(a, chiuso):
    a.scheggia('z+', 0.6, 0.12, 0.07, 0.05, 'smalto')
    a.scheggia('z-', 0.5, 0.2, 0.06, 0.04, 'smalto')
    if chiuso:
        a.scheggia('x+', 0.1, 0.1, 0.04, 0.05, 'smalto')
        a.scheggia('x+', 0.55, 0.42, 0.035, 0.05, 'smalto')
        a.macchia('x+', 0.47, 0.35, 0.05, 0.08, (0.43, 0.38, 0.28))
        a.colata('x+', 0.8, 0.44, 0.09, 0.2, (0.45, 0.38, 0.25))  # l'unto che cola
        a.nastro('x+', 0.25, 0.15, 0.2, 0.3, 0.04)


def fornello(a, chiuso):
    a.scheggia('x+', 0.1, 0.25, 0.035, 0.06, 'smalto')
    a.scheggia('x+', 0.9, 0.1, 0.05, 0.05, 'smalto')
    a.scheggia('z+', 0.4, 0.15, 0.1, 0.06, 'smalto')
    a.colata('x+', 0.3, 0.74, 0.07, 0.12, (0.33, 0.22, 0.12))
    a.colata('x+', 0.75, 0.75, 0.05, 0.2, (0.33, 0.22, 0.12))
    a.macchia('x+', 0.5, 0.36, 0.1, 0.05, (0.3, 0.2, 0.12))
    a.nastro('x+', 0.45, 0.46, 0.2, -0.6, 0.035)


def congelatore(a, chiuso):
    a.scheggia('x+', 0.08, 0.15, 0.06, 0.06, 'smalto')
    a.scheggia('x+', 0.7, 0.08, 0.12, 0.04, 'smalto')
    a.scheggia('z+', 0.5, 0.1, 0.1, 0.06, 'smalto')
    a.colata('x+', 0.4, 0.82, 0.06, 0.3)
    a.colata('x+', 0.88, 0.8, 0.04, 0.2)
    a.F.scritta('НЕ ОТКР.', 0.07, 'x+', a.pt('x+', 0.45, 0.35), (0.25, 0.25, 0.33), 0.1, largo=0.36)


def vasca(a, chiuso):
    a.scheggia('x+', 0.12, 0.7, 0.06, 0.05, 'smalto')
    a.scheggia('x+', 0.75, 0.45, 0.09, 0.07, 'smalto')
    a.colata('x+', 0.3, 0.85, 0.09, 0.3)
    a.colata('x+', 0.6, 0.84, 0.05, 0.2)
    a.macchia('x+', 0.45, 0.28, 0.2, 0.05, (0.42, 0.38, 0.28))
    a.scheggia('z+', 0.5, 0.6, 0.07, 0.06, 'smalto')
    a.colata('y+', 0.82, 0.55, 0.09, 0.3, RUGGINE_C)


def water(a, chiuso):
    a.colata('x+', 0.5, 0.9, 0.05, 0.1)
    a.scheggia('x+', 0.35, 0.83, 0.03, 0.03, 'smalto')
    a.colata('x+', 0.45, 0.13, 0.06, 0.08, RUGGINE_C)


def armadietto_bagno(a, chiuso):
    a.scheggia('x+', 0.05, 0.3, 0.012, 0.05, 'smalto')
    a.scheggia('x+', 0.6, 0.24, 0.05, 0.012, 'smalto')
    a.nastro('x+', 0.6, 0.65, 0.32, 0.9, 0.012, (0.74, 0.77, 0.74))
    a.nastro('x+', 0.45, 0.5, 0.18, -0.6, 0.01, (0.74, 0.77, 0.74))
    a.macchia('x+', 0.24, 0.35, 0.05, 0.06, (0.22, 0.21, 0.18))
    a.macchia('x+', 0.8, 0.9, 0.04, 0.03, (0.22, 0.21, 0.18))
    a.colata('x+', 0.15, 0.27, 0.03, 0.07)


def base_cucina(a, chiuso):
    a.scheggia('z+', 0.5, 0.2, 0.07, 0.06, 'smalto')
    a.tondo(0.7, 0.4, 0.05)
    a.scheggia('y+', 0.4, 0.1, 0.07, 0.025)
    if chiuso:
        a.scheggia('x+', 0.1, 0.15, 0.04, 0.06, 'smalto')
        a.scheggia('x+', 0.85, 0.4, 0.03, 0.06, 'smalto')
        a.macchia('x+', 0.55, 0.5, 0.05, 0.07, (0.42, 0.37, 0.27))
        a.spago(0.42, 0.55, 0.06)


def credenza(a, chiuso):
    a.scheggia('x+', 0.05, 0.08, 0.04, 0.06)
    a.scheggia('x+', 0.94, 0.5, 0.03, 0.05)
    a.scheggia('z+', 0.3, 0.1, 0.07, 0.07)
    a.tondo(0.2, 0.75, 0.04)
    if chiuso:
        a.nastro('x+', 0.7, 0.18, 0.18, 0.5)
        a.scheggia('x+', 0.35, 0.12, 0.07, 0.03)
        a.spago(0.17, 0.37)


def secretaire(a, chiuso):
    a.scheggia('x+', 0.07, 0.06, 0.04, 0.05)
    a.scheggia('x+', 0.95, 0.75, 0.02, 0.07)
    a.scheggia('z+', 0.4, 0.15, 0.07, 0.07)
    a.macchia('y+', 0.7, 0.3, 0.05, 0.04, (0.12, 0.13, 0.22))
    if chiuso:
        a.nastro('x+', 0.75, 0.22, 0.18, -0.4)


def toeletta(a, chiuso):
    a.nastro('x+', 0.5, 0.75, 0.22, 0.8, 0.012, (0.6, 0.63, 0.6))
    a.nastro('x+', 0.44, 0.82, 0.12, -0.5, 0.01, (0.6, 0.63, 0.6))
    a.scheggia('x+', 0.06, 0.4, 0.03, 0.05)
    a.scheggia('y+', 0.75, 0.2, 0.06, 0.035)
    a.nastro('x+', 0.78, 0.82, 0.1, 1.2, 0.035)


def mobile_bar(a, chiuso):
    a.scheggia('x+', 0.05, 0.1, 0.03, 0.1)
    a.scheggia('x+', 0.9, 0.3, 0.05, 0.04)
    a.scheggia('z+', 0.3, 0.1, 0.07, 0.1)
    if chiuso:
        a.nastro('x+', 0.35, 0.7, 0.3, 0.45)
        a.macchia('x+', 0.65, 0.6, 0.06, 0.08, (0.2, 0.12, 0.08))


def panca_cucina(a, chiuso):
    a.scheggia('x+', 0.05, 0.12, 0.03, 0.06)
    a.scheggia('x+', 0.6, 0.1, 0.09, 0.03)
    a.F.strati('x+', a.pt('x+', 0.2, 0.75), 0.05, 0.035, [(1, scala((0.4, 0.17, 0.15), 0.6)), (0.8, GOMMAPIUMA)], 0.001, 9)
    a.nastro('x+', 0.7, 0.72, 0.16, 0.3, 0.05)
    a.scheggia('z+', 0.6, 0.2, 0.06, 0.05)


def divano_letto(a, chiuso):
    a.scheggia('x+', 0.1, 0.15, 0.05, 0.05)
    a.scheggia('x+', 0.7, 0.1, 0.13, 0.03)
    a.F.strati('x+', a.pt('x+', 0.55, 0.36), 0.08, 0.03, [(1, (0.25, 0.09, 0.08)), (0.8, GOMMAPIUMA)], 0.001, 9)
    a.nastro('x+', 0.3, 0.75, 0.24, 0.5, 0.05)
    a.macchia('y+', 0.75, 0.4, 0.12, 0.1, (0.28, 0.12, 0.1))
    a.scheggia('z+', 0.4, 0.4, 0.08, 0.06)


def letto_castello(a, chiuso):
    a.scheggia('x+', 0.7, 0.18, 0.11, 0.02)
    a.nastro('x+', 0.6, 0.77, 0.12, 0.1, 0.05)
    a.F.scritta('ДИМА', 0.07, 'x+', a.pt('x+', 0.8, 0.77), (0.3, 0.2, 0.13), 0.15, largo=0.24)


def box_bambino(a, chiuso):
    a.nastro('x+', 0.5, 0.96, 0.14, 0.05, 0.05)
    a.scheggia('x+', 0.25, 0.96, 0.08, 0.015)
    a.macchia('y+', 0.3, 0.4, 0.13, 0.1, (0.38, 0.42, 0.4))


def specchiera_ingresso(a, chiuso):
    a.nastro('x+', 0.55, 0.72, 0.3, 0.9, 0.011, (0.6, 0.62, 0.58))
    a.nastro('x+', 0.42, 0.64, 0.14, -0.4, 0.01, (0.6, 0.62, 0.58))
    a.scheggia('x+', 0.1, 0.12, 0.05, 0.05)
    a.scheggia('x+', 0.8, 0.07, 0.08, 0.03)
    a.scheggia('z+', 0.4, 0.15, 0.06, 0.07)
    if chiuso:
        a.nastro('x+', 0.7, 0.25, 0.15, 0.3, 0.04)


def scrivania_bambino(a, chiuso):
    a.F.scritta('НЕ ХОЧУ', 0.05, 'x+', a.pt('x+', 0.21, 0.3), (0.24, 0.26, 0.4), 0.2, largo=0.22)
    a.scheggia('y+', 0.6, 0.1, 0.08, 0.035)
    a.macchia('y+', 0.35, 0.25, 0.05, 0.05, (0.12, 0.13, 0.25))
    a.scheggia('z+', 0.4, 0.2, 0.08, 0.06)
    a.scheggia('x+', 0.05, 0.12, 0.03, 0.05)


def etajere(a, chiuso):
    pass  # basta lo sporco: i segni resterebbero per aria tra un ripiano e l'altro


def tavolino_telefono(a, chiuso):
    a.F.strati('x+', a.pt('x+', 0.35, 0.72), 0.06, 0.04, [(1, (0.25, 0.09, 0.08)), (0.8, GOMMAPIUMA)], 0.001, 9)
    a.nastro('x+', 0.2, 0.6, 0.13, 0.6, 0.045)
    a.nastro('y+', 0.3, 0.3, 0.16, 0.4, 0.05)


def valigia(a, chiuso):
    a.nastro('x+', 0.75, 0.35, 0.2, 0.5, 0.05)
    a.scheggia('x+', 0.07, 0.1, 0.03, 0.04)
    a.rett('x+', 0.55, 0.65, 0.09, 0.065, (0.5, 0.45, 0.35), 0.15)
    a.scheggia('x+', 0.92, 0.12, 0.03, 0.04)


def cesto_panni(a, chiuso):
    a.nastro('x+', 0.5, 0.5, 0.1, 0.3, 0.05)


FATTI = {n.replace('_', '-'): f for n, f in list(globals().items()) if callable(f) and getattr(f, '__code__', None) and f.__code__.co_varnames[:2] == ('a', 'chiuso')}
FORZA = {'valigia': 0.6, 'etajere': 0.7}

if __name__ == '__main__':
    import logging
    logging.disable(logging.INFO)
    for n, aid in enumerate(sys.argv[sys.argv.index('--') + 1:] or FATTI):
        bpy.ops.wm.open_mainfile(filepath=os.path.join(BASE, aid, aid + '.blend'))
        bpy.context.preferences.filepaths.save_version = 0
        for o in [o for o in bpy.data.objects if o.name.split('.')[0] in ('piatto_vissuto', 'vissuto')]:
            bpy.data.objects.remove(o)
        bpy.context.view_layer.update()
        seme = 900 + list(FATTI).index(aid) * 3
        for r in [o for o in bpy.data.objects if o.parent is None and 'riga_x' in o]:
            nome = r.name
            pre = sum(len(p.vertices) - 2 for o in r.children_recursive if o.type == 'MESH' and not o.name.startswith('col_') for p in o.data.polygons)
            for o in r.children_recursive:
                if o.type == 'MESH' and not o.name.startswith('col_') and not any((q or '').startswith(('luce', 'vetro')) for q in (o.name, o.parent.name)):
                    sporca(o, FORZA.get(aid, 0.9), seme)
            a = Vecchio(r, r.users_collection[0], seme)
            FATTI[aid](a, 'apert' not in nome)
            a.fine()
            post = sum(len(p.vertices) - 2 for o in r.children_recursive if o.type == 'MESH' and not o.name.startswith('col_') for p in o.data.polygons)
            print('FATTO', nome, pre, '->', post)
        fk.export_all(os.path.join(BASE, aid), aid)
        solo = os.path.join(BASE, aid, aid + '-.glb')  # variante unica: il file si chiama come il modello, senza trattino
        if os.path.exists(solo):
            os.replace(solo, os.path.join(BASE, aid, aid + '.glb'))
