# Le persone delle villette (docs/design.md, «Le villette»; docs/persone-nuove.md, «Le villette: modelli per i tre
# colpi»). Sono persone come le altre (persone.py): stessi perni gamba-s/d e braccio-s/d, stesse misure, davanti -z,
# colori dagli slot pelle/maglia/sotto/capelli/fazzoletto (li fissa il catalogo, casa/villette.ts).
#   padre-villetta     in canottiera, pancia, baffi, pantaloni della tuta e ciabatte
#   madre-villetta     fazzoletto in testa, vestito sotto il ginocchio, grembiule a fiori con la tasca
#   figlio-grande      giubbotto di finta pelle, jeans, capelli corti (torna dal bar un po' ubriaco)
#   sposa              vestito bianco lungo fino a terra, velo, coroncina di fiori, il mazzo in mano
#   sposo              vestito scuro, cravatta, il fiore all'occhiello e il nastro
#   padrino, madrina   vestiti buoni, col prosop: l'asciugamano ricamato di traverso sul petto, come si usa
#   invitato           a festa; varianti uomo (giacca senza cravatta), donna (vestito, crocchia), vecchio (coppola
#                      e medaglie)
#   musicista          camicia ricamata, gilet nero, coppola, baffi; varianti fisarmonica, tromba, tamburo: lo
#                      strumento davanti al petto, attaccato al corpo
# In Blender: import gente_villette; gente_villette.run(cartella_blender) → blender/<id>/<id>[-<variante>].glb
import math, builtins
from mathutils import Matrix
import persone
from persone import HIP, KNEE, SH, N, ND, kw, front_y, build, x_giacca, x_cardigan, collar, buttons
fk = builtins.fk

RED = (0.72, 0.14, 0.12)
BLACK = (0.08, 0.07, 0.07)
WHITE = (0.95, 0.94, 0.9)
GOLD = (0.8, 0.62, 0.25)
BRASS = (0.78, 0.6, 0.28)


def x_canottiera(r, s):
    """la canottiera: lo scollo e gli scavi delle braccia mostrano la pelle, coi peli sul petto"""
    b = s.get('pancia', 1)
    sk = r.P(None, 'pelle', 'busto')
    z = HIP + 0.52
    sk.blob(0, front_y(z, b) - 0.03, z + 0.02, 0.11, 0.04, 0.07, N, seg=10, rings=5, **kw())
    fx = r.P(None, None, 'busto')
    rr = fx.rnd
    for i in range(14):
        x = rr.uniform(-0.07, 0.07)
        zz = rr.uniform(HIP + 0.52, HIP + 0.58)
        fx.blob(x, front_y(zz, b) + 0.005, zz, 0.008, 0.004, 0.012, (0.15, 0.12, 0.1), seg=4, rings=2, **kw())
    # le bretelline sulle spalle e l'orlo in fondo, fuori dai pantaloni
    P = r.P(None, 'maglia', 'busto')
    for sx in (-1, 1):
        P.box(sx * 0.13 - 0.03, sx * 0.13 + 0.03, -0.12, 0.12, HIP + 0.6, HIP + 0.65, N, **kw())
    P.cyl(0, 0, HIP + 0.02, HIP + 0.08, 0.225 * b, ND, r1=0.23 * b, seg=14, **kw())
    # una macchia d'unto sulla pancia
    z = HIP + 0.25
    fx.blob(0.06, front_y(z, b) + 0.003, z, 0.035, 0.003, 0.025, (0.6, 0.55, 0.4), seg=6, rings=3, **kw())


