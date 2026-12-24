# L'insegna e il logo del negozio di vestiti «Видишь туфли — видишь деньги», con fredkit. Davanti +x come nel gioco; si
# scrive in coordinate del gioco coi pezzi di sputnik.py (gbox, text…). Guscio, mobili, vestiti e scarpe sono in
# ../negozio-vestiti/ (rifatti il 24 dicembre).
import bpy, math, builtins
from mathutils import Matrix
import sputnik as S
fk = builtins.fk
gbox, gcyl, gcol, gtube, text, face_x = S.gbox, S.gcyl, S.gcol, S.gtube, S.text, S.face_x

BLACK = (0.07, 0.07, 0.08)
GOLD = (0.95, 0.72, 0.2)
GOLD_D = (0.7, 0.52, 0.15)
WOOD = (0.45, 0.28, 0.16)
STEEL = (0.62, 0.63, 0.66)
CREAM = (0.92, 0.88, 0.78)
N = (0.62, 0.62, 0.62)
k = dict(dirt=False)
SIGN = ('ВИДИШЬ ТУФЛИ', 'ВИДИШЬ ДЕНЬГИ')


def logo(P, x, y, z, r, root, col, tag=''):
    """sul piano x (davanti +x), centrato in (y, z): banconota storta dietro, moneta d'oro, scarpa a punta nera"""
    gbox(P, x, x + 0.012, y + r * 0.55 - r * 0.375, y + r * 0.55 + r * 0.375, z + r * 0.55 - r * 0.65, z + r * 0.55 + r * 0.65,
         (0.3, 0.55, 0.32), rot=(0.5, 0, 0), **k)
    gbox(P, x + 0.012, x + 0.016, y + r * 0.55 - r * 0.17, y + r * 0.55 + r * 0.17, z + r * 0.55 - r * 0.17, z + r * 0.55 + r * 0.17,
         (0.2, 0.4, 0.24), rot=(0.5, 0, 0), **k)
    gtube(P, (x + 0.01, y, z), (x + 0.04, y, z), r, GOLD_D, seg=24, **k)
    gtube(P, (x + 0.02, y, z), (x + 0.05, y, z), r * 0.86, GOLD, seg=24, **k)
    # puntini sul bordo della moneta
    for i in range(24):
        a = 2 * math.pi * i / 24
        P.blob(x + 0.04, -(z + r * 0.93 * math.cos(a)), y + r * 0.93 * math.sin(a), 0.006, r * 0.025, r * 0.025, GOLD, seg=5, rings=3, **k)
    sx = x + 0.06
    # la scarpa: suola, tomaia, punta lunga che sale, tacco
    gbox(P, sx - 0.012, sx + 0.012, y - r * 0.35, y - r * 0.25, z - r * 0.75, z + r * 0.75, BLACK, **k)
    P.blob(sx, -(z + r * 0.25), y - r * 0.12, 0.03, r * 0.45, r * 0.26, BLACK, seg=10, rings=6, **k)
    P.blob(sx, -(z - r * 0.4), y - r * 0.2, 0.025, r * 0.42, r * 0.14, BLACK, seg=10, rings=6, **k)
    P.blob(sx, -(z - r * 0.82), y - r * 0.15, 0.02, r * 0.12, r * 0.07, BLACK, seg=8, rings=4, **k)
    gbox(P, sx - 0.012, sx + 0.012, y - r * 0.52, y - r * 0.3, z + r * 0.55, z + r * 0.69, BLACK, **k)
    gbox(P, sx + 0.025, sx + 0.03, y - r * 0.05, y + r * 0.01, z, z + r * 0.3, (0.6, 0.6, 0.66), **k)  # riflesso
    for dz in (0.05, 0.2):
        gbox(P, sx + 0.028, sx + 0.033, y - r * 0.21, y - r * 0.03, z + r * dz - r * 0.02, z + r * dz + r * 0.02, GOLD, **k)


def insegna():
    r, col = fk.root('insegna-vestiti')
    P = fk.Part(1)
    W, H = 8.4, 1.25
    gbox(P, 0, 0.08, 0, H, -W / 2, W / 2, BLACK, **k)
    for y0, y1 in ((H - 0.05, H), (0, 0.05)):
        gbox(P, 0.08, 0.1, y0, y1, -W / 2, W / 2, GOLD, **k)
    for s in (-1, 1):
        gbox(P, 0.08, 0.1, 0, H, s * W / 2 - 0.025, s * W / 2 + 0.025, GOLD, **k)
        # staffe al muro
        gtube(P, (0.0, H + 0.05, s * 3.2), (-0.15, H + 0.3, s * 3.2), 0.015, (0.3, 0.3, 0.32), seg=5, **k)
    logo(P, 0.08, H / 2, -W / 2 + 0.75, 0.5, r, col)
    P.make('insegna', r, col)
    # le due righe d'oro, in rilievo, accese la sera
    for i, (line, y) in enumerate(zip(SIGN, (0.68, 0.14))):
        text(f'luce_riga{i}', line, 0.48, r, col, GOLD, face_x(0.1, y + 0.02, 0.6), extrude=0.01)
    # le lampadine lungo i due bordi d'oro, come nei negozi buoni
    Lb = fk.Part(5)
    for y in (0.025, H - 0.025):
        z = -W / 2 + 0.2
        while z < W / 2 - 0.1:
            Lb.blob(0.11, -z, y, 0.025, 0.025, 0.025, (1, 0.92, 0.7), seg=6, rings=4, **k)
            z += 0.35
    Lb.make('luce_lampadine', r, col)
    return [r]


def logo_vestiti():
    r, col = fk.root('logo-vestiti')
    P = fk.Part(2)
    gtube(P, (0, 0, 0), (0.01, 0, 0), 0.42, BLACK, seg=24, **k)
    gtube(P, (0.005, 0, 0), (0.012, 0, 0), 0.43, GOLD_D, seg=24, **k)
    logo(P, 0.012, 0, 0, 0.36, r, col)
    P.make('logo', r, col)
    return [r]


ASSETS = {'insegna-vestiti': insegna, 'logo-vestiti': logo_vestiti}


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
