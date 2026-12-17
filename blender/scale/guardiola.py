# La scala con la portinaia (docs/persone-nuove.md, «Tre tipi di scala», punto 7; come si gioca: docs/design.md,
# «Tipi di scala»). Qui la guardiola a vetri che sta accanto al portone, dentro il vano scala; la portinaia è in
# blender/persona/portinaia.py.
#   guardiola-portinaia   larga 1,2 (z), profonda 1 (x), alta 2,2. Davanti (+x) il vetro con lo sportello, verso
#                         le scale e il portone; dietro (-x) il muro. Porta sul fianco -z (pezzo porta, perno sul
#                         cardine verso il muro). Varianti luce-accesa e luce-spenta (la lampada da tavolo).
#                         Punti: punto_sedia a terra sotto il sedile, dove va l'origine della portinaia seduta (lei
#                         guarda +x, verso il vetro); punto_telefono sulla cornetta.
# Coordinate del gioco: x, y su, z; origine a terra al centro. Si lancia: guardiola.run(cartella blender/, [id...]).
import math, random, builtins
from arsenale import G, gempty, tagged
fk = builtins.fk

W, D, H = 0.6, 0.5, 2.2  # mezza larghezza (z), mezza profondità (x), altezza
LOW = 0.9  # dove finisce il pannello e comincia il vetro
GREEN = (0.24, 0.36, 0.3)
GREEN_D = (0.16, 0.25, 0.21)
GREEN_L = (0.4, 0.5, 0.42)
CREAM = (0.86, 0.82, 0.68)
PLY = (0.62, 0.48, 0.3)
PLY_D = (0.48, 0.36, 0.22)
WOOD = (0.45, 0.25, 0.12)
WOOD_D = (0.32, 0.17, 0.08)
LINO = (0.5, 0.28, 0.18)
BAKE = (0.1, 0.08, 0.07)
RED = (0.62, 0.12, 0.1)
METAL = (0.55, 0.56, 0.58)
PAPER = (0.9, 0.88, 0.8)
LAMP = (1.0, 0.82, 0.45)
CHIP = (0.5, 0.52, 0.45)  # dove la vernice verde è saltata


def chips(g, rnd, n, x0, x1, y0, y1, z0, z1, face):
    """scaglie di vernice saltata su una faccia: face 'x' (piano x = x0) o 'z' (piano z = z0)"""
    for _ in range(n):
        y = rnd.uniform(y0, y1)
        w, h = rnd.uniform(0.02, 0.07), rnd.uniform(0.015, 0.04)
        if face == 'x':
            z = rnd.uniform(z0, z1)
            g.box(x0, x0 + 0.004, y, y + h, z, z + w, CHIP)
        else:
            x = rnd.uniform(x0, x1)
            g.box(x, x + w, y, y + h, z0, z0 + 0.004, CHIP)


