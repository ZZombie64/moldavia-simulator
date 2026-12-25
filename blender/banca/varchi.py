# Da dove entra la milizia (docs/colpo-banca.md, «Da dove arrivano»): la grata di ventilazione del soffitto, col suo telaio,
# e il muro fatto saltare, con le crepe che lo annunciano. Coordinate del gioco (x avanti, y su, z).
# La grata ha l'origine al soffitto, al centro; il varco sulla faccia del muro, a terra al centro, e guarda +x.
#   blender -b --factory-startup --python blender/banca/varchi.py -- [id ...]
import builtins, math, os, random, sys

HERE = os.path.dirname(os.path.abspath(__file__))
BASE = os.path.dirname(HERE)
for d in sorted(os.listdir(BASE)):
    if os.path.isdir(os.path.join(BASE, d)):
        sys.path.append(os.path.join(BASE, d))
sys.dont_write_bytecode = True
import fredkit as fk  # noqa: E402

builtins.fk = fk
builtins.fk_new = fk.new_file
import bpy  # noqa: E402
import sputnik as S  # noqa: E402
from arredo import tube, line, n_  # noqa: E402
from strutture import loft  # noqa: E402

gbox = S.gbox
STEEL, STEEL_L, STEEL_D = (0.5, 0.52, 0.52), (0.64, 0.66, 0.65), (0.3, 0.31, 0.31)
RUST, DARK, SOOT = (0.44, 0.24, 0.13), (0.035, 0.035, 0.04), (0.1, 0.09, 0.085)
BRICK = ((0.55, 0.27, 0.19), (0.48, 0.22, 0.16), (0.6, 0.33, 0.24))
PLASTER, PLASTER_D, MORTAR = (0.76, 0.73, 0.64), (0.6, 0.57, 0.49), (0.58, 0.55, 0.5)
L = 0.46


def telaio():
    """il buco nel soffitto: la cornice di lamiera, il condotto nero, un pezzo di intonaco venuto via"""
    r, col = fk.root('grata-soffitto-telaio', 0.0)
    P = fk.Part(8600)
    gbox(P, -L, L, -0.012, 0.0, -L, L, DARK, **n_)
    for s in (-1, 1):
        gbox(P, *sorted((s * L, s * (L + 0.07))), -0.05, 0.0, -L - 0.07, L + 0.07, STEEL_D, **n_)
        gbox(P, -L, L, -0.05, 0.0, *sorted((s * L, s * (L + 0.07))), STEEL_D, **n_)
        gbox(P, *sorted((s * L, s * (L - 0.05))), -0.03, -0.01, -L, L, SOOT, **n_)
        for z in (-0.35, 0.35):
            gbox(P, *sorted((s * (L + 0.02), s * (L + 0.05))), -0.058, -0.05, z - 0.015, z + 0.015, RUST, **n_)
    for x, z, w in ((0.3, L + 0.13, 0.2), (-L - 0.13, -0.2, 0.17)):
        gbox(P, x - w, x + w, -0.006, 0.0, z - 0.09, z + 0.1, PLASTER_D, **n_)
    P.make('telaio', r, col)


def grata():
    """la grata che trema e poi cade: cornice, dieci lamelle storte, ruggine agli angoli"""
    r, col = fk.root('grata-soffitto-grata', 1.6)
    P = fk.Part(8601)
    k = L - 0.01
    for s in (-1, 1):
        gbox(P, *sorted((s * k, s * (k - 0.05))), -0.055, -0.025, -k, k, STEEL, **n_)
        gbox(P, -k, k, -0.055, -0.025, *sorted((s * k, s * (k - 0.05))), STEEL, **n_)
    for i in range(10):
        x = -k + 0.09 + i * (2 * k - 0.18) / 9
        b = 0.012 * math.sin(i * 2.1)
        loft(P, [[(x - 0.03, -0.03, z), (x + 0.02, -0.055 + b, z), (x + 0.024, -0.05 + b, z), (x - 0.026, -0.025, z)]
                 for z in (-k + 0.04, 0.0, k - 0.04)], STEEL_L if i % 3 else STEEL, **n_)
    gbox(P, -k + 0.04, k - 0.04, -0.03, -0.022, -0.015, 0.015, STEEL_D, **n_)
    for sx, sz in ((1, 1), (-1, 1), (1, -1), (-1, -1)):
        gbox(P, *sorted((sx * k, sx * (k - 0.09))), -0.058, -0.054, *sorted((sz * k, sz * (k - 0.05))), RUST, **n_)
    P.make('grata', r, col)


def orlo(seme):
    """il contorno del buco, da terra a sinistra a terra a destra: (z, y)"""
    rnd = random.Random(seme)
    out = []
    n = 15
    for i in range(n):
        a = math.pi * i / (n - 1)
        k = 1 + rnd.uniform(-0.09, 0.09)
        z = -math.copysign(abs(math.cos(a)) ** 0.6, math.cos(a)) * 0.98 * k
        out.append((z, 0.0 if i in (0, n - 1) else max(0.12, math.sin(a) ** 0.75 * 2.35 * k)))
    return out


def macerie(P, rnd, n, x0, x1, z, grande=0.13):
    for _ in range(n):
        s = rnd.uniform(0.05, grande)
        x, y, w = rnd.uniform(x0, x1), 0.0, rnd.uniform(-z, z)
        a = rnd.uniform(0, math.pi)
        c = rnd.choice(BRICK + (PLASTER, MORTAR))
        ca, sa = math.cos(a) * s, math.sin(a) * s
        q = [(x + ca, w + sa), (x - sa * 0.55, w + ca * 0.55), (x - ca, w - sa), (x + sa * 0.55, w - ca * 0.55)]
        h = s * rnd.uniform(0.5, 0.9)
        loft(P, [[(px, y, pz) for px, pz in q], [(px * 0.85 + x * 0.15, h * (1 if i % 2 else 0.75), pz * 0.85 + w * 0.15) for i, (px, pz) in enumerate(q)]], c, **n_)


