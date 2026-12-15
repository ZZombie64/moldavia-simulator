# Il negozio di vestiti «Видишь туфли — видишь деньги»: i pezzi del catalogo (catalog/negozi/vestiti.ts) fatti con
# fredkit. Davanti +x come nel gioco; si scrive in coordinate del gioco coi pezzi di sputnik.py (gbox, text…).
# Quello che cambia da mobile a mobile (i vestiti appesi, le scarpe, le magliette piegate) lo mette il codice.
import bpy, math, builtins
from mathutils import Matrix
import sputnik as S
fk = builtins.fk
gbox, gcyl, gcol, gtube, text, face_x = S.gbox, S.gcyl, S.gcol, S.gtube, S.text, S.face_x

BLACK = (0.07, 0.07, 0.08)
GOLD = (0.95, 0.72, 0.2)
GOLD_D = (0.7, 0.52, 0.15)
WOOD = (0.45, 0.28, 0.16)
STEEL = (0.62, 0.63, 0.66)
CREAM = (0.92, 0.88, 0.78)
N = (0.62, 0.62, 0.62)
k = dict(dirt=False)
SIGN = ('ВИДИШЬ ТУФЛИ', 'ВИДИШЬ ДЕНЬГИ')


def logo(P, x, y, z, r, root, col, tag=''):
    """sul piano x (davanti +x), centrato in (y, z): banconota storta dietro, moneta d'oro, scarpa a punta nera"""
    gbox(P, x, x + 0.012, y + r * 0.55 - r * 0.375, y + r * 0.55 + r * 0.375, z + r * 0.55 - r * 0.65, z + r * 0.55 + r * 0.65,
         (0.3, 0.55, 0.32), rot=(0.5, 0, 0), **k)
    gbox(P, x + 0.012, x + 0.016, y + r * 0.55 - r * 0.17, y + r * 0.55 + r * 0.17, z + r * 0.55 - r * 0.17, z + r * 0.55 + r * 0.17,
         (0.2, 0.4, 0.24), rot=(0.5, 0, 0), **k)
    gtube(P, (x + 0.01, y, z), (x + 0.04, y, z), r, GOLD_D, seg=24, **k)
    gtube(P, (x + 0.02, y, z), (x + 0.05, y, z), r * 0.86, GOLD, seg=24, **k)
    # puntini sul bordo della moneta
    for i in range(24):
        a = 2 * math.pi * i / 24
        P.blob(x + 0.04, -(z + r * 0.93 * math.cos(a)), y + r * 0.93 * math.sin(a), 0.006, r * 0.025, r * 0.025, GOLD, seg=5, rings=3, **k)
    sx = x + 0.06
    # la scarpa: suola, tomaia, punta lunga che sale, tacco
    gbox(P, sx - 0.012, sx + 0.012, y - r * 0.35, y - r * 0.25, z - r * 0.75, z + r * 0.75, BLACK, **k)
    P.blob(sx, -(z + r * 0.25), y - r * 0.12, 0.03, r * 0.45, r * 0.26, BLACK, seg=10, rings=6, **k)
    P.blob(sx, -(z - r * 0.4), y - r * 0.2, 0.025, r * 0.42, r * 0.14, BLACK, seg=10, rings=6, **k)
    P.blob(sx, -(z - r * 0.82), y - r * 0.15, 0.02, r * 0.12, r * 0.07, BLACK, seg=8, rings=4, **k)
    gbox(P, sx - 0.012, sx + 0.012, y - r * 0.52, y - r * 0.3, z + r * 0.55, z + r * 0.69, BLACK, **k)
    gbox(P, sx + 0.025, sx + 0.03, y - r * 0.05, y + r * 0.01, z, z + r * 0.3, (0.6, 0.6, 0.66), **k)  # riflesso
    for dz in (0.05, 0.2):
        gbox(P, sx + 0.028, sx + 0.033, y - r * 0.21, y - r * 0.03, z + r * dz - r * 0.02, z + r * dz + r * 0.02, GOLD, **k)


