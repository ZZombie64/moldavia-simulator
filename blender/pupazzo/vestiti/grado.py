# I capi del 25 dicembre (Phil): le giacche di chi ha fatto strada (montone, chiodo, drago, pelliccia) e la tenuta tattica
# del colpo in banca, un pezzo per posto. Si fanno per ultimi, sopra i capi già fatti.
import bpy, bmesh, math, random, sys, os
sys.path.insert(0, os.path.dirname(__file__))
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from guscio import join, paint, set_material
from forme import Mesh, Env, sweep, torus, blob, chaikin
import accessori as acc
import capi, nuovi, scarpe
from accessori import make, mat, UP, STEEL, BLACK, GOLD, GOLD_D
from dettagli import rim, front, back, patch

J = capi.JACKET
shade = capi.shade
SURF = 'surface'
DOWN_Y = Vector((0, 1, 0))
NERO = (0.1, 0.105, 0.1)
NERO_L = (0.17, 0.175, 0.165)
KAKI = (0.33, 0.31, 0.23)


def on(env, x, z, f=-1):
    """punto e normale sulla stoffa, davanti (f = -1) o dietro (1)"""
    return env.ray((x, f * 0.8, z), (0, -f, 0))


def axes(n):
    """destra e alto di una superficie con normale n"""
    X = UP.cross(n).normalized()
    return X, n.cross(X).normalized()


def box(m, h, w, t, d, col, sink=0.004, e=0.25, nu=12, nv=6):
    """una tasca, un caricatore: blocco appoggiato in h, mezze misure w e t, spesso d"""
    X, Y = axes(h[1])
    c = h[0] + h[1] * (d / 2 - sink)
    blob(m, c, X * w, Y * t, h[1] * (d / 2), col, e1=e, e2=e, nu=nu, nv=nv)
    return c + h[1] * (d / 2), X, Y


def roughen(o, amount, seed=1):
    """pelo: la superficie si arruffa"""
    rnd = random.Random(seed)
    bm = bmesh.new(); bm.from_mesh(o.data); bm.normal_update()
    for v in bm.verts: v.co += v.normal * rnd.uniform(-0.2, 1) * amount
    bm.to_mesh(o.data); bm.free()


# ------------------------------------------------------------------ giacche
def montone():
    """il montone da aviatore: pelle fuori, pelo chiaro al collo, ai polsi e in fondo"""
    FUR = (0.87, 0.8, 0.66)
    def d(o, mt, w, drop):
        n = o.name
        parts = [rim(o, n + '_col', capi.collar, 0.034, FUR, mt, out=0.35), rim(o, n + '_pol', capi.cuff, 0.017, FUR, mt),
                 rim(o, n + '_orlo', capi.hem, 0.02, FUR, mt), rim(o, n + '_ap', capi.opening(w), 0.016, FUR, mt)]
        for k, p in enumerate(parts): roughen(p, 0.006, k)
        env = Env([n]); m = Mesh()
        # la cinghia sul collo e le cuciture
        for s in (1, -1):
            hs = [on(env, s * 0.2, 0.84 + 0.02 * k) for k in range(15)]
            sweep(m, [h[0] + h[1] * .001 for h in hs if h], .003, .003, shade(J, .55), seg=5, normals=[h[1] for h in hs if h])
            h = on(env, s * .165, .9)
            if h: box(m, h, .045, .008, .012, shade(J, .7))
        return parts + [make('_mo', m, (SURF, [n]))]
    capi.jacket(mat(), 'Giacca_Montone', 0.03, drop=0.05, open_w=0.09, extra=d)


