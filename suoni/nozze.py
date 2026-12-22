# La banda delle nozze: python suoni/nozze.py  -> client/src/audio/musica/hora-miresii-lenta.mp3 e -ballo.mp3
# «Hora miresii», la hora della sposa: melodia popolare, senza autore. L'arrangiamento è nostro, da fanfara di paese:
# violino, taragot, trombe, fisarmonica, țambal, bassotuba, tamburo e piatto. La stessa melodia due volte: lenta mentre
# si mangia, al doppio della velocità quando parte il ballo. Una battuta dura BAND_BAR (client/src/audio/wedding.ts), o il doppio.
import os
import sys
import zlib
from concurrent.futures import ProcessPoolExecutor

import soundfile as sf

from kit import *
import kit

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'client', 'src', 'audio', 'musica')
BAR = 1.6
SEMI = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}


def midi(s):
    """'Bb4' -> 70"""
    return SEMI[s[0]] + {'b': -1, '#': 1}.get(s[1], 0) + 12 * (int(s[-1]) + 1)


def hz(m):
    return 440 * 2 ** ((m - 69) / 12)


# la melodia: nota/durata in sedicesimi (16 per battuta), «-» = pausa
A = ('Bb4/2 Bb4/6 Bb4/5 A4/2 G4/1 | A4/2 A4/4 A4/1 G4/1 A4/6 G4/1 F4/1 | '
     'G4/2 G4/6 C4/5.33 D4/1.33 E4/1.34 | F4/2 F4/6 F4/4 -/4')
B = ('A4/2 C5/6 D5/2 C5/3 Bb4/1 A4/1 G4/1 | A4/1 Bb4/1 Bb4/6 A4/.67 G4/.67 F4/.66 F4/4 F4/1 G4/1 | '
     'A4/2 C5/6 D5/2 C5/3 Bb4/.5 C5/.5 Bb4/.67 A4/.67 G4/.66 | Bb4/1 A4/1 G4/4 F#4/2 G4/4 F4/1 G4/1 A4/2 | '
     'Bb4/2 Bb4/6 C5/2 Bb4/3 A4/1 G4/1 F4/1 | A4/2 A4/4 A4/1 G4/1 A4/6 G4/1 F4/1 | '
     'G4/2 G4/6 C4/5.33 D4/1.33 E4/1.34 | F4/2 F4/6 G4/.5 A4/.5 G4/.5 E4/.5 F4/2 -/4')
# gli accordi, due per battuta: basso, basso alternato, triade
CH = {'Gm': (43, 38, (58, 62, 67)), 'C7': (36, 43, (58, 60, 64)), 'F': (41, 36, (57, 60, 65)), 'Dm': (38, 45, (57, 62, 65)),
      'Bb': (46, 41, (58, 62, 65)), 'F#d': (42, 45, (57, 60, 63))}
HA = 'Gm C7 F Dm Gm C7 F F'.split()
HB = 'F F C7 F F F#d Gm C7 Bb C7 F Dm Gm C7 F F'.split()


def notes(src):
    """[(inizio, durata, nota midi)] in sedicesimi, e quanto dura tutto"""
    t, out = 0.0, []
    for w in src.replace('|', ' ').split():
        n, d = w.split('/')
        if n != '-':
            out.append((t, float(d), midi(n)))
        t += float(d)
    assert abs(t % 16) < .1 or abs(t % 16 - 16) < .1, t
    return out, round(t)


for part in (A, B):
    for bar in part.split('|'):
        notes(bar)


# ---- gli strumenti: ognuno una nota (Hz, secondi, forza)
def harm(f, sec, amps, vib=(5.5, 0), rise=0.0, bend=0.0):
    """somma di armoniche; amps(k, t) = forza della k-esima nel tempo"""
    t = T(sec)
    fr = f * (1 + vib[1] * np.sin(TAU * vib[0] * t + u(0, 6)) * np.clip((t - .12) / .2, 0, 1) - bend * np.exp(-t / .03))
    ph = np.cumsum(fr) / SR
    y = np.zeros(len(t))
    for k in range(1, int(min(28, 13000 / f)) + 1):
        y += amps(k, t) * np.sin(TAU * k * ph + k * .7)
    return y


def body(sec, a, r):
    return np.clip(T(sec) / a, 0, 1) * np.clip((sec - T(sec)) / r, 0, 1)


def trumpet(f, sec, g):
    # più è forte, più è squillante; l'attacco è un «ta» che apre le armoniche
    bright = lambda t: 2.4 + 3.4 * g * np.minimum(1, t / .035) * (.65 + .35 * np.exp(-t / .16))
    y = harm(f, sec, lambda k, t: np.exp(-(k - 1) / bright(t)), (5.6, .006), bend=.03)
    y = res(y, 1250, 2.2, .5) + .02 * bp(white(sec), 1500, 5000) * np.exp(-T(sec) / .05)
    return y * body(sec, .016, .05) * (.8 + .2 * np.exp(-T(sec) / .09)) * .3


