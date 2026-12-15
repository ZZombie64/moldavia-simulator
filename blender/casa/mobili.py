# Mobili di casa fatti in Blender (catalogo `casa/`): il pensile e la mensola della cucina, che adesso si frugano
# (chiuso / aperto, items/drawers.ts), e i mobili nuovi. Coordinate del gioco: x davanti, y su, z di lato;
# origine a terra sotto il mobile (anche per quelli appesi). Pezzi coi colori della casa in `colore_<slot>`.
# Si lancia: mobili.run(cartella blender/, [id...]).
import math, random, builtins
import sputnik as S
fk = builtins.fk
gbox, gcyl, gtube, gcol = S.gbox, S.gcyl, S.gtube, S.gcol

k = dict(dirt=False)
ENAMEL = (0.86, 0.84, 0.78)
CREAM = (0.88, 0.84, 0.72)
WOOD = (0.55, 0.38, 0.22)
LWOOD = (0.72, 0.55, 0.34)
DWOOD = (0.3, 0.2, 0.12)
METAL = (0.55, 0.56, 0.56)
CHROME = (0.78, 0.8, 0.82)
BLACK = (0.07, 0.07, 0.08)
WHITE = (0.93, 0.92, 0.88)
LACE = (0.95, 0.94, 0.9)
GLASS = (0.55, 0.65, 0.66)
JAM = [(0.62, 0.12, 0.1), (0.35, 0.45, 0.18), (0.82, 0.5, 0.12), (0.45, 0.15, 0.3), (0.85, 0.7, 0.3)]
LID = (0.72, 0.7, 0.62)


def ball(P, x, y, z, rx, ry, rz, c, seg=8, rings=5):
    P.blob(x, -z, y, rx, rz, ry, c, seg=seg, rings=rings, **k)


def jar(P, x, y, z, r, h, c, lid=LID, seg=10):
    """barattolo di vetro pieno di roba, col coperchio"""
    gcyl(P, x, z, y, y + h * 0.88, r, c, seg=seg, **k)
    gcyl(P, x, z, y + h * 0.88, y + h, r * 0.92, lid, seg=seg, **k)


def cup(P, x, y, z, r, c, h=None):
    h = h or r * 1.6
    gcyl(P, x, z, y, y + h, r * 0.85, c, r1=r, seg=10, **k)
    gtube(P, (x, y + h * 0.3, z + r), (x, y + h * 0.75, z + r * 1.4), 0.008, c, seg=4, **k)


def plates(P, x, y, z, r, n, c=WHITE, rim=(0.25, 0.4, 0.62)):
    for i in range(n):
        yy = y + i * 0.014
        gcyl(P, x, z, yy, yy + 0.01, r, c, r1=r * 1.04, seg=14, **k)
    gcyl(P, x, z, y + n * 0.014 - 0.004, y + n * 0.014, r * 1.05, rim, seg=14, **k)


