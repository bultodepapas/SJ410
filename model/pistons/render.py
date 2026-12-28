"""R45. Renderizar únicamente el banco en Cycles y verificar poses antes del render."""
from pathlib import Path
from mathutils import Vector
import bpy,sys
s=bpy.data.scenes['R45 / 16 · Pistón y biela']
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
for label,t,eye,target,width in [
    ('conjunto',1,(-.45,-.63,.31),(0,0,-.047),.26),
    ('corona',1,(-.46,-.3,.52),(0,0,.009),.118),
    ('aros',112,(-.32,-.73,.22),(0,0,.058),.151),
    ('despiece',112,(-.45,-.78,.265),(-.018,0,-.043),.436),
    ('falda',112,(-.45,-.4,-.39),(0,0,-.002),.131)]:
    s.frame_set(t)
    rail=s.objects['R45 / Primer aro']
    assert abs(rail.location.z-(.101 if t==112 else .0257))<1e-6
    assert abs(rail.data.shape_keys.key_blocks[1].value-int(t==112))<1e-5
    s.camera.location=eye
    s.camera.data.ortho_scale=width
    s.camera.rotation_euler=(Vector(target)-s.camera.location).to_track_quat('-Z','Y').to_euler()
    s.render.filepath=str(Path(sys.argv[-1])/(label+'.png'))
    bpy.ops.render.render(write_still=True,scene=s.name)
