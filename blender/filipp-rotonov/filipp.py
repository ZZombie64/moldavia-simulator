# Filipp Rotonov, il cassiere dello Sputnik (asset `filipp-rotonov`).
#   blender -b --factory-startup --python blender/filipp-rotonov/filipp.py -- blender/filipp-rotonov
# Fa filipp-rotonov.glb e filipp-rotonov.blend nella cartella data. Con «--foto <cartella>» dopo, scatta anche le
# foto di prova (davanti, dietro, di lato).
#
# Il look: capelli castani lunghi e mossi fino a metà schiena, cappotto nero di lana lungo fin sopra il ginocchio
# (spacco dietro, cucitura in mezzo alla schiena, colletto alto), jeans grigi, scarpe da ginnastica blu. Sopra il
# cappotto il grembiule bianco unto di sempre, col laccio al collo e il fiocco dietro.
#
# Coordinate di Blender: x a destra (= x del gioco), y avanti (= -z del gioco), z su; origine fra i piedi. Le misure
# sono quelle delle persone di blender/persona (anca 0,62, ginocchio 0,34, spalle 1,20, testa a 1,53), così il gioco lo
# muove come loro: pezzo_gamba-s/d (perno all'anca), pezzo_braccio-s/d (perno alla spalla), pezzo_gonna (le falde
# del cappotto e il grembiule sotto la vita: da seduto si stendono sulle cosce). Dentro le gambe la coscia e lo
# stinco sono mesh diverse, come nelle persone. I colori sono fissi, nei vertici.
import bpy, bmesh, math, os, sys
from mathutils import Vector, Matrix

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', 'pupazzo', 'vestiti'))
from forme import Mesh, sweep, torus, blob, slab, chaikin, resample, Env

HIP, KNEE, SH, HY = 0.62, 0.34, 1.20, 1.53

SKIN = (0.86, 0.66, 0.55)
SKIN_D = (0.78, 0.56, 0.47)
STUBBLE = (0.74, 0.57, 0.49)
HAIR = (0.36, 0.24, 0.14)
HAIR_D = (0.27, 0.17, 0.1)
HAIR_L = (0.46, 0.32, 0.19)
COAT = (0.1, 0.1, 0.12)
COAT_L = (0.14, 0.14, 0.17)
COAT_D = (0.05, 0.05, 0.06)
KNIT = (0.2, 0.2, 0.23)
JEANS = (0.33, 0.34, 0.38)
JEANS_D = (0.26, 0.27, 0.3)
SHOE = (0.17, 0.28, 0.6)
SHOE_D = (0.12, 0.19, 0.42)
SOLE = (0.92, 0.91, 0.86)
APRON = (0.84, 0.82, 0.74)
APRON_D = (0.72, 0.7, 0.62)
GREASE = (0.5, 0.38, 0.22)
SAUCE = (0.58, 0.18, 0.1)
EYE_W = (0.95, 0.95, 0.92)
PUPIL = (0.14, 0.09, 0.06)
LIP = (0.62, 0.32, 0.3)


def s2l(c):
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def spow(x, e):
    return math.copysign(abs(x) ** e, x)


def lerp_tab(tab, x):
    """interpolazione lineare in una tabella [(x, y), ...] ordinata"""
    if x <= tab[0][0]: return tab[0][1]
    for (x0, y0), (x1, y1) in zip(tab, tab[1:]):
        if x <= x1:
            t = (x - x0) / (x1 - x0)
            return y0 + (y1 - y0) * t
    return tab[-1][1]


def mix(a, b, t):
    return tuple(x + (y - x) * t for x, y in zip(a, b))


# ---------------------------------------------------------------- forme in più
def loft(m, rings, col, seg=28, shape=2.6, close_bottom=False, close_top=False, inner_from=None):
    """tubo per anelli orizzontali (z, rx, ry, cy): sezione superellisse. col: rgb o funzione (z, angolo, x, y);
    l'angolo è 0 a destra (+x) e π/2 davanti (+y). Le facce guardano fuori; dall'anello inner_from in poi (il bordo
    ripiegato dentro) guardano dentro."""
    e = 2.0 / shape
    V = []
    for z, rx, ry, cy in rings:
        row = []
        for k in range(seg):
            a = 2 * math.pi * k / seg
            row.append(m.v((rx * spow(math.cos(a), e), cy + ry * spow(math.sin(a), e), z)))
        V.append(row)
    cf = col if callable(col) else (lambda z, a, x, y: col)
    for j in range(len(V) - 1):
        for k in range(seg):
            q = (V[j][k], V[j][(k + 1) % seg], V[j + 1][(k + 1) % seg], V[j + 1][k])
            c = sum((v.co for v in q), Vector()) / 4
            a = 2 * math.pi * (k + 0.5) / seg
            n = (q[1].co - q[0].co).cross(q[3].co - q[0].co)
            out = Vector((c.x, c.y - (rings[j][3] + rings[j + 1][3]) / 2, 0))
            want = -1 if (inner_from is not None and j >= inner_from) else 1
            if n.dot(out) * want < 0: q = q[::-1]
            m.f(q, cf(c.z, a, c.x, c.y))
    for row, on, down in ((V[0], close_bottom, True), (V[-1], close_top, False)):
        if not on: continue
        c = m.v(sum((v.co for v in row), Vector()) / seg)
        for k in range(seg):
            vs = (row[k], row[(k + 1) % seg], c)
            m.f(vs if not down else vs[::-1], cf(c.co.z, 0, c.co.x, c.co.y))
    return V


