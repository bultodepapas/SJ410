"""Prueba de la escena R35 en un banco temporal de objetos y ancestros."""
from mathutils.bvhtree import BVHTree
from mathutils import Vector
import numpy as np
bench=bpy.data.scenes.new('QA R35')
def link(o):
    if o.name in bench.objects:return
    if o.parent:link(o.parent)
    bench.collection.objects.link(o)
def num(n,i):
    return n+(f'.{i:03d}' if i else '')
pairs=[('Crown wheel 43.001','Pinion 11.001'),('Pressure plate','Clutch disc'),('Flywheel','Clutch disc')]
pairs+=[(num('Rear drum  /  220 ID',i//2),num('Curved lining',i)) for i in range(4)]
pairs+=[(num('Brake disc  /  289 x 10',i//2),num('Front friction pad',i)) for i in range(4)]
for a,b in pairs:
    link(s.objects[a]);link(s.objects[b])
wheels=['R19 / '+k+' / Tyre carcass' for k in ('FL','FR','RL','RR')]
for name in [*wheels,'R09 / Throwout','R15 / Test inputs and indication','Brake actuator -1','Brake actuator 1','R08 / piston 1','Kingpin pivot -1','R15 / Starter drive']:
    link(s.objects[name])
bpy.context.window.scene=bench
dg=bpy.context.evaluated_depsgraph_get()
def points(o):
    ev=bench.objects[o].evaluated_get(dg)
    v=[ev.matrix_world@p.co for p in ev.data.vertices]
    tri=[tuple(t.vertices) for t in ev.data.loop_triangles]
    return v,BVHTree.FromPolygons(v,tri,all_triangles=True)
def measure(i):
    a,b=pairs[i]
    if a not in cache: cache[a]=points(a)
    if b not in cache: cache[b]=points(b)
    v,A=cache[a]
    w,B=cache[b]
    hits=len(A.overlap(B))
    margin=1000*min(A.find_nearest(p)[3] for p in w)
    result=[hits,round(margin,6)]
    if i in (1,2):
        lo,hi=[np.array(verts)[:,0] for verts in (v,w)]
        result.append(round(float(1000*max(lo.min()-hi.max(),hi.min()-lo.max())),6))
    return result
records={}
frames=sorted(set([1,20,31,40,59,*range(65,101),110,119,124,169,217,241,292,376,460,505,520,521,721,775,781,785,841,842,902,962,963,993,1023,1053,1083]))
for f in frames:
    bench.frame_set(f)
    cache={}
    indices=range(len(pairs)) if f in (31,70,75,91,100,217,241,781,902,993,1053) else range(1,len(pairs)) if 65<=f<=100 else range(3)
    records[f]={i:measure(i) for i in indices}
    records[f]['pedal']=bench.objects['R15 / Test inputs and indication']['Freno de servicio']
    if f in (31,70,75,91,781):print('Medidas',f,records[f],flush=True)
report.update(pairs=pairs,frames=records)
def angles(f):
    bench.frame_set(f)
    return np.array([np.array(bench.objects[n].matrix_world.to_3x3().normalized()) for n in wheels])
rot=np.array([angles(f) for f in range(775,786)])
angular=np.rad2deg(2*np.arcsin(np.linalg.norm(np.diff(rot,axis=0),axis=(2,3))/np.sqrt(8)))
report['wheel_per_frame_deg']=angular.mean(axis=0).tolist()
report['ratio']=float(angular[:,2].mean()/angular[:,3].mean())
yaws=[]
for f in range(521,710):
    bench.frame_set(f)
    m=bench.objects['Kingpin pivot -1'].matrix_world
    yaws.append(float(np.rad2deg(np.arctan2(-m[0][1],m[1][1]))))
report['grid_max_step']=float(max(abs(np.diff(yaws))))
report['cuts']={}
for f in [520,720,841,962]:
    states=[]
    for frac in (0,.25,.5,.75,1):
        bench.frame_set(f+int(frac),subframe=frac%1)
        states.append([float(np.rad2deg(bench.objects['R08 / crank'].rotation_euler.x)),float(bench.objects['R08 / piston 1'].matrix_world.translation.z*1000)])
    report['cuts'][f]=states
invalid=[(o.name,fc.data_path) for o in bench.objects if o.animation_data for fc in o.animation_data.drivers if not fc.is_valid or not fc.driver.is_valid]
report['invalid']=invalid
report['blender']=bpy.app.version_string
print('Giro',report['wheel_per_frame_deg'],report['ratio'],report['grid_max_step'],'Invalid',invalid[:3],flush=True)
(out/'r35.json').write_text(json.dumps(report,indent=1,ensure_ascii=False),encoding='utf8',newline='\n')
