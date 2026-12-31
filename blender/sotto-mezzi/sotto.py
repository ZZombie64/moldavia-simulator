# Il sotto dei mezzi (Phil, 31 dicembre): prima era una lastra liscia. Pianale a nervature, longheroni, coppa e cambio, albero di
# trasmissione, ponte, serbatoio, tubo di scarico, tubicini, fango. Un file per mezzo, che il catalogo mette insieme alla scocca
# (k.model('sotto-mezzi', <variante>)): le scocche e quello che ci si monta sopra non si toccano.
# Senza finestra: blender -b --python blender/sotto-mezzi/sotto.py -- <cartella blender>
# Coordinate del gioco: x avanti, y su, z a destra, origine a terra. Sotto i 15 cm non scende niente: ci sono i cordoli, e
# l'auto della fuga che si abbassa.
import math
import os
import random
import sys

import bpy

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', 'berlina'))
_argv, sys.argv = sys.argv, [a for a in sys.argv if a != '--']  # importare la berlina non deve rifarla
import carrozzeria as K  # noqa: E402

sys.argv = _argv
M = K.M
K.PAL.update({  # più chiari del vero: lì sotto è sempre ombra, e nel gioco se no non si vede niente
    'fondo': ('clay', (0.3, 0.285, 0.26)), 'nerva': ('clay', (0.4, 0.38, 0.345)), 'telaio': ('clay', (0.2, 0.2, 0.2)),
    'ghisa': ('clay', (0.52, 0.51, 0.48)), 'allu': ('clay', (0.74, 0.74, 0.71)), 'tubo': ('clay', (0.62, 0.45, 0.33)),
    'serba': ('clay', (0.42, 0.44, 0.43)), 'fango': ('clay', (0.5, 0.41, 0.29)), 'rugg': ('clay', (0.52, 0.32, 0.21)),
    'rame': ('clay', (0.74, 0.46, 0.27)), 'olio': ('clay', (0.09, 0.08, 0.07)),
})
K.NAMES[:] = list(K.PAL)


def pianale(m, y, pezzi, passo=0.24):
    """lastre d'antirombo a filo della scocca, con le nervature stampate per traverso: pezzi = [(x0, x1, mezza larghezza)…]"""
    for x0, x1, w in pezzi:
        m.box(x0, x1, y - 0.006, y + 0.004, -w, w, 'fondo')
        n = max(1, round((x1 - x0) / passo))
        for i in range(n):
            x = x0 + (i + 0.5) * (x1 - x0) / n
            for s in (-1, 1):
                a, b = 0.12, w - 0.05
                if b - a > 0.08:
                    m.box(x - 0.035, x + 0.035, y - 0.014, y, *sorted((s * a, s * b)), 'nerva', 0.006)


def longheroni(m, y, z, x0, x1, h=0.035, w=0.035, traverse=(), mat='telaio'):
    for s in (-1, 1):
        m.box(x0, x1, y - h, y + 0.004, s * z - w, s * z + w, mat, 0.008)
        for i in range(int((x1 - x0) / 0.45)):  # i fori di scolo
            x = x0 + 0.25 + i * 0.45
            m.lathe((x, y - h - 0.001, s * z), [(0, 0.012), (0.002, 0.012)], 'olio', 'y', 8)
    for x in traverse:
        m.box(x - 0.04, x + 0.04, y - h - 0.004, y + 0.004, -z - w, z + w, mat, 0.008)


