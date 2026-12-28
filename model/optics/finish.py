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
        data.ortho_scale=1.58
        data.clip_start=.001
    o=bpy.data.objects.new('R44 / 15 / '+n,data)
    bench.collection.objects.link(o)
    o.location=loc
    o.rotation_euler=(Vector((-.55,0,.46))-o.location).to_track_quat('-Z','Y').to_euler()
    return o
# Bifurcar solo el material del banco. La instalación del coche comparte geometría.
bench.camera=equipment('Vista',(-3,-.61,.89))
equipment('Superior',(-1.11,-.63,1.47),45)
equipment('Perfil',(-.85,.89,.74),27)
equipment('Contraluz',(.42,.03,.99),52)
states={1:('Reposo',()),31:('Aros',('halo',)),55:('Bajas',('halo','low')),
        79:('Altas',('halo','high')),103:('Defensa',('pods',)),127:('Reposo',())}
bench.frame_start=1
bench.frame_end=127
for t,(title,_) in states.items():bench.timeline_markers.new(str(t)+' · '+title,frame=t)
def channel(n):
    if n.startswith(('Optics R30 / Daylight halo','R44 / Guía lateral')):return 'halo'
    if n.startswith(('Optics R30 / Convex projector','Optics R30 / Projector phosphor')):
        j=int(n.rpartition('.')[2]) if n[-3:].isdigit() else 0
        return 'low' if j%4==1 else 'high'
    if n.startswith(('R44 / LED ','R17 / Worklamp glass')):return 'pods'
    if n.startswith(('R21 / Axial burner','R21 / Lens.')) or n=='R21 / Lens':return 'roof'
    if n.startswith(('R31 / Optics / emitter','R31 / Optics / cover glass')):return 'pillar'
    if n in ('Front marker','Front marker.001'):return 'turn'
def bench_mat(k):
    if k not in lights:
        m=material('Banco · '+k,(.68,.72,.77) if k=='halo' else (.12,.14,.15),.20,.23)
        bs=m.node_tree.nodes.get('Principled BSDF')
        bs.inputs['Emission Color'].default_value=(.84,.94,1,1)
        level=bs.inputs['Emission Strength']
        for t,(_,on) in states.items():
            level.default_value=(3 if k=='halo' else 9) if k in on else 0
            for f in (t,min(t+23,127)):level.keyframe_insert(data_path='default_value',frame=f)
        lights[k]=m.name
    return bpy.data.materials[lights[k]]
lights={}
for o in list(S):
    n=o.name
    if o.hide_render:continue
    k=channel(n)
    if k:
        o['sj_light']=k
        report['channels'].setdefault(k,[]).append(n)
    if not n.startswith(('Optics R30 /','R30 / Lamp /','R30 / Grille /','R44 /','R17 / Worklight','R17 / LED backplate',
        'R17 / Cast worklight','R17 / Worklamp glass','R17 / Flood seal','R15 / Square lamp pedestal','Auxiliary stay','R18 / Auxiliary clamp')):continue
    if k and not n.startswith('R17 / Worklamp glass'):
        if n in bench.objects:bench.collection.objects.unlink(o)
        c=o.copy()
        c.name='Banco R44 / '+n
        c.material_slots[0].link='OBJECT'
        c.material_slots[0].material=bench_mat(k)
        bench.collection.objects.link(c)
    else:link(o)
print('R44 canales',[(k,len(v)) for k,v in report['channels'].items()],flush=True)
assert set(lights)=={'halo','low','high','pods'}
bench.frame_set(31)
bpy.context.window.scene=src
bpy.context.window.view_layer=src.view_layers[layer]
src.name='SJ413Q R44 | Complete vehicle'
src['Revisión']='R44 · Ópticas según la unidad'
bpy.data.texts.new('00 | R44 · Ópticas').write("""SJ413Q · R44
Vehículo completo F31. Banco 15 para inspeccionar los faros y las exploradoras.
F1 reposo, F31 aros, F55 bajas, F79 altas, F103 defensa, F127 reposo.
Las matrices de 6 × 3, los conectores y la asignación de haces son hipótesis.
El banco usa materiales animados propios y conserva la geometría del vehículo.
Ver docs/opticas para las fotos de referencia identificadas por código y los límites.
""")
publish(out,'SJ413Q_1984_R44.blend')
src=bpy.context.scene
bench=bpy.data.scenes[bank]
bpy.context.window.scene=bench
report['animation']={}
for t,(_,on) in states.items():
    for f in sorted({t,min(127,t+12),min(127,t+23)}):
        bench.frame_set(f)
        live=[k for k,m in lights.items() if bpy.data.materials[m].node_tree.nodes.get('Principled BSDF').inputs['Emission Strength'].default_value>.01]
        report['animation'][f]=sorted(live)
        assert sorted(live)==sorted(on),(f,live,on)
for k,ns in report['channels'].items():
    for n in ns:assert src.objects[n]['sj_light']==k
for entry in report['physical'].values():assert entry['object'] in src.objects
bench.frame_set(31)
bpy.context.window.scene=src
bpy.context.window.view_layer=src.view_layers[layer]
(out/'opticas.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n',encoding='utf8',newline='\n')
# Exportación temporal del vehículo tras guardar y reabrir la copia completa.
for view in list(src.view_layers):
    if view.name!=layer:src.view_layers.remove(view)
sys.argv[-1]=str(out/'raw')
