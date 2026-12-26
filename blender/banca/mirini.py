# I mirini del colpo (docs/colpo-banca.md): il red dot della pistola e l'olografico della mitraglietta.
# Coordinate di Blender: davanti +y (nel gioco −z), alto +z, origine dove si appoggiano sull'arma.
# `pezzo_reticolo` è il segno acceso nella lente: il gioco lo sposta sulla linea dello sguardo (viewmodel.ts).
# Si lancia senza finestra: blender -b --factory-startup --python blender/banca/mirini.py
import math
import os
import bmesh
import bpy

BLACK = (0.05, 0.05, 0.06)
DARK = (0.12, 0.125, 0.14)
STEEL = (0.3, 0.32, 0.35)
BRASS = (0.7, 0.52, 0.2)
RED = (1.0, 0.05, 0.03)


def material():
    m = bpy.data.materials.get('mirini') or bpy.data.materials.new('mirini')
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    out = nt.nodes.new('ShaderNodeOutputMaterial')
    bsdf = nt.nodes.new('ShaderNodeBsdfPrincipled')
    col = nt.nodes.new('ShaderNodeVertexColor')
    col.layer_name = 'Color'
    nt.links.new(col.outputs['Color'], bsdf.inputs['Base Color'])
    nt.links.new(bsdf.outputs['BSDF'], out.inputs['Surface'])
    return m


class Pezzo:
    def __init__(self):
        self.bm = bmesh.new()
        self.col = self.bm.loops.layers.float_color.new('Color')

    def paint(self, faces, c):
        for f in faces:
            for lo in f.loops:
                lo[self.col] = (*c, 1)

    def poly(self, pts, y0, y1, c):
        """una sagoma sul piano x-z, spessa da y0 a y1"""
        a = [self.bm.verts.new((x, y0, z)) for x, z in pts]
        b = [self.bm.verts.new((x, y1, z)) for x, z in pts]
        n = len(pts)
        fs = [self.bm.faces.new(a), self.bm.faces.new(b[::-1])]
        fs += [self.bm.faces.new((a[i], b[i], b[(i + 1) % n], a[(i + 1) % n])) for i in range(n)]
        self.paint(fs, c)

    def box(self, x0, x1, y0, y1, z0, z1, c, b=0.0):
        """scatola con gli spigoli smussati di b (visti da dietro)"""
        pts = [(x0 + b, z0), (x1 - b, z0), (x1, z0 + b), (x1, z1 - b), (x1 - b, z1), (x0 + b, z1), (x0, z1 - b), (x0, z0 + b)]
        self.poly(pts if b else [(x0, z0), (x1, z0), (x1, z1), (x0, z1)], y0, y1, c)

    def frame(self, w, h, t, r, zc, y0, y1, c):
        """la cornice della lente: buco w × h centrato a zc, spessa t, angoli tondi r"""
        def ring(hw, hh, rr):
            pts = []
            for k, (sx, sz) in enumerate(((1, 1), (-1, 1), (-1, -1), (1, -1))):
                for i in range(5):
                    a = math.pi / 2 * (k + i / 4)
                    pts.append((sx * (hw - rr) + rr * math.cos(a), zc + sz * (hh - rr) + rr * math.sin(a)))
            return pts
        inn, out = ring(w / 2, h / 2, r), ring(w / 2 + t, h / 2 + t, r + t)
        n = len(inn)
        v = {(k, y): [self.bm.verts.new((x, yy, z)) for x, z in p] for k, p in (('i', inn), ('o', out)) for y, yy in ((0, y0), (1, y1))}
        fs = []
        for i in range(n):
            j = (i + 1) % n
            fs.append(self.bm.faces.new((v['o', 0][i], v['o', 0][j], v['i', 0][j], v['i', 0][i])))
            fs.append(self.bm.faces.new((v['i', 1][i], v['i', 1][j], v['o', 1][j], v['o', 1][i])))
            fs.append(self.bm.faces.new((v['o', 1][i], v['o', 1][j], v['o', 0][j], v['o', 0][i])))
            fs.append(self.bm.faces.new((v['i', 0][i], v['i', 0][j], v['i', 1][j], v['i', 1][i])))
        self.paint(fs, c)

    def knob(self, x0, x1, y, z, r, c, seg=12):
        """una rotella col perno lungo x"""
        ps = [(y + r * math.cos(math.tau * i / seg), z + r * math.sin(math.tau * i / seg)) for i in range(seg)]
        a = [self.bm.verts.new((x0, p, q)) for p, q in ps]
        b = [self.bm.verts.new((x1, p, q)) for p, q in ps]
        fs = [self.bm.faces.new(a), self.bm.faces.new(b[::-1])]
        fs += [self.bm.faces.new((a[i], b[i], b[(i + 1) % seg], a[(i + 1) % seg])) for i in range(seg)]
        self.paint(fs, c)

    def disc(self, r0, r1, y, z, c, seg=20):
        """un cerchio (r0 = 0) o un anello che guarda chi spara"""
        ring = lambda r: [self.bm.verts.new((r * math.sin(math.tau * i / seg), y, z + r * math.cos(math.tau * i / seg))) for i in range(seg)]
        o = ring(r1)
        if r0:
            i_ = ring(r0)
            fs = [self.bm.faces.new((o[k], o[(k + 1) % seg], i_[(k + 1) % seg], i_[k])) for k in range(seg)]
        else:
            fs = [self.bm.faces.new(o)]
        self.paint(fs, c)
        return fs

    def make(self, name, root, col, normals=True):
        if normals:
            bmesh.ops.recalc_face_normals(self.bm, faces=self.bm.faces)
        else:
            self.bm.normal_update()
            bmesh.ops.reverse_faces(self.bm, faces=[f for f in self.bm.faces if f.normal.y > 0])
        me = bpy.data.meshes.new(name)
        self.bm.to_mesh(me)
        self.bm.free()
        me.materials.append(material())
        me.color_attributes.active_color = me.color_attributes['Color']
        o = bpy.data.objects.new(name, me)
        o.parent = root
        col.objects.link(o)


