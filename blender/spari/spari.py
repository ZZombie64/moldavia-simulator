# Quello che si vede quando parte un colpo (client/src/combat/gunfx.ts) e lo sbuffo di fumo di tutto il gioco
# (client/src/render/smoke.ts), più la foglia che gira nel vento e la sigaretta: lampo e vampa alla bocca, fori nel muro, nel legno e nel ferro, sangue, schegge.
# Ogni cosa in più forme, scelte a caso dal catalogo (catalog/oggetti/armi.ts).
# Coordinate del gioco: x, y su, z. Lampo e vampa guardano verso +z; fori e macchie hanno la schiena a x = 0.
# Si lancia dalla cartella del progetto: blender -b --python blender/spari/spari.py
import math, os, random
import bmesh
import bpy
from mathutils import Vector, noise

HERE = os.path.dirname(os.path.abspath(__file__))
TAU = math.tau


def lin(c):
    """i colori si scrivono come si vedono; nel file vanno lineari"""
    return [v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4 for v in c] + [1.0]


def mix(a, b, k):
    k = max(0.0, min(1.0, k))
    return tuple(x + (y - x) * k for x, y in zip(a, b))


class Shape:
    """punti in coordinate del gioco, facce, un colore per punto"""

    def __init__(self):
        self.v, self.f, self.c = [], [], []

    def add(self, p, col):
        self.v.append(p)
        self.c.append(col)
        return len(self.v) - 1

    def grid(self, rows, closed=True):
        """righe di punti una dopo l'altra, cucite fra loro; una riga di un punto solo è una punta"""
        for a, b in zip(rows, rows[1:]):
            n = max(len(a), len(b))
            for i in range(n if closed else n - 1):
                j = (i + 1) % n
                if len(a) == 1:
                    self.f.append((a[0], b[j], b[i]))
                elif len(b) == 1:
                    self.f.append((a[i], a[j], b[0]))
                else:
                    self.f.append((a[i], a[j], b[j], b[i]))

    def make(self, name, smooth=True):
        me = bpy.data.meshes.new(name)
        # gioco -> Blender: davanti x, su z
        me.from_pydata([(x, -z, y) for x, y, z in self.v], [], self.f)
        me.validate()
        bm = bmesh.new()
        bm.from_mesh(me)
        if name.startswith('piatto_'):
            # fori e macchie si vedono da davanti (+x), e basta
            bm.normal_update()
            bmesh.ops.reverse_faces(bm, faces=[f for f in bm.faces if f.normal.x < 0])
        elif name == 'foglia':
            bm.normal_update()
            bmesh.ops.reverse_faces(bm, faces=[f for f in bm.faces if f.normal.z < 0])
        else:
            bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        bm.to_mesh(me)
        bm.free()
        attr = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
        for i, c in enumerate(self.c):
            attr.data[i].color = lin(c)
        me.color_attributes.active_color = attr
        for p in me.polygons:
            p.use_smooth = smooth
        ob = bpy.data.objects.new(name, me)
        bpy.context.scene.collection.objects.link(ob)
        return ob


def save(file, *obs):
    bpy.ops.object.select_all(action='DESELECT')
    for o in obs:
        o.select_set(True)
    bpy.ops.export_scene.gltf(filepath=os.path.join(HERE, file + '.glb'), export_format='GLB', use_selection=True,
                              export_yup=True, export_vertex_color='ACTIVE', export_materials='NONE',
                              export_extras=False)
    tri = sum(len(p.vertices) - 2 for o in obs if o.data for p in o.data.polygons)
    print('MODELLO', file, 'triangoli', tri)
    # nel .blend stanno in fila, ognuno col suo nome
    global row
    for o in obs:
        o.name = f'{file}.{o.name}'
        if not o.parent:
            o.location.x += row
    row += 0.9


row = 0.0


