"""Esquema espacial. Solo se comparte un nodo si hay continuidad eléctrica.
Las rutas definen las conexiones a través de contactos y cargas según su estado.
"""
context=['Battery / 12V 35Ah','Battery lid','Battery clamp','Battery clamp.001','Terminal tail','Terminal tail.001',
    'Starter barrel','Starter barrel.001','Starter copper stud','Alternator housing','Generator copper stud',
    'Ignition coil','Distributor tower','Main link socket','Ignition loom plug','R26 / Driver / terminal block',
    'Starter sleeve','Generator sleeve','R16 / Firewall stud.002','Sender cover']
for name in context:link(S[name])
bench.frame_set(31)
nodes={}
edges={}
routes=[]
def node(key,label,x,y,z):
    assert key not in nodes,key
    nodes[key]=dict(label=label,p=[x,y,z])
    return key
def at(k):return nodes[k]['p']
def origin(n):
    ob=S[n]
    link(ob)
    bench.frame_set(31)
    s=ob.data.splines[0]
    return [[round(q*1000,2) for q in ob.matrix_world@p.co.to_3d()] for p in list(s.bezier_points) or list(s.points)]
def wire(n):return origin('R43 / '+n)
trunk=origin('R26 / Cabin / wrapped harness')
bulk=origin('R35 / Mazo / Encendido')
branch=origin('R26 / Harness / branch')
rear=[(565,-574,312),(1500,-580,305),(2315,-550,316)]
front=[(440,-540,654),(-246,-538,593),(-390,-533,536)]
def span(a,b,via=(),kind='feed'):
    key=a+'>'+b
    assert key not in edges,key
    points=[at(a),*via,at(b)]
    pts=[]
    for p in points:
        if not pts or (Vector(p)-Vector(pts[-1])).length>.05:pts.append(list(p))
    edges[key]=dict(points=pts,kind=kind)
    # Representación funcional. Mantener fuera de las colecciones del vehículo.
    if kind!='internal':
        cable('Red / '+key,dict(feed=red,ig=orange,signal=blue,earth=green,ht=white)[kind],
              3.5 if kind!='ht' else 2.7,pts,None,8)
def route(key,title,mode,seq,note,ref,kind='signal'):
    path=seq.split()
    assert all(k in nodes for k in path)
    for a,b in zip(path,path[1:]):
        if a+'>'+b not in edges:span(a,b,(),kind)
    routes.append(dict(id=key,title=title,mode=mode,path=path,note=note,page=ref))
def part(key,title,p):return node(key,title,*p)
node('+','Batería +',346,286,672)
node('-','Batería −',346,424,672)
node('FL','Enlace fusible',364,232,499)
node('WY','Derivación W/Y',364,234,454)
node('BAT','Llave · BAT',688,-315,635)
node('IG','Llave · IG',702,-315,635)
node('ST','Llave · ST',704,-325,625)
node('ACC','Llave · ACC',704,-304,625)
node('P','Mando de posición',744,-421,672)
node('BUS','Caja · permanente',518,-535,456)
node('M','Masa de motor',258,227,284)
node('C','Masa de carrocería',443,466,660)
node('T','Masa trasera',2515,-565,250)
node('F','Masa frontal',-370,-493,491)
span('+','FL',origin('B+ fuse lead'))
span('FL','WY',kind='internal')
span('WY','BUS',wire('Salida W-Y')+bulk+trunk[22:3:-1]+branch+wire('Entrada de caja')[::-1])
span('M','-',origin('B- engine return')[::-1],'earth')
span('C','-',wire('Negativo a mamparo')[::-1],'earth')
span('T','C',[(1535,-550,228),(489,-550,240),(445,-535,598)],'earth')
span('F','C',front[-2::-1],'earth')
dash=trunk[4:10]
span('BUS','BAT',branch[::-1]+dash)
span('BUS','P',branch[::-1]+dash)
for k in ['IG','ST','ACC']:span('BAT',k,kind='internal')
for i,(k,amps,c) in enumerate(fuses):
    part(k,f'{k} · {amps} A · {c}',fusePos[k])
    if i<5:span('BUS',k,kind='internal')
    else:span('ACC' if i==5 else 'IG' if i<11 else 'P',k,dash[::-1]+branch,'ig' if i<11 else 'feed')
