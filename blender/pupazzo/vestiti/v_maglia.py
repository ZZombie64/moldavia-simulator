# maglietta, righe e stampe
import bpy, bmesh, math, sys, os
sys.path.insert(0, os.path.dirname(__file__))
from attrezzi import *
from mathutils import Vector, Matrix

SHIRT_BASE = (0.9, 0.9, 0.88)
# le fasce blu della maglietta a righe: (sotto, sopra) a coppie, dal basso
STRIPES = [0.785, 0.815, 0.85, 0.88, 0.915, 0.945, 0.98, 1.01, 1.045, 1.075, 1.11, 1.14]

def close(a, b, t=0.035): return all(abs(x - y) < t for x, y in zip(a, b))

def rim(bm, depth, color):
    """bordo di stoffa: i lati aperti si ripiegano verso dentro di `depth`, così il pezzo ha spessore"""
    bm.normal_update()
    edges = [e for e in bm.edges if e.is_boundary]
    vn = {v: v.normal.copy() for e in edges for v in e.verts}
    r = bmesh.ops.extrude_edge_only(bm, edges=edges)
    newv = [g for g in r['geom'] if isinstance(g, bmesh.types.BMVert)]
    newf = [g for g in r['geom'] if isinstance(g, bmesh.types.BMFace)]
    # i vertici nuovi sono copie: si spostano verso dentro con la normale del vertice da cui vengono
    for f in newf:
        set_fcol(bm, f, color)
    for v in newv:
        src = next((e.other_vert(v) for e in v.link_edges if e.other_vert(v) in vn), None)
        if src: v.co = src.co - vn[src] * depth

def maglietta():
    body = bpy.data.objects['Corpo']
    bm = bm_from(body)
    # i colori del corpo, come stanno nel file (lineari), portati a sRGB come li legge bm_from
    stripeW, stripeB, skin = (srgb(c + (1,)) for c in ((0.69, 0.67, 0.6), (0.01, 0.03, 0.17), (0.75, 0.39, 0.23)))
    keep = set()
    for f in bm.faces:
        c, ce = fcol(bm, f), f.calc_center_median()
        if close(c, stripeW) or close(c, stripeB): keep.add(f)
        elif close(c, skin) and 0.97 < ce.z < 1.215 and abs(ce.x) > 0.14: keep.add(f)   # maniche corte
    bmesh.ops.delete(bm, geom=[f for f in bm.faces if f not in keep], context='FACES')
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS')
    for f in bm.faces: set_fcol(bm, f, SHIRT_BASE)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    subdivide(bm)
    # l'orlo: un taglio pulito 4 cm sotto la cintura dei jeans (la maglietta sta fuori dai pantaloni)
    h = rim_height('Pantaloni_Jeans')
    bm.faces.ensure_lookup_table()
    cut = [f for f in bm.faces if f.calc_center_median().z < h(math.atan2(f.calc_center_median().y, f.calc_center_median().x)) - 0.04]
    bmesh.ops.delete(bm, geom=cut, context='FACES')
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS')
    o = mesh_obj('Maglietta', bm, mat_from='Giacca_Tuta')
    o.matrix_parent_inverse = RIG().matrix_world.inverted()
    bpy.context.view_layer.update()
    print('APPOGGIO maglietta', settle2(o, 0.007))
    # righe dritte e orlo, dopo l'appoggio
    bm = bmesh.new(); bm.from_mesh(o.data)
    for z in STRIPES:
        bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(0, 0, z), plane_no=(0, 0, 1))
    nav = bm.faces.layers.int.get('navy') or bm.faces.layers.int.new('navy')
    for f in bm.faces:
        ce = f.calc_center_median()
        f[nav] = 1 if (abs(ce.x) < 0.24 and any(a < ce.z < b for a, b in zip(STRIPES[::2], STRIPES[1::2]))) else 0
        if any(e.is_boundary for e in f.edges): set_fcol(bm, f, tuple(x * 0.82 for x in SHIRT_BASE))
    bm.to_mesh(o.data); bm.free()
    surface_weights(o, ['Corpo', 'Pantaloni_Jeans'], smooth=2)
    return o

def stampa_righe():
    """le righe blu: le facce della maglietta che erano righe, copiate 2 mm più in fuori, coi pesi uguali"""
    shirt = bpy.data.objects['Maglietta']
    me = shirt.data
    nav = me.attributes['navy'].data
    bm = bmesh.new(); bm.from_mesh(me); bm.transform(shirt.matrix_world)
    bm.verts.ensure_lookup_table(); bm.faces.ensure_lookup_table()
    idx = bm.verts.layers.int.new('src')
    for v in bm.verts: v[idx] = v.index
    navl = bm.faces.layers.int['navy']
    bmesh.ops.delete(bm, geom=[f for f in bm.faces if not f[navl] or any(e.is_boundary for e in f.edges) and False], context='FACES')
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS')
    bm.normal_update()
    for v in bm.verts: v.co += v.normal * 0.0015
    for f in bm.faces: set_fcol(bm, f, (0.12, 0.2, 0.55))
    bm.verts.index_update()
    mapping = [v[idx] for v in bm.verts]
    o = mesh_obj('Stampa_Righe', bm)
    o.matrix_parent_inverse = RIG().matrix_world.inverted()
    copy_weights_by_index(o, shirt, mapping)
    return o

