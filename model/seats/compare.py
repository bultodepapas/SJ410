"""Comparación por objeto del F31 exportado y proyección mediante la cámara de R44."""
from pathlib import Path
from collections import defaultdict
import sys,json,hashlib
import numpy as np
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'optics'))
import projection
def collect(folder):
    raw=Path(folder)
    tri=np.memmap(raw/'triangles.bin',mode='r',dtype='<i2').reshape(-1,6)
    hashes=defaultdict(list)
    heads={}
    for g in json.loads((raw/'scene.json').read_text())['groups']:
        for batch in g['batches']:
            i=batch['start']
            for n,total in batch['sources']:
                v=tri[i:i+total]
                i+=total
                hashes[n].append(hashlib.sha256(v.tobytes()).hexdigest())
                if n.startswith('Head restraint'):
                    heads[n]=v[:,[0,2,1]]*[.1,-.1,.1]
    return hashes,heads

old,a=collect(sys.argv[1])
new,b=collect(sys.argv[2])
data=json.loads((Path(sys.argv[2]).parent/'asientos.json').read_text())
assert set(old)-set(data['removed'])==set(new)-set(data['created'])
changed=sorted(k for k in old.keys()&new.keys() if old[k]!=new[k])
assert set(changed)==set(data['removed'])&set(data['created'])
fit=projection.fit()
params=fit['camera_mm']+fit['angles_rad']+[fit['focal_px']]
def projection_of_top(vertices):
    crown=vertices[vertices[:,2]>=np.max(vertices[:,2])-1.5]
    projection.points=[(crown.min(axis=0)+crown.max(axis=0))/2]
    return projection.predict(params)[0]
def tops(heads):
    d={}
    for n,vertices in heads.items():
        projection.points=vertices
        screen=projection.predict(params)
        top=projection_of_top(vertices)
        d[n]=dict(center_top_px=top.round(2).tolist(),width_px=round(float(np.ptp(screen[:,0])),2))
    return d
print(json.dumps(dict(same=len(new)-len(data['created']),changed=changed,
    frame=31,reference='00',resolution=fit['size'],exterior_fit_rms_px=fit['fit_rms_px'],
    R45=tops(a),R46=tops(b)),indent=1,ensure_ascii=False))
