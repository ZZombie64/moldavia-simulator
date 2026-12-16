# Persone del quartiere (asset `persona`), fatte con fredkit. Filipp Rotonov: blender/filipp-rotonov/filipp.py.
# Coordinate di Blender: x a destra (= x del gioco), y avanti (= -z del gioco), z su. Origine ai piedi.
# Pezzi che il gioco muove: pezzo_gamba-s/d (perno all'anca), pezzo_braccio-s/d (perno alla spalla),
# pezzo_gonna (perno all'anca: gonne lunghe e cappotti, si piegano quando si siede).
# Colori a scelta del gioco: colore_pelle, colore_maglia, colore_sotto, colore_capelli, colore_fazzoletto, colore_berretto.
import bpy, math, builtins
from mathutils import Matrix, Vector
fk = builtins.fk

HIP, KNEE, SH = 0.62, 0.34, 1.20
N = (0.62, 0.62, 0.62)      # neutro: per i pezzi a colore scelto conta solo chiaro/scuro
ND = (0.5, 0.5, 0.5)
NL = (0.7, 0.7, 0.7)
BLACK = (0.06, 0.05, 0.05)
WHITE = (0.95, 0.95, 0.92)
SHOE = (0.12, 0.1, 0.09)
LIP = (0.6, 0.28, 0.26)
BLUSH = (0.92, 0.55, 0.5)


def smooth(ob):
    # vertici fusi e normali condivise: la plastilina si gonfia senza aprire crepe fra le facce
    me = ob.data
    for poly in me.polygons:
        poly.use_smooth = True
    try:
        me.set_sharp_from_angle(angle=math.radians(55))
    except Exception:
        pass


class Rig:
    def __init__(self, name, sc=1.0, collection=None):
        self.root, self.col = fk.root(name)
        self.sc = sc
        self.parts = {}
        self.pivots = {}
        self.seed = 1

    def P(self, tag=None, slot=None, seg=None):
        k = (tag, slot, seg)
        if k not in self.parts:
            self.seed += 1
            self.parts[k] = fk.Part(self.seed)
        return self.parts[k]

    def pivot(self, tag, x, y, z):
        self.pivots[tag] = (x * self.sc, y * self.sc, z * self.sc)

    def make(self):
        emp = {}
        for tag, at in self.pivots.items():
            emp[tag] = fk.empty('pezzo_' + tag, at, self.root, self.col)
        for (tag, slot, seg), p in self.parts.items():
            if not p.bm.faces:
                p.bm.free()
                continue
            name = ('colore_' + slot) if slot else ('pezzi' if not seg else seg)
            parent = emp.get(tag, self.root)
            bmesh_ops = __import__('bmesh').ops
            bmesh_ops.remove_doubles(p.bm, verts=p.bm.verts, dist=0.00005)
            ob = p.make(name, None, self.col)
            smooth(ob)
            # le forme sono in coordinate del pupazzo intero: rimpicciolite, poi sotto il genitore
            ob.data.transform(Matrix.Scale(self.sc, 4))
            ob.parent = parent
            if parent is not self.root:
                ob.matrix_parent_inverse = parent.matrix_world.inverted() if False else Matrix.Translation(Vector(parent.location)).inverted()
        return self.root


def kw():
    return dict(dirt=False)


