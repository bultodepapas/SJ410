"""Herrajes representativos. El montaje conserva los pies y los taladros del modelo."""
def profile_x(label,x0,x1,y,section,mat,r):
    return loft(part(label),[[(x,y+u,z) for u,z in section] for x in (x0,x1)],
        mat,smooth=False,bevel=r)

def runner(y,tag):
    # Canal exterior, pista, corredera y alas bajo la banqueta.
    base=[(-16,277),(16,277),(16,296),(8,296),(8,292),(12,292),
          (12,281),(-12,281),(-12,292),(-8,292),(-8,296),(-16,296)]
    profile_x('Carril '+tag,881,1319,y,base,paint,.9)
    profile_x('Patín '+tag,901,1303,y,[(-10,283),(10,283),(10,290),(6,290),
              (6,301),(-6,301),(-6,290),(-10,290)],steel,.6)
    profile_x('Carro '+tag,911,1292,y,[(-15,300),(15,300),(15,317),(-15,317)],paint,1.6)
    for j,xc in enumerate((902,1298)):
        # El apoyo delantero cae entre dos nervios de la alfombrilla al extraerla.
        # Se conservan los centros de los carriles y sus anclajes.
        z=274.5 if not j else 271.5
        offset=(4 if tag=='1' else 9) if not j else 0
        center=y-offset*(1 if y>0 else -1)
        a=16 if j else (9 if tag=='1' else 6)
        section=[(-a,z),(a,z),(a,277),(-a,277)]
        profile_x('Apoyo '+tag+str(j),xc-16,xc+16,center,section,paint,.6)
    # Boca de la guía y topes remachados.
    for j,x in enumerate((896,1308)):
        turned(part('Tope '+tag+str(j)),(x,y,286),(0,1,0),
               [(-18,4),(-16,4),(-15.9,2.6),(15.9,2.6),(16,4),(18,4)],steel,16,.35)

def joint(x,y,z,sign,tag,mat=paint,outer=7):
    return turned(part(tag),(x,y,z),(0,sign,0),
         [(0,outer),(1.7,outer),(2,outer*.72),(4,outer*.72)],mat,24,.45)

