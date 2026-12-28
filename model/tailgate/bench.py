"""Escena de inspección con las piezas y los pivotes del vehículo."""
buttonNames=['Pulsador lateral','Lengüeta del pulsador']
bench.frame_set(31)
mount=S[gate].matrix_world.inverted()@Matrix.Translation(center*.001)
for n,(k,g) in members.items():
    o=bench.objects[k]
    report['geometry'][n]=inspect(o)
    for c in collections[g]:c.objects.link(o)
    o.parent=S[gate]
    o.matrix_basis=mount
    if n in buttonNames:
        for f,travel in [(80,0),(87,6),(93,6),(99,0)]:
            o.location.y=mount.translation.y-travel*.001
            o.keyframe_insert(data_path='location',index=1,frame=f)

for frame,n in ((80,'Cerrado'),(87,'Pulsador'),(103,'Giro lateral'),(122,'Acceso libre'),(148,'Cerrado')):
    bench.timeline_markers.new(n,frame=frame)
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
        data.ortho_scale=1.48
        data.clip_start=.001
    o=bpy.data.objects.new('R42 / 13 / '+n,data)
    bench.collection.objects.link(o)
    o.location=loc
    o.rotation_euler=(center*.001-o.location).to_track_quat('-Z','Y').to_euler()
    return o
bench.camera=equipment('Vista',(4.2,-.84,1.03))
equipment('Principal',(3.21,-.75,1.42),34)
equipment('Contorno',(2.92,.98,.82),24)
equipment('Interior',(1.65,.18,.99),50)
bench.frame_set(80)
assert all(not r['bad'] and r['volume_mm3']>0 for r in report['geometry'].values())
# La escena auxiliar se deja sin la rueda para mostrar el soporte.
def unlink_checks():
    for n in checks:bench.collection.objects.unlink(bench.objects[n])
def verify():
    def ob(n):return bench.objects[members[n][0]]
    for n in checks:link(src.objects[n])
    gateObj=bench.objects[gate]
    window=bench.objects[glass]
    bench.frame_set(80)
    assert all(ob(n)==src.objects[k] and ob(n).parent==gateObj for n,(k,g) in members.items())
    def position(o):return [round(x*1000,4) for x in o.matrix_world.translation]
    report['gatePivot']=position(gateObj)
    report['glassPivot']=position(window)
    origin=ob(buttonNames[0]).location.y
    fixed={n:bvh(ob(n)) for n in members if n not in buttonNames}
    for n in checks+hinges:fixed[n]=bvh(bench.objects[n])
    for n in ['Piel estampada','Contrachapa','Panel interior','Plato del repuesto','Cartela 0','Cartela 1','Base del soporte']:
        report['contacts'][n]=[k for k,t in fixed.items() if n!=k and t.overlap(fixed[n])]
    print('Contactos',report['contacts'],flush=True)
    # La luneta sigue su propio eje después de la apertura lateral del portón.
    for f in range(80,149):
        bench.frame_set(f)
        presses=0
        for n in buttonNames:
            t=bvh(ob(n))
            for other in ('Piel estampada','Asa vertical','Pie del asa 0','Pie del asa 1'):
                presses+=int(bool(t.overlap(bvh(ob(other)))))
        upper=[bvh(bench.objects[n]) for n in checks[:2]]
        lower=[bvh(ob(n)) for n in ('Piel estampada','Base del soporte','Cartela 0','Cartela 1','Plato del repuesto')]
        lower.append(bvh(bench.objects[checks[2]]))
        hits=sum(bool(t.overlap(u)) for t in upper for u in lower)
        report['motion'].append([f,round(1000*(origin-ob(buttonNames[0]).location.y),4),
                                 round(gateObj.rotation_euler.z,8),round(window.rotation_euler.y,8),presses,hits])
    print('Muestras',report['motion'][::10],flush=True)
    print('Cruces en movimiento',[r for r in report['motion'] if any(r[-2:])][:4],flush=True)
    bench.frame_set(80)
    unlink_checks()
    (out/'porton.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n',encoding='utf8',newline='\n')
unlink_checks()
