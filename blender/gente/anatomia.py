# Faccia, capelli, cappelli, braccia, gambe e scarpe della gente (corpo.py fa lo scheletro e le superfici).
import math
import numpy as np
from corpo import *

TAU = 2 * math.pi


# ---------------------------------------------------------------- testa
def testa(B):
    s = B.s
    # il collo e la testa, una pelle ciascuno
    B.rings([[(0.078 * k * math.cos(TAU * j / 14), -0.012 + 0.076 * k * math.sin(TAU * j / 14) + dy, z) for j in range(14)]
             for z, k, dy in ((1.19, 1.25, 0), (1.24, 1.08, 0), (1.29, 0.98, 0.0), (1.34, 0.97, 0.004), (1.40, 1.05, 0.004))],
            ND, 'collo', 'pelle')
    es = [rad(d) for d in (-84, -72, -60, -49, -39, -30, -21, -12, -4, 4, 12, 21, 32, 45, 60, 75)]
    seg = 28
    B.rings([[B.H(TAU * j / seg, e) for j in range(seg)] for e in es], N, 'testa', 'pelle')
    # orecchie: il padiglione e il buco
    if not s.get('orecchie_coperte'):
        for sx in (-1, 1):
            c = (sx * 0.170 * B.headk, -0.012, 1.505)
            B.ell(c, (0.022, 0.034, 0.05), N, 'testa', 'pelle', seg=10, n=7, rot=(0.12, 0, sx * -0.35))
            B.ell((c[0] + sx * 0.014, c[1] + 0.008, c[2] + 0.002), (0.01, 0.017, 0.03), mul(ND, 0.85), 'testa', 'pelle', seg=8, n=5, rot=(0.12, 0, sx * -0.35))
    # naso: dorso, punta, narici
    k = s.get('naso', 1.0)
    y0 = B.fz(0, 1.50)[1]
    red = s.get('naso_rosso')
    B.tube([(0, y0 - 0.012, 1.565), (0, y0 + 0.008 * k, 1.53), (0, y0 + 0.024 * k, 1.503)], [0.014, 0.018 * k, 0.026 * k], N, 'testa', 'pelle', seg=10)
    B.ell((0, y0 + 0.026 * k, 1.492), (0.032 * k, 0.03 * k, 0.027 * k), (0.9, 0.42, 0.36) if red else NL, 'testa', None if red else 'pelle', seg=12, n=8)
    for sx in (-1, 1):
        B.ell((sx * 0.024 * k, y0 + 0.01 * k, 1.485), (0.017 * k, 0.02 * k, 0.016 * k), N, 'testa', 'pelle', seg=8, n=6)
    occhi(B)
    bocca(B)
    guance(B)
    peli(B)
    capelli(B)
    hat = CAPPELLI.get(s.get('cappello'))
    if hat:
        hat(B)
    if s.get('occhiali'):
        occhiali(B)


def occhi(B):
    s = B.s
    ex, ey, ez = EYE
    ey += (B.headk - 1) * 0.155      # la testa grossa porta avanti anche gli occhi
    ex *= B.headk
    iris = s.get('occhi', (0.30, 0.19, 0.1))
    droop = s.get('palpebre', 7)          # gradi: quanto pende la palpebra a occhi aperti
    for sx in (-1, 1):
        B.ell((sx * ex, ey, ez), (0.040, 0.034, 0.038), (0.96, 0.95, 0.91), 'testa', seg=14, n=9)
        # iride, pupilla e luce: dischi un po' bombati sulla palla
        for r, d, c in ((0.0205, 0.0290, iris), (0.0115, 0.0318, (0.03, 0.03, 0.03))):
            B.ell((sx * (ex - 0.005), ey + d, ez - 0.001), (r, 0.0062, r), c, 'testa', seg=12, n=5)
        B.ell((sx * (ex - 0.005) - 0.007, ey + 0.0375, ez + 0.008), (0.0045, 0.003, 0.0045), (1, 1, 1), 'testa', seg=6, n=4)
        # le palpebre: gusci attorno alla palla. Quella di sopra gira con l'osso «palpebre» (chiude a -75°)
        for e0, e1, reg in ((30 - droop, 168, 'palpebre'), (-88, -34, 'testa')):
            m, n = (10 if reg == 'palpebre' else 4), 7
            w = n + 1
            q = (m + 1) * w
            vs, fs = [], []
            for o in (1.0, 0.86):
                for i in range(m + 1):
                    e = rad(e0 + (e1 - e0) * i / m)
                    for j in range(n + 1):
                        a = rad(-88 + 176 * j / n)
                        vs.append((sx * ex + 0.0445 * o * math.sin(a), ey + 0.0415 * o * math.cos(a) * math.cos(e),
                                   ez + 0.0425 * o * math.cos(a) * math.sin(e)))
            for i in range(m):
                for j in range(n):
                    fs.append((i * w + j, i * w + j + 1, (i + 1) * w + j + 1, (i + 1) * w + j))
            r = 0 if reg == 'palpebre' else m * w      # l'orlo che si vede
            for j in range(n):
                f = (r + j + 1, r + j, q + r + j, q + r + j + 1)
                fs.append(f if r == 0 else tuple(reversed(f)))
            lid = s.get('ombretto') if reg == 'palpebre' else None
            B.add(vs, fs, lid or (lambda i, r=r: mul(ND, 0.8) if r <= i % q < r + w else mul(N, 0.94)), reg, None if lid else 'pelle')


def bocca(B):
    s = B.s
    z = 1.418
    w = s.get('bocca', 0.045)
    lip = s.get('rossetto') or (0.66, 0.36, 0.32)
    smile = s.get('sorriso', 0.006)
    fat = 0.009 if s.get('rossetto') else 0.0065
    for up, k in ((1, 1.0), (-1, 1.15)):
        pts = []
        for i in range(9):
            t = i / 4 - 1
            bow = 0.004 * (1 - abs(abs(t) - 0.35) * 2) if up > 0 else -0.002 * (1 - t * t)
            p = B.fz(t * w, z + up * fat * 0.75 * (1 - t * t) + smile * t * t + bow)
            pts.append((p[0], p[1] + 0.001, p[2]))
        rr = [fat * k * (0.35 + 0.65 * math.sqrt(max(0, 1 - (i / 4 - 1) ** 2))) for i in range(9)]
        B.tube(pts, rr, mul(lip, 1 if up > 0 else 1.12), 'testa', seg=7)
    line = [B.fz((i / 3 - 1) * w * 0.96, z + smile * (i / 3 - 1) ** 2) for i in range(7)]
    B.tube([(p[0], p[1] + 0.0045, p[2]) for p in line], 0.0025, (0.25, 0.1, 0.09), 'testa', seg=5)
    if s.get('sigaretta'):
        x, y, zz = B.fz(0.025, z)
        B.tube([(x, y, zz), (x + 0.012, y + 0.075, zz - 0.008)], 0.005, WHITE, 'testa', seg=6)
        B.ell((x + 0.0125, y + 0.078, zz - 0.0085), (0.0055, 0.006, 0.0055), (0.9, 0.35, 0.1), 'testa', seg=6, n=4)
    if s.get('pipa'):
        x, y, zz = B.fz(0.03, z)
        B.tube([(x, y - 0.005, zz), (x + 0.02, y + 0.05, zz - 0.012), (x + 0.03, y + 0.085, zz - 0.03)], 0.006, (0.12, 0.08, 0.06), 'testa', seg=6)
        B.tube([(x + 0.03, y + 0.085, zz - 0.045), (x + 0.03, y + 0.087, zz - 0.02), (x + 0.03, y + 0.087, zz + 0.012), (x + 0.03, y + 0.087, zz + 0.008)],
               [0.012, 0.02, 0.019, 0.01], (0.36, 0.2, 0.11), 'testa', seg=10)


