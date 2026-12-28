"""Portón inferior del SJ413Q. Coordenadas de montaje de Blender en mm en F31."""
import bpy,bmesh,json,sys
from pathlib import Path
from math import pi,tau,sin,cos
from mathutils import Matrix,Vector
from mathutils.bvhtree import BVHTree

out=Path(sys.argv[-1])
src=bpy.context.scene
layer=bpy.context.view_layer.name
assert src.name=='SJ413Q R41 | Complete vehicle' and src.frame_current==31
revision='R42'
S=src.objects
gate='R13 / Rear door'
glass='R16 / Rear lift glass'
skin='Tailgate / lower skin'
retired=['Tailgate / '+s for s in ('lower skin','embossed field','inner card','latch pull','latch cup','lock')]+['Spare bracket']
collections={g:list(S[n].users_collection) for g,n in [('gate',skin),('carrier','Spare bracket')]}
black=S[skin].data.materials[0]
center=Vector((2582,0,509))
bench=bpy.data.scenes.new('R42 / 13 · Portón inferior')
bench.unit_settings.system='METRIC'
bench.render.fps=24
bench.frame_start=80
bench.frame_end=148
bank=bench.name
def link(o):
    if o.name in bench.objects:return
    if o.parent:link(o.parent)
    bench.collection.objects.link(o)
checks=['Tailgate / glass frame','Rear wiper / base','R19 / Spare / Tyre carcass',
        'R20 / Spare / Six paired spokes and drop centre','Rear jamb','Rear jamb.001']
hinges=[o.name for o in S if o.name.startswith('R32 / Tail ')]
for n in checks+hinges+[gate,glass]:link(S[n])
bpy.context.window.scene=bench
bench.frame_set(31)
report=dict(retired=retired,geometry={},contacts={},motion=[],before={})
for n in retired:
    o=S[n]
    assert o.parent==S[gate] and not o.children and not o.animation_data,n
    report['before'][n]=len(o.data.vertices)
    bpy.data.objects.remove(o,do_unlink=True)
