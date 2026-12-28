"""Tornillos de bisagras delanteras. F31, unidades de construcción en mm."""
import bpy
import bmesh
from math import tau, sin, cos
from mathutils import Vector, Matrix

N = 48
PITCH = 1.25
SEAT = 699.25
WASHER = .5
LENGTH = 20.


def _cross(a):
    # Huella cruciforme de estudio. Los flancos se estrechan en el fondo.
    p,q = abs(cos(a)),abs(sin(a))
    return min(3.75/max(p,q),1.005/max(min(p,q),.0001))


def _profile(kind):
    """Anillos en el eje del tornillo con la cara de apoyo de la cabeza en 0."""
    if kind == 'washer':
        return [(4.31,-.50),(8.91,-.50),(9,-.41),(9,-.09),
                (8.91,0),(4.31,0),(4.25,-.06),(4.25,-.44)]
    if kind == 'floor':
        # Sombra de fondo. Dentro del rebaje, delante de su cierre geométrico.
        return [(0,1.225),(lambda a: .53*_cross(a),1.225),
                (lambda a: .53*_cross(a),1.285),(0,1.285)]
    rings = [(0,-LENGTH),(3.05,-LENGTH),(3.23,-LENGTH+.18)]
    # La fase depende del ángulo. Los filetes se enlazan en hélice dextrógira.
    def radius(h):
        def at(a):
            t = (h/PITCH-a/tau)%1
            tooth = min(1,max(0,(.375-abs(t-.5))/.3125))
            fade = min(1,(LENGTH+h-.18)/.75,(-h-.60)/.7)
            return 3.23+.77*tooth*max(0,fade)
        return at
    for i in range(2,124):
        h = -LENGTH+i*PITCH/8
        rings.append((radius(h),h))
    rings += [(3.25,-.59),(3.63,-.4),(3.89,-.25),(3.94,-.11),
              (4.05,0),(8.62,0),(8.78,.05),(8.88,.17),(8.9,.36),
              (8.88,.64),(8.8,.87)]
    def crown(r):
        return 4.8-.0405*r*r-.00014*r**4
    rings += [(r,crown(r)) for r in (8.64,8.3,7.75,7,6.2,5.4,4.64,4.18)]
    for amount in (.5,1):
        def r(a,t=amount):
            return (1-t)*4.18+t*(_cross(a)+.14)
        rings.append((r,lambda a,r=r:crown(r(a))))
    rings += [(lambda a:_cross(a),lambda a:crown(_cross(a))-.14),
              (lambda a:.93*_cross(a),3.53),(lambda a:.72*_cross(a),2.14),
              (lambda a:.56*_cross(a),1.21),(0,1.21)]
    return rings


def _mesh(kind,material):
    verts, faces, smooth = [], [], []
    def value(f,a):
        return f(a) if callable(f) else f
    rows=[]
    for radius,height in _profile(kind):
        row=[]
        for j in range(N if radius!=0 else 1):
            angle=tau*j/N
            h,r=value(height,angle),value(radius,angle)
            coords=(r*cos(angle),r*sin(angle),h)
            row.append(len(verts))
            verts.append(Vector(coords)*.001)
        rows.append(row if radius!=0 else row*N)
    stop=len(rows) if kind=='washer' else len(rows)-1
    for i in range(stop):
        a,b=rows[i],rows[(i+1)%len(rows)]
        for j in range(N):
            k=(j+1)%N
            faces.append(tuple(dict.fromkeys((a[j],a[k],b[k],b[j]))))
            smooth.append(kind=='screw' and 126<i<stop-4 or kind=='washer' and i in (2,6))
    mesh=bpy.data.meshes.new('R36 / '+kind)
    mesh.from_pydata(verts,[],faces)
    mesh.materials.append(material)
    for face,on in zip(mesh.polygons,smooth):
        face.use_smooth=on
    mesh.update()
    _validate(mesh)
    return mesh


def _part(obj,kind,s,x,z,phi,cache):
    # La misma malla para cada tornillo. Definir el origen en el apoyo bajo cabeza.
    key=(kind,obj.data.materials[0])
    if key not in cache:
        cache[key]=_mesh(*key)
    world=(Matrix.Translation(Vector((x,s*(SEAT+WASHER),z))*.001)
           @ Matrix.Rotation(-s*tau/4,4,'X') @ Matrix.Rotation(phi,4,'Z'))
    assert not obj.animation_data
    if obj.parent:
        world=(_matrix(obj.parent)@obj.matrix_parent_inverse).inverted()@world
    obj.matrix_basis=world
    obj.data=cache[key]
    for mod in list(obj.modifiers):
        if mod.type in ('BEVEL','WEIGHTED_NORMAL'):
            obj.modifiers.remove(mod)
    obj['R36']={'screw':'M8 × 20, paso 1,25. Huella y cabeza propuestas según repuesto.',
                'washer':'Arandela 8,5 × 18 × 0,5. Referencia SJ413.',
                'floor':'Fondo oscuro del encastre en cruz.'}[kind]