def x_grembiule_fiori(r, s):
    """il grembiule a fiori legato in vita, con la tasca davanti e lo strofinaccio infilato"""
    b = s.get('pancia', 1)
    fx = r.P(None, None, 'grembiule')
    AP = (0.85, 0.55, 0.5)
    FL = ((0.95, 0.9, 0.6), (0.95, 0.95, 0.9), (0.55, 0.7, 0.4))
    # la pettorina e la parte di sotto, che scende sulla gonna fino al ginocchio
    for z0, z1 in ((HIP + 0.3, HIP + 0.5), (HIP + 0.1, HIP + 0.3)):
        zc = (z0 + z1) / 2
        y = front_y(zc, b) + 0.008
        fx.box(-0.13, 0.13, y - 0.012, y + 0.004, z0, z1, AP, **kw())
    yb = 0.215 * b * 1.25 * 0.92
    fx.box(-0.2, 0.2, yb - 0.01, yb + 0.006, KNEE + 0.02, HIP + 0.1, AP, taper=0.12, **kw())
    fx.box(-0.08, 0.08, yb + 0.004, yb + 0.014, HIP - 0.15, HIP - 0.03, (0.75, 0.45, 0.42), **kw())  # la tasca
    fx.box(0.1, 0.17, yb + 0.004, yb + 0.012, HIP - 0.22, HIP + 0.05, (0.9, 0.9, 0.85), **kw())  # lo strofinaccio
    rr = fx.rnd
    for i in range(30):
        x = rr.uniform(-0.18, 0.18)
        zz = rr.uniform(KNEE + 0.05, HIP + 0.07)
        fx.blob(x, yb + 0.008, zz, 0.012, 0.003, 0.012, FL[i % 3], seg=5, rings=3, **kw())
    for i in range(8):
        x = rr.uniform(-0.11, 0.11)
        zz = rr.uniform(HIP + 0.12, HIP + 0.48)
        fx.blob(x, front_y(zz, b) + 0.014, zz, 0.012, 0.003, 0.012, FL[i % 3], seg=5, rings=3, **kw())
    # i lacci in vita e al collo
    fx.cyl(0, 0, HIP + 0.08, HIP + 0.11, 0.232 * b, AP, r1=0.232 * b, seg=14, **kw())
    for sx in (-1, 1):
        fx.tube((sx * 0.12, front_y(HIP + 0.5, b), HIP + 0.5), (sx * 0.07, 0.0, HIP + 0.65), 0.008, AP, seg=4, **kw())


def x_giubbotto(r, s):
    """il giubbotto di finta pelle, aperto sulla maglietta, col collo a camicia e la cerniera"""
    b = s.get('pancia', 1)
    P = r.P(None, 'maglia', 'busto')
    fx = r.P(None, None, 'busto')
    collar(P, b, 'camicia', ND)
    z = HIP + 0.32
    fx.box(-0.05, 0.05, front_y(z, b) - 0.012, front_y(z, b) + 0.006, HIP + 0.1, HIP + 0.56, (0.75, 0.72, 0.62), taper=-0.2, **kw())
    for sx in (-1, 1):
        fx.box(sx * 0.055 - 0.006, sx * 0.055 + 0.006, front_y(z, b) - 0.008, front_y(z, b) + 0.012, HIP + 0.1, HIP + 0.55,
               (0.6, 0.6, 0.62), **kw())
        zz = HIP + 0.18
        P.box(sx * 0.14 - 0.05, sx * 0.14 + 0.05, front_y(zz, b) - 0.01, front_y(zz, b) + 0.012, zz - 0.005, zz + 0.012, ND, **kw())
    P.cyl(0, 0, HIP + 0.08, HIP + 0.15, 0.24 * b, ND, r1=0.24 * b, seg=14, **kw())


def x_prosop(r, s):
    """il prosop dei padrini: l'asciugamano bianco ricamato di rosso, dalla spalla destra al fianco sinistro"""
    b = s.get('pancia', 1)
    fx = r.P(None, None, 'prosop')
    n = 9
    for i in range(n):
        t0, t1 = i / n, (i + 1) / n
        x0, x1 = 0.17 - 0.36 * t0, 0.17 - 0.36 * t1
        z0, z1 = HIP + 0.56 - 0.5 * t0, HIP + 0.56 - 0.5 * t1
        zc = (z0 + z1) / 2
        y = front_y(zc, b) + 0.012
        a = math.atan2(z0 - z1, x0 - x1)
        c = RED if i in (0, n - 1) else WHITE
        fx.box(-0.08, 0.08, -0.008, 0.006, -0.05, 0.05, c,
               at=Matrix.Translation(((x0 + x1) / 2, y, zc)) @ Matrix.Rotation(-a + math.pi / 2, 4, 'Y'), **kw())
        if 0 < i < n - 1:
            for k in (-1, 1):  # le righe ricamate lungo i bordi
                fx.box(k * 0.065 - 0.008, k * 0.065 + 0.008, 0.004, 0.009, -0.05, 0.05, RED,
                       at=Matrix.Translation(((x0 + x1) / 2, y, zc)) @ Matrix.Rotation(-a + math.pi / 2, 4, 'Y'), **kw())
    fx.blob(0.2, 0.0, HIP + 0.6, 0.09, 0.15, 0.04, WHITE, seg=8, rings=4, **kw())  # sopra la spalla
    # le frange in fondo, sul fianco
    for k in range(5):
        x = -0.2 + k * 0.02
        fx.tube((x, front_y(HIP + 0.08, b) + 0.01, HIP + 0.05), (x - 0.01, front_y(HIP, b) + 0.02, HIP - 0.05), 0.004, RED, seg=3, **kw())


