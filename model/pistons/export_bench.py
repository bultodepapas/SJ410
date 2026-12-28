"""Exporta un único clip de diez segundos del despiece, incluidas las claves de forma."""
import bpy,sys,json
from pathlib import Path
from mathutils.bvhtree import BVHTree
from itertools import combinations

out=Path(sys.argv[-1])
s=bpy.data.scenes['R45 / 16 · Pistón y biela']
bpy.context.window.scene=s
s.frame_set(1)
groups={'barrel':('Pistón y bulón',['Falda y corona','Bulón']),
        'segments':('Aros de compresión',['Primer aro','Segundo aro']),
        'scraper':('Control de aceite',['Riel superior','Expansor','Riel inferior']),
        'conrod':('Biela y sombrerete',['Biela','Sombrerete','Perno','Tuerca'])}
objs=[]
for o in s.objects:
    if o.type!='MESH':
        o.select_set(False)
        continue
    label=o.name.split(' / ')[-1].split('.')[0]
    id,= [k for k,(_,items) in groups.items() if label in items]
    o['system']=id
    o['label']=groups[id][0]
    o['part']=label
    objs.append(o)
    o.select_set(True)
assert len(objs)==13
hits={}
for f in range(1,242,3):
    s.frame_set(f)
    graph=bpy.context.evaluated_depsgraph_get()
    trees={}
    for o in objs:
        e=o.evaluated_get(graph)
        m=e.to_mesh()
        m.calc_loop_triangles()
        trees[o.name]=BVHTree.FromPolygons([e.matrix_world@v.co for v in m.vertices],
                          [tuple(t.vertices) for t in m.loop_triangles],all_triangles=True)
        e.to_mesh_clear()
    for l,r in combinations(trees,2):
        if trees[l].overlap(trees[r]):hits.setdefault(l+' | '+r,[]).append(f)
print('Pares del despiece',list(hits),flush=True)
(out/'banco.json').write_text(json.dumps(dict(start=1,end=241,step=3,pairs=hits),
    ensure_ascii=False,indent=1)+'\n',encoding='utf8',newline='\n')
s.frame_set(1)
assert 'FINISHED' in bpy.ops.export_scene.gltf(
    filepath=str(out/'piston.glb'),export_format='GLB',use_active_scene=True,use_selection=True,
    export_apply=False,export_texcoords=False,export_extras=True,export_morph=True,
    export_animation_mode='SCENE',export_anim_scene_split_object=False,
    export_anim_slide_to_zero=True,export_frame_range=True,export_force_sampling=True,
    export_optimize_animation_size=True,export_cameras=False,export_lights=False)
