# Il filobus del viale (asset `filobus`, catalogo `veicoli/veicoli.ts`), fatto con fredkit in coordinate del gioco:
# davanti +x, destra +z (le porte), origine a terra al centro. Lungo 11, largo 2.5, il tetto a 3.05: lo stesso
# ingombro di prima, così traffico e fermate non cambiano. Le due aste che salgono ai fili le disegna il gioco
# (dipendono dalla corsia): partono dalle basi sul tetto, a x 1.0 e y 3.25.
# Vetri `vetro_` (trasparenti: dentro si vedono sedili e maniglioni), luci `luce_` (fari, cartello della linea).
# Si lancia: filobus.run(cartella blender/).
import math, builtins
import sputnik as S
fk = builtins.fk
gbox, gcyl, gtube = S.gbox, S.gcyl, S.gtube

k = dict(dirt=False)
CREAM = (0.86, 0.82, 0.68)
CREAM_D = (0.74, 0.7, 0.58)
BLUE = (0.2, 0.32, 0.55)
BLACK = (0.07, 0.07, 0.08)
RUBBER = (0.12, 0.12, 0.12)
STEEL = (0.45, 0.46, 0.47)
CHROME = (0.7, 0.71, 0.72)
GLASS = (0.42, 0.5, 0.52)
SEAT = (0.55, 0.22, 0.16)
POLE = (0.85, 0.7, 0.2)
FLOOR = (0.3, 0.28, 0.26)
RED = (0.75, 0.12, 0.1)
AMBER = (0.95, 0.6, 0.15)

L, W = 5.5, 1.25          # mezza lunghezza, mezza larghezza
Y0, BELT, WIN0, WIN1, ROOF = 0.35, 1.0, 1.25, 2.35, 2.95
AXLES = (3.55, -2.45)
R = 0.5                   # raggio delle ruote
DOORS = ((4.25, 5.1), (0.0, 1.25), (-4.45, -3.2))   # x da..a, sul lato destro (+z)


def side_spans(x0, x1, holes):
    """i tratti fra x0 e x1 che non cadono nei buchi"""
    out, x = [], x0
    for a, b in sorted(holes):
        if a > x:
            out.append((x, a))
        x = max(x, b)
    if x < x1:
        out.append((x, x1))
    return out


