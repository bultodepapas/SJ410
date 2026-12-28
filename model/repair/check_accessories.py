"""Comprobar R35 en Blender sin actualizar los objetos del vehículo completo."""
import json
import sys
from pathlib import Path
from math import degrees
import bpy
from mathutils import Matrix
from mathutils.bvhtree import BVHTree


source = bpy.context.scene
assert 'Complete vehicle' in source.name
bench = bpy.data.scenes.new('Prueba de enlaces y cristales')
sides = {'LH': -1, 'RH': 1}
fixed_frames = {'LH':[31,52,75], 'RH':[31,58,75]}
start, end = 31, 205
report = dict(blender=bpy.app.version_string, frames=[start,end], fixed_glass_mm={},
              poses={}, overlaps={}, driver_errors=[], tracking_error_mm={})


def link(o):
    if o.name in bench.objects:
        return
    if o.parent:
        link(o.parent)
    bench.collection.objects.link(o)


def tree(name, space):
    obj = bench.objects[name].evaluated_get(graph)
    mesh = obj.to_mesh()
    transform = space @ obj.matrix_world
    vertices = [transform @ v.co for v in mesh.vertices]
    mesh.calc_loop_triangles()
    triangles = [tuple(t.vertices) for t in mesh.loop_triangles]
    assert vertices and triangles, name
    obj.to_mesh_clear()
    return BVHTree.FromPolygons(vertices, triangles, all_triangles=True)


def compare(frame, label, bank, refs):
    for name, part in bank.items():
        for ref, obstacle in refs.items():
            if part.overlap(obstacle):
                pair = label+' | '+name+' | '+ref
                report['overlaps'].setdefault(pair,[]).append(frame)


def endpoint(label, index):
    obj = bench.objects[label].evaluated_get(graph)
    co = obj.data.splines[0].points[index].co
    return (obj.matrix_world @ co.xyz)*1000


def position(label):
    return bench.objects[label].evaluated_get(graph).matrix_world.translation*1000


def tracking(side, sign, space, frame):
    """Puntos centrales en el plano de cada buje, en el marco de su puerta."""
    root = 'R35 / '+side+' / '
    old = 'R34 / '+side+' '
    def error(label, point, target, axes):
        diff = space.to_3x3() @ (point-target)
        dist = sum(diff[i]**2 for i in axes)**.5
        errors = report['tracking_error_mm']
        errors[side+' '+label] = round(max(dist, errors.get(side+' '+label,0)),5)
    error('exterior',endpoint(root+'Varilla exterior',0),
          position(old+'outside / Pull • linkage bush'),(1,2))
    error('leva',endpoint(root+'Varilla de la leva',0),
          position(old+'cylinder / Cam • pivot socket'),(0,2))
    for label in ('interior','exterior'):
        center = (endpoint(root+'Casquillo '+label,0)+endpoint(root+'Casquillo '+label,1))/2
        error('casquillo '+label,endpoint(root+'Varilla '+label,-1),center,(0,1,2))
    if frame in (31,38,46,53,56,64,75,96,99,110,119,145,148,185,end):
        def rotation(name, index):
            return round(degrees(bench.objects[name].rotation_euler[index]),3)
        report['poses'].setdefault(frame,{})[side] = dict(
            button_mm=round(1000*bench.objects[old+'lock button / Depress'].location.z,3),
            key_deg=rotation(old+'cylinder / Turn key',1),
            inside_deg=rotation(old+'release / Pull inside',2),
            outside_deg=rotation('R24 / '+side+' / Raise handle',0),
            catch_deg=rotation('R24 / '+side+' / Striker release',0),
            glass_z_mm=round(position('Drop glass / pane'+('.001' if sign>0 else '')).z,3))


def is_guard(o):
    return o.name.startswith(('Door card','Door inner skin','R28 /','R32 / LH','R32 / RH')) or \
        o.name.endswith(('Tub • radiused lip','Tub • floor','Carrier • wings',
                         'Bowl • scooped return','Door • drawn outer panel',
                         'Rear folded edge','Weatherstrip','Pinch weld seal',
                         'Pinch weld seal.001','Trailing seam shield'))


def solids(predicate):
    return [o.name for o in source.objects if o.type in ('MESH','CURVE') and predicate(o)]


guards = solids(is_guard)
glass = solids(lambda o:o.name.startswith('Drop glass /'))
parts = {side:solids(lambda o:o.name.startswith('R35 / '+side+' / ') or
                    o.name=='R34 / '+side+' cylinder / Core • rotor') for side in sides}
leads = solids(lambda o:o.name.startswith('R35 / Mazo /'))
sill = 'R27 / Frame / hollow sill'
for name in [*guards,*glass,*parts['LH'],*parts['RH'],*leads,sill]:
    link(source.objects[name])
for side in sides:
    for spec in ('outside / Pull • linkage bush','cylinder / Cam • pivot socket'):
        link(source.objects['R34 / '+side+' '+spec])
assert len(glass)==22 and len(leads)==8 and all(len(p)==18 for p in parts.values())
report.update(guards=len(guards),glass=len(glass),looms=len(leads),new_and_rotors=sum(map(len,parts.values())))
bpy.context.window.scene=bench
graph=bpy.context.evaluated_depsgraph_get()


def door_frame(sign):
    return bench.objects[f'Door swing {sign}'].matrix_world.inverted()


def glazing(sign, space):
    return {name:tree(name,space) for name in glass if position(name).y*sign>0}


fixed = {}
for side,sign in sides.items():
    heights = report['fixed_glass_mm'][side] = {}
    for f in fixed_frames[side]:
        bench.frame_set(f)
        heights[f] = round(position('Drop glass / pane'+('.001' if sign>0 else '')).z,3)
        fixed[side,f] = glazing(sign,door_frame(sign))
        assert len(fixed[side,f])==11
for f in range(start,end+1):
    bench.frame_set(f)
    if f==start:
        world = Matrix.Identity(4)
        compare(f,'travesaño',{n:tree(n,world) for n in leads},{sill:tree(sill,world)})
    for side, sign in sides.items():
        inv = door_frame(sign)
        links = {n:tree(n,inv) for n in parts[side]}
        compare(f,'vidrio móvil',links,glazing(sign,inv))
        for ff in fixed_frames[side]:
            compare(f,f'vidrio F{ff}',links,fixed[side,ff])
        if f in (31,38,46,56,75,96,99,105,119,145,148,185,end):
            compare(f,'paneles y accesorios',links,{n:tree(n,inv) for n in guards})
        tracking(side,sign,inv,f)
for o in bench.objects:
    if o.type=='CURVE' and o.data.animation_data:
        for fc in o.data.animation_data.drivers:
            if not (fc.is_valid and fc.driver.is_valid):
                report['driver_errors'].append([o.name,fc.data_path])
report['tracking_consistent'] = max(report['tracking_error_mm'].values())<.01
report['returned'] = report['poses'][start]==report['poses'][end]
path=Path(sys.argv[-1])/'accesorios.json'
path.write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n',encoding='utf8',newline='\n')
print('Puertas', report['tracking_error_mm'], 'Contactos',len(report['overlaps']), flush=True)
