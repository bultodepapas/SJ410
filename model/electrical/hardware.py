"""Piezas instaladas. Los conductores internos de las fundas se desglosan en la escena 14."""
brass=material('Latón',(.56,.32,.096),.77,.29)
ivory=material('Poliamida',(.62,.57,.39),.07,.48)
red=material('Positivo',(.46,.008,.012),.04,.45)
white=material('Blanco amarillo',(.77,.64,.23),0,.5)
blue=material('Señal',(.025,.15,.43),0,.44)
orange=material('Testigo',(.75,.23,.025),0,.44)
green=material('Masa de carrocería',(.027,.15,.087),0,.58)
X=Vector((1,0,0))
Z=Vector((0,0,1))
def box(n,mat,p,size,g='engine',bevel=.7):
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

def cable(n,mat,r,nodes,g='engine',bend=12):
    points=rounded(nodes,bend)
    data=bpy.data.curves.new('R43 / '+n,'CURVE')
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

# Posiciones funcionales en orden del esquema 21-14 del Samurai, sin asignar pines OEM.
fuses=[('HR',10,'W/R'),('HL',10,'W/Bl'),('HORN',10,'W'),('STOP',10,'G'),
       ('HAZ',10,'W/G'),('ACCF',15,'W/B'),('IGF',15,'B/W'),('FAN',15,'Lg'),
       ('DEF',15,'Y/G'),('WIP',15,'Y/Bl'),('TURN',10,'Y'),('ILL',5,'R/Y'),
       ('PR',5,'R/G'),('PL',5,'R/Bl')]
colors={5:material('5 A',(.29,.122,.041),0,.42),10:red,15:blue}
fusePos={}
box('Caja de 14 vías',rubber,(516,-551,423),(24,135,61),'cabin',3)
box('Oreja superior',paint,(502.5,-535,456),(5,42,14),'cabin')
box('Conector del mazo',ivory,(518,-535,456),(16,25,9),'cabin')
cable('Entrada de caja',rubber,4,[(518,-535,460),(518,-550,466),(517,-546,469)],'cabin')
for i,(key,amps,color) in enumerate(fuses):
    y=-605+18*(i%7)
    z=437-28*(i//7)
    fusePos[key]=(535,y,z)
    for j in (-1,1):
        box('Lámina '+key+str(j),brass,(530,y,z+5*j),(6,2,4),'cabin',.25)
    o=box('Fusible '+key,colors[amps],fusePos[key],(9,10,19),'cabin',1)
    o['A de referencia']=amps
    o['Salida']=color
    box('Ventana '+key,ivory,(539.6,y,z),(1,5,10),'cabin',.2)

# Empalme del lado protegido a la ficha de mamparo X02. El otro borne alimenta el motor de arranque directamente.
cable('Salida W-Y',white,2.9,[(377,232,463),(390,229,462),(408,236,453),(423,252,443),(436,272,439)])
box('Derivación protegida',rubber,(383,232,463),(9,11,12))
# Retorno independiente al espárrago de carrocería derecho.
cable('Negativo a mamparo',rubber,3.4,[(346,440,677),(354,443,690),(387,443,690),(415,451,670),(424,465,656),(440,466,652.8)])
mesh('Anillo de masa',steel,'engine',*turn(Vector((443,466,660)),X,[(3.2,-3),(9,-3),(9,0),(3.2,0)]))
mesh('Espárrago de masa',steel,'engine',*turn(Vector((443,466,660)),X,[(0,-11),(3,-11),(3,2),(0,2)]))
mesh('Tuerca de masa',steel,'engine',*turn(Vector((443,466,660)),X,[(3.2,-9),(-6.3,-9),(-6.3,-3),(3.2,-3)]))

# Regulador integrado. IG y L van separados del borne de carga B.
box('Conector IG-L',green,(88,181,307),(17,21,13))
for i,(n,y,m) in enumerate([('IG alternador',176,white),('L alternador',186,orange)]):
    box('Retén '+n,rubber,(98,y,307),(5,6,6))
    cable(n,m,1.36,[(100,y,307),(122,y,307),(147,195+i*5,314+i*5),(163,229+i*5,323+i*5),
          (183,254+i*5,313+i*4),(238,249+i*5,317),(275,236+i*4,338),(310,221+i*4,375),
          (320,224+i*5,406),(353,242+i*5,419),(385,254+i*5,421),(421,273+i*5,420),(438,273+i*5,431)])
# Bobina separada con dos bornes de baja y terminal central de alta ya presente.
for s,n in [(-1,'15'),(1,'1')]:
    p=Vector((391+s*17,-216,508))
    mesh('Borne '+n,brass,'engine',*turn(p,Z,[(0,-4),(3.2,-4),(3.2,10),(0,10)]))
    mesh('Tuerca '+n,steel,'engine',*turn(p,Z,[(3.3,3),(-5.6,3),(-5.6,8),(3.3,8)]))
    mesh('Ojal '+n,brass,'engine',*turn(p,Z,[(3.3,.5),(6,.5),(6,3),(3.3,3)]))
box('Ficha del distribuidor',ivory,(412,-48,551),(19,15,14))
cable('Primario 1',blue,1.58,[(413,-216,511),(425,-206,512),(429,-185,513),(430,-158,536),(426,-86,545),(417,-54,550)])
cable('Primario 15',white,1.58,[(369,-216,511),(361,-224,520),(365,-241,568),(381,-256,626),(408,-280,677),(427,-294,694)])
cable('Positivo del módulo',white,1.38,[(374,-211,511),(380,-192,513),(394,-173,512),(415,-137,542),(413,-89,553),(408,-54,554)])
# El extremo libre de la funda roja termina en una unión desmontable del ramal de faros.
box('Conector frontal izquierdo',rubber,(-246,-538,593),(25,26,25),bevel=3)
box('Retén de faros',ivory,(-256,-538,593),(7,27,26),bevel=1.2)

for n,(name,g) in members.items():
    o=bench.objects[name]
    for col in cols[g]:col.objects.link(o)
    report['physical'][n]=dict(object=name,system=g)
bench.frame_set(31)
