# La portinaia della scala (asset `portinaia`, docs/persone-nuove.md punto 7): anziana, robusta, fazzoletto in testa,
# golf lungo di lana sopra la vestaglia a fiori, calzettoni e ciabatte, occhiali sul naso con la catenella.
# È una persona come le altre (persone.py): stessi perni gamba-s/d e braccio-s/d, stesse misure, davanti -z.
# In più il pezzo testa, col perno al collo: dritta quando è sveglia, giù quando sonnecchia (la gira il gioco).
# Due varianti: `seduta` (quella della guardiola: il sedile è a 0,45, l'origine a terra sotto l'anca, dove la
# guardiola ha punto_sedia) e `in-piedi` (per quando si alza o cade).
# In Blender: import portinaia; portinaia.run(cartella_blender) → blender/portinaia/portinaia-<variante>.glb
import math, builtins
from mathutils import Matrix, Vector
import persone
from persone import HIP, KNEE, SH, N, ND, kw, front_y, legs, torso, arms, head, x_cardigan, Rig
fk = builtins.fk

SEAT = 0.45
SIT_HIP = SEAT + 0.08  # come il gioco: l'anca 8 cm sopra il sedile
NECK = 1.53 - 0.24
SOCK = (0.55, 0.42, 0.3)
SLIPPER = (0.5, 0.14, 0.16)
GLASS = (0.35, 0.3, 0.22)

PORTINAIA = dict(cappello='fazzoletto', capelli=None, guance=True, rughe=True, pancia=1.28, sopr_ang=0.22,
                 occhiali=True, palpebre=True, naso=1.12, sopracciglia=(0.72, 0.7, 0.68), cosce='sotto',
                 gambe=SOCK, calzini=None, scarpe=SLIPPER, suola=(0.25, 0.2, 0.18), lacci=False, cintura=None,
                 bottoni=(0.3, 0.2, 0.12), camicetta=(0.92, 0.9, 0.84))


def golf_lungo(r, s, seated=False):
    """il golf di lana lungo fino a metà coscia, aperto davanti sulla vestaglia, con le tasche gonfie"""
    b = s.get('pancia', 1)
    P = r.P(None, 'maglia', 'busto')
    fx = r.P(None, None, 'busto')
    # le falde, sotto il busto: un tronco di cono un po' schiacciato, con l'orlo a coste più scuro
    z0, z1 = (HIP - 0.04 if seated else HIP - 0.22), HIP + 0.16
    oval = Matrix.Diagonal((1, 0.88, 1, 1))
    P.cyl(0, 0, z0, z1, 0.27 * b, N, r1=0.245 * b, seg=16, at=oval, **kw())
    P.cyl(0, 0, z0 - 0.01, z0 + 0.05, 0.274 * b, ND, seg=16, at=oval, **kw())
    yf = 0.27 * b * 0.88
    for sx in (-1, 1):
        # le tasche, gonfie di fazzoletti e chiavi
        z = HIP + 0.04 if seated else HIP - 0.1
        P.box(sx * 0.16 - 0.065, sx * 0.16 + 0.065, yf * 0.8 - 0.01, yf * 0.8 + 0.025, z - 0.07, z + 0.06, ND,
              rot=(0, 0, -sx * 0.35), **kw())
    # l'apertura davanti: la vestaglia che si vede fra le due falde
    v = r.P(None, None, 'vestaglia')
    v.box(-0.05, 0.05, yf - 0.01, yf + 0.006, z0 + 0.01, z1, (0.32, 0.42, 0.62), taper=-0.3, **kw())
    # il bordo del golf che scende davanti, più scuro, coi bottoni grossi
    for sx in (-1, 1):
        x = sx * 0.075
        P.box(x - 0.018, x + 0.018, front_y(HIP + 0.3, b) - 0.006, front_y(HIP + 0.3, b) + 0.012, HIP + 0.05, HIP + 0.52, ND,
              rot=(0, 0, 0), **kw())
    for i in range(4):
        z = HIP + 0.45 - i * 0.12
        fx.blob(0.075, front_y(z, b) + 0.014, z, 0.016, 0.01, 0.016, (0.3, 0.2, 0.12), seg=6, rings=3, **kw())
    # la vestaglia a fiori che si vede nell'apertura del golf, sul petto
    v = r.P(None, None, 'vestaglia')
    for z0, z1 in ((HIP + 0.1, HIP + 0.3), (HIP + 0.3, HIP + 0.52)):
        zc = (z0 + z1) / 2
        y = front_y(zc, b)
        v.box(-0.058, 0.058, y - 0.012, y + 0.002, z0, z1, (0.32, 0.42, 0.62), **kw())
        for k in range(3):
            v.blob(-0.03 + k * 0.03, y + 0.004, zc + (k - 1) * 0.04, 0.012, 0.003, 0.012,
                   (0.95, 0.8, 0.3) if k % 2 else (0.92, 0.45, 0.5), seg=6, rings=3, **kw())


