# L'arredo dei cortili, metà ovest (Phil, 22 dicembre): la tettoia delle nonne, l'aiuola recintata coi copertoni, il
# cigno ritagliato da una gomma, il tavolo da ping-pong di cemento, le sbarre, la voliera, la macchina sotto il telo,
# la griglia fatta con mezzo bidone, l'orso di cemento con la fisarmonica.
# Coordinate del gioco (x avanti, y su, z), davanti +x, origine a terra. Si lancia: quartiere_ovest.run(cartella blender/, [id...]).
import math, builtins
import sputnik as S
from bottino import ball
from arredo import tube, line, ring, start
fk = builtins.fk
gbox, gcyl, gcol = S.gbox, S.gcyl, S.gcol
TAU = 2 * math.pi

CONC = (0.62, 0.6, 0.55)
CONC_D = (0.46, 0.45, 0.41)
IRON = (0.15, 0.15, 0.16)
STEEL = (0.52, 0.53, 0.53)
RUST = (0.45, 0.26, 0.16)
WOOD = (0.5, 0.35, 0.2)
WOOD_L = (0.64, 0.48, 0.3)
WOOD_D = (0.33, 0.22, 0.13)
WHITE = (0.88, 0.87, 0.81)
RED = (0.7, 0.18, 0.14)
YELLOW = (0.86, 0.68, 0.2)
BLUE = (0.22, 0.4, 0.62)
SKY = (0.42, 0.62, 0.7)
GREEN = (0.26, 0.43, 0.2)
GREEN_L = (0.4, 0.55, 0.26)
SOIL = (0.24, 0.17, 0.11)
TYRE = (0.1, 0.1, 0.11)
PINK = (0.85, 0.45, 0.55)
n_ = dict(dirt=False)
o_ = dict(dirt=False, caps=False)


def loft(P, rows, c, close=False, **kw):
    """una pelle fra file di punti (x, y, z), a due facce: teli, coperte, penne; c: colore o funzione (riga, colonna)"""
    m = len(rows[0])
    for i in range(len(rows) - 1):
        for j in range(m if close else m - 1):
            k = (j + 1) % m
            q = [rows[i][j], rows[i][k], rows[i + 1][k], rows[i + 1][j]]
            col = c(i, j) if callable(c) else c
            P._add([(a[0], -a[2], a[1]) for a in q], [(0, 1, 2, 3)], col, None, **kw)
            P._add([(a[0], -a[2], a[1]) for a in q], [(3, 2, 1, 0)], tuple(v * 0.75 for v in col), None, **kw)


def tyre(P, c, R, r, col, axis='y', n=10, seg=6, a0=0.0, a1=TAU, **kw):
    """una gomma (o un pezzo, da a0 ad a1) tutta d'un pezzo, senza fessure; asse y, x o z del gioco"""
    whole = a1 - a0 > 6.2
    m = n if whole else n + 1
    f = {'y': lambda u, v, w: (c[0] + u, c[1] + w, c[2] + v), 'x': lambda u, v, w: (c[0] + w, c[1] + v, c[2] + u), 'z': lambda u, v, w: (c[0] + u, c[1] + v, c[2] + w)}[axis]
    vs = []
    for i in range(m):
        a = a0 + (a1 - a0) * i / n
        for j in range(seg):
            t = TAU * j / seg
            q = R + r * math.cos(t)
            x, y, z = f(q * math.cos(a), q * math.sin(a), r * 1.15 * math.sin(t))
            vs.append((x, -z, y))
    F = []
    for i in range(n):
        for j in range(seg):
            k, i2 = (j + 1) % seg, (i + 1) % m
            q = (i * seg + j, i2 * seg + j, i2 * seg + k, i * seg + k)
            F.append(q if axis == 'z' else q[::-1])
    P._add(vs, F, col, None, **kw)


def flower(P, x, y, z, c, h=0.3, r=0.075):
    tube(P, (x, y, z), (x + 0.02, y + h, z), 0.012, GREEN, 3, **o_)
    ball(P, x + 0.02, y + h, z, r, r * 0.7, r, c, seg=6, rings=3)


