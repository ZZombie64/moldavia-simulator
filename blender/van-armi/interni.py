# Gli interni del furgone delle armi (docs/colpo-banca.md): cabina di lamiera smaltata, sedili di finta pelle a coste, quadro
# coi numeri, e dietro il vano con le casse. La scocca resta in blender/banca/mezzi.py (van_armi).
# Senza finestra: blender -b --factory-startup --python blender/van-armi/interni.py -- <cartella blender>
# Escono tre pezzi: gli interni, il quadro (gira la lancetta) e il volante; li monta vehicles/sidecar.ts.
# Attrezzi e palette dell'auto della fuga. Coordinate del gioco: x avanti, y su, z a destra (chi guida a z -0,47).
import importlib.util
import math
import os
import sys

import bpy
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))
_argv, sys.argv = sys.argv, ['x']
_spec = importlib.util.spec_from_file_location('fuga', os.path.join(HERE, '..', 'auto-fuga', 'carrozzeria.py'))
A = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(A)
sys.argv = _argv
K, M, rect, rpoly, finish, cifre, TAU = A.K, A.M, A.rect, A.rpoly, A.finish, A.cifre, A.TAU

for n, layer, c in (
    ('smalto', 'clay', (0.4, 0.49, 0.46)), ('smalto2', 'clay', (0.3, 0.38, 0.36)), ('crema', 'clay', (0.74, 0.71, 0.6)),
    ('vinile', 'clay', (0.36, 0.17, 0.11)), ('vinile2', 'clay', (0.47, 0.24, 0.15)), ('filo', 'clay', (0.8, 0.7, 0.5)),
    ('avorio', 'clay', (0.86, 0.81, 0.67)), ('oliva', 'clay', (0.3, 0.34, 0.2)), ('oliva2', 'clay', (0.21, 0.24, 0.14)),
    ('paglia', 'clay', (0.76, 0.62, 0.32)), ('legno', 'clay', (0.52, 0.37, 0.22)), ('legno2', 'clay', (0.4, 0.27, 0.16)),
    ('oro', 'clay', (0.85, 0.65, 0.22)), ('rossa', 'clay', (0.68, 0.12, 0.09)), ('blu', 'clay', (0.2, 0.32, 0.5)),
    ('te', 'clay', (0.5, 0.22, 0.06)), ('lampada', 'luce', (1.0, 0.9, 0.66)),
):
    K.PAL[n] = (layer, c)
    K.NAMES.append(n)

DZ = -0.47


def fianco(y):
    """quanto è largo dentro, a quell'altezza"""
    return 0.875 if y < 1.16 else 0.885 - (y - 1.16) * 0.098


def poltrona(m, x, y, z0, z1, posti=1):
    """seduta e schienale di finta pelle a coste verticali, col filo chiaro, sulla cassa di lamiera"""
    c, w = (z0 + z1) / 2, (z1 - z0) / 2
    m.box(x - 0.24, x + 0.2, 0.54, y - 0.13, z0 + 0.03, z1 - 0.03, 'smalto2', 0.01)
    m.box(x + 0.2, x + 0.206, 0.6, y - 0.18, z0 + 0.08, z1 - 0.08, 'smalto', 0.002)
    m.obox((x + 0.01, y - 0.07, c), (0.265, 0.062, w), 'vinile', q=0.035, rz=0.05)
    R = 0.1
    ux, uy = -math.sin(R), math.cos(R)
    P = lambda t, h: (x - 0.235 + ux * t + uy * h, y - 0.02 + uy * t - ux * h)
    m.obox((*P(0.33, 0), c), (0.052, 0.335, w), 'vinile', q=0.035, rz=R)
    n = max(4, round((z1 - z0) / 0.075))
    for i in range(n):
        z = z0 + 0.045 + (z1 - z0 - 0.09) * (i + 0.5) / n
        h = (z1 - z0 - 0.09) / n / 2 - 0.003
        m.obox((x + 0.02, y - 0.012, z), (0.2, 0.014, h), 'vinile2', q=0.011, rz=0.05)
        m.obox((*P(0.31, 0.05), z), (0.012, 0.23, h), 'vinile2', q=0.01, rz=R)
    a, b = P(0.05, 0.053), P(0.655, 0.045)
    m.tube([(*a, z0 + 0.03), (*b, z0 + 0.03), (*b, z1 - 0.03), (*a, z1 - 0.03)], 0.006, 'filo', 6)
    if posti == 2:
        m.box(x - 0.17, x + 0.25, y - 0.002, y + 0.006, c - 0.004, c + 0.004, 'filo')


