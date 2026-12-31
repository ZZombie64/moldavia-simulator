# I capi che si comprano dopo un achievement (Phil, 26 dicembre): la stampa della palla 8 per la maglietta e tre cappelli,
# la cuffia da aviatore, il berretto da notte e il samovar d'oro. Il 28 dicembre: la casacca da baseball e l'antenna della tv. Il 31: «The shoes», e i due
# da muratore gratis per tutti: il cappello di giornale e la maglietta con la toppa. Colori fissi.
import bpy, bmesh, math, sys, os
sys.path.insert(0, os.path.dirname(__file__))
from mathutils import Vector
from forme import Mesh, Env, sweep, torus, blob, chaikin
import accessori as acc
import nuovi
from guscio import join
from accessori import make, UP, GOLD, GOLD_D, STEEL

NERO, NERO_L = (.06, .06, .07), (.3, .31, .35)
BIANCO = (.95, .94, .9)


def palla8():
    """la palla 8 davanti e, più grande, sulla schiena: anelli di quadretti appoggiati alla maglietta"""
    env = Env(['Maglietta']); m = Mesh()
    for f, cz, R in ((-1, 1.015, .088), (1, 1.03, .125)):
        def at(r, a, up=.0025):
            h = env.ray((r * R * math.cos(a), f * .8, cz + r * R * math.sin(a)), (0, -f, 0))
            return h[0] + h[1] * up
        N, radii = 40, (.1, .3, .48, .62, .76, .88, 1)
        rows = [[m.v(at(r, math.tau * i / N)) for i in range(N)] for r in radii]
        c = m.v(at(0, 0))
        for i in range(N): m.f((c, rows[0][i], rows[0][(i + 1) % N]), BIANCO)
        for j in range(len(radii) - 1):
            for i in range(N):
                k = (i + 1) % N
                shine = radii[j] == .76 and (4 <= i <= 9 if f > 0 else 11 <= i <= 16)     # il riflesso, in alto da una parte
                m.f((rows[j][i], rows[j][k], rows[j + 1][k], rows[j + 1][i]), BIANCO if radii[j + 1] <= .48 else NERO_L if shine else NERO)
        # la cifra: due cerchi, quello sotto più grande
        for z, r in ((.15, .125), (-.13, .16)):
            pts = []
            for i in range(20):
                a = math.tau * i / 20; x, y = r * math.cos(a), z + r * math.sin(a)
                pts.append((at(math.hypot(x, y), math.atan2(y, x), .0035)))
            sweep(m, pts, .062 * R, .0015, NERO, seg=6, closed=True, normals=[(0, f, 0)] * 20, shape=3)
    make('Stampa_Palla8', m, ('surface', ['Maglietta']))


