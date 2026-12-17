# Navi (docs/design.md, «Navi, la città sull'acqua»): il molo, le passerelle, il ponte levatoio, la torre, le barche.
# Coordinate del gioco: x avanti, y su, z. Si lancia: molo.run(cartella blender/, [id...]).
#   passerella        la passerella di assi e lamiera lunga 4,2 (verso +x), larga 0,9, con i corrimano a corda:
#                     origine sul perno, a filo della coperta della nave dove sta l'argano. Pezzo passerella; varianti
#                     giu (posata sull'altra nave), alzata (tirata su a 75°, i cavi tesi). Punto argano.
#   argano            l'argano a mano col tamburo e il cavo: pezzo manovella (gira attorno all'asse del tamburo, z).
#                     Origine a terra; il cavo esce verso +x.
#   ponte-levatoio    il ponte levatoio di ferro: la campata lunga 18 (verso +x), larga 7, il perno sulla riva
#                     (origine a filo della strada sul perno); dietro (-x) la torre del contrappeso. Pezzo ponte;
#                     varianti giu, su (alzato a 72°). Punto garitta.
#   garitta-ponte     la garitta del guardiano: 2 × 2, porta a +x, finestre, dentro lo sgabello, la stufetta, il
#                     quadro con la leva del ponte (pezzo leva) e la lampada (luce_lampada). Punti leva, sgabello.
#   torre-capitano    la torre del capitano del porto: 5 × 5, in basso l'ufficio (porta a +x, scrivania, il posto
#                     della cassaforte: punto cassaforte), la scala di ferro fuori che sale fino al ballatoio a 11 e
#                     la lanterna col faro che gira (pezzo faro, luce_faro, perno sull'asse della torre).
#                     Varianti acceso, spento. Punti porta, faro, ballatoio.
#   magazzino-molo    il magazzino di mattoni 16 × 8 col tetto a capanna, la serranda grande a +x (pezzo serranda:
#                     sale), la porticina, la rampa di carico. Varianti chiuso, aperto. Punti serranda, porticina.
#   pontile           il pontile di assi sui pali lungo 10 (verso +x), largo 2, a 0,6 sull'acqua, con le bitte e la
#                     scaletta in fondo. Origine al pelo dell'acqua all'attacco con la riva. Punti barca_s, barca_d.
#   barca-remi        la barca di legno a remi, 4 m: pezzi remo_s e remo_d (perno sugli scalmi). Origine al pelo
#                     dell'acqua; punti posto (chi rema, guarda -x) e prua.
#   barca-motore      la barca di lamiera col fuoribordo e il parabrezza, 5 m. Punti guida, posto, motore.
#   lancia-guardia    la lancia a motore della guardia del porto, 7 m, con la consolle, il faro che gira sul tetto
#                     (pezzo faro, luce_faro) e la fascia blu. Varianti faro-acceso, faro-spento. Punti guida, faro.
#   sirena            la sirena di bordo a manovella su un piede di ferro: pezzo manovella. Punto manovella.
#   acqua-fiume       un pezzo d'acqua del fiume 20 × 20, con le onde piccole, scura e verde: origine al centro, al
#                     pelo dell'acqua. Si ripete; niente urti (l'acqua la fa il gioco).
import math, random, builtins
import bpy
from mathutils import Matrix, Vector
from arsenale import G, gempty, tagged
import vk
from vk import gcol, cols_box, slab, tri
import nk
from nk import (cabin, bunk, tyre, bollard, coil, porthole, RUST, RUST_D, RUST_L, IRON, STEEL, DECK, WHITE, GLASS, WOOD,
                WOOD_L, WOOD_G, BRASS, RED, TYRE, ROPE, BLANKET, CLOTH)
import navi
from navi import stove, stairs, rect_rail, glazed, wheel, lifering
fk = builtins.fk

BRICK = (0.58, 0.3, 0.2)
CONC = (0.55, 0.53, 0.49)
ASPHALT = (0.25, 0.25, 0.26)
BLUE = (0.2, 0.32, 0.55)
YEL = (0.85, 0.7, 0.2)
WATER = (0.12, 0.17, 0.14)


def plank_deck(g, x0, x1, z0, z1, y, rnd, w=0.2, color=WOOD_G, gap=0.015, th=0.05, along='z'):
    """un piano di assi: along = la direzione delle assi"""
    if along == 'z':
        x = x0
        while x < x1 - 0.01:
            e = min(x + w, x1)
            f = rnd.uniform(0.85, 1.12)
            g.box(x + gap / 2, e - gap / 2, y - th, y, z0, z1, tuple(c * f for c in color))
            x = e
    else:
        z = z0
        while z < z1 - 0.01:
            e = min(z + w, z1)
            f = rnd.uniform(0.85, 1.12)
            g.box(x0, x1, y - th, y, z + gap / 2, e - gap / 2, tuple(c * f for c in color))
            z = e