def insegna():
    r, col = fk.root('insegna-vestiti')
    P = fk.Part(1)
    W, H = 8.4, 1.25
    gbox(P, 0, 0.08, 0, H, -W / 2, W / 2, BLACK, **k)
    for y0, y1 in ((H - 0.05, H), (0, 0.05)):
        gbox(P, 0.08, 0.1, y0, y1, -W / 2, W / 2, GOLD, **k)
    for s in (-1, 1):
        gbox(P, 0.08, 0.1, 0, H, s * W / 2 - 0.025, s * W / 2 + 0.025, GOLD, **k)
        # staffe al muro
        gtube(P, (0.0, H + 0.05, s * 3.2), (-0.15, H + 0.3, s * 3.2), 0.015, (0.3, 0.3, 0.32), seg=5, **k)
    logo(P, 0.08, H / 2, -W / 2 + 0.75, 0.5, r, col)
    P.make('insegna', r, col)
    # le due righe d'oro, in rilievo, accese la sera
    for i, (line, y) in enumerate(zip(SIGN, (0.68, 0.14))):
        text(f'luce_riga{i}', line, 0.48, r, col, GOLD, face_x(0.1, y + 0.02, 0.6), extrude=0.01)
    # le lampadine lungo i due bordi d'oro, come nei negozi buoni
    Lb = fk.Part(5)
    for y in (0.025, H - 0.025):
        z = -W / 2 + 0.2
        while z < W / 2 - 0.1:
            Lb.blob(0.11, -z, y, 0.025, 0.025, 0.025, (1, 0.92, 0.7), seg=6, rings=4, **k)
            z += 0.35
    Lb.make('luce_lampadine', r, col)
    return [r]


def logo_vestiti():
    r, col = fk.root('logo-vestiti')
    P = fk.Part(2)
    gtube(P, (0, 0, 0), (0.01, 0, 0), 0.42, BLACK, seg=24, **k)
    gtube(P, (0.005, 0, 0), (0.012, 0, 0), 0.43, GOLD_D, seg=24, **k)
    logo(P, 0.012, 0, 0, 0.36, r, col)
    P.make('logo', r, col)
    return [r]


def vetrata():
    r, col = fk.root('vetrata-vestiti')
    P = fk.Part(3)
    W, H = 4.4, 2.2
    for s in (-1, 1):
        gbox(P, -0.08, 0.08, 0, H, s * W / 2 - 0.07, s * W / 2 + 0.07, BLACK, **k)
    for y in (0, H - 0.07):
        gbox(P, -0.08, 0.08, y, y + 0.07, -W / 2, W / 2, BLACK, **k)
    gbox(P, -0.06, 0.06, 0.07, H - 0.07, -0.03, 0.03, BLACK, **k)
    gbox(P, 0.08, 0.14, -0.04, 0.02, -W / 2 - 0.05, W / 2 + 0.05, (0.8, 0.78, 0.72), **k)  # davanzale
    for s in (-1, 1):  # maniglione d'ottone sulla barra in mezzo, la scritta dorata in basso
        gbox(P, 0.06, 0.08, 0.2, 0.25, s * 0.6 - 0.4, s * 0.6 + 0.4, GOLD_D, **k)
    P.make('telaio', r, col)
    G = fk.Part(4)
    gbox(G, -0.01, 0.01, 0.07, H - 0.07, -W / 2, W / 2, (0.6, 0.7, 0.75), **k)
    G.make('vetro_lastra', r, col)
    # i saldi scritti a pennello sul vetro, rossi
    text('piatto_saldi', 'СКИДКИ -50%', 0.2, r, col, (0.85, 0.15, 0.1), face_x(0.014, H - 0.5, -W / 2 + 1.0, 0.08), extrude=0.0)
    # filetti d'oro a squadra negli angoli alti del vetro, e il bollino «ИМПОРТ» in basso
    F = fk.Part(6)
    for zc in (-W / 2 + 0.07, 0.03, W / 2 - 0.07):
        for s in (-1, 1):
            if (zc < 0 and s < 0) or (zc > 0.1 and s > 0):
                continue
            z0 = zc + s * 0.08
            a, b = sorted((z0, z0 + s * 0.45))
            gbox(F, 0.011, 0.013, H - 0.2, H - 0.185, a, b, GOLD, **k)
            gbox(F, 0.011, 0.013, H - 0.6, H - 0.185, z0 - 0.0075, z0 + 0.0075, GOLD, **k)
    gtube(F, (0.011, 0.45, W / 2 - 0.45), (0.013, 0.45, W / 2 - 0.45), 0.13, GOLD, seg=16, **k)
    gtube(F, (0.012, 0.45, W / 2 - 0.45), (0.014, 0.45, W / 2 - 0.45), 0.11, BLACK, seg=16, **k)
    F.make('piatto_filetti', r, col)
    text('piatto_import', 'ИМПОРТ', 0.045, r, col, GOLD, face_x(0.015, 0.435, W / 2 - 0.45), extrude=0.0)
    # dietro il vetro, il cartello rosso appeso a due catenelle
    C = fk.Part(7)
    cz = -W / 2 + 1.15
    gbox(C, -0.12, -0.11, 1.15, 1.5, cz - 0.42, cz + 0.42, (0.78, 0.12, 0.1), **k)
    for s in (-1, 1):
        gtube(C, (-0.115, 1.5, cz + s * 0.35), (-0.115, H - 0.07, cz + s * 0.35), 0.004, GOLD_D, seg=3, **k)
    C.make('cartello', r, col)
    text('scritta_cartello', 'РАСПРОДАЖА', 0.09, r, col, (0.95, 0.93, 0.85), face_x(-0.105, 1.29, cz), extrude=0.0)
    return [r]


