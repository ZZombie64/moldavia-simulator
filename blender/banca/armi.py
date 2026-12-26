# Le armi 9mm del colpo e i loro accessori (docs/colpo-banca.md): la pistola col carrello fresato per il punto rosso, la
# mitraglietta con la slitta, e quello che si avvita in bocca (silenziatore, freni di bocca). I mirini sono in mirini.py.
# Coordinate del gioco: x, y su, z; canna verso −z, origine all'impugnatura. Pezzi che si muovono: `pezzo_<nome>`.
# `punto_filetto` è dove si avvita l'accessorio (la sua origine), `punto_bocca` da dove esce la fiammata.
#   blender -b --factory-startup --python blender/banca/armi.py -- [id ...] [--foto cartella]
import builtins, math, os, sys

QUI = os.path.dirname(os.path.abspath(__file__))
BASE = os.path.dirname(QUI)
sys.dont_write_bytecode = True
for d in sorted(os.listdir(BASE)):
    if os.path.isdir(os.path.join(BASE, d)):
        sys.path.append(os.path.join(BASE, d))
import bpy  # noqa: E402
from mathutils import Vector  # noqa: E402
import fredkit as fk  # noqa: E402

builtins.fk = fk
builtins.fk_new = fk.new_file
from arsenale import G, gempty, tagged  # noqa: E402
from strutture import loft  # noqa: E402

KW = dict(dirt=False, mottle=0.05)
BLACK = (0.045, 0.045, 0.05)
DARK = (0.14, 0.15, 0.17)
MID = (0.23, 0.24, 0.27)
WORN = (0.42, 0.44, 0.47)  # gli spigoli dove la brunitura se n'è andata
STEEL = (0.62, 0.64, 0.66)
BRASS = (0.8, 0.6, 0.24)
COPPER = (0.72, 0.42, 0.26)
BAKELITE = (0.36, 0.14, 0.08)
BAKELITE_D = (0.23, 0.09, 0.05)
DOT = (0.93, 0.92, 0.86)


def ott(w, y0, y1, b, bs=None):
    """sezione x-y larga 2w con gli angoli smussati: b in alto, bs in basso"""
    s = b if bs is None else bs
    return [(-w + s, y0), (w - s, y0), (w, y0 + s), (w, y1 - b), (w - b, y1), (-w + b, y1), (-w, y1 - b), (-w, y0 + s)]


def canale(P, sez, zs, c):
    """la stessa sezione x-y lungo z"""
    loft(P, [[(x, y, z) for x, y in sez] for z in zs], c, **KW)


def fianco(P, zy, x0, x1, c, b=0.0):
    """una sagoma vista di lato (z, y), spessa da x0 a x1, con gli spigoli smussati di b"""
    cz = sum(p[0] for p in zy) / len(zy)
    cy = sum(p[1] for p in zy) / len(zy)

    def dentro(z, y):
        d = math.hypot(z - cz, y - cy) or 1
        return z - (z - cz) / d * b, y - (y - cy) / d * b
    giri = [(x0, True), (x0 + b, False), (x1 - b, False), (x1, True)] if b else [(x0, False), (x1, False)]
    loft(P, [[(x, *reversed(dentro(z, y) if i else (z, y))) for z, y in zy] for x, i in giri], c, **KW)


def nastro(P, pts, w, t, c):
    """una striscia di lamiera piegata lungo i punti (z, y), larga 2w e spessa t (il ponticello)"""
    n = len(pts)
    giri = []
    for i, (z, y) in enumerate(pts):
        a, b = pts[max(0, i - 1)], pts[min(n - 1, i + 1)]
        d = math.hypot(b[0] - a[0], b[1] - a[1])
        nz, ny = -(b[1] - a[1]) / d * t / 2, (b[0] - a[0]) / d * t / 2
        giri.append([(-w, y + ny, z + nz), (w, y + ny, z + nz), (w, y - ny, z - nz), (-w, y - ny, z - nz)])
    loft(P, giri, c, **KW)


def filetto(g, y, z0, z1, r):
    """la filettatura in cima alla canna"""
    g.tube((0, y, z0), (0, y, z1), r, WORN, seg=12)
    n = int(abs(z1 - z0) / 0.003)
    for i in range(1, n):
        z = z0 + (z1 - z0) * i / n
        g.tube((0, y, z), (0, y, z - 0.0013), r + 0.0008, MID, seg=12)
    g.tube((0, y, z1), (0, y, z1 - 0.0005), r * 0.62, BLACK, seg=10)