def taragot(f, sec, g):
    y = harm(f, sec, lambda k, t: (1 if k % 2 else .42) / k ** 1.05, (5.2, .009), bend=.02)
    y = res(res(y, 900, 3, .5), 1900, 4, .35) + .03 * bp(white(sec), 900, 4500)
    return lp(y, 5200) * body(sec, .025, .06) * .42


def violin(f, sec, g):
    y = harm(f, sec, lambda k, t: 1 / k ** .95 * (1 + .5 * np.sin(k * 1.7)), (6.1, .011), bend=.035)
    for c, q, a in ((480, 5, .5), (1050, 5, .45), (2700, 3, .5)):
        y = res(y, c, q, a)
    return lp(hp(y, 200), 7500) * body(sec, .045, .07) * (.85 + .15 * np.sin(TAU * 3 * T(sec))) * .27


def reeds(f, sec, g):
    # fisarmonica: due ance appena stonate che battono, più un'ottava sotto
    saw = lambda h: harm(h, sec, lambda k, t: 1 / k ** .9 * (1 if k % 2 else .7))
    return lp(saw(f * 1.004) + saw(f * .996) + .4 * saw(f / 2), 4600) * body(sec, .02, .04) * .15


def tambal(f, sec, g):
    # țambal: corde martellate a coppie
    s = max(sec, .5)
    t = T(s)
    y = sum(np.sin(TAU * f * k * d * np.sqrt(1 + .0004 * k * k) * t + k) * np.exp(-t * (3.2 + 1.5 * k)) / k ** .8
            for k in range(1, 9) for d in (1, 1.002))
    return y * np.minimum(1, t / .001) * .16


def tuba(f, sec, g):
    y = harm(f, sec, lambda k, t: np.exp(-(k - 1) / (2.2 + 1.6 * g)), bend=.04)
    return lp(y, 1100) * body(sec, .025, .06) * (.7 + .3 * np.exp(-T(sec) / .1)) * .42


def drum(g):
    s = .4
    t = T(s)
    return (np.sin(TAU * np.cumsum(62 + 50 * np.exp(-t / .02)) / SR) * np.exp(-t / .1) + .35 * bp(white(s), 150, 1400) * np.exp(-t / .03)) * g * .7


def rim(g):
    return (bp(white(.13), 700, 5200) * np.exp(-T(.13) / .028) + .3 * np.sin(TAU * 210 * T(.13)) * np.exp(-T(.13) / .03)) * g


def cymbal(g):
    s = .5
    return (hp(white(s), 4200) * np.exp(-T(s) / .11) + modal(s, plate(2300, 14, .16, .3)) * .05) * g


def tune(row, start, mel, inst, unit, g, oct=0, short=.94, human=.012):
    for t, d, m in mel:
        sec = max(.06, d * unit * short)
        k = g * u(.88, 1.06) * (1.1 if t % 4 < .01 else 1)
        row.append((max(0, start + t * unit + u(-human, human)), inst(hz(m + 12 * oct), sec, min(1, g)) * k))


def fast(mel):
    """il ballo: le note lunghe si spezzano in sedicesimi con la nota accanto, come fanno i trombettisti"""
    scale = [0, 2, 4, 5, 7, 9, 10]
    out = []
    for t, d, m in mel:
        if d < 4:
            out.append((t, d, m))
            continue
        up = next(x for x in range(m + 1, m + 4) if x % 12 in scale)
        out += [(t, 1, m), (t + 1, 1, up), (t + 2, d - 2, m)]
    return out


def back(row, start, chords, unit, dance, g=1.0):
    """l'accompagnamento: basso sull'uno e sul tre, accordo in levare, tamburo"""
    for h, name in enumerate(chords):
        lo, alt, tri = CH[name]
        t = start + h * 8 * unit
        for q in range(2):
            b = t + q * 4 * unit
            row.append((b, tuba(hz(lo if q == 0 else alt), 3 * unit, .6) * g * (.9 if dance else .62)))
            if dance:
                row.append((b, drum(.55 * g if q == 0 else .4 * g)))
                row.append((b + 2 * unit, rim(.3 * g)))
                row.append((b + 2 * unit, cymbal(.2 * g)))
                if q == 1:
                    row.append((b + 3 * unit, rim(.17 * g)))
                for m in tri:
                    row.append((b + 2 * unit, reeds(hz(m), 1.3 * unit, .5) * .62 * g))
            else:
                if q == 0:
                    row.append((b, drum(.3 * g)))
                row.append((b + 2 * unit, rim(.07 * g)))
                # il țambal: l'accordo sgranato in ottavi
                for i in range(4):
                    row.append((b + i * unit, tambal(hz(tri[(i + q) % 3] + (12 if i == 3 else 0)), .6, .5) * (.62 if i % 2 == 0 else .42) * g))
                for m in tri:
                    row.append((b + 2 * unit, reeds(hz(m), 1.6 * unit, .4) * .26 * g))


