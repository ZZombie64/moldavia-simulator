# I capi del 22 dicembre (Phil: due nuovi per tipo), in tema nozze moldave: cușma e paglia, bundiță e abito, tuta a tre
# righe e gessato, scarpe a punta e stivali, garofano e barba, camicia ricamata e cravatta, prosop e covrigi, bracciale
# e manopole. Colori fissi, tranne Giacca_Abito che si tinge come le altre giacche. Si fanno per ultimi: si appoggiano
# su corpo, vestiti e pantaloni già fatti.
import bpy, math, random, sys, os
sys.path.insert(0, os.path.dirname(__file__))
from mathutils import Vector
from guscio import join, paint, set_material
from forme import Mesh, Env, sweep, torus, blob, chaikin
import accessori as acc
import capi, scarpe
from accessori import make, mat, UP, GOLD, GOLD_D, BLACK
from dettagli import rim, front, back, merge, patch

RED = (0.74, 0.1, 0.12)
INK = (0.09, 0.08, 0.1)
CREAM = (0.93, 0.89, 0.78)
GREEN = (0.2, 0.42, 0.18)
WHITE = (0.94, 0.93, 0.9)
SURF = 'surface'


# ------------------------------------------------------------------ in testa
def lathe(m, profile, col, n=36, wob=None):
    """gira attorno alla testa: profile = [(z, quanto più largo della testa, scala, dx)]; col(j, i)"""
    z0 = 1.6
    ys = [acc.SKIN.toward((0, 0, z0), Vector((0, s, 0)), 0.6)[0].y for s in (-1, 1)]
    cy = sum(ys) / 2
    base = []
    for i in range(n):
        a = 2 * math.pi * i / n
        d = Vector((math.sin(a), -math.cos(a), 0))
        h = acc.SKIN.toward((0, cy, z0), d, 0.6)
        base.append((d, (Vector((h[0].x, h[0].y - cy, 0))).length))
    rows = []
    for j, (z, dr, k, dx) in enumerate(profile):
        w = [wob(j, i) if wob else 0 for i in range(n)]
        rows.append([m.v(Vector((dx, cy, z + w[i] * 0.5)) + d * max(0.001, r * k + dr + w[i])) for i, (d, r) in enumerate(base)])
    for j in range(len(rows) - 1):
        for i in range(n):
            m.f((rows[j][i], rows[j][(i + 1) % n], rows[j + 1][(i + 1) % n], rows[j + 1][i]), col(j, i))
    top = m.v((profile[-1][3], cy, profile[-1][0] + 0.004))
    for i in range(n): m.f((rows[-1][i], rows[-1][(i + 1) % n], top), col(len(rows) - 1, i))
    return cy, base


def cusma():
    """la cușma: il cappello a cono di agnello riccio, con la punta che pende da un lato"""
    m = Mesh(); rnd = random.Random(7)
    prof = [(1.585, -0.004, 1, 0), (1.575, 0.03, 1, 0), (1.6, 0.05, 1, 0), (1.64, 0.052, 1, 0), (1.68, 0.043, 1, 0), (1.72, 0.037, .97, 0),
            (1.76, 0.03, .9, .004), (1.8, 0.024, .8, .01), (1.84, 0.02, .67, .018), (1.875, 0.018, .52, .028), (1.905, 0.015, .37, .042),
            (1.925, 0.012, .22, .056), (1.93, 0.006, .09, .066)]
    wob = lambda j, i: 0 if j < 1 else rnd.uniform(-0.007, 0.008)
    tones = [(0.13, 0.11, 0.1), (0.18, 0.155, 0.14), (0.23, 0.2, 0.18)]
    lathe(m, prof, lambda j, i: tones[rnd.randrange(3)], n=40, wob=wob)
    make('Acc_Cusma', m, ('bone', 'head'))


