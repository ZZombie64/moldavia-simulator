# Attrezzi per rifare i vestiti: pesi presi dalla superficie sotto, spinta fuori nelle pose del gioco,
# suddivisione che tiene i colori a facce piene.
import bpy, bmesh, math, sys, os
sys.path.insert(0, os.path.dirname(__file__))
import gioco
from mathutils import Vector
from mathutils.bvhtree import BVHTree

def s2l(c): return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
def lin(rgb): return (s2l(rgb[0]), s2l(rgb[1]), s2l(rgb[2]), 1.0)
def l2s(c): return c * 12.92 if c <= 0.0031308 else 1.055 * c ** (1 / 2.4) - 0.055
def srgb(c4): return tuple(l2s(x) for x in c4[:3])

RIG = lambda: bpy.data.objects['Rig_Pupazzo']
BONES = lambda: [b.name for b in RIG().data.bones]

def win(): return bpy.context.window_manager.windows[0]

def remove(name):
    if name in bpy.data.objects: bpy.data.objects.remove(bpy.data.objects[name], do_unlink=True)

def mesh_obj(name, bm, mat_from='Giacca_Tuta', coll='Vestiti'):
    remove(name)
    for lay in list(bm.verts.layers.deform.values()): bm.verts.layers.deform.remove(lay)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me)
    bpy.data.collections[coll].objects.link(o)
    o.parent = RIG()
    if mat_from: me.materials.append(bpy.data.objects[mat_from].data.materials[0])
    if 'Col' in me.color_attributes:
        me.color_attributes.active_color = me.color_attributes['Col']
        me.color_attributes.render_color_index = me.color_attributes.find('Col')
    return o

def face_colors(o):
    att = o.data.color_attributes['Col']
    if att.domain == 'CORNER':
        return [srgb(att.data[p.loop_indices[0]].color) for p in o.data.polygons]
    return [srgb(att.data[o.data.loops[p.loop_indices[0]].vertex_index].color) for p in o.data.polygons]

def bm_from(o, world=True):
    """bmesh dell'oggetto, coordinate del mondo (a riposo, senza Armature), con il colore della faccia in un layer"""
    bm = bmesh.new(); bm.from_mesh(o.data)
    if world: bm.transform(o.matrix_world)
    # i pesi vecchi puntano ai gruppi dell'altro oggetto: si rifanno dopo
    for lay in list(bm.verts.layers.deform.values()): bm.verts.layers.deform.remove(lay)
    cols = face_colors(o) if 'Col' in o.data.color_attributes else [(1, 1, 1)] * len(bm.faces)
    bm.faces.ensure_lookup_table()
    for k in ('cr', 'cg', 'cb'):
        if k not in bm.faces.layers.float: bm.faces.layers.float.new(k)
    L = [bm.faces.layers.float[k] for k in ('cr', 'cg', 'cb')]
    for f in bm.faces:
        for i in range(3): f[L[i]] = cols[f.index][i]
    return bm

def fcol(bm, f):
    return tuple(f[bm.faces.layers.float[k]] for k in ('cr', 'cg', 'cb'))

def set_fcol(bm, f, c):
    for k, x in zip(('cr', 'cg', 'cb'), c): f[bm.faces.layers.float[k]] = x

def bake_colors(o):
    """dal colore della faccia ai colori agli angoli 'Col' (lineari), come vuole il gioco"""
    me = o.data
    cr, cg, cb = (me.attributes[k].data for k in ('cr', 'cg', 'cb'))
    if 'Col' in me.color_attributes: me.color_attributes.remove(me.color_attributes['Col'])
    att = me.color_attributes.new('Col', 'FLOAT_COLOR', 'CORNER')
    for p in me.polygons:
        c = lin((cr[p.index].value, cg[p.index].value, cb[p.index].value))
        for li in p.loop_indices: att.data[li].color = c
    for k in ('cr', 'cg', 'cb'): me.attributes.remove(me.attributes[k])
    me.color_attributes.active_color = att
    me.color_attributes.render_color_index = me.color_attributes.find('Col')

