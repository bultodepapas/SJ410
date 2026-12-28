"""Comparar herrajes en reposo y durante la apertura. Uso con blender-windows.sh."""
from math import degrees, hypot
import sys
import json
from pathlib import Path
import bpy
import bmesh
from mathutils.bvhtree import BVHTree

source=bpy.context.scene
sample=bpy.data.scenes.new('Bisagras · control de recorrido')


def link(obj):
    if obj.name in sample.objects:
        return
    if obj.parent:
        link(obj.parent)
    sample.collection.objects.link(obj)


def support(name):
    return name.startswith(('A post lower','Front wing','Scuttle side','Pillar / front shut',
                            'Wing / upper seam','Door / folded jamb','Door / edge reinforcement',
                            'R24 / LH / Door • drawn','R24 / RH / Door • drawn'))


for o in source.objects:
    if o.type=='MESH' and (o.name.startswith(('R32 / LH upper','R32 / LH lower',
                                               'R32 / RH upper','R32 / RH lower')) or support(o.name)):
        link(o)
bpy.context.window.scene=sample
sample.frame_set(31)
graph=bpy.context.evaluated_depsgraph_get()


def geometry(o):
    current=o.evaluated_get(graph)
    mesh=current.to_mesh()
    try:
        points=[current.matrix_world@p.co for p in mesh.vertices]
        mesh.calc_loop_triangles()
        tree=BVHTree.FromPolygons(points,[tuple(t.vertices) for t in mesh.loop_triangles],
                                  all_triangles=True)
    finally:
        current.to_mesh_clear()
    return tree,points


def closed(mesh):
    bm=bmesh.new()
    bm.from_mesh(mesh)
    valid=all(e.is_contiguous and e.is_manifold for e in bm.edges) and bm.calc_volume(signed=True)>0
    bm.free()
    return valid


def coords(o,s,data):
    origin=o.matrix_world.translation
    return [(hypot(p.x-origin.x,p.z-origin.z)*1000,p.y*s*1000) for p in data[o][1]]


def measure(o,washer,leaf,s,data):
    screw=coords(o,s,data)
    rim=coords(washer,s,data)
    top=max(h for _,h in rim)
    base=min(h for _,h in rim)
    shoulder=min(h for r,h in screw if r>5)
    neck=max(r for r,h in screw if h<shoulder-.5)
    seat=max(p.y*s*1000 for p in data[leaf][1])
    return dict(shank_mm=shoulder-min(h for _,h in screw),diameter_mm=2*neck,
                head_diameter_mm=2*max(r for r,_ in screw),
                crown_mm=max(h for _,h in screw)-shoulder,washer_outer_mm=2*max(r for r,_ in rim),
                washer_inner_mm=2*min(r for r,_ in rim),washer_thickness_mm=top-base,
                bearing_gap_mm=shoulder-top,leaf_gap_mm=base-seat)


mesh_objects=[o for o in sample.objects if o.type=='MESH']
data={o:geometry(o) for o in mesh_objects}
hardware={}
measures=[]
allow=set()
for side,s in [('LH',-1),('RH',1)]:
    for loc in ('upper','lower'):
        root=f'R32 / {side} {loc} / '
        for i in range(4):
            suffix=f'.{i:03d}' if i else ''
            screw,washer,floor=[sample.objects[root+name+suffix]
                                for name in ('Socket button','Bearing washer','Socket floor')]
            leaf=sample.objects[root+('Post leaf' if i<2 else 'Door leaf')]
            for o in (screw,washer,floor):
                assert o.parent==leaf.parent,o.name
                hardware[o]=o.matrix_world.copy()
            # Contactos de apoyo previstos. Sus desfases se miden aparte.
            allow.add(frozenset((screw,washer)))
            allow.add(frozenset((washer,leaf)))
            measures.append(measure(screw,washer,leaf,s,data))

frames=[31,*range(75,146),148]
crossings={}
angles={}
worst=0
rest={o:o.matrix_world.copy() for o in mesh_objects if o in hardware}
parents={o.parent:o.parent.matrix_world.inverted() for o in hardware if o.parent}
for f in frames:
    sample.frame_set(f)
    if f in (31,99,110,119,130,145,148):
        angles[f]=[round(degrees(p.matrix_world.to_euler().z),5) for p in parents]
    check={}
    for obj in hardware:
        expected=rest[obj]
        if obj.parent:
            expected=obj.parent.matrix_world @ parents[obj.parent] @ rest[obj]
        diff=(obj.matrix_world.translation-expected.translation).length*1000
        worst=max(worst,diff)
    for obj in hardware:
        for other in mesh_objects:
            if other==obj or frozenset((obj,other)) in allow:
                continue
            # Las distancias relativas de las piezas con igual padre son fijas.
            if f!=31 and obj.parent==other.parent:
                continue
            if other in hardware and other.name<obj.name:
                continue
            if f==31:
                left,right=data[obj][0],data[other][0]
            else:
                for item in (obj,other):
                    if item not in check:
                        check[item]=geometry(item)[0] if item.parent else data[item][0]
                left,right=check[obj],check[other]
            if left.overlap(right):
                crossings.setdefault(obj.name+' / '+other.name,[]).append(f)
results=dict(blender=bpy.app.version_string,frames=len(frames),screws=len(measures),
             invalid=[o.name for o in hardware if not closed(o.data)],
             components=len(mesh_objects),measurements={key:[round(fn(m[key] for m in measures),5)
             for fn in (min,max)] for key in measures[0]},angle_deg=angles,
             drift_mm=round(worst,6),overlaps=crossings,
             return_mm=round(max((o.matrix_world.translation-m.translation).length*1000
                                 for o,m in rest.items()),6))
print('Hinges',results,flush=True)
(Path(sys.argv[-1])/'hinges.json').write_text(json.dumps(results,ensure_ascii=False,indent=2)+'\n',
                                               encoding='utf8',newline='\n')
