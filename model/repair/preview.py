"""Pruebas de las cámaras y las luces de taller de R35, sin guardar cambios."""
import bpy
from pathlib import Path
import sys
import json
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Vector

out=Path(sys.argv[-1])
metadata={}
for key,f in [('02',514),('03',525),('04',781),('05',902),('06',993)]:
    s=next(sc for sc in bpy.data.scenes if sc.name.startswith('R35 / '+key))
    bpy.context.window.scene=s
    s.frame_set(f)
    s.render.resolution_percentage=40
    s.cycles.samples=3
    s.cycles.use_denoising=True
    s.cycles.device='CPU'
    s.render.image_settings.file_format='PNG'
    s.render.filepath=str(out/(key+'.png'))
    # Medir el espacio de cámara ocupado por las piezas que interesan.
    targets=['R15 / Nine tooth pinion'] if key=='02' else [
        'R19 / '+side+' / Tyre carcass' for side in (('FL','FR') if key=='03' else ('FL','FR','RL','RR'))]
    samples=[]
    for name in targets:
        obj=s.objects[name]
        for vert in list(obj.data.vertices)[::5]:
            p=world_to_camera_view(s,s.camera,obj.matrix_world@vert.co)
            samples.extend([p.x,p.y,1-p.x,1-p.y])
    metadata[key]=dict(frame=f,margin=min(samples),camera=s.camera.name,objects=len(s.objects),light_count=sum(o.type=='LIGHT' for o in s.objects))
    print('Vista',metadata[key],flush=True)
    assert 'FINISHED' in bpy.ops.render.render(write_still=True,scene=s.name)
(out/'camaras.json').write_text(json.dumps(metadata,ensure_ascii=False,indent=2),encoding='utf8',newline='\n')
