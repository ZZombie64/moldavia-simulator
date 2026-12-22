# Lo Sputnik, il minimarket sul viale, e i suoi pezzi (catalogo `negozi`), fatti con fredkit.
# Misure e colori come in client/src/world/city/market.ts e catalog/negozi/negozi.ts.
# In questo file si scrive in coordinate del gioco: x, y su, z (il gioco); in Blender z del gioco = -Y.
import bpy, bmesh, math, builtins, sys
from mathutils import Matrix, Vector
fk = builtins.fk


def det():
    """i dettagli del 22 dicembre (dettagli.py); importato qui perché altri script importano solo questo file"""
    import dettagli
    return dettagli


S = sys.modules[__name__]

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
    # la plastilina gonfia le facce di un centimetro: il muro di fuori finisce 3 cm prima, il bianco di dentro ci entra
    G3 = 0.03
    seen = [(-HW, HW, 0, H, HD - T + G3, HD), (-HW, -HW + T - G3, 0, H, FZ, HD), (HW - T + G3, HW, 0, H, FZ, HD),
            (-HW, D0, 0, H, FZ, FZ + T - G3), (D1, HW, 0, H, FZ, FZ + T - G3), (D0, D1, FL + DOOR_H, H, FZ, FZ + T - G3)]
    for i, w in enumerate(walls):
        gbox(P, *seen[i], GREY, **k)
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
    gbox(P, -HW, HW, H + G3, H + 0.15, FZ, HD, ROOF, **k)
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
    fuori_dettagli(P, dec, r, col)
    det().fuori(S, P, dec, r, col)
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
    lin = [(-HW + T, HW - T, FL, H, HD - T - 0.02, HD - T + 0.03), (-HW + T, D0, FL, H, FZ + T - 0.03, FZ + T + 0.02),
           (D1, HW - T, FL, H, FZ + T - 0.03, FZ + T + 0.02), (D0, D1, FL + DOOR_H, H, FZ + T - 0.03, FZ + T + 0.02),
           (-HW + T - 0.03, -HW + T + 0.02, FL, H, FZ + T, HD - T), (HW - T - 0.02, HW - T + 0.03, FL, H, FZ + T, HD - T)]
    for w in lin:
        gbox(I, *w, INSIDE, **k)
    for w in [(-HW + T, HW - T, FL, FL + 0.15, HD - T - 0.035, HD - T - 0.02), (-HW + T + 0.02, -HW + T + 0.035, FL, FL + 0.15, FZ + T, HD - T),
              (HW - T - 0.035, HW - T - 0.02, FL, FL + 0.15, FZ + T, HD - T)]:
        gbox(I, *w, (0.45, 0.45, 0.47), **k)
    gbox(I, -HW + T, HW - T, H - 0.02, H + 0.03, FZ + T, HD - T, INSIDE, **k)
    # da dentro: il retro dei cartelloni, acceso dal negozio
    L = fk.Part(5)
    for wx in WINDOWS:
        gbox(L, wx - (WIN_W - 0.2) / 2, wx + (WIN_W - 0.2) / 2, FL + 0.8 + 0.08, FL + 0.8 + 1.48, FZ + T + 0.02, FZ + T + 0.04, (0.85, 0.8, 0.6), **k)
    dentro_dettagli(I, r2, col2)
    det().dentro(S, I, r2, col2)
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
    gbox(C, DOOR_X - 0.25, DOOR_X + 0.25, FL + 1.22, FL + 1.48, DZ - 0.065, DZ - 0.04, (0.92, 0.9, 0.82), **k)
    text('scritta_chiuso', 'ЗАКРЫТО', 0.07, r3, col3, (0.7, 0.12, 0.1),
         Matrix.Translation((DOOR_X, FL + 1.32, DZ - 0.082)) @ Matrix.Rotation(math.pi, 4, 'Y'), extrude=0.002)
    gtube(C, (DOOR_X - 0.1, FL + 1.48, DZ - 0.05), (DOOR_X, FL + 1.62, DZ - 0.04), 0.004, (0.3, 0.3, 0.3), seg=4, **k)
    gtube(C, (DOOR_X + 0.1, FL + 1.48, DZ - 0.05), (DOOR_X, FL + 1.62, DZ - 0.04), 0.004, (0.3, 0.3, 0.3), seg=4, **k)
    gbox(C, DOOR_X - 0.53, DOOR_X - 0.47, FL + 0.95, FL + 1.05, DZ - 0.07, DZ - 0.03, (0.6, 0.6, 0.58), **k)
    # sbarra di ferro col lucchetto
    gbox(C, DOOR_X - 0.8, DOOR_X + 0.8, FL + 0.95, FL + 1.03, DZ - 0.1, DZ - 0.06, (0.32, 0.3, 0.3), **k)
    gbox(C, DOOR_X + 0.1, DOOR_X + 0.2, FL + 0.85, FL + 0.97, DZ - 0.13, DZ - 0.09, (0.7, 0.6, 0.25), **k)
    for x in (-4.5, -1.5, 1.5, 4.5):
        for z in (-0.8, 1.9):
            gbox(C, x - 0.3, x + 0.3, H - 0.05, H - 0.01, z - 0.3, z + 0.3, (0.55, 0.55, 0.52), **k)
    det().chiuso(S, C, r3, col3)
    C.make('chiuso', r3, col3)
    return [r, r2, r3]


