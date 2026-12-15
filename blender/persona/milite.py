# Il milite (asset `milite`), dal foglio di riferimento della milizia del 1996: divisa blu scuro, berretto con la
# fascia rossa e la stella, mostrine rosse, camicia azzurra con la cravatta, cinturone con la fondina, riga rossa sui
# pantaloni, stivali. In mano la torcia (di notte fa luce). È una persona come le altre (persone.py): stessi perni,
# stesse misure, così cammina, si siede e cade a terra come loro.
# In Blender: import milite; milite.run(cartella_blender) → blender/milite/milite.glb
import math, builtins
import persone
from persone import HIP, KNEE, SH, N, ND, NL, BLACK, kw, front_y, build
fk = builtins.fk

RED = (0.62, 0.13, 0.1)
GOLD = (0.85, 0.66, 0.25)
SHIRT = (0.55, 0.66, 0.85)
TIE = (0.12, 0.13, 0.2)
BELT = (0.24, 0.15, 0.09)
BOOT = (0.08, 0.07, 0.07)


def x_divisa(r, s):
    b = s.get('pancia', 1)
    fx = r.P(None, None, 'busto')
    P = r.P(None, 'maglia', 'busto')
    # camicia azzurra e cravatta nello scollo, colletto della giacca chiuso attorno al collo, revers
    z0, z1 = HIP + 0.42, HIP + 0.6
    y = front_y(HIP + 0.5, b)
    fx.box(-0.055, 0.055, y - 0.02, y + 0.008, z0, z1, SHIRT, taper=-0.6, **kw())
    fx.box(-0.017, 0.017, y, y + 0.014, z0 - 0.04, z1 - 0.02, TIE, taper=-0.4, **kw())
    P.cyl(0, -0.01, HIP + 0.56, HIP + 0.63, 0.105, ND, r1=0.095, seg=12, **kw())
    for sx in (-1, 1):
        P.box(sx * 0.075 - 0.032, sx * 0.075 + 0.032, y - 0.01, y + 0.014, HIP + 0.4, HIP + 0.6, ND, rot=(0, -sx * 0.4, 0), **kw())
        # tasche sul petto con la patta e il bottone, tasche grandi sotto la cintura
        zt = HIP + 0.4
        P.box(sx * 0.12 - 0.05, sx * 0.12 + 0.05, front_y(zt, b) - 0.01, front_y(zt, b) + 0.014, zt - 0.012, zt + 0.014, ND, **kw())
        fx.blob(sx * 0.12, front_y(zt, b) + 0.016, zt, 0.012, 0.008, 0.012, GOLD, seg=6, rings=3, **kw())
        zl = HIP + 0.02
        P.box(sx * 0.13 - 0.06, sx * 0.13 + 0.06, 0.2 * b, 0.225 * b, zl - 0.012, zl + 0.014, ND, **kw())
        fx.blob(sx * 0.13, 0.228 * b, zl, 0.012, 0.008, 0.012, GOLD, seg=6, rings=3, **kw())
        # mostrine rosse sulle spalle, col filetto d'oro
        fx.box(sx * 0.21 - 0.06, sx * 0.21 + 0.06, -0.05, 0.05, SH + 0.045, SH + 0.07, RED, rot=(0, sx * 0.25, 0), **kw())
        fx.box(sx * 0.21 - 0.045, sx * 0.21 + 0.045, -0.012, 0.012, SH + 0.068, SH + 0.075, GOLD, rot=(0, sx * 0.25, 0), **kw())
    # quattro bottoni d'oro sul davanti
    persone.buttons(fx, 4, HIP + 0.38, HIP + 0.02, front_y(HIP + 0.2, b) + 0.012, GOLD, x=0.0)
    # falde della giacca sotto la cintura
    P.cyl(0, 0, HIP - 0.1, HIP + 0.12, 0.235 * b, N, r1=0.245 * b, seg=14, **kw())
    # cinturone con la fibbia quadrata e la fondina sul fianco destro
    c = r.P(None, None, 'busto')
    zb = HIP + 0.14
    c.cyl(0, 0, zb - 0.03, zb + 0.03, 0.222 * b, BELT, r1=0.224 * b, seg=14, **kw())
    yb = 0.225 * b
    c.box(-0.04, 0.04, yb - 0.004, yb + 0.012, zb - 0.035, zb + 0.035, GOLD, **kw())
    c.box(-0.022, 0.022, yb + 0.01, yb + 0.016, zb - 0.018, zb + 0.018, BELT, **kw())
    c.box(0.15, 0.23, 0.1, 0.17, zb - 0.17, zb + 0.02, BELT, rot=(0, 0, 0.5), **kw())
    c.box(0.16, 0.235, 0.11, 0.175, zb - 0.01, zb + 0.035, (0.3, 0.2, 0.12), rot=(0, 0, 0.5), **kw())
    # riga rossa sui pantaloni, fuori, e stivali alti
    for sx, side in ((-1, 's'), (1, 'd')):
        tag = 'gamba-' + side
        x = sx * 0.11
        th = r.P(tag, None, 'coscia')
        sh = r.P(tag, None, 'stinco')
        th.box(x + sx * 0.082, x + sx * 0.094, -0.012, 0.012, KNEE + 0.02, HIP + 0.02, RED, **kw())
        sh.box(x + sx * 0.068, x + sx * 0.08, -0.012, 0.012, 0.28, KNEE, RED, **kw())
        sh.cyl(x, 0.0, 0.05, 0.3, 0.074, BOOT, r1=0.078, seg=10, **kw())
        sh.cyl(x, 0.0, 0.285, 0.305, 0.08, (0.13, 0.12, 0.12), seg=10, **kw())
    # maniche: polsini col filetto rosso
    for sx, side in ((-1, 's'), (1, 'd')):
        m = r.P('braccio-' + side, None, 'manica')
        sxp = sx * 0.3 * b
        wr = (sxp + sx * 0.045, 0.02, SH - 0.52)
        m.cyl(wr[0], wr[1], wr[2] + 0.035, wr[2] + 0.05, 0.073, RED, seg=10, **kw())


