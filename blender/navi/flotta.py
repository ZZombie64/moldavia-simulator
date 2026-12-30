# Le navi del porto di Navi, rifatte da zero (Phil, 30 dicembre; docs/porto.md). Ognuna ha due strade per entrare e due per
# uscire, posti dove nascondersi e la roba da rubare in vista. Coordinate del gioco: x verso prua, y su, z verso il molo;
# origine al pelo dell'acqua, al centro. La roba, le porte e i giri delle guardie stanno in shared/src/places.ts e harbour.ts:
# se si sposta un mobile qui, si guarda anche lì. Gli attrezzi sono in cantiere.py.
# Si lancia: blender -b --factory-startup --python blender/casa/rifai.py -- flotta [id ...]
#   chiatta         26 × 7, coperta 1,4. Stiva x −6,6…8,6, z ±2,45, fondo 0,06, divisa da una paratia col varco (x 1,2,
#                   z −1,9…−0,6): di dietro aperta, davanti sotto il telone. Si scende dalla scala di poppa (z 1…2,3) o
#                   dalla scaletta di prua (x 8,5). La casetta a poppa, porta a x −8,4 (pezzo porta). Pezzo roba: quello che c'è dentro
#   rimorchiatore   14 × 5, coperta 1,6. Cabina x −3…2, z ±1,6 con due porte (poppa, e x 1…1,7 dalla parte del lago);
#                   sopra, a 3,7, la timoneria x −0,6…2, con la scala da poppa
#   battello        28 × 6,5, coperta 1,2. Salone x −9,4…8,2, z ±2,3 con porta a poppa e a prua, biglietteria, panche, bar;
#                   sopra, a 3,6, il ponte colla timoneria x 3,5…7,5
#   nave-crociera   50 × 10, coperta 2. Corridoio x −18…16 (z ±0,75) con le porte ai capi, 14 cabine, l'ufficio del
#                   commissario (x −5…−1, molo) e la cambusa (x −5…−1, lago, con la porta di fianco a x −3). A 4,42 il
#                   salone x −16…12 con le porte a poppa e a prua, a 6,82 la plancia x 6…11,5. Scale: poppa, prua, e quella
#                   dentro al salone; scaletta dalla plancia alla terrazza di prua (x 12,2, z 3,1)
#   pontone         12 × 8, coperta 1,25. La baracca x −5,2…−1,2, z −3,6…0, porta a x −1,2 (pezzo porta); reti, motori, casse
#   passerella-molo dalla coperta (origine) al molo, verso +x: nave, rimorchiatore, chiatta, battello, pontone
import math
from mathutils import Vector, noise
import builtins
from povero import Pezzo, radici, urto, misto, vuoto, scala as tono
from vk import cols_box
from cantiere import *  # noqa: F401,F403
fk = builtins.fk

NERO = (0.15, 0.15, 0.15)
BLU = (0.15, 0.25, 0.33)
VERDE = (0.2, 0.31, 0.25)
CREMA = (0.72, 0.67, 0.53)
PANNA = (0.7, 0.68, 0.6)
OLIVA = (0.29, 0.32, 0.21)
MATTONE = (0.42, 0.17, 0.13)
LINO = (0.38, 0.27, 0.2)
LINO_2 = (0.5, 0.45, 0.35)
MOQUETTE = (0.34, 0.13, 0.12)


def nave(id, seme):
    (_, r, col), = radici(id, ('',))
    P, V, U = Pezzo(seme, 0.8, terra=False), Pezzo(seme + 1, 0.4, terra=False), Pezzo(seme + 2, 0.0, terra=False)
    return P, V, U, r, col


def chiudi(P, V, U, r, col, nome):
    P.fai(nome, r, col, 0.5)
    V.fai('vetro_' + nome, r, col, 0)
    if len(U.bm.faces):
        U.fai('luce_' + nome, r, col, 0.6)


def lamiera(c, seme, strada=None):
    """la coperta: vernice consumata, più chiara dove si cammina. strada(p) → 0…1"""
    v = vernice(c, 0.6, seme)
    return lambda p: misto(v(p), tono(ZINCO, 0.82), 0.45 * (strada(p) if strada else 0.3) * (0.6 + noise.noise(p * 0.8)))


def anta(seme, x, y, z, c, r, col, largo=0.8):
    """la porta di lamiera chiusa, col cardine a z: pezzo «porta», che nel porto il gioco sostituisce colla sua"""
    pz = vuoto('pezzo_porta', r, col, (x, y, z))
    P = Pezzo(seme, 0.8, terra=False)
    P.asse(x, x + 0.05, y + 0.02, y + 1.93, z, z + largo, vernice(c, 0.8, seme), n=(1, 3, 1))
    P.asse(x + 0.05, x + 0.08, y + 0.95, y + 1.0, z + largo - 0.25, z + largo - 0.08, FERRO)
    ob = P.fai('porta', r, col, 0.5)
    ob.parent = pz
    ob.matrix_parent_inverse = pz.matrix_world.inverted()
    for v in ob.data.vertices:  # il pezzo gira attorno al cardine
        v.co -= Vector((x, -z, y))