BACK_DOOR_X = -4.5  # la porta di servizio sul retro, dietro la tenda di strisce di dentro
STEEL = (0.4, 0.42, 0.4)
CABLE = (0.12, 0.12, 0.13)


def fuori_dettagli(P, dec, r, col):
    """quello che si vede girando attorno: retro, fianchi, tetto"""
    k = dict(dirt=False)
    BZ = HD + 0.03  # davanti al retro, sopra le costole
    # ---- retro: porta di servizio di ferro con la sbarra, il lucchetto, la lampada a gabbia e lo scalino ----
    bx = BACK_DOOR_X
    gbox(P, bx - 0.55, bx + 0.55, 0, 2.25, HD, BZ + 0.04, (0.35, 0.36, 0.34), **k)          # telaio
    gbox(P, bx - 0.47, bx + 0.47, 0.15, 2.17, BZ + 0.04, BZ + 0.07, (0.36, 0.46, 0.4), **k)  # anta verde scuro
    for y in (0.55, 1.75):
        gbox(P, bx - 0.45, bx + 0.45, y - 0.04, y + 0.04, BZ + 0.07, BZ + 0.085, (0.3, 0.4, 0.34), **k)
    gbox(P, bx - 0.68, bx + 0.68, 1.08, 1.16, BZ + 0.09, BZ + 0.13, STEEL, **k)               # sbarra
    for s in (-1, 1):
        gbox(P, bx + s * 0.62 - 0.04, bx + s * 0.62 + 0.04, 1.0, 1.24, BZ + 0.04, BZ + 0.14, STEEL, **k)
    gbox(P, bx + 0.2, bx + 0.3, 0.96, 1.08, BZ + 0.12, BZ + 0.16, (0.7, 0.6, 0.25), **k)    # lucchetto
    gbox(P, bx - 0.7, bx + 0.7, 0, 0.15, HD, HD + 0.45, STEP, **k)                          # scalino
    gcol('col_scalino_retro', bx - 0.7, bx + 0.7, 0, 0.15, HD, HD + 0.45, r, col)
    gtube(P, (bx, 2.45, BZ), (bx, 2.45, BZ + 0.22), 0.015, STEEL, seg=5, **k)               # braccio della lampada
    gcyl(P, bx, -(BZ + 0.25), 2.38, 2.48, 0.08, STEEL, r1=0.05, seg=8, **k)
    for a in range(4):                                                                       # gabbia
        an = a * math.pi / 2 + 0.4
        gtube(P, (bx + 0.07 * math.cos(an), 2.38, BZ + 0.25 + 0.07 * math.sin(an)),
              (bx + 0.05 * math.cos(an), 2.24, BZ + 0.25 + 0.05 * math.sin(an)), 0.005, STEEL, seg=4, **k)
    Lr = fk.Part(7)
    Lr.blob(bx, -(BZ + 0.25), 2.32, 0.045, 0.045, 0.055, (1, 0.9, 0.65), **k)
    Lr.make('luce_retro', r, col)
    # ---- retro: contatore della luce col vetrino, i cavi che salgono al tetto ----
    mx = 5.4
    gbox(P, mx - 0.22, mx + 0.22, 1.5, 2.1, HD, BZ + 0.14, (0.55, 0.56, 0.54), **k)
    gbox(P, mx - 0.12, mx + 0.12, 1.75, 1.95, BZ + 0.14, BZ + 0.15, GLASS_DARK, **k)
    gbox(P, mx - 0.07, mx + 0.07, 1.8, 1.84, BZ + 0.15, BZ + 0.155, (0.9, 0.88, 0.8), **k)
    for dx in (-0.1, 0.0, 0.1):
        gtube(P, (mx + dx, 2.1, BZ + 0.06), (mx + dx * 1.5, H + 0.2, BZ + 0.06), 0.012, CABLE, seg=4, **k)
        gtube(P, (mx + dx * 1.5, H + 0.2, BZ + 0.06), (mx + dx * 1.5, H + 0.2, HD - 0.3), 0.012, CABLE, seg=4, **k)
    # grondaia lungo il retro, dentro il pluviale dell'angolo
    gtube(P, (-HW - 0.05, H + 0.08, HD + 0.08), (HW, H + 0.08, HD + 0.08), 0.06, (0.5, 0.5, 0.52), seg=8, **k)
    for x in (-5.0, -1.0, 3.0, 6.5):  # staffe del pluviale e della grondaia
        gbox(P, x - 0.02, x + 0.02, H - 0.02, H + 0.1, HD, HD + 0.14, STEEL, **k)
    for y in (0.8, 2.0):
        gbox(P, -HW - 0.1, -HW, y - 0.02, y + 0.02, HD - 0.12, HD - 0.08, STEEL, **k)
    # la scritta col pennarello sul retro
    text('piatto_scritta_retro', 'ЗДЕСЬ БЫЛ ВАСЯ', 0.3, r, col, (0.5, 0.12, 0.12),
         Matrix.Translation((1.2, 1.3, BZ)) @ Matrix.Rotation(0.05, 4, 'Z'), extrude=0.0)
    # ---- fianco destro (+x): il motore del frigo appeso al muro, con la ventola e la macchia sotto ----
    cx, cz, cy = HW + 0.03, 2.4, 2.0
    for dz in (-0.35, 0.35):
        gtube(P, (cx, cy - 0.3, cz + dz), (cx + 0.55, cy - 0.3, cz + dz), 0.02, STEEL, seg=4, **k)
        gtube(P, (cx, cy + 0.1, cz + dz), (cx + 0.5, cy - 0.3, cz + dz), 0.015, STEEL, seg=4, **k)
    gbox(P, cx + 0.05, cx + 0.55, cy - 0.28, cy + 0.32, cz - 0.48, cz + 0.48, (0.82, 0.82, 0.78), **k)
    gtube(P, (cx + 0.55, cy + 0.02, cz), (cx + 0.565, cy + 0.02, cz), 0.25, (0.15, 0.15, 0.16), seg=16, **k)
    for a in (0.3, 0.3 + math.pi / 2):  # la croce della griglia e le pale dietro
        gbox(P, cx + 0.565, cx + 0.575, cy + 0.02 - 0.01, cy + 0.02 + 0.01, cz - 0.25, cz + 0.25, STEEL, rot=(a, 0, 0), **k)
    for a in range(3):
        gbox(P, cx + 0.556, cx + 0.56, cy + 0.02 - 0.06, cy + 0.02 + 0.06, cz - 0.02, cz + 0.18, (0.5, 0.5, 0.5),
             rot=(a * 2.1, 0, 0), **k)
    for j in range(6):  # alette di lato
        gbox(P, cx + 0.1 + j * 0.07, cx + 0.12 + j * 0.07, cy - 0.25, cy + 0.29, cz + 0.48, cz + 0.49, (0.65, 0.65, 0.62), **k)
    gtube(P, (cx + 0.1, cy - 0.28, cz - 0.3), (cx + 0.02, cy - 0.28, cz - 0.3), 0.015, (0.7, 0.5, 0.3), seg=4, **k)
    gtube(P, (cx + 0.3, cy - 0.28, cz), (cx + 0.3, cy - 0.6, cz), 0.008, (0.2, 0.2, 0.2), seg=4, **k)  # tubicino dell'acqua
    gbox(dec, HW + 0.026, HW + 0.03, FL, cy - 0.6, cz - 0.08, cz + 0.08, (0.48, 0.44, 0.4), taper=0.5, **k)
    # ---- fianco sinistro (−x): manifesti incollati e strappati ----
    rr = P.rnd
    papers = [(0.4, 1.5, 0.5, 0.7, (0.92, 0.9, 0.82)), (1.1, 1.35, 0.45, 0.6, (0.95, 0.85, 0.5)),
              (0.9, 1.95, 0.35, 0.45, (0.85, 0.88, 0.95)), (1.7, 1.6, 0.5, 0.65, (0.92, 0.9, 0.82)),
              (2.3, 1.4, 0.3, 0.4, (0.95, 0.75, 0.75))]
    for i, (z, y, w, h, c) in enumerate(papers):
        gbox(dec, -HW - 0.032 - i * 0.001, -HW - 0.027, y - h / 2, y + h / 2, z - w / 2, z + w / 2, c,
             rot=(rr.uniform(-0.08, 0.08), 0, 0), **k)
    for i, (z, y, line) in enumerate([(0.4, 1.7, 'ПРОДАМ'), (1.7, 1.8, 'КУПЛЮ'), (0.4, 1.55, 'ГАРАЖ')]):
        text(f'piatto_manifesto{i}', line, 0.08 if i < 2 else 0.06, r, col, (0.1, 0.1, 0.12),
             Matrix.Translation((-HW - 0.036, y, z)) @ Matrix.Rotation(-math.pi / 2, 4, 'Y'), extrude=0.0)
    for j in range(5):  # le strisce coi numeri da strappare
        gbox(dec, -HW - 0.036, -HW - 0.033, 1.12, 1.24, 0.22 + j * 0.08, 0.28 + j * 0.08, (0.92, 0.9, 0.82), **k)
    # numero civico sul pilastro destro
    px = HW - 0.1
    gbox(P, px - 0.14, px + 0.14, 2.45, 2.65, FZ - 0.225, FZ - 0.21, WHITE, **k)
    text('piatto_civico', '17', 0.15, r, col, (0.1, 0.1, 0.12),
         Matrix.Translation((px, 2.49, FZ - 0.227)) @ Matrix.Rotation(math.pi, 4, 'Y'), extrude=0.0)
    # ---- tetto: toppe di catrame, sfiato, antenna della televisione coi tiranti, botola ----
    TY = H + 0.15
    for i in range(7):
        x, z = rr.uniform(-HW + 1, HW - 1), rr.uniform(FZ + 0.6, HD - 0.6)
        gbox(dec, x - rr.uniform(0.3, 0.8), x + rr.uniform(0.3, 0.8), TY, TY + 0.004, z - rr.uniform(0.2, 0.6),
             z + rr.uniform(0.2, 0.6), (0.15, 0.15, 0.15), rot=(0, rr.uniform(0, 3), 0), **k)
    gcyl(P, 3.0, 2.0, TY, TY + 0.55, 0.07, STEEL, seg=8, **k)
    gcyl(P, 3.0, 2.0, TY + 0.55, TY + 0.68, 0.14, (0.5, 0.5, 0.5), r1=0.01, seg=8, **k)
    gbox(P, -1.4, -0.6, TY, TY + 0.25, 1.2, 2.0, (0.45, 0.45, 0.43), **k)
    gbox(P, -1.45, -0.55, TY + 0.25, TY + 0.29, 1.15, 2.05, (0.38, 0.38, 0.36), **k)
    ax, az = -5.0, 2.6
    gtube(P, (ax, TY, az), (ax, TY + 2.4, az), 0.022, STEEL, seg=6, **k)
    for j, w in enumerate((1.0, 0.8, 0.6, 0.45)):
        y = TY + 2.3 - j * 0.22
        gtube(P, (ax - w / 2, y, az), (ax + w / 2, y, az), 0.008, STEEL, seg=4, **k)
    gtube(P, (ax, TY + 2.3, az - 0.5), (ax, TY + 2.3, az + 0.4), 0.01, STEEL, seg=4, **k)
    for dx, dz in ((-1.0, -0.8), (1.0, -0.8), (0.0, 1.0)):
        gtube(P, (ax, TY + 1.6, az), (ax + dx, TY, az + dz), 0.004, CABLE, seg=3, **k)
    gtube(P, (ax, TY + 1.2, az), (ax + 0.3, TY + 0.02, az + 1.0), 0.008, CABLE, seg=4, **k)  # cavo dell'antenna