def stender():
    roots = []
    for i, v in enumerate(['lunghe', 'corte']):
        r, col = fk.root('stender-vestiti-' + v, x=i * 2.5)
        P = fk.Part(10 + i)
        Y = 1.7 if v == 'lunghe' else 1.45
        for s in (-1, 1):
            gcyl(P, 0, s * 0.8, 0.03, Y, 0.02, STEEL, seg=8, **k)
            gbox(P, -0.25, 0.25, 0.02, 0.05, s * 0.8 - 0.025, s * 0.8 + 0.025, STEEL, **k)
            for t in (-1, 1):  # rotelle
                gtube(P, (t * 0.24, 0.03, s * 0.8 - 0.02), (t * 0.24, 0.03, s * 0.8 + 0.02), 0.03, BLACK, seg=10, **k)
            P.blob(0, -(s * 0.8), Y + 0.01, 0.03, 0.03, 0.03, STEEL, seg=8, rings=4, **k)
        gtube(P, (0, Y, -0.8), (0, Y, 0.8), 0.015, STEEL, seg=8, **k)
        gtube(P, (0, 0.25, -0.8), (0, 0.25, 0.8), 0.012, STEEL, seg=6, **k)  # traversa bassa
        # cartellino col prezzo appeso alla sbarra
        gbox(P, -0.003, 0.003, Y - 0.18, Y - 0.06, 0.72, 0.8, (0.95, 0.93, 0.85), **k)
        # i dischi delle taglie infilati sulla sbarra, bianchi e rossi
        for z, c in ((-0.42, (0.95, 0.93, 0.88)), (0.02, (0.78, 0.14, 0.1)), (0.44, (0.95, 0.93, 0.88))):
            gtube(P, (0, Y - 0.07, z), (0, Y - 0.07, z + 0.006), 0.075, c, seg=14, **k)
            gtube(P, (0, Y - 0.1, z - 0.001), (0, Y - 0.1, z + 0.007), 0.02, BLACK, seg=8, **k)
        P.make('stender', r, col)
        roots.append(r)
    return roots