# ============================================================ chiatta
def chiatta():
    P, V, U, r, col = nave('chiatta', 7000)
    R = Pezzo(7004, 0.8, terra=False)  # stiva e casetta da dentro: le chiatte di sfondo (confini.ts) non ce l'hanno
    L, W, D = 26.0, 7.0, 1.4
    H = (-6.6, 8.6, -2.45, 2.45)
    F, B = 0.06, 0.45  # il fondo della stiva; quanto è alta la mastra
    cs = costole(L, W, D, 1.4, prua=0.13, poppa=0.05, punta=0.82, coda=0.93, sale=0.8, tagli=(H[0], H[1]))
    scafo(P, cs, NERO, quadro=True, fascia=(0.0, 0.2, MATTONE), forza=1.0, seme=3)
    ferite(P, cs, NERO, 11, (-9.5, -4.0, 2.0, 6.5))
    coperta(P, cs, lamiera((0.3, 0.29, 0.27), 5, lambda p: max(0, 1 - abs(abs(p.z) - 3.0) / 0.4) if H[0] < p.x < H[1] else 0.6), H, r=r, col=col)
    for s in (-1, 1):  # il nome a prua, passato a mano sopra quello di prima
        P.scritta('PRUT 14', 0.36, 'z+' if s > 0 else 'z-', (5.0, 0.86, s * 3.512), tono(BIANCO, 0.9))
    # ---- la stiva
    ruvida = vernice(MATTONE, 1.0, 9, (F, 0.9))
    P.asse(H[0], H[1], F - 0.1, F, H[2], H[3], lambda p: misto((0.19, 0.15, 0.12), RUGGINE, 0.3 + 0.8 * noise.noise(p * 0.9)), n=(15, 1, 5))
    urto('stiva_fondo', H[0], H[1], F - 0.2, F, H[2], H[3], r, col)
    for z0, z1, n in ((H[2] - 0.07, H[2], 's'), (H[3], H[3] + 0.07, 'd')):
        P.asse(H[0], H[1], F, D + B, z0, z1, ruvida, n=(17, 3, 1))
        urto('stiva_' + n, H[0], H[1], F, D + B, z0, z1, r, col)
        s = -1 if n == 's' else 1
        for i in range(10):  # le costole, da dentro
            x = H[0] + 0.8 + i * 1.52
            if not 0.9 < x < 1.6:
                P.asse(x - 0.04, x + 0.04, F, D + 0.1, *sorted((s * 2.45, s * 2.36)), tono(MATTONE, 0.75))
        P.asse(H[0] - 0.07, H[1] + 0.07, D + B, D + B + 0.05, *sorted((s * 2.42, s * 2.6)), vernice(FERRO, 1.0, s), n=(12, 1, 1))
    for x0, x1, v0, v1, n in ((H[0] - 0.07, H[0], 0.95, 2.35, 'dietro'), (H[1], H[1] + 0.07, -0.42, 0.42, 'davanti')):
        muro(P, 'x', x0, x1, H[2], H[3], F, D + B, [(v0, v1, D, D + B)], ruvida, 'stiva_' + n, r, col, 0.9)
        for a, b in ((H[2], v0), (v1, H[3])):
            if b - a > 0.15:
                P.asse(x0 - 0.05, x1 + 0.05, D + B, D + B + 0.05, a, b, vernice(FERRO, 1.0, x0))
    scala(P, -4.7, F, H[0], D, 1.0, 2.3, 'scala_stiva', r, col, corrimano=(True, False))
    pioli(P, 8.52, F, D + 0.05, 0.0)
    for z in (-0.3, 0.3):  # le maniglie in cima alla scaletta
        P.giro([(8.6, D + 0.02, z), (8.62, D + 0.85, z), (9.0, D + 0.8, z), (9.05, D, z)], 0.02, ZINCO, 5)
    # la paratia, col varco spostato: dalla parte aperta non si vede dentro
    muro(P, 'x', 1.2, 1.27, H[2], H[3], F, D + B, [(-1.9, -0.6, F, F + 1.78)], ruvida, 'paratia', r, col, 0.9)
    telaio(P, 'x', 1.2, 1.27, -1.9, -0.6, F, F + 1.78, FERRO_S, 0.05, sotto=False)
    # la roba che non si porta via: si aggira e ci si nasconde dietro
    cassa(R, -1.9, F, -1.75, 1.3, 1.0, 1.05, nome='cassa1', r=r, col=col)
    cassa(R, -1.75, F + 1.0, -1.85, 0.8, 0.5, 0.7, gira=0.2, nome='cassa1b', r=r, col=col)
    cassa(R, -0.4, F, 1.75, 1.2, 0.85, 1.1, LEGNO_G, 0.06, 'cassa2', r, col)
    sacchi(R, -4.1, F, -1.75, 8, nome='sacchi1', r=r, col=col)
    sacchi(R, -3.0, F, -1.75, 4, (0.45, 0.42, 0.36), 'sacchi2', r, col)
    fusto(R, 0.75, F, 2.05, nome='fusto1', r=r, col=col)
    fusto(R, 0.75, F, 1.4, (0.45, 0.32, 0.14), 'fusto2', r, col)
    cassa(R, 2.6, F, 1.85, 1.3, 1.1, 0.95, nome='cassa3', r=r, col=col)
    cassa(R, 5.3, F, -1.75, 1.2, 1.15, 1.1, LEGNO_G, -0.05, 'cassa4', r, col)
    cassa(R, 5.5, F + 1.15, -1.8, 0.7, 0.45, 0.6, gira=0.4)
    cassa(R, 5.9, F, 1.9, 1.1, 0.7, 0.9, nome='cassa5', r=r, col=col)
    for z, c in ((2.1, BLU), (-2.1, MATTONE)):
        fusto(R, 8.2, F, z, c, f'fusto{"a" if z > 0 else "b"}', r, col)
    for x, z in ((3.7, -1.5), (6.9, 1.0)):  # i pancali vuoti
        for k in range(5):
            R.asse(x - 0.5, x + 0.5, F + 0.075, F + 0.095, z - 0.38 + k * 0.17, z - 0.27 + k * 0.17, tono(LEGNO_G, R.r.uniform(0.7, 1.1)))
        for k in (-0.42, 0, 0.42):
            R.asse(x + k - 0.04, x + k + 0.04, F, F + 0.075, z - 0.38, z + 0.53, tono(LEGNO_G, 0.7))
    for x, z, w in ((-3.4, 0.3, 0.9), (-1.0, -0.2, 0.6), (3.6, 0.4, 0.8), (6.4, -0.5, 0.7)):
        R.macchia('y+', (x, F + 0.006, z), w, w * 0.6, (0.13, 0.12, 0.1), 11)
    # il telone verde sulle centine: da una parte strappato, e il lembo pende
    T = lambda u: (2.6 * math.cos(math.pi * (1 - u)), D + B + 0.06 + 0.98 * math.sin(math.pi * u) ** 0.8)
    for x in (1.3, 3.1, 4.9, 6.7, 8.5):
        P.giro([(x, T(k / 8)[1] - 0.03, T(k / 8)[0]) for k in range(9)], 0.024, FERRO, 4)

    def telo(u, v):
        z, y = T(v)
        x = 1.15 + 7.55 * u
        cala = 0.085 * math.sin(math.pi * ((x - 1.3) / 1.8 % 1)) * math.sin(math.pi * v)
        return (x + 0.1 * math.sin(v * 9) * (u < 0.01), y - cala, z)
    P.telo(telo, 17, 10, lambda u, v: tono(misto(OLIVA, (0.17, 0.17, 0.12), 0.45 + noise.noise(Vector((u * 7, v * 4, 2)))), 1.0), doppio=True)
    for u, v, c in ((0.3, 0.32, (0.36, 0.3, 0.2)), (0.62, 0.7, (0.24, 0.29, 0.33))):  # le toppe
        P.telo(lambda a, b: Vector(telo(u + a * 0.13, v + b * 0.14)) + Vector((0, 0.025, 0.012 if v > 0.5 else -0.012)), 3, 3, c)
    for i in range(8):
        x = 1.5 + i * 0.98
        for s in (-1, 1):
            P.giro([(x, D + B + 0.1, s * 2.6), (x + 0.05, D + 0.02, s * 2.78)], 0.012, CORDA, 3)
    urto('telone', 1.2, H[1], D + B + 0.55, D + B + 0.95, -1.7, 1.7, r, col)
    for s in (-1, 1):
        urto(f'telone_{"s" if s < 0 else "d"}', 1.2, H[1], D + B + 0.02, D + B + 0.55, *sorted((s * 1.7, s * 2.55)), r, col)
    lampada(P, U, 1.1, F + 1.72, 0.6)
    # ---- la casetta del marinaio
    X0, X1, Z = -12.6, -8.4, 2.5
    cabina(P, V, X0, X1, -Z, Z, D, 2.15, PANNA, 'casetta', r, col, dentro=(0.5, 0.52, 0.42), porte=[('davanti', -0.4, 0.4)],
           finestre=[('davanti', 1.0, 1.9, 1.0, 1.6, 'nastro'), ('d', -11.6, -10.6, 1.0, 1.6, 'vetro')], oblo=[('s', -11.4), ('s', -9.6), ('dietro', 1.0)], tetto=(0.3, 0.3, 0.28))
    pavimento(R, X0 + 0.08, X1 - 0.08, -Z + 0.08, Z - 0.08, D + 0.006, LINO, LINO_2)
    anta(7003, X1, D, -0.4, (0.36, 0.42, 0.38), r, col)
    cuccetta(R, -12.45, -10.55, -2.38, -1.5, D, (0.26, 0.31, 0.24), 'cuccetta', r, col)
    stufa(R, -8.85, D, -1.9, D + 2.25, 'stufa', r, col)
    tavolo(R, -11.05, D, 1.85, 1.0, 0.7, nome='tavolo', r=r, col=col)
    sedia(R, -11.0, D, 1.15, -1.6)
    bottiglia(R, -11.38, D + 0.74, 1.72)
    R.tornio(-10.75, 2.0, [(0.03, D + 0.74), (0.036, D + 0.83)], VETRO, 7)
    armadietto(R, -12.5, -12.05, -0.35, 0.5, D, 1.75, 'x+', aperto=True, nome='armadietto', r=r, col=col)
    for k in range(3):  # la mensola coi barattoli
        R.tornio(-9.9 + k * 0.17, -2.3, [(0.055, D + 1.62), (0.055, D + 1.76), (0.0, D + 1.76)], [MATTONE, OTTONE, BLU][k], 8)
    R.asse(-10.1, -9.4, D + 1.59, D + 1.62, -2.42, -2.2, LEGNO)
    R.asse(-9.75, -9.05, D, D + 0.4, 2.05, 2.4, LEGNO_S)
    urto('cassapanca', -9.75, -9.05, D, D + 0.4, 2.05, 2.4, r, col)
    lampada(R, U, -10.4, D + 2.14, 0.0)
    lampada(R, U, X1 + 0.12, D + 2.02, 0.75)
    # sul tetto: antenna storta, zattera di gomma, il filo dei panni fino alla mastra
    y = D + 2.25
    P.giro([(-11.9, y, 1.6), (-11.85, y + 1.5, 1.68)], 0.018, ZINCO, 5)
    for k in range(4):
        P.tubo((-11.86, y + 0.95 + k * 0.15, 1.3 + k * 0.06), (-11.86, y + 0.95 + k * 0.15, 2.0 - k * 0.06), 0.008, ZINCO, 3)
    P.filo((-11.85, y + 1.4, 1.68), (-10.4, y, 0.8), 0.005, FERRO_S)
    gomma(P, -9.6, y + 0.12, 1.2, 0, 0.32)
    P.tubo((-8.7, y, -2.3), (-8.7, y + 0.75, -2.3), 0.025, ZINCO, 5)
    panni(P, (-8.7, y + 0.7, -2.3), (-6.65, D + 1.75, -2.5), 4)
    P.tubo((-6.65, D, -2.62), (-6.65, D + 1.8, -2.5), 0.025, ZINCO, 5)
    # ---- in coperta
    for x in (-12.75, 9.9):
        for s in (-1, 1):
            bitta(P, x, D, s * (2.95 if x < 0 else 2.75))
    ormeggio(P, (9.9, D + 0.3, 2.75), (11.6, 1.0, 4.08))
    ormeggio(P, (-12.75, D + 0.3, 2.95), (-14.0, 1.0, 4.08))
    P.asse(11.3, 12.1, D, D + 0.12, -0.7, 0.7, FERRO_S)  # il verricello dell'ancora
    P.tubo((11.7, D + 0.5, -0.62), (11.7, D + 0.5, 0.62), 0.2, lambda p: misto(FERRO, RUGGINE, 0.5 + noise.noise(p * 3)), 12)
    for z in (-0.68, 0.68):
        P.cerchio((11.7, D + 0.5, z), 0.33, 0.05, FERRO_S, 'z', 5, 14)
        P.asse(11.62, 11.78, D + 0.1, D + 0.5, z - 0.05, z + 0.05, FERRO)
    P.giro([(11.75, D + 0.7, 0.1), (12.4, D + 0.12, 0.05), (12.95, D + 0.05, 0.0), (13.02, 0.4, 0.0)], 0.045, RUGGINE, 5)
    urto('verricello', 11.35, 12.05, D, D + 0.85, -0.75, 0.75, r, col)
    cima(P, 10.4, D, -1.3)
    cima(P, -7.0, D, -2.95, 0.28)
    for x in (-10.0, -4.0, 2.2, 7.8):
        for s in (-1, 1):
            gomma(P, x, D - 0.62, s * 3.5, s, alto=D + 0.02)
    ringhiera(P, bordo(cs, 1, -12.95, -8.6) , 'ring_pd', r, col, 0.9)
    ringhiera(P, bordo(cs, -1, -12.95, -8.6), 'ring_ps', r, col, 0.9)
    ringhiera(P, [(-12.93, D, -3.1), (-12.93, D, 3.1)], 'ring_pp', r, col, 0.9)
    w = mezza(cs, 12.9)[0] - 0.1
    ringhiera(P, [(12.9, D, -w), (12.9, D, w)], 'ring_pr', r, col, 0.9)
    R.fai('roba', r, col, 0.5).parent = vuoto('pezzo_roba', r, col)
    chiudi(P, V, U, r, col, 'chiatta')
    for n, a in {'stiva': (0.5, F, 0), 'porta': (X1 + 0.6, D, 0), 'cuccetta': (-11.5, D + 0.6, -1.9), 'sirena': (-10.6, y, 1.2), 'passerella_s': (0, D, -W / 2), 'passerella_d': (0, D, W / 2), 'scaletta': (8.1, F, 0)}.items():
        vuoto('punto_' + n, r, col, a)