def obj(name, m, parent, col):
    """mesh dai pezzi costruiti, coi colori nei vertici, sotto il suo perno (in coordinate del mondo)"""
    me = bpy.data.meshes.new(name)
    m.bm.faces.ensure_lookup_table()
    # le forme chiuse (palle, tubi coi tappi, lastre) si girano tutte verso fuori: il gioco non disegna il retro
    seen = set()
    for f in m.bm.faces:
        if f.index in seen: continue
        comp, todo = [], [f]
        seen.add(f.index)
        while todo:
            g = todo.pop()
            comp.append(g)
            for e in g.edges:
                for h in e.link_faces:
                    if h.index not in seen:
                        seen.add(h.index); todo.append(h)
        if all(len(e.link_faces) == 2 for g in comp for e in g.edges):
            bmesh.ops.recalc_face_normals(m.bm, faces=comp)
    bmesh.ops.remove_doubles(m.bm, verts=m.bm.verts, dist=0.00005)
    m.bm.faces.ensure_lookup_table()
    cols = [m.cols[i] if i < len(m.cols) else (1, 1, 1) for i in range(len(m.bm.faces))]
    m.bm.to_mesh(me)
    m.bm.free()
    attr = me.color_attributes.new('Col', 'FLOAT_COLOR', 'CORNER')
    for poly in me.polygons:
        c = cols[poly.index]
        for li in poly.loop_indices:
            attr.data[li].color = (s2l(c[0]), s2l(c[1]), s2l(c[2]), 1)
    me.color_attributes.active_color = attr
    for p in me.polygons:
        p.use_smooth = True
    try:
        me.set_sharp_from_angle(angle=math.radians(60))
    except Exception:
        pass
    ob = bpy.data.objects.new(name, me)
    col.objects.link(ob)
    ob.parent = parent
    ob.matrix_parent_inverse = Matrix.Translation(parent.location).inverted()
    return ob


def empty(name, loc, parent, col):
    e = bpy.data.objects.new(name, None)
    e.empty_display_size = 0.12
    col.objects.link(e)
    e.location = loc
    e.parent = parent
    return e


# ---------------------------------------------------------------- gambe e scarpe
def leg(sx):
    x = sx * 0.1
    th, sh = Mesh(), Mesh()
    jeans = lambda t, a: JEANS_D if abs(math.cos(a) * sx + 1) < 0.25 else JEANS     # cucitura di fuori
    sweep(th, [(x, 0, HIP + 0.04), (x, 0.005, 0.48), (x, 0.012, KNEE - 0.01)], lambda t: 0.08 - 0.018 * t,
          lambda t: 0.078 - 0.016 * t, jeans, seg=16, shape=2.2)
    blob(th, (x, 0.012, KNEE + 0.005), (0.062, 0, 0), (0, 0.064, 0), (0, 0, 0.045), JEANS, e1=0.9, e2=0.9, nu=14, nv=8)
    # stinco: jeans dritti, un po' larghi in fondo, che cadono sulla scarpa con un risvolto molle
    pts = [(x, 0.012, KNEE + 0.005), (x, 0.008, 0.22), (x, 0.004, 0.11)]
    sweep(sh, pts, lambda t: 0.061 + 0.006 * t, lambda t: 0.063 + 0.006 * t, jeans, seg=16, shape=2.2)
    torus(sh, (x, 0.006, 0.112), (0, 0, 1), 0.066, 0.011, JEANS_D, nu=16, nv=6)
    torus(sh, (x, 0.008, 0.15), (0, 0.15, 1), 0.066, 0.006, JEANS, nu=16, nv=5)
    # scarpa da ginnastica blu: suola bianca, punta e striscia bianche, lacci
    blob(sh, (x, 0.04, 0.022), (0.064, 0, 0), (0, 0.128, 0), (0, 0, 0.024), SOLE, e1=0.5, e2=0.6, nu=20, nv=8)
    blob(sh, (x, 0.035, 0.066), (0.058, 0, 0), (0, 0.112, 0), (0, 0, 0.05), SHOE, e1=0.75, e2=0.75, nu=20, nv=10)
    blob(sh, (x, 0.12, 0.048), (0.05, 0, 0), (0, 0.05, 0), (0, 0, 0.032), SOLE, e1=0.8, e2=0.8, nu=14, nv=8)
    blob(sh, (x, -0.035, 0.1), (0.056, 0, 0), (0, 0.055, 0), (0, 0, 0.05), SHOE_D, e1=0.8, e2=0.8, nu=14, nv=8)
    for i in range(4):
        y = 0.02 + i * 0.026
        z = 0.112 - i * 0.012
        sweep(sh, [(x - 0.026, y, z), (x, y + 0.003, z + 0.004), (x + 0.026, y, z)], 0.006, 0.0035, SOLE, seg=6)
    for s in (-1, 1):
        side = [(x + s * 0.057, -0.04, 0.05), (x + s * 0.059, 0.03, 0.072), (x + s * 0.056, 0.09, 0.05)]
        side = chaikin(side, 2)
        sweep(sh, side, 0.012, 0.003, SOLE, seg=6, normals=[(s, 0, 0)] * len(side))
    return th, sh


