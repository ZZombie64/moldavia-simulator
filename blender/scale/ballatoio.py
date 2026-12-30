# Il palazzo col ballatoio (docs/persone-nuove.md, «Tre tipi di scala», punto 9; come si gioca: docs/design.md,
# «Tipi di scala»): un palazzo basso, 3–4 piani, le porte delle case su un ballatoio esterno e una scala esterna sulla
# testata. Pezzi da ripetere per piano e per casa (una casa = 7 m di facciata, un piano = 2,8 m).
#   ballatoio          lungo 7 (z da -3,5 a 3,5), profondo 1,4 (x da 0 a 1,4): l'origine è sul filo della facciata, al
#                      piano di calpestio, in mezzo alla casa; davanti (+x) la ringhiera e la strada. Soletta col
#                      bordo, ringhiera di ferro verde scrostato, mensole sotto. Varianti vuoto, panni, piante.
#                      punto_porta: sulla facciata, a terra, in mezzo alla porta di casa (z = -1,8).
#   scala-esterna      un piano di scala (2,8 m) in due rampe dritte col pianerottolo in mezzo, lungo il muro della
#                      testata: il muro sta dietro (x < 0), la scala è larga 1,2 (x da 0 a 1,2) e sale verso +z
#                      dall'origine (a terra, all'attacco) fino a z = 7,2, dove arriva al ballatoio di sopra.
#   facciata-ballatoio il palazzo dietro il ballatoio, intonaco giallo coi mattoni dove è caduto. Varianti:
#                      piano     (7 × 2,8, faccia esterna su x = 0, origine a terra in mezzo; porta a z -1,8, pezzo
#                                 porta col perno sul cardine; finestrella della cucina con le sbarre)
#                      testata   (il muro di fianco per un piano: dall'angolo davanti, origine, verso -x per 8 m;
#                                 faccia esterna su z = 0, guarda +z; la finestrella della scala)
#                      tetto     (tetto a padiglione per una casa: lamiera, sporge 1,6 sopra il ballatoio; origine in
#                                 cima ai muri, sul filo della facciata, in mezzo alla casa)
#                      tetto-testata (la falda della testata: copre gli ultimi 4 m fino alla testata, z = 0, e la
#                                 sporgenza; il tetto dritto va fino a 4 m dalla testata, stirato in z se serve)
# Coordinate del gioco: x, y su, z. Si lancia: ballatoio.run(cartella blender/, [id...]).
import math, random, builtins
from mathutils import Matrix, Vector
from arsenale import G, gempty
fk = builtins.fk

FH = 2.8
HL = 3.5  # mezza casa
DEP = 1.4  # profondità del ballatoio
BD = 8.0  # profondità del palazzo
GREEN = (0.22, 0.42, 0.32)
GREEN_D = (0.15, 0.3, 0.23)
RUST = (0.46, 0.24, 0.12)
CONC = (0.6, 0.58, 0.53)
CONC_D = (0.46, 0.44, 0.4)
CONC_L = (0.68, 0.66, 0.6)
YELLOW = (0.86, 0.7, 0.36)
YELLOW_D = (0.74, 0.58, 0.28)
BRICK = (0.62, 0.3, 0.2)
BRICK_D = (0.5, 0.24, 0.16)
WHITE = (0.88, 0.86, 0.8)
WOOD = (0.45, 0.25, 0.12)
LEATHER = (0.42, 0.14, 0.12)
TIN = (0.5, 0.52, 0.5)
TIN_R = (0.52, 0.3, 0.18)
GLASS = (0.45, 0.55, 0.6)
METAL = (0.5, 0.5, 0.52)


def gcol(name, x0, x1, y0, y1, z0, z1, r, col):
    return fk.collider(name, x0, x1, -z1, -z0, y0, y1, r, col)


def rot_collider(name, c, size, ang_x, r, col):
    """scatola d'urto inclinata attorno all'asse x del gioco (una rampa che sale verso +z)"""
    ob = fk.collider(name, -size[0] / 2, size[0] / 2, -size[2] / 2, size[2] / 2, -size[1] / 2, size[1] / 2, r, col)
    ob.location = (c[0], -c[2], c[1])
    ob.rotation_euler = (-ang_x, 0, 0)  # in Blender +x è lo stesso asse; salire verso +z del gioco = verso -y
    return ob


def slab(P, quad, th, color, jitter=0.0):
    """una lastra spessa th sotto un quadrilatero (punti del gioco, in senso antiorario visti da sopra)"""
    a = [Vector(p) for p in quad]
    n = (a[1] - a[0]).cross(a[2] - a[0]).normalized()
    if n.y < 0:
        a, n = a[::-1], -n  # girato: la faccia di sopra deve guardare in su
    b = [p - n * th for p in a]
    vs = [(p.x, -p.z, p.y) for p in a + b]
    faces = [(0, 1, 2, 3), (7, 6, 5, 4), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)]
    return P._add(vs, faces, color, None, jitter)


def tri_slab(P, tri, th, color):
    a = [Vector(p) for p in tri]
    n = (a[1] - a[0]).cross(a[2] - a[0]).normalized()
    if n.y < 0:
        a, n = a[::-1], -n
    b = [p - n * th for p in a]
    vs = [(p.x, -p.z, p.y) for p in a + b]
    faces = [(0, 1, 2), (5, 4, 3), (0, 3, 4, 1), (1, 4, 5, 2), (2, 5, 3, 0)]
    return P._add(vs, faces, color)


