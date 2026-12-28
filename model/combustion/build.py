"""Compone el trabajo remoto. La geometría se prepara en mm antes del montaje en metros."""
from pathlib import Path
import sys
here=Path(__file__).resolve().parent
read=lambda n:(here/n).read_text(encoding='utf8')
utils=read('../pistons/geometry.py')
tools=utils[utils.index('tau=2*pi'):utils.index('def piston()')]
parts=[read('../public_copy.py').split('if __name__==')[0],read('scene.py'),tools]
parts.extend(read(n+'.py') for n in ['tools','spark','carb','thermostat','install','bench'])
if '--preview' not in sys.argv:
    parts.extend([read('save.py'),read('../export.py'),"""
vehicle=dict(blender=bpy.app.version_string,scene=src.name,frame=31,
    after_export_frame=src.frame_current,view_layer=bpy.context.view_layer.name,
    sha256=digest(Path(bpy.data.filepath)),raw={p.name:digest(p) for p in sorted(target.iterdir())},
    objects=len(json.loads((target/'systems.json').read_text(encoding='utf8'))))
(out/'vehiculo.json').write_text(json.dumps(vehicle,ensure_ascii=False,indent=2)+'\\n',encoding='utf8',newline='\\n')
"""])
Path(sys.argv[1]).write_text('\n'.join(parts),encoding='utf8')
