# L'officina di Ponchutov (Phil, 26 dicembre): dietro la villetta 136, sul viale. Coordinate del gioco: x avanti (verso il
# piazzale), y su, z; origine a terra in mezzo alla facciata, il dentro va verso -x.
#   officina-ponchutov  il capannone 8,5 × 7,4: due posti, il ponte a due colonne, la fossa, il banco, l'insegna a mano
#   auto-schiantata     la berlina uscita di strada: origine a terra sul filo di fuori del muro di dietro, il muso (+x) è
#                       dentro. Parte dai modelli della berlina della banda e della sua ruggine, accartocciati qui
#   lamiere-fuga        le lamiere saldate sull'auto della fuga per il colpo (stessa origine dell'auto)
# Si lancia senza finestra:
#   blender -b --factory-startup --python blender/ponchutov/ponchutov.py -- [id ...] [--foto cartella]
import builtins, math, os, random, sys

QUI = os.path.dirname(os.path.abspath(__file__))
BASE = os.path.dirname(QUI)
sys.dont_write_bytecode = True
for d in ('persona', 'sputnik', 'arsenale', 'villette', 'casa'):
    sys.path.insert(0, os.path.join(BASE, d))
import bpy
from mathutils import Matrix, Vector
import fredkit as fk

builtins.fk = fk
builtins.fk_new = fk.new_file
from arsenale import G, gempty
import vk
from vk import gcol, slab

D, W, H = 8.5, 3.7, 3.5          # profondo, mezza larghezza, alto davanti
BACK = 3.1                       # alto dietro: il tetto scende
T = 0.2
DOOR = (-3.2, 1.9, 2.85)         # l'apertura: z da, z a, alta
HOLE = (-2.45, -0.15, 1.5)       # il buco nel muro di dietro
BLOCK, PLASTER, GREEN = (0.56, 0.56, 0.53), (0.78, 0.76, 0.69), (0.24, 0.42, 0.42)
CONC, RUST, STEEL, DARK = (0.5, 0.49, 0.46), (0.44, 0.26, 0.16), (0.6, 0.61, 0.64), (0.13, 0.13, 0.14)
WOOD, WOOD_D, RED, YELLOW = (0.5, 0.36, 0.22), (0.34, 0.23, 0.14), (0.66, 0.16, 0.13), (0.82, 0.64, 0.16)
TIRE, OIL, BRICK, WHITE = (0.1, 0.1, 0.105), (0.1, 0.09, 0.085), (0.6, 0.3, 0.21), (0.9, 0.88, 0.82)


def tinta(r, c, k=0.1):
    q = r.uniform(1 - k, 1 + k)
    return tuple(min(1, v * q) for v in c)


def top(x):
    """quanto è alto il tetto a x"""
    return H + (BACK - H) * (-x / D)


def nuovo(nome, k):
    r, col = fk.root(nome)
    P = fk.Part(7000 + k)
    return r, col, P, G(P)


def scritta(testo, size, c, x, y, z, r, col, nome, yaw=0.0, roll=0.0, giallo=0.0):
    at = Matrix.Translation((x, y, z)) @ Matrix.Rotation(yaw, 4, 'Y') @ Matrix.Rotation(roll, 4, 'X')
    return vk.text_mesh(testo, size, c, at, r, col, nome, wobble=giallo)


def muro(g, rnd, asse, t0, t1, a0, a1, hh, buchi):
    """blocchi di cemento a corsi, coi buchi (a0, a1, y0, y1); fuori imbiancati a metà"""
    y = 0.0
    riga = 0
    while y < hh - 0.02:
        y1 = min(y + 0.25, hh)
        a = a0 - (riga % 2) * 0.25
        while a < a1 - 0.01:
            b = min(a + 0.5, a1)
            pezzi = [(max(a, a0), b)]
            for q0, q1, y2, y3 in buchi:
                if y1 <= y2 + 0.01 or y >= y3 - 0.01:
                    continue
                pezzi = [p for u, v in pezzi for p in ((u, min(v, q0)), (max(u, q1), v)) if p[1] - p[0] > 0.03]
            for u, v in pezzi:
                c = tinta(rnd, GREEN if y < 1.0 else PLASTER, 0.07)
                if rnd.random() < 0.1:
                    c = tinta(rnd, BLOCK, 0.1)       # l'intonaco è caduto
                m = 0.004
                if asse == 'x':
                    g.box(t0, t1, y + m, y1 - m, u + m, v - m, c)
                else:
                    g.box(u + m, v - m, y + m, y1 - m, t0, t1, c)
            a = b
        y = y1
        riga += 1
    # la malta, un filo più dentro
    e = 0.012
    for a, b, s0, s1 in vk.split_wall(a0, a1, 0, hh, buchi):
        if asse == 'x':
            g.box(t0 + e, t1 - e, s0, s1, a, b, CONC)
        else:
            g.box(a, b, s0, s1, t0 + e, t1 - e, CONC)


