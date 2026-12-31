# Il guscio del negozio «Видишь туфли — видишь деньги» sul viale: fuori, dentro, aperto (di giorno), chiuso (di notte) e
# guasto (il neon che sfarfalla, da solo: lo accende e lo spegne city.ts). Rifatto povero il 24 dicembre su ordine di
# Phil: è l'alimentari sovietico di prima, riaperto nel 1996 con quattro soldi. Sotto l'intonaco c'è la vecchia tinta, e
# sopra la vetrina si legge ancora l'ombra di ПРОДУКТЫ.
# Coordinate del gioco: origine al centro della pianta (CLOTHES_SHOP in shared), facciata verso −z, chi entra ha il
# bancone a sinistra (+x). Le misure stanno anche in client/src/world/city/clothesShop.ts: se cambiano, in tutti e due.
#   blender -b --factory-startup --python blender/casa/rifai.py -- negozio_vestiti
import math, random
from mathutils import Matrix, Vector
import povero as T
import moda as M
from povero import (Pezzo, fk, scala, misto, giro_xyz, urto, scatola_cartone, borsone, mattone, FERRO, FERRO_S, RUGGINE, RUGGINE_C, LEGNO,
                    LEGNO_S, LEGNO_C, GRIGIO, NERO, CARTONE, CARTA, SCOTCH, TELA, MUFFA)
from moda import cartello, capo, PENNARELLO, ROSSO, ZINCO

W, D = 16.0, 10.0
HW, HD = W / 2, D / 2
H, SP, FL, RECESS = 3.6, 0.25, 0.25, 1.2
FZ = -HD + RECESS
DOOR_W, DOOR_H = 1.6, 2.4
WINS, WIN_W, SILL, WIN_H = (-4.4, 4.4), 4.4, FL + 0.5, 2.2
IN = HW - SP         # filo dei muri di dentro
BACK = HD - SP
FRONT = FZ + SP
LISCIO = 0.05        # quanto sporge l'intonaco di dentro

TINTA = (0.76, 0.67, 0.5)      # l'ultima mano, già sporca
VECCHIA = (0.33, 0.43, 0.43)    # il turchese dell'alimentari
RAPPEZZO = (0.55, 0.55, 0.47)   # la vernice che avanzava
GREZZO = (0.5, 0.47, 0.41)
MATTONE = (0.45, 0.28, 0.2)
CEMENTO = (0.5, 0.49, 0.45)
CATRAME = (0.19, 0.18, 0.18)
CALCE = (0.72, 0.69, 0.59)
OLIO = (0.3, 0.42, 0.37)        # la fascia a olio di tutti gli uffici sovietici
NEON = (0.95, 0.97, 0.88)


def muro_sporco(c, piede=FL, colmo=H):
    """umido che sale dal piede, nero che cola dal tetto"""
    def f(p):
        q = misto(c, (0.27, 0.26, 0.2), max(0, 0.75 - (p.y - piede) / 0.9) * 0.75)
        return misto(q, (0.24, 0.23, 0.2), max(0, 0.6 - (colmo - p.y) / 0.8) * 0.6)
    return f


def scrostata(F, piano, x, y, z, ru, rv, mattoni=False, passo=0.007, sopra=TINTA, sotto=VECCHIA):
    """intonaco caduto: il bordo chiaro, la vecchia tinta, il grezzo, e in mezzo i mattoni"""
    w = Vector(T.PIANI[piano][2])
    u = Vector(T.PIANI[piano][0])
    o = Vector((x, y, z))
    F.strati(piano, o, ru, rv, [(1.0, scala(sopra, 1.12)), (0.94, sotto), (0.76, GREZZO)], passo)
    if mattoni:
        h = 0.085
        n = max(2, int(rv * 0.95 / h))
        for i in range(n):
            yy = y - rv * 0.42 + (i + 0.5) * h
            t = 1 - abs(i + 0.5 - n / 2) / (n / 2) * 0.55
            a = -ru * 0.45 * t + (0.1 if i % 2 else 0)
            while a < ru * 0.45 * t:
                F.rett(piano, o + w * passo * 3 + u * (a + 0.1) + Vector((0, yy - y, 0)), 0.19, h - 0.018, scala(MATTONE, F.r.uniform(0.8, 1.2)))
                a += 0.21


