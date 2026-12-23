# Le case delle villette (docs/design.md, «Le villette»): tre tipi sulla stessa impronta 10 (z) × 8 (x), con le stesse
# finestre, la stessa porta e lo stesso buco della botola. La cantina è a parte (cantine.py): ogni casa può avere la sua.
# Coordinate del gioco: x avanti, y su, z; origine a terra al centro. Pavimento a 0,6, soffitta a 3,3.
#   casetta            tetto di tegole a 38°, veranda a vetri davanti, timpani di assi. In fondo al corridoio la scala a
#                      due rampe (42°) col pianerottolo a metà: porta alla soffitta delle cianfrusaglie.
#   casa-soffitta      tetto di lamiera e soffitta abitata (soffitta.py); angoli di mattoni, balconcino sul fianco.
#   casa-portico       la casa di paese: tetto a quattro falde, portico di legno (la prispa) su tutto il davanti. Dentro
#                      l'ingresso, la cucina grande dietro e la camera; niente soffitta.
#   casa-funzionario   (nuove.py) mattoni rossi, colonne bianche, balcone di cemento; dentro è la casa con la soffitta.
#   casa-vignaiolo     (nuove.py) casa bassa imbiancata col tetto di canne; dentro è la casa col portico.
#   casa-meccanico     (nuove.py) mattoni silicati e tetto di eternit; dentro è la casetta.
#   casa-cantiere      (nuove.py) sotto la casetta, sopra il primo piano grezzo: mattoni a vista, ferri, niente tetto.
# Colori: colore_muro, colore_tetto, colore_legno (imposte, trafori, colonne), colore_dentro (la fascia dipinta alle pareti).
import math, random, builtins
from mathutils import Matrix
from arsenale import G, gempty, tagged
import vk
from vk import gcol, cols_box, wall, slab
import casa as C
import soffitta
import nuove
fk = builtins.fk
N, ND, NL, DX, DZ, T, FL, CEIL = C.N, C.ND, C.NL, C.DX, C.DZ, C.T, C.FL, C.CEIL
IW = C.WHITE_IN
PT = 0.06
# la scala della casetta: x di cima e piede delle rampe, il pianerottolo, z del vano e del divisorio
SC = dict(x0=-DX + T, xm=-2.75, x1=-1.25, z0=-0.64, zm=0.46, z1=1.6, ym=1.95)


def lesena(g, x, z, y0, y1, color, step=0.0, alt=None):
    """la fascia sullo spigolo della casa; con step sono conci alternati"""
    sx, sz = (1 if x > 0 else -1), (1 if z > 0 else -1)
    y, k = y0, 0
    while y < y1 - 0.01:
        h = min(step or y1 - y0, y1 - y)
        w = 0.42 if not step or k % 2 else 0.28
        c = color if not alt or k % 2 else alt
        a, b = sorted((x + sx * 0.035, x - sx * w))
        p, q = sorted((z + sz * 0.035, z - sz * w))
        g.box(a, b, y, y + h - (0.02 if step else 0), *sorted((z, z + sz * 0.035)), c)
        g.box(*sorted((x, x + sx * 0.035)), y, y + h - (0.02 if step else 0), p, q, c)
        y += h
        k += 1


def assi_timpano(gl, zs, y0, top, holes, n=34):
    """il timpano rivestito di assi in piedi, con le punte tagliate sotto"""
    s = 1 if zs > 0 else -1
    for k in range(n):
        a, b = -DX + 2 * DX * k / n, -DX + 2 * DX * (k + 1) / n
        t = top((a + b) / 2)
        for p, q, s0, s1 in vk.split_wall(a, b, y0 - (0.08 if k % 2 else 0.0), t, holes):
            gl.box(p + 0.008, q - 0.008, s0, s1, *sorted((zs, zs + s * (0.03 if k % 2 else 0.04))), N if k % 2 else NL)


def gradini(g, r, col, color=C.CONC):
    g.box(DX + 1.2, DX + 1.5, 0.0, 0.4, -0.8, 0.8, color)
    g.box(DX + 1.5, DX + 1.8, 0.0, 0.2, -0.8, 0.8, color)
    gcol('col_gradino1', DX + 1.2, DX + 1.5, 0.0, 0.4, -0.8, 0.8, r, col)
    gcol('col_gradino2', DX + 1.5, DX + 1.8, 0.0, 0.2, -0.8, 0.8, r, col)


