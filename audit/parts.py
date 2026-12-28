"""Auditoría del banco de herrajes de la puerta izquierda. No guarda el .blend."""
from collections import Counter, defaultdict
from hashlib import sha256
from pathlib import Path
import json
import sys

import bmesh
import bpy
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree

OUT = Path(sys.argv[-1])
OUT.mkdir(parents=True, exist_ok=True)
scene = bpy.context.scene
assert 'Door hardware' in scene.name
roots = sorted([obj for obj in scene.objects if obj.type == 'EMPTY'], key=lambda obj: obj.name)
members = sorted([o for root in roots for o in root.children if o.type == 'MESH'], key=lambda o: o.name)
names = [o.name for o in members]
frames = list(range(scene.frame_start, scene.frame_end + 1))
assert frames == list(range(1, 151)) and len(roots) == 7 and len(names) == 137
scene.frame_set(1)
graph = bpy.context.evaluated_depsgraph_get()


def save(suffix, obj):
    with (OUT / f'herrajes-{suffix}.json').open('w', encoding='utf8', newline='\n') as f:
        json.dump(obj, f, ensure_ascii=False, indent=2)
        f.write('\n')


def mm(vec):
    return np.round(np.asarray(vec, dtype=np.float64), 6).tolist()


def topology(mesh):
    bm = bmesh.new()
    bm.from_mesh(mesh)
    bm.verts.ensure_lookup_table()
    remaining = set(bm.verts)
    islands = 0
    while remaining:
        islands += 1
        stack = [remaining.pop()]
        while stack:
            vertex = stack.pop()
            for edge in vertex.link_edges:
                neighbor = edge.other_vert(vertex)
                if neighbor in remaining:
                    remaining.remove(neighbor)
                    stack.append(neighbor)
    counts = dict(vertices=len(bm.verts), faces=len(bm.faces), islands=islands,
                  boundary_edges=sum(e.is_boundary for e in bm.edges),
                  non_manifold_edges=sum(not e.is_manifold for e in bm.edges),
                  inconsistent_edges=sum(e.is_manifold and not e.is_contiguous for e in bm.edges),
                  non_manifold_vertices=sum(not v.is_manifold for v in bm.verts),
                  volume_signed_mm3=round(bm.calc_volume(signed=True) * 1e9, 6))
    bm.free()
    return counts


def geometry(obj):
    evaluated = obj.evaluated_get(graph)
    mesh = evaluated.data
    coords = np.empty(len(mesh.vertices) * 3, dtype=np.float32)
    mesh.vertices.foreach_get('co', coords)
    matrix = np.array(evaluated.matrix_world, dtype=np.float64)
    points = 1000 * (coords.reshape(-1, 3) @ matrix[:3, :3].T + matrix[:3, 3])
    mesh.calc_loop_triangles()
    tris = np.empty(len(mesh.loop_triangles) * 3, dtype=np.int32)
    mesh.loop_triangles.foreach_get('vertices', tris)
    return points, tris.reshape(-1, 3)


def tree(points, faces):
    return BVHTree.FromPolygons(points.tolist(), faces, all_triangles=True, epsilon=0)


def overlap_ranges(values):
    output = []
    for f in values:
        if not output or output[-1][-1] != f - 1:
            output.append([f, f])
        else:
            output[-1][-1] = f
    return output


data = {
    'source': Path(bpy.data.filepath).name,
    'sha256': sha256(Path(bpy.data.filepath).read_bytes()).hexdigest(),
    'blender': bpy.app.version_string,
    'fps': scene.render.fps / scene.render.fps_base,
    'scale_length': scene.unit_settings.scale_length,
    'timeline': [frames[0], frames[-1]],
    'scene': scene.name,
    'types_in_scene': dict(Counter(obj.type for obj in scene.objects)),
    'roots': [r.name for r in roots],
    'texts': [t.name for t in bpy.data.texts],
    'constraints': sum(len(obj.constraints) for obj in [*roots, *members]),
    'drivers': sum(len(obj.animation_data.drivers) for obj in [*roots, *members] if obj.animation_data),
    'shape_keys': sum(obj.data.shape_keys is not None for obj in members),
    'actions': sum(obj.animation_data is not None and obj.animation_data.action is not None for obj in members),
    'modifiers': dict(Counter(mod.type for obj in members for mod in obj.modifiers)),
    'materials_with_bump': sorted([m.name for m in bpy.data.materials if m.node_tree and any(
        n.type == 'BUMP' for n in m.node_tree.nodes) and m.name != 'R34 / Ground']),
    'objects': {},
}
assert data['scale_length'] == 1
points, faces, base_matrices = [], [], []
for obj in members:
    p, tri = geometry(obj)
    points.append(p)
    faces.append(tri.tolist())
    base_matrices.append(np.array(obj.matrix_world, dtype=np.float64))
    local = np.array(obj.parent.matrix_world.inverted())
    q = p @ local[:3, :3].T + 1000 * local[:3, 3]
    cross = np.cross(p[tri[:, 1]] - p[tri[:, 0]], p[tri[:, 2]] - p[tri[:, 0]])
    item = data['objects'][obj.name] = topology(obj.evaluated_get(graph).data)
    item.update(triangles=len(tri), material=obj.active_material.name,
                local_bounds_mm=[mm(q.min(axis=0)), mm(q.max(axis=0))],
                tiny_triangles_below_1e_8_mm2=int(np.count_nonzero(np.linalg.norm(cross, axis=1) < 2e-8)),
                world_aabb_gltf_mm=[mm([p[:, 0].min(), p[:, 2].min(), -p[:, 1].max()]),
                                    mm([p[:, 0].max(), p[:, 2].max(), -p[:, 1].min()])])
