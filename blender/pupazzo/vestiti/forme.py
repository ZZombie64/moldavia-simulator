# Forme per gli accessori: tubi lungo una linea, anelli, blocchi arrotondati, raggi sulla superficie.
# Ogni faccia ha il suo colore (Mesh.cols, nello stesso ordine delle facce).
import bpy, bmesh, math
from mathutils import Vector
from mathutils.bvhtree import BVHTree


class Mesh:
    def __init__(s):
        s.bm = bmesh.new()
        s.cols = []

    def v(s, p):
        return s.bm.verts.new(Vector(p))

    def f(s, vs, c):
        try:
            face = s.bm.faces.new(vs)
        except ValueError:
            return None
        s.cols.append(tuple(c))
        return face


def _val(x, t):
    return x(t) if callable(x) else x


def _col(c, t, a):
    return c(t, a) if callable(c) else c


def chaikin(pts, n=2, closed=False):
    pts = [Vector(p) for p in pts]
    for _ in range(n):
        out = [] if closed else [pts[0]]
        m = len(pts) if closed else len(pts) - 1
        for i in range(m):
            a, b = pts[i], pts[(i + 1) % len(pts)]
            out += [a.lerp(b, 0.25), a.lerp(b, 0.75)]
        if not closed: out.append(pts[-1])
        pts = out
    return pts


def resample(pts, step, closed=False):
    """punti a distanza costante lungo la linea"""
    pts = [Vector(p) for p in pts]
    if closed: pts = pts + [pts[0]]
    seg = [(pts[i + 1] - pts[i]).length for i in range(len(pts) - 1)]
    total = sum(seg)
    n = max(2, round(total / step))
    out = []
    for k in range(n + (0 if closed else 1)):
        d = total * k / n
        i = 0
        while i < len(seg) - 1 and d > seg[i]:
            d -= seg[i]; i += 1
        out.append(pts[i].lerp(pts[i + 1], min(1, d / seg[i]) if seg[i] else 0))
    return out


def frames(pts, closed=False, normals=None):
    """tangente, normale, binormale per punto; con normals la normale è quella data (resa perpendicolare)"""
    n = len(pts)
    T = []
    for i in range(n):
        a = pts[i - 1] if (closed or i > 0) else pts[i]
        b = pts[(i + 1) % n] if (closed or i < n - 1) else pts[i]
        t = b - a
        T.append(t.normalized() if t.length > 1e-9 else Vector((0, 0, 1)))
    N = []
    if normals is None:
        up = Vector((0, 0, 1)) if abs(T[0].z) < 0.9 else Vector((1, 0, 0))
        nr = (up - T[0] * up.dot(T[0])).normalized()
        for i in range(n):
            if i:
                nr = nr - T[i] * nr.dot(T[i])
                nr = nr.normalized() if nr.length > 1e-9 else N[-1]
            N.append(nr.copy())
    else:
        for i in range(n):
            q = Vector(normals[i]) - T[i] * Vector(normals[i]).dot(T[i])
            N.append(q.normalized() if q.length > 1e-9 else (N[-1] if N else Vector((0, 0, 1))))
    B = [T[i].cross(N[i]) for i in range(n)]
    return T, N, B


def sweep(m, pts, rw, rh, col, seg=10, closed=False, normals=None, caps=True, shape=2.0, cap_col=None):
    """tubo lungo pts: sezione superellisse larga rw (lungo la binormale) e alta rh (lungo la normale).
    rw, rh: numero o funzione di t (0..1); col: rgb o funzione (t, angolo)"""
    pts = [Vector(p) for p in pts]
    T, N, B = frames(pts, closed, normals)
    n = len(pts)
    e = 2.0 / shape
    rings = []
    for i, p in enumerate(pts):
        t = i / (n if closed else max(1, n - 1))
        w, h = _val(rw, t), _val(rh, t)
        ring = []
        for k in range(seg):
            a = 2 * math.pi * k / seg
            c, s = math.cos(a), math.sin(a)
            x = w * math.copysign(abs(c) ** e, c)
            y = h * math.copysign(abs(s) ** e, s)
            ring.append(m.v(p + B[i] * x + N[i] * y))
        rings.append((ring, t))
    last = n if closed else n - 1
    for i in range(last):
        (r0, t0), (r1, _) = rings[i], rings[(i + 1) % n]
        for k in range(seg):
            m.f((r0[k], r0[(k + 1) % seg], r1[(k + 1) % seg], r1[k]), _col(col, t0, 2 * math.pi * (k + 0.5) / seg))
    if caps and not closed:
        for (ring, t), sign in ((rings[0], -1), (rings[-1], 1)):
            c = m.v(sum((v.co for v in ring), Vector()) / seg)
            cc = cap_col if cap_col is not None and t > 0.5 else _col(col, t, 0)
            for k in range(seg):
                vs = (ring[k], ring[(k + 1) % seg], c) if sign > 0 else (ring[(k + 1) % seg], ring[k], c)
                m.f(vs, cc)
    return rings