def guscio(g, P, r, col, rnd):
    g.box(-D, 0.25, -0.5, 0.03, -W, W, CONC)
    gcol('col_pavimento', -D, 0.25, -0.35, 0.03, -W, W, r, col)
    z0, z1, dh = DOOR
    fin = (2.3, 3.3, 1.15, 2.2)
    muro(g, rnd, 'x', -T, 0, -W, W, H, [(z0, z1, 0, dh), fin])
    bx0, bx1, bh = HOLE
    # il buco non è un rettangolo: ogni corso arriva dove gli pare
    morsi = [(bx0 - rnd.uniform(0, 0.22) + 0.03 * k, bx1 + rnd.uniform(0, 0.24) - 0.03 * k, k * 0.25, (k + 1) * 0.25) for k in range(6)]
    muro(g, rnd, 'x', -D, -D + T, -W, W, BACK, morsi)
    for s in (-1, 1):
        t = sorted((s * W, s * (W - T)))
        muro(g, rnd, 'z', t[0], t[1], -D, 0, BACK, [(-5.6, -4.2, 1.7, 2.4)] if s > 0 else [])
        for i in range(8):       # il triangolo sotto il tetto
            a, b = -D + i * D / 8, -D + (i + 1) * D / 8
            g.box(a, b, BACK - 0.01, top((a + b) / 2), t[0], t[1], tinta(rnd, PLASTER, 0.05))
        gcol(f'col_fianco{s}', -D, 0, 0, H, t[0], t[1], r, col)
    for n, a, b, y0, y1 in (('a', -W, z0, 0, H), ('b', z1, W, 0, H), ('c', z0, z1, dh, H)):
        gcol('col_davanti' + n, -T, 0, y0, y1, a, b, r, col)
    gcol('col_dietro', -D, -D + T, 0, BACK, -W, W, r, col)
    # l'architrave di ferro, i pilastri a strisce gialle e nere, la saracinesca arrotolata
    g.box(-T - 0.03, 0.05, dh, dh + 0.2, z0 - 0.15, z1 + 0.15, RUST)
    for z in (z0 - 0.02, z1 + 0.02):
        for k in range(9):
            g.box(-0.02, 0.05, 0.03 + k * 0.16, 0.03 + (k + 1) * 0.16, z - 0.08, z + 0.08, YELLOW if k % 2 else DARK)
    g.tube((-T - 0.22, dh + 0.12, z0), (-T - 0.22, dh + 0.12, z1), 0.17, (0.42, 0.46, 0.5), seg=12)
    for k in range(3):
        g.box(-T - 0.07, -T - 0.04, dh - 0.1 - k * 0.1, dh - 0.01 - k * 0.1, z0 + 0.03, z1 - 0.03, (0.42, 0.46, 0.5) if k % 2 else (0.35, 0.39, 0.43), rot=(0.012, 0, 0))
    # la finestra: telaio, due vetri buoni e uno di cartone
    a, b, y0, y1 = fin
    for q in ((a, b, y0 - 0.05, y0), (a, b, y1, y1 + 0.05), (a - 0.05, a, y0 - 0.05, y1 + 0.05), (b, b + 0.05, y0 - 0.05, y1 + 0.05), ((a + b) / 2 - 0.02, (a + b) / 2 + 0.02, y0, y1)):
        g.box(-T - 0.01, 0.03, q[2], q[3], q[0], q[1], (0.3, 0.46, 0.6))
    g.box(-0.12, -0.1, y0, y1, a, (a + b) / 2, (0.62, 0.5, 0.34))
    for k in range(5):
        g.tube((0.02, y0, a + 0.1 + k * 0.2), (0.02, y1, a + 0.1 + k * 0.2), 0.01, RUST, seg=5)
    # il tetto di lamiera: onde, un pezzo rosso di recupero, le gomme che lo tengono giù
    n = 30
    for k in range(n):
        za, zb = -W - 0.25 + k * (2 * W + 0.5) / n, -W - 0.25 + (k + 1) * (2 * W + 0.5) / n
        c = (0.55, 0.22, 0.16) if 18 <= k < 23 else tinta(rnd, (0.47, 0.42, 0.38), 0.12)
        dy = 0.035 if k % 2 else 0.0
        slab(P, [(0.55, top(0.55) + dy, za), (0.55, top(0.55) + dy, zb), (-D - 0.25, top(-D - 0.25) + dy, zb), (-D - 0.25, top(-D - 0.25) + dy, za)], 0.03, c)
    gcol('col_tetto', -D - 0.2, 0.5, BACK, H + 0.05, -W - 0.2, W + 0.2, r, col)
    for x, z in ((-2.0, 2.2), (-6.4, -2.4), (-7.2, 1.7)):
        vk.ring(g, (x, top(x) + 0.12, z), 0.27, 0.09, TIRE, 'y', 12, 6)
    for x in (-1.7, -3.4, -5.1, -6.8):       # le travi
        g.box(x - 0.05, x + 0.05, top(x) - 0.2, top(x) - 0.04, -W + T, W - T, WOOD_D)


