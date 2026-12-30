# Attrezzi per le navi rifatte (Phil, 30 dicembre: «vanno rifatte da zero e pensate per essere lootate»; docs/porto.md): lo
# scafo a costole con la ruggine sfumata, i muri di lamiera coi buchi, finestre, oblò, scale, ringhiere e la roba di bordo.
# Coordinate del gioco: x verso prua, y su, z verso il molo; y = 0 è il pelo dell'acqua. Si disegna coi Pezzi di
# blender/casa/povero.py. Li usa flotta.py.
import math
from mathutils import Vector, noise
from povero import urto, misto, scala as tono
from vk import cols_box, split_wall

RUGGINE = (0.4, 0.21, 0.11)
RUGGINE_C = (0.56, 0.32, 0.16)
RUGGINE_S = (0.24, 0.13, 0.08)
FERRO = (0.27, 0.27, 0.26)
FERRO_S = (0.14, 0.14, 0.14)
ZINCO = (0.5, 0.51, 0.49)
LAMIERA = (0.36, 0.34, 0.31)
LEGNO = (0.45, 0.31, 0.18)
LEGNO_C = (0.6, 0.46, 0.29)
LEGNO_G = (0.47, 0.43, 0.37)
LEGNO_S = (0.27, 0.17, 0.1)
CORDA = (0.62, 0.53, 0.36)
OTTONE = (0.62, 0.47, 0.22)
GOMMA = (0.09, 0.09, 0.09)
VETRO = (0.2, 0.26, 0.27)
BIANCO = (0.76, 0.75, 0.68)
ROSSO = (0.55, 0.13, 0.1)
CARTONE = (0.55, 0.42, 0.27)
TELA = (0.6, 0.55, 0.43)
LUCE = (1.0, 0.8, 0.45)


def vernice(c, forza=0.5, seme=0.0, piede=None):
    """lamiera verniciata che si arrende: chiazze di ruggine larghe, colate in giù; piede = (y0, alta): più ruggine in basso"""
    def f(p):
        a = noise.noise(Vector((p.x * 0.55 + seme, p.y * 0.35, p.z * 0.55 - seme)))
        b = noise.noise(Vector((p.x * 2.3 - seme, p.y * 0.6, p.z * 2.3 + seme)))
        t = max(0.0, a * 1.5 + b * 0.9 - 0.32) * 1.5 * forza
        if piede:
            t += max(0.0, 1 - (p.y - piede[0]) / piede[1]) * (0.35 + 0.5 * max(0.0, b + 0.3)) * forza * 1.3
        r = misto(RUGGINE, RUGGINE_C, 0.5 + b)
        return misto(tono(c, 1 + 0.12 * a), r, min(0.92, t))
    return f


def due(fuori, dentro, x0, x1, z0, z1):
    """una tinta di fuori e una di dentro: dentro è il rettangolo"""
    def f(p):
        k = dentro if x0 < p.x < x1 and z0 < p.z < z1 else fuori
        return k(p) if callable(k) else k
    return f


# ---------------------------------------------------------------- lo scafo
def costole(L, W, D, DR, prua=0.2, poppa=0.1, punta=0.05, coda=0.8, ripida=1.0, sella=0.0, sella_da=0.5, sale=0.0, passo=0.7, tagli=()):
    """le costole da poppa a prua: (x, mezza larghezza, fondo, coperta). prua, poppa: quanta parte si stringe; punta, coda:
    quanto resta largo in cima; ripida: la curva della prua; sella: quanto sale la coperta davanti, da sella_da in poi; sale: quanto sale il
    fondo a prua. tagli: x dove ci vuole una costola (i bordi della stiva)"""
    n = round(L / passo)
    xs = [-L / 2 + L * i / n for i in range(n + 1)]
    xs = [x for x in xs if all(abs(x - t) > passo * 0.45 for t in tagli)] + list(tagli)
    out = []
    for x in sorted(xs):
        t = (x + L / 2) / L
        hw = W / 2
        fondo = -DR
        if t > 1 - prua:
            u = (t - 1 + prua) / prua
            hw *= 1 - (1 - punta) * u ** (1.9 * ripida)
            fondo += (DR + D * 0.35) * sale * u ** 1.6
        elif t < poppa:
            hw *= 1 - (1 - coda) * ((poppa - t) / poppa) ** 2
        out.append((x, hw, fondo, D + sella * max(0.0, (t - sella_da) / (1 - sella_da)) ** 2))
    return out


def mezza(cs, x):
    """mezza larghezza e quota della coperta in un punto"""
    for a, b in zip(cs, cs[1:]):
        if a[0] <= x <= b[0]:
            t = (x - a[0]) / (b[0] - a[0])
            return a[1] + (b[1] - a[1]) * t, a[3] + (b[3] - a[3]) * t
    e = cs[0] if x < cs[0][0] else cs[-1]
    return e[1], e[3]


