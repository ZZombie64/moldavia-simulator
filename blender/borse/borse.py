# Le borse dell'inventario, aperte e viste dall'alto, e la coperta su cui stanno (Phil, 1 gennaio: l'inventario rifatto).
# Coordinate del gioco (x larghezza, y su, z profondità), origine al centro del fondo. Le misure interne sono quelle di
# BAGS in client/src/assets/catalog/oggetti/borse.ts, da cui vengono anche i muri della fisica: si cambiano insieme.
# Si lancia: blender -b --factory-startup --python blender/borse/borse.py -- [id...]
import math, builtins, os, random, sys
if __name__ == '__main__':
    HERE = os.path.dirname(os.path.abspath(__file__))
    sys.dont_write_bytecode = True
    for d in ('persona', 'sputnik', 'bottino'):
        sys.path.insert(0, os.path.join(os.path.dirname(HERE), d))
    import fredkit
    builtins.fk, builtins.fk_new = fredkit, fredkit.new_file
import sputnik as S
from bottino import ball, k
fk = builtins.fk
gbox, gtube = S.gbox, S.gtube
sin, cos, pi, tau = math.sin, math.cos, math.pi, math.tau

MISURE = {
    'tasca': (.3, .26, .16), 'tasca-interna': (.18, .4, .14), 'sacco': (.45, .32, .26), 'borsone': (.65, .38, .28),
    'sacchetto': (.34, .24, .2), 'carrello': (.58, .37, .34), 'zaino': (.4, .29, .31), 'astuccio': (.34, .12, .09),
}
T = .03                                                                    # la stoffa, dal muro della fisica in fuori
SOTTO = -.012                                                              # la coperta sta un filo sotto il fondo
CROMO, FILO, ROSSO = (.7, .71, .72), (.78, .72, .56), (.62, .14, .12)


def faccia(P, pts, c, mottle=.05):
    P._add([(x, -z, y) for x, y, z in pts], [tuple(range(len(pts)))], c, mottle=mottle, dirt=False)


def rete(P, righe, colore, chiusa=True, mottle=.05):
    n = len(righe[0])
    for j in range(len(righe) - 1):
        for i in range(n if chiusa else n - 1):
            q = (i + 1) % n
            faccia(P, (righe[j][i], righe[j][q], righe[j + 1][q], righe[j + 1][i]), colore(j, i), mottle)


def giro(a, b, r, n):
    """il contorno di un rettangolo con gli angoli tondi: n punti (x, z, normale x, normale z, metri dall'inizio)"""
    lati = [(2 * (a - r), 'd'), (pi / 2 * r, (a - r, b - r, pi / 2)), (2 * (b - r), 'r'), (pi / 2 * r, (a - r, -(b - r), 0)),
            (2 * (a - r), 's'), (pi / 2 * r, (-(a - r), -(b - r), -pi / 2)), (2 * (b - r), 'l'), (pi / 2 * r, (-(a - r), b - r, pi))]
    tot = sum(l for l, _ in lati); out = []
    for q in range(n):
        u = s = tot * q / n
        for l, che in lati:
            if s <= l: break
            s -= l
        if che == 'd': p = (-(a - r) + s, b, 0, 1)
        elif che == 'r': p = (a, (b - r) - s, 1, 0)
        elif che == 's': p = ((a - r) - s, -b, 0, -1)
        elif che == 'l': p = (-a, -(b - r) + s, -1, 0)
        else:
            cx, cz, a0 = che; t = a0 - s / r; p = (cx + r * cos(t), cz + r * sin(t), cos(t), sin(t))
        out.append((*p, u))
    return out, tot


