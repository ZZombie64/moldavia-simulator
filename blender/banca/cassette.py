# La camera delle cassette di sicurezza (rifatta il 24 dicembre): le pareti di cassette, lo sportello da forzare, la
# cancellata, il tavolo di consultazione, la lampada, il banco del registro. Coordinate del gioco, davanti +x.
# Le posizioni vengono da shared/src/heistPlan.ts (vaultRoom): le due nicchie delle pareti `forzare` stanno a z ±0,5 e
# y 1,25, dove il gioco mette `cassetta-banca`. Si lancia: cassette.run(cartella blender/, [id...]).
import math
import sputnik as S
from arredo import tube, line, ring, start, n_, TAU
from bottino import ball
import banca as B_
fk = B_.fk
gbox, gcyl, gcol = S.gbox, S.gcyl, S.gcol
from banca import STEEL, STEEL_L, STEEL_D, CHROME, IRON, BLACK, BRASS, GOLD, WOOD, WOOD_L, WOOD_D, WHITE, RED, BLUE

INK = (0.1, 0.1, 0.11)
PLATE = (0.88, 0.84, 0.72)
BRASS_D = (0.55, 0.4, 0.15)
FELT = (0.1, 0.3, 0.2)
LEATHER = (0.33, 0.1, 0.09)
HOLE = (0.03, 0.03, 0.035)
GLOW = (1.0, 0.88, 0.62)
SEG = {'0': 'abcdef', '1': 'bc', '2': 'abged', '3': 'abgcd', '4': 'fgbc', '5': 'afgcd', '6': 'afgedc', '7': 'abc', '8': 'abcdefg', '9': 'abcdfg'}


def quad(P, x, y0, y1, z0, z1, c):
    """un rettangolo solo, rivolto a +x"""
    P._add([(x, -z1, y0), (x, -z0, y0), (x, -z0, y1), (x, -z1, y1)], [(0, 1, 2, 3)], c, **n_)


def slab(P, x0, x1, y0, y1, z0, z1, c, b=0.008):
    """uno sportello: la faccia davanti e lo smusso tutto attorno, senza il dietro che non si vede"""
    o = [(x0, y0, z1), (x0, y0, z0), (x0, y1, z0), (x0, y1, z1)]
    i = [(x1, y0 + b, z1 - b), (x1, y0 + b, z0 + b), (x1, y1 - b, z0 + b), (x1, y1 - b, z1 - b)]
    v = [(p[0], -p[2], p[1]) for p in o + i]
    P._add(v, [(4, 5, 6, 7)], c, **n_)
    P._add(v, [(k, (k + 1) % 4, 4 + (k + 1) % 4, 4 + k) for k in range(4)], tuple(q * 0.72 for q in c), **n_)


def number(P, x, y, z, txt, h, c=INK):
    """un numero a trattini, letto da +x (la destra di chi legge è −z)"""
    w, t = h * 0.5, h * 0.16
    adv = w * 1.5
    z += (len(txt) - 1) * adv / 2
    for ch in txt:
        a, b, m = y - h / 2, y + h / 2, y
        for s in SEG[ch]:
            if s in 'agd':
                q = {'a': b, 'g': m + t / 2, 'd': a + t}[s]
                quad(P, x, q - t, q, z - w / 2, z + w / 2, c)
            else:
                zz = z - w / 2 if s in 'bc' else z + w / 2 - t
                quad(P, x, *((m, b) if s in 'bf' else (a, m)), zz, zz + t, c)
        z -= adv


def lock(P, x, y, z, r, c=BRASS):
    """serratura: il disco d'ottone e il buco della chiave"""
    n = 8
    P._add([(x, -(z + r * math.cos(TAU * i / n)), y + r * math.sin(TAU * i / n)) for i in range(n)], [tuple(range(n))[::-1]], c, **n_)
    quad(P, x + 0.006, y - r * 0.55, y + r * 0.55, z - r * 0.16, z + r * 0.16, BLACK)