# ---------------------------------------------------------------- testa
def head(r, s, hy=1.55, tag=None, sleep=False):
    """faccia verso +y. s: dizionario dello stile"""
    skin = r.P(tag, 'pelle', 'testa')
    fix = r.P(tag, None, 'faccia')
    hair = r.P(tag, 'capelli', 'testa')
    R = 0.19
    skin.blob(0, 0, hy, R, R * 0.97, R * 1.04, N, seg=14, rings=9, **kw())
    # mascella un po' più larga sotto, mento
    skin.blob(0, 0.04, hy - 0.1, 0.15, 0.13, 0.1, N, seg=12, rings=6, **kw())
    # collo
    skin.cyl(0, -0.01, hy - 0.3, hy - 0.12, 0.088, ND, r1=0.08, seg=10, **kw())
    # orecchie
    for sx in (-1, 1):
        skin.blob(sx * 0.188, -0.01, hy - 0.01, 0.028, 0.045, 0.06, ND, seg=8, rings=5, **kw())
    # naso
    nose = s.get('naso', 1.0) * 0.88
    if s.get('naso_rosso'):
        fix.blob(0, 0.2, hy - 0.02, 0.055 * nose, 0.055 * nose, 0.06 * nose, (0.88, 0.45, 0.4), seg=10, rings=6, **kw())
    else:
        skin.blob(0, 0.195, hy - 0.02, 0.045 * nose, 0.05 * nose, 0.06 * nose, NL, seg=10, rings=6, **kw())
    ey = hy + 0.05
    if sleep:
        for sx in (-1, 1):
            skin.blob(sx * 0.075, 0.158, ey, 0.045, 0.03, 0.035, ND, seg=10, rings=5, **kw())  # palpebre giù
            fix.box(sx * 0.075 - 0.035, sx * 0.075 + 0.035, 0.183, 0.19, ey - 0.012, ey - 0.004, (0.18, 0.1, 0.08), **kw())
    else:
        for sx in (-1, 1):
            fix.blob(sx * 0.075, 0.16, ey, 0.045, 0.028, 0.05, WHITE, seg=10, rings=6, **kw())
            fix.blob(sx * 0.072, 0.183, ey - 0.005, 0.022, 0.012, 0.026, BLACK, seg=8, rings=5, **kw())
            fix.blob(sx * 0.066, 0.192, ey + 0.004, 0.006, 0.004, 0.006, WHITE, seg=6, rings=3, **kw())  # luce
            if s.get('palpebre'):
                # palpebre stanche, mezze giù
                skin.blob(sx * 0.075, 0.163, ey + 0.025, 0.05, 0.03, 0.03, ND, seg=10, rings=5, **kw())
    # sopracciglia
    bc = s.get('sopracciglia')
    if bc != 'no':
        P = r.P(tag, None, 'faccia') if bc else hair
        col = bc if bc else N
        for sx in (-1, 1):
            P.box(sx * 0.075 - 0.04, sx * 0.075 + 0.04, 0.165, 0.19, ey + 0.065, ey + 0.085, col,
                  rot=(0, sx * s.get('sopr_ang', 0.12), 0), **kw())
    # bocca
    mouth = s.get('bocca', LIP)
    if sleep and s.get('russa'):
        fix.blob(0, 0.17, hy - 0.11, 0.03, 0.02, 0.025, (0.22, 0.08, 0.08), seg=8, rings=4, **kw())
    else:
        fix.box(-0.045, 0.045, 0.165, 0.176, hy - 0.115, hy - 0.098, mouth, rot=(0, 0, 0), **kw())
        if s.get('rossetto'):
            fix.box(-0.04, 0.04, 0.168, 0.18, hy - 0.12, hy - 0.09, (0.75, 0.15, 0.18), **kw())
    if s.get('guance'):
        for sx in (-1, 1):
            fix.blob(sx * 0.115, 0.145, hy - 0.04, 0.04, 0.02, 0.028, BLUSH, seg=8, rings=4, **kw())
    if s.get('rughe'):
        for sx in (-1, 1):
            for i in range(2):
                fix.box(sx * 0.14 - 0.012, sx * 0.14 + 0.012, 0.135, 0.15, ey - 0.02 - i * 0.02, ey - 0.014 - i * 0.02,
                        (0.6, 0.42, 0.36), rot=(0, sx * 0.4, 0), **kw())
        fix.box(-0.05, 0.05, 0.172, 0.182, ey + 0.11, ey + 0.115, (0.62, 0.45, 0.38), **kw())
    if s.get('barba'):
        # barba sfatta: una guscia più scura attorno a mascella e mento
        fix.blob(0, 0.05, hy - 0.115, 0.152, 0.135, 0.085, s['barba'], seg=12, rings=6, **kw())
        fix.box(-0.06, 0.06, 0.17, 0.18, hy - 0.09, hy - 0.075, s['barba'], **kw()) if s.get('baffi') is None else None
    if s.get('baffi'):
        for sx in (-1, 1):
            fix.blob(sx * 0.04, 0.188, hy - 0.072, 0.05, 0.022, 0.02, s['baffi'], seg=8, rings=4, **kw())
    if s.get('occhiali'):
        g = (0.15, 0.12, 0.1)
        for sx in (-1, 1):
            cx = sx * 0.075
            for a in range(8):
                t0, t1 = 2 * math.pi * a / 8, 2 * math.pi * (a + 1) / 8
                p0 = (cx + 0.05 * math.cos(t0), 0.2, ey + 0.045 * math.sin(t0))
                p1 = (cx + 0.05 * math.cos(t1), 0.2, ey + 0.045 * math.sin(t1))
                fix.tube(p0, p1, 0.006, g, seg=4, **kw())
            fix.tube((sx * 0.125, 0.2, ey), (sx * 0.19, 0.0, ey + 0.01), 0.005, g, seg=4, **kw())
        fix.tube((-0.025, 0.2, ey + 0.01), (0.025, 0.2, ey + 0.01), 0.005, g, seg=4, **kw())
        if s.get('occhiali') == 'scuri':
            for sx in (-1, 1):
                fix.blob(sx * 0.075, 0.198, ey, 0.046, 0.006, 0.041, (0.12, 0.13, 0.16), seg=10, rings=4, **kw())
    hairdo(r, s, hy, tag, sleep)


def cap(P, hy, r=0.198, back=0.02, up=0.04, rz=0.17, col=N):
    P.blob(0, -back, hy + up, r, r, rz, col, seg=14, rings=8, **kw())


