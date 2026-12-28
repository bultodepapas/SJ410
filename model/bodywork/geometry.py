"""Carrocería R41. Cotas en mm, ejes del vehículo armado."""
import bpy,bmesh,sys,json
from math import tau,cos,sin,pi
from mathutils import Vector,Matrix
from mathutils.bvhtree import BVHTree
from pathlib import Path
out=Path(sys.argv[-1])
src=bpy.context.scene
layer=bpy.context.view_layer.name
assert src.frame_current==31 and src.name=='SJ413Q R40 | Complete vehicle'
S=src.objects
lip='Flared wheel lip'
wing='Front wing'
old=('R16 / Flare through fastener','R16 / Cup washer','R16 / Exposed stainless cap','R16 / Hex drive',
     'Marker bezel','Wing marker','Wing / marker screw','R17 / Repeater drive',
     *('R17 / Wing marker '+n for n in ('skirt','bead','mirror','return','prism')))
retired=[o.name for o in S if o.name.split('.')[0] in old]
collections=list(S[lip].users_collection)
bench=bpy.data.scenes.new('R41 / 12 · Guardabarros')
bench.unit_settings.system='METRIC'
bench.render.fps=24
bench.frame_start=1
bench.frame_end=161
def key(n,i):return n+('.%03d'%i if i else '')
inherited=[wing,lip,'R16 / Flare rubber backing','Fender bead','Arch / folded edge','Arch / weld flange','Front wing return','Wing / upper seam','Wing / front end cap']
panels=[key(wing,i) for i in range(2)]+[key(lip,i) for i in range(4)]
supports=[key(base,i) for base in ('Arch / weld flange','R16 / Flare rubber backing','Fender bead') for i in range(4)]
for n in set(inherited+panels+supports+retired):bench.collection.objects.link(S[n])
bpy.context.window.scene=bench
bench.frame_set(31)
center=Vector((0,-700,420))
axes=[]
for i in range(28):
    a,p=[S[key(n,i)].matrix_world.translation*1000 for n in (old[0],old[3])]
    axes.append((p,(p-a).normalized()))
for name in retired:
    ob=S[name]
    assert not ob.parent and not ob.children and not ob.animation_data,name
    bpy.data.objects.remove(ob,do_unlink=True)
report=dict(retired=len(retired),geometry={},axes=[],drilled={},hits={})
print('Retirados',len(retired),'Colecciones',[c.name for c in collections],flush=True)
def material(n,rgb,metal,rough):
    m=bpy.data.materials.new('R41 / '+n)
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
    m=bpy.data.meshes.new('R41 / '+name)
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
def drill(o,shapes):
    assert not o.modifiers and o.data.users==1,o.name
    before=inspect(o)
    subtract(o,shapes)
    after=inspect(o)
    report['drilled'][o.name]=dict(before=before,after=after)
    print(o.name,before,after,flush=True)

def bore(p,d,r,a,b):
    return turn(p,d,[(0,a),(r,a),(r,b),(0,b)])
def lamp(side,x=0):
    return Vector((-366+x,side*694.1,593)),Vector((0,side,0))
for j in range(4):
    o=S[key(lip,j)]
    drill(o,[bore(p,d,10.22,-23,14) for p,d in axes[7*j:7*j+7]])
for j,side in enumerate((-1,1)):
    drill(S[key(wing,j)],[bore(*lamp(side,x),2.35,-8,9) for x in (-40,40)])