# ============================================================ la ringhiera (uguale per ballatoio e scala)
def railing(g, rnd, a, b, h=1.0, post_every=1.0, bar_every=0.13):
    """ringhiera di ferro dritta da a a b (punti a terra, anche in salita)"""
    a, b = Vector(a), Vector(b)
    d = b - a
    L = d.length
    n_posts = max(1, round(L / post_every))
    n_bars = max(1, int(L / bar_every))
    top_a, top_b = a + Vector((0, h, 0)), b + Vector((0, h, 0))
    low_a, low_b = a + Vector((0, 0.1, 0)), b + Vector((0, 0.1, 0))
    g.tube(tuple(top_a), tuple(top_b), 0.025, GREEN, seg=5)  # il corrimano, piatto e consumato
    g.tube(tuple(low_a), tuple(low_b), 0.012, GREEN_D, seg=4)
    for i in range(n_posts + 1):
        p = a + d * (i / n_posts)
        g.tube(tuple(p), tuple(p + Vector((0, h, 0))), 0.022, GREEN_D, seg=4)
    for i in range(1, n_bars):
        p = a + d * (i / n_bars)
        c = GREEN if rnd.random() > 0.15 else RUST  # qualche sbarra arrugginita
        g.tube(tuple(p + Vector((0, 0.1, 0))), tuple(p + Vector((0, h, 0))), 0.007, c, seg=3)
    # le scaglie di vernice saltata e la ruggine sul corrimano
    for i in range(int(L * 3)):
        t = rnd.uniform(0.02, 0.98)
        p = a + d * t + Vector((0, h + 0.02, 0))
        g.cbox(p.x, p.y, p.z, 0.06, 0.012, 0.06, RUST if rnd.random() < 0.6 else (0.55, 0.6, 0.52))


# ============================================================ ballatoio
def cat(g, x, z, rot):
    """il gatto accucciato, tigrato, la coda attorno"""
    s = g.sub(Matrix.Translation((x, 0, z)) @ Matrix.Rotation(rot, 4, 'Y'))
    C, CD = (0.62, 0.48, 0.3), (0.42, 0.3, 0.18)
    s.blob(0, 0.1, 0, 0.17, 0.1, 0.1, C, seg=10, rings=6)
    s.blob(0.16, 0.16, 0, 0.075, 0.07, 0.07, C, seg=8, rings=5)
    for sz in (-1, 1):
        s.cbox(0.17, 0.235, sz * 0.04, 0.03, 0.05, 0.025, CD, rot=(sz * 0.3, 0, 0))
    for k in range(3):
        s.cbox(-0.05 + k * 0.07, 0.19, 0, 0.025, 0.01, 0.17, CD)  # le strisce
    s.tube((-0.15, 0.05, 0.0), (-0.1, 0.03, 0.15), 0.025, CD, seg=5)
    s.tube((-0.1, 0.03, 0.15), (0.08, 0.03, 0.14), 0.022, CD, seg=5)
    s.blob(0.225, 0.17, -0.02, 0.008, 0.012, 0.012, (0.2, 0.5, 0.2), seg=5, rings=3)
    s.blob(0.225, 0.17, 0.02, 0.008, 0.012, 0.012, (0.2, 0.5, 0.2), seg=5, rings=3)


def pot(g, x, z, h, rad, col, rnd, flowers=None, big=False):
    g.tube((x, 0, z), (x, h, z), rad * 0.8, col, r1=rad, seg=8)
    g.tube((x, h - 0.02, z), (x, h + 0.01, z), rad * 1.05, (0.3, 0.2, 0.12), seg=8)
    n = 7 if big else 4
    for i in range(n):
        a = i * 2.4
        rr = rad * (0.6 if not big else 0.4)
        y = h + 0.05 + (0.25 * i / n if big else 0.02 * (i % 2))
        g.blob(x + rr * math.cos(a), y, z + rr * math.sin(a), rad * (0.9 if big else 0.7), rad * 0.6, rad * (0.9 if big else 0.7),
               (0.2, 0.42, 0.18) if i % 2 else (0.26, 0.5, 0.22), seg=6, rings=4)
    if big:
        g.tube((x, h, z), (x, h + 0.35, z), 0.015, (0.4, 0.28, 0.15), seg=4)
    if flowers:
        for i in range(3):
            a = i * 2.1
            g.blob(x + rad * 0.5 * math.cos(a), h + 0.1, z + rad * 0.5 * math.sin(a), 0.025, 0.025, 0.025, flowers, seg=6, rings=3)


def garment(g, x, z, y_top, kind, color, rnd):
    """un panno steso sul filo (piano y–z, sottile in x): camicia, lenzuolo, calzino, mutande"""
    if kind == 'lenzuolo':
        g.box(x - 0.006, x + 0.006, y_top - 1.1, y_top, z - 0.6, z + 0.6, color, rot=(rnd.uniform(-0.03, 0.03), 0, 0))
        g.box(x - 0.008, x + 0.008, y_top - 1.1, y_top - 1.04, z - 0.6, z + 0.6, tuple(c * 0.9 for c in color))
    elif kind == 'camicia':
        g.box(x - 0.01, x + 0.01, y_top - 0.62, y_top, z - 0.2, z + 0.2, color)
        for s in (-1, 1):
            g.box(x - 0.01, x + 0.01, y_top - 0.32, y_top, z + s * 0.2, z + s * 0.38, color, rot=(-s * 0.4, 0, 0))
    elif kind == 'calzino':
        g.box(x - 0.012, x + 0.012, y_top - 0.25, y_top, z - 0.045, z + 0.045, color)
        g.box(x - 0.012, x + 0.012, y_top - 0.29, y_top - 0.22, z - 0.045, z + 0.06, color)
    else:  # mutande / canottiera
        g.box(x - 0.01, x + 0.01, y_top - 0.3, y_top, z - 0.17, z + 0.17, color, taper=0.0)
    for s in (-1, 1):  # le mollette
        g.cbox(x, y_top + 0.02, z + s * (0.15 if kind != 'lenzuolo' else 0.5), 0.02, 0.06, 0.015, (0.85, 0.3, 0.25))