# ============================================================ passerella
def passerella():
    for i, v in enumerate(('giu', 'alzata')):
        r, col = fk.root('passerella-' + v, i * 6.0)
        rnd = random.Random(5000)
        P = fk.Part(5001)
        gp = G(P)
        L, W = 4.2, 0.45
        # le due travi di ferro, le assi in traverso, i listelli antiscivolo, i corrimano a corda sui paletti
        for s in (-1, 1):
            gp.box(0.0, L, -0.12, 0.0, s * W - 0.04, s * W + 0.04, RUST)
        plank_deck(gp, 0.0, L, -W, W, 0.04, rnd, w=0.22, along='z')
        for k in range(10):
            x = 0.2 + k * 0.42
            gp.box(x, x + 0.03, 0.04, 0.06, -W + 0.05, W - 0.05, WOOD)
        for s in (-1, 1):
            for k in range(4):
                x = 0.2 + k * 1.25
                gp.tube((x, 0.0, s * W), (x, 1.0, s * W), 0.02, STEEL, seg=4)
            pts = [(0.2 + k * 1.25, 1.0 - 0.06 * (k % 2), s * W) for k in range(4)]
            for p, q in zip(pts, pts[1:]):
                gp.tube(p, q, 0.015, ROPE, seg=4)
        gp.tube((0.0, -0.06, -W - 0.05), (0.0, -0.06, W + 0.05), 0.04, IRON, seg=6)  # il perno
        gp.box(L - 0.05, L + 0.2, -0.04, 0.0, -W, W, RUST_L)  # il labbro che si posa sull'altra nave
        ob = tagged(P, 'passerella', (0.0, 0.0, 0.0), r, col)
        # i cavi dall'argano alla punta, e l'argano accanto al perno
        ang = math.radians(75) if v == 'alzata' else 0.0
        tip = (L * math.cos(ang), L * math.sin(ang), 0.0)
        C = fk.Part(5002)
        gc = G(C)
        for s in (-1, 1):
            gc.tube((-0.6, 1.3, s * 0.7), (tip[0], tip[1] + 0.05, s * W), 0.008, (0.3, 0.3, 0.32), seg=3)
        gc.tube((-0.6, 0.0, -0.75), (-0.6, 1.4, -0.75), 0.05, RUST, seg=6)  # i due paletti col rinvio
        gc.tube((-0.6, 0.0, 0.75), (-0.6, 1.4, 0.75), 0.05, RUST, seg=6)
        gc.tube((-0.6, 1.35, -0.75), (-0.6, 1.35, 0.75), 0.04, RUST, seg=6)
        C.make('cavi', r, col)
        gempty('punto_argano', (-1.2, 0.0, 0.0), r, col)
        if v == 'alzata':
            # su di 75° attorno a z del gioco: -75° su y di Blender
            ob.parent.rotation_euler = (0, -ang, 0)
            cols_box('col_passerella', (tip[0] / 2, tip[1] / 2, 0.0), (L, 0.12, 2 * W), r, col, rz=ang)
        else:
            gcol('col_passerella', 0.0, L, -0.12, 0.04, -W, W, r, col)
            gcol('col_corrimano_s', 0.0, L, 0.0, 1.0, -W - 0.03, -W + 0.03, r, col)
            gcol('col_corrimano_d', 0.0, L, 0.0, 1.0, W - 0.03, W + 0.03, r, col)
    return []


# ============================================================ argano
def argano():
    r, col = fk.root('argano', 0.0)
    P = fk.Part(5010)
    g = G(P)
    # il basamento, le due spalle, il tamburo col cavo, il cricchetto
    g.box(-0.35, 0.35, 0.0, 0.08, -0.45, 0.45, IRON)
    for s in (-1, 1):
        g.box(-0.1, 0.1, 0.08, 0.8, s * 0.38 - 0.03, s * 0.38 + 0.03, RUST)
    g.tube((0.0, 0.55, -0.35), (0.0, 0.55, 0.35), 0.16, RUST_D, seg=12)
    for k in range(6):
        g.tube((0.0, 0.55, -0.3 + k * 0.12), (0.0, 0.55, -0.24 + k * 0.12), 0.18, (0.3, 0.3, 0.32), seg=12)
    g.tube((0.0, 0.73, 0.0), (0.8, 0.9, 0.0), 0.008, (0.3, 0.3, 0.32), seg=3)
    g.tube((0.0, 0.55, -0.45), (0.0, 0.55, -0.38), 0.12, IRON, seg=10)  # la ruota dentata
    P.make('argano', r, col)
    M = fk.Part(5011)
    gm = G(M)
    gm.tube((0.0, 0.55, 0.38), (0.0, 0.55, 0.5), 0.03, IRON, seg=6)
    gm.box(-0.03, 0.03, 0.55, 0.9, 0.47, 0.51, IRON)
    gm.tube((0.0, 0.9, 0.5), (0.0, 0.9, 0.68), 0.025, WOOD, seg=6)
    tagged(M, 'manovella', (0.0, 0.55, 0.44), r, col)
    gempty('punto_manovella', (0.0, 0.0, 1.0), r, col)
    gcol('col_argano', -0.35, 0.35, 0.0, 0.8, -0.45, 0.45, r, col)
    return [r]


