"""La canzone della stazione «Estrada»: un complessino da ristorante con gli archi, fine anni '70.
Composta per il gioco, nota per nota. Uso: python estrada.py [uscita.mp3]  (servono numpy, scipy, soundfile)

Re minore, 122 al minuto. Strofa di clarinetto sul giro di quinte, salita con gli archi, ritornello che si apre in fa
maggiore col basso che scende, stacco di fisarmonica, ultimo ritornello un tono sopra e finale."""
import os, re, sys
import numpy as np
import soundfile as sf
from scipy.ndimage import minimum_filter1d, uniform_filter1d
from scipy.signal import butter, fftconvolve, sosfilt, sosfiltfilt

SR = 44100
BPM = 122
S16 = 60 / BPM / 4
BAR = S16 * 16
TAU = 2 * np.pi
R = np.random.default_rng(1978)
n_ = lambda s: int(round(s * SR))
hz = lambda m: 440 * 2 ** ((np.asarray(m, float) - 69) / 12)

# ------------------------------------------------------------ la canzone
# nota:sedicesimi, «r» pausa, «~» davanti: con l'abbellimento
VERSE = """A4:2 A4:2 A4:2 Bb4:2 A4:4 F4:4 | G4:2 G4:2 G4:2 A4:2 ~Bb4:8 | Bb4:2 Bb4:2 Bb4:2 C5:2 Bb4:4 G4:4 | ~A4:12 r:2 C5:2 |
D5:2 D5:2 D5:2 C5:2 D5:4 F5:4 | E5:2 D5:2 Bb4:4 r:2 G4:2 Bb4:2 D5:2 | ~C#5:6 E5:2 G5:4 E5:4 | F5:2 E5:2 D5:8 r:4"""
VERSE2 = """A4:2 A4:2 A4:2 Bb4:2 A4:4 D5:4 | D5:2 C5:2 Bb4:2 A4:2 ~Bb4:8 | C5:2 C5:2 C5:2 D5:2 E5:4 C5:4 | ~F5:12 r:2 E5:2 |
D5:2 D5:2 F5:2 D5:2 C5:4 Bb4:4 | Bb4:2 A4:2 G4:4 r:2 G4:2 A4:2 Bb4:2 | ~A4:4 C#5:4 E5:4 C#5:4 | D5:8 r:8"""
VCH = 'Dm Gm C7/E F Bb Gm6 A7 Dm'
PRE = """Bb4:6 C5:2 D5:8 | C5:6 D5:2 E5:8 | F5:6 E5:2 C5:8 | D5:12 r:2 D5:2 |
D5:6 E5:2 F5:8 | G5:6 F5:2 D5:8 | E5:8 D5:8 | C#5:8 r:4 C5:2 C5:2"""
PCH = 'Gm C F Dm Bb Gm Asus A7'
CHO = """A5:6 G5:2 F5:4 C5:4 | G5:6 F5:2 E5:8 | F5:6 E5:2 D5:4 A4:4 | E5:12 r:2 C5:2 |
D5:2 D5:2 F5:2 D5:2 Bb5:4 A5:4 | A5:4 G5:2 F5:2 C5:4 F5:4 | G5:6 A5:2 Bb5:4 G5:4 | A5:10 r:2 C5:2 C5:2"""
CHO2 = """A5:6 G5:2 F5:4 C5:4 | G5:6 F5:2 E5:8 | F5:6 E5:2 D5:4 A4:4 | E5:12 r:2 C5:2 |
Bb5:6 A5:2 G5:4 F5:4 | G5:6 F5:2 D5:8 | E5:2 E5:2 F5:2 E5:2 C#5:4 E5:4 | D5:12 r:4"""
CCH = 'F C/E Dm Am Bb F/A Gm A7'
CCH2 = 'F C/E Dm Am Bb Gm A7 Dm'
RIFF = """A5:4 Bb5:1 A5:1 G5:2 F5:2 E5:2 D5:4 | r:16 | G5:4 A5:1 G5:1 F5:2 E5:2 D5:2 C5:4 | r:16 |
F5:4 G5:1 F5:1 E5:2 D5:2 C5:2 Bb4:4 | r:16 | A4:2 Bb4:2 C#5:2 D5:2 E5:2 F5:2 G5:2 E5:2 | A5:4 r:12"""
RCH = 'Dm Gm C F Bb Gm6 A7 A7'
BRI = """F5:8 D5:6 C5:2 | ~E5:8 C5:8 | A4:2 C5:2 F5:2 A5:2 G5:4 F5:4 | ~D5:12 r:4 |
Bb5:8 A5:2 G5:2 F5:2 D5:2 | ~E5:8 G5:4 Bb5:4 | A5:6 G5:2 E5:4 C#5:4 | D#5:2 F#5:2 A5:2 B5:2 r:4 D5:2 D5:2"""
BCH = 'Bb C F Dm Gm Em7b5 A7 B7'
KEYS = {'C': 0, 'C#': 1, 'Db': 1, 'D': 2, 'D#': 3, 'Eb': 3, 'E': 4, 'F': 5, 'F#': 6, 'G': 7, 'Ab': 8, 'A': 9, 'Bb': 10, 'B': 11}
KIND = {'': (0, 4, 7), 'm': (0, 3, 7), '7': (0, 4, 7, 10), 'm6': (0, 3, 7, 9), 'sus': (0, 5, 7), 'm7b5': (0, 3, 6, 10)}