def insegna(g, r, col, rnd):
    g.box(0.16, 0.24, H + 0.02, H + 0.98, -2.9, 2.9, (0.16, 0.3, 0.5))
    for k in range(6):
        z = -2.9 + k * 0.97
        g.box(0.24, 0.246, H + 0.03, H + 0.97, z, z + 0.955, tinta(rnd, (0.17, 0.33, 0.55), 0.08))
    for a, b, c, d in ((H, H + 0.05, -2.95, 2.95), (H + 0.95, H + 1.0, -2.95, 2.95), (H, H + 1, -2.95, -2.88), (H, H + 1, 2.88, 2.95)):
        g.box(0.14, 0.27, a, b, c, d, RUST)
    for z in (-2.2, 0, 2.2):
        g.tube((0.15, H + 0.9, z), (-1.0, top(-1.0) + 0.02, z), 0.025, RUST, seg=5)
    scritta('PONCHUTOV', 0.62, YELLOW, 0.255, H + 0.6, 0.15, r, col, 'nome', roll=0.012, giallo=0.012)
    scritta('AUTO · MOTO · SAMOVAR', 0.2, WHITE, 0.255, H + 0.2, 0, r, col, 'sotto', roll=-0.008, giallo=0.006)
    # l'orario, sul muro accanto alla porta: aperto 25 ore su 24
    g.box(0.0, 0.03, 1.35, 1.95, -3.66, -3.3, WHITE)
    for k, t in enumerate(('24 ORE', 'SU 25')):
        scritta(t, 0.1, RED, 0.036, 1.76 - k * 0.2, -3.48, r, col, f'orario{k}', roll=0.03)


def ponte(g, r, col):
    """due colonne con le braccia: ci sta sopra l'auto di un cliente (la mette il gioco, con le ruote a 1,45)"""
    x = -3.45
    for s in (-1, 1):
        z = -1.35 + s * 1.36
        g.box(x - 0.2, x + 0.2, 0.03, 0.07, z - 0.18, z + 0.18, RUST)
        g.box(x - 0.13, x + 0.13, 0.07, 3.0, z - 0.09, z + 0.09, (0.68, 0.3, 0.12))
        g.box(x - 0.16, x + 0.16, 1.5, 1.95, z - 0.12, z + 0.12, DARK)
        for d in (-1, 1):
            g.tube((x + d * 0.1, 1.58, z), (x + d * 0.95, 1.6, z - s * 0.72), 0.05, YELLOW, seg=6)
            g.tube((x + d * 0.95, 1.58, z - s * 0.72), (x + d * 0.95, 1.7, z - s * 0.72), 0.07, DARK, seg=8)
        gcol(f'col_colonna{s}', x - 0.2, x + 0.2, 0, 3.0, z - 0.14, z + 0.14, r, col)
    g.box(x - 0.08, x + 0.08, 2.95, 3.05, -2.71, 0.01, (0.68, 0.3, 0.12))
    # sotto, la fossa chiusa dalle assi e la vaschetta dell'olio
    g.box(-5.2, -1.6, 0.031, 0.036, -1.8, -0.9, (0.07, 0.07, 0.07))
    for k in range(11):
        if k not in (4, 5):
            g.box(-5.16 + k * 0.325, -4.86 + k * 0.325, 0.036, 0.055, -1.84, -0.86, WOOD if k % 2 else WOOD_D)
    g.tube((-2.6, 0.056, -0.6), (-2.6, 0.17, -0.6), 0.24, (0.2, 0.3, 0.5), seg=12, r1=0.28)
    g.tube((-2.6, 0.13, -0.6), (-2.6, 0.15, -0.6), 0.25, OIL, seg=12)


