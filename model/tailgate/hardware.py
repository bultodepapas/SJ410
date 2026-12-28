"""Asa vertical, pulsador lateral, cilindro y portarrueda."""
grip=material('ABS negro',(.014,.018,.023),0,.38)
zinc=material('Acero bicromatado',(.41,.31,.136),.66,.4)
# Los extremos del asa apoyan sobre tacos. El vano central queda abierto.
for i,z in enumerate((592,448)):
    pad=block('Junta del asa %d'%i,rubber,2582.05,2584,-536,z,41,39,6,.5)
    heel=block('Pie del asa %d'%i,grip,2584,2616,-536,z,39,36,5,2)
    for o in (pad,heel):subtract(o,[hole(-536,z,3.55,2570,2620)])
    radial('Tornillo del asa %d'%i,steel,point(-536,z),[(0,-12),(3,-11),(3,32),(0,32)])
    radial('Tuerca del asa %d'%i,zinc,point(-536,z),[(3.2,-8),(-6.5,-8),(-6.5,-1.2),(3.2,-1.2)])
handle=block('Asa vertical',grip,2616,2634,-536,520,35,180,5,4)
subtract(handle,[hole(-536,z,8,2615,2638) for z in (592,448)])
for i,z in enumerate((592,448)):
    radial('Tapón de montaje %d'%i,rubber,point(-536,z),[(0,34.1),(7.5,34.1),(7.5,50),(6.6,51.1),(0,51.1)])
# Se desplaza hacia la izquierda del vehículo según el manual 8QS26, pág. 7.
button=block('Pulsador lateral',graphite,2592,2615,-515,554,20,34,5,2)
shaft=block('Lengüeta del pulsador',zinc,2568,2592,-514,554,5,22,2,.6)
block('Soporte del cierre',zinc,2562,2567,-473,567,97,66,8,2)
block('Leva interior',grip,2550,2562,-465,566,59,14,5,2)
lock=point(-509,411)
radial('Junta de bombín',rubber,lock,[(12.1,.05),(15.8,.05),(15.8,1.2),(12.1,1.2)])
radial('Cuerpo del bombín',chrome,lock,[(8.2,-17),(11.8,-17),(11.8,1.25),(15.25,1.25),(15.25,3.4),
                                       (14.4,4.6),(12,5.4),(8.2,5.4)])
cyl=radial('Cilindro',steel,lock,[(0,-16),(8,-16),(8,5.4),(7,5.9),(0,5.9)])
subtract(cyl,[slot(2576,2594,-509,411,2.55,11,.9)])
block('Fondo del bocallave',rubber,2577,2582,-509,411,2.4,10,.8)
radial('Retén interior',zinc,lock,[(11.95,-4),(15,-4),(15,-1.3),(11.95,-1.3)])

# Portarrueda plegado en vez del sólido de R41. La brida respeta los cinco asientos del rin existente.
hub=point(158,685,2730)
base=block('Base del soporte',paint,2582.1,2586,158,565,259,217,12,1,'carrier')
subtract(base,[hole(y,z,4.55) for y,z in baseholes]+[slot(2578,2590,158,555,132,83,22)])
for i,(y,z) in enumerate(baseholes):
    radial('Perno del soporte %d'%i,steel,point(y,z),[(0,-16),(4,-15),(4,4.1),(-7.5,4.1),(-7.5,9),(-6.7,9.6),(0,9.6)],'carrier')
    radial('Tuerca de refuerzo %d'%i,zinc,point(y,z),[(4.2,-10),(-8,-10),(-8,-1.2),(4.2,-1.2)],'carrier')
def rail(y):
    profile=[(2586,484),(2590,484),(2722,616),(2722,744),(2714,744),(2586,667)]
    rings=[[point(y+dy,z,x) for x,z in profile] for dy in (-2,2)]
    v,f=strips(rings,False)
    return v,f+[tuple(range(6)),tuple(range(6,12))]
for i,y in enumerate((105,211)):
    rib=mesh('Cartela %d'%i,paint,'carrier',*rail(y))
    subtract(rib,[bore(point(y,607,2643),Vector((0,1,0)),32,-6,6)])
block('Travesaño',paint,2645,2659,158,659,102,22,5,2,'carrier')
flange=radial('Plato del repuesto',paint,hub,[(25,-8),(105,-8),(107,-6),(107,-2),(106,-.1),(25,-.1)],'carrier',96)
studs=[hub+Vector((0,69.85*sin(i*tau/5),69.85*cos(i*tau/5))) for i in range(5)]
windows=[hub+Vector((0,77*sin((i+.5)*tau/5),77*cos((i+.5)*tau/5))) for i in range(5)]
subtract(flange,[bore(p,X,6.45,-13,5) for p in studs]+[bore(p,X,14,-13,5) for p in windows])
for i,p in enumerate(studs):
    radial('Espárrago %d'%i,steel,p,[(0,-13),(8,-13),(9,-12),(9,-8.1),(6,-8.1),(6,-.02),(0,-.02)],'carrier')