base='+ FL WY BUS '
ign=base+'BAT IG '
park=base+'P '
node('B','Borne B del arranque',251,174,387)
node('S','Solenoide · S',242,165,378)
node('CL','Interruptor de embrague · EE. UU.',550,-375,369)
node('ARM','Motor de arranque',316,146,327)
span('+','B',origin('B+ starter feed'))
span('CL','S',[(564,-355,602)]+trunk[9:23]+bulk[::-1]+origin('Starter trigger to bulkhead')[::-1],'signal')
route('st','Arranque · mando','start',base+'BAT ST CL S M -','La llave excita S a través del embrague en la variante estadounidense. Su presencia en el Q está pendiente.',223)
route('starter','Arranque · potencia','start','+ B ARM M -','B recibe batería directa. El solenoide cierra B al inducido solo si funciona el mando ST. B sigue vivo aunque falle el enlace.',223,'internal')
node('ALT','Alternador · B+',91,188,328)
node('CASE','Carcasa del alternador',59,186,321)
node('METER','Cuadro · B/W',610,-346,682)
span('IGF','METER',branch[::-1]+dash,'ig')
node('REG','Regulador · IG',86,176,307)
node('L','Regulador · L',86,186,307)
node('CHG','Testigo de carga',608,-351,688)
span('ALT','WY',origin('B+ alternator lead')[::-1])
span('WY','FL',kind='internal')
span('FL','+',origin('B+ fuse lead')[::-1])
span('-','M',origin('B- engine return'),'earth')
span('M','CASE',[(123,153,293)],'earth')
span('CASE','M',[(123,153,293)],'earth')
route('charge','Carga · salida B+','charge','ALT WY FL + - M CASE','Sentido convencional de carga con motor girando y regulador operativo. El enlace se recorre hacia la batería.',235,'internal')
span('IGF','REG',branch[::-1]+trunk[4:23]+bulk[::-1]+wire('IG alternador')[::-1],'ig')
span('L','CASE',kind='internal')
span('REG','CASE',kind='internal')
route('reg','Carga · excitación IG','ig',ign+'IGF REG CASE M -','Entrada de encendido del regulador integrado. El cable de potencia B+ es independiente.',235)
span('CHG','L',trunk[9:23]+bulk[::-1]+wire('L alternador')[::-1],'signal')
route('lamp','Carga · testigo L','lamp',ign+'IGF METER CHG L CASE M -','L ofrece retorno con contacto y motor parado. Al cargar, la diferencia de potencial en la bombilla se reduce y se apaga.',235)
node('15','Bobina · 15 (+)',374,-216,511)
node('1','Bobina · 1 (−)',408,-216,511)
node('MOD','Módulo de encendido',412,-48,551)
span('IGF','15',[(493,-517,650),(425,-466,685)]+wire('Primario 15')[::-1],'ig')
span('15','1',kind='internal')
span('1','MOD',wire('Primario 1'),'signal')
span('15','MOD',wire('Positivo del módulo'),'ig')
span('MOD','M',[(399,0,420)],'earth')
route('module','Encendido · módulo','ig',ign+'IGF 15 MOD M -','Variante con distribuidor electrónico y bobina exterior. No presupone la misma electrónica en un SJ410.',212)
route('primary','Encendido · primario','fire',ign+'IGF 15 1 MOD M -','El módulo conmuta el negativo de la bobina. Al cortar la corriente del primario se induce la alta tensión.',212)
coil=origin('Coil lead')
part('HT','Torre de bobina',coil[-1])
part('D','Rotor',coil[0])
span('HT','D',coil[-2:0:-1],'ht')
for j in [1,3,4,2]:
    p=origin('Plug lead '+str(j))
    pin=part('D'+str(j),'Tapa · '+str(j),p[-1])
    plug=part('SP'+str(j),'Bujía '+str(j),p[0])
    span('D',pin,kind='internal')
    span(pin,plug,p[-2:0:-1],'ht')
    route('spark'+str(j),'Alta tensión · cilindro '+str(j),'fire',f'HT D {pin} {plug} M','Trayecto de la chispa hasta culata. Orden 1 → 3 → 4 → 2. El secundario está acoplado por inducción al primario.',219,'internal')

