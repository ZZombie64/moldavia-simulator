# Le villette (docs/design.md, «Le villette»; docs/persone-nuove.md, «Le villette: modelli per i tre colpi»): la casetta
# e la roba di dentro. Coordinate del gioco: x avanti, y su, z; origine a terra al centro. Si lancia:
# casa.run(cartella blender/, [id...]).
#   casetta            10 (z) × 8 (x), un piano e la soffitta, la cantina sotto la cucina. Il pavimento di casa è a
#                      0,6 (lo zoccolo), il solaio della soffitta a 3,3, il colmo lungo z. Davanti (+x) la porta col
#                      portichetto e i tre gradini; dietro (-x) la finestrella della cantina a filo dell'erba
#                      (z da -2,65 a -1,9, alta 0,42) e la finestra della cucina. Dentro: il corridoio in mezzo (z da
#                      -0,7 a 0,7), soggiorno e cucina a -z, stanza della stufa e camera dei bambini a +z, la scala
#                      ripida della soffitta in fondo al corridoio. Nel pavimento della cucina il buco della botola.
#                      Colori: colore_muro (l'intonaco fuori) e colore_tetto. Punti: botola, finestrella (fuori),
#                      finestrella_dentro, telefono (nel corridoio), stufa, tv, lettino, soffitta, porta.
#   casa-soffitta, serra  la casa con la soffitta abitata e la serra dell'orto: vedi soffitta.py
#   botola             la botola della cantina, 0,8 × 0,8: il coperchio è il pezzo botola (perno sul lato -x).
#                      Origine al centro del buco, a filo del pavimento. Varianti chiusa, aperta.
#   finestrella-cantina la finestrella a filo dell'erba, 0,75 × 0,42, con la grata e il vetro sporco; il pezzo
#                      anta gira in su (perno in alto). Origine a terra al centro, davanti (+x) il fuori.
#                      Varianti chiusa, aperta.
#   stufa-mattoni      la stufa di mattoni imbiancata col piano di ghisa, lo sportello del fuoco e il cassetto della
#                      cenere (pezzo cassetto, si tira verso +x); il tubo va su fino al soffitto. Varianti chiusa,
#                      aperta (il cassetto fuori, la cenere coi soldi sotto).
#   televisore-villetta il televisore a tubo sul tavolino col centrino; varianti programma, fruscio, spento.
#   lettino            il lettino dei bambini con le sponde, il materasso, la coperta e l'orsetto. Punto bambino.
#   damigiana          la damigiana nella paglia intrecciata; varianti piena (vino rosso), vuota.
#   scaffale-cantina   lo scaffale di assi grezze della cantina: barattoli di conserve, salami appesi, le cipolle.
import math, random, builtins
from mathutils import Matrix, Vector
from arsenale import G, gempty, tagged
import vk
from vk import gcol, cols_box, wall, slab, tri
fk = builtins.fk

N = (0.62, 0.62, 0.62)
ND = (0.5, 0.5, 0.5)
NL = (0.72, 0.72, 0.72)
WHITE = (0.9, 0.88, 0.82)
WHITE_D = (0.78, 0.76, 0.7)
WOOD = (0.48, 0.3, 0.16)
WOOD_D = (0.34, 0.2, 0.1)
WOOD_L = (0.62, 0.45, 0.28)
BLUE = (0.22, 0.42, 0.62)
BLUE_D = (0.16, 0.3, 0.46)
STONE = (0.5, 0.48, 0.44)
STONE_D = (0.38, 0.36, 0.33)
BRICK = (0.62, 0.3, 0.2)
CONC = (0.58, 0.56, 0.51)
GLASS = (0.45, 0.55, 0.6)
METAL = (0.45, 0.46, 0.48)
IRON = (0.15, 0.15, 0.16)
RUST = (0.45, 0.25, 0.12)
DIRT = (0.36, 0.28, 0.2)
WHITE_IN = (0.86, 0.84, 0.76)  # la calce dentro

DX, DZ, T = 4.0, 5.0, 0.3
FL = 0.6  # il pavimento di casa
CEIL = 3.3  # il solaio della soffitta (sopra)
KNEE = 0.7  # il muretto della soffitta, dove comincia il tetto
PITCH = math.radians(38)
OVER = 0.5  # sporgenza del tetto
CANT = -2.0  # il pavimento della cantina
# la cantina, dentro i muri: sotto la cucina
CX0, CX1, CZ0, CZ1 = -DX + T, -0.3, -DZ + T, -0.8
BOT = (-2.2, -1.4, -2.6, -1.8)  # il buco della botola (x0, x1, z0, z1)
WIN_C = (-2.65, -1.9, 0.0, 0.42)  # la finestrella della cantina (z0, z1, y0, y1), nel muro dietro
# la casa con la soffitta abitata (soffitta.py): muretto, tetto, scala (x del piede e della cima, z) e abbaino
ALTA_KNEE, ALTA_PITCH = 1.2, math.radians(40)
SCALA = (-2.9, 0.3, 3.7, DZ - T)
ABB = (1.3, 2.7, 1.5)  # l'abbaino dietro: z0, z1 e quanto sale sopra il muretto
STAIR = (-3.7, -1.5)  # la scala della soffitta, da x -1,5 (giù) a -3,7 (su), nel corridoio


