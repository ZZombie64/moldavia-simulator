# Quello che un mezzo perde quando sbatte (client/src/vehicles/crash.ts): il vetro dei fari, la plastica arancione delle
# frecce e quella rossa degli stop, scaglie di vernice e stucco con la ruggine sotto, la coppa di una ruota che rotola via.
# Ogni pezzo in tre forme; grandi il doppio del vero, se no a 240 righe non si vedono.
# Coordinate del gioco: x, y su, z. Si lancia dalla cartella del progetto:
#   blender -b --factory-startup --python blender/cocci-mezzi/cocci.py
import math, os, random
import bpy

HERE = os.path.dirname(os.path.abspath(__file__))
TAU = math.tau
row = 0.0


def lin(c):
    """i colori si scrivono come si vedono; nel file vanno lineari"""
    return [v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4 for v in c] + [1.0]


def mix(a, b, k):
    k = max(0.0, min(1.0, k))
    return tuple(x + (y - x) * k for x, y in zip(a, b))


def save(name, verts, faces, cols, smooth=False):
    """un file: un pezzo solo, un colore per punto"""
    global row
    me = bpy.data.meshes.new(name)
    # gioco -> Blender: davanti x, su z
    me.from_pydata([(x, -z, y) for x, y, z in verts], [], faces)
    me.validate()
    attr = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
    for i, c in enumerate(cols):
        attr.data[i].color = lin(c)
    me.color_attributes.active_color = attr
    for p in me.polygons:
        p.use_smooth = smooth
    ob = bpy.data.objects.new('coccio', me)
    bpy.context.scene.collection.objects.link(ob)
    bpy.ops.object.select_all(action='DESELECT')
    ob.select_set(True)
    bpy.context.view_layer.objects.active = ob
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.mesh.normals_make_consistent(inside=False)
    bpy.ops.object.mode_set(mode='OBJECT')
    bpy.ops.export_scene.gltf(filepath=os.path.join(HERE, name + '.glb'), export_format='GLB', use_selection=True,
                              export_yup=True, export_vertex_color='ACTIVE', export_materials='NONE',
                              export_extras=False)
    print('MODELLO', name, 'triangoli', sum(len(p.vertices) - 2 for p in me.polygons))
    ob.name = name
    ob.location.x += row
    row += 0.35


def shard(name, n, size, bend, thick, top, under, long=1.0):
    """una scaglia: un poligono storto e sottile, piegato come la cosa da cui viene; sopra un colore, sotto un altro"""
    rnd = random.Random(f'{name}{n}')
    k = rnd.choice((4, 5, 6))
    a0 = rnd.uniform(0, TAU)
    edge = []
    for i in range(k):
        a = a0 + (i + rnd.uniform(-0.28, 0.28)) / k * TAU
        r = size * rnd.uniform(0.55, 1.0)
        edge.append((math.cos(a) * r * long, math.sin(a) * r))
    y = lambda x, z: -bend * (x * x + z * z) / size
    verts, cols = [], []
    for up in (1, 0):
        for x, z in edge + [(0, 0)]:
            verts.append((x, y(x, z) + (thick if up else 0), z))
            shade = rnd.uniform(0, 1)
            # il bordo rotto è più chiaro: è lì che prende la luce
            cols.append(mix(top[0], top[1], shade) if up else under)
    c1, c2 = k, 2 * k + 1
    faces = [(i, (i + 1) % k, c1) for i in range(k)]
    faces += [((i + 1) % k + k + 1, i + k + 1, c2) for i in range(k)]
    faces += [(i, i + k + 1, (i + 1) % k + k + 1, (i + 1) % k) for i in range(k)]
    save(f'coccio-mezzo-{name}{n}', verts, faces, cols)


def hubcap():
    """la coppa di una ruota: un piatto bombato, col bollo in mezzo e un'ammaccatura; l'asse è y"""
    rnd = random.Random('coppa')
    N = 14
    prof = [(0.0, 0.05), (0.05, 0.048), (0.07, 0.03), (0.13, 0.026), (0.165, 0.008), (0.172, -0.008)]
    verts, cols, faces = [], [], []
    for j, (r, h) in enumerate(prof):
        for i in range(N if j else 1):
            a = i / N * TAU
            # da una parte è schiacciata
            dent = 0.018 * max(0, math.cos(a - 1.0)) ** 6 * (r / 0.17)
            verts.append((math.cos(a) * (r - dent), h - dent * 0.8, math.sin(a) * (r - dent)))
            rust = max(0, rnd.random() - 0.55) * (1.6 if j >= 4 else 0.5)
            cols.append(mix((0.68, 0.68, 0.65) if j != 2 else (0.3, 0.29, 0.28), (0.45, 0.26, 0.14), rust))
    ring = lambda j, i: 0 if j == 0 else 1 + (j - 1) * N + i % N
    for i in range(N):
        faces.append((0, ring(1, i), ring(1, i + 1)))
        for j in range(1, len(prof) - 1):
            faces.append((ring(j, i), ring(j + 1, i), ring(j + 1, i + 1), ring(j, i + 1)))
    # il fondo, scuro: se si ribalta non è vuota
    back = len(verts)
    verts.append((0, 0.0, 0))
    cols.append((0.17, 0.15, 0.14))
    last = len(prof) - 1
    faces += [(back, ring(last, i + 1), ring(last, i)) for i in range(N)]
    save('coccio-mezzo-coppa', verts, faces, cols, smooth=True)


for n in (1, 2, 3):
    shard('faro', n, 0.055, 0.25, 0.008, ((0.92, 0.95, 0.93), (0.62, 0.72, 0.74)), (0.5, 0.58, 0.6))
    shard('freccia', n, 0.042, 0.1, 0.008, ((0.98, 0.55, 0.1), (0.8, 0.36, 0.05)), (0.55, 0.24, 0.05))
    shard('stop', n, 0.045, 0.1, 0.008, ((0.8, 0.12, 0.08), (0.55, 0.05, 0.05)), (0.35, 0.04, 0.04))
    shard('scaglia', n, 0.05, 0.35, 0.007, ((0.5, 0.27, 0.13), (0.62, 0.58, 0.5)), (0.3, 0.17, 0.1), long=1.5)
hubcap()
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(HERE, 'cocci.blend'), compress=True)
