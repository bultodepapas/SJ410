"""Fijaciones del rin. Perfiles en mm en el plano local del rin, +Z hacia fuera."""
import bpy
import bmesh
from math import sin, cos, tau, pi, sqrt, hypot
from mathutils import Vector, Matrix

PITCH = 1.25
N = 36
NAMES = ('Wheel stud','Stud shoulder','Stud tip','Lug collar','Conical seat','Wheel nut')
CODES = ('FL','FR','RL','RR')


def suffix(i):
    return f'.{i:03d}' if i else ''


def solid(name, profile, hole=False, segments=N):
    # De abajo hacia arriba por la generatriz exterior. El retorno interior
    # comparte la primera y última corona. Las caras de extremo son planas.
    verts, faces = [], []
    for z, radius in profile:
        for k in range(segments):
            angle = tau*k/segments
            r = radius(angle) if callable(radius) else radius
            verts.append((r*cos(angle)/1000, r*sin(angle)/1000, z/1000))
    for j in range(len(profile) if hole else len(profile)-1):
        a, b = j*segments, (j+1)*segments % len(verts)
        for k in range(segments):
            q = (k+1)%segments
            faces.append((a+k,a+q,b+q,b+k))
    if not hole:
        faces += [tuple(reversed(range(segments))),tuple(range(len(verts)-segments,len(verts)))]
    m = bpy.data.meshes.new('R36 / '+name)
    m.from_pydata(verts,[],faces)
    m.update()
    return m


def thread(z, clearance=0):
    # Perfil truncado de rosca derecha con dos flancos y dos mesetas.
    def r(angle):
        phase = abs((z/PITCH-angle/tau+.5)%1-.5)
        return 5.35+min(.65, max(0., (.405-phase)*PITCH*sqrt(3)))+clearance
    return (z,r)


def profiles():
    def hexagon(a):
        return 9.5/cos(a%(pi/3)-pi/6)
    def knurl(a):
        return 6.12 if round(a*N/tau)%2 else 5.95

    def shank(front):
        z = 0 if front else -13
        start = [(z,6.12),(z+.3,knurl),(9.65,knurl),(10.,6.)] if front else [(z,6.045),(9.5,6.045),(10.,6.)]
        return start+[(13.25,6.)]+[thread(i/12) for i in range(162,415)]

    def head(z):
        return [(z-4.5,7.65),(z-4.0,8.15),(z-.25,8.15),(z,7.9)]

    # La copa queda dentro del rebaje de radio 13,16 de R20.
    def cone(z):
        return 7.1+(z-14)/sqrt(3)
    return {
        'Wheel stud': solid('Espárrago delantero M12 × 1,25',shank(True)),
        'Wheel stud rear': solid('Espárrago trasero M12 × 1,25',shank(False)),
        'Stud shoulder': solid('Cabeza delantera',head(0)),
        'Stud shoulder rear': solid('Cabeza trasera',head(-13)),
        'Stud tip': solid('Salida de rosca', [thread(i/12) for i in range(414,451)]+[(38.,5.1)]),
        'Lug collar': solid('Copa de asiento',[(14.,12.23),(14.35,12.58),(19.55,12.58),
            (19.95,12.18),(19.95,cone(19.95)),(14.,cone(14.))],True,144),
        'Conical seat': solid('Asiento de tuerca 60°',[(14.8,cone(14.8)-.003),(20.,cone(20.)-.003),
            (20.4,10.0),(20.5,9.35),(20.5,6.44),(14.8,6.44)],True,144),
        'Wheel nut': solid('Tuerca abierta SW19',[(20.5,9.35),(21.15,hexagon),(34.,hexagon),
            (34.8,9.35),(34.8,6.55)]+[thread(i/12,.175+.56*max(0,1-min(410-i,i-255)/6)) for i in range(410,254,-1)]+[(20.5,6.55)],True)
    }


def drill(bench, shell, rim, centers):
    # Las piezas del resto del vehículo y los estudios R20 retienen su malla.
    bm = bmesh.new()
    for x, y in centers:
        mat = Matrix.Translation((x,y,.005))
        bmesh.ops.create_cone(bm,cap_ends=True,cap_tris=False,segments=48,
            radius1=.00617,radius2=.00617,depth=.016,matrix=mat)
    me = bpy.data.meshes.new('Taladros de prueba')
    bm.to_mesh(me)
    bm.free()
    cutter = bpy.data.objects.new('Útil temporal',me)
    bench.collection.objects.link(cutter)
    cutter.matrix_world = rim.matrix_world
    mod = shell.modifiers.new('Pasos de espárragos','BOOLEAN')
    mod.operation='DIFFERENCE'
    mod.solver='EXACT'
    mod.object=cutter
    dg = bpy.context.evaluated_depsgraph_get()
    dg.update()
    baked = bpy.data.meshes.new_from_object(shell.evaluated_get(dg),depsgraph=dg)
    baked.name = 'R36 / '+shell.name
    shell.modifiers.clear()
    shell.data=baked
    bpy.data.objects.remove(cutter,do_unlink=True)
    bpy.data.meshes.remove(me)
    bm=bmesh.new()
    bm.from_mesh(baked)
    assert len(bm.faces)>4032 and all(e.is_manifold for e in bm.edges),shell.name
    bm.free()


