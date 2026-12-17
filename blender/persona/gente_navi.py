# Le persone di Navi (docs/design.md, «Navi, la città sull'acqua», «Chi ci abita»; docs/persone-nuove.md). Sono
# persone come le altre (persone.py): stessi perni gamba-s/d e braccio-s/d, stesse misure, davanti -z, colori dagli
# slot pelle/maglia/sotto/capelli (li fissa il catalogo, citta/navi.ts).
#   barcaiolo         maglione, berretto di lana, barba, stivali di gomma alti
#   pescatore         giaccone cerato, berretto di lana, stivali, la canna da pesca in mano
#   vecchio-marinaio  la maglia a righe bianche e blu sotto la giacca aperta, coppola, barba bianca, la pipa
#   capitano-porto    la divisa scura coi bottoni d'oro e i galloni, il berretto con la visiera e lo stemma, baffi
#   guardia-porto     il cappotto scuro con la fascia rossa al braccio, il berretto con la visiera, la torcia
#                     accesa in mano (luce_torcia)
#   guardiano-ponte   la giacca imbottita a righe cucite (fufaika), berretto di lana, il thermos in mano
# In Blender: import gente_navi; gente_navi.run(cartella_blender) → blender/<id>/<id>.glb
import math, builtins
from mathutils import Matrix
import persone
from persone import HIP, KNEE, SH, N, ND, kw, front_y, build, x_giacca, x_maglione, collar, buttons
fk = builtins.fk

BLACK = (0.08, 0.07, 0.07)
GOLD = (0.85, 0.66, 0.25)
RED = (0.72, 0.14, 0.12)
STRIPE = (0.12, 0.18, 0.42)
RUBBER = (0.12, 0.12, 0.13)


def x_stivali(r, s):
    """gli stivali di gomma alti fino al ginocchio, col risvolto"""
    for sx, side in ((-1, 's'), (1, 'd')):
        P = r.P('gamba-' + side, None, 'stivali')
        x = sx * 0.11
        P.cyl(x, 0, 0.06, KNEE - 0.03, 0.074, s.get('stivali', RUBBER), r1=0.08, seg=10, **kw())
        P.cyl(x, 0, KNEE - 0.06, KNEE - 0.01, 0.085, s.get('stivali', RUBBER), seg=10, **kw())


def x_righe(r, s):
    """la maglia a righe da marinaio: anelli blu attorno al busto e alle braccia"""
    b = s.get('pancia', 1)
    fx = r.P(None, None, 'righe')
    c = HIP + 0.33
    oval = Matrix.Diagonal((1, 0.76, 1, 1))
    z = HIP + 0.12
    while z < HIP + 0.6:
        t = (z - c) / 0.375
        rad = 0.25 * b * math.sqrt(max(0.0, 1 - t * t)) + 0.004
        if rad > 0.08:
            fx.cyl(0, 0, z, z + 0.022, rad, STRIPE, seg=16, at=oval, **kw())
        z += 0.055
    # le braccia no: sopra c'è la giacca


def x_giacca_aperta(r, s):
    """la giacca da lavoro aperta sopra la maglia a righe"""
    b = s.get('pancia', 1)
    fx = r.P(None, None, 'giacca')
    JK = s.get('giacca', (0.2, 0.2, 0.24))
    for sx in (-1, 1):
        for z0, z1 in ((HIP + 0.05, HIP + 0.3), (HIP + 0.3, HIP + 0.55)):
            zc = (z0 + z1) / 2
            y = front_y(zc, b) + 0.01
            xa = 0.09
            while xa < 0.22:
                yy = y * math.sqrt(max(0.0, 1 - ((xa + 0.02) / (0.255 * b)) ** 2))
                fx.box(min(sx * xa, sx * (xa + 0.04)), max(sx * xa, sx * (xa + 0.04)), yy - 0.02, yy + 0.004, z0, z1, JK, **kw())
                xa += 0.04
    fx.blob(0, -0.03, HIP + 0.31, 0.258 * b, 0.188 * b, 0.28, JK, seg=14, rings=8, **kw())
    collar(fx, b, 'camicia', JK)
    for sx, side in ((-1, 's'), (1, 'd')):  # le maniche della giacca, sopra le righe
        m = r.P('braccio-' + side, None, 'giacca')
        sxp = sx * 0.3 * b
        m.blob(sxp, 0, SH - 0.02, 0.1, 0.1, 0.095, JK, seg=10, rings=6, **kw())
        m.tube((sxp, 0, SH - 0.02), (sxp + sx * 0.04, 0.0, SH - 0.27), 0.08, JK, seg=10, **kw())
        m.tube((sxp + sx * 0.04, 0.0, SH - 0.27), (sxp + sx * 0.045, 0.02, SH - 0.47), 0.071, JK, seg=10, **kw())