def fuori():
    r, col = fk.root('negozio-vestiti-fuori')
    P, F = Pezzo(1, 0.8, terra=False), Pezzo(2, 0.35, terra=False)
    rnd = random.Random(3)
    # ---- gradino di cemento a lastre, una rotta e rattoppata con un bancale ----
    P.asse(-HW, HW, 0, FL - 0.02, FZ - 0.57, FZ + 0.02, scala(CEMENTO, 0.7), n=(8, 1, 1))
    x = -HW
    for i, w in enumerate((2.1, 1.7, 2.3, 1.4, 1.9, 2.0, 1.6, 1.5, 1.5)):
        x1 = min(HW, x + w)
        y = FL - rnd.uniform(0, 0.012)
        P.asse(x + 0.012, x1 - 0.012, FL - 0.06, y, FZ - 0.6 + rnd.uniform(0, 0.03), FZ + 0.02, scala(CEMENTO, rnd.uniform(0.85, 1.12)), smusso=0.02)
        x = x1
    P.asse(-1.5, 1.42, 0, 0.11, FZ - 1.0, FZ - 0.6, scala(CEMENTO, 0.95), smusso=0.025, storta=0.012)
    P.asse(0.6, 1.5, 0.105, 0.125, FZ - 0.98, FZ - 0.62, LEGNO_C, gira=(0, 0.05, 0))
    urto('gradino', -HW, HW, 0, FL, FZ - 0.6, FZ, r, col)
    urto('scalino', -1.5, 1.5, 0, 0.12, FZ - 1.0, FZ - 0.6, r, col)
    # ---- i muri (stessi collisori di sempre) ----
    d0, d1 = -DOOR_W / 2, DOOR_W / 2
    e = [(w - WIN_W / 2, w + WIN_W / 2) for w in WINS]
    walls = [(-HW, HW, 0, H, HD - SP, HD), (-HW, -HW + SP, 0, H, FZ, HD), (HW - SP, HW, 0, H, FZ, HD),
             (-HW, e[0][0], 0, H, FZ, FRONT), (e[0][1], d0, 0, H, FZ, FRONT), (d1, e[1][0], 0, H, FZ, FRONT), (e[1][1], HW, 0, H, FZ, FRONT),
             (d0, d1, FL + DOOR_H, H, FZ, FRONT)]
    for a, b in e:
        walls += [(a, b, 0, SILL, FZ, FRONT), (a, b, SILL + WIN_H, H, FZ, FRONT)]
    g = 0.05
    for i, (x0, x1, y0, y1, z0, z1) in enumerate(walls):
        s = [x0, x1, z0, z1]
        s[(2, 1, 0)[i] if i < 3 else 3] += g if i in (0, 2) else -g  # dietro c'è l'intonaco di dentro
        c = muro_sporco(TINTA if i != 0 else (0.52, 0.47, 0.38), 0.0 if i < 3 else FL)
        n = (8, 4, 1) if i == 0 else (1, 4, 5) if i < 3 else (2, 4 if y1 - y0 > 2 else 1, 1)
        P.asse(s[0], s[1], y0, y1, s[2], s[3], c, n=n)
        urto(f'muro{i}', x0, x1, y0, y1, z0, z1, r, col)
    # ---- tetto: la soletta che si sbriciola, i teli catramati coi mattoni sopra ----
    P.asse(-HW - 0.14, HW + 0.12, H, H + 0.13, FZ - 0.16, HD + 0.14, lambda p: misto(CEMENTO, (0.25, 0.24, 0.2), 0.5 + 0.5 * math.sin(p.x * 3.1 + p.z)), n=(14, 1, 6))
    z = FZ - 0.18
    for i in range(6):
        P.asse(-HW - 0.16 + rnd.uniform(0, 0.1), HW + 0.12 + rnd.uniform(-0.1, 0.05), H + 0.13, H + 0.15 + (i % 2) * 0.012, z, z + 1.62, scala(CATRAME, rnd.uniform(0.8, 1.5)), n=(6, 1, 1))
        z += 1.5
    for a, w in ((-6.4, 1.1), (-0.9, 0.8), (3.1, 1.4), (6.9, 0.6)):  # il telo che pende davanti
        P.telo(lambda u, v, a=a, w=w: Vector((a + w * (0.5 - u), H + 0.155 - v * (0.24 + 0.09 * math.sin(u * 7 + a)), FZ - 0.17 - 0.03 * v)), 4, 1, scala(CATRAME, 1.2), doppio=True)
    for x, z in ((-6.9, -3.5), (-5.8, -3.4), (-1.0, -3.55), (3.4, -3.5), (6.6, -3.45), (-4, 0.6), (1.5, 2.6), (5.5, 1.0), (-6.5, 3.9)):
        mattone(P, x, H + 0.16, z, rnd.uniform(0, 3))
    P.asse(1.2, 3.6, H + 0.16, H + 0.18, 0.2, 2.2, (0.36, 0.34, 0.31), gira=(0, 0.2, 0))  # una lamiera sulla perdita
    urto('tetto', -HW, HW, H, H + 0.15, FZ, HD, r, col)
    # ---- il telaio di ferro dell'insegna, coi tiranti di fil di ferro ----
    rug = lambda p: misto(FERRO, RUGGINE, 0.5 + 0.5 * math.sin(p.x * 4 + p.y * 7))
    for x in (-3.6, -1.2, 1.25, 3.55):
        P.asse(x - 0.03, x + 0.03, H - 0.35, H + 1.42 + rnd.uniform(-0.05, 0.05), FZ - 0.2, FZ - 0.14, rug, n=(1, 3, 1))
        P.tubo((x, H + 1.2, FZ - 0.14), (x + 0.1, H + 0.14, FZ + 1.3), 0.022, rug, 4)
        mattone(P, x + 0.1, H + 0.15, FZ + 1.4, 1.2)
    for y in (H + 0.2, H + 1.15):
        P.asse(-4.1, 4.1, y, y + 0.05, FZ - 0.17, FZ - 0.13, rug, n=(6, 1, 1))
    for s in (-1, 1):
        P.filo((s * 4.1, H + 1.2, FZ - 0.15), (s * 7.2, H + 0.16, FZ + 0.6), 0.01, FERRO_S, 0.05)
    # ---- facciata: rappezzi, scrostature, l'ombra delle lettere di prima ----
    f = FZ - 0.006
    F.rett('z-', (-1.45, 1.55, f), 1.15, 1.7, muro_sporco(RAPPEZZO), n=(1, 2))
    F.rett('z-', (7.35, 2.2, f), 1.1, 1.25, muro_sporco(RAPPEZZO), n=(1, 2))
    F.rett('z-', (-6.95, 1.2, f), 0.55, 0.9, scala(RAPPEZZO, 0.85), gira=0.05)
    scrostata(F, 'z-', 1.5, 1.35, f - 0.006, 0.52, 0.75, True)
    scrostata(F, 'z-', -7.35, 2.6, f - 0.006, 0.45, 0.7, True)
    scrostata(F, 'z-', 7.4, 0.95, f - 0.006, 0.5, 0.5, True)
    scrostata(F, 'z-', -1.7, 2.75, f - 0.012, 0.3, 0.35)
    scrostata(F, 'z-', -4.9, 0.52, f - 0.006, 1.2, 0.17)
    scrostata(F, 'z-', 3.6, 0.5, f - 0.006, 0.8, 0.16)
    scrostata(F, 'z-', 5.6, 3.3, f - 0.006, 0.75, 0.2)
    # ПРОДУКТЫ: dove stavano le lettere la tinta è rimasta quella vecchia; due sono ancora su, arrugginite
    c = F.scritta('ПРОДУКТЫ', 0.42, 'z-', (-4.45, 3.27, f - 0.004), scala(VECCHIA, 0.85), storta=0.0, tremolio=0.0)
    P.scritta('П', 0.42, 'z-', (c[0].x, 3.27, FZ - 0.05), RUGGINE, storta=0.0, tremolio=0, spess=0.045)
    P.scritta('Т', 0.42, 'z-', (c[6].x, 3.18, FZ - 0.05), RUGGINE_C, storta=0.45, tremolio=0, spess=0.045)
    for x, l, w in ((-6.6, 0.5, 0.1), (-2.2, 0.7, 0.12), (2.2, 0.55, 0.12), (6.6, 0.8, 0.14), (3.55, 0.45, 0.06), (1.25, 0.6, 0.06), (-7.6, 1.6, 0.2)):
        F.colata('z-', (x, H - 0.02 if abs(x) in (7.6, 3.55, 1.25) else SILL, f - 0.03), w, l if abs(x) in (7.6, 3.55, 1.25) else 0.42, RUGGINE if abs(x) < 7 else (0.27, 0.26, 0.21))
    # ---- la porta: stipiti di ferro, la tettoia di ondulato legata col filo, una lampadina nuda ----
    for s in (-1, 1):
        a, b = sorted((s * DOOR_W / 2, s * (DOOR_W / 2 + 0.1)))
        P.asse(a, b, FL, FL + DOOR_H + 0.1, FZ - 0.03, FRONT + 0.02, (0.33, 0.25, 0.19), n=(1, 4, 1))
    P.asse(d0 - 0.1, d1 + 0.1, FL + DOOR_H, FL + DOOR_H + 0.1, FZ - 0.03, FRONT + 0.02, (0.33, 0.25, 0.19), n=(3, 1, 1))
    m = giro_xyz((0.0, 0, 0.045), (0, 2.95, FZ))

    def ondulato(u, v):
        x = -1.35 + 2.75 * v
        return m @ Vector((x, 2.98 - 0.14 * u + 0.028 * (1 if round(v * 22) % 2 else -1) - (0.09 * u if v > 0.85 else 0), FZ - 0.02 - 1.0 * u))
    P.telo(ondulato, 2, 22, lambda u, v: misto((0.42, 0.44, 0.42), RUGGINE, 0.35 + 0.65 * math.sin(v * 9 + u * 2) ** 2), doppio=True)
    for x in (-1.15, 1.2):
        P.tubo((x, 2.45, FZ), (x + 0.02, 2.84, FZ - 0.9), 0.02, RUGGINE, 4)
        P.filo((x, 3.5, FZ - 0.02), (x, 2.86, FZ - 0.95), 0.008, FERRO_S, 0.0, 1)
    P.giro([(-0.95, 3.4, FZ - 0.02), (-0.98, 2.95, FZ - 0.03), (-0.98, 2.6, FZ - 0.03), (-0.98, 2.55, FZ - 0.16), (-0.98, 2.47, FZ - 0.17)], 0.008, NERO, 3)
    P.rett('y+', (0.05, FL + 0.012, FZ - 0.32), 0.42, 0.95, CARTONE, gira=0.06)  # lo zerbino è un cartone
    P.asse(-1.32, -0.97, 1.3, 1.78, FZ - 0.016, FZ - 0.006, CARTONE, gira=(0, 0, 0.05))
    for i, t in enumerate(('ОТКРЫТО', '9-21', 'ОБЕД 13-14')):
        F.scritta(t, 0.075 if i != 1 else 0.1, 'z-', (-1.145, 1.68 - i * 0.14, FZ - 0.026), PENNARELLO, largo=0.3)
    # ---- ai lati della porta: una latta d'olio col geranio secco, il bidone del latte per la cenere ----
    z = FZ - 0.33
    P.asse(-1.66, -1.34, FL, FL + 0.26, z - 0.16, z + 0.16, LEGNO_C, storta=0.015)
    P.tornio(-1.5, z, [(0.13, FL + 0.26, (0.62, 0.5, 0.2)), (0.135, FL + 0.36, (0.62, 0.5, 0.2)), (0.135, FL + 0.44, (0.45, 0.16, 0.12)), (0.13, FL + 0.54, (0.45, 0.16, 0.12)), (0.02, FL + 0.52, (0.16, 0.12, 0.09))], seg=8)
    for i in range(6):
        a = i * 1.05
        t = Vector((-1.5 + 0.17 * math.cos(a), FL + 0.72 + 0.09 * (i % 3), z + 0.15 * math.sin(a)))
        P.tubo((-1.5, FL + 0.5, z), t, 0.012, (0.3, 0.23, 0.13), 3)
        P.palla(*t, 0.05, 0.022, 0.05, (0.37, 0.33, 0.17) if i % 3 else (0.3, 0.36, 0.17), 5, 3)
    P.tornio(1.5, z, [(0.16, FL, ZINCO), (0.17, FL + 0.05, RUGGINE), (0.165, FL + 0.42, ZINCO), (0.1, FL + 0.55, ZINCO), (0.1, FL + 0.62, ZINCO), (0.12, FL + 0.66, RUGGINE), (0.09, FL + 0.62, NERO)], ZINCO, 9)
    for s in (-1, 1):
        urto(f'vaso{s}', s * 1.5 - 0.18, s * 1.5 + 0.18, FL, FL + 0.8, z - 0.18, z + 0.18, r, col)
    # ---- il cavalletto: due ante di mobile legate, scritte a mano ----
    cz = FZ - 1.6
    for s in (-1, 1):
        P.asse(2.32, 2.88, 0.0, 0.97, cz + s * 0.16 - 0.012, cz + s * 0.16 + 0.012, (0.5, 0.36, 0.24) if s < 0 else (0.42, 0.44, 0.36), gira=(s * -0.3, 0, 0), n=(1, 3, 1))
    P.filo((2.36, 0.25, cz - 0.2), (2.36, 0.25, cz + 0.2), 0.008, FERRO_S, 0.03, 3)
    lean = giro_xyz((0.3, 0, 0), (2.6, 0.485, cz - 0.16))
    q = Pezzo(4, 0.2)
    for t, y, a, c in (('ЕСТЬ', 0.8, 0.12, (0.85, 0.8, 0.66)), ('ТУФЛИ', 0.6, 0.15, (0.85, 0.8, 0.66)), ('-50%', 0.33, 0.2, (0.75, 0.2, 0.14))):
        q.scritta(t, a, 'z-', (2.6, y, cz - 0.18), c, largo=0.48, storta=0.08)
    for v in q.bm.verts:
        v.co = lean @ v.co
    q.fai('piatto_cavalletto', r, col, 0)
    urto('cavalletto', 2.3, 2.9, 0, 0.95, FZ - 1.85, FZ - 1.35, r, col)
    # ---- fianco ovest: ХЛЕБ dipinto trent'anni fa che se ne va, il pluviale monco ----
    b = -HW - 0.006
    F.rett('x-', (b, 1.95, 0.4), 4.6, 1.7, muro_sporco((0.36, 0.46, 0.46)), n=(4, 2))
    F.scritta('ХЛЕБ', 1.05, 'x-', (b - 0.007, 1.98, 0.4), (0.74, 0.66, 0.44), storta=0.0, tremolio=0.0, largo=3.7)
    for zz, y, a, c in ((-1.4, 1.5, 0.5, 0.35), (0.7, 2.5, 0.5, 0.25), (2.75, 2.1, 0.3, 0.55), (-0.4, 1.2, 0.5, 0.18)):
        F.macchia('x-', (b - 0.014, y, zz), a, c, scala(TINTA, 0.92), 9, 0.4)
    scrostata(F, 'x-', b - 0.012, 0.95, 3.7, 0.8, 0.7, True)
    scrostata(F, 'x-', b - 0.006, 0.7, -2.9, 0.55, 0.5, True)
    P.giro([(-HW - 0.1, H + 0.02, 4.6), (-HW - 0.09, 2.2, 4.62), (-HW - 0.09, 1.25, 4.55)], 0.05, rug, 6)
    for y in (1.6, 2.9):
        P.asse(-HW - 0.16, -HW, y, y + 0.03, 4.53, 4.67, RUGGINE)
    F.colata('x-', (b - 0.02, 1.3, 4.55), 0.5, 1.2, (0.2, 0.24, 0.16))
    # ---- fianco est: la finestra murata, il contatore, il tubo della stufa che esce dal muro ----
    b = HW + 0.006
    F.rett('x+', (b, 2.0, 2.2), 1.4, 1.3, GREZZO)
    for i in range(8):
        for j in range(6):
            zz = 1.6 + j * 0.235 + (0.1 if i % 2 else 0)
            if zz < 2.85 and rnd.random() > 0.08:
                F.rett('x+', (b + 0.007, 1.45 + i * 0.155, zz), 0.21, 0.125, scala((0.56, 0.54, 0.48), rnd.uniform(0.8, 1.1)))
    P.asse(HW, HW + 0.1, 1.27, 1.34, 1.42, 2.98, CEMENTO, storta=0.01)
    P.giro([(HW - 0.1, 2.75, -1.7), (HW + 0.2, 2.75, -1.7), (HW + 0.27, 2.85, -1.7), (HW + 0.28, 4.7, -1.68)], 0.065, lambda p: misto((0.33, 0.33, 0.32), RUGGINE, 0.5 + 0.5 * math.sin(p.y * 5)), 7)
    P.tornio(HW + 0.28, -1.68, [(0.13, 4.72), (0.02, 4.86)], RUGGINE, 7)
    P.filo((HW, 3.3, -1.66), (HW + 0.3, 3.3, -1.7), 0.01, FERRO_S, 0, 1)
    F.macchia('x+', (b, 2.95, -1.7), 0.35, 0.5, (0.17, 0.16, 0.14), 9)
    P.asse(HW, HW + 0.14, 1.3, 1.85, -2.7, -2.25, (0.42, 0.46, 0.44), storta=0.012)
    F.scritta('НЕ ВЛЕЗАЙ', 0.07, 'x+', (HW + 0.15, 1.6, -2.48), ROSSO, largo=0.36)
    P.giro([(HW + 0.06, 1.85, -2.48), (HW + 0.05, 3.0, -2.45), (HW + 0.05, 3.55, -2.6)], 0.016, NERO, 4)
    scrostata(F, 'x+', b, 1.0, 3.95, 0.8, 0.8, True)
    scrostata(F, 'x+', b, 0.6, -0.4, 0.9, 0.42)
    # ---- retro: la porta di servizio di lamiera, una finestra coi bancali, i cartoni bagnati ----
    z = HD
    P.asse(5.35, 6.45, 0.05, 2.2, z + 0.0, z + 0.06, lambda p: misto((0.28, 0.35, 0.33), RUGGINE, max(0, 0.9 - p.y) + 0.25), n=(2, 4, 1))
    for y in (0.35, 1.2, 1.95):
        P.asse(5.4, 6.4, y, y + 0.05, z + 0.06, z + 0.085, RUGGINE)
    P.asse(5.5, 5.58, 1.0, 1.16, z + 0.08, z + 0.12, ZINCO)
    F.scritta('СЛУЖЕБНЫЙ', 0.11, 'z+', (5.9, 1.65, z + 0.075), (0.72, 0.68, 0.56), largo=0.9)
    P.asse(5.2, 6.6, 0, 0.1, z + 0.03, z + 0.8, CEMENTO, smusso=0.02, storta=0.01)
    urto('soglia', 5.2, 6.6, 0, 0.1, z, z + 0.8, r, col)
    for x in (-5.0, -1.0):
        P.asse(x - 0.75, x + 0.75, 1.9, 2.7, z, z + 0.02, (0.13, 0.13, 0.13))
        for i in range(4):
            P.asse(x - 0.8, x + 0.78, 1.92 + i * 0.2, 2.06 + i * 0.2, z + 0.02, z + 0.045, scala(GRIGIO, rnd.uniform(0.75, 1.1)), gira=(0, 0, rnd.uniform(-0.05, 0.05)))
        F.colata('z+', (x, 1.88, z + 0.008), 1.1, 1.3, (0.3, 0.29, 0.23))
    scrostata(F, 'z+', 2.0, 1.2, z + 0.006, 1.0, 0.8, True)
    scrostata(F, 'z+', -6.9, 0.8, z + 0.006, 0.7, 0.6, True)
    for x, y, dz, w, h, t in ((3.9, 0, 0.42, 0.68, 0.46, 0.1), (3.95, 0.45, 0.4, 0.6, 0.36, -0.12), (3.1, 0, 0.38, 0.62, 0.4, -0.2), (4.6, 0, 0.36, 0.5, 0.32, 0.25)):
        scatola_cartone(P, F, x, y, z + dz, w, h, 0.46, t, aperta=y > 0, c=scala(CARTONE, 0.75 if y == 0 else 0.95))
    urto('cartoni', 2.75, 4.9, 0, 0.7, z, z + 0.7, r, col)
    # ---- sul tetto: lo sfiato e l'antenna legata a un manico di scopa ----
    P.post(3.2, 2.0, H + 0.14, H + 0.62, 0.11, RUGGINE, seg=7)
    P.tubo((-3.6, H + 0.14, 3.6), (-3.5, H + 2.0, 3.6), 0.022, LEGNO_C, 4)
    for i in range(4):
        P.tubo((-3.9 + i * 0.05, H + 1.35 + i * 0.17, 3.6), (-3.15 - i * 0.04, H + 1.4 + i * 0.17, 3.6), 0.01, ZINCO, 3)
    P.fai('guscio', r, col)
    F.fai('piatto_dipinto', r, col, 0)


