"""Folclor: la fisarmonica che corre senza respirare, nel modo «orientale» (sol, la bemolle, si) della prima versione, a 167 battute.
Cassa dritta che pompa, basso e accordo alternati, salite che caricano e poi botta. L'ultimo terzo va ancora più forte."""
from comune import *
import colpo as C
seed(167)
P = {'r1': ('0 1 4 5 7 5 4 1 4 5 7 8 7 5 4 5 8 10 8 7 8 7 5 4 5 4 1 4 0 - . .', 'G G Ab G'),
 'r2': ('12 10 8 7 10 8 7 5 7 8 7 5 4 5 4 1 5 4 1 5 8 7 5 4 1 4 5 1 0 - 0 .', 'Cm G Fm G'),
 'h1': ('12 13 16 13 12 10 8 7 12 13 16 17 16 13 12 13 17 16 13 12 13 12 10 8 7 8 10 8 7 - . .', 'G G Fm G'),
 'h2': ('19 - 17 16 17 - 16 13 16 - 13 12 13 - 12 10 12 10 8 7 8 7 5 4 5 4 1 4 0 - 0 .', 'G G Cm G'),
 'p': ('0 . 0 1 4 - 1 0 5 - 4 1 0 - . . 0 . 0 1 4 - 5 7 8 - 7 8 5 - . .', 'G G G Cm'),
 'p2': ('0 . 0 1 4 - 1 0 5 - 4 1 0 - . . 12 . 12 13 12 - 10 8 7 - 5 4 0 - . .', 'G G Cm G'),
 'su': ('0 1 4 1 4 5 4 5 7 5 7 8 7 8 10 8 10 8 10 12 10 12 13 12 13 12 13 16 13 16 17 19', 'G G G G')}
F = [('su', 'fi', 'carica'), ('r1', 'fi', 'pieno'), ('r2', 'fi', 'pieno'), ('r1', 'fi cl', 'pieno'), ('r2', 'fi cl', 'pieno'), ('p', 'fi co', 'botta'), ('p2', 'fi co', 'botta'),
     ('h1', 'fi', 'pieno'), ('h2', 'fi vi', 'pieno'), ('h1', 'fi vi', 'pieno'), ('h2', 'fi vi', 'pieno'), ('su', 'fi vi', 'carica'),
     ('r1', 'fi vi cl', 'botta'), ('r2', 'fi vi cl', 'botta'), ('p', 'fi co tr', 'botta'), ('p2', 'fi co tr', 'botta'), ('h1', 'fi vi', 'botta'), ('h2', 'fi vi', 'botta'),
     ('r1', 'cl', 'mani'), ('r2', 'cl', 'mani'), ('h1', 'vi', 'mani'), ('h2', 'vi fi', 'mani'), ('su', 'fi', 'carica'), ('su', 'fi vi cl', 'carica')]
F += [('r1', 'fi vi cl', 'botta'), ('r2', 'fi vi cl', 'botta'), ('h1', 'fi vi', 'botta'), ('h2', 'fi vi tr', 'botta'), ('p', 'fi co tr', 'botta'), ('p2', 'fi co tr', 'botta'),
      ('r1', 'fi vi cl', 'botta'), ('r2', 'fi vi cl', 'botta'), ('h1', 'fi vi tr', 'botta'), ('h2', 'fi vi tr', 'botta'), ('p', 'fi co tr vi', 'botta'), ('p2', 'fi co tr vi', 'botta')]
