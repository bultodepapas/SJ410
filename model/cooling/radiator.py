"""Radiador de tubos y aletas. Medidas del núcleo y bocas de la ficha JR7003A."""
from math import pi
W,H,T=375,350,32
low,high=center.z-H/2,center.z+H/2
report['core_mm']=[W,H,T]
def solid(rings):
    v,f=strips(rings,False)
    n=len(rings[0])
    f.extend([tuple(range(n)),tuple(range(len(v)-n,len(v)))])
    return v,f

def prism(name,mat,group,profile,width,transform):
    return mesh(name,mat,group,*solid([[transform(x,y,z) for x,z in profile] for y in (-width/2,width/2)]))

def box(name,mat,group,x1,x2,y1,y2,z1,z2):
    return prism(name,mat,group,rect(x1,x2,z1,z2),y2-y1,lambda x,y,z:(x,y+(y1+y2)/2,z))

def rounded(a,b,z,r):
    return [(X+i*(a-r)+r*cos(k*pi/2+t*pi/8),j*(b-r)+r*sin(k*pi/2+t*pi/8),z)
        for k,(i,j) in enumerate([(1,1),(-1,1),(-1,-1),(1,-1)]) for t in range(5)]

# Hilera de tubos planos. Las aletas son cintas plegadas con espesor y dejan paso al aire en X.
count=39
pitch=(W-2)/(count-1)
for i in range(count):
    y=-W/2+1+i*pitch
    box('Tubo %02d'%(i+1),paint,'core',X-T/2,X+T/2,y-1,y+1,low,high)
    if i==count-1:continue
    rings=[]
    for j in range(161):
        z=low+.2+(H-.4)*j/160
        u=y+1.22+(j%2)*(pitch-2.44)
        rings.append([(X+dx,u+dy,z) for dx,dy in rect(-15,15,-.22,.22)])
    mesh('Aleta %02d'%(i+1),fins,'core',*solid(rings))

def drill(obj,axis,at,r,a,b):
    cutter=turn('Útil',paint,None,rect(0,r,a,b),48,at,axis)
    mod=obj.modifiers.new('Boca','BOOLEAN')
    mod.operation='DIFFERENCE'
    mod.solver='EXACT'
    mod.object=cutter
    bpy.context.view_layer.update()
    with bpy.context.temp_override(object=obj,active_object=obj):
        assert 'FINISHED' in bpy.ops.object.modifier_apply(modifier=mod.name)
    bpy.data.objects.remove(cutter,do_unlink=True)

for side,sgn,base,port_y in [('superior',1,high,150),('inferior',-1,low,146)]:
    def level(h):return base+sgn*h
    plate=mesh('Placa '+side,paint,'tanks',*solid([rounded(a,b,level(h),5) for a,b,h in
        [(21,190,0),(24,193,1),(24,193,4),(22,191,5)]]))
    # Fondo abierto contra la placa colectora. El perfil vuelve por la pared interna.
    tank=mesh('Depósito '+side,paint,'tanks',*strips([rounded(a,b,level(h),8) for a,b,h in
        [(21,189,5),(21,189,34),(20,185,37),(17,180,40),(17,177,42),
         (16,176,42),(16,176,40),(18,184,36),(19,187,33),(19,187,5)]]))
    roof=mesh('Lomo '+side,paint,'tanks',*solid([rounded(16,176,level(h),8) for h in (40,42)]))
    for j,y in enumerate((-132,-109,-78,-32,44,60,77,92),1):
        z=level(42)
        prism('Estampación %s %d'%(side,j),paint,'tanks',[(-15,z),(-11,z+sgn*2),(11,z+sgn*2),(15,z)],5,lambda x,t,z:(X+x,t+y,z))
    z=level(20)
    drill(tank,'X',(X,port_y,z),14,13,29)
    turn('Boca '+side,paint,'tanks',[(12,17),(14,17),(14,53),(14.8,54),(14.8,56),(14,57),(14,59),(12,59)],48,(X,port_y,z),'X')
    if sgn>0:drill(roof,'Z',(X,16,0),14,high+37,high+45)
    else:
        drill(tank,'X',(X,-109,z),6,14,27)
        turn('Grifo de vaciado',wire,'tanks',[(0,17),(6,17),(6,23),(9,23),(9,31),(6,31),(6,37),(0,37)],32,(X,-109,z),'X')
        turn('Pitorro de drenaje',paint,'tanks',rect(2.6,4,z-20,z-6),24,(X+28,-109,0))
        box('Llave de purga',paint,'tanks',X+37,X+40,-121,-97,z-2,z+2)
# El cuello queda desplazado hacia el lado de las mangueras, como en la foto del repuesto.
cap=(X,16,0)
neck=turn('Cuello de llenado',paint,'tanks',[(14,643),(17,643),(17,645),(16,645),(16,658),(19,658),(19,661),(14,661)],64,cap)
drill(neck,'Y',(X,16,652),4,-23,-10)
turn('Racor de rebose',wire,'tanks',rect(2.8,4,-43,-14),48,(X,16,652),'Y')
turn('Tapón de presión',steel,'tanks',[(0,661),(22,661),(23,662),(23,668),(20,670),(0,670)],64,cap)
turn('Disco del tapón',wire,'tanks',[(0,670),(16,670),(15,671),(0,671)],64,cap)
for sign in (-1,1):
    prism('Oreja de tapón '+str(sign),steel,'tanks',[(21,663),(30,663),(32,665),(30,669),(20,669)],14,lambda u,t,z:(X+t,16+sign*u,z))
# Alas laterales con pestañas plegadas. Retomar los dos apoyos de chasis de R39.
for sign in [-1,1]:
    side='izq' if sign<0 else 'der'
    plate=prism('Ala '+side,paint,'mounts',[(190,247),(232,247),(249,262),(249,283),(226,302),
        (226,350),(252,372),(252,551),(200,593),(190,593)],3,lambda y,t,z:(X-4+t,y*sign,z))
    for z in (380,542):drill(plate,'X',(X,239*sign,z),5,-15,-4)
    box('Canal '+side,paint,'mounts',X-19,X+19,*sorted([sign*187.5,sign*190]),low,high)
    for j,z in enumerate((281,365,559),1):
        prism('Nervio %s %d'%(side,j),paint,'mounts',[(190,0),(217,0),(190,6)],4,
              lambda y,t,h:(X-2.5+h,y*sign,z+t))
# El embudo rectangular se adapta al centro desplazado de la bomba y termina en una virola.
def contour(x,u,radius,inset=0):
    ring=[]
    for i in range(96):
        c,s=cos(tau*i/96),sin(tau*i/96)
        scale=max(abs(c),abs(s))
        y=(188-inset)*c/scale
        z=426+(174-inset)*s/scale
        ring.append((x,y*(1-u)+(80+radius*c)*u,z*(1-u)+(403+radius*s)*u))
    return ring
# Subdividir la transición mantiene separadas las diagonales trianguladas de ambas caras.
def transition(inset):
    return [contour(-281+70*k/10,k/10,170-inset,inset) for k in range(11)]
mesh('Deflector',rubber,'shroud',*strips(transition(0)+[
    contour(-158,1,170),contour(-156,1,172),contour(-152,1,172),contour(-152,1,167)
]+transition(3)[::-1]))
for sign in (-1,1):
    for z in (300,541):
        name=str(sign)+' '+str(z)
        box('Soporte '+name,paint,'mounts',-284,-281,*sorted([sign*185,sign*201]),z-9,z+9)
        turn('Tornillo '+name,steel,'mounts',[(0,-281),(5,-281),(5,-275),(0,-275)],6,(0,195*sign,z),'X')
