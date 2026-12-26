# Accessori del pupazzo, rifatti in Blender: occhiali (tre), baffi, sigaretta, catena, cuffie, sciarpa, borsello,
# orologio, anelli, guanti. Ognuno è un pezzo del file (Acc_<nome>) coi pesi delle ossa: il gioco lo mostra solo a
# chi lo porta (characters/puppet.ts) e si muove con la pelle che ha sotto. Colori fissi: non si tingono.
# Si appoggiano sulle superfici vere (raggi sul corpo e sui vestiti), quindi vanno fatti dopo i vestiti.
import bpy, bmesh, math, sys, os
sys.path.insert(0, os.path.dirname(__file__))
from mathutils import Vector
from guscio import copy_part, set_material, components, lin, remove, join
from forme import Mesh, Env, sweep, torus, blob, slab, chaikin, resample
import attrezzi

GOLD = (0.95, 0.74, 0.22)
GOLD_D = (0.72, 0.52, 0.14)
GOLD_L = (1.0, 0.86, 0.4)
STEEL = (0.74, 0.74, 0.78)
BLACK = (0.06, 0.06, 0.07)
LEATHER = (0.33, 0.19, 0.1)
LEATHER_D = (0.23, 0.13, 0.07)
UP = Vector((0, 0, 1))

def mat(): return bpy.data.objects['Giacca_Tuta'].data.materials[0]


def make(name, m, weights, smooth=True):
    """oggetto Acc_* nella collezione dei vestiti: pesi ('bone', osso) o ('surface', [oggetti])"""
    remove(name)
    o = copy_part('Corpo', name, lambda c, n, vs: False)
    bm = m.bm
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    bm.to_mesh(o.data); bm.free()
    if weights[0] == 'bone':
        g = o.vertex_groups.get(weights[1]) or o.vertex_groups.new(name=weights[1])
        g.add(list(range(len(o.data.vertices))), 1.0, 'REPLACE')
    else:
        attrezzi.surface_weights(o, weights[1], smooth=weights[2] if len(weights) > 2 else 0)
    me = o.data
    for a in list(me.color_attributes): me.color_attributes.remove(a)
    att = me.color_attributes.new('Col', 'FLOAT_COLOR', 'CORNER')
    for p, c in zip(me.polygons, m.cols):
        cl = lin(c)
        for li in p.loop_indices: att.data[li].color = cl
        p.use_smooth = smooth
    me.color_attributes.active_color = att
    me.color_attributes.render_color_index = me.color_attributes.find('Col')
    set_material(o, mat())
    return o


# ------------------------------------------------------------------ la testa
SKIN = None
def skin():
    """dove si appoggia quello che si mette in testa: la testa neutra (testa.py), e il collo"""
    return Env(['_testa_neutra', 'Corpo'])

def depth(x, z):
    """quanto sporge la faccia (y, davanti = -y) in (x, z)"""
    h = SKIN.ray((x, -0.8, z), (0, 1, 0))
    return h[0].y if h else -0.2

def side(y, z, s):
    h = SKIN.ray((s * 0.8, y, z), (-s, 0, 0))
    return abs(h[0].x) if h else 0.2

CX, CZ = 0.094, 1.515           # centro delle lenti (gli occhi sono a ±0,08, 1,51)

def outline(kind):
    if kind == 'tondi':
        return [Vector((0.041 * math.cos(a), 0.039 * math.sin(a), 0)) for a in [2 * math.pi * i / 32 for i in range(32)]]
    if kind == 'sole':
        p = [(-0.05, 0.034), (0.0, 0.037), (0.05, 0.036), (0.058, 0.014), (0.052, -0.016), (0.032, -0.033),
             (0.0, -0.035), (-0.022, -0.029), (-0.042, -0.01), (-0.05, 0.016)]
    else:   # a goccia: in alto quasi dritti, giù verso fuori
        p = [(-0.045, 0.029), (-0.01, 0.035), (0.03, 0.035), (0.056, 0.022), (0.063, -0.006), (0.053, -0.033),
             (0.026, -0.05), (-0.006, -0.047), (-0.031, -0.031), (-0.045, -0.002)]
    return chaikin([Vector((u, v, 0)) for u, v in p], 2, closed=True)


