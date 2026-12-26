# La casa dei portuali di Navi (docs/design.md, «Tipi di scala»): un vecchio deposito di mattoni diventato case. Dentro una
# scala di legno a due rampe che scricchiola; davanti, a ogni piano, il portellone di carico, e in cima il paranco con
# cui si cala la roba in strada.
#   scala-portuali     coordinate del vano scala, come interne.py (x da -1,4 a 1,4, z 0 a metà palazzo, il pianerottolo
#                      verso +z, y 0 al pavimento del piano): si posa senza girarla. Gli urti delle rampe li mette
#                      client/src/world/city/stairwell.ts, sono quelli della scala a due rampe. Varianti:
#                      rampe (da un piano a quello di sopra), piano (le assi del pianerottolo), cima (le stesse, col
#                      parapetto dove la scala non sale più), terra (la roba di mare nell'ingresso)
#   portellone-carico  origine sul filo della facciata, al pavimento del piano, in mezzo; fuori è +x. Largo 1,4 (z), alto
#                      2,1. Varianti aperto (ante contro il muro, la sbarra a metà), chiuso (da lontano)
#   paranco            origine come il portellone. Varianti testa (all'ultimo piano: trave, tettuccio, carrucola), fune (un
#                      piano di corda), gancio (al primo piano: la corda finisce sopra il portone)
#   portale-portuali   origine a terra sul filo della facciata, in mezzo al portone (largo 1,2, alto 2,3): i conci di
#                      pietra, la lampada da barca, le ancore murate
# blender -b --factory-startup --python blender/scale/portuali.py -- [id...] [--foto cartella]
import bpy, builtins, math, os, random, sys
from mathutils import Vector

QUI = os.path.dirname(os.path.abspath(__file__))
BASE = os.path.dirname(QUI)
sys.dont_write_bytecode = True
for d in ('persona', 'arsenale', 'sputnik', 'villette', 'casa'):
    sys.path.insert(0, os.path.join(BASE, d))
import fredkit as fk

builtins.fk = fk
builtins.fk_new = fk.new_file
from arsenale import G
from vk import gcol

FH = 2.8
HW = 1.37
FRONT, BACK = 4.2, 1.2  # il bordo del pianerottolo e quello del ripiano a mezza scala (stairwell.ts)
WOOD, WOOD_D, WOOD_L = (0.46, 0.31, 0.19), (0.3, 0.19, 0.12), (0.6, 0.45, 0.29)
WORN = (0.68, 0.54, 0.37)
SEA, SEA_D = (0.2, 0.36, 0.42), (0.14, 0.26, 0.31)
IRON, RUST = (0.17, 0.17, 0.18), (0.44, 0.25, 0.14)
ROPE = (0.66, 0.55, 0.36)
STONE, STONE_D = (0.64, 0.61, 0.54), (0.5, 0.47, 0.42)
TIN = (0.45, 0.3, 0.24)
RED, WHITE = (0.62, 0.17, 0.13), (0.84, 0.81, 0.72)


def tinta(r, c, k=0.12):
    q = r.uniform(1 - k, 1 + k)
    return tuple(min(1, v * q) for v in c)


def nuovo(nome, x, seme):
    r, col = fk.root(nome, x)
    P = fk.Part(seme)
    return r, col, P, G(P), random.Random(seme)


def corda(g, a, b, cala, r=0.018, n=7):
    """una corda fra due punti, con la pancia"""
    a, b = Vector(a), Vector(b)
    p = [a.lerp(b, i / n) - Vector((0, cala * 4 * (i / n) * (1 - i / n), 0)) for i in range(n + 1)]
    for u, v in zip(p, p[1:]):
        g.tube(tuple(u), tuple(v), r, ROPE, seg=5)


def montante(g, x, y, z, h=1.05):
    g.cbox(x, y + h / 2, z, 0.09, h, 0.09, WOOD_D)
    g.blob(x, y + h + 0.04, z, 0.06, 0.06, 0.06, WOOD, seg=7, rings=5)