def stoffa(P, look, fuori, dentro, orlo, n=84, righe=12, molle=.008, pancia=.014, sp=T, r=.045, onda=0, seme=3, rx=.011):
    """la borsa: fuori gonfia e grinzosa, l'orlo arrotolato, la fodera dentro, il fondo. fuori(u, y, i, j) -> colore"""
    w, d, h = MISURE[look]; a, b = w / 2, d / 2; rnd = random.Random(seme)
    G, tot = giro(a + sp, b + sp, r + sp, n)
    f = [(rnd.uniform(0, tau), rnd.choice((5, 7, 9, 12)), rnd.uniform(.4, 1)) for _ in range(4)]
    grinza = lambda u, y: sum(m * sin(tau * q * u / tot + s + y * (14 + 9 * m)) for s, q, m in f) / 2.6
    bordo = lambda u: h + onda * sin(tau * u / tot * 6 + 1) + onda * .6 * sin(tau * u / tot * 11)
    R = []
    for j in range(righe + 1):
        t = j / righe; riga = []
        for x, z, nx, nz, u in G:
            y = SOTTO + (bordo(u) - SOTTO) * t
            o = pancia * max(0, sin(pi * min(1, t * 1.05))) ** .8 + molle * grinza(u, y) * (1 - .5 * t) - (.01 if j == 0 else 0)
            riga.append((x + nx * o, y, z + nz * o))
        R.append(riga)
    rete(P, R, lambda j, i: fuori(G[i][4], R[j][i][1], i, j))
    # l'orlo: un rotolino, e poi giù la fodera fino al fondo
    O = []
    for q in range(6):
        t = pi * q / 5
        O.append([(x + nx * (-sp / 2 + (sp / 2 + rx * .4) * cos(t)), bordo(u) + rx * sin(t) * 1.3, z + nz * (-sp / 2 + (sp / 2 + rx * .4) * cos(t))) for x, z, nx, nz, u in G])
    O[0] = R[-1]; rete(P, O, lambda j, i: orlo)
    D = [O[-1]]; m = 6
    for j in range(1, m + 1):
        t = j / m
        D.append([(x - nx * (sp + .001 + .002 * abs(grinza(u, t))), bordo(u) * (1 - t) + .004, z - nz * (sp + .001 + .002 * abs(grinza(u, t)))) for x, z, nx, nz, u in G])
    scuro = lambda j: tuple(c * (1 - .07 * j) for c in dentro)
    rete(P, D, lambda j, i: scuro(j), mottle=.02)
    for e in (.66, .33): D.append([(x * e, .003, z * e) for i, (x, _, z) in enumerate(D[m])])
    rete(P, D[m:], lambda j, i: scuro(m), mottle=0)
    faccia(P, D[-1], scuro(m), 0)
    return G, tot, bordo


def corda(P, pts, r, c, seg=8):
    for a, b in zip(pts, pts[1:]): gtube(P, a, b, r, c, seg=seg, **k); ball(P, *b, r, r, r, c, seg=seg, rings=5)


def nastro(P, pts, largo, c, lato=(1, 0, 0), sp=.004, cuci=None):
    """una cinghia piatta lungo i punti; lato: da che parte è larga"""
    L = [tuple(p[q] - lato[q] * largo / 2 for q in range(3)) for p in pts]; R = [tuple(p[q] + lato[q] * largo / 2 for q in range(3)) for p in pts]
    for i in range(len(pts) - 1):
        d = [pts[i + 1][q] - pts[i][q] for q in range(3)]
        n = (d[1] * lato[2] - d[2] * lato[1], d[2] * lato[0] - d[0] * lato[2], d[0] * lato[1] - d[1] * lato[0]); m = math.sqrt(sum(x * x for x in n)) or 1
        n = [x / m * sp for x in n]; su = lambda p: tuple(p[q] - n[q] for q in range(3))
        a, b, e, f = L[i], R[i], R[i + 1], L[i + 1]
        faccia(P, (a, b, e, f), c); faccia(P, (su(f), su(e), su(b), su(a)), c)
        faccia(P, (a, f, su(f), su(a)), c); faccia(P, (b, su(b), su(e), e), c)
        if cuci and i % 2 == 0:
            for s in (.38, -.38):
                p, q_ = [pts[i][q] + lato[q] * largo * s for q in range(3)], [pts[i + 1][q] + lato[q] * largo * s for q in range(3)]
                for g in (1.4, -.3): gtube(P, tuple(p[q] - n[q] * g for q in range(3)), tuple(q_[q] - n[q] * g for q in range(3)), .0012, cuci, seg=4, **k)


