# La roba moldava (Phil, 1 gennaio): il nai (flauto di Pan), la camicia ricamata, la brocca di terracotta dipinta; e la
# pelliccia della nonna rifatta, quella che venduta sblocca la giacca (blender/pupazzo/vestiti/grado.py: nonna()).
# Coordinate del gioco (x, y su, z), origine alla base, davanti +z; il lato più lungo è `size` in shared/src/items.ts.
# Si lancia: blender -b --factory-startup --python blender/bottino/bottino5.py -- [id...]
import math, builtins, os, random, sys
if __name__ == '__main__':
    HERE = os.path.dirname(os.path.abspath(__file__))
    sys.dont_write_bytecode = True
    for d in ('persona', 'sputnik', 'bottino'):
        sys.path.insert(0, os.path.join(os.path.dirname(HERE), d))
    import fredkit
    builtins.fk, builtins.fk_new = fredkit, fredkit.new_file
import sputnik as S
from mathutils import Matrix
from bottino import ball, disc, k, BLACK, WHITE
fk = builtins.fk
gbox, gcyl, gtube = S.gbox, S.gcyl, S.gtube
sin, cos, pi, tau = math.sin, math.cos, math.pi, math.tau
CREMA, ROSSO, NERO = (.84, .79, .67), (.6, .12, .1), (.12, .1, .1)


def faccia(P, pts, c, mottle=.05):
    """una faccia coi punti in coordinate del gioco"""
    P._add([(x, -z, y) for x, y, z in pts], [tuple(range(len(pts)))], c, mottle=mottle, dirt=False)


def rete(P, righe, colore, chiusa=True, mottle=.05):
    """una superficie da righe di punti, dal basso in su; colore(j, i)"""
    n = len(righe[0])
    for j in range(len(righe) - 1):
        for i in range(n if chiusa else n - 1):
            q = (i + 1) % n
            faccia(P, (righe[j][i], righe[j][q], righe[j + 1][q], righe[j + 1][i]), colore(j, i), mottle)


def tornio(P, prof, colore, n=28):
    """gira il profilo [(raggio, y)] attorno all'asse"""
    rete(P, [[(r * sin(tau * i / n), y, r * cos(tau * i / n)) for i in range(n)] for r, y in prof], colore)


# ============================================================ nai: le canne in fila, legate, sulla base curva
def nai():
    r, col = fk.root('bottino-nai')
    P = fk.Part(510)
    N = 15
    at = lambda u: (-.13 + .26 * u, .034 * (1 - (2 * u - 1) ** 2))       # la fila è ad arco, la pancia davanti
    for i in range(N):
        u = i / (N - 1); x, z = at(u)
        h = .215 - .145 * u ** .8; ra = .0102 - .003 * u
        c = ((.68, .48, .24), (.6, .41, .2), (.73, .54, .29))[i % 3]
        gtube(P, (x, .012, z), (x, .012 + h, z), ra, c, seg=10, **k)
        gcyl(P, x, z, .0105 + h, .0135 + h, ra * .68, BLACK, seg=10, **k)   # il buco
        for q in (.45, .78):                                                # i nodi della canna
            gtube(P, (x, .012 + h * q, z), (x, .0145 + h * q, z), ra * 1.1, (.45, .29, .14), seg=10, **k)
    # la base di legno e le due fascette intagliate, davanti e dietro
    for y0, y1, off, c in ((0, .024, .0125, (.33, .17, .08)), (.05, .064, .0115, (.33, .17, .08))):
        for i in range(24):
            a, b = at(i / 24), at((i + 1) / 24)
            for s in (1, -1):
                pa, pb = [(p[0] * 1.06, p[1] + s * off) for p in (a, b)]
                faccia(P, [(pa[0], y0, pa[1]), (pb[0], y0, pb[1]), (pb[0], y1, pb[1]), (pa[0], y1, pa[1])][::s], c)
            for y, s in ((y0, -1), (y1, 1)):
                q = [(a[0] * 1.06, y, a[1] + off), (b[0] * 1.06, y, b[1] + off), (b[0] * 1.06, y, b[1] - off), (a[0] * 1.06, y, a[1] - off)]
                faccia(P, q[::s], c)
            if i % 2 == 0:                                                 # i rombi, chiari e rossi
                x, z = at((i + .5) / 24); ym = (y0 + y1) / 2; t = (y1 - y0) * .3
                faccia(P, [(x * 1.06 - .004, ym, z + off + .001), (x * 1.06, ym - t, z + off + .001), (x * 1.06 + .004, ym, z + off + .001), (x * 1.06, ym + t, z + off + .001)],
                       ROSSO if i % 4 else CREMA)
    for s in (0, 1):                                                       # le teste della base
        x, z = at(s); gbox(P, x * 1.06 - .003, x * 1.06 + .003, 0, .026, z - .0135, z + .0135, (.27, .13, .06), **k)
    # il laccio tricolore stinto, che pende da un lato
    for j, c in enumerate(((.16, .25, .48), (.76, .6, .18), (.6, .12, .1))):
        z = at(0)[1] + .016 + j * .003
        gtube(P, (-.139, .06, z - .01), (-.15 - j * .004, .02, z + .008), .0022, c, seg=5, **k)
        gtube(P, (-.15 - j * .004, .02, z + .008), (-.145 - j * .008, .003, z + .03), .0022, c, seg=5, **k)
    P.make('nai', r, col)
    return [r]


