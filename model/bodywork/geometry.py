"""Carrocería R41. Cotas en mm, ejes del vehículo armado."""
import bpy,bmesh,sys,json
from math import tau,cos,sin,pi
from mathutils import Vector,Matrix
from mathutils.bvhtree import BVHTree
from pathlib import Path
out=Path(sys.argv[-1])
src=bpy.context.scene
layer=bpy.context.view_layer.name
assert src.frame_current==31 and src.name=='SJ413Q R40 | Complete vehicle'
S=src.objects
lip='Flared wheel lip'
wing='Front wing'
old=('R16 / Flare through fastener','R16 / Cup washer','R16 / Exposed stainless cap','R16 / Hex drive',
     'Marker bezel','Wing marker','Wing / marker screw','R17 / Repeater drive',
     *('R17 / Wing marker '+n for n in ('skirt','bead','mirror','return','prism')))
retired=[o.name for o in S if o.name.split('.')[0] in old]
collections=list(S[lip].users_collection)
bench=bpy.data.scenes.new('R41 / 12 · Guardabarros')
bench.unit_settings.system='METRIC'
bench.render.fps=24
bench.frame_start=1
bench.frame_end=161
def key(n,i):return n+('.%03d'%i if i else '')
inherited=[wing,lip,'R16 / Flare rubber backing','Fender bead','Arch / folded edge','Arch / weld flange','Front wing return','Wing / upper seam','Wing / front end cap']
panels=[key(wing,i) for i in range(2)]+[key(lip,i) for i in range(4)]
supports=[key(base,i) for base in ('Arch / weld flange','R16 / Flare rubber backing','Fender bead') for i in range(4)]
for n in set(inherited+panels+supports+retired):bench.collection.objects.link(S[n])
bpy.context.window.scene=bench
bench.frame_set(31)
center=Vector((0,-700,420))
axes=[]
for i in range(28):
    a,p=[S[key(n,i)].matrix_world.translation*1000 for n in (old[0],old[3])]
    axes.append((p,(p-a).normalized()))
for name in retired:
    ob=S[name]
    assert not ob.parent and not ob.children and not ob.animation_data,name
    bpy.data.objects.remove(ob,do_unlink=True)
report=dict(retired=len(retired),geometry={},axes=[],drilled={},hits={})
print('Retirados',len(retired),'Colecciones',[c.name for c in collections],flush=True)
revision='R41'
