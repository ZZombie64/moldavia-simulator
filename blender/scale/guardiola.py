# La scala con la portinaia (docs/design.md, «Tipi di scala»): la guardiola a vetri accanto al portone, dentro il vano
# scala. Rifatta il 26 dicembre: vetri grandi che si vede attraverso, banco basso, così lei si vede seduta dal portone e
# dall'androne. La portinaia è in blender/gente/gente.py.
#   guardiola-portinaia   larga 1,2 (z), profonda 1 (x), alta 2,2. Davanti (+x) il vetro con lo sportello, verso le
#                         scale; dietro (-x) il muro. Sul fianco -z, verso il portone, un vetro fisso e la porta a
#                         vetri (pezzo porta, perno sul cardine verso il muro). Varianti luce-accesa e luce-spenta.
#                         Tutti i vetri stanno nel pezzo `vetri`: nel gioco sono un oggetto a parte, perché cotti nella
#                         città diventerebbero scuri (game/booths.ts).
#                         Punti: punto_sedia a terra sotto il sedile, dove va l'origine della portinaia seduta (lei
#                         guarda +x, verso il vetro); punto_telefono sulla cornetta.
# Gli urti, l'ingombro e i punti sono quelli di prima: sotto c'è la seconda rampa e accanto la porta di casa.
# Coordinate del gioco: x, y su, z; origine a terra al centro. Dalla cartella del progetto, senza finestra:
#   blender -b --factory-startup --python blender/scale/guardiola.py
import builtins, math, os, random, sys

if __name__ == '__main__':
    QUI = os.path.dirname(os.path.abspath(__file__))
    for d in ('persona', 'sputnik', 'arsenale', 'scale'):
        sys.path.insert(0, os.path.join(QUI, '..', d))
    sys.dont_write_bytecode = True
    import fredkit

    builtins.fk = fredkit
    builtins.fk_new = fredkit.new_file
from arsenale import G, gempty, tagged  # noqa: E402

fk = builtins.fk

W, D, H = 0.6, 0.5, 2.2  # mezza larghezza (z), mezza profondità (x), altezza
LOW = 0.6  # dove finiscono le assi e comincia il vetro
TOP = 2.0  # dove finisce il vetro
BT = 0.7  # il piano del banco
GREEN = (0.25, 0.38, 0.32)
GREEN_D = (0.17, 0.27, 0.23)
GREEN_L = (0.36, 0.48, 0.4)
CREAM = (0.8, 0.74, 0.58)
PLY = (0.6, 0.45, 0.28)
PLY_D = (0.44, 0.32, 0.2)
WOOD = (0.45, 0.25, 0.12)
WOOD_D = (0.32, 0.17, 0.08)
BARE = (0.52, 0.4, 0.27)  # il legno dove la vernice è saltata
LINO = (0.46, 0.27, 0.18)
BAKE = (0.1, 0.08, 0.07)
RED = (0.62, 0.12, 0.1)
METAL = (0.55, 0.56, 0.58)
PAPER = (0.88, 0.85, 0.74)
LAMP = (1.0, 0.82, 0.45)
TAPE = (0.66, 0.55, 0.34)
GLASS = (0.62, 0.72, 0.72)
SHINE = (0.95, 1.0, 1.0)
DUST = (0.42, 0.38, 0.28)


def tint(c, k):
    return tuple(max(0, min(1, v * k)) for v in c)


def boards(g, rnd, axis, at, out, a0, a1, y0, y1):
    """assi verticali verniciate, una diversa dall'altra, coi bordi mangiati fino al legno. axis: lungo quale asse
    corrono; at: il piano di fuori; out: da che parte guarda"""
    n = max(2, round((a1 - a0) / 0.105))
    w = (a1 - a0) / n
    t0, t1 = sorted((at, at - out * 0.032))

    def slab(u0, u1, h0, h1, c, lift=0.0):
        p0, p1 = sorted((at, at + out * lift)) if lift else (t0, t1)
        if axis == 'z':
            g.box(p0, p1, h0, h1, u0, u1, c)
        else:
            g.box(u0, u1, h0, h1, p0, p1, c)

    for i in range(n):
        u = a0 + i * w
        slab(u + 0.003, u + w - 0.003, y0, y1, tint(rnd.choice((GREEN, GREEN, GREEN_L)), rnd.uniform(0.82, 1.08)))
        for _ in range(3):  # vernice saltata, più in basso e sui bordi
            h = rnd.uniform(0.02, 0.09)
            y = y0 + (y1 - y0 - h) * rnd.random() ** 1.7
            q = rnd.uniform(0.012, 0.035)
            v = u + 0.004 if rnd.random() < 0.5 else u + w - 0.004 - q
            slab(v, v + q, y, y + h, tint(BARE, rnd.uniform(0.75, 1.1)), 0.004)