def colpo(g, y, z):
    """la prima cartuccia, in cima al caricatore"""
    g.tube((0, y, z + 0.011), (0, y + 0.001, z - 0.007), 0.0046, BRASS, seg=8)
    g.tube((0, y + 0.001, z - 0.007), (0, y + 0.0014, z - 0.015), 0.0044, COPPER, seg=8, r1=0.0016)


# ============================================================ la pistola
def pistola9():
    r, col = fk.root('pistola9')
    P = fk.Part(200)
    g = G(P, small=True)
    # il telaio, con la guida per la torcia sotto la canna
    canale(P, ott(0.0118, 0.037, 0.0548, 0.0005, 0.003), (0.012, -0.146), DARK)
    canale(P, ott(0.0088, 0.0305, 0.038, 0.0, 0.002), (-0.079, -0.142), DARK)
    for i in range(5):
        g.box(-0.0105, 0.0105, 0.0312, 0.0352, -0.092 - i * 0.0105, -0.0855 - i * 0.0105, MID)
    nastro(P, [(-0.079, 0.034), (-0.0775, 0.014), (-0.071, 0.0065), (-0.05, 0.004), (-0.03, 0.006), (-0.0195, 0.013), (-0.0165, 0.022)], 0.0055, 0.0045, DARK)
    # l'impugnatura: dorso curvo, guancette di bachelite a coste
    fianco(P, [(-0.022, 0.038), (0.013, 0.038), (0.0265, 0.0415), (0.0275, 0.0375), (0.0185, 0.029), (0.0185, 0.012), (0.0285, -0.018), (0.0415, -0.056), (0.0385, -0.0615), (0.0065, -0.0615), (-0.0005, -0.05), (-0.0095, -0.018), (-0.0165, 0.014)], -0.0115, 0.0115, DARK, 0.0035)
    guancia = [(-0.0115, 0.026), (0.0125, 0.026), (0.0145, 0.01), (0.0235, -0.017), (0.0345, -0.052), (0.0105, -0.052), (-0.0045, -0.016)]
    for x in (-1, 1):
        fianco(P, guancia, *sorted((x * 0.011, x * 0.0152)), BAKELITE, 0.0018)
        for i in range(7):
            y = 0.006 - i * 0.0082
            zc = 0.0035 + (0.006 - y) * 0.34
            g.cbox(x * 0.0153, y, zc, 0.0014, 0.0036, 0.0205, BAKELITE_D, rot=(-0.3, 0, 0))
        g.tube((x * 0.0148, 0.0165, 0.0015), (x * 0.0166, 0.0165, 0.0015), 0.0048, WORN, seg=10)  # la vite
        g.cbox(x * 0.0128, 0.0475, -0.018, 0.0028, 0.0052, 0.027, MID)  # la leva del carrello
        g.cbox(x * 0.0135, 0.0505, -0.0075, 0.0035, 0.0035, 0.007, WORN)
        g.cbox(x * 0.013, 0.0478, 0.0065, 0.003, 0.006, 0.0125, MID, rot=(0.25, 0, 0))  # la sicura
        g.tube((x * 0.0112, 0.043, -0.0465), (x * 0.0126, 0.043, -0.0465), 0.0026, WORN, seg=8)
    g.tube((-0.0115, 0.0265, -0.0175), (-0.0155, 0.0265, -0.0175), 0.0042, WORN, seg=10)  # il bottone del caricatore
    # la canna, ferma mentre il carrello arretra: camera lucida dietro la finestra, filetto in bocca
    g.box(-0.0085, 0.0098, 0.0595, 0.0795, -0.0885, -0.0555, STEEL)
    g.tube((0, 0.067, -0.08), (0, 0.067, -0.157), 0.0074, WORN, seg=14)
    filetto(g, 0.067, -0.157, -0.174, 0.0066)
    g.tube((0, 0.0572, -0.1), (0, 0.0572, -0.1545), 0.0028, STEEL, seg=8)
    P.make('telaio', r, col)

    C = fk.Part(201)
    c = G(C, small=True)
    w, y0, y1 = 0.0128, 0.0555, 0.0838
    canale(C, ott(w, y0, y1, 0.0042, 0.0006), (0.0165, 0.0015), MID)
    canale(C, ott(w, y0, 0.08, 0.0012, 0.0006), (0.0015, -0.0455), MID)  # la sede fresata del punto rosso
    canale(C, ott(w, y0, y1, 0.0042, 0.0006), (-0.0455, -0.056), MID)
    # attorno alla finestra: la sponda sinistra e quella bassa a destra
    canale(C, [(-w, y0), (-0.009, y0), (-0.009, y1), (-w + 0.0042, y1), (-w, y1 - 0.0042)], (-0.056, -0.088), MID)
    canale(C, [(0.0102, y0), (w, y0), (w, 0.0655), (0.0102, 0.0655)], (-0.056, -0.088), MID)
    # davanti è cavo, si vede la canna; il muso è smussato
    canale(C, ott(w, y0 + 0.0052, y1, 0.0042, 0.0004), (-0.088, -0.146), MID)
    for x in (-1, 1):
        c.box(*sorted((x * 0.0062, x * w)), y0, y0 + 0.0052, -0.146, -0.088, MID)
    loft(C, [[(x, y, -0.146) for x, y in ott(w, y0 + 0.0052, y1, 0.0042, 0.0004)], [(x * 0.86, 0.0705 + (y - 0.0705) * 0.86, -0.1555) for x, y in ott(w, y0 + 0.0052, y1, 0.0042, 0.0004)]], WORN, **KW)
    c.box(-0.0038, 0.0038, 0.0797, 0.0803, -0.043, -0.001, BLACK)  # il fondo della sede e le due viti
    for z in (-0.036, -0.008):
        for x in (-0.0078, 0.0078):
            c.tube((x, 0.0798, z), (x, 0.0806, z), 0.0019, WORN, seg=8)
    for x in (-1, 1):
        for i in range(7):  # le zigrinature per tirarlo
            c.cbox(x * 0.0129, 0.069, 0.012 - i * 0.0042, 0.0014, 0.0215, 0.0018, BLACK, rot=(0.16, 0, 0))
        for i in range(5):
            c.cbox(x * 0.0129, 0.0715, -0.117 - i * 0.0042, 0.0014, 0.0165, 0.0018, BLACK, rot=(0.16, 0, 0))
        c.box(*sorted((x * 0.0126, x * 0.0131)), 0.0785, 0.0797, -0.144, -0.09, WORN)
    c.box(0.0118, 0.0136, 0.069, 0.073, -0.056, -0.042, WORN)  # l'estrattore
    # tacca e mirino alti, coi punti bianchi: si vedono sotto la lente
    c.cbox(0, 0.0869, -0.1395, 0.0034, 0.0078, 0.0075, BLACK)
    c.cbox(0, 0.0888, -0.1355, 0.0022, 0.0022, 0.0006, DOT)
    c.box(-0.0085, 0.0085, 0.0832, 0.0855, 0.0035, 0.0125, BLACK)
    for x in (-1, 1):
        c.box(*sorted((x * 0.0024, x * 0.0082)), 0.085, 0.0903, 0.0045, 0.012, BLACK)
        c.cbox(x * 0.0052, 0.088, 0.0122, 0.002, 0.002, 0.0006, DOT)
    c.cbox(0, 0.066, 0.0172, 0.0068, 0.013, 0.003, BLACK)
    c.cbox(0, 0.0655, 0.0205, 0.0055, 0.0125, 0.0065, WORN, rot=(-0.45, 0, 0))  # il cane
    tagged(C, 'carrello', (0, 0.067, 0), r, col)

    M = fk.Part(202)
    m = G(M, small=True)
    corpo = [(-0.0145, 0.029), (0.0105, 0.031), (0.0375, -0.06), (0.0085, -0.06)]
    fianco(M, corpo, -0.0082, 0.0082, WORN, 0.001)
    for x in (-1, 1):
        for i in range(4):  # i fori da cui si contano i colpi
            y = 0.008 - i * 0.015
            m.tube((x * 0.0078, y, 0.0085 + (0.008 - y) * 0.3), (x * 0.0086, y, 0.0085 + (0.008 - y) * 0.3), 0.002, BRASS, seg=6)
    fianco(M, [(0.004, -0.0605), (0.0415, -0.0605), (0.0445, -0.0725), (0.0065, -0.0735)], -0.0132, 0.0132, BLACK, 0.002)
    for i in range(3):
        m.cbox(0, -0.0645 - i * 0.0032, 0.0245, 0.0272, 0.001, 0.034, MID)
    colpo(m, 0.0335, -0.002)
    tagged(M, 'caricatore', (0, 0, 0.01), r, col)

    T = fk.Part(203)
    nastro(T, [(-0.034, 0.036), (-0.0375, 0.026), (-0.037, 0.017), (-0.0405, 0.0105)], 0.0034, 0.0046, WORN)
    tagged(T, 'grilletto', (0, 0.034, -0.036), r, col)
    gempty('punto_filetto', (0, 0.067, -0.157), r, col)
    gempty('punto_bocca', (0, 0.067, -0.175), r, col)
    gempty('punto_finestra', (0.014, 0.075, -0.072), r, col)


