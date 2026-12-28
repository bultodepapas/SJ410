"""Estudio común para la comparación con la misma cámara y luz en F31."""
from mathutils import Vector
import bpy
VIEWS = {
    'pareja': ((-.72,-1.04,1.38), (1.156,0,.66), 1.66),
    'conductor': ((-.13,-1.35,1.16), (1.17,-.411,.659), 1.205),
    'banca': ((.65,-.90,1.29), (2.02,0,.654), 1.06),
    'cojin': ((.5,.87,1.095), (1.055,.408,.428), .623),
    'mando': ((1.01,-1.36,.58), (1.245,-.613,.412), .379),
    'interior': ((1.03,-1.51,.674), (1.235,-.609,.41), .385),
    'dorso': ((2.5,-1.55,1.26), (1.295,-.41,.66), 1.205),
    'reposacabezas': ((.72,-.795,1.244), (1.375,-.411,.944), .468),
    'montaje': ((-.18,-1.72,1.92), (1.478,.025,.59), 1.91),
}
OLD = ('Seat base','Bolster','Backrest','Headrest stalk','Head restraint','R26 / Seat /',
       'Recliner /','Seat slide','Slide / foot','Seat / adjuster bail','Seat / release grip',
       'Rear bench','Rear backrest','Rear / cushion pleat','Rear / backrest pleat')
def seat_object(o):
    return o.name.startswith(OLD) or 'sj_seat' in o

def point(o,eye,target):
    o.location=eye
    o.rotation_euler=(Vector(target)-Vector(eye)).to_track_quat('-Z','Y').to_euler()

def studio(src, name):
    st=bpy.data.scenes.new(name)
    for o in src.objects:
        if seat_object(o) and not o.hide_render:
            st.collection.objects.link(o)
    st.collection.objects.link(src.objects['Under seat riser'])
    bpy.context.window.scene=st
    st.unit_settings.system='METRIC'
    st.frame_set(31)
    st.render.engine='CYCLES'
    st.cycles.samples=32
    st.cycles.use_denoising=True
    st.render.resolution_x,st.render.resolution_y=1600,1280
    st.render.resolution_percentage=100
    st.render.image_settings.file_format='PNG'
    st.world=bpy.data.worlds.new('SJ · Ciclorama')
    st.world.use_nodes=True
    bg=st.world.node_tree.nodes.get('Background')
    bg.inputs[0].default_value=(.44,.50,.57,1)
    bg.inputs[1].default_value=.58
    def new(label,data):
        ob=bpy.data.objects.new('SJ · '+label,data)
        st.collection.objects.link(ob)
        return ob
    for title,(eye,goal,width) in VIEWS.items():
        cam=new(title,bpy.data.cameras.new(title))
        cam.data.type='ORTHO'
        cam.data.ortho_scale=width
        point(cam,eye,goal)
        if title=='montaje':st.camera=cam
    for title,eye,watts,size,sy,color in [
        ('Ventana',(.1,-1.2,2.34),112,1.85,.81,(1,.91,.81)),
        ('Difusor',(.89,1.76,1.45),88,1.45,.79,(.76,.85,1)),
        ('Recorte',(2.62,.11,1.95),168,1.92,.32,(.88,.94,1)),
        ('Rebote',(1.32,-1.81,.61),31,.4,1.18,(1,.98,.96))]:
        lamp=new(title,bpy.data.lights.new(title,'AREA'))
        lamp.data.energy=watts
        lamp.data.shape='RECTANGLE'
        lamp.data.size=size
        lamp.data.size_y=sy
        lamp.data.color=color
        point(lamp,eye,(1.22,0,.61))
    floor=bpy.data.meshes.new('Piso del estudio')
    floor.from_pydata([(-8,-8,.261),(8,-8,.261),(8,8,.261),(-8,8,.261)],[],[(0,1,2,3)])
    mat=bpy.data.materials.new('SJ · Pizarra')
    mat.diffuse_color=(.145,.17,.2,1)
    mat.use_nodes=True
    mat.node_tree.nodes.get('Principled BSDF').inputs['Base Color'].default_value=mat.diffuse_color
    floor.materials.append(mat)
    new('Suelo',floor)
    return st

def choose(st,label):
    st.camera=next(o for o in st.objects if o.type=='CAMERA' and o.data.name.split('.')[0]==label)
    st.objects['Under seat riser'].hide_render=label!='montaje'
    for o in st.objects:
        if not seat_object(o):continue
        rear=o.name.startswith('Rear ')
        o.hide_render=(label not in ('montaje','banca')) if rear else label=='banca'
        if label=='interior' and any(o.name.endswith(' / '+k) for k in
             ('Tapa','Faldón de tapa','Resalte','Rebaje','Tornillo','Ranura 0','Ranura 1')):
            o.hide_render=True
            continue
        if not rear and label not in ('montaje','pareja','banca'):
            side=o.get('sj_seat')
            if not side:
                center=sum((o.matrix_world@Vector(c) for c in o.bound_box),Vector())/8
                side='D' if center.y>0 else 'I'
            o.hide_render=side!=('D' if label=='cojin' else 'I')