def parse(text):
    """→ [(sedicesimo, durata, midi, abbellita)], controllando che ogni battuta ne abbia sedici"""
    out = []
    for b, bar in enumerate(text.replace('\n', ' ').split('|')):
        at = 0
        for tok in bar.split():
            name, d = tok.split(':')
            if name != 'r':
                p, o = re.match(r'~?([A-G][#b]?)(\d)', name).groups()
                out.append((b * 16 + at, int(d), KEYS[p] + 12 * (int(o) + 1), name[0] == '~'))
            at += int(d)
        assert at == 16, (b, bar, at)
    return out


def chords(text):
    """→ [(tonica, (classi delle note), basso)] una per battuta"""
    out = []
    for c in text.split():
        body, _, bass = c.partition('/')
        root, kind = re.match(r'([A-G][#b]?)(.*)', body).groups()
        out.append((KEYS[root], tuple((KEYS[root] + k) % 12 for k in KIND[kind]), KEYS[bass or root]))
    return out


# (nome, melodia, accordi, trasporto, intensità)
FORM = [('riff', RIFF, RCH, 0, .9), ('strofa', VERSE, VCH, 0, .6), ('strofa2', VERSE2, VCH, 0, .7), ('salita', PRE, PCH, 0, .8),
        ('coro', CHO, CCH, 0, 1), ('coro', CHO2, CCH2, 0, 1), ('riff', RIFF, RCH, 0, .9), ('strofa3', VERSE2, VCH, 0, .75),
        ('salita', PRE, PCH, 0, .85), ('coro', CHO2, CCH2, 0, 1), ('stacco', BRI, BCH, 0, .5), ('coro', CHO, CCH, 2, 1.05),
        ('coro', CHO2, CCH2, 2, 1.1), ('riff', RIFF, RCH, 2, 1), ('fine', '', 'Dm Dm', 2, 1)]


# ------------------------------------------------------------ gli attrezzi
def smooth(y, sigma):
    """media a campana (tre medie mobili: il costo non dipende da quanto è larga)"""
    w = max(1, int(round(sigma * 2)))
    for _ in range(3):
        y = uniform_filter1d(y, w, mode='nearest')
    return y


def filt(y, kind, f, order=2):
    return sosfilt(butter(order, np.asarray(f) / (SR / 2), kind, output='sos'), y)


def saw(f, ph=0.0):
    """dente di sega senza scalette, con l'altezza che può cambiare a ogni campione"""
    dt = f / SR
    p = (np.cumsum(dt) + ph) % 1
    y = 2 * p - 1
    a = p < dt
    y[a] -= 2 * p[a] / dt[a] - (p[a] / dt[a]) ** 2 - 1
    b = p > 1 - dt
    x = (p[b] - 1) / dt[b]
    y[b] -= x * x + 2 * x + 1
    return y


class Track:
    def __init__(s, length):
        s.y = np.zeros((n_(length), 2))

    def put(s, t, x, g=1.0, pan=0.0):
        i = n_(t)
        if x.ndim == 1:
            a = (pan + 1) * np.pi / 4
            x = np.stack([x * np.cos(a), x * np.sin(a)], 1) * 1.2
        if i < 0:
            x, i = x[-i:], 0
        m = min(len(x), len(s.y) - i)
        if m > 0:
            s.y[i:i + m] += x[:m] * g


def curves(notes, glide=.012, attack=.03, release=.06, dip=.35, vib=.18, rate=5.4, wait=.18):
    """una frase intera respirata: altezza e volume continui, come chi suona legando. notes = [(t, durata, midi, forza)]
    → (inizio, altezza in midi, volume, attacchi)"""
    t0 = notes[0][0] - .02
    end = notes[-1][0] + notes[-1][1] + release * 3
    n = n_(end - t0)
    t = np.arange(n) / SR
    pitch, amp, on = np.full(n, float(notes[0][2])), np.zeros(n), np.zeros(n)
    vibrato = np.zeros(n)
    for k, (s, d, m, v) in enumerate(notes):
        a, b = n_(s - t0), n_(s + d - t0)
        pitch[a:] = m
        x = np.arange(b - a) / SR
        near = k > 0 and s - (notes[k - 1][0] + notes[k - 1][1]) < .03
        # chi lega non riparte da zero: un piccolo avvallamento, più netto se la nota è la stessa
        floor = (1 - dip * (1.7 if notes[k - 1][2] == m else 1)) if near else 0
        env = floor + (1 - floor) * (1 - np.exp(-x / attack * 2.5))
        env *= 1 + .12 * np.sin(np.pi * np.clip(x / max(d, .3), 0, 1)) - .1 * np.clip(x / 1.2, 0, 1)
        amp[a:b] = np.maximum(env * v, 0)
        tail = np.arange(n - b) / SR
        amp[b:] = np.exp(-tail / release * 1.6) * (amp[b - 1] if b > a else 0)
        on[a:] = np.exp(-np.arange(n - a) / SR / .05)
        if d > .3:
            vibrato[a:b] = np.clip((x - wait) / .25, 0, 1)
    pitch = smooth(pitch, glide * SR)
    amp = smooth(amp, .004 * SR)
    pitch = pitch + vib * smooth(vibrato, .03 * SR) * np.sin(TAU * rate * t + R.uniform(0, 6))
    return t0, pitch, amp, on


