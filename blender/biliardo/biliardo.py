# Il biliardo del capannone (26 dicembre, Phil: «rifai bene il modello in modo che sia usurato»): un tavolo da piramide
# russa di un circolo operaio chiuso. Il lungo sta lungo z, il panno a 0,84. Le misure delle sponde e delle buche sono
# quelle di shared/src/billiards.ts: se cambiano lì, cambiano qui. Palle, stecca e lampada le muove client/src/garage/billiards.ts.
#   blender -b --factory-startup --python blender/biliardo/biliardo.py -- [id ...] [--foto cartella]
import builtins, math, os, sys

QUI = os.path.dirname(os.path.abspath(__file__))
BASE = os.path.dirname(QUI)
sys.dont_write_bytecode = True
for d in ('persona', 'casa'):
    sys.path.insert(0, os.path.join(BASE, d))
import bpy  # noqa: E402
from mathutils import Matrix, Vector, noise  # noqa: E402
import fredkit as fk  # noqa: E402

builtins.fk = fk
builtins.fk_new = fk.new_file
import povero as T  # noqa: E402
from povero import (CARTA, CROMO, FERRO, FERRO_S, LEGNO_C, NERO, RUGGINE, SCOTCH, TELA, Pezzo, misto, ruggine, scala, urto)  # noqa: E402

TOP = 0.84  # il panno
FX, FZ = 0.56, 1.14  # il filo delle sponde
HX, HZ = 0.72, 1.3  # fuori tutto
ALTA = TOP + 0.062  # il piano delle sponde di legno
CORNER, SIDE = 0.084, 0.066
NOCE = (0.36, 0.17, 0.085)
NOCE_S = (0.21, 0.1, 0.055)
CHIARO = (0.62, 0.42, 0.24)  # dove la vernice se n'è andata
PANNO = (0.075, 0.33, 0.19)
PANNO_L = (0.27, 0.42, 0.25)  # liso
OSSO = (0.85, 0.8, 0.66)
OTTONE = (0.62, 0.47, 0.2)
CUOIO = (0.2, 0.12, 0.075)
GESSO = (0.32, 0.5, 0.68)
BUCHE = [(s * 0.597, t * 1.177) for s in (-1, 1) for t in (-1, 1)] + [(s * 0.632, 0) for s in (-1, 1)]


def onde(x, z, f, seme=0.0):
    return noise.noise(Vector((x * f + seme, z * f - seme * 0.7, seme * 1.3)))


def panno(p):
    """verde, liso dove si spacca, dove parte la battente e davanti alle buche; aloni di umido e di birra"""
    x, z = p.x, p.z
    liso = 0.9 * math.exp(-((x / 0.17) ** 2 + ((z - 0.62) / 0.2) ** 2)) + 0.75 * math.exp(-((x / 0.26) ** 2 + ((z + 0.6) / 0.27) ** 2))
    liso += 0.5 * math.exp(-(x / 0.1) ** 2) * (1 if -0.6 < z < 0.62 else 0)
    for bx, bz in BUCHE:
        liso += 0.85 * math.exp(-((x - bx) ** 2 + (z - bz) ** 2) / 0.022)
    c = misto(PANNO, PANNO_L, liso * (0.62 + 0.75 * onde(x, z, 9, 3)))
    c = scala(c, 1 + 0.22 * onde(x, z, 3.2, 1) + 0.16 * onde(x, z, 17, 5))
    # la birra di qualcuno: l'orlo scuro e dentro sbiadito
    for ax, az, r in ((0.31, -0.18, 0.13), (-0.3, 0.83, 0.1), (-0.17, -0.93, 0.085)):
        d = math.hypot(x - ax, z - az) / r + 0.22 * onde(x, z, 11, 7)
        c = misto(c, (0.09, 0.17, 0.09), 0.75 * max(0, 1 - abs(d - 1) / 0.22))
        if d < 0.9:
            c = misto(c, (0.2, 0.34, 0.18), 0.4)
    return c


def legno(base=NOCE, consumo=1.0):
    """la vena corre lungo il pezzo; gli spigoli e dove si appoggiano le mani sono chiari"""
    def c(p):
        v = onde(p.x * 6, p.z * 1.2, 5, 2) if abs(p.x) > FX else onde(p.x * 1.2, p.z * 6, 5, 2)
        q = scala(base, 1 + 0.28 * v)
        usura = onde(p.x, p.z, 4.5, 9) - 0.12
        graffio = max(0, onde(p.x * (1 if abs(p.x) > FX else 0.2), p.z * (0.2 if abs(p.x) > FX else 1), 60, 14) - 0.25)
        return misto(misto(q, CHIARO, consumo * max(0, usura) * 2.4), scala(NOCE_S, 0.6), graffio)
    return c


