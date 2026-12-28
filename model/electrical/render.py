"""Render del banco auxiliar en el servidor de Blender de Uranio."""
import bpy,sys
from pathlib import Path
s=next(s for s in bpy.data.scenes if s.name.startswith('R43 / 14'))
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
s.frame_set(31)
for label,eye,target,width in [
    ('carga',(.96,1.22,.64),(.24,.304,.477),.88),
    ('caja',(1.02,-.708,.59),(.524,-.55,.436),.216),
    ('encendido',(.88,-.48,1.42),(.292,-.135,.505),.88),
    ('red',(-.03,-3.1,4.25),(1.03,.0,.68),4.14)]:
    for ob in s.objects:
        if ob.type not in ('CURVE','MESH'):continue
        engine=ob.name.startswith(('R43 / Borne','R43 / Tuerca 1','R43 / Ojal','R43 / Ficha del','R43 / Primario','R43 / Positivo del','Coil lead','Plug lead','Distributor tower','Ignition coil'))
        if label=='encendido':ob.hide_render=not engine
        elif label=='carga':
            ob.hide_render=engine or ob.name.startswith(('R43 / Red /','R43 / Punto /','R43 / Caja','R43 / Oreja','R43 / Conector frontal','R43 / Retén de faros','R43 / Conector del mazo','R43 / Entrada','R43 / Fusible','R43 / Lámina','R43 / Ventana','R26 /','R35 /','R16 / Red','Block earth','Gearbox','Reverse','4WD'))
        else:ob.hide_render=label!='red' and ob.name.startswith(('R43 / Red /','R43 / Punto /'))
    s.camera.location=eye
    s.camera.data.ortho_scale=width
    s.camera.rotation_euler=(Vector(target)-s.camera.location).to_track_quat('-Z','Y').to_euler()
    s.render.filepath=str(Path(sys.argv[-1])/('electrico-'+label+'.png'))
    bpy.ops.render.render(write_still=True,scene=s.name)
