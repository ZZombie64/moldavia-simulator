# Navi (docs/design.md, «Navi, la città sull'acqua», «Cosa si ruba»): la roba di nave e il contrabbando.
# Coordinate del gioco: x avanti, y su, z; origine a terra al centro (gli oggetti da muro: sul muro, davanti +x).
# Si lancia: roba.run(cartella blender/, [id...]).
#   oblo                l'oblò d'ottone svitato, col vetro e le alette di chiusura (0,4): si porta in mano.
#   campana-bordo       la campana di bordo d'ottone col battaglio e la cordicella, sulla staffa (origine sulla
#                       staffa, contro il muro; davanti +x).
#   bussola             la bussola nella chiesuola d'ottone, sul piede (alta 1,1).
#   timone              la ruota del timone di legno coi raggi e le maniglie (diametro 0,9): asse lungo x, si porta.
#   cassa-sigarette     la cassa di cartone delle stecche di sigarette (scritto solo «ТАБАК №3», niente marchi);
#                       varianti chiusa, aperta (le stecche dentro).
#   cassa-vodka         la cassa di legno con le bottiglie nella paglia; varianti chiusa, aperta.
#   telone-contrabbando il mucchio di casse sotto il telone legato con le corde (2 × 1,4): varianti coperto,
#                       scoperto (il telone tirato via da un lato). Punto telone (dove si tira).
#   caviale             il vasetto di caviale col coperchio di latta, e la scatoletta tonda (varianti vasetto, latta).
#   storione            lo storione affumicato, lungo 0,9, appeso per la coda col fil di ferro (origine sul gancio).
#   motore-fuoribordo   il motore fuoribordo staccato, sul cavalletto di legno; si porta solo con la macchina.
#   ancora              l'ancora ammiragliato col ceppo e un pezzo di catena (alta 1,2, sdraiata per terra).
#   salvagente          il salvagente a strisce bianche e rosse con la cima (appeso: origine sul gancio, davanti +x).
#   rete-pesca          la rete da pesca ammucchiata coi galleggianti di sughero e i piombi.
import math, random, builtins
import bpy
from mathutils import Matrix, Vector
from arsenale import G, gempty, tagged
import vk
from vk import gcol, cols_box, slab, tri, text_mesh
import nk
from nk import IRON, STEEL, WHITE, GLASS, WOOD, WOOD_L, WOOD_G, BRASS, RED, ROPE, RUST, RUST_D
fk = builtins.fk

CARD = (0.62, 0.5, 0.34)
TARP = (0.3, 0.36, 0.25)


def oblo():
    r, col = fk.root('oblo', 0.0)
    P = fk.Part(6000)
    g = G(P, small=True)
    vk.ring(g, (0.0, 0.2, 0.0), 0.17, 0.035, BRASS, axis='x', n=16, seg=6)
    g.tube((-0.03, 0.2, 0.0), (0.03, 0.2, 0.0), 0.2, BRASS, seg=16)
    g.tube((0.03, 0.2, 0.0), (0.035, 0.2, 0.0), 0.14, GLASS, seg=16)
    for k in range(4):  # i galletti di chiusura
        a = k * math.pi / 2 + math.pi / 4
        p = (0.05, 0.2 + 0.2 * math.sin(a), 0.2 * math.cos(a))
        g.tube((0.03, p[1], p[2]), (0.08, p[1], p[2]), 0.012, BRASS, seg=5)
        g.box(0.07, 0.09, p[1] - 0.04, p[1] + 0.04, p[2] - 0.01, p[2] + 0.01, BRASS)
    g.box(-0.04, 0.04, 0.38, 0.42, -0.05, 0.05, BRASS)  # la cerniera
    P.make('oblo', r, col)
    gcol('col_oblo', -0.05, 0.1, 0.0, 0.42, -0.21, 0.21, r, col)
    return [r]


