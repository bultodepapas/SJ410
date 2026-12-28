"""Operaciones de chapa compartidas. El generador define center, revision y bench."""
def material(n,rgb,metal,rough):
    m=bpy.data.materials.new(revision+' / '+n)
    m.diffuse_color=(*rgb,1)
    m.metallic=metal
    m.roughness=rough
    m.use_nodes=True
    node=m.node_tree.nodes.get('Principled BSDF')
    for k,v in [('Base Color',m.diffuse_color),('Metallic',metal),('Roughness',rough)]:node.inputs[k].default_value=v
    return m
paint=material('Acero esmaltado',(.032,.041,.048),.56,.29)
steel=material('Zinc',(.48,.49,.45),.82,.31)
rubber=material('Nitrilo',(.013,.016,.019),0,.61)
members={}
def mesh(name,mat,group,v,f):
    m=bpy.data.meshes.new(revision+' / '+name)
    m.from_pydata([(Vector(p)-center)*.001 for p in v],[],f)
    m.update()
    bm=bmesh.new()
    bm.from_mesh(m)
    bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
    bm.to_mesh(m)
    bm.free()
    m.materials.append(mat)
    o=bpy.data.objects.new(m.name,m)
    bench.collection.objects.link(o)
    o.location=center*.001
    if group:members[name]=(o.name,group)
    return o

def strips(rings,loop=True):
    v=[]; f=[]; ids=[]
    for ring in rings:
        ids.append(list(range(len(v),len(v)+len(ring))))
        v.extend(ring)
    for a,b in zip(ids,ids[1:]+ids[:int(loop)]):
        n=max(len(a),len(b))
        for i in range(n):
            f.append(tuple(dict.fromkeys([a[i%len(a)],a[(i+1)%len(a)],b[(i+1)%len(b)],b[i%len(b)]])))
    return v,f

def bvh(o):
    e=o.evaluated_get(bpy.context.evaluated_depsgraph_get())
    m=e.to_mesh()
    tree=BVHTree.FromPolygons([e.matrix_world@v.co for v in m.vertices],[t.vertices[:] for t in m.loop_triangles],all_triangles=True)
    e.to_mesh_clear()
    return tree

def turn(p,d,profile,n=36):
    u=d.orthogonal().normalized()
    v=d.cross(u)
    def radial(i,r):
        t=tau*i/n
        # Radio negativo para las caras planas de los alojamientos Allen.
        if r<0:r=-r*cos(pi/6)/cos(t%(pi/3)-pi/6)
        return r*(cos(t)*u+sin(t)*v)
    rings=[[p+d*z+radial(i,r) for i in range(n if r else 1)] for r,z in profile]
    return strips(rings,profile[0][0]!=0)

def combine(shapes):
    points=[];faces=[]
    for verts,polys in shapes:
        offset=len(points)
        faces.extend(tuple(offset+j for j in poly) for poly in polys)
        points.extend(verts)
    return points,faces

def subtract(o,shapes):
    cutter=mesh('Taladro',steel,None,*combine(shapes))
    bpy.context.view_layer.update()
    mod=o.modifiers.new('Pasos','BOOLEAN')
    mod.operation='DIFFERENCE'
    mod.object=cutter
    mod.solver='EXACT'
    with bpy.context.temp_override(object=o,active_object=o):
        assert 'FINISHED' in bpy.ops.object.modifier_apply(modifier=mod.name)
    bpy.data.objects.remove(cutter,do_unlink=True)
    bpy.context.view_layer.update()

def inspect(o):
    bm=bmesh.new()
    bm.from_mesh(o.data)
    result=dict(bad=sum(not e.is_manifold for e in bm.edges),
                volume_mm3=round(bm.calc_volume(signed=True)*1e9,3),
                euler=len(bm.verts)-len(bm.edges)+len(bm.faces))
    bm.free()
    return result
def bore(p,d,r,a,b):
    return turn(p,d,[(0,a),(r,a),(r,b),(0,b)])