def assi(g, rnd, x0, x1, z0, z1, y):
    """un pavimento di assi lungo x, consumato in mezzo"""
    n = round((z1 - z0) / 0.17)
    w = (z1 - z0) / n
    for i in range(n):
        c = tinta(rnd, WOOD_L if rnd.random() < 0.3 else WOOD)
        za, zb = z0 + i * w + 0.006, z0 + (i + 1) * w - 0.006
        cut = rnd.uniform(x0 + 0.5, x1 - 0.5)
        up = rnd.uniform(0, 0.006)
        g.box(x0, cut - 0.004, y - 0.03, y + 0.008 + up, za, zb, c)
        g.box(cut + 0.004, x1, y - 0.03, y + 0.008 + up, za, zb, tinta(rnd, c))
        for x in (x0 + 0.07, cut - 0.05, cut + 0.05, x1 - 0.07):
            g.cbox(x, y + 0.012 + up, (za + zb) / 2, 0.016, 0.006, 0.016, IRON)


def rampa(g, rnd, x0, x1, z0, dz, y0):
    """otto pedate di legno senza alzata, fra due cosciali"""
    run, rise = 3.0 / 8, FH / 16
    for j in range(8):
        top = y0 + rise * (j + 1)
        za, zb = z0 + dz * run * j, z0 + dz * run * (j + 1)
        lo, hi = min(za, zb), max(za, zb)
        nose = 0.045
        lo, hi = (lo, hi + nose) if dz < 0 else (lo - nose, hi)
        g.box(x0 + 0.04, x1 - 0.04, top - 0.05, top, lo, hi, tinta(rnd, WOOD))
        # il mezzo consumato dagli stivali
        m = (x0 + x1) / 2
        g.box(m - 0.27, m + 0.27, top, top + 0.003, lo + 0.03, hi - 0.02, tinta(rnd, WORN, 0.06))
        if j in (2, 5):  # la toppa di latta inchiodata sopra
            g.box(m - 0.1, m + 0.32, top + 0.002, top + 0.007, lo + 0.02, hi - 0.05, tinta(rnd, TIN))
        # una striscia dietro, che non si veda attraverso
        g.box(x0 + 0.05, x1 - 0.05, top - rise, top - 0.04, *sorted((zb - dz * 0.02, zb + dz * 0.005)), tinta(rnd, WOOD_D))
    n = 8
    for x in (x0 + 0.02, x1 - 0.02):
        for j in range(n):
            z = z0 + dz * run * (j + 0.5)
            y = y0 + rise * (j + 0.55)
            g.cbox(x, y, z, 0.045, 0.3, run + 0.03, WOOD_D)


def parapetto(g, rnd, x, z0, z1, y0, y1):
    """lungo la rampa: montanti e due corde da barca"""
    for t in (0.0, 0.5, 1.0):
        montante(g, x, y0 + (y1 - y0) * t, z0 + (z1 - z0) * t)
    for h in (0.92, 0.5):
        for t in (0.0, 0.5):
            a = (x, y0 + (y1 - y0) * t + h, z0 + (z1 - z0) * t)
            b = (x, y0 + (y1 - y0) * (t + 0.5) + h, z0 + (z1 - z0) * (t + 0.5))
            corda(g, a, b, 0.06)
            g.blob(*a, 0.032, 0.032, 0.032, ROPE, seg=6, rings=4)