def _validate(mesh):
    bm=bmesh.new()
    bm.from_mesh(mesh)
    try:
        assert all(e.is_manifold and e.is_contiguous for e in bm.edges),mesh.name
        volume=bm.calc_volume(signed=True)
        assert volume>0,(mesh.name,volume)
        return volume
    finally:
        bm.free()


def _matrix(obj):
    if obj.parent:
        return _matrix(obj.parent) @ obj.matrix_parent_inverse @ obj.matrix_basis
    return obj.matrix_basis.copy()


def _relieve(jobs):
    """Taladrar copias locales para que la espiga no atraviese piezas macizas."""
    tmp=bpy.data.scenes.new('R36 / Taladros de bisagras')
    solids=[]
    copies=[]
    changes={}
    for obj,holes in jobs:
        data=bpy.data.meshes.new('Herramienta temporal')
        bm=bmesh.new()
        inv=_matrix(obj).inverted()
        for x,y,z in holes:
            local=inv @ Matrix.Translation(Vector((x,y,z))*.001) @ Matrix.Rotation(tau/4,4,'X')
            bmesh.ops.create_cone(bm,cap_ends=True,cap_tris=False,segments=40,
                                  radius1=.00428,radius2=.00428,depth=.0168,matrix=local)
        bm.to_mesh(data)
        bm.free()
        cutter=bpy.data.objects.new('Broca temporal',data)
        # El bisel del panel se evalúa antes de perforar. Si se dejara al
        # final también redondearía el fondo del taladro ciego del pilar.
        original=obj.copy()
        original.parent=None
        original.matrix_basis=Matrix.Identity(4)
        original.animation_data_clear()
        dummy=original.copy()
        for block in [original,dummy,cutter]:
            tmp.collection.objects.link(block)
            solids.append(block)
        mod=dummy.modifiers.new('Taladro','BOOLEAN')
        mod.operation='DIFFERENCE'
        mod.solver='EXACT'
        mod.object=cutter
        copies.append((obj,dummy,original))
    with bpy.context.temp_override(scene=tmp,view_layer=tmp.view_layers[0]):
        graph=bpy.context.evaluated_depsgraph_get()
        for obj,dummy,original in copies:
            result=bpy.data.meshes.new_from_object(dummy.evaluated_get(graph))
            base=original.evaluated_get(graph)
            before=_validate(base.data)
            after=_validate(result)
            assert after>before*.9,obj.name
            if before-after>1.e-9:
                changes[obj.name]=round((before-after)*1e9,3)
                for m in list(obj.modifiers):
                    assert m.type in ('BEVEL','WEIGHTED_NORMAL')
                    obj.modifiers.remove(m)
                obj.data=result
                obj['R36']='Paso provisional del anclaje de bisagra, diámetro 8,56 mm.'
            else:
                bpy.data.meshes.remove(result)
    for obj in solids:
        data=obj.data
        bpy.data.objects.remove(obj,do_unlink=True)
        if data.users==0:
            bpy.data.meshes.remove(data)
    bpy.data.scenes.remove(tmp)
    return changes


def refine_hinges():
    """Actualizar exclusivamente herrajes de las cuatro bisagras de las puertas."""
    objects=bpy.context.scene.objects
    jobs=[]
    cache={}
    count=0
    for side,s in [('LH',-1),('RH',1)]:
        post,door=[],[]
        for level in ('upper','lower'):
            root=f'R32 / {side} {level} / '
            for i in range(4):
                suffix=f'.{i:03d}' if i else ''
                screw=objects[root+'Socket button'+suffix]
                center=_matrix(screw).translation*1000
                x,z=center.x,center.z
                assert abs(abs(center.y)-701.72)<.1, (screw.name,center)
                (post if i<2 else door).append((x,687*s,z))
                for label,kind in [('Socket button','screw'),('Bearing washer','washer'),
                                   ('Socket floor','floor')]:
                    o=objects[root+label+suffix]
                    _part(o,kind,s,x,z,(.21,.57,.16,.66)[i],cache)
                count+=1
        for body in ('A post lower','Front wing','Scuttle side','Wing / upper seam',
                     'Front wing return'):
            jobs.append((objects[body+('.001' if s>0 else '')],post))
        jobs.append((objects[f'R24 / {side} / Door • drawn outer panel'],door))
    relief=_relieve(jobs)
    return dict(fasteners=count,added_objects=0,removed_mm3=relief)
