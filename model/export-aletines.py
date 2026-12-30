"""Extrae las extensiones y las dos chapas del banco de aletines de Blender 5.3."""
from collections import defaultdict
from hashlib import sha256
import json
from pathlib import Path
import sys

import bpy
import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parent))
from export import GROUPS, pbr, triangles

out = Path(sys.argv[-1])
out.mkdir(exist_ok=True, parents=True)
assert sha256(Path(bpy.data.filepath).read_bytes()).hexdigest() == 'fe1f1f7d0b36cf54cd102b00854f793cda1490b47c0bf6264b5fdc5f5b453156'
scene = bpy.context.scene
panels = [o for o in scene.objects if o.get('grupo') == 'chapa']
kit = [o for o in scene.objects if o.get('grupo') not in (None, 'entorno', 'chapa')]
assert len(panels) == 4 and len(kit) == 104
assert all(sum(o['esquina'] == side for o in kit) == 26 for side in ('DI', 'DD', 'TI', 'TD'))

transform = np.array([[1,0,0,0],[0,0,1,0],[0,-1,0,0],[0,0,0,1]], dtype=np.float32)
batches, sources = defaultdict(bytearray), defaultdict(list)
materials, slots = [], {}
body = GROUPS['body']

def collect(frame, subset, objects):
    scene.frame_set(frame)
    graph = bpy.context.evaluated_depsgraph_get()
    for original in sorted(objects, key=lambda o: o['origen']):
        obj = original.evaluated_get(graph)
        assert not obj.hide_render
        if original in panels:
            assert obj.modifiers[0].show_viewport == (frame == 80)
        mesh = obj.to_mesh()
        name = original['origen'] + (' · sin perforar' if frame == 101 else '')
        for slot, data in triangles(mesh, transform @ np.array(obj.matrix_world, dtype=np.float32)):
            mat = mesh.materials[slot]
            if mat not in slots:
                slots[mat] = len(materials)
                materials.append(pbr(mat))
            key = subset, slots[mat]
            batches[key].extend(data)
            sources[key].append((name, len(data) // 12))
        body['parts'] += 1
        obj.to_mesh_clear()

collect(1, '', kit)
collect(80, 'drilled', panels)
collect(101, 'plain', panels)
with (out / 'triangles.bin').open('wb') as stream:
    for (subset, mat), data in batches.items():
        body['batches'].append(dict(subset=subset, material=mat, start=stream.tell()//12,
                                    count=len(data)//12, sources=sources[subset, mat]))
        stream.write(data)
(out / 'scene.json').write_text(json.dumps(dict(groups=[body], materials=materials,
                                               targetTriangles=145000)), encoding='utf-8')
print(body['parts'], 'piezas', [m['name'] for m in materials])