def door(P, rnd, y0, y1, z0, z1, num, c=None):
    """uno sportello col numero e le due serrature: la chiave del cliente e quella della banca"""
    q = rnd.uniform(0.9, 1.07)
    c = c or tuple(v * q for v in (0.6, 0.62, 0.64))
    w, h = z1 - z0, y1 - y0
    m = (z0 + z1) / 2
    slab(P, 0, 0.018, y0 + 0.005, y1 - 0.005, z0 + 0.005, z1 - 0.005, c)
    r = min(0.018, h * 0.13)
    ny = y1 - max(0.036, h * 0.26)
    quad(P, 0.023, ny - 0.02, ny + 0.02, m - 0.045, m + 0.045, PLATE)
    number(P, 0.029, ny, m, f'{num:03d}', 0.026)
    ly = y0 + min(h * 0.34, 0.09)
    for k in (-1, 1):
        lock(P, 0.023, ly, m + k * min(w * 0.22, 0.05), r)
    if h > 0.27:  # le grandi hanno anche la maniglia
        gbox(P, 0.018, 0.045, y0 + h * 0.5 - 0.012, y0 + h * 0.5 + 0.012, m - 0.07, m + 0.07, CHROME, **n_)


NY, NH, NW = 1.25, 0.19, 0.23   # le nicchie da forzare: quota, mezza altezza, mezza larghezza


def _parete(k, v):
    """parete di cassette, 2 × 2,6: zoccolo, montanti d'ottone, 74 sportelli numerati, la cornice con la luce"""
    r, col, P, rnd = start('cassette-sicurezza-' + v, 500 + k, 2.6 * k)
    L = fk.Part(510 + k)
    holes = v == 'forzare'
    D = -0.5
    if not holes:
        gbox(P, D, 0, 0, 2.48, -1, 1, STEEL_D, **n_)
    else:
        gbox(P, D, -0.37, 0, 2.48, -1, 1, STEEL_D, **n_)
        gbox(P, -0.37, 0, 0, NY - NH, -1, 1, STEEL_D, **n_)
        gbox(P, -0.37, 0, NY + NH, 2.48, -1, 1, STEEL_D, **n_)
        for a, b in ((-1, -0.5 - NW), (-0.5 + NW, 0.5 - NW), (0.5 + NW, 1)):
            gbox(P, -0.37, 0, NY - NH, NY + NH, a, b, STEEL_D, **n_)
        for z in (-0.5, 0.5):
            quad(P, -0.368, NY - NH, NY + NH, z - NW, z + NW, HOLE)
    gbox(P, 0, 0.03, 0, 0.14, -1, 1, IRON, **n_)
    gbox(P, 0, 0.034, 0.14, 0.155, -1, 1, BRASS_D, **n_)
    for z in (-1, 0, 1):
        a, b = max(-1, z - 0.032), min(1, z + 0.032)
        gbox(P, 0, 0.034, 0.155, 2.42, a, b, BRASS, **n_)
    base = (101, 201, 301, 401)[k]
    num = [base]

    def row(y0, y1, z0, z1, n):
        w = (z1 - z0) / n
        for i in reversed(range(n)):  # i numeri crescono da sinistra a destra, per chi guarda
            door(P, rnd, y0, y1, z0 + i * w, z0 + (i + 1) * w, num[0])
            num[0] += 1
    for c in (0.5, -0.5):
        a, b = c - 0.465, c + 0.465
        row(2.18, 2.41, a, b, 3)
        for i in range(4):
            y = 2.02 - i * 0.16
            row(y - 0.005, y + 0.155, a, b, 5)
        # attorno alla cassetta di mezzo: due piccole per parte
        lo, hi = NY - NH - 0.015, 1.53
        for j in (1, 0):
            y0 = lo + j * (hi - lo) / 2
            row(y0, y0 + (hi - lo) / 2, c + NW + 0.005, b, 1)
            row(y0, y0 + (hi - lo) / 2, a, c - NW - 0.005, 1)
        gbox(P, 0, 0.012, NY + NH + 0.006, hi - 0.006, c - NW, c + NW, STEEL, **n_)
        if holes:  # la cornice d'ottone attorno alla nicchia
            for y0, y1, z0, z1 in ((NY + NH - 0.012, NY + NH + 0.012, c - NW - 0.012, c + NW + 0.012), (NY - NH - 0.012, NY - NH + 0.012, c - NW - 0.012, c + NW + 0.012),
                                   (NY - NH, NY + NH, c - NW - 0.012, c - NW + 0.012), (NY - NH, NY + NH, c + NW - 0.012, c + NW + 0.012)):
                gbox(P, 0, 0.026, y0, y1, z0, z1, BRASS, **n_)
        else:
            door(P, rnd, NY - NH, NY + NH, c - NW, c + NW, num[0])
        num[0] += 1
        row(0.84, 1.04, a, b, 3)
        row(0.63, 0.83, a, b, 3)
        row(0.17, 0.62, a, b, 2)
    # la cornice in alto, e sotto la luce radente
    gbox(P, D, 0.06, 2.48, 2.53, -1, 1, WOOD_D, **n_)
    gbox(P, D, 0.11, 2.53, 2.6, -1, 1, WOOD, **n_)
    gbox(P, 0.06, 0.1, 2.45, 2.53, -1, 1, BRASS, **n_)
    gbox(L, 0.02, 0.055, 2.465, 2.479, -0.97, 0.97, GLOW, **n_)
    P.make('cassette', r, col)
    L.make('luce_cornice', r, col)
    gcol('col_cassette', D, 0.03, 0, 2.6, -1, 1, r, col)


