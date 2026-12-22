# Il banco strumenti degli effetti sonori (effetti.py). Niente campioni presi da fuori: legno, vetro, lamiera, corde e gole sono modelli fisici
# semplici calcolati con numpy. Mono salvo dove è scritto. Si lancia con suoni/genera.py.
import numpy as np
from scipy import signal as sg

SR = 44100
TAU = 2 * np.pi
R = np.random.default_rng(1996)


def seed(n):
    # si riavvia lo stesso generatore: effetti.py ne tiene una copia (import *), uno nuovo non lo vedrebbe
    R.bit_generator.state = np.random.default_rng(n).bit_generator.state


def u(a, b):
    return float(R.uniform(a, b))


def n_(sec):
    return max(1, int(round(sec * SR)))


def T(sec):
    return np.arange(n_(sec)) / SR


def white(sec):
    return R.standard_normal(n_(sec)) * 0.33


def pink(sec):
    n = n_(sec)
    f = np.fft.rfftfreq(n, 1 / SR)
    x = np.fft.rfft(R.standard_normal(n)) / np.sqrt(np.maximum(f, 20))
    y = np.fft.irfft(x, n)
    return y / (np.std(y) + 1e-9) * 0.33


# ---- filtri
def _sos(kind, f, q=2):
    return sg.butter(q, np.clip(f, 10, SR * 0.48), kind, fs=SR, output='sos')


def lp(x, f, o=2):
    return sg.sosfilt(_sos('low', f, o), x, axis=0)


def hp(x, f, o=2):
    return sg.sosfilt(_sos('high', f, o), x, axis=0)


def bp(x, a, b, o=2):
    return sg.sosfilt(_sos('band', [max(15, a), min(SR * 0.47, b)], o), x, axis=0)


def res(x, f, q, g=1.0):
    """una risonanza (picco) sommata al suono"""
    b, a = sg.iirpeak(min(f, SR * 0.47), q, fs=SR)
    return x + g * sg.lfilter(b, a, x)


