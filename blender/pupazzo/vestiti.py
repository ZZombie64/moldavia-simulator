# Vestiti nuovi del pupazzo della banda (blender/pupazzo/pupazzo-base.blend): maglietta con le stampe,
# giacche di forme diverse. Ogni pezzo è una mesh con l'Armature su Rig_Pupazzo e i pesi presi dal corpo o
# dalla giacca della tuta. Il gioco (assets/pupazzo.ts) mostra solo quelli che si hanno addosso.
# In Blender il pupazzo guarda verso -Y.
import bpy, bmesh, math
from mathutils import Matrix, Vector


def s2l(c):
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def lin(rgb):
    return (s2l(rgb[0]), s2l(rgb[1]), s2l(rgb[2]), 1.0)


RIG = lambda: bpy.data.objects['Rig_Pupazzo']
JACKET_BASE = (0.13, 0.2, 0.52)   # come in pupazzo.ts: le sfumature di questo diventano il colore scelto
SHIRT_BASE = (0.9, 0.9, 0.88)


def win():
    return bpy.context.window_manager.windows[0]


def dup(src, name):
    if name in bpy.data.objects:
        bpy.data.objects.remove(bpy.data.objects[name])
    o = src.copy()
    o.data = src.data.copy()
    o.name = name
    o.data.name = name
    bpy.data.collections['Vestiti'].objects.link(o)
    return o


def new_obj(name, bm):
    if name in bpy.data.objects:
        bpy.data.objects.remove(bpy.data.objects[name])
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    if 'Col' in me.color_attributes:
        me.color_attributes.active_color = me.color_attributes['Col']
        me.color_attributes.render_color_index = 0
    o = bpy.data.objects.new(name, me)
    bpy.data.collections['Vestiti'].objects.link(o)
    o.parent = RIG()
    mat = bpy.data.objects['Giacca_Tuta'].data.materials[0]
    me.materials.append(mat)
    return o


def paint(o, fn):
    """fn(centro della faccia, colore lineare di adesso) -> colore sRGB nuovo, o None per lasciarlo"""
    me = o.data
    att = me.color_attributes['Col'] if 'Col' in me.color_attributes else me.color_attributes.new('Col', 'FLOAT_COLOR', 'CORNER')
    me.color_attributes.active_color = att
    for p in me.polygons:
        cur = tuple(att.data[p.loop_indices[0]].color[:3]) if att.domain == 'CORNER' else None
        c = fn(o.matrix_world @ p.center, cur)
        if c is None:
            continue
        for li in p.loop_indices:
            if att.domain == 'CORNER':
                att.data[li].color = lin(c)
            else:
                att.data[me.loops[li].vertex_index].color = lin(c)


def weights_from(dst, src):
    for g in src.vertex_groups:
        if g.name not in dst.vertex_groups:
            dst.vertex_groups.new(name=g.name)
    m = dst.modifiers.new('pesi', 'DATA_TRANSFER')
    m.object = src
    m.use_vert_data = True
    m.data_types_verts = {'VGROUP_WEIGHTS'}
    m.vert_mapping = 'POLYINTERP_NEAREST'
    m.layers_vgroup_select_src = 'ALL'
    m.layers_vgroup_select_dst = 'NAME'
    with bpy.context.temp_override(window=win(), object=dst, active_object=dst, selected_objects=[dst]):
        bpy.ops.object.modifier_move_to_index(modifier='pesi', index=0)
        bpy.ops.object.modifier_apply(modifier='pesi')
    if not any(md.type == 'ARMATURE' for md in dst.modifiers):
        a = dst.modifiers.new('Armature', 'ARMATURE')
        a.object = RIG()


def inflate(bm, d):
    bm.normal_update()
    for v in bm.verts:
        v.co += v.normal * d


def face_colors(o):
    att = o.data.color_attributes['Col']
    return [tuple(att.data[p.loop_indices[0]].color[:3]) for p in o.data.polygons]


def set_colors(o, cols):
    """cols: {indice della faccia: colore sRGB}"""
    me = o.data
    att = me.color_attributes['Col']
    for i, c in cols.items():
        for li in me.polygons[i].loop_indices:
            att.data[li].color = lin(c)