# ============================================================ rimorchiatore
def rimorchiatore():
    P, V, U, r, col = nave('rimorchiatore', 7100)
    L, W, D = 14.0, 5.0, 1.6
    cs = costole(L, W, D, 1.5, prua=0.42, poppa=0.2, punta=0.1, coda=0.62, ripida=1.1, sella=0.75, sale=0.5, passo=0.5)
    scafo(P, cs, BLU, fascia=(0.0, 0.16, BIANCO), forza=0.75, seme=11)
    ferite(P, cs, BLU, 5, (-3.4, -0.6))
    coperta(P, cs, lamiera((0.33, 0.22, 0.17), 13), r=r, col=col)
    murata(P, cs, vernice(BLU, 0.7, 12), vernice(CREMA, 0.9, 14), 0.72, [(-4.8, -3.05, 0)], r, col)
    for x, verso in ((cs[0][0], 1),):  # la poppa chiusa
        w = cs[0][1]
        P.asse(x, x + 0.07, D, D + 0.72, -w, w, due(vernice(BLU, 0.7, 12), vernice(CREMA, 0.9, 14), x + 0.03, 9, -9, 9), n=(1, 1, 3))
        P.tubo((x + 0.035, D + 0.72, -w), (x + 0.035, D + 0.72, w), 0.07, LEGNO, 6)
        urto('murata_poppa', x, x + 0.08, D, D + 0.72, -w, w, r, col)
    for s in (-1, 1):
        P.scritta('URSUL', 0.3, 'z+' if s > 0 else 'z-', (1.0 if s < 0 else 0.9, 1.05, s * 2.49), tono(BIANCO, 0.92))
        for x in (-5.4, -2.6, -0.9, 2.6):
            w, d = mezza(cs, x)
            gomma(P, x, d - 0.45, s * w, s, 0.32, d + 0.3)
    # il parabordo di prua: una treccia di corda vecchia
    for k in range(7):
        a = (k - 3) * 0.2
        P.palla(7.0 - abs(a) * 0.35, mezza(cs, 6.9)[1] - 0.15, a, 0.27, 0.36, 0.17, tono(CORDA, 0.6 + 0.12 * (k % 2)), 8, 5)
    # ---- la cabina dell'equipaggio
    X0, X1, Z, h = -3.0, 2.0, 1.6, 2.0
    Y = D + h + 0.1
    cabina(P, V, X0, X1, -Z, Z, D, h, CREMA, 'cabina', r, col, dentro=(0.48, 0.4, 0.28), porte=[('dietro', -0.4, 0.4), ('s', 1.0, 1.7)],
           oblo=[('s', -1.9), ('s', -0.2), ('d', -1.9), ('d', 0.4), ('davanti', 0.6)])
    pavimento(P, X0 + 0.08, X1 - 0.08, -Z + 0.08, Z - 0.08, D + 0.006, (0.33, 0.2, 0.15), (0.42, 0.36, 0.28), 0.4)
    cuccetta(P, -1.55, 0.35, -1.5, -0.72, D, (0.4, 0.2, 0.17), 'cuccetta', r, col, sopra=True)
    tavolo(P, -1.15, D, 1.12, 0.95, 0.72, nome='tavolo', r=r, col=col)
    P.asse(-0.45, 0.35, D, D + 0.42, 1.15, 1.5, LEGNO_S)  # la cassapanca degli attrezzi
    urto('cassapanca', -0.45, 0.35, D, D + 0.42, 1.15, 1.5, r, col)
    stufa(P, 1.55, D, 1.15, D + h - 0.6, 'stufa', r, col)
    for k, c in enumerate(((0.6, 0.45, 0.12), (0.2, 0.24, 0.28), (0.5, 0.16, 0.12))):  # le cerate appese
        P.telo(lambda u, v, k=k: (-2.9 + 0.05 * math.sin(u * 6), D + 0.75 + 0.95 * v, 0.62 + k * 0.28 + (u - 0.5) * 0.26 * (1.3 - 0.5 * v)), 3, 3, c, doppio=True)
        P.asse(-2.92, -2.84, D + 1.7, D + 1.73, 0.6 + k * 0.28, 0.63 + k * 0.28, FERRO)
    lampada(P, U, -0.6, D + h - 0.02, 0.1)
    # ---- sopra: la timoneria, coi vetri tutto attorno e la visiera
    tettoia(P, X0 - 0.12, X1 + 0.12, -Z - 0.12, Z + 0.12, D + h, (0.33, 0.22, 0.17), 'cabina', r, col)
    x0, x1, z = -0.6, 2.0, 1.4
    fin = [('davanti', -1.25 + k * 0.84, -0.47 + k * 0.84, 0.95, 1.7, ('vetro', 'vetro', 'nastro')[k]) for k in range(3)]
    fin += [(s, a, a + 0.85, 0.95, 1.7, k) for s, k in (('s', 'vetro'), ('d', 'cartone')) for a in (0.95,)]
    fin += [(s, a, a + 0.85, 0.95, 1.7, 'vetro') for s in 'sd' for a in (-0.25,)]
    cabina(P, V, x0, x1, -z, z, Y, 2.0, CREMA, 'timoneria', r, col, dentro=(0.42, 0.29, 0.17), porte=[('dietro', -0.4, 0.4)], finestre=fin, tetto=MATTONE, sporge=0.2)
    pavimento(P, x0 + 0.08, x1 - 0.08, -z + 0.08, z - 0.08, Y + 0.006, LEGNO, tono(LEGNO, 0.85), 0.26)
    ruota(P, 1.2, Y, 0.0)
    quadro(P, 1.68, Y, -0.86, 0.85)
    quadro(P, 1.68, Y, 0.86, 0.85)
    urto('banco', 1.35, 1.92, Y, Y + 1.0, -1.3, 1.3, r, col)
    P.asse(-0.15, 0.35, Y - 0.0, Y + 0.0 + 0.001, 0.8, 1.3, LEGNO_S)
    P.tornio(0.95, -0.75, [(0.03, Y), (0.03, Y + 0.6), (0.2, Y + 0.62), (0.21, Y + 0.68), (0.0, Y + 0.7)], MATTONE, 9)  # lo sgabello
    P.rett('x-', (1.9, Y + 1.83, 0.5), 0.3, 0.16, (0.7, 0.62, 0.42))
    lampada(P, U, 0.5, Y + 1.99, 0.0)
    scala(P, -5.55, D, X0 - 0.1, Y, -1.58, -0.82, 'scala', r, col)
    for a, b, n in (((X0, -Z), (x0, -Z), 's'), ((X0, Z), (x0, Z), 'd'), ((X0, Z), (X0, -0.78), 'p')):
        ringhiera(P, [(a[0], Y, a[1]), (b[0], Y, b[1])], 'ring_' + n, r, col, 0.9, 1.1, tono(CREMA, 0.95))
    # il fumaiolo grosso dietro la timoneria, coi tiranti; la manica, il salvagente
    fumaiolo(P, -1.75, Y, 0.55, 2.2, 0.42, NERO, MATTONE)
    urto('fumaiolo', -2.15, -1.35, Y, Y + 2.0, 0.2, 0.95, r, col)
    for a in ((-2.9, 1.55), (-2.9, -0.4), (-0.7, 1.55)):
        P.filo((-1.9, Y + 1.75, 0.55), (a[0], Y + 0.02, a[1]), 0.008, FERRO_S, 0.02, 3)
    manica(P, -2.6, Y, 1.25, 0.8, 0.12)
    salvagente(P, (-0.75, D + 1.35, Z + 0.08))
    P.giro([(0.9, Y + 2.1, 0), (0.85, Y + 4.4, 0)], 0.045, tono(LEGNO, 0.9), 7, r1=0.03)
    P.tubo((0.87, Y + 3.5, -0.7), (0.87, Y + 3.5, 0.7), 0.024, LEGNO, 5)
    for s, c in ((-1, (0.6, 0.1, 0.08)), (1, (0.1, 0.4, 0.2))):
        P.asse(0.79, 0.95, Y + 3.52, Y + 3.7, s * 0.68 - 0.07, s * 0.68 + 0.07, c)
        P.filo((0.87, Y + 4.2, 0), (0.4, Y + 2.1, s * 1.45), 0.006, FERRO_S, 0.02, 3)
    lampada(P, U, 0.85, Y + 4.4, 0.0, True, False)
    P.giro([(1.5, Y + 2.15, 0.9), (1.95, Y + 2.24, 0.9), (2.15, Y + 2.24, 0.9)], 0.05, OTTONE, 8, r1=0.13)  # la tromba
    # ---- a poppa: il gancio da traino sull'arco, la fune; a prua la bitta
    for z0 in (-0.75, 0.55):
        P.giro([(-4.3, D, z0), (-4.3, D + 0.75, z0 * 0.8)], 0.06, FERRO, 6)
    P.giro([(-4.3, D + 0.75, -0.6), (-4.3, D + 0.82, -0.1), (-4.3, D + 0.75, 0.44)], 0.06, FERRO, 6)
    P.giro([(-4.35, D + 0.5, -0.1), (-4.7, D + 0.46, -0.1), (-4.85, D + 0.56, -0.1), (-4.72, D + 0.66, -0.1)], 0.055, lambda p: misto(FERRO_S, RUGGINE, 0.6), 7)
    urto('gancio', -4.85, -4.2, D, D + 0.85, -0.85, 0.6, r, col)
    cima(P, -5.7, D, 0.1, 0.42, 4)
    fusto(P, 3.9, mezza(cs, 3.9)[1], 1.0, (0.35, 0.36, 0.2), 'fusto', r, col)
    bitta(P, 4.6, mezza(cs, 4.6)[1], 0.0, 'z')
    cima(P, 3.3, mezza(cs, 3.3)[1], -0.6, 0.34)
    P.asse(2.5, 3.1, D, D + 0.42, 0.3, 1.1, vernice(MATTONE, 0.8, 3), smusso=0.03)  # l'osteriggio
    urto('osteriggio', 2.5, 3.1, D, D + 0.42, 0.3, 1.1, r, col)
    ormeggio(P, (4.6, mezza(cs, 4.6)[1] + 0.3, 0.17), (5.9, 1.0, 3.08))
    ormeggio(P, (-5.0, D + 0.75, 2.2), (-6.6, 1.0, 3.08))
    chiudi(P, V, U, r, col, 'rimorchiatore')
    for n, a in {'porta': (X0 - 0.7, D, 0), 'timone': (0.8, Y, 0), 'cuccetta': (-0.6, D + 0.6, -1.1), 'passerella_s': (-3.9, D, -W / 2), 'passerella_d': (-3.9, D, W / 2)}.items():
        vuoto('punto_' + n, r, col, a)