def scafo(P, cs, c, sotto=(0.27, 0.11, 0.08), quadro=False, fascia=None, forza=0.8, seme=1.0, stretto=0.86):
    """fianchi, fondo, specchio e prua. quadro: fianchi dritti da chiatta. fascia = (sotto la coperta da, a, colore)"""
    pelle = vernice(c, forza, seme)

    def tinta(p, y_cop):
        if p.y < 0.02:
            return misto(sotto, (0.12, 0.15, 0.09), 0.5 + 0.5 * noise.noise(p * 0.9))
        g = y_cop - p.y
        k = pelle(p)
        if fascia and fascia[0] - 0.02 <= g <= fascia[1] + 0.02:
            k = misto(vernice(fascia[2], forza, seme + 3)(p), k, 0.1)
        # la riga di sporco dove batte l'acqua
        if p.y < 0.5:
            k = misto(misto(RUGGINE_S, (0.16, 0.17, 0.11), 0.4), k, min(1, max(0, (p.y - 0.1) / 0.45)))
        return k

    def anello(i):
        x, w, b, d = cs[i]
        g = [0.0] + ([fascia[0], fascia[0] + 0.001, fascia[1], fascia[1] + 0.001] if fascia else [0.3])
        alto = [d - v for v in g]
        resto = alto[-1]
        ys = alto + [resto - (resto - 0.02) * k / 3 for k in (1, 2, 3)]
        out = []
        for y in ys:  # sopra l'acqua: la murata si apre un po' verso l'alto, più a prua
            svaso = 1 if quadro else stretto + (1 - stretto) * (max(0, y) / d) ** 0.7
            sv = svaso if x < 0 or quadro else svaso - (1 - w / (max(q[1] for q in cs))) * 0.35 * (1 - max(0, y) / d)
            out.append((x, y, w * max(0.15, sv)))
        ult = out[-1][2]
        out.append((x, min(-0.02, b * 0.45), ult * (1 if quadro else 0.93)))
        out.append((x, b, ult * (0.97 if quadro else 0.6)))
        out.append((x, b, 0.0))
        return out

    giri = [anello(i) for i in range(len(cs))]
    m = len(giri[0])
    for s in (1, -1):
        v = [(x, y, s * z) for g in giri for x, y, z in g]
        f = []
        for i in range(len(cs) - 1):
            for j in range(m - 1):
                q = (i * m + j, i * m + j + 1, (i + 1) * m + j + 1, (i + 1) * m + j)
                f.append(q if s > 0 else q[::-1])
        P.facce(v, f, lambda p: tinta(p, mezza(cs, p.x)[1]))
    for i, verso in ((0, -1), (len(cs) - 1, 1)):  # lo specchio di poppa e la prua
        g = giri[i]
        for j in range(m - 1):
            a, b = g[j], g[j + 1]
            q = [(a[0], a[1], -a[2]), (a[0], a[1], a[2]), (b[0], b[1], b[2]), (b[0], b[1], -b[2])]
            P.facce(q, [(0, 1, 2, 3) if verso < 0 else (3, 2, 1, 0)], lambda p: tinta(p, cs[i][3]))
    # il bottazzo: il tubo mezzo sfondato che corre sotto il bordo
    for s in (-1, 1):
        P.giro([(x, d - 0.1, s * (w + 0.02)) for x, w, b, d in cs], 0.075, lambda p: misto(FERRO_S, RUGGINE, 0.5 + noise.noise(p)), 6)


