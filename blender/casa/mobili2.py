# Dieci mobili nuovi per le case (lista di fred, ramo `mobili-nuovi`), stesse regole di mobili.py: coordinate del
# gioco (x davanti, y su, z di lato), origine a terra sotto il centro, schiena verso -x (al muro). Quelli che si
# frugano hanno le varianti `chiuso` e `aperto` (items/drawers.ts sa dove sta la roba). Pezzi coi colori della casa
# in `colore_<slot>`.
# Si lancia: mobili2.run(cartella blender/, [id...]).
import math, random, builtins
import sputnik as S
from mobili import (ball, jar, cup, plates, k, ENAMEL, CREAM, WOOD, LWOOD, DWOOD, METAL, CHROME, BLACK, WHITE,
                    LACE, GLASS, JAM, LID)
fk = builtins.fk
gbox, gcyl, gtube, gcol = S.gbox, S.gcyl, S.gtube, S.gcol

RED = (0.62, 0.14, 0.12)
BLUE = (0.2, 0.32, 0.55)
GREEN = (0.22, 0.4, 0.26)
PAPER = (0.9, 0.87, 0.78)
BRASS = (0.78, 0.62, 0.3)
RUST = (0.45, 0.25, 0.14)
IRON = (0.32, 0.36, 0.34)
BOOKS = [(0.55, 0.12, 0.1), (0.15, 0.3, 0.45), (0.2, 0.35, 0.18), (0.6, 0.5, 0.3), (0.35, 0.2, 0.35)]


def door(P, xf, y0, y1, hz, s, wd, a, c, th=0.02, knob=CHROME, ky=None):
    """anta a battente sul fronte x = xf, cardine in z = hz; s = +1 se il cardine sta dalla parte +z.
    a = 0 chiusa, a = 1.9 spalancata"""
    dx, dz = math.sin(a), -s * math.cos(a)
    cx, cz = xf + th / 2 + dx * wd / 2, hz + dz * wd / 2
    gbox(P, cx - th / 2, cx + th / 2, y0, y1, cz - wd / 2, cz + wd / 2, c, rot=(0, -s * a, 0), **k)
    ky = ky if ky is not None else (y0 + y1) / 2
    hx, hzz = xf + th + dx * wd * 0.85, hz + dz * wd * 0.85
    gtube(P, (hx + 0.01 * math.cos(a), ky - 0.04, hzz), (hx + 0.01 * math.cos(a), ky + 0.04, hzz), 0.008, knob,
          seg=5, **k)


def drawer(P, xf, y0, y1, z0, z1, out, c, depth=0.4, inside=PAPER, knob=CHROME, stuff=None):
    """cassetto sul fronte x = xf, tirato fuori di `out`; stuff(xc, ytop, zc) ci mette la roba dentro"""
    x = xf + out
    gbox(P, x - 0.02, x, y0, y1, z0, z1, c, **k)  # il frontale
    gtube(P, (x + 0.015, (y0 + y1) / 2, (z0 + z1) / 2 - 0.05), (x + 0.015, (y0 + y1) / 2, (z0 + z1) / 2 + 0.05),
          0.008, knob, seg=5, **k)
    if out > 0.02:
        # la cassetta: fondo e sponde, quella che si vede tirata fuori
        b = x - 0.02
        gbox(P, b - depth, b, y0 + 0.01, y0 + 0.02, z0 + 0.02, z1 - 0.02, inside, **k)
        for zz in (z0 + 0.02, z1 - 0.03):
            gbox(P, b - depth, b, y0 + 0.01, y1 - 0.03, zz, zz + 0.01, c, **k)
        if stuff:
            stuff(b - min(out, depth) / 2, y0 + 0.02, (z0 + z1) / 2)


def mess(P, rnd, x, y, z, w, d, n=5):
    """roba frugata e buttata lì: fogli, stracci, scatoline"""
    for _ in range(n):
        cx, cz = x + rnd.uniform(-d, d), z + rnd.uniform(-w, w)
        c = rnd.choice((PAPER, WHITE, (0.7, 0.6, 0.4), (0.5, 0.55, 0.62), RED))
        gbox(P, cx - 0.05, cx + 0.05, y, y + 0.006, cz - 0.07, cz + 0.07, c, rot=(0, rnd.uniform(-0.8, 0.8), 0), **k)


# ============================================================ divano letto (chiuso, da giorno; davanti +x)
def divano_letto():
    r, col = fk.root('divano-letto')
    P, L, C = fk.Part(101), fk.Part(102), fk.Part(103)
    # il cassone del letto, la seduta che si tira avanti, lo schienale ribaltabile: il «divano-krovat» di tutti
    gbox(L, -0.42, 0.42, 0.06, 0.24, -0.95, 0.95, LWOOD, **k)
    for x in (-0.38, 0.38):
        for z in (-0.9, 0.9):
            gcyl(L, x, z, 0, 0.06, 0.025, DWOOD, r1=0.03, seg=6, **k)
    gbox(C, -0.2, 0.43, 0.24, 0.44, -0.86, 0.86, RED, **k)  # la seduta
    gbox(C, -0.42, -0.2, 0.24, 0.86, -0.86, 0.86, RED, rot=(0, 0, 0.12), **k)  # lo schienale, un po' indietro
    # le cuciture a rombi e i bottoni
    for i in range(7):
        z = -0.75 + i * 0.25
        ball(P, -0.22, 0.62, z, 0.012, 0.012, 0.012, (0.4, 0.08, 0.07), seg=5, rings=3)
        gbox(P, 0.0, 0.43, 0.441, 0.444, z - 0.004, z + 0.004, (0.5, 0.1, 0.09), **k)
    # i braccioli di legno lucido
    for s in (-1, 1):
        z = s * 0.905
        gbox(L, -0.42, 0.43, 0.06, 0.58, z - 0.045, z + 0.045, LWOOD, **k)
        gbox(L, -0.42, 0.45, 0.58, 0.62, z - 0.06, z + 0.06, DWOOD, **k)
    # il cuscino col pizzo, la coperta a quadri piegata, il telecomando? no: il giornale
    gbox(P, -0.3, -0.12, 0.44, 0.74, 0.45, 0.8, WHITE, rot=(0, 0, 0.25), **k)
    gbox(P, -0.12, -0.11, 0.44, 0.74, 0.45, 0.8, LACE, rot=(0, 0, 0.25), **k)
    for i in range(4):
        gbox(P, 0.0, 0.32, 0.44 + i * 0.03, 0.47 + i * 0.03, -0.75, -0.35, ((0.3, 0.42, 0.3), (0.7, 0.62, 0.4))[i % 2], **k)
    gbox(P, 0.05, 0.3, 0.442, 0.452, 0.05, 0.4, PAPER, rot=(0, 0.3, 0), **k)
    gcol('col_divano-letto', -0.45, 0.45, 0, 0.86, -0.96, 0.96, r, col)
    P.make('divano-letto', r, col)
    L.make('colore_legno', r, col)
    C.make('colore_stoffa', r, col)
    return [r]


