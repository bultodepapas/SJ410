"""Geometría local en mm. Crear una pieza maestra por operación en la escena de taller."""
import bpy, bmesh, sys, json
from math import pi, sin, cos, atan2, radians, sqrt
from mathutils import Matrix, Vector

src=bpy.context.scene
assert src.name=='SJ413Q R44 | Complete vehicle' and src.frame_current==31
layer=bpy.context.view_layer.name
work=bpy.data.scenes.new('Mecanizado R45')
bpy.context.window.scene=work
out=Path(sys.argv[-1])
tau=2*pi
I=Matrix.Identity(4)
X=Matrix.Rotation(pi/2,4,'Y')
def move(x=0,y=0,z=0):
    return Matrix.Translation((x,y,z))

def solid(vertices,faces):
    mesh=bpy.data.meshes.new('Matriz')
    mesh.from_pydata(vertices,[],faces)
    mesh.update()
    bm=bmesh.new()
    bm.from_mesh(mesh)
    bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
    bm.to_mesh(mesh)
    bm.free()
    return mesh

def sweep(rows,loop=False):
    n=len(rows[0])
    faces=[]
    for i in range(len(rows) if loop else len(rows)-1):
        k=(i+1)%len(rows)
        for j in range(n):
            l=(j+1)%n
            faces.append((i*n+j,i*n+l,k*n+l,k*n+j))
    if not loop:
        faces.extend([list(range(n)),list(range((len(rows)-1)*n,len(rows)*n))])
    return solid([v for row in rows for v in row],faces)

def lathe(profile,n=64,transform=I):
    return sweep([[transform@Vector((r*cos(tau*i/n),r*sin(tau*i/n),z))
                   for r,z in profile] for i in range(n)],True)

def cylinder(r,a,b,M=I,n=64):
    return sweep([[M@Vector((r*cos(tau*i/n),r*sin(tau*i/n),z)) for i in range(n)] for z in (a,b)])

def prism(path,a,b,M=I):
    return sweep([[M@Vector((x,y,z)) for x,y in path] for z in (a,b)])

def box(x,y,z,center):
    return prism([(-x,-y),(x,-y),(x,y),(-x,y)],-z,z,move(*center))

def machine(mesh,other=None,op='DIFFERENCE',bevel=0):
    def temp(data):
        o=bpy.data.objects.new('Útil',data)
        work.collection.objects.link(o)
        return o
    o=temp(mesh)
    if bevel:
        mod=o.modifiers.new('Cantos','BEVEL')
        mod.width=bevel
        mod.segments=2
        mod.angle_limit=.5
        mod.use_clamp_overlap=False
    else:
        cut=temp(other)
        mod=o.modifiers.new('Fresa','BOOLEAN')
        mod.operation=op
        mod.solver='EXACT'
        mod.object=cut
    graph=bpy.context.evaluated_depsgraph_get()
    result=bpy.data.meshes.new_from_object(o.evaluated_get(graph))
    for tool in ([o] if bevel else [o,cut]):
        bpy.data.objects.remove(tool,do_unlink=True)
    assert len(result.polygons)>4,op
    return result

def union(mesh,other):
    return machine(mesh,other,'UNION')

def finish(mesh,name):
    bm=bmesh.new()
    bm.from_mesh(mesh)
    bmesh.ops.remove_doubles(bm,verts=list(bm.verts),dist=.0001)
    bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
    invalid=sum(not e.is_manifold or not e.is_contiguous for e in bm.edges)
    assert not invalid,(name,invalid)
    for e in bm.edges:e.smooth=e.calc_face_angle()<.55
    for f in bm.faces:f.smooth=True
    bm.to_mesh(mesh)
    bm.free()
    mesh.name='R45 · '+name
    mesh.update()
    return mesh

