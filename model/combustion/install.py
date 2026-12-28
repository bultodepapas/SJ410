# Ángulos ilustrativos de calentamiento y demanda de carga.
keys=[(1,8,10,1,0),(33,26,8,1,0),(69,88,4,1,0),
      (105,88,4,1,8.5),(135,88,48,1,8.5),(168,88,84,81,8.5),
      (184,88,84,81,8.5),(210,88,4,1,8.5),(241,8,10,1,0)]
def pose(driver,f):
    frame,choke,primary,secondary,lift=next(k for k in keys if k[0]==f)
    if driver=='lift':return move(z=-lift)
    if driver=='spring':return Matrix.Diagonal((1,1,(23.35-lift)/23.35,1))
    return rot(radians(dict(choke=choke,primary=primary,secondary=secondary).get(driver,0)))

# Los cuatro pozos inclinados se alinean con el extremo de cada cable de R43.
ign=S['Spark plug'].users_collection[0]
air=S['Carburettor barrel'].users_collection[0]
wet=S['Water outlet flange'].users_collection[0]
axis=Vector((-19,-110.5,90.4)).normalized()
cap=[(6.1,22),(9.6,22),(9.6,25),(8.7,25),(8.7,50),(9.6,51),
     (9.6,53),(8.8,54),(8.8,84),(10.3,87),(10.3,103)]
for k in range(3):
    cap.extend([(11.4,103+4*k),(11.4,105+4*k),(9.7,106+4*k)])
cap.extend([(9.7,116),(6.8,118),(5.9,122),(2.2,122),(2.2,52.2),(4.1,52.2),
    (4.1,43.8),(6.1,43.8)])
add('leads','Capuchón de alta',lathe(cap),rubber)
wells=[]
for i in range(4):
    offset='.%03d'%i if i else ''
    x=58+i*86
    end=Vector((x,-131.5,556.4))
    point=end-axis*122.03
    T=move(*point)@align(axis)
    for label,(group,*_) in components.items():
        if group in ['spark','leads']:mounted(label,T,ign,' '+str(i+1))
    for name in ['Spark plug','HT boot']:retire(name+offset)
    wells.append(T)
    report.setdefault('leads',[]).append(dict(end=list(end),seat=list(point),axis=list(axis)))
print('Mecanizar culata',flush=True)
drill(S['Eight-valve cylinder head'],[cylinder(7.04,-31,3,T) for T in wells]+[cylinder(12.62,0,110,T) for T in wells])
for n in ['Cylinder head flange','Cylinder head flange.001','Cylinder head flange.002']:
    if n=='Cylinder head flange':drill(S[n],[cylinder(7.04,-32,8,T) for T in wells])
    else:drill(S[n],[cylinder(12.64,0,112,T) for T in wells])

for i,T in enumerate(wells):drill(S['Port flange'+('.%03d'%(2*i) if i else '')],[cylinder(12.65,0,110,T)])
print('Pozos terminados',flush=True)

# Mantener los apoyos del colector, la cuba, el cebador y el extremo del cable.
for n in ['Carburettor barrel','Carburettor barrel.001','Intake throat','Intake throat.001',
          'Choke body','Choke cover','Throttle spindle','Throttle spring','Float chamber']:
    retire(n)
for n in ['Carb base','Carb base.001','Carb base.002']:
    drill(S[n],[cylinder(r,548,579,move(x,182)) for x,r in [(164,14),(210,16)]])
drill(S['Inlet plenum'],[box(65,38,19,(187,185,530))]+[cylinder(r,540,564,move(x,182)) for x,r in [(164,14),(210,16)]])
drill(S['Carb hat'],[box(66.7,48,17,(187,187,651.2)),cylinder(19,226,250,move(187,0,652)@Y)]+
      [cylinder(22,625,646,move(x,182)) for x in (164,210)])
for n in ['Bowl flange','Bowl flange.001']:
    drill(S[n],[box(43.5,19.6,34,(185,224,603))]+[cylinder(21.8,570,630,move(x,182)) for x in (164,210)])
drill(S['Carb base.002'],[cylinder(7.3,125,140,move(0,182,581)@X)])
drill(S['Throttle quadrant'],[cylinder(2.04,114,128,move(0,182,581)@X)])
retire('Jet holder')
for label,(g,*_) in components.items():
    if g in ('barrels','valves47','bowl47'):mounted(label,move(187,182,581),air)
print('Doble cuerpo instalado',flush=True)
# Toma superior para el termostato. El manguito y el racor de R40 se conservan.
for n in ['Water outlet flange','Hose flange ear','Hose flange ear.001','Washer.556',
          'Washer.557','Hex fastener.556','Hex fastener.557']:
    retire(n)
# Rebaje del extremo delantero para conservar la boca de R40 sin atravesar la tapa.
S['Head web.001'].location.z-=.013
for n in ['Eight-valve cylinder head','Cylinder head flange.001','Cylinder head flange.002',
          'Rocker gasket','SOHC rocker cover','Valve cover lip']:
    drill(S[n],[cylinder(21.3,61.8,104,move(22.7,0,544)@Y),cylinder(28.12,87.75,104,move(22.7,0,544)@Y)]
        +[cylinder(7,88.9,104,move(x,0,544)@Y) for x in (-10.9,56.3)])
for label,(g,*_) in components.items():
    if g in ('thermo','coolant'):mounted(label,move(22.7,93,544)@Y,wet)

# Derivación térmica de comparación. Las tomas y el recorrido son estimados.
for name,points in [('Alimentación de termocera',[(250,167,610),(250,123,620),(225,126,606),
       (209,126,579),(191,112,562),(181,119,546),(181,97.2,538)]),
       ('Retorno de termocera',[(238,201,610),(238,222,610),(272,211,575),(279,213,546),
        (290,215,490),(246,218,454),(201,202,438),(153,185,419),(111,140,419),(111,140,390)])]:
    path=cubic(points)
    add('plumbing',name,hose(path,5.25,20,3.6),rubber)
    mounted(name,I,wet)
    for k,(p,q) in enumerate([(path[0],path[1]),(path[-1],path[-2])]):
        orient=move(*p)@align(q-p)
        for title,m,mat in [('Abrazadera',ring(5.25,6,5,8,24),steel),
                            ('Espiga',ring(2.7,3.6,-4,10,24),brass)]:
            label=title+' '+name.lower()+' '+str(k+1)
            add('plumbing',label,m,mat)
            mounted(label,orient,wet)
print('Montaje',len(report['physical']),flush=True)
