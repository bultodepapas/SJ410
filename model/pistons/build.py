"""Compone el generador de R45 y la exportación de comprobación para Windows."""
from pathlib import Path
import sys

here=Path(__file__).resolve().parent
parts=[(here.parent/'public_copy.py').read_text().split('if __name__==')[0]]
for name in ['geometry','install','bench','check']:
    parts.append((here/(name+'.py')).read_text())
parts.append("""
control=audit(src)
bpy.context.window.scene=src
bpy.context.window.view_layer=src.view_layers[layer]
bpy.data.scenes.remove(control)
for view in list(src.view_layers):
    if view.name!=layer:src.view_layers.remove(view)
sys.argv[-1]=str(out/'raw')
""")
parts.append((here.parent/'export.py').read_text())
parts.append("""
vehicle=dict(blender=bpy.app.version_string,scene=src.name,frame=31,
    after_export_frame=src.frame_current,view_layer=bpy.context.view_layer.name,
    sha256=digest(Path(bpy.data.filepath)),raw={p.name:digest(p) for p in sorted(target.iterdir())},
    objects=len(json.loads((target/'systems.json').read_text(encoding='utf8'))))
(out/'vehiculo.json').write_text(json.dumps(vehicle,ensure_ascii=False,indent=2)+'\\n',encoding='utf8',newline='\\n')
""")
Path(sys.argv[1]).write_text('\n'.join(parts),encoding='utf8')
