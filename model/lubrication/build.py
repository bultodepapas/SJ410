"""Construye un script autónomo de Blender con la exportación del carro y el banco."""
from pathlib import Path
import sys
here=Path(__file__).resolve().parent
parts=[(here.parent/'public_copy.py').read_text().split("if __name__==")[0]]
for name in ('filter.py','finish.py','../export.py'):
    parts.append((here/name).read_text())
Path(sys.argv[1]).write_text('\n'.join(parts),encoding='utf8')
if '--verify' in sys.argv:
    previous=(here.parent/'precision/check_vehicle.py').read_text().replace('R36','R38').replace('9273','9278')
    parts[-1]=parts[-1].split("if __name__ == '__main__':")[0]+"\nsys.argv[-1]=str(out)\n"+previous
    Path(sys.argv[1]).write_text('\n'.join(parts),encoding='utf8')