def pareti(P, F):
    """intonaco di dentro: sotto la fascia a olio, sopra la calce con le macchie d'umido"""
    B = 1.62
    f = LISCIO

    def pezzo(piano, a, b, y0, y1, fisso):
        """a, b: lungo il muro (x o z); fisso: dove sta la faccia"""
        for q0, q1, c in ((y0, min(y1, B), OLIO), (max(y0, B), y1, CALCE)):
            if q1 - q0 < 0.02:
                continue
            nu = max(1, round((b - a) / 1.3))
            put = (lambda s, y: Vector((s, y, fisso))) if piano[0] == 'z' else (lambda s, y: Vector((fisso, y, s)))
            # verso dentro: si gira l'ordine secondo il piano
            dritto = piano in ('z+', 'x-')
            fn = (lambda u, v: put(a + (b - a) * u, q0 + (q1 - q0) * v)) if dritto else (lambda u, v: put(b + (a - b) * u, q0 + (q1 - q0) * v))
            sotto = c is OLIO

            def tinta(u, v, c=c, sotto=sotto, seme=a * 3.7 + fisso):
                if sotto:
                    return misto(c, (0.2, 0.22, 0.18), 0.55 * (1 - v) + 0.15 * math.sin(u * 13 + seme))
                return misto(c, (0.42, 0.36, 0.24), max(0, v - 0.45) * (0.7 + 0.5 * math.sin(u * 11 + seme)))
            P.telo(fn, nu, 2, tinta)
    pezzo('x+', FRONT, BACK, FL, 3.54, -IN + f)
    pezzo('x-', FRONT, BACK, FL, 3.54, IN - f)
    pezzo('z-', -IN, IN, FL, 3.54, BACK - f)
    for a, b, y0 in ((-IN, -6.6, FL), (-6.6, -2.2, SILL + WIN_H), (-2.2, -0.8, FL), (-0.8, 0.8, FL + DOOR_H), (0.8, 2.2, FL), (2.2, 6.6, SILL + WIN_H), (6.6, IN, FL)):
        pezzo('z+', a, b, y0, 3.54, FRONT + f - 0.02)


