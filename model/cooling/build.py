"""Construye un script autónomo de Blender con la exportación del carro y el banco."""
from pathlib import Path
import sys
here=Path(__file__).resolve().parent
parts=[(here.parent/'public_copy.py').read_text().split("if __name__==")[0]]
for name in ('previous.py','geometry.py','radiator.py','hoses.py','check.py','bench.py','finish.py','../export.py'):
    parts.append((here/name).read_text())
Path(sys.argv[1]).write_text('\n'.join(parts),encoding='utf8')
with Path(sys.argv[1]).open('a',encoding='utf8') as f:
    f.write("""
vehicle={'blender':bpy.app.version_string,'scene':src.name,'frame':json.loads((out/'SJ413Q_1984_R40.json').read_text(encoding='utf8'))['frame'],
         'after_export_frame':src.frame_current,
         'view_layer':bpy.context.view_layer.name,'sha256':digest(Path(bpy.data.filepath)),
         'raw':{p.name:digest(p) for p in sorted(target.iterdir())},
         'objects':len(json.loads((target/'systems.json').read_text(encoding='utf8')))}
(out/'vehiculo.json').write_text(json.dumps(vehicle,ensure_ascii=False,indent=2)+'\\n',encoding='utf8',newline='\\n')
""")
