"""Genera la copia de trabajo del banco de puerta izquierda R35 a partir de R34."""
from math import tau, sin, cos
from pathlib import Path
import sys

import bmesh
import bpy
from mathutils import Vector

# En Windows se concatenan accessories.py y parts.py en el trabajo temporal.
if 'replace_rotor' not in globals():
    sys.path.insert(0, str(Path(__file__).resolve().parent))
    from accessories import replace_rotor

scene = bpy.context.scene
assert scene.name == 'SJ413Q R34 | Door hardware'
scene.frame_set(1)
parts = [o for o in scene.objects if o.type == 'MESH' and o.parent]
assert len(parts) == 137 and all(o.matrix_parent_inverse.is_identity for o in parts)
for obj in parts:
    obj.animation_data_clear()
for action in list(bpy.data.actions):
    if not action.users:
        bpy.data.actions.remove(action)


def hardware(group, name):
    return scene.objects[f'{group:02d} / {name}']


def edit_sockets():
    # Los pares de vistas usan las mismas mallas. Cambiar la fuente compartida una sola vez.
    # Extender el extremo de la varilla hasta el fondo del botón. Conservar el extremo libre.
    rod = hardware(7, 'Rod • stub')
    for v in rod.data.vertices:
        if v.co.z > 0:
            v.co.z += .04002e-3
    rod.data.update()
    # Apoyar el remache de la leva sobre la placa. El agujero permite salida axial del rotor.
    hub = hardware(5, 'Cam • peened hub')
    for v in hub.data.vertices:
        if v.co.y < 0:
            v.co.y -= .06003e-3
    hub.data.update()

    bridge = hardware(1, 'Bridge • folded steel')
    bm = bmesh.new()
    bm.from_mesh(bridge.data)
    # Cuatro caras originales unen tres vértices colineales cada una.
    # Rotar sus diagonales conserva silueta, volumen y posición de los taladros.
    for _ in range(4):
        for face in bm.faces:
            if len(face.verts) == 3:
                a,b,c = [v.co for v in face.verts]
                if (b-a).cross(c-a).length < 1e-14:
                    edge = max(face.edges, key=lambda e:e.calc_length())
                    assert bmesh.ops.rotate_edges(bm, edges=[edge])['edges']
                    break
    bm.to_mesh(bridge.data)
    bm.free()
    for group in (5,6):
        bevel = next(m for m in hardware(group, 'Core • shutter highlight').modifiers if m.type == 'BEVEL')
        bevel.width = .007e-3


def service_pin():
    # Separar la cabeza inferior del vástago. Se queda como tapa del apoyo.
    pin = hardware(3, 'Fulcrum • rivet')
    support = hardware(3, 'Carrier • journal')
    ring = support.matrix_world.inverted() @ pin.matrix_world
    bm = bmesh.new()
    bm.from_mesh(pin.data)
    lower = [v for v in bm.verts if v.co.z < -.0134 or
             (v.co.z < 0 and v.co.xy.length > .003)]
    bmesh.ops.delete(bm, geom=lower, context='VERTS')
    for v in bm.verts:
        if v.co.z < 0:
            v.co.z = -.01310
    bmesh.ops.holes_fill(bm, edges=[e for e in bm.edges if e.is_boundary])
    bm.normal_update()
    bm.to_mesh(pin.data)
    bm.free()
    # Tapa del remache solidaria con el apoyo. Cara plana detrás del extremo.
    bm = bmesh.new()
    for row, (z, r) in enumerate([(-14.19193,3.19),(-13.9119,3.81),(-13.20,3.81)]):
        verts = [bm.verts.new(ring @ Vector((r*cos(i*tau/48)*.001, r*sin(i*tau/48)*.001, z*.001)))
                 for i in range(48)]
        if row == 0:
            bm.faces.new(verts[::-1])
        else:
            for i in range(48):
                bm.faces.new((prev[i-1], prev[i], verts[i], verts[i-1]))
        prev = verts
    bm.faces.new(prev)
    bm.normal_update()
    cap = bpy.data.meshes.new('R35 cubierta del eje')
    bm.to_mesh(cap)
    bm.free()
    plug = bpy.data.objects.new('R35 cubierta', cap)
    union = bpy.data.objects.new('R35 ojal', support.data)
    for o in (plug, union):
        scene.collection.objects.link(o)
    mod = union.modifiers.new('Soldar cubierta', 'BOOLEAN')
    mod.operation = 'UNION'
    mod.object = plug
    mod.solver = 'EXACT'
    graph = bpy.context.evaluated_depsgraph_get()
    graph.update()
    combined = bpy.data.meshes.new_from_object(union.evaluated_get(graph))
    combined.name = 'R35 / Apoyo con tapa del eje'
    for i in (3, 4):
        hardware(i, 'Carrier • journal').data = combined
    for o in (union,plug):
        bpy.data.objects.remove(o, do_unlink=True)
    bpy.data.meshes.remove(cap)


