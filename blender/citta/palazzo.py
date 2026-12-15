# Pezzi dei palazzi fatti in Blender (catalogo `citta/citta.ts`, `building.ts` li mette sulla facciata): balcone,
# portone, antenna (stesso ingombro e stessi id di prima) e i dettagli nuovi della facciata: cornici delle
# finestre, grondaie, il tubo giallo del gas. Origine sul muro, davanti +x (fuori dal muro), coordinate del gioco.
# Le finestre sono migliaia: poche facce. Si lancia: palazzo.run(cartella blender/, [id...]).
import math, random, builtins
import sputnik as S
fk = builtins.fk
gbox, gcyl, gtube, gcol = S.gbox, S.gcyl, S.gtube, S.gcol

k = dict(dirt=False)
CONC = (0.62, 0.6, 0.55)
CONC_D = (0.5, 0.48, 0.44)
IRON = (0.3, 0.32, 0.33)
RUST = (0.45, 0.27, 0.15)
WOOD = (0.5, 0.36, 0.22)
DWOOD = (0.3, 0.18, 0.11)
FRAME = (0.85, 0.83, 0.76)
WHITE = (0.9, 0.88, 0.82)
BLACK = (0.07, 0.07, 0.08)
DARKWIN = (0.05, 0.06, 0.09)
GAS = (0.85, 0.68, 0.12)
PANEL = (0.55, 0.5, 0.45)
LAUNDRY = (0.75, 0.7, 0.6)
FLOOR_H = 2.8


def ball(P, x, y, z, rx, ry, rz, c, seg=7, rings=4):
    P.blob(x, -z, y, rx, rz, ry, c, seg=seg, rings=rings, **k)


# ============================================================ balcone (sporge 1.2, largo 2.6, parapetto 1.1)
BALC = ('vuoto', 'roba', 'veranda', 'veranda-legno', 'panni')