# ============================================================ la mitraglietta
def mitraglietta9():
    r, col = fk.root('mitraglietta9')
    P = fk.Part(220)
    g = G(P, small=True)
    # il castello, e sopra la slitta per i mirini: denti larghi, che il filtro non se li mangi
    canale(P, ott(0.0192, 0.049, 0.0925, 0.007, 0.002), (0.088, -0.092), DARK)
    canale(P, ott(0.0205, 0.052, 0.0905, 0.007, 0.004), (0.094, 0.082), BLACK)
    canale(P, ott(0.0115, 0.0915, 0.0965, 0.0), (0.078, -0.212), DARK)
    for i in range(20):
        z = 0.0755 - i * 0.0148
        g.box(-0.0145, 0.0145, 0.0958, 0.1003, z - 0.0088, z, MID)
    g.box(0.0187, 0.0197, 0.064, 0.086, -0.082, -0.03, BLACK)  # la finestra dei bossoli
    g.box(-0.0199, -0.0189, 0.0805, 0.0855, -0.088, 0.004, BLACK)  # la feritoia della leva
    for x in (-1, 1):
        g.box(*sorted((x * 0.0187, x * 0.0199)), 0.0535, 0.0575, -0.085, 0.08, MID)
        for z in (0.068, 0.02):
            g.tube((x * 0.0185, 0.061, z), (x * 0.0205, 0.061, z), 0.0036, WORN, seg=8)
    # il selettore: tre posizioni, quella della raffica rossa
    g.tube((-0.0185, 0.056, 0.034), (-0.0212, 0.056, 0.034), 0.0056, WORN, seg=10)
    g.cbox(-0.0215, 0.0595, 0.027, 0.0022, 0.0045, 0.0175, WORN, rot=(0.5, 0, 0))
    g.cbox(-0.0194, 0.0685, 0.0185, 0.0012, 0.003, 0.003, (0.75, 0.13, 0.1))
    # l'astina di bachelite, con le feritoie nere e lo scudo per le dita
    canale(P, ott(0.0222, 0.031, 0.088, 0.008, 0.009), (-0.092, -0.205), BAKELITE)
    for x in (-1, 1):
        for i in range(4):
            g.cbox(x * 0.0221, 0.061, -0.113 - i * 0.0245, 0.0014, 0.0185, 0.0095, BLACK, rot=(0.35, 0, 0))
        for i in range(3):
            g.box(*sorted((x * 0.0212, x * 0.0226)), 0.039 + i * 0.0045, 0.0412 + i * 0.0045, -0.2, -0.097, BAKELITE_D)
    canale(P, ott(0.0235, 0.029, 0.0915, 0.008, 0.009), (-0.203, -0.213), DARK)
    canale(P, ott(0.0155, 0.02, 0.034, 0.002, 0.004), (-0.186, -0.21), BAKELITE_D)
    # la canna, il blocco davanti e il filetto
    g.tube((0, 0.074, -0.21), (0, 0.074, -0.285), 0.0105, MID, seg=14)
    for i in range(4):
        g.tube((0, 0.074, -0.222 - i * 0.012), (0, 0.074, -0.2275 - i * 0.012), 0.0132, DARK, seg=14)
    filetto(g, 0.074, -0.285, -0.303, 0.0088)
    # il bocchettone del caricatore, svasato
    canale(P, ott(0.0158, 0.016, 0.052, 0.001, 0.001), (-0.028, -0.084), DARK)
    loft(P, [[(x * 1.0, 0.018, z) for x, z in ((-0.0158, -0.084), (0.0158, -0.084), (0.0158, -0.028), (-0.0158, -0.028))], [(x * 1.2, 0.007, z) for x, z in ((-0.0158, -0.0875), (0.0158, -0.0875), (0.0158, -0.0245), (-0.0158, -0.0245))]], MID, **KW)
    g.cbox(0, 0.018, -0.0215, 0.013, 0.021, 0.0045, WORN, rot=(-0.25, 0, 0))  # lo sgancio
    # ponticello, grilletto, impugnatura
    nastro(P, [(-0.0245, 0.046), (-0.023, 0.021), (-0.015, 0.0135), (0.006, 0.0125), (0.019, 0.017), (0.024, 0.03)], 0.006, 0.0045, DARK)
    nastro(P, [(-0.001, 0.05), (-0.0045, 0.037), (-0.0035, 0.028), (-0.007, 0.0205)], 0.0036, 0.005, WORN)
    fianco(P, [(0.02, 0.05), (0.052, 0.05), (0.056, 0.036), (0.052, 0.022), (0.061, -0.012), (0.071, -0.044), (0.067, -0.05), (0.037, -0.05), (0.032, -0.042), (0.0265, -0.006), (0.0205, 0.022)], -0.0145, 0.0145, BAKELITE, 0.0045)
    for x in (-1, 1):
        for i in range(6):
            y = 0.012 - i * 0.0092
            g.cbox(x * 0.0145, y, 0.0385 + (0.012 - y) * 0.27, 0.0014, 0.004, 0.0205, BAKELITE_D, rot=(-0.27, 0, 0))
    # il calcio pieghevole: cerniera, due tondini, calciolo di gomma
    P.make('corpo', r, col)
    P = fk.Part(225)  # a parte: chi mira ce l'ha contro la spalla e non lo vede (viewmodel.ts)
    g = G(P, small=True)
    g.box(-0.0145, 0.0145, 0.056, 0.086, 0.093, 0.104, MID)
    g.tube((0.0165, 0.053, 0.1), (0.0165, 0.089, 0.1), 0.0052, WORN, seg=10)
    for y0, y1 in ((0.081, 0.073), (0.062, 0.03)):
        g.tube((0, y0, 0.1), (0, y1, 0.268), 0.0052, MID, seg=8)
    g.tube((0, 0.0735, 0.2), (0, 0.0445, 0.2), 0.004, MID, seg=8)
    fianco(P, [(0.262, 0.086), (0.274, 0.089), (0.281, 0.05), (0.279, 0.0), (0.267, -0.004), (0.262, 0.03)], -0.0145, 0.0145, BLACK, 0.003)
    tagged(P, 'calcio', (0, 0.07, 0.1), r, col)

    O = fk.Part(221)
    o = G(O, small=True)
    o.box(0.0192, 0.0206, 0.0665, 0.0835, -0.08, -0.035, STEEL)
    o.box(0.0204, 0.021, 0.073, 0.077, -0.078, -0.037, MID)
    # la leva sta a sinistra: la tira la mano che ha appena messo il caricatore
    o.box(-0.0235, -0.0185, 0.0795, 0.0865, -0.0885, -0.0765, WORN)
    o.tube((-0.022, 0.083, -0.0825), (-0.045, 0.086, -0.0825), 0.0052, BLACK, seg=10)
    o.tube((-0.045, 0.086, -0.0825), (-0.0475, 0.0863, -0.0825), 0.0062, WORN, seg=10)
    tagged(O, 'otturatore', (0, 0.075, -0.09), r, col)

    # le mire si ribaltano sulla slitta quando c'è l'olografico (perno alla base)
    A = fk.Part(223)
    a = G(A, small=True)
    a.box(-0.0125, 0.0125, 0.0985, 0.1045, -0.199, -0.187, DARK)
    a.cbox(0, 0.1115, -0.193, 0.0032, 0.016, 0.004, BLACK)
    a.cbox(0, 0.1175, -0.1907, 0.0022, 0.0028, 0.0006, DOT)
    for x in (-1, 1):
        a.cbox(x * 0.0102, 0.112, -0.193, 0.0026, 0.0185, 0.0085, DARK, rot=(0, 0, x * -0.12))
    tagged(A, 'mirino', (0, 0.1, -0.193), r, col)
    B = fk.Part(224)
    b = G(B, small=True)
    b.box(-0.0125, 0.0125, 0.0985, 0.1085, 0.053, 0.065, DARK)
    for x in (-1, 1):
        b.box(*sorted((x * 0.0036, x * 0.0125)), 0.108, 0.1195, 0.056, 0.0615, DARK)
        b.cbox(x * 0.0068, 0.1165, 0.0618, 0.0022, 0.0022, 0.0006, DOT)
    tagged(B, 'tacca', (0, 0.1, 0.059), r, col)

    M = fk.Part(222)
    m = G(M, small=True)
    giri = []
    for i in range(8):  # ricurvo in avanti
        k = i / 7
        y, z, t = 0.05 - 0.202 * k, -0.0555 - 0.052 * k * k, 0.5 * k
        giri.append([(x * 0.0112, y - s * math.sin(t) * 0.0185, z + s * math.cos(t) * 0.0185) for x, s in ((-1, -1), (1, -1), (1, 1), (-1, 1))])
    loft(M, giri, WORN, **KW)
    for i in range(2, 7):
        k = (i + 0.5) / 7
        y, z, t = 0.05 - 0.202 * k, -0.0555 - 0.052 * k * k, 0.5 * k
        for x in (-1, 1):
            m.cbox(x * 0.0113, y, z, 0.0016, 0.0052, 0.028, MID, rot=(t, 0, 0))
    m.cbox(0, -0.1545, -0.1085, 0.0265, 0.0085, 0.0435, BLACK, rot=(0.5, 0, 0))
    colpo(m, 0.054, -0.0545)
    tagged(M, 'caricatore', (0, 0.02, -0.055), r, col)
    gempty('punto_filetto', (0, 0.074, -0.285), r, col)
    gempty('punto_bocca', (0, 0.074, -0.304), r, col)
    gempty('punto_finestra', (0.022, 0.075, -0.056), r, col)