def chiodo():
    """il chiodo: revers larghi, borchie, cerniera di traverso, cintura che penzola e catenella"""
    def d(o, mt, w, drop):
        n = o.name
        env = Env([n]); m = Mesh()
        def stud(h, r=.0065):
            if h: X, Y = axes(h[1]); blob(m, h[0] + h[1] * .003, X * r, Y * r, h[1] * .006, STEEL, e1=1, e2=1, nu=6, nv=4)
        for s in (1, -1):
            for k in range(7): stud(on(env, s * (.128 + .009 * k), 1.02 + .024 * k))
            # spalle: tre file
            for r in range(3):
                for k in range(5):
                    stud(env.ray((s * (.2 + .026 * r), -.075 + .036 * k, 2), (0, 0, -1)))
        for s, z0, z1 in ((1, .86, .9), (-1, .86, .9), (1, 1.0, 1.03)):
            hs = [on(env, s * (.13 + .1 * t), z0 + (z1 - z0) * t) for t in (0, .25, .5, .75, 1)]
            hs = [h for h in hs if h]
            sweep(m, [h[0] + h[1] * .002 for h in hs], .005, .004, STEEL, seg=6, normals=[h[1] for h in hs], shape=3)
        # la schiena: un teschio di borchie
        for x, z in [(math.cos(a) * .055, 1.045 + math.sin(a) * .055) for a in [math.tau * k / 16 for k in range(16)]] + \
                    [(x, .98) for x in (-.03, -.01, .01, .03)] + [(x, .965) for x in (-.03, -.01, .01, .03)] + \
                    [(s * (.024 + dx), 1.05 + dz) for s in (1, -1) for dx, dz in ((0, .009), (0, -.009), (.009, 0), (-.009, 0))] + [(0, 1.015)]:
            stud(on(env, x, z, 1), .0055)
        # catenella dal fianco
        a, b = on(env, .14, .85), on(env, .25, .87)
        if a and b:
            for k in range(9):
                t = k / 8
                p = a[0].lerp(b[0], t) + Vector((0, -.012, -.05 * math.sin(math.pi * t)))
                torus(m, p, (0, 1, 0) if k % 2 else (0, 1, 1), .0075, .0022, STEEL, nu=8, nv=4)
        return capi.lapels(o, mt, w, n, z0=0.96, wt=0.1, k=0.7) + [
            rim(o, n + '_col', capi.collar, 0.013, shade(J, 0.8), mt), rim(o, n + '_pol', capi.cuff, 0.008, STEEL, mt),
            rim(o, n + '_orlo', capi.hem, 0.014, shade(J, 1.5), mt), rim(o, n + '_zip', capi.opening(w), 0.005, STEEL, mt),
            make('_ch', m, (SURF, [n]))]
    capi.jacket(mat(), 'Giacca_Chiodo', 0.02, open_w=0.105, extra=d)


