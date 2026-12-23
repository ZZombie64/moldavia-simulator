# Le quattro case che mancavano (docs/mappa/villette/README.md, n. 3–6; Phil, 23 dicembre): qui c'è solo quello che cambia
# fuori rispetto alle tre di case.py, più il primo piano grezzo. Dentro le stanze sono le stesse: così porta, finestrella,
# botola, stufa, famiglia e milizia funzionano senza regole nuove.
#   casa-funzionario   mattoni rossi, angoli e colonne bianche, frontone, inferriate, balcone di cemento sul fianco
#   casa-vignaiolo     calce bianca, tetto di canne, la pergola sopra la porta
#   casa-meccanico     mattoni silicati grigi, tetto di eternit, pensilina di ferro
#   casa-cantiere      sopra, dove ci sarebbe il tetto, il primo piano di mattoni a vista: finestre vuote, pilastri coi
#                      ferri, un telo. L'apertura a x 0,5…1,5 sul lato -z dà sul ponteggio (annessi.py)
import math, random
from mathutils import Matrix
from arsenale import G
import vk
from vk import gcol, cols_box, wall, slab, tri
import casa as C
N, ND, NL, DX, DZ, T, FL, CEIL = C.N, C.ND, C.NL, C.DX, C.DZ, C.T, C.FL, C.CEIL
BRICKS = (C.BRICK, (0.56, 0.27, 0.18), (0.66, 0.34, 0.24), (0.6, 0.31, 0.22))
VINE = (0.24, 0.4, 0.16)


def tinta(rnd, c, a, b):
    """lo stesso colore un po' più chiaro o più scuro"""
    q = rnd.uniform(a, b)
    return tuple(v * q for v in c)


def corsi(g, davanti, dietro, lato_s, lato_d, passo, malta):
    """le file di mattoni: i corsi di malta sulle quattro facce"""
    y = FL + passo
    while y < CEIL - 0.05:
        for x0, x1, hh in ((DX, DX + 0.006, davanti), (-DX - 0.006, -DX, dietro)):
            for a, b, s0, s1 in vk.split_wall(-DZ, DZ, y, y + 0.02, hh):
                g.box(x0, x1, s0, s1, a, b, malta)
        for z0, z1, hh in ((-DZ - 0.006, -DZ, lato_s), (DZ, DZ + 0.006, lato_d)):
            for a, b, s0, s1 in vk.split_wall(-DX, DX, y, y + 0.02, hh):
                g.box(a, b, s0, s1, z0, z1, malta)
        y += passo


def inferriate(g, davanti, dietro, lato_s, lato_d):
    """le sbarre bianche a raggiera alle finestre del funzionario"""
    c = (0.82, 0.82, 0.78)
    def grata(P, a0, a1, y0, y1):
        for k in range(7):
            a = a0 + (a1 - a0) * k / 6
            g.tube(P((a0 + a1) / 2, y0), P(a, y1), 0.012, c, seg=4)
        for p, q in ((P(a0, y0), P(a1, y0)), (P(a0, y1), P(a1, y1)), (P(a0, y0), P(a0, y1)), (P(a1, y0), P(a1, y1))):
            g.tube(p, q, 0.014, c, seg=4)
    for plane, hh in ((DX + 0.07, davanti), (-DX - 0.07, dietro)):
        for h in hh:
            if h[3] - h[2] < 1.5 and h[2] > 0.5 and h[3] < CEIL:
                grata(lambda a, y, q=plane: (q, y, a), *h)
    for plane, hh in ((-DZ - 0.07, lato_s), (DZ + 0.07, lato_d)):
        for h in hh:
            grata(lambda a, y, q=plane: (a, y, q), *h)


def gradini(g, r, col, color=C.CONC):
    g.box(DX + 1.2, DX + 1.5, 0.0, 0.4, -0.8, 0.8, color)
    g.box(DX + 1.5, DX + 1.8, 0.0, 0.2, -0.8, 0.8, color)
    gcol('col_gradino1', DX + 1.2, DX + 1.5, 0.0, 0.4, -0.8, 0.8, r, col)
    gcol('col_gradino2', DX + 1.5, DX + 1.8, 0.0, 0.2, -0.8, 0.8, r, col)


