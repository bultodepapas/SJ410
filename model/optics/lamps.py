"""R44 · Exploradoras sobre la defensa y conexión desmontable de cada faro."""
import re
report=dict(removed=[],physical={},measurements={},channels={})
collection=S['Optics R30 / steel bucket'].users_collection[0]
# Sustituir únicamente las dos ópticas que salen en el frente del vehículo.
for o in list(S):
    m=re.fullmatch(r'R17 / (Faceted well|Die encapsulant|4.5 mm LED)\.(\d+)',o.name)
    if (m and int(m[2]) in (*range(6,12),*range(18,24))) or o.name in ['Auxiliary housing.001','Auxiliary housing.003']:
        report['removed'].append(o.name)
        bpy.data.objects.remove(o,do_unlink=True)
assert len(report['removed'])==38
alloy=material('Fundición negra',(.028,.033,.039),.65,.35)
polish=material('Aluminio óptico',(.81,.82,.84),.86,.19)
ceramic=material('Cerámica',(.68,.73,.75),.13,.32)
drl=material('Difusor blanco',(.92,.94,.95),.06,.26)
led=material('Diodo de defensa',(.92,.82,.53),.03,.29)
connector=material('Enchufe verde',(.014,.119,.079),.1,.44)
amber=material('Estanqueidad',(.52,.063,.012),.03,.58)
def disk(n,p,m,r1,r2,a,b,d=X):
    return mesh(n,m,'front',*turn(Vector(p),d,[(r1,a),(r2,a),(r2,b),(r1,b)]))
def block(n,p,m,size,r=1):
    return box(n,m,p,size,bevel=r)
def terminal(n,p,axis,r,mat,length):
    return disk(n,p,mat,0,r,0,length,axis)
def socket(side,sign):
    # Posición del fondo de la cazoleta R30, sin interpretar el mazo del Q como OEM.
    y=535*sign
    p=Vector((-412,y,492))
    mesh('Guardapolvo '+side,rubber,'front',*turn(p,X,[(11,-5),(16,-5),(24,-9),(33,-9),(35,-6),(34,-3),(32.6,-3),(32.6,-.4),(34,-.4),(34,.8),(29,1),(24,-4),(18,-1),(11,0)]))
    mesh('Pasacables '+side,rubber,'front',*turn(p,X,
         [(4,-4),(12,-4),(14,-2),(14,2),(12,3),(9,3),(7,8),(6,9),(4,9)]))
    cable('Funda de faro '+side,rubber,4.2,[p,( -393,y,492),(-376,y,500),(-362,y,508)],bend=22)
    for j,m in enumerate((white,blue,red)):
        a=(j-1)*5.5
        cable('Faro '+side+' vía '+str(j+1),m,1.44,[(-363,y+a*.58,508),(-353,y+a,515),(-350,y+a,524)])
    block('Cuerpo H4 '+side,(-350,y,532),connector,(20,26,17),2)
    block('Reborde H4 '+side,(-350,y,540),green,(22,28,3),1)
    for j,(x,dy,w,h) in enumerate([(-346,-8,.85,6.3),(-346,8,.85,6.3),(-356,0,6.3,.85)]):
        block('Pala H4 '+side+' '+str(j+1),(x,y+dy,546),brass,(w,h,12),.2)
    # Hilo del aro independiente de las tres palas del proyector.
    cable('Derivación del aro '+side,red,1.24,[(-391,y+sign*2,493),(-377,y+sign*16,507),
          (-364,y+sign*24,523),(-358,y+sign*24,537)])
    mesh('Aislante del aro '+side,ivory,'front',*turn(Vector((-358,y+sign*24,537)),Z,
         [(1.2,-1),(2.6,-1),(2.6,5),(3.8,7),(3.8,19),(3.2,19),(3.2,8),(1.2,6)]))
    terminal('Pin del aro '+side,(-358,y+sign*24,538),Z,1.54,brass,15)
    for j in [-1,1]:
        # Doble guía corta que flanquea los proyectores, dentro del halo R30.
        x=-512.7
        c=y+j*63
        cable('Guía lateral '+side+str(j),drl,2.15,[(x,c-j*3,471),(x,c,480),(x,c,504),(x,c-j*3,513)],bend=10)
        for z in (471,513):
            disk('Anclaje de guía '+side+str(j)+' '+str(z),(x,c-j*3,z),paint,0,2.5,0,6)
            block('Lengüeta '+side+str(j)+' '+str(z),(-507.8,c+j*.5,z),paint,(2.2,9,4),.6)
