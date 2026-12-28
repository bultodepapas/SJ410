"""Canales de rodadura, cuadro de mando y tomas de ensayo de R35."""
from math import pi, atan2, degrees
from mathutils import Quaternion
import bpy

def curves(obj):
    ad=obj.animation_data
    if ad and ad.action:
        for layer in ad.action.layers:
            for strip in layer.strips:
                for bag in strip.channelbags:
                    if bag.slot_handle==ad.action_slot_handle:
                        yield from bag.fcurves

def find(obj,path):
    return sorted((f for f in curves(obj) if f.data_path==path),key=lambda f:f.array_index)

def put(f,points):
    """Reemplazar únicamente el intervalo especificado. Mantener los datos fuera de él."""
    original=[tuple(p.co) for p in f.keyframe_points]
    start,end=points[0][0],points[-1][0]
    values=[p for p in original if p[0]<start]+points+[p for p in original if p[0]>end]
    ks=f.keyframe_points
    ks.clear()
    ks.add(len(values))
    ks.foreach_set('co',[x for pair in values for x in pair])
    for key in ks:
        key.interpolation='LINEAR'
    f.update()

def q_at(fs,f):
    return Quaternion(tuple(k.evaluate(f) for k in fs)).normalized()

def rolling(s):
    # En 2H conservar la velocidad media de cada portadiferencial.
    # Los semiejes giran respecto al eje vivo. Las puntas exteriores giran
    # respecto a la mangueta. Intercambiar solo la componente diferencial.
    for axle in ('Front','Rear'):
        front=axle=='Front'
        def rotation(name):
            return find(s.objects[name],'rotation_quaternion')
        axle_q=rotation(f'R06 / {axle} live axle')
        shafts=[rotation('R12 / '+axle[0]+side+' halfshaft') for side in ('L','R')]
        correction={}
        for f in range(721,842):
            rel=[q_at(axle_q,f).inverted()@q_at(fs,f) for fs in shafts]
            diff=rel[0].inverted()@rel[1]
            correction[f]=2*atan2(diff.y,diff.w)
        for side,sign in (('L',1),('R',-1)):
            moving={'halfshaft':1.0}
            if front:
                moving.update(hub=1.0,bisector=1.0,rollers=.567)
            for part,factor in moving.items():
                fs=rotation(f'R12 / {axle[0]}{side} {part}')
                qs={f:q_at(fs,f)@Quaternion((0,1,0),sign*factor*delta) for f,delta in correction.items()}
                for i,fc in enumerate(fs):
                    put(fc,[(f,q[i]) for f,q in qs.items()])

def update_program(s):
    panel=s.objects['R15 / Test inputs and indication']
    throw=find(s.objects['R09 / Throwout'],'location')[0]
    crank=find(s.objects['R08 / crank'],'rotation_euler')[0]
    kingpins=[find(s.objects[f'Kingpin pivot {k}'],'rotation_quaternion') for k in (-1,1)]
    for key in ('Clutch engaged','Crank degrees','4WD indicator','Steering degrees','Terrain source'):
        fc=find(panel,f'["{key}"]')[0]
        pts=[]
        for f in range(1,721):
            if key=='Clutch engaged': x=max(0,min(1,(throw.evaluate(f)-.4498)/.0032))
            if key=='Crank degrees': x=degrees(crank.evaluate(f))
            if key=='4WD indicator': x=1
            if key=='Steering degrees':
                dirs=[q_at(fs,f).to_matrix() for fs in kingpins]
                x=sum(degrees(atan2(-m[0][1],m[1][1])) for m in dirs)/2
            if key=='Terrain source': x=f
            pts.append((f,x))
        put(fc,pts)
    # Terminar la retracción dentro de la toma de arranque.
    starter=find(s.objects['R15 / Starter drive'],'location')[0]
    put(starter,[(i, .382-(i-517)*.0135/3) for i in range(517,521)])

def sequences(s):
    # Barrer las filas en zigzag. No volver del tope izquierdo al derecho
    # en un solo fotograma. Las manguetas y todos los mandos se remuestrean juntos.
    endcuts=(520,720,841,962)
    seen=set()
    for block in (*s.objects,*bpy.data.shape_keys,s):
        for fc in curves(block):
            handle=fc.as_pointer()
            if handle in seen:continue
            seen.add(handle)
            if not fc.keyframe_points:continue
            if fc.range()[1]<520:continue
            if fc.range()[0]<710:
                values=[fc.evaluate(f) for f in range(521,710)]
                if max(values)-min(values)>1e-9:
                    put(fc,[(521+i,values[i+8-2*(i%9)] if i//9%2 else values[i]) for i in range(189)])
            # Evitar giros Euler fantasma incluso al remuestrear subfotogramas.
            for cut in endcuts:
                if abs(fc.evaluate(cut+1)-fc.evaluate(cut))<1e-9:continue
                a,b=fc.evaluate(cut),fc.evaluate(cut+1)
                fc.keyframe_points.insert(cut+1,b,options={'FAST'}).interpolation='LINEAR'
                fc.keyframe_points.insert(cut,a,options={'FAST'}).interpolation='CONSTANT'
                fc.update()
    for f,label in [(65,'Servicio'),(70,'Freno aplicado'),(520,'Fin de arranque'),(709,'Fin de matriz')]:
        s.timeline_markers.new('R35 / '+label,frame=f)

def apply(scene):
    rolling(scene)
    update_program(scene)
    sequences(scene)
