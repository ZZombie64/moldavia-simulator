"""Sârba de la gară, taraf da matrimonio. Terzine veloci in la minore, una doina lenta in mezzo e la ripresa che accelera."""
from comune import *
seed(77); E.KEYS['G#'] = 8; E.KEYS['F#'] = 6
A = """E5 A5 G#5 A5 B5 C6 B5 A5 G#5 A5:3 | C6 B5 A5 B5 A5 G#5 A5 E5 F5 E5:3 | F5 E5 F5 A5 F5 A5 D6 C6 B5 A5:3 | G#5 A5 B5 D6 C6 B5 A5 G#5 F5 E5:3 |
E5 A5 G#5 A5 B5 C6 B5 A5 G#5 A5:3 | C6 B5 C6 A5 C6 F6 E6 D6 C6 A5:3 | D6 C6 B5 A5 B5 A5 G#5 F5 E5 G#5 A5 B5 | A5:2 E5 A5:3 A4:3 r:3"""
CA = 'Am Am Dm E7 Am F Dm,E7 Am'
B = """G5:2 G5 C6:2 B5 C6:2 D6 E6:3 | D6:2 D6 F6:2 E6 D6:2 B5 G5:3 | B5:2 C6 D6:2 C6 B5:2 A5 G5:2 F5 | E5:2 G5 C6:2 G5 E5:3 r:3 |
A5:2 A5 C6:2 A5 F6:2 E6 D6:3 | C6:2 C6 E6:2 D6 C6:2 B5 A5:3 | B5 C6 B5 A5 G#5 A5 B5 D6 C6 B5 A5 G#5 | A5:3 E5:3 A5:3 r:3"""
CB = 'C G7 G7 C F Am E7 Am'
C = """D6 A5 F5 D5 F5 A5 D6 E6 F6 E6 D6 C#6 | D6 C#6 D6 E6 D6 A5 F5 G#5 A5 A5:3 | E6 D6 B5 G#5 B5 D6 E6 F6 E6 D6 C6 B5 | C6 B5 A5 G#5 A5 B5 C6 A5 E5 A5:3 |
F6 C6 A5 F5 A5 C6 F6 G6 F6 E6 D6 C6 | E6 C6 G5 E5 G5 C6 E6 F6 E6 D6 C6 B5 | B5 D6 C6 B5 A5 G#5 F5 E5 F5 G#5 A5 B5 | A5:3 E6:3 A5:3 r:3"""
CC = 'Dm Dm E7 Am F C E7 Am'
DO = """E5:5 D#5 C5 D#5 E5:4 | A5:4 G5 F#5 E5 D#5 E5:4 | C6:4 B5 A5 B5 A5 G5 F#5 E5 D#5 | E5:9 r:3 | A5:2 B5 C6:4 B5 A5 G#5:3 | F5:2 E5 D5:3 E5 F5 E5 D5 C5 B4 | D5 C5 B4 G#4:3 B4:2 C5 D5:3 | A4:9 r:3"""
CD = 'Am Am Am Am Am,E7 Dm E7 Am'
INTRO = 'r:12 | r:12 | A4 B4 C5 D5 E5 F5 G#5 A5 B5 C6 D6 E6 | G#5 r E5 G#5 r E5 E6:3 r:3'
def parse(text):
    out = []
    for b, br in enumerate(text.replace('\n', ' ').split('|')):
        at = 0
        for w in br.split():
            n, _, d = w.partition(':'); d = int(d or 1)
            if n != 'r': out.append((b * 12 + at, d, E.KEYS[n[:-1]] + 12 * (int(n[-1]) + 1)))
            at += d
        assert at == 12, (b, br, at)
    return out
# nome, melodia, accordi, chi suona, trasporto
F = [('intro', INTRO, 'Am Am Am E7', 'fisa', 0), ('A', A, CA, 'fisa', 0), ('A', A, CA, 'fisa viol', 0), ('B', B, CB, 'clar', 0), ('B', B, CB, 'clar viol fisa', 0),
     ('C', C, CC, 'viol', 0), ('C', C, CC, 'viol2 clar', 0), ('A', A, CA, 'fisa clar', 0),
     ('doina', DO, CD, 'viol', 0), ('A', A, CA, 'fisa', 0), ('B', B, CB, 'viol2 fisa', 0), ('C', C, CC, 'clar fisa', 2), ('A', A, CA, 'fisa viol clar', 2), ('fine', 'A5:3 E5:3 A5:3 r:3', 'Am', 'fisa viol clar', 2)]
# velocità (battiti al minuto) sezione per sezione: inizio, fine
TEMPO = [(146, 146)] + [(148, 148)] * 4 + [(150, 152)] * 3 + [(66, 66), (84, 150), (154, 158), (160, 164), (166, 172), (168, 168)]
starts, t = [], 0.
clock = [0.]
for s, (a, b) in zip(F, TEMPO):
    n = len(s[2].split()) * 12
    for i in range(n): clock.append(clock[-1] + 60 / (a + (b - a) * i / n) / 3)