# ============================================================ battello
def battello():
    P, V, U, r, col = nave('battello', 7200)
    L, W, D = 28.0, 6.5, 1.2
    cs = costole(L, W, D, 1.0, prua=0.21, poppa=0.13, punta=0.07, coda=0.72, sella=0.4, sella_da=0.84, sale=0.4, passo=0.6)
    scafo(P, cs, PANNA, fascia=(0.12, 0.38, BLU), forza=0.8, seme=21)
    ferite(P, cs, PANNA, 9, (-8.0, -3.0, 2.0, 5.0))
    tavole = lambda p: tono(misto(LEGNO_G, LEGNO, 0.5 + noise.noise(p * 0.7)), 0.72 + 0.12 * (math.floor(p.z / 0.9) % 2))
    coperta(P, cs, tavole, lamiere=0, r=r, col=col)
    for k in range(-13, 14):  # le fessure fra le tavole, a prua e a poppa
        for a, b in ((-13.6, -9.5), (8.3, 12.6)):
            z = k * 0.21
            x = [q for q in (a, a + (b - a) / 2, b) if mezza(cs, q)[0] > abs(z) + 0.12]
            if len(x) > 1:
                P.giro([(q, mezza(cs, q)[1] + 0.001, z) for q in x], 0.006, FERRO_S, 3, tappi=False)
    for s in (-1, 1):
        P.scritta('FLOAREA', 0.24, 'z+' if s > 0 else 'z-', (1.5, D - 0.25, s * 3.268), tono(BIANCO, 0.95))
    ringhiera(P, bordo(cs, -1, -13.85, 13.7), 'ring_s', r, col, 1.0)
    ringhiera(P, bordo(cs, 1, -13.85, -12.1), 'ring_da', r, col, 1.0)
    ringhiera(P, bordo(cs, 1, -10.3, 13.7), 'ring_db', r, col, 1.0)
    w = cs[0][1] - 0.09
    ringhiera(P, [(-13.88, D, -w), (-13.88, D, w)], 'ring_p', r, col, 1.0)
    # ---- il salone
    X0, X1, Z, h = -9.4, 8.2, 2.3, 2.3
    Y = D + h + 0.1
    fin = []
    for s in 'sd':
        for k in range(12):
            a = X0 + 0.35 + k * 1.42
            fin.append((s, a, a + 1.12, 0.95, 1.85))
    fin += [('davanti', -2.0, -0.95, 0.95, 1.85), ('davanti', 0.95, 2.0, 0.95, 1.85, 'vetro'), ('dietro', -2.0, -0.95, 0.95, 1.85, 'assi')]
    cabina(P, V, X0, X1, -Z, Z, D, h, CREMA, 'salone', r, col, dentro=(0.44, 0.31, 0.19), porte=[('dietro', -0.6, 0.6), ('davanti', -0.6, 0.6)], finestre=fin)
    pavimento(P, X0 + 0.08, X1 - 0.08, -Z + 0.08, Z - 0.08, D + 0.006, (0.33, 0.33, 0.3), (0.42, 0.39, 0.32), 0.55)
    # la biglietteria, dietro la porta di poppa: tre mezze pareti e lo sportello
    muro(P, 'z', 0.85, 0.91, -9.32, -7.5, D, D + 2.05, [(-8.9, -8.0, D + 1.0, D + 1.7)], vernice(LEGNO, 0.1, 1), 'biglietti_f', r, col)
    muro(P, 'x', -7.5, -7.44, 0.85, 1.35, D, D + 2.05, [], vernice(LEGNO, 0.1, 2), 'biglietti_l', r, col)
    P.asse(-8.95, -7.95, D + 0.96, D + 1.0, 0.72, 1.25, LEGNO_S)
    urto('biglietti_b', -8.95, -7.95, D + 0.94, D + 1.0, 0.72, 1.25, r, col)
    P.scritta('BILETE', 0.17, 'z-', (-8.45, D + 1.84, 0.842), tono(BIANCO, 0.9))
    P.tornio(-9.0, 1.85, [(0.16, D), (0.03, D + 0.03), (0.03, D + 0.45), (0.18, D + 0.47), (0.0, D + 0.49)], FERRO, 8)
    # le panche di doghe, in fila; una è finita contro il finestrino
    for i in range(6):
        x = -6.0 + i * 1.55
        for s in (-1, 1):
            if (i, s) in ((3, 1), (0, 1)):
                continue
            z0, z1 = sorted((s * 0.72, s * 2.18))
            for k in range(3):
                P.asse(x - 0.22 + k * 0.15, x - 0.09 + k * 0.15, D + 0.42, D + 0.45, z0, z1, tono(LEGNO_C, P.r.uniform(0.7, 0.95)))
                P.asse(x - 0.3 - k * 0.025, x - 0.275 - k * 0.025, D + 0.52 + k * 0.14, D + 0.63 + k * 0.14, z0, z1, tono(LEGNO_C, P.r.uniform(0.7, 0.95)))
            for z in (z0 + 0.12, z1 - 0.12):
                P.giro([(x + 0.18, D, z), (x + 0.18, D + 0.42, z), (x - 0.24, D + 0.42, z), (x - 0.35, D + 0.93, z)], 0.02, FERRO, 5)
                P.tubo((x - 0.24, D + 0.42, z), (x - 0.28, D, z), 0.02, FERRO, 5)
            urto(f'panca{i}{"s" if s < 0 else "d"}', x - 0.33, x + 0.22, D, D + 0.5, z0, z1, r, col)
    # dove manca una panca ci dorme qualcuno: materasso, coperta a scacchi, una tenda sul filo
    P.cuscino(-1.35, D + 0.1, 1.55, 1.85, 0.18, 0.85, lambda p: tono(TELA, 0.9 + 0.4 * noise.noise(p * 2.5)), (5, 1, 3), 0.12)
    P.telo(lambda u, v: (-1.75 + 1.4 * v, D + 0.22 + 0.04 * math.sin(u * 8 + v * 6), 1.98 - 0.86 * u), 5, 6, lambda u, v: MATTONE if (round(u * 5) + round(v * 6)) % 2 else CREMA)
    P.filo((-2.3, D + 1.95, 0.68), (-0.3, D + 1.95, 0.68), 0.006, FERRO)
    P.telo(lambda u, v: (-2.25 + 1.05 * u, D + 0.35 + 1.58 * v, 0.68 + 0.05 * math.sin(u * 22)), 12, 2, lambda u, v: tono((0.33, 0.38, 0.45), 0.85 + 0.25 * math.sin(u * 22)), doppio=True)
    valigia(P, -5.9, D + 0.02, 1.5, 0.3)
    # il bar: il banco di formica, gli sgabelli, lo scaffale dietro
    P.asse(5.0, 5.6, D, D + 1.0, -2.18, 0.8, vernice((0.4, 0.2, 0.15), 0.2, 6), n=(1, 1, 5))
    P.asse(4.9, 5.66, D + 1.0, D + 1.05, -2.2, 0.86, lambda p: tono((0.52, 0.46, 0.34), 0.95 + 0.3 * noise.noise(p * 3)), n=(1, 1, 6), smusso=0.0)
    urto('bar', 4.95, 5.62, D, D + 1.05, -2.2, 0.82, r, col)
    for z in (-1.7, -0.95, -0.2):
        P.tornio(4.5, z, [(0.17, D), (0.17, D + 0.02), (0.03, D + 0.04), (0.03, D + 0.4), (0.18, D + 0.41), (0.18, D + 0.45), (0.0, D + 0.46)], lambda p: MATTONE if p.y > D + 0.4 else FERRO, 9)
        if z < -0.5:
            urto(f'sgabello{-z:.0f}', 4.35, 4.65, D, D + 0.45, z - 0.15, z + 0.15, r, col)
    P.asse(7.75, 8.08, D, D + 0.85, -2.2, -0.8, LEGNO_S, n=(1, 1, 3))
    urto('retrobar', 7.72, 8.1, D, D + 0.85, -2.2, -0.8, r, col)
    for k in (1.2, 1.55):
        P.asse(7.86, 8.1, D + k, D + k + 0.03, -2.15, -0.8, LEGNO)
        for q in range(7):
            if P.r.random() < 0.75:
                bottiglia(P, 7.98, D + k + 0.03, -2.02 + q * 0.18, [(0.16, 0.25, 0.15), (0.35, 0.22, 0.12), (0.6, 0.6, 0.55)][q % 3], P.r.uniform(0.22, 0.3))
    cassa(P, 6.2, D, 1.85, 0.6, 0.45, 0.5, nome='casse_bar', r=r, col=col)
    cassa(P, 6.85, D, 1.9, 0.6, 0.45, 0.5, LEGNO_G, 0.15)
    P.asse(7.55, 8.08, D, D + 1.5, 1.35, 2.18, vernice(BIANCO, 0.5, 5, (D, 0.5)), n=(1, 3, 2), smusso=0.0)  # il frigo che non va
    P.asse(7.53, 7.55, D + 0.55, D + 0.57, 1.36, 2.17, FERRO)
    P.tubo((7.5, D + 0.7, 1.45), (7.5, D + 1.1, 1.45), 0.014, ZINCO, 5)
    urto('frigo', 7.53, 8.1, D, D + 1.5, 1.33, 2.2, r, col)
    for x in (-7.0, -1.0, 6.6):
        lampada(P, U, x, D + h - 0.02, 0.0, x != -1.0)
    lampada(P, U, X0 - 0.12, D + 2.1, 0.9)
    # ---- sopra: il ponte all'aperto e la timoneria
    tettoia(P, X0 - 0.15, X1 + 0.15, -Z - 0.15, Z + 0.15, D + h, (0.3, 0.36, 0.36), 'salone', r, col)
    scala(P, -12.1, D, X0 - 0.15, Y, -2.3, -1.5, 'scala', r, col)
    ringhiera(P, [(X0, Y, -1.42), (X0, Y, Z), (X1, Y, Z), (X1, Y, -Z), (X0, Y, -Z)], 'ring2', r, col, 1.0, 1.5)
    x0, x1, z = 3.5, 7.5, 1.5
    fin = [('davanti', -1.35 + k * 0.92, -0.5 + k * 0.92, 0.95, 1.7) for k in range(3)] + [(s, x0 + 0.3 + k * 1.2, x0 + 1.3 + k * 1.2, 0.95, 1.7) for s in 'sd' for k in range(3)]
    cabina(P, V, x0, x1, -z, z, Y, 2.0, CREMA, 'timoneria', r, col, dentro=(0.42, 0.29, 0.17), porte=[('dietro', -0.4, 0.4)], finestre=fin, tetto=BLU, sporge=0.18)
    pavimento(P, x0 + 0.08, x1 - 0.08, -z + 0.08, z - 0.08, Y + 0.006, LEGNO, tono(LEGNO, 0.85), 0.3)
    ruota(P, 6.7, Y, 0.0)
    quadro(P, 7.2, Y, 0.95, 0.85)
    quadro(P, 7.2, Y, -0.95, 0.85)
    urto('banco', 6.85, 7.42, Y, Y + 1.0, -1.4, 1.4, r, col)
    P.asse(3.65, 4.1, Y + 0.0, Y + 0.45, -1.4, 0.0 - 0.45, MATTONE, smusso=0.03)
    urto('divano', 3.6, 4.1, Y, Y + 0.45, -1.42, -0.45, r, col)
    lampada(P, U, 5.2, Y + 1.99, 0.0)
    fumaiolo(P, 1.6, Y, 0.0, 1.9, 0.5, CREMA, BLU)
    urto('fumaiolo', 1.05, 2.1, Y, Y + 1.8, -0.45, 0.45, r, col)
    for x, s in ((-7.6, 1), (-5.2, 1), (-2.8, 1), (-7.6, -1), (-2.8, -1)):  # panche di fuori, schiena contro schiena al bordo
        q = s * 1.75
        for k in range(3):
            P.asse(x - 0.85, x + 0.85, Y + 0.42, Y + 0.45, q - 0.2 + k * 0.14, q - 0.09 + k * 0.14, tono((0.5, 0.42, 0.3), P.r.uniform(0.75, 1)))
        P.asse(x - 0.85, x + 0.85, Y + 0.6, Y + 0.78, q + s * 0.25 - 0.015, q + s * 0.25 + 0.015, tono((0.5, 0.42, 0.3), 0.85))
        for d in (-0.7, 0.7):
            P.giro([(x + d, Y, q - s * 0.15), (x + d, Y + 0.42, q - s * 0.15), (x + d, Y + 0.42, q + s * 0.2), (x + d, Y + 0.82, q + s * 0.25)], 0.018, FERRO, 4)
            P.tubo((x + d, Y + 0.42, q + s * 0.2), (x + d, Y, q + s * 0.2), 0.018, FERRO, 4)
        urto(f'panca_su{x:.0f}{"s" if s < 0 else "d"}'.replace('-', 'm'), x - 0.85, x + 0.85, Y, Y + 0.5, *sorted((q - s * 0.2, q + s * 0.28)), r, col)
    P.telo(lambda u, v: (-6.4 + 2.4 * u, Y + 0.75 + 0.12 * math.sin(u * 5) * (1 - v) + 0.02, -1.35 - 0.75 * v), 6, 3, OLIVA, doppio=True)  # il telone sopra la roba
    cassa(P, -5.8, Y, -1.75, 0.8, 0.62, 0.6)
    cassa(P, -4.7, Y, -1.75, 0.8, 0.62, 0.6, LEGNO_G)
    urto('roba_su', -6.4, -4.0, Y, Y + 0.72, -2.12, -1.35, r, col)
    for x in (-6.0, 0.0, 6.0):
        for s in (-1, 1):
            salvagente(P, (x, Y + 0.55, s * (Z + 0.06)))
    P.giro([(4.6, Y + 2.1, 0), (4.55, Y + 4.0, 0)], 0.04, LEGNO, 6, r1=0.025)
    for i in range(16):  # le lampadine da ballo, quasi tutte spente
        t = i / 15
        P.filo((4.55 - 13.9 * t, Y + 3.9 - 2.2 * t, 0), (4.55 - 13.9 * min(1, t + 1 / 15), Y + 3.9 - 2.2 * min(1, t + 1 / 15), 0), 0.006, FERRO_S, 0.0, 1) if i < 15 else None
        q = Vector((4.55 - 13.9 * t, Y + 3.83 - 2.2 * t, 0))
        (U if i % 5 == 1 else V).palla(*q, 0.045, 0.06, 0.045, LUCE if i % 5 == 1 else (0.4, 0.33, 0.25), 6, 4)
    P.tubo((-9.35, Y, 0), (-9.35, Y + 1.75, 0), 0.03, FERRO, 5)
    # ---- a prua e a poppa
    bitta(P, 11.4, mezza(cs, 11.4)[1], 0.0, 'z')
    cima(P, 10.1, mezza(cs, 10.1)[1], 0.9, 0.34)
    sacchi(P, 9.6, mezza(cs, 9.6)[1], -1.35, 5, (0.45, 0.42, 0.36), 'sacchi', r, col)
    for s in (-1, 1):
        bitta(P, -13.0, D, s * 1.75)
        for x in (-7.5, -1.5, 4.5):
            gomma(P, x, D - 0.7, s * 3.25, s, 0.33, D)
    ormeggio(P, (11.4, mezza(cs, 11.4)[1] + 0.3, 0.17), (13.0, 1.0, 3.83))
    ormeggio(P, (-13.0, D + 0.3, 1.75), (-14.6, 1.0, 3.83))
    chiudi(P, V, U, r, col, 'battello')
    for n, a in {'porta': (X0 - 0.7, D, 0), 'salone': (-1, D, 0), 'timone': (6.3, Y, 0), 'scala': (-12.4, D, -1.9), 'passerella_s': (-11.2, D, -2.9), 'passerella_d': (-11.2, D, 2.9)}.items():
        vuoto('punto_' + n, r, col, a)


