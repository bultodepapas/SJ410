"""Blender 5.3, sin complementos externos. Recibe el GLB de assembly-input.mjs y una carpeta."""
import gzip
import sys
import tempfile
from pathlib import Path

import bpy
import numpy as np
from mathutils import Matrix, Vector


SYSTEMS = {
    'Carrocería': ('body', 'roof', 'rack', 'hood', 'front'),
    'Cabina y accesos': ('left', 'right', 'tail', 'cabin'),
    'Motor y transmisión': ('engine', 'drive', 'fuel'),
    'Chasis y suspensión': ('frame', 'steer', 'axles', 'brakes'),
    'Ruedas': ('fl', 'fr', 'rl', 'rr'),
}
BRANCHES = {
    'body_screen': 'Carrocería · parabrisas y limpiaparabrisas',
    'cabin_rear': 'Interior · asiento trasero',
    'cabin_mats': 'Interior · alfombrillas delanteras',
    'brakes_service': 'Frenos · conductos delanteros',
    'brakes_parking': 'Frenos · fundas del freno de mano',
    'brakes_rearpipe': 'Frenos · tuberías del eje trasero',
}
MARKERS = {
    1: 'Ensamblado', 24: 'Abrir puertas', 60: 'Puertas abiertas', 84: 'Cerrar puertas',
    120: 'Puertas cerradas', 144: 'Separar sistemas', 228: 'Despiece',
    276: 'Ensamblar', 360: 'Ensamblado final',
}
STROKE = 84
DOORS = ((24, 0), (60, 1), (84, 1), (120, 0))
ASPECT = 1.6


def blender_xyz(xyz):
    x, y, z = xyz
    return Vector((x, -z, y))


def collection(scene, index, title):
    group = bpy.data.collections.new(f'{index:02d} · {title}')
    group.color_tag = f'COLOR_{index:02d}'
    scene.collection.children.link(group)
    return group


def keyframes(i):
    return 144 + i, 360 - i


def linear(owner, channel):
    # El visor interpola linealmente la misma tabla entre dos posiciones muestreadas.
    data = owner.animation_data
    for layer in data.action.layers:
        for strip in layer.strips:
            for bag in strip.channelbags:
                if bag.slot_handle == data.action_slot_handle:
                    for curve in bag.fcurves:
                        if curve.data_path == channel:
                            for point in curve.keyframe_points:
                                point.interpolation = 'LINEAR'
                            curve.update()


def animate_location(obj, pivot, path):
    for i, delta in enumerate(path):
        if 0 < i < STROKE and path[i-1] == delta == path[i+1]:
            continue
        obj.location = pivot + delta
        for frame in keyframes(i):
            obj.keyframe_insert('location', frame=frame)
    linear(obj, 'location')
    obj.animation_data.action.name = obj.name + ' · Despiece'


def arrange(scene, routes):
    for index, (title, ids) in enumerate(SYSTEMS.items(), 1):
        group = collection(scene, index, title)
        for system in ids:
            root = bpy.data.objects[system]
            main, = [child for child in root.children if child.name not in BRANCHES]
            matrix = main.matrix_world.copy()
            # Las bisagras de R34 son el origen de las puertas. El resto gira sobre su centro.
            pivot = (blender_xyz(root['pivot']) if 'pivot' in root else
                     matrix @ (sum(map(Vector, main.bound_box), Vector()) / 8))
            # La malla principal recibe la trayectoria absoluta y sus hijos solo el
            # movimiento relativo respecto al soporte. En reposo comparten origen.
            children = [(child, child.matrix_world.copy()) for child in root.children]
            for obj, transform in children:
                key = system if obj == main else obj.name
                obj.parent = None if obj == main else main
                obj.matrix_parent_inverse = Matrix.Identity(4)
                obj.data.transform(Matrix.Translation(-pivot) @ transform)
                obj.rotation_mode = 'XYZ'
                obj.matrix_basis = Matrix.Translation(pivot) if obj == main else Matrix.Identity(4)
                obj.name = obj.data.name = root['label'] if obj == main else BRANCHES[key]
                obj['Sistema'] = key
                if obj == main:
                    obj['Piezas del sistema'] = root['parts']
                else:
                    obj['Conjunto'] = system
                for old in list(obj.users_collection):
                    old.objects.unlink(obj)
                group.objects.link(obj)
                if 'angle' in root:
                    for frame, factor in DOORS:
                        obj.rotation_euler.z = root['angle'] * factor
                        obj.keyframe_insert('rotation_euler', index=2, frame=frame)
                animate_location(obj, obj.location.copy(), routes[key][0])
            bpy.data.objects.remove(root, do_unlink=True)
    bpy.ops.object.select_all(action='DESELECT')
    for old in list(bpy.data.collections):
        if not old.all_objects:
            bpy.data.collections.remove(old)


