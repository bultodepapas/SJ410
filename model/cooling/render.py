"""Render del banco auxiliar en el servidor de Blender de Uranio."""
import bpy,sys
from pathlib import Path
s=next(s for s in bpy.data.scenes if s.name.startswith('R40 / 11'))
bpy.context.window.scene=s
preferences=bpy.context.preferences.addons['cycles'].preferences
preferences.compute_device_type='OPTIX'
preferences.get_devices()
for d in preferences.devices:
    d.use=d.type=='OPTIX'
    if d.use:print('GPU',d.name,d.type,flush=True)
s.cycles.device='GPU'
s.cycles.samples=18
from mathutils import Vector
for frame,eye in [(1,(1.02,-.55,.41)),(26,(-1.2,.22,.23)),(49,(.44,1.22,.45))]:
    s.camera.location=eye
    s.camera.rotation_euler=(Vector((.085,-.03,.018))-s.camera.location).to_track_quat('-Z','Y').to_euler()
    s.frame_set(frame)
    s.render.filepath=str(Path(sys.argv[-1])/('radiador-%03d.png'%frame))
    bpy.ops.render.render(write_still=True,scene=s.name)