def hairdo(r, s, hy, tag, sleep):
    h = r.P(tag, 'capelli', 'testa')
    st = s.get('capelli')
    if st == 'corti':
        cap(h, hy)
        for sx in (-1, 1):
            h.blob(sx * 0.17, -0.02, hy + 0.0, 0.04, 0.1, 0.1, N, seg=8, rings=5, **kw())  # basette
    elif st == 'pelato':
        for sx in (-1, 1):
            h.blob(sx * 0.165, -0.06, hy + 0.0, 0.05, 0.13, 0.09, N, seg=8, rings=5, **kw())
        h.blob(0, -0.12, hy - 0.0, 0.15, 0.09, 0.1, N, seg=10, rings=5, **kw())
    elif st == 'crocchia':
        cap(h, hy, r=0.205, up=0.045, rz=0.18)
        h.blob(0, -0.17, hy + 0.1, 0.09, 0.08, 0.085, ND, seg=10, rings=6, **kw())
        for sx in (-1, 1):
            h.blob(sx * 0.17, 0.0, hy + 0.0, 0.045, 0.11, 0.12, N, seg=8, rings=5, **kw())
    elif st == 'ciuffo':
        cap(h, hy, r=0.2, up=0.05, rz=0.165)
        h.blob(0.03, 0.12, hy + 0.16, 0.07, 0.05, 0.04, N, seg=8, rings=4, **kw())
    elif st == 'spettinati':
        cap(h, hy, r=0.203, up=0.05, rz=0.175)
        rnd = r.P(tag, 'capelli', 'testa').rnd
        for i in range(9):
            a = 2 * math.pi * i / 9
            h.blob(0.13 * math.cos(a), -0.02 + 0.13 * math.sin(a), hy + 0.15, 0.05, 0.05, 0.045, ND if i % 2 else N,
                   seg=7, rings=4, **kw())
        h.blob(0.04, 0.13, hy + 0.12, 0.08, 0.04, 0.04, N, seg=8, rings=4, **kw())
    elif st == 'lunghi':
        # lisci, riga in mezzo: calotta sottile e lastre che cadono dritte fin sotto le spalle
        cap(h, hy, r=0.2, up=0.035, rz=0.18)
        h.box(-0.18, 0.18, -0.2, -0.16, hy - 0.42, hy + 0.08, N, rot=(0.08, 0, 0), **kw())
        for sx in (-1, 1):
            h.box(sx * 0.2 - 0.015, sx * 0.2 + 0.015, -0.17, 0.08, hy - 0.33, hy + 0.08, ND, **kw())
            h.box(sx * 0.165 - 0.013, sx * 0.165 + 0.013, 0.08, 0.15, hy - 0.42, hy - 0.08, N, rot=(-0.1, 0, 0), **kw())
        r.P(tag, None, 'faccia').box(-0.006, 0.006, -0.05, 0.16, hy + 0.205, hy + 0.215, (0.45, 0.3, 0.2),
                                      rot=(0.35, 0, 0), **kw())
    elif st == 'grigi':
        for sx in (-1, 1):
            h.blob(sx * 0.17, -0.04, hy + 0.0, 0.05, 0.13, 0.1, N, seg=8, rings=5, **kw())
        h.blob(0, -0.13, hy + 0.0, 0.15, 0.08, 0.11, N, seg=10, rings=5, **kw())
    # cappelli
    hat = s.get('cappello')
    if hat == 'coppola':
        b = r.P(tag, 'berretto', 'testa')
        b.blob(0, -0.01, hy + 0.13, 0.215, 0.21, 0.085, N, seg=14, rings=6, **kw())
        b.blob(0, 0.13, hy + 0.105, 0.17, 0.11, 0.025, ND, seg=12, rings=4, **kw())
        b.cyl(0, -0.01, hy + 0.08, hy + 0.12, 0.2, ND, seg=14, **kw())
        b.blob(0, -0.01, hy + 0.21, 0.02, 0.02, 0.012, ND, seg=6, rings=3, **kw())
    elif hat == 'lana':
        b = r.P(tag, 'berretto', 'testa')
        b.blob(0, -0.01, hy + 0.12, 0.21, 0.205, 0.17, N, seg=14, rings=8, **kw())
        b.cyl(0, -0.01, hy + 0.06, hy + 0.15, 0.212, NL, seg=16, **kw())
        for i in range(16):
            a = 2 * math.pi * i / 16
            b.box(-0.005, 0.005, -0.005, 0.005, hy + 0.045, hy + 0.125, ND,
                  at=Matrix.Translation((0.214 * math.cos(a), -0.01 + 0.214 * math.sin(a), 0.02)), **kw())
    elif hat == 'fazzoletto':
        f = r.P(tag, 'fazzoletto', 'testa')
        f.blob(0, -0.02, hy + 0.04, 0.215, 0.215, 0.215, N, seg=14, rings=8, **kw())
        f.blob(0, 0.0, hy - 0.1, 0.2, 0.17, 0.13, ND, seg=12, rings=6, **kw()) if False else None
        # i lembi che scendono ai lati del viso e il nodo sotto il mento
        for sx in (-1, 1):
            f.blob(sx * 0.165, 0.06, hy - 0.11, 0.045, 0.085, 0.12, N, seg=10, rings=6, **kw())
        f.blob(0, 0.12, hy - 0.2, 0.05, 0.04, 0.04, ND, seg=8, rings=4, **kw())
        for sx in (-1, 1):
            f.blob(sx * 0.035, 0.13, hy - 0.245, 0.02, 0.015, 0.05, N, seg=6, rings=4, **kw())
        # punta sulla nuca
        f.blob(0, -0.2, hy - 0.08, 0.1, 0.06, 0.13, ND, seg=10, rings=5, **kw())
        if s.get('fiori'):
            fx = r.P(tag, None, 'faccia')
            rr = fx.rnd
            for i in range(22):
                a = rr.uniform(0, 2 * math.pi); z = rr.uniform(-0.08, 0.2)
                rad = 0.218 * math.sqrt(max(0, 1 - (z / 0.215) ** 2))
                y = -0.02 + rad * math.sin(a)
                if y > 0.08 and z < 0.12:
                    continue
                c = rr.choice([(0.95, 0.85, 0.3), (0.95, 0.95, 0.9), (0.85, 0.25, 0.35)])
                fx.blob(rad * math.cos(a), y, hy + 0.04 + z, 0.018, 0.018, 0.018, c, seg=6, rings=3, **kw())
    elif hat == 'cuffia':
        # cuffia da notte: tela bianca arricciata col bordo a balze
        f = r.P(tag, 'fazzoletto', 'testa')
        f.blob(0, -0.04, hy + 0.06, 0.212, 0.215, 0.2, N, seg=14, rings=8, **kw())
        for i in range(14):
            a = 2 * math.pi * i / 14
            if math.sin(a) > 0.55:
                continue
            f.blob(0.21 * math.cos(a), -0.04 + 0.21 * math.sin(a), hy - 0.02 + 0.06 * (math.sin(a) > 0), 0.045, 0.045,
                   0.03, NL, seg=7, rings=3, **kw())
        f.blob(0, 0.13, hy + 0.15, 0.17, 0.05, 0.035, NL, seg=10, rings=4, **kw())  # la balza sulla fronte
    elif hat == 'notte':
        # berretto da notte a punta col pon pon
        b = r.P(tag, 'berretto', 'testa')
        b.blob(0, -0.01, hy + 0.08, 0.212, 0.21, 0.15, N, seg=14, rings=7, **kw())
        b.tube((0, -0.01, hy + 0.18), (0.0, -0.15, hy + 0.3), 0.08, N, seg=10, **kw())
        b.tube((0, -0.15, hy + 0.3), (0.0, -0.28, hy + 0.27), 0.05, N, seg=8, **kw())
        r.P(tag, None, 'faccia').blob(0, -0.3, hy + 0.26, 0.045, 0.045, 0.045, WHITE, seg=8, rings=5, **kw())
        r.P(tag, None, 'faccia').cyl(0, -0.01, hy + 0.04, hy + 0.09, 0.214, WHITE, seg=16, **kw())
    elif hat == 'bigodini':
        cap(h, hy, r=0.205, up=0.05, rz=0.18)
        fx = r.P(tag, None, 'faccia')
        for x, y, z in [(0, 0.09, 0.21), (-0.12, 0.07, 0.18), (0.12, 0.07, 0.18), (-0.19, -0.02, 0.1),
                        (0.19, -0.02, 0.1), (0, -0.08, 0.22)]:
            fx.cyl(x - 0.06, y, hy + z, hy + z, 0.035, (0.9, 0.45, 0.6), seg=8,
                   at=Matrix.Translation((x, y, hy + z)) @ Matrix.Rotation(math.pi / 2, 4, 'Y') @ Matrix.Translation((-x, -y, -hy - z - 0.06)),
                   **kw()) if False else fx.tube((x - 0.055, y, hy + z), (x + 0.055, y, hy + z), 0.035, (0.9, 0.45, 0.6), seg=8, **kw())