def tenda(P, x0, x1, z0, pieghe, c0, c1, fondo=0.12, filo=6.1):
    """una tenda a quadri appesa al filo; filo: dove comincia, a sinistra (serve per quanto si imbarca)"""
    def fn(u, v):
        x = x0 + (x1 - x0) * u
        return Vector((x, FL + 2.06 - 0.05 * math.sin(math.pi * (x + filo) / 2.4) - v * (1.9 - fondo + 0.05 * math.sin(u * 5)), z0 + (0.02 + 0.03 * v) * math.sin(u * pieghe * math.pi)))
    P.telo(fn, pieghe * 2, 4, lambda u, v: c0 if (int(u * pieghe * 2) // 2 + int(v * 4)) % 2 else c1, doppio=True, quadri=True)
    for i in range(4):
        q = fn(i / 3, 0)
        P.asse(q.x - 0.01, q.x + 0.01, q.y - 0.05, q.y + 0.03, q.z - 0.015, q.z + 0.015, LEGNO_C)


def tenda_camerino():
    """la tenda del camerino che si usa, tirata tutta: l'origine è al palo dove si raccoglie, verso −x. Il gioco la stringe (market/booth.ts)"""
    r, col = fk.root('negozio-vestiti-tenda', x=95)
    P = Pezzo(12, 0.8, terra=False)
    tenda(P, -1.14, 0, 0, 9, (0.36, 0.42, 0.44), (0.52, 0.5, 0.42), filo=2.38)
    P.fai('tenda', r, col)


def dentro():
    r, col = fk.root('negozio-vestiti-dentro', x=19)
    P, F = Pezzo(5, 0.75, terra=False), Pezzo(6, 0.35, terra=False)
    rnd = random.Random(11)
    # ---- pavimento: linoleum a quadri consumato dove si cammina, un pezzo cambiato, uno strappo sulle assi ----
    P.asse(-IN, IN, 0, FL - 0.012, FRONT - 0.3, BACK, LEGNO_S)
    nx, nz = 26, 14
    strada = [((0, -3.6), (0.6, -0.6)), ((0.6, -0.6), (3.6, 1.2)), ((0.6, -0.6), (-3.2, 2.4)), ((-3.2, 2.4), (-4.4, 3.4))]

    def passi(x, z):
        best = 9
        for (ax, az), (bx, bz) in strada:
            t = max(0, min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2)))
            best = min(best, math.hypot(x - ax - (bx - ax) * t, z - az - (bz - az) * t))
        return max(0, 1 - best / 1.15)
    sx, sz = 2 * IN / nx, (BACK - FRONT + 0.25) / nz
    for i in range(nx):
        for j in range(nz):
            x, z = -IN + (i + 0.5) * sx, FRONT - 0.25 + (j + 0.5) * sz
            if x > 3.4 and z > 1.9:
                c = ((0.33, 0.36, 0.34), (0.4, 0.42, 0.37))[(i + j) % 2]
            else:
                c = ((0.33, 0.24, 0.18), (0.41, 0.33, 0.24))[(i + j) % 2]
            if rnd.random() < 0.05:
                c = (0.27, 0.22, 0.18)
            P.rett('y+', (x, FL, z), sz, sx, lambda p, c=c: misto(c, (0.44, 0.41, 0.35), passi(p.x, p.z) * 0.9))
    F.macchia('y+', (1.3, FL + 0.004, -2.2), 0.42, 0.6, (0.2, 0.14, 0.09), 9, 0.3)
    for i in range(4):
        F.rett('y+', (0.92 + i * 0.22, FL + 0.007, -2.2), 0.5 + 0.12 * (i % 2), 0.19, scala(LEGNO, 0.8 + 0.1 * (i % 3)))
    P.telo(lambda u, v: Vector((0.7 + 0.35 * v, FL + 0.01 + 0.16 * math.sin(u * 1.5), -1.85 + 0.3 * u - 0.1 * u * u)), 3, 1, (0.4, 0.27, 0.18), doppio=True)
    F.nastro('y+', (3.4, FL + 0.005, 1.9), (3.4, FL + 0.005, BACK), 0.1, SCOTCH)
    F.nastro('y+', (3.4, FL + 0.006, 1.9), (IN, FL + 0.006, 1.9), 0.09, SCOTCH)
    urto('pavimento', -HW, HW, 0, FL, FZ, HD, r, col)
    pareti(P, F)
    # ---- soffitto: calce, tre perdite col bordo marrone, i tubi a vista fasciati di stracci ----
    P.telo(lambda u, v: Vector((-IN + 2 * IN * u, 3.54, FRONT + (BACK - FRONT) * v)), 10, 6, lambda u, v: misto(CALCE, (0.45, 0.39, 0.28), max(0, math.sin(u * 9 + v * 4) * 0.5)))
    for x, z, a, b in ((-5.2, 1.6, 0.9, 0.7), (2.7, 2.9, 1.1, 0.8), (6.3, -2.2, 0.7, 0.8), (-1.6, -2.4, 0.5, 0.6)):
        F.macchia('y-', (x, 3.534, z), b * 1.08, a * 1.08, (0.42, 0.29, 0.15), 10, 0.2)
        F.macchia('y-', (x, 3.528, z), b * 0.92, a * 0.92, (0.6, 0.53, 0.4), 10, 0.2)
        F.macchia('y-', (x, 3.522, z), b * 0.35, a * 0.35, MUFFA, 8, 0.35)
    tubo = lambda p: misto((0.4, 0.42, 0.38), RUGGINE, 0.5 + 0.5 * math.sin(p.z * 3 + p.x * 2))
    P.giro([(-1.4, 3.3, FRONT + 0.06), (-1.4, 3.28, -1), (-1.4, 3.3, 1.5), (-1.4, 3.27, BACK - 0.06)], 0.045, tubo, 6)
    P.giro([(-1.4, 3.3, 2.4), (1.5, 3.29, 2.42), (4.5, 3.3, 2.4), (7.6, 3.26, 2.42)], 0.035, tubo, 6)
    for z in (-0.4, 2.4):
        P.tubo((-1.4, 3.3, z - 0.14), (-1.4, 3.29, z + 0.16), 0.075, (0.5, 0.45, 0.36), 6)
    P.palla(-1.4, 3.15, 2.36, 0.07, 0.1, 0.06, (0.45, 0.4, 0.32), 6, 4)
    # il secchio sotto la perdita, sul tubo c'è appeso
    P.giro([(7.6, 3.26, 2.95), (7.62, 1.9, 2.95), (7.62, FL, 2.95)], 0.03, tubo, 5)
    # ---- pannelli scrostati ai muri ----
    calce = dict(sopra=CALCE, sotto=(0.5, 0.45, 0.33))
    fw = IN - LISCIO - 0.006
    for z, y, a, b, m in ((-2.6, 1.15, 0.5, 0.55, True), (1.95, 2.75, 0.8, 0.4, False)):
        scrostata(F, 'x+', -fw, y, z, a, b, m, **calce)
    scrostata(F, 'x-', fw, 1.0, 3.7, 0.6, 0.6, True, **calce)
    scrostata(F, 'x-', fw, 2.75, -2.9, 0.5, 0.45, **calce)
    scrostata(F, 'z-', 6.4, 2.1, BACK - LISCIO - 0.006, 0.8, 0.8, True, **calce)
    scrostata(F, 'z-', 1.6, 0.75, BACK - LISCIO - 0.006, 0.7, 0.4, **calce)
    # ---- le mattonelle del banco latte, dietro Franciscu: ne mancano ----
    F.rett('x-', (fw, 1.45, 1.05), 3.6, 1.5, GREZZO)
    for i in range(6):
        for j in range(14):
            if rnd.random() < 0.17 or (i > 3 and j > 10):
                continue
            c = (0.68, 0.68, 0.6) if rnd.random() > 0.12 else (0.36, 0.47, 0.5)
            F.rett('x-', (fw - 0.007, 0.83 + i * 0.25, -0.62 + j * 0.257), 0.24, 0.232, scala(c, rnd.uniform(0.82, 1.06)))
    # ---- le vetrine: bancali coi giornali vecchi, dove stanno i manichini ----
    for n, w in enumerate(WINS):
        a, b = w - 2.13, w + 2.13
        for i in range(4):
            y = FL + 0.02 + i * 0.118
            P.asse(a, b, y, y + 0.1, FRONT + 0.92, FRONT + 0.95, scala((0.5, 0.43, 0.33), rnd.uniform(0.75, 1.1)), n=(3, 1, 1), gira=(0, 0, rnd.uniform(-0.004, 0.004)))
        for i in range(5):
            x = a + 0.05 + i * (4.16 / 4)
            P.asse(x - 0.05, x + 0.05, FL, SILL - 0.03, FRONT + 0.8, FRONT + 0.92, LEGNO_S)
        for i in range(4):
            z = FRONT + 0.02 + i * 0.235
            P.asse(a, b, SILL - 0.03, SILL, z, z + 0.225, scala((0.52, 0.45, 0.34), rnd.uniform(0.8, 1.1)), n=(3, 1, 1))
        P.asse(a, b, FL, SILL - 0.04, FRONT, FRONT + 0.02, LEGNO_S)
        for i in range(7):
            F.rett('y+', (a + 0.35 + i * 0.6, SILL + 0.005 + 0.002 * (i % 3), FRONT + 0.45 + rnd.uniform(-0.12, 0.12)), 0.56, 0.4, scala((0.68, 0.65, 0.55), rnd.uniform(0.85, 1.05)), gira=rnd.uniform(-0.4, 0.4))
        # il lenzuolo a fiori che copre un angolo
        P.telo(lambda u, v, a=a: Vector((a + 2.5 - 1.6 * u, SILL + 0.012 if v < 0.45 else SILL + 0.012 - (v - 0.45) * (0.62 + 0.1 * math.sin(u * 9)), FRONT + 0.2 + min(v, 0.45) * 1.7 + (0.012 + 0.02 * math.sin(u * 20) if v > 0.4 else 0))), 10, 5,
               lambda u, v: ((0.6, 0.56, 0.5), (0.55, 0.4, 0.38))[(int(u * 10) + int(v * 5)) % 2], quadri=True)
        for i in range(3):
            q = Pezzo(60 + n * 3 + i, 0.5)
            q.tinta = ((0.12, 0.09, 0.08), (0.42, 0.2, 0.13), (0.3, 0.3, 0.33))[i]
            for s in (-1, 1):
                M.scarpa(q, P, ('punta', 'tacchi', 'stivale')[(i + n) % 3], w - 0.55 + i * 0.5, SILL + (0.13 if i == 1 else 0.005), FRONT + 0.55 + s * 0.055, -math.pi / 2 + 0.2 * s, 1.0)
            q.fai('scarpe', r, col, 0.9)
        P.asse(w - 0.2, w + 0.12, SILL, SILL + 0.125, FRONT + 0.4, FRONT + 0.72, (0.5, 0.2, 0.15))
        F.rett('z-', (w + 0.42, SILL + 0.13, FRONT + 0.3), 0.42, 0.24, CARTONE, gira=0.04)
        F.scritta(('60 ЛЕЙ', '45 ЛЕЙ')[n], 0.12, 'z-', (w + 0.42, SILL + 0.13, FRONT + 0.293), PENNARELLO, largo=0.36)
    for i, w in enumerate(WINS):
        urto(f'pedana{i}', w - 2.13, w + 2.13, FL, SILL, FRONT, FRONT + 0.95, r, col)
    # ---- la scarpa grande: cartapesta verniciata d'oro che si sfoglia, su due casse della birra ----
    cz = 1.75
    for i, (y, c, t) in enumerate(((FL, (0.24, 0.35, 0.29), 0.05), (FL + 0.3, (0.45, 0.17, 0.12), -0.09))):
        g = giro_xyz((0, t, 0), (0, y, cz))
        for s in (-1, 1):
            P.asse(-0.42, 0.42, y + 0.01, y + 0.28, cz + s * 0.28 - 0.015, cz + s * 0.28 + 0.015, c, at=g)
            P.asse(s * 0.42 - 0.015, s * 0.42 + 0.015, y + 0.01, y + 0.28, cz - 0.28, cz + 0.28, c, at=g)
            P.asse(-0.12, 0.12, y + 0.19, y + 0.24, cz + s * 0.299 - 0.002, cz + s * 0.299 + 0.002, NERO, at=g)
        P.asse(-0.41, 0.41, y + 0.24, y + 0.26, cz - 0.27, cz + 0.27, scala(c, 0.6), at=g)
    g = Matrix.Translation((-0.06, FL + 0.6, cz)) @ Matrix.Rotation(-0.55, 4, 'Y') @ Matrix.Scale(3.2, 4)
    oro = lambda p: ((0.62, 0.46, 0.16), (0.7, 0.54, 0.2), (0.5, 0.37, 0.15))[int(abs(p.x * 37 + p.y * 21)) % 3]
    giri = []
    for q, y, h, w in ((-0.125, 0.09, 0.05, 0.026), (-0.06, 0.06, 0.065, 0.036), (0.01, 0.015, 0.075, 0.037), (0.08, 0.0, 0.05, 0.042), (0.16, 0.0, 0.022, 0.014), (0.2, 0.012, 0.012, 0.006)):
        giri.append([Vector((q, y, -w)), Vector((q, y + h * 0.55, -w * 0.95)), Vector((q, y + h, -w * 0.45)), Vector((q, y + h, w * 0.45)), Vector((q, y + h * 0.55, w * 0.95)), Vector((q, y, w))])
    P.anelli(giri, oro, g)
    P.anelli([M.el(-0.1, 0.095, 0, 0.024, 0.02, 5), M.el(-0.108, 0, 0, 0.012, 0.01, 5)], (0.55, 0.42, 0.18), g)
    P.facce([g @ v for v in M.el(-0.065, 0.142, 0, 0.045, 0.022, 7)[::-1]], [tuple(range(7))], NERO)
    for q, y, zz, a in ((0.09, 0.047, 0.026, 0.02), (0.0, 0.06, 0.036, 0.022), (-0.09, 0.115, 0.028, 0.014)):  # sotto l'oro, i giornali
        for s in (-1, 1):
            c = [g @ Vector((q + a * math.cos(t), y + a * 0.7 * math.sin(t), s * (zz + 0.004))) for t in (0, 1.1, 2.0, 3.3, 4.4, 5.3)]
            F.facce(c if s > 0 else c[::-1], [tuple(range(6))], (0.66, 0.63, 0.54))
    cartello(P, F, 'НЕ ТРОГАТЬ', 'z-', (0.05, FL + 0.42, cz - 0.31), 0.5, 0.16, 0.05)
    urto('scarpa', -0.55, 0.55, FL, FL + 1.3, cz - 0.55, cz + 0.55, r, col)
    # ---- i camerini: una porta vecchia, compensato e lamiera; il filo con la tenda ----
    z0 = BACK - 1.25
    for x, c, sp in ((-6.1, (0.6, 0.57, 0.48), 0.04), (-4.9, (0.55, 0.43, 0.28), 0.02), (-3.7, (0.34, 0.42, 0.4), 0.03)):
        P.asse(x - sp, x + sp, FL + 0.02, FL + 2.12, z0 + 0.02, BACK - LISCIO, c, n=(1, 3, 2), gira=(0, 0, 0.008))
        P.asse(x - 0.035, x + 0.035, FL, FL + 2.25, z0 - 0.02, z0 + 0.05, LEGNO_C)
        urto(f'camerino{int(-x * 10)}', x - 0.04, x + 0.04, FL, FL + 2.2, z0, BACK, r, col)
    for y0, y1 in ((FL + 0.25, FL + 0.95), (FL + 1.15, FL + 1.9)):  # la porta vecchia: le specchiature, e il buco della maniglia
        P.asse(-3.67, -3.655, y0, y1, z0 + 0.2, BACK - 0.25, (0.27, 0.35, 0.33))
    F.macchia('x+', (-3.65, FL + 1.05, z0 + 0.14), 0.035, 0.035, NERO, 7, 0.1)
    P.filo((-6.14, FL + 2.08, z0), (-3.66, FL + 2.1, z0), 0.008, FERRO_S, 0.05, 6)

    tenda(P, -6.04, -4.94, z0, 7, (0.5, 0.33, 0.3), (0.6, 0.52, 0.4))
    # l'altra tenda è un pezzo a parte, che si tira (tenda_camerino)
    urto('tenda', -6.1, -4.9, FL, FL + 2.1, z0, z0 + 0.12, r, col)
    P.asse(-4.5, -4.2, FL, FL + 0.42, BACK - 0.45, BACK - 0.12, (0.5, 0.33, 0.2), storta=0.01)  # la cassetta dove ci si siede
    P.asse(-4.7, -4.35, FL + 1.0, FL + 1.5, BACK - LISCIO - 0.02, BACK - LISCIO - 0.008, (0.5, 0.56, 0.55), gira=(0, 0, 0.05))
    cartello(P, F, 'ПРИМЕРОЧНАЯ', 'z-', (-4.9, FL + 2.3, z0 - 0.03), 1.35, 0.22, -0.03, filo=(-4.9, FL + 2.75, z0 - 0.03))
    # ---- la panca: un'asse su due cassette, una coperta piegata ----
    P.asse(-6.24, -5.78, FL + 0.42, FL + 0.46, -0.13, 1.33, LEGNO_C, n=(1, 1, 3), at=lambda p: p - Vector((0, 0.03 * (1 - ((p.z - 0.6) / 0.73) ** 2), 0)))
    for z in (0.1, 1.08):
        for i in range(3):
            P.asse(-6.2, -5.82, FL + 0.01 + i * 0.14, FL + 0.12 + i * 0.14, z - 0.16, z + 0.16, scala(LEGNO_C, 0.8 + 0.1 * i), storta=0.008)
    P.cuscino(-6.0, FL + 0.485, 0.85, 0.4, 0.09, 0.46, (0.36, 0.34, 0.28), n=(2, 1, 2), tondo=0.2, gira=(0, 0.1, 0))
    urto('panca', -6.26, -5.74, FL, FL + 0.48, -0.14, 1.34, r, col)
    # ---- il tavolo della roba a prezzo unico: una porta su due casse, un mucchio di jeans ----
    tx, tz = 2.35, 2.75
    for s in (-1, 1):
        for i in range(2):
            P.asse(tx + s * 0.52 - 0.2, tx + s * 0.52 + 0.2, FL + i * 0.3, FL + 0.28 + i * 0.3, tz - 0.3, tz + 0.3, scala((0.45, 0.38, 0.28), 0.85 + 0.15 * i), storta=0.015)
    P.asse(tx - 0.8, tx + 0.8, FL + 0.59, FL + 0.63, tz - 0.42, tz + 0.42, (0.58, 0.56, 0.47), n=(3, 1, 2))
    borsone(P, F, tx, FL, tz, 0.5, 0.5, 0.7, 0.1)
    for i in range(13):
        q = Pezzo(70 + i, 0.4)
        c = ((0.2, 0.26, 0.38), (0.27, 0.33, 0.44), (0.15, 0.16, 0.2), (0.5, 0.42, 0.3), (0.42, 0.17, 0.15))[i % 5]
        a, b = rnd.uniform(-0.6, 0.6), rnd.uniform(-0.25, 0.25)
        P.cuscino(tx + a, FL + 0.67 + 0.12 * (1 - abs(a) / 0.7) + 0.02 * (i % 3), tz + b, rnd.uniform(0.3, 0.44), rnd.uniform(0.09, 0.16), rnd.uniform(0.25, 0.4), c, n=(2, 1, 2), tondo=0.35, gira=(rnd.uniform(-0.25, 0.25), rnd.uniform(0, 3), rnd.uniform(-0.25, 0.25)))
        q.bm.free()
    P.tubo((tx - 0.7, FL + 0.63, tz - 0.36), (tx - 0.7, FL + 1.5, tz - 0.36), 0.012, LEGNO_C, 4)
    cartello(P, F, 'ВСЁ ПО|20 ЛЕЙ', 'z-', (tx - 0.52, FL + 1.33, tz - 0.38), 0.55, 0.36, 0.04, alta=0.12)
    urto('tavolo', tx - 0.8, tx + 0.8, FL, FL + 0.9, tz - 0.42, tz + 0.42, r, col)
    # ---- dietro Franciscu: lo scaffale di ferro dell'alimentari, con le scatole a pennarello ----
    for z in (-0.38, 1.02, 2.43):
        for x in (7.36, 7.68):
            P.asse(x - 0.015, x + 0.015, FL, FL + 1.84, z - 0.02, z + 0.02, tubo, n=(1, 2, 1))
    TESTI = ['41', 'САПОГИ', '38', 'ТУРЦИЯ', '43', 'НОСКИ', '39', 'РЕМНИ', '40', 'ШАПКИ']
    k = 0
    for i, y in enumerate((0.06, 0.62, 1.2)):
        P.asse(7.34, 7.7, FL + y, FL + y + 0.025, -0.4, 2.45, tubo, n=(1, 1, 4))
        z = -0.33
        while z < 2.1:
            l, h = rnd.uniform(0.36, 0.62), rnd.uniform(0.26, 0.46)
            if z + l > 2.42:
                break
            if rnd.random() > 0.12:
                P.asse(7.38, 7.68, FL + y + 0.025, FL + y + 0.025 + h, z, z + l, scala(rnd.choice((CARTONE, CARTONE, (0.6, 0.57, 0.48), (0.4, 0.42, 0.4))), rnd.uniform(0.75, 1.1)), storta=0.012)
                F.scritta(TESTI[k % 10], 0.11, 'x-', (7.36, FL + y + 0.025 + h / 2, z + l / 2), PENNARELLO, largo=l * 0.8)
                k += 1
            z += l + rnd.uniform(0.02, 0.08)
    P.asse(7.4, 7.66, FL + 1.8, FL + 1.98, 0.0, 0.42, (0.4, 0.27, 0.17), smusso=0.015)  # la radiolina
    P.tubo((7.5, FL + 1.98, 0.38), (7.58, FL + 2.4, 0.62), 0.006, ZINCO, 3)
    P.rett('x-', (7.395, FL + 1.89, 0.13), 0.2, 0.12, (0.62, 0.56, 0.42))
    P.tornio(7.54, 1.9, [(0.1, FL + 1.8), (0.11, FL + 1.93), (0.05, FL + 2.0), (0.02, FL + 2.03)], (0.34, 0.42, 0.45), 8)  # il bollitore
    P.asse(7.36, 7.7, FL + 1.78, FL + 1.8, -0.4, 2.45, tubo, n=(1, 1, 4))
    urto('scatole', 7.34, 7.72, FL, FL + 1.86, -0.42, 2.47, r, col)
    # ---- la stufetta: una буржуйка di lamiera col tubo che buca il muro ----
    sx, sz = 7.1, -1.7
    for s in (-1, 1):
        for t in (-1, 1):
            P.tubo((sx + s * 0.14, FL, sz + t * 0.14), (sx + s * 0.12, FL + 0.16, sz + t * 0.12), 0.015, FERRO_S, 4)
    P.tornio(sx, sz, [(0.19, FL + 0.14), (0.2, FL + 0.3), (0.2, FL + 0.66), (0.17, FL + 0.7)], lambda p: misto((0.17, 0.16, 0.16), RUGGINE, max(0, 0.9 - (p.y - FL) * 1.3)), 10)
    P.asse(sx - 0.215, sx - 0.19, FL + 0.27, FL + 0.5, sz - 0.1, sz + 0.1, (0.24, 0.2, 0.18), smusso=0.01)
    P.asse(sx - 0.24, sx - 0.2, FL + 0.38, FL + 0.4, sz + 0.05, sz + 0.14, ZINCO)
    P.giro([(sx + 0.05, FL + 0.68, sz), (sx + 0.05, 2.6, sz), (sx + 0.12, 2.75, sz), (IN, 2.75, sz)], 0.06, lambda p: misto((0.2, 0.19, 0.19), RUGGINE, 0.4 + 0.4 * math.sin(p.y * 6)), 7)
    P.tornio(sx, sz, [(0.1, FL + 0.7), (0.115, FL + 0.84), (0.06, FL + 0.88)], (0.3, 0.33, 0.35), 8, at=Matrix.Translation((-0.08, 0, 0.03)))
    P.rett('y+', (sx - 0.12, FL + 0.006, sz), 0.8, 0.75, (0.36, 0.35, 0.33))
    for i, (a, b) in enumerate(((-0.02, 0.42), (0.06, 0.36), (0.02, 0.5))):
        P.tubo((sx + 0.32 - i * 0.05, FL + 0.05 + i * 0.07, sz + 0.3), (sx + 0.28 + i * 0.05, FL + 0.05 + i * 0.07, sz + 0.72), 0.045, scala(LEGNO, 0.8 + i * 0.15), 5)
    urto('stufa', sx - 0.22, sx + 0.22, FL, FL + 0.9, sz - 0.22, sz + 0.22, r, col)
    # ---- roba appesa al fil di ferro lungo il muro in fondo e di fianco alla porta ----
    P.filo((0.75, 2.75, BACK - 0.22), (3.65, 2.7, BACK - 0.22), 0.008, FERRO_S, 0.05, 6)
    for i, (x, kind) in enumerate(((1.0, 'cappotto'), (1.5, 'tuta'), (1.95, 'pelle'), (2.45, 'camicia'), (2.9, 'vestito'), (3.35, 'giacca'))):
        q = Pezzo(90 + i, 0.4)
        q.tinta = ((0.3, 0.25, 0.2), (0.18, 0.24, 0.42), (0.16, 0.12, 0.1), (0.6, 0.55, 0.45), (0.45, 0.18, 0.2), (0.33, 0.35, 0.3))[i]
        s = Pezzo(100 + i, 0.4)
        capo(q, s, kind, 2.72, 0, math.pi + rnd.uniform(-0.12, 0.12), 0.95)
        for w in (q, s):
            for v in w.bm.verts:
                v.co = v.co + Vector((x, 0, BACK - 0.22))
            w.fai('appesi', r, col, 0.9)
    cartello(P, F, 'КОЖА|НАСТОЯЩАЯ', 'z-', (1.95, 3.05, BACK - 0.08), 0.62, 0.3, -0.05)
    for i, (x, z, kind, tinta) in enumerate(((-1.75, FRONT + 0.12, 'cappotto', (0.4, 0.34, 0.24)), (1.75, FRONT + 0.12, 'tuta', (0.4, 0.16, 0.15)), (1.25, FRONT + 0.12, 'camicia', (0.4, 0.45, 0.42)))):
        q, s = Pezzo(110 + i, 0.4), Pezzo(120 + i, 0.4)
        q.tinta = tinta
        capo(q, s, kind, 2.35, 0, rnd.uniform(-0.1, 0.1), 1.0)
        for w in (q, s):
            for v in w.bm.verts:
                v.co = v.co + Vector((x, 0, z))
            w.fai('appesi', r, col, 0.9)
    # ---- quello che resta dell'alimentari: il cartellone dei prezzi e l'orologio fermo ----
    zb = BACK - LISCIO
    P.asse(-2.75, -0.15, 2.62, 3.3, zb - 0.03, zb - 0.004, lambda p: misto((0.3, 0.4, 0.42), RUGGINE, max(0, 0.7 - (p.y - 2.62) * 3) * 0.8), n=(4, 2, 1), gira=(0, 0, -0.02))
    for i, t in enumerate(('МОЛОКО   0-36', 'ХЛЕБ   0-20', 'КОЛБАСА   2-20')):
        F.scritta(t, 0.13, 'z-', (-1.45 + 0.1 * i, 3.14 - i * 0.19, zb - 0.04), (0.66, 0.64, 0.54), storta=0.0, largo=2.2)
    P.tornio(0, 0, [(0.2, 0), (0.2, 0.05)], (0.42, 0.34, 0.24), 10, at=Matrix.Translation((5.8, 2.9, zb)) @ Matrix.Rotation(-math.pi / 2, 4, 'X'))
    F.macchia('z-', (5.8, 2.9, zb - 0.056), 0.165, 0.165, (0.7, 0.67, 0.56), 10, 0.0)
    F.nastro('z-', (5.8, 2.9, zb - 0.063), (5.72, 2.98, zb - 0.063), 0.02, NERO)
    F.nastro('z-', (5.8, 2.9, zb - 0.063), (5.8, 2.77, zb - 0.063), 0.015, NERO)
    # ---- borsoni e scatoloni appena scaricati, negli angoli ----
    borsone(P, F, 7.25, FL, 3.55, 0.5, 0.56, 0.85, 0.05)
    borsone(P, F, 7.28, FL + 0.55, 3.6, 0.44, 0.46, 0.7, -0.15, c=((0.66, 0.66, 0.62), (0.2, 0.36, 0.3), (0.5, 0.14, 0.13)))
    scatola_cartone(P, F, 7.2, FL, 4.35, 0.55, 0.5, 0.5, 0.12, aperta=True)
    scatola_cartone(P, F, -7.35, FL, -2.85, 0.5, 0.42, 0.6, 0.05)
    borsone(P, F, -7.38, FL + 0.42, -2.85, 0.42, 0.42, 0.62, 0.12)
    # ---- fili, quadro elettrico, carta moschicida, avvisi ----
    P.asse(1.95, 2.15, 1.7, 2.0, FRONT + 0.03, FRONT + 0.11, (0.27, 0.25, 0.24))
    P.giro([(2.05, 2.0, FRONT + 0.05), (2.06, 3.2, FRONT + 0.05), (2.3, 3.45, FRONT + 0.1), (4.0, 3.44, -1), (4.0, 3.47, 0.7)], 0.01, NERO, 3)
    P.giro([(4.0, 3.47, 0.7), (0.2, 3.42, 0.72), (-4.2, 3.47, 0.7)], 0.01, NERO, 3)
    P.giro([(3.2, 3.5, -0.9), (3.2, 3.2, -0.9), (3.21, 2.75, -0.9)], 0.025, (0.55, 0.42, 0.16), 4)  # carta moschicida
    for i in range(3):
        F.macchia('z-', (3.2, 2.85 + i * 0.13, -0.93), 0.012, 0.01, NERO, 5)
    for z, y, t, a, b in ((-2.05, 2.05, 'НЕ КУРИТЬ', 0.52, 0.2), (3.75, 2.45, 'ДЕНЬГИ ВПЕРЁД', 0.75, 0.2)):
        cartello(P, F, t, 'x-', (IN - LISCIO - 0.01, y, z), a, b, F.r.uniform(-0.06, 0.06))
    P.fai('interno', r, col)
    F.fai('piatto_segni', r, col, 0)