# ============================================================ ponte-levatoio
def ponte():
    for i, v in enumerate(('giu', 'su')):
        r, col = fk.root('ponte-levatoio-' + v, i * 30.0)
        rnd = random.Random(5020)
        P = fk.Part(5020)
        g = G(P)
        L, W = 18.0, 3.5
        # la spalla di cemento sulla riva, la torre del contrappeso dietro, i fanali
        g.box(-6.0, 0.0, -3.0, 0.0, -W - 0.8, W + 0.8, CONC)
        g.box(-6.0, -0.2, -0.02, 0.0, -W, W, ASPHALT)
        for s in (-1, 1):
            g.box(-3.0, -1.0, 0.0, 7.0, s * (W + 0.3) - 0.4, s * (W + 0.3) + 0.4, (0.35, 0.36, 0.36))  # i piloni
            g.box(-3.2, -0.8, 7.0, 7.3, s * (W + 0.3) - 0.55, s * (W + 0.3) + 0.55, (0.3, 0.3, 0.31))
            for k in range(6):  # le diagonali traforate
                yy = 0.5 + k * 1.1
                g.box(-3.02, -0.98, yy, yy + 0.08, s * (W + 0.3) - 0.42, s * (W + 0.3) + 0.42, RUST)
            g.tube((-1.0, 0.0, s * (W + 1.0)), (-1.0, 4.0, s * (W + 1.0)), 0.06, IRON, seg=6)  # il fanale
            g.box(-1.15, -0.85, 4.0, 4.35, s * (W + 1.0) - 0.15, s * (W + 1.0) + 0.15, (0.95, 0.75, 0.35))
            gcol(f'col_pilone_{"s" if s < 0 else "d"}', -3.0, -1.0, 0.0, 7.3, s * (W + 0.3) - 0.4, s * (W + 0.3) + 0.4, r, col)
        g.box(-3.0, -1.0, 6.4, 7.0, -W - 0.7, W + 0.7, RUST)  # la trave in alto fra i piloni
        gcol('col_spalla', -6.0, 0.0, -3.0, 0.0, -W - 0.8, W + 0.8, r, col)
        # la sbarra a strisce
        g.tube((-4.5, 0.0, -W - 0.5), (-4.5, 1.0, -W - 0.5), 0.07, STEEL, seg=6)
        for k in range(6):
            z0 = -W - 0.5 + k * 0.6
            g.box(-4.55, -4.45, 0.95, 1.05, z0, z0 + 0.6, RED if k % 2 else WHITE)
        P.make('spalla', r, col)
        # la campata (pezzo ponte): travi a traliccio ai lati, l'asfalto rattoppato, il contrappeso sotto il perno
        S = fk.Part(5021)
        gs = G(S)
        gs.box(0.0, L, -0.6, 0.0, -W, W, (0.3, 0.3, 0.31))
        gs.box(0.0, L, 0.0, 0.03, -W + 0.3, W - 0.3, ASPHALT)
        for k in range(8):
            x, z = rnd.uniform(1, L - 2), rnd.uniform(-W + 0.6, W - 1.2)
            gs.box(x, x + rnd.uniform(0.6, 1.5), 0.03, 0.04, z, z + rnd.uniform(0.4, 1.0), (0.2, 0.2, 0.21))
        for k in range(int(L / 1.5)):  # la riga di mezzo, a tratti
            x = 0.5 + k * 1.5
            gs.box(x, x + 0.8, 0.03, 0.045, -0.06, 0.06, (0.8, 0.78, 0.7))
        for s in (-1, 1):
            zz = s * (W - 0.15)
            gs.box(0.0, L, 0.0, 0.15, zz - 0.15, zz + 0.15, CONC)  # il marciapiede
            gs.box(0.0, L, 1.1, 1.2, zz - 0.06, zz + 0.06, RUST)  # il corrimano
            gs.box(0.0, L, 0.0, 0.12, zz - 0.06, zz + 0.06, RUST)
            n = int(L / 1.0)
            for k in range(n + 1):
                x = k * L / n
                gs.box(x - 0.05, x + 0.05, 0.0, 1.15, zz - 0.04, zz + 0.04, RUST)
                if k < n:
                    gs.tube((x, 0.1, zz), (x + L / n, 1.1, zz), 0.025, RUST, seg=4)
        gs.box(-3.5, 0.0, -2.2, -0.4, -W + 0.4, W - 0.4, (0.42, 0.42, 0.4))  # il contrappeso, sotto la riva
        gs.tube((0.0, -0.3, -W - 0.5), (0.0, -0.3, W + 0.5), 0.25, IRON, seg=10)  # il perno
        ob = tagged(S, 'ponte', (0.0, -0.3, 0.0), r, col)
        ang = math.radians(72)
        if v == 'su':
            ob.parent.rotation_euler = (0, -ang, 0)
            c = Matrix.Rotation(ang, 3, 'Z')
            mid = c @ Vector((L / 2, 0.3, 0.0))
            cols_box('col_campata', (mid.x, mid.y - 0.3, 0.0), (L, 0.6, 2 * W), r, col, rz=ang)
        else:
            gcol('col_campata', 0.0, L, -0.6, 0.03, -W, W, r, col)
            gcol('col_corrimano_s', 0.0, L, 0.0, 1.2, -W, -W + 0.3, r, col)
            gcol('col_corrimano_d', 0.0, L, 0.0, 1.2, W - 0.3, W, r, col)
        gempty('punto_garitta', (-4.0, 0.0, W + 2.0), r, col)
    return []


# ============================================================ garitta-ponte
def garitta():
    r, col = fk.root('garitta-ponte', 0.0)
    rnd = random.Random(5030)
    P = fk.Part(5030)
    g = G(P)
    V = fk.Part(5031)
    gv = G(V)
    X0, X1, Z0, Z1, H = -1.0, 1.0, -1.0, 1.0, 2.3
    g.box(X0 - 0.1, X1 + 0.1, 0.0, 0.15, Z0 - 0.1, Z1 + 0.1, CONC)
    glazed(g, gv, X0, X1, Z0, Z1, 0.15, H, (0.82, 0.8, 0.72), door=('davanti', -0.85, -0.1), sill=1.0, top=1.8, r=r,
           col=col, name='garitta', roof_color=BLUE)
    g.box(X0 - 0.25, X1 + 0.25, H + 0.25, H + 0.3, Z0 - 0.25, Z1 + 0.25, BLUE)
    # dentro: lo sgabello, la stufetta elettrica, il quadro con la leva, la lampada, il calendario
    g.box(-0.2, 0.15, 0.15, 0.65, 0.2, 0.55, WOOD_L)
    gempty('punto_sgabello', (0.0, 0.15, 0.35), r, col)
    g.box(X0 + 0.1, X0 + 0.5, 0.15, 1.1, -0.6, 0.6, (0.4, 0.42, 0.4))  # il quadro
    for k in range(4):
        g.tube((X0 + 0.5, 0.95, -0.45 + k * 0.15), (X0 + 0.53, 0.95, -0.45 + k * 0.15), 0.025, (0.2, 0.7, 0.2) if k == 0 else (0.8, 0.2, 0.15), seg=6)
    Lv = fk.Part(5032)
    gl = G(Lv)
    gl.tube((X0 + 0.5, 1.0, 0.3), (X0 + 0.75, 1.4, 0.3), 0.025, STEEL, seg=5)
    gl.blob(X0 + 0.75, 1.42, 0.3, 0.05, 0.05, 0.05, RED, seg=6, rings=4)
    tagged(Lv, 'leva', (X0 + 0.5, 1.0, 0.3), r, col)
    gempty('punto_leva', (X0 + 0.9, 0.15, 0.3), r, col)
    g.box(0.3, 0.7, 0.15, 0.55, -0.85, -0.65, (0.6, 0.6, 0.62))  # la stufetta elettrica
    Lm = fk.Part(5033)
    G(Lm).blob(0.0, H + 0.05, 0.0, 0.1, 0.06, 0.1, (1.0, 0.85, 0.55), seg=8, rings=4)
    Lm.make('luce_lampada', r, col)
    g.tube((0.0, H + 0.15, 0.0), (0.0, H + 0.11, 0.0), 0.12, (0.3, 0.3, 0.3), r1=0.02, seg=8)
    g.box(X1 - 0.12, X1 - 0.1, 1.2, 1.6, 0.3, 0.7, (0.9, 0.88, 0.8))  # il calendario
    D = fk.Part(5034)
    gd = G(D)
    gd.box(X1, X1 + 0.04, 0.17, 2.0, -0.85, -0.1, (0.82, 0.8, 0.72))
    gv.box(X1 + 0.01, X1 + 0.03, 1.1, 1.8, -0.75, -0.2, GLASS)
    tagged(D, 'porta', (X1 + 0.02, 0.15, -0.85), r, col)
    gempty('punto_porta', (X1 + 0.6, 0.0, -0.5), r, col)
    P.make('garitta', r, col)
    V.make('vetro_finestre', r, col)
    gcol('col_basamento', X0 - 0.1, X1 + 0.1, 0.0, 0.15, Z0 - 0.1, Z1 + 0.1, r, col)
    return [r]


