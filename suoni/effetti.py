# Tutti gli effetti sonori, uno per funzione. @suono(nome, quante varianti, quanto forte): il volume è quello che si
# sentirà nel gioco (RMS del punto più forte), così si regola qui e basta. genera.py li mette in fila in un file solo.
from kit import *

SUONI = []


def suono(name, n=1, vol=0.1, room=None):
    def deco(fn):
        SUONI.append((name, n, vol, room, fn))
        return fn
    return deco


def thump(f, sec=0.18, tau=0.045, drop=0.55):
    """il tonfo: una massa che affonda, la nota scende"""
    t = T(sec)
    ph = np.cumsum(f * (drop + (1 - drop) * np.exp(-t / 0.02))) / SR
    # le armoniche: così il tonfo si sente anche dalle casse di un portatile
    y = np.sin(TAU * ph) + .45 * np.sin(TAU * 2 * ph) + .22 * np.sin(TAU * 3 * ph)
    return .62 * y * dec(sec, tau, 0.001)


def rub(sec, a, b, *env):
    """uno sfregamento: stoffa, carta, legno che scorre"""
    w = np.abs(lp(white(sec), 35)) * 12
    return bp(pink(sec), a, b) * pts(sec, *env) * (0.5 + 0.5 * np.minimum(w, 2))


def knock(f=280, sec=0.2, hard=0.5):
    """legno pieno: pochi modi, smorzati in fretta"""
    m = [(f, .035, 1), (f * 1.62, .026, .7), (f * 2.45, .018, .5), (f * 3.7, .011, .35 * hard), (f * 5.3, .007, .3 * hard)]
    return mix(sec, (0, modal(sec, m, spread=.05), 1), (0, click(.003, 1200), .5 * hard))


def metal(f, tau, n=9, sec=0.6, tilt=.5):
    return modal(sec, plate(f, n, tau, tilt, .8)) / 2.5


# ---- passi: suola di gomma, piano. Tacco e poi punta, due appoggi morbidi: niente schiocchi né acuti (Phil, 22
# dicembre: quelli di prima erano secchi e troppo forti)
def sole(f, sec, soft):
    """un appoggio: la massa che affonda piano e l'aria schiacciata sotto la suola"""
    return .55 * thump(f, sec, .024, .7) * np.minimum(1, T(sec) / .006) + 1.5 * lp(pink(sec) * dec(sec, .022, .007), soft)


@suono('passo-dentro', 8, .017, ('stanza', .07))
def _():
    g = u(.07, .1)
    y = mix(.3, (0, sole(u(88, 112), .16, 620), 1), (g, sole(u(105, 135), .12, 900), .5),
            (g * .6, rub(.12, 250, 1100, (0, 0), (.04, 1), (.12, 0)), .75))
    return lp(y, 1500)


@suono('passo-fuori', 8, .014)
def _():
    g = u(.07, .1)
    grass = rub(.17, 500, 2200, (0, 0), (.05, 1), (.17, 0))
    y = mix(.32, (0, sole(u(70, 90), .16, 480), 1), (g, sole(u(85, 105), .12, 700), .45), (.02, grass, .85))
    return lp(y, 2400)


@suono('atterra', 3, .11, ('stanza', .1))
def _():
    s = .5
    return mix(s, (0, thump(70, .3, .06), 1), (.018, thump(92, .25, .04), .6), (0, lp(white(.09) * dec(.09, .02), 1800), .8),
               (.03, rub(.3, 400, 3500, (0, .8), (.3, 0)), .5), (.02, grains(.25, 90, 2800, 2, .002, [1, .4, .1]), .3))


@suono('scricchiolio', 5, .05, ('stanza', .25))
def _():
    s, f = u(.35, .6), u(34, 58)
    y = stick(s, f, f * u(1.2, 1.9), .7, ((330, 7), (610, 9), (1150, 10), (2100, 9)))
    return y * pts(s, (0, 0), (.06, .9), (s * .5, .55), (s * .8, .8), (s, 0))


# ---- serrature, porte, mobili
@suono('scatto', 6, .035)
def _():
    f = u(2300, 3600)
    return mix(.12, (0, modal(.1, bar(f, .012, 4, .5)), .5), (0, click(.002, 2500), .9), (u(.018, .03), modal(.08, bar(f * .7, .008, 3)), .3),
               (0, knock(900, .05, .4), .2))


@suono('porta', 4, .12, ('stanza', .3))
def _():
    s, f = u(1.0, 1.35), u(46, 70)
    c = stick(s - .25, f, f * u(1.3, 1.8), .5, ((480, 9), (960, 12), (1750, 13), (2900, 10)))
    c = c * pts(s - .25, (0, 0), (.1, .5), (.45, .9), (s - .25, 0))
    return mix(s + .1, (0, metal(1500, .02, 8, .15), .7), (.05, metal(980, .03, 7, .2), .8), (.055, thump(125, .2, .035), .8),
               (.06, knock(230, .2), .6), (.17, c, .42), (.15, rub(s - .2, 150, 900, (0, 0), (.3, .5), (s - .2, 0)), .5))


@suono('sfondata', 2, .3, ('scale', .4))
def _():
    crack = grains(.35, 160, 1500, 2, .004, [1, .6, .2, .05])
    return mix(1.2, (0, thump(62, .5, .1), 1.3), (0, knock(150, .4, 1), 1), (0, lp(white(.12) * dec(.12, .03), 3500), 1.1),
               (.012, crack, 1), (.03, metal(700, .12, 12, .6), .35), (.2, knock(190, .3), .5), (.33, metal(1900, .1, 6, .4), .2),
               (.42, grains(.5, 26, 1100, 4, .006, [1, .6, .1]), .6))


@suono('cassetto', 4, .065, ('stanza', .2))
def _():
    s = u(.5, .65)
    sl = rub(s, 220, 2300, (0, 0), (.05, .7), (s * .7, 1), (s - .06, .3), (s, 0))
    rattle = grains(s, 24, 3400, 7, .006, [.2, .6, 1, .7])
    return mix(s + .3, (0, knock(420, .1), .35), (.02, sl, 1), (.05, rattle, .28), (s - .05, knock(210, .22), .9),
               (s - .04, metal(2300, .03, 6, .2), .2))


@suono('segreto', 2, .08, ('stanza', .3))
def _():
    return mix(1.1, (0, modal(.2, bar(1900, .03, 4)), .6), (0, click(.002, 2500), .7), (.12, knock(170, .3), 1),
               (.16, stick(.55, 38, 52, .5, ((260, 7), (540, 9), (1200, 9))) * pts(.55, (0, 0), (.1, .7), (.55, 0)), .6),
               (.66, thump(95, .2, .04), .7))


# ---- roba presa, posata, borse
@suono('presa', 5, .045)
def _():
    s = u(.24, .34)
    return mix(s, (0, rub(s, 900, 7500, (0, 0), (.03, 1), (.1, .35), (.16, .8), (s, 0)), 1.1), (0, lp(rub(s, 200, 900, (0, .8), (s, 0)), 700), .5),
               (.03, grains(.2, 50, 5200, 4, .0016, [1, .3, .7, .1]), .3))


@suono('posata', 5, .05, ('stanza', .2))
def _():
    f = u(230, 420)
    return mix(.45, (0, knock(f, .2), .9), (0, thump(110, .15, .03), .5), (.055, knock(f * 1.1, .15), .3),
               (.09, rub(.2, 700, 4500, (0, .4), (.2, 0)), .4))


