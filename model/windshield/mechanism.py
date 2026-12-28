"""R37. Cotas en milímetros sobre el eje de cada pivote en F333."""
import bpy
import bmesh
import sys
import json
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree
from math import pi, tau, sin, cos, degrees
from pathlib import Path

out=Path(sys.argv[-1])
src=bpy.context.scene
assert src.name=='SJ413Q R36 | Complete vehicle' and src.frame_current==31
layer=bpy.context.view_layer.name
assert layer.startswith('57 ')
sill='R27 / Frame / hollow sill'
wall='Firewall upper'
pane='Windshield'
seal='R37 / Parabrisas / Apoyo de goma'
root='R15 / Wiper sweep'
prefix='R26 / Sweep / '
blade='R27 / Blade / contact lip'
shaft='R27 / Drive / stepped spindle'
hinge='R27 / Heel / locknut'
gland='R27 / Drive / gland'
frontnut='R27 / Drive / bulkhead nut'
hub=prefix+'hub'
sleeve=prefix+'bearing sleeve'
arm=prefix+'lever'
nut=prefix+'stub nut'
stud=prefix+'stud'
brass=prefix+'brass bush'
bracket=prefix+'spindle bracket'
def side(n,i):
    return n+('.002' if n==bracket else '.001') if i and n!=sill else n

def include(o):
    if o.name.startswith('R26 / Motor / harness'):return False
    return (o.name in (pane,wall) or o.name.startswith((
        'R26 / Sweep /','R26 / Motor /','R26 / Drive /','R27 / Mount /',
        'R27 / Arm /','R27 / Drive /','R27 / Heel /','R27 / Blade /',
        'R23 / Windscreen /','R27 / Glass /','R27 / Frame /','R27 / Header /',
        'R27 / Washer /','R27 / Cowl /')) or
        o.name.startswith('R26 / Crosshead /') and o.users_collection[0].name.startswith('R26 | 02'))

def make_bench():
    scene=bpy.data.scenes.new('R37 / 08 · Limpiaparabrisas')
    scene.frame_start=333
    scene.frame_end=405
    scene.frame_current=333
    scene.render.fps=24
    scene.unit_settings.system='METRIC'
    def link(o):
        if o.name in scene.objects:return
        if o.parent:link(o.parent)
        scene.collection.objects.link(o)
    for o in src.objects:
        if o.type in ('MESH','CURVE') and include(o):link(o)
    bpy.context.window.scene=scene
    scene.frame_set(333)
    return scene

def vertices(o):
    ob=o.evaluated_get(bpy.context.evaluated_depsgraph_get())
    m=ob.to_mesh()
    try:
        return [ob.matrix_world@v.co for v in m.vertices],[t.vertices[:] for t in m.loop_triangles]
    finally:ob.to_mesh_clear()

def tree(pair):
    return BVHTree.FromPolygons(*pair,all_triangles=True)

def collisions():
    geo={}
    def hits(a,b):
        for n in (a,b):
            if n not in geo:geo[n]=tree(vertices(S[n]))
        return len(geo[a].overlap(geo[b]))
    values={'mamparo':hits(wall,sill)}
    for i in (0,1):
        for n,m in [(sleeve,brass),(sleeve,bracket),(sleeve,sill),(gland,sill),(bracket,sill),(arm,stud),
                    (arm,shaft),(hub,arm),(hub,shaft),(nut,shaft),(hinge,shaft),(gland,frontnut)]:
            a,b=side(n,i),side(m,i)
            values[a+' | '+b]=hits(a,b)
    return values

def change_mesh(o,m):
    m.name='R37 / '+o.name
    if not m.materials:m.materials.append(o.data.materials[0])
    o.modifiers.clear()
    o.data=m

def shift(o,adjust):
    o.data=o.data.copy()
    inv=o.matrix_world.inverted()
    for v in o.data.vertices:
        p=o.matrix_world@v.co*1000
        q=adjust(p)
        if q is not None:v.co=inv@(q*.001)
    o.data.update()

def base_seal():
    # Mantener el redondeo de la chapa y la posición de todos los taladros.
    shift(S[wall],lambda p:p-Vector((0,0,3)) if p.z>735 else None)
    section=[(473.4,737),(494.6,737),(495,737.4),(495,738.6),(494.6,739),
             (473.4,739),(473,738.6),(473,737.4)]
    m=bpy.data.meshes.new(seal)
    center=Vector((484,0,738))
    pts=[(Vector((x,y,z))-center)*.001 for y in [-637,637] for x,z in section]
    faces=[list(range(8)),list(reversed(range(8,16)))]
    faces += [(i,i+8,(i+1)%8+8,(i+1)%8) for i in range(8)]
    m.from_pydata(pts,[],faces)
    m.materials.append(S['R27 / Cowl / sill weatherstrip'].data.materials[0])
    m.update()
    pad=bpy.data.objects.new(seal,m)
    pad.location=center*.001
    for col in S[wall].users_collection:
        if col!=scene.collection:col.objects.link(pad)
    scene.collection.objects.link(pad)
    pad['Tipo']='Perfil propuesto. Altura instalada 2 mm.'
    bpy.context.view_layer.update()

