# Pezzi di città rifatti in Blender (docs/mappa/modelli.md, quelli segnati ↻): stesso id e stesso ingombro dei
# vecchi in codice (catalog/citta/citta.ts, esterni.ts), davanti +x. Coordinate del gioco: x, y su, z.
# Niente di lindo: ogni cosa ha la sua variante rotta o sporca. Si lancia: citta.run(cartella blender/, [id...]).
import math, random, builtins
import sputnik as S
fk = builtins.fk
gbox, gcyl, gtube, gcol = S.gbox, S.gcyl, S.gtube, S.gcol

CONC = (0.68, 0.66, 0.6)
CONC_D = (0.55, 0.53, 0.48)
METAL = (0.35, 0.38, 0.38)
RUST = (0.45, 0.27, 0.15)
WOOD = (0.42, 0.3, 0.18)
BLACK = (0.07, 0.07, 0.08)
WHITE = (0.9, 0.88, 0.82)
GLASS = (0.42, 0.5, 0.52)
LIT = (1.0, 0.72, 0.38)
POSTER = [(0.85, 0.8, 0.6), (0.75, 0.3, 0.2), (0.3, 0.45, 0.65), (0.9, 0.88, 0.8)]


def ball(P, x, y, z, rx, ry, rz, c, **kw):
    return P.blob(x, -z, y, rx, rz, ry, c, **kw)


def manifesti(P, rnd, x, y0, y1, z0, z1, n, face=1):
    """fogli incollati e strappati su un muro che guarda +x (face=1) o -x"""
    for _ in range(n):
        w, h = rnd.uniform(0.25, 0.45), rnd.uniform(0.3, 0.55)
        z, y = rnd.uniform(z0 + w / 2, z1 - w / 2), rnd.uniform(y0 + h / 2, y1 - h / 2)
        e = x + face * rnd.uniform(0.002, 0.01)
        gbox(P, min(x, e), max(x, e), y - h / 2, y + h / 2, z - w / 2, z + w / 2, rnd.choice(POSTER),
             rot=(rnd.uniform(-0.08, 0.08), 0, 0))


# ============================================================ fermata del filobus (davanti +x)
def fermata():
    roots = []
    for v in ('mosaico', 'vetri-rotti'):
        broken = v == 'vetri-rotti'
        rnd = random.Random(31)
        r, col = fk.root(f'fermata-filobus-{v}', x=0 if not broken else 6)
        P = fk.Part(40)
        G = fk.Part(41)
        # il muro di fondo di cemento, con la zoccolatura sbrecciata
        gbox(P, -0.5, -0.3, 0, 2.6, -2.0, 2.0, CONC, jitter=0.01)
        gbox(P, -0.52, -0.28, 0, 0.3, -2.02, 2.02, CONC_D)
        for z in (-1.2, 0.7, 1.6):
            gbox(P, -0.29, -0.27, 0.0, 0.12, z, z + 0.25, (0.4, 0.38, 0.34))  # pezzi mancanti
        # il mosaico: cielo, sole a raggi, un campo di girasoli, tessere sfalsate
        TS = 0.09
        for iz in range(-18, 19):
            for iy in range(0, 16):
                z, y = iz * TS * 1.05, 0.85 + iy * TS * 1.05
                if abs(z) > 1.7:
                    continue
                d = math.hypot(z - 0.6, y - 1.95)
                if d < 0.28:
                    c = (0.9, 0.72, 0.15)
                elif d < 0.5 and int(math.degrees(math.atan2(y - 1.95, z - 0.6)) / 20) % 2 == 0:
                    c = (0.92, 0.62, 0.18)
                elif y < 1.25 + 0.08 * math.sin(z * 3):
                    c = (0.25, 0.45, 0.2) if (iz + iy) % 3 else (0.3, 0.5, 0.22)
                else:
                    c = (0.35, 0.55, 0.75) if (iz * 7 + iy) % 5 else (0.42, 0.62, 0.8)
                if broken and rnd.random() < 0.12:
                    continue  # tessere cadute
                if rnd.random() < 0.06:
                    c = (0.8, 0.78, 0.7)
                gbox(P, -0.3, -0.285, y, y + TS, z, z + TS, c)
        for (cz, cy) in ((-1.3, 1.1), (-0.8, 1.05), (-0.3, 1.15)):  # i girasoli davanti al campo
            gbox(P, -0.285, -0.28, cy - 0.3, cy, cz - 0.015, cz + 0.015, (0.25, 0.4, 0.15))
            for a in range(8):
                t = a * math.pi / 4
                gbox(P, -0.285, -0.278, cy + 0.08 * math.sin(t) - 0.04, cy + 0.08 * math.sin(t) + 0.04,
                     cz + 0.08 * math.cos(t) - 0.04, cz + 0.08 * math.cos(t) + 0.04, (0.95, 0.78, 0.15))
            gbox(P, -0.28, -0.275, cy - 0.05, cy + 0.05, cz - 0.05, cz + 0.05, (0.35, 0.22, 0.12))
        # le ali di lato: telaio di ferro con i vetri
        for s in (-1, 1):
            z = s * 1.95
            gbox(P, -0.5, 0.55, 0, 0.1, z - 0.03, z + 0.03, METAL)
            gbox(P, -0.5, 0.55, 2.45, 2.55, z - 0.03, z + 0.03, METAL)
            gbox(P, 0.47, 0.55, 0, 2.55, z - 0.04, z + 0.04, METAL)
            gbox(P, -0.3, 0.5, 1.2, 1.26, z - 0.03, z + 0.03, METAL)
            if broken and s == 1:
                for (y0, y1, x1) in ((0.1, 0.5, 0.1), (0.1, 0.35, 0.45), (2.2, 2.45, -0.05)):  # cocci rimasti
                    gbox(G, -0.3, x1, y0, y1, z - 0.008, z + 0.008, GLASS, rot=(0.1, 0, 0))
            else:
                gbox(G, -0.3, 0.47, 0.1, 1.2, z - 0.008, z + 0.008, GLASS)
                gbox(G, -0.3, 0.47, 1.26, 2.45, z - 0.008, z + 0.008, GLASS)
        # il tetto: soletta di cemento con la gronda, un po' storto, con le macchie
        gbox(P, -0.7, 0.75, 2.58, 2.76, -2.2, 2.2, (0.6, 0.58, 0.53), rot=(0.01, 0, -0.04), jitter=0.01)
        gbox(P, 0.7, 0.8, 2.52, 2.7, -2.2, 2.2, CONC_D)
        for z in (-1.4, 0.3, 1.8):
            gbox(P, 0.78, 0.8, 2.3, 2.58, z, z + 0.25, (0.38, 0.36, 0.3))  # colature
        # la panchina di listelli su gambe di ferro
        for z in (-1.3, 0.0, 1.3):
            gbox(P, -0.25, -0.2, 0, 0.42, z - 0.03, z + 0.03, METAL)
            gbox(P, -0.3, 0.15, 0.38, 0.42, z - 0.03, z + 0.03, METAL)
        for j in range(4):
            if broken and j == 2:
                continue
            x = -0.27 + j * 0.105
            gbox(P, x, x + 0.08, 0.42, 0.46, -1.5, 1.5, WOOD if j != 1 else (0.5, 0.36, 0.2))
        # il cartello col T del filobus su un palo, e il cestino
        gcyl(P, 0.7, 2.6, 0, 2.3, 0.04, METAL, seg=6)
        gbox(P, 0.67, 0.73, 2.25, 2.75, 2.35, 2.85, WHITE)
        gbox(P, 0.73, 0.74, 2.62, 2.68, 2.48, 2.72, (0.2, 0.3, 0.6))
        gbox(P, 0.73, 0.74, 2.38, 2.68, 2.57, 2.63, (0.2, 0.3, 0.6))
        gbox(P, 0.73, 0.74, 2.27, 2.33, 2.4, 2.8, (0.75, 0.2, 0.15))
        gcyl(P, 0.3, -1.75, 0, 0.55, 0.16, CONC_D, r1=0.19, seg=8)
        gcyl(P, 0.3, -1.75, 0.5, 0.56, 0.14, (0.3, 0.27, 0.22), seg=8)
        # fogli attaccati alle ali e al palo; scritte con la bomboletta sulla variante rotta
        manifesti(P, rnd, -0.3, 0.3, 0.8, -1.8, -0.6, 3)
        if broken:
            for (z, y, w, c) in ((0.2, 0.5, 0.9, (0.15, 0.15, 0.18)), (1.0, 2.1, 0.5, (0.7, 0.15, 0.2))):
                for j in range(5):
                    gbox(P, -0.28, -0.275, y + 0.05 * math.sin(j * 1.7), y + 0.05 * math.sin(j * 1.7) + 0.06,
                         z + j * w / 5, z + j * w / 5 + w / 6, c)
            for j in range(6):  # i cocci per terra
                gbox(G, 0.2 + rnd.uniform(0, 0.6), 0.3 + rnd.uniform(0, 0.6), 0.0, 0.01, 1.6 + rnd.uniform(0, 0.4),
                     1.7 + rnd.uniform(0, 0.4), GLASS, rot=(0, rnd.uniform(0, 3), 0))
        P.make('fermata', r, col)
        G.make('vetro_ali', r, col)
        gcol('col_muro', -0.5, -0.3, 0, 2.6, -2.0, 2.0, r, col)
        for s in (-1, 1):
            gcol(f'col_ala{s}', -0.5, 0.55, 0, 2.55, s * 1.95 - 0.04, s * 1.95 + 0.04, r, col)
        roots.append(r)
    return roots