def ballatoio_one(variant, x_row):
    r, col = fk.root('ballatoio-' + variant, x_row)
    P = fk.Part(901)
    g = G(P)
    rnd = random.Random(901)
    # la soletta: cemento, col bordo davanti e il gocciolatoio; macchie e crepe sopra
    g.box(0.0, DEP, -0.16, 0.0, -HL, HL, CONC)
    g.box(DEP - 0.06, DEP + 0.02, -0.2, 0.04, -HL, HL, CONC_D)  # il cordolo davanti
    g.box(DEP - 0.02, DEP + 0.03, -0.22, -0.18, -HL, HL, CONC_D)  # il gocciolatoio
    for i in range(10):
        z = rnd.uniform(-HL + 0.3, HL - 0.3)
        x = rnd.uniform(0.15, DEP - 0.2)
        g.box(x - rnd.uniform(0.1, 0.3), x + rnd.uniform(0.1, 0.3), 0.0, 0.003, z - rnd.uniform(0.1, 0.4), z + rnd.uniform(0.1, 0.4),
              (0.52, 0.5, 0.45))
    for i in range(3):  # le crepe
        z = rnd.uniform(-HL + 0.5, HL - 0.5)
        g.box(0.05, DEP - 0.1, 0.0, 0.004, z - 0.008, z + 0.008, (0.3, 0.3, 0.28), rot=(0, rnd.uniform(-0.4, 0.4), 0))
    # sotto: le colature di ruggine dal gocciolatoio
    for i in range(6):
        z = rnd.uniform(-HL + 0.2, HL - 0.2)
        g.box(DEP + 0.03, DEP + 0.035, -0.2, -0.05, z - 0.03, z + 0.03, RUST)
    # le mensole sotto, di cemento, ogni 1,75 m (a sbalzo dal muro)
    for k in range(5):
        z = -HL + k * (2 * HL / 4)
        z = max(-HL + 0.12, min(HL - 0.12, z))
        g.box(0.0, DEP - 0.1, -0.5, -0.16, z - 0.1, z + 0.1, CONC_D, taper=0.0)
        g.box(0.0, 0.5, -0.75, -0.5, z - 0.1, z + 0.1, CONC_D)
        g.box(0.5, DEP - 0.1, -0.62, -0.5, z - 0.1, z + 0.1, CONC_D, rot=(0, 0, 0.25))
    # la ringhiera sul bordo
    railing(g, rnd, (DEP - 0.04, 0.04, -HL), (DEP - 0.04, 0.04, HL))
    # lo zerbino davanti alla porta
    g.box(0.02, 0.62, 0.0, 0.02, -2.15, -1.45, (0.42, 0.3, 0.2))
    for i in range(5):
        g.box(0.05 + i * 0.12, 0.1 + i * 0.12, 0.02, 0.022, -2.1, -1.5, (0.35, 0.25, 0.16))
    gempty('punto_porta', (0.0, 0.0, -1.8), r, col)
    if variant == 'panni':
        # due aste a T sulla ringhiera e i fili, coi panni; la bacinella per terra
        for z in (-HL + 0.15, HL - 0.15):
            g.tube((DEP - 0.04, 1.0, z), (DEP - 0.04, 1.95, z), 0.018, RUST, seg=5)
            g.tube((DEP - 0.4, 1.95, z), (DEP + 0.15, 1.95, z), 0.015, RUST, seg=5)
        for x in (DEP - 0.35, DEP + 0.1):
            g.tube((x, 1.94, -HL + 0.15), (x, 1.9, 0.0), 0.004, (0.85, 0.85, 0.8), seg=3)
            g.tube((x, 1.9, 0.0), (x, 1.94, HL - 0.15), 0.004, (0.85, 0.85, 0.8), seg=3)
        items = [('lenzuolo', -2.3, (0.92, 0.9, 0.86)), ('camicia', -1.1, (0.45, 0.55, 0.75)), ('calzino', -0.6, (0.3, 0.3, 0.32)),
                 ('calzino', -0.45, (0.3, 0.3, 0.32)), ('mutande', -0.05, (0.92, 0.92, 0.9)), ('camicia', 0.7, (0.82, 0.3, 0.25)),
                 ('lenzuolo', 2.15, (0.7, 0.8, 0.88))]
        for kind, z, c in items:
            garment(g, DEP - 0.35, z, 1.91, kind, c, rnd)
        for kind, z, c in (('mutande', -1.8, (0.9, 0.7, 0.75)), ('camicia', -0.6, (0.9, 0.85, 0.6)), ('calzino', 0.4, (0.75, 0.2, 0.2)),
                           ('camicia', 1.4, (0.3, 0.45, 0.35))):
            garment(g, DEP + 0.1, z, 1.91, kind, c, rnd)
        # la bacinella di plastica coi panni bagnati
        bx, bz = 0.55, 1.2
        g.tube((bx, 0.0, bz), (bx, 0.22, bz), 0.24, (0.3, 0.55, 0.75), r1=0.3, seg=12)
        g.tube((bx, 0.2, bz), (bx, 0.23, bz), 0.31, (0.25, 0.48, 0.68), seg=12)
        for i in range(5):
            g.blob(bx + rnd.uniform(-0.12, 0.12), 0.2, bz + rnd.uniform(-0.12, 0.12), 0.12, 0.05, 0.1,
                   rnd.choice([(0.9, 0.88, 0.84), (0.5, 0.6, 0.8), (0.8, 0.35, 0.3)]), seg=7, rings=4)
    elif variant == 'piante':
        # i vasi lungo la ringhiera, una sedia di legno, il gatto
        pot(g, DEP - 0.2, -3.1, 0.25, 0.14, (0.7, 0.36, 0.2), rnd, flowers=(0.9, 0.2, 0.25))
        pot(g, DEP - 0.2, -2.6, 0.2, 0.11, (0.75, 0.75, 0.72), rnd, flowers=(0.95, 0.9, 0.3))
        pot(g, DEP - 0.25, 2.9, 0.4, 0.2, (0.62, 0.32, 0.18), rnd, big=True)
        pot(g, DEP - 0.2, 2.3, 0.22, 0.12, (0.7, 0.36, 0.2), rnd, flowers=(0.85, 0.3, 0.6))
        pot(g, 0.25, 0.0, 0.3, 0.13, (0.35, 0.5, 0.65), rnd, flowers=(0.95, 0.95, 0.9))  # il secchio di latta
        # le cassette di gerani appese fuori dalla ringhiera
        for z in (-1.0, 0.8):
            g.box(DEP, DEP + 0.18, 0.72, 0.9, z - 0.4, z + 0.4, (0.65, 0.33, 0.2))
            for i in range(5):
                g.blob(DEP + 0.09, 0.95, z - 0.32 + i * 0.16, 0.08, 0.07, 0.07, (0.22, 0.45, 0.2), seg=6, rings=4)
                g.blob(DEP + 0.1, 1.0, z - 0.32 + i * 0.16, 0.03, 0.03, 0.03, (0.9, 0.15, 0.2), seg=6, rings=3)
        # la sedia di legno con la seduta impagliata, girata verso la strada
        cx, cz = 0.5, 1.3
        for a in (-0.18, 0.18):
            for b in (-0.18, 0.18):
                g.box(cx + a - 0.02, cx + a + 0.02, 0.0, 0.45, cz + b - 0.02, cz + b + 0.02, WOOD)
        g.box(cx - 0.21, cx + 0.21, 0.42, 0.46, cz - 0.21, cz + 0.21, (0.75, 0.62, 0.35))
        for b in (-0.18, 0.18):
            g.box(cx - 0.2, cx - 0.16, 0.46, 0.95, cz + b - 0.02, cz + b + 0.02, WOOD)
        g.box(cx - 0.21, cx - 0.17, 0.75, 0.92, cz - 0.19, cz + 0.19, WOOD)
        cat(g, 0.35, -0.6, 0.6)
    P.make('ballatoio', r, col)
    gcol('col_soletta', 0.0, DEP + 0.02, -0.22, 0.0, -HL, HL, r, col)
    gcol('col_ringhiera', DEP - 0.08, DEP, 0.0, 1.05, -HL, HL, r, col)
    return r