# ============================================================ davanti ai portoni
def tettoia():
    """aperta davanti (+x): panca lunga col tappeto, due panche ai lati, tetto d'eternit, la vite che si arrampica"""
    r, col, P, rnd = start('tettoia-nonne', 7400)
    X, Z = 0.85, 1.6
    gbox(P, -X - 0.1, X + 0.05, 0, 0.07, -Z - 0.1, Z + 0.1, CONC_D)
    for sz in (-1, 1):
        for x, h in ((-X, 2.12), (X - 0.05, 2.42)):
            gbox(P, x - 0.05, x + 0.05, 0.05, h, sz * Z - 0.05, sz * Z + 0.05, SKY, rot=(0.012 * sz, 0, 0.012))
        gbox(P, -X, X, 2.12, 2.2, sz * Z - 0.04, sz * Z + 0.04, WOOD_D, rot=(0, 0, 0.17), **n_)
        # le panche dei lati
        for k in (0, 1):
            gbox(P, -X + 0.42, X - 0.15, 0.44, 0.48, sz * (Z - 0.14 - k * 0.17) - 0.075, sz * (Z - 0.14 - k * 0.17) + 0.075, WOOD_L if k else WOOD)
        gbox(P, X - 0.3, X - 0.22, 0.05, 0.44, sz * (Z - 0.22) - 0.14, sz * (Z - 0.22) + 0.14, SKY)
        gbox(P, -X + 0.1, X - 0.1, 0.78, 0.92, sz * Z - 0.02, sz * Z + 0.02, SKY)
        gcol(f'col_lato{sz}', -X, X, 0, 0.48, sz * (Z - 0.17) - 0.2, sz * (Z - 0.17) + 0.2, r, col)
        for x, h in ((-X, 2.1), (X - 0.05, 2.3)):
            gcol(f'col_palo{sz}{int(x * 10)}', x - 0.07, x + 0.07, 0, h, sz * Z - 0.07, sz * Z + 0.07, r, col)
    # il fondo: assi verticali, una manca
    for i in range(13):
        z = -Z + 0.17 + i * 0.27
        if i in (9,) or z > Z - 0.1:
            continue
        gbox(P, -X - 0.02, -X + 0.02, 0.18 + rnd.uniform(-0.05, 0.05), 1.42 + rnd.uniform(-0.04, 0.04), z - 0.11, z + 0.11, SKY if i % 4 else (0.36, 0.53, 0.6), rot=(rnd.uniform(-0.03, 0.03), 0, 0))
    for y in (0.4, 1.25):
        gbox(P, -X + 0.02, -X + 0.06, y, y + 0.08, -Z, Z, WOOD_D)
    # la panca di dietro col tappeto a righe e i cuscini
    for k in (0, 1):
        gbox(P, -X + 0.08 + k * 0.2, -X + 0.25 + k * 0.2, 0.44, 0.48, -Z + 0.05, Z - 0.05, WOOD)
    for z in (-0.9, 0.9):
        gbox(P, -X + 0.12, -X + 0.42, 0.05, 0.44, z - 0.05, z + 0.05, CONC)
    STR = (RED, (0.25, 0.1, 0.12), YELLOW, RED, GREEN, RED, (0.25, 0.1, 0.12), YELLOW, RED)
    for i, c in enumerate(STR):
        z = -1.05 + i * 0.16
        gbox(P, -X + 0.05, -X + 0.47, 0.48, 0.5, z, z + 0.16, c, **n_)
        gbox(P, -X + 0.03, -X + 0.06, 0.5, 1.02, z, z + 0.16, c, **n_)
        gbox(P, -X + 0.46, -X + 0.48, 0.3, 0.49, z, z + 0.16, c, **n_)
    ball(P, -X + 0.26, 0.55, 0.75, 0.19, 0.075, 0.21, PINK, seg=8, rings=4)
    ball(P, -X + 0.26, 0.55, -1.25, 0.18, 0.07, 0.19, (0.4, 0.45, 0.7), seg=8, rings=4)
    # il secchio dei semi, le bucce per terra, le ciabatte
    gcyl(P, 0.15, 0.55, 0.07, 0.32, 0.12, (0.75, 0.76, 0.74), seg=9, r1=0.16)
    ball(P, 0.15, 0.31, 0.55, 0.14, 0.05, 0.14, (0.16, 0.14, 0.13), seg=8, rings=3)
    for i in range(12):
        a, q = i * 2.4, 0.2 + 0.03 * i
        gbox(P, 0.15 + q * math.cos(a) - 0.02, 0.15 + q * math.cos(a) + 0.02, 0.07, 0.082, 0.5 + q * math.sin(a) - 0.012, 0.5 + q * math.sin(a) + 0.012, (0.75, 0.72, 0.62), rot=(0, a, 0), **n_)
    for z in (-0.35, -0.2):
        ball(P, -0.18, 0.1, z, 0.13, 0.045, 0.05, (0.5, 0.2, 0.35), seg=7, rings=3)
    # il tetto ondulato, più alto davanti
    n = 17
    for i in range(n):
        z = -1.92 + i * 3.84 / (n - 1)
        c = (0.55, 0.54, 0.5) if i not in (4, 5, 6) else (0.5, 0.34, 0.25)
        gbox(P, -1.15, 1.15, 2.275 + (0.03 if i % 2 else 0), 2.31 + (0.03 if i % 2 else 0), z - 0.125, z + 0.125, c, rot=(0, 0, 0.17), **n_)
    gbox(P, -0.7, -0.4, 2.27, 2.37, 0.7, 0.95, (0.55, 0.3, 0.22), **n_)                            # il mattone che lo tiene
    gbox(P, 0.3, 0.6, 2.44, 2.54, -1.2, -0.95, (0.55, 0.3, 0.22), rot=(0, 0.4, 0.17), **n_)
    gcol('col_tetto', -1.1, 1.1, 2.2, 2.36, -1.9, 1.9, r, col)
    gcol('col_panca', -X - 0.04, -X + 0.48, 0, 0.48, -Z, Z, r, col)
    gcol('col_fondo', -X - 0.05, -X + 0.06, 0, 1.45, -Z, Z, r, col)
    # la vite sul palo e lungo il bordo
    line(P, [(X + 0.05, 0, Z + 0.12), (X, 0.8, Z + 0.06), (X + 0.06, 1.6, Z + 0.1), (X + 0.02, 2.4, Z), (X + 0.12, 2.42, 0.8), (X + 0.14, 2.38, 0.0)], 0.022, WOOD_D, 5, **n_)
    for i in range(13):
        t = i / 12
        y, z = (0.9 + 3.6 * t, Z + 0.08) if t < 0.42 else (2.42, Z - (t - 0.42) * 3.0)
        ball(P, X + 0.08 + rnd.uniform(-0.06, 0.08), y, z + rnd.uniform(-0.08, 0.08), 0.15, 0.13, 0.17, GREEN if i % 3 else GREEN_L, seg=6, rings=3)
    for z in (0.95, 0.4):
        for q in range(5):
            ball(P, X + 0.17, 2.24 - q * 0.05, z + (0.035 if q % 2 else -0.035), 0.04, 0.04, 0.04, (0.35, 0.17, 0.4), seg=5, rings=3)
    P.make('tettoia', r, col)