def subdivide(bm, smooth=True, levels=1):
    """più facce, più tonde: Catmull-Clark, i colori restano per faccia (passano ai figli)"""
    for _ in range(levels):
        me = bpy.data.meshes.new('tmp'); bm.to_mesh(me)
        o = bpy.data.objects.new('tmp', me); bpy.context.scene.collection.objects.link(o)
        m = o.modifiers.new('s', 'SUBSURF'); m.levels = 1; m.render_levels = 1
        m.subdivision_type = 'CATMULL_CLARK' if smooth else 'SIMPLE'
        m.boundary_smooth = 'PRESERVE_CORNERS'; m.use_limit_surface = False
        dg = bpy.context.evaluated_depsgraph_get()
        me2 = bpy.data.meshes.new_from_object(o.evaluated_get(dg))
        bpy.data.objects.remove(o); bpy.data.meshes.remove(me)
        bm.clear(); bm.from_mesh(me2); bpy.data.meshes.remove(me2)
    return bm

def surface_weights(dst, srcs, smooth=0, only=None):
    """pesi del vestito = pesi della superficie sotto (punto più vicino, interpolati sul triangolo).
    only: (vertici da rifare, per ogni faccia di srcs[0] se vale)"""
    bones = set(BONES())
    data = []
    for s in srcs:
        o = bpy.data.objects[s]
        vs = [o.matrix_world @ v.co for v in o.data.vertices]
        o.data.calc_loop_triangles()
        tris = [tuple(t.vertices) for t in o.data.loop_triangles if not only or only[1][t.polygon_index]]
        names = {g.index: g.name for g in o.vertex_groups}
        w = [{names[g.group]: g.weight for g in v.groups if names[g.group] in bones} for v in o.data.vertices]
        data.append((BVHTree.FromPolygons(vs, tris), vs, tris, w))
    for g in list(dst.vertex_groups):
        if g.name in bones:
            if only: g.remove(list(only[0]))
            else: dst.vertex_groups.remove(g)
    groups = {}
    res = []
    for v in dst.data.vertices:
        if only and v.index not in only[0]:
            res.append({})
            continue
        p = dst.matrix_world @ v.co
        best = None
        for tree, vs, tris, w in data:
            loc, nor, idx, d = tree.find_nearest(p)
            if loc is not None and (best is None or d < best[0]): best = (d, loc, tris[idx], vs, w)
        d, loc, tri, vs, w = best
        a, b, c = (vs[i] for i in tri)
        from mathutils.geometry import barycentric_transform
        bc = barycentric_transform(loc, a, b, c, Vector((1, 0, 0)), Vector((0, 1, 0)), Vector((0, 0, 1)))
        acc = {}
        for k, i in enumerate(tri):
            for n, x in w[i].items(): acc[n] = acc.get(n, 0) + x * max(0, bc[k])
        res.append(acc)
    # un po' di lisciatura lungo i lati: niente gradini
    if smooth:
        nb = [[] for _ in dst.data.vertices]
        for e in dst.data.edges:
            a, b = e.vertices; nb[a].append(b); nb[b].append(a)
        for _ in range(smooth):
            new = []
            for i, acc in enumerate(res):
                m = dict(acc)
                for j in nb[i]:
                    for n, x in res[j].items(): m[n] = m.get(n, 0) + x
                k = 1 + len(nb[i])
                new.append({n: x / k for n, x in m.items()})
            res = new
    for i, acc in enumerate(res):
        tot = sum(acc.values()) or 1
        for n, x in sorted(acc.items(), key=lambda t: -t[1])[:4]:
            if x / tot < 0.01: continue
            if n not in groups: groups[n] = dst.vertex_groups.get(n) or dst.vertex_groups.new(name=n)
            groups[n].add([i], x / tot, 'REPLACE')
    if not any(m.type == 'ARMATURE' for m in dst.modifiers):
        a = dst.modifiers.new('Armature', 'ARMATURE'); a.object = RIG()

