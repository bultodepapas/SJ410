"""Mecanismos acoplados. Longitudes en metros. Los mandos se pueden editar en Blender."""
import bpy
from mathutils import Vector, Matrix
from math import pi

def drive(obj,field,i,formula,variables):
    curve = obj.driver_add(field,i)
    drv = curve.driver
    drv.type='SCRIPTED'
    for name,src,path in variables:
        v=drv.variables.new()
        v.name=name
        v.type='SINGLE_PROP'
        v.targets[0].id=src
        v.targets[0].data_path=path
    drv.expression=formula

def clutch(s):
    throw=s.objects['R09 / Throwout']
    inputs=[('x',throw,'location[0]')]
    release='min(1,max(0,(0.453-x)/0.0032))'
    # F31. Volante a X=396,5 mm. El disco mide 11 mm. Poner el plato
    # justo en su cara posterior. El disco flota en el primario al soltarlo.
    for obj in s.objects:
        if obj.name=='Pressure plate':
            drive(obj,'location',0,f'0.4185+0.0016*{release}',inputs)
        elif obj.name in ('Clutch disc','Clutch hub') or obj.name.startswith('Damper spring'):
            if obj.parent and obj.parent.name=='R09 / Input':
                drive(obj,'location',0,f'{obj.location.x}+0.00065*{release}',inputs)
        elif obj.name.startswith('Diaphragm finger') and obj.parent and obj.parent.name=='R08 / crank':
            # Flexión idealizada sobre la tangente local del anillo de apoyo.
            radial=Vector((0,obj.location.y,obj.location.z-.275)).normalized()
            tangent=Vector((1,0,0)).cross(radial)
            obj.rotation_mode='AXIS_ANGLE'
            obj.rotation_axis_angle=(0,*tangent)
            drive(obj,'rotation_axis_angle',0,f'-0.114*{release}',inputs)
            drive(obj,'location',0,f'{obj.location.x}-.0008*{release}',inputs)

def brakes(s):
    panel=s.objects['R15 / Test inputs and indication']
    panel['Freno de servicio']=0.0
    panel.id_properties_ui('Freno de servicio').update(min=0,max=1)
    for f,value in ((1,0),(65,0),(70,1),(72,1),(76,0)):
        panel['Freno de servicio']=float(value)
        panel.keyframe_insert(data_path='["Freno de servicio"]',frame=f)
    foot=('pedal',panel,'["Freno de servicio"]')
    axle=s.objects['R06 / Rear live axle']
    for side in (-1,1):
        actuator=s.objects[f'Brake actuator {side}']
        args=[('arm',actuator,'rotation_euler[1]'),foot]
        expansion='min(1,max(0,pedal,arm/0.1745329252))'
        for sign in (-1,1):
            pivot=bpy.data.objects.new(f'R35 / Apoyo zapata {side:+d} {sign:+d}',None)
            s.objects['Curved lining'].users_collection[0].objects.link(pivot)
            pivot.empty_display_type='PLAIN_AXES'
            pivot.empty_display_size=.008
            pivot.parent=axle
            pivot.location=(sign*.0235,side*.556,-.086)
            drive(pivot,'rotation_euler',1,f'{sign*.00503}*{expansion}',args)
            for o in list(axle.children):
                if side*o.location.y<=0 or sign*(o.location.x-2.03)<=0:
                    continue
                if o.name.startswith(('Curved lining','Shoe table','Shoe end','Shoe web')):
                    inv=o.matrix_parent_inverse.copy()
                    o.parent=pivot
                    o.matrix_parent_inverse=Matrix.Translation(-pivot.location) @ inv
                if o.name.startswith(('Piston clevis','Wheel cylinder bellows')):
                    drive(o,'location',0,f'{o.location.x}+({sign}*.00085)*{expansion}',args)
        for o in list(axle.children):
            if side*o.location.y>0 and o.name.startswith('Spreader strut'):
                drive(o,'scale',0,f'{o.scale.x}*(1+.00955*{expansion})',args)
        pin=s.objects[f'Kingpin pivot {side}']
        pad=s.objects['Front friction pad' if side<0 else 'Front friction pad.002']
        axis=pad.matrix_basis.to_3x3().col[1].normalized()
        for o in list(pin.children):
            if o.name.startswith(('Front friction pad','Steel backing plate','Caliper piston')):
                factor=side if abs(o.location.y)<.103 else -side
                for i in range(3):
                    drive(o,'location',i,f'{o.location[i]}+({axis[i]*factor*.0002497})*pedal',[foot])

def apply(scene):
    clutch(scene)
    brakes(scene)
