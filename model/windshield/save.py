"""Guardar el carro en F31 con el banco del parabrisas enlazado."""
import hashlib

assert not any(report['after'].values())
assert all(not edges and not small and vol>0 for edges,small,vol in report['topology'].values())
scene.collection.objects.unlink(S[wall])
scene.world=src.world
scene.render.engine='CYCLES'
scene.cycles.samples=12
scene.cycles.use_denoising=True
scene.render.resolution_x=1440
scene.render.resolution_y=900
scene.render.resolution_percentage=100

def equipment(label,loc,energy=0):
    if energy:
        data=bpy.data.lights.new(label,'AREA')
        data.energy=energy
        data.size=1.6
    else:
        data=bpy.data.cameras.new(label)
        data.type='ORTHO'
        data.ortho_scale=1.68
        data.clip_start=.001
    obj=bpy.data.objects.new('R37 / '+label,data)
    scene.collection.objects.link(obj)
    obj.location=loc
    obj.rotation_euler=(Vector((.485,0,.997))-obj.location).to_track_quat('-Z','Y').to_euler()
    return obj

scene.camera=equipment('Barrido',(-1.55,.45,1.68))
equipment('Bielas',(2.5,-.26,1.24))
equipment('Principal',(-.7,-.6,2.5),110)
equipment('Relleno',(-.3,1.4,1.25),60)
equipment('Contraluz',(1.6,.3,1.7),90)
for f,label in [(333,'Reposo'),(369,'Inversión'),(405,'Retorno')]:
    scene.timeline_markers.new(label,frame=f)
bench_name=scene.name
bpy.context.window.scene=src
bpy.context.window.view_layer=src.view_layers[layer]
assert src.frame_current==31
src['Revisión']='R37 · Parabrisas y limpiaparabrisas'
guide=bpy.data.texts.new('00 | R37 · Parabrisas')
guide.write('''SJ413Q 1984 / R37
Carro completo en F31. Las tomas 01 a 07 conservan sus nombres de R36.
08  Limpiaparabrisas. F333 reposo, F369 inversión, F405 retorno.
La cámara Bielas mira desde la cabina. Los elementos se comparten con el carro.
Apoyo, taladros y holguras reconstruidos. Ver docs/parabrisas en el repo.
''')
src.name='SJ413Q R37 | Complete vehicle'
bpy.context.preferences.filepaths.save_version=0
path=out/'SJ413Q_1984_R37.blend'
assert 'FINISHED' in bpy.ops.wm.save_as_mainfile(filepath=str(path),compress=True)
print('Bytes',path.stat().st_size,flush=True)
report['sha256']=hashlib.sha256(path.read_bytes()).hexdigest()
assert 'FINISHED' in bpy.ops.wm.open_mainfile(filepath=str(path),load_ui=False,use_scripts=False)
src=bpy.context.scene
assert src.frame_current==31 and 'R37' in src.name and bpy.context.view_layer.name==layer
report['layer']=layer
scene=bpy.data.scenes[bench_name]
bpy.context.window.scene=scene
scene.frame_set(333)
S=scene.objects
scene.collection.objects.link(src.objects[wall])
bpy.context.view_layer.update()
report['reopened']=collisions()
assert not any(report['reopened'].values())
scene.collection.objects.unlink(S[wall])
(out/'contactos.json').write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf8',newline='\n')
bpy.context.window.scene=src
bpy.context.window.view_layer=src.view_layers[layer]