# ============================================================ cabina del telefono (davanti +x, la porta)
def cabina():
    roots = []
    RED_ = (0.68, 0.17, 0.12)
    RED_D = (0.5, 0.12, 0.1)
    for i, v in enumerate(('sana', 'senza-cornetta', 'vetri-rotti')):
        rnd = random.Random(7 + i)
        r, col = fk.root(f'cabina-telefono-{v}', x=i * 2.5)
        P = fk.Part(50 + i)
        G = fk.Part(60 + i)
        L = fk.Part(70 + i)
        # zoccolo, montanti agli angoli, tetto a cappello con la cornice
        gbox(P, -0.47, 0.47, 0, 0.35, -0.47, 0.47, RED_D)
        for x in (-0.45, 0.45):
            for z in (-0.45, 0.45):
                gbox(P, x - 0.04, x + 0.04, 0.35, 2.2, z - 0.04, z + 0.04, RED_)
        gbox(P, -0.5, 0.5, 2.2, 2.32, -0.5, 0.5, RED_)
        gbox(P, -0.42, 0.42, 2.32, 2.42, -0.42, 0.42, RED_D)
        gbox(P, -0.47, 0.47, 2.05, 2.2, -0.47, 0.47, (0.85, 0.83, 0.78))  # la fascia bianca
        for s in (-1, 1):  # il disegno della cornetta sulla fascia, sui due lati e davanti
            gbox(P, -0.12, 0.12, 2.1, 2.15, s * 0.475 - 0.004, s * 0.475 + 0.004, BLACK)
            for e in (-1, 1):
                gbox(P, e * 0.12 - 0.03, e * 0.12 + 0.03, 2.08, 2.12, s * 0.475 - 0.004, s * 0.475 + 0.004, BLACK)
        gbox(P, 0.47, 0.475, 2.1, 2.15, -0.12, 0.12, BLACK)
        # tre pareti a riquadri: traversi rossi e vetri; la porta davanti con la maniglia
        for side in ('n', 's', 'w', 'e'):
            for j, y in enumerate((0.35, 0.95, 1.55, 2.05)):
                if side in 'ns':
                    z = 0.45 if side == 'n' else -0.45
                    gbox(P, -0.45, 0.45, y - 0.03, y + 0.03, z - 0.025, z + 0.025, RED_)
                else:
                    x = -0.45 if side == 'w' else 0.45
                    gbox(P, x - 0.025, x + 0.025, y - 0.03, y + 0.03, -0.45, 0.45, RED_)
        for side in ('n', 's', 'e'):
            for (y0, y1) in ((0.38, 0.92), (0.98, 1.52), (1.58, 2.02)):
                if v == 'vetri-rotti' and (side, y0) in (('n', 0.98), ('e', 0.38), ('s', 1.58)):
                    # resta un triangolo di vetro in un angolo
                    if side == 'e':
                        gbox(G, 0.44, 0.46, y0, y0 + 0.18, -0.41, -0.15, GLASS, rot=(0.6, 0, 0))
                    continue
                if side == 'e':
                    gbox(G, 0.44, 0.46, y0, y1, -0.41, 0.41, GLASS)
                else:
                    z = 0.45 if side == 'n' else -0.45
                    gbox(G, -0.41, 0.41, y0, y1, z - 0.01, z + 0.01, GLASS)
        gbox(P, 0.47, 0.5, 1.0, 1.25, 0.3, 0.34, (0.7, 0.7, 0.68))  # maniglia
        gbox(P, -0.45, -0.4, 0.35, 2.05, -0.41, 0.41, (0.55, 0.13, 0.1))  # dietro è pieno, ci sta il telefono
        # il telefono a muro: cassetta di ferro, tastiera a disco, la cornetta col filo di ferro, la mensolina
        gbox(P, -0.4, -0.3, 1.15, 1.6, -0.16, 0.16, (0.25, 0.27, 0.28))
        gbox(P, -0.3, -0.295, 1.42, 1.55, -0.12, 0.0, (0.6, 0.6, 0.55))  # il cartellino con le istruzioni
        gtube(P, (-0.3, 1.3, 0.06), (-0.29, 1.3, 0.06), 0.055, (0.75, 0.75, 0.72), seg=10)
        for a in range(10):
            t = a * 0.55 + 0.5
            gtube(P, (-0.29, 1.3 + 0.038 * math.sin(t), 0.06 + 0.038 * math.cos(t)),
                  (-0.285, 1.3 + 0.038 * math.sin(t), 0.06 + 0.038 * math.cos(t)), 0.008, BLACK, seg=4)
        gbox(P, -0.3, -0.27, 1.2, 1.26, -0.08, 0.04, (0.6, 0.55, 0.35))  # la fessura dei gettoni
        if v != 'senza-cornetta':
            gbox(P, -0.31, -0.26, 1.23, 1.5, -0.15, -0.11, BLACK)
            for y in (1.24, 1.5):
                ball(P, -0.27, y, -0.13, 0.035, 0.03, 0.03, BLACK, seg=6, rings=3)
            gtube(P, (-0.3, 1.24, -0.13), (-0.33, 0.95, -0.1), 0.012, (0.6, 0.6, 0.6), seg=4)
            gtube(P, (-0.33, 0.95, -0.1), (-0.36, 1.18, -0.1), 0.012, (0.6, 0.6, 0.6), seg=4)
        else:
            gtube(P, (-0.36, 1.18, -0.1), (-0.3, 0.9, -0.05), 0.012, (0.6, 0.6, 0.6), seg=4)  # il filo strappato
            gtube(P, (-0.3, 0.9, -0.05), (-0.28, 0.8, 0.0), 0.006, (0.75, 0.4, 0.2), seg=3)
        gbox(P, -0.4, -0.2, 1.0, 1.03, -0.3, 0.3, (0.5, 0.5, 0.48))  # mensolina
        gbox(P, -0.39, -0.25, 1.03, 1.06, 0.1, 0.25, (0.85, 0.82, 0.7))  # l'elenco gonfio
        # sporco: un manifesto sul fianco, ruggine in basso, mozziconi per terra
        manifesti(P, rnd, -0.47, 0.5, 1.0, -0.35, 0.35, 1, face=-1)
        for z in (-0.3, 0.1):
            gbox(P, 0.47, 0.48, 0.0, 0.2, z, z + 0.18, RUST)
        for _ in range(5):
            x, z = rnd.uniform(-0.3, 0.3), rnd.uniform(-0.3, 0.3)
            gbox(P, x, x + 0.03, 0.35, 0.36, z, z + 0.008, WHITE, rot=(0, rnd.uniform(0, 3), 0))
        # la lampadina sotto il tetto
        gbox(L, -0.1, 0.1, 2.0, 2.04, -0.1, 0.1, (1.0, 0.95, 0.8) if v != 'vetri-rotti' else (0.3, 0.3, 0.28))
        P.make('cabina', r, col)
        G.make('vetro_cabina', r, col)
        if v != 'vetri-rotti':
            L.make('luce_lampadina', r, col)
        else:
            L.make('lampadina_rotta', r, col)
        gcol('col_dietro', -0.5, -0.4, 0, 2.3, -0.5, 0.5, r, col)
        for s in (-1, 1):
            gcol(f'col_lato{s}', -0.5, 0.5, 0, 2.3, s * 0.45 - 0.05, s * 0.45 + 0.05, r, col)
        gcol('col_porta', 0.4, 0.5, 0, 2.3, -0.5, 0.5, r, col)
        roots.append(r)
    return roots


