"""Render del banco auxiliar en el servidor de Blender de Uranio."""
import bpy,sys
from pathlib import Path
s=next(s for s in bpy.data.scenes if s.name.startswith('R42 / 13'))
bpy.context.window.scene=s
preferences=bpy.context.preferences.addons['cycles'].preferences
preferences.compute_device_type='OPTIX'
preferences.get_devices()
for d in preferences.devices:
    d.use=d.type=='OPTIX'
    if d.use:print('GPU',d.name,d.type,flush=True)
s.cycles.device='GPU'
s.cycles.samples=18
s.view_settings.exposure=-.35
from mathutils import Vector
for label,frame,eye,target,width in [
    ('exterior',80,(4.5,-.88,1.11),(2.64,.04,.582),1.45),
    ('interior',80,(.5,.53,.94),(2.56,.025,.50),1.43),
    ('manija',87,(3.12,-.245,.64),(2.593,-.52,.499),.428),
    ('soporte',80,(3.08,-.57,.99),(2.64,.16,.631),.73)]:
    s.camera.location=eye
    s.camera.data.ortho_scale=width
    s.camera.rotation_euler=(Vector(target)-s.camera.location).to_track_quat('-Z','Y').to_euler()
    s.frame_set(frame)
    s.render.filepath=str(Path(sys.argv[-1])/('porton-'+label+'.png'))
    bpy.ops.render.render(write_still=True,scene=s.name)
