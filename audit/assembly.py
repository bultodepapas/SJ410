"""Auditoría sin guardar la escena. Blender 5.3, geometría triangular y movimiento rígido."""
import csv
import ctypes
import hashlib
import itertools
import json
import math
import sys
from pathlib import Path

import bpy
import numpy as np
from mathutils.bvhtree import BVHTree


def peak_mib():
    if sys.platform != 'win32':
        return None
    # PROCESS_MEMORY_COUNTERS (64 bits). Consultar solo el proceso de Blender.
    info = (ctypes.c_size_t * 9)()
    if ctypes.windll.psapi.GetProcessMemoryInfo(ctypes.c_void_p(-1), ctypes.byref(info), ctypes.sizeof(info)):
        return round(info[1] / 2**20, 2)


def csv_file(name, rows):
    with (out / f'despiece-{name}.csv').open('w', newline='', encoding='utf-8') as stream:
        writer = csv.DictWriter(stream, list(rows[0]), lineterminator='\n')
        writer.writeheader()
        writer.writerows(rows)


def read(items, key, shape, dtype):
    data = np.empty(shape, dtype)
    items.foreach_get(key, data.ravel())
    return data


def dot(a, b):
    return (a * b).sum(axis=-1)


def edges(faces):
    v = faces.ravel().astype(np.int64)
    w = faces[:, [1, 2, 0]].ravel()
    undirected = (np.minimum(v, w) << 32) | np.maximum(v, w)
    order = undirected.argsort()
    keys = undirected[order]
    starts = np.flatnonzero(np.r_[True, keys[1:] != keys[:-1]])
    counts = np.diff(np.r_[starts, len(keys)])
    return order, starts, counts, (v < w)[order]