def part_weights(dst, src):
    """i pesi di un dettaglio cucito sulla giacca: ogni pezzo staccato segue o il busto o la manica, quello su cui sta
    per la maggior parte. Con la sola superficie più vicina l'orlo e le tasche, dove il braccio li sfiora, andavano
    in parte con la manica e si tiravano come elastici"""
    from guscio import components
    surface_weights(dst, [src])
    split = arm_split(bpy.data.objects[src], gioco.skin_weights(bpy.data.objects[src]))
    W = gioco.skin_weights(dst)
    mixed = {True: set(), False: set()}
    for comp in components(dst):
        arm = [dominant(W[i]) in ARM for i in comp]
        most = sum(arm) * 2 > len(arm)
        if any(a != most for a in arm): mixed[most] |= comp
    for flag, sel in mixed.items():
        if sel: surface_weights(dst, [src], only=(sel, [a == flag for a in split]))


def copy_weights_by_index(dst, src, mapping):
    """dst[i] prende i pesi di src[mapping[i]] (pezzi copiati faccia per faccia)"""
    bones = set(BONES())
    names = {g.index: g.name for g in src.vertex_groups}
    groups = {}
    for i, j in enumerate(mapping):
        for g in src.data.vertices[j].groups:
            n = names[g.group]
            if n not in bones: continue
            if n not in groups: groups[n] = dst.vertex_groups.get(n) or dst.vertex_groups.new(name=n)
            groups[n].add([i], g.weight, 'REPLACE')
    if not any(m.type == 'ARMATURE' for m in dst.modifiers):
        a = dst.modifiers.new('Armature', 'ARMATURE'); a.object = RIG()

POSES = ('riposo', 'passo', 'passo2', 'accucciato', 'accucciato_passo', 'accucciato_passo2')

ARM = ('braccio', 'avambraccio')

def dominant(ws):
    return max(ws, key=lambda t: t[1])[0].split('-')[0]

def arm_split(o, W):
    """per faccia: True se è del braccio (pezzo più pesante dei suoi vertici)"""
    vd = [dominant(w) in ARM for w in W]
    return [sum(vd[i] for i in p.vertices) * 2 > len(p.vertices) for p in o.data.polygons]

def rim_faces(o):
    """le facce che toccano un bordo aperto (orli, cintura): lì "dentro o fuori" non vuol dire niente"""
    from collections import Counter
    c = Counter(k for p in o.data.polygons for k in p.edge_keys)
    edge_open = {k for k, n in c.items() if n == 1}
    return [any(k in edge_open for k in p.edge_keys) for p in o.data.polygons]

def signed(o_name, unders, poses=POSES, W=None):
    """per ogni vertice e ogni posa: distanza col segno dalla superficie sotto (negativo = dentro). Un vestito del
    busto non si confronta con le braccia e viceversa: braccia e fianchi del pupazzo si compenetrano sotto le
    ascelle, e lì non si vede niente"""
    o = bpy.data.objects[o_name]
    W = W or {}
    wo = W.get(o_name) or gioco.skin_weights(o)
    mine_arm = [dominant(w) in ARM for w in wo]
    out = []
    for pn in poses:
        mats = gioco.part_matrices(pn)
        gv = gioco.posed(o, mats, wo)
        trees = []
        for u in unders:
            uo = bpy.data.objects[u]
            wu = W.get(u) or gioco.skin_weights(uo)
            uv = gioco.posed(uo, mats, wu)
            split = arm_split(uo, wu)
            rim = rim_faces(uo)
            for flag in (False, True):
                polys = [tuple(p.vertices) for p, a, r in zip(uo.data.polygons, split, rim) if a == flag and not r]
                if polys: trees.append((flag, BVHTree.FromPolygons(uv, polys)))
        ds = []
        for v, arm in zip(gv, mine_arm):
            best = 9.0
            for flag, t in trees:
                if flag != arm: continue
                loc, nor, idx, d = t.find_nearest(v)
                if loc is None or d > 0.08: continue
                best = min(best, math.copysign(d, (v - loc).dot(nor)))
            ds.append(best)
        out.append(ds)
    return out