def trim_lip():
    # Separar labio y fondo a lo largo del asiento original. Conservar la cara vista.
    lip = hardware(3, 'Tub • radiused lip')
    floor = hardware(3, 'Tub • floor')
    transform = lip.matrix_world.inverted() @ floor.matrix_world
    seat = max((transform @ v.co).y for v in floor.data.vertices)
    bm = bmesh.new()
    bm.from_mesh(lip.data)
    bmesh.ops.bisect_plane(bm, geom=[*bm.verts,*bm.edges,*bm.faces],
                           plane_co=(0,seat+.002e-3,0), plane_no=(0,1,0),
                           dist=1e-9, clear_inner=True)
    cut = [e for e in bm.edges if e.is_boundary]
    bmesh.ops.bridge_loops(bm, edges=cut)
    bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
    assert all(e.is_manifold for e in bm.edges)
    bm.to_mesh(lip.data)
    bm.free()

def section_rotor():
    # accessories.py se incluye en la misma ejecución de Blender.
    a, b = [hardware(i, 'Core • rotor') for i in (5, 6)]
    replace_rotor(a)
    mesh = a.data
    # Un único material por malla conserva selección y nombres en GLTFLoader.
    # Las láminas reciben el tono de la pasivación mediante color de vértice.
    colors = [mat.diffuse_color[:] for mat in mesh.materials]
    layer = mesh.color_attributes.new(name='Acabado',type='FLOAT_COLOR',domain='POINT')
    for polygon in mesh.polygons:
        for index in polygon.vertices:
            layer.data[index].color = colors[polygon.material_index]
        polygon.material_index = 0
    metal = mesh.materials[0].copy()
    metal.name = 'R35 / Rotor y láminas'
    nodes = metal.node_tree.nodes
    bsdf = next(n for n in nodes if n.type=='BSDF_PRINCIPLED')
    color = nodes.new('ShaderNodeVertexColor')
    color.layer_name = layer.name
    metal.node_tree.links.new(color.outputs['Color'], bsdf.inputs['Base Color'])
    mesh.materials.clear()
    mesh.materials.append(metal)
    b.modifiers.clear()
    b.data = mesh
    b['R35'] = a['R35']


trim_lip()
section_rotor()
edit_sockets()
service_pin()
bpy.context.view_layer.update()