def window(g, V, axis, plane, a0, a1, y0, y1, out, shutters=True, rnd=None):
    """finestra nel muro (axis 'x': muro lungo z, faccia fuori su x = plane, fuori verso out = ±1)"""
    def bx(t0, t1, b0, b1, c0, c1, color, gg=g):
        if axis == 'x':
            gg.box(t0, t1, c0, c1, b0, b1, color)
        else:
            gg.box(b0, b1, c0, c1, t0, t1, color)
    s = out
    inner = plane - s * T
    lo, hi = sorted((plane - s * 0.12, plane - s * 0.06))
    # il telaio bianco e la croce
    for b0, b1, c0, c1 in ((a0, a0 + 0.06, y0, y1), (a1 - 0.06, a1, y0, y1), (a0, a1, y0, y0 + 0.06), (a0, a1, y1 - 0.06, y1),
                           ((a0 + a1) / 2 - 0.03, (a0 + a1) / 2 + 0.03, y0, y1), (a0, a1, y1 - 0.4, y1 - 0.35)):
        bx(lo, hi, b0, b1, c0, c1, WHITE)
    gl0, gl1 = sorted((plane - s * 0.1, plane - s * 0.09))
    bx(gl0, gl1, a0 + 0.05, a1 - 0.05, y0 + 0.05, y1 - 0.05, GLASS, V if isinstance(V, G) else G(V))
    # il davanzale di lamiera e la cornice traforata sopra (azzurra)
    d0, d1 = sorted((plane - s * 0.02, plane + s * 0.08))
    bx(d0, d1, a0 - 0.05, a1 + 0.05, y0 - 0.05, y0, (0.55, 0.56, 0.55))
    t0, t1 = sorted((plane, plane + s * 0.04))
    bx(t0, t1, a0 - 0.12, a1 + 0.12, y1, y1 + 0.12, BLUE)
    n = int((a1 - a0 + 0.24) / 0.12)
    for i in range(n):
        a = a0 - 0.12 + (i + 0.5) * (a1 - a0 + 0.24) / n
        bx(t0, t1, a - 0.03, a + 0.03, y1 + 0.12, y1 + 0.2, BLUE)  # i denti
    # le imposte aperte ai lati, azzurre con le assi
    if shutters:
        w = (a1 - a0) / 2
        for side in (-1, 1):
            b0, b1 = (a0 - w - 0.02, a0 - 0.02) if side < 0 else (a1 + 0.02, a1 + w + 0.02)
            sh0, sh1 = sorted((plane + s * 0.01, plane + s * 0.04))
            bx(sh0, sh1, b0, b1, y0, y1, BLUE)
            for k in range(3):
                yy = y0 + 0.1 + k * (y1 - y0 - 0.2) / 2
                bx(sh0, sh1 + s * 0.005 if s > 0 else sh1, b0 + 0.03, b1 - 0.03, yy, yy + 0.04, BLUE_D)
    # la tendina dentro, bianca a mezza altezza
    c0, c1 = sorted((plane - s * 0.2, plane - s * 0.19))
    bx(c0, c1, a0 + 0.06, a1 - 0.06, y0 + 0.06, y0 + (y1 - y0) * 0.6, (0.92, 0.9, 0.84))


