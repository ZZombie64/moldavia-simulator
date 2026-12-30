# Lancia gli script dei modelli senza aprire Blender:
#   blender -b --factory-startup --python blender/casa/rifai.py -- <modulo> [id ...]
# Il modulo ha ASSETS = {id: funzione che disegna le varianti}, e se serve MISURE = {id o id-variante: ingombro preciso}; i
# file vanno in blender/<id>/.
import builtins, importlib, os, sys

HERE = os.path.dirname(os.path.abspath(__file__))
BASE = os.path.dirname(HERE)
for d in ('persona', 'sputnik', 'negozio-vestiti', 'arsenale', 'villette', 'navi', 'casa', 'turni', 'ascensore', 'scale'):
    sys.path.insert(0, os.path.join(BASE, d))
sys.dont_write_bytecode = True
import fredkit as fk  # noqa: E402

builtins.fk = fk
builtins.fk_new = fk.new_file
import bpy  # noqa: E402
import povero  # noqa: E402

bpy.context.preferences.filepaths.save_version = 0
import logging  # noqa: E402

logging.disable(logging.INFO)
args = sys.argv[sys.argv.index('--') + 1:]
mod = importlib.import_module(args[0])
for aid in args[1:] or mod.ASSETS:
    fk.new_file()
    mod.ASSETS[aid]()
    fk.lay_out()
    for r in [o for o in bpy.data.objects if o.parent is None and 'riga_x' in o]:
        b = getattr(mod, 'MISURE', {}).get(r.name) or getattr(mod, 'MISURE', {}).get(aid)
        if b:
            povero.misura(r, b)
    fk.export_all(os.path.join(BASE, aid), aid)
    for r in [o for o in bpy.data.objects if o.parent is None and 'riga_x' in o]:
        ms = [o for o in r.children_recursive if o.type == 'MESH' and not o.name.startswith('col_')]
        pts = [o.matrix_world @ v.co - r.location for o in ms for v in o.data.vertices]
        lo = [min(p[i] for p in pts) for i in range(3)]
        hi = [max(p[i] for p in pts) for i in range(3)]
        tri = sum(len(p.vertices) - 2 for o in ms for p in o.data.polygons)
        print('FATTO', r.name, 'x %.3f %.3f' % (lo[0], hi[0]), 'y %.3f %.3f' % (lo[2], hi[2]), 'z %.3f %.3f' % (-hi[1], -lo[1]), tri, 'triangoli')