def guance(B):
    s = B.s
    if s.get('guance'):
        for sx in (-1, 1):
            p = B.fz(sx * 0.098, 1.463)
            B.ell((p[0], p[1] - 0.004, p[2]), (0.034, 0.0065, 0.024), (0.92, 0.60, 0.52), 'testa', seg=10, n=6, rot=(0, 0, -sx * 0.6))
    if s.get('rughe'):
        dark = mul(ND, 0.82)
        for sx in (-1, 1):
            # le pieghe dal naso alla bocca e le zampe di gallina
            B.tube([B.fz(sx * x, z) for x, z in ((0.036, 1.475), (0.05, 1.452), (0.057, 1.425))], [0.002, 0.004, 0.002], dark, 'testa', 'pelle', seg=5)
            for d in (0.012, -0.008):
                B.tube([B.fz(sx * x, 1.545 + d * k) for x, k in ((0.114, 1), (0.128, 1.7))], 0.0025, dark, 'testa', 'pelle', seg=5)
        for z in (1.628, 1.645):
            B.tube([B.fz(x, z + 0.004 * math.cos(x * 40)) for x in (-0.06, -0.03, 0, 0.03, 0.06)], 0.0028, dark, 'testa', 'pelle', seg=5)


def peli(B):
    """sopracciglia, baffi, barba"""
    s = B.s
    c = s.get('sopracciglia')
    ang, th = s.get('cipiglio', 0.0), s.get('sopr', 0.0085)
    for sx in (-1, 1):
        pts = [B.fz(sx * (0.028 + 0.082 * t), 1.602 + 0.012 * math.sin(t * math.pi) + ang * (t - 0.5), 0.004) for t in (0, 0.25, 0.5, 0.75, 1)]
        B.tube(pts, [th * k for k in (0.75, 1.1, 1.1, 0.85, 0.4)], c or N, 'testa', None if c else 'capelli', seg=7, flat=0.8)
    m = s.get('baffi')
    if m:
        col, kind = m
        drop, r = {'folti': (0.016, 0.015), 'spioventi': (0.05, 0.013), 'sottili': (0.006, 0.006), 'manubrio': (-0.012, 0.012)}[kind]
        for sx in (-1, 1):
            pts = [B.fz(sx * x, 1.446 - drop * k, 0.004) for x, k in ((0.004, 0), (0.025, 0.1), (0.048, 0.5), (0.066, 1.0))]
            B.tube(pts, [r * 0.8, r, r * 0.9, r * 0.35], lambda i, j: mul(col, 1.18 if j % 2 else 0.9), 'testa', seg=8)
    b = s.get('barba')
    if b:
        col, kind = b
        if kind == 'sfatta':
            # appena un'ombra attaccata alla pelle
            B.on_head((rad(-100), rad(100)), (rad(-74), rad(-30)), lambda u, v: mul(col, 1 + 0.1 * math.sin(u * 90) * math.sin(v * 40)), None, 22, 5, 0.0022, -0.003)
        else:
            long = {'corta': 0.0, 'piena': 0.06, 'lunga': 0.2}[kind]

            def F(a, e, o):
                k = sstep(rad(-26), rad(-62), e)
                x, y, z = B.H(a, e, (0.004 + 0.026 * k + 0.004 * math.sin(a * 17)) if o > 0 else o)
                return (x * (1 - 0.25 * k * (long > 0.1)), y + 0.015 * k * (long > 0), z - long * k * max(0.0, math.cos(a)) ** 1.5)
            sh = lambda u, v: mul(col, 0.88 + 0.24 * (math.sin(u * 70) > 0))
            B.plate(F, (rad(-104), rad(104)), (rad(-78), rad(-37)), sh, 'testa', None, 26, 7, 0.01, -0.004)
            for u in ((rad(70), rad(104)), (rad(-104), rad(-70))):   # le basette che salgono ai capelli
                B.on_head(u, (rad(-40), rad(4)), sh, None, 5, 5, 0.008)


def ciocche(B, off, lo, k=26, deep=0.005, top=1.0, sweep=0.0, nu=44, nv=10):
    """calotta di capelli pettinati: lo(a) = dove finisce (radianti), con i solchi delle ciocche"""
    def F(a, e, o):
        if o <= 0:
            return B.H(a, e, -0.006)
        t = (math.pi / 2 - e) / (math.pi / 2 - lo(a))
        r = off * (0.35 + 0.65 * sstep(1.0, 0.86, t)) * (1 + (top - 1) * (1 - t)) + deep * math.sin(a * k + sweep * t * 6) * min(1, t * 2.5)
        return B.H(a, e, max(0.002, r))
    rs = [[F(TAU * j / nu, math.pi / 2 - (math.pi / 2 - lo(TAU * j / nu)) * i / nv, 1) for j in range(nu)] for i in range(1, nv + 1)]
    rs.append([F(TAU * j / nu, lo(TAU * j / nu), 0) for j in range(nu)])
    B.rings(rs, lambda i, j: mul(N, 0.9 + 0.16 * (math.sin(TAU * j / nu * k + sweep * i / nv * 6) > 0)), 'testa', 'capelli')


def orlo(rows):
    """dove finisce una calotta, per giro (0 davanti, simmetrico): righe (giro, gradi)"""
    return lambda a: rad(tab(rows, abs(((a + math.pi) % TAU) - math.pi))[0])


def attacco(front=38, tempie=10, dietro=-38, lato=-8):
    """l'attaccatura dei capelli: fronte, tempie, nuca, orecchie (gradi)"""
    return orlo([(0, front), (0.6, front - 2), (1.1, tempie), (1.45, lato), (1.9, lato - 4), (2.5, dietro), (math.pi, dietro)])


