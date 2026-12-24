# La vecchia moto col sidecar a destra (+z): sta nei cortili delle villette e, se si è in cinque, è la moto della fuga del
# colpo in banca (docs/colpo-banca.md). Coordinate del gioco: x avanti, y su, z a destra; origine a terra. Nessun marchio.
# Pezzi che si muovono (client/src/vehicles/sidecar.ts): ruota-ant, ruota-post, ruota-sc (girano attorno a z), sterzo (forcella,
# faro, manubrio e parafango; gira attorno all'asse della forcella). Colore colore_moto. Punti sella, sidecar, manubrio, carico
# (il fondo della barchetta, dove si posano i borsoni). Si lancia: moto.run(cartella blender/).
import math, builtins
from arsenale import gempty, tagged
from strutture import loft
from arredo import tube, line, n_, TAU
from bottino import ball
from sputnik import gbox, gcol
fk = builtins.fk

TYRE, TYRE_L = (0.085, 0.085, 0.09), (0.15, 0.15, 0.155)
CHROME, STEEL, IRON = (0.72, 0.73, 0.75), (0.47, 0.48, 0.5), (0.15, 0.15, 0.17)
ALU, ALU_D = (0.58, 0.58, 0.58), (0.38, 0.38, 0.4)
PAINT, CREAM = (0.25, 0.32, 0.22), (0.86, 0.82, 0.68)
LEATHER, LEATHER_L = (0.2, 0.12, 0.08), (0.33, 0.2, 0.12)
BLACK, GLASS, RED = (0.06, 0.06, 0.065), (0.96, 0.93, 0.74), (0.72, 0.1, 0.08)
R, FX, RX = 0.33, 0.78, -0.72          # raggio delle ruote, mozzo davanti e dietro
SZ, SX, SR = 0.75, -0.3, 0.3           # il sidecar: centro in z, la sua ruota in x e il raggio
WZ = SZ + 0.4
HEAD = (0.47, 0.98)                    # la testa di sterzo (x, y): la forcella va da lì al mozzo


def liscia(ob, gradi=38):
    ob.data.polygons.foreach_set('use_smooth', [True] * len(ob.data.polygons))
    ob.data.set_sharp_from_angle(angle=math.radians(gradi))


def giro(P, x, y, z, prof, c, n=20):
    """solido di rotazione attorno a z: prof = [(raggio, z)…]"""
    loft(P, [[(x + r * math.cos(TAU * i / n), y + r * math.sin(TAU * i / n), z + dz) for i in range(n)] for r, dz in prof], c, caps=False, **n_)


def ruota(P, x, r, z, w):
    giro(P, x, r, z, [(r - .085, -w * .7), (r - .05, -w), (r - .015, -w * .85), (r, -w * .4), (r, w * .4), (r - .015, w * .85), (r - .05, w), (r - .085, w * .7)], TYRE)
    for i in range(22):                                    # i tasselli, sfalsati
        a, s = TAU * i / 22, 1 if i % 2 else -1
        cx, cy = x + (r + .001) * math.cos(a), r + (r + .001) * math.sin(a)
        gbox(P, cx - .007, cx + .007, cy - .022, cy + .022, z + s * w * .42 - .016, z + s * w * .42 + .016, TYRE_L, rot=(0, 0, a), **n_)
    giro(P, x, r, z, [(r - .082, -w * .72), (r - .1, -w * .6), (r - .112, -w * .2), (r - .112, w * .2), (r - .1, w * .6), (r - .082, w * .72), (r - .09, 0), (r - .082, -w * .72)], CHROME)
    giro(P, x, r, z, [(.0, -.062), (.03, -.062), (.035, -.045), (.085, -.04), (.09, 0), (.085, .04), (.035, .045), (.03, .062), (.0, .062)], ALU, 14)
    for i in range(20):                                    # i raggi, incrociati
        a, s = TAU * i / 20, 1 if i % 2 else -1
        b = a + .42 * (1 if i % 4 < 2 else -1)
        tube(P, (x + .08 * math.cos(b), r + .08 * math.sin(b), z + s * .034), (x + (r - .108) * math.cos(a), r + (r - .108) * math.sin(a), z), .0042, CHROME, 3, **n_)


