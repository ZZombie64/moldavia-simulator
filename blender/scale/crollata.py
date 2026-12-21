# La scala crollata (docs/persone-nuove.md, «Tre tipi di scala», punto 8; come si gioca: docs/design.md,
# «Tipi di scala»). Una rampa della scala di oggi spaccata a metà, la barricata di rottami che la chiude e il cartello.
# Misure della scala di oggi (client/src/world/city/stairwell.ts): rampa larga 1,4, 8 gradini da 17,5 cm su 3 m,
# gradini spessi 30 cm, corrimano rosso a 0,95 sopra la rampa; vano largo 2,8, piano alto 2,8.
#   rampa-crollata     origine a terra all'attacco della rampa, al centro della sua larghezza; la rampa sale verso +x
#                      fino al pianerottolo di mezzo (x = 3, y = 1,4), larga in z da -0,7 a 0,7. Il corrimano sta sul
#                      lato +z. Sotto, il mucchio di macerie (col_ a gradoni di 25 cm); sopra, i gradini 5–8 appesi.
#   barricata-rottami  larga quanto la rampa (z da -0,7 a 0,7: fino al 21 dicembre 2026 quanto il vano, e chiudeva
#                      anche la rampa che arriva da sotto), alta fino al soffitto (2,8), spessa 0,8; davanti +x (da dove
#                      arriva chi sale). Varianti intera e sfondata (buco di 1 m in mezzo, roba per terra).
#   cartello-pericolo  cartone scritto a mano, appeso col fil di ferro: origine sul corrimano, dove pende; la
#                      scritta guarda +x.
# Coordinate del gioco: x, y su, z. Si lancia: crollata.run(cartella blender/, [id...]).
import math, random, builtins
import bpy
from mathutils import Matrix, Vector
from arsenale import G, gempty
fk = builtins.fk

RISE, RUN, STEPS = 0.175, 0.375, 8
HW = 0.7  # mezza larghezza della rampa
CONC = (0.6, 0.58, 0.53)
CONC_D = (0.47, 0.45, 0.41)
CONC_L = (0.68, 0.66, 0.6)
BROKEN = (0.52, 0.5, 0.45)  # il cemento spaccato, appena più scuro
DUST = (0.74, 0.72, 0.66)
EDGE = (0.3, 0.3, 0.3)
REBAR = (0.4, 0.22, 0.12)
RAIL = (0.42, 0.13, 0.1)
BRICK = (0.62, 0.3, 0.2)
WOOD = (0.5, 0.33, 0.18)
WOOD_D = (0.36, 0.22, 0.11)
WOOD_G = (0.55, 0.5, 0.42)  # assi vecchie, grigie
VENEER = (0.48, 0.27, 0.14)
TIRE = (0.09, 0.09, 0.1)
METAL = (0.45, 0.46, 0.48)
RUST = (0.45, 0.25, 0.12)
WIRE = (0.38, 0.36, 0.33)
CARD = (0.66, 0.54, 0.36)
INK = (0.08, 0.07, 0.1)
INK_R = (0.7, 0.1, 0.08)


def rot_collider(name, c, size, angle_z, parent, col):
    """scatola d'urto girata attorno all'asse z del gioco (la pendenza della rampa): c centro, size misure"""
    ob = fk.collider(name, -size[0] / 2, size[0] / 2, -size[2] / 2, size[2] / 2, -size[1] / 2, size[1] / 2, parent, col)
    ob.location = (c[0], -c[2], c[1])
    ob.rotation_euler = (0, -angle_z, 0)  # in Blender l'asse z del gioco è -y: girare di +a in gioco è -a su y
    return ob


def gcol(name, x0, x1, y0, y1, z0, z1, r, col):
    """scatola d'urto in coordinate del gioco"""
    return fk.collider(name, x0, x1, -z1, -z0, y0, y1, r, col)


def chunk(g, rnd, x, y, z, s, colr=BROKEN):
    """un pezzo di cemento spaccato: una scatola storta con lo spigolo più chiaro"""
    sx, sy, sz = s * rnd.uniform(0.7, 1.3), s * rnd.uniform(0.35, 0.7), s * rnd.uniform(0.7, 1.3)
    rot = (rnd.uniform(-0.5, 0.5), rnd.uniform(0, math.pi), rnd.uniform(-0.5, 0.5))
    c = tuple(v * rnd.uniform(0.9, 1.08) for v in colr)
    g.cbox(x, y + sy * 0.35, z, sx, sy, sz, c, rot=rot, taper=rnd.uniform(0, 0.3))


