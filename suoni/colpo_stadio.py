# La canzone dell'allarme nel colpo in banca, versione «da stadio» (scelta da Phil il 24 dicembre 2026):
# python suoni/colpo_stadio.py  -> client/src/audio/musica/colpo-rave.mp3
# Stesso beat, giro e melodia di colpo.py, che resta la versione di prima. Tutto calcolato qui, niente campioni.
import os
import sys

import colpo as C
import soundfile as sf
from colpo import *

BAR = C.BAR; S16 = C.S16; Q = BAR / 4
def lunghezza(bars):
    C.LEN = bars * BAR
    return C.LEN

class B2:
    """pista stereo in tondo, accetta mono o stereo"""
    def __init__(s): s.x = np.zeros((n_(C.LEN), 2))
    def put(s, t, y, g=1.0, pan=0.0):
        a = (pan + 1) * np.pi / 4
        y = np.asarray(y)
        if y.ndim == 1: y = y[:, None] * np.array([np.cos(a), np.sin(a)]) * 1.41
        i, L, k = int(round(t * SR)) % len(s.x), len(s.x), 0
        while k < len(y):
            m = min(L - i, len(y) - k); s.x[i:i + m] += y[k:k + m] * g; k += m; i = 0
    def echo(s, time, fb, wet, dark=3500):
        d, out = s.x, s.x.copy()
        for k in range(1, 6):
            d = np.roll(d, n_(time), 0)[:, ::-1]; d = lp(d, dark)
            out += d * wet * fb ** (k - 1)
        s.x = out; return s
    def hall(s, tau, wet, dark=5000, low=250):
        m = len(s.x); src = hp(s.x, low)
        for c in (0, 1):
            ir = lp(white(tau * 5), dark) * np.exp(-T(tau * 5) / tau) * np.minimum(1, T(tau * 5) / .012)
            ir = np.pad(ir, (0, m - len(ir))) / np.sqrt(np.sum(ir ** 2))
            s.x[:, c] += np.fft.irfft(np.fft.rfft(src[:, c]) * np.fft.rfft(ir), m) * wet
        return s

def blep(ph, dt):
    y = 2 * ph - 1
    a = ph < dt; x = ph[a] / dt[a]; y[a] -= x + x - x * x - 1
    b = ph > 1 - dt; x = (ph[b] - 1) / dt[b]; y[b] -= x * x + x + x + 1
    return y

def osc(f, phase=0.0):
    """denti di sega con la frequenza per campione"""
    dt = np.asarray(f) / SR
    return blep((phase + np.cumsum(dt)) % 1, dt)

_c = {}
def ssaw(m, sec, det=16, n=7, vib=.1, fall=0.0, cut=7000):
    """tante seghe scordate, sparse da un lato all'altro con fasi diverse"""
    key = (m, round(sec, 4), det, n, fall, cut)
    if key in _c: return _c[key]
    t = T(sec); y = np.zeros((len(t), 2))
    for i in range(n):
        p = (i / (n - 1)) * 2 - 1 if n > 1 else 0
        f = hz(m) * 2 ** ((p * det / 100 + vib * np.sin(TAU * 5.4 * t + i) * np.minimum(1, t / .2) + fall * np.exp(-t / .05)) / 12)
        a = ((1 if i % 2 else -1) * abs(p) * .9 + 1) * np.pi / 4
        y += osc(f, u(0, 1))[:, None] * np.array([np.cos(a), np.sin(a)])
    y = lp(y, cut) / n ** .5 * .9
    _c[key] = y; return y

def wgate(y, sec, a=.004, r=.03):
    g = gate(sec, a, r)[:len(y)]; return y[:len(g)] * (g[:, None] if y.ndim == 2 else g)

