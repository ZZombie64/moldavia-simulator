# Vestiti, scarpe e mobili del negozio «Видишь туфли — видишь деньги» (catalogo negozi/vestiti.ts), rifatti poveri il 24
# dicembre (Phil: «troppo fancy, la Moldavia non è ricca»): tubi dell'acqua, mattoni, banchi di scuola, manichini
# spaiati. Il guscio è in negozio_vestiti.py, insegna e logo in insegna.py; gli attrezzi in ../casa/povero.py.
# Coordinate del gioco, davanti +x. I pezzi `colore_…` li tinge il gioco, così ogni copia ha i suoi colori.
#   blender -b --factory-startup --python blender/casa/rifai.py -- moda [id ...]
import math, random
from mathutils import Matrix, Vector
import povero as T
from povero import (Pezzo, fk, scala, misto, giro_xyz, urto, N, N_S, N_C, LEGNO, LEGNO_S, LEGNO_C, GRIGIO, FERRO, FERRO_S, RUGGINE,
                    RUGGINE_C, NERO, CARTONE, CARTA, SCOTCH, TELA)

ZINCO = (0.5, 0.51, 0.5)
PLASTICA = (0.75, 0.66, 0.54)
PLASTICA_2 = (0.6, 0.47, 0.37)
GESSO = (0.8, 0.77, 0.7)
PENNARELLO = (0.12, 0.1, 0.16)
ROSSO = (0.6, 0.13, 0.1)


def el(x, y, z, rx, rz, n=8, gira=0.0):
    """giro sdraiato di n punti (per ciò che va dall'alto in basso)"""
    return [Vector((x + rx * math.cos(2 * math.pi * i / n + gira), y, z + rz * math.sin(2 * math.pi * i / n + gira))) for i in range(n)]


def tronco(P, punti, c, n=8, at=None, **kw):
    """manica, gamba, braccio: punti (x, y, z, raggio[, raggio z])"""
    P.anelli([el(p[0], p[1], p[2], p[3], p[4] if len(p) > 4 else p[3], n) for p in punti], c, at=at, **kw)


def cartello(P, F, testo, piano, centro, lu, lv, gira=0.0, alta=None, c=CARTONE, ink=PENNARELLO, filo=None):
    """pezzo di scatola col prezzo a pennarello; filo: da dove pende"""
    o = Vector(centro)
    w = Vector(T.PIANI[piano][2])
    righe = testo.split('|')
    alta = alta or lv * 0.6 / len(righe)
    P.rett(piano, o, lu, lv, c, gira=gira)
    P.rett({'x+': 'x-', 'x-': 'x+', 'z+': 'z-', 'z-': 'z+'}[piano], o - w * 0.002, lu, lv, scala(c, 0.8), gira=-gira)
    for i, t in enumerate(righe):
        F.scritta(t, alta, piano, o + w * 0.004 + Vector((0, ((len(righe) - 1) / 2 - i) * alta * 1.35, 0)), ink, storta=0.06, largo=lu * 0.88)
    if filo:
        P.filo(o + Vector((0, lv / 2, 0)), filo, 0.003, FERRO_S, 0.0, 1)


# ============================================================ i vestiti appesi
def capo(C, P, kind, y, z, turn, L=1.0, gancio=True):
    """un capo sulla gruccia di fil di ferro, alla sbarra alta y. C: la stoffa da tingere, P: il resto"""
    g = Matrix.Translation((0, y - 0.1, z)) @ Matrix.Rotation(turn, 4, 'Y')

    def pezza(x0, x1, y0, y1, zz, c, Q=P):
        Q.facce([(x0, y0, zz), (x1, y0, zz), (x1, y1, zz), (x0, y1, zz)], [(0, 1, 2, 3)], c, g)
    if gancio:
        P.giro([g @ Vector((0, 0.115, 0)), g @ Vector((0.012, 0.09, 0)), g @ Vector((0, 0.0, 0))], 0.005, ZINCO, 3)
    if kind == 'pantaloni':
        for s in (-1, 1):
            tronco(C, [(s * 0.055, -0.05, 0, 0.062, 0.032), (s * 0.06, -0.5, 0, 0.056, 0.03), (s * 0.064, -0.92 * L, 0, 0.054, 0.03)], N, 6, g)
        pezza(-0.115, 0.115, -0.085, -0.045, 0.034, NERO)
        return
    if kind == 'vestito':
        h = L
        C.anelli([el(0, -0.03, 0, 0.12, 0.03), el(0, -0.12, 0, 0.15, 0.05), el(0, -0.33, 0, 0.115, 0.046), el(0, -0.62, 0, 0.18, 0.06), el(0, -h, 0, 0.25, 0.075)], N, g)
        pezza(-0.115, 0.115, -0.35, -0.31, 0.052, NERO)
        for i in range(5):  # i fiori della stoffa
            a, b = P.r.uniform(-0.1, 0.08), P.r.uniform(-h * 0.85, -0.45)
            pezza(a, a + 0.035, b, b + 0.035, 0.075, GESSO)
        return
    h = {'cappotto': 1.02, 'giacca': 0.72, 'pelle': 0.62, 'camicia': 0.7, 'maglietta': 0.6, 'tuta': 0.62}[kind] * L
    w = 0.215 if kind == 'cappotto' else 0.2
    d = 0.05 if kind in ('camicia', 'maglietta') else 0.062
    fondo = [el(0, -h * 0.88, 0, w * 1.0, d * 1.1), el(0, -h, 0, w * 0.84, d * 0.8)] if kind in ('pelle', 'tuta') else [el(0, -h, 0, w * 1.06, d * 1.05)]
    C.anelli([el(0, 0.012, 0, 0.055, 0.03), el(0, -0.055, 0, w * 0.93, d * 0.8), el(0, -0.13, 0, w * 0.97, d), el(0, -h * 0.55, 0, w * 0.9, d * 0.92)] + fondo, N, g)
    corta = kind == 'maglietta'
    e = 0.24 if corta else (0.7 if kind == 'cappotto' else 0.62)
    for s in (-1, 1):
        q = [(s * w * 0.86, -0.05, 0, 0.045), (s * w * 1.1, -0.14, 0, 0.052)]
        q += [(s * w * 1.28, -e, 0, 0.055)] if corta else [(s * w * 1.18, -e * 0.55, 0.012, 0.044), (s * w * 1.14, -e, 0.03, 0.034)]
        tronco(C, q, N, 5, g)
    f = d * 1.06
    if kind in ('giacca', 'cappotto'):
        pezza(-0.035, 0.035, -0.22, -0.02, f, GESSO)
        for s in (-1, 1):
            a, b = sorted((s * 0.012, s * 0.075))
            pezza(a, b, -0.32, -0.05, f + 0.004, N_S, C)
        pezza(-0.006, 0.006, -h * 0.95, -0.32, f, NERO)
    elif kind == 'pelle':
        pezza(-0.006, 0.006, -h * 0.9, -0.03, f + 0.004, ZINCO)
    elif kind == 'camicia':
        pezza(-0.012, 0.012, -h, -0.05, f, N_C, C)
        pezza(0.05, 0.12, -0.27, -0.18, f, N_S, C)
    elif kind == 'tuta':
        pezza(-0.15, 0.15, -0.24, -0.205, f, GESSO)
        pezza(-0.15, 0.15, -0.18, -0.145, f, GESSO)
    else:
        pezza(-0.13, 0.13, -0.32, -0.22, f, N_C if P.r.random() < 0.5 else N_S, C)