def render(row, sec):
    out = np.zeros(n_(sec + 2))
    for t, x in row:
        i = n_(t) if t > 0 else 0
        m = min(len(x), len(out) - i)
        if m > 0:
            out[i:i + m] += x[:m]
    return out[:n_(sec)]


def lenta():
    unit = 2 * BAR / 16
    a, la = notes(A)
    b, lb = notes(B)
    sol, acc, t = [], [], 0.0
    # chi suona la melodia, pezzo per pezzo: il violino da solo, il taragot, poi si aggiungono gli altri
    form = [(a, la, HA, [(violin, .85, 1)]), (a, la, HA, [(taragot, .9, 0)]), (b, lb, HB, [(taragot, .85, 0), (violin, .3, 1)]),
            (a, la, HA, [(trumpet, .7, 0), (reeds, .5, 0)]), (b, lb, HB, [(violin, .6, 1), (trumpet, .6, 0), (taragot, .3, 0)])]
    for k, (mel, n, ch, who) in enumerate(form):
        for inst, g, o in who:
            tune(sol, t, mel, inst, unit, g, o)
        back(acc, t, ch, unit, False, .75 if k == 0 else 1)
        t += n * unit
    return finish(render(sol, t), render(acc, t), t)


def ballo():
    unit = BAR / 16
    a, la = notes(A)
    b, lb = notes(B)
    coda, lc = notes(' | '.join(A.split('|')[2:]))
    sol, acc, t = [], [], 0.0
    form = [(a, la, HA, 0), (a, la, HA, 1), (b, lb, HB, 1), (coda, lc, HA[4:], 1)]
    for mel, n, ch, full in form:
        f = fast(mel)
        tune(sol, t, f, trumpet, unit, .85, 0, .86, .006)
        tune(sol, t, f, reeds, unit, .6, 1, .9, .006)
        if full:
            # la seconda tromba una terza sotto
            sc = [m for m in range(48, 90) if m % 12 in (0, 2, 4, 5, 7, 9, 10)]
            tune(sol, t, [(x, d, max(s for s in sc if s <= m - 3)) for x, d, m in mel], trumpet, unit, .5, 0, .86, .006)
            tune(sol, t, f, taragot, unit, .35, 1, .9, .006)
        back(acc, t, ch, unit, True)
        t += n * unit
    # la chiusa: due colpi tutti insieme, l'ultimo resta
    for at, d in ((0, .16), (4 * unit, .7)):
        for m in (65, 69, 72, 77):
            sol.append((t + at, trumpet(hz(m), d, 1) * .5))
        for m in (57, 60, 65):
            acc.append((t + at, reeds(hz(m), d, .5) * .8))
        acc += [(t + at, tuba(hz(41 if at else 36), d, .8)), (t + at, drum(.7)), (t + at, cymbal(.4))]
    t += 1.2
    return finish(render(sol, t), render(acc, t), t)


def finish(sol, acc, sec):
    # all'aperto sotto un tendone: poca coda, scura
    x = sol + acc * .85
    x = space(x, .7, .16, .16, 3800, .012, 5)[:len(x)]
    x = comp(hp(x, 45), .3, 2.2, .01, .2)
    x = sat(x * (.13 / np.sqrt(np.mean(x ** 2))), 1.15)
    return fade(x * min(1, .92 / np.max(np.abs(x))), .005, .25)


def make(name):
    kit.seed(zlib.crc32(name.encode()))
    x = {'lenta': lenta, 'ballo': ballo}[name]()
    p = os.path.join(OUT, f'hora-miresii-{name}.mp3')
    sf.write(p, x, SR, format='MP3', subtype='MPEG_LAYER_III', compression_level=.5, bitrate_mode='VARIABLE')
    return f'{name}: {len(x) / SR:.1f} s, rms {np.sqrt(np.mean(x ** 2)):.3f}, picco {np.max(np.abs(x)):.2f}, {os.path.getsize(p) // 1024} kB'


if __name__ == '__main__':
    with ProcessPoolExecutor(2) as ex:
        for r in ex.map(make, ['lenta', 'ballo']):
            print(r)