def under_dirs(o, unders):
    """per ogni vertice (a riposo): la normale della superficie sotto nel punto più vicino = da che parte è fuori
    (con la stessa regola di signed: il busto col busto, le braccia con le braccia)"""
    wo = gioco.skin_weights(o)
    mine_arm = [dominant(w) in ARM for w in wo]
    trees = []
    for u in unders:
        uo = bpy.data.objects[u]
        vs = [uo.matrix_world @ v.co for v in uo.data.vertices]
        split = arm_split(uo, gioco.skin_weights(uo))
        for flag in (False, True):
            polys = [tuple(p.vertices) for p, a in zip(uo.data.polygons, split) if a == flag]
            if polys: trees.append((flag, BVHTree.FromPolygons(vs, polys)))
    out = []
    for v, arm in zip(o.data.vertices, mine_arm):
        p = o.matrix_world @ v.co
        best = None
        for flag, t in trees:
            if flag != arm: continue
            loc, nor, i, d = t.find_nearest(p)
            if loc is not None and (best is None or d < best[0]): best = (d, nor)
        out.append(best[1].normalized() if best else v.normal.copy())
    return out

def push_out(o_name, unders, gap, poses=POSES, iters=10, cap=0.05, smooth=6, keep=None):
    """sposta fuori (a riposo, lungo la normale di quello che c'è sotto) i vertici che in qualche posa stanno a
    meno di `gap` dalla superficie sotto; lo spostamento si spalma sui vicini perché non vengano bozzi"""
    o = bpy.data.objects[o_name]
    me = o.data
    inv = o.matrix_world.inverted().to_3x3()
    nb = [[] for _ in me.vertices]
    for e in me.edges:
        a, b = e.vertices; nb[a].append(b); nb[b].append(a)
    total = [0.0] * len(me.vertices)
    for it in range(iters):
        ds = signed(o_name, unders, poses)
        need = [0.0] * len(me.vertices)
        bad = 0
        for i in range(len(me.vertices)):
            m = min(d[i] for d in ds)
            if m < gap * 0.6:
                need[i] = gap - m; bad += 1
        if not bad: return it, 0
        for _ in range(smooth):
            need = [max(need[i], sum(need[j] for j in nb[i]) / max(1, len(nb[i])) * 0.7) for i in range(len(need))]
        dirs = under_dirs(o, unders)
        for i, v in enumerate(me.vertices):
            if keep and keep(i): continue
            step = min(need[i], cap - total[i])
            if step <= 0: continue
            v.co += (inv @ dirs[i]).normalized() * step
            total[i] += step
        me.update()
    ds = signed(o_name, unders, poses)
    return iters, sum(1 for i in range(len(me.vertices)) if min(d[i] for d in ds) < -0.001)

def inside_mask(points, under):
    """quali punti (mondo, a riposo) stanno dentro l'oggetto `under` (raggio verso +x: conta gli incroci)"""
    uo = bpy.data.objects[under]
    vs = [uo.matrix_world @ v.co for v in uo.data.vertices]
    t = BVHTree.FromPolygons(vs, [tuple(p.vertices) for p in uo.data.polygons])
    out = []
    for p in points:
        n, q = 0, p.copy()
        for _ in range(20):
            hit, nor, i, d = t.ray_cast(q, Vector((1, 0.013, 0.007)))
            if hit is None: break
            n += 1; q = hit + Vector((1, 0.013, 0.007)).normalized() * 1e-4
        out.append(n % 2 == 1)
    return out

# ---------------------------------------------------------------- appoggio sulla superficie
def proxy(name, sources, arm=None):
    """un oggetto temporaneo con le facce di `sources` (a riposo, nel mondo); arm=True solo braccia, False solo busto"""
    bm = bmesh.new()
    for s in sources:
        o = bpy.data.objects[s]
        b = bmesh.new(); b.from_mesh(o.data); b.transform(o.matrix_world)
        if arm is not None and s == 'Corpo':
            split = arm_split(o, gioco.skin_weights(o))
            b.faces.ensure_lookup_table()
            bmesh.ops.delete(b, geom=[f for f in b.faces if split[f.index] != arm], context='FACES')
        me = bpy.data.meshes.new('t'); b.to_mesh(me); b.free()
        bm.from_mesh(me); bpy.data.meshes.remove(me)
    for lay in list(bm.verts.layers.deform.values()): bm.verts.layers.deform.remove(lay)
    remove(name)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o)
    return o

def _apply(o, mod):
    with bpy.context.temp_override(window=win(), object=o, active_object=o, selected_objects=[o]):
        bpy.ops.object.modifier_apply(modifier=mod.name)

