# La carrozzeria della berlina della banda, i paraurti di serie e sportivi, la ruggine (Phil, 23 dicembre): stessa forma e
# stesse misure di prima (SEDAN, AXLE), ma lamiera curva, giunture scavate, vetri e cromature veri.
# Senza finestra: blender -b blender/berlina/berlina.blend --python blender/berlina/carrozzeria.py -- <cartella blender>
# L'abitacolo, il vano motore, le lancette e i vetri che scendono restano quelli del file; tutto ciò che nasce qui ha la
# proprietà «gen» e a ogni giro si rifà. Coordinate del gioco: x avanti, y su, z a destra (in Blender x, -z, y).
import math
import os
import random
import sys

import bmesh
import bpy
from mathutils import Matrix, Vector
from mathutils.geometry import tessellate_polygon

TAU = math.tau
HW, END = 0.805, 2.03  # mezza larghezza, dove finisce la lamiera davanti e dietro
FA, RA, AR = 1.385, -1.035, 0.40  # assi e raggio dell'arco (minigonne e paraurti arrivano a ±0,395 dal mozzo)
HUB = 0.33
GH = 0.712  # il fuori della serra

# ---------------------------------------------------------------- colori: nome -> (strato, colore)
PAL = {
    'vernice': ('colore', (0.8, 0.8, 0.8)),
    'vernice2': ('colore', (0.7, 0.7, 0.7)),
    'dentro': ('clay', (0.13, 0.12, 0.11)),
    'fessura': ('clay', (0.035, 0.033, 0.03)),
    'nero': ('clay', (0.05, 0.05, 0.05)),
    'gomma': ('clay', (0.085, 0.085, 0.085)),
    'cromo': ('clay', (0.8, 0.81, 0.8)),
    'metallo': ('clay', (0.42, 0.42, 0.4)),
    'faro': ('clay', (0.8, 0.82, 0.78)),
    'specchio': ('clay', (0.5, 0.53, 0.53)),
    'arancio': ('clay', (0.93, 0.45, 0.08)),
    'rosso': ('clay', (0.5, 0.04, 0.035)),
    'bianco': ('clay', (0.86, 0.86, 0.82)),
    'acceso': ('luce', (1.0, 0.95, 0.75)),
    'stop': ('luce', (1.0, 0.12, 0.07)),
    'vetro': ('vetro', (0.6, 0.7, 0.75)),
    'ruggine1': ('piatto', (0.6, 0.41, 0.27)),
    'ruggine2': ('piatto', (0.47, 0.26, 0.14)),
    'ruggine3': ('piatto', (0.29, 0.15, 0.09)),
    'altra': ('clay', (0.46, 0.13, 0.12)),
}
NAMES = list(PAL)


def B(p):
    return Vector((p[0], -p[2], p[1]))


def mats(me):
    for n in NAMES:
        me.materials.append(bpy.data.materials.get('gen_' + n) or bpy.data.materials.new('gen_' + n))


class M:
    """Una mesh in costruzione, in coordinate del gioco: ogni forma è chiusa e ha il suo colore."""

    def __init__(self):
        self.bm = bmesh.new()

    def add(self, verts, faces, mat, closed=True):
        vs = [self.bm.verts.new(B(v)) for v in verts]
        fs = []
        for f in faces:
            if len(set(f)) < 3:
                continue
            fc = self.bm.faces.new([vs[i] for i in f])
            fc.material_index = NAMES.index(mat)
            fs.append(fc)
        if closed:
            bmesh.ops.recalc_face_normals(self.bm, faces=fs)
        return fs

    def box(self, x0, x1, y0, y1, z0, z1, mat, q=0.0):
        """scatola; q smussa gli spigoli"""
        c = ((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)
        h = [abs(x1 - x0) / 2, abs(y1 - y0) / 2, abs(z1 - z0) / 2]
        return self.obox(c, h, mat, q=q)

    def obox(self, c, h, mat, q=0.0, rz=0.0, rx=0.0, ry=0.0):
        """scatola girata attorno al centro (angoli del gioco)"""
        q = min(q, min(h) * 0.9)
        pts = []
        for sx in (-1, 1):
            for sy in (-1, 1):
                for sz in (-1, 1):
                    if q:
                        pts += [(sx * (h[0] - q), sy * (h[1] - q), sz * h[2]), (sx * (h[0] - q), sy * h[1], sz * (h[2] - q)), (sx * h[0], sy * (h[1] - q), sz * (h[2] - q))]
                    else:
                        pts.append((sx * h[0], sy * h[1], sz * h[2]))
        R = Matrix.Rotation(rz, 3, 'Z') @ Matrix.Rotation(ry, 3, 'Y') @ Matrix.Rotation(rx, 3, 'X')
        return self.hull([Vector(c) + R @ Vector(p) for p in pts], mat)

    def hull(self, pts, mat):
        t = bmesh.new()
        vs = [t.verts.new(p) for p in pts]
        r = bmesh.ops.convex_hull(t, input=vs)
        bmesh.ops.dissolve_limit(t, angle_limit=0.01, verts=t.verts, edges=t.edges)
        t.verts.index_update()
        out = self.add([tuple(v.co) for v in t.verts], [[v.index for v in f.verts] for f in t.faces], mat)
        t.free()
        return out

    def loft(self, rings, mat, closed=False):
        """anelli con lo stesso numero di punti, tappati alle estremità (o richiusi ad anello)"""
        n = len(rings[0])
        verts = [p for r in rings for p in r]
        faces = []
        k = len(rings)
        for i in range(k if closed else k - 1):
            a, b = i * n, ((i + 1) % k) * n
            faces += [(a + j, a + (j + 1) % n, b + (j + 1) % n, b + j) for j in range(n)]
        if not closed:
            faces += [tuple(range(n))[::-1], tuple(range((k - 1) * n, k * n))]
        return self.add(verts, faces, mat)

    def prism(self, poly, f0, f1, mat):
        """un contorno (u, v) fra due piani: f0 e f1 portano (u, v) nello spazio"""
        return self.loft([[f0(*p) for p in poly], [f1(*p) for p in poly]], mat)

    def tube(self, pts, r, mat, seg=8, closed=False):
        """tondo lungo una linea di punti; r un numero o uno per punto"""
        P = [Vector(p) for p in pts]
        n = len(P)
        rr = r if isinstance(r, (list, tuple)) else [r] * n
        rings, up = [], None
        for i, p in enumerate(P):
            a = P[i - 1] if (i or closed) else p
            b = P[(i + 1) % n] if (i < n - 1 or closed) else p
            d = (b - a).normalized()
            if up is None:
                up = d.orthogonal().normalized()
            u = (up - d * up.dot(d)).normalized()
            up = u
            v = d.cross(u)
            rings.append([p + (u * math.cos(TAU * j / seg) + v * math.sin(TAU * j / seg)) * rr[i] for j in range(seg)])
        return self.loft(rings, mat, closed)

    def lathe(self, c, prof, mat, axis='x', seg=20, sz=1.0):
        """solido di rotazione: prof = [(lungo l'asse, raggio)…]; sz allarga in z"""
        rings = []
        for a, r in prof:
            ring = []
            for j in range(seg):
                t = TAU * j / seg
                u, v = max(r, 1e-4) * math.sin(t), max(r, 1e-4) * math.cos(t) * sz
                ring.append((c[0] + a, c[1] + u, c[2] + v) if axis == 'x' else (c[0] + u, c[1] + a, c[2] + v) if axis == 'y' else (c[0] + v, c[1] + u, c[2] + a))
            rings.append(ring)
        return self.loft(rings, mat)

    def sweep(self, path, prof, mat):
        """un profilo (in fuori, su) portato lungo un percorso in pianta: path = [(x, z, nx, nz)…]"""
        rings = []
        for i, (x, z, nx, nz) in enumerate(path):
            rings.append([(x + nx * o, y, z + nz * o) for o, y in prof])
        return self.loft(rings, mat)

    def frame(self, poly, f, w, h0, h1, mat):
        """cornice lungo un contorno: larga w verso l'interno, da quota h0 a h1; f(u, v, h) porta nello spazio"""
        inn = offset(poly, w)
        q = min(w, abs(h1 - h0)) * 0.3
        a, b = offset(poly, q), offset(poly, w - q)
        n = len(poly)
        loops = [[f(*p, h0) for p in poly], [f(*p, h1 - q) for p in poly], [f(*p, h1) for p in a], [f(*p, h1) for p in b], [f(*p, h1 - q) for p in inn], [f(*p, h0) for p in inn]]
        return self.loft([[lp[i] for lp in loops] for i in range(n)], mat, closed=True)

    def obj(self, name='tmp'):
        me = bpy.data.meshes.new(name)
        self.bm.to_mesh(me)
        self.bm.free()
        mats(me)
        o = bpy.data.objects.new(name, me)
        bpy.context.scene.collection.objects.link(o)
        return o


# ---------------------------------------------------------------- attrezzi
def rpoly(pts, r, n=5):
    """contorno con gli angoli tondi; r un numero o uno per punto"""
    out = []
    k = len(pts)
    for i in range(k):
        p, a, b = Vector(pts[i]), Vector(pts[i - 1]), Vector(pts[(i + 1) % k])
        rr = r[i] if isinstance(r, (list, tuple)) else r
        u, v = (a - p).normalized(), (b - p).normalized()
        ang = u.angle(v)
        d = rr / math.tan(ang / 2)
        c = p + (u + v).normalized() * (rr / math.sin(ang / 2))
        s, e = p + u * d - c, p + v * d - c
        t = s.angle_signed(e)
        for j in range(n + 1):
            out.append(tuple(c + Matrix.Rotation(-t * j / n, 2) @ s))
    return out


def rect(u0, u1, v0, v1, r=0.0, n=5):
    p = [(u0, v0), (u1, v0), (u1, v1), (u0, v1)]
    return rpoly(p, r, n) if r else p


def offset(poly, d):
    """contorno stretto verso l'interno di d"""
    area = sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(poly, poly[1:] + poly[:1]))
    s = 1 if area > 0 else -1
    out = []
    n = len(poly)
    for i in range(n):
        p, a, b = Vector(poly[i]), Vector(poly[i - 1]), Vector(poly[(i + 1) % n])
        u, v = (p - a).normalized(), (b - p).normalized()
        n1, n2 = Vector((-u.y, u.x)) * s, Vector((-v.y, v.x)) * s
        out.append(tuple(p + (n1 + n2) * (d / max(0.4, 1 + n1.dot(n2)))))
    return out


