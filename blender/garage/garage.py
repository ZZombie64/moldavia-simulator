# Il garage della banda rifatto in Blender (chiesto da Phil il 17 dicembre: «rifai tutto il garage bene con lo
# stesso stile»), con fredkit.py come gli altri modelli della mappa. Stessi id, misure, varianti, etichette e punti dei
# vecchi in codice (catalog/citta/garage.ts, persone/persone.ts), così il gioco li prende da solo.
#
# Qui si disegna in coordinate del gioco: x, y su, z, come nel catalogo; ogni pezzo viene girato alla fine
# (x, y, z) → Blender (x, -z, y). Il davanti resta quello che il catalogo dice di ogni asset.
#
# Si lancia senza aprire Blender:
#   blender -b --factory-startup --python blender/garage/garage.py -- [cartella blender/] [id ...] [--foto cartella]
import bpy, builtins, math, os, sys
from mathutils import Matrix, Vector

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', 'persona'))
import fredkit as fk  # noqa: E402

builtins.fk = fk
ROT = Matrix.Rotation(math.pi / 2, 4, 'X')  # gioco → Blender

# colori del catalogo (assets/kit.ts e persone.ts)
WOOD = (0.55, 0.38, 0.22)
DARK_WOOD = (0.3, 0.18, 0.11)
EYE_WHITE = (0.95, 0.95, 0.92)
DARK = (0.06, 0.05, 0.05)
SKIN = (0.85, 0.62, 0.5)
METAL = (0.45, 0.46, 0.48)
BLACK = (0.08, 0.08, 0.08)


class G(fk.Part):
    """un pezzo in coordinate del gioco, coi nomi del catalogo: box e blob dal centro, block dagli spigoli"""

    def gbox(self, x, y, z, sx, sy, sz, c, **kw):
        return self.box(x - sx / 2, x + sx / 2, y - sy / 2, y + sy / 2, z - sz / 2, z + sz / 2, c, **kw)

    def block(self, x0, x1, y0, y1, z0, z1, c, **kw):
        return self.box(x0, x1, y0, y1, z0, z1, c, **kw)

    def ball(self, x, y, z, rx, ry, rz, c, seg=14, rings=8, **kw):
        return self.blob(x, y, z, rx, rz, ry, c, seg=seg, rings=rings, at_y=True, **kw)

    def blob(self, x, y, z, rx, ry, rz, color, seg=7, rings=4, jitter=0.0, at_y=False, **kw):
        # fk.blob è schiacciato lungo z (l'alto di Blender): qui l'alto è y, quindi si gira
        vs = super().blob(0, 0, 0, rx, ry, rz, color, seg=seg, rings=rings, jitter=jitter, **kw)
        m = Matrix.Translation((x, y, z)) @ Matrix.Rotation(-math.pi / 2, 4, 'X')
        for v in vs:
            v.co = m @ v.co
        return vs

    def pipe(self, a, b, r, c, seg=10, **kw):
        return self.tube(a, b, r, c, seg=seg, **kw)

    def post(self, x, y0, y1, z, r, c, r1=None, seg=12, **kw):
        """cilindro in piedi (lungo y) da y0 a y1"""
        at = Matrix.Translation((x, y0, z)) @ Matrix.Rotation(-math.pi / 2, 4, 'X')
        return self.cyl(0, 0, 0, y1 - y0, r, c, r1=r1, seg=seg, at=at, **kw)

    def _add(self, verts, faces, color, mat=None, jitter=0.0, mottle=0.08, dirt=True):
        # la terra di fredkit guarda z, che qui non è l'alto: niente
        return super()._add(verts, faces, color, mat, jitter, mottle, False)


def part(name, p, parent, col, mirror_x=False):
    ob = p.make(name, parent, col)
    ob.data.transform(ROT)
    if parent is not None:  # la forma resta dov'è disegnata, anche sotto un vuoto spostato (il perno)
        bpy.context.view_layer.update()
        ob.matrix_parent_inverse = parent.matrix_world.inverted()
    if mirror_x:  # specchiato lungo x, coi triangoli rigirati
        ob.data.transform(Matrix.Scale(-1, 4, (1, 0, 0)))
        ob.data.flip_normals()
    return ob


def collider(name, x, y, z, sx, sy, sz, parent, col):
    """scatola d'urto in coordinate del gioco, dal centro"""
    return fk.collider(name, x - sx / 2, x + sx / 2, -z - sz / 2, -z + sz / 2, y - sy / 2, y + sy / 2, parent, col)


def anchor(name, x, y, z, parent, col):
    return fk.empty(name, (x, -z, y), parent, col)


def root(name):
    col = bpy.data.collections.new(name)
    bpy.context.scene.collection.children.link(col)
    return fk.empty(name, (0, 0, 0), None, col), col


# ---------------------------------------------------------------- lo Zio Tolea
# Stessa forma e stessa faccia di prima (persone.ts: corpo a uovo, testa, naso, baffi, occhi, mani sul bancone,
# davanti -z); cambiano i vestiti: la fufaica trapuntata col collo di pelo, la maglia a righe sotto, i calzoni, gli
# scarponi, la coppola vera, e lo sgabello. Seduto, guarda il bancone.

COAT = (0.27, 0.29, 0.24)
COAT_D = (0.17, 0.18, 0.15)
FUR = (0.42, 0.34, 0.26)
STRIPE_W = (0.9, 0.9, 0.86)
STRIPE_B = (0.16, 0.22, 0.42)
TROUSERS = (0.22, 0.2, 0.22)
BOOT = (0.12, 0.09, 0.07)
CAP = (0.25, 0.22, 0.2)
CAP_D = (0.18, 0.16, 0.14)
BUTTON = (0.1, 0.09, 0.08)

BODY = (0.0, 0.95, 0.0, 0.42, 0.48, 0.38)  # centro e raggi del corpo, come prima


def on_body(y, ang, out=0.0):
    """punto sulla superficie del corpo all'altezza y, ang = 0 davanti (-z), cresce verso +x"""
    cx, cy, cz, rx, ry, rz = BODY
    t = max(0.0, 1 - ((y - cy) / ry) ** 2) ** 0.5
    return Vector((cx + math.sin(ang) * rx * t * (1 + out), y, cz - math.cos(ang) * rz * t * (1 + out)))


def zio_tolea():
    r, col = root('zio-tolea')
    # lo sgabello: quattro gambe, le traverse, il sedile consumato (ingombro di prima: 0,6 × 0,5 × 0,6)
    s = G(seed=3)
    s.block(-0.3, 0.3, 0.44, 0.5, -0.25, 0.35, DARK_WOOD, jitter=0.004)
    for x in (-0.25, 0.25):
        for z in (-0.2, 0.3):
            s.block(x - 0.035, x + 0.035, 0.0, 0.44, z - 0.035, z + 0.035, (0.26, 0.15, 0.09))
    for z in (-0.2, 0.3):
        s.block(-0.25, 0.25, 0.14, 0.18, z - 0.02, z + 0.02, (0.24, 0.14, 0.08))
    for x in (-0.25, 0.25):
        s.block(x - 0.02, x + 0.02, 0.22, 0.26, -0.2, 0.3, (0.24, 0.14, 0.08))
    part('sgabello', s, r, col)
    collider('col_sgabello', 0, 0.25, 0.05, 0.6, 0.5, 0.6, r, col)

    # la fufaica: il corpo di prima, con le cuciture della trapuntatura e il pelo al collo
    b = G(seed=5)
    cx, cy, cz, rx, ry, rz = BODY
    b.ball(cx, cy, cz, rx, ry, rz, COAT, seg=18, rings=11)
    for i in range(14):  # le cuciture della trapunta, in verticale, tranne davanti dove si chiude
        a = (i + 0.5) / 14 * 2 * math.pi
        if abs(math.sin(a / 2)) < 0.2:
            continue
        pts = [on_body(0.58 + j * 0.08, a, 0.006) for j in range(10)]
        for p0, p1 in zip(pts, pts[1:]):
            b.pipe(p0, p1, 0.006, COAT_D, seg=3)
    # la chiusura davanti coi bottoni
    pts = [on_body(0.55 + j * 0.05, 0, 0.015) for j in range(13)]
    for p0, p1 in zip(pts, pts[1:]):
        b.pipe(p0, p1, 0.012, COAT_D, seg=5)
    for y in (0.66, 0.8, 0.94, 1.08):
        p = on_body(y, 0.09, 0.03)
        b.cyl(0, 0, 0, 0.014, 0.022, BUTTON, seg=8, at=Matrix.Translation(p) @ Matrix.Rotation(math.pi, 4, 'X'))
    # le tasche con la patta
    for sx in (-1, 1):
        a = sx * 0.55
        p = on_body(0.76, a, 0.02)
        rot = Matrix.Translation(p) @ Matrix.Rotation(-a, 4, 'Y')
        b.box(-0.08, 0.08, -0.07, 0.03, -0.012, 0.012, COAT_D, at=rot)
        b.box(-0.085, 0.085, 0.02, 0.06, -0.016, 0.018, COAT, at=rot)
    # la maglia a righe che si vede nello scollo
    for i in range(9):
        y = 1.17 + i * 0.022
        w = 0.03 + i * 0.016
        z = on_body(y, 0, -0.01).z
        b.box(-w, w, y, y + 0.022, z - 0.02, z + 0.012, STRIPE_B if i % 2 else STRIPE_W)
    # il collo di pelo, attorno al collo e giù sui revers
    for i in range(22):
        a = i / 22 * 2 * math.pi
        if abs(math.sin(a / 2)) < 0.12:
            continue
        p = on_body(1.36, a, -0.05)
        b.ball(p.x, p.y + 0.02, p.z, 0.075, 0.06, 0.075, FUR, seg=8, rings=5, jitter=0.01)
    part('fufaica', b, r, col)

    # le maniche fino alle mani, che restano dov'erano, sul bancone
    a = G(seed=7)
    for sx in (-1, 1):
        sh = Vector((sx * 0.34, 1.24, -0.02))
        el = Vector((sx * 0.43, 1.0, -0.2))
        wr = Vector((sx * 0.31, 1.11, -0.37))
        a.ball(sh.x, sh.y, sh.z, 0.12, 0.12, 0.12, COAT, seg=12, rings=8)
        a.pipe(sh, el, 0.1, COAT, seg=12)
        a.ball(el.x, el.y, el.z, 0.1, 0.1, 0.1, COAT, seg=12, rings=8)
        a.pipe(el, wr, 0.09, COAT, seg=12)
        a.pipe(wr - (wr - el).normalized() * 0.03, wr + (wr - el).normalized() * 0.02, 0.095, COAT_D, seg=12)
        for t in (0.35, 0.65):  # la trapunta anche sulle maniche
            p = sh.lerp(el, t)
            d = (el - sh).normalized()
            a.pipe(p - d * 0.004, p + d * 0.004, 0.104, COAT_D, seg=12)
    part('maniche', a, r, col)

    # calzoni e scarponi: seduto, le ginocchia in avanti e i piedi a terra davanti allo sgabello
    g = G(seed=9)
    for sx in (-1, 1):
        hip = Vector((sx * 0.15, 0.6, -0.05))
        kn = Vector((sx * 0.17, 0.56, -0.34))
        an = Vector((sx * 0.18, 0.12, -0.36))
        g.pipe(hip, kn, 0.11, TROUSERS, seg=12)
        g.ball(kn.x, kn.y, kn.z, 0.105, 0.1, 0.1, TROUSERS, seg=12, rings=8)
        g.pipe(kn, an, 0.085, TROUSERS, seg=12)
        g.ball(an.x, 0.07, an.z - 0.12, 0.075, 0.065, 0.08, BOOT, seg=12, rings=6)
        g.block(an.x - 0.07, an.x + 0.07, 0.0, 0.07, an.z - 0.17, an.z + 0.06, BOOT)
        g.block(an.x - 0.075, an.x + 0.075, 0.0, 0.02, an.z - 0.18, an.z + 0.07, (0.06, 0.05, 0.04))
    part('calzoni', g, r, col)

    # la testa: identica a prima
    h = G(seed=11)
    h.ball(0, 1.58, -0.02, 0.24, 0.24, 0.24, SKIN, seg=20, rings=12, mottle=0.03)
    h.ball(0, 1.55, -0.26, 0.08, 0.07, 0.07, SKIN, seg=14, rings=8, mottle=0.03)
    h.gbox(0, 1.47, -0.24, 0.22, 0.05, 0.05, (0.12, 0.1, 0.09))  # baffi
    for sx in (-1, 1):
        h.ball(sx * 0.09, 1.65, -0.23, 0.05, 0.05, 0.05, EYE_WHITE, seg=12, rings=8, mottle=0.0)
        h.ball(sx * 0.09, 1.65, -0.27, 0.025, 0.025, 0.025, DARK, seg=10, rings=6, mottle=0.0)
        h.ball(sx * 0.3, 1.12, -0.45, 0.11, 0.09, 0.1, SKIN, seg=14, rings=8, mottle=0.03)  # mani
    part('testa', h, r, col)

    # la coppola: stessa misura di prima (0,48 × 0,5), ma tonda e floscia, con la visiera e il bottone
    c = G(seed=13)
    c.ball(0, 1.79, 0.0, 0.25, 0.07, 0.26, CAP, seg=20, rings=10)
    c.ball(0, 1.8, -0.06, 0.22, 0.06, 0.2, CAP, seg=16, rings=8)
    c.post(0, 1.73, 1.765, -0.01, 0.235, CAP_D, seg=20)  # la fascia
    c.box(-0.2, 0.2, 1.75, 1.775, -0.34, -0.2, CAP_D, rot=(-0.12, 0, 0))  # visiera
    c.ball(0, 1.86, -0.02, 0.025, 0.015, 0.025, CAP_D, seg=8, rings=4)
    for i in range(6):  # gli spicchi
        ang = i / 6 * 2 * math.pi
        p0 = Vector((0, 1.855, -0.02))
        p1 = Vector((math.sin(ang) * 0.24, 1.78, -0.02 - math.cos(ang) * 0.25))
        c.pipe(p0, p1, 0.004, CAP_D, seg=4)
    part('coppola', c, r, col)
    return r


