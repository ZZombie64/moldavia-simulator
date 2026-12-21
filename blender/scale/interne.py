# Due tipi di scala che stanno dentro il palazzo (docs/design.md, «Tipi di scala»): la scala col pozzo e la scala
# passante. Coordinate del gioco (x, y su, z), le stesse del vano scala (client/src/world/city/stairwell.ts): x da -1,4
# a 1,4, z = 0 a metà palazzo, il pianerottolo con le porte verso +z, y = 0 al pavimento del piano. Si posano senza
# girarle. Si lancia: interne.run(cartella blender/, [id...]).
#   scala-pozzo      tre rampe attorno a un vuoto largo 0,9 (la tromba), da un piano a quello di sopra. Varianti:
#                    rampe     (gradini di graniglia, soffitto sotto, ringhiera di ferro battuto col corrimano di legno)
#                    affaccio  (la ringhiera del pianerottolo sul pozzo, dal primo piano in su)
#                    cima      (quella dell'ultimo piano: chiude anche il posto della rampa che non c'è)
#                    fondo     (il pavimento in fondo al pozzo: piastrelle a scacchi, mozziconi, un pallone)
#   scala-passante   una rampa sola, lunga e dritta, e accanto il corridoio per tornare indietro. Varianti:
#                    rampa     (un piano di scala: sale da z 3,9 a z -1,5 nella metà di sinistra)
#                    terra     (la stessa al piano terra: sotto è chiusa dal muro col ripostiglio della ramazza)
#                    ringhiera (il parapetto del corridoio, dal primo piano in su)
#                    cima      (all'ultimo piano: chiude anche la testa del vuoto)
#   uscita-retro     la porta di ferro sul retro della scala passante: origine a terra sul filo del muro, fuori è +x;
#                    larga 1,1 (z). Varianti aperta (spalancata contro il muro), chiusa (di notte, a palazzo chiuso)
import math, random, builtins
from mathutils import Vector
from arsenale import G
from ballatoio import gcol, rot_collider, slab
fk = builtins.fk

FH = 2.8
HW = 1.37  # mezzo vano, dentro l'intonaco
GRAN = (0.6, 0.57, 0.52)  # la graniglia dei gradini
GRAN_D = (0.5, 0.47, 0.43)
GRAN_L = (0.7, 0.67, 0.61)
CONC = (0.58, 0.56, 0.52)
CONC_D = (0.45, 0.43, 0.4)
WHITE = (0.84, 0.82, 0.75)
GREEN = (0.36, 0.5, 0.42)
IRON = (0.16, 0.17, 0.18)
IRON_L = (0.3, 0.31, 0.32)
WOOD = (0.45, 0.22, 0.12)
WOOD_L = (0.56, 0.32, 0.17)
RED = (0.42, 0.13, 0.1)
RUST = (0.46, 0.24, 0.12)
BLUE = (0.26, 0.38, 0.46)


def rail(g, rnd, a, b, ornate, h=0.98, wood=WOOD, bar=IRON):
    """ringhiera da a a b (punti a terra, anche in salita); ornate: i ricci di ferro in mezzo a un campo sì e uno no"""
    a, b = Vector(a), Vector(b)
    d = b - a
    up = Vector((0, 1, 0))
    g.tube(tuple(a + up * h), tuple(b + up * h), 0.032, wood, seg=7)
    g.tube(tuple(a + up * (h - 0.05)), tuple(b + up * (h - 0.05)), 0.012, bar, seg=4)
    g.tube(tuple(a + up * 0.1), tuple(b + up * 0.1), 0.011, bar, seg=4)
    for p in (a, b):
        g.tube(tuple(p), tuple(p + up * (h + 0.01)), 0.022, bar, seg=6)
        g.blob(p.x, p.y + h + 0.03, p.z, 0.036, 0.036, 0.036, wood, seg=7, rings=5)
    n = max(2, round(d.length / 0.15))
    for i in range(1, n):
        p = a + d * (i / n)
        c = bar if rnd.random() > 0.12 else IRON_L
        g.tube(tuple(p + up * 0.1), tuple(p + up * (h - 0.05)), 0.007, c, seg=4)
        if ornate and i % 3 == 1 and i + 1 < n:  # il riccio: un anello fra due sbarre
            q = a + d * ((i + 0.5) / n)
            r = d.length / n * 0.5
            t = d.normalized()
            pts = [q + up * 0.52 + t * (r * math.cos(k * math.pi / 5)) + up * (r * 1.5 * math.sin(k * math.pi / 5)) for k in range(11)]
            for u, v in zip(pts, pts[1:]):
                g.tube(tuple(u), tuple(v), 0.006, bar, seg=3)
            g.blob(q.x, q.y + 0.52, q.z, 0.014, 0.014, 0.014, (0.55, 0.45, 0.2), seg=5, rings=3)