# ---------------------------------------------------------------- lo sbuffo
def puff():
    """un cavolfiore di fumo: raggio 0,17, bozzi grandi e piccoli; tutto liscio, che il bordo sfuma"""
    s = Shape()
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=3, radius=1)
    src = bpy.context.object
    for v in src.data.vertices:
        d = v.co.normalized()
        big = noise.noise(d * 1.6 + Vector((3.1, 0.4, 7.7)))
        # i bozzi: gobbe tonde con le pieghe strette in mezzo
        fold = 1 - abs(noise.noise(d * 3.1 + Vector((9.0, 2.0, 5.0)))) * 2
        r = 0.17 * (0.95 + 0.3 * big + 0.07 * (1 - fold))
        p = d * r
        s.add((p.x, p.z, -p.y), (1, 1, 1))
    s.f = [tuple(p.vertices) for p in src.data.polygons]
    bpy.data.objects.remove(src)
    ob = s.make('sbuffo')
    m = ob.modifiers.new('meno', 'DECIMATE')
    m.ratio = 0.7
    bpy.context.view_layer.objects.active = ob
    ob.select_set(True)
    bpy.ops.object.modifier_apply(modifier='meno')
    save('lampo-sparo-fumo', ob)


# ---------------------------------------------------------------- lampo e vampa
WHITE = (1.0, 0.98, 0.86)
YELLOW = (1.0, 0.86, 0.42)
ORANGE = (1.0, 0.58, 0.14)
RED = (0.86, 0.26, 0.06)


def heat(k):
    """dal bianco del cuore al rosso della punta"""
    if k < 0.35:
        return mix(WHITE, YELLOW, k / 0.35)
    if k < 0.7:
        return mix(YELLOW, ORANGE, (k - 0.35) / 0.35)
    return mix(ORANGE, RED, (k - 0.7) / 0.3)


def tongue(s, rnd, base, way, length, wide, hot=0.0, seg=6):
    """una lingua di fuoco: parte larga, si strozza, si piega e finisce a punta"""
    way = Vector(way).normalized()
    side = way.cross(Vector((0.31, 0.83, 0.46))).normalized()
    up = side.cross(way)
    bend = side * rnd.uniform(-0.35, 0.35) + up * rnd.uniform(-0.35, 0.35)
    rows = []
    for i, (k, r) in enumerate(((0, 0.55), (0.18, 1.0), (0.45, 0.72), (0.75, 0.34))):
        c = Vector(base) + way * length * k + bend * length * k * k
        ring = []
        for j in range(seg):
            a = j / seg * TAU + i * 0.4
            q = c + (side * math.cos(a) + up * math.sin(a)) * wide * r * rnd.uniform(0.78, 1.22)
            ring.append(s.add(tuple(q), heat(hot + k * (1 - hot))))
        rows.append(ring)
    tip = Vector(base) + way * length + bend * length
    rows.append([s.add(tuple(tip), heat(1))])
    rows.insert(0, [s.add(tuple(Vector(base)), heat(hot))])
    s.grid(rows)


def spark(s, rnd, p, r):
    tongue(s, rnd, p, p, r * 5, r, hot=0.2, seg=3)


def flash(n):
    """la pistola: un cuore che soffia avanti e qualche lingua storta di lato, mai a stella regolare"""
    rnd = random.Random(40 + n)
    s = Shape()
    tongue(s, rnd, (0, 0, -0.01), (rnd.uniform(-0.12, 0.12), rnd.uniform(-0.12, 0.12), 1), rnd.uniform(0.3, 0.38), 0.062, seg=8)
    k = rnd.randint(4, 6)
    for i in range(k):
        a = (i + rnd.uniform(-0.3, 0.3)) / k * TAU
        out = rnd.uniform(0.55, 1.25)
        tongue(s, rnd, (math.cos(a) * 0.02, math.sin(a) * 0.02, 0.03), (math.cos(a) * out, math.sin(a) * out, 0.75),
               rnd.uniform(0.11, 0.23), rnd.uniform(0.02, 0.034), hot=0.15, seg=5)
    save(f'lampo-sparo-lampo{n}', s.make('luce_lampo'))