clock = np.array(clock); at = lambda q: float(np.interp(q, np.arange(len(clock)), clock))
total = clock[-1] + 2.5
S = {k: Track(total) for k in 'fisa viol clar tamb chit acc basso perc gente'.split()}
KK = E.kit(); q0 = 0; prev = None
for (name, mel, ch, who, tr) in F:
    ns = parse(mel); slow = name == 'doina'
    def line(up=0, v=1., orn=True, late=0.):
        out = []
        for s, d, m in ns:
            a, b = at(q0 + s), at(q0 + s + d); L = (b - a) * (.98 if slow else .9 if d == 1 else .86); a += late + hum(.003)
            acc = v * (1.12 if s % 3 == 0 else .9); m = m + tr + up
            if orn and d >= 2 and L > .2:  # il mordente
                k = .05 if not slow else .07
                out += [(a, k, m, acc), (a + k, k, m + (1 if (m - tr) % 12 in (4, 8, 11) else 2), acc)]; a += 2 * k; L -= 2 * k
            out.append((a, L, m, acc))
        return out
    if 'fisa' in who: accordion(S['fisa'], line(), g=.14)
    if 'viol2' in who:
        fiddle(S['viol'], line(late=.005), .2); fiddle(S['viol'], line(-12, .8, False, .012), .14, -.1)
    elif 'viol' in who: fiddle(S['viol'], line(0, 1, True, .006), .2)
    if 'clar' in who: clarinet(S['clar'], line(-12 if name == 'C' else 0, 1, True, .008), pan=-.25)
    bars = ch.split()
    for b, c in enumerate(bars):
        two = c.split(',')
        for h in range(4):
            root, pcs, _ = chords(two[h * len(two) // 4])[0]; root = (root + tr) % 12; pcs = tuple((p + tr) % 12 for p in pcs)
            q = q0 + b * 12 + h * 3; tt = at(q); v = voicing(pcs, prev, 57, 76, 3) if prev is None or len(prev) == 3 else voicing(pcs, None, 57, 76, 3); prev = v
            last = name == 'fine' or (b == len(bars) - 1 and h == 3 and name != 'intro')
            if name == 'fine' and h == 3: continue
            if slow:  # la doina: un tremolo di țambal e un basso lungo sotto il violino
                span = at(q + 3) - tt
                for i in range(8): tambal(S['tamb'], tt + i * span / 8, (v + [v[0] + 12])[i % 4], .35 + .25 * abs(np.sin((q + i / 3) * .35)), sec=.7)
                if h == 0:
                    bass(S['basso'], tt, near(root, 40), (at(q + 12) - tt) * .95, .8)
                    accordion(S['acc'], [(tt, (at(q + 12) - tt) * 1.0, m, .5) for m in v[:1]] , .06, -.2, True)
                    accordion(S['acc'], [(tt, (at(q + 12) - tt) * 1.0, v[1], .5)], .06, -.2, True)
                continue
            if name == 'intro' and b < 2:
                for i in range(3): tambal(S['tamb'], at(q + i), (v + [v[0] + 12])[(h * 3 + i) % 4], .9 if i == 0 else .6)
                if b == 1 and h % 2 == 0: S['perc'].put(tt, KK['tom'][3], .3)
                continue
            u3 = at(q + 1) - tt
            low = near(root, 40) if h % 2 == 0 else near((root + 7) % 12, 40)
            bass(S['basso'], tt + hum(), low, u3 * 1.7, 1 if h % 2 == 0 else .85)
            if last and name != 'fine': continue
            up = at(q + 2)
            if name != 'fine':
                for i, m in enumerate(v): S['chit'].put(up + hum() + .004 * i, pluck(m + 12, .11, .8, .12, i), .07, -.5)
                for m in v: accordion(S['acc'], [(up, u3 * .75, m, .8)], .05, -.15, True)
            for i, k in enumerate((0, 2, 1) if h % 2 else (0, 1, 2)): tambal(S['tamb'], at(q + i) + hum(.003), v[k] + 12, (.8, .5, .7)[i], sec=.5)
            # tamburo di pelle, tamburello
            S['perc'].put(tt, KK['tom'][3], .34 if h % 2 == 0 else .22)
            S['perc'].put(up, pick(KK['ghost']), .16, .2); S['perc'].put(up, pick(KK['tamb']), .12, .35)
            if name in 'BC': S['perc'].put(at(q + 1), pick(KK['tamb']), .06, .35)
    # la gente intorno al tavolo
    if name in ('B', 'A') and tr + q0 > 0 and not slow:
        for b in ((3, 7) if name == 'B' else (7,)): shout(S['gente'], at(q0 + b * 12 + 9), pick(['hei', 'hop', 'hei']), .3, 3, 150 + 40 * R.random())
    if name == 'C' and tr:
        for b in range(8):
            for h in range(4): S['gente'].put(at(q0 + b * 12 + h * 3), KK['clap'], .16, .3 * (-1) ** h)
    if name == 'fine': shout(S['gente'], at(q0 + 9), 'opa', .4, 5)
    q0 += len(bars) * 12
finish({'fisa': (S['fisa'], -17.5, .2), 'viol': (S['viol'], -18.5, .35), 'clar': (S['clar'], -18, .3), 'tamb': (S['tamb'], -24, .25), 'chit': (S['chit'], -23.5, .1), 'acc': (S['acc'], -23.5, .15),
        'basso': (S['basso'], -16.5, .03), 'perc': (S['perc'], -21, .15), 'gente': (S['gente'], -25, .4)}, sys.argv[1], -15)