def veranda(g, gl, gv, gr, R, r, col):
    """la veranda a vetri della casetta: zoccolo di assi, vetrate a quadretti, il frontone col sole"""
    x0, x1, w, b = DX, DX + 1.2, 1.4, 0.5
    g.box(x0, x1, 0.0, FL, -w, w, C.CONC)
    gcol('col_portico', x0, x1, 0.0, FL, -w, w, r, col)
    gradini(g, r, col)
    top = FL + 2.2
    for z in (-w, w):  # i fianchi
        s = 1 if z > 0 else -1
        gl.box(x0, x1, FL, FL + 0.85, *sorted((z, z - s * 0.05)), N)
        for k in range(8):
            gl.box(x0 + 0.05 + k * 0.145, x0 + 0.15 + k * 0.145, FL + 0.06, FL + 0.8, *sorted((z, z + s * 0.015)), NL)
        gv.box(x0 + 0.05, x1 - 0.05, FL + 0.85, top - 0.05, z - s * 0.03 - 0.005, z - s * 0.03 + 0.005, C.GLASS)
        for k in range(4):
            xx = x0 + 0.03 + k * (1.14 / 3)
            g.box(xx - 0.02, xx + 0.02, FL + 0.85, top, *sorted((z, z - s * 0.05)), C.WHITE)
        for y in (FL + 0.87, FL + 1.3, FL + 1.75, top - 0.03):
            g.box(x0, x1, y - 0.02, y + 0.02, *sorted((z, z - s * 0.05)), C.WHITE)
        gcol(f'col_veranda{s}', x0, x1, FL, top, *sorted((z, z - s * 0.06)), r, col)
        # il davanti, ai lati dell'entrata
        a, c = sorted((z, s * b))
        gl.box(x1 - 0.05, x1, FL, FL + 0.85, a, c, N)
        gl.box(x1, x1 + 0.015, FL + 0.12, FL + 0.74, a + 0.12, c - 0.12, NL)
        gv.box(x1 - 0.035, x1 - 0.025, FL + 0.85, top - 0.05, a, c, C.GLASS)
        for k in range(4):
            zz = a + k * (c - a) / 3
            g.box(x1 - 0.05, x1, FL + 0.85, top, zz - 0.02, zz + 0.02, C.WHITE)
        for y in (FL + 0.87, FL + 1.3, FL + 1.75, top - 0.03):
            g.box(x1 - 0.05, x1, y - 0.02, y + 0.02, a, c, C.WHITE)
        gl.box(x1 - 0.08, x1 + 0.03, FL, top, s * b - 0.05, s * b + 0.05, ND)
        gcol(f'col_vetrata{s}', x1 - 0.06, x1, FL, top, a, c, r, col)
    gl.box(x1 - 0.06, x1 + 0.03, top, top + 0.14, -w - 0.03, w + 0.03, N)
    # il tetto a due falde della veranda, col frontone
    e, k = top + 0.1, 0.55
    for s in (-1, 1):
        slab(R, [(x0, e, s * (w + 0.2)), (x1 + 0.25, e, s * (w + 0.2)), (x1 + 0.25, e + k, 0), (x0, e + k, 0)], 0.05, ND)
    m = 12
    for i in range(m):
        a, c = -w + 2 * w * i / m, -w + 2 * w * (i + 1) / m
        gl.box(x1 - 0.02, x1 + 0.02, top + 0.1, top + 0.1 + max(0.03, k * (1 - abs(a + c) / 2 / w) - 0.04), a + 0.005, c - 0.005,
               N if i % 2 else NL)
    for i in range(7):  # il sole intagliato
        a = math.pi * i / 6
        g.tube((x1 + 0.03, top + 0.17, 0), (x1 + 0.03, top + 0.17 + 0.24 * math.sin(a), 0.34 * math.cos(a)), 0.014, C.WHITE, seg=4)
    g.tube((x1 + 0.02, top + 0.17, 0), (x1 + 0.05, top + 0.17, 0), 0.09, C.WHITE, seg=10)
    g.box(x0 + 0.1, x0 + 0.42, FL, FL + 0.45, 0.62, 1.3, C.WOOD)  # la panca, gli stivali
    for z in (-1.15, -1.0):
        g.box(x0 + 0.12, x0 + 0.38, FL, FL + 0.08, z, z + 0.1, (0.12, 0.13, 0.12))
        g.box(x0 + 0.12, x0 + 0.23, FL, FL + 0.32, z, z + 0.1, (0.12, 0.13, 0.12))


def tettoia(g, gl, R, r, col):
    """l'ingresso della casa con la soffitta: muretti di mattoni, due pali torniti, la tettoia"""
    g.box(DX, DX + 1.2, 0.0, FL, -1.1, 1.1, C.CONC)
    gcol('col_portico', DX, DX + 1.2, 0.0, FL, -1.1, 1.1, r, col)
    gradini(g, r, col)
    for s in (-1, 1):
        for k in range(5):
            g.box(DX, DX + 1.2, FL + k * 0.14, FL + k * 0.14 + 0.125, *sorted((s * 1.1, s * 0.96)), C.BRICK if k % 2 else (0.56, 0.27, 0.18))
        g.box(DX, DX + 1.24, FL + 0.7, FL + 0.76, *sorted((s * 1.14, s * 0.92)), C.CONC)
        gcol(f'col_muretto{s}', DX, DX + 1.2, FL, FL + 0.76, *sorted((s * 1.1, s * 0.96)), r, col)
        z = s * 1.03
        for y0, y1, w in ((0.76, 1.0, 0.07), (1.0, 1.08, 0.095), (1.08, 2.0, 0.055), (2.0, 2.08, 0.095), (2.08, 2.4, 0.07)):
            gl.tube((DX + 1.08, FL + y0, z), (DX + 1.08, FL + y1, z), w, N if w < 0.09 else NL, seg=8)
    slab(R, [(DX + 1.4, FL + 2.38, -1.35), (DX + 1.4, FL + 2.38, 1.35), (DX, FL + 2.75, 1.35), (DX, FL + 2.75, -1.35)], 0.05, ND)
    gl.box(DX + 1.34, DX + 1.38, FL + 2.2, FL + 2.36, -1.3, 1.3, N)
    for k in range(13):
        gl.box(DX + 1.335, DX + 1.385, FL + 2.12, FL + 2.2, -1.25 + k * 0.2, -1.15 + k * 0.2, ND)


def balconcino(g, gl, r, col):
    """il balcone di legno sotto il timpano, sul fianco a -z: solo da vedere"""
    z0, z1, y = -DZ - 0.95, -DZ, CEIL
    g.box(-1.5, 1.5, y - 0.1, y, z0, z1, C.WOOD)
    for x in (-1.3, 0.0, 1.3):
        g.tube((x, y - 0.95, z1), (x, y - 0.1, z0 + 0.15), 0.045, C.WOOD_D, seg=5)
    for a, b, c, d in ((-1.5, 1.5, z0, z0 + 0.05), (-1.5, -1.45, z0, z1), (1.45, 1.5, z0, z1)):
        gl.box(a, b, y + 0.86, y + 0.94, c, d, N)
        gl.box(a, b, y + 0.08, y + 0.13, c, d, N)
    for k in range(15):  # le assi traforate
        x = -1.4 + k * 0.2
        gl.box(x - 0.065, x + 0.065, y + 0.1, y + 0.86, z0 + 0.01, z0 + 0.035, NL if k % 2 else N)
    for k in range(4):
        z = z0 + 0.2 + k * 0.2
        for x in (-1.48, 1.46):
            gl.box(x, x + 0.025, y + 0.1, y + 0.86, z - 0.06, z + 0.06, NL if k % 2 else N)
    gcol('col_balcone', -1.5, 1.5, y - 0.1, y + 0.94, z0, z1, r, col)