def blaze(n):
    """la doppietta: una palla che rotola avanti, tante lingue corte, le scintille della polvere che brucia ancora"""
    rnd = random.Random(70 + n)
    s = Shape()
    tongue(s, rnd, (0, 0, -0.02), (0, 0.05, 1), 0.62, 0.095, seg=9)
    for i in range(3):
        a = rnd.uniform(0, TAU)
        tongue(s, rnd, (math.cos(a) * 0.05, math.sin(a) * 0.05, 0.12), (math.cos(a) * 0.5, math.sin(a) * 0.5, 1),
               rnd.uniform(0.34, 0.5), rnd.uniform(0.06, 0.09), hot=0.2, seg=7)
    k = 9
    for i in range(k):
        a = (i + rnd.uniform(-0.35, 0.35)) / k * TAU
        out = rnd.uniform(0.7, 1.5)
        tongue(s, rnd, (math.cos(a) * 0.05, math.sin(a) * 0.05, 0.06), (math.cos(a) * out, math.sin(a) * out, 0.9),
               rnd.uniform(0.2, 0.46), rnd.uniform(0.03, 0.06), hot=0.25, seg=5)
    for i in range(7):
        a = rnd.uniform(0, TAU)
        r = rnd.uniform(0.1, 0.32)
        spark(s, rnd, (math.cos(a) * r, math.sin(a) * r, rnd.uniform(0.4, 0.72)), rnd.uniform(0.007, 0.012))
    save(f'lampo-sparo-vampa{n}', s.make('luce_vampa'))


# ---------------------------------------------------------------- fori
def blot(s, rnd, cy, cz, rings, seg, rough, spikes=0.0, jag=0.35):
    """macchia piatta con la schiena a x = 0: rings = [(raggio, x, colore)] dal centro in fuori; il bordo è storto"""
    phase = rnd.uniform(0, 50)
    edge = []
    for j in range(seg):
        a = j / seg * TAU
        w = 1 + rough * (noise.noise(Vector((math.cos(a) * 1.7, math.sin(a) * 1.7, phase))) * 1.6
                         + rnd.uniform(-jag, jag))
        if spikes and rnd.random() < 0.3:
            w += spikes * rnd.uniform(0.4, 1)
        edge.append((a, w))
    rows = [[s.add((rings[0][1], cy, cz), rings[0][2])]]
    for i, (r, x, col) in enumerate(rings[1:]):
        out = i / max(1, len(rings) - 2)
        rows.append([s.add((x, cy + math.cos(a) * r * (1 + (w - 1) * (0.35 + 0.65 * out)),
                            cz + math.sin(a) * r * (1 + (w - 1) * (0.35 + 0.65 * out))),
                           mix(col, (0, 0, 0), rnd.uniform(0, 0.12))) for a, w in edge])
    s.grid(rows)


def crack(s, rnd, a, r0, r1, wide, col):
    """una crepa che parte dal foro, sottile e spezzata"""
    p = [(r0, a), ((r0 + r1) / 2, a + rnd.uniform(-0.3, 0.3)), (r1, a + rnd.uniform(-0.4, 0.4))]
    q = [(math.cos(t) * r, math.sin(t) * r) for r, t in p]
    n = (-math.sin(a) * wide, math.cos(a) * wide)
    i = [s.add((0.002, y + n[0] * k * w, z + n[1] * k * w), col) for (y, z), w in zip(q[:2], (1, 0.8)) for k in (-1, 1)]
    tip = s.add((0.002, *q[2]), col)
    s.f += [(i[0], i[1], i[3], i[2]), (i[2], i[3], tip)]


HOLE = (0.03, 0.028, 0.028)