def casetta(nome='casetta', alta=False):
    """la casetta; con alta è la casa con la soffitta abitata (soffitta.py): stessi muri di sotto e stessa cantina, il
    muretto e il tetto più alti, la scala vera nella stanza dietro a +z"""
    knee, pitch = (ALTA_KNEE, ALTA_PITCH) if alta else (KNEE, PITCH)
    r, col = fk.root(nome)
    P = fk.Part(1001)  # dentro e cose fisse
    g = G(P)
    M = fk.Part(1002)  # l'intonaco fuori, colore_muro
    gm = G(M)
    R = fk.Part(1003)  # il tetto, colore_tetto
    gr = G(R)
    V = fk.Part(1004)  # i vetri
    gv = G(V)
    rnd = random.Random(1001)
    ttop = CEIL + knee
    # ---------------- muri fuori (intonaco) con lo zoccolo scuro sotto
    front_holes = [(-0.45, 0.45, FL, FL + 2.1), (-3.3, -2.1, FL + 0.9, FL + 2.1), (2.1, 3.3, FL + 0.9, FL + 2.1)]
    back_holes = [(-3.3, -2.3, FL + 1.0, FL + 2.0), (2.1, 3.3, FL + 0.9, FL + 2.1), (WIN_C[0], WIN_C[1], WIN_C[2], WIN_C[3])]
    side_n_holes = [(1.4, 2.6, FL + 0.9, FL + 2.1)]  # z = -5 (soggiorno)
    side_p_holes = [(1.4, 2.6, FL + 0.9, FL + 2.1), (-2.6, -1.4, FL + 0.9, FL + 2.1)]  # z = +5
    if alta:  # lungo quel muro sale la scala; dietro, il buco basso della finestra dell'abbaino
        side_p_holes.pop()
        back_holes.append((ABB[0] + 0.25, ABB[1] - 0.25, CEIL + 0.9, ttop))
    wall(gm, 'x', DX - T, DX, -DZ, DZ, 0.0, ttop, front_holes, N, r=r, col=col, name='muro_davanti')
    wall(gm, 'x', -DX, -DX + T, -DZ, DZ, 0.0, ttop, back_holes, N, r=r, col=col, name='muro_dietro')
    wall(gm, 'z', -DZ, -DZ + T, -DX + T, DX - T, 0.0, CEIL, side_n_holes, N, r=r, col=col, name='muro_s')
    wall(gm, 'z', DZ - T, DZ, -DX + T, DX - T, 0.0, CEIL, side_p_holes, N, r=r, col=col, name='muro_d')
    # lo zoccolo, più scuro, e la terra schizzata sopra
    for x0, x1, z0, z1 in ((DX, DX + 0.02, -DZ, DZ), (-DX - 0.02, -DX, -DZ, DZ), (-DX, DX, -DZ - 0.02, -DZ), (-DX, DX, DZ, DZ + 0.02)):
        holes = [h for h in back_holes if h[3] <= FL] if x1 <= -DX else []
        if x0 >= DX or x1 <= -DX:
            for a, b, s0, s1 in vk.split_wall(z0, z1, 0.0, FL, holes):
                g.box(x0, x1, s0, s1, a, b, STONE)
        else:
            g.box(x0, x1, 0.0, FL, z0, z1, STONE)
    # i timpani (z = ±5): triangoli sopra il muretto, con la finestrella della soffitta a +z
    ridge = ttop + (DX + 0.0) * math.tan(pitch)
    for zs in (-DZ, DZ):
        zz0, zz1 = (zs, zs + T) if zs < 0 else (zs - T, zs)
        # il muretto del timpano fino a ttop, poi i triangoli a strati
        holes = [(-0.4, 0.4, ttop + 0.6, ttop + 1.3)] if zs > 0 else []
        if alta:
            holes = [(-0.4, 0.4, ttop + 0.1, ttop + 0.9)] + ([(1.9, 2.7, ttop + 0.1, ttop + 0.7)] if zs > 0 else [])
        wall(gm, 'z', zz0, zz1, -DX + T, DX - T, CEIL, ttop, [], N, r=r, col=col, name=f'timpano{"d" if zs > 0 else "s"}_')
        if alta:
            calce = G(P)
            calce.kw = dict(dirt=False, mottle=0.0)
            zi = zz1 if zs < 0 else zz0 - 0.01
            calce.box(-DX + T, DX - T, CEIL, ttop, zi, zi + 0.01, WHITE_IN)
        steps = 10
        for k in range(steps):
            y0 = ttop + (ridge - ttop) * k / steps
            y1 = ttop + (ridge - ttop) * (k + 1) / steps
            half = (ridge - y1) / math.tan(pitch) + 0.02
            segs = vk.split_wall(-half, half, y0, y1, holes)
            for a, b, s0, s1 in segs:
                gm.box(a, b, s0, s1, zz0, zz1, N)
                if alta:  # dentro si abita: la calce
                    zi = zz1 if zs < 0 else zz0 - 0.01
                    calce.box(a, b, s0, s1, zi, zi + 0.01, WHITE_IN)
                    gcol(f'col_punta{"d" if zs > 0 else "s"}{k}_{round(a * 100)}_{round(s0 * 100)}', a, b, s0, s1, zz0, zz1, r, col)
        if alta:
            for h in holes:
                window(g, V, 'z', zs, *h, 1 if zs > 0 else -1, shutters=False)
        elif zs > 0:
            window(g, V, 'z', zs, -0.4, 0.4, ttop + 0.6, ttop + 1.3, 1, shutters=False)
    # ---------------- finestre e porta
    for a0, a1 in ((-3.3, -2.1), (2.1, 3.3)):
        window(g, V, 'x', DX, a0, a1, FL + 0.9, FL + 2.1, 1)
    window(g, V, 'x', -DX, -3.3, -2.3, FL + 1.0, FL + 2.0, -1)
    window(g, V, 'x', -DX, 2.1, 3.3, FL + 0.9, FL + 2.1, -1)
    window(g, V, 'z', -DZ, 1.4, 2.6, FL + 0.9, FL + 2.1, -1)
    window(g, V, 'z', DZ, 1.4, 2.6, FL + 0.9, FL + 2.1, 1)
    if not alta:
        window(g, V, 'z', DZ, -2.6, -1.4, FL + 0.9, FL + 2.1, 1)
    # la finestrella della cantina: solo la cornice nel muro (il resto è l'asset finestrella-cantina)
    z0, z1, y0, y1 = WIN_C
    g.box(-DX - 0.03, -DX + T, y1, y1 + 0.06, z0 - 0.06, z1 + 0.06, CONC)
    for zz in (z0 - 0.06, z1):
        g.box(-DX - 0.03, -DX + T, y0, y1, zz, zz + 0.06, CONC)
    gempty('punto_finestrella', (-DX - 0.05, 0.0, (z0 + z1) / 2), r, col)
    gempty('punto_finestrella_dentro', (-DX + T, (y0 + y1) / 2, (z0 + z1) / 2), r, col)
    # la porta di casa: assi verdi col vetrino, perno sul cardine a -z (pezzo porta)
    D = fk.Part(1005)
    gd = G(D)
    xd = DX - 0.1
    gd.box(xd - 0.05, xd, FL, FL + 2.08, -0.44, 0.44, (0.3, 0.42, 0.3))
    for k in range(4):
        gd.box(xd, xd + 0.01, FL + 0.05, FL + 1.25, -0.42 + k * 0.21, -0.4 + k * 0.21, (0.24, 0.34, 0.24))
    gd.box(xd, xd + 0.006, FL + 1.4, FL + 1.9, -0.3, 0.3, (0.15, 0.2, 0.2))
    gd.box(xd, xd + 0.05, FL + 1.0, FL + 1.04, 0.28, 0.38, METAL)
    gd.box(xd - 0.09, xd - 0.05, FL + 1.0, FL + 1.04, 0.28, 0.38, METAL)
    gd.box(xd - 0.09, xd - 0.05, FL + 1.3, FL + 1.36, 0.1, 0.3, IRON)  # il chiavistello, dentro
    tagged(D, 'porta', (xd - 0.025, 0, -0.44), r, col)
    gempty('punto_porta', (DX, FL, 0.0), r, col)
    for zz in (-0.5, 0.45):
        g.box(DX - T, DX + 0.03, FL, FL + 2.15, zz, zz + 0.05, WHITE)
    g.box(DX - T, DX + 0.03, FL + 2.1, FL + 2.18, -0.5, 0.5, WHITE)
    # il portichetto: la pedana, tre gradini, la tettoia su due pali, la panca
    g.box(DX, DX + 1.2, 0.0, FL, -1.1, 1.1, CONC)
    g.box(DX + 1.2, DX + 1.5, 0.0, 0.4, -0.8, 0.8, CONC)
    g.box(DX + 1.5, DX + 1.8, 0.0, 0.2, -0.8, 0.8, CONC)
    gcol('col_portico', DX, DX + 1.2, 0.0, FL, -1.1, 1.1, r, col)
    gcol('col_gradino1', DX + 1.2, DX + 1.5, 0.0, 0.4, -0.8, 0.8, r, col)
    gcol('col_gradino2', DX + 1.5, DX + 1.8, 0.0, 0.2, -0.8, 0.8, r, col)
    for zz in (-1.0, 1.0):
        g.tube((DX + 1.1, FL, zz), (DX + 1.1, FL + 2.4, zz), 0.05, WOOD, seg=6)
    slab(R, [(DX + 1.35, FL + 2.35, -1.3), (DX + 1.35, FL + 2.35, 1.3), (DX, FL + 2.65, 1.3), (DX, FL + 2.65, -1.3)], 0.05, ND)
    for k in range(9):  # le onde della lamiera della tettoia
        zz = -1.25 + k * 0.31
        g.tube((DX + 1.35, FL + 2.37, zz), (DX, FL + 2.67, zz), 0.012, (0.5, 0.3, 0.2), seg=4)
    g.box(DX + 0.1, DX + 0.45, FL, FL + 0.45, 0.6, 1.05, WOOD)  # la panca, con un secchio
    g.tube((DX + 0.85, FL, -0.8), (DX + 0.85, FL + 0.28, -0.8), 0.13, (0.6, 0.62, 0.62), r1=0.15, seg=10)

    # ---------------- dentro: pavimento con la botola, tramezzi, soffitto, la scala della soffitta
    IW = (0.86, 0.84, 0.76)  # la calce dentro
    floor_holes = [(BOT[0], BOT[1], BOT[2], BOT[3])]
    vk.floor_with_holes(g, -DX + T, DX - T, -DZ + T, DZ - T, FL - 0.15, FL, floor_holes, (0.5, 0.33, 0.2), r=r, col=col,
                        name='pavimento')
    for i in range(14):  # le assi del pavimento
        xx = -DX + T + i * (2 * DX - 2 * T) / 14
        g.box(xx, xx + 0.008, FL, FL + 0.003, -DZ + T, BOT[2] - 0.01, (0.4, 0.26, 0.15))
        g.box(xx, xx + 0.008, FL, FL + 0.003, BOT[3] + 0.01, DZ - T, (0.4, 0.26, 0.15))
    # i muri dentro, imbiancati (dalla parte di dentro dei muri fuori)
    for x0, x1, z0, z1 in ((DX - T - 0.01, DX - T, -DZ + T, DZ - T), (-DX + T, -DX + T + 0.01, -DZ + T, DZ - T)):
        holes = front_holes if x0 > 0 else back_holes
        for a, b, s0, s1 in vk.split_wall(z0, z1, FL, CEIL - 0.15, holes):
            g.box(x0, x1, s0, s1, a, b, IW)
    for zs in (-DZ + T, DZ - T - 0.01):
        holes = side_n_holes if zs < 0 else side_p_holes
        for a, b, s0, s1 in vk.split_wall(-DX + T, DX - T, FL, CEIL - 0.15, holes):
            g.box(a, b, s0, s1, zs, zs + 0.01, IW)
    PT = 0.06  # mezzo tramezzo
    doors_corr = [(1.4, 2.3, FL, FL + 2.0), (-1.0, -0.1, FL, FL + 2.0)]
    for zc in (-0.7, 0.7):
        wall(g, 'z', zc - PT, zc + PT, -DX + T, DX - T, FL, CEIL - 0.15, doors_corr, IW, r=r, col=col,
             name=f'tramezzo{"s" if zc < 0 else "d"}_')
    for zr in ((-DZ + T, -0.7 - PT), (0.7 + PT, DZ - T)):
        wall(g, 'x', 0.5 - PT, 0.5 + PT, zr[0], zr[1], FL, CEIL - 0.15, [], IW, r=r, col=col,
             name=f'tramezzox{"s" if zr[0] < 0 else "d"}_')
    # gli stipiti delle porte dentro, marroni
    for zc in (-0.7, 0.7):
        for a0, a1, _, _ in doors_corr:
            for aa in (a0 - 0.04, a1):
                g.box(aa, aa + 0.04, FL, FL + 2.04, zc - PT - 0.01, zc + PT + 0.01, WOOD_D)
            g.box(a0 - 0.04, a1 + 0.04, FL + 2.0, FL + 2.06, zc - PT - 0.01, zc + PT + 0.01, WOOD_D)
    # il soffitto (il solaio della soffitta), col buco della scala
    att_hole = [SCALA if alta else (STAIR[0], STAIR[1] - 0.2, -0.6, 0.6)]
    vk.floor_with_holes(g, -DX + T, DX - T, -DZ + T, DZ - T, CEIL - 0.15, CEIL, att_hole, (0.55, 0.4, 0.25), r=r, col=col,
                        name='soffitta')
    vk.floor_with_holes(g, -DX + T, DX - T, -DZ + T, DZ - T, CEIL - 0.16, CEIL - 0.15, att_hole, IW)
    for i in range(5):  # le travi a vista, di sotto
        xx = -DX + T + 0.4 + i * 1.7
        zt = SCALA[2] if alta and SCALA[0] < xx < SCALA[1] else DZ - T  # non davanti al buco della scala
        g.box(xx - 0.06, xx + 0.06, CEIL - 0.3, CEIL - 0.15, -DZ + T, zt, WOOD_D)
    if alta:
        soffitta.di_sopra(g, gm, r, col, ttop, ridge, pitch)
    else:
        # la scala ripida di legno, dal corridoio alla soffitta (sale verso -x)
        xs0, xs1 = STAIR[1], STAIR[0]
        nst = 13
        for k in range(nst):
            x = xs0 + (xs1 - xs0) * (k + 0.5) / nst
            y = FL + (CEIL - FL) * (k + 1) / nst
            g.box(x - 0.1, x + 0.1, y - 0.04, y, -0.45, 0.45, WOOD_L)
        for zz in (-0.5, 0.5):
            g.sub(Matrix.Translation(((xs0 + xs1) / 2, (FL + CEIL) / 2, zz)) @ Matrix.Rotation(-math.atan2(CEIL - FL, xs0 - xs1), 4, 'Z')).box(
                -1.75, 1.75, -0.12, 0.05, -0.03, 0.03, WOOD)
        L = math.hypot(xs0 - xs1, CEIL - FL)
        cols_box('col_scala', ((xs0 + xs1) / 2 - 0.05, (FL + CEIL) / 2 - 0.05, 0.0), (L, 0.1, 0.9), r, col,
                 rz=-math.atan2(CEIL - FL, xs0 - xs1))
        gempty('punto_soffitta', ((xs0 + xs1) / 2, CEIL, 0.0), r, col)
    # la soffitta: le assi del pavimento, il fieno e le cianfrusaglie le mette il gioco; qui la finestrella e le
    # travi del tetto viste da dentro
    for i in range(6):
        zz = -DZ + 0.5 + i * (2 * DZ - 1) / 5
        for s in (-1, 1):
            g.sub(Matrix.Translation((s * DX / 2, (ttop + ridge) / 2 - 0.12, zz)) @ Matrix.Rotation(-s * pitch, 4, 'Z')).box(
                -DX / math.cos(pitch) / 2, DX / math.cos(pitch) / 2, -0.07, 0.07, -0.05, 0.05, WOOD_D)
    # ---------------- la cantina: muri di pietra, pavimento di terra battuta, la scala a pioli sotto la botola,
    # le cassette per scendere dalla finestrella
    wall(g, 'x', -DX, CX0, CZ0 - T, CZ1 + T, CANT, 0.0, [], STONE, rnd=rnd, mottle=0.05)  # dietro, sotto terra
    g.box(CX0 - 0.01, CX0, CANT, FL - 0.15, CZ0, CZ1, STONE_D)
    for a, b, s0, s1 in vk.split_wall(CZ0, CZ1, CANT, FL - 0.15, [(WIN_C[0], WIN_C[1], WIN_C[2], WIN_C[3])]):
        if s1 > 0.0:
            g.box(CX0, CX0 + 0.01, s0, s1, a, b, STONE_D)
    gcol('col_cantina_dietro', -DX, CX0, CANT, 0.0, CZ0, CZ1, r, col)
    wall(g, 'x', CX1, CX1 + T, CZ0 - T, CZ1 + T, CANT, FL - 0.15, [], STONE, r=r, col=col, name='cantina_davanti')
    wall(g, 'z', CZ0 - T, CZ0, CX0, CX1, CANT, FL - 0.15, [], STONE, r=r, col=col, name='cantina_s')
    wall(g, 'z', CZ1, CZ1 + T, CX0, CX1, CANT, FL - 0.15, [], STONE, r=r, col=col, name='cantina_d')
    g.box(CX0, CX1, CANT - 0.15, CANT, CZ0, CZ1, DIRT)
    gcol('col_cantina_terra', CX0, CX1, CANT - 0.15, CANT, CZ0, CZ1, r, col)
    for i in range(8):  # pietre nei muri, più scure
        zz = rnd.uniform(CZ0 + 0.2, CZ1 - 0.2)
        yy = rnd.uniform(CANT + 0.2, -0.3)
        g.box(CX1 - 0.005, CX1, yy, yy + 0.15, zz, zz + 0.25, STONE_D)
    # la scala a pioli appoggiata sotto la botola
    lx = (BOT[0] + BOT[1]) / 2 + 0.25
    for zz in (BOT[2] + 0.15, BOT[3] - 0.15):
        g.tube((lx + 0.35, CANT, zz), (lx - 0.05, FL - 0.05, zz), 0.03, WOOD, seg=5)
    for k in range(8):
        t = (k + 0.5) / 8
        x = lx + 0.35 - 0.4 * t
        y = CANT + (FL - 0.05 - CANT) * t
        g.tube((x, y, BOT[2] + 0.15), (x, y, BOT[3] - 0.15), 0.018, WOOD_L, seg=4)
    cols_box('col_scala_cantina', (lx + 0.15, (CANT + FL) / 2, (BOT[2] + BOT[3]) / 2), (0.15, FL - CANT + 0.1, 0.6), r, col,
             rz=math.atan2(0.4, FL - CANT))
    gempty('punto_botola', ((BOT[0] + BOT[1]) / 2, FL, (BOT[2] + BOT[3]) / 2), r, col)
    # sotto la finestrella: le cassette impilate a gradoni, per scendere e risalire
    zc = (WIN_C[0] + WIN_C[1]) / 2
    for k, (x0, x1, y1) in enumerate(((CX0, CX0 + 0.5, -0.4), (CX0 + 0.5, CX0 + 0.95, -1.0), (CX0 + 0.95, CX0 + 1.4, -1.55))):
        g.box(x0, x1, CANT, y1, zc - 0.35, zc + 0.35, WOOD_L if k % 2 else WOOD)
        for yy in range(int((y1 - CANT) / 0.3)):
            g.box(x1, x1 + 0.005, CANT + yy * 0.3 + 0.1, CANT + yy * 0.3 + 0.14, zc - 0.33, zc + 0.33, WOOD_D)
        gcol(f'col_cassette{k + 1}', x0, x1, CANT, y1, zc - 0.35, zc + 0.35, r, col)
    # la lampadina nuda della cantina
    g.tube((-2.0, FL - 0.15, -3.5), (-2.0, FL - 0.45, -3.5), 0.005, IRON, seg=3)
    Lc = fk.Part(1006)
    G(Lc).blob(-2.0, FL - 0.5, -3.5, 0.04, 0.05, 0.04, (1.0, 0.82, 0.5), seg=8, rings=5)
    Lc.make('luce_cantina', r, col)
    # ---------------- il tetto: due falde di tegole (colore_tetto), le travi di gronda traforate, il comignolo
    xe = DX + OVER
    ye = ttop - OVER * math.tan(pitch)
    for s in (-1, 1):
        if alta:
            soffitta.falda(R, gr, r, col, s, ttop, ridge, pitch)
        else:
            q = [(s * xe, ye, -DZ - OVER), (s * xe, ye, DZ + OVER), (0, ridge, DZ + OVER), (0, ridge, -DZ - OVER)]
            slab(R, q, 0.12, N)
            # le file di tegole: strisce un po' più chiare e più scure
            for k in range(9):
                t = (k + 0.5) / 9
                x = s * xe * (1 - t)
                y = ye + (ridge - ye) * t
                gr.sub(Matrix.Translation((x, y + 0.02, 0)) @ Matrix.Rotation(-s * pitch, 4, 'Z')).box(
                    -0.1, 0.1, -0.02, 0.025, -DZ - OVER, DZ + OVER, ND if k % 2 else NL)
        # la trave di gronda traforata, azzurra
        g.box(s * xe - 0.03, s * xe + 0.03, ye - 0.22, ye, -DZ - OVER, DZ + OVER, BLUE)
        for k in range(40):
            zz = -DZ - OVER + (k + 0.5) * (2 * DZ + 2 * OVER) / 40
            g.box(s * xe - 0.035, s * xe + 0.035, ye - 0.3, ye - 0.2, zz - 0.04, zz + 0.04, BLUE_D)
        if not alta:
            cols_box(f'col_tetto{"d" if s > 0 else "s"}', (s * xe / 2, (ye + ridge) / 2 - 0.06, 0.0),
                     (math.hypot(xe, ridge - ye), 0.12, 2 * DZ + 2 * OVER), r, col, rz=-s * pitch)
    gr.box(-0.12, 0.12, ridge - 0.05, ridge + 0.1, -DZ - OVER, DZ + OVER, ND)  # il colmo
    # le tavole dei timpani, azzurre, sotto il bordo del tetto
    for zs in (-DZ - OVER + 0.02, DZ + OVER - 0.02):
        for s in (-1, 1):
            g.sub(Matrix.Translation((s * xe / 2, (ye + ridge) / 2 - 0.15, zs)) @ Matrix.Rotation(-s * pitch, 4, 'Z')).box(
                -math.hypot(xe, ridge - ye) / 2, math.hypot(xe, ridge - ye) / 2, -0.12, 0.0, -0.025, 0.025, BLUE)
    cxh, czh = 1.3, 2.2  # il comignolo della stufa
    yb = ridge - cxh * math.tan(pitch)
    g.box(cxh - 0.25, cxh + 0.25, yb - 0.3, ridge + 0.6, czh - 0.25, czh + 0.25, BRICK)
    g.box(cxh - 0.3, cxh + 0.3, ridge + 0.6, ridge + 0.68, czh - 0.3, czh + 0.3, CONC)
    g.tube((-1.5, ridge - 1.5 * math.tan(pitch), -2.0), (-1.5, ridge + 1.8, -2.0), 0.02, METAL, seg=4)  # l'antenna
    for k in range(4):
        y = ridge + 1.0 + k * 0.2
        g.tube((-1.5, y, -2.4 + k * 0.08), (-1.5, y, -1.6 - k * 0.08), 0.008, METAL, seg=3)
    # i punti dove vanno le cose della casa
    gempty('punto_telefono', (2.6, FL, 0.62), r, col)
    gempty('punto_stufa', (0.7, FL, 2.4), r, col)
    gempty('punto_tv', (0.7, FL, -2.6), r, col)
    if not alta:
        gempty('punto_lettino', (-2.2, FL, 4.25), r, col)
    M.make('colore_muro', r, col)
    R.make('colore_tetto', r, col)
    V.make('vetro_finestre', r, col)
    P.make('casa', r, col)
    return [r]


