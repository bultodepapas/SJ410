"""Tomas con rango propio que comparten las piezas y las acciones del original."""
def setup_takes(src):
    from mathutils import Vector
    layer=bpy.context.view_layer
    def camera(scene,label,aim,eye,width):
        data=bpy.data.cameras.new(label)
        data.type='ORTHO'
        data.ortho_scale=width
        data.clip_start=.005
        cam=bpy.data.objects.new(label,data)
        scene.collection.objects.link(cam)
        cam.location=eye
        cam.rotation_euler=(Vector(aim)-cam.location).to_track_quat('-Z','Y').to_euler()
        scene.camera=cam
        return cam
    overview=camera(src,'R35 | Vehículo completo',(1,0,.5),(-4.4,-6.5,3.4),5.65)
    src.render.use_single_layer=True
    # Las capas de taller de R34 carecen de luces y cámara de conjunto.
    studio=bpy.data.collections.new('R35 | Iluminación de taller')
    for i,(pos,power,size) in enumerate([((-1,-3,4),580,4),((1,3,2.7),430,3),((4,-1,1),240,2)]):
        lamp=bpy.data.lights.new('R35 / Área '+str(i+1),'AREA')
        lamp.energy=power
        lamp.shape='DISK'
        lamp.size=size
        ob=bpy.data.objects.new(lamp.name,lamp)
        studio.objects.link(ob)
        ob.location=pos
        ob.rotation_euler=(Vector((.8,0,.2))-ob.location).to_track_quat('-Z','Y').to_euler()
    def visible_tree(node):
        # R32–35 añadieron herrajes a capas de banco que carecen de
        # carrocería. Conservarlos en el vehículo y en la toma de accesos.
        if prefix!='57' and node.name.startswith(('R32', 'R33', 'R34', 'R35', 'R22 | Reflection')):
            return False
        return not (node.exclude or node.hide_viewport or node.collection.hide_viewport)
    def complete(node):
        return visible_tree(node) and all(complete(ch) for ch in node.children)
    def link_view(root,node):
        # Enlazar las ramas enteras activas y copiar la selección de las mixtas.
        for o in node.collection.objects:
            if o.name not in root.objects: root.objects.link(o)
        for child in node.children:
            if not visible_tree(child):continue
            if complete(child):
                if child.name not in root.children:root.children.link(child.collection)
            else:
                link_view(root,child)
    clips=[
        ('01 · Marchas y accesos',1,504,'57'),
        ('02 · Arranque',505,520,'47'),
        ('03 · Dirección y suspensión',521,709,'17'),
        ('04 · 2H en curva',721,841,'54'),
        ('05 · 4H compresión',842,962,'54'),
        ('06 · 4L articulación',963,1083,'54')]
    for name,start,end,prefix in clips:
        scene=bpy.data.scenes.new('R35 / '+name)
        scene.render.fps=24
        scene.render.resolution_x=1440
        scene.render.resolution_y=960
        scene.render.engine='CYCLES'
        scene.cycles.samples=24
        scene.cycles.use_denoising=True
        scene.frame_start=start
        scene.frame_end=end
        scene.frame_current=31 if start==1 else start
        scene.world=src.world
        scene.unit_settings.system='METRIC'
        source=next((l for l in src.view_layers if l.name.startswith(prefix)),layer)
        link_view(scene.collection,source.layer_collection)
        print('Vista',name,source.name,len(scene.objects),flush=True)
        scene.view_layers[0].name=source.name
        if prefix=='57':
            scene.camera=overview
        else:
            scene.collection.children.link(studio)
            if prefix=='47':
                for o in src.objects:
                    if o.name.startswith('R15 /') and o.users_collection[0].name.startswith('11.4') and o.name not in scene.objects:
                        scene.collection.objects.link(o)
                assert 'R15 / Nine tooth pinion' in scene.objects
                camera(scene,'R35 | Engrane de arranque',(.381,.101,.31),(-.19,.87,.64),.31)
            elif prefix=='17':
                camera(scene,'R35 | Eje direccional',(.06,0,.02),(-3.5,-1.6,2.3),2.75)
            else:
                assert 'R19 / FL / Tyre carcass' in scene.objects
                if start>=842:
                    extra=next(l for l in src.view_layers if l.name.startswith('53'))
                    link_view(scene.collection,extra.layer_collection)
                camera(scene,'R35 | '+name,(1.07,0,.135),(-1.35,-6.5,4.6),4.65 if start>=842 else 4.15)
        for m in src.timeline_markers:
            if start<=m.frame<=end:
                scene.timeline_markers.new(m.name,frame=m.frame)
        scene.timeline_markers.new(name,frame=start)
    guide=bpy.data.texts.new('00 | R35 · Inspección y controles')
    guide.write('SJ413Q / 1984   ·   R35\n\nAbrir en F31. El selector de escenas ofrece seis ensayos independientes.\n')
    for name,start,end,prefix in clips:
        guide.write(f'{name}    F{start}–{end}\n')
    guide.write('''
Las tomas enlazan las piezas de la escena completa. La matriz de dirección alterna el sentido de cada fila.
Las transiciones de toma son cortes. La vista completa conserva el programa original para estudiar sus canales.
F70 aplica el freno de servicio. F91 aplica el freno de estacionamiento. Comparar con F31 y F100.
El collarín R09 acciona el diafragma, el plato y el disco. Comparar F31 y F75.
En 2H, F775–785, las ruedas izquierdas describen el arco menor.
El dentado trasero, los soportes, el cableado y las varillas son reconstrucciones provisionales.
Modelo cinemático de inspección. No calcula esfuerzos, adherencia ni tolerancias de fabricación.
''')
