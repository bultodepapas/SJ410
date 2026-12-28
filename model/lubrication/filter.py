"""R38. Filtro compatible W 610/1. Longitudes locales en mm desde la cara del bloque."""
import bpy, bmesh, sys, json
from pathlib import Path
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree
from math import pi, tau, cos, sin

out=Path(sys.argv[-1])
src=bpy.context.scene
assert src.name=='SJ413Q R37 | Complete vehicle' and src.frame_current==31
layer=bpy.context.view_layer.name
S=src.objects
body='Oil filter'
mount='Oil filter boss'
rim='Band clip.005'
prefix='R38 / Aceite / '
plate=prefix+'Placa perforada'
insert=prefix+'Casquillo UNF'
nipple=prefix+'Racor hueco'
seal=prefix+'Junta'
names=[mount,nipple,body,rim,seal,plate,insert]
bench=bpy.data.scenes.new('R38 / 09 · Filtro de aceite')
bench.unit_settings.system='METRIC'
bench.render.fps=24
bench.frame_start=1
bench.frame_end=265
for n in [body,mount,rim,'Dipstick tube']:bench.collection.objects.link(S[n])
bpy.context.window.scene=bench
bench.frame_set(1)
O=bench.objects
center=Vector((.082,-.123,.299))
origin=Matrix.Translation(center)@Matrix.Rotation(pi/2,4,'X')
pitch=25.4/16
N=84
report={'pitch_mm':pitch,'catalogue':'W 610/1','frame':31}
def extents(obj):
    graph=bpy.context.evaluated_depsgraph_get()
    e=obj.evaluated_get(graph)
    m=e.to_mesh()
    a=[origin.inverted()@e.matrix_world@p.co*1000 for p in m.vertices]
    e.to_mesh_clear()
    r=[(p.x**2+p.y**2)**.5 for p in a]
    return [round(x,4) for x in (min(p.z for p in a),max(p.z for p in a),2*min(r),2*max(r))]
report['previous']={n:extents(O[n]) for n in [body,mount,rim]}
assert abs(report['previous'][mount][1])<.001
def material(name,color,metal,rough):
    m=bpy.data.materials.new('R38 / '+name)
    m.diffuse_color=(*color,1)
    m.metallic=metal
    m.roughness=rough
    m.use_nodes=True
    b=m.node_tree.nodes.get('Principled BSDF')
    b.inputs['Base Color'].default_value=m.diffuse_color
    b.inputs['Roughness'].default_value=rough
    b.inputs['Metallic'].default_value=metal
    return m
paint=material('Esmalte',(.022,.028,.029),.43,.29)
steel=material('Acero',(.51,.55,.59),.86,.26)
rubber=material('Caucho',(.011,.013,.013),0,.57)
cast=O[mount].data.materials[0]

def lathe(name,profile,mat):
    # Un anillo es (altura, radio) o (altura, radio, profundidad de las caras de agarre).
    points,faces,rings=[],[],[]
    for z,r,*depth in profile:
        ring=[]
        for i in range(N if r else 1):
            a=tau*i/N
            radius=r(z,a) if callable(r) else r
            if depth:radius-=depth[0]*max(0,cos(14*a))**.65
            ring.append(len(points))
            points.append((radius*cos(a)*.001,radius*sin(a)*.001,z*.001))
        rings.append(ring)
    for A,B in zip(rings,rings[1:]+rings[:1]):
        if len(A)==len(B)==1:continue
        for i in range(N):
            j=(i+1)%N
            f=(A[i%len(A)],A[j%len(A)],B[j%len(B)],B[i%len(B)])
            faces.append(tuple(dict.fromkeys(f)))
    m=bpy.data.meshes.new('R38 / '+name)
    m.from_pydata(points,[],faces)
    m.materials.append(mat)
    m.update()
    if name in O:
        o=O[name]
        o.modifiers.clear()
        o.data=m
    else:
        o=bpy.data.objects.new(name,m)
        for c in O[body].users_collection:c.objects.link(o)
    o.matrix_world=origin
    o['Referencia']='W 610/1 · reconstrucción de catálogo'
    return o

lathe(mount,[(-36,36),(-35,37),(-1,37),(0,36),(0,6),(-36,6)],cast)
lathe(body,[(4.3,32.5),(5.1,33),(72,33),(74,33,.6),(77,33,1.05),
            (85,33,1.05),(87,32.7,.8),(88.7,31.85,.4),(89.6,30.35),
            (90,28),(90,0),(89.35,0),(89.35,28),(88.7,30.2),(87,31),
            (84,31.2),(75,31.2),(71,32.36),(5.25,32.36),(4.3,31.9)],paint)
