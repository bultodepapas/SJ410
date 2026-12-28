"""R39. Coordenadas en mm. El eje de la caja queda entre los pies de R38."""
import bpy, bmesh, sys, json
from math import tau, sin, cos, radians
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree
from pathlib import Path

out=Path(sys.argv[-1])
src=bpy.context.scene
layer=bpy.context.view_layer.name
assert src.frame_current==31 and src.name=='SJ413Q R38 | Complete vehicle'
S=src.objects
collections=list(S['Air cleaner body'].users_collection)
assert collections[0].name.startswith('11.2')
for n in retired:
    o=S[n]
    assert not o.parent and not o.children and not o.animation_data and collections[0] in o.users_collection
    bpy.data.objects.remove(o,do_unlink=True)
bench=bpy.data.scenes.new('R39 / 10 · Filtro de aire')
bench.unit_settings.system='METRIC'
bench.render.fps=24
bench.frame_start=1
bench.frame_end=241
bpy.context.window.scene=bench
bench.frame_set(1)
X,Y=187,406
center=Vector((X,Y,510))
report=dict(center_mm=list(center),retired=retired,geometry={},nearby={},catalogue='C 1980')
def material(n,rgb,metal,rough):
    m=bpy.data.materials.new('R39 / '+n)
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
paper=material('Celulosa',(.89,.62,.265),0,.75)
members={}
def mesh(name,mat,group,v,f):
    m=bpy.data.meshes.new('R39 / '+name)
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

def port(o,axis,z,end,r):
    # Unir el cuello al embutido y taladrar las dos paredes en una sola operación.
    for op,radius,reach in [('UNION',r,94),('DIFFERENCE',r-2,90)]:
        at=(X,Y,z)
        cut=turn('Útil',paint,None,rect(0,radius,-end-(op=='DIFFERENCE'),-reach)[:3]+[(0,-reach)],48,at,axis)
        mod=o.modifiers.new('Cuello','BOOLEAN')
        mod.operation=op
        mod.solver='EXACT'
        mod.object=cut
        bpy.context.view_layer.update()
        with bpy.context.temp_override(object=o,active_object=o):
            assert 'FINISHED' in bpy.ops.object.modifier_apply(modifier=mod.name)
        bpy.data.objects.remove(cut,do_unlink=True)

body=turn('Cuba',paint,'case',[(0,509),(97,509),(102,510),(105,514),(105,519),(106,521),
    (106,523),(105,525),(105,619),(106,622),(109,623),(109,626),(103,626),(103,515),(100,511),(0,511)])
port(body,'X',557,137,32)
turn('Burlete de tapa',rubber,'case',rect(103,108,626,631))
lid=turn('Tapa',paint,'lid',[(59,631),(109,631),(110,632),(110,634),(105,635),(105,685),
    (103,688),(97,691),(83,691),(80,689),(77,689),(73,692),(62,692),(58,690),(42,690),
    (39,692),(34,694),(0,694),(0,692),(34,692),(40,688),(59,688),(62,690),(72,690),(77,687),
    (81,687),(84,689),(96,689),(103,685),(103,633),(59,633)])
port(lid,'Y',660,137,23)
# Los 120 mm incluyen ambas juntas. El papel y la camisa cierran contra los fondos.
for side,z,w,a,b in [('inferior',515,518,511,515),('superior',624,627,627,631)]:
    turn('Fondo '+side,steel,'element',[(59,z),(91,z),(92,z+.6),(92,w-.6),(91,w),(59,w)])
    turn('Junta '+side,rubber,'element',rect(59,70,a,b))
def folds(z,offset):
    return [((61+29*(i%2)+offset)*cos(tau*i/192)+X,(61+29*(i%2)+offset)*sin(tau*i/192)+Y,z) for i in range(192)]
mesh('Papel plisado',paper,'element',*strips([folds(518,0),folds(518,.85),folds(624,.85),folds(624,0)]))
# Rejilla cilíndrica con orificios reales y paredes de 0,8 mm.
v=[]; f=[]; table={}
def grid(i,j,r):
    key=(round(i%48,5),round(j,5),r)
    if key not in table:
        table[key]=len(v)
        v.append((X+r*cos(tau*i/48),Y+r*sin(tau*i/48),518+j*106/14))
    return table[key]
for i in range(48):
    for j in range(14):
        holes=[]
        for r in [59,59.8]:
            edge=[grid(i+x,j+y,r) for x,y in [(0,.5),(0,0),(.5,0),(1,0),(1,.5),(1,1),(.5,1),(0,1)]]
            hole=[grid(i+.5-.37*cos(tau*k/8),j+.5-.37*sin(tau*k/8),r) for k in range(8)]
            holes.append(hole)
            for k in range(8):f.append((edge[k-1],edge[k],hole[k],hole[k-1]))
        a,b=holes
        for k in range(8):f.append((a[k-1],a[k],b[k],b[k-1]))
    for j in (0,14):
        for a in (i,i+.5):f.append((grid(a,j,59),grid(a+.5,j,59),grid(a+.5,j,59.8),grid(a,j,59.8)))
mesh('Camisa perforada',steel,'element',v,f)
# Manguito flexible entre sombrerete y tapa, con los dos aros de apriete.
def boot(y,r):
    z=652+8*(y-240)/29
    return [(X+r*cos(tau*i/48),y,z+r*sin(tau*i/48)) for i in range(48)]
adapt=[(240,21),(245,21),(246,23),(248,25),(250,23),(252,25),(254,23),(256,25),
       (258,23),(260,25),(262,23),(264,25),(265,23),(269,23),(269,21),(240,16)]
mesh('Fuelle de salida',rubber,'hose',*strips([boot(y,r) for y,r in adapt]))
for tag,a,b,r in [('motor',240.6,245,21),('tapa',265,269,23)]:
    mesh('Abrazadera '+tag,steel,'hose',*strips([boot(y,w) for y,w in [(a,r),(a,r+1),(b,r+1),(b,r)]]))
# Derivación de aire frío con extremos horizontales y secciones normales a la trayectoria.
def path(t):
    s=t*t*(3-2*t)
    return Vector((-176+226*t,552+(Y-552)*s,548+9*s))
def section(t,r):
    normal=(path(t+.0001)-path(t-.0001)).normalized()
    u=Vector((0,0,1)).cross(normal).normalized()
    w=normal.cross(u)
    return [path(t)+r*(cos(tau*k/48)*u+sin(tau*k/48)*w) for k in range(48)]
mesh('Toma de aire frío',rubber,'duct',*strips([section(i/32,r) for r,steps in [(32,range(33)),(29,range(32,-1,-1))] for i in steps]))
for n,d in [('Boca',0),('Collar',31)]:
    mesh(n,steel if d else paint,'duct',*strips([section(t/32,r) for t,r in [(d,32),(d,34),(d+1,34),(d+1,32)]]))