def drago():
    """il bomber di seta ricamato: un drago d'oro sulla schiena, coste a righe, due fiori davanti"""
    RIB, GREEN = (0.85, 0.65, 0.2), (0.15, 0.42, 0.25)
    def d(o, mt, w, drop):
        n = o.name
        env = Env([n]); m = Mesh()
        N = 60
        def spine(t):       # sale a esse dalla vita alla spalla
            return (.15 * math.sin(t * 9.4 + .4) * (1 - .3 * t), .845 + .265 * t)
        hs = [on(env, *spine(k / (N - 1)), 1) for k in range(N)]
        pts = [h[0] + h[1] * .004 for h in hs]; nr = [h[1] for h in hs]
        thick = lambda t: .004 + .026 * math.sin(math.pi * min(1, .06 + t * .8)) ** .8
        sweep(m, pts, thick, .0065, lambda t, a: (GOLD if int(t * 26) % 2 else GOLD_D) if math.cos(a) > -.35 else (.93, .84, .6), seg=10, normals=nr)
        for k in range(3, N - 4, 2):    # la cresta
            t = (pts[k + 1] - pts[k - 1]).normalized(); side = nr[k].cross(t).normalized()
            p = pts[k] - side * thick(k / (N - 1)) * .9
            blob(m, p - side * .008 + nr[k] * .003, side * .011, t * .006, nr[k] * .003, GREEN, e1=1, e2=1, nu=6, nv=4)
        # zampe con gli artigli
        for k, s in ((13, 1), (23, -1), (36, 1), (45, -1)):
            t = (pts[k + 1] - pts[k - 1]).normalized(); side = nr[k].cross(t).normalized() * s
            a = pts[k] + side * thick(k / (N - 1)); b = a + side * .026 + t * .012
            sweep(m, [a, a.lerp(b, .5) + t * .008, b], .0055, .004, GOLD_D, seg=6)
            for q in (-.7, 0, .7):
                c = b + (side + t * q).normalized() * .014
                sweep(m, [b, c], lambda u: .003 * (1 - u) + .0006, .002, (.95, .93, .85), seg=5)
        # testa: muso, corna, occhi, baffi
        e, ne = pts[-1], nr[-1]; f = (pts[-1] - pts[-4]).normalized(); side = ne.cross(f).normalized()
        H = e + f * .014 + ne * .003
        blob(m, H, f * .032, side * .028, ne * .013, GOLD, e1=.8, e2=.8)
        blob(m, H + f * .034, f * .022, side * .017, ne * .011, GOLD_D, e1=.7, e2=.7)
        for s in (1, -1):
            blob(m, H + f * .006 + side * s * .011 + ne * .008, f * .007, side * .007, ne * .006, (.85, .1, .08), e1=1, e2=1, nu=8, nv=6)
            sweep(m, chaikin([H - f * .012 + side * s * .012, H - f * .03 + side * s * .022, H - f * .045 + side * s * .018], 1), lambda u: .005 * (1 - u) + .0008, .003, (.95, .93, .85), seg=6)
            sweep(m, chaikin([H + f * .036 + side * s * .008, H + f * .045 + side * s * .03, H + f * .03 + side * s * .05], 2), .0018, .0018, RIB, seg=5)
        # nuvolette e, davanti, due fiori
        for x, z in ((.13, .9), (-.14, .98), (.13, 1.08)):
            for dx, r in ((-.016, .011), (0, .016), (.017, .012)):
                h = on(env, x + dx, z, 1)
                if h: X, Y = axes(h[1]); blob(m, h[0] + h[1] * .002, X * r, Y * r * .7, h[1] * .003, (.55, .72, .8), e1=1, e2=1, nu=10, nv=4)
        for s in (1, -1): nuovi.flower(m, on(env, s * .16, 1.05), .032, (.93, .9, .85), (.85, .2, .2))
        return [rim(o, n + '_col', capi.collar, 0.02, RIB, mt), rim(o, n + '_pol', capi.cuff, 0.018, RIB, mt),
                rim(o, n + '_orlo', capi.hem, 0.02, RIB, mt), rim(o, n + '_zip', capi.opening(w), 0.006, GOLD, mt), make('_dr', m, (SURF, [n]))]
    capi.jacket(mat(), 'Giacca_Drago', 0.034, open_w=0.06, extra=d)


def pelliccia():
    """la pelliccia lunga: busto e falde del cappotto, gonfi e arruffati, a fasce chiare e scure"""
    def fur(c, n):      # poche tinte a fasce: ogni cambio di colore fra due facce sono vertici in più nel file
        return shade(J, .78 if math.sin(c.z * 62 + 4 * abs(c.x)) < 0 else 1.15)
    def d(o, mt, w, drop):
        n = o.name
        paint(o, fur); roughen(o, .012, 2)
        f = bpy.data.objects['Giacca_Cappotto_falde'].copy(); f.data = f.data.copy(); f.name = '_falde_pel'
        bpy.data.collections['Vestiti'].objects.link(f)
        roughen(f, .02, 3); paint(f, fur)
        col = rim(o, n + '_col', capi.collar, 0.044, shade(J, 1.15), mt, out=.3)
        pol = rim(o, n + '_pol', capi.cuff, 0.024, shade(J, 1.1), mt)
        ap = rim(o, n + '_ap', capi.opening(w), 0.02, shade(J, 1.05), mt)
        for k, p in enumerate((col, pol, ap)): roughen(p, .009, 7 + k)
        return [f, col, pol, ap]
    capi.jacket(mat(), 'Giacca_Pelliccia', 0.032, drop=0.17, open_w=0.085, extra=d)


