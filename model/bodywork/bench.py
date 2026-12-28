"""Banco delantero izquierdo. Traslaciones de inspección en los ejes locales de montaje."""
labels=dict(sheet='Chapa y pliegues',flare='Ensanche y junta',cups='Cazoletas e insertos',
            washers='Arandelas',bolts='Tornillos Allen',socket='Base y bombilla',lens='Tulipa y prismas',screws='Tornillos del repetidor')
captions=['Aleta delantera','Aletín','Goma de apoyo','Bordón','Retorno del arco','Pestaña de soldadura',
          'Retorno superior','Costura superior','Cierre delantero']
prefix='R41 / 12 / '
parts={n:v for n,v in members.items() if ' izq' in n or n[-2:] in ['%02d'%i for i in range(1,8)]}
for i,name in enumerate(inherited):
    parts[captions[i]]=(name,'flare' if 1<=i<=3 else 'sheet')
for o in list(bench.objects):bench.collection.objects.unlink(o)
def add(n,data):
    ob=bpy.data.objects.new(prefix+n,data)
    bench.collection.objects.link(ob)
    return ob
for name,(n,group) in parts.items():
    o=add(name,S[n].data)
    o.matrix_world=Matrix.Translation(-center*.001)@S[n].matrix_world
    o['part']=name
    o['system']=group
    o['label']=labels[group]
    if name in motions:
        vec,a,b=motions[name]
        start=o.location.copy()
        for f,k in [(a,0),(b,1),(162-b,1),(162-a,0)]:
            o.location=start+vec*(.001*k)
            o.keyframe_insert('location',frame=f)
for frame,n in [(1,'Armado'),(39,'Tornillos fuera'),(81,'Óptica abierta'),(161,'Montado')]:
    bench.timeline_markers.new(n,frame=frame)
bench.world=src.world
bench.render.engine='CYCLES'
bench.cycles.samples=18
bench.cycles.use_denoising=True
bench.render.resolution_x=1440
bench.render.resolution_y=960
bench.render.resolution_percentage=100
def equipment(label,loc,energy=0):
    if energy:
        data=bpy.data.lights.new(label,'AREA')
        data.energy=energy
        data.size=.68
    else:
        data=bpy.data.cameras.new(label)
        data.type='ORTHO'
        data.ortho_scale=1.12
        data.clip_start=.001
    o=add(label,data)
    o.location=loc
    o.rotation_euler=(Vector((0,0,0))-o.location).to_track_quat('-Z','Y').to_euler()
    return o
bench.camera=equipment('Vista',(-.71,-1.5,.53))
equipment('Principal',(-.52,-.62,.88),28)
equipment('Relleno',(.47,-.71,.12),15)
equipment('Contorno',(-.38,.32,.59),36)
bank=bench.name
bench.frame_set(1)
def obj(n):return bench.objects[prefix+n]
def verify():
    assert all(obj(n).data==src.objects[orig].data for n,(orig,g) in parts.items())
    assert len(parts)==47,len(parts)
    bench.frame_set(1)
    fixed={n:bvh(obj(n)) for n in parts if n not in motions}
    report['samples']=[]
    collisions=set()
    for f in range(1,162):
        bench.frame_set(f)
        other=fixed.copy()
        hits=0
        for n in motions:
            t=bvh(obj(n))
            for k,u in other.items():
                if k.startswith('Estrías') and n.startswith('Tulipa') or k.startswith('Tulipa') and n.startswith('Estrías'):continue
                if t.overlap(u):
                    hits+=1
                    collisions.add((n,k))
            other[n]=t
        report['samples'].append([f,*[round(obj(n).location.length*1000,4) for n in
                                  ('Allen 01','Arandela 01','Tornillo izq proa','Tulipa izq')],hits])
    print('Cruces',collisions,flush=True)
    bench.frame_set(1)
    (out/'fender.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n',encoding='utf8',newline='\n')
