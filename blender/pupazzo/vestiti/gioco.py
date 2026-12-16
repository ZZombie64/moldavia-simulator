# Le pose del gioco (characters/wobble.ts) e la pelle a pezzi rigidi del gioco (assets/pupazzo.ts), in Python:
# per misurare i vestiti come li vedrà chi gioca. Coordinate del gioco: x, y su, z (davanti = -z).
import math, re
from mathutils import Matrix, Vector

JOINTS = [('busto', (0, 0.68, 0), None), ('testa', (0, 1.24, 0), None)]
for side, s in (('s', -1), ('d', 1)):
    JOINTS += [('braccio-' + side, (s * 0.3, 1.12, 0), None),
               ('avambraccio-' + side, (s * 0.36, 0.88, 0.03), 'braccio-' + side),
               ('gamba-' + side, (s * 0.13, 0.68, 0), None),
               ('stinco-' + side, (s * 0.145, 0.4, -0.02), 'gamba-' + side),
               ('scarpa-' + side, (s * 0.13, 0.13, 0), 'stinco-' + side)]
AT = {t: Vector(a) for t, a, _ in JOINTS}
PARENT = {t: p for t, _, p in JOINTS}
BONES = [(r'^(head|socket_(hat|face|mouth))', 'testa'), (r'^upper_arm', 'braccio'),
         (r'^(forearm|hand|fingers|thumb|socket_hand)', 'avambraccio'), (r'^thigh', 'gamba'),
         (r'^shin', 'stinco'), (r'^(foot|toe)', 'scarpa')]

def tag_of(bone):
    part = next((p for r, p in BONES if re.match(r, bone)), None)
    if not part: return 'busto'
    return part if part == 'testa' else part + '-' + ('s' if bone.endswith('L') else 'd')

def to_game(v):  # Blender (x, y, z su, davanti -y) -> gioco: il glb è Y su e il gioco lo gira di 180°
    return Vector((-v.x, v.z, v.y))

def from_game(v):
    return Vector((-v.x, v.z, v.y))

DROP, HUNCH, THIGH, SHIN = 0.32, 0.55, 1.5, -2.25
SPLAY = 0.0   # ginocchia aperte da accucciati (rotazione z della coscia)

def pose_values(name):
    """rotazioni x e spostamenti dei pezzi, come wobble.update con walk/low/fase scelti"""
    low = 1.0 if 'accucciato' in name else 0.0
    walk = 1.0 if 'passo' in name else 0.0
    sw = walk * (1.0 if not name.endswith('2') else -1.0)
    lift = 0
    down = -DROP * low
    bend = HUNCH * low
    dipY = lambda h: down - h * (1 - math.cos(bend))
    dipZ = lambda h: -h * math.sin(bend)
    l = -0.08 * walk
    rot, off, rotz = {}, {}, {}
    rotz['gamba-s'] = -SPLAY * low; rotz['gamba-d'] = SPLAY * low
    rot['busto'] = l - bend; off['busto'] = (0, down + abs(sw) * 0.04, 0)
    rot['testa'] = (l * 1.4 + abs(sw) * 0.06) * 0.6; off['testa'] = (0, dipY(0.75) + abs(sw) * 0.05, dipZ(0.75) + l * 0.7)
    stride = sw * 0.55 * (1 - low * 0.35)
    rot['gamba-s'] = stride + THIGH * low; rot['gamba-d'] = -stride + THIGH * low
    rot['stinco-s'] = SHIN * low - max(0, -stride) * 0.6; rot['stinco-d'] = SHIN * low - max(0, stride) * 0.6
    for sd in 'sd':
        rot['scarpa-' + sd] = -(rot['gamba-' + sd] + rot['stinco-' + sd]) * low
    rot['braccio-s'] = -sw * 0.5 + low * 0.35; rot['braccio-d'] = sw * 0.5 + low * 0.35
    rot['avambraccio-s'] = rot['avambraccio-d'] = 0.1 + walk * 0.45 + low * 0.4
    if low:
        off['gamba-s'] = off['gamba-d'] = (0, down, 0)
        off['braccio-s'] = off['braccio-d'] = (0, dipY(0.45), dipZ(0.45))
    return rot, off, rotz

def part_matrices(name):
    rot, off, rotz = pose_values(name)
    world = {}
    for t, a, p in JOINTS:
        local_pos = AT[t] - (AT[p] if p else Vector()) + Vector(off.get(t, (0, 0, 0)))
        m = Matrix.Translation(local_pos) @ Matrix.Rotation(rot.get(t, 0.0), 4, 'X') @ Matrix.Rotation(rotz.get(t, 0.0), 4, 'Z')
        world[t] = (world[p] @ m) if p else m
    return {t: world[t] @ Matrix.Translation(-AT[t]) for t in world}

def skin_weights(obj):
    """per ogni vertice: [(pezzo del gioco, peso)], al massimo 4 come nel glb, normalizzati"""
    names = {g.index: g.name for g in obj.vertex_groups}
    bones = set(b.name for b in __import__('bpy').data.objects['Rig_Pupazzo'].data.bones)
    out = []
    for v in obj.data.vertices:
        ws = sorted(((g.weight, names[g.group]) for g in v.groups if names[g.group] in bones and g.weight > 0), reverse=True)[:4]
        tot = sum(w for w, _ in ws) or 1
        acc = {}
        for w, b in ws:
            acc[tag_of(b)] = acc.get(tag_of(b), 0) + w / tot
        out.append(list(acc.items()) or [('busto', 1.0)])
    return out

def posed(obj, mats, weights=None):
    """vertici (coordinate del gioco) come li mette il gioco"""
    weights = weights or skin_weights(obj)
    res = []
    for v, ws in zip(obj.data.vertices, weights):
        g = to_game(obj.matrix_world @ v.co)
        p = Vector()
        for t, w in ws:
            p += (mats[t] @ g) * w
        res.append(p)
    return res
