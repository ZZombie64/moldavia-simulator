# Il palazzo 19 (docs/persone-nuove.md, «Palazzo 19 rifatto»): la scala a chiocciola attorno al vano dell'ascensore
# e l'ascensore sovietico. Quattro modelli, tutti con l'origine sull'asse del vano, a terra del piano, e il davanti
# (+x) verso il pianerottolo:
#   scala-chiocciola   un giro di scala per piano (16 gradini), col pezzo piano davanti alla porta dell'ascensore
#   ascensore-vano     la rete attorno al vano per un piano, aperta davanti dove c'è la porta
#   ascensore-porta    le due ante a battente di un piano (pezzi anta-s, anta-d), il tasto di chiamata acceso
#   ascensore-cabina   la cabina stretta (pezzo soffietto: la porta a pieghe), la pulsantiera (punti tasto0…8)
# Misure in shared/src/elevator.ts e client/src/world/city/stairwell.ts: piano alto 2,8, vano di raggio 0,6,
# scala fino a 1,4. Coordinate del gioco: x, y su, z. Si lancia: ascensore.run(cartella blender/, [id...]).
import math, random, builtins
from arsenale import G, gempty, tagged
fk = builtins.fk

FH = 2.8
R_IN, R_OUT = 0.6, 1.4
PHI = 0.45  # mezzo angolo del pezzo piano davanti
STEPS = 16
CONC = (0.6, 0.58, 0.53)
CONC_D = (0.47, 0.45, 0.41)
EDGE = (0.3, 0.3, 0.3)
GREEN = (0.24, 0.34, 0.3)
GREEN_D = (0.17, 0.24, 0.21)
RAIL = (0.42, 0.13, 0.1)
NET = (0.22, 0.24, 0.24)
NET_L = (0.32, 0.34, 0.33)
SHEET = (0.46, 0.33, 0.22)
SHEET_D = (0.36, 0.25, 0.16)
LINO = (0.42, 0.24, 0.16)
BAKE = (0.12, 0.09, 0.07)
CREAM = (0.85, 0.8, 0.66)
LAMP = (1.0, 0.8, 0.42)


def polar(r, th, y):
    """punto sul giro: th = 0 davanti (+x), cresce verso -z (come sale la scala)"""
    return (r * math.cos(th), y, -r * math.sin(th))


def wedge(g, r0, r1, th0, th1, y0, y1, col):
    """un pezzo di corona fra due raggi e due angoli, fatto con due scatole (dentro e fuori) girate"""
    for a, b in ((r0, (r0 + r1) / 2), ((r0 + r1) / 2, r1)):
        rm = (a + b) / 2
        thm = (th0 + th1) / 2
        w = rm * (th1 - th0) * 1.04
        x, _, z = polar(rm, thm, 0)
        g.cbox(x, (y0 + y1) / 2, z, b - a, y1 - y0, w, col, rot=(0, thm, 0))


