"""BPR5ES de comparación. Origen en el plano de apoyo y +Z hacia el cable."""
def plug(name,mesh,mat,M=I,driver=None):
    add('spark',name,mesh,mat,M,driver)

# Perfil continuo helicoidal M14 × 1,25. Salida suave en los dos extremos.
def thread():
    rows=[]
    for i in range(64):
        a=tau*i/64
        line=[(4.72,-19),(6.15,-19)]
        for j in range(241):
            z=-18.8+j*18.5/240
            phase=abs(((z/1.25-a/tau)%1)-.5)
            r=6.24+.76*min(1,max(0,(.45-phase)/.35))*min(1,z+19,-z)
            line.append((r,z))
        line.extend([(6.24,0),(4.72,0)])
        rows.append([(r*cos(a),r*sin(a),z) for r,z in line])
    return sweep(rows,True)
plug('Rosca M14 × 1,25',thread(),steel)
plug('Arandela de asiento',lathe([(7,0),(9.8,0),(10.15,.32),(10.15,.7),(9.75,.9),
     (10.15,1.15),(10.15,1.5),(9.8,1.7),(7,1.7)]),zinc)
plug('Cuerpo niquelado',lathe([(4.72,0),(6.96,0),(6.96,1.7),(9.95,1.7),(10,2.1),
     (10,9.2),(9.8,9.6),(8.45,9.6),(8.45,12.4),(5.7,12.4),(5.7,5),(4.72,5)]),steel)
hexagon=cylinder(20.8/sqrt(3),12.4,17.3,n=6)
plug('Hexágono 20,8',machine(machine(hexagon,cylinder(5.72,11,18)),bevel=.32),zinc)
plug('Engaste',lathe([(5.71,17.3),(8.9,17.3),(8.9,18.4),(8.2,19.5),(6.7,20.2),(5.71,20.2)]),steel)
ins=[(1.28,-20.7),(2.38,-20.7),(3.2,-18.9),(4.68,-11),(4.68,5),(5.66,5),
     (5.66,28.7),(5.15,29.1)]
for i in range(5):
    ins.extend([(r,29.1+2.55*i+h) for r,h in [(5.18,.25),(5.82,.72),(5.82,1.51),(5.14,2.2)]])
ins.extend([(4.9,42.3),(4.4,42.8),(1.28,42.8)])
plug('Aislador acanalado',lathe(ins),ceramic)
plug('Electrodo central',cylinder(1.25,-22,42.8,n=32),dark)
plug('Terminal SAE',lathe([(1.26,42.8),(3,42.8),(3.15,43.2),(3.15,45),(2.6,45.5),
     (2.6,47),(3.17,47.6),(3.17,50.7),(2.75,51.4),(1.26,51.4)]),zinc)
plug('Núcleo de terminal',cylinder(1.25,42.8,51.4,n=32),steel)
# Patilla de sección rectangular. La cara inferior del electrodo está a -22 mm.
path=[(5.54,-19),(5.54,-21)]
path.extend([(3.79+1.75*cos(i*pi/24),-21-1.75*sin(i*pi/24)) for i in range(1,13)])
path.extend([(-.98,-22.75),(-.98,-24.1)])
path.extend([(3.79+3.1*cos(i*pi/24),-21-3.1*sin(i*pi/24)) for i in range(12,-1,-1)])
path.append((6.89,-19))
plug('Patilla de masa',prism(path,-1.23,1.23,rot(pi/2)),zinc)
# Instalar manguito y contacto elástico únicamente en la culata.
add('leads','Clip de alta',ring(3.18,4.04,44,52),copper)
add('leads','Contacto de cable',cylinder(2.15,51.4,122.03,n=24),copper)
print('Bujía',len(components),flush=True)
