# Il corpo comune di tutta la gente del gioco (docs/assets.md, «Persone e animali»): uno scheletro solo, una pelle
# morbida alle giunture, e le superfici (busto, testa) su cui si appoggiano vestiti, capelli e cappelli.
# Coordinate di Blender: x a destra, y avanti, z su; origine fra i piedi. Nel gioco davanti è -z.
import math, random
import bpy
import numpy as np
from mathutils import Matrix, Vector, Euler

HIP, KNEE, ANKLE = 0.62, 0.34, 0.085
SH, SHX = 1.18, 0.265
EL, ELX = 0.93, 0.325
WR, WRX = 0.69, 0.34
NECK = 1.27
HC = (0.0, 0.0, 1.515)              # centro della testa
EYE = (0.068, 0.142, 1.545)         # centro di un occhio
# osso: (dove, a chi è attaccato). Gli stessi numeri stanno in client/src/assets/gente.ts (BONES)
BONES = {'busto': ((0, 0, HIP), None), 'testa': ((0, 0, NECK), None), 'palpebre': ((0, EYE[1], EYE[2]), 'testa')}
for _s, _n in ((-1, 's'), (1, 'd')):
    BONES['braccio-' + _n] = ((_s * SHX, 0, SH), None)
    BONES['avambraccio-' + _n] = ((_s * ELX, 0, EL), 'braccio-' + _n)
    BONES['gamba-' + _n] = ((_s * 0.1, 0, HIP), None)
    BONES['stinco-' + _n] = ((_s * 0.108, 0, KNEE), 'gamba-' + _n)
    BONES['scarpa-' + _n] = ((_s * 0.112, 0, ANKLE), 'stinco-' + _n)

N = (0.62, 0.62, 0.62)   # neutro: nei pezzi a colore scelto dal gioco conta solo quanto è chiaro o scuro
ND = (0.5, 0.5, 0.5)
NL = (0.72, 0.72, 0.72)
BLACK = (0.07, 0.06, 0.06)
WHITE = (0.94, 0.93, 0.89)
rad = math.radians


def s2l(c):
    c = min(1.0, max(0.0, c))
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def sstep(a, b, x):
    t = min(1.0, max(0.0, (x - a) / (b - a)))
    return t * t * (3 - 2 * t)


def tab(rows, x):
    """tabella (x, valori…) letta con una curva morbida"""
    if x <= rows[0][0]:
        return rows[0][1:]
    for i in range(len(rows) - 1):
        a, b = rows[i], rows[i + 1]
        if x <= b[0]:
            h = b[0] - a[0]
            t = (x - a[0]) / h
            p = rows[i - 1] if i else a
            q = rows[i + 2] if i + 2 < len(rows) else b
            out = []
            for k in range(1, len(a)):
                m0 = (b[k] - p[k]) / max(1e-6, b[0] - p[0]) * h
                m1 = (q[k] - a[k]) / max(1e-6, q[0] - a[0]) * h
                t2, t3 = t * t, t * t * t
                out.append((2 * t3 - 3 * t2 + 1) * a[k] + (t3 - 2 * t2 + t) * m0 + (3 * t2 - 2 * t3) * b[k] + (t3 - t2) * m1)
            return tuple(out)
    return rows[-1][1:]


def mul(c, f):
    return tuple(v * f for v in c)