def sponda(P, G, lungo, segno, da, a, taglia=(True, True)):
    """una sponda di gomma foderata: dal legno al filo, coi due capi tagliati verso le buche. lungo: 'z' o 'x'"""
    filo = FX if lungo == 'z' else FZ
    giri = 9
    # sezione (quanto sporge dal legno, altezza): cresce verso il filo, e sotto rientra
    sez = [(0.062, TOP + 0.057), (0.024, TOP + 0.056), (0.004, TOP + 0.05), (0.0, TOP + 0.041), (0.014, TOP + 0.026), (0.03, TOP - 0.004)]
    vs, cs = [], {}
    for i in range(giri + 1):
        k = i / giri
        for fuori, y in sez:
            # i capi si aprono andando verso il legno
            inizio = da + (fuori * 0.62 if taglia[0] else 0) * (-1)
            fine = a + (fuori * 0.62 if taglia[1] else 0)
            t = inizio + (fine - inizio) * k
            q = segno * (filo + fuori)
            vs.append(Vector((q, y, t)) if lungo == 'z' else Vector((t, y, q)))
    n = len(sez)
    f = [(i * n + j, i * n + j + 1, (i + 1) * n + j + 1, (i + 1) * n + j) for i in range(giri) for j in range(n - 1)]
    f += [tuple(range(n)), tuple(giri * n + j for j in reversed(range(n)))]

    def tinta(p):
        t = p.z if lungo == 'z' else p.x
        capo = min(abs(t - da), abs(t - a))
        c = scala(PANNO, 0.86 + 0.25 * onde(p.x, p.z, 8, 4))
        if p.y > TOP + 0.035:
            c = misto(c, PANNO_L, 0.45 + 0.5 * onde(p.x, p.z, 14, 6))
        return misto(c, (0.13, 0.12, 0.1), 0.95 * max(0, 1 - capo / 0.035))  # agli spigoli si vede la gomma
    import bmesh
    bmesh.ops.recalc_face_normals(P.bm, faces=P.facce(vs, f, tinta))


def piano_legno(P, x0, x1, z0, z1, fori, c):
    """la cornice di sopra, a quadretti: si salta dove c'è una buca"""
    nx, nz = max(1, round((x1 - x0) / 0.02)), max(1, round((z1 - z0) / 0.02))
    pts = [Vector((x0 + (x1 - x0) * i / nx, ALTA, z0 + (z1 - z0) * j / nz)) for i in range(nx + 1) for j in range(nz + 1)]

    def fuori(p):  # chi casca nel foro si sposta sull'orlo: viene tondo
        for fx, fz, r in fori:
            d = Vector((p.x - fx, 0, p.z - fz))
            if d.length < r:
                return Vector((fx, ALTA, fz)) + d.normalized() * r if d.length > 1e-5 else None
        return p
    faces = []
    for i in range(nx):
        for j in range(nz):
            q = (i * (nz + 1) + j, i * (nz + 1) + j + 1, (i + 1) * (nz + 1) + j + 1, (i + 1) * (nz + 1) + j)
            if all(any(math.hypot(pts[k].x - fx, pts[k].z - fz) < r for fx, fz, r in fori) for k in q):
                continue
            faces.append(q)
    P.facce([fuori(p) or p for p in pts], faces, c, lercio=0.35)


def gamba(P, x, z, seme):
    """tornita e massiccia, col piede consumato; ognuna un po' diversa di colore"""
    k = 0.88 + 0.07 * (seme % 4)
    noce, scuro = scala(NOCE, k), scala(NOCE_S, k)
    graffi = lambda p: misto(scala(noce, 1 + 0.3 * onde(p.x * 4, p.y * 2, 9, seme)), CHIARO, max(0, onde(p.x * 3 + p.z, p.y, 11, seme + 4) - 0.2) * 1.8)
    P.asse(x - 0.085, x + 0.085, 0.5, 0.63, z - 0.085, z + 0.085, graffi, smusso=0.008)
    P.tornio(x, z, [(0.074, 0.5), (0.05, 0.485, scuro), (0.05, 0.47, scuro), (0.072, 0.45, graffi), (0.082, 0.41, graffi), (0.078, 0.36, graffi), (0.052, 0.24, graffi), (0.046, 0.17, graffi),
                    (0.06, 0.155, scuro), (0.06, 0.14, scuro), (0.05, 0.128, scuro), (0.075, 0.1, graffi), (0.08, 0.06, graffi), (0.066, 0.025, graffi), (0.06, 0.018, graffi)][::-1], graffi, 12)