def cabina(m):
    # pavimento di gomma rigata, passaruota smaltati, la lamiera dei piedi
    m.box(0.34, 1.66, 0.5, 0.54, -0.875, 0.875, 'gomma')
    for i in range(22):
        z = -0.54 + i * 0.0515
        if not -0.14 < z < 0.32:
            m.box(0.98, 1.42, 0.538, 0.545, z - 0.011, z + 0.011, 'gomma2')
    m.hull([(x, y, z) for z in (-0.6, 0.6) for x, y in ((1.42, 0.535), (1.64, 0.8), (1.66, 0.8), (1.66, 0.535))], 'gomma2')
    m.box(1.62, 1.665, 0.78, 0.95, -0.87, 0.87, 'smalto2')
    for s in (-1, 1):
        a, b = sorted((s * 0.575, s * 0.88))
        m.box(1.02, 1.66, 0.5, 0.865, a, b, 'smalto2', 0.035)
        m.box(1.08, 1.62, 0.862, 0.872, a + 0.04, b - 0.04, 'gomma', 0.004)
        for i in range(7):
            m.box(1.12 + i * 0.07, 1.14 + i * 0.07, 0.87, 0.876, a + 0.06, b - 0.06, 'gomma2')
    # la plancia: bordo imbottito, lamiera smaltata, ripiano sotto
    m.prism([(1.69, 1.163), (1.4, 1.168), (1.335, 1.156), (1.315, 1.13), (1.33, 1.102), (1.4, 1.095), (1.69, 1.095)], lambda x, y: (x, y, -0.875), lambda x, y: (x, y, 0.875), 'plastica')
    m.prism([(1.66, 1.1), (1.365, 1.1), (1.352, 1.08), (1.372, 0.935), (1.4, 0.905), (1.66, 0.905)], lambda x, y: (x, y, -0.87), lambda x, y: (x, y, 0.87), 'smalto')
    fx = lambda y: 1.352 + (1.08 - y) * 0.138
    m.box(1.4, 1.66, 0.79, 0.8, 0.33, 0.575, 'smalto2')
    m.box(1.4, 1.41, 0.79, 0.835, 0.33, 0.575, 'smalto2')
    m.obox((1.5, 0.82, 0.45), (0.08, 0.016, 0.085), 'bianco', q=0.004, ry=0.15)  # le bolle di consegna
    m.obox((1.49, 0.84, 0.46), (0.07, 0.006, 0.075), 'filo', q=0.002, ry=-0.1)
    m.box(1.343, 1.36, 1.07, 1.078, -0.86, 0.86, 'cromo', 0.002)
    # la sede del quadro, i tubi del riscaldamento, l'altoparlante
    m.hull([(x, y, DZ + z) for z in (-0.215, 0.215) for x, y in ((1.36, 1.1), (1.335, 1.14), (1.42, 1.255), (1.55, 1.15))], 'plastica')
    for z in (-0.79, -0.13, 0.36, 0.79):
        m.box(1.45, 1.6, 1.164, 1.17, z - 0.07, z + 0.07, 'nero', 0.003)
        for i in range(5):
            m.box(1.47 + i * 0.026, 1.478 + i * 0.026, 1.168, 1.174, z - 0.06, z + 0.06, 'plastica3')
    # in mezzo: radio, interruttori a levetta, chiavi, cursori, posacenere
    y = 1.035
    m.obox((fx(y) - 0.004, y, 0.05), (0.012, 0.034, 0.105), 'nero', q=0.004, rz=-0.13)
    m.box(fx(y) - 0.02, fx(y) - 0.012, y - 0.008, y + 0.02, -0.025, 0.125, 'quadro')
    for i in range(9):
        m.box(fx(y) - 0.0212, fx(y) - 0.019, y + 0.002, y + (0.015 if i % 2 else 0.01), -0.016 + i * 0.0165, -0.0145 + i * 0.0165, 'verde')
    m.box(fx(y) - 0.022, fx(y) - 0.019, y - 0.006, y + 0.018, 0.058, 0.0605, 'ago')
    for z in (-0.042, 0.142):
        m.lathe((fx(y) - 0.012, y, z), [(0, 0.013), (-0.02, 0.012), (-0.022, 0.008)], 'avorio', 'x', 14)
    for i in range(5):
        m.box(fx(y) - 0.024, fx(y) - 0.014, y - 0.028, y - 0.016, -0.02 + i * 0.03, 0.004 + i * 0.03, 'avorio', 0.003)
    y = 0.965
    for i in range(6):
        z = -0.075 + i * 0.05
        m.lathe((fx(y) + 0.002, y, z), [(0, 0.011), (-0.006, 0.011), (-0.007, 0.007)], 'argento', 'x', 10)
        k = 1 if i % 3 else -1
        m.tube([(fx(y) - 0.002, y, z), (fx(y) - 0.024, y + 0.011 * k, z)], [0.0035, 0.0055], 'argento', 7)
        m.box(fx(y - 0.022) - 0.003, fx(y - 0.022) + 0.004, y - 0.027, y - 0.018, z - 0.012, z + 0.012, 'nero')
    z = -0.17
    m.lathe((fx(1.0), 1.0, z), [(0, 0.016), (-0.008, 0.015), (-0.01, 0.01)], 'argento', 'x', 14)
    m.box(fx(1.0) - 0.034, fx(1.0) - 0.008, 0.99, 1.01, z - 0.0015, z + 0.0015, 'metallo', 0.001)
    m.tube([(fx(1.0) - 0.03, 0.992, z), (fx(1.0) - 0.034, 0.965, z), (fx(1.0) - 0.032, 0.94, z)], 0.002, 'argento', 5)
    m.obox((fx(1.0) - 0.032, 0.915, z), (0.004, 0.026, 0.014), 'rossa', q=0.003)
    # il lato di chi sta di fianco: cassetto con la serratura, maniglione
    y = 1.0
    m.obox((fx(y) - 0.002, y, 0.52), (0.007, 0.052, 0.17), 'smalto2', q=0.005, rz=-0.13)
    m.lathe((fx(1.03) - 0.008, 1.03, 0.52), [(0, 0.012), (-0.008, 0.012), (-0.01, 0.006)], 'argento', 'x', 12)
    m.tube([(1.335, 1.12, 0.36), (1.29, 1.13, 0.37), (1.29, 1.13, 0.67), (1.335, 1.12, 0.68)], 0.011, 'nero', 8)
    # sul cruscotto: tre iconcine, il giornale, un mazzolino di plastica
    for i, z in enumerate((0.05, 0.115, 0.18)):
        h = 0.05 if i == 1 else 0.041
        m.obox((1.4, 1.168 + h, z), (0.005, h, 0.029), 'oro', q=0.002, rz=-0.2)
        m.obox((1.3935, 1.168 + h * 0.95, z), (0.002, h * 0.78, 0.021), ('blu', 'rossa', 'blu')[i], rz=-0.2)
        m.lathe((1.3905, 1.168 + h * 1.25, z), [(0, 0.0125), (-0.001, 0.012)], 'oro', 'x', 12)
        m.lathe((1.3893, 1.168 + h * 1.22, z), [(0, 0.0075), (-0.001, 0.007)], 'filo', 'x', 10)
    m.obox((1.47, 1.176, 0.6), (0.075, 0.006, 0.11), 'bianco', q=0.002, ry=0.3)
    for i in range(5):
        m.obox((1.425 + i * 0.02, 1.1825, 0.6 + (i % 2) * 0.012), (0.004, 0.0006, 0.08), 'plastica3', ry=0.3)
    # il cofano del motore fra i sedili, trapuntato, col vassoio: bicchiere di tè, sigarette, cartina
    c0 = [(1.06, 0.54), (1.06, 0.86), (1.12, 0.93), (1.42, 0.96), (1.62, 0.96), (1.62, 0.54)]
    m.hull([(x, y, z) for z, k in ((-0.11, 0.0), (-0.085, 0.022), (0.265, 0.022), (0.29, 0.0)) for x, y in [(a, b if b < 0.6 else b - 0.022 + k) for a, b in c0]], 'vinile')
    for i in range(3):
        for j in range(4):
            m.obox((1.02 + 0.0 + 0.032, 0.61 + i * 0.09, -0.043 + j * 0.089), (0.012, 0.04, 0.04), 'vinile2', q=0.011)
    m.obox((1.25, 0.957, 0.09), (0.09, 0.008, 0.13), 'legno2', q=0.004, rz=0.09)
    m.lathe((1.24, 0.964, 0.03), [(0, 0.026), (0.004, 0.028), (0.05, 0.03), (0.05, 0.027), (0.044, 0.026)], 'argento', 'y', 14)
    m.lathe((1.24, 0.99, 0.03), [(0, 0.0255), (0.032, 0.0265), (0.033, 0.02)], 'te', 'y', 12)
    m.tube([(1.24, 0.975, 0.06), (1.24, 0.976, 0.078), (1.24, 1.0, 0.078), (1.24, 1.0, 0.058)], 0.004, 'argento', 6)
    m.obox((1.27, 0.975, 0.12), (0.028, 0.011, 0.042), 'bianco', q=0.002, ry=0.4, rz=0.08)
    m.obox((1.27, 0.9865, 0.12), (0.028, 0.001, 0.014), 'rossa', ry=0.4, rz=0.08)
    m.obox((1.21, 0.968, 0.17), (0.05, 0.006, 0.03), 'filo', q=0.002, ry=-0.3, rz=0.08)
    # cambio, freno a mano, pedali
    m.lathe((0.99, 0.54, -0.13), [(0, 0.075), (0.02, 0.07), (0.035, 0.055), (0.05, 0.056), (0.065, 0.04), (0.08, 0.041), (0.11, 0.018)], 'nero', 'y', 14)
    m.tube([(0.99, 0.62, -0.13), (1.0, 0.8, -0.13), (0.965, 1.02, -0.12)], [0.011, 0.01, 0.008], 'argento', 8)
    m.lathe((0.965, 1.01, -0.12), [(0, 0.012), (0.012, 0.024), (0.035, 0.03), (0.055, 0.024), (0.066, 0.01)], 'avorio', 'y', 14)
    m.tube([(0.9, 0.56, -0.16), (1.0, 0.7, -0.165), (1.02, 0.76, -0.165)], 0.011, 'nero', 8)
    m.tube([(0.995, 0.69, -0.165), (1.045, 0.81, -0.165)], 0.017, 'plastica', 8)
    for z, w in ((-0.52, 0.036), (-0.385, 0.036), (-0.245, 0.024)):
        m.tube([(1.56, 0.84, z), (1.46, 0.72, z), (1.41, 0.665, z)], 0.008, 'metallo', 6)
        m.obox((1.4, 0.66, z), (0.008, 0.045, w), 'gomma', q=0.004, rz=0.75)
        for i in range(4):
            t = (i - 1.5) * 0.02
            m.obox((1.393 - t * 0.68, 0.666 + t * 0.73, z), (0.003, 0.003, w * 0.85), 'plastica3', rz=0.75)
    m.tube([(1.5, 0.9, DZ), (1.3, 1.055, DZ), (1.155, 1.17, DZ)], [0.04, 0.036, 0.028], 'smalto2', 14)
    m.tube([(1.24, 1.1, DZ), (1.2, 1.15, DZ - 0.13), (1.19, 1.16, DZ - 0.17)], [0.006, 0.006, 0.01], 'nero', 7)
    poltrona(m, 0.72, 0.95, DZ - 0.24, DZ + 0.24)
    poltrona(m, 0.72, 0.95, 0.14, 0.82, 2)