def glasses(kind):
    WRAP = 0.2                                   # le lenti girano un po' verso le tempie
    ol = outline(kind)
    y0 = min(depth(CX + p.x, CZ + p.y) - 0.012 - WRAP * p.x for p in ol)
    at = lambda s, p: Vector((s * (CX + p.x), y0 + WRAP * p.x, CZ + p.y))
    nrm = lambda s: Vector((s * WRAP, -1, 0)).normalized()
    style = {'sole': dict(r=0.0055, d=0.0042, shape=3.0, frame=BLACK, lens=(0.05, 0.05, 0.07), temple=BLACK, tip=BLACK, tr=0.0045),
             'tondi': dict(r=0.0024, d=0.0024, shape=2.0, frame=(0.66, 0.62, 0.52), lens=None, temple=(0.66, 0.62, 0.52), tip=(0.12, 0.1, 0.09), tr=0.0021),
             'goccia': dict(r=0.0022, d=0.0024, shape=2.0, frame=GOLD, lens=(0.33, 0.24, 0.13), temple=GOLD, tip=(0.12, 0.1, 0.09), tr=0.0021)}[kind]
    m = Mesh()
    for s in (1, -1):
        ring = [at(s, p) for p in ol]
        sweep(m, ring, style['r'], style['d'], style['frame'], seg=8, closed=True, normals=[nrm(s)] * len(ring), shape=style['shape'])
        if style['lens']:
            cen = sum(ring, Vector()) / len(ring)
            slab(m, [c.lerp(cen, 0.04) for c in ring], nrm(s), 0.0024, style['lens'])
        else:   # vetro chiaro: si vedono gli occhi, resta un riflesso in alto
            g = [at(s, Vector((0.012 + 0.016 * math.cos(a), 0.018 + 0.007 * math.sin(a), 0))) for a in [2 * math.pi * i / 10 for i in range(10)]]
            slab(m, g, nrm(s), 0.001, (0.93, 0.96, 0.98))
        # stanghetta: dalla cerniera fuori dalla lente, lungo la testa, sopra l'orecchio e giù dietro
        hp = max(ol, key=lambda p: p.x - 3 * abs(p.y - 0.02))
        H = at(s, hp)
        ZT = CZ + 0.021
        path = [H, H + Vector((s * 0.004, 0.012, 0))]
        xs = abs(H.x) + 0.004
        for y in (-0.2, -0.16, -0.12, -0.08, -0.04, 0.0, 0.03):
            xs = max(xs, side(y, ZT, s) + 0.0055)
            path.append(Vector((s * xs, y, ZT)))
        path.append(Vector((s * (side(0.07, 1.5, s) + 0.005), 0.07, 1.505)))
        path.append(Vector((s * (side(0.075, 1.47, s) + 0.004), 0.072, 1.472)))
        path = chaikin(path, 2)
        tr = style['tr']
        sweep(m, path, tr, tr * (0.6 if kind == 'sole' else 1.0), lambda t, a: style['tip'] if t > 0.8 else style['temple'],
              seg=6, normals=[Vector((s, 0, 0))] * len(path), cap_col=style['tip'])
        if kind == 'sole':
            blob(m, H + Vector((s * 0.002, 0.004, 0)), (0.006, 0, 0), (0, 0.008, 0), (0, 0, 0.007), BLACK, nu=8, nv=6)
        # naselli sul naso (solo quelli di metallo)
        if kind != 'sole':
            np_ = Vector((s * 0.034, depth(0.034, CZ - 0.012) - 0.003, CZ - 0.012))
            blob(m, np_, (0.003, 0, 0), (0, 0.002, 0), (0, 0, 0.006), (0.9, 0.9, 0.88), nu=8, nv=6)
    # ponte sul naso; quelli a goccia hanno anche la barra sopra
    a = at(-1, Vector((-0.047, 0.018, 0))) if kind != 'tondi' else at(-1, Vector((-0.04, 0.008, 0)))
    b = Vector((-a.x, a.y, a.z))
    mid = Vector((0, depth(0, a.z + 0.008) - 0.009, a.z + 0.01))
    br = chaikin([a, a.lerp(mid, 0.5) + Vector((0, -0.003, 0.004)), mid, b.lerp(mid, 0.5) + Vector((0, -0.003, 0.004)), b], 2)
    sweep(m, br, style['r'] * (0.8 if kind == 'sole' else 1), style['d'], style['frame'], seg=8, shape=style['shape'])
    if kind == 'goccia':
        ya = min(depth(x, CZ + 0.037) for x in (0, 0.03, 0.06)) - 0.01
        bar = [Vector((-0.06, y0 + WRAP * -0.034 + 0.001, CZ + 0.034)), Vector((0, ya, CZ + 0.038)),
               Vector((0.06, y0 + WRAP * -0.034 + 0.001, CZ + 0.034))]
        sweep(m, chaikin(bar, 2), 0.002, 0.002, GOLD, seg=6)
    return make('Acc_Occhiali_' + kind.capitalize(), m, ('bone', 'head'))