# ============================================================ torre-capitano
def torre():
    for i, v in enumerate(('acceso', 'spento')):
        r, col = fk.root('torre-capitano-' + v, i * 9.0)
        rnd = random.Random(5040)
        P = fk.Part(5040)
        g = G(P)
        V = fk.Part(5041)
        gv = G(V)
        A = 2.5  # mezzo lato
        HT = 11.0  # il ballatoio
        # la torre di mattoni intonacata a strisce bianche e rosse; in basso l'ufficio (cavo), sopra piena
        cabin(g, gv, -A, A, -A, A, 0.0, 3.0, (0.85, 0.83, 0.78), doors=[('davanti', -0.5, 0.5)],
              ports=[('s', -1.0), ('d', 1.0), ('dietro', 0.0)], r=r, col=col, name='ufficio', t=0.25, roof=False)
        g.box(-A, A, 3.0, 3.25, -A, A, CONC)
        gcol('col_soffitto', -A, A, 3.0, 3.25, -A, A, r, col)
        for k in range(4):
            y0 = 3.25 + k * 1.95
            g.box(-A + 0.15, A - 0.15, y0, y0 + 1.95, -A + 0.15, A - 0.15, RED if k % 2 == 0 else (0.88, 0.86, 0.8),
                  taper=0.0)
        gcol('col_fusto', -A + 0.15, A - 0.15, 3.25, HT, -A + 0.15, A - 0.15, r, col)
        g.box(-A - 0.4, A + 0.4, HT, HT + 0.2, -A - 0.4, A + 0.4, CONC)  # il ballatoio
        gcol('col_ballatoio', -A - 0.4, A + 0.4, HT, HT + 0.2, -A - 0.4, A + 0.4, r, col)
        rect_rail(g, -A - 0.35, A + 0.35, -A - 0.35, A + 0.35, HT + 0.2, 1.0, skip=('dietro',), r=r, col=col,
                  name='ringhiera_ballatoio')
        gempty('punto_ballatoio', (A, HT + 0.2, 0.0), r, col)
        # la lanterna: cilindro di vetri col cappello, e dentro il faro
        g.tube((0.0, HT + 0.2, 0.0), (0.0, HT + 0.5, 0.0), 1.3, (0.85, 0.85, 0.8), seg=12)
        gv.tube((0.0, HT + 0.5, 0.0), (0.0, HT + 2.2, 0.0), 1.2, GLASS, seg=12)
        for k in range(8):
            a = k * math.pi / 4
            g.tube((1.22 * math.cos(a), HT + 0.5, 1.22 * math.sin(a)), (1.22 * math.cos(a), HT + 2.2, 1.22 * math.sin(a)), 0.04, RED, seg=4)
        g.tube((0.0, HT + 2.2, 0.0), (0.0, HT + 2.9, 0.0), 1.45, RED, r1=0.15, seg=12)
        g.tube((0.0, HT + 2.9, 0.0), (0.0, HT + 3.4, 0.0), 0.04, STEEL, seg=4)
        F = fk.Part(5042)
        gf = G(F)
        gf.tube((0.0, HT + 0.5, 0.0), (0.0, HT + 1.1, 0.0), 0.12, IRON, seg=8)
        gf.tube((-0.3, HT + 1.35, 0.0), (0.4, HT + 1.35, 0.0), 0.35, (0.25, 0.25, 0.26), r1=0.42, seg=12)
        fob = tagged(F, 'faro', (0.0, HT + 1.35, 0.0), r, col)
        Lf = fk.Part(5043)
        G(Lf).tube((0.4, HT + 1.35, 0.0), (0.42, HT + 1.35, 0.0), 0.4, (1.0, 0.95, 0.75) if v == 'acceso' else (0.6, 0.6, 0.55), seg=12)
        lob = Lf.make('luce_faro' if v == 'acceso' else 'vetro_faro', fob.parent, col)
        lob.matrix_parent_inverse = fob.parent.matrix_world.inverted()
        gempty('punto_faro', (0.42, HT + 1.35, 0.0), r, col)
        # la scala di ferro fuori, sul lato +z: rampe a zig-zag fino al ballatoio
        zz0, zz1 = A + 0.1, A + 1.1
        ys = [0.0, 2.75, 5.5, 8.25, HT]
        for k in range(4):
            xa, xb = (-A + 0.2, A - 0.3) if k % 2 == 0 else (A - 0.3, -A + 0.2)
            stairs(g, xa, ys[k], xb, ys[k + 1], zz0, zz1, r=r, col=col, name=f'scala{k}')
            if k < 3:
                xe = xb
                g.box(xe - 0.5 if xe > 0 else xe - 0.5, xe + 0.5, ys[k + 1] - 0.05, ys[k + 1], zz0, zz1, STEEL)
                gcol(f'col_pianerottolo{k}', xe - 0.5, xe + 0.5, ys[k + 1] - 0.1, ys[k + 1], zz0, zz1, r, col)
        for k in range(4):  # le mensole che tengono la scala
            g.box(-0.1, 0.1, ys[k + 1] - 0.4, ys[k + 1] - 0.05, A, zz1, STEEL)
        # dentro l'ufficio: la scrivania col telefono e la radio, l'armadio, la carta nautica, il posto della cassaforte
        g.box(-0.2, 1.2, 0.0, 0.76, -2.0, -0.9, WOOD)
        g.box(0.3, 0.55, 0.76, 0.86, -1.8, -1.55, (0.15, 0.15, 0.15))
        g.box(-0.1, 0.25, 0.76, 0.98, -1.4, -1.05, (0.35, 0.33, 0.3))
        g.box(-2.2, -1.6, 0.0, 2.0, 0.6, 2.2, (0.4, 0.38, 0.32))
        gcol('col_scrivania', -0.2, 1.2, 0.0, 0.76, -2.0, -0.9, r, col)
        gcol('col_armadio', -2.2, -1.6, 0.0, 2.0, 0.6, 2.2, r, col)
        g.box(-2.25, -2.23, 1.0, 1.9, -1.5, 0.2, (0.85, 0.82, 0.65))  # la carta nautica
        gempty('punto_cassaforte', (-1.9, 0.0, -1.6), r, col)
        D = fk.Part(5044)
        gd = G(D)
        gd.box(A, A + 0.05, 0.02, 1.84, -0.5, 0.5, (0.35, 0.3, 0.25))
        gd.box(A + 0.05, A + 0.08, 0.95, 0.98, 0.25, 0.4, BRASS)
        tagged(D, 'porta', (A + 0.025, 0.0, -0.5), r, col)
        gempty('punto_porta', (A + 0.7, 0.0, 0.0), r, col)
        g.box(A + 0.05, A + 0.07, 2.0, 2.4, -0.6, 0.6, (0.85, 0.83, 0.75))  # la targa
        P.make('torre', r, col)
        V.make('vetro_finestre', r, col)
    return []


