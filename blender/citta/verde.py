# Il verde e la roba per terra della città principale (Phil, 22 dicembre; gli alberi dei prati il 23): siepe e cespuglio rifatti, il pioppo del viale
# e il noce, le erbacce e i fiori di campo di fine estate, le foglie secche, le cartacce, i tombini.
# Coordinate del gioco (x avanti, y su, z), davanti +x, origine a terra. Si lancia: verde.run(cartella blender/, [id...]).
import math, random, builtins
import sputnik as S
from mathutils import Vector, noise
fk = builtins.fk
gbox, gcyl, gcol = S.gbox, S.gcyl, S.gcol
TAU = 2 * math.pi

BARK = (0.34, 0.26, 0.18)
BARK_G = (0.46, 0.43, 0.37)
LIME = (0.86, 0.85, 0.8)
LEAF = (0.27, 0.38, 0.15)
LEAF_D = (0.2, 0.29, 0.12)
DRY = (0.6, 0.47, 0.2)
STRAW = (0.68, 0.6, 0.36)
STEM = (0.36, 0.42, 0.2)
PAPER = (0.82, 0.8, 0.73)
IRON = (0.2, 0.19, 0.18)
n_ = dict(dirt=False, mottle=0.05)
G = lambda p: (p[0], -p[2], p[1])


def tube(P, a, b, r, c, seg=5, r1=None, **kw):
    S.gtube(P, a, b, r, c, seg=seg, r1=r if r1 is None else r1, **kw)


def poly(P, pts, c, out=None, two=False, **kw):
    """una faccia da punti del gioco; `out`: da che parte guarda; two: si vede anche da dietro"""
    q = [Vector(G(p)) for p in pts]
    if out is not None and (q[1] - q[0]).cross(q[2] - q[0]).dot(Vector(G(out))) < 0:
        q.reverse()
    P._add([tuple(v) for v in q], [tuple(range(len(q)))], c, **{**n_, **kw})
    if two:
        P._add([tuple(v) for v in reversed(q)], [tuple(range(len(q)))], c, **{**n_, **kw})


def soft(P, name, r, col, y0=0.0, y1=1.0, lo=0.62, hi=1.12):
    """chiude una mesh di foglie: normali morbide (il gioco non apre fessure fra le facce) e colore più scuro in basso"""
    cols = P.cols
    faces = list(P.bm.faces)
    ob = P.make(name, r, col)
    me = ob.data
    data = me.color_attributes['Col'].data
    for p in me.polygons:
        p.use_smooth = True
        for li in p.loop_indices:
            z = me.vertices[me.loops[li].vertex_index].co.z
            k = lo + (hi - lo) * max(0, min(1, (z - y0) / (y1 - y0)))
            c = data[li].color
            data[li].color = (c[0] * k * k, c[1] * k * k, c[2] * k * k, 1)
    return ob


def shell(P, at, n, m, c, bump=0.0, freq=2.0, seed=0.0, leaves=0, leaf=0.16, rnd=None, tones=None, su=1.0):
    """una massa di foglie: `at(u, v)` dà il punto (u in giro 0..1, v da un capo all'altro 0..1), gonfiato dal rumore;
    sopra ci stanno `leaves` ciuffi di foglie che sporgono (`su`: quanto si staccano, per il contorno frastagliato)"""
    rnd = rnd or random.Random(3)
    mid = Vector((0, 0, 0))
    pts = [[Vector(at(i / n, j / m)) for i in range(n)] for j in range(m + 1)]
    for row in pts:
        for p in row:
            mid += p
    mid /= n * (m + 1)
    def lump(p):
        d = p - mid
        k = 1 + bump * noise.noise(p * freq + Vector((seed, seed * 1.7, 0)))
        return mid + d * k
    pts = [[lump(p) for p in row] for row in pts]
    flat = [G(p) for row in pts for p in row]
    # il verso delle facce: fuori dal centro
    def face(q):
        a, b, d = (Vector(flat[k]) for k in q[:3])
        nr = (b - a).cross(d - a)
        return q if nr.dot((a + b + d) / 3 - Vector(G(mid))) > 0 else tuple(reversed(q))
    faces = [face((j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i)) for j in range(m) for i in range(n)]
    faces += [face(tuple(range(n))), face(tuple(range(m * n, (m + 1) * n)))]
    P._add(flat, faces, c, mottle=0.2, dirt=False)
    tones = tones or [tuple(v * k for v in c) for k in (0.75, 1.0, 1.35, 1.6)]
    for _ in range(leaves):
        j, i = rnd.randrange(m), rnd.randrange(n)
        a, b, d, e = pts[j][i], pts[j][(i + 1) % n], pts[j + 1][(i + 1) % n], pts[j + 1][i]
        u, v = rnd.random(), rnd.random()
        p = (a * (1 - u) + b * u) * (1 - v) + (e * (1 - u) + d * u) * v
        out = (b - a).cross(e - a)
        if out.length < 1e-6:
            continue
        out.normalize()
        if out.dot(p - mid) < 0:
            out = -out
        t = Vector((rnd.uniform(-1, 1), rnd.uniform(-1, 1), rnd.uniform(-1, 1)))
        t = (t - out * t.dot(out)).normalized()
        w = out.cross(t)
        s = leaf * rnd.uniform(0.7, 1.4)
        # una foglia a rombo quasi coricata sulla massa, con la punta che si stacca
        poly(P, [p - t * s * 0.6 - out * 0.02, p - w * s * 0.42 + out * s * 0.16 * su, p + t * s * 0.75 + out * s * 0.34 * su, p + w * s * 0.42 + out * s * 0.16 * su], rnd.choice(tones), out=out, mottle=0.1)