def ingresso(nome, g, gl, R, r, col):
    w = 1.6 if nome == 'casa-funzionario' else 1.2
    g.box(DX, DX + 1.2, 0.0, FL, -w, w, C.CONC)
    gcol('col_portico', DX, DX + 1.2, 0.0, FL, -w, w, r, col)
    gradini(g, r, col)
    if nome == 'casa-funzionario':
        g.box(DX, DX + 1.2, FL, FL + 0.012, -w, w, (0.5, 0.2, 0.16))  # le piastrelle rosse
        for z in (-1.35, 1.35):  # le colonne
            g.box(DX + 0.8, DX + 1.16, FL, FL + 0.16, z - 0.18, z + 0.18, C.WHITE_D)
            g.tube((DX + 0.98, FL + 0.16, z), (DX + 0.98, FL + 2.3, z), 0.125, C.WHITE, seg=12)
            g.box(DX + 0.8, DX + 1.16, FL + 2.3, FL + 2.42, z - 0.18, z + 0.18, C.WHITE_D)
            gcol(f'col_colonna{z > 0}', DX + 0.84, DX + 1.12, FL, FL + 2.4, z - 0.14, z + 0.14, r, col)
        y = FL + 2.42
        g.box(DX, DX + 1.3, y, y + 0.16, -1.75, 1.75, C.WHITE)
        for s in (-1, 1):
            slab(R, [(DX, y + 0.16, s * 1.85), (DX + 1.36, y + 0.16, s * 1.85), (DX + 1.36, y + 0.8, 0), (DX, y + 0.8, 0)], 0.05, ND)
        tri(g.P, [(DX + 1.25, y + 0.14, -1.72), (DX + 1.25, y + 0.14, 1.72), (DX + 1.25, y + 0.74, 0)], C.WHITE_D)
        g.tube((DX + 1.24, y + 0.36, 0), (DX + 1.28, y + 0.36, 0), 0.15, (0.72, 0.56, 0.22), seg=14)  # lo stemma d'ottone
        balcone(g, r, col)
    elif nome == 'casa-vignaiolo':
        # la pergola sopra la porta: quattro pali storti, le stanghe, le foglie e i grappoli
        rnd = random.Random(77)
        for x in (DX + 1.12,):
            for z in (-1.12, 1.12):
                g.tube((x, FL, z), (x + 0.04, FL + 2.25, z * 1.04), 0.05, C.WOOD, seg=6)
                gcol(f'col_palo{z > 0}', x - 0.06, x + 0.08, FL, FL + 2.2, z - 0.07, z + 0.07, r, col)
        for k in range(5):
            z = -1.3 + k * 0.65
            g.tube((DX - 0.02, FL + 2.42, z), (DX + 1.45, FL + 2.26, z), 0.03, C.WOOD_D, seg=5)
        for x in (DX + 0.4, DX + 1.18):
            g.tube((x, FL + 2.36, -1.45), (x, FL + 2.33, 1.45), 0.035, C.WOOD, seg=5)
        for k in range(46):
            x, z = DX + rnd.uniform(0.05, 1.45), rnd.uniform(-1.5, 1.5)
            c = tinta(rnd, VINE, 0.8, 1.25)
            g.blob(x, FL + 2.45 + rnd.uniform(-0.06, 0.08), z, 0.17, 0.035, 0.17, c, seg=6, rings=3)
        for k in range(9):
            x, z = DX + rnd.uniform(0.2, 1.3), rnd.uniform(-1.3, 1.3)
            for j in range(4):
                g.blob(x, FL + 2.3 - j * 0.05, z, 0.055 - j * 0.01, 0.04, 0.055 - j * 0.01, (0.26, 0.1, 0.24), seg=6, rings=3)
        g.box(DX + 0.12, DX + 0.45, FL + 0.38, FL + 0.43, 0.6, 1.1, C.WOOD_L)
        for z in (0.65, 1.05):
            g.box(DX + 0.15, DX + 0.42, FL, FL + 0.38, z - 0.03, z + 0.03, C.WOOD_D)
    elif nome == 'casa-meccanico':
        # la pensilina di lamiera sui tiranti, la ruota appesa col numero di telefono
        slab(R, [(DX, FL + 2.62, -1.3), (DX, FL + 2.62, 1.3), (DX + 1.35, FL + 2.36, 1.3), (DX + 1.35, FL + 2.36, -1.3)], 0.03, N)
        for z in (-1.1, 1.1):
            g.tube((DX, FL + 3.1, z), (DX + 1.25, FL + 2.38, z), 0.015, C.IRON, seg=4)
        vk.ring(g, (DX + 0.09, FL + 1.55, 1.45), 0.27, 0.085, (0.1, 0.1, 0.1), 'x', 14, 6)
        g.tube((DX + 0.05, FL + 1.55, 1.45), (DX + 0.12, FL + 1.55, 1.45), 0.17, (0.62, 0.62, 0.64), seg=10)
        for k in range(3):  # la ringhiera di tubi
            g.tube((DX + 0.05, FL + 0.3 * (k + 1), -1.16), (DX + 1.15, FL + 0.3 * (k + 1), -1.16), 0.018, C.METAL, seg=5)
        g.tube((DX + 1.15, FL, -1.16), (DX + 1.15, FL + 0.95, -1.16), 0.025, C.METAL, seg=5)
        gcol('col_ringhiera_fuori', DX, DX + 1.2, FL, FL + 0.92, -1.2, -1.12, r, col)
    else:  # il cantiere: due blocchi al posto della ringhiera e un'asse
        for k in range(3):
            g.box(DX + 0.1, DX + 0.5, FL + k * 0.2, FL + k * 0.2 + 0.19, 0.75, 1.1, C.CONC if k % 2 else C.STONE)