def portiera(m, s):
    """il pannello: lamiera smaltata in alto, finta pelle a coste, tasca, maniglie, manovella"""
    Z = lambda d: s * (0.885 - d)
    pan = [(0.48, 0.58), (0.98, 0.58), (1.03, 0.89), (1.58, 0.89), (1.58, 1.125), (0.48, 1.125)]
    m.prism(pan if s > 0 else pan[::-1], lambda x, y: (x, y, Z(0)), lambda x, y: (x, y, Z(0.014)), 'smalto')
    m.box(0.45, 1.64, 1.115, 1.172, Z(-0.03), Z(0.045), 'smalto2', 0.012)
    m.box(0.47, 1.6, 1.165, 1.18, Z(-0.012), Z(0.006), 'gomma')
    m.box(0.54, 1.5, 0.93, 1.085, Z(0.01), Z(0.026), 'vinile', 0.008)
    for i in range(13):
        m.box(0.565 + i * 0.07, 0.623 + i * 0.07, 0.945, 1.07, Z(0.022), Z(0.034), 'vinile2', 0.008)
    m.box(0.54, 1.5, 0.918, 0.928, Z(0.012), Z(0.02), 'cromo', 0.002)
    m.box(0.6, 0.98, 0.895, 0.935, Z(0.012), Z(0.085), 'vinile', 0.016)
    m.box(0.52, 0.96, 0.6, 0.76, Z(0.012), Z(0.05), 'vinile', 0.01)
    m.box(0.53, 0.95, 0.752, 0.764, Z(0.012), Z(0.054), 'filo', 0.003)
    m.obox((0.72, 0.78, Z(0.034)), (0.1, 0.05, 0.007), 'bianco' if s < 0 else 'blu', q=0.002, rz=0.1)
    m.lathe((1.2, 0.99, Z(0.03)), [(0, 0.026), (-s * 0.012, 0.022), (-s * 0.018, 0.012)], 'cromo', 'z', 14)
    m.obox((1.245, 1.0, Z(0.052)), (0.052, 0.007, 0.005), 'cromo', q=0.003, rz=0.2)
    m.lathe((1.29, 1.008, Z(0.054)), [(0, 0.01), (-s * 0.03, 0.012), (-s * 0.034, 0.006)], 'nero', 'z', 10)
    m.lathe((0.68, 1.02, Z(0.03)), [(0, 0.024), (-s * 0.01, 0.022), (-s * 0.012, 0.012)], 'cromo', 'z', 14)
    m.obox((0.73, 1.02, Z(0.047)), (0.06, 0.0085, 0.005), 'cromo', q=0.003)
    # montanti dentro, foderati, col maniglione
    f = lambda y: fianco(y) - 0.03
    m.hull([(x + dx, y, s * (f(y) - dz)) for x, y in ((1.665, 1.17), (1.215, 1.93)) for dx in (-0.045, 0.03) for dz in (0.0, 0.03)], 'crema')
    m.hull([(x, y, s * (f(y) - dz)) for x in (0.345, 0.51) for y in (0.56, 1.93) for dz in (0.0, 0.025)], 'crema')
    m.tube([(1.55, 1.3, s * (f(1.3) - 0.03)), (1.5, 1.33, s * (f(1.33) - 0.06)), (1.38, 1.54, s * (f(1.54) - 0.06)), (1.37, 1.6, s * (f(1.6) - 0.03))], 0.01, 'nero', 8)


