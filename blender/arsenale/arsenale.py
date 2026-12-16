# L'arsenale del garage aperto del vicino (Prigozhin, palazzo 12) e le armi in mano, rifatti in Blender
# (docs/persone-nuove.md, «Il garage di Prigozhin…»). Stessi id, misure, varianti, etichette e punti dei vecchi in
# codice (catalog/oggetti/arsenale.ts e armi.ts). Roba dell'esercito sparita dai magazzini dopo il '91: consumata,
# graffiata, verniciata a mano.
# Coordinate del gioco: x, y su, z; davanti +x, origine a terra. Le armi in mano: canna verso -z, origine
# all'impugnatura. Si lancia: arsenale.run(cartella blender/, [id...]).
import math, random, builtins
from mathutils import Matrix, Vector
import sputnik as S
fk = builtins.fk

OLIVE = (0.29, 0.32, 0.17)
OLIVE_D = (0.21, 0.24, 0.13)
OLIVE_L = (0.38, 0.4, 0.24)
ARMY = (0.33, 0.37, 0.3)
ARMY_D = (0.24, 0.27, 0.22)
STEEL = (0.17, 0.18, 0.2)
STEEL_L = (0.3, 0.31, 0.34)
WORN = (0.56, 0.57, 0.58)
HOLE = (0.02, 0.02, 0.02)
WOOD = (0.45, 0.22, 0.09)
WOOD_D = (0.32, 0.15, 0.06)
WALNUT = (0.42, 0.22, 0.1)
MAG = (0.55, 0.24, 0.08)
STENCIL = (0.86, 0.82, 0.62)
ZINC = (0.5, 0.52, 0.5)
ZINC_D = (0.42, 0.44, 0.42)
BRASS = (0.8, 0.6, 0.24)
ROPE = (0.5, 0.42, 0.28)
HELMET = (0.27, 0.31, 0.2)
CARD = (0.48, 0.42, 0.28)
RUST = (0.42, 0.24, 0.12)
PLASTIC = (0.08, 0.08, 0.09)
PLASTIC_L = (0.16, 0.16, 0.18)

G2B = Matrix(((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, 0, 0), (0, 0, 0, 1)))  # gioco -> Blender
I4 = Matrix.Identity(4)


def rotm(rot):
    if not rot:
        return I4
    return Matrix.Rotation(rot[0], 4, 'X') @ Matrix.Rotation(rot[1], 4, 'Y') @ Matrix.Rotation(rot[2], 4, 'Z')