# ---------------------------------------------------------------- tutto

ASSETS = {'zio-tolea': zio_tolea}


# ---------------------------------------------------------------- l'arredo fermo (davanti +x, come nel catalogo)

LWOOD = (0.62, 0.45, 0.28)
CHROME = (0.7, 0.7, 0.68)
WHITE = (0.88, 0.88, 0.84)
LINEN = (0.92, 0.9, 0.86)
RUST = (0.45, 0.3, 0.2)
RUST_D = (0.29, 0.19, 0.13)
CONCRETE = (0.56, 0.54, 0.5)
RED = (0.62, 0.14, 0.12)
CARDBOARD = (0.6, 0.45, 0.28)
TAPE = (0.75, 0.62, 0.36)
BULB = (1.0, 0.95, 0.75)
STEEL = (0.45, 0.46, 0.48)


def planks(p, x0, x1, y0, y1, z0, z1, n, cols, gap=0.006, jitter=0.003):
    """un piano fatto di assi lungo z, con le fessure"""
    for i in range(n):
        a = z0 + (z1 - z0) * i / n
        b = z0 + (z1 - z0) * (i + 1) / n - (gap if n > 1 else 0)
        p.block(x0, x1, y0, y1, a, b, cols[i % len(cols)], jitter=jitter)


def nails(p, x, y, z, c=(0.12, 0.11, 0.1)):
    p.ball(x, y, z, 0.007, 0.007, 0.007, c, seg=5, rings=3)


def carton(p, x, y, z, sx, sy, sz, c=CARDBOARD, rot=0.0):
    """scatola di cartone col nastro sopra (y = sotto)"""
    m = Matrix.Translation((x, y, z)) @ Matrix.Rotation(rot, 4, 'Y')
    p.box(-sx / 2, sx / 2, 0, sy, -sz / 2, sz / 2, c, at=m, jitter=0.004)
    p.box(-0.03, 0.03, sy, sy + 0.004, -sz / 2 - 0.003, sz / 2 + 0.003, TAPE, at=m)
    p.box(-sx / 2 - 0.003, sx / 2 + 0.003, sy - 0.05, sy - 0.046, -sz / 2 - 0.003, sz / 2 + 0.003, TAPE, at=m)


def banco_garage():
    r, col = root('banco-garage')
    p = G(seed=21)
    # il banco: quattro gambe di trave, il ripiano sotto con la roba, il piano spesso e tutto segnato
    for x in (-0.34, 0.34):
        for z in (-1.12, 1.12):
            p.block(x - 0.05, x + 0.05, 0, 0.93, z - 0.05, z + 0.05, DARK_WOOD, jitter=0.004)
        p.block(x - 0.035, x + 0.035, 0.18, 0.26, -1.12, 1.12, DARK_WOOD)
    planks(p, -0.38, 0.38, 0.26, 0.29, -1.15, 1.15, 5, [WOOD, DARK_WOOD, (0.45, 0.3, 0.18)])
    p.block(-0.38, 0.38, 0.84, 0.93, -1.17, 1.17, DARK_WOOD)
    p.block(-0.43, 0.43, 0.93, 0.99, -1.25, 1.25, (0.38, 0.24, 0.15), jitter=0.002)
    for i in range(14):  # tagli, bruciature e macchie d'olio sul piano
        x = -0.35 + (i * 0.37) % 0.7
        z = -1.15 + (i * 0.61) % 2.3
        p.gbox(x, 0.992, z, 0.04 + (i % 3) * 0.05, 0.004, 0.03 + (i % 4) * 0.04,
               [(0.24, 0.15, 0.1), (0.15, 0.12, 0.1), (0.46, 0.32, 0.2)][i % 3])
    # sul ripiano di sotto: una cassetta, un secchio, un pezzo di motore
    p.block(-0.3, 0.1, 0.29, 0.45, -1.0, -0.6, (0.33, 0.4, 0.3))
    p.post(0.2, 0.29, 0.53, -0.2, 0.12, (0.42, 0.43, 0.4), r1=0.14)
    p.post(0.2, 0.52, 0.535, -0.2, 0.125, (0.2, 0.18, 0.15))
    p.block(-0.2, 0.2, 0.29, 0.52, 0.4, 0.9, (0.3, 0.3, 0.29), jitter=0.01)
    for z in (0.5, 0.65, 0.8):
        p.post(0.0, 0.52, 0.6, z, 0.04, (0.25, 0.25, 0.24))
    # la morsa
    v = (0.24, 0.32, 0.42)
    p.block(0.12, 0.32, 0.99, 1.05, 0.78, 1.02, v)
    p.block(0.25, 0.33, 1.05, 1.2, 0.8, 1.0, v)
    p.block(0.12, 0.2, 1.05, 1.2, 0.8, 1.0, v)
    p.pipe((0.33, 1.1, 0.9), (0.5, 1.1, 0.9), 0.012, CHROME)
    p.pipe((0.5, 1.1, 0.83), (0.5, 1.1, 0.97), 0.01, CHROME)
    # la cassetta degli attrezzi rossa, aperta
    p.block(-0.28, 0.08, 0.99, 1.17, -1.05, -0.35, RED)
    p.block(-0.27, 0.07, 1.165, 1.18, -1.04, -0.36, (0.1, 0.08, 0.07))
    p.block(-0.3, -0.27, 1.17, 1.45, -1.05, -0.35, (0.5, 0.11, 0.1))
    p.pipe((-0.1, 1.17, -0.85), (-0.1, 1.24, -0.85), 0.008, CHROME)
    p.pipe((-0.1, 1.24, -0.85), (-0.1, 1.24, -0.55), 0.01, CHROME)
    p.pipe((-0.1, 1.24, -0.55), (-0.1, 1.17, -0.55), 0.008, CHROME)
    for i, c in enumerate([CHROME, (0.2, 0.3, 0.6), (0.75, 0.6, 0.2)]):
        p.gbox(-0.15 + i * 0.07, 1.19, -0.7 + i * 0.08, 0.025, 0.03, 0.2, c, rot=(0, 0.3 * i, 0))
    # la radio da campo militare
    p.block(-0.32, -0.08, 0.99, 1.25, -0.12, 0.33, (0.24, 0.29, 0.21))
    p.block(-0.08, -0.07, 1.02, 1.22, -0.09, 0.3, (0.17, 0.2, 0.15))
    for z, c in ((-0.03, (0.8, 0.78, 0.7)), (0.1, (0.15, 0.15, 0.15)), (0.22, (0.15, 0.15, 0.15))):
        p.pipe((-0.07, 1.15, z), (-0.05, 1.15, z), 0.018, c)
    p.pipe((-0.28, 1.25, 0.28), (-0.3, 1.75, 0.3), 0.004, (0.15, 0.15, 0.15))
    # il pannello forato, coi suoi attrezzi appesi e le sagome dipinte di quelli che mancano
    p.block(-0.48, -0.44, 1.3, 2.2, -1.2, 1.2, (0.52, 0.42, 0.29))
    for i in range(10):
        for j in range(4):
            p.gbox(-0.437, 1.38 + j * 0.24, -1.1 + i * 0.245, 0.004, 0.02, 0.02, (0.25, 0.2, 0.14))
    tools = [(-0.95, 'chiave'), (-0.7, 'chiave'), (-0.45, 'martello'), (-0.15, 'sega'), (0.25, 'pinza'),
             (0.5, 'cacciavite'), (0.62, 'cacciavite'), (0.74, 'cacciavite'), (1.0, 'chiave')]
    for n, (z, kind) in enumerate(tools):
        x = -0.44
        if kind == 'chiave':
            p.block(x, x + 0.015, 1.55, 1.85, z - 0.012, z + 0.012, CHROME)
            p.ball(x + 0.008, 1.87, z, 0.012, 0.025, 0.025, CHROME, seg=8, rings=4)
        elif kind == 'martello':
            p.block(x, x + 0.025, 1.5, 1.85, z - 0.015, z + 0.015, WOOD)
            p.block(x, x + 0.04, 1.85, 1.9, z - 0.07, z + 0.05, (0.3, 0.3, 0.32))
        elif kind == 'sega':
            p.block(x, x + 0.004, 1.55, 1.68, z - 0.25, z + 0.12, CHROME)
            p.block(x, x + 0.03, 1.55, 1.7, z + 0.12, z + 0.22, RED)
        elif kind == 'pinza':
            p.gbox(x + 0.01, 1.68, z - 0.02, 0.015, 0.3, 0.015, (0.7, 0.12, 0.1), rot=(0.12, 0, 0))
            p.gbox(x + 0.01, 1.68, z + 0.02, 0.015, 0.3, 0.015, (0.7, 0.12, 0.1), rot=(-0.12, 0, 0))
        else:
            c = [(0.85, 0.7, 0.1), RED, (0.1, 0.35, 0.6)][n % 3]
            p.block(x, x + 0.025, 1.7, 1.82, z - 0.015, z + 0.015, c)
            p.block(x + 0.006, x + 0.018, 1.55, 1.7, z - 0.004, z + 0.004, CHROME)
    for z in (-0.32, 0.75):  # le sagome vuote
        p.gbox(-0.437, 1.72, z, 0.004, 0.3, 0.06, (0.18, 0.16, 0.13))
    part('banco', p, r, col)
    l = G(seed=22)  # la lampada da officina
    l.pipe((-0.46, 2.15, 0.6), (-0.2, 2.25, 0.6), 0.012, (0.2, 0.2, 0.2))
    l.post(-0.2, 2.13, 2.25, 0.6, 0.09, (0.25, 0.32, 0.25), r1=0.03)
    part('lampada', l, r, col)
    b = G(seed=23)
    b.ball(-0.2, 2.12, 0.6, 0.035, 0.03, 0.035, BULB, seg=8, rings=5, mottle=0)
    part('luce_lampadina', b, r, col)
    collider('col_banco', 0, 0.47, 0, 0.8, 0.94, 2.4, r, col)
    anchor('punto_piano', 0, 0.99, 0, r, col)
    return r


def lavagna():
    r, col = root('lavagna')
    # la mappa la disegna il gioco sopra la lavagna (game/mapModel.ts): la faccia resta a x 0,06
    p = G(seed=31)
    p.block(-0.03, 0.03, 0.78, 2.42, -1.8, 1.8, DARK_WOOD)
    for y0, y1 in ((0.78, 0.86), (2.34, 2.42)):
        p.block(-0.03, 0.07, y0, y1, -1.82, 1.82, (0.36, 0.22, 0.13), jitter=0.003)
    for z in (-1.82, 1.74):
        p.block(-0.03, 0.07, 0.78, 2.42, z, z + 0.08, (0.36, 0.22, 0.13), jitter=0.003)
    p.block(0.0, 0.04, 0.89, 2.31, -1.71, 1.71, (0.14, 0.2, 0.16))
    # il portagessi coi gessi e il cancellino, e le gambe che la tengono su
    p.block(0.0, 0.14, 0.82, 0.85, -1.6, 1.6, (0.36, 0.22, 0.13))
    p.block(0.11, 0.14, 0.85, 0.88, -1.6, 1.6, (0.36, 0.22, 0.13))
    for z, c in ((-0.8, WHITE), (-0.7, (0.9, 0.85, 0.4)), (0.3, WHITE), (0.42, (0.85, 0.45, 0.45))):
        p.pipe((0.08, 0.865, z), (0.08, 0.865, z + 0.07), 0.008, c, seg=6)
    p.block(0.04, 0.12, 0.85, 0.9, 0.9, 1.1, (0.3, 0.22, 0.15))
    p.block(0.045, 0.115, 0.85, 0.87, 0.9, 1.1, (0.75, 0.74, 0.7))
    for z in (-1.6, 1.6):
        p.block(-0.05, 0.04, 0, 0.8, z - 0.04, z + 0.04, (0.3, 0.18, 0.11))
    # la lampada sopra, a braccio
    p.pipe((0.03, 2.38, 0), (0.42, 2.58, 0), 0.015, (0.2, 0.2, 0.2))
    p.post(0.44, 2.49, 2.6, 0, 0.17, (0.22, 0.3, 0.24), r1=0.05, seg=14)
    part('lavagna', p, r, col)
    g = G(seed=32)
    g.block(0.38, 0.5, 2.47, 2.5, -0.13, 0.13, BULB)
    part('luce_lampada', g, r, col)
    return r


