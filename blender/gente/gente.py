# Tutta la gente del gioco (docs/assets.md, «Persone e animali»): un modello solo per ogni personaggio, con le ossa
# dentro. In piedi, seduto, a letto, sul divano, legato o a terra il modello è sempre questo: cambiano solo le ossa
# (client/src/assets/gente.ts). Zio Tolea e il milite non sono qui: restano i loro modelli di prima.
#   blender -b --factory-startup --python blender/gente/gente.py -- [chi …] [--foto cartella] [--niente-file]
# Senza nomi li rifà tutti. Ogni personaggio finisce in blender/<id>/<id>[-<variante>].glb; tutti insieme, con le
# ossa da muovere, in blender/gente/gente.blend. Con --foto scatta le prove (davanti, dietro, seduto, a letto).
import math, os, sys
QUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, QUI)
sys.dont_write_bytecode = True
import bpy
from mathutils import Matrix, Vector
from corpo import *
from anatomia import *
from vestiti import *

RED, GOLD, STEEL = (0.75, 0.13, 0.13), (0.85, 0.67, 0.27), (0.62, 0.63, 0.66)
WOOD, LEATHER = (0.45, 0.3, 0.17), (0.3, 0.18, 0.1)
JEANS_ORLO = 0.006
FIORI = [(0.95, 0.93, 0.88), (0.9, 0.35, 0.4), (0.95, 0.8, 0.35)]
GRIGIO_BAFFI = (0.8, 0.79, 0.75)
TUTTI = {}


def chi(nome, sc=1.0, **s):
    def deco(f):
        TUTTI[nome] = (sc, s, f)
        return f
    return deco


def pantaloni(B, cinta=(0.16, 0.11, 0.07), off=0.0, largo=0.006, slot='sotto', col=None, **kw):
    bacino(B, slot, col, off + 0.002, cinta)
    gambe(B, slot, col, off, largo, **kw)


def presa(B, f):
    """mette in mano (destra) quello che disegna f(x, y, z)"""
    f(*PRESA)


# ================================================================ la gente del quartiere
@chi('persona-nonna', pancia=0.75, seno=0.8, largo=1.04, testa=1.0, cappello='fazzoletto', fiori=FIORI, orecchie_coperte=True, rughe=True, guance=True, naso=1.1,
     sopracciglia=(0.66, 0.65, 0.62), palpebre=20, sorriso=0.01, occhi=(0.3, 0.42, 0.5), capelli='corti')
def nonna(B):
    F = gonna(B, 0.2, largo=0.05)
    calze(B, (0.55, 0.42, 0.33))
    scarpe(B, 'ciabatte', (0.33, 0.2, 0.22), (0.2, 0.16, 0.14))
    grembiule(B, F, (0.86, 0.83, 0.76), 0.32, pettorina=False, fiori=[(0.55, 0.65, 0.85), (0.85, 0.5, 0.5)])
    cardigan(B, z0=0.72, spilla=GOLD, tasche=False)


@chi('persona-nonno', pancia=0.55, cappello='coppola', capelli='corona', rughe=True, naso=1.3, baffi=(GRIGIO_BAFFI, 'folti'), sopracciglia=GRIGIO_BAFFI, sopr=0.012, palpebre=22, occhi=(0.35, 0.42, 0.45))
def nonno(B):
    pantaloni(B, largo=0.012)
    scarpe(B, 'scarpe', (0.2, 0.13, 0.09))
    giacca(B, camicia=(0.86, 0.85, 0.8), medaglie=[RED, (0.9, 0.7, 0.2), (0.25, 0.4, 0.7)], w=0.3, zv=1.03)


@chi('persona-uomo', pancia=0.15, capelli='corti', baffi=((0.16, 0.11, 0.08), 'sottili'), naso=1.05)
def uomo(B):
    pantaloni(B, None, largo=0.008)
    scarpe(B, 'scarpe', (0.14, 0.12, 0.11))
    maglione(B, disegno=[(0.92, 0.9, 0.84), (0.75, 0.3, 0.25)])


@chi('persona-donna', seno=0.9, largo=0.93, capelli='caschetto', orecchie_coperte=True, rossetto=(0.75, 0.2, 0.24), ombretto=(0.45, 0.55, 0.75), guance=True, naso=0.85, occhi=(0.25, 0.42, 0.3), sopr=0.006, sorriso=0.011)
def donna(B):
    F = gonna(B, 0.36, largo=0.03)
    gambe(B, 'pelle')
    scarpe(B, 'tacchi', (0.3, 0.1, 0.12), (0.12, 0.08, 0.08))
    camicia(B, z0=0.70, corte=True, bottoni=(0.95, 0.93, 0.88))
    fascia(B, 0.78, 0.014, (0.2, 0.12, 0.09), 0.02, GOLD)
    for i in range(16):       # il filo di perle
        a = TAU * i / 16
        B.ell(B.S(a, 1.232 - 0.03 * max(0, math.cos(a)), 0.018), (0.009,) * 3, (0.95, 0.92, 0.85), 'busto', seg=7, n=5)


@chi('persona-bimbo', sc=0.62, testa=1.22, largo=0.95, capelli='ciuffo', guance=True, naso=0.8, mascella=0.7, guanciotte=1.6, sopr=0.007, sorriso=0.014, occhi=(0.28, 0.36, 0.5))
def bimbo(B):
    gambe(B, 'pelle')
    bacino(B)
    gambe(B, 'sotto', off=0.014, largo=0.05, fondo=0.40)
    calze(B, (0.93, 0.92, 0.88), 0.2)
    scarpe(B, 'ginnastica', (0.75, 0.2, 0.18))
    B.shell(0.69, 1.25, lambda a, z: mul(N, 1.35 if int((z - 0.69) / 0.07) % 2 else 0.9), 'maglia', 0.008)
    braccia(B, corte=True)
    ring = lambda z, o: [B.S(TAU * j / 26, z, o) for j in range(26)]
    B.rings([ring(1.235, 0.004), ring(1.245, 0.014), ring(1.262, 0.008), ring(1.262, 0.0)], ND, 'busto', 'maglia')
    for sx in (-1, 1):       # le bretelle dei pantaloncini
        B.plate(B.S, tuple(sorted((sx * 0.36, sx * 0.56))), (0.75, 1.225), N, 'busto', 'sotto', 2, 9, 0.02)
        a = math.pi - sx * 0.46
        B.plate(B.S, (a - 0.1, a + 0.1), (0.75, 1.225), N, 'busto', 'sotto', 2, 9, 0.02)
        B.button(sx * 0.46, 0.80, (0.9, 0.85, 0.7), 0.024, 0.014)


@chi('persona-operaio', pancia=0.1, largo=1.06, cappello='lana', capelli='rasati', barba=((0.42, 0.34, 0.29), 'sfatta'), naso=1.2, cipiglio=0.008, palpebre=18, mascella=1.5)
def operaio(B):
    pantaloni(B, None, slot='maglia', off=0.008, largo=0.014)
    scarpe(B, 'scarpe', (0.24, 0.17, 0.1), (0.12, 0.1, 0.09))
    B.shell(0.70, 1.255, N, 'maglia', 0.014)
    braccia(B, 'maglia', off=0.01)
    B.plate(B.S, lambda t: (-0.05 - 0.3 * t, 0.05 + 0.3 * t), (1.08, 1.25), lambda u, v: (0.3, 0.42, 0.62) if int(v * 9) % 2 else WHITE, 'busto', None, 6, 9, 0.018)
    colletto(B, ND, 'maglia', off=0.018)
    B.sew(-0.02, 0.02, 0.74, 1.08, STEEL, None, 0.02, 1, 8)
    fascia(B, 0.79, 0.02, (0.3, 0.2, 0.12), 0.022, STEEL)
    for sx in (-1, 1):
        B.sew(sx * 0.62 - 0.24, sx * 0.62 + 0.24, 0.98, 1.09, mul(N, 0.85), 'maglia', 0.022, 4, 4)
        B.sew(sx * 0.62 - 0.25, sx * 0.62 + 0.25, 1.075, 1.1, mul(N, 0.7), 'maglia', 0.026, 4, 1)
        B.ell((sx * 0.108, 0.078, KNEE), (0.045, 0.02, 0.055), (0.2, 0.19, 0.18), 'gamba', seg=10, n=6, p=3)     # le toppe
    x, y, z = B.S(0.72, 1.1, 0.03)
    B.tube([(x, y, z - 0.03), (x, y, z + 0.035)], 0.006, (0.9, 0.72, 0.2), 'busto', seg=6)      # la matita nel taschino

    def chiave(x, y, z):
        B.tube([(x, y, z + 0.06), (x, y + 0.01, z - 0.19)], [0.013, 0.015], STEEL, 'avambraccio', seg=8, flat=0.6)
        for d in (-0.02, 0.02):
            B.tube([(x, y + 0.01 + d * 0.4, z - 0.18), (x, y + 0.012 + d * 1.2, z - 0.21), (x, y + 0.012 + d, z - 0.245)], [0.014, 0.014, 0.008], STEEL, 'avambraccio', seg=7)
    presa(B, chiave)


@chi('persona-studente', largo=0.9, capelli='spettinati', occhiali='tondi', naso=0.95, sopr=0.007, occhi=(0.25, 0.35, 0.3))
def studente(B):
    pantaloni(B, largo=0.012, fondo=0.075)
    scarpe(B, 'ginnastica', (0.85, 0.84, 0.8), (0.9, 0.9, 0.88), (0.25, 0.35, 0.6))
    giubbotto(B, aperto=True, dentro=(0.88, 0.86, 0.8))
    # lo zaino, con le bretelle
    Z, ZD = (0.55, 0.36, 0.16), (0.36, 0.23, 0.1)
    B.box((0, -0.225, 0.99), (0.125, 0.075, 0.17), Z, 'busto')
    B.box((0, -0.295, 0.92), (0.09, 0.03, 0.075), ZD, 'busto')
    B.box((0, -0.235, 1.12), (0.128, 0.08, 0.045), ZD, 'busto')
    for sx in (-1, 1):
        B.tube([B.S(sx * 2.5, 1.12, 0.06), B.S(sx * 2.0, 1.225, 0.05), B.S(sx * 1.1, 1.225, 0.045), B.S(sx * 0.85, 1.12, 0.04), B.S(sx * 1.0, 0.98, 0.036), B.S(sx * 1.45, 0.88, 0.036), B.S(sx * 2.4, 0.86, 0.05)],
               0.016, ZD, 'busto', seg=6, flat=0.4)


