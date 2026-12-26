# I capi che si comprano dopo un achievement (Phil, 26 dicembre): la stampa della palla 8 per la maglietta e tre cappelli,
# la cuffia da aviatore, il berretto da notte e il samovar d'oro. Colori fissi.
import bpy, math, sys, os
sys.path.insert(0, os.path.dirname(__file__))
from mathutils import Vector
from forme import Mesh, Env, sweep, torus, blob, chaikin
import accessori as acc
import nuovi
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


def build():
    acc.SKIN = acc.skin()
    palla8(); aviatore(); notte(); samovar()
    for o in bpy.data.collections['Vestiti'].objects: o.data.name = o.name