def lumps(P, spec, c, rnd, n=8, m=5, leaves=8, leaf=0.3, bump=0.35, tones=None, su=1.0):
    """una chioma di palle: [(x, y, z, raggio, schiacciata)]"""
    for k, (x, y, z, q, f) in enumerate(spec):
        def at(u, v, x=x, y=y, z=z, q=q, f=f):
            t = math.pi * (0.1 + 0.8 * v)
            a = TAU * u + v * 0.5
            return (x + q * math.sin(t) * math.cos(a), y - q * f * math.cos(t), z + q * math.sin(t) * math.sin(a))
        shell(P, at, n, m, tuple(v * rnd.uniform(0.86, 1.14) for v in c), bump, 1.1, k * 3.1, leaves, leaf, rnd, tones, su)


def start(aid, seed=7, x=0.0):
    r, col = fk.root(aid, x)
    return r, col, fk.Part(seed), random.Random(seed)


# ============================================================ siepe e cespugli
def siepe():
    """due metri lungo x, tagliata a mano da qualcuno che aveva fretta. Senza urti: ci si passa attraverso"""
    for i, v in enumerate(('potata', 'coi-buchi')):
        r, col, F, rnd = start(f'siepe-{v}', 7100 + i, i * 2.7)
        B = fk.Part(7110 + i)
        def box(x0, x1, h, d, lean=0.0):
            def at(u, t):
                # sezione quasi quadrata, coi capi stondati
                a = TAU * u
                e = 1 - 0.35 * abs(2 * t - 1) ** 4
                sq = lambda q: math.copysign(abs(q) ** 0.45, q)
                y = 0.14 + (h - 0.14) * (0.5 + 0.5 * sq(math.sin(a)))
                return (x0 + (x1 - x0) * t, y + (0.05 * math.sin(t * 9) if y > h * 0.6 else 0), d * e * sq(math.cos(a)) + lean * y)
            return at
        if v == 'potata':
            shell(F, box(-1.06, 1.06, 1.0, 0.44), 10, 7, LEAF, 0.16, 2.6, 1.0, 80, 0.2, rnd)
        else:
            shell(F, box(-1.08, -0.12, 0.98, 0.42, 0.04), 9, 4, LEAF, 0.26, 2.6, 4.0, 44, 0.2, rnd)
            shell(F, box(0.38, 1.05, 0.74, 0.36, -0.1), 9, 3, LEAF, 0.3, 2.6, 7.0, 28, 0.2, rnd)
        for j in range(7 if v == 'coi-buchi' else 4):                    # i fusti, che si vedono sotto e nei buchi
            x = (-0.85 + j * 0.28) if v == 'coi-buchi' else (-0.75 + j * 0.5)
            z = rnd.uniform(-0.12, 0.12)
            tube(B, (x, 0, z), (x + rnd.uniform(-0.2, 0.2), rnd.uniform(0.55, 0.95) if v == 'coi-buchi' else 0.4, z + rnd.uniform(-0.15, 0.15)), 0.022, BARK, 4, 0.012, **n_)
        if v == 'coi-buchi':
            for _ in range(9):                                          # il pezzo secco, e quel che ci resta impigliato
                x, y, z = rnd.uniform(-0.15, 0.5), rnd.uniform(0.25, 0.85), rnd.uniform(-0.2, 0.2)
                poly(B, [(x, y, z), (x + 0.13, y + 0.03, z + 0.05), (x + 0.06, y + 0.14, z)], DRY, two=True, mottle=0.2)
            poly(B, [(-0.02, 0.42, 0.2), (0.24, 0.38, 0.24), (0.27, 0.62, 0.2), (0.03, 0.66, 0.17)], PAPER, two=True)
            for x, y, z in ((-0.7, 1.0, 0.05), (-0.35, 0.95, -0.1)):    # i getti che scappano dal taglio
                tube(B, (x, y - 0.1, z), (x + 0.08, y + 0.3, z), 0.01, STEM, 3, **n_)
                for q in range(3):
                    poly(F, [(x + 0.02 + q * 0.02, y + 0.06 + q * 0.09, z), (x + 0.15, y + 0.1 + q * 0.09, z + 0.07 * (q - 1)), (x + 0.05, y + 0.16 + q * 0.09, z)], LEAF, two=True)
        else:
            for _ in range(5):
                x, z = rnd.uniform(-0.9, 0.9), rnd.choice((-0.47, 0.47))
                poly(B, [(x, 0.3, z), (x + 0.1, 0.33, z * 1.08), (x + 0.04, 0.42, z)], DRY, two=True, mottle=0.2)
        soft(F, 'colore_foglie', r, col, 0.1, 0.95, 0.6, 1.12)
        B.make('rami', r, col)