@chi('persona-fazzoletto', pancia=0.5, seno=0.6, largo=1.04, cappello='fazzoletto', fiori=[(0.95, 0.9, 0.8), (0.95, 0.75, 0.3), (0.35, 0.6, 0.35)], orecchie_coperte=True, guance=True, naso=0.95, capelli='corti', sopr=0.007)
def fazzoletto(B):
    calze(B, (0.4, 0.3, 0.25))
    scarpe(B, 'stivali', (0.2, 0.13, 0.1))
    cappotto(B, z0=0.34, cinta='stoffa')

    def sporta(x, y, z):
        P = (0.72, 0.2, 0.22)
        for dy in (-0.05, 0.05):
            B.tube([(x, y + dy * 0.3, z + 0.005), (x + 0.012, y + dy, z - 0.07), (x + 0.018, y + dy, z - 0.13)], 0.006, (0.3, 0.2, 0.12), 'avambraccio', seg=6)
        B.box((x + 0.025, y, z - 0.225), (0.05, 0.12, 0.1), P, 'avambraccio')
        for i in range(5):
            B.box((x + 0.025, y - 0.09 + 0.045 * i, z - 0.225), (0.053, 0.008, 0.098), (0.92, 0.88, 0.75), 'avambraccio')
        for i in range(3):       # le cime dei porri e il pane
            B.tube([(x + 0.02, y - 0.07 + 0.02 * i, z - 0.14), (x + 0.03, y - 0.09 + 0.02 * i, z - 0.04 + 0.01 * i)], [0.011, 0.004], (0.35, 0.58, 0.28), 'avambraccio', seg=6)
        B.ell((x + 0.025, y + 0.055, z - 0.12), (0.032, 0.05, 0.035), (0.78, 0.54, 0.28), 'avambraccio', seg=10, n=6)
    presa(B, sporta)


# ---------------------------------------------------------------- i quattro nuovi
@chi('persona-prete', pancia=0.4, cappello='kamilavka', capelli='lunghi', lunghezza=1.12, orecchie_coperte=True, barba=((0.3, 0.24, 0.2), 'lunga'), sopracciglia=(0.24, 0.18, 0.14), sopr=0.011, naso=1.15, palpebre=18, occhi=(0.2, 0.15, 0.1))
def prete(B):
    """il prete ortodosso: tonaca nera fino ai piedi, croce grande, copricapo a cilindro"""
    scarpe(B, 'scarpe', (0.08, 0.07, 0.07))
    gambe(B, None, (0.1, 0.1, 0.11))
    B.shell(0.74, 1.258, N, 'maglia', 0.018)
    F = gonna(B, 0.1, 'maglia', largo=0.07, pieghe=0.012, off=0.016)
    fascia(B, 0.80, 0.03, ND, 0.026, slot='maglia')
    colletto(B, ND, 'maglia', alto=0.05, off=0.02, punte=False, aperto=0.06)
    for i in range(9):
        z = 1.2 - 0.047 * i
        B.button(0.0, z, (0.2, 0.19, 0.2), 0.02, 0.008)
    braccia(B, 'maglia', off=0.014)
    for sx in (-1, 1):       # le maniche larghe in fondo
        B.tube([(sx * 0.333, 0.003, 0.88), (sx * 0.34, 0.012, 0.78), (sx * WRX, 0.018, WR + 0.0), (sx * WRX, 0.018, WR + 0.02)], [0.066, 0.078, 0.092, 0.05], N, 'avambraccio', 'maglia', seg=14)
    # la croce d'oro con la catena
    x, y, z = B.S(0, 0.92, 0.036)
    for sx in (-1, 1):
        B.tube([B.S(sx * 1.3, 1.235, 0.028), B.S(sx * 0.6, 1.15, 0.028), (sx * 0.03, y - 0.004, z + 0.09), (0, y, z + 0.07)], 0.005, GOLD, 'busto', seg=5)
    B.box((0, y, z), (0.011, 0.007, 0.065), GOLD, 'busto')
    B.box((0, y, z + 0.02), (0.042, 0.007, 0.011), GOLD, 'busto')
    B.box((0, y, z + 0.043), (0.022, 0.007, 0.008), GOLD, 'busto')
    B.box((0, y, z - 0.028), (0.024, 0.007, 0.008), GOLD, 'busto', rot=(0, 0.45, 0))


@chi('persona-postina', seno=0.7, largo=0.96, cappello='piatto', berretto=(0.17, 0.26, 0.45), fascia=(0.1, 0.15, 0.28), stella=(0.95, 0.9, 0.7), capelli='coda', elastico=(0.8, 0.2, 0.2), guance=True, rossetto=(0.72, 0.28, 0.28), naso=0.85, sopr=0.0065, sorriso=0.012)
def postina(B):
    """la postina: divisa azzurra, berretto, la borsa di cuoio a tracolla piena di lettere"""
    F = gonna(B, 0.34, largo=0.02, pieghe=0.004)
    calze(B, (0.62, 0.48, 0.4), 0.36)
    scarpe(B, 'scarpe', (0.13, 0.1, 0.09))
    giacca(B, z0=0.60, camicia=(0.93, 0.92, 0.88), cravatta=(0.7, 0.16, 0.17), bottoni=GOLD, w=0.3, zv=1.04, tasche=False, falda=0.05)
    tracolla(B, LEATHER, 0.034)
    # la borsa sul fianco destro, con le lettere e il giornale che spuntano
    c = (0.285, 0.03, 0.62)
    B.box(c, (0.05, 0.135, 0.105), (0.47, 0.29, 0.15), 'busto_')
    B.box((c[0] + 0.012, c[1], c[2] + 0.045), (0.047, 0.138, 0.062), (0.38, 0.23, 0.12), 'busto_')
    B.box((c[0] + 0.058, c[1], c[2] + 0.0), (0.006, 0.02, 0.018), GOLD, 'busto_')
    for i in range(4):
        B.box((c[0] - 0.02 + 0.012 * i, c[1] - 0.05 + 0.03 * i, c[2] + 0.115), (0.005, 0.045, 0.035), ((0.95, 0.93, 0.86), (0.85, 0.75, 0.6), (0.75, 0.84, 0.93), WHITE)[i], 'busto_', rot=(0.15 * (i - 1.5), 0, 0))
    B.tube([(c[0] - 0.02, c[1] + 0.09, c[2] + 0.02), (c[0] - 0.01, c[1] + 0.1, c[2] + 0.2)], 0.022, (0.85, 0.84, 0.8), 'busto_', seg=10)

    def lettera(x, y, z):
        B.box((x - 0.005, y + 0.03, z - 0.02), (0.004, 0.06, 0.04), (0.95, 0.93, 0.87), 'avambraccio')
        B.box((x + 0.0, y + 0.068, z + 0.0), (0.004, 0.012, 0.012), RED, 'avambraccio')
    presa(B, lettera)


@chi('persona-tuta', largo=0.98, capelli='rasati', cappello='coppola', naso=1.05, sigaretta=True, cipiglio=0.012, sopr=0.0095, palpebre=24, mascella=1.35, sorriso=0.0)
def tuta(B):
    """il tipo del cortile: tuta lucida con le righe, coppola, catena d'oro, sigaretta e scarpe a punta"""
    R = [WHITE, WHITE]
    bacino(B, off=0.012)
    gambe(B, off=0.012, largo=0.01, riga=(WHITE, (0.16, -0.24)))
    scarpe(B, 'scarpe', (0.1, 0.09, 0.09), (0.07, 0.06, 0.06))
    giubbotto(B, kind='tuta', righe=R, zip_=WHITE, off=0.018)
    B.plate(B.S, lambda t: (-0.32 * t, 0.32 * t), (1.1, 1.25), WHITE, 'busto', None, 6, 6, 0.024)
    B.tube([B.S(a, 1.24 - 0.085 * max(0, math.cos(a)) ** 2, 0.03) for a in [TAU * i / 24 for i in range(25)]], 0.0075, GOLD, 'busto', seg=6, cap=(False, False))
    for i in range(3):       # l'anello e l'orologio
        B.tube([(-WRX + 0.047 * math.cos(TAU * j / 12), 0.018 + 0.047 * math.sin(TAU * j / 12), WR + 0.004 - 0.007 * i) for j in range(13)], 0.006, GOLD, 'avambraccio', seg=5, cap=(False, False))
    B.ell((-WRX - 0.05, 0.018, WR - 0.003), (0.008, 0.018, 0.018), WHITE, 'avambraccio', seg=10, n=5)


@chi('persona-semi', pancia=0.9, seno=1.0, largo=1.08, capelli='permanente', orecchie_coperte=True, rossetto=(0.85, 0.25, 0.35), ombretto=(0.35, 0.6, 0.65), guance=True, naso=1.05, sopr=0.007, cipiglio=-0.004, sorriso=0.012)
def semi(B):
    """la venditrice di semi di girasole: permanente, giacca a vento, grembiule col marsupio, il bicchiere pieno"""
    F = gonna(B, 0.26, largo=0.05)
    calze(B, (0.6, 0.35, 0.4), 0.3)
    scarpe(B, 'ciabatte', (0.25, 0.4, 0.55), (0.85, 0.84, 0.8))
    giubbotto(B, off=0.02, z0=0.76)
    grembiule(B, F, (0.35, 0.5, 0.75), 0.34, pettorina=False, tasca=True, off=0.016)
    B.box((0, B.S(0, 0.79, 0.05)[1], 0.77), (0.1, 0.03, 0.05), (0.13, 0.12, 0.14), 'busto')       # il marsupio dei soldi
    x, y, z = B.S(0, 0.78, 0.08)
    B.box((0.02, y, 0.815), (0.035, 0.006, 0.02), (0.55, 0.7, 0.55), 'busto', rot=(0, 0.3, 0))

    def bicchiere(x, y, z):
        B.tube([(x - 0.002, y + 0.045, z - 0.03), (x - 0.002, y + 0.045, z + 0.055), (x - 0.002, y + 0.045, z + 0.05)], [0.027, 0.034, 0.02], (0.78, 0.86, 0.88), 'avambraccio', seg=12)
        for i in range(12):
            a, r = i * 2.4, 0.008 + 0.0018 * i
            B.ell((x - 0.002 + r * math.cos(a), y + 0.045 + r * math.sin(a), z + 0.06), (0.006, 0.011, 0.005), (0.12, 0.11, 0.1) if i % 3 else (0.8, 0.78, 0.7), 'avambraccio', seg=6, n=4, rot=(0, 0, a))
    presa(B, bicchiere)


# ================================================================ chi abita le case, di notte: vestito così a letto e in piedi
@chi('abitante-nonna', pancia=0.75, seno=0.7, largo=1.03, cappello='cuffia', capelli='corti', orecchie_coperte=True, rughe=True, guance=True, naso=1.1, sopracciglia=(0.7, 0.69, 0.66), palpebre=22, occhi=(0.3, 0.42, 0.5))
def notte_nonna(B):
    F = abito(B, 0.13, corte=False, fiori=[(0.9, 0.45, 0.55), (0.55, 0.6, 0.85)], collettino=WHITE, cinta=False, largo=0.05)
    calze(B, (0.8, 0.76, 0.68), 0.24)
    scarpe(B, 'ciabatte', (0.75, 0.5, 0.55), (0.5, 0.4, 0.4))
    B.plate(B.S, (-1.3, 1.3), (1.02, 1.05), WHITE, 'busto', None, 18, 1, 0.016)


