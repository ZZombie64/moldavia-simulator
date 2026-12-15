# Lo Sputnik, il minimarket sul viale, e i suoi pezzi (catalogo `negozi`), fatti con fredkit.
# Misure e colori come in client/src/world/city/market.ts e catalog/negozi/negozi.ts.
# In questo file si scrive in coordinate del gioco: x, y su, z (il gioco); in Blender z del gioco = -Y.
import bpy, bmesh, math, builtins
from mathutils import Matrix, Vector
fk = builtins.fk

# ---- colori (come si vedono) ----
GREY = (0.6, 0.62, 0.64)
RIB = (0.48, 0.5, 0.54)
BLUE = (0.1, 0.22, 0.66)
BLUE_RIB = (0.07, 0.15, 0.48)
TRIM = (0.9, 0.9, 0.87)
ROOF = (0.3, 0.29, 0.28)
STEP = (0.5, 0.5, 0.47)
TILE = (0.62, 0.38, 0.26)
GROUT = (0.5, 0.3, 0.2)
INSIDE = (0.9, 0.9, 0.88)
LAMP = (1, 0.97, 0.9)
DOOR_BLUE = (0.45, 0.7, 0.85)
SIGN_RED = (0.78, 0.14, 0.1)
RED = (0.7, 0.12, 0.1)
WHITE = (0.9, 0.9, 0.87)
GLASS_DARK = (0.14, 0.16, 0.2)
CHROME = (0.78, 0.8, 0.82)
RUST = (0.45, 0.25, 0.15)

# ---- misure dello Sputnik (market.ts) ----
W, D = 14.0, 8.0
HW, HD = W / 2, D / 2
H, T, FL, RECESS = 3.4, 0.25, 0.3, 1.4
FZ = -HD + RECESS
DOOR_X, DOOR_W, DOOR_H = -2.4, 1.4, 2.3
D0, D1 = DOOR_X - DOOR_W / 2, DOOR_X + DOOR_W / 2
WINDOWS = [4.6, 0.9, -5.3]
WIN_W = 2.6
B0, B1 = 3.95, 5.2