def motore(m, x, y, z=0.0, traverso=False):
    """la coppa dell'olio con le alette e il tappo, la campana e la scatola del cambio"""
    if traverso:
        m.obox((x, y + 0.02, z - 0.12), (0.13, 0.05, 0.13), 'ghisa', q=0.03)
        m.lathe((x - 0.02, y + 0.035, z + 0.02), [(0, 0.075), (0.05, 0.085), (0.09, 0.07), (0.16, 0.05)], 'allu', 'z', 14)
        for i in range(4):
            m.box(x - 0.11, x + 0.11, y - 0.034, y, z - 0.21 + i * 0.05, z - 0.205 + i * 0.05, 'telaio')
        m.lathe((x - 0.09, y - 0.036, z - 0.12), [(0, 0.013), (0.01, 0.013)], 'allu', 'y', 6)
        return
    m.obox((x + 0.05, y + 0.015, z), (0.2, 0.05, 0.12), 'ghisa', q=0.03)
    for i in range(5):
        m.box(x - 0.1 + i * 0.07, x - 0.092 + i * 0.07, y - 0.04, y, z - 0.1, z + 0.1, 'telaio')
    m.lathe((x + 0.2, y - 0.038, z + 0.05), [(0, 0.013), (0.01, 0.013)], 'allu', 'y', 6)
    m.lathe((x - 0.24, y + 0.045, z), [(-0.02, 0.07), (0.03, 0.085), (0.09, 0.095), (0.1, 0.095)], 'allu', 'x', 14)
    m.lathe((x - 0.62, y + 0.045, z), [(0, 0.035), (0.03, 0.055), (0.2, 0.06), (0.4, 0.07)], 'allu', 'x', 12)
    for dx in (0.12, 0.2, 0.28):
        m.lathe((x - 0.62 + dx, y + 0.045, z), [(0, 0.071), (0.01, 0.071)], 'ghisa', 'x', 12)
    m.box(x - 0.5, x - 0.42, y - 0.025, y + 0.02, z - 0.27, z + 0.27, 'telaio', 0.008)  # la traversa che lo regge
    m.obox((x - 0.02, y - 0.037, z - 0.06), (0.1, 0.003, 0.04), 'olio')  # perde olio da sempre


def cardano(m, x0, x1, y, r=0.027, meta=True):
    """l'albero di trasmissione coi giunti e il supporto in mezzo"""
    m.tube([(x0, y, 0), (x1, y, 0)], r, 'ghisa', 10)
    for x, s in ((x0, -1), (x1, 1)):
        m.lathe((x, y, 0), [(-0.02, r * 1.35), (0.02, r * 1.35)], 'allu', 'x', 10)
        for rx in (0.0, math.pi / 2):
            m.obox((x + s * 0.028, y, 0), (0.018, r * 1.3, r * 0.4), 'telaio', rx=rx, q=0.004)
    if meta:
        x = (x0 + x1) / 2
        m.lathe((x, y, 0), [(-0.022, r * 1.55), (0.022, r * 1.55)], 'gomma', 'x', 12)
        m.box(x - 0.022, x + 0.022, y + r * 1.2, y + r * 1.2 + 0.012, -0.15, 0.15, 'telaio')


def ponte(m, x, y, z, r=0.032, palla=0.085, n=14):
    """il ponte rigido: la scatola del differenziale coi bulloni attorno al coperchio, e i due tubi fino alle ruote"""
    m.tube([(x, y, -z), (x, y, z)], r, 'telaio', 10)
    m.lathe((x, y, 0.02), [(-palla, palla * 0.5), (-palla * 0.6, palla * 0.92), (0, palla), (palla * 0.6, palla * 0.92), (palla, palla * 0.5)], 'ghisa', 'z', n)
    m.lathe((x + palla * 0.8, y, 0), [(0, palla * 0.62), (palla * 0.7, palla * 0.42)], 'ghisa', 'x', 10)
    m.lathe((x - palla * 0.98, y, 0.02), [(-0.012, palla * 0.6), (0.02, palla * 0.82)], 'allu', 'x', n)
    for i in range(8):
        a = math.tau * i / 8
        m.lathe((x - palla * 0.98 - 0.008, y + palla * 0.7 * math.sin(a), 0.02 + palla * 0.7 * math.cos(a)), [(-0.006, 0.008), (0.006, 0.008)], 'telaio', 'x', 6)