def manico(P, x0, x1, z, h, alto, c, fuori, largo=.03, n=16):
    """una cinghia ad arco dal bordo, buttata in fuori"""
    pts = []
    for q in range(n + 1):
        t = q / n; s = max(0, sin(pi * t)) ** .75
        pts.append((x0 + (x1 - x0) * t, h * .62 + (alto - .62 * h) * s, z + fuori * s + math.copysign(.016, z)))
    for q in range(n):      # larga lungo z, piatta sopra
        nastro(P, pts[q:q + 2], largo, c, (0, .25, 1) if 2 < q < n - 3 else (1, 0, 0) if q in (0, n - 1) else (.6, .2, .5))


def cerniera(P, look, xs=1, n=34):
    """la lampo aperta sui lati lunghi: il nastro nero, i dentini, il cursore"""
    w, d, h = MISURE[look]
    for s in (-1, 1):
        z = s * (d / 2 + T / 2)
        gbox(P, -w / 2 + .02, w / 2 - .02, h + .011, h + .016, z - .01, z + .01, (.1, .1, .12), **k)
        for i in range(n):
            x = -w / 2 + .03 + (w - .06) * i / (n - 1); gbox(P, x - .004, x + .004, h + .015, h + .021, z - s * .011, z - s * .001, CROMO, **k)
    x = w / 2 - .05; z = d / 2 + T / 2
    gbox(P, x - .014, x + .014, h + .015, h + .032, z - .013, z + .013, CROMO, **k); gtube(P, (x, h + .028, z), (x + .03, h + .012, z + .05), .005, CROMO, seg=8, **k)


# ------------------------------------------------------------ tasche della giacca: cucite su un pezzo di giacca
def _pezza(P, a, b, c, rnd, falda):
    """lo scampolo di giacca intorno alla tasca, steso sulla coperta e stropicciato"""
    n = 56; G, tot = giro(a, b, .03, n); H, _ = giro(a * .55, b * .55, .02, n)
    R = [[(x * (1 + .03 * sin(u * 60 + 2) + rnd.uniform(-.012, .012)), SOTTO + .002, z * (1 + .03 * sin(u * 47) + rnd.uniform(-.012, .012))) for x, z, _, _, u in G]]
    R.append([(x * .97, SOTTO + .014 + .005 * sin(u * 38), z * .97) for x, _, z, u in [(p[0], p[1], p[2], g[4]) for p, g in zip(R[0], G)]])
    R.append([(x, SOTTO - .004, z) for x, z, *_ in H]); rete(P, R, lambda j, i: c)
    for i in range(0, n, 2):                                               # la cucitura, a punti
        p, q = R[1][i], R[1][(i + 1) % n]; gtube(P, (p[0] * .95, p[1] + .003, p[2] * .95), (q[0] * .95, q[1] + .003, q[2] * .95), .0018, FILO, seg=4, **k)


