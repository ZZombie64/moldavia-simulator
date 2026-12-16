# Vestiti semplici: ogni vestito è una copia dei pezzi del corpo, suddivisa (più tonda) e spostata in fuori.
# Tiene i pesi del corpo, quindi in ogni posa si muove come la pelle che ha sotto e non ci entra dentro.
import bpy, bmesh, math
from mathutils import Vector
from mathutils.bvhtree import BVHTree

def s2l(c): return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
def lin(rgb): return (s2l(rgb[0]), s2l(rgb[1]), s2l(rgb[2]), 1.0)

def win(): return bpy.context.window_manager.windows[0]

def remove(name):
    if name in bpy.data.objects: bpy.data.objects.remove(bpy.data.objects[name], do_unlink=True)

def apply_first(o, mod):
    with bpy.context.temp_override(window=win(), object=o, active_object=o, selected_objects=[o]):
        bpy.ops.object.modifier_move_to_index(modifier=mod.name, index=0)
        bpy.ops.object.modifier_apply(modifier=mod.name)

def components(o):
    """pezzi staccati della mesh: lista di insiemi di indici dei vertici"""
    me = o.data
    nb = [[] for _ in me.vertices]
    for e in me.edges:
        a, b = e.vertices; nb[a].append(b); nb[b].append(a)
    seen, out = set(), []
    for v in range(len(me.vertices)):
        if v in seen: continue
        st, comp = [v], set([v]); seen.add(v)
        while st:
            x = st.pop()
            for y in nb[x]:
                if y not in seen: seen.add(y); comp.add(y); st.append(y)
        out.append(comp)
    return out

def copy_part(src_name, name, keep_face, coll='Vestiti'):
    """copia dell'oggetto (gruppi dei vertici, genitore e Armature compresi) con solo le facce scelte.
    keep_face(centro, normale, vertici) -> bool"""
    remove(name)
    src = bpy.data.objects[src_name]
    o = src.copy(); o.data = src.data.copy(); o.name = name; o.data.name = name
    for c in list(o.users_collection): c.objects.unlink(o)
    bpy.data.collections[coll].objects.link(o)
    bm = bmesh.new(); bm.from_mesh(o.data)
    bm.normal_update()
    drop = [f for f in bm.faces if not keep_face(f.calc_center_median(), f.normal, [v.index for v in f.verts])]
    bmesh.ops.delete(bm, geom=drop, context='FACES')
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS')
    bm.to_mesh(o.data); bm.free()
    for a in list(o.data.color_attributes): o.data.color_attributes.remove(a)
    return o

def subdivide(o, levels=2):
    m = o.modifiers.new('tondo', 'SUBSURF'); m.levels = levels; m.render_levels = levels
    m.boundary_smooth = 'PRESERVE_CORNERS'; m.use_limit_surface = True
    apply_first(o, m)

def trees(names):
    """names: nome dell'oggetto, oppure (nome, insieme dei vertici da usare)"""
    out = []
    for n in names:
        n, sel = (n, None) if isinstance(n, str) else n
        u = bpy.data.objects[n]
        polys = [tuple(p.vertices) for p in u.data.polygons if sel is None or all(i in sel for i in p.vertices)]
        out.append(BVHTree.FromPolygons([u.matrix_world @ v.co for v in u.data.vertices], polys))
    return out

def join(parts, name):
    """unisce gli oggetti in uno (gruppi dei vertici tenuti per nome)"""
    base = parts[0]
    with bpy.context.temp_override(window=win(), active_object=base, object=base, selected_objects=parts, selected_editable_objects=parts):
        bpy.ops.object.join()
    base.name = name; base.data.name = name
    return base

def neighbours(me):
    nb = [[] for _ in me.vertices]
    for e in me.edges:
        a, b = e.vertices; nb[a].append(b); nb[b].append(a)
    return nb

def relax(me, nb, iters, f=0.5, fixed=()):
    for _ in range(iters):
        new = [v.co.copy() for v in me.vertices]
        for v in me.vertices:
            if v.index in fixed or not nb[v.index]: continue
            avg = sum((me.vertices[j].co for j in nb[v.index]), Vector()) / len(nb[v.index])
            new[v.index] = v.co.lerp(avg, f)
        for v, p in zip(me.vertices, new): v.co = p

def boundary_nb(me):
    """per i vertici di bordo, solo i vicini lungo il bordo (così l'orlo si liscia senza tirare dentro la stoffa)"""
    from collections import Counter
    cnt = Counter()
    for p in me.polygons:
        for k in p.edge_keys: cnt[k] += 1
    nb = [[] for _ in me.vertices]
    for (a, b), n in cnt.items():
        if n == 1: nb[a].append(b); nb[b].append(a)
    return nb

