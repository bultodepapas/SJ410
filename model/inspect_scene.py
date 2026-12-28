"""Write diagnostic data only, without saving changes to the source."""
import bpy
import sys
import json
from pathlib import Path
from collections import Counter

out = Path(sys.argv[-1])
scene = bpy.context.scene
scene.render.use_simplify = True
scene.render.simplify_subdivision = 1
for obj in scene.objects:
    for modifier in obj.modifiers:
        if modifier.type == "BEVEL":
            modifier.segments = min(modifier.segments, 2)
scene.frame_set(31)

def numbers(vec):
    return [round(v, 5) for v in vec]

def details(o):
    return dict(name=o.name, type=o.type, parent=o.parent.name if o.parent else None,
                col=[c.name for c in o.users_collection], visible=o.visible_get(), hidden=o.hide_render,
                pos=numbers(o.matrix_world.translation), size=numbers(o.dimensions),
                materials=[s.name for s in o.material_slots],
                modifiers=[m.type for m in o.modifiers], animation=bool(o.animation_data),
                faces=len(o.data.polygons) if o.type=='MESH' else 0)
data = dict(version=bpy.app.version_string, original=list(bpy.data.version), units=scene.unit_settings.scale_length,
            scenes=[s.name for s in bpy.data.scenes], frames=[scene.frame_start,scene.frame_end],
            objects=[details(o) for o in scene.objects],
            collections=[(c.name,len(c.all_objects),c.hide_render,c.hide_viewport) for c in bpy.data.collections],
            materials=[(m.name,numbers(m.diffuse_color), round(m.metallic,2), round(m.roughness,2), m.users,dict(Counter(n.type for n in m.node_tree.nodes)) if m.node_tree else {}) for m in bpy.data.materials],
            texts=[t.name for t in bpy.data.texts])
(out/'inspection.json').write_text(json.dumps(data,ensure_ascii=False), encoding='utf-8')
(out/'guides.txt').write_text('\n'.join(t.name+'\n'+t.as_string()[:8000] for t in bpy.data.texts if not t.name.endswith('.py')), encoding='utf-8')
