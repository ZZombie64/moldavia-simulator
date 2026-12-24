# Vestiti, scarpe e mobili del negozio «Видишь туфли — видишь деньги» (catalogo negozi/vestiti.ts).
# Il guscio è in negozio_vestiti.py. Coordinate del gioco, davanti +x. Le forme morbide sono «loft»: anelli di
# punti uniti uno all'altro. I pezzi `colore_…` li tinge il gioco, così ogni copia ha i suoi colori.
import bmesh, bpy, math, builtins, random
import sputnik as S
fk = builtins.fk
gbox, gcyl, gcol, gtube, text, face_x = S.gbox, S.gcyl, S.gcol, S.gtube, S.text, S.face_x

BLACK = (0.07, 0.07, 0.08)
GOLD = (0.95, 0.72, 0.2)
GOLD_D = (0.7, 0.52, 0.15)
WOOD = (0.42, 0.25, 0.14)
WOOD_D = (0.3, 0.17, 0.09)
STEEL = (0.62, 0.63, 0.66)
CREAM = (0.92, 0.88, 0.78)
VELVET = (0.5, 0.07, 0.1)
N = (0.62, 0.62, 0.62)
N_D = (0.46, 0.46, 0.46)
N_L = (0.72, 0.72, 0.72)
k = dict(dirt=False)
cap = dict(dirt=False, mottle=0.03)


def loft(P, rings, col, seg=10, fold=0.0, waves=5, at=None):
    """rings: (centro, u, v[, colore]) nel gioco; fold = quanto le pieghe increspano gli ultimi anelli"""
    verts, last = [], len(rings) - 1
    for i, ring in enumerate(rings):
        c, u, v = ring[:3]
        f = fold * (i / last) ** 2
        for j in range(seg):
            a = 2 * math.pi * j / seg
            g = 1 + f * math.cos(waves * a)
            p = [c[n] + u[n] * math.cos(a) * g + v[n] * math.sin(a) * g for n in range(3)]
            if at:
                p = at(p)
            verts.append((p[0], -p[2], p[1]))
    for i in range(last):
        faces = [(i * seg + j, i * seg + (j + 1) % seg, (i + 1) * seg + (j + 1) % seg, (i + 1) * seg + j) for j in range(seg)]
        if i == 0:
            faces.append(tuple(range(seg)))
        if i == last - 1:
            faces.append(tuple(last * seg + j for j in range(seg)))
        # i vertici si aggiungono una volta sola: _add li vuole insieme, quindi un colore per giro di facce
        rings[i] = (rings[i], faces)
    vs = [P.bm.verts.new(v) for v in verts]
    new = []
    for i in range(last):
        ring, faces = rings[i]
        c = ring[3] if len(ring) > 3 else col
        for f in faces:
            face = P.bm.faces.new([vs[n] for n in f])
            m = 1 + P.rnd.uniform(-0.03, 0.03)
            P.cols[face] = [min(1, x * m) for x in c]
            new.append(face)
    bmesh.ops.recalc_face_normals(P.bm, faces=new)


def soft(P, name, r, col, angle=0.75):
    """chiude il pezzo con le facce morbide, tranne sugli spigoli veri"""
    ob = P.make(name, r, col)
    for p in ob.data.polygons:
        p.use_smooth = True
    ob.data.set_sharp_from_angle(angle=angle)
    return ob


def rv(x, y, z, rx, rz, c=None):
    """anello sdraiato (per ciò che va dall'alto in basso)"""
    return ((x, y, z), (rx, 0, 0), (0, 0, rz)) + ((c,) if c else ())


def limb(P, pts, col, seg=8, at=None):
    """manica, gamba, braccio: punti (x, y, z, raggio)"""
    loft(P, [rv(x, y, z, r, r2) for x, y, z, r, r2 in [(p + (p[3],))[:5] for p in pts]], col, seg, at=at)