def boolean(o, cut, op='DIFFERENCE', keep=False):
    m = o.modifiers.new('b', 'BOOLEAN')
    m.object, m.operation, m.solver = cut, op, 'EXACT'
    m.use_self = True
    m.material_mode = 'INDEX'
    apply(o)
    if not keep:
        bpy.data.objects.remove(cut, do_unlink=True)
    return o


def apply(o):
    dg = bpy.context.evaluated_depsgraph_get()
    dg.update()
    me = bpy.data.meshes.new_from_object(o.evaluated_get(dg), preserve_all_data_layers=True, depsgraph=dg)
    o.modifiers.clear()
    old = o.data
    o.data = me
    bpy.data.meshes.remove(old)


def smooth(a, b, x):
    t = max(0.0, min(1.0, (x - a) / (b - a)))
    return t * t * (3 - 2 * t)


GEN = []


def finish(o, parent, sharp=32, names=None):
    """normali morbide con gli spigoli vivi, colori ai vertici, un oggetto per strato coi nomi che legge il gioco"""
    me = o.data
    bm = bmesh.new()
    bm.from_mesh(me)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=2e-5)
    bmesh.ops.dissolve_degenerate(bm, edges=bm.edges, dist=2e-5)
    for f in bm.faces:
        f.smooth = True
    for e in bm.edges:
        e.smooth = not (len(e.link_faces) != 2 or e.calc_face_angle(0) > math.radians(sharp) or e.link_faces[0].material_index != e.link_faces[1].material_index and e.calc_face_angle(0) > 0.2)
    bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 4], quad_method='BEAUTY', ngon_method='BEAUTY')
    bm.to_mesh(me)
    bm.free()
    w = o.modifiers.new('n', 'WEIGHTED_NORMAL')
    w.keep_sharp, w.weight = True, 60
    apply(o)
    me = o.data
    nor = [tuple(c.vector) for c in me.corner_normals]
    groups = {}
    for p in me.polygons:
        groups.setdefault(PAL[NAMES[p.material_index]][0], []).append(p)
    out = []
    for layer, polys in groups.items():
        idx, verts, faces, cn, cols = {}, [], [], [], []
        for p in polys:
            f = []
            name = NAMES[p.material_index]
            base = PAL[name][1]
            for li in p.loop_indices:
                vi = me.loops[li].vertex_index
                if vi not in idx:
                    idx[vi] = len(verts)
                    verts.append(me.vertices[vi].co.copy())
                f.append(idx[vi])
                n = nor[li]
                cn.append(n)
                k = 1.0
                y = me.vertices[vi].co.z
                if name == 'cromo':  # il cielo sopra, la strada sotto: da lontano sembra che rifletta
                    k = 0.5 + 0.52 * smooth(-0.55, 0.75, n[2])
                elif name in ('vernice', 'vernice2'):
                    k = 0.8 + 0.2 * smooth(0.2, 0.42, y)
                cols.append([min(1, c * k) for c in base])
            faces.append(f)
        nm = bpy.data.meshes.new('g')
        nm.from_pydata(verts, [], faces)
        for p in nm.polygons:
            p.use_smooth = True
        nm.normals_split_custom_set(cn)
        a = nm.color_attributes.new('Col', 'FLOAT_COLOR', 'CORNER')
        for i, c in enumerate(cols):
            a.data[i].color = (*[x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c], 1)
        nm.color_attributes.active_color = a
        label = (names or {}).get(layer) or {'colore': 'colore_carrozzeria', 'clay': 'lamiera', 'luce': 'luce_x', 'vetro': 'vetro_fisso', 'piatto': 'piatto_x'}[layer]
        n = bpy.data.objects.new(label, nm)
        place(n, parent)
        out.append(n)
    bpy.data.objects.remove(o, do_unlink=True)
    return out


def place(o, parent):
    (parent.users_collection[0] if parent.users_collection else bpy.context.scene.collection).objects.link(o)
    o.parent = parent
    bpy.context.view_layer.update()
    o.matrix_parent_inverse = parent.matrix_world.inverted()
    o['gen'] = 1


def pivot(name, parent, at=(0, 0, 0)):
    e = bpy.data.objects.new(name, None)
    e.empty_display_size = 0.1
    parent.users_collection[0].objects.link(e)
    e.parent = parent
    e.location = B(at)
    e['gen'] = 1
    bpy.context.view_layer.update()
    return e


# ---------------------------------------------------------------- la forma della lamiera
#   mezza sezione (y, z): dal fondo alla spalla al mezzo del cofano
HALF = [(0.222, 0.0), (0.222, 0.62), (0.226, 0.72), (0.24, 0.768), (0.27, 0.788), (0.35, 0.797), (0.5, 0.804), (0.62, 0.8055), (0.698, 0.8065), (0.707, 0.8065), (0.719, 0.7985),
        (0.78, 0.794), (0.822, 0.786), (0.845, 0.773), (0.8605, 0.752), (0.868, 0.724), (0.873, 0.6), (0.878, 0.35), (0.88, 0.0)]


def half(x):
    e = END - abs(x)
    d = 0.034 * (1 - smooth(-0.004, 0.05, e)) ** 1.0 + 0.012 * smooth(1.2, END, abs(x)) ** 2
    t = 0.036 * (1 - smooth(-0.004, 0.055, e)) + (0.012 * smooth(0.8, END, x) if x > 0 else 0.004 * smooth(1.3, END, -x))
    out = []
    for y, z in HALF:
        k = smooth(0.62, 0.86, y)
        zz = z - d * min(1, z / 0.5)
        out.append((y - t * k, zz))
    return out


def ring(x):
    h = half(x)
    return [(x, y, z) for y, z in h] + [(x, y, -z) for y, z in h[-2:0:-1]]


def ytop(x, z):
    """quanto è alta la lamiera sopra, a distanza z dal mezzo"""
    h = [p for p in half(x) if p[0] > 0.8][::-1]
    z = abs(z)
    for (y0, z0), (y1, z1) in zip(h, h[1:]):
        if z <= z1:
            return y0 + (y1 - y0) * (z - z0) / (z1 - z0 or 1)
    return h[-1][0]


def zside(x, y):
    """quanto è largo il fianco a quell'altezza"""
    h = half(x)
    for (y0, z0), (y1, z1) in zip(h[1:], h[2:]):
        if y0 <= y <= y1:
            return z0 + (z1 - z0) * (y - y0) / (y1 - y0 or 1)
    return h[4][1]


STATIONS = sorted({s * x for s in (-1, 1) for x in (0.0, 0.6, 1.2, 1.5, 1.75, 1.9, 1.965, 1.985, 2.0, 2.012, 2.022, 2.028, 2.03)})

SLOPE_A = (0.6 / 0.54, 0.842)  # il parabrezza: x = 0,842 − (y − 0,86)·k
SLOPE_C = (0.35 / 0.54, -1.318)