def paglia():
    """il cappello di paglia della festa: tesa larga, nastro rosso, un fiore di campo"""
    m = Mesh()
    S1, S2, S3 = (0.86, 0.71, 0.4), (0.78, 0.62, 0.32), (0.68, 0.52, 0.25)
    prof = [(1.622, -0.004, 1, 0), (1.605, 0.03, 1, 0), (1.598, 0.065, 1, 0), (1.596, 0.1, 1, 0), (1.601, 0.135, 1, 0), (1.614, 0.158, 1, 0),
            (1.63, 0.157, 1, 0), (1.622, 0.133, 1, 0), (1.619, 0.1, 1, 0), (1.621, 0.065, 1, 0), (1.626, 0.03, 1, 0),
            (1.634, 0.019, 1, 0), (1.645, 0.02, 1, 0), (1.68, 0.017, 1, 0), (1.71, 0.014, .98, 0), (1.74, 0.012, .95, 0), (1.77, 0.01, .92, 0),
            (1.787, 0.006, .84, 0), (1.792, 0, .6, 0), (1.786, 0, .3, 0)]
    cy, base = lathe(m, prof, lambda j, i: RED if j in (12,) else ((S1, S2)[(i + j) % 2] if j != 5 else S3), n=44)
    d, r = base[8]
    P = Vector((0, cy, 1.665)) + d * (r + 0.024)
    side_ = d.cross(UP)
    for k in range(6):
        a = k * math.pi / 3
        q = side_ * math.cos(a) + UP * math.sin(a)
        blob(m, P + q * 0.017 + d * 0.003, q * 0.013, d.cross(q) * 0.008, d * 0.004, WHITE, nu=8, nv=4)
    blob(m, P + d * 0.007, side_ * 0.008, UP * 0.008, d * 0.005, (0.95, 0.72, 0.12), nu=8, nv=4)
    make('Acc_Paglia', m, ('bone', 'head'))


# ------------------------------------------------------------------ giacche
def flower(m, h, r, petal, heart, leaves=True):
    """un fiore ricamato in rilievo sulla stoffa: h = (punto, normale)"""
    P, n = h[0] + h[1] * 0.003, h[1]
    X = n.cross(UP).normalized(); Y = n.cross(X).normalized()
    for k in range(5):
        a = math.pi / 2 + k * math.tau / 5
        q = X * math.cos(a) + Y * math.sin(a)
        blob(m, P + q * r * .6, q * r * .5, n.cross(q) * r * .34, n * 0.0025, petal, nu=8, nv=4)
    blob(m, P + n * 0.002, X * r * .28, Y * r * .28, n * 0.003, heart, nu=8, nv=4)
    if leaves:
        for s in (-1, 1):
            q = (X * s + Y * -.7).normalized()
            blob(m, P + q * r * 1.3, q * r * .5, n.cross(q) * r * .2, n * 0.002, GREEN, nu=8, nv=4)


def bundita():
    """la bundiță: il gilet di pecora ricamato, bordato di pelo. Senza maniche: sotto si vede la camicia"""
    FUR = (0.2, 0.14, 0.1)
    HIDE = (0.88, 0.81, 0.66)
    mt = mat()
    o = capi.ring_torso('Giacca_Bundita', 0.019, 0.05, open_w=0.085)
    paint(o, lambda c, n: HIDE); set_material(o, mt)
    env = Env(['Giacca_Bundita'])
    m = Mesh()
    for s in (1, -1):
        for x, z, r in ((0.145, 1.09, .024), (0.15, 1.0, .03), (0.145, 0.9, .024)):
            h = env.ray((s * x, -0.7, z), (0, 1, 0))
            if h: flower(m, h, r, RED if r > .025 else (0.82, 0.3, 0.1), (0.95, 0.75, 0.2))
        # il tralcio che li unisce
        line = [env.ray((s * (0.145 + .012 * math.sin(k * 1.1)), -0.7, 0.86 + k * 0.0145), (0, 1, 0)) for k in range(19)]
        line = [h for h in line if h]
        sweep(m, [h[0] + h[1] * 0.0015 for h in line], 0.0028, 0.0018, GREEN, seg=5, normals=[h[1] for h in line])
    for x, z, r in ((0, 1.02, .042), (-.085, .96, .028), (.085, .96, .028), (-.075, 1.1, .024), (.075, 1.1, .024), (0, .9, .026)):
        h = env.ray((x, 0.7, z), (0, -1, 0))
        if h: flower(m, h, r, RED if r > .03 or x == 0 else (0.82, 0.3, 0.1), (0.95, 0.75, 0.2))
    emb = make('_ricamo', m, (SURF, ['Giacca_Bundita']))
    parts = [rim(o, 'bu_col', capi.collar, 0.02, FUR, mt), rim(o, 'bu_orlo', capi.hem, 0.019, FUR, mt),
             rim(o, 'bu_ap', capi.opening(0.085), 0.017, FUR, mt)]
    merge(o, parts + [emb])