def prispa(g, gl, r, col):
    """il portico della casa di paese: pavimento di assi, colonne intagliate, balaustra, i vasi"""
    x1, w = DX + 1.2, DZ
    g.box(DX, x1, 0.0, FL - 0.05, -w, w, C.STONE)
    g.box(DX, x1 + 0.04, FL - 0.05, FL, -w, w, (0.5, 0.35, 0.22))
    for k in range(6):
        g.box(DX + 0.2 * k, DX + 0.2 * k + 0.008, FL, FL + 0.003, -w, w, C.WOOD_D)
    gcol('col_portico', DX, x1, 0.0, FL, -w, w, r, col)
    gradini(g, r, col)
    xc = x1 - 0.08
    pali = (-4.9, -3.3, -2.05, -0.85, 0.85, 2.05, 3.3, 4.9)
    for z in pali:
        for y0, y1, q in ((0.0, 0.85, 0.075), (0.85, 0.95, 0.1), (0.95, 1.25, 0.055), (1.25, 1.33, 0.085), (1.33, 2.1, 0.055), (2.1, 2.2, 0.1)):
            gl.tube((xc, FL + y0, z), (xc, FL + y1, z), q, NL if q > 0.08 else N, seg=8)
        for s in (-1, 1):  # le mensoline ad arco
            if abs(z + s * 0.4) < w:
                for k in range(3):
                    gl.box(xc - 0.03, xc + 0.03, FL + 2.2 - 0.12 * (3 - k), FL + 2.5, z + s * (0.05 + k * 0.12) - 0.06, z + s * (0.05 + k * 0.12) + 0.06, N)
    gl.box(xc - 0.05, xc + 0.05, FL + 2.36, FL + 2.52, -w, w, ND)
    for a, b in zip(pali, pali[1:]):  # la balaustra di assi traforate, aperta davanti alla porta
        if a < 0 < b:
            continue
        gl.box(xc - 0.04, xc + 0.04, FL + 0.78, FL + 0.85, a, b, NL)
        gl.box(xc - 0.03, xc + 0.03, FL + 0.08, FL + 0.13, a, b, N)
        n = int((b - a) / 0.19)
        for k in range(n):
            z = a + (k + 0.5) * (b - a) / n
            gl.box(xc - 0.012, xc + 0.012, FL + 0.13, FL + 0.78, z - 0.06, z + 0.06, N if k % 2 else ND)
            g.box(xc - 0.014, xc + 0.014, FL + 0.42, FL + 0.5, z - 0.02, z + 0.02, C.WHITE)
        gcol(f'col_balaustra{round(a * 10)}', xc - 0.05, xc + 0.05, FL, FL + 0.85, a, b, r, col)
    for s in (-1, 1):
        gl.box(DX, x1, FL + 0.78, FL + 0.85, *sorted((s * w, s * (w - 0.08))), NL)
        for k in range(6):
            gl.box(DX + 0.06 + k * 0.19, DX + 0.18 + k * 0.19, FL + 0.08, FL + 0.78, *sorted((s * w, s * (w - 0.03))), N if k % 2 else ND)
        gcol(f'col_fianco{s}', DX, x1, FL, FL + 0.85, *sorted((s * w, s * (w - 0.08))), r, col)
    g.box(DX + 0.06, DX + 0.4, FL + 0.4, FL + 0.45, 3.45, 4.75, C.WOOD)  # la panca lunga
    for z in (3.55, 4.65):
        g.box(DX + 0.1, DX + 0.36, FL, FL + 0.4, z - 0.04, z + 0.04, C.WOOD_D)
    rnd = random.Random(1201)
    for z in (-4.6, -4.2, -1.75, 1.75):  # i gerani nelle latte
        g.tube((DX + 0.25, FL, z), (DX + 0.25, FL + 0.24, z), 0.12, rnd.choice(((0.7, 0.2, 0.15), (0.2, 0.4, 0.55), (0.75, 0.62, 0.25))), r1=0.14, seg=9)
        for k in range(6):
            a = k * 1.05
            g.blob(DX + 0.25 + 0.09 * math.cos(a), FL + 0.36 + 0.05 * (k % 3), z + 0.09 * math.sin(a), 0.08, 0.08, 0.08, (0.2, 0.42, 0.18), seg=6, rings=4)
            g.blob(DX + 0.25 + 0.13 * math.cos(a), FL + 0.45 + 0.05 * (k % 3), z + 0.13 * math.sin(a), 0.035, 0.035, 0.035, (0.85, 0.15, 0.18), seg=5, rings=3)


