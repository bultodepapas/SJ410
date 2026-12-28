"""Doble cuerpo descendente. Datum en (187,182,581), eje de la mariposa primaria."""
def carb(name,m,mat,pose=I,driver=None,group='barrels'):
    add(group,name,m,mat,pose,driver)
def valve(label,r,shaft,x,z,ctrl,l,h):
    placement=move(x,0,z)
    # El disco continuo entra en una ranura del eje y recibe dos tornillos.
    disc=cylinder(r-.23,-.54,.54)
    rod=machine(cylinder(shaft,l,h,X,32),box(r-.08,3,.565,(0,0,0)))
    for i,a in enumerate([-6,6],1):
        disc=machine(disc,cylinder(.88,-1,1,move(a),24))
        rod=machine(rod,cylinder(.88,-3,3,move(a),24))
        screw=lathe([(.85,-shaft-.23),(.85,shaft),(1.68,shaft),
            (1.68,shaft+.6),(1.49,shaft+.85),(.08,shaft+.85),(.08,-shaft-.23)],32,move(a))
        screw=machine(screw,box(2,.265,.28,(a,0,shaft+.82)))
        carb('Fijación '+label.lower()+' '+str(i),screw,dark,placement,ctrl,'valves47')
    carb(label,disc,brass,placement,ctrl,'valves47')
    carb('Eje de '+label.lower(),rod,steel,placement,ctrl,'valves47')

for k,(x,r,neck) in enumerate([(-23,14,9.75),(23,16,11.5)]):
    title=['primario','secundario'][k]
    # Dos gargantas distintas. El difusor aumenta el diámetro hacia el colector.
    shell=lathe([(r,-5.5),(r,15.5),(neck,23),(neck,25),(r,28.6),(r,49.8),
        (r+.6,50.5),(21.5,50.5),(21.5,47.8),(19.9,47.8),(19.9,5.2),
        (21.6,4.7),(21.6,-5.5)])
    shell=machine(shell,cylinder(2.14,-25,25,X,36))
    if not k:shell=machine(shell,cylinder(1.84,-25,25,move(z=42.5)@X,36))
    shell=machine(shell,cylinder(1.95,8,24,move(z=24.2)@Y,28))
    carb('Venturi '+title,shell,alloy,move(x))
    carb('Difusor '+title,machine(lathe([(2.9,19.8),(4.9,19.8),(5.3,20.4),(5.3,26.4),
        (5,27.2),(3.5,27.2),(2.9,26.2)]),cylinder(1.83,1,6,move(z=24.2)@Y,28)),zinc,move(x))
    carb('Surtidor '+title,ring(.73,1.82,3.1,27.7,32,Y),brass,move(x,0,24.2))
    carb('Labio '+title,lathe([(r,50.5),(21,50.5),(21.75,51.3),(21.75,53),
        (20.9,54.1),(r+1.1,54.1),(r,53)]),zinc,move(x))
    valve('Mariposa '+('secundaria' if k else 'primaria'),r,2,x,0,
          'secondary' if k else 'primary',-22 if k else -50,28 if k else 22)
valve('Estrangulador',14,1.7,-23,42.5,'choke',-24,22)
carb('Muelle de cierre',helix(6.2,0,11,4,.82),dark,move(-60.5,0,0)@X)
carb('Casquillo de mando',ring(2.07,4.6,-61.5,-45,36,X),zinc)
carb('Puente de cuerpos',box(3.9,5,14,(0,0,24)),alloy)
# El nivel de la cuba está ilustrado con el flotador en su posición de reposo.
cup=box(43.5,19.5,26.4,(-2,42,20.9))
cup=machine(cup,box(40.4,16.4,27,(-2,42,24.9)))
cup=machine(cup,cylinder(4.65,53,68,move(22,0,25)@Y,36))
for x in [-23,23]:
    cup=machine(cup,cylinder(2,21,29,move(x,0,24.2)@Y,32))
cup=machine(cup,cylinder(1.36,19,66,move(17,0,32)@Y,28))
cup=machine(cup,cylinder(20.15,43.8,68,move(55,0,1)@Y))
cup=machine(cup,box(12,4,12,(-40,60,31)))
cup=machine(cup,cylinder(7.1,0,29,move(-32,67)))
carb('Cuba',cup,alloy,group='bowl47')
lid=box(43.5,16,1,(-2,42,48.3))
lid=machine(lid,box(26,12,2,(-2,42,48.3)))
carb('Marco de cuba',lid,zinc,group='bowl47')
for k,x in enumerate([-23,23]):
    carb('Chiclé '+str(k+1),lathe([(.73,-2.1),(3.25,-2.1),(3.25,2.2),
        (2.25,2.2),(2.25,22.3),(.73,22.3)],32),brass,move(x,29,0),group='bowl47')
carb('Flotador',machine(box(24,9,7,(0,0,0)),bevel=2.4),poly,move(-10,43,21),group='bowl47')
carb('Eje de flotador',cylinder(1.35,22.6,61.4,Y,28),steel,move(17,0,32),group='bowl47')
carb('Lengüeta de flotador',box(9.85,3,.575,(11.9,43,30.075)),brass,group='bowl47')
carb('Brazo de flotador',box(2.8,3,.75,(8,43,28.75)),brass,group='bowl47')
carb('Asiento de aguja',ring(1.6,3.8,45,64,32,Y),brass,move(22,0,25),group='bowl47')
carb('Aguja de entrada',cylinder(1.45,39,51,Y,24),steel,move(22,0,25),group='bowl47')
# La horquilla transmite el movimiento de la lengüeta al reborde de la aguja.
carb('Tope de aguja',cylinder(2.37,38.5,39,Y,32),brass,move(22,0,25),group='bowl47')
carb('Horquilla de aguja',prism([(37,25),(38.5,25),(38.5,28.3),(41,29.5),
    (40,30.65),(37,29.1)],20.3,23.7,Matrix.Rotation(pi/2,4,'Z')@rot(pi/2)),brass,group='bowl47')
# Cámara de agua lateral del estrangulador por termocera.
capsule=lathe([(8,42.65),(13,42.65),(17,48),(17,66),(18.6,66),(18.6,69),
     (8,69)],48,X)
for d in [-1,1]:capsule=machine(capsule,cylinder(3.62,7*d,20*d,move(63 if d<0 else 51,0,0)@Y,24))
capsule=machine(capsule,cylinder(5,12,24,move(66,0,6)@Y))
carb('Cápsula de arranque',capsule,alloy,move(0,2,29),group='bowl47')
carb('Termocera del carburador',cylinder(7.85,43.2,69,X,36),brass,move(0,2,29),group='bowl47')
carb('Tapa de termocera',cylinder(18.6,69,72,X,48),zinc,move(0,2,29),group='bowl47')
for j in range(3):
    t=j*tau/3
    carb('Tornillo de cápsula '+str(j+1),cylinder(2.9,72,74.5,X,6),dark,
         move(0,2+14.5*cos(t),29+14.5*sin(t)),group='bowl47')
print('Carburador',len(components),flush=True)