def x_fiore(r, s):
    """il fiore bianco all'occhiello e il nastrino"""
    b = s.get('pancia', 1)
    fx = r.P(None, None, 'busto')
    z = HIP + 0.47
    y = front_y(z, b) + 0.02
    fx.blob(-0.13, y, z, 0.025, 0.015, 0.025, WHITE, seg=8, rings=4, **kw())
    fx.blob(-0.13, y + 0.01, z, 0.01, 0.008, 0.01, (0.95, 0.85, 0.3), seg=5, rings=3, **kw())
    for sx in (-1, 1):
        fx.box(-0.135 + sx * 0.012 - 0.008, -0.135 + sx * 0.012 + 0.008, y - 0.01, y, z - 0.1, z - 0.02, RED, rot=(0, sx * 0.25, 0), **kw())


def x_sposa(r, s):
    """il velo che scende dietro dalla coroncina di fiori, e il corpetto ricamato"""
    b = s.get('pancia', 1)
    fx = r.P(None, None, 'velo')
    hy = 1.53
    for i in range(10):  # la coroncina
        a = 2 * math.pi * i / 10
        fx.blob(0.17 * math.cos(a), 0.15 * math.sin(a) - 0.01, hy + 0.13, 0.03, 0.03, 0.025,
                WHITE if i % 2 else (0.95, 0.8, 0.85), seg=6, rings=3, **kw())
    # il velo: tre teli dietro la testa che si allargano fino a metà schiena
    fx.box(-0.16, 0.16, -0.22, -0.2, HIP + 0.2, hy + 0.12, (0.97, 0.97, 0.95), taper=-0.25, **kw())
    for sx in (-1, 1):
        fx.box(sx * 0.17 - 0.012, sx * 0.17 + 0.012, -0.2, 0.02, HIP + 0.45, hy + 0.1, (0.97, 0.97, 0.95), taper=-0.1, **kw())
    P = r.P(None, None, 'busto')
    z = HIP + 0.4
    for i in range(6):  # le perline sul corpetto
        P.blob(-0.075 + i * 0.03, front_y(z, b) + 0.004, z + (0.02 if i % 2 else 0), 0.008, 0.005, 0.008, (0.9, 0.85, 0.7), seg=5, rings=3, **kw())
    # l'orlo con le balze in fondo alla gonna
    g = r.P('gonna', None, None)
    g.cyl(0, 0, 0.02, 0.12, 0.2 * b * 1.7 + 0.012, (0.92, 0.92, 0.88), r1=0.2 * b * 1.6 + 0.012, seg=16, **kw())


def hold_mazzo(r, tag, x, y, z):
    """il mazzo di fiori della sposa"""
    P = r.P(tag, None, 'mazzo')
    P.cyl(x, y, z - 0.02, z + 0.08, 0.02, (0.3, 0.5, 0.25), seg=6, **kw())
    P.blob(x, y, z - 0.06, 0.08, 0.08, 0.06, (0.3, 0.55, 0.3), seg=8, rings=4, **kw())
    rr = P.rnd
    for i in range(9):
        a = 2 * math.pi * i / 9
        P.blob(x + 0.055 * math.cos(a), y + 0.055 * math.sin(a), z - 0.08, 0.03, 0.03, 0.025,
               (WHITE, (0.95, 0.75, 0.8), (0.95, 0.9, 0.5))[i % 3], seg=6, rings=3, **kw())
    P.box(x - 0.01, x + 0.01, y - 0.01, y + 0.01, z + 0.04, z + 0.2, WHITE, **kw())  # il nastro che pende


