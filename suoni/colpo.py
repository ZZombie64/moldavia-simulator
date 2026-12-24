# Il rave del colpo in banca: python suoni/colpo.py  -> client/src/audio/musica/colpo-rave.mp3
# Dal 24 dicembre 2026 nel gioco c'è la versione di colpo_stadio.py, che usa i pezzi di questo file. Lanciando questo si rimette
# quella di prima: allora in heistMusic.ts RAVE_LEN torna 76.8 e RAVE 0.41.
# Un giro in la minore armonica (la, fa, re, mi) a 150 battute, scritto per il gioco: cassa dritta, basso in levare, linea acida
# e synth a sirena. Suona quando scatta l'allarme; prima c'è colpo-stealth.mp3, un file vero (client/src/audio/heistMusic.ts).
# Il file gira in tondo: PAD secondi in più per parte.
import os
import zlib

import soundfile as sf

from kit import *

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'client', 'src', 'audio', 'musica')
BAR = 1.6
S16 = BAR / 16
LEN = 48 * BAR
PAD = 0.5
hz = lambda m: 440 * 2 ** ((m - 69) / 12)

# la melodia, quattro battute da sedici sedicesimi (note midi, 0 tace)
TUNE = [[69, 0, 72, 0, 76, 0, 0, 77, 0, 76, 0, 72, 0, 71, 0, 68],
        [69, 0, 72, 0, 77, 0, 0, 79, 0, 77, 0, 72, 0, 69, 0, 72],
        [74, 0, 77, 0, 81, 0, 0, 80, 0, 77, 0, 74, 0, 72, 0, 71],
        [71, 0, 76, 0, 80, 0, 0, 81, 0, 80, 0, 77, 0, 76, 0, 74]]
ROOT = [45, 41, 38, 40]
CHORD = [(57, 60, 64), (57, 60, 65), (57, 62, 65), (56, 59, 64)]


def saw(f, sec, det=(0,), bend=0.0, lfo=(0, 0)):
    """denti di sega puliti: una tavola senza armoniche oltre i 14 kHz, una voce per ogni scordatura (centesimi)"""
    t = T(sec)
    ks = np.arange(1, max(2, int(14000 / f)) + 1)
    x = np.arange(2048) / 2048
    tab = sum(np.sin(TAU * k * x) / k for k in ks) * .6
    fr = f * 2 ** ((bend * np.exp(-t / .06) + lfo[1] * np.sin(TAU * lfo[0] * t)) / 12)
    y = np.zeros(len(t))
    for d in det:
        ph = np.cumsum(fr * 2 ** (d / 1200)) / SR + u(0, 1)
        y += np.interp(ph % 1, np.append(x, 1), np.append(tab, tab[0]))
    return y / len(det) ** .5


def gate(sec, a=.004, r=.03):
    t = T(sec)
    return np.clip(t / a, 0, 1) * np.clip((sec - t) / r, 0, 1)


class Bus:
    """una pista stereo che gira in tondo: quello che esce dalla fine rientra dall'inizio"""

    def __init__(self):
        self.x = np.zeros((n_(LEN), 2))

    def put(self, t, y, g=1.0, pan=0.0):
        i = (n_(t) if t > 0 else 0) % len(self.x)
        idx = (i + np.arange(len(y))) % len(self.x)
        a = (pan + 1) * np.pi / 4
        np.add.at(self.x, (idx, 0), y * g * np.cos(a) * 1.41)
        np.add.at(self.x, (idx, 1), y * g * np.sin(a) * 1.41)

    def echo(self, time, fb, wet, dark=3500):
        out = self.x.copy()
        d = self.x
        for k in range(1, 5):
            d = np.roll(d, n_(time), 0)[:, ::-1]
            out += np.stack([lp(d[:, c], dark) for c in (0, 1)], 1) * wet * fb ** (k - 1)
        self.x = out
        return self

    def hall(self, tau, wet, dark=4000):
        """coda: rumore che si spegne, diverso ai due lati"""
        m = len(self.x)
        for c in (0, 1):
            ir = lp(white(tau * 5), dark) * np.exp(-T(tau * 5) / tau)
            ir = np.pad(ir, (0, m - len(ir))) / np.sqrt(np.sum(ir ** 2))
            self.x[:, c] += np.fft.irfft(np.fft.rfft(self.x[:, c]) * np.fft.rfft(ir), m) * wet
        return self