def bancone_negozio():
    r, col = root('bancone-negozio')
    # davanti (+x) il cliente; dietro (-x) lo Zio Tolea. Una vecchia porta di casa coricata su assi, mattoni e
    # lamiere; a -z i ripiani aperti con la merce, a +z il fronte di assi inchiodate.
    p = G(seed=41)
    brick = (0.45, 0.24, 0.18)
    for z in (-1.05, 0, 1.05):
        for x in (-0.28, 0.26):
            p.block(x - 0.1, x + 0.1, 0, 0.1, z - 0.06, z + 0.06, brick, jitter=0.006)
    p.block(-0.36, 0.0, 0.1, 1.0, -1.16, 1.16, (0.27, 0.18, 0.12))
    p.block(0.0, 0.3, 0.1, 1.0, 0.02, 1.16, (0.27, 0.18, 0.12))
    for y in (0.1, 0.52):
        planks(p, 0, 0.33, y, y + 0.035, -1.16, 0.02, 3, [WOOD, (0.48, 0.32, 0.19)])
    p.block(0, 0.34, 0.1, 1.0, -1.18, -1.13, DARK_WOOD)
    # sotto: autoradio strappate coi fili, una batteria, una scatola; sopra: orologi, binocolo, cassette
    for i in range(3):
        z = -0.98 + i * 0.28
        p.block(0.06, 0.27, 0.135, 0.215, z - 0.11, z + 0.11, STEEL if i == 1 else BLACK)
        p.block(0.27, 0.275, 0.165, 0.195, z - 0.05, z + 0.05, (0.5, 0.62, 0.4))
        for d in (-0.085, 0.085):
            p.ball(0.275, 0.175, z + d, 0.014, 0.016, 0.016, CHROME, seg=6, rings=4)
        for j in range(3):
            p.pipe((0.06, 0.16, z - 0.05 + j * 0.05), (0.0, 0.12 + j * 0.01, z - 0.08 + j * 0.06), 0.004,
                   [(0.7, 0.15, 0.1), (0.15, 0.3, 0.6), (0.85, 0.75, 0.2)][j], seg=4)
    p.block(0.06, 0.27, 0.215, 0.29, -0.82, -0.6, (0.2, 0.16, 0.13))
    p.block(0.08, 0.26, 0.135, 0.32, -0.2, -0.04, (0.14, 0.2, 0.34))
    p.block(0.05, 0.28, 0.555, 0.575, -1.08, -0.62, (0.4, 0.1, 0.14))
    for i in range(4):
        z = -1.02 + i * 0.12
        p.gbox(0.17, 0.585, z, 0.19, 0.008, 0.022, WOOD if i % 2 else BLACK)
        p.post(0.17, 0.581, 0.595, z, 0.026, (0.78, 0.6, 0.22) if i % 2 else CHROME)
    tapes = [(0.75, 0.3, 0.2), (0.25, 0.4, 0.6), (0.85, 0.8, 0.7), (0.2, 0.2, 0.2), (0.6, 0.55, 0.2), (0.4, 0.6, 0.35)]
    for i, c in enumerate(tapes):
        p.block(0.1, 0.21, 0.555 + i * 0.02, 0.573 + i * 0.02, -0.5, -0.33, c)
    for d in (-0.04, 0.04):
        p.pipe((0.18, 0.63, -0.13 + d - 0.075), (0.18, 0.63, -0.13 + d + 0.075), 0.034, BLACK, seg=10)
    # il fronte: assi una diversa dall'altra, i chiodi, un pezzo di lamiera ondulata
    cols = [WOOD, (0.5, 0.36, 0.23), DARK_WOOD, (0.36, 0.42, 0.38), WOOD]
    for i, c in enumerate(cols):
        z = 0.03 + i * 0.23
        p.block(0.3, 0.335, 0.1 + (i * 0.37 % 1) * 0.05, 0.98, z, z + 0.215, c, jitter=0.004)
        for y in (0.2, 0.88):
            nails(p, 0.338, y, z + 0.11)
    for i in range(9):
        p.block(0.335, 0.35 if i % 2 else 0.36, 0.2, 0.66, 0.34 + i * 0.055, 0.395 + i * 0.055,
                (0.44 + (i % 3) * 0.03, 0.26, 0.15))
    # il piano: la porta coricata, con le specchiature, la vernice che se ne va, la serratura e i cardini
    door = (0.37, 0.4, 0.34)
    p.block(-0.43, 0.45, 1.0, 1.045, -1.25, 1.25, door)
    for z, sz in ((-0.62, 0.9), (0.6, 0.94)):
        p.block(-0.29, 0.31, 1.045, 1.05, z - sz / 2, z + sz / 2, (0.27, 0.29, 0.25))
        p.block(-0.265, 0.285, 1.045, 1.054, z - sz / 2 + 0.025, z + sz / 2 - 0.025, door)
    for i in range(13):
        x = -0.35 + (i * 0.53) % 0.75
        z = -1.15 + (i * 0.71) % 2.3
        p.gbox(x, 1.056, z, 0.05 + (i % 3) * 0.05, 0.004, 0.06 + (i % 4) * 0.05, (0.4, 0.28, 0.18))
    for z in (-0.9, 0.9):
        p.block(-0.45, -0.42, 1.0, 1.05, z - 0.06, z + 0.06, RUST)
    p.block(0.28, 0.36, 1.045, 1.052, 1.0, 1.2, RUST)
    p.ball(0.32, 1.075, 1.1, 0.035, 0.03, 0.035, (0.6, 0.48, 0.22), seg=8, rings=5)
    # la cassetta dei soldi, il pallottoliere, il telefono, la bilancia, il quaderno dei debiti, il posacenere,
    # due bottiglie
    p.block(-0.22, 0.06, 1.045, 1.15, 0.5, 0.86, (0.24, 0.3, 0.24))
    p.block(-0.23, 0.07, 1.15, 1.175, 0.49, 0.87, (0.2, 0.25, 0.2))
    p.gbox(0.066, 1.11, 0.68, 0.008, 0.04, 0.03, (0.65, 0.52, 0.24))
    for z in (-0.78, -0.42):
        p.block(-0.2, 0.0, 1.045, 1.075, z - 0.012, z + 0.012, WOOD)
    for row in range(3):
        x = -0.18 + row * 0.08
        p.pipe((x, 1.075, -0.78), (x, 1.075, -0.42), 0.004, STEEL, seg=4)
        for i in range(7):
            p.ball(x, 1.075, -0.75 + i * 0.033 + (0.08 if i > 3 else 0), 0.018, 0.018, 0.014, (0.6, 0.22, 0.14),
                   seg=7, rings=4)
    p.block(0.0, 0.2, 1.045, 1.1, -0.16, 0.06, BLACK)
    p.post(0.11, 1.1, 1.115, -0.05, 0.07, (0.75, 0.72, 0.62), seg=14)
    p.post(0.11, 1.106, 1.121, -0.05, 0.03, BLACK, seg=10)
    p.gbox(0.0, 1.135, -0.05, 0.05, 0.035, 0.26, BLACK)
    for z in (-0.15, 0.05):
        p.gbox(0.0, 1.115, z, 0.06, 0.05, 0.05, BLACK)
    p.pipe((0.0, 1.11, 0.06), (-0.1, 1.05, 0.2), 0.005, BLACK, seg=4)
    p.block(-0.1, 0.12, 1.045, 1.15, -1.14, -0.92, (0.72, 0.68, 0.55))
    p.post(0.01, 1.15, 1.165, -1.03, 0.13, STEEL, seg=14)
    p.gbox(0.125, 1.105, -1.03, 0.006, 0.06, 0.06, WHITE)
    p.gbox(-0.14, 1.053, 0.22, 0.2, 0.014, 0.28, (0.84, 0.8, 0.66), rot=(0, 0.25, 0))
    p.gbox(-0.14, 1.064, 0.2, 0.01, 0.01, 0.14, (0.15, 0.25, 0.5), rot=(0, 0.8, 0))
    p.post(0.3, 1.045, 1.065, 0.3, 0.06, (0.5, 0.42, 0.28), seg=12)
    for i in range(3):
        p.gbox(0.3 + (i - 1) * 0.02, 1.072, 0.3, 0.012, 0.012, 0.045, LINEN, rot=(0, i * 1.1, 0))
    p.post(-0.3, 1.045, 1.235, 1.04, 0.042, (0.16, 0.26, 0.14), seg=12)
    p.post(-0.3, 1.235, 1.315, 1.04, 0.016, (0.16, 0.26, 0.14), r1=0.012, seg=8)
    p.post(-0.33, 1.045, 1.115, 0.8, 0.028, (0.4, 0.08, 0.12), seg=10)  # in là: a +z dorme Persian
    part('bancone', p, r, col)
    collider('col_bancone', 0, 0.52, 0, 0.86, 1.04, 2.45, r, col)
    anchor('punto_piano', 0, 1.05, 0, r, col)
    return r


def merce():
    r, col = root('merce')
    # la merce dello Zio dietro di lui, contro il muro (che sta a +x): a sinistra le scatole per terra, a destra
    # la mensola. Si disegna col muro a -x e poi si specchia.
    p = G(seed=51)
    carton(p, 0, 0, -1.65, 0.42, 0.45, 0.5)
    carton(p, 0.02, 0.45, -1.62, 0.38, 0.35, 0.42, (0.55, 0.42, 0.28), rot=0.1)
    carton(p, 0, 0, -1.12, 0.4, 0.6, 0.5, (0.7, 0.68, 0.62))  # il televisore ancora nella scatola
    p.block(0.2, 0.205, 0.2, 0.45, -1.25, -1.0, (0.2, 0.3, 0.6))
    carton(p, 0.0, 0.6, -1.15, 0.36, 0.28, 0.4, (0.62, 0.48, 0.3), rot=-0.12)
    carton(p, 0, 0, -0.68, 0.36, 0.3, 0.32, (0.5, 0.38, 0.24))
    p.block(-0.15, 0.15, 0.3, 0.52, -0.82, -0.56, (0.35, 0.3, 0.22))  # una cassa di legno con le bottiglie
    p.block(-0.15, 0.15, 0.52, 0.54, -0.82, -0.56, (0.42, 0.34, 0.24))
    for z in (-0.78, -0.69, -0.6):
        p.post(0, 0.54, 0.76, z, 0.03, (0.2, 0.35, 0.22), r1=0.012, seg=8)
    # la mensola di assi su due staffe, con le scatole di scarpe, la radio, un samovar e una pila di dischi
    p.block(-0.2, 0.18, 1.2, 1.24, 0.5, 1.9, WOOD)
    for z in (0.6, 1.8):
        p.block(-0.2, -0.17, 1.0, 1.2, z - 0.02, z + 0.02, (0.25, 0.25, 0.26))
        p.pipe((-0.18, 1.02, z), (0.12, 1.2, z), 0.012, (0.25, 0.25, 0.26), seg=5)
    carton(p, 0, 1.24, 0.65, 0.3, 0.12, 0.2, (0.85, 0.82, 0.78))
    carton(p, 0, 1.36, 0.67, 0.28, 0.12, 0.2, (0.15, 0.15, 0.17))
    p.block(-0.1, 0.12, 1.24, 1.42, 0.85, 1.2, (0.5, 0.36, 0.2))
    p.block(0.12, 0.125, 1.27, 1.38, 0.88, 1.03, (0.8, 0.75, 0.6))
    p.pipe((0.12, 1.32, 1.12), (0.14, 1.32, 1.12), 0.025, (0.85, 0.85, 0.8))
    p.post(0, 1.24, 1.44, 1.45, 0.09, (0.75, 0.6, 0.25), r1=0.11, seg=14)
    p.post(0, 1.44, 1.52, 1.45, 0.06, (0.75, 0.6, 0.25), r1=0.03, seg=12)
    for i in range(5):
        p.post(0, 1.24 + i * 0.012, 1.25 + i * 0.012, 1.72, 0.15, (0.1, 0.1, 0.1), seg=16)
    p.post(0, 1.3, 1.301, 1.72, 0.05, (0.75, 0.25, 0.2), seg=12)
    part('merce', p, r, col, mirror_x=True)
    collider('col_scatole', 0, 0.45, -1.2, 0.42, 0.9, 1.2, r, col)
    return r