def biliardo():
    r, col = fk.root('biliardo')
    P, C, F = Pezzo(601, 0.55), Pezzo(602, 0.3, terra=False), Pezzo(603, 0.2, terra=False)
    seme = 0
    for z in (-1.1, 0, 1.1):
        for x in (-0.55, 0.55):
            gamba(P, x, z, seme)
            seme += 1
    for z in (-1.1, 0, 1.1):  # i piedi: tre buoni, uno su un mattone di carta, uno nella scatoletta
        for x in (-0.55, 0.55):
            P.tornio(x, z, [(0.05, 0.0), (0.055, 0.02)], FERRO_S, 10)
    for i in range(5):  # sotto la gamba corta: giornali piegati
        P.asse(0.46, 0.64, 0.002 + i * 0.006, 0.0075 + i * 0.006, 1.02, 1.18, scala(CARTA, 0.75 + 0.07 * (i % 3)), gira=(0, 0.12 * (i - 2), 0), storta=0.004)
    # la gamba rotta di mezzo: due staffe avvitate e il fil di ferro
    for y in (0.2, 0.33):
        P.asse(-0.62, -0.48, y, y + 0.026, -0.07, 0.07, ruggine(FERRO, y - 0.05, y + 0.05, 1.1), smusso=0.004)
        for z in (-0.045, 0.045):
            P.tubo((-0.618, y + 0.013, z), (-0.63, y + 0.013, z), 0.009, CROMO, 6)
    P.giro([(-0.55 + 0.062 * math.cos(i * 0.9), 0.245 + i * 0.0035, 0.062 * math.sin(i * 0.9)) for i in range(22)], 0.0032, FERRO, 4)
    # traverse fra le gambe
    for x in (-0.55, 0.55):
        P.asse(x - 0.03, x + 0.03, 0.525, 0.6, -1.03, 1.03, legno(NOCE_S), n=(1, 1, 12))
    for z in (-1.1, 1.1):
        P.asse(-0.48, 0.48, 0.525, 0.6, z - 0.03, z + 0.03, legno(NOCE_S), n=(8, 1, 1))

    # la fascia: specchiature incorniciate, una assicella rifatta con legno di cassetta
    def fascia(a, b, lato, asse):
        q = (HX if asse == 'z' else HZ) - 0.024
        m = 0.03
        A = lambda u0, u1, y0, y1, d0, d1, c, **k: (P.asse(*sorted((lato * (q - d0), lato * (q + d1))), y0, y1, u0, u1, c, **k) if asse == 'z' else P.asse(u0, u1, y0, y1, *sorted((lato * (q - d0), lato * (q + d1))), c, **k))
        A(a, b, 0.615, ALTA - 0.03, 0.02, 0.0, legno(NOCE_S, 0.6), n=(1, 2, 14) if asse == 'z' else (10, 2, 1))
        A(a, b, 0.605, 0.635, 0.0, 0.014, legno(NOCE), smusso=0.004)
        A(a, b, 0.775, 0.8, 0.0, 0.012, legno(NOCE), smusso=0.004)
        n = 3 if asse == 'z' and b - a > 0.9 else 2
        for i in range(n + 1):
            u = a + (b - a) * i / n
            u = min(max(u, a + m), b - m)
            A(u - m, u + m, 0.63, 0.78, 0.0, 0.01, legno(NOCE), smusso=0.003)
    for s in (-1, 1):
        fascia(-1.24, -0.045, s, 'z')
        fascia(0.045, 1.24, s, 'z')
        fascia(-0.66, 0.66, s, 'x')
    P.asse(-0.712, -0.693, 0.64, 0.772, 0.47, 0.8, lambda p: scala(LEGNO_C, 0.9 + 0.25 * onde(p.x, p.z * 5, 6)), storta=0.006, n=(1, 1, 4))
    for z in (0.49, 0.78):
        for y in (0.66, 0.75):
            P.tubo((-0.711, y, z), (-0.716, y, z), 0.006, RUGGINE, 6)
    # il fondo scuro, che dalle buche non si veda il pavimento
    P.asse(-0.6, 0.6, 0.62, 0.64, -1.2, 1.2, NOCE_S)

    # il panno: a quadretti fitti, coi fori delle buche
    n1, n2 = 44, 84
    X, Z = FX + 0.062, FZ + 0.062
    q = lambda i, j: Vector((-X + 2 * X * i / n1, TOP, -Z + 2 * Z * j / n2))
    raggio = lambda i: 0.05

    def nel(p):
        for i, (bx, bz) in enumerate(BUCHE):
            d = Vector((p.x - bx, 0, p.z - bz))
            if d.length < raggio(i):
                return i, d
        return None

    def posa(p):
        h = nel(p)
        if h and h[1].length > 1e-6:
            bx, bz = BUCHE[h[0]]
            o = Vector((bx, TOP - 0.006, bz)) + h[1].normalized() * raggio(h[0])
            return o
        return p + Vector((0, -0.0004 + 0.0006 * onde(p.x, p.z, 4), 0))
    pts = [q(i, j) for i in range(n1 + 1) for j in range(n2 + 1)]
    faces = []
    for i in range(n1):
        for j in range(n2):
            k = (i * (n2 + 1) + j, i * (n2 + 1) + j + 1, (i + 1) * (n2 + 1) + j + 1, (i + 1) * (n2 + 1) + j)
            if all(nel(pts[a]) for a in k):
                continue
            faces.append(k)
    C.facce([posa(p) for p in pts], faces, panno, lercio=0.12)

    # sponde di gomma
    for s in (-1, 1):
        for t in (-1, 1):
            a, b = sorted((t * SIDE, t * (FZ - CORNER)))
            sponda(C, None, 'z', s, a, b)
        sponda(C, None, 'x', s, -(FX - CORNER), FX - CORNER)

    # la cornice di noce, con gli intagli delle buche
    fori = [(x, z, 0.071 if z else 0.066) for x, z in BUCHE]
    w = 0.062
    c = legno()
    for s in (-1, 1):
        piano_legno(P, *sorted((s * (FX + w), s * HX)), -HZ, HZ, fori, c)
        piano_legno(P, -(FX + w), FX + w, *sorted((s * (FZ + w), s * HZ)), fori, c)
        # il bordo di fuori, arrotondato e consumato
        for lungo in ('z', 'x'):
            m, k = (HX, HZ) if lungo == 'z' else (HZ, HX)
            giri = []
            for i in range(25):
                u = (k + 0.008) * (i / 12 - 1)
                sbecco = 0.012 if (lungo, s, i) in (('z', 1, 5), ('z', -1, 17), ('x', 1, 20)) else 0
                riga = [(m, ALTA), (m + 0.008 - sbecco, ALTA - 0.007 - sbecco), (m + 0.008 - sbecco * 0.5, ALTA - 0.05), (m - 0.004, ALTA - 0.062), (m - 0.05, ALTA - 0.062)]
                giri.append([Vector((s * a, y, u)) if lungo == 'z' else Vector((u, y, s * a)) for a, y in riga])
            v = [p for g in giri for p in g]
            f = [(i * 5 + j, i * 5 + j + 1, (i + 1) * 5 + j + 1, (i + 1) * 5 + j) for i in range(24) for j in range(4)]
            if (s > 0) == (lungo == 'z'):
                f = [x[::-1] for x in f]
            P.facce(v, f, lambda p: misto(c(p), CHIARO, 0.3 + 0.7 * max(0, onde(p.x, p.z, 7, 12))) if p.y > ALTA - 0.01 else c(p), lercio=0.35)
    # le tacche d'osso: ne mancano due
    for s in (-1, 1):
        for i, z in enumerate((-0.86, -0.575, -0.29, 0.29, 0.575, 0.86)):
            if (s, i) != (1, 1):
                F.macchia('y+', (s * 0.67, ALTA + 0.0016, z), 0.011, 0.011, scala(OSSO, 0.8 + 0.04 * i), 4, 0.05)
        for i, x in enumerate((-0.28, 0, 0.28)):
            if (s, i) != (-1, 2):
                F.macchia('y+', (x, ALTA + 0.0016, s * 1.25), 0.011, 0.011, scala(OSSO, 0.9), 4, 0.05)

    # le buche: il pozzo nero, la bocca di ghisa ottonata, la rete (una è una calza di spago, una è rotta)
    for i, (x, z) in enumerate(BUCHE):
        R = 0.071 if z else 0.066
        v = [Vector((x + math.cos(2 * math.pi * k / 16) * rr, y, z + math.sin(2 * math.pi * k / 16) * rr)) for rr, y in ((R, ALTA), (0.052, TOP - 0.01), (0.05, TOP - 0.09), (0.03, TOP - 0.11)) for k in range(16)]
        f = [(g * 16 + k, g * 16 + (k + 1) % 16, (g + 1) * 16 + (k + 1) % 16, (g + 1) * 16 + k) for g in range(3) for k in range(16)] + [tuple(48 + k for k in range(16))[::-1]]
        # il pozzo si vede da dentro; verso il panno la parete non c'è
        verso = Vector((-x, 0, -z)).normalized() if z else Vector((-math.copysign(1, x), 0, 0))
        def aperta(q, i=i):
            m = sum((v[a] for a in q), Vector()) / len(q) - Vector((x, 0, z))
            return m.y > TOP - 0.012 and Vector((m.x, 0, m.z)).normalized().dot(verso) > 0.42
        P.facce(v, [q for q in f if not aperta(q)], lambda p: scala(CUOIO, 0.75) if p.y > TOP else misto((0.03, 0.025, 0.02), CUOIO, max(0, (p.y - TOP + 0.06) / 0.09)), lercio=0.1)
        # la ghiera: un ferro di cavallo aperto verso il panno
        base = math.atan2(-verso.z, -verso.x)
        largo = 2.0 if z else 1.62
        n = 14
        giro = []
        ott = ruggine(scala(OTTONE, (1, 0.86, 1.08, 0.75, 0.95, 1.02)[i]), ALTA - 0.06, ALTA + 0.03, 0.55)
        for k in range(n + 1):
            a = base - largo + 2 * largo * k / n
            d = Vector((math.cos(a), 0, math.sin(a)))
            giro.append([Vector((x, 0, z)) + d * rr + Vector((0, y, 0)) for rr, y in ((R - 0.006, ALTA - 0.004), (R - 0.004, ALTA + 0.006), (R + 0.008, ALTA + 0.009), (R + 0.02, ALTA + 0.005), (R + 0.024, ALTA - 0.004))])
        vv = [p for g in giro for p in g]
        ff = [(k * 5 + j, k * 5 + j + 1, (k + 1) * 5 + j + 1, (k + 1) * 5 + j) for k in range(n) for j in range(4)] + [tuple(range(5)), tuple(n * 5 + j for j in reversed(range(5)))]
        import bmesh
        bmesh.ops.recalc_face_normals(P.bm, faces=P.facce(vv, ff, ott, lercio=0.4))
        for k in (0.16, 0.5, 0.84):
            a = base - largo + 2 * largo * k
            p = Vector((x + math.cos(a) * (R + 0.014), ALTA + 0.006, z + math.sin(a) * (R + 0.014)))
            P.tubo(p, p + Vector((0, 0.004, 0)), 0.005, FERRO_S if (i + int(k * 10)) % 4 else CROMO, 6)
        # la rete sotto, che esce di lato
        fuori = Vector((x, 0, z)) - verso * 0.045
        spago = (TELA, scala(TELA, 0.7), (0.5, 0.42, 0.3), TELA, (0.24, 0.3, 0.42), scala(TELA, 0.8))[i]
        if i == 3:  # rotta: resta qualche filo
            for k in range(4):
                P.filo(fuori + Vector((0.03 * math.cos(k * 1.6), 0.75, 0.03 * math.sin(k * 1.6))) - Vector((0, 0, 0)), fuori + Vector((0.05 * math.cos(k * 1.6 + 0.4), 0.6 - 0.03 * k, 0.05 * math.sin(k * 1.6 + 0.4))), 0.0025, spago, 0.02, 4)
            continue
        prof = [(0.052, 0.77), (0.058, 0.72), (0.05, 0.665), (0.028, 0.63)]
        m = 8
        for g in range(3):
            for k in range(m):
                for gira in (1, -1):
                    a0, a1 = 2 * math.pi * (k + g * 0.5) / m, 2 * math.pi * (k + g * 0.5 + gira * 0.5) / m
                    (r0, y0), (r1, y1) = prof[g], prof[g + 1]
                    P.tubo(fuori + Vector((r0 * math.cos(a0), y0, r0 * math.sin(a0))), fuori + Vector((r1 * math.cos(a1), y1, r1 * math.sin(a1))), 0.0026, spago, 3)
        P.cerchio(fuori + Vector((0, 0.772, 0)), 0.053, 0.005, CUOIO, 'y', 4, 12)

    # le disgrazie: sigarette spente sul legno, il cerchio dei bicchieri, il nastro sullo spacco
    for x, z, g in ((0.655, 0.42, 0.3), (0.67, 0.47, -0.4), (-0.665, -0.37, 1.2), (-0.35, 1.262, 0.1), (0.66, -1.0, 0.8)):
        F.macchia('y+', (x, ALTA + 0.0012, z), 0.007, 0.02, (0.07, 0.045, 0.03), 7, 0.3, gira=g)
    for x, z in ((-0.668, 0.7), (-0.662, 0.76), (0.14, -1.252)):
        for k in range(14):
            if (k * 5) % 14 > 2:
                a0, a1 = 2 * math.pi * k / 14, 2 * math.pi * (k + 1) / 14
                F.nastro('y+', (x + 0.031 * math.cos(a0), ALTA + 0.0012, z + 0.031 * math.sin(a0)), (x + 0.031 * math.cos(a1), ALTA + 0.0012, z + 0.031 * math.sin(a1)), 0.005, (0.13, 0.065, 0.04))
    for z, g in ((-0.78, 0.05), (-0.74, -0.08)):
        F.nastro('y+', (-0.624, ALTA + 0.002, z), (-0.722, ALTA + 0.002, z + g * 0.3), 0.028, scala(SCOTCH, 1.15))
    for k in range(26):  # i graffi degli anelli e delle fibbie
        s, z = (-1) ** k, -1.2 + k * 0.095
        if abs(z) > 0.1:
            x, d = s * (0.645 + 0.011 * (k * 7 % 6)), 0.012 + 0.006 * (k % 4)
            F.nastro('y+', (x - d * 0.5 * s, ALTA + 0.0012, z - d), (x + d * 0.4, ALTA + 0.0012, z + d), 0.0022, misto(CHIARO, NOCE, 0.25 * (k % 3)))
    # il panno strappato e ricucito: la toppa di un altro verde coi punti neri, e un secondo taglietto
    t = Vector((0.235, TOP + 0.0013, 0.3))
    F.rett('y+', t, 0.13, 0.1, (0.12, 0.27, 0.2), gira=0.35, n=(3, 3))
    cg, sg = math.cos(0.35), math.sin(0.35)
    for k in range(20):
        u, v = ((-0.065 + 0.0217 * (k % 7), 0.05 * (1 if k < 7 else -1)) if k < 14 else (0.065 * (1 if k < 17 else -1), -0.033 + 0.033 * ((k - 14) % 3)))
        dritto = (0, 0.011) if k < 14 else (0.011, 0)
        pt = lambda a, b: t + Vector((-(a * sg + b * cg), 0.001, -(a * cg - b * sg)))
        F.nastro('y+', pt(u - dritto[0], v - dritto[1]), pt(u + dritto[0], v + dritto[1]), 0.0036, (0.06, 0.06, 0.05))
    F.nastro('y+', (-0.21, TOP + 0.0013, -0.33), (-0.13, TOP + 0.0013, -0.25), 0.005, (0.16, 0.14, 0.1))
    for k in range(5):
        c0 = Vector((-0.2 + k * 0.015, TOP + 0.002, -0.32 + k * 0.015))
        F.nastro('y+', c0 + Vector((-0.009, 0, 0.009)), c0 + Vector((0.009, 0, -0.009)), 0.003, (0.75, 0.7, 0.58))
    # le bruciature e la riga di partenza a gesso, mezza cancellata
    for x, z in ((0.4, 0.55), (-0.42, 0.21), (0.08, -1.02)):
        F.macchia('y+', (x, TOP + 0.0012, z), 0.009, 0.007, (0.05, 0.05, 0.035), 7, 0.3)
    for k in range(13):
        if k not in (3, 4, 9):
            x = -0.5 + k * 0.08
            F.nastro('y+', (x, TOP + 0.0011, 0.62 + 0.002 * math.sin(k)), (x + 0.07, TOP + 0.0011, 0.62), 0.004, scala((0.55, 0.62, 0.52), 0.8 + 0.12 * (k % 3)))
    F.macchia('y+', (0, TOP + 0.0014, -0.5), 0.008, 0.008, (0.08, 0.1, 0.07), 8, 0.1)
    for x, z in ((0.05, 0.7), (-0.07, 0.68), (0.015, 0.55), (0.3, 1.0)):
        F.macchia('y+', (x, TOP + 0.0012, z), 0.013, 0.008, misto(GESSO, PANNO_L, 0.5), 7, 0.45)

    # la mensola a capotavola per le palle vinte (punto_mensola: la prima palla, poi verso +x)
    for y0, y1, z0, z1 in ((0.838, 0.85, -1.402, -1.305), (0.85, 0.872, -1.402, -1.392)):
        P.asse(-0.56, 0.56, y0, y1, z0, z1, legno(scala(NOCE, 1.15)), n=(12, 1, 1))
    for x in (-0.56, 0.548):
        P.asse(x, x + 0.012, 0.838, 0.9, -1.402, -1.305, legno(NOCE))
    for x in (-0.42, 0.42):
        P.asse(x - 0.012, x + 0.012, 0.76, 0.838, -1.38, -1.3, ruggine(FERRO, 0.7, 0.85, 0.8), storta=0.004)
    T.vuoto('punto_mensola', r, col, (-0.511, 0.884, -1.348))
    # il gessetto consumato, il posacenere di latta pieno
    P.asse(0.64, 0.664, ALTA, ALTA + 0.02, 0.98, 1.004, (0.2, 0.32, 0.48), gira=(0, 0.4, 0))
    F.macchia('y+', (0.652, ALTA + 0.0215, 0.992), 0.008, 0.008, (0.13, 0.2, 0.32), 7, 0.2)
    P.tornio(-0.668, 0.98, [(0.03, ALTA), (0.042, ALTA + 0.016), (0.045, ALTA + 0.017), (0.038, ALTA + 0.006), (0.001, ALTA + 0.005)], (0.5, 0.5, 0.46), 12, tappi=False)
    for k in range(6):
        a = k * 1.9
        p = Vector((-0.668 + 0.017 * math.cos(a), ALTA + 0.012 + 0.002 * (k % 3), 0.98 + 0.017 * math.sin(a)))
        d = Vector((math.cos(a * 2.3), 0.12, math.sin(a * 2.3))) * 0.012
        P.tubo(p - d, p, 0.0036, (0.78, 0.74, 0.62), 5)
        P.tubo(p, p + d, 0.0037, (0.7, 0.45, 0.2), 5)
    # la targhetta del circolo
    P.asse(HX - 0.026, HX - 0.008, 0.675, 0.735, 0.55, 0.7, ruggine(OTTONE, 0.65, 0.76, 0.5), smusso=0.003)
    F.scritta('КЛУБ №7', 0.022, 'x+', (HX - 0.006, 0.712, 0.625), (0.12, 0.08, 0.04), 0.0, largo=0.12, tremolio=0.0)
    F.scritta('1961', 0.016, 'x+', (HX - 0.006, 0.688, 0.625), (0.12, 0.08, 0.04), 0.0, tremolio=0.0)
    P.fai('tavolo', r, col)
    C.fai('panno', r, col)
    F.fai('piatto_segni', r, col, 0)
    urto('corpo', -HX, HX, 0, 0.92, -HZ, HZ, r, col)