def ballatoio():
    for i, v in enumerate(('vuoto', 'panni', 'piante')):
        ballatoio_one(v, i * 2.4)


# ============================================================ scala-esterna
RISE, RUN, NST = 0.175, 0.375, 8
SW = 1.2  # larghezza
LAND = 1.2


def scala():
    r, col = fk.root('scala-esterna')
    P = fk.Part(910)
    g = G(P)
    rnd = random.Random(910)
    ang = math.atan2(NST * RISE, NST * RUN)
    z_land = NST * RUN
    z_top = 2 * NST * RUN + LAND
    for f in range(2):
        z0 = 0.0 if f == 0 else z_land + LAND
        y0 = f * NST * RISE
        for j in range(NST):
            top = y0 + RISE * (j + 1)
            zs, ze = z0 + RUN * j, z0 + RUN * (j + 1)
            c = CONC if j % 2 else (0.58, 0.56, 0.51)
            g.box(0.0, SW, top - 0.2, top, zs, ze, c)
            g.box(0.02, SW - 0.02, top - 0.02, top + 0.002, zs - 0.004, zs + 0.03, CONC_D if j % 3 else (0.3, 0.3, 0.28))
            if rnd.random() < 0.3:  # spigolo scheggiato
                zz = rnd.uniform(0.1, SW - 0.2)
                g.box(zz, zz + 0.12, top - 0.04, top + 0.003, zs - 0.006, zs + 0.02, (0.5, 0.48, 0.43))
        # la soletta inclinata sotto
        a = (0.0, y0 - 0.2 + RISE * 0.5, z0)
        b = (0.0, y0 + NST * RISE - 0.2 + RISE * 0.5, z0 + NST * RUN)
        slab(P, [(SW, b[1], b[2]), (0.0, b[1], b[2]), (0.0, a[1], a[2]), (SW, a[1], a[2])], 0.14, CONC_D)
        # la ringhiera sul lato fuori, che segue la rampa
        railing(g, rnd, (SW - 0.04, y0 + RISE, z0), (SW - 0.04, y0 + NST * RISE + RISE, z0 + NST * RUN), h=0.95,
                post_every=1.2)
    # il pianerottolo in mezzo, a sbalzo con due mensole sotto
    yl = NST * RISE
    g.box(0.0, SW, yl - 0.18, yl, z_land, z_land + LAND, CONC)
    g.box(SW - 0.04, SW + 0.02, yl - 0.22, yl + 0.04, z_land, z_land + LAND, CONC_D)
    for z in (z_land + 0.15, z_land + LAND - 0.15):
        g.box(0.0, SW - 0.1, yl - 0.55, yl - 0.18, z - 0.09, z + 0.09, CONC_D)
    railing(g, rnd, (SW - 0.04, yl, z_land), (SW - 0.04, yl, z_land + LAND), h=1.0, post_every=1.2)
    # sotto la prima rampa, dove c'è posto, le cassette dimenticate
    g.box(0.15, 0.55, 0.0, 0.3, 2.3, 2.7, (0.55, 0.5, 0.42))
    g.box(0.18, 0.52, 0.3, 0.52, 2.35, 2.65, (0.5, 0.35, 0.2))
    P.make('scala', r, col)
    # urti: due rampe lisce, il pianerottolo, la ringhiera fuori
    L = math.hypot(NST * RUN, NST * RISE)
    for f in range(2):
        z0 = 0.0 if f == 0 else z_land + LAND
        y0 = f * NST * RISE
        c = (SW / 2, y0 + NST * RISE / 2 - 0.05, z0 + NST * RUN / 2)
        rot_collider(f'col_rampa{f + 1}', c, (SW, 0.1, L), ang, r, col)
        c2 = (SW - 0.04, y0 + NST * RISE / 2 + 0.55, z0 + NST * RUN / 2)
        rot_collider(f'col_ringhiera{f + 1}', c2, (0.08, 1.0, L), ang, r, col)
    gcol('col_pianerottolo', 0.0, SW, yl - 0.2, yl, z_land, z_land + LAND, r, col)
    gcol('col_ringhiera_pianerottolo', SW - 0.08, SW, yl, yl + 1.0, z_land, z_land + LAND, r, col)
    gempty('punto_arrivo', (SW / 2, FH, z_top), r, col)
    return [r]


