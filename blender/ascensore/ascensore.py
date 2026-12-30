# Il palazzo 19 (docs/persone-nuove.md, «Palazzo 19 rifatto»): la scala a chiocciola attorno al vano dell'ascensore
# e l'ascensore sovietico. Tutti con l'origine sull'asse del vano, a terra del piano, e il davanti (+x) verso il
# pianerottolo. Coordinate del gioco: x, y su, z.
#   scala-chiocciola          un giro di scala per piano (16 gradini), col pezzo piano davanti alla porta. Fatta per un vano
#                             di raggio 0,6: il gioco la stira di 1,6 in pianta (SPIRAL_STRETCH in stairwell.ts)
# L'ascensore è in misura vera (30 dicembre, rifatto): vano di raggio 0,96, cabina di 1,2 × 1,2 dentro. Le misure che
# servono al gioco stanno in client/src/world/elevator.ts:
#   ascensore-vano            un piano: la gabbia di ferro e rete, il portale della porta, la soglia, le guide
#   ascensore-porta           la porta a libro di un piano: per parte due pannelli, anta-s1/s2 e anta-d1/d2, tutti disegnati
#                             chiusi col perno sul loro cardine; il tasto di chiamata (punto tasto), la spia che è in
#                             viaggio (pezzo spia) e quella che sta arrivando qui (pezzo arrivo)
#   ascensore-cabina          la cabina: finto legno, specchio, corrimano, pulsantiera (punti tasto0…8, pezzi acceso0…8), i
#                             numeri dei piani sopra la porta (pezzi piano0…8), soffietto, plafoniera, cavi (pezzo cavi, lungo
#                             un metro: il gioco lo allunga fino in cima)
#   ascensore-contrappeso     i pani di ghisa nel telaio, che vanno al contrario della cabina
# Si lancia: blender -b --factory-startup --python blender/casa/rifai.py -- ascensore [id ...]
import math, random, builtins
from arsenale import G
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
BAKE = (0.12, 0.09, 0.07)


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


# ============================================================ l'ascensore, in misura vera
from povero import Pezzo, mobile, vuoto, misto, scala as tono

R = 0.96  # raggio del vano
FRONT = 0.92  # il piano della porta del pianerottolo
DOOR_W = 0.54  # mezza luce della porta
DOOR_H = 2.05
CAB = 0.6  # mezzo lato della cabina, dentro
CAB_H = 2.15
SKIN = 0.025  # lo spessore delle pareti

IRON = (0.2, 0.24, 0.23)
IRON_L = (0.3, 0.34, 0.32)
WIRE = (0.34, 0.36, 0.34)
OIL = (0.13, 0.12, 0.11)
LAK = (0.27, 0.4, 0.35)  # lo smalto verde delle porte
LAK_D = (0.19, 0.28, 0.25)
STEEL = (0.58, 0.58, 0.55)
STEEL_D = (0.42, 0.42, 0.4)
WOODY = (0.4, 0.29, 0.19)
WOODY_D = (0.3, 0.21, 0.14)
WOODY_L = (0.47, 0.35, 0.24)
PAPER = (0.82, 0.78, 0.66)
RED = (0.66, 0.13, 0.1)
INK = (0.12, 0.13, 0.2)


def giro(n, da, a):
    return [da + (a - da) * i / n for i in range(n + 1)]


