"""Hora de la Botanica: la melodia di prima, suonata da una fanfara da nozze con batteria, trombe, tuba, fisarmonica e coro."""
from comune import *
seed(94)
P = {'intro': ('0 . 7 . 12 . 7 . 0 . 7 . 12 . 7 . 0 . 7 . 12 . 14 15 14 12 10 9 7 - . .', 'Dm Dm Dm A'),
 'a': ('7 - 12 - 10 9 7 6 7 - 9 7 6 3 2 0 2 - 3 6 7 9 10 9 7 - - 6 7 - . .', 'Dm Dm E Dm'),
 'a2': ('7 - 12 - 10 9 7 6 7 - 9 7 6 3 2 0 2 3 6 7 6 3 2 -1 0 - - - 0 - . .', 'Dm Dm E Dm'),
 'b': ('15 - - 14 12 - 10 12 14 - 12 10 7 - - - 10 - - 9 7 - 6 7 9 - 7 6 2 - - -', 'F C F E'),
 'b2': ('15 - - 14 12 - 10 12 14 - 12 10 7 - - - 9 - 7 6 3 - 2 -1 0 - - - - - . .', 'F C A Dm'),
 'c': ('0 3 7 12 7 3 0 3 2 6 9 14 9 6 2 6 3 7 10 15 14 12 10 9 7 9 6 7 3 6 2 3', 'Dm E F A'),
 'c2': ('0 3 7 12 7 3 0 3 2 6 9 14 9 6 2 6 12 10 9 7 6 3 2 -1 0 . 12 . 0 . . .', 'Dm E A Dm'),
 # nuovo: il ritornello che cantano tutti
 'd': ('12 - 12 14 15 - 14 12 10 - 10 12 14 - 12 10 12 - 14 15 17 - 15 14 11 - - - 14 - - -', 'Dm C Gm A'),
 'd2': ('12 - 12 14 15 - 17 15 14 - 14 12 10 - 12 14 11 - 14 12 11 - 7 11 12 - - - 12 - . .', 'Dm C A Dm')}
# (frase, chi, piglio, trasporto)
F = [('intro', 'tr', 'pieno', 0), ('a', 'fi', 'vuoto', 0), ('a2', 'fi', 'vuoto', 0), ('a', 'tr fi', 'pieno', 0), ('a2', 'tr fi', 'pieno', 0),
     ('b', 'cl', 'medio', 0), ('b2', 'cl', 'medio', 0), ('b', 'co vi', 'pieno', 0), ('b2', 'co vi', 'pieno', 0), ('c', 'fi', 'medio', 0), ('c2', 'fi', 'medio', 0), ('c', 'fi vi', 'pieno', 0), ('c2', 'fi vi', 'pieno', 0),
     ('d', 'co tr', 'pieno', 0), ('d2', 'co tr', 'pieno', 0), ('d', 'co tr vi', 'pieno', 0), ('d2', 'co tr vi', 'pieno', 0),
     ('a', 'cl', 'mani', 0), ('a2', 'cl', 'mani', 0), ('b', 'vi', 'mani', 0), ('b2', 'vi tr', 'rullo', 0),
     ('a', 'tr fi cl', 'pieno', 2), ('a2', 'tr fi cl', 'pieno', 2), ('c', 'fi vi cl', 'pieno', 2), ('c2', 'fi vi cl', 'pieno', 2),
     ('d', 'co tr vi', 'pieno', 2), ('d2', 'co tr vi', 'pieno', 2), ('d', 'co tr vi fi', 'pieno', 2), ('d2', 'co tr vi fi', 'pieno', 2)]
