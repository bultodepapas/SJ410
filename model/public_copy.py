"""Genera una copia pública revisada sin fotos de catálogo ni planos de referencia."""
import bpy, sys, json, hashlib
from pathlib import Path

def digest(p):
    with open(p,'rb') as f:
        return hashlib.file_digest(f,'sha256').hexdigest()

def sanitize():
    bpy.data.use_autopack=False
    for image in list(bpy.data.images):
        bpy.data.images.remove(image,do_unlink=True)
    assert not bpy.data.movieclips and not bpy.data.libraries
    assert not any('base64,' in t.as_string() for t in bpy.data.texts)
    prefs=bpy.context.preferences.filepaths
    prefs.save_version=0
    if hasattr(prefs,'file_preview_type'):prefs.file_preview_type='NONE'
    return {im.name:hashlib.sha256(im.packed_file.data).hexdigest() for im in bpy.data.images if im.packed_file}

def publish(out,target):
    source=Path(bpy.data.filepath)
    info={'input':digest(source),'scene':bpy.context.scene.name,'frame':bpy.context.scene.frame_current,
          'view_layer':bpy.context.view_layer.name,'meshes':len([o for o in bpy.context.scene.objects if o.type=='MESH'])}
    images=sanitize()
    path=out/target
    assert path.resolve()!=source.resolve()
    assert 'FINISHED' in bpy.ops.wm.save_as_mainfile(filepath=str(path),compress=True)
    assert 'FINISHED' in bpy.ops.wm.open_mainfile(filepath=str(path),load_ui=False,use_scripts=False)
    sc=bpy.context.scene
    assert sc.name==info['scene'] and sc.frame_current==info['frame']
    assert bpy.context.view_layer.name==info['view_layer']
    assert len([o for o in sc.objects if o.type=='MESH'])==info['meshes']
    assert {im.name:hashlib.sha256(im.packed_file.data).hexdigest() for im in bpy.data.images if im.packed_file}==images
    info.update(sha256=digest(path),owner_photos=images)
    (out/(path.stem+'.json')).write_text(json.dumps(info,ensure_ascii=False,indent=2)+'\n',encoding='utf8',newline='\n')
    print('Copia comprobada',path.name,path.stat().st_size,len(images),flush=True)

if __name__=='__main__':
    publish(Path(sys.argv[-1]),Path(bpy.data.filepath).name)