# ============================================================ botola
def botola():
    out = []
    for i, v in enumerate(('chiusa', 'aperta')):
        r, col = fk.root('botola-' + v, i * 1.4)
        P = fk.Part(1010)
        g = G(P)
        w = 0.4
        for x0, x1, z0, z1 in ((-w - 0.05, -w, -w - 0.05, w + 0.05), (w, w + 0.05, -w - 0.05, w + 0.05),
                               (-w, w, -w - 0.05, -w), (-w, w, w, w + 0.05)):
            g.box(x0, x1, -0.01, 0.005, z0, z1, WOOD_D)  # il telaio a filo del pavimento
        P.make('telaio', r, col)
        C = fk.Part(1011)
        gc = G(C)
        for k in range(5):
            z0 = -w + k * 2 * w / 5
            gc.box(-w + 0.01, w - 0.01, -0.04, 0.0, z0 + 0.005, z0 + 2 * w / 5 - 0.005, WOOD_L if k % 2 else (0.58, 0.42, 0.26))
        for xx in (-w + 0.12, w - 0.12):
            gc.box(xx - 0.04, xx + 0.04, -0.07, -0.04, -w + 0.03, w - 0.03, WOOD)  # i traversi sotto
        gc.tube((w - 0.12, 0.005, -0.08), (w - 0.12, 0.005, 0.08), 0.012, IRON, seg=5)  # l'anello per tirarla su
        gc.box(w - 0.14, w - 0.1, 0.0, 0.006, -0.1, -0.08, IRON)
        gc.box(w - 0.14, w - 0.1, 0.0, 0.006, 0.08, 0.1, IRON)
        ob = tagged(C, 'botola', (-w, 0.0, 0.0), r, col)
        if v == 'aperta':
            # alzata sul perno (lato -x): +100° attorno a z del gioco, -100° su y di Blender
            ob.parent.rotation_euler = (0, -math.radians(100), 0)
        out.append(r)
    return out