def vano():
    r, col = fk.root('ascensore-vano')
    P = Pezzo(4020, 0.75)
    open_th = math.asin((DOOR_W + 0.1) / R)  # dove finisce la gabbia e comincia il portale
    around = giro(30, open_th, 2 * math.pi - open_th)
    posts = around[::5]
    # montanti a L, e fasce piatte che girano: a terra, ai fianchi, sopra la porta, in cima
    for th in posts:
        x, _, z = polar(R, th, 0)
        P.asse(x - 0.02, x + 0.02, 0, FH, z - 0.02, z + 0.02, IRON, n=(1, 4, 1), gira=(0, th, 0))
    for y, h in ((0.06, 0.1), (1.02, 0.045), (DOOR_H + 0.05, 0.06), (FH - 0.05, 0.08)):
        for a, b in zip(around, around[1:]):
            m = (a + b) / 2
            x, _, z = polar(R, m, 0)
            P.asse(x - 0.008, x + 0.008, y - h / 2, y + h / 2, z - R * (b - a) * 0.52, z + R * (b - a) * 0.52, IRON_L if h < 0.09 else IRON, gira=(0, m, 0))
    # la rete a rombi: fili storti che salgono nei due versi, pannello per pannello, con qualche maglia rotta
    for lo, hi in ((0.11, 1.0), (1.045, DOOR_H + 0.02), (DOOR_H + 0.08, FH - 0.09)):
        for p, (a, b) in enumerate(zip(posts, posts[1:])):
            n = 5
            for i in range(-n + 1, n):
                for s in (-1, 1):
                    f0, f1 = i / n, (i + n) / n
                    c0, c1 = max(0, f0), min(1, f1)
                    if P.r.random() < 0.05:
                        c1 = c0 + (c1 - c0) * 0.55
                    q = []
                    for f in (c0, (c0 + c1) / 2, c1):
                        t = (f - f0) / (f1 - f0)
                        u = f if s > 0 else 1 - f
                        q.append(polar(R - 0.004 * s, a + (b - a) * u, lo + (hi - lo) * t))
                    P.giro(q, 0.0045, WIRE, 3, tappi=False)
    # davanti, sopra la porta: lamiera, e il cartellino vuoto (il numero lo mette il gioco)
    P.asse(FRONT - 0.02, FRONT + 0.01, DOOR_H + 0.08, FH, -DOOR_W - 0.1, DOOR_W + 0.1, LAK_D, n=(1, 2, 4))
    for s in (-1, 1):
        # il portale: due scatolati, imbullonati alla gabbia
        P.asse(FRONT - 0.05, FRONT + 0.05, 0, DOOR_H + 0.08, s * DOOR_W, s * (DOOR_W + 0.1), LAK_D, n=(1, 6, 1), smusso=0.008, spigolo=STEEL_D)
        for y in (0.25, 1.05, 1.85):
            P.tubo((FRONT + 0.045, y, s * (DOOR_W + 0.05)), (FRONT + 0.06, y, s * (DOOR_W + 0.05)), 0.013, STEEL_D, 6)
        # la lamiera fra la gabbia e il portale: ci si ripiegano contro le ante
        P.asse(0.69, FRONT - 0.05, 0, FH, s * (DOOR_W + 0.03), s * (DOOR_W + 0.045), IRON, n=(1, 6, 1), lercio=1.0)
        # le guide della cabina, unte
        P.asse(-0.02, 0.02, 0, FH, s * 0.72, s * 0.735, OIL, n=(1, 3, 1))
        P.asse(-0.045, 0.045, 0, FH, s * 0.735, s * 0.75, OIL, n=(1, 3, 1))
        P.asse(-0.03, 0.03, 1.36, 1.42, s * 0.75, s * 0.95, IRON)
    P.asse(FRONT - 0.05, FRONT + 0.06, DOOR_H, DOOR_H + 0.08, -DOOR_W, DOOR_W, LAK_D, n=(1, 1, 4), smusso=0.008, spigolo=STEEL_D)
    # la soglia: lamiera a righe consumata, dal bordo della cabina fino al cemento
    P.asse(0.655, 1.06, -0.05, 0.004, -DOOR_W - 0.02, DOOR_W + 0.02, STEEL_D, n=(1, 1, 4))
    for k in range(6):
        P.asse(0.69 + k * 0.05, 0.705 + k * 0.05, 0.004, 0.008, -DOOR_W + 0.02, DOOR_W - 0.02, STEEL)
    # una colata di ruggine e un manifestino strappato sullo stipite
    P.colata('x+', (FRONT + 0.0115, DOOR_H + 0.4, -0.38), 0.05, 0.3, (0.36, 0.19, 0.1))
    P.fai('vano', r, col, 0.5)
    return [r]


# ---------------------------------------------------------------- la porta a libro
LEAF = DOOR_W / 2