RAILS = {
    'lunghe': (1.72, ['cappotto', 'giacca', 'vestito', 'pelle', 'cappotto', 'pantaloni', 'vestito', 'giacca', 'cappotto']),
    'corte': (1.5, ['camicia', 'maglietta', 'tuta', 'pantaloni', 'camicia', 'maglietta', 'tuta', 'camicia', 'maglietta']),
}


def stender():
    """tubi dell'acqua avvitati e saldati, lungo z 1,6 m, un piede nel cemento e uno di traverse; nove capi, sei stoffe"""
    for i, (v, (Y, kinds)) in enumerate(RAILS.items()):
        r, col = fk.root('stender-vestiti-' + v, x=i * 2.5)
        P, F = Pezzo(10 + i, 0.8), Pezzo(12 + i, 0.4)
        stoffa = [Pezzo(100 + n + i * 7, 0.45) for n in range(6)]
        rust = lambda p: misto(FERRO, RUGGINE, 0.9 if p.y < 0.5 else 0.35)
        P.giro([(0.01, 0.0, -0.8), (0, Y - 0.06, -0.79), (0, Y, -0.74), (0, Y - 0.025, 0.05), (0, Y, 0.74), (0, Y - 0.06, 0.8), (-0.015, 0, 0.79)], 0.02, rust, 6)
        for s in (-1, 1):  # i gomiti
            P.tornio(0, s * 0.785, [(0.032, Y - 0.12), (0.032, Y - 0.04)], RUGGINE, 6)
        # un piede in un secchio di cemento, l'altro su una croce di ferro
        P.tornio(0.01, -0.8 + 0.02, [(0.1, 0, (0.4, 0.42, 0.43)), (0.13, 0.2, (0.4, 0.42, 0.43)), (0.118, 0.19, T.GRIGIO), (0.02, 0.2, T.GRIGIO)], seg=9)
        P.asse(-0.24, 0.24, 0, 0.03, 0.77, 0.81, rust, n=(2, 1, 1))
        P.asse(-0.02, 0.02, 0, 0.03, 0.62, 0.82, RUGGINE)
        P.tubo((0.16, 0.02, 0.79), (0, 0.4, 0.79), 0.01, RUGGINE, 4)
        # un ripiano di fortuna sotto: una scatola di roba ancora da aprire
        T.scatola_cartone(P, F, 0.0, 0.0, 0.18 + i * 0.1, 0.26, 0.2, 0.36, 0.15 - i * 0.3, aperta=i == 0)
        rnd = random.Random(7 + i)
        z = -0.64
        for n, kind in enumerate(kinds):
            capo(stoffa[(n * 5 + i) % 6], P, kind, Y - 0.02 * math.sin(math.pi * (z + 0.8) / 1.6), z, rnd.uniform(-0.28, 0.28), rnd.uniform(0.93, 1.05))
            z += rnd.uniform(0.12, 0.185)
        cartello(P, F, ('ТУРЦИЯ', 'ПОЛЬША')[i], 'z+', (0.0, Y - 0.2, 0.84), 0.34, 0.15, 0.06, filo=(0, Y, 0.8))
        urto('stender', -0.2, 0.2, 0, Y, -0.82, 0.82, r, col)
        P.fai('stender', r, col)
        F.fai('piatto_carta', r, col, 0)
        for n, C in enumerate(stoffa):
            C.fai(f'colore_v{n}', r, col, 0.9)


# ============================================================ le scarpe
FORMA = {  # (x, sotto, alto, largo) dal tallone alla punta
    'punta': [(-0.125, 0, 0.05, 0.026), (-0.06, 0, 0.07, 0.037), (0.0, 0, 0.066, 0.036), (0.08, 0, 0.04, 0.04), (0.16, 0, 0.012, 0.008)],
    'tacchi': [(-0.11, 0.07, 0.045, 0.02), (-0.05, 0.045, 0.034, 0.026), (0.03, 0.008, 0.03, 0.034), (0.09, 0, 0.026, 0.03), (0.125, 0, 0.01, 0.008)],
    'stivale': [(-0.125, 0, 0.08, 0.03), (-0.05, 0, 0.1, 0.043), (0.02, 0, 0.07, 0.043), (0.1, 0, 0.045, 0.04), (0.145, 0, 0.02, 0.018)],
    'ginnastica': [(-0.13, 0, 0.065, 0.032), (-0.05, 0, 0.078, 0.042), (0.02, 0, 0.07, 0.044), (0.1, 0, 0.045, 0.044), (0.142, 0, 0.02, 0.022)],
}