def path(obj, t):
    """Trayectoria en los ejes de las piezas, en mm. t recorre 0…52."""
    key, name = obj.name.split(' / ')
    x, y, z, lift = 0., 0., 0., 0.
    sign = 1 if name.endswith('.001') else -1

    def stage(a, b):
        f = max(0., min(1., (t-a)/(b-a)))
        return f*f*(3-2*f)

    if key == '01':
        # Las tuercas quedan atrás. Guiar los espárragos por los alojamientos.
        if name.startswith('Bridge • flange nut'):
            x = sign * 76 * stage(20, 50)
            z = -30 * stage(20, 50)
        else:
            lift = 12 * stage(0, 13)
            if not name.startswith(('Bowl', 'Cushion', 'Drawn')):
                lift += 40 * stage(13, 37)
                z = 42 * stage(37, 52)
    elif key == '02':
        if name.startswith('Bridge • flange nut'):
            y = 18 * stage(0, 17)
            x = sign * 14 * stage(17, 37)
            z = 22 * stage(17, 37)
        elif name.startswith('Pivot • end collar'):
            x = sign * 24 * stage(17, 43)
    elif key in ('03', '04'):
        # Liberar el pasador antes de apartar la palanca y extraer el tornillo.
        lift = 65 * stage(0, 13) if key == '04' else 16 * stage(12, 30)
        if name == 'Tub • radiused lip':
            y = 63 * stage(0, 13)
            z = (17 if key == '03' else -9) * stage(13, 47)
        elif name.startswith('Fulcrum'):
            z = 32 * stage(13, 25)
            y = 24 * stage(25, 42)
            x = -42 * stage(32, 52)
        elif name.startswith('Lever'):
            y = 32 * stage(25, 37)
            z = (-54 if key == '03' else -78) * stage(37, 47)
        elif name.startswith('Fixing'):
            y = 24 * stage(37, 46)
            x = 16 * stage(46, 52)
        elif name.startswith('Carrier'):
            y = -16 * stage(25, 43)
    elif key in ('05', '06'):
        # Despejar axialmente la leva, retirar el clip en su plano y sacar el rotor.
        if key == '05':
            lift = 14 * stage(0, 16)
        else:
            lift = 30 * stage(0, 32)
        if name.startswith('Cam'):
            y = 14 * stage(0, 16)
            x = -31 * stage(16, 34)
            z = -11 * stage(16, 34)
        elif name.startswith('Retainer'):
            z = 33 * stage(4, 30)
        elif name.startswith('Core'):
            y = -27 * stage(16, 38)
            x = 28 * stage(38, 52)
            z = -16 * stage(38, 52)
    else:
        assert key == '07'
        if name.startswith(('Rod', 'Knob')):
            z = 62 * stage(0, 45)
        elif name == 'Guide • snap lip':
            z = 9 * stage(45, 52)
        else:
            z = -11 * stage(0, 20)
    local = obj.matrix_basis.to_3x3() @ Vector((x,y,z))
    # Espaciar las filas del banco al desplegarlo. Cada conjunto conserva su referencia.
    row = 50 if key in ('01', '02') else (-44 if key in ('05','06','07') else 0)
    local += obj.parent.matrix_world.inverted().to_3x3() @ Vector((0,row*stage(0, 26),lift))
    return local * .001


rest = {obj: obj.location.copy() for obj in parts}
for frame in range(1, 151):
    if 1 < frame < 14 or 66 < frame < 88 or 137 < frame < 150:
        continue
    t = max(0, min(52, frame - 14, (137-frame)*52/49))
    scene.frame_set(frame)
    for obj in parts:
        if not path(obj, 52).length:
            continue
        obj.location = rest[obj] + path(obj, t)
        obj.keyframe_insert('location', frame=frame)
for obj in parts:
    ad = obj.animation_data
    if ad and ad.action:
        for layer in ad.action.layers:
            for strip in layer.strips:
                for curve in strip.channelbag(ad.action_slot).fcurves:
                    for key in curve.keyframe_points:
                        key.interpolation = 'LINEAR'
scene.frame_set(1)
scene.camera = scene.objects['09   Separation']
scene.camera.data.ortho_scale = .605
scene.camera.location += scene.camera.matrix_world.to_3x3() @ Vector((0, .026, 0))
guide = bpy.data.texts.new('00 | R35 • Herrajes')
guide.write('''SJ413Q de 1984 · Puerta izquierda · R35
Cámara 09. F1 armado, F14–66 separación por etapas, F88–137 retorno.
Los grupos 01–02, 03–04 y 05–06 son vistas complementarias de las mismas piezas.
La varilla permanece unida al botón. La leva conserva el asiento del remache.
El pasador interior se representa extraíble con tapa fija en el ojal.
Los rotores 05 y 06 tienen una ventana con cinco láminas ilustrativas y dos guías.
Las dimensiones y el orden de extracción son propuestas digitales.
La escena no determina el código de la llave ni el proceso de reparación real.
''')
scene.name = 'SJ413Q R35 | Door hardware'
out = Path(sys.argv[-1]) / 'SJ413Q_1984_Herrajes.blend'
assert bpy.ops.wm.save_as_mainfile(filepath=str(out), compress=True) == {'FINISHED'}
assert bpy.ops.wm.open_mainfile(filepath=str(out), load_ui=False, use_scripts=False) == {'FINISHED'}