def flight_z(P, g, rnd, x0, x1, z0, dz, y0, n, rise, under=0.13):
    """n gradini lungo z (dz col segno, passo di un gradino), col toro, la striscia scura e la soletta inclinata sotto"""
    for j in range(n):
        top = y0 + rise * (j + 1)
        za, zb = z0 + dz * j, z0 + dz * (j + 1)
        lo, hi = min(za, zb), max(za, zb)
        g.box(x0, x1, top - rise - 0.02, top, lo, hi, GRAN if j % 2 else (0.615, 0.585, 0.53))
        s = 1 if dz > 0 else -1
        g.box(x0, x1, top - 0.035, top + 0.002, *sorted((za - s * 0.025, za + s * 0.02)), GRAN_L)
        g.box(x0 + 0.06, x1 - 0.06, top, top + 0.004, *sorted((za + s * 0.03, za + s * 0.055)), GRAN_D)
        if rnd.random() < 0.35:  # il bordo scheggiato
            x = rnd.uniform(x0 + 0.1, x1 - 0.25)
            g.box(x, x + 0.1, top - 0.03, top + 0.004, *sorted((za - s * 0.03, za + s * 0.012)), GRAN_D)
        for _ in range(3):  # i sassolini della graniglia
            x, z = rnd.uniform(x0 + 0.05, x1 - 0.05), rnd.uniform(lo + 0.06, hi - 0.03)
            g.cbox(x, top + 0.001, z, 0.02, 0.004, 0.02, rnd.choice([GRAN_D, WHITE, (0.4, 0.3, 0.27)]))
    ze, ye = z0 + dz * n, y0 + rise * n
    slab(P, [(x0, y0 - 0.02, z0), (x1, y0 - 0.02, z0), (x1, ye - rise * 0.5, ze), (x0, ye - rise * 0.5, ze)], under, WHITE)


def ramp_z(name, x0, x1, z0, z1, y0, y1, r, col):
    """urto liscio: la superficie passa per (z0, y0) e (z1, y1)"""
    L = math.hypot(z1 - z0, y1 - y0)
    a = math.atan2(y1 - y0, abs(z1 - z0))
    s = 1 if z1 > z0 else -1
    c = ((x0 + x1) / 2, (y0 + y1) / 2 - 0.05 * math.cos(a), (z0 + z1) / 2 + s * 0.05 * math.sin(a))
    return rot_collider(name, c, (x1 - x0, 0.1, L), s * a, r, col)


def side_rail_z(name, x, z0, z1, y0, y1, r, col):
    L = math.hypot(z1 - z0, y1 - y0)
    a = math.atan2(y1 - y0, abs(z1 - z0))
    s = 1 if z1 > z0 else -1
    return rot_collider(name, (x, (y0 + y1) / 2 + 0.5, (z0 + z1) / 2), (0.06, 1.0, L), s * a, r, col)


def ramp_x(name, x0, x1, z0, z1, y0, y1, r, col, up=0.0, th=0.1):
    """come ramp_z ma sale lungo x (x1 > x0); up: di quanto alzare la lastra (per la ringhiera)"""
    L = math.hypot(x1 - x0, y1 - y0)
    a = math.atan2(y1 - y0, x1 - x0)
    ob = fk.collider(name, -L / 2, L / 2, -(z1 - z0) / 2, (z1 - z0) / 2, -th / 2, th / 2, r, col)
    off = 0.0 if up else -th / 2
    ob.location = ((x0 + x1) / 2 - off * math.sin(a), -(z0 + z1) / 2, (y0 + y1) / 2 + off * math.cos(a) + up)
    ob.rotation_euler = (0, -a, 0)
    return ob