node('DIP','Conmutador · bajas',753,-417,678)
node('HIGH','Conmutador · altas',757,-420,683)
node('PED','Interruptor del pedal',558,-308,333)
node('HZ','Selector de emergencia',665,-194,641)
node('INT','Destellador',538,-517,490)
node('TURNSEL','Selector de giro',738,-408,685)
span('STOP','PED',kind='signal')
span('HAZ','HZ',branch[::-1]+trunk[4:12])
span('TURN','HZ',branch[::-1]+trunk[4:12],'ig')
span('HZ','INT',kind='signal')
span('INT','TURNSEL',kind='signal')
for k in ['HIGH','DIP']:span(k,'C',trunk[9:26],'earth')
for side,s,name in [('L',-1,'izquierdo'),('R',1,'derecho')]:
    nose=front+([(-418,0,518)] if s>0 else [])
    tail=rear+([(2528,0,298)] if s>0 else [])
    h='H'+side
    for k,beam in [('DIP','bajas'),('HIGH','altas')]:
        fil=part(k+side,'Filamento · '+beam,(-435,535*s,492 if k=='DIP' else 501))
        span(h,fil,nose)
        span(fil,k,nose[::-1]+dash,'signal')
        route(fil,'Faro '+name+' · '+beam,'bat',base+f'{h} {fil} {k} C -','Positivo permanente por lado. El mando cierra el retorno del filamento seleccionado a masa.',451)
    for partname,via,fuse,end,title,pos in [
        ('STOP',tail,'PED','T','Freno',(2654,526*s,258)),
        ('TAIL',tail,'P'+side,'T','Piloto',(2654,497*s,258)),
        ('MARK',nose,'P'+side,'F','Posición · lateral',(-366,675*s,593))]:
        p=part(partname+side,title+' '+name,pos)
        span(fuse,p,via)
        span(p,end,kind='earth')
        if fuse=='PED':
            route(p,title+' · '+name,'bat',base+f'STOP PED {p} T C -','El pedal cierra el positivo permanente. Filamento de freno separado del de posición.',465)
        else:
            route(p,title+' '+name,'bat',park+f'{fuse} {p} {end} C -','Con posición encendida, el fusible lateral protege las ramas frontal, lateral y trasera del mismo lado.',451)
    for sector,via,pos,end in [('delantero',nose,(-630,550*s,248),'F'),('trasero',tail,(2654,585*s,258),'T')]:
        k=part('IND'+side+end,'Giro '+name+' '+sector,pos)
        span('TURNSEL',k,via,'signal')
        span('INT',k,[(665,-194,641)]+via,'signal')
        span(k,end,kind='earth')
        for emergency in (True,False):
            line=base+'HAZ HZ INT ' if emergency else ign+'TURN HZ INT TURNSEL '
            route(('hz' if emergency else 'turn')+k,('Emergencia' if emergency else 'Giro')+' · '+name+' '+sector,
                  'bat' if emergency else 'ig',line+f'{k} {end} C -','El selector cambia la alimentación del destellador. Emergencia reúne ambos lados con la llave fuera. Giro requiere IG y selecciona un solo lado.',454)
# El cuadro y los testigos comparten B/W. Un aforador no es un interruptor.