# ============================================================ i vestiti appesi
def garment(C, P, kind, y, z, turn, L=1.0):
    """un capo sulla gruccia alla sbarra (altezza y, posto z). C: la stoffa da tingere, P: il resto"""
    ca, sa = math.cos(turn), math.sin(turn)
    # il capo si disegna di fronte (+z), poi si gira di `turn` attorno al gancio
    def at(p):
        return (p[0] * ca + p[2] * sa, y - 0.1 + p[1], z - p[0] * sa + p[2] * ca)
    def bit(x0, x1, y0, y1, zz, c, Q=P, t=0.006):
        """un pezzetto piatto sul davanti"""
        v = [at((x, yy, zz + d)) for d in (0, t) for x, yy in ((x0, y0), (x1, y0), (x1, y1), (x0, y1))]
        Q._add([(a, -c2, b) for a, b, c2 in v], [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], c, **k)
    # gruccia
    gtube(P, (0, y + 0.015, z), at((0, 0.0, 0)), 0.005, STEEL, seg=4, **k)
    for s in (-1, 1):
        gtube(P, at((0, 0.0, 0)), at((s * 0.17, -0.055, 0)), 0.008, WOOD, seg=4, **k)
    if kind in ('giacca', 'cappotto', 'pelle', 'camicia', 'maglietta', 'tuta'):
        h = {'cappotto': 1.02, 'giacca': 0.72, 'pelle': 0.62, 'camicia': 0.7, 'maglietta': 0.6, 'tuta': 0.62}[kind] * L
        w = 0.2 if kind != 'cappotto' else 0.215
        d = 0.05 if kind in ('camicia', 'maglietta') else 0.062
        rings = [rv(0, 0.015, 0, 0.05, 0.028), rv(0, -0.02, 0, 0.075, 0.034), rv(0, -0.06, 0, w * 0.93, d * 0.8),
                 rv(0, -0.13, 0, w * 0.97, d), rv(0, -h * 0.55, 0, w * 0.9, d * 0.92)]
        if kind in ('pelle', 'tuta'):  # l'elastico in vita
            rings += [rv(0, -h * 0.88, 0, w * 0.98, d * 1.1, N_D), rv(0, -h * 0.9, 0, w * 0.86, d * 0.85, N_D), rv(0, -h, 0, w * 0.86, d * 0.85)]
        else:
            rings += [rv(0, -h * 0.8, 0, w * 0.98, d), rv(0, -h, 0, w * 1.05, d * 1.05)]
        loft(C, rings, N, 12, 0.05 if kind == 'cappotto' else 0.02, at=at)
        short = kind == 'maglietta'
        e = 0.24 if short else (0.7 if kind == 'cappotto' else 0.62)
        for s in (-1, 1):
            limb(C, [(s * w * 0.86, -0.05, 0, 0.045), (s * w * 1.08, -0.13, 0, 0.052)] +
                 ([(s * w * 1.28, -e, 0.0, 0.055)] if short else
                  [(s * w * 1.17, -e * 0.55, 0.012, 0.044), (s * w * 1.14, -e * 0.95, 0.03, 0.036), (s * w * 1.14, -e, 0.03, 0.03)]), N, 7, at)
        f = d * 0.98
        if kind in ('giacca', 'cappotto'):
            for s in (-1, 1):  # revers e tasche
                a, b = sorted((s * 0.012, s * 0.07))
                bit(a, b, -0.3, -0.06, f, N_D, C, 0.01)
                a, b = sorted((s * 0.07, s * 0.15))
                bit(a, b, -h * 0.66, -h * 0.62, f - 0.004, N_D, C, 0.01)
            bit(-0.03, 0.03, -0.2, -0.03, f - 0.004, CREAM)
            for i in range(3):
                bit(-0.008, 0.008, -0.36 - i * 0.1, -0.345 - i * 0.1, f, BLACK)
        elif kind == 'pelle':
            bit(-0.005, 0.005, -h * 0.9, -0.04, f, STEEL, t=0.009)
            for s in (-1, 1):
                a, b = sorted((s * 0.05, s * 0.14))
                bit(a, b, -0.27, -0.262, f, STEEL, t=0.008)
                a, b = sorted((s * 0.02, s * 0.085))
                bit(a, b, -0.09, -0.02, f - 0.01, N_D, C, 0.012)
        elif kind == 'camicia':
            bit(-0.012, 0.012, -h, -0.05, f, N_L, C)
            for i in range(5):
                bit(-0.005, 0.005, -0.12 - i * 0.11, -0.11 - i * 0.11, f + 0.006, CREAM)
            for s in (-1, 1):
                a, b = sorted((s * 0.004, s * 0.06))
                bit(a, b, -0.06, -0.01, f - 0.008, N_L, C, 0.012)
            bit(0.05, 0.12, -0.27, -0.18, f - 0.004, N_D, C)
        elif kind == 'tuta':  # cerniera e due righe sulle maniche
            bit(-0.004, 0.004, -h * 0.9, -0.02, f, CREAM, t=0.008)
            bit(-0.15, 0.15, -0.24, -0.21, f - 0.008, CREAM)
            bit(-0.15, 0.15, -0.19, -0.16, f - 0.008, CREAM)
        else:
            bit(-0.15, 0.15, -0.3, -0.24, f - 0.003, N_L if P.rnd.random() < 0.5 else N_D, C)
    elif kind == 'vestito':
        h = 1.0 * L
        loft(C, [rv(0, -0.03, 0, 0.13, 0.03), rv(0, -0.12, 0, 0.15, 0.05), rv(0, -0.32, 0, 0.115, 0.045), rv(0, -0.34, 0, 0.12, 0.048),
                 rv(0, -0.6, 0, 0.19, 0.06), rv(0, -h, 0, 0.26, 0.075)], N, 16, 0.14, 6, at)
        for s in (-1, 1):
            gtube(C, at((s * 0.09, 0.0, 0)), at((s * 0.1, -0.06, 0.02)), 0.012, N, seg=5, **k)
        bit(-0.12, 0.12, -0.345, -0.315, 0.048, GOLD_D)
    else:  # pantaloni piegati sulla gruccia
        for s in (-1, 1):
            limb(C, [(s * 0.055, -0.05, 0, 0.06, 0.03), (s * 0.055, -0.12, 0, 0.066, 0.036), (s * 0.06, -0.5, 0, 0.056, 0.032),
                     (s * 0.062, -0.92 * L, 0, 0.052, 0.032)], N, 8, at)
        bit(-0.115, 0.115, -0.075, -0.045, 0.028, BLACK)


RAILS = {
    'lunghe': (1.72, ['cappotto', 'giacca', 'vestito', 'pelle', 'cappotto', 'pantaloni', 'vestito', 'giacca', 'pelle', 'vestito', 'cappotto']),
    'corte': (1.5, ['camicia', 'maglietta', 'tuta', 'camicia', 'pantaloni', 'maglietta', 'tuta', 'camicia', 'maglietta', 'tuta', 'camicia']),
}


def stender():
    """lo stender d'ottone e cromo, lungo z 1,6 m: undici capi, sei stoffe (colore_v0…v5)"""
    roots = []
    for i, (v, (Y, kinds)) in enumerate(RAILS.items()):
        r, col = fk.root('stender-vestiti-' + v, x=i * 2.5)
        P = fk.Part(10 + i)
        cloth = [fk.Part(100 + n) for n in range(6)]
        for s in (-1, 1):
            gtube(P, (0, 0.09, s * 0.8), (0, Y, s * 0.8), 0.017, STEEL, seg=8, **k)
            gtube(P, (-0.24, 0.09, s * 0.8), (0.24, 0.09, s * 0.8), 0.017, STEEL, seg=6, **k)
            for t in (-1, 1):
                gtube(P, (t * 0.23, 0.035, s * 0.8 - 0.015), (t * 0.23, 0.035, s * 0.8 + 0.015), 0.035, BLACK, seg=10, **k)
                gtube(P, (0, 0.34, s * 0.8), (t * 0.15, 0.09, s * 0.8), 0.009, STEEL, seg=5, **k)
            P.blob(0, -(s * 0.8), Y + 0.02, 0.032, 0.032, 0.032, GOLD, seg=8, rings=5, **k)
        gtube(P, (0, Y, -0.8), (0, Y, 0.8), 0.014, STEEL, seg=8, **k)
        gtube(P, (0, 0.2, -0.8), (0, 0.2, 0.8), 0.011, STEEL, seg=6, **k)
        rnd = random.Random(7 + i)
        for n, kind in enumerate(kinds):
            z = -0.67 + n * 0.134
            garment(cloth[n % 6], P, kind, Y, z, rnd.uniform(-0.2, 0.2), rnd.uniform(0.95, 1.04))
            if n % 3 == 1:  # il cartellino del prezzo
                gbox(P, 0.2, 0.203, Y - 0.32, Y - 0.24, z + 0.05, z + 0.1, CREAM, rot=(0, rnd.uniform(-0.3, 0.3), 0), **k)
        gcol('col_stender', -0.2, 0.2, 0, Y, -0.82, 0.82, r, col)
        soft(P, 'stender', r, col)
        for n, C in enumerate(cloth):
            soft(C, f'colore_v{n}', r, col, 0.9)
        roots.append(r)
    return roots


