"""Recoge la geometría evaluada del SJ413Q, por sistema y material, en ejes de glTF."""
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


def screen(name, col):
    # Marco delantero completo, con espejo, ópticas, bisagras, motor y varillaje.
    if col.startswith('R26 | 02'):
        return not name.startswith('R26 / Motor / harness')
    if col.startswith('R26 | R35'):
        return 'encendido' not in name.lower()
    if col.startswith('R23 | 02'):
        return any(part in name for part in ('A post', 'Door stop hem', 'Header gusset',
                                           'Primary jamb seal', 'Seal blade', 'Inner A trim'))
    return (col.startswith(('R23 | 01', 'R27', 'R31', 'R32 | LH screen', 'R32 | RH screen')) or
            name.startswith(('R16 / Aerial', 'R16 / Whip plate', 'R16 / Flexible whip',
                             'R18 / Cowl apron', 'Interior mirror', 'Mirror / support',
                             'Mirror / reflective face', 'Windshield')))


def branch(obj, key):
    if key == 'body' and screen(obj.name, obj.users_collection[0].name):
        return 'body_screen'
    if key == 'cabin':
        if obj.name.startswith(('Rear bench', 'Rear backrest', 'Rear / cushion pleat', 'Rear / backrest pleat')):
            return 'cabin_rear'
        if obj.name.startswith(('Footwell mat', 'Mat flute')):
            return 'cabin_mats'
    if key == 'brakes':
        if obj.name.startswith(('Front hard line', 'Far front brake feed', 'Master primary')):
            return 'brakes_service'
        if obj.name.startswith('Bowden housing'):
            return 'brakes_parking'
        if obj.name.startswith(('Axle brake pipe', 'Pipe clip')):
            return 'brakes_rearpipe'
    return ''


def system(obj, col, position):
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
    # Las colecciones U87 y O86 agrupan piezas por zona fotografiada.
    if col.startswith('U87 | '):
        return {'01': 'frame', '02': 'steer', '03': 'axles', '04': 'axles',
                '05': 'axles', '06': 'drive', '07': 'fuel'}[col[6:8]]
    if col.startswith('O86 | '):
        if obj.name.startswith('O86 / Front foot lip'):
            return 'rack'
        return {'01':'tail', '02':'roof', '03':'body', '04':'body', '05':'cabin',
                '06':'cabin', '07':'roof', '08':'cabin', '09':'body', '10':'engine',
                '11':'body', '12':'fuel', '13':'axles'}[col[6:8]]
    if col.startswith(('E46 · Techo', 'E46 / Techo')):
        return 'rack'
    if col.startswith(('E46 · Defensa', 'E46 / Defensa', 'F47 /')):
        return 'front'
    if col.startswith('44b · Montaje'):
        return 'cabin' if obj.name.startswith(('R26 /', 'R75 / Anillo del cubo')) else 'steer'
    if col.startswith('15.2 · 09') or col.startswith('15.2 · 10'):
        return 'engine'
    code = col[:2]
    # Los resaltes roscados y la fijación superior acompañan al bloque.
    # El pedestal inferior y el terminal de masa derecho quedan en el larguero.
    if col.startswith('01.5') and (
        obj.name.startswith(('Block fastener shank', 'Block threaded boss', 'Pedestal stud')) or
        obj.name.partition('.')[0] in ('Hex fastener', 'Washer') and
        obj.name.partition('.')[2] in ('262', '267', '478', '595')
    ):
        return 'engine'
    if col.startswith('11.7') and obj.name in ('Washer.606', 'Hex fastener.606'):
        return 'frame'
    if code == '23' and obj.name.startswith('Map light'):
        return 'roof'
    if code == '25' and obj.name.startswith(('Footwell mat', 'Mat flute', 'Seat belt socket',
                                             'Belt stalk', 'Buckle catch')):
        return 'cabin'
    # Guarnecidos fijados al paso de rueda, estribos, anclajes y carretes de los
    # pilares, aislante del mamparo y cables que nacen en la carrocería.
    if code == '22' and obj.name.startswith(('Rear / quarter trim', 'Rear / wheel arch trim',
                                            'Rear / arm rest', 'Panel stud', 'Belt /', 'Inertia reel',
                                            'Shoulder bolt', 'Shoulder guide', 'Sill tread')):
        return 'body'
    if col.startswith('R26') and (screen(obj.name, col) or
                                   obj.name.startswith(('R26 / Toe board / sound insulation', 'R35 / Mazo /'))):
        return 'body'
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
            if position.x > .03 and abs(position.y) > .52:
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
    if col.startswith(('21.2', '24')) and position.x < -.39:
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
    elif name.startswith(('R22 / Drop glass', 'R74 · Vidrio')):
        color, alpha = [.07, .1, .13], .29
    elif 'privacy' in name or name == 'O86 | Smoked safety glass':
        color, alpha = [.036, .054, .065], .46
    elif name == 'O86 | Amber polycarbonate':
        color, alpha = [.8, .28, .025], .48
    elif name.startswith(('F47 / Cubierta curva', 'F47 / Alta · vidrio', 'F47 / Baja · vidrio',
                           'E46 · Tornasol', 'R17 / Optical poly', 'R31 / Sealed poly', 'R17 / Headlamp', 'R17 / Projector')):
        color, alpha = [.53, .62, .67], .29
    elif name.startswith(('R17 / Bumper beam cover','R17 / Dichroic driving lens')):
        # Las dos cubiertas R17 eran opacas en el GLB y tapaban los reflectores.
        color, alpha = ([.28,.35,.62],.32) if 'Dichroic' in name else ([.61,.69,.72],.17)
    elif 'Onyx body' in name:
        color, metal, rough = [.008, .011, .016], .48, .245
    if name.startswith("R41 / Policarbonato"):
        alpha = mat.diffuse_color[3]
    elif alpha < 1:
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
    assert np.max(np.abs(coords)) < 3.2767, f'Coordenadas fuera de la retícula en {mesh.name}'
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