# ============================================================ finestrella-cantina
def finestrella():
    for i, v in enumerate(('chiusa', 'aperta')):
        r, col = fk.root('finestrella-cantina-' + v, i * 1.4)
        P = fk.Part(1020)
        g = G(P)
        W, H = 0.375, 0.42
        # la bocca di lupo: il pozzetto di cemento davanti, a filo dell'erba, con le foglie secche dentro
        g.box(0.0, 0.45, -0.25, -0.2, -W - 0.1, W + 0.1, CONC)
        for zz in (-W - 0.1, W + 0.05):
            g.box(0.0, 0.45, -0.25, 0.04, zz, zz + 0.05, CONC)
        g.box(0.4, 0.45, -0.25, 0.04, -W - 0.1, W + 0.1, CONC)
        rnd = random.Random(1020)
        for k in range(12):
            g.cbox(rnd.uniform(0.05, 0.4), -0.18, rnd.uniform(-W, W), 0.06, 0.01, 0.04,
                   rnd.choice([(0.55, 0.35, 0.15), (0.45, 0.3, 0.12), (0.6, 0.5, 0.2)]), rot=(0, rnd.uniform(0, 3), 0))
        P.make('pozzetto', r, col)
        # l'anta: telaio di ferro con la grata e il vetro sporco, perno in alto (si apre in su, verso dentro)
        A = fk.Part(1021)
        ga = G(A)
        for b0, b1, c0, c1 in ((-W, -W + 0.04, 0.0, H), (W - 0.04, W, 0.0, H), (-W, W, 0.0, 0.04), (-W, W, H - 0.04, H)):
            ga.box(-0.03, 0.0, c0, c1, b0, b1, RUST)
        for k in range(5):
            zz = -W + 0.1 + k * (2 * W - 0.2) / 4
            ga.tube((0.005, 0.02, zz), (0.005, H - 0.02, zz), 0.008, IRON, seg=4)
        ob = tagged(A, 'anta', (-0.015, H, 0.0), r, col)
        VV = fk.Part(1022)
        G(VV).box(-0.02, -0.015, 0.04, H - 0.04, -W + 0.04, W - 0.04, (0.32, 0.36, 0.32))
        vo = VV.make('vetro_finestrella', r, col)
        import bpy
        vo.parent = ob.parent
        vo.matrix_parent_inverse = ob.parent.matrix_world.inverted()
        if v == 'aperta':
            # girata in su, verso dentro (-x), attorno al perno in alto: -80° attorno a z del gioco (+80° su y di Blender)
            ob.parent.rotation_euler = (0, math.radians(80), 0)
        gempty('punto_passaggio', (0.0, H / 2, 0.0), r, col)
        if v == 'chiusa':
            vk.gcol('col_anta', -0.04, 0.0, 0.0, H, -W, W, r, col)
    return []


