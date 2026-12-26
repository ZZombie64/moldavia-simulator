# Braccia nuove del Corpo: un tubo liscio per lato, spalla a palla sul perno del braccio, gomito sul perno
# dell'avambraccio, polso dentro la mano che c'è già. Pesi: braccio sopra, avambraccio sotto, sfumati al gomito.
import bpy, bmesh, math, sys, os
sys.path.insert(0, os.path.dirname(__file__))
from guscio import components
from mathutils import Vector
from collections import Counter

N = 20  # lati del tubo

def old_parts(o):
    torso, arms, hands = None, [], []
    for comp in components(o):
        zs = [o.data.vertices[i].co.z for i in comp]
        if min(zs) > 0.64 and max(zs) < 1.23 and len(comp) >= 40 and len(comp) < 100: arms.append(comp)
        elif 0.5 < min(zs) < 0.6 and max(zs) < 0.72: hands.append(comp)
    return arms, hands

def frame(d):
    d = d.normalized()
    ref = Vector((1, 0, 0)) if abs(d.x) < 0.9 else Vector((0, 1, 0))
    u = (ref - d * ref.dot(d)).normalized()
    return u, d.cross(u).normalized()

def hands_round(o):
    """le mani di prima erano a scatolette: palmo, dita e pollice arrotondati, ognuno col suo spicchio d'aria"""
    from guscio import copy_part, subdivide, paint, join
    hand = set()
    for c in components(o):
        zs = [o.data.vertices[i].co.z for i in c]
        if min(zs) > 0.45 and max(zs) < 0.72 and abs(o.data.vertices[next(iter(c))].co.x) > 0.3: hand |= c
    t = copy_part('Corpo', '_mani', lambda c, n, vs: vs[0] in hand)
    bm = bmesh.new(); bm.from_mesh(o.data); bm.verts.ensure_lookup_table()
    bmesh.ops.delete(bm, geom=[bm.verts[i] for i in hand], context='VERTS')
    bm.to_mesh(o.data); bm.free()
    # arrotondare restringe: ogni pezzo torna grosso come prima, e le dita entrano un po' di più nel palmo
    W = lambda c: [t.data.vertices[i].co.copy() for i in c]
    box = lambda P: [(min(p[k] for p in P), max(p[k] for p in P)) for k in range(3)]
    key = lambda b: tuple(round((a + z) / 2, 2) for a, z in b)
    old = [box(W(c)) for c in components(t)]
    subdivide(t, 1)
    for c in components(t):
        b = box(W(c)); m = [(a + z) / 2 for a, z in b]
        q = min(old, key=lambda o: sum(((a + z) / 2 - m[k]) ** 2 for k, (a, z) in enumerate(o)))
        palm = q[2][1] - q[2][0] > 0.1
        for i in c:
            v = t.data.vertices[i].co
            for k in range(3):
                g = 1.06 if palm or k < 2 else 1.22
                v[k] = m[k] + (v[k] - m[k]) * (q[k][1] - q[k][0]) / (b[k][1] - b[k][0]) * g
            if not palm: v.z += 0.008
    paint(t, lambda c, n: (0.88, 0.66, 0.52))
    join([o, t], 'Corpo')

