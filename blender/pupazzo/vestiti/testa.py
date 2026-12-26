# Le teste della banda, una per ruolo [deciso da Phil, 26 dicembre], nello stile degli altri personaggi: plastilina, pezzi
# grossi e tondi, un colore per pezzo, niente dettagli fini. Il cranio è quello di sempre, con occhi e orecchie nello stesso
# posto, così cappelli, occhiali e capelli vanno bene a tutti; cambiano naso, mandibola, sopracciglia, bocca.
# Ogni testa è un pezzo del file, Faccia_<Ruolo>; i baffetti sono a parte (Pelo_<Ruolo>): il gioco li toglie quando si
# mettono i baffi o la barba dell'armadio.
import bpy, bmesh, math
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from guscio import components, join, lin, win
from forme import Mesh, Env, sweep, blob
import accessori as acc
import capelli

SKIN, NOSE, SHADE = (0.88, 0.66, 0.52), (0.87, 0.63, 0.49), (0.8, 0.57, 0.45)
RED, BLUSH = (0.88, 0.45, 0.4), (0.9, 0.58, 0.48)
WHITE, BLACK, DARK = (0.95, 0.95, 0.92), (0.06, 0.05, 0.05), (0.24, 0.08, 0.08)
GOLD, TOOTH = (0.95, 0.72, 0.18), (0.93, 0.9, 0.78)
EYE, R_EYE = Vector((0.085, -0.2, 1.524)), 0.047
#: (la mandibola sta anche nel gioco: JAWS in client/src/assets/pupazzo.ts)
#: naso (x, sporgenza, z, raggi), mandibola (larga, avanti, giù), palpebre (gradi: più basso = più chiuse; inclinate),
#: sopracciglia (z in dentro, z in fuori, grosse), bocca (larga, angoli su, storta), denti (x, colore, largo, lungo)
FACCE = dict(
    Autista=dict(nose=(0, -0.272, 1.443, 0.064, 0.064, 0.06), nose_col=RED, jaw=(0, 0, 0), lid=(24, -8),
                 brow=(1.583, 1.592, 0.017), mono=True, brow_col=(0.2, 0.13, 0.09), beard=(0.56, 0.4, 0.31), blush=True,
                 mouth=(0.066, -0.008, 0.1), teeth=((-0.03, GOLD, 0.014, 0.017), (0.036, TOOTH, 0.013, 0.015))),
    Scassinatore=dict(nose=(0, -0.283, 1.43, 0.034, 0.072, 0.036), bridge=0.026, jaw=(-0.2, 0.012, 0.008), lid=(8, 4),
                      brow=(1.578, 1.594, 0.012), lift=0.024, brow_col=(0.12, 0.1, 0.1),
                      mouth=(0.058, 0.01, -0.22), teeth=((0.02, GOLD, 0.012, 0.012),)),
    Armato=dict(nose=(0, -0.25, 1.443, 0.06, 0.042, 0.042), jaw=(0.13, 0.018, 0.01), lid=(14, -14),
                brow=(1.572, 1.59, 0.016), brow_col=(0.27, 0.18, 0.11), beard=(0.66, 0.48, 0.37), scar=True,
                mouth=(0.06, -0.006, 0), teeth=()),
    Forte=dict(nose=(0.018, -0.262, 1.44, 0.056, 0.055, 0.052), bridge=0.03, jaw=(0.2, 0.03, 0.02), lid=(30, 10),
               brow=(1.598, 1.588, 0.019), brow_col=(0.33, 0.19, 0.1), ear=1.2, blush=True,
               mouth=(0.074, 0.012, 0.03), teeth=((-0.034, TOOTH, 0.014, 0.016), (0.034, TOOTH, 0.014, 0.016))),
    Fred=dict(nose=(0, -0.25, 1.452, 0.041, 0.045, 0.039), jaw=(-0.13, 0, -0.012), lid=(44, 0),
              brow=(1.604, 1.606, 0.012), brow_col=(0.5, 0.31, 0.16), ear=1.15, flap=0.5, blush=True,
              mouth=(0.062, 0.016, 0), teeth=((-0.0125, TOOTH, 0.0125, 0.02), (0.0125, TOOTH, 0.0125, 0.02))),
)