# ---------------------------------------------------------------- cappotto
# metà larghezza (rx), metà spessore (ry) e centro (cy) del cappotto per altezza: dritto, spalle scese
COAT_RINGS = [(0.6, 0.216, 0.162, 0.012), (0.72, 0.212, 0.156, 0.012), (0.86, 0.21, 0.152, 0.01),
              (1.0, 0.222, 0.148, 0.004), (1.1, 0.238, 0.142, 0.0), (1.17, 0.236, 0.13, -0.004),
              (1.225, 0.205, 0.115, -0.008), (1.262, 0.15, 0.1, -0.012), (1.285, 0.1, 0.088, -0.014)]
SKIRT_RINGS = [(0.7, 0.198, 0.144, 0.012), (0.62, 0.212, 0.158, 0.012), (0.55, 0.222, 0.166, 0.012),
               (0.42, 0.232, 0.174, 0.012)]


def coat_col(z, a, x, y):
    back = y < -0.05
    if back and abs(x) < 0.005: return COAT_D
    return COAT


def coat_upper():
    m = Mesh()
    rings = list(COAT_RINGS)
    rings.append((1.27, 0.088, 0.078, -0.014))     # il bordo entra dentro il collo
    loft(m, rings, coat_col, seg=40, inner_from=len(rings) - 2)
    # colletto alto: davanti si vede il dolcevita scuro di sotto
    def collar(z, a, x, y):
        return KNIT if y > 0.04 and abs(x) < 0.07 else COAT_L
    loft(m, [(1.24, 0.112, 0.102, -0.012), (1.3, 0.099, 0.09, -0.016), (1.345, 0.094, 0.085, -0.02),
             (1.35, 0.086, 0.077, -0.02), (1.3, 0.084, 0.076, -0.017)], collar, seg=32, shape=2.2, inner_from=3)
    return m


def coat_skirt():
    m = Mesh()
    r = list(SKIRT_RINGS)
    # orlo ripiegato dentro, così da sotto non si vede il vuoto
    zb, rx, ry, cy = r[-1]
    r += [(zb + 0.002, rx - 0.012, ry - 0.012, cy), (zb + 0.12, rx - 0.016, ry - 0.016, cy)]
    def col(z, a, x, y):
        if y < -0.05 and abs(x) < 0.006 and z > 0.43: return COAT_D     # spacco
        if z < 0.432 and z > 0.415: return COAT_L                         # cucitura dell'orlo
        return COAT
    loft(m, r, col, seg=40, inner_from=len(SKIRT_RINGS) - 1)
    return m


def coat_details(env):
    """risvolti, cucitura e spacco dietro, sul cappotto già fatto"""
    m = Mesh()
    front = lambda x, z: env.ray((x, 1.0, z), (0, -1, 0))
    back = lambda x, z: env.ray((x, -1.0, z), (0, 1, 0))
    # risvolti sul petto ai lati del grembiule, con la tacca
    for s in (-1, 1):
        out = [(0.08, 1.262), (0.12, 1.235), (0.165, 1.17), (0.15, 1.155), (0.165, 1.125), (0.14, 1.06), (0.112, 0.99),
               (0.104, 1.08), (0.1, 1.2)]
        pts = []
        for x, z in out:
            h = front(s * x, z)
            if h: pts.append(h[0] + h[1] * 0.006)
        if len(pts) > 3:
            nrm = sum((front(s * x, z)[1] for x, z in out if front(s * x, z)), Vector()).normalized()
            slab(m, pts if s > 0 else pts[::-1], nrm, 0.007, COAT_L)
    # cucitura lungo la schiena e spacco in fondo (nella gonna)
    seam = []
    for i in range(30):
        z = 1.25 - i * (1.25 - 0.6) / 29
        h = back(0.0, z)
        if h: seam.append(h[0] + h[1] * 0.002)
    sweep(m, seam, 0.004, 0.002, COAT_D, seg=6)
    return m


