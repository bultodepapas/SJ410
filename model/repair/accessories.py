"""Mecanismos interiores y ramales ilustrativos del SJ413Q. Cotas locales en mm."""
from math import cos, sin, tau, radians
import bpy
from mathutils import Matrix, Vector


def _finish(name, vertices, faces):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata([tuple(v / 1000 for v in xyz) for xyz in vertices], [], faces)
    mesh.update()
    return mesh


def replace_rotor(obj, sign=1):
    """Rotor seccionado, cinco láminas testigo y dos guías en una sola malla.

    El tetón apunta hacia +Y en LH y en el banco, hacia −Y en RH. La ventana
    de inspección pertenece solo al rotor. Se conserva el alojamiento original.
    """
    pts, faces, brass = [], [], []
    # Perfil de R34 medido respecto al origen de Core • rotor. Hombro y
    # tetón originales. Una décima de alivio frente al obturador.
    profile = [(5.70, -9.75), (5.70, -10.11), (6.84, -10.11), (6.94, -10.01),
               (6.94, -9.75), (6.94, .58), (6.94, 1.52), (6.61, 2.02),
               (2.62, 2.02), (2.62, 4.72), (0, 4.72), (0, 1.05), (5.70, 1.05), (5.70, .58)]
    rings = []
    for r, y in profile:
        ring = []
        for j in range(64 if r else 1):
            ring.append(len(pts))
            pts.append((r*cos(tau*j/64), y, r*sin(tau*j/64)))
        rings.append(ring if r else ring*64)
    for i, row in enumerate(rings):
        nxt = rings[(i+1) % len(rings)]
        if i == 10:
            continue
        for j in range(64):
            if i in (4, 13) and 6 <= j < 26:
                continue
            k = (j+1) % 64
            faces.append(tuple(dict.fromkeys((row[j], nxt[j], nxt[k], row[k]))))
    edge_start = len(faces)
    for j in range(6, 26):
        faces.extend([(rings[4][j], rings[4][j+1], rings[0][j+1], rings[0][j]),
                      (rings[5][j+1], rings[5][j], rings[13][j], rings[13][j+1])])
    faces += [(rings[5][6],rings[4][6],rings[0][6],rings[13][6]),
              (rings[4][26],rings[5][26],rings[13][26],rings[0][26])]
    faces[edge_start:] = [tuple(reversed(f)) for f in faces[edge_start:]]
    # Cada lámina es un aro cerrado de sección rectangular. La misma abertura
    # en todas ellas evita atribuir al coche un código de llave desconocido.
    for i in range(5):
        b = len(pts)
        cy = -8.64 + 1.98*i
        for x, z, depth in [(1.25, 3.17, -.32), (3.50, 4.09, -.32),
                            (3.50, 4.09, .32), (1.25, 3.17, .32)]:
            pts.extend([(a*x, cy+depth, c*z) for a,c in [(1,1),(-1,1),(-1,-1),(1,-1)]])
        for j in range(4):
            for k in range(4):
                brass.append(len(faces))
                o, p = b+4*j, b+4*((j+1)%4)
                faces.append((o+k,p+k,p+(k+1)%4,o+(k+1)%4))
    for cx in (-4.04, 4.04):
        b = len(pts)
        for y in (-9.58, .95):
            pts.extend([(cx+a*.42, y, c*2.75) for a,c in [(1,1),(-1,1),(-1,-1),(1,-1)]])
        faces += [(b,b+1,b+2,b+3),(b+7,b+6,b+5,b+4)]
        faces.extend((b+j,b+4+j,b+4+(j+1)%4,b+(j+1)%4) for j in range(4))
    if sign < 0:
        pts = [(x,-y,z) for x,y,z in pts]
        faces = [tuple(reversed(f)) for f in faces]
    mesh = _finish('R35 / Rotor de inspección', pts, faces)
    mesh.materials.append(obj.data.materials[0])
    mesh.materials.append(next((m for m in bpy.data.materials if 'Yellow passivation' in m.name),
                               obj.data.materials[0]))
    for i in brass:
        mesh.polygons[i].material_index = 1
    obj.data = mesh
    # El bisel del sólido anterior no se aplica a las caras de las láminas.
    for mod in list(obj.modifiers):
        if mod.type in ('BEVEL', 'WEIGHTED_NORMAL'):
            obj.modifiers.remove(mod)
    obj['R35'] = 'Sección ilustrativa, sin codificación. Cinco láminas y dos guías.'


