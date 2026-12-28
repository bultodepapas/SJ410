"""Compone trabajos de Blender autónomos para los dos equipos del taller."""
from pathlib import Path
import sys
here=Path(__file__).resolve().parent
read=lambda f:(here/f).read_text(encoding='utf8')
op=sys.argv[1]
pieces=[read('studio.py')]
if op in ('build','preview'):
    if op=='build':
        pieces.insert(0,read('../public_copy.py').split("if __name__==")[0])
    pieces.extend(read(n+'.py') for n in ('geometry','upholstery','hardware'))
if op=='build':
    pieces.extend([read('save.py'),"""
for view in list(src.view_layers):
    if view.name!=layer:src.view_layers.remove(view)
sys.argv[-1]=str(out/'raw')
""",read('../export.py'),"""
vehicle=dict(blender=bpy.app.version_string,scene=src.name,frame=31,
    after_export_frame=src.frame_current,view_layer=bpy.context.view_layer.name,
    sha256=digest(Path(bpy.data.filepath)),raw={p.name:digest(p) for p in sorted(target.iterdir())},
    objects=len(json.loads((target/'systems.json').read_text(encoding='utf8'))))
(out/'vehiculo.json').write_text(json.dumps(vehicle,ensure_ascii=False,indent=2)+'\\n',encoding='utf8',newline='\\n')
"""])
elif op in ('preview','before','render','cabin'):
    if op=='before':pieces.append("views=['pareja','cojin','banca','montaje']")
    if op in ('render','before'):pieces.append('samples=28\nscale=100')
    if op=='cabin':
        pieces.append(Path(sys.argv[3]).read_text())
        pieces.append('src=bpy.context.scene\nviews=[]\nscale=100\nsamples=26')
    pieces.append(read('render.py'))
    if op=='cabin':pieces.append(read('cabin.py'))
else:raise ValueError(op)
Path(sys.argv[2]).write_text('\n'.join(pieces),encoding='utf8')