# ============================================================ pali dei fili del filobus (strada lungo x)
def portale():
    r, col = fk.root('portale-filobus')
    P = fk.Part(80)
    c = (0.35, 0.4, 0.35)
    rnd = random.Random(5)
    for s in (-1, 1):
        z = s * 6.8
        # palo di ferro rastremato, a tre tronchi, con la base di cemento e i bulloni
        gcyl(P, 0, z, 0, 0.5, 0.3, CONC_D, r1=0.26, seg=8)
        gcyl(P, 0, z, 0.5, 3.0, 0.14, c, r1=0.12, seg=8)
        gcyl(P, 0, z, 2.95, 3.05, 0.135, c, seg=8)
        gcyl(P, 0, z, 3.0, 5.5, 0.11, c, r1=0.09, seg=8)
        gcyl(P, 0, z, 5.45, 5.55, 0.105, c, seg=8)
        gcyl(P, 0, z, 5.5, 7.2, 0.08, c, r1=0.06, seg=8)
        gcyl(P, 0, z, 7.2, 7.3, 0.08, c, seg=8)
        for a in range(4):
            t = a * math.pi / 2 + 0.4
            gcyl(P, 0.24 * math.cos(t), z + 0.24 * math.sin(t), 0.5, 0.56, 0.025, METAL, seg=6)
        gcyl(P, 0, z, 0.56, 1.0, 0.142, RUST, seg=8)  # la ruggine in basso dove pisciano i cani
        # fogli incollati e nastro, a altezza d'uomo
        for _ in range(3):
            a = rnd.uniform(-1, 1) + (0 if s > 0 else math.pi)
            y = rnd.uniform(1.3, 1.9)
            gbox(P, 0.13 * math.cos(a) - 0.12, 0.13 * math.cos(a) + 0.12, y, y + 0.28, z + 0.13 * math.sin(a) - 0.01,
                 z + 0.13 * math.sin(a) + 0.01, rnd.choice(POSTER), rot=(0, -a + math.pi / 2, 0))
        # il gancio e l'isolatore dove si attacca il cavo
        gtube(P, (0, 6.8, z), (0, 6.8, z - s * 0.3), 0.03, METAL, seg=5)
        ball(P, 0, 6.8, z - s * 0.4, 0.05, 0.08, 0.05, (0.5, 0.3, 0.2), seg=6)
    # il cavo di traverso che pende un po', i due isolatori di mezzo e i reggifili dei due fili di contatto
    n = 12
    for i in range(n):
        z0, z1 = -6.4 + 12.8 * i / n, -6.4 + 12.8 * (i + 1) / n
        sag = lambda zz: 6.8 - 0.35 * (1 - (zz / 6.4) ** 2)
        gtube(P, (0, sag(z0), z0), (0, sag(z1), z1), 0.012, (0.2, 0.2, 0.2), seg=4)
    for zz in (-0.6, 0.6):
        y = 6.8 - 0.35 * (1 - (zz / 6.4) ** 2)
        ball(P, 0, y - 0.05, zz, 0.04, 0.06, 0.04, (0.5, 0.3, 0.2), seg=6)
        gtube(P, (0, y - 0.1, zz), (0, y - 0.45, zz), 0.012, METAL, seg=4)
        gbox(P, -0.6, 0.6, y - 0.48, y - 0.45, zz - 0.012, zz + 0.012, (0.25, 0.25, 0.22))  # un pezzo di filo
    P.make('portale', r, col)
    for s in (-1, 1):
        gcol(f'col_palo{s}', -0.15, 0.15, 0, 7.3, s * 6.8 - 0.15, s * 6.8 + 0.15, r, col)
    return [r]