# ============================================================ magazzino-molo
def magazzino():
    for i, v in enumerate(('chiuso', 'aperto')):
        r, col = fk.root('magazzino-molo-' + v, i * 12.0)
        rnd = random.Random(5050)
        P = fk.Part(5050)
        g = G(P)
        X0, X1, Z0, Z1, H = -4.0, 4.0, -8.0, 8.0, 4.5
        DOOR = (-2.0, 2.0, 0.0, 3.6)  # la serranda (z0, z1, y0, y1) nel muro davanti
        SMALL = (4.5, 5.4, 0.0, 2.0)  # la porticina
        WINS = [(z, z + 1.2, 3.0, 3.8) for z in (-7.0, -5.0, 3.8, 5.8)]
        vk.wall(g, 'x', X1 - 0.3, X1, Z0, Z1, 0.0, H, [DOOR, SMALL] + WINS, BRICK, rnd=rnd, mottle=0.06, r=r, col=col, name='davanti')
        vk.wall(g, 'x', X0, X0 + 0.3, Z0, Z1, 0.0, H, WINS, BRICK, rnd=rnd, mottle=0.06, r=r, col=col, name='dietro')
        vk.wall(g, 'z', Z0, Z0 + 0.3, X0 + 0.3, X1 - 0.3, 0.0, H, [], BRICK, r=r, col=col, name='s')
        vk.wall(g, 'z', Z1 - 0.3, Z1, X0 + 0.3, X1 - 0.3, 0.0, H, [], BRICK, r=r, col=col, name='d')
        for xx in (X0, X1):  # le finestre a grata
            for z0, z1, y0, y1 in WINS:
                for k in range(5):
                    zz = z0 + 0.1 + k * (z1 - z0 - 0.2) / 4
                    g.tube((xx + 0.15, y0, zz), (xx + 0.15, y1, zz), 0.015, IRON, seg=4)
        for zz in (Z0, Z1):  # i timpani
            P2 = (X0, H, zz + (0.15 if zz < 0 else -0.15))
            tri(P, ((X0, H, P2[2]), (X1, H, P2[2]), (0.0, H + 2.2, P2[2])), BRICK)
            tri(P, ((X1, H, P2[2]), (X0, H, P2[2]), (0.0, H + 2.2, P2[2])), BRICK)
        for s in (-1, 1):  # il tetto di lamiera ondulata
            slab(P, ((0.0, H + 2.25, Z0 - 0.3), (0.0, H + 2.25, Z1 + 0.3), (s * (X1 + 0.4), H - 0.25, Z1 + 0.3), (s * (X1 + 0.4), H - 0.25, Z0 - 0.3)), 0.04, (0.45, 0.42, 0.38))
            cols_box(f'col_tetto_{"s" if s < 0 else "d"}', (s * X1 / 2, H + 1.0, 0.0), (math.hypot(X1, 2.2) + 0.4, 0.1, 2 * Z1 + 0.6), r, col, rz=-s * math.atan2(2.2, X1))
        g.box(X0, X1, -0.01, 0.0, Z0, Z1, CONC)  # il pavimento
        # la rampa di carico davanti, i bancali e le casse dentro, la scritta sbiadita
        g.box(X1, X1 + 1.5, 0.0, 0.8, Z0 + 0.5, -2.5, CONC)
        gcol('col_rampa', X1, X1 + 1.5, 0.0, 0.8, Z0 + 0.5, -2.5, r, col)
        for k in range(5):
            x, z = rnd.uniform(-3, 2), rnd.uniform(-7, 7)
            if abs(z) < 2.5 and x > 1:
                continue
            g.box(x - 0.6, x + 0.6, 0.0, 0.15, z - 0.4, z + 0.4, WOOD_L)
            g.box(x - 0.5, x + 0.5, 0.15, 0.15 + rnd.uniform(0.4, 1.0), z - 0.35, z + 0.35, (0.55, 0.48, 0.35))
        g.box(X1 + 0.005, X1 + 0.01, 3.9, 4.3, -3.0, 3.0, (0.85, 0.83, 0.76))
        g.box(X1 - 0.3, X1 + 0.05, 3.6, 4.0, DOOR[0] - 0.1, DOOR[1] + 0.1, IRON)  # il rullo
        P.make('magazzino', r, col)
        # la serranda (pezzo serranda: sale di 3,4), di lamiera a doghe; la porticina
        S = fk.Part(5051)
        gs = G(S)
        up = 3.1 if v == 'aperto' else 0.0
        for k in range(int(3.6 / 0.12)):
            y = k * 0.12
            if y + up > 3.6:
                break
            gs.box(X1 - 0.15, X1 - 0.1, y + up, y + up + 0.11, DOOR[0], DOOR[1], (0.42, 0.45, 0.4) if k % 2 else (0.38, 0.41, 0.37))
        gs.box(X1 - 0.17, X1 - 0.08, up, up + 0.08, DOOR[0], DOOR[1], IRON)
        gs.box(X1 - 0.08, X1 - 0.05, up + 0.05, up + 0.15, -0.3, -0.1, IRON)  # la maniglia col lucchetto
        tagged(S, 'serranda', (X1 - 0.12, 0.0, 0.0), r, col)
        if v == 'chiuso':
            gcol('col_serranda', X1 - 0.2, X1 - 0.05, 0.0, 3.6, DOOR[0], DOOR[1], r, col)
        gempty('punto_serranda', (X1 + 0.6, 0.0, 0.0), r, col)
        D = fk.Part(5052)
        gd = G(D)
        gd.box(X1 - 0.05, X1, 0.02, 1.98, SMALL[0], SMALL[1], (0.35, 0.4, 0.35))
        tagged(D, 'porticina', (X1 - 0.025, 0.0, SMALL[0]), r, col)
        gempty('punto_porticina', (X1 + 0.6, 0.0, (SMALL[0] + SMALL[1]) / 2), r, col)
    return []