# ============================================================ le scarpe
def shoe(C, P, kind, x, y, z, s, f=1.0, turn=0.0, sole=BLACK, up=None, heel=None):
    """una scarpa con la punta verso +x; s = −1 sinistra, 1 destra; f = ingrandimento"""
    ca, sa = math.cos(turn), math.sin(turn)
    def at(p):
        q = (p[0] * f, p[1] * f, p[2] * f)
        return (x + q[0] * ca + q[2] * sa, y + q[1], z - q[0] * sa + q[2] * ca)
    up = up or N
    # (x, sotto, alto, largo, quanto piega verso dentro)
    tall = kind == 'tacchi'
    base = (lambda q: 0.075 * max(0, min(1, (0.045 - q) / 0.15)) ** 1.3 + 0.006) if tall else (lambda q: 0.014 if kind != 'ginnastica' else 0.024)
    prof = {'punta': [(-0.128, 0.05, 0.024), (-0.118, 0.066, 0.034), (-0.06, 0.07, 0.037), (-0.01, 0.066, 0.036), (0.05, 0.048, 0.043),
                      (0.1, 0.034, 0.036), (0.14, 0.02, 0.018), (0.163, 0.01, 0.005)],
            'tacchi': [(-0.112, 0.045, 0.018), (-0.1, 0.055, 0.027), (-0.05, 0.034, 0.026), (0.0, 0.026, 0.03), (0.06, 0.03, 0.036),
                       (0.1, 0.022, 0.027), (0.128, 0.008, 0.006)],
            'stivale': [(-0.128, 0.07, 0.028), (-0.115, 0.09, 0.04), (-0.05, 0.1, 0.043), (0.0, 0.085, 0.041), (0.05, 0.058, 0.045),
                        (0.11, 0.042, 0.038), (0.145, 0.02, 0.016)],
            'ginnastica': [(-0.13, 0.06, 0.03), (-0.115, 0.078, 0.04), (-0.05, 0.075, 0.042), (0.0, 0.076, 0.043), (0.05, 0.056, 0.047),
                           (0.11, 0.04, 0.042), (0.142, 0.018, 0.02)]}[kind]
    bend = lambda q: s * -0.012 * max(0, q / 0.15) ** 2 if q > 0 else 0
    loft(C, [((q, base(q) + h / 2, bend(q)), (0, h / 2, 0), (0, 0, w)) for q, h, w in prof], up, 8, at=at)
    t = {'ginnastica': 0.026, 'stivale': 0.018}.get(kind, 0.009)
    sc = CREAM if kind == 'ginnastica' else sole
    loft(P, [((q * 1.03, base(q) - t * 0.35, bend(q)), (0, t * 0.7, 0), (0, 0, w * 1.12)) for q, h, w in prof], sc, 6, at=at)
    if tall:
        loft(P, [rv(-0.095, 0.082, 0, 0.022, 0.018), rv(-0.1, 0.045, 0, 0.009, 0.009), rv(-0.102, 0, 0, 0.007, 0.007)], heel or sole, 6, at=at)
    elif kind != 'ginnastica':
        loft(P, [rv(-0.09, 0.016, 0, 0.04, 0.034), rv(-0.09, -0.008, 0, 0.037, 0.032)], heel or sole, 8, at=at)
    if kind == 'stivale':  # il gambale
        loft(C, [rv(-0.065, 0.06, 0, 0.058, 0.04), rv(-0.07, 0.15, 0, 0.05, 0.042), rv(-0.072, 0.27, 0, 0.06, 0.05), rv(-0.072, 0.285, 0, 0.062, 0.052)], up, 8, at=at)
        loft(P, [rv(-0.072, 0.283, 0, 0.05, 0.042), rv(-0.072, 0.289, 0, 0.048, 0.04)], (0.16, 0.1, 0.07), 8, at=at)
    else:  # il buco del piede, e i lacci o la fibbia
        top = base(-0.07) + (0.048 if tall else 0.068)
        q0 = -0.055 if tall else -0.068
        loft(P, [rv(q0, top - 0.004, 0, 0.044, 0.024), rv(q0, top + 0.004, 0, 0.041, 0.021)], (0.2, 0.13, 0.09), 8, at=at)
        if kind in ('punta', 'ginnastica'):
            for i in range(3):
                q = -0.004 + i * 0.018
                yy = base(q) + (0.071 if kind == 'ginnastica' else 0.067) - i * 0.008
                loft(P, [((q, yy, -0.018), (0.004, 0, 0), (0, 0.004, 0)), ((q, yy, 0.018), (0.004, 0, 0), (0, 0.004, 0))],
                     CREAM if kind == 'ginnastica' else GOLD_D, 4, at=at)