# ============================================================ stufa-mattoni
def stufa():
    for i, v in enumerate(('chiusa', 'aperta')):
        r, col = fk.root('stufa-mattoni-' + v, i * 1.8)
        P = fk.Part(1030)
        g = G(P)
        rnd = random.Random(1030)
        W2, D2, H = 0.55, 0.4, 1.15  # mezza larghezza (z), mezza profondità (x), altezza del corpo
        g.box(-D2, D2, 0.0, H, -W2, W2, WHITE)
        # i mattoni che si vedono dove la calce è caduta
        for k in range(10):
            yy = rnd.uniform(0.1, H - 0.2)
            zz = rnd.uniform(-W2 + 0.1, W2 - 0.25)
            g.box(D2, D2 + 0.004, yy, yy + 0.07, zz, zz + 0.22, BRICK)
        g.box(-D2 - 0.03, D2 + 0.03, H, H + 0.04, -W2 - 0.03, W2 + 0.03, IRON)  # il piano di ghisa
        for zz in (-0.25, 0.2):  # i cerchi del piano
            g.tube((0.05, H + 0.04, zz), (0.05, H + 0.045, zz), 0.13, (0.22, 0.22, 0.23), seg=12)
        g.tube((0.05, H + 0.045, -0.25), (0.05, H + 0.22, -0.25), 0.12, (0.5, 0.5, 0.52), r1=0.1, seg=12)  # la pentola
        # lo sportello del fuoco, di ghisa, con la fessura rossa
        g.box(D2, D2 + 0.02, 0.45, 0.8, -0.2, 0.2, IRON)
        Lf = fk.Part(1031)
        G(Lf).box(D2 + 0.02, D2 + 0.025, 0.5, 0.54, -0.15, 0.15, (1.0, 0.45, 0.15))
        Lf.make('luce_fuoco', r, col)
        g.box(D2 + 0.02, D2 + 0.06, 0.62, 0.66, 0.12, 0.18, METAL)
        # il tubo che va al muro e su, e la mensolina coi panni ad asciugare
        g.box(-D2, -D2 + 0.4, H + 0.04, 2.6, -0.15, 0.15, WHITE)  # il canale di mattoni verso il soffitto
        g.tube((0.3, H + 0.6, -W2 - 0.05), (0.3, H + 0.6, W2 + 0.05), 0.008, IRON, seg=3)
        for zz, c in ((-0.3, (0.9, 0.88, 0.8)), (0.1, (0.6, 0.2, 0.18))):
            g.box(0.29, 0.31, H + 0.3, H + 0.6, zz - 0.12, zz + 0.12, c)
        g.box(D2, D2 + 0.05, 0.0, 0.05, -W2, W2, (0.4, 0.38, 0.36))  # la lamiera davanti per la brace
        # il cassetto della cenere (pezzo cassetto: si tira verso +x)
        C = fk.Part(1032)
        gc = G(C)
        out_x = 0.25 if v == 'aperta' else 0.0
        gc.box(D2 - 0.3 + out_x, D2 + 0.02 + out_x, 0.1, 0.3, -0.18, 0.18, (0.25, 0.25, 0.26))
        gc.box(D2 + 0.02 + out_x, D2 + 0.06 + out_x, 0.18, 0.22, -0.06, 0.06, METAL)
        gc.box(D2 - 0.28 + out_x, D2 + out_x, 0.28, 0.3, -0.16, 0.16, (0.55, 0.54, 0.52))  # la cenere
        if v == 'aperta':
            gc.box(D2 - 0.15 + out_x, D2 - 0.05 + out_x, 0.3, 0.31, -0.1, 0.02, (0.45, 0.6, 0.45))  # i soldi nella cenere
        tagged(C, 'cassetto', (D2, 0.2, 0.0), r, col)
        gempty('punto_cassetto', (D2 + 0.1, 0.2, 0.0), r, col)
        P.make('stufa', r, col)
        gcol('col_stufa', -D2, D2 + 0.03, 0.0, H + 0.04, -W2, W2, r, col)
        gcol('col_canale', -D2, -D2 + 0.4, H, 2.6, -0.15, 0.15, r, col)
    return []


