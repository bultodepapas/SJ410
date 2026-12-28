"""Control del mecanismo guardado o de la línea de base R35 con la misma prueba."""
from collections import defaultdict
from math import radians, degrees
from pathlib import Path
import sys
import json

import bmesh
import bpy
from mathutils import Matrix
from mathutils.bvhtree import BVHTree
import numpy as np

out = Path(sys.argv[-1])
source = next(s for s in bpy.data.scenes if s.name.endswith('Complete vehicle'))
take = next(s for s in bpy.data.scenes if '02 · Arranque' in s.name)
assert (take.frame_start, take.frame_end) == (505, 520)
bench = bpy.data.scenes.new('Verificar arranque')
current = 'R15 / Eight tooth pinion' in source.objects
pin = 'R15 / Eight tooth pinion' if current else 'R15 / Nine tooth pinion'
ring, hub, fly = 'Ring gear', 'Keyed hub.002', 'Flywheel'
shaft, bush = 'R15 / Bendix shaft', 'R15 / Bendix bush'
faces = ('Gear face.004', 'Gear face.005')
shells = ('Starter barrel','Starter cap.001','Starter pinion housing','Bellhousing','Bellhousing lip')
names = (pin, ring, shaft, bush, fly, hub, *faces, *shells)
for name in (pin, ring, fly, shaft, bush):
    assert source.objects[name] == take.objects[name]


def link(o):
    if o.name in bench.objects:
        return
    if o.parent:
        link(o.parent)
    bench.collection.objects.link(o)


for name in names:
    link(source.objects[name])
bpy.context.window.scene = bench
bench.frame_set(505)
graph = bpy.context.evaluated_depsgraph_get()
coords, tris, topology = {}, {}, {}
for name in names:
    obj = bench.objects[name].evaluated_get(graph)
    mesh = obj.data
    xyz = np.array([v.co[:] for v in mesh.vertices])*1000
    coords[name] = xyz
    tris[name] = [t.vertices[:] for t in mesh.loop_triangles]
    a,b,c = xyz[np.array(tris[name]).T]
    bm = bmesh.new()
    bm.from_mesh(mesh)
    topology[name] = dict(triangles=len(tris[name]),
        broken_edges=sum(not e.is_manifold or not e.is_contiguous for e in bm.edges),
        area_below_1e_8_mm2=int((np.linalg.norm(np.cross(b-a,c-a),axis=1)<2e-8).sum()),
        volume_mm3=round(bm.calc_volume(signed=True)*1e9, 4))
    bm.free()


def transform(name, matrix=None):
    if matrix is None:
        matrix = bench.objects[name].matrix_world
    w = np.asarray(matrix, dtype=float)
    return coords[name] @ w[:3,:3].T + 1000*w[:3,3]


def tree(name, points=None):
    points = transform(name) if points is None else points
    return BVHTree.FromPolygons(points.tolist(), tris[name], all_triangles=True)


def tooth_count(name):
    # Cada diente ocupa un sector angular distinto cerca de su diámetro mayor.
    xyz = coords[name]
    y,z = xyz[:,1:].T
    r = np.hypot(y,z)
    angles = np.sort(np.arctan2(z,y)[r >= r.max()-.06])
    return int((np.diff(np.r_[angles,angles[0]+2*np.pi]) > (.24 if name == pin else .025)).sum())


def limits(values):
    return [float(min(values)), float(max(values))]


teeth = [tooth_count(name) for name in (ring,pin)]
drive = bench.objects['R15 / Starter drive']
crank = bench.objects['R08 / crank']
fixed = {n: tree(n) for n in (*shells,bush)}
crossings = defaultdict(list)
initial = {n: tree(n) for n in (fly,hub,ring,*faces)}
for i, (name, a) in enumerate(initial.items()):
    for other,b in list(initial.items())[i+1:]:
        if a.overlap(b):
            crossings[name+' / '+other].append(505)
for name in shells:
    if fixed[bush].overlap(fixed[name]):
        crossings[bush+' / '+name].append(505)