# ---- i neon nudi appesi a due fili: (x, z, inclinazione)
TUBI = [(-4.2, 0.7, 0.03), (4.0, 0.7, -0.02), (0.1, -1.9, 0.05)]
GUASTO = (0.0, 2.6, -0.06)


def neon(P, L, x, z, a, c):
    y = 3.02
    g = giro_xyz((0, 0, a), (x, y, z))
    P.asse(x - 0.66, x + 0.66, y, y + 0.05, z - 0.045, z + 0.045, (0.55, 0.55, 0.5), at=g)
    for s in (-1, 1):
        P.asse(x + s * 0.64 - 0.02, x + s * 0.64 + 0.02, y - 0.06, y, z - 0.03, z + 0.03, (0.4, 0.4, 0.37), at=g)
        P.filo(g @ Vector((x + s * 0.5, y + 0.05, z)), (x + s * 0.5, 3.52, z), 0.006, FERRO_S, 0, 1)
    if L:
        L.tubo(g @ Vector((x - 0.62, y - 0.04, z)), g @ Vector((x + 0.62, y - 0.04, z)), 0.034, c, 6, lercio=0)


def anta(P, F, s, open_):
    """un'anta: cardine in x = s·0,8. Una è di lamiera col ferro ad angolo, l'altra di legno col vetro murato col
    compensato. Aperta sta verso dentro, chiusa nel vano"""
    w, h = DOOR_W / 2 - 0.01, DOOR_H - 0.03
    y = FL + 0.012

    def put(a, b, y0, y1, o0, o1, c, **kw):
        if open_:
            xs, zs = sorted((s * (0.79 - o1), s * (0.79 - o0))), (FRONT + a, FRONT + b)
        else:
            xs, zs = sorted((s * (0.79 - a), s * (0.79 - b))), (FZ + 0.06 + o0, FZ + 0.06 + o1)
        P.asse(*xs, y + y0, y + y1, *zs, c, **kw)
    if s > 0:
        put(0, w, 0, h, 0.012, 0.04, lambda p: misto((0.35, 0.27, 0.21), RUGGINE, max(0, 0.9 - (p.y - FL) * 0.8)), n=(1, 4, 1))
        for q in (0, h / 2, h - 0.06):
            put(0, w, q, q + 0.06, 0.0, 0.052, RUGGINE)
        put(w - 0.12, w - 0.05, 1.0, 1.16, -0.02, 0.07, ZINCO)
    else:
        for a, b in ((0, 0.11), (w - 0.11, w)):
            put(a, b, 0, h, 0, 0.05, (0.36, 0.44, 0.42), n=(1, 3, 1))
        for y0, y1 in ((0, 0.8), (h - 0.14, h)):
            put(0.1, w - 0.1, y0, y1, 0.004, 0.046, (0.32, 0.4, 0.38))
        put(0.08, w - 0.08, 0.8, 1.62, 0.012, 0.035, (0.52, 0.41, 0.27))
        put(0.08, w - 0.08, 1.62, h - 0.1, 0.018, 0.03, (0.13, 0.15, 0.16))
        put(w - 0.09, w - 0.04, 0.95, 1.2, -0.04, 0.09, LEGNO_S)