def limits(scene, cache):
    """Proyectar los vértices una vez por orientación y aplicar luego cada traslación."""
    rotation = scene.camera.rotation_euler.to_matrix().transposed()
    bounds = []
    for obj in scene.objects:
        if obj.type != 'MESH':
            continue
        matrix = rotation.to_4x4() @ obj.matrix_world
        axes = np.asarray(matrix.to_3x3())
        key = (obj.name, axes.tobytes())
        if key not in cache:
            verts = np.empty((len(obj.data.vertices), 3), dtype='f')
            obj.data.vertices.foreach_get('co', verts.ravel())
            points = verts @ axes.T
            cache[key] = np.array((points.min(0), points.max(0)))
        bounds.extend(cache[key] + np.asarray(matrix.translation))
    return np.array((np.min(bounds, 0), np.max(bounds, 0)))


def frame_camera(scene):
    # La vista se mantiene fija al abrir las puertas y acompaña las demás etapas.
    cache, bounds = {}, []
    for frame in range(24, 61):
        scene.frame_set(frame)
        bounds.append(limits(scene, cache))
    poses = [np.array((np.min(bounds, axis=(0, 1)), np.max(bounds, axis=(0, 1))))]
    for i in range(1, STROKE+1):
        scene.frame_set(144+i)
        poses.append(limits(scene, cache))
    camera = scene.camera
    for i, (lo, hi) in enumerate(poses):
        # Suavizar los cambios de encuadre sin sacrificar el margen de la pose actual.
        nearby = poses[max(0, i-4):i+5]
        center = np.mean(nearby, axis=(0, 1))
        extent = np.maximum(hi-center, center-lo)
        scale = 2.34 * max(extent[0], extent[1] * ASPECT)
        center[2] += 12
        camera.location = camera.rotation_euler.to_matrix() @ Vector(center)
        camera.data.ortho_scale = scale
        for frame in keyframes(i):
            camera.keyframe_insert('location', frame=frame)
            camera.data.keyframe_insert('ortho_scale', frame=frame)
    linear(camera, 'location')
    linear(camera.data, 'ortho_scale')


def studio(scene):
    group = collection(scene, 6, 'Estudio')
    camera = bpy.data.objects.new('Cámara de estudio', bpy.data.cameras.new('Encuadre'))
    group.objects.link(camera)
    scene.camera = camera
    camera.data.type = 'ORTHO'
    camera.rotation_euler = Vector((.6, 1, -.5)).to_track_quat('-Z', 'Y').to_euler()
    frame_camera(scene)
    scene.world = bpy.data.worlds.new('Fondo claro')
    scene.world.node_tree.nodes.get('Background').inputs[0].default_value = (.82, .88, .95, 1)
    for name, pos, radius, power, tint in (
        ('Principal', (-3, -4, 6), 5, 950, (1, .93, .85)),
        ('Contorno', (3, 4, 5), 4, 1250, (.8, .91, 1)),
        ('Relleno', (5, -3, 3), 4, 540, (.92, .96, 1)),
    ):
        light = bpy.data.lights.new(name, 'AREA')
        light.size, light.energy, light.color = radius, power, tint
        obj = bpy.data.objects.new(name, light)
        group.objects.link(obj)
        obj.location = pos
        obj.rotation_euler = (Vector((1, 0, 1)) - obj.location).to_track_quat('-Z', 'Y').to_euler()
    for area in bpy.context.screen.areas:
        if area.type == 'VIEW_3D':
            view = area.spaces.active
            view.overlay.show_overlays = False
            view.shading.color_type = 'MATERIAL'
            view.shading.show_cavity = True
            view.region_3d.view_location = (1, 0, .65)
            view.region_3d.view_distance = 6
            view.region_3d.view_perspective = 'CAMERA'
            view.region_3d.view_camera_zoom = 13


