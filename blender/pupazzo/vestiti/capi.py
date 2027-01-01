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

def upper(c): return ((abs(c.x) - 0.3) * 0.06 + c.y * 0.03 - (c.z - 1.12) * 0.24) / 0.249
def fore(c):  return ((abs(c.x) - 0.36) * 0.025 - (c.y - 0.03) * 0.035 - (c.z - 0.88) * 0.22) / 0.224
#: fin dove arriva la manica, misurato lungo il braccio: il bordo segue un anello del tubo e viene pari
SHORT = lambda c: upper(c) < 0.158
LONG = lambda c: fore(c) < 0.182

def garment(name, torso_rule, sleeve_rule, gap, levels=1, belly=None, drop=0.035, unders_extra=(), open_w=0.0):
    """busto ad anelli e maniche copiate dalle braccia, ognuna appoggiata solo sul suo braccio"""
    t = ring_torso(name + '_b', belly or gap, drop, unders_extra=unders_extra, open_w=open_w)
    parts = [t]
    for s in (1, -1):
        side = {i for i in ARMS if s * bpy.data.objects['Corpo'].data.vertices[i].co.x > 0}
        a = copy_part('Corpo', f'{name}_m{s}', on_body(side, lambda c, arm: sleeve_rule(c)))
        inflate(a, gap, [('Corpo', side)], gap=gap)
        # il bordo della manica finisce dritto: spingere in fuori la stoffa lo svasava attorno al polso (o al braccio)
        S_, A, B = Vector((s * 0.3, 0, 1.12)), Vector((s * 0.36, 0.03, 0.88)), Vector((s * 0.385, -0.005, 0.66))
        for v in a.data.vertices:
            t, k = fore(v.co) / 0.224, upper(v.co) / 0.249
            if t > 0.3: c, r = A.lerp(B, t), 0.058 - 0.012 * t
            elif sleeve_rule is SHORT and k > 0.25: c, r = S_.lerp(A, k), 0.066
            else: continue
            d = v.co - c; r += gap + 0.002
            if d.length > r: v.co = c + d * (r / d.length)
        parts.append(a)
    return join(parts, name)

WHITE = (0.92, 0.92, 0.9)
YELLOW = (0.98, 0.82, 0.12)

def side_of(n, c):
    """faccia di una manica sul lato di fuori (lontano dal busto)"""
    # la riga segue il braccio anche dopo il gomito
    axis = 0.03 * min(1, max(0, (1.12 - c.z) / 0.24)) if c.z > 0.88 else 0.03 - 0.16 * (0.88 - c.z)
    if abs(c.y - axis) > 0.024: return False
    return abs(c.x) > 0.35 and c.z < 1.14 and n.x * (1 if c.x > 0 else -1) > 0.7     # il busto non arriva a 0.37

def maglietta(mat):
    o = garment('Maglietta', None, SHORT, 0.006, belly=0.011, drop=0.06)
    paint(o, lambda c, n: shade(SHIRT, 0.86) if c.z > 1.195 else SHIRT)
    set_material(o, mat)
    return o

CANOTTIERA_BLU = (0.12, 0.18, 0.45)
CANOTTIERA_BIANCO = (0.93, 0.93, 0.91)

def _scollo(c):
    """fuori dalla canottiera: scollo davanti e dietro, giromanica"""
    front = ((c.x / 0.105) ** 2 + ((c.z - 1.215) / 0.15) ** 2) < 1 and c.y < 0
    back = ((c.x / 0.1) ** 2 + ((c.z - 1.215) / 0.06) ** 2) < 1 and c.y >= 0
    arm = ((abs(c.x) - 0.31) / 0.14) ** 2 + ((c.z - 1.16) / 0.23) ** 2 < 1
    return front or back or arm

