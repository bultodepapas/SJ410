"""Solo sobre una copia reabierta. Guardar el banco compacto aparte del vehículo."""
from mathutils import Vector
import hashlib
st=bpy.data.scenes['R46 / 17 · Asientos']
bpy.context.window.scene=st
st.frame_set(31)
for scene in list(bpy.data.scenes):
    if scene!=st:bpy.data.scenes.remove(scene)
keep=set(st.objects)
bpy.data.batch_remove(ids=[ob for ob in bpy.data.objects if ob not in keep])
for c in list(bpy.data.collections):bpy.data.collections.remove(c)
for t in list(bpy.data.texts):
    if not t.name.startswith('00 | R46'):bpy.data.texts.remove(t)
for block in (bpy.data.materials,bpy.data.meshes,bpy.data.curves,bpy.data.actions,bpy.data.node_groups):
    for d in block:
        if d.use_fake_user:d.use_fake_user=False
bpy.data.orphans_purge(do_recursive=True)
assert len(bpy.data.objects)==len(keep)==len(st.objects)
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type!='VIEW_3D':continue
        v=area.spaces.active
        v.camera=st.camera
        v.overlay.show_overlays=False
        v.shading.type='SOLID'
        v.shading.color_type='MATERIAL'
        v.shading.light='STUDIO'
        v.shading.show_cavity=True
        v.region_3d.view_location=Vector((1.478,.025,.59))
        v.region_3d.view_distance=2.54
        v.region_3d.view_rotation=st.camera.rotation_euler.to_quaternion()
        v.region_3d.view_perspective='ORTHO'
bpy.context.preferences.filepaths.save_version=0
bpy.context.preferences.filepaths.file_preview_type='NONE'
path=out/'SJ413Q_1984_Asientos.blend'
assert 'FINISHED' in bpy.ops.wm.save_as_mainfile(filepath=str(path),compress=True)
assert 'FINISHED' in bpy.ops.wm.open_mainfile(filepath=str(path),load_ui=False,use_scripts=False)
src=st=bpy.context.scene
assert len(bpy.data.scenes)==1 and src.frame_current==31
assert not bpy.data.libraries and not any(i.packed_file for i in bpy.data.images)
assert len([o for o in src.objects if 'sj_seat' in o])==164
info=counts()
info['sha256']=hashlib.file_digest(path.open('rb'),'sha256').hexdigest()
info['size']=path.stat().st_size
(out/'estudio.json').write_text(json.dumps(info,ensure_ascii=False,indent=2)+'\n',encoding='utf8',newline='\n')
print(info,flush=True)