def guardiola(lit, x_row):
    name = 'guardiola-portinaia-' + ('luce-accesa' if lit else 'luce-spenta')
    r, col = fk.root(name, x_row)
    P = fk.Part(701)
    g = G(P)
    rnd = random.Random(701)
    # pavimento di linoleum, consumato davanti alla sedia
    g.box(-D, D, 0, 0.03, -W, W, LINO)
    g.box(-0.3, 0.05, 0.03, 0.032, -0.2, 0.2, (0.42, 0.24, 0.16))
    # il muro dietro: compensato verniciato crema in alto, verde sotto
    g.box(-D, -D + 0.04, 0, H, -W, W, CREAM)
    g.box(-D + 0.04, -D + 0.045, 0.03, 1.1, -W + 0.05, W - 0.05, GREEN)
    # i pannelli bassi davanti e sui fianchi, verdi, col bordo più scuro
    g.box(D - 0.04, D, 0.0, LOW, -W, W, GREEN)
    g.box(D, D + 0.005, 0.03, 0.12, -W, W, GREEN_D)  # lo zoccolo pestato
    chips(g, rnd, 12, D + 0.005, 0, 0.1, LOW - 0.05, -W + 0.05, W - 0.05, 'x')
    g.box(-D, D, 0.0, LOW, W - 0.04, W, GREEN)  # fianco +z
    chips(g, rnd, 8, -D + 0.05, D - 0.05, 0.1, LOW - 0.05, W, 0, 'z')
    g.box(0.05, D, 0.0, LOW, -W, -W + 0.04, GREEN)  # fianco -z, davanti alla porta
    chips(g, rnd, 5, 0.06, D - 0.05, 0.1, LOW - 0.05, -W - 0.004, 0, 'z')
    # i montanti di legno verniciato, agli angoli, in mezzo al vetro e alla porta
    for x, z in ((D - 0.025, -W + 0.025), (D - 0.025, W - 0.025), (-D + 0.025, W - 0.025), (-D + 0.025, -W + 0.025),
                 (D - 0.025, 0.0), (0.05, -W + 0.025)):
        g.cbox(x, H / 2, z, 0.05, H, 0.05, GREEN_D)
    # traversa sotto il vetro (il davanzale) e la fascia sopra il vetro
    g.box(D - 0.06, D + 0.03, LOW - 0.02, LOW + 0.02, -W, W, GREEN_D)
    g.box(-D, D, LOW - 0.02, LOW + 0.02, W - 0.05, W + 0.01, GREEN_D)
    g.box(0.05, D, LOW - 0.02, LOW + 0.02, -W - 0.01, -W + 0.05, GREEN_D)
    for x0, x1, z0, z1 in ((D - 0.05, D + 0.01, -W, W), (-D, D, W - 0.05, W + 0.01), (-D, D, -W - 0.01, -W + 0.05)):
        g.box(x0, x1, 2.0, H - 0.02, z0, z1, GREEN)
    # il tetto di compensato, che sporge un poco
    g.box(-D - 0.02, D + 0.05, H - 0.03, H + 0.01, -W - 0.03, W + 0.03, PLY_D)
    # la targhetta sopra il vetro, crema col bordo rosso (niente di leggibile)
    g.box(D + 0.01, D + 0.02, 2.04, 2.14, -0.25, 0.25, RED)
    g.box(D + 0.02, D + 0.024, 2.055, 2.125, -0.235, 0.235, CREAM)
    for i in range(3):
        g.box(D + 0.024, D + 0.027, 2.07 + i * 0.02, 2.08 + i * 0.02, -0.18, 0.18 - i * 0.05, (0.3, 0.2, 0.15))
    # lo sportello nel vetro davanti: cornice e la mensolina dove si posano le chiavi
    g.box(D - 0.05, D + 0.02, LOW + 0.02, LOW + 0.3, 0.06, 0.09, GREEN_D)
    g.box(D - 0.05, D + 0.02, LOW + 0.02, LOW + 0.3, 0.41, 0.44, GREEN_D)
    g.box(D - 0.05, D + 0.02, LOW + 0.28, LOW + 0.31, 0.06, 0.44, GREEN_D)
    g.box(D - 0.02, D + 0.12, LOW + 0.0, LOW + 0.025, 0.08, 0.42, GREEN_D)

    # il banco lungo il vetro: piano di compensato, sostegni, cassetto
    BT = 0.82
    g.box(0.1, D - 0.04, BT - 0.03, BT, -W + 0.04, W - 0.04, PLY)
    g.box(0.1, 0.12, BT - 0.03, BT, -W + 0.04, W - 0.04, PLY_D)  # il bordo, più scuro e consumato
    g.box(0.12, 0.2, BT - 0.15, BT - 0.03, -0.3, 0.1, PLY_D)  # il cassetto
    g.box(0.1, 0.12, BT - 0.1, BT - 0.08, -0.14, -0.06, METAL)
    for z in (-W + 0.08, W - 0.08):
        g.box(0.12, D - 0.06, 0.03, BT - 0.03, z - 0.02, z + 0.02, PLY_D)
    # sul banco: il registro aperto, la penna legata con lo spago
    rx, rz = 0.27, -0.12
    g.box(rx - 0.12, rx + 0.12, BT, BT + 0.012, rz - 0.17, rz + 0.17, (0.35, 0.12, 0.1), rot=(0, 0.08, 0))
    for s in (-1, 1):
        g.box(rx - 0.11, rx + 0.11, BT + 0.012, BT + 0.022 - 0.004 * s, rz + s * 0.08 - 0.075, rz + s * 0.08 + 0.075, PAPER,
              rot=(0, 0.08, 0))
        for i in range(7):
            xx = rx - 0.09 + i * 0.028
            g.box(xx, xx + 0.004, BT + 0.022, BT + 0.024, rz + s * 0.08 - 0.06, rz + s * 0.08 + 0.05, (0.35, 0.38, 0.55),
                  rot=(0, 0.08, 0))
    g.tube((rx + 0.02, BT + 0.03, rz + 0.12), (rx + 0.1, BT + 0.03, rz + 0.22), 0.005, (0.15, 0.2, 0.5), seg=5)
    g.tube((rx + 0.1, BT + 0.03, rz + 0.22), (0.43, BT + 0.06, 0.18), 0.002, (0.8, 0.75, 0.6), seg=3)
    # il telefono a disco, nero, con la cornetta (punto_telefono)
    tx, tz = 0.3, 0.3
    g.box(tx - 0.09, tx + 0.09, BT, BT + 0.06, tz - 0.11, tz + 0.11, BAKE, taper=0.25)
    g.tube((tx + 0.06, BT + 0.06, tz), (tx + 0.1, BT + 0.05, tz), 0.045, (0.85, 0.83, 0.75), seg=12)  # il disco
    g.tube((tx + 0.1, BT + 0.05, tz), (tx + 0.103, BT + 0.05, tz), 0.015, BAKE, seg=8)
    for s in (-1, 1):
        g.box(tx - 0.04, tx + 0.04, BT + 0.06, BT + 0.09, tz + s * 0.1 - 0.025, tz + s * 0.1 + 0.025, BAKE)
    g.box(tx - 0.025, tx + 0.025, BT + 0.09, BT + 0.115, tz - 0.12, tz + 0.12, BAKE)  # la cornetta
    gempty('punto_telefono', (tx, BT + 0.1, tz), r, col)
    for i in range(6):  # il filo arricciato
        g.tube((tx - 0.02, BT + 0.08 - i * 0.008, tz - 0.12 - i * 0.02), (tx - 0.02, BT + 0.08 - (i + 1) * 0.008, tz - 0.14 - i * 0.02),
               0.006, BAKE, seg=4)
    # la lampada da tavolo, braccio verde e paralume a cono
    lx, lz = 0.2, 0.47
    g.tube((lx, BT, lz), (lx, BT + 0.02, lz), 0.07, GREEN_D, seg=10)
    g.tube((lx, BT + 0.02, lz), (lx + 0.03, BT + 0.3, lz - 0.02), 0.01, METAL, seg=5)
    g.tube((lx + 0.03, BT + 0.3, lz - 0.02), (lx + 0.13, BT + 0.36, lz - 0.08), 0.01, METAL, seg=5)
    g.tube((lx + 0.13, BT + 0.36, lz - 0.08), (lx + 0.15, BT + 0.25, lz - 0.1), 0.1, GREEN, r1=0.035, seg=12)
    L = fk.Part(702)
    gl = G(L)
    gl.blob(lx + 0.15, BT + 0.25, lz - 0.1, 0.035, 0.035, 0.035, LAMP if lit else (0.75, 0.73, 0.66), seg=8, rings=5)
    if lit:
        gl.box(lx + 0.03, lx + 0.27, BT + 0.001, BT + 0.003, lz - 0.22, lz + 0.02, (0.98, 0.85, 0.55))  # la chiazza sul banco
        L.make('luce_lampada', r, col)
    else:
        L.make('lampadina', r, col)
    # la piantina di gerani in un barattolo, vicino al vetro
    px, pz = 0.4, -0.44
    g.tube((px, BT, pz), (px, BT + 0.1, pz), 0.05, (0.72, 0.38, 0.22), seg=8)
    for i in range(6):
        a = i * 1.1
        g.blob(px + 0.04 * math.cos(a), BT + 0.15 + 0.02 * (i % 2), pz + 0.04 * math.sin(a), 0.04, 0.03, 0.04, (0.2, 0.42, 0.18),
               seg=6, rings=4)
    for i in range(3):
        a = i * 2.1
        g.blob(px + 0.03 * math.cos(a), BT + 0.2, pz + 0.03 * math.sin(a), 0.02, 0.02, 0.02, (0.88, 0.2, 0.2), seg=6, rings=3)
    # la radiolina a transistor, marrone con la griglia e l'antenna
    ax, az = 0.36, -0.28
    g.box(ax - 0.04, ax + 0.04, BT, BT + 0.12, az - 0.09, az + 0.09, (0.42, 0.24, 0.12))
    g.box(ax + 0.04, ax + 0.045, BT + 0.02, BT + 0.09, az - 0.07, az + 0.01, (0.75, 0.72, 0.62))
    for i in range(5):
        g.box(ax + 0.045, ax + 0.048, BT + 0.025 + i * 0.013, BT + 0.03 + i * 0.013, az - 0.065, az + 0.005, (0.3, 0.28, 0.25))
    g.tube((ax + 0.046, BT + 0.08, az + 0.05), (ax + 0.05, BT + 0.08, az + 0.05), 0.015, CREAM, seg=8)
    g.tube((ax - 0.02, BT + 0.12, az + 0.07), (ax - 0.1, BT + 0.42, az + 0.12), 0.003, METAL, seg=3)
    # il cassetto delle chiavi sul muro di dietro: tavoletta coi chiodi e le chiavi appese
    g.box(-D + 0.045, -D + 0.065, 1.3, 1.65, 0.12, 0.52, PLY_D)
    for i in range(4):
        for j in range(5):
            y, z = 1.6 - i * 0.08, 0.16 + j * 0.08
            g.tube((-D + 0.065, y, z), (-D + 0.085, y, z), 0.003, METAL, seg=3)
            if (i * 5 + j) % 3:
                g.box(-D + 0.07, -D + 0.075, y - 0.05, y - 0.005, z - 0.008, z + 0.008, (0.75, 0.62, 0.3))
    # la mensola dietro col bollitore, le tazze e lo zucchero
    g.box(-D + 0.04, -D + 0.24, 1.05, 1.08, -0.5, 0.0, PLY)
    for z in (-0.45, -0.05):
        g.box(-D + 0.04, -D + 0.08, 0.95, 1.05, z - 0.015, z + 0.015, PLY_D)
    kx, kz = -D + 0.13, -0.33
    g.tube((kx, 1.08, kz), (kx, 1.25, kz), 0.065, (0.78, 0.78, 0.76), r1=0.05, seg=12)  # il bollitore d'alluminio
    g.tube((kx, 1.25, kz), (kx, 1.27, kz), 0.03, BAKE, seg=8)
    g.tube((kx + 0.06, 1.15, kz), (kx + 0.13, 1.23, kz), 0.012, (0.78, 0.78, 0.76), seg=5)
    g.tube((kx - 0.06, 1.12, kz), (kx - 0.07, 1.25, kz), 0.01, BAKE, seg=4)
    g.tube((kx - 0.07, 1.25, kz), (kx - 0.02, 1.29, kz), 0.01, BAKE, seg=4)
    for z, c in ((-0.17, (0.85, 0.85, 0.8)), (-0.08, (0.75, 0.2, 0.15))):
        g.tube((-D + 0.12, 1.08, z), (-D + 0.12, 1.16, z), 0.035, c, seg=10)
    g.box(-D + 0.06, -D + 0.12, 1.08, 1.2, -0.05, 0.0, (0.9, 0.88, 0.85))  # lo zucchero in una scatola
    g.tube((kx, 0.95, kz), (kx, 0.3, -W + 0.06), 0.005, BAKE, seg=3)  # il filo che va alla presa
    g.box(-D + 0.04, -D + 0.06, 0.25, 0.33, -W + 0.06, -W + 0.12, CREAM)
    # il golf appeso al chiodo e lo specchietto
    g.tube((-D + 0.045, 1.75, 0.0), (-D + 0.09, 1.75, 0.0), 0.006, METAL, seg=4)
    g.box(-D + 0.05, -D + 0.12, 1.25, 1.74, -0.12, 0.1, (0.48, 0.38, 0.24), taper=-0.2)
    g.box(-D + 0.12, -D + 0.13, 1.4, 1.42, -0.1, 0.08, (0.38, 0.3, 0.18))
    # la stufetta elettrica per terra, sotto il banco, con la resistenza
    sx_, sz_ = 0.2, -0.25
    g.box(sx_ - 0.06, sx_ + 0.06, 0.03, 0.33, sz_ - 0.16, sz_ + 0.16, (0.6, 0.6, 0.58))
    R = fk.Part(703)
    gr = G(R)
    for i in range(3):
        gr.tube((sx_ - 0.065, 0.1 + i * 0.07, sz_ - 0.12), (sx_ - 0.065, 0.1 + i * 0.07, sz_ + 0.12), 0.012,
                (1.0, 0.4, 0.15) if lit else (0.35, 0.3, 0.28), seg=6)
    if lit:
        R.make('luce_stufetta', r, col)
    else:
        R.make('stufetta', r, col)

    # la sedia di legno col cuscino, dietro il banco, che guarda il vetro (+x)
    cx, cz, SEAT = -0.12, 0.0, 0.45
    for x in (cx - 0.18, cx + 0.18):
        for z in (cz - 0.19, cz + 0.19):
            g.box(x - 0.02, x + 0.02, 0.03, SEAT - 0.03, z - 0.02, z + 0.02, WOOD_D)
    g.box(cx - 0.21, cx + 0.21, SEAT - 0.04, SEAT, cz - 0.22, cz + 0.22, WOOD)
    g.box(cx - 0.18, cx + 0.18, SEAT, SEAT + 0.04, cz - 0.19, cz + 0.19, (0.65, 0.2, 0.18))  # il cuscino a fiori
    for i in range(6):
        g.blob(cx - 0.13 + (i % 3) * 0.12, SEAT + 0.042, cz - 0.1 + (i // 3) * 0.2, 0.025, 0.004, 0.025,
               (0.95, 0.85, 0.35) if i % 2 else (0.92, 0.9, 0.85), seg=6, rings=3)
    for z in (cz - 0.19, cz + 0.19):
        g.box(cx - 0.22, cx - 0.18, SEAT, 0.95, z - 0.02, z + 0.02, WOOD_D, rot=(0, 0, 0.08))
    g.box(cx - 0.24, cx - 0.2, 0.75, 0.93, cz - 0.2, cz + 0.2, WOOD, rot=(0, 0, 0.08))
    gempty('punto_sedia', (cx + 0.03, 0.0, cz), r, col)

    # la porta sul fianco -z: legno verde col vetro in alto, perno sul cardine verso il muro (-x)
    DP = fk.Part(704)
    gd = G(DP)
    z0 = -W + 0.005
    gd.box(-D + 0.05, 0.03, 0.02, 2.0, z0, z0 + 0.035, GREEN)
    gd.box(-D + 0.09, -0.01, 0.12, 0.85, z0 - 0.004, z0, GREEN_D)  # il pannello in basso
    gd.box(-D + 0.09, -0.01, 1.05, 1.9, z0 + 0.005, z0 + 0.03, (0.15, 0.17, 0.17))  # dietro il vetro, scuro
    gd.box(-0.07, -0.02, 0.98, 1.02, z0 - 0.05, z0, METAL)  # la maniglia, fuori
    gd.box(-0.07, -0.02, 0.98, 1.02, z0 + 0.035, z0 + 0.08, METAL)
    gd.box(-0.05, -0.03, 0.9, 0.94, z0 - 0.01, z0, BAKE)  # la serratura
    tagged(DP, 'porta', (-D + 0.05, 0, z0 + 0.0175), r, col)

    # i vetri: davanti (con lo sportello aperto), sui fianchi e nella porta
    V = fk.Part(705)
    gv = G(V)
    GL = (0.55, 0.65, 0.68)
    vx = D - 0.022
    gv.box(vx - 0.004, vx + 0.004, LOW + 0.02, 2.0, -W + 0.05, 0.06, GL)
    gv.box(vx - 0.004, vx + 0.004, LOW + 0.31, 2.0, 0.06, W - 0.05, GL)
    gv.box(vx - 0.004, vx + 0.004, LOW + 0.02, LOW + 0.31, 0.44, W - 0.05, GL)
    gv.box(-D + 0.05, D - 0.05, LOW + 0.02, 2.0, W - 0.024, W - 0.016, GL)
    gv.box(0.05, D - 0.05, LOW + 0.02, 2.0, -W + 0.016, -W + 0.024, GL)
    V.make('vetro_finestre', r, col)
    VD = fk.Part(706)
    G(VD).box(-D + 0.09, -0.01, 1.05, 1.9, z0 + 0.015, z0 + 0.02, GL)
    vd = VD.make('vetro_porta', r, col)
    import bpy
    bpy.context.view_layer.update()
    pz = [o for o in r.children if o.name.startswith('pezzo_porta')][0]
    vd.parent = pz
    vd.matrix_parent_inverse = pz.matrix_world.inverted()

    # sul vetro, dalla parte di dentro: i santini, il calendario, un foglio con gli orari
    S = fk.Part(707)
    gs = G(S)
    sx = vx - 0.008
    for i, (y, z, c) in enumerate(((1.7, -0.5, (0.85, 0.62, 0.2)), (1.72, -0.42, (0.55, 0.15, 0.12)),
                                   (1.58, -0.47, (0.2, 0.32, 0.6)), (1.62, -0.38, (0.85, 0.7, 0.3)))):
        gs.box(sx - 0.002, sx, y, y + 0.1, z, z + 0.065, c)  # il santino: fondo d'oro o rosso
        gs.box(sx - 0.003, sx - 0.002, y + 0.02, y + 0.075, z + 0.012, z + 0.053, (0.82, 0.62, 0.48))  # il viso e il velo
        gs.blob(sx - 0.003, y + 0.075, z + 0.0325, 0.001, 0.02, 0.02, (0.95, 0.85, 0.4), seg=6, rings=3)  # l'aureola
    # il calendario del '96, a fogli, col disegno in alto
    gs.box(sx - 0.002, sx, 1.45, 1.95, 0.25, 0.53, PAPER)
    gs.box(sx - 0.003, sx - 0.002, 1.72, 1.92, 0.27, 0.51, (0.35, 0.55, 0.72))
    gs.box(sx - 0.0035, sx - 0.003, 1.72, 1.8, 0.27, 0.51, (0.3, 0.55, 0.25))
    for i in range(5):
        for j in range(7):
            gs.box(sx - 0.0035, sx - 0.002, 1.48 + i * 0.045, 1.5 + i * 0.045, 0.28 + j * 0.033, 0.3 + j * 0.033,
                   RED if j == 6 else (0.25, 0.25, 0.3))
    gs.box(sx - 0.0035, sx - 0.002, 1.62, 1.66, 0.38, 0.42, (0.8, 0.12, 0.1))  # un giorno cerchiato
    # sul fianco: il foglio degli orari e dei numeri (milizia, idraulico), a quadretti
    fz = W - 0.026
    gs.box(-0.25, 0.05, 1.3, 1.72, fz - 0.002, fz, PAPER)
    for i in range(9):
        gs.box(-0.22, 0.02 - (i % 3) * 0.05, 1.33 + i * 0.042, 1.345 + i * 0.042, fz - 0.003, fz - 0.002, (0.2, 0.25, 0.45))
    S.make('piatto_santini', r, col)

    P.make('guardiola', r, col)
    # gli urti: muro dietro, fianchi, pannello davanti col banco fino al tetto (il vetro è un muro), tetto
    for nm, (x0, x1, y0, y1, z0_, z1_) in {
        'col_dietro': (-D, -D + 0.05, 0, H, -W, W),
        'col_davanti': (D - 0.05, D, 0, H, -W, W),
        'col_fianco': (-D, D, 0, H, W - 0.05, W),
        'col_fianco_porta': (0.05, D, 0, H, -W, -W + 0.05),
        'col_banco': (0.1, D, 0, BT, -W, W),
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
