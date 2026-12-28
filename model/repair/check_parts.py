"""Valida el banco guardado o su GLB por separado, en Blender 5.3."""
from collections import defaultdict
import gzip
from hashlib import sha256
import json
from pathlib import Path
import sys

import bmesh
import bpy
from mathutils.bvhtree import BVHTree
import numpy as np

args = sys.argv[sys.argv.index('--')+1:]
out = Path(args[-1])
web = len(args) == 2
src = Path(bpy.data.filepath)
if web:
    src = Path('parts.glb')
    src.write_bytes(gzip.decompress(Path(args[0]).read_bytes()))
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.fps = 24
    assert bpy.ops.import_scene.gltf(filepath=str(src.resolve()), merge_vertices=True) == {'FINISHED'}
else:
    scene = bpy.context.scene
scene.frame_set(0 if web else 1)
members = sorted((o for o in scene.objects if o.type == 'MESH' and o.parent), key=lambda o: o.name)
names = [o.name for o in members]
print('Mallas',len(names),names[:1], flush=True)
assert len(names) == 137 and len({n[:2] for n in names}) == 7
graph = bpy.context.evaluated_depsgraph_get()
verts, tris, topology = [], [], {}
for o in members:
    obj = o.evaluated_get(graph)
    mesh = obj.data
    world = np.array(obj.matrix_world, dtype=np.float64)
    coords = np.array([v.co[:] for v in mesh.vertices])
    xyz = (coords @ world[:3,:3].T + world[:3,3]) * 1000
    faces = np.array([t.vertices[:] for t in mesh.loop_triangles])
    a, b, c = xyz[faces.T]
    tiny = int((np.linalg.norm(np.cross(b-a,c-a), axis=1)<2e-8).sum())
    if not web:
        bm = bmesh.new()
        bm.from_mesh(mesh)
        issues = dict(boundary=sum(e.is_boundary for e in bm.edges),
                      nonmanifold=sum(not e.is_manifold for e in bm.edges),
                      winding=sum(not e.is_contiguous for e in bm.edges),
                      tiny=tiny)
        bm.free()
        if any(issues.values()):
            topology[o.name] = issues
    elif tiny:
        topology[o.name] = dict(tiny=tiny)
    verts.append(xyz)
    tris.append(faces.tolist())

# Solo hay traslaciones relativas. Validarlo antes de reutilizar la geometría.
frames = np.arange(1, (66 if web else 150)+.25, .5)
matrices = []
for f in frames:
    scene.frame_set(int(f)-int(web), subframe=float(f % 1))
    matrices.append(np.asarray([np.array(o.matrix_world, dtype=np.float64) for o in members]))
matrices = np.asarray(matrices)
assert np.max(np.abs(matrices[:,:,:3,:3]-matrices[0,:,:3,:3])) < 1e-7
motion = (matrices[:,:,:3,3]-matrices[0,:,:3,3]) * 1000
extents = np.linalg.norm(motion,axis=2)
lo = np.array([v.min(axis=0) for v in verts])
hi = np.array([v.max(axis=0) for v in verts])
moving = np.zeros((137,137), dtype=bool)
for d in motion:
    moving |= np.sum((d[:,None] - d[None,:])**2, axis=2) > .001**2
contacts = {}
errors = defaultdict(list)
orig = []
frame_bounds = [1,1,0,0]
if not web:
    assert not bpy.data.libraries
    cam = scene.camera
    camera = np.array(cam.matrix_world.inverted(), dtype=np.float64)
    width = 1000*cam.data.ortho_scale
    height = width*scene.render.resolution_y/scene.render.resolution_x
    projection = camera[:2,:3] / np.array([[width], [height]])
    offset = camera[:2,3]*1000 / np.array([width, height]) + .5
    left = np.array([(p@projection.T).min(axis=0) for p in verts])
    right = np.array([(p@projection.T).max(axis=0) for p in verts])
    frame_bounds = [np.min(left+offset+motion@projection.T, axis=(0,1)).tolist(),
                    np.max(right+offset+motion@projection.T, axis=(0,1)).tolist()]


def make_tree(k, d):
    return BVHTree.FromPolygons((verts[k]+d[k]).tolist(), tris[k], all_triangles=True)


for frame, d in zip(frames,motion):
    lows, highs = lo+d, hi+d
    boxes = np.all(lows[:,None]<=highs[None,:],axis=2)
    pairs = np.triu(boxes & boxes.T, k=1)
    if frame > 1:
        pairs &= moving
    trees = {}
    for i,j in np.transpose(np.nonzero(pairs)):
        for k in (i,j):
            if k not in trees:
                trees[k] = make_tree(k,d)
        if trees[i].overlap(trees[j]):
            if moving[i,j]:
                errors[names[i]+' / '+names[j]].append(float(frame))
            elif frame == 1:
                orig.append((i,j))

for group, a, b in ((7, 'Rod • stub','Knob • mushroom'), (5, 'Cam • peened hub','Cam • pierced tail'),
                    (6, 'Cam • peened hub','Cam • pierced tail')):
    i, j = [names.index(f'{group:02d} / {s}') for s in (a,b)]
    distances = []
    for k,m in ((i,j),(j,i)):
        tree = make_tree(k,motion[0])
        distances.append(min(tree.find_nearest(p)[3] for p in verts[m]))
    contacts[names[i]+' / '+names[j]] = min(distances)

report = dict(source=src.name, sha256=sha256(src.read_bytes()).hexdigest(),
              blender=bpy.app.version_string, objects=len(members), triangles=sum(map(len,tris)),
              samples=len(frames), range=[1,int(frames[-1])], step=.5,
              moving_pairs=int(np.count_nonzero(moving)//2), moving_crossings=errors,
              static_intersections_in_F1=len(orig), topology=topology,
              rest_seat_upper_mm=contacts, floor_min_mm=float((lo[None,:,2]+motion[:,:,2]).min()),
              return_F137_mm=None if web else float(extents[272].max()),
              peak_travel_mm=float(extents.max()), moving=int((extents.max(axis=0)>.001).sum()),
              camera_bounds=None if web else frame_bounds)
print('RESULT', json.dumps(report,ensure_ascii=False)[:2500], flush=True)
stem = 'web' if web else 'blender'
report['static_pairs_F1'] = [[names[i],names[j]] for i,j in orig]
(out/f'herrajes-{stem}.json').write_text(json.dumps(report, ensure_ascii=False,indent=2)+'\n', encoding='utf8')
assert not errors and not topology and max(contacts.values()) < .001
assert report['moving'] == 137 and report['floor_min_mm'] > 0
if not web:
    assert report['return_F137_mm'] < .001 and min(frame_bounds[0]) > 0 and max(frame_bounds[1]) < 1
    # Posiciones absolutas en mm y ejes glTF para contrastar con Three.js.
    poses = matrices[:131,:,:3,3][:,:,[0,2,1]] * np.array([1000,1000,-1000])
    (out/'poses.json').write_text(json.dumps(dict(names=names,xyz=poses.tolist()),ensure_ascii=False), encoding='utf8')