# ============================================================ scala-chiocciola (un piano)
def scala():
    r, col = fk.root('scala-chiocciola')
    P = fk.Part(401)
    g = G(P)
    rnd = random.Random(401)
    span = 2 * math.pi - 2 * PHI
    d = span / STEPS
    # il pezzo piano davanti alla porta dell'ascensore, alla quota del piano
    wedge(g, R_IN, R_OUT, -PHI, PHI, -0.2, 0.0, CONC)
    wedge(g, R_OUT - 0.04, R_OUT, -PHI, PHI, 0.0, 0.1, GREEN_D)  # battiscopa
    for i in range(STEPS):
        th0, th1 = PHI + i * d, PHI + (i + 1) * d
        top = FH * (i + 0.5) / STEPS + 0.04
        c = CONC if i % 2 else (0.57, 0.55, 0.5)
        wedge(g, R_IN, R_OUT, th0, th1, top - 0.2, top, c)
        # il bordo del gradino, consumato al centro
        thn = th0 + 0.02
        for a, b, cc in ((R_IN, 0.85, EDGE), (0.85, 1.15, (0.4, 0.39, 0.37)), (1.15, R_OUT, EDGE)):
            rm = (a + b) / 2
            x, _, z = polar(rm, thn, 0)
            g.cbox(x, top - 0.01, z, b - a, 0.025, 0.035, cc, rot=(0, thn, 0))
        # sotto: la soletta di cemento che scende a spirale
        wedge(g, R_IN, R_OUT, th0, th1, top - 0.34, top - 0.2, CONC_D)
        # il corrimano al muro, rosso scuro, coi suoi sostegni
        y = FH * (i + 1) / STEPS + 0.9
        a = polar(R_OUT - 0.07, th0, y - FH / STEPS)
        b = polar(R_OUT - 0.07, th1, y)
        g.tube(a, b, 0.025, RAIL, seg=6)
        if i % 3 == 0:
            g.tube(polar(R_OUT - 0.07, th0, y - FH / STEPS), polar(R_OUT - 0.01, th0, y - FH / STEPS), 0.012, EDGE, seg=4)
        # mozziconi e cartacce su qualche gradino
        if rnd.random() < 0.3:
            rr, tt = rnd.uniform(0.75, 1.25), rnd.uniform(th0 + 0.05, th1 - 0.05)
            x, _, z = polar(rr, tt, 0)
            g.cbox(x, top + 0.008, z, 0.05, 0.012, 0.012, (0.9, 0.88, 0.8), rot=(0, rnd.uniform(0, 3), 0))
    P.make('scala', r, col)
    return [r]


# ============================================================ ascensore-vano (la rete, un piano)
DOOR_TH = 0.6  # mezza apertura della porta (radianti): larga 2 * 0,6 * sin 0,6 = 0,68
DOOR_H = 2.0


def vano():
    r, col = fk.root('ascensore-vano')
    P = fk.Part(402)
    g = G(P)
    rr = R_IN
    # anelli di ferro: in basso, a metà, sopra la porta, in cima
    for y in (0.02, 1.0, DOOR_H + 0.03, FH - 0.04):
        n = 24
        for i in range(n):
            th0, th1 = 2 * math.pi * i / n, 2 * math.pi * (i + 1) / n
            if y < DOOR_H and (th0 < DOOR_TH or th1 > 2 * math.pi - DOOR_TH):
                continue
            g.tube(polar(rr, th0, y), polar(rr, th1, y), 0.018, NET_L, seg=4)
    # montanti, e la rete: tante sbarrette sottili (sotto il VHS si legge come rete)
    for i in range(60):
        th = 2 * math.pi * i / 60
        front = th < DOOR_TH - 0.01 or th > 2 * math.pi - DOOR_TH + 0.01
        y0 = DOOR_H + 0.03 if front else 0.0
        post = i % 10 == 0 and not front
        g.tube(polar(rr, th, y0), polar(rr, th, FH), 0.022 if post else 0.005, NET_L if post else NET, seg=4)
    for k in range(1, 12):  # i fili orizzontali della rete
        y = k * FH / 12
        if abs(y - 1.0) < 0.05:
            continue
        n = 30
        for i in range(n):
            th0, th1 = 2 * math.pi * i / n, 2 * math.pi * (i + 1) / n
            if y < DOOR_H and (th0 < DOOR_TH or th1 > 2 * math.pi - DOOR_TH):
                continue
            g.tube(polar(rr, th0, y), polar(rr, th1, y), 0.004, NET, seg=3)
    # la cornice della porta: due montanti pieni e la traversa, col numero del piano sopra (un cartellino)
    for s in (-1, 1):
        x, _, z = polar(rr, s * DOOR_TH, 0)
        g.cbox(x, DOOR_H / 2, z, 0.06, DOOR_H + 0.06, 0.06, GREEN_D)
    x, _, z = polar(rr, 0, 0)
    g.box(x - 0.04, x + 0.03, DOOR_H, DOOR_H + 0.1, -0.36, 0.36, GREEN_D)
    g.box(x + 0.03, x + 0.035, DOOR_H + 0.12, DOOR_H + 0.3, -0.12, 0.12, CREAM)
    # le guide della cabina, due ferri a T lungo il vano, ai lati
    for s in (-1, 1):
        g.box(-0.05, 0.05, 0, FH, s * 0.5 - 0.02, s * 0.5 + 0.02, (0.25, 0.25, 0.27))
    P.make('vano', r, col)
    return [r]