@suono('caduta', 4, .1, ('stanza', .18))
def _():
    return mix(.7, (0, thump(58, .4, .085), 1.1), (0, lp(white(.12) * dec(.12, .03), 900), 1), (.05, thump(80, .25, .05), .5),
               (.09, rub(.4, 200, 2400, (0, .9), (.12, .3), (.4, 0)), .7), (.12, knock(200, .2), .22))


@suono('muro', 3, .22, ('stanza', .3))
def _():
    return mix(.7, (0, thump(74, .3, .06), 1.2), (0, lp(white(.08) * dec(.08, .018), 1600), 1.1), (.004, knock(140, .25), .6),
               (.07, grains(.4, 60, 2200, 2, .003, [1, .4, .1]), .3), (.1, thump(60, .3, .05), .4))


@suono('borsa', 3, .045)
def _():
    s = u(.38, .5)
    t = T(s)
    r = np.cumsum(pts(s, (0, 45), (s * .6, 160), (s, 190))) / SR
    teeth = np.where(np.diff(np.floor(r), prepend=0) > 0, 1.0, 0) * R.uniform(.5, 1, len(t))
    z = sum(sg.lfilter(*sg.iirpeak(f, q, fs=SR), teeth) for f, q in ((2600, 5), (4300, 6), (6900, 6)))
    return mix(s + .15, (0, norm(z, .6) * pts(s, (0, .3), (s * .8, 1), (s, .2)), .9), (0, rub(s, 600, 4000, (0, .7), (s, .2)), .5),
               (s, modal(.08, bar(3300, .012, 3)), .3))


@suono('mappa', 3, .04)
def _():
    s = u(.45, .6)
    return mix(s, (0, grains(s, 150, 3600, 1.7, .003, [.3, 1, .4, .9, .5, .2]), 1), (0, rub(s, 1500, 9000, (0, .3), (.1, 1), (.25, .3), (.35, .9), (s, 0)), .7),
               (.12, lp(white(.05) * dec(.05, .015), 1300), .4))


@suono('cassa', 2, .075, ('stanza', .18))
def _():
    c = [(.3 + u(0, .22), modal(.3, bar(u(2700, 4200), .05, 4)), u(.12, .3)) for _ in range(7)]
    bell = modal(.9, [(2093, .3, 1), (2101, .32, .6), (4400, .12, .4), (5650, .08, .3)])
    return mix(1.1, (0, metal(1300, .02, 6, .1), .4), (.03, bell, .35), (.08, rub(.2, 250, 2600, (0, .3), (.15, 1), (.2, 0)), .9),
               (.27, knock(180, .2), .9), (.27, thump(90, .15, .03), .6), *c)


@suono('nastro', 3, .07)
def _():
    s = u(.4, .55)
    j = stick(s, 190, 330, .9, ((1500, 3), (2900, 3), (5200, 3)))
    return mix(s + .1, (0, j * pts(s, (0, .3), (.1, 1), (s - .05, .8), (s, 0)), .8), (0, hp(white(s), 2500) * pts(s, (0, .1), (.1, .5), (s, .3)), .5),
               (s, click(.004, 1800), 1))


@suono('coccio', 5, .06, ('stanza', .2))
def _():
    return mix(.4, *[(u(0, .2), modal(.2, plate(u(2600, 4600), 6, .022, .3)), u(.1, .3)) for _ in range(5)],
               (0, grains(.25, 120, 5200, 5, .0018, [1, .5, .7, .1]), .7))


@suono('vetro', 3, .2, ('stanza', .3))
def _():
    s = 1.3
    fall = [(.06 + R.exponential(.2), modal(.35, plate(u(2300, 6200), 5, u(.02, .06), .3)), u(.05, .22)) for _ in range(34)]
    return mix(s, (0, white(.05) * dec(.05, .009), 1.2), (0, thump(150, .15, .03), .5), (0, modal(.5, plate(1150, 22, .06, .25)), .2),
               (.012, hp(white(.5) * dec(.5, .09), 3000), .5), (.03, grains(.9, 130, 5600, 5, .003, [1, .7, .35, .15, .05]), .6), *fall)


@suono('acqua', 2, .16, ('stanza', .15))
def _():
    s = 1.6
    t = T(s)
    w = sweep_lp(pink(s), 5200, 500, .9) * pts(s, (0, 0), (.02, 1), (.25, .6), (.8, .25), (s, 0))
    b = []
    for _ in range(38):
        f, d = u(420, 1500), u(.02, .06)
        tt = T(d * 4)
        b.append((u(.05, 1.35), np.sin(TAU * (f * tt + f * u(2, 6) * tt * tt)) * np.exp(-tt / d) * np.minimum(1, tt / .003), u(.05, .22)))
    return mix(s, (0, w, 1.4), (0, thump(90, .2, .04), .5), *b)


@suono('barricata', 2, .28, ('scale', .4))
def _():
    k = [(u(0, .9) ** 1.3, knock(u(130, 330), .3, .9), u(.4, 1)) for _ in range(13)]
    return mix(1.7, (0, thump(60, .4, .09), 1.1), (0, grains(.4, 140, 1300, 2, .004, [1, .5, .2]), .9), *k,
               (.1, grains(1.3, 70, 1900, 2, .003, [1, .8, .4, .1]), .4), (.25, metal(850, .1, 9, .5), .2))


@suono('telefono', 2, .15, ('stanza', .28))
def _():
    b = modal(.9, [(1480, .22, 1), (1492, .2, .7), (3650, .09, .5), (5100, .06, .3)])
    k = [(u(.05, .5), knock(u(700, 1300), .12, 1), u(.15, .4)) for _ in range(8)]
    return mix(1.1, (0, knock(480, .2, 1), 1.2), (0, white(.03) * dec(.03, .006), .8), (.004, b, .35), (.24, b, .12), *k,
               (.03, grains(.5, 70, 3000, 3, .003, [1, .5, .1]), .5))


@suono('catena', 2, .14, ('cortile', .2))
def _():
    k = [(.16 + R.exponential(.16), modal(.2, plate(u(1500, 3100), 6, u(.015, .035), .4)), u(.1, .35)) for _ in range(30)]
    return mix(1.4, (0, modal(.3, bar(1250, .05, 4)), .6), (0, click(.003, 2000), 1.2), (.02, thump(140, .1, .02), .4), *k,
               (.75, stick(.55, 60, 85, .5, ((700, 10), (1500, 12), (2600, 12))) * pts(.55, (0, 0), (.2, .7), (.55, 0)), .35))


@suono('manette', 2, .1, ('stanza', .2))
def _():
    def cr(at):
        return [(at + i * u(.016, .022), modal(.06, bar(2700 + i * 40, .007, 3)), .35 + i * .03) for i in range(9)] + \
               [(at + .2, modal(.25, plate(1700, 7, .04)), .3), (at + .2, click(.002, 2500), .8)]
    return mix(1.2, *cr(.02), *cr(.55), (.3, grains(.25, 30, 3300, 8, .008), .4))


@suono('torcia', 3, .035)
def _():
    return mix(.12, (0, click(.0025, 2200), 1), (0, knock(1150, .05, .6), .5), (.028, click(.002, 3200), .55), (.028, knock(1500, .04), .3))


@suono('tasto', 3, .022)
def _():
    return mix(.1, (0, knock(720, .06, .5), .8), (0, click(.002, 1800), .5), (.035, knock(980, .04), .3))


# ---- animali
def woof(f, big):
    s = u(.16, .22)
    v = voice(s, [(0, f * .8), (.035, f * 1.35), (s, f * .7)], [(0, 'u'), (.04, 'a'), (s, 'o')], .5, .75, .82 / big, .9,
              amp=pts(s, (0, 0), (.012, 1), (.07, .8), (s, 0)))
    return mix(s + .03, (0, v, 1), (0, bp(white(s), 350, 2300) * dec(s, .045, .008), .8))


