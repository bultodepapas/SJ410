import bmesh
from math import sin,cos,pi,radians,atan2,sqrt
from mathutils import Matrix,Vector
from mathutils.bvhtree import BVHTree
from itertools import combinations
out=Path(sys.argv[sys.argv.index('--')+1])
src=bpy.context.scene
assert src.name in ('SJ413Q R45 | Complete vehicle','SJ413Q R46 | Complete vehicle') and src.frame_current==31
layer=bpy.context.view_layer.name
S=src.objects
work=bpy.data.scenes.new('R47 · Taller')
bpy.context.window.scene=work
preview=src.name.startswith('SJ413Q R45')
report=dict(parts={},removed=[],physical={},machined=[],tests={})