# ---------------------------------------------------------------- rave: vi hanno visti
def kick():
    # la coda scende a 52 Hz e dura: è lei che si sente nella pancia
    t = T(.34)
    y = np.sin(TAU * np.cumsum(52 + 190 * np.exp(-t / .012) + 80 * np.exp(-t / .055)) / SR) * np.exp(-t / .17)
    return sat(y * 1.8 + .4 * hp(white(.34), 3000) * np.exp(-t / .003), 2.4) * gate(.34, .0005, .08)


def sub(f, sec, g=1.0):
    """il sotto: una nota tonda un'ottava sotto al basso, un po' sporca perché si senta anche dalle casse piccole"""
    t = T(sec)
    y = np.sin(TAU * f * t) + .55 * np.sin(TAU * f * 2 * t)
    return (sat(y * 1.3, 1.8) * .8 + .16 * lp(sat(y * 3, 3), 420)) * gate(sec, .008, .035) * g


def hoover(m, sec, g=1.0):
    """il synth a sirena dei rave: seghe scordate che cadono dentro la nota"""
    y = saw(hz(m), sec, (-22, -11, 0, 12, 24), -5, (5.6, .12)) + .7 * saw(hz(m - 12), sec, (-9, 9), -5)
    return res(lp(hp(y, 180), 6500), 1700, 1.6, .7) * gate(sec, .006, .05) * g


def acid(m, sec, cut, accent):
    y = saw(hz(m), sec)
    c = cut * (1.7 if accent else 1)
    out = np.zeros(len(y))
    for f0, w in ((c, np.exp(-T(sec) / .05)), (c * .45, 1 - np.exp(-T(sec) / .05))):
        out += res(lp(y, f0 * 1.2), f0, 9, 1.9) * w
    return sat(out * 1.3, 2) * gate(sec, .002, .02) * (1.2 if accent else .85)


def reese(m, sec, cut, g=1.0):
    """il basso grosso: seghe scordate che si battono fra loro, col filtro che si apre e si chiude (cut: un valore per campione)"""
    y = saw(hz(m), sec, (-17, -6, 6, 17)) + .6 * saw(hz(m + 12), sec, (-11, 11))
    lo, hi = lp(y, 240), lp(y, 1500)
    return sat((lo * (1 - cut) + hi * cut) * 1.3, 2) * gate(sec, .004, .03) * g


def piano90(m, sec):
    """il pianoforte dei rave: secco, brillante, un po' scordato"""
    t = T(sec)
    y = sum(np.sin(TAU * hz(m) * k * (1 + d) * t) * np.exp(-t * (3 + 1.6 * k)) / k ** .8 for k in range(1, 8) for d in (0, .003))
    return sat(y * .7, 1.5) * gate(sec, .001, .04)


