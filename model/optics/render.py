"""Render del banco auxiliar en el servidor de Blender de Uranio."""
import bpy,sys
from pathlib import Path
s=next(s for s in bpy.data.scenes if s.name.startswith('R44 / 15'))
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
    ('frente',31,(-3.6,-.41,.85),(-.55,0,.49),1.51),
    ('reposo',1,(-1.24,-.84,.65),(-.52,-.535,.492),.42),
    ('altas',79,(-1.24,-.84,.65),(-.52,-.535,.492),.42),
    ('defensa',103,(-1.18,-.345,.599),(-.7,-.121,.417),.204),
    ('proyector',55,(-1.24,-.84,.65),(-.52,-.535,.492),.42),
    ('exploradora',31,(-1.18,-.345,.599),(-.7,-.121,.417),.204),
    ('disipador',31,(-.56,-.204,.498),(-.68,-.121,.417),.224),
    ('borne',1,(.29,-.83,.92),(-.393,-.535,.506),.35)]:
    for ob in s.objects:
        if ob.name.startswith('R30 / Grille /'):ob.hide_render=label in ('disipador','exploradora','defensa')
    s.frame_set(frame)
    # En 5.2 los nodos animados de 5.3 se leen congelados en F31.
    # Reponer solo en memoria las muestras comprobadas en 5.3.
    masks={1:set(),31:{'halo'},55:{'halo','low'},79:{'halo','high'},103:{'pods'}}
    for m in bpy.data.materials:
        if not m.name.startswith('R44 / Banco'):continue
        k=m.name.split()[-1]
        value=(3 if k=='halo' else 9) if k in masks[frame] else 0
        socket=m.node_tree.nodes.get('Principled BSDF').inputs['Emission Strength']
        if bpy.app.version[:2]<(5,3):socket.default_value=value
        else:assert abs(socket.default_value-value)<.01
    bpy.context.view_layer.update()
    s.camera.location=eye
    s.camera.data.ortho_scale=width
    s.camera.rotation_euler=(Vector(target)-s.camera.location).to_track_quat('-Z','Y').to_euler()
    s.render.filepath=str(Path(sys.argv[-1])/('optica-'+label+'.png'))
    bpy.ops.render.render(write_still=True,scene=s.name)
