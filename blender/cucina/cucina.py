# La roba della cucina da rubare (Phil, 17 dicembre: «3 item che spawnano in cucina, minimo valore 50») e la pistola
# a piombini rifatta (la scacciacani, stesso id di prima):
#   bottino-caviale            barattolo di caviale nero, tondo e basso, il coperchio blu con lo storione
#   bottino-tritacarne         tritacarne elettrico sovietico: il motore color crema, il tubo d'acciaio, la tramoggia
#   bottino-pentolaPressione   pentola a pressione d'alluminio col manico lungo e la valvola
#   pistola-piombini           la scacciacani: brunita, canna lunga, guance di bachelite, la bomboletta sotto
#
#   blender -b --factory-startup --python blender/cucina/cucina.py -- blender [--foto <cartella>]
# Fa blender/<id>/<id>.glb e .blend per ognuno. Coordinate: si scrivono in quelle del gioco (x, y su, z) e g() le
# gira in quelle di Blender. Il bottino ha l'origine alla base e il davanti verso +z, il lato più lungo è `size` in
# shared/src/items.ts. La pistola come le altre armi in mano: canna verso -z, origine all'impugnatura, i punti
# `bocca` e `finestra` (fumo e bossoli) dove stavano prima. Colori nei vertici, niente texture.
import bpy, math, os, sys
from mathutils import Vector, Matrix

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', 'pupazzo', 'vestiti'))
from forme import Mesh, sweep, torus, blob, slab

STEEL = (0.62, 0.63, 0.64)
STEEL_D = (0.42, 0.43, 0.45)
ALU = (0.74, 0.75, 0.76)
ALU_D = (0.56, 0.57, 0.58)
BLACK = (0.07, 0.07, 0.08)
DARK = (0.14, 0.14, 0.16)
CREAM = (0.86, 0.82, 0.7)
CREAM_D = (0.72, 0.68, 0.56)
RED = (0.72, 0.12, 0.1)
GOLD = (0.86, 0.66, 0.24)
BLUE = (0.16, 0.27, 0.52)
BLUE_D = (0.1, 0.17, 0.36)
WHITE = (0.93, 0.92, 0.88)
BAKE = (0.36, 0.2, 0.1)
BAKE_L = (0.46, 0.27, 0.14)
BLUED = (0.13, 0.14, 0.17)
BLUED_L = (0.22, 0.23, 0.27)
BRASS = (0.8, 0.6, 0.24)
HOLE = (0.02, 0.02, 0.02)


def s2l(c):
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def g(x, y, z):
    """dal gioco (x, y su, z) a Blender (x, -z, y)"""
    return Vector((x, -z, y))


def gv(x, y, z):
    return Vector((x, -z, y))


def cyl(m, x, y0, y1, z, r, col, seg=20, shape=2.0, cap=None):
    """cilindro dritto (asse su) da y0 a y1"""
    sweep(m, [g(x, y0, z), g(x, y1, z)], r, r, col, seg=seg, shape=shape, cap_col=cap)


def tube(m, a, b, r, col, seg=12, cap=None):
    sweep(m, [g(*a), g(*b)], r, r, col, seg=seg, cap_col=cap)


def box(m, c, hx, hy, hz, col, e=0.18, rot_x=0.0, nu=16, nv=10):
    """blocco smussato di semiassi hx, hy, hz (nel gioco), girato di rot_x attorno a x"""
    ca, sa = math.cos(rot_x), math.sin(rot_x)
    X = gv(hx, 0, 0)
    Y = gv(0, hy * ca, hy * sa)
    Z = gv(0, -hz * sa, hz * ca)
    blob(m, g(*c), X, Z, Y, col, e1=e, e2=e, nu=nu, nv=nv)


def obj(name, m, parent, col):
    """la mesh coi colori nei vertici, sotto la radice"""
    import bmesh
    bmesh.ops.recalc_face_normals(m.bm, faces=m.bm.faces[:])
    m.bm.faces.ensure_lookup_table()
    me = bpy.data.meshes.new(name)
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
        me.set_sharp_from_angle(angle=math.radians(50))
    except Exception:
        pass
    ob = bpy.data.objects.new(name, me)
    col.objects.link(ob)
    ob.parent = parent
    return ob


def empty(name, loc, parent, col):
    e = bpy.data.objects.new(name, None)
    e.empty_display_size = 0.03
    col.objects.link(e)
    e.location = loc
    e.parent = parent
    return e