log = {}
angles, positions, intervals, gap = [], [], [], []
torque, no_drive = [], []
offset = .03
ticks = 16
for i in range(15*ticks + 1):
    f = 505 + i / ticks
    bench.frame_set(int(f), subframe=f%1)
    drive_angle = degrees(drive.rotation_euler.x)
    crank_angle = degrees(crank.rotation_euler.x)
    shaft_angle = degrees(bench.objects[shaft].rotation_euler.x)
    angles.append((crank_angle, drive_angle, shaft_angle))
    positions.append(drive.location.x*1000)
    p = transform(pin)
    r = transform(ring)
    interval = min(p[:,0].max(),r[:,0].max()) - max(p[:,0].min(),r[:,0].min())
    intervals.append(float(interval))
    moving = {pin:tree(pin,p), ring:tree(ring,r), shaft:tree(shaft)}
    for name, a in moving.items():
        for other, b in fixed.items():
            if a.overlap(b):
                crossings[name+' / '+other].append(f)
    adjacent = {**moving, **{name:tree(name) for name in (fly, hub, *faces)}}
    for name in (pin, shaft):
        for other,b in adjacent.items():
            if name == other or name == shaft and other == pin:
                continue
            if moving[name].overlap(b):
                crossings[name+' / '+other].append(f)
    loaded = 509 <= f <= 517
    if loaded:
        # Cota superior real obtenida con un vértice del piñón sobre la corona.
        # La distancia mínima entre dos mallas puede ser aún menor.
        gap.append(min(moving[ring].find_nearest(v)[3] for v in p))
        # Una rotación adicional muy pequeña debe atravesar el flanco de
        # carga. El sentido contrario devuelve el piñón al interior del juego.
        def advance(sign):
            w = bench.objects[pin].matrix_world @ Matrix.Rotation(radians(sign*offset),4,'X')
            return bool(moving[ring].overlap(tree(pin,transform(pin,w))))
        torque.append(advance(-1))
        no_drive.append(advance(1))
    if f.is_integer():
        log[int(f)] = dict(x_mm=positions[-1], overlap_mm=float(interval),
                           crank_deg=crank_angle, pinion_deg=drive_angle, shaft_deg=shaft_angle,
                           nearest_vertex_mm=gap[-1] if loaded else None)

angles = np.array(angles)
loaded = angles[4*ticks:12*ticks+1]
delta = loaded - loaded[0]
ratio_error = np.abs(delta[:,1] + 12.5*delta[:,0])
fall = np.diff(positions[12*ticks:])
rise = np.diff(positions[:4*ticks+1])
contact = dict(samples=len(torque), step_deg=offset, forward_hits=sum(torque),
               reverse_hits=sum(no_drive), nearest_vertex_mm=limits(gap))
data = dict(blender=bpy.app.version_string, source=source.name, teeth=teeth, samples=len(positions),
            step_frames=1/ticks, geometry=topology, crossed_pairs=crossings, contact=contact, poses=log,
            crank_deg=float(delta[-1,0]), pinion_deg=float(delta[-1,1]),
            max_error_deg_12_5=float(ratio_error.max()), return_mm=abs(positions[-1]-positions[0]),
            release_mm=[-intervals[0],-intervals[-1]], stroke_mm=max(positions)-min(positions),
            flywheel_x_mm=limits(transform(fly)[:,0]))
print('Arranque',teeth,contact,'Cruces',len(crossings),list(crossings)[:8],
      'Error',data['max_error_deg_12_5'],'Topología',
      [(n,v) for n,v in topology.items() if v['broken_edges'] or v['area_below_1e_8_mm2']],flush=True)
(out/'arranque.json').write_text(json.dumps(data,indent=2,ensure_ascii=False)+'\n',encoding='utf8',newline='\n')
if current:
    assert teeth == [100,8] and not crossings
    assert all(not t['broken_edges'] and t['volume_mm3']>0 for t in topology.values())
    assert min(rise)>0 and max(fall)<0 and data['return_mm'] < .0001
    assert min(data['release_mm']) > 2.99 and min(intervals[4*ticks:12*ticks+1]) > 9.999
    assert abs(data['stroke_mm']-13.5) < .0001
    assert abs(data['crank_deg']-48)<.005 and max(ratio_error)<.005
    assert max(abs(delta[:,2]-delta[:,1])) < .0001
    assert all(torque) and not any(no_drive) and max(gap)<.004
    assert max(abs(x-y) for x,y in zip(data['flywheel_x_mm'],[375.5,396.5])) < .001