def nonna():
    """la pelliccia della nonna (Phil, 1 gennaio): quella che si ruba nelle case (blender/bottino/bottino5.py), addosso. Le
    pelli a strisce in verticale, il collo e i polsi di volpe, i bottoni spaiati, la spilla, una toppa e uno spelacchio"""
    VOLPE, VOLPE_D, VOLPE_L = (.64, .42, .22), (.47, .28, .14), (.78, .6, .38)
    def fur(c, n):
        a = math.atan2(c.x, -c.y) if abs(c.x) < .25 else c.y * 9
        return shade(J, (.7, 1, 1.28, 1)[int((a + 4) * 5.5) % 4])
    def d(o, mt, w, drop):
        n = o.name; rnd = random.Random(5)
        paint(o, fur); roughen(o, .013, 4)
        f = bpy.data.objects['Giacca_Cappotto_falde'].copy(); f.data = f.data.copy(); f.name = '_falde_non'
        bpy.data.collections['Vestiti'].objects.link(f)
        roughen(f, .022, 5); paint(f, fur)
        col = rim(o, n + '_col', capi.collar, .052, VOLPE, mt, out=.35)
        pol = rim(o, n + '_pol', capi.cuff, .034, VOLPE, mt)
        ap = rim(o, n + '_ap', capi.opening(w), .018, VOLPE_D, mt)
        for k, p in enumerate((col, pol, ap)):
            roughen(p, .012, 17 + k); tinte = (VOLPE, VOLPE, VOLPE_D, VOLPE_L); paint(p, lambda c, n: rnd.choice(tinte))
        env = Env([n]); m = Mesh()
        # le ciocche della volpe sul collo e giù sul petto: uno scialle
        for s in (1, -1):
            for i in range(15):
                t = i / 14; h = on(env, s * (.085 + .075 * math.sin(math.pi * (.25 + .6 * t))), .93 + .24 * t)
                if not h: continue
                X, Y = axes(h[1]); r = .03 + .008 * rnd.random()
                blob(m, h[0] + h[1] * .012, (X + Y * .3 * s) * r, (Y - X * .3 * s) * r * 1.25, h[1] * .02, tinte[i % 4], e1=1, e2=1, nu=8, nv=5)
        for z, c in ((.9, NERO), (.82, (.55, .5, .42))):    # due bottoni grossi, uno non è il suo
            h = on(env, w + .035, z)
            if h: X, Y = axes(h[1]); blob(m, h[0] + h[1] * .008, X * .02, Y * .02, h[1] * .007, c, e1=.5, e2=1, nu=12, nv=5)
        h = on(env, -.19, 1.06)                               # la spilla
        if h: nuovi.flower(m, h, .03, (.66, .14, .17), (.78, .6, .2))
        h = on(env, .05, .93, 1)                              # dietro: la toppa coi punti
        if h:
            c, X, Y = box(m, h, .05, .045, .016, (.3, .32, .36), sink=0)
            for i in range(5):
                for s in (1, -1): blob(m, c + X * (-.036 + .018 * i) + Y * s * .045, X * .0022, Y * .009, h[1] * .003, (.84, .79, .67), e1=1, e2=1, nu=6, nv=4)
        return [f, col, pol, ap, make('_non', m, (SURF, [n]))]
    capi.jacket(mat(), 'Giacca_Nonna', .032, drop=.17, open_w=.085, extra=d)


