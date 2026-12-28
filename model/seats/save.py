"""Guarda la revisión y vuelve a comprobar las piezas y las escenas en Blender 5.3."""
assert bpy.app.version[:2]==(5,3)
assert source_name=='SJ413Q R45 | Complete vehicle'
assert len(removed)==92
bank='R46 / 17 · Asientos'
st=studio(src,bank)
st['Lectura']='F31 · Cámara montaje. I conductor, D acompañante, Rear bench banca.'
st['Unidades']='Perfiles en mm en las propiedades de cada malla. Suelo y luces solo para inspección.'
src.name='SJ413Q R46 | Complete vehicle'
src['Revisión']='R46 · Asientos'
bpy.data.texts.new('00 | R46 · Asientos').write("""SJ413Q 1984 · R46
Escena 17 para inspección del conjunto. La cámara montaje muestra dos sillas y una banca de dos puestos. Los objetos se comparten con el vehículo en F31.
La vista interior requiere ocultar la tapa, el faldón, el resalte y el tornillo del reclinador.
Las curvas rojas siguen las costuras del cojín según las tomas 01, 03 y 04.
Hombros, cabezales, patines, herrajes y banca son reconstrucciones de comparación.
Los rieles conservan los puntos del modelo. No se dispone de cotas de la unidad.
Consulta docs/asientos y el índice privado de referencias. No hay fotos empaquetadas.
""")
bpy.context.window.scene=src
bpy.context.window.view_layer=src.view_layers[layer]
name='SJ413Q_1984_R46.blend'
publish(out,name)
src=bpy.context.scene
st=bpy.data.scenes[bank]
assert not any(i.packed_file for i in bpy.data.images)
assert all(not o.hide_render and o.name in st.objects and st.objects[o.name]==o
           for o in (src.objects[n] for n in created))
assert all(src.objects[n].users_collection[0].name.startswith('22') for n in created)
assert 'R45 / 16 · Pistón y biela' in bpy.data.scenes
assert st.camera and st.frame_current==31
report=dict(input_scene=source_name,scene=src.name,bank=bank,frame=31,
            removed=sorted(removed),created=sorted(created),
            physical={n:{'object':n,'set':src.objects[n]['sj_seat']} for n in sorted(created)},
            cameras=sorted(o.name for o in st.objects if o.type=='CAMERA'))
(out/'asientos.json').write_text(json.dumps(report,ensure_ascii=False,indent=1)+'\n',encoding='utf8',newline='\n')
print('Asientos',len(created),'objetos en',bank,flush=True)
