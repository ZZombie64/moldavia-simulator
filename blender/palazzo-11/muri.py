# Gli attrezzi del palazzo 11: un muro è un foglio solo, triangolato attorno a finestre, chiazze di vernice, colature e
# umido (delaunay_2d_cdt), col colore scritto nei triangoli. Così la vernice non è uno strato appoggiato al cemento e da
# nessuna distanza i due si litigano. Coordinate di una facciata: t lungo il muro (come in building.ts: x del mondo per
# sud e nord, z per est e ovest), v in su, `out` metri fuori dal filo del muro.
import math, random
import bpy, bmesh
from mathutils import Vector, geometry, noise
import fredkit as fk

HX, HZ = 30.0, 6.0  # mezzo palazzo: 60 × 12
FH = 2.8


def place(side, t, v, out):
    """punto della facciata in Blender: davanti (+x) è il cortile, a sud"""
    if side == 's':
        X, Z = t, HZ + out
    elif side == 'n':
        X, Z = t, -HZ - out
    elif side == 'e':
        X, Z = HX + out, t
    else:
        X, Z = -HX - out, t
    return Vector((Z, X, v))


def noise2(u, v, k=0.0):
    return noise.noise(Vector((u, v, k * 7.31 + 0.5)))


def mix(a, b, k):
    return tuple(x + (y - x) * k for x, y in zip(a, b))


def mul(c, k):
    return tuple(x * k for x in c) if isinstance(k, (int, float)) else tuple(x * y for x, y in zip(c, k))


def rect(t0, t1, v0, v1):
    return [(t0, v0), (t1, v0), (t1, v1), (t0, v1)]


def inside(poly, x, y):
    hit = False
    j = len(poly) - 1
    for i in range(len(poly)):
        (xi, yi), (xj, yj) = poly[i], poly[j]
        if (yi > y) != (yj > y) and x < (xj - xi) * (y - yi) / (yj - yi) + xi:
            hit = not hit
        j = i
    return hit


def bbox(poly):
    xs, ys = [p[0] for p in poly], [p[1] for p in poly]
    return min(xs), max(xs), min(ys), max(ys)


def meets(a, b):
    return a[0] < b[1] and a[1] > b[0] and a[2] < b[3] and a[3] > b[2]


class Layer:
    """una macchia di colore: `color` è un colore o una funzione (t, v) → colore; con mul=True scurisce quello che c'è sotto"""

    def __init__(self, poly, color, mul=False):
        self.poly, self.color, self.mul, self.box = poly, color, mul, bbox(poly)

    def at(self, t, v):
        return self.color(t, v) if callable(self.color) else self.color


class Mesh:
    """triangoli con un colore per angolo; i punti in comune si fondono (stesso posto e stessa faccia piana)"""

    def __init__(self):
        self.verts, self.index, self.faces, self.cols = [], {}, [], []

    def vert(self, p):
        key = (round(p[0], 4), round(p[1], 4), round(p[2], 4))
        i = self.index.get(key)
        if i is None:
            i = self.index[key] = len(self.verts)
            self.verts.append(tuple(p))
        return i

    def tri(self, a, b, c, col, toward=None):
        """col: un colore o tre; toward: da che parte guarda (la faccia si gira da sola)"""
        a, b, c = Vector(a), Vector(b), Vector(c)
        cols = list(col) if isinstance(col[0], (tuple, list)) else [col] * 3
        n = (b - a).cross(c - a)
        if n.length < 1e-9:
            return
        if toward is not None and n.dot(Vector(toward)) < 0:
            b, c, cols = c, b, [cols[0], cols[2], cols[1]]
        ids = (self.vert(a), self.vert(b), self.vert(c))
        if len(set(ids)) < 3:
            return
        self.faces.append(ids)
        self.cols.append(cols)

    def quad(self, a, b, c, d, col, toward=None):
        cs = list(col) if isinstance(col[0], (tuple, list)) else [col] * 4
        self.tri(a, b, c, (cs[0], cs[1], cs[2]), toward)
        self.tri(a, c, d, (cs[0], cs[2], cs[3]), toward)

    def make(self, name, parent, collection):
        me = bpy.data.meshes.new(name)
        me.from_pydata(self.verts, [], self.faces)
        attr = me.color_attributes.new('Col', 'FLOAT_COLOR', 'CORNER')
        for poly, cols in zip(me.polygons, self.cols):
            for li, c in zip(poly.loop_indices, cols):
                attr.data[li].color = tuple(fk.s2l(max(0.0, min(1.0, x))) for x in c) + (1,)
            poly.use_smooth = False
        me.color_attributes.active_color = attr
        ob = bpy.data.objects.new(name, me)
        collection.objects.link(ob)
        ob.parent = parent
        return ob


