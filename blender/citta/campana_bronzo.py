# La campana di bronzo del campanile e della scuola di Navi: prima c'era per sbaglio `campana`, il gioco di gesso.
# Appesa a un gancio, origine alla bocca, alta un metro. Si lancia: campana_bronzo.run(cartella blender/).
import math
import sputnik as S
from arredo import start, tube, n_, TAU

BRONZE = (0.55, 0.42, 0.2)
BRONZE_D = (0.36, 0.29, 0.16)
IRON = (0.16, 0.16, 0.17)


def campana():
    r, col, P, _ = start('campana-bronzo', 9300)
    prof = [(0.4, 0.0), (0.43, 0.04), (0.36, 0.16), (0.29, 0.38), (0.25, 0.58), (0.19, 0.7), (0.06, 0.76)]
    inside = [(0.36, 0.01), (0.24, 0.4), (0.17, 0.62)]
    n = 16
    def shell(pr, c, flip):
        vs = [(q * math.cos(TAU * i / n), q * math.sin(TAU * i / n), y) for i in range(n) for q, y in pr]
        m = len(pr)
        fs = [(i * m + j, ((i + 1) % n) * m + j, ((i + 1) % n) * m + j + 1, i * m + j + 1) for i in range(n) for j in range(m - 1)]
        P._add(vs, [tuple(reversed(f)) for f in fs] if flip else fs, c, dirt=False)
    shell(prof, BRONZE, False)
    shell(inside, BRONZE_D, True)
    for y, q in ((0.2, 0.352), (0.52, 0.272)):                # le fasce in rilievo
        S.gcyl(P, 0, 0, y, y + 0.025, q + 0.012, BRONZE_D, seg=16, **n_)
    for a in (0, math.pi / 2):                                # la corona e il gancio
        tube(P, (0.07 * math.cos(a), 0.74, 0.07 * math.sin(a)), (0, 0.92, 0), 0.025, BRONZE_D, 5, **n_)
        tube(P, (-0.07 * math.cos(a), 0.74, -0.07 * math.sin(a)), (0, 0.92, 0), 0.025, BRONZE_D, 5, **n_)
    tube(P, (0, 0.88, 0), (0, 1.02, 0), 0.03, IRON, 6, **n_)
    tube(P, (0, 0.6, 0), (0.03, 0.0, 0), 0.015, IRON, 5, **n_)
    P.blob(0.03, 0, -0.03, 0.06, 0.06, 0.07, IRON, dirt=False)
    P.make('bronzo', r, col)


ASSETS = {'campana-bronzo': campana}


def run(base, only=None):
    import vk
    return vk.run_assets(ASSETS, base, only)
