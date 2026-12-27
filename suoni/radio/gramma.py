"""They Killed Gramma Over Her Television: la stessa canzone con una band vera. Si accende un televisore, si suona, si spegne."""
from comune import *
import re
seed(1989)
HOOK = '7 - - 3 7 8 7 -  3 - - - 0 3 - .  5 - - 3 5 8 - 7  2 - - - -2 2 - .'; RE = '. . . . . . . . '
V = '. . 0 0 3 - 2 0 2 - - -2 -5 - . . . . 0 0 5 - 3 2 3 - - 2 0 - . . . . 3 3 8 - 7 5 7 - - 5 3 - . . '
CHO = '15 - 15 - 14 12 - 10 10 - - - . 7 10 12 14 - 14 - 12 10 - 12 12 - - - - - . . 15 - 15 - 17 15 - 14 12 - - - . 12 14 15 14 - - 15 14 - 10 - 12 - - - - - - .'
VC, IC = 'Gm Dm Cm Gm Eb Bb Cm Dm', 'Gm Eb Cm Dm Gm Eb Cm Dm'
SEC = {'intro': (RE * 4 + HOOK, IC), 'verse': (V + '. . 5 5 8 - 7 5 7 - 5 - 2 - . .', VC), 'lift': (V + '. . 5 7 8 - 10 8 10 - - 10 14 - - -', VC), 'chorus': (CHO, 'Eb Bb F Gm Eb Cm D Gm'),
       'bridge': (HOOK + ' ' + HOOK, IC), 'break': ('12 - - - - - - - 10 - - - 8 - - - 8 - - - - - - - 3 - - - - - 3 - 5 - - - - - 7 - 10 - - - 12 - - - 14 - - - - - - - 11 - - - 14 - - .', 'Cm Cm Eb Eb F F D D'),
       'outro': (HOOK + ' 7 - - 3 7 8 7 - 3 - - - 0 3 - . 5 - - 3 5 3 - 2 0 - - - - - - .', 'Gm Eb Cm Dm Gm Eb Cm Gm')}
FORM = 'intro verse lift chorus bridge verse2 lift2 chorus break chorus chorus2 outro'.split()
U = 60 / 132 / 2; T0 = 3.2; total = T0 + len(FORM) * 64 * U + 5
S = {k: Track(total) for k in 'basso arp bari ritmo solo voce coro archi pad batt cassa tv'.split()}
KK = E.kit(); x = T(.42)
big = [y0 for y0 in ((.8 * np.sin(TAU * 185 * x + 2 * (1 - np.exp(-60 * x))) * np.exp(-x / .06) + .7 * filt(R.normal(0, 1, len(x)), 'bandpass', (900, 7500)) * (np.exp(-x / .07) + .22 * np.clip((.36 - x) / .06, 0, 1) * (x > .015))) for _ in range(4))]
allc = sum((SEC[re.sub(r'\d', '', n)][1].split() for n in FORM), [])
def dirty(tr, t, m, d, v=1., pan=0.):
    for i, k in enumerate((0, 7, 12)): tr.put(t + .003 * i, pluck(m + k, d, .7, .13, i + (5 if pan > 0 else 0)), v, pan)