def tasca():
    r, col = fk.root('borsa-tasca', 0); P = fk.Part(601); rnd = random.Random(1); w, d, h = MISURE['tasca']
    PANNO, PANNO_D = (.27, .28, .33), (.2, .21, .25)
    _pezza(P, .2, .182, PANNO_D, rnd, 0)
    G, tot, bordo = stoffa(P, 'tasca', lambda u, y, i, j: PANNO if (i + j) % 5 else PANNO_D, (.2, .17, .16), (.33, .34, .39), n=72, righe=8, seme=4)
    for i in range(0, 72, 2):                                              # doppia cucitura sotto l'orlo
        for y in (h - .016, h - .03):
            a, b = G[i], G[(i + 1) % 72]; gtube(P, (a[0] + a[2] * .006, y, a[1] + a[3] * .006), (b[0] + b[2] * .006, y, b[1] + b[3] * .006), .0017, FILO, seg=4, **k)
    # la patta, rovesciata indietro, con l'asola e il bottone che pende
    F = []
    for j in range(7):
        t = j / 6; z = -d / 2 - T * .35 - .11 * t; y = h + .009 - .1 * t ** 1.9 + .016 * sin(pi * t)
        F.append([(x * (1 - .04 * t) + 0, y + .004 * sin(x * 30 + j), z - (.016 * (1 - (x / .16) ** 2) if j == 6 else 0)) for x in [-.16 + .32 * i / 12 for i in range(13)]])
    rete(P, F[::-1], lambda j, i: (.2, .17, .16) if 0 < i < 11 and 0 < j else PANNO, chiusa=False)
    rete(P, [[(x, y - .006, z) for x, y, z in q] for q in F], lambda j, i: PANNO, chiusa=False)
    ball(P, .01, h - .05, d / 2 + T + .02, .014, .014, .006, (.12, .11, .12), seg=12, rings=5)
    P.make('tasca', r, col)