def capelli(B):
    s = B.s
    st = s.get('capelli')
    hat = s.get('cappello')      # sotto un cappello i capelli stanno schiacciati
    lock = lambda pts, rr, i, seg=7: B.tube(pts, rr, (N, ND, NL)[i % 3], 'testa', 'capelli', seg=seg)
    if st in ('corti', 'riga'):
        ciocche(B, 0.012 if hat else 0.020, attacco(40, 14), top=0.3 if hat else (1.25 if st == 'corti' else 1.0), sweep=0.5, deep=0.002 if hat else 0.005)
        for i in range(0 if hat else 6):      # il ciuffo pettinato di lato
            a = rad(-34 + 62 * i / 5)
            lock([B.H(a, rad(62), 0.02), B.H(a + 0.12, rad(46), 0.03), B.H(a + 0.3, rad(38), 0.016)], [0.017, 0.02, 0.008], i)
    elif st == 'rasati':
        ciocche(B, 0.007, attacco(40, 16, -34, 2), k=60, deep=0.001)
    elif st == 'spettinati':
        ciocche(B, 0.026, attacco(), top=1.4, k=15, deep=0.008)
        for i in range(17):
            a = B.rnd.uniform(-math.pi, math.pi)
            e = rad(B.rnd.uniform(38, 80))
            d = B.rnd.uniform(-0.5, 0.5)
            lock([B.H(a, e, 0.012), B.H(a + d * 0.5, e - 0.05, 0.05), B.H(a + d, e - 0.2, 0.062)], [0.02, 0.016, 0.004], i, 6)
    elif st == 'ciuffo':
        ciocche(B, 0.02, attacco(42, 16), top=1.2, sweep=0.8)
        for i in range(5):
            a = rad(-24 + 12 * i)
            lock([B.H(a, rad(68), 0.02), B.H(a * 1.2, rad(50), 0.045), B.H(a * 1.5 + 0.1, rad(36), 0.03)], [0.016, 0.018, 0.005], i)
    elif st == 'corona':
        # pelato in cima, i capelli restano attorno
        F = lambda a, e, o: B.H(a, e, 0.001 + 0.016 * sstep(rad(18), rad(6), e) * sstep(rad(70), rad(92), abs(((a + math.pi) % TAU) - math.pi)) + 0.003 * math.sin(a * 26) if o > 0 else -0.005)
        B.plate(F, (rad(72), rad(288)), (rad(-34), rad(18)), lambda u, v: mul(N, 0.9 + 0.15 * (math.sin(u * 95) > 0)), 'testa', 'capelli', 34, 5)
    elif st == 'crocchia':
        ciocche(B, 0.018, attacco(38, 14, -40, -2), k=30, deep=0.003)
        c = B.H(math.pi, rad(22), 0.045)
        for i in range(3):
            r = 0.05 - 0.013 * i
            B.tube([(c[0] + r * math.cos(TAU * j / 12), c[1] - 0.018 * i, c[2] + r * math.sin(TAU * j / 12)) for j in range(13)], 0.022,
                   ND if i % 2 else N, 'testa', 'capelli', seg=7, up=(0, 0, 1))
        B.ell((c[0], c[1] - 0.02, c[2]), (0.045, 0.04, 0.045), ND, 'testa', 'capelli', seg=10, n=6)
    elif st == 'permanente':
        # la permanente gonfia: tanti riccioli
        ciocche(B, 0.03, attacco(38, 6, -44, -30), k=12, deep=0.006)
        lo = attacco(36, 4, -48, -36)
        for i in range(86):
            e = math.asin(1 - 1.55 * (i + 0.5) / 86)
            a = i * 2.39996
            if e > lo(a):
                B.ell(B.H(a, e, 0.036), (0.027,) * 3, (N, ND, NL)[i % 3], 'testa', 'capelli', seg=7, n=5)
    elif st in ('lunghi', 'caschetto'):
        ciocche(B, 0.021, attacco(44, 18, -44, -30), k=22, deep=0.004, top=0.3 if hat else 1.0)
        bob = st == 'caschetto'
        n, m = 22, 5
        for i in range(n):
            a = rad(62) + (TAU - rad(124)) * i / (n - 1)
            z1 = (1.36 if bob else s.get('lunghezza', 1.02) + B.rnd.uniform(-0.03, 0.03)) + 0.06 * (1 - max(0.0, -math.cos(a)))
            pts = [B.H(a, rad(36), 0.012), B.H(a, rad(8), 0.022), B.H(a, rad(-18), 0.028)]
            x, y, z = pts[-1]
            for j in range(1, m + 1):
                t = j / m
                zz = z + (z1 - z) * t
                px, py = x * (1 + 0.12 * t) + 0.010 * math.sin(t * 7 + i * 1.7) * (not bob), y - 0.012 * t
                if zz < 1.26:      # sulle spalle e sulla schiena ci si appoggia, non le buca
                    sx, sy, _ = B.S(math.atan2(px, py), zz, 0.04)
                    if abs(px) + abs(py) < abs(sx) + abs(sy):
                        px, py = sx, sy
                pts.append((px, py, zz))
            lock(pts, [0.012, 0.022, 0.026] + [0.026 - 0.02 * (j / m) ** 3 for j in range(1, m + 1)], i)
    elif st == 'coda':
        ciocche(B, 0.014, attacco(38, 14, -42, -4), k=28, deep=0.003, top=0.3 if hat else 1.0)
        _, y, z = B.H(math.pi, rad(34), 0.02)
        B.tube([(0, y, z), (0, y - 0.03, z + 0.005)], 0.026, s.get('elastico', (0.85, 0.25, 0.35)), 'testa', seg=10)
        lock([(0, y - 0.03, z + 0.005), (0, y - 0.085, z - 0.03), (0, y - 0.09, z - 0.13), (0.01, y - 0.06, z - 0.24)], [0.022, 0.036, 0.034, 0.006], 0, 9)


# ---------------------------------------------------------------- cappelli e fazzoletti
def giro(B, e, off, n=28):
    return [B.H(TAU * j / n, rad(e), off) for j in range(n)]


def disco(cx, cy, z, rx, ry, n=28, tilt=0.0):
    return [(cx + rx * math.sin(TAU * j / n), cy + ry * math.cos(TAU * j / n), z + tilt * math.cos(TAU * j / n)) for j in range(n)]


def visiera(B, z, col, w=0.15, out=0.095, giu=0.03, spesso=0.007):
    """la visiera: mezza luna che esce dalla fronte"""
    def P(t, o, dz):
        return ((0.165 + 0.012 * o) * math.sin(t) * (w / 0.15), 0.158 * math.cos(t) + out * o * max(0, math.cos(t)) ** 0.8, z - giu * o * math.cos(t) + dz)
    ts = [rad(-72 + 12 * i) for i in range(13)]
    B.rings([[P(t, 0, spesso), P(t, 0.55, spesso), P(t, 1, spesso * 0.4), P(t, 1, -spesso * 0.6), P(t, 0.55, -spesso), P(t, 0, -spesso)] for t in ts], col, 'testa')