# ------------------------------------------------------------------ la tenuta tattica
def corpetto():
    """la maglia da combattimento e sopra il giubbotto con le piastre: caricatori, tasche, fettucce, scritta dietro"""
    def d(o, mt, w, drop):
        n = o.name
        V, V2, WEB = shade(J, .62), shade(J, .5), shade(J, .4)
        k = lambda u: min(1, u * 9, (1 - u) * 9)
        plate = lambda u, v: .03 * k(u) ** .5 * k(v) ** .5
        W = lambda v: .185 - .06 * max(0, (v - .7) / .3)       # in alto si stringe
        parts = [rim(o, n + '_col', capi.collar, .013, shade(J, .8), mt), rim(o, n + '_pol', capi.cuff, .01, shade(J, .7), mt),
                 patch(o, n + '_pf', lambda u, v: front(W(v) * (2 * u - 1), .865 + .27 * v), plate, V, mt, nu=18, nv=18),
                 patch(o, n + '_pb', lambda u, v: back(W(v) * (2 * u - 1), .865 + .29 * v), plate, V, mt, nu=18, nv=18)]
        env = Env([n, n + '_pf', n + '_pb']); m = Mesh()
        # spallacci
        for s in (1, -1):
            hs = [env.toward((s * .115, 0, 1.08), Vector((0, math.cos(a), math.sin(a))), .5) for a in [math.pi * (.93 - .86 * t / 16) for t in range(17)]]
            hs = [h for h in hs if h]
            hs = [(h[0], h[1]) for h in hs][::-1]
            sweep(m, chaikin([h[0] + h[1] * .008 for h in hs], 1), .028, .008, V, seg=10, shape=3.5,
                  normals=[h[1] for h in hs for _ in (0, 1)])
        # la fascia sui fianchi, tutt'attorno: si misura sul busto, senza le braccia
        torso = Env(['_tronco'])
        for z, r in ((.905, .024), (.96, .024)):
            ring = [torso.toward((0, .02, z), Vector((math.cos(a), math.sin(a), 0)), .6) for a in [math.tau * i / 48 for i in range(48)]]
            sweep(m, [h[0] + h[1] * .024 for h in ring], r, .006, V2, seg=8, closed=True, normals=[h[1] for h in ring], shape=3.5)
        # fettucce
        for f, zs in ((-1, (1.0, 1.03)), (1, (.89, .92, .95))):
            for z in zs:
                hs = [on(env, x, z, f) for x in [-.12 + .024 * i for i in range(11)]]
                sweep(m, [h[0] + h[1] * .002 for h in hs], .0085, .0022, WEB, seg=6, normals=[h[1] for h in hs], shape=4)
        # tre caricatori davanti, con la linguetta
        for x in (-.078, 0, .078):
            top, X, Y = box(m, on(env, x, .925), .032, .047, .036, V2)
            blob(m, top - Vector((0, -.016, -.047)), X * .024, Y * .016, UP.cross(X) * .011, NERO, nu=12, nv=6)
            blob(m, top + Y * .026, X * .012, Y * .018, (0, -.0025, 0), WEB, nu=8, nv=4)
        # tasca, coltello e fascette
        box(m, on(env, .085, 1.065), .034, .02, .018, V2)
        h = on(env, -.085, 1.06); c, X, Y = box(m, h, .012, .04, .014, NERO)
        blob(m, c + Y * .045, X * .008, Y * .02, (0, -.007, 0), KAKI, nu=10, nv=6)
        # dietro: la sacca dell'acqua e la maniglia
        box(m, on(env, 0, .925, 1), .085, .012, .03, V2)
        hs = [on(env, x, 1.135, 1) for x in (-.03, -.015, .015, .03)]
        sweep(m, chaikin([h[0] + h[1] * (.004 if i in (0, 3) else .02) for i, h in enumerate(hs)], 1), .007, .003, WEB, seg=6)
        parts.append(make('_tat', m, (SURF, [n])))
        import v_maglia, attrezzi
        from mathutils import Matrix
        t = v_maglia.text_shape('_scritta', 'NU-I MILITIA', .042, v_maglia.BACK @ Matrix.Translation((0, 0, 1.045)), (.92, .9, .82))
        v_maglia.project_onto(t, n + '_pb', .003)
        attrezzi.surface_weights(t, [n]); attrezzi.bake_colors(t); set_material(t, mt)
        return parts + [t]
    capi.jacket(mat(), 'Giacca_Tattica', 0.016, drop=0.05, open_w=0, extra=d)


