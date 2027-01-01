"""Extrae el montaje estático de Confort D86 con los mismos ejes y unidades del visor."""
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
assert source.frame_current == 31 and 'Confort D86' in source.name
assert sha256(Path(bpy.data.filepath).read_bytes()).hexdigest() == '1f76917b3f9562a2948bcc34c73c0dbd3bd8fe7240dc64c8ec2ea6168bbc3d69'
# La D86 se diseñó con el bastidor y el escape de su propio editable.
# Sustituir los conjuntos completos evita dejar debajo el escape y los apoyos U87.
original = json.loads((here.parent / 'docs/ballestas/datos/sistemas.json').read_text())
stock = json.loads((here.parent / 'docs/visor-u87/sistemas.json').read_text())
swap = {'axles', 'steer', 'frame', 'drive', 'fuel'}
# Sustituir las ramas completas que pierden piezas del montaje de ballestas.
names = {n: group for n, group in original.items()
         if group in swap and n in source.objects}
assert list(names.values()).count('axles') == 478
assert list(names.values()).count('steer') == 156

# Soportes, largueros de los brazos y dirección. Las líneas de junta de S75
# son anotaciones del estudio, no piezas del conjunto instalado.
for col in bpy.data.collections:
    if col.name.startswith('U | 01'):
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
        name in ('Wheelhouse inner', 'Wheelhouse inner.002', 'Steering pass-through boot',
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
    # Las 435 mallas D86 ya están en coordenadas del vehículo en reposo.
    # Aplicar además la matriz animada del banco desplazaría los amortiguadores
    # y topes dos veces (el ojo trasero pasaría de X=1938 a X=3879 mm).
    rest = name.startswith('D86 | ')
    mesh = source.objects[name].data if rest else obj.to_mesh()
    matrix = transform if rest else transform @ np.array(obj.matrix_world, dtype=np.float32)
    for slot, data in triangles(mesh, matrix):
        material = mesh.materials[slot] if slot < len(mesh.materials) else None
        if material not in slots:
            slots[material] = len(materials)
            materials.append(pbr(material))
        key = group, slots[material]
        batches[key].extend(data)
        sources[key].append((name, len(data) // 12))
    GROUPS[group]['parts'] += 1
    if not rest:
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
    group['revision'] = 'D86'
    group['swap'] = key in swap
    group['replaced'] = sum(system == key and (group['swap'] or n in names)
                            for n, system in stock.items())
(out / 'scene.json').write_text(json.dumps(dict(groups=groups, materials=materials)), encoding='utf-8')
print([(g['id'], g['parts']) for g in groups])