def c_coppola(B):
    z = 1.625
    B.rings([giro(B, 24, -0.003), giro(B, 26, 0.012), disco(0, 0.0, z + 0.025, 0.182, 0.192), disco(0, 0.022, z + 0.05, 0.196, 0.215, tilt=-0.012),
             disco(0, 0.02, z + 0.082, 0.172, 0.196, tilt=-0.016), disco(0, 0.004, z + 0.112, 0.105, 0.122, tilt=-0.012), disco(0, -0.004, z + 0.122, 0.04, 0.045)],
            lambda i, j: mul(N, (0.93 if j % 7 == 0 else 1.0) if i > 2 else 0.86), 'testa', 'berretto')
    visiera(B, z + 0.022, (0.16, 0.15, 0.15), 0.135, 0.075, 0.026)
    B.ell((0, -0.004, z + 0.128), (0.013, 0.013, 0.008), ND, 'testa', 'berretto', seg=8, n=5)


def c_lana(B):
    n = 36
    rs = [[B.H(TAU * j / n, rad(90 - 9 * i), 0.03 - 0.001 * i + 0.003 * (-1) ** j) for j in range(n)] for i in range(1, 9)]
    B.rings(rs + [giro(B, 18, -0.004, n)], lambda i, j: mul(N, 1.05 if j % 2 else 0.88), 'testa', 'berretto')
    # il risvolto a coste
    rib = lambda e, o: [B.H(TAU * j / n, rad(e), o + 0.0035 * (j % 2)) for j in range(n)]
    B.rings([rib(14, 0.0), rib(13, 0.026), rib(20, 0.034), rib(29, 0.031), rib(31, 0.012)], lambda i, j: mul(NL, 1.05 if j % 2 else 0.85), 'testa', 'berretto')
    if B.s.get('pompon'):
        B.ell((0, 0, 1.785), (0.036, 0.036, 0.034), WHITE, 'testa', seg=10, n=7)


def c_fazzoletto(B):
    """il fazzoletto annodato sotto il mento, coi fiori"""
    lo = orlo([(0, 44), (0.5, 40), (0.95, 12), (1.25, -30), (1.5, -58), (2.2, -66), (math.pi, -62)])
    n, m = 40, 11

    def pt(j, t, o):
        a = TAU * j / n
        return B.H(a, math.pi / 2 - (math.pi / 2 - lo(a)) * t, o + 0.004 * math.sin(a * 9 + t * 5) * t)
    rs = [[pt(j, i / m, 0.027 + (0.006 if i == m else 0)) for j in range(n)] for i in range(1, m + 1)]
    rs.append([pt(j, 1, 0.004) for j in range(n)])
    B.rings(rs, lambda i, j: mul(N, 0.86 if i >= m - 1 else (1.0 if (j + i) % 5 else 0.93)), 'testa', 'fazzoletto')
    # la punta sulla nuca, che scende sulla schiena
    B.rings([[(w * math.sin(TAU * j / 10), y + t * math.cos(TAU * j / 10), z) for j in range(10)]
             for z, w, y, t in ((1.42, 0.12, -0.165, 0.03), (1.32, 0.105, -0.155, 0.022), (1.22, 0.07, -0.16, 0.016), (1.13, 0.018, -0.168, 0.008))], N, 'testa', 'fazzoletto')
    # i lembi che si chiudono sotto il mento, il nodo, le code
    for sx in (-1, 1):
        B.tube([B.H(sx * 1.25, rad(-40), 0.02), (sx * 0.085, 0.09, 1.315), (sx * 0.02, 0.125, 1.278)], [0.034, 0.028, 0.018], N, 'testa', 'fazzoletto', seg=9, flat=0.6)
        B.tube([(sx * 0.01, 0.13, 1.275), (sx * 0.035, 0.15, 1.235), (sx * 0.05, 0.158, 1.17)], [0.012, 0.022, 0.012], ND, 'collo', 'fazzoletto', seg=8, flat=0.5)
    B.ell((0, 0.132, 1.275), (0.026, 0.02, 0.02), ND, 'testa', 'fazzoletto', seg=10, n=6)
    cols = B.s.get('fiori')
    for i in range(30 if cols else 0):
        a, t = TAU * ((i * 0.7549) % 1), 0.18 + 0.74 * ((i * 0.5698) % 1)
        p = np.array(pt(int(a / TAU * n) % n, t, 0.030))
        d = p - np.array(HC)
        d /= np.linalg.norm(d)
        u = np.cross(d, (0.1, 0.2, 1.0))
        u /= np.linalg.norm(u)
        v = np.cross(d, u)
        for k in range(5):
            B.ell(p + (u * math.cos(TAU * k / 5) + v * math.sin(TAU * k / 5)) * 0.0095, (0.0075,) * 3, cols[i % len(cols)], 'testa', seg=5, n=4)
        B.ell(p + d * 0.003, (0.006,) * 3, (0.3, 0.45, 0.22), 'testa', seg=5, n=4)


def c_piatto(B):
    """il berretto rigido con la visiera (milizia, guardie, capitano, posta)"""
    s = B.s
    c = s.get('berretto', (0.12, 0.14, 0.22))
    big = s.get('piatto', 1.0)
    z = 1.622
    B.rings([giro(B, 22, -0.003), disco(0, 0.0, z - 0.004, 0.182, 0.192), disco(0, 0.0, z + 0.048, 0.182, 0.192), disco(0, 0, z + 0.05, 0.17, 0.18)],
            s.get('fascia', (0.07, 0.07, 0.08)), 'testa')
    B.rings([disco(0, 0.0, z + 0.046, 0.175, 0.186), disco(0, 0.004, z + 0.052, 0.186, 0.197), disco(0, 0.01, z + 0.088, 0.222 * big, 0.23 * big, tilt=0.014),
             disco(0, 0.01, z + 0.102, 0.226 * big, 0.235 * big, tilt=0.02), disco(0, 0.008, z + 0.116, 0.20 * big, 0.208 * big, tilt=0.02),
             disco(0, 0.0, z + 0.136, 0.12, 0.12, tilt=0.01), disco(0, 0.0, z + 0.139, 0.05, 0.05)], c, 'testa')
    if s.get('filetto'):
        for zz, r, t in ((z + 0.05, 0.1875, 0.0), (z + 0.1, 0.2275 * big, 0.02)):
            d = disco(0, 0.006, zz, r, r * 1.045, tilt=t)
            B.tube(d + d[:1], 0.004, s['filetto'], 'testa', seg=5, cap=(False, False))
    visiera(B, z + 0.006, (0.05, 0.05, 0.055), 0.14, 0.088, 0.04)
    g = s.get('stemma', (0.85, 0.66, 0.25))
    y = 0.19
    B.ell((0, y + 0.002, z + 0.03), (0.024, 0.008, 0.024), g, 'testa', seg=12, n=5)
    for i in range(5):
        a = math.pi / 2 + TAU * i / 5
        B.ell((0.017 * math.cos(a), y + 0.009, z + 0.03 + 0.017 * math.sin(a)), (0.007, 0.004, 0.007), mul(g, 1.12), 'testa', seg=6, n=4)
    B.ell((0, y + 0.011, z + 0.03), (0.009, 0.004, 0.009), s.get('stella', (0.7, 0.12, 0.1)), 'testa', seg=8, n=4)
    B.tube([(0.135 * math.sin(rad(d)), 0.196 * math.cos(rad(d)) + 0.004, z + 0.006) for d in range(-50, 51, 10)], 0.0045, s.get('cordoncino', g), 'testa', seg=5)