def lathe(obj,profile,axis_matrix):
    inv=obj.matrix_world.inverted()@axis_matrix
    N=48
    pts=[]
    for h,r in profile:
        for i in range(N):
            a=tau*i/N
            rr=r if r>0 else -r/cos(a%(pi/3)-pi/6)
            pts.append(inv@(Vector((rr*cos(a),rr*sin(a),h))*.001))
    faces=[]
    for i in range(0,len(pts),N):
        j=(i+N)%len(pts)
        for k in range(N):
            t=(k+1)%N
            faces.append((i+k,i+t,j+t,j+k))
    m=bpy.data.meshes.new('R37')
    m.from_pydata(pts,[],faces)
    m.update()
    change_mesh(obj,m)

def cut(obj,shape):
    tool=bpy.data.objects.new('Herramienta temporal',shape)
    scene.collection.objects.link(tool)
    mod=obj.modifiers.new('Paso','BOOLEAN')
    mod.operation='DIFFERENCE'
    mod.object=tool
    mod.solver='EXACT'
    graph=bpy.context.evaluated_depsgraph_get()
    graph.update()
    m=bpy.data.meshes.new_from_object(obj.evaluated_get(graph))
    assert len(m.polygons)>0
    change_mesh(obj,m)
    bpy.data.objects.remove(tool,do_unlink=True)
    bpy.data.meshes.remove(shape)

def bore(obj,mat,r,a,b):
    bm=bmesh.new()
    bmesh.ops.create_cone(bm,cap_ends=True,cap_tris=False,segments=48,
        radius1=r*.001,radius2=r*.001,depth=(b-a)*.001,
        matrix=mat@Matrix.Translation((0,0,(a+b)*.0005)))
    m=bpy.data.meshes.new('Útil')
    bm.to_mesh(m)
    bm.free()
    cut(obj,m)

def refine(i):
    def get(n):return S[side(n,i)]
    u=get(root).matrix_world.translation.copy()
    axis=Vector((.88188642,0,-.47146198)).normalized()
    mat=Matrix.Translation(u)@axis.to_track_quat('Z','Y').to_matrix().to_4x4()
    def longitudinal(p):return (p-u*1000).dot(axis)
    def shorten(p):
        h=longitudinal(p)
        if h>98:return p-axis*2.015
        if 79.5<h<80.5:return p-axis*1.015
    shift(get(sleeve),shorten)
    # Alargar la zona cilíndrica hasta la salida de la tuerca.
    def tip(p):
        h=longitudinal(p)
        if h>110:return p+axis*((117.4 if h>112 else 116.65)-h)
    shift(get(shaft),tip)
    lathe(get(hub),[(102,9.65),(102.35,10),(109.65,10),(110,9.65),
                    (110,5),(109.8,4.76),(102.2,4.76),(102,5)],mat)
    lathe(get(nut),[(110.005,8),(110.25,8.25),(110.95,8.25),(111,7),
                    (111.5,-7),(116,-7),(116.6,6.9),(116.6,5.02),(116.25,4.76),
                    (110.35,4.76),(110.005,5.02)],mat)
    bore(get(arm),mat,10.025,101,111)
    # El perno pasa a través de la palanca sin alterar el centro de su rótula.
    post=get(stud)
    xyz=[v.co for v in post.data.vertices]
    r=max(((post.matrix_world@v-post.matrix_world.translation).cross(axis)).length for v in xyz)*1000
    cross=mat.copy()
    cross.translation=post.matrix_world.translation
    bore(get(arm),cross,r+.06,-26,26)
    # Pasos de eje y soporte en el travesaño inferior.
    bore(S[sill],mat,8.32,20,98)
    bore(S[sill],mat,13.1,74.94,79.08)
    support=get(bracket)
    m=support.data.copy()
    m.transform(support.matrix_world@Matrix.Diagonal((1.006,1.006,1.006,1)))
    cut(S[sill],m)
    # Una tuerca con taladro hexagonal deja sus caras dentro del eje circular.
    bore(get(hinge),mat,3.75,-16,-7)
    shift(get(hinge),lambda p:p-axis*.06)
    bore(get(frontnut),mat,7.71,9.5,17.1)

def topology():
    stats={}
    for o in S:
        if o.type!='MESH' or not (o.data.name.startswith('R37') or o.name.startswith((wall,shaft,sleeve))):continue
        bm=bmesh.new()
        bm.from_mesh(o.data)
        stats[o.name]=[sum(not e.is_manifold or not e.is_contiguous for e in bm.edges),
                       sum(f.calc_area()<1e-12 for f in bm.faces),round(bm.calc_volume(signed=True)*1e9,4)]
        bm.free()
    return stats

scene=make_bench()
S=scene.objects
report={'before':collisions()}
base_seal()
for i in (0,1):refine(i)
scene.frame_set(333)
report['after']=collisions()
report['topology']=topology()
print('Cruces', {n:c for n,c in report['after'].items() if c},flush=True)
print('Mallas', {n:c for n,c in report['topology'].items() if c[0] or c[1] or c[2]<=0},flush=True)