def root(aid):
    col = bpy.data.collections.new(aid)
    bpy.context.scene.collection.children.link(col)
    r = bpy.data.objects.new(aid, None)
    col.objects.link(r)
    return r, col


# ============================================================ caviale (largo 0,1)
def caviale():
    r, col = root('bottino-caviale')
    m = Mesh()
    R, H = 0.046, 0.034
    cyl(m, 0, 0.0, H, 0, R, GOLD, seg=24)                                   # la latta dorata
    cyl(m, 0, H - 0.002, H + 0.008, 0, R + 0.004, BLUE, seg=24, cap=BLUE)  # il coperchio blu, un filo più largo
    torus(m, g(0, H + 0.008, 0), gv(0, 1, 0), R - 0.004, 0.0035, GOLD, nu=24, nv=5)  # il bordo d'oro sul coperchio
    torus(m, g(0, 0.008, 0), gv(0, 1, 0), R + 0.001, 0.003, BLUE_D, nu=24, nv=4)     # la fascia blu in basso
    # lo storione sul coperchio: il corpo, la coda, il muso a punta (tre pezzi d'oro, piatti)
    blob(m, g(0, H + 0.0095, 0.002), gv(0.026, 0, 0), gv(0, 0, 0.009), gv(0, 0.0016, 0), WHITE, e1=0.9, e2=0.9, nu=12, nv=4)
    slab(m, [g(-0.026, H + 0.0095, 0.002), g(-0.038, H + 0.0095, -0.008), g(-0.036, H + 0.0095, 0.012)],
         gv(0, 1, 0), 0.003, WHITE)
    slab(m, [g(0.024, H + 0.0095, -0.002), g(0.036, H + 0.0095, 0.002), g(0.024, H + 0.0095, 0.006)], gv(0, 1, 0),
         0.003, WHITE)
    # l'etichetta rossa sul fianco, davanti
    slab(m, [g(-0.018, 0.012, R + 0.001), g(0.018, 0.012, R + 0.001), g(0.018, 0.026, R + 0.001),
             g(-0.018, 0.026, R + 0.001)], gv(0, 0, 1), 0.002, RED)
    obj('caviale', m, r, col)
    return r


# ============================================================ tritacarne (lungo 0,28, il tubo verso +x)
def tritacarne():
    r, col = root('bottino-tritacarne')
    body, steel, dark = Mesh(), Mesh(), Mesh()
    # il motore: un blocco crema arrotondato, più alto dietro, con le feritoie
    box(body, (-0.04, 0.075, 0), 0.08, 0.065, 0.065, CREAM, e=0.3)
    box(body, (-0.04, 0.012, 0), 0.085, 0.012, 0.07, CREAM_D, e=0.2)         # la base
    for i in range(5):
        box(dark, (-0.1 + i * 0.022, 0.09, 0.064), 0.007, 0.03, 0.002, DARK, e=0.3)
    # l'interruttore rosso e la targhetta
    box(dark, (-0.04, 0.14, -0.02), 0.012, 0.006, 0.01, RED, e=0.3)
    box(dark, (-0.075, 0.07, 0.066), 0.02, 0.008, 0.001, GOLD, e=0.15)
    # il tubo d'acciaio che esce davanti, con la ghiera e la piastra coi fori
    tube(steel, (0.03, 0.075, 0), (0.13, 0.075, 0), 0.028, STEEL, seg=16)
    tube(steel, (0.125, 0.075, 0), (0.14, 0.075, 0), 0.034, STEEL_D, seg=16, cap=STEEL_D)
    for i in range(6):
        a = i * math.pi / 3
        tube(dark, (0.14, 0.075 + 0.016 * math.cos(a), 0.016 * math.sin(a)),
             (0.1405, 0.075 + 0.016 * math.cos(a), 0.016 * math.sin(a)), 0.004, HOLE, seg=6)
    # la bocca in alto e il vassoio della carne
    tube(steel, (0.06, 0.1, 0), (0.06, 0.15, 0), 0.02, STEEL, seg=14, cap=HOLE)
    box(steel, (0.06, 0.155, 0), 0.06, 0.006, 0.05, STEEL_D, e=0.15)
    # il pestello di plastica bianca nella bocca, il cavo nero dietro
    tube(body, (0.06, 0.15, 0), (0.06, 0.2, 0), 0.012, WHITE, seg=10, cap=WHITE)
    sweep(dark, [g(-0.12, 0.03, 0.0), g(-0.14, 0.02, 0.03), g(-0.13, 0.008, 0.07), g(-0.1, 0.008, 0.09)], 0.005,
          0.005, BLACK, seg=6)
    for n, m in (('corpo', body), ('acciaio', steel), ('dettagli', dark)):
        obj(n, m, r, col)
    return r


