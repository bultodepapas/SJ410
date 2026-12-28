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
MARKERS = {
    1: 'Ensamblado', 24: 'Abrir puertas', 60: 'Puertas abiertas', 84: 'Cerrar puertas',
    120: 'Puertas cerradas', 144: 'Separar sistemas', 228: 'Despiece',
    276: 'Ensamblar', 360: 'Ensamblado final',
}
EXPLOSION = ((144, 0), (228, 1), (276, 1), (360, 0))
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


def arrange(scene):
    for index, (title, ids) in enumerate(SYSTEMS.items(), 1):
        group = collection(scene, index, title)
        for system in ids:
            root = bpy.data.objects[system]
            obj, = root.children
            matrix = obj.matrix_world.copy()
            # Las bisagras de R34 son el origen de las puertas. El resto gira sobre su centro.
            pivot = (blender_xyz(root['pivot']) if 'pivot' in root else
                     matrix @ (sum(map(Vector, obj.bound_box), Vector()) / 8))
            obj.parent = None
            obj.data.transform(Matrix.Translation(-pivot) @ matrix)
            obj.rotation_mode = 'XYZ'
            obj.matrix_world = Matrix.Translation(pivot)
            obj.name = obj.data.name = root['label']
            obj['Sistema'] = system
            obj['Piezas en R34'] = root['parts']
            for old in list(obj.users_collection):
                old.objects.unlink(obj)
            group.objects.link(obj)
            if 'angle' in root:
                for frame, factor in DOORS:
                    obj.rotation_euler.z = root['angle'] * factor
                    obj.keyframe_insert('rotation_euler', index=2, frame=frame)
            for frame, factor in EXPLOSION:
                obj.location = pivot + factor * blender_xyz(root['offset'])
                obj.keyframe_insert('location', frame=frame)
            obj.animation_data.action.name = obj.name + ' · Despiece'
            bpy.data.objects.remove(root, do_unlink=True)
    bpy.ops.object.select_all(action='DESELECT')
    for old in list(bpy.data.collections):
        if not old.all_objects:
            bpy.data.collections.remove(old)


def limits(scene, camera, frames):
    """Extremos de los vértices reales en los ejes de la cámara ortográfica."""
    rotation = camera.rotation_euler.to_matrix().transposed()
    bounds = []
    for frame in frames:
        scene.frame_set(frame)
        for obj in scene.objects:
            if obj.type != 'MESH':
                continue
            verts = np.empty((len(obj.data.vertices), 3), dtype='f')
            obj.data.vertices.foreach_get('co', verts.ravel())
            matrix = rotation.to_4x4() @ obj.matrix_world
            points = verts @ np.asarray(matrix.to_3x3()).T + np.asarray(matrix.translation)
            bounds.extend((points.min(0), points.max(0)))
    return np.min(bounds, 0), np.max(bounds, 0)


def studio(scene):
    group = collection(scene, 6, 'Estudio')
    camera = bpy.data.objects.new('Cámara de estudio', bpy.data.cameras.new('Encuadre'))
    group.objects.link(camera)
    scene.camera = camera
    camera.data.type = 'ORTHO'
    camera.rotation_euler = Vector((.85, 1, -.47)).to_track_quat('-Z', 'Y').to_euler()
    for full, frames in ((0, [1, 42, 60]), (1, [228])):
        low, high = limits(scene, camera, frames)
        size = high - low
        center = Vector((high + low) / 2)
        center.z += 12
        for frame, factor in EXPLOSION:
            if factor == full:
                camera.location = camera.rotation_euler.to_matrix() @ center
                camera.data.ortho_scale = 1.15 * max(size[0], size[1] * ASPECT)
                camera.keyframe_insert('location', frame=frame)
                camera.data.keyframe_insert('ortho_scale', frame=frame)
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
    assert systems.keys() == data.keys() and len(systems) == 20
    assert not bpy.data.texts and not bpy.data.libraries and not any(i.packed_file for i in bpy.data.images)
    scene.frame_set(1)
    base = {k: o.location.copy() for k, o in systems.items()}
    for frame, angle, displacement in [(1, 0, 0), (60, 1, 0), (120, 0, 0), (228, 0, 1), (360, 0, 0)]:
        scene.frame_set(frame)
        for key, obj in systems.items():
            offset, turn = data[key]
            assert (obj.matrix_world.translation - base[key] - displacement * offset).length < 1e-5
            assert abs(obj.matrix_world.to_euler().z - angle * turn) < 1e-5
    for frame in (1, 42, 60, 120, 186, 228, 318, 360):
        low, high = limits(scene, scene.camera, [frame])
        center = scene.camera.rotation_euler.to_matrix().transposed() @ scene.camera.location
        extent = np.maximum(high[:2] - center[:2], center[:2] - low[:2])
        fill = max(extent[0], extent[1] * ASPECT) * 2 / scene.camera.data.ortho_scale
        print('Encuadre', frame, round(fill, 4))
        assert .65 < fill < .99
    print('Escena verificada', path.name, path.stat().st_size, 'bytes',
          len(systems), 'sistemas', sum(len(o.data.polygons) for o in systems.values()), 'caras')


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
    data = {o.name: (blender_xyz(o['offset']), o.get('angle', 0)) for o in scene.objects if 'offset' in o}
    arrange(scene)
    studio(scene)
    scene.frame_set(1)
    path = out / 'SJ413Q_1984_Despiece.blend'
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=str(path), compress=True)
    verify(path, data)


if __name__ == '__main__':
    build(Path(sys.argv[-2]).resolve(), Path(sys.argv[-1]).resolve())