def ferite(P, cs, c, n=8, ombrinali=()):
    """sui fianchi: lamiere saldate sopra i buchi, ruggine che cola dagli ombrinali. Solo dove il fianco è dritto"""
    largo = max(q[1] for q in cs)
    dritte = [q for q in cs if q[1] > largo - 0.004]
    x0, x1, d = dritte[0][0], dritte[-1][0], dritte[len(dritte) // 2][3]
    for s in (-1, 1):
        k = 'z+' if s > 0 else 'z-'
        for i in range(n):
            x, y = P.r.uniform(x0 + 0.8, x1 - 0.8), P.r.uniform(0.55, max(0.6, d - 0.6))
            w, h = P.r.uniform(0.3, 0.8), P.r.uniform(0.2, 0.42)
            z = largo * 0.985
            if i % 3 == 0:
                q = tono(misto(c, ZINCO, P.r.uniform(0, 0.6)), P.r.uniform(0.7, 1.05))
                P.asse(x - w / 2, x + w / 2, y - h / 2, min(d - 0.25, y + h / 2), s * z - 0.05, s * z + 0.04, vernice(q, 0.7, i + 0.5), n=(2, 1, 1), gira=(0, 0, P.r.uniform(-0.05, 0.05)))
            else:
                P.macchia(k, (x, y, s * (largo + 0.012)), w * 0.5, h * 0.7, RUGGINE if i % 2 else RUGGINE_S)
                P.colata(k, (x, y - h * 0.3, s * (largo + 0.014)), w * 0.5, min(y - 0.1, P.r.uniform(0.4, 0.9)), RUGGINE)
        for x in ombrinali:
            P.asse(x - 0.17, x + 0.17, d - 0.32, d - 0.22, s * (largo - 0.03), s * (largo + 0.012), FERRO_S)
            P.colata(k, (x, d - 0.3, s * (largo + 0.014)), 0.26, d * P.r.uniform(0.45, 0.8), misto(RUGGINE, FERRO_S, 0.3))


def coperta(P, cs, c, buco=None, lamiere=2.2, nome='coperta', r=None, col=None):
    """la coperta; buco = (x0, x1, z0, z1): la stiva (ci vogliono le costole lì). Fa anche gli urti"""
    for i, ((x0, w0, b0, d0), (x1, w1, b1, d1)) in enumerate(zip(cs, cs[1:])):
        in_buco = buco and x0 >= buco[0] - 1e-6 and x1 <= buco[1] + 1e-6
        strisce = [((-w0, -w1), (buco[2], buco[2])), ((buco[3], buco[3]), (w0, w1))] if in_buco else [((-w0, -w1), (w0, w1))]
        for k, (a, b) in enumerate(strisce):
            n = max(1, round((b[0] - a[0]) / 0.9))
            v = []
            for j in range(n + 1):
                t = j / n
                v += [(x0, d0, a[0] + (b[0] - a[0]) * t), (x1, d1, a[1] + (b[1] - a[1]) * t)]
            P.facce(v, [(2 * j, 2 * j + 2, 2 * j + 3, 2 * j + 1) for j in range(n)], c)
            urto(f'{nome}{i}_{k}', x0, x1, (d0 + d1) / 2 - 0.22, (d0 + d1) / 2, max(a) if a[0] < 0 else a[0], min(b), r, col)
    x = cs[0][0] + 0.9
    while lamiere and x < cs[-1][0] - 1:  # le saldature
        w, d = mezza(cs, x)
        for a, b in ([(-w, buco[2] - 0.1), (buco[3] + 0.1, w)] if buco and buco[0] < x < buco[1] else [(-w, w)]):
            P.asse(x - 0.02, x + 0.02, d - 0.01, d + 0.007, a + 0.08, b - 0.08, tono(LAMIERA, 0.72))
        x += lamiere


def murata(P, cs, c, dentro, h=0.75, varchi=(), r=None, col=None, da=-99, a=99):
    """il bordo alto di lamiera, col capodibanda di legno; varchi = (x0, x1, lato) con lato −1, 1 o 0 (tutti e due)"""
    for s in (-1, 1):
        for i, ((x0, w0, b0, d0), (x1, w1, b1, d1)) in enumerate(zip(cs, cs[1:])):
            m = (x0 + x1) / 2
            if not da < m < a or any(q[0] < m < q[1] and q[2] in (0, s) for q in varchi):
                continue
            for off, k, verso in ((0.0, c, s), (0.07, dentro, -s)):
                v = [(x0, d0, s * (w0 - off)), (x1, d1, s * (w1 - off)), (x1, d1 + h, s * (w1 - off)), (x0, d0 + h, s * (w0 - off))]
                P.facce(v, [(0, 1, 2, 3) if verso > 0 else (3, 2, 1, 0)], k)
            P.giro([(x0, d0 + h, s * (w0 - 0.035)), (x1, d1 + h, s * (w1 - 0.035))], 0.07, tono(LEGNO, 0.8 + 0.3 * P.r.random()), 6)
            L = math.hypot(x1 - x0, w1 - w0)
            cols_box(f'col_murata{"s" if s < 0 else "d"}{i}', (m, (d0 + d1) / 2 + h / 2, s * ((w0 + w1) / 2 - 0.04)), (L + 0.03, h, 0.09), r, col, ry=-math.atan2(s * (w1 - w0), x1 - x0))


# ---------------------------------------------------------------- sovrastrutture
def muro(P, asse, t0, t1, a0, a1, y0, y1, buchi, c, nome, r, col, passo=1.0):
    """muro di lamiera coi buchi (a0, a1, y0, y1); asse 'x': corre lungo z, 'z': corre lungo x"""
    for i, (a, b, s0, s1) in enumerate(split_wall(a0, a1, y0, y1, buchi)):
        n = max(1, round((b - a) / passo))
        m = max(1, round((s1 - s0) / 1.1))
        if asse == 'x':
            P.asse(t0, t1, s0, s1, a, b, c, n=(1, m, n))
            urto(f'{nome}{i}', t0, t1, s0, s1, a, b, r, col)
        else:
            P.asse(a, b, s0, s1, t0, t1, c, n=(n, m, 1))
            urto(f'{nome}{i}', a, b, s0, s1, t0, t1, r, col)


def telaio(P, asse, t0, t1, a0, a1, y0, y1, c, s=0.06, sotto=True):
    """la cornice sporgente attorno a una porta o a una finestra"""
    e = 0.025
    q = [(a0 - s, a0, y0 - (s if sotto else 0), y1 + s), (a1, a1 + s, y0 - (s if sotto else 0), y1 + s), (a0, a1, y1, y1 + s)]
    if sotto:
        q.append((a0, a1, y0 - s, y0))
    for b0, b1, h0, h1 in q:
        if asse == 'x':
            P.asse(t0 - e, t1 + e, h0, h1, b0, b1, c)
        else:
            P.asse(b0, b1, h0, h1, t0 - e, t1 + e, c)


def lastra(P, V, asse, t, a0, a1, y0, y1, stato, nome, r, col):
    """quello che chiude una finestra: vetro, vetro rotto e nastrato, cartone, compensato. 'rotta': niente"""
    m = 0.012
    box = lambda q, d, b0, b1, h0, h1, c, **k: q.asse(*((t - d, t + d, h0, h1, b0, b1) if asse == 'x' else (b0, b1, h0, h1, t - d, t + d)), c, **k)
    if stato == 'cartone':
        box(P, m, a0, a1, y0, y1, lambda p: tono(CARTONE, 0.85 + 0.3 * noise.noise(p * 3)))
        for h in (y0 + 0.08, (y0 + y1) / 2, y1 - 0.08):
            box(P, m + 0.004, a0, a1, h - 0.025, h + 0.025, (0.5, 0.4, 0.22))
    elif stato == 'assi':
        n = max(2, round((y1 - y0) / 0.2))
        for i in range(n):
            h = y0 + (y1 - y0) * i / n
            box(P, m + 0.01, a0 - 0.05, a1 + 0.05, h + 0.012, h + (y1 - y0) / n - 0.012, tono(LEGNO_G, P.r.uniform(0.75, 1.15)), storta=0.012)
    elif stato != 'rotta':
        box(V, m, a0, a1, y0, y1, VETRO)
        if stato == 'nastro':
            for k in (0.35, 0.62):
                p = [(a0, y0 + (y1 - y0) * k), (a1, y0 + (y1 - y0) * (1 - k * 0.8))]
                P.tubo(*[(t, h, a) if asse == 'x' else (a, h, t) for a, h in p], 0.02, (0.5, 0.42, 0.25), 4)
    if stato != 'rotta':
        urto(nome, *((t - 0.03, t + 0.03, y0, y1, a0, a1) if asse == 'x' else (a0, a1, y0, y1, t - 0.03, t + 0.03)), r, col)


STATI = ('vetro', 'vetro', 'vetro', 'nastro', 'vetro', 'cartone', 'vetro', 'assi')


def cabina(P, V, x0, x1, z0, z1, y0, h, c, nome, r, col, dentro=(0.62, 0.58, 0.46), porte=(), finestre=(), oblo=(), t=0.08, tetto=None, sporge=0.12, stati=STATI):
    """quattro muri cavi. porte, finestre: (lato, a0, a1[, y0, y1, stato]) con lato 'davanti' (+x), 'dietro', 's' (−z),
    'd' (+z); oblo: (lato, a). tetto: colore, o None se sopra c'è un altro ponte"""
    lati = {'davanti': ('x', x1 - t, x1, 1), 'dietro': ('x', x0, x0 + t, -1), 's': ('z', z0, z0 + t, -1), 'd': ('z', z1 - t, z1, 1)}
    buchi = {k: [] for k in lati}
    for q in porte:
        buchi[q[0]].append((q[1], q[2], y0, y0 + 1.95))
    fin = [(q[0], q[1], q[2], y0 + q[3], y0 + q[4], q[5] if len(q) > 5 else P.r.choice(stati)) for q in finestre]
    for q in fin:
        buchi[q[0]].append(q[1:5])
    fuori = vernice(c, 0.75, x0 + z1, (y0, 0.7))
    dn = vernice(dentro, 0.35, z0 - x1, (y0, 0.35)) if not callable(dentro) else dentro
    k = due(fuori, dn, x0 + t * 0.5, x1 - t * 0.5, z0 + t * 0.5, z1 - t * 0.5)
    cor = tono(c, 0.72)
    for lato, (asse, t0, t1, s) in lati.items():
        a0, a1 = (z0, z1) if asse == 'x' else (x0 + t, x1 - t)
        muro(P, asse, t0, t1, a0, a1, y0, y0 + h, buchi[lato], k, f'{nome}_{lato}', r, col)
        for q in porte:
            if q[0] == lato:
                telaio(P, asse, t0, t1, q[1], q[2], y0, y0 + 1.95, cor, sotto=False)
        for i, q in enumerate(fin):
            if q[0] == lato:
                telaio(P, asse, t0, t1, q[1], q[2], q[3], q[4], cor, 0.05)
                lastra(P, V, asse, (t0 + t1) / 2, q[1], q[2], q[3], q[4], q[5], f'{nome}_vetro{i}', r, col)
        for o, a in oblo:
            if o != lato:
                continue
            y = y0 + min(1.45, h - 0.5)
            for f, v in ((t1 if s > 0 else t0, s), (t0 if s > 0 else t1, -s)):  # si vede da fuori e da dentro
                e = (f + v * 0.012, y, a) if asse == 'x' else (a, y, f + v * 0.012)
                P.cerchio(e, 0.185, 0.032, OTTONE if P.r.random() < 0.6 else RUGGINE, asse, 4, 10)
                piano = asse + ('+' if v > 0 else '-')
                V.macchia(piano, e, 0.17, 0.17, VETRO, 12, 0.0)
                if v == s and P.r.random() < 0.55:
                    P.colata(piano, (e[0], y - 0.18, e[2]), 0.12, P.r.uniform(0.25, 0.6), misto(RUGGINE, c, P.r.uniform(0.1, 0.5)))
    if tetto:
        tettoia(P, x0 - sporge, x1 + sporge, z0 - sporge, z1 + sporge, y0 + h, tetto, nome, r, col)


def tettoia(P, x0, x1, z0, z1, y, c, nome, r, col, spesso=0.1, buco=None):
    """un tetto o un ponte di sopra, col bordo che gocciola ruggine; buco per la scala"""
    top = vernice(c, 0.6, x0)
    for i, (a, b, s0, s1) in enumerate(split_wall(x0, x1, z0, z1, [buco] if buco else [])):
        P.asse(a, b, y, y + spesso, s0, s1, lambda p: top(p) if p.y > y + spesso - 0.01 else tono(top(p), 0.8), n=(max(1, round((b - a) / 1.1)), 1, max(1, round((s1 - s0) / 1.1))))
        urto(f'{nome}_tetto{i}', a, b, y, y + spesso, s0, s1, r, col)
    for z, k in ((z0, 'z-'), (z1, 'z+')):
        for i in range(max(2, round((x1 - x0) / 2))):
            P.colata(k, (P.r.uniform(x0 + 0.2, x1 - 0.2), y + spesso, z + (0.004 if k == 'z+' else -0.004)), 0.15, spesso * 0.95, RUGGINE)


def pavimento(P, x0, x1, z0, z1, y, c, c2=None, passo=0.5):
    """linoleum a quadri, consumato in mezzo"""
    nx, nz = max(1, round((x1 - x0) / passo)), max(1, round((z1 - z0) / passo))
    for i in range(nx):
        for j in range(nz):
            k = c2 if c2 and (i + j) % 2 else c
            if P.r.random() < 0.05:
                k = LAMIERA
            P.facce([(x0 + (x1 - x0) * a / nx, y, z0 + (z1 - z0) * b / nz) for a, b in ((i, j), (i, j + 1), (i + 1, j + 1), (i + 1, j))], [(0, 1, 2, 3)], tono(k, P.r.uniform(0.86, 1.06)))


def scala(P, x0, y0, x1, y1, z0, z1, nome, r, col, c=FERRO, corrimano=(True, True)):
    """la scala di bordo di ferro da (x0, y0) a (x1, y1): gradini, cosciali, corrimano. L'urto è una rampa"""
    n = max(3, round(abs(y1 - y0) / 0.21))
    cc = lambda p: misto(c, RUGGINE, 0.45 + 0.6 * noise.noise(p * 1.7))
    for i in range(n):
        t = (i + 0.7) / n
        x, y = x0 + (x1 - x0) * t, y0 + (y1 - y0) * t
        P.asse(x - 0.12, x + 0.12, y - 0.035, y, z0, z1, cc)
        P.asse(x - 0.1, x + 0.1, y - 0.002, y + 0.005, z0 + 0.12, z1 - 0.12, ZINCO)  # dove si mette il piede
    dx, dy = x1 - x0, y1 - y0
    L = math.hypot(dx, dy)
    for z, si in ((z0, corrimano[0]), (z1, corrimano[1])):
        P.giro([(x0, y0 + 0.02, z), (x1, y1 - 0.03, z)], 0.055, cc, 4)
        if si:
            P.giro([(x0, y0 + 0.05, z), (x0, y0 + 0.95, z), (x1, y1 + 0.95, z), (x1, y1, z)], 0.022, ZINCO, 5)
            P.tubo((x0 + dx / 2, y0 + dy / 2, z), (x0 + dx / 2, y0 + dy / 2 + 0.95, z), 0.018, ZINCO, 4)
    cols_box('col_' + nome, ((x0 + x1) / 2, (y0 + y1) / 2 - 0.06, (z0 + z1) / 2), (L, 0.12, z1 - z0), r, col, rz=math.atan2(dy, dx))


def pioli(P, x, y0, y1, z, verso=1, largo=0.4):
    """la scaletta a pioli contro una parete che guarda verso ±x"""
    for s in (-1, 1):
        P.tubo((x, y0, z + s * largo / 2), (x, y1, z + s * largo / 2), 0.024, FERRO, 5)
    n = round((y1 - y0) / 0.29)
    for i in range(1, n + 1):
        y = y0 + (y1 - y0) * (i - 0.4) / n
        P.tubo((x, y, z - largo / 2), (x, y - (0.04 if i == 2 else 0), z + largo / 2), 0.017, RUGGINE_C if i % 3 else ZINCO, 4)


def ringhiera(P, punti, nome, r, col, h=1.0, passo=1.35, c=BIANCO, rotta=0.12):
    """ringhiera lungo una fila di punti (x, y, z): paletti, corrimano, due correnti. Ogni tanto un tratto è sfondato e al
    suo posto c'è una corda. Un urto per tratto"""
    cc = lambda p: misto(c, RUGGINE, 0.3 + 0.75 * noise.noise(p * 1.1))
    for i, (a, b) in enumerate(zip(punti, punti[1:])):
        a, b = Vector(a), Vector(b)
        d = b - a
        L = d.length
        n = max(1, round(L / passo))
        up = Vector((0, 1, 0))
        for k in range(n):
            p, q = a + d * k / n, a + d * (k + 1) / n
            P.tubo(p, p + up * h, 0.024, cc, 4, tappi=False)
            if P.r.random() < rotta:
                P.filo(p + up * h * 0.95, q + up * h * 0.95, 0.017, CORDA, 0.16, 4, 3)
                P.filo(p + up * h * 0.55, q + up * h * 0.4, 0.013, CORDA, 0.1, 3, 3)
                continue
            P.tubo(p + up * h, q + up * h, 0.03, cc, 5, tappi=False)
            for v in (0.36, 0.68):
                m = p.lerp(q, 0.5) + up * (h * v - P.r.uniform(0, 0.035))
                P.giro([p + up * h * v, m, q + up * h * v], 0.012, cc, 3, tappi=False)
        P.tubo(b, b + up * h, 0.024, cc, 4)
        m = (a + b) / 2
        cols_box(f'col_{nome}{i}', (m.x, m.y + h / 2, m.z), (Vector((d.x, 0, d.z)).length, h, 0.08), r, col, ry=-math.atan2(d.z, d.x))


def bordo(cs, s, x0, x1, dentro=0.09):
    """i punti del bordo della coperta da x0 a x1, per la ringhiera"""
    xs = [x0] + [q[0] for q in cs if x0 + 0.3 < q[0] < x1 - 0.3] + [x1]
    diritti, out = max(q[1] for q in cs), []
    for i, x in enumerate(xs):
        w, d = mezza(cs, x)
        # nel tratto dritto bastano le due punte
        if 0 < i < len(xs) - 1 and all(abs(mezza(cs, xs[k])[0] - diritti) < 1e-3 and mezza(cs, xs[k])[1] == d for k in (i - 1, i, i + 1)):
            continue
        out.append((x, d, s * (w - dentro)))
    return out


# ---------------------------------------------------------------- roba di bordo
def bitta(P, x, y, z, lungo='x'):
    P.asse(x - 0.3, x + 0.3, y, y + 0.05, z - 0.14, z + 0.14, FERRO_S) if lungo == 'x' else P.asse(x - 0.14, x + 0.14, y, y + 0.05, z - 0.3, z + 0.3, FERRO_S)
    for s in (-0.17, 0.17):
        dx, dz = (s, 0) if lungo == 'x' else (0, s)
        P.tornio(x + dx, z + dz, [(0.085, y), (0.075, y + 0.3), (0.115, y + 0.34), (0.1, y + 0.41), (0.0, y + 0.43)], lambda p: misto(FERRO, RUGGINE, 0.4 + noise.noise(p * 4)), 8)


def cima(P, x, y, z, raggio=0.36, giri=3):
    """la fune arrotolata, col capo che scappa"""
    for k in range(giri):
        P.cerchio((x + 0.02 * k, y + 0.04 + 0.06 * k, z - 0.015 * k), raggio - 0.05 * k, 0.038, tono(CORDA, 0.85 + 0.1 * k), 'y', 5, 14)
    P.giro([(x + raggio, y + 0.04, z), (x + raggio + 0.12, y + 0.035, z + 0.25), (x + raggio - 0.05, y + 0.035, z + 0.5)], 0.034, CORDA, 5)


def ormeggio(P, a, b, r=0.035):
    """la fune dalla bitta all'anello sul muro del molo, che pende"""
    P.filo(a, b, r, CORDA, 0.14, 7, 5)
    P.cerchio(b, 0.13, 0.025, RUGGINE, 'z', 4, 10)


def gomma(P, x, y, z, s, raggio=0.36, alto=None):
    """un copertone appeso al fianco come parabordo; s: da che lato"""
    P.cerchio((x, y, z + s * 0.1), raggio, 0.115, lambda p: tono(GOMMA, 1 + 0.5 * noise.noise(p * 5)), 'z', 5, 12, schiaccia=0.95)
    if alto:
        for d in (-0.1, 0.1):
            P.giro([(x + d, y + raggio, z + s * 0.1), (x + d * 1.6, alto, z - s * 0.03)], 0.014, FERRO, 4)


def cassa(P, x, y, z, lx, h, lz, c=LEGNO_C, gira=0.0, nome=None, r=None, col=None):
    """cassa di assi con le traverse"""
    g = (0, gira, 0)
    ca, sa = math.cos(gira), math.sin(gira)
    q = tono(c, P.r.uniform(0.75, 1.08))
    P.asse(x - lx / 2 + 0.02, x + lx / 2 - 0.02, y, y + h - 0.012, z - lz / 2 + 0.02, z + lz / 2 - 0.02, tono(q, 0.62), gira=g)
    n = max(2, round(h / 0.17))
    for i in range(n):
        a, b = y + h * i / n + 0.008, y + h * (i + 1) / n - 0.008
        for s in (-1, 1):
            for dx, dz, ux, uz in ((0, s * lz / 2, lx, 0.024), (s * lx / 2, 0, 0.024, lz)):
                cx, cz = x + dx * ca + dz * sa, z - dx * sa + dz * ca
                P.asse(cx - ux / 2, cx + ux / 2, a, b, cz - uz / 2, cz + uz / 2, tono(q, P.r.uniform(0.85, 1.12)), gira=g)
    m = max(2, round(lz / 0.2))
    for i in range(m):  # il coperchio
        dz = -lz / 2 + lz * (i + 0.5) / m
        cx, cz = x + dz * sa, z + dz * ca
        P.asse(cx - lx / 2, cx + lx / 2, y + h - 0.012, y + h + 0.012, cz - lz / m / 2 + 0.006, cz + lz / m / 2 - 0.006, tono(q, P.r.uniform(0.9, 1.15)), gira=g)
    if nome:
        cols_box('col_' + nome, (x, y + h / 2, z), (lx, h, lz), r, col, ry=gira)


def fusto(P, x, y, z, c=(0.24, 0.32, 0.4), nome=None, r=None, col=None, h=0.88, raggio=0.29):
    v = vernice(c, 0.9, x * 3 + z)
    P.tornio(x, z, [(raggio, y), (raggio, y + h * 0.33), (raggio + 0.02, y + h * 0.35), (raggio, y + h * 0.37), (raggio, y + h * 0.64), (raggio + 0.02, y + h * 0.66), (raggio, y + h * 0.68), (raggio, y + h), (raggio - 0.03, y + h), (raggio - 0.03, y + h - 0.02), (0.0, y + h - 0.02)], v, 12)
    if nome:
        urto(nome, x - raggio * 0.9, x + raggio * 0.9, y, y + h, z - raggio * 0.9, z + raggio * 0.9, r, col)


def sacchi(P, x, y, z, n, c=TELA, nome=None, r=None, col=None):
    """una pila di sacchi, tre per strato"""
    for i in range(n):
        s = i // 3
        g = 0.0 if s % 2 else math.pi / 2
        o = (i % 3 - 1) * 0.36
        P.cuscino(x + (o if s % 2 == 0 else 0), y + 0.11 + 0.19 * s, z + (o if s % 2 else 0), 0.95, 0.24, 0.42, tono(c, P.r.uniform(0.72, 1.05)), (3, 2, 3), 0.42, gira=(0, g + P.r.uniform(-0.12, 0.12), 0))
    if nome:
        urto(nome, x - 0.5, x + 0.5, y, y + 0.2 * math.ceil(n / 3), z - 0.5, z + 0.5, r, col)


def manica(P, x, y, z, h=0.9, raggio=0.15, verso=1, c=BIANCO):
    """la manica a vento: il tubo col collo girato e la bocca rossa"""
    v = vernice(c, 0.7, x)
    P.giro([(x, y, z), (x, y + h * 0.7, z), (x + verso * 0.03, y + h * 0.9, z), (x + verso * raggio * 1.3, y + h, z)], raggio, v, 9, r1=raggio * 1.5)
    P.macchia('x+' if verso > 0 else 'x-', (x + verso * (raggio * 1.3 + 0.035), y + h + 0.01, z), raggio * 1.3, raggio * 1.15, tono(ROSSO, 0.6), 10, 0.02)


def lampada(P, U, x, y, z, accesa=True, giu=True):
    """la lampada di bordo nella gabbietta; U: il pezzo che fa luce"""
    s = -1 if giu else 1
    P.tornio(x, z, [(0.09, min(y, y + s * 0.03)), (0.09, max(y, y + s * 0.03))], FERRO, 8)
    (U if accesa else P).palla(x, y + s * 0.1, z, 0.055, 0.075, 0.055, LUCE if accesa else VETRO, 7, 5)
    for a in range(4):
        q = a * math.pi / 2 + 0.4
        P.giro([(x + 0.08 * math.cos(q), y + s * 0.03, z + 0.08 * math.sin(q)), (x + 0.075 * math.cos(q), y + s * 0.13, z + 0.075 * math.sin(q)), (x, y + s * 0.2, z)], 0.006, FERRO, 3)


def salvagente(P, c, asse='z'):
    """bianco e rosso, sbiadito"""
    def k(p):
        q = p - Vector(c)
        a = math.atan2(q.y, q.x if asse == 'z' else q.z)
        return tono(ROSSO, 1.1) if (a / (math.pi / 2) + 4.25) % 1 < 0.45 else BIANCO
    P.cerchio(c, 0.29, 0.07, k, asse, 5, 16)


def ruota(P, x, y, z):
    """la colonnina del timone; la ruota è roba da rubare (places.ts) e ce la mette il gioco"""
    P.tornio(x + 0.22, z, [(0.16, y), (0.13, y + 0.06), (0.1, y + 0.5), (0.14, y + 0.94), (0.14, y + 1.14), (0.06, y + 1.2)], vernice(FERRO, 0.5, x), 10)
    P.tubo((x - 0.02, y + 1.1, z), (x + 0.2, y + 1.1, z), 0.045, OTTONE, 8)


def quadro(P, x, y, z, lz, verso=-1):
    """il banco dei comandi contro il vetro: manometri, leva di macchina, interruttori"""
    P.asse(x - 0.2, x + 0.2, y, y + 0.85, z - lz / 2, z + lz / 2, vernice((0.3, 0.36, 0.33), 0.5, z), n=(1, 2, 2), smusso=0.0)
    P.asse(x - 0.24, x + 0.22, y + 0.85, y + 0.9, z - lz / 2 - 0.02, z + lz / 2 + 0.02, LEGNO_S, smusso=0.01)
    n = max(1, int(lz / 0.24))
    for i in range(n):
        q = z - lz / 2 + lz * (i + 0.5) / n
        P.tornio(x + verso * 0.05, q, [(0.075, y + 0.9), (0.075, y + 0.94), (0.06, y + 0.945), (0.0, y + 0.945)], OTTONE if i % 2 else FERRO, 9)
        P.macchia('y+', (x + verso * 0.05, y + 0.948, q), 0.055, 0.055, BIANCO, 9, 0.02)
        P.tubo((x + verso * 0.05, y + 0.952, q), (x + verso * 0.05 + 0.03, y + 0.952, q + 0.03), 0.004, ROSSO, 3)


def fumaiolo(P, x, y, z, h, raggio, c, fascia):
    v = lambda p: tono(vernice(fascia if 0.55 < (p.y - y) / h < 0.8 else c, 0.7, x)(p), 1.0)
    q = [(raggio * 1.08, 0), (raggio * 1.08, 0.05), (raggio, 0.06), (raggio * 0.99, 0.54), (raggio * 0.99, 0.56), (raggio * 0.97, 0.79), (raggio * 0.97, 0.81), (raggio * 0.94, 1.0), (raggio * 0.8, 1.0), (raggio * 0.8, 0.9), (0.0, 0.9)]
    P.tornio(0, 0, [(a, b * h) for a, b in q], lambda p: v(p + Vector((x, y, z))) if p.y / h < 0.99 else FERRO_S, 16, at=lambda p: Vector((x - 0.1 * p.y, y + p.y, z + p.z * 0.82)) + Vector((p.x, 0, 0)))
    P.tubo((x + raggio * 0.9, y + 0.1, z), (x + raggio * 0.7 - 0.1 * h, y + h * 1.12, z), 0.05, OTTONE, 6)  # il fischio


# ---------------------------------------------------------------- dentro
def cuccetta(P, x0, x1, z0, z1, y, coperta=(0.42, 0.2, 0.17), nome=None, r=None, col=None, sopra=False, disfatta=True):
    """branda di ferro col materasso macchiato; il piano dove si dorme sta a y + 0,6. sopra: ce n'è una seconda"""
    for k, h in enumerate((0.48, 1.42) if sopra else (0.48,)):
        P.asse(x0, x1, y + h - 0.05, y + h, z0, z1, FERRO)
        P.cuscino((x0 + x1) / 2, y + h + 0.06, (z0 + z1) / 2, x1 - x0 - 0.04, 0.13, z1 - z0 - 0.04, lambda p: tono(TELA, 0.95 + 0.4 * noise.noise(p * 2.5)), (5, 1, 3), 0.12)
        P.cuscino(x0 + 0.24, y + h + 0.15, (z0 + z1) / 2, 0.36, 0.1, (z1 - z0) * 0.7, tono(BIANCO, 0.85), (2, 2, 3), 0.4)
        a, b = x0 + (x1 - x0) * (0.45 if disfatta else 0.25), x1 - 0.03
        f = lambda u, v: (a + (b - a) * u, y + h + 0.135 + 0.03 * math.sin(u * 7 + v * 5 + k) * disfatta, z0 - 0.02 + (z1 - z0 + 0.04) * v)
        P.telo(lambda u, v: f(v, u), 4, 5, lambda u, v: tono(coperta, 0.8 + 0.35 * ((round(v * 5) + round(u * 4)) % 2)))
    alto = y + (1.95 if sopra else 0.85)
    for x in (x0 + 0.02, x1 - 0.02):
        for z in (z0 + 0.02, z1 - 0.02):
            P.tubo((x, y, z), (x, alto if x < (x0 + x1) / 2 or sopra else y + 0.7, z), 0.02, FERRO, 5)
        P.tubo((x, y + 0.7, z0 + 0.02), (x, y + 0.7, z1 - 0.02), 0.014, FERRO, 4)
    if nome:
        urto(nome, x0, x1, y, y + 0.6, z0, z1, r, col)
        if sopra:
            urto(nome + 'b', x0, x1, y + 1.36, y + 1.55, z0, z1, r, col)


def tavolo(P, x, y, z, lx, lz, h=0.74, c=LEGNO, nome=None, r=None, col=None):
    P.asse(x - lx / 2, x + lx / 2, y + h - 0.035, y + h, z - lz / 2, z + lz / 2, lambda p: tono(c, 0.95 + 0.35 * noise.noise(p * 3)), n=(3, 1, 3))
    for a in (-1, 1):
        for b in (-1, 1):
            P.asse(x + a * (lx / 2 - 0.05) - 0.022, x + a * (lx / 2 - 0.05) + 0.022, y, y + h - 0.035, z + b * (lz / 2 - 0.05) - 0.022, z + b * (lz / 2 - 0.05) + 0.022, tono(c, 0.7))
    if nome:
        urto(nome, x - lx / 2, x + lx / 2, y, y + h, z - lz / 2, z + lz / 2, r, col)


def sedia(P, x, y, z, gira=0.0, c=LEGNO, a_terra=False):
    """sedia da mensa; a_terra: rovesciata"""
    ca, sa = math.cos(gira), math.sin(gira)

    def at(p):
        q = Vector((p.x, p.y, p.z))
        if a_terra:
            q = Vector((q.y - 0.4, 0.2 - q.x, q.z))
        return Vector((x + q.x * ca + q.z * sa, y + q.y, z - q.x * sa + q.z * ca))
    k = dict(at=at)
    P.asse(-0.2, 0.2, 0.42, 0.45, -0.19, 0.19, c, **k)
    for a in (-0.18, 0.18):
        for b in (-0.17, 0.17):
            P.asse(a - 0.014, a + 0.014, 0.0, 0.88 if a < 0 else 0.42, b - 0.014, b + 0.014, FERRO, **k)
    P.asse(-0.2, -0.175, 0.62, 0.88, -0.19, 0.19, tono(c, 0.9), **k)


def armadietto(P, x0, x1, z0, z1, y, h, verso, c=(0.36, 0.42, 0.38), aperto=False, nome=None, r=None, col=None):
    """armadietto di lamiera; verso: 'x+', 'x-', 'z+', 'z-' dove guarda l'anta. aperto: l'anta penzola, dentro è vuoto"""
    v = vernice(c, 0.6, x0 + z0, (y, 0.4))
    P.asse(x0, x1, y, y + h, z0, z1, v, n=(1, 3, 1))
    a, s = verso[0], 1 if verso[1] == '+' else -1
    f = {'x+': x1, 'x-': x0, 'z+': z1, 'z-': z0}[verso] + s * 0.006
    b0, b1 = (z0, z1) if a == 'x' else (x0, x1)
    box = lambda d0, d1, h0, h1, u0, u1, k: P.asse(*((min(f + s * d0, f + s * d1), max(f + s * d0, f + s * d1), h0, h1, u0, u1) if a == 'x' else (u0, u1, h0, h1, min(f + s * d0, f + s * d1), max(f + s * d0, f + s * d1))), k)
    if aperto:
        box(0, 0.004, y + 0.06, y + h - 0.05, b0 + 0.03, b1 - 0.03, (0.07, 0.07, 0.06))
        for k in (0.4, 0.75):
            box(0, 0.02, y + h * k, y + h * k + 0.02, b0 + 0.03, b1 - 0.03, tono(c, 0.6))
        box(0, (b1 - b0) * 0.9, y + 0.05, y + h - 0.04, b0 + 0.01, b0 + 0.03, v)
    else:
        box(0, 0.012, y + 0.05, y + h - 0.04, b0 + 0.025, b1 - 0.025, v)
        box(0.012, 0.03, y + h * 0.5, y + h * 0.5 + 0.1, b1 - 0.1, b1 - 0.07, ZINCO)
        for k in range(3):
            box(0.012, 0.016, y + h - 0.2 - k * 0.05, y + h - 0.18 - k * 0.05, b0 + 0.1, b1 - 0.1, FERRO_S)
    if nome:
        urto(nome, x0, x1, y, y + h, z0, z1, r, col)


def stufa(P, x, y, z, sopra, nome=None, r=None, col=None):
    """la stufetta fatta con un bidone; il tubo esce dal tetto (sopra: fin dove)"""
    P.tornio(x, z, [(0.2, y + 0.12), (0.22, y + 0.2), (0.22, y + 0.6), (0.17, y + 0.68), (0.0, y + 0.69)], lambda p: misto(FERRO_S, RUGGINE, 0.3 + noise.noise(p * 5)), 10)
    for a in range(3):
        q = a * 2.1
        P.tubo((x + 0.16 * math.cos(q), y + 0.16, z + 0.16 * math.sin(q)), (x + 0.21 * math.cos(q), y, z + 0.21 * math.sin(q)), 0.015, FERRO, 4)
    P.giro([(x, y + 0.66, z), (x, y + 1.4, z), (x + 0.03, sopra + 0.55, z)], 0.055, lambda p: misto(FERRO, RUGGINE, 0.4 + noise.noise(p * 3)), 7)
    P.tornio(x + 0.03, z, [(0.11, sopra + 0.6), (0.02, sopra + 0.7)], RUGGINE, 7)
    if nome:
        urto(nome, x - 0.2, x + 0.2, y, y + 0.7, z - 0.2, z + 0.2, r, col)


def bottiglia(P, x, y, z, c=(0.16, 0.25, 0.15), h=0.27):
    P.tornio(x, z, [(0.036, y), (0.036, y + h * 0.6), (0.013, y + h * 0.78), (0.013, y + h)], c, 7)


def valigia(P, x, y, z, gira=0.0, c=(0.34, 0.22, 0.14)):
    P.asse(x - 0.3, x + 0.3, y, y + 0.17, z - 0.2, z + 0.2, tono(c, P.r.uniform(0.8, 1.15)), smusso=0.02, gira=(0, gira, 0))
    P.tubo((x - 0.08, y + 0.18, z), (x + 0.08, y + 0.18, z), 0.012, FERRO, 4)


def panni(P, a, b, n=5):
    """il filo coi panni stesi"""
    a, b = Vector(a), Vector(b)
    P.filo(a, b, 0.005, (0.6, 0.6, 0.55), 0.08, 6)
    asse = 'x' if abs(b.x - a.x) > abs(b.z - a.z) else 'z'
    for i in range(n):
        t = (i + 0.6) / (n + 0.4)
        p = a.lerp(b, t) - Vector((0, 0.08 * math.sin(math.pi * t), 0))
        w, h = P.r.uniform(0.3, 0.55), P.r.uniform(0.35, 0.65)
        c = [(0.66, 0.64, 0.58), (0.45, 0.18, 0.16), (0.27, 0.33, 0.45), (0.6, 0.5, 0.25), (0.5, 0.52, 0.5)][i % 5]
        f = lambda u, v: p + Vector(((u - 0.5) * w if asse == 'x' else 0.03 * math.sin(u * 8), -h * (1 - v), (u - 0.5) * w if asse == 'z' else 0.03 * math.sin(u * 8)))
        P.telo(f, 4, 2, c, doppio=True)
