"""Render del banco auxiliar en el servidor de Blender de Uranio."""
import bpy,sys
from pathlib import Path
s=next(s for s in bpy.data.scenes if s.name.startswith('R39 / 10'))
bpy.context.window.scene=s
preferences=bpy.context.preferences.addons['cycles'].preferences
preferences.compute_device_type='OPTIX'
preferences.get_devices()
for d in preferences.devices:
    d.use=d.type=='OPTIX'
    if d.use:print('GPU',d.name,d.type,flush=True)
s.cycles.device='GPU'
s.cycles.samples=18
for frame in [1,45,121]:
    s.frame_set(frame)
    s.render.filepath=str(Path(sys.argv[-1])/('aire-%03d.png'%frame))
    bpy.ops.render.render(write_still=True,scene=s.name)