# ---------------------------------------------------------------- pesi delle ossa
def weights(region, p, side=None):
    x, y, z = p
    side = side or ('s' if x < 0 else 'd')
    if region == 'busto':
        # giù dal bacino la stoffa segue le gambe: gonne, falde e cavallo si piegano da soli quando ci si siede
        b = 0.04 * sstep(0.02, -0.08, y)      # dietro un po' prima, o da seduti la gonna penzola sotto la sedia
        k = sstep(HIP + 0.04 + b, HIP - 0.09 + b, z)
        w = {'busto': 1 - k}
        if k > 0:
            r = sstep(-0.09, 0.09, x)
            low = sstep(KNEE + 0.05, KNEE - 0.05, z)
            for n, f in (('s', 1 - r), ('d', r)):
                w['gamba-' + n] = k * f * (1 - low)
                w['stinco-' + n] = k * f * low
        return w
    if region == 'collo':
        k = sstep(NECK - 0.04, NECK + 0.06, z)
        return {'busto': 1 - k, 'testa': k}
    if region == 'braccio':
        k = sstep(EL + 0.05, EL - 0.05, z)
        # verso il busto la spalla resta ferma; sotto l'ascella si passa piano al braccio, se no la manica si tira
        s = 1 - (1 - sstep(SHX - 0.07, SHX - 0.005, abs(x))) * sstep(SH - 0.2, SH - 0.04, z)
        return {'busto': 1 - s, 'braccio-' + side: s * (1 - k), 'avambraccio-' + side: s * k}
    if region == 'gamba':
        k = sstep(KNEE + 0.05, KNEE - 0.05, z)
        f = sstep(ANKLE + 0.045, ANKLE - 0.005, z)
        return {'gamba-' + side: 1 - k, 'stinco-' + side: k * (1 - f), 'scarpa-' + side: k * f}
    if region in ('avambraccio', 'gamba+', 'stinco', 'scarpa'):
        return {region.strip('+') + '-' + side: 1}
    # «busto_»: roba rigida appesa al busto (borse, fondine), che non si piega con le gambe
    return {region.strip('_'): 1}