def vestaglia(r, s, seated):
    """la vestaglia di cotone a fiori, lunga fino a metà polpaccio: in piedi una gonna, seduta un grembo sulle
    cosce che ricade davanti alle ginocchia"""
    b = s.get('pancia', 1)
    BLUE, BLUE_D = (0.32, 0.42, 0.62), (0.24, 0.32, 0.5)
    FLOW = ((0.95, 0.8, 0.3), (0.92, 0.45, 0.5), (0.95, 0.95, 0.9))
    if not seated:
        r.pivot('gonna', 0, 0, HIP)
        g = r.P('gonna', None, None)
        oval = Matrix.Diagonal((1, 0.85, 1, 1))
        g.cyl(0, 0, 0.22, HIP + 0.1, 0.235 * b, BLUE, r1=0.2 * b, seg=16, at=oval, **kw())
        g.cyl(0, 0, 0.21, 0.25, 0.24 * b, BLUE_D, seg=16, at=oval, **kw())
        rnd = g.rnd
        for i in range(36):
            a = rnd.uniform(0, 2 * math.pi)
            z = rnd.uniform(0.27, HIP - 0.24)  # sopra, la copre il golf
            rr = 0.235 * b + (0.2 * b - 0.235 * b) * (z - 0.22) / (HIP + 0.1 - 0.22) + 0.004
            g.blob(rr * math.cos(a), rr * math.sin(a) * 0.85, z, 0.016, 0.016, 0.016, FLOW[i % 3], seg=5, rings=3, **kw())
        return
    # seduta: il grembo sopra le cosce (in avanti, +y) e la stoffa che ricade fra le ginocchia
    g = r.P(None, None, 'vestaglia')
    th = HIP - KNEE
    g.blob(0, (th - 0.1) / 2, HIP + 0.02, 0.215 * b, (th + 0.2) / 2, 0.085, BLUE, seg=14, rings=7, **kw())
    g.box(-0.19 * b, 0.19 * b, th + 0.06, th + 0.11, 0.39, HIP + 0.02, BLUE, taper=-0.1, **kw())
    g.box(-0.2 * b, 0.2 * b, th + 0.06, th + 0.115, 0.37, 0.41, BLUE_D, **kw())
    rnd = g.rnd
    for i in range(30):
        if i % 2:
            x, y, z = rnd.uniform(-0.18, 0.18), rnd.uniform(-0.05, th + 0.04), HIP + 0.105
        else:
            x, y, z = rnd.uniform(-0.18, 0.18), th + 0.112, rnd.uniform(0.42, HIP - 0.02)
        g.blob(x, y, z, 0.016, 0.016, 0.016, FLOW[i % 3], seg=5, rings=3, **kw())


def catenella(r, s):
    """la catenella degli occhiali, che scende dietro le orecchie fino al collo"""
    fx = r.P('testa', None, 'faccia')
    ey = 1.53 + 0.05
    for sx in (-1, 1):
        pts = [(sx * 0.19, 0.0, ey + 0.01), (sx * 0.2, -0.02, ey - 0.12), (sx * 0.15, 0.03, ey - 0.25), (0, 0.11, ey - 0.33)]
        for a, b_ in zip(pts, pts[1:]):
            fx.tube(a, b_, 0.003, (0.85, 0.7, 0.3), seg=3, **kw())


def build(name, seated):
    s = PORTINAIA
    r = Rig(name)
    legs(r, s)
    torso(r, s)
    arms(r, s, sleeve='maglia')
    r.pivot('testa', 0, 0, NECK)
    head(r, s, hy=1.53, tag='testa')
    x_cardigan(r, s)
    golf_lungo(r, s, seated)
    vestaglia(r, s, seated)
    catenella(r, s)
    if seated:
        sit(r)
    return r.make()


def sit(r):
    """la mette a sedere: tutto giù fino al sedile, cosce in avanti, stinchi giù fino a terra (come il gioco fa con le
    persone sedute), le braccia un poco avanti con le mani in grembo"""
    down = HIP - SIT_HIP
    th = HIP - KNEE
    for (tag, slot, seg), P in r.parts.items():
        bm = P.bm
        if tag and tag.startswith('gamba-') and seg == 'stinco':
            for v in bm.verts:
                v.co.y += th
                if v.co.z > 0.11:
                    v.co.z = 0.11 + (v.co.z - 0.11) * (SIT_HIP - 0.11) / (KNEE - 0.11)
            continue
        for v in bm.verts:
            v.co.z -= down
        if tag and tag.startswith('gamba-'):
            m = Matrix.Translation((0, 0, SIT_HIP)) @ Matrix.Rotation(math.pi / 2, 4, 'X') @ Matrix.Translation((0, 0, -SIT_HIP))
            for v in bm.verts:
                v.co = m @ v.co
        if tag and tag.startswith('braccio-'):
            sh = SH - down
            m = Matrix.Translation((0, 0, sh)) @ Matrix.Rotation(0.5, 4, 'X') @ Matrix.Translation((0, 0, -sh))
            for v in bm.verts:
                v.co = m @ v.co
    for tag, (x, y, z) in list(r.pivots.items()):
        r.pivots[tag] = (x, y, z - down)


def run(folder):
    import os, logging
    logging.disable(logging.INFO)
    builtins.fk_new()
    a = build('portinaia-seduta', True)
    a['riga_x'] = 0.0
    b = build('portinaia-in-piedi', False)
    b['riga_x'] = 1.0
    fk.lay_out()
    return fk.export_all(os.path.join(folder, 'portinaia'), 'portinaia')