# ---------------------------------------------------------------- corpo
def legs(r, s):
    belly = s.get('pancia', 1.0)
    for sx, side in ((-1, 's'), (1, 'd')):
        tag = 'gamba-' + side
        x = sx * 0.11
        r.pivot(tag, x, 0, HIP)
        low = s.get('gambe', 'sotto')      # di che colore è la gamba sotto il ginocchio
        up = s.get('cosce', 'sotto')
        th = r.P(tag, up if up in ('sotto', 'pelle', 'maglia') else None, 'coscia')
        sh = r.P(tag, low if low in ('sotto', 'pelle', 'maglia') else None, 'stinco')
        cu = N if up in ('sotto', 'pelle', 'maglia') else up
        cl = N if low in ('sotto', 'pelle', 'maglia') else low
        th.cyl(x, 0, KNEE - 0.01, HIP + 0.04, 0.078, cu, r1=0.088, seg=10, **kw())
        th.blob(x, 0.0, KNEE, 0.074, 0.076, 0.05, cu, seg=10, rings=5, **kw())
        sh.cyl(x, 0, 0.07, KNEE, 0.062, cl, r1=0.072, seg=10, **kw())
        if s.get('risvolto'):
            sh.cyl(x, 0, 0.07, 0.11, 0.072, ND, seg=10, **kw())
        if s.get('calzini'):
            r.P(tag, None, 'stinco').cyl(x, 0, 0.07, 0.16, 0.064, s['calzini'], seg=10, **kw())
        # scarpa: suola, tomaia tonda, lacci o fibbia
        shoe = r.P(tag, None, 'stinco')
        sc = s.get('scarpe', SHOE)
        sole = s.get('suola', (0.2, 0.17, 0.14))
        shoe.box(x - 0.07, x + 0.07, -0.08, 0.17, 0.0, 0.025, sole, **kw())
        shoe.blob(x, 0.045, 0.06, 0.075, 0.13, 0.055, sc, seg=10, rings=6, **kw())
        shoe.blob(x, -0.02, 0.08, 0.068, 0.07, 0.06, sc, seg=10, rings=5, **kw())
        if s.get('lacci', True):
            for i in range(3):
                shoe.box(x - 0.035, x + 0.035, 0.03 + i * 0.03, 0.042 + i * 0.03, 0.105 - i * 0.012, 0.112 - i * 0.012,
                         s.get('lacci_col', (0.85, 0.83, 0.78)), **kw())


def gonna(r, s, top, bottom, flare, slot='sotto', col=N):
    r.pivot('gonna', 0, 0, HIP)
    g = r.P('gonna', slot, None)
    g.cyl(0, 0, bottom, top, 0.2 * s.get('pancia', 1) * flare, col, r1=0.215 * s.get('pancia', 1), seg=14, **kw())
    g.cyl(0, 0, bottom - 0.02, bottom + 0.02, 0.2 * s.get('pancia', 1) * flare + 0.006, ND, seg=14, **kw())  # orlo


def torso(r, s):
    b = s.get('pancia', 1.0)
    top = r.P(None, s.get('busto_slot', 'maglia'), 'busto')
    low = r.P(None, 'sotto', 'busto')
    # bacino (pantaloni o gonna)
    low.blob(0, 0, HIP + 0.04, 0.215 * b, 0.17 * b, 0.13, N, seg=12, rings=6, **kw())
    # busto a pera, spalle tonde
    top.blob(0, 0, HIP + 0.33, 0.25 * b, 0.19 * b, 0.375, N, seg=14, rings=8, **kw())
    top.blob(0, -0.01, HIP + 0.53, 0.25, 0.16, 0.13, N, seg=12, rings=6, **kw())
    if s.get('cintura'):
        c = r.P(None, None, 'busto')
        c.cyl(0, 0, HIP + 0.07, HIP + 0.11, 0.212 * b, s['cintura'], r1=0.214 * b, seg=14, **kw())
        c.box(-0.03, 0.03, 0.155 * b, 0.175 * b, HIP + 0.065, HIP + 0.115, (0.75, 0.65, 0.35), **kw())