prev = None
for si, nm in enumerate(FORM):
    name = re.sub(r'\d', '', nm); second = nm[-1] == '2'; mel, cs = SEC[name]; cs = cs.split(); t0 = T0 + si * 64 * U; ns = notes_of(mel)
    def line(up=0, v=1., late=.008, leg=.96): return [(t0 + s * U + late + hum(.004), d * U * leg, 55 + m + up, v * (1.06 if s % 4 == 0 else .94)) for s, d, m in ns]
    def lead(up, v=1.):
        """chitarra che canta: sega con la valvola, vibrato lento"""
        for ph in phrases(line(up, v)):
            a0, p, a, on = curves(ph, glide=.022, attack=.02, release=.12, dip=.45, vib=.28, rate=5.3, wait=.25)
            y = saw(hz(p + drift(len(p), 4))) + .3 * filt(R.normal(0, 1, len(p)), 'bandpass', (1500, 5000)) * on * .5
            y = np.tanh(filt(y, 'bandpass', (180, 2600), 1) * 2.2) * a
            S['solo'].put(a0, filt(y, 'lowpass', 3600), .2, .1)
    if name in ('verse', 'lift'):
        for a, d, m, v in line(): S['bari'].put(a, pluck(m, max(d, .5), .6, .2, 3), .5 * v, -.15)
        if si > 2 or name == 'lift': solo_voice(S['voce'], line(0, .9, .02), .2, 0, 'o')
        if second: strings(S['archi'], [(a, d, m + 12, v * .7) for a, d, m, v in line()], .09, soft=.7)
    if name == 'chorus':
        solo_voice(S['voce'], line(0, 1, .015), .22, 0, 'a'); choir(S['coro'], line(0, .9, .02), .2)
        strings(S['archi'], line(12, .8), .1, soft=.85)
        if second or si > 7: lead(12, .8)
    if name in ('bridge', 'outro'): lead(12)
    if name == 'intro':
        for a, d, m, v in line(): S['bari'].put(a, pluck(m + 12, max(d, .6), .7, .2, 4), .5 * v, .1)
    if name == 'break': strings(S['archi'], line(12, .9), .12, soft=.8); solo_voice(S['voce'], line(0, .7, .03), .18, 0, 'o')
    loudp = name in ('chorus', 'bridge', 'outro'); half = name == 'break'
    for b, c in enumerate(cs):
        root, pcs, _ = chords(c)[0]; t = t0 + b * 8 * U; at = lambda i: t + i * U + hum(.003); lo = near(root, 40) if near(root, 40) >= 34 else near(root, 40) + 12
        nxt = near(allc and chords(allc[min(si * 8 + b + 1, len(allc) - 1)])[0][0], lo); v = voicing(pcs, prev, 57, 74, 3); prev = v
        end = name == 'outro' and b == 7
        # basso: ottavi col plettro, davanti a tutto
        if end or half and b < 6:
            bass(S['basso'], at(0), lo, U * (7 if end else 5.5), 1)
            if not end: bass(S['basso'], at(6), near((root + 7) % 12, lo - 3), U * 1.8, .8)
        else:
            for i, m in enumerate((lo, lo, lo, lo, lo + 12, lo + 12, near((root + 7) % 12, lo + 5), nxt + (1 if nxt < lo else -1 if nxt > lo else 7) * (1 if nxt == lo else 1))): bass(S['basso'], at(i), m, U * .9, 1 if i % 4 == 0 else .84)
        # arpeggio pulito
        if not end and not (name == 'intro' and b < 4) and not (nm == 'verse' and b < 4):
            pool = [m for m in range(57, 76) if m % 12 in pcs]
            for i, k in enumerate((0, 2, 1, 3, 2, 3, 1, 2)): S['arp'].put(at(i), pluck(pool[k % len(pool)], U * 2.8, .85, .15, 1), .3 if i % 4 == 0 else .22, .45)
        elif end:
            for i, m in enumerate(v + [v[0] + 12]): S['arp'].put(t + i * .03, pluck(m, 3, .8, .15, 1), .35, .3)
        # chitarre sporche ai due lati
        if loudp and not end:
            for i, d in ((0, 2.8), (3, 2.8), (6, 1.9)): 
                for p in (-1, 1): dirty(S['ritmo'], at(i) + (.006 if p > 0 else 0), near(root, 45), U * d, .5, p * .85)
        elif end:
            for p in (-1, 1): dirty(S['ritmo'], t, 43, 3.4, .5, p * .85)
        strings(S['pad'], [(t, 8 * U * 1.0, m, .7) for m in (v[0],)], .06, soft=.5); strings(S['pad'], [(t, 8 * U, v[1], .7)], .06, soft=.5); strings(S['pad'], [(t, 8 * U, v[2], .7)], .06, soft=.5)
        # batteria
        B, C = S['batt'], S['cassa']; hat = lambda i, g: B.put(at(i), pick(KK['hat']), g, .3)
        if b == 0 and si: B.put(t, KK['crash'], .26 if loudp else .14, -.35)
        if end: C.put(t, KK['kick'], .6); B.put(t, big[0], .4); B.put(t, KK['crash'], .3); continue
        if name == 'intro':
            for i in range(8): hat(i, .13 if i % 2 == 0 else .08)
            if b >= 4: C.put(t, KK['kick'], .5); C.put(t + 4 * U, KK['kick'], .4)
            if b == 7:
                for i in range(4, 8): B.put(at(i), pick(big), .16 + .06 * (i - 4))
            continue
        fill = b == 7
        for i in ((0,) if half else (0, 4, 5) if b % 2 else (0, 4)): C.put(t + i * U, KK['kick'], .55)
        for i in ((4,) if half else (2, 6)):
            if not (fill and i == 6): B.put(at(i), pick(big), .5 if loudp else .42)
        for i in range(0, 8, 2 if half else 1):
            if loudp and i % 2 == 0: B.put(at(i), pick(KK['open']), .12, .3)
            else: hat(i, .12 if i % 2 == 0 else .07)
        if fill:
            for i, k in ((4, 0), (4.5, 0), (5, 1), (6, 2), (6.5, 2), (7, 3)): B.put(at(i), KK['tom'][k], .38, k * .3 - .4)
        elif b == 3: B.put(at(7), pick(big), .2)