for k,title,pos,mass,via,mode,text,page in [
 ('OIL','Presión de aceite',(188,130,281),'M',trunk[9:20]+[(437,175,503)],'oil','El presostato cierra a bloque sin presión. Se supone presión normal en marcha.',461),
 ('TEMP','Temperatura',(274,-146,538),'M',[(453,-287,622)],'ig','Emisor resistivo Y/W a masa de motor. El manual describe una resistencia que disminuye al calentarse.',458),
 ('FUEL','Nivel de gasolina',(2361,-22,166),'T',rear,'ig','Aforador resistivo Y/R de la tapa del tanque. No se ha calibrado el flotador de esta unidad.',459),
 ('4WD','Indicador 4×4',(1159,247,136),'C',[(548,-117,437)]+origin('4WD / telltale lead')[::-1],'ig','Contacto cerrado en 4H y 4L. Se muestran los dos hilos de la transfer.',462),
 ('BRAKE','Freno de mano',(1077,-70,303),'C',[(619,-180,412)],'ig','El freno aplicado cierra el retorno del testigo. El nivel también puede activarlo.',460),
 ('LEVEL','Nivel de frenos',(235,-440,636),'C',[(454,-421,630)],'ig','El flotador bajo enciende el aviso del cuadro.',461)]:
    part(k,title,pos)
    span('METER',k,via,'signal')
    span(k,mass,origin('4WD / telltale lead.001') if k=='4WD' else [],'earth')
    route(k,title,mode,ign+f'IGF METER {k} {mass} '+('C ' if mass=='T' else '')+'-',text,page)
node('REV','Interruptor de reversa',705,-87,364)
span('TURN','REV',[(476,-419,455)]+origin('Gearbox harness')[::-1]+origin('Reverse loom core')[::-1],'ig')
for side,s in [('L',-1),('R',1)]:
    k=part('REV'+side,'Luz de reversa',(2654,447*s,254))
    span('REV',k,origin('Reverse loom core.001')+origin('Gearbox harness')+rear+([(2528,0,298)] if s>0 else []),'signal')
    span(k,'T',kind='earth')
    route(k,'Reversa · '+('izquierda' if s<0 else 'derecha'),'ig',ign+f'TURN REV {k} T C -','La caja cierra los dos cables al seleccionar reversa. Comparte protección con giro, sin pasar por el destellador.',465)
node('H','Bocina',-408,-342,479)
node('PAD','Pulsador del volante',856,-349,714)
node('HCOIL','Relé de bocina · bobina',37,-535,601)
node('HCOM','Relé de bocina · común',40,-535,611)
node('HNO','Relé de bocina · salida',34,-535,611)
span('HORN','HCOIL',front[:1])
span('HORN','HCOM',front[:1])
span('HCOM','HNO',kind='internal')
span('HNO','H',front[1:])
span('H','F',kind='earth')
span('HCOIL','PAD',front[:1]+dash,'signal')
span('PAD','C',trunk[9:26],'earth')
route('hornCtl','Bocina · mando','bat',base+'HORN HCOIL PAD C -','El pulsador cierra a masa la bobina del relé. Comparte protección con el plafón.',480)
route('horn','Bocina · potencia','bat',base+'HORN HCOM HNO H F C -','Con el pulsador accionado, el contacto del relé alimenta la bocina. Ubicación provisional.',480)
node('DOME','Plafón',1425,0,1252)
node('DOOR','Contacto de puerta',591,-640,435)
span('HORN','DOME',[(580,-603,657),(744,-603,1242),(1415,-580,1242)])
span('DOME','DOOR',[(1425,-570,1241),(747,-604,1242)],'signal')
span('DOOR','C',trunk[4:26],'earth')
route('dome','Plafón · puerta abierta','bat',base+'HORN DOME DOOR C -','Se representa el modo de puerta con pulsador a masa.',465)
node('WSEL','Mando del limpia',744,-275,668)
node('WM','Motor del limpia',530,560,734)
node('CAM','Leva de estacionamiento',532,550,733)
wv=trunk[10:30]+origin('R26 / Motor / harness')[::-1]
span('WIP','WSEL',branch[::-1]+dash,'ig')
span('WSEL','WM',wv,'signal')
span('WM','C',kind='earth')
span('WIP','CAM',branch[::-1]+trunk[4:10]+wv,'ig')
span('CAM','WSEL',wv[::-1],'signal')
route('wipe','Limpia · barrido','ig',ign+'WIP WSEL WM C -','Velocidad de trabajo por el conmutador. El motor tiene además un contacto interno de estacionamiento.',456)
route('park','Limpia · regreso','ig',ign+'WIP CAM WSEL WM C -','Mando apagado fuera de reposo. La leva conserva alimentación hasta la posición de estacionamiento.',456)
node('PUMP','Bomba de lavado',-116,-417,562)
node('WASH','Mando de lavado',748,-276,669)
span('WIP','PUMP',front[:1],'ig')
span('PUMP','WASH',front[:1]+dash,'signal')
span('WASH','C',trunk[10:26],'earth')
route('washer','Lavaparabrisas','ig',ign+'WIP PUMP WASH C -','La bomba comparte protección con el limpia. El mando cierra el retorno.',456)
for k,title,pos,fuse,mode,via,end,note,page in [
    ('RAD','Radio',(620,0,600),'ACCF','acc',trunk[4:16],'C','Accesorio opcional en ACC y ON. Se supone desconexión durante START.',465),
    ('SOCK','Encendedor',(645,83,573),'ACCF','acc',trunk[4:17],'C','Comparte W/B con la radio opcional.',465),
    ('BLOW','Ventilador de calefacción',(588,195,437),'FAN','ig',trunk[4:21],'C','Rama del soplador de cabina. No representa un electroventilador del radiador.',465),
    ('GRID','Desempañador',(2500,535,967),'DEF','ig',[(630,-98,616)]+rear+[(2500,-549,967)],'T','Opción de techo rígido. Mando y resistencia representados en serie. Paso flexible de luneta por confirmar.',463),
    ('PANEL','Iluminación del tablero',(608,-333,694),'ILL','park',dash,'C','Iluminación del cuadro por R/Y con las luces de posición.',463),
    ('PLATE','Luz de matrícula',(2665,-365,288),'ILL','park',rear,'T','Ramal posterior independiente de los pilotos laterales.',465)]:
    part(k,title,pos)
    span(fuse,k,via,'ig' if mode!='park' else 'feed')
    span(k,end,kind='earth')
    path={'ig':ign,'acc':base+'BAT ACC ','park':park}[mode]
    route(k,title,'bat' if mode=='park' else mode,path+f'{fuse} {k} {end} '+('C ' if end=='T' else '')+'-',note,page)