# ============================================================ chiosco aperto tutta la notte (davanti +x)
def chiosco():
    roots = []
    BODY = (0.35, 0.45, 0.4)
    BODY_D = (0.27, 0.36, 0.32)
    for i, v in enumerate(('aperto', 'chiuso')):
        rnd = random.Random(11)
        shut = v == 'chiuso'
        r, col = fk.root(f'chiosco-{v}', x=i * 5)
        P = fk.Part(90 + i)
        G = fk.Part(92 + i)
        L = fk.Part(94 + i)
        # la scatola di lamiera a costole, sui blocchetti, con la porta dietro
        gbox(P, -1.25, 1.25, 0, 0.15, -1.55, 1.55, CONC_D)
        gbox(P, -1.2, 1.2, 0.15, 2.6, -1.5, 1.5, BODY)
        for j in range(15):
            z = -1.45 + j * 0.205
            for x in (-1.21, ):
                gbox(P, x - 0.015, x, 0.2, 2.55, z, z + 0.06, BODY_D)
        for j in range(11):
            x = -1.1 + j * 0.2
            for s in (-1, 1):
                gbox(P, x, x + 0.06, 0.2, 2.55, s * 1.5, s * 1.515, BODY_D)
        gbox(P, -1.22, -1.2, 0.15, 2.1, 0.3, 1.1, (0.3, 0.35, 0.32))  # la porta dietro
        gbox(P, -1.23, -1.22, 1.0, 1.1, 0.95, 1.02, METAL)
        for j, y in enumerate((0.9, 2.2)):
            gbox(P, -1.21, -1.2, y, y + 0.03, 0.3, 1.1, BODY_D)
        # il tetto che sporge davanti, con la fascia dell'insegna
        gbox(P, -1.3, 2.3, 2.6, 2.72, -1.7, 1.7, (0.55, 0.2, 0.15), rot=(0, 0, -0.03))
        gbox(P, 2.2, 2.32, 2.45, 2.72, -1.7, 1.7, (0.5, 0.18, 0.13))
        gbox(P, 1.2, 1.25, 2.1, 2.55, -1.45, 1.45, (0.88, 0.85, 0.75))  # l'insegna: una bottiglia e un pacchetto
        gbox(P, 1.25, 1.26, 2.18, 2.48, -0.9, -0.75, (0.25, 0.4, 0.25))
        gbox(P, 1.25, 1.26, 2.48, 2.53, -0.85, -0.8, (0.25, 0.4, 0.25))
        gbox(P, 1.25, 1.26, 2.2, 2.42, -0.55, -0.35, (0.75, 0.2, 0.15))
        gbox(P, 1.25, 1.26, 2.36, 2.42, -0.55, -0.35, WHITE)
        gbox(P, 1.25, 1.26, 2.22, 2.46, 0.0, 1.3, (0.2, 0.3, 0.6))
        for j in range(5):
            gbox(P, 1.26, 1.265, 2.3, 2.38, 0.1 + j * 0.24, 0.25 + j * 0.24, WHITE)
        # la vetrina davanti: telaio, vetri, merce in fila sulle mensole, i cartellini dei prezzi
        gbox(P, 1.2, 1.25, 0.15, 0.95, -1.5, 1.5, BODY_D)
        gbox(P, 1.2, 1.26, 0.95, 1.0, -1.5, 1.5, METAL)
        gbox(P, 1.2, 1.26, 2.0, 2.1, -1.5, 1.5, METAL)
        for z in (-1.48, -0.5, 0.5, 1.48):
            gbox(P, 1.2, 1.27, 1.0, 2.0, z - 0.025, z + 0.025, METAL)
        if not shut:
            for y in (1.05, 1.38, 1.7):
                gbox(P, 0.9, 1.18, y - 0.02, y, -1.45, 1.45, (0.75, 0.72, 0.65))
                z = -1.4
                while z < 1.35:
                    kind = rnd.random()
                    if kind < 0.4:  # bottiglia
                        c = rnd.choice([(0.25, 0.4, 0.2), (0.45, 0.25, 0.1), (0.75, 0.82, 0.85)])
                        gcyl(P, 1.05, z + 0.04, y, y + 0.22, 0.035, c, seg=6)
                        gcyl(P, 1.05, z + 0.04, y + 0.22, y + 0.28, 0.013, c, seg=5)
                        z += 0.1
                    elif kind < 0.8:  # pacchetti di sigarette in fila
                        c = rnd.choice([(0.8, 0.75, 0.6), (0.7, 0.15, 0.1), (0.2, 0.3, 0.6), WHITE])
                        gbox(P, 1.05, 1.1, y, y + 0.1, z, z + 0.06, c)
                        z += 0.07
                    else:  # una scatola di biscotti
                        gbox(P, 0.95, 1.12, y, y + 0.08, z, z + 0.2, rnd.choice([(0.85, 0.6, 0.2), (0.6, 0.2, 0.3)]))
                        z += 0.23
            for j in range(6):
                z = -1.3 + j * 0.5
                gbox(P, 1.19, 1.2, 1.06, 1.12, z, z + 0.08, WHITE)
            # lo sportellino per pagare, aperto, e il piattino dei soldi
            gbox(P, 1.27, 1.29, 1.0, 1.3, -0.25, 0.25, METAL)
            gbox(P, 1.25, 1.5, 0.93, 0.96, -0.3, 0.3, (0.3, 0.38, 0.34))
            gcyl(P, 1.38, 0.0, 0.96, 0.98, 0.08, (0.6, 0.6, 0.58), seg=8)
            gbox(G, 1.22, 1.24, 1.3, 2.0, -1.45, 1.45, (0.55, 0.62, 0.6))
            gbox(G, 1.22, 1.24, 1.0, 1.3, -1.45, -0.27, (0.55, 0.62, 0.6))
            gbox(G, 1.22, 1.24, 1.0, 1.3, 0.27, 1.45, (0.55, 0.62, 0.6))
            gbox(L, 0.3, 0.9, 1.95, 1.98, -1.2, 1.2, LIT)  # il neon dentro
        else:
            # le ante di lamiera chiuse col lucchetto e una scritta a vernice
            for s in (-1, 1):
                gbox(P, 1.26, 1.3, 1.0, 2.0, 0 if s > 0 else -1.5, 1.5 if s > 0 else 0, (0.4, 0.42, 0.4))
                for j in range(4):
                    y = 1.1 + j * 0.25
                    gbox(P, 1.3, 1.31, y, y + 0.03, 0.02 if s > 0 else -1.48, 1.48 if s > 0 else -0.02, (0.3, 0.32, 0.3))
            gbox(P, 1.3, 1.36, 1.4, 1.48, -0.08, 0.08, METAL)
            gbox(P, 1.33, 1.38, 1.3, 1.42, -0.04, 0.04, (0.6, 0.55, 0.3))
            for j in range(6):
                gbox(P, 1.31, 1.315, 1.62 + 0.06 * math.sin(j * 2), 1.7 + 0.06 * math.sin(j * 2), 0.3 + j * 0.15, 0.4 + j * 0.15,
                     (0.15, 0.15, 0.18))
            gbox(L, 1.25, 1.27, 2.6, 2.62, -0.05, 0.05, (0.3, 0.3, 0.3))
        # attorno: cassette di bottiglie vuote, uno sgabello, cartacce
        for (z, h) in ((-2.0, 0), (-2.0, 0.3), (-1.85, 0.6)):
            gbox(P, 0.6, 1.1, h, h + 0.28, z - 0.2, z + 0.2, (0.55, 0.25, 0.15), rot=(0, 0.1 * h, 0))
            for a in range(3):
                for b in range(2):
                    gcyl(P, 0.7 + a * 0.15, z - 0.08 + b * 0.16, h + 0.28, h + 0.4, 0.03, (0.3, 0.42, 0.25), seg=5)
        gcyl(P, 1.8, 1.0, 0, 0.45, 0.04, METAL, seg=5)
        gcyl(P, 1.8, 1.0, 0.45, 0.5, 0.17, (0.5, 0.2, 0.15), seg=8)
        manifesti(P, rnd, 1.2, 0.3, 0.9, -1.4, 1.4, 3)
        for _ in range(6):
            x, z = rnd.uniform(1.4, 2.3), rnd.uniform(-1.5, 1.5)
            gbox(P, x, x + 0.1, 0.0, 0.01, z, z + 0.07, rnd.choice(POSTER), rot=(0, rnd.uniform(0, 3), 0))
        P.make('chiosco', r, col)
        if not shut:
            G.make('vetro_vetrina', r, col)
            L.make('luce_neon', r, col)
        else:
            L.make('neon_spento', r, col)
        gcol('col_chiosco', -1.25, 1.3, 0, 2.7, -1.55, 1.55, r, col)
        roots.append(r)
    return roots


