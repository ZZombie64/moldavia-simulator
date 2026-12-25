# Rifà braccia, vestiti e accessori del pupazzo ed esporta il .glb che usa il gioco. Il .blend non si salva (è di Blender 5.3):
#   blender -b blender/pupazzo/pupazzo-base.blend --python blender/pupazzo/vestiti/rifai.py -- blender/pupazzo/pupazzo-base.glb
import bpy, sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import braccia, capi, scarpe, pantaloni, accessori, nuovi, capelli, grado
from attrezzi import win

def rebuild_all():
    """braccia, pantaloni, vestiti, scarpe e accessori: quello che finisce nel glb (anche le foto di prova partono da qui)"""
    braccia.rebuild()
    pantaloni.build()           # prima dei vestiti: l'orlo di maglietta e giacche segue la loro vita
    capi.build()
    scarpe.build()
    accessori.build()           # dopo i vestiti: si appoggiano sopra
    nuovi.build()               # i capi del 22 dicembre
    capelli.build()
    grado.build()               # giacche di alto grado e tenuta tattica (25 dicembre)
    bpy.context.view_layer.update()

def run(out_glb):
    rebuild_all()
    with bpy.context.temp_override(window=win()):
        bpy.ops.export_scene.gltf(filepath=out_glb, export_format='GLB', use_selection=False, export_yup=True,
                                  export_skins=True, export_vertex_color='ACTIVE', export_extras=False,
                                  export_animations=False)

if __name__ == '__main__':
    run(os.path.abspath(sys.argv[sys.argv.index('--') + 1]))
