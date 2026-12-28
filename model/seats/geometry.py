"""Construcción en mm. X hacia atrás, Y al acompañante, Z hacia arriba."""
import bmesh, sys, json, re
from math import sin, cos, exp, pi, tau, sqrt
from pathlib import Path
from mathutils import Vector
from mathutils.bvhtree import BVHTree

out=Path(sys.argv[-1])
src=bpy.context.scene
assert re.fullmatch(r'SJ413Q R4[45] \| Complete vehicle',src.name),src.name
assert src.frame_current==31
layer=bpy.context.view_layer.name
source_name=src.name
# Mantener los orígenes y las colecciones compartidas al renovar las mallas principales.
anchor={n:src.objects[n].location.copy() for n in ('Seat base','Seat base.001','Backrest',
    'Backrest.001','Head restraint','Head restraint.001','Rear bench','Rear backrest')}
cabin,shared=src.objects['Seat base'].users_collection
old=[o for o in src.objects if seat_object(o)]
removed=[]
for o in old:
    if o.name.startswith(('Slide / foot','Seat / release grip')):continue
    assert not o.parent and not o.children and not o.animation_data
    removed.append(o.name)
    bpy.data.objects.remove(o,do_unlink=True)
print('Sustituidas',len(removed),flush=True)
created=[]
def material(name,rgb,rough,metal=0,grain=0):
    m=bpy.data.materials.new('SJ · '+name)
    m.use_nodes=True
    m.diffuse_color=(*rgb,1)
    m.metallic=metal
    m.roughness=rough
    tree=m.node_tree
    bs=tree.nodes.get('Principled BSDF')
    for k,v in [('Base Color',m.diffuse_color),('Roughness',rough),('Metallic',metal)]:
        bs.inputs[k].default_value=v
    if grain:
        # Coordenadas del objeto en metros, sin bitmaps externos.
        def node(k,x,y):
            n=tree.nodes.new('ShaderNode'+k)
            n.location=x,y
            return n
        uv=node('TexCoord',-970,20)
        n=node('TexNoise',-750,20)
        n.inputs['Scale'].default_value=grain
        n.inputs['Detail'].default_value=2.4
        n.inputs['Roughness'].default_value=.61
        bump=node('Bump',-405,-100)
        bump.inputs['Strength'].default_value=.5
        bump.inputs['Distance'].default_value=.00026
        tree.links.new(uv.outputs['Object'],n.inputs['Vector'])
        tree.links.new(n.outputs['Fac'],bump.inputs['Height'])
        tree.links.new(bump.outputs['Normal'],bs.inputs['Normal'])
    return m
vinyl=material('Vinilo negro · grano fino',(.021,.0195,.019),.405,grain=835)
edge=material('Vivo grafito',(.014,.013,.012),.36)
red=material('Vivo rojo carmín',(.492,.008,.014),.315)
satin=material('Polipropileno',(.022,.024,.027),.49,grain=1460)
steel=material('Guías bruñidas',(.36,.39,.43),.245,.91)
paint=material('Chapa pavonada',(.048,.052,.056),.32,.64)
zinc=material('Zinc amarillo',(.46,.315,.136),.35,.77)
shadow=material('Junta',(.006,.005,.005),.66)
def register(name,data,at):
    ob=bpy.data.objects.new(name,data)
    assert ob.name==name,name
    cabin.objects.link(ob)
    shared.objects.link(ob)
    ob.location=at
    ob['sj_seat']=side
    created.append(name)
    return ob

def mesh(name,verts,faces,mat,smooth=True,bevel=0):
    data=bpy.data.meshes.new(name)
    points=[Vector(v)*.001 for v in verts]
    origin=anchor.get(name) or sum(points,Vector())/len(points)
    data.from_pydata([p-origin for p in points],[],faces)
    data.materials.append(mat)
    assert not data.validate(),name
    bm=bmesh.new()
    bm.from_mesh(data)
    assert all(e.is_manifold for e in bm.edges),name
    bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
    if bm.calc_volume(signed=True)<0:bmesh.ops.reverse_faces(bm,faces=list(bm.faces))
    bm.to_mesh(data)
    bm.free()
    if smooth:data.polygons.foreach_set('use_smooth',[True]*len(data.polygons))
    ob=register(name,data,origin)
    if bevel:
        m=ob.modifiers.new('Radio','BEVEL')
        m.width=bevel*.001
        m.segments=3
        m.harden_normals=True
        ob.modifiers.new('Normales','WEIGHTED_NORMAL')
    return ob

def loft(name,rings,mat,**kwargs):
    n=len(rings[0])
    assert all(len(r)==n for r in rings)
    faces=[tuple(reversed(range(n)))]
    for j in range(len(rings)-1):
        for i in range(n):
            a=j*n+i
            b=j*n+(i+1)%n
            faces.append((a,b,b+n,a+n))
    faces.append(tuple(range(n*(len(rings)-1),n*len(rings))))
    return mesh(name,[p for row in rings for p in row],faces,mat,**kwargs)

def cord(name,pts,mat,r,loop=False):
    data=bpy.data.curves.new(name,'CURVE')
    data.dimensions='3D'
    data.bevel_depth=r*.001
    data.bevel_resolution=2
    data.use_fill_caps=True
    s=data.splines.new('POLY')
    s.points.add(len(pts)-1)
    center=sum(map(Vector,pts),Vector())/len(pts)
    for p,pt in zip(s.points,pts):p.co=(*((Vector(pt)-center)*.001),1)
    s.use_cyclic_u=loop
    data.materials.append(mat)
    return register(name,data,center*.001)

def prism(name,outline,y0,y1,mat,r=0):
    return loft(name,[[(x,y,z) for x,z in outline] for y in (y0,y1)],mat,smooth=False,bevel=r)

def turned(name,center,axis,profile,mat,n=32,bevel=0):
    t=Vector(axis).normalized()
    a=t.orthogonal().normalized()
    b=t.cross(a)
    return loft(name,[[Vector(center)+t*h+(a*cos(tau*i/n)+b*sin(tau*i/n))*r
           for i in range(n)] for h,r in profile],mat,bevel=bevel)

def smoothstep(x):
    x=min(1,max(0,x))
    return x*x*(3-2*x)
def gauss(x):return exp(-x*x)
def lin(a,b,n):return [a+(b-a)*i/n for i in range(n+1)]

def hermite(rows,x):
    # Interpolación cúbica monótona sin sobrepasar los extremos de cada sección.
    def slope(j,k):
        return (rows[j+1][k]-rows[j][k])/(rows[j+1][0]-rows[j][0])
    def deriv(j,k):
        if j==0:return slope(0,k)
        if j==len(rows)-1:return slope(j-1,k)
        a,b=slope(j-1,k),slope(j,k)
        return 0 if a*b<=0 else 2*a*b/(a+b)
    i=next(i for i in range(len(rows)-1) if x<=rows[i+1][0]+1e-6)
    d=rows[i+1][0]-rows[i][0]
    t=(x-rows[i][0])/d
    return [rows[i][k]*(1-smoothstep(t))+rows[i+1][k]*smoothstep(t)
        +d*t*(1-t)*((1-t)*deriv(i,k)-t*deriv(i+1,k)) for k in range(1,len(rows[0]))]