def _tube(col, name, points, radius, mat, parent=None, sign=1):
    """Polilínea editable en milímetros en el espacio de reposo de la puerta."""
    data = bpy.data.curves.new(name, 'CURVE')
    data.dimensions = '3D'
    data.bevel_depth = radius / 1000
    data.bevel_resolution = 2
    data.use_fill_caps = True
    data.materials.append(mat)
    spline = data.splines.new('POLY')
    spline.points.add(len(points)-1)
    for p, (x,y,z) in zip(spline.points, points):
        p.co = (x/1000, sign*y/1000, z/1000, 1)
    obj = bpy.data.objects.new(name, data)
    col.objects.link(obj)
    if parent:
        # Los ejes de control R24/R34 tienen matriz inversa de la bisagra.
        # No depender de la evaluación del coche completo durante la carga.
        obj.parent = parent
        obj.matrix_parent_inverse = parent.matrix_basis.inverted()
        if parent.name.endswith(' / Depress'):
            obj.matrix_parent_inverse = Matrix.Translation((-1.411,-sign*.639,-.7044))
    obj['R35'] = 'Recorrido tentativo. Anclajes de R34. Cotas sin verificar en el coche.'
    return spline.points


def _follow(points, indices, control, attr, formulas):
    """Los extremos de cada varilla siguen el mando al editar y al reproducir."""
    for i in indices:
        p = points[i]
        for axis, expression in formulas.items():
            d = p.driver_add('co', axis).driver
            var = d.variables.new()
            var.name = 'q'
            var.type = 'SINGLE_PROP'
            var.targets[0].id = control
            var.targets[0].data_path = attr
            d.expression = f'{p.co[axis]:.10f}+({expression})*0.001'


def _sequence(obj, prop, axis, keyframes):
    for frame, value in keyframes:
        getattr(obj, prop)[axis] = value
        obj.keyframe_insert(prop, index=axis, frame=frame)


def _link(scene, col, anchor):
    active = set(scene.collection.children_recursive)
    holder = next((c for c in anchor.users_collection if c in active), scene.collection)
    holder.children.link(col)