def cespuglio():
    for i, v in enumerate(('tondo', 'spelacchiato', 'lilla', 'rosa-canina')):
        r, col, F, rnd = start(f'cespuglio-{v}', 7200 + i, i * 2.6)
        B = fk.Part(7210 + i)
        if v == 'tondo':
            lumps(F, [(0, 0.55, 0, 0.72, 0.8), (0.42, 0.42, 0.3, 0.48, 0.85), (-0.45, 0.38, -0.2, 0.46, 0.8), (-0.1, 0.36, 0.5, 0.4, 0.85)], LEAF, rnd, 7, 4, 16, 0.26)
            top = 1.15
        elif v == 'spelacchiato':
            for j in range(9):
                a = TAU * j / 9 + rnd.random() * 0.4
                R = rnd.uniform(0.35, 0.65)
                tube(B, (0.05 * math.cos(a), 0, 0.05 * math.sin(a)), (R * math.cos(a), rnd.uniform(0.7, 1.15), R * math.sin(a)), 0.018, BARK, 4, 0.008, **n_)
            lumps(F, [(0.3, 0.55, 0.15, 0.36, 0.75), (-0.3, 0.45, 0.2, 0.33, 0.8), (-0.05, 0.7, -0.35, 0.34, 0.7)], (0.4, 0.38, 0.17), rnd, 6, 4, 13, 0.22, tones=[DRY, (0.44, 0.42, 0.18), (0.5, 0.42, 0.2)])
            top = 1.0
        elif v == 'lilla':
            for a, R in ((0.3, 0.3), (2.2, 0.25), (3.9, 0.34), (5.2, 0.2)):
                tube(B, (R * 0.3 * math.cos(a), 0, R * 0.3 * math.sin(a)), (R * math.cos(a), 1.0, R * math.sin(a)), 0.045, BARK_G, 5, 0.03, **n_)
            lumps(F, [(0, 1.55, 0, 0.66, 0.85), (0.5, 1.2, 0.25, 0.5, 0.9), (-0.5, 1.15, 0.2, 0.52, 0.85), (0.1, 1.05, -0.5, 0.5, 0.9)], (0.24, 0.36, 0.17), rnd, 7, 4, 17, 0.3)
            for a, y, R in ((0.4, 1.95, 0.42), (2.3, 1.75, 0.68), (4.2, 1.8, 0.55), (5.4, 1.6, 0.8), (1.2, 2.12, 0.15)):   # le pannocchie: due fiorite, le altre secche
                c = (0.58, 0.42, 0.7) if a < 2.5 else (0.42, 0.3, 0.22)
                x, z = R * math.cos(a), R * math.sin(a)
                tube(B, (x, y - 0.05, z), (x * 1.12, y + 0.22, z * 1.12), 0.075, c, 5, 0.015, **n_)
            top = 2.1
        else:
            for j in range(7):                                           # i tralci che ricadono
                a = TAU * j / 7 + 0.2
                p = [(0.1 * math.cos(a), 0.3, 0.1 * math.sin(a)), (0.5 * math.cos(a), 1.02, 0.5 * math.sin(a)), (0.88 * math.cos(a), 0.72, 0.88 * math.sin(a))]
                for q, s in zip(p, p[1:]):
                    tube(B, q, s, 0.013, (0.36, 0.3, 0.16), 3, **n_)
                for t in (0.35, 0.8):
                    x, y, z = (p[1][k] * (1 - t) + p[2][k] * t for k in range(3))
                    B.blob(x, -z, y - 0.04, 0.035, 0.035, 0.045, (0.74, 0.17, 0.1), seg=4, rings=3, **n_)
            lumps(F, [(0.1, 0.5, 0.05, 0.6, 0.8), (-0.4, 0.38, 0.25, 0.42, 0.85), (0.3, 0.36, -0.4, 0.42, 0.8)], (0.28, 0.36, 0.17), rnd, 7, 4, 15, 0.24)
            top = 1.0
        soft(F, 'foglie', r, col, 0.0, top, 0.6, 1.15)
        if v != 'tondo':
            B.make('rami', r, col)


# ============================================================ alberi dei marciapiedi
def trunk(P, r, col, pts, rad, name='col_tronco', bark=BARK):
    """il tronco, con la calce fino a un metro e poco più"""
    for (a, b), (q0, q1) in zip(zip(pts, pts[1:]), zip(rad, rad[1:])):
        tube(P, a, b, q0, bark, 7, q1, mottle=0.12)
    tube(P, (pts[0][0], 0.02, pts[0][2]), (pts[0][0] + (pts[1][0] - pts[0][0]) * 0.5, pts[1][1] * 0.5, pts[0][2] + (pts[1][2] - pts[0][2]) * 0.5), rad[0] + 0.02, LIME, 7, (rad[0] + rad[1]) / 2 + 0.015, mottle=0.06)
    gcol(name, -rad[0], rad[0], 0, 3, -rad[0], rad[0], r, col)


def pioppo():
    """pioppo cipressino: la colonna del viale, con le foglie che cominciano a ingiallire"""
    r, col, F, rnd = start('pioppo-viale', 7300)
    B = fk.Part(7301)
    trunk(B, r, col, [(0, -0.1, 0), (0.03, 2.2, 0.02), (0.06, 5, 0)], [0.2, 0.16, 0.08])
    prof = [(0, 0.35), (0.12, 0.85), (0.3, 1.12), (0.5, 1.05), (0.7, 0.8), (0.87, 0.48), (1, 0.12)]
    def at(u, v):
        for (a, p), (b, q) in zip(prof, prof[1:]):
            if a <= v <= b:
                R = p + (q - p) * (v - a) / (b - a)
                break
        a = TAU * u + v * 2.2
        # le costole dei rami che salgono stretti
        R *= 1 + 0.13 * math.cos(a * 4 - v * 3)
        return (R * math.cos(a) + 0.12 * math.sin(v * 5), 1.6 + 8.6 * v, R * math.sin(a))
    shell(F, at, 11, 11, (0.33, 0.4, 0.16), 0.2, 0.9, 2.0, 150, 0.36, rnd, [(0.3, 0.38, 0.15), (0.38, 0.45, 0.18), (0.42, 0.46, 0.18), (0.46, 0.48, 0.19), (0.58, 0.53, 0.2)])
    soft(F, 'foglie', r, col, 1.4, 9, 0.68, 1.12)
    B.make('tronco', r, col)


def noce():
    """il noce del marciapiede: basso, largo, con le noci che i ragazzini tirano giù a sassate"""
    r, col, F, rnd = start('noce', 7310)
    B = fk.Part(7311)
    trunk(B, r, col, [(0, -0.1, 0), (0.08, 2.1, -0.04), (0.02, 3.2, 0.05)], [0.22, 0.17, 0.13], bark=BARK_G)
    for a, R, y in ((0.4, 1.3, 4.3), (2.4, 1.25, 4.5), (4.3, 1.35, 4.2), (5.5, 0.7, 5.0)):
        tube(B, (0.06, 2.5, 0), (R * math.cos(a), y, R * math.sin(a)), 0.09, BARK_G, 5, 0.04)
    lumps(F, [(0.1, 5.2, 0, 1.35, 0.75), (1.35, 4.35, 0.5, 1.1, 0.72), (-1.2, 4.5, 0.75, 1.1, 0.75), (-0.5, 4.3, -1.35, 1.15, 0.72), (0.9, 4.6, -1.0, 0.95, 0.75), (0.2, 4.1, 1.35, 0.95, 0.7)],
          (0.28, 0.38, 0.16), rnd, 7, 5, 26, 0.38, tones=[(0.24, 0.34, 0.14), (0.32, 0.42, 0.17), (0.34, 0.44, 0.18), (0.38, 0.45, 0.18), (0.48, 0.46, 0.2)])
    for _ in range(8):
        a, R = rnd.random() * TAU, rnd.uniform(0.8, 1.9)
        B.blob(R * math.cos(a), R * math.sin(a), rnd.uniform(3.45, 3.8), 0.06, 0.06, 0.07, (0.45, 0.52, 0.2), seg=4, rings=3, **n_)
    soft(F, 'foglie', r, col, 3.3, 6, 0.6, 1.14)
    B.make('tronco', r, col)