def elmetto():
    """l'elmetto tagliato alto, col visore notturno alzato, le guide, le cuffie e il sottogola"""
    m = Mesh()
    C, C2 = (.2, .21, .17), (.15, .16, .13)
    prof = [(1.598, -.002, 1, 0), (1.584, .03, 1, 0), (1.6, .038, 1, 0), (1.64, .039, 1, 0), (1.68, .036, 1, 0), (1.715, .031, .97, 0),
            (1.75, .026, .9, 0), (1.782, .02, .78, 0), (1.806, .014, .6, 0), (1.82, .008, .38, 0), (1.826, .002, .15, 0)]
    cy, base = nuovi.lathe(m, prof, lambda j, i: C2 if j < 2 or (j == 5 and i % 9 < 5) else C, n=40)
    r_at = lambda d: max(base, key=lambda b: b[0].dot(d))[1]
    F = Vector((0, -1, 0)); rf = r_at(F)
    P = Vector((0, cy - rf - .04, 1.655))
    blob(m, P, (.026, 0, 0), (0, .009, 0), (0, 0, .024), NERO)
    blob(m, P + Vector((0, -.018, .03)), (.012, 0, 0), (0, .018, 0), (0, 0, .012), NERO)
    for s in (1, -1):       # i due tubi, in su
        c = P + Vector((s * .034, -.035, .048)); ax = Vector((0, -.75, .55)).normalized()
        sweep(m, [c - ax * .03, c + ax * .012, c + ax * .014, c + ax * .036], lambda t: .021 if t < .5 else .026, lambda t: .021 if t < .5 else .026, NERO_L, seg=14, normals=[(1, 0, 0)] * 4)
        blob(m, c + ax * .037, (.02, 0, 0), Vector((1, 0, 0)).cross(ax) * .02, ax * .003, (.15, .6, .35), e1=1, e2=1, nu=14, nv=4)
        D = Vector((s, 0, 0)); rs = r_at(D)
        blob(m, (s * (rs + .042), cy - .005, 1.622), (.006, 0, 0), (0, .07, 0), (0, 0, .011), NERO)
        # cuffie, col braccetto
        z = 1.51; h = acc.SKIN.ray((s * .8, cy + .01, z), (-s, 0, 0)); x = h[0].x
        blob(m, (x + s * .018, cy + .01, z), (.022, 0, 0), (0, .036, 0), (0, 0, .046), C, e1=.5, e2=.6)
        blob(m, (x + s * .038, cy + .01, z), (.006, 0, 0), (0, .02, 0), (0, 0, .028), NERO, e1=.5, e2=.6)
        sweep(m, [Vector((x + s * .026, cy + .01, z + .03)), Vector((s * (rs + .044), cy + .01, 1.615))], .004, .004, NERO, seg=6)
    # il sottogola
    strap = []; skin = Env(['_testa_neutra'])        # solo la testa: col busto il giro passava sul petto
    for k in range(21):
        a = math.pi * k / 20; d = Vector((math.cos(a), 0, -math.sin(a)))
        h = skin.toward((0, cy - .06, 1.5), d, .5)
        if h: strap.append((h[0] + h[1] * .004, h[1]))
    sweep(m, [p for p, _ in strap], .008, .003, NERO, seg=6, normals=[q for _, q in strap], shape=3)
    make('Acc_Elmetto', m, ('bone', 'head'))


