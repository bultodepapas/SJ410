"""Cortes planos y verificación independiente de los dos solapes de R34."""
import json
from pathlib import Path
import sys
import bpy
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree

out = Path(sys.argv[-1])
out.mkdir(parents=True,exist_ok=True)
src = bpy.context.scene
assert 'Complete vehicle' in src.name
scene = bpy.data.scenes.new('Secciones del tren motriz')

def link(o):
    if o.name not in scene.objects:
        if o.parent:
            link(o.parent)
        scene.collection.objects.link(o)

# Testigos de mechanisms.py expresados en mm. Plano de corte perpendicular
# al último eje. La prueba se repite directamente sobre las caras evaluadas.
tests = [
    (31, ('Crown wheel 43.001','Pinion 11.001'), (1961.44652,90.75505,9.29571)),
    (781, ('Crown wheel 43.001','Pinion 11.001'), (1960.57546,92.223,12.1957)),
    (31, ('Pressure plate','Clutch disc'), (407.22501,46.38249,313.06511)),
    (75, ('Pressure plate','Clutch disc'), (407.22501,33.00831,224.89271))]
for _,names,_ in tests:
    for name in names:
        link(src.objects[name])
wheels = ['R19 / '+side+' / Tyre carcass' for side in ('FL','FR','RL','RR')]
for name in wheels:
    link(src.objects[name])
bpy.context.window.scene = scene
dg = bpy.context.evaluated_depsgraph_get()

def shape(name):
    obj = scene.objects[name].evaluated_get(dg)
    mesh = obj.data
    v = np.array([obj.matrix_world @ vert.co for vert in mesh.vertices])*1000
    tri = np.array([tuple(t.vertices) for t in mesh.loop_triangles])
    return v, tri

def winding(x):
    a,b,c = x.transpose(1,0,2)
    def dot(u,v):
        return np.sum(u*v,axis=1)
    al,bl,cl = np.linalg.norm(x,axis=2).T
    den = al*bl*cl+dot(a,b)*cl+dot(b,c)*al+dot(c,a)*bl
    return float(np.arctan2(dot(a,np.cross(b,c)),den).sum()/(2*np.pi))

def check_edges(tri):
    edges = np.concatenate([tri[:,[i,(i+1)%3]] for i in range(3)])
    _,idx,counts = np.unique(np.sort(edges,axis=1),axis=0,return_inverse=True,return_counts=True)
    balance = np.bincount(idx.ravel(),weights=np.sign(edges[:,1]-edges[:,0]))
    return int(np.sum((counts!=2) | (balance!=0)))

def section(vertices,faces):
    # El tercer componente es la distancia con signo al plano del testigo.
    # Guardar el punto una sola vez por arista compartida.
    assert np.min(abs(vertices[:,2])) > 1e-8
    points = {}
    links = {}
    for tri in faces:
        crossing = []
        for i,j in zip(tri,tri[[1,2,0]]):
            if vertices[i,2]*vertices[j,2] < 0:
                key = tuple(sorted((i,j)))
                if key not in points:
                    u,v = vertices[i],vertices[j]
                    points[key] = (u+(v-u)*u[2]/(u[2]-v[2]))[:2].round(6).tolist()
                crossing.append(key)
        if crossing:
            i,j = crossing
            links.setdefault(i,[]).append(j)
            links.setdefault(j,[]).append(i)
    assert all(len(x)==2 for x in links.values())
    loops = []
    while links:
        start = next(iter(links))
        chain = []
        p = start
        while p in links:
            chain.append(points[p])
            i,j = links.pop(p)
            p = i if i in links else j
        assert start in (i,j)
        loops.append(chain)
    return loops

rows = []
for frame,names,point in tests:
    scene.frame_set(frame)
    axes = [0,1,2] if 'Crown' in names[0] else [0,2,1]
    row = dict(frame=frame,point_mm=point,axes=axes,parts=[])
    for name in names:
        v,tri = shape(name)
        relative = v - point
        number = winding(relative[tri])
        nearest = BVHTree.FromPolygons(relative.tolist(),tri.tolist(),all_triangles=True).find_nearest(Vector())[3]
        print(frame,name,number,nearest,flush=True)
        row['parts'].append(dict(name=name,winding=number,margin_mm=nearest,edge_errors=check_edges(tri),
                                 outlines_mm=section(relative[:,axes],tri)))
    rows.append(row)
tire_checks = {}
for frame in (31,775,781,785):
    scene.frame_set(frame)
    tire_checks[frame] = {}
    for name in wheels:
        v,_ = shape(name)
        m = np.array(scene.objects[name].matrix_world)
        center = (v.min(0)+v.max(0))*.5
        # El vector de mínima varianza identifica el eje de la carcasa.
        values,axes = np.linalg.eigh(np.cov((v-center).T))
        axis = axes[:,0] * np.sign(axes[1,0])
        radial = np.linalg.norm(np.cross(v-center,axis),axis=1)
        tire_checks[frame][name] = dict(center_mm=center.tolist(),axis=axis.tolist(),matrix=m.tolist(),
                                        max_radius_mm=float(radial.max()))
(out/'r34-cortes.json').write_text(json.dumps(dict(cuts=rows,tires=tire_checks),ensure_ascii=False),encoding='utf8', newline='\n')