def tail_part(obj):
    if obj.name in ('R42 / Pulsador lateral', 'R42 / Lengüeta del pulsador'):
        return 'release'
    while obj.parent:
        obj = obj.parent
        if obj.name == 'R13 / Rear door':
            return 'lower'
        if obj.name == 'R16 / Rear lift glass':
            return 'upper'
    return 'fixed'


def export(out):
    scene = bpy.context.scene
    # El chasis puede quedar activo al reabrir sin interfaz. Evaluar también
    # el portón en la capa del vehículo antes de muestrear su movimiento.
    bpy.context.window.view_layer = next(layer for layer in scene.view_layers if layer.name.startswith('57'))
    rig = scene.objects.get('R42 / Pulsador lateral')
    if rig:
        # En el eje vertical de glTF la luneta bascula alrededor de -Z.
        def pivot(name):
            x, y, z = scene.objects[name].matrix_world.translation
            return [x, z, -y]
        samples = []
        for frame in range(80, 123):
            scene.frame_set(frame)
            if frame == 80:
                origin = rig.location.y
                lower = pivot('R13 / Rear door')
                upper = pivot('R16 / Rear lift glass')
            samples.append([origin - rig.location.y, scene.objects['R13 / Rear door'].rotation_euler.z,
                            -scene.objects['R16 / Rear lift glass'].rotation_euler.y])
        GROUPS['tail']['opening'] = dict(lower=lower, upper=upper, samples=samples)
    # Se conserva el modelado base de la tornillería, sin los biseles microscópicos.
    objects = list(scene.objects)
    if 'Underbody 87' in scene.name:
        # El configurador carga estas 104 piezas y las cuatro chapas en aletines.glb.
        kit = {o.name for o in objects if o.name.startswith('A45 /') and o.type == 'MESH'
               and not o.hide_render and o.visible_get()}
        assert len(kit) == 104, len(kit)
        objects = [o for o in objects if o.name not in kit]
        for group in GROUPS.values():
            group['revision'] = 'U87'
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
    sources = defaultdict(list)
    conversion = np.array([[1,0,0,0],[0,0,1,0],[0,-1,0,0],[0,0,0,1]], dtype=np.float32)
    for obj in objects:
        if obj.type not in {'MESH', 'CURVE', 'FONT'} or obj.hide_render or not obj.visible_get():
            continue
        evaluated = obj.evaluated_get(graph)
        key = system(obj, obj.users_collection[0].name, evaluated.matrix_world.translation)
        subset = branch(obj, key)
        index[obj.name] = subset or key
        mesh = evaluated.data if obj.type == 'MESH' else evaluated.to_mesh()
        transform = conversion @ np.array(evaluated.matrix_world, dtype=np.float32)
        for slot, data in triangles(mesh, transform):
            mat = obj.material_slots[slot].material if slot < len(obj.material_slots) else None
            # La geometría de una bisagra fija y una móvil puede compartir acabado.
            motion = tail_part(obj) if rig and key == 'tail' else None
            channel = obj.get('sj_light')
            slot_id = mat, motion, channel
            if slot_id not in lookup:
                lookup[slot_id] = len(materials)
                desc = pbr(mat)
                if motion:
                    desc['extras'] = dict(tailMotion=motion)
                if channel:
                    desc.setdefault('extras',{})['lamp'] = channel
                    desc['name'] += ' · '+channel
                materials.append(desc)
            batch = key, subset, lookup[slot_id]
            batches[batch].extend(data)
            sources[batch].append((obj.name, len(data) // 12))
        GROUPS[key]['parts'] += 1
        if obj.type != 'MESH':
            evaluated.to_mesh_clear()
    for key, name in [('left','Door swing -1'), ('right','Door swing 1')]:
        obj = scene.objects[name].evaluated_get(graph)
        x, y, z = obj.matrix_world.translation
        GROUPS[key]['pivot'] = [x,z,-y]
        GROUPS[key]['angle'] = -obj.rotation_euler.z
    scene.frame_set(119)
    for key, name in [('left','Door swing -1'), ('right','Door swing 1')]:
        GROUPS[key]['angle'] += scene.objects[name].evaluated_get(graph).rotation_euler.z
    with (out/'triangles.bin').open('wb') as file:
        for (key,subset,mat), data in batches.items():
            if data:
                GROUPS[key]['batches'].append(dict(material=mat, subset=subset, start=file.tell()//12,
                                                   count=len(data)//12, sources=sources[key,subset,mat]))
                file.write(data)
    (out/'systems.json').write_text(json.dumps(index,ensure_ascii=False,sort_keys=True,indent=1),encoding='utf8',newline='\n')
    print('SJ413Q', [(k,v['parts']) for k,v in GROUPS.items()])
    (out/'scene.json').write_text(json.dumps(dict(groups=list(GROUPS.values()), materials=materials),
                                             ensure_ascii=False),encoding='utf-8')


if __name__ == '__main__':
    target = Path(sys.argv[-1])
    target.mkdir(parents=True, exist_ok=True)
    export(target)
