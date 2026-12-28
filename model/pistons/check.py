"""Control del conjunto instalado al reabrir la copia, en una escena de evaluación temporal."""
from mathutils.bvhtree import BVHTree
import numpy as np

def audit(vehicle):
    bench=bpy.data.scenes.new('Control R45')
    def link(o):
        if o.name in bench.objects:return
        if o.parent:link(o.parent)
        bench.collection.objects.link(o)
    for o in vehicle.objects:
        if (o.users_collection and o.users_collection[0].name.startswith('16.1')) or o.name.startswith(
            ('Cylinder sleeve','Cylinder casting','Valve head','Head gasket','Main bearing.')):
            if o.name.startswith('Cylinder casting  /'):continue
            link(o)
    bpy.context.window.scene=bench
    bench.frame_set(31)
    graph=bpy.context.evaluated_depsgraph_get()
    models={}
    changed=set(report['parts'])
    for o in bench.objects:
        if o.type!='MESH':continue
        e=o.evaluated_get(graph)
        mesh=e.to_mesh()
        mesh.calc_loop_triangles()
        v=np.array([p.co[:] for p in mesh.vertices])
        tri=[tuple(t.vertices) for t in mesh.loop_triangles]
        models[o.name]=(v,tri)
        e.to_mesh_clear()
    assert changed<=models.keys()
    hits={}
    worst=0
    low,high=1000,0
    frames=list(range(31,152,3))
    for f in frames:
        bench.frame_set(f)
        if f in (31,91,151):print('Control',f,flush=True)
        positions={}
        for name,(v,tri) in models.items():
            m=np.asarray(bench.objects[name].matrix_world)
            w=(v@m[:3,:3].T+m[:3,3])*1000
            positions[name]=w
        low=min(low,float(positions['Piston 1'][:,2].max()))
        high=max(high,float(positions['Piston 1'][:,2].max()))
        for i in range(1,5):
            pin=bench.objects['Bulón '+str(i)].matrix_world.translation
            eye=bench.objects['Biela '+str(i)].matrix_world@Vector((0,0,.109))
            worst=max(worst,1000*(pin-eye).length)
        names=list(positions)
        mins=np.array([w.min(0) for w in positions.values()])
        maxs=np.array([w.max(0) for w in positions.values()])
        pairs=(mins[:,None,:]<=maxs[None,:,:]).all(2)
        trees={}
        def tree(name):
            if name not in trees:
                trees[name]=BVHTree.FromPolygons(positions[name].tolist(),models[name][1],all_triangles=True)
            return trees[name]
        for a,b in zip(*np.where(np.triu(pairs & pairs.T,1))):
            l,r=names[a],names[b]
            if l not in changed and r not in changed:continue
            if tree(l).overlap(tree(r)):
                key=' / '.join(sorted([l,r]))
                hits.setdefault(key,[]).append(f)
    result=dict(frames=frames,meshes=len(models),pairs=hits,axisErrorMm=worst,
                crownRangeMm=[low,high],strokeMm=high-low)
    print('Ejes, carrera, pares',worst,high-low,len(hits),list(hits)[:12],flush=True)
    (out/'control.json').write_text(json.dumps(result,indent=1,ensure_ascii=False)+'\n',encoding='utf8',newline='\n')
    return bench