def topology(key, vertices, faces):
    # Comprobar la retícula antes de identificar vértices coincidentes entre materiales.
    grid = np.rint(vertices * 10000).astype(np.int64)
    residual = abs(vertices * 1000 - grid / 10).max()
    assert residual < .001, (key, residual)
    _, remap = np.unique(grid, axis=0, return_inverse=True)
    welded = remap.ravel()[faces]
    a, b, c = grid[faces].transpose(1, 0, 2)
    cross = np.cross(b - a, c - a)
    area = np.linalg.norm(cross, axis=1) * .005
    native = edges(faces)[2]
    order, starts, counts, orient = edges(welded)
    signed = np.add.reduceat(orient.astype(np.int32), starts)
    flipped = (counts == 2) & (signed != 1)
    # Componentes conexas por aristas completas. Las uniones por un punto no cuentan.
    paired = np.ones(len(order), bool)
    paired[starts] = False
    next_face = (order[paired] // 3).astype(np.int32)
    prev_face = (order[np.flatnonzero(paired) - 1] // 3).astype(np.int32)
    labels = np.arange(len(faces), dtype=np.int32)
    while True:
        x, y = labels[prev_face], labels[next_face]
        different = x != y
        if not different.any():
            break
        x, y = x[different], y[different]
        np.minimum.at(labels, np.maximum(x, y), np.minimum(x, y))
        while not np.array_equal(labels, labels[labels]):
            labels = labels[labels]
    invalid = np.zeros(len(faces), bool)
    invalid[labels[order[starts[(counts != 2) | flipped]] // 3]] = True
    invalid[labels[area == 0]] = True
    volume = np.bincount(labels, weights=dot(a, cross) / 6000, minlength=len(faces))
    sizes = np.bincount(labels, minlength=len(faces))
    shell = (~invalid) & (abs(volume) > .001) & (sizes >= 4)
    stat = dict(id=key, nombre=objects[key].name, vertices=len(vertices), caras=len(faces),
                vertices_unicos=int(remap.max()+1), residuo_max_mm=round(float(residual), 7),
                bordes_por_indice=int(sum(native == 1)), bordes_unidos=int(sum(counts == 1)),
                aristas_multiples=int(sum(counts > 2)), mal_orientadas=int(sum(flipped)),
                area_cero=int(sum(area == 0)), area_menor_001_mm2=int(sum(area < .01)),
                componentes=int((sizes > 0).sum()), envolventes=int(shell.sum()),
                caras_en_envolventes=int(shell[labels].sum()))
    return stat, shell[labels], sizes[labels], labels


def world(key):
    m = poses[frame][key]
    return verts[key] @ m[:3, :3].T + m[:3, 3]


def capture_poses():
    cache, rows = {}, []
    camera = scene.camera
    assert camera.data.type == 'ORTHO'
    for t in range(1, 361):
        scene.frame_set(t)
        poses[t] = {key: np.array(obj.matrix_world, dtype=float) for key, obj in objects.items()}
        cs = camera.data
        box = np.array(cs.view_frame(scene=scene))
        view = np.asarray(camera.matrix_world.inverted(), dtype=float)
        bounds = []
        for key, m in poses[t].items():
            local = view @ m
            rot = local[:3, :3]
            token = (key, rot.tobytes())
            if token not in cache:
                points = verts[key] @ rot.T
                cache[token] = np.array((points.min(0), points.max(0)))
            bounds.extend(cache[token] + local[:3, 3])
        low, high = np.min(bounds, 0), np.max(bounds, 0)
        lo, hi = box.min(0), box.max(0)
        margins = np.r_[(low[:2] - lo[:2]), (hi[:2] - high[:2])] / np.tile((hi-lo)[:2], 2)
        rows.append(dict(fotograma=t, izquierda=round(margins[0], 6), abajo=round(margins[1], 6),
                         derecha=round(margins[2], 6), arriba=round(margins[3], 6),
                         cerca_m=round(-high[2]-cs.clip_start, 6), lejos_m=round(cs.clip_end+low[2], 6),
                         giro_izq_deg=round(math.degrees(objects['left'].rotation_euler.z), 6),
                         giro_der_deg=round(math.degrees(objects['right'].rotation_euler.z), 6),
                         escala_camara=round(cs.ortho_scale, 6)))
    return rows


def normal(tri):
    n = np.cross(tri[:, 1] - tri[:, 0], tri[:, 2] - tri[:, 0])
    return n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-18)


def cuts(tri, distances, direction):
    # Cuerda que un triángulo deja en el plano del otro.
    other = distances[:, [1, 2, 0]]
    step = tri[:, [1, 2, 0]] - tri
    denom = distances - other
    ratio = distances / np.where(denom != 0, denom, 1)
    pts = tri + step * ratio[:, :, None]
    proj = dot(pts, direction[:, None])
    valid = (distances * other <= 0) & (denom != 0)
    return np.min(np.where(valid, proj, np.inf), 1), np.max(np.where(valid, proj, -np.inf), 1)


def intersections(a, b):
    # Milímetros. Descartar tangencias, coplanaridad y proximidad dentro de la cuantización.
    na, nb = normal(a), normal(b)
    da = dot(a - b[:, :1], nb[:, None])
    db = dot(b - a[:, :1], na[:, None])
    transverse = np.minimum.reduce([da.max(1), -da.min(1), db.max(1), -db.min(1)])
    cosine = dot(na, nb)
    idx = np.flatnonzero((transverse >= .25) & (abs(cosine) <= math.cos(math.radians(15))))
    if not len(idx):
        return None
    a, b, na, nb, da, db, cosine = (v[idx] for v in (a, b, na, nb, da, db, cosine))
    axis = np.cross(na, nb)
    axis /= np.linalg.norm(axis, axis=1, keepdims=True)
    al, ah = cuts(a, da, axis)
    bl, bh = cuts(b, db, axis)
    low, high = np.maximum(al, bl), np.minimum(ah, bh)
    # Punto de la línea de intersección, corregido a la mitad de la cuerda común.
    p = a[:, 0] - (da[:, 0] / (1 - cosine**2))[:, None] * (nb - cosine[:, None] * na)
    midpoint = p + axis * (((low + high) / 2 - dot(p, axis))[:, None])
    def edge_clearance(tri, n):
        side = tri[:, [1, 2, 0]] - tri
        d = dot(np.cross(side, midpoint[:, None] - tri), n[:, None])
        return (d / np.maximum(np.linalg.norm(side, axis=2), 1e-15)).min(1)
    clearance = np.minimum(edge_clearance(a, na), edge_clearance(b, nb))
    take = (high - low >= 1.) & (clearance >= .2)
    if not take.any():
        return None
    return (idx[take], (high-low)[take], midpoint[take], clearance[take],
            np.degrees(np.arccos(abs(cosine[take]))), transverse[idx[take]])


def compare(ka, kb, pairs):
    # Los índices son los de las caras de Blender, base cero.
    base = reference.setdefault((ka, kb), set())
    hits = novel = enclosed = 0
    best, witness = None, {}
    for start in range(0, len(pairs), 20000):
        indices = np.asarray(pairs[start:start+20000])
        ia, ib = indices.T
        result = intersections(xyz[ka][faces[ka][ia]] * 1000, xyz[kb][faces[kb][ib]] * 1000)
        if result is None:
            continue
        ix, lengths, mid, clear, angle, transverse = result
        hits += len(ix)
        for k, (fa, fb) in enumerate(indices[ix]):
            if frame == 1:
                base.add((fa, fb))
            new = (fa, fb) not in base
            both = bool(closed[ka][fa] and closed[kb][fb])
            novel += int(new)
            enclosed += int(new and both)
            rank = (new, both, min(clear[k], transverse[k]), lengths[k])
            if best is None or rank > best:
                best = rank
                witness = dict(cara_a=int(fa), cara_b=int(fb), material_a=mats[ka][slots[ka][fa]],
                    material_b=mats[kb][slots[kb][fb]], nueva=int(new),
                    cerrada_a=int(closed[ka][fa]), cerrada_b=int(closed[kb][fb]),
                    ncaras_a=int(comp_size[ka][fa]), ncaras_b=int(comp_size[kb][fb]),
                    segmento_mm=round(lengths[k], 4), margen_mm=round(clear[k], 4),
                    transversal_mm=round(transverse[k], 4), angulo_deg=round(angle[k], 3),
                    x_mm=round(mid[k, 0], 4), y_mm=round(mid[k, 1], 4), z_mm=round(mid[k, 2], 4))
    return dict(fotograma=frame, a=ka, b=kb, candidatos=len(pairs), cruces=hits,
                nuevos=novel, nuevos_cerrados=enclosed, **witness)


def symmetry(start, end, mirror):
    result = 0.
    for t in range(start, end + 1):
        for key in objects:
            # Cota por las ocho esquinas de la caja local, válida para toda la malla rígida.
            delta = poses[t][key] - poses[mirror - t][key]
            diff = np.asarray(objects[key].bound_box) @ delta[:3, :3].T + delta[:3, 3]
            result = max(result, np.linalg.norm(diff, axis=1).max())
    return round(float(result * 1000), 8)


def winding(tris, point):
    """Suma normalizada de ángulos sólidos de una envolvente orientada."""
    a, b, c = (tris - point).transpose(1, 0, 2)
    x, y, z = (np.linalg.norm(v, axis=1) for v in (a, b, c))
    denominator = x*y*z + dot(a, b)*z + dot(b, c)*x + dot(c, a)*y
    return np.arctan2(dot(a, np.cross(b, c)), denominator).sum() / (2 * math.pi)


def evidence(row):
    result = {k: row[k] for k in ('fotograma', 'a', 'b', 'cara_a', 'cara_b')}
    surfaces, normals, trees = [], [], []
    for suffix in ('a', 'b'):
        key, face = row[suffix], row['cara_' + suffix]
        v = xyz[key] * 1000
        tri = v[faces[key][face]]
        normals.append(normal(tri[None])[0])
        result['triangulo_' + suffix + '_mm'] = tri.round(7).tolist()
        if row['cerrada_' + suffix]:
            component = face_components[key]
            selected = faces[key][component == component[face]]
            surfaces.append(v[selected])
            trees.append(BVHTree.FromPolygons(v.tolist(), selected.tolist(), all_triangles=True))
    if len(surfaces) == 2:
        center = np.array([row[k+'_mm'] for k in 'xyz'])
        best = 0
        for sa, sb in itertools.product((-1, 1), repeat=2):
            direction = sa * normals[0] + sb * normals[1]
            direction /= np.linalg.norm(direction)
            for factor in (.5, .25, .125, .0625):
                point = center + direction * (factor * row['margen_mm'])
                turns = [winding(s, point) for s in surfaces]
                if not all(abs(abs(t)-1) < 1e-5 for t in turns):
                    continue
                radius = min(tree.find_nearest(point.tolist())[3] for tree in trees)
                if radius > best:
                    best = radius
                    result.update(interior_mm=point.round(7).tolist(),
                                  vueltas=[round(float(t), 8) for t in turns],
                                  distancia_superficie_mm=round(radius, 5))
    return result


out = Path(sys.argv[-1])
out.mkdir(parents=True, exist_ok=True)
path = Path(bpy.data.filepath)
assert path.name == 'SJ413Q_1984_Despiece.blend'
scene = bpy.context.scene
scene.frame_set(1)
objects = {o['Sistema']: o for o in scene.objects if o.type == 'MESH'}
assert len(objects) == 20 and scene.frame_end == 360 and scene.frame_start == 1
verts, faces, mats, slots, closed, comp_size, poses, face_components = {}, {}, {}, {}, {}, {}, {}, {}
stats = []
for key, obj in objects.items():
    mesh = obj.data
    assert not obj.modifiers and not mesh.shape_keys and len(mesh.loops) == 3 * len(mesh.polygons)
    verts[key] = read(mesh.vertices, 'co', (len(mesh.vertices), 3), 'f').astype(float)
    faces[key] = read(mesh.loops, 'vertex_index', (len(mesh.polygons), 3), 'i')
    mats[key] = [m.name for m in mesh.materials]
    slots[key] = read(mesh.polygons, 'material_index', len(mesh.polygons), 'i')
    m = np.asarray(obj.matrix_world)
    stats_row, closed[key], comp_size[key], face_components[key] = topology(
        key, verts[key] @ m[:3, :3].T + m[:3, 3], faces[key])
    stats.append(stats_row)
csv_file('topologia', stats)
csv_file('camara', capture_poses())
print('Topología y cámaras completadas', peak_mib(), flush=True)
collisions, trees, xyz, reference, bounds = [], {}, {}, {}, {}
frames = [1, *range(25, 61), *range(85, 121), *range(145, 229), *range(283, 361, 7), 360]
frames = sorted(set(frames))
witnesses = []
tests = {1: ['right'], 25: ['left', 'right'], 42: ['right'], 60: ['left','right'],
         172: ['engine'], 186: ['cabin'], 228: ['cabin', 'fuel'], 318: ['cabin']}
for frame in frames:
    opening = 25 <= frame <= 120
    for key in objects:
        if opening and key not in ('left', 'right'):
            continue
        points = xyz[key] = world(key)
        bounds[key] = (points.min(0), points.max(0))
        trees[key] = BVHTree.FromPolygons(points.tolist(), faces[key].tolist(), all_triangles=True)
    for ka, kb in itertools.combinations(sorted(objects), 2):
        if opening and {'left', 'right'}.isdisjoint((ka, kb)):
            continue
        la, ha = bounds[ka]
        lb, hb = bounds[kb]
        if (ha < lb).any() or (hb < la).any():
            continue
        pairs = trees[ka].overlap(trees[kb])
        if pairs:
            row = compare(ka, kb, pairs)
            collisions.append(row)
            if kb in tests.get(frame, []) and ka == ('frame' if kb == 'fuel' else 'body') and row['cruces']:
                witnesses.append(evidence(row))
    if not opening or frame % 10 == 0:
        print('Cruces', frame, len(collisions), peak_mib(), flush=True)
collisions.sort(key=lambda row: -len(row))
csv_file('cruces', collisions)
(out / 'despiece-testigos.json').write_text(json.dumps(witnesses, indent=2), encoding='utf8', newline='\n')
report = dict(blender=bpy.app.version_string, archivo=path.name,
              sha256=hashlib.sha256(path.read_bytes()).hexdigest(), fotogramas=frames,
              fps=scene.render.fps / scene.render.fps_base, grupos=len(objects),
              materiales=len(bpy.data.materials), acciones=len(bpy.data.actions),
              unidades=scene.unit_settings.system, escala_m=scene.unit_settings.scale_length,
              resolucion=[scene.render.resolution_x, scene.render.resolution_y],
              vuelta_puertas_max_mm=symmetry(24, 60, 144),
              vuelta_despiece_max_mm=symmetry(144, 228, 504),
              ciclo_max_mm=symmetry(1, 1, 361), pico_residente_MiB=peak_mib())
(out / 'despiece.json').write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding='utf8', newline='\n')