def hole(kind, n):
    rnd = random.Random(f'{kind}{n}')
    s = Shape()
    if kind in ('pistola', 'fucile'):
        # l'intonaco salta a scaglie: sotto è più chiaro, e in mezzo il foro nel mattone
        r = 0.05 if kind == 'pistola' else 0.032
        for i in range(rnd.randint(2, 3) if kind == 'pistola' else 1):
            a = rnd.uniform(0, TAU)
            blot(s, rnd, math.cos(a) * r * 0.8, math.sin(a) * r * 0.8,
                 [(0, 0.003, (0.74, 0.7, 0.62)), (r * rnd.uniform(0.5, 0.9), 0.001, (0.8, 0.77, 0.7))], 7, 0.5)
        blot(s, rnd, 0, 0, [(0, 0.002, HOLE), (r * 0.3, 0.003, HOLE), (r * 0.42, 0.004, (0.3, 0.2, 0.16)),
                            (r * 0.85, 0.007, (0.56, 0.5, 0.43)), (r * 1.35, 0.001, (0.83, 0.8, 0.73))], 13, 0.45, 0.35)
        if kind == 'pistola':
            for i in range(rnd.randint(2, 4)):
                crack(s, rnd, rnd.uniform(0, TAU), r * 0.7, r * rnd.uniform(1.7, 2.6), 0.003, (0.36, 0.33, 0.3))
    elif kind == 'legno':
        # il legno si apre lungo la vena: uno strappo chiaro, in verticale
        for i in range(5):
            z = rnd.uniform(-0.016, 0.016)
            y0, y1 = -rnd.uniform(0.03, 0.085), rnd.uniform(0.03, 0.085)
            a, b, c, d = [s.add(p, rnd.choice(((0.78, 0.6, 0.38), (0.68, 0.5, 0.3), (0.86, 0.7, 0.48)))) for p in
                          ((0.004, 0, z - 0.008), (0.001, y1, z), (0.004, 0, z + 0.008), (0.001, y0, z))]
            s.f.append((a, b, c, d))
        blot(s, rnd, 0, 0, [(0, 0.006, HOLE), (0.014, 0.006, HOLE), (0.021, 0.0055, (0.3, 0.19, 0.1))], 9, 0.4)
    else:
        # il ferro si ammacca: la vernice salta in tondo e il metallo resta nudo
        blot(s, rnd, 0, 0, [(0, 0.002, (0.05, 0.05, 0.055)), (0.012, 0.003, (0.12, 0.12, 0.13)),
                            (0.02, 0.006, (0.74, 0.74, 0.72)), (0.034, 0.001, (0.4, 0.4, 0.4))], 11, 0.25)
    save(f'foro-colpo-{kind}{n}', s.make('piatto_foro'))


# ---------------------------------------------------------------- sangue
BLOOD = (0.5, 0.03, 0.03)
DEEP = (0.32, 0.012, 0.018)
WET = (0.7, 0.13, 0.11)


def drop(s, rnd, y, z, r, col, seg=6):
    blot(s, rnd, y, z, [(0, 0.004, mix(col, WET, 0.25)), (r, 0.0, col)], seg, 0.3)


def splat(n):
    """uno schizzo: la macchia frastagliata, le gocce partite di lato con la coda, e quello che cola"""
    rnd = random.Random(100 + n)
    s = Shape()
    R = 0.1
    for i in range(rnd.randint(5, 8)):
        a = rnd.uniform(0, TAU)
        d0, d1 = R * rnd.uniform(0.6, 1.0), R * rnd.uniform(1.4, 2.5)
        w = R * rnd.uniform(0.05, 0.1)
        n0 = (-math.sin(a) * w, math.cos(a) * w)
        i0 = s.add((0.001, math.cos(a) * d0 + n0[0] * 0.5, math.sin(a) * d0 + n0[1] * 0.5), DEEP)
        i1 = s.add((0.001, math.cos(a) * d1 + n0[0], math.sin(a) * d1 + n0[1]), BLOOD)
        i2 = s.add((0.001, math.cos(a) * d1 - n0[0], math.sin(a) * d1 - n0[1]), BLOOD)
        s.f.append((i0, i2, i1))
        drop(s, rnd, math.cos(a) * d1, math.sin(a) * d1, w * 1.25, BLOOD)
    for i in range(3):
        a = rnd.uniform(0, TAU)
        d = R * rnd.uniform(1.2, 2.2)
        drop(s, rnd, math.cos(a) * d, math.sin(a) * d, R * rnd.uniform(0.06, 0.13), DEEP, 5)
    # le colature vanno giù: gunfx non gira mai quelle sul muro
    for i in range(2):
        z, w, y1 = rnd.uniform(-0.6, 0.6) * R, R * rnd.uniform(0.05, 0.09), -R * rnd.uniform(1.5, 2.9)
        i0 = [s.add((0.002, 0, z - w), DEEP), s.add((0.002, 0, z + w), DEEP),
              s.add((0.002, y1, z + w * 0.7), DEEP), s.add((0.002, y1, z - w * 0.7), DEEP)]
        s.f.append(tuple(i0))
        drop(s, rnd, y1, z, w * 1.3, DEEP, 5)
    blot(s, rnd, 0, 0, [(0, 0.005, DEEP), (R * 0.55, 0.006, DEEP), (R * 0.95, 0.0, BLOOD)], 18, 0.5, 0.55)
    drop(s, rnd, R * 0.2, -R * 0.15, R * 0.14, mix(DEEP, WET, 0.7), 5)
    save(f'sangue-schizzo{n}', s.make('piatto_schizzo'))


