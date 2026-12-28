assert not any(report['self'].values())
assert not any(report['flange'].values())
assert not any(report['check'].values())
assert not any(report['nearby'][k] for k in fan)
bpy.context.window.scene=src
bpy.context.window.view_layer=src.view_layers[layer]
src.name='SJ413Q R40 | Complete vehicle'
src['Revisión']='R40 · Refrigeración'
bpy.data.texts.new('00 | R40 · Refrigeración').write("""SJ413Q · R40
El vehículo abre armado en F31. La escena 11 es un banco de refrigeración desmontado.
F1 a F121 representan dos vueltas lentas del ventilador. El carro mantiene la transmisión R08.
Núcleo JR7003A de referencia de 375 × 350 × 32 mm. Bocas de 28 mm.
Posiciones, perfiles, aletas, apoyos y conexiones aproximados. Ver docs/refrigeracion.
""")
publish(out,'SJ413Q_1984_R40.blend')
src=bpy.context.scene
bench=bpy.data.scenes[bank]
bpy.context.window.scene=bench
verify()
assert report['clearance_mm']>0 and not any(s[-1] for s in report['samples'])

for o in bench.objects:o.select_set(o.type in ('MESH','EMPTY'))

assert 'FINISHED' in bpy.ops.export_scene.gltf(
    filepath=str(out/'cooling.glb'),export_format='GLB',use_active_scene=True,use_selection=True,
    export_apply=True,export_texcoords=False,export_extras=True,export_animation_mode='SCENE',
    export_anim_scene_split_object=False,export_anim_slide_to_zero=True,export_frame_range=True,
    export_force_sampling=True,export_optimize_animation_size=True,export_cameras=False,export_lights=False)
bpy.context.window.scene=src
bpy.context.window.view_layer=src.view_layers[layer]
# Solo para la evaluación temporal del GLB, después de guardar y reabrir las 63 capas.
for view in list(src.view_layers):
    if view.name!=layer:src.view_layers.remove(view)
sys.argv[-1]=str(out/'raw')
