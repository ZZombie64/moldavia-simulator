# Dettagli delle giacche (revers, cappuccio, tasche, colletto, polsini, cerniera): pezzi lisci appoggiati sulla
# giacca, coi suoi pesi, poi uniti alla giacca stessa (il gioco mostra e tinge i pezzi per nome).
import bpy, bmesh, math
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from guscio import copy_part, paint, set_material, join
import attrezzi


def _tree(o):
    return BVHTree.FromPolygons([o.matrix_world @ v.co for v in o.data.vertices], [tuple(p.vertices) for p in o.data.polygons])


def _new(name, bm, base, color, mat):
    """oggetto nuovo con la geometria di bm, pesi presi dalla giacca `base`, un colore solo (o color(c, n))"""
    o = copy_part(base.name, name, lambda c, n, vs: False)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    bm.to_mesh(o.data); bm.free()
    attrezzi.surface_weights(o, [base.name])
    paint(o, color if callable(color) else (lambda c, n: color))
    set_material(o, mat)
    return o


def patch(base, name, ray, h, color, mat, nu=10, nv=12, lift=0.002):
    """toppa solida sulla giacca: ray(u, v) -> (origine, direzione) del raggio che la trova; h(u, v) = spessore"""
    tree = _tree(base)
    top, bot = [], []
    for j in range(nv + 1):
        rt, rb = [], []
        for i in range(nu + 1):
            u, v = i / nu, j / nv
            o, d = ray(u, v)
            hit, nor, _, _ = tree.ray_cast(Vector(o), Vector(d))
            if hit is None:
                hit, nor, _, _ = tree.find_nearest(Vector(o) + Vector(d) * 0.5)
            if nor.dot(Vector(d)) > 0: nor = -nor
            rb.append(hit + nor * lift)
            rt.append(hit + nor * (lift + max(0.0015, h(u, v))))
        top.append(rt); bot.append(rb)
    bm = bmesh.new()
    T = [[bm.verts.new(p) for p in r] for r in top]
    B = [[bm.verts.new(p) for p in r] for r in bot]
    for j in range(nv):
        for i in range(nu):
            bm.faces.new((T[j][i], T[j][i + 1], T[j + 1][i + 1], T[j + 1][i]))
            bm.faces.new((B[j][i], B[j + 1][i], B[j + 1][i + 1], B[j][i + 1]))
    ring = [(0, i) for i in range(nu)] + [(j, nu) for j in range(nv)] + [(nv, i) for i in range(nu, 0, -1)] + [(j, 0) for j in range(nv, 0, -1)]
    for k in range(len(ring)):
        (a, b), (c, d) = ring[k], ring[(k + 1) % len(ring)]
        bm.faces.new((T[a][b], B[a][b], B[c][d], T[c][d]))
    return _new(name, bm, base, color, mat)


def front(x, z): return ((x, -0.7, z), (0, 1, 0))
def back(x, z): return ((x, 0.7, z), (0, -1, 0))


def _chains(base, pred):
    """bordi aperti della giacca scelti da pred(a, b) (punti), messi in fila"""
    me = base.data
    count = {}
    for p in me.polygons:
        for e in p.edge_keys: count[e] = count.get(e, 0) + 1
    nb = {}
    for (a, b), n in count.items():
        if n != 1: continue
        pa, pb = me.vertices[a].co, me.vertices[b].co
        if not pred(pa, pb): continue
        nb.setdefault(a, []).append(b); nb.setdefault(b, []).append(a)
    seen, out = set(), []
    for s in nb:
        if s in seen: continue
        ends = [v for v in nb if len(nb[v]) == 1]
        # parte da un capo se la fila è aperta
        comp, stack = set(), [s]
        while stack:
            v = stack.pop()
            if v in comp: continue
            comp.add(v); stack += nb[v]
        start = next((v for v in comp if len(nb[v]) == 1), s)
        chain, prev, cur = [start], None, start
        while True:
            nxt = [w for w in nb[cur] if w != prev and w not in chain]
            if not nxt: break
            prev, cur = cur, nxt[0]; chain.append(cur)
        closed = len(chain) > 2 and chain[0] in nb[chain[-1]]
        seen |= comp
        out.append(([me.vertices[i].co.copy() for i in chain], closed))
    return out


def rim(base, name, pred, r, color, mat, sides=8, out=0.6, min_len=3):
    """tubo liscio lungo i bordi aperti scelti (colletto, polsini, orlo, cerniera)"""
    tree = _tree(base)
    bm = bmesh.new()
    for pts, closed in _chains(base, pred):
        if len(pts) < min_len: continue
        for _ in range(3):   # lisciato: niente scalini dei bordi
            pts = [pts[0]] + [(pts[k - 1] + 2 * pts[k] + pts[k + 1]) / 4 for k in range(1, len(pts) - 1)] + [pts[-1]] if not closed else \
                  [(pts[k - 1] + 2 * pts[k] + pts[(k + 1) % len(pts)]) / 4 for k in range(len(pts))]
        rings = []
        n = len(pts)
        for k, p in enumerate(pts):
            t = (pts[(k + 1) % n] - pts[k - 1]) if closed else (pts[min(k + 1, n - 1)] - pts[max(k - 1, 0)])
            t.normalize()
            _, nor, _, _ = tree.find_nearest(p)
            nor = (nor - t * nor.dot(t)).normalized()
            b = t.cross(nor)
            c = p + nor * r * out
            rings.append([bm.verts.new(c + (nor * math.cos(a) + b * math.sin(a)) * r) for a in (2 * math.pi * s / sides for s in range(sides))])
        for k in range(n if closed else n - 1):
            A, B = rings[k], rings[(k + 1) % n]
            for s in range(sides):
                bm.faces.new((A[s], A[(s + 1) % sides], B[(s + 1) % sides], B[s]))
        if not closed:
            for R in (rings[0], rings[-1]): bm.faces.new(R)
    return _new(name, bm, base, color, mat)


def ball(base, name, at, radii, color, mat):
    """pallina schiacciata (bottone, cursore della cerniera) appoggiata sulla giacca"""
    bm = bmesh.new()
    r = bmesh.ops.create_uvsphere(bm, u_segments=10, v_segments=6, radius=1.0)
    for v in r['verts']:
        v.co = Vector((v.co.x * radii[0], v.co.y * radii[1], v.co.z * radii[2])) + Vector(at)
    return _new(name, bm, base, color, mat)


def merge(base, parts):
    """i dettagli dentro la giacca: un pezzo solo, lo stesso nome"""
    name = base.name
    return join([base] + [p for p in parts if p and len(p.data.vertices)], name)