def arms(r, s, sleeve='maglia', short=False, hand_col='pelle', hold=None):
    b = s.get('pancia', 1.0)
    for sx, side in ((-1, 's'), (1, 'd')):
        tag = 'braccio-' + side
        sxp = sx * 0.3 * b
        r.pivot(tag, sxp, 0, SH)
        sl = r.P(tag, sleeve if sleeve in ('maglia', 'pelle', 'sotto') else None, 'manica')
        sk = r.P(tag, 'pelle', 'mano') if hand_col == 'pelle' else r.P(tag, None, 'mano')
        hc = N if hand_col == 'pelle' else hand_col
        sc = N if sleeve in ('maglia', 'pelle', 'sotto') else sleeve
        sh_ = (sxp, 0, SH - 0.02)
        el = (sxp + sx * 0.04, 0.0, SH - 0.27)
        wr = (sxp + sx * 0.045, 0.02, SH - 0.52)
        sl.blob(sxp, 0, SH - 0.02, 0.095, 0.095, 0.09, sc, seg=10, rings=6, **kw())
        sl.tube(sh_, el, 0.075, sc, seg=10, **kw())
        sl.blob(*el, 0.073, 0.073, 0.06, sc, seg=10, rings=5, **kw())
        if short:
            sl.tube(sh_, (sxp + sx * 0.02, 0, SH - 0.17), 0.085, sc, seg=10, **kw())
            sk.tube((sxp + sx * 0.03, 0, SH - 0.17), el, 0.058, hc, seg=10, **kw())
            sk.tube(el, wr, 0.053, hc, seg=10, **kw())
            sk.blob(*el, 0.058, 0.058, 0.05, hc, seg=8, rings=4, **kw())
        else:
            sl.tube(el, wr, 0.066, sc, seg=10, **kw())
            sl.cyl(wr[0], wr[1], wr[2] - 0.005, wr[2] + 0.04, 0.07, ND if sleeve in ('maglia', 'sotto', 'pelle') else sc, seg=10, **kw())
        # mano: palmo, quattro dita in un blocco, pollice in avanti
        hz = wr[2] - 0.06
        sk.blob(wr[0], 0.02, hz, 0.045, 0.06, 0.07, hc, seg=8, rings=5, **kw())
        sk.blob(wr[0], 0.03, hz - 0.06, 0.04, 0.052, 0.045, hc, seg=8, rings=4, **kw())
        sk.blob(wr[0] - sx * 0.01, 0.075, hz + 0.0, 0.022, 0.03, 0.035, hc, seg=6, rings=4, **kw())
        if hold and side == 'd':
            hold(r, tag, wr[0], 0.03, hz - 0.06)


def collar(P, b, kind, col):
    z = HIP + 0.6
    if kind == 'tondo':
        P.cyl(0, -0.01, z - 0.04, z + 0.015, 0.1, col, r1=0.09, seg=12, **kw())
    elif kind == 'camicia':
        for sx in (-1, 1):
            P.box(sx * 0.055 - 0.05, sx * 0.055 + 0.05, 0.04, 0.12, z - 0.05, z, col, rot=(0.5, 0, sx * 0.45), **kw())


def buttons(P, n, z0, z1, y, col, x=0.0):
    for i in range(n):
        z = z0 + (z1 - z0) * i / max(1, n - 1)
        P.blob(x, y, z, 0.013, 0.008, 0.013, col, seg=6, rings=3, **kw())


def front_y(z, b=1.0):
    """quanto sporge il busto (raggio in y) all'altezza z"""
    c = HIP + 0.32
    t = (z - c) / 0.36
    return 0.19 * b * math.sqrt(max(0.0, 1 - t * t))


# ---------------------------------------------------------------- personaggi
def build(name, s):
    r = Rig(name, s.get('sc', 1.0))
    b = s.get('pancia', 1.0)
    legs(r, s)
    torso(r, s)
    arms(r, s, sleeve=s.get('manica', 'maglia'), short=s.get('maniche_corte', False),
         hand_col=s.get('mani', 'pelle'), hold=s.get('tiene'))
    if s.get('gonna'):
        gonna(r, s, *s['gonna'])
    head(r, s, hy=1.53, sleep=s.get('dorme', False))
    for f in s.get('extra', []):
        f(r, s)
    return r.make()


# dettagli dei vestiti ------------------------------------------------
def x_maglione(r, s):
    b = s.get('pancia', 1)
    P = r.P(None, 'maglia', 'busto')
    collar(P, b, 'tondo', ND)
    P.cyl(0, 0, HIP + 0.1, HIP + 0.16, 0.235 * b, ND, r1=0.24 * b, seg=14, **kw())  # elastico in fondo
    fx = r.P(None, None, 'busto')
    # rombi sul petto, il maglione fatto a mano
    for i in range(5):
        x = -0.12 + i * 0.06
        z = HIP + 0.4
        fx.box(x - 0.018, x + 0.018, front_y(z, b) - 0.005, front_y(z, b) + 0.008, z - 0.018, z + 0.018,
               (0.9, 0.88, 0.8), rot=(0, math.pi / 4, 0), **kw())


def x_giacca(r, s):
    b = s.get('pancia', 1)
    fx = r.P(None, None, 'busto')
    P = r.P(None, 'maglia', 'busto')
    shirt = s.get('camicia', (0.88, 0.86, 0.8))
    # camicia nello scollo a V e revers
    z0, z1 = HIP + 0.36, HIP + 0.58
    fx.box(-0.05, 0.05, front_y(HIP + 0.47, b) - 0.02, front_y(HIP + 0.47, b) + 0.008, z0, z1, shirt, taper=-0.6, **kw())
    if s.get('cravatta'):
        fx.box(-0.018, 0.018, front_y(HIP + 0.47, b), front_y(HIP + 0.47, b) + 0.014, z0 - 0.02, z1 - 0.03, s['cravatta'], taper=-0.4, **kw())
    for sx in (-1, 1):
        P.box(sx * 0.07 - 0.03, sx * 0.07 + 0.03, front_y(HIP + 0.46, b) - 0.01, front_y(HIP + 0.46, b) + 0.012,
              HIP + 0.34, HIP + 0.58, ND, rot=(0, -sx * 0.4, 0), **kw())
        # tasche
        z = HIP + 0.2
        P.box(sx * 0.13 - 0.05, sx * 0.13 + 0.05, front_y(z, b) - 0.01, front_y(z, b) + 0.012, z - 0.01, z + 0.012, ND, **kw())
    buttons(fx, 3, HIP + 0.32, HIP + 0.14, front_y(HIP + 0.23, b) + 0.006, (0.15, 0.12, 0.1))
    P.cyl(0, 0, HIP + 0.05, HIP + 0.14, 0.24 * b, N, r1=0.25 * b, seg=14, **kw())  # falde della giacca
    if s.get('medaglie'):
        z = HIP + 0.42
        for i, c in enumerate([(0.8, 0.15, 0.12), (0.95, 0.75, 0.2), (0.2, 0.4, 0.75)]):
            fx.box(-0.15 + i * 0.03, -0.125 + i * 0.03, front_y(z, b) - 0.004, front_y(z, b) + 0.008, z, z + 0.016, c, **kw())