def phrases(notes, gap=.25):
    out = []
    for x in notes:
        if out and x[0] - (out[-1][-1][0] + out[-1][-1][1]) < gap:
            out[-1].append(x)
        else:
            out.append([x])
    return out


def drift(n, cents, slow=.5):
    """nessuno è intonato alla perfezione: una deriva lenta, in semitoni"""
    k = max(4, int(n / SR / slow) + 3)
    return np.interp(np.linspace(0, k - 1, n), np.arange(k), R.normal(0, cents / 100, k))


# ------------------------------------------------------------ gli strumenti
def clarinet(tr, notes, g=.3, pan=-.08):
    """canna chiusa: quasi solo armoniche dispari, più scuro in basso, un soffio d'aria"""
    for ph in phrases(notes):
        t0, p, a, on = curves(ph, attack=.035, dip=.3, vib=.13, rate=5.1)
        f = hz(p + drift(len(p), 3))
        w = TAU * np.cumsum(f) / SR
        hi = np.clip((p - 64) / 16, 0, 1)
        y = np.zeros(len(p))
        for k, h in ((1, 1), (2, .05), (3, .52), (4, .07), (5, .3), (6, .06), (7, .17), (8, .05), (9, .1), (11, .06), (13, .03)):
            tame = (1 - .45 * hi) if k % 2 and k > 1 else 1 + 1.6 * hi
            y += h * tame * np.sin(k * w) * np.clip(a, 0, 1.3) ** (1 + .13 * (k - 1))
        air = filt(R.normal(0, 1, len(p)), 'bandpass', (1800, 5200)) * a * (.018 + .05 * on)
        tr.put(t0, y * .6 + air, g, pan)


def strings(tr, notes, g=.12, octave=True, soft=1.0, width=.8):
    """la sezione: otto archi, ognuno col suo vibrato e la sua intonazione"""
    for ph in phrases(notes):
        st = R.integers(1 << 31)
        out = None
        for i in range(8):
            low = octave and i >= 5
            t0, p, a, _ = curves(ph, glide=.02 + .004 * i, attack=.07 / soft ** .5 + .006 * i, release=.13, dip=.3, vib=.2, rate=5.2 + .17 * i, wait=.1)
            y = saw(hz(p - (12 if low else 0) + drift(len(p), 7)), R.random()) * a
            if out is None:
                out = np.zeros((len(p), 2))
            x = (i / 7 * 2 - 1) * width
            out += np.stack([y * np.cos((x + 1) * np.pi / 4), y * np.sin((x + 1) * np.pi / 4)], 1) * (.6 if low else 1)
        for c in (0, 1):
            y = filt(filt(out[:, c], 'highpass', 220), 'lowpass', 5200 * soft)
            out[:, c] = y + .5 * filt(y, 'bandpass', (900, 1700), 1)  # la cassa di legno
        tr.put(t0, out, g)


VOW = [(760, 90, 1), (1220, 110, .55), (2700, 170, .22), (3500, 220, .1)]
ELL = [(370, 70, 1), (1150, 130, .18), (2600, 200, .08)]


def formants(y, bank):
    return sum(g * filt(y, 'bandpass', (f - bw, f + bw), 1) for f, bw, g in bank)


def choir(tr, notes, g=.2):
    """«la la la»: tre donne, e tre uomini un'ottava sotto. La elle è un attimo di bocca chiusa a ogni nota"""
    for ph in phrases(notes):
        for i in range(6):
            man = i >= 3
            t0, p, a, on = curves(ph, glide=.018, attack=.05, release=.09, dip=.42, vib=.24, rate=5.5 + .2 * i, wait=.16)
            src = saw(hz(p - (12 if man else 0) + drift(len(p), 8)), R.random()) + .03 * R.normal(0, 1, len(p))
            src = filt(src, 'lowpass', 3000, 1)
            shut = np.clip(on * 1.5, 0, 1)
            y = (formants(src, VOW) * (1 - shut) + .8 * formants(src, ELL) * shut) * a
            late = R.uniform(0, .018)
            tr.put(t0 + late, y, g * (.8 if man else 1), (-.7, 0, .7, -.4, .1, .45)[i])


