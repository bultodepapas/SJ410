"""Compone un script autónomo de bpy para la máquina de Blender del homelab."""
from pathlib import Path
import sys

base=Path(__file__).parent
target=Path(sys.argv[1])
target.parent.mkdir(parents=True, exist_ok=True)
mode=sys.argv[2] if len(sys.argv)>2 else 'full'
assert mode in ('test','full','verify')
modules=['topology','bevel','mechanics','motion']
if mode=='full':
    modules.append('accessories')
files={name:(base/(name+'.py')).read_text(encoding='utf8') for name in modules}
header=f'modules={files!r}\nmode={mode!r}\n'
target.write_text(header+(base/'takes.py').read_text(encoding='utf8')+'\n'+(base/'scene.py').read_text(encoding='utf8')+'\n'+(base/'checks.py').read_text(encoding='utf8'),encoding='utf8')
if mode=='full' and '--preview' in sys.argv[3:]:
    with target.open('a',encoding='utf8') as stream:
        for script in ('check_motion.py','preview.py'):
            stream.write('\n'+(base/script).read_text(encoding='utf8')+'\n')
