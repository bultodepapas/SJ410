"""Render del banco auxiliar en el servidor de Blender de Uranio."""
import bpy,sys
from pathlib import Path
s=next(s for s in bpy.data.scenes if s.name.startswith('R41 / 12'))
bpy.context.window.scene=s
preferences=bpy.context.preferences.addons['cycles'].preferences
preferences.compute_device_type='OPTIX'
preferences.get_devices()
for d in preferences.devices:
    d.use=d.type=='OPTIX'
    if d.use:print('GPU',d.name,d.type,flush=True)
s.cycles.device='GPU'
s.cycles.samples=18
s.view_settings.exposure=-.55
from mathutils import Vector
for frame,eye,target,width in [
    (1,(-.71,-1.5,.53),(0,0,0),1.12),
    (81,(.27,-.50,.48),(-.365,-.061,.172),.28),
    (38,(.43,-.53,.41),(-.038,-.041,.154),.116)]:
    s.camera.location=eye
    s.camera.data.ortho_scale=width
    s.camera.rotation_euler=(Vector(target)-s.camera.location).to_track_quat('-Z','Y').to_euler()
    s.frame_set(frame)
    s.render.filepath=str(Path(sys.argv[-1])/('aleta-%03d.png'%frame))
    bpy.ops.render.render(write_still=True,scene=s.name)