def xa(y):
    return SLOPE_A[1] - (y - 0.86) * SLOPE_A[0]


def xc(y):
    return SLOPE_C[1] + (y - 0.86) * SLOPE_C[0]


ENGINE = (0.908, 1.972)  # l'apertura del cofano
TRUNK = (-1.974, -1.328)  # e quella del baule
OPEN = 0.722
WIN_F = rpoly([(0.735, 0.902), (0.262, 1.345), (-0.226, 1.345), (-0.226, 0.902)], [0.02, 0.05, 0.03, 0.02])
WIN_R = rpoly([(-0.314, 0.902), (-0.314, 1.345), (-0.885, 1.345), (-1.165, 0.902)], [0.02, 0.03, 0.06, 0.02])


def slant(front):
    """piano del parabrezza o del lunotto: (z, quota lungo il vetro, in fuori) -> spazio"""
    y0, y1 = 0.86, 1.42
    a, b = (Vector((xa(y0), y0, 0)), Vector((xa(y1), y1, 0))) if front else (Vector((xc(y0), y0, 0)), Vector((xc(y1), y1, 0)))
    u = (b - a).normalized()
    n = Vector((u.y, -u.x, 0)) * (1 if front else -1)
    return (lambda z, t, h: tuple(a + u * t + n * h + Vector((0, 0, z)))), (b - a).length


def corpo(root):
    m = M()
    m.loft([ring(x) for x in STATIONS], 'vernice')
    o = m.obj()
    # i vuoti: abitacolo, motore, baule (il fondo è quello del file)
    c = M()
    c.box(-1.29, 0.8, 0.1, 0.83, -0.765, 0.765, 'dentro')
    top = rpoly([(-1.262, -0.69), (0.792, -0.69), (0.792, 0.69), (-1.262, 0.69)], 0.06)
    c.prism(top, lambda x, z: (x, 0.82, z), lambda x, z: (x, 1.0, z), 'dentro')
    c.box(0.842, 1.985, 0.1, 0.812, -0.75, 0.75, 'dentro')
    c.box(ENGINE[0], ENGINE[1], 0.8, 1.0, -OPEN, OPEN, 'dentro')
    c.box(-1.985, -1.32, 0.1, 0.812, -0.75, 0.75, 'dentro')
    c.box(TRUNK[0], TRUNK[1], 0.8, 1.0, -OPEN, OPEN, 'dentro')
    boolean(o, c.obj())
    # gli archi delle ruote
    c = M()
    for a in (FA, RA):
        for s in (-1, 1):
            arc = [(a + AR * math.cos(math.pi * i / 28), HUB + AR * math.sin(math.pi * i / 28)) for i in range(29)]
            poly = [(a + AR, 0.1)] + arc + [(a - AR, 0.1)]
            c.prism(poly, lambda x, y: (x, y, s * 0.5), lambda x, y: (x, y, s * 0.95), 'dentro')
    boolean(o, c.obj())
    # incassi di fari, calandra, fanali e targa
    c = M()
    for s in (-1, 1):
        c.prism(rect(s * 0.337, s * 0.75, 0.607, 0.775, 0.012, 3) if s > 0 else rect(-0.75, -0.337, 0.607, 0.775, 0.012, 3), lambda z, y: (2.004, y, z), lambda z, y: (2.1, y, z), 'nero')
        c.prism(rect(*sorted((s * 0.41, s * 0.752)), 0.607, 0.775, 0.012, 3), lambda z, y: (-2.004, y, z), lambda z, y: (-2.1, y, z), 'nero')
    c.prism(rect(-0.305, 0.305, 0.592, 0.788, 0.012, 3), lambda z, y: (1.999, y, z), lambda z, y: (2.1, y, z), 'nero')
    c.prism(rect(-0.27, 0.27, 0.565, 0.715, 0.02, 3), lambda z, y: (-2.018, y, z), lambda z, y: (-2.1, y, z), 'vernice2')
    for i in range(7):  # le feritoie sotto il muso
        z = (i - 3) * 0.13
        c.prism(rect(z - 0.05, z + 0.05, 0.268, 0.29, 0.008, 3), lambda z, y: (2.0, y, z), lambda z, y: (2.1, y, z), 'nero')
    boolean(o, c.obj())
    # le giunture: portiere, sportellino della benzina
    c = M()
    g, dp = 0.0035, 0.012
    for s in (-1, 1):
        def cut(poly):
            """un solco lungo una linea (x, y) nel fianco, profondo dp"""
            for (x0, y0), (x1, y1) in zip(poly, poly[1:]):
                d = Vector((x1 - x0, y1 - y0)).normalized()
                n = Vector((-d.y, d.x)) * g
                a, b = Vector((x0, y0)) - d * g, Vector((x1, y1)) + d * g
                q = [a + n, b + n, b - n, a - n]
                dep = lambda x, y: (x, y, s * (zside(x, max(0.23, min(0.86, y))) - dp))
                c.prism([tuple(p) for p in q], dep, lambda x, y: (x, y, s * 0.9), 'fessura')
        cut([(0.796, 0.29), (0.796, 0.84)])
        cut([(-0.27, 0.29), (-0.27, 0.84)])
        cut([(-0.61, 0.29), (0.796, 0.29)])
        cut([(-0.955, 0.735), (-0.955, 0.84)])
        # sopra la spalla la fessura gira verso i vetri
        for x in (0.796, -0.27, -0.955):
            c.box(x - g, x + g, 0.8, 0.9, s * 0.715, s * 0.775, 'fessura')
    tank = [(-1.67 + 0.062 * math.cos(TAU * i / 24), 0.735 + 0.062 * math.sin(TAU * i / 24)) for i in range(24)]
    c.loft([[(x, y, -h) for x, y in p] for i in range(24) for p in [[tank[i], offset(tank, 0.005)[i]]] for h in ()] or [[(tank[i][0], tank[i][1], -0.783), (tank[i][0], tank[i][1], -0.9), (*offset(tank, 0.006)[i], -0.9), (*offset(tank, 0.006)[i], -0.783)] for i in range(24)], 'fessura', closed=True)
    boolean(o, c.obj())
    shell = o.copy()
    shell.data = o.data.copy()
    bpy.context.scene.collection.objects.link(shell)

    # ---- quello che ci sta attaccato
    m = M()
    for a in (FA, RA):  # il bordo degli archi, rigirato in fuori
        for s in (-1, 1):
            path = [(a + AR, 0.236)] + [(a + AR * math.cos(math.pi * i / 28), HUB + AR * math.sin(math.pi * i / 28)) for i in range(29)] + [(a - AR, 0.236)]
            rings = []
            for x, y in path:
                d = Vector((x - a, max(0, y - HUB)))
                d = d.normalized() if y > HUB else Vector((1 if x > a else -1, 0))
                z0 = zside(x, y)
                z1 = lambda k: zside(x + d.x * k, min(0.84, y + d.y * k))
                prof = [(-0.006, -0.04), (-0.006, 0.006), (0.002, 0.011), (0.016, 0.0105), (0.034, 0.002), (0.034, -0.012)]
                rings.append([(x + d.x * k, y + d.y * k, s * ((z1(max(k, 0)) if k > 0 else z0) + h)) for k, h in prof])
            m.loft(rings, 'vernice')
    for s in (-1, 1):
        # sottoporta di gomma, modanatura cromata col filo nero
        m.loft([[(x, y, s * (zside(0, y) + o_)) for y, o_ in ((0.215, -0.03), (0.222, 0.004), (0.25, 0.009), (0.278, 0.007), (0.283, -0.004))] for x in (-0.628, 0.978)], 'gomma')
        for x0, x1 in ((1.69, 1.95), (-0.735, 1.08), (-1.945, -1.345)):
            xs = [x0, x0 + 0.02] + [x0 + (x1 - x0) * k / 4 for k in (1, 2, 3)] + [x1 - 0.02, x1]
            for mat, hh, out in (('cromo', 0.0125, 0.0075), ('gomma', 0.0055, 0.0095)):
                rings = []
                for i, x in enumerate(xs):
                    k = 0.35 if i in (0, len(xs) - 1) else 1
                    z = zside(x, 0.64)
                    rings.append([(x, 0.64 + a_ * hh * k, s * (z + b_ * out)) for a_, b_ in ((-1, -0.6), (-1, 0.5), (-0.6, 1), (0.6, 1), (1, 0.5), (1, -0.6))])
                m.loft(rings, mat)
        # maniglie: la conca, la leva, il bottone
        for x in (-0.12, -0.815):
            z = zside(x, 0.775)
            m.prism(rect(x - 0.07, x + 0.07, 0.755, 0.798, 0.014, 4), lambda u, v: (u, v, s * (z - 0.004)), lambda u, v: (u, v, s * (z + 0.0035)), 'cromo')
            m.prism(rect(x - 0.062, x + 0.062, 0.761, 0.792, 0.011, 4), lambda u, v: (u, v, s * (z + 0.002)), lambda u, v: (u, v, s * (z + 0.0045)), 'nero')
            m.box(x - 0.06, x + 0.04, 0.773, 0.791, s * (z + 0.002), s * (z + 0.0175), 'cromo', 0.005)
            m.lathe((x + 0.052, 0.777, s * z), [(0, 0.008), (s * 0.009, 0.008), (s * 0.011, 0.005)], 'cromo', 'z', 10)
        # freccia laterale
        z = zside(1.02, 0.735)
        m.box(0.99, 1.045, 0.722, 0.746, s * (z - 0.004), s * (z + 0.008), 'cromo', 0.004)
        m.box(0.995, 1.04, 0.7265, 0.7415, s * z, s * (z + 0.013), 'arancio', 0.005)
        # cromatura sulla cintura, sotto i vetri
        m.tube([(-1.27, 0.8745, s * 0.717), (0.80, 0.8745, s * 0.717)], 0.0055, 'cromo', 6)
    # sportellino della benzina: la serratura
    m.lathe((-1.70, 0.735, -zside(-1.7, 0.735)), [(0.002, 0.008), (-0.006, 0.008), (-0.007, 0.005)], 'cromo', 'z', 10)
    # antenna sul parafango
    m.lathe((0.99, 0.85, 0.745), [(0, 0.017), (0.012, 0.014), (0.022, 0.006)], 'cromo', 'y', 10)
    m.tube([(0.99, 0.86, 0.745), (0.96, 1.05, 0.752), (0.93, 1.2, 0.757)], [0.0035, 0.0028, 0.002], 'cromo', 5)
    m.lathe((0.93, 1.2, 0.757), [(-0.003, 0.002), (0, 0.0045), (0.004, 0.002)], 'cromo', 'y', 6)
    # la griglia dell'aria sotto il parabrezza e gli spruzzini
    m.box(0.842, 0.9, 0.84, 0.8795, -0.66, 0.66, 'nero', 0.004)
    for i in range(30):
        z = -0.62 + i * 1.24 / 29
        if abs(z) > 0.05:
            m.obox((0.871, 0.881, z), (0.022, 0.0028, 0.006), 'gomma', rx=0.5)

    muso(m)
    coda(m)
    o2 = m.obj()
    join(o, o2)
    finish(o, root)
    return shell