def scaffale_scarpe():
    """scaffale di noce contro il muro, 1,8 × 1,9 m: quattro ripiani inclinati, venti paia (uomo, donna)"""
    roots = []
    ROWS = {'uomo': ['stivale', 'punta', 'ginnastica', 'punta'], 'donna': ['stivale', 'tacchi', 'punta', 'tacchi']}
    for i, (v, rows) in enumerate(ROWS.items()):
        r, col = fk.root('scaffale-scarpe-' + v, x=i * 2.5)
        P = fk.Part(30 + i)
        L = fk.Part(33)
        cloth = [fk.Part(130 + n) for n in range(5)]
        gbox(P, 0.0, 0.03, 0.0, 1.86, -0.88, 0.88, (0.62, 0.5, 0.34), **k)
        for s in (-1, 1):
            gbox(P, 0, 0.36, 0, 1.9, s * 0.88 - 0.025, s * 0.88 + 0.025, WOOD, **k)
            gbox(P, 0.35, 0.375, 0, 1.9, s * 0.88 - 0.035, s * 0.88 + 0.035, WOOD_D, **k)
        gbox(P, 0, 0.36, 0, 0.1, -0.88, 0.88, WOOD_D, **k)
        for n in range(4):  # il coronamento
            gbox(P, 0, 0.36 + n * 0.02, 1.86 + n * 0.03, 1.89 + n * 0.03, -0.9 - n * 0.02, 0.9 + n * 0.02, WOOD if n % 2 else WOOD_D, **k)
        gbox(P, 0.42, 0.43, 1.9, 1.955, -0.35, 0.35, GOLD_D, **k)
        text('scritta', 'МУЖСКАЯ' if v == 'uomo' else 'ЖЕНСКАЯ', 0.06, r, col, BLACK, face_x(0.446, 1.91, 0), extrude=0.0)
        rnd = random.Random(40 + i)
        ys = (0.12, 0.6, 1.02, 1.42)
        for n, (y, kind) in enumerate(zip(ys, rows)):
            gbox(P, 0.03, 0.36, y - 0.03, y, -0.86, 0.86, WOOD, **k)
            gbox(P, 0.355, 0.375, y - 0.035, y + 0.012, -0.86, 0.86, GOLD_D, **k)
            gbox(L, 0.05, 0.09, y + 0.355 if n else y + 0.42, y + 0.365 if n else y + 0.43, -0.8, 0.8, (1, 0.9, 0.68), **k)
            for j in range(5):
                z = -0.69 + j * 0.345
                tw = rnd.uniform(-0.12, 0.12)
                C = cloth[(j * 2 + n) % 5]
                for s in (-1, 1):
                    shoe(C, P, kind, 0.19 + (0.012 if s > 0 else 0), y + 0.01, z + s * 0.056, s, 0.95, tw + s * 0.06)
                gbox(P, 0.376, 0.38, y - 0.03, y + 0.008, z - 0.035, z + 0.035, CREAM, **k)
        BOX = [(0.75, 0.6, 0.42), (0.85, 0.82, 0.78), VELVET, (0.2, 0.2, 0.22)]
        for n, (z, y, a) in enumerate([(-0.55, 1.98, 0.04), (-0.53, 2.11, -0.06), (0.5, 1.98, -0.03), (0.52, 2.11, 0.05), (0.49, 2.24, 0.0)]):
            c = BOX[(n + i) % 4]
            gbox(P, 0.05, 0.33, y, y + 0.09, z - 0.17, z + 0.17, c, rot=(0, a, 0), **k)
            gbox(P, 0.045, 0.335, y + 0.08, y + 0.12, z - 0.175, z + 0.175, tuple(q * 0.85 for q in c), rot=(0, a, 0), **k)
        gcol('col_scaffale', 0, 0.38, 0, 1.95, -0.92, 0.92, r, col)
        soft(P, 'scaffale', r, col)
        L.make('luce_ripiani', r, col)
        for n, C in enumerate(cloth):
            soft(C, f'colore_s{n}', r, col, 0.9)
        roots.append(r)
    return roots


# ============================================================ i manichini
IVORY = (0.9, 0.85, 0.77)