def balcone():
    # semplice: ce ne sono centinaia in città. Parapetto in tre lastre, la roba in poche forme grosse
    roots = []
    for i, v in enumerate(BALC):
        r, col = fk.root(f'balcone-{v}', x=i * 3.2)
        P = fk.Part(100 + i)
        Q = fk.Part(110 + i)  # i pannelli del parapetto: colore «pannello»
        D, W = 1.2, 2.6
        gbox(P, 0, D, -0.12, 0.0, -W / 2, W / 2, CONC, **k)                       # soletta
        gbox(P, D - 0.002, D + 0.003, -0.4, -0.02, -0.9, -0.85, RUST, **k)        # la ruggine che cola
        gbox(Q, D - 0.05, D - 0.01, 0.0, 1.0, -W / 2, W / 2, PANEL, **k)          # parapetto davanti
        for s in (-1, 1):
            gbox(Q, 0.0, D - 0.05, 0.0, 1.0, s * W / 2 - 0.02, s * W / 2 + 0.02, PANEL, **k)
        gbox(P, D - 0.06, D + 0.01, 1.0, 1.06, -W / 2 - 0.02, W / 2 + 0.02, IRON, **k)  # corrimano
        if v.startswith('veranda'):
            legno = v == 'veranda-legno'
            fc = WOOD if legno else FRAME
            G = fk.Part(120 + i)
            gbox(P, 0, D + 0.08, 2.5, 2.58, -W / 2 - 0.05, W / 2 + 0.05, (0.45, 0.45, 0.43), **k)  # tetto
            gbox(G, D - 0.04, D - 0.03, 1.06, 2.5, -W / 2, W / 2, DARKWIN, **k)
            for s in (-1, 1):
                gbox(G, 0.0, D - 0.04, 1.06, 2.5, s * W / 2 - 0.005, s * W / 2 + 0.005, DARKWIN, **k)
            for z in (-W / 2, 0.0, W / 2):
                gbox(P, D - 0.06, D, 1.06, 2.5, z - 0.03, z + 0.03, fc, **k)
            gbox(P, D - 0.06, D, 1.94, 1.99, -W / 2, W / 2, fc, **k)
            if legno:  # la tenda tirata dietro i vetri
                gbox(P, D - 0.08, D - 0.05, 1.2, 2.4, -1.1, -0.45, (0.8, 0.6, 0.35), **k)
            else:  # la scatola sul tetto
                gbox(P, 0.2, 0.6, 2.58, 2.78, 0.3, 0.9, (0.55, 0.45, 0.3), **k)
            G.make('luce_vetri', r, col)
        elif v == 'roba':
            # gli sci, la damigiana, le cassette, la parabola arrivata da poco
            gbox(P, 0.12, 0.2, 0.0, 1.75, -1.18, -1.04, (0.75, 0.15, 0.12), rot=(0, 0, -0.03), **k)
            gcyl(P, 0.45, -0.7, 0.0, 0.5, 0.2, (0.3, 0.45, 0.35), r1=0.05, seg=6, **k)
            gbox(P, 0.15, 0.6, 0.0, 0.6, 0.2, 0.75, (0.6, 0.45, 0.25), **k)
            gtube(P, (D, 0.9, 0.3), (D + 0.3, 1.1, 0.3), 0.02, IRON, seg=3, **k)
            gtube(P, (D + 0.3, 1.1, 0.3), (D + 0.36, 1.18, 0.3), 0.3, (0.85, 0.85, 0.82), seg=8, **k)
        elif v == 'panni':
            # il telaio dei fili sporge fuori, coi panni del colore «panno1..3»
            for s in (-1, 1):
                gtube(P, (D, 1.0, s * 1.1), (D + 0.35, 1.25, s * 1.1), 0.015, IRON, seg=3, **k)
            gtube(P, (D + 0.35, 1.25, -1.15), (D + 0.35, 1.25, 1.15), 0.006, (0.8, 0.8, 0.78), seg=3, **k)
            for j, (z, w, h) in enumerate(((-0.7, 0.55, 0.6), (0.0, 0.45, 0.75), (0.7, 0.5, 0.5))):
                C = fk.Part(130 + j)
                gbox(C, D + 0.33, D + 0.37, 1.25 - h, 1.25, z - w / 2, z + w / 2, LAUNDRY, rot=(0.0, 0.0, 0.08), **k)
                C.make(f'colore_panno{j + 1}', r, col)
        else:  # vuoto: due cassette di gerani sul parapetto
            for z in (-0.6, 0.5):
                gbox(P, D - 0.2, D - 0.04, 1.06, 1.22, z - 0.25, z + 0.25, (0.62, 0.32, 0.2), **k)
                ball(P, D - 0.12, 1.3, z, 0.1, 0.1, 0.27, (0.25, 0.45, 0.2), seg=6, rings=3)
                ball(P, D - 0.05, 1.36, z + 0.08, 0.04, 0.04, 0.04, (0.85, 0.15, 0.15), seg=4, rings=2)
                ball(P, D - 0.07, 1.34, z - 0.12, 0.04, 0.04, 0.04, (0.85, 0.15, 0.15), seg=4, rings=2)
        P.make(f'balcone-{v}', r, col)
        Q.make('colore_pannello', r, col)
        roots.append(r)
    return roots