def _cassetta(aperta):
    """la cassetta da forzare, che sta nella nicchia (x = 0 il filo della parete): d'ottone, col sigillo rosso; o scassinata"""
    r, col, P, _ = start('cassetta-banca' + ('-aperta' if aperta else ''), 520, 0.9 if aperta else 0)
    W, H = NW - 0.014, NH - 0.014

    def leaf(Q, f):
        """lo sportello, coi pezzi rilievo per rilievo; f mette i punti al loro posto"""
        for x0, x1, m, c in ((0.004, 0.03, 0, BRASS), (0.03, 0.038, 0.035, GOLD), (0.038, 0.041, 0.05, BRASS)):
            gbox(Q, x0, x1, -H + m, H - m, -W + m, W - m, c, **n_)
        for z in (-0.07, 0.07):
            tube(Q, (0.04, -0.045, z), (0.056, -0.045, z), 0.03, CHROME, 14, **n_)
            gbox(Q, 0.056, 0.058, -0.06, -0.03, z - 0.003, z + 0.003, BLACK, **n_)
    if not aperta:
        leaf(P, None)
        gbox(P, 0.041, 0.046, 0.045, 0.115, -0.09, 0.09, PLATE, **n_)
        S.text('scritta_sigillo' , 'SIGILAT', 0.048, r, col, INK, S.Matrix.Translation((0.056, 0.064, 0)) @ S.Matrix.Rotation(math.pi / 2, 4, 'Y'), 0.0)
        # il sigillo di ceralacca col nastro
        gbox(P, 0.041, 0.043, -0.135, 0.0, -0.012, 0.012, RED, **n_)
        tube(P, (0.041, -0.11, 0), (0.052, -0.11, 0), 0.026, (0.62, 0.07, 0.06), 12, **n_)
        tube(P, (0.052, -0.11, 0), (0.054, -0.11, 0), 0.016, (0.78, 0.13, 0.1), 10, **n_)
    else:
        # dentro la nicchia: la cassettina di latta mezza fuori, vuota, col coperchio alzato
        for a, b, c, d in ((-0.15, -0.135, -0.17, 0.17), (-0.135, -0.03, -0.17, -0.16), (-0.135, -0.03, 0.16, 0.17)):
            gbox(P, -0.3, 0.12, a, b, c, d, STEEL_L, **n_)
        gbox(P, 0.11, 0.12, -0.135, -0.03, -0.16, 0.16, STEEL, **n_)
        gbox(P, -0.3, 0.1, -0.134, -0.13, -0.158, 0.158, (0.12, 0.12, 0.14), **n_)
        gbox(P, 0.0, 0.08, -0.13, -0.126, -0.1, 0.03, WHITE, rot=(0, 0.3, 0), **n_)
        # lo sportello divelto, girato sul cardine e storto; il sigillo spezzato
        a, zc = 1.92, -W
        ca, sa = math.cos(a), math.sin(a)

        def at(x, y, z):
            z -= zc
            return (0.012 + x * ca + z * sa, y - 0.035 * z, zc - x * sa + z * ca)

        def box(x0, x1, y0, y1, z0, z1, c):
            v = [at(x, y, z) for x in (x0, x1) for y in (y0, y1) for z in (z0, z1)]
            v = [(p[0], -p[2], p[1]) for p in v]
            f = [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]
            P._add(v, [q[::-1] for q in f], c, **n_)
        box(0.004, 0.03, -H, H, -W, W, BRASS)
        box(0.03, 0.04, -H + 0.035, H - 0.035, -W + 0.035, W - 0.035, GOLD)
        box(-0.012, 0.004, -H + 0.03, H - 0.03, -W + 0.03, W - 0.05, STEEL_D)
        for z in (-0.07, 0.07):
            box(0.04, 0.043, -0.075, -0.015, z - 0.03, z + 0.03, HOLE)
        box(0.04, 0.043, 0.045, 0.115, -0.09, 0.09, PLATE)
        for y in (-0.12, 0.12):
            tube(P, (0.012, y - 0.03, -W), (0.012, y + 0.03, -W), 0.011, STEEL, 8, **n_)
        line(P, [(0.02, -0.02, W), (0.05, -0.06, W - 0.03), (0.045, -0.13, W - 0.02)], 0.005, BRASS, 6, **n_)
        gbox(P, 0.0, 0.03, -H, H * 0.2, W - 0.012, W + 0.01, STEEL, rot=(0.1, 0, 0.1), **n_)
    P.make('sportello', r, col)