def manichino():
    """manichini da vetrina, davanti +x: completo, vestito, tuta, pelle. Testa liscia, giunti d'acciaio"""
    roots = []
    for i, v in enumerate(('completo', 'vestito', 'tuta', 'pelle')):
        r, col = fk.root('manichino-' + v, x=i * 1.4)
        P, J, T = fk.Part(20 + i), fk.Part(25), fk.Part(26)
        donna = v == 'vestito'
        gcyl(P, 0, 0, 0, 0.025, 0.24, BLACK, seg=20, **k)
        gcyl(P, 0, 0, 0.025, 0.04, 0.225, GOLD_D, seg=20, **k)
        gtube(P, (-0.1, 0.04, 0.09), (-0.02, 0.4, 0.09), 0.012, STEEL, seg=6, **k)
        y0 = 0.05
        # gambe: una avanti, il peso sull'altra
        for s in (-1, 1):
            fx = 0.09 if s < 0 else -0.03
            leg = [(0.0, y0 + 0.86, s * 0.085, 0.095), (fx * 0.6, y0 + 0.5, s * 0.1, 0.066), (fx * 0.7 - 0.01, y0 + 0.3, s * 0.1, 0.06), (fx - 0.03, y0 + 0.07, s * 0.105, 0.04)]
            if donna:
                limb(P, leg, IVORY, 10)
            else:
                wide = 1.18 if v == 'tuta' else 1.08
                limb(T, [(a, b, c, d * wide) for a, b, c, d in leg[:3]] + [(fx - 0.03, y0 + 0.08, s * 0.105, 0.068 if v != 'tuta' else 0.055)], N, 10)
                if v == 'tuta':
                    for q in (-0.018, 0.018):
                        gtube(P, (q, y0 + 0.84, s * 0.19), (fx * 0.7 + q, y0 + 0.3, s * 0.17), 0.007, CREAM, seg=4, **k)
            shoe(P, P, 'tacchi' if donna else 'ginnastica' if v == 'tuta' else 'punta', fx + 0.02, 0.04, s * 0.105, s, 1.05, s * -0.12, up=(0.7, 0.1, 0.12) if donna else CREAM if v == 'tuta' else BLACK)
        if donna:
            # vestito stretto in vita, gonna a pieghe
            loft(J, [rv(0, 1.42, 0, 0.07, 0.13), rv(0.015, 1.32, 0, 0.115, 0.165), rv(0.0, 1.1, 0, 0.085, 0.12), rv(0, 1.07, 0, 0.09, 0.125),
                     rv(0, 0.9, 0, 0.14, 0.19), rv(0.01, 0.52, 0, 0.23, 0.29)], N, 20, 0.1, 7)
            loft(P, [rv(0, 1.1, 0, 0.094, 0.13), rv(0, 1.065, 0, 0.096, 0.133)], GOLD_D, 16)
            loft(P, [rv(0, 1.44, 0, 0.06, 0.12), rv(0, 1.38, 0, 0.1, 0.15)], IVORY, 12)
        else:
            w = 0.215
            low = 0.86 if v == 'completo' else 0.98
            rings = [rv(0, 1.53, 0, 0.055, 0.075), rv(0, 1.5, 0, 0.075, 0.13), rv(0, 1.45, 0, 0.105, w * 0.95), rv(0.012, 1.34, 0, 0.128, w),
                     rv(0.0, 1.13, 0, 0.115, w * 0.83)]
            rings += [rv(0, 1.0, 0, 0.128, w * 0.88), rv(0, low, 0, 0.14, w * 0.94)] if v == 'completo' else \
                [rv(0, 1.04, 0, 0.138, w * 0.95, N_D), rv(0, 1.02, 0, 0.115, w * 0.82, N_D), rv(0, low, 0, 0.118, w * 0.82)]
            loft(J, rings, N, 16, 0.015)
            T.blob(0, 0, 0.93, 0.118, 0.17, 0.09, N, seg=12, rings=6, **k)
        # braccia: una sul fianco, l'altra giù
        sh = 1.4 if donna else 1.43
        sw = 0.17 if donna else 0.215
        for s in (-1, 1):
            if s < 0:
                pts = [(0, sh, s * sw * 0.95, 0.055), (-0.03, sh - 0.12, s * (sw + 0.07), 0.056), (-0.05, sh - 0.29, s * (sw + 0.135), 0.046), (0.03, sh - 0.4, s * (sw + 0.06), 0.038), (0.07, sh - 0.44, s * (sw - 0.01), 0.032)]
            else:
                pts = [(0, sh, s * sw * 0.95, 0.055), (0, sh - 0.12, s * (sw + 0.045), 0.056), (0.0, sh - 0.3, s * (sw + 0.065), 0.045), (0.04, sh - 0.5, s * (sw + 0.06), 0.037), (0.05, sh - 0.55, s * (sw + 0.058), 0.033)]
            a0, b0, c0, d0 = pts[0]
            pts = [(a0, b0 + 0.045, c0 - s * 0.03, d0 * 0.45), (a0, b0 + 0.025, c0 + s * 0.005, d0 * 0.85), (a0, b0 - 0.01, c0 + s * 0.015, d0 * 1.02)] + pts[1:]
            if donna:
                limb(P, [(a, b, c, d * 0.72) for a, b, c, d in pts], IVORY, 8)
            else:
                limb(J, pts, N, 9)
            h = pts[-1]
            P.blob(h[0] + 0.015, -(h[2] - (0.0 if s > 0 else -0.02)), h[1] - 0.05, 0.03, 0.02, 0.062, IVORY, seg=8, rings=5, **k)
        # davanti: revers, camicia, cravatta, cerniere
        if v == 'completo':
            gbox(P, 0.1, 0.125, 1.27, 1.5, -0.045, 0.045, CREAM, rot=(0, 0, 0.12), **k)
            gbox(P, 0.118, 0.132, 1.27, 1.47, -0.02, 0.02, VELVET, rot=(0, 0, 0.12), **k)
            for s in (-1, 1):
                gbox(J, 0.108, 0.134, 1.24, 1.49, min(s * 0.035, s * 0.095), max(s * 0.035, s * 0.095), N_D, rot=(s * 0.2, 0, 0.1), **k)
                gbox(J, 0.105, 0.133, 1.0, 1.025, min(s * 0.08, s * 0.16), max(s * 0.08, s * 0.16), N_D, **k)
            for y in (1.08, 1.17):
                P.blob(0.122, 0, y, 0.01, 0.012, 0.012, BLACK, seg=6, rings=3, **k)
            P.blob(0.13, -0.12, 1.37, 0.01, 0.022, 0.022, GOLD, seg=6, rings=3, **k)
        elif v == 'pelle':
            gbox(P, 0.12, 0.14, 1.0, 1.45, -0.006, 0.006, STEEL, **k)
            for s in (-1, 1):
                gbox(P, 0.118, 0.137, 1.28, 1.288, min(s * 0.06, s * 0.14), max(s * 0.06, s * 0.14), STEEL, rot=(s * 0.3, 0, 0), **k)
                gbox(J, 0.085, 0.125, 1.42, 1.51, min(s * 0.012, s * 0.09), max(s * 0.012, s * 0.09), N_D, rot=(s * -0.3, 0, 0.25), **k)
        elif v == 'tuta':
            gbox(P, 0.12, 0.137, 1.0, 1.5, -0.005, 0.005, CREAM, **k)
            loft(P, [rv(0.004, 1.3, 0, 0.13, w + 0.004), rv(0.004, 1.275, 0, 0.13, w + 0.003)], CREAM, 16)
            loft(P, [rv(0.004, 1.255, 0, 0.13, w + 0.002), rv(0.004, 1.23, 0, 0.129, w - 0.002)], CREAM, 16)
        # collo e testa a uovo
        nb = 1.44 if donna else 1.5
        limb(P, [(0, nb - 0.02, 0, 0.058), (0, nb + 0.05, 0, 0.043), (0.008, nb + 0.13, 0, 0.045)], IVORY, 10)
        gtube(P, (0, nb + 0.045, 0), (0, nb + 0.052, 0), 0.048, STEEL, seg=12, **k)
        hy = nb + 0.22
        loft(P, [rv(0.03, hy - 0.125, 0, 0.03, 0.028), rv(0.02, hy - 0.09, 0, 0.066, 0.055), rv(0.008, hy, 0, 0.092, 0.075), rv(0, hy + 0.06, 0, 0.088, 0.074),
                 rv(-0.004, hy + 0.105, 0, 0.055, 0.048), rv(-0.004, hy + 0.122, 0, 0.015, 0.014)], IVORY, 14)
        gbox(P, 0.09, 0.112, hy - 0.035, hy + 0.012, -0.011, 0.011, IVORY, rot=(0, 0, 0.35), **k)
        if v == 'completo':  # cappello a tesa col nastro
            loft(P, [rv(0, hy + 0.06, 0, 0.165, 0.15), rv(0, hy + 0.068, 0, 0.168, 0.152)], BLACK, 18)
            loft(P, [rv(0, hy + 0.066, 0, 0.1, 0.086, VELVET), rv(0, hy + 0.095, 0, 0.098, 0.084), rv(0, hy + 0.17, 0, 0.082, 0.062), rv(0, hy + 0.165, 0, 0.05, 0.03)], BLACK, 14)
        elif donna:  # cappello largo e collana
            loft(P, [rv(-0.01, hy + 0.05, 0, 0.2, 0.2), rv(-0.01, hy + 0.062, 0, 0.19, 0.19)], (0.85, 0.75, 0.52), 20)
            loft(P, [rv(-0.005, hy + 0.055, 0, 0.1, 0.086, VELVET), rv(-0.005, hy + 0.085, 0, 0.097, 0.083), rv(-0.005, hy + 0.15, 0, 0.07, 0.06), rv(-0.005, hy + 0.16, 0, 0.02, 0.02)], (0.85, 0.75, 0.52), 14)
            for n in range(9):
                a = (n - 4) / 4 * 1.2
                P.blob(0.1 * math.cos(a) + 0.002, -math.sin(a) * 0.11, 1.375 + (abs(n - 4) * 0.014), 0.011, 0.011, 0.011, GOLD, seg=6, rings=4, **k)
        elif v == 'pelle':  # coppola
            loft(P, [rv(0.005, hy + 0.05, 0, 0.1, 0.085), rv(0.01, hy + 0.09, 0, 0.115, 0.1), rv(0, hy + 0.125, 0, 0.08, 0.075)], (0.3, 0.27, 0.24), 14)
            gbox(P, 0.08, 0.16, hy + 0.055, hy + 0.07, -0.06, 0.06, (0.25, 0.22, 0.2), rot=(0, 0, -0.2), **k)
        soft(P, 'manichino', r, col)
        soft(J, 'colore_giacca', r, col, 0.9)
        if not donna:
            soft(T, 'colore_pantaloni', r, col, 0.9)
        roots.append(r)
    return roots