def scala_rampe(x):
    r, col, P, g, rnd = nuovo('scala-portuali-rampe', x, 8101)
    rampa(g, rnd, -HW, 0.0, FRONT, -1, 0.0)
    rampa(g, rnd, 0.0, HW, BACK, 1, FH / 2)
    assi(g, rnd, -HW, HW, 0.03, BACK, FH / 2)
    g.box(-HW, HW, FH / 2 - 0.2, FH / 2 - 0.02, BACK - 0.02, BACK + 0.05, WOOD_D)
    for px in (-HW + 0.06, 0.0, HW - 0.06):
        g.cbox(px, FH / 4 - 0.05, BACK - 0.08, 0.13, FH / 2 - 0.1, 0.13, WOOD_D)
    parapetto(g, rnd, -0.03, FRONT, BACK, 0.0, FH / 2)
    parapetto(g, rnd, 0.03, BACK, FRONT, FH / 2, FH)
    # sul ripiano: il salvagente al muro, e gli stivali di qualcuno
    c = Vector((-0.75, FH / 2 + 1.35, 0.1))
    for i in range(16):
        a, b = (2 * math.pi * k / 16 for k in (i, i + 1))
        q = lambda t: (c.x + 0.27 * math.cos(t), c.y + 0.27 * math.sin(t), c.z)
        g.tube(q(a), q(b), 0.062, RED if i % 4 == 0 else WHITE, seg=7)
    for sx in (0.75, 0.93):
        g.tube((sx, FH / 2, 0.22), (sx, FH / 2 + 0.34, 0.22), 0.05, (0.13, 0.14, 0.13), r1=0.062, seg=8)
        g.blob(sx, FH / 2 + 0.05, 0.3, 0.052, 0.05, 0.12, (0.13, 0.14, 0.13), seg=8, rings=5)
    P.make('scala', r, col)


def scala_piano(x, cima):
    r, col, P, g, rnd = nuovo('scala-portuali-' + ('cima' if cima else 'piano'), x, 8111 + cima)
    assi(g, rnd, -HW, HW, FRONT, 5.75, 0.0)
    g.box(-HW, HW, -0.22, -0.02, FRONT - 0.05, FRONT + 0.03, WOOD_D)
    for px in (-0.9, 0.0, 0.9):  # i travi sotto
        g.box(px - 0.06, px + 0.06, -0.32, -0.19, FRONT, 5.75, WOOD_D)
    if cima:
        for px in (-HW + 0.06, -0.68, 0.0):
            montante(g, px, 0.0, FRONT + 0.03)
        for h in (0.92, 0.5):
            for a, b in ((-HW + 0.06, -0.68), (-0.68, 0.0)):
                corda(g, (a, h, FRONT + 0.03), (b, h, FRONT + 0.03), 0.05)
        g.box(-HW, 0.0, 0.0, 0.14, FRONT + 0.01, FRONT + 0.05, WOOD_D)
        gcol('col_parapetto', -1.4, 0.05, 0.0, 1.05, FRONT, FRONT + 0.06, r, col)
    # il rotolo di corda in un angolo, fuori dai piedi
    for k in range(3):
        for i in range(10):
            a, b = (2 * math.pi * j / 10 for j in (i, i + 1))
            q = lambda t: (HW - 0.2 + 0.13 * math.cos(t), 0.03 + 0.045 * k, 5.6 + 0.1 * math.sin(t))
            g.tube(q(a), q(b), 0.024, tinta(rnd, ROPE, 0.06), seg=5)
    P.make('piano', r, col)


def cassa(g, rnd, x, y, z, sx, sy, sz, yaw=0.0):
    c = tinta(rnd, WOOD_L)
    g.cbox(x, y + sy / 2, z, sx, sy, sz, c, rot=(0, yaw, 0))
    for h in (0.12, 0.5, 0.88):
        g.cbox(x, y + sy * h, z, sx + 0.025, 0.07, sz + 0.025, tinta(rnd, WOOD), rot=(0, yaw, 0))


def scala_terra(x):
    """sotto la seconda rampa, dove non si passa: casse, una boa, reti; al muro la bacheca dei turni"""
    r, col, P, g, rnd = nuovo('scala-portuali-terra', x, 8121)
    cassa(g, rnd, 0.95, 0.0, 1.75, 0.66, 0.55, 0.6)
    cassa(g, rnd, 0.98, 0.55, 1.78, 0.5, 0.4, 0.45, 0.2)
    cassa(g, rnd, 0.92, 0.0, 2.55, 0.6, 0.45, 0.6, -0.12)
    g.blob(0.9, 0.72, 2.55, 0.25, 0.27, 0.25, RED, seg=12, rings=8)
    g.tube((0.9, 0.95, 2.55), (0.9, 1.08, 2.55), 0.03, IRON, seg=6)
    for i in range(26):  # la rete ammucchiata coi galleggianti
        t, d = rnd.uniform(0, 6.3), rnd.uniform(0, 0.28)
        g.blob(0.9 + d * math.cos(t), 0.1 + 0.16 * (1 - d / 0.3) * rnd.random(), 3.25 + d * math.sin(t), 0.11, 0.06, 0.1, tinta(rnd, (0.3, 0.38, 0.3)), seg=6, rings=4)
    for i in range(6):
        g.blob(0.75 + 0.07 * i, 0.24, 3.12 + 0.09 * (i % 3), 0.045, 0.04, 0.045, tinta(rnd, (0.8, 0.45, 0.15)), seg=6, rings=4)
    P.make('terra', r, col)
    gcol('col_roba', 0.55, 1.4, 0.0, 0.9, 1.4, 3.5, r, col)