def x_pipa(r, s):
    fx = r.P(None, None, 'faccia')
    hy = 1.53
    fx.tube((0.04, 0.17, hy - 0.08), (0.09, 0.26, hy - 0.12), 0.008, (0.15, 0.1, 0.06), seg=5, **kw())
    fx.cyl(0.09, 0.26, hy - 0.14, hy - 0.09, 0.022, (0.35, 0.2, 0.1), seg=8, **kw())


def x_berretto(r, s):
    """il berretto con la visiera e lo stemma (capitano, guardie)"""
    fx = r.P(None, None, 'berretto')
    hy = 1.53
    CAP = s.get('berretto', (0.1, 0.12, 0.2))
    fx.cyl(0, 0.0, hy + 0.1, hy + 0.17, 0.205, CAP, r1=0.2, seg=16, **kw())
    fx.cyl(0, 0.01, hy + 0.17, hy + 0.21, 0.23, CAP, r1=0.235, seg=16, **kw())
    fx.cyl(0, 0.01, hy + 0.208, hy + 0.215, 0.235, CAP, seg=16, **kw())
    fx.box(-0.15, 0.15, 0.12, 0.27, hy + 0.11, hy + 0.135, BLACK, rot=(-0.2, 0, 0), **kw())  # la visiera
    fx.cyl(0, 0.0, hy + 0.1, hy + 0.125, 0.208, BLACK, seg=16, **kw())  # la fascia
    fx.blob(0, 0.21, hy + 0.15, 0.03, 0.01, 0.03, s.get('stemma', GOLD), seg=8, rings=4, **kw())
    if s.get('cordoncino'):
        fx.box(-0.12, 0.12, 0.205, 0.215, hy + 0.115, hy + 0.125, GOLD, **kw())


def x_divisa(r, s):
    """i galloni d'oro sulle maniche e le spalline del capitano"""
    b = s.get('pancia', 1)
    for sx, side in ((-1, 's'), (1, 'd')):
        m = r.P('braccio-' + side, None, 'galloni')
        sxp = sx * 0.3 * b
        for k in range(3):
            zz = SH - 0.45 + k * 0.03
            m.cyl(sxp + sx * 0.044, 0.018, zz, zz + 0.012, 0.069, GOLD, seg=10, **kw())
        fx = r.P(None, None, 'busto')
        fx.box(sx * 0.19 - 0.06, sx * 0.19 + 0.06, -0.06, 0.06, HIP + 0.6, HIP + 0.63, GOLD, **kw())


def x_fascia(r, s):
    """la fascia rossa al braccio sinistro della guardia del porto"""
    b = s.get('pancia', 1)
    m = r.P('braccio-s', None, 'fascia')
    sxp = -0.3 * b
    m.cyl(sxp - 0.012, 0.0, SH - 0.17, SH - 0.1, 0.088, RED, seg=10, **kw())


def x_fufaika(r, s):
    """la giacca imbottita: le cuciture in giro, il collo, i bottoni"""
    b = s.get('pancia', 1)
    fx = r.P(None, None, 'busto')
    P = r.P(None, 'maglia', 'busto')
    P.blob(0, 0, HIP + 0.33, 0.265 * b, 0.205 * b, 0.39, N, seg=14, rings=8, **kw())
    oval = Matrix.Diagonal((1, 0.77, 1, 1))
    c = HIP + 0.33
    z = HIP + 0.1
    while z < HIP + 0.58:
        t = (z - c) / 0.39
        rad = 0.265 * b * math.sqrt(max(0.0, 1 - t * t)) + 0.003
        if rad > 0.08:
            fx.cyl(0, 0, z, z + 0.008, rad, (0.12, 0.13, 0.12), seg=16, at=oval, **kw())
        z += 0.07
    collar(P, b, 'camicia', ND)
    buttons(fx, 5, HIP + 0.52, HIP + 0.1, front_y(HIP + 0.3, b) + 0.025, BLACK)
    for sx, side in ((-1, 's'), (1, 'd')):
        m = r.P('braccio-' + side, None, 'cuciture')
        sxp = sx * 0.3 * b
        for k in range(5):
            zz = SH - 0.1 - k * 0.09
            t = (SH - zz) / 0.5
            m.cyl(sxp + sx * 0.045 * t, 0.01 * t, zz, zz + 0.008, 0.08, (0.12, 0.13, 0.12), seg=10, **kw())