# ============================================================ vetrata, specchio, bancone
def vetrata():
    """telaio di legno nero e ottone, 4,4 × 2,2 m. Il vetro non c'è (nel gioco sarebbe nero): lo fanno i riflessi,
    così dalla strada si vedono i manichini. Il collisore lo chiude"""
    r, col = fk.root('vetrata-vestiti')
    P, F = fk.Part(3), fk.Part(6)
    W, H = 4.4, 2.2
    for s in (-1, 1):
        gbox(P, -0.13, 0.08, 0, H, s * W / 2 - 0.07, s * W / 2 + 0.07, BLACK, **k)
        gbox(P, 0.08, 0.095, 0.07, H - 0.07, s * (W / 2 - 0.075) - 0.012, s * (W / 2 - 0.075) + 0.012, GOLD_D, **k)
    for y in (0, H - 0.08):
        gbox(P, -0.13, 0.08, y, y + 0.08, -W / 2, W / 2, BLACK, **k)
    for y in (0.08, H - 0.1):
        gbox(P, 0.08, 0.095, y - 0.004, y + 0.02, -W / 2 + 0.07, W / 2 - 0.07, GOLD_D, **k)
    gbox(P, -0.03, 0.05, H - 0.5, H - 0.45, -W / 2, W / 2, BLACK, **k)  # il traverso del sopraluce
    for z in (-W / 6, W / 6):
        gbox(P, -0.02, 0.04, H - 0.47, H, z - 0.02, z + 0.02, BLACK, **k)
    gbox(P, 0.06, 0.18, -0.07, 0.0, -W / 2 - 0.08, W / 2 + 0.08, (0.8, 0.78, 0.72), **k)  # davanzale di pietra
    for s in (-1, 1):  # ferri battuti negli angoli
        for a, b in (((0.2, 0), (0, 0.2)), ((0.3, 0), (0, 0.3))):
            gtube(P, (0.03, 0.08 + a[0], s * (W / 2 - 0.07 - a[1])), (0.03, 0.08 + b[0], s * (W / 2 - 0.07 - b[1])), 0.008, GOLD_D, seg=5, **k)
    P.make('telaio', r, col)
    # riflessi sottili in diagonale
    for z, y, h, w in ((-1.9, 0.85, 0.5, 0.008), (-1.84, 0.7, 0.7, 0.014), (1.6, 0.95, 0.4, 0.008), (1.66, 0.8, 0.6, 0.014)):
        gbox(F, 0.0, 0.003, y, y + h, z, z + w, (0.86, 0.92, 0.95), rot=(0.45, 0, 0), **k)
    F.make('piatto_riflessi', r, col)
    text('piatto_saldi', 'ОБУВЬ · МОДА · ИМПОРТ', 0.2, r, col, GOLD, face_x(0.06, H - 0.36, 0), extrude=0.0)
    C = fk.Part(7)
    gbox(C, -0.12, -0.11, 1.2, 1.52, -0.42, 0.42, (0.78, 0.12, 0.1), **k)
    for s in (-1, 1):
        gtube(C, (-0.115, 1.5, s * 0.35), (-0.115, H - 0.07, s * 0.35), 0.004, GOLD_D, seg=3, **k)
    C.make('cartello', r, col)
    text('scritta_cartello', 'СКИДКИ', 0.17, r, col, CREAM, face_x(-0.094, 1.3, 0), extrude=0.0)
    gcol('col_vetro', -0.05, 0.05, 0, H, -W / 2, W / 2, r, col)
    return [r]