# ============================================================ pensile (appeso fra 1.5 e 2.1 m)
def pensile():
    roots = []
    for v in ('chiuso', 'aperto'):
        op = v == 'aperto'
        r, col = fk.root(f'pensile-{v}', x=0 if not op else 1.6)
        P = fk.Part(11)
        D0, D1, Y0, Y1 = -0.17, 0.15, 1.5, 2.1
        # la cassa: fondo, cielo, fianchi, schiena, il ripiano in mezzo
        gbox(P, D0, D1, Y0, Y0 + 0.02, -0.5, 0.5, ENAMEL, **k)
        gbox(P, D0, D1, Y1 - 0.02, Y1, -0.5, 0.5, ENAMEL, **k)
        for s in (-1, 1):
            gbox(P, D0, D1, Y0, Y1, s * 0.5 - 0.01, s * 0.5 + 0.01, ENAMEL, **k)
        gbox(P, D0, D0 + 0.01, Y0, Y1, -0.5, 0.5, (0.78, 0.76, 0.7), **k)
        gbox(P, D0, D1, 1.79, 1.81, -0.49, 0.49, ENAMEL, **k)
        gbox(P, D0, D1 - 0.01, Y0 + 0.02, Y1 - 0.02, -0.004, 0.004, ENAMEL, **k)  # il montante in mezzo
        # sopra: la pentola smaltata e la scatola del tè (sempre lì, aperto o no)
        gcyl(P, -0.02, -0.28, Y1, Y1 + 0.16, 0.12, (0.78, 0.2, 0.15), seg=14, **k)
        gcyl(P, -0.02, -0.28, Y1 + 0.16, Y1 + 0.175, 0.125, WHITE, seg=14, **k)
        ball(P, -0.02, Y1 + 0.19, -0.28, 0.02, 0.015, 0.02, BLACK, seg=6, rings=3)
        gbox(P, -0.1, 0.06, Y1, Y1 + 0.2, 0.18, 0.32, (0.2, 0.42, 0.3), **k)
        gbox(P, 0.06, 0.062, Y1 + 0.05, Y1 + 0.15, 0.2, 0.3, (0.85, 0.7, 0.3), **k)
        # dentro, in alto: piatti, tazze, barattoli
        plates(P, -0.02, 1.81, -0.3, 0.11, 6)
        for i, z in enumerate((-0.08, 0.04)):
            cup(P, 0.03, 1.81, z, 0.04, (0.9, 0.88, 0.84) if i else (0.55, 0.15, 0.12))
        for i, z in enumerate((0.18, 0.3, 0.42)):
            jar(P, -0.04, 1.81, z, 0.045, 0.14, JAM[i])
        # in basso: lo zucchero, i fiammiferi, il macinino (lascia liberi i due posti della roba)
        jar(P, -0.08, 1.52, -0.42, 0.05, 0.17, (0.95, 0.94, 0.9))
        jar(P, -0.08, 1.52, 0.0, 0.05, 0.15, (0.82, 0.62, 0.3))
        gbox(P, -0.1, 0.0, 1.52, 1.68, 0.36, 0.46, (0.45, 0.3, 0.18), **k)
        gtube(P, (-0.05, 1.68, 0.41), (-0.05, 1.72, 0.41), 0.006, METAL, seg=4, **k)
        gtube(P, (-0.05, 1.72, 0.41), (0.02, 1.72, 0.41), 0.006, METAL, seg=4, **k)
        DOOR = (0.9, 0.88, 0.82)
        if not op:
            for s in (-1, 1):
                z0, z1 = (0.005, 0.495) if s > 0 else (-0.495, -0.005)
                gbox(P, D1, D1 + 0.02, Y0 + 0.01, Y1 - 0.01, z0, z1, DOOR, **k)
                gbox(P, D1 + 0.02, D1 + 0.024, Y0 + 0.06, Y1 - 0.06, z0 + 0.05, z1 - 0.05, (0.82, 0.8, 0.74), **k)
                hz = s * 0.06
                gtube(P, (D1 + 0.02, 1.62, hz), (D1 + 0.05, 1.62, hz), 0.007, CHROME, seg=5, **k)
                gtube(P, (D1 + 0.05, 1.6, hz), (D1 + 0.05, 1.7, hz), 0.007, CHROME, seg=5, **k)
            # una calamita a forma di fragola e il calendarietto attaccato con lo scotch
            ball(P, D1 + 0.03, 1.95, -0.3, 0.01, 0.025, 0.02, (0.8, 0.12, 0.1), seg=6, rings=3)
            gbox(P, D1 + 0.024, D1 + 0.028, 1.72, 1.9, 0.18, 0.32, WHITE, **k)
            gbox(P, D1 + 0.028, D1 + 0.03, 1.84, 1.89, 0.19, 0.31, (0.75, 0.15, 0.12), **k)
        else:
            for s in (-1, 1):
                # l'anta girata sul cardine (fuori, ai due capi): verso dell'anta in pianta (sin a, -s cos a)
                a, hz = 1.95, s * 0.5
                dx, dz = math.sin(a), -s * math.cos(a)
                cx, cz = D1 + 0.01 + dx * 0.245, hz + dz * 0.245
                gbox(P, cx - 0.01, cx + 0.01, Y0 + 0.01, Y1 - 0.01, cz - 0.245, cz + 0.245, DOOR, rot=(0, -s * a, 0), **k)
                hx2, hz2 = D1 + 0.01 + dx * 0.43, hz + dz * 0.43
                gtube(P, (hx2 + 0.02, 1.6, hz2), (hx2 + 0.02, 1.7, hz2), 0.007, CHROME, seg=5, **k)
            # frugato: un barattolo rovesciato, lo zucchero sparso
            gtube(P, (0.0, 1.57, -0.17), (0.1, 1.57, -0.06), 0.045, JAM[2], seg=10, **k)
            gbox(P, -0.05, 0.12, 1.52, 1.525, -0.2, 0.1, (0.95, 0.94, 0.9), **k)
        gcol(f'col_pensile-{v}', D0, D1 + 0.03, Y0, Y1, -0.5, 0.5, r, col)
        P.make(f'pensile-{v}', r, col)
        roots.append(r)
    return roots