def moustache():
    m = Mesh()
    half = [(0.0, 1.374), (0.026, 1.373), (0.052, 1.368), (0.077, 1.359), (0.099, 1.347), (0.118, 1.331), (0.131, 1.312)]
    xz = [(-x, z) for x, z in reversed(half[1:])] + half
    pts = [Vector((x, depth(x, z) - 0.006, z)) for x, z in xz]
    pts = chaikin(pts, 2)
    r = lambda t: 0.0045 + 0.019 * math.sin(math.pi * t) ** 0.55
    hair = (0.27, 0.16, 0.09)
    dark = (0.17, 0.1, 0.06)
    sweep(m, pts, r, lambda t: r(t) * 0.62, lambda t, a: dark if int(a / (2 * math.pi) * 14) % 3 == 0 else hair,
          seg=14, normals=[Vector((0, -1, 0))] * len(pts))
    return make('Acc_Baffi', m, ('bone', 'head'))


def cigarette():
    m = Mesh()
    x, z = 0.068, 1.368
    S = Vector((x, depth(x, z) + 0.008, z))
    D = Vector((0.32, -0.9, -0.24)).normalized()
    L = 0.09
    pts = [S + D * (L * i / 8) for i in range(9)]
    def c(t, a):
        if t < 0.27: return (0.86, 0.6, 0.3) if int(a * 3) % 2 else (0.8, 0.53, 0.25)     # filtro
        if t > 0.92: return (0.42, 0.4, 0.38)                                               # cenere
        return (0.96, 0.95, 0.92)
    sweep(m, pts, 0.0072, 0.0072, c, seg=10, cap_col=(1.0, 0.45, 0.1))
    blob(m, S + D * (L + 0.001), D.cross(UP).normalized() * 0.0062, D.cross(UP).cross(D).normalized() * 0.0062, D * 0.0025,
         (1.0, 0.5, 0.12), nu=10, nv=4)
    return make('Acc_Sigaretta', m, ('bone', 'head'))


# ------------------------------------------------------------------ collo e busto
def torso_parts():
    """copia del corpo con solo busto e collo: i pesi del busto (le braccia restano fuori)"""
    import capi
    T, _ = capi.body_sets()
    o = bpy.data.objects['Corpo']
    neck = [c for c in components(o) if len(c) == 30]
    keep = set(T).union(*neck) if neck else set(T)
    return copy_part('Corpo', '_tronco', lambda c, n, vs: all(i in keep for i in vs))


def ring_points(env, zf, n=240, off=0.0045, axis_y=0.02):
    """giro attorno al collo/busto: per ogni angolo (0 = davanti) un raggio orizzontale verso l'asse"""
    out = []
    for i in range(n):
        ph = 2 * math.pi * i / n
        d = Vector((math.sin(ph), -math.cos(ph), 0))
        z = zf(ph)
        h = env.toward((0, axis_y, z), d, 0.6)
        if h: out.append((h[0] + h[1] * off, h[1], ph))
    return out