def refine_wheels():
    src=bpy.context.scene
    bench=bpy.data.scenes.new('Preparación de fijaciones')
    def link(o):
        if o.name in bench.objects:return
        if o.parent:link(o.parent)
        bench.collection.objects.link(o)
    for code in CODES:
        link(src.objects['R20 / '+code+' / Six paired spokes and drop centre'])
    for i in range(20):
        for name in NAMES:
            link(src.objects[name+suffix(i)])
    for i in range(2):link(src.objects['Hub barrel'+suffix(i)])
    bpy.context.window.scene=bench
    bench.frame_set(31)
    meshes=profiles()
    report={}
    for j,code in enumerate(CODES):
        rim=bench.objects['R20 / '+code+' / Six paired spokes and drop centre']
        centers=[]
        for i in range(5*j,5*(j+1)):
            stud=bench.objects['Wheel stud'+suffix(i)]
            x,y,_=rim.matrix_world.inverted() @ stud.matrix_world.translation
            assert abs(hypot(x,y)-.06985)<.00001
            centers.append((x,y))
            for name in NAMES:
                o=bench.objects[name+suffix(i)]
                assert o.parent==rim.parent and not o.animation_data
                k=name+(' rear' if j>=2 and name in NAMES[:2] else '')
                m=meshes[k]
                if not m.materials:m.materials.append(o.data.materials[0])
                o.modifiers.clear()
                o.data=m
                # Al compartir exactamente el sistema de referencia de la llanta
                # se conserva la fase de rosca en el giro y la suspensión.
                o.matrix_parent_inverse=rim.matrix_parent_inverse
                o.matrix_basis=rim.matrix_basis @ Matrix.Translation((x,y,0))
                o['R36 · Fijación']=code+' / '+str(i%5+1)
                o['R36 · Pieza']=m.name
        if j<2:drill(bench,bench.objects['Hub barrel'+suffix(j)],rim,centers)
        report[code]=[[round(x*1000,5),round(y*1000,5)] for x,y in centers]
    bpy.context.window.scene=src
    bpy.data.scenes.remove(bench)
    return report


def bolt_scene(src):
    """Tomar las mismas seis mallas de la rueda izquierda para el ensayo."""
    sc=bpy.data.scenes.new('R36 / 07 · Tuerca de rueda')
    sc.unit_settings.system='METRIC'
    sc.unit_settings.length_unit='MILLIMETERS'
    sc.world=src.world
    sc.render.engine='CYCLES'
    sc.cycles.samples=32
    sc.render.resolution_x=1440
    sc.render.resolution_y=900
    sc.render.resolution_percentage=100
    sc.render.fps=24
    sc.frame_start=1
    sc.frame_end=521
    def add(name, data):
        ob=bpy.data.objects.new('R36 / 07 / '+name,data)
        sc.collection.objects.link(ob)
        return ob
    control=add('M12 × 1,25',None)
    control.empty_display_size=.005
    for name in NAMES:
        ob=add(name,src.objects[name].data)
        if name in ('Conical seat','Wheel nut'):
            ob.parent=control
    # Veinte vueltas a dos revoluciones por segundo. Tras salir de la
    # rosca la tuerca continúa libre, antes de invertir la secuencia.
    for f,n,free in [(1,0,0),(13,0,0),(253,20,0),(261,20,.006),(269,20,0),(509,0,0),(521,0,0)]:
        control.location.z=n*PITCH*.001+free
        control.rotation_euler.z=n*tau
        control.keyframe_insert('location',index=2,frame=f)
        control.keyframe_insert('rotation_euler',index=2,frame=f)
    for layer in control.animation_data.action.layers:
        for strip in layer.strips:
            for bag in strip.channelbags:
                for curve in bag.fcurves:
                    for k in curve.keyframe_points:k.interpolation='LINEAR'
    for f,label in [(1,'Apoyo'),(13,'Desenroscar'),(133,'10 vueltas'),(253,'Libre'),(261,'Retorno'),(509,'Apoyo')]:
        sc.timeline_markers.new(label,frame=f)
    target=Vector((0,0,.029))
    cam=add('Perfil',bpy.data.cameras.new('R36 / Macro'))
    cam.data.type='ORTHO'
    cam.data.ortho_scale=.091
    cam.data.clip_start=.001
    cam.location=(.16,-.23,.13)
    cam.rotation_euler=((target-cam.location).to_track_quat('-Z','Y') @
                        Matrix.Rotation(pi/2,3,'Z').to_quaternion()).to_euler()
    sc.camera=cam
    for i,(pos,power,size) in enumerate([((.08,-.07,.13),.36,.12),((-.1,.03,.08),.55,.105),((-.07,-.09,-.03),.24,.08)]):
        lamp=bpy.data.lights.new('R36 / Luz','AREA')
        lamp.energy=power
        lamp.size=size
        ob=add('Luz '+str(i),lamp)
        ob.location=pos
        ob.rotation_euler=(target-ob.location).to_track_quat('-Z','Y').to_euler()
    return sc