def cancellata():
    """la cancellata che divide l'ingresso dalla camera: 8,7 m, il varco di 2,2 in mezzo coi battenti aperti a ridosso delle
    sbarre. I collisori li mette heist/interior.ts: chi cammina ci sbatte, i colpi passano"""
    r, col, P, _ = start('cancellata-cassette', 530)
    G, HF, H = 1.1, 4.34, 2.75
    for s in (-1, 1):
        for z in (G + 0.05, (G + HF) / 2, HF - 0.04):
            gbox(P, -0.05, 0.05, 0, H + 0.02, s * z - 0.05, s * z + 0.05, IRON, **n_)
            ball(P, 0, H + 0.09, s * z, 0.065, 0.075, 0.065, BRASS, 10, 7)
            gbox(P, -0.075, 0.075, 0, 0.1, s * z - 0.075, s * z + 0.075, BRASS_D, **n_)
        a, b = sorted((s * (G + 0.05), s * HF))
        for y in (0.12, 1.02, 1.2, 2.45):
            gbox(P, -0.022, 0.022, y, y + 0.045, a, b, IRON, **n_)
        n = 24
        for i in range(n):
            z = a + (b - a) * (i + 0.5) / n
            gbox(P, -0.011, 0.011, 0.16, 2.6, z - 0.011, z + 0.011, IRON, **n_)
            gbox(P, -0.02, 0.02, 2.6, 2.72, z - 0.02, z + 0.02, BRASS, taper=0.9, **n_)
            if i % 2:
                ring(P, (0, 1.131, z), 0.04, 0.007, BRASS, 'x', 10, 4, **n_)
        # il battente, aperto del tutto e appoggiato alle sbarre dalla parte della camera
        x = -0.115
        a, b = sorted((s * (G + 0.02), s * (G + 1.1)))
        for y in (0.08, 1.0, 2.3):
            gbox(P, x - 0.02, x + 0.02, y, y + 0.05, a, b, STEEL_D, **n_)
        for z in (a + 0.02, b - 0.02):
            gbox(P, x - 0.022, x + 0.022, 0.05, 2.38, z - 0.022, z + 0.022, STEEL_D, **n_)
        for i in range(7):
            z = a + (b - a) * (i + 1) / 8
            tube(P, (x, 0.12, z), (x, 2.32, z), 0.011, STEEL, 6, **n_)
        z = s * (G + 1.02)
        gbox(P, x - 0.05, x + 0.035, 1.03, 1.27, z - 0.06, z + 0.06, BRASS, **n_)
        for y in (0.35, 2.1):
            tube(P, (-0.06, y - 0.06, s * (G + 0.02)), (-0.06, y + 0.06, s * (G + 0.02)), 0.025, BRASS_D, 8, **n_)
    # l'architrave col nome
    gbox(P, -0.06, 0.06, 2.5, 2.86, -G - 0.1, G + 0.1, WOOD_D, **n_)
    for y in (2.48, 2.84):
        gbox(P, -0.075, 0.075, y, y + 0.045, -G - 0.12, G + 0.12, BRASS, **n_)
    P.make('cancellata', r, col)
    for f, name in ((1, 'davanti'), (-1, 'dietro')):
        S.text('scritta_' + name, 'CASETE DE VALORI', 0.17, r, col, GOLD, S.Matrix.Translation((f * 0.062, 2.63, 0)) @ S.Matrix.Rotation(f * math.pi / 2, 4, 'Y'), 0.004)