def motore(g, x, z, r, col):
    """il motore sul cavalletto: ci lavora Ponchutov, che sta a z più piccola e lo guarda"""
    for s in (-1, 1):
        g.tube((x + s * 0.32, 0.05, z - 0.25), (x + s * 0.2, 0.62, z), 0.025, RED, seg=6)
        g.tube((x + s * 0.32, 0.05, z + 0.25), (x + s * 0.2, 0.62, z), 0.025, RED, seg=6)
    g.box(x - 0.32, x + 0.32, 0.6, 0.65, z - 0.2, z + 0.2, RED)
    g.box(x - 0.3, x + 0.3, 0.65, 0.95, z - 0.17, z + 0.17, (0.36, 0.37, 0.38))
    g.box(x - 0.28, x + 0.28, 0.95, 1.04, z - 0.12, z + 0.12, (0.24, 0.4, 0.3))
    for k in range(4):
        g.tube((x - 0.21 + k * 0.14, 0.8, z + 0.17), (x - 0.21 + k * 0.14, 0.74, z + 0.3), 0.03, RUST, seg=7)
        g.tube((x - 0.21 + k * 0.14, 1.04, z), (x - 0.21 + k * 0.14, 1.1, z), 0.014, WHITE, seg=6)
    g.tube((x + 0.3, 0.78, z), (x + 0.36, 0.78, z), 0.13, STEEL, seg=12)
    g.tube((x - 0.1, 1.04, z - 0.04), (x - 0.1, 1.15, z - 0.04), 0.09, STEEL, seg=12)
    gcol('col_motore', x - 0.35, x + 0.38, 0, 1.1, z - 0.27, z + 0.32, r, col)


def banco(g, r, col, rnd):
    """il banco lungo il muro +z, il pannello degli attrezzi con le sagome, la morsa, la radio"""
    x0, x1, z0, z1 = -6.6, -3.4, 2.82, 3.48
    g.box(x0, x1, 0.86, 0.94, z0, z1, WOOD)
    for x in (x0 + 0.06, (x0 + x1) / 2, x1 - 0.06):
        for z in (z0 + 0.06, z1 - 0.06):
            g.box(x - 0.045, x + 0.045, 0.03, 0.86, z - 0.045, z + 0.045, WOOD_D)
    g.box(x0 + 0.05, x1 - 0.05, 0.3, 0.34, z0 + 0.05, z1, WOOD_D)
    for k in range(6):
        x = x0 + 0.3 + k * 0.5
        c = rnd.choice(((0.2, 0.34, 0.5), RED, (0.3, 0.4, 0.26), YELLOW))
        if k % 2:
            g.tube((x, 0.34, 3.2), (x, 0.62, 3.2), 0.11, c, seg=10)
        else:
            g.box(x - 0.17, x + 0.17, 0.34, 0.6, 3.02, 3.38, c)
    gcol('col_banco', x0, x1, 0, 0.94, z0, z1, r, col)
    g.box(x0 + 0.1, x1 - 0.1, 1.15, 1.62, 3.46, 3.49, (0.3, 0.42, 0.36))
    for k in range(13):
        x, L = x0 + 0.28 + k * 0.22, 0.14 + 0.05 * (k * 7 % 5)
        if k in (4, 9):          # solo la sagoma: quello ce l'ha qualcun altro
            g.box(x - 0.02, x + 0.02, 1.58 - L, 1.58, 3.455, 3.46, WHITE)
            continue
        g.box(x - 0.013, x + 0.013, 1.58 - L, 1.58, 3.44, 3.46, STEEL)
        if k % 3:
            vk.ring(g, (x, 1.58 - L, 3.45), 0.026, 0.009, STEEL, 'z', 8, 4)
        else:
            g.box(x - 0.045, x + 0.045, 1.58 - L - 0.04, 1.58 - L + 0.01, 3.43, 3.465, DARK)
    vx = -5.85               # la morsa
    g.box(vx - 0.09, vx + 0.09, 0.94, 1.03, 2.86, 3.06, (0.2, 0.34, 0.5))
    g.box(vx - 0.1, vx + 0.1, 1.03, 1.15, 2.84, 2.89, STEEL)
    g.box(vx - 0.1, vx + 0.1, 1.03, 1.15, 2.95, 3.03, (0.2, 0.34, 0.5))
    g.tube((vx, 1.06, 2.7), (vx, 1.06, 2.9), 0.014, STEEL, seg=6)
    g.tube((vx - 0.09, 1.06, 2.72), (vx + 0.09, 1.06, 2.72), 0.008, STEEL, seg=5)
    for k, c in enumerate((RED, YELLOW, (0.3, 0.5, 0.35))):
        g.tube((-4.7 + k * 0.17, 0.94, 3.25), (-4.7 + k * 0.17, 1.1, 3.25), 0.06, c, seg=10)
    g.box(-3.95, -3.55, 0.94, 1.15, 3.2, 3.36, (0.42, 0.24, 0.14))       # la radio
    g.box(-3.93, -3.75, 0.97, 1.12, 3.19, 3.2, (0.75, 0.68, 0.5))
    for x in (-3.68, -3.6):
        g.tube((x, 1.05, 3.2), (x, 1.05, 3.17), 0.025, WHITE, seg=8)
    g.tube((-3.6, 1.15, 3.3), (-3.35, 1.55, 3.34), 0.005, STEEL, seg=4)