def x_furazhka(r, s):
    """il berretto a piatto largo: corona blu, fascia rossa, visiera nera, stella d'oro"""
    hy = 1.53
    b = r.P(None, 'berretto', 'testa')
    fx = r.P(None, None, 'faccia')
    # la cupola che riempie il piatto, il piatto largo e un po' alzato davanti
    b.blob(0, -0.005, hy + 0.16, 0.205, 0.205, 0.08, N, seg=14, rings=6, **kw())
    b.cyl(0, 0.01, hy + 0.19, hy + 0.255, 0.215, N, r1=0.275, seg=16, rot=(-0.12, 0, 0), **kw())
    b.cyl(0, 0.0, hy + 0.255, hy + 0.27, 0.275, ND, r1=0.24, seg=16, rot=(-0.12, 0, 0), **kw())
    # fascia rossa
    fx.cyl(0, -0.005, hy + 0.08, hy + 0.165, 0.207, RED, seg=16, **kw())
    # visiera nera, inclinata in giù
    fx.box(-0.16, 0.16, 0.15, 0.3, hy + 0.07, hy + 0.09, BLACK, rot=(0.35, 0, 0), taper=0.0, **kw())
    fx.box(-0.13, 0.13, 0.2, 0.21, hy + 0.09, hy + 0.1, BLACK, **kw())  # sottogola
    # stella d'oro con la coccarda
    fx.blob(0, 0.205, hy + 0.125, 0.04, 0.012, 0.04, GOLD, seg=10, rings=4, **kw())
    for i in range(5):
        a = math.pi / 2 + 2 * math.pi * i / 5
        fx.tube((0, 0.21, hy + 0.125), (0.055 * math.cos(a), 0.21, hy + 0.125 + 0.055 * math.sin(a)), 0.012,
                GOLD, seg=4, **kw())
    fx.blob(0, 0.222, hy + 0.125, 0.018, 0.008, 0.018, RED, seg=8, rings=3, **kw())


def hold_torcia(r, tag, x, y, z):
    """la torcia nella destra, puntata avanti"""
    P = r.P(tag, None, 'torcia')
    P.tube((x, y - 0.06, z), (x, y + 0.14, z), 0.03, (0.14, 0.14, 0.15), seg=8, **kw())
    P.tube((x, y + 0.14, z), (x, y + 0.2, z), 0.045, (0.2, 0.2, 0.22), seg=10, **kw())
    P.tube((x, y + 0.2, z), (x, y + 0.208, z), 0.04, (0.95, 0.92, 0.7), seg=10, **kw())  # il vetro


MILITE = dict(capelli='corti', baffi=(0.1, 0.07, 0.05), sopracciglia=(0.14, 0.1, 0.07), sopr_ang=-0.18, naso=1.3,
              cappello=None, cintura=None, manica='maglia', scarpe=BOOT, lacci=False, suola=(0.05, 0.05, 0.05),
              tiene=hold_torcia, extra=[x_divisa, x_furazhka])


def run(folder):
    import os, logging
    logging.disable(logging.INFO)
    builtins.fk_new()
    build('milite', MILITE)
    fk.lay_out()
    return fk.export_all(os.path.join(folder, 'milite'), 'milite')