# ============================================================ la scala col pozzo
PF, PB, PW = 4.1, 1.0, 0.45  # il bordo del pianerottolo, dove cominciano gli angoli, mezza larghezza del pozzo
R19 = FH / 19
Y1, Y2 = 8 * R19, 11 * R19


def pozzo_rampe(x_row):
    r, col = fk.root('scala-pozzo-rampe', x_row)
    P = fk.Part(940)
    g = G(P)
    rnd = random.Random(940)
    run = (PF - PB) / 8
    flight_z(P, g, rnd, -HW, -PW, PF, -run, 0.0, 8, R19)
    flight_z(P, g, rnd, PW, HW, PB, run, Y2, 8, R19)
    # i due angoli piani, con la cornice
    for x0, x1, y in ((-HW, -PW, Y1), (PW, HW, Y2)):
        g.box(x0, x1, y - 0.16, y, 0.03, PB, GRAN)
        g.box(x0, x1, y - 0.19, y - 0.16, 0.03, PB, WHITE)
        g.box(x0 + 0.12, x1 - 0.12, y, y + 0.004, 0.16, PB - 0.13, GRAN_D)
        g.box(x0 + 0.17, x1 - 0.17, y + 0.002, y + 0.006, 0.21, PB - 0.18, GRAN_L)
    # la rampa corta in fondo, tre gradini
    for j in range(3):
        top = Y1 + R19 * (j + 1)
        xa = -PW + 0.3 * j
        g.box(xa, xa + 0.3, top - R19 - 0.12, top, 0.03, PB, GRAN if j % 2 else GRAN_L)
        g.box(xa - 0.025, xa + 0.02, top - 0.035, top + 0.002, 0.03, PB, GRAN_L)
    # le ringhiere lungo il pozzo
    a, b, c, d = (-PW + 0.02, 0, PF), (-PW + 0.02, Y1, PB), (PW - 0.02, Y2, PB), (PW - 0.02, FH, PF)
    for u, v in ((a, b), (b, c), (c, d)):
        rail(g, rnd, u, v, True)
    # lo zoccolo dipinto lungo i muri, il battiscopa della rampa
    for x, y0, y1, z0, z1 in ((-HW, 0.0, Y1, PF, PB), (HW - 0.015, Y2, FH, PB, PF)):
        slab(P, [(x, y0 + 0.24, z0), (x + 0.015, y0 + 0.24, z0), (x + 0.015, y1 + 0.24, z1), (x, y1 + 0.24, z1)], 0.12, RED)
    # nell'angolo basso il vaso della vicina, nell'altro il barattolo dei mozziconi appeso alla ringhiera
    g.tube((-1.17, Y1, 0.24), (-1.17, Y1 + 0.24, 0.24), 0.1, (0.66, 0.34, 0.2), r1=0.14, seg=9)
    for i in range(7):
        t = i * 2.4
        g.tube((-1.17, Y1 + 0.22, 0.24), (-1.17 + 0.17 * math.cos(t), Y1 + 0.5 + 0.05 * (i % 3), 0.26 + 0.15 * math.sin(t)), 0.012, (0.22, 0.42, 0.2), r1=0.03, seg=4)
    g.tube((PW + 0.05, Y2 + 0.72, PB - 0.12), (PW + 0.05, Y2 + 0.84, PB - 0.12), 0.05, (0.6, 0.58, 0.5), seg=8)
    P.make('scala', r, col)
    ramp_z('col_rampa1', -1.4, -PW, PF, PB, 0.0, Y1, r, col)
    ramp_z('col_rampa3', PW, 1.4, PB, PF, Y2, FH, r, col)
    ramp_x('col_rampa2', -PW, PW, 0.0, PB, Y1, Y2, r, col)
    gcol('col_angolo1', -1.4, -PW, Y1 - 0.18, Y1, 0.0, PB, r, col)
    gcol('col_angolo2', PW, 1.4, Y2 - 0.18, Y2, 0.0, PB, r, col)
    side_rail_z('col_ringhiera1', -PW + 0.02, PF, PB, 0.0, Y1, r, col)
    side_rail_z('col_ringhiera3', PW - 0.02, PB, PF, Y2, FH, r, col)
    ramp_x('col_ringhiera2', -PW, PW, PB - 0.03, PB + 0.03, Y1, Y2, r, col, up=0.5, th=1.0)