def skirt_details(env):
    m = Mesh()
    pts = []
    for i in range(10):
        z = 0.6 - i * (0.6 - 0.425) / 9
        h = env.ray((0.008, -1.0, z), (0, 1, 0))
        if h: pts.append(h[0] + h[1] * 0.003)
    sweep(m, pts, 0.006, 0.004, COAT_L, seg=6)
    return m


# ---------------------------------------------------------------- braccia
def arm(sx):
    sl, hd = Mesh(), Mesh()
    # spalla scesa, morbida: la manica parte da dentro il cappotto
    pts = chaikin([(sx * 0.2, 0.0, 1.15), (sx * 0.262, -0.004, 1.1), (sx * 0.292, -0.004, 0.98),
                   (sx * 0.305, 0.01, 0.86), (sx * 0.31, 0.035, 0.7)], 2)
    sweep(sl, pts, lambda t: 0.074 - 0.01 * t, lambda t: 0.074 - 0.009 * t, COAT, seg=18, shape=2.2,
          cap_col=COAT_D)
    blob(sl, (sx * 0.225, 0, 1.135), (0.07, 0, 0), (0, 0.072, 0), (0, 0, 0.06), COAT, e1=0.9, e2=0.9, nu=16, nv=10)
    # polsino con la cucitura e i bottoncini
    torus(sl, (sx * 0.309, 0.033, 0.725), (0, 0.13, 1), 0.066, 0.003, COAT_L, nu=18, nv=4)
    for i in range(2):
        blob(sl, (sx * 0.31 + sx * 0.066, 0.02 - i * 0.018, 0.715), (0.004, 0, 0), (0, 0.007, 0), (0, 0, 0.007), COAT_D,
             nu=6, nv=4)
    # mano: dorso, dita chiuse un po', pollice avanti
    wx = sx * 0.31
    sweep(hd, [(wx, 0.035, 0.72), (wx, 0.04, 0.68)], 0.035, 0.03, SKIN, seg=10)
    blob(hd, (wx, 0.045, 0.645), (0.03, 0, 0), (0, 0.042, 0), (0, 0, 0.05), SKIN, e1=0.8, e2=0.8, nu=12, nv=8)
    for i in range(4):
        y = 0.075 - i * 0.022
        sweep(hd, chaikin([(wx, y, 0.61), (wx + sx * 0.002, y + 0.004, 0.57), (wx - sx * 0.004, y - 0.004, 0.545)], 2),
              lambda t: 0.012 - 0.002 * t, lambda t: 0.012 - 0.002 * t, SKIN, seg=8)
    sweep(hd, chaikin([(wx - sx * 0.012, 0.08, 0.66), (wx - sx * 0.018, 0.1, 0.62), (wx - sx * 0.012, 0.103, 0.6)], 2),
          0.012, 0.012, SKIN, seg=8)
    return sl, hd


