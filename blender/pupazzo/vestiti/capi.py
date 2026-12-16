# I vestiti del pupazzo, rifatti semplici (guscio.py): maglietta, giacche, cappotto, Navi.
import bpy, bmesh, math, sys, os
sys.path.insert(0, os.path.dirname(__file__))
from guscio import *
from mathutils import Vector

SHIRT = (0.9, 0.9, 0.88)
JACKET = (0.13, 0.2, 0.52)
def shade(c, k): return tuple(x * k for x in c)

def body_sets():
    """vertici del Corpo: busto (il pezzo grande da 0.67 a 1.22) e braccia (i due tubi, senza mani)"""
    o = bpy.data.objects['Corpo']
    torso, arms = set(), set()
    for comp in components(o):
        zs = [o.data.vertices[i].co.z for i in comp]
        if min(zs) > 0.64 and max(zs) < 1.23 and len(comp) >= 40:
            cx = sum(o.data.vertices[i].co.x for i in comp) / len(comp)
            (arms if abs(cx) > 0.2 else torso).update(comp)
    return torso, arms

TORSO, ARMS = body_sets()

def waist():
    """altezza della cintura dei jeans tutt'attorno (36 spicchi, lisciata): il bordo più alto lontano dall'asse"""
    j = bpy.data.objects['Pantaloni_Jeans']
    top = [0.0] * 36
    for v in j.data.vertices:
        p = j.matrix_world @ v.co
        if p.z > 0.6 and math.hypot(p.x, p.y) > 0.1:
            k = int((math.atan2(p.y, p.x) + math.pi) / (2 * math.pi) * 36) % 36
            top[k] = max(top[k], p.z)
    for k in range(36):
        if top[k] == 0: top[k] = max(top)
    for _ in range(4): top = [(top[k - 1] + 2 * top[k] + top[(k + 1) % 36]) / 4 for k in range(36)]
    def h(p):
        a = (math.atan2(p.y, p.x) + math.pi) / (2 * math.pi) * 36 - 0.5
        k = int(math.floor(a)); t = a - k
        return top[k % 36] * (1 - t) + top[(k + 1) % 36] * t
    return h

WAIST = waist()

def on_body(sel, rule):
    def k(c, n, vs):
        return all(i in sel for i in vs) and rule(c, any(i in ARMS for i in vs))
    return k

import forma, attrezzi

def ring_torso(name, gap, drop, top=1.21, n_ang=48, rows=36, unders_extra=(), open_w=0.0):
    """busto liscio ad anelli: per ogni anello e angolo il punto più esterno di busto e cintura, più `gap`;
    l'orlo segue la cintura dei jeans `drop` metri più giù. Pesi dalla pelle sotto."""
    tmp = copy_part('Corpo', '_busto', on_body(TORSO, lambda c, arm: True))
    vs = [v.co.copy() for v in tmp.data.vertices]
    tree = forma.BVHTree.FromPolygons(vs + [bpy.data.objects['Pantaloni_Jeans'].matrix_world @ v.co for v in bpy.data.objects['Pantaloni_Jeans'].data.vertices],
                                      [tuple(p.vertices) for p in tmp.data.polygons] +
                                      [tuple(len(vs) + i for i in p.vertices) for p in bpy.data.objects['Pantaloni_Jeans'].data.polygons])
    up = Vector((0, 0, 1)); u, v = forma.frame(up)
    ang = lambda j: 2 * math.pi * j / n_ang
    dirv = lambda a: u * math.cos(a) + v * math.sin(a)
    hem = [WAIST(dirv(ang(j))) - drop for j in range(n_ang)]
    centers = [[Vector((0, 0.02, hem[j] + (top - hem[j]) * i / (rows - 1))) for j in range(n_ang)] for i in range(rows)]
    step = (top - min(hem)) / (rows - 1)
    pts, _ = forma.shell(centers, [up] * rows, n_ang, tree, gap, iters=160, jitter=(-step / 3, step / 3, -step / 6, step / 6), pin_last=True)
    bm, F, V = forma.grid_bm(pts)
    if open_w:   # giacca aperta davanti: si vede quello che c'è sotto
        cut = [f for f in bm.faces if f.calc_center_median().y < 0 and abs(f.calc_center_median().x) < open_w]
        bmesh.ops.delete(bm, geom=cut, context='FACES')
        bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS')
    o = copy_part('Corpo', name, lambda c, n, vs: False)
    bm.to_mesh(o.data); bm.free()
    attrezzi.surface_weights(o, ['_busto', 'Pantaloni_Jeans'], smooth=2)
    bpy.data.objects.remove(tmp, do_unlink=True)
    # il guscio ad anelli sta già fuori da solo: nessuna spinta in più (sugli scalini sottili accartoccia)
    return o