def abito():
    """la giacca dell'abito buono: revers larghi lucidi, tasche, fazzoletto nel taschino, bottoni"""
    J = capi.JACKET
    def d(o, mt, w, drop):
        n = o.name
        return capi.lapels(o, mt, w + 0.016, n, z0=0.93, wt=0.08, k=0.55) + [
            rim(o, n + '_col', capi.collar, 0.012, capi.shade(J, 0.6), mt),
            rim(o, n + '_pol', capi.cuff, 0.008, capi.shade(J, 0.8), mt),
            rim(o, n + '_orlo', capi.hem, 0.008, capi.shade(J, 0.8), mt),
            capi.flap(o, mt, n + '_t1', 0.12, 0.22, 0.86, 0.885, capi.shade(J, 0.7), 0.005),
            capi.flap(o, mt, n + '_t2', -0.22, -0.12, 0.86, 0.885, capi.shade(J, 0.7), 0.005),
            capi.flap(o, mt, n + '_tp', 0.17, 0.225, 1.035, 1.047, capi.shade(J, 0.6), 0.004),
            patch(o, n + '_faz', lambda u, v: front(0.178 + 0.04 * u, 1.045 + v * (0.012 + 0.02 * abs(math.sin(u * math.pi * 1.5)))),
                  lambda u, v: 0.005, WHITE, mt, nu=8, nv=3)] + [
            capi.ball(o, f'{n}_b{i}', bottone(o, z), (0.011, 0.005, 0.011), GOLD_D, mt) for i, z in enumerate((0.85, 0.905))]
    def bottone(o, z):
        h = Env([o.name]).ray((-0.104, -0.7, z), (0, 1, 0))
        return h[0] + h[1] * 0.004
    capi.jacket(mat(), 'Giacca_Abito', 0.021, drop=0.085, open_w=0.07, extra=d)


# ------------------------------------------------------------------ pantaloni: quello che cambia sopra i jeans tinti
def righe():
    """tre righe bianche lungo il fianco, dalla vita alla caviglia"""
    env = Env(['Pantaloni_Jeans']); m = Mesh()
    for s in (1, -1):
        for dy in (-0.021, 0, 0.021):
            hs = [env.ray((s * 0.6, dy, 0.158 + 0.0275 * k), (-s, 0, 0)) for k in range(23)]
            hs = [h for h in hs if h and h[0].x * s > 0.05]
            sweep(m, [h[0] + h[1] * 0.0015 for h in hs], 0.0062, 0.0022, WHITE, seg=6, normals=[h[1] for h in hs], shape=3)
    make('Pantaloni_Righe', m, (SURF, ['Pantaloni_Jeans']))


def gessato():
    """le righine del gessato davanti e dietro, e la piega stirata"""
    env = Env(['Pantaloni_Jeans']); m = Mesh()
    for s in (1, -1):
        for f in (-1, 1):
            for x in (0.055, 0.083, 0.111, 0.139, 0.167, 0.195):
                fold = f < 0 and abs(x - 0.139) < 0.001
                hs = [env.ray((s * x, f * 0.7, 0.16 + 0.0313 * k), (0, -f, 0)) for k in range(21)]
                run = []
                for h in hs + [None]:
                    if h and h[1].y * f > 0.35: run.append(h); continue
                    if len(run) > 2:
                        sweep(m, [q[0] + q[1] * (0.002 if fold else 0.0008) for q in run], 0.0032 if fold else 0.0016, 0.0035 if fold else 0.0014,
                              (0.3, 0.3, 0.36) if fold else (0.62, 0.62, 0.68), seg=4, normals=[q[1] for q in run])
                    run = []
    make('Pantaloni_Gessato', m, (SURF, ['Pantaloni_Jeans']))