# ---------------------------------------------------------------- testa
def head():
    m = Mesh()
    sweep(m, [(0, -0.012, 1.22), (0, -0.008, 1.42)], 0.058, 0.056, SKIN, seg=16)

    def skull(u, v, w):
        # barba sfatta su guance e mento
        return STUBBLE if (w < -0.2 and v > 0.25) else SKIN
    blob(m, (0, 0, HY), (0.172, 0, 0), (0, 0.178, 0), (0, 0, 0.195), skull, e1=0.9, e2=0.92, nu=28, nv=18)
    blob(m, (0, 0.04, HY - 0.105), (0.128, 0, 0), (0, 0.13, 0), (0, 0, 0.082),
         lambda u, v, w: STUBBLE if v > -0.2 else SKIN, e1=0.85, e2=0.85, nu=22, nv=12)
    for s in (-1, 1):
        blob(m, (s * 0.172, -0.01, HY - 0.01), (0.022, 0, 0), (0, 0.038, 0), (0, 0, 0.052), SKIN_D, nu=10, nv=8)
    blob(m, (0, 0.185, HY - 0.03), (0.034, 0, 0), (0, 0.045, 0), (0, 0, 0.058), (0.88, 0.62, 0.52), e1=0.9, e2=0.9,
         nu=12, nv=10)
    for s in (-1, 1):
        blob(m, (s * 0.024, 0.2, HY - 0.075), (0.016, 0, 0), (0, 0.016, 0), (0, 0, 0.012), SKIN_D, nu=8, nv=6)
        # occhi stanchi: bianco, pupilla, palpebra mezza giù
        ex, ez = s * 0.066, HY + 0.035
        blob(m, (ex, 0.152, ez), (0.036, 0, 0), (0, 0.02, 0), (0, 0, 0.032), EYE_W, nu=12, nv=8)
        blob(m, (ex - s * 0.003, 0.168, ez - 0.004), (0.016, 0, 0), (0, 0.008, 0), (0, 0, 0.018), PUPIL, nu=10, nv=6)
        blob(m, (ex, 0.155, ez + 0.017), (0.04, 0, 0), (0, 0.022, 0), (0, 0, 0.02), SKIN_D, nu=12, nv=6)
        # sopracciglia folte, un po' giù verso fuori
        sweep(m, chaikin([(s * 0.025, 0.17, ez + 0.05), (s * 0.07, 0.168, ez + 0.058), (s * 0.11, 0.148, ez + 0.042)], 2),
              lambda t: 0.009 - 0.003 * t, 0.006, HAIR_D, seg=8)
    # baffi castani che scendono ai lati della bocca, bocca
    mo = chaikin([(-0.068, 0.15, HY - 0.135), (-0.05, 0.176, HY - 0.1), (0, 0.194, HY - 0.088), (0.05, 0.176, HY - 0.1),
                  (0.068, 0.15, HY - 0.135)], 3)
    sweep(m, mo, lambda t: 0.006 + 0.012 * math.sin(math.pi * t), lambda t: 0.006 + 0.008 * math.sin(math.pi * t),
          HAIR_D, seg=10)
    sweep(m, chaikin([(-0.034, 0.172, HY - 0.118), (0, 0.18, HY - 0.114), (0.034, 0.172, HY - 0.118)], 2), 0.006, 0.005,
          LIP, seg=8)
    return m


# ---------------------------------------------------------------- capelli
HC = Vector((0, -0.008, HY + 0.005))
HR = (0.172 * 1.075, 0.178 * 1.075, 0.195 * 1.065)


def cap_point(lat, a, k=1.0):
    """punto sulla calotta dei capelli: lat dall'equatore, a attorno (0 davanti, + verso +x)"""
    return HC + Vector((HR[0] * math.cos(lat) * math.sin(a), HR[1] * math.cos(lat) * math.cos(a), HR[2] * math.sin(lat))) * k


def hairline(a):
    """fin dove scende la calotta: alta sulla fronte, giù sulle orecchie e sulla nuca"""
    return lerp_tab([(0, 0.62), (0.45, 0.58), (0.95, 0.1), (1.35, -0.42), (math.pi, -0.82)], abs(a))


def hair_cap():
    m = Mesh()
    NU, NV = 48, 16
    V = []
    for j in range(NV + 1):
        row = []
        for i in range(NU):
            a = -math.pi + 2 * math.pi * i / NU
            lo = hairline(a)
            lat = lo + (math.pi / 2 - lo) * (j / NV) ** 0.9
            row.append(m.v(cap_point(lat, a) if j < NV else HC + Vector((0, 0, HR[2]))))
        V.append(row)
    for j in range(NV):
        for i in range(NU):
            q = (V[j][i], V[j][(i + 1) % NU], V[j + 1][(i + 1) % NU], V[j + 1][i])
            a = -math.pi + 2 * math.pi * (i + 0.5) / NU
            # riga in mezzo: una striscia più scura davanti, in cima
            c = HAIR_D if (abs(a) < 0.07 and j > NV * 0.35) else mix(HAIR, HAIR_D, 0.25)
            m.f(q[::-1], c)
    return m