def aperto():
    r, col = fk.root('negozio-vestiti-aperto', x=38)
    P, F, L = Pezzo(60, 0.8), Pezzo(61, 0.3), Pezzo(62, 0)
    for s in (-1, 1):
        anta(P, F, s, True)
        urto(f'anta{s}', *sorted((s * 0.73, s * 0.8)), FL, FL + DOOR_H, FRONT, FRONT + 0.78, r, col)
    for t in TUBI:
        neon(P, L, *t, NEON)
    neon(P, P, *GUASTO, (0.42, 0.42, 0.4))
    P.palla(-0.98, 2.43, FZ - 0.17, 0.035, 0.045, 0.035, (0.5, 0.48, 0.42), 6, 5)
    L.asse(6.878, 6.882, FL + 0.3, FL + 0.32, -1.78, -1.62, (0.9, 0.4, 0.12))  # la brace nella fessura
    P.fai('ante', r, col)
    L.fai('luce_neon', r, col)


def guasto():
    """solo il tubo che sfarfalla, un filo più grosso di quello spento che sta in `aperto`"""
    r, col = fk.root('negozio-vestiti-guasto', x=76)
    x, z, a = GUASTO
    L = Pezzo(63, 0)
    g = giro_xyz((0, 0, a), (x, 3.02, z))
    L.tubo(g @ Vector((x - 0.625, 2.98, z)), g @ Vector((x + 0.625, 2.98, z)), 0.038, (0.86, 0.9, 0.88), 6)
    L.fai('luce_guasto', r, col)


