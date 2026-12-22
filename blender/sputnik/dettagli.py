# I dettagli aggiunti allo Sputnik il 22 dicembre (Phil: «rifallo con più dettagli ma simile»): forma, misure, colori e
# posti restano quelli di sputnik.py, che chiama queste funzioni. Coordinate del gioco: x, y su, z.
import math, random
from mathutils import Matrix
import builtins

K = dict(dirt=False)
WOOD_L, WOOD_D = (0.66, 0.5, 0.32), (0.5, 0.36, 0.22)
IRON, DARK, PAPER = (0.4, 0.42, 0.4), (0.13, 0.13, 0.14), (0.94, 0.92, 0.85)
YELLOW, STAIN = (0.95, 0.78, 0.2), (0.76, 0.72, 0.62)
STREET = Matrix.Rotation(math.pi, 4, 'Y')   # una scritta che guarda la strada (-z)


def crate(S, P, x, y, z, w=0.5, h=0.26, d=0.36, full=None):
    """cassetta di legno a listelli, con le bottiglie dentro se full"""
    for s in (-1, 1):
        for j in range(3):
            yy = y + 0.02 + j * (h - 0.05) / 2.2
            S.gbox(P, x - w / 2, x + w / 2, yy, yy + 0.055, z + s * d / 2 - 0.008, z + s * d / 2 + 0.008, WOOD_L if j % 2 else WOOD_D, **K)
            S.gbox(P, x + s * w / 2 - 0.008, x + s * w / 2 + 0.008, yy, yy + 0.055, z - d / 2, z + d / 2, WOOD_D if j % 2 else WOOD_L, **K)
        for t in (-1, 1):
            S.gbox(P, x + s * (w / 2 - 0.02) - 0.015, x + s * (w / 2 - 0.02) + 0.015, y, y + h, z + t * (d / 2 - 0.02) - 0.015, z + t * (d / 2 - 0.02) + 0.015, WOOD_D, **K)
    S.gbox(P, x - w / 2, x + w / 2, y, y + 0.02, z - d / 2, z + d / 2, WOOD_D, **K)
    if full:
        for a in range(4):
            for b in range(3):
                bx, bz = x - w / 2 + 0.08 + a * (w - 0.16) / 3, z - d / 2 + 0.08 + b * (d - 0.16) / 2
                S.gcyl(P, bx, bz, y + 0.02, y + h - 0.02, 0.035, full, seg=7, **K)
                S.gcyl(P, bx, bz, y + h - 0.02, y + h + 0.06, 0.032, full, r1=0.013, seg=7, **K)
                S.gcyl(P, bx, bz, y + h + 0.06, y + h + 0.075, 0.015, YELLOW, seg=6, **K)