def dentro_dettagli(I, r, col):
    """dentro: orologio, calendario, regolamento, estintore, la tenda di strisce, carta moschicida, canaline"""
    k = dict(dirt=False)
    BK = HD - T - 0.02   # faccia del muro di fondo
    LF = -HW + T + 0.02  # faccia del muro sinistro (−x)
    FR = FZ + T + 0.02   # faccia della facciata, dentro
    # orologio sopra gli scaffali di fondo
    ox, oy = 1.8, 2.95
    gtube(I, (ox, oy, BK), (ox, oy, BK - 0.05), 0.2, (0.3, 0.3, 0.32), seg=20, **k)
    gtube(I, (ox, oy, BK - 0.05), (ox, oy, BK - 0.055), 0.17, WHITE, seg=20, **k)
    for i in range(12):
        a = i * math.pi / 6
        gbox(I, ox + 0.15 * math.sin(a) - 0.008, ox + 0.15 * math.sin(a) + 0.008, oy + 0.15 * math.cos(a) - 0.008,
             oy + 0.15 * math.cos(a) + 0.008, BK - 0.06, BK - 0.055, (0.1, 0.1, 0.1), **k)
    for a, L, w in ((2.3, 0.08, 0.012), (0.6, 0.13, 0.008)):  # le lancette, ferme sulle cinque meno venti
        c, s = math.cos(a), math.sin(a)
        mxp, myp = ox + s * L / 2, oy + c * L / 2
        gbox(I, mxp - w, mxp + w, myp - L / 2, myp + L / 2, BK - 0.065, BK - 0.06, (0.1, 0.1, 0.1), rot=(0, 0, -a), **k)
    # calendario sul muro sinistro, sopra gli scaffali, dietro Filipp
    gbox(I, LF, LF + 0.006, 2.6, 3.25, -1.25, -0.75, (0.95, 0.93, 0.88), **k)
    gbox(I, LF + 0.006, LF + 0.008, 2.95, 3.22, -1.22, -0.78, (0.4, 0.6, 0.85), **k)  # la figura: un lago
    gbox(I, LF + 0.006, LF + 0.009, 2.95, 3.05, -1.22, -0.78, (0.3, 0.55, 0.3), **k)
    for row in range(5):
        for c in range(7):
            gbox(I, LF + 0.006, LF + 0.008, 2.65 + row * 0.055, 2.68 + row * 0.055, -1.2 + c * 0.06, -1.17 + c * 0.06,
                 (0.75, 0.2, 0.15) if c == 6 else (0.45, 0.45, 0.45), **k)
    text('scritta_calendario', '1996', 0.06, r, col, (0.75, 0.2, 0.15), Matrix.Translation((LF + 0.01, 2.9, -1.0)) @ FACE_X,
         extrude=0.0)
    # regolamento e libro dei reclami fra la vetrina dei gelati e la porta (dall'altra parte c'è l'anta aperta)
    bx = -3.6
    gbox(I, bx - 0.35, bx + 0.35, 1.6, 2.4, FR, FR + 0.03, (0.55, 0.35, 0.2), **k)
    gbox(I, bx - 0.31, bx + 0.31, 1.64, 2.36, FR + 0.03, FR + 0.035, (0.95, 0.93, 0.86), **k)
    text('scritta_regole', 'ПРАВИЛА', 0.07, r, col, (0.1, 0.1, 0.12), Matrix.Translation((bx, 2.24, FR + 0.037)), extrude=0.0)
    for j in range(9):
        gbox(I, bx - 0.26, bx + (0.26 if j % 3 else 0.05), 2.16 - j * 0.055, 2.175 - j * 0.055, FR + 0.035, FR + 0.038,
             (0.5, 0.5, 0.5), **k)
    gbox(I, bx - 0.15, bx + 0.15, 1.3, 1.5, FR, FR + 0.04, (0.2, 0.3, 0.55), **k)  # il libro dei reclami
    gtube(I, (bx, 1.5, FR + 0.02), (bx, 1.6, FR + 0.01), 0.004, (0.6, 0.6, 0.6), seg=3, **k)
    # estintore rosso sul muro di fondo, accanto alla tenda del magazzino
    ex, EZ = -3.5, BK - 0.1
    gcyl(I, ex, EZ, FL + 0.6, FL + 1.15, 0.08, (0.8, 0.1, 0.08), seg=10, **k)
    I.blob(ex, -EZ, FL + 1.15, 0.08, 0.08, 0.05, (0.8, 0.1, 0.08), seg=10, rings=4, **k)
    gbox(I, ex - 0.03, ex + 0.03, FL + 1.18, FL + 1.28, EZ - 0.03, EZ + 0.03, (0.15, 0.15, 0.15), **k)
    gtube(I, (ex + 0.03, FL + 1.25, EZ), (ex + 0.1, FL + 0.8, EZ - 0.07), 0.012, (0.15, 0.15, 0.15), seg=4, **k)
    gbox(I, ex - 0.1, ex + 0.1, FL + 0.9, FL + 1.0, BK - 0.02, BK, STEEL, **k)  # la staffa
    # la porta del magazzino: vano scuro e la tenda di strisce di plastica
    dx = BACK_DOOR_X
    gbox(I, dx - 0.5, dx + 0.5, FL, FL + 2.15, BK - 0.005, BK, (0.06, 0.06, 0.07), **k)
    gbox(I, dx - 0.56, dx + 0.56, FL + 2.15, FL + 2.25, BK - 0.04, BK, WHITE, **k)
    for s in (-1, 1):
        gbox(I, dx + s * 0.53 - 0.03, dx + s * 0.53 + 0.03, FL, FL + 2.15, BK - 0.04, BK, WHITE, **k)
    STRIP = [(0.8, 0.2, 0.15), (0.95, 0.8, 0.2), (0.2, 0.55, 0.3), (0.25, 0.4, 0.75)]
    for j in range(9):
        x = dx - 0.44 + j * 0.11
        gbox(I, x - 0.05, x + 0.05, FL + 0.05, FL + 2.13, BK - 0.06 - (j % 2) * 0.01, BK - 0.055 - (j % 2) * 0.01,
             STRIP[j % 4], rot=(0, 0, P_RND.uniform(-0.03, 0.03)), **k)
    # carta moschicida che pende dal soffitto, coi moscerini attaccati
    for fx, fz in ((-2.5, 0.5), (1.0, 2.6), (3.6, -0.3)):
        for j in range(5):
            y = H - 0.08 - j * 0.11
            gbox(I, fx - 0.035, fx + 0.035, y - 0.055, y + 0.055, fz - 0.003, fz + 0.003, (0.85, 0.7, 0.25),
                 rot=(0, j * 0.45, 0), **k)
        gtube(I, (fx, H, fz), (fx, H - 0.03, fz), 0.01, (0.85, 0.7, 0.25), seg=5, **k)
        for j in range(4):
            I.blob(fx + P_RND.uniform(-0.02, 0.02), -(fz + 0.004), H - 0.15 - P_RND.uniform(0, 0.4), 0.008, 0.006, 0.006,
                   (0.08, 0.08, 0.08), seg=4, rings=3, **k)
    # canaline della luce sul soffitto, fino alle plafoniere, e l'interruttore vicino alla porta
    for z in (-0.8, 1.9):
        gbox(I, -HW + T, 4.5, H - 0.035, H - 0.005, z - 0.02, z + 0.02, (0.82, 0.82, 0.8), **k)
    sx = D0 - 0.08
    gbox(I, sx - 0.02, sx + 0.02, FL + 1.35, H, FR, FR + 0.04, (0.82, 0.82, 0.8), **k)
    gbox(I, sx - 0.05, sx + 0.05, FL + 1.2, FL + 1.35, FR, FR + 0.05, (0.92, 0.9, 0.85), **k)