def project_onto(o, target, offset):
    """incolla il pezzo sulla superficie di target, proiettando dritto avanti/indietro (asse y)"""
    tree_o = bpy.data.objects[target]
    dg = bpy.context.evaluated_depsgraph_get()
    from mathutils.bvhtree import BVHTree
    t = BVHTree.FromObject(tree_o, dg)
    inv = tree_o.matrix_world.inverted()
    for v in o.data.vertices:
        p = o.matrix_world @ v.co
        side = 1 if p.y > 0 else -1
        start = Vector((p.x, side * 0.6, p.z))
        hit, nor, i, d = t.ray_cast(inv @ start, Vector((0, -side, 0)))
        if hit is None: continue
        w = tree_o.matrix_world @ hit
        n = (tree_o.matrix_world.to_3x3() @ nor).normalized()
        v.co = o.matrix_world.inverted() @ (w + n * offset)

def flat_shape(name, polys, colors, at, cuts=3):
    bm = bmesh.new()
    for i, pts in enumerate(polys):
        f = bm.faces.new([bm.verts.new(at @ Vector((x, 0, z))) for x, z in pts])
    for k in ('cr', 'cg', 'cb'): bm.faces.layers.float.new(k)
    for i, f in enumerate(bm.faces): set_fcol(bm, f, colors[i])
    bmesh.ops.subdivide_edges(bm, edges=bm.edges[:], cuts=cuts, use_grid_fill=True)
    bmesh.ops.triangulate(bm, faces=bm.faces[:])
    o = mesh_obj(name, bm)
    o.matrix_parent_inverse = RIG().matrix_world.inverted()
    return o

def text_shape(name, body, size, at, color):
    cu = bpy.data.curves.new(name + '_t', 'FONT'); cu.body = body; cu.size = size
    cu.align_x = 'CENTER'; cu.align_y = 'CENTER'; cu.resolution_u = 3
    tob = bpy.data.objects.new(name + '_t', cu); bpy.context.scene.collection.objects.link(tob)
    bpy.context.view_layer.update()
    me = bpy.data.meshes.new_from_object(tob.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    bpy.data.objects.remove(tob); bpy.data.curves.remove(cu)
    bm = bmesh.new(); bm.from_mesh(me); bpy.data.meshes.remove(me)
    bmesh.ops.triangulate(bm, faces=bm.faces[:])
    # lettere troppo lunghe si spezzano, se no non seguono la curva
    bmesh.ops.subdivide_edges(bm, edges=[e for e in bm.edges if e.calc_length() > 0.012], cuts=1)
    bmesh.ops.triangulate(bm, faces=bm.faces[:])
    bmesh.ops.transform(bm, matrix=at @ Matrix.Rotation(math.pi / 2, 4, 'X'), verts=bm.verts[:])
    for k in ('cr', 'cg', 'cb'): bm.faces.layers.float.new(k)
    for f in bm.faces: set_fcol(bm, f, color)
    o = mesh_obj(name, bm)
    o.matrix_parent_inverse = RIG().matrix_world.inverted()
    return o

FRONT = Matrix.Translation((0, -0.6, 0))
BACK = Matrix(((-1, 0, 0, 0), (0, 1, 0, 0.6), (0, 0, 1, 0), (0, 0, 0, 1)))

def star(cx, cz, r0, r1, n=5):
    return [(cx + (r0 if i % 2 == 0 else r1) * math.cos(math.pi / 2 + math.pi * i / n),
             cz + (r0 if i % 2 == 0 else r1) * math.sin(math.pi / 2 + math.pi * i / n)) for i in range(2 * n)]

def stampe():
    # la stella: cinque punte, ognuna un triangolo col centro, così si suddivide bene
    pts = star(0, 1.0, 0.075, 0.032)
    tris = [[(0, 1.0), pts[i], pts[(i + 1) % 10]] for i in range(10)]
    s = flat_shape('Stampa_Stella', tris, [(0.98, 0.8, 0.1)] * 10, FRONT, cuts=2)
    project_onto(s, 'Maglietta', 0.0025)
    surface_weights(s, ['Maglietta'])
    t = text_shape('Stampa_Scritta', 'CHISINAU 96', 0.05, FRONT @ Matrix.Translation((0, 0, 1.02)), (0.75, 0.12, 0.1))
    # la scritta sta sopra la stella: la stella è un'altra stampa, non si vedono mai insieme
    project_onto(t, 'Maglietta', 0.0025)
    surface_weights(t, ['Maglietta'])

def build_maglia():
    maglietta()
    print('SPINTA maglietta', push_out('Maglietta', ['Corpo', 'Pantaloni_Jeans'], 0.004, iters=4, cap=0.02))
    stampa_righe()
    stampe()
    for n in ('Maglietta', 'Stampa_Righe', 'Stampa_Stella', 'Stampa_Scritta'): bake_colors(bpy.data.objects[n])