# ============================================================ nave-crociera
def crociera():
    P, V, U, r, col = nave('nave-crociera', 7300)
    L, W, D = 50.0, 10.0, 2.0
    cs = costole(L, W, D, 1.6, prua=0.18, poppa=0.1, punta=0.05, coda=0.74, sella=0.5, sella_da=0.9, sale=0.4, passo=0.8)
    scafo(P, cs, BIANCO, fascia=(0.3, 0.62, BLU), forza=0.95, seme=31)
    ferite(P, cs, BIANCO, 16, (-17.0, -12.0, -7.0, 0.0, 5.0, 10.0, 14.0))
    tavole = lambda p: tono(misto(LEGNO_G, LEGNO, 0.45 + noise.noise(p * 0.6)), 0.7 + 0.12 * (math.floor(p.z / 0.8) % 2))
    coperta(P, cs, tavole, lamiere=0, r=r, col=col)
    for s in (-1, 1):
        P.scritta('STEAUA NISTRULUI', 0.42, 'z+' if s > 0 else 'z-', (10.4, 1.0, s * 5.02), tono(BLU, 0.8))
        for k in range(18):  # gli oblò del ponte di sotto, chiusi
            x = -18.5 + k * 1.85
            if abs(x - 10.4) > 3.6:
                P.cerchio((x, 1.0, s * 5.0), 0.14, 0.028, RUGGINE, 'z', 4, 10)
                V.macchia('z+' if s > 0 else 'z-', (x, 1.0, s * 5.012), 0.14, 0.14, VETRO, 10, 0.0)
    ringhiera(P, bordo(cs, -1, -24.8, 7.0), 'ring_sa', r, col)
    ringhiera(P, bordo(cs, -1, 9.0, 24.3), 'ring_sb', r, col)
    ringhiera(P, bordo(cs, 1, -24.8, -3.8), 'ring_da', r, col)
    ringhiera(P, bordo(cs, 1, -2.2, 24.3), 'ring_db', r, col)
    w = cs[0][1] - 0.09
    ringhiera(P, [(-24.85, D, -w), (-24.85, D, w)], 'ring_p', r, col)
    # ---- il ponte delle cabine
    X0, X1, Z, h, C = -18.0, 16.0, 4.1, 2.3, 0.75
    Y2 = D + h + 0.12
    muri = [-17 + 4 * k for k in range(9)]
    centri = [a + 2 for a in muri[:-1]]
    cabina(P, V, X0, X1, -Z, Z, D, h, BIANCO, 'ponte1', r, col, dentro=(0.55, 0.49, 0.36), porte=[('dietro', -0.6, 0.6), ('davanti', -0.6, 0.6), ('s', -3.6, -2.4)],
           oblo=[(s, m + d) for m in centri for s in 'sd' for d in (-0.75, 0.75) if not (s == 's' and m == -3)])
    pavimento(P, X0 + 0.08, X1 - 0.08, -Z + 0.08, Z - 0.08, D + 0.006, LINO, tono(LINO, 0.9), 0.85)
    P.asse(X0 + 0.1, X1 - 0.1, D, D + 0.014, -0.5, 0.5, lambda p: misto(MOQUETTE, (0.3, 0.25, 0.2), 0.5 * max(0, 1 - abs(p.z) / 0.3) + 0.6 * noise.noise(p * 0.9)), n=(34, 1, 4))
    pannello = vernice((0.56, 0.42, 0.25), 0.12, 33, (D, 0.4))
    cam = lambda p: vernice((0.56, 0.5, 0.38), 0.25, 34, (D, 0.4))(p)
    for s in (-1, 1):
        n = 's' if s < 0 else 'd'
        t0, t1 = sorted((s * C, s * (C + 0.06)))
        muro(P, 'z', t0, t1, X0 + 0.08, X1 - 0.08, D, D + h, [(m - 0.42, m + 0.42, D, D + 1.95) for m in centri], lambda p: pannello(p) if abs(p.z) < C + 0.03 else cam(p), 'corr_' + n, r, col, 1.0)
        for a, b in zip([X0 + 0.1] + [m + 0.48 for m in centri], [m - 0.48 for m in centri] + [X1 - 0.1]):
            P.tubo((a, D + 0.95, s * (C - 0.05)), (b, D + 0.95, s * (C - 0.05)), 0.022, OTTONE, 5)  # il mancorrente
        z0, z1 = sorted((s * (C + 0.06), s * (Z - 0.08)))
        for a in muri:
            P.asse(a - 0.035, a + 0.035, D, D + h, z0, z1, cam, n=(1, 3, 4))
            urto(f'tram_{n}{a}'.replace('-', 'm'), a - 0.035, a + 0.035, D, D + h, z0, z1, r, col)
        for i, m in enumerate(centri):
            telaio(P, 'z', t0, t1, m - 0.42, m + 0.42, D, D + 1.95, LEGNO_S, 0.05, sotto=False)
            if m == -3:
                continue
            k = i * 2 + (s > 0)
            stanza(P, m, D, s, k, r, col)
            # la porta spalancata contro il muro, col numero
            zz = s * (C + 0.08)
            P.asse(m - 0.47, m - 0.43, D + 0.02, D + 1.93, *sorted((zz, zz + s * 0.8)), tono((0.42, 0.28, 0.16), P.r.uniform(0.8, 1.1)))
            P.tubo((m - 0.43, D + 0.98, zz + s * 0.7), (m - 0.36, D + 0.98, zz + s * 0.7), 0.018, OTTONE, 5)
            P.scritta(str(k + 1), 0.13, 'z-' if s > 0 else 'z+', (m + 0.56, D + 1.62, s * (C - 0.006)), OTTONE)
            vuoto(f'punto_cabina{k + 1}', r, col, (m - 0.1, D, s * 1.9))
    for x in (-16.0, -9.0, -1.0, 7.0, 14.6):
        lampada(P, U, x, D + h - 0.02, 0.0, x != 7.0)
    # il commissario di bordo (molo): scrivania, casellario delle chiavi; la cassaforte ce la mette il gioco (places.ts)
    tavolo(P, -2.3, D, 2.75, 0.8, 1.5, 0.76, LEGNO_S, 'scrivania', r, col)
    sedia(P, -1.55, D, 2.75, math.pi)
    P.asse(-4.0, -2.0, D + 1.15, D + 1.75, 3.9, 4.0, LEGNO)
    for a in range(7):
        for b in range(3):
            P.asse(-3.95 + a * 0.28, -3.72 + a * 0.28, D + 1.18 + b * 0.19, D + 1.34 + b * 0.19, 3.885, 3.9, LEGNO_S)
            if P.r.random() < 0.55:
                P.tubo((-3.84 + a * 0.28, D + 1.32 + b * 0.19, 3.87), (-3.84 + a * 0.28, D + 1.23 + b * 0.19, 3.87), 0.012, OTTONE, 4)
    armadietto(P, -1.6, -1.08, 3.4, 3.98, D, 1.7, 'x-', nome='schedario', r=r, col=col)
    P.rett('x+', (-4.95, D + 1.55, 1.9), 0.75, 0.5, (0.5, 0.55, 0.5))  # la carta del fiume
    P.macchia('x+', (-4.945, D + 1.55, 1.9), 0.3, 0.05, BLU, 9, 0.5)
    lampada(P, U, -3.0, D + h - 0.02, 2.5)
    vuoto('punto_commissario', r, col, (-3, D, 2))
    # la cambusa (lago): i fornelli, il lavello, le scansie, i sacchi; dalla porta di fianco si esce sul lago
    P.asse(-4.92, -4.25, D, D + 0.85, -2.9, -1.15, vernice(ZINCO, 0.5, 8), n=(1, 2, 3))
    P.asse(-4.93, -4.2, D + 0.85, D + 0.9, -2.95, -1.1, ZINCO)
    urto('fornelli', -4.95, -4.2, D, D + 0.9, -2.95, -1.1, r, col)
    for z in (-1.6, -2.1):
        P.cerchio((-4.55, D + 0.91, z), 0.13, 0.015, FERRO_S, 'y', 4, 10)
    P.tornio(-4.55, -2.1, [(0.15, D + 0.91), (0.16, D + 1.1), (0.13, D + 1.1), (0.12, D + 0.95), (0.0, D + 0.95)], (0.3, 0.38, 0.45), 12)
    P.asse(-4.9, -4.3, D + 1.5, D + 1.75, -2.4, -1.3, vernice(ZINCO, 0.8, 7))  # la cappa
    for y in (0.05, 0.6, 1.15, 1.7):
        P.asse(-1.55, -1.06, D + y, D + y + 0.03, -3.95, -1.3, tono(LEGNO, 0.9), n=(1, 1, 3))
        for q in range(9):
            if P.r.random() < 0.6 and not (y == 1.15 and q > 5):
                z = -3.75 + q * 0.28
                P.tornio(-1.3, z, [(0.085, D + y + 0.03), (0.085, D + y + 0.2), (0.0, D + y + 0.2)], [CREMA, MATTONE, ZINCO, VERDE][(q + round(y * 3)) % 4], 8)
    for x, z in ((-1.55, -3.95), (-1.06, -3.95), (-1.55, -1.3), (-1.06, -1.3)):
        P.tubo((x, D, z), (x, D + 1.85, z), 0.02, FERRO, 4)
    urto('scansie', -1.56, -1.05, D, D + 1.85, -3.96, -1.28, r, col)
    sacchi(P, -4.45, D, -3.5, 3, nome='sacchi_c', r=r, col=col)
    lampada(P, U, -3.0, D + h - 0.02, -2.5)
    vuoto('punto_cambusa', r, col, (-3, D, -2.2))
    lampada(P, U, -3.0, D + 2.17, -Z - 0.12)
    for x in (X0 - 0.12, X1 + 0.12):
        lampada(P, U, x, D + 2.17, 0.0)
    # ---- il salone, sopra
    tettoia(P, X0 - 0.15, X1 + 0.15, -Z - 0.15, Z + 0.15, D + h, (0.45, 0.43, 0.38), 'ponte1', r, col, 0.12)
    scala(P, -20.7, D, X0 - 0.15, Y2, 2.6, 3.5, 'scala_poppa', r, col)
    scala(P, 18.7, mezza(cs, 18.7)[1], X1 + 0.15, Y2, -3.1, -2.2, 'scala_prua', r, col)
    ringhiera(P, [(X0, Y2, 2.52), (X0, Y2, -Z), (X1, Y2, -Z), (X1, Y2, -3.16)], 'ring2a', r, col)
    ringhiera(P, [(X1, Y2, -2.12), (X1, Y2, Z), (X0, Y2, Z), (X0, Y2, 3.56)], 'ring2b', r, col)
    x0, x1, z, h2 = -16.0, 12.0, 3.4, 2.3
    Y3 = Y2 + h2 + 0.1
    fin = [(s, x0 + 0.4 + k * 1.95, x0 + 2.0 + k * 1.95, 0.75, 1.95) for s in 'sd' for k in range(14)]
    fin += [('davanti', a, a + 1.5, 0.75, 1.95) for a in (-2.6, 1.1)] + [('dietro', a, a + 1.5, 0.75, 1.95) for a in (-2.6, 1.1)]
    cabina(P, V, x0, x1, -z, z, Y2, h2, BIANCO, 'salone', r, col, dentro=(0.4, 0.2, 0.17), porte=[('dietro', -0.6, 0.6), ('davanti', -0.6, 0.6)], finestre=fin, stati=STATI + ('rotta', 'assi'))
    pavimento(P, x0 + 0.08, x1 - 0.08, -z + 0.08, z - 0.08, Y2 + 0.006, (0.46, 0.33, 0.19), (0.38, 0.26, 0.15), 0.8)
    salone(P, U, Y2, h2, r, col)
    tettoia(P, x0 - 0.15, x1 + 0.15, -z - 0.15, z + 0.15, Y2 + h2, (0.45, 0.43, 0.38), 'salone', r, col, buco=(-12.75, -9.2, -3.3, -2.35))
    scala(P, -9.1, Y2, -12.75, Y3, -3.25, -2.4, 'scala_dentro', r, col)
    ringhiera(P, [(-9.15, Y3, -2.3), (-12.75, Y3, -2.3)], 'ring_b1', r, col, 0.95)
    ringhiera(P, [(-9.15, Y3, -2.3), (-9.15, Y3, -3.3)], 'ring_b2', r, col, 0.95)
    # ---- la plancia, il fumaiolo, le scialuppe
    ringhiera(P, [(x1, Y3, 2.7), (x1, Y3, -z), (x0, Y3, -z), (x0, Y3, z), (x1, Y3, z)], 'ring3', r, col)
    a0, a1, z = 6.0, 11.5, 2.4
    fin = [('davanti', -2.25 + k * 0.92, -1.42 + k * 0.92, 0.95, 1.75) for k in range(5)] + [(s, a0 + 0.35 + k * 1.3, a0 + 1.4 + k * 1.3, 0.95, 1.75) for s in 'sd' for k in range(4)]
    cabina(P, V, a0, a1, -z, z, Y3, 2.1, BIANCO, 'plancia', r, col, dentro=(0.36, 0.42, 0.38), porte=[('dietro', -0.4, 0.4)], finestre=fin, tetto=(0.45, 0.43, 0.38), sporge=0.25)
    pavimento(P, a0 + 0.08, a1 - 0.08, -z + 0.08, z - 0.08, Y3 + 0.006, (0.26, 0.28, 0.27), (0.32, 0.33, 0.3), 0.6)
    ruota(P, 10.3, Y3, 0.0)
    for q in (-1.35, 1.35):
        quadro(P, 11.1, Y3, q, 1.7)
    urto('banco_p', 10.6, 11.4, Y3, Y3 + 1.0, -2.3, 2.3, r, col)
    tavolo(P, 7.0, Y3, 1.75, 1.4, 0.9, 0.85, LEGNO_S, 'carte', r, col)
    P.rett('y+', (7.0, Y3 + 0.856, 1.75), 0.6, 1.0, (0.6, 0.55, 0.42), 0.1)
    P.tornio(9.4, 0.9, [(0.2, Y3), (0.04, Y3 + 0.04), (0.04, Y3 + 0.6), (0.24, Y3 + 0.62), (0.25, Y3 + 0.7), (0.0, Y3 + 0.72)], MOQUETTE, 10)
    lampada(P, U, 8.6, Y3 + 2.09, 0.0)
    pioli(P, x1 + 0.28, Y2, Y3 + 0.05, 3.05)
    for q in (2.75, 3.35):
        P.giro([(x1 + 0.28, Y3, q), (x1 + 0.28, Y3 + 0.9, q), (x1 - 0.15, Y3 + 0.88, q)], 0.02, ZINCO, 5)
    fumaiolo(P, -4.0, Y3, 0.0, 3.2, 0.95, BIANCO, BLU)
    urto('fumaiolo', -4.95, -3.05, Y3, Y3 + 3.0, -0.8, 0.8, r, col)
    for x, q in ((-7.0, 1.6), (-7.0, -1.4), (3.4, 0.0)):
        manica(P, x, Y3, q, 1.1, 0.17)
    for s in (-1, 1):  # le scialuppe sulle gru: una scoperchiata
        scialuppa(P, 1.0, Y3 + 0.45, s * 2.35, s, r, col)
    P.giro([(8.8, Y3 + 2.2, 0), (8.7, Y3 + 6.0, 0)], 0.06, BIANCO, 7, r1=0.035)
    P.tubo((8.75, Y3 + 4.4, -1.1), (8.75, Y3 + 4.4, 1.1), 0.03, BIANCO, 5)
    for s in (-1, 1):
        P.filo((8.72, Y3 + 5.7, 0), (6.3, Y3 + 2.25, s * 2.2), 0.008, FERRO_S, 0.03, 3)
    P.filo((8.7, Y3 + 5.9, 0), (-15.8, Y3 + 1.0, 0), 0.008, FERRO_S, 0.5, 8)
    lampada(P, U, 8.7, Y3 + 6.0, 0.0, True, False)
    P.giro([(9.8, Y3 + 2.25, -1.2), (10.3, Y3 + 2.36, -1.2), (10.6, Y3 + 2.36, -1.2)], 0.06, OTTONE, 8, r1=0.17)
    for x in (-13.0, -5.0, 3.0, 11.0):
        for s in (-1, 1):
            salvagente(P, (x, Y2 + 0.55, s * (Z + 0.07)))
    # ---- a prua l'argano, a poppa la bandiera e la roba dell'equipaggio
    d = mezza(cs, 21.6)[1]
    P.asse(21.0, 22.2, d, d + 0.14, -0.8, 0.8, FERRO_S)
    P.tubo((21.6, d + 0.55, -0.75), (21.6, d + 0.55, 0.75), 0.25, lambda p: misto(FERRO, RUGGINE, 0.5 + noise.noise(p * 3)), 12)
    for q in (-0.8, 0.8):
        P.cerchio((21.6, d + 0.55, q), 0.38, 0.05, FERRO_S, 'z', 5, 14)
        P.asse(21.5, 21.7, d + 0.1, d + 0.55, q - 0.05, q + 0.05, FERRO)
    urto('argano', 21.1, 22.1, d, d + 0.95, -0.85, 0.85, r, col)
    for s in (-1, 1):
        bitta(P, 20.4, mezza(cs, 20.4)[1], s * 2.6)
        bitta(P, -23.6, D, s * 3.2)
    cima(P, 19.9, mezza(cs, 19.9)[1], 1.2, 0.42, 4)
    ormeggio(P, (20.4, mezza(cs, 20.4)[1] + 0.3, 2.6), (22.4, 1.0, 5.58), 0.045)
    ormeggio(P, (-23.6, D + 0.3, 3.2), (-25.6, 1.0, 5.58), 0.045)
    P.tubo((-24.6, D, 0), (-24.9, D + 3.4, 0), 0.035, BIANCO, 6)
    P.telo(lambda u, v: (-24.86 - 0.12 * v + 0.0 - 0.02 * math.sin(u * 5), D + 2.5 + 0.75 * v - 0.3 * u, 0.02 + 1.05 * u + 0.0), 6, 3, lambda u, v: tono([(0.16, 0.22, 0.4), (0.6, 0.5, 0.2), (0.5, 0.15, 0.13)][min(2, int(u * 2.99))], 0.85), doppio=True, quadri=True)
    cassa(P, -23.0, D, -1.6, 0.9, 0.7, 0.8, nome='cassa_p', r=r, col=col)
    cassa(P, -22.95, D + 0.7, -1.55, 0.6, 0.4, 0.55, LEGNO_G, 0.3)
    fusto(P, -23.1, D, -0.7, nome='fusto_p', r=r, col=col)
    panni(P, (-18.2, D + 2.0, -3.0), (-24.6, D + 1.9, -1.0), 8)
    for x in (-14.0, -6.0, 3.0, 15.6):
        for s in (-1, 1):
            gomma(P, x, 1.05, s * 5.0, s, 0.42, D)
    chiudi(P, V, U, r, col, 'nave-crociera')
    for n, a in {'corridoio': (0, D, 0), 'plancia': (9.5, Y3, 0), 'passerella_s': (-3, D, -W / 2), 'passerella_d': (-3, D, W / 2)}.items():
        vuoto('punto_' + n, r, col, a)