# il televisore: si accende (scatto, fischio, neve), alla fine la neve torna e un colpo lo spegne
def snow(sec): return filt(R.normal(0, 1, n_(sec)), 'bandpass', (900, 7000), 1) * (.75 + .25 * np.sign(np.sin(TAU * 50 * T(sec))))
def whine(sec, up): z = T(sec); return .1 * np.sin(TAU * np.cumsum(7800 * (1 - np.exp(-z / .15)) if up else 7800 * np.exp(-z / .25)) / SR)
thunk = lambda: K.sat(np.sin(TAU * 95 * T(.2)) * np.exp(-T(.2) / .03) + filt(R.normal(0, 1, n_(.2)), 'bandpass', (1200, 5000)) * np.exp(-T(.2) / .005), 2)
S['tv'].put(.25, thunk(), .5); L = T0 - .3
S['tv'].put(.35, (snow(L) * .22 + whine(L, True) * .3) * np.clip(T(L) / .5, 0, 1) * np.clip((L - T(L)) / .8, 0, 1), .7)
S['tv'].put(.9, sum(.05 * np.sin(TAU * 50 * k * T(2)) / k for k in (1, 2, 3, 5)) * np.clip((2 - T(2)) / .6, 0, 1), 1)
z = T0 + len(FORM) * 64 * U - 1.6
S['tv'].put(z, snow(4.2) * .2 * np.clip(T(4.2) / 2, 0, 1), .7); S['tv'].put(z + 4.2, thunk(), .6); S['tv'].put(z + 4.22, whine(1.2, False) * np.exp(-T(1.2) / .3), .6)
both(S['ritmo'], lambda y: filt(filt(np.tanh(filt(y, 'highpass', 110) * 5) * .5, 'lowpass', 3800, 4), 'highpass', 120))
chorus(S['arp']); chorus(S['bari'], .7); echo(S['solo'], U * 3, .35, .28); echo(S['bari'], U * 3, .3, .18)
finish({'basso': (S['basso'], -17, .02), 'arp': (S['arp'], -22, .25), 'bari': (S['bari'], -18, .25), 'ritmo': (S['ritmo'], -21, .1), 'solo': (S['solo'], -19, .3), 'voce': (S['voce'], -17, .35), 'coro': (S['coro'], -23, .45),
        'archi': (S['archi'], -22, .4), 'pad': (S['pad'], -28, .4), 'batt': (S['batt'], -18.5, .2), 'cassa': (S['cassa'], -19, .04), 'tv': (S['tv'], -27, .1)}, sys.argv[1], -14.5, fade=.3)