def balestre(m, x, y, z, su, lungo=0.52, fogli=4, vero=True):
    """le foglie ad arco sotto il telaio, coi cavallotti sul ponte"""
    for s in (-1, 1):
        for f in range(fogli):
            k = lungo * (1 - f * 0.2)
            pts = [(x + k * t, y - f * 0.013 + (su - y) * (t * k / lungo) ** 2) for t in (-1, -0.5, 0, 0.5, 1)]
            m.loft([[(a, b, s * z - 0.03), (a, b, s * z + 0.03), (a, b + 0.01, s * z + 0.03), (a, b + 0.01, s * z - 0.03)] for a, b in pts], 'telaio' if f % 2 else 'rugg')
        for dx in (-0.045, 0.045):
            m.box(x + dx - 0.008, x + dx + 0.008, y - fogli * 0.013 - 0.012, y + 0.07, s * z - 0.042, s * z + 0.042, 'ghisa')
        for e in (-1, 1):
            m.lathe((x + e * lungo, su + 0.004, s * z - 0.04), [(0, 0.022), (0.08, 0.022)], 'ghisa', 'z', 8)


def serbatoio(m, x0, x1, y0, y1, z0, z1):
    m.box(x0, x1, y0, y1, z0, z1, 'serba', 0.03)
    for t in (0.25, 0.75):  # le fasce che lo tengono, col tirante
        x = x0 + (x1 - x0) * t
        m.box(x - 0.014, x + 0.014, y0 - 0.004, y1 + 0.004, z0 - 0.004, z1 + 0.004, 'telaio')
        m.lathe((x, y0 - 0.012, z1 - 0.05), [(0, 0.01), (0.01, 0.01)], 'allu', 'y', 6)
    m.box((x0 + x1) / 2 - 0.06, (x0 + x1) / 2 + 0.06, y0 - 0.008, y0 + 0.004, (z0 + z1) / 2 - 0.09, (z0 + z1) / 2 + 0.09, 'nerva', 0.003)


def scarico(m, pts, r=0.022, pancia=None, ganci=()):
    """il tubo dal collettore a dove comincia la marmitta che si monta; pancia: il silenziatore di mezzo (centro, mezze misure)"""
    m.tube(pts, r, 'tubo', 10)
    if pancia:
        c, h = pancia
        m.obox(c, h, 'ghisa', q=min(h) * 0.6)
        for e in (-1, 1):
            m.box(c[0] + e * h[0] * 0.8 - 0.006, c[0] + e * h[0] * 0.8 + 0.006, c[1] - h[1] - 0.003, c[1] + h[1] + 0.003, c[2] - h[2] - 0.003, c[2] + h[2] + 0.003, 'rugg', 0.004)
    for x, y, z, su in ganci:  # i gommini che lo tengono
        m.box(x - 0.012, x + 0.012, y, su, z - 0.02, z + 0.02, 'gomma')
        m.lathe((x, y, z), [(-0.012, r + 0.006), (0.012, r + 0.006)], 'telaio', 'x', 10)


def tubicini(m, y, x0, x1, z=0.17):
    """freni e benzina, lungo il longherone, e il cavo del freno a mano che si apre a V"""
    for k, c in ((0.0, 'rame'), (0.018, 'telaio')):
        m.tube([(x0, y, -z - k), (x0 - 0.3, y, -z - k - 0.02), (x1 + 0.35, y, -z - k - 0.02), (x1, y, -z - k + 0.03)], 0.0055, c, 5)
        n = int((x0 - x1) / 0.5)
    for i in range(n):
        x = x1 + 0.4 + i * 0.5
        m.box(x - 0.012, x + 0.012, y - 0.008, y + 0.012, -z - 0.05, -z + 0.0, 'allu')


def freno_a_mano(m, y, x0, x1, z):
    for s in (-1, 1):
        m.tube([(x0, y, 0.075 * s), (x0 - 0.15, y, 0.08 * s), (x1, y, z * s)], 0.006, 'olio', 5)