# ============================================================ mensola delle spezie (appesa, davanti +x)
def mensola_spezie():
    roots = []
    for v in ('chiuso', 'aperto'):
        op = v == 'aperto'
        r, col = fk.root(f'mensola-spezie-{v}', x=0 if not op else 1.4)
        P = fk.Part(21)
        L = fk.Part(22)
        Y = 1.62
        # la mensola e le due mensoline di ferro battuto
        gbox(L, 0, 0.2, Y, Y + 0.03, -0.45, 0.45, LWOOD, **k)
        gbox(L, 0, 0.02, Y + 0.03, Y + 0.08, -0.45, 0.45, LWOOD, **k)  # la sponda dietro
        for z in (-0.33, 0.33):
            gtube(P, (0.005, Y - 0.15, z), (0.005, Y, z), 0.008, BLACK, seg=4, **k)
            gtube(P, (0.005, Y - 0.15, z), (0.17, Y - 0.005, z), 0.008, BLACK, seg=4, **k)
        # il pizzo appeso al bordo
        for i in range(18):
            z = -0.43 + i * 0.05
            gbox(P, 0.2, 0.203, Y - 0.04, Y + 0.03, z - 0.022, z + 0.022, LACE, **k)
            ball(P, 0.202, Y - 0.045, z, 0.003, 0.012, 0.012, LACE, seg=5, rings=3)
        # sotto: i ganci con le tazze, il mestolo, lo strofinaccio
        for i, z in enumerate((-0.3, -0.14, 0.02)):
            gtube(P, (0.03, Y - 0.02, z), (0.06, Y - 0.06, z), 0.004, CHROME, seg=4, **k)
            c = ((0.75, 0.25, 0.2), ENAMEL, (0.25, 0.42, 0.62))[i]
            gcyl(P, 0.07, z, Y - 0.17, Y - 0.08, 0.036, c, r1=0.04, seg=10, **k)
            gtube(P, (0.07, Y - 0.1, z - 0.04), (0.07, Y - 0.07, z - 0.04), 0.012, c, seg=5, **k)
        gtube(P, (0.05, Y - 0.04, 0.24), (0.05, Y - 0.42, 0.24), 0.008, CHROME, seg=5, **k)
        ball(P, 0.05, Y - 0.44, 0.24, 0.035, 0.025, 0.035, CHROME, seg=8, rings=4)
        gbox(P, 0.02, 0.03, Y - 0.38, Y - 0.02, 0.33, 0.43, (0.9, 0.88, 0.8), **k)
        for yy in (Y - 0.3, Y - 0.26):
            gbox(P, 0.03, 0.033, yy, yy + 0.015, 0.33, 0.43, (0.75, 0.15, 0.1), **k)
        # sopra: i vasetti delle spezie, il barattolone blu dei soldi della spesa
        top = Y + 0.03
        spice = [(0.75, 0.3, 0.12), (0.5, 0.45, 0.2), (0.85, 0.7, 0.3), (0.35, 0.2, 0.12)]
        if not op:
            for i in range(6):
                jar(P, 0.1, top, -0.38 + i * 0.075, 0.03, 0.1, spice[i % 4], lid=METAL, seg=8)
            gcyl(P, 0.1, 0.25, top, top + 0.16, 0.065, (0.25, 0.42, 0.62), seg=12, **k)
            gcyl(P, 0.1, 0.25, top + 0.16, top + 0.18, 0.068, (0.2, 0.35, 0.55), seg=12, **k)
            for yy in (top + 0.05, top + 0.1):
                gcyl(P, 0.1, 0.25, yy, yy + 0.012, 0.067, WHITE, seg=12, **k)
            jar(P, 0.1, top, 0.39, 0.04, 0.13, (0.95, 0.94, 0.9))
        else:
            # frugata: i vasetti spinti in fondo e di lato, uno rovesciato; la scatola blu aperta e vuota
            for i in range(4):
                jar(P, 0.06, top, -0.42 + i * 0.065, 0.03, 0.1, spice[i % 4], lid=METAL, seg=8)
            gtube(P, (0.13, top + 0.03, 0.3), (0.17, top + 0.03, 0.39), 0.03, spice[1], seg=8, **k)
            gbox(P, 0.11, 0.2, top, top + 0.004, 0.28, 0.44, spice[1], **k)
            gcyl(P, 0.06, 0.41, top, top + 0.16, 0.04, (0.95, 0.94, 0.9), seg=10, **k)
            gcyl(P, 0.08, 0.22, top, top + 0.16, 0.065, (0.25, 0.42, 0.62), seg=12, **k)
            gcyl(P, 0.08, 0.22, top + 0.155, top + 0.16, 0.06, (0.08, 0.1, 0.14), seg=12, **k)
            gtube(P, (0.2, top + 0.13, 0.25), (0.26, top + 0.06, 0.25), 0.068, (0.2, 0.35, 0.55), seg=12, **k)
        gcol(f'col_mensola-spezie-{v}', 0, 0.2, Y - 0.05, Y + 0.08, -0.45, 0.45, r, col)
        P.make(f'mensola-spezie-{v}', r, col)
        L.make('colore_legno', r, col)
        roots.append(r)
    return roots