# ============================================================ rampa-crollata
def rampa():
    r, col = fk.root('rampa-crollata')
    P = fk.Part(801)
    g = G(P)
    rnd = random.Random(801)
    ang = math.atan2(STEPS * RISE, STEPS * RUN)
    BREAK = 4  # i gradini da 4 in su restano appesi (il 5° del giro dal basso è il primo intero)
    # i gradini di sopra, ancora attaccati al pianerottolo
    for j in range(BREAK, STEPS):
        top = RISE * (j + 1)
        x0, x1 = RUN * j, RUN * (j + 1)
        c = CONC if j % 2 else (0.57, 0.55, 0.5)
        if j == BREAK:
            # il primo gradino appeso è spaccato: un pezzo di traverso, più corto da un lato
            g.box(x0 + 0.06, x1, top - 0.3, top, -HW + 0.25, HW, c, rot=(0.05, 0, -0.04))
        else:
            g.box(x0, x1, top - 0.3, top, -HW, HW, c)
        # lo spigolo consumato
        g.box(x0 - 0.005, x0 + 0.03, top - 0.025, top + 0.002, -HW + 0.05, HW - 0.05, EDGE if j % 3 else CONC_D)
    # la soletta sotto i gradini appesi, che finisce frastagliata
    xs = RUN * BREAK
    L = (STEPS * RUN - xs) / math.cos(ang)
    m = Matrix.Translation((STEPS * RUN, STEPS * RISE - 0.2125, 0)) @ Matrix.Rotation(ang, 4, "Z")
    gs = g.sub(m)
    gs.box(-L, 0, -0.14, 0.0, -HW, HW, CONC_D)
    # il bordo spaccato: denti di cemento a quote diverse, e i ferri che spuntano piegati
    for i in range(7):
        z = -HW + (i + 0.5) * (2 * HW / 7)
        d = rnd.uniform(0.04, 0.2)
        gs.box(-L - d, -L + 0.02, -0.14 + rnd.uniform(0, 0.05), -0.02 - rnd.uniform(0, 0.05), z - 0.1, z + 0.1, BROKEN,
               rot=(rnd.uniform(-0.3, 0.3), 0, rnd.uniform(-0.2, 0.2)))
    for i in range(9):
        z = -HW + 0.08 + i * (2 * HW - 0.16) / 8
        a = (-L + 0.05, -0.08, z)
        b = (-L - rnd.uniform(0.15, 0.4), -0.08 - rnd.uniform(0.05, 0.35), z + rnd.uniform(-0.08, 0.08))
        cc = (b[0] - rnd.uniform(0.02, 0.12), b[1] - rnd.uniform(0.05, 0.2), b[2] + rnd.uniform(-0.1, 0.1))
        gs.tube(a, b, 0.008, REBAR, seg=5)
        if i % 2:
            gs.tube(b, cc, 0.008, REBAR, seg=5)
    for i in range(3):  # i ferri di traverso, quelli che legano
        gs.tube((-L - 0.05, -0.1 - i * 0.02, -HW + 0.05), (-L - 0.08, -0.1 - i * 0.02, HW - 0.05), 0.006, REBAR, seg=4)
    # sotto la soletta, gli intonaci staccati: macchie di umido
    for i in range(4):
        gs.box(-L + 0.1 + i * 0.25, -L + 0.25 + i * 0.25, -0.142, -0.14, -0.5 + (i % 2) * 0.3, -0.1 + (i % 2) * 0.4,
               (0.42, 0.4, 0.34))
    # il corrimano: sopra resta, sotto si spezza e pende
    yr = 0.95
    rail0 = (xs + 0.1, RISE * BREAK + yr + 0.04, HW - 0.04)
    rail1 = (STEPS * RUN, STEPS * RISE + yr, HW - 0.04)
    g.tube(rail0, rail1, 0.03, RAIL, seg=6)
    for j in range(BREAK + 1, STEPS, 2):
        x = RUN * (j + 0.5)
        y = RISE * (j + 1)
        g.tube((x, y, HW - 0.04), (x, y + yr - 0.05 + 0.03 * (x - xs), HW - 0.04), 0.012, EDGE, seg=5)
    hang = (xs - 0.25, rail0[1] - 0.75, HW - 0.1)
    g.tube(rail0, hang, 0.03, RAIL, seg=6)  # il pezzo che pende
    g.tube((xs + 0.05, rail0[1] - 0.02, HW - 0.04), (xs - 0.3, 0.6, HW - 0.15), 0.012, EDGE, seg=5)  # sostegno storto
    gempty('punto_corrimano', (xs + 0.55, RISE * (BREAK + 1) + yr + 0.04 + 0.2, HW - 0.04), r, col)

    # il mucchio: i gradini di sotto caduti, pezzi di soletta, mattoni, calcinacci, polvere
    # (da 0 a xs + 0,2, a gradoni: dal pavimento si sale fino al primo gradino appeso)
    tiers = ((0.0, 0.25, 0.25), (0.45, 0.5, 0.5), (0.95, 0.75, 0.75))  # x di partenza, quota, altezza dei pezzi
    pile_end = xs + 0.05
    # i gradini interi caduti, di traverso
    for j, (x, y, a) in enumerate(((0.35, 0.0, 0.25), (0.9, 0.18, -0.35), (1.3, 0.38, 0.5))):
        g.cbox(x, y + 0.13, rnd.uniform(-0.25, 0.25), RUN * 1.05, 0.28, 2 * HW * 0.8, (0.57, 0.55, 0.5),
               rot=(rnd.uniform(-0.25, 0.25), a, rnd.uniform(-0.2, 0.2)))
    # un pezzo di soletta grande, appoggiato di sbieco al gradone più alto
    g.cbox(1.15, 0.45, -0.2, 0.9, 0.14, 1.0, CONC_D, rot=(0.15, 0.3, 0.35))
    for i in range(8):
        gs2 = (rnd.uniform(1.0, 1.4), rnd.uniform(0.4, 0.5), rnd.uniform(-0.6, 0.2))
        gs_ = g.sub(Matrix.Translation(gs2) @ Matrix.Rotation(0.35, 4, 'Z'))
        gs_.tube((0, 0.0, 0), (-rnd.uniform(0.1, 0.3), rnd.uniform(0.05, 0.2), rnd.uniform(-0.05, 0.05)), 0.008, REBAR, seg=4)
    # il mucchio di calcinacci, che riempie fra i gradoni (gonfio in mezzo, basso ai lati)
    for i in range(110):
        x = rnd.uniform(-0.25, pile_end)
        zz = rnd.uniform(-HW - 0.15, HW + 0.15)
        # quota del mucchio lì: i gradoni, meno ai lati
        h = 0.08
        for tx, ty, _ in tiers:
            if x > tx:
                h = ty
        h *= 1 - 0.5 * (abs(zz) / (HW + 0.15)) ** 2
        y = rnd.uniform(0, h * 0.85)
        s = rnd.uniform(0.07, 0.22)
        if rnd.random() < 0.15:
            g.cbox(x, y + 0.04, zz, 0.25, 0.07, 0.12, tuple(v * rnd.uniform(0.85, 1.05) for v in BRICK),
                   rot=(rnd.uniform(-0.6, 0.6), rnd.uniform(0, 3), rnd.uniform(-0.6, 0.6)))
        else:
            chunk(g, rnd, x, y, zz, s)
    # la cima di ogni gradone: lastre quasi piane, così si sale senza saltare
    for k, (tx, ty, _) in enumerate(tiers):
        x1 = tiers[k + 1][0] if k + 1 < len(tiers) else pile_end
        for zz in (-0.35, 0.05, 0.4):
            g.cbox((tx + x1) / 2 + rnd.uniform(-0.05, 0.05), ty - 0.06, zz, (x1 - tx) * 0.95, 0.1, 0.42, BROKEN,
                   rot=(rnd.uniform(-0.08, 0.08), rnd.uniform(-0.3, 0.3), rnd.uniform(-0.08, 0.08)))
    # la polvere per terra, larga attorno al mucchio, e i sassolini sparsi
    D = fk.Part(802)
    gd = G(D)
    for i in range(9):
        x = rnd.uniform(-0.9, pile_end + 0.4)
        zz = rnd.uniform(-1.1, 1.1)
        gd.blob(x, 0.004, zz, rnd.uniform(0.15, 0.3), 0.004, rnd.uniform(0.12, 0.28), DUST, seg=8, rings=3)
    for i in range(40):
        x = rnd.uniform(-1.0, pile_end + 0.3)
        zz = rnd.uniform(-1.2, 1.2)
        gd.cbox(x, 0.015, zz, 0.04, 0.03, 0.035, BROKEN, rot=(0, rnd.uniform(0, 3), 0))
    D.make('piatto_polvere', r, col)
    # polvere anche sui gradini appesi
    for j in range(BREAK, STEPS):
        top = RISE * (j + 1)
        g.box(RUN * j + 0.05, RUN * (j + 1) - 0.02, top, top + 0.004, -0.5, 0.45, DUST)
    P.make('rampa', r, col)

    # urti: il mucchio liscio come una rampa (a gradoni da 25 cm ci si incastrava) e la rampa appesa, liscia
    p0, p1 = (tiers[0][0] - 0.35, 0.0), (tiers[-1][0] + 0.1, tiers[-1][1])
    a = math.atan2(p1[1] - p0[1], p1[0] - p0[0])
    rot_collider('col_macerie1', ((p0[0] + p1[0]) / 2 + 0.05 * math.sin(a), p1[1] / 2 - 0.05 * math.cos(a), 0),
                 (math.hypot(p1[0] - p0[0], p1[1]), 0.1, 2 * HW), a, r, col)
    gcol('col_macerie2', p1[0] - 0.02, pile_end + 0.1, 0, tiers[-1][1], -HW, HW, r, col)
    span = STEPS * RUN - xs
    rise = STEPS * RISE - RISE * BREAK
    c = ((xs + STEPS * RUN) / 2, (RISE * BREAK + STEPS * RISE) / 2 - 0.05, 0)
    rot_collider('col_rampa', c, (math.hypot(span, rise), 0.1, 2 * HW), ang, r, col)
    return [r]