def x_cardigan(r, s):
    b = s.get('pancia', 1)
    fx = r.P(None, None, 'busto')
    P = r.P(None, 'maglia', 'busto')
    blouse = s.get('camicetta', (0.92, 0.9, 0.84))
    collar(fx, b, 'camicia', blouse)
    z = HIP + 0.3
    P.box(-0.012, 0.012, front_y(z, b) - 0.01, front_y(z, b) + 0.01, HIP + 0.1, HIP + 0.52, ND, **kw())
    buttons(fx, 5, HIP + 0.5, HIP + 0.14, front_y(z, b) + 0.008, s.get('bottoni', (0.85, 0.82, 0.7)), x=0.02)
    P.cyl(0, 0, HIP + 0.1, HIP + 0.15, 0.235 * b, ND, r1=0.24 * b, seg=14, **kw())
    if s.get('spilla'):
        zz = HIP + 0.45
        fx.blob(-0.1, front_y(zz, b) + 0.005, zz, 0.02, 0.01, 0.02, (0.8, 0.7, 0.3), seg=8, rings=4, **kw())


def x_maglietta(r, s):
    b = s.get('pancia', 1)
    P = r.P(None, 'maglia', 'busto')
    collar(P, b, 'tondo', ND)
    fx = r.P(None, None, 'busto')
    # una stella stampata sul petto (niente marchi)
    z = HIP + 0.38
    y = front_y(z, b) + 0.004
    for i in range(5):
        a = math.pi / 2 + 2 * math.pi * i / 5
        fx.box(-0.012, 0.012, y - 0.003, y + 0.004, 0, 0.05, (0.95, 0.9, 0.3),
               at=Matrix.Translation((0, 0, z)) @ Matrix.Rotation(a - math.pi / 2, 4, 'Y'), **kw())


def x_tuta(r, s):
    b = s.get('pancia', 1)
    P = r.P(None, 'maglia', 'busto')
    fx = r.P(None, None, 'busto')
    # cerniera, tasca sul petto, toppe, macchie d'olio, ginocchiere
    z = HIP + 0.32
    fx.box(-0.008, 0.008, front_y(z, b) - 0.01, front_y(z, b) + 0.008, HIP + 0.05, HIP + 0.56, (0.7, 0.7, 0.72), **kw())
    zz = HIP + 0.43
    P.box(0.05, 0.15, front_y(zz, b) - 0.01, front_y(zz, b) + 0.012, zz - 0.05, zz + 0.03, ND, **kw())
    fx.box(0.06, 0.1, front_y(zz, b) + 0.008, front_y(zz, b) + 0.016, zz + 0.0, zz + 0.07, (0.85, 0.75, 0.2), **kw())  # matita
    collar(P, b, 'camicia', ND)
    rr = fx.rnd
    for i in range(6):
        zz = rr.uniform(HIP + 0.1, HIP + 0.5); x = rr.uniform(-0.17, 0.17)
        fx.blob(x, front_y(zz, b) + 0.002, zz, rr.uniform(0.015, 0.035), 0.006, rr.uniform(0.01, 0.025), (0.12, 0.11, 0.1), seg=7, rings=3, **kw())
    for sx, side in ((-1, 's'), (1, 'd')):
        r.P('gamba-' + side, None, 'coscia').blob(sx * 0.11, 0.075, KNEE + 0.03, 0.06, 0.02, 0.06, (0.2, 0.2, 0.22), seg=8, rings=4, **kw())


def x_bomber(r, s):
    b = s.get('pancia', 1)
    P = r.P(None, 'maglia', 'busto')
    fx = r.P(None, None, 'busto')
    P.cyl(0, 0, HIP + 0.1, HIP + 0.17, 0.235 * b, ND, r1=0.235 * b, seg=14, **kw())  # elastico
    P.cyl(0, -0.01, HIP + 0.55, HIP + 0.62, 0.11, ND, r1=0.1, seg=12, **kw())         # collo
    z = HIP + 0.3
    fx.box(-0.007, 0.007, front_y(z, b) - 0.01, front_y(z, b) + 0.008, HIP + 0.12, HIP + 0.58, (0.75, 0.72, 0.6), **kw())
    fx.box(0.13, 0.17, front_y(HIP + 0.45, b) - 0.006, front_y(HIP + 0.45, b) + 0.008, HIP + 0.45, HIP + 0.47, (0.9, 0.5, 0.15), **kw())
    # zaino sulle spalle
    z = r.P(None, None, 'zaino')
    zc = s.get('zaino', (0.25, 0.35, 0.25))
    z.box(-0.16, 0.16, -0.36, -0.17, HIP + 0.18, HIP + 0.56, zc, **kw())
    z.blob(0, -0.36, HIP + 0.3, 0.13, 0.04, 0.1, zc, seg=8, rings=4, **kw())
    z.box(-0.16, 0.16, -0.36, -0.17, HIP + 0.5, HIP + 0.57, tuple(c * 0.75 for c in zc), **kw())
    for sx in (-1, 1):
        z.box(sx * 0.12 - 0.022, sx * 0.12 + 0.022, -0.17, front_y(HIP + 0.45, b) + 0.01, HIP + 0.52, HIP + 0.56, (0.12, 0.12, 0.12), **kw())
        z.box(sx * 0.12 - 0.022, sx * 0.12 + 0.022, front_y(HIP + 0.4, b) - 0.01, front_y(HIP + 0.4, b) + 0.012, HIP + 0.26, HIP + 0.54, (0.12, 0.12, 0.12), **kw())