def scarpa(C, P, kind, x, y, z, turn=0.0, f=1.0, up=N, suola=NERO, sdraiata=False):
    """una scarpa con la punta verso +x"""
    g = Matrix.Translation((x, y + (0.04 * f if sdraiata else 0), z)) @ Matrix.Rotation(turn, 4, 'Y') @ (Matrix.Rotation(1.4, 4, 'X') if sdraiata else Matrix()) @ Matrix.Scale(f, 4)
    t = {'ginnastica': 0.024, 'stivale': 0.018}.get(kind, 0.01)
    giri = []
    for q, b, h, w in FORMA[kind]:
        y0 = b + t
        giri.append([Vector((q, y0, -w)), Vector((q, y0 + h * 0.55, -w * 0.95)), Vector((q, y0 + h, -w * 0.45)), Vector((q, y0 + h, w * 0.45)), Vector((q, y0 + h * 0.55, w * 0.95)), Vector((q, y0, w))])
    C.anelli(giri, up, g)
    s = [[Vector((q * 1.03, b - 0.004, -w * 1.1)), Vector((q * 1.03, b + t, -w * 1.14)), Vector((q * 1.03, b + t, w * 1.14)), Vector((q * 1.03, b - 0.004, w * 1.1))] for q, b, h, w in FORMA[kind]]
    P.anelli(s, GESSO if kind == 'ginnastica' else suola, g)
    if kind == 'tacchi':
        P.anelli([el(-0.095, 0.08, 0, 0.02, 0.016, 4), el(-0.102, 0, 0, 0.008, 0.007, 4)], suola, g)
    elif kind == 'stivale':
        C.anelli([el(-0.065, 0.07, 0, 0.058, 0.042, 7), el(-0.07, 0.17, 0, 0.05, 0.042, 7), el(-0.06, 0.29, 0, 0.062, 0.05, 7)], up, g)
        P.anelli([el(-0.06, 0.288, 0, 0.05, 0.04, 6), el(-0.06, 0.294, 0, 0.05, 0.04, 6)], (0.12, 0.08, 0.06), g)
    if kind != 'stivale':  # il buco del piede
        b = FORMA[kind][1]
        P.facce(el(-0.065, b[1] + t + b[2] + 0.003, 0, 0.04, 0.022, 6)[::-1], [tuple(range(6))], (0.14, 0.09, 0.07), g)


def scaffale_scarpe():
    """assi da ponteggio su mattoni e una cassetta, 1,8 × 1,9 m: scarpe spaiate, scatole di cartone (uomo, donna)"""
    FILE = {'uomo': ['stivale', 'punta', 'ginnastica', 'punta'], 'donna': ['stivale', 'tacchi', 'ginnastica', 'tacchi']}
    for i, (v, file) in enumerate(FILE.items()):
        r, col = fk.root('scaffale-scarpe-' + v, x=i * 2.5)
        P, F = Pezzo(30 + i, 0.9), Pezzo(33 + i, 0.4)
        pelle = [Pezzo(130 + n + i * 5, 0.6) for n in range(5)]
        rnd = random.Random(40 + i)
        ys = (0.12, 0.56, 0.99, 1.41)
        ass = [(0.5, 0.42, 0.31), (0.44, 0.36, 0.27), (0.56, 0.47, 0.34)]
        for n, (y, kind) in enumerate(zip(ys, file)):
            cala = lambda p, y=y, n=n: p - Vector((0, 0.035 * (1 - (p.z / 0.9) ** 2) * (n % 2 + 0.4), 0))
            for a, (x0, x1) in enumerate(((0.02, 0.17), (0.18, 0.35))):
                P.asse(x0, x1, y - 0.035, y, -0.9 + rnd.uniform(0, 0.03), 0.9 - rnd.uniform(0, 0.04), ass[(n + a) % 3], n=(1, 1, 4), at=cala)
            sotto = 0 if n == 0 else ys[n - 1]
            for s in (-1, 1):  # le spalle: mattoni, un ceppo, una latta
                if n in (0, 2) or s < 0:
                    h = sotto
                    while h < y - 0.05:
                        T.mattone(P, 0.19 + rnd.uniform(-0.02, 0.02), h, s * 0.72, math.pi / 2 + rnd.uniform(-0.12, 0.12), scala((0.5, 0.27, 0.18), rnd.uniform(0.8, 1.15)))
                        h += 0.0675
                else:
                    P.asse(0.06, 0.32, sotto, y - 0.035, 0.62, 0.84, (0.4, 0.44, 0.36), storta=0.01)
            for j in range(5):
                z = -0.52 + j * 0.26 + rnd.uniform(-0.02, 0.02)
                giu = y - 0.035 * (1 - (z / 0.9) ** 2) * (n % 2 + 0.4)
                if (j + n * 2 + i) % 5 == 3:  # due scatole una sull'altra
                    for q in range(2):
                        c = [(0.62, 0.55, 0.42), (0.5, 0.2, 0.16), (0.3, 0.36, 0.42)][(j + n + q) % 3]
                        P.asse(0.06, 0.33, giu + q * 0.105, giu + 0.1 + q * 0.105, z - 0.09, z + 0.09, c, gira=(0, rnd.uniform(-0.12, 0.12), 0))
                    continue
                C = pelle[(j * 2 + n) % 5]
                spaiata = (j + n) % 4 == 2
                for s in (-1, 1):
                    if spaiata and s > 0:
                        continue
                    scarpa(C, P, kind, 0.19 + rnd.uniform(-0.02, 0.02), giu, z + s * 0.055, rnd.uniform(-0.15, 0.15), 0.95, sdraiata=(j + n * 3) % 7 == 5 and s < 0)
        # in cima, scatoloni coi pennarelli
        for z, a, s in ((-0.45, 0.1, 0.32), (0.4, -0.08, 0.42)):
            P.asse(0.04, 0.36, 1.9, 1.925, z - 0.4, z + 0.4, ass[1])
        for s in (-1, 1):
            P.asse(0.12, 0.2, 1.41, 1.9, s * 0.86 - 0.02, s * 0.86 + 0.02, ass[0])
        T.scatola_cartone(P, F, 0.2, 1.925, -0.42, 0.3, 0.3, 0.55, 0.08)
        T.scatola_cartone(P, F, 0.2, 1.925, 0.4, 0.3, 0.22, 0.45, -0.1)
        F.scritta('ОБУВЬ', 0.13, 'x+', (0.378, 2.07, -0.42), PENNARELLO, largo=0.42)
        cartello(P, F, ('МУЖ', 'ЖЕН')[i], 'x+', (0.385, 1.5, 0.55), 0.3, 0.17, 0.07)
        urto('scaffale', 0, 0.38, 0, 1.95, -0.92, 0.92, r, col)
        P.fai('scaffale', r, col)
        F.fai('piatto_carta', r, col, 0)
        for n, C in enumerate(pelle):
            C.fai(f'colore_s{n}', r, col, 0.9)


