"""Banco de demostración a escala 1:1 con las mismas mallas del vehículo."""
bank='R47 / 18 · Carburación y agua'
bench=bpy.data.scenes.new(bank)
bench.unit_settings.system='METRIC'
bench.render.engine='CYCLES'
bench.cycles.samples=24
bench.cycles.use_denoising=True
bench.render.resolution_x=1440
bench.render.resolution_y=900
bench.render.resolution_percentage=100
bench.render.fps=24
bench.world=bpy.data.worlds.new('R47 · Estudio')
bench.world.color=(.038,.061,.105)
bench.view_settings.exposure=-1.15
bench.frame_start=1
bench.frame_end=241
bpy.context.window.scene=bench
bpy.data.scenes.remove(work)
for frame,title in [(1,'En frío'),(69,'Cebador abierto'),(105,'Paso al radiador'),
                    (135,'Primario'),(168,'Ambos cuerpos'),(241,'Retorno ilustrativo')]:
    bench.timeline_markers.new(title,frame=frame)

groups={'spark':('Bujía',move(-109,0,-11)),
        'barrels':('Cuerpos y difusores',move(z=-21)),
        'valves47':('Mariposas y ejes',move(z=-21)),
        'bowl47':('Cuba y arranque',move(z=-21)),
        'thermo':('Termostato',move(119,0,9))}
parts={}
for label,(g,m,M,driver) in components.items():
    if g not in groups:continue
    title,base=groups[g]
    o=bpy.data.objects.new('Banco / '+label,m)
    bench.collection.objects.link(o)
    o['system']=g
    o['part']=label
    o['label']=title
    parts[label]=o
    for f,*_ in keys:
        o.matrix_basis=matrix(base@M@pose(driver,f))
        if not driver:break
        prop={'lift':'location','spring':'scale'}.get(driver,'rotation_euler')
        o.keyframe_insert(data_path=prop,frame=f)

# Comprobar el recorrido de las placas en sus gargantas y del termostato en su jaula.
def tree(o):
    m=o.data
    m.calc_loop_triangles()
    return BVHTree.FromPolygons([o.matrix_world@v.co for v in m.vertices],
        [t.vertices[:] for t in m.loop_triangles],all_triangles=True)
bench.frame_set(1)
fixed={n:tree(o) for n,o in parts.items() if not o.animation_data and o['system']!='spark'}
moving={n:o for n,o in parts.items() if o.animation_data}
hits={}
for f in range(1,242):
    bench.frame_set(f)
    for n,o in moving.items():
        t=tree(o)
        for k,v in fixed.items():
            if t.overlap(v):hits.setdefault(n+' / '+k,[]).append(f)
report['tests']['sweep']=dict(frames=241,moving=list(moving),fixed=list(fixed),contacts=hits)
(out/'barrido.json').write_text(json.dumps(report['tests'],ensure_ascii=False,indent=1),encoding='utf8')
print('Pares del banco',list(hits),flush=True)
assert set(hits)<= {'Plato de cierre / Brida Ø52'}
assert all(f<=69 or f==241 for frames in hits.values() for f in frames)

def equipment(name,xyz,power=0,color=(1,1,1)):
    if power:
        data=bpy.data.lights.new(name,'AREA')
        data.energy=power
        data.size=.28
        data.color=color
    else:
        data=bpy.data.cameras.new(name)
        data.type='ORTHO'
        data.ortho_scale=.325
        data.clip_start=.001
    o=bpy.data.objects.new(name,data)
    bench.collection.objects.link(o)
    o.location=xyz
    o.rotation_euler=(Vector((.008,.007,0))-o.location).to_track_quat('-Z','Y').to_euler()
    return o
bench.camera=equipment('R47 · Conjunto',(-.135,-.54,.48))
equipment('R47 · Principal',(-.36,-.23,.4),4.1,(1,.92,.84))
equipment('R47 · Rebote',(.17,-.39,.12),2.8,(.78,.89,1))
equipment('R47 · Contorno',(.14,.22,.25),6)
equipment('R47 · Pie',(-.18,.25,-.24),2.5,(.78,.86,1))
bench.frame_set(1)