U = .104; BAR = 8 * U; PH = 32 * U
total = len(F) * PH + 3
S = {k: Track(total) for k in 'tr fi cl vi co acc fiati tuba tamb batt cassa gente'.split()}
KK = E.kit(); prev = None
for f, (name, who, how, tr) in enumerate(F):
    t0 = f * PH; ns = notes_of(P[name][0]); cs = P[name][1].split(); new = f == 0 or F[f - 1][2] != how or F[f - 1][3] != tr
    def line(up=0, v=1., late=0., orn=True, leg=.93):
        out = []
        for s, d, m in ns:
            a = t0 + s * U + late + hum(.003); L = d * U * leg; k = v * (1.1 if s % 4 == 0 else .92); m = 62 + m + tr + up
            if orn and d >= 2 and s % 8 == 0:
                out += [(a, .045, m, k), (a + .045, .045, m + (1 if (m - tr) % 12 in (9, 4, 1, 8) else 2), k)]; a += .09; L -= .09
            out.append((a, L, m, k))
        return out
    def third():
        """la seconda voce: una terza sotto, dentro la scala con la quarta alta"""
        sc = {(2 + x + tr) % 12 for x in (0, 2, 3, 6, 7, 9, 10)}
        return [(a, L, max(x for x in range(m - 5, m - 2) if x % 12 in sc or x == m - 5), k * .8) for a, L, m, k in line(late=.006, orn=False)]
    hi = 12 if name[0] in 'ac' else 0
    if 'tr' in who:
        trumpet(S['tr'], line(hi if name[0] != 'c' else 0, leg=.85), .13, .2); trumpet(S['tr'], [(a, L, m + hi, k) for a, L, m, k in third()], .09, -.3)
    if 'fi' in who: accordion(S['fi'], line(hi), .14)
    if 'cl' in who: clarinet(S['cl'], line(hi if how != 'mani' else 0, 1, .005))
    if 'vi' in who: fiddle(S['vi'], line(12, .9, .006), .18, .35); fiddle(S['vi'], line(0, .7, .012, False), .1, -.35)
    if 'co' in who: choir(S['co'], line(0, 1, .01, False), .24)
    for b, c in enumerate(cs):
        root, pcs, _ = chords(c)[0]; root = (root + tr) % 12; pcs = tuple((p + tr) % 12 for p in pcs); v = voicing(pcs, prev, 57, 76, 3); prev = v
        t = t0 + b * BAR; lo = near(root, 38); five = near((root + 7) % 12, 40); end = b == 3
        if how == 'mani':  # solo mani e un solista, col țambal
            for q in (0, 4): S['gente'].put(t + q * U, KK['clap'], .3, .3); S['gente'].put(t + q * U + .012, KK['clap'], .24, -.4)
            for i in range(8): tambal(S['tamb'], t + i * U, (v + [v[1] + 12])[(0, 2, 1, 3, 2, 3, 1, 2)[i]], .8 if i % 4 == 0 else .5, sec=.5)
            if name[0] == 'b':
                tuba(S['tuba'], t, lo, 3 * U, .8); S['cassa'].put(t, KK['kick'], .3)
            continue
        for q in (0, 4):
            tuba(S['tuba'], t + q * U + hum(), lo if q == 0 else five, 2.6 * U, 1)
            if how == 'pieno' and q == 4 and b % 2: tuba(S['tuba'], t + 6 * U, near((root + (7 if b == 1 else 0)) % 12, 43), 1.6 * U, .8)
            for m in v: accordion(S['acc'], [(t + (q + 2) * U, 1.3 * U, m, .8)], .05, -.2, True)
            for i, m in enumerate(v): S['tamb'].put(t + (q + 2) * U + i * .004, pluck(m + 12, .13, .8, .12, i), .1, -.5)
            if how == 'pieno' and name[0] in 'ad': brass(S['fiati'], t + (q + 2) * U, 1.2 * U, [m + 12 for m in v], .12)
        if how in ('pieno', 'medio'):
            for i in range(8): tambal(S['tamb'], t + i * U, v[(0, 1, 2, 1)[i % 4]] + 12, .5 if i % 4 else .75, sec=.4)
        fill = end and name.endswith('2')
        for q in (0, 4): S['cassa'].put(t + q * U, KK['kick'], .5)
        if how == 'rullo':
            for i in range(8): S['batt'].put(t + i * U, pick(KK['snare']), .1 + .012 * (b * 8 + i))
            continue
        if how == 'vuoto':
            for q in (2, 6): S['batt'].put(t + q * U, pick(KK['tamb']), .14, .3)
            continue
        for q in (2, 6):
            if not (fill and q == 6): S['batt'].put(t + q * U + hum(.002), pick(KK['snare']), .34 if how == 'pieno' else .2)
            S['batt'].put(t + q * U, pick(KK['open']), .1, .3)
        for q in (3, 7): S['batt'].put(t + q * U, pick(KK['ghost']), .12)
        for i in range(8): S['batt'].put(t + i * U, pick(KK['hat']), .08 if i % 2 == 0 else .05, .25)
        if fill:
            for i, k in ((4, 0), (5, 1), (6, 2), (7, 3)): S['batt'].put(t + i * U, KK['tom'][k], .32, i * .2 - 1)
        if b == 0 and new or b == 0 and name == 'd': S['batt'].put(t, KK['crash'], .2, -.3)
        if end and how == 'pieno' and name in ('a2', 'c2', 'd2'):
            shout(S['gente'], t + 6 * U, pick(['hop', 'hei']), .5, 5)
t = len(F) * PH  # la chiusa: due colpi, il secondo resta
for q, m0, L in ((0, 57, .18), (4 * U, 64, 1.3)):
    ch = [x for x in range(64, 82) if x % 12 in ((9, 1, 4) if q == 0 else (4, 7, 11))][:4]
    brass(S['fiati'], t + q, L, ch, .2); accordion(S['fi'], [(t + q, L, ch[0], 1)], .14); choir(S['co'], [(t + q, L, 76 if q else 73, 1)], .2)
    tuba(S['tuba'], t + q, 33 if q == 0 else 40, L, 1.1); S['cassa'].put(t + q, KK['kick'], .55); S['batt'].put(t + q, KK['snare'][0], .4)
S['batt'].put(t + 4 * U, KK['crash'], .25); shout(S['gente'], t + 8 * U, 'opa', .6, 6)
finish({'tr': (S['tr'], -17, .2), 'fi': (S['fi'], -17, .2), 'cl': (S['cl'], -16, .3), 'vi': (S['vi'], -20, .35), 'co': (S['co'], -17, .35), 'acc': (S['acc'], -26, .15), 'fiati': (S['fiati'], -23, .2),
        'tuba': (S['tuba'], -18, .05), 'tamb': (S['tamb'], -25, .2), 'batt': (S['batt'], -21, .12), 'cassa': (S['cassa'], -20, .03), 'gente': (S['gente'], -23, .35)}, sys.argv[1], -14.5)