@suono('abbaio', 6, .26, ('cortile', .14))
def _():
    f, big = u(150, 330), u(.9, 1.25)
    t, p = 0, []
    for _ in range(int(R.integers(2, 5))):
        p.append((t, woof(f * u(.93, 1.08), big), u(.7, 1)))
        t += u(.26, .42)
    return mix(t + .1, *p)


@suono('ringhio', 3, .13)
def _():
    s = u(1.1, 1.4)
    v = voice(s, [(0, 58), (.4, 74), (s, 62)], [(0, 'o'), (.5, 'E'), (s, 'o')], .7, .9, .72, .6, amp=pts(s, (0, 0), (.2, .8), (.7, 1), (s, 0)))
    return v * (.7 + .3 * np.sin(TAU * 23 * T(s))) + .15 * bp(white(s), 900, 3500) * pts(s, (0, 0), (.6, .6), (s, 0))


@suono('guaito', 3, .17, ('cortile', .12))
def _():
    f = u(620, 860)
    a = voice(.22, [(0, f), (.06, f * 1.7), (.22, f * 1.05)], [(0, 'i'), (.22, 'E')], .12, .15, 1.3, .8)
    b = voice(.3, [(0, f * 1.4), (.3, f * .7)], [(0, 'E'), (.3, 'u')], .15, .1, 1.3, .5, vib=(11, .03))
    return mix(.75, (0, a, 1), (.27, b, .6), (.5, b, .3))


@suono('miagolio', 4, .06, ('cortile', .12))
def _():
    s, f = u(.6, .85), u(430, 560)
    return voice(s, [(0, f), (s * .35, f * 1.45), (s, f * .85)], [(0, 'i'), (s * .2, 'E'), (s * .5, 'a'), (s, 'u')], .1, .06, 1.45, .45,
                 vib=(6, .012), amp=pts(s, (0, 0), (.08, .6), (s * .45, 1), (s, 0)))


@suono('fusa', 1, .035)
def _():
    n = n_(2.6)
    t = np.arange(n) / SR
    ph = np.cumsum(25 + 1.5 * np.sin(TAU * t / 2.6 * 2)) / SR
    pul = np.exp(-((ph % 1) * 9))
    y = bp(R.standard_normal(n) * pul, 60, 900, 1) * (.35 + .65 * np.sin(np.pi * ((t / 1.3) % 1)) ** .7)
    return fade(y, .05, .05)


@suono('tubare', 3, .035)
def _():
    f = u(230, 280)
    def c(s, a, b):
        return voice(s, [(0, a), (s * .4, b), (s, a)], [(0, 'u'), (s, 'u')], .12, .25, .8, .1, vib=(19, .05))
    return mix(1.5, (0, c(.28, f, f * 1.15), .7), (.36, c(.55, f * 1.1, f * 1.3), 1), (1.0, c(.35, f, f * 1.05), .6))


@suono('ali', 3, .08)
def _():
    p = [(i * u(.052, .066), bp(white(.07), 250, 2600) * dec(.07, .017, .008), u(.5, 1) * (1 - i / 16)) for i in range(12)]
    return mix(.95, *p, (0, grains(.7, 30, 3000, 2, .004), .3))


# ---- gente
@suono('russa', 3, .07, ('stanza', .2))
def _():
    s = 1.15
    t = T(s)
    fl = np.exp(-((np.cumsum(pts(s, (0, 26), (.6, 38), (s, 30))) / SR) % 1) * 5)
    inh = bp(pink(s) * fl, 110, 1300) * pts(s, (0, 0), (.3, .7), (.9, 1), (s, 0))
    ex = bp(pink(.9), 300, 2600) * pts(.9, (0, 0), (.06, 1), (.3, .4), (.9, 0))
    return mix(2.5, (0, norm(inh, .9), 1), (1.45, norm(ex, .35), 1))


@suono('sforzo', 5, .09)
def _():
    s, f = u(.28, .42), u(105, 145)
    return mix(s + .3, (0, voice(s, [(0, f), (.08, f * 1.25), (s, f * .85)], [(0, 'I'), (s, 'o')], .3, .35, .98, .8), 1),
               (s, bp(pink(.25), 500, 3000) * pts(.25, (0, .7), (.25, 0)), .35))


@suono('ahi', 6, .2, ('stanza', .2))
def _():
    s, f = u(.45, .75), u(170, 300)
    return voice(s, [(0, f), (.07, f * 1.8), (s * .5, f * 1.55), (s, f)], [(0, 'a'), (s * .4, 'a'), (s, u(0, 1) > .5 and 'i' or 'o')], .2, .3,
                 u(.95, 1.12), 1, amp=pts(s, (0, 0), (.02, 1), (s * .6, .8), (s, 0)))


@suono('ehi', 6, .17, ('cortile', .25))
def _():
    f = u(130, 235)
    a = voice(.16, [(0, f * 1.2), (.16, f * 1.5)], [(0, 'E'), (.16, 'e')], .15, .15, u(.96, 1.1), .95)
    b = voice(.42, [(0, f * 1.6), (.12, f * 1.75), (.42, f * 1.1)], [(0, 'e'), (.2, 'i'), (.42, 'i')], .15, .2, 1.0, .95)
    return mix(.75, (0, a, .8), (.17, b, 1))


@suono('eh', 4, .06)
def _():
    f = u(115, 190)
    return voice(.34, [(0, f), (.12, f * .97), (.34, f * 1.5)], [(0, 'm'), (.09, 'E'), (.34, 'e')], .15, .1, 1, .4)


@suono('visto', 3, .13)
def _():
    # l'attacco d'archi di quando ti scoprono, corto, sopra un colpo di tamburo
    s = 1.0
    t = T(s)
    y = np.zeros(len(t))
    for f in (220, 233.1, 311.1, 329.6, 466.2):
        for d in (-.004, .003):
            ph = np.cumsum(f * (1 + d) * (1 + .009 * np.sin(TAU * u(5, 7) * t + u(0, 6))) * (1 - .04 * np.exp(-t / .03))) / SR
            y += (2 * ((ph + u(0, 1)) % 1) - 1)
    y = lp(res(res(y, 520, 3, .5), 1900, 3, .6), 5200) * pts(s, (0, 0), (.02, 1), (.12, .55), (.4, .4), (s, 0))
    return space(mix(s, (0, norm(y, .6), 1), (0, thump(68, .5, .1), .9), (0, lp(white(.05) * dec(.05, .012), 3000), .5)), .9, .28, .3)


@suono('neonato', 4, .13, ('stanza', .22))
def _():
    f = u(400, 480)
    p, t = [], 0
    for i in range(3):
        s = u(.4, .8)
        p.append((t, voice(s, [(0, f), (.1, f * 1.3), (s * .7, f * 1.22), (s, f * .85)], [(0, 'E'), (.12, 'a'), (s, 'E')], .1, .3, 1.55, .85,
                           vib=(7, .02)), u(.8, 1)))
        t += s
        p.append((t, bp(pink(.18), 900, 4000) * pts(.18, (0, 0), (.1, .3), (.18, 0)), .5))
        t += .22
    return mix(t, *p)


@suono('strillo', 3, .2, ('cortile', .25))
def _():
    s, f = u(1.0, 1.3), u(560, 700)
    return voice(s, [(0, f), (.18, f * 1.75), (s * .6, f * 1.6), (s, f * .8)], [(0, 'e'), (.2, 'a'), (s, 'a')], .12, .18, 1.38, 1, vib=(8, .035),
                 amp=pts(s, (0, 0), (.04, 1), (s * .7, .85), (s, 0)))