def scala_doppia(g, r, col, grezza=False):
    """la scala della casetta: due rampe a 42° attorno a un divisorio, il pianerottolo contro il muro dietro"""
    x0, xm, x1, z0, zm, z1, ym = (SC[k] for k in ('x0', 'xm', 'x1', 'z0', 'zm', 'z1', 'ym'))
    d = 0.03
    n = 7
    for rampa, (xa, xb, ya, yb, za, zb) in enumerate(((x1, xm, FL, ym, z0, zm - d), (xm, x1, ym, CEIL, zm + d, z1))):
        s = 1 if xb > xa else -1
        for k in range(n):
            a, b = xa + (xb - xa) * k / n, xa + (xb - xa) * (k + 1) / n
            y = ya + (yb - ya) * (k + 1) / n
            p, q = sorted((a - s * 0.03, b))
            if grezza:  # il getto di cemento, senza pedate
                g.box(p, q, y - (yb - ya) / n - 0.12, y, za, zb, C.CONC if (k + rampa) % 3 else (0.52, 0.5, 0.46))
                continue
            g.box(p, q, y - 0.04, y, za, zb, C.WOOD_L if (k + rampa) % 3 else C.WOOD)
            g.box(*sorted((a, a + s * 0.02)), y - (yb - ya) / n, y - 0.04, za, zb, C.WOOD_D)
        L, an = math.hypot(xb - xa, yb - ya), math.atan2(yb - ya, abs(xb - xa))
        # l'urto è liscio, la faccia di sopra sulle punte dei gradini
        cols_box(f'col_rampa{rampa}', ((xa + xb) / 2 + s * math.sin(an) * 0.05, (ya + yb) / 2 - math.cos(an) * 0.05, (za + zb) / 2),
                 (L, 0.1, zb - za), r, col, rz=s * an)
        for k in range(1, 5):  # sotto è pieno
            p, q = sorted((xa + (xb - xa) * k / 5, xa + (xb - xa) * (k + 1) / 5))
            gcol(f'col_sotto{rampa}{k}', p, q, FL, ya + (yb - ya) * k / 5 - 0.12, za, zb, r, col)
        if grezza:
            continue
        zr = zm  # il corrimano sul divisorio
        g.tube((xa, ya + 0.9, zr), (xb, yb + 0.9, zr), 0.03, C.WOOD, seg=6)
        for k in range(5):
            x, y = xa + (xb - xa) * k / 4, ya + (yb - ya) * k / 4
            g.tube((x, y, zr), (x, y + 0.9, zr), 0.02, C.WOOD_D, seg=5)
    g.box(xm, x1, FL, FL + 0.35, zm - d, zm + d, C.WOOD_D)
    for k in range(10):  # il divisorio di assi, sotto la seconda rampa
        a, b = xm + (x1 - xm) * k / 10, xm + (x1 - xm) * (k + 1) / 10
        g.box(a + 0.004, b - 0.004, FL, ym + (CEIL - ym) * (k + 1) / 10 - 0.02, zm - d, zm + d, C.CONC if grezza else C.WOOD if k % 2 else C.WOOD_L)
        gcol(f'col_divisorio{k}', a, b, FL, max(ym + (CEIL - ym) * k / 10, FL + (ym - FL) * (10 - k) / 10) + 0.9, zm - d, zm + d, r, col)
    g.box(x0, xm, ym - 0.12, ym, z0, z1, C.CONC if grezza else C.WOOD_L)
    gempty('punto_soffitta', (x1 + 0.4, CEIL, (zm + z1) / 2), r, col)
    if grezza:  # niente ringhiera
        gcol('col_pianerottolo', x0, xm, FL, ym, z0, z1, r, col)
        return
    for k in range(5):
        g.box(x0 + k * 0.19, x0 + k * 0.19 + 0.008, ym, ym + 0.003, z0, z1, C.WOOD_D)
    gcol('col_pianerottolo', x0, xm, FL, ym, z0, z1, r, col)
    # di sopra: la ringhiera attorno al buco, aperta dove arriva la seconda rampa
    for i, (a, b, c, e) in enumerate(((x0, x1, z0 - 0.05, z0), (x0, x1, z1, z1 + 0.05), (x1, x1 + 0.05, z0, zm + d))):
        g.box(a, b, CEIL + 0.84, CEIL + 0.9, c, e, C.WOOD)
        g.box(a, b, CEIL + 0.4, CEIL + 0.44, c, e, C.WOOD_D)
        m = max(2, int((b - a + e - c) / 0.3))
        for k in range(m + 1):
            x, z = a + (b - a) * k / m, c + (e - c) * k / m
            g.box(x - 0.018, x + 0.018, CEIL, CEIL + 0.86, z - 0.018, z + 0.018, C.WOOD_D)
        gcol(f'col_ringhiera{i}', a, b, CEIL, CEIL + 0.95, c, e, r, col)


def tetto_quattro(R, gr, gl, r, col):
    """quattro falde di tegole; davanti copre il portico"""
    f, b, zz, ye, yr, xr, zr = 5.7, -4.5, 5.55, 2.98, 6.1, 0.6, 2.0
    A, B, D, E_ = (f, ye, zz), (f, ye, -zz), (b, ye, -zz), (b, ye, zz)
    P1, P2 = (xr, yr, zr), (xr, yr, -zr)
    falde = ((A, B, P2, P1), (E_, D, P2, P1), (A, E_, P1, P1), (B, D, P2, P2))
    lerp = lambda p, q, t: tuple(p[i] + (q[i] - p[i]) * t for i in range(3))
    for a, c, d, e in falde:
        q = [a, c, d, (e[0] + 0.001, e[1], e[2] + 0.001)]
        slab(R, q, 0.1, N)
        for k in range(1, 11):  # le file di tegole
            t = k / 11
            p0, p1 = lerp(a, e, t), lerp(c, d, t)
            gr.tube((p0[0], p0[1] + 0.012, p0[2]), (p1[0], p1[1] + 0.012, p1[2]), 0.035, NL if k % 2 else ND, seg=5)
        gl.box(*sorted((a[0], c[0] + 0.03)), ye - 0.17, ye + 0.01, *sorted((a[2], c[2] + 0.03)), N)
        L = math.hypot(c[0] - a[0], c[2] - a[2])
        n = int(L / 0.24)
        for k in range(n):  # i denti sotto la gronda
            p = lerp(a, c, (k + 0.5) / n)
            gl.cbox(p[0], ye - 0.22, p[2], 0.05 if a[0] == c[0] else 0.12, 0.1, 0.12 if a[0] == c[0] else 0.05, ND)
    for p, q in ((A, P1), (B, P2), (D, P2), (E_, P1), (P1, P2)):
        gr.tube((p[0], p[1] + 0.03, p[2]), (q[0], q[1] + 0.03, q[2]), 0.085, ND, seg=7)
    for s, x in ((1, f), (-1, b)):
        m = (x + xr) / 2
        cols_box(f'col_tetto{s}', (m, (ye + yr) / 2 - 0.06, 0), (math.hypot(x - xr, yr - ye), 0.12, 2 * zz - 1), r, col,
                 rz=-s * math.atan2(yr - ye, abs(x - xr)))
    return lambda x: ye + (yr - ye) * ((f - x) / (f - xr) if x > xr else (x - b) / (xr - b))