def run(folder):
    import os, logging
    logging.disable(logging.INFO)
    builtins.fk_new()
    r, col = fk.root('filobus', x=0)
    P = fk.Part(700)      # carrozzeria e meccanica
    G = fk.Part(701)      # vetri
    Lt = fk.Part(702)     # luci
    I = fk.Part(703)      # dentro

    arches = [(a - R - 0.12, a + R + 0.12) for a in AXLES]
    # ---- fianchi: fascia blu in basso (con i passaruota), crema sopra, montanti fra i finestrini
    for s in (-1, 1):
        zo = s * W
        zi = s * (W - 0.05)
        z0, z1 = min(zo, zi), max(zo, zi)
        holes_low = arches + (list(DOORS) if s > 0 else [])
        holes_up = list(DOORS) if s > 0 else []
        for a, b in side_spans(-L, L, holes_low):
            gbox(P, a, b, Y0, BELT, z0, z1, BLUE, **k)
        for a in AXLES:  # sopra il passaruota: il blu fa l'arco
            gbox(P, a - R - 0.12, a + R + 0.12, 0.95, BELT, z0, z1, BLUE, **k)
            # il fondo del passaruota: da fuori non si vedono i sedili
            gbox(P, a - R - 0.12, a + R + 0.12, 0.3, 0.98, s * (W - 0.36) - 0.02, s * (W - 0.36) + 0.02, BLACK, **k)
            # il bordo di gomma nera del passaruota
            gbox(P, a - R - 0.12, a + R + 0.12, BELT - 0.05, BELT, s * (W + 0.005) - 0.015, s * (W + 0.005) + 0.015, BLACK, **k)
        for a, b in side_spans(-L, L, holes_up):
            gbox(P, a, b, BELT, WIN0, z0, z1, CREAM, **k)
            gbox(P, a, b, WIN1, ROOF, z0, z1, CREAM, **k)
        # la riga blu sotto i finestrini
        for a, b in side_spans(-L + 0.05, L - 0.05, holes_up):
            gbox(P, a, b, WIN0 - 0.12, WIN0 - 0.06, s * (W + 0.004) - 0.004, s * (W + 0.004) + 0.004, BLUE, **k)
        # finestrini: un vetro lungo e i montanti sopra
        x = -L + 0.25
        posts = []
        while x < L - 0.6:
            posts.append(x)
            x += 1.3
        for a, b in side_spans(-L + 0.15, L - 0.55, holes_up):
            gbox(G, a, b, WIN0, WIN1, s * (W - 0.03) - 0.005, s * (W - 0.03) + 0.005, GLASS, **k)
            # i vasistas in cima, coi telai scuri
            gbox(P, a, b, WIN1 - 0.32, WIN1 - 0.29, z0 - 0.005, z1 + 0.005, BLACK, **k)
        for px in posts + [L - 0.55]:
            if any(a - 0.05 < px < b + 0.05 for a, b in holes_up):
                continue
            gbox(P, px - 0.06, px + 0.06, WIN0, WIN1, z0, z1, CREAM, **k)
        gbox(P, -L + 0.05, -L + 0.15, WIN0, WIN1, z0, z1, CREAM, **k)
    # ---- porte a libro sul lato destro: due ante a vetri, telaio scuro, gradino
    for a, b in DOORS:
        z = W - 0.04
        mid = (a + b) / 2
        for x0, x1 in ((a, mid), (mid, b)):
            gbox(P, x0 + 0.01, x1 - 0.01, Y0 + 0.05, WIN1, z - 0.02, z + 0.01, BLACK, **k)
            gbox(G, x0 + 0.07, x1 - 0.07, 1.05, WIN1 - 0.06, z + 0.012, z + 0.018, GLASS, **k)
            gbox(G, x0 + 0.07, x1 - 0.07, Y0 + 0.15, 0.9, z + 0.012, z + 0.018, GLASS, **k)
            gbox(P, x0 + 0.04, x1 - 0.04, 0.9, 1.05, z + 0.01, z + 0.025, CREAM_D, **k)
        gbox(P, a, b, WIN1, ROOF, z - 0.01, W, CREAM, **k)
        gbox(P, a, b, 0.28, Y0, W - 0.35, W - 0.05, BLACK, **k)  # gradino
        gbox(I, a + 0.1, b - 0.1, Y0, 0.55, W - 0.4, W - 0.06, FLOOR, **k)
    # ---- muso: parabrezza in due, cartello della linea, fari tondi, paraurti
    gbox(P, L - 0.06, L, Y0, BELT, -W, W, BLUE, **k)
    gbox(P, L - 0.06, L, BELT, 1.15, -W, W, CREAM, **k)
    gbox(P, L - 0.06, L, 2.45, ROOF, -W, W, CREAM, **k)
    for zc in (-0.6, 0.6):
        gbox(G, L - 0.05, L - 0.03, 1.15, 2.45, zc - 0.56, zc + 0.56, GLASS, rot=(0, 0, 0.06), **k)
    for zc in (-W + 0.03, 0.0, W - 0.03):
        gbox(P, L - 0.07, L + 0.01, 1.15, 2.45, zc - 0.04, zc + 0.04, BLACK, rot=(0, 0, 0.06), **k)
    gbox(P, L - 0.07, L + 0.01, 1.12, 1.17, -W, W, BLACK, **k)
    gbox(P, L - 0.07, L + 0.01, 2.43, 2.48, -W, W, BLACK, **k)
    # cartello della linea, acceso, sopra il parabrezza
    gbox(P, L - 0.02, L + 0.03, 2.55, 2.88, -0.75, 0.75, BLACK, **k)
    gbox(Lt, L + 0.03, L + 0.04, 2.6, 2.83, -0.68, 0.68, (0.95, 0.85, 0.55), **k)
    # tergicristalli
    for zc in (-0.6, 0.6):
        gtube(P, (L + 0.01, 1.2, zc - 0.25), (L + 0.03, 1.75, zc + 0.05), 0.01, BLACK, seg=4, **k)
    # fari: due tondi per lato, la freccia arancio fuori, la mascherina
    for s in (-1, 1):
        for dz in (0.88, 0.62):
            gtube(P, (L - 0.01, 0.68, s * dz), (L + 0.03, 0.68, s * dz), 0.1, CHROME, seg=10, **k)
            gtube(Lt, (L + 0.03, 0.68, s * dz), (L + 0.04, 0.68, s * dz), 0.08, (0.98, 0.95, 0.8), seg=10, **k)
        gbox(Lt, L + 0.0, L + 0.04, 0.86, 0.94, s * 1.0, s * 1.0 + s * 0.16, AMBER, **k)
    for i in range(5):
        gbox(P, L, L + 0.015, 0.5 + i * 0.08, 0.53 + i * 0.08, -0.35, 0.35, BLACK, **k)
    gbox(P, L - 0.05, L + 0.12, 0.3, 0.45, -W - 0.02, W + 0.02, BLACK, **k)  # paraurti
    # specchietti sui bracci
    for s in (-1, 1):
        gtube(P, (L - 0.05, 2.2, s * (W - 0.02)), (L + 0.25, 2.25, s * (W + 0.2)), 0.015, BLACK, seg=4, **k)
        gbox(P, L + 0.2, L + 0.26, 1.85, 2.25, s * (W + 0.2) - 0.1, s * (W + 0.2) + 0.1, BLACK, **k)
    # ---- coda: lunotto, fanali rossi, scaletta per il tetto, paraurti
    gbox(P, -L, -L + 0.06, Y0, BELT, -W, W, BLUE, **k)
    gbox(P, -L, -L + 0.06, BELT, 1.55, -W, W, CREAM, **k)
    gbox(P, -L, -L + 0.06, 2.4, ROOF, -W, W, CREAM, **k)
    gbox(P, -L, -L + 0.06, 1.55, 2.4, -W, -W + 0.15, CREAM, **k)
    gbox(P, -L, -L + 0.06, 1.55, 2.4, W - 0.15, W, CREAM, **k)
    gbox(G, -L + 0.02, -L + 0.04, 1.55, 2.4, -W + 0.15, W - 0.15, GLASS, **k)
    for s in (-1, 1):
        gbox(Lt, -L - 0.02, -L, 0.6, 0.78, s * 1.0, s * 1.0 + s * 0.18, RED, **k)
        gbox(Lt, -L - 0.02, -L, 0.8, 0.88, s * 1.0, s * 1.0 + s * 0.18, AMBER, **k)
    gbox(P, -L - 0.1, -L + 0.05, 0.3, 0.45, -W - 0.02, W + 0.02, BLACK, **k)
    for zc in (-0.25, 0.25):
        gbox(P, -L - 0.06, -L - 0.03, 1.3, ROOF + 0.05, zc - 0.015, zc + 0.015, STEEL, **k)
    for i in range(7):
        y = 1.4 + i * 0.22
        gbox(P, -L - 0.06, -L - 0.03, y, y + 0.025, -0.25, 0.25, STEEL, **k)
    # ---- tetto: bordo arrotondato, la cassa delle apparecchiature, le basi delle aste, la passerella
    gbox(P, -L, L, ROOF, ROOF + 0.06, -W + 0.08, W - 0.08, CREAM, **k)
    for s in (-1, 1):
        gbox(P, -L, L, ROOF - 0.02, ROOF + 0.03, s * (W - 0.08) - 0.08, s * (W - 0.08) + 0.08, CREAM,
             rot=(s * 0.5, 0, 0), **k)
    gbox(P, L - 0.3, L + 0.01, ROOF - 0.03, ROOF + 0.04, -W + 0.05, W - 0.05, CREAM, rot=(0, 0, -0.3), **k)
    gbox(P, -1.6, 2.4, ROOF + 0.06, ROOF + 0.28, -0.75, 0.75, (0.52, 0.53, 0.52), **k)
    for i in range(6):
        x = -1.4 + i * 0.6
        gbox(P, x, x + 0.4, ROOF + 0.28, ROOF + 0.3, -0.6, 0.6, (0.4, 0.41, 0.4), **k)
    for zc in (-0.3, 0.3):
        gbox(P, 0.8, 1.2, ROOF + 0.06, 3.22, zc - 0.12, zc + 0.12, BLACK, **k)
        gcyl(P, 1.0, zc, 3.18, 3.27, 0.07, STEEL, seg=8, **k)
        # le molle che tengono le aste contro i fili
        gtube(P, (0.85, 3.2, zc), (0.35, 3.3, zc), 0.03, STEEL, seg=6, **k)
    # i ganci dove si legano le aste quando il filobus è giù dai fili
    for zc in (-0.3, 0.3):
        gbox(P, -4.6, -4.5, ROOF + 0.06, ROOF + 0.25, zc - 0.05, zc + 0.05, BLACK, **k)
    # sotto: telaio scuro fra le ruote
    gbox(P, -L + 0.3, L - 0.3, 0.25, Y0, -W + 0.15, W - 0.15, BLACK, **k)
    # ---- ruote: gomma, cerchio, mozzo
    for a in AXLES:
        for s in (-1, 1):
            z0, z1 = s * (W - 0.3), s * (W + 0.01)
            gtube(P, (a, R, z0), (a, R, z1), R, RUBBER, seg=14, **k)
            gtube(P, (a, R, z1), (a, R, z1 + s * 0.005), 0.3, STEEL, seg=10, **k)
            gtube(P, (a, R, z1), (a, R, z1 + s * 0.05), 0.09, (0.3, 0.3, 0.3), seg=8, **k)
    # ---- dentro: pavimento, sedili rossi, maniglioni gialli, il posto di guida
    gbox(I, -L + 0.06, L - 0.06, 0.5, 0.56, -W + 0.05, W - 0.05, FLOOR, **k)
    gbox(I, -L + 0.06, L - 0.06, ROOF - 0.04, ROOF, -W + 0.05, W - 0.05, (0.8, 0.78, 0.7), **k)
    for s in (-1, 1):
        for x in [-4.9, -2.9, -2.2, -1.5, -0.5, 1.8, 2.5, 3.2]:
            if s > 0 and any(a - 0.3 < x < b + 0.3 for a, b in DOORS):
                continue
            if any(a - 0.25 < x < b + 0.25 for a, b in arches):  # sopra le ruote niente sedili
                continue
            zc = s * (W - 0.4)
            gbox(I, x - 0.22, x + 0.22, 0.56, 0.98, zc - 0.36, zc + 0.36, SEAT, **k)
            gbox(I, x - 0.27, x - 0.17, 0.98, 1.55, zc - 0.36, zc + 0.36, SEAT, **k)
    for x in (-3.6, -1.0, 1.5, 3.8):
        gtube(I, (x, 0.56, 0.25), (x, ROOF - 0.04, 0.25), 0.02, POLE, seg=6, **k)
    for s in (-1, 1):
        gtube(I, (-L + 0.3, 2.3, s * 0.45), (L - 0.8, 2.3, s * 0.45), 0.018, POLE, seg=6, **k)
    gbox(I, 4.3, 4.8, 0.56, 1.05, -W + 0.1, -0.35, (0.2, 0.2, 0.22), **k)   # sedile dell'autista
    gbox(I, 4.25, 4.35, 1.05, 1.7, -W + 0.1, -0.35, (0.2, 0.2, 0.22), **k)
    gbox(I, 5.0, 5.4, 0.56, 1.2, -W + 0.1, W - 0.3, (0.25, 0.25, 0.27), **k)  # cruscotto
    gtube(I, (5.0, 1.35, -0.75), (5.08, 1.42, -0.75), 0.2, BLACK, seg=12, caps=False, **k)
    # paratia dietro l'autista
    gbox(I, 4.1, 4.15, 0.56, 1.9, -W + 0.06, -0.1, (0.45, 0.42, 0.38), **k)

    P.make('filobus', r, col)
    I.make('dentro', r, col)
    G.make('vetro_finestrini', r, col)
    Lt.make('luce_fari', r, col)
    fk.lay_out()
    return fk.export_all(os.path.join(folder, 'filobus'), 'filobus')