def aiuola():
    """lunga 3,3 lungo z, larga 1,6: mezze gomme piantate in terra, i fiori, la girandola di bottiglia"""
    r, col, P, rnd = start('aiuola-copertoni', 7410)
    X, Z = 0.62, 1.45
    gbox(P, -X, X, 0, 0.13, -Z, Z, SOIL, jitter=0.02)
    C = (WHITE, RED, BLUE, YELLOW, WHITE, GREEN_L)
    k = 0
    def half(x, z, axis):
        nonlocal k
        c = C[k % len(C)]
        tyre(P, (x, -0.03, z), 0.23, 0.075, c, axis, n=6, seg=5, a0=0.0, a1=math.pi, **n_)
        k += 1
    for i in range(6):
        z = -Z + 0.25 + i * (2 * Z - 0.5) / 5
        for s in (-1, 1):
            half(s * X, z, 'x')
    for s in (-1, 1):
        for x in (-0.3, 0.3):
            half(x, s * (Z + 0.06), 'z')
    COL = (RED, YELLOW, PINK, (0.9, 0.5, 0.15), WHITE, (0.55, 0.3, 0.6))
    for i in range(20):
        x, z = -0.42 + 0.84 * ((i * 0.618) % 1), -Z + 0.18 + (2 * Z - 0.36) * (i + 0.5) / 20
        if i % 2:
            ball(P, x, 0.2, z, 0.15, 0.13, 0.15, GREEN if i % 4 == 1 else GREEN_L, seg=6, rings=3)
        flower(P, x, 0.12, z, COL[i % 6], rnd.uniform(0.22, 0.42), rnd.uniform(0.06, 0.09))
    # due malvoni alti
    for x, z, c in ((-0.25, 0.9, PINK), (0.1, -0.95, (0.75, 0.2, 0.35))):
        tube(P, (x, 0.1, z), (x + 0.05, 1.25, z + 0.04), 0.018, GREEN, 4, **o_)
        for q in range(6):
            a = q * 2.1
            ball(P, x + 0.05 * q / 6 + 0.06 * math.cos(a), 0.45 + q * 0.14, z + 0.07 * math.sin(a), 0.075, 0.065, 0.075, c if q < 5 else GREEN_L, seg=6, rings=3)
        ball(P, x, 0.3, z, 0.2, 0.12, 0.2, GREEN, seg=6, rings=3)
    # la girandola: una bottiglia di plastica tagliata a pale
    tube(P, (0.0, 0.1, 0.1), (0.0, 1.35, 0.13), 0.02, WOOD, 5, **n_)
    tube(P, (-0.12, 1.36, 0.13), (0.14, 1.36, 0.13), 0.055, (0.45, 0.65, 0.45), 7, **n_)
    for q in range(4):
        a = TAU * q / 4 + 0.4
        cy, cz = 1.36 + 0.18 * math.sin(a), 0.13 + 0.18 * math.cos(a)
        gbox(P, 0.13, 0.15, cy - 0.05, cy + 0.05, cz - 0.13, cz + 0.13, (0.55, 0.75, 0.55), rot=(-a, 0, 0), **n_)
    gcol('col_aiuola', -X - 0.06, X + 0.06, 0, 0.26, -Z - 0.1, Z + 0.1, r, col)
    P.make('aiuola', r, col)


def cigno():
    """il cigno dei cortili sovietici: una gomma tagliata e rivoltata, dipinta di bianco, coi gerani dentro"""
    r, col, P, rnd = start('cigno-copertone', 7420)
    W, W2 = (0.9, 0.89, 0.84), (0.78, 0.77, 0.71)
    tyre(P, (-0.05, 0.12, 0), 0.34, 0.12, W, 'y', n=12, seg=6)
    gcyl(P, -0.05, 0, 0.05, 0.2, 0.3, SOIL, seg=10)
    # il collo a S e la testa
    neck = [(0.3, 0.16, 0), (0.5, 0.36, 0), (0.53, 0.6, 0.01), (0.42, 0.82, 0.02), (0.36, 1.0, 0.02), (0.44, 1.13, 0.02), (0.57, 1.12, 0.02)]
    rad = (0.12, 0.1, 0.078, 0.066, 0.06, 0.065, 0.07)
    for i in range(6):
        tube(P, neck[i], neck[i + 1], rad[i], W, 7, rad[i + 1], **n_)
        ball(P, *neck[i + 1], rad[i + 1], rad[i + 1], rad[i + 1], W, seg=7, rings=4)
    tube(P, (0.6, 1.12, 0.02), (0.78, 1.05, 0.02), 0.05, RED, 6, 0.018, **n_)
    for s in (-1, 1):
        ball(P, 0.6, 1.16, 0.02 + s * 0.055, 0.018, 0.018, 0.014, TYRE, seg=5, rings=3)
    # le ali: la gomma aperta, tre penne per lato, il nero che spunta
    for s in (-1, 1):
        for q, (l, up) in enumerate(((0.62, 0.62), (0.56, 0.48), (0.46, 0.35))):
            rows = []
            for i in range(6):
                t = i / 5
                x = 0.18 - l * t - q * 0.06
                y = 0.14 + up * math.sin(t * 1.7) + 0.06 * t
                z = s * (0.3 + 0.18 * math.sin(t * 2.4) + q * 0.035)
                h = 0.09 * (1 - 0.55 * t)
                rows.append([(x, y - h, z + s * 0.04), (x, y, z), (x, y + h, z - s * 0.01)])
            loft(P, rows, lambda i, j, q=q: TYRE if (i == 4 and j == 0) else (W if q % 2 else W2), **n_)
    for i in range(7):
        a, q = i * 2.4, 0.09 * math.sqrt(i)
        x, z = -0.07 + q * math.cos(a), q * math.sin(a)
        ball(P, x, 0.25, z, 0.1, 0.08, 0.1, GREEN if i % 2 else GREEN_L, seg=6, rings=3)
        ball(P, x, 0.35, z, 0.055, 0.045, 0.055, RED if i % 3 else PINK, seg=5, rings=3)
    gcol('col_cigno', -0.5, 0.45, 0, 0.45, -0.42, 0.42, r, col)
    P.make('cigno', r, col)