def wrap(o, target, offset, group=None, mode='OUTSIDE_SURFACE'):
    m = o.modifiers.new('wrap', 'SHRINKWRAP')
    m.target = target; m.wrap_method = 'NEAREST_SURFACEPOINT'; m.wrap_mode = mode; m.offset = offset
    if group: m.vertex_group = group
    # il modificatore deve venire prima dell'Armature
    with bpy.context.temp_override(window=win(), object=o, active_object=o, selected_objects=[o]):
        bpy.ops.object.modifier_move_to_index(modifier='wrap', index=0)
    _apply(o, m)

def smooth(o, factor=0.5, iters=3, group=None):
    m = o.modifiers.new('liscia', 'SMOOTH'); m.factor = factor; m.iterations = iters
    if group: m.vertex_group = group
    with bpy.context.temp_override(window=win(), object=o, active_object=o, selected_objects=[o]):
        bpy.ops.object.modifier_move_to_index(modifier='liscia', index=0)
    _apply(o, m)

def arm_groups(o, srcs=('Corpo',)):
    """due gruppi di vertici sul vestito: _braccio e _busto, dal pezzo della pelle più vicina"""
    tree_data = []
    for s in srcs:
        so = bpy.data.objects[s]
        vs = [so.matrix_world @ v.co for v in so.data.vertices]
        split = arm_split(so, gioco.skin_weights(so)) if s == 'Corpo' else [False] * len(so.data.polygons)
        tree_data.append((BVHTree.FromPolygons(vs, [tuple(p.vertices) for p in so.data.polygons]), split))
    ga = o.vertex_groups.get('_braccio') or o.vertex_groups.new(name='_braccio')
    gb = o.vertex_groups.get('_busto') or o.vertex_groups.new(name='_busto')
    arm = []
    for v in o.data.vertices:
        p = o.matrix_world @ v.co
        best = None
        for t, split in tree_data:
            loc, nor, i, d = t.find_nearest(p)
            if loc is not None and (best is None or d < best[0]): best = (d, split[i])
        arm.append(bool(best and best[1]))
    ga.add([i for i, a in enumerate(arm) if a], 1.0, 'REPLACE')
    gb.add([i for i, a in enumerate(arm) if not a], 1.0, 'REPLACE')
    return arm

def settle(o, offset, unders=('Corpo', 'Pantaloni_Jeans'), rounds=3, smooth_factor=0.6):
    """appoggia il vestito: fuori dalla pelle di `offset`, liscio; le maniche sulle braccia, il resto sul busto"""
    arm_groups(o, [u for u in unders])
    pa = proxy('_proxy_braccia', ['Corpo'], arm=True)
    pb = proxy('_proxy_busto', list(unders), arm=False)
    for _ in range(rounds):
        wrap(o, pb, offset, '_busto'); wrap(o, pa, offset, '_braccio')
        smooth(o, smooth_factor, 2)
    wrap(o, pb, offset, '_busto'); wrap(o, pa, offset, '_braccio')
    bpy.data.objects.remove(pa); bpy.data.objects.remove(pb)
    for n in ('_braccio', '_busto'): o.vertex_groups.remove(o.vertex_groups[n])

def rim_height(obj_name):
    """altezza della cintura dei jeans tutt'attorno: per ogni angolo attorno al corpo, il punto più alto del pezzo
    lontano dall'asse (la cintura è chiusa sopra da un tappo dentro la pancia, quello non conta)"""
    o = bpy.data.objects[obj_name]
    vs = [o.matrix_world @ v.co for v in o.data.vertices]
    pts = [(math.atan2(p.y, p.x), p.z) for p in vs if p.z > 0.6 and math.hypot(p.x, p.y) > 0.1]
    def h(a):
        near = [z for b, z in pts if min(abs(b - a), 2 * math.pi - abs(b - a)) < 0.35]
        return max(near) if near else 0.8
    return h