def sterzo(m, x, y, z):
    """la scatola guida coi tiranti, e la barra antirollio davanti"""
    m.tube([(x, y, -z * 0.62), (x, y, z * 0.62)], 0.022, 'ghisa', 10)
    for s in (-1, 1):
        m.tube([(x, y, s * z * 0.6), (x, y, s * z * 0.8)], [0.032, 0.02], 'gomma', 10)
        m.tube([(x, y, s * z * 0.78), (x, y, s * z)], 0.01, 'allu', 8)
    m.tube([(x - 0.12, y, -z), (x + 0.16, y - 0.005, -z * 0.86), (x + 0.16, y - 0.005, z * 0.86), (x - 0.12, y, z)], 0.011, 'telaio', 7)


def fango(m, rnd, y, posti, n=9):
    """schizzi secchi dietro le ruote: chiazze basse, irregolari"""
    for x, z, rx, rz in posti:
        for _ in range(n):
            cx, cz = x + rnd.uniform(-rx, rx), z + rnd.uniform(-rz, rz)
            r = rnd.uniform(0.02, 0.065)
            k = 7
            a0 = rnd.random() * 6
            poly = [(cx + r * rnd.uniform(0.6, 1.3) * 1.5 * math.cos(a0 + math.tau * i / k), cz + r * rnd.uniform(0.6, 1.2) * math.sin(a0 + math.tau * i / k)) for i in range(k)]
            m.loft([[(a, y - 0.004, b) for a, b in poly], [(a, y + 0.012, b) for a, b in poly]], 'fango')


# ---------------------------------------------------------------- i mezzi
def berlina(m, rnd):
    Y = 0.222
    pianale(m, Y, [(1.8, 1.99, 0.66), (0.98, 1.8, 0.275), (-0.62, 0.98, 0.7), (-1.45, -0.62, 0.55), (-1.99, -1.45, 0.66)])
    longheroni(m, Y, 0.235, -1.95, 1.95, traverse=(0.86, -0.56, -1.5))
    longheroni(m, Y, 0.66, -0.58, 0.94, 0.02, 0.03)
    motore(m, 1.36, 0.2)
    cardano(m, 0.7, -0.86, 0.205)
    ponte(m, -1.035, 0.235, 0.29, palla=0.08)
    sterzo(m, 1.14, 0.192, 0.29)
    serbatoio(m, -1.93, -1.56, 0.162, 0.226, -0.6, 0.06)
    scarico(m, [(1.3, 0.21, 0.16), (1.1, 0.188, 0.17), (0.7, 0.186, 0.32), (0.45, 0.186, 0.345), (-0.75, 0.186, 0.345), (-0.98, 0.186, 0.35)],
            pancia=((-0.05, 0.19, 0.345), (0.23, 0.036, 0.07)), ganci=((0.42, 0.186, 0.345, 0.222), (-0.62, 0.186, 0.345, 0.222)))
    tubicini(m, 0.206, 0.95, -0.9)
    freno_a_mano(m, 0.2, 0.05, -0.62, 0.42)
    fango(m, rnd, 0.214, [(0.75, 0.52, 0.17, 0.12), (0.75, -0.52, 0.17, 0.12), (-1.68, 0.5, 0.12, 0.12)])