@suono('bambini', 5, .05, ('cortile', .3))
def _():
    p = []
    for _ in range(int(R.integers(3, 6))):
        s, f = u(.18, .45), u(330, 620)
        v = [(0, 'aeio'[int(R.integers(4))]), (s, 'aeio'[int(R.integers(4))])]
        p.append((u(0, 1.1), voice(s, [(0, f), (s * .4, f * u(1.2, 1.6)), (s, f * u(.8, 1.3))], v, .15, .05, 1.35, .7), u(.3, 1)))
    return mix(1.7, *p)


@suono('canto', 3, .075, ('cortile', .3))
def _():
    # l'ubriaco: una doina stonata, le vocali che scivolano e un singhiozzo
    mel = [(196, .55), (220, .3), (233, .5), (220, .35), (196, .3), (175, .45), (196, .9)]
    k, t, f, v = u(.68, .82), 0, [], []
    for i, (h, d) in enumerate(mel):
        h *= k * u(.955, 1.045)
        f += [(t + .07, h), (t + d * .9, h * u(.96, 1.01))]
        v += [(t + .05, 'aoeuaoa'[i])]
        t += d
    y = voice(t, f, v, .18, .14, .97, .6, vib=(5.2, .022), amp=pts(t, (0, 0), (.1, .8), (t * .5, 1), (t - .4, .9), (t, 0)))
    h = voice(.12, [(0, 210), (.12, 330)], [(0, 'I'), (.12, 'i')], .2, .2, 1, .9)
    return mix(t + .5, (0, y, 1), (t + .2, h, .6))


@suono('fiato', 4, .03)
def _():
    y, t = [], 0
    for i in range(3):
        a, b = u(.26, .34), u(.32, .42)
        y += [(t, bp(pink(a), 900, 4200) * pts(a, (0, 0), (a * .7, .6), (a, 0)), .8), (t + a + .04, bp(pink(b), 350, 2300) * pts(b, (0, 0), (.06, 1), (b, 0)), 1)]
        t += a + b + .14
    return mix(t, *y)


@suono('cuore', 2, .045)
def _():
    return mix(.7, (0, lp(thump(62, .3, .06), 420), 1), (.21, lp(thump(76, .25, .045), 480), .7))


@suono('carne', 4, .16)
def _():
    sq = grains(.16, 130, 1100, 2, .004, [1, .5, .2])
    return mix(.4, (0, thump(88, .15, .03), 1), (0, lp(white(.06) * dec(.06, .013), 1300), 1.2), (.02, sq, .7), (.02, rub(.18, 300, 1900, (0, .8), (.18, 0)), .6))


# ---- milizia, fabbrica, strada
@suono('fischietto', 3, .09, ('cortile', .3))
def _():
    p, t = [], 0
    for d in (u(.14, .2), u(.14, .2), u(.55, .75)):
        tt = T(d)
        w = np.abs(((tt * 39) % 1) - .5) * 2
        f = 2850 * (1 + .045 * w) * pts(d, (0, .93), (.03, 1), (d, .985))
        ph = np.cumsum(f) / SR
        a = (.55 + .45 * w) * pts(d, (0, 0), (.015, 1), (d - .03, 1), (d, 0))
        p.append((t, (np.sin(TAU * ph) + .25 * np.sin(TAU * ph * 2) + .6 * bp(white(d), 2300, 4200)) * a, .8))
        t += d + .08
    return mix(t, *p)


@suono('sirena', 1, .11, ('cortile', .35))
def _():
    # la sirena elettronica della Zhiguli della milizia, dalla tromba di latta sul tetto
    s = 3.0
    t = T(s)
    f = 560 + 470 * (.5 - .5 * np.cos(TAU * t / 1.5)) ** .8
    ph = np.cumsum(f) / SR
    y = sat(np.sin(TAU * ph) + .4 * np.sin(TAU * 2 * ph + .4), 2.4)
    y = res(bp(y, 480, 3300), 1250, 3, .8) + .03 * white(s)
    return y * pts(s, (0, 0), (.05, 1), (s - .25, 1), (s, 0))


@suono('fabbrica', 1, .1)
def _():
    # la sirena a mano di Navi: il rotore che prende giri, due note a una terza, e il lago che rimanda
    s = 7.5
    t = T(s)
    k = pts(s, (0, .12), (1.7, .92), (2.6, 1), (3.7, .97), (4.4, .72), (5.6, 1), (6.3, .98), (s, .35))
    y = np.zeros(len(t))
    for f, a in ((318, 1), (381, .8)):
        ph = np.cumsum(f * k * (1 + .004 * np.sin(TAU * 7 * t))) / SR
        y += a * sum(np.sin(TAU * h * ph) / h ** 1.1 for h in range(1, 8))
    y = lp(y + .4 * bp(pink(s), 200, 1500), 2100) * pts(s, (0, 0), (1.2, .8), (5.9, 1), (s, 0))
    return space(norm(y, .7), 2.2, .7, .5, 1800, .09)


@suono('ricetrasmittente', 5, .05)
def _():
    # la radio dell'agente: scatto, una voce che non si capisce, scatto
    s = u(.9, 1.5)
    k = int(s / .14)
    f = [(i * .14, 118 * u(.85, 1.25)) for i in range(k + 1)]
    v = [(i * .14, 'aeiouEI'[int(R.integers(7))]) for i in range(k + 1)]
    env = np.interp(T(s), np.arange(2 * k + 1) * .07, [u(.6, 1) if i % 2 else u(.05, .4) for i in range(2 * k + 1)])
    y = sat(bp(voice(s, f, v, .2, .1, 1, .7, amp=env), 520, 2500, 3), 5) + .07 * bp(white(s), 500, 3000)
    sq = bp(white(.09), 700, 3200) * dec(.09, .05)
    return mix(s + .35, (0, click(.003, 1200), 1), (.03, sq, .7), (.1, y, .8), (s + .12, sq, .9), (s + .21, click(.003, 1200), .7))


@suono('clacson', 3, .15, ('cortile', .2))
def _():
    # le due trombette sfiatate di una berlina vecchia
    def h(s):
        t = T(s)
        y = 0
        for f, a in ((392, 1), (494, .85)):
            ph = np.cumsum(f * u(.99, 1.01) * pts(s, (0, .94), (.03, 1), (s, .995))) / SR
            y = y + a * np.where((ph % 1) < .28, 1.0, -.38)
        y = res(res(bp(y, 330, 4300), 1150, 4, .9), 2500, 4, .7)
        return y * (1 + .1 * lp(white(s), 60)) * pts(s, (0, 0), (.012, 1), (s - .02, 1), (s, 0))
    a = u(.12, .17)
    return mix(a + .5, (0, h(a), 1), (a + .07, h(u(.28, .4)), 1))


@suono('portiera', 4, .15, ('cortile', .12))
def _():
    return mix(.6, (0, modal(.08, bar(1700, .012, 3)), .3), (.045, thump(66, .3, .06), 1.2), (.045, lp(white(.07) * dec(.07, .014), 1500), 1),
               (.047, metal(260, .05, 14, .35, .7), .4), (.06, modal(.1, bar(1250, .018, 4)), .4), (.09, grains(.2, 35, 3200, 6, .005, [1, .3, 0]), .3))


@suono('manovella', 4, .03)
def _():
    s = .3
    return mix(s, (0, stick(.26, 70, 85, .5, ((500, 6), (1300, 7), (2700, 7))) * pts(.26, (0, 0), (.1, .7), (.26, 0)), .5),
               (.02, knock(520, .08), .4), (.05, rub(.24, 400, 2600, (0, 0), (.1, .8), (.24, 0)), .6))


