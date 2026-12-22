# Le minigonne della berlina, rifatte sulla scocca vera (dentro berlina.blend).
# Le misure vengono dalla scocca (raggi sparati sui fianchi e sul muso):
#   fianco a y ±0,805, fondo della scocca a 20-22 cm da terra;
#   passaruota dietro da x -1,43 a -0,64, davanti da 0,99 a 1,78 (lati dritti fino a 35 cm, poi l'arco);
# I pezzi stanno a 18 cm da terra (blender/berlina/README.md, «Misure da non toccare»).
# Si lancia in Blender col file aperto: rifà le mesh degli oggetti che ci sono già (stessi nomi, materiali e colori)
# ed esporta il .glb. I paraurti li fa carrozzeria.py. Davanti = +x, sopra = +z (in gioco +y).
import math

import bmesh
import bpy

SIDE = 0.805  # il fianco della scocca
OUT = 0.845  # fin dove sporgono i pezzi: 4 cm fuori dal fianco
ARCH_R = (-1.43, -0.64)  # passaruota dietro, a livello del sottoporta
ARCH_F = (0.99, 1.78)  # passaruota davanti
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
    export('pezzo-scocca-minigonne-radice', base + '/pezzo-scocca/pezzo-scocca-minigonne.glb')
    bpy.ops.wm.save_mainfile()
