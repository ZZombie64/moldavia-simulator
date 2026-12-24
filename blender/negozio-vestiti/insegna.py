# L'insegna e il logo del negozio «Видишь туфли — видишь деньги», rifatti poveri il 24 dicembre: tre lamiere da tetto
# rivettate e dipinte col pennello, il giallo che non copre. Il soggetto del logo è quello deciso da Phil (scarpa a punta
# nera su una moneta d'oro, con una banconota dietro), ma lo ha dipinto un cugino. Niente lettere luminose.
#   blender -b --factory-startup --python blender/casa/rifai.py -- insegna [insegna-vestiti|logo-vestiti]
import math
from mathutils import Vector
import povero as T
from povero import Pezzo, fk, scala, misto, FERRO_S, RUGGINE, RUGGINE_C, LEGNO_C, NERO

FONDO = (0.13, 0.15, 0.17)
GIALLO = (0.82, 0.64, 0.27)
GIALLO_S = (0.5, 0.36, 0.13)
SCRITTA = ('ВИДИШЬ ТУФЛИ', 'ВИДИШЬ ДЕНЬГИ')  # CLOTHES_SIGN in shared


def logo(F, x, y, z, r):
    """dipinto sul piano x: banconota, moneta, scarpa (la punta verso chi guarda a destra, −z)"""
    p = lambda a, b, k: Vector((x + k * 0.004, y + b * r, z - a * r))
    F.rett('x+', p(-0.55, 0.55, 0), r * 1.35, r * 0.75, (0.33, 0.45, 0.31), gira=-0.45)
    F.macchia('x+', p(-0.75, 0.75, 1), r * 0.2, r * 0.2, (0.22, 0.32, 0.22), 7, 0.12)
    F.macchia('x+', p(0, 0, 2), r, r * 0.97, GIALLO_S, 14, 0.03)
    F.macchia('x+', p(0.02, 0.01, 3), r * 0.86, r * 0.84, GIALLO, 13, 0.04)
    punti = [(-0.72, -0.52), (-0.56, -0.52), (-0.52, -0.3), (-0.2, -0.36), (0.25, -0.46), (0.95, -0.42), (1.02, -0.36), (0.55, -0.2), (0.15, -0.02), (-0.18, 0.12), (-0.42, 0.16), (-0.66, 0.22), (-0.72, 0.05)]
    F.facce([p(a, b, 4) for a, b in punti], [(0, 1, 2, 12), (2, 3, 9, 10, 11, 12), (3, 4, 8, 9), (4, 5, 6, 7, 8)], NERO)
    F.facce([p(a, b, 5) for a, b in ((-0.02, -0.06), (0.28, -0.18), (0.3, -0.15), (0.0, -0.02))], [(0, 1, 2, 3)], (0.5, 0.5, 0.48))
    for a in (-0.2, -0.05):
        F.facce([p(a + u, b, 5) for u, b in ((0, 0.0), (0.05, 0.0), (0.05, 0.1), (0, 0.1))], [(0, 1, 2, 3)], GIALLO)


def ruggine_bordi(c, W, H):
    def f(p):
        q = min(p.y, H - p.y) / 0.25
        return misto(c, RUGGINE, max(0, 0.8 - q) * (0.6 + 0.5 * math.sin(p.z * 5)))
    return f


def insegna():
    r, col = fk.root('insegna-vestiti')
    P, F = Pezzo(1, 0.7, terra=False), Pezzo(2, 0.5, terra=False)
    W, H = 8.4, 1.25
    for a, b, dy, c in ((-4.2, -1.32, 0.0, FONDO), (-1.36, 1.6, -0.02, scala(FONDO, 1.25)), (1.55, 4.2, 0.012, scala(FONDO, 0.85))):
        P.asse(0.03, 0.045, max(0, 0.01 + dy), H + min(0, dy), a, b, ruggine_bordi(c, W, H), n=(1, 4, 5), gira=(0.004 if dy > 0 else -0.003, 0, 0))
        for z in (a + 0.06, (a + b) / 2, b - 0.06):
            for y in (0.08, H - 0.08):
                P.asse(0.045, 0.055, y - 0.015, y + 0.015, z - 0.015, z + 0.015, RUGGINE_C)
    for y in (0.15, H - 0.2):  # i listelli dietro
        P.asse(0, 0.03, y, y + 0.05, -W / 2 + 0.05, W / 2 - 0.05, LEGNO_C, n=(1, 1, 4))
    f = 0.052
    for i, (t, y) in enumerate(zip(SCRITTA, (0.92, 0.35))):
        F.scritta(t, 0.44, 'x+', (f + 0.004, y, -0.62 - i * 0.03), GIALLO, storta=0.03, tremolio=0.06, largo=6.3, grossa=0.028)
    # il giallo che è colato e quello che si è staccato
    for z, y, l in ((2.05, 0.7, 0.16), (-0.35, 0.13, 0.12), (-2.6, 0.7, 0.2)):
        F.colata('x+', (f + 0.006, y, z), 0.05, l, GIALLO_S)
    for z, y, a, b in ((-3.6, 0.22, 0.4, 0.16), (1.6, 1.12, 0.3, 0.09), (0.4, 0.08, 0.5, 0.07), (-1.35, 0.6, 0.07, 0.3), (3.95, 0.2, 0.2, 0.15)):
        F.macchia('x+', (f + 0.01, y, z), a, b, RUGGINE, 9, 0.4)
    logo(F, f + 0.004, H / 2, W / 2 - 0.72, 0.46)
    for z in (3.2, -3.3):  # legata al telaio col filo di ferro
        P.giro([(0.05, H - 0.12, z), (0.02, H + 0.04, z), (-0.08, H + 0.02, z)], 0.012, FERRO_S, 3)
    P.fai('lamiere', r, col)
    F.fai('piatto_vernice', r, col, 0)


def logo_vestiti():
    r, col = fk.root('logo-vestiti')
    P, F = Pezzo(5, 0.7, terra=False), Pezzo(6, 0.5, terra=False)
    # il fondo di una botte segato, dipinto; appeso a un chiodo
    P.tornio(0, 0, [(0.4, 0.0), (0.41, 0.02)], (0.46, 0.34, 0.22), 11, at=lambda p: Vector((p.y, p.z, -p.x)))
    for z in (-0.13, 0.12):
        P.asse(0.02, 0.023, -0.38, 0.38, z - 0.004, z + 0.004, (0.2, 0.14, 0.09))
    logo(F, 0.027, -0.02, 0.0, 0.32)
    P.giro([(0.01, 0.38, -0.1), (0.005, 0.5, 0.0), (0.01, 0.38, 0.1)], 0.006, FERRO_S, 3)
    P.fai('fondo', r, col)
    F.fai('piatto_vernice', r, col, 0)


ASSETS = {'insegna-vestiti': insegna, 'logo-vestiti': logo_vestiti}