# ============================================================ i manichini
def testa(P, y, x=0.0, c=PLASTICA, giro=0.0):
    g = Matrix.Translation((x, y, 0)) @ Matrix.Rotation(giro, 4, 'Y')
    P.anelli([el(0.03, -0.12, 0, 0.03, 0.028), el(0.02, -0.08, 0, 0.066, 0.056), el(0.008, 0, 0, 0.092, 0.075), el(0, 0.07, 0, 0.084, 0.07), el(-0.004, 0.118, 0, 0.035, 0.03)], c, g)
    P.asse(0.085, 0.112, -0.035, 0.015, -0.012, 0.012, c, at=g, gira=(0, 0, 0.35))
    return g


def manichino():
    """quattro manichini di quattro negozi falliti, davanti +x: senza testa e senza un braccio, busto da sarta, con la
    faccia a pennarello, con la testa di un altro e la scopa al posto del braccio"""
    for i, v in enumerate(('completo', 'vestito', 'tuta', 'pelle')):
        r, col = fk.root('manichino-' + v, x=i * 1.4)
        P, J, B, F = Pezzo(20 + i, 0.7), Pezzo(25 + i, 0.5), Pezzo(35 + i, 0.5), Pezzo(45 + i, 0.3)
        pl = (PLASTICA, GESSO, PLASTICA_2, PLASTICA)[i]
        if v == 'vestito':
            # busto da sarta su un treppiede: niente braccia, niente testa, il pomello di legno
            P.post(0, 0, 0.12, 0.95, 0.018, LEGNO_S, seg=6)
            for a in range(3):
                t = a * 2.09 + 0.5
                P.tubo((0, 0.2, 0), (0.22 * math.cos(t), 0.0, 0.22 * math.sin(t)), 0.014, LEGNO_S, 4)
            J.anelli([el(0, 1.42, 0, 0.07, 0.12, 10), el(0.015, 1.32, 0, 0.115, 0.165, 10), el(0, 1.09, 0, 0.088, 0.122, 10), el(0, 0.9, 0, 0.14, 0.19, 10), el(0.01, 0.68, 0, 0.18, 0.235, 10), el(0.02, 0.5, 0, 0.22, 0.28, 10)], N)
            P.anelli([el(0.004, 1.115, 0, 0.096, 0.132, 10), el(0, 1.07, 0, 0.098, 0.134, 10)], ROSSO)
            P.tornio(0, 0, [(0.1, 1.41, TELA), (0.062, 1.46, TELA), (0.058, 1.54, TELA), (0.03, 1.56, LEGNO), (0.035, 1.6, LEGNO), (0.012, 1.63, LEGNO)], TELA, 8)
            for s in (-1, 1):  # le spalle tagliate: si vede la segatura
                P.anelli([el(0, 1.36, s * 0.15, 0.045, 0.03, 6), el(0, 1.33, s * 0.185, 0.04, 0.012, 6)], TELA)
            for n in range(9):
                a, y = P.r.uniform(-1.1, 1.1), P.r.uniform(0.55, 0.98)
                q = 0.14 + (0.98 - y) * 0.17
                F.macchia('x+', (q * math.cos(a) + 0.012, y, q * 1.28 * math.sin(a)), 0.035, 0.035, (0.82, 0.72, 0.5) if n % 2 else (0.75, 0.25, 0.2), 6)
            cartello(P, F, 'НОВОЕ', 'x+', (0.155, 1.24, 0.02), 0.2, 0.1, -0.1, filo=(0.05, 1.42, 0.05))
        else:
            P.asse(-0.2, 0.2, 0, 0.03, -0.2, 0.2, T.GRIGIO if v == 'pelle' else LEGNO_C, storta=0.012)
            P.tubo((-0.1, 0.03, 0.02), (-0.06, 0.75, 0.02), 0.013, FERRO, 5)
            y0 = 0.05
            for s in (-1, 1):
                fx = 0.09 if s < 0 else -0.03
                wide = 1.2 if v == 'tuta' else 1.08
                tronco(B, [(0, y0 + 0.88, s * 0.085, 0.1 * wide), (fx * 0.6, y0 + 0.5, s * 0.1, 0.07 * wide), (fx - 0.03, y0 + 0.08, s * 0.105, 0.066)], N, 7)
                if v == 'pelle' and s > 0:  # un piede scalzo
                    P.palla(fx + 0.03, 0.06, s * 0.105, 0.09, 0.035, 0.04, pl, 6, 4)
                else:
                    scarpa(P, P, 'ginnastica' if v == 'tuta' else 'punta', fx + 0.02, 0.03, s * 0.105, s * 0.15, 1.05, up=(0.5, 0.52, 0.55) if v == 'tuta' else (0.16, 0.1, 0.07))
            w = 0.215
            low = 0.84 if v == 'completo' else 0.97
            giri = [el(0, 1.51, 0, 0.06, 0.09), el(0, 1.45, 0, 0.105, w * 0.95), el(0.012, 1.34, 0, 0.128, w), el(0, 1.13, 0, 0.115, w * 0.85)]
            J.anelli(giri + ([el(0, low, 0, 0.145, w * 0.98)] if v == 'completo' else [el(0, 1.05, 0, 0.138, w * 0.96), el(0, low, 0, 0.112, w * 0.8)]), N)
            B.palla(0, 0.95, 0, 0.115, 0.09, 0.165, N, 8, 4)
            sh, sw = 1.43, 0.215
            for s in (-1, 1):
                if v == 'completo' and s < 0:  # il braccio manca: la manica vuota appuntata in tasca, il moncone di ferro
                    J.anelli([el(0, sh + 0.02, s * sw * 0.9, 0.05, 0.05, 6), el(0.0, sh - 0.2, s * (sw + 0.06), 0.05, 0.022, 6), el(0.05, sh - 0.42, s * (sw + 0.01), 0.045, 0.012, 6)], N)
                    continue
                if v == 'pelle' and s > 0:  # la scopa al posto del braccio, col guanto
                    J.anelli([el(0, sh + 0.02, s * sw * 0.9, 0.05, 0.05, 6), el(0.01, sh - 0.16, s * (sw + 0.05), 0.055, 0.05, 6)], N)
                    P.tubo((0, sh - 0.05, s * (sw + 0.02)), (0.12, sh - 0.6, s * (sw + 0.07)), 0.013, LEGNO_C, 5)
                    P.palla(0.125, sh - 0.63, s * (sw + 0.07), 0.035, 0.07, 0.025, (0.42, 0.2, 0.14), 6, 4)
                    continue
                pts = [(0, sh + 0.03, s * sw * 0.9, 0.04), (0, sh - 0.03, s * (sw + 0.01), 0.056)]
                pts += [(-0.05, sh - 0.29, s * (sw + 0.13), 0.047), (0.06, sh - 0.43, s * (sw + 0.0), 0.034)] if s < 0 else [(0, sh - 0.3, s * (sw + 0.065), 0.046), (0.05, sh - 0.55, s * (sw + 0.058), 0.034)]
                tronco(J, pts, N, 6)
                h = pts[-1]
                P.palla(h[0] + 0.01, h[1] - 0.05, h[2], 0.028, 0.06, 0.02, pl, 6, 4)
            if v == 'completo':
                P.facce([(0.134, 1.25, 0.012), (0.122, 1.5, 0.05), (0.122, 1.5, -0.05), (0.134, 1.25, -0.012)], [(0, 1, 2, 3)], GESSO)
                P.asse(0.126, 0.14, 1.2, 1.47, -0.018, 0.018, ROSSO)
                for y in (1.05, 1.15):
                    P.palla(0.138, y, 0, 0.012, 0.014, 0.014, NERO, 5, 3)
                P.post(0, 0, 1.5, 1.6, 0.045, pl, seg=7)
                # niente testa: il colbacco sta direttamente sul collo
                P.anelli([el(0, 1.58, 0, 0.115, 0.105), el(0, 1.64, 0, 0.14, 0.13), el(0, 1.75, 0, 0.13, 0.12), el(0, 1.79, 0, 0.07, 0.065)], (0.24, 0.17, 0.12))
                cartello(P, F, 'СКИДКА', 'x+', (0.17, 0.98, -0.02), 0.26, 0.11, 0.08, filo=(0.13, 1.2, 0))
            else:
                P.asse(0.132, 0.142, 1.0, 1.48, -0.006, 0.006, ZINCO)
                P.post(0.004, 0, 1.48, 1.6, 0.045, pl, seg=7)
                if v == 'tuta':
                    for y in (1.3, 1.24):
                        P.anelli([el(0.006, y, 0, 0.131, w + 0.003), el(0.005, y - 0.03, 0, 0.13, w)], GESSO)
                    g = testa(P, 1.72, 0, PLASTICA_2, 0.12)
                    # la faccia rifatta a pennarello: occhi, sopracciglia, baffi, un sorriso
                    for s in (-1, 1):
                        F.facce([g @ Vector((0.098, y, z + s * 0.03)) for y, z in ((0.005, -0.012), (0.005, 0.012), (0.027, 0.012), (0.027, -0.012))], [(3, 2, 1, 0)], NERO)
                        F.facce([g @ Vector((0.1, y + s * 0.004, z + s * 0.032)) for y, z in ((0.04, -0.02), (0.04, 0.02), (0.052, 0.02), (0.052, -0.02))], [(3, 2, 1, 0)], NERO)
                    F.facce([g @ Vector((0.1, y, z)) for y, z in ((-0.055, -0.04), (-0.055, 0.04), (-0.038, 0.02), (-0.038, -0.02))], [(3, 2, 1, 0)], NERO)
                    P.anelli([[g @ (q + Vector((0, 0.0, 0))) for q in el(0.004, 0.052, 0, 0.094, 0.079)], [g @ q for q in el(0.004, 0.072, 0, 0.092, 0.077)]], SCOTCH)  # il cranio tenuto dal nastro
                else:
                    testa(P, 1.73, 0.01, (0.42, 0.29, 0.21), -0.35)  # la testa è di un altro
                    P.post(0.006, 0, 1.575, 1.6, 0.056, SCOTCH, seg=7)
                    P.anelli([el(0.0, 1.785, 0, 0.1, 0.088), el(0.0, 1.83, 0, 0.115, 0.1), el(-0.01, 1.862, 0, 0.06, 0.055)], (0.27, 0.25, 0.23))
                    P.asse(0.07, 0.16, 1.785, 1.8, -0.06, 0.06, (0.22, 0.2, 0.18), gira=(0, 0, -0.2))
        P.fai('manichino', r, col)
        F.fai('piatto_disegni', r, col, 0)
        J.fai('colore_giacca', r, col, 0.9)
        if v != 'vestito':
            B.fai('colore_pantaloni', r, col, 0.9)