# ============================================================ televisore-villetta
def televisore():
    for i, v in enumerate(('programma', 'fruscio', 'spento')):
        r, col = fk.root('televisore-villetta-' + v, i * 1.2)
        P = fk.Part(1040)
        g = G(P)
        rnd = random.Random(1040 + i)
        # il tavolino con le gambe a matita e il centrino
        g.box(-0.25, 0.25, 0.55, 0.6, -0.35, 0.35, WOOD)
        for x in (-0.2, 0.2):
            for z in (-0.3, 0.3):
                g.tube((x, 0.0, z * 1.1), (x * 0.9, 0.55, z), 0.018, WOOD_D, seg=5)
        g.box(-0.2, 0.2, 0.6, 0.605, -0.28, 0.28, (0.95, 0.94, 0.9))
        # il televisore a tubo, legno finto e la plastica, la manopola dei canali
        y0 = 0.605
        g.box(-0.22, 0.2, y0, y0 + 0.42, -0.28, 0.28, (0.35, 0.2, 0.1))
        g.box(-0.36, -0.22, y0 + 0.05, y0 + 0.37, -0.18, 0.18, (0.2, 0.2, 0.2), taper=0.2)  # il dietro
        g.box(0.2, 0.22, y0 + 0.04, y0 + 0.38, -0.27, 0.13, (0.15, 0.15, 0.15))  # la cornice dello schermo
        g.box(0.2, 0.22, y0 + 0.04, y0 + 0.38, 0.14, 0.27, (0.75, 0.73, 0.68))  # il pannello dei tasti
        for k in range(4):
            g.tube((0.22, y0 + 0.32 - k * 0.07, 0.2), (0.24, y0 + 0.32 - k * 0.07, 0.2), 0.016, (0.2, 0.2, 0.2), seg=8)
        # l'antenna a corna e il pupazzetto sopra
        for s in (-1, 1):
            g.tube((-0.05, y0 + 0.42, 0.0), (-0.1, y0 + 0.85, s * 0.3), 0.004, METAL, seg=3)
        g.blob(0.0, y0 + 0.46, -0.15, 0.04, 0.04, 0.04, (0.9, 0.85, 0.7), seg=6, rings=4)
        # lo schermo: programma (un viso e i colori), fruscio (punti chiari e scuri), spento (grigio verde)
        S = fk.Part(1041)
        gs = G(S)
        sx = 0.221
        if v == 'spento':
            gs.box(sx, sx + 0.004, y0 + 0.06, y0 + 0.36, -0.25, 0.11, (0.22, 0.26, 0.24))
            S.make('schermo', r, col)
        else:
            gs.box(sx, sx + 0.004, y0 + 0.06, y0 + 0.36, -0.25, 0.11, (0.55, 0.6, 0.65) if v == 'fruscio' else (0.35, 0.45, 0.65))
            if v == 'fruscio':
                for k in range(140):
                    yy = rnd.uniform(y0 + 0.07, y0 + 0.35)
                    zz = rnd.uniform(-0.24, 0.1)
                    c = rnd.choice([(0.95, 0.95, 0.95), (0.25, 0.27, 0.3), (0.75, 0.78, 0.8)])
                    gs.box(sx + 0.004, sx + 0.005, yy, yy + 0.012, zz, zz + rnd.uniform(0.01, 0.04), c)
            else:
                # un annunciatore: la faccia, la giacca, il fondo azzurro con la scritta
                gs.blob(sx + 0.005, y0 + 0.24, -0.07, 0.002, 0.06, 0.045, (0.9, 0.7, 0.55), seg=8, rings=4)
                gs.box(sx + 0.004, sx + 0.006, y0 + 0.06, y0 + 0.17, -0.16, 0.02, (0.2, 0.22, 0.3))
                gs.box(sx + 0.004, sx + 0.006, y0 + 0.28, y0 + 0.31, -0.11, -0.03, (0.3, 0.2, 0.12))
                gs.box(sx + 0.004, sx + 0.006, y0 + 0.31, y0 + 0.35, 0.0, 0.1, (0.9, 0.85, 0.3))
            S.make('luce_schermo', r, col)
        P.make('televisore', r, col)
        gcol('col_tv', -0.36, 0.25, 0.0, y0 + 0.42, -0.35, 0.35, r, col)
    return []


# ============================================================ lettino
def lettino():
    r, col = fk.root('lettino')
    P = fk.Part(1050)
    g = G(P)
    L2, W2 = 0.7, 0.36  # mezza lunghezza (z), mezza larghezza (x): il lato lungo contro il muro (-x)
    BED = (0.86, 0.82, 0.7)
    for z in (-L2, L2):
        g.box(-W2, W2, 0.0, 0.85, z - 0.03, z + 0.03, BED)  # le testate
        g.box(-W2 + 0.04, W2 - 0.04, 0.6, 0.78, z - 0.035, z + 0.035, (0.6, 0.75, 0.85))  # il pannello azzurro
    for x in (-W2, W2):
        g.box(x - 0.02, x + 0.02, 0.25, 0.3, -L2, L2, BED)
        g.box(x - 0.02, x + 0.02, 0.6, 0.64, -L2, L2, BED)
        for k in range(14):  # le sbarre delle sponde
            z = -L2 + 0.08 + k * (2 * L2 - 0.16) / 13
            g.tube((x, 0.3, z), (x, 0.6, z), 0.01, BED, seg=4)
    g.box(-W2 + 0.02, W2 - 0.02, 0.3, 0.42, -L2 + 0.03, L2 - 0.03, (0.9, 0.88, 0.84))  # il materasso
    g.box(-W2 + 0.04, W2 - 0.04, 0.42, 0.47, -0.2, L2 - 0.05, (0.85, 0.45, 0.5))  # la coperta rosa a quadri
    for k in range(4):
        z = -0.15 + k * 0.22
        g.box(-W2 + 0.04, W2 - 0.04, 0.47, 0.472, z, z + 0.08, (0.95, 0.9, 0.85))
    g.box(-0.18, 0.18, 0.42, 0.5, -L2 + 0.06, -L2 + 0.35, (0.95, 0.95, 0.92))  # il cuscino
    # l'orsetto seduto in fondo
    B = (0.6, 0.42, 0.22)
    g.blob(0.0, 0.53, L2 - 0.15, 0.06, 0.07, 0.05, B, seg=8, rings=5)
    g.blob(0.0, 0.64, L2 - 0.15, 0.05, 0.05, 0.05, B, seg=8, rings=5)
    for s in (-1, 1):
        g.blob(s * 0.04, 0.68, L2 - 0.15, 0.018, 0.018, 0.015, B, seg=6, rings=3)
    gempty('punto_bambino', (0.0, 0.47, -0.2), r, col)
    P.make('lettino', r, col)
    gcol('col_lettino', -W2, W2, 0.0, 0.85, -L2, L2, r, col)
    return [r]