def specchio():
    r, col = fk.root('specchio-negozio')
    P, G = fk.Part(40), fk.Part(41)
    n = 14
    # cornice d'oro ad arco, a cordone
    pts = [(-0.42, 0.12), (-0.42, 1.65)] + [(-0.42 * math.cos(math.pi * i / n), 1.65 + 0.38 * math.sin(math.pi * i / n)) for i in range(1, n)] + [(0.42, 1.65), (0.42, 0.12), (-0.42, 0.12)]
    for (z0, y0), (z1, y1) in zip(pts, pts[1:]):
        gtube(P, (0.05, y0, z0), (0.05, y1, z1), 0.045, GOLD_D, seg=8, **k)
        gtube(P, (0.085, y0, z0), (0.085, y1, z1), 0.018, GOLD, seg=6, **k)
    for z, y, q in ((0, 2.08, 0.1), (-0.12, 2.05, 0.065), (0.12, 2.05, 0.065), (-0.42, 1.65, 0.06), (0.42, 1.65, 0.06), (-0.42, 0.12, 0.06), (0.42, 0.12, 0.06)):
        P.blob(0.07, -z, y, 0.05, q, q * 0.8, GOLD, seg=10, rings=6, **k)
    gbox(P, 0, 0.26, 0, 0.07, -0.52, 0.52, WOOD, **k)
    gbox(P, 0, 0.03, 0.07, 1.7, -0.42, 0.42, WOOD_D, **k)
    soft(P, 'cornice', r, col)
    # il vetro: chiaro in alto, più scuro in basso, coi riflessi
    for i in range(12):
        y0, y1 = 0.12 + i * 0.158, 0.12 + (i + 1) * 0.158
        w = 0.4 if y1 < 1.68 else 0.4 * math.sqrt(max(0.02, 1 - ((y0 + y1) / 2 - 1.65) ** 2 / 0.14))
        t = i / 11
        gbox(G, 0.03, 0.045, y0, y1, -w, w, (0.5 + 0.2 * t, 0.58 + 0.2 * t, 0.62 + 0.2 * t), mottle=0, dirt=False)
    for z, w in ((-0.12, 0.05), (0.0, 0.02)):
        gbox(G, 0.046, 0.048, 0.8, 1.5, z, z + w, (0.92, 0.96, 0.98), rot=(0.4, 0, 0), mottle=0, dirt=False)
    G.make('piatto_specchio', r, col)
    gcol('col_specchio', 0, 0.26, 0, 2.1, -0.5, 0.5, r, col)
    return [r]


def folded(C, x, y, z, w=0.17, d=0.14, turn=0.0):
    """una maglia piegata: un cuscino basso col bordo tondo, il collo in vista"""
    ca, sa = math.cos(turn), math.sin(turn)
    at = lambda p: (x + p[0] * ca + p[2] * sa, y + p[1], z - p[0] * sa + p[2] * ca)
    sq = lambda yy, f: [(at((d * f * a, yy, w * f * b))) for a, b in ((-1, -0.8), (-0.8, -1), (0.8, -1), (1, -0.8), (1, 0.8), (0.8, 1), (-0.8, 1), (-1, 0.8))]
    v = sq(0.0, 0.95) + sq(0.014, 1.0) + sq(0.028, 1.0) + sq(0.04, 0.9)
    f = [tuple(range(24, 32))[::-1]] + [(a * 8 + j, a * 8 + (j + 1) % 8, a * 8 + 8 + (j + 1) % 8, a * 8 + 8 + j) for a in range(3) for j in range(8)]
    vs = [C.bm.verts.new((p[0], -p[2], p[1])) for p in v]
    new = [C.bm.faces.new([vs[n] for n in q]) for q in f]
    for q in new:
        C.cols[q] = N
    top = [q for q in new if len(q.verts) == 8][0]
    if top.normal.z < 0 or (top.normal_update() or top.normal.z < 0):
        for q in new:
            q.normal_flip()