def angoli(g, r, col, rnd):
    # le gomme impilate davanti alla finestra, le marmitte appese, il paranco
    for i, (x, z, n) in enumerate(((-0.75, 3.05, 4), (-1.45, 3.1, 3), (-0.6, -3.15, 3))):
        for k in range(n):
            y = 0.13 + k * 0.2
            vk.ring(g, (x + rnd.uniform(-0.03, 0.03), y, z + rnd.uniform(-0.03, 0.03)), 0.24, 0.1, tinta(rnd, TIRE, 0.2), 'y', 14, 6)
        gcol(f'col_gomme{i}', x - 0.33, x + 0.33, 0, 0.06 + n * 0.2, z - 0.33, z + 0.33, r, col)
    for k in range(4):
        z, x = -3.43, -2.5 - k * 0.75
        g.tube((x, 2.35, z), (x, 1.7, z), 0.03, RUST, seg=7)
        g.tube((x, 1.75, z), (x, 1.2, z), 0.085, tinta(rnd, (0.5, 0.42, 0.36), 0.15), seg=9)
        g.tube((x, 1.2, z), (x, 1.02, z), 0.026, RUST, seg=7)
    # la stufa di lamiera col tubo, nell'angolo dietro
    x, z = -7.75, 3.0
    g.tube((x, 0.2, z), (x, 0.95, z), 0.28, (0.27, 0.23, 0.21), seg=12)
    g.box(x + 0.24, x + 0.3, 0.38, 0.62, z - 0.14, z + 0.14, DARK)
    g.box(x + 0.295, x + 0.305, 0.43, 0.46, z - 0.1, z + 0.1, (0.95, 0.42, 0.1))
    for a in (0.6, 2.6, 4.6):
        g.box(x + 0.2 * math.cos(a) - 0.025, x + 0.2 * math.cos(a) + 0.025, 0.03, 0.22, z + 0.2 * math.sin(a) - 0.025, z + 0.2 * math.sin(a) + 0.025, DARK)
    g.tube((x, 0.95, z), (x, 4.1, z), 0.075, (0.36, 0.32, 0.3), seg=9)
    g.tube((x, 4.1, z), (x, 4.2, z), 0.15, RUST, seg=9, r1=0.04)
    g.tube((x, 0.95, z), (x, 1.1, z), 0.12, (0.2, 0.36, 0.55), seg=10, r1=0.08)
    gcol('col_stufa', x - 0.3, x + 0.3, 0, 1.1, z - 0.3, z + 0.3, r, col)
    # il sedile di una macchina per poltrona
    x, z = -7.6, 1.85
    g.box(x - 0.28, x + 0.28, 0.12, 0.38, z - 0.27, z + 0.27, (0.4, 0.16, 0.15))
    g.box(x - 0.34, x - 0.2, 0.34, 0.98, z - 0.25, z + 0.25, (0.4, 0.16, 0.15), rot=(0, 0, 0.16))
    for s in (-1, 1):
        g.box(x - 0.25, x + 0.25, 0.03, 0.12, z + s * 0.2 - 0.03, z + s * 0.2 + 0.03, WOOD_D)
    gcol('col_sedile', x - 0.32, x + 0.28, 0, 0.7, z - 0.27, z + 0.27, r, col)
    # il calendario fermo al '94, i tubi al neon
    g.box(-2.95, -2.5, 1.3, 1.9, 3.47, 3.49, WHITE)
    g.box(-2.93, -2.52, 1.56, 1.88, 3.462, 3.47, (0.3, 0.5, 0.62))
    g.box(-2.8, -2.6, 1.62, 1.72, 3.455, 3.463, RED)
    for x, z in ((-2.2, 1.6), (-6.0, 1.6), (-6.1, -1.3)):
        g.box(x - 0.6, x + 0.6, top(x) - 0.3, top(x) - 0.24, z - 0.06, z + 0.06, (0.5, 0.5, 0.48))
    # l'olio per terra
    for k in range(16):
        x, z, q = rnd.uniform(-8, -0.2), rnd.uniform(-3.2, 2.5), rnd.uniform(0.1, 0.32)
        g.tube((x, 0.03, z), (x, 0.0315 + k * 0.0002, z), q, tinta(rnd, OIL, 0.2), seg=10)


