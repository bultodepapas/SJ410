"""R47. Renderizar únicamente el banco en Cycles y verificar movimiento."""
from pathlib import Path
from mathutils import Vector
import bpy,sys
s=bpy.data.scenes['R47 / 18 · Carburación y agua']
bpy.context.window.scene=s
prefs=bpy.context.preferences.addons['cycles'].preferences
prefs.compute_device_type='OPTIX'
prefs.get_devices()
for device in prefs.devices:
    device.use=device.type=='OPTIX'
    if device.use:print('GPU',device.name,flush=True)
s.cycles.device='GPU'
s.cycles.samples=24
s.render.resolution_x=1200
s.render.resolution_y=960
s.view_settings.view_transform='AgX'
s.view_settings.exposure=-1.25
s.world.color=(.038,.061,.105)
s.cycles.use_denoising=True
for light in s.objects:
    if light.type=='LIGHT' and 'Contorno' in light.name:light.data.energy=3.5
for label,t,eye,target,width,groups in [
    ('conjunto',1,(-.148,-.64,.55),(.007,.007,0),.303,()),
    ('bujia',1,(.29,-.47,-.19),(-.109,0,.003),.106,('spark',)),
    ('chispa',1,(-.15,-.5,-.019),(-.109,0,-.030),.024,('spark',)),
    ('frio',1,(-.09,-.13,.59),(.003,.018,0),.165,('barrels','valves47','bowl47')),
    ('carga',168,(-.09,-.13,.59),(.003,.018,0),.165,('barrels','valves47','bowl47')),
    ('corte',135,(-.23,-.44,.28),(.002,.015,0),.173,('valves47','bowl47')),
    ('cerrado',1,(.33,-.52,.07),(.119,0,0),.067,('thermo',)),
    ('abierto',168,(.33,-.52,.07),(.119,0,0),.067,('thermo',))]:
    s.frame_set(t)
    for o in s.objects:
        if o.type=='MESH':o.hide_render=bool(groups and o['system'] not in groups)
    assert abs(s.objects['Banco / Plato de cierre'].location.z-(.009 if t==1 else .0005))<1e-6
    s.camera.location=eye
    s.camera.data.ortho_scale=width
    s.camera.rotation_euler=(Vector(target)-s.camera.location).to_track_quat('-Z','Y').to_euler()
    s.render.filepath=str(Path(sys.argv[-1])/(label+'.png'))
    bpy.ops.render.render(write_still=True,scene=s.name)
