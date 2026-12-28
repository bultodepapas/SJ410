def prism(name,mat,group,profile,width,transform):
    n=len(profile)
    v=[transform(x,y,z) for y in (-width/2,width/2) for x,z in profile]
    f=[(i-1 if i else n-1,i,i+n,(i-1)%n+n) for i in range(n)]
    return mesh(name,mat,group,v,f+[tuple(range(n)),tuple(range(n,n*2))])
prism('Bandeja',paint,'case',[(103,503),(271,503),(271,509),(103,509)],82,lambda x,y,z:(x,396+y,z))
for a in (135,248):
    prism('Apoyo '+str(a),rubber,'case',rect(a-11,a+11,499.5,503),58,lambda x,y,z:(x,390+y,z))
pivots={}
for i,deg in enumerate((28,126,230,326),1):
    angle=radians(deg)
    R=Matrix.Rotation(angle,3,'Z')
    def local(x,y,z):return Vector((X,Y,0))+R@Vector((x,y,z))
    key='clip'+str(i)
    pivots[key]=((local(115,0,598)-center)*.001,angle)
    prism('Anclaje '+str(i),paint,'case',[(104.9,592),(113,592),(115,595),(115,601),(111,604),(104.9,604)],12,local)
    pin=turn('Eje '+str(i),steel,'case',[(0,-11),(2.7,-11),(2.7,11),(0,11)],24,(X,Y,598),'Y')
    pin.data.transform(Matrix.Translation(pivots[key][0])@R.to_4x4()@Matrix.Translation((0,0,-.088)))
    prism('Grapa '+str(i),steel,key,[(113,600.8),(116,600.8),(119,616),(115,633),(112,636.2),
        (106,636.2),(106,635),(111,635),(113,632),(116,616)],14,local)
    for s in [-1,1]:
        sleeve=turn('Casquillo %s.%s'%(i,s),wire,key,rect(2.8,4,7*s,10*s),24,(X,Y,598),'Y')
        sleeve.data.transform(Matrix.Translation(pivots[key][0])@R.to_4x4()@Matrix.Translation((0,0,-.088)))
def bvh(o):
    e=o.evaluated_get(bpy.context.evaluated_depsgraph_get())
    m=e.to_mesh()
    tree=BVHTree.FromPolygons([e.matrix_world@v.co for v in m.vertices],[t.vertices[:] for t in m.loop_triangles],all_triangles=True)
    e.to_mesh_clear()
    return tree
for name,(n,g) in members.items():
    o=bench.objects[n]
    bm=bmesh.new()
    bm.from_mesh(o.data)
    report['geometry'][name]=dict(bad=sum(not e.is_manifold for e in bm.edges),volume_mm3=round(bm.calc_volume(signed=True)*1e9,3))
    bm.free()
    o.location=center*.001
    for c in collections:c.objects.link(o)
def link(o):
    if o.name in bench.objects:return
    if o.parent:link(o.parent)
    bench.collection.objects.link(o)
for n in nearby:link(S[n])
bench.frame_set(31)
trees={name:bvh(bench.objects[n]) for name,(n,g) in members.items()}
for n in nearby:
    t=bvh(S[n])
    report['nearby'][n]={name:len(h) for name,tree in trees.items() if (h:=tree.overlap(t))}
print('Mallas',len(members),{n:d for n,d in report['geometry'].items() if d['bad'] or d['volume_mm3']<=0},flush=True)
print('Contactos', {n:d for n,d in report['nearby'].items() if d},flush=True)
(out/'intake.json').write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf8',newline='\n')
assert all(not d['bad'] and d['volume_mm3']>0 for d in report['geometry'].values())
for o in list(bench.objects):bench.collection.objects.unlink(o)
def add(name,data=None):
    o=bpy.data.objects.new('R39 / 10 / '+name,data)
    bench.collection.objects.link(o)
    return o
def animate(o,path,axis,start,end,value):
    for f,delta in [(1,0),(start,0),(end,value),(242-end,value),(242-start,0),(241,0)]:
        getattr(o,path)[axis]=delta
        o.keyframe_insert(path,index=axis,frame=f)
    for l in o.animation_data.action.layers:
        for strip in l.strips:
            for bag in strip.channelbags:
                for curve in bag.fcurves:
                    for k in curve.keyframe_points:k.interpolation='LINEAR'
labels={'case':'Caja y soporte','lid':'Tapa y salida','element':'Cartucho','hose':'Manguito','clips':'Cierres'}
ctrl={}
for g in ['hose','lid','element',*pivots]:
    c=ctrl[g]=add(g)
    c.empty_display_size=.006
    if g in pivots:
        c.location,angle=pivots[g]
        c.rotation_euler.z=angle
        animate(c,'rotation_euler',1,21,45,radians(112))
    elif g=='hose':animate(c,'location',1,1,21,-.08)
    elif g=='lid':animate(c,'location',2,45,85,.232)
    else:animate(c,'location',2,85,121,.161)
