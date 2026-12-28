"""Pareja cónica R35. Ejes al ápice en el portadiferencial, distancias en metros."""
from math import sin, cos, asin, acos, atan2, atan, pi, radians
import bpy
import bmesh
from mathutils import Matrix

def surface(pinion, pressure=25, tip=.036, gap=.00013):
    # En la esfera unidad desenrollar el arco del círculo base por el gran círculo
    # tangente. El espesor de referencia se mide sobre el cono primitivo.
    teeth = 11 if pinion else 43
    pitch = atan(11/43) if pinion else atan(43/11)
    base = asin(sin(pitch)*cos(radians(pressure)))
    def inv(theta):
        u = acos(min(1,cos(theta)/cos(base)))
        return u/sin(base) - atan2(sin(u),sin(base)*cos(u))
    step = 2*pi/teeth
    phase = step/2 - .00025/sin(pitch) if pinion else 0
    root = pitch-.046
    start = max(base, pitch-.040)
    profile = []
    for i in range(19):
        theta = start + (pitch+tip-start)*(i/18)**1.35
        half = step/4 + inv(pitch) - inv(theta) - gap/sin(pitch)
        profile.append((theta,half))
    # Pie aliviado y techo muestreado sobre la esfera.
    profile.insert(0,(root,profile[0][1]-.002/sin(pitch)))
    ring = []
    for k in range(teeth):
        mid = k*step + phase
        ring.extend([(theta,mid-half) for theta,half in profile])
        ring.append((pitch+tip,mid))
        ring.extend([(theta,mid+half) for theta,half in reversed(profile)])
        ring.append((root,mid+step/2))
    vertices,faces=[],[]
    # Sección de cada generatriz con retorno a la brida de fijación.
    def xyz(x,r,ang):
        v=(r*cos(ang),x,r*sin(ang)) if not pinion else (x,r*cos(ang),r*sin(ang))
        return tuple(-c for c in v)
    for theta,angle in ring:
        inner,outer=.06814,.08885
        points=[(s*cos(theta),s*sin(theta)) for s in (inner,outer)]
        if pinion:
            points+=[(.090,.016),(.090,.003),(.065,.003),(.065,.011)]
        else:
            points+=[(.036,.086),(.036,.066)]
        vertices.extend(xyz(x,r,angle) for x,r in points)
    m=len(points)
    for i in range(len(ring)):
        j=(i+1)%len(ring)
        for k in range(m):
            l=(k+1)%m
            faces.append((i*m+k,j*m+k,j*m+l,i*m+l))
    return vertices,faces

def gear_mesh(pinion,**params):
    verts,faces=surface(pinion,**params)
    data=bpy.data.meshes.new('R35 / '+('Piñón 11' if pinion else 'Corona 43'))
    data.from_pydata(verts,[],faces)
    bm=bmesh.new()
    bm.from_mesh(data)
    bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
    if bm.calc_volume(signed=True)<0:
        bmesh.ops.reverse_faces(bm,faces=list(bm.faces))
    assert all(e.is_manifold and e.is_contiguous for e in bm.edges)
    bm.to_mesh(data)
    bm.free()
    data.update()
    return data

def apply(scene):
    for pinion,name in enumerate(('Crown wheel 43.001','Pinion 11.001')):
        obj=scene.objects[name]
        data=gear_mesh(pinion)
        # Las coordenadas están referidas al origen del padre. Conservar
        # el origen de edición original y no alterar los ejes animados.
        data.transform((obj.matrix_parent_inverse @ obj.matrix_basis).inverted())
        for mat in obj.data.materials:
            data.materials.append(mat)
        obj.data=data
        obj['R35'] = 'Perfil cónico de estudio 43/11, flancos de evolvente esférica, ángulo supuesto 25°'