def scaffalatura():
    r, col = root('scaffalatura')
    p = G(seed=61)
    blue = (0.25, 0.34, 0.45)
    for z in (-1.28, 1.28):
        for x in (-0.2, 0.2):
            p.block(x - 0.02, x + 0.02, 0, 2.0, z - 0.02, z + 0.02, blue)
            for i in range(20):
                p.gbox(x + (0.021 if x > 0 else -0.021), 0.1 + i * 0.1, z, 0.002, 0.03, 0.012, (0.1, 0.1, 0.1))
        p.pipe((-0.2, 0.15, z), (0.2, 1.85, z), 0.006, blue, seg=4)
    stuff = [
        [(0.32, 0.22, 0.4, CARDBOARD), (0.3, 0.3, 0.35, (0.5, 0.36, 0.22)), ('gomma',), (0.3, 0.18, 0.5, (0.65, 0.5, 0.3))],
        [('latte',), (0.3, 0.25, 0.45, (0.55, 0.42, 0.28)), (0.3, 0.2, 0.3, (0.7, 0.2, 0.15)), ('latte',)],
        [(0.3, 0.3, 0.5, (0.6, 0.45, 0.28)), ('marmitta',), (0.32, 0.12, 0.42, (0.2, 0.3, 0.25))],
        [(0.3, 0.35, 0.45, CARDBOARD), (0.28, 0.3, 0.4, (0.5, 0.4, 0.3)), (0.3, 0.25, 0.4, (0.45, 0.35, 0.25))],
    ]
    for s in range(4):
        y = 0.3 + s * 0.5
        p.block(-0.225, 0.225, y - 0.02, y + 0.02, -1.3, 1.3, (0.42, 0.42, 0.4))
        p.block(0.2, 0.225, y - 0.05, y + 0.02, -1.3, 1.3, blue)
        z = -1.15
        for it in stuff[s]:
            if it[0] == 'gomma':
                p.pipe((0, y + 0.3, z + 0.02), (0, y + 0.3, z + 0.2), 0.28, (0.1, 0.1, 0.1), seg=14)
                p.pipe((0, y + 0.3, z + 0.015), (0, y + 0.3, z + 0.205), 0.14, (0.4, 0.4, 0.42), seg=12)
                z += 0.3
            elif it[0] == 'latte':
                for k in range(3):
                    p.post(0.05 - k * 0.08, y + 0.02, y + 0.23, z + 0.08 + k * 0.05, 0.065,
                           [(0.5, 0.36, 0.12), (0.2, 0.3, 0.36), (0.42, 0.16, 0.12)][k], seg=10)
                z += 0.3
            elif it[0] == 'marmitta':
                p.pipe((0, y + 0.12, z), (0, y + 0.12, z + 0.6), 0.09, RUST_D, seg=10)
                p.pipe((0, y + 0.12, z + 0.6), (0.05, y + 0.08, z + 0.8), 0.025, RUST_D, seg=6)
                z += 0.85
            else:
                sx, sy, sz, c = it
                carton(p, 0, y + 0.02, z + sz / 2, sx, sy, sz, c)
                z += sz + 0.08
    part('scaffale', p, r, col)
    collider('col_scaffale', 0, 1.0, 0, 0.45, 2.0, 2.6, r, col)
    return r


def tavolo_carte():
    r, col = root('tavolo-carte')
    p = G(seed=71)
    # un tavolino basso fatto con una cassa, coperto col panno verde: le carte, il mazzo, la bottiglia, due
    # bicchierini, il posacenere
    p.block(-0.45, 0.45, 0, 0.44, -0.3, 0.3, DARK_WOOD, jitter=0.004)
    for i in range(4):
        p.block(-0.452, 0.452, 0.04 + i * 0.1, 0.05 + i * 0.1, -0.302, 0.302, (0.24, 0.14, 0.08))
    p.block(-0.48, 0.48, 0.44, 0.47, -0.33, 0.33, (0.25, 0.38, 0.3))
    for s in (-1, 1):
        p.block(-0.48, 0.48, 0.32, 0.47, s * 0.33 - 0.004, s * 0.33 + 0.004, (0.25, 0.38, 0.3))
    for i in range(5):
        p.gbox(-0.2 + i * 0.1, 0.473, -0.05 + ((i * 0.37) % 1 - 0.5) * 0.3, 0.09, 0.004, 0.13, LINEN,
               rot=(0, i * 0.4, 0))
    p.block(-0.3, -0.2, 0.47, 0.5, 0.05, 0.2, (0.6, 0.18, 0.15))
    p.post(0.3, 0.47, 0.71, 0.1, 0.04, (0.2, 0.4, 0.25), seg=10)
    p.post(0.3, 0.71, 0.78, 0.1, 0.015, (0.2, 0.4, 0.25), seg=8)
    for z in (-0.15, 0.2):
        p.post(0.15, 0.47, 0.55, z, 0.025, (0.7, 0.75, 0.72), seg=8)
    p.post(-0.05, 0.47, 0.49, 0.22, 0.05, (0.55, 0.55, 0.5), seg=12)
    part('tavolo', p, r, col)
    collider('col_tavolo', 0, 0.25, 0, 0.9, 0.5, 0.6, r, col)
    return r


def calendario():
    r, col = root('calendario')
    # sul muro (davanti +x): il calendario del 1996 con la foto di una macchina, il gagliardetto sopra
    p = G(seed=81)
    p.block(0, 0.01, 1.4, 2.0, -0.225, 0.225, (0.85, 0.82, 0.75))
    p.block(0.01, 0.014, 1.68, 1.95, -0.2, 0.2, (0.45, 0.65, 0.8))
    p.block(0.014, 0.017, 1.72, 1.79, -0.12, 0.12, (0.75, 0.25, 0.2))
    for c in (-0.08, 0.08):
        p.gbox(0.016, 1.72, c, 0.004, 0.04, 0.04, (0.1, 0.1, 0.1))
    for i in range(5):
        for j in range(7):
            p.gbox(0.012, 1.6 - i * 0.04, -0.15 + j * 0.05, 0.003, 0.02, 0.03,
                   (0.75, 0.2, 0.18) if j == 6 else (0.25, 0.25, 0.25))
    p.ball(0.01, 2.02, 0, 0.012, 0.012, 0.012, (0.2, 0.2, 0.2), seg=5, rings=3)
    part('piatto_calendario', p, r, col)
    g = G(seed=82)
    g.pipe((0.02, 2.1, -0.18), (0.02, 2.1, 0.18), 0.006, (0.8, 0.65, 0.25), seg=6)
    for i in range(6):
        w = 0.17 * (1 - i / 6)
        g.block(0.01, 0.016, 2.06 - i * 0.04, 2.1 - i * 0.04, -w, w, (0.15, 0.3, 0.6) if i % 2 else (0.85, 0.8, 0.2))
    part('gagliardetto', g, r, col)
    return r


def armadio_garage():
    r, col = root('armadio-garage')
    W = (0.5, 0.34, 0.2)
    D = (0.3, 0.2, 0.12)
    p = G(seed=91)
    # la cassa: zoccolo, cielo con la cornice, schiena, fianchi, divisorio (davanti = +x, aperto)
    p.block(-0.3, 0.3, 0, 0.08, -0.75, 0.75, D)
    p.block(-0.32, 0.32, 2.0, 2.08, -0.78, 0.78, W)
    p.block(-0.33, 0.33, 2.08, 2.11, -0.8, 0.8, D)
    p.block(-0.3, -0.27, 0.08, 2.0, -0.75, 0.75, D)
    p.block(-0.3, 0.3, 0.08, 2.0, -0.75, -0.72, W)
    p.block(-0.3, 0.3, 0.08, 2.0, 0.72, 0.75, W)
    p.block(-0.3, 0.28, 0.08, 2.0, -0.02, 0.02, W)
    # l'anta sinistra chiusa, con lo specchio un po' ossidato, l'adesivo e la maniglia
    p.block(0.28, 0.31, 0.1, 1.98, -0.73, -0.02, W)
    for y in (0.1, 1.94):
        p.block(0.31, 0.318, y, y + 0.04, -0.73, -0.02, D)
    p.block(0.31, 0.32, 1.75, 1.84, -0.28, -0.14, (0.85, 0.2, 0.15))
    p.ball(0.33, 1.05, -0.06, 0.02, 0.05, 0.02, CHROME, seg=8, rings=5)
    # l'anta destra aperta, coi cardini fuori
    p.block(0.3, 1.0, 0.1, 1.98, 0.73, 0.76, W)
    p.block(0.3, 1.0, 0.1, 1.98, 0.76, 0.765, D)
    p.ball(0.98, 1.05, 0.72, 0.02, 0.05, 0.02, CHROME, seg=8, rings=5)
    for y in (0.3, 1.75):
        p.block(0.28, 0.33, y, y + 0.08, 0.74, 0.78, (0.4, 0.4, 0.42))
    # dentro: il bastone, le giacche sulle grucce, i cappelli sul ripiano, le scarpe sotto
    p.pipe((0, 1.8, 0.03), (0, 1.8, 0.72), 0.015, CHROME)
    coats = [(0.85, 0.85, 0.82), (0.1, 0.1, 0.12), (0.35, 0.15, 0.45), (0.3, 0.55, 0.75), (0.45, 0.65, 0.15)]
    for i, c in enumerate(coats):
        z = 0.1 + i * 0.12
        p.pipe((0, 1.8, z), (0, 1.74, z), 0.006, CHROME, seg=4)
        p.pipe((0, 1.74, z), (-0.18, 1.7, z), 0.008, WOOD, seg=4)
        p.pipe((0, 1.74, z), (0.18, 1.7, z), 0.008, WOOD, seg=4)
        p.ball(0, 1.45, z, 0.2, 0.3, 0.045, c, seg=12, rings=8)
        p.ball(-0.15, 1.36, z + 0.015, 0.06, 0.3, 0.035, c, seg=8, rings=5)
        p.ball(0.15, 1.36, z + 0.015, 0.06, 0.3, 0.035, c, seg=8, rings=5)
        p.gbox(0.17, 1.4, z, 0.012, 0.4, 0.012, (0.92, 0.92, 0.88))
    p.block(-0.27, 0.28, 1.88, 1.9, 0.02, 0.73, D)
    p.ball(0, 1.96, 0.2, 0.13, 0.07, 0.13, (0.35, 0.25, 0.17), seg=10, rings=6, jitter=0.01)
    p.ball(0.02, 1.93, 0.5, 0.12, 0.04, 0.12, (0.42, 0.36, 0.28), seg=12, rings=6)
    p.gbox(0.1, 1.915, 0.5, 0.09, 0.012, 0.2, (0.36, 0.3, 0.22))
    for i, c in enumerate([(0.86, 0.84, 0.78), (0.12, 0.11, 0.1), (0.7, 0.15, 0.12)]):
        z = 0.15 + i * 0.2
        p.ball(0.05, 0.13, z - 0.04, 0.12, 0.05, 0.05, c, seg=10, rings=6)
        p.ball(0.05, 0.13, z + 0.04, 0.12, 0.05, 0.05, c, seg=10, rings=6)
        p.block(-0.07, 0.17, 0.08, 0.1, z - 0.09, z + 0.09, (0.6, 0.6, 0.6) if i == 1 else (0.1, 0.1, 0.1))
    # dall'altra parte: i ripiani con le maglie piegate a pile
    shirts = [(0.6, 0.55, 0.45), (0.3, 0.3, 0.55), (0.7, 0.3, 0.25), (0.85, 0.85, 0.82), (0.25, 0.45, 0.3)]
    for k, y in enumerate((0.5, 1.0, 1.5)):
        p.block(-0.27, 0.28, y, y + 0.02, -0.73, -0.02, D)
        for j in range(2):
            for h in range(3):
                c = shirts[(k * 2 + j + h) % len(shirts)]
                z = -0.55 + j * 0.33
                p.block(-0.18, 0.2, y + 0.02 + h * 0.05, y + 0.07 + h * 0.05, z - 0.13 + h * 0.01, z + 0.13, c,
                        jitter=0.004)
    # sopra: la valigia di cartone con le cinghie
    p.block(-0.24, 0.2, 2.11, 2.33, -0.28, 0.47, (0.5, 0.38, 0.22))
    for z in (-0.1, 0.3):
        p.block(-0.245, 0.205, 2.105, 2.335, z - 0.025, z + 0.025, (0.3, 0.2, 0.12))
    p.block(0.2, 0.22, 2.2, 2.24, 0.0, 0.2, (0.3, 0.2, 0.12))
    part('armadio', p, r, col)
    s = G(seed=92)
    s.block(0.312, 0.318, 0.65, 1.85, -0.63, -0.13, (0.55, 0.62, 0.66))
    part('luce_specchio', s, r, col)
    collider('col_armadio', 0, 1.04, 0, 0.6, 2.08, 1.54, r, col)
    return r