# ============================================================ vetrata, specchio, bancone
def vetrata():
    """telaio di ferro ad angolo con la grata a raggiera, 4,4 × 2,2 m; `crepa`: un vetro rotto tenuto dal nastro, `toppa`:
    un vetro che non c'è più, al suo posto compensato e cartone. Il vetro non si disegna (cotto nella città è nero e
    coprirebbe i manichini): si vedono la crepa, lo sporco negli angoli e il collisore lo chiude"""
    W, H = 4.4, 2.2
    for i, v in enumerate(('crepa', 'toppa')):
        r, col = fk.root('vetrata-vestiti-' + v, x=i * 1.5)
        P = Pezzo(3 + i, 0.9)
        tinta = lambda p: misto((0.33, 0.25, 0.18), RUGGINE, max(0, math.sin(p.z * 5 + p.y * 9)) * 0.9)
        for s in (-1, 1):
            P.asse(-0.13, 0.08, 0, H, s * W / 2 - 0.05, s * W / 2 + 0.07, tinta, n=(1, 4, 1))
        for y in (0, H - 0.09):
            P.asse(-0.13, 0.08, y, y + 0.09, -W / 2, W / 2, tinta, n=(1, 1, 8))
        P.asse(0.04, 0.18, -0.07, 0.0, -W / 2 - 0.06, W / 2 + 0.04, (0.48, 0.46, 0.42), n=(1, 1, 6))
        th = W / 3
        for z in (-W / 6, W / 6):
            P.asse(-0.05, 0.05, 0.05, H - 0.05, z - 0.035, z + 0.035, tinta, n=(1, 4, 1))
        P.asse(-0.03, 0.04, H - 0.55, H - 0.5, -W / 2, W / 2, tinta, n=(1, 1, 8))
        rotto = 1 if v == 'crepa' else 0
        for p in range(3):
            z0 = -W / 2 + p * th + 0.05
            z1 = z0 + th - 0.1
            if v == 'toppa' and p == 2:
                P.asse(0.0, 0.03, 0.05, 1.5, z0 - 0.02, z1 + 0.02, (0.56, 0.44, 0.29), n=(1, 3, 3), gira=(0.015, 0, 0))
                P.asse(0.03, 0.045, 1.1, H - 0.1, z0 + 0.05, z1 - 0.1, CARTONE, n=(1, 1, 2), gira=(-0.04, 0, 0))
                for y in (0.15, 0.8, 1.4):
                    for z in (z0 + 0.05, z1 - 0.05):
                        P.asse(0.03, 0.045, y - 0.02, y + 0.02, z - 0.02, z + 0.02, RUGGINE)
                continue
            # la grata: tondini a raggiera da un angolo, come si faceva ovunque
            s = -1 if p == 2 else 1
            cz = z0 if s > 0 else z1
            for a in (0.18, 0.5, 0.82, 1.14, 1.42):
                L = min((th - 0.1) / max(0.05, math.cos(a)), 1.58 / math.sin(a))
                P.tubo((0.1, 0.06, cz), (0.1, 0.06 + L * math.sin(a), cz + s * L * math.cos(a)), 0.012, RUGGINE, 3)
            for q in (0.42, 0.95):
                P.giro([(0.1, 0.06 + q * math.sin(a), cz + s * q * math.cos(a)) for a in (0.02, 0.4, 0.78, 1.16, 1.55)], 0.012, RUGGINE, 3)
        # lo sporco agli angoli dei vetri, a strisce opache sottili
        for p in range(2 if v == 'toppa' else 3):
            z0 = -W / 2 + p * th + 0.05
            P.asse(-0.004, 0.004, 0.05, 0.16, z0, z0 + th - 0.1, (0.4, 0.38, 0.33), n=(1, 1, 3))
        if v == 'crepa':
            # la crepa: raggi chiari da un colpo in basso, e il nastro marrone messo a croce
            z, y = -W / 2 + rotto * th + 0.95, 0.75
            fine = [(-0.88, 0.5), (-0.5, 0.85), (0.1, 0.72), (0.42, 0.35), (0.38, -0.4), (-0.35, -0.6), (-0.85, -0.3)]
            for dz, dy in fine:
                m = Vector((0.0, y + dy * 0.5 + P.r.uniform(-0.06, 0.06), z + dz * 0.5))
                P.giro([(0, y, z), m, (0, y + dy, z + dz)], 0.007, (0.8, 0.84, 0.84), 3)
            for (a, b, c, d) in ((-0.75, 0.42, 0.35, -0.38), (-0.6, -0.42, 0.3, 0.45), (-0.28, 0.72, -0.18, -0.6)):
                A, B2 = Vector((0.008, y + b, z + a)), Vector((0.008, y + d, z + c))
                P.nastro('x+', A, B2, 0.075, SCOTCH)
                P.nastro('x-', A - Vector((0.016, 0, 0)), B2 - Vector((0.016, 0, 0)), 0.075, SCOTCH)
        F = Pezzo(8 + i, 0.3)
        # scritte dipinte sul vetro alto e un foglio attaccato
        F.scritta(('ОДЕЖДА', 'ОБУВЬ')[i], 0.26, 'x+', (0.02, H - 0.3, 0.75 if i == 0 else -0.7), (0.82, 0.8, 0.72))
        cartello(P, F, ('ИЗ ТУРЦИИ', 'ДЁШЕВО')[i], 'x+', (0.02, 1.4, 1.45 if i == 0 else 0.0), 0.75, 0.28, -0.05)
        if v == 'toppa':
            F.scritta('ОТКРЫТО', 0.17, 'x+', (0.06, 1.75, W / 2 - 0.8), PENNARELLO)
        urto('vetro', -0.05, 0.05, 0, H, -W / 2, W / 2, r, col)
        P.fai('telaio', r, col)
        F.fai('piatto_scritte', r, col, 0)