base_matrices = np.array(base_matrices)
movement = []
linear_error, deform_error = 0., 0.
for frame in frames:
    scene.frame_set(frame)
    matrices = np.array([np.array(o.matrix_world, dtype=np.float64) for o in members])
    delta = 1000 * (matrices[:, :3, 3] - base_matrices[:, :3, 3])
    movement.append(delta)
    linear_error = max(linear_error, np.max(np.abs(matrices[:, :3, :3] - base_matrices[:, :3, :3])))
    if frame in (14, 40, 66, 100, 137, 150):
        for i, obj in enumerate(members):
            p, tri = geometry(obj)
            assert tri.tolist() == faces[i]
            deform_error = max(deform_error, np.max(np.abs(p - points[i] - delta[i])))
movement = np.array(movement)
assert linear_error < 1e-6 and deform_error < 1e-4
lengths = np.linalg.norm(movement, axis=2)
peak = np.argmax(lengths[:, :].max(axis=1))
progress = np.divide(lengths, np.maximum(lengths[65], 1e-8))
dynamic = lengths[65] > .001
data.update(max_linear_change=float(linear_error), max_mesh_residual_mm=float(deform_error),
            active_meshes=int(dynamic.sum()), peak_mm=round(float(lengths.max()), 6),
            peak_object=names[np.argmax(lengths[peak])],
            max_reassembly_delta_mm=float(lengths[136].max()),
            progress_spread=float(np.ptp(progress[:, dynamic], axis=1).max()),
            shared_progress=np.round(progress[:, dynamic].mean(axis=1), 7).tolist(),
            first_last_moving=overlap_ranges((1 + np.where(lengths.max(axis=1) > .001)[0]).tolist()),
            hold_peak=overlap_ranges((1 + np.where(np.max(np.abs(lengths - lengths[65]), axis=1) <= .001)[0]).tolist()))
for i, name in enumerate(names):
    data['objects'][name].update(delta_66_mm=mm(movement[65, i]), stroke_mm=round(float(lengths[65, i]), 6))
# Orígenes de cada malla, con las mismas unidades y ejes que lee Three.
origins = movement + 1000 * base_matrices[None, :, :3, 3]
web = origins[:, :, [0, 2, 1]].copy()
web[:, :, 2] *= -1
with (OUT / 'herrajes-poses.json').open('w', encoding='utf8', newline='\n') as f:
    json.dump(dict(names=names, gltf_mm=np.round(web[:66], 6).tolist()), f,
              ensure_ascii=False, separators=(',', ':'))
save('geometria', data)
print('Fase 1: geometría y 150 poses', flush=True)

# BVH por par en 150 fotogramas enteros. Se reutiliza geometría solo para traslaciones
# absolutas idénticas. Un cruce de superficies aún no implica penetración.
low = np.array([p.min(axis=0) for p in points])
high = np.array([p.max(axis=0) for p in points])
pairs = defaultdict(list)
aabb_count, hit_count = [], []
cache = {}
for f in frames:
    d = movement[f-1]
    lo, hi = low + d, high + d
    overlap = np.all((lo[:, None] <= hi[None, :]) & (hi[:, None] >= lo[None, :]), axis=2)
    candidates = np.transpose(np.nonzero(np.triu(overlap, k=1)))
    aabb_count.append(len(candidates))
    trees = {}
    nhits = 0
    for i, j in candidates:
        key = (i, j, *d[i], *d[j])
        if key not in cache:
            for index in (i, j):
                if index not in trees:
                    trees[index] = tree(points[index] + d[index], faces[index])
            cache[key] = bool(trees[i].overlap(trees[j]))
        if cache[key]:
            nhits += 1
            pairs[(i,j)].append(f)
    hit_count.append(nhits)