def palla():
    """avorio finto ingiallito, col numero (lo mette il catalogo) e due sbeccature; la battente è rossa"""
    for v, base, scuro in (('bianca', (0.88, 0.82, 0.67), (0.6, 0.48, 0.3)), ('battente', (0.56, 0.06, 0.05), (0.26, 0.03, 0.03))):
        r, col = fk.root('palla-biliardo-' + v)
        P = Pezzo(610, 0.0, terra=False)

        def c(p):
            q = p * 40
            n = noise.noise(q) * 0.6 + noise.noise(q * 2.7) * 0.4
            k = misto(base, scuro, max(0, n - 0.08) * 1.3)
            return misto(k, (0.95, 0.9, 0.8) if v == 'bianca' else (0.75, 0.3, 0.24), max(0, -n - 0.25) * 1.6)
        P.palla(0, 0, 0, 0.034, 0.034, 0.034, c, 20, 12)
        P.fai('palla', r, col, 3)


def stecca():
    """la punta nell'origine, il manico verso +z: puntale di cuoio col gesso, ghiera, innesti a punta e il nastro da
    idraulico dove la si stringe"""
    r, col = fk.root('stecca')
    P = Pezzo(620, 0.25, terra=False)
    at = Matrix.Rotation(math.pi / 2, 4, 'X')  # y del tornio → z
    acero = lambda p: scala((0.74, 0.57, 0.35), 1 + 0.25 * noise.noise(Vector((p.x * 90, p.y * 3, p.z * 90))))
    noce = lambda p: scala(NOCE, 1 + 0.5 * noise.noise(Vector((p.x * 70, p.y * 5, p.z * 70))))
    giri = [(0.004, 0.0), (0.0058, 0.003, GESSO), (0.0062, 0.011, (0.3, 0.2, 0.14)), (0.0064, 0.0115, OSSO), (0.0066, 0.032, OSSO), (0.0067, 0.0325, acero)]
    giri += [(0.0067 + 0.0045 * k / 10, 0.0325 + 0.76 * k / 10, acero) for k in range(1, 11)]
    giri += [(0.0116, 0.793, OTTONE), (0.0118, 0.812, OTTONE), (0.0116, 0.8125, noce)]
    giri += [(0.0116 + 0.0036 * k / 5, 0.8125 + 0.25 * k / 5, noce) for k in range(1, 6)]
    for k in range(9):  # il nastro nero, a giri
        giri += [(0.0166, 1.066 + k * 0.026, NERO), (0.0159, 1.0905 + k * 0.026, scala(NERO, 1.7))]
    giri += [(0.0158, 1.31, noce), (0.0165, 1.42, noce), (0.0168, 1.4205, NERO), (0.0165, 1.447, NERO), (0.012, 1.452, NERO)]
    P.tornio(0, 0, giri, None, 10, at=at)
    for i in range(4):  # gli innesti: punte di legno chiaro nel manico
        a = i * math.pi / 2 + 0.4
        d, l = Vector((math.cos(a), math.sin(a), 0)), Vector((-math.sin(a), math.cos(a), 0))
        P.facce([d * 0.0121 - l * 0.004 + Vector((0, 0, 0.816)), d * 0.0121 + l * 0.004 + Vector((0, 0, 0.816)), d * 0.0149 + Vector((0, 0, 1.0))], [(0, 1, 2), (2, 1, 0)], (0.7, 0.54, 0.33))
    P.fai('stecca', r, col, 1.0)