def bones():
    """l'osso delle palpebre, figlio della testa: il gioco lo gira per chiudere gli occhi"""
    r = bpy.data.objects['Rig_Pupazzo']
    if 'palpebre' in r.data.bones: return
    with bpy.context.temp_override(window=win(), object=r, active_object=r, selected_objects=[r]):
        bpy.context.view_layer.objects.active = r
        bpy.ops.object.mode_set(mode='EDIT')
        b = r.data.edit_bones.new('palpebre'); b.head = (0, EYE.y, EYE.z); b.tail = (0, EYE.y - 0.1, EYE.z)
        b.parent = r.data.edit_bones['head']
        bpy.ops.object.mode_set(mode='OBJECT')


def skull():
    """toglie dal Corpo la faccia di prima; del cranio tiene la forma, un filo più liscia: (punti, facce). Il cranio
    vecchio resta finché ci si appoggiano capelli e cappelli: lo toglie finish()"""
    o = bpy.data.objects['Corpo']; me = o.data; W = o.matrix_world
    cs = components(o); big = next(c for c in cs if len(c) == 132)
    old = [c for c in cs if c is not big and min((W @ me.vertices[i].co).z for i in c) > 1.2 and len(c) != 30]
    ids = sorted(big); new = {i: k for k, i in enumerate(ids)}
    t = bpy.data.meshes.new('_cranio')
    t.from_pydata([W @ me.vertices[i].co for i in ids], [], [tuple(new[i] for i in p.vertices) for p in me.polygons if p.vertices[0] in big])
    s = bpy.data.objects.new('_cranio', t); bpy.context.scene.collection.objects.link(s)
    s.modifiers.new('t', 'SUBSURF').levels = 1
    dg = bpy.context.evaluated_depsgraph_get(); dg.update()
    e = bpy.data.meshes.new_from_object(s.evaluated_get(dg))
    # la suddivisione restringe: la si riporta alla misura di prima
    k = max(abs((W @ me.vertices[i].co).x) for i in ids) / max(abs(v.co.x) for v in e.vertices)
    c = Vector((0, 0, 1.477))
    out = [c + (v.co - c) * k for v in e.vertices], [tuple(p.vertices) for p in e.polygons]
    bpy.data.objects.remove(s, do_unlink=True)
    drop(o, old)
    return out


def drop(o, comps):
    bm = bmesh.new(); bm.from_mesh(o.data); bm.verts.ensure_lookup_table()
    bmesh.ops.delete(bm, geom=[bm.verts[i] for c in comps for i in c], context='VERTS')
    bm.to_mesh(o.data); bm.free(); o.data.update()


def finish():
    """alla fine di tutto: il cranio vecchio sta dentro le teste nuove, via"""
    bpy.data.objects.remove(bpy.data.objects['_testa_neutra'], do_unlink=True)
    o = bpy.data.objects['Corpo']
    drop(o, [c for c in components(o) if len(c) == 132 and max(o.data.vertices[i].co.z for i in c) > 1.7])


def soft(a, b, x):
    t = min(1, max(0, (x - a) / (b - a)))
    return t * t * (3 - 2 * t)


def ball(m, c, r, col, nu=14, nv=8, yaw=0.0):
    X, Y = Vector((math.cos(yaw), math.sin(yaw), 0)), Vector((-math.sin(yaw), math.cos(yaw), 0))
    blob(m, Vector(c), X * r[0], Y * r[1], Vector((0, 0, r[2])), col, e1=1, e2=1, nu=nu, nv=nv)


def ears(m, f):
    e = f.get('ear', 1)
    for s in (1, -1):
        yaw = s * (0.25 + f.get('flap', 0))
        ball(m, (s * 0.238, 0.01, 1.475), (0.022, 0.044 * e, 0.06 * e), SKIN, yaw=yaw)
        d = Vector((math.cos(yaw), math.sin(yaw), 0)) * s
        ball(m, Vector((s * 0.238, 0.004, 1.473)) + d * 0.013, (0.013, 0.026 * e, 0.038 * e), SHADE, 10, 6, yaw)


def nose(m, f, top):
    """top: l'attaccatura fra gli occhi"""
    x, y, z, rx, ry, rz = f['nose']
    if f.get('bridge'):
        b = f['bridge']; mid = Vector((-x * 1.1, (top.y + y) / 2 - 0.006, 1.495))
        sweep(m, [top + Vector((0, 0.012, 0)), mid, Vector((x, y, z))], b, b, SKIN, seg=10)
    ball(m, (x, y, z), (rx, ry, rz), f.get('nose_col', NOSE), 16, 10)