lathe(rim,[(1.3,32.3),(1.5,32.75),(2,33),(3.9,33),(4.3,32.5),(4.3,31.64),
           (3.85,31.55),(1.8,31.55),(1.3,31.85)],steel)
lathe(seal,[(0,30.6),(.35,31),(1.5,31),(1.8,30.7),(1.8,27.3),(1.5,27),
            (.35,27),(0,27.4)],rubber)
disc=lathe(plate,[(1.8,31.55),(3.8,31.55),(4.28,31.3),(4.28,24.5),
                  (6,22),(6,12),(3.8,12),(3.8,22),(1.8,24.5)],steel)
# Ocho entradas en la placa, separadas de la zona de cierre de la junta.
bm=bmesh.new()
for k in range(8):
    a=tau*k/8
    bmesh.ops.create_cone(bm,cap_ends=True,cap_tris=False,segments=24,
        radius1=.00315,radius2=.00315,depth=.012,
        matrix=Matrix.Translation((.0176*cos(a),.0176*sin(a),.005)))
tool=bpy.data.meshes.new('Útil')
bm.to_mesh(tool)
bm.free()
op=bpy.data.objects.new('Útil',tool)
bench.collection.objects.link(op)
op.matrix_world=origin
mod=disc.modifiers.new('Entradas','BOOLEAN')
mod.operation='DIFFERENCE'
mod.object=op
mod.solver='EXACT'
graph=bpy.context.evaluated_depsgraph_get()
graph.update()
mesh=bpy.data.meshes.new_from_object(disc.evaluated_get(graph))
disc.modifiers.clear()
disc.data=mesh
bpy.data.objects.remove(op,do_unlink=True)
bpy.data.meshes.remove(tool)

# Dos perfiles conjugados de paso 1,5875 mm. Holgura radial de representación.
def thread(z,a):
    phase=abs((z/pitch-a/tau+.5)%1-.5)
    return 9.525-.78*min(1,max(0,(phase-.085)/.30))
def helix(z0,z1,clearance):
    count=round((z1-z0)*16/pitch)
    return [(z0+(z1-z0)*i/count,lambda z,a:thread(z,a)+clearance) for i in range(count+1)]
lathe(nipple,[(0,8.55),*helix(.25,12.45,0),(12.7,8.55),(12.7,6.3),(12.4,6),(0,6)],steel)
lathe(insert,[(3.8,12),(12.7,12),(13,11.69),(13,10),
             *reversed(helix(4.1,12.8,.18)),(3.8,10)],steel)
bench.frame_set(1)
def check(scene):
    stats={}
    for n in names:
        o=scene.objects[n]
        bm=bmesh.new()
        bm.from_mesh(o.data)
        stats[n]=dict(profile_mm=extents(o),bad=sum(not e.is_manifold or not e.is_contiguous for e in bm.edges),
                      volume_mm3=round(bm.calc_volume(signed=True)*1e9,4))
        bm.free()
    return stats
report['geometry']=check(bench)
print('Perfil',report['geometry'],flush=True)
def bvh(o):
    e=o.evaluated_get(bpy.context.evaluated_depsgraph_get())
    mesh=e.to_mesh()
    v=[e.matrix_world@p.co for p in mesh.vertices]
    t=BVHTree.FromPolygons(v,[p.vertices[:] for p in mesh.loop_triangles],all_triangles=True)
    e.to_mesh_clear()
    return t
# Desviar el tramo que invadía el soporte sin mover sus extremos ni la empuñadura.
tube=O['Dipstick tube']
report['tube_before']={n:len(bvh(O[n]).overlap(bvh(tube))) for n in (body,mount)}
tube.data=tube.data.copy()
for spline in tube.data.splines:
    assert spline.type=='POLY'
    for p in spline.points:
        z=(tube.matrix_world@p.co.xyz).z*1000
        if 255.01<z<359:
            u=min(1,(z-255)/32,(359-z)/72)
            p.co.x+=.0055*u*u*(3-2*u)
bench.frame_set(1)
trees={n:bvh(O[n]) for n in names+['Dipstick tube']}
for a in names:
    for b in trees:
        if b==a:break
        count=len(trees[a].overlap(trees[b]))
        if count:print('Cruce',a,b,count,flush=True)
report['dipstick']={n:len(trees[n].overlap(trees['Dipstick tube'])) for n in names}
(out/'filter.json').write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf8',newline='\n')
