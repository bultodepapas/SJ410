"""Exportar la inspección animada de las 1.232 piezas internas en su propia escena."""
from pathlib import Path
import bpy
import sys
import json

out=Path(sys.argv[-1])
out.mkdir(exist_ok=True, parents=True)
s=bpy.context.scene
assert ('R35' in s.name or 'R36' in s.name) and 'Complete vehicle' in s.name
groups={
    '16.1':('pistons','Cigüeñal y pistones'),
    '16.21':('timing','Distribución'),
    '16.2':('valves','Válvulas y balancines'),
    '16.3':('clutch','Embrague y volante'),
    '16.6':('release','Collarín y horquilla'),
    '16.4':('gears','Caja de cambios'),
    '16.5':('transfer','Transferencia'),
    '17':('diff','Diferenciales y semiejes')}
bench=bpy.data.scenes.new('Inspección interna')
bench.frame_start=31
bench.frame_end=151
bench.render.fps=24
def link(o):
    if o.name in bench.objects:return
    if o.parent: link(o.parent)
    bench.collection.objects.link(o)

# Crear una colección plana temporal con las mismas dependencias animadas.
selection={}
for obj in list(s.objects):
    if obj.type not in ('MESH','CURVE','FONT'):continue
    section=obj.users_collection[0].name.split(' ')[0]
    if section not in groups:continue
    link(obj)
    name,label=groups[section]
    obj['system']=name
    obj['label']=label
    obj['part']=obj.name
    selection[obj.name]=name
    for mod in obj.modifiers:
        if mod.type=='BEVEL':
            mod.segments=1
            if mod.width<.0006:mod.show_viewport=mod.show_render=False
        if mod.type=='WEIGHTED_NORMAL':mod.show_viewport=mod.show_render=False
for n in ['R09 / Throwout','R15 / Test inputs and indication']:
    link(s.objects[n])
assert len(selection)==1232, len(selection)
bpy.context.window.scene=bench
bench.frame_set(31)
print('Internos',len(selection),len(bench.objects),flush=True)
for obj in bench.objects:
    obj.hide_set(False)
    obj.hide_render=False
    obj.select_set(True)
# Se conserva la jerarquía original en el GLB. Three.js agrupa la visibilidad
# por sistema mediante los metadatos sin alterar la cadena de transformaciones.
assert 'FINISHED' in bpy.ops.export_scene.gltf(
    filepath=str(out/'internals.glb'),export_format='GLB',
    use_active_scene=True,use_selection=True,export_apply=True,export_texcoords=False,export_extras=True,
    export_animation_mode='SCENE',export_anim_scene_split_object=False,export_anim_slide_to_zero=True,
    export_frame_range=True,export_force_sampling=True,export_optimize_animation_size=True,
    export_optimize_animation_keep_anim_object=False,export_cameras=False,export_lights=False)
(out/'internals.json').write_text(json.dumps(selection,sort_keys=True,indent=1,ensure_ascii=False),encoding='utf8',newline='\n')
