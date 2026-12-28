"""Genera un script autónomo para la máquina de Blender. No escribe en R35."""
from pathlib import Path
import sys

base=Path(__file__).parent
repair=base.parent/'repair'
out=Path(sys.argv[1])
out.parent.mkdir(parents=True,exist_ok=True)
def read(path):
    return path.read_text(encoding='utf8')

if '--check-vehicle' in sys.argv[2:]:
    exporter=read(base.parent/'export.py')
    out.write_text(exporter.split("if __name__ == '__main__':")[0]+'\n'+read(base/'check_vehicle.py'),encoding='utf8')
    sys.exit(0)

files=('wheels','hinges','starter')
names={name:read(base/(name+'.py')) for name in files}
script=f'modules={names!r}\n'+read(base/'vehicle.py')
if '--verify' in sys.argv[2:]:
    checks={
        'mecanismos':read(repair/'checks.py').replace('r35.json','mecanismos.json'),
        'movimiento':read(repair/'check_motion.py').replace('R35','R36'),
        'accesorios':read(repair/'check_accessories.py'),
        'camaras':read(repair/'preview.py').replace('R35','R36').replace('Nine tooth','Eight tooth'),
        **{k:read(base/('check_'+k+'.py')) for k in files},
        'benches':read(base/'benches.py'),
        'internos':read(base.parent/'internals.py')}
    script+='\nchecks='+repr(checks)+'\n'+read(base/'verify.py')
out.write_text(script,encoding='utf8')