def passamontagna():
    """maglia nera su tutta la testa, con la fessura per gli occhi"""
    m = Mesh(); N = 56
    zs = [1.235 + .0135 * k for k in range(25)]
    cy = nuovi_cy()
    rows = []
    for z in zs: rows.append(((0, cy, z), 0.0))
    for k in range(1, 12): rows.append(((0, cy, zs[-1]), math.pi / 2 * k / 12))
    grid = []
    for c, lat in rows:
        row = []
        for i in range(N):
            a = math.tau * i / N
            d = Vector((math.sin(a) * math.cos(lat), -math.cos(a) * math.cos(lat), math.sin(lat)))
            h = acc.SKIN.toward(c, d, .6)
            row.append((Vector(c), d, (h[0] - Vector(c)).length))
        grid.append(row)
    R = [[q[2] for q in row] for row in grid]
    for _ in range(2):      # si tende: niente pieghe attorno a naso e orecchie, ma mai sotto la pelle
        R = [[max(R[j][i], (R[j][i - 1] + R[j][(i + 1) % N] + R[max(0, j - 1)][i] + R[min(len(R) - 1, j + 1)][i]) / 4) for i in range(N)] for j in range(len(R))]
    # davanti più grossa: sotto ci sono sopracciglia, labbra e denti
    P = [[c + d * (R[j][i] + .011 + .011 * max(0, -d.y) + .016 * max(0, -d.y) * math.exp(-(((c.z + d.z * R[j][i]) - 1.605) / .035) ** 2)) for i, (c, d, _) in enumerate(row)] for j, row in enumerate(grid)]
    slot = lambda p: p.y < cy - .05 and abs(p.x) < .15 and 1.472 < p.z < 1.553
    keep = [[m.v(p) for p in row] for row in P]
    edge = []
    for j in range(len(P) - 1):
        for i in range(N):
            k = (i + 1) % N
            q = (P[j][i] + P[j][k] + P[j + 1][k] + P[j + 1][i]) / 4
            if slot(q): edge.append(q); continue
            m.f((keep[j][i], keep[j][k], keep[j + 1][k], keep[j + 1][i]), NERO)
    top = m.v(P[-1][0].lerp(P[-1][N // 2], .5) + UP * .002)
    for i in range(N): m.f((keep[-1][i], keep[-1][(i + 1) % N], top), NERO)
    # l'orlo della fessura
    x1 = max(q.x for q in edge) + .013; z0 = min(q.z for q in edge) - .007; z1 = max(q.z for q in edge) + .007
    ring = [(x1 * math.copysign(abs(math.cos(a)) ** .3, math.cos(a)), (z0 + z1) / 2 + (z1 - z0) / 2 * math.copysign(abs(math.sin(a)) ** .45, math.sin(a))) for a in [math.tau * i / 40 for i in range(40)]]
    # sulla maglia intera, non sulla faccia: così resta attaccato al bordo anche sul naso
    flat = [p for row in P for p in row]
    whole = BVHTree.FromPolygons(flat, [(j * N + i, j * N + (i + 1) % N, (j + 1) * N + (i + 1) % N, (j + 1) * N + i) for j in range(len(P) - 1) for i in range(N)])
    pts = [whole.ray_cast(Vector((x, -.8, z)), Vector((0, 1, 0)))[0] for x, z in ring]
    pts = [p for p in pts if p]
    sweep(m, pts, .006, .006, (.15, .155, .15), seg=8, closed=True)
    make('Acc_Passamontagna', m, ('bone', 'head'))


def nuovi_cy():
    ys = [acc.SKIN.toward((0, 0, 1.6), Vector((0, s, 0)), .6)[0].y for s in (-1, 1)]
    return sum(ys) / 2


def pantaloni_tattici():
    """sopra i jeans tinti: ginocchiere, tasconi e la fondina alla coscia"""
    env = Env(['Pantaloni_Jeans']); m = Mesh()
    P = (.115, .12, .105)
    for s, sd in ((1, 'L'), (-1, 'R')):
        h = on(env, s * .14, .405)
        c, X, Y = box(m, h, .052, .062, .028, NERO, e=.55)
        blob(m, c + h[1] * .002, X * .034, Y * .042, h[1] * .006, NERO_L, e1=.6, e2=.6)
        for z in (.36, .455):
            ring = nuovi.leg_ring(env, s, z, .006)
            cen = sum(ring, Vector()) / len(ring)
            sweep(m, ring, .009, .003, NERO, seg=6, closed=True, normals=[(p - cen).normalized() for p in ring], shape=3)
        side = env.ray((s * .8, 0, .57), (-s, 0, 0))
        if s > 0:
            c, X, Y = box(m, side, .05, .055, .026, P)
            blob(m, c + Y * .036, X * .052, Y * .02, side[1] * .004, (.09, .095, .08), nu=12, nv=4)
        else:       # la fondina, col calcio della pistola che spunta
            c, X, Y = box(m, side, .03, .062, .03, NERO)
            blob(m, side[0] + side[1] * .014 + Y * .075 + X * .012, X * .015, Y * .032, side[1] * .01, (.2, .2, .21), nu=10, nv=6)
            for z in (.53, .6):
                ring = nuovi.leg_ring(env, s, z, .007)
                cen = sum(ring, Vector()) / len(ring)
                sweep(m, ring, .01, .003, NERO, seg=6, closed=True, normals=[(p - cen).normalized() for p in ring], shape=3)
    make('Pantaloni_Tattici', m, (SURF, ['Pantaloni_Jeans']))


def anfibi():
    """gli anfibi: suola alta, lacci, gambale fin sopra la caviglia"""
    L, D = (.085, .085, .085), (.13, .13, .13)
    env = Env(['Pantaloni_Jeans']); parts = []
    for s, sd in ((1, 'L'), (-1, 'R')):
        m = Mesh()
        half = lambda t: 0.076 + 0.036 * math.sin(math.pi * min(1, t * 1.2)) ** .8
        def top(t):
            k = min(1.0, max(0.0, (t - 0.25) / 0.6)); k = k * k * (3 - 2 * k)
            return 0.17 - 0.07 * k
        nuovi.shoe(m, s, 0.112, -0.28, half, top, lambda t, a: D if t > .82 else L, (.05, .05, .05), 0.02)
        for k in range(5):      # lacci
            y = -.075 - .022 * k
            z = top((.112 - y) / .392)
            sweep(m, [Vector((s * .13 - .03, y, z - .004)), Vector((s * .13, y - .004, z + .003)), Vector((s * .13 + .03, y, z - .004))], .003, .003, (.3, .29, .25), seg=5)
        parts.append(make('_a' + sd, m, ('bone', 'foot.' + sd)))
        g = Mesh()
        zs = [.135, .16, .185, .21, .235, .255]
        rings = [nuovi.leg_ring(env, s, max(z, .16), .016) for z in zs]
        for r, z in zip(rings, zs):
            for p in r: p.z = z
        nuovi.tube(g, rings, lambda k, i: D if k == 4 else L)
        cen = sum(rings[-1], Vector()) / len(rings[-1])
        sweep(g, rings[-1], .008, .006, D, seg=6, closed=True, normals=[(p - cen).normalized() for p in rings[-1]])
        parts.append(make('_b' + sd, g, (SURF, ['Pantaloni_Jeans'])))
    join(parts, 'Scarpe_Anfibi')


def radio():
    """il microfono sulla spalla, il filo a molla fino alla radio sul fianco"""
    env = Env(['_tronco', 'Giacca_Bomber', 'Pantaloni_Jeans']); m = Mesh()
    h = on(env, .205, 1.115); c, X, Y = box(m, h, .02, .028, .026, NERO)
    blob(m, c + Y * .008, X * .013, Y * .012, h[1] * .002, NERO_L, nu=10, nv=4)
    blob(m, c - Y * .014 + X * .008, X * .004, Y * .004, h[1] * .003, (.8, .15, .1), nu=8, nv=4)
    g = on(env, .215, .84); c2, X2, Y2 = box(m, g, .028, .05, .034, NERO_L)
    sweep(m, [c2 + Y2 * .04 - X2 * .016, c2 + Y2 * .15 - X2 * .016], .0045, .0045, NERO, seg=8)
    blob(m, c2 + Y2 * .012, X2 * .018, Y2 * .012, g[1] * .002, (.35, .5, .3), nu=10, nv=4)
    wire = []
    for k in range(90):
        t = k / 89; q = on(env, .205 + .035 * math.sin(math.pi * t), 1.085 - .19 * t)
        a = t * math.tau * 14; A, B = axes(q[1])
        wire.append(q[0] + q[1] * (.012 + .006 * math.sin(a)) + A * .006 * math.cos(a))
    sweep(m, wire, .0022, .0022, NERO, seg=5)
    make('Acc_Radio', m, (SURF, ['_tronco', 'Pantaloni_Jeans'], 1))


def build():
    acc.SKIN = acc.skin()
    acc.torso_parts()
    montone(); chiodo(); drago(); pelliccia(); nonna()
    radio()
    corpetto()
    elmetto(); passamontagna(); pantaloni_tattici(); anfibi()
    acc.gloves('Acc_Guanti_Tattici', lambda c: (.3, .29, .25) if .545 < c.z < .575 else NERO, NERO_L)
    acc.remove('_tronco')
    for o in bpy.data.collections['Vestiti'].objects: o.data.name = o.name