def recliner(sign):
    # Vista exterior de la palanca y de su tapa. Caras interiores independientes.
    def plate(tag,poly,lo,hi,mat=paint,r=1.0):
        return prism(part(tag),poly,sign*lo,sign*hi,mat,r)
    def wheel(tag,x,z,profile,mat):
        return turned(part(tag),(x,0,z),(0,sign,0),profile,mat,40,.55)
    plate('Escuadra',[(1174,350),(1180,335),(1327,335),(1341,346),(1343,418),
       (1337,444),(1323,460),(1299,467),(1279,461),(1261,442),(1232,398),
       (1184,367)],598,603)
    plate('Brazo del respaldo',[(1270,426),(1282,578),(1319,586),(1329,430),
       (1317,410),(1290,408)],596,600)
    wheel('Eje',1300,427,[(584,12),(608,12)],steel)
    for j,(x,z) in enumerate(((1194,353),(1321,354))):
        wheel('Separador '+str(j),x,z,[(584,10),(598,10)],paint)
        joint(x,sign*603,z,sign,'Remache '+str(j),zinc)
    plate('Palanca',[(1123,435),(1152,431),(1191,416),(1249,394),(1259,399),
        (1252,411),(1197,427),(1155,445),(1123,449)],606,611,paint,1.6)
    plate('Empuñadura',[(1096,439),(1101,431),(1128,430),(1167,424),(1174,441),
        (1133,453),(1107,457),(1099,451)],610,620,satin,3.4)
    for i in range(5):
        x=1110+i*10
        z=444-(x-1110)*.175
        cord(part('Nervio '+str(i)),[(x-1,sign*620,z-6),(x+1,sign*620,z+6)],satin,.89)
    plate('Sector',[(1229,363),(1243,405),(1275,438),(1313,436),(1330,411),
        (1330,363),(1317,349),(1296,346)],603,607,zinc,1.2)
    wheel('Trinquete',1243,391,[(604,14),(609,14)],paint)
    joint(1243,sign*609,391,sign,'Bulón',steel,6)
    # Dos resortes en el interior de la tapa. Espiral plana y muelle de retorno.
    cord(part('Espiral'),[(1300+(6+.64*t)*cos(t),sign*610,427+(6+.64*t)*sin(t))
           for t in lin(0,9*pi,256)],steel,1.7)
    cord(part('Muelle'),[(1227+76*t,sign*(610.6+3.15*sin(tau*19*t)),357-5*t+3.3*cos(tau*19*t))
           for t in lin(0,1,247)],steel,.94)
    for i,x in enumerate((1225,1305)):
        z=357-5*i
        wheel('Pasador muelle '+str(i),x,z,[(599,3),(610.5,3),(611,4),(612,4)],zinc)
    wheel('Pasador espiral',1277,427,[(603,2.5),(612,2.5)],zinc)
    wheel('Retén espiral',1300,427,[(606,6),(612,6),(613,4.7)],zinc)
    # Nervadura de contorno de la tapa en forma de gota y avellanado del tornillo.
    shape=[(1173,357),(1175,346),(1182,337),(1196,332),(1211,333),(1221,339),
           (1296,333),(1307,330),(1329,333),(1342,345),(1346,359),(1347,420)]
    shape+=[(1300+47*cos(t),421+49*sin(t)) for t in lin(.05,2.62,24)]
    shape.extend([(1244,422),(1221,394),(1188,378),(1178,369)])
    plate('Tapa',shape,614.5,617.8,satin,1.55)
    # Pared perimetral hueca, abierta en la salida de la palanca.
    rim=shape[-3:]+shape[:len(shape)-3]
    rings=[]
    for i,(x,z) in enumerate(rim):
        dx,dz=1294-x,393-z
        scale=2.9/sqrt(dx*dx+dz*dz)
        rings.append([(x,sign*603.5,z),(x,sign*615.5,z),
          (x+dx*scale,sign*615.5,z+dz*scale),(x+dx*scale,sign*603.5,z+dz*scale)])
    loft(part('Faldón de tapa'),rings,satin,smooth=False,bevel=.62)
    wheel('Resalte',1300,427,[(617,39),(618.4,38),(619.3,35),(619.6,33)],satin)
    wheel('Rebaje',1300,405,[(619.4,7),(620.0,7)],shadow)
    wheel('Tornillo',1300,405,[(619.9,4.7),(620.6,4.5),(620.85,3.4)],steel)
    for i,(dx,dz) in enumerate(((3,0),(0,3))):
        cord(part('Ranura '+str(i)),[(1300-dx,sign*620.85,405-dz),(1300+dx,sign*620.85,405+dz)],shadow,.58)
    wheel('Pivote interior',1300,421,[(200,17),(205,20),(230,20)],paint)
    wheel('Tapón interior',1300,421,[(198.5,12),(201,13)],satin)
for side,f in [('I',-1),('D',1)]:
    runner(f*280,'1')
    runner(f*544,'2')
    recliner(f)
    # Los dos brazos de la barra actúan sobre los extremos de las guías.
    profile=[(893,280),(833,280)]+[(833-26*sin(t),306-26*cos(t)) for t in lin(0,pi/2,14)[1:]]
    profile+=[(807,518)]
    profile+=[(833-26*cos(t),518+26*sin(t)) for t in lin(0,pi/2,14)[1:]]
    profile+=[(893,544)]
    cord(part('Barra corredera'),[(x,y*f,291) for x,y in profile],steel,4.5)
side='T'
for k,f in enumerate((-1,1)):
    # Bisagras laterales de la banca. Mantener el mecanismo por debajo del retorno lateral.
    prism(part('Bisagra '+str(k)),[(2117,498),(2130,480),(2193,483),(2218,504),
       (2227,560),(2221,583),(2186,587),(2171,567),(2156,540)],f*368,f*375,paint,3)
    turned(part('Perno '+str(k)),(2194,0,570),(0,f,0),[(308,10),(372,10),(373,16),(382,16)],steel,24,1)
    joint(2194,f*382,570,f,'Tapón '+str(k),satin,15)
    joint(2141,f*375,505,f,'Anclaje '+str(k),steel,10)
    cord(part('Asa '+str(k)),[(2222,f*371,518),(2231,f*371,527),(2240,f*371,528),
           (2253,f*371,526),(2256,f*371,521),(2256,f*371,511),(2251,f*371,507),
           (2241,f*371,507),(2231,f*371,513),(2222,f*371,518),(2203,f*371,507)],steel,2.65)
