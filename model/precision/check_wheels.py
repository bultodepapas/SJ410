"""Pruebas de fijaciones en la escena guardada, sin alterar el archivo."""
import sys, json, bpy, bmesh
from pathlib import Path
from math import tau, hypot
from mathutils import Vector
from mathutils.bvhtree import BVHTree

out=Path(sys.argv[-1])
source=next(s for s in bpy.data.scenes if s.name.endswith('Complete vehicle'))
sc=next(s for s in bpy.data.scenes if s.name.startswith('R36 / 07'))
bpy.context.window.scene=sc
data={'blender':bpy.app.version_string,'turns':{},'threads':[],'fixtures':{},'topology':{}}
control=sc.objects['R36 / 07 / M12 × 1,25']
names=['Wheel stud','Stud shoulder','Stud tip','Lug collar','Conical seat','Wheel nut']
def tree(o,transform):
    return BVHTree.FromPolygons([transform@p.co for p in o.data.vertices],
            [t.vertices[:] for t in o.data.loop_triangles],all_triangles=True)
def part(name):
    return sc.objects['R36 / 07 / '+name]
for n in names:
    assert part(n).data==source.objects[n].data
fixed={n:tree(part(n),part(n).matrix_world) for n in names[:4]}
err=0.
# Poses de ida y vuelta. El paso de 1/4 de fotograma incluye giros de 7,5°.
for t in range(4,2085):
    f=t/4
    sc.frame_set(t//4,subframe=(t%4)/4)
    turns=control.rotation_euler.z/tau
    lift=control.location.z*1000
    if f<=253 or f>=269:err=max(err,abs(lift-1.25*turns))
    if f in (1,13,19,133,253,261,269,389,509,521):
        data['turns'][str(int(f))]=[turns,lift]
    # Ambas piezas móviles tienen el mismo movimiento relativo en la vuelta.
    if f>261:continue
    for n in names[4:]:
        ob=part(n)
        moving=tree(ob,ob.matrix_world)
        for k,base in fixed.items():
            pairs=base.overlap(moving)
            if pairs:data['threads'].append([f,k,n,len(pairs)])
data['max_pitch_error_mm']=err
data['motion_samples']=2081
data['collision_samples']=1041
print('Barrido',err,len(data['threads']),data['threads'][:3],flush=True)
for f in [1,133,261]:
    sc.frame_set(f)
    sc.render.resolution_percentage=50
    sc.render.filepath=str(out/('tuerca-'+str(f)+'.png'))
    sc.cycles.samples=8
    sc.cycles.device='CPU'
    sc.cycles.use_denoising=True
    bpy.ops.render.render(write_still=True,scene=sc.name)

bench=bpy.data.scenes.new('Control de fijaciones')
def link(o):
    if o.name in bench.objects:return
    if o.parent:link(o.parent)
    bench.collection.objects.link(o)
def suf(i):
    return f'.{i:03d}' if i else ''
wheels=['FL','FR','RL','RR']
def rim(code):
    return source.objects['R20 / '+code+' / Six paired spokes and drop centre']
def flange(j):
    return source.objects[('Hub barrel' if j<2 else 'Rear drum  /  220 ID')+suf(j%2)]
for j,code in enumerate(wheels):
    link(rim(code))
    link(flange(j))
    for i in range(j*5,j*5+5):
        for name in names:link(source.objects[name+suf(i)])
bpy.context.window.scene=bench
bench.frame_set(31)
for o in bench.objects:
    if o.type!='MESH' or o.data.name in data['topology'] or not o.data.name.startswith('R36 / '):continue
    bm=bmesh.new()
    bm.from_mesh(o.data)
    data['topology'][o.data.name]=[sum(not e.is_manifold or not e.is_contiguous for e in bm.edges),
        sum(f.calc_area()<=1e-12 for f in bm.faces)]
    bm.free()
for j,code in enumerate(wheels):
    r=rim(code)
    h=r.matrix_world.inverted()
    host=flange(j)
    flange_tree=tree(host,h@host.matrix_world)
    rim_tree=tree(r,h@r.matrix_world)
    for i in range(5*j,5*j+5):
        members=[source.objects[n+suf(i)] for n in names]
        T=h@members[0].matrix_world
        x,y,_=T.translation
        P=Vector((x,y,-.015))
        hole=flange_tree.ray_cast(P,Vector((0,0,1)),.026)[0]
        # Buscar cruces de superficies excluyendo las dos caras de apoyo planas.
        checks={}
        for o in members:
            test=tree(o,h@o.matrix_world)
            target=[('brida',flange_tree),('rin',rim_tree)]
            for label,structure in target:
                if o==members[1] and label=='brida' or o==members[3] and label=='rin':continue
                hits=structure.overlap(test)
                if hits:checks[o.name+' / '+label]=len(hits)
        # Distancias axiales desde la cara plana de la cabeza y desde la copa.
        gaps=[]
        for base,k,rad,z,dir_z in [(flange_tree,1,.00745,0 if j<2 else -.013,1),
                                  (rim_tree,3,.0105,.014,-1)]:
            face=[(h@members[k].matrix_world@v.co).z for v in members[k].data.vertices]
            z=max(face) if dir_z>0 else min(face)
            for dx,dy in [(1,0),(-1,0),(0,1),(0,-1)]:
                ray=Vector((x+dx*rad,y+dy*rad,z-dir_z*.001))
                hit=base.ray_cast(ray,Vector((0,0,dir_z)),.003)[0]
                gaps.append(round((hit.z-z)*dir_z*1000,6) if hit else None)
        data['fixtures'][code+str(i%5+1)]={'pcd_mm':round(hypot(x,y)*2000,5),
            'passage':hole is None,'crossings':checks,'seat_gap_mm':gaps}
data['max_misalignment_mm']=0
data['frames']=[1,31,61,119,521,525,709,775,781,785,841,842,902,962,963,993,1053,1083]
for f in data['frames']:
    bench.frame_set(f)
    for i in range(20):
        a=source.objects['Wheel stud'+suf(i)].matrix_world
        for name in names[1:]:
            ob=source.objects[name+suf(i)]
            for p in (Vector(),Vector((0,0,.038))):
                data['max_misalignment_mm']=max(data['max_misalignment_mm'],1000*((a@p)-(ob.matrix_world@p)).length)
(out/'ruedas.json').write_text(json.dumps(data,indent=2,ensure_ascii=False),encoding='utf8')
print('Control',data['fixtures']['FL1'],data['fixtures']['RL1'],data['topology'],flush=True)