def neutral(base):
    """la testa con la mandibola di mezzo, i nasi di tutti e gli occhi: ci si appoggia quello che si mette in faccia.
    Il gioco poi allarga o stringe quei pezzi con la mandibola di chi li porta (JAWS in client/src/assets/pupazzo.ts)"""
    P, F = base; m = Mesh(); vs = [m.v(p) for p in P]
    for q in F: m.f(tuple(vs[i] for i in q), SKIN)
    top = TREE.ray_cast(Vector((0, -0.8, 1.545)), Vector((0, 1, 0)))[0]
    for f in FACCE.values(): nose(m, f, top)
    for n in ('Forte', 'Fred'): ears(m, FACCE[n])
    for s in (1, -1): ball(m, (s * EYE.x, EYE.y, EYE.z), (R_EYE + 0.0075,) * 3, WHITE, 16, 10)
    acc.make('_testa_neutra', m, ('bone', 'head'))


def build_one(name, f, base):
    P, F = base; wide, fwd, down = f['jaw']; m = Mesh()
    pts = []
    for p in P:          # la mandibola: più larga, più avanti, più giù
        k = (1 - soft(1.29, 1.46, p.z)) * (0.35 + 0.65 * soft(1.2, 1.29, p.z)); q = p.copy()
        q.x *= 1 + wide * k * soft(0.13, 0, p.y)          # la nuca no: ci stanno i capelli
        q.y -= fwd * k * soft(0.05, -0.2, p.y) if p.y < 0.05 else 0
        q.z -= down * k * soft(0.1, -0.1, p.y)
        pts.append(q)
    vs = [m.v(p) for p in pts]
    for q in F:
        m.f(tuple(vs[i] for i in q), SKIN)
    env = Env([]); env.trees = [BVHTree.FromPolygons(pts, F)]
    front = lambda x, z: env.ray((x, -0.8, z), (0, 1, 0))
    ears(m, f); nose(m, f, front(0, 1.545)[0])
    # occhi, luce, palpebre
    for s in (1, -1):
        C = Vector((s * EYE.x, EYE.y, EYE.z))
        ball(m, C, (R_EYE,) * 3, WHITE, 16, 10)
        look = Vector((-s * 0.06, -1, -0.12)).normalized()
        ball(m, C + look * (R_EYE - 0.004), (0.02, 0.008, 0.022), BLACK, 12, 6)
        ball(m, C + look * (R_EYE + 0.003) + Vector((-0.007, 0, 0.009)), (0.005, 0.003, 0.005), WHITE, 8, 4)
    # guance
    if f.get('blush'):
        for s in (1, -1):
            h, n = front(s * 0.158, 1.44)[:2]
            U = n.cross(Vector((0, 0, 1))).normalized()
            blob(m, h - n * 0.004, U * 0.044, n * 0.0115, n.cross(U) * 0.034, BLUSH, e1=1, e2=1, nu=12, nv=6)
    # bocca: una striscia scura, il labbro sotto, un dente o due
    w, up, skew = f['mouth']; zm = 1.36
    at = lambda t, dz=0.0: front(w * t, zm + up * t * t + skew * w * t * 0.5 + dz)
    row = [at(t / 5) for t in range(-5, 6)]
    thin = lambda r: (lambda t: r * (0.45 + 0.55 * math.sin(math.pi * t)))
    sweep(m, [h[0] for h in row], 0.006, thin(0.0125), DARK, seg=8, normals=[h[1] for h in row])
    low = [at(t / 5 * 0.85, -0.018) for t in range(-5, 6)]
    sweep(m, [h[0] for h in low], 0.011, thin(0.0095), (0.76, 0.46, 0.4), seg=8, normals=[h[1] for h in low])
    for tx, tc, tw, th in f['teeth']:
        h, n = at(tx / w, 0.004)[:2]; U = n.cross(Vector((0, 0, 1))).normalized()
        blob(m, h + n * 0.006 - Vector((0, 0, th * 0.35)), U * tw * 0.92, n * 0.005, Vector((0, 0, th * 0.75)), tc, e1=0.4, e2=0.4, nu=10, nv=6)
    # sopracciglia: un salsicciotto per una, appoggiato alla fronte
    zi, zo, r = f['brow']
    for s in (1, -1):
        up = f.get('lift', 0) if s < 0 else 0
        ts = [i / 6 for i in range(7)]; x0 = 0.0 if f.get('mono') else 0.032
        bs = [front(s * (x0 + (0.145 - x0) * t), zi + (zo - zi) * t + up * math.sin(math.pi * (0.2 + 0.7 * t)) - 0.012 * t ** 4) for t in ts]
        sweep(m, [h[0] + h[1] * r * 0.35 for h in bs], r * 0.8, (lambda t: r * (1 - 0.45 * t)) if f.get('mono') else (lambda t: r * (1.05 - 0.4 * t)), f['brow_col'], seg=10, normals=[h[1] for h in bs])
    if f.get('scar'):
        hs = [front(-0.118 + 0.012 * t, 1.655 - 0.028 * t) for t in range(3)]
        sweep(m, [h[0] for h in hs], 0.005, 0.006, (0.95, 0.75, 0.68), seg=8, normals=[h[1] for h in hs])
    head = acc.make('_testa', m, ('bone', 'head'))
    if f.get('beard'):          # la barba di tre giorni: tinta sulla pelle, sfumata al bordo
        a, b = Vector(lin(SKIN)), Vector(lin(f['beard'])); att = head.data.color_attributes['Col']
        for p in head.data.polygons[:len(F)]:
            for li in p.loop_indices:
                q = pts[head.data.loops[li].vertex_index]; top = 1.4 + 0.07 * soft(0.09, 0.22, abs(q.x))
                att.data[li].color = a.lerp(b, (1 - soft(top - 0.02, top + 0.02, q.z)) * (1 - soft(0.03, 0.08, q.y)))
    # sotto i capelli la testa è scura: dove una faccia affiora non si vede
    att = head.data.color_attributes['Col']
    def hairy(i):
        q = pts[i]
        return q.z > capelli.lerp(capelli.LINE, abs(math.degrees(math.atan2(q.x, -(q.y - capelli.C.y))))) + 0.004
    for p in head.data.polygons[:len(F)]:
        if all(hairy(i) for i in p.vertices):
            for li in p.loop_indices: att.data[li].color = lin(capelli.HAIR[1])
    # le palpebre: mezze palle attorno all'occhio
    m = Mesh(); a0, tilt = f['lid']; N, K = 14, 7
    for s in (1, -1):
        C = Vector((s * EYE.x, EYE.y, EYE.z)); rows = []
        for k in range(K):
            row = []
            for i in range(N + 1):
                b = math.radians(-90 + 180 * i / N); e = math.radians(a0 + tilt * math.sin(b) + k * 22)
                d = Vector((s * math.sin(b), -math.cos(b) * math.cos(e), math.cos(b) * math.sin(e)))
                row.append(m.v(C + d * (R_EYE + (0.001 if k == 0 else 0.007))))
            rows.append(row)
        for k in range(K - 1):
            for i in range(N):
                q = (rows[k][i], rows[k][i + 1], rows[k + 1][i + 1], rows[k + 1][i])
                m.f(q if s > 0 else q[::-1], SHADE)
    lid = acc.make('_palpebre', m, ('bone', 'palpebre'))
    # la faccia buona in fuori: l'effetto plastilina del gioco sposta la pelle lungo la normale
    for p in lid.data.polygons:
        if p.normal.dot(p.center - Vector((math.copysign(EYE.x, p.center.x), EYE.y, EYE.z))) < 0: p.flip()
    lid.data.update()
    o = join([head, lid], 'Faccia_' + name)
    if name == 'Scassinatore':          # i suoi baffetti: due virgole
        m = Mesh()
        for s in (1, -1):
            hs = [front(s * (0.006 + 0.052 * t / 5), 1.387 - 0.016 * (t / 5) ** 2) for t in range(6)]
            sweep(m, [h[0] + h[1] * 0.003 for h in hs], 0.007, lambda t: 0.0085 * (1 - 0.7 * t), (0.12, 0.1, 0.1), seg=8, normals=[h[1] for h in hs])
        acc.make('Pelo_' + name, m, ('bone', 'head'))
    return o


#: la testa nuova, per appoggiarci i capelli
TREE = None


def build():
    global TREE
    bones(); base = skull(); TREE = BVHTree.FromPolygons(*base)
    for n, f in FACCE.items(): build_one(n, f, base)
    neutral(base)
    for o in bpy.data.collections['Vestiti'].objects: o.data.name = o.name