# ============================================================ barricata-rottami
BW, BH, BD = 1.4, 2.8, 0.4  # mezza larghezza, altezza, mezza profondità


def tire(g, x, y, z, rad, tub, axis_rot, rnd):
    """un copertone: un anello di tubi, girato come axis_rot (rx, ry, rz) attorno al suo centro"""
    M = Matrix.Translation((x, y, z)) @ Matrix.Rotation(axis_rot[1], 4, 'Y') @ Matrix.Rotation(axis_rot[0], 4, 'X') \
        @ Matrix.Rotation(axis_rot[2], 4, 'Z')
    s = g.sub(M)
    n = 12
    for i in range(n):
        a0, a1 = 2 * math.pi * i / n, 2 * math.pi * (i + 1) / n
        s.tube((rad * math.cos(a0), rad * math.sin(a0), 0), (rad * math.cos(a1), rad * math.sin(a1), 0), tub, TIRE, seg=7)
    for i in range(n):  # il battistrada, tacche più chiare
        a = 2 * math.pi * (i + 0.5) / n
        s.cbox((rad + tub * 0.8) * math.cos(a), (rad + tub * 0.8) * math.sin(a), 0, 0.03, 0.03, tub * 1.6, (0.16, 0.16, 0.17),
               rot=(0, 0, a))