# ============================================================ i giochi dei grandi
def pingpong():
    """cemento gettato sul posto, 2,74 lungo z; la rete è una lamiera a sbarre; un angolo è saltato"""
    r, col, P, _ = start('tavolo-pingpong', 7430)
    G = (0.3, 0.47, 0.42)
    X, Z = 0.76, 1.37
    for s in (-1, 1):
        gbox(P, -0.5, 0.5, 0, 0.7, s * 0.85 - 0.11, s * 0.85 + 0.11, CONC, taper=0.12)
        gbox(P, -0.62, 0.62, 0, 0.09, s * 0.85 - 0.2, s * 0.85 + 0.2, CONC_D)
    gbox(P, -X, X, 0.69, 0.77, -Z, Z - 0.3, CONC)
    gbox(P, -X, X - 0.28, 0.69, 0.77, Z - 0.3, Z, CONC)
    gbox(P, X - 0.29, X - 0.1, 0.69, 0.765, Z - 0.32, Z - 0.16, CONC_D, rot=(0, 0.6, 0))
    for a, b in (((X - 0.3, 0.73, Z - 0.12), (X - 0.04, 0.7, Z - 0.06)), ((X - 0.15, 0.73, Z - 0.32), (X - 0.1, 0.66, Z - 0.02))):
        tube(P, a, b, 0.012, RUST, 4, **n_)
    # la vernice verde consumata a chiazze e le righe
    for z0, z1, x0, x1 in ((-Z + 0.06, -0.72, -X + 0.06, -0.03), (-Z + 0.06, -0.5, 0.03, X - 0.06), (-0.7, -0.05, -X + 0.06, -0.03), (-0.45, -0.05, 0.03, X - 0.16),
                           (0.05, 0.75, -X + 0.06, -0.03), (0.05, 0.98, 0.03, X - 0.06), (0.78, Z - 0.06, -X + 0.1, -0.03)):
        gbox(P, x0, x1, 0.768, 0.774, z0, z1, G, **n_)
    for x0, x1, z0, z1 in ((-X, -X + 0.04, -Z, Z), (X - 0.04, X, -Z, Z - 0.32), (-0.015, 0.015, -Z, Z), (-X, X, -Z, -Z + 0.04), (-X, X - 0.3, Z - 0.04, Z)):
        gbox(P, x0, x1, 0.77, 0.777, z0, z1, WHITE, **n_)
    # la rete di ferro, piegata da chi ci si è seduto sopra
    for s in (-1, 1):
        tube(P, (s * (X + 0.05), 0.68, 0), (s * (X + 0.05), 0.95, 0), 0.02, IRON, 5, **n_)
    top = [(-X - 0.05, 0.94, 0), (-0.25, 0.93, 0.01), (0.15, 0.86, 0.06), (0.45, 0.91, 0.02), (X + 0.05, 0.94, 0)]
    line(P, top, 0.014, IRON, 4, **n_)
    line(P, [(p[0], 0.8, 0) for p in top], 0.01, IRON, 4, **n_)
    for i in range(15):
        x = -X + 0.02 + i * 2 * X / 15 + 0.03
        y = 0.94 if abs(x - 0.15) > 0.35 else 0.88
        tube(P, (x, 0.775, 0), (x, y, 0.05 if y < 0.9 else 0), 0.007, STEEL, 3, **o_)
    # due racchette (una senza gomma), la pallina, la bottiglia del premio
    for x, z, a, c in ((0.35, -0.95, 0.5, RED), (-0.4, 0.8, 2.3, WOOD_L)):
        gcyl(P, x, z, 0.777, 0.797, 0.085, c, seg=9, **n_)
        tube(P, (x + 0.07 * math.cos(a), 0.79, z + 0.07 * math.sin(a)), (x + 0.2 * math.cos(a), 0.79, z + 0.2 * math.sin(a)), 0.014, WOOD, 5, **n_)
    ball(P, 0.2, 0.8, -0.6, 0.022, 0.022, 0.022, WHITE, seg=6, rings=4)
    gcyl(P, -0.62, -1.2, 0.777, 0.95, 0.038, (0.25, 0.4, 0.22), seg=7, **n_)
    gcyl(P, -0.62, -1.2, 0.95, 1.05, 0.035, (0.25, 0.4, 0.22), seg=7, r1=0.013, **n_)
    gcol('col_tavolo', -X, X, 0, 0.78, -Z, Z, r, col)
    P.make('tavolo', r, col)


def sbarre():
    """tre sbarre in scala lungo z, le parallele davanti, la spalliera in fondo, il copertone appeso"""
    r, col, P, _ = start('sbarre-ginnastica', 7440)
    ZS = (-2.6, -1.2, 0.2, 1.6)
    HS = (1.35, 1.85, 2.35)
    for i, z in enumerate(ZS):
        h = max(HS[max(0, i - 1)], HS[min(2, i)]) + 0.06
        c = (BLUE, YELLOW, RED, BLUE)[i]
        tube(P, (-0.6, 0, z), (-0.6 + (0.09 if i == 3 else 0), h, z + (0.05 if i == 3 else 0)), 0.045, c, 7, **n_)
        gcyl(P, -0.6, z, 0, 0.07, 0.17, CONC, seg=8)
        ball(P, -0.6 + (0.09 if i == 3 else 0), h, z + (0.05 if i == 3 else 0), 0.055, 0.04, 0.055, IRON, seg=6, rings=3)
        gcol(f'col_palo{i}', -0.67, -0.53, 0, h, z - 0.07, z + 0.07, r, col)
    for i, h in enumerate(HS):
        a, b = ZS[i], ZS[i + 1]
        mid = -0.05 if i == 1 else 0                                                  # quella di mezzo l'ha piegata lo zio
        line(P, [(-0.6, h, a), (-0.6, h + mid, (a + b) / 2), (-0.6 + (0.09 if i == 2 else 0), h, b)], 0.022, STEEL, 6, **n_)
    # il tappeto dimenticato sulla sbarra bassa
    rows = []
    for x, y in ((-0.7, 0.72), (-0.67, 1.1), (-0.63, 1.37), (-0.57, 1.37), (-0.53, 1.15), (-0.5, 0.88)):
        rows.append([(x + 0.02 * math.sin(j * 2.1), y + 0.015 * (j % 2), -2.42 + j * 0.13) for j in range(8)])
    loft(P, rows, lambda i, j: (YELLOW if (i + j) % 3 == 0 else (0.28, 0.1, 0.12)) if 0 < j < 6 else RED, **n_)
    # le parallele
    for z in (-0.95, 0.75):
        for x in (0.35, 0.85):
            tube(P, (x, 0, z), (x, 1.22, z), 0.035, (0.36, 0.5, 0.34), 6, **n_)
    for x in (0.35, 0.85):
        tube(P, (x, 1.22, -1.15), (x, 1.22, 0.95), 0.028, STEEL, 6, **n_)
        gcol(f'col_parallela{int(x * 100)}', x - 0.05, x + 0.05, 0, 1.25, -1.1, 0.9, r, col)
    # la spalliera
    for z in (1.6, 2.5):
        tube(P, (0.1, 0, z), (0.1, 2.3, z), 0.04, (0.36, 0.5, 0.34), 6, **n_)
    for i in range(9):
        if i == 6:                                                                    # un piolo manca, uno pende
            tube(P, (0.1, 1.72, 1.62), (0.14, 1.45, 2.3), 0.02, WOOD_L, 5, **n_)
            continue
        tube(P, (0.1, 0.3 + i * 0.24, 1.6), (0.1, 0.3 + i * 0.24, 2.5), 0.022, WOOD_L if i % 2 else WOOD, 5, **n_)
    gcol('col_spalliera', 0.04, 0.16, 0, 2.3, 1.55, 2.55, r, col)
    # il copertone appeso alla sbarra alta: il sacco da pugile
    line(P, [(-0.58, 2.33, 0.9), (-0.58, 1.62, 0.9)], 0.015, (0.7, 0.6, 0.42), 4, **n_)
    tyre(P, (-0.58, 1.32, 0.9), 0.23, 0.085, TYRE, 'x', **n_)
    # il manubrio: due barattoli di cemento
    tube(P, (0.1, 0.13, -1.75), (0.95, 0.13, -1.95), 0.018, STEEL, 5, **n_)
    for p, q in (((0.1, 0.13, -1.75), (0.27, 0.13, -1.79)), ((0.78, 0.13, -1.91), (0.95, 0.13, -1.95))):
        tube(P, p, q, 0.13, CONC_D, 9)
    P.make('sbarre', r, col)