@chi('abitante-nonno', pancia=0.6, cappello='notte', capelli='corona', rughe=True, naso=1.3, baffi=(GRIGIO_BAFFI, 'folti'), sopracciglia=GRIGIO_BAFFI, sopr=0.012, palpebre=22, occhi=(0.35, 0.42, 0.45))
def notte_nonno(B):
    st = lambda k: (lambda i, j: mul(N, 1.12 if (j // 1) % 3 else 0.72))
    B.shell(0.60, 1.262, lambda a, z: mul(N, 1.12 if int((a + TAU) / TAU * 36) % 3 else 0.72), 'maglia', 0.012, seg=36, flare=lambda z: 0.015 * sstep(0.72, 0.6, z))
    bacino(B, 'maglia')
    for sx in (-1, 1):
        pts = [(sx * 0.09, -0.005, 0.64), (sx * 0.102, 0, 0.52), (sx * 0.107, 0.004, 0.42), (sx * 0.108, 0.008, KNEE), (sx * 0.11, -0.004, 0.24), (sx * 0.112, 0, 0.14), (sx * 0.112, 0.0, 0.07), (sx * 0.112, 0, 0.09)]
        B.tube(pts, [0.1, 0.103, 0.092, 0.084, 0.078, 0.074, 0.076, 0.04], st(0), 'gamba', 'maglia', seg=18)
    colletto(B, mul(N, 1.2), 'maglia', off=0.014)
    for i in range(4):
        B.button(0.0, 1.12 - 0.12 * i, WHITE, 0.02, 0.012)
    braccia(B, off=0.006)
    B.sew(-0.95, -0.5, 1.0, 1.09, mul(N, 1.2), 'maglia', 0.02, 4, 3)
    scarpe(B, 'ciabatte', (0.35, 0.28, 0.2), (0.2, 0.15, 0.1))


@chi('abitante-ubriaco', pancia=0.7, capelli='spettinati', barba=((0.45, 0.36, 0.31), 'sfatta'), naso=1.25, naso_rosso=True, guance=True, palpebre=30, sorriso=0.0, occhi=(0.35, 0.3, 0.25))
def notte_ubriaco(B):
    pantaloni(B, (0.2, 0.14, 0.09), largo=0.012)
    scarpe(B, 'ciabatte', (0.6, 0.57, 0.5), (0.45, 0.42, 0.38))
    canottiera(B)
    for a, z, r in ((0.35, 0.95, 0.03), (0.22, 0.88, 0.018), (-0.3, 0.84, 0.022)):       # vino
        B.plate(B.S, lambda t: (a - r * 4 * math.sin(math.pi * (0.1 + 0.8 * t)), a + r * 4 * math.sin(math.pi * (0.1 + 0.8 * t))), (z - r, z + r), (0.55, 0.22, 0.26), 'busto', None, 3, 4, 0.0095, 0.004)


def canottiera(B, slot='maglia'):
    """canottiera a coste, spalle e braccia nude"""
    B.shell(1.05, 1.262, N, 'pelle', 0.0)
    B.shell(0.70, 1.09, lambda a, z: mul(N, 1.05 if int((a + TAU) / TAU * 44) % 2 else 0.93), slot, 0.006, seg=44)
    B.plate(B.S, lambda t: (-0.95 + 0.25 * t, 0.95 - 0.25 * t), (1.08, 1.135), N, 'busto', slot, 12, 3, 0.007)
    for sx in (-1, 1):
        B.plate(B.S, lambda t: tuple(sorted((sx * (0.42 + 0.35 * t), sx * (0.78 + 0.35 * t)))), (1.12, 1.24), mul(N, 0.97), 'busto', slot, 3, 5, 0.008)
        B.plate(B.S, lambda t: tuple(sorted((sx * (1.85 - 0.75 * t), sx * (2.3 - 0.75 * t)))), (1.08, 1.244), mul(N, 0.97), 'busto', slot, 3, 5, 0.008)
    braccia(B, nude=True)
    for i in range(14):      # i peli del petto
        a, z = (((i * 0.7549) % 1) - 0.5) * 0.7, 1.15 + 0.045 * ((i * 0.38) % 1)
        B.tube([B.S(a, z, 0.0), B.S(a + 0.03 * (-1) ** i, z - 0.012, 0.007)], 0.0016, (0.2, 0.14, 0.1), 'busto', seg=4)


@chi('padre-villetta', pancia=0.95, largo=1.08, capelli='corona', baffi=((0.17, 0.11, 0.08), 'folti'), sopracciglia=(0.17, 0.11, 0.08), sopr=0.013, naso=1.25, cipiglio=0.008, mascella=1.4, palpebre=16)
def padre(B):
    bacino(B, off=0.012)
    gambe(B, off=0.01, largo=0.012, riga=(WHITE, (0.0,)))
    scarpe(B, 'ciabatte', (0.2, 0.25, 0.45), (0.85, 0.84, 0.8))
    canottiera(B)


@chi('madre-villetta', pancia=0.5, seno=1.0, largo=1.03, cappello='fazzoletto', fiori=[(0.95, 0.9, 0.75)], capelli='corti', orecchie_coperte=True, guance=True, naso=0.95, sopr=0.0075, palpebre=16)
def madre(B):
    F = abito(B, 0.24, fiori=[(0.95, 0.88, 0.7), (0.85, 0.45, 0.4)], collettino=(0.92, 0.88, 0.78))
    gambe(B, 'pelle')
    calze(B, (0.75, 0.68, 0.58), 0.16)
    scarpe(B, 'ciabatte', (0.5, 0.2, 0.2), (0.25, 0.2, 0.18))


@chi('figlio-grande', largo=1.02, capelli='riga', barba=((0.4, 0.31, 0.26), 'sfatta'), palpebre=28, naso=1.05, guance=True, sorriso=0.013)
def figlio(B):
    pantaloni(B, largo=0.004, fondo=0.07)
    scarpe(B, 'ginnastica', (0.9, 0.89, 0.86), (0.85, 0.84, 0.8), (0.7, 0.15, 0.15))
    giubbotto(B, kind='pelle', aperto=True, dentro=(0.75, 0.2, 0.2))
    tubo = [B.S(a, 1.215 - 0.03 * max(0, math.cos(a)), 0.022) for a in [TAU * i / 20 for i in range(21)]]
    B.tube(tubo, 0.005, GOLD, 'busto', seg=5, cap=(False, False))


# ================================================================ la festa
@chi('sposa', seno=0.8, largo=0.9, capelli='crocchia', rossetto=(0.8, 0.2, 0.26), ombretto=(0.7, 0.6, 0.75), guance=True, naso=0.82, sopr=0.006, sorriso=0.015, occhi=(0.25, 0.4, 0.5))
def sposa(B):
    B.shell(0.74, 1.09, N, 'maglia', 0.008)
    B.shell(1.05, 1.262, N, 'pelle', 0.0)
    F = gonna(B, 0.03, largo=0.17, pieghe=0.022, off=0.012)
    scarpe(B, 'tacchi', WHITE, (0.85, 0.84, 0.8))
    gambe(B, 'pelle')
    braccia(B, off=0.004, polsino=WHITE)
    for sx in (-1, 1):       # le maniche a sbuffo
        B.ell((sx * 0.262, -0.004, 1.13), (0.098, 0.1, 0.092), N, 'braccio', 'maglia', seg=14, n=8)
    for i in range(24):      # il pizzo sul corpetto e la balza in fondo
        a = TAU * i / 24
        B.ell(B.S(a, 1.092, 0.008), (0.022, 0.014, 0.018), WHITE, 'busto', seg=7, n=5)
        B.ell(F(a, 0.3, 0.004), (0.03, 0.02, 0.018), WHITE, 'busto', seg=7, n=5)
    for i in range(15):
        a = (i - 7) * 0.15
        B.ell(B.S(a, 1.2 - 0.03 * math.cos(a), 0.008), (0.008,) * 3, (0.96, 0.93, 0.86), 'busto', seg=6, n=5)
    fascia(B, 0.79, 0.014, (0.9, 0.86, 0.76), 0.018)
    # la coroncina e il velo
    for i in range(13):
        a = rad(-84 + 14 * i)
        p = B.H(a, rad(46 - 5 * math.cos(a)), 0.03)
        B.ell(p, (0.017,) * 3, (WHITE, (0.95, 0.75, 0.8))[i % 2], 'testa', seg=7, n=5)
        B.ell((p[0] * 1.02, p[1] + 0.012, p[2]), (0.006,) * 3, (0.95, 0.82, 0.4), 'testa', seg=5, n=4)
    vel = []
    for i, (z, w, y) in enumerate(((1.72, 0.15, -0.06), (1.60, 0.2, -0.17), (1.42, 0.215, -0.215), (1.2, 0.235, -0.225), (1.0, 0.255, -0.235), (0.8, 0.28, -0.25))):
        ring = []
        for d in (0.0, -0.012):
            for j in range(17):
                u = -1 + j / 8
                u = u if d == 0.0 else -u
                ring.append((w * math.sin(u * 1.35), y + (1 - math.cos(u * 1.35)) * w * 0.75 + d + 0.007 * math.sin(j * 2.1 + i), z))
        vel.append(ring)
    B.rings(vel, lambda i, j: mul((0.95, 0.95, 0.95), 1 if j % 3 else 0.93), lambda p: {'testa': sstep(1.0, 1.35, p[2]), 'busto': 1 - sstep(1.0, 1.35, p[2])})

    def mazzo(x, y, z):
        B.tube([(x, y + 0.02, z - 0.06), (x, y + 0.03, z + 0.05)], [0.012, 0.02], (0.3, 0.5, 0.28), 'avambraccio', seg=8)
        for i in range(12):
            a, r = i * 2.4, 0.013 * math.sqrt(i)
            B.ell((x + r * math.cos(a), y + 0.035 + r * math.sin(a), z + 0.085 - r * 0.4), (0.019,) * 3, (WHITE, (0.9, 0.4, 0.45), (0.97, 0.8, 0.82))[i % 3], 'avambraccio', seg=7, n=5)
    presa(B, mazzo)


def fiore(B, off=0.034):
    x, y, z = B.S(-0.72, 1.13, off)
    for k in range(6):
        B.ell((x + 0.012 * math.cos(TAU * k / 6), y, z + 0.012 * math.sin(TAU * k / 6)), (0.0095, 0.007, 0.0095), WHITE, 'busto', seg=6, n=4)
    B.ell((x, y + 0.005, z), (0.008,) * 3, (0.95, 0.8, 0.3), 'busto', seg=6, n=4)
    B.tube([(x, y - 0.002, z - 0.012), (x + 0.004, y, z - 0.045)], 0.004, (0.3, 0.5, 0.28), 'busto', seg=5)


@chi('sposo', largo=0.99, capelli='riga', naso=1.05, sorriso=0.014)
def sposo(B):
    pantaloni(B, None, largo=0.004)
    scarpe(B, 'scarpe', (0.07, 0.06, 0.06))
    giacca(B, cravatta=(0.72, 0.15, 0.2), w=0.34)
    fiore(B)


@chi('padrino', pancia=0.7, largo=1.05, capelli='corti', baffi=((0.5, 0.48, 0.45), 'manubrio'), rughe=True, naso=1.2, sopr=0.011, sorriso=0.012)
def padrino(B):
    pantaloni(B, None, largo=0.008)
    scarpe(B, 'scarpe', (0.1, 0.08, 0.07))
    giacca(B, cravatta=(0.25, 0.35, 0.6), w=0.32)
    prosop(B)


@chi('madrina', pancia=0.5, seno=1.0, largo=1.02, capelli='permanente', orecchie_coperte=True, rossetto=(0.8, 0.18, 0.26), ombretto=(0.4, 0.45, 0.7), guance=True, naso=0.95, sopr=0.0065, sorriso=0.014)
def madrina(B):
    F = gonna(B, 0.32, largo=0.03)
    calze(B, (0.62, 0.45, 0.4), 0.36)
    scarpe(B, 'tacchi', (0.12, 0.09, 0.1), (0.08, 0.07, 0.07))
    giacca(B, z0=0.62, camicia=(0.93, 0.9, 0.86), w=0.3, zv=1.03, bottoni=GOLD, tasche=False, falda=0.055)
    prosop(B)
    for sx in (-1, 1):
        B.ell((sx * 0.178, 0.0, 1.44), (0.012, 0.012, 0.016), GOLD, 'testa', seg=8, n=6)


@chi('invitato-uomo', pancia=0.35, capelli='corti', naso=1.1, sorriso=0.013, guance=True)
def inv_uomo(B):
    pantaloni(B)
    scarpe(B, 'scarpe', (0.16, 0.1, 0.07))
    giacca(B, camicia=(0.88, 0.84, 0.7), w=0.42, zv=0.95)


@chi('invitato-donna', seno=0.9, largo=0.95, capelli='caschetto', orecchie_coperte=True, rossetto=(0.82, 0.25, 0.3), ombretto=(0.45, 0.65, 0.6), guance=True, naso=0.88, sopr=0.006, sorriso=0.014)
def inv_donna(B):
    F = abito(B, 0.34, fiori=[WHITE, (0.95, 0.75, 0.35)], collettino=None, largo=0.07)
    gambe(B, 'pelle')
    scarpe(B, 'tacchi', (0.6, 0.15, 0.2), (0.3, 0.08, 0.1))
    for i in range(15):
        a = TAU * i / 15
        B.ell(B.S(a, 1.228 - 0.028 * max(0, math.cos(a)), 0.016), (0.0095,) * 3, (0.85, 0.3, 0.3), 'busto', seg=7, n=5)


@chi('invitato-vecchio', pancia=0.4, cappello='coppola', capelli='corona', rughe=True, naso=1.3, baffi=(GRIGIO_BAFFI, 'spioventi'), sopracciglia=GRIGIO_BAFFI, sopr=0.012, palpebre=22, sorriso=0.01)
def inv_vecchio(B):
    pantaloni(B, fondo=0.27)
    scarpe(B, 'stivali', (0.12, 0.1, 0.09))
    camicia(B, 'camicia', (0.9, 0.88, 0.82), 0.7)
    gilet(B, N, slot='maglia')
    for i, m in enumerate([RED, (0.9, 0.7, 0.2), (0.25, 0.4, 0.7)]):
        a = -0.95 + 0.17 * i
        B.box(B.S(a, 1.1, 0.024), (0.012, 0.004, 0.016), m, 'busto', rot=(0, 0, -a))
        B.ell(B.S(a, 1.07, 0.025), (0.013, 0.005, 0.013), GOLD, 'busto', seg=8, n=5, rot=(0, 0, -a))


BANDA = dict(cappello='coppola', capelli='corti', naso=1.15, sorriso=0.012)


def musicista(B):
    pantaloni(B, None, largo=0.004, fondo=0.27)
    scarpe(B, 'stivali', (0.09, 0.08, 0.08))
    camicia(B, z0=0.70, off=0.006)
    ricamo(B, [RED, (0.1, 0.1, 0.12), RED])
    gilet(B, (0.1, 0.1, 0.11), off=0.018)
    fascia(B, 0.72, 0.03, RED, 0.024)


@chi('musicista-fisarmonica', pancia=0.5, baffi=((0.13, 0.1, 0.08), 'folti'), **BANDA)
def m_fisa(B):
    musicista(B)
    y = B.S(0, 0.9, 0.05)[1]
    R, K = (0.62, 0.1, 0.13), (0.12, 0.1, 0.1)
    for sx in (-1, 1):
        B.box((sx * 0.15, y + 0.075, 0.93), (0.045, 0.085, 0.165), R, 'busto')
        B.box((sx * 0.15, y + 0.162, 0.93), (0.03, 0.006, 0.12), GOLD, 'busto')
        B.tube([B.S(sx * 0.8, 1.08, 0.03), B.S(sx * 1.1, 1.22, 0.04), B.S(sx * 2.2, 1.22, 0.04), B.S(sx * 2.4, 1.0, 0.03)], 0.015, LEATHER, 'busto', seg=6, flat=0.4)
    for i in range(9):       # il mantice
        x = -0.1 + 0.025 * i
        k = 1.0 if i % 2 else 0.9
        B.box((x, y + 0.07, 0.93), (0.014, 0.075 * k, 0.155 * k), K if i % 2 else RED, 'busto')
    for i in range(12):      # i tasti
        B.box((-0.2, y + 0.115, 0.80 + 0.0235 * i), (0.008, 0.035, 0.0105), WHITE if i % 3 else K, 'busto')
        B.ell((0.198, y + 0.05 + 0.03 * (i % 4), 0.84 + 0.05 * (i // 4)), (0.007,) * 3, WHITE, 'busto', seg=6, n=4)


@chi('musicista-tromba', pancia=0.2, guance=True, **BANDA)
def m_tromba(B):
    musicista(B)
    x, y, z = B.fz(0, 1.418)
    BR = (0.86, 0.68, 0.3)
    B.tube([(0, y + 0.004, z), (0, y + 0.03, z - 0.002), (0, y + 0.05, z - 0.004), (0, y + 0.34, z - 0.03)], [0.016, 0.01, 0.008, 0.01], BR, 'testa', seg=10)
    B.tube([(0, y + 0.33, z - 0.03), (0, y + 0.4, z - 0.036), (0, y + 0.45, z - 0.04), (0, y + 0.475, z - 0.042)], [0.011, 0.02, 0.04, 0.066], BR, 'testa', seg=16)
    B.tube([(0, y + 0.31, z - 0.03), (0, y + 0.34, z - 0.055), (0, y + 0.31, z - 0.08), (0, y + 0.13, z - 0.066), (0, y + 0.1, z - 0.045), (0, y + 0.13, z - 0.012)], 0.0085, BR, 'testa', seg=8)
    for i in range(3):
        B.tube([(0, y + 0.19 + 0.03 * i, z - 0.085), (0, y + 0.19 + 0.03 * i, z + 0.03)], 0.012, mul(BR, 1.1), 'testa', seg=8)


@chi('musicista-tamburo', pancia=0.6, largo=1.05, baffi=((0.14, 0.1, 0.08), 'spioventi'), **BANDA)
def m_tamburo(B):
    musicista(B)
    y = B.S(0, 0.85, 0.02)[1] + 0.19
    P = lambda x, r, n=22: [(x, y + r * math.cos(TAU * j / n), 0.83 + r * math.sin(TAU * j / n)) for j in range(n)]
    B.rings([P(-0.13, 0.17), P(-0.13, 0.18), P(-0.105, 0.183), P(-0.1, 0.172), P(0.1, 0.172), P(0.105, 0.183), P(0.13, 0.18), P(0.13, 0.17)], lambda i, j: (0.88, 0.84, 0.74) if i in (0, 7) else (GOLD if i in (1, 2, 5, 6) else (0.7, 0.14, 0.15)), 'busto')
    for i in range(12):
        a, b = TAU * i / 12, TAU * (i + 0.5) / 12
        B.tube([(-0.1, y + 0.178 * math.cos(a), 0.83 + 0.178 * math.sin(a)), (0.1, y + 0.178 * math.cos(b), 0.83 + 0.178 * math.sin(b))], 0.004, WHITE, 'busto', seg=4)
    tracolla(B, LEATHER, 0.036)

    def mazza(x, y, z):
        B.tube([(x, y - 0.02, z - 0.03), (x - 0.02, y + 0.15, z + 0.05)], 0.009, WOOD, 'avambraccio', seg=7)
        B.ell((x - 0.022, y + 0.17, z + 0.06), (0.032,) * 3, WHITE, 'avambraccio', seg=10, n=7)
    presa(B, mazza)


# ================================================================ Navi e il porto
@chi('barcaiolo', pancia=0.2, largo=1.05, cappello='lana', capelli='rasati', barba=((0.38, 0.28, 0.2), 'corta'), naso=1.15, palpebre=18, sopracciglia=(0.34, 0.25, 0.17), sopr=0.011, berretto_slot=True)
def barcaiolo(B):
    pantaloni(B, largo=0.0, fondo=0.27)
    scarpe(B, 'gomma', (0.12, 0.13, 0.13), (0.3, 0.2, 0.12))
    maglione(B, collo='alto', off=0.016)
    for sx in (-1, 1):       # le bretelle
        for a in (sx * 0.5, math.pi - sx * 0.5):
            B.plate(B.S, (a - 0.1, a + 0.1), (0.745, 1.235), (0.62, 0.2, 0.15), 'busto', None, 2, 9, 0.022)


@chi('pescatore', pancia=0.4, cappello='cerata', capelli='corti', barba=((0.68, 0.66, 0.62), 'piena'), sopracciglia=(0.6, 0.58, 0.55), naso=1.25, rughe=True, palpebre=20)
def pescatore(B):
    pantaloni(B, None, fondo=0.27)
    scarpe(B, 'gomma', (0.2, 0.27, 0.2), (0.12, 0.13, 0.12))
    cappotto(B, z0=0.42, bottoni=(0.15, 0.15, 0.16), off=0.03)

    def canna(x, y, z):
        pts = [(x, y - 0.05, z - 0.1), (x, y + 0.02, z + 0.04), (x - 0.005, y + 0.5, z + 0.85), (x - 0.01, y + 0.95, z + 1.45)]
        B.tube(pts, [0.015, 0.013, 0.007, 0.003], (0.6, 0.46, 0.25), 'avambraccio', seg=7)
        B.tube([(x - 0.03, y + 0.05, z + 0.05), (x + 0.03, y + 0.05, z + 0.05)], 0.026, STEEL, 'avambraccio', seg=10)
        B.tube([pts[-1], (x - 0.01, y + 1.02, z + 0.6), (x - 0.01, y + 1.03, z + 0.1)], 0.0022, (0.85, 0.87, 0.9), 'avambraccio', seg=4)
        B.ell((x - 0.01, y + 1.03, z + 0.1), (0.016, 0.016, 0.024), RED, 'avambraccio', seg=8, n=6)
    presa(B, canna)


@chi('vecchio-marinaio', pancia=0.45, cappello='lana', capelli='corti', barba=((0.86, 0.85, 0.81), 'piena'), sopracciglia=(0.82, 0.81, 0.77), sopr=0.012, naso=1.3, naso_rosso=True, rughe=True, pipa=True, palpebre=20, occhi=(0.25, 0.4, 0.55))
def marinaio(B):
    pantaloni(B, largo=0.016)
    scarpe(B, 'scarpe', (0.12, 0.1, 0.1))
    B.shell(0.7, 1.26, lambda a, z: (0.17, 0.24, 0.45) if int((z - 0.7) / 0.0285) % 2 else WHITE, None, 0.006, step=0.0143)
    JK = (0.17, 0.19, 0.26)
    B.plate(B.S, (rad(34), rad(326)), (0.62, 1.0), JK, 'busto', None, 30, 8, 0.024)
    B.plate(B.S, lambda t: (rad(34 - 4 * t), rad(326 + 4 * t)), (0.99, 1.245), JK, 'busto', None, 30, 6, 0.024)
    for sx in (-1, 1):
        B.plate(B.S, lambda t: tuple(sorted((sx * 0.5, sx * (0.72 + 0.4 * t)))), (0.98, 1.24), mul(JK, 1.4), 'busto', None, 4, 6, 0.034)
        for i in range(3):
            B.button(sx * 0.78, 0.72 + 0.1 * i, GOLD, 0.03, 0.013)
    colletto(B, mul(JK, 1.4), alto=0.04, off=0.026, punte=False, aperto=0.5)
    braccia(B, None, JK, off=0.017)


@chi('capitano-porto', pancia=0.65, largo=1.05, cappello='piatto', berretto=(0.93, 0.92, 0.88), fascia=(0.08, 0.09, 0.15), filetto=None, capelli='corti', barba=((0.6, 0.58, 0.55), 'corta'), sopracciglia=(0.55, 0.53, 0.5), naso=1.15, rughe=True, cipiglio=0.006, occhi=(0.3, 0.42, 0.5))
def capitano(B):
    pantaloni(B, None, largo=0.006)
    scarpe(B, 'scarpe', (0.06, 0.055, 0.06))
    giacca(B, camicia=WHITE, cravatta=(0.08, 0.08, 0.1), bottoni=GOLD, w=0.3, zv=1.02, tasche=True)
    for z in (0.76, 0.86, 0.96):
        for a in (-0.42, 0.42):
            B.button(a, z, GOLD, 0.026, 0.014)
    spalline(B, (0.1, 0.12, 0.2), GOLD)
    for sx in (-1, 1):       # i galloni sulle maniche
        for i in range(3):
            r = 0.0665
            z = WR + 0.05 + 0.024 * i
            B.tube([(sx * WRX + r * math.cos(TAU * j / 14), 0.017 + r * math.sin(TAU * j / 14), z) for j in range(15)], 0.0065, GOLD, 'avambraccio', seg=5, cap=(False, False))


@chi('guardia-porto', largo=1.04, cappello='piatto', berretto=(0.16, 0.18, 0.21), fascia=(0.07, 0.07, 0.08), capelli='rasati', naso=1.1, mascella=1.4, cipiglio=0.012, sopr=0.0105, palpebre=20)
def guardia_porto(B):
    pantaloni(B, None, fondo=0.27)
    scarpe(B, 'stivali', (0.08, 0.07, 0.07))
    F = cappotto(B, z0=0.36, bottoni=GOLD, doppio=True, cinta=(0.13, 0.09, 0.06))
    B.tube([(-0.296, 0, 1.045), (-0.302, 0, 1.02), (-0.311, 0, 0.955), (-0.315, 0, 0.945)], [0.05, 0.088, 0.086, 0.05], RED, 'braccio', seg=14)
    spalline(B, (0.16, 0.18, 0.21), GOLD)

    def torcia(x, y, z):
        K = (0.15, 0.15, 0.17)
        B.tube([(x, y - 0.05, z), (x, y + 0.13, z), (x, y + 0.16, z), (x, y + 0.2, z)], [0.02, 0.02, 0.034, 0.036], K, 'avambraccio', seg=12)
        B.tube([(x, y + 0.195, z), (x, y + 0.207, z)], 0.031, (1.0, 0.95, 0.75), 'avambraccio', seg=12, layer='luce_torcia')
    presa(B, torcia)


@chi('guardiano-ponte', pancia=0.5, largo=1.05, cappello='lana', capelli='corti', baffi=((0.5, 0.46, 0.42), 'spioventi'), sopracciglia=(0.45, 0.42, 0.38), naso=1.25, naso_rosso=True, rughe=True, palpebre=24)
def guardiano(B):
    pantaloni(B, None, off=0.004, fondo=0.27)
    scarpe(B, 'stivali', (0.2, 0.18, 0.17), (0.4, 0.38, 0.35))
    fufaika(B)

    def thermos(x, y, z):
        B.tube([(x, y + 0.045, z - 0.1), (x, y + 0.045, z - 0.095), (x, y + 0.045, z + 0.09), (x, y + 0.045, z + 0.1)], [0.03, 0.036, 0.036, 0.03], (0.7, 0.18, 0.16), 'avambraccio', seg=14)
        B.tube([(x, y + 0.045, z + 0.095), (x, y + 0.045, z + 0.145)], [0.03, 0.026], STEEL, 'avambraccio', seg=12)
        B.tube([(x, y + 0.045, z + 0.02), (x, y + 0.045, z + 0.035)], 0.0375, WHITE, 'avambraccio', seg=14)
    presa(B, thermos)


# ================================================================ l'ufficio NAVI
def cuffie(B):
    """le cuffie col microfono"""
    K = (0.12, 0.12, 0.13)
    B.tube([B.H(sx * math.pi / 2, rad(e), 0.03) for sx, e in [(-1, 6), (-1, 30), (-1, 55), (-1, 78), (1, 78), (1, 55), (1, 30), (1, 6)]], 0.013, K, 'testa', seg=7, flat=0.7)
    for sx in (-1, 1):
        x = sx * 0.19
        B.tube([(x, -0.008, 1.51), (x + sx * 0.028, -0.008, 1.51), (x + sx * 0.036, -0.008, 1.51)], [0.048, 0.046, 0.03], K, 'testa', seg=14)
        B.tube([(x + sx * 0.034, -0.008, 1.51), (x + sx * 0.04, -0.008, 1.51)], [0.028, 0.02], STEEL, 'testa', seg=12)
    B.tube([(-0.215, 0.01, 1.49), (-0.185, 0.12, 1.435), (-0.1, 0.205, 1.405), (-0.055, 0.215, 1.405)], [0.006, 0.005, 0.005, 0.013], K, 'testa', seg=7)


for _v, _s in (('baffi', dict(baffi=((0.06, 0.05, 0.05), 'folti'), capelli='riga', pancia=0.35)), ('sbarbato', dict(capelli='corti', occhiali='tondi', largo=0.95))):
    @chi('impiegato-navi-' + _v, naso=1.1, occhi=(0.16, 0.1, 0.06), sorriso=0.008, **_s)
    def impiegato(B):
        pantaloni(B, largo=0.006)
        scarpe(B, 'scarpe', (0.12, 0.09, 0.08))
        camicia(B, z0=0.71, off=0.008)
        B.plate(B.S, lambda t: (-0.05 - 0.06 * (1 - t), 0.05 + 0.06 * (1 - t)), (0.84, 1.21), lambda u, v: (0.95, 0.5, 0.15) if int(v * 13 + u * 2) % 4 == 0 else (0.12, 0.16, 0.3), 'busto', None, 2, 10, 0.018)
        B.sew(0.5, 0.95, 1.0, 1.09, mul(N, 0.88), 'maglia', 0.013, 4, 3)
        # il tesserino al collo
        x, y, z = B.S(0.72, 1.03, 0.02)
        B.box((x, y, z), (0.022, 0.004, 0.03), WHITE, 'busto', rot=(0, 0, -0.7))
        B.box((x, y + 0.003, z + 0.012), (0.018, 0.003, 0.008), (0.95, 0.5, 0.15), 'busto', rot=(0, 0, -0.7))
        cuffie(B)


@chi('guardia-navi', largo=1.08, cappello='piatto', berretto=(0.12, 0.15, 0.26), stemma=(0.95, 0.5, 0.15), stella=WHITE, capelli='rasati', baffi=((0.06, 0.05, 0.05), 'sottili'), naso=1.1, mascella=1.5, cipiglio=0.012, sopr=0.011, occhi=(0.16, 0.1, 0.06))
def guardia_navi(B):
    pantaloni(B, None, fondo=0.27)
    scarpe(B, 'stivali', (0.07, 0.065, 0.07))
    camicia(B, z0=0.71, off=0.01, bottoni=STEEL)
    spalline(B, (0.08, 0.09, 0.16), (0.95, 0.5, 0.15), off=0.024)
    fascia(B, 0.76, 0.024, (0.09, 0.08, 0.08), 0.022, STEEL)
    for sx in (-1, 1):
        B.sew(sx * 0.66 - 0.22, sx * 0.66 + 0.22, 1.0, 1.09, mul(N, 0.85), 'maglia', 0.016, 4, 3)
    x, y, z = B.S(-0.66, 1.12, 0.02)
    B.ell((x, y, z), (0.02, 0.006, 0.024), GOLD, 'busto', seg=10, n=5, rot=(0, 0, 0.6))
    # fondina, manette, radio
    B.box((0.225, 0.03, 0.70), (0.028, 0.045, 0.07), (0.1, 0.09, 0.09), 'busto_')
    B.box((-0.225, 0.02, 0.73), (0.025, 0.03, 0.05), (0.16, 0.16, 0.17), 'busto_')
    B.tube([(-0.225, 0.02, 0.77), (-0.225, 0.02, 0.86)], 0.006, (0.1, 0.1, 0.1), 'busto_', seg=6)
    B.box((0, -0.005 - B.S(math.pi, 0.76, 0.0)[1] * -1 - 0.02, 0.75), (0.035, 0.02, 0.03), (0.1, 0.09, 0.09), 'busto_')


# ================================================================ la banca di Navi (docs/colpo-banca.md)
BANCA_BLU = (0.09, 0.12, 0.24)


def divisa_banca(B, off=0.012, fondo=0.27):
    """la divisa della guardia della banca: camicia azzurra, cravatta, cinturone con fondina, radio, chiavi e manette"""
    pantaloni(B, None, fondo=fondo, riga=((0.62, 0.12, 0.12), (0.0,)))  # la riga rossa sui fianchi
    scarpe(B, 'stivali', (0.06, 0.06, 0.065))
    camicia(B, z0=0.71, off=off, bottoni=GOLD)
    B.plate(B.S, lambda t: (-0.055 - 0.05 * (1 - t), 0.055 + 0.05 * (1 - t)), (0.86, 1.21), lambda u, v: BANCA_BLU, 'busto', None, 2, 10, off + 0.012)
    spalline(B, BANCA_BLU, GOLD, off=off + 0.014)
    fascia(B, 0.76, off + 0.014, (0.13, 0.08, 0.05), 0.024, GOLD)
    # il distintivo d'oro sul petto e lo stemma della banca sulla manica
    x, y, z = B.S(-0.66, 1.1, off + 0.01)
    B.ell((x, y, z), (0.026, 0.007, 0.03), GOLD, 'busto', seg=10, n=5, rot=(0, 0, 0.6))
    B.ell((x, y + 0.005, z), (0.013, 0.005, 0.015), (0.62, 0.12, 0.12), 'busto', seg=8, n=5, rot=(0, 0, 0.6))
    B.box((0.228, 0.03, 0.70), (0.03, 0.047, 0.075), (0.13, 0.08, 0.05), 'busto_')
    B.box((0.232, 0.03, 0.765), (0.018, 0.03, 0.03), (0.05, 0.05, 0.055), 'busto_')
    B.box((-0.228, 0.03, 0.74), (0.026, 0.032, 0.055), (0.12, 0.12, 0.13), 'busto_')
    B.tube([(-0.228, 0.03, 0.79), (-0.228, 0.03, 0.89)], 0.006, (0.08, 0.08, 0.08), 'busto_', seg=6)


@chi('guardia-banca-vecchio', pancia=0.85, largo=1.06, cappello='piatto', berretto=BANCA_BLU, fascia=(0.62, 0.12, 0.12), stella=GOLD, capelli='corona', baffi=((0.72, 0.7, 0.66), 'folti'), sopracciglia=(0.68, 0.66, 0.62), rughe=True, naso=1.3, naso_rosso=True, guance=True, palpebre=22, occhi=(0.35, 0.45, 0.5))
def guardia_vecchio(B):
    """il vecchio: lento, la pancia, e il mazzo di chiavi alla cintura"""
    divisa_banca(B)
    p = B.S(0.62, 0.74, 0.05)
    B.tube([(p[0] + 0.03 * math.cos(TAU * j / 10), p[1] + 0.012, p[2] - 0.03 + 0.03 * math.sin(TAU * j / 10)) for j in range(11)], 0.005, STEEL, 'busto_', seg=5, cap=(False, False))
    for j, c in enumerate((GOLD, STEEL, GOLD)):
        B.box((p[0] - 0.02 + j * 0.02, p[1] + 0.016, p[2] - 0.085), (0.006, 0.004, 0.032), c, 'busto_', rot=(0, 0.2 * (j - 1), 0))


@chi('guardia-banca-giovane', largo=0.95, cappello='piatto', berretto=BANCA_BLU, fascia=(0.62, 0.12, 0.12), stella=GOLD, capelli='corti', naso=0.95, sopr=0.007, guance=True, mascella=0.9, occhi=(0.2, 0.35, 0.25))
def guardia_giovane(B):
    """il giovane: magro, la divisa larga, la torcia in mano"""
    divisa_banca(B, off=0.02)

    def torcia(x, y, z):
        B.tube([(x, y - 0.04, z), (x, y + 0.13, z)], 0.02, (0.1, 0.1, 0.11), 'avambraccio', seg=10)
        B.tube([(x, y + 0.13, z), (x, y + 0.17, z)], [0.022, 0.034], (0.1, 0.1, 0.11), 'avambraccio', seg=12)
        B.ell((x, y + 0.172, z), (0.028, 0.006, 0.028), (1.0, 0.95, 0.7), 'avambraccio', seg=10, n=5)
    presa(B, torcia)


@chi('guardia-banca-capo', pancia=0.3, largo=1.1, cappello='piatto', berretto=(0.09, 0.1, 0.14), fascia=GOLD, stella=(0.8, 0.12, 0.1), capelli='rasati', baffi=((0.12, 0.09, 0.07), 'manubrio'), sopracciglia=(0.12, 0.09, 0.07), naso=1.15, mascella=1.6, cipiglio=0.014, sopr=0.012, occhi=(0.16, 0.1, 0.06))
def guardia_capo(B):
    """il capo: la giacca doppia coi bottoni d'oro, i gradi, il fischietto"""
    pantaloni(B, None, fondo=0.27)
    scarpe(B, 'stivali', (0.06, 0.06, 0.065))
    cappotto(B, z0=0.48, bottoni=GOLD)
    spalline(B, (0.62, 0.12, 0.12), GOLD, off=0.04)
    fascia(B, 0.78, 0.04, (0.13, 0.08, 0.05), 0.026, GOLD)
    B.box((0.25, 0.03, 0.70), (0.03, 0.047, 0.075), (0.13, 0.08, 0.05), 'busto_')
    B.box((-0.25, 0.03, 0.74), (0.026, 0.032, 0.055), (0.12, 0.12, 0.13), 'busto_')
    B.tube([(-0.25, 0.03, 0.79), (-0.25, 0.03, 0.89)], 0.006, (0.08, 0.08, 0.08), 'busto_', seg=6)
    for i in range(3):  # i nastrini
        x, y, z = B.S(-0.62 + i * 0.09, 1.12, 0.045)
        B.box((x, y, z), (0.014, 0.004, 0.009), ((0.75, 0.13, 0.1), GOLD, (0.2, 0.4, 0.65))[i], 'busto', rot=(0, 0, 0.6))


# la milizia che arriva quando suona l'allarme: la truppa col berretto e, dalla terza ondata, la squadra d'assalto
MILIZIA = (0.22, 0.23, 0.34)


@chi('guardia-banca-milite', largo=1.03, cappello='piatto', berretto=MILIZIA, fascia=(0.62, 0.12, 0.12), stella=(0.8, 0.12, 0.1), capelli='rasati', naso=1.1, mascella=1.35, cipiglio=0.012, sopr=0.0105, palpebre=16, occhi=(0.2, 0.28, 0.35))
def guardia_milite(B):
    """la truppa: divisa grigio-blu, bandoliera di cuoio, caricatori e manganello"""
    pantaloni(B, None, fondo=0.27, riga=((0.62, 0.12, 0.12), (0.0,)))
    scarpe(B, 'stivali', (0.06, 0.06, 0.065))
    camicia(B, z0=0.71, off=0.016, bottoni=GOLD)
    spalline(B, (0.62, 0.12, 0.12), GOLD, off=0.03)
    fascia(B, 0.76, 0.03, (0.13, 0.08, 0.05), 0.026, GOLD)
    tracolla(B, (0.13, 0.08, 0.05), off=0.03)
    for i in range(3):
        x, y, z = B.S(-0.75 + i * 0.36, 0.735, 0.055)
        B.box((x, y, z), (0.026, 0.016, 0.042), (0.16, 0.11, 0.07), 'busto_', rot=(0, 0, 0.75 - i * 0.36))
    B.tube([(-0.245, 0.02, 0.79), (-0.262, -0.03, 0.5)], 0.013, (0.07, 0.07, 0.08), 'busto_', seg=8)


@chi('guardia-banca-assalto', largo=1.16, cappello='elmetto', berretto=(0.19, 0.23, 0.19), capelli='rasati', naso=1.1, mascella=1.6, cipiglio=0.016, sopr=0.012, palpebre=20, occhi=(0.15, 0.12, 0.1))
def guardia_assalto(B):
    """la squadra d'assalto: elmetto con la visiera, corpetto imbottito verde, tasche, ginocchiere"""
    V, VD, K = (0.24, 0.29, 0.22), (0.15, 0.18, 0.14), (0.08, 0.08, 0.09)
    pantaloni(B, None, fondo=0.27, largo=0.014)
    scarpe(B, 'stivali', (0.05, 0.05, 0.055))
    camicia(B, z0=0.71, off=0.014, bottoni=K)
    gilet(B, V, z0=0.72, off=0.055, bottoni=K)
    for z in (0.86, 0.98, 1.1):  # le cuciture della piastra
        B.sew(-0.5, 0.5, z, z + 0.006, VD, None, 0.06, 8, 1)
    fascia(B, 0.77, 0.062, K, 0.026, STEEL)
    for i in range(4):
        x, y, z = B.S(-0.72 + i * 0.48, 0.83, 0.085)
        B.box((x, y, z), (0.032, 0.02, 0.048), VD, 'busto', rot=(0, 0, 0.72 - i * 0.48))
    for sx in (-1, 1):
        B.ell((sx * 0.29, 0.0, 1.19), (0.075, 0.09, 0.05), V, 'braccio', seg=14, n=8)
        B.ell((sx * 0.108, 0.085, 0.345), (0.055, 0.035, 0.062), K, 'stinco', seg=12, n=7)
    x, y, z = B.S(0.75, 1.1, 0.075)  # la radio sulla spalla
    B.box((x, y, z), (0.022, 0.018, 0.04), K, 'busto')
    B.tube([(x, y, z + 0.04), (x, y - 0.01, z + 0.17)], 0.005, K, 'busto', seg=6)


@chi('guardia-banca-scudo', largo=1.14, cappello='antisommossa', guanti=(0.1, 0.1, 0.11), berretto=MILIZIA, capelli='rasati', naso=1.15, mascella=1.7, cipiglio=0.016, sopr=0.012, palpebre=20, occhi=(0.2, 0.28, 0.35))
def guardia_scudo(B):
    """il milite pesante con lo scudo antisommossa: corazza imbottita blu, collare, paraspalle, parabraccia, schinieri"""
    V, VD, K, KL = mul(MILIZIA, 0.8), mul(MILIZIA, 0.5), (0.08, 0.08, 0.09), (0.15, 0.15, 0.17)
    pantaloni(B, None, fondo=0.27, largo=0.018)
    scarpe(B, 'stivali', (0.05, 0.05, 0.055))
    camicia(B, z0=0.71, off=0.014, bottoni=K)
    gilet(B, V, z0=0.72, off=0.06, bottoni=K)
    B.sew(-0.62, 0.62, 0.96, 1.15, VD, None, 0.078, 8, 4)          # la piastra del petto, sotto le costole a fasce
    for i in range(3):
        B.sew(-0.7, 0.7, 0.8 + i * 0.052, 0.842 + i * 0.052, VD, None, 0.074, 8, 1)
    B.sew(math.pi - 0.7, math.pi + 0.7, 0.86, 1.15, VD, None, 0.074, 8, 4)
    B.sew(-0.42, 0.42, 1.085, 1.125, (0.86, 0.86, 0.82), None, 0.084, 6, 1)  # la striscia chiara
    fascia(B, 0.765, 0.068, K, 0.028, STEEL)
    ring = lambda z, o: [B.S(TAU * j / 20, z, o) for j in range(20)]
    B.rings([ring(1.21, 0.03), ring(1.225, 0.055), ring(1.3, 0.062), ring(1.31, 0.04)], K, 'busto')
    for sx in (-1, 1):
        B.ell((sx * 0.3, 0.0, 1.185), (0.09, 0.105, 0.062), VD, 'braccio', seg=14, n=8, p=2.6)
        B.ell((sx * 0.322, 0.0, 1.11), (0.078, 0.092, 0.05), V, 'braccio', seg=14, n=7, p=2.6)
        B.tube([(sx * 0.33, 0, 0.9), (sx * 0.337, 0, 0.8), (sx * 0.34, 0, 0.725)], [0.082, 0.078, 0.068], VD, 'avambraccio', seg=12)
        B.tube([(sx * 0.34, 0.004, 0.7), (sx * 0.34, 0.004, 0.655)], [0.05, 0.042], K, 'avambraccio', seg=12)  # il polso del guanto
        B.ell((sx * 0.326, -0.045, 0.93), (0.05, 0.035, 0.055), KL, 'avambraccio', seg=10, n=6)
        B.ell((sx * 0.115, 0.07, 0.5), (0.075, 0.05, 0.085), VD, 'gamba+', seg=12, n=7, p=3)
        B.ell((sx * 0.108, 0.088, 0.345), (0.06, 0.04, 0.058), K, 'stinco', seg=12, n=7)
        B.ell((sx * 0.11, 0.075, 0.215), (0.056, 0.038, 0.09), VD, 'stinco', seg=12, n=7, p=3)
    x, y, z = B.S(0.72, 1.14, 0.09)  # la radio sulla spalla
    B.box((x, y, z), (0.022, 0.018, 0.04), K, 'busto')
    B.tube([(x, y, z + 0.03), (x, y - 0.01, z + 0.15)], 0.005, K, 'busto', seg=6)
    B.tube([(-0.262, 0.0, 0.8), (-0.285, -0.05, 0.47)], 0.014, K, 'busto_', seg=8)


@chi('guardia-banca-tank', largo=1.3, cappello='corazzato', guanti=(0.12, 0.12, 0.12), berretto=(0.27, 0.29, 0.25), capelli='rasati', naso=1.3, mascella=2.0, cipiglio=0.018, sopr=0.014, palpebre=22, rughe=True, occhi=(0.15, 0.12, 0.1))
def guardia_tank(B):
    """il tank: corazza a piastre imbullonate, spallacci a tre lame, falde, collare alto, il serbatoio dei colpi dietro.
    Largo da passare da una porta; i perni sono quelli di tutti, la piastra del viso è `visiera-tank`"""
    V, VL, VD, K = (0.25, 0.27, 0.23), (0.35, 0.37, 0.31), (0.15, 0.16, 0.145), (0.08, 0.08, 0.09)
    BU = (0.55, 0.56, 0.58)
    pantaloni(B, None, fondo=0.27, largo=0.03)
    scarpe(B, 'stivali', (0.05, 0.05, 0.055))
    camicia(B, z0=0.71, off=0.014, bottoni=K)
    gilet(B, VD, z0=0.72, off=0.07, bottoni=K)
    bullone = lambda p, reg: B.ell(p, (0.01, 0.01, 0.01), BU, reg, seg=6, n=4)
    # il petto: piastra grande, due lame sulla pancia che si coprono, la piastra dietro
    B.sew(-0.78, 0.78, 0.955, 1.185, V, None, 0.118, 10, 5)
    B.sew(-0.3, 0.3, 0.985, 1.15, VL, None, 0.132, 5, 3)
    B.sew(-0.86, 0.86, 0.855, 0.965, VL, None, 0.105, 10, 2)
    B.sew(-0.86, 0.86, 0.755, 0.865, V, None, 0.095, 10, 2)
    B.sew(math.pi - 0.95, math.pi + 0.95, 0.8, 1.185, V, None, 0.1, 10, 6)
    for sx in (-1, 1):
        for a, z, o in ((0.68, 1.155, 0.12), (0.7, 0.985, 0.12), (0.78, 0.91, 0.107), (0.78, 0.81, 0.097)):
            bullone(B.S(sx * a, z, o), 'busto')
    B.sew(0.42, 0.72, 1.06, 1.1, (0.7, 0.13, 0.1), None, 0.124, 3, 1)                       # la tacca rossa del grado
    # il collare alto attorno alla nuca, più basso davanti
    n = 24
    g = lambda j: 0.5 + 0.5 * math.cos(TAU * j / n)
    col_ = lambda o, z0, z1: [(lambda p: (p[0], p[1], z0 + z1 * (1 - 0.75 * g(j))))(B.S(TAU * j / n, 1.2, o)) for j in range(n)]
    B.rings([col_(0.02, 1.19, 0), col_(0.055, 1.19, 0), col_(0.06, 1.23, 0.1), col_(0.035, 1.235, 0.1), col_(0.02, 1.2, 0.0)], VD, 'busto')
    fascia(B, 0.745, 0.1, K, 0.024)
    for sx in (-1, 1):
        # spallacci a tre lame, che scendono sul braccio
        for (x, z), r, c in (((0.335, 1.05), (0.082, 0.11, 0.058), V), ((0.325, 1.115), (0.095, 0.125, 0.06), VL), ((0.302, 1.185), (0.112, 0.138, 0.062), V)):
            B.ell((sx * x, 0.0, z), r, c, 'braccio', seg=14, n=8, p=2.8)
        for y in (-0.085, 0.085):
            bullone((sx * 0.372, y, 1.212), 'braccio')
        # parabraccia e gomito
        B.tube([(sx * 0.33, 0, 0.905), (sx * 0.336, 0, 0.82), (sx * 0.34, 0, 0.72)], [0.09, 0.087, 0.074], V, 'avambraccio', seg=12)
        B.tube([(sx * 0.335, 0, 0.845), (sx * 0.337, 0, 0.815)], 0.092, VD, 'avambraccio', seg=12)
        B.tube([(sx * 0.34, 0.004, 0.7), (sx * 0.34, 0.004, 0.655)], [0.05, 0.042], K, 'avambraccio', seg=12)
        B.ell((sx * 0.328, -0.05, 0.93), (0.058, 0.045, 0.06), VL, 'avambraccio', seg=10, n=6)
        # la falda e la piastra della coscia, il ginocchio, lo schiniere
        B.ell((sx * 0.14, 0.055, 0.55), (0.1, 0.085, 0.09), V, 'gamba+', seg=14, n=7, p=3.4)
        B.ell((sx * 0.128, 0.055, 0.45), (0.086, 0.075, 0.06), VL, 'gamba+', seg=14, n=7, p=3.4)
        B.ell((sx * 0.112, 0.085, 0.345), (0.066, 0.05, 0.055), VD, 'stinco', seg=12, n=7)
        B.ell((sx * 0.114, 0.045, 0.2), (0.078, 0.078, 0.105), V, 'stinco', seg=14, n=7, p=3.2)
        bullone((sx * 0.112, 0.137, 0.35), 'stinco')
    # il serbatoio dei colpi sulla schiena, con le cinghie
    y = B.S(math.pi, 1.0, 0.1)[1]
    B.box((0, y - 0.055, 1.0), (0.15, 0.065, 0.15), VD, 'busto_')
    for z in (0.92, 1.08):
        B.box((0, y - 0.057, z), (0.154, 0.068, 0.012), K, 'busto_')
    B.tube([(-0.09, y - 0.055, 1.15), (-0.09, y - 0.055, 1.18)], 0.03, BU, 'busto_', seg=10)


@chi('tornitore', pancia=0.35, largo=1.08, cappello='lana', capelli='corti', occhiali='tondi', baffi=((0.42, 0.4, 0.38), 'folti'), sopracciglia=(0.4, 0.38, 0.36), rughe=True, naso=1.2, sorriso=0.006)
def tornitore(B):
    """il tornitore della fabbrica di Navi: giacca imbottita, grembiule di cuoio unto, un tubo appena tornito in mano"""
    pantaloni(B, None, fondo=0.27)
    scarpe(B, 'stivali', (0.16, 0.12, 0.09), (0.3, 0.24, 0.18))
    F = fufaika(B)
    ring = lambda z, o: [B.S(TAU * j / 24, z, o) for j in range(24)]
    B.plate(B.S, lambda t: (-0.75 + 0.2 * t, 0.75 - 0.2 * t), (0.62, 1.14), lambda u, v: (0.34, 0.2, 0.11) if (int(u * 5) + int(v * 6)) % 5 else (0.22, 0.13, 0.08), 'busto', None, 6, 6, 0.05)
    p = B.S(0.4, 1.06, 0.07)
    for j, c in enumerate((STEEL, (0.9, 0.75, 0.2), (0.75, 0.13, 0.1))):  # calibro, matita e cacciavite nel taschino
        B.tube([(p[0] - 0.03 + j * 0.022, p[1], p[2] - 0.03), (p[0] - 0.03 + j * 0.022, p[1], p[2] + 0.05)], 0.006, c, 'busto', seg=6)

    def tubo(x, y, z):
        B.tube([(x, y - 0.07, z), (x, y + 0.16, z)], 0.021, (0.12, 0.12, 0.13), 'avambraccio', seg=12)
        B.tube([(x, y + 0.155, z), (x, y + 0.165, z)], 0.012, STEEL, 'avambraccio', seg=10)
    presa(B, tubo)


# ================================================================ quelli col nome
@chi('filipp-rotonov', largo=0.97, capelli='lunghi', lunghezza=0.94, orecchie_coperte=True, baffi=((0.3, 0.2, 0.12), 'spioventi'), sopracciglia=(0.3, 0.2, 0.12), naso=1.15, palpebre=28, sorriso=-0.004, occhi=(0.35, 0.3, 0.2))
def filipp(B):
    """Filipp Rotonov, il cassiere dello Sputnik: cappotto nero, grembiule unto, scarpe blu"""
    pantaloni(B, None, largo=0.012, fondo=0.065)
    scarpe(B, 'ginnastica', (0.16, 0.3, 0.72), WHITE)
    F = cappotto(B, z0=0.40, bottoni=(0.2, 0.18, 0.18))
    ring = lambda z, o: [B.S(TAU * j / 24, z, o) for j in range(24)]
    B.rings([ring(1.23, 0.006), ring(1.25, 0.014), ring(1.32, 0.012), ring(1.325, 0.002)], (0.12, 0.12, 0.14), 'collo')
    grembiule(B, F, (0.85, 0.82, 0.73), 0.36, unto=[(0.52, 0.4, 0.24), (0.45, 0.33, 0.2), (0.62, 0.2, 0.14)], off=0.034)


@chi('franciscu-conturv', largo=0.88, capelli='lunghi', lunghezza=1.16, orecchie_coperte=True, occhiali='scuri', naso=0.95, sopracciglia=(0.32, 0.21, 0.13), sopr=0.007)
def franciscu(B):
    pantaloni(B, None, largo=0.008, fondo=0.075)
    scarpe(B, 'ginnastica', (0.13, 0.12, 0.12), WHITE)
    felpa(B)


@chi('venditore-armi', pancia=0.85, largo=1.1, capelli='corona', naso=1.2, sopracciglia=(0.55, 0.52, 0.48), rughe=True, cipiglio=0.012, mascella=1.6, palpebre=22, sorriso=-0.003, occhi=(0.4, 0.5, 0.55), calzini=(0.82, 0.8, 0.74))
def venditore(B):
    """Yevgeny Prigozhin, il venditore d'armi del garage aperto"""
    bacino(B, off=0.012)
    gambe(B, off=0.01, largo=0.014, riga=(WHITE, (0.1, -0.16)))
    scarpe(B, 'ciabatte', (0.15, 0.15, 0.16), (0.1, 0.1, 0.1))
    felpa(B, off=0.022)
    B.tube([B.S(a, 1.24 - 0.085 * max(0, math.cos(a)) ** 2, 0.036) for a in [TAU * i / 24 for i in range(25)]], 0.006, GOLD, 'busto', seg=6, cap=(False, False))
    B.tube([(WRX + 0.05 * math.cos(TAU * j / 12), 0.018 + 0.05 * math.sin(TAU * j / 12), WR - 0.02) for j in range(13)], 0.009, GOLD, 'avambraccio', seg=6, cap=(False, False))
    B.ell((WRX + 0.055, 0.018, WR - 0.02), (0.009, 0.022, 0.022), WHITE, 'avambraccio', seg=12, n=5)


@chi('ponchutov', pancia=0.9, largo=1.08, cappello='coppola', capelli='corti', baffi=((0.2, 0.15, 0.11), 'folti'), sopracciglia=(0.2, 0.15, 0.11), sopr=0.008, guance=True, naso=1.35, mascella=1.35, palpebre=18, sorriso=0.012, occhi=(0.32, 0.4, 0.3))
def ponchutov(B):
    """Ponchutov, il meccanico: maglia a righe da marinaio, salopette unta, chiave inglese in mano e straccio in tasca"""
    OLIO = (0.09, 0.08, 0.075)
    pantaloni(B, None, slot='maglia', off=0.01, largo=0.018)
    scarpe(B, 'scarpe', (0.17, 0.13, 0.1), (0.1, 0.09, 0.08))
    B.shell(0.72, 1.25, lambda a, z: (0.2, 0.28, 0.46) if int(z * 22) % 2 else (0.88, 0.87, 0.82), None, 0.006, step=0.012)
    braccia(B, None, (0.8, 0.8, 0.76), corte=True)
    ring = lambda z, o: [B.S(TAU * j / 26, z, o) for j in range(26)]
    B.rings([ring(1.235, 0.005), ring(1.245, 0.014), ring(1.262, 0.008), ring(1.262, 0.0)], (0.2, 0.28, 0.46), 'busto')
    B.shell(0.68, 0.86, N, 'maglia', 0.017)      # la salopette: vita, pettorina, bretelle
    B.plate(B.S, (-0.62, 0.62), (0.84, 1.1), N, 'busto', 'maglia', 10, 8, 0.02)
    B.sew(-0.3, 0.3, 0.95, 1.06, mul(N, 0.82), 'maglia', 0.027, 6, 4)
    for sx in (-1, 1):
        B.plate(B.S, tuple(sorted((sx * 0.4, sx * 0.62))), (1.08, 1.235), N, 'busto', 'maglia', 2, 7, 0.024)
        a = math.pi - sx * 0.46
        B.plate(B.S, (a - 0.12, a + 0.12), (0.84, 1.235), N, 'busto', 'maglia', 2, 12, 0.02)
        B.button(sx * 0.5, 1.075, STEEL, 0.032, 0.017)
        B.ell((sx * 0.108, 0.088, KNEE), (0.046, 0.02, 0.055), (0.2, 0.2, 0.22), 'gamba', seg=10, n=6, p=3)
    for a, z, r in ((0.35, 0.8, 0.04), (-0.45, 0.89, 0.03), (-0.12, 0.76, 0.05), (0.2, 0.92, 0.022)):      # l'unto
        x, y, q = B.S(a, z, 0.022)
        B.ell((x, y, q), (r, 0.006, r * 0.75), OLIO, 'busto', seg=9, n=5)
    x, y, z = B.S(-2.35, 0.74, 0.035)      # lo straccio che esce dalla tasca
    B.box((x, y, z - 0.05), (0.045, 0.012, 0.085), (0.68, 0.24, 0.2), 'busto')
    B.box((x + 0.02, y - 0.012, z - 0.12), (0.022, 0.01, 0.05), (0.55, 0.19, 0.16), 'busto')

    def chiave(x, y, z):
        B.tube([(x, y - 0.05, z), (x, y + 0.24, z)], [0.013, 0.016], STEEL, 'avambraccio', seg=8, flat=0.6)
        for d in (-0.024, 0.024):
            B.tube([(x, y + 0.23, z + d * 0.4), (x, y + 0.265, z + d * 1.3), (x, y + 0.3, z + d)], [0.017, 0.016, 0.009], STEEL, 'avambraccio', seg=7)
    presa(B, chiave)


@chi('portinaia', pancia=0.95, seno=0.9, largo=1.1, cappello='fazzoletto', capelli='corti', orecchie_coperte=True, occhiali='oro', rughe=True, guance=True, naso=1.15, sopracciglia=(0.68, 0.67, 0.64), palpebre=24, sorriso=-0.002, calzini=(0.6, 0.45, 0.35))
def portinaia(B):
    F = gonna(B, 0.2, largo=0.05)
    stampa(B, F, 0.24, 0.54, FIORI, 36)
    calze(B, (0.6, 0.45, 0.35), 0.3)
    scarpe(B, 'ciabatte', (0.5, 0.2, 0.2), (0.25, 0.18, 0.15))
    cardigan(B, z0=0.56, camicetta=(0.55, 0.65, 0.85), falda=0.06)
    for sx in (-1, 1):       # la catenella degli occhiali
        B.tube([(sx * 0.178, -0.005, 1.54), (sx * 0.2, -0.02, 1.42), (sx * 0.15, 0.01, 1.3)], 0.003, GOLD, 'testa', seg=4)
    x, y, z = B.S(0.62, 0.66, 0.05)      # le chiavi del palazzo
    B.tube([(x + 0.02 * math.cos(TAU * j / 10), y, z + 0.02 * math.sin(TAU * j / 10)) for j in range(11)], 0.004, STEEL, 'busto', seg=5, cap=(False, False))
    for d in (-0.35, 0.05, 0.4):
        B.tube([(x, y + 0.004, z - 0.015), (x + 0.06 * math.sin(d), y + 0.008, z - 0.075)], [0.007, 0.005], mul(STEEL, 1 + d * 0.4), 'busto', seg=5)


# ================================================================ si fanno tutti
def pose(rig, sc, **p):
    for n, a in p.items():
        b = rig.pose.bones.get(n.replace('_', '-'))
        b.rotation_mode = 'XYZ'
        b.rotation_euler = a if isinstance(a, tuple) else (a, 0, 0)


COLORI = {'pelle': (0.87, 0.66, 0.54), 'maglia': (0.3, 0.38, 0.55), 'sotto': (0.24, 0.24, 0.29), 'capelli': (0.28, 0.18, 0.11), 'fazzoletto': (0.68, 0.2, 0.2), 'berretto': (0.36, 0.33, 0.28), 'camicia': (0.9, 0.88, 0.82)}


def foto(rigs, cartella, nome):
    """due file: davanti di tre quarti e, sotto, seduti"""
    s = bpy.context.scene
    mats = {}
    for ob in bpy.data.objects:
        if ob.type != 'MESH':
            continue
        slot = ob.name.split('.')[0].replace('colore_', '') if ob.name.startswith('colore_') else None
        if slot not in mats:
            m = mats[slot] = bpy.data.materials.new(str(slot))
            m.use_nodes = True
            nt = m.node_tree
            bs = nt.nodes['Principled BSDF']
            bs.inputs['Roughness'].default_value = 0.75
            vc = nt.nodes.new('ShaderNodeVertexColor')
            if slot:
                mx = nt.nodes.new('ShaderNodeMix')
                mx.data_type, mx.blend_type = 'RGBA', 'MULTIPLY'
                mx.inputs[0].default_value = 1
                mx.inputs[7].default_value = tuple(s2l(c) / s2l(0.62) for c in COLORI.get(slot, (0.6, 0.6, 0.6))) + (1,)
                nt.links.new(vc.outputs[0], mx.inputs[6])
                nt.links.new(mx.outputs[2], bs.inputs[0])
            else:
                nt.links.new(vc.outputs[0], bs.inputs[0])
        ob.data.materials.clear()
        ob.data.materials.append(mats[slot])
    w = bpy.data.worlds.new('w')
    s.world = w
    w.use_nodes = True
    w.node_tree.nodes['Background'].inputs[0].default_value = (0.5, 0.55, 0.62, 1)
    w.node_tree.nodes['Background'].inputs[1].default_value = 0.75
    li = bpy.data.objects.new('sole', bpy.data.lights.new('sole', 'SUN'))
    li.data.energy = 2.4
    li.rotation_euler = (0.8, 0.2, -0.5)
    s.collection.objects.link(li)
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam'))
    cam.data.type = 'ORTHO'
    s.collection.objects.link(cam)
    s.camera = cam
    s.render.engine = 'BLENDER_EEVEE'
    s.view_settings.view_transform = 'Standard'
    n = len(rigs)
    for tag, turn, seat in (('davanti', 155, 0), ('dietro', -20, 0), ('seduti', 130, 1)):
        for i, (rig, sc) in enumerate(rigs):
            rig.location = ((i - (n - 1) / 2) * 0.98, 0, 0)
            rig.rotation_euler = (0, 0, rad(turn))
            if seat:
                pose(rig, sc, gamba_s=1.5, gamba_d=1.5, stinco_s=-1.5, stinco_d=-1.5, braccio_s=0.45, braccio_d=0.45, avambraccio_s=0.8, avambraccio_d=0.8, palpebre=-1.25)
        cam.data.ortho_scale = n * 0.98
        cam.location = (0, -8, 1.6)
        cam.rotation_euler = (Vector((0, 0, 0.88)) - cam.location).to_track_quat('-Z', 'Y').to_euler()
        s.render.resolution_x = min(1900, 420 * n)
        s.render.resolution_y = int(s.render.resolution_x / (n * 0.98) * 2.0)
        s.render.filepath = os.path.join(cartella, f'{nome}-{tag}.png')
        bpy.ops.render.render(write_still=True)


def main():
    argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    cart = None
    if '--foto' in argv:
        i = argv.index('--foto')
        cart = argv[i + 1]
        del argv[i:i + 2]
    scrivi = '--niente-file' not in argv
    argv = [a for a in argv if not a.startswith('--')]
    nomi = argv or list(TUTTI)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    base = os.path.dirname(QUI)
    rigs = []
    for nome in nomi:
        sc, s, f = TUTTI[nome]
        B = Body(nome, s)
        testa(B)
        f(B)
        rig = B.make(sc)
        rigs.append((rig, sc))
        tris = sum(sum(len(p.vertices) - 2 for p in o.data.polygons) for o in rig.children)
        line = f'GENTE {nome}: {tris} triangoli'
        if scrivi:
            pid = nome
            for k in ('persona', 'abitante', 'invitato', 'musicista', 'impiegato-navi', 'guardia-banca'):
                if nome.startswith(k + '-'):
                    pid = k
            os.makedirs(os.path.join(base, pid), exist_ok=True)
            for o in bpy.context.view_layer.objects:
                o.select_set(False)
            rig.select_set(True)
            for o in rig.children:
                o.select_set(True)
            path = os.path.join(base, pid, nome + '.glb')
            bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', use_selection=True, export_yup=True, export_vertex_color='ACTIVE', export_materials='NONE', export_animations=False, export_skins=True, export_extras=False)
            line += f', {os.path.getsize(path) // 1024} KB'
        print(line)
    if scrivi and not argv:
        for i, (rig, _) in enumerate(rigs):
            rig.location.x = (i % 12) * 1.0
            rig.location.y = -(i // 12) * 1.5
        bpy.ops.wm.save_as_mainfile(filepath=os.path.join(QUI, 'gente.blend'), compress=True)
    if cart:
        foto(rigs, cart, nomi[0] if len(nomi) == 1 else 'fila-' + nomi[0])


main()