def strands(env):
    """ciocche mosse: scendono sulla calotta, poi giù dritte appoggiandosi a collo, spalle e schiena"""
    m = Mesh()
    import random
    rnd = random.Random(17)
    for layer, off, n, a0 in ((0, 0.006, 30, 0.0), (1, 0.014, 26, 0.5)):
        for k in range(n):
            # dai lati del viso fino dietro: le ciocche davanti incorniciano la faccia
            u = (k + a0) / n
            a = -math.pi + 2 * math.pi * u
            if abs(a) < 0.62: continue
            d = Vector((math.sin(a), math.cos(a), 0))
            side = Vector((math.cos(a), -math.sin(a), 0))
            back = (abs(a) - 0.62) / (math.pi - 0.62)     # 0 ai lati del viso, 1 in mezzo alla schiena
            z_end = 1.17 - 0.2 * back ** 1.3 + rnd.uniform(-0.025, 0.025)
            pts, nrm = [], []
            lat0 = max(hairline(a) + 0.15, 0.95 - 0.2 * layer)
            for i in range(7):
                lat = lat0 * (1 - i / 6)
                p = cap_point(lat, a, 1.0)
                pts.append(p + (p - HC).normalized() * (off - 0.01 * (1 - i / 6)))
                nrm.append((p - HC).normalized())
            r_prev = (pts[-1] - Vector((0, HC.y, pts[-1].z))).xy.length
            phase = rnd.uniform(0, 6.3)
            z = HC.z - 0.02
            while z > z_end:
                h = env.ray(Vector((0, HC.y, z)) + d * 1.0, -d, 2.0)
                rs = (h[0] - Vector((0, HC.y, z))).xy.length + off if h else r_prev
                r = max(rs, r_prev - 0.002)
                r_prev = r
                drop = (HC.z - z) / (HC.z - z_end)
                wave = 0.013 * math.sin(phase + (HC.z - z) / 0.085 * math.pi) * min(1, drop * 2)
                p = Vector((0, HC.y, z)) + d * r + side * wave
                pts.append(p)
                nrm.append(d)
                z -= 0.018
            # le punte si girano un po' in fuori
            last = pts[-1]
            for i in range(1, 4):
                t = i / 3
                pts.append(last + d * (0.012 * t * t) + Vector((0, 0, -0.012 * t + 0.008 * t * t)) + side * 0.004 * t)
                nrm.append(d)
            tone = rnd.choice([HAIR, HAIR, mix(HAIR, HAIR_D, 0.5), mix(HAIR, HAIR_L, 0.5)])
            col = lambda t, ang, tone=tone: mix(tone, HAIR_L, max(0, (t - 0.7) / 0.3) * 0.6)
            w = 0.034 if layer == 0 else 0.03
            sweep(m, pts, lambda t, w=w: w * (1 - 0.55 * max(0, t - 0.75) / 0.25), lambda t: 0.007 * (1 - 0.4 * t), col,
                  seg=8, normals=nrm, shape=2.6)
    return m


# ---------------------------------------------------------------- grembiule
STAINS = [(-0.07, HIP + 0.33, 0.07, 0.03, GREASE), (-0.02, HIP + 0.29, 0.03, 0.06, GREASE),
          (0.1, HIP + 0.1, 0.05, 0.022, GREASE), (0.12, HIP + 0.04, 0.022, 0.045, GREASE),
          (0.02, HIP - 0.1, 0.09, 0.03, GREASE), (-0.1, HIP - 0.17, 0.035, 0.02, SAUCE),
          (-0.085, HIP - 0.12, 0.012, 0.035, SAUCE), (0.07, HIP + 0.43, 0.03, 0.015, SAUCE),
          (-0.03, HIP + 0.4, 0.04, 0.016, GREASE), (0.05, HIP - 0.04, 0.02, 0.02, SAUCE),
          (-0.15, HIP + 0.02, 0.04, 0.025, GREASE), (0.16, HIP - 0.03, 0.03, 0.06, (0.3, 0.24, 0.17)),
          (-0.16, HIP - 0.03, 0.03, 0.06, (0.3, 0.24, 0.17))]


def apron_col(x, z):
    c = APRON
    for sx, sz, wx, wz, sc in STAINS:
        # chiazze storte: l'ellisse si deforma con un'onda, così non vengono pois
        q = ((x - sx) / wx) ** 2 + ((z - sz) / wz) ** 2
        q *= 1 + 0.35 * math.sin(7 * x / wx + 3 * z / wz)
        if q < 1:
            c = mix(c, sc, 0.85 if q < 0.6 else 0.45)
    # in fondo un po' più sporco
    if z < 0.5: c = mix(c, APRON_D, (0.5 - z) / 0.06 * 0.6)
    return c


def half_width(z):
    if z > 0.92: return 0.098 + 0.004 * (1.12 - z) / 0.2
    if z > 0.86:
        t = (0.92 - z) / 0.06
        t = t * t * (3 - 2 * t)
        return 0.1 + 0.1 * t
    return 0.2 + 0.024 * (0.86 - z) / 0.42