def anta(px, rnd):
    """px(a, b, y0, y1, s0, s1, colore): a, b lungo l'anta dal cardine, s quanto sporge"""
    for i in range(4):
        px(0.005 + i * 0.17, 0.17 + i * 0.17, 0.02, 2.06, 0.0, 0.04, tinta(rnd, SEA))
    for y in (0.22, 1.72):
        px(0.03, 0.66, y, y + 0.12, 0.04, 0.065, SEA_D)
        px(0.0, 0.5, y + 0.04, y + 0.08, 0.065, 0.075, IRON)
    for i in range(7):
        a, y = rnd.uniform(0.04, 0.55), rnd.uniform(0.1, 1.85)
        px(a, a + rnd.uniform(0.03, 0.09), y, y + rnd.uniform(0.05, 0.18), 0.04, 0.044, tinta(rnd, WOOD_L))


def portellone(x, aperto):
    r, col, P, g, rnd = nuovo('portellone-carico-' + ('aperto' if aperto else 'chiuso'), x, 8131)
    for z in (-0.78, 0.68):
        g.box(-0.27, 0.05, 0.0, 2.14, z, z + 0.1, WOOD_D)
    g.box(-0.27, 0.06, 2.08, 2.24, -0.84, 0.84, WOOD_D)
    # la soglia di pietra col ferro, mangiata dalle corde
    g.box(-0.27, 0.16, -0.12, 0.02, -0.84, 0.84, STONE)
    g.box(0.1, 0.17, -0.06, 0.028, -0.7, 0.7, IRON)
    for s in (-1, 1):
        if aperto:
            anta(lambda a, b, y0, y1, s0, s1, c: g.box(0.05 + s0, 0.05 + s1, y0, y1, *sorted((s * (0.79 + a), s * (0.79 + b))), c), rnd)
            g.tube((0.05, 1.05, s * 1.4), (0.15, 1.05, s * 1.4), 0.012, IRON, seg=5)
        else:
            anta(lambda a, b, y0, y1, s0, s1, c: g.box(-0.05 + s0, -0.05 + s1, y0, y1, *sorted((s * (0.69 - a), s * (0.69 - b))), c), rnd)
    if aperto:
        # la sbarra di traverso, e la catenella sotto
        g.tube((-0.1, 0.96, -0.7), (-0.1, 0.96, 0.7), 0.032, RED, seg=8)
        for z in (-0.35, 0.0, 0.35):
            g.tube((-0.1, 0.96, z - 0.07), (-0.1, 0.96, z + 0.07), 0.0335, WHITE, seg=8)
        for z in (-0.68, 0.68):
            g.cbox(-0.1, 0.94, z, 0.08, 0.1, 0.05, IRON)
        corda(g, (-0.1, 0.55, -0.69), (-0.1, 0.55, 0.69), 0.09, 0.014)
        gcol('col_sbarra', -0.14, -0.06, 0.0, 1.05, -0.7, 0.7, r, col)
    P.make('portellone', r, col)


PX = 0.78  # quanto sporge la corda dalla facciata


def fune(g, y0, y1):
    g.tube((PX - 0.05, y0, 0.04), (PX - 0.05, y1, 0.04), 0.017, ROPE, seg=5)
    g.tube((PX + 0.06, y0, -0.04), (PX + 0.06, y1, -0.04), 0.017, ROPE, seg=5)


