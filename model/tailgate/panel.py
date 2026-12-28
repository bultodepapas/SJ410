"""Chapa de doble pared con embutición, canto vuelto y pasos de servicio."""
X=Vector((1,0,0))
graphite=material('Guarnecido',(.024,.028,.033),0,.58)
chrome=material('Cromado',(.61,.62,.59),.85,.22)
def point(y,z,x=2582):return Vector((x,y,z))

def ring(x,y,z,w,h,r):
    return [point(y+u*(w/2-r)+r*cos(t),z+v*(h/2-r)+r*sin(t),x)
            for j,(u,v) in enumerate(((1,1),(-1,1),(-1,-1),(1,-1)))
            for t in [(j+i/8)*pi/2 for i in range(9)]]

def closed(rings):
    verts,faces=strips(rings,False)
    faces.extend([tuple(range(36)),tuple(range(len(verts)-36,len(verts)))])
    return verts,faces

def block(name,mat,x,end,y,z,w,h,r,b=0,group='gate'):
    levels=[(x+b,0),(end-b,0)]
    if b:levels=[(x,b),*levels,(end,b)]
    return mesh(name,mat,group,*closed([ring(t,y,z,w-2*i,h-2*i,r-i) for t,i in levels]))

def radial(name,mat,p,profile,group='gate',n=48):
    return mesh(name,mat,group,*turn(p,X,profile,n))

def hole(y,z,r,start=2550,end=2600):
    return bore(point(y,z,0),X,r,start,end)

def slot(a,b,y,z,w,h,r):
    return closed([ring(x,y,z,w,h,r) for x in (a,b)])

# Perfil continuo. Cada anillo siguiente cambia la profundidad de la estampación.
front=[(2582,22,508,928,174,10),(2582,22,508,940,186,14),
       (2581,22,508,947,193,16),(2576,22,508,961,207,19),(2575,22,508,968,214,21),
       (2575,22,508,979,225,24),(2576,22,508,986,232,26),(2581,22,508,998,244,29),
       (2582,22,508,1005,251,31),(2582,0,509,1169,353,13)]
returns=[(2581,0,509,1175,359,15),(2578,0,509,1178,362,16),(2562,0,509,1178,362,16),
         (2559,0,509,1176,360,15),(2558,0,509,1172,356,13),(2558,0,509,1140,324,11),
         (2559.1,0,509,1140,324,11),(2559.1,0,509,1171,355,13),(2560,0,509,1174,358,14),
         (2562,0,509,1175.8,359.8,15),(2578,0,509,1175.8,359.8,15),(2580,0,509,1173,357,14)]
back=[(x-1.1,y,z,w,h,r) for x,y,z,w,h,r in reversed(front)]
outer=mesh('Piel estampada',black,'gate',*closed([ring(*row) for row in front+returns+back]))
baseholes=[(y,z) for y in (46,270) for z in (478,652)]
hingeholes=[(577,z+off) for z in (414,620) for off in (-14.8,14.8)]+[(549,z) for z in (414,620)]
fixings=[(y,z) for y in (-539,5,337) for z in (390,628)]+[(540,510)]
subtract(outer,[hole(y,z,4.55) for y,z in baseholes+hingeholes]+
         [hole(-509,411,12.3),hole(-536,592,4),hole(-536,448,4),slot(2570,2590,-517,554,15,37,4)])

# Contrachapa con huecos de acceso y grapas independientes.
inner=block('Contrachapa',black,2560,2561.2,0,509,1168,352,13)
subtract(inner,[slot(2556,2565,y,507,259,163,24) for y in (-251,72,394)]+
         [slot(2556,2565,-467,568,111,83,12)]+[hole(y,z,4.2,2555,2565) for y,z in fixings])
trim=block('Panel interior',graphite,2549,2559.9,0,509,1136,310,19,2)
subtract(trim,[slot(2540,2563,-467,568,101,73,11)]+[hole(y,z,4.1,2540,2563) for y,z in fixings])
for i,(y,z) in enumerate(fixings):
    radial('Grapa %02d'%(i+1),rubber,point(y,z,2549),
           [(0,-4),(4,-3.8),(7.5,-2.5),(9,-1.2),(9,-.1),(3.85,-.1),(3.85,14),(2,17),(0,17)])
for i,z in enumerate((414,620)):
    for j,(y,h) in enumerate((p for p in hingeholes if abs(p[1]-z)<20)):
        radial('Casquillo de bisagra %d.%d'%(i,j),steel,point(y,h),[(3.3,-16),(5.8,-16),(5.8,-1.2),(4.2,-1.2),(4.2,-.05),(3.3,-.05)])
