"""R40. Coordenadas en mm. El origen local es el centro del núcleo."""
import bpy, bmesh, sys, json
from math import tau, sin, cos, radians
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree
from pathlib import Path

out=Path(sys.argv[-1])
src=bpy.context.scene
layer=bpy.context.view_layer.name
assert src.frame_current==31 and src.name=='SJ413Q R39 | Complete vehicle'
S=src.objects
collections=list(S['Cooling matrix'].users_collection)
assert collections[0].name.startswith('11.5')
for n in retired:
    o=S[n]
    assert not o.parent and not o.children and not o.animation_data
    assert collections[0] in o.users_collection or n=='Overflow hose'
    bpy.data.objects.remove(o,do_unlink=True)
bench=bpy.data.scenes.new('R40 / 11 · Refrigeración')
bench.unit_settings.system='METRIC'
bench.render.fps=24
bench.frame_start=1
bench.frame_end=121
bpy.context.window.scene=bench
bench.frame_set(1)
X,Y=-300,0
center=Vector((X,Y,426))
report=dict(center_mm=list(center),retired=retired,geometry={},nearby={},catalogue='Jayrad JR7003A')
def material(n,rgb,metal,rough):
    m=bpy.data.materials.new('R40 / '+n)
    m.diffuse_color=(*rgb,1)
    m.metallic=metal
    m.roughness=rough
    m.use_nodes=True
    node=m.node_tree.nodes.get('Principled BSDF')
    for k,v in [('Base Color',m.diffuse_color),('Metallic',metal),('Roughness',rough)]:node.inputs[k].default_value=v
    return m
paint=material('Acero esmaltado',(.032,.041,.048),.56,.29)
steel=material('Zinc',(.48,.49,.45),.82,.31)
wire=material('Resorte',(.26,.28,.29),.7,.28)
rubber=material('Nitrilo',(.013,.016,.019),0,.61)
fins=material('Cobre ennegrecido',(.088,.091,.087),.52,.42)
members={}
def mesh(name,mat,group,v,f):
    m=bpy.data.meshes.new('R40 / '+name)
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

def turn(name,mat,group,profile,n=96,at=(X,Y,0),axis='Z'):
    def p(x,y,z):
        return Vector(at)+Vector(dict(Z=(x,y,z),X=(z,x,y),Y=(x,z,y))[axis])
    rings=[[p(r*cos(tau*i/n),r*sin(tau*i/n),z) for i in range(n if r else 1)] for r,z in profile]
    return mesh(name,mat,group,*strips(rings,profile[0][0]!=0))

def rect(a,b,z,w):
    return [(a,z),(b,z),(b,w),(a,w)]