def brass(tr, t, d, midis, g=.16, fall=False):
    """colpo di fiati: più si soffia più è chiaro"""
    n = n_(d + .12)
    x = np.arange(n) / SR
    env = np.clip(x / .018, 0, 1) * (.72 + .28 * np.exp(-x / .09)) * np.clip((d + .08 - x) / .08, 0, 1)
    for i, m in enumerate(midis):
        for det in (-.05, .05):
            p = m + det + .5 * -np.exp(-x / .02) - (5 * np.clip((x - d * .55) / d, 0, 1) if fall else 0)
            y = saw(hz(p), R.random()) * env
            y = filt(y, 'lowpass', 1500) * (1 - env * .7) + filt(y, 'lowpass', 4600) * env * .7
            tr.put(t + R.uniform(0, .008), filt(y, 'highpass', 250), g / len(midis) ** .5, (i - 1) * .3 + .2)


def trumpet(tr, notes, g=.13, pan=.25):
    for ph in phrases(notes):
        t0, p, a, on = curves(ph, glide=.01, attack=.022, release=.05, dip=.5, vib=.2, rate=5.6, wait=.22)
        y = saw(hz(p + drift(len(p), 4)))
        b = np.clip(a * .75 + .25 * on, 0, 1)
        y = (filt(y, 'lowpass', 1500) * (1 - b) + filt(y, 'lowpass', 4300) * b) * a
        tr.put(t0, filt(y, 'highpass', 300) + .35 * filt(y, 'bandpass', (1100, 1700), 1), g, pan)


def accordion(tr, notes, g=.13, pan=.12, chords_=False):
    """tre ance per nota, le due di lato appena stonate: il tremolo da matrimonio"""
    for ph in ([[x] for x in notes] if chords_ else phrases(notes)):
        t0, p, a, _ = curves(ph, glide=.003, attack=.03, release=.045, dip=.3, vib=0)
        t = np.arange(len(p)) / SR
        bellows = 1 + .06 * np.sin(TAU * .9 * t + R.uniform(0, 6))
        for det, gg, x in ((0, 1, 0), (.13, .7, .35), (-.11, .7, -.35)):
            w = saw(hz(p + det), R.random())
            y = .6 * w + .4 * np.sign(w) * np.abs(w) ** .5
            y = filt(filt(y, 'highpass', 260), 'lowpass', 3800) * a * bellows
            tr.put(t0, y, g * gg, pan + x)


_plucks = {}


def pluck(m, d, bright=.5, pick=.18, seed=0):
    """corda pizzicata (Karplus-Strong)"""
    key = (m, round(d, 3), bright, seed)
    if key not in _plucks:
        L = SR / float(hz(m)) - .5
        N = int(L)
        n = n_(d)
        r = np.random.default_rng(100 + m * 7 + seed)
        e = filt(r.uniform(-1, 1, N), 'lowpass', 1200 + 9000 * bright, 1)
        q = max(1, int(N * pick))
        e = e - np.roll(e, q)
        y = np.zeros(n)
        prev = e - e.mean()
        k = 0
        damp = .996 if m < 55 else .992
        while k < n:
            y[k:k + N] = prev[:max(0, min(N, n - k))]
            nx = damp * (.5 * prev + .5 * np.roll(prev, 1))
            prev = nx
            k += N
        # l'altezza giusta: la corda è lunga un numero intero di campioni, si riallunga
        ratio = float(hz(m)) / (SR / (N + .5))
        y = np.interp(np.arange(n) * ratio, np.arange(n), y, right=0)
        y *= np.clip((d - np.arange(n) / SR) / .02, 0, 1)
        _plucks[key] = y / (np.abs(y).max() + 1e-9)
    return _plucks[key]


def bass(tr, t, m, d, v=1.0, g=.4):
    y = pluck(m, d + .02, .35, .12)
    x = np.arange(len(y)) / SR
    low = np.sin(TAU * float(hz(m)) * x) * np.exp(-x / .5) * np.clip(x / .006, 0, 1) * np.clip((d - x) / .02, 0, 1)
    # un po' di saturazione: su un altoparlante piccolo il basso si sente dalle armoniche
    tr.put(t, np.tanh((y * .8 + low * .75) * 1.7) * .7, g * v)


def epiano(tr, t, midis, d, v=1.0, g=.07, trem=True):
    x = np.arange(n_(d + .25)) / SR
    env = np.exp(-x / 1.1) * np.clip(x / .003, 0, 1) * np.clip((d + .2 - x) / .2, 0, 1)
    y = 0
    for m in midis:
        f = float(hz(m))
        y = y + np.sin(TAU * f * x + 1.1 * v * np.exp(-x / .35) * np.sin(TAU * f * x)) + .12 * np.sin(TAU * f * 14 * x) * np.exp(-x / .035)
    y = y * env
    s = .28 * np.sin(TAU * 5.3 * (x + t)) if trem else 0
    tr.put(t, np.stack([y * (1 + s), y * (1 - s)], 1), g * v)


def bell(tr, t, m, v=1.0, g=.05):
    x = np.arange(n_(1.3)) / SR
    f = float(hz(m))
    y = np.sin(TAU * f * x) * np.exp(-x / .4) + .35 * np.sin(TAU * f * 2.76 * x) * np.exp(-x / .12) + .15 * np.sin(TAU * f * 5.4 * x) * np.exp(-x / .04)
    tr.put(t, y, g * v, .4)