# ============================================================ quello che si avvita in bocca (origine sul filetto, verso −z)
def silenziatore9():
    """il silenziatore del tornitore: tubo tornito a mano, zigrinato dove lo si stringe"""
    r, col = fk.root('silenziatore9')
    P = fk.Part(210)
    g = G(P, small=True)
    g.tube((0, 0, -0.0005), (0, 0, -0.016), 0.0125, WORN, seg=16)
    for i in range(5):
        g.tube((0, 0, -0.003 - i * 0.0026), (0, 0, -0.0042 - i * 0.0026), 0.0132, MID, seg=16)
    g.tube((0, 0, -0.016), (0, 0, -0.021), 0.0125, DARK, seg=20, r1=0.0168)
    g.tube((0, 0, -0.021), (0, 0, -0.166), 0.0168, DARK, seg=20)
    for z in (-0.03, -0.062, -0.094, -0.126):
        g.tube((0, 0, z), (0, 0, z - 0.0035), 0.0173, MID, seg=20)
    g.tube((0, 0, -0.152), (0, 0, -0.156), 0.0175, WORN, seg=20)
    g.tube((0, 0, -0.166), (0, 0, -0.171), 0.0168, MID, seg=20, r1=0.0135)
    g.tube((0, 0, -0.171), (0, 0, -0.1715), 0.0058, BLACK, seg=12)
    P.make('silenziatore', r, col)
    gempty('punto_bocca', (0, 0, -0.172), r, col)