# ============================================================ letto a castello dei bambini (davanti +x)
def letto_castello():
    r, col = fk.root('letto-castello')
    P, L, C = fk.Part(111), fk.Part(112), fk.Part(113)
    W, H = 0.98, 1.72
    for x in (-0.42, 0.42):
        for z in (-W, W):
            gbox(L, x - 0.03, x + 0.03, 0, H, z - 0.03, z + 0.03, LWOOD, **k)
            ball(L, x, H + 0.03, z, 0.035, 0.03, 0.035, LWOOD, seg=6, rings=3)
    for y in (0.25, 1.15):
        # le sponde e le doghe, il materasso a righe, la coperta
        for x in (-0.42, 0.42):
            gbox(L, x - 0.025, x + 0.025, y, y + 0.12, -W, W, LWOOD, **k)
        for z in (-W, W):
            gbox(L, -0.42, 0.42, y, y + 0.3, z - 0.025, z + 0.025, LWOOD, **k)
        for i in range(8):
            z = -0.85 + i * 0.243
            gbox(P, -0.4, 0.4, y + 0.02, y + 0.04, z - 0.05, z + 0.05, LWOOD, **k)
        gbox(P, -0.39, 0.39, y + 0.04, y + 0.16, -0.94, 0.94, (0.85, 0.85, 0.82), **k)
        for i in range(9):
            z = -0.9 + i * 0.22
            gbox(P, -0.395, 0.395, y + 0.161, y + 0.163, z, z + 0.04, (0.45, 0.5, 0.65), **k)
        gbox(C, -0.38, 0.4, y + 0.16, y + 0.2, -0.45, 0.94, BLUE, **k)
        gbox(C, 0.39, 0.42, y + 0.02, y + 0.2, -0.45, 0.94, BLUE, **k)  # la coperta che pende
        gbox(P, -0.32, 0.32, y + 0.16, y + 0.26, -0.92, -0.58, WHITE, **k)  # il cuscino
    # la sponda di sopra, perché non cada nessuno, e la scaletta davanti
    gbox(L, 0.39, 0.45, 1.27, 1.52, -W, 0.2, LWOOD, **k)
    for z in (0.45, 0.75):
        gbox(L, 0.42, 0.47, 0.0, 1.52, z - 0.02, z + 0.02, LWOOD, **k)
    for y in (0.4, 0.75, 1.1, 1.42):
        gtube(L, (0.445, y, 0.43), (0.445, y, 0.77), 0.018, LWOOD, seg=6, **k)
    # sopra, il peluche e il quaderno di scuola; sotto, le pantofoline
    ball(P, -0.1, 1.45, -0.3, 0.09, 0.1, 0.08, (0.7, 0.5, 0.3), seg=8, rings=5)
    ball(P, -0.1, 1.58, -0.3, 0.07, 0.065, 0.065, (0.7, 0.5, 0.3), seg=8, rings=5)
    for s in (-1, 1):
        ball(P, -0.1, 1.64, -0.3 + s * 0.05, 0.025, 0.025, 0.015, (0.6, 0.4, 0.22), seg=6, rings=3)
    gbox(P, 0.55, 0.75, 0, 0.05, 0.05, 0.13, (0.75, 0.25, 0.3), **k)
    gbox(P, 0.55, 0.75, 0, 0.05, 0.16, 0.24, (0.75, 0.25, 0.3), **k)
    gcol('col_letto-castello', -0.45, 0.47, 0, H, -W - 0.03, W + 0.03, r, col)
    P.make('letto-castello', r, col)
    L.make('colore_legno', r, col)
    C.make('colore_coperta', r, col)
    return [r]