save('cruces', dict(aabb_pairs=aabb_count, surface_pairs=hit_count, cached_pair_tests=len(cache),
                    pairs=[dict(a=names[i], b=names[j], frames=overlap_ranges(values),
                                relative_travel_mm=round(float(np.max(np.linalg.norm(
                                    movement[:, i] - movement[:, j], axis=1))), 7))
                           for (i,j),values in pairs.items()]))
print('Fase 2: cruces', len(pairs), flush=True)

# Medidas puntuales sobre las caras evaluadas en mm. Un cruce BVH por sí solo
# puede ser tangencia. Buscar puntos interiores comunes con margen medible.
DIRECTIONS = [Vector(d).normalized() for d in ((1, .43, -.19), (.071, 1, .349),
    (-.213, -.491, 1), (-1, .11, .24), (.57, -1, -.31), (.28, .43, -1))]


def parity(bvh, point, ray):
    origin = Vector(point)
    for n in range(100):
        hit, _, _, _ = bvh.ray_cast(origin, ray, 500)
        if hit is None:
            return n
        origin = hit + ray * .0002
    return -1


def witness(a, b, xyz_a, xyz_b):
    lower = np.maximum(xyz_a.min(axis=0), xyz_b.min(axis=0))
    upper = np.minimum(xyz_a.max(axis=0), xyz_b.max(axis=0))
    if np.any(lower >= upper):
        return None
    # Muestreo reproducible solo como generador de candidatos. Un resultado
    # positivo proporciona un punto comprobable. Uno negativo no es prueba.
    rng = np.random.default_rng(413)
    pts = rng.uniform(lower, upper, size=(2500, 3))
    best = None
    for pt in pts:
        margin_a = a.find_nearest(pt)[3]
        if margin_a < (.001 if best is None else best['margin_mm']):
            continue
        margin_b = b.find_nearest(pt)[3]
        if margin_b < (.001 if best is None else best['margin_mm']):
            continue
        rays = []
        for surface in (a, b):
            for ray in DIRECTIONS:
                count = parity(surface, pt, ray)
                if count < 1 or not count % 2:
                    break
                rays.append(count)
            if len(rays) < 6:
                break
        if len(rays) == 12:
            best = dict(xyz_mm=mm(pt), margin_mm=round(min(margin_a, margin_b), 6),
                        distances_mm=mm([margin_a, margin_b]), odd_counts=rays)
    return best


def edges(points, triangles):
    # Diagonales de triangulación incluidas. Agrupación por longitud para
    # descartar pares a partir de esferas que contienen cada arista.
    ij = np.array(triangles)
    ij = np.concatenate([ij[:, [0,1]], ij[:, [1,2]], ij[:, [2,0]]])
    ij = np.unique(np.sort(ij, axis=1), axis=0)
    p, q = points[ij[:, 0]], points[ij[:, 1]]
    radius = np.linalg.norm(q-p, axis=1) / 2
    ok = radius > 1e-8
    return p[ok], (q-p)[ok], (.5*(p+q))[ok], radius[ok]


def gap(a, b, xyz_a, xyz_b, fa, fb):
    # Para dos superficies trianguladas disjuntas, el mínimo se encuentra
    # entre un vértice y una cara, o entre interiores de dos segmentos.
    from mathutils.kdtree import KDTree
    dist = min(min(bvh.find_nearest(p)[3] for p in pts)
               for bvh, pts in ((a, xyz_b), (b, xyz_a)))
    if dist < .00005:
        return round(dist, 6)
    p, u, center, radius = edges(xyz_a, fa)
    q, v, dest, radii = edges(xyz_b, fb)
    log = np.floor(np.log2(radii))
    for cls in np.unique(log):
        ids = np.where(log == cls)[0]
        kd = KDTree(len(ids))
        for i in ids:
            kd.insert(dest[i], int(i))
        kd.balance()
        pad = max(radii[ids]) + dist + .0001
        candidates = [(i, j) for i, point in enumerate(center)
                      for _, j, d in kd.find_range(point, radius[i] + pad)
                      if d <= radius[i] + radii[j] + dist + .0001]
        for k in range(0, len(candidates), 50000):
            i,j = np.array(candidates[k:k+50000]).T
            w = p[i] - q[j]
            def dot(a,b):
                return np.einsum('ij,ij->i', a, b)
            aa, bb, cc = dot(u[i],u[i]), dot(u[i],v[j]), dot(v[j],v[j])
            dd, ee = dot(u[i],w), dot(v[j],w)
            det = aa * cc - bb * bb
            keep = det > 1e-12 * aa * cc
            s = np.divide(bb*ee-cc*dd, det, out=np.zeros_like(det), where=keep)
            t = np.divide(aa*ee-bb*dd, det, out=np.zeros_like(det), where=keep)
            keep &= (s>0)&(s<1)&(t>0)&(t<1)
            if np.any(keep):
                delta = w[keep] + u[i[keep]] * s[keep,None] - v[j[keep]] * t[keep,None]
                dist = min(dist, float(np.min(np.linalg.norm(delta, axis=1))))
    return round(dist, 6)