def wardrobe(g, rnd, x, y, z, lying=True, broken=False):
    """l'armadio a due ante, sdraiato sul fianco (lungo in z), con le ante verso +x"""
    L, Hh, Dd = 1.8, 0.95, 0.55  # lungo, largo (qui in altezza), profondo
    if broken:
        L = 0.9
    g.box(x - Dd / 2, x + Dd / 2, y, y + Hh, z - L / 2, z + L / 2, VENEER)
    g.box(x + Dd / 2, x + Dd / 2 + 0.02, y + 0.03, y + Hh / 2 - 0.01, z - L / 2 + 0.03, z + L / 2 - 0.03, (0.52, 0.3, 0.16))
    g.box(x + Dd / 2, x + Dd / 2 + 0.02, y + Hh / 2 + 0.01, y + Hh - 0.03, z - L / 2 + 0.03, z + L / 2 - 0.03, (0.5, 0.29, 0.15))
    for s in (-1, 1):
        g.box(x + Dd / 2 + 0.02, x + Dd / 2 + 0.05, y + Hh / 2 + s * 0.06 - 0.01, y + Hh / 2 + s * 0.06 + 0.01, z - 0.1, z + 0.1,
              (0.75, 0.7, 0.55))
    # graffi e il pezzo d'impiallacciatura saltato
    g.box(x + Dd / 2 + 0.02, x + Dd / 2 + 0.022, y + 0.2, y + 0.35, z - 0.6, z - 0.2, (0.66, 0.55, 0.38))
    if broken:
        for i in range(5):  # schegge dove si è spezzato
            g.cbox(x + rnd.uniform(-0.2, 0.2), y + rnd.uniform(0.1, Hh - 0.1), z + L / 2 + 0.03, 0.08, 0.06, 0.12,
                   (0.62, 0.45, 0.28), rot=(rnd.uniform(-1, 1), rnd.uniform(-1, 1), 0))


