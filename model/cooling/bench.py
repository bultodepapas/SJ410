"""Banco desacoplado. La animación del coche conserva el padre original R08 / pump."""
labels={'core':'Tubos y aletas','tanks':'Depósitos y tapón','mounts':'Anclajes',
        'shroud':'Deflector','fan':'Ventilador','hoses':'Mangueras','recovery':'Reserva y rebose'}
recovery=['Recovery reservoir','Reservoir base','Reservoir bracket','Reservoir bracket.001',
          'Retaining band','Bottle neck','Reservoir cap']
other=recovery+['Radiator support','Radiator support.001']+fan
prefix='R40 / 11 / '
# Congelar las piezas heredadas en la pose ensamblada, incluidos biseles y transformaciones heredadas.
graph=bpy.context.evaluated_depsgraph_get()
snapshots={}
for n in other:
    e=S[n].evaluated_get(graph)
    data=bpy.data.meshes.new_from_object(e,depsgraph=graph)
    data.transform(Matrix.Translation(-center*.001)@e.matrix_world)
    snapshots[n]=data
for o in list(bench.objects):bench.collection.objects.unlink(o)

def add(name,data,group=None):
    ob=bpy.data.objects.new(prefix+name,data)
    bench.collection.objects.link(ob)
    if group:
        ob['part']=name
        ob['system']=group
        ob['label']=labels[group]
    return ob

pivot=Vector((.133,.08,-.023))
ctrl=add('Giro del ventilador',None)
ctrl.location=pivot
ctrl.empty_display_size=.025
for name,(n,g) in members.items():add(name,S[n].data,g)
for n,data in snapshots.items():
    if n in fan:
        data.transform(Matrix.Translation(-pivot))
        o=add(n,data,'fan')
        o.parent=ctrl
    else:add(n,data,'recovery' if n in recovery else 'mounts')
for f in [1,61,121]:
    ctrl.rotation_euler.x=tau*(f-1)/60
    ctrl.keyframe_insert('rotation_euler',index=0,frame=f)
    bench.timeline_markers.new('Vuelta '+str((f-1)//60),frame=f)
for l in ctrl.animation_data.action.layers:
    for strip in l.strips:
        for bag in strip.channelbags:
            for curve in bag.fcurves:
                for key in curve.keyframe_points:key.interpolation='LINEAR'
bench.world=src.world
bench.render.engine='CYCLES'
bench.cycles.samples=12
bench.cycles.use_denoising=True
bench.render.resolution_x=1200
bench.render.resolution_y=960
bench.render.resolution_percentage=100
def equipment(label,loc,energy=0):
    if energy:
        data=bpy.data.lights.new(label,'AREA')
        data.energy=energy
        data.size=.57
    else:
        data=bpy.data.cameras.new(label)
        data.type='ORTHO'
        data.ortho_scale=.93
        data.clip_start=.001
    o=add(label,data)
    o.location=loc
    o.rotation_euler=(Vector((.085,-.03,.018))-o.location).to_track_quat('-Z','Y').to_euler()
    return o
bench.camera=equipment('Vista',(1.02,-.55,.41))
equipment('Principal',(.52,-.42,.61),22)
equipment('Relleno',(.35,.47,.17),11)
equipment('Contorno',(-.48,.22,.49),32)
bench.frame_set(1)
bank=bench.name
def obj(n):return bench.objects[prefix+n]
def verify():
    assert all(obj(n).data==src.objects[orig].data for n,(orig,g) in members.items())
    assert all(src.objects[n].parent.name=='R08 / pump' for n in fan)
    bench.frame_set(1)
    blades=[obj(n) for n in fan if n.startswith('Fan blade')]
    obstacles=[bvh(obj(n)) for n in ('Deflector','Manguito superior','Manguito inferior')]
    def radial(p):return 1000*(p.y*p.y+p.z*p.z)**.5
    tip=max(radial(v.co) for blade in blades for v in blade.data.vertices)
    # Distancia al lado del polígono de 96 lados, más conservadora que el radio inscrito en los vértices.
    report['fan_radius_mm']=round(tip,4)
    report['clearance_mm']=round(167*cos(pi/96)-tip,4)
    report['samples']=[]
    for f in range(1,122):
        bench.frame_set(f)
        hits=sum(len(obs.overlap(t)) for blade in blades for t in [bvh(blade)] for obs in obstacles)
        report['samples'].append([f,round(obj('Giro del ventilador').rotation_euler.x*360/tau,4),hits])
    bench.frame_set(1)
    print('Ventilador',report['fan_radius_mm'],report['clearance_mm'],sum(x[2] for x in report['samples']),flush=True)
    (out/'cooling.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n',encoding='utf8',newline='\n')