cases = [
    ('01 / Bridge • clinch stud', '01 / Bridge • rolled thread', (1,)),
    ('01 / Pull • grained crown', '01 / Pull • moulded shell', (1,)),
    ('01 / Pivot • pin', '01 / Pull • crank', (1, 25, 66)),
    ('01 / Bowl • stud support', '01 / Bridge • flange nut', (1, 32, 66)),
    ('02 / Pivot • pin', '02 / Return • torsion coil', (1, 30, 66)),
    ('03 / Fulcrum • rivet', '03 / Lever • boss', (1, 31, 66)),
    ('04 / Fulcrum • rivet', '04 / Tub • floor', (1, 34, 66)),
    ('05 / Core • rotor', '05 / Housing • cast barrel', (1, 34, 66)),
    ('05 / Housing • cast barrel', '05 / Retainer • U spring', (1, 40, 66)),
    ('05 / Core • rotor', '05 / Core • throat', (1, 34, 40, 44, 66)),
    ('05 / Cam • pierced tail', '05 / Cam • peened hub', (1,)),
    ('07 / Guide • liner', '07 / Knob • mushroom', (1, 40, 66)),
    ('07 / Rod • stub', '07 / Knob • mushroom', (1, 40, 66)),
    ('05 / Cam • peened hub', '05 / Core • rotor', (1,)),
    ('07 / Rod • stub', '07 / Guide • liner', (1,)),
    ('07 / Rod • stub', '07 / Guide • snap lip', (1,)),
    ('07 / Rod • stub', '07 / Guide • barb', (1,)),
    ('07 / Knob • mushroom', '07 / Guide • barb', (1,)),
    ('07 / Knob • mushroom', '07 / Guide • barb.001', (1,)),
    ('07 / Knob • mushroom', '07 / Guide • barb.002', (1,)),
    ('07 / Guide • snap lip', '07 / Guide • liner', (1,)),
    ('07 / Guide • snap lip', '07 / Knob • mushroom', (1,)),
]
report = []
for na, nb, selected in cases:
    i, j = names.index(na), names.index(nb)
    for f in selected:
        # Volver a evaluar directamente en cada fotograma, sin caché de pares.
        scene.frame_set(f)
        pa, fa = geometry(members[i])
        pb, fb = geometry(members[j])
        a = tree(pa, fa.tolist())
        b = tree(pb, fb.tolist())
        overlap = a.overlap(b)
        rec = dict(a=na, b=nb, frame=f, triangle_pairs=len(overlap))
        bounds = np.maximum(0, np.maximum(pa.min(axis=0)-pb.max(axis=0),
                                           pb.min(axis=0)-pa.max(axis=0)))
        rec['aabb_lower_mm'] = round(float(np.linalg.norm(bounds)), 6)
        rec['aabb_overlap_xyz_mm'] = np.round(np.maximum(
            0, np.minimum(pa.max(axis=0), pb.max(axis=0)) -
            np.maximum(pa.min(axis=0), pb.min(axis=0))), 9).tolist()
        if overlap:
            rec['witness'] = witness(a, b, pa, pb)
        elif rec['aabb_lower_mm'] < 1:
            rec['surface_gap_mm'] = gap(a, b, pa, pb, fa, fb)
            # Distinguir superficies separadas de un sólido contenido en otro.
            rec['parity_first_vertex'] = [
                [parity(surface, point, ray) for ray in DIRECTIONS]
                for surface, point in ((a, pb[0]), (b, pa[0]))]
        if rec['triangle_pairs'] > 0:
            assert f in pairs.get((min(i, j), max(i, j)), []), (na, nb, f)
        else:
            assert f not in pairs.get((min(i, j), max(i, j)), []), (na, nb, f)
        report.append(rec)
    print(na, nb, 'listo', flush=True)
save('testigos', report)