def garment(name, torso_rule, sleeve_rule, gap, levels=1, drop=0.035, unders_extra=(), open_w=0.0):
    """busto ad anelli e maniche copiate dalle braccia, ognuna appoggiata solo sul suo braccio"""
    t = ring_torso(name + '_b', gap, drop, unders_extra=unders_extra, open_w=open_w)
    parts = [t]
    for s in (1, -1):
        side = {i for i in ARMS if s * bpy.data.objects['Corpo'].data.vertices[i].co.x > 0}
        a = copy_part('Corpo', f'{name}_m{s}', on_body(side, lambda c, arm: sleeve_rule(c)))
        inflate(a, gap, [('Corpo', side)], gap=gap)
        parts.append(a)
    return join(parts, name)

WHITE = (0.92, 0.92, 0.9)
YELLOW = (0.98, 0.82, 0.12)

def side_of(n, c):
    """faccia di una manica sul lato di fuori (lontano dal busto)"""
    return abs(c.x) > 0.37 and c.z < 1.12 and n.x * (1 if c.x > 0 else -1) > 0.93     # il busto non arriva a 0.37

def maglietta(mat):
    o = garment('Maglietta', None, lambda c: c.z > 0.96, 0.006)
    paint(o, lambda c, n: shade(SHIRT, 0.86) if c.z > 1.195 or (abs(c.x) > 0.3 and c.z < 0.985) else SHIRT)
    set_material(o, mat)
    return o

def stampe(mat):
    import v_maglia
    from v_maglia import STRIPES
    # righe: la maglietta tagliata alle altezze delle righe, tenute solo le fasce blu, un filo più in fuori
    src = bpy.data.objects['Maglietta']
    o = src.copy(); o.data = src.data.copy(); o.name = o.data.name = 'Stampa_Righe'
    bpy.data.collections['Vestiti'].objects.link(o)
    bm = bmesh.new(); bm.from_mesh(o.data)
    for z in STRIPES:
        bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(0, 0, z), plane_no=(0, 0, 1))
    bands = list(zip(STRIPES[::2], STRIPES[1::2]))
    drop = [f for f in bm.faces if not any(a < f.calc_center_median().z < b for a, b in bands)]
    bmesh.ops.delete(bm, geom=drop, context='FACES')
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS')
    bm.normal_update()
    for v in bm.verts: v.co += v.normal * 0.0015
    bm.to_mesh(o.data); bm.free()
    paint(o, lambda c, n: (0.12, 0.18, 0.45)); set_material(o, mat)
    v_maglia.stampe()
    for n in ('Stampa_Stella', 'Stampa_Scritta'):
        attrezzi.bake_colors(bpy.data.objects[n]); set_material(bpy.data.objects[n], mat)

def jacket(mat, name, gap, drop=0.06, stripes=None, rib=False, open_w=0.075):
    o = garment(name, None, lambda c: c.z > 0.70, gap, drop=drop, open_w=open_w)
    def col(c, n):
        if c.z > 1.2: return shade(JACKET, 0.75)                       # colletto
        if abs(c.x) > 0.2 and c.z < 0.745: return shade(JACKET, 0.75)   # polsini
        if rib and abs(c.x) < 0.22 and c.z < WAIST(c) - drop + 0.035: return shade(JACKET, 0.75)  # fascia in fondo
        if stripes and side_of(n, c): return stripes
        if c.y < 0 and abs(c.x) < open_w + 0.025: return shade(JACKET, 0.7)   # bordo dell'apertura
        return JACKET
    paint(o, col); set_material(o, mat)
    return o

def falde(mat):
    """le falde del cappotto: le cosce dei jeans, fianchi e dietro, un po' più larghe; seguono le gambe"""
    j = bpy.data.objects['Pantaloni_Jeans']
    legs = set()
    for comp in components(j):
        zs = [j.data.vertices[i].co.z for i in comp]
        if min(zs) < 0.3: legs.update(comp)
    def keep(c, n, vs):
        if not all(i in legs for i in vs) or c.z < 0.42: return False
        cx = 0.14 if c.x > 0 else -0.14
        return (c.y - 0.0) > -0.02 or abs(c.x) > abs(cx) + 0.04      # niente davanti: il cappotto è aperto
    o = copy_part('Pantaloni_Jeans', 'Giacca_Cappotto_falde', keep)
    subdivide(o, 1)
    inflate(o, 0.03, ['Pantaloni_Jeans'], gap=0.028, smooth_iters=4, presmooth=4, do_cover=False)
    paint(o, lambda c, n: shade(JACKET, 0.75) if c.z < 0.47 else JACKET); set_material(o, mat)
    t = o.copy(); t.data = o.data.copy(); t.name = t.data.name = 'Giacca_Cappotto_tasche'
    bpy.data.collections['Vestiti'].objects.link(t)
    bm = bmesh.new(); bm.from_mesh(t.data); bm.normal_update()
    drop = [f for f in bm.faces if not (0.55 < f.calc_center_median().z < 0.64 and abs(f.normal.x) > 0.6)]
    bmesh.ops.delete(bm, geom=drop, context='FACES')
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS')
    for v in bm.verts: v.co += v.normal * 0.004
    bm.to_mesh(t.data); bm.free()
    paint(t, lambda c, n: shade(JACKET, 0.6))