@suono('marcia', 4, .06)
def _():
    return mix(.28, (0, knock(330, .1), .6), (.055, modal(.15, plate(700, 8, .02)), .5), (.055, thump(120, .1, .02), .7), (.055, click(.003, 1500), .8))


@suono('grattata', 3, .13)
def _():
    s = u(.38, .5)
    t = T(s)
    ph = np.cumsum(pts(s, (0, 210), (s, 150))) / SR
    ex = np.where(np.diff(np.floor(ph), prepend=0) > 0, 1.0, 0) * R.uniform(.2, 1, len(t))
    y = sum(sg.lfilter(*sg.iirpeak(f, 9, fs=SR), ex) for f in (640, 1130, 1870, 2950, 4300))
    return mix(s + .12, (0, norm(sat(y * 9, 1.5), .8) * pts(s, (0, 0), (.03, 1), (s - .05, .8), (s, 0)), 1), (s - .02, thump(90, .1, .025), .8))


@suono('sospensione', 3, .1)
def _():
    return mix(.4, (0, thump(70, .22, .045), 1.1), (0, knock(170, .15), .5), (.012, metal(420, .03, 10, .25), .3), (.05, grains(.2, 40, 1700, 4, .006, [1, .4]), .35))


@suono('lamiera', 4, .2, ('cortile', .15))
def _():
    return mix(1.0, (0, thump(85, .2, .05), .8), (0, metal(230, .14, 22, .9, .45), .6), (0, white(.03) * dec(.03, .006), .7),
               (.05, metal(410, .09, 14, .6), .35), (.13, metal(330, .06, 12, .5), .25), (.1, grains(.6, 40, 1800, 5, .008, [1, .5, .2]), .4))


@suono('schianto', 4, .4, ('cortile', .2))
def _():
    fold = [(.01 + i * u(.02, .035), metal(u(280, 900), .035, 9, .25, .4), u(.3, .7) * (1 - i / 16)) for i in range(12)]
    gl = [(.1 + R.exponential(.22), modal(.2, plate(u(2700, 5400), 5, .03, .3)), u(.05, .15)) for _ in range(20)]
    return mix(1.7, (0, thump(48, .5, .1), 1.5), (0, sweep_lp(white(.35), 7000, 500, .3) * dec(.35, .08), 1.1), *fold,
               (.02, metal(170, .2, 20, 1.1, .5), .5), *gl, (.12, grains(1.1, 60, 4300, 4, .003, [1, .6, .3, .1]), .4),
               (.95, modal(.6, plate(900, 7, .12)), .1))


# ---- armi
def shell(sec, body, crack, low, tail):
    """uno sparo a strati, saturato come un registratore spinto troppo"""
    y = mix(sec, (0, hp(white(.02) * dec(.02, .0025, .00005), 1800), crack), (0, sweep_lp(white(.3), 11000, 500, .12) * dec(.3, body, .0002), 1.5),
            (0, thump(low, .4, body * 2.2, .35), 1.5), (.004, sweep_lp(pink(sec - .05), 2600, 170, tail * 2) * dec(sec - .05, tail, .002), .8),
            (.001, bp(white(.4), 650, 3400) * dec(.4, body * 1.5, .0005), 2.2), (.012, bp(pink(.5), 400, 2200) * dec(.5, tail * .7, .004), 1.1))
    return sat(y, 2.6)


@suono('sparo', 4, .62)
def _():
    return shell(.9, .035, 2.2, 118 * u(.95, 1.05), .13)


@suono('doppietta', 3, .9)
def _():
    y = shell(1.5, .07, 2.6, 74, .26)
    return mix(1.5, (0, y, 1), (.05, grains(.25, 60, 3200, 3, .003, [1, .4]), .25))


@suono('piombini', 3, .055)
def _():
    return mix(.2, (0, bp(white(.07), 500, 3200) * dec(.07, .014), 1), (0, knock(620, .06), .6), (.028, click(.002, 2600), .6), (.03, modal(.1, [(310, .03, .4)]), .4))


@suono('colpo-muro', 4, .14)
def _():
    return mix(.6, (0, white(.03) * dec(.03, .005), 1.2), (0, knock(460, .1, 1), .7), (.02, grains(.5, 90, 2100, 2, .003, [1, .5, .3, .1]), .7),
               (0, lp(pink(.25) * dec(.25, .06), 1200), .5))


@suono('colpo-ferro', 4, .13)
def _():
    s = .8
    t = T(s)
    f0 = u(2300, 3400)
    ph = np.cumsum(f0 * np.exp(-t * u(.7, 1.5))) / SR
    ric = np.sin(TAU * ph + 2 * np.sin(TAU * ph * .51)) * pts(s, (0, 0), (.03, .7), (.3, .4), (s, 0)) * (.7 + .3 * np.sin(TAU * 34 * t))
    return mix(s, (0, metal(900, .06, 12, .5, .3), .9), (0, click(.003, 2500), 1.4), (.01, ric, .16))


@suono('bossolo', 5, .03)
def _():
    f = u(2900, 3700)
    return mix(.5, (0, modal(.3, bar(f, .06, 4, .5)), .7), (u(.09, .13), modal(.2, bar(f * 1.01, .04, 4, .5)), .4), (u(.19, .24), modal(.2, bar(f * .99, .03, 4)), .2))


@suono('cartuccia', 3, .035)
def _():
    return mix(.3, (0, knock(610, .1, .4), .9), (.08, knock(660, .1, .3), .4), (0, modal(.1, bar(2300, .012, 3)), .15))


@suono('carrello', 2, .09)
def _():
    return mix(.4, (0, metal(1300, .015, 7, .1), .7), (.01, rub(.1, 1200, 6000, (0, .7), (.1, 0)), .7), (.15, metal(950, .022, 8, .15), 1), (.15, click(.003, 1800), 1.4), (.15, thump(150, .1, .02), .5))


@suono('cani', 2, .08)
def _():
    k = lambda f: mix(.1, (0, modal(.1, bar(f, .014, 4)), .6), (0, click(.003, 1700), 1.1), (0, knock(380, .08), .4))
    return mix(.4, (0, k(1350), .9), (.15, k(1220), 1))


# ---- il colpo in banca
@suono('silenziato', 3, .16)
def silenziato():
    """la 9 mm col silenziatore: uno sbuffo corto, e il carrello che scorre"""
    s = .32
    y = mix(s, (0, bp(white(s), 260, 1500) * dec(s, .022), 1.7), (0, hp(white(s), 2500) * dec(s, .006), .5),
            (0, np.sin(TAU * np.cumsum(120 + 150 * np.exp(-T(s) / .01)) / SR) * dec(s, .03), .5))
    for t, g in ((u(.035, .042), .3), (u(.078, .09), .42)):
        y += mix(s, (t, modal(.12, plate(u(1500, 1900), 10, .014, .2)), g * .3), (t, click(.004, 2600), g))
    return y


@suono('scatto-foto', 2, .1)
def scatto_foto():
    """la macchina fotografica: specchio, tendina, e la pellicola che avanza"""
    y = mix(.85, (0, click(.006, 1800), 1), (.004, modal(.08, plate(900, 8, .012)), .2), (.07, click(.005, 2600), .8),
            (.074, modal(.08, plate(1300, 8, .01)), .16))
    for i in range(13):
        y += mix(.85, (.24 + i * .034 + u(-.003, .003), click(.003, 3200), .28), (.24 + i * .034, modal(.03, bar(u(1700, 2000), .006)), .07))
    return y


@suono('campana', 1, .3)
def campana():
    """la campana dell'allarme della banca: il martelletto elettrico sul bronzo"""
    y = np.zeros(n_(1.6))
    for i in range(26):
        t = i * .05
        y += mix(1.6, (t, modal(.5, [(1480, .16, 1), (2110, .12, .7), (3260, .07, .5), (4420, .04, .35), (742, .2, .35)]), .3 * u(.8, 1)),
                 (t, click(.003, 4000), .2))
    return y