def campana():
    r, col = fk.root('campana-bordo', 0.0)
    P = fk.Part(6010)
    g = G(P, small=True)
    g.box(-0.02, 0.0, -0.12, 0.12, -0.08, 0.08, IRON)  # la piastra sul muro
    g.tube((0.0, 0.05, 0.0), (0.18, 0.05, 0.0), 0.02, IRON, seg=6)  # la staffa
    g.tube((0.18, 0.05, 0.0), (0.18, -0.02, 0.0), 0.015, IRON, seg=5)
    g.tube((0.18, -0.04, 0.0), (0.18, -0.3, 0.0), 0.07, BRASS, r1=0.13, seg=14)
    g.tube((0.18, -0.3, 0.0), (0.18, -0.33, 0.0), 0.135, BRASS, seg=14)
    g.tube((0.18, -0.02, 0.0), (0.18, -0.05, 0.0), 0.06, BRASS, seg=12)
    g.blob(0.18, -0.33, 0.0, 0.03, 0.03, 0.03, IRON, seg=6, rings=4)  # il battaglio
    g.tube((0.18, -0.33, 0.0), (0.2, -0.6, 0.02), 0.008, ROPE, seg=3)
    g.blob(0.2, -0.62, 0.02, 0.02, 0.03, 0.02, ROPE, seg=5, rings=3)
    P.make('campana', r, col)
    gcol('col_campana', 0.0, 0.32, -0.35, 0.12, -0.14, 0.14, r, col)
    return [r]


def bussola():
    r, col = fk.root('bussola', 0.0)
    P = fk.Part(6020)
    g = G(P, small=True)
    g.tube((0.0, 0.0, 0.0), (0.0, 0.05, 0.0), 0.22, WOOD, seg=12)
    g.tube((0.0, 0.05, 0.0), (0.0, 0.85, 0.0), 0.12, WOOD, r1=0.15, seg=12)
    g.tube((0.0, 0.85, 0.0), (0.0, 1.0, 0.0), 0.2, BRASS, seg=16)
    g.blob(0.0, 1.0, 0.0, 0.2, 0.12, 0.2, BRASS, seg=14, rings=6)  # la cupola
    g.tube((0.0, 1.0, 0.0), (0.0, 1.01, 0.0), 0.17, GLASS, seg=16)
    g.box(0.12, 0.15, 1.0, 1.08, -0.06, 0.06, (0.25, 0.3, 0.35))  # lo sportellino della lampada
    for s in (-1, 1):  # le sfere di correzione
        g.tube((0.0, 0.92, s * 0.2), (0.0, 0.92, s * 0.28), 0.015, BRASS, seg=5)
        g.blob(0.0, 0.92, s * 0.33, 0.06, 0.06, 0.06, (0.6, 0.15, 0.12) if s < 0 else (0.15, 0.3, 0.6), seg=8, rings=5)
    P.make('bussola', r, col)
    gcol('col_bussola', -0.22, 0.22, 0.0, 1.12, -0.4, 0.4, r, col)
    return [r]


def timone():
    r, col = fk.root('timone', 0.0)
    P = fk.Part(6030)
    g = G(P, small=True)
    y = 0.55
    vk.ring(g, (0.0, y, 0.0), 0.36, 0.03, WOOD, axis='x', n=16, seg=6)
    vk.ring(g, (0.0, y, 0.0), 0.33, 0.012, BRASS, axis='x', n=16, seg=4)
    for k in range(8):
        a = k * math.pi / 4
        g.tube((0.0, y, 0.0), (0.0, y + 0.36 * math.sin(a), 0.36 * math.cos(a)), 0.02, WOOD, seg=5)
        g.tube((0.0, y + 0.36 * math.sin(a), 0.36 * math.cos(a)), (0.0, y + 0.5 * math.sin(a), 0.5 * math.cos(a)), 0.024, WOOD_L, r1=0.018, seg=6)
    g.tube((-0.06, y, 0.0), (0.06, y, 0.0), 0.08, BRASS, seg=12)
    g.tube((-0.2, y, 0.0), (-0.06, y, 0.0), 0.03, IRON, seg=6)
    P.make('timone', r, col)
    gcol('col_timone', -0.2, 0.08, 0.05, 1.05, -0.5, 0.5, r, col)
    return [r]


def box_lid(g, x0, x1, y0, y1, z0, z1, c, open_, flap=CARD):
    """una scatola: aperta = le alette alzate"""
    g.box(x0, x1, y0, y1 - 0.01, z0, z1, c)
    if open_:
        for s in (-1, 1):
            zz = z1 if s > 0 else z0
            g.box(x0, x1, y1, y1 + (z1 - z0) / 2, zz - 0.005, zz + 0.005, flap, rot=None)
    else:
        g.box(x0, x1, y1 - 0.01, y1, z0, z1, tuple(v * 0.95 for v in c))
        g.box(x0 - 0.002, x1 + 0.002, y1 - 0.005, y1 + 0.002, -0.03, 0.03, (0.75, 0.7, 0.55))  # il nastro


