# Rimpicciolisce un modello già fatto in Blender, dal suo .blend, e lo riesporta (Phil, 17 dicembre: fisarmonica e
# macchina da scrivere più piccole del 20%). L'origine resta dov'è (alla base), cambia solo la grandezza.
#   blender -b --factory-startup --python blender/bottino/rimpicciolisci.py -- blender/<id> 0.8
# Fa <id>.glb e salva <id>.blend nella stessa cartella. Da lanciare una volta sola per ogni volta che si vuole
# rimpicciolire: rilanciato, rimpicciolisce ancora. Ricordarsi di cambiare `size` in shared/src/items.ts.
import bpy, os, sys
from mathutils import Matrix, Vector

argv = sys.argv[sys.argv.index('--') + 1:]
folder, k = os.path.abspath(argv[0]), float(argv[1])
aid = os.path.basename(folder)
bpy.ops.wm.open_mainfile(filepath=os.path.join(folder, aid + '.blend'))
root = bpy.data.objects[aid]
S = Matrix.Scale(k, 4)
for o in root.children_recursive:
    if o.type == 'MESH':
        o.data.transform(S)
    o.location = o.location * k
lo, hi = Vector((1e9,) * 3), Vector((-1e9,) * 3)
for o in root.children_recursive:
    if o.type == 'MESH':
        for v in o.data.vertices:
            lo, hi = Vector(map(min, lo, v.co)), Vector(map(max, hi, v.co))
for o in bpy.context.view_layer.objects:
    o.select_set(o == root or o in root.children_recursive)
bpy.context.view_layer.objects.active = root
bpy.ops.export_scene.gltf(filepath=os.path.join(folder, aid + '.glb'), export_format='GLB', use_selection=True,
                          export_yup=True, export_vertex_color='ACTIVE', export_materials='NONE',
                          export_extras=False)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(folder, aid + '.blend'), compress=True)
print('RIMPICCIOLITO', aid, k, 'misure ora:', [round(x, 3) for x in hi - lo])
