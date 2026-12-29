"""Extrae el montaje estático de Unificada R75 con los mismos ejes y unidades del visor."""
from collections import defaultdict
from hashlib import sha256
import json
from pathlib import Path
import sys

import bpy
import numpy as np

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from export import GROUPS, pbr, triangles

out = Path(sys.argv[-1])
out.mkdir(exist_ok=True, parents=True)
source = bpy.context.scene
assert source.frame_current == 31
assert sha256(Path(bpy.data.filepath).read_bytes()).hexdigest() == '8b1885c2a5b0e8aa41648a822e0adbf8df67450cf37ab3761900faa4544e23c5'
stock = json.loads((here.parent / 'docs/ballestas/datos/sistemas.json').read_text())
# Sustituir la rama completa de ejes evita restos de ballestas en caras sin traza.
axles = {name for name, group in stock.items() if group == 'axles'}
names = {name: 'axles' for name in axles if name in source.objects}
assert len(axles) - len(names) == 675 and len(names) == 478
conversion = bpy.data.collections['UNIFICADA | Conversión']
for obj in conversion.all_objects:
    if obj.type == 'MESH' and not obj.hide_render:
        names[obj.name] = 'axles'
assert len(names) == 478 + 435
# Mismas modificaciones de paso de torretas y tubos que unificada75/carro.py.
for name in ('Rear exhaust', 'Return line', 'Fuel hard line', 'Pipe retainer.004',
             'Pipe retainer foot.004', 'Washer.509', 'Hex fastener.509',
             'Wheelhouse inner', 'Wheelhouse inner.002'):
    names[name] = stock[name]

# Evaluar solamente la geometría que va a viajar y sus dependencias.
stage = bpy.data.scenes.new('Visor · Espirales')
def link(obj):
    if not obj or obj.name in stage.objects:
        return
    stage.collection.objects.link(obj)
    link(obj.parent)
    for mod in obj.modifiers:
        if mod.type == 'BOOLEAN':
            link(mod.object)
        elif mod.type == 'BEVEL':
            mod.segments = 1
            if len(obj.data.polygons) > 300 or mod.width < .0012:
                mod.show_viewport = False
        elif mod.type == 'WEIGHTED_NORMAL':
            mod.show_viewport = False
    if obj.type == 'CURVE':
        obj.data.resolution_u = min(obj.data.resolution_u, 4)
        obj.data.bevel_resolution = min(obj.data.bevel_resolution, 1)

for name in names:
    link(source.objects[name])
bpy.context.window.scene = stage
stage.frame_set(31)
graph = bpy.context.evaluated_depsgraph_get()
batches, sources = defaultdict(bytearray), defaultdict(list)
materials, slots = [], {}
transform = np.array([[1,0,0,0],[0,0,1,0],[0,-1,0,0],[0,0,0,1]], dtype=np.float32)
for name, group in sorted(names.items()):
    obj = stage.objects[name].evaluated_get(graph)
    mesh = obj.to_mesh()
    for slot, data in triangles(mesh, transform @ np.array(obj.matrix_world, dtype=np.float32)):
        material = mesh.materials[slot] if slot < len(mesh.materials) else None
        if material not in slots:
            slots[material] = len(materials)
            materials.append(pbr(material))
        key = group, slots[material]
        batches[key].extend(data)
        sources[key].append((name, len(data) // 12))
    GROUPS[group]['parts'] += 1
    obj.to_mesh_clear()

with (out / 'triangles.bin').open('wb') as stream:
    for key, data in batches.items():
        group, mat = key
        GROUPS[group]['batches'].append(dict(material=mat, start=stream.tell()//12,
                                              count=len(data)//12, sources=sources[key]))
        stream.write(data)
groups = [g for g in GROUPS.values() if g['parts']]
(out / 'scene.json').write_text(json.dumps(dict(groups=groups, materials=materials)), encoding='utf-8')
print([(g['id'], g['parts']) for g in groups])
