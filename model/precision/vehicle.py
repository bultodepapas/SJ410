"""Construir R36 sobre una copia R35. build.py incluye los módulos requeridos."""
import bpy
import json
import sys
from pathlib import Path

out=Path(sys.argv[-1])
src=bpy.context.scene
assert src.name=='SJ413Q R35 | Complete vehicle' and src.frame_current==31
# Al cambiar de escena Blender activa la primera capa, la del chasis.
layer=next(v.name for v in src.view_layers if v.name.startswith('57'))
report={'view_layer':layer}
for name,code in modules.items():
    print('R36',name,flush=True)
    scope={'__name__':name}
    exec(compile(code,name+'.py','exec'),scope)
    report[name]=scope['refine_'+name]()
    assert bpy.context.scene==src
    if name=='wheels':
        scope['bolt_scene'](src)
for scene in bpy.data.scenes:
    if scene==src or scene.name.startswith('R35 / 0'):
        scene.name=scene.name.replace('R35','R36')
src['Revisión']='R36 · Tornillería, bisagras y arranque'
guide=bpy.data.texts.new('00 | R36 · Fijaciones y arranque')
guide.write("""SJ413Q 1984 / R36
El carro completo abre en F31. Las tomas 01 a 06 conservan los rangos de R35.
02  Piñón de 8 dientes / corona de 100. Comparar F505, F509, F514 y F520.
07  Fijación delantera izquierda. El conjunto comparte geometría con el carro.
    F1 asiento, F133 diez vueltas, F253 liberación, F261 separado y F509 retorno.
En el carro, buscar Wheel stud, Wheel nut y R32 / LH upper / Socket button.
Se conservan los nombres de R34 para rastrear las piezas.
Roscas, asientos y encastres son reconstrucciones. Ver docs/precision en el repo.
""")
bpy.context.window.view_layer=src.view_layers[layer]
assert bpy.context.view_layer.name==layer
bpy.context.preferences.filepaths.save_version=0
path=str(out/'SJ413Q_1984_R36.blend')
assert 'FINISHED' in bpy.ops.wm.save_as_mainfile(filepath=path,compress=True)
assert 'FINISHED' in bpy.ops.wm.open_mainfile(filepath=path,load_ui=False,use_scripts=False)
src=bpy.context.scene
assert src.name=='SJ413Q R36 | Complete vehicle' and src.frame_current==31
assert len(src.view_layers)==63
print('Capa guardada',bpy.context.view_layer.name,flush=True)
assert bpy.context.view_layer.name==layer
report['takes']={sc.name:[sc.frame_start,sc.frame_end,len(sc.objects)] for sc in bpy.data.scenes if sc.name.startswith('R36 / 0')}
assert len(report['takes'])==7
(out/'r36.json').write_text(json.dumps(report,indent=2,ensure_ascii=False),encoding='utf8')
print('R36 reabierto',len(src.objects),Path(path).stat().st_size,flush=True)