# ============================================================ facciata-ballatoio
def plaster_wall(g, rnd, x0, x1, y0, y1, z0, z1, holes, face='x'):
    """muro intonacato (faccia esterna su x = x1 se face 'x', su z = z1 se face 'z'), coi buchi (porte, finestre)
    come rettangoli (a0, a1, y0, y1) lungo il muro; i pezzi fra i buchi sono scatole"""
    along0, along1 = (z0, z1) if face == 'x' else (x0, x1)
    # tagli lungo il muro: ogni buco divide il muro in colonne
    cuts = sorted({along0, along1, *[h[0] for h in holes], *[h[1] for h in holes]})
    for a, b in zip(cuts, cuts[1:]):
        mid = (a + b) / 2
        segs = [(y0, y1)]
        for h in holes:
            if h[0] <= mid <= h[1]:
                new = []
                for s0, s1 in segs:
                    if h[2] > s0:
                        new.append((s0, min(s1, h[2])))
                    if h[3] < s1:
                        new.append((max(s0, h[3]), s1))
                segs = new
        for s0, s1 in segs:
            if s1 - s0 < 0.01:
                continue
            c = YELLOW if rnd.random() > 0.3 else (0.84, 0.68, 0.34)
            if face == 'x':
                g.box(x0, x1, s0, s1, a, b, c)
            else:
                g.box(a, b, s0, s1, z0, z1, c)


def patches(g, rnd, n, plane, lo, hi, avoid, face='x'):
    """intonaco caduto (i mattoni sotto) e macchie d'umido sulla faccia del muro"""
    for i in range(n):
        w, h = rnd.uniform(0.25, 0.7), rnd.uniform(0.2, 0.5)
        a = rnd.uniform(lo[0] + w / 2, hi[0] - w / 2)
        y = rnd.uniform(lo[1] + h / 2, hi[1] - h / 2)
        if any(o[0] - w / 2 < a < o[1] + w / 2 and o[2] - h / 2 < y < o[3] + h / 2 for o in avoid):
            continue
        brick = rnd.random() < 0.6
        for row in range(int(h / 0.075)):
            yy = y - h / 2 + row * 0.075
            off = (row % 2) * 0.12
            nb = int(w / 0.25) + 1
            for k in range(nb):
                aa = a - w / 2 + off + k * 0.25
                if aa + 0.23 > a + w / 2 or not brick:
                    continue
                c = BRICK if (row + k) % 3 else BRICK_D
                if face == 'x':
                    g.box(plane - 0.02, plane + 0.003, yy + 0.005, yy + 0.07, aa, aa + 0.23, c)
                else:
                    g.box(aa, aa + 0.23, yy + 0.005, yy + 0.07, plane - 0.02, plane + 0.003, c)
        if not brick:  # macchia di umido, scura
            if face == 'x':
                g.box(plane, plane + 0.003, y - h / 2, y + h / 2, a - w / 2, a + w / 2, YELLOW_D)
            else:
                g.box(a - w / 2, a + w / 2, y - h / 2, y + h / 2, plane, plane + 0.003, YELLOW_D)