# ============================================================ gli alberi dei cortili e dei prati (asset `albero`)
def ramo(P, a, b, r0, r1, c=BARK, seg=5):
    tube(P, a, b, r0, c, seg, r1, mottle=0.12)


def alberi():
    """sei alberi, stesse misure di quelli a palle che c'erano: chiome di foglie che sporgono, rami che si vedono"""
    P2 = lambda a, q, y, x=0.0, z=0.0: (x + q * math.cos(a), y, z + q * math.sin(a))
    # --- tondo: l'acero dei cortili
    r, col, F, rnd = start('albero-tondo', 7801, 0)
    B = fk.Part(7802)
    trunk(B, r, col, [(0, -0.1, 0), (0.06, 1.9, 0.03), (-0.04, 3.1, 0.0)], [0.2, 0.15, 0.1])
    for a, q, y in ((0.3, 1.0, 3.7), (2.2, 1.05, 3.9), (4.1, 1.0, 3.6), (5.4, 0.6, 4.6)):
        ramo(B, (0.03, 2.2, 0.02), P2(a, q, y), 0.08, 0.035)
    lumps(F, [(0.0, 5.25, 0.0, 1.25, 0.86), (1.25, 4.2, 0.45, 1.15, 0.78), (-1.0, 4.35, 0.95, 1.15, 0.8), (-0.75, 4.05, -1.1, 1.2, 0.76), (0.75, 4.45, -1.15, 1.05, 0.8), (0.1, 3.75, 1.35, 0.85, 0.75)],
          (0.27, 0.36, 0.15), rnd, 8, 5, 40, 0.34, 0.45, [(0.22, 0.31, 0.12), (0.3, 0.4, 0.15), (0.34, 0.43, 0.17), (0.41, 0.46, 0.18), (0.56, 0.47, 0.17)], 2.4)
    soft(F, 'chioma', r, col, 2.8, 6.0, 0.58, 1.14)
    B.make('tronco', r, col)

    # --- pioppo: più storto e più magro di quello del viale
    r, col, F, rnd = start('albero-pioppo', 7811, 8)
    B = fk.Part(7812)
    trunk(B, r, col, [(0, -0.1, 0), (0.05, 2.0, 0.02), (0.1, 5, 0.05)], [0.19, 0.15, 0.07], bark=BARK_G)
    prof = [(0, 0.3), (0.12, 0.85), (0.3, 1.1), (0.5, 1.0), (0.7, 0.78), (0.87, 0.46), (1, 0.1)]

    def at(u, v):
        q = 0.1
        for (a, p), (b, w) in zip(prof, prof[1:]):
            if a <= v <= b:
                q = p + (w - p) * (v - a) / (b - a)
                break
        a = TAU * u + v * 2.6
        q *= 1 + 0.16 * math.cos(a * 3 - v * 4)
        return (q * math.cos(a) + 0.2 * math.sin(v * 4), 1.3 + 8.2 * v, q * math.sin(a) + 0.12 * math.sin(v * 7))
    shell(F, at, 10, 10, (0.31, 0.39, 0.15), 0.24, 0.9, 5.0, 150, 0.38, rnd, [(0.27, 0.35, 0.13), (0.36, 0.44, 0.17), (0.41, 0.46, 0.18), (0.44, 0.47, 0.19), (0.62, 0.54, 0.2)], 1.8)
    soft(F, 'chioma', r, col, 1.2, 8.6, 0.64, 1.14)
    B.make('tronco', r, col)

    # --- tiglio: largo, scuro, l'ombra delle panchine
    r, col, F, rnd = start('albero-tiglio', 7821, 14)
    B = fk.Part(7822)
    trunk(B, r, col, [(0, -0.1, 0), (-0.05, 1.8, 0.05), (0.05, 3.2, 0)], [0.26, 0.2, 0.14])
    for a, q, y in ((0.2, 1.6, 4.0), (1.5, 1.5, 4.1), (2.7, 1.6, 3.9), (4.0, 1.5, 4.2), (5.2, 1.5, 4.0)):
        ramo(B, (0, 2.1, 0.03), P2(a, q, y), 0.1, 0.04)
    lumps(F, [(0.0, 5.9, 0.1, 1.55, 0.82), (1.75, 4.6, 0.5, 1.4, 0.72), (0.45, 4.5, 1.8, 1.35, 0.74), (-1.55, 4.7, 1.0, 1.4, 0.74), (-1.4, 4.4, -1.15, 1.4, 0.74), (0.75, 4.75, -1.6, 1.4, 0.76)],
          (0.23, 0.32, 0.13), rnd, 8, 5, 46, 0.38, 0.45, [(0.18, 0.27, 0.1), (0.26, 0.35, 0.13), (0.3, 0.39, 0.15), (0.35, 0.42, 0.16), (0.52, 0.47, 0.18)], 2.4)
    soft(F, 'chioma', r, col, 3.2, 6.8, 0.56, 1.14)
    B.make('tronco', r, col)

    # --- betulla: tre fusti bianchi con le tacche nere, la chioma rada che pende
    r, col, F, rnd = start('albero-betulla', 7831, 21)
    B = fk.Part(7832)
    WHITE = (0.86, 0.85, 0.8)
    for x, z, tx, tz, h, q in ((0, 0, 0.15, 0.05, 5.2, 0.12), (0.14, 0.1, 0.75, 0.6, 4.4, 0.085), (-0.12, 0.05, -0.65, -0.35, 4.2, 0.08)):
        p = lambda t, x=x, z=z, tx=tx, tz=tz, h=h: (x + (tx - x) * t * t, -0.1 + (h + 0.1) * t, z + (tz - z) * t * t)
        for k in range(4):
            tube(B, p(k / 4), p((k + 1) / 4), q * (1 - k * 0.2), WHITE, 6, q * (0.8 - k * 0.2), mottle=0.05)
        for k in range(9):                                               # le tacche
            t = 0.06 + k * 0.085 + rnd.random() * 0.03
            a, c = p(t), rnd.random() * TAU
            w = q * (1 - t * 0.8) + 0.008
            u = 0.5
            poly(B, [(a[0] + w * math.cos(c + s), a[1] + y, a[2] + w * math.sin(c + s)) for s, y in ((-u, 0), (0, -0.03), (u, 0), (0, 0.035))], (0.13, 0.12, 0.11), out=(math.cos(c), 0, math.sin(c)))
    gcol('col_tronco', -0.18, 0.2, 0, 2.5, -0.16, 0.18, r, col)
    lumps(F, [(0.12, 5.35, 0.05, 0.78, 1.0), (0.75, 4.45, 0.55, 0.8, 0.95), (-0.65, 4.4, -0.4, 0.82, 0.95), (0.2, 4.2, -0.7, 0.7, 0.9), (-0.3, 4.1, 0.75, 0.7, 0.9)],
          (0.38, 0.43, 0.17), rnd, 7, 5, 34, 0.26, 0.5, [(0.33, 0.4, 0.15), (0.45, 0.48, 0.18), (0.52, 0.51, 0.19), (0.64, 0.56, 0.2)], 2.4)
    for k in range(26):                                                  # i rametti che pendono
        a, q = TAU * k / 26 + rnd.random() * 0.2, rnd.uniform(0.75, 1.35)
        y, L = rnd.uniform(3.7, 4.4), rnd.uniform(0.7, 1.3)
        c = rnd.choice([(0.4, 0.45, 0.17), (0.5, 0.5, 0.19), (0.6, 0.54, 0.2)])
        t = (-math.sin(a) * 0.09, math.cos(a) * 0.09)
        o = P2(a, q, y)
        poly(F, [(o[0] - t[0], y, o[2] - t[1]), (o[0] + t[0], y, o[2] + t[1]), P2(a, q * 1.08, y - L)], c, two=True)
    soft(F, 'chioma', r, col, 2.8, 6.0, 0.68, 1.12)
    B.make('tronco', r, col)

    # --- salice: la cupola e le fronde fin quasi a terra
    r, col, F, rnd = start('albero-salice', 7841, 28)
    B = fk.Part(7842)
    trunk(B, r, col, [(0, -0.1, 0), (0.12, 1.5, -0.05), (0.02, 2.8, 0.04)], [0.27, 0.22, 0.15])
    for a in (0.5, 1.9, 3.3, 4.6):
        ramo(B, (0.05, 2.0, 0), P2(a, 1.1, 3.9), 0.09, 0.04)
    lumps(F, [(0, 4.35, 0, 1.45, 0.62), (0.95, 3.95, 0.4, 0.95, 0.62), (-0.7, 4.0, 0.85, 0.95, 0.62), (-0.35, 3.95, -1.0, 0.95, 0.62)],
          (0.36, 0.42, 0.18), rnd, 8, 5, 22, 0.34, 0.3, [(0.32, 0.4, 0.16), (0.42, 0.47, 0.2), (0.48, 0.5, 0.21)])
    for k in range(64):
        a = TAU * k / 32 + rnd.uniform(-0.09, 0.09)
        q = rnd.uniform(1.0, 1.35) if k < 32 else rnd.uniform(1.5, 1.8)
        top, bot = (3.95, rnd.uniform(1.0, 2.0)) if k < 32 else (3.7, rnd.uniform(0.6, 1.5))
        w = rnd.uniform(0.09, 0.15)
        c = rnd.choice([(0.32, 0.4, 0.16), (0.4, 0.46, 0.19), (0.46, 0.49, 0.2), (0.54, 0.52, 0.21)])
        t = (-math.sin(a) * w, math.cos(a) * w)
        m0, m1, m2 = P2(a, q * 0.86, top), P2(a, q * 1.12, (top * 1.3 + bot) / 2.3), P2(a, q * 1.16, bot)
        poly(F, [(m0[0] - t[0], m0[1], m0[2] - t[1]), (m0[0] + t[0], m0[1], m0[2] + t[1]), (m1[0] + t[0], m1[1], m1[2] + t[1]), (m1[0] - t[0], m1[1], m1[2] - t[1])], c, two=True)
        poly(F, [(m1[0] - t[0], m1[1], m1[2] - t[1]), (m1[0] + t[0], m1[1], m1[2] + t[1]), m2], c, two=True)
    soft(F, 'chioma', r, col, 0.8, 5.0, 0.7, 1.12)
    B.make('tronco', r, col)

    # --- spoglio: quello secco, coi rametti
    r, col, B, rnd = start('albero-spoglio', 7851, 35)
    trunk(B, r, col, [(0, -0.1, 0), (0.1, 1.7, 0.05), (0.0, 2.9, -0.06)], [0.2, 0.16, 0.11], bark=BARK_G)

    def cresci(p, d, L, q, n):
        e = tuple(p[i] + d[i] * L for i in range(3))
        ramo(B, p, e, q, q * 0.6, BARK_G if n > 1 else (0.36, 0.31, 0.25), 5 if n > 1 else 3)
        if n:
            for s in range(3 if n > 1 else 2):
                v = Vector(d) + Vector((rnd.uniform(-0.8, 0.8), rnd.uniform(-0.1, 0.55), rnd.uniform(-0.8, 0.8)))
                cresci(e, tuple(v.normalized()), L * rnd.uniform(0.62, 0.82), q * 0.58, n - 1)
    for a, y in ((0.4, 1.0), (1.9, 1.2), (3.3, 0.9), (4.8, 1.3)):
        cresci((0.02, 2.6, -0.02), tuple(Vector((math.cos(a), y, math.sin(a))).normalized()), 1.25, 0.085, 2)
    B.make('tronco', r, col)