def freno9():
    """il freno di bocca della pistola: un blocco che continua la linea del carrello, sfiati in alto e ai lati"""
    r, col = fk.root('freno9')
    P = fk.Part(211)
    g = G(P, small=True)
    y0, y1 = -0.0095, 0.0162
    s = ott(0.0128, y0, y1, 0.0042, 0.003)
    canale(P, s, (-0.0008, -0.042), DARK)
    loft(P, [[(x, y, -0.042) for x, y in s], [(x * 0.8, 0.003 + (y - 0.003) * 0.8, -0.049) for x, y in s]], WORN, **KW)
    for z in (-0.013, -0.028):
        g.cbox(0, y1 - 0.0004, z, 0.0165, 0.0016, 0.0078, BLACK)
        g.cbox(0, y1 + 0.0004, z - 0.005, 0.0168, 0.0012, 0.0014, WORN)
        for x in (-1, 1):
            g.cbox(x * 0.0127, 0.0045, z, 0.0014, 0.0115, 0.0072, BLACK, rot=(0.3, 0, 0))
            g.cbox(x * 0.013, 0.0045, z - 0.0052, 0.0012, 0.0125, 0.0013, WORN, rot=(0.3, 0, 0))
    for x in (-1, 1):
        g.tube((x * 0.0122, -0.0055, -0.006), (x * 0.0133, -0.0055, -0.006), 0.002, STEEL, seg=8)
    g.tube((0, 0, -0.0488), (0, 0, -0.0494), 0.0062, BLACK, seg=12)
    P.make('freno', r, col)
    gempty('punto_bocca', (0, 0, -0.05), r, col)