def fuori(S, P, dec, r, col):
    HW, HD, FZ, FL, H, B0, B1 = S.HW, S.HD, S.FZ, S.FL, S.H, S.B0, S.B1
    rnd = random.Random(22)
    box, tube, cyl = S.gbox, S.gtube, S.gcyl
    # ---- lo zoccolo di cemento sui tre lati, coi conci e l'umido ----
    PL, PL2 = (0.5, 0.49, 0.46), (0.4, 0.41, 0.36)
    box(P, -HW - 0.04, HW + 0.04, 0, 0.24, HD, HD + 0.04, PL, **K)
    for s in (-1, 1):
        a, b = sorted((s * HW, s * (HW + 0.04)))
        box(P, a, b, 0, 0.24, FZ + 0.06, HD + 0.04, PL, **K)
    for i in range(9):
        x = rnd.uniform(-HW + 0.4, HW - 0.6)
        if abs(x - S.BACK_DOOR_X) < 1.1: continue
        w = rnd.uniform(0.15, 0.5)
        box(dec, x, x + w, 0, rnd.uniform(0.08, 0.2), HD + 0.041, HD + 0.046, PL2, taper=0.4, **K)
    # ---- le lamiere: il giunto orizzontale coi bulloni, i fogli più chiari o più scuri, il bordo del tetto ----
    box(P, -HW - 0.03, HW + 0.03, H - 0.02, H + 0.17, HD - 0.02, HD + 0.035, (0.42, 0.43, 0.45), **K)
    for s in (-1, 1):
        a, b = sorted((s * (HW - 0.02), s * (HW + 0.035)))
        box(P, a, b, H - 0.09, H - 0.02, FZ + 0.06, HD, (0.42, 0.43, 0.45), **K)
    x = -HW + 0.31
    while x < HW - 0.2:
        for y in (0.5, 1.85, 3.2):
            box(P, x - 0.013, x + 0.013, y - 0.013, y + 0.013, HD, HD + 0.012, (0.34, 0.35, 0.37), **K)
        x += 0.44
    for s in (-1, 1):
        z = FZ + 0.41
        while z < HD - 0.2:
            for y in (0.5, 1.85, 3.2):
                a, b = sorted((s * HW, s * (HW + 0.012)))
                box(P, a, b, y - 0.013, y + 0.013, z - 0.013, z + 0.013, (0.34, 0.35, 0.37), **K)
            z += 0.44
    # colature di ruggine sotto i bulloni e sotto il tetto
    for i in range(16):
        x, y, h = rnd.uniform(-HW + 0.4, HW - 0.4), rnd.choice((1.85, 3.2, 3.3)), rnd.uniform(0.15, 0.6)
        if abs(x - S.BACK_DOOR_X) < 0.8: continue
        box(dec, x - 0.02, x + 0.02, y - h, y, HD + 0.027, HD + 0.03, (0.5, 0.33, 0.22), taper=0.3, **K)
    # ---- la fascia blu: costole anche sui fianchi, coprifilo, i puntoni dietro che la tengono su ----
    for s in (-1, 1):
        z = FZ + 0.1
        while z < HD - 0.05:
            for e in (0.05 + S.T / 2 + 0.05, ):
                X = s * (HW - S.T / 2 + 0.05) + s * (S.T + 0.1) / 2
                a, b = sorted((X, X + s * 0.02))
                box(P, a, b, H + 0.12, B1 - 0.05, z - 0.04, z + 0.04, S.BLUE_RIB, **K)
            z += 0.35
        cx = s * (HW - S.T / 2 + 0.05)
        box(P, cx - 0.21, cx + 0.21, B1, B1 + 0.05, FZ + 0.02, HD + 0.03, S.TRIM, **K)
        a, b = sorted((s * (HW + 0.09), s * (HW + 0.125)))
        box(P, a, b, H, H + 0.09, FZ + 0.02, HD + 0.03, S.TRIM, **K)
        for z in (-0.9, 1.0, 2.9):
            tube(P, (cx - s * 0.18, B1 - 0.25, z), (cx - s * 1.0, H + 0.15, z), 0.022, IRON, seg=5, **K)
    x = -HW + 0.9
    while x < HW - 0.5:
        tube(P, (x, B1 - 0.2, FZ), (x, H + 0.15, FZ + 1.1), 0.025, IRON, seg=5, **K)
        box(P, x - 0.02, x + 0.02, H + 0.15, B1 - 0.05, FZ, FZ + 0.04, IRON, **K)
        x += 1.75
    box(P, -HW + 0.2, HW - 0.2, 4.45, 4.5, FZ, FZ + 0.045, IRON, **K)
    # dietro la falda, fra il tetto e la fascia: prima si vedeva il cielo
    box(P, -HW + 0.02, HW - 0.02, H - 0.02, B0 + 0.03, FZ - 0.03, FZ + 0.03, (0.36, 0.38, 0.42), **K)
    # una riga bianca lungo la fascia, e sopra la porta lo stemma: il satellite che gira attorno alla Terra
    box(P, -HW - 0.1, HW + 0.1, B0 + 0.12, B0 + 0.19, FZ - 0.325, FZ - 0.3, S.TRIM, **K)
    ex, ey, ez = S.DOOR_X, (B0 + B1) / 2 + 0.1, FZ - 0.32
    tube(P, (ex, ey, ez), (ex, ey, ez - 0.04), 0.42, S.TRIM, seg=28, **K)
    tube(P, (ex, ey, ez - 0.04), (ex, ey, ez - 0.065), 0.385, S.SIGN_RED, seg=28, **K)
    tube(P, (ex, ey - 0.05, ez - 0.06), (ex, ey - 0.05, ez - 0.09), 0.17, (0.3, 0.55, 0.75), seg=20, **K)
    for (dx, dy, a, b) in ((-0.05, 0.0, 0.07, 0.045), (0.06, -0.1, 0.05, 0.06)):
        P.blob(ex + dx, -(ez - 0.095), ey + dy, a, 0.012, b, (0.35, 0.6, 0.3), seg=8, rings=4, **K)
    pr = None
    for i in range(29):
        a = math.tau * i / 28
        q = (ex + 0.31 * math.cos(a), ey - 0.05 + 0.13 * math.sin(a) + 0.09 * math.cos(a), ez - 0.115)
        if pr: tube(P, pr, q, 0.008, S.TRIM, seg=4, **K)
        pr = q
    sx, sy = ex + 0.2, ey + 0.17
    P.blob(sx, -(ez - 0.12), sy, 0.055, 0.045, 0.055, S.CHROME, seg=12, rings=6, **K)
    for dx, dy in ((-0.2, -0.02), (-0.19, 0.05), (-0.13, 0.11), (-0.05, 0.13)):
        tube(P, (sx, sy, ez - 0.11), (sx + dx, sy + dy, ez - 0.095), 0.006, S.CHROME, seg=4, **K)
    # ---- sotto la falda: tre tubi al neon spenti nella loro canala, e il filo che li lega all'insegna ----
    for wx in S.WINDOWS:
        box(P, wx - 0.7, wx + 0.7, 3.3, 3.36, FZ - 0.16, FZ - 0.04, (0.8, 0.8, 0.77), **K)
        tube(P, (wx - 0.64, 3.28, FZ - 0.1), (wx + 0.64, 3.28, FZ - 0.1), 0.02, PAPER, seg=6, **K)
        for s in (-1, 1): box(P, wx + s * 0.66 - 0.02, wx + s * 0.66 + 0.02, 3.25, 3.31, FZ - 0.13, FZ - 0.07, DARK, **K)
    tube(P, (-HW + 0.4, 3.42, FZ - 0.03), (HW - 0.4, 3.42, FZ - 0.03), 0.012, S.CABLE, seg=4, **K)
    # ---- i pilastri: piastra coi bulloni, vernice saltata ----
    for s in (-1, 1):
        px = s * (HW - 0.1)
        box(P, px - 0.2, px + 0.2, FL, FL + 0.1, FZ - 0.23, FZ - 0.21, IRON, **K)
        for d in (-0.14, 0.14): box(P, px + d - 0.02, px + d + 0.02, FL + 0.03, FL + 0.07, FZ - 0.245, FZ - 0.23, (0.55, 0.56, 0.55), **K)
        for i in range(5):
            y, w = rnd.uniform(FL + 0.15, 2.2), rnd.uniform(0.02, 0.06)
            X = px + rnd.uniform(-0.12, 0.12)
            box(dec, X - w, X + w, y, y + w * 1.6, FZ - 0.213, FZ - 0.2105, S.RUST if i % 2 else (0.5, 0.52, 0.55), taper=0.3, **K)
    # ---- il gradino: piastrelle davanti alla porta, la grata per le suole, crepe, il cestino coi mozziconi ----
    for i in range(7):
        for j in range(2):
            x0 = S.DOOR_X - 1.4 + i * 0.4
            box(P, x0 + 0.01, x0 + 0.39, FL + 0.004, FL + 0.012, FZ - 0.6 + j * 0.3 + 0.01, FZ - 0.6 + j * 0.3 + 0.29, (0.62, 0.4, 0.3) if (i + j) % 2 else (0.72, 0.68, 0.6), **K)
    box(P, S.DOOR_X - 0.45, S.DOOR_X + 0.45, FL + 0.01, FL + 0.02, FZ - 0.5, FZ - 0.1, DARK, **K)
    for i in range(11):
        x = S.DOOR_X - 0.42 + i * 0.084
        box(P, x - 0.012, x + 0.012, FL + 0.02, FL + 0.03, FZ - 0.49, FZ - 0.11, IRON, **K)
    for x in (-6.2, -4.4, 1.9, 4.1, 5.9):
        px, pz = x, FZ - 0.6
        for i in range(4):
            nx, nz = px + rnd.uniform(-0.09, 0.12), pz + 0.13
            box(dec, min(px, nx), max(px, nx) + 0.012, FL + 0.006, FL + 0.008, pz, nz, (0.36, 0.36, 0.34), **K)
            px, pz = nx, nz
    bx, bz = -3.88, FZ - 0.2
    cyl(P, bx, bz, FL, FL + 0.03, 0.12, DARK, seg=12, **K)
    cyl(P, bx, bz, FL + 0.03, FL + 0.55, 0.1, (0.3, 0.42, 0.35), r1=0.125, seg=12, **K)
    cyl(P, bx, bz, FL + 0.55, FL + 0.57, 0.135, IRON, seg=12, **K)
    cyl(P, bx, bz, FL + 0.57, FL + 0.575, 0.11, (0.55, 0.5, 0.4), seg=12, **K)
    for i in range(5):
        a = i * 1.3
        tube(P, (bx + 0.05 * math.cos(a), FL + 0.575, bz + 0.05 * math.sin(a)), (bx + 0.065 * math.cos(a), FL + 0.61, bz + 0.07 * math.sin(a)), 0.006, PAPER if i % 2 else (0.85, 0.6, 0.3), seg=5, **K)
    S.gcol('col_cestino', bx - 0.12, bx + 0.12, FL, FL + 0.57, bz - 0.12, bz + 0.12, r, col)
    # ---- fra le vetrine: la buca blu delle lettere e la bacheca degli annunci ----
    mx = 2.5
    BL = (0.14, 0.3, 0.68)
    box(P, mx - 0.2, mx + 0.2, 1.35, 1.85, FZ - 0.2, FZ, BL, **K)
    box(P, mx - 0.22, mx + 0.22, 1.85, 1.9, FZ - 0.23, FZ, (0.1, 0.22, 0.5), **K)
    box(P, mx - 0.15, mx + 0.15, 1.74, 1.78, FZ - 0.215, FZ - 0.2, DARK, **K)
    box(P, mx - 0.16, mx + 0.16, 1.78, 1.8, FZ - 0.24, FZ - 0.2, (0.1, 0.22, 0.5), **K)
    box(P, mx - 0.13, mx + 0.13, 1.4, 1.52, FZ - 0.205, FZ - 0.2, PAPER, **K)
    S.text('scritta_posta', 'ПОЧТА', 0.1, r, col, PAPER, Matrix.Translation((mx, 1.59, FZ - 0.202)) @ STREET, extrude=0.002)
    nx = 3.02
    box(P, nx - 0.22, nx + 0.22, 1.25, 2.05, FZ - 0.05, FZ, WOOD_D, **K)
    box(P, nx - 0.19, nx + 0.19, 1.28, 2.02, FZ - 0.055, FZ - 0.05, (0.72, 0.58, 0.4), **K)
    for (dx, y, w, h, c, a) in ((-0.08, 1.8, 0.17, 0.24, PAPER, .05), (0.1, 1.83, 0.13, 0.18, (0.95, 0.85, 0.5), -.08), (-0.09, 1.47, 0.15, 0.2, (0.85, 0.9, 0.95), -.04), (0.09, 1.5, 0.16, 0.27, PAPER, .06)):
        box(P, nx + dx - w / 2, nx + dx + w / 2, y - h / 2, y + h / 2, FZ - 0.06, FZ - 0.055, c, rot=(0, 0, a), **K)
        for j in range(4): box(dec, nx + dx - w * .36, nx + dx + w * (.36 if j % 3 else .1), y + h * .28 - j * .035, y + h * .28 - j * .035 + .012, FZ - 0.064, FZ - 0.0605, (0.35, 0.35, 0.4), **K)
    # ---- retro: il bancale con le cassette dei vuoti, il tubo dell'acqua, la griglia dell'aria ----
    px, pz = -2.4, HD + 0.5
    for j in range(5): box(P, px - 0.6, px + 0.6, 0.1, 0.12, pz - 0.38 + j * 0.17, pz - 0.38 + j * 0.17 + 0.11, WOOD_L if j % 2 else WOOD_D, **K)
    for dx in (-0.52, 0, 0.52): box(P, px + dx - 0.05, px + dx + 0.05, 0, 0.1, pz - 0.38, pz + 0.41, WOOD_D, **K)
    crate(S, P, px - 0.3, 0.12, pz - 0.15, full=(0.25, 0.42, 0.25))
    crate(S, P, px + 0.28, 0.12, pz - 0.12, full=(0.45, 0.28, 0.14))
    crate(S, P, px - 0.27, 0.4 + 0.06, pz - 0.14)
    S.gcol('col_cassette', px - 0.6, px + 0.6, 0, 0.72, HD + 0.04, pz + 0.41, r, col)
    box(P, 2.9, 3.6, 2.55, 2.95, HD, HD + 0.06, (0.46, 0.47, 0.48), **K)
    for j in range(7): box(P, 2.94, 3.56, 2.59 + j * 0.05, 2.61 + j * 0.05, HD + 0.05, HD + 0.085, (0.33, 0.34, 0.35), rot=(0.5, 0, 0), **K)
    tube(P, (4.4, 0, HD + 0.09), (4.4, 0.75, HD + 0.09), 0.02, IRON, seg=6, **K)
    tube(P, (4.4, 0.75, HD + 0.03), (4.4, 0.75, HD + 0.2), 0.022, (0.7, 0.55, 0.25), seg=6, **K)
    tube(P, (4.4, 0.75, HD + 0.19), (4.4, 0.66, HD + 0.21), 0.018, (0.7, 0.55, 0.25), seg=6, **K)
    tube(P, (4.34, 0.8, HD + 0.12), (4.46, 0.8, HD + 0.12), 0.012, (0.75, 0.15, 0.1), seg=5, **K)
    # ---- tetto: la guaina a strisce, mattoni che la tengono, una parabola fatta in casa ----
    TY = H + 0.15
    for i in range(1, 7): box(dec, -HW + i * 2.0 - 0.02, -HW + i * 2.0 + 0.02, TY, TY + 0.006, FZ + 0.1, HD - 0.1, (0.2, 0.2, 0.2), **K)
    for i in range(9):
        x, z = rnd.uniform(-5.8, 5.8), rnd.uniform(FZ + 1.4, HD - 0.4)
        box(P, x - 0.12, x + 0.12, TY, TY + 0.07, z - 0.06, z + 0.06, (0.62, 0.3, 0.2), rot=(0, rnd.uniform(0, 3), 0), **K)
    dx, dz = 5.2, 2.7
    tube(P, (dx, TY, dz), (dx, TY + 0.6, dz), 0.03, IRON, seg=6, **K)
    n = 14
    rings = [(0.0, 0.0), (0.2, 0.03), (0.38, 0.11)]
    cz, sz = math.cos(0.6), math.sin(0.6)
    pt = lambda R, d, a: (dx + R * math.cos(a), TY + 0.7 + R * math.sin(a) * cz + d * sz, dz - 0.05 + R * math.sin(a) * sz - d * cz)
    for (R0, d0), (R1, d1) in zip(rings, rings[1:]):
        for i in range(n):
            a, b = math.tau * i / n, math.tau * (i + 1) / n
            q = [pt(R0, d0, a), pt(R1, d1, a), pt(R1, d1, b), pt(R0, d0, b)]
            v = [(p[0], -p[2], p[1]) for p in q]
            f = [(0, 1, 2, 3), (3, 2, 1, 0)] if R0 else [(0, 1, 2), (2, 1, 0)]
            P._add(v, f, (0.74, 0.75, 0.74), **K)
    tube(P, pt(0.36, 0.1, -1.57), pt(0.0, 0.42, 0), 0.01, IRON, seg=4, **K)
    P.blob(pt(0, .42, 0)[0], -pt(0, .42, 0)[2], pt(0, .42, 0)[1], 0.04, 0.05, 0.04, DARK, seg=8, rings=4, **K)