def parafango(P, x, y, z, r, w, a0, a1, c, n=14):
    """lamiera bombata che segue la ruota, dagli angoli a0 ad a1 (0 = avanti), col bordo arrotolato"""
    sez = [(-w, -.045), (-w * .9, -.008), (-w * .5, .016), (0, .024), (w * .5, .016), (w * .9, -.008), (w, -.045), (w - .008, -.045), (w * .84, -.014), (0, .014), (-w * .84, -.014), (-w + .008, -.045)]
    loft(P, [[(x + (r + dr) * math.cos(a), y + (r + dr) * math.sin(a), z + dz) for dz, dr in sez] for a in (a0 + (a1 - a0) * i / n for i in range(n + 1))], c, **n_)
    for s in (-1, 1):
        line(P, [(x + (r - .045) * math.cos(a), y + (r - .045) * math.sin(a), z + s * (w - .003)) for a in (a0 + (a1 - a0) * i / n for i in range(n + 1))], .006, c, 5, **n_)


def ovale(x, y, z, ry, rz, n=16, e=.8, giu=1.0):
    """sezione quasi ovale (e < 1: più squadrata); giu stringe la metà di sotto"""
    out = []
    for i in range(n):
        a = TAU * i / n
        s, c = math.sin(a), math.cos(a)
        out.append((x, y + ry * math.copysign(abs(s) ** e, s), z + rz * math.copysign(abs(c) ** e, c) * (giu if s < -.3 else 1)))
    return out


