"""R34. Banco temporal de pares internos. No se modifica el archivo fuente."""
import json
import sys
from pathlib import Path
from collections import defaultdict

import bpy
from mathutils import Vector
from mathutils.geometry import intersect_ray_tri
from mathutils.bvhtree import BVHTree
import numpy as np

out = Path(sys.argv[-1])
out.mkdir(parents=True, exist_ok=True)
src = bpy.context.scene
assert 'Complete vehicle' in src.name
bench = bpy.data.scenes.new('Prueba de mecanismos')
# La capa de carrocería oculta las piezas internas. Se enlazan a una escena
# temporal los mismos objetos con sus ancestros. No se añaden claves ni restricciones.
def link(obj):
    if obj.name in bench.objects:
        return
    if obj.parent:
        link(obj.parent)
    bench.collection.objects.link(obj)


def numbered(name,i):
    return name + (f'.{i:03d}' if i else '')


boxes = [(n+' main', n+' counter') for n in ('Primary','First','Second','Third','Fifth','Transfer primary','High range','Low range')]
boxes.extend([('Reverse drive','Reverse idler'),('Reverse idler','Reverse main'),
              ('Crown wheel 43','Pinion 11'),('Crown wheel 43.001','Pinion 11.001')])
start = [('R15 / Nine tooth pinion','Ring gear')]
clutch = [('Flywheel','Clutch disc'),('Pressure plate','Clutch disc')]
motor = [('Piston '+str(i+1),'Cylinder casting') for i in range(4)]
motor += [('Piston '+str(i%4+1),numbered('Valve head',i)) for i in range(8)]
brakes = [(numbered('Brake disc  /  289 x 10', i//2),numbered('Front friction pad',i)) for i in range(4)]
brakes += [(numbered('Rear drum  /  220 ID', i//2),numbered('Curved lining',i)) for i in range(4)]
cycles = {
    'gears':(boxes, list(range(31,55,2))+[124,208,292,376,460,781,902,1023]),
    'starter':(start,list(range(505,522))),
    'clutch':(clutch,[1,20,31,40,59,65,70,75,80,84,90,99,124,292,460,481,505,781,902,1023]),
    'pistons':(motor,list(range(31,151,3))),
    'brakes':(brakes,[1,31,40,61,75,*range(76,101),110,119,145,169,217,241,292,376,460,781,902,1023])}
measured = {name for pairs,_ in cycles.values() for pair in pairs for name in pair}
for name in sorted(measured):
    link(src.objects[name])
for name in ('R09 / Throwout','R09 / Clutch release','Hand lever axis','Brake actuator -1','Brake actuator 1'):
    link(src.objects[name])
bpy.context.window.scene = bench
bench.frame_set(31)
graph = bpy.context.evaluated_depsgraph_get()
print('Serie de pares',len(measured),len(bench.objects),flush=True)
audit = dict(blender=bpy.app.version_string,source=src.name,
             inputs={name:dict(parent=o.parent.name if o.parent else None,
                               modifiers=[m.type for m in o.modifiers], constraints=len(o.constraints),
                               shape_keys=bool(getattr(o.data,'shape_keys',None)),
                               animated=bool(o.animation_data), hidden=o.hide_viewport)
                     for name,o in sorted(bench.objects.items())})
assert not any(item['hidden'] for item in audit['inputs'].values())


class Shape:
    def __init__(self, name):
        obj = bench.objects[name].evaluated_get(graph)
        mesh = obj.data
        self.world = obj.matrix_world.copy()
        self.vertices = [self.world @ v.co for v in mesh.vertices]
        self.v = np.array(self.vertices)
        self.faces = [tuple(t.vertices) for t in mesh.loop_triangles]
        self.tree = BVHTree.FromPolygons(self.vertices,self.faces,all_triangles=True)
        assert self.faces and self.v.any()


def inside(tree,point):
    # Paridad en seis direcciones de prueba. Rechazar contactos casi tangentes.
    for ray in ((1,.176,.388),(-1,-.176,-.388),(.162,1,-.141),(-.162,-1,.141),
                (-.118,.277,1),(.118,-.277,-1)):
        direction = Vector(ray).normalized()
        pos = point
        n = 0
        while n < 128:
            hit = tree.ray_cast(pos,direction)
            if hit[0] is None:
                break
            n += 1
            pos = hit[0] + direction*1e-6
        if n%2 != 1:
            return False
    return True


def witness(a,b,hits):
    # Medir un punto COMÚN del interior de ambos sólidos, no solo cajas solapadas.
    # Desde el vértice de una cara solapada hacia el interior de su propia superficie.
    for x,y,idx in ((a,b,0),(b,a,1)):
        subset = {v for h in hits for v in x.faces[h[idx]]}
        nearest = [(y.tree.find_nearest(x.vertices[i])[3],i) for i in subset]
        for dist,i in sorted(nearest,reverse=True)[:250]:
            if dist < .00004 or not inside(y.tree,x.vertices[i]):
                continue
            normal = x.tree.find_nearest(x.vertices[i])[1]
            for sign in (-1,1):
                for ratio in (.45,.12):
                    p = x.vertices[i] + normal * (dist*ratio*sign)
                    margins = [k.tree.find_nearest(p)[3]*1000 for k in (a,b)]
                    if min(margins) > .01 and inside(x.tree,p) and inside(y.tree,p):
                        return dict(xyz_mm=[round(v*1000,5) for v in p],
                                    surfaces_mm=[round(v,5) for v in margins])
    # En los dientes puede cruzarse una arista sin que entre ninguno de
    # sus extremos. Buscar el tramo común entre los triángulos de cada par.
    for i,j in hits[:160]:
        faces = [[o.vertices[p] for p in o.faces[f]] for o,f in ((a,i),(b,j))]
        points = []
        for t,q in (faces,faces[::-1]):
            for u,v in zip(t,t[1:]+t[:1]):
                p = intersect_ray_tri(*q,v-u,u)
                if p is not None and (p-u).length < (v-u).length:
                    points.append(p)
        if len(points) < 2 or (points[0]-points[1]).length < .00004:
            continue
        p = (points[0]+points[1])*.5
        na,nb = [(q[1]-q[0]).cross(q[2]-q[0]).normalized() for q in faces]
        for sign in (1,-1):
            for step in (.00035,.00012,.000035):
                q = p - (na+nb*sign).normalized()*step
                margins = [t.tree.find_nearest(q)[3]*1000 for t in (a,b)]
                if min(margins) > .01 and inside(a.tree,q) and inside(b.tree,q):
                    return dict(xyz_mm=[round(v*1000,5) for v in q],
                                surfaces_mm=[round(v,5) for v in margins])
    return None


def gap_along(a,b,vec):
    unit = np.array(vec.normalized())
    x,y = a.v @ unit,b.v @ unit
    return round(float(1000*max(x.min()-y.max(),y.min()-x.max())),5)


records = defaultdict(list)
witnesses = {}
brake_motion = {}
for frame in sorted(set().union(*(frames for _,frames in cycles.values()))):
    bench.frame_set(frame)
    cache = {}
    for tag,(pairs,frames) in cycles.items():
        if frame not in frames:
            continue
        if tag=='brakes':
            brake_motion[frame] = {n:list(bench.objects[n].rotation_euler) for n in ('Hand lever axis','Brake actuator -1','Brake actuator 1')}
        for a,b in pairs:
            for k in (a,b):
                if k not in cache:
                    cache[k] = Shape(k)
            x,y = cache[a],cache[b]
            hits = x.tree.overlap(y.tree)
            key = a+' / '+b
            item = dict(frame=frame,hits=len(hits))
            if tag in ('starter','clutch'):
                item['axial_gap_mm'] = gap_along(x,y,Vector((1,0,0)))
            if tag=='clutch':
                item['throwout_x_mm'] = round(1000*bench.objects['R09 / Throwout'].matrix_world.translation.x,5)
            if tag=='brakes':
                if a.startswith('Brake disc'):
                    item['axial_gap_mm'] = gap_along(x,y,x.world.to_3x3() @ Vector((0,1,0)))
                item['vertex_sample_min_mm'] = round(1000*min(x.tree.find_nearest(v)[3] for v in y.vertices),5)
            if tag=='pistons' and b.startswith('Valve'):
                item['gap_z_mm'] = gap_along(x,y,Vector((0,0,1)))
            if hits and (key not in witnesses or frame in (31,75,781)):
                result = witness(x,y,hits)
                if result:
                    witnesses.setdefault(key,[]).append(dict(frame=frame,**result))
                    print('Interior',key,frame,result,flush=True)
            records[key].append(item)
audit.update(results=records,inside=witnesses,brake_controls=brake_motion)
(out/'r34-mecanismos.json').write_text(json.dumps(audit,ensure_ascii=False,indent=1),encoding='utf8', newline='\n')