def rave():
    # low: il sotto, a parte e al centro, così si alza senza impastare il resto
    drums, bass, lead, air, low = Bus(), Bus(), Bus(), Bus(), Bus()
    K = kick()
    clap = sum(np.roll(bp(white(.22), 900, 5200) * np.exp(-T(.22) / .045), n_(d)) for d in (0, .011, .021))
    hat = hp(white(.05), 8500) * np.exp(-T(.05) / .012)
    opn = hp(white(.16), 7000) * np.exp(-T(.16) / .06) * gate(.16)
    snare = (bp(white(.18), 600, 7000) * np.exp(-T(.18) / .05) + np.sin(TAU * 195 * T(.18)) * np.exp(-T(.18) / .04)) * .8
    crash = hp(white(2.2), 3500) * np.exp(-T(2.2) / .55)
    duck = np.ones(n_(LEN))
    LINE = [0, 0, 12, 0, 0, 10, 0, 12, 0, 3, 0, 12, 1, 0, 13, 12]
    for b in range(48):
        t, c = b * BAR, b % 4
        root = ROOT[c]
        stop = 16 <= b < 20  # lo stacco: via la cassa, sale tutto
        drop = 32 <= b < 40  # tace la melodia, comanda il basso
        end = b >= 40  # il finale: melodia, controcanto e pianoforte
        last = b % 8 == 7
        if b % 8 == 0:
            air.put(t, crash, .5)
        if b % 8 == 7:  # il piatto al contrario tira dentro la parte dopo
            air.put(t + BAR - 1.2, crash[:n_(1.2)][::-1] * gate(1.2, .01, .01), .4)
        if not stop:
            for q in range(4):
                at = t + q * .4
                if last and q == 3:
                    continue
                drums.put(at, K, .56)
                i = n_(at)
                m = min(n_(.3), len(duck) - i)
                duck[i:i + m] = np.minimum(duck[i:i + m], .28 + .72 * np.clip(T(.3)[:m] / .2, 0, 1) ** 1.4)
            for q in (1, 3):
                drums.put(t + q * .4, clap, .62)
            for q in range(4):
                drums.put(t + q * .4 + .2, opn, .6, .25)
            for i in range(16):
                drums.put(t + i * S16, hat, .5 if i % 2 else .28, -.4)
            if b >= 8:  # il breakbeat sotto
                for i, g in ((4, .3), (7, .16), (9, .14), (12, .3), (15, .2)):
                    drums.put(t + i * S16, snare, g * 1.5, -.1)
            if last:
                for i in range(12, 16):
                    drums.put(t + i * S16, snare, .32 + .06 * (i - 12))
            # basso in levare, che rimbalza
            for q in range(4):
                for i, o, g in ((2, 0, 1), (3, 12, .55)):
                    y = lp(saw(hz(root - 12 + 12 + o), .1, (0, 6)), 1100) + .8 * np.sin(TAU * hz(root) * T(.1))
                    bass.put(t + (q * 4 + i) * S16, sat(y, 1.6) * gate(.1, .003, .02), .24 * g)
                # il sotto riempie il buco fra una cassa e l'altra, e rimbalza sull'ultimo sedicesimo
                low.put(t + (q * 4 + 1) * S16, sub(hz(root - 12), S16 * 1.95), .43)
                low.put(t + (q * 4 + 3) * S16, sub(hz(root - 12), S16 * .95), .5)
            if drop:  # il basso grosso: note lunghe che ringhiano, ogni battuta con un passo diverso
                for i, k, o, rate in (((0, 6, 0, 2), (6, 4, 0, 4), (10, 6, 3, 4)), ((0, 6, 0, 2), (6, 6, 12, 3), (12, 4, 1, 4)))[b % 2]:
                    s = k * S16 * .96
                    bass.put(t + i * S16, reese(root + o, s, .5 - .5 * np.cos(TAU * rate * T(s) / (4 * S16))), .3)
            elif b >= 8:
                for i in (2, 6, 10, 14):
                    bass.put(t + i * S16, reese(root, S16 * 1.8, np.full(n_(S16 * 1.8), .25)), .13)
        else:
            y = lp(saw(hz(root), BAR, (-8, 8)), 700) * gate(BAR, .02, .1)
            bass.put(t, y, .3)
            low.put(t, sub(hz(root - 12), BAR), .46)
            n = [4, 4, 8, 16][b - 16]
            for i in range(n):
                drums.put(t + i * BAR / n, snare, .1 + .09 * (b - 16) + .1 * i / n)
        # la linea acida: il filtro si apre piano piano
        if b < 16 or b >= 24:
            for i, d in enumerate(LINE):
                if i in (4, 10) and b % 2:
                    continue
                cut = 420 + 1900 * (.5 - .5 * np.cos(TAU * (b * 16 + i) / 256))
                bass.put(t + i * S16, acid(root + 12 + d, S16 * .95, cut, i in (2, 7, 14)), .13 if drop else .2, .3)
        # il synth: colpi d'accordo, poi la melodia intera
        if 4 <= b < 8 or 12 <= b < 16:
            for i in (0, 3, 6, 10, 12):
                for m in CHORD[c]:
                    lead.put(t + i * S16, hoover(m, S16 * 1.6), .2, u(-.7, .7))
        if drop and b % 4 == 3:  # nel vuoto, solo la coda della melodia
            for i in range(8, 16):
                if TUNE[c][i]:
                    lead.put(t + i * S16, hoover(TUNE[c][i], S16 * 1.6), .3, .4 * (-1) ** i)
        if end:
            for i in (0, 3, 6, 8, 11, 14):
                for m in CHORD[c]:
                    lead.put(t + i * S16, piano90(m + 12, S16 * 2.4), .15, u(-.6, .6))
            for i in (4, 12):  # il controcanto, lungo, fra una frase e l'altra
                lead.put(t + i * S16, hoover(CHORD[c][1 if i == 4 else 2], S16 * 3.8), .2, .5 if i == 4 else -.5)
        if b >= 8 and b < 12 or b >= 16 and not drop:
            for i, m in enumerate(TUNE[c]):
                if m:
                    lead.put(t + i * S16, hoover(m, S16 * 1.75), .4 if not stop else .32, .3 * (-1) ** i)
                    if b >= 24:
                        lead.put(t + i * S16, hoover(m + 12, S16 * 1.5), .18, -.6 * (-1) ** i)
        if b in (3, 11, 23, 27, 31, 35, 43):  # la banda che grida
            y = sum(voice(.34, [(0, f), (.08, f * 1.3), (.34, f * .9)], [(0, 'e'), (.22, 'i')], rough=.4, tense=.8) for f in (150, 178, 205))
            air.put(t + 12 * S16, norm(y), .3)
        if b % 16 in (0, 8):  # la sirena, lunga, dietro a tutto
            sec = 4 * BAR
            f = 620 + 260 * np.sin(TAU * T(sec) / BAR)
            y = lp(np.sign(np.sin(TAU * np.cumsum(f) / SR)), 1800) * np.clip(T(sec), 0, 1) * np.clip(sec - T(sec), 0, 1)
            air.put(t, y, .035, .5)
    y = white(4 * BAR) * (T(4 * BAR) / (4 * BAR)) ** 2.2
    air.put(16 * BAR, bp(y, 900, 9000), .3)
    lead.echo(3 * S16, .4, .28, 5000).hall(.3, .16)
    air.hall(.7, .25)
    d = duck[:, None]
    # synth e rumori lasciano libero il fondo; il sotto si satura da solo, così esce anche dalle casse piccole
    for q in (lead, air):
        q.x = np.stack([hp(q.x[:, c], 190) for c in (0, 1)], 1)
    deep = np.tanh(low.x * 1.35) * d
    return drums.x + bass.x * d + deep + lead.x * (.35 + .65 * d) + air.x * (.5 + .5 * d)


def save(name, x, loud):
    # in tondo: un pezzo della fine davanti e uno dell'inizio in coda, così il giro si chiude dovunque lo si tagli
    p = n_(PAD)
    x = np.stack([hp(np.concatenate([x[-p:, c], x[:, c], x[:p, c]]), 28) for c in (0, 1)], 1)
    # i bassi più su di un bel gradino, frenati da soli prima di rientrare: spingono senza far abbassare il resto
    deep = np.stack([lp(x[:, c], 115) for c in (0, 1)], 1)
    ref = np.percentile(np.abs(x), 99.7)
    x = (x - deep) / ref * 1.12 + np.tanh(deep / ref * 1.9) * .92
    x = np.tanh(x * 1.12) * loud
    path = os.path.join(OUT, name + '.mp3')
    sf.write(path, x, SR, format='MP3', subtype='MPEG_LAYER_III', compression_level=.55)
    print(name, f'{len(x) / SR:.2f} s', os.path.getsize(path) // 1024, 'KB', f'rms {np.sqrt(np.mean(x ** 2)):.3f}')


if __name__ == '__main__':
    seed(zlib.crc32(b'colpo-rave'))
    save('colpo-rave', rave(), .84)