def omino(g, r, col):
    """accanto alla porta, l'omino fatto di marmitte che saluta"""
    x, z = 0.75, 3.1
    g.tube((x, 0.0, z), (x, 0.06, z), 0.3, CONC, seg=10)
    for s in (-1, 1):
        g.tube((x, 0.05, z + s * 0.11), (x, 0.62, z + s * 0.09), 0.035, RUST, seg=7)
        g.box(x - 0.05, x + 0.17, 0.05, 0.11, z + s * 0.11 - 0.05, z + s * 0.11 + 0.05, DARK)
    g.tube((x, 0.6, z), (x, 1.15, z), 0.16, STEEL, seg=11)
    g.tube((x, 1.15, z), (x, 1.24, z), 0.04, RUST, seg=7)
    g.tube((x, 1.24, z), (x, 1.48, z), 0.12, (0.56, 0.5, 0.45), seg=11)
    for s in (-1, 1):
        g.tube((x + 0.1, 1.39, z + s * 0.045), (x + 0.135, 1.39, z + s * 0.045), 0.024, WHITE, seg=8)
    g.tube((x + 0.1, 1.3, z - 0.05), (x + 0.115, 1.3, z + 0.05), 0.012, RED, seg=5)
    g.tube((x, 1.47, z), (x, 1.56, z), 0.17, YELLOW, seg=11, r1=0.08)
    g.tube((x, 1.06, z - 0.15), (x, 0.72, z - 0.36), 0.03, RUST, seg=7)
    g.tube((x, 1.06, z + 0.15), (x, 1.2, z + 0.38), 0.03, RUST, seg=7)
    g.tube((x, 1.2, z + 0.38), (x, 1.52, z + 0.42), 0.03, RUST, seg=7)
    for a in (-0.35, 0, 0.35):
        g.tube((x, 1.52, z + 0.42), (x, 1.62, z + 0.42 + a * 0.12), 0.012, STEEL, seg=5)
    gcol('col_omino', x - 0.2, x + 0.2, 0, 1.5, z - 0.25, z + 0.3, r, col)


def piazzale(g, r, col, rnd):
    """la gettata davanti, coi bordi mangiati, le righe del posto e la rampa"""
    z = -W
    while z < W - 0.01:
        zz = min(z + 0.93, W)
        g.box(0.2, 7.2 + rnd.uniform(-0.5, 0.3), -0.3, 0.022, z, zz - 0.012, tinta(rnd, (0.42, 0.42, 0.4), 0.06))
        z = zz
    for s in (-1, 1):
        for k in range(8):
            if rnd.random() < 0.8:
                g.box(1.35 + k * 0.62, 1.35 + k * 0.62 + rnd.uniform(0.3, 0.5), 0.022, 0.026, -0.65 + s * 1.55 - 0.05, -0.65 + s * 1.55 + 0.05, YELLOW)
    for k in range(7):
        x, zz = rnd.uniform(1.5, 6), rnd.uniform(-1.6, 0.6)
        g.tube((x, 0.02, zz), (x, 0.0245, zz), rnd.uniform(0.12, 0.35), tinta(rnd, OIL, 0.2), seg=10)


def macerie(g, rnd):
    """i blocchi buttati giù dall'auto, dentro e fuori"""
    for k in range(26):
        dentro = k % 3
        x = -D + (rnd.uniform(0.3, 1.9) if dentro else -rnd.uniform(0.1, 0.9))
        z = rnd.uniform(-3.0, 0.4) if not dentro else rnd.choice((rnd.uniform(-3.1, -2.2), rnd.uniform(-0.4, 0.3)))
        s = rnd.uniform(0.07, 0.17)
        g.cbox(x, 0.03 + s * 0.45, z, s * 1.7, s * 0.9, s, tinta(rnd, rnd.choice((BLOCK, PLASTER, GREEN)), 0.1), rot=(rnd.uniform(-0.3, 0.3), rnd.uniform(0, 3), rnd.uniform(-0.3, 0.3)))
    # il puntello: qualcuno ha pensato che bastasse
    g.tube((-D + 0.32, 0.03, -2.75), (-D + 0.32, BACK - 0.1, -2.6), 0.05, WOOD, seg=7)
    g.box(-D + 0.2, -D + 0.44, 1.5, 1.62, -2.85, 0.25, WOOD)


def officina():
    r, col, P, g = nuovo('officina-ponchutov', 1)
    rnd = random.Random(136)
    guscio(g, P, r, col, rnd)
    insegna(g, r, col, rnd)
    ponte(g, r, col)
    motore(g, -2.3, 2.35, r, col)
    banco(g, r, col, rnd)
    angoli(g, r, col, rnd)
    omino(g, r, col)
    piazzale(g, r, col, rnd)
    macerie(g, rnd)
    P.make('officina', r, col)
    # i neon accesi
    L = fk.Part(7050)
    q = G(L)
    for x, z in ((-2.2, 1.6), (-6.0, 1.6), (-6.1, -1.3)):
        q.box(x - 0.55, x + 0.55, top(x) - 0.33, top(x) - 0.3, z - 0.025, z + 0.025, (0.95, 0.96, 0.88))
    L.make('luce_neon', r, col)
    for n, p in (('neon', (-2.2, 2.9, 1.6)), ('neon2', (-6.0, 2.7, 1.2))):
        gempty('punto_' + n, p, r, col)