# ============================================================ siepe (le foglie prendono il colore «foglie»)
def siepe():
    roots = []
    for i, v in enumerate(('potata', 'coi-buchi')):
        rnd = random.Random(3 + i)
        r, col = fk.root(f'siepe-{v}', x=i * 2.5)
        F = fk.Part(100 + i)
        B = fk.Part(110 + i)
        # dentro i rami, che si vedono dove la siepe è rada
        for j in range(5):
            x = -0.6 + j * 0.3
            gtube(B, (x, 0, rnd.uniform(-0.2, 0.2)), (x + rnd.uniform(-0.2, 0.2), 0.7, rnd.uniform(-0.3, 0.3)), 0.025,
                  (0.32, 0.24, 0.15), seg=4)
        # la massa tagliata dritta sopra e di lato, fatta di zolle che si accavallano
        cells = [(-0.6, -0.25), (0.0, -0.25), (0.6, -0.25), (-0.6, 0.25), (0.0, 0.25), (0.6, 0.25)]
        for (x, z) in cells:
            for y in (0.3, 0.68):
                if v == 'coi-buchi' and (x, z, y) in ((0.0, 0.25, 0.3), (0.6, -0.25, 0.68)):
                    continue
                ball(F, x + rnd.uniform(-0.05, 0.05), y, z, 0.42, 0.3 if y > 0.5 else 0.33, 0.36, (0.25, 0.36, 0.15),
                     seg=6, rings=4, jitter=0.05)
        if v == 'potata':
            gbox(F, -0.85, 0.85, 0.78, 0.92, -0.42, 0.42, (0.28, 0.4, 0.17), jitter=0.03)  # il piano tagliato
        else:
            for (x, y, z) in ((0.1, 0.95, -0.1), (-0.5, 0.9, 0.2)):  # rametti che scappano sopra
                gtube(B, (x, 0.7, z), (x + 0.15, y + 0.25, z + 0.05), 0.012, (0.32, 0.24, 0.15), seg=3)
                ball(F, x + 0.15, y + 0.25, z + 0.05, 0.1, 0.08, 0.1, (0.25, 0.36, 0.15), seg=5, rings=3)
            for _ in range(4):  # foglie secche e cartacce impigliate
                x, z = rnd.uniform(-0.7, 0.7), rnd.choice((-0.42, 0.42))
                gbox(B, x, x + 0.12, 0.2 + rnd.random() * 0.5, 0.3 + rnd.random() * 0.5, z - 0.02, z + 0.02,
                     rnd.choice(((0.55, 0.4, 0.2), WHITE, (0.6, 0.45, 0.25))))
        F.make('colore_foglie', r, col)
        B.make('rami', r, col)
        roots.append(r)
    return roots