def balcone(g, r, col):
    """il balcone di cemento coi balaustri, sul fianco a -z: solo da vedere"""
    z0, z1, y = -DZ - 1.1, -DZ, CEIL
    g.box(-1.7, 1.7, y - 0.16, y, z0, z1, C.WHITE_D)
    for x in (-1.35, 1.35):
        for k in range(3):
            g.box(x - 0.1, x + 0.1, y - 0.16 - 0.15 * (k + 1), y - 0.16 - 0.15 * k, z1 - 0.75 + 0.24 * k, z1, C.WHITE)
    for a, b, c, d in ((-1.7, 1.7, z0, z0 + 0.12), (-1.7, -1.58, z0, z1), (1.58, 1.7, z0, z1)):
        g.box(a, b, y + 0.78, y + 0.9, c, d, C.WHITE)
    posti = [(-1.5 + k * 0.25, z0 + 0.06) for k in range(13)] + [(s * 1.64, z0 + 0.3 + k * 0.25) for s in (-1, 1) for k in range(3)]
    for x, z in posti:
        for a, b, w0, w1 in ((0.0, 0.3, 0.035, 0.065), (0.3, 0.62, 0.065, 0.03), (0.62, 0.78, 0.03, 0.05)):
            g.tube((x, y + a, z), (x, y + b, z), w0, C.WHITE, r1=w1, seg=7)
    gcol('col_balcone', -1.7, 1.7, y - 0.16, y + 0.9, z0, z1, r, col)
    g.box(-0.5, 0.5, y, y + 1.95, z1 - 0.05, z1 - 0.01, C.WHITE)  # la porta a vetri
    for a, b in ((-0.42, -0.04), (0.04, 0.42)):
        g.box(a, b, y + 0.5, y + 1.85, z1 - 0.06, z1 - 0.045, (0.2, 0.26, 0.3))


def falda(nome, R, gr, r, col, s, xe, ye, ridge, pitch):
    """una falda di canne (vignaiolo) o di eternit (meccanico)"""
    O, L = C.OVER, math.hypot(xe, ridge - ye)
    canne = nome == 'casa-vignaiolo'
    th = 0.24 if canne else 0.05
    slab(R, [(s * xe, ye, -DZ - O), (s * xe, ye, DZ + O), (0, ridge, DZ + O), (0, ridge, -DZ - O)], th, N)
    M = Matrix.Translation((s * xe / 2, (ye + ridge) / 2, 0)) @ Matrix.Rotation(-s * pitch, 4, 'Z')
    q = gr.sub(M)
    rnd = random.Random(5)
    if canne:  # i mazzi di canne a strati, il bordo spettinato
        for k in range(7):
            x = s * (L / 2 - (k + 0.5) * L / 7)
            for j in range(26):
                z = -DZ - O + (j + 0.5) * (2 * DZ + 2 * O) / 26
                q.box(x - L / 13, x + L / 13 + s * rnd.uniform(-0.03, 0.05), 0.0, 0.03 + rnd.uniform(0, 0.025), z - 0.2, z + 0.2,
                      (N, ND, NL)[(j * 5 + k) % 3])
        for j in range(60):
            z = -DZ - O + (j + 0.5) * (2 * DZ + 2 * O) / 60
            q.box(*sorted((s * L / 2, s * (L / 2 + rnd.uniform(0.02, 0.12)))), -0.2, 0.0, z - 0.07, z + 0.07, ND if j % 2 else N)
    else:  # le onde
        m = 54
        for j in range(m):
            z = -DZ - O + (j + 0.5) * (2 * DZ + 2 * O) / m
            q.tube((-L / 2, 0.0, z), (L / 2, 0.0, z), 0.045, NL if j % 2 else N, seg=6)
        for k in range(1, 4):
            q.box(-L / 2 + k * L / 4 - 0.012, -L / 2 + k * L / 4 + 0.012, 0.0, 0.055, -DZ - O, DZ + O, ND)
    cols_box(f'col_tetto{"d" if s > 0 else "s"}', (s * xe / 2, (ye + ridge) / 2 - 0.06, 0.0), (L, 0.12, 2 * DZ + 2 * O), r, col, rz=-s * pitch)