def fuga(m, rnd):
    """motore di traverso, tira davanti: niente cardano né ponte, ma i semiassi, la traversa dietro e le bombole delle sospensioni"""
    Y = 0.222
    pianale(m, Y, [(1.8, 1.98, 0.68), (0.96, 1.8, 0.365), (-0.84, 0.96, 0.745), (-1.7, -0.84, 0.595), (-1.95, -1.7, 0.7)])
    longheroni(m, Y, 0.33, -0.84, 0.98, traverse=(0.9,))
    longheroni(m, Y, 0.66, -0.8, 0.9, 0.018, 0.03)
    motore(m, 1.4, 0.186, traverso=True)
    for s in (-1, 1):  # i semiassi coi soffietti
        m.tube([(1.385, 0.215, s * 0.3), (1.385, 0.225, s * 0.36)], [0.045, 0.028], 'gomma', 10)
        # il braccio dietro, tirato, e la bombola della sospensione con la sua valvola
        m.obox((-1.08, 0.205, s * 0.44), (0.2, 0.022, 0.035), 'telaio', q=0.01)
        m.lathe((-0.98, 0.2, s * 0.2), [(-0.13, 0.02), (-0.11, 0.034), (0.09, 0.034), (0.11, 0.02)], 'serba', 'x', 12)
        m.tube([(-0.87, 0.205, s * 0.2), (-0.6, 0.207, s * 0.14), (0.7, 0.207, s * 0.12), (0.9, 0.207, s * 0.2)], 0.0065, 'rame', 5)
    m.tube([(-0.9, 0.2, -0.47), (-0.9, 0.2, 0.47)], 0.032, 'telaio', 12)
    m.tube([(-1.27, 0.205, -0.47), (-1.27, 0.205, 0.47)], 0.012, 'ghisa', 8)
    sterzo(m, 1.05, 0.198, 0.355)
    serbatoio(m, -0.78, -0.36, 0.166, 0.226, -0.56, 0.16)
    # il canale dello scarico, col paracalore lucido
    m.box(-0.8, 0.84, 0.212, 0.22, 0.19, 0.295, 'allu', 0.003)
    scarico(m, [(1.15, 0.19, 0.12), (0.92, 0.176, 0.2), (0.7, 0.19, 0.245), (-0.7, 0.19, 0.245), (-0.95, 0.19, 0.27), (-1.12, 0.2, 0.3)],
            pancia=((0.25, 0.19, 0.245), (0.2, 0.034, 0.045)), ganci=((-0.3, 0.19, 0.245, 0.22), (0.62, 0.19, 0.245, 0.22)))
    tubicini(m, 0.206, 0.85, -0.82, 0.24)
    freno_a_mano(m, 0.202, 0.0, -0.8, 0.4)
    fango(m, rnd, 0.214, [(0.72, 0.52, 0.14, 0.12), (0.72, -0.52, 0.14, 0.12), (-1.8, 0.4, 0.08, 0.2)])


def furgone(m, rnd):
    Y = 0.3
    pianale(m, Y, [(2.03, 2.3, 0.88), (1.13, 2.03, 0.475), (-0.93, 1.13, 0.87), (-1.77, -0.93, 0.595), (-2.31, -1.77, 0.89)], 0.28)
    longheroni(m, Y, 0.37, -2.25, 2.25, 0.055, 0.035, traverse=(1.05, 0.1, -0.8, -2.05))
    for x in (0.75, 0.42, -0.25, -0.55):  # le mensole che reggono il cassone
        for s in (-1, 1):
            m.box(x - 0.025, x + 0.025, Y - 0.03, Y, *sorted((s * 0.4, s * 0.84)), 'telaio', 0.006)
    motore(m, 1.6, 0.262)
    cardano(m, 0.95, -1.17, 0.262, 0.032)
    ponte(m, -1.35, 0.3, 0.57, 0.04, 0.105)
    balestre(m, -1.35, 0.235, 0.47, 0.275, 0.5, 3)
    sterzo(m, 1.28, 0.25, 0.47)
    serbatoio(m, -0.72, 0.0, 0.18, 0.3, -0.8, -0.43)
    # la ruota di scorta appesa in fondo
    for prof, c in (([(-0.075, 0.2), (-0.07, 0.26), (-0.03, 0.29), (0.02, 0.29), (0.05, 0.2)], 'gomma'), ([(-0.06, 0.2), (-0.03, 0.12), (-0.035, 0.03)], 'rugg')):
        m.lathe((-1.99, 0.275, -0.08), prof, c, 'y', 20)
    m.box(-2.24, -1.74, 0.186, 0.2, -0.1, -0.06, 'telaio', 0.004)
    scarico(m, [(1.5, 0.25, 0.17), (1.25, 0.235, 0.2), (0.9, 0.235, 0.28), (-0.4, 0.235, 0.28), (-0.72, 0.268, 0.3)], 0.024,
            pancia=((0.35, 0.235, 0.255), (0.26, 0.045, 0.062)), ganci=((0.72, 0.235, 0.28, 0.3), (-0.2, 0.235, 0.28, 0.3)))
    tubicini(m, 0.282, 1.1, -1.2, 0.28)
    freno_a_mano(m, 0.27, 0.2, -1.1, 0.5)
    fango(m, rnd, 0.292, [(0.85, 0.64, 0.2, 0.14), (0.85, -0.64, 0.2, 0.14), (-2.0, 0.65, 0.15, 0.14), (-2.0, -0.65, 0.15, 0.14)])