# ============================================================ piazzola dei cassonetti (5×2, aperta verso +x)
def piazzola():
    roots = []
    for i, v in enumerate(('muretto', 'rete')):
        rnd = random.Random(21 + i)
        r, col = fk.root(f'piazzola-rifiuti-{v}', x=i * 7)
        P = fk.Part(120 + i)
        gbox(P, -1.0, 1.1, 0, 0.06, -2.5, 2.5, CONC_D, jitter=0.01)  # la soletta, crepata
        for z in (-0.9, 1.3):
            gbox(P, -0.8, 0.9, 0.055, 0.065, z, z + 0.02, (0.3, 0.3, 0.28), rot=(0, 0.3, 0))
        if v == 'muretto':
            # muretto di blocchi a U, intonaco che cade, il bordo sopra
            gbox(P, -1.0, -0.8, 0, 1.6, -2.5, 2.5, CONC, jitter=0.01)
            for s in (-1, 1):
                gbox(P, -1.0, 1.0, 0, 1.6, s * 2.5 - 0.1, s * 2.5 + 0.1, CONC, jitter=0.01)
            gbox(P, -1.05, -0.75, 1.6, 1.68, -2.55, 2.55, CONC_D)
            for row in range(8):  # le righe dei blocchi dove manca l'intonaco
                y = 0.2 * row
                for j in range(2):
                    z = rnd.uniform(-2.2, 1.8)
                    gbox(P, -0.8, -0.79, y, y + 0.19, z, z + 0.39, (0.5, 0.48, 0.44))
            manifesti(P, rnd, -0.8, 0.6, 1.4, -2.2, 2.2, 3)
            for j in range(4):  # scritte a vernice
                gbox(P, -0.79, -0.785, 1.0 + 0.08 * math.sin(j), 1.1 + 0.08 * math.sin(j), -0.5 + j * 0.25, -0.35 + j * 0.25,
                     (0.15, 0.15, 0.18))
            gcol('col_fondo', -1.0, -0.8, 0, 1.6, -2.5, 2.5, r, col)
            for s in (-1, 1):
                gcol(f'col_lato{s}', -1.0, 1.0, 0, 1.6, s * 2.5 - 0.1, s * 2.5 + 0.1, r, col)
        else:
            # paletti di ferro e rete a maglie, sfondata in un angolo
            posts = [(-0.95, -2.45), (-0.95, -0.8), (-0.95, 0.8), (-0.95, 2.45), (0.95, -2.45), (0.95, 2.45)]
            for (x, z) in posts:
                gcyl(P, x, z, 0, 1.6, 0.03, METAL, seg=6)
            for j in range(9):
                y = 0.1 + j * 0.18
                gtube(P, (-0.95, y, -2.45), (-0.95, y, 2.45), 0.006, METAL, seg=3)
                for s in (-1, 1):
                    if s == 1 and j < 4:
                        continue  # il buco della rete
                    gtube(P, (-0.95, y, s * 2.45), (0.95, y, s * 2.45), 0.006, METAL, seg=3)
            for j in range(15):
                z = -2.45 + j * 0.35
                gtube(P, (-0.95, 0.05, z), (-0.95, 1.6, z), 0.006, METAL, seg=3)
            gtube(P, (0.4, 0.75, 2.45), (0.6, 0.2, 2.2), 0.006, METAL, seg=3)  # la rete arrotolata giù
            gcol('col_fondo', -1.0, -0.9, 0, 1.6, -2.5, 2.5, r, col)
            for s in (-1, 1):
                gcol(f'col_lato{s}', -1.0, 1.0, 0, 1.6, s * 2.45 - 0.05, s * 2.45 + 0.05, r, col)
        # la roba buttata attorno: sacchi, cartoni, una gomma
        for _ in range(5):
            x, z = rnd.uniform(-0.5, 0.9), rnd.choice((rnd.uniform(-2.3, -1.5), rnd.uniform(1.5, 2.3)))
            ball(P, x, 0.2, z, 0.25, 0.22, 0.22, rnd.choice(((0.1, 0.1, 0.12), (0.25, 0.3, 0.2), (0.7, 0.7, 0.65))),
                 seg=6, rings=4, jitter=0.04)
        for _ in range(3):
            x, z = rnd.uniform(0.3, 1.0), rnd.uniform(-1.2, 1.2)
            gbox(P, x, x + 0.5, 0.06, 0.1, z, z + 0.4, (0.6, 0.45, 0.28), rot=(0, rnd.uniform(0, 3), 0.1))
        P.make('piazzola', r, col)
        roots.append(r)
    return roots


# ============================================================ mucchio d'immondizia
def mucchio():
    roots = []
    for i, v in enumerate(('sacchi', 'cartoni', 'misto')):
        rnd = random.Random(40 + i)
        r, col = fk.root(f'mucchio-rifiuti-{v}', x=i * 3.5)
        P = fk.Part(130 + i)
        n = {'sacchi': 9, 'cartoni': 4, 'misto': 5}[v]
        for _ in range(n):  # i sacchi neri e verdi, col nodo in cima
            x, z = rnd.uniform(-0.7, 0.7), rnd.uniform(-0.6, 0.6)
            h = 0.3 if abs(x) + abs(z) > 0.6 else 0.55
            c = rnd.choice(((0.08, 0.08, 0.1), (0.1, 0.1, 0.12), (0.22, 0.3, 0.2), (0.75, 0.75, 0.7)))
            ball(P, x, h * 0.45, z, 0.28, h * 0.5, 0.25, c, seg=7, rings=4, jitter=0.05)
            ball(P, x, h * 0.95, z, 0.05, 0.08, 0.05, c, seg=5, rings=3)
        if v in ('cartoni', 'misto'):
            for j in range(6 if v == 'cartoni' else 3):  # scatoloni schiacciati e uno ancora in piedi
                x, z = rnd.uniform(-0.8, 0.8), rnd.uniform(-0.7, 0.7)
                if j == 0:
                    gbox(P, x - 0.25, x + 0.25, 0, 0.45, z - 0.2, z + 0.2, (0.62, 0.47, 0.3), rot=(0, 0.3, 0.05))
                    gbox(P, x - 0.25, x + 0.25, 0.45, 0.47, z - 0.2, z + 0.4, (0.58, 0.44, 0.28), rot=(0.5, 0.3, 0))
                else:
                    gbox(P, x - 0.35, x + 0.35, 0.02 * j, 0.02 * j + 0.04, z - 0.3, z + 0.3, (0.62, 0.47, 0.3),
                         rot=(rnd.uniform(-0.2, 0.2), rnd.uniform(0, 3), rnd.uniform(-0.2, 0.2)))
        if v == 'misto':
            # una sedia rotta, un vecchio televisore, una gomma, un tappeto arrotolato
            gbox(P, 0.5, 0.95, 0.4, 0.45, -0.2, 0.25, WOOD, rot=(0.3, 0, 0.2))
            for (x, z) in ((0.55, -0.15), (0.9, -0.15), (0.55, 0.2)):
                gbox(P, x - 0.02, x + 0.02, 0, 0.45, z - 0.02, z + 0.02, WOOD, rot=(0.3, 0, 0.2))
            gbox(P, -0.95, -0.45, 0, 0.42, 0.3, 0.75, (0.3, 0.22, 0.15), rot=(0, 0.4, 0))
            gbox(P, -0.9, -0.5, 0.06, 0.36, 0.74, 0.76, (0.15, 0.17, 0.18), rot=(0, 0.4, 0))
            gtube(P, (-0.3, 0.12, -0.8), (-0.3, 0.32, -0.8), 0.3, (0.1, 0.1, 0.1), seg=10)
            gtube(P, (-0.3, 0.12, -0.8), (-0.3, 0.32, -0.8), 0.16, (0.25, 0.25, 0.25), seg=8)
            gtube(P, (-1.0, 0.12, -0.2), (0.4, 0.15, -0.6), 0.12, (0.55, 0.15, 0.12), seg=8)
        for _ in range(10):  # cartacce e bottiglie sparse
            x, z = rnd.uniform(-1.2, 1.2), rnd.uniform(-1.0, 1.0)
            if rnd.random() < 0.5:
                gbox(P, x, x + 0.12, 0, 0.01, z, z + 0.09, rnd.choice(POSTER), rot=(0, rnd.uniform(0, 3), 0))
            else:
                gtube(P, (x, 0.035, z), (x + 0.2, 0.035, z + 0.05), 0.035, rnd.choice(((0.25, 0.4, 0.2), (0.45, 0.25, 0.1))),
                      seg=5)
        P.make('mucchio', r, col)
        roots.append(r)
    return roots