def canottiera(mat):
    """la canottiera a righe (quando non c'è la maglietta): un guscio sottile senza maniche, a righe orizzontali.
    Dove la canottiera è scollata il corpo sotto torna pelle"""
    o = ring_torso('Canottiera', 0.008, 0.06, n_ang=72, rows=48)
    bm = bmesh.new(); bm.from_mesh(o.data)
    bmesh.ops.delete(bm, geom=[f for f in bm.faces if _scollo(f.calc_center_median())], context='FACES')
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS')
    # i bordi tagliati vengono a scalini: si lisciano lungo il bordo e si rimettono sul guscio
    from mathutils.bvhtree import BVHTree
    shell = BVHTree.FromBMesh(bm)
    rim = [v for v in bm.verts if any(e.is_boundary for e in v.link_edges) and v.co.z > 0.85]
    for _ in range(25):
        new = {}
        for v in rim:
            nb = [e.other_vert(v) for e in v.link_edges if e.is_boundary]
            if len(nb) == 2: new[v] = v.co * 0.4 + (nb[0].co + nb[1].co) * 0.3
        for v, p in new.items():
            q = shell.find_nearest(p)[0]
            v.co = q if q is not None else p
    # righe dritte: la maglia tagliata ai bordi delle righe, poi colorata faccia per faccia
    z = 0.6
    while z < 1.25:
        for zz in (z, z + 0.019):
            bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(0, 0, zz), plane_no=(0, 0, 1))
        z += 0.045
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS')
    bm.to_mesh(o.data); bm.free()
    paint(o, lambda c, n: CANOTTIERA_BLU if (c.z - 0.6) % 0.045 < 0.019 else CANOTTIERA_BIANCO)
    set_material(o, mat)
    # il corpo sotto: dove resta scoperto, pelle
    corpo = bpy.data.objects['Corpo']
    att = corpo.data.color_attributes.get('Col') or corpo.data.color_attributes[0]
    skin = lin((0.88, 0.66, 0.52))
    for p in corpo.data.polygons:
        if all(i in TORSO for i in p.vertices) and _scollo(p.center):
            if att.domain == 'CORNER':
                for li in p.loop_indices: att.data[li].color = skin
            else:
                for i in p.vertices: att.data[i].color = skin
    return o

def stampe(mat):
    import v_maglia
    from v_maglia import STRIPES
    # righe: la maglietta tagliata alle altezze delle righe, tenute solo le fasce rosse (la canottiera di tutti le ha blu), un filo più in fuori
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
    paint(o, lambda c, n: (0.6, 0.1, 0.1)); set_material(o, mat)
    v_maglia.stampe()
    for n in ('Stampa_Stella', 'Stampa_Scritta'):
        attrezzi.bake_colors(bpy.data.objects[n]); set_material(bpy.data.objects[n], mat)

def jacket(mat, name, gap, drop=0.1, stripes=None, rib=False, open_w=0.075, extra=None):
    # sulla pancia sta più larga: sotto ci passa la maglietta
    o = garment(name, None, LONG, gap, belly=max(gap, 0.023), drop=drop, open_w=open_w)
    def col(c, n):
        if stripes and side_of(n, c): return stripes
        return JACKET
    paint(o, col); set_material(o, mat)
    if extra:
        o = dettagli.merge(o, extra(o, mat, open_w, drop))
    return o

# --- dettagli di ogni giacca (dettagli.py): tutti uniti dentro la giacca ---
import dettagli
from dettagli import patch, rim, ball, front, back
SILVER = (0.72, 0.72, 0.76)
ORANGE = (0.9, 0.45, 0.1)

def horiz(a, b): return abs(a.z - b.z) < 0.7 * math.hypot(a.x - b.x, a.y - b.y)
def collar(a, b): return a.z > 1.19 and b.z > 1.19
def cuff(a, b): return a.z < 0.76 and b.z < 0.76 and abs(a.x) > 0.27 and abs(b.x) > 0.27
def hem(a, b): return a.z < 1.0 and b.z < 1.0 and abs(a.x) < 0.33 and not cuff(a, b) and horiz(a, b)
def opening(w):
    return lambda a, b: a.y < 0 and b.y < 0 and abs(a.x) < w + 0.03 and abs(b.x) < w + 0.03 and 0.7 < a.z < 1.19 and not horiz(a, b)