node('CUT','Solenoide del carburador',171,209,596)
node('ECM','Control de corte · EE. UU.',588,302,498)
span('IGF','CUT',branch[::-1]+trunk[4:23]+bulk[::-1]+[(372,257,526)],'ig')
span('CUT','ECM',[(370,271,531)]+bulk,'signal')
span('ECM','M',[(432,238,420)],'earth')
route('cut','Carburador · corte de combustible','ig',ign+'IGF CUT ECM M -','Variante de carburador controlado de EE. UU. Se muestra la orden de apertura. Comprobar si esta unidad equipa módulo y solenoide.',480)
# Accesorios de la unidad separados del esquema de serie.
node('AUX','Protección propia propuesta',388,280,664)
node('30','Relé auxiliar · 30',538,-540,490)
node('87','Relé auxiliar · 87',538,-538,480)
node('86','Bobina · 86',538,-534,490)
node('85','Bobina · 85',538,-544,480)
node('SW','Mando auxiliar',650,-512,630)
span('+','AUX')
span('AUX','30',bulk+trunk[22:4:-1]+branch)
span('30','87',kind='internal')
span('AUX','SW',bulk+trunk[22:8:-1])
span('SW','86',branch,'signal')
span('86','85',kind='internal')
span('85','C',trunk[5:26],'earth')
route('auxcoil','Auxiliares · mando','aux','+ AUX SW 86 85 C -','Propuesta independiente del mazo de serie. El interruptor gobierna la bobina del relé.',None)
for k,label,pos,via in [
    ('ROOF','Barra de techo',(942,-408,1450),origin('R35 / Mazo / Bajada por parante LH')[::-1]),
    ('XL','Faro izquierdo',(425,-660,766),origin('R35 / Mazo / Faro LH')[::-1]),
    ('XR','Faro derecho',(425,660,766),trunk[5:]+origin('R35 / Mazo / Faro RH')[::-1])]:
    part(k,label,pos)
    span('87',k,via)
    span(k,'C',via[::-1],'earth')
    route(k,'Auxiliares · '+label.lower(),'aux',f'+ AUX 30 87 {k} C -','Propuesta sujeta a verificar consumos, protecciones, secciones y retornos en el carro. Sin asignar amperaje.',None)