def x_gilet(r, s):
    """il gilet nero dei musicisti sopra la camicia ricamata: il ricamo rosso e nero sul colletto e sui polsi"""
    b = s.get('pancia', 1)
    fx = r.P(None, None, 'gilet')
    for sx in (-1, 1):
        for z0, z1 in ((HIP + 0.08, HIP + 0.3), (HIP + 0.3, HIP + 0.52)):
            zc = (z0 + z1) / 2
            y = front_y(zc, b) + 0.008
            # le falde davanti, a strisce che seguono la curva del busto
            xa = 0.06 if zc > HIP + 0.3 else 0.03
            while xa < 0.2:
                xm = xa + 0.02
                yy = y * math.sqrt(max(0.0, 1 - (xm / (0.255 * b)) ** 2))
                fx.box(min(sx * xa, sx * (xa + 0.04)), max(sx * xa, sx * (xa + 0.04)), yy - 0.02, yy + 0.004, z0, z1, BLACK, **kw())
                xa += 0.04
    # di lato e dietro: un guscio appena più grande del busto (davanti resta aperto sulla camicia)
    fx.blob(0, -0.025, HIP + 0.31, 0.256 * b, 0.185 * b, 0.27, BLACK, seg=14, rings=8, **kw())
    buttons(fx, 4, HIP + 0.45, HIP + 0.14, front_y(HIP + 0.3, b) + 0.014, GOLD, x=0.05)
    rc = r.P(None, None, 'busto')
    z = HIP + 0.58
    for i in range(7):
        x = -0.06 + i * 0.02
        rc.box(x - 0.008, x + 0.008, front_y(HIP + 0.52, b) - 0.01, front_y(HIP + 0.52, b) + 0.01, z - 0.012, z + 0.012,
               RED if i % 2 else BLACK, **kw())
    for sx, side in ((-1, 's'), (1, 'd')):
        m = r.P('braccio-' + side, None, 'ricamo')
        m.cyl(sx * 0.3 + sx * 0.045, 0.02, SH - 0.5, SH - 0.47, 0.072, RED, seg=10, **kw())


def instrument(r, s, kind):
    """lo strumento davanti al petto (in coordinate del pupazzo: x di lato, y davanti, z su)"""
    b = s.get('pancia', 1)
    P = r.P(None, None, 'strumento')
    yf = front_y(HIP + 0.3, b)
    if kind == 'fisarmonica':
        y0, y1 = yf + 0.02, yf + 0.22
        P.box(-0.2, -0.12, y0, y1, HIP + 0.1, HIP + 0.5, RED, **kw())
        P.box(0.12, 0.2, y0, y1, HIP + 0.1, HIP + 0.5, RED, **kw())
        for k in range(7):
            x = -0.12 + k * 0.035
            P.box(x, x + 0.02, y0 + 0.005, y1 - 0.005, HIP + 0.11, HIP + 0.49, BLACK if k % 2 else RED, **kw())
        P.box(0.2, 0.21, y0 + 0.03, y1 - 0.03, HIP + 0.12, HIP + 0.48, WHITE, **kw())  # i tasti, a destra
        for k in range(8):
            P.box(0.205, 0.215, y0 + 0.08, y1 - 0.03, HIP + 0.14 + k * 0.042, HIP + 0.16 + k * 0.042, BLACK, **kw())
        for sx in (-1, 1):  # le cinghie sulle spalle
            P.box(sx * 0.12 - 0.02, sx * 0.12 + 0.02, -0.17, y0, HIP + 0.55, HIP + 0.6, (0.25, 0.15, 0.1), **kw())
    elif kind == 'tromba':
        # alzata alla bocca, la campana in avanti e un po' giù
        hy = 1.5
        P.cyl(0, 0.0, 0, 0.4, 0.012, BRASS, seg=8, at=Matrix.Translation((0.0, 0.2, hy)) @ Matrix.Rotation(math.radians(-100), 4, 'X'), **kw())
        P.cyl(0, 0.0, 0.4, 0.52, 0.012, BRASS, r1=0.06, seg=12, at=Matrix.Translation((0.0, 0.2, hy)) @ Matrix.Rotation(math.radians(-100), 4, 'X'), **kw())
        for k in range(3):
            yy = 0.32 + k * 0.035
            P.cyl(0.0, yy, hy - 0.11, hy + 0.03, 0.013, BRASS, seg=8, **kw())
        P.cyl(0.0, 0.42, hy - 0.08, hy - 0.06, 0.012, BRASS, seg=8, **kw())
    else:
        # il tamburo grande appeso di traverso al fianco sinistro, il piatto sopra, la mazza
        c = (-0.12, yf + 0.25, HIP + 0.12)
        rot = Matrix.Translation(c) @ Matrix.Rotation(math.pi / 2, 4, 'Y')
        P.cyl(0, 0, -0.16, 0.16, 0.28, RED, seg=16, at=rot, **kw())
        P.cyl(0, 0, -0.165, -0.16, 0.27, (0.9, 0.86, 0.75), seg=16, at=rot, **kw())
        P.cyl(0, 0, 0.16, 0.165, 0.27, (0.9, 0.86, 0.75), seg=16, at=rot, **kw())
        P.cyl(c[0], c[1], c[2] + 0.28, c[2] + 0.4, 0.008, (0.5, 0.5, 0.52), seg=4, **kw())
        P.cyl(c[0], c[1], c[2] + 0.4, c[2] + 0.405, 0.15, BRASS, seg=14, **kw())
        P.box(-0.2, 0.2, -0.17, c[1] - 0.2, HIP + 0.5, HIP + 0.54, (0.25, 0.15, 0.1), rot=(0, 0.6, 0), **kw())  # la cinghia