def sweep_lp(x, f0, f1, dur=None, order=2, block=128, curve=1.0):
    """passa-basso che si muove: f0 -> f1 in `dur` secondi"""
    n = len(x)
    d = n if dur is None else n_(dur)
    out = np.empty(n)
    z = np.zeros((order // 2 + order % 2, 2))
    for i in range(0, n, block):
        k = min(1.0, i / d) ** curve
        s = _sos('low', f0 * (f1 / f0) ** k, order)
        out[i:i + block], z = sg.sosfilt(s, x[i:i + block], zi=z)
    return out


# ---- inviluppi
def dec(sec, tau, att=0.001):
    t = T(sec)
    return np.minimum(1, t / max(att, 1e-5)) * np.exp(-t / tau)


def adsr(sec, a, d, s, r):
    t = T(sec)
    e = np.where(t < a, t / max(a, 1e-5), s + (1 - s) * np.exp(-(t - a) / max(d, 1e-5)))
    return e * np.clip((sec - t) / max(r, 1e-5), 0, 1)


def pts(sec, *p):
    """una spezzata: (tempo, valore), ..."""
    return np.interp(T(sec), [q[0] for q in p], [q[1] for q in p])


def fade(x, a=0.002, b=0.01):
    x = np.array(x, float)
    na, nb = min(len(x), n_(a)), min(len(x), n_(b))
    sh = (-1,) + (1,) * (x.ndim - 1)
    x[:na] *= np.linspace(0, 1, na).reshape(sh)
    x[-nb:] *= np.linspace(1, 0, nb).reshape(sh)
    return x


# ---- mescolare
def mix(sec, *parts):
    """(tempo, suono, volume), ...: mono"""
    out = np.zeros(n_(sec))
    for t, x, g in parts:
        i = n_(t) if t > 0 else 0
        m = min(len(x), len(out) - i)
        if m > 0:
            out[i:i + m] += x[:m] * g
    return out


def norm(x, peak=0.9):
    return x * (peak / (np.max(np.abs(x)) + 1e-9))


def sat(x, d=1.5):
    return np.tanh(x * d) / np.tanh(d)


def comp(x, th=0.25, ratio=4.0, att=0.004, rel=0.12):
    """compressore a inviluppo (sul mono della somma)"""
    m = np.abs(x if x.ndim == 1 else x.mean(axis=1))
    hop = 64
    k = len(m) // hop + 1
    pk = np.pad(m, (0, k * hop - len(m))).reshape(k, hop).max(axis=1)
    a, r = np.exp(-hop / SR / att), np.exp(-hop / SR / rel)
    e, env = 0.0, np.empty(k)
    for i, v in enumerate(pk):
        e = v + (e - v) * (a if v > e else r)
        env[i] = e
    g = np.where(env > th, (th / np.maximum(env, 1e-9)) ** (1 - 1 / ratio), 1.0)
    g = np.interp(np.arange(len(m)), np.arange(k) * hop, g)
    return x * (g if x.ndim == 1 else g[:, None])


# ---- corpi che suonano
def modal(sec, modes, att=0.0004, spread=0.0):
    """un corpo colpito: (frequenza, smorzamento in s, forza)"""
    t = T(sec)
    y = np.zeros(len(t))
    for f, tau, a in modes:
        f *= 1 + u(-spread, spread)
        if f < SR * 0.45:
            y += a * np.sin(TAU * f * t + u(0, 0.6)) * np.exp(-t / tau)
    return y * np.minimum(1, t / att)


def plate(f0, n, tau, tilt=0.6, inh=1.0):
    """i modi sparsi di una lastra (lamiera, vetro): fitti e non armonici"""
    f = f0 * (1 + np.sort(R.uniform(0, n * inh, n)))
    return [(v, tau * u(0.5, 1.3) * (f0 / v) ** 0.45, u(0.4, 1) * (f0 / v) ** tilt) for v in f]


def bar(f0, tau, n=5, tilt=0.8):
    """una barra libera (chiave, bossolo, moneta)"""
    r = [1, 2.756, 5.404, 8.933, 13.34][:n]
    return [(f0 * k, tau / k ** 0.6, 1 / k ** tilt) for k in r]


def click(sec=0.004, f=3000, g=1.0):
    x = white(sec + 0.01)
    return hp(x * dec(sec + 0.01, sec / 2, 0.0001), f) * g


def grains(sec, rate, f, q, tau, shape=None, spread=0.5):
    """una grandine di colpetti risonanti: ghiaia, cocci, carta. rate al secondo; shape: densità nel tempo (0-1)"""
    out = np.zeros(n_(sec) + n_(0.1))
    k = R.poisson(rate * sec)
    for t0 in R.uniform(0, sec, k):
        if shape is not None and R.random() > np.interp(t0, np.linspace(0, sec, len(shape)), shape):
            continue
        d = tau * u(0.5, 1.6)
        ff = f * (1 + u(-spread, spread))
        x = white(d * 5) * dec(d * 5, d, 0.0002)
        x = bp(x, ff / (1 + 1 / q), ff * (1 + 1 / q), 1)
        i = n_(t0)
        m = min(len(x), len(out) - i)
        out[i:i + m] += x[:m] * u(0.25, 1) ** 1.5
    return out[:n_(sec)]


def stick(sec, f0, f1, rough=0.35, body=((420, 8), (900, 9), (1700, 10))):
    """attrito a scatti (stick-slip): cardini, assi del parquet, gomme. La nota va da f0 a f1 e balbetta"""
    t = T(sec)
    f = f0 * (f1 / f0) ** (t / sec)
    slow = np.interp(t, np.linspace(0, sec, max(3, int(sec * 22))), R.uniform(-1, 1, max(3, int(sec * 22))))
    f = f * (1 + rough * 0.25 * slow)
    ph = np.cumsum(f) / SR
    saw = 2 * (ph % 1) - 1
    imp = np.diff(saw, prepend=saw[0]) < -1
    ex = imp * R.uniform(0.3, 1, len(t))
    ex = sg.lfilter([1], [1, -0.7], ex) + 0.02 * white(sec)
    y = np.zeros(len(t))
    for bf, q in body:
        b, a = sg.iirpeak(bf, q, fs=SR)
        y += sg.lfilter(b, a, ex)
    return norm(y, 0.8) * (0.65 + 0.35 * np.abs(slow))


def space(x, sec=0.35, tau=0.09, wet=0.22, dark=5000, pre=0.004, sd=3):
    """la stanza attorno al suono (mono): dà corpo, come un campione registrato"""
    r = np.random.default_rng(sd)
    n = n_(sec)
    ir = r.standard_normal(n) * np.exp(-np.arange(n) / SR / tau)
    ir[:n_(0.05)] *= 0.4
    for d in (0.007, 0.013, 0.021, 0.034):
        ir[n_(d)] += 6 * r.uniform(0.4, 1)
    ir = lp(hp(ir, 180), dark)
    ir /= np.sqrt(np.sum(ir ** 2)) + 1e-9
    y = sg.fftconvolve(np.concatenate([np.zeros(n_(pre)), x]), ir)
    m = len(x) + n
    return np.pad(x, (0, m - len(x))) + wet * y[:m]


# ---- la gola: impulsi delle corde vocali dentro tre-quattro risonanze che si muovono
VOW = {
    'a': (760, 1250, 2650, 3500), 'e': (480, 1850, 2550, 3500), 'i': (300, 2250, 3000, 3700),
    'o': (480, 850, 2500, 3400), 'u': (330, 700, 2300, 3300), 'E': (600, 1650, 2500, 3500),
    'm': (260, 1000, 2100, 3200), 'I': (380, 1500, 2300, 3300),
}


def voice(sec, f0, vowels, breath=0.12, rough=0.0, scale=1.0, tense=0.5, vib=(0, 0), amp=None):
    """f0: spezzata [(t, Hz)]; vowels: [(t, 'a')]; scale: lunghezza della gola (bambini > 1); tense: quanto è gridata"""
    t = T(sec)
    n = len(t)
    f = np.interp(t, [p[0] for p in f0], [p[1] for p in f0])
    f = f * (1 + vib[1] * np.sin(TAU * vib[0] * t))
    j = np.interp(t, np.linspace(0, sec, max(4, int(sec * 60))), R.standard_normal(max(4, int(sec * 60))))
    f = f * (1 + (0.006 + rough * 0.06) * j)
    ph = np.cumsum(f) / SR
    p = ph % 1
    oq = 0.68 - 0.3 * tense
    glot = np.where(p < oq, np.sin(np.pi * p / oq) ** 2, 0)
    src = np.diff(glot, prepend=0) * 22
    if rough:
        src *= 1 + rough * np.sign(np.sin(np.pi * ph)) * 0.8
    src += breath * white(sec) * (0.4 + glot)
    vt = [v[0] for v in vowels]
    F = np.array([VOW[v[1]] for v in vowels], float) * scale
    out = np.zeros(n)
    blk = 128
    z = [np.zeros(2) for _ in range(4)]
    gains = (1.0, 0.75, 0.45 + 0.3 * tense, 0.3 * tense + 0.1)
    bws = (90, 110, 160, 220)
    for i in range(0, n, blk):
        s = src[i:i + blk]
        for m in range(4):
            fc = min(np.interp(t[i], vt, F[:, m]), SR * 0.42)
            r = np.exp(-np.pi * bws[m] * scale / SR)
            c = 2 * r * np.cos(TAU * fc / SR)
            y, z[m] = sg.lfilter([1 - r], [1, -c, r * r], s, zi=z[m])
            out[i:i + blk] += y * gains[m]
    e = amp if amp is not None else adsr(sec, 0.02, 0.3, 0.8, min(0.12, sec / 3))
    return norm(hp(out, 90) * e, 0.85)


# ---- anelli senza cucitura: si lavora nel cerchio (FFT), così la fine combacia con l'inizio
def ring_filter(x, fn):
    f = np.fft.rfftfreq(len(x), 1 / SR)
    return np.fft.irfft(np.fft.rfft(x) * fn(f), len(x))


def band(f, a, b, s=2):
    return 1 / np.sqrt(1 + (a / np.maximum(f, 1)) ** (2 * s)) / np.sqrt(1 + (f / b) ** (2 * s))


def bell(f, c, q):
    return 1 / np.sqrt(1 + (q * (f / c - c / np.maximum(f, 1))) ** 2)


def ring_place(n, x, i):
    out = np.zeros(n)
    idx = (np.arange(len(x)) + i) % n
    np.add.at(out, idx, x)
    return out