def join(a, b):
    bm = bmesh.new()
    bm.from_mesh(a.data)
    bm.from_mesh(b.data)
    bm.to_mesh(a.data)
    bm.free()
    bpy.data.objects.remove(b, do_unlink=True)


def muso(m):
    FX = END
    face = lambda z, y, h: (FX + h, y, z)
    for s in (-1, 1):
        r = rect(*sorted((s * 0.329, s * 0.757)), 0.599, 0.783, 0.016, 4)
        m.frame(r, face, 0.013, -0.02, 0.012, 'cromo')
        for z in (0.44, 0.64):
            c = (FX, 0.69, s * z)
            m.lathe(c, [(-0.022, 0.082), (0.004, 0.082), (0.014, 0.079), (0.017, 0.074), (0.012, 0.069), (0.0, 0.066), (-0.022, 0.066)], 'cromo', seg=28)
            m.lathe(c, [(-0.02, 0.068), (0.004, 0.0675), (0.012, 0.055), (0.018, 0.035), (0.0205, 0.0)], 'faro', seg=28)
            for i in range(-3, 4):  # le righe del vetro
                h = math.sqrt(max(0, 0.055 ** 2 - (i * 0.016) ** 2))
                x = lambda q: FX + 0.0212 - 0.0155 * ((q * q + (i * 0.016) ** 2) / 0.055 ** 2) ** 1.3
                m.tube([(x(q) - 0.0006, 0.69 + q, c[2] + i * 0.016) for q in (-h, -h / 2, 0, h / 2, h)], 0.0016, 'specchio', 4)
        # frecce arancio con la cornice
        z0, z1 = sorted((s * 0.555, s * 0.725))
        m.prism(rect(z0, z1, 0.513, 0.577, 0.012, 3), lambda z, y: face(z, y, -0.01), lambda z, y: face(z, y, 0.011), 'cromo')
        m.prism(rect(z0 + 0.008, z1 - 0.008, 0.521, 0.569, 0.009, 3), lambda z, y: face(z, y, 0), lambda z, y: face(z, y, 0.019), 'arancio')
        for i in range(1, 6):
            m.box(FX + 0.0185, FX + 0.0205, 0.524, 0.566, z0 + 0.17 * i / 6 - 0.002, z0 + 0.17 * i / 6 + 0.002, 'arancio')
    m.frame(rect(-0.315, 0.315, 0.583, 0.797, 0.016, 4), face, 0.014, -0.02, 0.016, 'cromo')
    for i in range(8):
        y = 0.611 + i * 0.0225
        m.box(FX - 0.016, FX + 0.006, y - 0.004, y + 0.004, -0.303, 0.303, 'cromo', 0.0025)
    for z in (-0.2, -0.1, 0.1, 0.2):
        m.box(FX - 0.02, FX + 0.002, 0.597, 0.783, z - 0.003, z + 0.003, 'metallo')
    # lo stemma senza nome: uno scudo con la sbarra rossa
    sh = [(0, 0.638), (0.03, 0.665), (0.04, 0.70), (0.036, 0.738), (-0.036, 0.738), (-0.04, 0.70), (-0.03, 0.665)]
    m.prism(sh, lambda z, y: face(z, y, 0), lambda z, y: face(z, y, 0.013), 'cromo')
    m.prism([(z * 0.78, 0.692 + (y - 0.692) * 0.8) for z, y in sh], lambda z, y: face(z, y, 0.01), lambda z, y: face(z, y, 0.0155), 'nero')
    m.prism([(-0.024, 0.675), (0.004, 0.66), (0.026, 0.71), (0.004, 0.726)], lambda z, y: face(z, y, 0.012), lambda z, y: face(z, y, 0.0175), 'rosso')
    targa(m, 1, FX, 0.352)


def targa(m, s, x, y):
    """targa bianca bordata, niente scritte (decisione vecchia), coi due bulloni"""
    a = lambda h: (lambda z, v: (x + s * h, v, z))
    m.prism(rect(-0.25, 0.25, y - 0.06, y + 0.06, 0.012, 3), a(-0.004), a(0.007), 'nero')
    m.prism(rect(-0.241, 0.241, y - 0.051, y + 0.051, 0.008, 3), a(0), a(0.0095), 'bianco')
    for z in (-0.17, 0.17):
        m.lathe((x, y + 0.034, z), [(s * 0.008, 0.007), (s * 0.0125, 0.007), (s * 0.014, 0.003)], 'metallo', seg=6)


def coda(m):
    RX = -END
    face = lambda z, y, h: (RX - h, y, z)
    for s in (-1, 1):
        m.frame(rect(*sorted((s * 0.402, s * 0.759)), 0.599, 0.783, 0.016, 4), face, 0.013, -0.02, 0.012, 'cromo')
        for z0, z1, y0, y1, mat in ((0.505, 0.746, 0.677, 0.77, 'rosso'), (0.505, 0.746, 0.612, 0.669, 'arancio'), (0.416, 0.497, 0.612, 0.77, 'bianco')):
            a, b = sorted((s * z0, s * z1))
            m.prism(rect(a, b, y0, y1, 0.009, 3), lambda z, y: face(z, y, -0.022), lambda z, y: face(z, y, 0.004), mat)
            n = max(3, round((z1 - z0) / 0.024))
            for i in range(n):  # il vetro a costolette
                z = a + 0.008 + (b - a - 0.016) * (i + 0.5) / n
                w = (b - a - 0.016) / n * 0.42
                m.hull([face(z + p, y, h) for y in (y0 + 0.007, y1 - 0.007) for p, h in ((-w, 0.003), (w, 0.003), (0, 0.0085))], mat)
        # catarifrangente
        z = s * 0.63
        m.box(RX - 0.008, RX + 0.004, 0.527, 0.563, z - 0.055, z + 0.055, 'cromo', 0.004)
        m.box(RX - 0.0115, RX, 0.532, 0.558, z - 0.049, z + 0.049, 'rosso', 0.003)
    targa(m, -1, RX + 0.012, 0.632)
    for z in (-0.13, 0.13):
        m.box(RX - 0.02, RX + 0.014, 0.706, 0.722, z - 0.035, z + 0.035, 'cromo', 0.005)
    # una cifra cromata in fondo a destra: la cilindrata, nessuna marca
    seg = {'1': 'bc', '5': 'afgcd', '0': 'abcdef'}
    for i, ch in enumerate('1500'):
        z0 = 0.315 - i * 0.0 + 0.0
        z = 0.375 - (3 - i) * 0.021
        y, w, h, t = 0.755, 0.0065, 0.013, 0.0022
        for q in seg[ch]:
            cz, cy, hz, hy = {'a': (0, h, w, t), 'g': (0, 0, w, t), 'd': (0, -h, w, t), 'b': (w, h / 2, t, h / 2 + t), 'c': (w, -h / 2, t, h / 2 + t), 'f': (-w, h / 2, t, h / 2 + t), 'e': (-w, -h / 2, t, h / 2 + t)}[q]
            m.box(RX - 0.004, RX + 0.004, y + cy - hy, y + cy + hy, z + cz - hz, z + cz + hz, 'cromo')


