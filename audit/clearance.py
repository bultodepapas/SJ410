"""Pruebas dirigidas sobre las superficies de R34 evaluadas por Blender."""
from collections import defaultdict, Counter
from pathlib import Path
import json
import sys
import re

import bpy
import numpy as np
from mathutils.bvhtree import BVHTree

out = Path(sys.argv[-1])
out.mkdir(parents=True, exist_ok=True)
s = bpy.context.scene
assert 'Complete vehicle' in s.name

# Limitar el coste del grafo: solo para los objetos ajenos a estas comparaciones.
wheel = r'R19 / (?:FL|FR|RL|RR) / (?:Tyre carcass|Tread 68 pitches)'
surround = (r'Wheelhouse inner|Wheel tub|Mudflap|Flap retainer|Tub inner wheel arch|Wheel well end|'
            r'Front wing|Quarter panel|Flared wheel lip|Arch / folded edge|Arch / weld flange|'
            r'Fender bead|Rear / wheel arch trim|Leaf 0[1-6]  /  50 mm|Longeron  /|Steering arm|'
            r'R25 / Bumper / rolled shell|Drop bracket|Bumper top return|Sill valance')
doors = r'R24 / (LH|RH) / Door • drawn outer panel|R23 / (LH|RH) / One-piece upper door shell|R28 / (LH|RH) / Black housing'
posts = r'B pillar|A post lower|R23 / (LH|RH) / A post|Front wing|Quarter panel|Sill valance|R25 / GRP /|R25 / Return|R23 / Windscreen / folded reveal|R25 / Roof rail|Flared wheel lip'
hood = r'R30 / Hood / crowned shell|R29 / Liner / continuous pressed X|R29 / Stay / prop shaft'
engine = r'R23 / Windscreen|Windshield|Front wing|R30 / Grille / face|R29 / Fascia|R31 / Casting|R27 / Arm|Cowl infill|Rocker cover|Air cleaner|Carb hat|R25 / Guard|R30 / Guard|Alternator housing|Radiator|Fan extension|R26 / Scuttle'
glass = r'Drop glass / pane'
hardware = r'R34 / (LH|RH) (outside|release|cylinder|lock button) /|R24 / (LH|RH) / Door • drawn outer panel|Door inner skin|R26 / Door / rolled pad'
hatch = r'Backlight|Tailgate / glass frame|R19 / Spare / (Tyre carcass|Tread 68 pitches)|Tailgate / lower skin|Rear wiper / arm'
tail = r'Rear jamb$|Rear jamb\.001|R25 / GRP /|R25 / Return|Rear bumper|Rear corner|Quarter panel|Hardtop / D post|Tail upper deck|Cargo / upper shelf|R21 / Anodised'
blade = r'R27 / Blade / (contact lip|spring rail|primary yoke)|R27 / Arm / pressed channel'
screen = r'Windshield$|R23 / Windscreen / folded reveal|R30 / Hood / crowned shell|R31 / Casting'
tests = {'wheel': (wheel, surround), 'door': (doors, posts), 'hood':(hood, engine), 'window':(glass, hardware),
         'hatch': (hatch, tail), 'wiper':(blade, screen)}
patterns = {k: tuple(map(re.compile, v)) for k,v in tests.items()}
selected = set()
for o in s.objects:
    if o.type == 'MESH' and any(p.match(o.name) for pair in patterns.values() for p in pair):
        selected.add(o.name)
    elif o.type == 'MESH':
        for m in o.modifiers:
            if m.type in ('BEVEL','WEIGHTED_NORMAL'):
                m.show_viewport = False
s.frame_set(31)
graph = bpy.context.evaluated_depsgraph_get()
meshes = [s.objects[n] for n in sorted(selected) if s.objects[n].visible_get() and not s.objects[n].hide_render]
sets = {k: [[obj for obj in meshes if pattern.match(obj.name)] for pattern in pair] for k,pair in patterns.items()}
samples = {
    'wheel': [31,145,169,193,217,241,265,295,325,355,385,415,445,475,505] +
             [521+i*9+j for i in range(21) for j in (0,4,8)] + [721,781,841,842,902,962,963,993,1023,1053,1083],
    'window': [31,42,53,64,75,99,119,145,155,165,175,185],
    'door': [31,99,100,101,102,104,106,108,110,112,115,119,120,130,140,144,145],
    'hood': [31,75,76,79,84,90,96,102,105,108,111,114,117,121,124,128,135,140,144,145],
    'hatch': [31,75,80,85,90,95,100,105,110,115,119,120,125,130,135,140,145],
    'wiper': list(range(333,406,3))
}
print({k:[len(v) for v in pair] for k,pair in sets.items()}, flush=True)