def chain():
    env = Env(['_tronco', 'Maglietta', 'Canottiera'])
    # attorno al collo in alto (sopra le spalle), giù sul petto solo davanti
    zf = lambda ph: 1.24 - 0.195 * ((1 + math.cos(ph)) / 2) ** 4
    ring = ring_points(env, zf)
    pts = resample(chaikin([p for p, _, _ in ring], 1, closed=True), 0.0105, closed=True)
    m = Mesh()
    nrm = []
    for p in pts:
        h = env.toward((0, 0.02, p.z), Vector((p.x, p.y - 0.02, 0)), 0.6)
        nrm.append(h[1] if h else Vector((p.x, p.y, 0)).normalized())
    for i, p in enumerate(pts):
        t = (pts[(i + 1) % len(pts)] - pts[i - 1]).normalized()
        n = nrm[i]
        b = t.cross(n).normalized()
        axis = n if i % 2 == 0 else b
        torus(m, p, axis, 0.0062, 0.0019, GOLD, nu=6, nv=3, u_dir=t, stretch=1.3)
    # la medaglia sotto il punto più basso, davanti
    low = min(range(len(pts)), key=lambda i: pts[i].z + 0.5 * abs(pts[i].x))
    P = pts[low]
    h = env.ray((0, -0.8, P.z - 0.03), (0, 1, 0))
    n = h[1] if h else Vector((0, -1, 0))
    C = h[0] + n * 0.0075
    torus(m, P + Vector((0, -0.002, -0.008)), Vector((1, 0, 0)), 0.005, 0.0016, GOLD, nu=8, nv=4)
    side_ = n.cross(UP).normalized()
    up = side_.cross(n).normalized()
    blob(m, C, side_ * 0.021, up * 0.021, n * 0.0035, lambda u, v, w: GOLD_D if (u * u + v * v) > 0.8 else GOLD, e1=0.25, e2=1.0, nu=24, nv=6)
    star = []
    for k in range(10):
        a = math.pi / 2 + math.pi * k / 5
        r = 0.013 if k % 2 == 0 else 0.0055
        star.append(C + n * 0.0042 + side_ * (r * math.cos(a)) + up * (r * math.sin(a)))
    slab(m, star, n, 0.0018, GOLD_L)
    o = make('Acc_Catena', m, ('surface', ['_tronco']))
    return o


def all_env():
    names = ['_tronco', 'Maglietta', 'Pantaloni_Jeans', 'Canottiera'] + [o.name for o in bpy.data.collections['Vestiti'].objects if o.name.startswith('Giacca_')]
    return Env(names)