def aviatore():
    """la cuffia da aviatore: cuoio, orlo di pelo, paraorecchie coi laccetti e gli occhialoni alzati sulla fronte"""
    m = Mesh(); N, NE = 48, 14
    L1, L2, PELO = (.36, .2, .11), (.28, .15, .08), (.86, .77, .6)
    C = Vector((0, 0, 1.56))
    # da dove comincia, girando da davanti a dietro: (gradi, elevazione)
    orlo = [(0, 18), (46, 17), (60, -6), (74, -33), (100, -35), (118, -20), (140, -17), (180, -17)]
    def low(g):
        for (a, p), (b, q) in zip(orlo, orlo[1:]):
            if g <= b:
                t = (g - a) / (b - a); return p + (q - p) * t * t * (3 - 2 * t)
        return orlo[-1][1]
    D, R = [], []
    for j in range(NE):
        dr, rr = [], []
        for i in range(N):
            a = math.tau * i / N; g = math.degrees(a); lo = low(min(g, 360 - g))
            el = math.radians(lo + (86 - lo) * j / (NE - 1))
            d = Vector((math.sin(a) * math.cos(el), -math.cos(a) * math.cos(el), math.sin(el)))
            dr.append(d); rr.append((acc.SKIN.toward(C, d, .6)[0] - C).length)
        D.append(dr); R.append(rr)
    for _ in range(4):      # il cuoio è teso: niente bozzi sopra le orecchie
        R = [[max(R[j][i], (R[j][i - 1] + R[j][(i + 1) % N] + R[max(0, j - 1)][i] + R[min(NE - 1, j + 1)][i]) / 4) for i in range(N)] for j in range(NE)]
    P = [[C + D[j][i] * (R[j][i] + .024) for i in range(N)] for j in range(NE)]
    V = [[m.v(p) for p in row] for row in P]
    for j in range(NE - 1):
        for i in range(N):
            k = (i + 1) % N
            seam = i in (0, N - 1) or i in (11, 12, 35, 36) and j > 8
            m.f((V[j][i], V[j][k], V[j + 1][k], V[j + 1][i]), L2 if seam else L1)
    top = m.v(sum(P[-1], Vector()) / N + UP * .002)
    for i in range(N): m.f((V[-1][i], V[-1][(i + 1) % N], top), L1)
    sweep(m, [p - D[0][i] * .008 for i, p in enumerate(P[0])], .014, .014, PELO, seg=8, closed=True)
    for s in (1, -1):       # i laccetti che pendono, con la punta di metallo
        i = 12 if s > 0 else N - 12
        a = P[0][i] + Vector((s * .004, 0, .012))
        pts = chaikin([a, a + Vector((s * .012, -.006, -.03)), a + Vector((s * .01, -.012, -.075))])
        sweep(m, pts, .008, .003, L2, seg=6, normals=[(s, 0, 0)] * len(pts), shape=3)
        blob(m, pts[-1], (.004, 0, 0), (0, .009, 0), (0, 0, .008), STEEL, nu=8, nv=6)
    # gli occhialoni: l'elastico gira tutt'attorno
    env = _env(m)
    giro = []
    for i in range(36):
        a = math.tau * i / 36
        h = env.toward((0, 0, 1.655 + .012 * math.cos(a)), Vector((math.sin(a), -math.cos(a), 0)), .6)
        giro.append((h[0] + h[1] * .003, h[1]))
    sweep(m, [p for p, _ in giro], .011, .004, (.13, .11, .1), seg=6, closed=True, normals=[q for _, q in giro], shape=3)
    for s in (1, -1):
        h = env.toward((s * .056, 0, 1.667), Vector((s * .12, -1, .12)), .6)
        n = (h[1] + Vector((0, -1, 0))).normalized(); c = h[0] + n * .012
        X = UP.cross(n).normalized(); Y = n.cross(X).normalized()
        blob(m, c - n * .008, X * .05, Y * .044, n * .016, (.13, .11, .1), e1=.4, e2=1, nu=20, nv=6)
        torus(m, c + n * .008, n, .041, .0085, GOLD_D, nu=20, nv=6)
        blob(m, c + n * .008, X * .038, Y * .038, n * .008, lambda u, v, w: (.62, .84, .9) if u * .7 + v > .75 else (.2, .36, .42), e1=1, e2=1, nu=20, nv=6)
    make('Acc_Aviatore', m, ('bone', 'head'))


def _env(m):
    """quello che c'è già nella maglia, come superficie dove appoggiarsi"""
    from mathutils.bvhtree import BVHTree
    e = Env([]); m.bm.normal_update()
    e.trees = [BVHTree.FromBMesh(m.bm)]
    return e


def notte():
    """il berretto da notte a righe: il risvolto, la punta che cade su una spalla e il pompon"""
    m = Mesh()
    B, W, FELPA = (.24, .38, .62), (.9, .88, .8), (.93, .91, .85)
    prof = [(1.6, -.004, 1, 0), (1.582, .026, 1, 0), (1.592, .046, 1, 0), (1.62, .05, 1, 0), (1.646, .045, 1, 0), (1.654, .03, 1, 0),
            (1.68, .03, 1, 0), (1.71, .029, .97, 0), (1.74, .027, .9, .002), (1.768, .024, .8, .006), (1.79, .02, .68, .012), (1.806, .014, .5, .02), (1.814, .006, .25, .028)]
    cy, _ = nuovi.lathe(m, prof, lambda j, i: FELPA if j < 5 else (B, W)[j % 2], n=36)
    pts = chaikin([Vector((.0, cy, 1.745)), Vector((.05, cy, 1.83)), Vector((.14, cy, 1.86)), Vector((.235, cy, 1.8)), Vector((.27, cy + .005, 1.7)), Vector((.275, cy + .01, 1.61))], 2)
    r = lambda t: .122 - .096 * t ** .8
    sweep(m, pts, r, r, lambda t, a: (B, W)[int(t * 11) % 2], seg=16)
    e = pts[-1]
    for k in range(3):      # il pompon, tre palle storte una nell'altra: arruffato
        q = Vector((math.cos(k * 2.1), math.sin(k * 2.1), .5 - k * .5)) * .008
        blob(m, e + q + Vector((0, 0, -.018)), (.04, 0, 0), (0, .04, 0), (0, 0, .039), FELPA if k else W, e1=1, e2=1, nu=10, nv=7)
    make('Acc_Notte', m, ('bone', 'head'))