# ============================================================ pontile
def pontile():
    r, col = fk.root('pontile', 0.0)
    rnd = random.Random(5060)
    P = fk.Part(5060)
    g = G(P)
    L, W, Y = 10.0, 1.0, 0.6
    plank_deck(g, 0.0, L, -W, W, Y, rnd, w=0.2, along='z')
    for s in (-1, 1):
        g.box(0.0, L, Y - 0.25, Y - 0.05, s * (W - 0.1) - 0.08, s * (W - 0.1) + 0.08, (0.32, 0.22, 0.12))
    for k in range(6):  # i pali, piantati nel fondo
        x = 0.3 + k * (L - 0.6) / 5
        for s in (-1, 1):
            g.tube((x, -2.0, s * W), (x, Y + 0.25, s * W), 0.1, (0.3, 0.24, 0.18), seg=7)
            g.tube((x, -0.05, s * W), (x, 0.25, s * W), 0.115, (0.25, 0.32, 0.22), seg=7)  # l'alga sul pelo
    for x in (3.0, 7.0, L - 0.4):
        for s in (-1, 1):
            g.tube((x, Y, s * (W - 0.2)), (x, Y + 0.35, s * (W - 0.2)), 0.08, IRON, seg=6)
            g.tube((x, Y + 0.35, s * (W - 0.2)), (x, Y + 0.38, s * (W - 0.2)), 0.1, IRON, seg=6)
    for zz in (-0.25, 0.25):  # la scaletta in fondo
        g.tube((L + 0.05, -0.8, zz), (L + 0.05, Y + 0.6, zz), 0.025, STEEL, seg=5)
    for k in range(5):
        g.tube((L + 0.05, -0.6 + k * 0.3, -0.25), (L + 0.05, -0.6 + k * 0.3, 0.25), 0.018, RUST_L, seg=4)
    coil(g, 1.0, Y, 0.5, rad=0.3)
    g.box(0.5, 1.0, Y, Y + 0.45, -0.7, -0.3, (0.3, 0.45, 0.5))  # il secchio delle esche
    P.make('pontile', r, col)
    gcol('col_pontile', 0.0, L, Y - 0.25, Y, -W, W, r, col)
    for k, x in enumerate((0.3 + i * (L - 0.6) / 5 for i in range(6))):
        for s in (-1, 1):
            gcol(f'col_palo{k}{"s" if s < 0 else "d"}', x - 0.1, x + 0.1, -2.0, Y + 0.25, s * W - 0.1, s * W + 0.1, r, col)
    gempty('punto_barca_s', (6.0, 0.0, -W - 1.2), r, col)
    gempty('punto_barca_d', (6.0, 0.0, W + 1.2), r, col)
    gempty('punto_scaletta', (L + 0.5, -0.3, 0.0), r, col)
    return [r]


# ============================================================ barche
def boat_hull(g, P, L, W, H, color, inside, rnd, transom=True):
    """lo scafo aperto di una barchetta: fianchi a sezioni, il fondo, lo specchio di poppa (o la punta)"""
    secs = nk.sections(L, W, H, 0.15, bow=0.35, stern=0.1, bow_w=0.05, stern_w=0.75 if transom else 0.1, sheer=0.15, n=10)
    nk.hull(P, secs, color, below=(0.25, 0.2, 0.15))
    for (x0, w0, b0, d0), (x1, w1, b1, d1) in zip(secs, secs[1:]):
        for s in (-1, 1):  # il fianco visto da dentro, e il bordino in cima
            nk._quad(P, [(x0, b0 + 0.04, s * (w0 * 0.9 - 0.04)), (x1, b1 + 0.04, s * (w1 * 0.9 - 0.04)), (x1, d1, s * (w1 - 0.04)), (x0, d0, s * (w0 - 0.04))],
                     inside, ((x0 + x1) / 2, 2.0, s * 5.0))
            g.box(x0, x1 + 0.01, d0 - 0.02, d0 + 0.03, s * w0 - 0.04, s * w0 + 0.02 * s, (0.3, 0.2, 0.12))
        P._add([(x0, w0 * 0.86, b0 + 0.04), (x1, w1 * 0.86, b1 + 0.04), (x1, -w1 * 0.86, b1 + 0.04), (x0, -w0 * 0.86, b0 + 0.04)][::-1], [(0, 1, 2, 3)], inside)
    return secs


