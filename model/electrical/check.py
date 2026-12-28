"""Prepara un control de interferencias desde las mallas F31 sin reducir."""
import json, sys
from pathlib import Path
import numpy as np
root=Path(sys.argv[1])
raw=root/'raw'
v=np.memmap(raw/'triangles.bin',mode='r',dtype='<i2').reshape(-1,6)
bounds={}
for g in json.loads((raw/'scene.json').read_text())['groups']:
    for b in g['batches']:
        start=b['start']
        for name,n in b['sources']:
            w=v[start:start+n][:,[0,2,1]]*[.1,-.1,.1]
            start+=n
            if len(w):
                bounds[name]=[w.min(0).tolist(),w.max(0).tolist()]
manifest=sys.argv[3] if len(sys.argv)>3 else 'electricidad.json'
fresh=[item['object'] for item in json.loads((root/manifest).read_text())['physical'].values()]
def near(a,b):
    return all(a[0][i]<=b[1][i]+.3 and b[0][i]<=a[1][i]+.3 for i in range(3))
pairs={n:[k for k,b in bounds.items() if k!=n and near(bounds[n],b)] for n in fresh}
Path(sys.argv[2]).write_text('pairs='+repr(pairs)+'''
import bpy,json,sys
from pathlib import Path
from mathutils.bvhtree import BVHTree
src=bpy.context.scene
assert src.frame_current==31
bench=bpy.data.scenes.new("Prueba de montaje")
def link(o):
    if o.name in bench.objects:return
    if o.parent:link(o.parent)
    bench.collection.objects.link(o)
names=set(pairs).union(*(set(v) for v in pairs.values()))
for n in names:link(src.objects[n])
bpy.context.window.scene=bench
bench.frame_set(31)
dg=bpy.context.evaluated_depsgraph_get()
def tree(o):
    e=o.evaluated_get(dg)
    m=e.to_mesh()
    try:
        m.calc_loop_triangles()
        return BVHTree.FromPolygons([e.matrix_world@v.co for v in m.vertices],[t.vertices[:] for t in m.loop_triangles],all_triangles=True)
    finally:e.to_mesh_clear()
trees={n:tree(bench.objects[n]) for n in names}
hits={n:sorted(k for k in v if trees[n].overlap(trees[k])) for n,v in pairs.items()}
report=dict(frame=31,neighbors=len(names)-len(pairs),contacts=hits)
(Path(sys.argv[-1])/'contactos.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+chr(10),encoding='utf8',newline=chr(10))
''')