def banco():
    """bancone di noce col piano di marmo, la vetrinetta con le scarpe davanti; lungo z 2,4 m, dietro (−x) il commesso"""
    r, col = fk.root('banco-vestiti')
    P, L = fk.Part(50), fk.Part(51)
    cloth = [fk.Part(150 + n) for n in range(4)]
    gbox(P, -0.3, -0.02, 0, 0.95, -1.2, 1.2, WOOD, **k)
    gbox(P, -0.02, 0.3, 0, 0.36, -1.2, 1.2, WOOD, **k)
    gbox(P, -0.02, 0.3, 0.89, 0.95, -1.2, 1.2, WOOD, **k)
    for z in (-1.16, -0.4, 0.4, 1.16):
        gbox(P, -0.02, 0.31, 0.36, 0.9, z - 0.04, z + 0.04, WOOD_D, **k)
        gbox(P, 0.31, 0.322, 0.36, 0.9, z - 0.012, z + 0.012, GOLD_D, **k)
    for z in (-0.78, 0, 0.78):  # sotto la vetrinetta i pannelli
        gbox(P, 0.3, 0.315, 0.1, 0.31, z - 0.33, z + 0.33, WOOD_D, **k)
        gbox(P, 0.315, 0.325, 0.13, 0.28, z - 0.29, z + 0.29, WOOD, **k)
        gbox(P, -0.02, -0.005, 0.38, 0.88, z - 0.35, z + 0.35, VELVET, **k)
        gbox(P, -0.02, 0.28, 0.36, 0.375, z - 0.35, z + 0.35, VELVET, **k)
        gbox(P, -0.02, 0.22, 0.62, 0.632, z - 0.35, z + 0.35, (0.75, 0.82, 0.84), **k)
        gbox(L, 0.0, 0.03, 0.875, 0.888, z - 0.33, z + 0.33, (1, 0.9, 0.7), **k)
        gbox(P, 0.3, 0.304, 0.5, 0.8, z + 0.12, z + 0.135, (0.86, 0.92, 0.95), rot=(0.4, 0, 0), **k)
    for z, kind, c in ((-0.93, 'punta', BLACK), (-0.62, 'punta', (0.4, 0.2, 0.1)), (0.78, 'tacchi', (0.75, 0.1, 0.12)), (0.98, 'tacchi', GOLD)):
        for s in (-1, 1):
            shoe(P, P, kind, 0.12, 0.385, z + s * 0.055, s, 0.95, s * 0.08, up=c)
    for z in (-0.18, 0.0, 0.18):  # orologi sul cuscinetto, cinture arrotolate
        gbox(P, 0.05, 0.17, 0.375, 0.43, z - 0.06, z + 0.06, CREAM, rot=(0, 0, 0.3), **k)
        gtube(P, (0.112, 0.43, z), (0.118, 0.442, z), 0.028, GOLD, seg=12, **k)
    for n, c in enumerate(((0.35, 0.18, 0.09), BLACK, (0.5, 0.33, 0.18))):
        gtube(P, (0.1, 0.633, -0.2 + n * 0.2), (0.1, 0.672, -0.2 + n * 0.2), 0.05, c, seg=14, **k)
        gbox(P, 0.145, 0.16, 0.634, 0.671, -0.22 + n * 0.2, -0.18 + n * 0.2, GOLD, **k)
    for z in (-0.9, -0.66, 0.68, 0.9):  # portafogli
        gbox(P, 0.03, 0.14, 0.632, 0.65, z - 0.06, z + 0.06, (0.3, 0.14, 0.08), rot=(0, 0.2, 0), **k)
    gbox(P, 0.3, 0.33, 0, 0.08, -1.21, 1.21, WOOD_D, **k)
    gbox(P, -0.35, 0.36, 0.95, 0.99, -1.24, 1.24, (0.86, 0.84, 0.8), **k)
    for z0, z1, a in ((-1.0, -0.3, 0.1), (-0.3, 0.5, -0.13), (0.4, 1.1, 0.16)):  # venature
        gbox(P, -0.02, -0.01, 0.9901, 0.9915, z0, z1, (0.6, 0.58, 0.56), rot=(0, a, 0), **k)
    # registratore di cassa a bombé, coi tasti e i numeri
    REG = (0.32, 0.12, 0.1)
    gbox(P, -0.27, 0.08, 0.99, 1.09, 0.28, 0.7, REG, **k)
    loft(P, [((-0.1, 1.09, 0.3), (0.17, 0, 0), (0, 0.17, 0)), ((-0.1, 1.09, 0.68), (0.17, 0, 0), (0, 0.17, 0))], REG, 16)
    gbox(P, -0.03, 0.02, 1.24, 1.36, 0.34, 0.64, REG, **k)
    gbox(P, 0.02, 0.026, 1.27, 1.33, 0.38, 0.6, (0.1, 0.16, 0.12), **k)
    text('luce_cifre', '99.96', 0.055, r, col, (0.4, 1, 0.6), face_x(0.028, 1.28, 0.49), extrude=0.0)
    for a in range(3):
        for b in range(5):
            P.blob(-0.18 - a * 0.045, -(0.36 + b * 0.065), 1.255 - a * 0.045, 0.016, 0.018, 0.014, CREAM if (a + b) % 4 else GOLD, seg=6, rings=4, **k)
    gbox(P, 0.08, 0.09, 1.0, 1.07, 0.32, 0.66, GOLD_D, **k)
    # sacchetto col logo, telefono, calcolatrice, quaderno, metro, campanello
    gbox(P, 0, 0.2, 0.99, 1.31, 0.86, 1.1, (0.95, 0.93, 0.88), taper=-0.06, **k)
    for x in (0.03, 0.17):
        gtube(P, (x, 1.31, 0.93), (x, 1.4, 0.96), 0.006, BLACK, seg=4, **k)
        gtube(P, (x, 1.4, 0.96), (x, 1.4, 1.0), 0.006, BLACK, seg=4, **k)
        gtube(P, (x, 1.4, 1.0), (x, 1.31, 1.03), 0.006, BLACK, seg=4, **k)
    gtube(P, (0.205, 1.16, 0.98), (0.215, 1.16, 0.98), 0.075, GOLD, seg=16, **k)
    shoe(P, P, 'punta', 0.222, 1.13, 0.98, 1, 0.42, -math.pi / 2, up=BLACK)
    gbox(P, -0.32, -0.12, 0.99, 1.06, 0.78, 0.98, BLACK, taper=0.25, **k)
    gbox(P, -0.24, -0.2, 1.08, 1.11, 0.76, 1.0, BLACK, **k)
    gbox(P, 0.05, 0.21, 0.99, 1.01, -0.2, -0.06, (0.2, 0.2, 0.22), rot=(0, 0.15, 0), **k)
    gbox(P, 0.16, 0.2, 1.01, 1.012, -0.18, -0.08, (0.55, 0.62, 0.5), rot=(0, 0.15, 0), **k)
    for a in range(3):
        for b in range(3):
            gbox(P, 0.065 + a * 0.03, 0.085 + a * 0.03, 1.01, 1.016, -0.185 + b * 0.035, -0.165 + b * 0.035, CREAM, rot=(0, 0.15, 0), **k)
    for s in (0, 1):
        gbox(P, -0.24, -0.02, 0.99, 1.0, 0.0 + s * 0.12, 0.115 + s * 0.12, (0.95, 0.93, 0.86), rot=(0, 0.1, 0), **k)
    gtube(P, (-0.1, 1.005, 0.14), (0.03, 1.005, 0.2), 0.005, (0.15, 0.25, 0.6), seg=4, **k)
    gbox(P, 0.12, 0.365, 0.99, 0.994, 0.12, 0.15, (0.95, 0.85, 0.3), **k)
    gbox(P, 0.362, 0.366, 0.5, 0.994, 0.12, 0.15, (0.95, 0.85, 0.3), **k)
    P.blob(0.22, 1.12, 0.995, 0.045, 0.045, 0.035, GOLD, seg=10, rings=6, **k)
    P.blob(0.22, 1.12, 1.035, 0.008, 0.008, 0.012, GOLD_D, seg=6, rings=4, **k)
    # le maglie piegate, in due pile
    rnd = random.Random(9)
    for n, z in enumerate((-0.82, -0.44)):
        for j in range(5):
            folded(cloth[(j + n * 2) % 4], 0.02 + rnd.uniform(-0.01, 0.01), 0.992 + j * 0.04, z, turn=rnd.uniform(-0.06, 0.06))
    soft(P, 'banco', r, col)
    L.make('luce_vetrinetta', r, col)
    for n, C in enumerate(cloth):
        soft(C, f'colore_m{n}', r, col, 0.9)
    gcol('col_banco', -0.34, 0.34, 0, 0.99, -1.22, 1.22, r, col)
    return [r]