def panel(m, x0, x1, add, mat='vernice', nx=14, nz=20, th=0.02):
    """un coperchio che segue la lamiera, coi bordi tondi; add(x, z) lo alza"""
    z1 = OPEN - 0.005
    x0, x1 = x0 + 0.005, x1 - 0.005
    e = 0.006
    xs = [x0, x0 + e * 0.4, x0 + e] + [x0 + e + (x1 - x0 - 2 * e) * i / nx for i in range(1, nx)] + [x1 - e, x1 - e * 0.4, x1]
    zs = [-z1, -z1 + e * 0.4, -z1 + e] + [-z1 + e + (2 * z1 - 2 * e) * i / nz for i in range(1, nz)] + [z1 - e, z1 - e * 0.4, z1]
    dip = lambda i, n: (0.005, 0.0015, 0)[min(i, n - 1 - i)] if min(i, n - 1 - i) < 3 else 0
    n, k = len(xs), len(zs)
    top = [(x, ytop(x, z) + add(x, z) - max(dip(i, n), dip(j, k)), z) for i, x in enumerate(xs) for j, z in enumerate(zs)]
    V = top + [(x, y - th, z) for x, y, z in top]
    F = [(i * k + j, i * k + j + 1, (i + 1) * k + j + 1, (i + 1) * k + j) for i in range(n - 1) for j in range(k - 1)]
    G = [tuple(a + n * k for a in f[::-1]) for f in F]
    edge = [i * k for i in range(n)] + [(n - 1) * k + j for j in range(1, k)] + [i * k + k - 1 for i in range(n - 2, -1, -1)] + [j for j in range(k - 2, 0, -1)]
    S = [(a, b, b + n * k, a + n * k) for a, b in zip(edge, edge[1:] + edge[:1])]
    m.add(V, F + G + S, mat)


def cofano(root, dents):
    piv = pivot('pezzo_cofano', root, (0.84, 0.87, 0))
    up = lambda x, z: 0.008 * smooth(0.33, 0.27, abs(z)) * smooth(0.9, 1.05, x) * smooth(2.0, 1.9, x) + 0.004 * math.exp(-((abs(z) - 0.33) / 0.014) ** 2)
    m = M()
    # le file di punti seguono le due nervature
    panel(m, *ENGINE, up, nx=14, nz=60)
    # rinforzo sotto e filo cromato sul bordo davanti
    for z in (-0.5, 0.5):
        m.box(1.0, 1.9, 0.822, 0.85, z - 0.03, z + 0.03, 'dentro')
    for x in (1.0, 1.42, 1.86):
        m.box(x - 0.03, x + 0.03, 0.822, 0.848, -0.52, 0.52, 'dentro')
    m.tube([(1.958, ytop(1.958, z) - 0.001, z) for z in [-0.7 + 1.4 * i / 16 for i in range(17)]], 0.0055, 'cromo', 6)
    for z in (-0.25, 0.25):  # gli spruzzini
        m.lathe((0.96, 0.874, z), [(0, 0.011), (0.012, 0.009), (0.015, 0.004)], 'nero', 'y', 8)
    o = m.obj()
    c = o.copy()
    c.data = o.data.copy()
    bpy.context.scene.collection.objects.link(c)
    finish(o, piv, 40, {'clay': 'cofano'})
    return piv, c


def baule(root):
    piv = pivot('pezzo_baule', root, (-1.3, 0.86, 0))
    m = M()
    up = lambda x, z: 0.004 * smooth(0.62, 0.57, abs(z)) * smooth(-1.9, -1.86, x) * smooth(-1.36, -1.41, x)
    panel(m, *TRUNK, up, nx=16, nz=44)
    for z in (-0.5, 0.5):
        m.box(-1.9, -1.4, 0.83, 0.855, z - 0.03, z + 0.03, 'dentro')
    m.tube([(-1.962, ytop(-1.962, z) - 0.001, z) for z in [-0.7 + 1.4 * i / 16 for i in range(17)]], 0.0055, 'cromo', 6)
    # serratura: la placca e il bottone, girati sul bordo
    m.box(-1.968, -1.93, 0.846, 0.8835, -0.05, 0.05, 'cromo', 0.006)
    m.lathe((-1.968, 0.864, 0), [(0.002, 0.013), (-0.005, 0.013), (-0.007, 0.009)], 'cromo', seg=14)
    m.box(-1.9765, -1.97, 0.859, 0.869, -0.002, 0.002, 'nero')
    o = m.obj()
    c = o.copy()
    c.data = o.data.copy()
    bpy.context.scene.collection.objects.link(c)
    finish(o, piv, 40, {'clay': 'baule'})
    return piv, c


def serra(root):
    """montanti, tetto, vetri fissi, cornici cromate, specchietti"""
    def plan(y, ins, wide):
        x0, x1 = xc(min(y, 1.40)) + ins, xa(min(y, 1.40)) - ins
        return [(x, y, z) for x, z in rpoly([(x0, -wide), (x1, -wide), (x1, wide), (x0, wide)], 0.055, 5)]
    m = M()
    levels = [(0.862, 0, GH), (1.10, 0, GH), (1.352, 0, GH), (1.374, 0.004, GH - 0.004), (1.39, 0.013, GH - 0.014), (1.402, 0.028, GH - 0.032), (1.4095, 0.05, GH - 0.06), (1.4145, 0.11, GH - 0.14), (1.4175, 0.2, GH - 0.28), (1.419, 0.33, GH - 0.45)]
    m.loft([plan(*lv) for lv in levels], 'vernice')
    o = m.obj()
    c = M()
    inn = [[(x, y, z) for x, z in rpoly([(xc(y) + 0.045, -0.677), (xa(y) - 0.045, -0.677), (xa(y) - 0.045, 0.677), (xc(y) + 0.045, 0.677)], 0.03, 3)] for y in (0.8, 1.372)]
    c.loft(inn, 'dentro')
    boolean(o, c.obj())
    c = M()
    for w in (WIN_F, WIN_R):
        c.prism(w, lambda x, y: (x, y, -0.9), lambda x, y: (x, y, 0.9), 'nero')
    boolean(o, c.obj())
    c = M()
    fr, LA = slant(True)
    re, LC = slant(False)
    PA = rpoly([(-0.645, 0.052), (0.645, 0.052), (0.632, LA - 0.092), (-0.632, LA - 0.092)], 0.04)
    PC = rpoly([(-0.645, 0.045), (0.645, 0.045), (0.625, LC - 0.075), (-0.625, LC - 0.075)], 0.05)
    c.prism(PA, lambda z, t: fr(z, t, -0.15), lambda z, t: fr(z, t, 0.1), 'nero')
    c.prism(PC, lambda z, t: re(z, t, -0.15), lambda z, t: re(z, t, 0.1), 'nero')
    boolean(o, c.obj())
    m = M()
    for P, f in ((PA, fr), (PC, re)):
        m.frame(offset(P, -0.004), f, 0.018, -0.03, 0.003, 'gomma')
        m.frame(offset(P, -0.009), f, 0.008, -0.004, 0.0055, 'cromo')
        # il vetro, appena bombato
        q = offset(P, 0.004)
        cz, ct = 0, sum(p[1] for p in q) / len(q)
        b = lambda z, t: 0.010 * max(0, 1 - (z / 0.66) ** 2)
        rings = [[(z * k, ct + (t - ct) * k) for z, t in q] for k in (1, 0.8, 0.5, 0.2)]
        for h, flip in ((-0.012, False), (-0.017, True)):
            V = [f(z, t, h + b(z, t)) for r in rings for z, t in r]
            n = len(q)
            F = [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for i in range(3) for j in range(n)] + [tuple(range(3 * n, 4 * n))]
            fs = m.add(V, F, 'vetro', closed=False)
            N = B(f(0, 0, 1)) - B(f(0, 0, 0))
            m.bm.normal_update()
            if (sum((x.normal for x in fs), Vector()).dot(N) > 0) == flip:
                bmesh.ops.reverse_faces(m.bm, faces=fs)
    for s in (-1, 1):
        for w in (WIN_F, WIN_R):
            f = lambda x, y, h: (x, y, s * (GH + h))
            m.frame(offset(w, -0.007), f, 0.012, -0.006, 0.0055, 'cromo')
            m.frame(offset(w, 0.0), f, 0.009, -0.032, 0.001, 'gomma')
        # montantini: il deflettore davanti, il vetrino fisso dietro
        m.box(0.372, 0.388, 0.895, 1.26, s * 0.681, s * 0.708, 'cromo', 0.003)
        m.box(-0.993, -0.977, 0.895, 1.21, s * 0.681, s * 0.708, 'cromo', 0.003)
        for tri in ([(0.386, 0.89), (0.76, 0.89), (0.386, 1.27)], [(-0.99, 0.89), (-1.2, 0.89), (-0.99, 1.23)]):
            m.prism(tri, lambda x, y: (x, y, s * 0.687), lambda x, y: (x, y, s * 0.693), 'vetro')
        # la gocciolatoia
        m.loft([[(x, 1.374 + b_ * k, s * (GH - 0.003 + a_ * k)) for a_, b_ in ((-0.012, -0.004), (0.011, -0.004), (0.014, 0.004), (0.01, 0.0045), (0.007, 0.0005), (-0.012, 0.0005))] for x, k in ((xc(1.374) + 0.03, 0.4), (xc(1.374) + 0.06, 1), (xa(1.374) - 0.06, 1), (xa(1.374) - 0.03, 0.4))], 'cromo')
        # presa d'aria nera sul montante dietro
        for i in range(3):
            x = -1.158 + i * 0.024
            m.obox((x, 1.05 + i * 0.0, s * (GH + 0.001)), (0.0055, 0.045, 0.003), 'nero', q=0.002, rz=-0.57)
        specchio(m, s)
    # tergicristalli
    for z0, z1 in ((-0.42, 0.06), (0.06, 0.54)):
        base = fr(z0 + 0.04, 0.03, 0.012)
        m.lathe((base[0], base[1] - 0.012, base[2]), [(0, 0.014), (0.016, 0.012), (0.02, 0.006)], 'nero', 'y', 10)
        m.tube([fr(z0 + 0.04, 0.035, 0.014), fr((z0 + z1) / 2 + 0.03, 0.066, 0.014)], 0.0045, 'metallo', 5)
        m.obox(fr((z0 + z1) / 2 + 0.03, 0.071, 0.008), (0.005, 0.0035, 0.21), 'nero', rx=0.02)
    o2 = m.obj()
    join(o, o2)
    finish(o, root)


