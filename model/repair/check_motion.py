"""Reabrir R35. Comprobar transformaciones y los rangos de las seis tomas."""
import bpy
from pathlib import Path
from math import degrees
import json
import numpy as np
import sys
source=bpy.data.scenes['SJ413Q R35 | Complete vehicle']
assert source.name.startswith('SJ413Q R35')
out=Path(sys.argv[-1])
report={'blender':bpy.app.version_string,'scene':source.name,'layers':len(source.view_layers),'takes':{}}
for scene in bpy.data.scenes:
    if not scene.name.startswith('R35 / 0'):continue
    report['takes'][scene.name]=dict(start=scene.frame_start,end=scene.frame_end,initial=scene.frame_current,
        geometries=sum(o.type in {'CURVE','MESH','FONT'} for o in scene.objects),
        animated=sum(bool(o.animation_data) for o in scene.objects),camera=scene.camera.name)
bench=bpy.data.scenes.new('Banco de control R35')
def link(o):
    if o.name in bench.objects:return
    if o.parent:link(o.parent)
    bench.collection.objects.link(o)
tracks=[o for o in source.objects if o.type=='EMPTY' or o.name.endswith('/ Tyre carcass') or o.name in (
        'Pressure plate','Clutch disc','Flywheel','Range sliding dog','Front sliding dog')]
for o in tracks:link(o)
bpy.context.window.scene=bench
nframes=source.frame_end
m=np.empty((nframes,len(tracks),4,4))
panel=bench.objects['R15 / Test inputs and indication']
signal=np.empty((nframes,5))
for j in range(nframes):
    bench.frame_set(j+1)
    m[j]=[np.array(o.matrix_world) for o in tracks]
    signal[j]=[panel['Crank degrees'],panel['Clutch engaged'],bench.objects['R08 / crank'].rotation_euler.x,
               bench.objects['R08 / cam'].rotation_euler.x,bench.objects['R09 / Throwout'].location.x]
names=[o.name for o in tracks]
def pose(name):return m[:,names.index(name)]
def position(name):return pose(name)[:,:3,3]*1000
def span(seq):return [round(float(seq.min()),7),round(float(seq.max()),7)]
def spin(name):
    rot=pose(name)[:,:3,:3]
    return np.rad2deg(2*np.arcsin(np.minimum(1,np.linalg.norm(np.diff(rot,axis=0),axis=(1,2))/np.sqrt(8))))
report['matrix_samples']=len(names)*nframes
report['frames']=nframes
report['controls']=len(names)
report['cam_error_deg']=span(np.rad2deg(signal[:,2]-2*signal[:,3]))
report['indicator_error_deg']=span(signal[:,0]-np.rad2deg(signal[:,2]))
report['release_error']=span(signal[:,1]-np.clip((signal[:,4]-.4498)/.0032,0,1))
report['rod_mm']={str(i):span(np.linalg.norm(position('R08 / rod '+str(i))-position('R08 / piston '+str(i)),axis=1)) for i in range(1,5)}
report['stroke_mm']={str(i):float(np.ptp(position('R08 / piston '+str(i))[:,2])) for i in range(1,5)}
report['axes_mm']={ax:span(position('R06 / '+ax+' live axle')[:,2]) for ax in ('Front','Rear')}
report['drive_roll']={}
for ax in ['Front','Rear']:
    wheels=[spin('R19 / '+ax[0]+side+' / Tyre carcass')[720:840] for side in ['L','R']]
    side=[spin('R12 / '+ax[0]+k+' halfshaft')[720:840] for k in ['L','R']]
    carrier=spin('R12 / '+ax+' carrier')[720:840]
    report['drive_roll'][ax]=dict(mean_diff_error_deg=span((side[0]+side[1])/2-carrier),
        per_frame_deg_775_785=[span(w[54:64]) for w in wheels],turn_sum_deg=[float(w.sum()) for w in wheels])
report['clutch_centers_mm']=dict(plate=span(position('Pressure plate')[:,0]),disc=span(position('Clutch disc')[:,0]))
report['invalid_drivers']=[o.name for o in bench.objects if o.animation_data for f in o.animation_data.drivers if not f.driver.is_valid]
assert np.isfinite(m).all()
print('R35',report['matrix_samples'],report['drive_roll'],report['indicator_error_deg'],flush=True)
(out/'movimiento.json').write_text(json.dumps(report,indent=2,ensure_ascii=False),encoding='utf8',newline='\n')