def hold_canna(r, tag, x, y, z):
    """la canna da pesca, tenuta in su e in avanti, col mulinello e il filo"""
    P = r.P(tag, None, 'canna')
    top = (x + 0.05, y + 0.9, z + 1.5)
    P.tube((x, y - 0.02, z - 0.25), (x, y, z), 0.016, (0.2, 0.15, 0.1), seg=6, **kw())
    P.tube((x, y, z), top, 0.01, (0.65, 0.55, 0.3), seg=5, **kw())
    P.blob(x + 0.05, y + 0.03, z - 0.02, 0.03, 0.035, 0.035, (0.4, 0.42, 0.45), seg=8, rings=4, **kw())
    P.tube(top, (top[0], top[1] + 0.5, top[2] - 1.6), 0.002, (0.85, 0.85, 0.85), seg=3, **kw())


def hold_torcia(r, tag, x, y, z):
    """la torcia accesa, puntata avanti"""
    P = r.P(tag, None, 'torcia')
    P.tube((x, y - 0.06, z), (x, y + 0.16, z), 0.025, (0.15, 0.15, 0.16), seg=8, **kw())
    P.tube((x, y + 0.16, z), (x, y + 0.2, z), 0.04, (0.15, 0.15, 0.16), seg=8, **kw())
    L = r.P(tag, None, 'luce_torcia')
    L.tube((x, y + 0.2, z), (x, y + 0.21, z), 0.035, (1.0, 0.95, 0.75), seg=8, **kw())


def hold_thermos(r, tag, x, y, z):
    P = r.P(tag, None, 'thermos')
    P.cyl(x, y + 0.02, z - 0.28, z, 0.045, (0.3, 0.45, 0.35), seg=10, **kw())
    P.cyl(x, y + 0.02, z, z + 0.05, 0.04, (0.6, 0.6, 0.62), seg=10, **kw())


PEOPLE = {
    'barcaiolo': {'': dict(capelli='corti', cappello='lana', barba=(0.35, 0.25, 0.18), sopr_ang=0.08, palpebre=True,
                      cosce='sotto', scarpe=RUBBER, lacci=False, extra=[x_maglione, x_stivali])},
    'pescatore': {'': dict(capelli='corti', cappello='lana', barba=(0.45, 0.4, 0.35), pancia=1.1, rughe=True,
                      scarpe=RUBBER, lacci=False, tiene=hold_canna, extra=[x_stivali, persone.x_cappotto])},
    'vecchio-marinaio': {'': dict(cappello='coppola', capelli='grigi', barba=(0.88, 0.87, 0.84), baffi=(0.88, 0.87, 0.84),
                             rughe=True, palpebre=True, naso=1.15, naso_rosso=True, sopracciglia=(0.85, 0.84, 0.8),
                             cintura=(0.15, 0.1, 0.08), extra=[x_righe, x_giacca_aperta, x_pipa])},
    'capitano-porto': {'': dict(capelli='grigi', baffi=(0.6, 0.58, 0.56), pancia=1.22, rughe=True, sopracciglia=(0.5, 0.48, 0.46),
                           naso=1.1, camicia=(0.92, 0.92, 0.9), cravatta=(0.08, 0.08, 0.1), cordoncino=True,
                           scarpe=(0.05, 0.05, 0.05), extra=[x_giacca, x_divisa, x_berretto])},
    'guardia-porto': {'': dict(capelli='corti', sopr_ang=0.0, palpebre=True, cintura=(0.12, 0.1, 0.08), tiene=hold_torcia,
                          scarpe=(0.08, 0.07, 0.07), berretto=(0.12, 0.14, 0.22), stemma=(0.75, 0.75, 0.78),
                          extra=[persone.x_cappotto, x_fascia, x_berretto])},
    'guardiano-ponte': {'': dict(capelli='grigi', cappello='lana', baffi=(0.55, 0.52, 0.5), rughe=True, pancia=1.12,
                            palpebre=True, naso_rosso=True, scarpe=(0.15, 0.12, 0.1), tiene=hold_thermos,
                            extra=[x_fufaika])},
}


def run(base, only=None):
    import os, logging
    logging.disable(logging.INFO)
    out = {}
    for pid, variants in PEOPLE.items():
        if only and pid not in only:
            continue
        builtins.fk_new()
        x = 0.0
        for v, s in variants.items():
            rt = build(pid + ('-' + v if v else ''), s)
            rt['riga_x'] = x
            x += 0.9
        fk.lay_out()
        out[pid] = fk.export_all(os.path.join(base, pid), pid)
    return out