def porta():
    r, col = fk.root('ascensore-porta')
    x = FRONT
    for s, side in ((1, 's'), (-1, 'd')):
        for k in (1, 2):
            P = Pezzo(4100 + k + (3 if s > 0 else 0), 0.7)
            z1 = s * (DOOR_W - LEAF * (k - 1))  # il cardine
            z0 = s * (DOOR_W - LEAF * k)
            lo, hi = sorted((z0 + s * 0.004, z1 - s * 0.004))
            P.asse(x - 0.016, x + 0.016, 0.02, DOOR_H - 0.01, lo, hi, LAK, n=(1, 8, 2), smusso=0.005, spigolo=STEEL_D)
            for f in (-1, 1):  # tutto uguale davanti e dietro: aperta si vede da tutt'e due
                e = x + f * 0.016
                out = sorted((e, e + f * 0.006))
                P.asse(*out, 0.06, 0.34, lo + 0.02, hi - 0.02, STEEL_D, n=(1, 2, 1))  # la lamiera dei calci
                P.asse(*out, 0.42, 0.95, lo + 0.035, hi - 0.035, LAK_D, n=(1, 2, 1))
                # il vetro retinato, nella sua cornice
                P.asse(*out, 1.12, 1.78, lo + 0.03, hi - 0.03, LAK_D)
                g = sorted((e + f * 0.006, e + f * 0.013))
                P.asse(*g, 1.15, 1.75, lo + 0.05, hi - 0.05, (0.33, 0.37, 0.34), lercio=1.0, n=(1, 3, 1))
                h = sorted((e + f * 0.013, e + f * 0.018))
                for q in range(6):
                    P.asse(*h, 1.2 + q * 0.1, 1.204 + q * 0.1, lo + 0.05, hi - 0.05, WIRE, lercio=0)
                for q in (0.33, 0.66):
                    c = lo + (hi - lo) * q
                    P.asse(*h, 1.15, 1.75, c - 0.002, c + 0.002, WIRE, lercio=0)
            for y in (0.2, 1.02, 1.86):  # i cardini
                P.post(x + 0.018, z1, y - 0.045, y + 0.045, 0.011, STEEL_D, seg=6)
            if k == 2:  # la maniglia, dove le due parti si toccano
                P.giro([(x + 0.016, 0.98, z0 + s * 0.045), (x + 0.05, 0.99, z0 + s * 0.045), (x + 0.05, 1.09, z0 + s * 0.045), (x + 0.016, 1.1, z0 + s * 0.045)], 0.008, STEEL, 6)
                P.asse(x - 0.012, x + 0.012, 0.03, DOOR_H - 0.02, *sorted((z0 - s * 0.003, z0 + s * 0.006)), (0.08, 0.08, 0.08))  # la gomma
            if s > 0 and k == 1:
                P.scritta('ЦОЙ', 0.07, 'x+', (x + 0.03, 0.7, (lo + hi) / 2), (0.75, 0.74, 0.7), storta=0.2)
            if s < 0 and k == 1:
                P.scritta('19', 0.1, 'x+', (x + 0.03, 0.68, (lo + hi) / 2), PAPER, storta=0.02)
            mobile(f'anta-{side}{k}', (x, 0, z1), r, col, [(P, f'anta{side}{k}', 0.5)])
    # il tasto di chiamata, sul montante a sinistra di chi guarda: scatola di bachelite, tasto grosso, due spie
    bz = DOOR_W + 0.05
    bx = FRONT + 0.05
    P = Pezzo(4120, 0.4, terra=False)
    P.asse(bx, bx + 0.03, 1.06, 1.36, bz - 0.045, bz + 0.045, BAKE, smusso=0.006, spigolo=(0.3, 0.26, 0.22))
    P.tubo((bx + 0.03, 1.14, bz), (bx + 0.036, 1.14, bz), 0.032, STEEL, 12)
    P.tubo((bx + 0.036, 1.14, bz), (bx + 0.05, 1.14, bz), 0.023, (0.72, 0.68, 0.58), 12)
    for y, c in ((1.24, (0.3, 0.08, 0.06)), (1.31, (0.09, 0.2, 0.1))):  # le due spie spente
        P.tubo((bx + 0.03, y, bz), (bx + 0.036, y, bz), 0.014, STEEL_D, 8)
        P.tubo((bx + 0.036, y, bz), (bx + 0.039, y, bz), 0.011, c, 8, lercio=0)
    P.fai('tasto', r, col, 0.5)
    vuoto('punto_tasto', r, col, (bx + 0.05, 1.14, bz))
    for tag, y, c in (('spia', 1.24, (1.0, 0.22, 0.12)), ('arrivo', 1.31, (0.4, 1.0, 0.4))):
        L = Pezzo(4121, 0, terra=False)
        L.tubo((bx + 0.038, y, bz), (bx + 0.043, y, bz), 0.012, c, 8, lercio=0)
        mobile(tag, (bx + 0.04, y, bz), r, col, [(L, 'luce_' + tag, 0.5)])
    return [r]