def kit():
    T = lambda s: np.arange(n_(s)) / SR
    nz = lambda s: R.normal(0, 1, n_(s))
    k = {}
    x = T(.32)
    k['kick'] = np.tanh(1.6 * np.sin(TAU * np.cumsum(52 + 110 * np.exp(-x / .022)) / SR) * np.exp(-x / .11)) + .25 * filt(nz(.32), 'bandpass', (1800, 5000)) * np.exp(-x / .006)
    x = T(.3)
    k['snare'] = [(.7 * np.sin(TAU * 188 * x) * np.exp(-x / .055) + .4 * np.sin(TAU * 331 * x) * np.exp(-x / .03)
                   + .62 * filt(nz(.3), 'bandpass', (1100, 7500)) * np.exp(-x / .085)) for _ in range(4)]
    k['ghost'] = [y * np.exp(-x / .05) for y in k['snare']]
    metal = lambda s: filt(sum(np.sign(np.sin(TAU * f * T(s) + R.uniform(0, 6))) for f in (2453, 3174, 3961, 4567, 5398, 6620)) / 6 + .5 * nz(s), 'highpass', 6500)
    k['hat'] = [metal(.09) * np.exp(-T(.09) / .02) for _ in range(4)]
    k['open'] = [metal(.3) * np.exp(-T(.3) / .1) * np.clip((.27 - T(.3)) / .03, 0, 1) for _ in range(3)]
    k['crash'] = filt(metal(2.6) + nz(2.6), 'highpass', 3200) * np.exp(-T(2.6) / .7)
    k['tamb'] = [filt(nz(.14), 'bandpass', (6000, 11000)) * np.exp(-T(.14) / .035) * (1 + .6 * np.sin(TAU * 41 * T(.14))) for _ in range(4)]
    tom = lambda f: (np.sin(TAU * np.cumsum(f * (1 + .5 * np.exp(-T(.4) / .04))) / SR) + .12 * nz(.4)) * np.exp(-T(.4) / .13)
    k['tom'] = [tom(f) for f in (210, 165, 125, 92)]
    k['clap'] = sum(np.pad(filt(nz(.2), 'bandpass', (900, 4200)) * np.exp(-T(.2) / .04), (n_(d), n_(.03) - n_(d))) for d in (0, .011, .023))
    return k


# ------------------------------------------------------------ l'arrangiamento
def voicing(pcs, prev, lo=57, hi=74, n=4):
    """le note dell'accordo più vicine a quelle di prima, così le mani non saltano"""
    pool = [m for m in range(lo, hi) if m % 12 in pcs]
    if prev is None:
        prev = [60, 65, 69, 72][:n]
    best, cost = None, 1e9
    for i in range(len(pool) - n + 1):
        v = pool[i:i + n]
        c = sum(abs(a - b) for a, b in zip(v, prev))
        if c < cost:
            best, cost = v, c
    return best


def near(pc, m):
    return min((x for x in range(24, 108) if x % 12 == pc % 12), key=lambda x: abs(x - m))


