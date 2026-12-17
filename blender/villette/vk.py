# Attrezzi comuni dei modelli delle villette (e delle navi): muri coi buchi, scatole d'urto in coordinate del gioco,
# lastre inclinate, scritte. Coordinate del gioco: x avanti, y su, z; in Blender (x, -z, y).
import math, random, builtins
import bpy
from mathutils import Matrix, Vector
from arsenale import G, gempty, tagged, G2B
fk = builtins.fk


def gcol(name, x0, x1, y0, y1, z0, z1, r, col):
    """scatola d'urto in coordinate del gioco"""
    return fk.collider(name, x0, x1, -z1, -z0, y0, y1, r, col)


def cols_box(name, c, size, r, col, rx=0.0, ry=0.0, rz=0.0):
    """scatola d'urto girata (angoli del gioco: rx attorno a x, ry attorno a y su, rz attorno a z)"""
    ob = fk.collider(name, -size[0] / 2, size[0] / 2, -size[2] / 2, size[2] / 2, -size[1] / 2, size[1] / 2, r, col)
    ob.location = (c[0], -c[2], c[1])
    # gioco -> Blender: x resta x, y del gioco è z di Blender, z del gioco è -y di Blender
    ob.rotation_mode = 'XZY'
    ob.rotation_euler = (rx, -rz, ry)
    return ob


def split_wall(a0, a1, y0, y1, holes):
    """i pezzi pieni di un muro lungo l'asse a (da a0 ad a1, alto da y0 a y1) coi buchi (h0, h1, hy0, hy1)"""
    cuts = sorted({a0, a1, *[min(max(h[0], a0), a1) for h in holes], *[min(max(h[1], a0), a1) for h in holes]})
    out = []
    for a, b in zip(cuts, cuts[1:]):
        if b - a < 0.005:
            continue
        mid = (a + b) / 2
        segs = [(y0, y1)]
        for h in holes:
            if h[0] <= mid <= h[1]:
                new = []
                for s0, s1 in segs:
                    if h[2] > s0:
                        new.append((s0, min(s1, h[2])))
                    if h[3] < s1:
                        new.append((max(s0, h[3]), s1))
                segs = new
        for s0, s1 in segs:
            if s1 - s0 > 0.005:
                out.append((a, b, s0, s1))
    return out


def wall(g, axis, t0, t1, a0, a1, y0, y1, holes, color, rnd=None, mottle=None, r=None, col=None, name=None):
    """muro: axis 'x' = il muro corre lungo z (spessore in x da t0 a t1); axis 'z' = corre lungo x (spessore in z).
    Se r e name sono dati, fa anche le scatole d'urto dei pezzi."""
    for i, (a, b, s0, s1) in enumerate(split_wall(a0, a1, y0, y1, holes)):
        c = color
        if rnd and mottle:
            c = tuple(v * rnd.uniform(1 - mottle, 1 + mottle) for v in color)
        if axis == 'x':
            g.box(t0, t1, s0, s1, a, b, c)
            if r is not None and name:
                gcol(f'col_{name}{i}', t0, t1, s0, s1, a, b, r, col)
        else:
            g.box(a, b, s0, s1, t0, t1, c)
            if r is not None and name:
                gcol(f'col_{name}{i}', a, b, s0, s1, t0, t1, r, col)


def floor_with_holes(g, x0, x1, z0, z1, y0, y1, holes, color, r=None, col=None, name=None):
    """solaio da x0..x1, z0..z1 coi buchi (hx0, hx1, hz0, hz1): spezzato in strisce lungo x"""
    hs = [(h[0], h[1], h[2], h[3]) for h in holes]  # split_wall vuole (a0, a1, y0, y1): qui y è z
    for i, (a, b, s0, s1) in enumerate(split_wall(x0, x1, z0, z1, hs)):
        g.box(a, b, y0, y1, s0, s1, color)
        if r is not None and name:
            gcol(f'col_{name}{i}', a, b, y0, y1, s0, s1, r, col)


