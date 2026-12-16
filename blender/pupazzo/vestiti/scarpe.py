# Scarpe da ginnastica del pupazzo, rifatte: tomaia liscia, suola bianca, punta e tallone, lacci, bordo alla
# caviglia che entra sotto i jeans. Il gioco tinge la tomaia (sfumature del colore base), suola e lacci restano.
import bpy, bmesh, math
from mathutils import Vector
from guscio import paint

BASE = (0.86, 0.84, 0.78)            # colore base delle scarpe nel gioco (pupazzo.ts, SLOTS)
SOLE = (0.95, 0.95, 0.95)
SOCK = (0.2, 0.2, 0.22)            # non è una sfumatura di BASE: non si tinge
LACE = (0.97, 0.97, 0.97)
def shade(c, k): return tuple(x * k for x in c)

HEEL, TOE = 0.105, -0.27             # dietro e davanti (davanti = -y)
N_T, N_A = 26, 24


def ankle(s):
    """centro e raggio della gamba dei jeans in fondo: il bordo della scarpa ci entra sotto"""
    j = bpy.data.objects['Pantaloni_Jeans']
    pts = [j.matrix_world @ v.co for v in j.data.vertices]
    pts = [p for p in pts if p.z < 0.2 and p.x * s > 0]
    cx = sum(p.x for p in pts) / len(pts); cy = sum(p.y for p in pts) / len(pts)
    r = min(math.hypot(p.x - cx, p.y - cy) for p in pts if p.z < 0.17)
    return cx, cy, r


def profile(t):
    """t = 0 tallone, 1 punta: mezza larghezza, altezza della tomaia, altezza della suola"""
    w = 0.072 + 0.04 * math.sin(math.pi * min(1, t * 1.25)) ** 0.8
    k = min(1.0, max(0.0, (t - 0.22) / 0.7)); k = k * k * (3 - 2 * k)
    top = 0.15 - 0.065 * k                                          # dal tallone alla punta, senza scalini
    end = max(0.0, 1 - ((2 * t - 1) ** 2) ** 6) ** 0.3          # estremità arrotondate
    return w * end + 0.004, top, end


def foot(bm, s, cx, collar):
    cy, r = collar
    rings = []
    for k in range(N_T + 1):
        t = k / N_T
        y = HEEL + (TOE - HEEL) * t
        w, top, end = profile(t)
        z0 = 0.03
        h = (top - z0) * (0.35 + 0.65 * end)
        zc = z0 + h / 2
        ring = []
        for a in range(N_A):
            th = 2 * math.pi * a / N_A
            c, sn = math.cos(th), math.sin(th)
            x = w * math.copysign(abs(c) ** 0.8, c)
            z = zc + (h / 2) * math.copysign(abs(sn) ** (0.75 if sn > 0 else 0.3), sn)
            ring.append(bm.verts.new((cx + x, y, z)))
        rings.append(ring)
    for k in range(N_T):
        for a in range(N_A):
            bm.faces.new((rings[k][a], rings[k][(a + 1) % N_A], rings[k + 1][(a + 1) % N_A], rings[k + 1][a]))
    for R in (rings[0], rings[-1][::-1]): bm.faces.new(R)
    # suola: una lastra un po' più larga sotto
    soles = []
    for k in range(N_T + 1):
        t = k / N_T
        y = HEEL + 0.006 + (TOE - 0.006 - HEEL - 0.006) * t
        w, _, end = profile(t)
        w = w + 0.008
        loop = []
        for a in range(N_A):
            th = 2 * math.pi * a / N_A
            c, sn = math.cos(th), math.sin(th)
            loop.append(bm.verts.new((cx + w * math.copysign(abs(c) ** 0.5, c), y, 0.02 + 0.02 * math.copysign(abs(sn) ** 0.3, sn))))
        soles.append(loop)
    for k in range(N_T):
        for a in range(N_A):
            bm.faces.new((soles[k][a], soles[k][(a + 1) % N_A], soles[k + 1][(a + 1) % N_A], soles[k + 1][a]))
    for R in (soles[0], soles[-1][::-1]): bm.faces.new(R)
    # calzino: un tubo dalla tomaia fin dentro i jeans (si vede solo fra l'orlo e la scarpa)
    seg = 20
    R0 = max(0.035, r - 0.006)
    tube = []
    for z in (0.08, 0.145, 0.19):
        tube.append([bm.verts.new((cx + R0 * math.cos(2 * math.pi * a / seg), cy + R0 * math.sin(2 * math.pi * a / seg), z)) for a in range(seg)])
    for k in range(2):
        for a in range(seg):
            bm.faces.new((tube[k][a], tube[k][(a + 1) % seg], tube[k + 1][(a + 1) % seg], tube[k + 1][a]))
    # lacci: cinque barrette sul collo del piede
    for i in range(5):
        t = 0.38 + 0.08 * i
        y = HEEL + (TOE - HEEL) * t
        w, top, end = profile(t)
        h = (top - 0.03) * (0.35 + 0.65 * end) + 0.03
        r = bmesh.ops.create_cube(bm, size=1.0)
        for v in r['verts']:
            v.co = Vector((cx + v.co.x * 0.075, y + v.co.y * 0.014, h + 0.004 + v.co.z * 0.01))


def color(c, n):
    t = (HEEL - c.y) / (HEEL - TOE)
    if c.z < 0.042 and abs(n.z) < 0.9 or n.z < -0.5: return SOLE                 # suola
    if c.z < 0.036: return SOLE
    if c.z > 0.152: return SOCK
    if c.z > 0.125 and t < 0.4: return shade(BASE, 0.82)                          # bordo imbottito
    if t > 0.82: return shade(BASE, 0.88)                                           # punta
    if t < 0.15: return shade(BASE, 0.85)                                           # tallone
    return BASE


def build():
    o = bpy.data.objects['Scarpe_Ginnastica']
    bm = bmesh.new()
    sides = {}
    for s, side in ((1, 'L'), (-1, 'R')):
        n0 = len(bm.verts)
        cx, cy, r = ankle(s)
        foot(bm, s, s * 0.13, (cy, r))
        sides[side] = range(n0, len(bm.verts))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    me = o.data
    bm.to_mesh(me); bm.free()
    for g in list(o.vertex_groups): o.vertex_groups.remove(g)
    for side, idx in sides.items():
        g = o.vertex_groups.new(name=f'foot.{side}')
        g.add(list(idx), 1.0, 'REPLACE')
    paint(o, color)
    # lacci: facce piccole e in alto (le barrette), bianche
    att = me.color_attributes['Col']
    from guscio import lin
    for p in me.polygons:
        if p.area < 0.0012 and p.center.z > 0.1 and abs(p.center.y - (HEEL + TOE) / 2) < 0.12 and p.normal.z > 0.5 and _is_lace(p, me):
            for li in p.loop_indices: att.data[li].color = lin(LACE)
    return o


def _is_lace(p, me):
    # le barrette sono cubi: 8 vertici fuori dagli anelli; basta guardare la loro larghezza in y
    ys = [me.vertices[i].co.y for i in p.vertices]
    return max(ys) - min(ys) < 0.0145