def render():
    bars = sum(len(c.split()) for _, _, c, _, _ in FORM)
    total = bars * BAR + 3.5
    names = 'clar arch coro fiati fisa basso piano chit camp batt cassa'.split()
    T = {k: Track(total) for k in names}
    K = kit()
    hum = lambda s=.004: float(np.clip(R.normal(0, s), -.009, .009))
    pick = lambda xs: xs[R.integers(len(xs))]
    marks, bar0, prev = [], 0, None
    all_ch = []
    for _, _, c, tr, _ in FORM:
        all_ch += [((a + tr) % 12, tuple((p + tr) % 12 for p in ps), (b + tr) % 12) for a, ps, b in chords(c)]

    for si, (name, mel, cs, tr, lev) in enumerate(FORM):
        t0 = bar0 * BAR
        marks.append((name, t0))
        n = len(cs.split())
        raw = [(s, d, m + tr, o) for s, d, m, o in parse(mel)] if mel else []

        def line(up=0, v=1.0, late=.006, legato=.97, orn=False):
            out = []
            for s, d, m, o in raw:
                t, dur = t0 + s * S16 + late + hum(.003), d * S16 * (legato if d > 2 else .93)
                acc = v * (1.06 if s % 8 == 0 else .92 if s % 4 else .98) * (1 + (m - 72) * .006)
                if o and orn:  # il mordente di qui: la nota, quella sopra, e giù
                    out += [(t, .06, m + up, acc * .9), (t + .06, .06, m + up + (1 if (m - tr) % 12 in (9, 4, 1) else 2), acc * .9)]
                    t, dur = t + .12, dur - .12
                out.append((t, dur, m + up, acc))
            return out

        # ---- chi canta
        if name == 'strofa':
            clarinet(T['clar'], line(orn=True))
        if name == 'strofa2':
            clarinet(T['clar'], line(orn=True, v=1.05))
        if name == 'strofa3':
            accordion(T['fisa'], line(orn=True), g=.145)
            # il clarinetto gli va dietro una terza (o una quarta) sopra, con note dell'accordo
            out = []
            for t, d, m, v in line(late=.012):
                pcs = all_ch[min(bar0 + int((t - t0) / BAR), len(all_ch) - 1)][1]
                scale = {(k + tr) % 12 for k in (0, 2, 4, 5, 7, 9, 10)} | ({(1 + tr) % 12} if (1 + tr) % 12 in pcs else set())
                if (1 + tr) % 12 in pcs:
                    scale.discard(tr % 12)
                step = [x for x in range(m + 3, m + 6) if x % 12 in (pcs if d > .3 else scale)]
                out.append((t, d, step[0] if step else m + 12, v * .8))
            clarinet(T['clar'], out, g=.17, pan=-.35)
        if name == 'salita':
            strings(T['arch'], line(v=.9), g=.105, soft=.85)
            clarinet(T['clar'], line(v=.85), g=.2)
        if name == 'coro':
            strings(T['arch'], line(), g=.12)
            choir(T['coro'], line(late=.012), g=.24)
            trumpet(T['fiati'], line(v=.9), g=.085 if tr == 0 else .11)
            for s, d, m, _ in raw:
                if d >= 4:
                    bell(T['camp'], t0 + s * S16, m + 12, .8)
        if name == 'stacco':
            accordion(T['fisa'], line(orn=True, v=.95), g=.14)
        if name == 'riff':
            strings(T['arch'], line(legato=.8), g=.125)
            strings(T['arch'], line(up=12, legato=.8), g=.04, octave=False)
            trumpet(T['fiati'], line(v=.8, legato=.75), g=.06)

        # ---- l'accompagnamento, battuta per battuta
        guide = 74 + tr
        guides = []
        for b in range(n):
            t = t0 + b * BAR
            root, pcs, low = all_ch[bar0 + b]
            nxt = all_ch[min(bar0 + b + 1, len(all_ch) - 1)]
            v4 = voicing(pcs, prev)
            prev = v4
            last = b == n - 1
            at = lambda s: t + s * S16 + hum()
            if name == 'fine':
                if b == 0:
                    # tre colpi e l'accordo che resta
                    for s in (0, 6, 12):
                        brass(T['fiati'], t + s * S16, .2, [x + 12 for x in v4[:3]], .2)
                        bass(T['basso'], t + s * S16, near(root, 38), .22, 1.1)
                        T['cassa'].put(t + s * S16, K['kick'], .5)
                        T['batt'].put(t + s * S16, K['snare'][0], .4)
                    for q, f in enumerate((0, 0, 1, 2)):
                        T['batt'].put(t + (13 + q * .75) * S16, K['tom'][f], .3, q * .2 - .3)
                else:
                    hold = 2.6
                    fade = [(t, hold, m, .9) for m in (near(root, 74), near(pcs[1], 79), near(pcs[2], 83))]
                    for x in fade:
                        strings(T['arch'], [x], g=.07)
                    choir(T['coro'], [(t, hold * .8, near(root, 74), 1)], g=.2)
                    brass(T['fiati'], t, 1.1, [x + 12 for x in v4[:3]], .16, fall=True)
                    bass(T['basso'], t, near(root, 33) + 12, 2.4, 1.2)
                    epiano(T['piano'], t, v4 + [near(root, 86)], 2.6, 1, .09)
                    T['cassa'].put(t, K['kick'], .55)
                    T['batt'].put(t, K['crash'], .22, -.3)
                    for q in range(8):
                        bell(T['camp'], t + q * S16 * 1.5, near(pcs[q % 3], 78 + q * 3), .7)
                continue

            big = name in ('coro', 'riff')
            hush = name == 'stacco'

            # basso
            lowest = near(low, 38)
            to = near(nxt[2], lowest)
            app = to + (1 if to < lowest else -1) if to != lowest else lowest + 7
            if hush:
                bass(T['basso'], at(0), lowest, S16 * 11, .85)
                bass(T['basso'], at(12), near((root + 7) % 12, lowest), S16 * 3.6, .65)
            elif big:
                fifth = near((root + 7) % 12, lowest + 7) if low == root else lowest + 12
                pat = [(0, lowest, 1.8), (2, lowest + 12, 1.2), (4, lowest, 1.6), (6, lowest + 12, 1.2), (8, lowest, 1.8), (10, fifth, 1.4), (12, lowest + 12, 1.6), (14, app, 1.7)]
                for s, m, d in pat:
                    bass(T['basso'], at(s), m, d * S16, 1.05 if s % 4 == 0 else .82)
            else:
                pat = [(0, lowest, 5), (6, lowest, 1.7), (8, near((root + 7) % 12, lowest + 5), 3.4), (12, lowest + 12 if b % 2 else lowest, 1.7), (14, app, 1.8)]
                for s, m, d in pat:
                    bass(T['basso'], at(s), m, d * S16, .95 if s in (0, 8) else .75)

            # piano elettrico: accordi in levare, arpeggi nello stacco
            if hush:
                for i, s in enumerate(range(0, 16, 2)):
                    epiano(T['piano'], at(s), [(v4 + [v4[0] + 12, v4[1] + 12])[(0, 2, 3, 4, 5, 4, 3, 2)[i]]], S16 * 4, .8, .1)
            elif not big:
                for s, d in ((0, 5), (6, 5), (12, 3)) if b % 2 == 0 else ((0, 3), (4, 2), (6, 6), (14, 2)):
                    epiano(T['piano'], at(s), v4, d * S16, .8 if s else 1, .05)
            else:
                for s, d in ((2, 2), (6, 2), (10, 2), (14, 2)):
                    epiano(T['piano'], at(s), v4, d * S16, .9, .045)

            # chitarra: grattata coi sedicesimi smorzati
            if not hush:
                for s in range(16):
                    ring = s in ((4, 12, 7, 15) if big else (4, 12))
                    ghost = s in (2, 5, 10, 13, 14) if big else s in (6, 10, 14)
                    if not ring and not ghost:
                        continue
                    for i, m in enumerate(v4[-3:]):
                        y = pluck(m + 12, .16 if ring else .045, .75, .1, i)
                        T['chit'].put(at(s) + i * .005, y, (.075 if ring else .04), -.55)

            # gli archi sotto la strofa: una voce che scende piano, sulle note che dicono l'accordo
            if name in ('strofa2', 'strofa3') or hush:
                cand = [m for m in range(guide - 5, guide + 2) if m % 12 in pcs[1:]] or [near(pcs[1], guide)]
                guide = cand[-1]
                if hush:
                    for m in (guide, near(pcs[0], guide - 5)):
                        guides.append((t, BAR * .99, m, .7))
                else:
                    guides.append((t + S16 * 2, BAR * .84, guide, .75))
                if guide < 66 + tr:
                    guide += 9

            # fiati: risposte
            hi3 = [m + 12 for m in v4[:3]]
            if name == 'riff':
                if b % 2 == 1 and not last:
                    for s, d in ((0, 1.5), (3, 1.5), (6, 3), (12, 1.4), (14, 1.4)):
                        brass(T['fiati'], at(s), d * S16, hi3, .19)
                if last:
                    brass(T['fiati'], at(0), S16 * 3, hi3, .21)
                    brass(T['fiati'], at(4), S16 * 1.6, hi3, .19)
            elif name == 'coro' and b in (3, 7):
                for s, d in ((6, 1.5), (8, 1.5), (10, 3)):
                    brass(T['fiati'], at(s), d * S16, hi3, .16)
            elif name == 'strofa3' and b in (3, 7):
                for s, d in ((8, 1.3), (11, 1.3), (14, 1.3)):
                    brass(T['fiati'], at(s), d * S16, hi3, .12)
            elif name == 'salita' and b >= 4:
                brass(T['fiati'], at(0), BAR * .8, [m for m in hi3], .035 + .02 * (b - 4))

            # la rincorsa degli archi verso il ritornello
            if name == 'salita' and last:
                run = [0, 1, 4, 5, 7, 8, 10, 12]
                strings(T['arch'], [(t + (8 + i) * S16 * 1.0, S16 * .95, 69 + tr + k, .6 + .05 * i) for i, k in enumerate(run)], g=.11)

            # batteria
            d = T['batt']
            fill = last and name not in ('stacco',)
            if hush:
                for s in (4, 12):
                    d.put(at(s), pick(K['tamb']), .09, .3)
                if b >= 4:
                    for s in range(0, 16, 2):
                        d.put(at(s), pick(K['hat']), .06 + .03 * (s % 4 == 2), .25)
                if last:
                    for i in range(8):
                        d.put(at(i), pick(K['snare']), .12 + .035 * i)
                    d.put(at(8), pick(K['snare']), .42)
                    T['cassa'].put(t + 8 * S16, K['kick'], .5)
                    for i in range(4):
                        d.put(at(12 + i), K['tom'][i], .3, i * .25 - .35)
                continue
            beats = (0, 4, 8, 12) if name != 'strofa' else (0, 7, 8)
            if name == 'riff' and last:
                beats = (0, 4)
            for s in beats:
                T['cassa'].put(t + s * S16, K['kick'], .5 if s != 7 else .3)
            stop = name == 'riff' and last
            if not stop:
                for s in (4, 12):
                    if not (fill and s == 12):
                        d.put(at(s), pick(K['snare']), .36 + .06 * big)
                        if big:
                            d.put(at(s), K['clap'], .1, .15)
                for s in ((7, 9, 15) if big else (10,)):
                    if not (fill and s > 11):
                        d.put(at(s), pick(K['ghost']), .07)
                for s in range(16):
                    if big or name == 'salita':
                        if s % 4 == 2:
                            d.put(at(s), pick(K['open']), .13, .25)
                        elif s % 4 != 3 or s in (7, 15):
                            d.put(at(s), pick(K['hat']), .1 if s % 4 == 0 else .065, .25)
                    elif s % 2 == 0:
                        d.put(at(s), pick(K['hat']), .11 if s % 4 == 0 else .07, .25)
                if name == 'coro':
                    for s in range(0, 16, 2):
                        d.put(at(s), pick(K['tamb']), .05 + .05 * (s % 4 == 2), -.35)
            if name == 'salita' and last:
                for i in range(8, 16):
                    d.put(at(i), pick(K['snare']), .12 + .035 * (i - 8))
            elif stop:
                for i, (s, q) in enumerate(((8, 0), (9, 0), (10, 1), (11, 1), (12, 2), (13, 2), (14, 3), (15, 3))):
                    d.put(at(s), K['tom'][q], .2 + .02 * i, q * .25 - .35)
            elif fill:
                for s, q in ((12, 0), (13, 0), (14, 1), (15, 2)):
                    d.put(at(s), K['tom'][q], .28, q * .3 - .3)
            elif b == 3 and n == 8:
                d.put(at(14), pick(K['snare']), .2)
                d.put(at(15), pick(K['snare']), .26)
            if b == 0 and name in ('coro', 'riff'):
                d.put(t, K['crash'], .2, -.35)
        if guides:
            if name == 'stacco':
                for k in (0, 1):
                    strings(T['arch'], guides[k::2], g=.045, soft=.7)
            else:
                strings(T['arch'], guides, g=.06, soft=.75)
        bar0 += n
    return T, marks, total