def piano():
    r, col = fk.root('facciata-ballatoio-piano', 0.0)
    P = fk.Part(920)
    g = G(P)
    rnd = random.Random(920)
    T = 0.35
    DZ0, DZ1, DH = -2.25, -1.35, 2.05  # la porta
    WZ0, WZ1, WY0, WY1 = 0.4, 1.3, 1.05, 1.95  # la finestrella della cucina
    BZ0, BZ1, BY0, BY1 = -0.75, -0.35, 1.85, 2.25  # la finestrella del bagno, in alto
    holes = [(DZ0, DZ1, 0.0, DH), (WZ0, WZ1, WY0, WY1), (BZ0, BZ1, BY0, BY1)]
    plaster_wall(g, rnd, -T, 0.0, 0.0, FH - 0.2, -HL, HL, holes)
    # la fascia della soletta, in alto, di cemento (sporge un poco, la riga fra i piani)
    g.box(-T, 0.03, FH - 0.2, FH, -HL, HL, CONC_D)
    # lo zoccolo scurito dalle scarpe e dalla pioggia
    g.box(0.0, 0.005, 0.0, 0.3, -HL, DZ0, YELLOW_D)
    g.box(0.0, 0.005, 0.0, 0.3, DZ1, HL, YELLOW_D)
    patches(g, rnd, 9, 0.0, (-HL, 0.4), (HL, FH - 0.3), [(h[0] - 0.1, h[1] + 0.1, h[2] - 0.1, h[3] + 0.1) for h in holes])
    # la crepa che scende dalla finestra
    for i in range(6):
        g.box(0.0, 0.004, WY0 - 0.12 * (i + 1), WY0 - 0.12 * i, WZ0 + 0.1 - i * 0.03, WZ0 + 0.11 - i * 0.03, (0.35, 0.3, 0.2),
              rot=(0.2 * (-1) ** i, 0, 0))
    # la porta: cornice, soglia, numero e campanello; l'anta imbottita di finta pelle con le borchie (pezzo porta)
    g.box(-T, 0.04, DH, DH + 0.08, DZ0 - 0.08, DZ1 + 0.08, WHITE)
    for z in (DZ0 - 0.08, DZ1):
        g.box(-T, 0.04, 0.0, DH, z, z + 0.08, WHITE)
    g.box(-T, 0.03, 0.0, 0.03, DZ0, DZ1, CONC_L)
    g.box(0.0, 0.015, 1.45, 1.6, DZ1 + 0.15, DZ1 + 0.3, (0.2, 0.3, 0.55))  # la targa del numero, blu
    g.box(0.015, 0.02, 1.5, 1.55, DZ1 + 0.18, DZ1 + 0.27, WHITE)
    g.box(0.0, 0.03, 1.3, 1.38, DZ1 + 0.15, DZ1 + 0.22, (0.85, 0.83, 0.78))  # il campanello
    g.tube((0.03, 1.34, DZ1 + 0.185), (0.04, 1.34, DZ1 + 0.185), 0.015, (0.8, 0.2, 0.15), seg=6)
    Dp = fk.Part(921)
    gd = G(Dp)
    xd = -0.12
    gd.box(xd - 0.04, xd, 0.02, DH - 0.02, DZ0 + 0.01, DZ1 - 0.01, (0.3, 0.2, 0.12))
    gd.box(xd, xd + 0.03, 0.08, DH - 0.08, DZ0 + 0.05, DZ1 - 0.05, LEATHER)
    for i in range(4):  # i rombi delle borchie
        for j in range(3):
            y = 0.35 + i * 0.45
            z = DZ0 + 0.18 + j * 0.27
            gd.blob(xd + 0.032, y, z, 0.008, 0.012, 0.012, (0.8, 0.65, 0.3), seg=5, rings=3)
    gd.box(xd + 0.03, xd + 0.07, 1.0, 1.03, DZ1 - 0.15, DZ1 - 0.05, METAL)  # la maniglia
    gd.box(xd + 0.03, xd + 0.035, 1.12, 1.18, DZ1 - 0.12, DZ1 - 0.08, (0.15, 0.15, 0.15))  # la serratura
    gd.tube((xd + 0.03, 1.55, (DZ0 + DZ1) / 2), (xd + 0.04, 1.55, (DZ0 + DZ1) / 2), 0.012, METAL, seg=6)  # lo spioncino
    e = gempty('pezzo_porta', (xd - 0.02, 0, DZ0 + 0.01), r, col)
    import bpy
    bpy.context.view_layer.update()
    ob = Dp.make('porta', e, col)
    ob.matrix_parent_inverse = e.matrix_world.inverted()
    gempty('punto_porta', (0.0, 0.0, (DZ0 + DZ1) / 2), r, col)
    # la finestrella della cucina: telaio bianco, vetro, tendina, davanzale, sbarre
    g.box(-T, -0.08, WY0, WY1, WZ0, WZ0 + 0.06, WHITE)
    g.box(-T, -0.08, WY0, WY1, WZ1 - 0.06, WZ1, WHITE)
    g.box(-T, -0.08, WY0, WY0 + 0.06, WZ0, WZ1, WHITE)
    g.box(-T, -0.08, WY1 - 0.06, WY1, WZ0, WZ1, WHITE)
    g.box(-0.12, -0.08, WY0, WY1, (WZ0 + WZ1) / 2 - 0.025, (WZ0 + WZ1) / 2 + 0.025, WHITE)
    g.box(-0.2, -0.19, WY0 + 0.25, WY1 - 0.06, WZ0 + 0.06, WZ1 - 0.06, (0.9, 0.85, 0.7))  # la tendina dietro, a mezza altezza
    for i in range(6):
        z = WZ0 + 0.1 + i * 0.14
        g.box(-0.205, -0.2, WY0 + 0.3, WY1 - 0.08, z, z + 0.05, (0.85, 0.5, 0.45))
    g.box(-0.05, 0.08, WY0 - 0.05, WY0, WZ0 - 0.05, WZ1 + 0.05, CONC_L)  # il davanzale col barattolo
    g.tube((0.02, WY0, WZ1 - 0.15), (0.02, WY0 + 0.14, WZ1 - 0.15), 0.04, (0.7, 0.2, 0.15), seg=8)
    for i in range(6):  # le sbarre (al primo piano tutti le hanno)
        z = WZ0 + 0.05 + i * (WZ1 - WZ0 - 0.1) / 5
        g.tube((0.06, WY0 - 0.02, z), (0.06, WY1 + 0.03, z), 0.01, (0.2, 0.2, 0.2), seg=4)
    for y in (WY0 + 0.15, WY1 - 0.1):
        g.tube((0.06, y, WZ0 - 0.02), (0.06, y, WZ1 + 0.02), 0.01, (0.2, 0.2, 0.2), seg=4)
    # la finestrella del bagno, con lo sportello di legno
    g.box(-T, -0.05, BY0, BY0 + 0.04, BZ0, BZ1, WHITE)
    g.box(-0.1, -0.07, BY0 + 0.04, BY1, BZ0 + 0.03, BZ1 - 0.03, (0.5, 0.55, 0.5))
    # la scatola del contatore e il filo della luce lungo il muro
    g.box(0.0, 0.1, 1.5, 1.85, 2.0, 2.4, (0.55, 0.57, 0.6))
    g.box(0.1, 0.105, 1.55, 1.6, 2.05, 2.35, (0.9, 0.9, 0.88))
    g.tube((0.03, 1.85, 2.2), (0.03, FH - 0.22, 2.2), 0.01, (0.15, 0.15, 0.15), seg=4)
    g.tube((0.03, FH - 0.22, 2.2), (0.03, FH - 0.22, HL), 0.01, (0.15, 0.15, 0.15), seg=4)
    # la cassetta delle lettere di latta, storta, vicino alla porta
    g.box(0.0, 0.09, 1.0, 1.3, DZ0 - 0.45, DZ0 - 0.2, (0.3, 0.42, 0.55), rot=(0.06, 0, 0))
    g.box(0.09, 0.095, 1.2, 1.22, DZ0 - 0.42, DZ0 - 0.23, (0.1, 0.1, 0.1))
    P.make('muro', r, col)
    V = fk.Part(922)
    gv = G(V)
    gv.box(-0.16, -0.15, WY0 + 0.06, WY1 - 0.06, WZ0 + 0.06, WZ1 - 0.06, GLASS)
    V.make('vetro_cucina', r, col)
    gcol('col_muro_s', -T, 0.0, 0.0, FH, -HL, DZ0 - 0.08, r, col)
    gcol('col_muro_d', -T, 0.0, 0.0, FH, DZ1 + 0.08, HL, r, col)
    gcol('col_sopra_porta', -T, 0.0, DH, FH, DZ0 - 0.08, DZ1 + 0.08, r, col)
    return r