# ---------------------------------------------------------------- la cabina
def legno(seme):
    """finto legno: venature larghe che corrono in piedi, slavato in basso"""
    def c(p):
        k = 0.5 + 0.5 * math.sin((p.x + p.z) * 31 + math.sin(p.y * 3 + seme) * 1.6 + seme)
        return misto(WOODY, WOODY_L if k > 0.72 else WOODY_D, 0.55 if k > 0.72 or k < 0.25 else 0.12)
    return c


def cabina():
    r, col = fk.root('ascensore-cabina')
    P = Pezzo(4200, 0.75)
    # scritte, fogli e crepe: a parte e staccati di qualche millimetro, la plastilina del gioco si mangia quelli rasenti
    D = Pezzo(4201, 0.35, terra=False)
    o = CAB + SKIN
    # pavimento: linoleum a scacchi, consumato davanti alla porta, con la toppa di lamiera
    P.asse(-o, o, -0.12, -0.03, -o, o, IRON)
    n = 6
    for i in range(n):
        for j in range(n):
            a, b = -CAB + 2 * CAB * i / n, -CAB + 2 * CAB * j / n
            t = 2 * CAB / n
            worn = max(0, 1 - math.hypot(a + t / 2 - 0.35, b + t / 2) / 0.5)
            c = misto((0.42, 0.22, 0.15) if (i + j) % 2 else (0.62, 0.54, 0.4), (0.4, 0.36, 0.3), worn * 0.8)
            P.asse(a, a + t, -0.04, 0.0, b, b + t, c, n=(2, 1, 2), lercio=0.9)
    P.asse(-0.42, -0.18, 0.0, 0.012, 0.12, 0.38, STEEL_D, gira=(0, 0.12, 0))
    P.asse(CAB - 0.03, o + 0.02, -0.03, 0.006, -DOOR_W, DOOR_W, STEEL, n=(1, 1, 4))  # la soglia
    for x, z, a in ((-0.5, -0.45, 0.4), (-0.46, -0.5, 1.9), (0.42, 0.52, 0.9), (-0.52, 0.2, 2.6)):  # mozziconi
        P.asse(x - 0.02, x + 0.02, 0.0, 0.009, z - 0.005, z + 0.005, (0.86, 0.82, 0.7), gira=(0, a, 0), lercio=0.2)
    # le pareti: fuori lamiera grezza, dentro pannelli di finto legno fra i listelli, zoccolo d'acciaio coi calci
    def parete(asse, segno, da, a, pannelli):
        """asse: 'x' o 'z', la parete perpendicolare; da/a lungo l'altro"""
        def box(d0, d1, y0, y1, u0, u1, c, **kw):
            q = sorted((segno * (CAB - d0), segno * (CAB - d1)))
            if asse == 'x':
                P.asse(*q, y0, y1, u0, u1, c, **kw)
            else:
                P.asse(u0, u1, y0, y1, *q, c, **kw)
        box(-SKIN, -0.004, -0.02, CAB_H, da, a, IRON, n=(1, 2, 1) )
        w = (a - da) / pannelli
        for k in range(pannelli):
            u0, u1 = da + k * w, da + (k + 1) * w
            nn = (1, 7, 3) if asse == 'x' else (3, 7, 1)
            box(-0.004, 0.006, 0.26, CAB_H, u0 + 0.004, u1 - 0.004, legno(k * 2.3 + segno + (5 if asse == 'x' else 0)), n=nn, lercio=0.45)
            if k:
                box(0.0, 0.012, 0.26, CAB_H, u0 - 0.009, u0 + 0.009, STEEL)
        box(-0.004, 0.012, 0.0, 0.25, da, a, STEEL_D, n=(1, 2, 4) if asse == 'x' else (4, 2, 1), lercio=1.0)
        box(0.0, 0.016, 0.245, 0.265, da, a, STEEL)
        box(0.0, 0.016, CAB_H - 0.03, CAB_H, da, a, STEEL_D)
    parete('x', -1, -CAB, CAB, 3)
    for s in (-1, 1):
        parete('z', s, -CAB, CAB, 2)
        # davanti: i due stipiti, e la traversa coi numeri dei piani
        P.asse(CAB - 0.02, o, 0, CAB_H, *sorted((s * DOOR_W, s * o)), STEEL_D, n=(1, 6, 1), smusso=0.006, spigolo=STEEL)
        # i pattini che scorrono sulle guide
        for y in (0.1, 2.05):
            P.asse(-0.06, 0.06, y, y + 0.1, *sorted((s * o, s * 0.72)), OIL)
    P.asse(CAB - 0.02, o, 2.0, CAB_H, -DOOR_W, DOOR_W, STEEL_D, n=(1, 1, 4))
    P.asse(CAB - 0.028, CAB - 0.02, 2.025, 2.125, -0.3, 0.3, BAKE, lercio=0.2)
    # corrimano d'acciaio sul fondo e sul lato senza pulsantiera
    bar = 0.92
    P.giro([(-CAB + 0.01, bar, -0.45), (-CAB + 0.055, bar, -0.45), (-CAB + 0.055, bar, 0.45), (-CAB + 0.01, bar, 0.45)], 0.014, STEEL, 8, lercio=0.3)
    P.giro([(-0.42, bar, CAB - 0.01), (-0.42, bar, CAB - 0.055), (0.36, bar, CAB - 0.055), (0.36, bar, CAB - 0.01)], 0.014, STEEL, 8, lercio=0.3)
    # lo specchio sul fondo: vecchio, macchiato negli angoli, con la crepa
    b = -CAB + 0.006
    P.asse(b, b + 0.012, 1.1, 1.86, -0.27, 0.27, STEEL_D, smusso=0.004, spigolo=STEEL)
    P.asse(b + 0.012, b + 0.0135, 1.125, 1.835, -0.245, 0.245, lambda p: misto((0.6, 0.66, 0.66), (0.4, 0.46, 0.47), 0.5 + 0.5 * math.sin(p.y * 6 + p.z * 7)), n=(1, 6, 5), lercio=0.35)
    f = b + 0.023
    for a, c in (((1.835, 0.06), (1.62, 0.02)), ((1.62, 0.02), (1.52, 0.12)), ((1.62, 0.02), (1.4, -0.06)), ((1.4, -0.06), (1.125, -0.02)), ((1.4, -0.06), (1.36, -0.245))):
        D.nastro('x+', (f, a[0], a[1]), (f, c[0], c[1]), 0.004, (0.2, 0.23, 0.23), lercio=0)
    D.macchia('x+', (f, 1.17, -0.2), 0.05, 0.04, (0.3, 0.27, 0.2))
    D.macchia('x+', (f, 1.79, 0.2), 0.04, 0.05, (0.32, 0.29, 0.22))
    D.scritta('ИРА + ВОВА', 0.045, 'x+', (f, 1.24, 0.03), RED, storta=0.12)
    # fogli e scritte: il cartello della portata, vietato fumare, un annuncio coi numeri da strappare
    zp = CAB - 0.012
    D.rett('z-', (0.12, 1.62, zp), 0.24, 0.17, PAPER, 0.01)
    D.scritta('4 ЧЕЛ.', 0.045, 'z-', (0.12, 1.655, zp - 0.006), INK, storta=0.01)
    D.scritta('320 КГ', 0.045, 'z-', (0.12, 1.585, zp - 0.006), INK, storta=0.01)
    D.rett('z-', (-0.3, 1.55, zp), 0.21, 0.28, (0.88, 0.86, 0.76), -0.05)
    D.scritta('КУПЛЮ', 0.045, 'z-', (-0.3, 1.64, zp - 0.006), RED, storta=0.04)
    D.scritta('ГАРАЖ', 0.045, 'z-', (-0.3, 1.575, zp - 0.006), INK, storta=0.04)
    for k in range(6):
        if k in (1, 4):
            continue  # già strappato
        D.rett('z-', (-0.38 + k * 0.032, 1.385, zp - 0.006), 0.026, 0.07, (0.86, 0.84, 0.74), P.r.uniform(-0.15, 0.15))
    D.scritta('НЕ КУРИТЬ', 0.05, 'z+', (-0.25, 1.72, -zp), PAPER, storta=0.02)
    D.scritta('ЖЕКА', 0.1, 'z+', (-0.3, 1.2, -zp), (0.12, 0.1, 0.09), storta=0.2)
    for k in range(18):  # graffi di chiave
        s = P.r.choice((-1, 1))
        x, y, l = P.r.uniform(-0.5, 0.4), P.r.uniform(0.4, 1.5), P.r.uniform(0.05, 0.2)
        d = P.r.uniform(-0.6, 0.6)
        D.nastro('z+' if s < 0 else 'z-', (x, y, s * zp), (x + l * math.cos(d), y + l * math.sin(d), s * zp), 0.004, (0.7, 0.55, 0.38), lercio=0)
    # il soffitto: lamiera chiara ingiallita, la botola, la plafoniera nella gabbietta
    P.asse(-CAB, CAB, CAB_H, CAB_H + 0.03, -CAB, CAB, (0.66, 0.61, 0.48), n=(4, 1, 4), lercio=0.8)
    P.asse(-0.5, -0.18, CAB_H - 0.008, CAB_H, 0.12, 0.44, (0.55, 0.5, 0.4), smusso=0.003, spigolo=STEEL_D)
    for a in giro(10, 0, 2 * math.pi)[:-1]:
        P.giro([(0.08 + 0.15 * math.cos(a), CAB_H, 0.15 * math.sin(a)), (0.08 + 0.13 * math.cos(a), CAB_H - 0.06, 0.13 * math.sin(a)), (0.08, CAB_H - 0.085, 0)], 0.004, IRON, 4, tappi=False)
    P.cerchio((0.08, CAB_H - 0.004, 0), 0.155, 0.012, IRON, 'y', 6, 16)
    # sul tetto: il telaio, la scatola dei fili, l'attacco dei cavi
    for x in (-0.35, 0.35):
        P.asse(x - 0.03, x + 0.03, CAB_H + 0.03, CAB_H + 0.09, -o, o, OIL)
    P.asse(-0.07, 0.07, CAB_H + 0.09, CAB_H + 0.19, -0.7, 0.7, IRON)
    P.asse(-0.5, -0.4, CAB_H + 0.09, CAB_H + 0.2, -0.4, -0.15, STEEL_D)
    # la pulsantiera, sulla parete di destra di chi entra, vicino alla porta: acciaio spazzolato, due file
    q = -CAB + 0.006
    P.asse(0.15, 0.43, 0.88, 1.56, q, q + 0.014, STEEL, smusso=0.005, spigolo=(0.75, 0.75, 0.72), lercio=0.3)
    for x in (0.17, 0.41):
        for y in (0.9, 1.54):
            P.tubo((x, y, q + 0.014), (x, y, q + 0.017), 0.007, STEEL_D, 6)
    zb = q + 0.014
    for k in range(9):
        bx = 0.22 if k % 2 == 0 else 0.35
        by = 1.0 + (k // 2) * 0.095
        P.tubo((bx, by, zb), (bx, by, zb + 0.006), 0.027, STEEL_D, 12)
        burnt = k in (3, 6)  # bruciati con l'accendino
        P.tubo((bx, by, zb + 0.006), (bx, by, zb + 0.017), 0.021, (0.2, 0.15, 0.11) if burnt else (0.74, 0.7, 0.6), 12, lercio=0.2)
        P.scritta(str(k + 1), 0.03, 'z+', (bx, by, zb + 0.021), (0.5, 0.42, 0.33) if burnt else INK, storta=0, tremolio=0, lercio=0)
        vuoto(f'punto_tasto{k}', r, col, (bx, by, zb + 0.018))
        L = Pezzo(4230, 0, terra=False)
        L.cerchio((bx, by, zb + 0.009), 0.024, 0.0045, (1.0, 0.55, 0.18), 'z', 4, 14, lercio=0)
        mobile(f'acceso{k}', (bx, by, zb), r, col, [(L, f'luce_acceso{k}', 0.5)])
    P.tubo((0.35, 1.38, zb), (0.35, 1.38, zb + 0.016), 0.021, RED, 12, lercio=0.2)  # «стоп», incollato
    P.scritta('СТОП', 0.016, 'z+', (0.35, 1.345, zb + 0.005), RED, storta=0, lercio=0)
    for k in range(5):  # il citofono che non risponde
        P.asse(0.21, 0.37, 1.45 + k * 0.016, 1.455 + k * 0.016, zb, zb + 0.005, (0.1, 0.1, 0.1), lercio=0)
    P.fai('cabina', r, col, 0.5)
    D.fai('piatto_scritte', r, col, 0)
    # i numeri dei piani, sulla traversa: spenti si leggono appena, accesi li accende il gioco
    N = Pezzo(4240, 0, terra=False)
    for k in range(9):
        z = 0.24 - k * 0.06  # guardando la porta da dentro: da sinistra a destra
        N.scritta(str(k + 1), 0.048, 'x-', (CAB - 0.033, 2.075, -z), (0.42, 0.36, 0.26), storta=0, tremolio=0, lercio=0)
        L = Pezzo(4241 + k, 0, terra=False)
        L.scritta(str(k + 1), 0.052, 'x-', (CAB - 0.037, 2.075, -z), (1.0, 0.5, 0.15), storta=0, grossa=0.05, tremolio=0, lercio=0)
        mobile(f'piano{k}', (CAB - 0.03, 2.075, -z), r, col, [(L, f'luce_piano{k}', 0.5)])
    N.fai('numeri', r, col, 0.5)
    L = Pezzo(4250, 0, terra=False)
    L.palla(0.08, CAB_H - 0.012, 0, 0.115, 0.05, 0.115, (1.0, 0.86, 0.55), 12, 6, lercio=0)
    L.fai('luce_plafoniera', r, col, 0.8)
    # il soffietto: stecche verticali a zig zag nella loro guida; il gioco lo chiude e lo apre stringendolo verso +z
    S = Pezzo(4260, 0.5)
    m = 12
    w = 2 * DOOR_W / m
    for i in range(m):
        z = DOOR_W - (i + 0.5) * w
        a = 0.45 if i % 2 else -0.45
        S.asse(CAB - 0.053, CAB - 0.041, 0.03, 1.98, z - w * 0.53, z + w * 0.53, (0.56, 0.52, 0.42) if i % 2 else (0.5, 0.46, 0.37), n=(1, 5, 1), gira=(0, a, 0))
        if i % 2 == 0 and 1 < i < m - 1:
            S.asse(CAB - 0.062, CAB - 0.032, 1.25, 1.7, z - w * 0.3, z + w * 0.3, (0.16, 0.18, 0.18), gira=(0, a, 0))
    S.asse(CAB - 0.065, CAB - 0.03, 0.03, 1.98, -DOOR_W, -DOOR_W + 0.022, STEEL)
    S.asse(CAB - 0.085, CAB - 0.065, 0.95, 1.1, -DOOR_W + 0.002, -DOOR_W + 0.02, OIL)
    mobile('soffietto', (CAB - 0.047, 0, DOOR_W), r, col, [(S, 'soffietto', 0.5)])
    # i cavi: un metro, dal tetto in su
    C = Pezzo(4270, 0.3, terra=False)
    for z in (-0.05, 0.0, 0.05):
        C.tubo((0, CAB_H + 0.19, z), (0, CAB_H + 1.19, z), 0.007, (0.3, 0.29, 0.27), 5)
    mobile('cavi', (0, CAB_H + 0.19, 0), r, col, [(C, 'cavi', 0.8)])
    vuoto('punto_luce', r, col, (0.08, CAB_H - 0.2, 0))
    return [r]


def contrappeso():
    r, col = fk.root('ascensore-contrappeso')
    P = Pezzo(4300, 0.9, terra=False)
    x0, x1, w = -0.87, -0.74, 0.27
    for s in (-1, 1):
        P.asse(x0 - 0.01, x1 + 0.01, 0, 1.5, s * w - 0.02, s * w + 0.02, IRON, n=(1, 3, 1))
    P.asse(x0 - 0.01, x1 + 0.01, 0, 0.05, -w, w, IRON)
    P.asse(x0 - 0.01, x1 + 0.01, 1.44, 1.5, -w, w, IRON)
    for k in range(9):  # i pani di ghisa, non tutti dritti
        d = P.r.uniform(-0.006, 0.006)
        P.asse(x0 + d, x1 + d, 0.06 + k * 0.13, 0.182 + k * 0.13, -w + 0.025, w - 0.025, tono((0.3, 0.27, 0.25), P.r.uniform(0.8, 1.15)), smusso=0.006, spigolo=(0.42, 0.38, 0.34))
    P.fai('contrappeso', r, col, 0.5)
    C = Pezzo(4301, 0.3, terra=False)
    for z in (-0.05, 0.0, 0.05):
        C.tubo((-0.805, 1.5, z), (-0.805, 2.5, z), 0.007, (0.3, 0.29, 0.27), 5)
    mobile('cavi', (-0.805, 1.5, 0), r, col, [(C, 'cavi', 0.8)])
    return [r]


ASSETS = {
    'scala-chiocciola': scala,
    'ascensore-vano': vano,
    'ascensore-porta': porta,
    'ascensore-cabina': cabina,
    'ascensore-contrappeso': contrappeso,
}