def scaletta(m, rnd, Y, half, xf, xr, zr, z=0.4, h=0.08, r=0.35, wheel=0.7):
    """il telaio a scala dei furgoni grandi, coi due ponti sulle balestre: lo usano armi, pullmino e jeep"""
    longheroni(m, Y, z, -half, half, h, 0.032, traverse=(half - 0.3, xf - 0.55, 0.0, xr + 0.6, -half + 0.2))
    ponte(m, xr, r, wheel, 0.042, 0.115)
    m.tube([(xf, r - 0.03, -wheel), (xf, r - 0.05, -0.3), (xf, r - 0.05, 0.3), (xf, r - 0.03, wheel)], 0.036, 'telaio', 8)
    su = Y - h - 0.005
    balestre(m, xr, min(r, su) - 0.075, z + 0.09, su, 0.55, 4)
    balestre(m, xf, min(r, su) - 0.075, z + 0.09, su, 0.46, 3)
    motore(m, xf + 0.1, Y - 0.07)
    cardano(m, xf - 0.55, xr + 0.2, (Y - 0.05 + r) / 2, 0.034)


def van(m, rnd):
    Y = 0.42
    pianale(m, Y, [(-2.3, 2.1, 0.88)], 0.4)
    scaletta(m, rnd, Y, 2.2, 1.5, -1.4, 0.6)
    serbatoio(m, -0.65, 0.2, 0.25, 0.42, -0.84, -0.46)
    m.box(-0.5, 0.1, 0.27, 0.42, 0.52, 0.8, 'telaio', 0.02)  # la cassetta della batteria e del compressore: era un frigo
    m.lathe((0.42, 0.33, 0.66), [(-0.16, 0.05), (-0.13, 0.075), (0.13, 0.075), (0.16, 0.05)], 'serba', 'x', 12)
    scarico(m, [(1.6, 0.33, 0.2), (1.1, 0.29, 0.27), (0.6, 0.29, 0.27), (-0.8, 0.29, 0.27), (-1.05, 0.27, 0.3), (-1.7, 0.27, 0.3), (-2.42, 0.29, 0.3)], 0.028,
            pancia=((-0.2, 0.29, 0.25), (0.34, 0.06, 0.085)), ganci=((0.5, 0.29, 0.27, 0.42), (-2.0, 0.28, 0.3, 0.42)))
    tubicini(m, 0.395, 1.2, -1.2, 0.26)
    fango(m, rnd, 0.412, [(0.85, 0.66, 0.16, 0.14), (0.85, -0.66, 0.16, 0.14), (-2.12, 0.66, 0.1, 0.14), (-2.12, -0.66, 0.1, 0.14)])


def pullmino(m, rnd):
    Y = 0.38
    pianale(m, Y, [(-2.45, 2.45, 0.94)], 0.42)
    scaletta(m, rnd, Y, 2.3, 1.45, -1.5, 0.6, r=0.33, wheel=0.76)
    serbatoio(m, -0.5, 0.35, 0.22, 0.38, 0.47, 0.84)
    m.box(-0.35, 0.05, 0.25, 0.38, -0.82, -0.52, 'telaio', 0.02)
    scarico(m, [(1.55, 0.3, -0.2), (1.05, 0.26, -0.27), (-0.8, 0.26, -0.27), (-1.1, 0.25, -0.3), (-1.8, 0.25, -0.3), (-2.45, 0.27, -0.3)], 0.028,
            pancia=((0.35, 0.265, -0.25), (0.32, 0.055, 0.085)), ganci=((0.8, 0.26, -0.27, 0.38), (-2.1, 0.26, -0.3, 0.38)))
    tubicini(m, 0.355, 1.1, -1.2, 0.13)
    fango(m, rnd, 0.372, [(0.8, 0.68, 0.16, 0.14), (0.8, -0.68, 0.16, 0.14), (-2.15, 0.68, 0.1, 0.14), (-2.15, -0.68, 0.1, 0.14)])


