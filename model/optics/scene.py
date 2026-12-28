"""SJ413Q · revisión óptica. Coordenadas X hacia atrás, Y a la derecha, Z arriba, mm."""
from pathlib import Path
from math import pi,tau,cos,sin
from mathutils import Vector,Matrix
from mathutils.bvhtree import BVHTree
import bpy,bmesh,json,sys
out=Path(sys.argv[-1])
src=bpy.context.scene
layer=bpy.context.view_layer.name
assert src.frame_current==31 and src.name=='SJ413Q R43 | Complete vehicle'
S=src.objects
revision='R44'
center=Vector((0,0,0))
bench=bpy.data.scenes.new('R44 / 15 · Ópticas')
bench.unit_settings.system='METRIC'
bank=bench.name
def link(o):
    if o.name in bench.objects:return
    if o.parent:link(o.parent)
    bench.collection.objects.link(o)
bpy.context.window.scene=bench
bench.frame_set(31)