def stanza(P, m, y, s, k, r, col):
    """una cabina abitata o svaligiata: m il centro, s il lato. Il piano del letto (dove sta la roba) è a z ±3,55, y + 0,64"""
    a, b = m - 2, m + 2
    z0, z1 = sorted((s * 3.15, s * 3.98))
    c = [(0.42, 0.2, 0.17), (0.25, 0.32, 0.42), (0.33, 0.36, 0.24), (0.48, 0.38, 0.2)][k % 4]
    cuccetta(P, a + 0.12, a + 2.12, z0, z1, y, c, f'letto{k}', r, col, sopra=k % 3 == 1)
    armadietto(P, b - 0.55, b - 0.06, *sorted((s * 2.35, s * 3.05)), y, 1.85, 'x-', (0.42, 0.3, 0.18), k % 4 == 2, f'armadio{k}', r, col)
    # il lavandino con lo specchio, vicino alla porta
    P.asse(b - 0.5, b - 0.05, y + 0.74, y + 0.86, *sorted((s * 1.15, s * 1.65)), tono(BIANCO, 0.95), smusso=0.03)
    P.tubo((b - 0.25, y, s * 1.4), (b - 0.25, y + 0.74, s * 1.4), 0.03, ZINCO, 5)
    P.giro([(b - 0.07, y + 1.0, s * 1.4), (b - 0.22, y + 1.02, s * 1.4), (b - 0.24, y + 0.95, s * 1.4)], 0.014, OTTONE, 5)
    P.rett('x-', (b - 0.045, y + 1.45, s * 1.4), 0.36, 0.45, (0.5, 0.55, 0.55))
    urto(f'lavandino{k}', b - 0.5, b - 0.05, y, y + 0.86, *sorted((s * 1.15, s * 1.65)), r, col)
    if k % 2:
        tavolo(P, a + 0.42, y, s * 1.75, 0.6, 0.8, 0.72, nome=f'tavolino{k}', r=r, col=col)
        bottiglia(P, a + 0.32, y + 0.72, s * 1.6)
    else:
        P.asse(a + 0.06, a + 0.5, y, y + 0.72, *sorted((s * 1.4, s * 2.1)), (0.4, 0.28, 0.17), n=(1, 1, 1))
        for q in (0.22, 0.46):
            P.asse(a + 0.5, a + 0.51 + (0.14 if k % 6 == 0 and q > 0.3 else 0), y + q - 0.09, y + q + 0.09, *sorted((s * 1.45, s * 2.05)), (0.5, 0.36, 0.22))
        urto(f'cassettone{k}', a + 0.06, a + 0.52, y, y + 0.72, *sorted((s * 1.4, s * 2.1)), r, col)
    if k % 4 == 0:
        valigia(P, m + 0.7, y + 0.01, s * 3.4, 1.4)
    elif k % 4 == 1:
        sedia(P, a + 1.0, y, s * 2.1, 2.6 * s, a_terra=k % 3 == 0)
    elif k % 4 == 2:  # i vestiti per terra
        for q in range(3):
            P.cuscino(m + 0.3 + q * 0.3, y + 0.04, s * (2.6 + 0.3 * (q % 2)), 0.4, 0.09, 0.3, [(0.3, 0.34, 0.42), (0.55, 0.5, 0.4), (0.4, 0.18, 0.18)][q], (3, 1, 3), 0.5, gira=(0, q, 0))
    else:
        panni(P, (a + 0.1, y + 1.95, s * 2.7), (b - 0.6, y + 1.95, s * 2.7), 3)