@suono('trapano-gira', 3, .22)
def trapano_gira():
    """il trapano sull'acciaio del caveau: il motore sotto sforzo e il metallo che stride"""
    s = 1.25
    t = T(s)
    f = 132 * (1 + .03 * np.sin(TAU * u(2, 4) * t) + .02 * np.sin(TAU * 11 * t))
    ph = TAU * np.cumsum(f) / SR
    y = sum(np.sin(k * ph + k) / k ** .7 for k in range(1, 22))
    stride = bp(white(s), 1900, 4300) * (.6 + .4 * np.sin(ph / 2)) + .5 * np.sin(TAU * np.cumsum(u(2300, 2700) * (1 + .02 * np.sin(TAU * 7 * t))) / SR)
    return fade(sat(.2 * y, 1.6) * .6 + stride * .5, .06, .12)


@suono('a-vuoto', 2, .05)
def _():
    return mix(.12, (0, modal(.08, bar(1750, .009, 4)), .6), (0, click(.002, 2300), 1.1), (0, knock(520, .05), .3))


@suono('ricarica', 2, .1)
def _():
    sh = lambda: mix(.25, (0, rub(.12, 500, 3000, (0, .3), (.1, 1), (.12, 0)), .7), (.1, knock(540, .1), .9), (.11, modal(.1, bar(1500, .012, 3)), .3))
    return mix(1.85, (.06, modal(.15, bar(1050, .02, 4)), .6), (.06, click(.003, 1500), 1.2), (.1, thump(120, .12, .025), .5), (.85, sh(), .8), (1.12, sh(), .8),
               (1.5, metal(620, .03, 10, .25), 1), (1.5, thump(105, .15, .03), 1), (1.5, click(.004, 1300), 1.6))


@suono('esplosione', 2, 1.0)
def _():
    s = 3.2
    deb = [(.3 + R.exponential(.5), knock(u(160, 600), .2, .8), u(.05, .2)) for _ in range(26)]
    y = mix(s, (0, hp(white(.05) * dec(.05, .006, .0001), 1200), 2), (0, thump(44, 1.2, .32, .4), 2), (0, sweep_lp(white(1.4), 9000, 160, .7) * dec(1.4, .2), 1.7),
            (.02, sweep_lp(pink(s - .1), 1500, 90, 2) * dec(s - .1, .7), 1.6), (.35, grains(2.3, 80, 1800, 2, .004, [1, .7, .4, .15, .05]), .25), *deb)
    return sat(y, 2.2)


# ---- trappole
@suono('bip-mina', 1, .06)
def _():
    t = T(.09)
    y = np.sign(np.sin(TAU * 2050 * t)) * .5 + np.sin(TAU * 4100 * t) * .2
    return res(bp(y, 1300, 5200), 2050, 6, .8) * pts(.09, (0, 0), (.004, 1), (.075, 1), (.09, 0))


@suono('tagliola', 2, .3, ('stanza', .25))
def _():
    return mix(1.0, (0, metal(520, .09, 15, .8, .35), 1), (0, click(.004, 1500), 2), (0, thump(110, .2, .04), .9), (.013, metal(760, .07, 9, .5), .5),
               (.05, modal(.8, [(640, .2, .5), (655, .22, .4), (1730, .1, .3)]), .25), (.09, grains(.3, 40, 2500, 7, .008, [1, .3]), .3))


@suono('topi', 2, .17, ('stanza', .2))
def _():
    return mix(.5, (0, click(.003, 1800), 1.6), (0, knock(640, .12, 1), 1.1), (.004, modal(.35, [(1240, .06, .5), (2530, .04, .35), (3870, .03, .25)]), .35), (.055, knock(570, .1), .4))


@suono('campanello', 1, .17)
def _():
    """il campanello a pila dello zerbino: il martelletto batte in tondo su una campana ammaccata"""
    s, k = 1.2, 21
    hit = [(1870, .11, 1), (1893, .1, .8), (4130, .05, .5), (6680, .03, .25)]
    y = np.zeros(n_(s) * 2)
    for i in range(k * 2):
        x = modal(.4, hit, spread=.002) * u(.75, 1) + np.pad(click(.002, 2500), (0, n_(.4)))[:n_(.4)] * .5
        j = n_(i * s / k)
        m = min(len(x), len(y) - j)
        y[j:j + m] += x[:m]
    return bp(y[n_(s):], 900, 8000, 1)


@suono('pappagallo', 3, .2, ('stanza', .2))
def _():
    """uno che ha imparato a gridare «al ladro» da un ubriaco"""
    f = u(620, 720)
    def w(sec, a, b, v):
        return voice(sec, [(0, a), (sec * .35, b), (sec, a * .8)], v, .3, .9, 1.55, 1)
    return mix(1.3, (0, w(.2, f, f * 1.25, [(0, 'a'), (.2, 'E')]), .8), (.24, w(.3, f * 1.2, f * 1.7, [(0, 'a'), (.3, 'a')]), 1), (.56, w(.5, f * 1.5, f * 1.1, [(0, 'o'), (.5, 'u')]), 1),
               (.24, bp(white(.3), 2600, 6500) * dec(.3, .1), .25))


@suono('secchio', 2, .3, ('stanza', .3))
def _():
    return mix(1.5, (0, metal(310, .22, 14, 1.2, .4), 1), (0, click(.004, 1500), 1.8), (0, thump(120, .2, .04), .8), (.31, metal(360, .12, 11, .8, .5), .4), (.52, metal(340, .1, 11, .7, .5), .25),
               (.04, sweep_lp(pink(1.1), 5000, 600, .8) * pts(1.1, (0, 0), (.03, 1), (.4, .35), (1.1, 0)), .9))


@suono('colla', 3, .13, ('stanza', .12))
def _():
    s = .55
    b = [(u(.02, .4), np.sin(TAU * (f0 * T(.05) + f0 * 3 * T(.05) ** 2)) * dec(.05, .014), u(.2, .6)) for f0 in R.uniform(180, 620, 14)]
    return mix(s, (0, thump(85, .15, .03), .8), (.03, bp(pink(.4), 250, 1700) * pts(.4, (0, 0), (.05, 1), (.2, .3), (.3, .8), (.4, 0)), 1), *b)


@suono('biglie', 2, .19, ('stanza', .25))
def _():
    k = []
    for _ in range(16):
        t0, g, f = u(0, .35), u(.4, 1), u(2300, 4600)
        d = u(.09, .2)
        while d > .012 and t0 < 1.5:
            k.append((t0, modal(.09, [(f, .012, 1), (f * 1.9, .007, .5), (u(240, 420), .016, .8)]), g))
            t0, g, d = t0 + d, g * .68, d * .72
    return mix(1.9, (0, thump(75, .3, .07), .7), *k, (.3, rub(1.5, 300, 2600, (0, 0), (.2, 1), (1.5, 0)), .16))


@suono('scossa', 3, .2)
def _():
    s = .6
    t = T(s)
    hum = sat(np.sin(TAU * 100 * t) + .6 * np.sin(TAU * 200 * t + 1) + .5 * np.sin(TAU * 300 * t), 4)
    gate = (np.interp(t, np.linspace(0, s, 26), R.uniform(0, 1, 26)) > .38) * 1.0
    gate = lp(gate, 300)
    arc = hp(white(s) * (.4 + .6 * np.abs(np.sin(TAU * 100 * t)) ** 3), 1400)
    return mix(s + .1, (0, (bp(hum, 90, 2600) * .45 + arc * 1.2) * gate, 1), (0, click(.004, 1500), 1.8), (0, grains(s, 60, 4200, 2, .002, [1, .8, .3]), .7)) * pts(s + .1, (0, 1), (s - .1, .8), (s, 0), (s + .1, 0))