def headphones():
    env = all_env()
    m = Mesh()
    cups = {}
    for s in (1, -1):
        d = Vector((s * math.sin(0.85), -math.cos(0.85), 0))
        h = env.ray(Vector((0, 0.02, 1.2)) + d * 0.16 + UP * 0.5, -UP)
        # coppe sdraiate sul colletto, girate in avanti: da davanti si vede il guscio col bordo d'acciaio
        n = (UP * 0.4 + d * 0.5 + Vector((0, -0.45, 0))).normalized()
        C = h[0] + n * 0.024
        X = n.cross(UP).normalized()
        Y = X.cross(n).normalized() * -1 if X.cross(n).z < 0 else X.cross(n).normalized()
        cups[s] = (C, n, X, Y)
        blob(m, C, X * 0.047, Y * 0.05, n * 0.018, lambda u, v, w: (0.16, 0.16, 0.18) if w > 0.3 and u * u + v * v < 0.5 else (0.3, 0.3, 0.33), e1=0.5, e2=1.0, nu=20, nv=8)
        torus(m, C + n * 0.007, n, 0.042, 0.0038, STEEL, nu=20, nv=5)
        blob(m, C - n * 0.019, X * 0.05, Y * 0.053, n * 0.01, (0.95, 0.47, 0.1), e1=0.6, e2=1.0, nu=20, nv=6)
    # archetto: dalle coppe, dietro il collo
    cl, nl, Xl, Yl = cups[1]
    cr, nr, Xr, Yr = cups[-1]
    a0, a1 = 0.85, 2 * math.pi - 0.85
    band, bn = [cl + Yl * 0.05], [nl]
    for i in range(1, 30):
        ph = a0 + (a1 - a0) * i / 30
        z = 1.215 + 0.045 * math.sin(math.pi * i / 30)
        h = env.toward((0, 0.02, z), Vector((math.sin(ph), -math.cos(ph), 0)), 0.6)
        if h: band.append(h[0] + h[1] * 0.009); bn.append(h[1])
    band.append(cr + Yr * 0.05); bn.append(nr)
    sm = chaikin(band, 2)
    sn = [bn[min(len(bn) - 1, round(i / (len(sm) - 1) * (len(bn) - 1)))] for i in range(len(sm))]
    sweep(m, sm, 0.0075, 0.0025, lambda t, a: BLACK if 0.3 < t < 0.7 else STEEL, seg=8, normals=sn, shape=3.0)
    # il filo dalla coppa destra al walkman alla cintura
    xw, zw = -0.2, 0.83
    start = cr - Yr * 0.05
    wire = [start]
    for i in range(1, 12):
        t = i / 12
        x = start.x + (xw - start.x) * t
        z = start.z + (zw + 0.06 - start.z) * t
        h = env.ray((x, -0.8, z), (0, 1, 0))
        wire.append(h[0] + h[1] * 0.006 if h else Vector((x, -0.25, z)))
    hw = env.ray((xw, -0.8, zw), (0, 1, 0))
    W = hw[0] + hw[1] * 0.017
    wire.append(W + Vector((0, 0, 0.065)))
    sweep(m, chaikin(wire, 2), 0.0026, 0.0026, BLACK, seg=6)
    n = hw[1]
    X = n.cross(UP).normalized(); Y = X.cross(n).normalized()
    if Y.z < 0: Y = -Y
    blob(m, W, X * 0.045, Y * 0.06, n * 0.015, (0.55, 0.58, 0.66), e1=0.2, e2=0.2, nu=20, nv=10)
    blob(m, W + n * 0.014 + Y * 0.008, X * 0.03, Y * 0.02, n * 0.003, (0.15, 0.15, 0.2), e1=0.2, e2=0.2, nu=12, nv=4)
    for k, c in enumerate(((0.95, 0.45, 0.1), (0.2, 0.2, 0.22), (0.2, 0.2, 0.22))):
        blob(m, W + Y * 0.062 + X * (-0.025 + 0.018 * k), X * 0.007, Y * 0.005, n * 0.008, c, nu=8, nv=4)
    o = make('Acc_Cuffie', m, ('surface', ['_tronco', 'Pantaloni_Jeans']))
    return o


