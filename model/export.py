"""Recoge la geometría evaluada de R34, por sistema y material, en ejes de glTF."""
from collections import defaultdict
from pathlib import Path
import sys
import json

import bpy
import numpy as np


# Desplazamientos ilustrativos (metros, Y hacia arriba). El morro mira a -X.
SYSTEMS = {
    'body': ('Carrocería', [0, .96, 0]),
    'roof': ('Techo y cristales', [0, 1.53, 0]),
    'rack': ('Parrilla de techo y luces', [0, 2.02, 0]),
    'hood': ('Capó', [-.6, 1.69, 0]),
    'front': ('Frente y defensas', [-1.15, .84, 0]),
    'left': ('Puerta izquierda', [0, 1, 1.15]),
    'right': ('Puerta derecha', [0, 1, -1.15]),
    'tail': ('Portón y repuesto', [1.05, 1, 0]),
    'cabin': ('Interior y tablero', [.3, .46, 0]),
    'frame': ('Chasis y protecciones', [0, 0, 0]),
    'engine': ('Motor y auxiliares', [-.78, .18, 0]),
    'drive': ('Transmisión', [.18, -.41, 0]),
    'steer': ('Dirección', [-.64, -.17, .37]),
    'axles': ('Ejes y suspensión', [0, -.75, 0]),
    'brakes': ('Frenos', [0, -.38, -.48]),
    'fuel': ('Combustible y escape', [.55, .12, -.7]),
    'fl': ('Rueda delantera izquierda', [-.36, -.71, 1.13]),
    'fr': ('Rueda delantera derecha', [-.36, -.71, -1.13]),
    'rl': ('Rueda trasera izquierda', [.36, -.71, 1.13]),
    'rr': ('Rueda trasera derecha', [.36, -.71, -1.13]),
}
GROUPS = {key: dict(id=key, label=label, offset=offset, parts=0, batches=[])
          for key, (label, offset) in SYSTEMS.items()}

def branch(obj, key):
    if key == 'brakes':
        if obj.name.startswith(('Front hard line', 'Far front brake feed', 'Master primary')):
            return 'brakes_service'
        if obj.name.startswith('Bowden housing'):
            return 'brakes_parking'
        if obj.name.startswith(('Axle brake pipe', 'Pipe clip')):
            return 'brakes_rearpipe'
    return ''


def system(obj, col):
    parent = obj.parent
    while parent:
        if parent.name == 'Door swing -1':
            return 'left'
        if parent.name == 'Door swing 1':
            return 'right'
        if parent.name == 'R13 / Bonnet hinges':
            return 'hood'
        if parent.name in ('R13 / Rear door', 'R16 / Rear lift glass'):
            return 'tail'
        parent = parent.parent
    code = col[:2]
    if col.startswith('02.2'):
        # La colección cubre el extremo del eje completo, incluidos cubo y
        # rodamientos. Mantener estos últimos con la mangueta.
        if obj.name.startswith(('Brake disc', 'Disc bell', 'Front friction pad', 'Caliper ',
                                'Carrier boss', 'Dust shield', 'Machining witness', 'Steel backing plate',
                                'Cylinder casting  /  front brake', 'Bridge arm', 'Reaction finger',
                                'Guide ear', 'Sliding sleeve', 'Glide pin', 'Slider bellows',
                                'Pad abutment', 'Carrier arch', 'Outer guide lug', 'Anti rattle clip',
                                'Bridge crown', 'Cast pad', 'Foundry mark')):
            return 'brakes'
        if obj.name.startswith(('Washer.', 'Hex fastener.')) and obj.parent and obj.parent.name.startswith('Kingpin'):
            p = obj.matrix_world.translation
            if p.x > .03 and abs(p.y) > .52:
                return 'brakes'
    if col.startswith('R21') and 'Moulded hardtop' in col:
        return 'roof'
    if code == '20':
        return ('f' if 'Front' in col else 'r') + ('l' if 'LH' in col else 'r')
    if code in ('01', '08'):
        return 'frame'
    if code in ('02', '03', '05'):
        return 'axles'
    if code in ('09', '18', '19'):
        return 'brakes'
    if code in ('10', '11'):
        return 'engine'
    if code in ('12', '13', '14'):
        return 'drive'
    if code == '04' or col.startswith('15.3'):
        return 'steer'
    if code == '15':
        return 'fuel'
    if code == '22' or col.startswith('R26'):
        return 'cabin'
    if col.startswith('R21') and 'Screen peak' not in col:
        return 'rack'
    if col.startswith(('23.2', 'R32 | Tail')):
        return 'tail'
    if (col.startswith(('R22 | 01', 'R25 | 05', 'R21   /   02')) or
            obj.name.startswith(('Hardtop /', 'Roof /', 'Sun visor', 'Visor /'))):
        return 'roof'
    if col.startswith(('R30 | 02', 'R30 | 03', 'R30 | 05', 'R25 | 04', 'R25 | 06')):
        return 'front'
    if col.startswith(('21.2', '24')) and obj.matrix_world.translation.x < -.39:
        return 'front'
    return 'body'