def frenomitra9():
    """il freno di bocca della mitraglietta: tondo, tre feritoie per lato e la corona a denti"""
    r, col = fk.root('frenomitra9')
    P = fk.Part(212)
    g = G(P, small=True)
    g.tube((0, 0, -0.0005), (0, 0, -0.012), 0.0138, WORN, seg=8)  # il dado
    g.tube((0, 0, -0.012), (0, 0, -0.058), 0.0162, DARK, seg=18)
    for i in range(3):
        z = -0.0195 - i * 0.0125
        for x in (-1, 1):
            g.cbox(x * 0.0147, 0.0, z, 0.0042, 0.0175, 0.0066, BLACK, rot=(0, x * 0.3, 0))
        g.cbox(0, 0.0152, z, 0.0085, 0.0028, 0.0056, BLACK)
        g.tube((0, 0, z - 0.0052), (0, 0, z - 0.0068), 0.0169, WORN, seg=18)
    for i in range(8):
        a = math.tau * (i + 0.5) / 8
        g.cbox(0.0132 * math.cos(a), 0.0132 * math.sin(a), -0.0605, 0.0052, 0.0062, 0.0062, WORN, rot=(0, 0, a))
    g.tube((0, 0, -0.058), (0, 0, -0.0586), 0.0095, BLACK, seg=14)
    P.make('freno', r, col)
    gempty('punto_bocca', (0, 0, -0.064), r, col)


