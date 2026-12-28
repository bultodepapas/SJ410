assert not preview and bpy.app.version[:2]==(5,3)
bpy.context.window.scene=src
bpy.context.window.view_layer=src.view_layers[layer]
src.name='SJ413Q R47 | Complete vehicle'
src['Revisión']='R47 · Bujías, carburador y termostato'
bpy.data.texts.new('00 | R47 · Mezcla y refrigeración').write("""SJ413Q R47 · G13A de comparación
Escena 18, banco a escala 1:1. F1 frío, F69 estrangulador abierto, F105 paso al radiador,
F135 primario, F168 ambos cuerpos y F241 regreso. El vehículo conserva la postura fría.
Las fases son ilustrativas. No se simulan combustión, vacíos ni circulación de líquidos.
Falta identificar el carburador y la variante térmica de esta unidad. Ver docs/combustion.
""")
publish(out,'SJ413Q_1984_R47.blend')
src=bpy.context.scene
bench=bpy.data.scenes[bank]
assert 'R46 / 17 · Asientos' in bpy.data.scenes
assert all(n in src.objects for n in report['physical'])
bpy.context.window.scene=bench
report['bench']={}
for f,*expected in keys:
    bench.frame_set(f)
    angle=[round(bench.objects['Banco / '+n].rotation_euler.x*180/pi,3)
        for n in ['Estrangulador','Mariposa primaria','Mariposa secundaria']]
    travel=round(9-bench.objects['Banco / Plato de cierre'].location.z*1000,3)
    assert angle+[travel]==expected,(f,angle,travel)
    report['bench'][f]=expected
assert report['bench'][1]==report['bench'][241]
(out/'combustion.json').write_text(json.dumps(report,ensure_ascii=False,indent=1)+'\n',encoding='utf8',newline='\n')
bench.frame_set(1)
for o in bench.objects:o.select_set(o.type=='MESH')
assert 'FINISHED' in bpy.ops.export_scene.gltf(
    filepath=str(out/'combustion.glb'),export_format='GLB',use_active_scene=True,use_selection=True,
    export_apply=False,export_texcoords=False,export_extras=True,
    export_animation_mode='SCENE',export_anim_scene_split_object=False,
    export_anim_slide_to_zero=True,export_frame_range=True,export_force_sampling=True,
    export_optimize_animation_size=True,export_cameras=False,export_lights=False)
bpy.context.window.scene=src
bpy.context.window.view_layer=src.view_layers[layer]
for view in list(src.view_layers):
    if view.name!=layer:src.view_layers.remove(view)
sys.argv[-1]=str(out/'raw')
