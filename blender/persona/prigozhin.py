# Yevgeny Prigozhin, il venditore d'armi del garage aperto (asset `venditore-armi`): anziano, pelato, robusto, felpa
# marrone col cappuccio abbassato e i lacci, pantaloni scuri della tuta, ciabatte di gomma coi calzini. Al polso un
# orologio d'oro, al collo una catenina: i soldi delle armi. È una persona come le altre (persone.py): stessi perni,
# stesse misure, davanti -z.
# In Blender: import prigozhin; prigozhin.run(cartella_blender) → blender/venditore-armi/venditore-armi.glb
import builtins
import persone
from persone import HIP, SH, N, ND, kw, front_y, build, x_felpa
fk = builtins.fk

GOLD = (0.85, 0.66, 0.25)
SOCK = (0.82, 0.8, 0.74)
SLIPPER = (0.15, 0.15, 0.16)


def x_prigozhin(r, s):
    b = s.get('pancia', 1)
    fx = r.P(None, None, 'busto')
    # la catenina d'oro che esce dallo scollo della felpa
    y = front_y(HIP + 0.55, b)
    for i in range(7):
        t0, t1 = i / 7, (i + 1) / 7
        p = lambda t: ((t - 0.5) * 0.14, y + 0.012 - 0.02 * (1 - (2 * t - 1) ** 2),
                       HIP + 0.6 - 0.07 * (1 - (2 * t - 1) ** 2))
        fx.tube(p(t0), p(t1), 0.005, GOLD, seg=4, **kw())
    # una toppa sul gomito, le tasche sformate dalle mani, le righe bianche della tuta sulle gambe
    for sx, side in ((-1, 's'), (1, 'd')):
        m = r.P('braccio-' + side, None, 'manica')
        x = sx * 0.3 * b + sx * 0.02
        m.box(x - 0.05, x + 0.05, -0.07, -0.04, SH - 0.33, SH - 0.23, (0.33, 0.25, 0.15), **kw())
        th = r.P('gamba-' + side, None, 'coscia')
        xl = sx * 0.11
        th.box(xl + sx * 0.085, xl + sx * 0.095, -0.015, 0.015, 0.4, HIP + 0.02, (0.85, 0.85, 0.82), **kw())
        sh = r.P('gamba-' + side, None, 'stinco')
        sh.box(xl + sx * 0.07, xl + sx * 0.08, -0.015, 0.015, 0.12, 0.4, (0.85, 0.85, 0.82), **kw())
        # calzini bianchi e ciabatte
        sh.cyl(xl, 0.0, 0.03, 0.12, 0.064, SOCK, seg=10, **kw())
    # l'orologio d'oro al polso sinistro
    w = r.P('braccio-s', None, 'mano')
    wx = -0.3 * b - 0.045
    w.cyl(wx, 0.02, SH - 0.548, SH - 0.522, 0.052, GOLD, seg=10, **kw())


PRIGOZHIN = dict(capelli='pelato', rughe=True, palpebre=True, pancia=1.25, naso=1.25, sopr_ang=-0.12,
                 sopracciglia=(0.7, 0.68, 0.64), barba=None, cintura=None, manica='maglia', scarpe=SLIPPER,
                 lacci=False, suola=(0.1, 0.1, 0.1), extra=[x_felpa, x_prigozhin])


def run(folder):
    import os, logging
    logging.disable(logging.INFO)
    builtins.fk_new()
    build('venditore-armi', PRIGOZHIN)
    fk.lay_out()
    return fk.export_all(os.path.join(folder, 'venditore-armi'), 'venditore-armi')