# ================================================================ l'auto nel muro
VIA = ('ago-', 'freno-mano', 'leva', 'manovella', 'marcia-', 'pedale', 'radio-luce', 'stop')


def leggi(path):
    prima = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=path)
    bpy.context.view_layer.update()
    return [o for o in bpy.data.objects if o not in prima]


def schianto():
    r, col = fk.root('auto-schiantata')
    pezzi = leggi(os.path.join(BASE, 'berlina', 'berlina-banda.glb')) + leggi(os.path.join(BASE, 'berlina-scassata', 'berlina-scassata.glb'))
    buoni = []
    for o in pezzi:
        if o.type != 'MESH' or any(v in o.name for v in VIA) or o.name.startswith('col_'):
            continue
        su, p = '', o
        while p:
            su += p.name + ' '
            p = p.parent
        me = o.data.copy()
        me.transform(o.matrix_world)       # x avanti, -y è z del gioco, z su
        n = bpy.data.objects.new(o.name.split('.')[0], me)
        buoni.append((n, 'cofano' in su, 'baule' in su))
    for o in pezzi:
        bpy.data.objects.remove(o)
    lift = 0.06     # le molle sono andate: è seduta sulle ruote
    for o, cofano, baule in buoni:
        for v in o.data.vertices:
            x, y, z = v.co
            if cofano and x > 0.75:          # il cofano si è aperto e piegato a tenda
                d = x - 0.75
                z = z + 0.55 * min(d, 0.55) - 0.75 * max(0, d - 0.55)
                x = 0.75 + d * 0.72
            elif x > 0.95:                   # il muso è rientrato di mezzo metro, a fisarmonica
                d = x - 0.95
                x = 0.95 + d * 0.6 + 0.05 * math.sin(y * 7)
                z += 0.05 * math.sin(d * 13 + y * 3) + 0.07 * d
                y *= 1 + 0.05 * math.sin(d * 9)
            if baule and x < -1.2:           # il baule è saltato su
                z += 0.75 * (-1.2 - x)
            v.co = (x, y, z)
        o.data.transform(Matrix.Translation((-0.95, 0, lift)) @ Matrix.Rotation(-0.055, 4, 'Y') @ Matrix.Rotation(0.03, 4, 'X'))
        col.objects.link(o)
        o.parent = r
        if len(o.data.polygons) > 300:       # da ferma e da lontano bastano un terzo dei triangoli
            m = o.modifiers.new('meno', 'DECIMATE')
            m.ratio = 0.33
            bpy.context.view_layer.update()
            o.data = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get()))
            o.modifiers.clear()
    P = fk.Part(7100)
    g = G(P)
    for x, z, ry in ((-2.2, 0.74, 0), (-2.2, -0.74, 0), (0.12, 0.8, 0.35)):       # la quarta ruota se n'è andata
        vk.wheel(g.sub(Matrix.Translation((x, 0.31, z)) @ Matrix.Rotation(ry, 4, 'Y')), (0, 0, 0), 0.31, 0.18)
    vk.wheel(g.sub(Matrix.Translation((-1.2, 0.1, -2.1)) @ Matrix.Rotation(math.pi / 2, 4, 'X')), (0, 0, 0), 0.31, 0.18)
    # dentro l'officina il cofano fa da tavolino: tovaglia a quadri, bicchiere di tè, zuccheriera, panino
    y = 1.08
    for i in range(5):
        for j in range(5):
            g.box(0.14 + i * 0.09, 0.23 + i * 0.09, y, y + 0.012, -0.05 + j * 0.09, 0.04 + j * 0.09, RED if (i + j) % 2 else WHITE)
    g.tube((0.3, y + 0.012, 0.1), (0.3, y + 0.13, 0.1), 0.035, (0.62, 0.3, 0.1), seg=9)
    g.tube((0.3, y + 0.012, 0.1), (0.3, y + 0.06, 0.1), 0.043, STEEL, seg=9)
    g.tube((0.45, y + 0.012, 0.25), (0.45, y + 0.09, 0.25), 0.05, WHITE, seg=9)
    g.box(0.18, 0.32, y + 0.012, y + 0.05, 0.22, 0.34, (0.72, 0.52, 0.3))
    # il cartello appeso dietro dal padrone dell'officina
    g.box(-3.17, -3.14, 0.42, 0.78, -0.42, 0.42, WHITE)
    P.make('ruote', r, col)
    for k, t in enumerate(('PARCHEGGIO', 'CLIENTI')):
        scritta(t, 0.13, RED, -3.176, 0.68 - k * 0.15, 0, r, col, f'cartello{k}', yaw=math.pi)
    gcol('col_coda', -3.1, 0.0, 0, 0.95, -0.92, 0.92, r, col)
    gcol('col_abitacolo', -2.4, -0.5, 0.9, 1.5, -0.7, 0.7, r, col)
    gcol('col_muso', 0.0, 0.9, 0, 1.3, -0.95, 0.95, r, col)
    gempty('punto_fumo', (0.45, 0.95, -0.3), r, col)