def moto():
    r, col = fk.root('moto-sidecar', 0.0)
    P, O = fk.Part(2080), fk.Part(2081)
    # ------------------------------------------------ telaio a doppia culla
    for s in (-1, 1):
        z = s * .12
        line(P, [(.43, .86, s * .03), (.36, .5, z), (.28, .22, z), (-.22, .2, z), (-.42, .34, z), (RX, R, s * .1)], .017, IRON, 7, **n_)
        line(P, [(.42, .92, s * .03), (.1, .8, s * .07), (-.22, .72, z), (-.5, .62, s * .13), (RX, R, s * .1)], .015, IRON, 7, **n_)
        tube(P, (-.22, .72, z), (-.42, .34, z), .013, IRON, 6, **n_)
        tube(P, (RX, R + .02, s * .125), (-.6, .66, s * .14), .026, STEEL, 9, **n_)       # l'ammortizzatore
        for k in range(6):
            t = .22 + k * .1
            tube(P, (RX + .12 * t, R + .02 + .32 * t, s * (.125 + .015 * t)), (RX + .12 * (t + .045), R + .02 + .32 * (t + .045), s * (.125 + .015 * (t + .045))), .037, CHROME, 9, **n_)
        tube(P, (-.05, .24, s * .13), (-.05, .24, s * .27), .014, STEEL, 6, **n_)          # le pedane
        tube(P, (-.05, .24, s * .18), (-.05, .24, s * .29), .023, BLACK, 8, **n_)
    # ------------------------------------------------ motore: due cilindri contrapposti, il cambio, il cardano
    loft(P, [ovale(-.2, .4, 0, .1, .1), ovale(-.17, .4, 0, .15, .13), ovale(.0, .4, 0, .16, .14), ovale(.05, .4, 0, .19, .155), ovale(.25, .4, 0, .19, .155), ovale(.31, .4, 0, .15, .12), ovale(.33, .4, 0, .09, .07)], ALU, **n_)
    loft(P, [ovale(.325, .43, 0, .1, .075, e=1), ovale(.345, .43, 0, .09, .065, e=1)], ALU_D, **n_)
    for s in (-1, 1):
        x = .16 - s * .025
        tube(P, (x, .43, s * .12), (x, .43, s * .34), .062, ALU_D, 12, **n_)
        for k in range(7):                                  # le alette
            z = s * (.165 + k * .023)
            loft(P, [[(x + .1 * math.copysign(abs(math.cos(a)) ** .7, math.cos(a)), .43 + .092 * math.copysign(abs(math.sin(a)) ** .7, math.sin(a)), z + d) for a in (TAU * i / 14 for i in range(14))] for d in (-.004, .004)], ALU, **n_)
        loft(P, [[(x + q * .085 * math.cos(a), .43 + q * .08 * math.sin(a), s * z) for a in (TAU * i / 12 for i in range(12))] for q, z in ((1, .325), (1.05, .345), (.95, .378), (.5, .392))], CHROME, **n_)
        tube(P, (x - .1, .5, s * .2), (x - .19, .52, s * .13), .024, ALU_D, 8, **n_)       # carburatore
        ball(P, x - .125, .5, s * .185, .032, .05, .032, ALU)
        line(P, [(x + .055, .38, s * .3), (x + .12, .3, s * .31), (x + .08, .2, s * .27), (x - .05, .17, s * .22), (-.3, .19, s * .2)], .021, CHROME, 8, **n_)
        rr = lambda x0, y0, q: [(x0, y0 + q * math.sin(TAU * i / 10), s * .2 + q * math.cos(TAU * i / 10)) for i in range(10)]
        loft(P, [rr(-.3, .19, .021), rr(-.38, .2, .042), rr(-.82, .25, .042), rr(-.9, .26, .024), rr(-.98, .27, .024)], CHROME, **n_)
    tube(P, (-.2, .37, .085), (RX + .06, R, .085), .02, STEEL, 8, **n_)                    # l'albero del cardano
    giro(P, RX, R, .09, [(0, -.02), (.075, -.02), (.085, .01), (.05, .045), (0, .05)], ALU, 14)
    line(P, [(-.12, .5, -.13), (-.06, .56, -.17), (-.02, .62, -.2)], .008, STEEL, 5, **n_)  # la leva di messa in moto
    gbox(P, -.05, .01, .61, .63, -.24, -.18, BLACK, **n_)
    gbox(P, -.36, -.2, .44, .62, .02, .13, BLACK, **n_)                                    # batteria e filtro
    tube(P, (-.3, .5, -.12), (-.3, .5, -.02), .07, ALU_D, 12, **n_)
    # ------------------------------------------------ serbatoio a goccia, coi tamponi per le ginocchia
    loft(O, [ovale(.44, .9, 0, .035, .04), ovale(.41, .905, 0, .085, .1, giu=.8), ovale(.3, .905, 0, .115, .15, giu=.75), ovale(.15, .89, 0, .115, .155, giu=.7), ovale(-.02, .86, 0, .09, .12, giu=.7), ovale(-.13, .83, 0, .05, .07), ovale(-.16, .82, 0, .02, .03)], PAINT, **n_)
    for s in (-1, 1):
        loft(P, [[(.1 + q * .13 * math.cos(a), .88 + q * .05 * math.sin(a), s * z) for a in (TAU * i / 12 for i in range(12))] for q, z in ((1, .12), (1, .157), (.8, .167))], BLACK, **n_)
        line(P, [(.4, .945, s * .092), (.3, .965, s * .134), (.15, .945, s * .142), (-.02, .9, s * .11)], .0045, CREAM, 4, **n_)
    tube(P, (.22, 1.0, 0), (.22, 1.035, 0), .035, CHROME, 12, **n_)
    # ------------------------------------------------ le due selle a molla
    for x, y, q in ((-.24, .83, 1.0), (-.63, .84, .86)):
        loft(P, [ovale(x + dx * q, y + dy, 0, ry, rz * q, e=.75) for dx, dy, ry, rz in ((.2, .0, .012, .025), (.17, .002, .026, .055), (.06, .0, .032, .085), (-.06, .008, .038, .145), (-.14, .016, .036, .15), (-.18, .02, .015, .11))], LEATHER, **n_)
        for s in (-1, 1):
            for k in range(5):
                giro_y = y - .035 - k * .02
                tube(P, (x - .1, giro_y, s * .08 * q), (x - .1, giro_y - .009, s * .08 * q), .03, CHROME, 9, **n_)
            tube(P, (x - .1, y - .02, s * .08 * q), (x - .1, y - .15, s * .08 * q), .009, STEEL, 5, **n_)
        tube(P, (x - .1, y - .14, -.1 * q), (x - .1, y - .14, .1 * q), .012, IRON, 6, **n_)
        tube(P, (x + .12, y - .02, 0), (x + .1, y - .13, 0), .012, IRON, 6, **n_)
    line(P, [(-.4, .86, -.12), (-.42, .95, -.1), (-.42, .95, .1), (-.4, .86, .12)], .011, CHROME, 6, **n_)  # la maniglia
    # ------------------------------------------------ parafango dietro, targa e fanale, borsa degli attrezzi
    parafango(O, RX, R, 0, R + .06, .085, .55, math.pi * 1.08, PAINT)
    for s in (-1, 1):
        tube(P, (RX, R, s * .105), (RX - .3, R + .24, s * .09), .008, STEEL, 5, **n_)
    gbox(P, -1.105, -1.095, .47, .57, -.09, .09, CREAM, rot=(0, 0, .12), **n_)
    gbox(P, -1.12, -1.07, .59, .605, -.035, .035, IRON, **n_)
    tube(P, (-1.05, .625, 0), (-1.1, .62, 0), .036, CHROME, 12, **n_)
    loft(P, [ovale(-.86, .5, -.17, .09, .055), ovale(-.84, .5, -.17, .11, .07), ovale(-.6, .5, -.17, .11, .07), ovale(-.58, .5, -.17, .09, .055)], LEATHER_L, **n_)
    for x in (-.79, -.65):
        gbox(P, x - .013, x + .013, .39, .615, -.248, -.1, LEATHER, **n_)
    # ------------------------------------------------ il telaietto del sidecar
    for a, b in (((.3, .24, .12), (.34, .27, SZ + .1)), ((-.4, .32, .12), (-.44, .27, SZ + .1)), ((.34, .56, .1), (.3, .32, SZ - .2)), ((-.32, .66, .12), (-.4, .32, SZ - .2))):
        tube(P, a, b, .018, IRON, 7, **n_)
    for z in (SZ - .2, SZ + .22):
        line(P, [(.72, .33, z), (.5, .25, z), (-.6, .25, z), (-.8, .33, z)], .017, IRON, 7, **n_)
    tube(P, (SX, SR, SZ + .1), (SX, SR, WZ + .07), .022, STEEL, 8, **n_)
    # ------------------------------------------------ la barchetta: scafo, coperta davanti e dietro, l'abitacolo aperto
    staz = [(-.98, .035, .5, .6), (-.93, .15, .4, .655), (-.8, .235, .335, .7), (-.55, .285, .3, .725), (-.2, .3, .295, .73), (.1, .295, .3, .725), (.4, .25, .325, .7), (.68, .16, .38, .655), (.86, .075, .45, .61), (.93, .02, .52, .58)]
    def scafo(st, q=1.0, su=0.0, n=14):
        x, w, yb, yt = st
        return [(x, yt - (yt - yb - su) * math.sin(math.pi * i / n) ** .62, SZ - q * w * math.copysign(abs(math.cos(math.pi * i / n)) ** .62, math.cos(math.pi * i / n))) for i in range(n + 1)]
    def coperta(st, k, n=10):
        x, w, yb, yt = st
        su = [(x, yt + k * math.sin(math.pi * i / n) ** .8, SZ - w * math.cos(math.pi * i / n)) for i in range(n + 1)]
        return su + [(x, p[1] - .012, p[2]) for p in reversed(su)]
    def taglio(x):
        for a, b in zip(staz, staz[1:]):
            if a[0] <= x <= b[0]:
                t = (x - a[0]) / (b[0] - a[0])
                return tuple(p + (q - p) * t for p, q in zip(a, b))
    # lo scafo pieno di fuori e il dentro scuro: due pelli chiuse da un bordo
    fuori = [scafo(s) for s in staz]
    dentro = [scafo(s, .95 if s[1] > .1 else .8, .012) for s in staz]
    loft(O, [f + d[::-1] for f, d in zip(fuori, dentro)], PAINT, **n_)
    A, B = -.62, .26                                        # l'abitacolo va da A a B
    loft(O, [coperta(s, .1 * min(1, s[1] / .2)) for s in [taglio(B), *[s for s in staz if s[0] > B]]], PAINT, **n_)
    loft(O, [coperta(s, .07 * min(1, s[1] / .2)) for s in [*[s for s in staz if s[0] < A], taglio(A)]], PAINT, **n_)
    bordo = [taglio(x) for x in (A, -.5, -.35, -.2, 0, .13, B)]
    for s in (-1, 1):                                       # il bordo imbottito attorno
        line(P, [(b[0], b[3] + .008, SZ + s * (b[1] - .008)) for b in bordo], .018, LEATHER, 7, **n_)
    for x, k in ((A, .07), (B, .1)):
        t = taglio(x)
        line(P, [(x, t[3] + .008 + k * math.sin(math.pi * i / 10) ** .8, SZ - (t[1] - .008) * math.cos(math.pi * i / 10)) for i in range(11)], .018, LEATHER, 7, **n_)
    pelle = [taglio(x) for x in (A, -.45, -.2, .1, B + .25)]     # la fodera di dentro
    loft(P, [scafo(s, .93, .02) + scafo(s, .9, .03)[::-1] for s in pelle], LEATHER, **n_)
    gbox(P, -.6, .6, .335, .35, SZ - .2, SZ + .2, IRON, **n_)                               # il fondo
    loft(P, [ovale(-.61, .62, SZ, .19, .2, e=.6), ovale(-.585, .62, SZ, .21, .22, e=.6), ovale(-.53, .61, SZ, .2, .21, e=.6), ovale(-.515, .61, SZ, .17, .18, e=.6)], LEATHER, **n_)  # lo schienale
    for z in (-.1, 0, .1):
        tube(P, (-.512, .46, SZ + z), (-.512, .77, SZ + z), .007, LEATHER_L, 4, **n_)
    for s in (-1, 1):                                       # il filetto chiaro lungo la fiancata
        line(P, [(x, y - .055, SZ + s * (w + .004)) for x, w, yb, y in staz[2:-2]], .0055, CREAM, 4, **n_)
    line(P, [(.62, .765, SZ - .06), (.62, .8, SZ - .06), (.62, .8, SZ + .06), (.62, .765, SZ + .06)], .009, CHROME, 6, **n_)  # la maniglia sul muso
    line(P, [(.7, .34, SZ - .17), (.98, .4, SZ - .13), (.98, .4, SZ + .13), (.7, .34, SZ + .17)], .016, CHROME, 8, **n_)       # il paraurti
    # la ruota di scorta coricata in coda, legata con le cinghie
    loft(P, [[(-.79 + (.2 + q * math.cos(b)) * math.cos(a), .815 + q * math.sin(b), SZ + (.2 + q * math.cos(b)) * math.sin(a)) for b in (TAU * j / 8 for j in range(8)) for q in (.045,)] for a in (TAU * i / 18 for i in range(19))], TYRE, caps=False, **n_)
    tube(P, (-.79, .775, SZ), (-.79, .83, SZ), .165, CHROME, 16, **n_)
    tube(P, (-.79, .83, SZ), (-.79, .85, SZ), .06, ALU_D, 12, **n_)
    for s in (-1, 1):
        gbox(P, -.99, -.59, .855, .864, SZ + s * .1 - .012, SZ + s * .1 + .012, LEATHER_L, **n_)
    parafango(O, SX, SR, WZ, SR + .055, .08, .2, math.pi * .95, PAINT)
    for x in (-.2, .2):
        tube(P, (SX + x, SR + .3, WZ - .06), (SX + x, .5, SZ + .28), .012, IRON, 6, **n_)
    tube(P, (SX + .21, SR + .33, WZ), (SX + .25, SR + .335, WZ), .03, CHROME, 10, **n_)
    liscia(P.make('moto', r, col))
    liscia(O.make('colore_moto', r, col))
    # ------------------------------------------------ vetri e luci
    V = fk.Part(2082)
    n = 8
    riga = lambda y, w, x, k: [(x - k * (2 * i / n - 1) ** 2, y - .05 * abs(2 * i / n - 1) ** 3, SZ + w * (2 * i / n - 1)) for i in range(n + 1)]
    su = lambda d: riga(1.05, .19, .17 + d, .05) + riga(.83, .235, .29 + d, .06)[::-1]
    loft(V, [su(0), su(.007)], (0.6, 0.68, 0.68), **n_)
    liscia(V.make('vetro_parabrezza', r, col))
    L = fk.Part(2083)
    tube(L, (-1.1, .62, 0), (-1.108, .62, 0), .03, RED, 12, **n_)
    tube(L, (SX + .25, SR + .335, WZ), (SX + .256, SR + .335, WZ), .025, GLASS, 10, **n_)
    L.make('luce_posizione', r, col)
    # ------------------------------------------------ lo sterzo: forcella a molle, faro, manubrio, parafango
    F = fk.Part(2084)
    dx, dy = HEAD[0] - FX, HEAD[1] - R
    f = lambda t, z: (FX + dx * t, R + dy * t, z)
    for s in (-1, 1):
        z = s * .092
        tube(F, f(-.03, z), f(.5, z), .026, IRON, 10, **n_)
        tube(F, f(.45, z), f(1.02, z), .019, CHROME, 10, **n_)
        for k in range(6):
            tube(F, f(.5 + k * .03, z), f(.514 + k * .03, z), .029, BLACK, 9, **n_)
    for t in (.8, 1.0):
        gbox(F, f(t, 0)[0] - .035, f(t, 0)[0] + .035, f(t, 0)[1] - .012, f(t, 0)[1] + .012, -.12, .12, ALU_D, rot=(0, 0, .45), **n_)
    tube(F, f(.76, 0), f(1.07, 0), .03, IRON, 10, **n_)
    tube(F, (FX, R, -.12), (FX, R, .12), .014, CHROME, 8, **n_)
    for s in (-1, 1):                                       # il manubrio all'indietro, manopole, leve, specchio
        line(F, [(.45, 1.03, 0), (.46, 1.09, s * .1), (.42, 1.115, s * .24), (.3, 1.09, s * .4)], .013, CHROME, 8, **n_)
        tube(F, (.33, 1.096, s * .36), (.225, 1.072, s * .46), .02, BLACK, 9, **n_)
        line(F, [(.38, 1.115, s * .33), (.39, 1.1, s * .37), (.29, 1.075, s * .49)], .006, CHROME, 5, **n_)
        line(F, [(.38, 1.12, s * .32), (.42, .98, s * .16), f(.75, s * .05)], .005, BLACK, 4, **n_)
    line(F, [(.38, 1.12, -.3), (.4, 1.24, -.37)], .006, CHROME, 5, **n_)
    tube(F, (.4, 1.25, -.38), (.415, 1.252, -.38), .055, IRON, 12, **n_)
    tube(F, (.399, 1.25, -.38), (.396, 1.25, -.38), .048, (0.62, 0.7, 0.74), 12, **n_)
    rr = lambda x, q: [(x, .92 + q * math.sin(TAU * i / 16), q * math.cos(TAU * i / 16)) for i in range(16)]
    loft(F, [rr(.5, .03), rr(.53, .07), rr(.59, .096), rr(.66, .1)], IRON, **n_)             # il faro
    loft(F, [rr(.655, .106), rr(.68, .106), rr(.685, .092)], CHROME, **n_)
    tube(F, (.53, 1.0, 0), (.515, 1.025, 0), .045, CHROME, 12, **n_)                         # il tachimetro
    tube(F, (.515, 1.025, 0), (.514, 1.027, 0), .039, CREAM, 12, **n_)
    st = tagged(F, 'sterzo', (HEAD[0], HEAD[1], 0), r, col)
    liscia(st)
    perno = st.parent
    def sotto(part, name):
        ob = part.make(name, perno, col)
        ob.matrix_parent_inverse = perno.matrix_world.inverted()
        liscia(ob)
    K = fk.Part(2085)
    parafango(K, FX, R, 0, R + .055, .08, .02, math.pi * .93, PAINT)
    sotto(K, 'colore_moto_sterzo')
    K = fk.Part(2086)
    for a in (.25, math.pi * .85):
        for s in (-1, 1):
            tube(K, (FX, R, s * .1), (FX + (R + .04) * math.cos(a), R + (R + .04) * math.sin(a), s * .077), .007, STEEL, 5, **n_)
    sotto(K, 'staffe')
    K = fk.Part(2087)
    tube(K, (.683, .92, 0), (.692, .92, 0), .092, GLASS, 16, **n_)
    sotto(K, 'luce_faro')
    # ------------------------------------------------ le ruote
    for name, x, q, z, w in (('ruota-ant', FX, R, 0, .055), ('ruota-post', RX, R, 0, .06), ('ruota-sc', SX, SR, WZ, .052)):
        W = fk.Part(2090)
        ruota(W, x, q, z, w)
        liscia(tagged(W, name, (x, q, z), r, col))
    gempty('punto_sella', (-0.25, 0.86, 0.0), r, col)
    gempty('punto_sidecar', (-0.25, 0.75, SZ), r, col)
    gempty('punto_manubrio', (0.3, 1.09, 0.0), r, col)
    gempty('punto_carico', (-0.12, 0.36, SZ), r, col)
    gcol('col_moto', -1.1, 1.1, 0.0, 1.0, -0.22, 0.22, r, col)
    gcol('col_sidecar', -0.98, 0.93, 0.0, 0.86, 0.22, SZ + 0.49, r, col)
    return [r]


ASSETS = {'moto-sidecar': moto}


def run(base, only=None):
    import vk
    return vk.run_assets(ASSETS, base, only)