def c_cuffia(B):
    """la cuffia da notte arricciata"""
    lo = orlo([(0, 38), (0.8, 24), (1.3, -14), (1.7, -30), (math.pi, -36)])
    n = 44
    A = [TAU * j / n for j in range(n)]
    rs = [[B.H(a, math.pi / 2 - (math.pi / 2 - lo(a)) * i / 8, 0.042 - 0.02 * (i / 8) ** 3 + 0.004 * math.cos(j * math.pi / 2)) for j, a in enumerate(A)] for i in range(1, 9)]
    for de, o in ((0.03, 0.03), (0.14, 0.03), (0.1, 0.004)):       # la balza
        rs.append([B.H(a, lo(a) - de, o + 0.014 * (j % 2) * (o > 0.01)) for j, a in enumerate(A)])
    B.rings(rs, lambda i, j: mul(NL, (1.12 if j % 2 else 0.95) if i > 7 else (1.0 if j % 4 else 0.92)), 'testa', 'fazzoletto')
    B.tube([B.H(TAU * j / 24, lo(TAU * j / 24) + 0.02, 0.031) for j in range(25)], 0.006, (0.62, 0.7, 0.86), 'testa', seg=5, cap=(False, False))


def c_notte(B):
    """il berretto da notte a punta, che ricade di lato col pon pon"""
    n = 24
    rs = [giro(B, 20, -0.003, n), giro(B, 22, 0.018, n), giro(B, 40, 0.02, n), giro(B, 56, 0.026, n)]
    for c, r, d in (((0.0, -0.02, 1.765), 0.105, (0.1, -0.3, 1)), ((0.03, -0.055, 1.80), 0.078, (0.5, -0.6, 0.7)), ((0.085, -0.10, 1.80), 0.056, (0.8, -0.5, 0.1)),
                    ((0.145, -0.135, 1.755), 0.042, (0.7, -0.3, -0.7)), ((0.185, -0.15, 1.68), 0.028, (0.3, -0.1, -1)), ((0.2, -0.15, 1.62), 0.014, (0.1, 0, -1))):
        d = np.array(d, float)
        d /= np.linalg.norm(d)
        a = np.cross((0, 1, 0), d)
        a /= np.linalg.norm(a)
        b = np.cross(d, a)
        rs.append([tuple(np.array(c) + a * r * math.sin(TAU * j / n) + b * r * math.cos(TAU * j / n)) for j in range(n)])
    B.rings(rs, lambda i, j: mul(N, 1.18 if i % 2 else 0.86), 'testa', 'berretto')
    B.rings([giro(B, 15, 0.0, n), giro(B, 15, 0.026, n), giro(B, 26, 0.03, n), giro(B, 28, 0.01, n)], WHITE, 'testa')
    B.ell((0.2, -0.15, 1.595), (0.03,) * 3, WHITE, 'testa', seg=10, n=7)


def c_kamilavka(B):
    """il copricapo nero del prete: un cilindro che si allarga in cima"""
    k = (0.09, 0.085, 0.1)
    z = 1.63
    B.rings([giro(B, 23, -0.003), disco(0, 0, z, 0.176, 0.186), disco(0, -0.005, z + 0.09, 0.186, 0.194), disco(0, -0.01, z + 0.17, 0.2, 0.206),
             disco(0, -0.01, z + 0.178, 0.188, 0.194)], lambda i, j: mul(k, 1.25 if i > 2 else 1), 'testa')


def c_cerata(B):
    """il cappello di tela cerata del pescatore: tesa larga, più lunga dietro"""
    n = 28
    z = 1.635

    def brim(o, dz):
        out = []
        for j in range(n):
            s, c = math.sin(TAU * j / n), math.cos(TAU * j / n)
            out.append(((0.176 + o) * s, (0.186 + o * (1.25 if c < 0 else 0.9)) * c - 0.004, z + dz - 0.35 * o * (1.25 - 0.35 * c)))
        return out
    B.rings([brim(0.0, -0.012), brim(0.09, -0.004), brim(0.095, 0.004), brim(0.004, 0.012), disco(0, -0.004, z + 0.07, 0.17, 0.18), disco(0, -0.004, z + 0.115, 0.13, 0.138),
             disco(0, -0.004, z + 0.13, 0.05, 0.055)], lambda i, j: mul(N, 0.85 if i in (1, 2) else 1.0), 'testa', 'berretto')


def c_elmetto(B):
    """l'elmetto d'acciaio della squadra d'assalto, col sottogola e la visiera di plexiglas alzata sulla fronte"""
    c = B.s.get('berretto', (0.2, 0.24, 0.2))
    n = 32
    orlo_ = lambda o, dz: [(lambda p: (p[0], p[1], p[2] + dz))(B.H(TAU * j / n, rad(13 - 17 * sstep(0.2, -0.7, math.cos(TAU * j / n))), o)) for j in range(n)]
    B.rings([orlo_(0.004, 0), orlo_(0.05, -0.004), orlo_(0.054, 0.012), orlo_(0.043, 0.02)] + [[B.H(TAU * j / n, rad(e), o) for j in range(n)] for e, o in ((34, 0.046), (48, 0.05), (62, 0.052), (75, 0.053), (86, 0.053))],
            lambda i, j: mul(c, 0.7 if i < 2 else 1.0), 'testa')
    top = B.H(0, rad(90), 0.05)
    B.ell(top, (0.03, 0.03, 0.006), c, 'testa', seg=12, n=5)
    # la visiera alzata, col bordo nero e i due perni
    vis = lambda e, o: [B.H(rad(-72 + 9 * i), rad(e), o) for i in range(17)]
    B.rings([vis(30, 0.066), vis(44, 0.078), vis(58, 0.078), vis(58, 0.072), vis(44, 0.072), vis(30, 0.06)], (0.45, 0.55, 0.58), 'testa')
    B.tube(vis(29, 0.066), 0.007, (0.06, 0.06, 0.07), 'testa', seg=6)
    for sx in (-1, 1):
        B.ell(B.H(sx * rad(80), rad(34), 0.056), (0.012, 0.022, 0.022), (0.08, 0.08, 0.09), 'testa', seg=10, n=5)
        B.tube([B.H(sx * 1.45, rad(6), 0.03), B.H(sx * 1.25, rad(-28), 0.012), (sx * 0.05, 0.1, 1.3)], 0.007, (0.07, 0.07, 0.075), 'testa', seg=6)
    x, y, z = B.H(0, rad(24), 0.056)
    for i in range(5):  # la stella rossa davanti
        a = math.pi / 2 + TAU * i / 5
        B.ell((x + 0.012 * math.cos(a), y, z + 0.012 * math.sin(a)), (0.006, 0.004, 0.006), (0.75, 0.12, 0.1), 'testa', seg=6, n=4)
    B.ell((x, y + 0.001, z), (0.009, 0.004, 0.009), (0.75, 0.12, 0.1), 'testa', seg=8, n=4)