def aperto():
    """il muro saltato: buio dietro, due strati di mattoni rotti sull'orlo, i ferri storti, le macerie a terra"""
    r, col = fk.root('varco-muro-aperto', 0.0)
    P = fk.Part(8602)
    rnd = random.Random(8602)
    o = orlo(5)
    # il buio, un ventaglio dal centro
    vs = [(0.062, -z, y) for z, y in o]
    P._add([(0.062, 0, 0.0)] + vs, [(0, i + 1, i + 2) for i in range(len(vs) - 1)] + [(0, i + 2, i + 1) for i in range(len(vs) - 1)], DARK, **n_)
    # i mattoni rotti tutt'attorno, di traverso
    for (z0, y0), (z1, y1) in zip(o, o[1:]):
        d = math.hypot(z1 - z0, y1 - y0)
        m = max(1, round(d / 0.13))
        for k in range(m):
            t = (k + 0.5) / m
            z, y = z0 + (z1 - z0) * t, max(0.04, y0 + (y1 - y0) * t)
            f = 1 + rnd.uniform(-0.03, 0.07)
            h, w = 0.036, rnd.uniform(0.07, 0.13)
            c = rnd.choice(BRICK)
            gbox(P, 0.0, rnd.uniform(0.07, 0.13), y * f - h, y * f + h, z * f - w, z * f + w, c, **n_)
            if rnd.random() < 0.55:
                gbox(P, 0.0, 0.06, y * f + h, y * f + h + 0.03, z * f - w, z * f + w, MORTAR, **n_)
    # l'intonaco scoppiato attorno: lastre storte, annerite verso il buco
    for i, (z, y) in enumerate(o[1:-1]):
        k = 1.13 + rnd.uniform(0, 0.08)
        s = rnd.uniform(0.09, 0.17)
        q = [(z * k - s, y * k - s * 0.6), (z * k + s * 0.8, y * k - s * 0.8), (z * k + s, y * k + s * 0.7), (z * k - s * 0.7, y * k + s)]
        q = [(a, min(3.4, max(0.02, b))) for a, b in q]
        loft(P, [[(x, b, a) for a, b in q] for x in (0.0, 0.052)], PLASTER_D if i % 3 else SOOT, **n_)
    for z, y, dz, dy in ((-0.5, 2.05, 0.12, -0.35), (0.2, 2.2, -0.08, -0.42), (0.72, 1.3, -0.3, 0.06), (-0.85, 0.9, 0.28, -0.05)):
        line(P, [(0.07, y, z), (0.1, y + dy * 0.6, z + dz * 0.5), (0.2, y + dy, z + dz)], 0.009, RUST, 5, **n_)
    macerie(P, rnd, 26, 0.08, 0.85, 1.15)
    P.make('varco', r, col)


def crepe():
    """prima: le crepe che si aprono e l'intonaco gonfio"""
    r, col = fk.root('varco-muro-crepe', 3.0)
    P = fk.Part(8603)
    rnd = random.Random(8603)
    for i in range(9):
        a = math.pi * (i + 0.5) / 9
        z, y = 0.0, 1.05
        w = 0.03
        for _ in range(4):
            a += rnd.uniform(-0.45, 0.45)
            q, h = z - math.cos(a) * 0.27, y + math.sin(a) * (0.33 if i % 2 else -0.25)
            h = max(0.05, h)
            nz, ny = -(h - y), q - z
            d = math.hypot(nz, ny) or 1
            nz, ny = nz / d * w, ny / d * w
            loft(P, [[(x, y + ny, z + nz), (x, h + ny * 0.7, q + nz * 0.7), (x, h - ny * 0.7, q - nz * 0.7), (x, y - ny, z - nz)] for x in (0.05, 0.056)], SOOT, **n_)
            z, y, w = q, h, w * 0.75
    for z, y, s in ((-0.35, 1.5, 0.2), (0.4, 1.2, 0.23), (-0.1, 0.7, 0.18)):
        loft(P, [[(0.0, y - s, z - s), (0.0, y - s * 0.7, z + s), (0.0, y + s, z + s * 0.8), (0.0, y + s * 0.8, z - s)],
                 [(0.075, y - s * 0.5, z - s * 0.5), (0.06, y - s * 0.4, z + s * 0.6), (0.085, y + s * 0.5, z + s * 0.4), (0.06, y + s * 0.4, z - s * 0.6)]], PLASTER_D, **n_)
    P.make('crepe', r, col)


def coccio():
    """un pezzo di muro che vola via: due mattoni ancora attaccati"""
    r, col = fk.root('varco-muro-coccio', 5.0)
    P = fk.Part(8604)
    gbox(P, -0.06, 0.06, -0.07, -0.01, -0.12, 0.12, BRICK[0], **n_)
    gbox(P, -0.055, 0.055, -0.01, 0.01, -0.11, 0.1, MORTAR, **n_)
    gbox(P, -0.06, 0.05, 0.01, 0.07, -0.04, 0.13, BRICK[1], **n_)
    P.make('coccio', r, col)


def grate():
    telaio()
    grata()


def varchi():
    aperto()
    crepe()
    coccio()


ASSETS = {'grata-soffitto': grate, 'varco-muro': varchi}

if __name__ == '__main__':
    import logging
    logging.disable(logging.INFO)
    bpy.context.preferences.filepaths.save_version = 0
    ids = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    for aid in ids or ASSETS:
        fk.new_file()
        ASSETS[aid]()
        fk.lay_out()
        print(aid, fk.export_all(os.path.join(BASE, aid), aid))