def sigarette():
    for i, v in enumerate(('chiusa', 'aperta')):
        r, col = fk.root('cassa-sigarette-' + v, i * 0.9)
        P = fk.Part(6040)
        g = G(P)
        open_ = v == 'aperta'
        if open_:  # il fondo e i lati, e le stecche dentro
            g.box(-0.3, 0.3, 0.0, 0.02, -0.25, 0.25, CARD)
            for s in (-1, 1):
                g.box(-0.3, 0.3, 0.0, 0.4, s * 0.25 - 0.01, s * 0.25 + 0.01, CARD)
                g.box(s * 0.3 - 0.01, s * 0.3 + 0.01, 0.0, 0.4, -0.25, 0.25, CARD)
                g.box(-0.3, 0.3, 0.4, 0.62, s * 0.25 - 0.005, s * 0.25 + 0.005, CARD, rot=(s * 0.4, 0, 0))
            for k in range(5):
                for j in range(2):
                    zz = -0.2 + k * 0.1
                    g.box(-0.27 + j * 0.28, -0.01 + j * 0.28, 0.02 + 0.3, 0.38, zz - 0.045, zz + 0.045, (0.85, 0.82, 0.78))
                    g.box(-0.27 + j * 0.28, -0.01 + j * 0.28, 0.32, 0.38, zz - 0.046, zz - 0.02, (0.7, 0.15, 0.12))
        else:
            box_lid(g, -0.3, 0.3, 0.0, 0.4, -0.25, 0.25, CARD, False)
        # la marca inventata stampata sul fianco
        g.box(0.3, 0.305, 0.1, 0.3, -0.18, 0.18, (0.82, 0.78, 0.65))
        g.box(0.305, 0.31, 0.16, 0.24, -0.14, 0.14, (0.7, 0.15, 0.12))
        P.make('cassa', r, col)
        text_mesh('ТАБАК №3', 0.05, (0.95, 0.92, 0.8), Matrix.Translation((0.312, 0.2, 0.0)), r, col, 'scritta')
        gcol('col_cassa', -0.3, 0.3, 0.0, 0.4, -0.25, 0.25, r, col)
    return []


def vodka():
    for i, v in enumerate(('chiusa', 'aperta')):
        r, col = fk.root('cassa-vodka-' + v, i * 0.9)
        P = fk.Part(6050)
        g = G(P)
        rnd = random.Random(6050)
        X, Z, H = 0.25, 0.32, 0.35
        for s in (-1, 1):
            for k in range(3):
                y = 0.02 + k * 0.11
                g.box(-X, X, y, y + 0.09, s * Z - 0.015, s * Z + 0.015, WOOD_L)
                g.box(s * X - 0.015, s * X + 0.015, y, y + 0.09, -Z, Z, WOOD_L)
        g.box(-X, X, 0.0, 0.02, -Z, Z, WOOD_G)
        for k in range(4):
            for j in range(3):
                x, z = -0.17 + j * 0.17, -0.24 + k * 0.16
                g.tube((x, 0.02, z), (x, 0.27, z), 0.035, GLASS, seg=7)
                g.tube((x, 0.27, z), (x, 0.36, z), 0.014, GLASS, seg=5)
                g.tube((x, 0.36, z), (x, 0.38, z), 0.016, (0.75, 0.15, 0.1), seg=5)
                g.box(x - 0.036, x + 0.036, 0.12, 0.2, z - 0.025, z + 0.025, (0.9, 0.88, 0.8))
        for k in range(10):  # la paglia
            g.cbox(rnd.uniform(-0.2, 0.2), 0.25, rnd.uniform(-0.28, 0.28), 0.18, 0.01, 0.02, (0.85, 0.75, 0.4), rot=(0, rnd.uniform(0, 3), 0.2))
        if v == 'chiusa':
            for k in range(3):
                zz = -Z + k * 2 * Z / 3
                g.box(-X - 0.01, X + 0.01, H, H + 0.02, zz + 0.01, zz + 2 * Z / 3 - 0.01, WOOD_L)
        else:
            g.box(X + 0.02, X + 0.04, 0.0, 0.3, -Z, Z, WOOD_L, rot=(0, 0, 0.25))  # il coperchio appoggiato
        g.box(X + 0.015, X + 0.02, 0.08, 0.25, -0.2, 0.2, (0.85, 0.82, 0.7))
        P.make('cassa', r, col)
        text_mesh('ВОДКА', 0.06, (0.6, 0.1, 0.1), Matrix.Translation((X + 0.022, 0.165, 0.0)), r, col, 'scritta')
        gcol('col_cassa', -X, X, 0.0, H + 0.02, -Z, Z, r, col)
    return []