def c_antisommossa(B):
    """il casco antisommossa del milite con lo scudo: guscio tondo, paranuca, visiera scura abbassata fino al naso"""
    c, K = B.s.get('berretto', (0.2, 0.22, 0.34)), (0.07, 0.07, 0.08)
    n = 28
    B.rings([[B.H(TAU * j / n, rad(e if math.cos(TAU * j / n) > 0.1 else e - 26 * k), o) for j in range(n)]
             for e, o, k in ((20, 0.004, 1), (18, 0.046, 1), (21, 0.052, 0.9), (34, 0.056, 0.5), (50, 0.058, 0), (64, 0.058, 0), (77, 0.057, 0), (87, 0.056, 0))],
            lambda i, j: mul(c, 0.7 if i < 2 else 1.0), 'testa')
    B.on_head((rad(-9), rad(9)), (rad(36), rad(88)), (0.86, 0.86, 0.82), nu=2, nv=6, off=0.0625, base=0.04)  # la riga bianca
    # il paranuca imbottito
    B.on_head((rad(112), rad(248)), (rad(-52), rad(-4)), K, nu=10, nv=4, off=0.04)
    # la visiera: bordo nero, plexiglas scuro, due riflessi
    B.on_head((rad(-84), rad(84)), (rad(-24), rad(33)), K, nu=16, nv=4, off=0.07, base=0.05)
    B.on_head((rad(-79), rad(79)), (rad(-19), rad(27)), lambda u, v: mul((0.2, 0.27, 0.33), 0.75 + 0.6 * v), nu=16, nv=5, off=0.077, base=0.06)
    for a, w in ((-46, 9), (-32, 3.5)):
        B.on_head(lambda t, a=a, w=w: (rad(a + 12 * t), rad(a + w + 12 * t)), (rad(-13), rad(22)), (0.5, 0.6, 0.66), nu=2, nv=4, off=0.0795, base=0.07)
    for sx in (-1, 1):
        B.ell(B.H(sx * rad(86), rad(16), 0.07), (0.014, 0.03, 0.03), (0.5, 0.52, 0.55), 'testa', seg=10, n=5)
        B.tube([B.H(sx * 1.45, rad(-10), 0.03), B.H(sx * 1.2, rad(-34), 0.014), (sx * 0.05, 0.1, 1.3)], 0.009, K, 'testa', seg=6)


def c_corazzato(B):
    """l'elmo integrale del tank, aperto davanti: la piastra del viso è un oggetto a parte (`visiera-tank`,
    blender/banca/assalto.py), sotto c'è la faccia vera"""
    c, K = B.s.get('berretto', (0.2, 0.22, 0.2)), (0.07, 0.07, 0.08)
    n = 28
    B.rings([[B.H(TAU * j / n, rad(e), o) for j in range(n)] for e, o in ((27, 0.004), (26, 0.05), (28, 0.064), (40, 0.068), (54, 0.069), (68, 0.068), (80, 0.066), (88, 0.065))],
            lambda i, j: mul(c, 0.7 if i < 2 else 1.0), 'testa')
    B.on_head((rad(64), rad(296)), (rad(-58), rad(29)), c, nu=20, nv=6, off=0.064)          # lati e nuca
    B.on_head((rad(-66), rad(66)), (rad(-68), rad(-47)), mul(c, 0.85), nu=12, nv=2, off=0.062)  # la mentoniera
    B.on_head((rad(-13), rad(13)), (rad(30), rad(88)), mul(c, 0.75), nu=2, nv=7, off=0.08, base=0.05)  # la cresta
    B.on_head((rad(167), rad(193)), (rad(-20), rad(88)), mul(c, 0.75), nu=2, nv=9, off=0.08, base=0.05)
    for sx in (-1, 1):
        a = sx * rad(82)
        B.ell(B.H(a, rad(8), 0.066), (0.02, 0.045, 0.045), mul(c, 0.7), 'testa', seg=12, n=5)
        B.ell(B.H(a, rad(8), 0.082), (0.012, 0.018, 0.018), (0.55, 0.56, 0.58), 'testa', seg=8, n=5)
        for e in (-46, 60):
            B.ell(B.H(sx * rad(80), rad(e), 0.067), (0.009, 0.009, 0.009), (0.55, 0.56, 0.58), 'testa', seg=6, n=4)


CAPPELLI = {'antisommossa': c_antisommossa, 'corazzato': c_corazzato, 'elmetto': c_elmetto, 'coppola': c_coppola, 'lana': c_lana, 'fazzoletto': c_fazzoletto, 'piatto': c_piatto, 'cuffia': c_cuffia, 'notte': c_notte,
            'kamilavka': c_kamilavka, 'cerata': c_cerata}


def occhiali(B):
    kind = B.s['occhiali']
    gold = kind == 'oro'
    g = (0.78, 0.62, 0.28) if gold else (0.14, 0.11, 0.1)
    r = 0.045
    ex, ey, ez = EYE
    ey += (B.headk - 1) * 0.155
    ex *= 1.03 * B.headk
    y = ey + 0.052
    for sx in (-1, 1):
        ring = [(sx * ex + r * math.cos(t), y - 0.006 * abs(math.cos(t)), ez - 0.003 + r * 0.92 * math.sin(t)) for t in [TAU * i / 16 for i in range(17)]]
        B.tube(ring, 0.0035 if gold else 0.0058, g, 'testa', seg=6, cap=(False, False))
        B.tube([(sx * (ex + r), y - 0.006, ez + 0.008), (sx * 0.158, 0.09, ez + 0.008), (sx * 0.176, -0.005, ez - 0.005)], 0.0045, g, 'testa', seg=6)
        if kind == 'scuri':
            B.ell((sx * ex, y - 0.002, ez - 0.003), (r * 0.97, 0.004, r * 0.9), (0.09, 0.1, 0.12), 'testa', seg=14, n=5)
            B.tube([(sx * ex - 0.02, y + 0.003, ez + 0.012), (sx * ex - 0.005, y + 0.003, ez + 0.024)], 0.003, (0.6, 0.65, 0.72), 'testa', seg=5)
    B.tube([(-0.027, y, ez + 0.005), (0, y + 0.006, ez + 0.012), (0.027, y, ez + 0.005)], 0.0035 if gold else 0.005, g, 'testa', seg=6)


