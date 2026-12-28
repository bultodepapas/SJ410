"""Comprobar la evidencia archivada para af94743. No es una prueba del modelo corregido."""
import csv
import hashlib
import json
import math
from pathlib import Path
import numpy as np

root = Path(__file__).resolve().parents[1]
data = root/'docs/auditoria/datos'

def record(name):
    return json.loads((data/(name+'.json')).read_text(encoding='utf8'))

def rows(name):
    with (data/(name+'.csv')).open(encoding='utf8',newline='') as stream:
        return list(csv.DictReader(stream))

def verify_hash(path, expected):
    with (root/path).open('rb') as source:
        sha = hashlib.sha256()
        for buf in iter(lambda: source.read(1024*1024), b''):
            sha.update(buf)
    assert sha.hexdigest() == expected, path

if not __debug__:
    raise RuntimeError('Ejecutar sin -O para usar las comprobaciones')
for line in (root/'references/SHA256SUMS').read_text().splitlines():
    sha,path = line.split('  ',1)
    verify_hash(path,sha)
fidelity = record('fidelidad')
for path in ('web/public/model/sj413q.glb','model/export.py','references/R34/SJ413Q_R34.blend'):
    verify_hash(path,fidelity['sha256'][Path(path).name])
verify_hash('model/SJ413Q_1984_Despiece.blend',record('despiece')['sha256'])
web = record('herrajes-web')
verify_hash('web/public/model/parts.glb',web['sha256'])
assert sum(fidelity['por_estado'].values()) == fidelity['objetos_geometricos'] == 10568
assert fidelity['por_estado']['visibles'] == 9231
print('Fuentes, inventario y derivados de la revisión auditada verificados')

scene = record('r34-escena')
topology = record('r34-topologia')
assert sum(topology['mesh_objects'].values()) == scene['objects']['MESH'] == 10260
assert sum(f.get('edge_zero',0) for f in topology['findings'].values()) == 138
assert sum(f.get('tiny',0) for f in topology['findings'].values()) == 4
exterior = record('r34-cruces')
assert len({f for frames in exterior['samples'].values() for f in frames}) == 154
for key,(a,b) in exterior['groups'].items():
    assert len(a)*len(b)*len(exterior['samples'][key]) == exterior['pairs'][key]
assert sum(exterior['pairs'].values()) == 91606 and not exterior['crossings']
mechanical = record('r34-mecanismos')
assert sum(map(len,mechanical['results'].values())) == 1113
for cut in record('r34-cortes')['cuts']:
    key = ' / '.join(p['name'] for p in cut['parts'])
    point = next(v for v in mechanical['inside'][key] if v['frame']==cut['frame'])
    assert point['xyz_mm']==cut['point_mm']
    for part,margin in zip(cut['parts'],point['surfaces_mm']):
        assert part['edge_errors']==0 and abs(part['winding']-1)<1e-6
        assert abs(part['margin_mm']-margin)<0.0001 and margin>0.1
print('Topología, exterior y cuatro testigos del tren motriz verificados')

k = record('r34-cinematica')
assert k['frames']==1083 and k['world_objects']==212
turn = k['turn_775_785']
for w in turn['wheels'].values():
    assert w['axis_error_max'] < 1e-6 and w['center_error_max_mm']<0.00005
assert max(turn['rolling_ratio_per_front_axis'])<1<turn['rear_left_right']
assert len(k['grid']['reset_from_frames'])==20
sub = record('r34-transiciones')
with np.load(data/'curves.npz',allow_pickle=False) as curves:
    assert len(curves.files)==k['channels']==564
    for start in (841,962):
        for name,values in sub.items():
            sample = values[str(start)][1]
            if 'piston' in name:
                assert abs(1000*(sample-curves[name][810])-61.6)<0.001
            else:
                assert abs(math.degrees(sample-curves[name][810]))<0.001
print('Velocidades de las ruedas y transiciones entre tomas verificadas')

assert len(rows('despiece-camara'))==360
separated = [r for r in rows('despiece-cruces') if int(r['fotograma'])==228 and int(r['cruces'])]
assert len(separated)==4 and sum(int(r['cruces']) for r in separated)==5851
assert sum(1 for r in record('despiece-testigos') if r['fotograma']==228 and r.get('interior_mm'))==2
assert web['mesh_frames_checked']==9042 and not web['mismatch'] and web['max_error_origin_mm']<0.0004
assert len([p for p in web['witnesses'] if p['frame']!=1])==7
assert all(abs(n-1)<1e-5 for p in web['witnesses'] for n in p['winding'])
print('Ciclo del despiece y comparación de herrajes con Three.js verificados')