def testata():
    r, col = fk.root('facciata-ballatoio-testata', 9.0)
    P = fk.Part(930)
    g = G(P)
    rnd = random.Random(930)
    T = 0.35
    WX0, WX1, WY0, WY1 = -4.4, -3.6, 1.6, 2.3  # la finestrella della scala dentro (o della dispensa)
    plaster_wall(g, rnd, -BD, 0.0, 0.0, FH - 0.2, -T, 0.0, [(WX0, WX1, WY0, WY1)], face='z')
    g.box(-BD, 0.03, FH - 0.2, FH, -T, 0.03, CONC_D)
    g.box(-BD, 0.0, 0.0, 0.3, 0.0, 0.005, YELLOW_D)
    # gli spigoli dell'angolo, a bugne di intonaco più chiaro
    for i in range(7):
        y = i * 0.38
        w = 0.35 if i % 2 else 0.22
        g.box(-w, 0.02, y + 0.02, y + 0.34, 0.0, 0.02, (0.9, 0.8, 0.5))
    patches(g, rnd, 9, 0.0, (-BD, 0.4), (0.0, FH - 0.3), [(WX0 - 0.1, WX1 + 0.1, WY0 - 0.1, WY1 + 0.1)], face='z')
    # la finestrella, con la grata
    for a, b, y0, y1 in ((WX0, WX0 + 0.05, WY0, WY1), (WX1 - 0.05, WX1, WY0, WY1), (WX0, WX1, WY0, WY0 + 0.05),
                         (WX0, WX1, WY1 - 0.05, WY1)):
        g.box(a, b, y0, y1, -T, -0.08, WHITE)
    g.box(WX0 + 0.05, WX1 - 0.05, WY0 + 0.05, WY1 - 0.05, -0.2, -0.19, (0.12, 0.14, 0.15))
    for i in range(4):
        x = WX0 + 0.1 + i * 0.2
        g.tube((x, WY0, 0.05), (x, WY1, 0.05), 0.01, (0.2, 0.2, 0.2), seg=4)
    # il pluviale che scende all'angolo dietro e lo scarabocchio col gesso
    g.tube((-BD + 0.12, 0.0, 0.1), (-BD + 0.12, FH, 0.1), 0.05, (0.45, 0.46, 0.45), seg=8)
    for k in range(4):
        g.box(-BD + 0.07, -BD + 0.17, 0.5 + k * 0.7, 0.53 + k * 0.7, 0.04, 0.16, (0.35, 0.35, 0.34))
    for i in range(5):
        g.box(-2.0 + i * 0.12, -1.92 + i * 0.12, 0.9 + (i % 2) * 0.1, 0.93 + (i % 2) * 0.1, 0.0, 0.004, (0.95, 0.95, 0.92))
    P.make('muro', r, col)
    gcol('col_muro', -BD, 0.0, 0.0, FH, -T, 0.0, r, col)
    return r


EAVE_F = 1.6  # sporgenza davanti, sopra il ballatoio
EAVE_B = 0.4
PITCH = math.radians(25)


def roof_y(x):
    """quota della falda a quella x (il colmo sta a metà palazzo, x = -BD/2)"""
    return (BD / 2 - abs(x + BD / 2)) * math.tan(PITCH)


def tin_strips(g, rnd, p0, p1, along, n, width, col_a, col_b):
    """le lamiere ondulate: strisce lungo la pendenza, fra p0 e p1, ripetute lungo `along`"""
    for i in range(n):
        off = along * (i / n)
        a = Vector(p0) + off
        b = Vector(p1) + off
        c = col_a if rnd.random() > 0.25 else col_b
        g.tube(tuple(a + Vector((0, 0.03, 0))), tuple(b + Vector((0, 0.03, 0))), width, c, seg=4)