# ============================================================ erbacce e fiori: niente urti, radici sotto terra
def blade(P, x, z, a, h, w, lean, c):
    """un filo d'erba: un triangolo che si vede dalle due parti"""
    dx, dz = math.cos(a), math.sin(a)
    poly(P, [(x - dz * w, -0.06, z + dx * w), (x + dz * w, -0.06, z - dx * w), (x + dx * lean, h, z + dz * lean)], c, two=True, mottle=0.16)


def ciuffo():
    """ciuffi d'erba: verde, secca di fine estate, bassa da crepa del marciapiede"""
    for i, (v, n, h, w, R, cs) in enumerate((
            ('verde', 10, 0.3, 0.032, 0.16, [(0.34, 0.44, 0.18), (0.42, 0.48, 0.2), (0.3, 0.38, 0.15)]),
            ('secca', 11, 0.42, 0.028, 0.14, [STRAW, (0.6, 0.52, 0.28), (0.5, 0.48, 0.24)]),
            ('bassa', 8, 0.14, 0.03, 0.1, [(0.36, 0.44, 0.2), (0.5, 0.48, 0.24), (0.3, 0.4, 0.17)]))):
        r, col, P, rnd = start(f'ciuffo-erba-{v}', 7400 + i, i * 0.8)
        for j in range(n):
            a = TAU * j / n + rnd.uniform(-0.3, 0.3)
            q = R * rnd.random()
            blade(P, q * math.cos(a), q * math.sin(a), a, h * rnd.uniform(0.6, 1.2), w, h * rnd.uniform(0.2, 0.75), rnd.choice(cs))
        if v == 'secca':
            for a in (0.8, 3.4):                                         # le spighe
                x, z = 0.1 * math.cos(a), 0.1 * math.sin(a)
                poly(P, [(x, 0.4, z), (x + 0.03, 0.5, z + 0.03), (x * 1.4, 0.62, z * 1.4), (x - 0.03, 0.5, z - 0.03)], (0.72, 0.62, 0.38), two=True)
                blade(P, x * 0.4, z * 0.4, a, 0.45, 0.008, 0.07, STRAW)
        P.make('erba', r, col)