for name,(n,g) in members.items():
    if g=='duct':continue
    o=add(name,S[n].data)
    if g in ctrl:o.parent=ctrl[g]
    if g in pivots:
        p,angle=pivots[g]
        o.matrix_basis=Matrix.Rotation(-angle,4,'Z')@Matrix.Translation(-p)
        g='clips'
    o['system'],o['label'],o['part']=g,labels[g],name
for f,desc in [(1,'Armado'),(21,'Manguito fuera'),(45,'Grapas abiertas'),(85,'Tapa fuera'),
               (121,'Cartucho fuera'),(157,'Asiento'),(197,'Tapa'),(221,'Cierres'),(241,'Armado')]:
    bench.timeline_markers.new(desc,frame=f)
bench.world=src.world
bench.render.engine='CYCLES'
bench.cycles.samples=10
bench.cycles.use_denoising=True
bench.render.resolution_x=960
bench.render.resolution_y=1080
bench.render.resolution_percentage=100
def equipment(label,loc,energy=0):
    if energy:
        data=bpy.data.lights.new(label,'AREA')
        data.energy=energy
        data.size=.36
    else:
        data=bpy.data.cameras.new(label)
        data.type='ORTHO'
        data.ortho_scale=.58
        data.clip_start=.001
    o=add(label,data)
    o.location=loc
    o.rotation_euler=(Vector((0,-.025,.192))-o.location).to_track_quat('-Z','Y').to_euler()
    return o
bench.camera=equipment('Vista',(-.55,-.72,.48))
equipment('Principal',(-.35,-.28,.55),9)
equipment('Relleno',(.42,-.19,.36),5)
equipment('Contorno',(.1,.36,.44),12)
bench.frame_set(1)
bank=bench.name
def obj(n):return bench.objects['R39 / 10 / '+n]
def check():
    assert all(obj(n).data==src.objects[orig].data for n,(orig,g) in members.items() if g!='duct')
    clips=[n for n,(orig,g) in members.items() if g in pivots and n.startswith('Grapa')]
    samples=[]
    static=bvh(obj('Cuba'))
    rim=bvh(obj('Burlete de tapa'))
    # Los fondos y juntas delimitan el cartucho. El papel está enteramente entre ambos fondos.
    for f in range(1,242):
        bench.frame_set(f)
        h,l,e=[obj(g).location[i]*1000 for g,i in [('hose',1),('lid',2),('element',2)]]
        a=obj('clip1').rotation_euler.y*360/tau
        hits=0
        cover=bvh(obj('Tapa'))
        if l<45:
            for n in clips:
                t=bvh(obj(n))
                hits+=sum(len(t.overlap(other)) for other in [cover,static,rim])
            if h<-.01:hits+=len(cover.overlap(bvh(obj('Fuelle de salida'))))
        if .01<e<116:
            hits+=len(static.overlap(bvh(obj('Fondo inferior'))))
        assert l>=e-.001
        samples.append([f,*[round(v,4) for v in (h,a,l,e)],hits])
    print('Barrido',sum(s[-1] for s in samples),[s for s in samples if s[-1]][:3],flush=True)
    report['samples']=samples
    (out/'intake.json').write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf8',newline='\n')
    bench.frame_set(1)
    assert not any(s[-1] for s in samples)
bpy.context.window.scene=src
bpy.context.window.view_layer=src.view_layers[layer]
src.name='SJ413Q R39 | Complete vehicle'
src['Revisión']='R39 · Admisión'
bpy.data.texts.new('00 | R39 · Admisión').write('''SJ413Q · R39
Carro completo armado en F31. Banco 10 con la toma fría y el carburador desconectados.
F1 armado, F21 manguito retirado, F45 grapas abiertas, F85 tapa fuera, F121 cartucho fuera, F241 regreso.
C 1980 como hipótesis. Dimensiones de catálogo 184 × 118 × 120 mm (exterior, interior, altura).
Ubicación, perfil, grapas y recorridos estimados. Ver docs/admision.
''')
publish(out,'SJ413Q_1984_R39.blend')
src=bpy.context.scene
bench=bpy.data.scenes[bank]
bpy.context.window.scene=bench
check()
bpy.data.libraries.write(str(out/'bench.blend'),{bench},fake_user=True,compress=True)
for o in bench.objects:o.select_set(o.type in ('MESH','EMPTY'))

assert 'FINISHED' in bpy.ops.export_scene.gltf(
    filepath=str(out/'air.glb'),export_format='GLB',use_active_scene=True,use_selection=True,
    export_apply=True,export_texcoords=False,export_extras=True,export_animation_mode='SCENE',
    export_anim_scene_split_object=False,export_anim_slide_to_zero=True,export_frame_range=True,
    export_force_sampling=True,export_optimize_animation_size=True,export_cameras=False,export_lights=False)
bpy.context.window.scene=src
bpy.context.window.view_layer=src.view_layers[layer]
# Solo para la evaluación temporal del GLB, después de guardar y reabrir las 63 capas.
for view in list(src.view_layers):
    if view.name!=layer:src.view_layers.remove(view)
sys.argv[-1]=str(out/'raw')
