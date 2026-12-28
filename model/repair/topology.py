"""Limpiar únicamente las degeneraciones de edición señaladas en R34."""
import bmesh

def apply(scene):
    result={}
    visited=set()
    for o in scene.objects:
        if o.type!='MESH' or o.data in visited:continue
        if not o.name.startswith(('Rear drum  /','Banjo casing','Piston ','Cam sprocket web',
                                  'Transmission bearing plate','R34 / LH outside / Bridge • folded steel',
                                  'R34 / RH outside / Bridge • folded steel')):continue
        me=o.data
        visited.add(me)
        bm=bmesh.new()
        bm.from_mesh(me)
        def state():
            return [sum(e.calc_length()<1e-7 for e in bm.edges),
                    sum(f.calc_area()<=1e-12 for f in bm.faces),
                    sum(not e.is_manifold or not e.is_contiguous for e in bm.edges)]
        before=state()
        if before[0] or before[1]:
            if before[0]:
                bmesh.ops.dissolve_degenerate(bm,dist=1.01e-7,edges=list(bm.edges))
            tiny=[f for f in bm.faces if f.calc_area()<=1e-12]
            if tiny:
                edges=[max(f.edges,key=lambda e:e.calc_length()) for f in tiny]
                bmesh.ops.dissolve_edges(bm,edges=list(set(edges)),use_verts=False)
            bm.normal_update()
            after=state()
            result[o.name]=[before,after]
            if not any(after):
                bm.to_mesh(me)
                me.update()
        bm.free()
    print('Topología',result,flush=True)
    return result
