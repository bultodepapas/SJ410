"""Recalcular el diagnóstico con las curvas, las matrices mundiales y los cortes."""
import json
from pathlib import Path
import sys
import numpy as np

base = Path(sys.argv[1]) if len(sys.argv) > 1 else Path('docs/auditoria/datos')
curves = dict(np.load(base/'curves.npz',allow_pickle=False))
motion = dict(np.load(base/'motion.npz',allow_pickle=False))
geo = json.loads((base/'r34-cortes.json').read_text())['tires']
names = list(motion['names'])
assert np.array_equal(motion['frames'],np.arange(1,1084))
deg = np.rad2deg

def v(name,field='rotation_euler:0'):
    return curves[name+'|'+field]

def world(name):
    return motion['world'][:,names.index(name)].astype(float)

def rot(name):
    m = world(name)[:,:3,:3]
    return m / np.linalg.norm(m,axis=1,keepdims=True)

def steps(name):
    # Ángulo menor entre matrices ortonormales sucesivas, en grados.
    m = rot(name)
    return deg(2*np.arcsin(np.clip(np.linalg.norm(np.diff(m,axis=0),axis=(1,2))/np.sqrt(8),0,1)))

def span(x):
    return [float(x.min()),float(x.max())]

def projected(n):
    return deg(np.arctan2(-n[:,0],n[:,1]))

def vec(name):
    return world(name)[:,:3,3]*1000

def travel(name):
    return float(np.ptp(v(name,'location:2'))*1000)

def ratio(a,b,f):
    return float((a[f+1]-a[f-3])/(b[f+1]-b[f-3]))

def panel(key):
    return motion['inputs'][:,list(motion['keys']).index(key)]

crank = deg(v('R08 / crank'))
cam = deg(v('R08 / cam'))
shaft = deg(v('R09 / Input'))
out = deg(v('R09 / Output'))
transfer = deg(v('R08 / transfer input'))
rear = deg(v('R12 / R15 Rear output'))
d = dict(frames=len(crank), channels=len(curves), world_objects=len(names))
d['engine'] = dict(cam_2x_error_deg=float(np.max(abs(crank-2*cam))),
    crank_f70_75_deg=crank[[69,74]].tolist(),input_f70_75_deg=shaft[[69,74]].tolist(),
    crank_f509_517_deg=crank[[508,516]].tolist(),starter_travel_mm=float(np.ptp(v('R15 / Starter drive','location:0'))*1000),
    starter_rotation_deg=float(np.ptp(deg(v('R15 / Starter drive')))),cylinders=[])
for i in range(1,5):
    rod,piston = (vec('R08 / '+s+' '+str(i)) for s in ('rod','piston'))
    d['engine']['cylinders'].append(dict(cylinder=i,origin_spacing_mm=span(np.linalg.norm(piston-rod,axis=1)),
        stroke_mm=float(np.ptp(piston[:,2])), first_vs_2H_max_mm=float(np.max(abs(piston[30:151]-piston[720:841])))))
d['gear_samples'] = [dict(frame=f,input_output=ratio(shaft,out,f),transfer_rear=ratio(transfer,rear,f))
                      for f in (40,124,208,292,376,460,781,902,1023)]
d['openings'] = {name:span(deg(v(name,field))) for name,field in [
    ('Door swing -1','rotation_euler:2'),('Door swing 1','rotation_euler:2'),
    ('R13 / Bonnet hinges','rotation_euler:1'),('R13 / Rear door','rotation_euler:2'),
    ('R16 / Rear lift glass','rotation_euler:1'),('R15 / Wiper sweep','rotation_axis_angle:0'),
    ('R15 / Wiper sweep.001','rotation_axis_angle:0'),('Hand lever axis','rotation_euler:1')]}
d['window_travel_mm'] = [travel('R14 / '+side+' / Lift') for side in ('LH','RH')]
d['suspension'] = {}
for end in ('Front','Rear'):
    ax = 'R06 / '+end+' live axle'
    a = rot(ax)
    d['suspension'][end] = dict(center_z_mm=span(vec(ax)[:,2]),roll_deg=span(deg(np.arctan2(a[:,2,1],a[:,2,2]))))

# F775–785, 11 muestras y 10 intervalos. El eje normal a la rueda es Z
# local. Se orienta hacia +Y y se confronta con las mallas del otro banco.
turn = {}
tire = 'R19 / {} / Tyre carcass'
for side in ('FL','FR','RL','RR'):
    name = tire.format(side)
    normal = rot(name)[:,:,2]
    normal *= np.sign(normal[:,1:2])
    pos = vec(name)
    err = []
    for f,samples in geo.items():
        j = int(f)-1
        prop = samples[name]
        err.append([np.linalg.norm(pos[j]-prop['center_mm']),
                    np.linalg.norm(normal[j]-prop['axis'])])
    angular = steps(name)[774:784]
    turn[side] = dict(center_f781_mm=pos[780].tolist(),
        axis_error_max=float(np.max(err,axis=0)[1]),center_error_max_mm=float(np.max(err,axis=0)[0]),
        carcass_radius_mm=geo['781'][name]['max_radius_mm'],yaw_deg=span(projected(normal)[774:785]),
        angle_per_frame_deg=span(angular),mean_deg_per_frame=float(angular.mean()))
    if side[0]=='F':
        x0,y0 = pos[780,:2]
        xr = vec(tire.format('RL'))[780,0]
        turn[side]['axis_intersect_rear_y_mm'] = float(y0 + (xr-x0)*normal[780,1]/normal[780,0])
rear_ratio = turn['RL']['mean_deg_per_frame']/turn['RR']['mean_deg_per_frame']
ideal = []
for side in ('FL','FR'):
    y = turn[side]['axis_intersect_rear_y_mm']
    ideal.append(abs((y-turn['RL']['center_f781_mm'][1])/(y-turn['RR']['center_f781_mm'][1])))
d['turn_775_785'] = dict(wheels=turn,rear_left_right=rear_ratio,rolling_ratio_per_front_axis=ideal)
kp = projected(rot('Kingpin pivot -1')[:,:,1])
d['grid'] = dict(rows=21,columns=9,reset_from_frames=(np.where(abs(np.diff(kp))>40)[0]+1).tolist(),
                 kingpin_jump_529_530_deg=float(kp[529]-kp[528]))
d['resets'] = [dict(start=f,end=f+1,crank_channel_delta_deg=float(crank[f]-crank[f-1]),
                    crank_orientation_deg=float(steps('R08 / crank')[f-1]),
                    piston1_delta_z_mm=float(np.diff(vec('R08 / piston 1')[:,2])[f-1]),
                    rear_wheels_deg=[float(steps(tire.format(s))[f-1]) for s in ('RL','RR')])
               for f in (520,720,841,962)]
d['panel'] = dict(clutch_range=span(panel('Clutch engaged')),
                  crank_range_1_505=span(panel('Crank degrees')[:505]),
                  max_crank_error_721_1083_deg=float(np.max(abs(panel('Crank degrees')[720:]-crank[720:]))))
def clean(value):
    if isinstance(value,dict):
        return {k:clean(v) for k,v in value.items()}
    if isinstance(value,list):
        return [clean(v) for v in value]
    return round(value,7) if isinstance(value,float) else value
(base/'r34-cinematica.json').write_text(json.dumps(clean(d),indent=2,ensure_ascii=False,allow_nan=False)+'\n')