# ============================================================ pentola a pressione (lunga 0,3 col manico)
def pentolaPressione():
    r, col = root('bottino-pentolaPressione')
    pot, dark = Mesh(), Mesh()
    R, H = 0.1, 0.13
    sweep(pot, [g(-0.05, 0.0, 0), g(-0.05, H, 0)], R, R, ALU, seg=26, cap_col=ALU)       # la pentola
    torus(pot, g(-0.05, 0.03, 0), gv(0, 1, 0), R, 0.004, ALU_D, nu=26, nv=4)            # le ammaccature, a fascia
    sweep(pot, [g(-0.05, H - 0.004, 0), g(-0.05, H + 0.025, 0)], R + 0.006, R + 0.006, ALU_D, seg=26, cap_col=ALU)
    blob(pot, g(-0.05, H + 0.025, 0), gv(R - 0.01, 0, 0), gv(0, 0, R - 0.01), gv(0, 0.02, 0), ALU, e1=0.6, e2=1.0)
    # la valvola: il peso nero col cappuccio, il fischietto rosso di sicurezza
    tube(dark, (-0.05, H + 0.04, 0), (-0.05, H + 0.06, 0), 0.012, BLACK, seg=12, cap=BLACK)
    tube(dark, (-0.05, H + 0.06, 0), (-0.05, H + 0.07, 0), 0.006, DARK, seg=8, cap=DARK)
    tube(dark, (-0.02, H + 0.04, 0.04), (-0.02, H + 0.052, 0.04), 0.007, RED, seg=8, cap=RED)
    # i manici neri: lungo sulla pentola e sul coperchio (verso +x), corto dall'altra parte
    for y, th in ((H - 0.012, 0.013), (H + 0.03, 0.01)):
        box(dark, (0.095, y, 0), 0.045, th, 0.016, BLACK, e=0.35)
    box(dark, (0.045, H - 0.012, 0), 0.01, 0.012, 0.012, DARK, e=0.3)
    box(dark, (-0.16, H - 0.012, 0), 0.012, 0.012, 0.028, BLACK, e=0.35)
    obj('pentola', pot, r, col)
    obj('manici', dark, r, col)
    return r


# ============================================================ pistola-piombini (la scacciacani, canna verso -z)
def piombini():
    r, col = root('pistola-piombini')
    gun, grip, det = Mesh(), Mesh(), Mesh()
    # il carrello brunito, squadrato, con la costola chiara in cima e le righe per tirarlo indietro
    box(gun, (0, 0.062, -0.09), 0.0145, 0.016, 0.095, BLUED, e=0.12)
    box(gun, (0, 0.079, -0.09), 0.006, 0.002, 0.09, BLUED_L, e=0.2)
    for i in range(6):
        for s in (-1, 1):
            box(det, (s * 0.0148, 0.064, -0.01 - i * 0.008), 0.0008, 0.011, 0.0018, DARK, e=0.3, nu=6, nv=4)
    # il fusto sotto, il ponticello e il grilletto
    box(gun, (0, 0.04, -0.085), 0.012, 0.008, 0.075, BLUED_L, e=0.2)
    pts = [g(0, 0.032, -0.03 - 0.022 * (1 - math.cos(a))) + gv(0, -0.022 * math.sin(a), 0)
           for a in [i * math.pi / 10 for i in range(11)]]
    sweep(det, pts, 0.0035, 0.0028, BLUED, seg=6)
    box(det, (0, 0.022, -0.05), 0.003, 0.011, 0.003, STEEL_D, e=0.4, rot_x=0.25)
    # la canna lunga che esce dal carrello, col mirino e la bocca nera
    tube(gun, (0, 0.062, -0.18), (0, 0.062, -0.248), 0.0085, STEEL_D, seg=14, cap=STEEL_D)
    tube(det, (0, 0.062, -0.248), (0, 0.062, -0.2495), 0.005, HOLE, seg=10, cap=HOLE)
    box(det, (0, 0.082, -0.232), 0.0018, 0.005, 0.005, BLUED_L, e=0.3)
    box(det, (0.005, 0.082, -0.004), 0.0025, 0.004, 0.004, BLUED_L, e=0.3)
    box(det, (-0.005, 0.082, -0.004), 0.0025, 0.004, 0.004, BLUED_L, e=0.3)
    # il cane dietro e la finestrella dei piombini sul fianco destro
    box(det, (0, 0.072, 0.012), 0.004, 0.009, 0.006, STEEL_D, e=0.3, rot_x=-0.4)
    box(det, (0.0148, 0.068, -0.09), 0.001, 0.006, 0.014, HOLE, e=0.3)
    # l'impugnatura inclinata con le guance di bachelite zigrinata e la bomboletta di CO2 col tappo d'ottone
    a = -0.22
    box(grip, (0, -0.012, 0.004), 0.0125, 0.05, 0.022, BLUED, e=0.25, rot_x=a)
    for s in (-1, 1):
        box(grip, (s * 0.0128, -0.01, 0.004), 0.0025, 0.042, 0.018, BAKE, e=0.3, rot_x=a)
        for i in range(6):  # le righe della zigrinatura, lungo l'impugnatura inclinata
            t = 0.03 - i * 0.012
            box(det, (s * 0.0153, -0.01 + t * math.cos(a), 0.004 + t * math.sin(a)), 0.0006, 0.0012, 0.015, BAKE_L,
                e=0.4, rot_x=a, nu=6, nv=4)
    tube(det, (0, -0.06, 0.016), (0, -0.074, 0.019), 0.009, BRASS, seg=12, cap=BRASS)
    tube(det, (0, -0.074, 0.019), (0, -0.078, 0.02), 0.006, GOLD, seg=10, cap=GOLD)
    for n, m in (('carrello', gun), ('impugnatura', grip), ('dettagli', det)):
        obj(n, m, r, col)
    empty('punto_bocca', g(0, 0.062, -0.25), r, col)
    empty('punto_finestra', g(0.018, 0.072, -0.09), r, col)
    return r