def telone():
    for i, v in enumerate(('coperto', 'scoperto')):
        r, col = fk.root('telone-contrabbando-' + v, i * 2.8)
        rnd = random.Random(6060)
        P = fk.Part(6060)
        g = G(P)
        # il bancale e il mucchio di casse (sigarette e vodka) in tre file
        g.box(-1.0, 1.0, 0.0, 0.14, -0.7, 0.7, WOOD_L)
        crates = []
        for k in range(3):
            for j in range(2):
                for h in range(2 if (k + j) % 2 == 0 else 1):
                    x, z, y = -0.62 + k * 0.62, -0.35 + j * 0.7, 0.14 + h * 0.42
                    crates.append((x, y, z))
                    if (k + h) % 2:
                        g.box(x - 0.28, x + 0.28, y, y + 0.4, z - 0.32, z + 0.32, CARD)
                    else:
                        g.box(x - 0.28, x + 0.28, y, y + 0.36, z - 0.32, z + 0.32, WOOD_L)
                        g.box(x + 0.28, x + 0.285, y + 0.1, y + 0.25, z - 0.15, z + 0.15, (0.85, 0.82, 0.7))
        T = fk.Part(6061)
        gt = G(T)
        if v == 'coperto':
            # il telone: una lastra sul mucchio che scende ai lati, con le pieghe e le corde
            pts = [(-1.05, 0.05), (-1.0, 1.04), (0.0, 1.18), (1.0, 1.04), (1.05, 0.05)]
            for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
                slab(T, ((x0, y0, -0.78), (x1, y1, -0.78), (x1, y1, 0.78), (x0, y0, 0.78)), 0.02, TARP)
            for s in (-1, 1):  # i fianchi: il telone che ricade dritto
                for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
                    tri(T, ((x0, y0, s * 0.78), (x1, y1, s * 0.78), (0.0, 0.05, s * 0.8)), TARP)
                    tri(T, ((x1, y1, s * 0.78), (x0, y0, s * 0.78), (0.0, 0.05, s * 0.8)), TARP)
            for k in range(3):
                x = -0.6 + k * 0.6
                gt.tube((x, 0.05, -0.85), (x, 1.12, -0.8), 0.012, ROPE, seg=3)
                gt.tube((x, 1.12, -0.8), (x, 1.12, 0.8), 0.012, ROPE, seg=3)
                gt.tube((x, 1.12, 0.8), (x, 0.05, 0.85), 0.012, ROPE, seg=3)
            gcol('col_telone', -1.05, 1.05, 0.0, 1.18, -0.8, 0.8, r, col)
        else:
            # tirato via verso -z, ammucchiato per terra
            gt.blob(0.0, 0.12, -1.2, 0.95, 0.12, 0.35, TARP, seg=10, rings=4)
            gcol('col_casse', -0.9, 0.9, 0.0, 0.98, -0.67, 0.67, r, col)
        T.make('telone', r, col)
        P.make('casse', r, col)
        gempty('punto_telone', (0.0, 0.0, -1.0), r, col)
    return []