def shoulders_out(o, offset, zmin=1.06, iters=4):
    """sulle spalle il vestito sta fuori sia dal busto sia dal braccio (lì le due pelli si incrociano)"""
    pa = proxy('_pa', ['Corpo'], arm=True); pb = proxy('_pb', ['Corpo'], arm=False)
    trees = []
    for p in (pa, pb):
        trees.append(BVHTree.FromPolygons([v.co for v in p.data.vertices], [tuple(f.vertices) for f in p.data.polygons]))
    me = o.data; mw = o.matrix_world; inv = mw.inverted()
    nb = [[] for _ in me.vertices]
    for e in me.edges:
        a, b = e.vertices; nb[a].append(b); nb[b].append(a)
    for _ in range(iters):
        moves = {}
        for v in me.vertices:
            p = mw @ v.co
            if p.z < zmin or abs(p.x) < 0.12: continue
            for t in trees:
                loc, nor, i, d = t.find_nearest(p)
                if loc is None or d > 0.06: continue
                sd = math.copysign(d, (p - loc).dot(nor))
                if sd < offset:
                    p = p + nor.normalized() * (offset - sd)
            if (p - mw @ v.co).length > 1e-6: moves[v.index] = p
        if not moves: break
        for i, p in moves.items(): me.vertices[i].co = inv @ p
        # spalmato sui vicini
        for i in list(moves):
            for j in nb[i]:
                if j in moves: continue
                v = me.vertices[j]
                v.co = v.co.lerp(sum((me.vertices[k].co for k in nb[j]), Vector()) / len(nb[j]), 0.3)
        me.update()
    bpy.data.objects.remove(pa); bpy.data.objects.remove(pb)

def union_out(o, offset, groups, iters=6, reach=0.07, relax=0.35):
    """tiene ogni vertice fuori da TUTTE le superfici del suo gruppo (non solo dalla più vicina).
    groups: [(maschera dei vertici, [proxy...])]"""
    me = o.data; mw = o.matrix_world; inv = mw.inverted()
    nb = [[] for _ in me.vertices]
    for e in me.edges:
        a, b = e.vertices; nb[a].append(b); nb[b].append(a)
    built = [(mask, [BVHTree.FromPolygons([v.co for v in p.data.vertices], [tuple(f.vertices) for f in p.data.polygons]) for p in ps]) for mask, ps in groups]
    for it in range(iters):
        moved = set()
        for mask, trees in built:
            for v in me.vertices:
                if not mask[v.index]: continue
                p = mw @ v.co; p0 = p.copy()
                for t in trees:
                    loc, nor, i, d = t.find_nearest(p)
                    if loc is None or d > reach: continue
                    sd = math.copysign(d, (p - loc).dot(nor))
                    if sd < offset: p = p + nor.normalized() * (offset - sd)
                if (p - p0).length > 1e-6:
                    v.co = inv @ p; moved.add(v.index)
        if not moved: return it
        # i vicini di chi si è mosso si rilassano un po', perché non restino gradini
        for i in {j for m in moved for j in nb[m]} - moved:
            v = me.vertices[i]
            v.co = v.co.lerp(sum((me.vertices[k].co for k in nb[i]), Vector()) / len(nb[i]), relax)
        me.update()
    return iters

def settle2(o, offset, legs=('Pantaloni_Jeans',)):
    """appoggia il vestito: proiettato a `offset` dal busto (o dal braccio, per le maniche), lisciato, e poi tenuto
    fuori da busto, jeans e (sulle spalle) braccia tutti insieme"""
    arm = arm_groups(o, ['Corpo'])
    pa = proxy('_pa', ['Corpo'], arm=True); pb = proxy('_pb', ['Corpo'], arm=False)
    pl = [proxy('_pl' + str(i), [l]) for i, l in enumerate(legs)]
    for _ in range(2):
        wrap(o, pb, offset, '_busto'); wrap(o, pa, offset, '_braccio')
        smooth(o, 0.5, 2)
    mw = o.matrix_world
    shoulder = [(mw @ v.co).z > 1.06 and abs((mw @ v.co).x) > 0.12 for v in o.data.vertices]
    body_mask = [not a or s for a, s in zip(arm, shoulder)]
    arm_mask = [a or s for a, s in zip(arm, shoulder)]
    n = union_out(o, offset, [(body_mask, [pb] + pl), (arm_mask, [pa])])
    for p in [pa, pb] + pl: bpy.data.objects.remove(p)
    for g in ('_braccio', '_busto'): o.vertex_groups.remove(o.vertex_groups[g])
    return n