def barca_remi():
    r, col = fk.root('barca-remi', 0.0)
    rnd = random.Random(5070)
    P = fk.Part(5070)
    g = G(P)
    L, W, H = 4.0, 1.4, 0.35
    boat_hull(g, P, L, W, H, (0.3, 0.45, 0.4), (0.55, 0.45, 0.32), rnd)
    for x in (-1.4, 0.0, 1.0):  # i banchi
        g.box(x - 0.15, x + 0.15, H - 0.12, H - 0.08, -0.6, 0.6, WOOD_L)
    g.box(-1.0, 1.2, -0.1, -0.08, -0.4, 0.4, WOOD)  # il pagliolo
    g.box(-0.3, 0.3, -0.08, 0.05, -0.3, 0.1, (0.65, 0.65, 0.68))  # il secchio
    coil(g, 1.5, -0.08, 0.0, rad=0.18)
    for s in (-1, 1):  # gli scalmi
        g.tube((0.0, H, s * 0.68), (0.0, H + 0.1, s * 0.68), 0.015, IRON, seg=4)
    P.make('barca', r, col)
    for side, s in (('s', -1), ('d', 1)):
        R = fk.Part(5071 + (s > 0))
        gr = G(R)
        gr.tube((0.0, H + 0.08, s * 0.4), (0.0, H + 0.02, s * 1.6), 0.025, WOOD_L, seg=5)
        gr.box(-0.08, 0.08, H - 0.03, H + 0.03, s * 1.6 - 0.5 if s > 0 else s * 2.1, s * 2.1 if s > 0 else s * 1.6 + 0.5, WOOD_L)
        tagged(R, 'remo_' + side, (0.0, H + 0.08, s * 0.68), r, col)
    gempty('punto_posto', (0.0, H - 0.08, 0.0), r, col)
    gempty('punto_prua', (1.9, H, 0.0), r, col)
    gcol('col_barca', -2.0, 2.0, -0.15, H, -0.7, 0.7, r, col)
    return [r]


def outboard(g, x, y, z, color=(0.25, 0.25, 0.28), tilt=0.0):
    """un fuoribordo appeso allo specchio di poppa (x = lo specchio): il motore verso -x"""
    g.box(x - 0.45, x - 0.05, y, y + 0.4, z - 0.18, z + 0.18, color)
    g.box(x - 0.5, x - 0.02, y + 0.38, y + 0.45, z - 0.2, z + 0.2, (0.15, 0.15, 0.16))
    g.box(x - 0.3, x - 0.18, y - 0.75, y, z - 0.05, z + 0.05, (0.2, 0.2, 0.22))
    g.tube((x - 0.24, y - 0.7, z), (x - 0.36, y - 0.7, z), 0.06, (0.2, 0.2, 0.22), seg=6)
    for k in range(3):
        a = k * 2 * math.pi / 3
        g.box(x - 0.4, x - 0.38, y - 0.7 + 0.1 * math.sin(a) - 0.03, y - 0.7 + 0.1 * math.sin(a) + 0.03, z + 0.1 * math.cos(a) - 0.06, z + 0.1 * math.cos(a) + 0.06, BRASS)
    g.tube((x - 0.05, y + 0.25, z), (x + 0.5, y + 0.35, z), 0.02, IRON, seg=4)  # la barra


def barca_motore():
    r, col = fk.root('barca-motore', 0.0)
    rnd = random.Random(5080)
    P = fk.Part(5080)
    g = G(P)
    V = fk.Part(5081)
    gv = G(V)
    L, W, H = 5.0, 1.8, 0.55
    boat_hull(g, P, L, W, H, (0.6, 0.6, 0.62), (0.45, 0.45, 0.47), rnd)
    for x in (-1.6, 0.4):
        g.box(x - 0.2, x + 0.2, H - 0.15, H - 0.1, -0.8, 0.8, WOOD_L)
    g.box(0.8, 1.6, H - 0.05, H + 0.02, -0.75, 0.75, (0.6, 0.6, 0.62))  # il gavone di prua
    gv.box(0.75, 0.8, H, H + 0.35, -0.6, 0.6, GLASS, rot=(0, 0, -0.4))
    outboard(g, -L / 2, H - 0.2, 0.0)
    g.box(-1.2, -0.8, -0.1, 0.25, 0.3, 0.6, (0.7, 0.15, 0.1))  # la tanica rossa
    P.make('barca', r, col)
    V.make('vetro_parabrezza', r, col)
    gempty('punto_guida', (-1.9, H - 0.1, 0.4), r, col)
    gempty('punto_posto', (0.4, H - 0.1, 0.0), r, col)
    gempty('punto_motore', (-L / 2 - 0.25, H, 0.0), r, col)
    gcol('col_barca', -2.5, 2.5, -0.15, H, -0.9, 0.9, r, col)
    return [r]