# ============================================================ la camicia ricamata, piegata: il davanti col ricamo, le maniche sopra
def camicia():
    r, col = fk.root('bottino-camiciaRicamata')
    P = fk.Part(520); rnd = random.Random(4)
    W, D = .135, .17                                                       # mezza larghezza e mezza lunghezza
    alto = lambda x, z: .046 + .007 * sin(x * 21 + 1) * cos(z * 17) - .02 * max(0, abs(x) / W - .8) * 5 * .3
    # gli strati piegati: si vedono sui fianchi
    for j, (y0, y1, e) in enumerate(((0, .013, 0), (.013, .026, -.004), (.026, .04, -.001))):
        n = 24; righe = []
        for y, g in ((y0, -.006), (y0 + .003, 0), (y1 - .003, 0), (y1, -.006)):
            righe.append([((W + e + g) * max(-1, min(1, 1.5 * cos(tau * i / n))), y, (D + e + g) * max(-1, min(1, 1.5 * sin(tau * i / n)))) for i in range(n)][::-1])
        rete(P, righe, lambda jj, i: tuple(x * (.9 if jj == 1 else .74) for x in CREMA))
    nx, nz = 18, 22
    X = lambda i: -W + 2 * W * i / nx
    Z = lambda j: -D + 2 * D * j / nz
    for i in range(nx):
        for j in range(nz):
            q = [(X(i + a), alto(X(i + a), Z(j + b)) - (.008 if (i + a) in (0, nx) or (j + b) in (0, nz) else 0), Z(j + b)) for a, b in ((0, 0), (0, 1), (1, 1), (1, 0))]
            faccia(P, q, CREMA, .03)
    def punto(x, z, c, t=.0034, su=.0016):                                 # un punto di ricamo: un rombo
        y = alto(x, z) + su
        faccia(P, [(x - t, y, z), (x, y, z + t), (x + t, y, z), (x, y, z - t)], c)
    # il collo tondo arricciato, aperto davanti, coi laccetti e le nappe
    for i in range(22):
        a = tau * i / 22; b = tau * (i + 1) / 22
        p, q = [(.045 * sin(t), .054, -.118 + .03 * cos(t)) for t in (a, b)]
        gtube(P, p, q, .0065, (ROSSO, CREMA)[i % 2], seg=7, **k)
    P_scollo = [(.038 * sin(tau * i / 16), .0545, -.118 + .024 * cos(tau * i / 16)) for i in range(16)]
    faccia(P, P_scollo, (.5, .45, .37))
    gbox(P, -.0022, .0022, .0525, .0545, -.09, -.02, (.42, .37, .3), **k)
    for s in (-1, 1):
        gtube(P, (s * .004, .056, -.088), (s * .02, .055, -.05), .0018, ROSSO, seg=5, **k)
        gtube(P, (s * .02, .055, -.05), (s * .016, .055, -.018), .0018, ROSSO, seg=5, **k)
        gtube(P, (s * .016, .056, -.02), (s * .018, .056, .004), .0055, ROSSO, seg=7, r1=.0075, **k)
    # il ricamo sul petto: due strisce di rombi e croci, rosse e nere, per parte
    for s in (-1, 1):
        for j in range(20):
            z = -.075 + j * .0118
            punto(s * .032, z, ROSSO if j % 2 else NERO, .0052)
            punto(s * .044, z + .0059, NERO if j % 2 else ROSSO, .0038)
            if j % 3 == 0: punto(s * .032, z, (.76, .6, .18), .002, .0026)
    # le maniche ripiegate sopra, larghe, col ricamo fitto: fila su fila, e il polso stretto
    for s in (-1, 1):
        n = 12
        def sez(t):
            x = s * (.118 - .05 * t); z = -.13 + .235 * t; w = .026 * (1 - .45 * max(0, t - .8) * 5); h = .013 * (1 - .3 * max(0, t - .8) * 5)
            return [(x + w * cos(tau * i / n), alto(x, z) + .008 + h * sin(tau * i / n) + .002 * sin(i * 2.1 + t * 9), z - s * 0 + .2 * s * w * cos(tau * i / n)) for i in range(n)]
        M = 30
        def tinta(j, i):
            su = 1 <= i <= 4                                               # sopra
            if j >= M - 2: return ROSSO
            if j >= M - 4: return NERO
            if su and 3 <= j <= 7: return (ROSSO, NERO)[(i + j) % 2]       # la banda della spalla
            if su and j in (9, 10): return (.76, .6, .18)
            if su and 12 <= j <= 24 and (i + j) % 4 < 2: return (ROSSO, NERO)[(j // 4) % 2]
            return CREMA
        righe = [sez(j / M) for j in range(M + 1)]
        rete(P, [q[::-1] for q in righe] if s < 0 else righe, tinta if s > 0 else (lambda j, i: tinta(j, (n - 2 - i) % n)))
        for t in (0, 1):
            q = sez(t); faccia(P, q if (t == 1) else q[::-1], CREMA)
    # una macchia vecchia di vino: la nonna non l'ha mai mandata via
    for dx, dz, ra in ((0, 0, .013), (.014, .009, .006), (-.011, .013, .004)):
        x, z = -.006 + dx, .1 + dz
        faccia(P, [(x + ra * sin(tau * i / 9), alto(x, z) + .0014, z + ra * cos(tau * i / 9)) for i in range(9)], (.66, .5, .44))
    P.make('camicia', r, col)
    return [r]


# ============================================================ la brocca di terracotta, smaltata a metà e dipinta
def brocca():
    r, col = fk.root('bottino-brocca')
    P = fk.Part(530)
    COTTO, COTTO_D, SMALTO, VERDE, BRUNO = (.58, .29, .16), (.46, .22, .12), (.8, .7, .5), (.2, .38, .24), (.26, .13, .08)
    prof = [(0, 0), (.052, 0), (.056, .006), (.066, .03), (.08, .058), (.089, .085), (.091, .1), (.0905, .108), (.088, .122), (.083, .136), (.0745, .15),
            (.062, .166), (.05, .18), (.0425, .194), (.04, .208), (.0405, .222), (.045, .236), (.051, .247), (.053, .252), (.048, .252), (.039, .235), (.036, .2), (0, .17)]
    fasce = {6: BRUNO, 9: VERDE, 11: BRUNO, 16: VERDE}
    tornio(P, prof, lambda j, i: fasce.get(j) or (BLACK if j > 19 else SMALTO if 6 < j < 16 or j > 16 else COTTO_D if (i * 7 + j * 3) % 11 == 0 else COTTO), 32)
    raggio = lambda y: next(a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) for a, b in zip(prof, prof[1:]) if a[1] <= y <= b[1] and b[1] > a[1])
    def su(a, y, e=.0015):
        ra = raggio(y) + e; return (ra * sin(a), y, ra * cos(a))
    def macchia(a, y, da, dy, c, e=.0015, n=8):
        faccia(P, [su(a + da * sin(-tau * i / n), y + dy * cos(tau * i / n), e) for i in range(n)][::-1], c)
    for q in range(6):                                                     # i fiori: cinque petali e le foglie
        a = tau * q / 6
        for p in range(5): macchia(a + .1 * sin(tau * p / 5), .129 + .0085 * cos(tau * p / 5), .062, .0052, ROSSO, .0024)
        macchia(a, .129, .04, .0034, (.78, .6, .2), .0036)
        for s in (-1, 1): macchia(a + s * .27, .127, .1, .0034, VERDE)
    for q in range(22): macchia(tau * q / 22, .073, .05, .004, CREMA)      # i puntini sulla terra nuda
    n = 40                                                                 # e l'onda sotto
    for q in range(n):
        a, b = tau * q / n, tau * (q + 1) / n; f = lambda t: .05 + .0055 * sin(t * 8)
        faccia(P, [su(a, f(a) - .0022), su(b, f(b) - .0022), su(b, f(b) + .0022), su(a, f(a) + .0022)], CREMA)
    # il manico (dietro, +x), e il beccuccio di fronte; un pezzo sbeccato sull'orlo
    pts = [(.046, .236, 0), (.078, .243, 0), (.101, .225, 0), (.109, .195, 0), (.104, .163, 0), (.088, .136, 0), (.078, .128, 0)]
    for a, b in zip(pts, pts[1:]):
        gtube(P, a, b, .0098, SMALTO, seg=9, **k); ball(P, *b, .0098, .0098, .0098, SMALTO, seg=9, rings=6)
    ball(P, -.053, .246, 0, .017, .0075, .0165, SMALTO, seg=12, rings=6)
    ball(P, .03, .2525, .042, .009, .0035, .006, COTTO, seg=8, rings=4)
    # una crepa incollata, scura
    cre = [(2.5, .245), (2.56, .22), (2.47, .2), (2.57, .18), (2.5, .16), (2.62, .14)]
    for (a, y), (b, z) in zip(cre, cre[1:]): gtube(P, su(a, y, .0002), su(b, z, .0002), .0013, BRUNO, seg=4, **k)
    P.make('brocca', r, col)
    return [r]


# ============================================================ la pelliccia della nonna: sulla gruccia, e piegata sul braccio
PELO, PELO_D, PELO_L = (.27, .155, .085), (.175, .095, .055), (.37, .225, .125)
VOLPE, VOLPE_D, VOLPE_L = (.64, .42, .22), (.47, .28, .14), (.78, .6, .38)
FODERA, CUOIO = (.42, .07, .1), (.36, .26, .19)


def ciuffi(P, base, dirs, lungo, tinte, rnd, largo=.011):
    """ciocche di pelo: piramidi storte a tre lati, piantate nei punti `base` e coricate verso `dirs`"""
    for b, d in zip(base, dirs):
        L = lungo * rnd.uniform(.7, 1.25); u = (d[1], -d[0], rnd.uniform(-.3, .3)); m = math.sqrt(sum(x * x for x in u)) or 1
        u = [x / m * largo for x in u]; w = (d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0])
        m = math.sqrt(sum(x * x for x in w)) or 1; w = [x / m * largo for x in w]
        tip = tuple(b[i] + d[i] * L for i in range(3)); c = rnd.choice(tinte)
        q = [tuple(b[i] + e[0] * u[i] + e[1] * w[i] - d[i] * .006 for i in range(3)) for e in ((1, -.4), (0, .7), (-1, -.4))]
        for i in range(3): faccia(P, (q[i], q[(i + 1) % 3], tip), c)