def pozzo_affaccio(x_row, cima):
    r, col = fk.root('scala-pozzo-' + ('cima' if cima else 'affaccio'), x_row)
    P = fk.Part(941)
    g = G(P)
    rnd = random.Random(941)
    x0 = -HW if cima else -PW + 0.02
    rail(g, rnd, (x0, 0, PF + 0.02), (PW - 0.02, 0, PF + 0.02), True)
    g.box(x0, PW, -0.2, 0.015, PF - 0.03, PF + 0.05, GRAN_L)  # il bordo del pianerottolo
    if not cima:  # il tappetino appeso a prendere aria
        g.box(-0.2, 0.22, 0.5, 1.02, PF + 0.045, PF + 0.06, (0.55, 0.2, 0.18))
        g.box(-0.2, 0.22, 0.6, 0.64, PF + 0.06, PF + 0.063, (0.8, 0.7, 0.45))
        g.box(-0.2, 0.22, 1.01, 1.03, PF - 0.03, PF + 0.06, (0.55, 0.2, 0.18))
        g.box(-0.2, 0.22, 0.75, 1.02, PF - 0.03, PF - 0.015, (0.5, 0.18, 0.16))
    P.make('ringhiera', r, col)
    gcol('col_ringhiera', x0, PW, 0.0, 1.05, PF - 0.01, PF + 0.05, r, col)


def pozzo_fondo(x_row):
    r, col = fk.root('scala-pozzo-fondo', x_row)
    P = fk.Part(942)
    g = G(P)
    rnd = random.Random(942)
    s = 0.225
    for i in range(4):
        for j in range(14):
            if rnd.random() < 0.06:
                continue  # la piastrella che manca
            x, z = -PW + i * s, PB + j * s
            c = (0.72, 0.68, 0.58) if (i + j) % 2 else (0.42, 0.2, 0.16)
            g.box(x + 0.004, x + s - 0.004, 0.0, 0.034 + rnd.random() * 0.003, z + 0.004, min(z + s, PF) - 0.004, c)
    for i in range(16):
        x, z, t = rnd.uniform(-0.38, 0.38), rnd.uniform(PB + 0.1, PF - 0.4), rnd.uniform(0, 3)
        g.tube((x, 0.045, z), (x + 0.03 * math.cos(t), 0.045, z + 0.03 * math.sin(t)), 0.006, (0.88, 0.85, 0.75), seg=4)
    g.blob(0.28, 0.13, PB + 0.2, 0.095, 0.095, 0.095, (0.7, 0.2, 0.15), seg=12, rings=8)  # il pallone caduto giù
    g.tube((0.19, 0.13, PB + 0.2), (0.37, 0.13, PB + 0.2), 0.03, (0.85, 0.82, 0.7), seg=8)
    P.make('fondo', r, col)


# ============================================================ la scala passante
SF, SB, SX = 3.9, -1.5, -0.08  # la rampa: attacco, arrivo, il bordo verso il corridoio
N16, R16 = 16, FH / 16


