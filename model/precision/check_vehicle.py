"""Ejecutar después de incluir export.py como módulo local mediante build.py."""
import hashlib
import json
from pathlib import Path
import tempfile
import sys
import bpy

src=bpy.context.scene
out=Path(sys.argv[-1])
def digest(p):
    with p.open('rb') as stream:
        return hashlib.file_digest(stream,'sha256').hexdigest()
result={'blender':bpy.app.version_string,'scene':src.name,'frame':src.frame_current,
        'view_layer':bpy.context.view_layer.name,'sha256':digest(Path(bpy.data.filepath))}
assert result['scene']=='SJ413Q R36 | Complete vehicle'
assert result['view_layer'].startswith('57 ') and result['frame']==31
with tempfile.TemporaryDirectory() as tmp:
    folder=Path(tmp)
    export(folder)
    result['raw']={p.name:digest(p) for p in sorted(folder.iterdir())}
    result['objects']=len(json.loads((folder/'systems.json').read_text(encoding='utf8')))
    assert result['objects']==9273
(out/'vehiculo.json').write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n',encoding='utf8',newline='\n')
print(result,flush=True)
