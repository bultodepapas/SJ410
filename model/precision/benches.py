"""Exportar los bancos cinemáticos con el mismo movimiento a 24 fps de Blender."""
from pathlib import Path
import bpy
import sys

out=Path(sys.argv[-1])
src=bpy.context.scene
assert 'R36' in src.name
bolt=bpy.data.scenes['R36 / 07 · Tuerca de rueda']
groups={
    'thread':(bolt,1,521,{
        'stud':('Espárrago',['Stud shoulder','Wheel stud','Stud tip']),
        'seat':('Copa del rin',['Lug collar']),
        'nut':('Tuerca M12 × 1,25',['Conical seat','Wheel nut'])}),
    'starter':(src,505,520,{
        'flywheel':('Volante',['Flywheel','Keyed hub.002']),
        'ring':('Corona de 100 dientes',['Ring gear','Gear face.004','Gear face.005']),
        'pinion':('Piñón de 8 dientes',['R15 / Eight tooth pinion','R15 / Bendix shaft','R15 / Bendix bush'])})}
parts={'Stud shoulder':'Cabeza','Stud tip':'Punta roscada','Wheel stud':'Espárrago delantero',
       'Conical seat':'Asiento a 60°','Wheel nut':'Hexágono de 19 mm','Lug collar':'Copa de asiento',
       'R15 / Eight tooth pinion':'Piñón','R15 / Bendix shaft':'Eje','R15 / Bendix bush':'Casquillo',
       'Flywheel':'Volante','Keyed hub.002':'Cubo','Ring gear':'Corona dentada',
       'Gear face.004':'Cara delantera','Gear face.005':'Cara posterior'}

for file,(scene,start,end,systems) in groups.items():
    dest=bpy.data.scenes.new(file)
    dest.frame_start=start
    dest.frame_end=end
    dest.render.fps=24
    def link(ob):
        if ob.name in dest.objects:return
        if ob.parent:link(ob.parent)
        dest.collection.objects.link(ob)
    for system,(label,names) in systems.items():
        for name in names:
            o=scene.objects[('R36 / 07 / ' if file=='thread' else '')+name]
            link(o)
            o['system']=system
            o['label']=label
            o['part']=parts[name]
    bpy.context.window.scene=dest
    dest.frame_set(start)
    for o in dest.objects:
        o.hide_set(False)
        o.hide_render=False
        o.select_set(True)
    assert 'FINISHED' in bpy.ops.export_scene.gltf(
        filepath=str(out/(file+'.glb')),export_format='GLB',use_active_scene=True,use_selection=True,
        export_apply=True,export_texcoords=False,export_extras=True,export_animation_mode='SCENE',
        export_anim_scene_split_object=False,export_anim_slide_to_zero=True,export_frame_range=True,
        export_force_sampling=True,export_optimize_animation_size=True,export_cameras=False,export_lights=False)