def torus(m, c, axis, R, r, col, nu=12, nv=6, u_dir=None, stretch=1.0):
    """anello attorno ad axis; stretch allunga lungo u_dir"""
    axis = Vector(axis).normalized()
    u = Vector(u_dir) if u_dir is not None else (Vector((1, 0, 0)) if abs(axis.x) < 0.9 else Vector((0, 1, 0)))
    u = (u - axis * u.dot(axis)).normalized()
    w = axis.cross(u)
    c = Vector(c)
    grid = []
    for i in range(nu):
        a = 2 * math.pi * i / nu
        d = u * math.cos(a) * stretch + w * math.sin(a)
        rd = (u * math.cos(a) + w * math.sin(a))
        row = []
        for j in range(nv):
            b = 2 * math.pi * j / nv
            row.append(m.v(c + d * R + rd * (r * math.cos(b)) + axis * (r * math.sin(b))))
        grid.append(row)
    for i in range(nu):
        for j in range(nv):
            m.f((grid[i][j], grid[(i + 1) % nu][j], grid[(i + 1) % nu][(j + 1) % nv], grid[i][(j + 1) % nv]),
                _col(col, i / nu, j / nv))


def blob(m, c, X, Y, Z, col, e1=0.35, e2=0.35, nu=16, nv=10):
    """blocco arrotondato (superellissoide) di semiassi X, Y, Z (vettori); col: rgb o funzione (u, v, w)"""
    c, X, Y, Z = Vector(c), Vector(X), Vector(Y), Vector(Z)
    f = lambda w, e: math.copysign(abs(w) ** e, w)
    rows = []
    for j in range(1, nv):
        th = -math.pi / 2 + math.pi * j / nv
        row = []
        for i in range(nu):
            ph = 2 * math.pi * i / nu
            row.append((f(math.cos(th), e1) * f(math.cos(ph), e2), f(math.cos(th), e1) * f(math.sin(ph), e2), f(math.sin(th), e1)))
        rows.append(row)
    P = lambda q: c + X * q[0] + Y * q[1] + Z * q[2]
    V = [[m.v(P(q)) for q in row] for row in rows]
    bot, top = m.v(c - Z), m.v(c + Z)
    cf = (lambda q: col(*q)) if callable(col) else (lambda q: col)
    for j in range(len(V) - 1):
        for i in range(nu):
            q = rows[j][i]
            m.f((V[j][i], V[j][(i + 1) % nu], V[j + 1][(i + 1) % nu], V[j + 1][i]), cf(q))
    for i in range(nu):
        m.f((V[0][(i + 1) % nu], V[0][i], bot), cf((0, 0, -1)))
        m.f((V[-1][i], V[-1][(i + 1) % nu], top), cf((0, 0, 1)))


def slab(m, outline, normal, thick, col, inset_center=None):
    """lastra piatta dal contorno chiuso (punti 3D), spessa thick lungo normal"""
    n = Vector(normal).normalized() * (thick / 2)
    cen = sum((Vector(p) for p in outline), Vector()) / len(outline)
    A = [m.v(Vector(p) + n) for p in outline]
    Bv = [m.v(Vector(p) - n) for p in outline]
    ca, cb = m.v(cen + n), m.v(cen - n)
    k = len(outline)
    for i in range(k):
        j = (i + 1) % k
        m.f((A[i], A[j], ca), col)
        m.f((Bv[j], Bv[i], cb), col)
        m.f((A[j], A[i], Bv[i], Bv[j]), col)


class Env:
    """superfici dove appoggiarsi: il raggio prende la prima che trova (la più esterna)"""
    def __init__(s, names):
        s.trees = []
        for n in names:
            if n not in bpy.data.objects: continue
            o = bpy.data.objects[n]
            s.trees.append(BVHTree.FromPolygons([o.matrix_world @ v.co for v in o.data.vertices],
                                                [tuple(p.vertices) for p in o.data.polygons]))

    def ray(s, origin, d, far=3.0):
        origin, d = Vector(origin), Vector(d).normalized()
        best = None
        for t in s.trees:
            loc, nor, _, dist = t.ray_cast(origin, d, far)
            if loc is not None and (best is None or dist < best[2]):
                if nor.dot(d) > 0: nor = -nor
                best = (loc, nor, dist)
        return best

    def toward(s, target, d, far=1.0):
        """punto della superficie verso target arrivando da target + d*far"""
        d = Vector(d).normalized()
        return s.ray(Vector(target) + d * far, -d, far * 2)
