# I pantaloni del pupazzo (sono anche le sue gambe), rifatti: lisciati (suddivisi, coi pesi di prima), cuciture,
# tasche davanti e dietro, patta, risvolto in fondo, passanti, cintura con la fibbia. Il gioco li tinge (jeans, tuta,
# velluto): tutto quello che è una sfumatura di BASE cambia colore, cintura e fibbia no.
# Vanno rifatti prima di maglietta e giacche: l'orlo di quelle segue la vita di questi.
import bpy, bmesh, math, sys, os
sys.path.insert(0, os.path.dirname(__file__))
from mathutils import Vector
from guscio import components, subdivide, paint, set_material, lin, join
from forme import Mesh, Env, sweep, blob
import dettagli
import accessori

BASE = (0.22, 0.3, 0.48)              # colore base dei pantaloni nel gioco (pupazzo.ts, SLOTS)
def shade(k): return tuple(x * k for x in BASE)
SLIM = [(0.14, 1.02), (0.22, 0.93), (0.4, 0.92), (0.55, 1.0), (0.66, 1.0)]
BELT = (0.27, 0.16, 0.08)
METAL = (0.76, 0.75, 0.72)


def color(c, n):
    s = 1 if c.x > 0 else -1
    ax = abs(c.x)
    # patta: una cucitura a J davanti, a destra del centro
    if n.y < -0.4 and c.z > 0.66 and abs(c.x - 0.028) < 0.0045 and c.z < 0.8: return shade(0.72)
    if n.y < -0.4 and 0.64 < c.z < 0.67 and abs(c.x) < 0.03: return shade(0.72)
    # tasche davanti: un arco dalla vita al fianco
    if n.y < -0.2 and 0.7 < c.z < 0.83:
        u = (ax - 0.11) / 0.1; v = (0.83 - c.z) / 0.11
        if 0 < u < 1.2 and abs(u * u + v * v - 1) < 0.18: return shade(0.6)
    # cuciture lungo le gambe, fuori e dentro
    if c.z < 0.7 and abs(n.y) < 0.35 and abs(n.x) > 0.9: return shade(0.8)
    # fascia della vita
    if c.z > 0.8: return shade(0.88)
    return BASE


def build():
    j = bpy.data.objects['Pantaloni_Jeans']
    # via il bottone vecchio (8 vertici davanti): ne viene uno nuovo con la cintura
    small = set().union(*[c for c in components(j) if len(c) <= 8])
    bm = bmesh.new(); bm.from_mesh(j.data)
    bm.verts.ensure_lookup_table()
    bmesh.ops.delete(bm, geom=[bm.verts[i] for i in small], context='VERTS')
    bm.to_mesh(j.data); bm.free()
    # gambe meno a tubo: piene alla coscia, strette al ginocchio e allo stinco, larghe in fondo
    def slim(z):
        for (a, p), (b, q) in zip(SLIM, SLIM[1:]):
            if z <= b: return p + (q - p) * max(0, z - a) / (b - a)
        return 1
    for v in j.data.vertices:
        if v.co.z < 0.66:
            k = slim(v.co.z); cx = 0.14 if v.co.x > 0 else -0.14
            v.co.x = cx + (v.co.x - cx) * k; v.co.y *= k
    subdivide(j, 2)
    paint(j, color)
    mat = bpy.data.objects['Giacca_Tuta'].data.materials[0]
    set_material(j, mat)
    env = Env(['Pantaloni_Jeans'])
    parts = [j]
    # tasche dietro: toppe con il bordo cucito più scuro
    for s in (1, -1):
        x0, x1, z0, z1 = 0.035, 0.165, 0.62, 0.755
        def ray(u, v, s=s):
            x = s * (x0 + (x1 - x0) * u)
            z = z1 - (z1 - z0) * v * (1 - 0.25 * abs(u - 0.5) * v)
            return dettagli.back(x, z)
        col = lambda c, n: shade(0.78) if n.y < 0.5 else shade(0.93)
        parts.append(dettagli.patch(j, f'_tasca{s}', ray, lambda u, v: 0.0022, col, mat, nu=8, nv=8))
    m = Mesh()
    # risvolto in fondo alle gambe
    for s in (1, -1):
        o = j
        vs = [o.matrix_world @ v.co for v in o.data.vertices]
        low = [p for p in vs if p.x * s > 0 and p.z < 0.2]
        cx = sum(p.x for p in low) / len(low); cy = sum(p.y for p in low) / len(low)
        for zc in (0.168,):
            ring, nrm = [], []
            for i in range(28):
                a = 2 * math.pi * i / 28
                d = Vector((math.cos(a), math.sin(a), 0))
                # il raggio parte da questa parte del cavallo: da più in là prenderebbe l'altra gamba, e il risvolto
                # le legherebbe insieme (una striscia di stoffa tesa fra le caviglie a ogni passo)
                h = env.toward((cx, cy, zc), d, min(0.25, abs(cx) / -(d.x * s)) if d.x * s < 0 else 0.25)
                r = (Vector((h[0].x, h[0].y, 0)) - Vector((cx, cy, 0))).length if h else 0.06
                ring.append(Vector((cx, cy, zc)) + d * (r + 0.003)); nrm.append(d)
            sweep(m, ring, 0.017, 0.004, shade(0.9), seg=8, closed=True, normals=nrm, shape=4.0)
    # cintura alla vita, passanti, fibbia
    zb = 0.808
    ring, nrm = [], []
    for i in range(48):
        a = 2 * math.pi * i / 48
        d = Vector((math.sin(a), -math.cos(a), 0))
        h = env.toward((0, 0.0, zb), d, 0.5)
        ring.append(h[0] + d * 0.0045 if h else d * 0.25 + Vector((0, 0, zb))); nrm.append(d)
    sweep(m, ring, 0.0135, 0.0035, BELT, seg=8, closed=True, normals=nrm, shape=4.0)
    for a in (0.55, 1.45, 3.14159, -0.55, -1.45):
        k = round(a / (2 * math.pi) * 48) % 48
        P, d = ring[k], nrm[k]
        blob(m, P + d * 0.0035, d.cross(Vector((0, 0, 1))).normalized() * 0.006, Vector((0, 0, 0.019)), d * 0.002, shade(0.85), e1=0.3, e2=0.3, nu=8, nv=4)
    P, d = ring[0], nrm[0]
    X = Vector((1, 0, 0))
    blob(m, P + d * 0.004, X * 0.022, Vector((0, 0, 0.017)), d * 0.004, METAL, e1=0.3, e2=0.3, nu=16, nv=6)
    blob(m, P + d * 0.008, X * 0.012, Vector((0, 0, 0.009)), d * 0.0015, BELT, e1=0.3, e2=0.3, nu=12, nv=4)
    extra = accessori.make('_cintura', m, ('surface', ['Pantaloni_Jeans']))
    parts.append(extra)
    out = join(parts, 'Pantaloni_Jeans')
    out.data.name = 'Pantaloni_Jeans'
    return out