def carrello_attrezzi():
    r, col = root('carrello-attrezzi')
    p = G(seed=101)
    p.block(-0.22, 0.22, 0.12, 0.82, -0.34, 0.34, RED)
    for x in (-0.16, 0.16):
        for z in (-0.28, 0.28):
            p.pipe((x, 0.06, z - 0.02), (x, 0.06, z + 0.02), 0.055, BLACK, seg=12)
            p.block(x - 0.03, x + 0.03, 0.06, 0.12, z - 0.03, z + 0.03, (0.4, 0.4, 0.4))
    for i in range(4):
        p.block(0.22, 0.232, 0.17 + i * 0.16, 0.31 + i * 0.16, -0.31, 0.31, (0.5, 0.1, 0.09))
        p.pipe((0.245, 0.27 + i * 0.16, -0.2), (0.245, 0.27 + i * 0.16, 0.2), 0.009, CHROME, seg=6)
    # il cassetto in alto socchiuso, con le chiavi dentro
    p.block(0.232, 0.36, 0.66, 0.67, -0.31, 0.31, (0.5, 0.1, 0.09))
    for j in range(6):
        p.gbox(0.3, 0.68, -0.25 + j * 0.1, 0.1, 0.01, 0.02, CHROME, rot=(0, 0.2, 0))
    p.block(-0.22, 0.22, 0.82, 0.84, -0.34, 0.34, BLACK)
    for z in (-0.34, 0.34):
        p.block(-0.22, 0.22, 0.84, 0.87, z - 0.005, z + 0.005, RED)
    p.pipe((-0.26, 0.86, -0.28), (-0.26, 0.86, 0.28), 0.014, CHROME)
    for z in (-0.28, 0.28):
        p.pipe((-0.22, 0.75, z), (-0.26, 0.86, z), 0.012, CHROME, seg=6)
    p.gbox(0.02, 0.855, -0.12, 0.05, 0.025, 0.3, CHROME, rot=(0, 0.5, 0))
    p.gbox(-0.06, 0.855, 0.12, 0.035, 0.025, 0.24, STEEL, rot=(0, -0.8, 0))
    p.post(-0.1, 0.84, 0.97, 0.26, 0.045, (0.2, 0.4, 0.6), seg=10)
    p.post(-0.1, 0.97, 1.0, 0.26, 0.02, WHITE, seg=8)
    p.ball(0.1, 0.86, 0.15, 0.07, 0.02, 0.06, (0.75, 0.72, 0.65), seg=8, rings=4, jitter=0.01)
    part('carrello', p, r, col)
    collider('col_carrello', 0, 0.45, 0, 0.44, 0.9, 0.68, r, col)
    return r


def compressore():
    r, col = root('compressore')
    B = (0.16, 0.3, 0.42)
    p = G(seed=111)
    p.pipe((0, 0.36, -0.37), (0, 0.36, 0.37), 0.2, B, seg=18)
    for z in (-0.37, 0.37):
        p.ball(0, 0.36, z, 0.2, 0.2, 0.07, B, seg=18, rings=6)
    for z in (-0.28, 0.28):
        p.block(-0.17, 0.17, 0, 0.2, z - 0.03, z + 0.03, STEEL)
        for x in (-0.15, 0.15):
            p.pipe((x, 0.04, z - 0.025), (x, 0.04, z + 0.025), 0.04, BLACK, seg=10)
    # il motore sopra con le alette, il volano, il manometro, il pressostato rosso, il rubinetto
    p.block(-0.12, 0.12, 0.54, 0.78, -0.26, 0.0, (0.28, 0.28, 0.28))
    for i in range(5):
        p.block(-0.13, 0.13, 0.56 + i * 0.045, 0.575 + i * 0.045, -0.27, -0.24, (0.35, 0.35, 0.35))
    p.block(-0.08, 0.08, 0.54, 0.74, 0.02, 0.24, (0.2, 0.2, 0.2))
    p.pipe((0, 0.68, 0.24), (0, 0.68, 0.29), 0.12, STEEL, seg=16)
    p.pipe((0.12, 0.72, -0.13), (0.15, 0.72, -0.13), 0.04, BLACK, seg=12)
    p.pipe((0.15, 0.72, -0.13), (0.152, 0.72, -0.13), 0.034, WHITE, seg=12)
    p.block(0.1, 0.14, 0.5, 0.6, 0.1, 0.2, (0.6, 0.12, 0.1))
    p.pipe((-0.15, 0.55, 0.3), (-0.15, 0.4, 0.35), 0.015, CHROME, seg=6)
    # il tubo arrotolato e la pistola da verniciare appoggiata sopra
    for k in range(3):
        y = 0.08 + k * 0.035
        pts = [Vector((0.3 + math.cos(a / 14 * 2 * math.pi) * 0.13, y, 0.1 + math.sin(a / 14 * 2 * math.pi) * 0.13))
               for a in range(15)]
        for p0, p1 in zip(pts, pts[1:]):
            p.pipe(p0, p1, 0.015, (0.75, 0.2, 0.12), seg=6)
    p.pipe((0.3, 0.15, -0.03), (0.15, 0.4, -0.2), 0.015, (0.75, 0.2, 0.12), seg=6)
    p.gbox(0.0, 0.8, -0.14, 0.16, 0.035, 0.04, CHROME)
    p.gbox(0.05, 0.84, -0.14, 0.05, 0.07, 0.05, (0.7, 0.14, 0.12))
    p.post(-0.04, 0.82, 0.9, -0.14, 0.035, (0.85, 0.85, 0.8), seg=10)
    part('compressore', p, r, col)
    collider('col_compressore', 0, 0.4, 0, 0.42, 0.8, 0.9, r, col)
    return r


def cavi_parete():
    r, col = root('cavi-parete')
    p = G(seed=121)
    for z, y in ((-0.7, 1.75), (0.5, 1.9)):
        p.block(0, 0.08, y - 0.14, y + 0.14, z - 0.11, z + 0.11, (0.5, 0.51, 0.48), jitter=0.003)
        p.block(0.08, 0.086, y + 0.02, y + 0.09, z - 0.06, z + 0.06, (0.85, 0.7, 0.2))
        p.block(0.081, 0.088, y + 0.035, y + 0.075, z - 0.012, z + 0.012, (0.1, 0.1, 0.1))
        for d in (-0.08, 0.08):
            p.post(0.085, y - 0.1, y - 0.07, z + d, 0.01, (0.4, 0.4, 0.4), seg=6)
        p.block(0, 0.02, y + 0.14, 2.56, z - 0.012, z + 0.012, BLACK)
        for yy in (y + 0.4, y + 0.6):
            p.block(0, 0.028, yy, yy + 0.015, z - 0.02, z + 0.02, (0.6, 0.6, 0.6))
    p.block(0, 0.02, 2.3, 2.33, -0.9, 0.9, BLACK)
    p.block(0, 0.02, 1.8, 1.82, -0.6, 0.4, BLACK)
    # un cavo che pende, con la presa volante e il nastro isolante
    pts = [Vector((0.03, 1.61, -0.7)), Vector((0.06, 1.3, -0.62)), Vector((0.05, 1.05, -0.45)), Vector((0.04, 1.2, -0.3))]
    for p0, p1 in zip(pts, pts[1:]):
        p.pipe(p0, p1, 0.008, BLACK, seg=5)
    p.block(0.0, 0.08, 1.15, 1.25, -0.34, -0.26, WHITE)
    p.pipe((0.04, 1.33, -0.62), (0.045, 1.37, -0.635), 0.011, (0.2, 0.3, 0.6), seg=6)
    part('cavi', p, r, col)
    return r


def mucchio_rottami():
    r, col = root('mucchio-rottami')
    p = G(seed=131)
    R = (0.4, 0.24, 0.15)
    # contro il muro (a -x), largo un metro: il cartone per terra, il cerchione, la marmitta, le latte d'olio,
    # una batteria, lo straccio
    p.gbox(-0.14, 0.01, 0, 0.5, 0.02, 0.95, (0.45, 0.34, 0.22), rot=(0, 0.08, 0))
    rim = Matrix.Translation((-0.2, 0.24, -0.26)) @ Matrix.Rotation(1.25, 4, 'Z')
    for k in range(16):
        a0 = k / 16 * 2 * math.pi
        a1 = (k + 1) / 16 * 2 * math.pi
        p0 = rim @ Vector((math.cos(a0) * 0.2, 0, math.sin(a0) * 0.2))
        p1 = rim @ Vector((math.cos(a1) * 0.2, 0, math.sin(a1) * 0.2))
        p.pipe(p0, p1, 0.025, R, seg=6)
    for k in range(5):
        a = k / 5 * 2 * math.pi
        p.pipe(rim @ Vector((math.cos(a) * 0.04, 0, math.sin(a) * 0.04)),
               rim @ Vector((math.cos(a) * 0.18, 0, math.sin(a) * 0.18)), 0.012, R, seg=4)
    p.pipe(rim @ Vector((0, -0.05, 0)), rim @ Vector((0, 0.05, 0)), 0.06, (0.22, 0.15, 0.12), seg=12)
    p.pipe((-0.02, 0.1, -0.13), (0.03, 0.1, 0.37), 0.07, (0.35, 0.27, 0.22), seg=12)
    p.pipe((0.03, 0.1, 0.37), (0.06, 0.08, 0.62), 0.022, R, seg=6)
    for i, c in enumerate([(0.5, 0.36, 0.12), (0.2, 0.3, 0.36), (0.42, 0.16, 0.12)]):
        x, z = -0.24 + (i % 2) * 0.05, 0.12 + i * 0.15
        p.post(x, 0.02, 0.21, z, 0.062, c, seg=12)
        p.post(x, 0.21, 0.225, z, 0.055, (0.14, 0.12, 0.11), seg=12)
        p.post(x + 0.03, 0.225, 0.25, z, 0.012, (0.14, 0.12, 0.11), seg=6)
        p.block(x + 0.06, x + 0.064, 0.1, 0.18, z - 0.03, z + 0.03, (0.85, 0.8, 0.6))
    p.block(-0.05, 0.15, 0.02, 0.2, -0.45, -0.2, (0.12, 0.12, 0.13))
    for z in (-0.4, -0.25):
        p.post(0.05, 0.2, 0.23, z, 0.015, (0.6, 0.5, 0.3) if z < -0.3 else (0.5, 0.5, 0.5), seg=6)
    p.ball(0.1, 0.05, -0.1, 0.12, 0.035, 0.1, (0.34, 0.36, 0.4), seg=10, rings=5, jitter=0.012)
    part('rottami', p, r, col)
    collider('col_rottami', -0.12, 0.22, 0, 0.4, 0.44, 0.95, r, col)
    return r


ASSETS.update({
    'banco-garage': banco_garage, 'lavagna': lavagna, 'bancone-negozio': bancone_negozio, 'merce': merce,
    'scaffalatura': scaffalatura, 'tavolo-carte': tavolo_carte, 'calendario': calendario,
    'armadio-garage': armadio_garage, 'carrello-attrezzi': carrello_attrezzi, 'compressore': compressore,
    'cavi-parete': cavi_parete, 'mucchio-rottami': mucchio_rottami,
})


# ---------------------------------------------------------------- i pezzi che si muovono o si accendono
# Li muovono garage/carLift.ts, shutter.ts, ceilingLights.ts: stesse etichette (pezzo_<nome>) e stessi perni.

LIFT_HX, LIFT_HZ, LIFT_DECK, LIFT_BAR = 1.05, 2.2, 0.1, 2.4
DOOR_H, DOOR_HALF = 2.3, 1.6


def group(name, x, y, z, parent, col):
    """un pezzo_<nome>: un vuoto col perno, i pezzi dentro"""
    return anchor(name, x, y, z, parent, col)


def rust_c(i):
    t = 0.8 + ((i * 0.618) % 1) * 0.35
    return (0.29 * t, 0.185 * t, 0.13 * t)