# ============================================================ ascensore-porta (le ante di un piano)
def porta():
    r, col = fk.root('ascensore-porta')
    x0 = R_IN * math.cos(DOOR_TH) + 0.04  # il piano della porta, appena fuori dalla rete
    half = R_IN * math.sin(DOOR_TH) - 0.02
    for s, name in ((1, 'anta-s'), (-1, 'anta-d')):
        P = fk.Part(410 + (s > 0))
        g = G(P)
        hz = s * half  # il cardine
        z0, z1 = sorted((hz, 0.0))
        g.box(x0 - 0.02, x0 + 0.02, 0.02, DOOR_H, z0, z1, GREEN)
        g.box(x0 + 0.02, x0 + 0.026, 0.06, 0.5, z0 + 0.04, z1 - 0.04, GREEN_D)  # pannello in basso, ammaccato
        # la finestrella col vetro a rete, scura
        g.box(x0 + 0.02, x0 + 0.024, 1.15, 1.65, z0 + 0.08, z1 - 0.08, (0.15, 0.17, 0.17))
        for k in range(4):
            g.box(x0 + 0.024, x0 + 0.027, 1.2 + k * 0.12, 1.21 + k * 0.12, z0 + 0.08, z1 - 0.08, NET_L)
        # la maniglia, vicino al centro
        g.box(x0 + 0.02, x0 + 0.07, 1.0, 1.03, -s * 0.04 - 0.05, -s * 0.04 + 0.05, (0.6, 0.6, 0.6))
        # graffi e una scritta col pennarello
        g.box(x0 + 0.02, x0 + 0.023, 0.9, 0.95, z0 + 0.05, z1 - 0.06, (0.32, 0.4, 0.36))
        tagged(P, name, (x0, 0, hz), r, col)
    # il tasto di chiamata, sul montante a destra di chi guarda la porta: tondo, acceso
    B = fk.Part(413)
    gb = G(B)
    bx, _, bz = polar(R_IN + 0.04, -DOOR_TH - 0.18, 0)
    gb.box(bx - 0.01, bx + 0.02, 1.12, 1.32, bz - 0.05, bz + 0.05, BAKE)
    B.make('tasto', r, col)
    L = fk.Part(414)
    G(L).tube((bx + 0.02, 1.2, bz), (bx + 0.035, 1.2, bz), 0.022, (1.0, 0.45, 0.2), seg=10)
    L.make('luce_tasto', r, col)
    gempty('punto_tasto', (bx + 0.03, 1.2, bz), r, col)
    return [r]


# ============================================================ ascensore-cabina
CAB = 0.39  # mezzo lato
CAB_H = 2.05