# ------------------------------------------------------------ il banco
SEND = dict(clar=.3, arch=.3, coro=.38, fiati=.2, fisa=.24, basso=0, piano=.2, chit=.12, camp=.35, batt=.12, cassa=.02)
MIX = dict(clar=.52, arch=.95, coro=.9, fiati=1.5, fisa=1.0, basso=1.35, piano=1.35, chit=4.2, camp=2.2, batt=1.6, cassa=1.25)


def room():
    """la sala: un piatto da un secondo e mezzo"""
    x = np.arange(n_(1.9)) / SR
    ir = np.stack([R.normal(0, 1, len(x)) for _ in (0, 1)], 1)
    for c in (0, 1):
        ir[:, c] = filt(filt(ir[:, c], 'highpass', 350), 'lowpass', 5200, 1) * np.exp(-x / .3) * np.clip(x / .004, 0, 1)
    ir = np.concatenate([np.zeros((n_(.022), 2)), ir])
    return ir / np.sqrt((ir ** 2).sum(0))


def squeeze(y, thr, ratio, atk=.008, rel=.16):
    """compressore uguale sui due lati"""
    lev = np.sqrt(smooth((y ** 2).mean(1), .012 * SR) + 1e-12)
    step = 32
    l = 20 * np.log10(lev[::step] + 1e-9)
    want = np.minimum(0, (thr - l) * (1 - 1 / ratio))
    g, out = 0.0, np.empty(len(want))
    ka, kr = 1 - np.exp(-step / SR / atk), 1 - np.exp(-step / SR / rel)
    for i, w in enumerate(want):
        g += (w - g) * (ka if w < g else kr)
        out[i] = g
    return y * 10 ** (np.interp(np.arange(len(y)), np.arange(len(out)) * step, out) / 20)[:, None]


