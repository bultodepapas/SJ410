bpy.context.window.scene=src
bpy.context.window.view_layer=src.view_layers[layer]
src.name='SJ413Q R42 | Complete vehicle'
src['Revisión']='R42 · Portón inferior y luneta'
bpy.data.texts.new('00 | R42 · Portón').write("""SJ413Q · R42
Vehículo completo en F31. Escena 13 para inspeccionar el portón sin rueda ni luneta.
F80 reposo, F87 pulsador, F103 giro lateral, F122 acceso, F148 reposo.
La luz de los taladros, el espesor y el recorrido del pulsador son estimaciones.
Ver docs/porton para los controles y las diferencias entre variantes.
""")
publish(out,'SJ413Q_1984_R42.blend')
src=bpy.context.scene
bench=bpy.data.scenes[bank]
bpy.context.window.scene=bench
verify()
assert not any(any(s[-2:]) for s in report['motion'])
assert report['contacts']['Plato del repuesto']==['Cartela 0','Cartela 1']
bpy.context.window.scene=src
bpy.context.window.view_layer=src.view_layers[layer]
# Solo para la evaluación temporal del GLB, después de guardar y reabrir las 63 capas.
for view in list(src.view_layers):
    if view.name!=layer:src.view_layers.remove(view)
sys.argv[-1]=str(out/'raw')