def post(g, rnd, x, z, y0, y1, s=0.04):
    """un montante verniciato, con gli spigoli consumati"""
    g.cbox(x, (y0 + y1) / 2, z, s, y1 - y0, s, GREEN_D)
    for _ in range(max(2, int((y1 - y0) * 4))):
        y, h = rnd.uniform(y0, y1 - 0.12), rnd.uniform(0.03, 0.11)
        sx, sz = rnd.choice((-1, 1)), rnd.choice((-1, 1))
        g.cbox(x + sx * s * 0.42, y + h / 2, z + sz * s * 0.42, s * 0.24, h, s * 0.24, tint(BARE, rnd.uniform(0.8, 1.1)))


def guardiola(lit, x_row):
    name = 'guardiola-portinaia-' + ('luce-accesa' if lit else 'luce-spenta')
    r, col = fk.root(name, x_row)
    P = fk.Part(701)
    g = G(P)
    rnd = random.Random(701)
    # pavimento di linoleum, consumato davanti alla sedia, e lo scendiletto
    g.box(-D, D, 0, 0.03, -W, W, LINO)
    g.box(-0.34, 0.08, 0.03, 0.038, -0.26, 0.26, (0.4, 0.16, 0.14))
    g.box(-0.3, 0.04, 0.038, 0.041, -0.22, 0.22, (0.55, 0.42, 0.26))
    # il muro dietro: crema ingiallito, sotto la fascia a olio con la riga
    g.box(-D, -D + 0.04, 0, H, -W, W, CREAM)
    g.box(-D + 0.04, -D + 0.045, 0.03, 0.98, -W + 0.04, W - 0.04, GREEN)
    g.box(-D + 0.04, -D + 0.047, 0.98, 1.0, -W + 0.04, W - 0.04, (0.35, 0.16, 0.12))
    for y, z, h, w in ((1.2, 0.3, 0.1, 0.09), (1.92, -0.2, 0.16, 0.2), (0.4, -0.3, 0.12, 0.1)):
        g.box(-D + 0.04, -D + 0.048, y, y + h, z, z + w, (0.66, 0.6, 0.48))  # l'intonaco venuto via

    # sotto il vetro: assi verniciate, zoccolo pestato, traversa consumata dai gomiti
    boards(g, rnd, 'z', D, 1, -W + 0.03, W - 0.03, 0.1, LOW - 0.02)
    boards(g, rnd, 'x', W, 1, -D + 0.03, D - 0.03, 0.1, LOW - 0.02)
    boards(g, rnd, 'x', -W, -1, 0.05, D - 0.03, 0.1, LOW - 0.02)
    g.box(D - 0.036, D + 0.006, 0, 0.1, -W, W, GREEN_D)
    g.box(-D, D, 0, 0.1, W - 0.036, W + 0.004, GREEN_D)
    g.box(0.04, D, 0, 0.1, -W - 0.004, -W + 0.036, GREEN_D)
    g.box(D - 0.05, D + 0.03, LOW - 0.03, LOW + 0.015, -W, W, GREEN_D)
    g.box(D - 0.02, D + 0.034, LOW + 0.012, LOW + 0.018, -0.24, 0.08, BARE)
    g.box(-D, D, LOW - 0.03, LOW + 0.015, W - 0.045, W + 0.01, GREEN_D)
    g.box(0.03, D, LOW - 0.03, LOW + 0.015, -W - 0.01, -W + 0.045, GREEN_D)
    # i montanti solo agli angoli e alla porta: davanti alla faccia di lei non passa niente
    for x, z in ((D - 0.012, -W + 0.012), (D - 0.012, W - 0.012), (-D + 0.02, W - 0.02), (-D + 0.02, -W + 0.02),
                 (0.045, -W + 0.018)):
        post(g, rnd, x, z, 0, H - 0.03, 0.036 if x == 0.045 else 0.024 if x > 0 else 0.04)
    for x0, x1, z0, z1 in ((D - 0.045, D + 0.01, -W, W), (-D, D, W - 0.045, W + 0.01), (-D, D, -W - 0.01, -W + 0.045)):
        g.box(x0, x1, TOP, H - 0.02, z0, z1, GREEN)
    # il tetto di compensato, imbarcato, che sporge un poco
    g.box(-D - 0.02, D + 0.05, H - 0.03, H + 0.01, -W - 0.03, W + 0.03, PLY_D)
    # la targhetta sopra il vetro, crema col bordo rosso (niente di leggibile), storta
    g.box(D + 0.01, D + 0.02, 2.04, 2.14, -0.25, 0.25, RED, rot=(0.03, 0, 0))
    g.box(D + 0.02, D + 0.024, 2.055, 2.125, -0.235, 0.235, PAPER, rot=(0.03, 0, 0))
    for i in range(3):
        g.box(D + 0.024, D + 0.027, 2.068 + i * 0.02, 2.078 + i * 0.02, -0.18, 0.18 - i * 0.05, (0.3, 0.2, 0.15),
              rot=(0.03, 0, 0))
    # lo sportello, dalla parte del telefono: cornice e mensolina dove si posano le chiavi
    HZ0, HZ1, HY = 0.2, 0.53, 0.95
    for z in (HZ0, HZ1):
        g.box(D - 0.04, D + 0.015, LOW, HY + 0.025, z - 0.014, z + 0.014, GREEN_D)
    g.box(D - 0.04, D + 0.015, HY, HY + 0.028, HZ0, HZ1, GREEN_D)
    g.box(D - 0.02, D + 0.12, LOW + 0.01, LOW + 0.032, HZ0 + 0.01, HZ1 - 0.01, PLY)
    g.box(D + 0.1, D + 0.122, LOW + 0.008, LOW + 0.036, HZ0 + 0.01, HZ1 - 0.01, PLY_D)

    # il banco lungo il vetro, basso: piano di compensato, sostegni, cassetto
    g.box(0.12, D - 0.04, BT - 0.03, BT, -W + 0.04, W - 0.04, PLY)
    g.box(0.115, 0.13, BT - 0.034, BT + 0.002, -W + 0.04, W - 0.04, PLY_D)
    g.box(0.24, 0.42, BT + 0.001, BT + 0.004, -0.3, 0.12, (0.42, 0.2, 0.17))  # la tela cerata
    g.box(0.2, 0.3, BT - 0.13, BT - 0.03, 0.2, 0.5, PLY_D)
    g.box(0.185, 0.2, BT - 0.09, BT - 0.07, 0.31, 0.39, METAL)
    for z in (-W + 0.08, W - 0.08):
        g.box(0.2, D - 0.06, 0.03, BT - 0.03, z - 0.02, z + 0.02, PLY_D)
    # il registro aperto, la penna legata con lo spago
    rx, rz = 0.31, -0.03
    g.box(rx - 0.1, rx + 0.1, BT + 0.004, BT + 0.014, rz - 0.15, rz + 0.15, (0.35, 0.12, 0.1), rot=(0, 0.08, 0))
    for s in (-1, 1):
        g.box(rx - 0.092, rx + 0.092, BT + 0.014, BT + 0.024 - 0.004 * s, rz + s * 0.072 - 0.068, rz + s * 0.072 + 0.068,
              PAPER, rot=(0, 0.08, 0))
        for i in range(6):
            xx = rx - 0.075 + i * 0.028
            g.box(xx, xx + 0.004, BT + 0.024, BT + 0.0285, rz + s * 0.072 - 0.055, rz + s * 0.072 + 0.045,
                  (0.35, 0.38, 0.55), rot=(0, 0.08, 0))
    g.tube((rx - 0.03, BT + 0.034, rz + 0.03), (rx + 0.05, BT + 0.034, rz + 0.13), 0.005, (0.15, 0.2, 0.5), seg=5)
    g.tube((rx + 0.05, BT + 0.034, rz + 0.13), (0.44, BT + 0.02, 0.17), 0.002, (0.8, 0.75, 0.6), seg=3)
    # gli elenchi del telefono, e sopra il telefono a disco nero con la cornetta (punto_telefono, dov'era)
    tx, tz = 0.3, 0.3
    for i, c in enumerate(((0.62, 0.5, 0.24), (0.3, 0.36, 0.45), (0.58, 0.46, 0.22))):
        a = (0.06, -0.05, 0.02)[i]
        y = BT + i * 0.04
        g.box(tx - 0.105, tx + 0.105, y, y + 0.039, tz - 0.13, tz + 0.13, c, rot=(0, a, 0))
        g.box(tx - 0.108, tx + 0.1, y + 0.006, y + 0.033, tz - 0.126, tz + 0.126, PAPER, rot=(0, a, 0))
    PB = BT + 0.12
    g.box(tx - 0.09, tx + 0.09, PB, PB + 0.06, tz - 0.11, tz + 0.11, BAKE, taper=0.25)
    g.tube((tx - 0.06, PB + 0.06, tz), (tx - 0.1, PB + 0.045, tz), 0.045, (0.85, 0.83, 0.75), seg=12)  # il disco
    g.tube((tx - 0.1, PB + 0.045, tz), (tx - 0.104, PB + 0.044, tz), 0.016, RED, seg=8)
    for s in (-1, 1):
        g.box(tx - 0.03, tx + 0.04, PB + 0.06, PB + 0.09, tz + s * 0.1 - 0.025, tz + s * 0.1 + 0.025, BAKE)
        g.blob(tx, PB + 0.09, tz + s * 0.12, 0.034, 0.026, 0.034, BAKE, seg=8, rings=4)
    g.box(tx - 0.02, tx + 0.02, PB + 0.092, PB + 0.116, tz - 0.12, tz + 0.12, BAKE)
    gempty('punto_telefono', (tx, 0.92, tz), r, col)
    for i in range(6):  # il filo arricciato
        g.tube((tx - 0.03, PB + 0.07 - i * 0.012, tz - 0.12 - i * 0.012), (tx - 0.015 - 0.03 * (i % 2), PB + 0.058 - i * 0.012,
               tz - 0.132 - i * 0.012), 0.006, BAKE, seg=4)
    # il tè nel bicchiere col manico di latta, il piattino coi biscotti
    ax, az = 0.21, -0.27
    g.tube((ax, BT, az), (ax, BT + 0.008, az), 0.055, (0.82, 0.8, 0.74), seg=10)
    g.tube((ax, BT + 0.008, az), (ax, BT + 0.06, az), 0.031, METAL, seg=10)
    g.tube((ax, BT + 0.06, az), (ax, BT + 0.095, az), 0.029, (0.55, 0.24, 0.07), seg=10)
    for a, b in (((0.03, 0.02), (0.055, 0.025)), ((0.055, 0.025), (0.055, 0.055)), ((0.055, 0.055), (0.03, 0.06))):
        g.tube((ax - a[0], BT + a[1], az), (ax - b[0], BT + b[1], az), 0.005, METAL, seg=4)
    for i in range(3):
        g.box(ax + 0.06, ax + 0.095, BT + 0.004 + i * 0.01, BT + 0.013 + i * 0.01, az - 0.055, az - 0.02,
              (0.74, 0.52, 0.28), rot=(0, i * 0.5, 0))
    # la radiolina a transistor, col nastro che tiene lo sportello delle pile
    ax, az = 0.38, -0.3
    g.box(ax - 0.035, ax + 0.035, BT, BT + 0.12, az - 0.1, az + 0.1, (0.42, 0.22, 0.12))
    g.box(ax - 0.04, ax - 0.035, BT + 0.02, BT + 0.1, az - 0.085, az + 0.02, (0.75, 0.7, 0.56))
    for i in range(5):
        g.box(ax - 0.043, ax - 0.04, BT + 0.027 + i * 0.014, BT + 0.033 + i * 0.014, az - 0.078, az + 0.012, (0.3, 0.28, 0.25))
    g.tube((ax - 0.035, BT + 0.075, az + 0.06), (ax - 0.045, BT + 0.075, az + 0.06), 0.018, CREAM, seg=8)
    g.box(ax - 0.037, ax + 0.037, BT + 0.121, BT + 0.123, az - 0.03, az + 0.0, TAPE)
    g.tube((ax + 0.02, BT + 0.12, az - 0.08), (ax + 0.05, BT + 0.4, az - 0.14), 0.003, METAL, seg=3)
    # i gerani in un barattolo di latta, nell'angolo
    px, pz = 0.4, -0.5
    g.tube((px, BT, pz), (px, BT + 0.09, pz), 0.045, (0.6, 0.6, 0.55), seg=8)
    g.tube((px, BT + 0.03, pz), (px, BT + 0.065, pz), 0.047, (0.7, 0.2, 0.15), seg=8)
    for i in range(6):
        a = i * 1.1
        g.blob(px + 0.03 * math.cos(a), BT + 0.13 + 0.02 * (i % 2), pz + 0.03 * math.sin(a), 0.036, 0.028, 0.036,
               (0.2, 0.4, 0.18), seg=6, rings=4)
    for i in range(3):
        a = i * 2.1
        g.blob(px + 0.026 * math.cos(a), BT + 0.185, pz + 0.026 * math.sin(a), 0.02, 0.02, 0.02, (0.85, 0.2, 0.2), seg=6, rings=3)
    # la lampada da tavolo, braccio e paralume verde bottiglia
    lx, lz = 0.36, 0.5
    g.tube((lx, BT, lz), (lx, BT + 0.02, lz), 0.055, GREEN_D, seg=10)
    g.tube((lx, BT + 0.02, lz), (lx - 0.02, BT + 0.3, lz), 0.009, METAL, seg=5)
    g.tube((lx - 0.02, BT + 0.3, lz), (lx - 0.11, BT + 0.36, lz - 0.05), 0.009, METAL, seg=5)
    g.tube((lx - 0.11, BT + 0.37, lz - 0.05), (lx - 0.14, BT + 0.28, lz - 0.065), 0.03, (0.14, 0.34, 0.24), r1=0.085, seg=12)
    # quella che la illumina: il piatto di smalto appeso al soffitto, sopra il banco
    g.tube((0.35, 2.17, -0.24), (0.35, 2.05, -0.24), 0.006, BAKE, seg=4)
    g.tube((0.35, 2.06, -0.24), (0.35, 1.97, -0.24), 0.035, (0.2, 0.36, 0.3), r1=0.115, seg=14)
    L = fk.Part(702)
    gl = G(L)
    bulb = LAMP if lit else (0.75, 0.73, 0.66)
    gl.blob(0.35, 1.965, -0.24, 0.042, 0.05, 0.042, bulb, seg=8, rings=5)
    gl.blob(lx - 0.137, BT + 0.285, lz - 0.064, 0.035, 0.035, 0.035, bulb, seg=8, rings=5)
    L.make('luce_lampada' if lit else 'lampadina', r, col)

    # dietro: la tavoletta delle chiavi
    g.box(-D + 0.045, -D + 0.065, 1.32, 1.72, 0.14, 0.53, PLY_D)
    g.box(-D + 0.045, -D + 0.075, 1.72, 1.74, 0.13, 0.54, WOOD)
    for i in range(4):
        for j in range(5):
            y, z = 1.68 - i * 0.09, 0.18 + j * 0.078
            g.tube((-D + 0.065, y, z), (-D + 0.085, y, z), 0.003, METAL, seg=3)
            if (i * 5 + j) % 3:
                g.box(-D + 0.07, -D + 0.076, y - 0.06, y - 0.005, z - 0.009, z + 0.009, (0.75, 0.62, 0.3))
    # il calendario del '96 col disegno in alto, e un giorno cerchiato
    cx = -D + 0.047
    g.box(cx, cx + 0.006, 1.42, 1.92, -0.5, -0.2, PAPER, rot=(0.02, 0, 0))
    g.box(cx + 0.006, cx + 0.009, 1.7, 1.89, -0.48, -0.22, (0.35, 0.55, 0.72))
    g.box(cx + 0.009, cx + 0.011, 1.7, 1.78, -0.48, -0.22, (0.3, 0.52, 0.25))
    for i in range(5):
        for j in range(7):
            g.box(cx + 0.006, cx + 0.009, 1.45 + i * 0.045, 1.472 + i * 0.045, -0.47 + j * 0.036, -0.45 + j * 0.036,
                  RED if j == 6 else (0.25, 0.25, 0.3))
    g.box(cx + 0.007, cx + 0.011, 1.578, 1.612, -0.37, -0.335, RED)
    # la mensola col bollitore, le tazze e lo zucchero
    g.box(-D + 0.04, -D + 0.2, 1.05, 1.075, -0.54, -0.14, PLY)
    for z in (-0.5, -0.18):
        g.box(-D + 0.04, -D + 0.07, 0.96, 1.05, z - 0.012, z + 0.012, PLY_D)
    kx, kz = -D + 0.115, -0.42
    ALU = (0.68, 0.68, 0.66)
    g.tube((kx, 1.075, kz), (kx, 1.2, kz), 0.06, ALU, r1=0.045, seg=12)
    g.tube((kx, 1.2, kz), (kx, 1.225, kz), 0.018, BAKE, seg=8)
    g.tube((kx, 1.13, kz + 0.05), (kx, 1.19, kz + 0.1), 0.01, ALU, seg=5)
    for s in (-1, 1):
        g.tube((kx, 1.19, kz + s * 0.045), (kx, 1.27, kz + s * 0.02), 0.006, BAKE, seg=4)
    g.tube((kx, 1.27, kz - 0.02), (kx, 1.27, kz + 0.02), 0.009, BAKE, seg=4)
    for z, c in ((-0.28, (0.85, 0.83, 0.76)), (-0.2, (0.7, 0.2, 0.15))):
        g.tube((-D + 0.11, 1.075, z), (-D + 0.11, 1.145, z), 0.03, c, seg=10)
    # il golf appeso al chiodo, in mezzo
    g.tube((-D + 0.045, 1.78, 0.0), (-D + 0.09, 1.78, 0.0), 0.006, METAL, seg=4)
    LANA, LANA_S = (0.34, 0.36, 0.44), (0.27, 0.28, 0.36)
    g.blob(-D + 0.075, 1.7, 0.0, 0.03, 0.075, 0.075, LANA, seg=10, rings=6)
    for i in range(5):  # le pieghe del corpo, che scende largo
        z = (i - 2) * 0.04
        g.tube((-D + 0.075, 1.7 - abs(i - 2) * 0.012, z * 0.7), (-D + 0.08 + 0.01 * (i % 2), 1.31, z * 1.25), 0.026,
               LANA if i % 2 else LANA_S, r1=0.032, seg=7)
        g.blob(-D + 0.08 + 0.01 * (i % 2), 1.31, z * 1.25, 0.032, 0.016, 0.03, LANA_S, seg=7, rings=3)
    for s in (-1, 1):  # le maniche
        g.tube((-D + 0.075, 1.68, s * 0.055), (-D + 0.085, 1.4, s * 0.115), 0.03, LANA, r1=0.024, seg=7)
        g.tube((-D + 0.085, 1.4, s * 0.115), (-D + 0.085, 1.36, s * 0.118), 0.026, LANA_S, seg=7)

    # la stufetta elettrica per terra, sotto il banco, con la resistenza
    sx_, sz_ = 0.33, -0.25
    g.box(sx_ - 0.06, sx_ + 0.06, 0.03, 0.33, sz_ - 0.16, sz_ + 0.16, (0.6, 0.6, 0.58))
    R = fk.Part(703)
    gr = G(R)
    for i in range(3):
        gr.tube((sx_ - 0.065, 0.1 + i * 0.07, sz_ - 0.12), (sx_ - 0.065, 0.1 + i * 0.07, sz_ + 0.12), 0.012,
                (1.0, 0.4, 0.15) if lit else (0.35, 0.3, 0.28), seg=6)
    R.make('luce_stufetta' if lit else 'stufetta', r, col)

    # la sedia di legno col cuscino, che guarda il vetro (+x); sullo schienale la coperta a quadri
    cx, cz, SEAT = -0.12, 0.0, 0.45
    for x in (cx - 0.18, cx + 0.18):
        for z in (cz - 0.19, cz + 0.19):
            g.box(x - 0.02, x + 0.02, 0.03, SEAT - 0.03, z - 0.02, z + 0.02, WOOD_D)
    g.box(cx - 0.21, cx + 0.21, SEAT - 0.04, SEAT, cz - 0.22, cz + 0.22, WOOD)
    g.box(cx - 0.18, cx + 0.18, SEAT, SEAT + 0.04, cz - 0.19, cz + 0.19, (0.55, 0.2, 0.18))  # il cuscino
    for z in (cz - 0.19, cz + 0.19):
        g.box(cx - 0.22, cx - 0.18, SEAT, 0.95, z - 0.02, z + 0.02, WOOD_D, rot=(0, 0, 0.08))
    g.box(cx - 0.24, cx - 0.2, 0.75, 0.93, cz - 0.2, cz + 0.2, WOOD, rot=(0, 0, 0.08))
    PLAID = ((0.52, 0.16, 0.15), (0.2, 0.28, 0.34), (0.72, 0.62, 0.42))
    for i in range(9):
        z = cz - 0.27 + i * 0.06
        for j in range(6):
            c = PLAID[2] if (i % 4 == 2 or j == 3) else PLAID[(i // 2 + j) % 2]
            y = 0.97 - j * 0.075 - 0.014 * math.sin(i * 1.3)
            if y > 0.62 + 0.03 * (i % 3):
                g.box(cx - 0.275, cx - 0.255, y - 0.077, y, z, z + 0.061, tint(c, 0.95))
            if j < 3:
                g.box(cx - 0.2, cx - 0.182, y - 0.077, y, z, z + 0.061, c)
        g.box(cx - 0.275, cx - 0.182, 0.962 - 0.014 * math.sin(i * 1.3), 0.98 - 0.014 * math.sin(i * 1.3), z, z + 0.061,
              PLAID[2] if i % 4 == 2 else PLAID[(i // 2) % 2])
    gempty('punto_sedia', (cx + 0.03, 0.0, cz), r, col)

    # la porta sul fianco -z: assi sotto, sopra tutta vetro; perno sul cardine verso il muro (-x)
    DP = fk.Part(704)
    gd = G(DP)
    z0 = -W + 0.005
    X0, X1 = -D + 0.045, 0.025
    for x in (X0, X1 - 0.04):
        gd.box(x, x + 0.04, 0.02, TOP - 0.005, z0, z0 + 0.03, GREEN)
    for y0, y1 in ((0.02, 0.14), (LOW - 0.03, LOW + 0.03), (TOP - 0.055, TOP - 0.005)):
        gd.box(X0, X1, y0, y1, z0 + 0.001, z0 + 0.029, tint(GREEN, 0.93))
    boards(gd, rnd, 'x', z0 + 0.006, -1, X0 + 0.04, X1 - 0.04, 0.14, LOW - 0.03)
    for y, h in ((1.02, 0.12), (1.3, 0.05), (0.3, 0.07)):
        gd.box(X1 - 0.014, X1 + 0.001, y, y + h, z0 - 0.003, z0 + 0.01, BARE)
    for z in (z0 - 0.04, z0 + 0.03):
        gd.box(X1 - 0.075, X1 - 0.02, 0.98, 1.005, z, z + 0.04, METAL)
    gd.box(X1 - 0.035, X1 - 0.012, 0.88, 0.93, z0 - 0.008, z0, BAKE)  # la serratura
    tagged(DP, 'porta', (X0, 0, z0 + 0.0175), r, col)

    # i vetri, tutti in un pezzo: lastre sottili, polvere negli angoli, il riflesso di traverso
    V = fk.Part(705)
    V._add = lambda verts, faces, color, mat=None, jitter=0.0, **kw: fk.Part._add(
        V, verts, faces, color, mat, jitter, mottle=0.0, dirt=False)
    gv = G(V)
    vx = D - 0.022

    def pane(axis, at, out, a0, a1, y0, y1, shine=()):
        """axis: lungo quale asse corre; shine: (centro, altezza, lunghezza, larghezza) dei riflessi"""
        def sheet(u0, u1, h0, h1, k, c, rot=0.0):
            p0, p1 = at + out * k - 0.0015, at + out * k + 0.0015
            if axis == 'z':
                gv.box(p0, p1, h0, h1, u0, u1, c, rot=(rot, 0, 0))
            else:
                gv.box(u0, u1, h0, h1, p0, p1, c, rot=(0, 0, rot))
        sheet(a0, a1, y0, y1, 0, GLASS)
        sheet(a0, a1, y0, y0 + 0.05, 0.004, DUST)
        for u0, u1 in ((a0, a0 + 0.045), (a1 - 0.045, a1)):
            sheet(u0, u1, y0, y0 + 0.16, 0.007, DUST)
            sheet(u0, u1, y1 - 0.07, y1, 0.007, DUST)
        for u, h, ln, w in shine:
            sheet(u - w / 2, u + w / 2, h - ln / 2, h + ln / 2, 0.01, SHINE, 0.45)

    pane('z', vx, 1, -W + 0.04, W - 0.04, HY + 0.028, TOP, ((-0.3, 1.62, 0.5, 0.05), (-0.22, 1.6, 0.4, 0.018), (0.34, 1.3, 0.4, 0.035)))
    pane('z', vx, 1, -W + 0.04, HZ0 - 0.014, LOW + 0.015, HY + 0.028)
    pane('x', W - 0.022, 1, -D + 0.04, D - 0.04, LOW + 0.015, TOP, ((0.2, 1.55, 0.4, 0.04),))
    pane('x', -W + 0.018, -1, 0.063, D - 0.04, LOW + 0.015, TOP, ((0.3, 1.75, 0.3, 0.035),))
    pane('x', z0 + 0.015, -1, X0 + 0.04, X1 - 0.04, LOW + 0.03, TOP - 0.055, ((-0.24, 1.7, 0.32, 0.035),))
    tagged(V, 'vetri', (0, 0, 0), r, col).name = 'vetro_lastre'

    # attaccati al vetro, in alto dove non coprono lei: i santini e il foglio degli orari; una crepa tenuta col nastro
    S = fk.Part(707)
    gs = G(S)
    sx = vx - 0.008
    for y, z, c in ((1.86, -0.54, (0.85, 0.62, 0.2)), (1.85, -0.46, (0.55, 0.15, 0.12)), (1.74, -0.535, (0.2, 0.32, 0.6))):
        gs.box(sx - 0.002, sx, y, y + 0.1, z, z + 0.065, c)  # il santino: fondo d'oro o rosso
        gs.box(sx - 0.003, sx - 0.002, y + 0.02, y + 0.075, z + 0.012, z + 0.053, (0.82, 0.62, 0.48))  # il viso e il velo
        gs.blob(sx - 0.003, y + 0.075, z + 0.0325, 0.001, 0.02, 0.02, (0.95, 0.85, 0.4), seg=6, rings=3)  # l'aureola
    for y, z, ln, a in ((1.86, 0.44, 0.3, 0.8), (1.74, 0.5, 0.16, -0.5)):
        gs.box(vx + 0.014, vx + 0.017, y - 0.012, y + 0.012, z - ln / 2, z + ln / 2, TAPE, rot=(a, 0, 0))
    fz = W - 0.03
    gs.box(-0.43, -0.2, 1.6, 1.94, fz - 0.002, fz, PAPER, rot=(0, 0, 0.03))
    for i in range(8):
        gs.box(-0.41, -0.23 - (i % 3) * 0.03, 1.63 + i * 0.036, 1.642 + i * 0.036, fz - 0.004, fz - 0.002, (0.2, 0.25, 0.45),
               rot=(0, 0, 0.03))
    S.make('piatto_santini', r, col)

    P.make('guardiola', r, col)
    # gli urti: muro dietro, fianchi, pannello davanti col banco fino al tetto (il vetro è un muro), tetto
    for nm, (x0, x1, y0, y1, z0_, z1_) in {
        'col_dietro': (-D, -D + 0.05, 0, H, -W, W),
        'col_davanti': (D - 0.05, D, 0, H, -W, W),
        'col_fianco': (-D, D, 0, H, W - 0.05, W),
        'col_fianco_porta': (0.05, D, 0, H, -W, -W + 0.05),
        'col_banco': (0.1, D, 0, 0.82, -W, W),
        'col_tetto': (-D, D, H - 0.05, H + 0.01, -W, W),
    }.items():
        fk.collider(nm, x0, x1, -z1_, -z0_, y0, y1, r, col)
    return r


def guardiole():
    guardiola(True, 0.0)
    guardiola(False, 1.6)


ASSETS = {'guardiola-portinaia': guardiole}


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


if __name__ == '__main__':
    import bpy

    bpy.context.preferences.filepaths.save_version = 0
    print(run(os.path.dirname(QUI)), fk.tris() // 2, 'triangoli a variante')