def kit():
    k = {}
    t = T(.36)
    b = np.sin(TAU * np.cumsum(51 + 210 * np.exp(-t / .010) + 85 * np.exp(-t / .05)) / SR) * np.exp(-t / .17)
    k['kick'] = sat(b * 1.9 + .35 * hp(white(.36), 3500) * np.exp(-t / .0025) + .3 * bp(white(.36), 180, 900) * np.exp(-t / .008), 2.2) * gate(.36, .0005, .08)
    cl = [sum(np.roll(bp(white(.26), 1000, 6500) * np.exp(-T(.26) / tt), n_(d)) for d, tt in ((0, .02), (.010, .02), (.021, .06))) for _ in (0, 1)]
    k['clap'] = np.stack([.75 * cl[0] + .25 * cl[1], .25 * cl[0] + .75 * cl[1]], 1) * gate(.26, .0005, .03)[:, None]
    k['hat'] = [hp(white(.05), 9000) * np.exp(-T(.05) / tt) for tt in (.009, .012, .016)]
    m = sum(np.sign(np.sin(TAU * f * T(.2) + i)) for i, f in enumerate((2130, 3170, 4090, 5230, 5870))) / 5
    k['open'] = hp(white(.2) + m * .18, 7500) * np.exp(-T(.2) / .065) * gate(.2)
    k['ride'] = hp(white(.3) * .6 + np.resize(m, n_(.3)) * .3, 6000) * np.exp(-T(.3) / .09) * gate(.3)
    k['snare'] = (bp(white(.2), 700, 8000) * np.exp(-T(.2) / .055) + .9 * np.sin(TAU * np.cumsum(185 + 90 * np.exp(-T(.2) / .01)) / SR) * np.exp(-T(.2) / .045)) * .8
    k['ghost'] = bp(white(.08), 1200, 6000) * np.exp(-T(.08) / .018)
    k['crash'] = np.stack([hp(white(2.6), 3200) * np.exp(-T(2.6) / .7) for _ in (0, 1)], 1)
    return k

class Duck:
    def __init__(s): s.x = np.ones(n_(C.LEN))
    def hit(s, t, depth=.26, rel=.2):
        i = int(round(t * SR)) % len(s.x); d = T(.3); m = min(len(d), len(s.x) - i)
        s.x[i:i + m] = np.minimum(s.x[i:i + m], depth + (1 - depth) * np.clip(d[:m] / rel, 0, 1) ** 1.5)

def parti(x, *p):
    """quanto è forte ogni parte: (battuta, volume), a gradini"""
    b = np.arange(len(x)) / SR / BAR
    return x * np.array([g for _, g in p])[np.searchsorted([q for q, _ in p], b, 'right') - 1][:, None]

def master(x, path, low=1.55, lowg=.93, drive=1.3, loud=.79, aria=.3):
    p = n_(PAD)
    x = np.concatenate([x[-p:], x, x[:p]]); x = hp(x, 28)
    deep = lp(x, 115); ref = np.percentile(np.abs(x), 99.7)
    mono = deep.mean(1, keepdims=True); mono = mono + .55 * bp(x.mean(1, keepdims=True), 68, 118)
    x = x + hp(x, 3500) * aria
    x = (x - deep) / ref * drive + np.tanh(mono / ref * low) * lowg
    x = np.tanh(x * 1.3) * loud
    sf.write(path, x, SR, format='MP3', subtype='MPEG_LAYER_III', compression_level=.55)
    print(path, round(len(x) / SR, 2))


N = 64; lunghezza(N); seed(909)
K = kit(); dr, bass, lead, keys, pad, air, low = [B2() for _ in range(7)]; D = Duck()
# 0-8 melodia subito, col pianoforte e la cassa | 8-24 tutta, domanda e risposta | 24-32 respiro di basso e cori | 32-42 stacco | 42 salita | 44-60 ripartenza | 60-64 coda
ANS = [[81, 0, 0, 79, 0, 0, 77, 0, 76, 0, 77, 0, 79, 0, 76, 0],
       [77, 0, 0, 76, 0, 0, 74, 0, 72, 0, 74, 0, 76, 0, 77, 0],
       [74, 0, 0, 77, 0, 0, 81, 0, 86, 0, 84, 0, 81, 0, 77, 0],
       [83, 0, 0, 80, 0, 0, 76, 0, 80, 0, 83, 0, 84, 83, 80, 0]]
SC = [57 + x for x in (0, 2, 3, 5, 7, 8, 11)]
SCALE = sorted(12 * o + x for o in range(-3, 4) for x in SC)
def terza(m, giu=2):
    i = min(range(len(SCALE)), key=lambda j: abs(SCALE[j] - m)); return SCALE[i - giu]
def mel(b): return (TUNE if b % 8 < 4 else ANS)[b % 4]
def durate(row):
    on = [i for i, m in enumerate(row) if m]
    return [(i, row[i], (on[j + 1] if j + 1 < len(on) else 16) - i) for j, i in enumerate(on)]
