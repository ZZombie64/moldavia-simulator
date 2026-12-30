# Il palazzo col ballatoio, rifatto (Phil, 30 dicembre; docs/design.md, «Tipi di scala»). Coordinate del gioco: x avanti,
# y su, z di lato. Una campata è larga 3,6 (il gioco la stira di poco per farle stare tutte), un piano 2,8.
# Si lancia: blender -b --factory-startup --python blender/casa/rifai.py -- casa_ballatoio [id ...]
#   ballatoio            una campata: soletta profonda 1,4 col trave davanti e la ringhiera; origine sul filo della
#                        facciata, al calpestio, in mezzo. Varianti vuoto, panni, piante, roba, toppa (ringhiera rattoppata)
#   ballatoio-testa      la ringhiera che chiude il ballatoio in fondo: origine sul filo della facciata, guarda fuori (−z)
#   ballatoio-pilastro   un piano di pilastro sul bordo; origine sul filo della facciata. Varianti terra, piano
#   ballatoio-facciata   il muro di una campata, 3,5 cm sul filo: intonaco (colore muro), fascia a smalto (colore fascia),
#                        finestra a z ±0,6, y 0,85–2,15 col vetro lasciato al gioco. Varianti terra, raggi, cucina, tenda, cartone
#   ballatoio-portale    le due spalle della nicchia delle porte (il vano è z ±1,4), con la lampada
#   ballatoio-tettoia    una campata di tettoia di lamiera sopra l'ultimo ballatoio; origine sul filo, all'attacco
#   scala-esterna        la torre sulla testata: origine all'angolo fra testata e facciata, al calpestio; x da 0 a 2,7,
#                        la rampa di fuori (x 1,4–2,7) sale verso −z fino a −2,7, il pianerottolo a 1,4 arriva a −4, quella
#                        di dentro (x 0–1,3) torna a z 0 e 2,8. Davanti (z 0–1,4) il pianerottolo del piano, col ballatoio.
#                        Varianti terra (col ripostiglio), piano, cima (con la tettoia)
import math
from mathutils import Vector
import builtins
from povero import Pezzo, radici, urto, misto, scala as tono
fk = builtins.fk

FH = 2.8
HW = 1.8
DEP = 1.4
CONC = (0.56, 0.54, 0.49)
CONC_D = (0.42, 0.4, 0.36)
CONC_L = (0.66, 0.64, 0.58)
LIME = (0.74, 0.71, 0.62)
GREEN = (0.24, 0.42, 0.34)
GREEN_D = (0.17, 0.3, 0.25)
RUST = (0.44, 0.24, 0.13)
IRON = (0.27, 0.26, 0.25)
WHITE = (0.78, 0.76, 0.68)
WHITE_D = (0.6, 0.58, 0.5)
BRICK = (0.55, 0.29, 0.2)
BRICK_D = (0.43, 0.22, 0.16)
WOOD = (0.46, 0.33, 0.2)
TIN = (0.46, 0.45, 0.42)
STONE = (0.6, 0.56, 0.46)
CARD = (0.6, 0.47, 0.3)
MURO = (0.7, 0.7, 0.7)  # grigio: lo tinge il gioco


# ---------------------------------------------------------------- pezzi comuni
def ferro(P):
    """vernice verde, ogni tanto saltata"""
    return RUST if P.r.random() < 0.16 else GREEN


def ringhiera(P, a, b, h=1.02, passo=0.15, stile='sbarre'):
    a, b = Vector(a), Vector(b)
    d = b - a
    up = Vector((0, 1, 0))
    L = d.length
    P.giro([a + up * h, a + d * 0.5 + up * (h - 0.006), b + up * h], 0.026, GREEN, 6)
    for y in (0.1, 0.86):
        P.tubo(a + up * y, b + up * y, 0.012, GREEN_D, 4)
    n = max(1, round(L / 1.2))
    for i in range(n + 1):
        p = a + d * (i / n)
        P.tubo(p, p + up * h, 0.02, GREEN_D, 4)
    m = max(1, int(L / passo))
    for i in range(1, m):
        p = a + d * (i / m)
        if P.r.random() < 0.05:
            continue  # manca
        q = p + Vector((P.r.uniform(-0.012, 0.012), 0, P.r.uniform(-0.012, 0.012)))
        P.tubo(p + up * 0.1, q + up * 0.86, 0.0075, ferro(P), 3)
    # sopra, fra i due correnti, un giro di anelli ogni tanto
    for i in range(max(1, round(L / 0.6))):
        p = a + d * ((i + 0.5) / max(1, round(L / 0.6))) + up * 0.93
        ax = 'x' if abs(d.z) > abs(d.x) else 'z'
        P.cerchio(p, 0.05, 0.007, GREEN_D, ax, 3, 8)