def volpe(P, pts, ra, rnd, n=14):
    """un rotolo di pelo lungo pts: il collo, i polsi"""
    for a, b in zip(pts, pts[1:]):
        gtube(P, a, b, ra, VOLPE_D, seg=8, **k); ball(P, *b, ra, ra, ra, VOLPE_D, seg=8, rings=5)
    base, dirs = [], []
    for a, b in zip(pts, pts[1:]):
        t = [b[i] - a[i] for i in range(3)]; m = math.sqrt(sum(x * x for x in t)) or 1; t = [x / m for x in t]
        for _ in range(max(3, round(n * m / .05))):
            f = rnd.random(); d = [rnd.gauss(0, 1) for _ in range(3)]; s = sum(d[i] * t[i] for i in range(3))
            d = [d[i] - s * t[i] for i in range(3)]; m2 = math.sqrt(sum(x * x for x in d)) or 1; d = [x / m2 for x in d]
            base.append(tuple(a[i] + (b[i] - a[i]) * f + d[i] * ra * .9 for i in range(3)))
            e = [d[0] * .45, d[1] * .45 - .8, d[2] * .45]; m2 = math.sqrt(sum(x * x for x in e)) or 1; dirs.append([x / m2 for x in e])
    ciuffi(P, base, dirs, ra * .62, (VOLPE, VOLPE, VOLPE_L, VOLPE_D), rnd, ra * .36)