def cielo(m):
    m.box(0.33, 1.23, 1.926, 1.95, -0.81, 0.81, 'crema', 0.006)
    for i in range(5):
        m.box(0.45 + i * 0.17, 0.46 + i * 0.17, 1.92, 1.928, -0.79, 0.79, 'filo', 0.003)
    m.hull([(x, y, z) for z in (-0.8, 0.8) for x, y in ((1.17, 1.945), (1.17, 1.915), (1.225, 1.905), (1.245, 1.92))], 'smalto2')
    for z in (DZ, 0.42):  # le alette
        m.obox((1.125, 1.9, z), (0.075, 0.009, 0.2), 'vinile', q=0.007, rz=0.12)
        m.tube([(1.195, 1.905, z - 0.21), (1.195, 1.905, z + 0.21)], 0.006, 'argento', 6)
    m.obox((1.12, 1.888, DZ), (0.035, 0.001, 0.05), 'bianco', rz=0.12)
    m.tube([(1.2, 1.915, 0), (1.17, 1.86, 0)], 0.007, 'nero', 6)  # lo specchietto, col profumo appeso
    m.obox((1.16, 1.835, 0), (0.009, 0.032, 0.115), 'nero', q=0.006, rz=-0.15, ry=0.12)
    m.obox((1.1505, 1.834, 0), (0.001, 0.027, 0.108), 'specchio', rz=-0.15, ry=0.12)
    m.tube([(1.16, 1.81, 0.02), (1.158, 1.74, 0.02)], 0.0015, 'nero', 4)
    for k, (w, y) in enumerate(((0.034, 1.7), (0.027, 1.72), (0.018, 1.74))):
        m.hull([(1.158 + dx, y - 0.018, 0.02 + z) for dx in (-0.002, 0.002) for z in (-w, w)] + [(1.158 + dx, y + 0.016, 0.02) for dx in (-0.002, 0.002)], 'oliva')
    m.box(0.74, 0.9, 1.905, 1.93, -0.06, 0.06, 'argento', 0.006)
    m.box(0.755, 0.885, 1.899, 1.907, -0.047, 0.047, 'lampada', 0.003)