# ============================================================ panca della cucina (davanti +x)
def panca_cucina():
    r, col = fk.root('panca-cucina')
    P, L, C = fk.Part(31), fk.Part(32), fk.Part(33)
    # cassone di legno (si alza il sedile: dentro le patate), schienale a doghe
    gbox(L, -0.25, 0.22, 0.05, 0.4, -0.65, 0.65, LWOOD, **k)
    gbox(L, -0.24, 0.24, 0.4, 0.43, -0.66, 0.66, LWOOD, **k)
    for z in (-0.6, 0.6):
        gbox(L, -0.24, 0.2, 0.0, 0.05, z - 0.04, z + 0.04, DWOOD, **k)
    for i in range(6):
        y = 0.5 + i * 0.07
        gbox(L, -0.25, -0.21, y, y + 0.05, -0.66, 0.66, LWOOD, **k)
    for z in (-0.66, 0.66):
        gbox(L, -0.26, -0.2, 0.43, 0.95, z - 0.025, z + 0.025, LWOOD, **k)
    gbox(L, -0.27, -0.19, 0.93, 0.97, -0.69, 0.69, LWOOD, **k)
    # pannelli intagliati sul davanti, i pomelli
    for z in (-0.33, 0.33):
        gbox(P, 0.22, 0.23, 0.1, 0.36, z - 0.27, z + 0.27, (0.48, 0.32, 0.18), **k)
        gbox(P, 0.23, 0.235, 0.15, 0.31, z - 0.2, z + 0.2, (0.62, 0.45, 0.27), **k)
        ball(P, 0.235, 0.33, z, 0.012, 0.012, 0.012, DWOOD, seg=6, rings=3)
    # i cuscini cuciti a mano, uno storto
    for i, z in enumerate((-0.33, 0.33)):
        gbox(C, -0.2, 0.22, 0.43, 0.5, z - 0.3, z + 0.3, (0.6, 0.3, 0.25), rot=(0, 0.04 * (i * 2 - 1), 0), **k)
        gbox(C, -0.23, -0.15, 0.5, 0.84, z - 0.27, z + 0.27, (0.6, 0.3, 0.25), rot=(0, 0, 0.1), **k)
    # un gatto di pezza? no: il giornale ripiegato
    gbox(P, 0.0, 0.18, 0.5, 0.515, -0.05, 0.18, (0.82, 0.8, 0.72), rot=(0, 0.3, 0), **k)
    gbox(P, 0.04, 0.12, 0.515, 0.517, 0.0, 0.12, (0.25, 0.25, 0.25), rot=(0, 0.3, 0), **k)
    gcol('col_panca-cucina', -0.27, 0.24, 0, 0.97, -0.69, 0.69, r, col)
    P.make('panca-cucina', r, col)
    L.make('colore_legno', r, col)
    C.make('colore_stoffa', r, col)
    return [r]