def chair(g, x, y, z, rot):
    """la sedia di legno, girata come rot attorno al suo centro (sotto il sedile)"""
    s = g.sub(Matrix.Translation((x, y, z)) @ Matrix.Rotation(rot[1], 4, 'Y') @ Matrix.Rotation(rot[0], 4, 'X')
              @ Matrix.Rotation(rot[2], 4, 'Z'))
    s.box(-0.21, 0.21, -0.02, 0.02, -0.21, 0.21, WOOD)
    for a in (-0.18, 0.18):
        for b in (-0.18, 0.18):
            s.box(a - 0.02, a + 0.02, -0.45, -0.02, b - 0.02, b + 0.02, WOOD_D)
    for b in (-0.18, 0.18):
        s.box(-0.2, -0.16, 0.02, 0.5, b - 0.02, b + 0.02, WOOD_D)
    s.box(-0.21, -0.17, 0.32, 0.48, -0.19, 0.19, WOOD)


def barbed(g, z0, z1, y, x, rnd, gap=None):
    """il filo spinato in rotolo: una spirale lunga in z, con le spine"""
    loops = int((z1 - z0) / 0.12)
    rad = 0.16
    prev = None
    for i in range(loops * 8 + 1):
        t = i / 8
        a = 2 * math.pi * t
        z = z0 + (z1 - z0) * i / (loops * 8)
        p = (x + rad * math.cos(a) * 0.9, y + rad * math.sin(a), z)
        if prev and not (gap and gap[0] < z < gap[1]):
            g.tube(prev, p, 0.004, WIRE, seg=3)
            if i % 2:
                g.tube(p, (p[0] + rnd.uniform(-0.03, 0.03), p[1] + rnd.uniform(-0.03, 0.03), p[2] + 0.02), 0.002, WIRE, seg=3)
        prev = p