def samovar():
    """il samovar d'oro calcato in testa: pancia, manici, rubinetto davanti e la teiera in cima"""
    m = Mesh()
    G, D, LUCE, OSSO = GOLD, GOLD_D, (.97, .8, .36), (.2, .1, .06)
    # la pancia finisce sopra la testa; poi si stringe nel collo e si riapre nella corona dove sta la teiera
    prof = [(1.602, -.004, 1, 0), (1.588, .024, 1, 0), (1.594, .044, 1, 0), (1.608, .044, 1, 0), (1.618, .038, 1, 0), (1.63, .038, 1, 0),
            (1.655, .048, 1, 0), (1.69, .056, 1, 0), (1.725, .053, 1, 0), (1.76, .034, .97, 0), (1.785, .024, .88, 0), (1.803, .016, .7, 0),
            (1.812, .012, .5, 0), (1.835, .008, .4, 0), (1.85, .01, .42, 0), (1.862, .02, .46, 0), (1.872, .02, .46, 0), (1.874, 0, .3, 0)]
    # a spicchi, come quelli buoni di Tula
    cy, base = nuovi.lathe(m, prof, lambda j, i: D if j in (3, 4, 11, 15) else (G, LUCE)[i % 4 == 1] if 5 <= j <= 10 else G, n=40)
    at = lambda d: max(base, key=lambda b: b[0].dot(d))[1]
    for s in (1, -1):       # i manici
        x = at(Vector((s, 0, 0))) + .054
        pts = chaikin([Vector((s * (x - .01), cy, 1.665)), Vector((s * (x + .045), cy, 1.665)), Vector((s * (x + .055), cy, 1.735)), Vector((s * (x - .012), cy, 1.745))])
        sweep(m, pts, .009, .009, D, seg=8)
        blob(m, (s * (x + .043), cy, 1.7), (.013, 0, 0), (0, .013, 0), (0, 0, .024), OSSO, e1=.7, e2=1, nu=10, nv=6)
    # il rubinetto, con la chiavetta e la goccia
    y = cy - at(Vector((0, -1, 0))) - .048
    blob(m, (0, y, 1.67), (.027, 0, 0), (0, .01, 0), (0, 0, .027), D, e1=.6, e2=1, nu=14, nv=6)
    pts = chaikin([Vector((0, y + .012, 1.67)), Vector((0, y - .055, 1.67)), Vector((0, y - .075, 1.656)), Vector((0, y - .077, 1.625))])
    sweep(m, pts, .016, .016, D, seg=10)
    sweep(m, [Vector((0, y - .04, 1.675)), Vector((0, y - .04, 1.712))], .007, .007, D, seg=6)
    blob(m, (0, y - .04, 1.718), (.032, 0, 0), (0, .009, 0), (0, 0, .01), OSSO, nu=10, nv=6)
    blob(m, (0, y - .077, 1.606), (.007, 0, 0), (0, .007, 0), (0, 0, .011), (.45, .24, .1), e1=1, e2=1, nu=8, nv=6)
    # la teiera di porcellana coi fiori
    T = Vector((0, cy, 1.902)); POR, ROS = (.93, .91, .86), (.74, .1, .12)
    blob(m, T, (.05, 0, 0), (0, .05, 0), (0, 0, .034), lambda u, v, w: ROS if abs(w) < .25 else POR, e1=.9, e2=1, nu=18, nv=9)
    blob(m, T + UP * .034, (.026, 0, 0), (0, .026, 0), (0, 0, .008), ROS, e1=1, e2=1, nu=12, nv=5)
    blob(m, T + UP * .045, (.008, 0, 0), (0, .008, 0), (0, 0, .008), D, e1=1, e2=1, nu=8, nv=6)
    sweep(m, chaikin([T + Vector((.04, 0, -.008)), T + Vector((.07, 0, .004)), T + Vector((.082, 0, .03))]), lambda t: .012 - .006 * t, lambda t: .012 - .006 * t, POR, seg=8)
    sweep(m, chaikin([T + Vector((-.042, 0, .018)), T + Vector((-.08, 0, .022)), T + Vector((-.08, 0, -.014)), T + Vector((-.042, 0, -.016))]), .006, .006, POR, seg=6)
    make('Acc_Samovar', m, ('bone', 'head'))