def salone(P, U, y, h, r, col):
    """il ristorante delle crociere: i tavoli tondi coi tovaglioli, il palco col pianoforte, il buffet; si passa in mezzo"""
    n = 0
    for x in (-7.2, -4.2, -1.2, 1.8):
        for s in (-1, 1):
            n += 1
            z = s * 2.15
            if n == 1:  # il primo sta sulla strada della scala: rovesciato contro la parete
                continue
            P.tornio(x, z, [(0.24, y), (0.05, y + 0.05), (0.05, y + 0.7), (0.55, y + 0.71), (0.56, y + 0.75), (0.0, y + 0.755)], LEGNO, 14)
            if n % 3:  # la tovaglia macchiata
                orlo = lambda u, v, x=x, z=z: (x + (0.02 + 0.6 * min(1, v * 1.5)) * math.cos(-2 * math.pi * u), y + 0.765 - max(0, v - 0.66) * (0.85 + 0.25 * math.sin(u * 25)), z + (0.02 + 0.6 * min(1, v * 1.5)) * math.sin(-2 * math.pi * u))
                P.telo(orlo, 16, 3, lambda u, v: tono((0.66, 0.6, 0.48), 0.9 + 0.2 * math.sin(u * 25)), doppio=True)
            urto(f'tavolo{n}', x - 0.45, x + 0.45, y, y + 0.76, z - 0.45, z + 0.45, r, col)
            for a in range(3):
                q = a * 2.1 + n
                sedia(P, x + 0.85 * math.cos(q), y, z + 0.78 * math.sin(q), math.pi - q, MOQUETTE, a_terra=(n + a) % 5 == 0)
    # il palco a poppa, dalla parte del molo: il pianoforte verticale scordato e le casse
    P.asse(-15.9, -13.0, y, y + 0.2, 0.95, 3.3, LEGNO_S, n=(3, 1, 3))
    urto('palco', -15.9, -13.0, y, y + 0.2, 0.95, 3.3, r, col)
    P.asse(-15.6, -14.1, y + 0.2, y + 1.4, 2.7, 3.25, tono(LEGNO_S, 0.75), n=(2, 2, 1), smusso=0.0)
    P.asse(-15.6, -14.1, y + 0.85, y + 0.93, 2.42, 2.7, tono(LEGNO_S, 0.75))
    for k in range(24):
        P.asse(-15.52 + k * 0.058, -15.47 + k * 0.058, y + 0.93, y + 0.945, 2.44, 2.66, tono(BIANCO, 0.95))
        if k % 7 not in (2, 6):
            P.asse(-15.485 + k * 0.058, -15.455 + k * 0.058, y + 0.945, y + 0.965, 2.52, 2.66, FERRO_S)
    urto('piano', -15.6, -14.1, y + 0.2, y + 1.4, 2.42, 3.25, r, col)
    for x in (-15.55, -13.4):
        P.asse(x - 0.22, x + 0.22, y + 0.2, y + 1.1, 1.05, 1.4, FERRO_S)
        P.macchia('z-', (x, y + 0.5, 1.045), 0.16, 0.16, (0.25, 0.22, 0.18), 12, 0.02)
        urto(f'cassa_audio{x:.0f}'.replace('-', 'm'), x - 0.22, x + 0.22, y + 0.2, y + 1.1, 1.05, 1.4, r, col)
    # il buffet a prua
    P.asse(7.0, 10.6, y, y + 0.95, -3.25, -2.6, vernice(LEGNO_S, 0.1, 4), n=(4, 1, 1))
    P.asse(6.95, 10.65, y + 0.95, y + 1.0, -3.3, -2.52, tono(BIANCO, 0.8), n=(5, 1, 1))
    urto('buffet', 6.95, 10.65, y, y + 1.0, -3.3, -2.52, r, col)
    for k in range(4):
        P.tornio(7.5 + k * 0.22, -2.95, [(0.1, y + 1.0), (0.13, y + 1.02 + 0.03 * (k % 3)), (0.0, y + 1.02 + 0.03 * (k % 3))], BIANCO, 10)
    P.asse(7.2, 9.0, y, y + 0.5, 2.55, 3.25, MOQUETTE, smusso=0.05)  # il divano rosso
    P.asse(7.2, 9.0, y + 0.45, y + 0.95, 3.05, 3.28, MOQUETTE, smusso=0.05)
    urto('divano', 7.2, 9.0, y, y + 0.5, 2.55, 3.28, r, col)
    urto('schienale', 7.2, 9.0, y + 0.5, y + 0.95, 3.05, 3.28, r, col)
    for x in (-11.0, -3.0, 5.0):  # i lampadari, uno solo ha ancora le lampadine
        P.tubo((x, y + h, 0), (x, y + h - 0.2, 0), 0.02, OTTONE, 5)
        P.cerchio((x, y + h - 0.25, 0), 0.32, 0.022, OTTONE, 'y', 5, 14)
        for a in range(5):
            q = a * 2 * math.pi / 5
            (U if x == -3.0 and a != 2 else P).palla(x + 0.32 * math.cos(q), y + h - 0.2, 0.32 * math.sin(q), 0.035, 0.055, 0.035, LUCE if x == -3.0 and a != 2 else (0.4, 0.4, 0.36), 6, 4)
    for x in (-8.7, 4.6):  # le tende rosse, mezze strappate
        for s in (-1, 1):
            P.telo(lambda u, v, x=x, s=s: (x + 0.5 * u, y + 0.35 + (0.3 if s > 0 else 0) * u + (1.75 - (0.3 if s > 0 else 0) * u) * v, s * (3.27 - 0.03 * math.sin(u * 20))), 8, 2, lambda u, v: tono(MOQUETTE, 1 + 0.2 * math.sin(u * 20)), doppio=True)


def scialuppa(P, x, y, z, s, r, col):
    """la lancia di salvataggio sulle selle, con le due gru; quella verso il lago ha il telo"""
    c = vernice((0.62, 0.34, 0.12), 0.6, z)
    giri = []
    for i in range(9):
        t = i / 8 * 2 - 1
        w, f = 0.68 * (1 - abs(t) ** 2.6) + 0.03, 0.62 * (1 - 0.35 * abs(t) ** 3)
        giri.append([(x + t * 2.1, y + 0.62 + 0.14 * t * t - (f if abs(q) < 0.01 else f * (1 - abs(q) ** 2.2)), z + q * w) for q in (-1, -0.8, -0.45, 0, 0.45, 0.8, 1)])
    v = [p for g in giri for p in g]
    f = [(i * 7 + j, (i + 1) * 7 + j, (i + 1) * 7 + j + 1, i * 7 + j + 1) for i in range(8) for j in range(6)]
    P.facce(v, f, c)
    P.facce([Vector(p) + Vector((0, 0.012, 0)) for p in v], [q[::-1] for q in f], tono(LEGNO, 0.8))
    for e in (0, 6):
        P.giro([g[e] for g in giri], 0.03, LEGNO, 5)
    if s < 0:
        P.telo(lambda q, u: (x - 2.05 + 4.1 * q, y + 0.74 + 0.2 * math.sin(math.pi * u) - 0.05 * math.sin(q * 15) * math.sin(math.pi * u), z + (0.5 - u) * 1.45 * (1 - abs(q * 2 - 1) ** 2.6 * 0.9)), 10, 6, OLIVA, doppio=True)
    else:
        for k in (-0.9, 0.0, 0.9):
            P.asse(x + k - 0.12, x + k + 0.12, y + 0.4, y + 0.43, z - 0.55, z + 0.55, LEGNO)
    for d in (-1.3, 1.3):
        P.asse(x + d - 0.06, x + d + 0.06, y - 0.45, y + 0.12, z - 0.4, z + 0.4, vernice(FERRO, 0.8, d))
        P.giro([(x + d, y - 0.45, z - s * 0.75), (x + d, y + 1.1, z - s * 0.75), (x + d, y + 1.5, z - s * 0.4), (x + d, y + 1.45, z)], 0.055, vernice(BIANCO, 0.8, d), 7)
        P.filo((x + d, y + 1.42, z), (x + d, y + 0.75, z), 0.014, CORDA, 0, 1)
    urto('scialuppa_' + ('s' if s < 0 else 'd'), x - 2.0, x + 2.0, y - 0.45, y + 0.8, z - 0.65, z + 0.65, r, col)