def rebuild(report=print):
    o = bpy.data.objects['Corpo']; me = o.data
    arms, hands = old_parts(o)
    if not arms:
        report('BRACCIA già rifatte'); return
    names = {g.index: g.name for g in o.vertex_groups}
    info = []
    for comp in arms:
        xs = sum(me.vertices[i].co.x for i in comp) / len(comp)
        groups = Counter(names[g.group] for i in comp for g in me.vertices[i].groups if g.weight > 0.3)
        info.append((xs, groups))
        report('VECCHIO BRACCIO', round(xs, 3), dict(groups))
    col = me.color_attributes['Col']
    report('COLORE', col.domain, col.data_type)
    # colore della pelle delle braccia vecchie
    if col.domain == 'CORNER':
        skin = Counter(tuple(round(x, 4) for x in col.data[l.index].color) for l in me.loops if l.vertex_index in arms[0]).most_common(1)[0][0]
    else:
        skin = Counter(tuple(round(x, 4) for x in col.data[i].color) for i in arms[0]).most_common(1)[0][0]
    # polsi: la cima di ogni mano
    wrists = {}
    for comp in hands:
        top = max(me.vertices[i].co.z for i in comp)
        ring = [me.vertices[i].co for i in comp if me.vertices[i].co.z > top - 0.025]
        c = sum(ring, Vector()) / len(ring)
        r = sum((Vector((p.x, p.y)) - Vector((c.x, c.y))).length for p in ring) / len(ring)
        k = 1 if c.x > 0 else -1
        if k not in wrists or top > wrists[k][2]: wrists[k] = (c, r, top)
        report('POLSO', tuple(round(x, 3) for x in c), 'raggio', round(r, 3), 'cima', round(top, 3))
    bm = bmesh.new(); bm.from_mesh(me)
    bm.verts.ensure_lookup_table()
    report('PELLE', skin)
    bmesh.ops.delete(bm, geom=[bm.verts[i] for comp in arms for i in comp], context='VERTS')
    dl = bm.verts.layers.deform.verify()
    mark = bm.verts.layers.int.new('_nuovo')
    cl = (bm.loops.layers.float_color if col.data_type == 'FLOAT_COLOR' else bm.loops.layers.color).get('Col') if col.domain == 'CORNER' else None
    cv = None if cl else (bm.verts.layers.float_color.get('Col') or bm.verts.layers.color.get('Col'))
    gi = {g.name: g.index for g in o.vertex_groups}
    for s in (1, -1):
        side = next(n[-1] for xs, g in info if (xs > 0) == (s > 0) for n in g if n.startswith('upper_arm'))
        up, fore = gi[f'upper_arm.{side}'], gi[f'forearm.{side}']
        sh = Vector((s * 0.30, 0.0, 1.12))     # perno del braccio
        el = Vector((s * 0.36, 0.03, 0.88))    # perno dell'avambraccio
        wc, wr, top = wrists[s]
        wr_end = Vector((wc.x, wc.y, top - 0.035))   # il tubo entra un po' nella mano
        R_sh, R_up, R_el, R_wr = 0.074, 0.066, 0.058, max(0.04, wr * 1.05)
        rings = []   # (centro, direzione, raggio, peso sul braccio)
        d0 = (el - sh).normalized()
        # la spalla: niente palla, il tubo esce dal busto vicino al collo e gira in giù. Il perno gira attorno a x, e
        # questo pezzo sta lungo x: anche a braccio alzato resta al suo posto
        neck, bend = sh + Vector((-s * 0.13, 0, 0.022)), sh + Vector((-s * 0.012, 0, 0.026))
        end = sh + d0 * 0.05
        for k in range(11):
            t = k / 11
            c = neck.lerp(bend, t).lerp(bend.lerp(end, t), t)
            d = (bend - neck).lerp(end - bend, t).normalized()
            rings.append((c, d, 0.05 + (R_sh - 0.05) * min(1, t * 1.5), 1.0))
        L1 = (el - sh).length; L2 = (wr_end - el).length
        n1, n2 = 12, 12
        for k in range(n1 + 1):
            t = k / n1
            if t * L1 < 0.05: continue           # fin qui è la curva della spalla
            r = R_sh + (R_up - R_sh) * min(1, t * 3) + (R_el - R_up) * max(0, (t - 0.5) * 2)
            rings.append((sh.lerp(el, t), d0, r, 1.0))
        d1 = (wr_end - el).normalized()
        for k in range(1, n2 + 1):
            t = k / n2
            r = R_el + (R_wr - R_el) * t ** 1.3
            rings.append((el.lerp(wr_end, t), d1, r, 1.0))
        # gomito morbido: direzione media e peso sfumato in 5 cm attorno al perno
        verts_rings = []
        u0, v0 = frame(Vector((0, 0, -1)))
        for c, d, r, _ in rings:
            # direzione morbida vicino al gomito
            dist = (c - el).dot(d1) if d is d1 else (c - el).dot(d0)
            dd = d
            if abs(dist) < 0.05:
                t = (dist + 0.05) / 0.1
                dd = d0.lerp(d1, t).normalized()
            # stessa fase attorno all'asse, anche dove il tubo gira: v resta la direzione avanti-dietro
            v = Vector((0, 1, 0)); v = (v - dd * v.dot(dd)).normalized(); u = v.cross(dd).normalized()
            ring = []
            for j in range(N):
                a = 2 * math.pi * j / N
                p = c + (u * math.cos(a) + v * math.sin(a)) * max(r, 0.0005)
                ring.append(p)
            # peso: sopra il gomito braccio, sotto avambraccio
            h = (c - el).dot(d0)
            wf = min(1, max(0, 0.5 + h / 0.08))      # 0 a 4 cm sopra il gomito, 1 a 4 cm sotto (h cresce scendendo)
            verts_rings.append((ring, wf))
        V = []
        for ring, wf in verts_rings:
            row = []
            for p in ring:
                bv = bm.verts.new(p); bv[mark] = 1
                if wf < 1: bv[dl][up] = 1 - wf
                if wf > 0: bv[dl][fore] = wf
                row.append(bv)
            V.append(row)
        # punta della cupola
        tip = bm.verts.new(neck - Vector((s * 0.02, 0, 0))); tip[dl][up] = 1.0; tip[mark] = 1
        faces = []
        for j in range(N):
            faces.append(bm.faces.new((tip, V[0][(j + 1) % N], V[0][j])))
        for i in range(len(V) - 1):
            for j in range(N):
                j2 = (j + 1) % N
                faces.append(bm.faces.new((V[i][j], V[i][j2], V[i + 1][j2], V[i + 1][j])))
        for f in faces: f.smooth = True
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    bm.to_mesh(me); bm.free(); me.update()
    new = [a.value for a in me.attributes['_nuovo'].data]
    col = me.color_attributes['Col']
    for l in me.loops:
        if new[l.vertex_index]: col.data[l.index].color = skin
    me.attributes.remove(me.attributes['_nuovo'])
    hands_round(o)
    report('BRACCIA NUOVE', len(o.data.vertices))