class G:
    """Una parte in coordinate del gioco, con una posa (matrice) che sposta e gira tutto quello che ci si fa."""

    def __init__(self, P, M=I4, small=False):
        self.P, self.M = P, M
        # sotto i 25 cm fredkit scurisce (lo sporco a terra): sulle armi in mano no
        self.kw = dict(dirt=False, mottle=0.05) if small else {}

    def sub(self, M):
        g = G(self.P, self.M @ M)
        g.kw = self.kw
        return g

    def box(self, x0, x1, y0, y1, z0, z1, col, rot=None, taper=0.0):
        cx, cy, cz = (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2
        hx, hy, hz = (x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2
        at = G2B @ self.M @ Matrix.Translation((cx, cy, cz)) @ rotm(rot) @ G2B.inverted()
        # in Blender: x, y = -z del gioco, z = y del gioco
        return self.P.box(-hx, hx, -hz, hz, -hy, hy, col, at=at, taper=taper, **self.kw)

    def cbox(self, x, y, z, sx, sy, sz, col, rot=None, taper=0.0):
        return self.box(x - sx / 2, x + sx / 2, y - sy / 2, y + sy / 2, z - sz / 2, z + sz / 2, col, rot, taper)

    def pt(self, p):
        return (self.M @ Vector((p[0], p[1], p[2], 1)))[:3]

    def tube(self, a, b, r, col, seg=8, r1=None):
        a, b = self.pt(a), self.pt(b)
        A, B = Vector((a[0], -a[2], a[1])), Vector((b[0], -b[2], b[1]))
        d = B - A
        q = Vector((0, 0, 1)).rotation_difference(d.normalized())
        m = Matrix.Translation(A) @ q.to_matrix().to_4x4()
        return self.P.cyl(0, 0, 0, d.length, r, col, r1=r1, seg=seg, at=m, **self.kw)

    def blob(self, x, y, z, rx, ry, rz, col, seg=8, rings=5):
        p = self.pt((x, y, z))
        return self.P.blob(p[0], -p[2], p[1], rx, rz, ry, col, seg=seg, rings=rings, **self.kw)


def pose(at, ex, ey, ez):
    """matrice che porta gli assi locali (x, y, z) su ex, ey, ez, con l'origine in at"""
    m = Matrix.Identity(4)
    for i, v in enumerate((ex, ey, ez)):
        for j in range(3):
            m[j][i] = v[j]
    for j in range(3):
        m[j][3] = at[j]
    return m


def gempty(name, p, parent, col):
    return fk.empty(name, (p[0], -p[2], p[1]), parent, col)


def tagged(P, name, pivot, r, col):
    """la mesh di un pezzo che si muove, sotto un vuoto pezzo_<nome> messo sul perno"""
    e = gempty('pezzo_' + name, pivot, r, col)
    import bpy
    bpy.context.view_layer.update()
    ob = P.make(name, e, col)
    ob.matrix_parent_inverse = e.matrix_world.inverted()
    return ob


# ============================================================ il fucile d'assalto (in un sistema locale)
def rifle(g, rnd=None, sling=True):
    """a = x lungo la canna (calcio → bocca), b = y in alto (mirino ↔ caricatore), c = z di lato. Centro all'origine."""
    rnd = rnd or random.Random(5)
    # calcio di legno, che scende un po' verso il calciolo
    g.box(-0.44, -0.22, -0.085, 0.0, -0.021, 0.021, WOOD, rot=(0, 0, 0.06), taper=0.0)
    g.box(-0.44, -0.3, -0.1, -0.06, -0.02, 0.02, WOOD_D, rot=(0, 0, 0.06))
    g.box(-0.455, -0.44, -0.1, 0.005, -0.023, 0.023, STEEL)  # calciolo
    g.box(-0.4, -0.3, -0.04, -0.035, 0.0205, 0.0215, WOOD_D)  # graffio
    # impugnatura a pistola, girata indietro
    g.box(-0.21, -0.17, -0.14, -0.03, -0.015, 0.015, WOOD, rot=(0, 0, -0.35))
    for i in range(3):
        g.box(-0.21 + 0.0, -0.17, -0.12 + i * 0.025, -0.115 + i * 0.025, -0.0162, 0.0162, WOOD_D, rot=(0, 0, -0.35))
    # castello d'acciaio col coperchio a coste, la leva d'armamento a destra e la sicura
    g.box(-0.2, 0.06, -0.035, 0.03, -0.023, 0.023, STEEL)
    g.box(-0.19, 0.05, 0.03, 0.046, -0.02, 0.02, STEEL_L)
    for i in range(6):
        g.box(-0.17 + i * 0.035, -0.165 + i * 0.035, 0.044, 0.048, -0.019, 0.019, STEEL)
    g.box(0.02, 0.06, 0.006, 0.02, 0.023, 0.04, WORN)  # leva d'armamento
    g.box(-0.16, -0.02, -0.01, 0.006, 0.023, 0.027, STEEL_L, rot=(0, 0, 0.08))  # sicura
    g.box(-0.04, 0.02, 0.03, 0.055, -0.01, 0.01, STEEL)  # tacca di mira
    # ponticello e grilletto
    g.box(-0.16, -0.08, -0.058, -0.052, -0.006, 0.006, STEEL)
    g.box(-0.085, -0.079, -0.058, -0.035, -0.006, 0.006, STEEL)
    g.box(-0.13, -0.122, -0.055, -0.035, -0.003, 0.003, WORN, rot=(0, 0, 0.3))
    # caricatore curvo di bachelite, a tre pezzi
    for i, (x, y, a) in enumerate(((-0.035, -0.065, 0.1), (-0.02, -0.12, 0.32), (0.005, -0.17, 0.55))):
        g.cbox(x, y, 0, 0.056, 0.06, 0.028, MAG, rot=(0, 0, a))
        g.cbox(x + 0.028 * math.cos(a), y + 0.028 * math.sin(a) * 0, 0, 0.004, 0.05, 0.03, (0.45, 0.18, 0.06), rot=(0, 0, a))
    # astina e copricanna di legno, con le fessure
    g.box(0.06, 0.22, -0.03, 0.018, -0.024, 0.024, WOOD)
    g.box(0.07, 0.21, 0.024, 0.048, -0.018, 0.018, WOOD)
    for i in range(3):
        g.box(0.1 + i * 0.04, 0.115 + i * 0.04, 0.03, 0.049, -0.019, 0.019, WOOD_D)
    g.box(0.21, 0.225, -0.03, 0.05, -0.025, 0.025, STEEL)  # fascetta
    # canna, tubo del gas, mirino, bacchetta, freno di bocca
    g.tube((0.22, 0.0, 0), (0.45, 0.0, 0), 0.009, STEEL, seg=8)
    g.tube((0.22, 0.032, 0), (0.33, 0.032, 0), 0.007, STEEL, seg=8)
    g.box(0.33, 0.35, -0.005, 0.04, -0.012, 0.012, STEEL)  # blocco del gas
    g.box(0.41, 0.43, 0.0, 0.055, -0.006, 0.006, STEEL)  # mirino
    g.tube((0.13, -0.022, 0), (0.42, -0.022, 0), 0.0035, WORN, seg=6)  # bacchetta
    g.tube((0.45, 0.0, 0), (0.49, 0.0, 0), 0.014, STEEL_L, seg=8)
    g.tube((0.4905, 0.0, 0), (0.492, 0.0, 0), 0.006, HOLE, seg=8)
    # la cinghia di tela, che pende sotto
    if sling:
        S1 = (0.34, 0.3, 0.2)
        g.tube((-0.4, -0.08, 0.0), (-0.1, -0.16, 0.0), 0.009, S1, seg=4)
        g.tube((-0.1, -0.16, 0.0), (0.2, -0.04, 0.0), 0.009, S1, seg=4)


def standing(at):
    """in piedi, bocca in su, caricatore verso +x"""
    return pose(at, (0, 1, 0), (-1, 0, 0), (0, 0, 1))


def lying(at):
    """coricato sul fianco lungo z, caricatore verso -x"""
    return pose(at, (0, 0, 1), (1, 0, 0), (0, 1, 0))


# ============================================================ pezzi piccoli dello scaffale
def zinc_can(g, x, y, z, rnd, open_=False):
    g.box(x - 0.13, x + 0.13, y, y + 0.17, z - 0.1, z + 0.1, ZINC)
    for i in range(3):  # le nervature dello zinco
        g.box(x - 0.132, x + 0.132, y + 0.03 + i * 0.05, y + 0.04 + i * 0.05, z - 0.102, z + 0.102, ZINC_D)
    g.box(x - 0.135, x + 0.135, y + 0.17, y + 0.185, z - 0.105, z + 0.105, (0.44, 0.46, 0.44))
    g.tube((x - 0.05, y + 0.185, z), (x - 0.05, y + 0.205, z), 0.006, STEEL, seg=5)
    g.tube((x + 0.05, y + 0.185, z), (x + 0.05, y + 0.205, z), 0.006, STEEL, seg=5)
    g.tube((x - 0.05, y + 0.205, z), (x + 0.05, y + 0.205, z), 0.007, STEEL, seg=5)
    g.box(x + 0.13, x + 0.134, y + 0.06, y + 0.12, z - 0.06, z + 0.06, STENCIL)
    g.box(x + 0.133, x + 0.136, y + 0.075, y + 0.105, z - 0.04, z + 0.04, OLIVE_D)


def pistol_flat(g, x, y, z, flip=False):
    """pistola da militare coricata, canna verso +z: carrello, impugnatura di bachelite"""
    s = -1 if flip else 1
    g.box(x - 0.016, x + 0.016, y, y + 0.03, z - 0.08, z + 0.09, STEEL)
    g.box(x - 0.012, x + 0.012, y + 0.029, y + 0.033, z - 0.07, z + 0.06, STEEL_L)
    g.tube((x, y + 0.016, z + 0.09), (x, y + 0.016, z + 0.093), 0.005, HOLE, seg=6)
    g.box(x - 0.055 * s - 0.04, x - 0.055 * s + 0.04, y, y + 0.026, z - 0.08, z - 0.035, (0.3, 0.17, 0.1))
    g.box(x - 0.03 * s - 0.012, x - 0.03 * s + 0.012, y, y + 0.012, z - 0.03, z + 0.0, STEEL)


def magazine(g, x, y, z, a):
    g.cbox(x, y + 0.085, z, 0.03, 0.17, 0.024, MAG, rot=(a, 0, 0))
    g.cbox(x, y + 0.172, z, 0.03, 0.012, 0.025, (0.4, 0.17, 0.06), rot=(a, 0, 0))


def helmet(g, x, y, z, rnd):
    g.blob(x, y + 0.02, z, 0.15, 0.14, 0.17, HELMET, seg=12, rings=6)
    g.tube((x, y + 0.0, z), (x, y + 0.03, z), 0.168, OLIVE_D, seg=14)
    g.box(x - 0.005, x + 0.005, y - 0.05, y + 0.02, z - 0.14, z + 0.14, (0.3, 0.22, 0.12))  # sottogola
    g.box(x + 0.13, x + 0.15, y + 0.06, y + 0.11, z - 0.03, z + 0.03, (0.75, 0.15, 0.12))  # la stella, sbiadita


def cartridges(g, x, y, z, n_a, n_b, da, db, rnd, keep=0.85):
    for i in range(n_a):
        for j in range(n_b):
            if rnd.random() > keep:
                continue
            px, pz = x + j * db, z + i * da
            g.tube((px, y, pz), (px, y + 0.04, pz), 0.0055, BRASS, seg=6)
            g.tube((px, y + 0.04, pz), (px, y + 0.055, pz), 0.0045, (0.6, 0.45, 0.2), seg=6, r1=0.002)


# ============================================================ fucile-militare (in piedi)
def fucile():
    r, col = fk.root('fucile-militare')
    P = fk.Part(301)
    rifle(G(P, standing((0, 0.46, 0))))
    P.make('fucile', r, col)
    return [r]


# ============================================================ scaffale-armi (profondo 0,48, lungo 1,8, h 1,94)
def scaffale():
    r, col = fk.root('scaffale-armi')
    P = fk.Part(302)
    g = G(P)
    rnd = random.Random(302)
    shelves = [0.08, 0.55, 1.02, 1.49, 1.9]
    # montanti a L, forati
    for x in (0.03, 0.45):
        for z in (-0.88, 0.88):
            g.box(x - 0.02, x + 0.02, 0, 1.94, z - 0.02, z - 0.016 if z > 0 else z + 0.02, ARMY_D)
            g.box(x - 0.02, x + 0.02, 0, 1.94, z - 0.02, z + 0.02, ARMY_D)
            for i in range(12):
                y = 0.15 + i * 0.15
                g.box(x - 0.008, x + 0.008, y, y + 0.03, z - 0.0205, z + 0.0205, (0.1, 0.1, 0.1))
    # croci di filo dietro
    for a, b in (((0.03, 0.1, -0.86), (0.03, 1.9, 0.86)), ((0.03, 0.1, 0.86), (0.03, 1.9, -0.86))):
        g.tube(a, b, 0.005, ARMY_D, seg=4)
    # ripiani di lamiera col bordo piegato, ammaccati
    for i, y in enumerate(shelves):
        g.box(0.01, 0.47, y - 0.02, y, -0.9, 0.9, ARMY)
        g.box(0.45, 0.475, y - 0.05, y, -0.9, 0.9, ARMY_D)
        g.box(0.01, 0.035, y - 0.05, y, -0.9, 0.9, ARMY_D)
        if i:
            g.box(0.46, 0.477, y - 0.045, y - 0.03, -0.3 + i * 0.1, -0.1 + i * 0.1, RUST)
    # in basso: le cassette di zinco
    for z in (-0.55, -0.1, 0.35):
        zinc_can(g, 0.25, shelves[0], z, rnd)
    g.box(0.12, 0.38, shelves[0], shelves[0] + 0.12, 0.6, 0.85, CARD)  # uno scatolone sfondato
    g.box(0.12, 0.38, shelves[0] + 0.12, shelves[0] + 0.13, 0.6, 0.7, CARD, rot=(0.6, 0, 0))
    # due fucili coricati
    rifle(g.sub(lying((0.26, shelves[1] + 0.03, -0.42))), rnd, sling=False)
    rifle(g.sub(lying((0.26, shelves[1] + 0.03, 0.46))), rnd, sling=False)
    # pistole, caricatori e scatole di cartucce
    for i, z in enumerate((-0.7, -0.42, -0.14)):
        pistol_flat(g, 0.27, shelves[2], z, i % 2 == 1)
    for i in range(4):
        magazine(g, 0.14, shelves[2], 0.15 + i * 0.07, 0.25)
    for i in range(3):
        z = 0.5 + i * 0.13
        h = 0.08 if i != 1 else 0.06
        g.box(0.2, 0.36, shelves[2], shelves[2] + h, z - 0.05, z + 0.05, CARD)
        g.box(0.361, 0.364, shelves[2] + 0.02, shelves[2] + 0.06, z - 0.03, z + 0.03, OLIVE_D)
    # in alto: elmetti, una cassetta aperta di cartucce sciolte, un sacco di tela
    helmet(g, 0.25, shelves[3], -0.6, rnd)
    helmet(g, 0.25, shelves[3], -0.22, rnd)
    g.box(0.12, 0.4, shelves[3], shelves[3] + 0.06, 0.2, 0.7, OLIVE)
    g.box(0.13, 0.39, shelves[3] + 0.005, shelves[3] + 0.055, 0.21, 0.69, (0.12, 0.1, 0.07))
    cartridges(g, 0.17, shelves[3] + 0.01, 0.25, 8, 4, 0.06, 0.07, rnd)
    # sopra tutto: una cassa e il sacco
    g.box(0.06, 0.44, shelves[4], shelves[4] + 0.03, -0.8, -0.1, OLIVE_D)
    g.blob(0.25, shelves[4] + 0.02, 0.45, 0.17, 0.02, 0.3, (0.4, 0.38, 0.26), seg=10, rings=4)
    g.blob(0.25, shelves[4] + 0.08, 0.45, 0.15, 0.08, 0.25, (0.4, 0.38, 0.26), seg=10, rings=5)
    P.make('scaffale', r, col)
    return [r]


# ============================================================ rastrelliera-fucili (da muro, sei fucili)
def rastrelliera():
    r, col = fk.root('rastrelliera-fucili')
    P = fk.Part(303)
    g = G(P)
    rnd = random.Random(303)
    # schienale di assi, vaschetta per i calci, barra con le tacche, fianchi
    for i in range(6):
        z0 = -0.75 + i * 0.25
        g.box(0, 0.03, 0, 1.3, z0 + 0.003, z0 + 0.247, ARMY_D if i % 2 else (0.26, 0.29, 0.24))
    g.box(0.03, 0.26, 0, 0.12, -0.75, 0.75, ARMY)
    g.box(0.03, 0.26, 0.1, 0.13, -0.75, 0.75, ARMY_D)
    g.box(0.03, 0.26, 1.02, 1.07, -0.75, 0.75, ARMY)
    for i in range(7):
        g.box(0.03, 0.26, 1.07, 1.12, -0.735 + i * 0.24, -0.705 + i * 0.24, ARMY_D)
    for z in (-0.74, 0.74):
        g.box(0.03, 0.26, 0, 1.12, z - 0.01, z + 0.01, ARMY)
    # i fucili, uno un po' storto
    for i in range(6):
        g2 = g.sub(standing((0.12, 0.12 + 0.46, -0.6 + i * 0.24)) @ (rotm((0, 0, 0.0)) if i != 4 else rotm((0.04, 0, 0))))
        rifle(g2, rnd, sling=(i % 3 == 0))
    # la catena col lucchetto davanti ai fucili
    for i in range(14):
        z = -0.7 + i * 0.1
        g.tube((0.25, 0.9 - 0.04 * math.sin(i / 13 * math.pi), z), (0.25, 0.9 - 0.04 * math.sin((i + 1) / 13 * math.pi), z + 0.1),
               0.008, (0.4, 0.4, 0.42), seg=4)
    g.box(0.24, 0.27, 0.8, 0.86, 0.66, 0.7, BRASS)
    # scritta a stampino
    g.box(0.03, 0.034, 1.18, 1.26, -0.25, 0.25, STENCIL)
    g.box(0.033, 0.036, 1.2, 1.24, -0.2, 0.2, ARMY_D)
    P.make('rastrelliera', r, col)
    return [r]


# ============================================================ cassa-munizioni (chiusa, aperta)
def cassa():
    roots = []
    for i, v in enumerate(('chiusa', 'aperta')):
        r, col = fk.root(f'cassa-munizioni-{v}', x=i * 1.2)
        P = fk.Part(310 + i)
        g = G(P)
        rnd = random.Random(310 + i)
        W, L, H = 0.21, 0.38, 0.3
        # assi di legno dipinte verdi, con gli spigoli consumati
        for j in range(3):
            y0 = j * H / 3
            g.box(-W, W, y0 + 0.002, y0 + H / 3, -L, L, OLIVE if j != 1 else OLIVE_L)
        for z in (-L + 0.03, L - 0.03):
            g.box(-W - 0.012, W + 0.012, 0, H, z - 0.03, z + 0.03, OLIVE_D)
        for x in (-W - 0.006, W + 0.006):
            g.box(x - 0.004, x + 0.004, 0.0, H, -L + 0.06, -L + 0.08, (0.5, 0.42, 0.3))  # legno nudo
        g.box(-W - 0.005, W + 0.005, 0.02, 0.05, -L, L, OLIVE_D)
        # maniglie di corda
        for s in (-1, 1):
            for x in (-0.07, 0.07):
                g.box(x - 0.012, x + 0.012, H * 0.55, H * 0.7, s * (L + 0.0), s * (L + 0.025), STEEL)
            g.tube((-0.07, H * 0.6, s * (L + 0.03)), (0.0, H * 0.52, s * (L + 0.045)), 0.012, ROPE, seg=5)
            g.tube((0.0, H * 0.52, s * (L + 0.045)), (0.07, H * 0.6, s * (L + 0.03)), 0.012, ROPE, seg=5)
        # scritte a stampino sul davanti
        g.box(W, W + 0.004, 0.185, 0.22, -0.26, 0.1, STENCIL)
        g.box(W, W + 0.004, 0.13, 0.155, -0.26, -0.02, STENCIL)
        g.box(W, W + 0.004, 0.11, 0.17, 0.16, 0.24, STENCIL)
        g.box(W + 0.003, W + 0.006, 0.125, 0.155, 0.175, 0.225, OLIVE_D)
        if v == 'chiusa':
            g.box(-W - 0.01, W + 0.01, H, H + 0.05, -L - 0.01, L + 0.01, OLIVE)
            g.box(-W - 0.012, W + 0.012, H + 0.035, H + 0.05, -L - 0.01, L + 0.01, OLIVE_D)
            for z in (-0.2, 0.2):
                g.box(W + 0.005, W + 0.025, H - 0.04, H + 0.03, z - 0.02, z + 0.02, STEEL)
                g.box(W + 0.02, W + 0.03, H - 0.01, H + 0.0, z - 0.012, z + 0.012, WORN)
        else:
            # dentro scura, due zinchi, uno aperto con le cartucce
            g.box(-W + 0.02, W - 0.02, H - 0.01, H - 0.005, -L + 0.02, L - 0.02, (0.12, 0.1, 0.07))
            g.box(-0.17, 0.17, H - 0.01, H + 0.03, -0.34, -0.02, ZINC)
            g.box(-0.172, 0.172, H + 0.022, H + 0.03, -0.342, -0.018, ZINC_D)
            g.box(-0.17, 0.17, H - 0.01, H + 0.01, 0.02, 0.34, ZINC)
            cartridges(g, -0.12, H + 0.0, 0.06, 5, 4, 0.055, 0.08, rnd, keep=0.75)
            # il coperchio dello zinco, strappato e piegato
            g.box(0.0, 0.17, H + 0.04, H + 0.045, 0.02, 0.34, ZINC_D, rot=(0, 0, 0.7))
            # il coperchio della cassa appoggiato dietro, inclinato
            g.box(-W - 0.06, -W - 0.01, 0.02, H + 0.3, -L - 0.01, L + 0.01, OLIVE, rot=(0, 0, 0.18))
            g.box(-W - 0.065, -W - 0.055, 0.1, H + 0.2, -0.22, -0.18, STEEL, rot=(0, 0, 0.18))
            # due pacchetti di carta delle cartucce
            g.box(0.05, 0.15, H + 0.03, H + 0.06, -0.3, -0.18, CARD, rot=(0, 0.3, 0))
        P.make('cassa', r, col)
        roots.append(r)
    return roots


# ============================================================ bandiera-russa (al muro: x fuori, lunga lungo z)
def bandiera():
    r, col = fk.root('bandiera-russa')
    P = fk.Part(320)
    g = G(P)
    W, H = 1.2, 0.8
    bands = [(0.92, 0.92, 0.9), (0.1, 0.24, 0.62), (0.78, 0.1, 0.12)]
    n = 16
    for i in range(n):
        z0 = -W / 2 + i * W / n
        out = 0.014 + 0.012 * math.sin(i / n * math.pi * 5) ** 2
        tilt = 0.25 * math.cos(i / n * math.pi * 5)
        for j, c in enumerate(bands):
            y1 = H - j * H / 3
            # in basso la stoffa pende un po' di più (sag), le pieghe girano le strisce
            sag = 0.03 * math.sin((i + 0.5) / n * math.pi) if j == 2 else 0.0
            g.box(0, out, y1 - H / 3 - sag, y1, z0, z0 + W / n + 0.002, c, rot=(0, tilt, 0))
    for z in (-W / 2 + 0.03, W / 2 - 0.03, 0.0):
        g.blob(0.035, H - 0.03, z, 0.012, 0.012, 0.012, (0.75, 0.7, 0.3), seg=6, rings=3)
    for z in (-W / 2 + 0.03, W / 2 - 0.03):
        g.blob(0.035, 0.03, z, 0.012, 0.012, 0.012, (0.75, 0.7, 0.3), seg=6, rings=3)
    # una macchia d'umido e un buco di sigaretta
    g.box(0.031, 0.034, 0.08, 0.2, 0.3, 0.45, (0.6, 0.08, 0.1))
    g.box(0.031, 0.035, 0.45, 0.47, -0.2, -0.18, (0.05, 0.05, 0.05))
    P.make('bandiera', r, col)
    return [r]


# ============================================================ pistola: la rivoltella dell'Armato
ALONG = (math.pi / 2, 0, 0)


def rivoltella():
    r, col = fk.root('pistola')
    P = fk.Part(330)
    g = G(P, small=True)
    # canna con la costola e il mirino, l'astina dell'estrattore
    g.tube((0, 0.071, -0.087), (0, 0.071, -0.197), 0.0095, STEEL, seg=12)
    g.tube((0, 0.071, -0.197), (0, 0.071, -0.1985), 0.0055, HOLE, seg=10)
    g.box(-0.003, 0.003, 0.079, 0.086, -0.196, -0.088, STEEL_L)
    g.cbox(0, 0.089, -0.19, 0.004, 0.012, 0.012, STEEL_L, rot=(-0.3, 0, 0))
    g.box(-0.004, 0.004, 0.054, 0.064, -0.157, -0.087, STEEL)
    g.tube((0, 0.054, -0.158), (0, 0.054, -0.16), 0.004, WORN, seg=6)
    g.box(0.0098, 0.0108, 0.068, 0.074, -0.175, -0.125, WORN)  # scritta consumata
    # telaio attorno al tamburo
    g.box(-0.009, 0.009, 0.084, 0.092, -0.077, -0.015, STEEL)
    g.box(-0.01, 0.01, 0.027, 0.037, -0.077, -0.015, STEEL)
    g.box(-0.01, 0.01, 0.029, 0.091, -0.086, -0.074, STEEL)
    g.box(-0.012, 0.012, 0.029, 0.091, -0.017, 0.001, STEEL)
    g.box(-0.006, 0.006, 0.09, 0.096, -0.009, 0.003, STEEL_L)
    g.box(-0.002, 0.002, 0.094, 0.097, -0.009, 0.003, HOLE)  # la scanalatura della tacca
    g.tube((-0.012, 0.06, -0.03), (-0.0145, 0.06, -0.03), 0.0045, WORN, seg=8)  # leva del tamburo
    # ponticello (un anello di pezzi) e calcio
    for i in range(8):
        a0, a1 = math.pi * (0.05 + i / 8 * 0.95), math.pi * (0.05 + (i + 1) / 8 * 0.95)
        p0 = (0, 0.03 - 0.02 * math.sin(a0), -0.034 - 0.019 * math.cos(a0))
        p1 = (0, 0.03 - 0.02 * math.sin(a1), -0.034 - 0.019 * math.cos(a1))
        g.tube(p0, p1, 0.0022, STEEL, seg=5)
    gr = (-0.38, 0, 0)
    g.cbox(0, 0.006, 0.02, 0.02, 0.07, 0.03, STEEL, rot=gr)
    for x in (-1, 1):
        g.cbox(x * 0.0115, -0.004, 0.024, 0.007, 0.082, 0.036, WALNUT, rot=gr)
        for i in range(5):
            g.cbox(x * 0.0152, 0.022 - i * 0.012, 0.012 + i * 0.0046, 0.0012, 0.003, 0.028, (0.3, 0.15, 0.07), rot=gr)
        g.tube((x * 0.0148, -0.006, 0.027), (x * 0.0158, -0.006, 0.027), 0.006, (0.55, 0.45, 0.2), seg=8)
    g.cbox(0, -0.045, 0.042, 0.022, 0.012, 0.038, STEEL_L, rot=gr)
    g.tube((0, -0.05, 0.052), (0, -0.05, 0.058), 0.004, WORN, seg=6)  # l'anello della correggia
    P.make('rivoltella', r, col)

    # tamburo: cinque camere, gira attorno all'asse della canna
    T = fk.Part(331)
    t = G(T, small=True)
    c = (0, 0.06, -0.046)
    t.tube((0, 0.06, -0.072), (0, 0.06, -0.02), 0.0205, STEEL_L, seg=15)
    t.tube((0, 0.06, -0.0725), (0, 0.06, -0.0735), 0.012, STEEL, seg=10, r1=0.008)
    for i in range(5):
        a = i / 5 * math.pi * 2
        x, y = math.sin(a) * 0.0125, 0.06 + math.cos(a) * 0.0125
        t.tube((x, y, -0.0725), (x, y, -0.0735), 0.0045, HOLE, seg=8)
        t.tube((x, y, -0.0195), (x, y, -0.0185), 0.0042, BRASS, seg=8)
        t.tube((x, y, -0.0184), (x, y, -0.018), 0.0015, WORN, seg=5)
        b = a + math.pi / 5
        t.cbox(math.sin(b) * 0.0205, 0.06 + math.cos(b) * 0.0205, -0.046, 0.004, 0.004, 0.032, STEEL, rot=(0, 0, -b))
    tagged(T, 'tamburo', c, r, col)

    # cane, con la cresta zigrinata
    K = fk.Part(332)
    k = G(K, small=True)
    k.cbox(0, 0.083, 0.012, 0.007, 0.024, 0.008, WORN, rot=(-0.4, 0, 0))
    k.cbox(0, 0.095, 0.021, 0.008, 0.005, 0.012, WORN)
    for i in range(3):
        k.cbox(0, 0.0978, 0.016 + i * 0.004, 0.0082, 0.001, 0.0012, STEEL)
    tagged(K, 'cane', (0, 0.072, 0.004), r, col)

    # grilletto
    Q = fk.Part(333)
    q = G(Q, small=True)
    q.cbox(0, 0.017, -0.03, 0.006, 0.026, 0.006, WORN, rot=(0.3, 0, 0))
    q.cbox(0, 0.006, -0.026, 0.0065, 0.006, 0.006, WORN, rot=(0.5, 0, 0))
    tagged(Q, 'grilletto', (0, 0.03, -0.03), r, col)

    gempty('punto_bocca', (0, 0.071, -0.2), r, col)
    gempty('punto_finestra', (0.02, 0.06, -0.046), r, col)
    return [r]


# ============================================================ pistola-piombini (aria compressa, plastica)
def piombini():
    r, col = fk.root('pistola-piombini')
    P = fk.Part(340)
    g = G(P, small=True)
    # corpo di plastica con la costola e le linee dello stampo
    g.box(-0.014, 0.014, 0.043, 0.073, -0.175, 0.005, PLASTIC)
    g.box(-0.01, 0.01, 0.072, 0.078, -0.17, 0.0, PLASTIC_L)
    g.box(-0.0145, 0.0145, 0.057, 0.059, -0.17, 0.0, (0.12, 0.12, 0.13))  # la linea dello stampo
    for i in range(4):  # le viti
        g.tube((0.0142, 0.05, -0.15 + i * 0.04), (0.0152, 0.05, -0.15 + i * 0.04), 0.0025, STEEL_L, seg=6)
    # la canna lunga e sottile che esce davanti
    g.tube((0, 0.062, -0.17), (0, 0.062, -0.245), 0.0075, STEEL_L, seg=10)
    g.tube((0, 0.062, -0.245), (0, 0.062, -0.2465), 0.0045, HOLE, seg=8)
    g.cbox(0, 0.082, -0.235, 0.004, 0.01, 0.008, PLASTIC_L)  # mirino
    g.cbox(0, 0.082, -0.005, 0.014, 0.008, 0.008, PLASTIC_L)  # tacca
    g.box(0.0145, 0.0158, 0.058, 0.064, -0.13, -0.07, (0.75, 0.72, 0.6))  # la scritta «4.5mm», illeggibile
    g.box(-0.012, 0.012, 0.031, 0.043, -0.13, -0.01, PLASTIC)
    # ponticello di plastica e grilletto
    for i in range(8):
        a0, a1 = math.pi * (0.05 + i / 8 * 0.95), math.pi * (0.05 + (i + 1) / 8 * 0.95)
        p0 = (0, 0.031 - 0.02 * math.sin(a0), -0.052 - 0.019 * math.cos(a0))
        p1 = (0, 0.031 - 0.02 * math.sin(a1), -0.052 - 0.019 * math.cos(a1))
        g.tube(p0, p1, 0.003, PLASTIC_L, seg=5)
    g.cbox(0, 0.018, -0.048, 0.005, 0.022, 0.005, STEEL, rot=(0.25, 0, 0))
    # calcio con la zigrinatura e la bomboletta: il tappo d'ottone si vede sotto
    gr = (-0.22, 0, 0)
    g.cbox(0, -0.016, 0.004, 0.026, 0.1, 0.045, PLASTIC, rot=gr)
    for x in (-1, 1):
        for i in range(5):
            g.cbox(x * 0.0135, 0.012 - i * 0.015, -0.004 + i * 0.0033, 0.0012, 0.004, 0.036, PLASTIC_L, rot=gr)
    g.tube((0, -0.066, 0.02), (0, -0.078, 0.02), 0.009, BRASS, seg=10)
    g.tube((0, -0.078, 0.02), (0, -0.08, 0.02), 0.006, (0.6, 0.45, 0.18), seg=8)
    g.cbox(0, -0.035, 0.03, 0.03, 0.004, 0.02, (0.6, 0.6, 0.62), rot=gr)  # la levetta della bomboletta
    P.make('piombini', r, col)
    gempty('punto_bocca', (0, 0.062, -0.25), r, col)
    gempty('punto_finestra', (0.018, 0.072, -0.09), r, col)
    return [r]


# ============================================================ garage-aperto: la rifinitura di dentro
# I muri veri (pieni, coi colori del palazzo) li fa world/garage/open.ts; qui sopra ci sono pavimento, calce,
# zoccolo, trave, cornice del portone, tubi e interruttore. Origine al centro del portone, a terra, sulla facciata;
# +x verso dentro; z lungo la facciata. Misure come open.ts: dentro 8,4 × 11,4, alto 2,6 (palazzo profondo 12).
GW, GD, CEIL, T, DOOR, DOOR_H = 4.2, 12.0, 2.6, 0.3, 1.6, 2.3
SOCLE = (0.24, 0.32, 0.26)
SOCLE_D = (0.19, 0.26, 0.21)
LIME = (0.66, 0.64, 0.56)
LIME_D = (0.55, 0.53, 0.46)
PLASTER = (0.6, 0.55, 0.48)
FLOOR = (0.4, 0.38, 0.34)
FLOOR_D = (0.32, 0.3, 0.27)
OIL = (0.16, 0.15, 0.14)
BEAM = (0.4, 0.28, 0.18)


def wall(g, rnd, a0, a1, fixed, axis, inward):
    """intonaco di un muro: zoccolo verde fino a 1 m, calce sopra, scrostature e colature.
    axis 'z': muro lungo z a x = fixed; axis 'x': muro lungo x a z = fixed. inward = verso della stanza."""
    def slab(u0, u1, y0, y1, depth, c):
        d0, d1 = (fixed, fixed + inward * depth) if inward > 0 else (fixed + inward * depth, fixed)
        if axis == 'z':
            g.box(d0, d1, y0, y1, u0, u1, c)
        else:
            g.box(u0, u1, y0, y1, d0, d1, c)
    slab(a0, a1, 0, 1.0, 0.03, SOCLE)
    slab(a0, a1, 0.98, 1.03, 0.036, SOCLE_D)  # la riga scura in cima allo zoccolo
    slab(a0, a1, 1.0, CEIL, 0.03, LIME)
    L = a1 - a0
    for _ in range(int(L * 0.8) + 1):  # pezzi d'intonaco caduti: si vede sotto
        u = rnd.uniform(a0 + 0.3, a1 - 0.5)
        y = rnd.uniform(0.2, 2.2)
        w, h = rnd.uniform(0.15, 0.5), rnd.uniform(0.1, 0.35)
        slab(u, min(a1, u + w), y, min(CEIL, y + h), 0.033, PLASTER if y > 1 else SOCLE_D)
    for _ in range(int(L * 0.5) + 1):  # colature d'umido dal soffitto
        u = rnd.uniform(a0 + 0.2, a1 - 0.3)
        slab(u, u + rnd.uniform(0.08, 0.2), rnd.uniform(1.3, 2.0), CEIL, 0.032, LIME_D)


def garage():
    r, col = fk.root('garage-aperto')
    P = fk.Part(350)
    g = G(P)
    rnd = random.Random(350)
    x0, x1, z0, z1 = T, GD - T, -GW, GW
    # pavimento a lastre di cemento, coi giunti, le crepe e le macchie d'olio
    n = 6
    for i in range(n):
        for j in range(3):
            a, b = x0 + (x1 - x0) * i / n, x0 + (x1 - x0) * (i + 1) / n
            c, d = z0 + (z1 - z0) * j / 3, z0 + (z1 - z0) * (j + 1) / 3
            g.box(a + 0.01, b - 0.01, 0, 0.03 + rnd.uniform(-0.004, 0.004), c + 0.01, d - 0.01,
                  FLOOR if (i + j) % 2 else (0.42, 0.4, 0.36))
    g.box(x0, x1, 0, 0.022, z0, z1, FLOOR_D)  # i giunti
    for _ in range(9):
        x, z = rnd.uniform(x0 + 0.5, x1 - 0.5), rnd.uniform(z0 + 0.5, z1 - 0.5)
        g.box(x, x + rnd.uniform(0.3, 1.2), 0.03, 0.034, z, z + 0.012, FLOOR_D, rot=(0, rnd.uniform(-1, 1), 0))
    for x, z, s in ((2.0, -0.3, 0.9), (3.2, 0.6, 0.5), (1.2, 1.0, 0.4)):  # macchie d'olio vicino al portone
        g.blob(x, 0.03, z, s, 0.004, s * 0.7, OIL, seg=10, rings=3)
    # i muri: fianchi, fondo, facciata ai due lati del portone
    wall(g, rnd, x0, x1, z0, 'x', 1)
    wall(g, rnd, x0, x1, z1, 'x', -1)
    wall(g, rnd, z0, z1, x1, 'z', -1)
    wall(g, rnd, z0, -DOOR, x0, 'z', 1)
    wall(g, rnd, DOOR, z1, x0, 'z', 1)
    # sopra il portone, dentro
    g.box(x0, x0 + 0.03, DOOR_H, CEIL, -DOOR, DOOR, LIME)
    # soffitto a lastre e la trave di legno lungo il garage, coi travetti
    g.box(x0, x1, CEIL - 0.02, CEIL, z0, z1, (0.58, 0.56, 0.5))
    for i in range(5):
        x = x0 + (x1 - x0) * (i + 0.5) / 5
        g.box(x - 0.01, x + 0.01, CEIL - 0.03, CEIL - 0.02, z0, z1, (0.45, 0.43, 0.38))
    g.box(x0, x1, CEIL - 0.18, CEIL - 0.02, -0.12, 0.12, BEAM)
    g.box(x0, x1, CEIL - 0.19, CEIL - 0.17, -0.1, 0.1, (0.33, 0.22, 0.14))
    for i in range(4):
        x = x0 + 1.5 + i * 2.6
        g.box(x - 0.06, x + 0.06, CEIL - 0.3, CEIL - 0.02, z0 + 0.03, z0 + 0.15, BEAM)  # mensole del muro
    # la cornice del portone: angolari d'acciaio, arrugginiti in basso, e i cardini della porta che non c'è più
    for s in (-1, 1):
        g.box(-0.02, T + 0.02, 0, DOOR_H, s * DOOR - 0.03, s * DOOR + 0.03, STEEL_L)
        g.box(-0.025, T + 0.025, 0, 0.35, s * DOOR - 0.032, s * DOOR + 0.032, RUST)
        for y in (0.4, 1.9):
            g.box(-0.06, 0.0, y, y + 0.12, s * DOOR - 0.04, s * DOOR + 0.04, STEEL)
    g.box(-0.02, T + 0.02, DOOR_H - 0.06, DOOR_H, -DOOR, DOOR, STEEL_L)
    g.box(-0.01, T, 0, 0.04, -DOOR, DOOR, (0.36, 0.34, 0.3))  # la soglia, consumata
    # il tubo dell'elettricità lungo il muro destro, la scatola e l'interruttore vicino al portone
    zr = z0 + 0.06
    g.tube((x0 + 0.3, 2.2, zr), (x1 - 0.3, 2.2, zr), 0.012, (0.6, 0.6, 0.58), seg=6)
    g.tube((x0 + 0.3, 2.2, zr), (x0 + 0.3, 1.45, zr), 0.012, (0.6, 0.6, 0.58), seg=6)
    g.box(x0 + 0.22, x0 + 0.38, 1.3, 1.45, z0 + 0.03, z0 + 0.08, (0.85, 0.83, 0.78))
    g.box(x0 + 0.28, x0 + 0.32, 1.36, 1.4, z0 + 0.08, z0 + 0.09, (0.2, 0.2, 0.2))
    # il calendario vecchio vicino all'interruttore (un foglio coi riquadri, niente di leggibile)
    g.box(x0 + 0.55, x0 + 0.95, 1.2, 1.75, z0 + 0.03, z0 + 0.036, (0.88, 0.85, 0.75))
    g.box(x0 + 0.58, x0 + 0.92, 1.45, 1.72, z0 + 0.036, z0 + 0.04, (0.4, 0.55, 0.65))
    for i in range(4):
        g.box(x0 + 0.58, x0 + 0.92, 1.24 + i * 0.05, 1.26 + i * 0.05, z0 + 0.036, z0 + 0.04, (0.55, 0.5, 0.45))
    P.make('garage', r, col)
    return [r]


ASSETS = {'fucile-militare': fucile, 'scaffale-armi': scaffale, 'rastrelliera-fucili': rastrelliera,
          'cassa-munizioni': cassa, 'bandiera-russa': bandiera, 'pistola': rivoltella,
          'pistola-piombini': piombini, 'garage-aperto': garage}


def run(base, only=None):
    import logging, os
    logging.disable(logging.INFO)
    out = {}
    for aid, fn in ASSETS.items():
        if only and aid not in only:
            continue
        builtins.fk_new()
        fn()
        fk.lay_out()
        out[aid] = fk.export_all(os.path.join(base, aid), aid)
    return out
