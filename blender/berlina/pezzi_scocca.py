# Paraurti e minigonne della berlina, rifatti sulla scocca vera (dentro berlina.blend).
# Le misure vengono dalla scocca (raggi sparati sui fianchi e sul muso):
#   fianco a y ±0,805, fondo della scocca a 20-22 cm da terra;
#   passaruota dietro da x -1,43 a -0,64, davanti da 0,99 a 1,78 (lati dritti fino a 35 cm, poi l'arco);
#   muso a x 2,025, angoli tondi: 2,025 fino a |y| 0,76, poi giù fino a 1,995 a |y| 0,80.
# I pezzi stanno a 18 cm da terra (blender/berlina/README.md, «Misure da non toccare»).
# Si lancia in Blender col file aperto: rifà le mesh degli oggetti che ci sono già (stessi nomi, materiali e colori)
# ed esporta i due .glb. Davanti = +x, sopra = +z (in gioco +y).
import math

import bmesh
import bpy

SIDE = 0.805  # il fianco della scocca
OUT = 0.845  # fin dove sporgono i pezzi: 4 cm fuori dal fianco
ARCH_R = (-1.43, -0.64)  # passaruota dietro, a livello del sottoporta
ARCH_F = (0.99, 1.78)  # passaruota davanti
NOSE = 2.025  # il muso
LIP = NOSE + 0.045  # fin dove arriva il labbro davanti
BOTTOM = 0.18  # da terra
# la sezione della minigonna (y, z): sotto la gomma nera, sopra la lamiera che sale e rientra nel fianco
SKIRT = [(0.76, 0.195), (0.832, 0.195), (OUT, 0.21), (OUT, 0.272), (SIDE, 0.318), (0.76, 0.318)]
RUBBER = [(0.775, BOTTOM), (0.835, BOTTOM), (0.835, 0.196), (0.775, 0.196)]


def mesh_of(name):
    """svuota la mesh di un oggetto che c'è già e la ridà come bmesh"""
    o = bpy.data.objects[name]
    bm = bmesh.new()
    return o, bm


def done(o, bm):
    col = tuple(o.data.color_attributes[0].data[0].color) if o.data.color_attributes else (1, 1, 1, 1)
    bm.to_mesh(o.data)
    bm.free()
    d = o.data
    while d.color_attributes:
        d.color_attributes.remove(d.color_attributes[0])
    a = d.color_attributes.new('Color', 'BYTE_COLOR', 'CORNER')
    for c in a.data:
        c.color = col
    d.color_attributes.active_color = a
    d.update()


def prism_x(bm, section, x0, x1, mirror=False):
    """una sezione (y, z) tirata lungo x da x0 a x1; mirror la porta sull'altro fianco"""
    s = -1 if mirror else 1
    a = [bm.verts.new((x0, s * y, z)) for y, z in section]
    b = [bm.verts.new((x1, s * y, z)) for y, z in section]
    n = len(section)
    faces = [a[::-1], b] if not mirror else [a, b[::-1]]
    for i in range(n):
        j = (i + 1) % n
        q = [a[i], a[j], b[j], b[i]]
        faces.append(q if not mirror else q[::-1])
    for f in faces:
        bm.faces.new(f)


def prism_z(bm, poly, z0, z1):
    """un contorno (x, y) in senso antiorario tirato su da z0 a z1"""
    a = [bm.verts.new((x, y, z0)) for x, y in poly]
    b = [bm.verts.new((x, y, z1)) for x, y in poly]
    n = len(poly)
    bm.faces.new(a[::-1])
    bm.faces.new(b)
    for i in range(n):
        j = (i + 1) % n
        bm.faces.new([a[i], a[j], b[j], b[i]])


def arc(cx, cy, r, a0, a1, n=6):
    return [(cx + r * math.cos(a0 + (a1 - a0) * k / n), cy + r * math.sin(a0 + (a1 - a0) * k / n)) for k in range(n + 1)]


def corners(front):
    """gli angoli tondi del muso visti da sopra, come la scocca (centro a x 1,985, |y| 0,76): il sinistro da dietro
    al davanti, il destro dal davanti a dietro"""
    r = front - 1.985
    left = arc(1.985, -0.76, r, -math.pi / 2, 0)
    right = arc(1.985, 0.76, r, 0, math.pi / 2)
    return left, right


def lip_outline(front, side, back, inner):
    """il labbro visto da sopra, in senso antiorario: ali sui fianchi da dietro (il passaruota), muso tondo davanti,
    e sotto la macchina rientra fino a x = inner"""
    left, right = corners(front)
    return [(back, -side)] + left + right + [(back, side), (back, side - 0.1), (inner, 0.7), (inner, -0.7), (back, -side + 0.1)]


def build_minigonne():
    x0, x1 = ARCH_R[1] + 0.005, ARCH_F[0] - 0.005
    o, bm = mesh_of('colore_carrozzeria.005')
    for m in (False, True):
        prism_x(bm, SKIRT, x0, x1, m)
    done(o, bm)
    o, bm = mesh_of('scocca.011')
    for m in (False, True):
        prism_x(bm, RUBBER, x0 + 0.01, x1 - 0.01, m)
    done(o, bm)


def build_paraurti():
    back = ARCH_F[1] + 0.005
    # la lamiera: il labbro sotto il muso, il bordo davanti che sale sul muso, le ali sui fianchi fino al passaruota
    o, bm = mesh_of('colore_carrozzeria.006')
    prism_z(bm, lip_outline(LIP, OUT, back, 1.88), 0.195, 0.235)
    # il bordo davanti: una fascia fra il muso e il labbro, alta fino a 27 cm
    ol, orr = corners(LIP)
    il, ir = corners(NOSE)
    band = ol + orr + ir[::-1] + il[::-1]
    prism_z(bm, band, 0.235, 0.275)
    for m in (False, True):
        prism_x(bm, SKIRT, back, 1.986, m)
    done(o, bm)
    # la gomma nera sotto, tutto lungo il bordo
    o, bm = mesh_of('scocca.012')
    prism_z(bm, lip_outline(LIP - 0.01, OUT - 0.01, back + 0.01, 1.9), BOTTOM, 0.196)
    done(o, bm)
    # due prese d'aria nere sul davanti del labbro
    o, bm = mesh_of('piatto_scocca.008')
    for s in (-1, 1):
        y0, y1 = sorted((s * 0.22, s * 0.55))
        prism_z(bm, [(LIP - 0.004, y0), (LIP + 0.003, y0), (LIP + 0.003, y1), (LIP - 0.004, y1)], 0.207, 0.226)
    done(o, bm)


def export(root, path):
    bpy.ops.object.select_all(action='DESELECT')
    r = bpy.data.objects[root]
    for o in [r, *r.children_recursive]:
        o.hide_set(False)
        o.select_set(True)
    bpy.context.view_layer.objects.active = r
    bpy.ops.export_scene.gltf(
        filepath=path,
        export_format='GLB',
        use_selection=True,
        export_yup=True,
        export_vertex_color='ACTIVE',
        export_materials='NONE',
        export_apply=True,
    )


def run(base):
    build_minigonne()
    build_paraurti()
    export('pezzo-scocca-minigonne-radice', base + '/pezzo-scocca/pezzo-scocca-minigonne.glb')
    export('pezzo-scocca-paraurti-radice', base + '/pezzo-scocca/pezzo-scocca-paraurti.glb')
    bpy.ops.wm.save_mainfile()