def chiuso():
    r, col = fk.root('negozio-vestiti-chiuso', x=57)
    P, F = Pezzo(64, 0.8), Pezzo(65, 0.3)
    rnd = random.Random(8)
    for s in (-1, 1):
        anta(P, F, s, False)
    P.asse(-0.82, 0.82, FL, FL + DOOR_H + 0.02, FZ + 0.12, FZ + 0.15, NERO)
    # la spranga col lucchetto e il cartone
    P.asse(-0.88, 0.88, 1.32, 1.4, FZ + 0.0, FZ + 0.03, RUGGINE, n=(3, 1, 1))
    P.asse(-0.06, 0.06, 1.17, 1.33, FZ - 0.05, FZ + 0.0, ZINCO, smusso=0.015)
    P.giro([(-0.04, 1.32, FZ - 0.025), (-0.04, 1.42, FZ - 0.03), (0.04, 1.42, FZ - 0.03), (0.04, 1.32, FZ - 0.025)], 0.01, FERRO, 4)
    cartello(P, F, 'ЗАКРЫТО', 'z-', (0.42, 1.78, FZ + 0.03), 0.56, 0.2, 0.09)
    # le vetrine: pannelli di compensato e lamiera tenuti da una sbarra
    for n, w in enumerate(WINS):
        a = w - WIN_W / 2
        P.asse(a, a + WIN_W, SILL, SILL + WIN_H, FZ - 0.075, FZ - 0.06, (0.17, 0.16, 0.15))
        x = a
        for i, l in enumerate((1.15, 0.95, 1.2, 1.1)):
            c = ((0.5, 0.4, 0.26), (0.38, 0.4, 0.38), (0.45, 0.35, 0.23), (0.55, 0.45, 0.31))[(i + n) % 4]
            P.asse(x + 0.02, x + l - 0.02, SILL + 0.02 + rnd.uniform(0, 0.05), SILL + WIN_H - rnd.uniform(0.02, 0.08), FZ - 0.11, FZ - 0.08, (lambda p, c=c: misto(c, (0.25, 0.22, 0.17), max(0, 0.8 - (p.y - SILL)))), n=(1, 3, 1), gira=(0, 0, rnd.uniform(-0.012, 0.012)))
            x += l
        for y in (SILL + 0.5, SILL + 1.6):
            P.asse(a - 0.1, a + WIN_W + 0.1, y, y + 0.07, FZ - 0.145, FZ - 0.11, RUGGINE, n=(5, 1, 1))
        P.asse(w - 0.05, w + 0.05, SILL + 0.38, SILL + 0.52, FZ - 0.19, FZ - 0.14, ZINCO, smusso=0.012)
    F.scritta('ДЕНЕГ НЕТ', 0.24, 'z-', (4.0, SILL + 1.15, FZ - 0.15), (0.7, 0.66, 0.54), storta=0.08)
    for t in TUBI + [GUASTO]:
        neon(P, P, *t, (0.42, 0.42, 0.4))
    L = Pezzo(66, 0)  # la lampadina sulla porta resta accesa tutta la notte
    L.palla(-0.98, 2.43, FZ - 0.17, 0.035, 0.045, 0.035, (1, 0.85, 0.55), 6, 5)
    L.fai('luce_lampadina', r, col)
    P.fai('chiusura', r, col)
    F.fai('piatto_scritte', r, col, 0)


def negozio():
    fuori()
    dentro()
    aperto()
    chiuso()
    guasto()
    tenda_camerino()


ASSETS = {'negozio-vestiti': negozio}