def paratia(m):
    m.box(0.305, 0.34, 0.5, 1.45, -0.875, 0.875, 'smalto', 0.004)
    for z in (-0.62, -0.05, 0.05, 0.62):
        m.box(0.338, 0.346, 0.56, 1.4, z - 0.012, z + 0.012, 'smalto2', 0.003)
    m.box(0.3, 0.345, 1.43, 1.475, -0.86, 0.86, 'smalto2', 0.006)
    for i in range(23):
        z = -0.77 + i * 0.07
        m.tube([(0.322, 1.46, z), (0.322, 1.93, z)], 0.005, 'metallo', 5)
    for y in (1.62, 1.78):
        m.tube([(0.322, y, -0.82), (0.322, y, 0.82)], 0.005, 'metallo', 5)
    # estintore e la giacca appesa
    m.lathe((0.4, 1.05, 0.0), [(0, 0.04), (0.01, 0.05), (0.27, 0.05), (0.31, 0.03), (0.33, 0.014), (0.36, 0.014)], 'rossa', 'y', 16)
    m.box(0.345, 0.45, 1.16, 1.175, -0.055, 0.055, 'argento', 0.003)
    m.tube([(0.4, 1.4, 0), (0.43, 1.42, 0.03), (0.44, 1.3, 0.055), (0.43, 1.15, 0.055)], 0.008, 'nero', 6)
    m.box(0.385, 0.45, 1.405, 1.42, -0.008, 0.008, 'nero', 0.003)


def cassa(m, x, y, z, l, h, w, aperta=False):
    """cassa militare di assi: traverse, angoli di ferro, chiusure, maniglie di corda, la stampigliatura"""
    n = max(2, round(h / 0.13))
    for i in range(n):
        a, b = y + h * i / n + 0.002, y + h * (i + 1) / n - 0.002
        for s in (-1, 1):
            m.box(x - l, x + l, a, b, *sorted((z + s * w, z + s * (w - 0.018))), 'oliva', 0.003)
            m.box(*sorted((x + s * l, x + s * (l - 0.018))), a, b, z - w + 0.018, z + w - 0.018, 'oliva', 0.003)
    m.box(x - l, x + l, y, y + 0.02, z - w, z + w, 'oliva2')
    for s in (-1, 1):
        for d in (-0.62, 0.62):
            m.box(x + d * l - 0.03, x + d * l + 0.03, y, y + h, *sorted((z + s * w, z + s * (w + 0.014))), 'oliva2', 0.004)
        for t in (-1, 1):
            m.box(x + t * l - 0.03 * (t > 0) - 0.002, x + t * l + 0.03 * (t < 0) + 0.002, y + h - 0.06, y + h + 0.002, *sorted((z + s * (w + 0.003), z + s * (w - 0.04))), 'metallo', 0.002)
        X = x + s * l
        m.box(*sorted((X, X + s * 0.014)), y + h * 0.62, y + h * 0.78, z - w * 0.7, z + w * 0.7, 'oliva2', 0.003)
        m.tube([(X + s * 0.012, y + h * 0.6, z - 0.08), (X + s * 0.03, y + h * 0.42, z - 0.05), (X + s * 0.03, y + h * 0.42, z + 0.05), (X + s * 0.012, y + h * 0.6, z + 0.08)], 0.009, 'paglia', 7)
        for i in range(5):  # stampigliatura illeggibile
            m.box(x - l * 0.45 + i * l * 0.18, x - l * 0.45 + i * l * 0.18 + l * (0.12 if i % 2 else 0.08), y + h * 0.42, y + h * 0.56, *sorted((z + s * (w - 0.002), z + s * (w + 0.0015))), 'filo')
    if aperta:
        m.box(x - l + 0.02, x + l - 0.02, y + h * 0.55, y + h * 0.72, z - w + 0.02, z + w - 0.02, 'paglia')
        for i in range(70):
            a = i * 2.4
            r = (i / 70) ** 0.5
            m.obox((x + math.cos(a) * r * (l - 0.07), y + h * 0.74 + (i % 3) * 0.006, z + math.sin(a) * r * (w - 0.06)), (0.045, 0.002, 0.003), 'filo' if i % 3 else 'paglia', ry=a * 1.7, rz=0.12 * ((i % 5) - 2))
        return
    k = max(3, round(2 * w / 0.13))
    for i in range(k):
        m.box(x - l - 0.006, x + l + 0.006, y + h, y + h + 0.018, z - w + 2 * w * i / k + 0.002, z - w + 2 * w * (i + 1) / k - 0.002, 'oliva', 0.003)
    for d in (-0.62, 0.62):
        m.box(x + d * l - 0.03, x + d * l + 0.03, y + h + 0.016, y + h + 0.03, z - w, z + w, 'oliva2', 0.004)
        for s in (-1, 1):
            m.box(x + d * l - 0.018, x + d * l + 0.018, y + h - 0.05, y + h + 0.024, *sorted((z + s * (w + 0.012), z + s * (w + 0.02))), 'argento', 0.003)