def gbox(P, x0, x1, y0, y1, z0, z1, col, rot=None, **kw):
    """scatola in coordinate del gioco; rot (rx, ry, rz) del gioco attorno al centro"""
    r = None
    if rot:
        r = (rot[0], -rot[2], rot[1]) if False else None
    m = None
    if rot:
        cx, cy, cz = (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2
        g2b = Matrix(((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, 0, 0), (0, 0, 0, 1)))  # gioco -> Blender
        rg = Matrix.Rotation(rot[1], 4, 'Y') @ Matrix.Rotation(rot[0], 4, 'X') @ Matrix.Rotation(rot[2], 4, 'Z') if False else \
            Matrix.Rotation(rot[0], 4, 'X') @ Matrix.Rotation(rot[1], 4, 'Y') @ Matrix.Rotation(rot[2], 4, 'Z')
        m = g2b @ Matrix.Translation((cx, cy, cz)) @ rg @ Matrix.Translation((-cx, -cy, -cz)) @ g2b.inverted()
    return P.box(x0, x1, -z1, -z0, y0, y1, col, at=m, **kw)


def gcyl(P, x, z, y0, y1, r, col, **kw):
    return P.cyl(x, -z, y0, y1, r, col, **kw)


def gcol(name, x0, x1, y0, y1, z0, z1, root, col):
    return fk.collider(name, x0, x1, -z1, -z0, y0, y1, root, col)


def gtube(P, a, b, r, col, **kw):
    return P.tube((a[0], -a[2], a[1]), (b[0], -b[2], b[1]), r, col, **kw)


def text(P_name, body, size, root, col, color, at, extrude=0.004):
    """scritta vera (Bfont ha il cirillico); at: matrice in coordinate del gioco, il testo sta nel piano x-y"""
    cu = bpy.data.curves.new(P_name, 'FONT')
    cu.body = body
    cu.size = size
    cu.align_x = 'CENTER'
    cu.extrude = extrude
    cu.resolution_u = 2
    tob = bpy.data.objects.new(P_name, cu)
    bpy.context.scene.collection.objects.link(tob)
    bpy.context.view_layer.update()
    me = bpy.data.meshes.new_from_object(tob.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    bpy.data.objects.remove(tob)
    bpy.data.curves.remove(cu)
    g2b = Matrix(((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, 0, 0), (0, 0, 0, 1)))
    me.transform(g2b @ at)
    attr = me.color_attributes.new('Col', 'FLOAT_COLOR', 'CORNER')
    for d in attr.data:
        d.color = (fk.s2l(color[0]), fk.s2l(color[1]), fk.s2l(color[2]), 1)
    me.color_attributes.active_color = attr
    ob = bpy.data.objects.new(P_name, me)
    col.objects.link(ob)
    ob.parent = root
    return ob


# testo nel piano y-z (davanti +x): ruota il piano x-y del testo
FACE_X = Matrix.Rotation(math.pi / 2, 4, 'Y')


def face_x(x, y, z, lean=0.0):
    return Matrix.Translation((x, y, z)) @ FACE_X @ Matrix.Rotation(lean, 4, 'Z')


# ============================================================ guscio
def sputnik():
    # ---------------- fuori ----------------
    r, col = fk.root('sputnik-fuori')
    P = fk.Part(1)
    dec = fk.Part(2)
    k = dict(dirt=False)
    # gradino lungo la facciata, fianco blu; scalini davanti alla porta
    gbox(P, -HW, HW, 0, FL, FZ - 0.6, FZ, BLUE, **k)
    gbox(P, -HW, HW, FL - 0.02, FL + 0.005, FZ - 0.62, FZ, (0.55, 0.55, 0.52), **k)  # bordo di cemento
    gbox(P, -HW, 0.3, 0, 0.2, FZ - 1.0, FZ - 0.6, STEP, **k)
    gbox(P, -HW, 0.3, 0, 0.1, FZ - 1.4, FZ - 1.0, STEP, **k)
    for zz in (FZ - 0.6, FZ - 1.0):  # spigoli consumati
        gbox(P, -HW, 0.3, 0.19 if zz == FZ - 0.6 else 0.09, 0.205 if zz == FZ - 0.6 else 0.105, zz - 0.04, zz, (0.6, 0.6, 0.57), **k)
    gcol('col_gradino', -HW, HW, 0, FL, FZ - 0.6, FZ, r, col)
    gcol('col_scalino1', -HW, 0.3, 0, 0.2, FZ - 1.0, FZ - 0.6, r, col)
    gcol('col_scalino2', -HW, 0.3, 0, 0.1, FZ - 1.4, FZ - 1.0, r, col)
    # muri di lamiera
    walls = [(-HW, HW, 0, H, HD - T, HD), (-HW, -HW + T, 0, H, FZ, HD), (HW - T, HW, 0, H, FZ, HD),
             (-HW, D0, 0, H, FZ, FZ + T), (D1, HW, 0, H, FZ, FZ + T), (D0, D1, FL + DOOR_H, H, FZ, FZ + T)]
    for i, w in enumerate(walls):
        gbox(P, *w, GREY, **k)
        gcol(f'col_muro{i}', *w, r, col)
    # lamiera ondulata: costole in rilievo (davanti non sopra vetrine e porta)
    free = lambda x: not (D0 - 0.75 < x < D1 + 0.75) and all(abs(x - w) > WIN_W / 2 + 0.1 for w in WINDOWS)
    x = -HW + 0.45
    while x < HW - 0.35:
        if free(x):
            gbox(P, x - 0.035, x + 0.035, FL, B0, FZ - 0.025, FZ, RIB, **k)
        x += 0.22
    for s in (-1, 1):
        z = FZ + 0.3
        while z < HD - 0.1:
            gbox(P, s * HW - 0.0 if s > 0 else -HW - 0.025, s * HW + 0.025 if s > 0 else -HW, 0.05, H - 0.05, z - 0.035, z + 0.035, RIB, **k)
            z += 0.22
    x = -HW + 0.2
    while x < HW:
        gbox(P, x - 0.035, x + 0.035, 0.05, H - 0.05, HD, HD + 0.025, RIB, **k)
        x += 0.22
    # macchie di ruggine in basso
    rr = P.rnd
    for i in range(18):
        x = rr.uniform(-HW + 0.3, HW - 0.3)
        if not free(x):
            continue
        h = rr.uniform(0.15, 0.6)
        dec.box(x - 0.05, x + 0.05, -FZ + 0.004, -FZ + 0.008, FL, FL + h, RUST, taper=0.6, **k)
    # tetto piatto col bordo
    gbox(P, -HW, HW, H, H + 0.15, FZ, HD, ROOF, **k)
    gcol('col_tetto', -HW, HW, H, H + 0.15, FZ, HD, r, col)
    # fascia blu dritta in alto, falda inclinata sotto, giro sui fianchi
    gbox(P, -HW - 0.1, HW + 0.1, B0, B1, FZ - 0.3, FZ, BLUE, **k)
    gbox(P, -HW - 0.1, HW + 0.1, B0 - 0.25 - 0.03, B0 - 0.25 + 0.03, FZ - 0.45 - 0.335, FZ - 0.45 + 0.335, BLUE, rot=(0.46 + math.pi / 2, 0, 0), **k) if False else \
        gbox(P, -HW - 0.1, HW + 0.1, B0 - 0.25 - 0.335, B0 - 0.25 + 0.335, FZ - 0.45 - 0.03, FZ - 0.45 + 0.03, BLUE, rot=(0.46, 0, 0), **k)
    x = -HW + 0.1
    while x < HW:
        gbox(P, x - 0.04, x + 0.04, B0 + 0.05, B1 - 0.05, FZ - 0.32, FZ - 0.3, BLUE_RIB, **k)
        x += 0.35
    for s in (-1, 1):
        cx = s * (HW - T / 2 + 0.05)
        gbox(P, cx - (T + 0.1) / 2, cx + (T + 0.1) / 2, H, B1, FZ - 0.3, HD, BLUE, **k)
        px = s * (HW - 0.1)
        gbox(P, px - 0.18, px + 0.18, FL, B0, FZ - 0.21, FZ + 0.05, BLUE, **k)
        gcol(f'col_pilastro{s}', px - 0.18, px + 0.18, FL, B0, FZ - 0.21, FZ + 0.05, r, col)
        gbox(P, s * (HW + 0.08) - 0.025, s * (HW + 0.08) + 0.025, FL, B1, FZ - 0.32, FZ + 0.02, TRIM, **k)
    gbox(P, -HW - 0.13, HW + 0.13, B1, B1 + 0.06, FZ - 0.32, FZ + 0.02, TRIM, **k)
    # grondaia e pluviale all'angolo destro
    gtube(P, (-HW - 0.05, H + 0.1, HD - 0.1), (-HW - 0.05, 0.1, HD - 0.1), 0.05, (0.5, 0.5, 0.52), seg=8, **k)
    P.make('guscio', r, col)
    if dec.bm.faces:
        dec.make('piatto_ruggine', r, col)

    # ---------------- dentro ----------------
    r2, col2 = fk.root('sputnik-dentro')
    I = fk.Part(3)
    G = fk.Part(4)
    gbox(I, -HW, HW, 0, FL, FZ, HD, TILE, **k)
    gcol('col_pavimento', -HW, HW, 0, FL, FZ, HD, r2, col2)
    x = -HW + T + 0.5
    while x < HW - T:
        gbox(G, x - 0.01, x + 0.01, FL, FL + 0.006, FZ + T, HD - T, GROUT, **k)
        x += 0.5
    z = FZ + T + 0.5
    while z < HD - T:
        gbox(G, -HW + T, HW - T, FL, FL + 0.006, z - 0.01, z + 0.01, GROUT, **k)
        z += 0.5
    # muri bianchi, zoccolo grigio, soffitto
    lin = [(-HW + T, HW - T, FL, H, HD - T - 0.02, HD - T), (-HW + T, D0, FL, H, FZ + T, FZ + T + 0.02),
           (D1, HW - T, FL, H, FZ + T, FZ + T + 0.02), (D0, D1, FL + DOOR_H, H, FZ + T, FZ + T + 0.02),
           (-HW + T, -HW + T + 0.02, FL, H, FZ + T, HD - T), (HW - T - 0.02, HW - T, FL, H, FZ + T, HD - T)]
    for w in lin:
        gbox(I, *w, INSIDE, **k)
    for w in [(-HW + T, HW - T, FL, FL + 0.15, HD - T - 0.035, HD - T - 0.02), (-HW + T + 0.02, -HW + T + 0.035, FL, FL + 0.15, FZ + T, HD - T),
              (HW - T - 0.035, HW - T - 0.02, FL, FL + 0.15, FZ + T, HD - T)]:
        gbox(I, *w, (0.45, 0.45, 0.47), **k)
    gbox(I, -HW + T, HW - T, H - 0.02, H, FZ + T, HD - T, INSIDE, **k)
    # da dentro: il retro dei cartelloni, acceso dal negozio
    L = fk.Part(5)
    for wx in WINDOWS:
        gbox(L, wx - (WIN_W - 0.2) / 2, wx + (WIN_W - 0.2) / 2, FL + 0.8 + 0.08, FL + 0.8 + 1.48, FZ + T + 0.02, FZ + T + 0.04, (0.85, 0.8, 0.6), **k)
    I.make('dentro', r2, col2)
    G.make('piatto_fughe', r2, col2)
    L.make('luce_cartelloni', r2, col2)

    # ---------------- chiuso (di notte) ----------------
    r3, col3 = fk.root('sputnik-chiuso')
    C = fk.Part(6)
    DZ = FZ
    gbox(C, DOOR_X - (DOOR_W - 0.12) / 2, DOOR_X + (DOOR_W - 0.12) / 2, FL + 0.03, FL + DOOR_H - 0.03, DZ - 0.03, DZ + 0.03, DOOR_BLUE, **k)
    for zz in (FL + 0.5, FL + 2.0):  # traverse
        gbox(C, DOOR_X - 0.62, DOOR_X + 0.62, zz - 0.05, zz + 0.05, DZ - 0.045, DZ - 0.03, (0.38, 0.6, 0.75), **k)
    gbox(C, DOOR_X - 0.45, DOOR_X + 0.45, FL + 1.1, FL + 2.0, DZ - 0.04, DZ - 0.03, GLASS_DARK, **k)
    gbox(C, DOOR_X - 0.25, DOOR_X + 0.25, FL + 1.22, FL + 1.48, DZ - 0.055, DZ - 0.045, (0.92, 0.9, 0.82), **k)
    text('scritta_chiuso', 'ЗАКРЫТО', 0.07, r3, col3, (0.7, 0.12, 0.1),
         Matrix.Translation((DOOR_X, FL + 1.32, DZ - 0.058)) @ Matrix.Rotation(math.pi, 4, 'Y'), extrude=0.002)
    gtube(C, (DOOR_X - 0.1, FL + 1.48, DZ - 0.05), (DOOR_X, FL + 1.62, DZ - 0.04), 0.004, (0.3, 0.3, 0.3), seg=4, **k)
    gtube(C, (DOOR_X + 0.1, FL + 1.48, DZ - 0.05), (DOOR_X, FL + 1.62, DZ - 0.04), 0.004, (0.3, 0.3, 0.3), seg=4, **k)
    gbox(C, DOOR_X - 0.53, DOOR_X - 0.47, FL + 0.95, FL + 1.05, DZ - 0.07, DZ - 0.03, (0.6, 0.6, 0.58), **k)
    # sbarra di ferro col lucchetto
    gbox(C, DOOR_X - 0.8, DOOR_X + 0.8, FL + 0.95, FL + 1.03, DZ - 0.1, DZ - 0.06, (0.32, 0.3, 0.3), **k)
    gbox(C, DOOR_X + 0.1, DOOR_X + 0.2, FL + 0.85, FL + 0.97, DZ - 0.13, DZ - 0.09, (0.7, 0.6, 0.25), **k)
    for x in (-4.5, -1.5, 1.5, 4.5):
        for z in (-0.8, 1.9):
            gbox(C, x - 0.3, x + 0.3, H - 0.05, H - 0.01, z - 0.3, z + 0.3, (0.55, 0.55, 0.52), **k)
    C.make('chiuso', r3, col3)
    return [r, r2, r3]


# ============================================================ pezzi del catalogo
def insegna():
    r, col = fk.root('insegna-sputnik')
    P = fk.Part(11)
    k = dict(dirt=False)
    gbox(P, 0, 0.06, 0, 0.42, -1.25, 1.25, SIGN_RED, **k)
    gbox(P, 0.06, 0.075, 0.0, 0.03, -1.27, 1.27, (0.55, 0.1, 0.08), **k)       # bordo
    gbox(P, 0.06, 0.075, 0.39, 0.42, -1.27, 1.27, (0.55, 0.1, 0.08), **k)
    for s in (-1, 1):
        gbox(P, 0.06, 0.075, 0.0, 0.42, s * 1.25 - 0.02, s * 1.25 + 0.02, (0.55, 0.1, 0.08), **k)
        gtube(P, (0.03, 0.45, s * 0.9), (-0.05, 0.6, s * 0.9), 0.012, (0.3, 0.3, 0.32), seg=5, **k)  # staffe
    for zz in (-0.9, 0.9):  # due lampadine a braccio
        gtube(P, (0.0, 0.5, zz), (0.25, 0.55, zz), 0.012, (0.3, 0.3, 0.32), seg=5, **k)
    P.make('insegna', r, col)
    lp = fk.Part(12)
    for zz in (-0.9, 0.9):
        lp.blob(0.27, -zz, 0.52, 0.05, 0.05, 0.035, (1, 0.95, 0.8), **k)
    lp.make('luce_lampadine', r, col)
    # la scritta, un filo in rilievo, che sale verso destra come a pennello
    text('scritta', 'СПУТНИК', 0.3, r, col, WHITE, face_x(0.07, 0.1, 0.0, 0.03), extrude=0.008)
    return [r]


def vetrina():
    roots = []
    Wd, Hd = 2.6, 1.9
    for i, v in enumerate(['carne', 'prodotti', 'gelati']):
        r, col = fk.root('vetrina-sputnik-' + v, x=i * 3.0)
        P = fk.Part(20 + i)
        k = dict(dirt=False)
        for s in (-1, 1):
            gbox(P, 0, 0.07, 0, Hd, s * Wd / 2 - 0.06, s * Wd / 2 + 0.06, WHITE, **k)
        for y in (0, Hd - 0.08, Hd * 0.82):
            gbox(P, 0, 0.07, y, y + 0.08, -Wd / 2, Wd / 2, WHITE, **k)
        gbox(P, 0, 0.07, 0.08, Hd * 0.82, -0.03, 0.03, WHITE, **k)
        gbox(P, 0.06, 0.12, -0.04, 0.02, -Wd / 2 - 0.05, Wd / 2 + 0.05, (0.8, 0.8, 0.78), **k)  # davanzale
        gbox(P, 0.01, 0.03, Hd * 0.82 + 0.08, Hd - 0.08, -Wd / 2 + 0.06, Wd / 2 - 0.06, GLASS_DARK, **k)
        P.make('telaio', r, col)
        ph = Hd * 0.82 - 0.08
        bg = (0.8, 0.72, 0.6) if v == 'carne' else (0.55, 0.65, 0.85) if v == 'gelati' else (0.95, 0.82, 0.35)
        L = fk.Part(30 + i)
        gbox(L, 0.01, 0.02, 0.08, ph, -Wd / 2 + 0.06, Wd / 2 - 0.06, bg, **k)

        def art(z, y, ry, rz, c, x=0.025):
            L.blob(x, -z, y, 0.008, rz, ry, c, seg=10, rings=6, **k)
        if v == 'carne':
            # salame affettato, prosciutto con l'osso, pagnotta, salsicce, pollo
            art(-0.8, 0.55, 0.22, 0.28, (0.7, 0.3, 0.25))
            for j in range(4):
                art(-0.55 + j * 0.06, 0.5, 0.08, 0.02, (0.85, 0.45, 0.4), x=0.03)
            art(-0.25, 0.95, 0.2, 0.28, (0.85, 0.55, 0.4))
            art(-0.05, 1.08, 0.04, 0.12, (0.95, 0.92, 0.85), x=0.03)
            art(0.45, 0.6, 0.24, 0.32, (0.6, 0.25, 0.2))
            art(0.85, 1.05, 0.16, 0.2, (0.9, 0.7, 0.45))
            for j in range(3):
                art(0.3 + j * 0.15, 1.15, 0.05, 0.07, (0.65, 0.3, 0.22), x=0.03)
            art(0.85, 0.45, 0.14, 0.2, (0.95, 0.85, 0.6))
        else:
            text('luce_scritta_' + v, 'ПРОДУКТЫ', 0.22, r, col, (0.12, 0.2, 0.55), face_x(0.03, 1.0, 0.0, 0.1), extrude=0.003)
            if v == 'prodotti':
                for z, y, rad, c in [(-0.7, 0.42, 0.2, (0.25, 0.6, 0.25)), (-0.3, 0.36, 0.18, (0.85, 0.2, 0.15)),
                                     (0.1, 0.46, 0.22, (0.3, 0.65, 0.3)), (0.55, 0.38, 0.17, (0.95, 0.6, 0.15)),
                                     (0.9, 0.46, 0.15, (0.85, 0.2, 0.15))]:
                    art(z, y, rad, rad, c)
                    art(z + 0.03, y + rad * 0.8, 0.03, 0.05, (0.2, 0.45, 0.15), x=0.03)  # foglia
            else:
                art(0.75, 0.5, 0.3, 0.2, (0.1, 0.1, 0.14))
                art(0.75, 0.45, 0.2, 0.13, WHITE, x=0.03)
                art(0.75, 0.85, 0.12, 0.12, (0.1, 0.1, 0.14))
                art(0.72, 0.86, 0.03, 0.03, WHITE, x=0.033)
                art(0.75, 0.8, 0.02, 0.04, (0.95, 0.6, 0.1), x=0.034)
                for z in (-0.8, -0.2):
                    art(z, 0.6, 0.16, 0.16, (0.95, 0.85, 0.9))
                    art(z, 0.75, 0.1, 0.1, (0.75, 0.45, 0.3), x=0.03)
                    art(z, 0.35, 0.08, 0.16, (0.85, 0.6, 0.3))
        L.make('luce_cartellone', r, col)
        roots.append(r)
    return roots


def porta():
    r, col = fk.root('porta-sputnik')
    P = fk.Part(40)
    k = dict(dirt=False)
    O = 0.7
    for s in (-1, 1):
        gbox(P, 0, 0.08, 0, 2.3, s * O if s > 0 else s * (O + 0.62), s * (O + 0.62) if s > 0 else s * O, WHITE, **k)
        a, b = sorted((s * (O + 0.62), s * (O + 0.68)))
        gbox(P, 0, 0.09, 0, 2.3, a, b, (0.75, 0.75, 0.72), **k)
        a, b = sorted((s * O - 0.04, s * O + 0.04))
        gbox(P, -0.02, 0.09, 0, 2.3, a, b, WHITE, **k)
        # pannelli bugnati
        for y0, y1 in ((0.15, 1.0), (1.15, 2.15)):
            a, b = sorted((s * (O + 0.08), s * (O + 0.54)))
            gbox(P, 0.08, 0.095, y0, y1, a, b, (0.82, 0.82, 0.8), **k)
    gbox(P, 0.085, 0.09, 1.35, 1.55, -O - 0.3, -O - 0.1, RED, **k)        # cartello degli orari
    gbox(P, 0.09, 0.095, 1.37, 1.53, -O - 0.28, -O - 0.12, (0.95, 0.93, 0.85), **k)
    gbox(P, -0.02, 0.09, 2.3, 2.75, -O - 0.68, O + 0.68, WHITE, **k)
    for z in (-1, 0, 1):
        gbox(P, 0.06, 0.095, 2.36, 2.69, z * 0.45 - 0.2, z * 0.45 + 0.2, GLASS_DARK, **k)
    # l'anta aperta contro il muro di dentro: telaio azzurro, vetro, maniglia, campanello sopra
    gbox(P, -0.33, -0.28, 0.02, 2.26, O + 0.04, O + 1.4, (0.3, 0.62, 0.8), **k)
    gbox(P, -0.345, -0.33, 1.1, 2.0, O + 0.2, O + 1.24, (0.85, 0.9, 0.95), **k)
    gbox(P, -0.36, -0.33, 0.95, 1.05, O + 1.25, O + 1.32, CHROME, **k)
    gcyl(P, -0.15, O + 0.05, 2.22, 2.26, 0.05, (0.85, 0.7, 0.25), seg=10, **k)  # campanello
    P.make('porta', r, col)
    return [r]


def ringhiera():
    roots = []
    for i, L in enumerate([2.2, 1.2]):
        r, col = fk.root(f'ringhiera-rossa-{L}', x=i * 3)
        P = fk.Part(50 + i)
        k = dict(dirt=False)
        Hh = 0.95
        for s in (-1, 1):
            z = s * (L / 2 - 0.03)
            gcyl(P, 0, z, 0, Hh, 0.025, RED, seg=8, **k)
            gcyl(P, 0, z, 0, 0.02, 0.05, (0.4, 0.4, 0.4), seg=8, **k)   # piastra a terra
            P.blob(0, -z, Hh + 0.01, 0.03, 0.03, 0.02, RED, **k)
        for y in (0.12, Hh):
            gtube(P, (0, y, -L / 2), (0, y, L / 2), 0.02, RED, seg=8, **k)
        n = max(1, round(L / 0.5))
        step = L / n
        for j in range(n):
            z0 = -L / 2 + step * j
            a, b = ((0, 0.12, z0), (0, Hh, z0 + step)) if j % 2 == 0 else ((0, Hh, z0), (0, 0.12, z0 + step))
            gtube(P, a, b, 0.012, RED, seg=6, **k)
        # vernice saltata qua e là
        rr = P.rnd
        for j in range(4):
            z = rr.uniform(-L / 2, L / 2)
            P.blob(0.0, -z, Hh + 0.005, 0.022, 0.03, 0.022, RUST, **k)
        P.make('ringhiera', r, col)
        roots.append(r)
    return roots


def banco_frigo():
    r, col = fk.root('banco-frigo')
    P = fk.Part(60)
    k = dict(dirt=False)
    gbox(P, -0.45, 0.45, 0, 0.12, -1, 1, (0.25, 0.08, 0.06), **k)
    gbox(P, -0.2, 0.42, 0.12, 0.78, -1, 1, RED, **k)
    for z in (-0.6, 0, 0.6):  # griglie del motore
        for j in range(4):
            gbox(P, 0.42, 0.43, 0.2 + j * 0.04, 0.22 + j * 0.04, z - 0.2, z + 0.2, (0.3, 0.06, 0.05), **k)
    gbox(P, -0.45, -0.2, 0.12, 0.9, -1, 1, (0.82, 0.82, 0.8), **k)
    gbox(P, -0.2, 0.42, 0.78, 0.84, -1, 1, (0.75, 0.76, 0.74), **k)
    gbox(P, 0.38, 0.44, 0.84, 0.88, -1, 1, CHROME, **k)
    for s in (-1, 1):
        gbox(P, -0.45, 0.43, 0.84, 1.29, s - 0.02, s + 0.02, (0.8, 0.8, 0.78), **k)
    gbox(P, -0.25, 0.25, 1.26, 1.29, -1, 1, (0.72, 0.84, 0.88), **k)
    # cartellini dei prezzi
    for z in (-0.7, -0.2, 0.3, 0.8):
        gbox(P, 0.43, 0.44, 0.8, 0.86, z - 0.06, z + 0.06, (0.95, 0.93, 0.85), **k)
    P.make('banco', r, col)
    V = fk.Part(61)
    gbox(V, 0.33 - 0.01, 0.33 + 0.01, 1.05 - 0.24, 1.05 + 0.24, -0.99, 0.99, (0.72, 0.84, 0.88), rot=(0, 0, 0.45), **k)
    V.make('vetro_banco', r, col)
    Lp = fk.Part(62)
    gbox(Lp, -0.2, 0.2, 1.24, 1.26, -0.95, 0.95, (1, 0.98, 0.9), **k)
    Lp.make('luce_banco', r, col)
    gcol('col_banco', -0.45, 0.45, 0, 1.3, -1, 1, r, col)
    return [r]


def scaffale():
    roots = []
    WOOD = (0.62, 0.22, 0.14)
    for i, v in enumerate(['alto', 'basso']):
        r, col = fk.root('scaffale-alimentari-' + v, x=i * 3)
        P = fk.Part(70 + i)
        k = dict(dirt=False)
        low = v == 'basso'
        if low:
            for z in (-1.2, 1.2):
                gbox(P, -0.17, 0.17, 0, 0.95, z - 0.02, z + 0.02, WOOD, **k)
            gbox(P, -0.18, 0.18, 0.92, 0.96, -1.22, 1.22, WOOD, **k)
            gbox(P, -0.17, -0.15, 0, 0.92, -1.2, 1.2, (0.86, 0.86, 0.84), **k)
            gbox(P, -0.17, 0.17, 0, 0.05, -1.2, 1.2, (0.3, 0.1, 0.07), **k)  # zoccolo
        else:
            for z in (-1.18, 0, 1.18):
                gbox(P, -0.17, -0.14, 0.0, 2.3, z - 0.02, z + 0.02, (0.7, 0.7, 0.68), **k)
            gbox(P, -0.17, -0.155, 0.4, 2.3, -1.2, 1.2, (0.8, 0.8, 0.78), **k)  # schienale forato
            for yy in range(5):
                for zz in range(-10, 11):
                    gbox(P, -0.156, -0.154, 0.6 + yy * 0.4, 0.62 + yy * 0.4, zz * 0.11 - 0.01, zz * 0.11 + 0.01, (0.6, 0.6, 0.58), **k)
            gbox(P, -0.17, 0.17, 0, 0.4, -1.2, 1.2, WOOD, **k)  # base chiusa
            gbox(P, -0.17, 0.2, 2.3, 2.45, -1.22, 1.22, WOOD, **k)  # cimasa
        for s in range(2 if low else 5):
            y = (0.06 + s * 0.42) if low else (0.45 + s * 0.42)
            gbox(P, -0.17, 0.17, y, y + 0.03, -1.2, 1.2, WOOD, **k)
            gbox(P, 0.17, 0.185, y - 0.02, y + 0.03, -1.2, 1.2, (0.92, 0.9, 0.82), **k)  # bordino coi prezzi
        P.make('scaffale', r, col)
        if low:
            gcol('col_scaffale', -0.18, 0.18, 0, 0.96, -1.22, 1.22, r, col)
        else:
            gcol('col_scaffale', -0.175, 0.175, 0, 2.3, -1.2, 1.2, r, col)
        roots.append(r)
    return roots


def cassa():
    r, col = fk.root('cassa-bilancia')
    P = fk.Part(80)
    k = dict(dirt=False)
    gbox(P, -0.3, 0.3, 0, 0.92, -1.2, 1.2, WHITE, **k)
    gbox(P, 0.3, 0.31, 0.05, 0.2, -1.2, 1.2, RED, **k)
    for z in (-0.6, 0.6):  # pannelli
        gbox(P, 0.3, 0.31, 0.3, 0.85, z - 0.5, z + 0.5, (0.85, 0.85, 0.82), **k)
    gbox(P, -0.34, 0.34, 0.92, 0.96, -1.22, 1.22, (0.82, 0.82, 0.8), **k)
    # bilancia
    gbox(P, -0.12, 0.18, 0.96, 1.04, -0.55, -0.25, (0.85, 0.85, 0.83), **k)
    gcyl(P, 0.03, -0.4, 1.04, 1.06, 0.15, CHROME, seg=14, **k)
    gbox(P, -0.05, 0.05, 1.04, 1.3, -0.42, -0.38, (0.85, 0.85, 0.83), **k)
    gbox(P, -0.06, 0.06, 1.3, 1.42, -0.52, -0.28, (0.25, 0.25, 0.27), **k)
    # registratore di cassa: corpo, tasti, cassetto, rotolo di carta
    gbox(P, -0.25, 0.05, 0.96, 1.08, 0.3, 0.7, (0.25, 0.25, 0.27), **k)
    gbox(P, -0.24, 0.02, 1.08, 1.22, 0.33, 0.67, (0.3, 0.3, 0.32), rot=(0, 0, 0.3), **k)
    for a in range(4):
        for b in range(4):
            gbox(P, -0.03 - a * 0.05, -0.0 - a * 0.05, 1.13 + a * 0.015, 1.15 + a * 0.015, 0.37 + b * 0.08, 0.42 + b * 0.08,
                 (0.85, 0.83, 0.78) if (a + b) % 3 else (0.8, 0.2, 0.15), **k)
    gcyl(P, -0.2, 0.5, 1.22, 1.3, 0.03, (0.95, 0.95, 0.92), seg=8, **k)
    gbox(P, 0.05, 0.07, 0.96, 1.07, 0.32, 0.68, (0.2, 0.2, 0.22), **k)
    # abaco di legno e un piattino per gli spiccioli
    gbox(P, -0.2, 0.1, 0.96, 1.0, 0.85, 1.15, (0.55, 0.35, 0.2), **k)
    for j in range(5):
        gtube(P, (-0.18 + j * 0.07, 1.0, 0.87), (-0.18 + j * 0.07, 1.0, 1.13), 0.005, (0.4, 0.3, 0.2), seg=4, **k)
        for b in range(4):
            P.blob(-0.18 + j * 0.07, -(0.9 + b * 0.06), 1.0, 0.012, 0.015, 0.012, (0.9, 0.85, 0.6) if b % 2 else (0.2, 0.2, 0.2), seg=6, rings=3, **k)
    gcyl(P, 0.2, 0.1, 0.96, 0.975, 0.07, (0.8, 0.75, 0.6), seg=12, **k)
    P.make('cassa', r, col)
    gl = fk.Part(81)
    gbox(gl, 0.06, 0.065, 1.32, 1.4, -0.47, -0.33, (0.4, 0.95, 0.45), **k)
    gl.make('luce_quadrante', r, col)
    gcol('col_cassa', -0.34, 0.34, 0, 0.96, -1.22, 1.22, r, col)
    return [r]


def plafoniera():
    r, col = fk.root('plafoniera')
    P = fk.Part(90)
    k = dict(dirt=False)
    gbox(P, -0.32, 0.32, -0.05, 0, -0.32, 0.32, WHITE, **k)
    for s in (-1, 1):
        gbox(P, s * 0.3 - 0.01, s * 0.3 + 0.01, -0.07, -0.05, -0.3, 0.3, (0.8, 0.8, 0.78), **k)
        gbox(P, -0.3, 0.3, -0.07, -0.05, s * 0.3 - 0.01, s * 0.3 + 0.01, (0.8, 0.8, 0.78), **k)
    P.make('plafoniera', r, col)
    L = fk.Part(91)
    gbox(L, -0.28, 0.28, -0.06, -0.05, -0.28, 0.28, LAMP, **k)
    L.make('luce_plafoniera', r, col)
    # qualche moscerino morto dentro, si vede in controluce
    D = fk.Part(92)
    rr = D.rnd
    for j in range(5):
        D.blob(rr.uniform(-0.2, 0.2), rr.uniform(-0.2, 0.2), -0.062, 0.008, 0.006, 0.002, (0.15, 0.12, 0.1), seg=5, rings=3, **k)
    D.make('piatto_moscerini', r, col)
    return [r]


def aiuola():
    r, col = fk.root('aiuola-sassi')
    P = fk.Part(100)
    k = dict(dirt=False)
    STONE = (0.86, 0.85, 0.8)
    GREEN = (0.3, 0.5, 0.22)
    gbox(P, -0.32, 0.32, 0, 0.18, -2, 2, (0.33, 0.25, 0.18), **k)
    rr = P.rnd
    for i in range(46):
        z = -2 + (i % 23) * (4 / 22)
        x = 0.33 if i < 23 else -0.33
        rad = 0.08 + rr.uniform(0, 0.04)
        P.blob(x, -z, 0.1 + rr.uniform(0, 0.1), rad, rad, rad * 0.8, STONE, seg=7, rings=4, jitter=0.012)
    for i in range(12):
        x = rr.uniform(-0.2, 0.2)
        z = -1.8 + i * 0.32
        P.blob(x, -z, 0.26, 0.1, 0.1, 0.12, GREEN, seg=8, rings=5, jitter=0.02)
        for j in range(3):  # fiorellini
            P.blob(x + rr.uniform(-0.08, 0.08), -z + rr.uniform(-0.08, 0.08), 0.36, 0.02, 0.02, 0.015,
                   rr.choice([(0.95, 0.85, 0.2), (0.9, 0.3, 0.3), (0.95, 0.95, 0.9)]), seg=6, rings=3, **k)
    for z in (2.4, 2.9):
        gcyl(P, 0, z, 0, 0.22, 0.18, STONE, r1=0.14, seg=12, **k)
        P.blob(0, -z, 0.26, 0.14, 0.14, 0.08, GREEN, seg=8, rings=5, jitter=0.02)
    P.make('aiuola', r, col)
    gcol('col_aiuola', -0.4, 0.4, 0, 0.24, -2.5, 2.5, r, col)
    return [r]


ASSETS = {
    'sputnik': sputnik, 'insegna-sputnik': insegna, 'vetrina-sputnik': vetrina, 'porta-sputnik': porta,
    'ringhiera-rossa': ringhiera, 'banco-frigo': banco_frigo, 'scaffale-alimentari': scaffale,
    'cassa-bilancia': cassa, 'plafoniera': plafoniera, 'aiuola-sassi': aiuola,
}


def run(base, only=None):
    import logging, os
    logging.disable(logging.INFO)
    out = {}
    for aid, fn in ASSETS.items():
        if only and aid not in only:
            continue
        builtins.fk_new()
        roots = fn()
        fk.lay_out()
        out[aid] = fk.export_all(os.path.join(base, aid), aid)
    return out