def pool(n):
    """la pozza: lobi larghi, il bordo gonfio e il riflesso bagnato"""
    rnd = random.Random(200 + n)
    s = Shape()
    R = 0.42
    blot(s, rnd, 0, 0, [(0, 0.008, DEEP), (R * 0.6, 0.01, DEEP), (R * 0.88, 0.009, mix(DEEP, BLOOD, 0.5)),
                        (R, 0.0, BLOOD)], 26, 0.5, jag=0.06)
    for i in range(4):
        a = rnd.uniform(0, TAU)
        d = R * rnd.uniform(1.15, 1.45)
        drop(s, rnd, math.cos(a) * d, math.sin(a) * d, R * rnd.uniform(0.05, 0.11), BLOOD, 7)
    a = rnd.uniform(0, TAU)
    blot(s, rnd, math.cos(a) * R * 0.3, math.sin(a) * R * 0.3, [(0, 0.012, WET), (R * 0.15, 0.011, mix(DEEP, WET, 0.6))], 9, 0.6)
    save(f'sangue-pozza{n}', s.make('piatto_pozza'))


# ---------------------------------------------------------------- schegge
def chip(kind, n):
    """un pezzo rotto: otto punti a caso e il loro guscio, a spigoli vivi"""
    rnd = random.Random(f'scheggia{kind}{n}')
    sx, sy, sz, cols = dict(intonaco=(0.021, 0.01, 0.018, ((0.82, 0.79, 0.72), (0.66, 0.62, 0.55))),
                            legno=(0.007, 0.006, 0.05, ((0.74, 0.55, 0.33), (0.55, 0.37, 0.2))))[kind]
    bm = bmesh.new()
    for i in range(9):
        z = rnd.uniform(-1, 1)
        # il legno si assottiglia in punta
        w = 1 - 0.75 * abs(z) if kind == 'legno' else 1
        bm.verts.new((rnd.uniform(-1, 1) * sx * w, rnd.uniform(-1, 1) * sy * w, z * sz))
    bmesh.ops.convex_hull(bm, input=bm.verts)
    bm.verts.index_update()
    s = Shape()
    for v in bm.verts:
        s.add(tuple(v.co), mix(cols[0], cols[1], rnd.random()))
    s.f = [tuple(v.index for v in f.verts) for f in bm.faces]
    bm.free()
    save(f'scheggia-{kind}{n}', s.make('scheggia', smooth=False))