def mattoni(P, x, y, z, w, h):
    """intonaco caduto: il buco scuro e i mattoni che affiorano"""
    P.strati('x+', (x, y, z), w / 2 + 0.05, h / 2 + 0.05, [(1.0, (0.62, 0.58, 0.48)), (0.86, (0.36, 0.25, 0.18))], passo=0.006, n=11)
    rows = max(2, int(h / 0.1))
    for r in range(rows):
        y0 = y - h / 2 + r * h / rows
        half = w / 2 * math.sqrt(max(0.1, 1 - ((r + 0.5) / rows * 2 - 1) ** 2)) * 0.82
        k = -half + (0.0 if r % 2 else 0.06)
        while k < half - 0.06:
            e = min(half, k + 0.21)
            P.asse(x + 0.004, x + 0.021, y0 + 0.008, y0 + h / rows - 0.008, z + k, z + e - 0.014, BRICK if P.r.random() < 0.6 else BRICK_D)
            k = e


# ---------------------------------------------------------------- il ballatoio
def panno(P, x, z, y, w, h, c, storto=0.0):
    f = lambda a, b: (x + 0.03 * math.sin(a * 9 + z) * (1 - b), y - h * (1 - b) - 0.012 * math.sin(a * math.pi), z + (a - 0.5) * w + storto * (1 - b))
    P.telo(f, 4, 3, lambda *q: tono(c, 0.96), doppio=True)
    for s in (-0.42, 0.42):
        P.asse(x - 0.009, x + 0.009, y - 0.03, y + 0.03, z + s * w - 0.007, z + s * w + 0.007, WOOD)


def vaso(P, x, z, y, r, h, fiori):
    P.tornio(x, z, [(r * 0.72, y), (r, y + h), (r * 1.1, y + h), (r * 1.1, y + h + 0.025), (r * 0.8, y + h + 0.02)], (0.56, 0.31, 0.2), 8)
    for i in range(5):
        a = i * 2.4
        P.palla(x + r * 0.6 * math.cos(a), y + h + 0.07 + 0.03 * (i % 2), z + r * 0.6 * math.sin(a), r * 0.6, r * 0.45, r * 0.6, (0.22, 0.36, 0.17), 5, 3)
        if i % 2 == 0:
            P.palla(x + r * 0.7 * math.cos(a), y + h + 0.14, z + r * 0.7 * math.sin(a), 0.028, 0.024, 0.028, fiori, 5, 3)