def caviale():
    for i, v in enumerate(('vasetto', 'latta')):
        r, col = fk.root('caviale-' + v, i * 0.3)
        P = fk.Part(6070)
        g = G(P, small=True)
        if v == 'vasetto':
            g.tube((0.0, 0.0, 0.0), (0.0, 0.08, 0.0), 0.045, GLASS, seg=12)
            g.tube((0.0, 0.005, 0.0), (0.0, 0.07, 0.0), 0.042, (0.12, 0.1, 0.08), seg=12)  # le uova nere
            g.tube((0.0, 0.08, 0.0), (0.0, 0.1, 0.0), 0.048, (0.75, 0.6, 0.25), seg=12)
            g.box(0.043, 0.047, 0.02, 0.06, -0.025, 0.025, (0.9, 0.85, 0.7))
            g.blob(0.047, 0.04, 0.0, 0.002, 0.012, 0.012, (0.15, 0.25, 0.5), seg=6, rings=3)
            gcol('col_caviale', -0.05, 0.05, 0.0, 0.1, -0.05, 0.05, r, col)
        else:
            g.tube((0.0, 0.0, 0.0), (0.0, 0.035, 0.0), 0.08, (0.2, 0.32, 0.55), seg=16)
            g.tube((0.0, 0.035, 0.0), (0.0, 0.04, 0.0), 0.082, (0.75, 0.6, 0.25), seg=16)
            g.blob(0.0, 0.041, 0.0, 0.035, 0.002, 0.012, (0.85, 0.75, 0.4), seg=8, rings=3)  # lo storione disegnato
            g.box(-0.01, 0.01, 0.017, 0.022, -0.08, -0.07, (0.75, 0.6, 0.25))  # il nastro di gomma
            gcol('col_caviale', -0.08, 0.08, 0.0, 0.04, -0.08, 0.08, r, col)
        P.make('caviale', r, col)
    return []


def storione():
    r, col = fk.root('storione', 0.0)
    P = fk.Part(6080)
    g = G(P, small=True)
    SK = (0.55, 0.38, 0.18)
    # appeso per la coda: la testa in giù
    g.tube((0.0, 0.0, 0.0), (0.0, -0.1, 0.0), 0.004, STEEL, seg=3)
    g.blob(0.0, -0.13, 0.0, 0.025, 0.04, 0.01, SK, seg=6, rings=3)  # la coda
    g.blob(0.0, -0.19, 0.0, 0.07, 0.035, 0.01, (0.45, 0.3, 0.14), seg=6, rings=3)
    g.blob(0.0, -0.48, 0.0, 0.07, 0.3, 0.065, SK, seg=10, rings=6)  # il corpo
    g.blob(0.0, -0.8, 0.0, 0.055, 0.08, 0.05, SK, seg=8, rings=5)
    g.tube((0.0, -0.86, 0.0), (0.0, -0.94, 0.0), 0.03, (0.5, 0.35, 0.16), r1=0.008, seg=6)  # il muso a punta
    for k in range(9):  # le piastre ossee lungo la schiena
        y = -0.25 - k * 0.06
        g.blob(0.0, y, -0.062, 0.012, 0.015, 0.01, (0.75, 0.6, 0.35), seg=5, rings=3)
    P.make('storione', r, col)
    gcol('col_storione', -0.07, 0.07, -0.95, 0.0, -0.07, 0.07, r, col)
    return [r]


def fuoribordo():
    r, col = fk.root('motore-fuoribordo', 0.0)
    P = fk.Part(6090)
    g = G(P)
    # il cavalletto di legno, il motore appeso: la testa sopra, il gambo, l'elica in fondo
    for s in (-1, 1):
        g.tube((-0.35, 0.0, s * 0.35), (0.0, 1.0, s * 0.2), 0.03, WOOD_L, seg=5)
        g.tube((0.35, 0.0, s * 0.35), (0.0, 1.0, s * 0.2), 0.03, WOOD_L, seg=5)
    g.box(-0.08, 0.08, 0.95, 1.05, -0.3, 0.3, WOOD_L)
    import molo
    molo.outboard(g, 0.08, 0.95, 0.0, color=(0.2, 0.3, 0.42))
    g.box(-0.4, -0.38, 1.25, 1.33, -0.12, 0.12, (0.85, 0.85, 0.8))
    P.make('fuoribordo', r, col)
    gcol('col_fuoribordo', -0.45, 0.4, 0.0, 1.45, -0.38, 0.38, r, col)
    gempty('punto_presa', (0.0, 1.0, 0.0), r, col)
    return [r]