def bottoni(mat, coat):
    from mathutils.bvhtree import BVHTree
    tree = BVHTree.FromPolygons([v.co for v in coat.data.vertices], [tuple(p.vertices) for p in coat.data.polygons])
    o = copy_part('Corpo', 'Giacca_Cappotto_bottoni', lambda c, n, vs: False)
    bm = bmesh.new()
    for z in (0.86, 0.96, 1.06):
        hit, nor, i, d = tree.ray_cast(Vector((0.115, -0.6, z)), Vector((0, 1, 0)))   # sul lembo, non sull'apertura
        if hit is None: continue
        r = bmesh.ops.create_uvsphere(bm, u_segments=10, v_segments=6, radius=0.013)
        for v in r['verts']:
            v.co.y *= 0.45
            v.co += hit + nor * 0.004
    bm.to_mesh(o.data); bm.free()
    attrezzi.surface_weights(o, [coat.name])
    paint(o, lambda c, n: (0.2, 0.13, 0.08)); set_material(o, mat)

def navi(mat, j):
    import v_maglia
    from mathutils import Matrix
    t = v_maglia.text_shape('Giacca_Navi_scritta', 'NAVI MOLDAVIA', 0.052, v_maglia.BACK @ Matrix.Translation((0, 0, 1.0)), YELLOW)
    v_maglia.project_onto(t, j.name, 0.004)
    w, z0, z1 = 0.075, 0.8, 0.93
    bands = [[(-1.5 * w, z0), (-0.5 * w, z0), (-0.5 * w, z1), (-1.5 * w, z1)], [(-0.5 * w, z0), (0.5 * w, z0), (0.5 * w, z1), (-0.5 * w, z1)], [(0.5 * w, z0), (1.5 * w, z0), (1.5 * w, z1), (0.5 * w, z1)]]
    cols = [(0.0, 0.25, 0.62), (0.98, 0.82, 0.0), (0.8, 0.08, 0.15)]
    f = v_maglia.flat_shape('Giacca_Navi_bandiera', bands, cols, v_maglia.BACK)
    v_maglia.project_onto(f, j.name, 0.003)
    zc = (z0 + z1) / 2
    e = v_maglia.flat_shape('Giacca_Navi_stemma', [[(-0.022, zc + 0.03), (0.022, zc + 0.03), (0.022, zc - 0.01), (0, zc - 0.035), (-0.022, zc - 0.01)]], [(0.55, 0.33, 0.12)], v_maglia.BACK)
    v_maglia.project_onto(e, j.name, 0.005)
    small = [[(x0 * 0.4 + 0.16, z0 * 0.4 + 0.65), (x1 * 0.4 + 0.16, z0 * 0.4 + 0.65), (x1 * 0.4 + 0.16, z1 * 0.4 + 0.65), (x0 * 0.4 + 0.16, z1 * 0.4 + 0.65)] for (x0, x1) in ((-1.5 * w, -0.5 * w), (-0.5 * w, 0.5 * w), (0.5 * w, 1.5 * w))]
    c = v_maglia.flat_shape('Giacca_Navi_petto', small, cols, v_maglia.FRONT)
    v_maglia.project_onto(c, j.name, 0.003)
    for o in (t, f, e, c):
        attrezzi.surface_weights(o, [j.name]); attrezzi.bake_colors(o); set_material(o, mat)
        for p in o.data.polygons: p.use_smooth = True

def build(only=None):
    # le parti del corpo si leggono adesso: le braccia possono essere appena state rifatte
    global TORSO, ARMS
    TORSO, ARMS = body_sets()
    mat = bpy.data.objects['Giacca_Tuta'].data.materials[0]
    for o in list(bpy.data.collections['Vestiti'].objects):
        me = o.data
        bpy.data.objects.remove(o, do_unlink=True)
        if me.users == 0: bpy.data.meshes.remove(me)
    maglietta(mat)
    tuta = jacket(mat, 'Giacca_Tuta', 0.018, stripes=WHITE)
    stampe(mat)
    jacket(mat, 'Giacca_Pelle', 0.02, open_w=0.1)
    jacket(mat, 'Giacca_Bomber', 0.036, rib=True, open_w=0.06)
    coat = jacket(mat, 'Giacca_Cappotto', 0.025, drop=0.09, open_w=0.085)
    falde(mat); bottoni(mat, coat)
    nv = jacket(mat, 'Giacca_Navi', 0.018, stripes=YELLOW)
    navi(mat, nv)
    # il gioco riconosce i pezzi dal nome: mesh e oggetto si chiamano uguali
    for o in bpy.data.collections['Vestiti'].objects: o.data.name = o.name