# ============================================================ edicola dei giornali (2,5×2, davanti +x)
def edicola():
    roots = []
    BODY = (0.3, 0.42, 0.55)
    BODY_D = (0.23, 0.32, 0.44)
    for i, v in enumerate(('aperta', 'chiusa')):
        rnd = random.Random(55)
        shut = v == 'chiusa'
        r, col = fk.root(f'edicola-{v}', x=i * 4)
        P = fk.Part(140 + i)
        G = fk.Part(142 + i)
        L = fk.Part(144 + i)
        gbox(P, -1.0, 1.0, 0, 0.12, -1.25, 1.25, CONC_D)
        gbox(P, -1.0, 0.9, 0.12, 0.9, -1.25, 1.25, BODY)  # la parte bassa piena
        gbox(P, -1.0, -0.9, 0.9, 2.3, -1.25, 1.25, BODY)  # dietro pieno
        for s in (-1, 1):
            gbox(P, -1.0, 0.9, 0.9, 2.3, s * 1.25 - 0.05, s * 1.25 + 0.05, BODY)
        gbox(P, -1.0, 0.95, 2.3, 2.45, -1.3, 1.3, BODY_D)
        # il tetto a capanna basso, con la fascia per la scritta (un giornale disegnato, niente lettere)
        gbox(P, -1.15, 1.15, 2.45, 2.55, -1.4, 1.4, (0.5, 0.5, 0.5), rot=(0, 0, 0.04))
        gbox(P, 0.9, 0.95, 2.3, 2.6, -1.0, 1.0, WHITE)
        gbox(P, 0.95, 0.96, 2.35, 2.55, -0.25, 0.25, (0.85, 0.85, 0.8))
        for j in range(4):
            gbox(P, 0.96, 0.965, 2.38 + j * 0.04, 2.4 + j * 0.04, -0.2, 0.2 - (j % 2) * 0.1, BLACK)
        gbox(P, 0.96, 0.965, 2.38, 2.53, -0.22, -0.2, (0.75, 0.2, 0.15))
        # davanti: le cornici della vetrina
        for z in (-1.2, -0.4, 0.4, 1.2):
            gbox(P, 0.88, 0.95, 0.9, 2.3, z - 0.03, z + 0.03, METAL)
        gbox(P, 0.88, 0.95, 0.88, 0.94, -1.25, 1.25, METAL)
        if not shut:
            # riviste e giornali appesi con le mollette dietro il vetro, le copertine colorate
            for row, y in enumerate((1.05, 1.45, 1.85)):
                gtube(P, (0.8, y + 0.32, -1.2), (0.8, y + 0.32, 1.2), 0.005, (0.6, 0.6, 0.6), seg=3)
                z = -1.15
                while z < 1.1:
                    w = rnd.uniform(0.18, 0.24)
                    c = rnd.choice(((0.85, 0.2, 0.2), (0.9, 0.8, 0.3), (0.3, 0.5, 0.8), (0.9, 0.88, 0.8), (0.3, 0.7, 0.4),
                                    (0.85, 0.5, 0.7)))
                    gbox(P, 0.78, 0.8, y, y + 0.3, z, z + w, c, rot=(rnd.uniform(-0.05, 0.05), 0, 0))
                    gbox(P, 0.801, 0.805, y + 0.18, y + 0.27, z + 0.02, z + w - 0.04, (0.85, 0.75, 0.6))
                    z += w + 0.03
            # lo sportellino e il banchetto coi giornali in pila
            gbox(P, 0.95, 1.25, 0.88, 0.92, -0.5, 0.5, BODY_D)
            for j, c in enumerate(((0.85, 0.83, 0.75), (0.8, 0.78, 0.7), (0.85, 0.83, 0.75))):
                gbox(P, 1.0, 1.2, 0.92 + j * 0.03, 0.95 + j * 0.03, -0.45 + j * 0.3, -0.2 + j * 0.3, c, rot=(0, 0.1, 0))
            gbox(G, 0.9, 0.92, 0.94, 2.3, -1.2, 1.2, (0.6, 0.68, 0.7))
            gbox(L, -0.6, 0.6, 2.25, 2.28, -0.9, 0.9, LIT)
        else:
            for z0, z1 in ((-1.2, -0.4), (-0.4, 0.4), (0.4, 1.2)):  # le serrande giù
                gbox(P, 0.93, 0.97, 0.92, 2.3, z0 + 0.03, z1 - 0.03, (0.55, 0.55, 0.52))
                for j in range(10):
                    y = 1.0 + j * 0.13
                    gbox(P, 0.97, 0.98, y, y + 0.02, z0 + 0.04, z1 - 0.04, (0.45, 0.45, 0.42))
            gbox(P, 0.97, 1.02, 0.95, 1.05, -0.05, 0.05, (0.6, 0.55, 0.3))
            gbox(L, -0.6, 0.6, 2.25, 2.28, -0.9, 0.9, (0.3, 0.3, 0.3))
        manifesti(P, rnd, 0.9, 0.2, 0.8, -1.2, 1.2, 3)
        for s in (-1, 1):
            for j in range(2):  # fogli sui fianchi
                y = 0.5 + j * 0.7
                gbox(P, -0.6 + j * 0.5, -0.25 + j * 0.5, y, y + 0.45, s * 1.31, s * 1.31 + s * 0.005, rnd.choice(POSTER))
        P.make('edicola', r, col)
        if not shut:
            G.make('vetro_vetrina', r, col)
            L.make('luce_dentro', r, col)
        else:
            L.make('luce_spenta', r, col)
        gcol('col_edicola', -1.0, 1.0, 0, 2.55, -1.3, 1.3, r, col)
        roots.append(r)
    return roots


