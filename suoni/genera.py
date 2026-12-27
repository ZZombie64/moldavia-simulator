# Genera gli effetti sonori del gioco: python suoni/genera.py  (servono numpy, scipy e soundfile)
# Esce client/src/audio/suoni/effetti.mp3 (tutti i suoni in fila), effetti.json (dove sta ognuno e quanto è forte) e i
# letti d'ambiente letto-*.mp3. Il seme è fisso: a parità di codice escono sempre gli stessi suoni.
import json
import os
import sys
import zlib
from multiprocessing import Pool

import soundfile as sf

from effetti import LETTI, SUONI
from kit import *
import kit

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'client', 'src', 'audio', 'suoni')
GAP = 0.05
#: gli anelli: si scrivono con un pezzo in più prima e dopo, così il giro non sente la compressione del file
LOOPS = {'argano', 'fusa', 'campanello'}
#: questi restano cupi: niente presenza aggiunta
DARK = {'passo-dentro', 'passo-fuori'}
#: la stanza in cui è registrato: durata, coda, quanto è buia
ROOMS = {'stanza': (.35, .08, 5000), 'scale': (1.3, .38, 3200), 'cortile': (.9, .2, 2800)}


def loud(x):
    y = hp(x, 110)
    w = n_(.05)
    if len(y) <= w:
        return np.sqrt(np.sum(y ** 2) / w)
    return np.sqrt(np.max(np.convolve(y ** 2, np.ones(w) / w, 'valid')))


def presence(x):
    """i suoni cupi prendono un po' di medie e di acuti: più sono cupi, più ne prendono"""
    p = np.abs(np.fft.rfft(x)) ** 2
    c = np.sum(np.fft.rfftfreq(len(x), 1 / SR) * p) / np.sum(p)
    return x + np.clip((1400 - c) / 1000, 0, 1.2) * hp(x, 900, 1)


def write(name, x, q):
    p = os.path.join(OUT, name)
    sf.write(p, x, SR, format='MP3', subtype='MPEG_LAYER_III', compression_level=q, bitrate_mode='VARIABLE')
    print(f'{name}: {len(x) / SR:.1f} s, {os.path.getsize(p) // 1024} kB')


def make(job):
    """un campione finito: il pezzo da scrivere, da dove parte, quanto dura, a che volume va suonato"""
    i, k = job
    if i < 0:
        name = list(LETTI)[k]
        kit.seed(zlib.crc32(name.encode()))
        x = LETTI[name]()
        return x * .1 / np.sqrt(np.mean(x ** 2))
    name, _, vol, room, fn = SUONI[i]
    kit.seed(zlib.crc32(f'{name}/{k}'.encode()))
    x = np.asarray(fn(), float)
    if name in LOOPS:
        pad = n_(.1)
        x = norm(x, .8)
        return np.concatenate([x[-pad:], x, x[:pad]]), pad, len(x), vol / loud(x)
    x = hp(x, 35)
    if name not in DARK:
        x = presence(x)
    if room:
        r = ROOMS[room[0]]
        x = space(x, r[0], r[1], room[1], r[2])
    x = norm(x, .8)
    # via la coda che non si sente
    e = np.nonzero(np.abs(x) > .0025)[0][-1] + 1
    x = fade(x[:e], .0003, min(.03, e / SR / 4))
    return x, 0, len(x), vol / loud(x)


def main():
    jobs = [(-1, k) for k in range(len(LETTI))] + [(i, k) for i, s in enumerate(SUONI) for k in range(s[1])]
    with Pool(6) as pool:
        done = dict(zip(jobs, pool.map(make, jobs, 4)))
    # il colpo d'inizio: il gioco lo cerca per sapere di quanto il lettore ha spostato il file
    row = [np.zeros(n_(.05)), np.array([.95] * 12), np.zeros(n_(.1))]
    at = sum(map(len, row))
    index = {}
    for (i, k), res_ in done.items():
        if i < 0:
            continue
        body, off, size, g = res_
        start = (at + off - n_(.05)) / SR
        index.setdefault(SUONI[i][0], []).append([round(start, 5), round(size / SR, 5), round(float(g), 4)])
        row += [body, np.zeros(n_(GAP))]
        at += len(body) + n_(GAP)
    write('effetti.mp3', np.concatenate(row), .45)
    with open(os.path.join(OUT, 'effetti.json'), 'w', newline='\n') as f:
        f.write('{\n' + ',\n'.join(f'  "{k}": {json.dumps(v)}' for k, v in index.items()) + '\n}\n')
    print(len(index), 'suoni,', sum(map(len, index.values())), 'varianti')
    for k, name in enumerate(LETTI):
        x, pad = done[-1, k], n_(.1)
        write(f'letto-{name}.mp3', np.concatenate([x[-pad:], x, x[:pad]]), .6)


if __name__ == '__main__':
    main()
