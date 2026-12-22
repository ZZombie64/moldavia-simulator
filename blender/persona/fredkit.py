# Piccolo kit per fare i modelli della mappa in Blender, con le regole di docs/assets.md:
# metri, origine a terra, davanti +X, su +Z; colori sui vertici (lineari: il gioco li riporta come si vedono);
# col_ = scatola d'urto, luce_ = acceso, vetro_, piatto_, colore_<slot>, pezzo_<nome> (origine = perno).
import bpy, bmesh, math, random, os
from mathutils import Matrix, Vector

def s2l(c):
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4

class Part:
    """Una mesh in costruzione: forme aggiunte una dopo l'altra, colore per faccia."""
    def __init__(self, seed=1):
        self.bm = bmesh.new()
        self.cols = {}  # faccia -> colore
        self.rnd = random.Random(seed)

    def _add(self, verts, faces, color, mat=None, jitter=0.0, mottle=0.08, dirt=True):
        r = self.rnd
        vs = []
        for v in verts:
            p = Vector(v)
            if mat is not None:
                p = mat @ p
            if jitter:
                p += Vector((r.uniform(-jitter, jitter), r.uniform(-jitter, jitter), r.uniform(-jitter, jitter) * 0.6))
            vs.append(self.bm.verts.new(p))
        for f in faces:
            try:
                face = self.bm.faces.new([vs[i] for i in f])
            except ValueError:
                # la stessa faccia girata al contrario (un nastro da vedere da tutti e due i lati): punti suoi
                if len(set(f)) < len(f):
                    continue
                face = self.bm.faces.new([self.bm.verts.new(vs[i].co) for i in f])
            k = 1 + r.uniform(-mottle, mottle)
            c = [min(1, x * k) for x in color]
            if dirt:
                z = sum((vs[i].co.z for i in f)) / len(f)
                if z < 0.25:
                    d = max(0.6, 0.75 + z)  # sotto terra non diventa nero
                    c = [x * d + 0.05 * (1 - d) for x in c]
            self.cols[face] = c
        return vs

    def box(self, x0, x1, y0, y1, z0, z1, color, rot=None, at=None, jitter=0.0, taper=0.0, **kw):
        """scatola da x0..x1, y0..y1, z0..z1; rot (rx,ry,rz) attorno al centro, taper stringe la cima"""
        cx, cy, cz = (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2
        hx, hy, hz = (x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2
        t = 1 - taper
        verts = [(-hx, -hy, -hz), (hx, -hy, -hz), (hx, hy, -hz), (-hx, hy, -hz),
                 (-hx * t, -hy * t, hz), (hx * t, -hy * t, hz), (hx * t, hy * t, hz), (-hx * t, hy * t, hz)]
        faces = [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]
        m = Matrix.Translation((cx, cy, cz))
        if rot:
            m = m @ Matrix.Rotation(rot[2], 4, 'Z') @ Matrix.Rotation(rot[1], 4, 'Y') @ Matrix.Rotation(rot[0], 4, 'X')
        if at is not None:
            m = at @ m
        return self._add(verts, faces, color, m, jitter, **kw)

    def cyl(self, x, y, z0, z1, r0, color, r1=None, seg=8, rot=None, at=None, jitter=0.0, caps=True, **kw):
        """cilindro verticale da z0 a z1 (raggio r0 sotto, r1 sopra); rot/at come per box, attorno alla base"""
        r1 = r0 if r1 is None else r1
        verts, faces = [], []
        for i in range(seg):
            a = 2 * math.pi * i / seg
            verts.append((math.cos(a) * r0, math.sin(a) * r0, 0))
        for i in range(seg):
            a = 2 * math.pi * i / seg
            verts.append((math.cos(a) * r1, math.sin(a) * r1, z1 - z0))
        for i in range(seg):
            j = (i + 1) % seg
            faces.append((i, j, seg + j, seg + i))
        if caps:
            faces.append(tuple(reversed(range(seg))))
            faces.append(tuple(range(seg, 2 * seg)))
        m = Matrix.Translation((x, y, z0))
        if rot:
            m = m @ Matrix.Rotation(rot[2], 4, 'Z') @ Matrix.Rotation(rot[1], 4, 'Y') @ Matrix.Rotation(rot[0], 4, 'X')
        if at is not None:
            m = at @ m
        return self._add(verts, faces, color, m, jitter, **kw)

    def tube(self, a, b, r, color, seg=6, **kw):
        """cilindro da un punto a un altro"""
        a, b = Vector(a), Vector(b)
        d = b - a
        q = Vector((0, 0, 1)).rotation_difference(d.normalized())
        m = Matrix.Translation(a) @ q.to_matrix().to_4x4()
        return self.cyl(0, 0, 0, d.length, r, color, seg=seg, at=m, **kw)

    def blob(self, x, y, z, rx, ry, rz, color, seg=7, rings=4, jitter=0.0, **kw):
        """palla schiacciata (low poly)"""
        verts, faces = [(0, 0, -rz)], []
        for i in range(1, rings):
            t = math.pi * i / rings
            for j in range(seg):
                a = 2 * math.pi * j / seg
                verts.append((math.sin(t) * math.cos(a) * rx, math.sin(t) * math.sin(a) * ry, -math.cos(t) * rz))
        verts.append((0, 0, rz))
        top = len(verts) - 1
        for j in range(seg):
            faces.append((0, 1 + (j + 1) % seg, 1 + j))
        for i in range(rings - 2):
            for j in range(seg):
                a0 = 1 + i * seg + j
                a1 = 1 + i * seg + (j + 1) % seg
                faces.append((a0, a1, a1 + seg, a0 + seg))
        last = 1 + (rings - 2) * seg
        for j in range(seg):
            faces.append((last + j, last + (j + 1) % seg, top))
        return self._add(verts, faces, color, Matrix.Translation((x, y, z)), jitter, **kw)

    def make(self, name, parent=None, collection=None):
        me = bpy.data.meshes.new(name)
        bmesh.ops.remove_doubles(self.bm, verts=self.bm.verts, dist=0.0001) if False else None
        self.bm.to_mesh(me)
        attr = me.color_attributes.new('Col', 'FLOAT_COLOR', 'CORNER')
        for poly, face in zip(me.polygons, self.bm.faces):
            c = self.cols.get(face, (1, 1, 1))
            for li in poly.loop_indices:
                attr.data[li].color = (s2l(c[0]), s2l(c[1]), s2l(c[2]), 1)
        me.color_attributes.active_color = attr
        for p in me.polygons:
            p.use_smooth = False
        self.bm.free()
        ob = bpy.data.objects.new(name, me)
        (collection or bpy.context.scene.collection).objects.link(ob)
        if parent:
            ob.parent = parent
        return ob


def empty(name, loc=(0, 0, 0), parent=None, collection=None):
    e = bpy.data.objects.new(name, None)
    e.empty_display_size = 0.2
    (collection or bpy.context.scene.collection).objects.link(e)
    e.location = loc
    if parent:
        e.parent = parent
    return e


def collider(name, x0, x1, y0, y1, z0, z1, parent, collection=None):
    me = bpy.data.meshes.new(name)
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    bm.to_mesh(me)
    bm.free()
    ob = bpy.data.objects.new(name, me)
    (collection or bpy.context.scene.collection).objects.link(ob)
    ob.parent = parent
    ob.location = ((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)
    ob.scale = (x1 - x0, y1 - y0, z1 - z0)
    ob.display_type = 'WIRE'
    return ob


def new_file():
    bpy.ops.wm.read_homefile(use_empty=True)


def root(name, x=0.0, collection_name=None):
    col = bpy.data.collections.new(collection_name or name)
    bpy.context.scene.collection.children.link(col)
    r = empty(name, (0, 0, 0), None, col)
    r['riga_x'] = x
    return r, col


def lay_out():
    """mette le varianti in fila per guardarle (l'esportazione le riporta nell'origine)"""
    for o in bpy.data.objects:
        if o.parent is None and 'riga_x' in o:
            o.location.x = o['riga_x']


def export_all(folder, asset_id):
    os.makedirs(folder, exist_ok=True)
    out = []
    for r in [o for o in bpy.data.objects if o.parent is None and 'riga_x' in o]:
        loc = r.location.copy()
        r.location = (0, 0, 0)
        bpy.context.view_layer.update()
        for o in bpy.context.view_layer.objects:
            o.select_set(False)
        for o in [r] + list(r.children_recursive):
            o.select_set(True)
        path = os.path.join(folder, r.name + '.glb')
        win = bpy.context.window_manager.windows[0]
        area = next((a for a in win.screen.areas if a.type == 'VIEW_3D'), win.screen.areas[0])
        with bpy.context.temp_override(window=win, area=area, scene=bpy.context.scene,
                                       view_layer=bpy.context.view_layer, active_object=r):
            bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', use_selection=True, export_yup=True,
                                      export_vertex_color='ACTIVE', export_materials='NONE', export_extras=False)
        r.location = loc
        out.append((r.name, os.path.getsize(path)))
    bpy.context.view_layer.update()
    win = bpy.context.window_manager.windows[0]
    with bpy.context.temp_override(window=win):
        bpy.ops.wm.save_as_mainfile(filepath=os.path.join(folder, asset_id + '.blend'))
    return out


def tris(prefix=None):
    n = 0
    for o in bpy.data.objects:
        if o.type == 'MESH' and not o.name.startswith('col_'):
            n += sum(len(p.vertices) - 2 for p in o.data.polygons)
    return n