def piano_grezzo(g, r, col):
    """il primo piano da finire: mattoni a vista, finestre vuote, pilastri coi ferri, il telo sull'angolo"""
    y0 = CEIL
    rnd = random.Random(31)
    g.box(-DX - 0.06, DX + 0.06, y0 - 0.2, y0, -DZ - 0.06, -DZ, C.CONC)  # il bordo del solaio
    g.box(-DX - 0.06, DX + 0.06, y0 - 0.2, y0, DZ, DZ + 0.06, C.CONC)
    g.box(-DX - 0.06, -DX, y0 - 0.2, y0, -DZ, DZ, C.CONC)
    g.box(DX, DX + 0.06, y0 - 0.2, y0, -DZ, DZ, C.CONC)
    H = 1.95
    fin = lambda a, b: (a, b, y0 + 0.85, y0 + 1.95)
    muri = (('x', DX - T, DX, -DZ, DZ, [fin(-3.3, -2.1), fin(-0.6, 0.6), fin(2.1, 3.3)], 'fuori_d'),
            ('x', -DX, -DX + T, -DZ, DZ, [fin(-3.3, -2.1), fin(2.1, 3.3)], 'fuori_t'),
            ('z', -DZ, -DZ + T, -DX + T, DX - T, [(0.5, 1.5, y0, y0 + 1.95)], 'fuori_s'),
            ('z', DZ - T, DZ, -DX + T, DX - T, [fin(-1.0, 0.2)], 'fuori_g'))
    for axis, t0, t1, a0, a1, hh, name in muri:
        wall(g, axis, t0, t1, a0, a1, y0, y0 + H, hh, C.BRICK, r=r, col=col, name=name)
        # i mattoni: i corsi di malta e la cima a dente, dove si è smesso
        for f in (t0 - 0.006, t1):
            y = y0 + 0.17
            while y < y0 + H:
                for a, b, s0, s1 in vk.split_wall(a0, a1, y, y + 0.022, hh):
                    g.box(f, f + 0.006, s0, s1, a, b, (0.62, 0.58, 0.52)) if axis == 'x' else g.box(a, b, s0, s1, f, f + 0.006, (0.62, 0.58, 0.52))
                y += 0.17
        a = a0
        while a < a1 - 0.1:
            n = rnd.randrange(0, 4)
            b = min(a + 0.5, a1)
            for k in range(n):
                q = (y0 + H + k * 0.15, y0 + H + k * 0.15 + 0.14)
                g.box(t0, t1, *q, a, b - 0.01, rnd.choice(BRICKS)) if axis == 'x' else g.box(a, b - 0.01, *q, t0, t1, rnd.choice(BRICKS))
            a = b
        for h in hh:  # l'architrave di cemento
            q = (y0 + 1.95, y0 + 2.12)
            g.box(t0 - 0.01, t1 + 0.01, *q, h[0] - 0.2, h[1] + 0.2, C.CONC) if axis == 'x' else g.box(h[0] - 0.2, h[1] + 0.2, *q, t0 - 0.01, t1 + 0.01, C.CONC)
    for x in (-DX + 0.17, DX - 0.17):  # i pilastri coi ferri
        for z in (-DZ + 0.17, 0.0 if x > 0 else -1.2, DZ - 0.17):
            g.box(x - 0.18, x + 0.18, y0, y0 + 2.3, z - 0.18, z + 0.18, C.CONC)
            for a in (-0.11, 0.11):
                for b in (-0.11, 0.11):
                    g.tube((x + a, y0 + 2.3, z + b), (x + a + rnd.uniform(-0.07, 0.07), y0 + 3.0 + rnd.uniform(-0.1, 0.25), z + b + rnd.uniform(-0.07, 0.07)),
                           0.012, C.RUST, seg=4)
    # il telo azzurro sull'angolo davanti a +z, tirato fra il muro e due pali
    tarp = (0.2, 0.38, 0.6)
    pts = lambda i, j: (0.6 + i * 0.62, y0 + 2.42 - 0.07 * math.sin(i * 0.9) - 0.1 * math.sin(j * 1.1) - i * 0.03, 2.75 + j * 0.42)
    for i in range(5):
        for j in range(5):
            slab(g.P, [pts(i, j), pts(i, j + 1), pts(i + 1, j + 1), pts(i + 1, j)], 0.02, tuple(v * (0.92 + 0.08 * ((i + j) % 2)) for v in tarp))
    for z in (2.8, 4.6):
        g.tube((0.66, y0, z), (0.66, y0 + 2.36, z), 0.04, C.WOOD_L, seg=6)
        gcol(f'col_palo_telo{z > 3}', 0.62, 0.7, y0, y0 + 2.3, z - 0.04, z + 0.04, r, col)