def pbr(mat):
    name = mat.name if mat else 'Acero'
    color = list(mat.diffuse_color[:3]) if mat else [.15] * 3
    metal = mat.metallic if mat else .35
    rough = mat.roughness if mat else .42
    alpha = 1
    if mat and mat.node_tree:
        bsdf = next((n for n in mat.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'), None)
        if bsdf:
            metal = bsdf.inputs['Metallic'].default_value
            rough = bsdf.inputs['Roughness'].default_value
    if name.startswith('R22 / Laminated'):
        color, alpha = [.13, .18, .22], .24
    elif name.startswith('R22 / Drop glass'):
        color, alpha = [.07, .1, .13], .29
    elif 'privacy' in name:
        color, alpha = [.036, .054, .065], .46
    elif name.startswith(('R17 / Optical poly', 'R31 / Sealed poly', 'R17 / Headlamp', 'R17 / Projector')):
        color, alpha = [.53, .62, .67], .29
    elif 'Onyx body' in name:
        color, metal, rough = [.008, .011, .016], .48, .245
    if alpha < 1:
        rough, metal = .115, .38
    return dict(name=name, doubleSided=alpha == 1, alphaMode='BLEND' if alpha < 1 else 'OPAQUE',
                pbrMetallicRoughness=dict(baseColorFactor=[*color, alpha],
                  metallicFactor=metal, roughnessFactor=max(rough, .12)))


def read(collection, attr, dim, dtype):
    result = np.empty(len(collection)*dim, dtype=dtype)
    collection.foreach_get(attr, result)
    return result.reshape((-1, dim)) if dim > 1 else result


def triangles(mesh, transform):
    """Esquina por esquina para conservar normales partidas y bordes duros."""
    if not len(mesh.polygons):
        return
    rot = transform[:3,:3]
    coords = read(mesh.vertices, 'co', 3, np.float32) @ rot.T + transform[:3,3]
    normals = read(mesh.corner_normals, 'vector', 3, np.float32) @ np.linalg.inv(rot)
    normals /= np.maximum(1e-8, np.linalg.norm(normals, axis=1, keepdims=True))
    assert np.max(np.abs(coords)) < 3.2767, 'Coordenadas fuera del dominio de R34'
    corners = np.zeros((len(mesh.loops), 12), dtype=np.int8)
    corners.view('<i2')[:,:3] = np.rint(10000 * coords[read(mesh.loops, 'vertex_index', 1, np.int32)])
    corners[:,8:11] = np.rint(127 * normals)
    mesh.calc_loop_triangles()
    indices = read(mesh.loop_triangles, 'loops', 3, np.int32)
    if np.linalg.det(rot) < 0:
        indices = indices[:,::-1]
    if len(mesh.materials) <= 1:
        yield 0, corners[indices].tobytes()
    else:
        materials = read(mesh.loop_triangles, 'material_index', 1, np.int32)
        for slot in np.unique(materials):
            yield int(slot), corners[indices[materials == slot]].tobytes()


def export(out):
    scene = bpy.context.scene
    # Se conserva el modelado base de la tornillería, sin los biseles microscópicos.
    objects = list(scene.objects)
    for obj in objects:
        for mod in obj.modifiers:
            if mod.type == 'BEVEL':
                mod.segments = 1
                if len(obj.data.polygons) > 300 or mod.width < .0012:
                    mod.show_viewport = False
            if mod.type == 'WEIGHTED_NORMAL':
                mod.show_viewport = False
        if obj.type in {'CURVE','FONT'}:
            obj.data.resolution_u = min(obj.data.resolution_u, 4)
            obj.data.bevel_resolution = min(obj.data.bevel_resolution, 1)
    scene.frame_set(31)
    graph = bpy.context.evaluated_depsgraph_get()
    materials, lookup, index = [], {}, {}
    batches = defaultdict(bytearray)
    conversion = np.array([[1,0,0,0],[0,0,1,0],[0,-1,0,0],[0,0,0,1]], dtype=np.float32)
    for obj in objects:
        if obj.type not in {'MESH', 'CURVE', 'FONT'} or obj.hide_render or not obj.visible_get():
            continue
        key = system(obj, obj.users_collection[0].name)
        subset = branch(obj, key)
        index[obj.name] = subset or key
        evaluated = obj.evaluated_get(graph)
        mesh = evaluated.data if obj.type == 'MESH' else evaluated.to_mesh()
        transform = conversion @ np.array(evaluated.matrix_world, dtype=np.float32)
        for slot, data in triangles(mesh, transform):
            mat = obj.material_slots[slot].material if slot < len(obj.material_slots) else None
            if mat not in lookup:
                lookup[mat] = len(materials)
                materials.append(pbr(mat))
            batches[key,subset,lookup[mat]].extend(data)
        GROUPS[key]['parts'] += 1
        if obj.type != 'MESH':
            evaluated.to_mesh_clear()
    for key, name in [('left','Door swing -1'), ('right','Door swing 1')]:
        obj = scene.objects[name]
        x, y, z = obj.matrix_world.translation
        GROUPS[key]['pivot'] = [x,z,-y]
        GROUPS[key]['angle'] = -obj.rotation_euler.z
    scene.frame_set(119)
    for key, name in [('left','Door swing -1'), ('right','Door swing 1')]:
        GROUPS[key]['angle'] += scene.objects[name].rotation_euler.z
    with (out/'triangles.bin').open('wb') as file:
        for (key,subset,mat), data in batches.items():
            if data:
                GROUPS[key]['batches'].append(dict(material=mat,subset=subset,start=file.tell()//12,count=len(data)//12))
                file.write(data)
    (out/'systems.json').write_text(json.dumps(index,ensure_ascii=False,sort_keys=True,indent=1),encoding='utf8',newline='\n')
    print('SJ413Q', [(k,v['parts']) for k,v in GROUPS.items()])
    (out/'scene.json').write_text(json.dumps(dict(groups=list(GROUPS.values()), materials=materials),
                                             ensure_ascii=False),encoding='utf-8')


if __name__ == '__main__':
    target = Path(sys.argv[-1])
    target.mkdir(parents=True, exist_ok=True)
    export(target)