def ancora():
    r, col = fk.root('ancora', 0.0)
    P = fk.Part(6100)
    g = G(P)
    y = 0.08
    g.tube((-0.55, y, 0.0), (0.5, y, 0.0), 0.05, IRON, seg=8)  # il fuso, sdraiato lungo x
    g.blob(0.5, y, 0.0, 0.07, 0.07, 0.07, IRON, seg=8, rings=4)
    vk.ring(g, (-0.65, y, 0.0), 0.1, 0.025, RUST, axis='y', n=10, seg=5)  # la cicala
    g.tube((-0.45, y, -0.5), (-0.45, y, 0.5), 0.03, IRON, seg=6)  # il ceppo
    for s in (-1, 1):  # le marre, che tornano indietro verso il ceppo, con le patte in fondo
        arm = [(0.5 - 0.1 * k, y + 0.01 * k, s * (0.09 * k)) for k in range(6)]
        for p, q in zip(arm, arm[1:]):
            g.tube(p, q, 0.045, IRON, seg=7)
        e = arm[-1]
        g.box(e[0] - 0.1, e[0] + 0.1, e[1] - 0.02, e[1] + 0.02, e[2] - 0.08, e[2] + 0.08, IRON, rot=(0, s * 0.6, 0))
    for k in range(8):  # il pezzo di catena
        x = -0.75 - k * 0.1
        vk.ring(g, (x, 0.03, 0.02 * math.sin(k)), 0.05, 0.015, RUST if k % 2 else RUST_D, axis='y' if k % 2 else 'z', n=8, seg=4)
    P.make('ancora', r, col)
    gcol('col_ancora', -0.7, 0.6, 0.0, 0.2, -0.5, 0.5, r, col)
    return [r]


def salvagente():
    r, col = fk.root('salvagente', 0.0)
    P = fk.Part(6110)
    g = G(P)
    g.tube((-0.05, 0.0, 0.0), (0.0, 0.0, 0.0), 0.02, IRON, seg=5)  # il gancio
    c = (0.08, -0.3, 0.0)
    for k in range(8):
        a0, a1 = k * math.pi / 4, (k + 1) * math.pi / 4
        g.tube((c[0], c[1] + 0.28 * math.sin(a0), c[2] + 0.28 * math.cos(a0)), (c[0], c[1] + 0.28 * math.sin(a1), c[2] + 0.28 * math.cos(a1)), 0.07, RED if k % 2 else WHITE, seg=7)
    for k in range(8):  # la cima tutto attorno
        a0, a1 = k * math.pi / 4 + 0.2, (k + 1) * math.pi / 4 + 0.2
        g.tube((c[0] + 0.03, c[1] + 0.33 * math.sin(a0), c[2] + 0.33 * math.cos(a0)), (c[0] + 0.03, c[1] + 0.33 * math.sin(a1), c[2] + 0.33 * math.cos(a1)), 0.008, ROPE, seg=3)
    P.make('salvagente', r, col)
    gcol('col_salvagente', 0.0, 0.16, -0.65, 0.05, -0.36, 0.36, r, col)
    return [r]


def rete_pesca():
    r, col = fk.root('rete-pesca', 0.0)
    rnd = random.Random(6120)
    P = fk.Part(6120)
    g = G(P)
    NET = (0.35, 0.42, 0.35)
    g.blob(0.0, 0.18, 0.0, 0.6, 0.2, 0.45, NET, seg=12, rings=6)
    g.blob(0.35, 0.12, 0.3, 0.35, 0.12, 0.25, tuple(c * 0.9 for c in NET), seg=10, rings=5)
    for k in range(14):  # i sugheri e i piombi
        a = rnd.uniform(0, 2 * math.pi)
        rr = rnd.uniform(0.2, 0.6)
        y = 0.2 + 0.15 * math.sqrt(max(0.0, 1 - (rr / 0.65) ** 2))
        if k % 2:
            g.blob(rr * math.cos(a), y + 0.02, rr * math.sin(a) * 0.75, 0.05, 0.03, 0.04, (0.85, 0.65, 0.35), seg=6, rings=3)
        else:
            g.tube((rr * math.cos(a), y, rr * math.sin(a) * 0.75), (rr * math.cos(a) + 0.04, y, rr * math.sin(a) * 0.75), 0.015, (0.4, 0.4, 0.42), seg=5)
    P.make('rete', r, col)
    gcol('col_rete', -0.6, 0.6, 0.0, 0.38, -0.45, 0.55, r, col)
    return [r]


ASSETS = {'oblo': oblo, 'campana-bordo': campana, 'bussola': bussola, 'timone': timone, 'cassa-sigarette': sigarette,
          'cassa-vodka': vodka, 'telone-contrabbando': telone, 'caviale': caviale, 'storione': storione,
          'motore-fuoribordo': fuoribordo, 'ancora': ancora, 'salvagente': salvagente, 'rete-pesca': rete_pesca}


def run(base, only=None):
    return vk.run_assets(ASSETS, base, only)