def verify(path, data):
    # Reabrir el archivo final antes de devolverlo al repositorio.
    bpy.ops.wm.open_mainfile(filepath=str(path), load_ui=False)
    scene = bpy.context.scene
    systems = {o['Sistema']: o for o in scene.objects if o.type == 'MESH'}
    assert systems.keys() == data.keys()
    assert sum(o.parent is None for o in systems.values()) == 20
    assert all(systems[key].parent == systems[key.split('_')[0]] for key in BRANCHES)
    assert not bpy.data.texts and not bpy.data.libraries and not any(i.packed_file for i in bpy.data.images)
    scene.frame_set(1)
    base = {k: o.matrix_world.translation.copy() for k, o in systems.items()}
    cache, worst_error, min_margin = {}, 0, 1
    for frame in range(1, 361):
        scene.frame_set(frame)
        i = max(0, min(frame - 144, STROKE, 360 - frame))
        for key, obj in systems.items():
            path_steps, turn = data[key]
            expected = path_steps[i] + (data[obj['Conjunto']][0][i] if key in BRANCHES else Vector())
            error = (obj.matrix_world.translation - base[key] - expected).length
            worst_error = max(worst_error, error)
            if frame <= 24 or frame >= 120 or 60 <= frame <= 84:
                angle = turn if 60 <= frame <= 84 else 0
                assert abs(obj.matrix_world.to_euler().z - angle) < 1e-5
        low, high = limits(scene, cache)
        center = scene.camera.rotation_euler.to_matrix().transposed() @ scene.camera.location
        extent = np.maximum(high[:2] - center[:2], center[:2] - low[:2])
        margin = .5 - max(extent[0], extent[1] * ASPECT) / scene.camera.data.ortho_scale
        min_margin = min(min_margin, margin)
    print('360 poses. Margen mínimo', round(min_margin*100, 4), '%, error de posición', worst_error*1000, 'mm')
    assert worst_error < 1e-5 and min_margin > .05
    print('Escena verificada', path.name, path.stat().st_size, 'bytes',
          len(systems), 'mallas', sum(len(o.data.polygons) for o in systems.values()), 'caras')


def build(source, out):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    with tempfile.TemporaryDirectory() as folder:
        glb = Path(folder) / 'sj413q.glb'
        glb.write_bytes(gzip.decompress(source.read_bytes()))
        bpy.ops.import_scene.gltf(filepath=str(glb), import_shading='NORMALS', merge_vertices=False)
    scene = bpy.context.scene
    scene.name = 'SJ413Q · 1984 · Despiece'
    scene.unit_settings.system = 'METRIC'
    scene.frame_start, scene.frame_end, scene.render.fps = 1, 360, 24
    for frame, label in MARKERS.items():
        scene.timeline_markers.new(label, frame=frame)
    scene.render.engine = 'CYCLES'
    scene.cycles.samples = 48
    scene.cycles.use_denoising = True
    scene.render.resolution_x, scene.render.resolution_y = 1600, 1000
    scene.render.resolution_percentage = 100
    data = {}
    for obj in scene.objects:
        if 'offset' in obj:
            steps = np.array(obj['path']).reshape(STROKE+1, 3)
            path = [blender_xyz(v) for v in steps]
            assert (path[-1] - blender_xyz(obj['offset'])).length < 1e-6
            data[obj.name] = (path, obj.get('angle', 0))
    arrange(scene, data)
    studio(scene)
    scene.frame_set(1)
    path = out / 'SJ413Q_1984_Despiece.blend'
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=str(path), compress=True)
    verify(path, data)


if __name__ == '__main__':
    build(Path(sys.argv[-2]).resolve(), Path(sys.argv[-1]).resolve())