def lampada():
    """la lampada lunga sul tavolo: tre campane di latta verde su un tubo, due catene al soffitto; una campana è
    ammaccata e una lampadina è fulminata. Origine al centro del tubo, lunga lungo z; le catene arrivano a +0.95"""
    r, col = fk.root('lampada-biliardo')
    P, L, F = Pezzo(630, 0.5, terra=False), Pezzo(631, 0.0, terra=False), Pezzo(632, 0.2, terra=False)
    P.tubo((0, 0, -0.92), (0, 0, 0.92), 0.016, ruggine(OTTONE, -0.05, 0.05, 0.5), 8)
    for z in (-0.92, 0.92):
        P.palla(0, 0, z, 0.024, 0.024, 0.024, OTTONE, 8, 6)
    for z in (-0.5, 0.5):  # le catene
        for k in range(18):
            P.cerchio((0, 0.035 + k * 0.053, z), 0.017, 0.0036, FERRO, 'x' if k % 2 else 'z', 3, 8, schiaccia=1.0)
        P.tornio(0, z, [(0.05, 0.945), (0.045, 0.965)], FERRO_S, 8)
    P.filo((0, 0.95, 0.42), (0, 0.02, 0.3), 0.005, NERO, 0.05, 8, 4)
    for i, z in enumerate((-0.68, 0, 0.68)):
        def bozza(p, i=i, z=z):
            if i == 2 and p.x > 0.05:
                k = max(0, 1 - Vector((p.x - 0.17, p.y + 0.15, p.z - z - 0.05)).length / 0.13)
                return p + Vector((-0.045 * k, 0.03 * k, 0))
            return p
        smalto = lambda p, i=i: misto(scala((0.08, 0.27, 0.17), 1 + 0.4 * onde(p.x + p.y, p.z, 8, i)), RUGGINE, max(0, onde(p.x * 1.4, p.z, 9, i + 3) - 0.12) * 1.8 + max(0, -p.y - 0.165) * 9)
        P.tornio(0, z, [(0.024, -0.005), (0.03, -0.035), (0.05, -0.05), (0.12, -0.105), (0.19, -0.19)][::-1], smalto, 18, at=bozza, tappi=False)
        P.tornio(0, z, [(0.186, -0.19), (0.116, -0.11), (0.047, -0.056), (0.02, -0.045)], lambda p: scala((0.82, 0.78, 0.62), 1 + 0.2 * onde(p.x, p.z, 9)), 18, at=bozza, tappi=False)
        P.cerchio((0, -0.19, z), 0.188, 0.0045, ruggine((0.09, 0.2, 0.14), -0.2, -0.18, 1), 'y', 4, 18, at=bozza)
        P.post(0, z, -0.09, -0.045, 0.017, (0.12, 0.1, 0.09), seg=8)
        (P if i == 2 else L).palla(0, -0.118, z, 0.029, 0.036, 0.029, (0.3, 0.29, 0.26) if i == 2 else (1.0, 0.86, 0.55), 10, 7)
    F.nastro('x+', (0.0175, 0.0, 0.2), (0.0175, 0.0, 0.29), 0.034, SCOTCH)
    P.fai('lampada', r, col, 0.8)
    L.fai('luce_bulbi', T.vuoto('pezzo_bulbi', r, col), col, 3)  # si spengono con l'interruttore del garage
    F.fai('piatto_nastro', r, col, 0)