# ============================================================ gli animali
def parrot(P, x, y, z, c, s=1):
    ball(P, x, y + 0.09, z, 0.055, 0.1, 0.05, c, seg=6, rings=4)
    ball(P, x + 0.01, y + 0.2, z, 0.045, 0.045, 0.042, YELLOW if c != YELLOW else GREEN_L, seg=6, rings=3)
    tube(P, (x + 0.05, y + 0.2, z), (x + 0.085, y + 0.175, z), 0.018, (0.85, 0.5, 0.2), 4, 0.005, **n_)
    tube(P, (x - 0.02, y + 0.04, z), (x - 0.08, y - 0.13, z), 0.022, tuple(v * 0.7 for v in c), 4, 0.008, **n_)


def voliera():
    """larga 3 lungo z, fonda 2: pali e rete, mezzo tetto di lamiera, la casetta, i pappagalli e un gallo che comanda"""
    r, col, P, rnd = start('voliera', 7450)
    X, Z, H = 1.0, 1.5, 2.2
    G = (0.42, 0.56, 0.42)
    gbox(P, -X - 0.05, X + 0.05, 0, 0.16, -Z - 0.05, Z + 0.05, CONC)
    gbox(P, -X + 0.05, X - 0.05, 0.15, 0.18, -Z + 0.05, Z - 0.05, (0.62, 0.54, 0.38))
    for x in (-X, X):
        for z in (-Z, 0, Z):
            gbox(P, x - 0.04, x + 0.04, 0.1, H, z - 0.04, z + 0.04, G)
        for y in (0.2, 1.1, H - 0.05):
            gbox(P, x - 0.03, x + 0.03, y - 0.03, y + 0.03, -Z, Z, G, **n_)
    for z in (-Z, Z):
        for y in (0.2, 1.1, H - 0.05):
            gbox(P, -X, X, y - 0.03, y + 0.03, z - 0.03, z + 0.03, G, **n_)
    N = (0.5, 0.52, 0.5)
    w = 0.006
    for x in (-X, X):                                                                 # la rete
        for i in range(1, 20):
            tube(P, (x, 0.2, -Z + i * 0.15), (x, H, -Z + i * 0.15), w, N, 3, **o_)
        for j in range(1, 13):
            tube(P, (x, 0.2 + j * 0.155, -Z), (x, 0.2 + j * 0.155, Z), w, N, 3, **o_)
    for z in (-Z, Z):
        for i in range(1, 13):
            tube(P, (-X + i * 0.155, 0.2, z), (-X + i * 0.155, H, z), w, N, 3, **o_)
        for j in range(1, 13):
            tube(P, (-X, 0.2 + j * 0.155, z), (X, 0.2 + j * 0.155, z), w, N, 3, **o_)
    for i in range(1, 11):                                                            # il soffitto di rete, a sud
        tube(P, (-X, H, i * 0.14), (X, H, i * 0.14), w, N, 3, **o_)
    for i in range(1, 7):
        tube(P, (-X + i * 0.285, H, 0), (-X + i * 0.285, H, Z), w, N, 3, **o_)
    for i in range(9):                                                                # la lamiera, a nord
        z = -Z - 0.12 + i * 0.2
        gbox(P, -X - 0.18, X + 0.18, H + 0.02 + (0.025 if i % 2 else 0), H + 0.05 + (0.025 if i % 2 else 0), z, z + 0.21, RUST if i in (2, 3, 7) else (0.5, 0.53, 0.52), rot=(0.05, 0, 0), **n_)
    tyre(P, (0.1, H + 0.12, -0.9), 0.24, 0.08, TYRE, 'y', seg=5, **n_)          # la gomma che la tiene ferma
    # la porta, col lucchetto più grosso della porta
    for z in (0.12, 0.88):
        gbox(P, X + 0.02, X + 0.07, 0.24, 1.95, z - 0.03, z + 0.03, SKY, **n_)
    for y in (0.27, 1.1, 1.92):
        gbox(P, X + 0.02, X + 0.07, y - 0.03, y + 0.03, 0.12, 0.88, SKY, **n_)
    gbox(P, X + 0.06, X + 0.12, 1.0, 1.14, 0.82, 0.95, YELLOW, **n_)
    ring(P, (X + 0.09, 1.14, 0.885), 0.045, 0.012, STEEL, 'x', n=6, a0=0, a1=math.pi, **n_)
    # dentro: la casetta, i trespoli, l'acqua, i pappagalli
    gbox(P, -0.85, -0.35, 1.2, 1.7, -1.35, -0.75, WOOD_L)
    for s in (-1, 1):
        gbox(P, -0.95, -0.28, 1.72, 1.76, -1.05 + s * 0.17 - 0.2, -1.05 + s * 0.17 + 0.2, RED, rot=(s * 0.45, 0, 0), **n_)
    gcyl(P, -0.6, -1.05, 0.18, 1.2, 0.04, WOOD_D, seg=6)
    tube(P, (-0.36, 1.45, -1.05), (-0.33, 1.45, -1.05), 0.09, TYRE, 8, **n_)
    line(P, [(0.45, 1.5, -Z), (0.4, 1.55, 0), (0.5, 1.5, Z)], 0.025, WOOD, 5, **n_)
    line(P, [(-0.35, 1.0, -0.5), (-0.3, 1.12, 0.4), (-0.4, 1.05, Z)], 0.025, WOOD, 5, **n_)
    for x, y, z, c in ((0.44, 1.55, -0.9, GREEN_L), (0.42, 1.57, -0.65, SKY), (0.41, 1.57, 0.3, YELLOW), (0.47, 1.54, 0.95, GREEN_L), (-0.33, 1.11, 0.1, SKY), (-0.36, 1.1, 0.75, (0.85, 0.85, 0.8))):
        parrot(P, x, y, z, c)
    x, z = 0.35, 0.75                                                                 # il gallo
    ball(P, x, 0.45, z, 0.2, 0.15, 0.13, (0.6, 0.28, 0.12), seg=8, rings=5)
    tube(P, (x + 0.12, 0.5, z), (x + 0.2, 0.74, z), 0.08, (0.8, 0.5, 0.18), 7, 0.05, **n_)
    ball(P, x + 0.21, 0.77, z, 0.06, 0.06, 0.05, (0.8, 0.5, 0.18), seg=6, rings=4)
    ball(P, x + 0.2, 0.85, z, 0.06, 0.045, 0.015, RED, seg=6, rings=3)
    ball(P, x + 0.25, 0.7, z, 0.02, 0.04, 0.015, RED, seg=5, rings=3)
    tube(P, (x + 0.26, 0.77, z), (x + 0.33, 0.75, z), 0.02, YELLOW, 4, 0.004, **n_)
    for q in range(4):
        line(P, [(x - 0.15, 0.5, z), (x - 0.27 - q * 0.02, 0.72 + q * 0.04 - q * q * 0.02, z + 0.02 * (q - 1.5)), (x - 0.4, 0.62 - q * 0.05, z + 0.03 * (q - 1.5))], 0.03, (0.12, 0.25, 0.2), 4, **n_)
    for s in (-0.05, 0.05):
        tube(P, (x, 0.34, z + s), (x + 0.02, 0.18, z + s), 0.014, YELLOW, 4, **n_)
    gcyl(P, 0.6, -0.4, 0.18, 0.26, 0.16, (0.75, 0.76, 0.74), seg=9, r1=0.2, **n_)
    gcyl(P, 0.6, -0.4, 0.24, 0.25, 0.17, (0.35, 0.5, 0.55), seg=9, **n_)
    gcol('col_voliera', -X - 0.06, X + 0.06, 0, H + 0.05, -Z - 0.06, Z + 0.06, r, col)
    P.make('voliera', r, col)