def manichino():
    r, col = fk.root('manichino')
    P = fk.Part(20)
    J = fk.Part(21)
    T = fk.Part(22)
    SKIN = (0.88, 0.84, 0.78)
    gcyl(P, 0, 0, 0, 0.04, 0.2, BLACK, seg=16, **k)
    gcyl(P, 0, 0, 0.04, 0.45, 0.025, STEEL, seg=8, **k)
    for s in (-1, 1):  # gambe nei pantaloni, coi risvolti, e le scarpe a punta
        T.cyl(0, -(s * 0.1), 0.42, 1.0, 0.075, N, r1=0.085, seg=10, **k)
        T.cyl(0, -(s * 0.1), 0.42, 0.46, 0.08, (0.5, 0.5, 0.5), seg=10, **k)
        P.blob(0.06, -(s * 0.1), 0.43, 0.13, 0.045, 0.035, BLACK, seg=8, rings=4, **k)
    T.blob(0, 0, 1.0, 0.16, 0.22, 0.12, N, seg=12, rings=6, **k)  # bacino
    # giacca: busto, revers, bottoni, maniche, tasche
    J.blob(0, 0, 1.28, 0.17, 0.27, 0.36, N, seg=14, rings=8, **k)
    for s in (-1, 1):
        gbox(J, 0.14, 0.17, 1.3, 1.52, s * 0.04, s * 0.04 + s * 0.09 if s > 0 else s * 0.04, (0.5, 0.5, 0.5), rot=(0, 0, 0), **k) if False else None
        gbox(J, 0.15, 0.175, 1.3, 1.52, min(s * 0.03, s * 0.12), max(s * 0.03, s * 0.12), (0.5, 0.5, 0.5), rot=(s * 0.3, 0, 0), **k)
        J.blob(0, -(s * 0.32), 1.25, 0.07, 0.07, 0.3, N, seg=10, rings=6, **k)
        gbox(J, 0.14, 0.17, 1.05, 1.08, min(s * 0.06, s * 0.16), max(s * 0.06, s * 0.16), (0.5, 0.5, 0.5), **k)
        P.blob(0, -(s * 0.35), 0.92, 0.05, 0.05, 0.06, SKIN, seg=8, rings=4, **k)
    for y in (1.12, 1.22):
        P.blob(0.17, 0, y, 0.01, 0.014, 0.014, (0.15, 0.12, 0.1), seg=6, rings=3, **k)
    gbox(P, 0.14, 0.17, 1.38, 1.5, -0.03, 0.03, (0.9, 0.9, 0.88), **k)  # camicia nello scollo
    gcyl(P, 0, 0, 1.6, 1.7, 0.045, SKIN, seg=10, **k)
    P.blob(0, 0, 1.82, 0.12, 0.13, 0.16, SKIN, seg=12, rings=8, **k)  # testa liscia, senza faccia
    gcyl(P, 0, 0, 1.66, 1.68, 0.05, STEEL, seg=10, **k)  # il giunto del collo
    # cappello nero a tesa, col nastro
    gcyl(P, 0, 0, 1.93, 1.945, 0.21, BLACK, seg=18, **k)
    gcyl(P, 0, 0, 1.945, 2.08, 0.125, BLACK, r1=0.11, seg=14, **k)
    gcyl(P, 0, 0, 1.945, 1.98, 0.127, (0.45, 0.1, 0.08), seg=14, **k)
    P.blob(0, 0, 2.08, 0.1, 0.06, 0.012, (0.04, 0.04, 0.05), seg=10, rings=4, **k)  # l'ammaccatura in cima
    # colletto, cravatta col nodo, fazzoletto d'oro nel taschino
    for s in (-1, 1):
        gbox(P, 0.155, 0.175, 1.47, 1.53, min(s * 0.005, s * 0.05), max(s * 0.005, s * 0.05), (0.92, 0.92, 0.9),
             rot=(s * 0.5, 0, 0), **k)
    TIE = (0.5, 0.08, 0.1)
    P.blob(0.175, 0, 1.46, 0.015, 0.022, 0.02, TIE, seg=6, rings=4, **k)
    gbox(P, 0.168, 0.18, 1.2, 1.44, -0.025, 0.025, TIE, taper=0.0, **k)
    gbox(P, 0.168, 0.181, 1.17, 1.21, -0.02, 0.02, TIE, rot=(0.78, 0, 0), **k)
    P.blob(0.17, -0.12, 1.38, 0.01, 0.025, 0.03, GOLD, seg=6, rings=3, **k)
    P.make('manichino', r, col)
    J.make('colore_giacca', r, col)
    T.make('colore_pantaloni', r, col)
    return [r]


def scaffale_scarpe():
    r, col = fk.root('scaffale-scarpe')
    P = fk.Part(30)
    gbox(P, -0.02, 0, 0, 1.6, -0.9, 0.9, WOOD, **k)
    for s in (-1, 1):
        gbox(P, 0, 0.32, 0, 1.62, s * 0.9 - 0.02, s * 0.9 + 0.02, (0.4, 0.25, 0.14), **k)
    for y in (0.15, 0.55, 0.95, 1.35):
        gbox(P, 0, 0.32, y - 0.03, y, -0.9, 0.9, WOOD, **k)
        gbox(P, 0.3, 0.33, y - 0.04, y + 0.01, -0.9, 0.9, GOLD_D, **k)  # bordino d'ottone
    gbox(P, 0, 0.34, 1.6, 1.64, -0.92, 0.92, (0.4, 0.25, 0.14), **k)
    for y in (0.15, 0.55, 0.95, 1.35):  # cartellini dei prezzi sotto ogni paio
        for z in (-0.72, -0.36, 0, 0.36, 0.72):
            gbox(P, 0.33, 0.335, y - 0.035, y + 0.0, z - 0.04, z + 0.04, (0.95, 0.93, 0.86), **k)
    # le scatole delle scarpe impilate sopra, di cartone, coi coperchi
    BOX = [(0.75, 0.6, 0.42), (0.85, 0.82, 0.78), (0.55, 0.35, 0.22), (0.2, 0.2, 0.22)]
    for i, (z, y, rz) in enumerate([(-0.6, 1.64, 0.0), (-0.58, 1.78, 0.06), (-0.62, 1.92, -0.04), (0.1, 1.64, 0.03),
                                    (0.12, 1.78, -0.05), (0.6, 1.64, 0.0)]):
        c = BOX[i % 4]
        gbox(P, 0.02, 0.3, y, y + 0.11, z - 0.17, z + 0.17, c, rot=(0, rz, 0), **k)
        gbox(P, 0.015, 0.305, y + 0.1, y + 0.14, z - 0.175, z + 0.175, tuple(x * 0.85 for x in c), rot=(0, rz, 0), **k)
    P.make('scaffale', r, col)
    return [r]


