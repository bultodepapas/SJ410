brass=material('Latón',(.56,.32,.096),.77,.29)
ivory=material('Poliamida',(.62,.57,.39),.07,.48)
red=material('Positivo',(.46,.008,.012),.04,.45)
white=material('Blanco amarillo',(.77,.64,.23),0,.5)
blue=material('Señal',(.025,.15,.43),0,.44)
orange=material('Testigo',(.75,.23,.025),0,.44)
green=material('Masa de carrocería',(.027,.15,.087),0,.58)
X=Vector((1,0,0))
Z=Vector((0,0,1))
def box(n,mat,p,size,g='front',bevel=.7):
    v=[tuple(x+s*(.5 if i>>j&1 else -.5) for j,(x,s) in enumerate(zip(p,size))) for i in range(8)]
    f=[(0,1,3,2),(4,6,7,5),(0,4,5,1),(1,5,7,3),(3,7,6,2),(2,6,4,0)]
    o=mesh(n,mat,g,v,f)
    if bevel:
        mod=o.modifiers.new('Radio de canto','BEVEL')
        mod.width=min(bevel,min(size)*.25)*.001
        mod.segments=3
        mod.harden_normals=True
    return o

def rounded(nodes,r=12):
    p=list(map(Vector,nodes))
    result=[p[0]]
    for a,b,c in zip(p,p[1:],p[2:]):
        d=min(r,(a-b).length*.42,(c-b).length*.42)
        u=b+(a-b).normalized()*d
        v=b+(c-b).normalized()*d
        for i in range(7):
            t=i/6
            result.append(u*(1-t)**2+2*t*(1-t)*b+t*t*v)
    result.append(p[-1])
    return [q for i,q in enumerate(result) if not i or (q-result[i-1]).length>.001]

def cable(n,mat,r,nodes,g='front',bend=12):
    points=rounded(nodes,bend)
    data=bpy.data.curves.new(revision+' / '+n,'CURVE')
    data.dimensions='3D'
    data.bevel_depth=r*.001
    data.bevel_resolution=2
    data.use_fill_caps=True
    spline=data.splines.new('POLY')
    spline.points.add(len(points)-1)
    for v,p in zip(spline.points,points):v.co=(*(.001*p),1)
    data.materials.append(mat)
    o=bpy.data.objects.new(data.name,data)
    bench.collection.objects.link(o)
    if g:members[n]=(o.name,g)
    return o