def close(a, b, t=0.012):
    return all(abs(x - y) < t for x, y in zip(a, b))


# ------------------------------------------------------------- maglietta
def maglietta():
    body = bpy.data.objects['Corpo']
    o = dup(body, 'Maglietta')
    cols = face_colors(o)
    bm = bmesh.new()
    bm.from_mesh(o.data)
    bm.faces.ensure_lookup_table()
    stripeW, stripeB = (0.69, 0.67, 0.6), (0.01, 0.03, 0.17)
    skin = (0.75, 0.39, 0.23)
    keep = set()
    for f in bm.faces:
        c = cols[f.index]
        ce = f.calc_center_median()
        if close(c, stripeW, 0.02) or close(c, stripeB, 0.02):
            keep.add(f)
        elif close(c, skin, 0.02) and 0.97 < ce.z < 1.215 and abs(ce.x) > 0.14:
            keep.add(f)
    bmesh.ops.delete(bm, geom=[f for f in bm.faces if f not in keep], context='FACES')
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS')
    inflate(bm, 0.009)
    bm.faces.index_update()
    seam = {f.index for e in bm.edges if e.is_boundary for f in e.link_faces}
    n = len(bm.faces)
    bm.to_mesh(o.data)
    bm.free()
    set_colors(o, {i: tuple(x * 0.8 for x in SHIRT_BASE) if i in seam else SHIRT_BASE for i in range(n)})
    return o


def stampa_righe(shirt):
    """le righe della maglietta da marinaio: le fasce blu della canottiera, un filo sopra la maglietta"""
    body = bpy.data.objects['Corpo']
    o = dup(body, 'Stampa_Righe')
    cols = face_colors(o)
    bm = bmesh.new()
    bm.from_mesh(o.data)
    bm.faces.ensure_lookup_table()
    navy = (0.01, 0.03, 0.17)
    bmesh.ops.delete(bm, geom=[f for f in bm.faces if not close(cols[f.index], navy, 0.02)], context='FACES')
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS')
    inflate(bm, 0.0115)
    n = len(bm.faces)
    bm.to_mesh(o.data)
    bm.free()
    set_colors(o, {i: (0.12, 0.2, 0.55) for i in range(n)})
    return o


def project(o, target, direction, offset=0.004):
    """incolla una decalcomania piatta sulla superficie di target, proiettandola lungo direction"""
    m = o.modifiers.new('incolla', 'SHRINKWRAP')
    m.target = target
    m.wrap_method = 'PROJECT'
    m.use_project_x = abs(direction[0]) > 0.5
    m.use_project_y = abs(direction[1]) > 0.5
    m.use_project_z = abs(direction[2]) > 0.5
    m.use_negative_direction = True
    m.use_positive_direction = True
    m.offset = offset
    with bpy.context.temp_override(window=win(), object=o, active_object=o, selected_objects=[o]):
        bpy.ops.object.modifier_apply(modifier='incolla')


def flat(name, polys, color_of_poly, at):
    """polys: liste di (x, z) nel piano della decalcomania; at: matrice dal piano al mondo"""
    bm = bmesh.new()
    lay = bm.loops.layers.float_color.new('Col')
    for i, pts in enumerate(polys):
        vs = [bm.verts.new(at @ Vector((x, 0, z))) for x, z in pts]
        f = bm.faces.new(vs)
        for l in f.loops:
            l[lay] = lin(color_of_poly(i))
    # più vertici, perché seguano la curva del petto
    bmesh.ops.subdivide_edges(bm, edges=bm.edges[:], cuts=2, use_grid_fill=True)
    bmesh.ops.triangulate(bm, faces=bm.faces[:])
    o = new_obj(name, bm)
    return o