# ------------------------------------------------------------------ scarpe (al posto di quelle da ginnastica)
def shoe(m, s, heel_y, toe_y, half, top, col, sole_col, heel_h):
    """una scarpa: half(t) mezza larghezza, top(t) altezza della tomaia, dal tallone (t = 0) alla punta"""
    cx, N, K = s * 0.13, 26, 20
    base = lambda t: 0.012 + heel_h * max(0.0, 1 - t / 0.55) ** 1.5       # la suola sale verso il tallone
    rows, soles = [], []
    for k in range(N + 1):
        t = k / N; y = heel_y + (toe_y - heel_y) * t
        end = max(0.0, 1 - abs(2 * t - 1) ** 14) ** 0.4
        w = half(t) * (0.25 + 0.75 * end); z0 = base(t) + 0.008; h = max(0.012, (top(t) - z0) * (0.4 + 0.6 * end))
        ring, sl = [], []
        for a in range(K):
            th = math.tau * a / K; c, sn = math.cos(th), math.sin(th)
            ring.append(m.v((cx + w * math.copysign(abs(c) ** .85, c), y, z0 + h / 2 + h / 2 * math.copysign(abs(sn) ** (.8 if sn > 0 else .3), sn))))
            sl.append(m.v((cx + (w + .005) * math.copysign(abs(c) ** .5, c), y, base(t) + .007 * math.copysign(abs(sn) ** .3, sn))))
        rows.append(ring); soles.append(sl)
    for R, cf in ((rows, col), (soles, lambda t, a: sole_col)):
        for k in range(N):
            for a in range(K):
                m.f((R[k][a], R[k][(a + 1) % K], R[k + 1][(a + 1) % K], R[k + 1][a]), cf(k / N, math.tau * (a + .5) / K))
        for e in (0, -1): m.f(R[e], cf(-e, 0))
    # il tacco
    blob(m, (cx, heel_y - 0.036, base(0.1) / 2), (half(0.1) * .92, 0, 0), (0, 0.036, 0), (0, 0, base(0.1) / 2 + .002), sole_col, e1=.15, e2=.35, nu=16, nv=6)


def leg_ring(env, s, z, off, n=22):
    j = bpy.data.objects['Pantaloni_Jeans']
    vs = [j.matrix_world @ v.co for v in j.data.vertices]
    vs = [p for p in vs if p.x * s > 0 and abs(p.z - z) < 0.03]
    cx = sum(p.x for p in vs) / len(vs); cy = sum(p.y for p in vs) / len(vs)
    out = []
    for i in range(n):
        a = math.tau * i / n; d = Vector((math.cos(a), math.sin(a), 0))
        far = min(0.25, abs(cx) / -(d.x * s)) if d.x * s < 0 else 0.25
        h = env.toward((cx, cy, z), d, far)
        r = (Vector((h[0].x - cx, h[0].y - cy, 0))).length if h else 0.07
        out.append(Vector((cx, cy, z)) + d * (r + off))
    return out


def tube(m, rings, col):
    V = [[m.v(p) for p in r] for r in rings]
    for k in range(len(V) - 1):
        for i in range(len(V[0])):
            j = (i + 1) % len(V[0])
            m.f((V[k][i], V[k][j], V[k + 1][j], V[k + 1][i]), col(k, i))


def punta():
    """le scarpe nere di vernice a punta, con la fibbia d'oro e il calzino bianco"""
    parts = []
    for s, sd in ((1, 'L'), (-1, 'R')):
        m = Mesh()
        half = lambda t: 0.06 + 0.026 * math.sin(math.pi * min(1, t * 1.35)) ** .8 if t < .55 else 0.0835 * (1 - ((t - .55) / .45) ** 1.7 * .8)
        def top(t):
            k = min(1.0, max(0.0, (t - 0.2) / 0.5)); k = k * k * (3 - 2 * k)
            return 0.128 - 0.062 * k - 0.014 * max(0, t - .7) / .3
        shine = lambda t, a: (0.42, 0.42, 0.47) if (.62 < t < .9 and .9 < a < 1.35) else (0.07, 0.065, 0.075)
        shoe(m, s, 0.105, -0.315, half, top, shine, (0.16, 0.1, 0.07), 0.026)
        y = 0.105 - 0.42 * 0.47
        z = top(.47)
        blob(m, (s * .13, y, z + .001), (.045, 0, 0), (0, .02, -.004), (0, .001, .006), (0.07, 0.065, 0.075), e1=.3, e2=.3)
        torus(m, (s * .13, y, z + .008), (0, -.25, 1), .015, .0035, GOLD, nu=16, nv=6, u_dir=(1, 0, 0), stretch=1.5)
        cx, cy, r = scarpe.ankle(s)
        R0 = max(.035, r - .006)
        tube(m, [[Vector((cx + R0 * math.cos(math.tau * i / 18), cy + R0 * math.sin(math.tau * i / 18), z)) for i in range(18)] for z in (.08, .13, .19)], lambda k, i: WHITE)
        parts.append(make('_p' + sd, m, ('bone', 'foot.' + sd)))
    join(parts, 'Scarpe_Punta')