# ============================================================ scrivania del bambino (si fruga; davanti +x)
def scrivania_bambino():
    roots = []
    for v in ('chiuso', 'aperto'):
        op = v == 'aperto'
        rnd = random.Random(121)
        r, col = fk.root(f'scrivania-bambino-{v}', x=0 if not op else 1.4)
        P, L = fk.Part(121), fk.Part(122)
        X0, X1, Y = -0.3, 0.3, 0.66
        gbox(L, X0, X1, Y - 0.03, Y, -0.55, 0.55, LWOOD, **k)
        for x in (X0 + 0.03, X1 - 0.03):  # le gambe di tubo verde, come a scuola
            gtube(P, (x, 0, -0.5), (x, Y - 0.03, -0.5), 0.016, GREEN, seg=6, **k)
        gtube(P, (X0 + 0.03, 0.08, -0.5), (X1 - 0.03, 0.08, -0.5), 0.012, GREEN, seg=5, **k)
        # a destra la colonnina coi cassetti; quello di sopra si apre
        gbox(L, X0, X1 - 0.02, 0, Y - 0.03, 0.15, 0.55, LWOOD, **k)
        gbox(L, X1 - 0.02, X1, 0.02, 0.4, 0.17, 0.53, LWOOD, **k)
        gtube(P, (X1 + 0.015, 0.3, 0.3), (X1 + 0.015, 0.3, 0.4), 0.008, CHROME, seg=5, **k)

        def roba(xc, y, zc):
            gbox(P, xc - 0.08, xc + 0.06, y, y + 0.01, zc - 0.12, zc - 0.0, (0.3, 0.45, 0.7), **k)
            for i in range(4):
                gtube(P, (xc - 0.05, y + 0.006, zc + 0.03 + i * 0.02), (xc + 0.08, y + 0.006, zc + 0.03 + i * 0.02),
                      0.004, (RED, BLUE, GREEN, (0.9, 0.75, 0.2))[i], seg=4, **k)
        drawer(P, X1, 0.42, 0.6, 0.17, 0.53, 0.3 if op else 0.0, LWOOD, depth=0.36, stuff=roba)
        # sopra: lo scaffaletto coi libri di scuola, l'abaco, il portapenne, il quaderno aperto, la lampada
        gbox(L, X0, X0 + 0.2, Y, Y + 0.5, -0.55, -0.53, LWOOD, **k)
        gbox(L, X0, X0 + 0.2, Y, Y + 0.5, 0.53, 0.55, LWOOD, **k)
        gbox(L, X0, X0 + 0.2, Y + 0.48, Y + 0.5, -0.55, 0.55, LWOOD, **k)
        for i in range(12):
            z = -0.5 + i * 0.045
            h = 0.2 + (i % 4) * 0.025
            gbox(P, X0 + 0.02, X0 + 0.17, Y + 0.25, Y + 0.25 + h, z, z + 0.04, BOOKS[i % 5], **k)
        gbox(L, X0, X0 + 0.2, Y + 0.23, Y + 0.25, -0.55, 0.55, LWOOD, **k)
        for i in range(4):  # l'abaco
            y = Y + 0.04 + i * 0.04
            gtube(P, (X0 + 0.08, y, 0.1), (X0 + 0.08, y, 0.4), 0.003, METAL, seg=4, **k)
            for j in range(6):
                ball(P, X0 + 0.08, y, 0.14 + j * 0.03 + (i % 2) * 0.04, 0.015, 0.014, 0.012,
                     (RED, (0.9, 0.75, 0.2))[j % 2], seg=6, rings=3)
        gcyl(P, 0.0, -0.4, Y, Y + 0.1, 0.035, (0.25, 0.4, 0.62), seg=10, **k)
        for i in range(4):
            gtube(P, (0.0, Y + 0.05, -0.4), (0.01 * (i - 1.5), Y + 0.17, -0.4 + 0.01 * i), 0.004,
                  (RED, BLUE, GREEN, BLACK)[i], seg=4, **k)
        if not op:
            gbox(P, -0.02, 0.24, Y, Y + 0.008, -0.2, 0.15, (0.92, 0.9, 0.82), **k)
            gbox(P, 0.08, 0.09, Y + 0.008, Y + 0.01, -0.17, 0.12, (0.6, 0.62, 0.8), **k)
        else:
            mess(P, rnd, 0.05, Y, -0.05, 0.25, 0.15)
            gbox(P, 0.3, 0.5, 0.0, 0.01, -0.3, 0.0, (0.92, 0.9, 0.82), rot=(0, 0.5, 0), **k)
        # la lampada da tavolo verde a braccio
        gcyl(P, X0 + 0.25, 0.4, Y, Y + 0.02, 0.07, GREEN, seg=10, **k)
        gtube(P, (X0 + 0.25, Y, 0.4), (X0 + 0.25, Y + 0.32, 0.38), 0.008, CHROME, seg=5, **k)
        gtube(P, (X0 + 0.25, Y + 0.32, 0.38), (X0 + 0.42, Y + 0.38, 0.3), 0.008, CHROME, seg=5, **k)
        gcyl(P, X0 + 0.44, 0.29, Y + 0.28, Y + 0.38, 0.03, GREEN, r1=0.08, seg=10, **k)
        gcol(f'col_scrivania-bambino-{v}', X0, X1, 0, Y + 0.5, -0.55, 0.55, r, col)
        P.make(f'scrivania-bambino-{v}', r, col)
        L.make(f'colore_legno', r, col)
        roots.append(r)
    return roots