def interna():
    r, col = fk.root('borsa-tasca-interna', 1); P = fk.Part(602); rnd = random.Random(2); w, d, h = MISURE['tasca-interna']
    RASO, RASO_D = (.36, .16, .17), (.27, .11, .13)
    _pezza(P, .145, .25, RASO_D, rnd, 0)
    G, tot, bordo = stoffa(P, 'tasca-interna', lambda u, y, i, j: RASO if (i // 2) % 3 else RASO_D, (.17, .15, .17), (.25, .25, .29), n=72, righe=7, seme=8)
    for i in range(0, 72, 2):
        a, b = G[i], G[(i + 1) % 72]; gtube(P, (a[0] + a[2] * .005, h - .018, a[1] + a[3] * .005), (b[0] + b[2] * .005, h - .018, b[1] + b[3] * .005), .0017, FILO, seg=4, **k)
    # l'etichetta del sarto e la biro col tappo mangiato
    gbox(P, -.052, .052, .045, .085, d / 2 + T + .012, d / 2 + T + .017, (.8, .76, .64), rot=(-.1, 0, .03), **k)
    for q in range(3): gbox(P, -.035, .035 - q * .012, .056 + q * .009, .059 + q * .009, d / 2 + T + .016, d / 2 + T + .0195, ROSSO, rot=(-.1, 0, .03), **k)
    x = w / 2 + T + .012; gtube(P, (x, .03, -.09), (x + .004, h + .03, -.1), .0065, (.16, .24, .5), seg=10, **k); gtube(P, (x + .004, h + .03, -.1), (x + .005, h + .05, -.101), .0075, (.1, .15, .36), seg=10, **k)
    gbox(P, x + .006, x + .01, h - .02, h + .045, -.105, -.096, CROMO, **k)
    P.make('interna', r, col)


# ------------------------------------------------------------ sacchetti di plastica a righe
def _plastica(look, seme, n, strisce):
    r, col = fk.root('borsa-' + look, 2); P = fk.Part(603 + seme); w, d, h = MISURE[look]
    BIANCO, BLU, BLU_L = (.84, .84, .8), (.2, .3, .6), (.4, .5, .74)
    def tinta(u, y, i, j):
        t = (j + .5) / 22
        for a, b, c in strisce:
            if a < t < b: return {'b': BLU, 'l': BLU_L, 'r': ROSSO}[c]
        return BIANCO if (i * 7 + j * 3) % 11 else (.78, .79, .77)
    stoffa(P, look, tinta, (.7, .71, .7), (.9, .9, .86), n=n, righe=22, molle=.016, pancia=.016, onda=.007, seme=seme, rx=.006, r=.06)
    # i due manici, stirati dal peso, che ricadono fuori
    for s in (-1, 1):
        x = s * (w / 2 + T * .5); pts = []
        for q in range(15):
            t = q / 14; a = pi * t; pts.append((x + s * .085 * max(0, sin(a)) ** .8, h + .005 + .03 * sin(a) - .055 * sin(a) ** 3, -d * .27 + d * .54 * t + .012 * sin(a * 2)))
        for q in range(14): nastro(P, pts[q:q + 2], .034 - .014 * sin(pi * q / 13), BIANCO if q % 3 else (.76, .77, .75), (.8 * s * (1 if q > 1 else .4), .25, .1), sp=.003)
    P.make('plastica', r, col)


def sacco(): _plastica('sacco', 12, 96, ((.18, .24, 'l'), (.27, .42, 'b'), (.45, .51, 'l'), (.7, .74, 'b')))
def sacchetto(): _plastica('sacchetto', 15, 84, ((.24, .3, 'b'), (.34, .4, 'b'), (.44, .5, 'b'), (.72, .78, 'r')))


# ------------------------------------------------------------ il borsone a quadri del mercato
def borsone():
    r, col = fk.root('borsa-borsone', 4); P = fk.Part(620); w, d, h = MISURE['borsone']
    BIANCO, BLU, VIOLA = (.82, .8, .74), (.16, .22, .52), (.42, .15, .3)
    def quadri(u, y, i, j):
        # a quadri intrecciati: le strisce rosse e blu che si incrociano, dove si sovrappongono più scure
        v = lambda q: {0: 'r', 1: 'r', 4: 'b', 5: 'b'}.get(q % 8)
        a, b = v(int(u / .0135)), v(int((y - SOTTO) / .0135))
        if a and b: return VIOLA if a != b else (.48, .09, .08) if a == 'r' else (.1, .14, .38)
        return {'r': (.72, .3, .27), 'b': (.36, .42, .66), None: BIANCO}[a or b]
    G, tot, bordo = stoffa(P, 'borsone', quadri, (.34, .32, .33), BLU, n=176, righe=22, molle=.009, pancia=.02, seme=21, r=.05)
    cerniera(P, 'borsone')
    for s in (-1, 1):
        z = s * (d / 2 + T)
        for x in (-.15, .15): nastro(P, [(x, y, z + s * (.006 + .019 * max(0, sin(pi * y / h)) ** .8)) for y in [SOTTO + h * .97 * q / 9 for q in range(10)]], .034, BLU, (s, 0, 0), cuci=(.6, .62, .7))
        manico(P, -.15, .15, z, h, h + .035, BLU, s * .07, .032)
    P.make('borsone', r, col)


# ------------------------------------------------------------ zaino militare
def zaino():
    r, col = fk.root('borsa-zaino', 5); P = fk.Part(630); w, d, h = MISURE['zaino']
    OLIVA, OLIVA_D, CUOIO = (.34, .36, .21), (.27, .29, .165), (.33, .2, .11)
    G, tot, bordo = stoffa(P, 'zaino', lambda u, y, i, j: OLIVA if (i * 3 + j) % 7 else OLIVA_D, (.22, .23, .15), OLIVA_D, n=92, righe=12, molle=.012, pancia=.02, onda=.004, seme=33, r=.06)
    for i in range(0, 92, 7):                                              # gli occhielli d'ottone e il cordino che ci passa
        x, z, nx, nz, u = G[i]; ball(P, x + nx * .006, h - .018, z + nz * .006, .008, .008, .008, (.62, .5, .24), seg=8, rings=5)
    c = [(G[i][0] + G[i][2] * (.011 + .005 * (i % 14 < 7)), h - .018 + .003 * sin(i), G[i][1] + G[i][3] * (.011 + .005 * (i % 14 < 7))) for i in list(range(0, 92, 2)) + [0]]; corda(P, c, .0035, (.72, .68, .54), 6)
    for s in (-1, 1): corda(P, [(s * .012, h - .018, d / 2 + T + .012), (s * .03, h - .06, d / 2 + T + .04), (s * .022, h - .12, d / 2 + T + .09)], .0035, (.72, .68, .54), 6)
    # la patta rovesciata dietro, con le due cinghie di cuoio
    F = []
    for j in range(9):
        t = j / 8; z = -d / 2 - T * .35 - .14 * t; y = h + .008 - .2 * t ** 2.2 + .028 * sin(pi * t)
        F.append([(x * (1 - .06 * t), y + .005 * sin(x * 22 + j * .7), z - .012 * (1 - (x / .21) ** 2) * t) for x in [-.21 + .42 * i / 16 for i in range(17)]])
    rete(P, F[::-1], lambda j, i: (.22, .23, .15) if 0 < i < 15 and j else OLIVA_D, chiusa=False); rete(P, [[(x, y - .008, z) for x, y, z in q] for q in F], lambda j, i: OLIVA, chiusa=False)
    for s in (-1, 1):
        nastro(P, [(s * .11, F[j][8][1] + .005, F[j][8][2]) for j in range(1, 9)], .03, CUOIO, (-1, 0, 0), cuci=FILO)
        gbox(P, s * .11 - .02, s * .11 + .02, h - .16, h - .13, -d / 2 - T - .125, -d / 2 - T - .118, CROMO, **k)
    # la tasca davanti, gonfia, con la sua fibbia; i lacci ai fianchi
    TP = []
    for q in range(11):
        t = q / 10; e = max(0, sin(pi * (.06 + .88 * t))) ** .55; TP.append([(x * (1 + .05 * e), .03 + .175 * t, d / 2 + T + .006 + .062 * e * max(0, 1 - abs(x / .13) ** 5) + .003 * sin(x * 50 + q)) for x in [-.13 + .26 * i / 16 for i in range(17)]])
    rete(P, TP, lambda j, i: OLIVA if (i * 3 + j) % 7 else OLIVA_D, chiusa=False)
    gbox(P, -.13, .13, .2, .214, d / 2 + T - .01, d / 2 + T + .07, OLIVA_D, rot=(.16, 0, 0), **k); gbox(P, -.016, .016, .1, .21, d / 2 + T + .06, d / 2 + T + .077, CUOIO, rot=(.06, 0, 0), **k); gbox(P, -.022, .022, .12, .146, d / 2 + T + .073, d / 2 + T + .082, CROMO, **k)
    P.make('zaino', r, col)


# ------------------------------------------------------------ astuccio di cuoio
def astuccio():
    r, col = fk.root('borsa-astuccio', 6); P = fk.Part(640); w, d, h = MISURE['astuccio']
    CUOIO, CUOIO_D, CUOIO_L = (.43, .25, .13), (.33, .18, .09), (.52, .33, .19)
    G, tot, bordo = stoffa(P, 'astuccio', lambda u, y, i, j: CUOIO if (i * 5 + j * 2) % 9 else CUOIO_L, (.25, .15, .09), CUOIO_D, n=72, righe=7, molle=.003, pancia=.006, sp=.022, r=.02, seme=41)
    for i in range(0, 72, 2):
        a, b = G[i], G[(i + 1) % 72]; gtube(P, (a[0] + a[2] * .006, h - .014, a[1] + a[3] * .006), (b[0] + b[2] * .006, h - .014, b[1] + b[3] * .006), .0017, FILO, seg=4, **k)
    # il coperchio aperto all'indietro, coi passanti e due grimaldelli
    F = []
    for j in range(7):
        t = j / 6; F.append([(x, h + .008 - .06 * t ** 1.8 + .014 * sin(pi * t), -d / 2 - .006 - .125 * t) for x in [-.18 + .36 * i / 14 for i in range(15)]])
    rete(P, F[::-1], lambda j, i: (.3, .18, .11) if 0 < i < 13 and j else CUOIO_D, chiusa=False); rete(P, [[(x, y - .007, z) for x, y, z in q] for q in F], lambda j, i: CUOIO, chiusa=False)
    for s in (-1, 1): nastro(P, [(x, F[q][7][1] + .006, F[q][7][2]) for x, q in ((s * .13, 2), (s * .09, 2), (s * .05, 2), (s * .01, 2))], .016, CUOIO_L, (0, .5, -.9))
    for x0, l in ((-.15, .24), (-.11, .2)):
        z = -d / 2 - .06 - (.012 if l < .22 else 0); gtube(P, (x0, h + .008, z), (x0 + l, h + .008, z + .004), .0035, CROMO, seg=6, **k); gtube(P, (x0 + l, h + .008, z + .004), (x0 + l + .008, h + .008, z + .02), .0035, CROMO, seg=6, **k)
    ball(P, 0, .045, d / 2 + .034, .013, .013, .008, (.66, .54, .26), seg=12, rings=5)
    P.make('astuccio', r, col)


# ------------------------------------------------------------ il carrello della spesa
def carrello():
    r, col = fk.root('borsa-carrello', 7); P = fk.Part(650); w, d, h = MISURE['carrello']; rnd = random.Random(7)
    FERRO, RUGGINE, PL = (.66, .67, .68), (.42, .24, .14), (.68, .15, .12)
    a, b = w / 2 + .008, d / 2 + .008; c = lambda: RUGGINE if rnd.random() < .12 else FERRO
    def filo(p, q, ra=.0045):      # a pezzi, ogni tanto arrugginito, mai drittissimo
        n = 4; L = [[p[e] + (q[e] - p[e]) * i / n + (rnd.uniform(-.0022, .0022) if 0 < i < n else 0) for e in range(3)] for i in range(n + 1)]
        for u, v in zip(L, L[1:]): gtube(P, u, v, ra, c(), seg=6, **k)
    fl = 1.06                                                              # un filo più largo in cima
    for i in range(15):
        x = -a + 2 * a * i / 14
        for s in (-1, 1): filo((x, .004, s * b), (x * fl, h, s * b * fl))
        filo((x, .002, -b), (x, .002, b))
    for i in range(10):
        z = -b + 2 * b * i / 9
        for s in (-1, 1): filo((s * a, .004, z), (s * a * fl, h, z * fl))
        if i % 2 == 0: filo((-a, -.003, z), (a, -.003, z))
    for y, ra in ((.004, .007), (h * .34, .0055), (h * .67, .0055), (h, .0115)):
        e = 1 + (fl - 1) * y / h; G, _ = giro(a * e, b * e, .03, 48)
        for p, q in zip(G, G[1:] + G[:1]): gtube(P, (p[0], y, p[1]), (q[0], y, q[1]), ra, FERRO if ra > .01 else c(), seg=8, **k)
    # la maniglia di plastica rossa su due bracci, la targhetta del negozio, lo spago che la tiene
    x = -a * fl - .1
    for s in (-1, 1): corda(P, [(-a * fl, h, s * b * .9), (-a * fl - .05, h + .03, s * b * .92), (x, h + .045, s * b * .92)], .009, FERRO)
    gtube(P, (x, h + .045, -b * .98), (x, h + .045, b * .98), .017, PL, seg=14, **k)
    for s in (-1, 1): gtube(P, (x, h + .045, s * b * .98), (x, h + .045, s * b * 1.06), .02, (.14, .13, .14), seg=14, **k)
    gbox(P, -.1, .1, h * .42, h * .78, b * fl + .004, b * fl + .012, (.82, .78, .66), rot=(-.05, 0, .03), **k); gbox(P, -.085, .085, h * .62, h * .7, b * fl + .011, b * fl + .0145, PL, rot=(-.05, 0, .03), **k)
    for q in range(2): gbox(P, -.075, .06 - q * .03, h * (.49 + q * .055), h * (.51 + q * .055), b * fl + .011, b * fl + .014, (.24, .24, .3), rot=(-.05, 0, .03), **k)
    for s in (-1, 1): corda(P, [(s * .09, h * .74, b * fl + .014), (s * .095, h * .85, b * fl + .012), (s * .085, h * .72, b * fl - .004)], .003, FILO, 6)
    P.make('carrello', r, col)


# ------------------------------------------------------------ la coperta stesa, dove si appoggia tutto
def coperta():
    """2 x 1,2 m, le si cambia la misura nel gioco: militare, ruvida, le righe in fondo, le pieghe e le frange"""
    r, col = fk.root('coperta-borse', 8); P = fk.Part(660); rnd = random.Random(9); NX, NZ = 100, 60
    LANA, LANA_D, RIGA, RIGA2 = (.25, .235, .2), (.215, .2, .17), (.4, .36, .27), (.3, .13, .11)
    def y(x, z):
        v = .006 * sin(x * 5.1 + 2 * sin(z * 3)) + .004 * sin(z * 11 + x * 3)
        for q in (-.5, .5): v += .007 * math.exp(-((x - q + .01 * sin(z * 9)) / .012) ** 2)      # era piegata in quattro
        v += .007 * math.exp(-((z - .02 + .01 * sin(x * 6)) / .012) ** 2)
        e = max(abs(x) / 1.0, abs(z) / .6)
        return SOTTO - .014 + min(.013, v) + (.016 * max(0, e - .9) / .1 * (sin(x * 17 + z * 13) > .2))
    V = [[(-1 + 2 * i / NX + (.014 * sin(j * .5) + rnd.uniform(-.004, .004)) * (i in (0, NX)), 0, -.6 + 1.2 * j / NZ + (.012 * sin(i * .4) + rnd.uniform(-.004, .004)) * (j in (0, NZ))) for i in range(NX + 1)] for j in range(NZ + 1)]
    V = [[(x, y(x, z), z) for x, _, z in q] for q in V]
    def tinta(j, i):
        x = abs(-1 + 2 * (i + .5) / NX)
        if .86 < x < .9 or .94 < x < .95: return RIGA
        if .9 < x < .94: return RIGA2
        if (i - 62) ** 2 + (j - 44) ** 2 < 14: return (.17, .15, .13)       # una macchia vecchia
        return LANA if (i + j * 2) % 5 else LANA_D
    rete(P, V[::-1], lambda j, i: tinta(NZ - 1 - j, i), chiusa=False, mottle=.1)
    for s, i in ((-1, 0), (1, NX)):                                        # le frange ai due capi
        for j in range(NZ):
            x, h, z = V[j][i]; gtube(P, (x, h, z), (x + s * rnd.uniform(.03, .05), h - .004, z + rnd.uniform(-.01, .01)), .0028, RIGA if j % 3 else LANA_D, seg=5, **k)
    P.make('coperta', r, col)


ASSETS = {'borsa-tasca': tasca, 'borsa-tasca-interna': interna, 'borsa-sacco': sacco, 'borsa-sacchetto': sacchetto, 'borsa-borsone': borsone,
          'borsa-zaino': zaino, 'borsa-astuccio': astuccio, 'borsa-carrello': carrello, 'coperta-borse': coperta}


if __name__ == '__main__':
    import bpy
    bpy.context.preferences.filepaths.save_version = 0
    only = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else None
    for aid, fn in ASSETS.items():
        if only and aid not in only: continue
        builtins.fk_new(); fn(); fk.lay_out(); print('FATTO', aid, fk.tris(), fk.export_all(os.path.join(os.path.dirname(HERE), aid), aid))
