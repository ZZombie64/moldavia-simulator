# Attrezzi comuni per la roba povera e vissuta (24 dicembre, Phil: «la Moldavia non è ricca, il gioco è gritty»): assi
# storte, imbottiture sfondate, vernice scrostata, ruggine, nastro, fil di ferro. Li usano casa*.py e il negozio di
# vestiti. Si scrive in coordinate del gioco (x davanti, y su, z di lato, origine a terra) e i colori stanno su ogni
# angolo, così lo sporco sfuma invece di andare a quadretti.
#
#   blender -b --factory-startup --python blender/casa/rifai.py -- <modulo> [id ...]
import bmesh, bpy, math, os, random, sys
from mathutils import Matrix, Vector, noise

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', 'persona'))
import fredkit as fk  # noqa: E402

LEGNO = (0.42, 0.27, 0.16)
LEGNO_S = (0.29, 0.18, 0.11)
LEGNO_C = (0.6, 0.45, 0.29)
GRIGIO = (0.55, 0.52, 0.46)
FERRO = (0.38, 0.38, 0.36)
FERRO_S = (0.2, 0.2, 0.2)
CROMO = (0.6, 0.6, 0.57)
RUGGINE = (0.42, 0.23, 0.12)
RUGGINE_C = (0.55, 0.32, 0.16)
SMALTO = (0.8, 0.78, 0.7)
NERO = (0.09, 0.085, 0.08)
TELA = (0.74, 0.7, 0.6)
NASTRO = (0.7, 0.6, 0.38)
SCOTCH = (0.5, 0.38, 0.2)
CARTONE = (0.58, 0.44, 0.28)
CARTA = (0.82, 0.77, 0.64)
GOMMAPIUMA = (0.78, 0.66, 0.36)
MUFFA = (0.2, 0.21, 0.15)
# i pezzi `colore_…` li tinge il gioco e tiene solo il chiaro e lo scuro: si disegnano in grigio
N = (0.62, 0.62, 0.62)
N_S = (0.42, 0.42, 0.42)
N_C = (0.78, 0.78, 0.78)

#: piano → (a destra di chi guarda, in su, verso chi guarda)
PIANI = {
    'x+': ((0, 0, -1), (0, 1, 0), (1, 0, 0)),
    'x-': ((0, 0, 1), (0, 1, 0), (-1, 0, 0)),
    'z+': ((1, 0, 0), (0, 1, 0), (0, 0, 1)),
    'z-': ((-1, 0, 0), (0, 1, 0), (0, 0, -1)),
    'y+': ((0, 0, -1), (-1, 0, 0), (0, 1, 0)),
    'y-': ((0, 0, 1), (-1, 0, 0), (0, -1, 0)),
}


def scala(c, f):
    return tuple(min(1, v * f) for v in c)


def ruggine(c, y0, y1, forza=0.9, r=RUGGINE):
    """una tinta che arrugginisce verso y0 (e resta sana verso y1)"""
    return lambda p: misto(c, r, forza * max(0, min(1, (y1 - p.y) / (y1 - y0))) + 0.12 * math.sin(p.z * 9 + p.y * 13 + p.x * 5))


def misto(a, b, t):
    t = max(0, min(1, t))
    return tuple(x + (y - x) * t for x, y in zip(a, b))


def giro_xyz(rot, centro=(0, 0, 0)):
    """matrice che gira di (rx, ry, rz) attorno a un punto"""
    c = Vector(centro)
    m = Matrix.Rotation(rot[2], 4, 'Z') @ Matrix.Rotation(rot[1], 4, 'Y') @ Matrix.Rotation(rot[0], 4, 'X')
    return Matrix.Translation(c) @ m @ Matrix.Translation(-c)