def passante_rampa(x_row, terra):
    r, col = fk.root('scala-passante-' + ('terra' if terra else 'rampa'), x_row)
    P = fk.Part(950)
    g = G(P)
    rnd = random.Random(951 if terra else 950)
    run = (SF - SB) / N16
    flight_z(P, g, rnd, -HW, SX, SF, -run, 0.0, N16, R16, under=0.15)
    rail(g, rnd, (SX - 0.03, 0.0, SF), (SX - 0.03, FH, SB), False, wood=RED, bar=GREEN)
    # il corrimano anche sul muro, sulle zanche
    g.tube((-HW + 0.07, 0.95, SF), (-HW + 0.07, FH + 0.95, SB), 0.022, RED, seg=6)
    for i in range(6):
        t = (i + 0.5) / 6
        y, z = 0.95 + FH * t, SF + (SB - SF) * t
        g.tube((-HW, y - 0.06, z), (-HW + 0.07, y, z), 0.009, IRON, seg=4)
    if terra:
        # il muro sotto la rampa, a fette: verde sotto e calce sopra come la scala
        n = 27
        for i in range(n):
            za, zb = SF + (SB - SF) * i / n, SF + (SB - SF) * (i + 1) / n
            h = FH * i / n - 0.02
            if h < 0.03:
                continue
            g.box(SX - 0.02, SX + 0.04, 0.0, min(h, 1.5), zb, za, GREEN)
            if h > 1.5:
                g.box(SX - 0.02, SX + 0.04, 1.5, h, zb, za, WHITE)
        g.box(-HW, SX + 0.04, 0.0, 1.5, SB - 0.06, SB, GREEN)
        g.box(-HW, SX + 0.04, 1.5, FH - 0.12, SB - 0.06, SB, WHITE)
        # il ripostiglio della ramazza: la porticina di assi col lucchetto, e la ramazza fuori
        z0, z1, x = -1.2, -0.45, SX + 0.04
        g.box(x, x + 0.03, 0.0, 1.62, z0 - 0.05, z1 + 0.05, WOOD)
        for i in range(5):
            w = (z1 - z0) / 5
            g.box(x + 0.02, x + 0.045 + 0.003 * (i % 2), 0.03, 1.57, z0 + i * w + 0.005, z0 + (i + 1) * w - 0.005, BLUE)
        for y in (0.3, 1.3):
            g.box(x + 0.04, x + 0.06, y - 0.04, y + 0.04, z0 + 0.02, z1 - 0.1, (0.22, 0.32, 0.4))
        g.box(x + 0.05, x + 0.08, 0.8, 0.88, z1 - 0.1, z1 - 0.03, (0.6, 0.5, 0.22))
        g.tube((x + 0.12, 0.25, z1 + 0.25), (x + 0.03, 1.45, z1 + 0.3), 0.013, WOOD_L, seg=5)
        g.tube((x + 0.14, 0.02, z1 + 0.24), (x + 0.12, 0.32, z1 + 0.25), 0.09, (0.72, 0.58, 0.28), r1=0.03, seg=7)
    P.make('scala', r, col)
    ramp_z('col_rampa', -1.4, SX, SF, SB, 0.0, FH, r, col)
    side_rail_z('col_ringhiera', SX - 0.03, SF, SB, 0.0, FH, r, col)
    if terra:
        for i in range(1, 9):
            za, zb = SF + (SB - SF) * i / 9, SF + (SB - SF) * (i + 1) / 9
            gcol(f'col_muro{i}', SX - 0.06, SX + 0.04, 0.0, FH * i / 9, zb, za, r, col)
        gcol('col_fondo', -1.4, SX + 0.04, 0.0, FH - 0.1, SB - 0.06, SB + 0.02, r, col)


def passante_ringhiera(x_row, cima):
    r, col = fk.root('scala-passante-' + ('cima' if cima else 'ringhiera'), x_row)
    P = fk.Part(952)
    g = G(P)
    rnd = random.Random(952)
    rail(g, rnd, (0.03, 0, SF), (0.03, 0, SB), False, wood=RED, bar=GREEN)
    g.box(-0.03, 0.06, -0.2, 0.02, SB, SF, CONC_D)
    g.box(-HW, 0.0, -0.2, 0.015, SB - 0.05, SB + 0.01, GRAN_L)  # il bordo dove arriva la rampa
    if cima:
        rail(g, rnd, (-HW, 0, SF + 0.02), (0.03, 0, SF + 0.02), False, wood=RED, bar=GREEN)
        g.box(-HW, 0.03, -0.2, 0.02, SF - 0.03, SF + 0.05, CONC_D)
        gcol('col_testa', -1.4, 0.06, 0.0, 1.05, SF - 0.01, SF + 0.05, r, col)
    P.make('ringhiera', r, col)
    gcol('col_ringhiera', 0.0, 0.06, 0.0, 1.05, SB, SF, r, col)


