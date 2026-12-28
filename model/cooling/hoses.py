"""Curvas cúbicas en mm, con sección anular y abrazaderas."""
def hose(name,controls,inner,outer,group):
    path=[]
    for k in range(0,len(controls)-1,3):
        a,b,c,d=map(Vector,controls[k:k+4])
        for i in range(0 if not k else 1,17):
            t=i/16
            p=a*(1-t)**3+b*3*t*(1-t)**2+c*3*t*t*(1-t)+d*t**3
            h=((b-a)*(1-t)**2+(c-b)*2*t*(1-t)+(d-c)*t*t).normalized()
            path.append((p,h))
    u=Vector((0,0,1))
    rings=[]
    for p,h in path:
        u=(u-u.dot(h)*h).normalized()
        w=h.cross(u)
        rings.append((p,[u*cos(i*tau/32)+w*sin(i*tau/32) for i in range(32)]))
    return mesh(name,rubber,group,*strips([[p+r*v for v in axes]
        for r,seq in [(outer,rings),(inner,reversed(rings))] for p,axes in seq]))
hose('Manguito superior',[(-272,150,621),(-225,150,621),(-214,150,621),(-166,150,610),
    (-86,150,591),(-57,179,544),(-17,179,544),(9,179,544),(21,160,544),(21,135,544),
    (21,129,544),(21,121,544),(21,113,544)],14,17,'hoses')
hose('Manguito inferior',[(-272,146,231),(-257,146,231),(-249,146,231),(-239,150,231),
    (-201,165,231),(-175,238,246),(-128,258,257),(-53,290,275),(85,303,288),(105,259,330),
    (115,237,351),(111,199,373),(111,153,373),(111,137,373),(111,123,373),(111,113,373)],14,17,'hoses')
for j,(p,axis) in enumerate([((-257,150,621),'X'),((-257,146,231),'X'),((21,123,544),'Y'),((111,123,373),'Y')]):
    turn('Abrazadera '+str(j),steel,'hoses',rect(17,18,-4,4),48,p,axis)
    x,y,z=p
    turn('Sinfín '+str(j),wire,'hoses',[(0,-7),(3,-7),(3,6),(4,6),(4,8),(0,8)],12,
         (x,y,z+20),'Y' if axis=='X' else 'X')
hose('Rebose',[(-300,-20,652),(-300,-135,652),(-299,-207,641),(-299,-279,640),
    (-299,-315,639.5),(-299,-327,628),(-299,-327,608)],4,6,'recovery')
turn('Collar de rebose',steel,'recovery',rect(6,7,-26,-21),32,(X,0,652),'Y')
# Placa en dos mitades entre los brazos del vaso y las dos caras del ala izquierda.
box('Puente delantero del vaso',paint,'recovery',-342,-305.5,-251,-248,392,415)
box('Puente trasero del vaso',paint,'recovery',-302.5,-256,-251,-248,392,415)

# Separar la brida de agua del puerto de admisión y conservar las fijaciones en bloque.
raised=['Water outlet flange','Hose flange ear','Hose flange ear.001','Washer.556',
        'Washer.557','Hex fastener.556','Hex fastener.557']
for n in raised:
    assert not S[n].parent and not S[n].animation_data
    S[n].location.z+=.023
report['shift_z_mm']={n:23 for n in raised}
for name,x,z in [('superior',21,544),('inferior',111,373)]:
    turn('Racor '+name,wire,'hoses',[(11,105),(14,105),(14,131),(11,131)],48,(x,0,z),'Y')