def specchio():
    """la specchiera di un armadio sfasciato: cornice di listelli diversi, vetro macchiato e crepato, su due mattoni"""
    r, col = fk.root('specchio-negozio')
    P, F = Pezzo(40, 0.8), Pezzo(41, 0)
    g = giro_xyz((0.012, 0, 0.055), (0, 0, 0))
    for s in (-1, 1):
        T.mattone(P, 0.16, 0, s * 0.3, s * 0.15)
    vetro = lambda p: misto((0.34, 0.4, 0.4), (0.6, 0.65, 0.63), (p.y - 0.2) / 1.7)
    P.asse(0.13, 0.15, 0.09, 2.0, -0.42, 0.42, vetro, n=(1, 5, 2), at=g, lercio=0.5)
    P.asse(0.1, 0.13, 0.07, 2.02, -0.45, 0.45, (0.4, 0.33, 0.24), at=g)
    for z0, z1, y0, y1, c in ((-0.48, -0.4, 0.07, 2.04, LEGNO_S), (0.4, 0.47, 0.07, 1.98, LEGNO_C), (-0.46, 0.46, 0.07, 0.15, LEGNO_S), (-0.5, 0.48, 1.97, 2.05, LEGNO)):
        P.asse(0.13, 0.18, y0, y1, z0, z1, c, at=g, storta=0.008, n=(1, 2 if y1 - y0 > 1 else 1, 1))
    q = lambda x, y, z: g @ Vector((x, y, z))
    for z, y, a, b in ((-0.3, 0.3, 0.12, 0.2), (0.33, 0.42, 0.08, 0.26), (0.28, 1.86, 0.13, 0.09), (-0.34, 1.7, 0.06, 0.2), (0.05, 0.22, 0.16, 0.06)):
        F.macchia('x+', q(0.153, y, z), a, b, (0.2, 0.2, 0.17), 8, 0.4)
    for a, b in (((1.95, -0.05), (1.62, 0.12)), ((1.62, 0.12), (1.4, 0.4)), ((1.62, 0.12), (1.5, -0.08)), ((1.5, -0.08), (1.18, -0.02))):
        F.nastro('x+', q(0.156, *a), q(0.156, *b), 0.014, (0.86, 0.9, 0.9))
    F.nastro('x+', q(0.159, 1.78, 0.02), q(0.159, 1.45, 0.24), 0.06, SCOTCH)
    F.nastro('x+', q(0.159, 0.75, -0.15), q(0.159, 1.35, 0.1), 0.03, (0.78, 0.83, 0.82))
    urto('specchio', 0, 0.26, 0, 2.1, -0.5, 0.5, r, col)
    P.fai('cornice', r, col)
    F.fai('piatto_specchio', r, col, 0)