# ============================================================ tavolino del telefono col sedile (davanti +x)
def tavolino_telefono():
    r, col = fk.root('tavolino-telefono')
    P, L, C = fk.Part(41), fk.Part(42), fk.Part(43)
    # il piano del telefono a sinistra, il sedile imbottito a destra, tutto un mobile
    for x, z in ((-0.17, -0.42), (0.17, -0.42), (-0.17, 0.4), (0.17, 0.4), (-0.17, -0.02), (0.17, -0.02)):
        gbox(L, x - 0.02, x + 0.02, 0, 0.72 if z < 0 else 0.45, z - 0.02, z + 0.02, LWOOD, taper=0.2, **k)
    gbox(L, -0.2, 0.2, 0.72, 0.75, -0.46, 0.0, LWOOD, **k)
    gbox(L, -0.2, 0.2, 0.33, 0.35, -0.46, 0.0, LWOOD, **k)  # il ripiano dell'elenco
    gbox(L, -0.2, 0.2, 0.4, 0.43, 0.0, 0.44, LWOOD, **k)
    gbox(L, -0.21, -0.17, 0.43, 0.8, 0.0, 0.44, LWOOD, **k)  # lo schienalino
    gbox(C, -0.18, 0.2, 0.43, 0.5, 0.02, 0.42, (0.55, 0.15, 0.12), **k)
    gbox(C, -0.17, -0.13, 0.5, 0.76, 0.04, 0.4, (0.55, 0.15, 0.12), **k)
    for z in (0.12, 0.22, 0.32):  # i bottoni
        ball(P, 0.0, 0.502, z, 0.01, 0.006, 0.01, (0.4, 0.1, 0.08), seg=5, rings=3)
    # il centrino, il telefono a disco, la rubrica, la penna legata con lo spago
    gcyl(P, 0.0, -0.23, 0.75, 0.753, 0.16, LACE, seg=16, **k)
    T = (0.15, 0.4, 0.3)
    gbox(P, -0.1, 0.1, 0.753, 0.81, -0.32, -0.14, T, taper=0.25, **k)
    gtube(P, (0.06, 0.8, -0.23), (0.085, 0.82, -0.23), 0.06, (0.9, 0.9, 0.85), seg=14, **k)
    gtube(P, (0.08, 0.815, -0.23), (0.09, 0.825, -0.23), 0.02, BLACK, seg=8, **k)
    gtube(P, (-0.04, 0.83, -0.33), (-0.04, 0.83, -0.13), 0.025, T, seg=8, **k)
    for z in (-0.33, -0.13):
        ball(P, -0.04, 0.825, z, 0.035, 0.025, 0.04, T, seg=8, rings=4)
    gtube(P, (-0.1, 0.77, -0.15), (-0.18, 0.74, -0.05), 0.006, BLACK, seg=4, **k)  # il filo
    gbox(P, -0.12, 0.12, 0.35, 0.39, -0.42, -0.06, (0.78, 0.72, 0.5), **k)  # l'elenco del telefono
    gbox(P, 0.05, 0.16, 0.753, 0.765, -0.1, -0.02, (0.2, 0.3, 0.55), rot=(0, 0.2, 0), **k)
    gtube(P, (0.1, 0.77, -0.04), (0.16, 0.77, -0.01), 0.004, (0.85, 0.2, 0.15), seg=4, **k)
    gcol('col_tavolino-telefono', -0.21, 0.2, 0, 0.8, -0.46, 0.44, r, col)
    P.make('tavolino-telefono', r, col)
    L.make('colore_legno', r, col)
    C.make('colore_stoffa', r, col)
    return [r]