def x_cappotto(r, s):
    b = s.get('pancia', 1)
    fx = r.P(None, None, 'busto')
    P = r.P(None, 'maglia', 'busto')
    z = HIP + 0.3
    buttons(fx, 4, HIP + 0.5, HIP + 0.12, front_y(z, b) + 0.008, (0.15, 0.12, 0.1), x=0.05)
    collar(P, b, 'camicia', ND)
    P.cyl(0, 0, HIP + 0.1, HIP + 0.14, 0.24 * b, (0.4, 0.4, 0.4), r1=0.245 * b, seg=14, **kw())  # cintura del cappotto


def x_grembiule(r, s):
    """Filipp: grembiule bianco unto sopra la maglia scura, col laccio al collo e le chiazze"""
    b = s.get('pancia', 1)
    fx = r.P(None, None, 'grembiule')
    APRON = (0.82, 0.8, 0.72)
    GREASE = (0.45, 0.33, 0.18)
    SAUCE = (0.55, 0.16, 0.08)
    # il grembiule segue la pancia: tre fasce
    for z0, z1 in ((HIP - 0.24, HIP + 0.08), (HIP + 0.08, HIP + 0.3), (HIP + 0.3, HIP + 0.52)):
        zc = (z0 + z1) / 2
        y = max(front_y(zc, b), 0.15) + 0.01
        w = 0.2 if zc > HIP + 0.3 else 0.22
        fx.box(-w, w, y - 0.012, y + 0.004, z0, z1, APRON, **kw())
    fx.box(-0.11, 0.11, front_y(HIP + 0.55, b) - 0.01, front_y(HIP + 0.55, b) + 0.004, HIP + 0.52, HIP + 0.58, APRON, **kw())
    for sx in (-1, 1):
        fx.tube((sx * 0.1, front_y(HIP + 0.56, b), HIP + 0.58), (sx * 0.06, 0.0, HIP + 0.67), 0.008, APRON, seg=4, **kw())
        fx.tube((sx * 0.21, 0.12, HIP + 0.15), (sx * 0.24, -0.05, HIP + 0.15), 0.008, APRON, seg=4, **kw())
    # chiazze storte fatte di gocce schiacciate (niente pois)
    rr = fx.rnd
    blobs = [(-0.07, 0.33, 0.07, 0.03, GREASE), (-0.02, 0.29, 0.03, 0.06, GREASE), (0.1, 0.1, 0.05, 0.02, GREASE),
             (0.12, 0.04, 0.02, 0.045, GREASE), (0.02, -0.1, 0.09, 0.03, GREASE), (-0.1, -0.17, 0.035, 0.02, SAUCE),
             (-0.085, -0.21, 0.012, 0.035, SAUCE), (0.11, 0.43, 0.03, 0.015, SAUCE), (-0.03, 0.47, 0.045, 0.016, GREASE),
             (0.05, -0.04, 0.02, 0.02, SAUCE), (-0.15, 0.02, 0.04, 0.025, GREASE)]
    for x, dz, w, h, c in blobs:
        zc = HIP + dz
        y = max(front_y(zc, b), 0.15) + 0.0055
        if zc > HIP + 0.52:
            y = front_y(HIP + 0.55, b) + 0.005
        for j in range(3):
            fx.blob(x + rr.uniform(-w, w) * 0.5, y, zc + rr.uniform(-h, h) * 0.5, w * rr.uniform(0.5, 0.9), 0.003,
                    h * rr.uniform(0.5, 0.9), tuple(v * rr.uniform(0.85, 1.05) for v in c), seg=7, rings=3, **kw())
    # due ditate nere sui fianchi
    for sx in (-1, 1):
        fx.blob(sx * 0.16, front_y(HIP - 0.02, b) + 0.02, HIP - 0.02, 0.04, 0.003, 0.06, (0.2, 0.15, 0.1), seg=7, rings=3, **kw())
    # maniche unte
    for sx, side in ((-1, 's'), (1, 'd')):
        m = r.P('braccio-' + side, None, 'macchie')
        m.blob(sx * 0.34, 0.06, SH - 0.38, 0.04, 0.03, 0.06, (0.08, 0.07, 0.06), seg=7, rings=3, **kw())


def hold_wrench(r, tag, x, y, z):
    P = r.P(tag, None, 'attrezzo')
    M = (0.55, 0.56, 0.6)
    P.box(x - 0.012, x + 0.012, y - 0.01, y + 0.01, z - 0.26, z + 0.04, M, **kw())
    P.blob(x, y, z - 0.28, 0.035, 0.012, 0.03, M, seg=8, rings=4, **kw())
    P.box(x - 0.012, x + 0.012, y - 0.013, y + 0.013, z - 0.31, z - 0.28, (0.2, 0.2, 0.22), **kw())


def hold_sporta(r, tag, x, y, z):
    """la borsa della spesa a rete, con la pagnotta e un'anguria"""
    P = r.P(tag, None, 'sporta')
    net = (0.75, 0.55, 0.2)
    P.blob(x + 0.04, y, z - 0.22, 0.12, 0.1, 0.13, (0.2, 0.42, 0.2), seg=10, rings=6, **kw())  # anguria
    P.blob(x - 0.02, y + 0.02, z - 0.12, 0.1, 0.05, 0.045, (0.78, 0.55, 0.28), seg=8, rings=4, **kw())  # pagnotta
    for i in range(6):
        a = 2 * math.pi * i / 6
        P.tube((x, y, z), (x + 0.04 + 0.13 * math.cos(a), y + 0.11 * math.sin(a), z - 0.2), 0.005, net, seg=4, **kw())
    for zz in (z - 0.17, z - 0.27):
        for i in range(8):
            a0, a1 = 2 * math.pi * i / 8, 2 * math.pi * (i + 1) / 8
            P.tube((x + 0.04 + 0.13 * math.cos(a0), y + 0.11 * math.sin(a0), zz), (x + 0.04 + 0.13 * math.cos(a1), y + 0.11 * math.sin(a1), zz),
                   0.005, net, seg=4, **kw())