def ponte_auto():
    r, col = root('ponte-auto')
    HL, D = LIFT_HZ, LIFT_DECK
    # la pedana (sale): due corsie di lamiera bugnata saldata a pezzi, coi bordi a L, i ferma ruote di trave e le
    # due assi davanti per salire
    piano = group('pezzo_piano', 0, 0, 0, r, col)
    p = G(seed=141)
    n = 0
    for s in (-1, 1):
        for i in range(4):
            a = -HL + i * HL / 2
            p.block(a + 0.004, a + HL / 2 - 0.004, D - 0.03, D, s * 0.46, s * 0.96, rust_c(n), jitter=0.002)
            n += 1
            for k in range(7):  # la bugnatura
                for j in range(5):
                    x = a + 0.08 + k * 0.15
                    z = s * (0.52 + j * 0.1)
                    p.gbox(x, D + 0.002, z, 0.06, 0.004, 0.015, (0.36, 0.24, 0.17), rot=(0, 0.6 * (1 if (k + j) % 2 else -1), 0))
            p.block(a + HL / 2 - 0.012, a + HL / 2 + 0.012, D, D + 0.006, s * 0.46, s * 0.96, (0.22, 0.15, 0.11))
        for z in (0.46, 0.96):
            p.block(-HL, HL, 0.01, D + 0.025, s * z - 0.018, s * z + 0.018, rust_c(n + 3))
            for k in range(12):
                nails(p, -HL + 0.15 + k * 0.36, D + 0.026, s * z, (0.2, 0.14, 0.1))
        for i in range(5):  # dove passano le ruote la lamiera è lucida
            p.gbox(-HL + 0.5 + i * 0.8, D + 0.004, s * 0.71, 0.45, 0.004, 0.16, (0.38, 0.35, 0.32))
        for i in range(4):  # la vernice rossa di una volta sul fianco
            p.gbox(-1.7 + i * 1.05, 0.07, s * 0.982, 0.2, 0.05, 0.004, (0.45, 0.17, 0.13))
        p.block(-HL, -HL + 0.12, D, D + 0.1, s * 0.48, s * 0.94, WOOD, jitter=0.004)
        p.block(-HL, -HL + 0.12, D + 0.1, D + 0.104, s * 0.48, s * 0.94, (0.35, 0.22, 0.13))
        for z, c in ((0.59, WOOD), (0.83, DARK_WOOD)):
            p.gbox(HL + 0.24, D / 2 - 0.006, s * z, 0.52, 0.03, 0.22, c, rot=(0, 0, -0.19))
    for i, x in enumerate((-HL + 0.06, -0.75, 0.75, HL - 0.06)):
        p.block(x - 0.05, x + 0.05, 0.015, 0.07, -0.46, 0.46, rust_c(i + 11))
    p.block(-0.105, 0.105, 0.005, 0.02, -0.4, 0.4, rust_c(17))
    part('pedana', p, piano, col)
    # le forbici (girano attorno al perno in mezzo, alto 4,5 cm)
    for tag, z in (('forbice-a', 0.78), ('forbice-b', 0.7)):
        g = group('pezzo_' + tag, 0, 0.045, 0, r, col)
        f = G(seed=151 if tag[-1] == 'a' else 152)
        for s in (-1, 1):
            f.gbox(0, 0.045, s * z, LIFT_BAR, 0.065, 0.05, rust_c(int(z * 10) + s))
            for x in (-0.9, 0.9):
                f.gbox(x, 0.045, s * z, 0.2, 0.07, 0.056, rust_c(int(z * 10) + 2))
            for x in (-LIFT_BAR / 2 + 0.05, LIFT_BAR / 2 - 0.05):  # i rulli in punta
                f.pipe((x, 0.045, s * z - 0.035), (x, 0.045, s * z + 0.035), 0.035, (0.2, 0.2, 0.2), seg=10)
        f.pipe((0, 0.045, -z), (0, 0.045, z), 0.028, rust_c(5), seg=10)
        part(tag, f, g, col)
    # per terra, fermo: le guide dove scorrono i rulli
    b = G(seed=153)
    for s in (-1, 1):
        for z in (0.78, 0.7):
            b.block(-LIFT_BAR / 2 - 0.1, -LIFT_BAR / 2 + 0.3, 0.0, 0.012, s * z - 0.05, s * z + 0.05, (0.25, 0.2, 0.17))
    part('guide', b, r, col)
    return r


def comando_ponte():
    r, col = root('comando-ponte')
    p = G(seed=161)
    p.block(-0.13, 0.13, 0, 0.05, -0.13, 0.13, CONCRETE, jitter=0.006)
    p.post(0, 0.05, 0.95, 0, 0.035, (0.38, 0.23, 0.15))
    p.post(0.005, 0.4, 0.5, 0, 0.038, (0.5, 0.28, 0.14))
    for x, z in ((-0.08, -0.08), (0.08, 0.08), (-0.08, 0.08), (0.08, -0.08)):
        p.post(x, 0.05, 0.065, z, 0.012, (0.3, 0.3, 0.3), seg=6)
    # la scatola di lamiera grigia, legata col nastro; i due pulsanti, la spia, l'etichetta scritta a mano
    p.block(-0.06, 0.07, 0.94, 1.18, -0.09, 0.09, (0.36, 0.35, 0.3), jitter=0.003)
    p.block(0.07, 0.076, 0.95, 1.0, 0.0, 0.06, RUST)
    for y, c in ((1.12, (0.2, 0.45, 0.22)), (1.04, (0.6, 0.12, 0.1))):
        p.pipe((0.07, y, 0), (0.09, y, 0), 0.028, (0.15, 0.15, 0.15), seg=10)
        p.ball(0.09, y, 0, 0.012, 0.022, 0.022, c, seg=8, rings=5)
    p.block(0.07, 0.074, 1.14, 1.17, -0.075, -0.035, (0.85, 0.82, 0.7))
    p.block(-0.065, 0.074, 0.985, 1.005, -0.095, 0.095, (0.14, 0.14, 0.15))
    pts = [Vector((-0.05, 0.94, 0.05)), Vector((-0.06, 0.5, 0.06)), Vector((-0.05, 0.05, 0.07)), Vector((-0.2, 0.01, 0.2))]
    for a, b in zip(pts, pts[1:]):
        p.pipe(a, b, 0.008, BLACK, seg=5)
    part('colonnina', p, r, col)
    collider('col_colonnina', 0, 0.6, 0, 0.16, 1.2, 0.24, r, col)
    return r


def serranda_garage():
    r, col = root('serranda-garage')
    H, W = DOOR_H, DOOR_HALF * 2
    p = G(seed=171)
    # le doghe ondulate, la barra in fondo con la maniglia e il lucchetto, la ruggine e un numero a spruzzo
    n = 14
    for i in range(n):
        y0 = i * H / n
        y1 = (i + 1) * H / n
        c = (0.43, 0.44, 0.42) if i % 2 else (0.38, 0.39, 0.38)
        p.block(-0.025, 0.025, y0, y1 + 0.002, -W / 2, W / 2, c)
        p.pipe((0.025, y0 + 0.5 * (y1 - y0), -W / 2), (0.025, y0 + 0.5 * (y1 - y0), W / 2), 0.018, c, seg=6)
    p.block(-0.045, 0.045, 0, 0.07, -W / 2, W / 2, (0.2, 0.2, 0.2))
    p.pipe((0.06, 0.18, -0.15), (0.06, 0.18, 0.15), 0.014, CHROME, seg=6)
    for z in (-0.15, 0.15):
        p.pipe((0.03, 0.18, z), (0.06, 0.18, z), 0.012, CHROME, seg=6)
    p.block(0.045, 0.06, 0.03, 0.12, 1.1, 1.2, (0.3, 0.3, 0.3))
    p.post(0.075, 0.02, 0.09, 1.15, 0.025, (0.7, 0.6, 0.25), seg=10)
    for (y, z, sy, sz) in ((0.75, 0.3, 0.2, 0.5), (1.5, -0.8, 0.3, 0.16), (0.3, -1.3, 0.18, 0.35), (2.0, 1.1, 0.15, 0.3)):
        p.block(0.045, 0.05, y - sy / 2, y + sy / 2, z - sz / 2, z + sz / 2, RUST)
    for y0, y1, z0, z1 in ((1.0, 1.6, -0.35, -0.29), (1.0, 1.6, -0.18, -0.12), (1.27, 1.33, -0.3, -0.13),
                           (1.0, 1.6, 0.0, 0.06), (1.54, 1.6, 0.06, 0.2), (1.27, 1.33, 0.06, 0.18),
                           (1.0, 1.06, 0.06, 0.2), (1.06, 1.3, 0.16, 0.2)):  # «13» col bianco a spruzzo
        p.block(0.045, 0.052, y0, y1, z0, z1, (0.8, 0.8, 0.76))
    part('serranda', p, r, col)
    return r


def pulsantiera():
    r, col = root('pulsantiera')
    p = G(seed=181)
    # origine sul muro, al centro; davanti +x
    p.block(0, 0.05, -0.1, 0.1, -0.07, 0.07, (0.82, 0.62, 0.12))
    p.block(0.05, 0.054, -0.09, 0.09, -0.06, 0.06, (0.2, 0.2, 0.2))
    for y, c in ((0.045, (0.15, 0.5, 0.2)), (-0.04, (0.7, 0.12, 0.1))):
        p.pipe((0.05, y, 0), (0.065, y, 0), 0.03, (0.15, 0.15, 0.15), seg=10)
        p.ball(0.065, y, 0, 0.014, 0.024, 0.024, c, seg=8, rings=5)
    for x, y in ((0.052, 0.085), (0.052, -0.085)):
        for z in (-0.055, 0.055):
            p.ball(x, y, z, 0.006, 0.006, 0.006, CHROME, seg=5, rings=3)
    p.block(0, 0.025, 0.1, 0.5, -0.014, 0.014, (0.55, 0.55, 0.55))
    part('pulsantiera', p, r, col)
    return r


def interruttore():
    r, col = root('interruttore')
    p = G(seed=191)
    p.block(0, 0.03, -0.06, 0.06, -0.05, 0.05, (0.2, 0.17, 0.15))
    p.pipe((0.03, 0.0, 0), (0.04, 0.0, 0), 0.025, (0.28, 0.24, 0.2), seg=10)
    p.gbox(0.06, 0.015, 0, 0.045, 0.02, 0.018, LINEN, rot=(0, 0, 0.5))
    p.block(0, 0.015, 0.06, 1.1, -0.01, 0.01, BLACK)
    for y in (0.3, 0.7):
        p.block(0, 0.022, y, y + 0.012, -0.018, 0.018, (0.6, 0.6, 0.6))
    part('interruttore', p, r, col)
    return r


def neon():
    r, col = root('neon')
    # origine al soffitto, lunga z; si accende 'acceso' o 'spento'
    p = G(seed=201)
    p.block(-0.09, 0.09, -0.06, 0, -0.75, 0.75, WHITE)
    p.block(-0.095, 0.095, -0.07, -0.06, -0.76, 0.76, (0.75, 0.75, 0.72))
    for z in (-0.7, 0.7):
        p.gbox(0, -0.09, z, 0.06, 0.07, 0.03, (0.45, 0.45, 0.42))
    for z in (-0.5, 0.1, 0.45):  # moscerini morti e polvere
        p.gbox(0.05, -0.071, z, 0.04, 0.002, 0.05, (0.35, 0.33, 0.28))
    part('plafoniera', p, r, col)
    on = group('pezzo_acceso', 0, 0, 0, r, col)
    a = G(seed=202)
    a.pipe((0, -0.1, -0.68), (0, -0.1, 0.68), 0.022, (0.95, 1, 0.94), seg=10)
    part('luce_tubo', a, on, col)
    off = group('pezzo_spento', 0, 0, 0, r, col)
    b = G(seed=203)
    b.pipe((0, -0.1, -0.68), (0, -0.1, 0.68), 0.022, (0.55, 0.57, 0.55), seg=10)
    for z in (-0.66, 0.66):
        b.pipe((0, -0.1, z - 0.02), (0, -0.1, z + 0.02), 0.023, (0.25, 0.24, 0.22), seg=10)
    part('tubo', b, off, col)
    return r


def lampadina_filo():
    r, col = root('lampadina-filo')
    p = G(seed=211)
    p.post(0, 0.05, 0.17, 0, 0.006, BLACK, seg=6)
    p.post(0, 0.03, 0.08, 0, 0.028, (0.12, 0.1, 0.08), r1=0.022, seg=12)
    p.post(0, 0.02, 0.035, 0, 0.032, (0.55, 0.5, 0.35), seg=12)
    part('portalampada', p, r, col)
    on = group('pezzo_acceso', 0, 0, 0, r, col)
    a = G(seed=212)
    a.ball(0, -0.02, 0, 0.05, 0.065, 0.05, BULB, seg=12, rings=8, mottle=0)
    part('luce_bulbo', a, on, col)
    off = group('pezzo_spento', 0, 0, 0, r, col)
    b = G(seed=213)
    b.ball(0, -0.02, 0, 0.05, 0.065, 0.05, (0.5, 0.48, 0.42), seg=12, rings=8)
    part('bulbo', b, off, col)
    return r


ASSETS.update({
    'ponte-auto': ponte_auto, 'comando-ponte': comando_ponte, 'serranda-garage': serranda_garage,
    'pulsantiera': pulsantiera, 'interruttore': interruttore, 'neon': neon, 'lampadina-filo': lampadina_filo,
})


# ---------------------------------------------------------------- lo sporco, i manifesti, le ragnatele
# Lo sporco è a pezzi: una chiazza, una colatura, una macchia di muffa, un mozzicone… Il catalogo li sparge col seme di
# ogni posto (k.include con la scala), come prima; qui c'è solo la forma di ognuno.


def blot(p, cx, cy, n, r, c, seed, thick=0.004, y=0.0):
    """una macchia per terra coi bordi frastagliati, raggio r, fatta di gocce schiacciate"""
    rnd = __import__('random').Random(seed)
    for i in range(n):
        a = rnd.uniform(0, 2 * math.pi)
        d = r * rnd.random() ** 0.7
        s = r * (0.15 + 0.4 * (1 - d / r) + rnd.random() * 0.12)
        p.ball(cx + math.cos(a) * d, y + i * 0.00002, cy + math.sin(a) * d * 0.85, s, thick, s * (0.7 + rnd.random() * 0.5),
               c, seg=10, rings=3, mottle=0.04)


def sporco_chiazza(variant):
    r, col = root('sporco-chiazza-' + variant)
    p = G(seed=301)
    # raggio 1: il catalogo la rimpicciolisce; appoggiata a y 0, spessa pochi millimetri
    if variant == 'olio':
        blot(p, 0, 0, 14, 1.0, (0.2, 0.18, 0.155), 1)
        blot(p, 0.1, -0.05, 9, 0.55, (0.12, 0.11, 0.1), 2, y=0.002)
        p.ball(0.25, 0.004, 0.2, 0.12, 0.002, 0.08, (0.26, 0.24, 0.3), seg=10, rings=3, mottle=0)  # il riflesso
    else:
        blot(p, 0, 0, 16, 1.0, (0.305, 0.275, 0.235), 3)
        blot(p, -0.2, 0.15, 8, 0.5, (0.27, 0.245, 0.21), 4, y=0.002)
        for i in range(6):  # le impronte di scarpe nella terra
            a = i * 1.1
            p.gbox(math.cos(a) * 0.5, 0.004, math.sin(a) * 0.45, 0.28, 0.002, 0.11, (0.25, 0.22, 0.19), rot=(0, a, 0))
    part('piatto_chiazza', p, r, col)
    return r