def maglia(C, x, y, z, w=0.17, d=0.14, turn=0.0, h=0.05):
    """una maglia piegata alla bell'e meglio"""
    C.cuscino(x, y + h / 2, z, d * 2, h * 1.25, w * 2, N, n=(2, 1, 2), tondo=0.25, gira=(0, turn, 0))


def banco():
    """due banchi di scuola alzati sui mattoni con un'asse sopra e la tela cerata; lungo z 2,4 m, dietro (−x) il commesso"""
    r, col = fk.root('banco-vestiti')
    P, F = Pezzo(50, 0.8), Pezzo(51, 0.4)
    stoffa = [Pezzo(150 + n, 0.4) for n in range(4)]
    VERDE = (0.27, 0.4, 0.36)
    for b, (z0, z1) in enumerate(((-1.18, -0.05), (0.03, 1.17))):
        c = VERDE if b == 0 else (0.3, 0.36, 0.5)
        ferro = lambda p, c=c: misto(c, RUGGINE, max(0, 0.5 - p.y))
        for z in (z0 + 0.07, z1 - 0.07):  # i due telai di tubo
            P.giro([(-0.26, 0.14, z), (-0.25, 0.84, z), (0.24, 0.84, z), (0.26, 0.14, z)], 0.017, ferro, 5)
            P.tubo((-0.26, 0.2, z), (0.26, 0.2, z), 0.015, ferro, 4)
            for x in (-0.25, 0.25):
                for h in (0, 0.068):
                    T.mattone(P, x, h, z, 0.1 * (1 if x > 0 else -1) + h)
        P.asse(-0.24, 0.22, 0.62, 0.64, z0 + 0.08, z1 - 0.08, LEGNO_C)
        P.asse(-0.3, 0.3, 0.85, 0.885, z0, z1, LEGNO_C, storta=0.01)
    P.asse(-0.3, 0.33, 0.9, 0.945, -1.22, 1.2, LEGNO, n=(1, 1, 4), storta=0.008)
    # davanti: il fianco di una cassa di compensato coi timbri e la scritta a mano
    P.asse(0.27, 0.29, 0.2, 0.88, -1.14, 0.2, (0.6, 0.48, 0.32), n=(1, 2, 3), gira=(0.012, 0, 0))
    P.asse(0.27, 0.285, 0.26, 0.86, 0.24, 1.12, (0.5, 0.42, 0.3), n=(1, 2, 2), gira=(-0.02, 0, 0))
    F.scritta('ОДЕЖДА', 0.2, 'x+', (0.3, 0.66, -0.47), PENNARELLO, largo=1.1)
    F.scritta('ТУРЦИЯ·ПОЛЬША', 0.1, 'x+', (0.3, 0.42, -0.47), ROSSO)
    F.macchia('x+', (0.298, 0.35, 0.75), 0.2, 0.09, (0.32, 0.25, 0.17), 8)
    F.scritta('НЕ КАНТОВАТЬ', 0.06, 'x+', (0.297, 0.72, 0.68), (0.2, 0.2, 0.28))
    # la tela cerata a quadri, che pende storta davanti
    def cerata(v, u):
        z = -0.42 + v * 1.0
        x = -0.32 + u * 0.92
        if x > 0.345:
            return Vector((0.35 + 0.012 * math.sin(z * 14), 0.955 - (x - 0.345) * (1 + 0.25 * math.sin(z * 5)), z))
        return Vector((x, 0.952, z))
    P.telo(cerata, 8, 8, lambda u, v: ((0.5, 0.17, 0.14), (0.74, 0.7, 0.6))[(int(u * 8) + int(v * 8)) % 2], quadri=True)
    # il pallottoliere (gli счёты): la cassa del negozio
    m = Matrix.Translation((0.0, 0.96, 0.26)) @ Matrix.Rotation(0.18, 4, 'Y')
    for x in (-0.13, 0.13):
        P.asse(x - 0.01, x + 0.01, 0, 0.03, -0.1, 0.1, LEGNO_S, at=m)
    for z in (-0.1, 0.1):
        P.asse(-0.14, 0.14, 0, 0.03, z - 0.01, z + 0.01, LEGNO_S, at=m)
    for q in range(6):
        x = -0.105 + q * 0.042
        k = P.r.uniform(-0.03, 0.03)
        P.tubo(m @ Vector((x, 0.02, -0.07 + k)), m @ Vector((x, 0.02, 0.03 + k)), 0.014, (0.55, 0.32, 0.14) if q % 3 else NERO, 5)
    # il quaderno dei debiti, la scatola di latta dei soldi, il bicchiere del tè, la lampada piegata
    P.asse(-0.28, -0.08, 0.947, 0.96, 0.02, 0.17, (0.3, 0.42, 0.34), gira=(0, -0.2, 0))
    P.asse(-0.27, -0.09, 0.96, 0.964, 0.03, 0.16, CARTA, gira=(0, -0.2, 0))
    P.asse(-0.27, -0.03, 0.945, 1.05, 0.6, 0.86, (0.5, 0.2, 0.15), storta=0.012)
    P.asse(-0.24, -0.06, 1.05, 1.056, 0.64, 0.82, NERO)
    P.tornio(0.06, 0.52, [(0.034, 0.947, (0.42, 0.2, 0.08)), (0.038, 1.02, (0.42, 0.2, 0.08)), (0.04, 1.045, (0.62, 0.6, 0.55))], seg=7)
    P.tornio(-0.15, 1.05, [(0.08, 0.945, (0.3, 0.33, 0.35)), (0.07, 0.965, (0.3, 0.33, 0.35)), (0.012, 0.975, FERRO)], seg=8)
    P.giro([(-0.15, 0.97, 1.05), (-0.22, 1.2, 1.02), (-0.08, 1.38, 0.96)], 0.01, FERRO, 4)
    P.tornio(0, 0, [(0.075, -0.09), (0.03, 0.02), (0.02, 0.05)], (0.3, 0.33, 0.35), 8, at=Matrix.Translation((-0.06, 1.34, 0.95)) @ Matrix.Rotation(0.5, 4, 'Z'))
    # le buste di plastica, e il prezzo
    P.cuscino(0.12, 0.985, 0.86, 0.26, 0.07, 0.3, (0.62, 0.64, 0.66), n=(2, 1, 2), tondo=0.3, gira=(0, 0.3, 0))
    T.borsone(P, F, 0.0, 0.0, 0.6, 0.36, 0.42, 0.72, 0.05)
    rnd = random.Random(9)
    for n, z in enumerate((-0.98, -0.6)):
        for j in range(4 - n):
            maglia(stoffa[(j + n * 2) % 4], 0.0 + rnd.uniform(-0.02, 0.02), 0.946 + j * 0.052, z, turn=rnd.uniform(-0.15, 0.15))
    cartello(P, F, 'В ДОЛГ|НЕ ДАЁМ', 'x+', (0.335, 0.62, 0.68), 0.5, 0.24, 0.05, alta=0.075)
    urto('banco', -0.34, 0.34, 0, 0.99, -1.22, 1.22, r, col)
    P.fai('banco', r, col)
    F.fai('piatto_scritte', r, col, 0)
    for n, C in enumerate(stoffa):
        C.fai(f'colore_m{n}', r, col, 0.9)


ASSETS = {'vetrata-vestiti': vetrata, 'stender-vestiti': stender, 'manichino': manichino, 'scaffale-scarpe': scaffale_scarpe,
          'specchio-negozio': specchio, 'banco-vestiti': banco}
