"""Leer R34 en Blender sin guardar. Inventario de edición y trazas de movimiento."""
from collections import Counter
import json
from pathlib import Path
import sys

import bpy
import bmesh
import numpy as np

out = Path(sys.argv[-1])
out.mkdir(parents=True, exist_ok=True)
s = bpy.context.scene
assert 'Complete vehicle' in s.name
objects = list(s.objects)
layer = bpy.context.view_layer
start = s.frame_current
# Estas dos clases no mueven orígenes. No evaluamos sus biseles para medir
# trayectorias. La topología aquí es la de las mallas BASE, antes de modificadores.
for obj in objects:
    for mod in obj.modifiers:
        if mod.type in ('BEVEL', 'WEIGHTED_NORMAL'):
            mod.show_viewport = False
s.frame_set(31)


def save(name, data):
    (out / name).write_text(json.dumps(data, indent=1, ensure_ascii=False), encoding='utf8', newline='\n')


def inspect(mesh):
    bm = bmesh.new()
    bm.from_mesh(mesh)
    bm.normal_update()
    result = {
        'boundary': sum(e.is_boundary for e in bm.edges),
        'wire': sum(e.is_wire for e in bm.edges),
        'multi': sum(len(e.link_faces) > 2 for e in bm.edges),
        'winding': sum(e.is_manifold and not e.is_contiguous for e in bm.edges),
        'tiny': sum(f.calc_area() <= 1e-12 for f in bm.faces),
        'loose': sum(not v.link_edges for v in bm.verts),
        'edge_zero': sum(e.calc_length() < 1e-7 for e in bm.edges),
    }
    if not any(result.values()) and bm.faces:
        result['negative_volume'] = int(bm.calc_volume(signed=True) < -1e-12)
    bm.free()
    return {k: v for k, v in result.items() if v}


print('Topologia', flush=True)
pool, used, flagged, ids = {}, Counter(), [], {}
for o in objects:
    if o.type != 'MESH':
        continue
    if o.data not in pool:
        pool[o.data] = inspect(o.data)
    scope = 'visible' if o.visible_get() and not o.hide_render else 'other'
    used[scope] += 1
    if pool[o.data]:
        ids[o.data.name] = pool[o.data]
        flagged.append([o.name, o.data.name, scope, o.users_collection[0].name])
save('r34-topologia.json', dict(mesh_objects=used, unique_meshes=len(pool), findings=ids, objects=flagged))
print('Mallas', len(pool), len(flagged), flush=True)
tracks = [o for o in objects if o.type == 'EMPTY' or o.name.startswith((
    'R19 / ', 'Range sliding dog','Front sliding dog','4H / selector rail','Drop glass / pane',
    'R27 / Blade / contact lip','R24 / LH / Door • drawn outer panel','R30 / Hood / crowned shell'))]
frames = list(range(s.frame_start, s.frame_end + 1))
world = np.empty((len(frames), len(tracks), 4, 4), dtype='f')
local = np.empty((len(frames), len(tracks), 3), dtype='f')
panel = s.objects['R15 / Test inputs and indication']
keys = [k for k in panel.keys() if type(panel[k]) in (float, int, bool)]
inputs = []
for idx, frame in enumerate(frames):
    if frame % 100 == 1:
        print('Fotograma', frame, flush=True)
    s.frame_set(frame)
    world[idx] = [tuple(map(tuple, obj.matrix_world)) for obj in tracks]
    local[idx] = [tuple(obj.rotation_euler) for obj in tracks]
    inputs.append([panel[k] for k in keys])
np.savez_compressed(out / 'motion.npz', names=[o.name for o in tracks], world=world, local=local,
                    frames=frames, keys=keys, inputs=inputs)
s.frame_set(31)
controls = [obj for obj in objects if obj.type == 'EMPTY']
drivers = []
for blocks in (s.objects,bpy.data.shape_keys,bpy.data.materials,bpy.data.curves,bpy.data.meshes):
    for data in blocks:
        if data.animation_data:
            for f in data.animation_data.drivers:
                drivers.append([data.name,f.data_path, f.is_valid, f.driver.is_valid])
save('r34-escena.json', dict(
    blender=bpy.app.version_string, source_version=list(bpy.data.version), scene=s.name, view_layer=layer.name,
    layers=len(s.view_layers), start=s.frame_start, end=s.frame_end, initial=start, fps=s.render.fps/s.render.fps_base,
    camera=s.camera.name if s.camera else None, unit=s.unit_settings.scale_length,
    objects=Counter(o.type for o in objects), visible=Counter(o.type for o in objects if o.visible_get() and not o.hide_render),
    animated=Counter(o.type for o in objects if o.animation_data), constraints=Counter(c.type for o in objects for c in o.constraints),
    modifiers=Counter(m.type for o in objects for m in o.modifiers), shape_keys=len(bpy.data.shape_keys),
    rigid_bodies=sum(bool(o.rigid_body) for o in objects), rigid_world=bool(s.rigidbody_world),
    physical_constraints=sum(bool(o.rigid_body_constraint) for o in objects),
    drivers=len(drivers), invalid=[d for d in drivers if not (d[2] and d[3])],
    images=Counter('packed' if i.packed_file else i.source for i in bpy.data.images),
    missing_local_images=[i.name for i in bpy.data.images if i.source=='FILE' and not i.packed_file and not Path(bpy.path.abspath(i.filepath)).is_file()],
    external_libraries=len(bpy.data.libraries), markers=[(m.frame,m.name) for m in s.timeline_markers],
    channels=keys, modes={obj.name:obj.rotation_mode for obj in controls},
    actions={obj.name:obj.animation_data.action.name for obj in controls if obj.animation_data and obj.animation_data.action}))