class Shape:
    def __init__(self, obj):
        ev = obj.evaluated_get(graph)
        self.m = ev.data
        self.matrix = ev.matrix_world.copy()
        self.xyz = None
        self.tree = None
        # Las cajas solo descartan parejas. Para aceptar se cruzan triángulos.
        corners = np.array(ev.bound_box) @ np.array(self.matrix.to_3x3()).T + np.array(self.matrix.translation)
        self.low, self.high = corners.min(0), corners.max(0)

    def build(self):
        if self.tree is not None:
            return
        xyz = np.empty(len(self.m.vertices)*3, dtype=np.float32)
        self.m.vertices.foreach_get('co',xyz)
        self.xyz = xyz.reshape(-1,3) @ np.array(self.matrix.to_3x3()).T + np.array(self.matrix.translation)
        self.m.calc_loop_triangles()
        tris = np.empty(len(self.m.loop_triangles)*3, dtype=np.int32)
        self.m.loop_triangles.foreach_get('vertices',tris)
        self.tris = tris.reshape(-1,3)
        self.tree = BVHTree.FromPolygons(self.xyz.tolist(), self.tris.tolist(), all_triangles=True)


def crossings(X, Y):
    # Möller-Trumbore en ambas direcciones, en doble precisión.
    # Exigir punto interior en el segmento y en la cara evita contar un simple roce.
    e1, e2 = Y[:,1]-Y[:,0], Y[:,2]-Y[:,0]
    dot = lambda a, b: np.einsum('ij,ij->i',a,b)
    best = None
    for i in range(3):
        p = X[:,i]
        d = X[:,(i+1)%3]-p
        h = np.cross(d,e2)
        det = dot(e1,h)
        inv = np.divide(1.,det,where=np.abs(det)>1e-16,out=np.zeros_like(det))
        r = p-Y[:,0]
        u = dot(r,h)*inv
        q = np.cross(r,e1)
        v,t = dot(d,q)*inv, dot(e2,q)*inv
        normal = np.cross(e1,e2)
        norm = np.maximum(np.linalg.norm(normal,axis=1),1e-18)
        height = np.minimum(t,1-t) * np.abs(det) / norm
        valid = (u > .00001) & (v > .00001) & (1-u-v > .00001) & (height > .00001)
        if valid.any():
            idx = np.argmax(height*valid)
            if best is None or height[idx] > best[0]:
                best = (height[idx],p[idx]+t[idx]*d[idx])
    return best


def intersect(a,b):
    hits = a.tree.overlap(b.tree)
    if not hits:
        return None
    i,j = np.array(hits).T
    p,q = a.xyz[a.tris[i]], b.xyz[b.tris[j]]
    found = [val for val in (crossings(p,q), crossings(q,p)) if val is not None]
    if not found:
        return None
    h,x = max(found, key=lambda item:item[0])
    return {'pairs_bvh':len(hits), 'crossing_mm':np.round(x*1000,3).tolist(),
            'edge_plane_margin_mm':round(float(h*1000),4)}


records = []
screen_samples = []
tested, broad = Counter(), Counter()
for i,frame in enumerate(sorted(set().union(*samples.values()))):
    if i % 10 == 0:
        print('Pruebas',i,frame,len(records),flush=True)
    s.frame_set(frame)
    cache = {}
    def shape(obj):
        if obj.name not in cache:
            cache[obj.name] = Shape(obj)
        return cache[obj.name]
    for key, (moving, others) in sets.items():
        if frame not in samples[key]:
            continue
        for one in moving:
            a = shape(one)
            for other in others:
                b = shape(other)
                tested[key] += 1
                if (a.low>b.high).any() or (a.high<b.low).any():
                    continue
                broad[key] += 1
                a.build()
                b.build()
                result = intersect(a,b)
                if result:
                    records.append(dict(test=key,frame=frame,a=one.name,b=other.name,**result))
            if key=='wiper' and 'contact lip' in one.name:
                a.build()
                wind = shape(s.objects['Windshield'])
                wind.build()
                dist = np.array([wind.tree.find_nearest(p)[3] for p in a.xyz])*1000
                screen_samples.append([frame,one.name,round(float(dist.min()),4),round(float(dist.max()),4)])
report = dict(blender=bpy.app.version_string,scene=s.name,layer=bpy.context.view_layer.name,
              samples=samples,groups={k:[[o.name for o in group] for group in v] for k,v in sets.items()},
              pairs=tested,after_aabb=broad,crossings=records,wiper_distances_mm=screen_samples)
(out/'r34-cruces.json').write_text(json.dumps(report,ensure_ascii=False,indent=1), encoding='utf8', newline='\n')