# ============================================================ specchiera dell'ingresso (si fruga; davanti +x)
def specchiera_ingresso():
    roots = []
    for v in ('chiuso', 'aperto'):
        op = v == 'aperto'
        rnd = random.Random(131)
        r, col = fk.root(f'specchiera-ingresso-{v}', x=0 if not op else 1.3)
        P, L, G = fk.Part(131), fk.Part(132), fk.Part(133)
        X0, X1, H = -0.18, 0.18, 0.78
        gbox(L, X0, X1, 0.06, H, -0.45, 0.45, LWOOD, **k)
        gbox(L, X0, X1 + 0.02, H, H + 0.03, -0.47, 0.47, DWOOD, **k)
        for z in (-0.4, 0.4):
            gbox(L, X0 + 0.02, X1 - 0.02, 0, 0.06, z - 0.03, z + 0.03, DWOOD, taper=0.3, **k)
        # due cassetti in alto (spazzole, lucido da scarpe, chiavi), l'anta delle scarpe sotto
        for i, (z0, z1) in enumerate(((-0.43, -0.01), (0.01, 0.43))):
            def roba(xc, y, zc, i=i):
                if i == 0:
                    gcyl(P, xc, zc - 0.08, y, y + 0.04, 0.04, (0.15, 0.12, 0.1), seg=10, **k)  # il lucido
                    gbox(P, xc - 0.04, xc + 0.04, y, y + 0.05, zc + 0.02, zc + 0.16, (0.45, 0.3, 0.18), **k)
                else:
                    for j in range(3):
                        gtube(P, (xc - 0.05, y + 0.005, zc - 0.1 + j * 0.06), (xc + 0.03, y + 0.005, zc - 0.08 + j * 0.06),
                              0.004, BRASS, seg=4, **k)
                    gbox(P, xc - 0.06, xc + 0.06, y, y + 0.01, zc + 0.06, zc + 0.15, (0.9, 0.85, 0.7), **k)
            drawer(P, X1, 0.6, 0.76, z0, z1, (0.22 if i == 0 else 0.15) if op else 0.0, LWOOD, depth=0.3,
                   knob=BRASS, stuff=roba)
        door(L, X1, 0.1, 0.56, 0.43, 1, 0.86, 0.0, LWOOD, knob=BRASS)
        # lo specchio col bordo sagomato, attaccato al muro sopra
        gbox(L, X0, X0 + 0.03, H + 0.03, H + 1.0, -0.36, 0.36, DWOOD, **k)
        gbox(G, X0 + 0.03, X0 + 0.035, H + 0.1, H + 0.93, -0.3, 0.3, GLASS, **k)
        ball(L, X0 + 0.02, H + 1.0, 0, 0.03, 0.08, 0.36, DWOOD, seg=10, rings=4)
        # sopra il piano: il centrino, la spazzola, il vaso coi fiori finti, il cornetto del telefono? no, le chiavi
        gcyl(P, 0.0, -0.15, H + 0.03, H + 0.033, 0.14, LACE, seg=14, **k)
        gcyl(P, 0.0, -0.15, H + 0.033, H + 0.2, 0.05, (0.3, 0.5, 0.6), r1=0.035, seg=10, **k)
        for i in range(5):
            a = i * 1.26
            ball(P, 0.03 * math.cos(a), H + 0.24, -0.15 + 0.03 * math.sin(a), 0.03, 0.025, 0.03,
                 (RED, (0.95, 0.85, 0.3), WHITE)[i % 3], seg=6, rings=3)
        gbox(P, -0.02, 0.12, H + 0.03, H + 0.06, 0.15, 0.25, (0.4, 0.25, 0.12), **k)
        for j in range(30):
            gtube(P, (-0.01 + (j % 6) * 0.02, H + 0.06, 0.16 + (j // 6) * 0.02), (-0.01 + (j % 6) * 0.02, H + 0.08,
                  0.16 + (j // 6) * 0.02), 0.002, BLACK, seg=3, **k)
        if op:
            mess(P, rnd, 0.35, 0.0, 0.0, 0.35, 0.12, n=4)
        gcol(f'col_specchiera-ingresso-{v}', X0, X1, 0, H + 1.0, -0.47, 0.47, r, col)
        P.make(f'specchiera-ingresso-{v}', r, col)
        L.make('colore_legno', r, col)
        G.make('vetro_specchio', r, col)
        roots.append(r)
    return roots


# ============================================================ mobile bar con lo sportello a ribalta (si fruga)
def mobile_bar():
    roots = []
    for v in ('chiuso', 'aperto'):
        op = v == 'aperto'
        rnd = random.Random(141)
        r, col = fk.root(f'mobile-bar-{v}', x=0 if not op else 1.5)
        P, L, G = fk.Part(141), fk.Part(142), fk.Part(143)
        X0, X1, H = -0.22, 0.22, 1.25
        Y0, Y1 = 0.66, 1.18
        # la cassa, vuota in mezzo dove c'è il vano delle bottiglie
        gbox(L, X0, X1, 0.08, Y0, -0.42, 0.42, DWOOD, **k)
        gbox(L, X0, X1, Y1, H, -0.42, 0.42, DWOOD, **k)
        gbox(L, X0, X0 + 0.01, Y0, Y1, -0.42, 0.42, DWOOD, **k)
        for s in (-1, 1):
            gbox(L, X0, X1, Y0, Y1, s * 0.4 - 0.02 * (s < 0), s * 0.4 + 0.02 * (s > 0), DWOOD, **k)
        for z in (-0.38, 0.38):
            gbox(L, X0 + 0.04, X1 - 0.04, 0, 0.08, z - 0.03, z + 0.03, DWOOD, taper=0.3, **k)
        gbox(L, X0, X1 + 0.02, H, H + 0.025, -0.44, 0.44, DWOOD, **k)
        # sotto, due ante; in mezzo, lo sportello a ribalta col vano a specchio e le bottiglie
        door(L, X1, 0.12, 0.62, -0.4, -1, 0.4, 0.0, DWOOD, knob=BRASS)
        door(L, X1, 0.12, 0.62, 0.4, 1, 0.4, 0.0, DWOOD, knob=BRASS)
        gbox(G, X0 + 0.01, X0 + 0.015, Y0, Y1, -0.38, 0.38, GLASS, **k)  # lo specchio in fondo
        gbox(P, X0 + 0.015, X1 - 0.02, Y0, Y0 + 0.01, -0.38, 0.38, (0.75, 0.7, 0.62), **k)
        bott = [((0.35, 0.18, 0.08), 0.3), ((0.85, 0.85, 0.8), 0.28), ((0.25, 0.4, 0.2), 0.27), ((0.55, 0.2, 0.15), 0.25),
                ((0.6, 0.45, 0.2), 0.22)]
        nb = 5 if not op else 3
        for i in range(nb):
            c, h = bott[i]
            z = -0.3 + i * 0.12
            gcyl(G, -0.08, z, Y0 + 0.01, Y0 + 0.01 + h * 0.7, 0.035, c, seg=10, **k)
            gcyl(G, -0.08, z, Y0 + 0.01 + h * 0.7, Y0 + 0.01 + h, 0.012, c, r1=0.035, seg=8, **k)
            gcyl(P, -0.08, z, Y0 + 0.01 + h, Y0 + 0.03 + h, 0.013, BRASS, seg=6, **k)
            gbox(P, -0.046, -0.044, Y0 + 0.08, Y0 + 0.15, z - 0.025, z + 0.025, PAPER, **k)
        for i in range(4):  # i bicchierini del cognac
            gcyl(G, 0.1, -0.3 + i * 0.07, Y0 + 0.01, Y0 + 0.08, 0.022, (0.8, 0.85, 0.85), r1=0.015, seg=8, **k)
        if not op:
            # lo sportello chiuso, intarsiato, con la serratura e la chiavetta
            gbox(L, X1, X1 + 0.02, Y0, Y1, -0.4, 0.4, DWOOD, **k)
            gbox(L, X1 + 0.02, X1 + 0.024, Y0 + 0.05, Y1 - 0.05, -0.34, 0.34, (0.45, 0.28, 0.15), **k)
            gcyl(P, X1 + 0.03, 0, Y1 - 0.08, Y1 - 0.05, 0.015, BRASS, seg=8, **k)
        else:
            # sportello giù, piano dove versare: il vassoio, la bottiglia stappata, il tappo
            gbox(L, X1, X1 + 0.52, Y0 - 0.02, Y0, -0.4, 0.4, DWOOD, **k)
            gbox(L, X1 + 0.03, X1 + 0.5, Y0, Y0 + 0.004, -0.34, 0.34, (0.45, 0.28, 0.15), **k)
            for s in (-1, 1):
                gtube(P, (X1 - 0.05, Y0 + 0.2, s * 0.38), (X1 + 0.45, Y0 + 0.01, s * 0.38), 0.004, BRASS, seg=4, **k)
            gtube(G, (0.35, Y0 + 0.03, 0.25), (0.55, Y0 + 0.03, 0.3), 0.035, bott[3][0], seg=10, **k)
            gcyl(P, 0.5, -0.05, Y0, Y0 + 0.02, 0.013, BRASS, seg=6, **k)
        gcol(f'col_mobile-bar-{v}', X0, X1, 0, H + 0.025, -0.44, 0.44, r, col)
        P.make(f'mobile-bar-{v}', r, col)
        L.make('colore_legno', r, col)
        G.make('vetro_bar', r, col)
        roots.append(r)
    return roots


# ============================================================ congelatore a pozzo (si fruga; davanti +x)
def congelatore():
    roots = []
    for v in ('chiuso', 'aperto'):
        op = v == 'aperto'
        rnd = random.Random(151)
        r, col = fk.root(f'congelatore-{v}', x=0 if not op else 1.4)
        P = fk.Part(151)
        X0, X1, H, W = -0.32, 0.32, 0.84, 0.55
        F = H - 0.3  # il fondo del pozzo
        if not op:
            gbox(P, X0, X1, 0.05, H, -W, W, ENAMEL, **k)
        else:
            gbox(P, X0, X1, 0.05, F, -W, W, ENAMEL, **k)
            gbox(P, X0, X0 + 0.04, F, H, -W, W, ENAMEL, **k)
            gbox(P, X1 - 0.04, X1, F, H, -W, W, ENAMEL, **k)
            for s in (-1, 1):
                gbox(P, X0, X1, F, H, s * W - 0.04 * (s > 0), s * W + 0.04 * (s < 0), ENAMEL, **k)
        gbox(P, X0 + 0.02, X1 - 0.02, 0, 0.05, -W + 0.02, W - 0.02, (0.3, 0.3, 0.3), **k)
        # la griglia del motore di lato, la targhetta, la spia verde
        for i in range(6):
            gbox(P, X0 + 0.05, X1 - 0.05, 0.1 + i * 0.03, 0.11 + i * 0.03, W, W + 0.005, (0.35, 0.35, 0.35), **k)
        gbox(P, X1, X1 + 0.004, 0.7, 0.76, -0.4, -0.22, CHROME, **k)
        gbox(P, X1 + 0.004, X1 + 0.006, 0.715, 0.745, -0.38, -0.24, RED, **k)
        ball(P, X1 + 0.004, 0.73, 0.35, 0.01, 0.012, 0.012, (0.3, 0.85, 0.3), seg=6, rings=3)
        if not op:
            gbox(P, X0, X1 + 0.03, H, H + 0.07, -W - 0.01, W + 0.01, ENAMEL, **k)
            gbox(P, X1 + 0.03, X1 + 0.05, H + 0.01, H + 0.05, -0.15, 0.15, CHROME, **k)
            # sopra il coperchio: la tovaglietta, il cesto delle cipolle, i barattoli vuoti
            gbox(P, -0.2, 0.2, H + 0.07, H + 0.073, -0.4, 0.2, (0.85, 0.3, 0.25), **k)
            gcyl(P, 0.0, 0.35, H + 0.07, H + 0.2, 0.13, (0.68, 0.55, 0.32), r1=0.11, seg=12, **k)
            for i in range(5):
                ball(P, 0.06 * math.cos(i * 1.3), H + 0.2, 0.35 + 0.06 * math.sin(i * 1.3), 0.045, 0.04, 0.045,
                     (0.75, 0.5, 0.25), seg=6, rings=4)
            for i in range(3):
                jar(P, -0.05, H + 0.073, -0.3 + i * 0.1, 0.04, 0.14, (0.9, 0.9, 0.88))
        else:
            # aperto: il coperchio dritto dietro, dentro i pacchi gelati e la brina
            gbox(P, X0 - 0.07, X0, H, H + 0.64, -W - 0.01, W + 0.01, ENAMEL, **k)
            gbox(P, X0 + 0.04, X1 - 0.04, F, F + 0.02, -W + 0.04, W - 0.04, (0.85, 0.9, 0.95), **k)  # la brina
            for s in (-1, 1):
                gbox(P, X0 + 0.04, X1 - 0.04, H - 0.06, H - 0.005, s * (W - 0.045), s * (W - 0.04), (0.9, 0.93, 0.96), **k)
            for i in range(9):
                cx, cz = rnd.uniform(-0.2, 0.2), rnd.uniform(-0.45, 0.45)
                if abs(cz + 0.2) < 0.12 or abs(cz - 0.2) < 0.12:
                    continue
                c = rnd.choice(((0.85, 0.82, 0.75), (0.6, 0.2, 0.18), (0.9, 0.92, 0.95), (0.4, 0.55, 0.3)))
                gbox(P, cx - 0.08, cx + 0.08, F + 0.02, F + 0.12, cz - 0.07, cz + 0.07, c, rot=(0, rnd.uniform(-0.5, 0.5), 0),
                     **k)
            mess(P, rnd, 0.5, 0.0, 0.0, 0.35, 0.12, n=3)
        gcol(f'col_congelatore-{v}', X0, X1, 0, H + 0.07, -W, W, r, col)
        P.make(f'congelatore-{v}', r, col)
        roots.append(r)
    return roots


# ============================================================ box del bambino (recinto di legno; davanti +x)
def box_bambino():
    r, col = fk.root('box-bambino')
    P, L, C = fk.Part(161), fk.Part(162), fk.Part(163)
    S2, H = 0.5, 0.72
    for x in (-S2, S2):
        for z in (-S2, S2):
            gbox(L, x - 0.025, x + 0.025, 0, H, z - 0.025, z + 0.025, LWOOD, **k)
    for y in (0.08, H - 0.04):
        for s in (-1, 1):
            gbox(L, -S2, S2, y, y + 0.04, s * S2 - 0.02, s * S2 + 0.02, LWOOD, **k)
            gbox(L, s * S2 - 0.02, s * S2 + 0.02, y, y + 0.04, -S2, S2, LWOOD, **k)
    for i in range(1, 10):
        t = -S2 + i * 0.1
        for s in (-1, 1):
            gcyl(L, t, s * S2, 0.1, H - 0.04, 0.012, LWOOD, seg=5, **k)
            gcyl(L, s * S2, t, 0.1, H - 0.04, 0.012, LWOOD, seg=5, **k)
    gbox(C, -S2 + 0.03, S2 - 0.03, 0.1, 0.14, -S2 + 0.03, S2 - 0.03, (0.5, 0.65, 0.75), **k)  # il materassino
    # le palline dell'abaco sulla sponda, i cubi con le lettere, il sonaglio, la bambola
    for j in range(8):
        ball(P, S2, 0.55, -0.3 + j * 0.08, 0.025, 0.025, 0.025, (RED, (0.95, 0.8, 0.2), BLUE, GREEN)[j % 4], seg=6, rings=4)
    gtube(P, (S2, 0.55, -0.35), (S2, 0.55, 0.3), 0.004, METAL, seg=4, **k)
    for i, (x, z) in enumerate(((-0.2, 0.1), (-0.12, 0.2), (-0.16, 0.15))):
        y = 0.14 + (0.06 if i == 2 else 0)
        gbox(P, x - 0.03, x + 0.03, y, y + 0.06, z - 0.03, z + 0.03, ((0.9, 0.3, 0.25), (0.3, 0.5, 0.85), (0.95, 0.85, 0.3))[i],
             rot=(0, 0.3 * i, 0), **k)
    ball(P, 0.15, 0.17, -0.2, 0.05, 0.03, 0.05, (0.95, 0.8, 0.2), seg=8, rings=4)
    gtube(P, (0.15, 0.17, -0.2), (0.25, 0.17, -0.25), 0.01, RED, seg=5, **k)
    ball(P, 0.0, 0.18, -0.05, 0.05, 0.04, 0.09, (0.85, 0.4, 0.45), seg=8, rings=4)
    ball(P, 0.0, 0.19, 0.06, 0.04, 0.04, 0.04, (0.95, 0.82, 0.7), seg=8, rings=4)
    gcol('col_box-bambino', -S2 - 0.03, S2 + 0.03, 0, H, -S2 - 0.03, S2 + 0.03, r, col)
    P.make('box-bambino', r, col)
    L.make('colore_legno', r, col)
    C.make('colore_coperta', r, col)
    return [r]


# ============================================================ banco dello sgabuzzino col pannello degli attrezzi (si fruga)
def banco_sgabuzzino():
    roots = []
    for v in ('chiuso', 'aperto'):
        op = v == 'aperto'
        rnd = random.Random(171)
        r, col = fk.root(f'banco-sgabuzzino-{v}', x=0 if not op else 1.5)
        P = fk.Part(171)
        X0, X1, Y, W = -0.3, 0.3, 0.86, 0.7
        DW = (0.42, 0.32, 0.2)
        gbox(P, X0, X1, Y - 0.06, Y, -W, W, DW, **k)  # il piano, grosso e segnato
        for i in range(6):
            gbox(P, X0 + 0.05 + i * 0.09, X0 + 0.07 + i * 0.09, Y, Y + 0.001, -0.5, 0.3, (0.3, 0.22, 0.14),
                 rot=(0, 0.2 * (i - 3), 0), **k)
        for x in (X0 + 0.04, X1 - 0.04):
            for z in (-W + 0.04, W - 0.04):
                gbox(P, x - 0.035, x + 0.035, 0, Y - 0.06, z - 0.035, z + 0.035, DW, **k)
        gbox(P, X0 + 0.04, X1 - 0.04, 0.15, 0.18, -W + 0.04, W - 0.04, DW, **k)  # il ripiano di sotto
        # sotto: la cassetta degli attrezzi rossa, il bidone dell'olio
        gbox(P, -0.15, 0.1, 0.18, 0.36, -0.55, -0.15, RED, **k)
        gtube(P, (-0.02, 0.4, -0.5), (-0.02, 0.4, -0.2), 0.01, BLACK, seg=5, **k)
        gcyl(P, -0.05, 0.4, 0.18, 0.5, 0.11, (0.25, 0.4, 0.3), seg=12, **k)
        # la morsa a destra
        gbox(P, 0.05, 0.3, Y, Y + 0.08, 0.45, 0.6, IRON, **k)
        gbox(P, 0.3, 0.34, Y - 0.02, Y + 0.12, 0.43, 0.62, IRON, **k)
        gtube(P, (0.34, Y + 0.03, 0.52), (0.42, Y + 0.03, 0.52), 0.012, METAL, seg=6, **k)
        gtube(P, (0.42, Y - 0.05, 0.52), (0.42, Y + 0.11, 0.52), 0.008, METAL, seg=5, **k)

        def roba(xc, y, zc):
            for j in range(12):
                gtube(P, (xc + rnd.uniform(-0.1, 0.1), y + 0.005, zc + rnd.uniform(-0.15, 0.15)),
                      (xc + rnd.uniform(-0.1, 0.1), y + 0.005, zc + rnd.uniform(-0.15, 0.15)), 0.003, METAL, seg=3, **k)
        drawer(P, X1, Y - 0.2, Y - 0.06, -0.4, 0.0, 0.32 if op else 0.0, DW, depth=0.45, inside=(0.3, 0.22, 0.14),
               stuff=roba)
        # dietro, il pannello forato con gli attrezzi appesi; la lampada da officina
        gbox(P, X0, X0 + 0.02, Y, Y + 0.85, -W, W, (0.65, 0.58, 0.45), **k)
        for i in range(14):
            for j in range(8):
                gbox(P, X0 + 0.02, X0 + 0.022, Y + 0.08 + j * 0.1, Y + 0.09 + j * 0.1, -0.66 + i * 0.1, -0.65 + i * 0.1,
                     (0.35, 0.3, 0.22), **k)
        tools = 6 if not op else 4
        for i in range(tools):
            z = -0.55 + i * 0.2
            if i % 3 == 0:  # il martello
                gtube(P, (X0 + 0.05, Y + 0.3, z), (X0 + 0.05, Y + 0.62, z), 0.012, LWOOD, seg=5, **k)
                gbox(P, X0 + 0.03, X0 + 0.07, Y + 0.6, Y + 0.65, z - 0.06, z + 0.06, IRON, **k)
            elif i % 3 == 1:  # la chiave inglese
                gbox(P, X0 + 0.03, X0 + 0.045, Y + 0.3, Y + 0.6, z - 0.012, z + 0.012, METAL, **k)
                ball(P, X0 + 0.04, Y + 0.62, z, 0.01, 0.035, 0.035, METAL, seg=6, rings=3)
            else:  # il seghetto
                gbox(P, X0 + 0.03, X0 + 0.035, Y + 0.35, Y + 0.45, z - 0.12, z + 0.12, CHROME, **k)
                gbox(P, X0 + 0.03, X0 + 0.06, Y + 0.33, Y + 0.48, z + 0.1, z + 0.16, RED, **k)
        gtube(P, (X0 + 0.02, Y + 0.85, 0.0), (X0 + 0.2, Y + 0.85, 0.0), 0.008, BLACK, seg=4, **k)
        gcyl(P, X0 + 0.22, 0.0, Y + 0.72, Y + 0.85, 0.02, METAL, r1=0.09, seg=10, **k)
        if op:
            mess(P, rnd, 0.0, Y, -0.2, 0.3, 0.15, n=4)
        gcol(f'col_banco-sgabuzzino-{v}', X0, X1, 0, Y + 0.85, -W, W, r, col)
        P.make(f'banco-sgabuzzino-{v}', r, col)
        roots.append(r)
    return roots


# ============================================================ scaffale degli attrezzi dello sgabuzzino (davanti +x)
def scaffale_attrezzi():
    r, col = fk.root('scaffale-attrezzi')
    P = fk.Part(181)
    rnd = random.Random(182)
    M = (0.4, 0.45, 0.5)
    for x in (-0.2, 0.2):
        for z in (-0.5, 0.5):
            gbox(P, x - 0.02, x + 0.02, 0, 1.8, z - 0.02, z + 0.02, M, **k)
            for y in (0.2, 0.6, 1.0, 1.4):  # i buchi del ferro a L
                gbox(P, x + 0.02, x + 0.021, y, y + 0.02, z - 0.01, z + 0.01, BLACK, **k)
    for y in (0.08, 0.55, 1.02, 1.49):
        gbox(P, -0.21, 0.21, y, y + 0.02, -0.51, 0.51, M, **k)
    yy = 0.1
    # in basso: la ruota di scorta della Zhiguli, il bidone della vernice
    gtube(P, (-0.05, yy + 0.3, -0.2), (0.12, yy + 0.3, -0.2), 0.3, (0.12, 0.12, 0.12), seg=16, **k)
    gtube(P, (0.12, yy + 0.3, -0.2), (0.13, yy + 0.3, -0.2), 0.15, METAL, seg=12, **k)
    gcyl(P, 0.0, 0.32, yy, yy + 0.3, 0.13, (0.75, 0.75, 0.7), seg=12, **k)
    gbox(P, 0.125, 0.135, yy + 0.08, yy + 0.22, 0.25, 0.39, (0.3, 0.5, 0.75), **k)
    # in mezzo: le latte di vernice, i barattoli dei chiodi, le scatole
    yy = 0.57
    for i in range(4):
        c = ((0.85, 0.2, 0.15), (0.2, 0.45, 0.25), WHITE, (0.3, 0.5, 0.75))[i]
        gcyl(P, 0.05, -0.38 + i * 0.16, yy, yy + 0.18, 0.07, METAL, seg=10, **k)
        gbox(P, 0.115, 0.12, yy + 0.05, yy + 0.13, -0.42 + i * 0.16, -0.34 + i * 0.16, c, **k)
        gtube(P, (0.05, yy + 0.19, -0.44 + i * 0.16), (0.05, yy + 0.22, -0.38 + i * 0.16), 0.003, METAL, seg=3, **k)
    for i in range(3):
        jar(P, -0.1, yy, 0.25 + i * 0.09, 0.04, 0.13, (0.55, 0.55, 0.58), lid=RUST)
    # sopra: la cassetta di legno, il rotolo di corda, la scatola di cartone col nome scritto
    yy = 1.04
    gbox(P, -0.15, 0.15, yy, yy + 0.18, -0.45, 0.0, LWOOD, **k)
    for i in range(5):
        gtube(P, (-0.1 + rnd.uniform(0, 0.2), yy + 0.15, -0.4 + i * 0.08), (-0.1 + rnd.uniform(0, 0.2), yy + 0.25,
              -0.38 + i * 0.08), 0.01, (LWOOD, METAL, RED)[i % 3], seg=4, **k)
    gtube(P, (0.0, yy + 0.06, 0.2), (0.0, yy + 0.06, 0.26), 0.12, (0.75, 0.68, 0.45), seg=12, **k)
    gbox(P, -0.15, 0.17, yy + 0.47, yy + 0.75, -0.45, 0.1, (0.7, 0.58, 0.4), **k)
    gbox(P, 0.17, 0.172, yy + 0.55, yy + 0.62, -0.38, -0.05, BLACK, **k)
    gbox(P, -0.12, 0.12, yy + 0.47, yy + 0.65, 0.2, 0.45, (0.4, 0.3, 0.2), **k)
    gcol('col_scaffale-attrezzi', -0.22, 0.22, 0, 1.8, -0.52, 0.52, r, col)
    P.make('scaffale-attrezzi', r, col)
    return [r]


# ============================================================ mobile basso della cucina col piano (si fruga)
def base_cucina():
    roots = []
    for v in ('chiuso', 'aperto'):
        op = v == 'aperto'
        rnd = random.Random(191)
        r, col = fk.root(f'base-cucina-{v}', x=0 if not op else 1.4)
        P, C = fk.Part(191), fk.Part(192)
        X0, X1, H, W = -0.28, 0.28, 0.85, 0.4
        if not op:
            gbox(P, X0, X1 - 0.02, 0.08, H - 0.04, -W, W, ENAMEL, **k)
        else:
            gbox(P, X0, X1 - 0.02, H - 0.22, H - 0.04, -W, W, ENAMEL, **k)
            gbox(P, X0, X1 - 0.02, 0.08, 0.1, -W, W, ENAMEL, **k)
            gbox(P, X0, X0 + 0.02, 0.1, H - 0.22, -W, W, ENAMEL, **k)
            for s in (-1, 1):
                gbox(P, X0, X1 - 0.02, 0.1, H - 0.22, s * W - 0.02 * (s > 0), s * W + 0.02 * (s < 0), ENAMEL, **k)
        gbox(P, X0 + 0.02, X1 - 0.06, 0, 0.08, -W + 0.02, W - 0.02, (0.3, 0.3, 0.3), **k)
        # il piano con la tela cerata a quadretti
        gbox(C, X0, X1 + 0.02, H - 0.04, H, -W - 0.01, W + 0.01, (0.8, 0.2, 0.18), **k)
        for i in range(8):
            gbox(P, X0, X1 + 0.022, H + 0.001, H + 0.002, -W + i * 0.1 + 0.02, -W + i * 0.1 + 0.05, WHITE, **k)
        gbox(P, X1 + 0.02, X1 + 0.024, H - 0.08, H, -W - 0.01, W + 0.01, (0.8, 0.2, 0.18), **k)

        def roba(xc, y, zc):
            for j in range(5):  # le posate
                gtube(P, (xc - 0.08, y + 0.004, zc - 0.12 + j * 0.05), (xc + 0.08, y + 0.004, zc - 0.11 + j * 0.05),
                      0.005, CHROME, seg=3, **k)
        # il cassetto delle posate, sotto le ante col ripiano delle pentole
        drawer(P, X1 - 0.02, H - 0.2, H - 0.05, -W + 0.01, W - 0.01, 0.3 if op else 0.0, ENAMEL, depth=0.4, stuff=roba)
        a = 1.85 if op else 0.0
        door(P, X1 - 0.02, 0.1, H - 0.22, -W + 0.01, -1, W - 0.01, a, ENAMEL, ky=H - 0.3)
        door(P, X1 - 0.02, 0.1, H - 0.22, W - 0.01, 1, W - 0.01, a, ENAMEL, ky=H - 0.3)
        if op:
            # dentro: le pentole smaltate, il secchio, il sacco della farina rovesciato davanti
            gbox(P, X0 + 0.02, X1 - 0.04, 0.35, 0.37, -W + 0.02, W - 0.02, (0.8, 0.78, 0.7), **k)
            gcyl(P, 0.0, -0.2, 0.37, 0.52, 0.12, (0.85, 0.3, 0.2), seg=12, **k)
            gcyl(P, 0.0, 0.2, 0.37, 0.47, 0.1, (0.3, 0.5, 0.75), seg=12, **k)
            gcyl(P, 0.0, 0.0, 0.1, 0.32, 0.12, METAL, r1=0.1, seg=12, **k)
            gbox(P, X1 + 0.05, X1 + 0.3, 0.0, 0.1, -0.1, 0.15, (0.9, 0.88, 0.8), rot=(0, 0.4, 0), **k)
            gbox(P, X1 + 0.2, X1 + 0.45, 0.0, 0.004, -0.15, 0.2, WHITE, **k)
        # sopra: la cassetta del pane, il tagliere, il macinacaffè
        gbox(P, -0.24, 0.0, H, H + 0.18, -0.36, 0.0, (0.75, 0.6, 0.35), **k)
        gbox(P, 0.0, 0.005, H + 0.03, H + 0.15, -0.34, -0.02, (0.6, 0.45, 0.25), **k)
        gbox(P, -0.2, 0.15, H, H + 0.02, 0.05, 0.3, LWOOD, rot=(0, 0.15, 0), **k)
        gbox(P, -0.2, -0.08, H, H + 0.12, 0.3, 0.38, DWOOD, **k)
        gtube(P, (-0.14, H + 0.12, 0.34), (-0.14, H + 0.18, 0.34), 0.005, METAL, seg=4, **k)
        gtube(P, (-0.14, H + 0.18, 0.34), (-0.06, H + 0.18, 0.34), 0.005, METAL, seg=4, **k)
        gcol(f'col_base-cucina-{v}', X0, X1, 0, H, -W, W, r, col)
        P.make(f'base-cucina-{v}', r, col)
        C.make('colore_tovaglia', r, col)
        roots.append(r)
    return roots


ASSETS = {'divano-letto': divano_letto, 'letto-castello': letto_castello, 'scrivania-bambino': scrivania_bambino,
          'specchiera-ingresso': specchiera_ingresso, 'mobile-bar': mobile_bar, 'congelatore': congelatore,
          'box-bambino': box_bambino, 'banco-sgabuzzino': banco_sgabuzzino, 'scaffale-attrezzi': scaffale_attrezzi,
          'base-cucina': base_cucina}


def run(base, only=None):
    import logging, os
    logging.disable(logging.INFO)
    out = {}
    for aid, fn in ASSETS.items():
        if only and aid not in only:
            continue
        builtins.fk_new()
        fn()
        fk.lay_out()
        out[aid] = fk.export_all(os.path.join(base, aid), aid)
    return out