# ---------------------------------------------------------------- braccia
def braccia(B, slot='maglia', col=None, off=0.0, corte=False, polsino=None, guanti=None, nude=False):
    """le maniche e le mani. corte: maniche corte; nude: braccia nude (canottiera); polsino: colore, o False per niente"""
    k = 1 + (B.slim - 1) * 0.6
    c = col or N
    for sx in (-1, 1):
        P = lambda x, y, z: (sx * x, y, z)
        path = [P(0.150, -0.008, 1.170), P(0.205, -0.007, 1.162), P(0.252, -0.004, 1.125), P(0.284, 0.0, 1.06), P(0.307, 0.0, 0.99), P(ELX, -0.004, EL),
                P(0.334, 0.004, 0.86), P(0.34, 0.012, 0.77), P(WRX, 0.018, WR)]
        rr = [r * k + off for r in (0.060, 0.068, 0.071, 0.065, 0.060, 0.057, 0.054, 0.048, 0.043)]
        if nude or corte:
            a = 0 if nude else 2
            B.tube(path[a:] + [P(WRX, 0.02, WR - 0.03)], [r * (0.95 if nude else 0.86) for r in rr[a:-1]] + [0.035, 0.031], N, 'braccio', 'pelle', seg=12)
        if corte:
            B.tube(path[:4] + [P(0.296, 0.0, 1.025), P(0.295, 0, 1.03)], rr[:3] + [rr[3] + 0.006, rr[3] + 0.012, 0.03],
                   lambda i, j: mul(c, 0.85 if i >= 4 else 1), 'braccio', slot, seg=12)
        elif not nude:
            # la manica fa le pieghe al gomito e si ferma sul polsino
            w = [r + (0.004 if i in (4, 6) else 0) for i, r in enumerate(rr)]
            B.tube(path + [P(WRX, 0.018, WR - 0.004)], w + [0.03], lambda i, j: mul(c, 0.93 if i == 5 else 1), 'braccio', slot, seg=12)
            if polsino is not False:
                r = rr[-1] + 0.006
                B.tube([P(WRX, 0.016, WR + 0.032), P(WRX, 0.018, WR + 0.028), P(WRX, 0.018, WR - 0.006), P(WRX, 0.018, WR - 0.01)], [0.03, r, r, 0.03],
                       polsino or mul(c, 0.82), 'avambraccio', None if polsino else slot, seg=12)
            B.tube([P(WRX, 0.018, WR + 0.02), P(WRX, 0.02, WR - 0.03)], 0.033, N, 'avambraccio', 'pelle', seg=10)
        mano(B, sx, guanti)


def mano(B, sx, guanti=None):
    """palmo, quattro dita un po' chiuse, pollice: il palmo guarda la coscia"""
    guanti = guanti or B.s.get('guanti')
    c, sl = (guanti, None) if guanti else (N, 'pelle')
    x = sx * (WRX + 0.002)
    z = WR - 0.055
    B.ell((x, 0.022, z), (0.026, 0.042, 0.046), c, 'avambraccio', sl, seg=12, n=8, p=2.6)
    for i, long in enumerate((0.05, 0.057, 0.053, 0.042)):
        y = 0.052 - 0.021 * i
        B.tube([(x, y, z - 0.028), (x - sx * 0.003, y + 0.002, z - 0.028 - long * 0.5), (x - sx * 0.017, y + 0.003, z - 0.028 - long * 0.95),
                (x - sx * 0.026, y + 0.003, z - 0.028 - long * 1.05)], [0.0125, 0.0125, 0.011, 0.006], mul(c, 0.97 if i % 2 else 1.03), 'avambraccio', sl, seg=7)
    B.tube([(x - sx * 0.006, 0.048, z + 0.018), (x - sx * 0.014, 0.074, z - 0.006), (x - sx * 0.018, 0.08, z - 0.036)], [0.017, 0.014, 0.008], c, 'avambraccio', sl, seg=7)


# la presa della destra: dove sta quello che tiene in mano
PRESA = (WRX - 0.012, 0.03, WR - 0.085)


# ---------------------------------------------------------------- gambe
def gambe(B, slot='sotto', col=None, off=0.0, largo=0.0, fondo=0.055, riga=None):
    """i pantaloni (o le gambe nude, slot «pelle»); largo: quanto sono ampi in fondo; riga: (colore, angoli sul fianco)"""
    c = col or N
    nude = slot == 'pelle'
    f = 1 + 0.25 * B.fat + (B.slim - 1) * 0.5
    rows = [(0.655, 0.085, 0.092, -0.006), (0.60, 0.096, 0.099, -0.004), (0.52, 0.103, 0.093, 0.0), (0.43, 0.107, 0.081, 0.004), (0.37, 0.108, 0.073, 0.008),
            (KNEE, 0.108, 0.071, 0.009), (0.30, 0.109, 0.069, 0.004), (0.24, 0.11, 0.066, -0.006), (0.16, 0.112, 0.059, -0.004), (0.10, 0.112, 0.054, 0.0), (0.05, 0.112, 0.054, 0.004)]
    if nude:
        rows = [(z, x, r * (0.86 if z < 0.5 else 0.95) * (0.82 if z < 0.2 else 1), y) for z, x, r, y in rows]
    rr = [(z, x, r * (f if z > 0.4 else 1 + (f - 1) * 0.4) + off + largo * sstep(0.5, 0.05, z), y) for z, x, r, y in rows if z > fondo + 0.02]
    rr.append((fondo, 0.112, rr[-1][2] if fondo < 0.12 else rr[-1][2] + 0.004, 0.0))
    for sx in (-1, 1):
        P = lambda x, y, z: (sx * x, y, z)
        pts = [P(x, y, z) for z, x, r, y in rr] + [P(0.112, 0.0, fondo + 0.012)]
        # le pieghe della stoffa dietro il ginocchio e sull'orlo
        B.tube(pts, [r for _, _, r, _ in rr] + [0.03], c if nude else (lambda i, j: mul(c, 0.92 if i in (5, len(pts) - 2) else 1)), 'gamba', slot, seg=14)
        for a0 in (riga[1] if riga else ()):
            # la riga della divisa (o della tuta) sul fianco
            F = lambda a, i, o: (lambda z, x, r, y: P(x + (r + o) * math.cos(a), y + (r + o) * math.sin(a), z))(*rr[min(len(rr) - 1, max(0, round(i)))])
            B.plate(F, (a0 - 0.12, a0 + 0.12), (0, len(rr) - 1), riga[0], 'gamba', None, 2, len(rr) - 1, 0.0035, -0.004)