def scarf():
    env = all_env()
    m = Mesh()
    RED, CREAM = (0.72, 0.13, 0.13), (0.93, 0.88, 0.74)
    stripe = lambda L: CREAM if (L % 0.075) < 0.02 else RED
    loop = []
    for i in range(56):
        ph = 2 * math.pi * i / 56
        d = Vector((math.sin(ph), -math.cos(ph), 0))
        r = 0.0
        for z in (1.235, 1.255, 1.275):
            h = env.toward((0, 0.02, z), d, 0.6)
            if h: r = max(r, (h[0] - Vector((0, 0.02, h[0].z))).length)
        z = 1.25 - 0.018 * math.cos(ph)
        loop.append((Vector((0, 0.02, z)) + d * (max(r, 0.1) + 0.026), d))
    pts = [p for p, _ in loop]
    circ = sum((pts[(i + 1) % len(pts)] - pts[i]).length for i in range(len(pts)))
    sweep(m, pts, 0.04, 0.028, lambda t, a: stripe(t * circ), seg=10, closed=True, normals=[d for _, d in loop], shape=2.5)
    front = pts[0]
    knot = front + Vector((0, -0.022, -0.04))
    blob(m, knot, (0.048, 0, 0), (0, 0.03, 0), (0, 0, 0.04), RED, e1=0.6, e2=0.6, nu=16, nv=8)
    def fy(x, z):
        ys = []
        for dx in (-0.05, -0.025, 0, 0.025, 0.05):
            h = env.ray((x + dx, -0.8, z), (0, 1, 0))
            if h: ys.append(h[0].y)
        return min(ys) if ys else -0.25
    for s, z_end in ((-1, 0.86), (1, 0.97)):
        tail = []
        z = knot.z - 0.01
        while z > z_end:
            x = s * 0.04 + s * 0.03 * (knot.z - z)
            tail.append(Vector((x, min(fy(x, z) - 0.016, knot.y + 0.012), z)))
            z -= 0.015
        tail = chaikin(tail, 2)
        L = sum((tail[i + 1] - tail[i]).length for i in range(len(tail) - 1))
        sweep(m, tail, 0.05, 0.01, lambda t, a: stripe(t * L + 0.04), seg=8, normals=[Vector((0, -1, 0))] * len(tail), shape=4.0)
        end = tail[-1]
        for k in range(7):
            x0 = end.x - 0.042 + 0.014 * k
            sweep(m, [Vector((x0, end.y, end.z)), Vector((x0, end.y - 0.002, end.z - 0.035))], 0.0035, 0.0035, RED, seg=5)
    o = make('Acc_Sciarpa', m, ('surface', ['_tronco'], 2))
    return o


def pouch():
    env = all_env()
    m = Mesh()
    hs = env.ray((-0.17, 0.0, 2.0), (0, 0, -1))
    S = hs[0]
    H = Vector((0.2, 0.0, 0.8))
    M = (S + H) / 2
    A = (S - M).normalized()
    a = (S - M).length
    Bv = Vector((0, -1, 0)); Bv = (Bv - A * Bv.dot(A)).normalized()
    pts, nr = [], []
    for i in range(80):
        t = -2.8 + (2.45 + 2.8) * i / 79
        q = M + (A * (a * math.cos(t)) + Bv * (0.25 * math.sin(t))) * 2.5
        h = env.ray(q, M - q)
        if h: pts.append(h[0] + h[1] * 0.006); nr.append(h[1])
    # la fine dietro passa sul fianco e arriva all'angolo dietro della borsa
    hb = env.toward((0.0, 0.02, 0.81), Vector((1, 0.15, 0)), 0.6)
    pts.append(hb[0] + hb[1] * 0.007); nr.append(hb[1])
    # la borsa, davanti a sinistra sul fianco
    hf = env.ray((0.17, -0.8, 0.8), (0, 1, 0))
    n = hf[1]
    X = n.cross(UP).normalized(); Y = X.cross(n).normalized()
    if Y.z < 0: Y = -Y
    if X.x < 0: X = -X
    C = hf[0] + n * 0.034
    corner = C + X * 0.08 + Y * 0.05 - n * 0.015
    pts.append(corner); nr.append(n)
    sm = resample(chaikin(pts, 1), 0.012)
    sn = [nr[min(len(nr) - 1, round(i / (len(sm) - 1) * (len(nr) - 1)))] for i in range(len(sm))]
    sweep(m, sm, 0.016, 0.0028, lambda t, a: LEATHER_D if abs(math.sin(a)) < 0.3 else LEATHER, seg=8, normals=sn, shape=4.0)
    blob(m, C, X * 0.085, Y * 0.062, n * 0.03, LEATHER, e1=0.25, e2=0.25, nu=20, nv=10)
    blob(m, C + n * 0.024 + Y * 0.02, X * 0.087, Y * 0.045, n * 0.008, LEATHER_D, e1=0.2, e2=0.25, nu=20, nv=8)
    blob(m, C + n * 0.033 - Y * 0.018, X * 0.012, Y * 0.009, n * 0.004, GOLD, e1=0.3, e2=0.3, nu=10, nv=6)
    # attacco davanti: la cinghia scende nell'anello d'oro sull'angolo della borsa
    torus(m, C - X * 0.08 + Y * 0.055, X, 0.01, 0.0022, GOLD, nu=10, nv=5)
    torus(m, corner, X, 0.01, 0.0022, GOLD, nu=10, nv=5)
    o = make('Acc_Borsello', m, ('surface', ['_tronco', 'Pantaloni_Jeans'], 1))
    return o