def barricata_one(broken, x_row):
    name = 'barricata-rottami-' + ('sfondata' if broken else 'intera')
    r, col = fk.root(name, x_row)
    P = fk.Part(810 + broken)
    g = G(P)
    rnd = random.Random(810)
    GAP = 0.5  # mezzo buco della variante sfondata
    # in basso: l'armadio sdraiato, di traverso al vano (in sfondata spezzato in due, i pezzi ai lati)
    if not broken:
        wardrobe(g, rnd, 0.0, 0.0, -0.35, broken=False)
    else:
        wardrobe(g, rnd, 0.0, 0.0, -0.95, broken=True)
    # a destra dell'armadio, due copertoni impilati e una cassa
    tire(g, 0.05, 0.11, 1.0, 0.24, 0.1, (math.pi / 2, 0, 0), rnd)
    tire(g, 0.0, 0.31, 1.0, 0.24, 0.1, (math.pi / 2, 0.2, 0), rnd)
    # la rete del letto in piedi, appoggiata sopra l'armadio e i copertoni, un po' inclinata verso dietro
    if not broken:
        s = g.sub(Matrix.Translation((0.1, 1.5, 0.0)) @ Matrix.Rotation(-0.12, 4, 'Z'))
        bedspring_vertical(s, 1.9, 1.0, rnd)
    else:
        # sfondata: la rete è caduta in avanti, per terra davanti alla barricata, piegata
        s = g.sub(Matrix.Translation((0.95, 0.06, 0.1)) @ Matrix.Rotation(-math.pi / 2 + 0.06, 4, 'Z'))
        bedspring_vertical(s, 1.9, 1.0, rnd, holes=True)
    # le assi inchiodate di traverso, da muro a muro (sfondata: spezzate nel buco)
    for i, (y, a) in enumerate(((1.05, 0.06), (1.45, -0.08), (1.85, 0.1), (2.2, -0.05), (0.75, -0.12))):
        c = WOOD_G if i % 2 else WOOD
        x = 0.32 + (i % 2) * 0.04
        if not broken:
            g.cbox(x, y, 0, 0.03, 0.14, 2 * BW - 0.05, c, rot=(a, 0, 0))
        else:
            for sgn in (-1, 1):
                zc = sgn * (BW + GAP + rnd.uniform(-0.15, 0.05)) / 2
                ln = BW - GAP - 0.05 + rnd.uniform(-0.1, 0.05)
                g.cbox(x, y + sgn * a * zc * 0.3, zc, 0.03, 0.14, ln, c, rot=(a + sgn * 0.1, 0, 0))
        for zz in (-BW + 0.08, BW - 0.08):  # i chiodi alle teste, nel muro
            g.cbox(x + 0.02, y, zz, 0.02, 0.02, 0.02, METAL)
    # le assi verticali ai lati, contro i muri, e due puntelli
    for zz in (-BW + 0.1, BW - 0.1):
        g.box(0.26, 0.3, 0.0, BH - 0.05, zz - 0.07, zz + 0.07, WOOD_D)
    for zz in (-1.05, 1.05):
        g.tube((-0.9, 0.0, zz), (-0.15, 1.6, zz * 0.95), 0.05, WOOD_D, seg=6)  # puntelli dietro
    # sopra: la sedia a gambe all'aria, un comodino, sacchi di sabbia, materasso arrotolato
    if not broken:
        chair(g, -0.05, 2.25, -0.5, (math.pi, 0.4, 0.1))
        g.box(-0.25, 0.2, 2.05, 2.5, 0.35, 0.8, VENEER)
        g.box(0.2, 0.22, 2.1, 2.25, 0.4, 0.75, (0.52, 0.3, 0.16))
    else:
        chair(g, 0.9, 0.22, -0.2, (math.pi / 2, 0.8, 0.0))  # caduta davanti, di fianco
        g.box(-0.25, 0.2, 2.05, 2.5, 0.75, 1.2, VENEER)
    for zz in (-1.1, -0.65, 0.55, 1.05):  # sacchi di sabbia sopra l'armadio e i copertoni
        if broken and abs(zz) < GAP + 0.2:
            continue
        g.blob(-0.05, 1.05 if abs(zz) > 0.8 else 0.98, zz, 0.25, 0.1, 0.18, (0.62, 0.56, 0.42), seg=8, rings=4)
    # dietro tutto, i fogli di compensato inchiodati ai puntelli: dai buchi non si vede la scala
    for k, (z0, z1, y1) in enumerate(((-BW, -0.45, 2.75), (-0.5, 0.5, 2.6), (0.45, BW, 2.7))):
        if broken and k == 1:
            continue
        g.box(-0.4, -0.37, 0.0, y1, z0, z1, (0.58, 0.46, 0.3) if k % 2 else (0.5, 0.4, 0.26), rot=(0.0, 0, 0.02 * (k - 1)))
    # il riempimento, dietro le assi: il materasso in piedi, una porta vecchia, cassette e cartoni, la tavola
    MATT = (0.7, 0.62, 0.5)
    g.box(-0.3, -0.12, 0.95, 2.4, -1.35, -0.55, MATT, rot=(0.05, 0, 0.04))  # il materasso, a righe
    for k in range(6):
        zz = -1.3 + k * 0.13
        g.box(-0.121, -0.118, 1.0, 2.35, zz, zz + 0.05, (0.45, 0.52, 0.65), rot=(0.05, 0, 0.04))
    g.box(-0.2, -0.15, 0.6, 2.6, 0.62, 1.32, (0.5, 0.55, 0.48), rot=(-0.04, 0, 0.06))  # la porta verde
    for y0 in (0.8, 1.7):
        g.box(-0.15, -0.13, y0, y0 + 0.7, 0.72, 1.22, (0.42, 0.47, 0.4), rot=(-0.04, 0, 0.06))
    g.box(-0.13, -0.1, 1.55, 1.6, 0.68, 0.76, METAL, rot=(-0.04, 0, 0.06))  # la maniglia
    for i, (zz, y, c) in enumerate(((-0.25, 1.02, WOOD_G), (0.2, 1.02, CARD), (-0.05, 1.3, CARD), (0.35, 1.32, WOOD_G),
                                    (-0.3, 1.6, CARD), (0.25, 1.62, WOOD_G), (0.0, 1.9, CARD))):
        if broken and abs(zz) < GAP + 0.15:
            continue
        g.cbox(-0.1 + rnd.uniform(-0.05, 0.05), y + 0.13, zz, 0.4, 0.26, 0.4, c, rot=(0, rnd.uniform(-0.3, 0.3), rnd.uniform(-0.1, 0.1)))
        if c == WOOD_G:  # le cassette di legno hanno le doghe
            for k in range(3):
                g.cbox(0.105, y + 0.05 + k * 0.08, zz, 0.01, 0.04, 0.38, WOOD)
    if not broken:
        # la tavola a gambe all'aria, incastrata in alto contro il solaio
        g.box(-0.35, 0.15, 2.25, 2.3, -0.5, 0.5, WOOD)
        for a in (-0.3, 0.1):
            for b in (-0.45, 0.45):
                g.box(a - 0.025, a + 0.025, 2.3, 2.7, b - 0.025, b + 0.025, WOOD_D)
    # il soffitto: in cima, contro il solaio, il filo spinato e un'asse di traverso
    barbed(g, -BW + 0.05, BW - 0.05, BH - 0.25, 0.05, rnd, gap=(-GAP, GAP) if broken else None)
    g.box(-0.04, 0.04, BH - 0.07, BH - 0.0, -BW, BW, WOOD_D)
    if broken:
        # i pezzi per terra davanti al buco: assi spezzate, schegge, il cassetto, calcinacci
        for i in range(9):
            g.cbox(rnd.uniform(0.5, 1.6), 0.03, rnd.uniform(-0.8, 0.8), rnd.uniform(0.3, 0.9), 0.03, 0.13,
                   WOOD_G if i % 2 else WOOD, rot=(rnd.uniform(-0.1, 0.1), rnd.uniform(0, 3), 0))
        for i in range(14):
            g.cbox(rnd.uniform(0.3, 1.4), 0.015, rnd.uniform(-0.7, 0.7), 0.08, 0.02, 0.03, (0.62, 0.45, 0.28),
                   rot=(0, rnd.uniform(0, 3), 0))
        tire(g, 1.4, 0.1, 0.5, 0.24, 0.1, (math.pi / 2, 0, 0), rnd)
    # dalla parte della rampa che arriva da sotto (-z) il fianco è chiuso da assi messe in piedi
    for i in range(5):
        x0 = -0.4 + i * 0.16
        g.box(x0 + 0.005, x0 + 0.155, 0.0, BH - 0.05 - 0.09 * (i * 3 % 4), -HW, -HW + 0.035, WOOD_G if i % 2 else WOOD)
    for y in (0.5, 1.7):
        g.box(-0.4, 0.4, y, y + 0.12, -HW - 0.02, -HW + 0.005, WOOD_D)
    ob = P.make('barricata', r, col)
    crop(ob, HW + 0.02)
    # urti
    if not broken:
        gcol('col_barricata', -BD, BD, 0, BH, -HW, HW, r, col)
    else:
        gcol('col_lato_s', -BD, BD, 0, BH, -HW, -GAP, r, col)
        gcol('col_lato_d', -BD, BD, 0, BH, GAP, HW, r, col)
        gcol('col_sopra', -BD, BD, 2.1, BH, -GAP, GAP, r, col)  # sopra il buco restano assi e filo spinato
    return r