def lamiere():
    """quattro lamiere saldate alla buona: fianchi, davanti al radiatore, dietro. Per l'auto della fuga"""
    r, col, P, g = nuovo('lamiere-fuga', 3)
    rnd = random.Random(5)

    def lastra(x0, x1, y0, y1, z0, z1, c):
        g.box(x0, x1, y0, y1, z0, z1, c)
        lungo = x1 - x0 > z1 - z0
        for k in range(6):       # i bulloni sul bordo
            t = (k % 3 + 0.5) / 3
            y = y0 + 0.05 if k < 3 else y1 - 0.05
            if lungo:
                x, s = x0 + (x1 - x0) * t, 1 if z0 > 0 else -1
                z = z1 if s > 0 else z0
                g.tube((x, y, z), (x, y, z + s * 0.018), 0.022, DARK, seg=6)
            else:
                z, s = z0 + (z1 - z0) * t, 1 if x0 > 0 else -1
                x = x1 if s > 0 else x0
                g.tube((x, y, z), (x + s * 0.018, y, z), 0.022, DARK, seg=6)
    for s in (-1, 1):
        t = sorted((s * 0.9, s * 0.93))
        lastra(-0.98, -0.02, 0.12, 0.62, *t, tinta(rnd, (0.45, 0.46, 0.46), 0.1))
        lastra(0.04, 0.86, 0.1, 0.6, *t, tinta(rnd, (0.5, 0.36, 0.27), 0.1))
    P.make('lamiere', r, col)


ASSETS = {'officina-ponchutov': officina, 'auto-schiantata': schianto, 'lamiere-fuga': lamiere}


def foto(cartella, nome, viste):
    s = bpy.context.scene
    m = bpy.data.materials.new('v')
    m.use_nodes = True
    nt = m.node_tree
    vc = nt.nodes.new('ShaderNodeVertexColor')
    nt.links.new(vc.outputs[0], nt.nodes['Principled BSDF'].inputs[0])
    for o in bpy.data.objects:
        if o.name.startswith('col_'):
            o.hide_render = True
        elif o.type == 'MESH':
            o.data.materials.clear()
            o.data.materials.append(m)
    w = s.world = bpy.data.worlds.new('w')
    w.use_nodes = True
    w.node_tree.nodes['Background'].inputs[0].default_value = (0.6, 0.65, 0.72, 1)
    li = bpy.data.objects.new('sole', bpy.data.lights.new('sole', 'SUN'))
    li.data.energy, li.rotation_euler = 2.2, (0.7, 0.35, 0.4)
    s.collection.objects.link(li)
    cam = s.camera = bpy.data.objects.new('cam', bpy.data.cameras.new('cam'))
    s.collection.objects.link(cam)
    s.render.engine = 'BLENDER_EEVEE'
    s.view_settings.view_transform = 'Standard'
    s.render.resolution_x, s.render.resolution_y = 960, 600
    for i, (da, a, lens) in enumerate(viste):
        f = lambda p: Vector((p[0], -p[2], p[1]))
        cam.location, cam.data.lens = f(da), lens
        cam.rotation_euler = (f(a) - f(da)).to_track_quat('-Z', 'Y').to_euler()
        s.render.filepath = os.path.join(cartella, f'{nome}-{i}.png')
        bpy.ops.render.render(write_still=True)


VISTE = {
    'officina-ponchutov': [((11, 4, 6), (-2, 1.6, 0), 35), ((1.5, 2.0, 0.8), (-7, 1.1, 0.6), 18)],
    'auto-schiantata': [((-5.5, 2.6, 4), (-1.2, 0.6, 0), 35), ((3.2, 1.9, 1.6), (0, 0.8, 0), 30)],
    'lamiere-fuga': [((3, 2, 4), (0, 0.3, 0), 40)],
}


def main():
    argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    cart = None
    if '--foto' in argv:
        i = argv.index('--foto')
        cart = argv[i + 1]
        del argv[i:i + 2]
    import logging
    logging.disable(logging.INFO)
    for aid in argv or ASSETS:
        fk.new_file()
        ASSETS[aid]()
        fk.lay_out()
        fk.export_all(os.path.join(BASE, aid), aid)
        tri = sum(len(p.vertices) - 2 for o in bpy.data.objects if o.type == 'MESH' and not o.name.startswith('col_') for p in o.data.polygons)
        print('FATTO', aid, tri, 'triangoli')
        if cart:
            foto(cart, aid, VISTE[aid])


main()
