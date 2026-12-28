"""Encabezar con la selección de check.py, después añadir audit.py."""
import bpy,sys,json
from pathlib import Path
from mathutils.bvhtree import BVHTree
out=Path(sys.argv[-1])
src=bpy.context.scene
assert src.frame_current==31
assert bpy.app.version[:2]==(5,3)
assert not bpy.data.libraries and not bpy.data.movieclips
assert not [i for i in bpy.data.images if i.packed_file or i.source=='FILE']
created=[o.name for o in src.objects if 'sj_seat' in o]
assert len(created)==164,len(created)
st=bpy.data.scenes['R46 / 17 · Asientos']
assert st.camera.data.name.startswith('montaje')
assert all(n in st.objects and not st.objects[n].hide_render for n in created)
assert all(m.node_tree.nodes.get('Principled BSDF') for m in bpy.data.materials
    if m.name.startswith('SJ · '))
def counts():
    return dict(scene=src.name,frame=src.frame_current,blender=bpy.app.version_string,
        camera=st.camera.name,objects=len(created),scenes=len(bpy.data.scenes),
        meshes=sum(st.objects[n].type=='MESH' for n in created),
        curves=sum(st.objects[n].type=='CURVE' for n in created))
(out/'control.json').write_text(json.dumps(counts(),ensure_ascii=False,indent=2)+'\n',encoding='utf8',newline='\n')
print(counts(),flush=True)
