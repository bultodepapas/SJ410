"""Corte de la carrocería en memoria, con la puerta izquierda y el techo retirados."""
def cabin_view(src,st,context):
    def link(o):
        if o.name in st.objects:return
        if o.parent:link(o.parent)
        st.collection.objects.link(o)
    for n in (*context,'Bent selector','Selector lever.001'):
        if n in src.objects:link(src.objects[n])
    bpy.context.window.scene=st
    st.frame_set(31)
    choose(st,'montaje')
    st.camera=next(o for o in st.objects if o.type=='CAMERA' and o.data.name.split('.')[0]=='montaje')
    for o in st.objects:
        if o.type=='MESH' and o.name.startswith('SJ · Suelo'):o.hide_render=True
    for label,eye,target,width,clip in [
        ('cabina',(.52,-1.93,1.52),(1.24,-.09,.682),1.49,.01),
        ('puerta',(1.14,-1.99,.744),(1.145,-.39,.666),1.215,.01),
        ('frente',(.08,-.06,1.13),(1.28,0,.692),1.58,.86),
        ('acompanante',(.69,-.62,1.08),(1.17,.36,.665),1.175,.487)]:
        if label in ('frente','acompanante'):
            # Ver los asientos desde la cabina sin cortar el volante ni el espejo.
            for o in st.objects:
                if o.name.startswith(('R26 / Column /','R26 / Wheel /','Interior mirror','Mirror /')):
                    o.hide_render=True
                if label=='acompanante' and o.get('sj_seat')=='I':o.hide_render=True
        point(st.camera,eye,target)
        st.camera.data.clip_start=clip
        st.camera.data.ortho_scale=width
        st.render.filepath=str(Path(sys.argv[-1])/(label+'.png'))
        bpy.ops.render.render(write_still=True,scene=st.name)
cabin_view(src,st,context_names)