def mix(T, total, only=None):
    wet = sum(T[k].y * MIX[k] * SEND[k] for k in T if not only or k in only)
    dry = sum(T[k].y * MIX[k] for k in T if not only or k in only)
    ir = room()
    rev = np.stack([fftconvolve(wet[:, c], ir[:, c])[:len(dry)] for c in (0, 1)], 1)
    return dry + rev


def master(y):
    y = np.stack([filt(y[:, c], 'highpass', 32) for c in (0, 1)], 1)
    y = y / np.sqrt((y ** 2).mean()) * 10 ** (-17 / 20)
    y = squeeze(y, -18, 2)
    y = np.tanh(y * 1.5) / 1.5  # il nastro
    y = y / np.sqrt((y ** 2).mean()) * 10 ** (-17.5 / 20)
    # limitatore: guarda avanti di 4 ms
    peak = np.abs(y).max(1)
    g = np.minimum(1, .89 / np.maximum(peak, 1e-9))
    g = smooth(minimum_filter1d(g, n_(.008)), n_(.0015))
    y = y * g[:, None]
    end = n_(1.2)
    y[-end:] *= np.linspace(1, 0, end)[:, None] ** 1.5
    return y


if __name__ == '__main__':
    out = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(os.path.abspath(__file__)), 'estrada.mp3')
    T, marks, total = render()
    if os.environ.get('PISTE'):
        np.savez(os.environ['PISTE'], marks=np.array([m[1] for m in marks]), names=np.array([m[0] for m in marks]), **{k: v.y.astype('f4') for k, v in T.items()})
    y = master(mix(T, total))
    sf.write(out, y.astype('f4'), SR, format='MP3', subtype='MPEG_LAYER_III', bitrate_mode='VARIABLE', compression_level=.55)
    print(round(total, 1), 's', os.path.getsize(out) // 1024, 'KB', [(n, round(t, 1)) for n, t in marks])