def canto(bus, b, g, oct_=0, arm=0.0, up=0.0, cut=7500):
    t = b * BAR
    for i, m, k in durate(mel(b)):
        s = min(k, 3) * S16 * .94
        bus.put(t + i * S16, wgate(np.tanh(ssaw(m + oct_, s, 20, 9, fall=-1.2, cut=cut) * 1.2), s, .004, .035), g)
        if arm: bus.put(t + i * S16, wgate(ssaw(terza(m) + oct_, s, 16, 7, cut=5500), s), g * arm)
        if up: bus.put(t + i * S16, wgate(ssaw(m + oct_ + 12, s, 14, 5, cut=9000), s), g * up)
def coro(notes, sec, vow='a', g=1.0):
    y = np.zeros((n_(sec), 2)); t = T(sec)
    F = {'a': (780, 1200, 2700), 'o': (460, 860, 2500), 'e': (480, 1800, 2600)}[vow]
    for m in notes:
        for side in (0, 1):
            for v in range(3):
                f = hz(m) * 2 ** ((u(-12, 12) / 100 + .18 * np.sin(TAU * u(4.6, 5.8) * t + u(0, 6))) / 12)
                y[:, side] += osc(f, u(0, 1))
    z = sum(bp(y, f * .82, f * 1.2) * a for f, a in zip(F, (1, .7, .3)))
    return z * (np.clip(t / .06, 0, 1) * np.clip((sec - t) / .12, 0, 1))[:, None] * g / len(notes) ** .5
_p = {}
def pf(m, sec):
    if (m, sec) not in _p:
        t = T(sec); y = np.zeros((len(t), 2))
        for s in (0, 1):
            y[:, s] = sum(np.sin(TAU * hz(m) * k * (1 + (.0018 if s else -.0018) + .0003 * k * k) * t + s) * np.exp(-t * (2.4 + 1.5 * k)) / k ** .75 for k in range(1, 10))
        _p[m, sec] = np.tanh(y * .8) * gate(sec, .001, .05)[:, None]
    return _p[m, sec]