def lapels(o, mat, w, name, z0=1.0, wb=0.012, wt=0.075, k=0.82):
    out = []
    for s in (1, -1):
        out.append(patch(o, f'{name}_rev{s}', lambda u, v: front(s * (w + 0.004 + u * (wb + (wt - wb) * v ** 1.4)), z0 + (1.185 - z0) * v),
                         lambda u, v: 0.007 * min(1, (1 - u) * 6, u * 10 + 0.4), shade(JACKET, k), mat))
    return out

def flap(o, mat, name, x0, x1, z0, z1, c, h=0.006):
    return patch(o, name, lambda u, v: front(x0 + (x1 - x0) * u, z0 + (z1 - z0) * v), lambda u, v: h * min(1, u * 8, (1 - u) * 8, v * 8, (1 - v) * 4), c, mat, nu=6, nv=4)

def hood(o, mat, name, z0=0.99, z1=1.2, w=0.16):
    """cappuccio steso dietro il collo: a U, col bordo arrotolato più spesso"""
    def h(u, v):
        a = abs(2 * u - 1)
        rimz = max(0.0, (v - 0.7) / 0.3) ** 0.7          # rotolo in alto
        rims = max(0.0, (a - 0.65) / 0.35) ** 0.7        # bordi ai lati
        t = 0.016 + 0.026 * max(rimz, rims)
        return t * min(1.0, (1 - a) * 12 + 0.1) * min(1.0, v * 6) * min(1.0, (1 - v) * 10 + 0.25)
    def ray(u, v):
        a = abs(2 * u - 1)
        zb = z0 + 0.1 * a ** 2                           # fondo tondo
        return back(-w + 2 * w * u, zb + (z1 - zb) * v)
    return patch(o, name, ray, h, shade(JACKET, 0.88), mat, nu=16, nv=12)

def d_tuta(o, mat, w, drop):
    n = o.name
    return [rim(o, n + '_col', collar, 0.013, shade(JACKET, 0.8), mat),
            rim(o, n + '_pol', cuff, 0.011, shade(JACKET, 0.75), mat),
            rim(o, n + '_orlo', hem, 0.011, shade(JACKET, 0.75), mat),
            rim(o, n + '_zip', opening(w), 0.0055, SILVER, mat),
            ball(o, n + '_cursore', (w + 0.008, -0.27, 1.12), (0.008, 0.006, 0.016), SILVER, mat),
            hood(o, mat, n + '_capp')]

def d_pelle(o, mat, w, drop):
    n = o.name
    return lapels(o, mat, w, n) + [
        rim(o, n + '_col', collar, 0.012, shade(JACKET, 0.82), mat),
        rim(o, n + '_pol', cuff, 0.008, SILVER, mat),
        rim(o, n + '_orlo', hem, 0.012, shade(JACKET, 0.7), mat),
        flap(o, mat, n + '_t1', 0.14, 0.24, 0.87, 0.9, SILVER, 0.004),
        flap(o, mat, n + '_t2', -0.24, -0.14, 0.87, 0.9, SILVER, 0.004)]

def d_bomber(o, mat, w, drop):
    n = o.name
    pocket = patch(o, n + '_tm', lambda u, v: ((0.7, -0.035 + 0.07 * u, 0.94 + 0.08 * v), (-1, 0, 0)),
                   lambda u, v: 0.008 * min(1, u * 6, (1 - u) * 6, v * 6, (1 - v) * 6), shade(JACKET, 0.85), mat, nu=6, nv=6)
    return [rim(o, n + '_col', collar, 0.02, shade(JACKET, 0.65), mat),
            rim(o, n + '_pol', cuff, 0.018, shade(JACKET, 0.65), mat),
            rim(o, n + '_orlo', hem, 0.02, shade(JACKET, 0.65), mat),
            rim(o, n + '_fodera', opening(w), 0.009, ORANGE, mat),
            pocket]

def d_cappotto(o, mat, w, drop):
    n = o.name
    return lapels(o, mat, w, n, z0=0.98, wt=0.095, k=0.8) + [
        rim(o, n + '_col', collar, 0.016, shade(JACKET, 0.8), mat),
        rim(o, n + '_pol', cuff, 0.014, shade(JACKET, 0.72), mat),
        flap(o, mat, n + '_tp', 0.13, 0.21, 1.03, 1.05, shade(JACKET, 0.75))]