def star(P, x, y, z, R, c, eye, n=6, tilt=0.0, a0=0.0):
    """un fiore visto da sopra: un disco a punte e l'occhio"""
    p = lambda a, q: (x + q * math.cos(a), y + tilt * q * math.cos(a - a0), z + q * math.sin(a))
    for k in range(n):
        a = TAU * k / n + a0
        poly(P, [p(a - 0.42, R * 0.8), p(a, R), p(a + 0.42, R * 0.8), (x, y - 0.012, z)], c, out=(0, 1, 0), mottle=0.08)
    e = [p(TAU * k / 4 + a0, R * 0.27) for k in range(4)]
    poly(P, [(q[0], q[1] + 0.012, q[2]) for q in e], eye, out=(0, 1, 0))
    poly(P, [p(TAU * k / 5, R * 0.6) for k in range(5)], STEM, out=(0, -1, 0))


def stem(P, a, b, w, c=STEM):
    """uno stelo di tre facce"""
    tube(P, a, b, w, c, 3, w * 0.7, caps=False, **n_)


def fiori():
    """i fiori che a fine estate restano: la cicoria azzurra, l'achillea bianca, il verbasco giallo"""
    r, col, P, rnd = start('fiori-campo-cicoria', 7500, 0)
    for j in range(5):
        a = j * 2.4
        x, z = 0.1 * math.sqrt(j) * math.cos(a), 0.1 * math.sqrt(j) * math.sin(a)
        h = rnd.uniform(0.35, 0.6)
        t = (x * 1.8, h, z * 1.8)
        stem(P, (x, -0.06, z), t, 0.008)
        star(P, *t, 0.055, (0.45, 0.56, 0.86), (0.75, 0.8, 0.92), 6, 0.5, a)
        if j % 2:
            m = (x * 1.4 + 0.05, h * 0.62, z * 1.4 + 0.02)
            star(P, *m, 0.045, (0.5, 0.6, 0.88), (0.75, 0.8, 0.92), 5, -0.5, a)
    for j in range(5):
        blade(P, 0, 0, j * 1.26, 0.14, 0.03, 0.17, (0.34, 0.42, 0.18))
    P.make('fiori', r, col)

    r, col, P, rnd = start('fiori-campo-achillea', 7510, 1.0)
    for j in range(4):
        a = j * 1.7
        x, z = 0.09 * math.cos(a) * (j > 0), 0.09 * math.sin(a) * (j > 0)
        h = rnd.uniform(0.38, 0.55)
        t = (x * 2, h, z * 2)
        stem(P, (x, -0.06, z), t, 0.009)
        for q in range(4):                                               # l'ombrello: tante teste piatte
            b = q * TAU / 4 + j
            R = 0.05
            cx, cz = t[0] + R * math.cos(b), t[2] + R * math.sin(b)
            poly(P, [(cx + 0.042 * math.cos(TAU * k / 6), h + 0.012 * (q % 2), cz + 0.042 * math.sin(TAU * k / 6)) for k in range(6)], (0.88, 0.86, 0.76) if q else (0.8, 0.74, 0.56), out=(0, 1, 0), mottle=0.1)
        poly(P, [(t[0] + 0.07 * math.cos(TAU * k / 5), h - 0.015, t[2] + 0.07 * math.sin(TAU * k / 5)) for k in range(5)], STEM, out=(0, -1, 0))
    for j in range(8):
        blade(P, 0.04 * math.cos(j), 0.04 * math.sin(j), j * 0.8, rnd.uniform(0.16, 0.26), 0.02, 0.12, (0.36, 0.43, 0.24))
    P.make('fiori', r, col)

    r, col, P, rnd = start('fiori-campo-verbasco', 7520, 2.0)
    tube(P, (0, -0.06, 0), (0.02, 0.6, 0), 0.022, (0.46, 0.5, 0.34), 5, 0.02, **n_)
    tube(P, (0.02, 0.58, 0), (0.05, 1.3, 0.02), 0.045, (0.5, 0.48, 0.26), 6, 0.012, mottle=0.2, dirt=False)
    for j in range(13):                                                  # i fiori lungo la spiga
        y = 0.62 + j * 0.045
        a = j * 2.4
        c, s = math.cos(a), math.sin(a)
        q = 0.045 - j * 0.0015
        poly(P, [(0.03 + c * q - s * 0.03, y - 0.03, s * q + c * 0.03), (0.03 + c * q + s * 0.03, y - 0.03, s * q - c * 0.03), (0.03 + c * (q + 0.03) + s * 0.02, y + 0.03, s * (q + 0.03) - c * 0.02), (0.03 + c * (q + 0.03) - s * 0.02, y + 0.03, s * (q + 0.03) + c * 0.02)], (0.9, 0.75, 0.2), out=(c, 0.3, s))
    for j in range(8):                                                   # le foglie larghe e pelose
        a = j * 0.85
        c, s = math.cos(a), math.sin(a)
        y, L = (0.02, 0.32) if j < 5 else (0.25, 0.2)
        poly(P, [(0, y, 0), (c * L * 0.5 - s * 0.07, y + 0.12, s * L * 0.5 + c * 0.07), (c * L, y + 0.05, s * L), (c * L * 0.5 + s * 0.07, y + 0.12, s * L * 0.5 - c * 0.07)], (0.5, 0.55, 0.38), two=True, mottle=0.1)
    P.make('fiori', r, col)