def start(name):
    col = bpy.data.collections.new(name)
    bpy.context.scene.collection.children.link(col)
    root = bpy.data.objects.new(name, None)
    root.empty_display_size = 0.01
    col.objects.link(root)
    return root, col


def reticolo(d, root, col, y, z):
    """il segno rosso, col perno al centro della lente"""
    e = bpy.data.objects.new('pezzo_reticolo', None)
    e.location = (0, y, z)
    e.empty_display_size = 0.005
    e.parent = root
    col.objects.link(e)
    d.make('luce_punto', e, col, False)


def mirino9():
    """red dot aperto per il carrello della pistola: la lente sta 26 mm sopra il carrello. Lente e segno sono grandi apposta: il filtro VHS si mangia i dettagli"""
    root, col = start('mirino9')
    p = Pezzo()
    z = 0.026
    p.box(-0.012, 0.012, -0.022, 0.022, -0.002, 0.005, DARK, 0.002)
    p.box(-0.0135, 0.0135, -0.004, 0.02, 0.005, 0.0085, BLACK, 0.0015)
    p.frame(0.042, 0.034, 0.003, 0.009, z, 0.008, 0.016, BLACK)
    for s in (-1, 1):  # le spalle che tengono la cornice
        p.box(*sorted((s * 0.0125, s * 0.0235)), -0.002, 0.014, 0.003, 0.016, DARK, 0.001)
    p.box(-0.005, 0.005, -0.019, -0.009, 0.005, 0.0075, STEEL, 0.001)  # il led
    p.knob(0.0235, 0.026, 0.005, 0.0095, 0.0035, BRASS)
    for x in (-0.0085, 0.0085):
        p.box(x - 0.0018, x + 0.0018, -0.018, -0.0145, 0.005, 0.006, STEEL)
    p.make('mirino', root, col)
    d = Pezzo()
    d.disc(0, 0.0024, 0, 0, RED, 16)
    reticolo(d, root, col, 0.012, z)


def olografico9():
    """olografico squadrato per la slitta della mitraglietta: cerchio e punto, lente a 35 mm"""
    root, col = start('olografico9')
    p = Pezzo()
    z = 0.035
    p.box(-0.017, 0.017, -0.04, 0.038, -0.003, 0.006, DARK, 0.002)
    p.box(-0.0275, 0.0275, 0.004, 0.036, 0.002, 0.0065, DARK, 0.001)  # il piatto sotto la lente
    for y in (-0.03, 0.022):  # i morsetti sulla slitta
        p.box(-0.0195, 0.0195, y, y + 0.009, -0.006, 0.004, STEEL, 0.001)
    p.knob(0.0195, 0.0245, -0.0255, -0.001, 0.0055, BRASS)
    p.box(-0.0165, 0.0165, -0.04, 0.008, 0.006, 0.0145, BLACK, 0.003)  # la scatola delle pile
    for x in (-0.008, 0.0, 0.008):
        p.box(x - 0.0028, x + 0.0028, -0.0415, -0.04, 0.008, 0.0125, STEEL)
    p.frame(0.048, 0.037, 0.0035, 0.005, z, 0.008, 0.032, BLACK)
    for s in (-1, 1):  # le guance di lamiera ai lati
        p.box(*sorted((s * 0.0272, s * 0.03)), 0.004, 0.036, 0.004, 0.058, DARK, 0.001)
    p.box(-0.03, 0.03, 0.01, 0.03, 0.0572, 0.0602, DARK, 0.0012)
    p.make('mirino', root, col)
    d = Pezzo()
    d.disc(0, 0.002, 0, 0, RED, 16)
    d.disc(0.0095, 0.0113, 0, 0, RED, 32)
    for a in range(4):  # le quattro tacche fuori dal cerchio
        x, q = math.sin(math.tau * a / 4), math.cos(math.tau * a / 4)
        k = [d.bm.verts.new((x * r + q * w, 0, q * r - x * w)) for r, w in ((0.0113, 0.0009), (0.0113, -0.0009), (0.0148, -0.0009), (0.0148, 0.0009))]
        d.paint([d.bm.faces.new(k)], RED)
    reticolo(d, root, col, 0.02, z)


def fai(out):
    for f in (mirino9, olografico9):
        name = f.__name__
        bpy.ops.wm.read_factory_settings(use_empty=True)
        f()
        path = os.path.join(out, name)
        os.makedirs(path, exist_ok=True)
        bpy.ops.export_scene.gltf(filepath=os.path.join(path, name + '.glb'), export_format='GLB', export_vertex_color='ACTIVE')
        bpy.context.preferences.filepaths.save_version = 0
        bpy.ops.wm.save_as_mainfile(filepath=os.path.join(path, name + '.blend'), compress=True)


if __name__ == '__main__' and bpy.app.background:
    fai(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