def paranco(x, che):
    r, col, P, g, rnd = nuovo('paranco-' + che, x, 8141)
    if che == 'testa':
        y = 2.52
        g.box(-0.3, 1.12, y, y + 0.17, -0.085, 0.085, WOOD_D)
        g.box(1.1, 1.14, y - 0.01, y + 0.18, -0.095, 0.095, IRON)
        for s in (-1, 1):  # le saette, dai lati del portellone
            g.tube((0.02, 2.2, s * 0.55), (0.72, y + 0.05, s * 0.06), 0.04, WOOD_D, seg=6)
        # il tettuccio di latta
        for s in (-1, 1):
            for i in range(5):
                a = i * 0.25
                g.cbox(0.08 + a, 2.83, s * 0.25, 0.262, 0.025, 0.6, tinta(rnd, TIN), rot=(s * 0.5, 0, 0))
        g.tube((-0.05, 2.98, 0), (1.22, 2.98, 0), 0.03, RUST, seg=6)
        for a in (0.1, 1.05):
            g.box(a - 0.03, a + 0.03, y + 0.15, 2.95, -0.03, 0.03, WOOD_D)
        # la carrucola
        g.box(PX - 0.02, PX + 0.02, y - 0.16, y + 0.02, -0.02, 0.02, IRON)
        g.tube((PX, y - 0.2, -0.045), (PX, y - 0.2, 0.045), 0.1, RUST, seg=12)
        for s in (-1, 1):
            g.tube((PX, y - 0.2, s * 0.045), (PX, y - 0.2, s * 0.06), 0.12, IRON, seg=12)
        fune(g, 0.0, y - 0.18)
    elif che == 'fune':
        fune(g, 0.0, FH)
    else:
        fune(g, -0.05, FH)
        g.cbox(PX, -0.12, 0, 0.2, 0.16, 0.1, WOOD)
        g.tube((PX, -0.2, 0), (PX, -0.27, 0), 0.02, IRON, seg=6)
        for i in range(8):
            a, b = (-1.2 + 4.0 * k / 8 for k in (i, i + 1))
            q = lambda t: (PX + 0.07 * math.sin(t), -0.34 + 0.07 * math.cos(t), 0)
            g.tube(q(a), q(b), 0.019, IRON, seg=6)
    P.make('paranco', r, col)


def ancora(g, z, y, s=1.0):
    X = 0.05
    g.tube((X, y - 0.42 * s, z), (X, y + 0.36 * s, z), 0.036 * s, IRON, seg=7)
    g.tube((X, y + 0.24 * s, z - 0.2 * s), (X, y + 0.24 * s, z + 0.2 * s), 0.028 * s, IRON, seg=6)
    for i in range(10):
        a, b = (2 * math.pi * k / 10 for k in (i, i + 1))
        q = lambda t: (X, y + 0.44 * s + 0.075 * s * math.sin(t), z + 0.075 * s * math.cos(t))
        g.tube(q(a), q(b), 0.02 * s, IRON, seg=5)
    for i in range(8):
        a, b = (math.pi * (1.1 + 0.8 * k / 8) for k in (i, i + 1))
        q = lambda t: (X, y - 0.1 * s + 0.33 * s * math.sin(t), z + 0.33 * s * math.cos(t))
        g.tube(q(a), q(b), 0.034 * s, RUST if i in (0, 7) else IRON, seg=6)
    for d in (-1, 1):
        g.blob(X, y - 0.17 * s, z + d * 0.31 * s, 0.04, 0.085 * s, 0.06 * s, RUST, seg=6, rings=4)