def jeep(m, rnd):
    """i ponti, le ruote e il tubo ci sono già nel suo modello: qui il telaio, le balestre, il riduttore coi due alberi"""
    Y = 0.4
    pianale(m, Y, [(0.85, 1.75, 0.44), (-0.8, 0.85, 0.48), (-1.75, -0.8, 0.44)], 0.4)
    longheroni(m, Y, 0.36, -1.9, 1.85, 0.07, 0.03, traverse=(1.72, 0.55, -0.55, -1.7))
    for x, k in ((1.2, 1), (-1.2, -1)):
        m.lathe((x, 0.36, 0.05 * k), [(-0.1, 0.06), (-0.05, 0.11), (0.05, 0.11), (0.1, 0.06)], 'ghisa', 'z', 14)
        balestre(m, x, 0.255, 0.45, 0.325, 0.46, 3)
    motore(m, 0.95, 0.335)
    m.obox((0.08, 0.32, 0.0), (0.13, 0.07, 0.16), 'ghisa', q=0.03)  # il riduttore
    cardano(m, 0.2, 1.1, 0.33, 0.026, False)
    cardano(m, -0.05, -1.1, 0.33, 0.028, False)
    serbatoio(m, -0.75, -0.2, 0.26, 0.4, -0.72, -0.42)
    serbatoio(m, -0.75, -0.2, 0.26, 0.4, 0.44, 0.72)
    tubicini(m, 0.38, 0.9, -1.0, 0.24)
    fango(m, rnd, 0.392, [(0.4, 0.3, 0.3, 0.1), (0.4, -0.3, 0.3, 0.1), (-1.5, 0.0, 0.15, 0.3)])


def filobus(m, rnd):
    """elettrico: motore grosso in mezzo, le cassette delle resistenze, le bombole dell'aria dei freni e delle porte, i cavi"""
    Y = 0.25
    pianale(m, Y, [(4.02, 5.4, 1.12), (-1.98, 2.98, 1.12), (2.98, 4.02, 0.84), (-3.02, -1.98, 0.84), (-5.4, -3.02, 1.12)], 0.6)
    longheroni(m, Y, 0.5, -5.3, 5.3, 0.07, 0.05, traverse=(4.6, 2.2, 0.9, -0.6, -1.7, -3.4, -4.6))
    for x in (3.5, -2.5):
        ponte(m, x, 0.27, 0.86, 0.055, 0.12 if x < 0 else 0.07)
        for s in (-1, 1):  # i soffietti dell'aria ai lati del ponte
            for e in (-1, 1):
                m.lathe((x + e * 0.32, 0.165, s * 0.66), [(0, 0.08), (0.02, 0.105), (0.04, 0.085), (0.06, 0.105), (0.085, 0.08)], 'gomma', 'y', 12)
    m.lathe((-0.75, 0.25, 0.0), [(-0.5, 0.05), (-0.45, 0.115), (0.4, 0.115), (0.46, 0.05)], 'ghisa', 'x', 16)
    for i in range(7):
        m.lathe((-1.12 + i * 0.12, 0.25, 0.0), [(0, 0.122), (0.02, 0.122)], 'telaio', 'x', 16)
    cardano(m, -1.3, -2.3, 0.255, 0.04, False)
    for i, x in enumerate((0.35, 1.0, 1.65)):  # le resistenze, con le griglie
        m.box(x - 0.26, x + 0.26, 0.16, 0.25, 0.62, 1.02, 'serba', 0.01)
        for j in range(6):
            m.box(x - 0.22 + j * 0.08, x - 0.19 + j * 0.08, 0.154, 0.17, 0.66, 0.98, 'olio')
    m.box(-0.2, 1.7, 0.155, 0.25, -1.02, -0.62, 'telaio', 0.015)  # la cassa degli interruttori
    for x in (0.1, 0.75, 1.4):
        m.box(x - 0.012, x + 0.012, 0.148, 0.16, -0.9, -0.74, 'allu')
    for x, z in ((4.7, 0.25), (4.7, -0.25), (-4.0, 0.25), (-4.0, -0.25)):
        m.lathe((x, 0.215, z), [(-0.42, 0.03), (-0.38, 0.075), (0.38, 0.075), (0.42, 0.03)], 'serba', 'x', 12)
        for e in (-0.22, 0.22):
            m.lathe((x + e, 0.215, z), [(-0.015, 0.079), (0.015, 0.079)], 'telaio', 'x', 12)
    for k in range(4):  # il fascio dei cavi
        z = -0.3 + k * 0.03
        m.tube([(4.2, 0.225, z), (2.4, 0.222, z), (1.0, 0.222, z + 0.02), (-0.2, 0.224, z), (-3.4, 0.222, z)], 0.012, ('olio', 'rame', 'olio', 'telaio')[k], 5)
    fango(m, rnd, 0.242, [(2.6, 0.8, 0.25, 0.2), (2.6, -0.8, 0.25, 0.2), (-3.4, 0.8, 0.25, 0.2), (-3.4, -0.8, 0.25, 0.2)], 11)