def crop(ob, half):
    """tiene solo la parte di mesh fra -half e +half in z (del gioco), coi colori: la barricata larga quanto la rampa"""
    import bmesh
    bm = bmesh.new()
    bm.from_mesh(ob.data)
    for s in (-1, 1):  # in Blender lo z del gioco è -y
        geom = bm.verts[:] + bm.edges[:] + bm.faces[:]
        bmesh.ops.bisect_plane(bm, geom=geom, plane_co=(0, s * half, 0), plane_no=(0, s, 0), clear_outer=True)
    bm.to_mesh(ob.data)
    bm.free()


def bedspring_vertical(s, h, w, rnd, holes=False):
    """la rete del letto ritta: alta h (y), larga w (z), nel piano x = 0"""
    hz, hy = w / 2, h / 2
    for a, b in (((-hy, -hz), (hy, -hz)), ((hy, -hz), (hy, hz)), ((hy, hz), (-hy, hz)), ((-hy, hz), (-hy, -hz))):
        s.tube((0, a[0], a[1]), (0, b[0], b[1]), 0.018, RUST, seg=5)
    for i in range(1, 8):
        t = -hz + 2 * hz * i / 8
        s.tube((0, -hy, t), (0, hy, t), 0.004, WIRE, seg=3)
    for i in range(1, 14):
        t = -hy + 2 * hy * i / 14
        if holes and 5 < i < 9:
            continue
        s.tube((0, t, -hz), (0, t, hz), 0.004, WIRE, seg=3)


def barricata():
    barricata_one(False, 0.0)
    barricata_one(True, 3.4)