# ------------------------------------------------------------------ le mani
def hand_center(s, z, band=0.015):
    o = bpy.data.objects['Corpo']
    vs = [o.matrix_world @ v.co for v in o.data.vertices]
    sel = [p for p in vs if p.x * s > 0.3 and abs(p.z - z) < band]
    return sum(sel, Vector()) / len(sel)


def sleeve_bottom():
    zs = [1.0]
    for o in bpy.data.collections['Vestiti'].objects:
        if o.name.startswith('Giacca_') or o.name == 'Maglietta':
            zs += [(o.matrix_world @ v.co).z for v in o.data.vertices if abs((o.matrix_world @ v.co).x) > 0.3]
    return min(zs)


def watch():
    env = Env(['Corpo'])
    s = 1                                         # polso sinistro (+x nel file, «s» nel gioco)
    z = min(0.688, sleeve_bottom() - 0.012)
    C = hand_center(s, z)
    m = Mesh()
    ring, nrm = [], []
    for i in range(28):
        a = 2 * math.pi * i / 28
        d = Vector((math.cos(a), math.sin(a), 0))
        h = env.toward((C.x, C.y, z), d, 0.2)
        r = (Vector((h[0].x, h[0].y, 0)) - Vector((C.x, C.y, 0))).length if h else 0.04
        ring.append(Vector((C.x, C.y, z)) + d * (r + 0.0045)); nrm.append(d)
    sweep(m, ring, 0.0105, 0.0028, lambda t, a: GOLD if int(t * 28) % 2 else GOLD_D, seg=8, closed=True, normals=nrm, shape=4.0)
    dd = Vector((0.4, -0.92, 0)).normalized()
    k = max(range(len(ring)), key=lambda i: nrm[i].dot(dd))
    D = nrm[k]
    X = D.cross(UP).normalized()
    P = ring[k] + D * 0.006
    blob(m, P, X * 0.0165, UP * 0.0175, D * 0.0062, GOLD, e1=0.35, e2=0.6, nu=18, nv=8)
    blob(m, P + D * 0.0058, X * 0.0125, UP * 0.0132, D * 0.0012, (0.96, 0.94, 0.86), e1=0.3, e2=1.0, nu=18, nv=4)
    for L, w, ang in ((0.008, 0.0012, 0.4), (0.0105, 0.0009, 2.2)):
        e = (UP * math.cos(ang) + X * math.sin(ang))
        sweep(m, [P + D * 0.0073, P + D * 0.0073 + e * L], w, 0.0006, BLACK, seg=4)
    blob(m, P + X * -0.0185 * (1 if X.x > 0 else -1), X * 0.003, UP * 0.003, D * 0.003, GOLD, nu=8, nv=4)
    return make('Acc_Orologio', m, ('surface', ['Corpo']))


def finger_comps(s):
    o = bpy.data.objects['Corpo']
    out = []
    for comp in components(o):
        vs = [o.matrix_world @ o.data.vertices[i].co for i in comp]
        if len(comp) > 8 and all(p.x * s > 0.3 for p in vs) and max(p.z for p in vs) < 0.6:
            out.append(vs)
    return sorted(out, key=lambda vs: sum(p.y for p in vs) / len(vs))