def _door(scene, side, s):
    door = scene.objects[f'Door swing {s}']
    def part(spec):
        return scene.objects[f'R34 / {side} {spec}']
    rotor = part('cylinder / Core • rotor')
    replace_rotor(rotor, -s)
    key = part('cylinder / Turn key')
    inside = part('release / Pull inside')
    button = part('lock button / Depress')
    outside = scene.objects[f'R24 / {side} / Raise handle']
    catch = scene.objects[f'R24 / {side} / Striker release']
    zinc = part('cylinder / Cam • pierced tail').data.materials[0]
    steel = part('lock button / Rod • stub').data.materials[0]
    nylon = part('outside / Pull • linkage bush').data.materials[0]
    col = bpy.data.collections.new(f'R35 | {side} enlaces de cerradura')
    _link(scene, col, rotor)

    def rod(label, pts, r=.97, mat=steel, parent=door):
        return _tube(col, f'R35 / {side} / {label}', pts, r, mat, parent, s)

    _sequence(key, 'rotation_euler', 1, [(31,0),(38,radians(25)),(46,0),
                                         (49,0),(56,radians(-25)),(64,0)])
    _sequence(button, 'location', 2, [(31,.7044),(38,.6914),(49,.6914),(56,.7044)])
    _sequence(inside, 'rotation_euler', 2, [(93,0),(99,-s*radians(20)),
                                             (102,-s*radians(20)),(110,0)])
    # El seguro corre por detrás de la guía trasera. La leva conserva su
    # retorno a cero con el botón enclavado. Los dos tramos se unen en la guía.
    rod('Guía del seguro', [(1478,666,535),(1488,666,535)], 3.1, nylon)
    rod('Guía superior', [(1478,666,550),(1488,666,550)], 3.1, nylon)
    rod('Soporte del selector', [(1488,666,535),(1488,666,550),
                                 (1495.5,667,549)], 1.65, zinc)
    rod('Gatillo de bloqueo', [(1483,666,557),(1483,666,529),
                                (1488,665,527)], 1.45, zinc, button)
    rod('Varilla del botón', [(1411,639,648.4),(1411,639,644),(1420,649.8,638),
                               (1457,649.8,597),(1478,666,557),(1483,666,557)],
        1.02, steel, button)
    rod('Empalme del botón', [(1411,639,647.4),(1411,639,650.1)], 2.15, nylon, button)
    lock = rod('Varilla de la leva', [(1357.4,686.2,586),(1357.4,690.8,586),
                                       (1365,690.8,586),(1409,688,576),(1478,688,562),
                                       (1483,685,559),(1483,674,559),(1483,666,553)])
    _follow(lock, [0,1,2], key, 'rotation_euler[1]',
            {0:'14.402*(cos(q)-1)', 2:'-14.402*sin(q)'})
    _follow(lock, [6,7], button, 'location[2]', {2:'1000*q-704.4'})
    rod('Rótula del seguro', [(1483,666,551),(1483,666,555)], 2.25, nylon, button)

    # El acoplamiento al eje de la uña queda en el lado interior del vidrio.
    rod('Prolongación del eje', [(1480,662,514.8),(1494.85,662,514.8)], 1.86, zinc, catch)
    for x,label in [(1481,'interior'),(1490,'exterior')]:
        rod('Balancín '+label, [(x,662,514.8),(x,658,514.8)], 1.8, zinc, catch)
        rod('Casquillo '+label, [(x-1.6,658,514.8),(x+1.6,658,514.8)], 2.15, nylon, catch)
    def follow_catch(points):
        _follow(points, [-1,-2], catch, 'rotation_euler[0]',
                {1:f'{s*4}*(1-cos(q))', 2:f'{-s*4}*sin(q)'})

    ext = rod('Varilla exterior', [(1352,689.92,659.25),(1359,689.92,659.25),
                                   (1364,687.3,657),(1388,687.3,649),(1455,688,576),(1475,687,533),
                                   (1476,683,525),(1486,677,521),(1486,658,514.8),
                                   (1490,658,514.8)])
    _follow(ext, [0,1], outside, 'rotation_euler[0]',
            {1:f'{s*9.58}*(1-cos(q))+.75*sin(q)', 2:f'{-s*9.58}*sin(q)+.75*(1-cos(q))'})
    follow_catch(ext)
    rod('Reenvío interior', [(830,620,590.3),(830,620,592),(830,634,592)],
        1.8, zinc, inside)
    rod('Pivote de reenvío', [(830,634,589.5),(830,634,594.5)], 2.3, nylon, inside)
    inn = rod('Varilla interior', [(830,634,592),(830,649.8,592),
                                   (869,649.8,590),(1397,649.8,590),(1455,649.8,539),
                                   (1477,658,514.8),(1481,658,514.8)], .89)
    _follow(inn, [0], inside, 'rotation_euler[2]',
            {0:f'{-s*14}*sin(q)', 1:f'{s*14}*(cos(q)-1)'})
    _follow(inn, [1,2], inside, 'rotation_euler[2]', {0:f'{-s*14}*sin(q)'})
    follow_catch(inn)
    return len(col.objects)


def _looms(scene):
    col = bpy.data.collections.new('R26 | R35 derivaciones del mazo de cabina')
    _link(scene, col, scene.objects['R26 / Cabin / wrapped harness'])
    wrap = scene.objects['R26 / Cabin / wrapped harness.002'].data.materials[0]
    boot = scene.objects['R31 / Feed / rubber neck'].data.materials[0]
    def lead(name, pts, radius, material=wrap):
        return _tube(col, 'R35 / Mazo / '+name, pts, radius, material)
    for side,s,tail in [
        ('LH',-1,[(488,-595,719),(510,-574,714),(520,-561,705)]),
        ('RH',1,[(489,610,717),(502,607,683),(511,602,640),(528,592,610)])]:
        lead('Faro '+side, [(425.42,s*660,766),(434,s*660,766),
                             (445,s*656,766),(459,s*638,762),(471,s*619,758),
                             (476,s*614,752),(476,s*614,730)]+tail, 2.8)
        lead('Desahogo '+side, [(426,s*660,766),(433,s*660,766)], 3.9, boot)
    lead('Bajada por parante LH', [(738,-595,1272),(723,-607,1267),
                                   (700,-627,1253),(685,-638,1230),(495,-642,879),
                                   (464,-638,821),(464,-638,788),(459,-638,762)], 4.3)
    lead('Conector de techo', [(738,-595,1272),(723,-607,1267)], 5.7, boot)
    lead('Encendido', [(455.8,280,437),(476,280,437),(493,281,448),
                        (504,282,478),(521,282,563),(534,282,610),(550,282,634),
                        (571.75,281.31,646.125)], 3.95)
    lead('Cuello de encendido', [(456,280,437),(470,280,437)], 5.8, boot)
    return len(col.objects)