def x_tromba(r, s):
    instrument(r, s, 'tromba')


def x_fisarmonica(r, s):
    instrument(r, s, 'fisarmonica')


def x_tamburo(r, s):
    instrument(r, s, 'tamburo')


GIACCA = dict(capelli='corti', sopr_ang=0.1, cintura=None, camicia=(0.92, 0.92, 0.9))
DRESS = dict(capelli='crocchia', rossetto=True, guance=True, sopracciglia=None, sopr_ang=0.2, gambe='pelle', cosce='pelle',
             scarpe=(0.35, 0.12, 0.1), lacci=False)

PEOPLE = {
    'padre-villetta': {'': dict(capelli='corti', baffi=(0.15, 0.1, 0.08), pancia=1.25, sopracciglia=(0.2, 0.15, 0.1),
                                manica='pelle', cintura=(0.15, 0.1, 0.08), scarpe=(0.25, 0.22, 0.35), lacci=False, naso=1.1,
                                extra=[x_canottiera])},
    'madre-villetta': {'': dict(cappello='fazzoletto', capelli=None, guance=True, pancia=1.1, sopr_ang=0.2,
                                gonna=(HIP + 0.1, KNEE - 0.06, 1.25), gambe=(0.55, 0.42, 0.35), cosce=(0.55, 0.42, 0.35),
                                scarpe=(0.2, 0.15, 0.12), lacci=False, sopracciglia=(0.3, 0.2, 0.15),
                                extra=[x_grembiule_fiori])},
    'figlio-grande': {'': dict(capelli='corti', sopr_ang=0.05, palpebre=True, naso_rosso=True, cintura=None,
                               scarpe=(0.15, 0.12, 0.1), extra=[x_giubbotto])},
    'sposa': {'': dict(DRESS, capelli='crocchia', gonna=(HIP + 0.1, 0.03, 1.7), gambe='sotto', cosce='sotto',
                       scarpe=WHITE, suola=(0.85, 0.85, 0.8), tiene=hold_mazzo, extra=[x_sposa])},
    'sposo': {'': dict(GIACCA, cravatta=(0.6, 0.12, 0.12), scarpe=(0.08, 0.07, 0.07), extra=[x_giacca, x_fiore])},
    'padrino': {'': dict(GIACCA, capelli='grigi', baffi=(0.3, 0.25, 0.2), pancia=1.15, cravatta=(0.2, 0.25, 0.45),
                         rughe=True, extra=[x_giacca, x_prosop])},
    'madrina': {'': dict(DRESS, gonna=(HIP + 0.1, KNEE - 0.1, 1.3), pancia=1.08, spilla=True, extra=[x_cardigan, x_prosop])},
    'invitato': {
        'uomo': dict(GIACCA, extra=[x_giacca]),
        'donna': dict(DRESS, gonna=(HIP + 0.1, KNEE - 0.08, 1.3), spilla=True, extra=[x_cardigan]),
        'vecchio': dict(cappello='coppola', capelli='grigi', baffi=(0.88, 0.87, 0.84), rughe=True, pancia=1.12, palpebre=True,
                        naso=1.15, sopracciglia=(0.85, 0.84, 0.8), medaglie=True, cintura=None, extra=[x_giacca]),
    },
    'musicista': {
        v: dict(cappello='coppola', capelli='corti', baffi=(0.12, 0.08, 0.06), sopracciglia=(0.2, 0.15, 0.1), cintura=None,
                scarpe=(0.08, 0.07, 0.07), extra=[x_gilet, f])
        for v, f in (('fisarmonica', x_fisarmonica), ('tromba', x_tromba), ('tamburo', x_tamburo))
    },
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