def orso():
    """l'orso dei giardinetti sul suo piedistallo, seduto a suonare la fisarmonica; la vernice se ne va, un orecchio pure"""
    r, col, P, _ = start('orso-cemento', 7460)
    B, BL, BD = (0.52, 0.41, 0.3), (0.62, 0.52, 0.4), (0.4, 0.31, 0.23)
    gbox(P, -1.15, 1.15, 0, 0.16, -1.15, 1.15, CONC_D)
    gbox(P, -0.85, 0.85, 0.16, 0.95, -0.85, 0.85, CONC, taper=0.06)
    gbox(P, -0.92, 0.92, 0.95, 1.06, -0.92, 0.92, CONC_D)
    gbox(P, 0.8, 0.835, 0.38, 0.78, -0.55, 0.55, (0.35, 0.37, 0.36), rot=(0.03, 0, 0.03), **n_)
    S.text('nome', 'МИША', 0.27, r, col, (0.88, 0.76, 0.42), S.face_x(0.85, 0.5, 0))
    y = 1.06
    ball(P, -0.12, y + 0.42, 0, 0.55, 0.52, 0.56, B, seg=12, rings=7)
    ball(P, -0.1, y + 0.9, 0, 0.45, 0.5, 0.47, B, seg=12, rings=7)
    ball(P, 0.1, y + 0.62, 0, 0.42, 0.44, 0.4, BL, seg=10, rings=6)
    for s in (-1, 1):                                                                 # le zampe di sotto, le piante in vista
        tube(P, (0.0, y + 0.22, s * 0.36), (0.6, y + 0.2, s * 0.5), 0.22, B, 9, 0.18)
        ball(P, 0.66, y + 0.25, s * 0.51, 0.13, 0.25, 0.2, B, seg=9, rings=5)
        ball(P, 0.75, y + 0.24, s * 0.51, 0.06, 0.16, 0.13, BL, seg=8, rings=4)
    ball(P, 0.0, y + 1.52, 0, 0.38, 0.35, 0.38, B, seg=12, rings=8)                   # la testa
    ball(P, 0.32, y + 1.43, 0, 0.19, 0.15, 0.18, BL, seg=9, rings=5)
    ball(P, 0.49, y + 1.49, 0, 0.055, 0.05, 0.075, TYRE, seg=7, rings=4)
    line(P, [(0.47, y + 1.4, -0.1), (0.5, y + 1.34, 0), (0.47, y + 1.4, 0.1)], 0.014, BD, 4, **n_)
    for s in (-1, 1):
        ball(P, 0.31, y + 1.6, s * 0.15, 0.04, 0.045, 0.04, TYRE, seg=6, rings=4)
        tube(P, (0.32, y + 1.68, s * 0.09), (0.28, y + 1.71, s * 0.22), 0.02, BD, 4, **n_)
    ball(P, -0.05, y + 1.84, 0.27, 0.07, 0.13, 0.13, B, seg=8, rings=5)
    ball(P, 0.0, y + 1.84, 0.27, 0.04, 0.08, 0.08, BL, seg=7, rings=4)
    ball(P, -0.05, y + 1.78, -0.26, 0.07, 0.06, 0.1, CONC, seg=7, rings=3)            # l'orecchio rotto col ferro
    tube(P, (-0.05, y + 1.76, -0.26), (-0.03, y + 1.98, -0.31), 0.012, RUST, 4, **n_)
    # la fisarmonica fra le zampe
    ya = y + 0.72
    for s in (-1, 1):
        gbox(P, 0.42, 0.72, ya - 0.24, ya + 0.24, s * 0.36 - 0.05, s * 0.36 + 0.05, RED, rot=(0, -s * 0.22, 0), **n_)
        line(P, [(-0.05, y + 1.15, s * 0.42), (0.18, y + 0.92, s * 0.62), (0.52, ya + 0.03, s * 0.47)], 0.15, B, 9)
        ball(P, 0.18, y + 0.92, s * 0.62, 0.155, 0.155, 0.155, B, seg=8, rings=5)
        ball(P, 0.56, ya + 0.02, s * 0.45, 0.13, 0.14, 0.11, BL, seg=8, rings=5)
    n = 9
    for i in range(n):                                                                # il mantice
        z = -0.29 + 0.58 * i / (n - 1)
        o = 0.05 * (1 - (2 * i / (n - 1) - 1) ** 2)
        k = 0.0 if i % 2 else 0.025
        gbox(P, 0.44 + o - k, 0.7 + o + k, ya - 0.2 - k, ya + 0.2 + k, z - 0.036, z + 0.036, WHITE if i % 2 else (0.32, 0.12, 0.12), **n_)
    for i in range(7):
        gbox(P, 0.71, 0.77, ya - 0.2 + i * 0.057, ya - 0.155 + i * 0.057, -0.42, -0.34, WHITE, rot=(0, 0.22, 0), **n_)
    # il cemento nudo dove la vernice è saltata, il piccione e quello che lascia
    for x, yy, z, a, b, c in ((-0.45, y + 0.95, 0.22, 0.1, 0.17, 0.14), (-0.1, y + 0.55, -0.49, 0.2, 0.15, 0.08), (-0.2, y + 1.05, 0.4, 0.14, 0.11, 0.08), (0.42, y + 0.36, 0.5, 0.13, 0.05, 0.13)):
        ball(P, x, yy, z, a, b, c, CONC, seg=7, rings=4)
    ball(P, -0.04, y + 1.95, 0.02, 0.13, 0.08, 0.075, (0.5, 0.52, 0.56), seg=7, rings=4)
    ball(P, 0.08, y + 2.04, 0.02, 0.045, 0.05, 0.04, (0.3, 0.4, 0.42), seg=6, rings=4)
    tube(P, (0.11, y + 2.04, 0.02), (0.15, y + 2.03, 0.02), 0.012, YELLOW, 4, 0.003, **n_)
    tube(P, (-0.13, y + 1.95, 0.02), (-0.26, y + 1.94, 0.02), 0.04, (0.35, 0.37, 0.42), 4, 0.03, **n_)
    for x, z, h in ((-0.22, 0.1, 0.1), (-0.27, -0.05, 0.16)):
        ball(P, x, y + 1.78 - h * 0.3, z, 0.07, 0.09, 0.03, WHITE, seg=6, rings=3)
    # i garofani di qualcuno
    for i in range(3):
        tube(P, (0.98, 0.18, -0.2 + i * 0.05), (1.05, 0.2, 0.12 + i * 0.07), 0.009, GREEN, 3, **n_)
        ball(P, 1.06, 0.21, 0.14 + i * 0.07, 0.045, 0.04, 0.045, RED, seg=6, rings=3)
    gcol('col_base', -1.15, 1.15, 0, 0.16, -1.15, 1.15, r, col)
    gcol('col_piedistallo', -0.9, 0.9, 0, 1.06, -0.9, 0.9, r, col)
    gcol('col_orso', -0.6, 0.75, 1.0, 2.9, -0.62, 0.62, r, col)
    P.make('orso', r, col)