def fucile(m, x, y, z, s=1.0, mat='legno2'):
    """fucile coricato lungo x, di fianco: calcio di legno, scatola, caricatore curvo, canna"""
    F = lambda pts, a, b, c: m.prism(pts, lambda u, v: (x + u * s, y + v * s, z + a), lambda u, v: (x + u * s, y + v * s, z + b), c)
    F([(-0.44, -0.07), (-0.43, 0.03), (-0.17, 0.025), (-0.17, -0.015)], -0.014, 0.014, mat)
    F([(-0.17, -0.02), (-0.17, 0.03), (0.1, 0.03), (0.1, -0.02)], -0.015, 0.015, 'nero')
    F([(-0.14, -0.1), (-0.12, -0.02), (-0.085, -0.02), (-0.105, -0.105)], -0.011, 0.011, mat)
    F([(-0.03, -0.02), (0.03, -0.02), (0.075, -0.17), (0.02, -0.185)], -0.01, 0.01, 'metallo')
    F([(0.1, -0.015), (0.1, 0.026), (0.28, 0.022), (0.28, -0.01)], -0.015, 0.015, mat)
    m.tube([(x + 0.27 * s, y + 0.008 * s, z), (x + 0.5 * s, y + 0.008 * s, z)], 0.0075 * s, 'nero', 8)
    F([(0.44, 0.01), (0.445, 0.05), (0.455, 0.05), (0.46, 0.01)], -0.003, 0.003, 'nero')