# ============================================================ pontone
def pontone():
    P, V, U, r, col = nave('pontone', 7400)
    L, W, D = 12.0, 8.0, 1.25
    cs = costole(L, W, D, 0.8, prua=0.05, poppa=0.05, punta=0.97, coda=0.97)
    scafo(P, cs, VERDE, quadro=True, forza=1.1, seme=41)
    ferite(P, cs, VERDE, 4, (-3.0, 3.5))
    coperta(P, cs, lamiera((0.29, 0.28, 0.25), 43), lamiere=3.0, r=r, col=col)
    # ---- la baracca di lamiera ondulata, montata con quello che c'era
    X0, X1, Z0, Z1, h = -5.2, -1.2, -3.6, 0.0, 2.15
    cabina(P, V, X0, X1, Z0, Z1, D, h, (0.44, 0.44, 0.4), 'baracca', r, col, dentro=(0.42, 0.33, 0.22), porte=[('davanti', -2.2, -1.4)], finestre=[('d', -4.4, -3.4, 0.95, 1.6, 'nastro'), ('davanti', -0.95, -0.35, 1.0, 1.5, 'cartone')])
    for i in range(20):  # l'ondulato, a fogli di colore diverso
        x = X0 + 0.05 + i * 0.2
        c = [(0.42, 0.43, 0.4), (0.27, 0.35, 0.36), (0.42, 0.43, 0.4), (0.45, 0.28, 0.17)][i // 5]
        for z, buca in ((Z0 - 0.02, False), (Z1 + 0.02, -4.55 < x < -3.25)):
            for a, b in ([(D, D + 0.88), (D + 1.66, D + h)] if buca else [(D, D + h)]):
                P.tubo((x, a, z), (x, b, z), 0.05, vernice(c, 0.9, i // 5), 5)
    for i in range(23):
        z = Z0 - 0.2 + i * 0.18
        P.tubo((X0 - 0.25, D + h + 0.1, z), (X1 + 0.6, D + h + 0.22 - 0.0, z), 0.05, vernice([ZINCO, RUGGINE, ZINCO][i // 8], 1.0, i // 8), 5)
    P.asse(X0 - 0.15, X1 + 0.5, D + h, D + h + 0.05, Z0 - 0.15, Z1 + 0.15, LEGNO_G)
    urto('baracca_tetto', X0, X1, D + h, D + h + 0.2, Z0, Z1, r, col)
    for x, z in ((-4.4, -2.9), (-2.0, -0.6), (-3.1, -1.7)):
        P.cerchio((x, D + h + 0.36, z), 0.27, 0.1, GOMMA, 'y', 6, 12)
    pavimento(P, X0 + 0.08, X1 - 0.08, Z0 + 0.08, Z1 - 0.08, D + 0.006, LEGNO_G, tono(LEGNO_G, 0.8), 0.33)
    anta(7403, X1, D, -2.2, (0.3, 0.38, 0.4), r, col)
    cuccetta(P, -5.08, -3.2, -3.48, -2.65, D, (0.33, 0.36, 0.24), 'branda', r, col)
    P.asse(-5.08, -4.45, D + 0.82, D + 0.87, -1.75, -0.25, LEGNO, n=(1, 1, 3))  # il banco col motore smontato
    for z in (-1.65, -0.35):
        P.asse(-5.0, -4.93, D, D + 0.82, z - 0.04, z + 0.04, LEGNO_S)
        P.asse(-4.55, -4.48, D, D + 0.82, z - 0.04, z + 0.04, LEGNO_S)
    urto('banco', -5.1, -4.42, D, D + 0.87, -1.78, -0.22, r, col)
    P.tornio(-4.8, -0.65, [(0.11, D + 0.87), (0.13, D + 1.0), (0.09, D + 1.12), (0.0, D + 1.13)], MATTONE, 9)
    stufa(P, -1.65, D, -3.15, D + h + 0.2, 'stufa', r, col)
    P.palla(-3.0, D + 0.12, -0.75, 0.5, 0.16, 0.4, (0.24, 0.31, 0.26), 11, 5)  # la rete da rammendare
    P.tornio(-3.7, -0.75, [(0.17, D), (0.19, D + 0.42), (0.0, D + 0.43)], LEGNO, 9)
    lampada(P, U, -3.2, D + h - 0.02, -1.7)
    lampada(P, U, X1 + 0.12, D + h - 0.1, -1.1)
    # ---- fuori: la tettoia del pesce, le reti sui pali, i motori fuoribordo sul cavalletto, la barca capovolta
    for x in (0.6, 5.2):
        P.tubo((x, D, 3.1), (x, D + 2.3, 3.1), 0.045, LEGNO_G, 6)
    P.filo((0.6, D + 2.2, 3.1), (5.2, D + 2.2, 3.1), 0.018, CORDA, 0.12, 8, 4)
    rete = lambda u, v: (0.75 + 4.3 * u, D + 0.55 + 0.3 * math.sin(u * 7) ** 2 + (1.55 - 0.3 * math.sin(u * 7) ** 2 - 0.12 * math.sin(math.pi * u)) * v, 3.1 + 0.05 * math.sin(u * 17 + v * 3))
    for i in range(25):
        P.giro([rete(i / 24, k / 3) for k in range(4)], 0.007, (0.24, 0.33, 0.28), 3, tappi=False)
    for k in range(7):
        P.giro([rete(i / 12, k / 6) for i in range(13)], 0.007, (0.24, 0.33, 0.28), 3, tappi=False)
    for i in range(9):
        P.palla(*(Vector(rete((i + 0.5) / 9, 1)) + Vector((0, 0.02, 0))), 0.06, 0.05, 0.05, (0.6, 0.36, 0.13), 6, 4)
    for x in (-0.1, 1.9):  # il cavalletto
        P.giro([(x, D, -3.65), (x, D + 0.8, -3.4), (x, D, -3.1)], 0.035, LEGNO_G, 5)
    P.asse(-0.25, 2.05, D + 0.76, D + 0.86, -3.45, -3.35, LEGNO)
    for x, c in ((0.35, (0.25, 0.32, 0.42)), (1.35, MATTONE)):
        P.cuscino(x, D + 1.02, -3.4, 0.24, 0.32, 0.42, vernice(c, 0.5, x), (2, 2, 2), 0.35)
        P.giro([(x, D + 0.88, -3.28), (x, D + 0.3, -3.24), (x, D + 0.2, -3.2)], 0.045, FERRO, 6)
        for a in range(3):
            P.asse(x - 0.03 + 0.09 * math.cos(a * 2.1), x + 0.03 + 0.09 * math.cos(a * 2.1), D + 0.15 + 0.09 * math.sin(a * 2.1), D + 0.23 + 0.09 * math.sin(a * 2.1), -3.13, -3.11, ZINCO)
    urto('cavalletto', -0.25, 2.05, D, D + 1.1, -3.7, -3.1, r, col)
    giri = []
    for i in range(11):
        t = i / 10 * 2 - 1
        w = 0.62 * (1 - max(0, t) ** 2.4) * (0.9 if t < -0.9 else 1) + 0.02
        giri.append([(3.9 + t * 1.75, D + 0.1 + 0.44 * (1 - abs(q) ** 2.5) * (1 - 0.3 * max(0, t)), -1.35 + q * w) for q in (-1, -0.85, -0.5, 0, 0.5, 0.85, 1)])
    v = [p for g in giri for p in g]
    P.facce(v, [(i * 7 + j, i * 7 + j + 1, (i + 1) * 7 + j + 1, (i + 1) * 7 + j) for i in range(10) for j in range(6)], vernice((0.26, 0.38, 0.42), 0.35, 2))
    P.facce(giri[0], [tuple(range(7))], LEGNO)
    for e in (0, 6):
        P.giro([g[e] for g in giri], 0.028, LEGNO, 5)
    P.giro([(q[3][0], q[3][1] + 0.02, q[3][2]) for q in giri], 0.03, LEGNO_S, 4)
    urto('barca', 2.2, 5.6, D, D + 0.5, -1.95, -0.75, r, col)
    for k in range(5):  # le cassette del pesce
        x, z, y = 0.3 + 0.62 * (k % 2) + 0.05 * k, 1.35 + 0.5 * (k // 2 % 2), D + 0.24 * (k // 4)
        P.asse(x - 0.28, x + 0.28, y, y + 0.02, z - 0.2, z + 0.2, tono(LEGNO_G, 0.8))
        for s in (-1, 1):
            for q in (0.05, 0.14):
                P.asse(x - 0.28, x + 0.28, y + q, y + q + 0.07, z + s * 0.2 - 0.008, z + s * 0.2 + 0.008, tono(LEGNO_G, P.r.uniform(0.8, 1.15)))
                P.asse(x + s * 0.28 - 0.008, x + s * 0.28 + 0.008, y + q, y + q + 0.07, z - 0.2, z + 0.2, tono(LEGNO_G, P.r.uniform(0.8, 1.15)))
    urto('cassette', 0.0, 1.4, D, D + 0.35, 1.12, 2.08, r, col)
    fusto(P, -4.9, D, 0.9, (0.45, 0.32, 0.14), 'fusto1', r, col)
    fusto(P, -4.25, D, 0.95, BLU, 'fusto2', r, col)
    cassa(P, -4.6, D, 2.2, 1.0, 0.65, 0.8, LEGNO_G, 0.1, 'cassa1', r, col)
    for x in (-5.4, 5.4):
        for s in (-1, 1):
            bitta(P, x, D, s * 3.6)
    for x in (-3.4, 3.4):
        for s in (-1, 1):
            gomma(P, x, D - 0.42, s * 4.0, s, 0.32, D)
    ormeggio(P, (5.4, D + 0.3, 3.6), (6.6, 1.0, 4.58))
    ormeggio(P, (-5.4, D + 0.3, 3.6), (-6.6, 1.0, 4.58))
    chiudi(P, V, U, r, col, 'pontone')
    for n, a in {'porta': (X1 + 0.6, D, -1.8), 'branda': (-4.2, D + 0.6, -3.05), 'passerella_s': (-0.6, D, -W / 2), 'passerella_d': (-0.6, D, W / 2)}.items():
        vuoto('punto_' + n, r, col, a)


# ============================================================ passerella-molo
PASSERELLE = {'nave': (4.4, 0.8), 'rimorchiatore': (2.6, 0.4), 'chiatta': (2.4, 0.2), 'battello': (1.8, 0.0), 'pontone': (1.8, 0.05)}


def passerella_molo():
    for i, (v, r, col) in enumerate(radici('passerella-molo', tuple(PASSERELLE))):
        L, H = PASSERELLE[v]
        P = Pezzo(7500 + i, 0.8, terra=False)
        W, a = 0.6, math.atan2(-H, L)
        y = lambda x, su=0.0: su - H * x / L
        for s in (-1, 1):
            P.giro([(-0.05, y(0, -0.06), s * W), (L, y(L, -0.02), s * W)], 0.05, lambda p: misto(FERRO, RUGGINE, 0.6 + noise.noise(p * 2)), 6)
        n = round(L / 0.24)
        for k in range(n):  # assi di recupero, coi listelli per non scivolare
            x, j = (k + 0.5) * L / n, P.r.uniform(-0.05, 0.05)
            P.asse(x - 0.108, x + 0.108, y(x, -0.045), y(x, -0.005), -W + j, W + j, tono(P.r.choice((LEGNO, LEGNO_C, LEGNO_G)), P.r.uniform(0.7, 1.0)), gira=(0, 0, a), storta=0.006)
            if k % 2:
                P.asse(x - 0.02, x + 0.02, y(x, -0.005), y(x, 0.014), -W + 0.12, W - 0.12, LEGNO_S, gira=(0, 0, a))
        m = 4 if L > 3 else 3 if L > 2.1 else 2
        for s in (-1, 1):
            pts = []
            for k in range(m):
                x = 0.12 + k * (L - 0.3) / (m - 1)
                q = (x + P.r.uniform(-0.04, 0.04), y(x, 0.95), s * (W + 0.02))
                P.tubo((x, y(x, -0.05), s * (W + 0.02)), q, 0.021, lambda p: misto(ZINCO, RUGGINE, 0.3 + noise.noise(p * 3)), 5)
                pts.append(q)
            for p, q in zip(pts, pts[1:]):
                P.filo(p, q, 0.017, CORDA, 0.12, 5, 4)
        P.fai('passerella', r, col, 0.5)
        cols_box('col_passerella', (L / 2, -H / 2 - 0.05, 0.0), (math.hypot(L, H), 0.1, 2 * W), r, col, rz=a)


ASSETS = {'chiatta': chiatta, 'rimorchiatore': rimorchiatore, 'battello': battello, 'nave-crociera': crociera, 'pontone': pontone, 'passerella-molo': passerella_molo}