@suono('sbuffo', 2, .11)
def _():
    s = .75
    return mix(s, (0, sweep_lp(pink(s), 400, 2600, .25) * pts(s, (0, 0), (.05, 1), (.2, .5), (s, 0)), 1.3), (0, thump(75, .3, .07), .8))


# ---- macchine e impianti
@suono('argano', 1, .07)
def _():
    # anello: il motore elettrico col riduttore, 1.6 s senza cucitura
    n = n_(1.6)
    t = np.arange(n) / SR
    y = sum(a * np.sin(TAU * f * t + p + b * np.sin(TAU * 5 / 1.6 * t)) for f, a, p, b in
            ((50, .5, 0, .1), (100, .8, 1, .2), (200, .35, 2, .3), (300, .25, .5, .3), (587.5, .16, 1, .5), (1175, .07, 2, .6), (1762.5, .04, 0, .6)))
    x = ring_filter(R.standard_normal(n), lambda f: band(f, 250, 2200)) * (.6 + .4 * np.sin(TAU * 25 * t))
    return y + .55 * x


@suono('fine-corsa', 2, .14, ('scale', .3))
def _():
    return mix(.6, (0, thump(70, .3, .06), 1.2), (0, metal(310, .05, 12, .4), .6), (0, click(.004, 900), 1), (.09, metal(520, .04, 8, .3), .2))


@suono('ascensore-porta', 3, .13, ('scale', .4))
def _():
    s = .5
    k = [(i * .026 + u(0, .008), modal(.06, plate(1100, 6, .012)), u(.15, .35)) for i in range(16)]
    return mix(1.1, *k, (0, rub(s, 300, 2500, (0, 0), (.1, .7), (s, .4)), .7), (.46, metal(240, .12, 16, .6), 1), (.46, thump(82, .25, .05), 1), (.46, click(.004, 900), 1.2), (.56, metal(300, .06, 9, .3), .25))


@suono('campanello', 2, .06, ('scale', .35))
def _():
    f = 1046 * u(.99, 1.01)
    return mix(1.6, (0, modal(1.6, [(f, .5, 1), (f * 1.004, .55, .5), (f * 2.74, .22, .5), (f * 5.2, .1, .25), (f * 8.1, .05, .12)]), 1), (0, click(.002, 3000), .3))


@suono('saracinesca', 2, .15, ('cortile', .25))
def _():
    k = [(i * .052 + u(0, .012), metal(u(420, 640), .025, 8, .15), u(.4, .8)) for i in range(30)]
    return mix(2.1, *k, (0, rub(1.6, 300, 3000, (0, .3), (.8, .8), (1.6, .5)), .5), (1.62, thump(68, .3, .06), 1.3), (1.62, metal(230, .1, 14, .45), 1.1))


@suono('spruzzo', 2, .07)
def _():
    p = [(at, bp(white(d), 2200, 9500) * pts(d, (0, 0), (.03, 1), (d - .05, .9), (d, 0)), .8) for at, d in ((0, .4), (.5, .36), (.98, .45))]
    return mix(1.55, *p, *[(at, click(.003, 2000), .5) for at in (0, .4, .5, .86, .98, 1.43)])


@suono('accendino', 3, .05)
def _():
    w = lambda: grains(.07, 260, 4300, 2, .0012)
    return mix(1.6, (0, modal(.1, bar(2500, .02, 4)), .4), (.12, w(), 1.1), (.33, w(), 1.2), (.38, bp(pink(.4), 200, 1300) * pts(.4, (0, 0), (.03, 1), (.4, 0)), .5),
               (.62, modal(.1, bar(1900, .018, 4)), .5), (.85, bp(pink(.7), 1200, 5200) * pts(.7, (0, 0), (.4, .4), (.7, 0)), .5))


@suono('avvio-camera', 1, .045)
def _():
    # la videocamera a cassetta: il tasto, il nastro che si avvolge attorno alla testina, il bip
    s = 1.3
    t = T(s)
    f = pts(s, (0, 60), (.25, 60), (.7, 340), (s, 345))
    mot = np.sin(TAU * np.cumsum(f) / SR) + .4 * np.sin(TAU * np.cumsum(f * 2.02) / SR)
    b = res(np.sin(TAU * 1980 * T(.11)), 1980, 5, .3) * pts(.11, (0, 0), (.004, 1), (.1, 1), (.11, 0))
    return mix(s, (0, knock(520, .1), .9), (.16, knock(380, .12), .8), (.2, metal(1500, .015, 6, .1), .4), (0, mot * pts(s, (0, 0), (.25, .1), (.7, 1), (.95, .3), (s, 0)), .07),
               (.2, rub(1, 900, 5000, (0, 0), (.4, .4), (1, 0)), .4), (.98, b, .3))


@suono('consegna', 2, .09, ('stanza', .15))
def _():
    # la roba nel baule e un mazzo di lei contato col pollice
    fl = [(.22 + i * .023, bp(white(.016), 1500, 7000) * dec(.016, .004), u(.6, 1)) for i in range(15)]
    return mix(.85, (0, thump(85, .2, .04), .8), (0, knock(260, .15), .5), (.02, rub(.2, 700, 5000, (0, .8), (.2, 0)), .6), *fl, (.6, knock(480, .08), .35))


@suono('trofeo', 1, .11)
def _():
    # țambal e campanelle: re, la, re, fa diesis e la coda della stanza
    def tam(f, s=1.6):
        y = np.zeros(n_(s))
        for d in (-.0016, .0004, .002):
            y += modal(s, [(f * (1 + d) * h * (1 + .0004 * h * h), .75 / h ** .8, 1 / h ** 1.05) for h in range(1, 12)])
        return y / 4 + np.pad(knock(900, .04, .8), (0, n_(s) - n_(.04))) * .15
    y = mix(2.6, *[(i * .105, tam(f), g) for i, (f, g) in enumerate(((293.7, .8), (440, .8), (587.3, .9), (740, 1)))], (.42, tam(293.7, 2), .6), (.42, tam(1174.7, 2), .35),
            (.44, modal(1.8, [(2349, .5, .3), (3520, .35, .2), (4699, .25, .12)]), .25), (.41, thump(73, .4, .1), .5))
    return space(norm(y, .7), 1.4, .4, .35, 6000, .012)


@suono('ponte', 1, .2)
def _():
    # il ponte di Navi che parte: i fermi che saltano, i cavi che tirano, la struttura che geme
    s = 6.5
    t = T(s)
    g = stick(4.6, 19, 27, .8, ((130, 8), (245, 10), (410, 12), (890, 12))) * pts(4.6, (0, 0), (.6, .8), (2, .5), (3.2, .9), (4.6, 0))
    m = sum(a * np.sin(TAU * np.cumsum(f * pts(s, (0, .4), (1.8, 1), (s, 1))) / SR) for f, a in ((48, 1), (96, .8), (192, .3), (430, .12)))
    ca = [(1 + i * .31 + u(0, .08), metal(u(600, 900), .05, 8, .3), u(.08, .2)) for i in range(15)]
    y = mix(s, (0, thump(46, .7, .16), 1.6), (0, metal(150, .3, 20, 1.6), 1), (.28, metal(210, .2, 16, 1), .7), (.5, m * pts(s, (0, 0), (1.5, .8), (s - 2, .7), (s - .5, 0), (s, 0)), .35),
            (.9, g, .8), *ca, (.4, bp(pink(5.6), 80, 700) * pts(5.6, (0, 0), (1.5, .6), (5.6, 0)), .5))
    return space(y, 1.8, .5, .35, 2600, .06)