ASSETS = {'biliardo': biliardo, 'palla-biliardo': palla, 'stecca': stecca, 'lampada-biliardo': lampada}


def foto(cartella, aid):
    """un'occhiata senza aprire il gioco"""
    sc = bpy.context.scene
    ob = [o for o in bpy.data.objects if o.type == 'MESH' and not o.name.startswith('col_')]
    m = bpy.data.materials.new('v')
    m.use_nodes = True
    n = m.node_tree.nodes.new('ShaderNodeVertexColor')
    n.layer_name = 'Col'
    m.node_tree.links.new(n.outputs['Color'], m.node_tree.nodes['Principled BSDF'].inputs['Base Color'])
    m.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = 0.8
    for o in ob:
        o.data.materials.clear()
        o.data.materials.append(m)
    for o in bpy.data.objects:
        if o.name.startswith('col_'):
            o.hide_render = True
    sc.world = sc.world or bpy.data.worlds.new('w')
    sc.world.use_nodes = True
    sc.world.node_tree.nodes['Background'].inputs[0].default_value = (0.5, 0.5, 0.55, 1)
    sole = bpy.data.objects.new('s', bpy.data.lights.new('s', 'SUN'))
    sole.data.energy = 2.5
    sole.rotation_euler = (0.5, 0.5, 0)
    sc.collection.objects.link(sole)
    cam = bpy.data.objects.new('c', bpy.data.cameras.new('c'))
    cam.data.clip_start = 0.01
    sc.collection.objects.link(cam)
    sc.camera = cam
    sc.render.resolution_x, sc.render.resolution_y = 1200, 800
    sc.render.engine = 'BLENDER_EEVEE'
    sc.view_settings.view_transform = 'Standard'
    viste = {'biliardo': [((2.0, 1.9, 2.3), (0, 0.6, 0)), ((-0.2, 1.75, 1.75), (0, 0.8, 0.1)), ((-2.2, 0.75, 1.0), (0, 0.6, 0)), ((0.15, 1.25, -0.72), (0.6, 0.85, -1.2))],
             'palla-biliardo': [((0.05, 0.1, 0.22), (0.03, 0, 0))], 'stecca': [((0.5, 0.3, 0.5), (0, 0, 0.6))], 'lampada-biliardo': [((1.6, -0.5, 1.4), (0, 0.1, 0))]}[aid]
    for i, (p, a) in enumerate(viste):
        p, a = (Vector((q[0], -q[2], q[1])) for q in (p, a))
        cam.location = p
        cam.rotation_euler = (a - p).to_track_quat('-Z', 'Y').to_euler()
        sc.render.filepath = os.path.join(cartella, '%s-%d.png' % (aid, i))
        bpy.ops.render.render(write_still=True)


args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
dove = None
if '--foto' in args:
    i = args.index('--foto')
    dove = args[i + 1]
    del args[i:i + 2]
bpy.context.preferences.filepaths.save_version = 0
for aid in args or ASSETS:
    fk.new_file()
    ASSETS[aid]()
    fk.lay_out()
    os.makedirs(os.path.join(BASE, aid), exist_ok=True)
    fk.export_all(os.path.join(BASE, aid), aid)
    print('FATTO', aid, sum(len(p.vertices) - 2 for o in bpy.data.objects if o.type == 'MESH' and not o.name.startswith('col_') for p in o.data.polygons), 'triangoli')
    if dove:
        foto(dove, aid)