def lancia():
    for i, v in enumerate(('faro-acceso', 'faro-spento')):
        r, col = fk.root('lancia-guardia-' + v, i * 3.0)
        rnd = random.Random(5090)
        P = fk.Part(5090)
        g = G(P)
        V = fk.Part(5091)
        gv = G(V)
        L, W, H = 7.0, 2.4, 0.9
        secs = boat_hull(g, P, L, W, H, (0.82, 0.82, 0.8), (0.5, 0.5, 0.5), rnd)
        for s in (-1, 1):  # la fascia blu sui fianchi
            for (x0, w0, b0, d0), (x1, w1, b1, d1) in zip(secs, secs[1:]):
                nk._quad(P, [(x0, d0 - 0.35, s * (w0 + 0.01)), (x1, d1 - 0.35, s * (w1 + 0.01)), (x1, d1 - 0.2, s * (w1 + 0.01)), (x0, d0 - 0.2, s * (w0 + 0.01))],
                         BLUE, ((x0 + x1) / 2, 0.0, 0.0))
        # la consolle con la cabinetta a vetri, il volante, la radio
        glazed(g, gv, -0.4, 1.2, -0.8, 0.8, H - 0.2, 1.5, (0.82, 0.82, 0.8), door=('dietro', -0.4, 0.4), sill=0.7, top=1.3,
               roof_color=BLUE)
        g.tube((0.6, H + 0.75, 0.0), (0.6, H + 0.75, 0.001), 0.18, (0.1, 0.1, 0.1), seg=10)
        vk.ring(g, (0.55, H + 0.75, 0.0), 0.18, 0.02, (0.1, 0.1, 0.1), axis='x', n=10, seg=4)
        gempty('punto_guida', (0.1, H - 0.2, 0.0), r, col)
        for x in (-2.8, -1.8):  # i sedili dietro e il motore entrobordo coperto
            g.box(x - 0.25, x + 0.25, H - 0.2, H + 0.1, -0.9, 0.9, (0.25, 0.3, 0.35))
        g.box(-3.3, -2.9, H - 0.3, H + 0.1, -0.5, 0.5, (0.3, 0.3, 0.32))
        g.tube((1.4, H + 1.3, 0.6), (1.4, H + 1.9, 0.6), 0.015, STEEL, seg=4)  # l'antenna
        # il faro sul tetto (pezzo faro: gira attorno a y)
        F = fk.Part(5092)
        gf = G(F)
        gf.tube((0.4, H + 1.4, 0.0), (0.4, H + 1.55, 0.0), 0.05, IRON, seg=6)
        gf.tube((0.25, H + 1.68, 0.0), (0.62, H + 1.68, 0.0), 0.13, (0.2, 0.2, 0.22), r1=0.16, seg=10)
        fob = tagged(F, 'faro', (0.4, H + 1.4, 0.0), r, col)
        Lf = fk.Part(5093)
        G(Lf).tube((0.62, H + 1.68, 0.0), (0.64, H + 1.68, 0.0), 0.15, (1.0, 0.97, 0.85) if v == 'faro-acceso' else (0.55, 0.55, 0.5), seg=10)
        lob = Lf.make('luce_faro' if v == 'faro-acceso' else 'vetro_faro', fob.parent, col)
        lob.matrix_parent_inverse = fob.parent.matrix_world.inverted()
        gempty('punto_faro', (0.64, H + 1.68, 0.0), r, col)
        for x in (-2.0, -0.8):
            for s in (-1, 1):
                tyre(g, (x, H - 0.25, s * (W / 2 + 0.08)), axis="z", rad=0.2)
        lifering(g, -0.45, H + 0.7, 0.0, axis='x')
        P.make('lancia', r, col)
        V.make('vetro_finestre', r, col)
        gcol('col_lancia', -3.5, 3.5, -0.15, H, -1.2, 1.2, r, col)
        gcol('col_consolle', -0.4, 1.2, H, H + 1.4, -0.8, 0.8, r, col)
    return []


# ============================================================ sirena
def sirena():
    r, col = fk.root('sirena', 0.0)
    P = fk.Part(5100)
    g = G(P)
    g.box(-0.2, 0.2, 0.0, 0.04, -0.2, 0.2, IRON)
    g.tube((0.0, 0.04, 0.0), (0.0, 1.0, 0.0), 0.04, RUST, seg=6)
    g.tube((0.0, 1.0, -0.15), (0.0, 1.0, 0.15), 0.16, RED, seg=12)  # il corpo
    g.tube((0.0, 1.0, 0.15), (0.0, 1.0, 0.2), 0.12, (0.55, 0.12, 0.08), seg=12)
    for k in range(6):  # le feritoie
        a = k * math.pi / 3
        g.box(0.16 * math.cos(a) - 0.02, 0.16 * math.cos(a) + 0.02, 1.0 + 0.16 * math.sin(a) - 0.02, 1.0 + 0.16 * math.sin(a) + 0.02, -0.12, 0.12, (0.1, 0.1, 0.1))
    g.tube((0.0, 1.16, 0.0), (0.0, 1.5, 0.0), 0.06, BRASS, r1=0.16, seg=10)  # la tromba
    g.box(0.15, 0.35, 0.95, 1.05, -0.03, 0.03, (0.85, 0.85, 0.8))  # il cartellino
    P.make('sirena', r, col)
    M = fk.Part(5101)
    gm = G(M)
    gm.tube((0.0, 1.0, -0.2), (0.0, 1.0, -0.3), 0.02, IRON, seg=5)
    gm.box(-0.02, 0.02, 0.75, 1.0, -0.32, -0.28, IRON)
    gm.tube((0.0, 0.77, -0.3), (0.0, 0.77, -0.45), 0.022, WOOD, seg=5)
    tagged(M, 'manovella', (0.0, 1.0, -0.25), r, col)
    gempty('punto_manovella', (0.0, 0.0, -0.8), r, col)
    gcol('col_sirena', -0.2, 0.2, 0.0, 1.5, -0.2, 0.2, r, col)
    return [r]


# ============================================================ acqua-fiume
def acqua():
    r, col = fk.root('acqua-fiume', 0.0)
    P = fk.Part(5110)
    n, S = 20, 20.0
    rnd = random.Random(5110)
    vs, faces = [], []
    for i in range(n + 1):
        for j in range(n + 1):
            x = -S / 2 + S * i / n
            z = -S / 2 + S * j / n
            # onde piccole che si ripetono ai bordi (seno con un numero intero di onde sul lato)
            y = 0.04 * math.sin(2 * math.pi * 3 * x / S) * math.cos(2 * math.pi * 2 * z / S) + 0.02 * math.sin(2 * math.pi * 5 * (x + z) / S)
            vs.append((x, -z, y))
    for i in range(n):
        for j in range(n):
            a = i * (n + 1) + j
            faces.append((a + 1, a + n + 2, a + n + 1, a))
    P._add(vs, faces, WATER, None, 0.0, mottle=0.12)
    P.make('acqua', r, col)
    return [r]


ASSETS = {'passerella': passerella, 'argano': argano, 'ponte-levatoio': ponte, 'garitta-ponte': garitta,
          'torre-capitano': torre, 'magazzino-molo': magazzino, 'pontile': pontile, 'barca-remi': barca_remi,
          'barca-motore': barca_motore, 'lancia-guardia': lancia, 'sirena': sirena, 'acqua-fiume': acqua}


def run(base, only=None):
    return vk.run_assets(ASSETS, base, only)