ASSETS = {f.__name__: f for f in (pistola9, mitraglietta9, silenziatore9, freno9, frenomitra9)}


def foto(cartella, nome):
    s = bpy.context.scene
    m = bpy.data.materials.new('v')
    m.use_nodes = True
    vc = m.node_tree.nodes.new('ShaderNodeVertexColor')
    m.node_tree.links.new(vc.outputs[0], m.node_tree.nodes['Principled BSDF'].inputs[0])
    ob = [o for o in bpy.data.objects if o.type == 'MESH']
    for o in ob:
        o.data.materials.clear()
        o.data.materials.append(m)
    w = s.world = bpy.data.worlds.new('w')
    w.use_nodes = True
    w.node_tree.nodes['Background'].inputs[0].default_value = (0.75, 0.78, 0.85, 1)
    li = bpy.data.objects.new('sole', bpy.data.lights.new('sole', 'SUN'))
    li.data.energy, li.rotation_euler = 3.5, (0.6, -0.5, 0.3)
    s.collection.objects.link(li)
    cam = s.camera = bpy.data.objects.new('cam', bpy.data.cameras.new('cam'))
    cam.data.clip_start = 0.005
    s.collection.objects.link(cam)
    s.render.engine = 'BLENDER_EEVEE'
    s.view_settings.view_transform = 'Standard'
    s.render.resolution_x, s.render.resolution_y = 900, 600
    bpy.context.view_layer.update()
    p = [o.matrix_world @ v.co for o in ob for v in o.data.vertices]
    c = Vector([(min(q[i] for q in p) + max(q[i] for q in p)) / 2 for i in range(3)])
    d = max((q - c).length for q in p)
    for i, v in enumerate(((-1, -0.35, 0.35), (0.9, 0.5, 0.35), (-0.45, -1, 0.7))):
        cam.location = c + Vector(v).normalized() * d * 3.4
        cam.data.lens = 55
        cam.rotation_euler = (c - cam.location).to_track_quat('-Z', 'Y').to_euler()
        s.render.filepath = os.path.join(cartella, f'{nome}-{i}.png')
        bpy.ops.render.render(write_still=True)


def main():
    argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    cart = None
    if '--foto' in argv:
        i = argv.index('--foto')
        cart = argv[i + 1]
        del argv[i:i + 2]
    for aid in argv or ASSETS:
        fk.new_file()
        ASSETS[aid]()
        fk.lay_out()
        fk.export_all(os.path.join(BASE, aid), aid)
        tri = sum(len(p.vertices) - 2 for o in bpy.data.objects if o.type == 'MESH' for p in o.data.polygons)
        print('FATTO', aid, tri, 'triangoli')
        if cart:
            foto(cart, aid)


if __name__ == '__main__' and bpy.app.background:
    main()