def tavolo():
    """il tavolo di consultazione, 1 × 2,6 con quattro sgabelli infilati sotto: panno, divisori, le cassettine tirate fuori"""
    r, col, P, rnd = start('tavolo-consulta', 540)
    L = fk.Part(541)
    for s in (-1, 1):   # due piedistalli pieni, e la traversa poggiapiedi
        gbox(P, -0.32, 0.32, 0, 0.08, s * 0.95 - 0.2, s * 0.95 + 0.2, WOOD_D, **n_)
        gbox(P, -0.26, 0.26, 0.08, 0.7, s * 0.95 - 0.15, s * 0.95 + 0.15, WOOD, **n_)
        for f in (-1, 1):
            gbox(P, *sorted((f * 0.26, f * 0.275)), 0.16, 0.62, s * 0.95 - 0.1, s * 0.95 + 0.1, WOOD_L, **n_)
    gbox(P, -0.03, 0.03, 0.18, 0.23, -0.8, 0.8, BRASS_D, **n_)
    gbox(P, -0.5, 0.5, 0.7, 0.74, -1.28, 1.28, WOOD_D, **n_)
    gbox(P, -0.52, 0.52, 0.74, 0.785, -1.3, 1.3, WOOD, **n_)
    for f in (-1, 1):
        for s in (-1, 1):
            a, b = sorted((s * 0.06, s * 1.24))
            c, d = sorted((f * 0.05, f * 0.46))
            gbox(P, c, d, 0.785, 0.789, a, b, BRASS_D, **n_)
            gbox(P, c + 0.012, d - 0.012, 0.789, 0.791, a + 0.012, b - 0.012, FELT, **n_)
    # i divisori fra un cliente e l'altro
    gbox(P, -0.018, 0.018, 0.785, 1.06, -1.26, 1.26, WOOD, **n_)
    gbox(P, -0.026, 0.026, 1.06, 1.08, -1.27, 1.27, BRASS, **n_)
    for f in (-1, 1):
        gbox(P, *sorted((f * 0.018, f * 0.42)), 0.785, 1.0, -0.018, 0.018, WOOD_L, **n_)
        gbox(P, *sorted((f * 0.018, f * 0.43)), 1.0, 1.014, -0.024, 0.024, BRASS, **n_)
    T = 0.791

    def tin(x, z, lid):
        """una cassettina di latta 0,2 × 0,38, col coperchio chiuso o appoggiato accanto"""
        a, b, c, d, h = x - 0.1, x + 0.1, z - 0.19, z + 0.19, 0.1
        gbox(P, a, b, T, T + 0.008, c, d, STEEL, **n_)
        for q in ((a, a + 0.006, c, d), (b - 0.006, b, c, d), (a, b, c, c + 0.006), (a, b, d - 0.006, d)):
            gbox(P, q[0], q[1], T, T + h, q[2], q[3], STEEL_L, **n_)
        if lid:
            gbox(P, a - 0.004, b + 0.004, T + h, T + h + 0.014, c - 0.004, d + 0.004, STEEL, **n_)
            line(P, [(x, T + h + 0.014, z - 0.05), (x, T + h + 0.04, z - 0.04), (x, T + h + 0.04, z + 0.04), (x, T + h + 0.014, z + 0.05)], 0.006, BRASS, 6, **n_)
        return a, b, c, d
    # aperta, coi gioielli: la collana, le monete, l'anello
    tin(0.22, 0.42, False)
    gbox(P, 0.13, 0.31, T + 0.008, T + 0.03, 0.25, 0.59, (0.35, 0.05, 0.12), **n_)
    for i in range(14):
        q = TAU * i / 14
        ball(P, 0.22 + 0.055 * math.cos(q), T + 0.042, 0.36 + 0.07 * math.sin(q), 0.011, 0.011, 0.011, (0.93, 0.9, 0.84), 6, 4)
    for i in range(6):
        gcyl(P, 0.2 + 0.03 * (i % 2), 0.5 + 0.018 * (i % 3), T + 0.03 + i * 0.005, T + 0.035 + i * 0.005, 0.02, GOLD, seg=10, **n_)
    # il suo coperchio, posato accanto
    gbox(P, 0.12, 0.33, T, T + 0.012, 0.72, 1.11, STEEL, **n_)
    # chiusa, col mazzetto delle due chiavi
    tin(-0.24, -0.42, True)
    ring(P, (-0.2, T + 0.006, -0.78), 0.025, 0.004, BRASS, 'y', 12, 5, **n_)
    for q in (0.4, 1.1):
        line(P, [(-0.2 + 0.025 * math.cos(q), T + 0.006, -0.78 - 0.025 * math.sin(q)), (-0.2 + 0.1 * math.cos(q), T + 0.006, -0.78 - 0.1 * math.sin(q))], 0.005, CHROME, 5, **n_)
    # aperta e quasi vuota: buste e un mazzetto di banconote
    tin(-0.24, 0.5, False)
    for i, c in enumerate((WHITE, (0.86, 0.8, 0.62), WHITE)):
        gbox(P, -0.31, -0.18, T + 0.01 + i * 0.006, T + 0.015 + i * 0.006, 0.36, 0.55, c, rot=(0, 0.12 * i, 0), **n_)
    gbox(P, -0.3, -0.18, T + 0.01, T + 0.035, 0.59, 0.66, (0.48, 0.6, 0.46), **n_)
    # il modulo da firmare con la penna, e la lente
    gbox(P, 0.13, 0.36, T, T + 0.003, -0.6, -0.28, WHITE, rot=(0, 0.1, 0), **n_)
    for i in range(5):
        gbox(P, 0.16 + i * 0.035, 0.164 + i * 0.035, T + 0.003, T + 0.004, -0.55, -0.35, INK, rot=(0, 0.1, 0), **n_)
    line(P, [(0.3, T + 0.008, -0.7), (0.18, T + 0.008, -0.66)], 0.006, BLUE, 6, **n_)
    ring(P, (0.24, T + 0.01, -0.95), 0.05, 0.007, BRASS, 'y', 14, 5, **n_)
    line(P, [(0.24, T + 0.01, -1.0), (0.26, T + 0.01, -1.1)], 0.009, WOOD_D, 6, **n_)
    # le lampadine da tavolo d'ottone, una per testata
    for z in (-1.14, 1.14):
        gcyl(P, 0, z, 1.08, 1.1, 0.045, BRASS, seg=12, **n_)
        gcyl(P, 0, z, 1.1, 1.24, 0.01, BRASS, seg=7, **n_)
        gcyl(P, 0, z, 1.22, 1.33, 0.1, (0.1, 0.36, 0.24), seg=14, r1=0.045, **n_)
        gcyl(L, 0, z, 1.214, 1.222, 0.085, GLOW, seg=12, **n_)
    # gli sgabelli
    for f in (-1, 1):
        for z in (-0.42, 0.42):
            x = f * 0.5
            gcyl(P, x, z, 0, 0.03, 0.17, BRASS_D, seg=14, **n_)
            gcyl(P, x, z, 0.03, 0.47, 0.025, CHROME, seg=8, **n_)
            gcyl(P, x, z, 0.47, 0.53, 0.18, LEATHER, seg=16, **n_)
            gcyl(P, x, z, 0.465, 0.48, 0.185, BRASS, seg=16, **n_)
    P.make('tavolo', r, col)
    L.make('luce_lampade', r, col)
    gcol('col_tavolo', -0.52, 0.52, 0, 0.79, -1.3, 1.3, r, col)
    gcol('col_divisori', -0.03, 0.03, 0.79, 1.08, -1.27, 1.27, r, col)