def strada(m, rnd):
    """le berline del quartiere: le stesse cose della nostra ma in poche facce, ce ne sono tante"""
    Y = 0.24
    for x0, x1, w in ((0.98, 1.95, 0.27), (-0.62, 0.98, 0.72), (-1.45, -0.62, 0.55), (-1.95, -1.45, 0.7)):
        m.box(x0, x1, Y - 0.028, Y + 0.004, -w, w, 'fondo')
    for s in (-1, 1):
        m.box(-1.9, 1.9, Y - 0.04, Y, s * 0.235 - 0.03, s * 0.235 + 0.03, 'telaio')
    m.box(1.15, 1.6, 0.17, Y, -0.12, 0.12, 'ghisa')
    m.tube([(1.15, 0.21, 0), (-0.95, 0.21, 0)], 0.03, 'ghisa', 6)
    m.tube([(-1.035, 0.27, -0.56), (-1.035, 0.27, 0.56)], 0.035, 'telaio', 6)
    m.lathe((-1.035, 0.25, 0), [(-0.08, 0.05), (0, 0.09), (0.08, 0.05)], 'ghisa', 'z', 8)
    m.box(-1.9, -1.52, 0.17, Y, -0.6, 0.05, 'serba')
    m.tube([(1.2, 0.2, 0.17), (0.5, 0.195, 0.35), (-1.1, 0.195, 0.35), (-2.05, 0.195, 0.45)], 0.022, 'tubo', 6)
    m.box(-1.8, -1.4, 0.155, 0.23, 0.31, 0.47, 'ghisa')
    fango(m, rnd, 0.211, [(0.75, 0.5, 0.17, 0.12), (0.75, -0.5, 0.17, 0.12)], 3)


MEZZI = {'berlina': berlina, 'fuga': fuga, 'furgone': furgone, 'van-armi': van, 'pullmino': pullmino, 'fuoristrada': jeep, 'filobus': filobus, 'strada': strada}


def run(base):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    for i, (name, f) in enumerate(MEZZI.items()):
        r = bpy.data.objects.new(f'sotto-mezzi-{name}-radice', None)
        bpy.context.scene.collection.objects.link(r)
        bpy.context.view_layer.update()
        m = M()
        f(m, random.Random(31 + i))
        K.finish(m.obj(), r, names={'clay': 'sotto'})
        bpy.context.view_layer.update()
        K.export(r.name, os.path.join(base, 'sotto-mezzi', f'sotto-mezzi-{name}.glb'))
        r.location = (0, i * 3, 0)
    bpy.ops.outliner.orphans_purge(do_recursive=True)
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(HERE, 'sotto-mezzi.blend'))


if '--' in sys.argv:
    run(os.path.abspath(sys.argv[sys.argv.index('--') + 1]))