for b in range(N):
    t, c = b * BAR, b % 4; r = ROOT[c]
    stacco, salita = 32 <= b < 42, 42 <= b < 44; full = b < 32 or b >= 44; big = 44 <= b < 60; last = b % 8 == 7
    respiro = 24 <= b < 32
    if b in (0, 8, 16, 24, 44, 52, 60): air.put(t, K['crash'], .42)
    if b == 32: air.put(t, K['crash'], .25)
    if b in (7, 23, 43, 51): air.put(t + BAR - 1.4, K['crash'][:n_(1.4)][::-1] * gate(1.4, .02, .008)[:, None], .32)
    if full:
        for q in range(4):
            if last and q == 3 and b != 63: continue
            dr.put(t + q * Q, K['kick'], .6); D.hit(t + q * Q)
            dr.put(t + (q + .5) * Q, K['open'], .52, .2)
            if big: dr.put(t + q * Q, K['ride'], .3, .45); dr.put(t + (q + .5) * Q, K['ride'], .22, .45)
        for q in (1, 3): dr.put(t + q * Q, K['clap'], .6)
        for i in range(16): dr.put(t + i * S16, K['hat'][i % 3], (.36 if i % 2 else .22) * u(.85, 1.1), -.35)
        if b >= 8:
            for i, g in ((7, .16), (10, .13), (15, .2)): dr.put(t + i * S16, K['snare'], g, -.1)
        if last:
            for i in range(12, 16): dr.put(t + i * S16, K['snare'], .3 + .08 * (i - 12))
        for q in range(4):
            low.put(t + (q * 4 + 1) * S16, sub(hz(r - 12), S16 * 1.95), .43); low.put(t + (q * 4 + 3) * S16, sub(hz(r - 12), S16 * .95), .5)
            for i, o, g in ((1, 0, .5), (2, 0, 1), (3, 12, .7)):
                y = lp(osc(np.full(n_(.1), hz(r + o))) + osc(np.full(n_(.1), hz(r + o) * 1.006), .3), 1300)
                bass.put(t + (q * 4 + i) * S16, sat(y, 1.5) * gate(.1, .003, .02), .13 * g)
        # accordi larghi che respirano con la cassa
        for m in CHORD[c]: pad.put(t, wgate(ssaw(m, BAR, 14, 7, cut=2600 if b < 8 else 4200), BAR, .02, .05), .085 if big else .06)
    # il pianoforte dei rave
    if full and not respiro:
        for i in (0, 3, 6, 8, 11, 14):
            for m in CHORD[c] + (CHORD[c][0] + 12,): keys.put(t + i * S16, pf(m + 12, .24), .1 if b >= 8 else .1)
    if b < 8:  # si apre col pianoforte che canta
        for i, m, k in durate(mel(b)): keys.put(t + i * S16, pf(m, .5), .26); keys.put(t + i * S16, pf(m + 12, .4), .11)
        canto(lead, b, .06 + .02 * b, cut=1500 + 500 * b)
    elif b < 24: canto(lead, b, .34, arm=.5 if b >= 16 else 0)
    elif respiro:
        if b % 2 == 0:
            for i, s in ((0, 5), (6, 3), (10, 5)): air.put(t + i * S16, coro([m for m in CHORD[c]] + [CHORD[c][0] + 12], s * S16, 'e'), .5)
        else:
            for i, m, k in durate(mel(b)):
                if i >= 8: lead.put(t + i * S16, wgate(ssaw(m, S16 * 1.8, 20, 9), S16 * 1.8), .3)
        for i in (0, 3, 6, 9, 12, 14):
            y = np.tanh(ssaw(r + 12, S16 * 1.6, 24, 7, cut=700 + 250 * (b - 24)) * 1.6); bass.put(t + i * S16, wgate(y, S16 * 1.6), .17)
    if stacco:  # solo pianoforte, cori, un sotto lungo; dalla metà rientrano le seghe
        k = b - 32
        low.put(t, sub(hz(r - 12), BAR * .97), .13 + .012 * k)
        for m in CHORD[c]: keys.put(t, pf(m, 1.5), .16); keys.put(t + 10 * S16, pf(m, .6), .08)
        for i, m, q in durate(mel(b)): keys.put(t + i * S16, pf(m, .7), .3)
        air.put(t, coro(CHORD[c], BAR * 1.04, 'o' if k < 4 else 'a'), .13 + .025 * k)
        if k >= 4: canto(lead, b, .05 + .03 * (k - 4), cut=900 + 700 * (k - 4))
        if k >= 8:
            for q in range(4): dr.put(t + q * Q, K['clap'], .3 + .08 * (k - 8))
    if salita:  # rullo che raddoppia, poi mezzo battito di silenzio
        n = 16 if b == 42 else 28
        for i in range(n): dr.put(t + i * BAR / (16 if b == 42 else 32), K['snare'], .16 + .4 * ((b - 42) + i / n) / 2)
        for i in range(14 if b == 43 else 16):
            for m in CHORD[3]: lead.put(t + i * S16, wgate(ssaw(m + 12, S16 * .8, 22, 7, cut=1500 + 220 * (i + 16 * (b - 42))), S16 * .8), .15)
        low.put(t, sub(hz(28), BAR * (.8 if b == 43 else .98)), .36)
        if b == 43:
            y = sum(voice(.36, [(0, f), (.1, f * 1.3), (.36, f * .95)], [(0, 'e'), (.2, 'i')], rough=.35, tense=.8) for f in (147, 175, 208, 262)); air.put(t + 13 * S16, norm(y), .34)
    if big:
        canto(lead, b, .33, arm=.55, up=.32 if b >= 52 else .2)
        for i, s in ((0, 7), (8, 7)): air.put(t + i * S16, coro([m + 12 for m in CHORD[c]], s * S16, 'a'), .26)
    if b >= 60: canto(lead, b, .3 - .06 * (b - 60), cut=5000 - 1000 * (b - 60))
y = white(6 * BAR) * (T(6 * BAR) / (6 * BAR)) ** 2.6 * np.clip((6 * BAR - .2 - T(6 * BAR)) / .02, 0, 1); air.put(38 * BAR, bp(y, 1200, 11000), .4)
lead.echo(3 * S16, .4, .26, 5500).hall(.6, .24, 6500); keys.echo(3 * S16, .35, .16, 4500).hall(1.0, .28, 5500); air.hall(1.3, .35); dr.hall(.12, .06, 7000, 900)
d = D.x[:, None]
for q in (lead, keys, air, pad): q.x = hp(q.x, 190)
mix_ = dr.x + bass.x * d + np.tanh(low.x * 1.35) * d + lead.x * (.4 + .6 * d) + keys.x * (.45 + .55 * d) + pad.x * d + air.x * (.45 + .55 * d)
master(parti(mix_, (0, .72), (8, .8), (16, .86), (24, .8), (32, .9), (44, 1), (60, .85)), os.path.join(OUT, 'colpo-rave.mp3'))