def specchio(m, s):
    """specchietto a bandiera: guscio tondo cromato, cornice, piede (il vetro ce lo mette car.ts)"""
    cy, cz = 0.98, 0.895
    rings = []
    for x, k in ((0.697, 0.93), (0.699, 1.0), (0.715, 1.0), (0.735, 0.93), (0.752, 0.74), (0.762, 0.42)):
        rings.append([(x, cy + v * k, s * cz + u * k) for u, v in rect(-0.071, 0.071, -0.053, 0.053, 0.022, 4)])
    m.loft(rings, 'cromo')
    m.frame(rect(s * cz - 0.071, s * cz + 0.071, cy - 0.053, cy + 0.053, 0.022, 4), lambda z, y, h: (0.6985 - h, y, z), 0.0095, -0.003, 0.0035, 'gomma')
    m.tube([(0.735, 0.862, s * 0.765), (0.735, 0.905, s * 0.79), (0.733, 0.94, s * 0.835)], [0.013, 0.009, 0.0085], 'cromo', 8)
    m.box(0.70, 0.77, 0.85, 0.868, s * 0.742, s * 0.782, 'cromo', 0.006)


# ---------------------------------------------------------------- paraurti
def path(side_x, sgn, out=0.0, r=0.07, bow=0.0, n=7):
    """in pianta, attorno al muso (sgn 1) o alla coda (-1): dal fianco sinistro al destro"""
    zz, xx = HW - 0.012 + out, END + out
    pts = [(side_x, -zz, 0, -1), (side_x + (xx - r - side_x) * 0.5, -zz, 0, -1)]
    for i in range(n + 1):
        a = -math.pi / 2 + math.pi / 2 * i / n
        pts.append((xx - r + r * math.cos(a), -zz + r + r * math.sin(a), math.cos(a), math.sin(a)))
    for z in (-0.55, -0.36, -0.18):
        pts.append((xx + bow * (1 - (z / 0.73) ** 2), z, 1, 0))
    pts.append((xx + bow, 0, 1, 0))
    full = pts + [(x, -z, nx, -nz) for x, z, nx, nz in pts[-2::-1]]
    return [(sgn * x, z, sgn * nx, nz) for x, z, nx, nz in full]


def serie(root, sgn, name):
    """il paraurti cromato di serie: lama bombata, fascia di gomma, rostri"""
    piv = pivot(name, root)
    m = M()
    p = path(1.81, sgn, 0.018, 0.085, 0.014)
    blade = [(0.0, 0.395), (0.012, 0.392), (0.03, 0.398), (0.041, 0.412), (0.043, 0.425), (0.038, 0.44), (0.043, 0.455), (0.041, 0.468), (0.03, 0.482), (0.012, 0.488), (0.0, 0.485), (0.006, 0.44)]
    m.sweep(p, blade, 'cromo')
    m.sweep(p[1:-1], [(0.03, 0.427), (0.0465, 0.4285), (0.0505, 0.434), (0.0505, 0.446), (0.0465, 0.4515), (0.03, 0.453)], 'gomma')
    for s in (-1, 1):  # i tappi di gomma in punta e le staffe
        m.box(sgn * 1.79, sgn * 1.835, 0.388, 0.492, s * 0.80, s * 0.857, 'gomma', 0.012)
        m.box(sgn * 1.98, sgn * 2.06, 0.41, 0.47, s * 0.42 - 0.025, s * 0.42 + 0.025, 'metallo')
        z = s * 0.335
        base = END + 0.03
        rr = []
        for y, k, w in ((0.35, 0.02, 0.022), (0.362, 0.042, 0.031), (0.40, 0.062, 0.036), (0.45, 0.066, 0.036), (0.505, 0.055, 0.034), (0.53, 0.036, 0.028), (0.54, 0.014, 0.018)):
            rr.append([(sgn * (base + a * k), y, z + b * w) for a, b in ((0, -1), (0.6, -1), (0.92, -0.75), (1, -0.4), (1, 0.4), (0.92, 0.75), (0.6, 1), (0, 1))])
        m.loft(rr, 'cromo')
        m.box(sgn * (base + 0.055), sgn * (base + 0.076), 0.375, 0.515, z - 0.013, z + 0.013, 'gomma', 0.007)
    finish(m.obj(), piv, 35, {'clay': name.replace('pezzo_', '')})


SKIN = [(-0.022, 0.507), (0.03, 0.507), (0.045, 0.503), (0.054, 0.492), (0.057, 0.47), (0.052, 0.435), (0.045, 0.405), (0.043, 0.37), (0.045, 0.32), (0.053, 0.27), (0.062, 0.235), (0.064, 0.215), (0.055, 0.205), (-0.022, 0.205)]


def fendi(m, x, y, z, s, r=0.043):
    m.lathe((x, y, z), [(-0.03 * s, r + 0.008), (0.004 * s, r + 0.008), (0.009 * s, r + 0.003), (0.005 * s, r), (-0.01 * s, r - 0.003)], 'cromo', seg=20)
    m.lathe((x, y, z), [(-0.02 * s, r - 0.001), (0.0, r - 0.002), (0.007 * s, r * 0.6), (0.009 * s, 0)], 'faro', seg=20)