def slab(P, quad, th, color, jitter=0.0):
    """una lastra spessa th sotto un quadrilatero (punti del gioco); la faccia di sopra guarda in su"""
    a = [Vector(p) for p in quad]
    n = (a[1] - a[0]).cross(a[2] - a[0]).normalized()
    if n.y < 0:
        a, n = a[::-1], -n
    b = [p - n * th for p in a]
    vs = [(p.x, -p.z, p.y) for p in a + b]
    faces = [(0, 1, 2, 3), (7, 6, 5, 4), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)]
    return P._add(vs, faces, color, None, jitter)


def tri(P, pts, color):
    """un triangolo pieno (il timpano di un tetto), con le due facce"""
    vs = [(p[0], -p[2], p[1]) for p in pts]
    return P._add(vs, [(0, 1, 2), (2, 1, 0)], color)


def text_mesh(body, size, color, at, parent, collection, name, wobble=0.0, seed=1):
    """una scritta come mesh coi colori sui vertici; at = posa nel gioco: la scritta guarda +x, legge verso -z"""
    cu = bpy.data.curves.new(name + '_c', 'FONT')
    cu.body = body
    cu.size = size
    cu.align_x = 'CENTER'
    cu.align_y = 'CENTER'
    cu.resolution_u = 2
    ob = bpy.data.objects.new(name + '_t', cu)
    collection.objects.link(ob)
    bpy.context.view_layer.update()
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(ob.evaluated_get(dg))
    bpy.data.objects.remove(ob)
    bpy.data.curves.remove(cu)
    TXT = Matrix(((0, 0, 1, 0), (0, 1, 0, 0), (-1, 0, 0, 0), (0, 0, 0, 1)))
    M = G2B @ at @ TXT
    for v in me.vertices:
        if wobble:
            v.co.y += wobble * math.sin(v.co.x * 9 + seed)
        v.co = M @ v.co
    attr = me.color_attributes.new('Col', 'FLOAT_COLOR', 'CORNER')
    for poly in me.polygons:
        for li in poly.loop_indices:
            attr.data[li].color = (fk.s2l(color[0]), fk.s2l(color[1]), fk.s2l(color[2]), 1)
    me.color_attributes.active_color = attr
    out = bpy.data.objects.new(name, me)
    collection.objects.link(out)
    out.parent = parent
    return out


def ring(g, c, rad, tub, color, axis='y', n=12, seg=5):
    """un anello (ruota, copertone, salvagente): attorno all'asse dato, centro c"""
    pts = []
    for i in range(n + 1):
        a = 2 * math.pi * i / n
        if axis == 'y':
            pts.append((c[0] + rad * math.cos(a), c[1], c[2] + rad * math.sin(a)))
        elif axis == 'x':
            pts.append((c[0], c[1] + rad * math.cos(a), c[2] + rad * math.sin(a)))
        else:
            pts.append((c[0] + rad * math.cos(a), c[1] + rad * math.sin(a), c[2]))
    for p, q in zip(pts, pts[1:]):
        g.tube(p, q, tub, color, seg=seg)


def wheel(g, c, rad, width, axis='z', tire=(0.1, 0.1, 0.1), rim=(0.6, 0.6, 0.62), spokes=0):
    """una ruota: gomma piena (cilindro) col cerchione; asse lungo z (di lato) o x"""
    if axis == 'z':
        a, b = (c[0], c[1], c[2] - width / 2), (c[0], c[1], c[2] + width / 2)
    else:
        a, b = (c[0] - width / 2, c[1], c[2]), (c[0] + width / 2, c[1], c[2])
    g.tube(a, b, rad, tire, seg=14)
    d = 0.004
    if axis == 'z':
        g.tube((c[0], c[1], c[2] - width / 2 - d), (c[0], c[1], c[2] + width / 2 + d), rad * 0.55, rim, seg=12)
    else:
        g.tube((c[0] - width / 2 - d, c[1], c[2]), (c[0] + width / 2 + d, c[1], c[2]), rad * 0.55, rim, seg=12)


def run_assets(assets, base, only=None):
    import logging, os
    logging.disable(logging.INFO)
    out = {}
    for aid, fn in assets.items():
        if only and aid not in only:
            continue
        builtins.fk_new()
        fn()
        fk.lay_out()
        out[aid] = fk.export_all(os.path.join(base, aid), aid)
    return out
