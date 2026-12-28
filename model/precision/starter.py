"""Ajuste de la toma de arranque. Eje X, cotas locales en mm y ángulos en radianes."""


def refine_starter():
    """Reconstruir engrane y guiado en la copia R35, sin modificar el cigüeñal."""
    from math import sin, cos, tan, sqrt, atan2, acos, radians, degrees, pi, tau, hypot
    import bmesh
    import bpy
    from mathutils import Vector, Matrix

    objects = bpy.data.objects
    crank = objects['R08 / crank']
    drive = objects['R15 / Starter drive']
    pin = objects['R15 / Nine tooth pinion']
    ring = objects['Ring gear']
    shaft = objects['R15 / Bendix shaft']
    assert pin.parent == drive and ring.parent == crank
    assert not drive.parent and not crank.parent
    assert not shaft.animation_data and not shaft.parent
    assert pin.matrix_parent_inverse.is_identity or pin.matrix_parent_inverse.translation.length < 1e-6
    # Medir los ejes originales. El desplazamiento de entrada solo cambia X.
    y, z = ((drive.location - crank.location) * 1000)[1:]
    distance, axis = hypot(y, z), atan2(z, y)
    assert abs(distance - 139.65) < .01

    def track(o, path):
        ad = o.animation_data
        return next(f for layer in ad.action.layers for strip in layer.strips
                    for f in strip.channelbag(ad.action_slot).fcurves
                    if f.data_path == path and f.array_index == 0)

    def keys(fc, values):
        ks = fc.keyframe_points
        ks.clear()
        ks.add(len(values))
        ks.foreach_set('co', [v for pair in values for v in pair])
        for k in ks:
            k.interpolation = 'LINEAR'
        fc.update()

    turn = track(crank, 'rotation_euler')
    start = turn.evaluate(509)
    assert abs(turn.evaluate(505) - start) < 1e-6
    assert abs(turn.evaluate(520) - turn.evaluate(517)) < 1e-6
    assert abs(degrees(turn.evaluate(517) - start) - 48) < .005
    ratio = 100 / 8
    module = 2 * distance / 108
    pressure = radians(24)
    rp = 4 * module
    # Holgura en el círculo primitivo. El engrane recoge la mitad del juego
    # en F508–509. Dejar 1 µm tangencial frente al error de redondeo.
    backlash = .110
    settle = (backlash / 2 - .001) / rp
    half_pin = 2.82
    half_ring = pi * module / 2 - half_pin - backlash / 2

    def replace(o, verts, faces, finish=()):
        mesh = bpy.data.meshes.new('R36 / ' + o.name)
        mesh.from_pydata([(x/1000, y/1000, z/1000) for x, y, z in verts], [], faces)
        mesh.update()
        for mat in o.data.materials:
            mesh.materials.append(mat)
        for i in finish:
            mesh.polygons[i].material_index = 1
        bm = bmesh.new()
        bm.from_mesh(mesh)
        bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
        assert all(e.is_manifold and e.is_contiguous for e in bm.edges)
        assert bm.calc_volume(signed=True) > 0
        bm.to_mesh(mesh)
        bm.free()
        o.modifiers.clear()
        o.data = mesh

    def wheel(o, n, phase, half, root, tip, bore, bands):
        # Flancos conjugados. En la rueda de 8 dientes unir la base de
        # la evolvente al pie por un tramo aliviado fuera de la línea activa.
        pitch = n * module / 2
        base = pitch * cos(pressure)
        angle = half / pitch + tan(pressure) - pressure
        a = sqrt(max((root / base)**2 - 1, 0))
        b = sqrt((tip / base)**2 - 1)
        steps = 32 if n == 8 else 14
        flank = []
        if root < base:
            flank += [(root, angle + .024), (root + .23, angle + .005)]
        for i in range(steps + 1):
            u = a + (b - a)*i/steps
            flank.append((base*sqrt(1+u*u), angle - u + atan2(u, 1)))
        assert 0 < flank[-1][1] < flank[0][1] < pi/n
        tooth = [(r, -t) for r,t in flank] + [(tip,0)] + flank[::-1] + [(root, pi/n)]
        verts, faces, finish = [], [], []
        def point(x, r, t):
            verts.append((x, r*cos(t), r*sin(t)))
        for x, lead in bands:
            for j in range(n):
                center = phase + tau*j/n
                for r, t in tooth:
                    # Chaflán axial, más ancho en la cara que entra primero.
                    relief = lead * (r-root)/(tip-root)
                    point(x, r - relief, center + t * (1 - relief/tip))
        size = len(tooth) * n
        # Mismo orden angular en el agujero y las tapas para evitar caras cruzadas.
        for x in (bands[-1][0], bands[0][0]):
            for j in range(n):
                for r, t in tooth:
                    point(x, bore, phase + tau*j/n + t)
        loops = len(bands) + 2
        for k in range(loops):
            row, nxt = k*size, ((k+1)%loops)*size
            for i in range(size):
                j = (i+1)%size
                if n == 8 and k in (0, len(bands)-2):
                    finish.append(len(faces))
                faces.append((row+i, row+j, nxt+j, nxt+i))
        replace(o, verts, faces, finish)
        return sqrt(tip*tip-base*base) - pitch*sin(pressure)

    # La fase de la corona se calcula respecto al cigüeñal ya animado.
    ring_path = wheel(ring, 100, axis-start, half_ring, 125.32, 130.76, 124.02,
                      [(-5.5,.24), (-5.14,0), (5.33,0), (5.5,.12)])
    pin_path = wheel(pin, 8, axis+pi+pi/8, half_pin, 8.22, 14, 6,
                     [(-5,.18), (-4.78,0), (4.20,0), (5,.58)])
    contact_ratio = (pin_path + ring_path)/(pi*module*cos(pressure))
    assert ring_path < rp*sin(pressure) and contact_ratio > 1.2
    pin.name = 'R15 / Eight tooth pinion'
    pin.data.name = 'R36 / 8T · Piñón de arranque'
    ring.data.name = 'R36 / 100T · Corona de arranque'
    pin['R36'] = '8 dientes. Medidas de referencia SD5004. Ver docs/precision/arranque.md.'
    ring['R36'] = '100 dientes. Volante 12620-83000. Perfil ajustado al entrecentros del modelo.'

    def revolve(obj, profile, solid=False, count=96):
        # Coordenadas de cada estación en X del vehículo. Las caras de
        # revolución comparten aristas y el eje macizo se cierra en ambos extremos.
        verts = [(x-obj.location.x*1000, r*cos(i*tau/count), r*sin(i*tau/count))
                 for x,r in profile for i in range(count)]
        faces = []
        for j in range(len(profile)-int(solid)):
            a, b = j*count, (j+1)%len(profile)*count
            for i in range(count):
                k = (i+1)%count
                faces.append((a+i, a+k, b+k, b+i))
        if solid:
            faces.extend((tuple(range(count)),tuple(range(len(verts)-count,len(verts)))))
        replace(obj, verts, faces)

    # Los aros de acabado originales atravesaban el volante y la corona.
    for name, sign in [('Gear face.004', -1), ('Gear face.005', 1)]:
        x = 382 + 5.5*sign
        revolve(objects[name], [(x+sign*dx, r) for dx,r in
                [(.01,124.02),(.01,125.24),(.46,125.24),(.64,125.06),(.64,124.02)]], count=200)
    # Escalón junto al casquillo, guía de Ø11,86 y tope de fin de carrera.
    revolve(shaft, [(351.6,3.68),(351.92,4),(362.64,4),(362.64,5.62),(362.95,5.93),
                    (387.55,5.93),(387.55,7.33),(387.78,7.56),(389.67,7.56),(389.90,7.33),
                    (389.90,4),(393.18,4),(393.50,3.68)], solid=True)
    # Ampliar el paso solo donde circula el piñón. Conservar el apoyo
    # del casquillo detrás del nuevo escalón. Operar en una escena ligera.
    bench = bpy.data.scenes.new('R36 · Paso del piñón')
    saved = bpy.context.window.scene
    cuts = {}
    try:
        bpy.context.window.scene = bench
        for name, x0, x1, radius in [
            ('Flywheel', 370, 389.52, 60.18),
            ('Starter barrel', 351.44, 365, 12.81),
            ('Starter cap.001', 362.75, 374, 14.34),
            ('Bellhousing', 365, 396, 14.34),
            ('Bellhousing lip', 365, 376, 14.34),
            ('Starter pinion housing', 363, 396, 14.34),
        ]:
            o = objects[name]
            hub = name == 'Flywheel'
            assert (o.parent == crank if hub else not o.parent) and not o.animation_data
            dummy = o.copy()
            if hub:
                # Asiento ciego del inserto R09. Conservar el plano del disco
                # de embrague, los redondeos y el sistema local del volante.
                dummy.parent = None
                dummy.matrix_world = Matrix.Translation(o.location)
            bench.collection.objects.link(dummy)
            cut_mesh = bpy.data.meshes.new('R36 bore')
            cutter = bpy.data.objects.new('R36 bore', cut_mesh)
            bench.collection.objects.link(cutter)
            cutter.location = crank.location if hub else Vector((0,drive.location.y,drive.location.z))
            revolve(cutter, [(x0,radius),(x1,radius)], solid=True, count=32 if hub else 96)
            bpy.data.meshes.remove(cut_mesh)
            mod = dummy.modifiers.new('Alojamiento', 'BOOLEAN')
            mod.object, mod.operation, mod.solver = cutter, 'DIFFERENCE', 'EXACT'
            graph = bpy.context.evaluated_depsgraph_get()
            graph.update()
            mesh = bpy.data.meshes.new_from_object(dummy.evaluated_get(graph))
            mesh.name = 'R36 / ' + name
            bm = bmesh.new()
            bm.from_mesh(mesh)
            faults = sum(not (e.is_manifold and e.is_contiguous) for e in bm.edges)
            assert faults == 0 and bm.calc_volume(signed=True) > 0, (name, faults)
            bm.free()
            cuts[name] = radius
            o.modifiers.clear()
            o.data = mesh
            tmp = cutter.data
            bpy.data.objects.remove(cutter, do_unlink=True)
            bpy.data.meshes.remove(tmp)
            bpy.data.objects.remove(dummy, do_unlink=True)
    finally:
        bpy.context.window.scene = saved
        bpy.data.scenes.remove(bench)

    # Local al arranque, sin retemporizar motor ni indicadores.
    def ease(t):
        return t*t*(3-2*t)
    stroke = [(505+i/4, (.3685 + .0135*ease(i/16))) for i in range(17)]
    stroke += [(517+i/4, (.382 - .0135*ease(i/12))) for i in range(13)]
    keys(track(drive, 'location'), stroke)
    spin = [(i,-ratio*(turn.evaluate(i)-start)) for i in range(509,518)]
    keys(track(drive, 'rotation_euler'),
         [(508,0)] + [(i,angle-settle) for i,angle in spin] + [(518,spin[-1][1])])
    shaft.keyframe_insert('rotation_euler', index=0, frame=509)
    keys(track(shaft, 'rotation_euler'), spin)
    return dict(teeth=[100,8], axis_distance_mm=distance, module_mm=module,
                pressure_deg=degrees(pressure), profile_contact_ratio=contact_ratio,
                stroke_mm=13.5, backlash_mm=backlash, approach_deg=degrees(settle),
                pinion_rotation_deg=degrees(spin[-1][1]), bores_mm_radius=cuts)