# ============================================================ damigiana
def damigiana():
    for i, v in enumerate(('piena', 'vuota')):
        r, col = fk.root('damigiana-' + v, i * 0.8)
        P = fk.Part(1060)
        g = G(P)
        GL = (0.18, 0.3, 0.18)
        g.blob(0.0, 0.27, 0.0, 0.21, 0.27, 0.21, GL, seg=12, rings=8)
        g.tube((0.0, 0.48, 0.0), (0.0, 0.6, 0.0), 0.045, GL, r1=0.035, seg=10)
        g.tube((0.0, 0.6, 0.0), (0.0, 0.64, 0.0), 0.04, (0.62, 0.45, 0.28) if v == 'piena' else GL, seg=10)  # il tappo
        if v == 'piena':
            V = fk.Part(1061)
            G(V).blob(0.0, 0.25, 0.0, 0.2, 0.22, 0.2, (0.35, 0.05, 0.08), seg=12, rings=7)  # il vino, dentro il vetro
            V.make('vino', r, col)
        # la paglia intrecciata, fino a metà
        for k in range(6):
            y = 0.03 + k * 0.045
            rr = 0.21 * math.sqrt(max(0.05, 1 - ((y - 0.27) / 0.27) ** 2)) + 0.012
            g.tube((0.0, y, 0.0), (0.0, y + 0.035, 0.0), rr, (0.72, 0.58, 0.32) if k % 2 else (0.62, 0.48, 0.25), seg=12)
        for k in range(2):  # i manici di vimini
            s = -1 if k else 1
            g.tube((0.0, 0.3, s * 0.2), (0.0, 0.45, s * 0.12), 0.012, (0.62, 0.48, 0.25), seg=4)
        P.make('damigiana', r, col)
        gcol('col_damigiana', -0.2, 0.2, 0.0, 0.62, -0.2, 0.2, r, col)
    return []


# ============================================================ scaffale-cantina
def scaffale():
    r, col = fk.root('scaffale-cantina')
    P = fk.Part(1070)
    g = G(P)
    rnd = random.Random(1070)
    Wd, Dd, H = 0.75, 0.2, 1.8  # mezza larghezza (z), mezza profondità, altezza; contro il muro dietro (-x)
    for z in (-Wd, Wd):
        for x in (-Dd, Dd):
            g.box(x - 0.025, x + 0.025, 0.0, H, z - 0.025, z + 0.025, WOOD)
    shelves = (0.05, 0.5, 0.95, 1.4)
    for y in shelves:
        g.box(-Dd - 0.02, Dd + 0.02, y, y + 0.025, -Wd, Wd, WOOD_L)
    JARS = ((0.85, 0.25, 0.15), (0.75, 0.55, 0.15), (0.35, 0.5, 0.2), (0.6, 0.15, 0.3), (0.9, 0.7, 0.3))
    for y in shelves[1:]:
        z = -Wd + 0.08
        while z < Wd - 0.08:
            rad = rnd.uniform(0.045, 0.065)
            h = rnd.uniform(0.12, 0.22)
            c = rnd.choice(JARS)
            g.tube((rnd.uniform(-0.05, 0.05), y + 0.025, z), (0.0, y + 0.025 + h, z), rad, c, seg=8)
            g.tube((0.0, y + 0.025 + h, z), (0.0, y + 0.04 + h, z), rad * 0.95, (0.85, 0.85, 0.82) if rnd.random() < 0.5 else (0.75, 0.2, 0.2), seg=8)
            z += rad * 2 + 0.02
    # in basso: le patate nella cassetta e le cipolle
    g.box(-0.15, 0.15, 0.075, 0.3, -0.6, -0.05, WOOD_D)
    for k in range(14):
        g.blob(rnd.uniform(-0.1, 0.1), 0.28, rnd.uniform(-0.55, -0.1), 0.04, 0.03, 0.035, (0.6, 0.45, 0.28), seg=6, rings=3)
    for k in range(6):
        g.blob(rnd.uniform(-0.1, 0.1), 0.12, rnd.uniform(0.1, 0.6), 0.045, 0.045, 0.045, (0.78, 0.5, 0.25), seg=6, rings=4)
    # i salami e la treccia d'aglio appesi al bordo di sopra
    g.box(Dd + 0.02, Dd + 0.05, H - 0.05, H, -Wd, Wd, WOOD_D)
    for k, z in enumerate((-0.5, -0.25, 0.05, 0.3, 0.55)):
        top = H - 0.05
        if k == 2:
            for j in range(6):
                g.blob(Dd + 0.05, top - 0.08 - j * 0.07, z, 0.03, 0.035, 0.03, (0.92, 0.9, 0.82), seg=6, rings=3)
            continue
        g.tube((Dd + 0.04, top, z), (Dd + 0.04, top - 0.06, z), 0.003, (0.85, 0.8, 0.7), seg=3)
        g.tube((Dd + 0.04, top - 0.06, z), (Dd + 0.04, top - 0.06 - rnd.uniform(0.3, 0.45), z), 0.03, (0.48, 0.2, 0.15), seg=8)
    P.make('scaffale', r, col)
    gcol('col_scaffale', -Dd, Dd + 0.05, 0.0, H, -Wd, Wd, r, col)
    return [r]


ASSETS = {'casetta': casetta, 'casa-soffitta': lambda: casetta('casa-soffitta', True), 'serra': lambda: soffitta.serra(),
          'botola': botola, 'finestrella-cantina': finestrella, 'stufa-mattoni': stufa,
          'televisore-villetta': televisore, 'lettino': lettino, 'damigiana': damigiana, 'scaffale-cantina': scaffale}


import soffitta  # in fondo: usa i colori e le misure di qui


def run(base, only=None):
    return vk.run_assets(ASSETS, base, only)
