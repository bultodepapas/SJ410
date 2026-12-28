"""Selecciona por caja del exportado de la base. Evaluar luego los triángulos en Blender."""
from pathlib import Path
import numpy as np
import json,sys
raw=Path(sys.argv[1])
v=np.memmap(raw/'triangles.bin',mode='r',dtype='<i2').reshape(-1,6)
near=[]
context=[]
for group in json.loads((raw/'scene.json').read_text())['groups']:
    for batch in group['batches']:
        i=batch['start']
        for name,n in batch['sources']:
            points=v[i:i+n][:,[0,2,1]]*[.1,-.1,.1]
            i+=n
            if not n:continue
            lo,hi=points.min(axis=0),points.max(axis=0)
            if (lo<[2320,645,1080]).all() and (hi>[780,-645,250]).all():
                near.append(name)
            if (lo<[2500,710,1180]).all() and (hi>[445,-710,235]).all():
                if group['id'] in ('cabin','body','right','steer','brakes'):
                    context.append(name)
print('neighbors='+repr(sorted(set(near))))
print('context_names='+repr(sorted(set(context))))
