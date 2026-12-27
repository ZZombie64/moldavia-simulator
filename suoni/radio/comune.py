"""Attrezzi in comune per le canzoni della radio: l'orchestra dell'Estrada (estrada.py) e il banco degli effetti (kit.py).
Ogni canzone: python suoni/radio/NOME.py uscita.mp3"""
import os, sys
QUI = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [os.path.join(QUI, ".."), os.path.join(QUI, "..", "..", "client", "src", "audio", "musica")]
import numpy as np, soundfile as sf
import estrada as E, kit as K
from estrada import Track, hz, saw, filt, smooth, curves, phrases, drift, n_, SR, TAU, near, voicing, chords, clarinet, strings, choir, trumpet, brass, accordion, pluck, bass, bell
R = E.R
def seed(n):
    R.bit_generator.state = np.random.default_rng(n).bit_generator.state; K.seed(n); E._plucks.clear()
hum = lambda s=.004: float(np.clip(R.normal(0, s), -.01, .01))
pick = lambda xs: xs[R.integers(len(xs))]
def T(s): return np.arange(n_(s)) / SR

def fiddle(tr, notes, g=.2, pan=.2):
    """violino solo: arco che morde, cassa di legno, vibrato largo"""
    for ph in phrases(notes, .12):
        t0, p, a, on = curves(ph, glide=.014, attack=.03, release=.07, dip=.4, vib=.22, rate=6, wait=.12)
        y = saw(hz(p + drift(len(p), 6)), R.random()) + .05 * R.normal(0, 1, len(p)) * (.4 + on)
        y = filt(filt(y, 'highpass', 230), 'lowpass', 6500, 1)
        y = y * .5 + .9 * filt(y, 'bandpass', (420, 560), 1) + .8 * filt(y, 'bandpass', (900, 1250), 1) + .7 * filt(y, 'bandpass', (2300, 3200), 1)
        tr.put(t0, y * a, g, pan)

def solo_voice(tr, notes, g=.2, pan=0., vow='o', two=True):
    banks = {'o': [(440, 80, 1), (830, 110, .45), (2500, 180, .12), (3300, 220, .05)], 'a': E.VOW}
    for ph in phrases(notes):
        for i in range(2 if two else 1):
            t0, p, a, on = curves(ph, glide=.03, attack=.06, release=.12, dip=.3, vib=.2, rate=5.2 + .3 * i, wait=.25)
            s = filt(saw(hz(p + drift(len(p), 9)), R.random()) + .05 * R.normal(0, 1, len(p)), 'lowpass', 2800, 1)
            sh = np.clip(on * 1.4, 0, 1)
            tr.put(t0 + .012 * i, (E.formants(s, banks[vow]) * (1 - sh) + .7 * E.formants(s, E.ELL) * sh) * a, g, pan + (.35 * (2 * i - 1) if two else 0))

def tambal(tr, t, m, v=1., g=.1, pan=-.3, sec=.9):
    """corde martellate: due per nota, appena stonate"""
    x = T(sec); f = float(hz(m)); y = 0
    for k in range(1, 9):
        if f * k > 15000: break
        for d in (1, 1.0018): y = y + np.sin(TAU * f * k * d * np.sqrt(1 + .0004 * k * k) * x + k) * np.exp(-x * (3 + 1.5 * k)) / k ** .8
    y = (y + .5 * filt(R.normal(0, 1, len(x)), 'bandpass', (2000, 6000)) * np.exp(-x / .004)) * np.clip(x / .001, 0, 1) * np.clip((sec - x) / .05, 0, 1)
    tr.put(t, y, g * v, pan)

def tuba(tr, t, m, d, v=1., g=.4):
    x = T(d + .06); f = float(hz(m)) * (1 - .04 * np.exp(-x / .03)); ph = np.cumsum(f) / SR
    y = sum(np.exp(-(k - 1) / 3.2) * np.sin(TAU * k * ph + k * .7) for k in range(1, 12))
    tr.put(t, filt(y, 'lowpass', 1100) * np.clip(x / .02, 0, 1) * np.clip((d + .06 - x) / .06, 0, 1) * (.7 + .3 * np.exp(-x / .1)), g * v)