SPECS = {
    'uomo': dict(capelli='corti', sopr_ang=0.1, cintura=(0.15, 0.1, 0.08), extra=[x_maglione]),
    'donna': dict(capelli='crocchia', rossetto=True, guance=True, sopracciglia=None, sopr_ang=0.2,
                  gonna=(HIP + 0.1, KNEE - 0.04, 1.25), gambe='pelle', cosce='pelle', scarpe=(0.35, 0.12, 0.1),
                  lacci=False, extra=[x_cardigan]),
    'nonna': dict(cappello='fazzoletto', capelli=None, guance=True, rughe=True, pancia=1.12, sopr_ang=0.25,
                  gonna=(HIP + 0.12, 0.2, 1.3), gambe=(0.5, 0.36, 0.28), cosce=(0.5, 0.36, 0.28), scarpe=(0.2, 0.15, 0.12),
                  lacci=False, sopracciglia=(0.75, 0.74, 0.72), extra=[x_cardigan], spilla=True),
    'nonno': dict(cappello='coppola', capelli='grigi', baffi=(0.88, 0.87, 0.84), rughe=True, pancia=1.18,
                  palpebre=True, naso=1.15, sopracciglia=(0.85, 0.84, 0.8), medaglie=True, cintura=None,
                  extra=[x_giacca]),
    'bimbo': dict(sc=0.62, capelli='ciuffo', guance=True, maniche_corte=True, gambe='pelle', calzini=(0.95, 0.95, 0.92),
                  scarpe=(0.9, 0.9, 0.88), suola=(0.75, 0.2, 0.15), extra=[x_maglietta], naso=0.9),
    'operaio': dict(capelli='corti', cappello='lana', barba=(0.45, 0.36, 0.3), sopr_ang=0.05, busto_slot='maglia',
                    cosce='maglia', gambe='maglia', manica='maglia', mani=(0.3, 0.28, 0.25), tiene=hold_wrench,
                    scarpe=(0.25, 0.18, 0.1), extra=[x_tuta], palpebre=True),
    'studente': dict(capelli='spettinati', occhiali=True, scarpe=(0.85, 0.85, 0.82), suola=(0.9, 0.9, 0.88),
                     lacci_col=(0.2, 0.2, 0.25), extra=[x_bomber], risvolto=True),
    'fazzoletto': dict(cappello='fazzoletto', fiori=True, capelli=None, guance=True, pancia=1.06, rughe=False,
                       gonna=(HIP + 0.1, 0.3, 1.2), gambe=(0.42, 0.3, 0.24), cosce=(0.42, 0.3, 0.24), lacci=False,
                       scarpe=(0.15, 0.12, 0.1), sopracciglia=(0.3, 0.2, 0.15), tiene=hold_sporta, extra=[x_cappotto]),
}
ROTONOV = dict(capelli='lunghi', barba=(0.5, 0.36, 0.3), baffi=(0.08, 0.06, 0.05), sopracciglia=(0.25, 0.17, 0.1),
               mani=(0.12, 0.1, 0.09), extra=[x_grembiule], cintura=None, palpebre=True, naso=1.05)


def x_felpa(r, s):
    """felpa col cappuccio: tasca a marsupio davanti, laccetti, cappuccio afflosciato dietro il collo"""
    b = s.get('pancia', 1)
    P = r.P(None, 'maglia', 'busto')
    fx = r.P(None, None, 'busto')
    z = HIP + 0.17
    P.box(-0.13, 0.13, front_y(z, b) - 0.012, front_y(z, b) + 0.014, z - 0.08, z + 0.07, ND, taper=0.2, **kw())
    P.cyl(0, 0, HIP + 0.08, HIP + 0.14, 0.235 * b, ND, r1=0.235 * b, seg=14, **kw())  # elastico in fondo
    P.blob(0, -0.13, HIP + 0.6, 0.17, 0.1, 0.1, ND, seg=10, rings=6, **kw())  # cappuccio dietro
    P.blob(0, -0.01, HIP + 0.62, 0.13, 0.13, 0.05, N, seg=12, rings=5, **kw())  # collo
    for sx in (-1, 1):
        fx.tube((sx * 0.045, front_y(HIP + 0.55, b) + 0.01, HIP + 0.6), (sx * 0.05, front_y(HIP + 0.42, b) + 0.012, HIP + 0.42),
                0.006, (0.9, 0.9, 0.88), seg=4, **kw())
        fx.blob(sx * 0.05, front_y(HIP + 0.42, b) + 0.014, HIP + 0.41, 0.01, 0.01, 0.014, (0.8, 0.8, 0.8), seg=5, rings=3, **kw())


FRANCISCU = dict(capelli='lunghi', occhiali='scuri', pancia=0.9, sopracciglia=(0.3, 0.2, 0.12), naso=0.95,
                 risvolto=True, scarpe=(0.12, 0.11, 0.1), extra=[x_felpa], cintura=None, guance=False)


SLEEP = {
    'nonna': dict(SPECS['nonna'], cappello='cuffia', dorme=True),
    'nonno': dict(SPECS['nonno'], cappello='notte', dorme=True, russa=True),
    'ubriaco': dict(SPECS['uomo'], naso_rosso=True, barba=(0.5, 0.4, 0.34), dorme=True, russa=True),
}


def run_franciscu(folder):
    import logging
    logging.disable(logging.INFO)
    builtins.fk_new()
    build('franciscu-conturv', FRANCISCU)
    fk.lay_out()
    return fk.export_all(folder, 'franciscu-conturv')


def run(folder):
    import os, logging
    logging.disable(logging.INFO)
    builtins.fk_new()
    x = 0.0
    for v, s in SPECS.items():
        r = build('persona-' + v, s); r['riga_x'] = x; x += 0.9
    # Filipp Rotonov ora ha il suo script: blender/filipp-rotonov/filipp.py (ROTONOV qui sotto resta per confronto)
    for v, s in SLEEP.items():
        rg = Rig('persona-testa-' + v + '-dorme')
        head(rg, s, sleep=True)
        rr = rg.make(); rr['riga_x'] = x; x += 0.6
    fk.lay_out()
    return fk.export_all(folder, 'persona')