# ============================================================ macchine e griglie
def telo():
    """la berlina di chi non la guida più: il telo legato con lo spago, i mattoni, le ruote sgonfie che spuntano"""
    r, col, P, rnd = start('auto-telo', 7470)
    T = fk.Part(7471)
    # le sezioni da dietro (-x) a davanti: x, mezza larghezza, altezza
    SEC = ((-2.12, 0.66, 0.62), (-2.06, 0.76, 0.86), (-1.4, 0.8, 0.95), (-1.05, 0.8, 1.05), (-0.62, 0.78, 1.38), (-0.1, 0.79, 1.42), (0.35, 0.79, 1.4), (0.8, 0.8, 1.05), (1.05, 0.81, 0.97), (1.65, 0.8, 0.9), (2.04, 0.75, 0.8), (2.12, 0.64, 0.55))
    rows = []
    for i, (x, w, h) in enumerate(SEC):
        top = w * (0.82 if h < 1.1 else 0.72)
        rip = 0.05 if i % 2 else -0.02
        hem = 0.2 + 0.09 * math.sin(i * 2.3)
        half = [(w + 0.05 + rip, hem), (w + 0.03, 0.45), (w + 0.01, 0.72 if h > 0.75 else h * 0.85), (top, h - 0.03), (top * 0.5, h + 0.015)]
        rows.append([(x, yy, -zz) for zz, yy in half] + [(x, h + 0.02, 0)] + [(x, yy, zz) for zz, yy in reversed(half)])
    C = (0.6, 0.6, 0.6)
    loft(T, rows, lambda i, j: tuple(v * (0.88 if (i + (j > 4)) % 2 else 1.06) * (0.8 if j in (0, 9) else 1) for v in C), **n_)
    for k, s in ((0, -1), (-1, 1)):                                                   # il telo che cade davanti e dietro
        x = SEC[k][0] + s * 0.03
        q = rows[k]
        low = [(x + s * 0.05 * (j % 2), 0.24 + 0.05 * (j % 3), p[2]) for j, p in enumerate(q)]
        loft(T, [q, low], C, **n_)
    for x, y, z, w, d, a in ((0.1, 1.45, 0.3, 0.22, 0.3, 0.3), (-1.75, 0.94, -0.3, 0.2, 0.24, -0.5)):      # le toppe
        gbox(P, x - w, x + w, y - 0.005, y + 0.005, z - d, z + d, (0.62, 0.5, 0.32), rot=(0, a, 0), **n_)
    for sx in (-1.28, 1.3):
        for s in (-1, 1):
            tube(P, (sx, 0.24, s * 0.6), (sx, 0.24, s * 0.79), 0.27, TYRE, 10, **n_)
            tube(P, (sx, 0.24, s * 0.79), (sx, 0.24, s * 0.8), 0.13, STEEL, 8, **n_)
    gbox(P, -1.95, 1.95, 0.2, 0.5, -0.66, 0.66, IRON, **n_)
    ROPE = (0.72, 0.62, 0.42)
    for x, w, h in ((-1.4, 0.8, 0.95), (0.35, 0.79, 1.42), (1.65, 0.8, 0.9)):
        k = 0.82 if h < 1.1 else 0.72
        line(P, [(x, 0.3, -w - 0.09), (x, 0.73, -w - 0.05), (x, h, -w * k - 0.01), (x, h + 0.045, 0), (x, h, w * k + 0.01), (x, 0.73, w + 0.05), (x, 0.3, w + 0.09)], 0.014, ROPE, 4, **o_)
    BR = (0.58, 0.31, 0.22)
    for x, y, z, a in ((-0.35, 1.44, -0.3, 0.3), (0.05, 1.45, -0.42, 1.2), (1.35, 0.95, 0.35, -0.4), (-1.7, 0.94, 0.25, 0.8)):
        gbox(P, x - 0.125, x + 0.125, y, y + 0.075, z - 0.06, z + 0.06, BR, rot=(0, a, 0), **n_)
    gbox(P, 1.75, 2.0, 0, 0.13, 0.9, 1.05, BR)
    gbox(P, -1.62, -1.45, 0, 0.13, 0.85, 1.05, CONC)
    for i in range(5):                                                                # le foglie cadute sopra
        a = i * 2.4
        ball(P, 1.25 + 0.3 * math.cos(a), 0.97, -0.1 + 0.35 * math.sin(a), 0.05, 0.012, 0.035, (0.68, 0.48, 0.16), seg=5, rings=3)
    gcol('col_scocca', -2.12, 2.12, 0, 0.95, -0.84, 0.84, r, col)
    gcol('col_tetto', -0.8, 0.6, 0.95, 1.44, -0.68, 0.68, r, col)
    T.make('colore_telo', r, col)
    P.make('auto', r, col)


