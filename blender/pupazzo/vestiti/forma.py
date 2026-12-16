# Gusci lisci a anelli: per ogni anello (altezza lungo un asse) e ogni angolo, il punto più esterno di quello che
# c'è sotto; il guscio sta fuori di `offset` e viene lisciato senza mai rientrare sotto quel minimo.
import bpy, bmesh, math, sys, os
sys.path.insert(0, os.path.dirname(__file__))
from attrezzi import *
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree

SHOULDER = lambda c: abs(c.x) > 0.25 and c.z > 1.0     # il deltoide va con la manica, non col busto

def target_tree(parts):
    """parts: [(oggetto, 'busto'|'braccio'|None)] -> BVH delle facce scelte, a riposo nel mondo"""
    vs, polys = [], []
    for name, which in parts:
        o = bpy.data.objects[name]
        base = len(vs)
        vs += [o.matrix_world @ v.co for v in o.data.vertices]
        W = gioco.skin_weights(o)
        split = arm_split(o, W) if which else None
        dom = [dominant(w) for w in W]
        for k, p in enumerate(o.data.polygons):
            ce = o.matrix_world @ p.center
            if which == 'busto' and (split[k] or SHOULDER(ce) or sum(dom[i] == 'testa' for i in p.vertices) * 2 > len(p.vertices)): continue
            if which == 'braccio' and not (split[k] or SHOULDER(ce)): continue
            polys.append(tuple(base + i for i in p.vertices))
    return BVHTree.FromPolygons(vs, polys)

def frame(d):
    """due direzioni perpendicolari a d (asse dell'anello); u guarda verso +x o verso -y"""
    d = d.normalized()
    ref = Vector((0, -1, 0)) if abs(d.y) < 0.9 else Vector((1, 0, 0))
    u = (ref - d * ref.dot(d)).normalized()
    v = d.cross(u).normalized()
    return u, v

def outer_radius(tree, center, d, ang, far=0.5):
    u, v = frame(d)
    dirv = (u * math.cos(ang) + v * math.sin(ang)).normalized()
    hit = tree.ray_cast(center + dirv * far, -dirv, far)[0]
    return (hit - center).length if hit else None, dirv

def shell(centers, dirs, n_ang, tree, offset, extra=None, iters=80, min_r=0.02, ang0=0.0, closed=True, ang_span=2 * math.pi, jitter=(), pin_last=False):
    """griglia di raggi R[riga][angolo], lisciata con R >= minimo. extra(riga, angolo) -> spessore in più"""
    rows = len(centers)
    angs = [ang0 + ang_span * j / (n_ang if closed else n_ang - 1) for j in range(n_ang)]
    Rmin, D = [], []
    for i in range(rows):
        rm, dd = [], []
        for j, a in enumerate(angs):
            c = centers[i][j] if isinstance(centers[i], list) else centers[i]
            r, dv = outer_radius(tree, c, dirs[i], a)
            for dz in jitter:      # anche un po' sopra e sotto l'anello: niente scalini sottili persi fra due anelli
                r2, _ = outer_radius(tree, c + dirs[i] * dz, dirs[i], a)
                if r2 is not None and (r is None or r2 > r): r = r2
            add = extra(i, j) if extra else 0
            rm.append((r + offset + add) if r is not None else None); dd.append(dv)
        Rmin.append(rm); D.append(dd)
    # dove non c'è niente sotto, il raggio lo danno i vicini
    R = [[(x if x is not None else min_r) for x in row] for row in Rmin]
    for _ in range(iters):
        N = []
        for i in range(rows):
            row = []
            for j in range(n_ang):
                nb = []
                for di, dj in ((-1, 0), (1, 0), (0, -1), (0, 1)):
                    ii, jj = i + di, j + dj
                    if closed: jj %= n_ang
                    if 0 <= ii < rows and 0 <= jj < n_ang: nb.append(R[ii][jj])
                avg = sum(nb) / len(nb)
                lo = Rmin[i][j] if Rmin[i][j] is not None else 0
                if pin_last and i == rows - 1 and Rmin[i][j] is not None: row.append(lo); continue   # colletto stretto sul collo
                row.append(max(lo, 0.5 * R[i][j] + 0.5 * avg))
            N.append(row)
        R = N
    C = lambda i, j: centers[i][j] if isinstance(centers[i], list) else centers[i]
    pts = [[C(i, j) + D[i][j] * R[i][j] for j in range(n_ang)] for i in range(rows)]
    return pts, angs

def grid_bm(pts, closed=True, color=(1, 1, 1), bm=None, tag=None):
    """quadrati fra righe vicine; ritorna (bm, facce per [riga][colonna])"""
    bm = bm or bmesh.new()
    for k in ('cr', 'cg', 'cb'):
        if k not in bm.faces.layers.float: bm.faces.layers.float.new(k)
    rows, cols = len(pts), len(pts[0])
    V = [[bm.verts.new(p) for p in row] for row in pts]
    F = []
    for i in range(rows - 1):
        fr = []
        for j in range(cols if closed else cols - 1):
            j2 = (j + 1) % cols
            f = bm.faces.new((V[i][j], V[i][j2], V[i + 1][j2], V[i + 1][j]))
            set_fcol(bm, f, color); f.smooth = True; fr.append(f)
        F.append(fr)
    bm.normal_update()
    return bm, F, V

def polyline(points, n):
    """n punti a passo uguale lungo la spezzata, con la direzione"""
    segs = [(points[k], points[k + 1]) for k in range(len(points) - 1)]
    L = [(b - a).length for a, b in segs]; tot = sum(L)
    out = []
    for i in range(n):
        s = tot * i / (n - 1); k = 0
        while k < len(L) - 1 and s > L[k]: s -= L[k]; k += 1
        a, b = segs[k]; t = s / L[k]
        # direzione morbida ai gomiti
        d = (b - a).normalized()
        if k + 1 < len(segs) and t > 0.7: d = d.lerp((segs[k + 1][1] - segs[k + 1][0]).normalized(), (t - 0.7) / 0.6).normalized()
        if k > 0 and t < 0.3: d = (segs[k - 1][1] - segs[k - 1][0]).normalized().lerp(d, 0.5 + t / 0.6).normalized()
        out.append((a.lerp(b, t), d))
    return out