def apron_part(env, z_top, z_bot, pocket=True):
    m = Mesh()
    NX = 44
    zs = []
    z = z_top
    while z > z_bot + 1e-6:
        zs.append(z); z -= 0.01
    zs.append(z_bot)
    F, B = [], []
    for z in zs:
        w = half_width(z)
        rf, rb = [], []
        for i in range(NX + 1):
            x = -w + 2 * w * i / NX
            h = env.ray((x, 1.0, z), (0, -1, 0))
            p, n = (h[0], h[1]) if h else (Vector((x, 0.17, z)), Vector((0, 1, 0)))
            n = Vector((n.x, n.y, 0)).normalized() if Vector((n.x, n.y, 0)).length > 1e-6 else Vector((0, 1, 0))
            rf.append(m.v(p + n * 0.014))
            rb.append(m.v(p + n * 0.01))
        F.append(rf); B.append(rb)
    for j in range(len(zs) - 1):
        for i in range(NX):
            c = (F[j][i].co + F[j + 1][i + 1].co) / 2
            col = apron_col(c.x, c.z)
            # davanti guarda fuori (+y), dietro verso il cappotto
            m.f((F[j][i], F[j][i + 1], F[j + 1][i + 1], F[j + 1][i]), col)
            m.f((B[j][i], B[j + 1][i], B[j + 1][i + 1], B[j][i + 1]), APRON_D)
        for i in (0, NX):
            q = (F[j][i], F[j + 1][i], B[j + 1][i], B[j][i])
            m.f(q if i == 0 else q[::-1], APRON_D)
    for j in (0, len(zs) - 1):
        for i in range(NX):
            q = (F[j][i], B[j][i], B[j][i + 1], F[j][i + 1])
            m.f(q if j == 0 else q[::-1], APRON_D)
    if pocket:
        # tascone davanti, con la cucitura in mezzo
        pts = []
        for x, z in ((-0.15, 0.8), (0.15, 0.8), (0.155, 0.68), (-0.155, 0.68)):
            h = env.ray((x, 1.0, z), (0, -1, 0))
            if h: pts.append(h[0] + h[1] * 0.018)
        out = []
        for i in range(len(pts)):
            out += resample([pts[i], pts[(i + 1) % len(pts)]], 0.03)[:-1]
        slab(m, out, (0, 1, 0), 0.004, mix(APRON, APRON_D, 0.3))
        sm = []
        for i in range(6):
            z = 0.8 - i * 0.12 / 5
            h = env.ray((0, 1.0, z), (0, -1, 0))
            if h: sm.append(h[0] + h[1] * 0.0215)
        sweep(m, sm, 0.002, 0.0015, APRON_D, seg=4)
    return m


def apron_ties(env):
    m = Mesh()
    T = 0.011
    # laccio al collo: dagli angoli della pettorina su per il colletto e dietro la nuca
    top = 1.12
    hl = env.ray((-0.092, 1.0, top), (0, -1, 0))[0]
    hr = env.ray((0.092, 1.0, top), (0, -1, 0))[0]
    loop = [hl + Vector((0, 0.008, 0)), Vector((-0.085, 0.07, 1.23)), Vector((-0.11, 0.0, 1.3)),
            Vector((-0.08, -0.08, 1.31)), Vector((0, -0.105, 1.3)), Vector((0.08, -0.08, 1.31)),
            Vector((0.11, 0.0, 1.3)), Vector((0.085, 0.07, 1.23)), hr + Vector((0, 0.008, 0))]
    pts = chaikin(loop, 3)
    nrm = [Vector((p.x, p.y - 0.0, 0)).normalized() if Vector((p.x, p.y, 0)).length > 1e-6 else Vector((0, 1, 0)) for p in pts]
    sweep(m, pts, T, 0.0028, APRON, seg=8, normals=nrm, shape=4)
    # lacci in vita: dai fianchi del grembiule dietro la schiena, col fiocco
    zt = 0.86
    for s in (-1, 1):
        pts, nrm = [], []
        for i in range(14):
            ang = math.pi / 2 - s * (0.62 + (math.pi / 2 - 0.62 + math.pi / 2) * i / 13)
            d = Vector((math.cos(ang), math.sin(ang), 0))
            h = env.ray(Vector((0, 0.01, zt)) + d, -d, 2.0)
            if h:
                pts.append(h[0] + d * 0.006); nrm.append(d)
        sweep(m, pts, 0.012, 0.0028, APRON, seg=8, normals=nrm, shape=4)
    hb = env.ray((0, -1.0, zt), (0, 1, 0))
    bc = hb[0] + Vector((0, -0.012, 0))
    blob(m, bc, (0.016, 0, 0), (0, 0.012, 0), (0, 0, 0.014), APRON_D, nu=10, nv=6)
    for s in (-1, 1):
        torus(m, bc + Vector((s * 0.038, -0.004, 0.006)), (0, 1, 0.1), 0.03, 0.007, APRON, nu=14, nv=5,
              u_dir=(1, 0, 0.3 * s), stretch=1.25)
        tail = chaikin([bc + Vector((s * 0.01, -0.004, -0.01)), bc + Vector((s * 0.03, -0.01, -0.07)),
                        bc + Vector((s * 0.04, -0.008, -0.13))], 2)
        sweep(m, tail, 0.012, 0.0028, APRON, seg=8, normals=[(0, -1, 0)] * len(tail), shape=4)
    return m


