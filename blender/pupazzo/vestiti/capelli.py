# I capelli del pupazzo (Phil, 22 dicembre): prima erano solo facce scure sulla testa. Due pezzi, il gioco ne mostra uno
# (characters/puppet.ts): Acc_Capelli a testa scoperta, col ciuffo pettinato indietro, stempiato e lungo sulla nuca;
# Acc_Capelli_Sotto con un cappello in testa: lo stesso taglio, ma raso da dove comincia il cappello più basso, e niente
# in cima. Per non spuntare da nessun capo: rasi dove passano le stanghette degli occhiali, attorno alle orecchie, e la
# nuca finisce sopra colletti, sciarpa e cuffie.
import bpy, math, sys, os
sys.path.insert(0, os.path.dirname(__file__))
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from guscio import components, lin
from forme import Mesh
from accessori import make

C = Vector((0, -0.004, 1.477))
HAIR = [(0.23, 0.155, 0.1), (0.19, 0.125, 0.08), (0.275, 0.19, 0.125)]
SKIN = (0.88, 0.66, 0.52)
#: l'attaccatura tutt'attorno: (gradi da davanti, altezza)
LINE = [(0, 1.668), (14, 1.678), (30, 1.7), (42, 1.69), (54, 1.635), (63, 1.585), (67, 1.495), (77, 1.485), (81, 1.55), (104, 1.55),
        (110, 1.43), (128, 1.355), (180, 1.345)]
#: dove comincia il cappello più basso (la bandana) e dove finiscono tutti
BRIM, TOP = 1.55, 1.69


def lerp(tab, x):
    for (a, p), (b, q) in zip(tab, tab[1:]):
        if x <= b: return p + (q - p) * (x - a) / (b - a)
    return tab[-1][1]


def step(a, b, x):
    k = min(1.0, max(0.0, (x - a) / (b - a)))
    return k * k * (3 - 2 * k)


def head():
    """la testa sola (senza orecchie, naso, occhi), e i capelli dipinti di prima tornano pelle"""
    o = bpy.data.objects['Corpo']
    comp = next(c for c in components(o) if len(c) == 132 and max(o.data.vertices[i].co.z for i in c) > 1.7)
    att = o.data.color_attributes.get('Col') or o.data.color_attributes[0]
    polys = [p for p in o.data.polygons if p.vertices[0] in comp]
    for p in polys:
        if p.center.z > 1.34 and max(att.data[p.loop_indices[0]].color[:3]) < 0.08:
            for li in p.loop_indices: att.data[li].color = lin(SKIN)
    # sotto i capelli la pelle è scura: dove una faccia grossa affiora non si vede
    def under(i):
        v = o.matrix_world @ o.data.vertices[i].co
        return v.z > lerp(LINE, abs(math.degrees(math.atan2(v.x, -(v.y - C.y))))) + 0.004
    for p in polys:
        if p.center.z > 1.72 or all(under(i) for i in p.vertices):
            for li in p.loop_indices: att.data[li].color = lin(HAIR[1])
    return BVHTree.FromPolygons([o.matrix_world @ v.co for v in o.data.vertices], [tuple(p.vertices) for p in polys])


def hair(tree, name, under):
    m = Mesh()
    NA, NE = 88, 44
    pts, off = [], []
    for j in range(NE + 1):
        el = math.radians(-44 + 134 * j / NE)
        rp, ro = [], []
        for i in range(NA):
            az = math.tau * i / NA
            d = Vector((math.sin(az) * math.cos(el), -math.cos(az) * math.cos(el), math.sin(el)))
            hit, n, _, _ = tree.ray_cast(C + d * 0.8, -d)
            # normale tonda, da palla: le facce della testa sono grosse e farebbero scalini
            nr = Vector((d.x, d.y, d.z * 0.9)).normalized()
            a = abs(math.degrees(math.atan2(hit.x, -(hit.y - C.y))))
            z = hit.z
            inside = (z - lerp(LINE, a)) * 0.75                     # quanto si è dentro l'attaccatura (m)
            nape = step(108, 124, a)
            T = 0.0035 + 0.013 * nape                                # rasi ai lati, pieni sulla nuca
            if under:
                T = T + (0.0052 - T) * step(BRIM - 0.035, BRIM, z)
            else:
                crown = step(1.585, 1.665, z)
                front = step(0.03, -0.16, hit.y)
                T += (0.021 + 0.017 * front - 0.010 * nape) * crown
            # le ciocche: solchi all'indietro in cima, in giù dietro e di lato
            w = step(1.6, 1.68, z)
            s = math.sin(hit.x * 175 + hit.y * 14) * w + math.sin(a * 0.42 + z * 25) * (1 - w)
            T *= 1 + 0.2 * s * (1 if T > 0.006 else 0)
            h = min(T, -0.004 + inside * 0.9) if inside < 0.03 else T
            h = max(-0.012, h)
            rp.append(hit + nr * h); ro.append((h, s, z))
        pts.append(rp); off.append(ro)
    V = [[m.v(p) for p in r] for r in pts]
    for j in range(NE):
        for i in range(NA):
            k = (i + 1) % NA
            q = (off[j][i], off[j][k], off[j + 1][k], off[j + 1][i])
            if max(x[0] for x in q) <= -0.003: continue
            if under and min(x[2] for x in q) > TOP: continue
            s = sum(x[1] for x in q) / 4
            m.f((V[j][i], V[j][k], V[j + 1][k], V[j + 1][i]), HAIR[1] if s < -0.35 else HAIR[2] if s > 0.5 else HAIR[0])
    import bmesh
    bmesh.ops.delete(m.bm, geom=[v for v in m.bm.verts if not v.link_faces], context='VERTS')
    # al polo i punti coincidono: si fondono senza perdere facce di vista
    return make(name, m, ('bone', 'head'))


def build():
    tree = head()
    hair(tree, 'Acc_Capelli', False)
    hair(tree, 'Acc_Capelli_Sotto', True)
    for n in ('Acc_Capelli', 'Acc_Capelli_Sotto'): bpy.data.objects[n].data.name = n