# ============================================================ roba piatta per terra (strato «decal»: si vede senza sfarfallare)
def foglie():
    """un metro e mezzo di foglie cadute, da girare a caso sotto gli alberi"""
    for i, (v, n, s, cs) in enumerate((
            ('pioppo', 26, 0.055, [(0.72, 0.6, 0.2), (0.62, 0.5, 0.2), (0.5, 0.46, 0.18), (0.5, 0.36, 0.18)]),
            ('noce', 20, 0.085, [(0.45, 0.32, 0.17), (0.55, 0.42, 0.2), (0.38, 0.27, 0.15), (0.48, 0.45, 0.2)]))):
        r, col, P, rnd = start(f'foglie-secche-{v}', 7600 + i, i * 2.0)
        for j in range(n):
            a, R = j * 2.4, 0.85 * math.sqrt((j + 0.5) / n) * rnd.uniform(0.7, 1.15)
            x, z = R * math.cos(a), R * math.sin(a)
            b = rnd.random() * TAU
            q = s * rnd.uniform(0.75, 1.25)
            c, d = math.cos(b), math.sin(b)
            up = rnd.uniform(0.004, 0.03)
            w = 0.62 if v == 'pioppo' else 0.42
            poly(P, [(x - c * q, 0.008, z - d * q), (x + d * q * w, 0.008 + up, z - c * q * w), (x + c * q, 0.012, z + d * q), (x - d * q * w, 0.01 + up * 0.4, z + c * q * w)], rnd.choice(cs), out=(0, 1, 0), mottle=0.12)
        P.make('piatto_foglie', r, col)