# ---- lontano, nella notte
@suono('treno', 2, .035)
def _():
    # un merci oltre i palazzi: il fischio e le giunture dei binari
    s = 9
    t = T(s)
    hn = sum(np.sin(TAU * np.cumsum(f * (1 + .003 * np.sin(TAU * 4 * t))) / SR + .6 * np.sin(TAU * f * 2 * t)) for f in (311, 370, 440))
    hn = hn * np.maximum(pts(s, (0, 0), (.5, 0), (.7, 1), (1.9, .9), (2.3, 0), (s, 0)), pts(s, (0, 0), (2.7, 0), (2.9, 1), (3.3, .8), (3.8, 0), (s, 0)))
    c, at = [], .3
    while at < s - .5:
        for d in (0, .11, .42, .53):
            c.append((min(s - .4, at + d), thump(95, .15, .03), u(.3, .55) * np.sin(np.pi * min(1, at / s))))
        at += 1.02
    y = mix(s, (0, hn, .28), *c, (0, bp(pink(s), 60, 500) * pts(s, (0, 0), (4, .8), (s, 0)), .7))
    return space(lp(y, 900), 2.6, .8, .7, 900, .12)


@suono('civetta', 2, .02)
def _():
    f = 660 * u(.95, 1.05)
    h = voice(.32, [(0, f * .96), (.1, f), (.32, f * .97)], [(0, 'u'), (.32, 'u')], .08, 0, 1.1, .05, vib=(9, .008))
    y = mix(2.6, (0, h, 1), (1.0, h, .5), (1.2, h, .5), (1.42, h, .9))
    return space(lp(y, 2300), 1.8, .6, .6, 2200, .07)


@suono('nave', 1, .05)
def _():
    s = 4.5
    t = T(s)
    y = sum(a * sum(np.sin(TAU * f * h * t + h) / h ** 1.3 for h in range(1, 9)) for f, a in ((92.5, 1), (116.5, .7)))
    y = lp(y + .3 * bp(pink(s), 100, 700), 750) * pts(s, (0, 0), (.35, 1), (3.6, .95), (s, 0)) * (1 + .07 * np.sin(TAU * 5.3 * t))
    return space(norm(y, .7), 3, .9, .6, 900, .15)


# ---- i letti: ambienti lunghi, stereo, senza cucitura
def letto_notte(sec=24):
    """grilli veri (ognuno col suo posto e il suo ritmo), le foglie dei tigli, la città lontana"""
    n = n_(sec)
    t = np.arange(n) / SR
    out = np.zeros((n, 2))
    for ch in range(2):
        out[:, ch] += .02 * norm(ring_filter(R.standard_normal(n), lambda f: band(f, 40, 160)), 1)
        w = ring_filter(R.standard_normal(n), lambda f: band(f, 350, 2600, 1))
        g = .5 + .3 * np.sin(TAU * 2 * t / sec + ch) + .2 * np.sin(TAU * 5 * t / sec + 2 * ch)
        out[:, ch] += .013 * norm(w, 1) * g
    for c in range(9):
        f, dist, pan = u(3900, 5100), u(.12, 1) ** 1.6, u(.05, .95)
        per = sec / round(sec / u(.42, .95))
        pulses = int(R.integers(3, 5))
        off, slow = u(0, per), int(R.integers(1, 4))
        chir = np.zeros(n_(.03 * pulses + .02))
        for p in range(pulses):
            i = n_(p * .03) if p else 0
            tt = T(.022)
            chir[i:i + len(tt)] += np.sin(TAU * f * tt * (1 - .4 * tt)) * np.sin(np.pi * tt / .022) ** 1.4 * (.55 + .15 * p)
        for k in range(round(sec / per)):
            at = k * per + off + u(-.012, .012)
            # ogni grillo ogni tanto tace
            if np.sin(TAU * slow * at / sec + c) < -.55:
                continue
            x = chir * dist * .1 * u(.8, 1)
            i = int((at % sec) * SR)
            out[:, 0] += ring_place(n, x, i) * np.cos(pan * np.pi / 2)
            out[:, 1] += ring_place(n, x, (i + int((pan - .5) * 26)) % n) * np.sin(pan * np.pi / 2)
    return out


def letto_giorno(sec=24):
    """passeri, un merlo, i tigli, il traffico del viale e un tram lontano"""
    n = n_(sec)
    t = np.arange(n) / SR
    out = np.zeros((n, 2))
    for ch in range(2):
        tr = ring_filter(R.standard_normal(n), lambda f: band(f, 60, 420, 1))
        out[:, ch] += .04 * norm(tr, 1) * (.65 + .35 * np.sin(TAU * 3 * t / sec + ch * .8))
        out[:, ch] += .01 * norm(ring_filter(R.standard_normal(n), lambda f: band(f, 500, 3600, 1)), 1) * (.6 + .4 * np.sin(TAU * 2 * t / sec + ch))
    def put(x, at, pan, g):
        i = int((at % sec) * SR)
        out[:, 0] += ring_place(n, x, i) * np.cos(pan * np.pi / 2) * g
        out[:, 1] += ring_place(n, x, i) * np.sin(pan * np.pi / 2) * g
    for b in range(6):
        pan, g, f0, at = u(.05, .95), u(.012, .05), u(3100, 4600), u(0, 3)
        while at < sec:
            for _ in range(int(R.integers(1, 5))):
                d = u(.04, .075)
                tt = T(d)
                x = np.sin(TAU * np.cumsum(f0 * pts(d, (0, 1.12), (d * .4, u(.8, .9)), (d, u(.95, 1.1)))) / SR) * np.sin(np.pi * tt / d) ** .8
                put(x, at, pan, g * u(.6, 1))
                at += u(.11, .24)
            at += u(.5, 4)
    for at in (5.5, 13, 20.5):
        f = [(0, u(1700, 2400))]
        s = 1.5
        for k in range(1, 9):
            f += [(k * s / 9, u(1500, 2900)), (k * s / 9 + .07, u(1500, 2900))]
        amp = np.abs(np.sin(np.pi * T(s) * 9 / s)) ** .6
        x = np.sin(TAU * np.cumsum(np.interp(T(s), [p[0] for p in f], [p[1] for p in f])) / SR) * amp
        put(lp(space(fade(x, .02, .1), .8, .25, .4), 4200), at, u(.2, .8), .035)
    return out


def letto_lago(sec=16):
    """l'acqua contro la riva e il molo"""
    n = n_(sec)
    t = np.arange(n) / SR
    out = np.zeros((n, 2))
    for ch in range(2):
        out[:, ch] += .1 * norm(ring_filter(R.standard_normal(n), lambda f: band(f, 180, 1300, 1)), 1) * (.45 + .3 * np.sin(TAU * 4 * t / sec + ch) + .25 * np.sin(TAU * 7 * t / sec + 2 * ch)) ** 2
    for _ in range(int(sec * 9)):
        f, d = u(300, 1100), u(.02, .06)
        tt = T(d * 4)
        x = np.sin(TAU * (f * tt + f * u(1, 5) * tt * tt)) * np.exp(-tt / d) * np.minimum(1, tt / .004) * u(.006, .03)
        i, p = int(u(0, sec) * SR), u(0, 1)
        out[:, 0] += ring_place(n, x, i) * np.sqrt(1 - p)
        out[:, 1] += ring_place(n, x, i) * np.sqrt(p)
    return out


LETTI = {'notte': letto_notte, 'giorno': letto_giorno, 'lago': letto_lago}