def flood(side,s):
    y=s*121
    # Cuerpo central, orejas laterales y disipador de lamas de distinta profundidad.
    block('Fundición '+side,(-700,y,422),alloy,(26,86,74),4)
    for j in [-1,1]:
        c=y+j*45
        # Sección arqueada sobre el perfil de referencia, extruida en Y.
        verts=[]
        for off in (-3,3):
            verts.append((-713,c+off,385))
            verts += [(-697+31*cos(t),c+off,422+39*sin(t)) for t in [-pi/2+pi*i/24 for i in range(25)]]
            verts.append((-713,c+off,459))
        N=len(verts)//2
        faces=[list(range(N)),list(range(N,N*2))]
        faces.extend((i,(i+1)%N,(i+1)%N+N,i+N) for i in range(N))
        ob=mesh('Mejilla '+side+str(j),paint,'front',verts,faces)
        bevel=ob.modifiers.new('Canto redondo','BEVEL')
        bevel.width=.0007
        bevel.segments=3
        for k in [-1,1]:
            terminal('Tornillo '+side+str(j)+' '+str(k),(-698,c+j*2.5,422+k*26),Vector((0,j,0)),3.35,steel,2)
    for i in range(-4,5):
        length=21-.62*i*i
        if i==-4:
            for j in (-1,1):
                block('Aleta partida '+side+str(j),(-687.5+length/2,y+28*j,422+i*7.4),alloy,(length,26,2.4),.52)
        else:block('Aleta '+side+str(i),(-687.5+length/2,y,422+i*7.4),alloy,(length,82,2.4),.52)
    block('Talón '+side,(-680,y,391),paint,(20,26,10))
    # 6 × 3 reflectores, hipótesis según los dos primeros planos del propietario.
    for row in range(3):
        for col in range(6):
            suffix=side+' '+str(row+1)+'-'+str(col+1)
            p=Vector((-718,y+(col-2.5)*10.54,422+(row-1)*13.8))
            profile=[(1.95,-.1),(2.6,-.1),(5.05,8.85),(5.05,10.0),(4.8,10.0),
                     (4.65,8.5),(4.26,6),(3.55,3.4),(2.9,2),(1.95,1)]
            v,f=turn(p,-X,profile,20)
            mesh('Copa '+suffix,polish,'front',[(x,b,p.z+(z-p.z)*1.27) for x,b,z in v],f)
            terminal('LED '+suffix,p+X*.1,-X,1.86,led,1.7)
    # Salida inferior independiente del soporte central, con alivio de tracción.
    p=Vector((-696,y-s*28,385))
    mesh('Prensaestopa '+side,rubber,'front',*turn(p,-Z,
         [(3.1,-1),(7,-1),(-7.4,1),(-7.4,4),(5,4),(5,8),(4,10),(3.1,10)]))
    cable('Latiguillo '+side,rubber,3.2,[p,(-696,y-s*28,369),(-682,s*78,367),(-628,s*77,373),
           (-597,s*68,378),(-573,s*48,378),(-562,s*32,378)],bend=14)
    block('Conector auxiliar '+side,(-562,s*23,378),paint,(18,19,14),1.8)
    block('Empaque auxiliar '+side,(-562,s*13,378),amber,(15,2.5,12))
    block('Pestaña auxiliar '+side,(-562,s*22,386),rubber,(8,12,2.5))
for side,s in [('I',-1),('D',1)]:
    flood(side,s)
    socket(side,s)
block('Zócalo desmontable',(-562,0,378),rubber,(21,24,16),2)
block('Pie del zócalo',(-562,0,365.7),paint,(16,23,9))
bench.frame_set(31)
for n,(key,g) in members.items():
    o=bench.objects[key]
    collection.objects.link(o)
    item=dict(object=key,system=g)
    if o.type=='MESH':
        item.update(inspect(o))
        assert not item['bad'] and item['volume_mm3']>0,(n,item)
    report['physical'][n]=item
report['measurements']=dict(flood_width_mm=96,flood_depth_mm=66.5,flood_height_mm=78,reflectors_each=18,
                            fins_each=9,centres_mm=242,headlight_spacing_mm=1070)
bench.frame_set(31)