def vano(m):
    # pianale di assi, passaruota, centine, fodera di compensato
    for i in range(11):
        z = -0.86 + i * 0.1564
        m.box(-2.34, 0.3, 0.5, 0.53, z + 0.002, z + 0.1544, 'legno' if i % 3 else 'legno2', 0.003)
    X = (-2.28, -1.86, -1.42, -0.98, -0.54, -0.1, 0.25)
    for s in (-1, 1):
        a, b = sorted((s * 0.575, s * 0.88))
        m.box(-1.88, -0.92, 0.5, 0.87, a, b, 'smalto2', 0.03)
        for x in X:
            m.hull([(x + dx, y, s * (fianco(y) - d)) for dx in (-0.03, 0.03) for y in (0.53, 1.16, 1.95) for d in (0.0, 0.035)], 'crema')
        for x0, x1 in zip(X, X[1:]):
            m.hull([(x, y, s * (fianco(y) - d)) for x in (x0 + 0.03, x1 - 0.03) for y in (0.9, 1.14) for d in (0.0, 0.012)], 'legno')
            m.hull([(x, y, s * (fianco(y) - d)) for x in (x0 + 0.03, x1 - 0.03) for y in (1.17, 1.93) for d in (0.0, 0.008)], 'crema')
        m.box(-2.3, 0.28, 1.13, 1.17, *sorted((s * 0.83, s * 0.862)), 'metallo', 0.004)
        for x in (-2.05, -1.2, -0.3):  # anelli per le cinghie
            m.tube([(x + 0.03 * math.cos(t), 1.125 + 0.03 * math.sin(t), s * 0.822) for t in [TAU * i / 10 for i in range(10)]], 0.005, 'argento', 5, closed=True)
    m.box(-2.33, 0.3, 1.935, 1.955, -0.8, 0.8, 'crema')
    for x in X:
        m.box(x - 0.03, x + 0.03, 1.905, 1.94, -0.81, 0.81, 'smalto2', 0.005)
    m.box(-1.1, -0.84, 1.895, 1.94, -0.07, 0.07, 'argento', 0.006)
    m.box(-1.08, -0.86, 1.888, 1.897, -0.055, 0.055, 'lampada', 0.003)
    # il carico: casse impilate, una aperta coi fucili nella paglia, la rastrelliera al fianco
    cassa(m, -1.88, 0.53, -0.28, 0.38, 0.34, 0.27)
    cassa(m, -1.9, 0.905, -0.27, 0.34, 0.28, 0.24)
    cassa(m, -1.9, 0.53, 0.3, 0.38, 0.4, 0.25)
    cassa(m, -1.0, 0.53, -0.28, 0.44, 0.38, 0.27)
    cassa(m, -1.02, 0.53, 0.29, 0.42, 0.34, 0.26, True)
    for i in range(3):
        fucile(m, -1.02, 0.8 + i * 0.004, 0.17 + i * 0.12, 0.76)
    m.obox((-1.02, 1.0, -0.28), (0.3, 0.04, 0.2), 'blu', q=0.03)  # la coperta piegata
    m.obox((-1.02, 1.07, -0.28), (0.28, 0.035, 0.19), 'filo', q=0.028)
    for x in (-1.85, -1.05):
        m.box(x - 0.02, x + 0.02, 1.2, 1.76, 0.765, 0.83, 'legno2', 0.004)
    for i in range(4):
        y = 1.29 + i * 0.13
        for x in (-1.85, -1.05):
            m.box(x - 0.022, x + 0.022, y - 0.035, y - 0.02, 0.725, 0.77, 'legno', 0.004)
        fucile(m, -1.45, y, 0.745, 1.0)
    # la copertura: un frigorifero vero, legato con la cinghia
    fx, fz = -0.12, 0.5
    m.box(fx - 0.27, fx + 0.27, 0.56, 1.72, fz - 0.27, fz + 0.27, 'bianco', 0.045)
    m.box(fx - 0.275, fx - 0.255, 0.62, 1.68, fz - 0.245, fz + 0.245, 'avorio', 0.01)
    m.box(fx - 0.305, fx - 0.27, 1.16, 1.36, fz - 0.21, fz - 0.185, 'cromo', 0.006)
    m.box(fx - 0.282, fx - 0.27, 1.54, 1.575, fz - 0.05, fz + 0.12, 'cromo', 0.003)
    for y in (0.95, 1.45):
        m.box(fx - 0.283, fx + 0.278, y - 0.02, y + 0.02, fz - 0.278, fz + 0.36, 'arancio', 0.002)
    # cassetta dei ferri, tanica, corda
    m.box(-0.36, 0.08, 0.53, 0.7, -0.62, -0.4, 'rossa', 0.01)
    m.tube([(-0.25, 0.7, -0.51), (-0.25, 0.76, -0.51), (-0.03, 0.76, -0.51), (-0.03, 0.7, -0.51)], 0.009, 'nero', 7)
    m.box(-0.06, 0.2, 0.53, 0.95, -0.3, -0.12, 'oliva', 0.025)
    m.box(0.0, 0.14, 0.95, 0.99, -0.225, -0.195, 'oliva2', 0.008)
    for k in range(4):
        m.tube([(-0.2 + (0.13 - k * 0.004) * math.cos(TAU * i / 18), 0.545 + k * 0.021, -0.02 + (0.13 - k * 0.004) * math.sin(TAU * i / 18)) for i in range(18)], 0.012, 'paglia', 6, closed=True)


def interni(root):
    m = M()
    cabina(m)
    for s in (-1, 1):
        portiera(m, s)
    cielo(m)
    paratia(m)
    vano(m)
    finish(m.obj(), root, 40)


# ---------------------------------------------------------------- il quadro e il volante
def strumento(m, z, y, R, n, fondo=None):
    m.lathe((-0.004, y, z), [(0.006, R + 0.007), (-0.004, R + 0.007), (-0.006, R + 0.002), (0.0, R)], 'cromo', 'x', 28)
    m.lathe((-0.0055, y, z), [(0.004, R), (0, R)], 'quadro', 'x', 28)
    P = lambda a, r: Vector((-0.0056, y + math.cos(a) * r, z + math.sin(a) * r))
    for i in range(n + 1):
        a = -2.36 + 4.72 * i / n
        lungo = i % 2 == 0
        u = Vector((0, -math.sin(a), math.cos(a))) * (0.0014 if lungo else 0.0008)
        p, q = P(a, R * (0.74 if lungo else 0.85)), P(a, R * 0.94)
        m.hull([e + d for e in (p - u, p + u, q - u, q + u) for d in (Vector((0, 0, 0)), Vector((-0.0008, 0, 0)))], 'ago' if fondo and i >= fondo else 'avorioluce')