def retro(x_row, aperta):
    r, col = fk.root('uscita-retro-' + ('aperta' if aperta else 'chiusa'), x_row)
    P = fk.Part(960)
    g = G(P)
    rnd = random.Random(960)
    H, W = 2.1, 0.55
    for z in (-W - 0.07, W):
        g.box(-0.05, 0.05, 0.0, H + 0.07, z, z + 0.07, IRON_L)
    g.box(-0.05, 0.05, H, H + 0.07, -W, W, IRON_L)
    g.box(-0.05, 0.35, 0.0, 0.03, -W, W, CONC_D)  # la soglia
    # la pensilina di lamiera, la gabbia della lampada, il cartello sbiadito
    slab(P, [(0.0, H + 0.45, -0.85), (0.0, H + 0.45, 0.85), (0.75, H + 0.27, 0.85), (0.75, H + 0.27, -0.85)], 0.03, (0.5, 0.36, 0.28))
    for z in (-0.75, 0.75):
        g.tube((0.02, H + 0.05, z), (0.6, H + 0.27, z), 0.014, RUST, seg=4)
    g.blob(0.1, H + 0.2, 0.0, 0.055, 0.07, 0.055, (0.9, 0.85, 0.65), seg=8, rings=5)
    for z in (-0.05, 0.05):
        g.tube((0.02, H + 0.13, z), (0.17, H + 0.2, z), 0.006, IRON, seg=3)
    g.box(0.0, 0.012, 1.45, 1.75, 0.72, 1.12, (0.82, 0.8, 0.7))
    g.box(0.012, 0.015, 1.58, 1.63, 0.77, 1.07, RED)
    # l'anta di ferro: spalancata contro il muro, o chiusa
    def leaf(px):  # px(a, b, h0, h1, sporge0, sporge1, colore): a, b lungo l'anta dal cardine
        px(0.0, 1.08, 0.04, H - 0.02, 0.0, 0.045, BLUE)
        for y in (0.12, 1.0, H - 0.22):
            px(0.05, 1.03, y, y + 0.1, 0.045, 0.06, (0.22, 0.32, 0.4))
        for i in range(9):
            a, y = rnd.uniform(0.08, 0.95), rnd.uniform(0.2, 1.9)
            px(a, a + rnd.uniform(0.03, 0.1), y, y + rnd.uniform(0.03, 0.12), 0.045, 0.049, RUST)
        px(0.92, 0.98, 0.9, 1.15, 0.045, 0.1, IRON)
    if aperta:
        leaf(lambda a, b, y0, y1, s0, s1, c: g.box(0.04 + s0, 0.04 + s1, y0, y1, -W - 0.05 - b, -W - 0.05 - a, c))
    else:
        leaf(lambda a, b, y0, y1, s0, s1, c: g.box(-0.03 + s0, -0.03 + s1, y0, y1, -W + 0.01 + a, -W + 0.01 + b, c))
    # accanto, i bidoni della scala
    for z, c in ((1.45, (0.45, 0.47, 0.46)), (1.95, (0.36, 0.42, 0.36))):
        g.tube((0.35, 0.0, z), (0.35, 0.62, z), 0.2, c, r1=0.23, seg=11)
        g.tube((0.35, 0.62, z), (0.35, 0.67, z), 0.25, tuple(k * 0.8 for k in c), r1=0.2, seg=11)
    P.make('uscita', r, col)
    gcol('col_bidoni', 0.1, 0.6, 0.0, 0.67, 1.2, 2.2, r, col)
    if aperta:
        gcol('col_anta', 0.0, 0.1, 0.0, H, -W - 1.13, -W - 0.05, r, col)


ASSETS = {
    'scala-pozzo': lambda: (pozzo_rampe(0), pozzo_affaccio(4, False), pozzo_affaccio(8, True), pozzo_fondo(12)),
    'scala-passante': lambda: (passante_rampa(0, False), passante_rampa(4, True), passante_ringhiera(8, False), passante_ringhiera(12, True)),
    'uscita-retro': lambda: (retro(0, True), retro(5, False)),
}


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