# ---------------------------------------------------------------- la persona che si costruisce
class Body:
    def __init__(self, name, s):
        self.name, self.s = name, s
        self.b = {}       # (slot, strato) -> vertici, facce, colori, pesi
        self.rnd = random.Random(sum(map(ord, name)))
        self.fat = s.get('pancia', 0.0)
        self.bust = s.get('seno', 0.0)
        self.slim = s.get('largo', 1.0)
        self.headk = s.get('testa', 1.0)

    # -------- forme
    def add(self, vs, fs, col, region, slot=None, layer='pezzi'):
        """col: un colore, o una funzione dell'indice del vertice"""
        m = self.b.setdefault((slot, layer), ([], [], [], []))
        n = len(m[0])
        # le facce tutte verso fuori: il volume (con segno) dice se il pezzo è rovesciato
        vol = 0.0
        c = np.mean(np.array(vs), axis=0)
        for f in fs:
            a, b_, d = (np.array(vs[f[0]]) - c, np.array(vs[f[1]]) - c, np.array(vs[f[2]]) - c)
            vol += float(np.dot(a, np.cross(b_, d)))
            if len(f) == 4:
                e = np.array(vs[f[3]]) - c
                vol += float(np.dot(a, np.cross(d, e)))
        if vol < 0:
            fs = [tuple(reversed(f)) for f in fs]
        # di che lato è lo dice il pezzo intero: le cosce larghe passano il centro, e punto per punto un pezzo di
        # pantalone finiva legato all'altra gamba
        side = 's' if c[0] < 0 else 'd'
        for i, v in enumerate(vs):
            m[0].append(tuple(v))
            m[2].append(col(i) if callable(col) else col)
            m[3].append(region(v) if callable(region) else weights(region, v, side))
        m[1].extend(tuple(n + i for i in f) for f in fs)

    def rings(self, rs, col, region, slot=None, cap=(True, True), layer='pezzi'):
        """pelle tesa fra anelli di punti (tutti con lo stesso numero); cap: chiusi all'inizio e alla fine"""
        n = len(rs[0])
        vs = [p for r in rs for p in r]
        fs = [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j)
              for i in range(len(rs) - 1) for j in range(n)]
        c = (lambda i: col(i // n, i % n)) if callable(col) else col
        for on, k in ((cap[0], 0), (cap[1], len(rs) - 1)):
            if on:
                vs.append(tuple(np.mean(np.array(rs[k]), axis=0)))
                m = len(vs) - 1
                fs += [((k * n + (j + 1) % n), k * n + j, m) if k == 0 else (k * n + j, k * n + (j + 1) % n, m) for j in range(n)]
        cc = (lambda i: c(i) if i < n * len(rs) else c(0 if i == n * len(rs) and cap[0] else n * (len(rs) - 1))) if callable(c) else c
        self.add(vs, fs, cc, region, slot, layer)

    def tube(self, pts, rr, col, region, slot=None, seg=10, flat=1.0, cap=(True, True), layer='pezzi', up=(0, 1, 0)):
        """tubo lungo una spezzata; rr: raggi (uno per punto o uno solo); flat: quanto è schiacciato"""
        P = [np.array(p, float) for p in pts]
        if not hasattr(rr, '__len__'):
            rr = [rr] * len(P)
        out = []
        for i, p in enumerate(P):
            d = P[min(i + 1, len(P) - 1)] - P[max(i - 1, 0)]
            d = d / (np.linalg.norm(d) or 1)
            u = np.array(up, float)
            if abs(np.dot(u, d)) > 0.95:
                u = np.array((1.0, 0, 0))
            a = np.cross(d, u)
            a /= np.linalg.norm(a)
            b = np.cross(a, d)
            out.append([tuple(p + a * math.cos(2 * math.pi * j / seg) * rr[i] + b * math.sin(2 * math.pi * j / seg) * rr[i] * flat)
                        for j in range(seg)])
        self.rings(out, col, region, slot, cap, layer)

    def ell(self, c, r, col, region, slot=None, seg=12, n=8, rot=None, p=2.0, layer='pezzi'):
        """palla schiacciata; p > 2: squadrata (una scatola coi bordi tondi)"""
        m = Euler(rot).to_matrix() if rot else None
        q = 2 / p
        sg = lambda v: math.copysign(abs(v) ** q, v)
        rs = []
        for i in range(1, n):
            t = math.pi * i / n
            ring = []
            for j in range(seg):
                a = 2 * math.pi * j / seg
                v = Vector((sg(math.sin(t)) * sg(math.cos(a)) * r[0], sg(math.sin(t)) * sg(math.sin(a)) * r[1], sg(math.cos(t)) * r[2]))
                if m:
                    v = m @ v
                ring.append((c[0] + v.x, c[1] + v.y, c[2] + v.z))
            rs.append(ring)
        self.rings(rs, col, region, slot, layer=layer)

    def box(self, c, r, col, region, slot=None, rot=None, layer='pezzi'):
        self.ell(c, r, col, region, slot, seg=12, n=6, rot=rot, p=6, layer=layer)

    # -------- busto
    def S(self, a, z, off=0.0):
        """punto sulla superficie del busto: a = angolo (0 davanti, + a destra), z = altezza"""
        f = self.fat
        rx, ry, cy = tab([
            (0.50, 0.135, 0.115, 0.0), (0.56, 0.172, 0.138, -0.004), (0.63, 0.196, 0.152, -0.008), (0.72, 0.194, 0.145, -0.002),
            (0.82, 0.190, 0.138, 0.004), (0.94, 0.208, 0.146, 0.006), (1.06, 0.228, 0.150, 0.004), (1.14, 0.232, 0.138, -0.002),
            (1.19, 0.212, 0.118, -0.008), (1.225, 0.165, 0.099, -0.012), (1.25, 0.115, 0.087, -0.012), (1.28, 0.083, 0.08, -0.01),
            (1.36, 0.075, 0.076, 0.0)], z)
        k = self.slim if z < 1.2 else 1 + (self.slim - 1) * sstep(1.27, 1.2, z)
        g = math.exp(-((z - 0.84) / 0.17) ** 2) * f
        rx = rx * k + 0.085 * g
        ry = ry * (0.5 + k / 2) + 0.05 * g
        s, c = math.sin(a), math.cos(a)
        x = (rx + off) * math.copysign(abs(s) ** 0.84, s)
        y = (ry + off) * math.copysign(abs(c) ** 0.84, c)
        if c > 0:
            y += 0.13 * g * c ** 1.3
            if self.bust:
                for sx in (-1, 1):
                    y += self.bust * 0.055 * math.exp(-((x - sx * 0.085) / 0.075) ** 2 - ((z - 1.035) / 0.075) ** 2)
        return (x, y + cy, z)

    def shell(self, z0, z1, col, slot=None, off=0.0, seg=28, step=0.045, hem=True, top=False, wave=0.0, flare=None):
        """un capo che veste il busto da z0 (in basso) a z1; flare: funzione di z, quanto si allarga"""
        n = max(3, int((z1 - z0) / step) + 1)
        rs = []
        zs = [z0 + (z1 - z0) * i / (n - 1) for i in range(n)]

        def ring(z, o):
            out = []
            for j in range(seg):
                a = 2 * math.pi * j / seg
                e = o + (flare(z) if flare else 0)
                if wave:
                    e += wave * sstep(HIP + 0.05, z0, z) * math.cos(a * 7 + 0.6)
                p = self.S(a, max(z, 0.63) if flare else z, e)
                out.append((p[0], p[1], z))
            return out
        if hem:
            rs.append(ring(z0 + 0.05, off - 0.02))  # l'orlo gira dentro: da sotto non si vede il vuoto
            rs.append(ring(z0, off - 0.006))
        rs += [ring(z, off) for z in zs]
        if top:
            rs.append(ring(z1, off - 0.015))
        c = (lambda i, j: col(2 * math.pi * j / seg, zs[min(n - 1, max(0, i - (2 if hem else 0)))])) if callable(col) else col
        self.rings(rs, c, 'busto', slot, cap=(True, True))

    def plate(self, F, u, v, col, region, slot=None, nu=6, nv=6, off=0.006, base=-0.006, layer='pezzi'):
        """pezza cucita su una superficie F(a, b, distanza): u e v sono intervalli, o u una funzione di v"""
        rs = []
        for i in range(nv + 1):
            t = i / nv
            vv = v[0] + (v[1] - v[0]) * t
            uu = u(t) if callable(u) else u
            rs.append([F(uu[0] + (uu[1] - uu[0]) * j / nu, vv(uu, j) if callable(vv) else vv, off) for j in range(nu + 1)])
        # il bordo scende dentro la superficie, tutto attorno
        top = [p for r in rs for p in r]
        w = nu + 1
        fs = [(i * w + j, i * w + j + 1, (i + 1) * w + j + 1, (i + 1) * w + j) for i in range(nv) for j in range(nu)]
        edge = [(0, j) for j in range(nu)] + [(i, nu) for i in range(nv)] + [(nv, nu - j) for j in range(nu)] + [(nv - i, 0) for i in range(nv)]
        low = []
        for i, j in edge:
            t = i / nv
            uu = u(t) if callable(u) else u
            low.append(F(uu[0] + (uu[1] - uu[0]) * j / nu, v[0] + (v[1] - v[0]) * t, base))
        n = len(top)
        vs = top + low
        E = len(edge)
        for k in range(E):
            a, b = edge[k], edge[(k + 1) % E]
            fs.append((b[0] * w + b[1], a[0] * w + a[1], n + k, n + (k + 1) % E))
        cc = (lambda i: col((i % w) / nu, (i // w) / nv) if i < n else mul(col(edge[i - n][1] / nu, edge[i - n][0] / nv), 0.9)) if callable(col) else col
        # il verso: la faccia deve guardare fuori (dalla superficie verso l'esterno)
        p0, p1, p2 = (np.array(vs[k]) for k in fs[len(fs) // 3][:3])
        cen = np.mean(np.array(low), axis=0)
        out_dir = np.mean(np.array(top), axis=0) - cen
        f0 = fs[(nv // 2) * nu + nu // 2]
        p0, p1, p2 = (np.array(vs[k]) for k in f0[:3])
        if np.dot(np.cross(p1 - p0, p2 - p0), out_dir) < 0:
            fs = [tuple(reversed(f)) for f in fs]
        m = self.b.setdefault((slot, layer), ([], [], [], []))
        k0 = len(m[0])
        for i, p in enumerate(vs):
            m[0].append(tuple(p))
            m[2].append(cc(i) if callable(cc) else cc)
            m[3].append(weights(region, p))
        m[1].extend(tuple(k0 + i for i in f) for f in fs)

    def sew(self, a0, a1, z0, z1, col, slot=None, off=0.012, nu=4, nv=4, u=None):
        """pezza sul busto (tasca, revers, fascia)"""
        self.plate(self.S, u or (a0, a1), (z0, z1), col, 'busto', slot, nu, nv, off)

    def button(self, a, z, col, off=0.012, r=0.012):
        p = self.S(a, z, off)
        self.ell(p, (r, r * 0.6, r), col, 'busto', seg=8, n=5, rot=(0, 0, -a))

    # -------- testa
    def H(self, a, e, off=0.0):
        """punto sulla testa: a = giro (0 davanti, + a destra), e = altezza sull'orizzonte (radianti)"""
        k = self.headk
        jaw = self.s.get('mascella', 1.0)
        s, c, se, ce = math.sin(a), math.cos(a), math.sin(e), math.cos(e)
        low = max(0.0, -se)
        x = (0.170 * k + off) * ce ** 0.9 * s
        y = (0.178 * k + off) * ce ** 0.9 * c
        z = (0.218 * k + off) * se
        x *= 1 - (0.30 - 0.14 * jaw) * low ** 1.6
        if c > 0:
            y *= 1 + 0.05 * low * c
            y -= 0.012 * math.exp(-((abs(x) - 0.068) / 0.04) ** 2 - ((z - 0.03) / 0.035) ** 2) * (1 if off < 0.004 else 0)
            y += 0.010 * math.exp(-((abs(x) - 0.09) / 0.05) ** 2 - ((z + 0.05) / 0.05) ** 2) * self.s.get('guanciotte', 1.0)
        else:
            y *= 1 - 0.18 * low
        return (HC[0] + x, HC[1] + y, HC[2] + z)

    def on_head(self, u, v, col, slot=None, nu=10, nv=6, off=0.01, base=-0.006):
        self.plate(self.H, u, v, col, 'testa', slot, nu, nv, off, base)

    def fz(self, x, z, off=0.0):
        """punto della faccia davanti, dati x e z"""
        lo, hi = -1.5, 1.5
        e = math.asin(max(-0.98, min(0.98, (z - HC[2]) / (0.218 * self.headk + off))))
        a = 0.0
        for _ in range(12):
            p = self.H(a, e, off)
            a += (x - p[0]) / 0.17
            a = max(lo, min(hi, a))
        return self.H(a, e, off)

    # -------- in Blender
    def make(self, sc=1.0):
        col = bpy.data.collections.new(self.name)
        bpy.context.scene.collection.children.link(col)
        arm = bpy.data.armatures.new('ossa')
        rig = bpy.data.objects.new(self.name, arm)
        col.objects.link(rig)
        bpy.context.view_layer.objects.active = rig
        bpy.ops.object.mode_set(mode='EDIT')
        for n, (at, _) in BONES.items():
            b = arm.edit_bones.new(n)
            b.head = Vector(at) * sc
            b.tail = b.head + Vector((0, 0, 0.09 * sc))
        for n, (_, up) in BONES.items():
            if up:
                arm.edit_bones[n].parent = arm.edit_bones[up]
        bpy.ops.object.mode_set(mode='OBJECT')
        for (slot, layer), (vs, fs, cs, ws) in self.b.items():
            name = ('colore_' + slot) if slot else layer
            me = bpy.data.meshes.new(name)
            me.from_pydata([tuple(c * sc for c in v) for v in vs], [], fs)
            at = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
            data = np.ones((len(vs), 4), dtype=np.float32)
            data[:, :3] = [[s2l(c) for c in k] for k in cs]
            at.data.foreach_set('color', data.ravel())
            me.color_attributes.active_color = at
            me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
            me.update()
            ob = bpy.data.objects.new(name, me)
            col.objects.link(ob)
            ob.parent = rig
            groups = {n: ob.vertex_groups.new(name=n) for n in BONES}
            for i, w in enumerate(ws):
                tot = sum(w.values()) or 1
                for n, k in sorted(w.items(), key=lambda t: -t[1])[:4]:
                    if k > 0.001:
                        groups[n].add([i], k / tot, 'REPLACE')
            mod = ob.modifiers.new('ossa', 'ARMATURE')
            mod.object = rig
        return rig