class Pezzo:
    """Una mesh in costruzione. `lercio` quanto è sporca (0 pulita, 1 da buttare)."""

    def __init__(self, seme=1, lercio=0.5, terra=True):
        self.bm = bmesh.new()
        self.lay = self.bm.loops.layers.float_color.new('Col')
        self.r = random.Random(seme)
        self.lercio = lercio
        self.terra = terra
        self.tinta = None  # i pezzi in grigio (N) si tingono qui, se non li tinge il gioco
        self.off = Vector((seme * 3.71 % 17, seme * 1.37 % 13, seme * 2.11 % 11))

    # ---- il fondo di tutto
    def sporca(self, p, c, l):
        """macchie larghe, unto e il piede scuro dove passano scopa e scarpe"""
        if not l:
            return c
        q = p + self.off
        n = noise.noise(q * 2.1) * 0.65 + noise.noise(q * 6.3) * 0.35
        f = 1 + 0.3 * l * n
        if self.terra and p.y < 0.3:
            f *= 1 - 0.45 * l * (0.3 - p.y) / 0.3
        return misto(scala(c, f), (0.25, 0.2, 0.14), max(0, -n - 0.15) * 0.8 * l)

    def facce(self, verts, faces, c, at=None, lercio=None):
        """c: un colore o una funzione del punto (com'è prima di `at`); at: matrice o funzione del punto"""
        l = self.lercio if lercio is None else lercio
        base = [Vector(v) for v in verts]
        if at is None:
            fin = base
        elif isinstance(at, Matrix):
            fin = [at @ v for v in base]
        else:
            fin = [Vector(at(v)) for v in base]
        vs = [self.bm.verts.new(v) for v in fin]
        out = []
        for f in faces:
            if len({tuple(round(x, 6) for x in fin[i]) for i in f}) < 3:
                continue
            try:
                face = self.bm.faces.new([vs[i] for i in f])
            except ValueError:  # stessi punti, giro contrario: è il rovescio di un foglio, un millimetro dietro
                q = [fin[i] for i in f]
                w = (q[1] - q[0]).cross(q[2] - q[0])
                if w.length < 1e-12:
                    continue
                face = self.bm.faces.new([self.bm.verts.new(p + w.normalized() * 0.001) for p in q])
            for loop, i in zip(face.loops, f):
                k = c(base[i]) if callable(c) else c
                if self.tinta:
                    k = tuple(a * b / 0.62 for a, b in zip(k, self.tinta))
                k = self.sporca(fin[i], k, l)
                loop[self.lay] = (fk.s2l(max(0, min(1, k[0]))), fk.s2l(max(0, min(1, k[1]))), fk.s2l(max(0, min(1, k[2]))), 1)
            out.append(face)
        return out

    # ---- scatole
    def _cubo(self, n):
        """i punti sulla pelle di un cubo da −1 a 1 diviso in n = (nx, ny, nz), con le facce verso fuori"""
        idx, pts, faces = {}, [], []

        def v(i, j, h):
            key = (i, j, h)
            if key not in idx:
                idx[key] = len(pts)
                pts.append(Vector((2 * i / n[0] - 1, 2 * j / n[1] - 1, 2 * h / n[2] - 1)))
            return idx[key]
        for a in range(3):
            b, c = (a + 1) % 3, (a + 2) % 3
            for side in (0, n[a]):
                for i in range(n[b]):
                    for j in range(n[c]):
                        q = []
                        for di, dj in ((0, 0), (1, 0), (1, 1), (0, 1)):
                            k = [0, 0, 0]
                            k[a], k[b], k[c] = side, i + di, j + dj
                            q.append(v(*k))
                        faces.append(tuple(q if side else q[::-1]))
        return pts, faces

    def asse(self, x0, x1, y0, y1, z0, z1, c, n=(1, 1, 1), at=None, gira=None, smusso=0.0, spigolo=None, storta=0.0, **kw):
        """tavola, sportello, muro. smusso: lo spigolo consumato (del colore `spigolo`); storta: angoli fuori squadra"""
        ce = Vector(((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2))
        h = Vector((abs(x1 - x0) / 2, abs(y1 - y0) / 2, abs(z1 - z0) / 2))
        g = giro_xyz(gira) if gira else Matrix()
        jig = [Vector((self.r.uniform(-1, 1), self.r.uniform(-1, 1), self.r.uniform(-1, 1))) * storta for _ in range(8)] if storta else None

        def posa(q):
            p = Vector((q.x * h.x, q.y * h.y, q.z * h.z))
            if jig:
                for i in range(8):
                    w = 1
                    for a in range(3):
                        s = 1 if i >> a & 1 else -1
                        w *= (1 + s * q[a]) / 2
                    p += jig[i] * w
            p = ce + g @ p
            if at is None:
                return p
            return at @ p if isinstance(at, Matrix) else Vector(at(p))
        if smusso:
            chiaro = (0.8, 0.72, 0.58)
            sp = spigolo or ((lambda q: misto(c(posa(q)), chiaro, 0.35)) if callable(c) else misto(c, chiaro, 0.35))
            return self._smussata(h, smusso, c, sp, posa, **kw)
        pts, faces = self._cubo(n)
        cc = (lambda q: c(posa(q))) if callable(c) else c
        return self.facce(pts, faces, cc, posa, **kw)

    def _smussata(self, h, s, c, sp, posa, **kw):
        t = [1 - min(s, h[a] * 0.9) / h[a] if h[a] else 1 for a in range(3)]
        pts, idx = [], {}
        for sx in (-1, 1):
            for sy in (-1, 1):
                for sz in (-1, 1):
                    for a in range(3):
                        q = [sx * t[0], sy * t[1], sz * t[2]]
                        q[a] = (sx, sy, sz)[a]
                        idx[(sx, sy, sz, a)] = len(pts)
                        pts.append(Vector(q))
        big, small = [], []
        for a in range(3):
            b, d = (a + 1) % 3, (a + 2) % 3
            for s0 in (-1, 1):
                f = []
                for sb, sd in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
                    k = [0, 0, 0]
                    k[a], k[b], k[d] = s0, sb, sd
                    f.append(idx[(*k, a)])
                big.append(tuple(f if s0 > 0 else f[::-1]))
            for sb in (-1, 1):
                for sd in (-1, 1):
                    k0, k1 = [0, 0, 0], [0, 0, 0]
                    k0[a], k0[b], k0[d] = -1, sb, sd
                    k1[a], k1[b], k1[d] = 1, sb, sd
                    f = [idx[(*k0, b)], idx[(*k1, b)], idx[(*k1, d)], idx[(*k0, d)]]
                    small.append(tuple(f[::-1] if sb * sd > 0 else f))
        for sx in (-1, 1):
            for sy in (-1, 1):
                for sz in (-1, 1):
                    f = [idx[(sx, sy, sz, a)] for a in range(3)]
                    small.append(tuple(f if sx * sy * sz > 0 else f[::-1]))
        cc = (lambda q: c(posa(q))) if callable(c) else c
        # le facce grandi e gli spigoli hanno colori diversi: due giri sugli stessi punti
        return self.facce(pts, big, cc, posa, **kw) + self.facce(pts, small, sp, posa, **kw)

    def cuscino(self, cx, cy, cz, sx, sy, sz, c, n=(3, 2, 3), tondo=0.4, at=None, gira=None, **kw):
        """imbottitura: un cubo con gli angoli mangiati. at: quanto è sfondata"""
        pts, faces = self._cubo(n)
        g = giro_xyz(gira) if gira else Matrix()

        def posa(q):
            s = q.normalized()
            p = q.lerp(s, tondo)
            p = Vector((cx, cy, cz)) + g @ Vector((p.x * sx / 2, p.y * sy / 2, p.z * sz / 2))
            if at is None:
                return p
            return at @ p if isinstance(at, Matrix) else Vector(at(p))
        cc = (lambda q: c(posa(q))) if callable(c) else c
        return self.facce(pts, faces, cc, posa, **kw)

    # ---- tondi
    def tornio(self, x, z, profilo, c=None, seg=8, at=None, tappi=True, **kw):
        """giro di tornio attorno a un asse in piedi: profilo [(raggio, altezza[, colore])] dal basso"""
        for i, a in enumerate(profilo[:-1]):
            b = profilo[i + 1]
            col = b[2] if len(b) > 2 else c
            v = [(x + r * math.cos(2 * math.pi * j / seg), y, z + r * math.sin(2 * math.pi * j / seg)) for r, y in (a[:2], b[:2]) for j in range(seg)]
            f = [(j, seg + j, seg + (j + 1) % seg, (j + 1) % seg) for j in range(seg)]
            if tappi and i == 0 and a[0] > 1e-4:
                f.append(tuple(range(seg)))
            if tappi and i == len(profilo) - 2 and b[0] > 1e-4:
                f.append(tuple(seg + j for j in reversed(range(seg))))
            self.facce(v, f, col, at, **kw)

    def post(self, x, z, y0, y1, r, c, r1=None, seg=8, **kw):
        self.tornio(x, z, [(r, y0), (r if r1 is None else r1, y1)], c, seg, **kw)

    def tubo(self, a, b, r, c, seg=6, r1=None, **kw):
        self.giro([a, b], r, c, seg, r1=r1, **kw)

    def giro(self, punti, r, c, seg=6, r1=None, tappi=True, at=None, **kw):
        """tubo, corda o filo che passa per i punti"""
        ps = [Vector(p) for p in punti]
        n = len(ps)
        t0 = (ps[1] - ps[0]).normalized()
        u = t0.orthogonal().normalized()
        vs = []
        for i, p in enumerate(ps):
            t = ((ps[min(i + 1, n - 1)] - ps[max(i - 1, 0)])).normalized()
            u = (u - t * u.dot(t)).normalized()
            w = t.cross(u)
            q = r if r1 is None else r + (r1 - r) * i / (n - 1)
            vs += [p + (u * math.cos(2 * math.pi * j / seg) + w * math.sin(2 * math.pi * j / seg)) * q for j in range(seg)]
        f = [(i * seg + j, i * seg + (j + 1) % seg, (i + 1) * seg + (j + 1) % seg, (i + 1) * seg + j) for i in range(n - 1) for j in range(seg)]
        if tappi:
            f += [tuple(reversed(range(seg))), tuple((n - 1) * seg + j for j in range(seg))]
        self.facce(vs, f, c, at, **kw)

    def cerchio(self, centro, raggio, r, c, asse='x', seg=4, n=12, da=0.0, a=None, schiaccia=1.0, at=None, **kw):
        """cerchione, manico, gabbia: un tubo che gira attorno a un asse (tutto il giro, o da un angolo a un altro)"""
        o = Vector(centro)
        u, v = {'x': ((0, 1, 0), (0, 0, 1)), 'y': ((0, 0, 1), (1, 0, 0)), 'z': ((1, 0, 0), (0, 1, 0))}[asse]
        u, v, w = Vector(u), Vector(v), Vector(u).cross(Vector(v))
        tutto = a is None
        m = n if tutto else n + 1
        vs = []
        for i in range(m):
            t = da + ((2 * math.pi) if tutto else (a - da)) * i / n
            d = u * math.cos(t) + v * math.sin(t) * schiaccia
            vs += [o + d * raggio + (d * math.cos(q) + w * math.sin(q)) * r for q in (2 * math.pi * j / seg for j in range(seg))]
        f = [(i * seg + j, ((i + 1) % m) * seg + j, ((i + 1) % m) * seg + (j + 1) % seg, i * seg + (j + 1) % seg) for i in range(n) for j in range(seg)]
        self.facce(vs, f, c, at, **kw)

    def filo(self, a, b, r=0.006, c=FERRO_S, cala=0.06, n=5, seg=3, **kw):
        """filo teso male fra due punti: pende di `cala`"""
        a, b = Vector(a), Vector(b)
        self.giro([a.lerp(b, i / n) - Vector((0, cala * math.sin(math.pi * i / n), 0)) for i in range(n + 1)], r, c, seg, tappi=False, **kw)

    def palla(self, x, y, z, rx, ry, rz, c, seg=7, rings=5, at=None, **kw):
        v = [(x, y - ry, z)]
        for i in range(1, rings):
            t = math.pi * i / rings
            v += [(x + math.sin(t) * math.cos(2 * math.pi * j / seg) * rx, y - math.cos(t) * ry, z + math.sin(t) * math.sin(2 * math.pi * j / seg) * rz) for j in range(seg)]
        v.append((x, y + ry, z))
        top = len(v) - 1
        f = [(0, 1 + j, 1 + (j + 1) % seg) for j in range(seg)]
        f += [(1 + i * seg + j, 1 + (i + 1) * seg + j, 1 + (i + 1) * seg + (j + 1) % seg, 1 + i * seg + (j + 1) % seg) for i in range(rings - 2) for j in range(seg)]
        f += [(1 + (rings - 2) * seg + (j + 1) % seg, 1 + (rings - 2) * seg + j, top) for j in range(seg)]
        self.facce(v, f, c, at, **kw)

    def telo(self, fn, nu, nv, c, doppio=False, quadri=False, **kw):
        """stoffa: fn(u, v) con u, v da 0 a 1 → punto. Si vede dalla parte di du × dv; doppio: da tutte e due. Il
        colore può essere una funzione di (u, v); quadri: un colore per quadretto, senza sfumare"""
        w = nv + 1
        uv = [(i / nu, j / nv) for i in range(nu + 1) for j in range(w)]
        pts = [Vector(fn(*q)) for q in uv]
        f = [(i * w + j, (i + 1) * w + j, (i + 1) * w + j + 1, i * w + j + 1) for i in range(nu) for j in range(nv)]
        giri = [(pts, f)]
        if doppio:  # il rovescio sta un millimetro dietro: se i punti coincidono le due facce si annullano
            nor = [Vector() for _ in pts]
            for q in f:
                n = (pts[q[1]] - pts[q[0]]).cross(pts[q[3]] - pts[q[0]]) + (pts[q[2]] - pts[q[1]]).cross(pts[q[3]] - pts[q[2]])
                for i in q:
                    nor[i] += n
            giri.append(([p - n.normalized() * 0.0012 if n.length > 1e-9 else p for p, n in zip(pts, nor)], [q[::-1] for q in f]))
        for vs, fs in giri:
            if not callable(c):
                self.facce(vs, fs, c, **kw)
            elif quadri:
                for n, q in enumerate(fs):
                    i, j = n // nv, n % nv
                    self.facce([vs[x] for x in q], [(0, 1, 2, 3)], c((i + 0.5) / nu, (j + 0.5) / nv), **kw)
            else:
                k = {tuple(p): c(*q) for p, q in zip(vs, uv)}
                self.facce(vs, fs, lambda p, k=k: k[tuple(p)], **kw)

    def anelli(self, giri, c, at=None, **kw):
        """forma morbida: giri di punti (tutti lunghi uguali) uniti uno all'altro e chiusi in fondo"""
        seg = len(giri[0])
        v = [p for g in giri for p in g]
        f = [(i * seg + j, i * seg + (j + 1) % seg, (i + 1) * seg + (j + 1) % seg, (i + 1) * seg + j) for i in range(len(giri) - 1) for j in range(seg)]
        f += [tuple(range(seg)), tuple((len(giri) - 1) * seg + j for j in range(seg))]
        bmesh.ops.recalc_face_normals(self.bm, faces=self.facce(v, f, c, at, **kw))

    # ---- roba piatta (nei pezzi `piatto_…`)
    def macchia(self, piano, centro, ru, rv, c, n=8, frastaglio=0.35, gira=0.0, **kw):
        """chiazza dal bordo irregolare: vernice caduta, muffa, olio, ruggine"""
        u, v, _ = (Vector(q) for q in PIANI[piano])
        o = Vector(centro)
        p = []
        for i in range(n):
            a = 2 * math.pi * i / n + gira
            q = 1 + self.r.uniform(-frastaglio, frastaglio)
            p.append(o + u * math.cos(a) * ru * q + v * math.sin(a) * rv * q)
        self.facce(p, [tuple(range(n))], c, **kw)

    def strati(self, piano, centro, ru, rv, colori, passo=0.007, n=13, frastaglio=0.4):
        """vernice caduta a strati: colori [(quanto è larga, tinta)] da sotto, tutti con lo stesso orlo smangiato"""
        u, v, w = (Vector(q) for q in PIANI[piano])
        o = Vector(centro)
        orlo = [1 + self.r.uniform(-frastaglio, frastaglio) * (1 if i % 2 else 0.45) for i in range(n)]
        for k, (f, c) in enumerate(colori):
            p = []
            for i in range(n):
                a = 2 * math.pi * i / n
                q = f * orlo[i] * (1 + (self.r.uniform(-0.16, 0.1) if k > 1 else 0))
                p.append(o + w * passo * k + u * math.cos(a) * ru * q + v * math.sin(a) * rv * q)
            self.facce(p, [tuple(range(n))], c)

    def rett(self, piano, centro, lu, lv, c, gira=0.0, n=(1, 1), **kw):
        """rettangolo piatto: carta, nastro, etichetta (lu a destra, lv in su)"""
        u, v, w = (Vector(q) for q in PIANI[piano])
        o = Vector(centro)
        cg, sg = math.cos(gira), math.sin(gira)
        uu, vv = u * cg + v * sg, v * cg - u * sg
        posa = lambda a, b: o + uu * (a - 0.5) * lu + vv * (b - 0.5) * lv
        self.telo(posa, n[0], n[1], (lambda a, b: c(posa(a, b))) if callable(c) else c, **kw)

    def nastro(self, piano, a, b, largo, c=SCOTCH, **kw):
        """una striscia da un punto a un altro, sul piano"""
        w = Vector(PIANI[piano][2])
        a, b = Vector(a), Vector(b)
        d = (b - a).normalized()
        s = w.cross(d) * largo / 2
        self.facce([a - s, b - s, b + s, a + s], [(0, 1, 2, 3)], c, **kw)

    def colata(self, piano, centro, largo, lungo, c, **kw):
        """la riga che cola giù da una perdita: larga in cima, a punta in fondo"""
        u, v, _ = (Vector(q) for q in PIANI[piano])
        o = Vector(centro)
        j = lambda: self.r.uniform(0.75, 1.2)
        self.facce([o - u * largo / 2, o - u * largo * 0.36 * j() - v * lungo * 0.45, o - u * largo * 0.1 - v * lungo * j(), o + u * largo * 0.14 - v * lungo * 0.8 * j(),
                    o + u * largo * 0.4 * j() - v * lungo * 0.4, o + u * largo / 2], [tuple(range(6))], c, **kw)

    def scritta(self, testo, alta, piano, centro, c, storta=0.05, spess=0.0, largo=0.0, tremolio=0.05, grossa=0.0, **kw):
        """lettere dipinte a mano, una per volta: storte e mai della stessa altezza. centro: in mezzo alla riga; largo: se
        non ci sta, si stringe (come chi arriva in fondo al cartello senza posto)"""
        u, v, w = (Vector(q) for q in PIANI[piano])
        o = Vector(centro)
        out, x, centri = [], 0.0, []
        for ch in testo:
            if ch == ' ':
                x += alta * 0.42
                continue
            cu = bpy.data.curves.new('t', 'FONT')
            cu.body, cu.size, cu.resolution_u, cu.offset = ch, alta * 1.38, 1, grossa * alta
            ob = bpy.data.objects.new('t', cu)
            bpy.context.scene.collection.objects.link(ob)
            bpy.context.view_layer.update()
            me = bpy.data.meshes.new_from_object(ob.evaluated_get(bpy.context.evaluated_depsgraph_get()))
            xs = [q.co.x for q in me.vertices] or [0, 0.1]
            out.append((x - min(xs), [tuple(q.co) for q in me.vertices], [tuple(q.vertices) for q in me.polygons], (min(xs) + max(xs)) / 2))
            x += max(xs) - min(xs) + alta * 0.13
            bpy.data.objects.remove(ob)
            bpy.data.curves.remove(cu)
            bpy.data.meshes.remove(me)
        x -= alta * 0.13
        stretta = min(1, largo / x) if largo else 1
        for dx, vs, fs, mx in out:
            a, s = self.r.uniform(-storta, storta), 1 + self.r.uniform(-tremolio, tremolio)
            dy = self.r.uniform(-tremolio, tremolio) * alta
            ca, sa = math.cos(a), math.sin(a)
            centri.append(o + u * (mx + dx - x / 2) * stretta)

            def posa(p, dz=0.0):
                q = Vector(((p[0] - mx) * s, (p[1] - alta / 2) * s))
                q = Vector((q.x * ca - q.y * sa, q.x * sa + q.y * ca))
                return o + u * (q.x + mx + dx - x / 2) * stretta + v * (q.y + dy) + w * dz
            if spess:
                n = len(vs)
                bordo = {}
                for f in fs:
                    for i in range(len(f)):
                        e = (f[i], f[(i + 1) % len(f)])
                        if e[::-1] in bordo:
                            del bordo[e[::-1]]
                        else:
                            bordo[e] = 1
                self.facce([posa(p, spess) for p in vs], fs, c, **kw)
                self.facce([posa(p) for p in vs] + [posa(p, spess) for p in vs], [(a0, b0, b0 + n, a0 + n) for a0, b0 in bordo], (lambda p: scala(c(p), 0.6)) if callable(c) else scala(c, 0.6), **kw)
            else:
                self.facce([posa(p) for p in vs], fs, c, **kw)
        return centri

    # ---- fine
    def fai(self, nome, r, col, liscio=0.6):
        """chiude il pezzo; liscio: sotto che angolo le facce si fondono (0: tutte nette)"""
        for v in self.bm.verts:
            v.co = (v.co.x, -v.co.z, v.co.y)
        if liscio:  # i pezzi della stessa forma stanno insieme anche coi colori diversi
            bmesh.ops.remove_doubles(self.bm, verts=self.bm.verts, dist=0.00002)
        me = bpy.data.meshes.new(nome)
        self.bm.to_mesh(me)
        self.bm.free()
        me.color_attributes.active_color = me.color_attributes['Col']
        for p in me.polygons:
            p.use_smooth = bool(liscio)
        if liscio:
            me.set_sharp_from_angle(angle=liscio)
        ob = bpy.data.objects.new(nome, me)
        col.objects.link(ob)
        ob.parent = r
        return ob


def urto(nome, x0, x1, y0, y1, z0, z1, r, col):
    """scatola d'urto, dagli spigoli"""
    return fk.collider('col_' + nome, x0, x1, -z1, -z0, y0, y1, r, col)


def specchia(ob):
    """lo stesso pezzo visto allo specchio (−x)"""
    for v in ob.data.vertices:
        v.co.x = -v.co.x
    ob.data.flip_normals()


def vuoto(nome, r, col, at=(0, 0, 0)):
    """un oggetto vuoto: `piatto_x` sopra un `colore_y`, un perno, un punto"""
    return fk.empty(nome, (at[0], -at[2], at[1]), r, col)


def mobile(tag, perno, r, col, pezzi):
    """un pezzo che si muove: `pezzo_<tag>` col perno dove gira, e dentro le mesh [(Pezzo, nome[, liscio])]"""
    v = vuoto('pezzo_' + tag, r, col, perno)
    for P, nome, *l in pezzi:
        ob = P.fai(nome, v, col, *l)
        for q in ob.data.vertices:
            q.co -= Vector((perno[0], -perno[2], perno[1]))
    return v


def misura(r, b):
    """porta l'ingombro della variante a quello di quando era in codice (x0, x1, y0, y1, z0, z1): da lì furnish.ts
    sistema la casa, e un millimetro in più sposta tutto il resto"""
    bpy.context.view_layer.update()
    obs = [o for o in r.children_recursive if o.type == 'MESH' and not o.name.startswith('col_')]
    inv = r.matrix_world.inverted()
    pts = [inv @ o.matrix_world @ v.co for o in obs for v in o.data.vertices]
    want = ((b[0], b[1]), (-b[5], -b[4]), (b[2], b[3]))
    f = []
    for i in range(3):
        lo, hi = min(p[i] for p in pts), max(p[i] for p in pts)
        k = (want[i][1] - want[i][0]) / (hi - lo)
        if abs(k - 1) > 0.12:
            print('ATTENZIONE', r.name, 'xzy'[i], 'da', round(lo, 3), round(hi, 3), 'a', want[i])
        f.append((k, want[i][0] - lo * k))
    for o in obs:
        m = inv @ o.matrix_world
        n = m.inverted()
        for v in o.data.vertices:
            p = m @ v.co
            v.co = n @ Vector([p[i] * f[i][0] + f[i][1] for i in range(3)])


def radici(aid, varianti):
    """una radice per variante, in fila"""
    for i, v in enumerate(varianti):
        yield (v, *fk.root(f'{aid}-{v}' if v else aid, x=i * 2.5))


# ============================================================ pezzi che tornano spesso
def gamba(P, x, z, y0, y1, c, r=0.025, **kw):
    P.asse(x - r, x + r, y0, y1, z - r, z + r, c, **kw)


def mattone(P, x, y, z, ry=0.0, c=(0.5, 0.26, 0.17)):
    P.asse(x - 0.06, x + 0.06, y, y + 0.065, z - 0.125, z + 0.125, c, gira=(0, ry, 0), smusso=0.008)


def scatola_cartone(P, F, x, y, z, sx, sy, sz, ry=0.0, aperta=False, c=CARTONE):
    """scatolone col nastro marrone; aperta: coi lembi fuori. F: il pezzo piatto (o None)"""
    m = giro_xyz((0, ry, 0), (x, y, z))
    P.asse(x - sx / 2, x + sx / 2, y, y + sy, z - sz / 2, z + sz / 2, c, at=m, storta=min(sx, sz) * 0.03)
    if aperta:
        for s in (-1, 1):
            e = z + s * sz / 2
            P.asse(x - sx / 2, x + sx / 2, y + sy - 0.006, y + sy + 0.004, min(e, e + s * sz * 0.4), max(e, e + s * sz * 0.4), scala(c, 1.12), at=m @ giro_xyz((s * 0.6, 0, 0), (x, y + sy, e)))
    elif F:
        F.rett('y+', m @ Vector((x, y + sy + 0.003, z)), 0.06 if sx > sz else sz, sx if sx > sz else 0.06, SCOTCH, gira=ry)


def borsone(P, F, x, y, z, lx, ly, lz, ry=0.0, c=((0.72, 0.7, 0.66), (0.62, 0.14, 0.13), (0.16, 0.24, 0.5)), pancia=1.0, n=(3, 2, 4)):
    """il borsone a quadri di plastica dei venditori che tornano dalla Turchia"""
    m = giro_xyz((0, ry, 0), (x, y, z))
    P.cuscino(x, y + ly / 2, z, lx * pancia, ly, lz, c[0], n=n, tondo=0.28, at=m)
    for s in (-1, 1):  # manici
        q = x + s * lx * 0.32
        P.giro([m @ Vector((q, y + ly * 0.93, z - lz * 0.2)), m @ Vector((q + s * 0.03, y + ly * 1.15, z - lz * 0.1)), m @ Vector((q + s * 0.03, y + ly * 1.15, z + lz * 0.1)), m @ Vector((q, y + ly * 0.93, z + lz * 0.2))], 0.012, c[2], 4)
    # i quadri: righe blu e rosse sui due fianchi lunghi e sopra
    for s in (-1, 1):
        d = 'x+' if s > 0 else 'x-'
        X = x + s * (lx * pancia / 2 * 0.985)
        for i in range(4):
            q = z + (i - 1.5) * lz * 0.21
            F.nastro(d, m @ Vector((X, y + ly * 0.14, q)), m @ Vector((X, y + ly * 0.86, q)), lz * 0.05, c[1 + i % 2], at=None)
        for i in range(3):
            q = y + ly * (0.25 + i * 0.25)
            F.nastro(d, m @ Vector((X, q, z - lz * 0.42)), m @ Vector((X, q, z + lz * 0.42)), ly * 0.06, c[2 - i % 2])