def sportivo_davanti():
    r = bpy.data.objects['pezzo-scocca-paraurti-radice']
    m = M()
    p = path(1.787, 1, 0.0, 0.06, 0.018, 9)
    m.sweep(p, SKIN, 'vernice')
    o = m.obj()
    c = M()
    mid = rpoly([(-0.36, 0.25), (0.36, 0.25), (0.315, 0.362), (-0.315, 0.362)], 0.018, 4)
    c.prism(mid, lambda z, y: (1.985, y, z), lambda z, y: (2.3, y, z), 'nero')
    duct = {s: rpoly([(s * 0.42, 0.25), (s * 0.70, 0.25), (s * 0.68, 0.35), (s * 0.40, 0.362)], 0.018, 4) for s in (-1, 1)}
    for s in (-1, 1):
        c.prism(duct[s], lambda z, y: (1.985, y, z), lambda z, y: (2.3, y, z), 'nero')
    boolean(o, c.obj())
    m = M()
    # labbro nero sotto, coi due tiranti
    m.sweep(path(1.79, 1, 0.0, 0.06, 0.018, 9), [(-0.02, 0.182), (0.082, 0.18), (0.088, 0.186), (0.085, 0.193), (0.06, 0.197), (0.055, 0.21), (-0.02, 0.21)], 'gomma')
    for s in (-1, 1):
        m.tube([(2.105, 0.19, s * 0.3), (2.09, 0.245, s * 0.27)], 0.004, 'metallo', 6)
        fendi(m, 2.07, 0.303, s * 0.53, 1)
    # rete della presa: rombi
    for i in range(-9, 10):
        for k in (-1, 1):
            z = i * 0.042
            a, b = (2.062, 0.25, z - k * 0.045), (2.062, 0.362, z + k * 0.045)
            if max(abs(a[2]), abs(b[2])) < 0.36:
                m.tube([a, b], 0.0028, 'metallo', 4)
    m.box(2.0, 2.036, 0.225, 0.385, -0.715, 0.715, 'nero')  # il fondo delle prese, davanti alla lamiera
    targa(m, 1, 2.0965, 0.428)
    join(o, m.obj())
    # la vernice prende la tinta; il resto è un pezzo a parte
    finish(o, r)


def sportivo_dietro():
    r = bpy.data.objects.get('pezzo-scocca-paraurti-dietro-radice')
    if not r:
        r = bpy.data.objects.new('pezzo-scocca-paraurti-dietro-radice', None)
        bpy.data.objects['pezzo-scocca-paraurti-radice'].users_collection[0].objects.link(r)
    m = M()
    # x della marmitta: fino a −2,085; il paraurti le lascia il posto in basso a destra
    p = path(1.438, -1, 0.0, 0.06, 0.018, 9)
    m.sweep(p, SKIN, 'vernice')
    o = m.obj()
    c = M()
    low = rpoly([(-0.63, 0.15), (0.63, 0.15), (0.59, 0.312), (-0.59, 0.312)], 0.02, 4)
    c.prism(low, lambda z, y: (-1.9, y, z), lambda z, y: (-2.3, y, z), 'nero')
    boolean(o, c.obj())
    m = M()
    # estrattore nero coi profili, aperto dove esce la marmitta
    fz = [(-0.6, 0.31), (0.59, 0.6)]
    for z0, z1 in fz:
        m.hull([(x, y, z) for z in (z0, z1) for x, y in ((-2.03, 0.312), (-2.068, 0.312), (-2.055, 0.2), (-1.98, 0.186), (-1.97, 0.2))], 'nero')
    m.box(-2.035, -2.075, 0.268, 0.314, 0.3, 0.6, 'nero', 0.004)
    m.box(-2.02, -2.037, 0.2, 0.31, 0.2, 0.6, 'nero')
    for z in (-0.5, -0.36, -0.22, -0.08, 0.06, 0.2):
        m.hull([(x, y, z + d) for d in (-0.005, 0.005) for x, y in ((-2.0, 0.19), (-2.085, 0.183), (-2.1, 0.2), (-2.08, 0.305), (-2.03, 0.305))], 'gomma')
    for s in (-1, 1):
        # la coda del labbro sui fianchi, e i catarifrangenti
        q = [(x, z, nx, nz) for x, z, nx, nz in p if s * z > 0.64]
        m.sweep(q, [(-0.02, 0.182), (0.07, 0.18), (0.076, 0.186), (0.073, 0.193), (0.055, 0.197), (0.05, 0.21), (-0.02, 0.21)], 'gomma')
        m.box(-2.088, -2.076, 0.36, 0.392, s * 0.53 - 0.08, s * 0.53 + 0.08, 'cromo', 0.004)
        m.box(-2.0915, -2.08, 0.365, 0.387, s * 0.53 - 0.075, s * 0.53 + 0.075, 'rosso', 0.003)
    # listello sopra, per appoggiare la roba prima di caricarla nel baule
    m.sweep([q for q in p if abs(q[1]) < 0.6], [(0.004, 0.505), (0.044, 0.505), (0.046, 0.5095), (0.004, 0.511)], 'gomma')
    join(o, m.obj())
    finish(o, r)


def luci(root):
    piv = pivot('pezzo_fari', root)
    m = M()
    for z in (-0.64, -0.44, 0.44, 0.64):
        m.lathe((END + 0.0025, 0.69, z), [(0.0, 0.066), (0.004, 0.066), (0.0125, 0.055), (0.0185, 0.035), (0.0215, 0.0)], 'acceso', seg=24)
    finish(m.obj(), piv, 60, {'luce': 'luce_fari'})
    piv = pivot('pezzo_stop', root)
    m = M()
    for s in (-1, 1):
        a, b = sorted((s * 0.505, s * 0.746))
        m.prism(rect(a, b, 0.677, 0.77, 0.009, 3), lambda z, y: (-END + 0.01, y, z), lambda z, y: (-END - 0.0098, y, z), 'stop')
    finish(m.obj(), piv, 60, {'luce': 'luce_stop'})


# ---------------------------------------------------------------- la macchina scassata: ruggine, portiera di un'altra
def blotch(rnd, cx, cy, rx, ry, n=22, rough=0.28):
    ph = [rnd.uniform(0, TAU) for _ in range(4)]
    out = []
    for i in range(n):
        a = TAU * i / n
        k = 1 + rough * (0.5 * math.sin(2 * a + ph[0]) + 0.35 * math.sin(3 * a + ph[1]) + 0.35 * math.sin(5 * a + ph[2])) + rnd.uniform(-rough, rough) * 0.35
        out.append((cx + rx * k * math.cos(a), cy + ry * k * math.sin(a)))
    return out


def skin(src, cutter, mat, lift, test):
    """la buccia di src dentro cutter: le facce di vernice, staccate di lift"""
    o = src.copy()
    o.data = src.data.copy()
    bpy.context.scene.collection.objects.link(o)
    boolean(o, cutter, 'INTERSECT')
    bm = bmesh.new()
    bm.from_mesh(o.data)
    keep = NAMES.index('vernice')
    bm.normal_update()
    bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.material_index != keep or not test(f)], context='FACES')
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4)
    bm.normal_update()
    mv = [(v, v.normal.copy()) for v in bm.verts]
    for v, n in mv:
        v.co += n * lift
    for f in bm.faces:
        f.material_index = NAMES.index(mat)
    bm.to_mesh(o.data)
    bm.free()
    return o


def ruggine(shell, hood, lid):
    root = bpy.data.objects['berlina-scassata-radice']
    rnd = random.Random(23)
    side = []  # (fianco, x, y, rx, ry)
    for s in (-1, 1):
        for a in (FA, RA):
            for t, k in ((0.35, 1), (1.1, 0.7), (2.5, 1.1), (2.9, 0.8)):
                r = AR + 0.075
                side.append((s, a + r * math.cos(t + rnd.uniform(-0.15, 0.15)), HUB + r * math.sin(t), 0.075 * k, 0.05 * k))
    side += [(1, -1.80, 0.50, 0.15, 0.10), (1, 0.62, 0.33, 0.17, 0.045), (1, 0.05, 0.31, 0.12, 0.03), (1, 1.90, 0.37, 0.07, 0.1), (1, -0.45, 0.33, 0.13, 0.05),
             (-1, 1.88, 0.55, 0.06, 0.09), (-1, 0.45, 0.32, 0.2, 0.04), (-1, -1.70, 0.60, 0.1, 0.06), (-1, -1.88, 0.33, 0.09, 0.07), (-1, 0.70, 0.62, 0.05, 0.08)]
    all_ = []
    for s in (-1, 1):
        for mat, k, lift in (('ruggine1', 1.0, 0.0012), ('ruggine2', 0.74, 0.0022), ('ruggine3', 0.4, 0.0032)):
            c = M()
            r2 = random.Random(5)
            for q, x, y, rx, ry in side:
                poly = blotch(r2, x, y, rx * k, ry * k)
                if q == s:
                    c.prism(poly, lambda u, v: (u, v, s * 0.7), lambda u, v: (u, v, s * 0.9), 'nero')
            all_.append(skin(shell, c.obj(), mat, lift, lambda f: f.normal.y * -s > 0.25))
    # portiera dietro a sinistra presa da un'altra macchina
    c = M()
    poly = [(-0.277, 0.297), (-0.277, 0.852), (-0.948, 0.852), (-0.948, 0.80)] + [(RA + (AR + 0.036) * math.cos(t), HUB + (AR + 0.036) * math.sin(t)) for t in [1.37 - 1.37 * i / 12 for i in range(13)]] + [(RA + AR + 0.036, 0.297)]
    c.prism(poly, lambda u, v: (u, v, -0.7), lambda u, v: (u, v, -0.9), 'nero')
    door = skin(shell, c.obj(), 'altra', 0.0008, lambda f: f.normal.y > 0.25)
    # una striscia di stucco e la colatura sotto il lunotto
    base = all_[0]
    for o in all_[1:]:
        join(base, o)
    finish(base, root, 60, {'piatto': 'piatto_ruggine'})
    finish(door, root, 32, {'clay': 'portiera'})
    for src, tag, at, spots in ((hood, 'cofano', (0.84, 0.87, 0), [(1.84, 0.35, 0.09, 0.16), (1.9, -0.52, 0.05, 0.12), (1.2, 0.62, 0.12, 0.06), (1.45, -0.63, 0.2, 0.05)]),
                                (lid, 'baule', (-1.3, 0.86, 0), [(-1.9, -0.45, 0.05, 0.15), (-1.88, 0.5, 0.06, 0.12), (-1.42, 0.3, 0.05, 0.2)])):
        piv = pivot('pezzo_' + tag, root, at)
        parts = []
        for mat, k, lift in (('ruggine1', 1.0, 0.0012), ('ruggine2', 0.74, 0.0022), ('ruggine3', 0.4, 0.0032)):
            c = M()
            r2 = random.Random(9)
            for x, z, rx, rz in spots:
                c.prism(blotch(r2, x, z, rx * k, rz * k), lambda u, v: (u, 0.8, v), lambda u, v: (u, 0.95, v), 'nero')
            parts.append(skin(src, c.obj(), mat, lift, lambda f: f.normal.z > 0.6))
        for o in parts[1:]:
            join(parts[0], o)
        finish(parts[0], piv, 60, {'piatto': 'piatto_' + tag})