# ============================================================ cartello-pericolo
def text_mesh(body, size, color, at, parent, collection, name, seed=1):
    """una scritta come mesh coi colori sui vertici; at = matrice in coordinate del gioco (x avanti: la scritta guarda +x)"""
    cu = bpy.data.curves.new(name + '_c', 'FONT')
    cu.body = body
    cu.size = size
    cu.align_x = 'CENTER'
    cu.align_y = 'CENTER'
    cu.extrude = 0.0
    cu.resolution_u = 2
    ob = bpy.data.objects.new(name + '_t', cu)
    collection.objects.link(ob)
    bpy.context.view_layer.update()
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(ob.evaluated_get(dg))
    bpy.data.objects.remove(ob)
    bpy.data.curves.remove(cu)
    # in Blender la scritta sta nel piano x–y e guarda +z; la giro a guardare +x del gioco (+x di Blender), su = +z
    from arsenale import G2B
    rnd = random.Random(seed)
    TXT = Matrix(((0, 0, 1, 0), (0, 1, 0, 0), (-1, 0, 0, 0), (0, 0, 0, 1)))  # x della scritta -> -z, su -> y, faccia -> +x
    M = G2B @ at @ TXT
    # un poco storta, come scritta a mano: ogni vertice spostato a seconda di dove sta
    for v in me.vertices:
        v.co.y += 0.012 * math.sin(v.co.x * 9 + seed)
        v.co = M @ v.co
    attr = me.color_attributes.new('Col', 'FLOAT_COLOR', 'CORNER')
    for poly in me.polygons:
        for li in poly.loop_indices:
            attr.data[li].color = (fk.s2l(color[0]), fk.s2l(color[1]), fk.s2l(color[2]), 1)
    me.color_attributes.active_color = attr
    out = bpy.data.objects.new(name, me)
    collection.objects.link(out)
    out.parent = parent
    return out


def cartello():
    r, col = fk.root('cartello-pericolo')
    P = fk.Part(820)
    g = G(P)
    rnd = random.Random(820)
    # il cartone, un po' storto e coi bordi rovinati, che pende 35 cm sotto il corrimano
    W2, H2 = 0.34, 0.24
    cy = -0.38
    tilt = 0.06
    g.cbox(0.0, cy, 0.0, 0.008, 2 * H2, 2 * W2, CARD, rot=(tilt, 0, 0))
    for i in range(6):  # gli angoli piegati e le macchie d'umido
        zz = rnd.uniform(-W2 + 0.05, W2 - 0.05)
        yy = cy + rnd.uniform(-H2 + 0.04, H2 - 0.04)
        g.cbox(0.005, yy, zz, 0.002, rnd.uniform(0.03, 0.08), rnd.uniform(0.04, 0.1), (0.58, 0.46, 0.3), rot=(tilt, 0, 0))
    g.cbox(0.0, cy - H2 + 0.02, W2 - 0.03, 0.01, 0.06, 0.06, (0.72, 0.6, 0.42), rot=(0.5, 0, 0))
    # il fil di ferro: due buchi, due ganci attorno al corrimano
    for s in (-1, 1):
        zz = s * (W2 - 0.06)
        top = (0.0, cy + H2 - 0.03, zz + s * tilt * 0.0)
        g.tube(top, (0.0, -0.02, zz * 0.6), 0.003, WIRE, seg=3)
        for k in range(6):
            a0, a1 = 2 * math.pi * k / 6, 2 * math.pi * (k + 1) / 6
            g.tube((0.035 * math.cos(a0), 0.035 * math.sin(a0), zz * 0.6), (0.035 * math.cos(a1), 0.035 * math.sin(a1), zz * 0.6 + 0.004),
                   0.003, WIRE, seg=3)
    P.make('cartello', r, col)
    gempty('punto_corrimano', (0, 0, 0), r, col)
    # la scritta a pennarello: rosso in alto in russo, nero sotto in romeno, sottolineata
    at1 = Matrix.Translation((0.007, cy + 0.08, 0.0)) @ Matrix.Rotation(tilt, 4, 'X')
    text_mesh('ПРОХОДА НЕТ', 0.085, INK_R, at1, r, col, 'scritta_ru', seed=2)
    at2 = Matrix.Translation((0.007, cy - 0.07, 0.0)) @ Matrix.Rotation(tilt + 0.03, 4, 'X')
    text_mesh('Nu este trecere', 0.07, INK, at2, r, col, 'scritta_ro', seed=5)
    U = fk.Part(821)
    gu = G(U)
    gu.cbox(0.006, cy + 0.015, 0.0, 0.004, 0.012, 0.5, INK_R, rot=(tilt - 0.04, 0, 0))
    gu.cbox(0.006, cy - 0.15, -0.05, 0.004, 0.035, 0.035, INK, rot=(0.7, 0, 0))  # un punto esclamativo storto
    gu.cbox(0.006, cy - 0.19, -0.05, 0.004, 0.01, 0.01, INK)
    U.make('segni', r, col)
    return [r]


ASSETS = {'rampa-crollata': rampa, 'barricata-rottami': barricata, 'cartello-pericolo': cartello}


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