def text_mesh(name, body, size, at, color):
    cu = bpy.data.curves.new(name + '_testo', 'FONT')
    cu.body = body
    cu.size = size
    cu.align_x = 'CENTER'
    cu.align_y = 'CENTER'
    cu.resolution_u = 2
    tob = bpy.data.objects.new(name + '_testo', cu)
    bpy.context.scene.collection.objects.link(tob)
    bpy.context.view_layer.update()
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(tob.evaluated_get(dg))
    bpy.data.objects.remove(tob)
    bpy.data.curves.remove(cu)
    bm = bmesh.new()
    bm.from_mesh(me)
    bpy.data.meshes.remove(me)
    bmesh.ops.triangulate(bm, faces=bm.faces[:])
    # il testo è nel piano XY: lo si porta in quello della decalcomania (x, z)
    rot = Matrix.Rotation(math.pi / 2, 4, 'X')
    bmesh.ops.transform(bm, matrix=at @ rot, verts=bm.verts[:])
    lay = bm.loops.layers.float_color.new('Col')
    for f in bm.faces:
        for l in f.loops:
            l[lay] = lin(color)
    return new_obj(name, bm)


FRONT = Matrix.Translation((0, -0.6, 0))            # piano davanti: x a destra di chi guarda, z su
BACK = Matrix(((-1, 0, 0, 0), (0, 1, 0, 0.6), (0, 0, 1, 0), (0, 0, 0, 1)))  # dietro: si legge da dietro


def star(cx, cz, r0, r1, n=5):
    pts = []
    for i in range(2 * n):
        a = math.pi / 2 + math.pi * i / n
        r = r0 if i % 2 == 0 else r1
        pts.append((cx + r * math.cos(a), cz + r * math.sin(a)))
    return pts


def stampe(shirt):
    s = flat('Stampa_Stella', [star(0, 1.0, 0.075, 0.032)], lambda i: (0.98, 0.8, 0.1), FRONT)
    project(s, shirt, (0, 1, 0))
    weights_from(s, shirt)
    t = text_mesh('Stampa_Scritta', 'CHISINAU 96', 0.05, FRONT @ Matrix.Translation((0, 0, 1.02)), (0.75, 0.12, 0.1))
    project(t, shirt, (0, 1, 0))
    weights_from(t, shirt)