def ballatoio():
    for i, (v, r, col) in enumerate(radici('ballatoio', ('vuoto', 'panni', 'piante', 'roba', 'toppa'))):
        P = Pezzo(5100 + i, 0.8, terra=False)
        # soletta: sopra consumata in mezzo, dove si cammina
        P.asse(0, DEP - 0.02, -0.16, 0, -HW, HW, lambda p: misto(CONC, CONC_L, max(0, 1 - abs(p.x - 0.6) / 0.45) * 0.6) if p.y > -0.01 else CONC_D, n=(4, 1, 8))
        P.asse(DEP - 0.16, DEP + 0.03, -0.3, 0.05, -HW, HW, CONC, n=(1, 1, 6), smusso=0.0)
        P.asse(DEP + 0.03, DEP + 0.045, -0.13, -0.05, -HW, HW, CONC_L)  # la fascia chiara sul trave
        for z in (-HW + 0.12, 0.0, HW - 0.12):  # i travetti sotto
            P.asse(0, DEP - 0.16, -0.27, -0.16, z - 0.07, z + 0.07, CONC_D)
        for k in range(3):  # colature e un angolo scheggiato coi ferri
            P.colata('x+', (DEP + 0.05, -0.1, P.r.uniform(-1.6, 1.6)), 0.06, P.r.uniform(0.1, 0.19), (0.34, 0.24, 0.16))
        z = P.r.uniform(-1.2, 1.2)
        P.macchia('x+', (DEP + 0.049, -0.2, z), 0.17, 0.08, (0.31, 0.27, 0.23))
        P.tubo((DEP + 0.055, -0.21, z - 0.13), (DEP + 0.055, -0.19, z + 0.14), 0.007, RUST, 4)
        for k in range(2):
            P.macchia('y+', (P.r.uniform(0.3, 1.0), 0.006, P.r.uniform(-1.4, 1.4)), 0.26, 0.2, (0.4, 0.38, 0.34))
        a, b = (DEP - 0.05, 0.05, -HW), (DEP - 0.05, 0.05, HW)
        if v == 'toppa':
            # mezza ringhiera è lamiera ondulata e una porta vecchia, legate col filo
            ringhiera(P, a, (DEP - 0.05, 0.05, -0.2))
            P.giro([(DEP - 0.05, 1.07, -0.2), (DEP - 0.05, 1.07, HW)], 0.026, GREEN, 6)
            for z in (0.8, HW):
                P.tubo((DEP - 0.05, 0.05, z), (DEP - 0.05, 1.07, z), 0.02, GREEN_D, 4)
            for k in range(9):
                z = -0.16 + k * 0.1
                P.asse(DEP - 0.045 + 0.012 * (k % 2), DEP - 0.025 + 0.012 * (k % 2), 0.08, 1.0, z, z + 0.105, misto(TIN, RUST, 0.25 * (k % 3)), n=(1, 3, 1))
            P.asse(DEP - 0.03, DEP + 0.005, 0.1, 0.94, 0.78, 1.76, (0.4, 0.5, 0.52), n=(1, 3, 3), gira=(0.03, 0, 0))
            P.asse(DEP + 0.004, DEP + 0.014, 0.24, 0.8, 0.92, 1.6, (0.33, 0.42, 0.45), gira=(0.03, 0, 0))
        else:
            ringhiera(P, a, b)
        if v == 'panni':
            for z in (-1.6, 1.6):  # le staffe fuori dalla ringhiera, coi fili
                P.giro([(DEP - 0.05, 0.98, z), (DEP + 0.45, 1.12, z)], 0.012, IRON, 4)
            for x in (DEP + 0.2, DEP + 0.42):
                P.filo((x, 1.1, -1.6), (x, 1.1, 1.6), 0.004, (0.7, 0.68, 0.6), 0.03, 4)
            panno(P, DEP + 0.42, -0.85, 1.07, 1.2, 0.95, (0.72, 0.7, 0.64), 0.04)
            panno(P, DEP + 0.42, 0.25, 1.07, 0.5, 0.62, (0.36, 0.44, 0.56))
            panno(P, DEP + 0.42, 1.05, 1.07, 0.6, 0.7, (0.55, 0.26, 0.22), -0.03)
            panno(P, DEP + 0.2, 0.65, 1.07, 0.9, 0.5, (0.62, 0.56, 0.4))
            panno(P, DEP + 0.2, -0.5, 1.07, 0.35, 0.4, (0.66, 0.66, 0.62))
        elif v == 'piante':
            for z, w in ((-0.95, 0.75), (0.75, 0.95)):  # cassette appese alla ringhiera, di fuori
                P.asse(DEP, DEP + 0.2, 0.66, 0.84, z - w / 2, z + w / 2, WOOD, smusso=0.006)
                n = round(w / 0.19)
                for k in range(n):
                    q = z - w / 2 + (k + 0.5) * w / n
                    P.palla(DEP + 0.1, 0.92, q, 0.1, 0.09, 0.09, (0.21, 0.35, 0.16), 5, 3)
                    P.palla(DEP + 0.14, 0.98, q + 0.03, 0.035, 0.03, 0.035, (0.62, 0.16, 0.17), 5, 3)
            vaso(P, DEP - 0.2, -1.55, 0.0, 0.1, 0.18, (0.7, 0.6, 0.25))
            vaso(P, DEP - 0.2, 1.52, 0.0, 0.11, 0.2, (0.62, 0.35, 0.45))
        elif v == 'roba':
            # quello che in casa non ci sta: slittino appeso, cassetta di bottiglie, bidone dei crauti, tutto contro il muro
            for s in (-1, 1):
                P.giro([(0.07, 0.95, -0.9 + s * 0.13), (0.07, 1.6, -0.9 + s * 0.13), (0.13, 1.72, -0.9 + s * 0.13)], 0.012, RUST, 4)
            for k in range(5):
                P.asse(0.08, 0.1, 1.02 + k * 0.13, 1.09 + k * 0.13, -1.07, -0.73, WOOD)
            P.tornio(0.2, 1.4, [(0.15, 0.0), (0.18, 0.25), (0.15, 0.5), (0.16, 0.5), (0.16, 0.54), (0.0, 0.54)], WOOD, 10)
            for y in (0.12, 0.38):
                P.cerchio((0.2, y, 1.4), 0.178, 0.008, IRON, 'y', 4, 12)
            P.asse(0.06, 0.34, 0.0, 0.24, 0.75, 1.13, (0.38, 0.27, 0.17), smusso=0.004)
            for k in range(6):
                P.tornio(0.13 + 0.14 * (k % 2), 0.83 + 0.11 * (k // 2), [(0.034, 0.22), (0.034, 0.3), (0.013, 0.36), (0.013, 0.4)], (0.2, 0.28, 0.18), 6)
        P.fai('campata', r, col, 0.5)
        urto('soletta', 0, DEP + 0.02, -0.25, 0, -HW, HW, r, col)
        urto('ringhiera', DEP - 0.09, DEP, 0, 1.08, -HW, HW, r, col)


def testa():
    for v, r, col in radici('ballatoio-testa', ('',)):
        P = Pezzo(5120, 0.8, terra=False)
        ringhiera(P, (0.03, 0.05, 0.05), (DEP - 0.05, 0.05, 0.05))
        P.asse(0, DEP + 0.03, -0.3, 0.05, -0.02, 0.1, CONC, n=(4, 1, 1))
        P.fai('testa', r, col, 0.5)
        urto('testa', 0, DEP, 0, 1.08, 0, 0.09, r, col)


def pilastro():
    for i, (v, r, col) in enumerate(radici('ballatoio-pilastro', ('terra', 'piano'))):
        P = Pezzo(5130 + i, 0.9, terra=v == 'terra')
        x, h = DEP - 0.07, 0.13
        c = lambda p: GREEN_D if p.y < 1.15 else LIME
        lo = 0.0 if v == 'terra' else 0.05
        P.asse(x - h, x + h, lo, 1.15, -h, h, GREEN_D, n=(1, 3, 1), smusso=0.012, spigolo=CONC)
        P.asse(x - h, x + h, 1.15, FH - 0.3, -h, h, LIME, n=(1, 3, 1), smusso=0.012, spigolo=CONC)
        P.asse(x - h - 0.045, x + h + 0.045, FH - 0.42, FH - 0.28, -h - 0.045, h + 0.045, CONC_L, smusso=0.01)
        if v == 'terra':
            P.asse(x - h - 0.05, x + h + 0.05, 0, 0.22, -h - 0.05, h + 0.05, CONC, smusso=0.015)
        # l'angolo saltato, col ferro che esce
        y = 0.75 if v == 'terra' else 1.5
        P.macchia('x+', (x + h + 0.006, y, 0.05), 0.07, 0.17, (0.36, 0.31, 0.26))
        for z in (0.03, 0.08):
            P.tubo((x + h + 0.012, y - 0.15, z), (x + h + 0.012, y + 0.14, z), 0.006, RUST, 4)
        P.fai('pilastro', r, col, 0.5)
        urto('pilastro', x - h, x + h, 0, FH - 0.3, -h, h, r, col)


# ---------------------------------------------------------------- la facciata
T = 0.035
WZ, WY0, WY1 = 0.6, 0.85, 2.15


def finestra(P, stile):
    f = T + 0.045
    z0, z1, y0, y1 = -WZ, WZ, WY0, WY1
    for a, b in ((z0 - 0.09, z0 + 0.03), (z1 - 0.03, z1 + 0.09)):
        P.asse(0, f, y0 - 0.03, y1 + 0.09, a, b, WHITE, n=(1, 3, 1), smusso=0.006)
    P.asse(0, f, y1 - 0.03, y1 + 0.09, z0, z1, WHITE, smusso=0.006)
    P.asse(0, f + 0.09, y0 - 0.07, y0, z0 - 0.13, z1 + 0.13, CONC_L, n=(1, 1, 3), smusso=0.008)  # davanzale
    P.colata('x+', (T + 0.008, y0 - 0.08, z1 - 0.1), 0.05, 0.45, (0.32, 0.27, 0.2))
    P.colata('x+', (T + 0.008, y0 - 0.08, z0 + 0.06), 0.04, 0.3, (0.32, 0.27, 0.2))
    for z in (0.12,):  # il telaio: un battente largo, uno stretto, la fortočka in alto
        P.asse(T, f - 0.005, y0, y1, z - 0.03, z + 0.03, WHITE_D)
    P.asse(T, f - 0.005, 1.68, 1.73, 0.12, z1, WHITE_D)


def grata(P, raggi):
    x = T + 0.1
    z0, z1, y0, y1 = -WZ - 0.02, WZ + 0.02, WY0 + 0.02, WY1 + 0.02
    P.giro([(x, y0, z0), (x, y1, z0), (x, y1, z1), (x, y0, z1), (x, y0, z0)], 0.012, IRON, 4, tappi=False)
    if raggi:  # il sole che sorge: raggi dall'angolo in basso
        c = Vector((x, y0, z0))
        for rr in (0.28, 0.34):
            P.cerchio(c, rr, 0.008, IRON, 'x', 3, 7, 0.0, math.pi / 2)
        for k in range(1, 9):
            a = k * math.pi / 18
            d = Vector((0, math.sin(a), math.cos(a)))
            t = min((y1 - y0) / max(d.y, 1e-3), (z1 - z0) / max(d.z, 1e-3))
            P.tubo(c + d * 0.34, c + d * t, 0.008, RUST if k == 3 else IRON, 3)
    else:
        for k in range(1, 8):
            z = z0 + (z1 - z0) * k / 8
            P.tubo((x, y0, z), (x, y1, z), 0.008, RUST if k == 5 else IRON, 3)
        P.tubo((x, 1.5, z0), (x, 1.5, z1), 0.01, IRON, 3)
    for z in (z0, z1):
        for y in (y0 + 0.1, y1 - 0.1):
            P.tubo((T, y, z), (x, y, z), 0.01, IRON, 3)


def facciata():
    for i, (v, r, col) in enumerate(radici('ballatoio-facciata', ('terra', 'raggi', 'cucina', 'tenda', 'cartone'))):
        M = Pezzo(5200 + i, 0.75)
        F = Pezzo(5210 + i, 1.0)
        P = Pezzo(5220 + i, 0.6)
        D = Pezzo(5230 + i, 0.4)
        band = 0.8
        # intonaco attorno al buco della finestra; un filo di dislivello fra i teli
        M.asse(0, T, band, FH, -HW, -WZ, MURO, n=(1, 6, 4))
        M.asse(0, T, band, FH, WZ, HW, MURO, n=(1, 6, 4))
        M.asse(0, T, WY1, FH, -WZ, WZ, MURO, n=(1, 2, 4))
        F.asse(0, T + 0.004, 0, band, -HW, HW, MURO, n=(1, 3, 12))
        M.fai('colore_muro', r, col, 0.5)
        if v == 'terra':
            # al pianterreno lo zoccolo è di pietra calcarea, a corsi storti
            for row in range(3):
                z = -HW + (0.0 if row % 2 else -0.3)
                while z < HW:
                    e = z + P.r.uniform(0.5, 0.75)
                    a, b = max(-HW, z), min(HW, e)
                    if b - a > 0.05:
                        P.asse(0, T + P.r.uniform(0.015, 0.04), row * 0.26, row * 0.26 + 0.25, a + 0.008, b - 0.008, tono(STONE, P.r.uniform(0.82, 1.08)), smusso=0.008)
                    z = e
            # il marciapiede contro il muro, crepato
            P.asse(0, DEP + 0.25, -0.1, 0.035, -HW, HW, CONC, n=(4, 1, 6))
            P.nastro('y+', (0.2, 0.042, -0.6), (1.5, 0.042, -0.25), 0.02, (0.24, 0.23, 0.2))
            P.asse(T, T + 0.03, 0.3, 0.5, 1.05, 1.4, IRON)  # la presa d'aria della cantina
            finestra(P, v)
            grata(P, False)
        else:
            P.asse(T, T + 0.02, band - 0.02, band + 0.02, -HW, HW, WHITE_D)  # il filetto fra smalto e calce
            finestra(P, v)
            if v in ('raggi', 'cucina'):
                grata(P, v == 'raggi')
        F.fai('colore_fascia', r, col, 0.5)
        if v == 'raggi':
            mattoni(D, T + 0.006, 1.45, 1.35, 0.5, 0.55)
        elif v == 'terra':
            mattoni(D, T + 0.006, 1.75, -1.3, 0.55, 0.45)
        elif v == 'cucina':
            # contatore della luce, tubo del gas, la canna della stufa che esce dal muro
            P.asse(T, T + 0.13, 1.3, 1.72, 1.12, 1.48, (0.42, 0.46, 0.45), smusso=0.008)
            P.asse(T + 0.13, T + 0.14, 1.5, 1.64, 1.2, 1.4, (0.14, 0.16, 0.17))
            P.giro([(T + 0.05, 1.72, 1.3), (T + 0.05, 2.62, 1.3), (T + 0.05, 2.62, HW)], 0.014, IRON, 5)
            P.giro([(0, 2.42, -1.2), (0.2, 2.42, -1.2), (0.24, 2.5, -1.2)], 0.055, TIN, 8)
            P.giro([(T + 0.04, 2.3, -HW), (T + 0.04, 2.3, -0.9), (T + 0.04, 2.24, -0.8)], 0.02, (0.68, 0.54, 0.2), 6)
        elif v == 'tenda':
            # la tendina da fuori: un lenzuolo su un filo, e la cassetta della posta
            D.telo(lambda a, b: (T + 0.05 + 0.012 * math.sin(a * 22), WY0 + 0.05 + b * 0.8, -WZ + 0.05 + a * 0.62), 9, 2, (0.62, 0.52, 0.4), doppio=True)
            P.asse(T, T + 0.09, 1.2, 1.5, -1.5, -1.2, (0.24, 0.34, 0.5), smusso=0.008)
            P.asse(T + 0.09, T + 0.097, 1.41, 1.435, -1.45, -1.25, (0.1, 0.1, 0.1))
            mattoni(D, T + 0.006, 2.4, 1.0, 0.7, 0.3)
        elif v == 'cartone':
            D.asse(T + 0.03, T + 0.055, WY0 + 0.03, WY1 - 0.04, -WZ + 0.04, 0.09, CARD, n=(1, 3, 2))
            D.nastro('x+', (T + 0.062, WY1 - 0.15, -WZ), (T + 0.062, WY0 + 0.4, 0.1), 0.06, (0.52, 0.42, 0.26))
            for y in (1.1, 1.75):
                D.asse(T + 0.055, T + 0.08, y, y + 0.13, -WZ - 0.1, WZ + 0.08, WOOD, gira=(0.07 if y < 1.5 else -0.05, 0, 0))
            D.scritta('ТУТ НИКОГО', 0.13, 'x+', (T + 0.012, 0.52, 0.5), (0.16, 0.15, 0.15), storta=0.12)
        # la crepa che sale dal davanzale
        z = 0.7 * (1 if i % 2 else -1)
        for k in range(5):
            y = 2.2 + k * 0.11
            D.nastro('x+', (T + 0.007, y, z), (T + 0.007, y + 0.11, z + (0.05 if k % 2 else -0.03) * (1 if i % 2 else -1)), 0.012, (0.27, 0.24, 0.2))
        D.fai('dettagli', r, col, 0.5)
        P.fai('facciata', r, col, 0.5)


def portale():
    for v, r, col in radici('ballatoio-portale', ('',)):
        P = Pezzo(5300, 0.75)
        for s in (-1, 1):
            P.asse(-0.12, 0.07, 0, 0.5, *sorted((s * 1.4, s * 1.8)), STONE, n=(1, 1, 1), smusso=0.012)
            P.asse(-0.12, 0.05, 0.5, FH - 0.3, *sorted((s * 1.4, s * 1.8)), LIME, n=(1, 5, 2), smusso=0.01, spigolo=CONC)
            for k in range(4):  # il bugnato a fasce
                P.asse(0.05, 0.065, 0.62 + k * 0.42, 0.92 + k * 0.42, *sorted((s * 1.45, s * 1.75)), CONC_L)
            P.asse(-0.12, 0.1, FH - 0.36, FH - 0.28, *sorted((s * 1.37, s * 1.8)), CONC, smusso=0.008)
        P.asse(-0.12, 0.06, FH - 0.3, FH, -1.8, 1.8, LIME, n=(1, 1, 8))
        # la lampada nella gabbia, sulla spalla
        P.asse(0.05, 0.08, 1.98, 2.14, 1.54, 1.66, IRON)
        P.giro([(0.08, 2.1, 1.6), (0.2, 2.12, 1.6)], 0.014, IRON, 5)
        P.cerchio((0.2, 2.03, 1.6), 0.062, 0.006, IRON, 'y', 3, 10)
        P.tornio(0.2, 1.6, [(0.11, 2.1), (0.04, 2.16)], TIN, 10)
        P.fai('portale', r, col, 0.5)
        L = Pezzo(5301, 0, terra=False)
        L.palla(0.2, 2.04, 1.6, 0.042, 0.055, 0.042, (1.0, 0.8, 0.45), 8, 6, lercio=0)
        L.fai('luce_lampada', r, col, 0.8)


def lamiera(P, x0, x1, y0, y1, z0, z1, passo=0.3):
    """falda di lamiera a listelli: da (x0, y0) al muro giù a (x1, y1)"""
    n = max(1, round((z1 - z0) / passo))
    for k in range(n):
        a, b = z0 + (z1 - z0) * k / n, z0 + (z1 - z0) * (k + 1) / n
        c = misto(TIN, RUST, P.r.choice((0.1, 0.2, 0.35, 0.65)))
        j = P.r.uniform(-0.006, 0.006)
        P.facce([(x0, y0 + j, a), (x1, y1 + j, a), (x1, y1 + j, b), (x0, y0 + j, b), (x0, y0 - 0.025, a), (x1, y1 - 0.025, a), (x1, y1 - 0.025, b), (x0, y0 - 0.025, b)],
                [(0, 3, 2, 1), (4, 5, 6, 7), (1, 2, 6, 5), (0, 1, 5, 4), (3, 7, 6, 2)], c)
        P.giro([(x0, y0 + 0.012, a), (x1, y1 + 0.012, a)], 0.014, tono(c, 0.8), 4)


def tettoia():
    for v, r, col in radici('ballatoio-tettoia', ('',)):
        P = Pezzo(5310, 0.7, terra=False)
        lamiera(P, 0.0, DEP + 0.3, 0.0, -0.34, -HW, HW)
        for z in (-1.35, 0, 1.35):  # le travi di legno
            P.giro([(0.0, -0.09, z), (DEP + 0.2, -0.41, z)], 0.04, WOOD, 4)
        P.asse(DEP - 0.13, DEP - 0.01, -0.5, -0.38, -HW, HW, WOOD, n=(1, 1, 3))
        P.giro([(DEP + 0.34, -0.36, -HW), (DEP + 0.34, -0.37, HW)], 0.045, TIN, 6)  # la gronda
        P.fai('tettoia', r, col, 0.4)


# ---------------------------------------------------------------- la torre della scala
W, LANE, NST, RUN = 2.7, 1.3, 8, 2.7
MID = FH / 2
BACK = -4.0
RISE = MID / NST


def rampa(nome, x0, x1, y0, z0, z1, alto, spesso, r, col):
    """urto inclinato: la faccia di sopra va da (z0, y0) a (z1, y0 + 1,4), più `alto`"""
    L = math.hypot(z1 - z0, MID)
    a = math.atan2(MID, z1 - z0) if z1 > z0 else math.pi - math.atan2(MID, z0 - z1)
    a = math.atan(MID / (z1 - z0))
    ob = fk.collider('col_' + nome, -(x1 - x0) / 2, (x1 - x0) / 2, -L / 2, L / 2, -spesso / 2, spesso / 2, r, col)
    # la normale della rampa è (0, cos a, −sin a): il centro sta mezzo spessore sotto la faccia
    cy = y0 + MID / 2 + alto - math.cos(a) * spesso / 2
    cz = (z0 + z1) / 2 + math.sin(a) * spesso / 2
    ob.location = ((x0 + x1) / 2, -cz, cy)
    ob.rotation_euler = (-a, 0, 0)


def scalini(P, x0, x1, y0, z0, z1):
    d = (z1 - z0) / NST
    for j in range(NST):
        # mezzo scalino più bassi: chi cammina sulla rampa liscia ci sta coi piedi sopra, non dentro
        top = y0 + RISE * (j + 0.5)
        a, b = sorted((z0 + d * j, z0 + d * (j + 1)))
        c = CONC if j % 2 else tono(CONC, 0.95)
        P.asse(x0, x1, top - 0.24, top, a, b, lambda p, c=c: misto(c, CONC_L, max(0, 1 - abs(p.x - (x0 + x1) / 2) / 0.4) * 0.5), n=(4, 1, 1))
        e = z0 + d * j
        P.asse(x0 + 0.02, x1 - 0.02, top - 0.035, top + 0.006, e - 0.012, e + 0.012, IRON if j % 3 else CONC_D)
    # le due travi ai fianchi, che seguono la rampa
    for x in (x0 - 0.02, x1 - 0.06):
        v = [(x + k, y0 + dy + f * MID, z0 + (z1 - z0) * f) for k in (0, 0.08) for f in (0, 1) for dy in (-0.26, 0.09)]
        P.facce(v, [(0, 1, 3, 2), (4, 6, 7, 5), (1, 5, 7, 3), (0, 2, 6, 4), (0, 4, 5, 1), (2, 3, 7, 6)], CONC_D)


def traforo(P, x0, x1, y0, y1, z):
    """il muretto di blocchi traforati di cemento, a croce"""
    n, m = round((x1 - x0) / 0.3), round((y1 - y0) / 0.3)
    w, h = (x1 - x0) / n, (y1 - y0) / m
    for i in range(n + 1):
        P.asse(x0 + i * w - 0.022, x0 + i * w + 0.022, y0, y1, z - 0.05, z + 0.05, CONC_L)
    for j in range(m + 1):
        P.asse(x0, x1, y0 + j * h - 0.022, y0 + j * h + 0.022, z - 0.05, z + 0.05, CONC_L)
    for i in range(n):
        for j in range(m):
            if P.r.random() < 0.08:
                continue  # sfondato
            cx, cy = x0 + (i + 0.5) * w, y0 + (j + 0.5) * h
            for s in (-1, 1):
                P.asse(cx - w * 0.6, cx + w * 0.6, cy - 0.018, cy + 0.018, z - 0.035, z + 0.035, CONC, gira=(0, 0, s * math.atan2(h, w)))


def scala_esterna():
    for i, (v, r, col) in enumerate(radici('scala-esterna', ('terra', 'piano', 'cima'))):
        P = Pezzo(5400 + i, 0.85, terra=v == 'terra')
        up = v != 'cima'
        b0 = W - LANE  # la corsia di fuori
        if v != 'terra':
            # il pianerottolo del piano, davanti: lo stesso bordo del ballatoio
            P.asse(0, W, -0.16, 0, 0, DEP - 0.02, lambda p: CONC if p.y > -0.01 else CONC_D, n=(6, 1, 3))
            P.asse(0, W + 0.03, -0.3, 0.05, DEP - 0.16, DEP + 0.03, CONC, n=(4, 1, 1))
            P.asse(W - 0.16, W + 0.03, -0.3, 0.05, 0, DEP, CONC, n=(1, 1, 3))
            P.asse(0, W, -0.3, -0.02, -0.1, 0.06, CONC_D)
            ringhiera(P, (0, 0.05, DEP - 0.05), (W - 0.05, 0.05, DEP - 0.05))
            ringhiera(P, (W - 0.05, 0.05, DEP - 0.05), (W - 0.05, 0.05, 0.0))
            urto('pianerottolo', 0, W, -0.25, 0, 0, DEP + 0.02, r, col)
            urto('ringhiera_davanti', 0, W, 0, 1.08, DEP - 0.09, DEP, r, col)
            urto('ringhiera_fianco', W - 0.09, W, 0, 1.08, 0, DEP, r, col)
        else:
            P.asse(-0.05, W + 0.15, -0.1, 0.03, -0.1, DEP + 0.5, CONC, n=(4, 1, 3))
            P.macchia('y+', (1.0, 0.037, 0.9), 0.4, 0.25, (0.4, 0.38, 0.33))
        if up:
            scalini(P, b0, W, 0, 0, -RUN)
            scalini(P, 0, LANE, MID, -RUN, 0)
            P.asse(0, W, MID - 0.18, MID, BACK, -RUN, lambda p: CONC if p.y > MID - 0.01 else CONC_D, n=(5, 1, 3))
            P.asse(0, W + 0.03, MID - 0.3, MID + 0.05, BACK - 0.03, BACK + 0.12, CONC, n=(4, 1, 1))
            traforo(P, 0.06, W - 0.06, MID + 0.07, MID + 1.0, BACK + 0.06)
            P.asse(0, W + 0.02, MID + 1.0, MID + 1.08, BACK - 0.02, BACK + 0.14, CONC, smusso=0.01)
            # ringhiere: fuori, in mezzo alle due rampe, sul fianco del pianerottolo di mezzo
            ringhiera(P, (W - 0.04, 0.06, 0), (W - 0.04, MID + 0.06, -RUN), h=0.98)
            ringhiera(P, (W - 0.04, MID + 0.05, -RUN), (W - 0.04, MID + 0.05, BACK + 0.1))
            ringhiera(P, (LANE - 0.01, MID + 0.06, -RUN), (LANE - 0.01, FH + 0.06, 0), h=0.98)
            ringhiera(P, (b0 + 0.02, 0.06, 0), (b0 + 0.02, MID + 0.06, -RUN), h=0.98, passo=0.3)
            rampa('rampa1', b0 - 0.05, W, 0, 0, -RUN, 0, 0.16, r, col)
            rampa('rampa2', 0, LANE + 0.05, MID, -RUN, 0, 0, 0.16, r, col)
            rampa('ringhiera1', W - 0.09, W, 0, 0, -RUN, 1.05, 1.0, r, col)
            rampa('ringhiera2', LANE + 0.0, LANE + 0.05, MID, -RUN, 0, 1.05, 1.0, r, col)
            rampa('ringhiera3', b0 - 0.05, b0, 0, 0, -RUN, 1.05, 1.0, r, col)
            urto('mezzo', 0, W, MID - 0.2, MID, BACK, -RUN, r, col)
            urto('traforo', 0, W, MID, MID + 1.08, BACK, BACK + 0.12, r, col)
            urto('fianco', W - 0.09, W, MID, MID + 1.08, BACK, -RUN, r, col)
        else:
            # in cima la rampa non c'è più: la ringhiera chiude la corsia di fuori, e sopra la tettoia
            ringhiera(P, (LANE + 0.05, 0.05, 0.04), (W - 0.05, 0.05, 0.04))
            urto('chiusa', LANE, W, 0, 1.08, 0, 0.09, r, col)
        # i pilastri di fuori, e i due dietro
        top = FH if up else 2.45
        for z in (DEP - 0.07, BACK + 0.07) if up else (DEP - 0.07,):
            lo = 0.0 if v == 'terra' else (0.05 if z > 0 else -FH + MID)
            for x in (W + 0.02,) if z > 0 else (W + 0.02, 0.1):
                P.asse(x - 0.11, x + 0.11, lo if z > 0 else (0.0 if v == 'terra' else -MID), top - (0.28 if z > 0 else MID + 0.2), z - 0.11, z + 0.11, LIME if v != 'terra' else CONC, n=(1, 4, 1), smusso=0.012, spigolo=CONC)
        if not up:
            for x, z in ((W - 0.1, BACK + 0.1), (0.1, BACK + 0.1)):  # reggono la tettoia, dal traforo in su
                P.tubo((x, -MID + 1.05, z), (x, 2.5, z), 0.045, GREEN_D, 6)
            for k in range(9):  # falde di lamiera: spiovono verso fuori
                z0 = BACK - 0.2 + k * (DEP + 0.5 - BACK) / 9
                z1 = z0 + (DEP + 0.5 - BACK) / 9
                lamiera(P, 0.0, W + 0.35, 2.78, 2.42, z0, z1, 0.7)
            for z in (BACK + 0.1, -1.3, DEP - 0.07):
                P.giro([(0, 2.7, z), (W + 0.25, 2.38, z)], 0.045, WOOD, 4)
        if v == 'terra':
            # sotto la rampa di dentro il ripostiglio del portinaio: mattoni, porta di lamiera col lucchetto
            P.asse(0, LANE + 0.02, 0, 2.45, -0.12, -0.02, BRICK_D, n=(4, 8, 1), lercio=1.0)
            for row in range(12):
                k = 0.0 if row % 2 else -0.13
                while k < LANE:
                    a, b = max(0, k), min(LANE, k + 0.25)
                    if b - a > 0.05:
                        P.asse(a + 0.006, b - 0.006, 0.05 + row * 0.2, 0.05 + row * 0.2 + 0.185, -0.03, -0.004, tono(BRICK, P.r.uniform(0.75, 1.1)))
                    k += 0.26
            P.asse(0.22, 1.02, 0.03, 1.9, -0.01, 0.03, (0.3, 0.36, 0.36), n=(3, 5, 1), smusso=0.008, spigolo=RUST)
            P.asse(0.22, 1.02, 0.9, 0.97, 0.03, 0.045, IRON)
            P.asse(0.92, 1.0, 0.84, 0.94, 0.045, 0.075, (0.5, 0.42, 0.2))
            P.scritta('НЕ СОРИТЬ', 0.1, 'z+', (0.62, 1.45, 0.04), WHITE, storta=0.05, largo=0.7)
            P.asse(LANE - 0.06, LANE + 0.04, 0, 1.3, BACK, -0.1, BRICK_D, n=(1, 5, 12), lercio=1.0)
            P.asse(0, W, 0, MID - 0.2, BACK, BACK + 0.12, BRICK_D, n=(8, 5, 1), lercio=1.0)
            urto('ripostiglio', 0, LANE + 0.02, 0, 1.25, BACK, -0.02, r, col)
            urto('ripostiglio_muro', 0, LANE + 0.02, 0, 2.5, -0.12, 0.0, r, col)
            urto('dietro', LANE, W, 0, MID - 0.2, BACK, BACK + 0.12, r, col)
        # la lampada sulla testata, in mezzo al pianerottolo
        P.asse(0, 0.04, 2.0, 2.16, 0.62, 0.78, IRON)
        P.giro([(0.04, 2.12, 0.7), (0.2, 2.14, 0.7)], 0.014, IRON, 5)
        P.tornio(0.2, 0.7, [(0.12, 2.11), (0.04, 2.18)], TIN, 10)
        P.fai('torre', r, col, 0.5)
        L = Pezzo(5410, 0, terra=False)
        L.palla(0.2, 2.05, 0.7, 0.045, 0.055, 0.045, (1.0, 0.8, 0.45), 8, 6, lercio=0)
        L.fai('luce_lampada', r, col, 0.8)


ASSETS = {
    'ballatoio': ballatoio,
    'ballatoio-testa': testa,
    'ballatoio-pilastro': pilastro,
    'ballatoio-facciata': facciata,
    'ballatoio-portale': portale,
    'ballatoio-tettoia': tettoia,
    'scala-esterna': scala_esterna,
}