def specchio():
    r, col = fk.root('specchio-negozio')
    P = fk.Part(40)
    for s in (-1, 1):
        gbox(P, -0.06, 0.01, 0.05, 1.95, s * 0.4 - 0.07, s * 0.4, GOLD_D, **k) if s > 0 else \
            gbox(P, -0.06, 0.01, 0.05, 1.95, -0.4, -0.33, GOLD_D, **k)
    gbox(P, -0.06, 0.01, 0.05, 0.12, -0.4, 0.4, GOLD_D, **k)
    gbox(P, -0.06, 0.01, 1.88, 1.95, -0.4, 0.4, GOLD_D, **k)
    # cimasa a riccioli e rosette agli angoli
    for z in (-0.25, 0, 0.25):
        P.blob(0.0, -z, 1.98, 0.03, 0.09 if z == 0 else 0.06, 0.05, GOLD, seg=8, rings=4, **k)
    for y in (0.085, 1.915):
        for s in (-1, 1):
            P.blob(0.015, -(s * 0.365), y, 0.015, 0.035, 0.035, GOLD, seg=8, rings=4, **k)
    gbox(P, 0.005, 0.015, 0.12, 0.14, -0.33, 0.33, GOLD, **k)
    gbox(P, 0.005, 0.015, 1.86, 1.88, -0.33, 0.33, GOLD, **k)
    gbox(P, -0.1, 0.06, 0, 0.06, -0.45, 0.45, WOOD, **k)
    # una sciarpa a righe lasciata sull'angolo della cornice
    SC = [(0.7, 0.13, 0.12), (0.92, 0.88, 0.78)]
    for j in range(7):
        gbox(P, 0.012, 0.035, 1.95 - j * 0.09, 1.95 - j * 0.09 + 0.09, 0.3, 0.4, SC[j % 2], **k)
    for j in range(4):
        gbox(P, -0.08, -0.055, 1.95 - j * 0.09, 1.95 - j * 0.09 + 0.09, 0.3, 0.4, SC[j % 2], **k)
    gbox(P, -0.08, 0.035, 1.95, 1.99, 0.3, 0.4, SC[0], **k)
    P.make('cornice', r, col)
    G = fk.Part(41)
    gbox(G, 0, 0.012, 0.12, 1.88, -0.33, 0.33, (0.72, 0.8, 0.84), **k)
    G.make('vetro_specchio', r, col)
    return [r]


