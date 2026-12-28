"""Comprueba la zona de apoyo con rayos desde ambos lados de la junta en F31."""
import bpy
import hashlib
import json
import sys
from pathlib import Path
from mathutils import Vector
from mathutils.bvhtree import BVHTree

src=bpy.context.scene
assert src.frame_current==31 and 'R37' in src.name
scene=bpy.data.scenes.new('Medición del apoyo')
objects=[src.objects[n] for n in ('Firewall upper','R37 / Parabrisas / Apoyo de goma','R27 / Frame / hollow sill')]
for obj in objects:scene.collection.objects.link(obj)
bpy.context.window.scene=scene
scene.frame_set(31)
graph=bpy.context.evaluated_depsgraph_get()

def tree(obj):
    ob=obj.evaluated_get(graph)
    mesh=ob.to_mesh()
    try:
        return BVHTree.FromPolygons([ob.matrix_world@v.co*1000 for v in mesh.vertices],
            [t.vertices[:] for t in mesh.loop_triangles],all_triangles=True)
    finally:ob.to_mesh_clear()

wall,seal,sill=map(tree,objects)
def z(b,h,d):
    p=b.ray_cast(Vector((x,y,h)),Vector((0,0,d)),8)[0]
    return round(p.z,5) if p else None

report={'sha256':hashlib.sha256(Path(bpy.data.filepath).read_bytes()).hexdigest(),
        'frame':31,'columns_mm':['x','y','mamparo','base','cara','marco'],'samples':[]}
for x in [474,479,484,489,494]:
    for y in [-636,*range(-620,621,20),636]:
        report['samples'].append([x,y,z(wall,738,-1),z(seal,736,1),z(seal,740,-1),z(sill,738,1)])
(Path(sys.argv[-1])/'apoyo.json').write_text(json.dumps(report,separators=(',',':')),encoding='utf8')
print('Secciones',len(report['samples']),len({tuple(r[2:]) for r in report['samples']}))