# ============================================================ colonna dei manifesti (Ø 1,2, h 3)
def colonna():
    r, col = fk.root('colonna-manifesti')
    P = fk.Part(150)
    rnd = random.Random(8)
    gcyl(P, 0, 0, 0, 0.25, 0.66, CONC_D, seg=14)
    gcyl(P, 0, 0, 0.25, 2.6, 0.6, (0.6, 0.6, 0.56), seg=14)
    gcyl(P, 0, 0, 2.6, 2.72, 0.68, (0.35, 0.4, 0.35), seg=14)
    gcyl(P, 0, 0, 2.72, 2.9, 0.6, (0.35, 0.4, 0.35), r1=0.3, seg=14)
    gcyl(P, 0, 0, 2.9, 3.0, 0.08, (0.35, 0.4, 0.35), seg=8)
    # i manifesti, uno sull'altro, alcuni strappati a metà; un pezzo di intonaco nudo in basso
    n = 20
    for j in range(n * 2):
        a = j * 2 * math.pi / n + rnd.uniform(-0.1, 0.1)
        y0 = rnd.uniform(0.4, 1.4)
        h = rnd.uniform(0.6, 1.1) if j < n else rnd.uniform(0.25, 0.5)
        if y0 + h > 2.5:
            h = 2.5 - y0
        rr = 0.605 + (0.006 if j >= n else 0.002)
        c = rnd.choice(POSTER + [(0.8, 0.6, 0.2), (0.25, 0.25, 0.3)])
        x, z = rr * math.cos(a), rr * math.sin(a)
        gbox(P, x - 0.004, x + 0.004, y0, y0 + h, z - 0.15, z + 0.15, c, rot=(0, -a, 0))
        if j < n and rnd.random() < 0.6:  # un disegno: un viso, una stella, un rettangolo di testo finto
            x2, z2 = (rr + 0.004) * math.cos(a), (rr + 0.004) * math.sin(a)
            gbox(P, x2 - 0.003, x2 + 0.003, y0 + h * 0.5, y0 + h * 0.8, z2 - 0.12, z2 + 0.12,
                 rnd.choice(((0.2, 0.2, 0.25), (0.75, 0.15, 0.15), (0.2, 0.35, 0.6))), rot=(0, -a, 0))
    P.make('colonna', r, col)
    gcol('col_colonna', -0.6, 0.6, 0, 3.0, -0.6, 0.6, r, col)
    return [r]


# ============================================================ semaforo (h 3,5, le luci verso +x)
def semaforo():
    roots = []
    for i, v in enumerate(('giallo', 'spento-girato')):
        r, col = fk.root(f'semaforo-{v}', x=i * 2)
        P = fk.Part(160 + i)
        L = fk.Part(162 + i)
        c = (0.2, 0.22, 0.2)
        gcyl(P, 0, 0, 0, 0.12, 0.14, CONC_D, seg=8)
        gcyl(P, 0, 0, 0.12, 2.4, 0.06, (0.75, 0.75, 0.72), seg=8)  # il palo a strisce bianche e nere
        for j in range(4):
            y = 0.3 + j * 0.5
            gcyl(P, 0, 0, y, y + 0.25, 0.062, BLACK, seg=8)
        gcyl(P, 0, 0, 0.6, 1.0, 0.065, RUST, seg=8)
        # la testa: girata di 70° sulla variante spenta, appesa a un bullone solo
        rot = 0 if v == 'giallo' else 1.2
        def head(x0, x1, y0, y1, z0, z1, cc, part=P):
            # tutta la testa gira attorno al palo: il centro di ogni pezzo gira, e il pezzo con lui
            cx, cz = (x0 + x1) / 2, (z0 + z1) / 2
            nx, nz = cx * math.cos(rot) + cz * math.sin(rot), -cx * math.sin(rot) + cz * math.cos(rot)
            gbox(part, x0 + nx - cx, x1 + nx - cx, y0, y1, z0 + nz - cz, z1 + nz - cz, cc, rot=(0, rot, 0) if rot else None)
        head(-0.14, 0.14, 2.4, 3.4, -0.16, 0.16, c)
        head(-0.15, 0.15, 3.4, 3.46, -0.17, 0.17, c)
        lights = ((3.22, (0.75, 0.12, 0.1)), (2.9, (0.95, 0.65, 0.1)), (2.58, (0.2, 0.6, 0.3)))
        for y, cc in lights:
            # la visiera sopra ogni luce
            head(0.14, 0.3, y + 0.1, y + 0.13, -0.13, 0.13, c)
            on = v == 'giallo' and y == 2.9
            dim = tuple(q * 0.35 for q in cc)
            if on:
                head(0.14, 0.16, y - 0.11, y + 0.11, -0.11, 0.11, (1.0, 0.75, 0.2), part=L)
            else:
                head(0.14, 0.16, y - 0.11, y + 0.11, -0.11, 0.11, dim)
        head(-0.15, -0.14, 2.5, 3.3, -0.1, 0.1, (0.15, 0.17, 0.15))
        # il pulsante dei pedoni, un adesivo
        gbox(P, 0.06, 0.16, 1.1, 1.3, -0.06, 0.06, (0.85, 0.75, 0.2))
        gbox(P, 0.16, 0.17, 1.17, 1.23, -0.025, 0.025, BLACK)
        gbox(P, 0.06, 0.07, 1.5, 1.65, -0.05, 0.05, (0.8, 0.2, 0.2), rot=(0, 0.6, 0))
        P.make('semaforo', r, col)
        if v == 'giallo':
            L.make('luce_giallo', r, col)
        gcol('col_palo', -0.1, 0.1, 0, 2.4, -0.1, 0.1, r, col)
        roots.append(r)
    return roots


ASSETS = {'fermata-filobus': fermata, 'cabina-telefono': cabina, 'portale-filobus': portale, 'chiosco': chiosco,
          'siepe': siepe, 'piazzola-rifiuti': piazzola, 'mucchio-rifiuti': mucchio, 'edicola': edicola,
          'colonna-manifesti': colonna, 'semaforo': semaforo}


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