def cartacce():
    """quel che resta per terra: giornale e carta, pacchetto di sigarette e bottiglia, bucce di semi e tappi"""
    r, col, P, rnd = start('cartacce-fogli', 7700, 0)
    def sheet(x, z, a, w, h, c, k=0.03):
        cc, s = math.cos(a), math.sin(a)
        p = lambda u, v, y: (x + cc * u - s * v, y, z + s * u + cc * v)
        poly(P, [p(-w, -h, 0.01), p(w, -h, 0.012), p(w, 0, k), p(-w, 0, k * 0.7)], c, out=(0, 1, 0))
        poly(P, [p(-w, 0, k * 0.7), p(w, 0, k), p(w * 0.96, h, 0.012), p(-w, h * 0.92, 0.01)], tuple(q * 0.93 for q in c), out=(0, 1, 0))
        return p
    p = sheet(0, 0, 0.4, 0.15, 0.2, PAPER)
    for v0, v1, u0, u1, c in ((-0.17, -0.13, -0.12, 0.1, (0.2, 0.2, 0.2)), (-0.1, -0.03, -0.12, -0.01, (0.45, 0.44, 0.42)), (0.04, 0.06, -0.12, 0.12, (0.4, 0.4, 0.38)), (0.09, 0.11, -0.12, 0.12, (0.4, 0.4, 0.38)), (0.13, 0.15, -0.12, 0.08, (0.4, 0.4, 0.38))):
        f = lambda v: 0.012 + 0.03 * (1 - abs(v) / 0.2)
        poly(P, [p(u0, v0, f(v0) + 0.004), p(u1, v0, f(v0) + 0.004), p(u1, v1, f(v1) + 0.004), p(u0, v1, f(v1) + 0.004)], c, out=(0, 1, 0))
    sheet(0.5, 0.28, 1.9, 0.07, 0.1, (0.74, 0.62, 0.42))
    P.blob(-0.42, 0.25, 0.035, 0.05, 0.042, 0.036, PAPER, seg=5, rings=4, jitter=0.012, **n_)
    P.make('piatto_carta', r, col)

    r, col, P, rnd = start('cartacce-pacchetto', 7710, 1.6)
    gbox(P, -0.045, 0.045, 0.002, 0.022, -0.028, 0.028, (0.72, 0.2, 0.16), rot=(0, 0.5, 0), **n_)
    gbox(P, 0.02, 0.05, 0.004, 0.024, -0.028, 0.03, (0.85, 0.83, 0.78), rot=(0, 0.5, 0), **n_)
    tube(P, (0.32, 0.035, 0.1), (0.5, 0.035, 0.02), 0.034, (0.24, 0.36, 0.2), 6, **n_)      # la bottiglia, vuota
    tube(P, (0.5, 0.035, 0.02), (0.6, 0.033, -0.025), 0.03, (0.24, 0.36, 0.2), 5, 0.013, **n_)
    for x, z, a in ((-0.2, 0.2, 0.4), (-0.28, 0.13, 2.0), (0.1, -0.25, 1.1), (-0.1, -0.12, 2.8)):   # mozziconi
        c, s = math.cos(a) * 0.022, math.sin(a) * 0.022
        poly(P, [(x - c - s * 0.25, 0.008, z - s + c * 0.25), (x + c - s * 0.25, 0.008, z + s + c * 0.25), (x + c + s * 0.25, 0.008, z + s - c * 0.25), (x - c + s * 0.25, 0.008, z - s - c * 0.25)], (0.84, 0.72, 0.5), out=(0, 1, 0))
    P.make('piatto_pacchetto', r, col)

    r, col, P, rnd = start('cartacce-semi', 7720, 3.0)
    for j in range(38):                                                  # bucce di semi di girasole: il pomeriggio di una nonna
        a, R = j * 2.4, 0.4 * math.sqrt(j / 38) * rnd.uniform(0.7, 1.3)
        x, z, b = R * math.cos(a), R * math.sin(a), rnd.random() * TAU
        c, s = math.cos(b), math.sin(b)
        q = 0.017
        poly(P, [(x - c * q, 0.007, z - s * q), (x + s * q * 0.5, 0.01, z - c * q * 0.5), (x + c * q, 0.008, z + s * q), (x - s * q * 0.5, 0.01, z + c * q * 0.5)], rnd.choice(((0.2, 0.19, 0.18), (0.8, 0.78, 0.7), (0.3, 0.28, 0.26))), out=(0, 1, 0))
    for x, z, c in ((0.3, -0.2, (0.75, 0.6, 0.2)), (-0.34, 0.1, (0.6, 0.62, 0.62))):
        gcyl(P, x, z, 0.002, 0.012, 0.018, c, seg=6, **n_)
    P.make('piatto_semi', r, col)


def tombino():
    """il coperchio di ghisa, la grata di scolo, e quello che si sono venduti: un buco col ramo e lo straccio"""
    for i, v in enumerate(('chiuso', 'grata', 'aperto')):
        r, col, P, rnd = start(f'tombino-{v}', 7800 + i, i * 1.4)
        if v == 'grata':
            gbox(P, -0.26, 0.26, -0.02, 0.012, -0.4, 0.4, (0.44, 0.43, 0.4), **n_)
            poly(P, [(-0.2, 0.017, -0.34), (0.2, 0.017, -0.34), (0.2, 0.017, 0.34), (-0.2, 0.017, 0.34)], (0.05, 0.05, 0.05), out=(0, 1, 0))
            for k in range(8):
                z = -0.3 + k * 0.086
                poly(P, [(-0.2, 0.026, z - 0.018), (0.2, 0.026, z - 0.018), (0.2, 0.026, z + 0.018), (-0.2, 0.026, z + 0.018)], IRON, out=(0, 1, 0), mottle=0.15)
            P.make('piatto_grata', r, col)
            continue
        ring = lambda R, y, c, n=14: poly(P, [(R * math.cos(TAU * k / n), y, R * math.sin(TAU * k / n)) for k in range(n)], c, out=(0, 1, 0))
        ring(0.46, 0.01, (0.43, 0.42, 0.39))
        if v == 'aperto':
            ring(0.33, 0.02, (0.04, 0.04, 0.04))
            P.make('piatto_buco', r, col)
            B = fk.Part(7809)
            pts = [(0.05, -0.05, 0.02), (0.0, 0.7, 0.06), (0.12, 1.25, 0.0)]
            tube(B, pts[0], pts[1], 0.03, BARK, 5, 0.024, **n_)
            tube(B, pts[1], pts[2], 0.024, BARK, 5, 0.012, **n_)
            tube(B, pts[1], (-0.25, 1.1, 0.16), 0.016, BARK, 4, 0.008, **n_)
            for dy, dz in ((0, 0), (-0.12, 0.05)):
                poly(B, [(0.1, 1.22 + dy, 0.0), (0.14, 1.18 + dy, 0.3 + dz), (0.1, 0.98 + dy, 0.27 + dz), (0.08, 1.06 + dy, 0.01)], (0.75, 0.2, 0.14), two=True, mottle=0.1)
            B.make('ramo', r, col)
            continue
        ring(0.35, 0.018, IRON)
        for k in range(5):                                               # il disegno a quadretti, consumato
            for q in range(5):
                x, z = (k - 2) * 0.115, (q - 2) * 0.115
                if math.hypot(x, z) < 0.27:
                    s = 0.04
                    poly(P, [(x - s, 0.027, z - s), (x + s, 0.027, z - s), (x + s, 0.027, z + s), (x - s, 0.027, z + s)], (0.33, 0.29, 0.25), out=(0, 1, 0), mottle=0.18)
        P.make('piatto_coperchio', r, col)


ASSETS = {
    'albero': alberi, 'siepe': siepe, 'cespuglio': cespuglio, 'pioppo-viale': pioppo, 'noce': noce, 'ciuffo-erba': ciuffo,
    'fiori-campo': fiori, 'foglie-secche': foglie, 'cartacce': cartacce, 'tombino': tombino,
}


def run(base, only=None):
    import vk
    return vk.run_assets(ASSETS, base, only)