def sheet(M, side, base, layers, holes, out, extra=(), to=None, toward=None):
    """
    Un foglio di muro. base: il contorno (convesso); layers: dal fondo in su, l'ultimo che copre un triangolo gli dà il
    colore; holes: contorni bucati; out: quanto sporge (numero o funzione); extra: punti in più per le sfumature.
    `to`: da (t, v) al punto in Blender, se non è una facciata.
    """
    bb = bbox(base)
    layers = [l for l in layers if meets(l.box, bb)]
    holes = [h for h in holes if meets(bbox(h), bb)]
    co, faces = [], []
    for poly in [base] + [l.poly for l in layers] + holes:
        s = len(co)
        co += [Vector(p) for p in poly]
        faces.append(list(range(s, len(co))))
    vs, _, tris, *_ = geometry.delaunay_2d_cdt(co, [], faces, 0, 1e-3, False)

    def look(p):
        """cosa si vede in un triangolo: lo strato in cima e quelli che lo scuriscono; None: buco"""
        cx, cy = sum(q.x for q in p) / 3, sum(q.y for q in p) / 3
        if not inside(base, cx, cy) or any(inside(h, cx, cy) for h in holes):
            return None
        top, muls = None, []
        for i, l in enumerate(layers):
            if l.box[0] <= cx <= l.box[1] and l.box[2] <= cy <= l.box[3] and inside(l.poly, cx, cy):
                if l.mul:
                    muls.append(i)
                else:
                    top, muls = i, []  # dipinto sopra lo sporco: torna pulito
        if top is None or layers[top].color is None:  # color None: il foglio manca e si vede quello che c'è sotto
            return None
        return (top, *muls)

    # i contorni nascosti sotto altri strati non servono: si fondono i triangoli uguali e si tiene solo il disegno che si vede
    bm = bmesh.new()
    bv = [bm.verts.new((v.x, v.y, 0)) for v in vs]
    kinds = {}
    for tr in tris:
        what = look([vs[i] for i in tr])
        if what is None:
            continue
        try:
            f = bm.faces.new([bv[i] for i in tr])
        except ValueError:
            continue
        f.material_index = kinds.setdefault(what, len(kinds))
    bm.normal_update()
    for f in bm.faces:
        if f.normal.z < 0:
            f.normal_flip()
    bmesh.ops.dissolve_limit(bm, angle_limit=0.02, use_dissolve_boundaries=False, verts=bm.verts, edges=bm.edges, delimit={'MATERIAL'})
    used = [v for v in bm.verts if v.link_faces]
    bm.verts.index_update()
    at = {v.index: i for i, v in enumerate(used)}
    co = [Vector((v.co.x, v.co.y)) for v in used]
    edges = [(at[e.verts[0].index], at[e.verts[1].index]) for e in bm.edges if e.link_faces]
    bm.free()
    co += [Vector(p) for p in extra if not any(inside(h, *p) for h in holes)]
    vs, _, tris, *_ = geometry.delaunay_2d_cdt(co, edges, [], 0, 1e-3, False)

    o = out if callable(out) else (lambda t, v: out)
    pos = to or (lambda t, v: place(side, t, v, o(t, v)))
    if toward is None:
        toward = {'s': (1, 0, 0), 'n': (-1, 0, 0), 'e': (0, 1, 0), 'w': (0, -1, 0)}[side]
    for tr in tris:
        p = [vs[i] for i in tr]
        what = look(p)
        if what is None:
            continue
        cols = []
        for q in p:
            c = layers[what[0]].at(q.x, q.y)
            for m in what[1:]:
                c = mul(c, layers[m].at(q.x, q.y))
            cols.append(c)
        M.tri(*[pos(q.x, q.y) for q in p], cols, toward)


# ---------------------------------------------------------------- forme storte
def blob(rnd, t, v, rt, rv, n=8, rough=0.3):
    """una chiazza"""
    a0 = rnd.uniform(0, 6.28)
    out = []
    for i in range(n):
        a = a0 + 2 * math.pi * i / n
        k = 1 + rnd.uniform(-rough, rough)
        out.append((t + math.cos(a) * rt * k, v + math.sin(a) * rv * k))
    return out


def streak(rnd, t, top, length, w):
    """una colatura: larga in alto, storta, a punta in basso"""
    b = rnd.uniform(-0.05, 0.05)
    return [(t - w / 2, top), (t - w * 0.2 + b, top - length), (t + w * 0.15 + b, top - length * 0.97), (t + w / 2, top)]


def steps(rnd, a, b, v, depth, w=(0.26, 0.5), up=True, miss=0.0):
    """
    il bordo di una mano di rullo: strisciate una accanto all'altra, ognuna arrivata dove arrivava il braccio. Rende i
    punti del bordo da a a b, attorno a v (up: le strisciate finiscono sopra v, se no sotto)
    """
    out, t = [], a
    while t < b - 0.05:
        e = min(b, t + rnd.uniform(*w))
        if b - e < 0.12:
            e = b
        d = rnd.uniform(*depth) if rnd.random() >= miss else 0.0
        d = d if up else -d
        out += [(t, v + d + rnd.uniform(-0.03, 0.03)), (e, v + d + rnd.uniform(-0.03, 0.03))]
        t = e
    return out


def ragged(rnd, t0, t1, v0, v1, j=0.07, step=0.7):
    """un rettangolo dai bordi mossi"""
    out = []
    for (ax, ay), (bx, by) in (((t0, v0), (t1, v0)), ((t1, v0), (t1, v1)), ((t1, v1), (t0, v1)), ((t0, v1), (t0, v0))):
        n = max(1, round(math.hypot(bx - ax, by - ay) / step))
        for i in range(n):
            k = i / n
            out.append((ax + (bx - ax) * k + rnd.uniform(-j, j), ay + (by - ay) * k + rnd.uniform(-j, j)))
    return out