ASSETS = {
    'bottino-caviale': caviale,
    'bottino-tritacarne': tritacarne,
    'bottino-pentolaPressione': pentolaPressione,
    'pistola-piombini': piombini,
}


def clear():
    for o in list(bpy.data.objects):
        bpy.data.objects.remove(o)
    for c in list(bpy.data.collections):
        bpy.data.collections.remove(c)


def export(r, folder):
    os.makedirs(folder, exist_ok=True)
    for o in bpy.context.view_layer.objects:
        o.select_set(False)
    for o in [r] + list(r.children_recursive):
        o.select_set(True)
    bpy.context.view_layer.objects.active = r
    path = os.path.join(folder, r.name + '.glb')
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', use_selection=True, export_yup=True,
                              export_vertex_color='ACTIVE', export_materials='NONE', export_extras=False)
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(folder, r.name + '.blend'), compress=True)
    lo = Vector((1e9,) * 3)
    hi = -lo
    for o in r.children_recursive:
        if o.type == 'MESH':
            for v in o.data.vertices:
                lo = Vector(map(min, lo, v.co))
                hi = Vector(map(max, hi, v.co))
    print('MODELLO', r.name, os.path.getsize(path), 'misure (gioco x, y, z):',
          round(hi.x - lo.x, 3), round(hi.z - lo.z, 3), round(hi.y - lo.y, 3))


def photo(r, folder):
    sc = bpy.context.scene
    sc.render.engine = 'BLENDER_WORKBENCH'
    sc.display.shading.light = 'STUDIO'
    sc.display.shading.color_type = 'VERTEX'
    sc.render.resolution_x = sc.render.resolution_y = 500
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam'))
    sc.collection.objects.link(cam)
    sc.camera = cam
    cam.data.type = 'ORTHO'
    pts = [o.matrix_world @ v.co for o in r.children_recursive if o.type == 'MESH' for v in o.data.vertices]
    lo = Vector(map(min, *pts)) if len(pts) > 1 else Vector()
    hi = Vector(map(max, *pts)) if len(pts) > 1 else Vector()
    c = (lo + hi) / 2
    cam.data.ortho_scale = max(hi - lo) * 1.5
    d = Vector((0.7, -0.9, 0.6)).normalized()
    cam.location = c + d * 3
    cam.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler()
    sc.render.filepath = os.path.join(folder, r.name + '.png')
    bpy.ops.render.render(write_still=True)
    bpy.data.objects.remove(cam)


if __name__ == '__main__':
    argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    base = os.path.abspath(argv[0]) if argv else os.path.join(HERE, '..')
    foto = argv[argv.index('--foto') + 1] if '--foto' in argv else None
    for aid, fn in ASSETS.items():
        clear()
        r = fn()
        bpy.context.view_layer.update()
        export(r, os.path.join(base, aid))
        if foto:
            photo(r, foto)