def d_navi(o, mat, w, drop):
    n = o.name
    return [rim(o, n + '_col', collar, 0.015, shade(JACKET, 0.75), mat),
            rim(o, n + '_pol', cuff, 0.012, shade(JACKET, 0.7), mat),
            rim(o, n + '_orlo', hem, 0.012, shade(JACKET, 0.7), mat),
            rim(o, n + '_zip', opening(w), 0.0055, SILVER, mat),
            flap(o, mat, n + '_t1', 0.12, 0.23, 1.0, 1.04, shade(JACKET, 0.78)),
            flap(o, mat, n + '_t2', -0.23, -0.12, 1.0, 1.04, shade(JACKET, 0.78))]

def falde(mat):
    """le falde del cappotto: una campana sola attorno alle gambe, aperta davanti; dalla vita in giù segue le cosce, e
    dietro fra le due gambe la stoffa si divide il movimento"""
    j = bpy.data.objects['Pantaloni_Jeans']
    tree = forma.BVHTree.FromPolygons([j.matrix_world @ v.co for v in j.data.vertices], [tuple(p.vertices) for p in j.data.polygons])
    rows, n_ang, z0, z1 = 16, 56, 0.4, 0.8
    up = Vector((0, 0, 1))
    centers = [Vector((0, 0.02, z0 + (z1 - z0) * i / (rows - 1))) for i in range(rows)]
    pts, _ = forma.shell(centers, [up] * rows, n_ang, tree, 0.022, extra=lambda i, k: 0.022 * (1 - i / (rows - 1)), iters=160)
    bm, F, V = forma.grid_bm(pts)
    bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.calc_center_median().y < 0 and abs(f.calc_center_median().x) < 0.095], context='FACES')
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS')
    o = copy_part('Corpo', 'Giacca_Cappotto_falde', lambda c, n, vs: False)
    bm.to_mesh(o.data); bm.free()
    soft = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(min(1, max(0, (x - a) / (b - a))))
    G = {n: o.vertex_groups.get(n) or o.vertex_groups.new(name=n) for n in ('hips', 'thigh.L', 'thigh.R')}
    left = 1 if bpy.data.objects['Rig_Pupazzo'].data.bones['thigh.L'].head_local.x > 0 else -1
    for v in o.data.vertices:
        leg = soft(0.75, 0.58, v.co.z) if v.co.z > 0.58 else 1.0
        L = soft(-0.09, 0.09, v.co.x * left)
        for n, w in (('hips', 1 - leg), ('thigh.L', leg * L), ('thigh.R', leg * (1 - L))):
            if w > 0.001: G[n].add([v.index], w, 'REPLACE')
    paint(o, lambda c, n: JACKET); set_material(o, mat)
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
    global TORSO, ARMS, WAIST
    TORSO, ARMS = body_sets()
    WAIST = waist()             # i pantaloni possono essere appena stati rifatti
    mat = bpy.data.objects['Giacca_Tuta'].data.materials[0]
    for o in list(bpy.data.collections['Vestiti'].objects):
        me = o.data
        bpy.data.objects.remove(o, do_unlink=True)
        if me.users == 0: bpy.data.meshes.remove(me)
    maglietta(mat)
    canottiera(mat)
    tuta = jacket(mat, 'Giacca_Tuta', 0.018, stripes=WHITE, extra=d_tuta)
    stampe(mat)
    jacket(mat, 'Giacca_Pelle', 0.02, open_w=0.1, extra=d_pelle)
    jacket(mat, 'Giacca_Bomber', 0.036, rib=True, open_w=0.06, extra=d_bomber)
    coat = jacket(mat, 'Giacca_Cappotto', 0.025, drop=0.12, open_w=0.085, extra=d_cappotto)
    falde(mat); bottoni(mat, coat)
    nv = jacket(mat, 'Giacca_Navi', 0.018, stripes=YELLOW, extra=d_navi)
    navi(mat, nv)
    # il gioco riconosce i pezzi dal nome: mesh e oggetto si chiamano uguali
    for o in bpy.data.collections['Vestiti'].objects: o.data.name = o.name