def lampada():
    """lampada da soffitto a tre campane verdi sopra il tavolo: l'origine è il soffitto, scende di 1,45 (lunga lungo z)"""
    r, col, P, _ = start('lampada-consulta', 550)
    L = fk.Part(551)
    gbox(P, -0.06, 0.06, -0.05, 0, -0.35, 0.35, BRASS_D, **n_)
    for z in (-0.3, 0.3):
        tube(P, (0, -0.04, z), (0, -1.1, z), 0.009, BRASS, 6, **n_)
    tube(P, (0, -1.1, -0.85), (0, -1.1, 0.85), 0.016, BRASS, 8, **n_)
    for z in (-0.85, 0.85):
        ball(P, 0, -1.1, z, 0.028, 0.028, 0.028, BRASS, 8, 6)
    for z in (-0.62, 0, 0.62):
        tube(P, (0, -1.1, z), (0, -1.2, z), 0.012, BRASS, 6, **n_)
        gcyl(P, 0, z, -1.4, -1.2, 0.22, (0.1, 0.34, 0.23), seg=18, r1=0.06, **n_)
        gcyl(P, 0, z, -1.412, -1.4, 0.225, BRASS, seg=18, **n_)
        gcyl(L, 0, z, -1.425, -1.412, 0.19, GLOW, seg=16, **n_)
    P.make('lampada', r, col)
    L.make('luce_campane', r, col)