def casa(nome):
    funz, vign, mecc, grezza = (nome == 'casa-' + x for x in ('funzionario', 'vignaiolo', 'meccanico', 'cantiere'))
    # com'è fatta dentro: due piani con la scala dritta, la scala a due rampe, o la cucina grande senza piano di sopra
    alta, casetta, portico = funz or nome == 'casa-soffitta', mecc or grezza or nome == 'casetta', vign or nome == 'casa-portico'
    quattro = nome == 'casa-portico'  # il tetto a quattro falde col portico
    knee, pitch = (C.ALTA_KNEE, C.ALTA_PITCH) if alta else (C.KNEE, C.PITCH)
    r, col = fk.root(nome)
    P, M, R, V, L, I = (fk.Part(1001 + k) for k in (0, 1, 2, 3, 8, 9))
    g, gm, gr, gv, gl, gi = (G(p) for p in (P, M, R, V, L, I))
    gm.kw = dict(mottle=0.0)  # l'intonaco è tutto d'un colore: i pezzi del muro non si devono vedere
    C.LEGNO = gl
    ttop = CEIL if portico else CEIL + knee
    if vign:
        pitch = math.radians(43)
    if grezza:
        ttop = CEIL
    ridge = ttop + DX * math.tan(pitch)
    davanti = [(-0.45, 0.45, FL, FL + 2.1), (-3.3, -2.1, FL + 0.9, FL + 2.1), (2.1, 3.3, FL + 0.9, FL + 2.1)]
    dietro = [(-3.3, -2.3, FL + 1.0, FL + 2.0), (2.1, 3.3, FL + 0.9, FL + 2.1), C.WIN_C]
    lato_s = [(1.4, 2.6, FL + 0.9, FL + 2.1)]
    lato_d = [(1.4, 2.6, FL + 0.9, FL + 2.1)] + ([] if alta else [(-2.6, -1.4, FL + 0.9, FL + 2.1)])
    if casetta:
        dietro.append((0.05, 0.75, 2.4, 3.0) if grezza else (0.05, 0.75, 2.75, 3.45))  # la finestrella del pianerottolo
    if alta:
        dietro.append((C.ABB[0] + 0.25, C.ABB[1] - 0.25, CEIL + 0.9, ttop))
    wall(gm, 'x', DX - T, DX, -DZ, DZ, 0.0, ttop, davanti, N, r=r, col=col, name='muro_davanti')
    wall(gm, 'x', -DX, -DX + T, -DZ, DZ, 0.0, ttop - (0.1 if portico else 0), dietro, N, r=r, col=col, name='muro_dietro')
    wall(gm, 'z', -DZ, -DZ + T, -DX + T, DX - T, 0.0, CEIL, lato_s, N, r=r, col=col, name='muro_s')
    wall(gm, 'z', DZ - T, DZ, -DX + T, DX - T, 0.0, CEIL, lato_d, N, r=r, col=col, name='muro_d')
    # lo zoccolo: pietra, mattoni, o la fascia dipinta della casa di paese
    gz, cz = (gl, ND) if portico else (g, C.CONC if funz or mecc or grezza else C.BRICK if alta else C.STONE)
    for x0, x1 in ((DX, DX + 0.03), (-DX - 0.03, -DX)):
        for a, b, s0, s1 in vk.split_wall(-DZ, DZ, 0.0, FL, [C.WIN_C] if x0 < 0 else []):
            gz.box(x0, x1, s0, s1, a, b, cz)
    for z0, z1 in ((-DZ - 0.03, -DZ), (DZ, DZ + 0.03)):
        gz.box(-DX - 0.03, DX + 0.03, 0.0, FL, z0, z1, cz)
    if not portico:
        for y in (0.2, 0.4):  # i corsi
            for x0, x1 in ((DX, DX + 0.034), (-DX - 0.034, -DX)):
                for a, b, s0, s1 in vk.split_wall(-DZ, DZ, y, y + 0.015, [C.WIN_C] if x0 < 0 else []):
                    g.box(x0, x1, s0, s1, a, b, C.STONE_D)
            for z0, z1 in ((-DZ - 0.034, -DZ), (DZ, DZ + 0.034)):
                g.box(-DX, DX, y, y + 0.015, z0, z1, C.STONE_D)
        for x in (-DX, DX):
            for z in (-DZ, DZ):
                if funz:
                    lesena(g, x, z, FL, CEIL + 0.02, C.WHITE, 0.3, C.WHITE_D)
                elif grezza or mecc:
                    lesena(g, x, z, FL, CEIL - 0.02, C.CONC)
                elif alta:
                    lesena(g, x, z, FL, CEIL + 0.02, C.BRICK, 0.22, (0.54, 0.25, 0.17))
                else:
                    lesena(gl, x, z, FL, CEIL - 0.1, NL)
    if funz or mecc:
        nuove.corsi(g, davanti, dietro, lato_s, lato_d, 0.24 if mecc else 0.17, (0.6, 0.6, 0.57) if mecc else (0.66, 0.44, 0.34))
    # ---- i timpani, coi muri dentro
    if not quattro and not grezza:
        top = lambda x: ttop + (DX - abs(x)) * math.tan(pitch) - 0.1
        for zs in (-DZ, DZ):
            s = 1 if zs > 0 else -1
            zz0, zz1 = (zs, zs + T) if zs < 0 else (zs - T, zs)
            zi = zz1 if zs < 0 else zz0 - 0.01
            holes = [(-0.4, 0.4, ttop + 0.1, ttop + 0.9)] + ([(1.9, 2.7, ttop + 0.1, ttop + 0.7)] if alta and zs > 0 else [])
            if casetta or vign:
                holes = [(-0.4, 0.4, ttop + 0.45, ttop + 1.2)]
            wall(gm, 'z', zz0, zz1, -DX + T, DX - T, CEIL, ttop, [], N, r=r, col=col, name=f'timpano{"d" if zs > 0 else "s"}_')
            dentro = G(P)
            dentro.kw = dict(dirt=False, mottle=0.0)
            if ttop > CEIL:
                dentro.box(-DX + T, DX - T, CEIL, ttop, zi, zi + 0.01, IW)
            for m, urto in ((26, False), (10, True)):  # a gradini fini quello che si vede, più grossi gli urti
                for k in range(m):
                    y0, y1 = ttop + (ridge - ttop) * k / m, ttop + (ridge - ttop) * (k + 1) / m
                    half = max(0.02, (ridge - y1) / math.tan(pitch) - 0.04)
                    for a, b, s0, s1 in vk.split_wall(-half, half, y0, y1, holes):
                        if urto:
                            gcol(f'col_punta{"d" if zs > 0 else "s"}{k}_{round(a * 100)}_{round(s0 * 100)}', a, b, s0, s1, zz0, zz1, r, col)
                        else:
                            gm.box(a, b, s0, s1, zz0, zz1, N)
                            dentro.box(a, b, s0, s1, zi, zi + 0.01, IW)
            if not funz and not mecc:
                assi_timpano(gl, zs, CEIL + 0.1, top, holes)
            for h in holes:
                C.window(g, V, 'z', zs + s * 0.03, *h, s, shutters=False)
            if nome == 'casetta':  # il rombo bianco sopra la finestrella
                for a in range(4):
                    m = Matrix.Translation((0, ttop + 1.85, zs + s * 0.05)) @ Matrix.Rotation(math.pi / 4 + a * math.pi / 2, 4, 'Z')
                    g.sub(m).box(-0.27, 0.27, 0.23, 0.28, -0.02, 0.02, C.WHITE)
                g.cbox(0, ttop + 1.85, zs + s * 0.05, 0.16, 0.16, 0.04, C.WHITE, rot=(0, 0, math.pi / 4))
    # ---- finestre e porta
    imposte = not (funz or mecc or grezza)
    for a0, a1 in ((-3.3, -2.1), (2.1, 3.3)):
        C.window(g, V, 'x', DX, a0, a1, FL + 0.9, FL + 2.1, 1, shutters=imposte)
    C.window(g, V, 'x', -DX, -3.3, -2.3, FL + 1.0, FL + 2.0, -1, shutters=imposte)
    C.window(g, V, 'x', -DX, 2.1, 3.3, FL + 0.9, FL + 2.1, -1, shutters=imposte)
    if casetta:
        C.window(g, V, 'x', -DX, *dietro[-1], -1, shutters=False)
        gcol('col_vetro_scala', -DX + 0.05, -DX + 0.12, dietro[-1][2], dietro[-1][3], dietro[-1][0], dietro[-1][1], r, col)
    for zs, hh in ((-DZ, lato_s), (DZ, lato_d)):
        for h in hh:
            C.window(g, V, 'z', zs, *h, 1 if zs > 0 else -1, shutters=imposte)
    z0, z1, y0, y1 = C.WIN_C
    g.box(-DX - 0.04, -DX + T, y1, y1 + 0.06, z0 - 0.06, z1 + 0.06, C.CONC)
    for zz in (z0 - 0.06, z1):
        g.box(-DX - 0.04, -DX + T, y0, y1, zz, zz + 0.06, C.CONC)
    gempty('punto_finestrella', (-DX - 0.05, 0.0, (z0 + z1) / 2), r, col)
    D = fk.Part(1005)
    C.porta(D, r, col)
    for zz in (-0.5, 0.45):
        g.box(DX - T, DX + 0.03, FL, FL + 2.15, zz, zz + 0.05, C.WHITE)
    g.box(DX - T, DX + 0.03, FL + 2.1, FL + 2.18, -0.5, 0.5, C.WHITE)
    if funz or vign or mecc or grezza:
        nuove.ingresso(nome, g, gl, R, r, col)
        if funz:
            nuove.inferriate(g, davanti, dietro, lato_s, lato_d)
    elif casetta:
        veranda(g, gl, gv, gr, R, r, col)
    elif alta:
        tettoia(g, gl, R, r, col)
        balconcino(g, gl, r, col)
    else:
        prispa(g, gl, r, col)

    # ---- dentro: pavimento, muri imbiancati con la fascia dipinta, tramezzi, soffitto
    vk.floor_with_holes(g, -DX + T, DX - T, -DZ + T, DZ - T, FL - 0.15, FL, [C.BOT], (0.5, 0.33, 0.2), r=r, col=col, name='pavimento')
    for i in range(28):  # le assi, una più chiara e una più scura
        a, b = -DX + T + i * 7.4 / 28, -DX + T + (i + 1) * 7.4 / 28
        c = (0.5 + 0.035 * ((i * 7) % 3), 0.33 + 0.028 * ((i * 7) % 3), 0.2 + 0.02 * ((i * 7) % 3))
        for p, q, s0, s1 in vk.split_wall(a + 0.004, b - 0.004, -DZ + T, DZ - T, [C.BOT]):
            g.box(p, q, FL, FL + 0.004, s0, s1, c)
    FA = FL + 1.0
    hh = CEIL - 0.15

    def fascia(axis, t, out, a0, a1, holes):
        """la fascia dipinta e il battiscopa, sulla faccia di un muro (out: verso la stanza)"""
        for y0, y1, th, gg, c in ((FL, FA, 0.012, gi, N), (FA, FA + 0.025, 0.016, g, C.WOOD_D), (FL, FL + 0.09, 0.02, g, C.WOOD)):
            for a, b, s0, s1 in vk.split_wall(a0, a1, y0, y1, holes):
                p, q = sorted((t, t + out * th))
                gg.box(p, q, s0, s1, a, b, c) if axis == 'x' else gg.box(a, b, s0, s1, p, q, c)

    for x, s, holes in ((DX - T, -1, davanti), (-DX + T, 1, dietro)):
        for a, b, s0, s1 in vk.split_wall(-DZ + T, DZ - T, FL, hh, holes):
            g.box(*sorted((x, x + s * 0.01)), s0, s1, a, b, IW)
        fascia('x', x + s * 0.01, s, -DZ + T, DZ - T, holes)
    for z, s, holes in ((DZ - T, -1, lato_d), (-DZ + T, 1, lato_s)):
        for a, b, s0, s1 in vk.split_wall(-DX + T, DX - T, FL, hh, holes):
            g.box(a, b, s0, s1, *sorted((z, z + s * 0.01)), IW)
        fascia('z', z + s * 0.01, s, -DX + T, DX - T, holes)

    def tramezzo(axis, c, a0, a1, porte, name):
        holes = [(p, q, FL, FL + 2.0) for p, q in porte]
        wall(g, axis, c - PT, c + PT, a0, a1, FL, hh, holes, IW, r=r, col=col, name=name)
        for s in (-1, 1):
            fascia(axis, c + s * PT, s, a0, a1, holes)
        for p, q in porte:  # gli stipiti
            for aa, bb, y0, y1 in ((p - 0.05, p, FL, FL + 2.05), (q, q + 0.05, FL, FL + 2.05), (p - 0.05, q + 0.05, FL + 2.0, FL + 2.07)):
                t0, t1 = c - PT - 0.025, c + PT + 0.025
                gl.box(t0, t1, y0, y1, aa, bb, N) if axis == 'x' else gl.box(aa, bb, y0, y1, t0, t1, N)

    X0, X1, Z0, Z1 = -DX + T, DX - T, -DZ + T, DZ - T
    ant, post = (1.4, 2.3), (-1.0, -0.1)
    if portico:
        for zc in (-0.7, 0.7):
            tramezzo('z', zc, 0.5, X1, [ant], f'tramezzo{"s" if zc < 0 else "d"}_')
        tramezzo('x', 0.5, Z0, Z1, [(-0.45, 0.45)], 'tramezzox_')
        tramezzo('z', 0.96, X0, 0.5 - PT, [post], 'tramezzoc_')
    else:
        tramezzo('z', -0.7, X0, X1, [post, ant], 'tramezzos_')
        xs = SC['x1'] + 0.1 if casetta else X0
        tramezzo('z', 0.7, xs, X1, [post, ant], 'tramezzod_')
        tramezzo('x', 0.5, Z0, -0.7 - PT, [], 'tramezzoxs_')
        tramezzo('x', 0.5, 0.7 + PT, Z1, [], 'tramezzoxd_')
        if casetta:  # il vano della scala mangia un metro alla stanza dietro
            tramezzo('z', SC['z1'] + PT, X0, xs + PT, [], 'tramezzov_')
            tramezzo('x', xs, 0.7 + PT, SC['z1'], [], 'tramezzow_')
    buchi = [C.SCALA] if alta else [(SC['x0'], SC['x1'], SC['z0'], SC['z1'])] if casetta else []
    vk.floor_with_holes(g, X0, X1, Z0, Z1, hh, CEIL, buchi, (0.55, 0.4, 0.25), r=r, col=col, name='soffitta')
    vk.floor_with_holes(g, X0, X1, Z0, Z1, hh - 0.01, hh, buchi, IW)
    for i in range(5):  # le travi a vista
        xx = X0 + 0.4 + i * 1.7
        for a, b, s0, s1 in vk.split_wall(xx - 0.06, xx + 0.06, Z0, Z1, [(b[0], b[1], b[2] - 0.12, b[3] + 0.12) for b in buchi]):
            g.box(a, b, hh - 0.15, hh, s0, s1, C.WOOD_D)
    if alta:
        soffitta.di_sopra(g, gm, r, col, ttop, ridge, pitch)
    if casetta:
        scala_doppia(g, r, col, grezza)
        for i in range(0 if grezza else 1, 0 if grezza else 14):
            xx = X0 + i * 7.4 / 14
            for a, b, s0, s1 in vk.split_wall(xx, xx + 0.008, Z0, Z1, buchi):
                g.box(a, b, CEIL, CEIL + 0.003, s0, s1, (0.4, 0.27, 0.16))
        for x, s, holes in () if grezza else ((X1, -1, []), (X0, 1, dietro)):
            for a, b, s0, s1 in vk.split_wall(Z0, Z1, hh, ttop, holes):
                g.box(*sorted((x, x + s * 0.01)), s0, s1, a, b, IW)
        yc = CEIL + 2.6 if grezza else ridge - 0.9
        g.box(0.95, 1.65, CEIL, yc, 1.9, 2.5, C.BRICK)  # la canna della stufa
        gcol('col_canna', 0.95, 1.65, CEIL, yc, 1.9, 2.5, r, col)
    # ---- il tetto
    if grezza:
        nuove.piano_grezzo(g, r, col)
        ridge, yb = CEIL + 2.0, CEIL + 2.5
    elif quattro:
        quota = tetto_quattro(R, gr, gl, r, col)
        ridge = 6.1
        g.box(DX, DX + 1.4, 2.97, 3.0, -DZ, DZ, (0.62, 0.48, 0.32))  # il soffitto di assi del portico
        for k in range(24):
            g.box(DX, DX + 1.4, 2.962, 2.97, -DZ + k * 0.42, -DZ + k * 0.42 + 0.02, C.WOOD_D)
        yb = quota(1.3) - 0.3
    else:
        for i in range(6):  # le travi del tetto
            zz = -DZ + 0.5 + i * (2 * DZ - 1) / 5
            for s in (-1, 1):
                g.sub(Matrix.Translation((s * DX / 2, (ttop + ridge) / 2 - 0.16, zz)) @ Matrix.Rotation(-s * pitch, 4, 'Z')).box(
                    -DX / math.cos(pitch) / 2, DX / math.cos(pitch) / 2, -0.07, 0.07, -0.05, 0.05, C.WOOD_D)
        xe, ye = DX + C.OVER, ttop - C.OVER * math.tan(pitch)
        for s in (-1, 1):
            if alta:
                soffitta.falda(R, gr, r, col, s, ttop, ridge, pitch)
            elif vign or mecc:
                nuove.falda(nome, R, gr, r, col, s, xe, ye, ridge, pitch)
            else:
                slab(R, [(s * xe, ye, -DZ - C.OVER), (s * xe, ye, DZ + C.OVER), (0, ridge, DZ + C.OVER), (0, ridge, -DZ - C.OVER)], 0.12, N)
                for k in range(15):  # le file di tegole
                    t = (k + 0.5) / 15
                    gr.sub(Matrix.Translation((s * xe * (1 - t), ye + (ridge - ye) * t + 0.02, 0)) @ Matrix.Rotation(-s * (pitch - 0.1), 4, 'Z')).box(
                        -0.17, 0.17, -0.02, 0.02, -DZ - C.OVER, DZ + C.OVER, (N, ND, NL)[k % 3])
                cols_box(f'col_tetto{"d" if s > 0 else "s"}', (s * xe / 2, (ye + ridge) / 2 - 0.06, 0.0),
                         (math.hypot(xe, ridge - ye), 0.12, 2 * DZ + 2 * C.OVER), r, col, rz=-s * pitch)
            gl.box(s * xe - 0.03, s * xe + 0.03, ye - 0.22, ye, -DZ - C.OVER, DZ + C.OVER, N)
            for k in range(40):
                zz = -DZ - C.OVER + (k + 0.5) * 11 / 40
                gl.box(s * xe - 0.035, s * xe + 0.035, ye - 0.3, ye - 0.2, zz - 0.04, zz + 0.04, ND)
        gr.box(-0.12, 0.12, ridge - 0.05, ridge + 0.1, -DZ - C.OVER, DZ + C.OVER, ND)
        for zs in (-DZ - C.OVER + 0.02, DZ + C.OVER - 0.02):
            for s in (-1, 1):
                gl.sub(Matrix.Translation((s * xe / 2, (ye + ridge) / 2 - 0.15, zs)) @ Matrix.Rotation(-s * pitch, 4, 'Z')).box(
                    -math.hypot(xe, ridge - ye) / 2, math.hypot(xe, ridge - ye) / 2, -0.12, 0.0, -0.025, 0.025, NL)
        if nome == 'casetta':  # la grondaia davanti, giù per lo spigolo fino al bidone
            xg = xe + 0.07
            g.tube((xg, ye - 0.05, -DZ - 0.4), (xg, ye - 0.05, DZ + 0.4), 0.055, C.METAL, seg=6)
            g.tube((xg, ye - 0.08, -DZ - 0.3), (DX + 0.1, ye - 0.6, -DZ + 0.2), 0.04, C.METAL, seg=6)
            g.tube((DX + 0.1, ye - 0.6, -DZ + 0.2), (DX + 0.1, 1.0, -DZ + 0.2), 0.04, C.METAL, seg=6)
        yb = ridge - 1.3 * math.tan(pitch) - 0.3
    cx, cz = 1.3, 2.2  # il comignolo, col cappello
    g.box(cx - 0.25, cx + 0.25, yb, ridge + 0.6, cz - 0.25, cz + 0.25, C.BRICK)
    for k in range(5):
        g.box(cx - 0.255, cx + 0.255, ridge - 0.3 + k * 0.18, ridge - 0.285 + k * 0.18, cz - 0.255, cz + 0.255, (0.72, 0.66, 0.58))
    g.box(cx - 0.31, cx + 0.31, ridge + 0.6, ridge + 0.68, cz - 0.31, cz + 0.31, C.CONC)
    for a in (-0.2, 0.2):
        g.box(cx + a - 0.03, cx + a + 0.03, ridge + 0.68, ridge + 0.85, cz - 0.2, cz + 0.2, C.BRICK)
    g.box(cx - 0.3, cx + 0.3, ridge + 0.85, ridge + 0.89, cz - 0.3, cz + 0.3, C.RUST)
    ya = CEIL if grezza else (quota(-1.5) if quattro else ridge - 1.5 * math.tan(pitch)) - 0.1
    g.tube((-1.5, ya, -2.0), (-1.5, ridge + 1.8, -2.0), 0.02, C.METAL, seg=4)  # l'antenna
    for k in range(4):
        g.tube((-1.5, ridge + 1.0 + k * 0.2, -2.4 + k * 0.08), (-1.5, ridge + 1.0 + k * 0.2, -1.6 - k * 0.08), 0.008, C.METAL, seg=3)
    C.LEGNO = None
    M.make('colore_muro', r, col)
    R.make('colore_tetto', r, col)
    L.make('colore_legno', r, col)
    I.make('colore_dentro', r, col)
    V.make('vetro_finestre', r, col)
    P.make('casa', r, col)
    return [r]


ASSETS = {n: (lambda n=n: casa(n)) for n in ('casetta', 'casa-soffitta', 'casa-portico', 'casa-funzionario',
                                                   'casa-vignaiolo', 'casa-meccanico', 'casa-cantiere')}