# ---------------------------------------------------------------- quello che porta il vento
def leaf():
    """una foglia secca, o una cartaccia se la si colora di grigio: storta, coi bordi arricciati (render/litter.ts)"""
    rnd = random.Random(9)
    s = Shape()
    rows = []
    for x, w in ((-0.05, 0.25), (-0.028, 0.8), (0.0, 1.0), (0.028, 0.72), (0.05, 0.1)):
        rows.append([s.add((x, 0.012 * (abs(z) ** 1.5) + 0.006 * math.cos(x * 60) + rnd.uniform(-0.002, 0.002) + 0.004,
                            z * 0.032 * w + rnd.uniform(-0.003, 0.003)),
                           mix((1, 1, 1), (0.62, 0.62, 0.62), 1 - abs(z) if z else 1)) for z in (-1, 0, 1)])
    s.grid(rows, closed=False)
    save('foglia-vento', s.make('foglia'))


# ---------------------------------------------------------------- la sigaretta
def cigarette():
    """origine al filtro, punta verso -z: carta spiegazzata e un filo storta, cenere che si sbriciola, la brace sotto"""
    rnd = random.Random(31)
    N = 10

    def ring(s, z, rad, col, rough=0.0):
        out = []
        for i in range(N):
            a = i / N * TAU
            q = rad * (1 + rnd.uniform(-rough, rough))
            # pende un filo in giù verso la punta
            out.append(s.add((math.cos(a) * q, math.sin(a) * q - 0.9 * z * z, z + rnd.uniform(-rough, rough) * 0.006),
                             mix(col, tuple(v * 0.8 for v in col), rnd.random() * 0.6)))
        return out

    FILTER, SPECK, PAPER, BURNT, ASH = (0.8, 0.53, 0.26), (0.62, 0.38, 0.17), (0.93, 0.91, 0.85), (0.28, 0.2, 0.14), (0.52, 0.5, 0.47)
    s = Shape()
    rows = [[s.add((0, 0, 0.003), (0.75, 0.66, 0.5))], ring(s, 0.002, 0.0098, FILTER)]
    for z, rad, col, rough in ((-0.012, 0.0115, SPECK, 0.03), (-0.031, 0.0114, FILTER, 0.02), (-0.033, 0.0118, PAPER, 0.02),
                               (-0.055, 0.0106, PAPER, 0.06), (-0.078, 0.0112, PAPER, 0.05), (-0.1, 0.0104, PAPER, 0.06),
                               (-0.106, 0.0104, BURNT, 0.08)):
        rows.append(ring(s, z, rad, col, rough))
    s.grid(rows)
    body = s.make('sigaretta')
    # la cenere attaccata, più stretta e bitorzoluta
    s = Shape()
    rows = [ring(s, -0.1085, 0.0088, ASH, 0.12), ring(s, -0.116, 0.0092, ASH, 0.18), ring(s, -0.1225, 0.0066, ASH, 0.2)]
    rows.append([s.add((0.001, -0.9 * 0.126 ** 2, -0.1255), ASH)])
    s.grid(rows)
    ash = s.make('cenere', smooth=False)
    # la brace: l'anello fra carta e cenere. Il suo perno sta lì, così quando si tira si gonfia sul posto
    mid = -0.1072
    s = Shape()
    HOT = (1.0, 0.4, 0.09)
    rows = [ring(s, 0.0035, 0.0099, (0.8, 0.2, 0.04)), ring(s, 0.0, 0.0107, HOT, 0.08), ring(s, -0.0035, 0.0094, (0.85, 0.24, 0.05), 0.1)]
    s.grid(rows)
    ember = s.make('luce_brace')
    hub = bpy.data.objects.new('pezzo_brace', None)
    bpy.context.scene.collection.objects.link(hub)
    hub.location = (0, -mid, -0.9 * mid * mid)
    ember.parent = hub
    save('sigaretta', body, ash, hub, ember)


bpy.ops.wm.read_factory_settings(use_empty=True)
cigarette()
puff()
for n in (1, 2, 3):
    flash(n)
    blaze(n)
    pool(n)
    chip('intonaco', n)
    chip('legno', n)
    hole('fucile', n)
    hole('legno', n)
for n in (1, 2, 3, 4):
    hole('pistola', n)
for n in (1, 2):
    hole('ferro', n)
for n in (1, 2, 3, 4, 5):
    splat(n)
leaf()
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(HERE, 'spari.blend'), compress=True)
