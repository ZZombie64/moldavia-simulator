"""Semințe pe asfalt: hardbass moldavo a 150. Il giro e lo strillo di prima, più il basso che fa «donk» e una fisarmonica da festa sopra la cassa."""
from comune import *
import colpo as C
seed(150)
S16 = .1; BAR = 1.6
AC = {'Am': (45, (57, 60, 64)), 'F': (41, (57, 60, 65)), 'C': (48, (55, 60, 64)), 'G': (43, (55, 59, 62)), 'E': (40, (56, 59, 64))}
PRG = ['Am', 'F', 'C', 'G', 'Am', 'F', 'C', 'E']
FIS = [[76,0,76,77,76,0,74,72,74,0,72,71,72,0,69,0], [77,0,77,79,77,0,76,74,76,0,74,72,69,0,72,0], [79,0,79,81,79,0,77,76,77,0,76,74,76,0,72,0], [74,0,74,76,74,0,72,71,74,0,71,74,79,0,77,0]]
FIS = FIS + FIS[:3] + [[71,0,74,0,76,0,80,0,83,0,80,0,76,74,72,71]]
LEAD = {'a': '0 . 0 12 . 0 10 . 0 . 0 12 . 15 14 12'.split(), 'b': '0 . 0 12 . 0 10 . 7 . 7 8 . 7 5 3'.split()}
F = [('piazza', 4), ('cassa', 4), ('giro', 8), ('sale', 4), ('botta', 16), ('festa', 8), ('sale', 4), ('botta', 16), ('donk', 8), ('finale', 16), ('coda', 4)]
bars = sum(n for _, n in F); total = bars * BAR + 3
S = {k: Track(total) for k in 'cassa batt sotto donk lead fisa pad gente aria'.split()}
K1 = C.kick(); duck = np.ones(n_(total)); KK = E.kit()
clap = sum(np.pad(filt(R.normal(0, 1, n_(.2)), 'bandpass', (900, 5200)) * np.exp(-T(.2) / .045), (n_(d), n_(.03) - n_(d))) for d in (0, .011, .021)) * .4
def donk(m, sec=.17):
    """il «donk»: un tubo preso a schiaffi, la seconda onda piega la prima e si spegne subito"""
    x = T(sec); f = float(hz(m)); g = np.exp(-x / .035)
    y = np.sin(TAU * f * x + 5.5 * g * np.sin(TAU * f * 2 * x) + 2.5 * np.exp(-x / .012) * np.sin(TAU * f * 5 * x))
    return np.tanh(y * 1.6) * np.exp(-x / .11) * np.clip(x / .001, 0, 1) * np.clip((sec - x) / .02, 0, 1)
def lead(m, sec): return C.saw(float(hz(m)), sec, (-18, -7, 7, 18), -1.5) * C.gate(sec, .003, .03)
def crunch(t, g=.3, pan=0.):
    """un seme: il guscio che si spezza fra i denti"""
    for d, a in ((0, 1), (.03 + .02 * R.random(), .6), (.08 + .03 * R.random(), .35)):
        S['aria'].put(t + d, filt(R.normal(0, 1, n_(.03)), 'bandpass', (2200 + 1500 * R.random(), 8000)) * np.exp(-T(.03) / .004), g * a, pan)
def fit(m, root):
    """la nota dentro la scala: la minore, col sol diesis quando l'accordo è mi"""
    if m % 12 == 7 and root == 40: return m + 1
    return m if m % 12 in (0, 2, 4, 5, 7, 8 if root == 40 else 9, 9, 11) else m + 1