def apply(scene):
    """Modificar una copia de R34 en reposo. No cambiar la escena activa."""
    steps = _openings(scene)
    return {side:_door(scene, side, sign) for side,sign in [('LH',-1),('RH',1)]} | {
        'steps':steps,'loom': _looms(scene), 'rotors_updated': 2}


def _openings(scene):
    """Calar las piezas de paso en una escena auxiliar sin activar el vehículo."""
    import bmesh
    tmp = bpy.data.scenes.new('R35 / Pasos de enlace')
    blocks = []
    results = {}
    def slot(name, spans):
        source = scene.objects[name]
        matrix = source.matrix_basis.copy()
        if source.parent:
            matrix = source.parent.matrix_basis @ source.matrix_parent_inverse @ matrix
        dummy = bpy.data.objects.new('Copia de trabajo',source.data)
        tmp.collection.objects.link(dummy)
        blocks.append(dummy)
        for a,b in spans:
            bm = bmesh.new()
            if name.startswith('R27'):
                bmesh.ops.create_cone(bm,cap_ends=True,cap_tris=False,segments=20,
                                      radius1=.5,radius2=.5,depth=1)
                if abs(a[0]-b[0]) > abs(a[2]-b[2]):
                    bmesh.ops.rotate(bm,verts=list(bm.verts),matrix=Matrix.Rotation(tau/4,3,'Y'))
            else:
                bmesh.ops.create_cube(bm, size=1)
            a,b = Vector(tuple(map(min,a,b))),Vector(tuple(map(max,a,b)))
            for v in bm.verts:
                v.co = matrix.inverted() @ ((a+b)*.0005 + (b-a)*v.co*.001)
            bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
            if bm.calc_volume(signed=True)<0:
                bmesh.ops.reverse_faces(bm, faces=list(bm.faces))
            data = bpy.data.meshes.new('Acceso')
            bm.to_mesh(data)
            bm.free()
            cutter = bpy.data.objects.new('Acceso',data)
            tmp.collection.objects.link(cutter)
            blocks.append(cutter)
            mod = dummy.modifiers.new('Paso','BOOLEAN')
            mod.operation = 'DIFFERENCE'
            mod.solver = 'EXACT'
            mod.object = cutter
        return dummy
    jobs = {}
    for side,s in [('LH',-1),('RH',1)]:
        def region(x1,x2,y1,y2,z1,z2):
            return ((x1,s*y1,z1),(x2,s*y2,z2))
        pocket = region(826.9,838.1,624,649.2,588.7,595.3)
        plunger = region(1408.1,1422,635.8,649.2,621,664)
        card = 'Door card'+('.001' if s>0 else '')
        jobs[card] = slot(card,[pocket,plunger])
        for label in ('Tub • radiused lip','Tub • floor','Carrier • wings'):
            name = f'R34 / {side} release / {label}'
            jobs[name] = slot(name,[pocket])
        name = f'R34 / {side} outside / Bowl • scooped return'
        jobs[name] = slot(name,[region(1362,1379,684,689.6,647.2,660.8)])
    sill = 'R27 / Frame / hollow sill'
    ports = [((458.5,-643.5,788),(469.5,-632.5,822))]
    for sign in (-1,1):
        ports += [((420,sign*660-4.5,761.5),(440,sign*660+4.5,770.5)),
                  ((471.5,sign*614-4.5,730),(480.5,sign*614+4.5,752))]
    jobs[sill] = slot(sill,ports)
    with bpy.context.temp_override(scene=tmp, view_layer=tmp.view_layers[0]):
        dg = bpy.context.evaluated_depsgraph_get()
        for name,dummy in jobs.items():
            mesh = bpy.data.meshes.new_from_object(dummy.evaluated_get(dg))
            src = scene.objects[name]
            bm = bmesh.new()
            bm.from_mesh(src.data)
            before = bm.calc_volume(signed=True)
            bm.clear()
            bm.from_mesh(mesh)
            volume = bm.calc_volume(signed=True)
            defects = sum(not (e.is_manifold and e.is_contiguous) for e in bm.edges)
            bm.free()
            if defects or not before*.85 < volume < before:
                print('Paso descartado',name,defects,len(mesh.polygons),flush=True)
                bpy.data.meshes.remove(mesh)
                continue
            results[name] = [len(src.data.polygons),len(mesh.polygons)]
            src.data = mesh
            src['R35'] = 'Paso provisional para enlace de la cerradura.'
    for obj in blocks:
        data = obj.data
        bpy.data.objects.remove(obj, do_unlink=True)
        if data.users==0:
            bpy.data.meshes.remove(data)
    bpy.data.scenes.remove(tmp)
    return results