# ---------------------------------------------------------------- tutto
def build():
    for o in list(bpy.data.objects):
        bpy.data.objects.remove(o)
    col = bpy.data.collections.new('filipp-rotonov')
    bpy.context.scene.collection.children.link(col)
    root = bpy.data.objects.new('filipp-rotonov', None)
    col.objects.link(root)
    root['riga_x'] = 0.0
    piv = {}
    for s, side in ((-1, 's'), (1, 'd')):
        piv['gamba-' + side] = empty('pezzo_gamba-' + side, (s * 0.1, 0, HIP), root, col)
        piv['braccio-' + side] = empty('pezzo_braccio-' + side, (s * 0.27, 0, SH), root, col)
    piv['gonna'] = empty('pezzo_gonna', (0, 0, HIP), root, col)
    bpy.context.view_layer.update()

    for s, side in ((-1, 's'), (1, 'd')):
        th, sh = leg(s)
        obj('coscia', th, piv['gamba-' + side], col)
        obj('stinco', sh, piv['gamba-' + side], col)
        sl, hd = arm(s)
        obj('manica', sl, piv['braccio-' + side], col)
        obj('mano', hd, piv['braccio-' + side], col)
    busto = obj('busto', coat_upper(), root, col)
    falde = obj('falde', coat_skirt(), piv['gonna'], col)
    testa = obj('testa', head(), root, col)
    calotta = obj('capelli', hair_cap(), root, col)
    bpy.context.view_layer.update()

    env_coat = Env(['busto'])
    obj('risvolti', coat_details(env_coat), root, col)
    obj('spacco', skirt_details(Env(['falde'])), piv['gonna'], col)
    env_all = Env(['busto', 'falde'])
    obj('grembiule', apron_part(env_all, 1.12, HIP), root, col)
    obj('grembiule-sotto', apron_part(env_all, HIP + 0.02, 0.45, pocket=False), piv['gonna'], col)
    obj('lacci', apron_ties(env_coat), root, col)
    bpy.context.view_layer.update()
    obj('ciocche', strands(Env(['testa', 'capelli', 'busto', 'lacci'])), root, col)
    bpy.context.view_layer.update()
    return root


def export(folder):
    root = bpy.data.objects['filipp-rotonov']
    for o in bpy.context.view_layer.objects:
        o.select_set(False)
    for o in [root] + list(root.children_recursive):
        o.select_set(True)
    bpy.context.view_layer.objects.active = root
    path = os.path.join(folder, 'filipp-rotonov.glb')
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', use_selection=True, export_yup=True,
                              export_vertex_color='ACTIVE', export_materials='NONE', export_extras=False)
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(folder, 'filipp-rotonov.blend'), compress=True)
    nv = sum(len(o.data.vertices) for o in root.children_recursive if o.type == 'MESH')
    print('FILIPP', path, os.path.getsize(path), 'vertici', nv)


def photos(folder):
    """foto di prova col Workbench e i colori dei vertici"""
    sc = bpy.context.scene
    sc.render.engine = 'BLENDER_WORKBENCH'
    sc.display.shading.light = 'STUDIO'
    sc.display.shading.color_type = 'VERTEX'
    sc.display.shading.show_cavity = True
    sc.display.shading.show_backface_culling = True     # come nel gioco: le facce girate non si vedono
    sc.render.resolution_x, sc.render.resolution_y = 520, 900
    sc.world = sc.world or bpy.data.worlds.new('w')
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam'))
    sc.collection.objects.link(cam)
    cam.data.type = 'ORTHO'
    cam.data.ortho_scale = 1.95
    sc.camera = cam
    os.makedirs(folder, exist_ok=True)
    for name, ang in (('davanti', 0), ('dietro', math.pi), ('lato', math.pi / 2), ('tre-quarti', 0.6),
                      ('dietro-tre-quarti', math.pi - 0.6)):
        d = Vector((math.sin(ang), math.cos(ang), 0))
        cam.location = Vector((0, 0, 0.9)) + d * 5
        cam.rotation_euler = (d * -1).to_track_quat('-Z', 'Y').to_euler()
        sc.render.filepath = os.path.join(folder, name + '.png')
        bpy.ops.render.render(write_still=True)
    # primo piano della testa
    cam.data.ortho_scale = 0.62
    for name, ang in (('testa', 0.35), ('testa-dietro', math.pi - 0.4)):
        sc.render.resolution_x, sc.render.resolution_y = 520, 520
        d = Vector((math.sin(ang), math.cos(ang), 0))
        cam.location = Vector((0, 0, 1.42)) + d * 5
        cam.rotation_euler = (d * -1).to_track_quat('-Z', 'Y').to_euler()
        sc.render.filepath = os.path.join(folder, name + '.png')
        bpy.ops.render.render(write_still=True)


if __name__ == '__main__':
    argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    folder = os.path.abspath(argv[0]) if argv else HERE
    build()
    export(folder)
    if '--foto' in argv:
        photos(argv[argv.index('--foto') + 1])