P_RND = __import__('random').Random(17)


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
    # lo sputnik dipinto accanto alla scritta: la palla d'argento con le quattro antenne che filano dietro
    sz, sy = -1.04, 0.21
    P.blob(0.1, -sz, sy, 0.04, 0.075, 0.075, CHROME, seg=12, rings=6, **k)
    for dy, dz in ((0.13, 0.17), (0.05, 0.21), (-0.05, 0.21), (-0.13, 0.17)):
        gtube(P, (0.1, sy, sz), (0.09, sy + dy, sz + dz), 0.005, CHROME, seg=4, **k)
    det().insegna(S, P, r, col)
    P.make('insegna', r, col)
    lp = fk.Part(12)
    for zz in (-0.9, 0.9):
        lp.blob(0.27, -zz, 0.52, 0.05, 0.05, 0.035, (1, 0.95, 0.8), **k)
    lp.make('luce_lampadine', r, col)
    # la scritta, un filo in rilievo, che sale verso destra come a pennello
    text('scritta', 'СПУТНИК', 0.3, r, col, WHITE, face_x(0.092, 0.1, 0.0, 0.03), extrude=0.01)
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
        ph = Hd * 0.82 - 0.08
        bg = (0.8, 0.72, 0.6) if v == 'carne' else (0.55, 0.65, 0.85) if v == 'gelati' else (0.95, 0.82, 0.35)
        L = fk.Part(30 + i)
        gbox(L, 0.01, 0.03, 0.08, ph, -Wd / 2 + 0.06, Wd / 2 - 0.06, bg, **k)

        def art(z, y, ry, rz, c, x=0.025):
            # staccati dal fondo più di quanto lo gonfia la plastilina, se no il cartellone se li mangia
            L.blob(x + 0.022, -z, y, 0.008, rz, ry, c, seg=14, rings=6, **k)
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
            text('luce_scritta_' + v, 'ПРОДУКТЫ', 0.22, r, col, (0.12, 0.2, 0.55), face_x(0.054, 1.0, 0.0, 0.1), extrude=0.003)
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
        det().vetrina(S, P, L, v, Wd, Hd, ph, r, col)
        P.make('telaio', r, col)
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
            gbox(P, 0.08, 0.105, y0, y1, a, b, (0.82, 0.82, 0.8), **k)
    gbox(P, 0.085, 0.09, 1.35, 1.55, -O - 0.3, -O - 0.1, RED, **k)        # cartello degli orari
    gbox(P, 0.09, 0.095, 1.37, 1.53, -O - 0.28, -O - 0.12, (0.95, 0.93, 0.85), **k)
    gbox(P, -0.02, 0.09, 2.3, 2.75, -O - 0.68, O + 0.68, WHITE, **k)
    for z in (-1, 0, 1):
        gbox(P, 0.06, 0.13, 2.36, 2.69, z * 0.45 - 0.2, z * 0.45 + 0.2, GLASS_DARK, **k)
    # l'anta aperta contro il muro di dentro: telaio azzurro, vetro, maniglia, campanello sopra
    gbox(P, -0.33, -0.28, 0.02, 2.26, O + 0.04, O + 1.4, (0.3, 0.62, 0.8), **k)
    gbox(P, -0.36, -0.33, 1.1, 2.0, O + 0.2, O + 1.24, (0.85, 0.9, 0.95), **k)
    gbox(P, -0.36, -0.33, 0.95, 1.05, O + 1.25, O + 1.32, CHROME, **k)
    gcyl(P, -0.15, O + 0.05, 2.22, 2.26, 0.05, (0.85, 0.7, 0.25), seg=10, **k)  # campanello
    det().porta(S, P, r, col)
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
        det().ringhiera(S, P, L, Hh)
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
    det().banco(S, P)
    P.make('banco', r, col)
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
        det().scaffale(S, P, low)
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
    # il telefono a disco, rosso, col filo arricciato che scende dietro il banco
    PH = (0.65, 0.1, 0.08)
    gbox(P, -0.2, 0.02, 0.96, 1.04, -1.08, -0.86, PH, taper=0.25, **k)
    gtube(P, (0.0, 1.0, -0.97), (0.035, 1.04, -0.97), 0.055, (0.92, 0.9, 0.85), seg=12, **k)
    gtube(P, (0.035, 1.04, -0.97), (0.04, 1.045, -0.97), 0.025, (0.2, 0.2, 0.2), seg=8, **k)
    for zz in (-1.12, -0.82):
        P.blob(-0.09, -zz, 1.08, 0.04, 0.035, 0.03, PH, seg=8, rings=4, **k)
    gbox(P, -0.11, -0.07, 1.07, 1.1, -1.1, -0.84, PH, **k)
    for j in range(8):
        y = 1.0 - j * 0.03
        gtube(P, (-0.2 - 0.012 * (j % 2), y, -1.0), (-0.2 - 0.012 * ((j + 1) % 2), y - 0.03, -1.0), 0.006, (0.2, 0.2, 0.2),
              seg=4, **k)
    det().cassa(S, P)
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
    det().aiuola(S, P)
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