def shout(tr, t, word='hei', g=.3, n=4, base=150):
    vw = {'hei': [(0, 'e'), (.22, 'i')], 'oi': [(0, 'o'), (.2, 'i')], 'hop': [(0, 'o'), (.16, 'o')], 'opa': [(0, 'o'), (.15, 'o'), (.24, 'a')]}[word]
    sec = .2 if word == 'hop' else .4
    for i in range(n):
        f = base * (1 + .16 * i)
        y = K.voice(sec, [(0, f), (.08, f * 1.3), (sec, f * .85)], vw, rough=.35, tense=.8, breath=.2)
        tr.put(t + R.uniform(0, .02), y, g / n ** .5, (i / max(1, n - 1) * 2 - 1) * .7)

def chorus(tr, rate=.9, depth=.0022, base=.014, wet=.7):
    y = tr.y; i = np.arange(len(y)); out = y.copy()
    for c, ph in ((0, 0), (1, 1.6)):
        d = (base + depth * np.sin(TAU * rate * i / SR + ph)) * SR
        out[:, c] = y[:, c] + wet * np.interp(i - d, i, y[:, c])
    tr.y = out
def both(tr, fn): tr.y = np.stack([fn(tr.y[:, c]) for c in (0, 1)], 1)
def echo(tr, time, fb=.35, wet=.3, dark=3000):
    d, out, m = tr.y, tr.y.copy(), n_(time)
    for k in range(4):
        d = np.concatenate([np.zeros((m, 2)), d[:-m]])[:, ::-1]
        d = np.stack([filt(d[:, c], 'lowpass', dark, 1) for c in (0, 1)], 1)
        out += d * wet * fb ** k
    tr.y = out

def loud(y):
    """quanto suona forte dove suona (in dB): i pezzi di silenzio non contano"""
    h = SR // 5; m = (y[:len(y) // h * h] ** 2).mean(1).reshape(-1, h).mean(1)
    a = m[m > m.max() * .003]
    return 10 * np.log10(a.mean() + 1e-12)
def finish(stems, path, rms=-15., drive=1.5, tail=.4, fade=1.2, duck=None):
    """stems: nome -> (pista, dB voluti, quanto va nella sala)"""
    dry = wet = 0; rep = []
    for k, (tr, db, send) in stems.items():
        l = loud(tr.y)
        if l < -90: print('  VUOTA:', k); continue
        y = tr.y * 10 ** ((db - l) / 20)
        if duck is not None and k in duck[1]: y = y * duck[0][:len(y), None]
        dry = dry + y; wet = wet + y * send
    ir = E.room() * tail / .4
    y = dry + np.stack([E.fftconvolve(wet[:, c], ir[:, c])[:len(dry)] for c in (0, 1)], 1)
    y = np.stack([filt(y[:, c], 'highpass', 30) for c in (0, 1)], 1)
    y *= 10 ** (-17 / 20) / np.sqrt((y ** 2).mean()); y = E.squeeze(y, -18, 2)
    y = np.tanh(y * drive) / drive
    y *= 10 ** (rms / 20) / np.sqrt((y ** 2).mean())
    for _ in range(3):
        g = np.minimum(1, .8 / np.maximum(np.abs(y).max(1), 1e-9))
        y = y * smooth(E.minimum_filter1d(g, n_(.008)), n_(.0015))[:, None]
    e = n_(fade); y[-e:] *= np.linspace(1, 0, e)[:, None] ** 1.5
    sf.write(path, y.astype('f4'), SR, format='MP3', subtype='MPEG_LAYER_III', bitrate_mode='VARIABLE', compression_level=.2)
    print(os.path.basename(path), round(len(y) / SR, 1), 's', os.path.getsize(path) // 1024, 'KB')
def notes_of(mel):
    """(passo, durata, semitoni) da «7 - . 3»"""
    t = mel.split(); out = []
    for i, v in enumerate(t):
        if v in '-.': continue
        n = 1
        while i + n < len(t) and t[i + n] == '-': n += 1
        out.append((i, n, int(v)))
    return out
