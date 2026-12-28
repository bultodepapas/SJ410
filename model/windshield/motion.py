"""Comprobar las dos escobillas y exportar el banco enlazado de R37."""
import bpy
import sys
import json
import hashlib
from pathlib import Path
from math import degrees
from mathutils.bvhtree import BVHTree

out=Path(sys.argv[-1])
scene=bpy.data.scenes['R37 / 08 · Limpiaparabrisas']
bpy.context.window.scene=scene
scene.frame_set(333)
S=scene.objects
report={'sha256':hashlib.sha256(Path(bpy.data.filepath).read_bytes()).hexdigest()}

def geometry(o):
    obj=o.evaluated_get(bpy.context.evaluated_depsgraph_get())
    m=obj.to_mesh()
    try:
        v=[obj.matrix_world@p.co for p in m.vertices]
        return BVHTree.FromPolygons(v,[t.vertices[:] for t in m.loop_triangles],all_triangles=True),v
    finally:obj.to_mesh_clear()

def pair(name):
    return S[name],S[name+'.001']

pane=geometry(S['Windshield'])[0]
lips=pair('R27 / Blade / contact lip')
roots=pair('R15 / Wiper sweep')
spindles=pair('R27 / Drive / stepped spindle')
supports=[list(map(lambda o:geometry(o)[0],pair('R26 / Sweep / '+name))) for name in ('bearing sleeve','brass bush')]
supports.append([geometry(o)[0] for o in pair('R27 / Drive / gland')])
rest=[geometry(o)[1] for o in lips]
samples=[]
for step in range(289):
    scene.frame_set(333+step//4,subframe=step%4/4)
    row=[]
    for i,lip in enumerate(lips):
        b,v=geometry(lip)
        axle=geometry(spindles[i])[0]
        # Dos bandas de extremo, siempre con los mismos vértices en el espacio local.
        low=min(p.y for p in rest[i])
        high=max(p.y for p in rest[i])
        ends=[min(pane.find_nearest(p)[3]*1000 for p,x in zip(v,rest[i]) if abs(x.y-y)<.01) for y in (low,high)]
        row.append(dict(angle=round(degrees(roots[i].matrix_world.to_quaternion().angle),5),
                        glass=len(b.overlap(pane)),bearing=sum(len(axle.overlap(s[i])) for s in supports),
                        ends_mm=[round(d,6) for d in ends],
                        displacement_mm=round(max((a-p).length*1000 for p,a in zip(v,rest[i])),5)))
    samples.append(row)
report['samples']=samples
print('Movimiento',samples[144],samples[-1],'Cruces',sum(r['glass']+r['bearing'] for pair_ in samples for r in pair_),flush=True)
scene.render.resolution_percentage=72
scene.cycles.samples=6
scene.render.image_settings.file_format='PNG'
for f,name in [(333,'reposo'),(369,'barrido'),(351,'bielas')]:
    if name=='bielas':scene.camera=S['R37 / Bielas']
    scene.frame_set(f)
    scene.render.filepath=str(out/(name+'.png'))
    bpy.ops.render.render(write_still=True,scene=scene.name)

scene.frame_set(333)
for o in S:
    export=o.type in ('EMPTY','CURVE','MESH')
    o.select_set(export)
    if export:
        o.hide_set(False)
        o.hide_render=False
    if o.type not in ('CURVE','MESH'):continue
    o['part']=o.name.split(' / ')[-1].split('.')[0]
    if o.name.startswith(('R26 /','R27 / Mount /')):
        system,label='linkage','Motor y varillaje'
    elif o.name.startswith(('R27 / Arm /','R27 / Drive /','R27 / Heel /','R27 / Blade /')):
        left=o.parent==roots[1] if o.parent else o.matrix_world.translation.y<-.19
        system,label=('wiperL','Limpia izquierdo') if left else ('wiperR','Limpia derecho')
    else:system,label='glass','Vidrio y marco'
    o['system'],o['label']=system,label

target=out/'wipers.glb'
assert 'FINISHED' in bpy.ops.export_scene.gltf(
    filepath=str(target),export_format='GLB',use_active_scene=True,use_selection=True,
    export_apply=True,export_texcoords=False,export_extras=True,export_animation_mode='SCENE',
    export_anim_scene_split_object=False,export_anim_slide_to_zero=True,export_frame_range=True,
    export_force_sampling=True,export_optimize_animation_size=True,export_cameras=False,export_lights=False)
report['glb']=hashlib.sha256(target.read_bytes()).hexdigest()
(out/'barrido.json').write_text(json.dumps(report,ensure_ascii=False,separators=(',',':')),encoding='utf8')