# ------------------------------------------------------------- giacche
def jacket(name, hood=False, stripes=None, puff=1.0, long=False, lapels=False, collar=False, cuffs=False):
    src = bpy.data.objects['Giacca_Tuta']
    o = dup(src, name)
    cols = face_colors(o)
    bm = bmesh.new()
    bm.from_mesh(o.data)
    bm.faces.ensure_lookup_table()
    for f in bm.faces:
        f.material_index = 0
    fcol = {f: cols[f.index] for f in bm.faces}
    hoodc = (0.01, 0.03, 0.18)
    white = (0.83, 0.83, 0.75)
    if not hood:
        bmesh.ops.delete(bm, geom=[f for f in bm.faces if close(fcol[f], hoodc, 0.006)
                                   and f.calc_center_median().y > 0.1 and f.calc_center_median().z > 1.05], context='FACES')
        bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS')
    recolor = {}
    for f in bm.faces:
        if close(fcol[f], white, 0.03):
            recolor[f] = stripes if stripes else (0.13 * 0.9, 0.2 * 0.9, 0.52 * 0.9)
    if puff != 1.0:
        for v in bm.verts:
            if abs(v.co.x) < 0.3:
                v.co.x *= puff
                v.co.y = (v.co.y - 0.0) * puff
    if long:
        # il cappotto scende fin sotto le ginocchia, un po' svasato
        for v in bm.verts:
            if v.co.z < 0.9:
                t = (0.9 - v.co.z) / 0.25
                v.co.z = 0.9 - t * 0.56
                v.co.x *= 1 + 0.08 * t
                v.co.y *= 1 + 0.08 * t
    base_dark = tuple(c * 0.75 for c in JACKET_BASE)
    extra = bmesh.new()
    extra_cols = []

    def box(x0, x1, y0, y1, z0, z1, col, rot=None):
        r = bmesh.ops.create_cube(extra, size=1)
        vs = r['verts']
        m = Matrix.Translation(((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2))
        if rot:
            m = m @ Matrix.Rotation(rot[2], 4, 'Z') @ Matrix.Rotation(rot[1], 4, 'Y') @ Matrix.Rotation(rot[0], 4, 'X')
        m = m @ Matrix.Diagonal((x1 - x0, y1 - y0, z1 - z0, 1))
        bmesh.ops.transform(extra, matrix=m, verts=vs)
        extra_cols.extend([col] * len(r['faces']) if 'faces' in r else [col] * 6)

    def ring(cx, cy, z0, z1, r, col, seg=14, sx=1.0, a0=0.0, a1=2 * math.pi):
        for i in range(seg):
            t0 = a0 + (a1 - a0) * i / seg
            t1 = a0 + (a1 - a0) * (i + 1) / seg
            p0 = (cx + r * sx * math.cos(t0), cy + r * math.sin(t0))
            p1 = (cx + r * sx * math.cos(t1), cy + r * math.sin(t1))
            mx, my = (p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2
            ln = math.dist(p0, p1) * 1.15
            box(mx - ln / 2, mx + ln / 2, my - 0.012, my + 0.012, z0, z1, col, rot=(0, 0, math.atan2(p1[1] - p0[1], p1[0] - p0[0])))

    if lapels:
        # revers: due lembi larghi che si aprono sul petto, e il colletto dietro il collo
        for s in (-1, 1):
            box(s * 0.04, s * 0.13, -0.318, -0.296, 0.99, 1.19, JACKET_BASE, rot=(0.25, 0, -s * 0.42))
        ring(0, 0.03, 1.16, 1.25, 0.125, JACKET_BASE, seg=10, a0=-0.25, a1=math.pi + 0.25)
    if collar:
        ring(0, 0.01, 1.15, 1.23, 0.13, base_dark, seg=14, a0=-0.6, a1=math.pi + 0.6)
    if cuffs:
        for s in (-1, 1):
            ring(s * 0.375, 0.015, 0.72, 0.77, 0.062, base_dark, seg=10)
        # tasca con la cerniera sulla manica sinistra
        box(0.3, 0.36, -0.06, 0.0, 0.98, 1.03, (0.75, 0.75, 0.78), rot=(0, 0, -0.3))
    # prima le facce vecchie (gli indici valgono finché non si unisce altro), poi i pezzi nuovi, riconosciuti
    # da un numero che si portano dietro
    bm.faces.index_update()
    first = {f.index: c for f, c in recolor.items()}
    bm.to_mesh(o.data)
    bm.free()
    set_colors(o, first)
    paint_now = {}
    if extra.faces:
        ek = extra.faces.layers.int.new('chi')
        for i, f in enumerate(extra.faces):
            f[ek] = i + 1
        me2 = bpy.data.meshes.new('tmp')
        extra.to_mesh(me2)
        bm = bmesh.new()
        bm.from_mesh(o.data)
        bm.from_mesh(me2)
        bm.to_mesh(o.data)
        bm.free()
        bpy.data.meshes.remove(me2)
        chi = o.data.attributes['chi'].data
        paint_now = {p.index: extra_cols[chi[p.index].value - 1] for p in o.data.polygons if chi[p.index].value > 0}
        o.data.attributes.remove(o.data.attributes['chi'])
    extra.free()
    set_colors(o, paint_now)
    weights_from(o, src)
    return o


def navi_back(j):
    # dietro: la scritta e la bandiera (tre fasce verticali, blu giallo rosso, e lo stemma in mezzo)
    t = text_mesh('Giacca_Navi_scritta', 'NAVI MOLDAVIA', 0.052, BACK @ Matrix.Translation((0, 0, 0.985)), (0.98, 0.82, 0.12))
    project(t, j, (0, 1, 0), 0.009)
    weights_from(t, j)
    w, z0, z1 = 0.075, 0.8, 0.93
    bands = [[(-1.5 * w, z0), (-0.5 * w, z0), (-0.5 * w, z1), (-1.5 * w, z1)],
             [(-0.5 * w, z0), (0.5 * w, z0), (0.5 * w, z1), (-0.5 * w, z1)],
             [(0.5 * w, z0), (1.5 * w, z0), (1.5 * w, z1), (0.5 * w, z1)]]
    cols = [(0.0, 0.25, 0.62), (0.98, 0.82, 0.0), (0.8, 0.08, 0.15)]
    f = flat('Giacca_Navi_bandiera', bands, lambda i: cols[i], BACK)
    project(f, j, (0, 1, 0), 0.005)
    weights_from(f, j)
    # lo stemma in mezzo, un filo più in fuori: uno scudo bruno
    zc = (z0 + z1) / 2
    e = flat('Giacca_Navi_stemma', [[(-0.022, zc + 0.03), (0.022, zc + 0.03), (0.022, zc - 0.01), (0, zc - 0.035), (-0.022, zc - 0.01)]],
             lambda i: (0.55, 0.33, 0.12), BACK)
    project(e, j, (0, 1, 0), 0.007)
    weights_from(e, j)
    small = [[(x0 * 0.4 + 0.16, z0 * 0.4 + 0.65), (x1 * 0.4 + 0.16, z0 * 0.4 + 0.65), (x1 * 0.4 + 0.16, z1 * 0.4 + 0.65), (x0 * 0.4 + 0.16, z1 * 0.4 + 0.65)]
             for (x0, x1) in ((-1.5 * w, -0.5 * w), (-0.5 * w, 0.5 * w), (0.5 * w, 1.5 * w))]
    c = flat('Giacca_Navi_petto', small, lambda i: cols[i], FRONT)
    project(c, j, (0, 1, 0), 0.005)
    weights_from(c, j)


def falde_cappotto(coat):
    """Le falde del cappotto lungo: due pannelli, uno per gamba, dai fianchi fin sotto il ginocchio. Ognuno segue la
    sua coscia (pesi: fianchi in alto, coscia in basso), così camminando non ci passano attraverso; dietro, fra i
    due, resta lo spacco. Un oggetto a parte (Giacca_Cappotto_falde): il gioco lo mostra col cappotto."""
    me = bpy.data.meshes.new('Giacca_Cappotto_falde')
    verts, faces, cols, wts = [], [], [], []
    base = JACKET_BASE
    dark = tuple(c * 0.72 for c in base)
    rings = [0.9, 0.82, 0.72, 0.62, 0.52, 0.43, 0.36]
    seg = 18
    for s, side in ((1, 'L'), (-1, 'R')):
        cx = s * 0.135
        # lo spacco: niente pannello nel quarto fra il dentro e il dietro (dietro = +Y)
        gap_mid = math.atan2(0.9, -s * 0.45)
        a0 = gap_mid
        a1 = gap_mid + 2 * math.pi
        first = len(verts)
        for ri, z in enumerate(rings):
            t = (0.9 - z) / 0.54
            bulge = (0.08, 0.055, 0.03)[ri] if ri < 3 else 0.0
            rx = 0.175 + 0.02 * t + bulge
            ry = 0.17 + 0.025 * t + bulge
            for j in range(seg + 1):
                a = a0 + (a1 - a0) * j / seg
                verts.append((cx + rx * math.cos(a) + (-s * 0.02 if ri == 0 else 0), (0.035 if ri < 2 else 0.015) + ry * math.sin(a), z))
                w_leg = max(0.0, min(1.0, (0.84 - z) / 0.22))
                wts.append((side, w_leg))
        for ri in range(len(rings) - 1):
            for j in range(seg):
                # lo spacco dietro, dalla metà della coscia in giù
                if rings[ri + 1] < 0.6 and (j == 0 or j == seg - 1):
                    continue
                a = first + ri * (seg + 1) + j
                b = a + seg + 1
                faces.append((a, a + 1, b + 1, b))
                cols.append(dark if ri == len(rings) - 2 else base)
    me.from_pydata(verts, [], faces)
    o = bpy.data.objects.new('Giacca_Cappotto_falde', me)
    bpy.data.collections['Vestiti'].objects.link(o)
    o.parent = RIG()
    me.materials.append(bpy.data.objects['Giacca_Tuta'].data.materials[0])
    att = me.color_attributes.new('Col', 'FLOAT_COLOR', 'CORNER')
    me.color_attributes.active_color = att
    for p, c in zip(me.polygons, cols):
        for li in p.loop_indices:
            att.data[li].color = lin(c)
    g_h = o.vertex_groups.new(name='hips')
    groups = {'L': o.vertex_groups.new(name='thigh.L'), 'R': o.vertex_groups.new(name='thigh.R')}
    for i, (side, w) in enumerate(wts):
        if w < 1:
            g_h.add([i], 1 - w, 'REPLACE')
        if w > 0:
            groups[side].add([i], w, 'REPLACE')
    a = o.modifiers.new('Armature', 'ARMATURE')
    a.object = RIG()
    # tasche con la patta e bottoni sulle falde davanti
    extra = bmesh.new()
    for s in (1, -1):
        r = bmesh.ops.create_cube(extra, size=1)
        bmesh.ops.transform(extra, matrix=Matrix.Translation((s * 0.2, -0.19, 0.62)) @ Matrix.Rotation(-s * 0.45, 4, 'Z')
                            @ Matrix.Diagonal((0.16, 0.02, 0.05, 1)), verts=r['verts'])
    me2 = bpy.data.meshes.new('tasche')
    extra.to_mesh(me2)
    extra.free()
    t = bpy.data.objects.new('Giacca_Cappotto_tasche', me2)
    bpy.data.collections['Vestiti'].objects.link(t)
    t.parent = RIG()
    me2.materials.append(bpy.data.objects['Giacca_Tuta'].data.materials[0])
    att2 = me2.color_attributes.new('Col', 'FLOAT_COLOR', 'CORNER')
    me2.color_attributes.active_color = att2
    for d in att2.data:
        d.color = lin(dark)
    for s, side in ((1, 'L'), (-1, 'R')):
        g = t.vertex_groups.new(name='thigh.' + side) if 'thigh.' + side not in t.vertex_groups else t.vertex_groups['thigh.' + side]
        idx = [v.index for v in me2.vertices if (v.co.x > 0) == (s > 0)]
        g.add(idx, 0.6, 'REPLACE')
    gh = t.vertex_groups.new(name='hips')
    gh.add([v.index for v in me2.vertices], 0.4, 'REPLACE')
    a2 = t.modifiers.new('Armature', 'ARMATURE')
    a2.object = RIG()
    return o


def cappotto():
    """il busto del cappotto: la giacca coi revers e i bottoni, tagliata ai fianchi (sotto ci sono le falde)"""
    o = jacket('Giacca_Cappotto', lapels=True)
    bm = bmesh.new()
    bm.from_mesh(o.data)
    bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.calc_center_median().z < 0.8], context='FACES')
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS')
    bm.to_mesh(o.data)
    bm.free()
    # bottoni grandi, scuri, sul lembo davanti a sinistra
    b = bmesh.new()
    for z in (0.84, 0.94, 1.04):
        r = bmesh.ops.create_uvsphere(b, u_segments=8, v_segments=4, radius=0.018)
        bmesh.ops.transform(b, matrix=Matrix.Translation((0.09, -0.3, z)) @ Matrix.Diagonal((1, 0.5, 1, 1)), verts=r['verts'])
    me = bpy.data.meshes.new('Giacca_Cappotto_bottoni')
    b.to_mesh(me)
    b.free()
    bo = bpy.data.objects.new('Giacca_Cappotto_bottoni', me)
    bpy.data.collections['Vestiti'].objects.link(bo)
    bo.parent = RIG()
    me.materials.append(bpy.data.objects['Giacca_Tuta'].data.materials[0])
    att = me.color_attributes.new('Col', 'FLOAT_COLOR', 'CORNER')
    me.color_attributes.active_color = att
    for d in att.data:
        d.color = lin((0.12, 0.1, 0.08))
    weights_from(bo, bpy.data.objects['Giacca_Tuta'])
    falde_cappotto(o)
    return o


def run(out_glb):
    import logging
    logging.disable(logging.INFO)
    shirt = maglietta()
    r = stampa_righe(shirt)
    stampe(shirt)
    jacket('Giacca_Pelle', lapels=True)
    jacket('Giacca_Bomber', puff=1.05, collar=True, cuffs=True)
    cappotto()
    j = jacket('Giacca_Navi', hood=True, stripes=(0.98, 0.82, 0.12))
    navi_back(j)
    names = [o.name for o in bpy.data.collections['Vestiti'].objects]
    bpy.context.view_layer.update()
    with bpy.context.temp_override(window=win()):
        bpy.ops.export_scene.gltf(filepath=out_glb, export_format='GLB', use_selection=False, export_yup=True,
                                  export_skins=True, export_vertex_color='ACTIVE', export_extras=False,
                                  export_animations=False)
    return names