def inflate(o, offset, unders, gap=None, smooth_iters=10, reach=0.08, fixed=None, presmooth=15, do_cover=True):
    """sposta in fuori lungo le normali di `offset`; poi lisciatura e mai più vicino di `gap` a quello che sta sotto.
    gap può essere una funzione del punto (spessori diversi per zona). fixed: vertici da non toccare."""
    me = o.data
    # prima si toglie ogni gradino della pelle sotto: il vestito non ha pieghe sue
    nb0 = neighbours(me); bnb = boundary_nb(me)
    edge = {i for i, x in enumerate(bnb) if x}
    relax(me, nb0, presmooth, 0.5, fixed=edge)
    relax(me, bnb, presmooth, 0.5)
    me.update()
    gapf = gap if callable(gap) else (lambda p, g=(offset * 0.8 if gap is None else gap): g)
    bm = bmesh.new(); bm.from_mesh(me); bm.normal_update()
    nor = [v.normal.copy() for v in bm.verts]; bm.free()
    for v, n in zip(me.vertices, nor): v.co += n * offset
    T = trees(unders)
    nb = neighbours(me)
    fixed = fixed or set()
    def push():
        moved = 0
        for v in me.vertices:
            if v.index in fixed: continue
            p = v.co.copy(); g = gapf(p)
            for t in T:
                loc, n, i, d = t.find_nearest(p)
                if loc is None or d > reach: continue
                sd = math.copysign(d, (p - loc).dot(n))
                if sd < g: p = p + n.normalized() * (g - sd); moved += 1
            v.co = p
        return moved
    # i punti del corpo sotto: ognuno deve restare dentro il vestito, a `gap` dalla sua superficie
    under_pts = []
    for n in unders:
        n2, sel = (n, None) if isinstance(n, str) else n
        u = bpy.data.objects[n2]
        under_pts += [u.matrix_world @ v.co for v in u.data.vertices if sel is None or v.index in sel]
    from mathutils.kdtree import KDTree
    def cover(radius=0.03):
        tg = BVHTree.FromPolygons([v.co for v in me.vertices], [tuple(p.vertices) for p in me.polygons])
        kd = KDTree(len(me.vertices))
        for v in me.vertices: kd.insert(v.co, v.index)
        kd.balance()
        moved = 0
        for q in under_pts:
            loc, n, i, d = tg.find_nearest(q)
            if loc is None or d > reach: continue
            sd = (loc - q).dot(n)            # > 0: il vestito sta fuori del punto
            need = gapf(q) - sd
            if need <= 0.0005: continue
            for co, j, dist in kd.find_range(loc, radius):
                if j in fixed: continue
                f = (1 - dist / radius) ** 2
                me.vertices[j].co += n.normalized() * need * f
            moved += 1
        return moved
    push()
    if do_cover: cover()
    for _ in range(smooth_iters):
        new = [v.co.copy() for v in me.vertices]
        for v in me.vertices:
            if v.index in fixed or not nb[v.index]: continue
            avg = sum((me.vertices[j].co for j in nb[v.index]), Vector()) / len(nb[v.index])
            new[v.index] = v.co.lerp(avg, 0.5)
        for v, p in zip(me.vertices, new): v.co = p
        push()
        if do_cover: cover()
    left = 0
    for _ in range(12):
        push(); left = cover(0.04) if do_cover else 0
        relax(me, bnb, 2, 0.5)
        if not left: break
    push()
    me.update()
    return left

def paint(o, color_of):
    """colore per faccia: color_of(centro, normale) -> rgb come si vede (sRGB); salvato lineare negli angoli"""
    me = o.data
    for a in list(me.color_attributes): me.color_attributes.remove(a)
    att = me.color_attributes.new('Col', 'FLOAT_COLOR', 'CORNER')
    for p in me.polygons:
        c = lin(color_of(p.center, p.normal))
        for li in p.loop_indices: att.data[li].color = c
    me.color_attributes.active_color = att
    me.color_attributes.render_color_index = me.color_attributes.find('Col')
    for p in me.polygons: p.use_smooth = True

def set_material(o, mat):
    o.data.materials.clear(); o.data.materials.append(mat)

def extrude_rim(o, pick_vert, move):
    """allunga il bordo aperto (i vertici di bordo scelti) di una fila: move(p) -> nuova posizione. Pesi copiati."""
    bm = bmesh.new(); bm.from_mesh(o.data)
    edges = [e for e in bm.edges if e.is_boundary and all(pick_vert(v.co) for v in e.verts)]
    res = bmesh.ops.extrude_edge_only(bm, edges=edges)
    new = [g for g in res['geom'] if isinstance(g, bmesh.types.BMVert)]
    for v in new: v.co = move(v.co)
    bm.to_mesh(o.data); bm.free(); o.data.update()
    return len(new)