def portale(x):
    r, col, P, g, rnd = nuovo('portale-portuali', x, 8151)
    for s in (-1, 1):
        for i in range(8):  # i conci, uno lungo e uno corto
            w = 0.34 if i % 2 else 0.24
            z = sorted((s * 0.6, s * (0.6 + w)))
            g.box(-0.04, 0.07 + rnd.uniform(0, 0.015), i * 0.288 + 0.005, (i + 1) * 0.288 - 0.005, *z, tinta(rnd, STONE if i % 3 else STONE_D, 0.08))
        ancora(g, s * 1.5, 1.45)
    for i in range(5):  # la piattabanda, con la chiave che sporge
        z = -0.85 + i * 0.34
        k = i == 2
        g.box(-0.04, 0.12 if k else 0.08, 2.3, 2.64 if k else 2.58, z + 0.005, z + 0.335, tinta(rnd, STONE, 0.08))
    g.box(-0.25, 0.3, -0.05, 0.035, -0.75, 0.75, STONE_D)
    # la lampada da barca, col braccio e la gabbia
    g.tube((0.05, 2.45, 0.62), (0.36, 2.52, 0.62), 0.018, IRON, seg=6)
    g.tube((0.36, 2.44, 0.62), (0.36, 2.52, 0.62), 0.075, SEA_D, r1=0.03, seg=9)
    for i in range(5):
        t = 2 * math.pi * i / 5
        a = (0.36 + 0.07 * math.cos(t), 2.44, 0.62 + 0.07 * math.sin(t))
        g.tube(a, (a[0], 2.27, a[2]), 0.006, IRON, seg=4)
    g.tube((0.36, 2.255, 0.62), (0.36, 2.275, 0.62), 0.075, IRON, seg=9)
    P.make('portale', r, col)
    L = fk.Part(8152)
    G(L).blob(0.36, 2.36, 0.62, 0.05, 0.075, 0.05, (1.0, 0.8, 0.48), seg=8, rings=6)
    L.make('luce_lampada', r, col)


ASSETS = {
    'scala-portuali': lambda: (scala_rampe(0), scala_piano(4, False), scala_piano(8, True), scala_terra(12)),
    'portellone-carico': lambda: (portellone(0, True), portellone(4, False)),
    'paranco': lambda: (paranco(0, 'testa'), paranco(4, 'fune'), paranco(8, 'gancio')),
    'portale-portuali': lambda: (portale(0),),
}


def foto(cartella, nome):
    s = bpy.context.scene
    for o in bpy.data.objects:
        if o.name.startswith('col_'):
            o.hide_render = True
    s.render.engine = 'BLENDER_WORKBENCH'
    sh = s.display.shading
    sh.light, sh.color_type, sh.show_cavity = 'STUDIO', 'VERTEX', True
    s.view_settings.view_transform = 'Standard'
    s.render.resolution_x, s.render.resolution_y = 1500, 620
    bpy.context.view_layer.update()
    pts = [o.matrix_world @ Vector(c) for o in bpy.data.objects if o.type == 'MESH' and not o.name.startswith('col_') for c in o.bound_box]
    lo, hi = (Vector(f(p[i] for p in pts) for i in range(3)) for f in (min, max))
    mid = (lo + hi) / 2
    cam = bpy.data.objects.new('foto', bpy.data.cameras.new('foto'))
    s.collection.objects.link(cam)
    s.camera, cam.data.type = cam, 'ORTHO'
    cam.data.ortho_scale = max((hi - lo).x * 1.15, (hi - lo).y * 1.6, (hi - lo).z * 2.6)
    d = Vector((0.75, -1, 0.5) if nome != 'scala-portuali' else (-0.35, -1, 0.55)).normalized()
    cam.location = mid + d * 40
    cam.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler()
    s.render.filepath = os.path.join(cartella, f'{nome}.png')
    bpy.ops.render.render(write_still=True)


def main():
    argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    cart = None
    if '--foto' in argv:
        i = argv.index('--foto')
        cart = argv[i + 1]
        del argv[i:i + 2]
    import logging
    logging.disable(logging.INFO)
    for aid in argv or ASSETS:
        fk.new_file()
        ASSETS[aid]()
        fk.lay_out()
        fk.export_all(os.path.join(BASE, aid), aid)
        tri = sum(len(p.vertices) - 2 for o in bpy.data.objects if o.type == 'MESH' and not o.name.startswith('col_') for p in o.data.polygons)
        print('FATTO', aid, tri, 'triangoli')
        if cart:
            foto(cart, aid)


main()