def registro():
    """il banco dove si firma prima di entrare (la schiena al muro, x = 0): il registro aperto, il timbro, il campanello, le chiavi"""
    r, col, P, _ = start('banco-registro', 560)
    gbox(P, 0, 0.5, 0, 0.08, -0.55, 0.55, WOOD_D, **n_)
    gbox(P, 0, 0.52, 0.08, 0.98, -0.57, 0.57, WOOD, **n_)
    for z in (-0.29, 0.29):
        gbox(P, 0.52, 0.532, 0.18, 0.88, z - 0.22, z + 0.22, WOOD_L, **n_)
        gbox(P, 0.532, 0.54, 0.26, 0.8, z - 0.14, z + 0.14, WOOD, **n_)
    gbox(P, 0, 0.58, 0.98, 1.02, -0.62, 0.62, WOOD_D, **n_)
    gbox(P, 0.12, 0.46, 1.02, 1.035, -0.3, 0.2, (0.3, 0.08, 0.08), **n_)
    for a, b in ((-0.29, -0.055), (-0.045, 0.19)):
        gbox(P, 0.13, 0.45, 1.035, 1.05, a, b, (0.92, 0.89, 0.78), **n_)
        for i in range(8):
            gbox(P, 0.17 + i * 0.033, 0.173 + i * 0.033, 1.05, 1.051, a + 0.02, b - 0.03 - 0.05 * (i % 3), INK, **n_)
    line(P, [(0.36, 1.056, 0.02), (0.22, 1.07, 0.1)], 0.006, BLUE, 6, **n_)
    gcyl(P, 0.3, 0.42, 1.02, 1.035, 0.05, WOOD_D, seg=12, **n_)
    ball(P, 0.3, 1.045, 0.42, 0.042, 0.03, 0.042, BRASS, 12, 6)
    ball(P, 0.3, 1.08, 0.42, 0.01, 0.01, 0.01, BRASS, 6, 4)
    gcyl(P, 0.28, -0.45, 1.02, 1.05, 0.03, IRON, seg=10, **n_)
    gcyl(P, 0.28, -0.45, 1.05, 1.13, 0.014, WOOD_L, seg=8, **n_)
    # la bacheca delle chiavi, appesa sopra
    gbox(P, 0, 0.06, 1.4, 2.0, -0.45, 0.45, WOOD_D, **n_)
    gbox(P, 0.06, 0.064, 1.44, 1.96, -0.41, 0.41, FELT, **n_)
    for i in range(3):
        for j in range(7):
            y, z = 1.86 - i * 0.17, -0.33 + j * 0.11
            tube(P, (0.064, y, z), (0.085, y, z), 0.004, BRASS, 5, **n_)
            if (i * 7 + j) % 5 == 3:
                continue
            gbox(P, 0.074, 0.078, y - 0.075, y - 0.005, z - 0.005, z + 0.005, BRASS, **n_)
            gbox(P, 0.072, 0.08, y - 0.11, y - 0.07, z - 0.018, z + 0.018, (PLATE, RED, BLUE)[(i + j) % 3], **n_)
    P.make('registro', r, col)
    gcol('col_registro', 0, 0.58, 0, 1.02, -0.62, 0.62, r, col)


ASSETS = {
    'cassette-sicurezza': lambda: [_parete(k, v) for k, v in enumerate(('a', 'b', 'c', 'forzare'))],
    'cassetta-banca': lambda: [_cassetta(a) for a in (False, True)],
    'cancellata-cassette': cancellata, 'tavolo-consulta': tavolo, 'lampada-consulta': lampada, 'banco-registro': registro,
}


def run(base, only=None):
    import vk
    return vk.run_assets(ASSETS, base, only)