b0 = 0
for si, (name, n) in enumerate(F):
    nextn = F[si + 1][0] if si + 1 < len(F) else ''
    for b in range(n):
        t = (b0 + b) * BAR; root, tri = AC[PRG[b % 8]]; hard = name in ('botta', 'finale', 'donk'); last = b == n - 1
        at = lambda i: t + i * S16
        kickon = name in ('cassa', 'giro', 'coda') or hard
        if b == 0 and si > 1: S['aria'].put(t, KK['crash'], .5)
        if kickon:
            for q in range(4):
                if last and q == 3 and name != 'cassa': continue
                S['cassa'].put(at(q * 4), K1, 1); i = n_(at(q * 4)); m = n_(.24); duck[i:i + m] = .25 + .75 * np.clip(T(.24) / .2, 0, 1) ** 1.3
            for q in range(4): S['batt'].put(at(q * 4 + 2), pick(KK['open']), .5 if hard else .32, .2)
            if name != 'cassa':
                for q in (4, 12): S['batt'].put(at(q), clap, .75)
            for i in range(16): S['batt'].put(at(i), pick(KK['hat']), .22 if i % 2 else .1, -.3)
            if last and name != 'coda':
                for i in range(12, 16): S['batt'].put(at(i), pick(KK['snare']), .3 + .1 * (i - 12))
        if name in ('giro', 'coda') or hard:  # basso in levare + donk
            for q in range(4):
                if last and q == 3: continue
                S['sotto'].put(at(q * 4 + 2), C.sub(float(hz(root - 12)), S16 * 1.9), .8)
                for off, o, g in ((2, 0, 1), (3, 12, .55 if hard else 0)):
                    if g: S['donk'].put(at(q * 4 + off), donk(root + 12 + o), .5 * g)
        if name == 'donk':  # il donk si prende la scena
            pat = (0, 3, 6, 8, 11, 14) if b % 2 == 0 else (0, 2, 3, 6, 9, 10, 12, 13)
            for i in pat: S['donk'].put(at(i), donk(fit(root + 24 + (0, 3, 7, 12, 7, 10, 3, 0)[pat.index(i)], root)), .42, .3 * (-1) ** i)
            if b % 4 == 3:
                for i, w in ((8, 'oi'), (10, 'oi'), (12, 'hei')): shout(S['gente'], at(i), w, .5, 4)
        # lo strillo di prima
        if name in ('botta', 'finale') and (b % 16 < 8 or name == 'finale') or name == 'sale':
            ph = LEAD['a' if b % 4 < 2 else 'b']
            for i, k in enumerate(ph):
                if k != '.': S['lead'].put(at(i), lead(fit(root + 24 + int(k), root), S16 * .95), .3 if name != 'finale' or b < 8 else .2, .25 * (-1) ** i)
        # la fisarmonica
        if name == 'festa' or name == 'botta' and b >= 8 or name == 'finale' or name == 'giro' and b >= 4:
            ns = []
            for i, m in enumerate(FIS[b % 8]):
                if m: ns.append((at(i), S16 * (1.75 if i < 15 and not FIS[b % 8][i + 1] else .9), m, 1.1 if i % 4 == 0 else .9))
            accordion(S['fisa'], ns, .14)
            if name == 'finale' or name == 'festa' and b >= 4: fiddle(S['fisa'], [(a, d, m + 12, v * .8) for a, d, m, v in ns], .1, -.3)
        if name == 'festa':  # tutti intorno: mani, tamburo e accordi in levare
            for q in (0, 4, 8, 12): S['gente'].put(at(q), KK['clap'], .35, .3); S['gente'].put(at(q) + .013, KK['clap'], .3, -.4); S['batt'].put(at(q), KK['tom'][3], .5)
            for q in (2, 6, 10, 14):
                for m in tri: accordion(S['pad'], [(at(q), S16 * 1.3, m, .8)], .08, -.2, True)
            bass(S['sotto'], at(0), root, .7, .9); bass(S['sotto'], at(8), root + 7 if root < 44 else root - 5, .7, .8)
        if name == 'sale':
            for m in tri: S['pad'].put(t, filt(C.saw(float(hz(m)), BAR, (-9, 9)), 'lowpass', 500 + 700 * b) * C.gate(BAR, .02, .05), .2, u if (u := (m % 3 - 1) * .6) else 0)
            k = (4, 8, 16, 16)[b]
            for i in range(k): S['batt'].put(t + i * BAR / k, pick(KK['snare']), .18 + .09 * b + .12 * i / k) if not (last and i >= 12) else None
            if b == 0: z = 4 * BAR; S['aria'].put(t, filt(R.normal(0, 1, n_(z)), 'bandpass', (900, 9000)) * (T(z) / z) ** 2.2 * (T(z) < z - .35), .45)
            if last: shout(S['gente'], at(12), 'hei', .8, 6)
        if name in ('botta', 'finale'):
            if b % 4 in (1, 3): shout(S['gente'], at(8), 'hei', .55, 5)
            if b % 8 == 7:
                for i in (0, 2, 4): shout(S['gente'], at(i), 'oi', .5, 5)
            for i in (0, 3, 6, 10, 12):
                for m in tri: S['pad'].put(at(i), lead(m, S16 * 1.5), .12, (m % 5 - 2) * .35)
        if name in ('piazza', 'coda', 'cassa'):
            for _ in range(2): crunch(t + R.uniform(0, 1.5), .35, R.uniform(-.8, .8))
        if name == 'piazza' and b == 3: shout(S['gente'], at(12), 'hei', .7, 1, 130)
        if name == 'piazza':  # la macchina parcheggiata con le porte chiuse: la cassa si sente da dentro
            for q in range(4): S['aria'].put(at(q * 4), filt(K1, 'lowpass', 140 + 60 * b), .9)
            S['aria'].put(t, filt(R.normal(0, 1, n_(BAR)), 'bandpass', (150, 900)) * .05, .5)
    b0 += n
t = bars * BAR; S['cassa'].put(t, K1, 1); S['aria'].put(t, KK['crash'], .4); shout(S['gente'], t + .05, 'oi', .7, 6); crunch(t + 1.2, .5); crunch(t + 1.7, .4)
both(S['lead'], lambda y: filt(y + 1.2 * filt(y, 'bandpass', (1300, 2600), 1), 'highpass', 250)); echo(S['lead'], .3, .35, .22, 4000)
finish({'cassa': (S['cassa'], -15, 0), 'batt': (S['batt'], -21, .06), 'sotto': (S['sotto'], -18, 0), 'donk': (S['donk'], -17.5, .05), 'lead': (S['lead'], -19, .15), 'fisa': (S['fisa'], -17.5, .15), 'pad': (S['pad'], -24, .2),
        'gente': (S['gente'], -21, .3), 'aria': (S['aria'], -26, .1)}, sys.argv[1], -12, 1.9, .25, duck=(duck, ('sotto', 'donk', 'lead', 'fisa', 'pad', 'aria')))