def sporco_gomma():
    r, col = root('sporco-gomma')
    # un pezzo di strisciata di gomme: 0,4 × 0,14, coi tasselli del battistrada
    p = G(seed=311)
    p.block(-0.2, 0.2, 0, 0.003, -0.07, 0.07, (0.27, 0.245, 0.215))
    for i in range(9):
        x = -0.18 + i * 0.045
        for s in (-1, 1):
            p.gbox(x, 0.004, s * 0.035, 0.022, 0.002, 0.045, (0.21, 0.19, 0.17), rot=(0, s * 0.35, 0))
    part('piatto_gomma', p, r, col)
    return r


def cartaccia(variant):
    r, col = root('cartaccia-' + variant)
    p = G(seed=321)
    if variant == 'mozzicone':
        p.pipe((-0.022, 0.006, 0), (0.008, 0.006, 0), 0.006, LINEN, seg=6)
        p.pipe((0.008, 0.006, 0), (0.023, 0.006, 0), 0.0065, (0.75, 0.5, 0.28), seg=6)
        p.ball(-0.023, 0.006, 0, 0.003, 0.005, 0.005, (0.2, 0.18, 0.16), seg=5, rings=3)
        part('mozzicone', p, r, col)
    elif variant == 'giornale':
        # un foglio di giornale, un po' accartocciato agli angoli, coi titoli e le colonne
        p.block(-0.15, 0.15, 0, 0.004, -0.21, 0.21, (0.62, 0.59, 0.5))
        p.gbox(0.12, 0.01, 0.18, 0.08, 0.004, 0.08, (0.6, 0.57, 0.48), rot=(0.3, 0, 0.25))
        p.block(-0.12, 0.12, 0.004, 0.006, -0.19, -0.13, (0.2, 0.2, 0.2))
        p.block(-0.11, 0.0, 0.004, 0.006, -0.1, 0.02, (0.4, 0.38, 0.34))
        for j in range(3):
            for i in range(9):
                p.block(-0.12 + j * 0.085, -0.05 + j * 0.085, 0.004, 0.005, 0.04 + i * 0.017, 0.048 + i * 0.017,
                        (0.34, 0.33, 0.3))
        part('piatto_giornale', p, r, col)
    elif variant == 'palla':
        rnd = __import__('random').Random(5)
        for i in range(7):
            p.ball(rnd.uniform(-0.015, 0.015), 0.032 + rnd.uniform(-0.01, 0.01), rnd.uniform(-0.015, 0.015),
                   0.022, 0.02, 0.022, (0.72, 0.68, 0.57), seg=6, rings=4, jitter=0.004)
        part('palla', p, r, col)
    else:  # bottiglia rotolata per terra, lungo x
        g = (0.16, 0.26, 0.14)
        p.pipe((-0.1, 0.036, 0), (0.04, 0.036, 0), 0.036, g, seg=12)
        p.pipe((0.04, 0.036, 0), (0.08, 0.036, 0), 0.036, g, seg=12)
        p.pipe((0.08, 0.036, 0), (0.12, 0.036, 0), 0.014, g, seg=8)
        p.pipe((-0.05, 0.036, 0), (0.02, 0.036, 0), 0.0372, (0.75, 0.68, 0.45), seg=12)
        part('bottiglia', p, r, col)
    return r


def sporco_colatura():
    r, col = root('sporco-colatura')
    # una colatura di ruggine sul muro (davanti +x): lunga 1, dall'origine in giù; il catalogo la scala
    p = G(seed=331)
    pts = [(0, 0.0, 0.0), (0, -0.2, 0.004), (0, -0.45, -0.003), (0, -0.7, 0.003), (0, -0.92, 0.0)]
    w = [0.035, 0.03, 0.022, 0.016, 0.012]
    for (a, b), wa in zip(zip(pts, pts[1:]), w):
        p.gbox(0.002, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, 0.003, abs(b[1] - a[1]) + 0.02, wa, (0.38, 0.3, 0.2))
    p.ball(0.003, -0.95, 0.0, 0.002, 0.035, 0.018, (0.33, 0.25, 0.16), seg=8, rings=4)
    p.gbox(0.0025, -0.15, 0.0, 0.003, 0.3, 0.012, (0.3, 0.22, 0.14))
    part('piatto_colatura', p, r, col)
    return r


def sporco_macchia(variant):
    r, col = root('sporco-macchia-' + variant)
    # una macchia sul muro (davanti +x), raggio 1 nel piano del muro
    p = G(seed=341)
    rnd = __import__('random').Random(7 if variant == 'muffa' else 8)
    cols = ([(0.24, 0.22, 0.18), (0.2, 0.24, 0.17), (0.17, 0.19, 0.14)] if variant == 'muffa'
            else [(0.49, 0.445, 0.36), (0.45, 0.41, 0.33)])
    for i in range(12):
        a = rnd.uniform(0, 2 * math.pi)
        d = rnd.random() ** 0.7
        s = 0.2 + 0.4 * (1 - d) + rnd.random() * 0.15
        p.ball(0.002 + i * 0.0002, math.sin(a) * d * 0.8, math.cos(a) * d, 0.002, s * 0.8, s, cols[i % len(cols)],
               seg=10, rings=4, mottle=0.04)
    if variant == 'muffa':  # i puntini neri
        for i in range(14):
            p.ball(0.005, rnd.uniform(-0.6, 0.6), rnd.uniform(-0.8, 0.8), 0.001, 0.04, 0.04, (0.08, 0.09, 0.07),
                   seg=6, rings=3)
    part('piatto_macchia', p, r, col)
    return r


def ragnatela():
    r, col = root('ragnatela')
    # nell'angolo in alto: origine nell'angolo, si allarga verso +x e +z e scende; i raggi, le spire, la polvere
    # rimasta attaccata e un ragno
    p = G(seed=351)
    c = (0.62, 0.61, 0.56)
    R = 0.44

    def at(a, d):
        return Vector((math.cos(a) * d, -0.02 - d * 0.42, math.sin(a) * d))

    for i in range(6):
        a = 0.06 + i / 5 * (math.pi / 2 - 0.12)
        p.pipe(at(a, 0.0), at(a, R), 0.0018, c, seg=3)
    for d in (0.08, 0.15, 0.22, 0.29, 0.36):
        for i in range(5):
            a0 = 0.06 + i / 5 * (math.pi / 2 - 0.12)
            a1 = 0.06 + (i + 1) / 5 * (math.pi / 2 - 0.12)
            m = at((a0 + a1) / 2, d * 0.93)
            p.pipe(at(a0, d), m, 0.0014, c, seg=3)
            p.pipe(m, at(a1, d), 0.0014, c, seg=3)
    for i in range(4):  # pezzi di ragnatela vecchia che pendono
        a = 0.3 + i * 0.35
        top = at(a, 0.2 + i * 0.05)
        p.pipe(top, top + Vector((0, -0.12 - i * 0.03, 0)), 0.002, c, seg=3)
        p.ball(top.x, top.y - 0.14 - i * 0.03, top.z, 0.012, 0.02, 0.012, (0.5, 0.49, 0.45), seg=6, rings=4)
    s = at(0.7, 0.18)
    p.ball(s.x, s.y, s.z, 0.012, 0.01, 0.014, (0.08, 0.07, 0.06), seg=8, rings=4)
    for k in range(4):
        for sd in (-1, 1):
            p.pipe(s, s + Vector((0.02 * sd, -0.006, -0.012 + k * 0.008)), 0.0015, (0.08, 0.07, 0.06), seg=3)
    part('ragnatela', p, r, col)
    return r


def intonaco_scrostato():
    r, col = root('intonaco-scrostato')
    # l'intonaco caduto (davanti +x): sotto i mattoni a corsi sfalsati con la malta, il bordo rotto in rilievo e i
    # pezzi per terra
    p = G(seed=361)
    rnd = __import__('random').Random(9)
    y0 = 1.4
    rows = 6
    edge = []
    for rr in range(rows):
        w = 0.55 - abs(rr - 2.5) * 0.14 + rnd.random() * 0.12
        edge.append(w)
        y = y0 + rr * 0.085
        p.block(0.001, 0.004, y - 0.005, y + 0.085, -w - 0.03, w + 0.03, (0.6, 0.57, 0.5))  # la malta
        z = -w + (rr % 2) * 0.1
        while z < w:
            t = 0.85 + rnd.random() * 0.3
            z1 = min(z + 0.21, w)
            if z1 - z > 0.05:
                p.block(0.004, 0.014, y, y + 0.072, z, z1, (0.5 * t, 0.24 * t, 0.17 * t), jitter=0.002)
            z += 0.23
    for rr, w in enumerate(edge):  # il bordo dell'intonaco rotto, più chiaro e in rilievo
        y = y0 + rr * 0.085
        for s in (-1, 1):
            p.block(0.0, 0.02, y - 0.01, y + 0.095, s * (w + 0.03) - 0.025, s * (w + 0.03) + 0.025,
                    (0.66, 0.63, 0.55), jitter=0.004)
    p.block(0.0, 0.02, y0 - 0.03, y0 - 0.005, -0.5, 0.5, (0.66, 0.63, 0.55), jitter=0.004)
    p.block(0.0, 0.02, y0 + rows * 0.085, y0 + rows * 0.085 + 0.025, -0.45, 0.45, (0.66, 0.63, 0.55), jitter=0.004)
    for i in range(7):  # i calcinacci per terra
        p.ball(0.06 + rnd.random() * 0.15, 0.012, rnd.uniform(-0.4, 0.4), 0.03, 0.012, 0.025,
               (0.62, 0.6, 0.52) if i % 3 else (0.48, 0.25, 0.18), seg=6, rings=3, jitter=0.006)
    part('intonaco', p, r, col)
    return r


def manifesto(variant):
    r, col = root('manifesto-garage-' + variant)
    # davanti +x, centro a 1,65; disegni nostri a campiture, niente scritte. La carta ingiallita con gli angoli
    # arricciati, i pezzi di nastro, una piega
    Y = 1.65
    PAPER = (0.86, 0.81, 0.66)
    RED = (0.7, 0.16, 0.12)
    DK = (0.14, 0.13, 0.16)
    p = G(seed=371)

    def at(y, z, h, w, c, n, rot=0.0):
        p.gbox(0.004 + n * 0.0025, Y + y, z, 0.0025, h, w, c, rot=(rot, 0, 0))

    def disc(y, z, rad, c, n):
        p.pipe((0.0025 + n * 0.0025, Y + y, z), (0.005 + n * 0.0025, Y + y, z), rad, c, seg=16)

    at(0, 0, 0.8, 0.58, PAPER, 0)
    p.gbox(0.02, Y + 0.38, 0.27, 0.004, 0.06, 0.06, (0.75, 0.7, 0.56), rot=(0.7, 0.5, 0))  # angolo arricciato
    if variant == 'macchina':  # una berlina al tramonto
        at(0.06, 0, 0.6, 0.5, (0.9, 0.6, 0.2), 1)
        disc(0.16, 0.06, 0.15, (0.96, 0.85, 0.5), 2)
        at(-0.07, 0, 0.09, 0.42, RED, 3)
        at(0.01, 0.01, 0.09, 0.22, RED, 3)
        at(0.01, 0.01, 0.06, 0.17, (0.7, 0.8, 0.82), 4)
        for z in (-0.13, 0.13):
            disc(-0.12, z, 0.045, DK, 4)
            disc(-0.12, z, 0.02, (0.7, 0.7, 0.68), 5)
        at(-0.31, 0, 0.05, 0.4, RED, 1)
    elif variant == 'sole':
        at(0.04, 0, 0.66, 0.5, RED, 1)
        for i in range(8):
            at(0.06, 0, 0.46, 0.035, (0.92, 0.72, 0.2), 2, i * math.pi / 8)
        disc(0.06, 0, 0.12, (0.95, 0.82, 0.35), 3)
        at(-0.26, 0, 0.08, 0.5, (0.45, 0.1, 0.08), 2)
    elif variant == 'mare':
        at(0.14, 0, 0.44, 0.5, (0.55, 0.75, 0.82), 1)
        at(-0.2, 0, 0.26, 0.5, (0.14, 0.34, 0.5), 1)
        disc(0.2, -0.12, 0.07, (0.96, 0.88, 0.6), 2)
        at(0.04, 0.06, 0.22, 0.02, DK, 3)
        at(0.06, 0.0, 0.16, 0.1, (0.88, 0.88, 0.84), 2)
        at(-0.08, 0.05, 0.05, 0.22, RED, 3)
        for i in range(3):
            at(-0.15 - i * 0.04, -0.1 + i * 0.1, 0.012, 0.08, (0.6, 0.78, 0.85), 2)
    else:  # due lottatori di trânta presi per la cintura
        at(0.04, 0, 0.66, 0.5, (0.3, 0.42, 0.3), 1)
        for s in (-1, 1):
            disc(0.2, s * 0.1, 0.05, (0.85, 0.62, 0.46), 3)
            at(0.05, s * 0.1, 0.22, 0.11, RED if s < 0 else (0.88, 0.88, 0.84), 2, s * 0.35)
            at(-0.15, s * 0.14, 0.2, 0.06, DK, 2, -s * 0.15)
            at(0.08, 0, 0.04, 0.2, (0.85, 0.62, 0.46), 3, s * 0.3)
        at(-0.03, 0, 0.03, 0.24, (0.85, 0.75, 0.3), 4)
    at(0.0, 0.08, 0.8, 0.004, (0.74, 0.69, 0.55), 6)  # la piega
    for y in (-0.38, 0.38):
        for z in (-0.27, 0.27):
            at(y, z, 0.05, 0.09, (0.78, 0.72, 0.5), 7, 0.7 * (1 if y * z > 0 else -1))
    part('piatto_manifesto', p, r, col)
    return r