U = [.09] * 24 + [.084] * 12
starts = np.concatenate([[0], np.cumsum([u * 32 for u in U])]); total = starts[-1] + 3
S = {k: Track(total) for k in 'fi cl vi tr co acc basso tamb batt cassa gente aria'.split()}
KK = E.kit(); K1 = C.kick(); duck = np.ones(n_(total)); prev = None
for f, (name, who, how) in enumerate(F):
    u, t0 = U[f], starts[f]; ns = notes_of(P[name][0]); load = how == 'carica'; hot = how == 'botta'
    after = f + 1 < len(F) and F[f + 1][2] != 'carica'
    def line(up=0, v=1., late=0.):
        return [(t0 + s * u + late + hum(.002), d * u * .9, 67 + m + up, v * (1.15 if s % 4 == 0 else .95 if s % 2 == 0 else .85) * (.6 + .5 * s / 32 if load else 1)) for s, d, m in ns]
    if 'fi' in who:
        accordion(S['fi'], line(), .14)
        if hot or load: accordion(S['fi'], line(12, .5), .1, -.2)
    if 'cl' in who: clarinet(S['cl'], line(0, 1, .006))
    if 'vi' in who: fiddle(S['vi'], line(12 if name[0] in 'rsp' else 0, 1, .005), .2, .35)
    if 'tr' in who: trumpet(S['tr'], line(0 if name[0] == 'h' else 12 if name[0] == 'r' else 0, 1, .004), .13, -.25)
    if 'co' in who: choir(S['co'], line(0, 1, .008), .24)
    for b, c in enumerate(P[name][1].split()):
        root, pcs, _ = chords(c)[0]; v = voicing(pcs, prev, 57, 76, 3); prev = v; t = t0 + b * 8 * u; lo = near(root, 40); five = near((root + 7) % 12, 40)
        for i in range(8): tambal(S['tamb'], t + i * u, v[(0, 1, 2, 1)[i % 4]] + 12, .8 if i % 4 == 0 else .5, sec=.35)
        if load:  # la salita: rullo, rumore che monta, basso fermo sul sol; l'ultimo battito tace e poi cade tutto
            for q in range(0, 8, 2 if b < 2 else 1):
                if not (b == 3 and q >= 6 and after): S['batt'].put(t + q * u, pick(KK['snare']), .1 + .05 * b + .012 * q)
            if b < 3:
                for q in (0, 4): S['cassa'].put(t + q * u, K1, .55 + .1 * b)
            bass(S['basso'], t, 43, u * 7.6, .8)
            if b == 0: z = 32 * u; S['aria'].put(t, filt(R.normal(0, 1, n_(z)), 'bandpass', (900, 9000)) * (T(z) / z) ** 2 * (T(z) < z - 2 * u), .4)
            if b == 3: shout(S['gente'], t + 4 * u, 'hei', .8, 6)
            continue
        if how == 'mani':
            for q in (0, 4): S['gente'].put(t + q * u, KK['clap'], .3, .3); S['gente'].put(t + q * u + .012, KK['clap'], .24, -.4); bass(S['basso'], t + q * u, lo if q == 0 else five, u * 2, .8)
            S['cassa'].put(t, K1, .5)
            continue
        fill = b == 3 and name in ('r2', 'h2', 'p2')
        for q in (0, 4):
            at = t + q * u
            S['cassa'].put(at, K1, 1 if hot else .85); i = n_(at); m = n_(.2); duck[i:i + m] = np.minimum(duck[i:i + m], .42 + .58 * np.clip(T(.2) / .16, 0, 1))
            tuba(S['basso'], at + .012, lo if q == 0 else five, 1.9 * u, 1); bass(S['basso'], at + .012, lo if q == 0 else five, 1.9 * u, .9)
            if hot: bass(S['basso'], at + 2 * u, (lo if q == 0 else five) + 12, 1.2 * u, .75)
            for m in v: accordion(S['acc'], [(at + 2 * u, 1.3 * u, m, .9)], .05, -.2, True)
            for i, m in enumerate(v): S['tamb'].put(at + 2 * u + i * .003, pluck(m + 12, .11, .8, .12, i), .11, -.5)
            if hot and q == 4 or hot and name[0] == 'p': brass(S['tr'], at + 2 * u, 1.2 * u, [m + 12 for m in v], .09)
        for q in (2, 6):
            if not (fill and q == 6): S['batt'].put(t + q * u, pick(KK['snare']), .36 if hot else .28); hot and S['batt'].put(t + q * u, KK['clap'], .14, .15)
            S['batt'].put(t + q * u, pick(KK['open']), .15, .3)
        for i in range(8): S['batt'].put(t + i * u, pick(KK['tamb'] if i % 2 else KK['hat']), .1, .25)
        if fill:
            for i, k in enumerate((0, 1, 2, 3)): S['batt'].put(t + (4 + i) * u, KK['tom'][k], .36, i * .25 - .35)
        if b == 0 and name in ('r1', 'p', 'h1'): S['batt'].put(t, KK['crash'], .22 if F[f - 1][2] == 'carica' or name == 'p' else .1, -.3)
        if name[0] == 'p' and b % 2: shout(S['gente'], t + 6 * u, 'hei', .6, 5); hot and b == 3 and shout(S['gente'], t + 4 * u, 'hop', .5, 5)
        elif fill: shout(S['gente'], t + 6 * u, pick(['hop', 'hei']), .4, 4)
t, u = starts[-1], U[-1]
for q, L in ((0, .14), (2 * u, .14), (4 * u, 1.1)):
    accordion(S['fi'], [(t + q, L, m, 1) for m in (79,)], .14); brass(S['tr'], t + q, L, [67, 71, 74, 79], .18); tuba(S['basso'], t + q, 43, L, 1.1); S['cassa'].put(t + q, K1, 1); S['batt'].put(t + q, KK['snare'][0], .4)
S['batt'].put(t + 4 * u, KK['crash'], .25); shout(S['gente'], t + 4 * u, 'hei', .8, 7)
finish({'fi': (S['fi'], -15.5, .14), 'cl': (S['cl'], -21, .2), 'vi': (S['vi'], -20, .25), 'tr': (S['tr'], -20, .15), 'co': (S['co'], -18.5, .25), 'acc': (S['acc'], -22, .1), 'basso': (S['basso'], -17, .02), 'tamb': (S['tamb'], -25, .12),
        'batt': (S['batt'], -19.5, .08), 'cassa': (S['cassa'], -17, .01), 'gente': (S['gente'], -21, .3), 'aria': (S['aria'], -27, .1)}, sys.argv[1], -13, 1.8, duck=(duck, ('basso', 'acc', 'tamb', 'fi', 'vi', 'co')))