def lancetta(m, z, y, R, a):
    u, v = Vector((0, math.cos(a), math.sin(a))), Vector((0, -math.sin(a), math.cos(a)))
    c = Vector((0, y, z))
    m.hull([c + u * r + v * w + Vector((x, 0, 0)) for x in (-0.0095, -0.008) for r, w in ((-R * 0.2, -0.0022), (-R * 0.2, 0.0022), (R * 0.84, -0.0007), (R * 0.84, 0.0007))], 'ago')
    m.lathe((-0.01, y, z), [(0.005, R * 0.13), (0, R * 0.13), (-0.0015, R * 0.08)], 'fessura', 'x', 12)


def quadro(root):
    m = M()
    m.prism(rpoly([(-0.2, -0.088), (0.2, -0.088), (0.2, 0.088), (-0.2, 0.088)], 0.035, 5), lambda z, y: (0.05, y, z), lambda z, y: (0.0, y, z), 'nero')
    m.frame(rpoly([(-0.207, -0.095), (0.207, -0.095), (0.207, 0.095), (-0.207, 0.095)], 0.04, 5), lambda z, y, h: (-h, y, z), 0.01, -0.05, 0.012, 'plastica')
    m.hull([(x, y, z) for z in (-0.2, 0.2) for x, y in ((0.05, 0.1), (0.05, 0.088), (-0.045, 0.094), (-0.045, 0.102))], 'plastica')
    strumento(m, 0, 0.004, 0.07, 16)
    for i in range(0, 161, 40):
        a = -2.36 + 4.72 * i / 160
        cifre(m, str(i), -0.0056, 0.004 + math.cos(a) * 0.037, math.sin(a) * 0.039, 0.0135, 'avorioluce', 0.0008)
    for z, y, a, f in ((-0.148, 0.036, 0.4, None), (-0.148, -0.043, -1.2, None), (0.148, 0.036, 0.9, 7), (0.148, -0.043, 0.1, None)):
        strumento(m, z, y, 0.031, 8, f)
        lancetta(m, z, y, 0.031, a)
    for i, (z, c) in enumerate(((-0.094, 'spia'), (0.094, 'spia'), (-0.094, 'verdespento'), (0.094, 'verdespento'))):
        m.lathe((-0.001, 0.045 if i < 2 else -0.055, z), [(0.002, 0.008), (-0.004, 0.0075), (-0.006, 0.004)], c, 'x', 10)
    finish(m.obj(), root, 40)
    piv = K.pivot('pezzo_ago-vel', root, (0, 0.004, 0))
    n = M()
    lancetta(n, 0, 0.004, 0.07, 0)
    finish(n.obj(), piv, 40, {'luce': 'luce_ago', 'clay': 'mozzo_ago'})


def volante(root):
    """grande e sottile, d'avorio, coi due raggi doppi e l'anello del clacson; nel piano YZ, chi guida a -x"""
    m = M()
    R, n = 0.215, 44
    m.tube([(0, math.cos(TAU * i / n) * R, math.sin(TAU * i / n) * R) for i in range(n)], 0.0125, 'avorio', 10, closed=True)
    for i in range(n):  # le tacche per le dita, dietro
        a = TAU * (i + 0.5) / n
        m.obox((0.011, math.cos(a) * R, math.sin(a) * R), (0.004, 0.006, 0.006), 'avorio', q=0.003, rx=a)
    for s in (-1, 1):
        for d in (-0.013, 0.013):
            m.tube([(0.028, d - 0.01, s * 0.035), (0.016, d - 0.02, s * 0.12), (0.0, d * 1.4 - 0.03, s * 0.21)], 0.0055, 'cromo', 7)
    m.tube([(0.008, math.cos(TAU * i / 28) * 0.115, math.sin(TAU * i / 28) * 0.115) for i in range(28)], 0.0045, 'cromo', 6, closed=True)
    m.lathe((0, 0, 0), [(0.06, 0.03), (0.04, 0.05), (0.012, 0.052), (0.0, 0.045), (-0.006, 0.03)], 'avorio', 'x', 24)
    m.lathe((-0.004, 0, 0), [(0.004, 0.032), (-0.006, 0.03), (-0.01, 0.018), (-0.01, 0.0)], 'smalto2', 'x', 20)
    m.tube([(0.05, 0, 0), (0.09, 0, 0)], 0.028, 'smalto2', 14)
    finish(m.obj(), root, 40)


def run(base):
    for n, c in (('avorioluce', (0.86, 0.84, 0.72)), ('verdespento', (0.1, 0.28, 0.14))):
        K.PAL[n] = ('luce', c)
        K.NAMES.append(n)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    for i, (name, f) in enumerate((('van-armi-interni', interni), ('van-armi-quadro', quadro), ('van-armi-volante', volante))):
        r = A.radice(name + '-radice')
        f(r)
        bpy.context.view_layer.update()
        K.export(name + '-radice', os.path.join(base, 'van-armi', name + '.glb'))
        r.location = (0, 0, 0) if not i else (3, i - 1, 1)
    bpy.ops.outliner.orphans_purge(do_recursive=True)
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(HERE, 'van-armi-interni.blend'))


if '--' in sys.argv:
    run(os.path.abspath(sys.argv[sys.argv.index('--') + 1]))
