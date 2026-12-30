"""Extrae el montaje estático de Confort D84 con los mismos ejes y unidades del visor."""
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
assert source.frame_current == 31 and 'Confort D84' in source.name
assert sha256(Path(bpy.data.filepath).read_bytes()).hexdigest() == '669e1e7bf33a00df6f3afe38c5ea851b87dfffc5414b4fd388ab5e952f131bd5'
stock = json.loads((here.parent / 'docs/ballestas/datos/sistemas.json').read_text())
# Sustituir las ramas completas que pierden piezas del montaje de ballestas.
names = {n: group for n, group in stock.items()
         if group in ('axles', 'steer') and n in source.objects}
assert list(names.values()).count('axles') == 478
assert list(names.values()).count('steer') == 156

# Soportes, largueros de los brazos y dirección. Las líneas de junta de S75
# son anotaciones del estudio, no piezas del conjunto instalado.
for col in bpy.data.collections:
    if col.name.startswith(('U | 01', 'U | 02', 'DI · ', 'DD · ', 'TI · ', 'TD · ')):
        system = 'axles'
    elif col.name.startswith(('04.2 ', 'R75 · ')):
        system = 'cabin' if col.name.startswith('R75 · 06') else 'steer'
    elif col.name.startswith(('14.2 ', '14.3 ')):
        system = 'drive'
    elif col.name.startswith(('09.1 ', '09.2 ')):
        system = 'brakes'
    else:
        continue
    for obj in col.objects:
        if obj.type not in ('MESH', 'CURVE') or obj.hide_render or obj.name not in source.objects:
            continue
        if system == 'brakes' and not obj.name.startswith('U · D78 line '):
            continue
        names[obj.name] = system

# Variantes locales en el resto del vehículo. La suspensión incluye el paso
# de las torretas, los alojamientos traseros y los terminales de los latiguillos.
for name, group in stock.items():
    if (group == 'cabin' and name.startswith(('R26 / Column / ', 'R26 / Wheel / ')) or
        group == 'brakes' and name.startswith(('Front flex', 'Rear flex', 'Crimp groove', 'Crimp sleeve')) or
        name in ('Rear exhaust', 'Hanger rod.003', 'Return line', 'Fuel hard line',
                 'Pipe retainer.004', 'Pipe retainer foot.004', 'Washer.509', 'Hex fastener.509',
                 'Wheelhouse inner', 'Wheelhouse inner.002', 'Steering pass-through boot',
                 'Cargo rib', 'Cargo rib.001', 'Cargo rib.006', 'Cargo rib.007',
                 'Luggage deck', 'Under seat riser')):
        names[name] = group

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

for name in sorted(names):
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
# El GLB base simplifica algunas piezas pequeñas hasta perder su etiqueta.
# Calcular el inventario nominal en Blender, antes de la simplificación.
for group in groups:
    key = group['id']
    group['revision'] = 'D84'
    group['swap'] = key in ('axles', 'steer')
    group['replaced'] = sum(system == key and (group['swap'] or n in names)
                            for n, system in stock.items())
(out / 'scene.json').write_text(json.dumps(dict(groups=groups, materials=materials)), encoding='utf-8')
print([(g['id'], g['parts']) for g in groups])