def cabina():
    r, col = fk.root('ascensore-cabina')
    P = fk.Part(420)
    g = G(P)
    rnd = random.Random(420)
    # pavimento di linoleum e soglia d'alluminio
    g.box(-CAB, CAB, -0.12, 0.0, -CAB, CAB, LINO)
    g.box(CAB - 0.05, CAB, -0.12, 0.005, -CAB, CAB, (0.7, 0.7, 0.68))
    g.box(-CAB - 0.03, CAB + 0.03, -0.22, -0.12, -CAB - 0.03, CAB + 0.03, (0.2, 0.2, 0.22))  # telaio
    # pareti di lamiera dipinta finto legno, graffiate; davanti aperto
    g.box(-CAB, -CAB + 0.02, 0, CAB_H, -CAB, CAB, SHEET)
    for s in (-1, 1):
        g.box(-CAB, CAB, 0, CAB_H, s * CAB - 0.01, s * CAB + 0.01, SHEET)
        g.box(-CAB, CAB, 0.9, 0.96, s * (CAB - 0.012) - 0.004, s * (CAB - 0.012) + 0.004, SHEET_D)  # il mancorrente
    for _ in range(14):  # graffi e scritte, chiare sulla vernice
        y = rnd.uniform(0.5, 1.9)
        w = rnd.uniform(0.05, 0.25)
        if rnd.random() < 0.5:
            z = rnd.uniform(-CAB + 0.1, CAB - 0.1)
            g.box(-CAB + 0.02, -CAB + 0.023, y, y + 0.008, z - w / 2, z + w / 2, (0.62, 0.5, 0.38), rot=(rnd.uniform(-0.5, 0.5), 0, 0))
        else:
            s = rnd.choice((-1, 1))
            x = rnd.uniform(-CAB + 0.1, CAB - 0.1)
            g.box(x - w / 2, x + w / 2, y, y + 0.008, s * (CAB - 0.013) - 0.002, s * (CAB - 0.013) + 0.002, (0.62, 0.5, 0.38),
                  rot=(0, 0, rnd.uniform(-0.5, 0.5)))
    # soffitto con la plafoniera gialla, sopra il telaio e l'attacco del cavo
    g.box(-CAB, CAB, CAB_H, CAB_H + 0.05, -CAB, CAB, SHEET_D)
    g.box(-CAB - 0.03, CAB + 0.03, CAB_H + 0.05, CAB_H + 0.15, -0.06, 0.06, (0.2, 0.2, 0.22))
    g.tube((0, CAB_H + 0.15, 0), (0, CAB_H + 0.8, 0), 0.012, (0.35, 0.35, 0.36), seg=5)
    g.tube((0.06, CAB_H + 0.15, 0), (0.06, CAB_H + 0.8, 0), 0.012, (0.35, 0.35, 0.36), seg=5)
    # la pulsantiera di bachelite, sulla parete di destra di chi entra (-z), vicino alla porta
    pz = -CAB + 0.012
    g.box(0.1, 0.32, 0.95, 1.55, pz, pz + 0.025, BAKE)
    B = fk.Part(421)
    gb = G(B)
    for n in range(9):
        cx = 0.16 if n % 2 == 0 else 0.26
        cy = 1.0 + (n // 2) * 0.11 if n < 8 else 1.44
        if n == 8:
            cx = 0.21
        gb.tube((cx, cy, pz + 0.025), (cx, cy, pz + 0.04), 0.022, CREAM, seg=10)
        gempty(f'punto_tasto{n}', (cx, cy, pz + 0.042), r, col)
    gb.tube((0.21, 1.5, pz + 0.025), (0.21, 1.5, pz + 0.04), 0.022, (0.75, 0.15, 0.1), seg=10)  # «stop», rosso
    B.make('tasti', r, col)
    L = fk.Part(422)
    gl = G(L)
    gl.box(-0.15, 0.15, CAB_H - 0.03, CAB_H, -0.1, 0.1, LAMP)
    L.make('luce_plafoniera', r, col)
    # la porta a soffietto: stecche verticali a zig-zag, che si chiudono verso il cardine (+z)
    S = fk.Part(423)
    gs = G(S)
    n = 10
    for i in range(n):
        z0 = CAB - (i + 0.5) * (2 * CAB / n)
        a = 0.5 if i % 2 else -0.5
        gs.cbox(CAB + 0.02, 1.0, z0, 0.018, 1.95, 2 * CAB / n * 1.1, (0.55, 0.55, 0.52), rot=(0, a, 0))
    gs.box(CAB, CAB + 0.04, 1.96, 2.0, -CAB, CAB, (0.3, 0.3, 0.3))
    gs.box(CAB + 0.02, CAB + 0.06, 0.95, 1.05, -CAB + 0.01, -CAB + 0.05, (0.2, 0.2, 0.2))  # la maniglia
    tagged(S, 'soffietto', (CAB + 0.02, 0, CAB), r, col)
    P.make('cabina', r, col)
    return [r]


ASSETS = {'scala-chiocciola': scala, 'ascensore-vano': vano, 'ascensore-porta': porta, 'ascensore-cabina': cabina}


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