def pelliccia():
    out = []
    # ---- sulla gruccia: le spalle cadenti, le pelli a strisce in verticale, il collo di volpe
    r, col = fk.root('bottino-pelliccia-in-posto', 0); out.append(r)
    P = fk.Part(540); rnd = random.Random(21)
    N, M = 48, 26
    def sez(t):      # t: 0 l'orlo, 1 il collo -> (mezza larghezza, mezza profondità, y)
        y = .03 + .93 * t
        rx = .25 - .05 * t if t < .72 else .214 - .135 * ((t - .72) / .28) ** 2.2
        rz = .115 - .028 * t if t < .8 else .0926 - .03 * ((t - .8) / .2)
        return rx, rz, y
    righe = []
    for j in range(M + 1):
        rx, rz, y = sez(j / M); riga = []
        for i in range(N):
            a = tau * (i + .5) / N; f = 1 + .05 * cos(a * 8) * (1 - j / M) + rnd.uniform(-.018, .03)
            riga.append((rx * sin(a) * f, y + (rnd.uniform(-.008, .008) if j else .016 * sin(a * 5)), rz * math.copysign(abs(cos(a)) ** .8, cos(a)) * f))
        righe.append(riga)
    def tinta(j, i):
        if 17 <= i <= 20 and 5 <= j <= 7: return CUOIO                     # spelacchiata: si vede la pelle
        s = (i // 2) % 3
        return rnd.choice(((PELO_D, PELO_D, PELO), (PELO, PELO, PELO_L), (PELO_L, PELO, PELO))[s])
    apre = lambda j: 1 if j < M * .45 else 0                               # in basso il davanti resta un po' aperto
    for j in range(M):
        for i in range(N):
            if i in (0, N - 1) and apre(j): continue
            q = (i + 1) % N; faccia(P, (righe[j][i], righe[j][q], righe[j + 1][q], righe[j + 1][i]), tinta(j, i), .08)
    # la fodera rossa di raso, dentro
    for j in range(M):
        for i in range(0, N, 4):
            p = [righe[j][i], righe[j][(i + 4) % N], righe[j + 1][(i + 4) % N], righe[j + 1][i]]
            faccia(P, [(x * .95, y, z * .9) for x, y, z in p][::-1], FODERA)
    base, dirs = [], []                                                    # le ciocche, in giù
    for j in range(M):
        for i in range(N):
            if rnd.random() < .42 and not (16 <= i <= 21 and 4 <= j <= 8):
                x, y, z = righe[j][i]; m = math.hypot(x, z) or 1; base.append((x, y, z)); dirs.append((x / m * .2, -.97, z / m * .2))
    ciuffi(P, [b for b in base if b[1] > .07], [d for b, d in zip(base, dirs) if b[1] > .07], .04, (PELO_D, PELO, PELO, PELO_L), rnd, .013)
    for s in (-1, 1):                                                      # le maniche, che pendono
        p0, p1 = (s * .172, .835, 0), (s * .305, .33, .03); m = 14; R = []
        for j in range(m + 1):
            t = j / m; c = [p0[q] + (p1[q] - p0[q]) * t for q in range(3)]; c[0] += s * .03 * sin(pi * t)
            ra = .082 - .012 * t if t > .12 else .07
            R.append([(c[0] + ra * cos(tau * i / 16) * (1 + rnd.uniform(-.04, .05)), c[1] + s * .25 * ra * cos(tau * i / 16), c[2] + ra * .9 * sin(tau * i / 16)) for i in range(16)])
        rete(P, R, lambda j, i: rnd.choice(((PELO_D, PELO), (PELO, PELO_L))[(i // 2) % 2]), mottle=.08)
        base = [p for q in R[1:-1] for p in q if rnd.random() < .4]
        ciuffi(P, base, [(s * .22 + rnd.uniform(-.15, .15), -.95, rnd.uniform(-.15, .15)) for _ in base], .038, (PELO_D, PELO, PELO_L), rnd, .012)
        ce = [sum(q[i] for q in R[-1]) / 16 for i in range(3)]
        volpe(P, [(ce[0] + .062 * cos(a), ce[1], ce[2] + .055 * sin(a)) for a in [tau * i / 8 for i in range(9)]], .034, rnd)
        faccia(P, [(ce[0] + .055 * cos(tau * i / 12), ce[1] - .012, ce[2] + .05 * sin(tau * i / 12)) for i in range(12)], FODERA)
    # il collo: uno scialle di volpe che scende sul davanti
    for s in (-1, 1):
        volpe(P, [(0, .965, -.07), (s * .06, .96, -.055), (s * .098, .94, 0), (s * .086, .9, .065), (s * .058, .84, .1), (s * .034, .77, .114), (s * .022, .7, .116)], .045, rnd, 17)
    for y in (.62, .5, .38):                                               # i bottoni grossi, uno non è il suo
        c = BLACK if y != .5 else (.55, .5, .42)
        x = .03; z = sez((y - .03) / .93)[1] + .016
        gtube(P, (x, y, z - .02), (x, y, z + .006), .02, c, seg=14, **k)
        for q in range(2): disc(P, x - .006 + q * .012, y, z + .006, .003, (.3, .25, .2), t=.001, seg=6)
    ball(P, -.115, .83, .098, .018, .018, .008, (.74, .58, .2), seg=10, rings=6)   # la spilla della domenica
    for q in range(7): ball(P, -.115 + .018 * cos(tau * q / 7), .83 + .018 * sin(tau * q / 7), .101, .0065, .0065, .005, (.62, .14, .16), seg=6, rings=4)
    # la toppa cucita a mano
    for x, y in ((.13, .25),):
        z = .118; gbox(P, x - .035, x + .035, y - .04, y + .04, z - .02, z + .004, (.3, .32, .36), rot=(0, .55, .08), **k)
        for q in range(4): gbox(P, x - .028 + q * .019, x - .023 + q * .019, y + .034, y + .05, z - .01, z + .008 - q * .004, CREMA, rot=(0, .55, .08), **k)
    # la gruccia di legno e il gancio
    gtube(P, (-.17, .925, 0), (0, .985, 0), .012, (.45, .28, .14), seg=8, **k); gtube(P, (.17, .925, 0), (0, .985, 0), .012, (.45, .28, .14), seg=8, **k)
    g = [(0, .985, 0), (0, 1.045, 0)] + [(.026 * sin(a) + 0, 1.073 - .028 * cos(a), 0) for a in [tau * q / 12 for q in range(1, 9)]]
    for a, b in zip(g, g[1:]): gtube(P, a, b, .0042, (.6, .6, .58), seg=6, **k)
    # l'attaccapanni a piede: senza, la gruccia stava appesa al nulla in mezzo alla stanza. Il piede è in y = -SU
    SU, LEG, LEG_D = .26, (.3, .17, .09), (.22, .12, .06); zp = -.155
    gtube(P, (0, .06 - SU, zp), (.012, 1.2, zp), .019, LEG, seg=10, **k); ball(P, .012, 1.215, zp, .032, .032, .032, LEG_D, seg=10, rings=7)
    for y in (.16 - SU, 1.0): gtube(P, (0, y - .02, zp), (0, y + .02, zp), .027, LEG_D, seg=10, **k)
    for q in range(4):                                                     # i quattro piedi ad arco, e uno zeppato col cartone
        a = tau * q / 4 + pi / 4; d = lambda m, y: (m * cos(a), y - SU, zp + m * sin(a))
        for u, v in ((d(.0, .17), d(.1, .13)), (d(.1, .13), d(.19, .018))): gtube(P, u, v, .015, LEG, seg=8, **k)
        ball(P, *d(.19, .018), .018, .018, .018, LEG_D, seg=8, rings=5)
    for s, y in ((1, 1.13), (-1, 1.15)):                                   # i pomoli dei lati, vuoti
        gtube(P, (.01, y - .03, zp), (s * .12, y + .02, zp), .009, LEG_D, seg=8, **k); ball(P, s * .12, y + .02, zp, .016, .016, .016, LEG, seg=8, rings=6)
    gtube(P, (.01, 1.085, zp), (0, 1.098, .012), .01, LEG_D, seg=8, **k); ball(P, 0, 1.1, .02, .016, .016, .016, LEG, seg=8, rings=6)
    P.make('pelliccia', r, col).data.transform(Matrix.Translation((0, 0, SU)))

    # ---- piegata: in borsa, per terra, in mano
    r, col = fk.root('bottino-pelliccia-in-mano', 2); out.append(r)
    P = fk.Part(541); rnd = random.Random(22)
    def cuscino(y0, y1, W, D, dx, strisce, salta=0):
        n, m = 40, 9; R = []
        for j in range(m + 1):
            t = pi * j / m; rr = sin(t) ** .5; y = y0 + (y1 - y0) * (1 - cos(t)) / 2
            R.append([(dx + W * rr * math.copysign(abs(cos(tau * i / n)) ** .6, cos(tau * i / n)) * (1 + rnd.uniform(-.015, .02)), y + rnd.uniform(-.003, .006) * rr,
                       -D * rr * math.copysign(abs(sin(tau * i / n)) ** .6, sin(tau * i / n)) * (1 + rnd.uniform(-.015, .02))) for i in range(n)])
        rete(P, R, lambda j, i: rnd.choice(((PELO_D, PELO_D, PELO), (PELO, PELO, PELO_L), (PELO_L, PELO, PELO))[int((strisce + R[j][i][0]) / .035) % 3]), mottle=.08)
        base = [p for q in R[1:-1] for p in q if rnd.random() < .6]
        ciuffi(P, base, [(rnd.uniform(-.25, .25), .06 if p[1] > (y0 + y1) / 2 else -.02, (.97 if p[2] > 0 else -.97)) for p in base], .021, (PELO_D, PELO, PELO, PELO_L), rnd, .013)
    cuscino(0, .1, .285, .195, 0, 1)
    fo = [(-.235 + .47 * q / 14, .09 + .006 * sin(q * 1.7), .176 - .05 * abs(q / 7 - 1) ** 4 + .008 * sin(q * 1.1 + 1)) for q in range(15)]   # la fodera che spunta dalla piega
    for a, b in zip(fo, fo[1:]): gtube(P, a, b, .012, FODERA, seg=8, **k); ball(P, *b, .012, .012, .012, FODERA, seg=8, rings=5)
    cuscino(.085, .17, .275, .18, .005, 1.02)
    volpe(P, [(-.24, .165, -.1), (-.14, .19, -.13), (0, .197, -.14), (.14, .19, -.13), (.24, .165, -.1)], .046, rnd, 17)
    volpe(P, [(-.235, .165, -.08), (-.2, .18, .03), (-.15, .175, .12)], .04, rnd, 15)
    for x in (-.05, .05, .15): gtube(P, (x, .165, .03), (x, .183, .03), .02, BLACK if x != .05 else (.55, .5, .42), seg=14, **k)
    P.make('pelliccia', r, col)
    return out


ASSETS = {'bottino-nai': nai, 'bottino-camiciaRicamata': camicia, 'bottino-brocca': brocca, 'bottino-pelliccia': pelliccia}


def run(base, only=None):
    import logging
    logging.disable(logging.INFO)
    for aid, fn in ASSETS.items():
        if only and aid not in only:
            continue
        builtins.fk_new()
        fn()
        fk.lay_out()
        fk.export_all(os.path.join(base, aid), aid)
        print('FATTO', aid)


if __name__ == '__main__':
    import bpy
    bpy.context.preferences.filepaths.save_version = 0
    run(os.path.dirname(HERE), sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else None)
