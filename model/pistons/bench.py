"""Banco de despiece. Geometría compartida salvo los segmentos que se abren."""
bench=bpy.data.scenes.new('R45 / 16 · Pistón y biela')
bank=bench.name
bench.unit_settings.system='METRIC'
bench.render.engine='CYCLES'
bench.cycles.samples=24
bench.cycles.use_denoising=True
bench.render.resolution_x=1440
bench.render.resolution_y=1440
bench.render.resolution_percentage=100
bench.render.fps=24
bench.world=bpy.data.worlds.new('R45 · Taller')
bench.world.color=(.14,.175,.235)
bench.frame_start=1
bench.frame_end=241
bpy.context.window.scene=bench
bpy.data.scenes.remove(work)
for frame,title in [(1,'Armado'),(26,'Bulón fuera'),(52,'Biela libre'),
                    (112,'Despiece'),(130,'Montaje'),(241,'Cierre')]:
    bench.timeline_markers.new(title,frame=frame)

def part(label,position,offset=None,start=1,end=28):
    o=bpy.data.objects.new('R45 / '+label,masters[label])
    bench.collection.objects.link(o)
    o.location=Vector(position)*.001
    if offset:
        for f,v in [(start,0),(end,1),(242-end,1),(242-start,0)]:
            o.location=(Vector(position)+Vector(offset)*v)*.001
            o.keyframe_insert(data_path='location',frame=f)
    return o

part('Falda y corona',(0,0,0))
part('Bulón',(0,0,0),(-87,0,0),2,26)
part('Biela',(0,0,-109),(0,0,-53),27,52)
part('Sombrerete',(0,0,-109),(0,0,-53),27,52)
for side in (-1,1):
    part('Perno',(0,side*24.5,-109),(0,0,-53),27,52)
    part('Tuerca',(0,side*24.5,-109),(0,0,-53),27,52)
# Las juntas se abren antes de pasar sobre las tierras. El arco se acorta
# angularmente al aumentar el radio para conservar la longitud media.
for i,(label,gap,startz) in enumerate([('Primer aro',45,25.7),('Segundo aro',225,21.2),
        ('Riel superior',135,17.21),('Expansor',-90,16),('Riel inferior',315,14.79)]):
    t=2+17*i
    o=part(label,(0,0,startz),(0,0,101-i*14.5-startz),t+11,t+34)
    o.data=o.data.copy()
    o.shape_key_add(name='Montado')
    key=o.shape_key_add(name='Apertura ilustrativa')
    # La abertura del expansor está sobre -Y. Los cinco cortes quedan escalonados.
    delta=.0047
    for p in key.data:
        x,y,z=p.co
        a=atan2(y,x)
        theta=(a-radians(gap))%tau-pi
        angle=a-theta*delta/(.0355+delta)
        r=sqrt(x*x+y*y)+delta
        p.co=(r*cos(angle),r*sin(angle),z)
    for f,v in [(t,0),(t+11,1),(231-t,1),(242-t,0)]:
        key.value=v
        key.keyframe_insert(data_path='value',frame=f)
def equipment(name,xyz,power=0,color=(1,1,1)):
    if power:
        data=bpy.data.lights.new(name,'AREA')
        data.energy=power
        data.size=.28
        data.color=color
    else:
        data=bpy.data.cameras.new(name)
        data.type='ORTHO'
        data.ortho_scale=.353
        data.clip_start=.001
    o=bpy.data.objects.new(name,data)
    bench.collection.objects.link(o)
    o.location=xyz
    o.rotation_euler=(Vector((-.014,0,-.043))-o.location).to_track_quat('-Z','Y').to_euler()
    return o
bench.camera=equipment('R45 · Conjunto',(-.68,-.46,.225))
equipment('R45 · Principal',(-.36,-.23,.4),4.1,(1,.92,.84))
equipment('R45 · Rebote',(.17,-.39,.12),2.8,(.78,.89,1))
equipment('R45 · Contorno',(.14,.22,.25),6)
equipment('R45 · Pie',(-.18,.25,-.24),2.5,(.78,.86,1))
bench.frame_set(112)
bpy.context.window.scene=src
bpy.context.window.view_layer=src.view_layers[layer]
src.name='SJ413Q R45 | Complete vehicle'
src['Revisión']='R45 · Pistones y bielas'
bpy.data.texts.new('00 | R45 · Motor').write("""SJ413Q R45 · Grupo móvil G13A
Escena 16. F1 armado, F26 bulón, F52 biela, F112 separado, F241 retorno.
La apertura de los segmentos ilustra el despiece sin calcular deformaciones.
En el vehículo se conserva el mecanismo anterior de 109 mm entre centros.
La altura del eje a la corona es una adaptación a ese mecanismo.
Contraste con recambios y manuales posteriores. Falta medir la unidad.
""")
publish(out,'SJ413Q_1984_R45.blend')
src=bpy.context.scene
bench=bpy.data.scenes[bank]
bpy.context.window.scene=bench
report['bench']={}
for t in (1,14,26,39,52,87,112,130,190,216,241):
    bench.frame_set(t)
    report['bench'][t]=[round(bench.objects['R45 / '+n].location[k]*1000,4)
                        for n,k in [('Bulón',0),('Biela',2),('Primer aro',2),('Riel inferior',2)]]
assert report['bench'][1]==report['bench'][241]
assert report['bench'][112]==[-87.,-162.,101.,43.]
bench.frame_set(112)
(out/'pistones.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n',encoding='utf8',newline='\n')