def piston():
    # Perfil exterior, tres canales mecanizados y cara inferior de la corona.
    profile=[(30,-23.3),(36.4,-23.3),(36.985,-22.7),(36.985,12.6),(36.65,13.3)]
    for center,height,root in [(16,2.86,33.5),(21.2,1.54,33.55),(25.7,1.25,33.93)]:
        low,high=center-height/2,center+height/2
        profile.extend([(36.65,low-.12),(36.53,low),(root,low),(root,high),
                        (36.53,high),(36.65,high+.12)])
    profile.extend([(36.65,30.9),(36.4,31.55),(35.82,32),(26.5,32),
                    (25.2,30.7),(.4,30.7),(.4,24.8),(23,24.8),(27,23.6),
                    (29.5,21),(30.6,17.4),(30.6,-22.7)])
    body=lathe(profile)
    body=union(body,cylinder(1.4,24.8,30.7,n=24))
    for side in (-1,1):
        # Soporte interior del bulón, nervio a la corona, plano y arco de falda.
        body=union(body,cylinder(12.9,10.8,33.2,Matrix.Rotation(side*pi/2,4,'Y')))
        body=union(body,box(9.1,8,10.5,(side*20.1,0,15.4)))
        body=machine(body,box(6,25,21,(side*39,0,-10)))
        body=machine(body,cylinder(20,13,45,move(0,0,-34.1)@Matrix.Rotation(side*pi/2,4,'Y')))
        body=machine(body,box(17,17.2,6,(side*31,0,-28)))
        # Dos rebajes opuestos para válvulas.
        body=machine(body,cylinder(15.5,0,9,move(0,side*17.8,29.55)@Matrix.Rotation(side*.065,4,'X')))
    body=machine(body,cylinder(8.535,-52,52,X,n=96))
    for angle in (55,90,125,235,270,305):
        body=machine(body,cylinder(1.03,27,38,move(0,0,16)@Matrix.Rotation(radians(angle),4,'Z')@X,n=20))
    arrow=[(-23,0),(-18,3.6),(-18,1.1),(-12,1.1),(-12,-1.1),(-18,-1.1),(-18,-3.6)]
    return machine(body,prism(arrow,30.18,33))

def ring(profile,angle,gap):
    # El paso angular coincide con las 64 caras de la camisa. Cortar ambos extremos.
    a=radians(angle)
    def row(t,scale=1):
        return [(r*cos(t)*scale,r*sin(t)*scale,z) for r,z in profile]
    dt=gap/(2*37)
    scale=cos(pi/64)/cos(pi/64-dt)
    return sweep([row(a+dt,scale)]+[row(a+i*tau/64) for i in range(1,64)]+[row(a-dt,scale)])

def expander():
    rows=[]
    for i in range(48*12+1):
        t=i/(48*12)
        a=-pi/2+.005+t*(tau-.01)
        h=.83*max(-1,min(1,1.38*cos(48*tau*t)))
        rows.append([(r*cos(a),r*sin(a),h+z) for r,z in
                     [(34.12,-.19),(36.48,-.19),(36.48,.19),(34.12,.19)]])
    return sweep(rows)

def rod():
    # Geometría a lo largo de Z entre centros. Tras el montaje se inclina según F31.
    big=cylinder(25.15,-10,10,X,n=80)
    rows=[]
    for z,u,w,th in [(16,14,9.5,4),(29,10.7,8.1,3.2),(53,9.6,7.3,2.7),
                     (85,8.2,6.9,2.65),(99,9.1,8.8,3.4)]:
        y=u-3.3
        path=[(-w,-u),(w,-u),(w,-y),(th,-y),(th,y),(w,y),(w,u),
              (-w,u),(-w,y),(-th,y),(-th,-y),(-w,-y)]
        rows.append([(x,y,z) for x,y in path])
    core=union(big,sweep(rows))
    core=union(core,cylinder(13.4,-9.5,9.5,move(0,0,109)@X,n=80))
    for side in (-1,1):
        core=union(core,box(8,6.6,12.5,(0,side*24.5,0)))
        for up in (-1,1):
            core=machine(core,box(12,10,8,(0,side*28.65,up*20.5)))
        core=machine(core,cylinder(3.62,-18,18,move(0,side*24.5),32))
    core=machine(core,cylinder(18.06,-15,15,X,n=96))
    core=machine(core,cylinder(8.535,-14,14,move(0,0,109)@X,n=96))
    top=machine(core,box(22,42,20,(0,0,-20)))
    cap=machine(core,box(22,42,75,(0,0,75)))
    return top,cap

def web():
    # Carrillos entre las bancadas y las bielas. Centro de la muñequilla a 38,5 mm.
    path=[(24*cos(pi*i/32),38.5+24*sin(pi*i/32)) for i in range(33)]
    path.extend((26*cos(pi*i/32),26*sin(pi*i/32)) for i in range(32,65))
    return machine(prism(path,-11.52,11.52,X@Matrix.Rotation(pi/2,4,'Z')),bevel=.8)