# ============================================================ portone del palazzo con la pensilina
def portone():
    roots = []
    for i, v in enumerate(('luce-accesa', 'luce-spenta')):
        lit = v == 'luce-accesa'
        r, col = fk.root(f'portone-{v}', x=i * 3)
        P = fk.Part(200 + i)
        DOOR = (0.32, 0.22, 0.14)
        # vano: stipiti di cemento, due ante di legno con le specchiature e i vetri armati
        gbox(P, 0, 0.12, 0, 2.25, -0.75, -0.62, CONC, **k)
        gbox(P, 0, 0.12, 0, 2.25, 0.62, 0.75, CONC, **k)
        gbox(P, 0, 0.12, 2.12, 2.25, -0.75, 0.75, CONC, **k)
        for s in (-1, 1):
            z0, z1 = sorted((s * 0.01, s * 0.61))
            gbox(P, 0, 0.06, 0, 2.12, z0, z1, DOOR, **k)
            gbox(P, 0.06, 0.07, 0.12, 0.9, z0 + 0.07, z1 - 0.07, (0.4, 0.28, 0.17), **k)
            gbox(P, 0.06, 0.065, 1.05, 1.95, z0 + 0.08, z1 - 0.08, DARKWIN, **k)
            for y in (1.35, 1.65):
                gbox(P, 0.065, 0.075, y - 0.02, y + 0.02, z0 + 0.08, z1 - 0.08, DOOR, **k)
            gtube(P, (0.07, 1.0, s * 0.1), (0.07, 1.2, s * 0.1), 0.012, (0.6, 0.6, 0.58), seg=5, **k)
        # il citofono rotto, i fogli degli avvisi, le cassette della posta? dentro. Fuori: il numero delle scale
        gbox(P, 0.12, 0.15, 1.2, 1.5, 0.82, 1.0, (0.4, 0.42, 0.4), **k)
        for j in range(6):
            gbox(P, 0.15, 0.155, 1.25 + (j // 2) * 0.08, 1.29 + (j // 2) * 0.08, 0.85 + (j % 2) * 0.07, 0.9 + (j % 2) * 0.07, BLACK, **k)
        gbox(P, 0.12, 0.125, 1.4, 1.7, -1.1, -0.85, WHITE, rot=(0.06, 0, 0), **k)
        gbox(P, 0.12, 0.124, 1.2, 1.38, -1.0, -0.82, (0.85, 0.8, 0.55), rot=(-0.1, 0, 0), **k)
        gbox(P, 0.12, 0.122, 0.5, 0.95, -1.15, -0.95, (0.25, 0.35, 0.65), **k)  # una scritta a vernice
        gbox(P, 0.12, 0.122, 0.62, 0.7, -1.3, -0.8, (0.25, 0.35, 0.65), **k)
        # i due gradini e la pensilina di cemento sui due tubi
        gbox(P, 0, 0.9, 0, 0.14, -1.0, 1.0, CONC_D, **k)
        gbox(P, 0, 0.55, 0.14, 0.26, -0.85, 0.85, CONC, **k)
        gbox(P, 0, 1.3, 2.48, 2.63, -1.2, 1.2, CONC, **k)
        gbox(P, 1.26, 1.31, 2.4, 2.63, -1.2, 1.2, CONC_D, **k)
        for s in (-1, 1):
            gtube(P, (1.15, 0.14, s * 1.05), (1.15, 2.48, s * 1.05), 0.04, IRON, seg=6, **k)
            gbox(P, 1.12, 1.18, 2.0, 2.1, s * 1.05 - 0.01, s * 1.05 + 0.01, RUST, **k)
        # sopra la pensilina: le foglie secche e una bottiglia
        gbox(P, 0.3, 0.9, 2.63, 2.66, -0.8, 0.3, (0.45, 0.35, 0.2), **k)
        gtube(P, (0.8, 2.67, 0.6), (1.0, 2.67, 0.75), 0.035, (0.25, 0.4, 0.25), seg=6, **k)
        # la lampada sotto la pensilina, con la gabbietta
        L = fk.Part(210 + i)
        ball(L, 0.5, 2.38, 0, 0.07, 0.07, 0.07, (1, 0.95, 0.75) if lit else (0.5, 0.48, 0.42), seg=8, rings=4)
        gcyl(P, 0.5, 0, 2.43, 2.48, 0.08, IRON, seg=8, **k)
        for a in range(4):
            an = a * math.pi / 2
            gtube(P, (0.5 + 0.08 * math.cos(an), 2.43, 0.08 * math.sin(an)), (0.5, 2.3, 0), 0.005, IRON, seg=3, **k)
        L.make('luce_lampada' if lit else 'lampada', r, col)
        P.make(f'portone-{v}', r, col)
        roots.append(r)
    return roots


# ============================================================ antenna della TV sul tetto
def antenna():
    r, col = fk.root('antenna')
    P = fk.Part(300)
    M = (0.5, 0.5, 0.48)
    gbox(P, -0.2, 0.2, 0, 0.08, -0.2, 0.2, CONC_D, **k)           # il blocco di cemento
    gtube(P, (0, 0.05, 0), (0, 2.3, 0), 0.025, M, seg=6, **k)
    for a in range(3):                                            # i tiranti di filo
        an = a * 2.1
        gtube(P, (0, 1.6, 0), (1.1 * math.cos(an), 0.02, 1.1 * math.sin(an)), 0.004, (0.3, 0.3, 0.3), seg=3, **k)
    for y, L in ((2.1, 1.3), (1.75, 0.9)):                         # due antenne a pettine
        gtube(P, (-L / 2, y, 0), (L / 2, y, 0), 0.015, M, seg=4, **k)
        for j in range(int(L / 0.2) + 1):
            x = -L / 2 + j * 0.2
            w = 0.55 - j * 0.03
            gtube(P, (x, y, -w / 2), (x, y, w / 2), 0.006, M, seg=3, **k)
    gtube(P, (0, 2.0, 0), (0.15, 1.2, 0.05), 0.008, BLACK, seg=3, **k)  # il cavo
    gtube(P, (0.15, 1.2, 0.05), (0.1, 0.05, 0.3), 0.008, BLACK, seg=3, **k)
    P.make('antenna', r, col)
    return [r]


# ============================================================ cornice della finestra (origine sul muro, a terra del piano)
# vetro (finestra accesa o spenta) resta di building.ts: da 0.8 a 2.2, largo 1.3, sporge 0.1
WIN = ('cornice', 'tende', 'vasi', 'cartone', 'grata')


def finestra():
    roots = []
    for i, v in enumerate(WIN):
        r, col = fk.root(f'finestra-palazzo-{v}', x=i * 2)
        P = fk.Part(400 + i)
        # davanzale di lamiera, architrave, la croce del telaio (con lo sportellino in alto)
        gbox(P, 0, 0.22, 0.72, 0.79, -0.72, 0.72, (0.62, 0.62, 0.6), **k)
        gbox(P, 0, 0.13, 2.2, 2.28, -0.72, 0.72, (0.72, 0.7, 0.64), **k)
        gbox(P, 0.1, 0.13, 0.79, 2.2, -0.025, 0.025, FRAME, **k)
        gbox(P, 0.1, 0.13, 1.72, 1.76, -0.65, 0.65, FRAME, **k)
        if v == 'tende':
            C = fk.Part(410)
            gbox(C, 0.101, 0.105, 0.82, 2.18, -0.64, -0.33, (0.9, 0.85, 0.7), **k)
            gbox(C, 0.101, 0.105, 0.82, 2.18, 0.42, 0.64, (0.9, 0.85, 0.7), **k)
            C.make('colore_tenda', r, col)
        elif v == 'vasi':
            gbox(P, 0.08, 0.3, 0.79, 0.95, -0.55, 0.55, (0.62, 0.32, 0.2), **k)
            for j in range(5):
                z = -0.45 + j * 0.22
                ball(P, 0.19, 1.02, z, 0.1, 0.1, 0.1, (0.25, 0.45, 0.2), seg=6, rings=3)
                ball(P, 0.22, 1.1, z + 0.03, 0.04, 0.04, 0.04, (0.85, 0.15, 0.15) if j % 2 else (0.9, 0.5, 0.65), seg=5, rings=3)
        elif v == 'cartone':
            gbox(P, 0.101, 0.11, 0.82, 1.7, 0.03, 0.63, (0.62, 0.48, 0.3), **k)
            for y in (0.95, 1.55):
                gbox(P, 0.11, 0.112, y, y + 0.05, -0.0, 0.66, (0.75, 0.72, 0.6), **k)
        elif v == 'grata':
            for j in range(7):
                z = -0.6 + j * 0.2
                gbox(P, 0.16, 0.18, 0.79, 2.2, z - 0.01, z + 0.01, IRON, **k)
            for y in (0.95, 2.05):
                gbox(P, 0.15, 0.19, y - 0.015, y + 0.015, -0.66, 0.66, IRON, **k)
        P.make(f'finestra-palazzo-{v}', r, col)
        roots.append(r)
    return roots


# ============================================================ grondaia: un pezzo per piano (alto FLOOR_H)
def pluviale():
    roots = []
    for i, v in enumerate(('tratto', 'fondo', 'cima')):
        r, col = fk.root(f'pluviale-{v}', x=i)
        P = fk.Part(500 + i)
        G = (0.48, 0.5, 0.5)
        y0 = 0.35 if v == 'fondo' else 0
        gtube(P, (0.12, y0, 0), (0.12, FLOOR_H, 0), 0.05, G, seg=6, **k)
        gtube(P, (0.12, 1.6, 0), (0.12, 1.7, 0), 0.056, (0.38, 0.4, 0.4), seg=6, **k)  # il giunto
        gbox(P, 0, 0.12, 1.55, 1.6, -0.01, 0.01, IRON, **k)                           # la staffa
        if v == 'tratto':  # la ruggine che cola
            gbox(P, 0.11, 0.115, 0.6, 1.3, -0.051, 0.051, RUST, **k)
        if v == 'fondo':
            gtube(P, (0.12, 0.36, 0), (0.32, 0.08, 0), 0.05, G, seg=6, **k)
            gbox(P, 0.25, 0.6, 0, 0.03, -0.15, 0.15, CONC_D, **k)  # lo scivolo
        if v == 'cima':
            gbox(P, 0, 0.3, FLOOR_H - 0.25, FLOOR_H - 0.02, -0.16, 0.16, G, taper=0.4, **k)
        P.make(f'pluviale-{v}', r, col)
        roots.append(r)
    return roots


# ============================================================ tubo giallo del gas: tratti di 1 m lungo il muro (z)
def tubo_gas():
    roots = []
    for i, v in enumerate(('tratto', 'salita')):
        r, col = fk.root(f'tubo-gas-{v}', x=i * 1.5)
        P = fk.Part(600 + i)
        Y, X = 2.55, 0.12
        if v == 'tratto':
            gtube(P, (X, Y, -0.5), (X, Y, 0.5), 0.03, GAS, seg=6, **k)
            gbox(P, 0, X, Y - 0.08, Y - 0.04, -0.015, 0.015, IRON, **k)
            gtube(P, (X, Y, 0.0), (X, Y, 0.06), 0.036, (0.75, 0.58, 0.1), seg=6, **k)
        else:
            # scende fino a terra: la valvola rossa e il contatore nella cassetta
            gtube(P, (X, Y, -0.5), (X, Y, 0.0), 0.03, GAS, seg=6, **k)
            ball(P, X, Y, 0.0, 0.035, 0.035, 0.035, GAS, seg=6, rings=3)
            gtube(P, (X, Y, 0.0), (X, 0.0, 0.0), 0.03, GAS, seg=6, **k)
            gtube(P, (X, 1.2, 0.0), (X + 0.08, 1.2, 0.0), 0.012, GAS, seg=4, **k)
            gbox(P, X + 0.07, X + 0.09, 1.17, 1.23, -0.08, 0.08, (0.8, 0.12, 0.1), **k)
            gbox(P, 0, 0.22, 0.25, 0.7, -0.42, -0.08, (0.5, 0.52, 0.45), **k)
            gbox(P, 0.22, 0.225, 0.38, 0.58, -0.35, -0.15, (0.7, 0.68, 0.6), **k)
        P.make(f'tubo-gas-{v}', r, col)
        roots.append(r)
    return roots


ASSETS = {'balcone': balcone, 'portone': portone, 'antenna': antenna, 'finestra-palazzo': finestra,
          'pluviale': pluviale, 'tubo-gas': tubo_gas}


def run(base, only=None):
    import logging, os
    logging.disable(logging.INFO)
    out = {}
    for aid, fn in ASSETS.items():
        if only and aid not in only:
            continue
        builtins.fk_new()
        fn()
        fk.lay_out()
        out[aid] = fk.export_all(os.path.join(base, aid), aid)
    return out