# ============================================================ scaffale delle conserve (davanti +x)
def scaffale_conserve():
    r, col = fk.root('scaffale-conserve')
    P = fk.Part(51)
    rnd = random.Random(52)
    M = (0.35, 0.42, 0.38)
    # scaffale di ferro verniciato, quattro ripiani di assi
    for x in (-0.18, 0.18):
        for z in (-0.45, 0.45):
            gbox(P, x - 0.015, x + 0.015, 0, 1.6, z - 0.015, z + 0.015, M, **k)
    for y in (0.05, 0.45, 0.85, 1.25):
        gbox(P, -0.19, 0.19, y, y + 0.025, -0.46, 0.46, LWOOD, **k)
        # file di barattoli: pomodori, cetrioli, marmellata, compote
        n = 6
        for i in range(n):
            if rnd.random() < 0.15:
                continue
            for x in (-0.08, 0.08):
                h = rnd.choice((0.16, 0.22, 0.26))
                jar(P, x, y + 0.025, -0.37 + i * 0.148, 0.055 if h > 0.2 else 0.045, h, rnd.choice(JAM),
                    lid=rnd.choice((LID, (0.75, 0.62, 0.25))))
    # in cima: il secchio smaltato e la damigiana piccola
    gcyl(P, -0.02, -0.25, 1.6, 1.6, 0.01, M, seg=6, **k)
    gcol('col_scaffale-conserve', -0.19, 0.19, 0, 1.6, -0.46, 0.46, r, col)
    P.make('scaffale-conserve', r, col)
    return [r]


# ============================================================ cesto dei panni (davanti +x)
def cesto_panni():
    r, col = fk.root('cesto-panni')
    P, C = fk.Part(61), fk.Part(62)
    W = (0.68, 0.55, 0.32)
    W2 = (0.55, 0.42, 0.24)
    # vimini intrecciato: anelli alternati
    for i in range(9):
        y = i * 0.055
        rr = 0.22 + i * 0.006
        gcyl(P, 0, 0, y, y + 0.055, rr, W if i % 2 else W2, r1=rr + 0.006, seg=14, **k)
    gtube(P, (0, 0.5, 0), (0, 0.52, 0), 0.28, W2, seg=14, **k)
    for s in (-1, 1):  # i manici
        gtube(P, (0, 0.44, s * 0.22), (0, 0.52, s * 0.29), 0.012, W2, seg=5, **k)
    # i panni che escono: una canottiera, un lenzuolo, una calza
    ball(C, 0.0, 0.5, 0.0, 0.22, 0.08, 0.22, (0.75, 0.75, 0.72), seg=10, rings=4)
    gbox(P, 0.18, 0.24, 0.25, 0.52, -0.08, 0.1, WHITE, rot=(0, 0, -0.15), **k)
    ball(P, -0.05, 0.56, 0.08, 0.1, 0.04, 0.08, (0.4, 0.5, 0.7), seg=8, rings=4)
    gtube(P, (0.1, 0.56, -0.1), (0.28, 0.3, -0.12), 0.02, (0.3, 0.3, 0.32), seg=5, **k)
    gcol('col_cesto-panni', -0.25, 0.25, 0, 0.55, -0.25, 0.25, r, col)
    P.make('cesto-panni', r, col)
    C.make('colore_coperta', r, col)
    return [r]


# ============================================================ etajère: scaffaletto coi ninnoli (davanti +x)
def etajere():
    r, col = fk.root('etajere')
    P, L = fk.Part(71), fk.Part(72)
    # quattro colonnine tornite e tre ripiani
    for x in (-0.15, 0.15):
        for z in (-0.28, 0.28):
            gcyl(L, x, z, 0, 1.15, 0.018, LWOOD, seg=6, **k)
            for y in (0.2, 0.6, 1.0):
                ball(L, x, y, z, 0.026, 0.03, 0.026, LWOOD, seg=6, rings=3)
            ball(L, x, 1.17, z, 0.03, 0.03, 0.03, LWOOD, seg=6, rings=3)
    for y in (0.12, 0.52, 0.92):
        gbox(L, -0.17, 0.17, y, y + 0.025, -0.3, 0.3, LWOOD, **k)
    # sotto: i giornali e le riviste; in mezzo: i libri e la matrioska; sopra: la pianta grassa e il cavallino
    for i in range(5):
        gbox(P, -0.12, 0.13, 0.145 + i * 0.012, 0.155 + i * 0.012, -0.22, 0.12, ((0.85, 0.82, 0.72), (0.6, 0.2, 0.18))[i % 2],
             rot=(0, 0.05 * i, 0), **k)
    for i in range(6):
        z = -0.24 + i * 0.045
        h = 0.2 + (i % 3) * 0.03
        gbox(P, -0.12, 0.08, 0.545, 0.545 + h, z, z + 0.04, ((0.55, 0.12, 0.1), (0.15, 0.3, 0.45), (0.2, 0.35, 0.18), (0.6, 0.5, 0.3))[i % 4], **k)
    for i, s in enumerate((0.07, 0.055, 0.04)):  # la matrioska e le figlie
        z = 0.08 + i * 0.07
        ball(P, 0.0, 0.545 + s * 1.2, z, s, s * 1.4, s, (0.8, 0.15, 0.12), seg=8, rings=5)
        ball(P, 0.0 + s * 0.6, 0.545 + s * 2.1, z, s * 0.35, s * 0.4, s * 0.45, (0.95, 0.82, 0.68), seg=6, rings=3)
    gcyl(P, 0, -0.15, 0.945, 1.05, 0.07, (0.7, 0.35, 0.2), r1=0.08, seg=10, **k)
    for i in range(5):
        a = i * 1.26
        gtube(P, (0, 1.03, -0.15), (0.08 * math.cos(a), 1.2, -0.15 + 0.08 * math.sin(a)), 0.02, (0.25, 0.5, 0.25), seg=5, **k)
    ball(P, 0, 1.02, 0.12, 0.07, 0.04, 0.03, (0.85, 0.82, 0.75), seg=8, rings=4)  # il cavallino di porcellana
    ball(P, 0.06, 1.08, 0.12, 0.03, 0.04, 0.02, (0.85, 0.82, 0.75), seg=6, rings=3)
    gcol('col_etajere', -0.17, 0.17, 0, 1.2, -0.3, 0.3, r, col)
    P.make('etajere', r, col)
    L.make('colore_legno', r, col)
    return [r]