def banco():
    r, col = fk.root('banco-vestiti')
    P = fk.Part(50)
    gbox(P, -0.3, 0.3, 0, 0.95, -1.2, 1.2, WOOD, **k)
    for z in (-0.6, 0.6):  # pannelli
        gbox(P, 0.3, 0.315, 0.12, 0.83, z - 0.52, z + 0.52, (0.38, 0.23, 0.13), **k)
    gbox(P, 0.3, 0.32, 0.02, 0.08, -1.2, 1.2, (0.3, 0.18, 0.1), **k)  # zoccolo
    gbox(P, -0.34, 0.34, 0.95, 0.99, -1.22, 1.22, CREAM, **k)
    # registratore di cassa coi tasti
    gbox(P, -0.25, 0.05, 0.99, 1.11, 0.3, 0.7, (0.25, 0.25, 0.27), **k)
    gbox(P, -0.24, 0.02, 1.11, 1.25, 0.35, 0.65, (0.3, 0.3, 0.32), rot=(0, 0, 0.3), **k)
    for a in range(3):
        for b in range(4):
            gbox(P, -0.04 - a * 0.05, -0.01 - a * 0.05, 1.16 + a * 0.015, 1.18 + a * 0.015, 0.39 + b * 0.065, 0.43 + b * 0.065,
                 (0.85, 0.83, 0.78) if (a + b) % 4 else GOLD, **k)
    # il sacchetto di plastica col logo, coi manici
    gbox(P, 0, 0.22, 0.99, 1.33, 0.85, 1.12, (0.92, 0.92, 0.9), **k)
    for z in (0.9, 1.07):
        gtube(P, (0.04, 1.33, z), (0.11, 1.42, z), 0.006, (0.92, 0.92, 0.9), seg=4, **k)
        gtube(P, (0.11, 1.42, z), (0.18, 1.33, z), 0.006, (0.92, 0.92, 0.9), seg=4, **k)
    P.blob(0.225, -0.985, 1.15, 0.005, 0.07, 0.07, GOLD, seg=10, rings=4, **k)
    # un vaso di caramelle e il campanello da banco
    gcyl(P, 0.15, -1.05, 0.99, 1.01, 0.05, STEEL, seg=10, **k)
    # la calcolatrice
    gbox(P, 0.05, 0.21, 0.99, 1.01, -0.2, -0.06, (0.2, 0.2, 0.22), rot=(0, 0.15, 0), **k)
    gbox(P, 0.16, 0.2, 1.01, 1.012, -0.18, -0.08, (0.55, 0.62, 0.5), rot=(0, 0.15, 0), **k)
    for a in range(3):
        for b in range(3):
            gbox(P, 0.065 + a * 0.03, 0.085 + a * 0.03, 1.01, 1.016, -0.185 + b * 0.035, -0.165 + b * 0.035,
                 (0.85, 0.83, 0.78), rot=(0, 0.15, 0), **k)
    # il quaderno delle vendite aperto, con la penna
    for s in (-1, 1):
        gbox(P, -0.2, 0.02, 0.99, 1.0, 0.0 + (0.11 if s > 0 else 0), 0.11 + (0.11 if s > 0 else 0), (0.95, 0.93, 0.86),
             rot=(s * 0.05, 0.1, 0), **k)
    for j in range(6):
        gbox(P, -0.18 + j * 0.03, -0.175 + j * 0.03, 1.0, 1.002, 0.02, 0.2, (0.5, 0.55, 0.7), rot=(0, 0.1, 0), **k)
    gtube(P, (-0.1, 1.005, 0.14), (0.05, 1.005, 0.2), 0.005, (0.15, 0.25, 0.6), seg=4, **k)
    # il metro da sarto che pende dal banco
    gbox(P, 0.1, 0.34, 0.99, 0.993, 0.3, 0.33, (0.95, 0.85, 0.3), **k)
    gbox(P, 0.34, 0.343, 0.55, 0.993, 0.3, 0.33, (0.95, 0.85, 0.3), **k)
    # il telefono, nero, dietro il registratore
    gbox(P, -0.32, -0.12, 0.99, 1.06, 0.78, 0.98, (0.1, 0.1, 0.11), taper=0.25, **k)
    gtube(P, (-0.14, 1.02, 0.88), (-0.11, 1.05, 0.88), 0.045, (0.85, 0.83, 0.78), seg=12, **k)
    gbox(P, -0.24, -0.2, 1.08, 1.11, 0.76, 1.0, (0.1, 0.1, 0.11), **k)
    for zz in (0.75, 1.01):
        P.blob(-0.22, -zz, 1.1, 0.035, 0.03, 0.025, (0.1, 0.1, 0.11), seg=8, rings=4, **k)
    P.blob(0.15, 1.05, 1.03, 0.04, 0.04, 0.025, (0.8, 0.8, 0.82), seg=8, rings=4, **k)
    P.make('banco', r, col)
    gcol('col_banco', -0.34, 0.34, 0, 0.99, -1.22, 1.22, r, col)
    return [r]


ASSETS = {'insegna-vestiti': insegna, 'logo-vestiti': logo_vestiti, 'vetrata-vestiti': vetrata,
          'stender-vestiti': stender, 'manichino': manichino, 'scaffale-scarpe': scaffale_scarpe,
          'specchio-negozio': specchio, 'banco-vestiti': banco}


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