def bacino(B, slot='sotto', col=None, off=0.0, cinta=None, fibbia=(0.78, 0.66, 0.32)):
    B.shell(0.575, 0.80, col or N, slot, off, seg=26, step=0.04, hem=False)
    if cinta:
        fascia(B, 0.745, 0.02, cinta, off + 0.012, fibbia)


def fascia(B, z, h, col, off=0.012, fibbia=None, slot=None):
    """una cintura attorno al busto"""
    ring = lambda zz, o: [B.S(TAU * j / 28, zz, o) for j in range(28)]
    B.rings([ring(z - h, 0.0), ring(z - h, off), ring(z + h, off), ring(z + h, 0.0)], col, 'busto', slot)
    if fibbia:
        x, y, zz = B.S(0, z, off)
        B.box((x, y, zz), (h * 1.3, 0.006, h * 1.1), fibbia, 'busto')
        B.box((x, y + 0.004, zz), (h * 0.75, 0.005, h * 0.6), col, 'busto')


# ---------------------------------------------------------------- scarpe
def scarpe(B, kind='scarpe', col=(0.13, 0.11, 0.1), suola=(0.2, 0.17, 0.14), extra=None):
    seg = 14
    W = [(-0.082, 0.028), (-0.065, 0.042), (-0.03, 0.045), (0.02, 0.045), (0.07, 0.053), (0.115, 0.05), (0.145, 0.036), (0.16, 0.014)]
    HT = [(-0.082, 0.05), (-0.065, 0.09), (-0.03, 0.10), (0.02, 0.095), (0.07, 0.066), (0.115, 0.05), (0.145, 0.034), (0.16, 0.018)]
    th = {'ginnastica': 0.03, 'ciabatte': 0.018, 'stivali': 0.026, 'gomma': 0.03, 'tacchi': 0.02}.get(kind, 0.022)
    top = {'ginnastica': 1.05, 'stivali': 1.2, 'gomma': 1.2, 'ciabatte': 0.85, 'tacchi': 0.75}.get(kind, 1.0)
    for sx in (-1, 1):
        x0 = sx * 0.114
        # la suola: una lastra a forma di piede
        rs = []
        for y, w in W:
            up = 0.006 * sstep(0.09, 0.16, y)
            w += 0.004
            rs.append([(x0 - w, y, up), (x0 + w, y, up), (x0 + w, y, up + th), (x0 - w, y, up + th)])
        B.rings(rs, suola, 'scarpa')
        # la tomaia
        rs = []
        for (y, w), (_, h) in zip(W, HT):
            if kind == 'ciabatte' and y < 0.0:
                continue
            ring = []
            for j in range(seg):
                c, s = math.cos(TAU * j / seg), math.sin(TAU * j / seg)
                ring.append((x0 + w * math.copysign(abs(c) ** 0.75, c), y, th - 0.004 + max(0.0, s) ** 0.8 * h * top - (0.002 if s < 0 else 0)))
            rs.append(ring)
        B.rings(rs, lambda i, j: mul(col, 1.12 if i > 4 else 1), 'scarpa')
        if kind == 'ciabatte':
            c = B.s.get('calzini')
            B.ell((x0, -0.018, 0.045), (0.036, 0.055, 0.036), c or N, 'scarpa', None if c else 'pelle', seg=10, n=6)
        if kind in ('scarpe', 'ginnastica'):
            lc = extra or ((0.93, 0.92, 0.88) if kind == 'ginnastica' else mul(col, 1.7))
            for i in range(4):
                y = 0.028 + 0.018 * i
                z = th + tab(HT, y)[0] * top * 0.97
                B.tube([(x0 - 0.02, y, z - 0.004), (x0, y + 0.003, z + 0.002), (x0 + 0.02, y, z - 0.004)], 0.0035, lc, 'scarpa', seg=5)
        if kind == 'ginnastica':
            for s2 in (-1, 1):      # la riga di lato, di fantasia
                B.tube([(x0 + s2 * 0.044, -0.01, 0.05), (x0 + s2 * 0.047, 0.03, 0.062), (x0 + s2 * 0.04, 0.05, 0.075)], 0.006, extra or WHITE, 'scarpa', seg=5)
        if kind in ('stivali', 'gomma'):
            z1 = B.s.get('gambale', 0.31)
            zs = [0.05, 0.085, 0.13, 0.2, z1 - 0.02, z1, z1 - 0.004]
            B.tube([(x0 - sx * 0.003, -0.006 if z > 0.1 else 0.0, z) for z in zs], [0.05, 0.056, 0.062, 0.073, 0.082, 0.084, 0.05],
                   lambda i, j: mul(col, 1.25 if i >= 4 else 1), 'gamba', seg=14)
            if kind == 'gomma':
                B.tube([(x0 - sx * 0.003, -0.006, z) for z in (z1 - 0.045, z1 - 0.04, z1 + 0.004, z1)], [0.06, 0.09, 0.091, 0.06], mul(col, 1.5), 'gamba', seg=14)


def calze(B, col, z1=0.33, slot=None):
    for sx in (-1, 1):
        zs = [0.05, 0.1, 0.16, 0.24, z1 - 0.012, z1, z1 - 0.004]
        B.tube([(sx * 0.112, 0.0 if z < 0.12 else -0.004, z) for z in zs], [0.046, 0.046, 0.05, 0.061, 0.065, 0.068, 0.04],
               lambda i, j: mul(col, 0.88 if i >= 4 else 1), 'gamba', slot, seg=12)


def gonna(B, z0, slot='sotto', col=None, largo=0.05, pieghe=0.012, off=0.012, z1=0.80, orlo=None):
    """gonna, sottana o falde: segue le gambe quando ci si siede. Torna la sua superficie, per cucirci sopra"""
    fl = lambda z: largo * sstep(0.72, z0, z) + 0.02 * sstep(0.72, 0.6, z)
    c = col or N

    def shade(a, z):
        if orlo and z < z0 + 0.03:
            return orlo
        return mul(c, 1 - 0.13 * max(0, -math.cos(a * 7 + 0.6)) * sstep(0.7, z0, z))
    B.shell(z0, z1, shade, slot, off, seg=42, step=0.045, wave=pieghe, flare=fl)

    def F(a, z, o=0.0):
        x, y, _ = B.S(a, max(z, 0.63), off + o + fl(z) + pieghe * sstep(HIP + 0.05, z0, z) * math.cos(a * 7 + 0.6))
        return (x, y, z)
    return F