# ---------------------------------------------------------------- pulizia del file e uscita
def vecchio(lo, hi):
    """un'isola della vecchia mesh che appartiene alla carrozzeria (Blender: x, y di lato, z su)"""
    w = max(abs(lo.y), abs(hi.y))
    near = min(abs(lo.y), abs(hi.y))
    return hi.x >= 2.01 or lo.x <= -2.01 or w > 0.79 or lo.z > 1.385 or (lo.x > 0.775 and lo.z > 0.83) or (near >= 0.675 and hi.z > 0.885 and hi.y - lo.y < 0.03)


def pulisci():
    root = bpy.data.objects['berlina-banda-radice']
    for o in list(bpy.data.objects):
        if o.get('gen'):
            bpy.data.objects.remove(o, do_unlink=True)
    if not root.get('abitacolo'):
        # la prima volta: dalla vecchia auto si tiene solo l'abitacolo (con vano motore e fondo)
        for n in ('scocca', 'piatto_scocca'):
            o = bpy.data.objects[n]
            bm = bmesh.new()
            bm.from_mesh(o.data)
            seen, dead = set(), []
            for f in bm.faces:
                if f in seen:
                    continue
                st, isl = [f], []
                seen.add(f)
                while st:
                    a = st.pop()
                    isl.append(a)
                    for v in a.verts:
                        for b in v.link_faces:
                            if b not in seen:
                                seen.add(b)
                                st.append(b)
                co = [o.matrix_world @ v.co for a in isl for v in a.verts]
                if vecchio(Vector([min(c[i] for c in co) for i in range(3)]), Vector([max(c[i] for c in co) for i in range(3)])):
                    dead += isl
            print('TOLTE', n, len(dead), 'di', len(bm.faces))
            bmesh.ops.delete(bm, geom=dead, context='FACES')
            bm.to_mesh(o.data)
            bm.free()
        kill = [bpy.data.objects[n] for n in ('pezzo_cofano', 'pezzo_baule', 'pezzo_fari', 'pezzo_stop')]
        kill += [o for k in list(kill) for o in k.children_recursive]
        kill += [o for o in root.children_recursive if o.name.startswith(('colore_carrozzeria', 'vetro_scocca', 'piatto_scocca.001', 'punto_cofano', 'punto_baule')) and not o.name.startswith('punto_baule-dentro')]
        kill += list(bpy.data.objects['berlina-scassata-radice'].children_recursive) + list(bpy.data.objects['pezzo-scocca-paraurti-radice'].children_recursive)
        for n in {o.name for o in kill}:
            bpy.data.objects.remove(bpy.data.objects[n], do_unlink=True)
        root['abitacolo'] = 1
    # il fondo vecchio era a spigolo: agli angoli spuntava dalla lamiera, che adesso è tonda
    for v in bpy.data.objects['scocca'].data.vertices:
        if abs(v.co.x) > 1.45 and v.co.z < 0.31 and abs(v.co.y) > 0.72:
            v.co.y = math.copysign(0.7, v.co.y)
        if abs(v.co.x) > 1.97 and v.co.z < 0.31:
            v.co.x = math.copysign(1.965, v.co.x)
    # paratia e schienale del baule: stretti, sennò bucano la spalla tonda
    for v in bpy.data.objects['scocca'].data.vertices:
        if abs(v.co.y) > 0.72 and v.co.z > 0.8 and (0.785 < v.co.x < 0.825 or -1.325 < v.co.x < -1.295):
            v.co.y = math.copysign(0.7, v.co.y)
        if 0.85 < v.co.z < 0.9 and (0.785 < v.co.x < 0.825 or -1.325 < v.co.x < -1.295):
            v.co.z = 0.85
    for i in range(4):
        for n in (f'vetro_vetro-{i}', f'vetro-{i}'):
            if bpy.data.objects.get(n):
                bpy.data.objects.remove(bpy.data.objects[n], do_unlink=True)
    return root


def finestrini():
    """i vetri che scendono (vehicles/car.ts li accorcia verso la cintura): seguono i montanti"""
    for i in range(4):
        s = 1 if i % 2 else -1
        piv = bpy.data.objects[f'pezzo_vetro-{i}']
        poly = [(-0.235, 0.88), (0.378, 0.88), (0.378, 1.245), (0.28, 1.352), (-0.235, 1.352)] if i < 2 else [(-0.305, 0.88), (-0.305, 1.352), (-0.905, 1.352), (-0.983, 1.2), (-0.983, 0.88)]
        m = M()
        m.prism(poly, lambda x, y: (x, y, s * 0.687), lambda x, y: (x, y, s * 0.693), 'vetro')
        x0, x1 = (-0.235, 0.28) if i < 2 else (-0.905, -0.305)
        m.box(x0, x1, 1.348, 1.356, s * 0.684, s * 0.696, 'cromo')
        finish(m.obj(), piv, 30, {'vetro': f'vetro_vetro-{i}', 'clay': f'vetro-{i}'})


def export(root, dest):
    os.makedirs(os.path.dirname(dest), exist_ok=True)
    for o in bpy.context.view_layer.objects:
        o.select_set(False)
    r = bpy.data.objects[root]
    n = 0
    for o in [r, *r.children_recursive]:
        o.hide_set(False)
        o.select_set(True)
        if o.type == 'MESH':
            n += sum(len(p.vertices) - 2 for p in o.data.polygons)
    bpy.context.view_layer.objects.active = r
    bpy.ops.export_scene.gltf(filepath=dest, export_format='GLB', use_selection=True, export_yup=True, export_vertex_color='ACTIVE', export_materials='NONE', export_apply=True)
    print('USCITA', os.path.basename(dest), n, 'triangoli', os.path.getsize(dest) // 1024, 'KB')


def run(base):
    root = pulisci()
    shell = corpo(root)
    serra(root)
    _, hood = cofano(root, None)
    _, lid = baule(root)
    luci(root)
    finestrini()
    serie(root, 1, 'pezzo_paraurti-davanti')
    serie(root, -1, 'pezzo_paraurti-dietro')
    sportivo_davanti()
    sportivo_dietro()
    ruggine(shell, hood, lid)
    for o in (shell, hood, lid):
        bpy.data.objects.remove(o, do_unlink=True)
    export('berlina-banda-radice', base + '/berlina/berlina-banda.glb')
    export('berlina-scassata-radice', base + '/berlina-scassata/berlina-scassata.glb')
    export('pezzo-scocca-paraurti-radice', base + '/pezzo-scocca/pezzo-scocca-paraurti.glb')
    export('pezzo-scocca-paraurti-dietro-radice', base + '/pezzo-scocca/pezzo-scocca-paraurti-dietro.glb')
    bpy.ops.outliner.orphans_purge(do_recursive=True)
    bpy.ops.wm.save_mainfile()


if '--' in sys.argv:
    run(os.path.abspath(sys.argv[sys.argv.index('--') + 1]))