def stivali():
    """gli stivali di cuoio alti fin sotto al ginocchio, sopra i pantaloni"""
    L, D = (0.3, 0.17, 0.09), (0.2, 0.11, 0.06)
    env = Env(['Pantaloni_Jeans']); parts = []
    for s, sd in ((1, 'L'), (-1, 'R')):
        m = Mesh()
        half = lambda t: 0.074 + 0.032 * math.sin(math.pi * min(1, t * 1.2)) ** .8
        def top(t):
            k = min(1.0, max(0.0, (t - 0.25) / 0.6)); k = k * k * (3 - 2 * k)
            return 0.165 - 0.075 * k
        shoe(m, s, 0.11, -0.275, half, top, lambda t, a: D if t > .8 or t < .1 else L, (0.1, 0.08, 0.07), 0.024)
        parts.append(make('_s' + sd, m, ('bone', 'foot.' + sd)))
        g = Mesh()
        zs = [.135, .16, .19, .22, .25, .28, .31, .34, .365]
        rings = [leg_ring(env, s, max(z, .16), .015 + (.004 * math.sin(k * 2.4) if 0 < k < 4 else 0)) for k, z in enumerate(zs)]
        for r, z in zip(rings, zs):
            for p in r: p.z = z
        for p in rings[-1]: p.z = .365 + .02 * max(0, -(p.y - sum(q.y for q in rings[-1]) / len(rings[-1])) / .09)    # più alti davanti
        tube(g, rings, lambda k, i: D if k == 7 else L)
        top_ = rings[-1]
        cen = sum(top_, Vector()) / len(top_)
        sweep(g, top_, .008, .005, D, seg=6, closed=True, normals=[(p - cen).normalized() for p in top_])
        parts.append(make('_g' + sd, g, (SURF, ['Pantaloni_Jeans'])))
    join(parts, 'Scarpe_Stivali')


# ------------------------------------------------------------------ tocco finale
def garofano():
    """il fiore all'occhiello degli invitati, col nastrino tricolore"""
    env = acc.all_env(); m = Mesh()
    h = env.ray((0.125, -0.8, 1.09), (0, 1, 0))
    n = h[1]; X = n.cross(UP).normalized(); Y = X.cross(n).normalized()
    if Y.z < 0: Y = -Y
    if X.x < 0: X = -X
    P = h[0] - n * 0.006
    for r, c, up in ((.03, (0.8, 0.12, 0.14), .012), (.022, (0.9, 0.2, 0.2), .02), (.012, (0.97, 0.36, 0.33), .027)):
        for k in range(7):
            a = k * math.tau / 7 + r * 40
            q = X * math.cos(a) + Y * math.sin(a)
            blob(m, P + q * r * .62 + n * up, q * r * .5, n.cross(q) * r * .42, (n + q * .5).normalized() * .006, c, nu=8, nv=5)
    for s in (-1, 1):
        q = (X * s - Y * .5).normalized()
        blob(m, P + q * .036 + n * .009, q * .02, n.cross(q) * .009, n * .003, GREEN, nu=8, nv=4)
    sweep(m, [P + n * .01, P - Y * .03 + n * .01, P - Y * .06 + n * .008], .0035, .0035, GREEN, seg=6)
    for k, c in enumerate(((0.05, 0.25, 0.65), (0.97, 0.8, 0.1), (0.78, 0.1, 0.15))):
        d = (k - 1) * .011
        sweep(m, [P - Y * .02 + X * d * .5 + n * .012, P - Y * .05 + X * d + n * .013, P - Y * (.082 - .006 * abs(k - 1)) + X * d * 1.5 + n * .009],
              .0055, .0014, c, seg=6, normals=[n] * 3, shape=3)
    make('Acc_Garofano', m, (SURF, ['_tronco']))