def baseball():
    """la casacca da baseball: righine blu, l'abbottonatura rossa e il 50 bordato, davanti e più grande sulla schiena"""
    BLU, ROSSO, BOTTONE = (.12, .16, .34), (.68, .1, .11), (.93, .92, .88)
    env = Env(['Maglietta']); m = Mesh()
    def at(x, z, f, up):
        h = env.ray((x, f * .8, z), (0, -f, 0))
        return (h[0] + h[1] * up, h[1]) if h else None
    def nastro(pts, f, w, up, col, closed=False):
        P = [q for q in (at(x, z, f, up) for x, z in pts) if q]
        if len(P) > 2: sweep(m, [p for p, _ in P], w, .0012, col, seg=6, closed=closed, normals=[n for _, n in P], shape=3)
    # righine, abbottonatura, collo e polsini: la maglietta stessa, tagliata dritta e un filo più in fuori
    src = bpy.data.objects['Maglietta']; bm = bmesh.new(); bm.from_mesh(src.data)
    asse, N = Vector((0, .02, 0)), 18
    isole, visti = [], set()
    for v0 in bm.verts:
        if v0 in visti: continue
        pila, isola = [v0], set()
        while pila:
            v = pila.pop()
            if v in isola: continue
            isola.add(v); pila += [e.other_vert(v) for e in v.link_edges]
        visti |= isola; isole.append(isola)
    def pezzo(isola, tagli, colore, lungo=Vector()):     # lungo: da che parte la stoffa non si allarga
        b = bmesh.new(); k = {v: b.verts.new(v.co) for v in isola}
        for f in {f for v in isola for f in v.link_faces}: b.faces.new([k[v] for v in f.verts])
        for co, no in tagli: bmesh.ops.bisect_plane(b, geom=b.verts[:] + b.edges[:] + b.faces[:], plane_co=co, plane_no=no)
        b.normal_update(); nuovi_v = {}
        for f in b.faces:
            col = colore(f.calc_center_median())
            if not col: continue
            for v in f.verts:
                if v not in nuovi_v: nuovi_v[v] = m.v(v.co + (v.normal - lungo * v.normal.dot(lungo)) * .0016)
            m.f([nuovi_v[v] for v in f.verts], col)
        b.free()
    dirs = [Vector((math.cos(math.pi * i / N), math.sin(math.pi * i / N), 0)) for i in range(N)]
    lato = [Vector((-d.y, d.x, 0)) for d in dirs]
    def busto(c):
        if c.z > 1.195: return BLU
        if c.y < 0 and abs(c.x) < .016: return ROSSO if abs(c.x) > .0125 else BOTTONE
        q = c - asse; q.z = 0
        for i, n in enumerate(lato):
            if abs(q.dot(n)) < .003 and not (i == N // 2 and c.y < 0): return BLU
    for isola in isole:
        xs = [v.co.x for v in isola]
        if min(xs) < 0 < max(xs):
            tagli = [(asse + n * s * .003, n) for n in lato for s in (1, -1)] + [((s * x, 0, 0), (1, 0, 0)) for s in (1, -1) for x in (.016, .0125)]
            pezzo(isola, tagli + [((0, 0, 1.195), (0, 0, 1))], busto)
        else:       # la manica: una fascia in fondo (capi.upper, che è un piano di traverso al braccio)
            s = 1 if max(xs) > 0 else -1
            up = lambda c: (abs(c.x) - .3) * .06 + c.y * .03 - (c.z - 1.12) * .24
            fondo = max(up(v.co) for v in isola) - .0085
            n = Vector((s * .06, .03, -.24)); o = Vector((s * .3, 0, 1.12))
            pezzo(isola, [(o + n * (fondo / n.length_squared), n)], lambda c: BLU if up(c) > fondo else None, n.normalized())
    bm.free()
    for z in (.84, .9, 1.09, 1.14, 1.18):
        q = at(0, z, -1, .003)
        if q: blob(m, q[0], (.0085, 0, 0), (0, .0035, 0), (0, 0, .0085), BLU, e1=.6, e2=1, nu=10, nv=5)
    cinque = [(1, 1.4), (-.9, 1.4), (-.9, .25), (.5, .25), (1, -.2), (1, -.95), (.5, -1.4), (-.5, -1.4), (-1, -.95), (-1, -.7)]
    zero = [(.5, 1.4), (-.5, 1.4), (-1, .9), (-1, -.9), (-.5, -1.4), (.5, -1.4), (1, -.9), (1, .9)]
    def fitto(pts, closed):     # gli angoli restano angoli, i lati seguono la pancia
        pts = pts + pts[:1] if closed else pts
        out = []
        for (a, b), (c, d) in zip(pts, pts[1:]):
            n = max(2, round(math.hypot(c - a, d - b) / .3))
            out += [(a + (c - a) * k / n, b + (d - b) * k / n) for k in range(n)]
        return out if closed else out + [pts[-1]]
    for f, cz, k in ((-1, .995, .036), (1, 1.045, .056)):
        for cifra, dx, chiusa in ((cinque, -1.5, False), (zero, 1.5, True)):
            pts = [((x + dx) * k * -f, cz + z * k) for x, z in fitto(cifra, chiusa)]
            nastro(pts, f, .43 * k, .003, BLU, chiusa)
            nastro(pts, f, .3 * k, .0046, ROSSO, chiusa)
    make('Stampa_Baseball', m, ('surface', ['Maglietta']))


def antenna():
    """l'antenna a baffo del televisore, legata in testa con la sua fascia: la base di bachelite, i due baffi a cannocchiale, l'anello, la stagnola e il filo"""
    m = Mesh()
    PLAST, PLAST_L, FASCIA, ACCIAIO, STAGNOLA = (.17, .1, .065), (.08, .075, .075), (.33, .3, .26), (.66, .67, .68), (.6, .61, .63)
    OSSO = (.86, .82, .7)
    C = Vector((0, 0, 1.56))
    testa = Env(['_testa_neutra', 'Corpo', 'Acc_Capelli_Sotto'])
    def su(d, up):
        h = testa.toward(C, Vector(d).normalized(), .6)
        return h[0] + h[1] * up, h[1]
    # la fascia, da un orecchio all'altro
    P = [su((math.sin(a), 0, math.cos(a)), .004) for a in [math.radians(-88 + 176 * i / 28) for i in range(29)]]
    sweep(m, [p for p, _ in P], .019, .005, FASCIA, seg=8, normals=[n for _, n in P], shape=3)
    top = su((0, 0, 1), .002)[0]
    # lo zoccolo, con la manopola
    # di bachelite marrone, bombato, con la mascherina d'ottone e la manopola graduata
    blob(m, top + UP * .008, (.094, 0, 0), (0, .066, 0), (0, 0, .014), PLAST_L, e1=.4, e2=.75, nu=24, nv=6)
    blob(m, top + UP * .026, (.086, 0, 0), (0, .058, 0), (0, 0, .03), PLAST, e1=.7, e2=.75, nu=24, nv=10)
    F = Vector((0, -.052, .026))
    blob(m, top + F, (.05, 0, 0), (0, .007, 0), (0, 0, .017), GOLD_D, e1=.35, e2=1, nu=18, nv=6)
    blob(m, top + F + Vector((0, -.009, 0)), (.0145, 0, 0), (0, .009, 0), (0, 0, .0145), PLAST_L, e1=.6, e2=1, nu=14, nv=7)
    sweep(m, [top + F + Vector((0, -.018, .001)), top + F + Vector((0, -.018, .012))], .0016, .0016, OSSO, seg=5)
    for s in (-1, 1):
        for k in range(3): blob(m, top + F + Vector((s * (.022 + k * .009), -.006, 0)), (.0014, 0, 0), (0, .002, 0), (0, 0, .004 + k * .002), OSSO, nu=6, nv=4)
    # l'anello per il secondo canale, su due piedini
    torus(m, top + Vector((0, .012, .128)), (0, 1, .12), .062, .0042, ACCIAIO, nu=32, nv=7)
    for s in (1, -1): sweep(m, [top + Vector((s * .014, .012, .048)), top + Vector((s * .017, .013, .07))], .0042, .0042, ACCIAIO, seg=7)
    for s, ang, L in ((1, 47, .4), (-1, 56, .35)):     # storti, come li lasciava la nonna
        a = math.radians(ang)
        d = Vector((s * math.sin(a), .1 * s, math.cos(a))).normalized()
        o = top + Vector((s * .052, 0, .046))
        blob(m, o, (.016, 0, 0), (0, .016, 0), (0, 0, .015), PLAST_L, e1=.8, e2=1, nu=12, nv=6)
        t0 = 0
        for t1, r in ((.4, .0078), (.72, .0058), (1, .0038)):
            sweep(m, [o + d * L * t0, o + d * L * t1], r, r, ACCIAIO, seg=8)
            t0 = t1 - .01
        e = o + d * L
        blob(m, e, (.0095, 0, 0), (0, .0095, 0), (0, 0, .0095), ACCIAIO, e1=1, e2=1, nu=10, nv=6)
        if s > 0:       # la palla di stagnola in cima, per prendere il primo canale
            import random
            R = random.Random(8)
            for k in range(7):
                q = Vector((R.uniform(-1, 1), R.uniform(-1, 1), R.uniform(-1, 1))) * .014
                X = Vector((R.uniform(-1, 1), R.uniform(-1, 1), R.uniform(-1, 1))).normalized(); Y = X.orthogonal().normalized(); Z = X.cross(Y)
                blob(m, e + q - d * .012, X * .022, Y * .014, Z * .018, STAGNOLA if k % 3 else (.42, .43, .46), e1=.35, e2=.35, nu=7, nv=5)
    # la piattina che scende dietro la nuca
    pts = [top + Vector((0, .05, .02))] + [su((0, math.sin(a), math.cos(a)), .006)[0] for a in [math.radians(g) for g in (30, 45, 60, 75, 90, 104)]]
    e = pts[-1]
    pts = chaikin(pts + [e + Vector((.012, .014, -.05)), e + Vector((.03, .02, -.085))])
    sweep(m, pts, .007, .0025, (.34, .2, .11), seg=6, normals=[(0, 1, .2)] * len(pts), shape=3)
    blob(m, pts[-1], (.012, 0, 0), (0, .007, 0), (0, 0, .013), PLAST, nu=10, nv=6)
    make('Acc_Antenna', m, ('bone', 'head'))


def the_shoes():
    """«The shoes»: le stringate lunghe di pelle verde oliva consumata, coi calzini lilla tirati sopra ai pantaloni"""
    PELLE, CHIARA, SCURA = (.17, .175, .115), (.215, .22, .148), (.105, .105, .075)
    SUOLA, STRINGA = (.07, .055, .045), (.05, .05, .045)
    LILLA, LILLA_S = (.56, .37, .55), (.47, .29, .46)
    HEEL, TOE = .108, -.325
    env = Env(['Pantaloni_Jeans']); parts = []
    for s, sd in ((1, 'L'), (-1, 'R')):
        m = Mesh()
        # lunghe e dritte, con la punta larga e squadrata
        half = lambda t: .062 + .031 * math.sin(math.pi * min(1, t * 1.15)) ** .8 if t < .6 else .0885 - .024 * ((t - .6) / .4) ** 1.6
        def top(t):
            k = min(1.0, max(0.0, (t - .18) / .52)); k = k * k * (3 - 2 * k)
            return .132 - .06 * k - .012 * max(0, t - .7) / .3
        def pelle(t, a):
            if t < .13: return SCURA                                    # il rinforzo del tallone
            if .84 < t < .87: return SCURA                              # la cucitura della mascherina
            if .62 < t < .82 and .95 < a < 1.5: return CHIARA           # il lucido, consumato
            return PELLE
        nuovi.shoe(m, s, HEEL, TOE, half, top, pelle, SUOLA, .02)
        up = lambda t, x: Vector((s * .13 + x, HEEL + (TOE - HEEL) * t, top(t) - 7 * x * x + .002))
        # la linguetta e le due falde degli occhielli, che si aprono verso la caviglia
        blob(m, up(.53, 0), (.017, 0, 0), (0, .05, -.013), (0, .001, .004), SCURA, e1=.4, e2=.5, nu=12, nv=5)
        for q in (1, -1):
            sweep(m, [up(.42 + .28 * k / 6, q * (.027 - .009 * k / 6)) for k in range(7)], .011, .0035, PELLE, seg=6, normals=[(0, -.2, 1)] * 7, shape=3)
        for k in range(5):
            t = .45 + .05 * k; w = .024 - .0018 * k
            sweep(m, [up(t, -w), up(t + .006, 0) + Vector((0, 0, .006)), up(t, w)], .0032, .003, STRINGA, seg=5)
        for q in (1, -1):                                               # il fiocco, basso
            p = up(.45, 0) + Vector((0, 0, .008))
            sweep(m, chaikin([p, p + Vector((q * .02, .006, .005)), p + Vector((q * .034, -.004, -.004)), p + Vector((q * .02, -.012, 0)), p]), .0024, .0024, STRINGA, seg=5)
        parts.append(make('_t' + sd, m, ('bone', 'foot.' + sd)))
        # il calzino: dalla scarpa a mezzo polpaccio, con le grinze e il bordo a coste
        g = Mesh()
        zs = [.1, .13, .155, .172, .19, .208, .226, .245, .262, .285]
        rings = [nuovi.leg_ring(env, s, max(z, .16), .006 + (.004 if k in (3, 5) else 0)) for k, z in enumerate(zs)]
        for k, (r, z) in enumerate(zip(rings, zs)):
            c = sum(r, Vector()) / len(r)
            for i, p in enumerate(r):
                p.z = z + (.004 * math.sin(i * 1.1 + k) if 1 < k < 7 else 0)
                if k < 2: p.x, p.y = c.x + (p.x - c.x) * (.8 + .12 * k), c.y + (p.y - c.y) * (.8 + .12 * k)
        nuovi.tube(g, rings, lambda k, i: LILLA_S if k in (3, 5) or k == 8 and i % 2 else LILLA)
        cen = sum(rings[-1], Vector()) / len(rings[-1])
        sweep(g, rings[-1], .005, .004, LILLA_S, seg=6, closed=True, normals=[(p - cen).normalized() for p in rings[-1]])
        parts.append(make('_c' + sd, g, ('surface', ['Pantaloni_Jeans'])))
    join(parts, 'Scarpe_Theshoes')


def giornale():
    """il cappello di carta di giornale dei muratori: una barchetta piegata, col risvolto a punta e la stampa sbiadita"""
    CARTA, OMBRA, GRIGIO, NERO_G = (.69, .65, .53), (.55, .51, .41), (.46, .43, .37), (.15, .14, .13)
    m = Mesh(); N, NR = 72, 16
    ys = [acc.SKIN.toward((0, 0, 1.6), Vector((0, s, 0)), .6)[0].y for s in (-1, 1)]
    cy = sum(ys) / 2; C = Vector((0, cy, 1.6))
    D = [Vector((math.sin(math.tau * i / N), -math.cos(math.tau * i / N), 0)) for i in range(N)]
    R = [(acc.SKIN.toward(C, d, .6)[0] - C).length for d in D]
    Y = max(R) + .08
    def fuori(p, gap):      # la carta non entra mai nella testa
        q = Vector(p) - C; h = acc.SKIN.toward(C, q, .6)
        return Vector(p) if not h or q.length > (h[0] - C).length + gap else C + q.normalized() * ((h[0] - C).length + gap)
    def telo(z0, alto, gap, stringe, col, rows):
        V = []
        for j in range(rows + 1):
            t = j / rows; V.append([])
            for i, d in enumerate(D):
                x, y = d.x * (R[i] + gap), d.y * (R[i] + gap + .075 * abs(d.y) ** 7)     # le due punte, davanti e dietro
                top = alto(abs(y) / Y)
                V[-1].append(m.v(fuori((x * (1 - stringe * t ** 1.6), cy + y, z0 + (top - z0) * t), gap * .7)))
        for j in range(rows):
            for i in range(N):
                k = (i + 1) % N
                m.f((V[j][i], V[j][k], V[j + 1][k], V[j + 1][i]), col(i, j))
        return V
    rnd = __import__('random').Random(5)
    def pagina(i, j):       # le colonne di piombo, una fotografia nera e i titoletti
        c, r = divmod(i, 9)
        if r in (0, 8): return CARTA
        if c in (1, 6) and 6 <= j <= 9 and r < 6: return NERO_G if (i * 7 + j * 5) % 11 else GRIGIO
        if j % 7 == 5: return NERO_G if r < 6 else CARTA
        return GRIGIO if j % 2 and (r < 7 or c % 2) else CARTA
    # la cupola: due falde che si chiudono in una piega da davanti a dietro
    V = telo(1.612, lambda q: 1.925 - .2 * min(1, q) ** 1.05, .016, .97, pagina, NR)
    for i in range(N // 2): m.f(list(dict.fromkeys((V[-1][i], V[-1][i + 1], V[-1][N - i - 1], V[-1][-i]))), CARTA)
    # il risvolto: più alto sui fianchi, a punta; colonne di righe grigie e, sui fianchi, un titolone nero
    def stampa(i, j):
        fianco = min(abs(i - N // 4), abs(i - 3 * N // 4))
        if j in (0, 9): return CARTA
        if fianco < 9 and j in (5, 6): return NERO_G if fianco % 3 and rnd.random() < .9 else CARTA
        return GRIGIO if j % 2 and i % 8 not in (0, 7) and rnd.random() < .85 else CARTA
    W = telo(1.596, lambda q: 1.735 - .1 * min(1, q) ** 1.1, .03, .02, stampa, 10)
    for i in range(N):      # lo spessore del risvolto, sotto e sopra
        k = (i + 1) % N
        m.f((W[0][i], V[0][i], V[0][k], W[0][k]), OMBRA)
        m.f((W[-1][i], W[-1][k], V[5][k], V[5][i]), OMBRA)
    make('Acc_Giornale', m, ('bone', 'head'), smooth=False)


def toppa():
    """la maglietta da lavoro: due toppe cucite a mano, davanti e sulla schiena, e gli schizzi di vernice"""
    env = Env(['Maglietta']); m = Mesh(); rnd = __import__('random').Random(9)
    CALCE, VERDE, FILO = (.86, .85, .8), (.16, .36, .3), (.88, .84, .7)
    def at(x, z, f, up=.0025):
        h = env.ray((x, f * .8, z), (0, -f, 0))
        return h[0] + h[1] * up if h else None
    def pezza(cx, cz, w, h, giro, f, c1, c2):
        n = 10; ca, sa = math.cos(giro), math.sin(giro)
        q = lambda u, v, up=.003: at(cx + u * w * ca - v * h * sa, cz + u * w * sa + v * h * ca, f, up)
        G = [[q(-1 + 2 * i / n, -1 + 2 * j / n) for i in range(n + 1)] for j in range(n + 1)]
        if any(p is None for r in G for p in r): raise RuntimeError('toppa fuori dalla maglietta')
        V = [[m.v(p) for p in r] for r in G]
        for j in range(n):
            for i in range(n): m.f((V[j][i], V[j][i + 1], V[j + 1][i + 1], V[j + 1][i]), c1 if i % 5 < 3 and j % 5 < 3 else c2)
        # i punti: storti, a cavallo del bordo
        for lato in range(4):
            for k in range(5):
                t = -.85 + 1.7 * k / 4 + rnd.uniform(-.06, .06)
                a, b = ((t, .86), (t + .08, 1.16)) if lato < 2 else ((.86, t), (1.16, t + .08))
                s = -1 if lato % 2 else 1
                A, B = (((a[0], a[1] * s), (b[0], b[1] * s)) if lato < 2 else ((a[0] * s, a[1]), (b[0] * s, b[1])))
                P = [q(*A, .005), q(*B, .004)]
                if all(P): sweep(m, P, .0028, .0016, FILO, seg=5)
    def schizzo(x, z, r, f, c, cola=0):
        n = 14; raggi = [r * rnd.uniform(.72, 1.15) for _ in range(n)]
        o = at(x, z, f)
        ring = [at(x + raggi[i] * math.cos(math.tau * i / n), z + raggi[i] * math.sin(math.tau * i / n) * (1 + cola * (math.sin(math.tau * i / n) < -.9)), f) for i in range(n)]
        if o is None or None in ring: return
        cv = m.v(o); rv = [m.v(p) for p in ring]
        for i in range(n): m.f((cv, rv[i], rv[(i + 1) % n]), c)
    pezza(.062, .97, .045, .05, .12, -1, (.5, .27, .2), (.38, .2, .16))
    pezza(-.07, .93, .075, .07, -.15, 1, (.27, .33, .45), (.36, .42, .52))
    for x, z, r, c, k in ((-.05, 1.07, .02, CALCE, 1.6), (-.022, 1.035, .009, CALCE, 0), (-.085, 1.02, .011, CALCE, 0), (.02, 1.1, .008, VERDE, 0),
                          (-.035, .93, .016, VERDE, 1.2), (-.06, .9, .007, VERDE, 0), (.012, .885, .012, CALCE, .8), (.105, 1.08, .012, CALCE, 1.4)):
        schizzo(x, z, r, -1, c, k)
    for x, z, r, c, k in ((.08, 1.1, .022, CALCE, 1.5), (.045, 1.06, .009, CALCE, 0), (.1, .95, .013, VERDE, 1), (-.03, 1.09, .01, VERDE, 0)):
        schizzo(x, z, r, 1, c, k)
    make('Stampa_Toppa', m, ('surface', ['Maglietta']))


def build():
    acc.SKIN = acc.skin()
    palla8(); aviatore(); notte(); samovar(); baseball(); antenna(); the_shoes(); giornale(); toppa()
    for o in bpy.data.collections['Vestiti'].objects: o.data.name = o.name