# ---------------------------------------------------------------- Persian, il gatto dello Zio Tolea
# Un persiano bianco accucciato sul bancone, a pagnotta: muso schiacciato, occhi color rame, orecchie piccole, il collo
# di pelo, la coda gonfia girata sul fianco. Davanti +x. La testa e la coda si muovono (garage/persian.ts).

FUR_W = (0.93, 0.92, 0.88)
FUR_S = (0.84, 0.82, 0.78)


def fluff(p, x, y, z, rx, ry, rz, n, seed, c=FUR_W):
    rnd = __import__('random').Random(seed)
    p.ball(x, y, z, rx, ry, rz, c, seg=22, rings=12, mottle=0.03)
    for i in range(n):  # ciuffi, appena fuori dalla pelliccia
        a = rnd.uniform(0, 2 * math.pi)
        b = rnd.uniform(-1.2, 1.2)
        px = x + math.cos(a) * math.cos(b) * rx * 0.78
        py = y + math.sin(b) * ry * 0.78
        pz = z + math.sin(a) * math.cos(b) * rz * 0.78
        if py < 0.01:
            continue
        s = min(rx, ry, rz) * rnd.uniform(0.3, 0.45)
        p.ball(px, py, pz, s * 1.2, s * 0.8, s * 1.2, FUR_S if i % 4 == 0 else c, seg=12, rings=6, mottle=0.03)


def gatto_persiano():
    r, col = root('gatto-persiano')
    b = G(seed=401)
    fluff(b, -0.02, 0.085, 0, 0.17, 0.085, 0.12, 8, 1)  # il corpo
    fluff(b, 0.11, 0.1, 0, 0.08, 0.075, 0.1, 9, 2)  # il petto, col collare di pelo
    for s in (-1, 1):  # le zampe davanti, raccolte sotto il petto
        b.ball(0.17, 0.022, s * 0.045, 0.04, 0.022, 0.03, FUR_W, seg=10, rings=6)
        for k in (-1, 0, 1):
            b.ball(0.205, 0.016, s * 0.045 + k * 0.012, 0.007, 0.006, 0.006, (0.85, 0.72, 0.72), seg=5, rings=3)
    part('corpo', b, r, col)

    head = anchor('pezzo_testa', 0.13, 0.15, 0, r, col)  # il perno al collo
    h = G(seed=402)
    fluff(h, 0.18, 0.18, 0, 0.075, 0.068, 0.082, 6, 3)
    for s in (-1, 1):  # le guance gonfie
        h.ball(0.225, 0.16, s * 0.04, 0.035, 0.032, 0.04, FUR_W, seg=10, rings=6)
        # gli occhi grandi e tondi, color rame, con la pupilla
        h.ball(0.243, 0.188, s * 0.033, 0.006, 0.019, 0.019, (0.85, 0.5, 0.18), seg=12, rings=6, mottle=0)
        h.ball(0.249, 0.188, s * 0.033, 0.002, 0.016, 0.007, (0.05, 0.04, 0.04), seg=8, rings=4, mottle=0)
        h.ball(0.25, 0.195, s * 0.028, 0.001, 0.004, 0.004, (1, 1, 1), seg=5, rings=3, mottle=0)
        # le orecchie piccole, basse e lontane, rosa dentro
        ear = Matrix.Translation((0.17, 0.24, s * 0.055)) @ Matrix.Rotation(s * 0.5, 4, 'X')
        h.cyl(0, 0, 0, 0.035, 0.022, FUR_W, r1=0.002, seg=8, at=ear @ Matrix.Rotation(-math.pi / 2, 4, 'X'))
        h.cyl(0.006, 0, 0, 0.03, 0.014, (0.9, 0.68, 0.68), r1=0.002, seg=8,
              at=ear @ Matrix.Rotation(-math.pi / 2, 4, 'X'))
        for k in range(3):  # i baffi
            h.pipe((0.245, 0.158, s * 0.02), (0.235, 0.15 + k * 0.012, s * 0.09), 0.0008, (0.98, 0.98, 0.96), seg=3)
    h.ball(0.252, 0.168, 0, 0.006, 0.006, 0.009, (0.85, 0.55, 0.58), seg=8, rings=4, mottle=0)  # il naso
    h.ball(0.247, 0.152, 0, 0.004, 0.003, 0.012, (0.75, 0.6, 0.6), seg=6, rings=3, mottle=0)  # la bocca
    part('testa', h, head, col)

    tail = anchor('pezzo_coda', -0.17, 0.05, 0.06, r, col)  # il perno all'attacco
    t = G(seed=403)
    pts = [(-0.17, 0.05, 0.06), (-0.14, 0.04, 0.13), (-0.06, 0.035, 0.155), (0.03, 0.033, 0.15), (0.1, 0.03, 0.13)]
    for i, (a, bb) in enumerate(zip(pts, pts[1:])):
        for k in range(3):
            q = Vector(a).lerp(Vector(bb), k / 3)
            rr = 0.042 - i * 0.004
            t.ball(q.x, q.y, q.z, rr, rr * 0.85, rr, FUR_W if (i + k) % 3 else FUR_S, seg=10, rings=6, mottle=0.03)
    part('coda', t, tail, col)
    return r


ASSETS.update({
    'sporco-chiazza': None, 'sporco-gomma': sporco_gomma, 'cartaccia': None, 'sporco-colatura': sporco_colatura,
    'sporco-macchia': None, 'ragnatela': ragnatela, 'intonaco-scrostato': intonaco_scrostato,
    'manifesto-garage': None, 'gatto-persiano': gatto_persiano,
})
def scaffale_stash(variant):
    """la stash: uno, due o tre piani (il garage piccolo, medio, grande), tre posti per piano. Davanti +x, lungo z. Le
    misure dei piani sono anche in client/src/world/garage/depot.ts"""
    r, col = root('scaffale-stash-' + variant)
    n = int(variant)
    p = G(seed=640 + n)
    HX, HZ, TOP, STEP = 0.34, 1.4, 0.16, 0.9
    iron = (0.3, 0.27, 0.23)
    plank = [(0.5, 0.36, 0.22), (0.43, 0.31, 0.2), (0.55, 0.41, 0.26), (0.38, 0.28, 0.19)]
    if n == 1:
        # nel box: due bancali accostati sui mattoni, e un telone sporco piegato in un angolo
        for z in (-1.25, -0.42, 0.42, 1.25):
            for x in (-0.22, 0.22):
                p.gbox(x, 0.05, z, 0.13, 0.1, 0.24, (0.5, 0.25, 0.18), jitter=0.006)
            p.gbox(0, 0.115, z, HX * 2 - 0.02, 0.03, 0.1, plank[3], jitter=0.004)
    else:
        # ferri ad angolo saldati a mano, con le croci dietro
        H = TOP + STEP * (n - 1) + 0.5
        for z in (-HZ + 0.03, HZ - 0.03):
            for x in (-HX + 0.03, HX - 0.03):
                p.gbox(x, H / 2, z, 0.045, H, 0.045, iron, jitter=0.003)
                p.gbox(x, 0.008, z, 0.11, 0.016, 0.11, RUST_D)
        p.pipe((-HX + 0.01, 0.2, -HZ + 0.05), (-HX + 0.01, H - 0.1, HZ - 0.05), 0.011, RUST_D, seg=5)
        p.pipe((-HX + 0.01, H - 0.1, -HZ + 0.05), (-HX + 0.01, 0.2, HZ - 0.05), 0.011, RUST_D, seg=5)
    for s in range(n):
        y = TOP + STEP * s
        if n > 1:
            for x in (-HX + 0.03, HX - 0.03):
                p.gbox(x, y - 0.05, 0, 0.04, 0.05, HZ * 2 - 0.08, iron)
        # tre assi lunghe, di legno diverso, storte
        for k in range(3):
            w = HX * 2 / 3
            x = -HX + w * (k + 0.5)
            off = ((k * 7 + s * 3) % 5 - 2) * 0.008
            p.gbox(x, y - 0.0125, off, w - 0.012, 0.025, HZ * 2 - 0.05, plank[(k + s) % 4], jitter=0.004)
            for z in (-1.25, 1.25):
                nails(p, x, y + 0.002, z)
        # i posti, segnati col gesso
        for z in (-0.47, 0.47):
            p.gbox(0, y + 0.002, z, HX * 1.7, 0.003, 0.02, (0.78, 0.77, 0.7))
        collider('col_piano%d' % s, 0, y - 0.03, 0, HX * 2, 0.06, HZ * 2, r, col)
    part('scaffale', p, r, col)
    return r


VARIANTS = {
    'scaffale-stash': (scaffale_stash, ['1', '2', '3']),
    'sporco-chiazza': (sporco_chiazza, ['terra', 'olio']),
    'cartaccia': (cartaccia, ['mozzicone', 'giornale', 'palla', 'bottiglia']),
    'sporco-macchia': (sporco_macchia, ['muffa', 'umido']),
    'manifesto-garage': (manifesto, ['macchina', 'sole', 'mare', 'lotta']),
}


def clear():
    for o in list(bpy.data.objects):
        bpy.data.objects.remove(o)
    for c in list(bpy.data.collections):
        bpy.data.collections.remove(c)
    for m in list(bpy.data.meshes):
        bpy.data.meshes.remove(m)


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
    lo = Vector((1e9,) * 3)
    hi = -lo
    for o in r.children_recursive:
        if o.type == 'MESH' and not o.name.startswith('col_'):
            for v in o.data.vertices:
                p = o.matrix_world @ v.co
                lo = Vector(map(min, lo, p))
                hi = Vector(map(max, hi, p))
    print('MODELLO', r.name, os.path.getsize(path), fk.tris(), 'triangoli; misure (gioco x, y, z):',
          round(hi.x - lo.x, 3), round(hi.z - lo.z, 3), round(hi.y - lo.y, 3))


def photo(r, folder, view=(-0.7, 0.9, 0.6), tag=''):
    sc = bpy.context.scene
    sc.render.engine = 'BLENDER_WORKBENCH'
    sc.display.shading.light = 'STUDIO'
    sc.display.shading.color_type = 'VERTEX'
    sc.render.resolution_x = sc.render.resolution_y = 500
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam'))
    sc.collection.objects.link(cam)
    sc.camera = cam
    cam.data.type = 'ORTHO'
    for o in r.children_recursive:
        o.hide_render = o.name.startswith('col_')
    pts = [o.matrix_world @ v.co for o in r.children_recursive
           if o.type == 'MESH' and not o.name.startswith('col_') for v in o.data.vertices]
    lo = Vector(map(min, *pts))
    hi = Vector(map(max, *pts))
    c = (lo + hi) / 2
    cam.data.ortho_scale = max(hi - lo) * 1.3
    d = Vector(view).normalized()
    cam.location = c + d * 6
    cam.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler()
    sc.render.filepath = os.path.join(folder, r.name + tag + '.png')
    bpy.ops.render.render(write_still=True)
    bpy.data.objects.remove(cam)


if __name__ == '__main__':
    argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    foto = None
    if '--foto' in argv:
        i = argv.index('--foto')
        foto = argv[i + 1]
        del argv[i:i + 2]
    base = os.path.abspath(argv.pop(0)) if argv and not argv[0] in ASSETS else os.path.join(HERE, '..')
    ids = argv or list(ASSETS)
    for aid in ids:
        makers = ([lambda v=v: VARIANTS[aid][0](v) for v in VARIANTS[aid][1]] if aid in VARIANTS
                  else [ASSETS[aid]])
        for make in makers:
            clear()
            r = make()
            bpy.context.view_layer.update()
            export(r, os.path.join(base, aid))
            if foto:
                photo(r, foto)
                photo(r, foto, (-0.25, 1, 0.15), '-davanti')
                photo(r, foto, (1, 0.35, 0.3), '-x')
            fk.lay_out()
            bpy.ops.wm.save_as_mainfile(filepath=os.path.join(base, aid, r.name + '.blend'), compress=True)