# ============================================================ armadietto del bagno con lo specchio (appeso, davanti +x)
def armadietto_bagno():
    r, col = fk.root('armadietto-bagno')
    P = fk.Part(81)
    G = fk.Part(82)
    Y0, Y1 = 1.3, 1.85
    gbox(P, 0, 0.14, Y0, Y1, -0.28, 0.28, WHITE, **k)
    gbox(P, 0.14, 0.16, Y0 + 0.02, Y1 - 0.02, -0.27, 0.27, (0.85, 0.85, 0.8), **k)
    gbox(G, 0.16, 0.162, Y0 + 0.06, Y1 - 0.06, -0.23, 0.23, GLASS, **k)
    gtube(P, (0.165, 1.5, 0.2), (0.165, 1.62, 0.2), 0.008, CHROME, seg=5, **k)
    # sotto: la mensolina di vetro col bicchiere degli spazzolini, il sapone, il rasoio
    gbox(P, 0.0, 0.14, Y0 - 0.12, Y0 - 0.11, -0.25, 0.25, (0.7, 0.8, 0.82), **k)
    for z in (-0.22, 0.22):
        gtube(P, (0.0, Y0 - 0.12, z), (0.12, Y0 - 0.12, z), 0.006, CHROME, seg=4, **k)
    yb = Y0 - 0.11
    gcyl(P, 0.07, -0.12, yb, yb + 0.1, 0.03, (0.6, 0.75, 0.8), seg=10, **k)
    for i, c in enumerate(((0.85, 0.2, 0.15), (0.2, 0.45, 0.75), (0.95, 0.8, 0.2))):
        gtube(P, (0.07, yb + 0.05, -0.12), (0.07 + (i - 1) * 0.02, yb + 0.2, -0.12 + (i - 1) * 0.015), 0.005, c, seg=4, **k)
    gbox(P, 0.03, 0.11, yb, yb + 0.03, 0.02, 0.1, (0.92, 0.75, 0.55), **k)
    gbox(P, 0.03, 0.1, yb, yb + 0.06, 0.15, 0.2, (0.3, 0.55, 0.4), **k)
    gcyl(P, 0.065, 0.175, yb + 0.06, yb + 0.08, 0.015, WHITE, seg=6, **k)
    gcol('col_armadietto-bagno', 0, 0.16, Y0 - 0.12, Y1, -0.28, 0.28, r, col)
    P.make('armadietto-bagno', r, col)
    G.make('vetro_specchio', r, col)
    return [r]


ASSETS = {'pensile': pensile, 'mensola-spezie': mensola_spezie, 'panca-cucina': panca_cucina,
          'tavolino-telefono': tavolino_telefono, 'scaffale-conserve': scaffale_conserve,
          'cesto-panni': cesto_panni, 'etajere': etajere, 'armadietto-bagno': armadietto_bagno}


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
