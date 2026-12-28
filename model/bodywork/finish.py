assert not any(report['hits'].values())
assert all(not v['bad'] and v['volume_mm3']>0 for v in report['geometry'].values())
for name,r in report['drilled'].items():
    assert not r['after']['bad'] and r['before']['euler']-r['after']['euler']==(14 if name.startswith(lip) else 4)
bpy.context.window.scene=src
bpy.context.window.view_layer=src.view_layers[layer]
src.name='SJ413Q R41 | Complete vehicle'
src['Revisión']='R41 · Guardabarros'
bpy.data.texts.new('00 | R41 · Guardabarros').write("""SJ413Q · R41
Vehículo completo en F31. Escena 12 para inspeccionar la aleta delantera izquierda.
F1 armado, F39 tornillos fuera, F81 tulipa separada, F161 rearmado.
Cotas de montaje inferidas, sin rosca ni deformación de la goma. Ver docs/carroceria.
""")
publish(out,'SJ413Q_1984_R41.blend')
src=bpy.context.scene
bench=bpy.data.scenes[bank]
bpy.context.window.scene=bench
verify()
assert not any(s[-1] for s in report['samples'])
for o in bench.objects:o.select_set(o.type in ('MESH','EMPTY'))

assert 'FINISHED' in bpy.ops.export_scene.gltf(
    filepath=str(out/'fender.glb'),export_format='GLB',use_active_scene=True,use_selection=True,
    export_apply=True,export_texcoords=False,export_extras=True,export_animation_mode='SCENE',
    export_anim_scene_split_object=False,export_anim_slide_to_zero=True,export_frame_range=True,
    export_force_sampling=True,export_optimize_animation_size=True,export_cameras=False,export_lights=False)
bpy.context.window.scene=src
bpy.context.window.view_layer=src.view_layers[layer]
# Solo para la evaluación temporal del GLB, después de guardar y reabrir las 63 capas.
for view in list(src.view_layers):
    if view.name!=layer:src.view_layers.remove(view)
sys.argv[-1]=str(out/'raw')