def tetto():
    r, col = fk.root('facciata-ballatoio-tetto', 13.0)
    P = fk.Part(940)
    g = G(P)
    rnd = random.Random(940)
    xr = -BD / 2
    yr = roof_y(xr)
    xf, yf = EAVE_F, roof_y(0) - EAVE_F * math.tan(PITCH)
    xb, yb = -BD - EAVE_B, roof_y(-BD) - EAVE_B * math.tan(PITCH)
    # le due falde, lastre spesse 8 cm
    slab(P, [(xf, yf, HL), (xf, yf, -HL), (xr, yr, -HL), (xr, yr, HL)], 0.08, TIN)
    slab(P, [(xr, yr, HL), (xr, yr, -HL), (xb, yb, -HL), (xb, yb, HL)], 0.08, TIN)
    # le onde della lamiera e le toppe arrugginite
    tin_strips(g, rnd, (xf, yf, -HL + 0.05), (xr, yr, -HL + 0.05), Vector((0, 0, 2 * HL)), 46, 0.02, (0.56, 0.58, 0.56), TIN_R)
    tin_strips(g, rnd, (xb, yb, -HL + 0.05), (xr, yr, -HL + 0.05), Vector((0, 0, 2 * HL)), 46, 0.02, (0.56, 0.58, 0.56), TIN_R)
    for i in range(5):
        t = rnd.uniform(0.15, 0.85)
        z = rnd.uniform(-HL + 0.6, HL - 0.6)
        side = rnd.choice((0, 1))
        p = Vector((xf, yf, z)).lerp(Vector((xr, yr, z)), t) if side == 0 else Vector((xb, yb, z)).lerp(Vector((xr, yr, z)), t)
        g.sub(Matrix.Translation(tuple(p)) @ Matrix.Rotation(-PITCH if side == 0 else PITCH, 4, "Z")).box(
            -0.5, 0.5, 0.05, 0.065, -0.4, 0.4, TIN_R)
    # il colmo, la grondaia davanti e dietro, le staffe sopra il ballatoio
    g.tube((xr, yr + 0.06, -HL), (xr, yr + 0.06, HL), 0.08, (0.42, 0.42, 0.4), seg=6)
    for x, y in ((xf, yf), (xb, yb)):
        g.tube((x + (0.06 if x > 0 else -0.06), y - 0.04, -HL), (x + (0.06 if x > 0 else -0.06), y - 0.04, HL), 0.07,
               (0.45, 0.46, 0.45), seg=6)
    for z in (-HL + 0.2, 0.0, HL - 0.2):
        g.tube((0.0, -0.6, z), (xf - 0.1, yf - 0.06, z), 0.03, GREEN_D, seg=5)  # il puntone dal muro
    # il cornicione sopra i muri e la trave di gronda
    g.box(-0.35, 0.1, -0.1, 0.05, -HL, HL, CONC_D)
    g.box(-BD - 0.1, -BD + 0.35, -0.1, 0.05, -HL, HL, CONC_D)
    # un comignolo di mattoni e l'antenna su una casa sì e una no: qui sì
    cx, cz = -BD / 2 - 1.0, 1.5
    cy = roof_y(cx)
    g.box(cx - 0.3, cx + 0.3, cy - 0.3, cy + 0.9, cz - 0.25, cz + 0.25, BRICK)
    g.box(cx - 0.35, cx + 0.35, cy + 0.9, cy + 0.98, cz - 0.3, cz + 0.3, CONC_D)
    g.tube((cx + 0.6, roof_y(cx + 0.6), -1.0), (cx + 0.6, roof_y(cx + 0.6) + 1.8, -1.0), 0.02, METAL, seg=4)
    for i in range(4):
        y = roof_y(cx + 0.6) + 1.2 + i * 0.15
        g.tube((cx + 0.6, y, -1.0 - 0.3 + i * 0.05), (cx + 0.6, y, -1.0 + 0.3 - i * 0.05), 0.008, METAL, seg=3)
    P.make('tetto', r, col)
    return r


def tetto_testata():
    """la falda della testata: dal colmo, a 4 m dalla testata, scende verso +z fino alla gronda (oltre z = 0)"""
    r, col = fk.root('facciata-ballatoio-tetto-testata', 24.0)
    P = fk.Part(950)
    g = G(P)
    rnd = random.Random(950)
    xr = -BD / 2
    yr = roof_y(xr)
    zr = -BD / 2  # dove comincia il colmo (4 m dentro)
    xf, yf = EAVE_F, roof_y(0) - EAVE_F * math.tan(PITCH)
    xb, yb = -BD - EAVE_B, roof_y(-BD) - EAVE_B * math.tan(PITCH)
    ze = EAVE_B  # la gronda della testata, oltre il muro
    ye = -EAVE_B * math.tan(PITCH)
    # le due falde lunghe, trapezi: dal colmo fino all'angolo della testata
    tri_slab(P, [(xr, yr, zr), (xf, yf, zr), (xf, yf, ze)], 0.08, TIN)
    tri_slab(P, [(xb, yb, zr), (xr, yr, zr), (xb, yb, ze)], 0.08, TIN)
    # i due spicchi che salgono dalla gronda agli spigoli (i displuvi) e la falda di testa, triangolare
    tri_slab(P, [(xr, yr, zr), (xb, yb, ze), (xf, yf, ze)], 0.08, TIN)
    # le onde della lamiera sulla falda di testa
    for i in range(30):
        t = (i + 0.5) / 30
        p = Vector((xb, yb, ze)).lerp(Vector((xf, yf, ze)), t)
        q = Vector((xr, yr, zr))
        c = (0.56, 0.58, 0.56) if rnd.random() > 0.25 else TIN_R
        g.tube(tuple(p + Vector((0, 0.03, 0))), tuple(p.lerp(q, 0.85 - 0.8 * abs(2 * t - 1)) + Vector((0, 0.03, 0))), 0.02, c, seg=4)
    # i displuvi, coperti di lamiera piegata
    for x, y in ((xf, yf), (xb, yb)):
        g.tube((xr, yr + 0.05, zr), (x, y + 0.05, ze), 0.07, (0.42, 0.42, 0.4), seg=6)
    g.tube((xr, yr + 0.06, zr - 0.2), (xr, yr + 0.06, zr), 0.08, (0.42, 0.42, 0.4), seg=6)
    # la grondaia della testata
    g.tube((xb, yb - 0.04, ze + 0.06), (xf, yf - 0.04, ze + 0.06), 0.07, (0.45, 0.46, 0.45), seg=6)
    g.box(-BD - 0.1, 0.1, -0.1, 0.05, -0.1, 0.35, CONC_D)
    P.make('tetto', r, col)
    return r


def facciata():
    piano()
    testata()
    tetto()
    tetto_testata()


# ballatoio e scala-esterna sono rifatti in casa_ballatoio.py (30 dicembre): qui non si esportano più
ASSETS = {'facciata-ballatoio': facciata}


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