def dentro(S, I, r, col):
    HW, HD, FZ, FL, H, T = S.HW, S.HD, S.FZ, S.FL, S.H, S.T
    rnd = random.Random(23)
    box, tube, cyl = S.gbox, S.gtube, S.gcyl
    D = fk().Part(24)
    BK, FR, LF, RT = HD - T - 0.02, FZ + T + 0.02, -HW + T + 0.02, HW - T - 0.02
    # ---- soffitto a pannelli: i coprigiunti, e la macchia d'acqua sotto lo sfiato ----
    CY = H - 0.02
    for i in range(1, 9):
        x = -HW + T + i * (2 * HW - 2 * T) / 9
        box(I, x - 0.02, x + 0.02, CY - 0.012, CY, FZ + T, HD - T, (0.82, 0.82, 0.79), **K)
    for i in range(1, 4):
        z = FZ + T + i * (HD - FZ - 2 * T) / 4
        box(I, -HW + T, HW - T, CY - 0.012, CY, z - 0.02, z + 0.02, (0.82, 0.82, 0.79), **K)
    for (rx, rz, c, y) in ((0.62, 0.45, STAIN, .004), (0.55, 0.39, (0.86, 0.84, 0.78), .008)):
        cyl(D, 3.05, 2.05, CY - y - 0.003, CY - y, rx, c, seg=20, **K)
    # modanatura in alto e la striscia di vernice a olio in basso, dove il muro è libero
    for (a, b, c, d) in ((-HW + T, HW - T, BK - 0.03, BK), (-HW + T, HW - T, FR, FR + 0.03), (LF, LF + 0.03, FR, BK), (RT - 0.03, RT, FR, BK)):
        box(I, a, b, H - 0.09, H - 0.02, c, d, (0.8, 0.8, 0.77), **K)
    OIL = (0.55, 0.68, 0.66)
    for (a, b, z0, z1) in ((-HW + T, S.BACK_DOOR_X - 0.57, BK - 0.006, BK), (S.BACK_DOOR_X + 0.57, -3.05, BK - 0.006, BK),
                           (-HW + T, S.D0 - 0.14, FR, FR + 0.006), (S.D1 + 0.01, HW - T, FR, FR + 0.006)):
        box(I, a, b, FL + 0.15, FL + 1.12 if z0 > 0 else FL + 0.76, z0, z1, OIL, **K)
        box(I, a, b, FL + 1.12 if z0 > 0 else FL + 0.76, FL + 1.15 if z0 > 0 else FL + 0.79, z0 - 0.002, z1 + 0.002, (0.35, 0.45, 0.45), **K)
    # ---- pavimento: piastrelle più scure o più chiare, una rotta, lo zerbino, le impronte dalla porta alla cassa ----
    for i in range(34):
        a, b = rnd.randrange(27), rnd.randrange(11)
        x, z = -HW + T + a * 0.5, FZ + T + b * 0.5
        if x + 0.5 > HW - T or z + 0.5 > HD - T: continue
        box(D, x + 0.012, x + 0.488, FL + 0.001, FL + 0.004, z + 0.012, z + 0.488, rnd.choice([(0.55, 0.33, 0.22), (0.68, 0.43, 0.3), (0.58, 0.36, 0.25)]), **K)
    for (x0, z0, x1, z1) in ((0.3, 0.1, 0.55, 0.32), (0.55, 0.32, 0.72, 0.28), (0.55, 0.32, 0.6, 0.55)):
        L, a = math.hypot(x1 - x0, z1 - z0), math.atan2(z1 - z0, x1 - x0)
        box(D, (x0 + x1) / 2 - L / 2, (x0 + x1) / 2 + L / 2, FL + 0.006, FL + 0.008, (z0 + z1) / 2 - 0.006, (z0 + z1) / 2 + 0.006, (0.3, 0.18, 0.12), rot=(0, -a, 0), **K)
    box(I, S.DOOR_X - 0.5, S.DOOR_X + 0.5, FL, FL + 0.018, FR + 0.1, FR + 0.7, (0.3, 0.33, 0.28), **K)
    for j in range(6): box(I, S.DOOR_X - 0.47, S.DOOR_X + 0.47, FL + 0.018, FL + 0.024, FR + 0.15 + j * 0.095, FR + 0.19 + j * 0.095, (0.22, 0.25, 0.21), **K)
    # ---- i cartelli dei reparti appesi alle catenelle sopra i banchi ----
    for x, t, c in ((4, 'МЯСО', S.SIGN_RED), (2, 'СЫР', (0.85, 0.6, 0.12)), (0, 'МОЛОКО', S.BLUE)):
        y, z = 2.5, 2.25
        box(I, x - 0.5, x + 0.5, y, y + 0.3, z - 0.015, z + 0.015, c, **K)
        for yy in (y, y + 0.28): box(I, x - 0.51, x + 0.51, yy, yy + 0.02, z - 0.02, z + 0.02, PAPER, **K)
        for s in (-1, 1):
            box(I, x + s * 0.5 - 0.01, x + s * 0.5 + 0.01, y, y + 0.3, z - 0.02, z + 0.02, PAPER, **K)
            tube(I, (x + s * 0.4, y + 0.3, z), (x + s * 0.4, CY, z), 0.006, IRON, seg=4, **K)
        S.text('scritta_reparto_' + str(x), t, 0.19, r, col, PAPER, Matrix.Translation((x, y + 0.085, z - 0.017)) @ STREET, extrude=0.003)
    # ---- sopra la cassa: la rastrelliera delle sigarette, appesa al soffitto ----
    cx = -3.75
    box(I, cx - 0.09, cx + 0.09, 2.62, 2.65, -1.75, -0.45, WOOD_D, **K)
    box(I, cx - 0.09, cx + 0.09, 2.38, 2.4, -1.75, -0.45, WOOD_D, **K)
    box(I, cx - 0.09, cx - 0.075, 2.38, 2.65, -1.75, -0.45, WOOD_L, **K)
    for z in (-1.75, -0.45):
        box(I, cx - 0.09, cx + 0.09, 2.38, 2.65, z - 0.01, z + 0.01, WOOD_D, **K)
        tube(I, (cx, 2.65, z), (cx, CY, z), 0.008, IRON, seg=4, **K)
    PACK = [(0.85, 0.15, 0.12), (0.92, 0.9, 0.85), (0.15, 0.3, 0.6), (0.85, 0.65, 0.2), (0.2, 0.45, 0.3)]
    for i in range(17):
        z, h = -1.69 + i * 0.073, 0.1 + 0.09 * (i % 4 != 3)
        c = PACK[(i // 2) % 5]
        box(I, cx - 0.06, cx + 0.06, 2.4, 2.4 + h, z - 0.031, z + 0.031, c, **K)
        box(I, cx + 0.06, cx + 0.062, 2.4 + h * .35, 2.4 + h * .7, z - 0.022, z + 0.022, PAPER if i // 2 % 5 != 1 else (0.75, 0.15, 0.12), **K)
    # ---- il termosifone di ghisa dietro la cassa, sotto la vetrina dei gelati ----
    for i in range(11):
        x = -6.05 + i * 0.09
        box(I, x - 0.032, x + 0.032, FL + 0.14, FL + 0.7, FR + 0.03, FR + 0.13, (0.86, 0.85, 0.8), **K)
        I.blob(x, -(FR + 0.08), FL + 0.7, 0.032, 0.05, 0.03, (0.86, 0.85, 0.8), seg=6, rings=4, **K)
    for y in (FL + 0.2, FL + 0.64): tube(I, (-6.15, y, FR + 0.08), (-5.05, y, FR + 0.08), 0.02, (0.8, 0.79, 0.74), seg=6, **K)
    tube(I, (-6.15, FL, FR + 0.08), (-6.15, FL + 0.64, FR + 0.08), 0.018, (0.8, 0.79, 0.74), seg=6, **K)
    # ---- fra i mobiletti: la pila dei cestelli di filo rosso e la scopa ----
    bx, bz = 2.75, FR + 0.25
    for j in range(5):
        y = FL + 0.02 + j * 0.055
        for yy, w, d in ((y, 0.17, 0.11), (y + 0.1, 0.2, 0.135), (y + 0.2, 0.225, 0.155)) if j == 4 else ((y + 0.2, 0.225, 0.155), (y, 0.17, 0.11)):
            q = [(bx - w, yy, bz - d), (bx + w, yy, bz - d), (bx + w, yy, bz + d), (bx - w, yy, bz + d)]
            for a in range(4): tube(I, q[a], q[(a + 1) % 4], 0.007, S.RED, seg=4, **K)
    y = FL + 0.02
    for i in range(7):
        t = -1 + i / 3
        for s in (-1, 1): tube(I, (bx + t * 0.17, y, bz + s * 0.11), (bx + t * 0.225, y + 0.42, bz + s * 0.155), 0.004, S.RED, seg=3, **K)
    for i in range(5):
        t = -1 + i / 2
        for s in (-1, 1): tube(I, (bx + s * 0.17, y, bz + t * 0.11), (bx + s * 0.225, y + 0.42, bz + t * 0.155), 0.004, S.RED, seg=3, **K)
    tube(I, (bx - 0.225, y + 0.42, bz), (bx, y + 0.5, bz), 0.008, DARK, seg=5, **K)
    tube(I, (bx, y + 0.5, bz), (bx + 0.225, y + 0.42, bz), 0.008, DARK, seg=5, **K)
    S.gcol('col_cestelli', bx - 0.23, bx + 0.23, FL, FL + 0.5, FR, bz + 0.16, r, col)
    tube(I, (3.2, FL + 0.18, FR + 0.12), (3.15, FL + 1.45, FR + 0.02), 0.013, WOOD_L, seg=6, **K)
    box(I, 3.09, 3.31, FL + 0.0, FL + 0.2, FR + 0.09, FR + 0.16, (0.75, 0.62, 0.3), taper=0.25, **K)
    # ---- il secchio con lo straccio accanto alla tenda del magazzino ----
    sx, sz = -5.35, BK - 0.25
    cyl(I, sx, sz, FL, FL + 0.28, 0.11, (0.62, 0.65, 0.66), r1=0.145, seg=12, **K)
    cyl(I, sx, sz, FL + 0.262, FL + 0.283, 0.13, (0.35, 0.37, 0.33), seg=12, **K)
    I.blob(sx + 0.09, -(sz - 0.06), FL + 0.28, 0.07, 0.09, 0.035, (0.6, 0.55, 0.45), seg=8, rings=4, jitter=0.01, **K)
    # ---- la facciata da dentro: i telai delle vetrine, le tendine, l'adesivo ----
    for wx in S.WINDOWS:
        a, b = wx - 1.24, wx + 1.24
        for (x0, x1, y0, y1) in ((a, b, FL + 0.8, FL + 0.87), (a, b, FL + 2.28, FL + 2.36), (a, a + 0.07, FL + 0.8, FL + 2.36), (b - 0.07, b, FL + 0.8, FL + 2.36), (wx - 0.03, wx + 0.03, FL + 0.87, FL + 2.3)):
            box(I, x0, x1, y0, y1, FR, FR + 0.05, S.WHITE, **K)
        box(I, a - 0.04, b + 0.04, FL + 0.76, FL + 0.8, FR, FR + 0.12, (0.86, 0.86, 0.83), **K)
        for i in range(17):
            x = a + 0.05 + i * 0.149
            box(I, x - 0.07, x + 0.07, FL + 2.1 - 0.03 * (i % 2), FL + 2.34, FR + 0.055 + 0.012 * (i % 2), FR + 0.063 + 0.012 * (i % 2), (0.93, 0.9, 0.8) if i % 2 else (0.86, 0.45, 0.35), **K)
    D.make('piatto_segni', r, col)


def fk():
    return builtins.fk


def chiuso(S, C, r, col):
    """di notte: la grata a soffietto tirata davanti alla porta"""
    x0, x1, y0, y1, z = S.DOOR_X - 0.66, S.DOOR_X + 0.66, S.FL + 0.06, S.FL + 2.2, S.FZ - 0.085
    n = 8
    w = (x1 - x0) / n
    for i in range(n + 1):
        x = x0 + i * w
        S.gbox(C, x - 0.009, x + 0.009, y0, y1, z - 0.008, z + 0.008, IRON, **K)
    for i in range(n):
        for j in range(5):
            ya = y0 + j * (y1 - y0) / 5
            yb = ya + (y1 - y0) / 5
            a, b = (ya, yb) if (i + j) % 2 else (yb, ya)
            S.gtube(C, (x0 + i * w, a, z - 0.01), (x0 + i * w + w, b, z - 0.01), 0.005, (0.33, 0.34, 0.33), seg=4, **K)
    for y in (y0, y1): S.gbox(C, x0 - 0.02, x1 + 0.02, y - 0.02, y + 0.02, z - 0.015, z + 0.015, DARK, **K)


# ============================================================ i pezzi (davanti +x, y su, lungo z)
def insegna(S, P, r, col):
    for z in (-1.2, -0.6, 0, 0.6, 1.2):
        for y in (0.045, 0.375): P.blob(0.076, -z, y, 0.008, 0.013, 0.013, (0.85, 0.75, 0.5), seg=6, rings=4, **K)
    S.gbox(P, 0.06, 0.066, 0.045, 0.055, -1.2, 1.2, S.WHITE, **K)
    S.gbox(P, 0.06, 0.066, 0.365, 0.375, -1.2, 1.2, S.WHITE, **K)
    for zz in (-0.9, 0.9):   # i cappelli delle lampadine
        S.gcyl(P, 0.27, zz, 0.545, 0.62, 0.095, (0.2, 0.32, 0.28), r1=0.03, seg=12, **K)
        S.gcyl(P, 0.27, zz, 0.62, 0.65, 0.03, S.CHROME, seg=8, **K)
    S.gtube(P, (-0.02, 0.5, -0.9), (-0.02, 0.5, 0.9), 0.008, S.CABLE, seg=4, **K)
    S.text('scritta_ombra', 'СПУТНИК', 0.3, r, col, (0.42, 0.06, 0.05), S.face_x(0.078, 0.085, 0.018, 0.03), extrude=0.003)
    for i in range(5):       # la stella in fondo alla scritta
        a = math.pi / 2 + i * math.tau / 5
        q = [(0.085, 0.21, 1.06), (0.078, 0.21 + 0.03 * math.sin(a - .63), 1.06 + 0.03 * math.cos(a - .63)), (0.078, 0.21 + 0.075 * math.sin(a), 1.06 + 0.075 * math.cos(a)), (0.078, 0.21 + 0.03 * math.sin(a + .63), 1.06 + 0.03 * math.cos(a + .63))]
        P._add([(p[0], -p[2], p[1]) for p in q], [(0, 1, 2), (0, 2, 3), (2, 1, 0), (3, 2, 0)], YELLOW, **K)


def vetrina(S, P, L, v, Wd, Hd, ph, r, col):
    rnd = random.Random(hash_(v))
    for s in (-1, 1):        # listelli fermavetro, lo stucco agli angoli
        S.gbox(P, 0.03, 0.05, 0.08, ph + 0.08, s * (Wd / 2 - 0.08) - 0.02, s * (Wd / 2 - 0.08) + 0.02, (0.8, 0.8, 0.77), **K)
        S.gbox(P, 0.03, 0.05, 0.08, ph + 0.08, s * 0.045 - 0.012, s * 0.045 + 0.012, (0.8, 0.8, 0.77), **K)
        for y in (0.08, ph + 0.05): S.gbox(P, 0.03, 0.05, y, y + 0.03, min(s * .06, s * (Wd / 2 - .1)), max(s * .06, s * (Wd / 2 - .1)), (0.8, 0.8, 0.77), **K)
    for z in (-0.65, 0, 0.65): S.gbox(P, 0.03, 0.05, Hd * .82 + .08, Hd - .08, z - .015, z + .015, S.WHITE, **K)
    for i in range(7):       # il davanzale macchiato
        z = rnd.uniform(-1.2, 1.2)
        S.gbox(P, 0.12, 0.123, -0.04 - rnd.uniform(.02, .12), 0.0, z - .012, z + .012, (0.55, 0.5, 0.42), taper=.4, **K)
    # il riflesso del vetro: due strisce chiare in diagonale per anta
    for z in (-0.95, 0.35):
        for d, w in ((0, .009), (.05, .004)):
            S.gbox(L, 0.066, 0.068, .45, ph - .25, z + d - w, z + d + w, (0.8, 0.84, 0.88), rot=(-.32, 0, 0), **K)
    # la cornice dipinta sul cartellone, e il bollo col prezzo
    c = {'carne': (0.7, 0.16, 0.12), 'prodotti': (0.8, 0.3, 0.1), 'gelati': (0.2, 0.32, 0.65)}[v]
    for y in (0.115, ph - 0.05): S.gbox(L, 0.02, 0.05, y, y + 0.022, -Wd / 2 + .12, Wd / 2 - .12, c, **K)
    if v == 'carne':
        S.text('luce_scritta_carne', 'МЯСО  КОЛБАСА', 0.15, r, col, (0.6, 0.12, 0.1), S.face_x(0.054, 1.27, 0.0, 0.03), extrude=0.003)
    z, y = {'carne': (0.02, 0.33), 'prodotti': (0.95, 0.95), 'gelati': (0.25, 0.42)}[v]
    n = 12
    pts = [(0.057, y, z)] + [(0.055, y + (0.13 if i % 2 else 0.095) * math.sin(math.tau * i / 24), z + (0.13 if i % 2 else 0.095) * math.cos(math.tau * i / 24)) for i in range(24)]
    f = [(0, 1 + i, 1 + (i + 1) % 24) for i in range(24)]
    L._add([(p[0], -p[2], p[1]) for p in pts], f + [q[::-1] for q in f], (0.98, 0.9, 0.3), **K)
    S.text('luce_prezzo_' + v, {'carne': '12 L', 'prodotti': '2 L', 'gelati': '1 L'}[v], 0.09, r, col, (0.75, 0.1, 0.08), S.face_x(0.072, y - 0.03, z, 0.1), extrude=0.002)


def hash_(v):
    return sum(ord(c) * (i + 3) for i, c in enumerate(v))


def porta(S, P, r, col):
    O = 0.7
    for s in (-1, 1):
        for y0, y1 in ((0.15, 1.0), (1.15, 2.15)):   # la modanatura dei pannelli
            a, b = sorted((s * (O + 0.13), s * (O + 0.49)))
            S.gbox(P, 0.095, 0.125, y0 + 0.06, y1 - 0.06, a, b, (0.88, 0.88, 0.85), **K)
        a, b = sorted((s * (O + 0.02), s * (O + 0.62)))
        S.gbox(P, 0.08, 0.1, 0, 0.12, a, b, (0.5, 0.52, 0.55), **K)
    S.gbox(P, -0.02, 0.1, 0, 0.025, -O, O, (0.55, 0.5, 0.4), **K)                                   # soglia d'ottone consumata
    S.gbox(P, 0.09, 0.2, 2.75, 2.79, -O - 0.72, O + 0.72, (0.75, 0.75, 0.72), **K)                  # gocciolatoio
    for j in range(5): S.gbox(P, 0.095, 0.097, 1.39 + j * .026, 1.4 + j * .026, -O - .27, -O - (.13 if j % 2 else .17), (0.35, 0.35, 0.4), **K)
    for y in (0.3, 1.15, 2.0): S.gcyl(P, -0.27, O + 0.05, y, y + 0.1, 0.018, S.CHROME, seg=8, **K)     # cardini
    S.gbox(P, -0.36, -0.33, 0.06, 0.3, O + 0.1, O + 1.34, S.CHROME, **K)                            # pedata
    for y in (1.05, 1.98): S.gbox(P, -0.375, -0.33, y, y + 0.05, O + 0.16, O + 1.28, (0.22, 0.5, 0.68), **K)
    for z in (O + 0.17, O + 1.23): S.gbox(P, -0.375, -0.33, 1.05, 2.03, z - .025, z + .025, (0.22, 0.5, 0.68), **K)
    S.gtube(P, (-0.4, 0.85, O + 1.29), (-0.4, 1.2, O + 1.29), 0.014, S.CHROME, seg=8, **K)           # maniglione
    for y in (0.87, 1.18): S.gtube(P, (-0.4, y, O + 1.29), (-0.33, y, O + 1.29), 0.011, S.CHROME, seg=6, **K)
    S.gbox(P, -0.385, -0.355, 1.45, 1.6, O + 0.5, O + 0.9, YELLOW, **K)
    S.text('scritta_tira', 'К СЕБЕ', 0.09, r, col, (0.6, 0.1, 0.08), Matrix.Translation((-0.402, 1.49, O + 0.7)) @ Matrix.Rotation(-math.pi / 2, 4, 'Y'), extrude=0.001)


def banco(S, P):
    """al posto del vetro inclinato (in città il vetro è scuro pieno e copriva la merce) la cornice cromata e i riflessi"""
    c, s = math.cos(0.45), math.sin(0.45)
    pt = lambda t: (0.33 - t * s, 1.05 + t * c)          # lungo il vetro, da sotto a sopra
    for z in (-0.98, 0, 0.98): S.gtube(P, (*pt(-.22), z), (*pt(.23), z), 0.011, S.CHROME, seg=6, **K)
    for t in (-.22, .23): S.gtube(P, (*pt(t), -.98), (*pt(t), .98), 0.012, S.CHROME, seg=6, **K)
    for z in (-0.78, 0.2):
        for d, w in ((0, .016), (.06, .007)):
            a, b = pt(-.19), pt(.2)
            q = [(a[0] + .006, a[1], z + d - w), (a[0] + .006, a[1], z + d + w), (b[0] + .006, b[1], z + d + w + .16), (b[0] + .006, b[1], z + d - w + .16)]
            P._add([(p[0], -p[2], p[1]) for p in q], [(0, 1, 2, 3), (3, 2, 1, 0)], (0.86, 0.93, 0.95), **K)
    # il fondo di vaschette d'acciaio e i cartellini scritti a mano
    for i in range(5):
        z = -1 + i * 0.5
        S.gbox(P, -0.2, 0.36, 0.84, 0.866, z - .008, z + .008, (0.85, 0.86, 0.86), **K)
    S.gbox(P, 0.055, 0.075, 0.84, 0.862, -0.98, 0.98, (0.85, 0.86, 0.86), **K)
    for z in (-0.7, -0.2, 0.3, 0.8):
        S.gbox(P, 0.44, 0.442, 0.835, 0.845, z - .04, z + .025, (0.7, 0.12, 0.1), **K)
        S.gbox(P, 0.44, 0.442, 0.815, 0.823, z - .04, z + .04, (0.3, 0.3, 0.35), **K)
    # il fregio bianco sul davanti, il paracolpi, il termometro
    S.gbox(P, 0.42, 0.428, 0.62, 0.65, -0.98, 0.98, S.WHITE, **K)
    S.gbox(P, 0.42, 0.45, 0.4, 0.46, -1, 1, (0.2, 0.2, 0.21), **K)
    S.gbox(P, 0.42, 0.44, 0.12, 0.15, -1, 1, S.CHROME, **K)
    S.gtube(P, (0.425, 0.71, -0.88), (0.437, 0.71, -0.88), 0.032, S.WHITE, seg=12, **K)
    S.gbox(P, 0.437, 0.44, 0.708, 0.732, -0.884, -0.876, (0.75, 0.1, 0.1), **K)


def scaffale(S, P, low):
    rnd = random.Random(71 if low else 70)
    n = 2 if low else 5
    for s in range(n):
        y = (0.06 + s * 0.42) if low else (0.45 + s * 0.42)
        z = -1.05
        while z < 1.1:            # i cartellini dei prezzi, ogni tanto uno giallo
            c = YELLOW if rnd.random() < .25 else (0.99, 0.98, 0.95)
            S.gbox(P, 0.185, 0.189, y - .014, y + .026, z - .035, z + .035, c, **K)
            S.gbox(P, 0.189, 0.19, y + .001, y + .013, z - .02, z + .015, (0.7, 0.1, 0.1), **K)
            z += rnd.choice((.23, .3, .38))
        if not low:
            for zz in (-1.18, 0, 1.18): S.gbox(P, -0.15, 0.1, y - .05, y, zz - .008, zz + .008, (0.62, 0.62, 0.6), taper=.0, **K)   # mensole
    if not low:
        for zz in (-0.6, 0.6):    # gli sportelli della base, coi pomelli
            S.gbox(P, 0.17, 0.178, .06, .35, zz - .55, zz + .55, (0.7, 0.27, 0.18), **K)
            for e in (-.06, .06): P.blob(.188, -(zz + e), .22, .012, .014, .014, S.CHROME, seg=6, rings=4, **K)
            S.gbox(P, 0.178, 0.18, .06, .35, zz - .003, zz + .003, (0.3, 0.1, 0.07), **K)
        for y in (2.32, 2.42): S.gbox(P, 0.2, 0.206, y, y + .012, -1.2, 1.2, (0.93, 0.85, 0.6), **K)
        S.gbox(P, 0.2, 0.204, 2.345, 2.405, -.16, .16, (0.93, 0.85, 0.6), **K)


def cassa(S, P):
    for z in (-0.6, 0.6):         # la modanatura dei pannelli
        for (y0, y1, a, b) in ((.3, .33, -.5, .5), (.82, .85, -.5, .5), (.3, .85, -.5, -.47), (.3, .85, .47, .5)):
            S.gbox(P, .31, .318, y0, y1, z + a, z + b, (0.72, 0.72, 0.69), **K)
    S.gbox(P, .34, .35, .925, .955, -1.22, 1.22, S.CHROME, **K)
    # l'espositore delle gomme e delle cicche, a tre gradini, in fondo al banco verso i clienti
    for j in range(3):
        x0, y0 = .27 - j * .055, .96 + j * .05
        S.gbox(P, x0 - .055, x0 + .02, .96, y0 + .015, .28, .66, (0.8, 0.2, 0.15) if j % 2 else S.WHITE, **K)
        for i in range(6):
            c = [(0.9, 0.35, 0.5), (0.95, 0.8, 0.2), (0.25, 0.55, 0.8), (0.35, 0.65, 0.3)][(i + j) % 4]
            S.gbox(P, x0 - .03, x0 + .01, y0 + .015, y0 + .055, .3 + i * .06, .345 + i * .06, c, **K)
    # il blocchetto dei conti con la matita, il giornale aperto dietro, la targhetta
    S.gbox(P, .02, .16, .96, .972, -.14, .0, PAPER, rot=(0, .2, 0), **K)
    for j in range(4): S.gbox(P, .03 + j * .028, .036 + j * .028, .972, .974, -.12, -.03, (0.3, 0.35, 0.6), rot=(0, .2, 0), **K)
    S.gtube(P, (.03, .98, .03), (.16, .98, -.02), .006, YELLOW, seg=6, **K)
    S.gbox(P, -.32, -.1, .96, .966, -.2, .14, (0.84, 0.83, 0.78), rot=(0, -.15, 0), **K)
    for j in range(6): S.gbox(P, -.3 + j * .03, -.29 + j * .03, .966, .968, -.17, .1 if j % 2 else .04, (0.45, 0.45, 0.45), rot=(0, -.15, 0), **K)
    # il piatto della bilancia col bordo, l'ago e la scala graduata
    for i in range(14):
        a, b = math.tau * i / 14, math.tau * (i + 1) / 14
        S.gtube(P, (.03 + .15 * math.cos(a), 1.068, -.4 + .15 * math.sin(a)), (.03 + .15 * math.cos(b), 1.068, -.4 + .15 * math.sin(b)), .007, S.CHROME, seg=5, **K)
    for i in range(7): S.gbox(P, .18, .182, .985, .985 + (.03 if i % 3 == 0 else .018), -.5 + i * .033, -.496 + i * .033, DARK, **K)


def ringhiera(S, P, L, Hh):
    n = max(1, round(L / 0.5))
    for j in range(n + 1):        # i manicotti saldati dove i ferri toccano i correnti
        z = -L / 2 + L * j / n
        if abs(z) > L / 2 - .02: continue
        y = .12 if j % 2 == 0 else Hh
        S.gtube(P, (0, y, z - .035), (0, y, z + .035), .027, (0.58, 0.1, 0.08), seg=8, **K)
    for s in (-1, 1):
        z = s * (L / 2 - .03)
        for a in range(4): P.blob(.035 * math.cos(a * 1.57 + .78), -(z + .035 * math.sin(a * 1.57 + .78)), .024, .008, .008, .006, IRON, seg=5, rings=3, **K)
        S.gtube(P, (0, .1, z), (0, .15, z), .032, (0.58, 0.1, 0.08), seg=8, **K)


def aiuola(S, P):
    rnd = random.Random(101)
    for i in range(70):           # l'erba fra i sassi
        x, z = rnd.uniform(-.24, .24), rnd.uniform(-1.9, 1.9)
        h, a = rnd.uniform(.07, .17), rnd.uniform(0, 3)
        S.gbox(P, x - .008, x + .008, .17, .18 + h, z - .003, z + .003, rnd.choice([(0.34, 0.52, 0.22), (0.45, 0.58, 0.26)]), rot=(0, a, rnd.uniform(-.25, .25)), taper=.8, **K)
    for z, c in ((-1.3, (0.9, 0.25, 0.2)), (-.35, (0.95, 0.8, 0.2)), (.7, (0.9, 0.45, 0.6)), (1.6, (0.9, 0.25, 0.2))):
        x = rnd.uniform(-.1, .1)
        S.gtube(P, (x, .2, z), (x + .02, .58, z), .008, (0.3, 0.5, 0.2), seg=4, **K)
        for k in range(6):        # tagete e gladioli: la corolla
            a = k * math.tau / 6
            P.blob(x + .02 + .035 * math.cos(a), -(z + .035 * math.sin(a)), .59, .025, .025, .012, c, seg=6, rings=3, **K)
        P.blob(x + .02, -z, .6, .02, .02, .015, (0.55, 0.32, 0.12), seg=6, rings=3, **K)
    for z in (2.4, 2.9):
        for k in range(7):
            a = k * 1.7
            P.blob(.08 * math.cos(a), -(z + .08 * math.sin(a)), .335, .028, .028, .02, (0.9, 0.3, 0.35) if k % 2 else (0.95, 0.93, 0.88), seg=6, rings=3, **K)
        S.gcyl(P, 0, z, .2, .225, .165, (0.75, 0.74, 0.7), seg=12, **K)
