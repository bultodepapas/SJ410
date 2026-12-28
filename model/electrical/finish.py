bench.world=src.world
bench.render.engine='CYCLES'
bench.cycles.samples=16
bench.cycles.use_denoising=True
bench.render.resolution_x=1500
bench.render.resolution_y=900
bench.render.resolution_percentage=100
def equipment(n,loc,power=0):
    if power:
        data=bpy.data.lights.new(n,'AREA')
        data.energy=power
        data.size=.84
    else:
        data=bpy.data.cameras.new(n)
        data.type='ORTHO'
        data.ortho_scale=4.3
        data.clip_start=.001
    o=bpy.data.objects.new('R43 / 14 / '+n,data)
    bench.collection.objects.link(o)
    o.location=loc
    o.rotation_euler=(Vector((1,0,.61))-o.location).to_track_quat('-Z','Y').to_euler()
    return o
bench.camera=equipment('Vista',(-.58,-3.3,3.78))
equipment('Principal',(-.35,-1.1,2.1),95)
equipment('Contorno',(.58,1.36,1.42),60)
equipment('Interior',(2.45,.01,2.4),88)
for k in sorted({a for r in routes for a in r['path']}):
    if k not in fusePos and k not in ('+','-','1','15','M','C','WY','FL','ALT','CL','B','S'):
        box('Punto / '+k,brass,at(k),(18,18,18),None,3)
for k,(name,g) in members.items():
    obj=bench.objects[name]
    if obj.type=='MESH':
        geo=inspect(obj)
        assert not geo['bad'] and geo['volume_mm3']>0,(k,geo)
        report['physical'][k].update(geo)
bench.frame_set(31)
bpy.context.window.scene=src
bpy.context.window.view_layer=src.view_layers[layer]
src.name='SJ413Q R43 | Complete vehicle'
src['Revisión']='R43 · Red eléctrica'
bpy.data.texts.new('00 | R43 · Electricidad').write("""SJ413Q · R43
Vehículo completo en F31. Escena 14 para seguir conexiones eléctricas.
Red / = líneas de esquema, sin valor de longitud de corte. Puntos de latón simbólicos.
Rojo alimentación, naranja contacto, azul mando, verde retorno, amarillo alta tensión.
Usar el visor para aislar recorridos, posiciones de llave y fallos.
Base Samurai 1986–87, instalación del Q de 1984 por verificar. Ver docs/electricidad.
""")
assert set(edges)=={a+'>'+b for r in routes for a,b in zip(r['path'],r['path'][1:])}
publish(out,'SJ413Q_1984_R43.blend')
src=bpy.context.scene
bench=bpy.data.scenes[bank]
bpy.context.window.scene=bench
bench.frame_set(31)
for k,(name,g) in members.items():
    assert name in src.objects and name in bench.objects
for k,e in edges.items():
    if e['kind']!='internal':
        n='R43 / Red / '+k
        assert n in bench.objects and n not in src.objects,n
        curve=bench.objects[n].data.splines[0].points
        for v,p in zip([curve[0],curve[-1]],k.split('>')):
            assert (v.co.to_3d()*1000-Vector(at(p))).length<.002
report['tests']=dict(nodes=len(nodes),segments=len(edges),routes=len(routes),installed=len(members),
                     frame=bench.frame_current,bench=bank,shared_schematic_curves=0,max_endpoint_error_limit_mm=.002)
report['routes']={r['id']:r['path'] for r in routes}
report['connections']={k:e['kind'] for k,e in edges.items()}
for name,data in [('electricidad',report),('red',dict(nodes=nodes,edges=edges,routes=routes,fuses=fuses))]:
    (out/(name+'.json')).write_text(json.dumps(data,ensure_ascii=False,indent=2 if name!='red' else None)+'\n',encoding='utf8',newline='\n')
print('Verificación',report['tests'],flush=True)
bpy.context.window.scene=src
bpy.context.window.view_layer=src.view_layers[layer]
# Solo se retiran las capas adicionales de esta sesión de exportación.
for view in list(src.view_layers):
    if view.name!=layer:src.view_layers.remove(view)
sys.argv[-1]=str(out/'raw')