def barba():
    """il barbone da pope: dalle basette al petto"""
    m = Mesh(); rnd = random.Random(3)
    H = [(0.3, 0.2, 0.12), (0.24, 0.155, 0.09), (0.36, 0.25, 0.16)]
    N, K = 28, 11
    rows = []
    for j in range(K + 1):
        v = j / K
        row = []
        for i in range(N + 1):
            uu = 2 * i / N - 1
            # in alto segue la mandibola (basse al centro, sotto la bocca; alte ai lati), in basso finisce a punta
            ztop = 1.335 + 0.15 * abs(uu) ** 2.2
            zbot = 1.175 + 0.2 * abs(uu) ** 1.6
            z = ztop + (zbot - ztop) * v
            ang = uu * 1.45
            d = Vector((math.sin(ang), -math.cos(ang), 0))
            h = acc.SKIN.toward((0, 0, max(z, 1.31)), d, 0.6)
            r = Vector((h[0].x, h[0].y, 0)).length
            thick = (.012 + .034 * math.sin(math.pi * min(1, .18 + v * .75))) * (1 - .55 * abs(uu) ** 3)
            thick *= 1 + .16 * math.sin(i * 2.6 + j * .5)
            if v < .01: thick = .001
            row.append(m.v(d * (r * (1 - .3 * max(0, v - .5)) + thick) + Vector((0, 0, z))))
        rows.append(row)
    for j in range(K):
        for i in range(N):
            m.f((rows[j][i], rows[j][i + 1], rows[j + 1][i + 1], rows[j + 1][i]), H[(i * 7 + j // 3) % 3])
    # dietro si chiude contro il collo
    inner = [m.v(Vector((v.co.x * .75, v.co.y * .72, v.co.z + .02))) for v in rows[-1]]
    for i in range(N): m.f((rows[-1][i], rows[-1][i + 1], inner[i + 1], inner[i]), H[1])
    make('Acc_Barba', m, ('bone', 'head'))
    o = bpy.data.objects['Acc_Barba']
    return o


# ------------------------------------------------------------------ camicie (sopra la Maglietta)
def pixel(m, hs, c):
    """un punto croce: quattro angoli presi sulla stoffa"""
    if all(hs): m.f([m.v(h[0] + h[1] * 0.0032) for h in hs], c)


def ricamo():
    """la cămașă delle feste: punto croce rosso e nero sul petto, al collo e sulle maniche"""
    env = Env(['Maglietta']); m = Mesh()
    rombo = ['..R..', '.RKR.', 'RK.KR', '.RKR.', '..R..', 'K...K']
    q = 0.0105
    f = lambda x, z: env.ray((x, -0.8, z), (0, 1, 0))
    for s in (1, -1):
        for r in range(28):
            for c, ch in enumerate(rombo[r % 6]):
                if ch == '.': continue
                x, z = s * (0.03 + c * q), 0.875 + r * q
                pixel(m, [f(x, z), f(x + s * q * .92, z), f(x + s * q * .92, z + q * .92), f(x, z + q * .92)], RED if ch == 'R' else INK)
    # la lista in mezzo, coi puntini
    for r in range(28):
        z = 0.875 + r * q
        for x in (-.0105, .0045):
            pixel(m, [f(x, z), f(x + .006, z), f(x + .006, z + q * .9), f(x, z + q * .9)], INK if r % 2 else RED)
    # le maniche: due giri di rombi sopra l'orlo
    for s in (1, -1):
        n = 30
        for row in range(5):
            z = 0.99 + row * q
            C = acc.hand_center(s, z, .02)
            pts = [[env.toward((C.x, C.y, zz), Vector((math.cos(math.tau * i / n), math.sin(math.tau * i / n), 0)), .11) for i in range(n)] for zz in (z, z + q * .92)]
            for i in range(n):
                ch = rombo[row][i % 5]
                if ch == '.': continue
                hs = [pts[0][i], pts[0][(i + 1) % n], pts[1][(i + 1) % n], pts[1][i]]
                if all(hs) and max((a[0] - b[0]).length for a in hs for b in hs) < .04: pixel(m, hs, RED if ch == 'R' else INK)
    make('Stampa_Ricamo', m, (SURF, ['Maglietta']))


def cravatta():
    """camicia col colletto, bottoni e cravatta larga anni novanta"""
    env = Env(['Maglietta', 'Corpo']); m = Mesh()
    f = lambda x, z: env.ray((x, -0.8, z), (0, 1, 0))
    T1, T2 = (0.55, 0.08, 0.12), (0.82, 0.64, 0.22)
    zs = [1.165 - .0125 * k for k in range(25)]
    hs = [f(0, z) for z in zs]
    n = [Vector((0, -1, 0))] * len(hs)
    pts = [Vector((0, h[0].y - .008, h[0].z)) for h in hs]
    w = lambda t: .012 + .026 * min(1, t * 1.25) if t < .9 else .038 * (1 - t) / .1 + .001
    sweep(m, pts, w, .0045, lambda t, a: T2 if int(t * 25 + math.cos(a) * 1.6) % 5 == 0 else T1, seg=12, normals=n, shape=3)
    blob(m, pts[0] + Vector((0, -.005, .008)), (.02, 0, 0), (0, .011, 0), (0, 0, .017), T1, e1=.5, e2=.5, nu=12, nv=8)
    # le due punte del colletto
    for s in (1, -1):
        A, B, C, D = [f(s * x, z) for x, z in ((.012, 1.183), (.075, 1.195), (.075, 1.14), (.03, 1.135))]
        if not all((A, B, C, D)): continue
        top = [m.v(h[0] + h[1] * .012) for h in (A, B, C, D)]; bot = [m.v(h[0] + h[1] * .002) for h in (A, B, C, D)]
        m.f(top, WHITE)
        for i in range(4): m.f((top[i], top[(i + 1) % 4], bot[(i + 1) % 4], bot[i]), (.8, .79, .76))
    make('Stampa_Cravatta', m, (SURF, ['Maglietta']))


# ------------------------------------------------------------------ al collo
def prosop():
    """il prosop: l'asciugamano ricamato di traverso, come lo portano i testimoni (i «vornicei») alle nozze"""
    env = acc.all_env(); m = Mesh()
    S0 = env.ray((-0.16, 0.0, 2.0), (0, 0, -1))[0]
    H = Vector((0.2, 0.0, 0.84)); M = (S0 + H) / 2
    A = (S0 - M).normalized(); a = (S0 - M).length
    Bv = Vector((0, -1, 0)); Bv = (Bv - A * Bv.dot(A)).normalized()
    pts, nr = [], []
    for i in range(76):
        t = math.tau * i / 76
        q = M + (A * (a * math.cos(t)) + Bv * (.25 * math.sin(t))) * 2.5
        h = env.ray(q, M - q)
        if h: pts.append(h[0] + h[1] * .008); nr.append(h[1])
    for _ in range(3):
        pts = [(pts[i - 1] + pts[i] * 2 + pts[(i + 1) % len(pts)]) / 4 for i in range(len(pts))]
        nr = [(nr[i - 1] + nr[i] * 2 + nr[(i + 1) % len(nr)]).normalized() for i in range(len(nr))]
    L = len(pts)
    def col(t, an):
        e, k = abs(math.cos(an)), int(t * L)
        if e > .9: return RED
        return (RED if (k // 2) % 2 else INK) if k % 8 < 4 and e < .55 else CREAM
    sweep(m, pts, .042, .0035, col, seg=14, closed=True, normals=nr, shape=3.2)
    # il nodo sul fianco e i due capi che pendono, col ricamo e la frangia
    k = min(range(L), key=lambda i: pts[i].z)
    fh = env.ray((0.2, -0.8, 0.86), (0, 1, 0))
    K = fh[0] + fh[1] * .02
    blob(m, K, (.036, 0, 0), (0, .02, 0), (0, 0, .03), CREAM, e1=.7, e2=.7, nu=12, nv=8)
    for s, ln in ((-1, .2), (1, .16)):
        tail = []
        for i in range(12):
            z = K.z - ln * i / 11; x = K.x + s * (.012 + .022 * i / 11)
            h = env.ray((x, -0.8, z), (0, 1, 0))
            tail.append(Vector((x, min(h[0].y - .012 if h else K.y, K.y + .02), z)))
        tail = chaikin(tail, 1)
        sweep(m, tail, .03, .004, lambda t, an: CREAM if t < .5 else (RED, INK, CREAM, RED)[int(t * 24) % 4], seg=8, normals=[Vector((0, -1, 0))] * len(tail), shape=4)
        e = tail[-1]
        for f in range(6):
            x = e.x - .025 + .01 * f
            sweep(m, [Vector((x, e.y, e.z)), Vector((x, e.y - .001, e.z - .022))], .0025, .0025, CREAM, seg=4)
    make('Acc_Prosop', m, (SURF, ['_tronco', 'Pantaloni_Jeans'], 1))


def covrigi():
    """la collana di covrigi: le ciambelline secche infilate nello spago, come al mercato"""
    env = Env(['_tronco']); m = Mesh()          # sul busto, non sulle spalle delle maniche
    N = 72; pts, nr = [], []
    for i in range(N):
        ph = math.tau * i / N; d = Vector((math.sin(ph), -math.cos(ph), 0))
        z = 1.225 - .2 * max(0, (1 + math.cos(ph)) / 2) ** 2.2
        h = env.toward((0, .02, z), d, .6)
        pts.append(h[0] + h[1] * .036); nr.append(h[1])
    for _ in range(8): pts = [(pts[i - 1] + pts[i] * 2 + pts[(i + 1) % N]) / 4 for i in range(N)]
    sweep(m, pts, .003, .003, (0.75, 0.68, 0.5), seg=5, closed=True, normals=nr)
    # una ciambella ogni 38 mm, solo davanti e di lato
    acc_, last = 0.0, -1.0
    for i in range(N):
        if i: acc_ += (pts[i] - pts[i - 1]).length
        ph = math.tau * i / N
        if math.cos(ph) < -.35 or acc_ - last < .036: continue
        last = acc_
        T = (pts[(i + 1) % N] - pts[i - 1]).normalized(); n = nr[i]
        ax = (n + T * (.45 if i % 2 else -.45)).normalized()
        c = (0.76, 0.5, 0.22) if i % 3 else (0.68, 0.41, 0.16)
        torus(m, pts[i] + n * .006 - UP * .012, ax, .0175, .0085, lambda a, b, c=c: c if b < .5 else tuple(x * .82 for x in c), nu=14, nv=7)
    make('Acc_Covrigi', m, (SURF, ['_tronco'], 1))


# ------------------------------------------------------------------ alle mani
def bracciale():
    """il bracciale d'oro a maglie grosse, al polso destro"""
    env = Env(['Corpo']); m = Mesh()
    z = min(.688, acc.sleeve_bottom() - .012); C = acc.hand_center(-1, z)
    n = 11
    for i in range(n):
        a = math.tau * i / n; d = Vector((math.cos(a), math.sin(a), 0))
        h = env.toward((C.x, C.y, z), d, .2)
        P = Vector((h[0].x, h[0].y, z)) + d * .005
        t = d.cross(UP)
        torus(m, P, (d if i % 2 else (d + UP * 1.4).normalized()), .0098, .0036, GOLD if i % 2 else GOLD_D, nu=12, nv=6, u_dir=t, stretch=1.45)
    make('Acc_Bracciale', m, (SURF, ['Corpo']))


def build():
    acc.SKIN = acc.skin()
    acc.torso_parts()
    cusma(); paglia()
    # i ricami e la cravatta prima delle giacche nuove; gli accessori del petto dopo, che ci stanno sopra
    ricamo(); cravatta()
    bundita(); abito()
    righe(); gessato(); punta(); stivali()
    garofano(); barba()
    prosop(); covrigi()
    bracciale()
    acc.gloves('Acc_Manopole', wool, (0.82, 0.78, 0.68))
    acc.remove('_tronco')
    for o in bpy.data.collections['Vestiti'].objects: o.data.name = o.name


def wool(c):
    """lana a righe: rossa, con le fasce bianche e nere sulle nocche"""
    k = int((c.z - .5) / .012)
    return {9: INK, 10: WHITE, 11: INK, 7: WHITE}.get(k, (0.62, 0.12, 0.14))