def griglia():
    """mezzo bidone sulle zampe di tondino, gli spiedini, la brace; un ceppo, una cassetta, il bottiglione, il cartone per sventolare"""
    r, col, P, rnd = start('griglia-bidone', 7480)
    L = fk.Part(7481)
    B = (0.3, 0.37, 0.42)
    R, W, Y = 0.31, 0.55, 0.88
    n = 9
    for i in range(n):                                                                # il mezzo bidone, dentro nero
        a, b = math.pi + math.pi * i / n, math.pi + math.pi * (i + 1) / n
        p = lambda t, q: (q * math.cos(t), Y + q * math.sin(t))
        (x0, y0), (x1, y1) = p(a, R), p(b, R)
        c = RUST if i in (3, 4, 7) else B
        P._add([(x0, W, y0), (x1, W, y1), (x1, -W, y1), (x0, -W, y0)], [(0, 1, 2, 3)], c, None)
        P._add([(x0, W, y0), (x1, W, y1), (x1, -W, y1), (x0, -W, y0)], [(3, 2, 1, 0)], (0.1, 0.09, 0.08), None, **n_)
        for s in (-1, 1):
            q = [(0, s * W, Y), (x0, s * W, y0), (x1, s * W, y1)]
            P._add(q, [(0, 1, 2)], c, None, **n_)
            P._add(q, [(2, 1, 0)], c, None, **n_)
    for s in (-1, 1):
        tube(P, (s * R, Y, -W), (s * R, Y, W), 0.016, IRON, 5, **n_)
        tube(P, (-0.3, 0, s * 0.45), (0.16, Y - 0.2, s * 0.42), 0.018, IRON, 5, **n_)
        tube(P, (0.3, 0, s * 0.45), (-0.16, Y - 0.2, s * 0.42), 0.018, IRON, 5, **n_)
    gbox(P, -0.24, 0.24, Y - 0.2, Y - 0.15, -W + 0.03, W - 0.03, (0.13, 0.12, 0.12), **n_)
    for i in range(16):
        x, z = -0.17 + 0.34 * ((i * 0.618) % 1), -0.44 + 0.88 * (i + 0.5) / 16
        ball(L if i % 3 == 0 else P, x, Y - 0.14, z, 0.05, 0.035, 0.045, (0.95, 0.32, 0.08) if i % 3 == 0 else (0.2, 0.18, 0.17), seg=5, rings=3)
    for i in range(6):                                                                # gli spiedini
        z = -0.42 + i * 0.165 + rnd.uniform(-0.02, 0.02)
        tube(P, (-0.4, Y + 0.03, z), (0.5, Y + 0.03, z), 0.007, STEEL, 4, **n_)
        for q in range(5):
            c = ((0.48, 0.24, 0.14), (0.4, 0.18, 0.1), (0.75, 0.7, 0.55), (0.48, 0.24, 0.14), (0.7, 0.22, 0.14))[(q + i) % 5]
            gbox(P, -0.2 + q * 0.085, -0.13 + q * 0.085, Y - 0.005, Y + 0.065, z - 0.035, z + 0.035, c, rot=(q * 0.5, 0, 0), **n_)
    # il ceppo per sedersi, la cassetta col pane e il bottiglione
    gcyl(P, 0.15, 1.15, 0, 0.42, 0.24, WOOD_D, seg=10, r1=0.21)
    gcyl(P, 0.15, 1.15, 0.42, 0.435, 0.19, WOOD_L, seg=10, **n_)
    for y in (0.02, 0.17, 0.32):
        for s in (-1, 1):
            gbox(P, -0.2, 0.3, y, y + 0.1, -1.2 + s * 0.27 - 0.012, -1.2 + s * 0.27 + 0.012, WOOD_L)
            gbox(P, 0.05 + s * 0.24 - 0.012, 0.05 + s * 0.24 + 0.012, y, y + 0.1, -1.47, -0.93, WOOD)
    gbox(P, -0.2, 0.3, 0.42, 0.44, -1.47, -0.93, WOOD_L)
    gbox(P, -0.14, 0.22, 0.44, 0.445, -1.42, -1.0, (0.86, 0.84, 0.76), rot=(0, 0.15, 0), **n_)
    ball(P, 0.12, 0.5, -1.1, 0.15, 0.06, 0.09, (0.62, 0.4, 0.2), seg=8, rings=4)
    gcyl(P, -0.05, -1.33, 0.445, 0.66, 0.095, (0.32, 0.12, 0.16), seg=9, **n_)
    gcyl(P, -0.05, -1.33, 0.66, 0.76, 0.095, (0.45, 0.55, 0.45), seg=9, r1=0.035, **n_)
    for z in (-1.2, -1.28):
        gcyl(P, 0.2, z, 0.445, 0.53, 0.03, (0.7, 0.76, 0.74), seg=6, **n_)
    gbox(P, 0.42, 0.44, 0, 0.36, 0.6, 0.95, (0.62, 0.5, 0.34), rot=(0, 0.2, 0.35), **n_)
    for i in range(5):                                                                # la legna spaccata
        z = -0.4 + i * 0.13
        tube(P, (-0.62 + 0.03 * (i % 2), 0.06, z), (-0.2, 0.07, z + 0.05), 0.055, WOOD if i % 2 else WOOD_D, 5)
    gcol('col_griglia', -0.36, 0.4, 0, Y + 0.06, -W, W, r, col)
    gcol('col_ceppo', -0.07, 0.37, 0, 0.43, 0.93, 1.37, r, col)
    gcol('col_cassetta', -0.2, 0.3, 0, 0.44, -1.47, -0.93, r, col)
    P.make('griglia', r, col)
    L.make('luce_brace', r, col)


ASSETS = {
    'tettoia-nonne': tettoia, 'aiuola-copertoni': aiuola, 'cigno-copertone': cigno, 'tavolo-pingpong': pingpong,
    'sbarre-ginnastica': sbarre, 'voliera': voliera, 'orso-cemento': orso, 'auto-telo': telo, 'griglia-bidone': griglia,
}


def run(base, only=None):
    import vk
    return vk.run_assets(ASSETS, base, only)
