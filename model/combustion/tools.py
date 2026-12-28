def material(label,color,metal,rough):
    m=bpy.data.materials.new('R47 · '+label)
    m.use_nodes=True
    m.diffuse_color=(*color,1)
    m.metallic=metal
    m.roughness=rough
    bs=m.node_tree.nodes.get('Principled BSDF')
    for k,v in [('Base Color',m.diffuse_color),('Metallic',metal),('Roughness',rough)]:
        bs.inputs[k].default_value=v
    return m

zinc=material('Zinc',(.49,.5,.48),.76,.31)
alloy=material('Aluminio fundido',(.29,.30,.29),.64,.4)
steel=material('Acero pulido',(.66,.69,.72),.88,.21)
brass=material('Latón',(.74,.405,.105),.8,.26)
copper=material('Cobre',(.55,.18,.062),.78,.32)
dark=material('Acero fosfatado',(.08,.092,.108),.73,.36)
ceramic=material('Alúmina',(.88,.87,.795),.04,.18)
rubber=material('Caucho',(.023,.026,.031),.03,.53)
poly=material('Flotador',(.81,.55,.21),.05,.43)
Y=Matrix.Rotation(-pi/2,4,'X')
Z=Vector((0,0,1))
def rot(a):
    return Matrix.Rotation(a,4,'X')
def align(v):
    return Z.rotation_difference(Vector(v).normalized()).to_matrix().to_4x4()
def ring(r,R,a,b,n=48,M=I):
    return lathe([(r,a),(R,a),(R,b),(r,b)],n,M)

def hose(points,r,n=12,inner=0):
    path=[Vector(p) for p in points]
    rows=[]
    u=None
    for i,p in enumerate(path):
        h=(path[min(i+1,len(path)-1)]-path[max(0,i-1)]).normalized()
        u=h.orthogonal().normalized() if u is None else (u-h*u.dot(h)).normalized()
        v=h.cross(u)
        rows.append((p,[u*cos(tau*k/n)+v*sin(tau*k/n) for k in range(n)]))
    result=[[p+r*w for w in axes] for p,axes in rows]
    if inner:result.extend([[p+inner*w for w in axes] for p,axes in reversed(rows)])
    return sweep(result,bool(inner))

def cubic(points):
    path=[]
    for j in range(0,len(points)-1,3):
        a,b,c,d=map(Vector,points[j:j+4])
        for k in range(0 if j==0 else 1,19):
            t=k/18
            path.append(a*(1-t)**3+b*3*t*(1-t)**2+c*3*t*t*(1-t)+d*t**3)
    return path

def helix(radius,z,height,turns,wire):
    n=int(turns*40)
    return hose([(radius*cos(tau*turns*i/n),radius*sin(tau*turns*i/n),z+height*i/n)
                 for i in range(n+1)],wire,10)

# La transformación local expresa el eje real de cada placa móvil.
components={}
def add(group,label,m,mat,M=I,driver=None):
    assert label not in components
    finish(m,label)
    m.name='R47 · '+label
    m.materials.clear()
    m.materials.append(mat)
    m.transform(Matrix.Scale(.001,4))
    components[label]=(group,m,M,driver)
    report['parts'][label]=dict(group=group,faces=len(m.polygons),driver=driver)
    return m
def matrix(M):
    return Matrix.Translation(M.translation*.001)@M.to_3x3().to_4x4()
def drill(obj,cutters):
    # Cortar en coordenadas del mundo en una copia de los datos base de la pieza.
    T=Matrix.Scale(1000,4)@obj.matrix_basis
    assert not obj.parent and obj.type=='MESH'
    # Conservar el redondeo y las normales del original antes de perforar.
    # Biselar el resultado afectaría también a las paredes de los nuevos pozos.
    if obj.modifiers:
        assert all(mod.type in {'BEVEL','WEIGHTED_NORMAL'} for mod in obj.modifiers),obj.name
        tool=obj.copy()
        work.collection.objects.link(tool)
        graph=bpy.context.evaluated_depsgraph_get()
        m=bpy.data.meshes.new_from_object(tool.evaluated_get(graph))
        bpy.data.objects.remove(tool,do_unlink=True)
        report.setdefault('profiles',[]).append(obj.name)
    else:
        m=obj.data.copy()
    m.transform(T)
    for cutter in cutters:m=machine(m,cutter)
    m.transform(T.inverted())
    m.name='R47 · '+obj.name
    obj.data=m
    obj.modifiers.clear()
    report['machined'].append(obj.name)
def retire(name):
    o=S[name]
    assert not o.children and not o.animation_data and not o.parent
    report['removed'].append(name)
    bpy.data.objects.remove(o,do_unlink=True)
def mounted(label,coords,col,suffix=''):
    group,m,M,driver=components[label]
    name='R47 / '+label+suffix
    obj=bpy.data.objects.new(name,m)
    col.objects.link(obj)
    obj.matrix_basis=matrix(coords@M@pose(driver,1))
    assert obj.name==name
    report['physical'][name]={'object':name,'group':group}
    return obj
