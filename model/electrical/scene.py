"""SJ413Q · revisión eléctrica. Coordenadas X hacia atrás, Y a la derecha, Z arriba, mm."""
from pathlib import Path
from math import pi,tau,cos,sin
from mathutils import Vector,Matrix
from mathutils.bvhtree import BVHTree
import bpy,bmesh,json,sys
out=Path(sys.argv[-1])
src=bpy.context.scene
layer=bpy.context.view_layer.name
assert src.frame_current==31 and src.name=='SJ413Q R42 | Complete vehicle'
S=src.objects
revision='R43'
center=Vector((0,0,0))
bench=bpy.data.scenes.new('R43 / 14 · Red eléctrica')
bench.unit_settings.system='METRIC'
bank=bench.name
cols={g:list(S[n].users_collection) for g,n in [('engine','B+ starter feed'),('cabin','R26 / Driver / sealed relay')]}
def link(o):
    if o.name in bench.objects:return
    if o.parent:link(o.parent)
    bench.collection.objects.link(o)
bpy.context.window.scene=bench
bench.frame_set(31)
report=dict(physical={},connections={},routes={},tests={})