def rings():
    m = Mesh()
    for s in (1, -1):
        fingers = finger_comps(s)
        for k, vs in ((0, fingers[0]), (2, fingers[-1])):
            z = 0.552
            band = [p for p in vs if abs(p.z - z) < 0.03] or vs
            cx = sum(p.x for p in band) / len(band); cy = sum(p.y for p in band) / len(band)
            hx = max(abs(p.x - cx) for p in band) + 0.0026
            hy = max(abs(p.y - cy) for p in band) + 0.0026
            loop = []
            for i in range(24):
                a = 2 * math.pi * i / 24
                c, sn = math.cos(a), math.sin(a)
                loop.append(Vector((cx + hx * math.copysign(abs(c) ** 0.6, c), cy + hy * math.copysign(abs(sn) ** 0.6, sn), z)))
            nr = [Vector((p.x - cx, p.y - cy, 0)).normalized() for p in loop]
            sweep(m, loop, 0.0038, 0.0022, GOLD, seg=8, closed=True, normals=nr, shape=2.5)
            if k == 2:      # il sigillo con la pietra rossa, fuori
                out = Vector((s, 0, 0))
                P = Vector((cx + s * (hx + 0.003), cy, z))
                blob(m, P, out * 0.0035, Vector((0, 0.0085, 0)), Vector((0, 0, 0.0085)), GOLD, e1=0.4, e2=0.4, nu=12, nv=6)
                blob(m, P + out * 0.003, out * 0.0018, Vector((0, 0.0058, 0)), Vector((0, 0, 0.0058)), (0.72, 0.06, 0.09), e1=0.6, e2=0.6, nu=12, nv=6)
    return make('Acc_Anelli', m, ('surface', ['Corpo']))


def gloves(name='Acc_Guanti', color=lambda c: (0.16, 0.13, 0.11) if c.z > 0.66 else (0.11, 0.09, 0.08), cuff_color=(0.15, 0.12, 0.1)):
    o = bpy.data.objects['Corpo']
    hand = set()
    for comp in components(o):
        vs = [o.data.vertices[i].co for i in comp]
        if max(v.z for v in vs) < 0.7 and abs(sum(v.x for v in vs) / len(vs)) > 0.3: hand |= comp
    g = copy_part('Corpo', name, lambda c, n, vs: all(i in hand for i in vs))
    bm = bmesh.new(); bm.from_mesh(g.data); bm.normal_update()
    for v in bm.verts: v.co += v.normal * 0.0055
    bm.to_mesh(g.data); bm.free()
    me = g.data
    for a in list(me.color_attributes): me.color_attributes.remove(a)
    att = me.color_attributes.new('Col', 'FLOAT_COLOR', 'CORNER')
    for p in me.polygons:
        c = lin(color(p.center))
        for li in p.loop_indices: att.data[li].color = c
        p.use_smooth = True
    set_material(g, mat())
    # polsino: un anello largo sopra il palmo, con il bottone a pressione
    env = Env(['Corpo'])
    m = Mesh()
    for s in (1, -1):
        z = 0.7
        C = hand_center(s, z, 0.02)
        ring, nrm = [], []
        for i in range(24):
            a = 2 * math.pi * i / 24
            d = Vector((math.cos(a), math.sin(a), 0))
            h = env.toward((C.x, C.y, z), d, 0.2)
            r = (Vector((h[0].x, h[0].y, 0)) - Vector((C.x, C.y, 0))).length if h else 0.045
            ring.append(Vector((C.x, C.y, z)) + d * (r + 0.009)); nrm.append(d)
        sweep(m, ring, 0.016, 0.005, cuff_color, seg=8, closed=True, normals=nrm, shape=3.0)
        k = max(range(len(ring)), key=lambda i: nrm[i].dot(Vector((0, -1, 0))))
        blob(m, ring[k] + nrm[k] * 0.005, Vector((0.004, 0, 0)), Vector((0, 0, 0.004)), nrm[k] * 0.002, STEEL, nu=10, nv=4)
    cuff = make('_polsini', m, ('surface', ['Corpo']))
    return join([g, cuff], name)


def build():
    global SKIN
    SKIN = skin()
    torso_parts()
    for k in ('sole', 'tondi', 'goccia'): glasses(k)
    moustache(); cigarette()
    chain(); headphones(); scarf(); pouch()
    watch(); rings(); gloves()
    remove('_tronco')
    for o in bpy.data.collections['Vestiti'].objects:
        if o.name.startswith('Acc_'): o.data.name = o.name
