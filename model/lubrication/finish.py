"""El banco comparte mallas con el carro, sin arrastrar la animación hacia la escena de conducción."""
assert all(not v['bad'] and v['volume_mm3']>0 for v in report['geometry'].values())
assert not any(report['dipstick'].values())
for o in list(O):bench.collection.objects.unlink(o)
def add(label,data):
    ob=bpy.data.objects.new('R38 / 09 / '+label,data)
    bench.collection.objects.link(ob)
    return ob
ctrl=add('Giro y avance',None)
ctrl.empty_display_size=.006
for n in names:
    ob=add(n,S[n].data)
    if n not in [mount,nipple]:ob.parent=ctrl
for f,turns,extra in [(1,0,0),(109,9,0),(133,9,58),(157,9,0),(265,0,0)]:
    ctrl.location.z=(turns*pitch+extra)*.001
    ctrl.rotation_euler.z=tau*turns
    ctrl.keyframe_insert('location',index=2,frame=f)
    ctrl.keyframe_insert('rotation_euler',index=2,frame=f)
for l in ctrl.animation_data.action.layers:
    for strip in l.strips:
        for bag in strip.channelbags:
            for curve in bag.fcurves:
                for key in curve.keyframe_points:key.interpolation='LINEAR'
for f,label in [(1,'Asiento'),(109,'Libre'),(133,'Separado'),(157,'Entrada'),(265,'Asiento')]:
    bench.timeline_markers.new(label,frame=f)

bench.world=src.world
bench.render.engine='CYCLES'
bench.cycles.samples=8
bench.cycles.use_denoising=True
bench.render.resolution_x=1160
bench.render.resolution_y=760
bench.render.resolution_percentage=100
def equipment(label,loc,energy=0):
    if energy:
        data=bpy.data.lights.new(label,'AREA')
        data.energy=energy
        data.size=.135
    else:
        data=bpy.data.cameras.new(label)
        data.type='ORTHO'
        data.ortho_scale=.24
        data.clip_start=.001
    o=add(label,data)
    o.location=loc
    o.rotation_euler=(Vector((0,0,.062))-o.location).to_track_quat('-Z','Y').to_euler()
    return o
bench.camera=equipment('Vista lateral',(.22,-.34,-.105))
bench.camera.rotation_euler.rotate_axis("Z",pi/2)
equipment('Frontal',(.13,-.11,-.055),1.85)
equipment('Relleno',(-.12,-.08,.13),.9)
equipment('Borde',(.05,.11,.13),2.1)
bench.frame_set(1)
bank=bench.name
bpy.context.window.scene=src
bpy.context.window.view_layer=src.view_layers[layer]
src.name='SJ413Q R38 | Complete vehicle'
src['Revisión']='R38 · Filtro de aceite'
bpy.data.texts.new('00 | R38 · Filtro de aceite').write("""SJ413Q · R38
El carro abre armado en F31. La escena 09 comparte siete mallas con el motor.
F1 asentado, F109 libre, F133 separado y F265 de regreso.
El W 610/1 es una referencia compatible. Falta identificar la pieza instalada.
Paso 25,4/16 mm. La longitud roscada, el vuelo del racor y el número de vueltas son estimaciones.
""")
publish(out,'SJ413Q_1984_R38.blend')
src=bpy.context.scene
bench=bpy.data.scenes[bank]
bpy.context.window.scene=bench
bench.frame_set(1)
def obj(n):return bench.objects['R38 / 09 / '+n]
assert all(obj(n).data==src.objects[n].data for n in names)
ctrl=obj('Giro y avance')
fixed=bvh(obj(nipple))
samples=[]
for step in range(529):
    bench.frame_set(1+step//2,subframe=step%2/2)
    travel=ctrl.location.z*1000
    # Tras salir del racor se separan también las cajas de ambas piezas.
    hits=len(fixed.overlap(bvh(obj(insert)))) if travel<=9 else 0
    samples.append([round(ctrl.rotation_euler.z/tau,6),round(travel,6),hits])
report['samples']=samples
print('Rosca',sum(row[2] for row in samples),samples[216],samples[264],samples[-1],flush=True)
(out/'filter.json').write_text(json.dumps(report,ensure_ascii=False,separators=(',',':')),encoding='utf8')
bench.frame_set(133)
bench.render.filepath=str(out/'filtro.png')
bpy.ops.render.render(write_still=True,scene=bank)
bench.frame_set(1)
for o in bench.objects:
    o.select_set(o.type in ('MESH','EMPTY'))
for n in names:
    o=obj(n)
    o['system'],o['label']=('holder','Soporte y racor') if n in (mount,nipple) else (
        ('can','Carcasa y cierre') if n in (body,rim) else ('base','Placa y junta'))
    o['part']={mount:'Soporte',body:'Carcasa',rim:'Reborde engatillado'}.get(n,n.split(' / ')[-1])
assert 'FINISHED' in bpy.ops.export_scene.gltf(
    filepath=str(out/'oil.glb'),export_format='GLB',use_active_scene=True,use_selection=True,
    export_apply=True,export_texcoords=False,export_extras=True,export_animation_mode='SCENE',
    export_anim_scene_split_object=False,export_anim_slide_to_zero=True,export_frame_range=True,
    export_force_sampling=True,export_optimize_animation_size=True,export_cameras=False,export_lights=False)
bpy.context.window.scene=src
bpy.context.window.view_layer=src.view_layers[layer]
sys.argv[-1]=str(out/'raw')
