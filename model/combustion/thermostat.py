"""Termostato tipo A. Z local positivo hacia el manguito superior."""
def water(name,m,mat,M=I,driver=None):
    add('thermo',name,m,mat,M,driver)
seat=lathe([(14,0),(26,0),(26,1.1),(17,1.1),(16,2.4),(14,2.4)],64)
water('Brida Ø52',machine(seat,cylinder(1.82,-1,3,move(0,-20),28)),steel)
water('Purgador',lathe([(.3,-2.2),(2.4,-2.2),(2.4,-1.1),(1.1,-1.1),(1.1,2.1),
    (2.35,2.1),(2.35,3.3),(.3,3.3)],24),brass,move(0,-20))
water('Vástago fijo',cylinder(2.42,-18.8,8.9,n=32),brass)
water('Plato de cierre',ring(4,14.95,-1.45,0),zinc,I,'lift')
water('Cápsula de cera',lathe([(2.47,-21),(5.25,-21),(6.8,-19),(6.8,-6),
     (7.9,-5),(7.9,-3),(5.85,-3),(5.85,-1.45),(3.96,-1.45),(3.96,1.8),(2.47,1.8)]),brass,I,'lift')
water('Apoyo inferior',ring(8.4,16.4,-26,-24.8),steel)
for side in (-1,1):
    water('Pata '+str(side),box(1.1,4.3,12.45,(side*16.3,0,-12.45)),zinc)
    water('Puente '+str(side),prism([(side*15,2.4),(side*12.4,2.4),(side*7.1,8.9),
         (0,8.9),(0,10.35),(side*8.2,10.35)],-2.6,2.6,rot(pi/2)),zinc)
# Primer y último asiento a Z -24,8 y -1,45. La altura útil disminuye al abrir.
water('Resorte de retorno',helix(10.7,.93,21.49,4.5,.93),dark,move(z=-24.8),'spring')
# Carcasa adaptada a la boca de R40, con salida de Ø22 mm.
def housing(name,m,mat=alloy):
    add('coolant',name,m,mat)
housing('Cazoleta',lathe([(18,-28.5),(11,-28.5),(11,-31),
    (19,-31),(21,-29),(21,-5),(27.8,-3),(27.8,0),(23,0),(23,-2.5),(18,-2.5)]))
housing('Junta de agua',ring(26.1,27.8,0,1.1),rubber)
housing('Tapa de termostato',sweep([[(x+r*cos(i*tau/64),r*sin(i*tau/64),z)
    for x,r,z in [(0,22.8,1.1),(0,27.8,1.1),(0,27.8,4.2),(-1.7,14,12),(-1.7,11,12),(0,15.5,8.8),(0,22.8,3.5)]]
    for i in range(64)],True))
for side in (-1,1):
    x,z=side*33.6,0
    for a,b,title in [(-4,0,'Base'),(0,4,'Oreja')]:
        housing(title+' de tapa '+str(side),ring(3.25,6.9,a,b,40,move(x,z)))
    housing('Espárrago de tapa '+str(side),cylinder(3,-4,4,move(x,z),24),dark)
    housing('Cabeza de fijación '+str(side),cylinder(5.7,4,8.4,move(x,z),6),zinc)
print('Termostato',len(components),flush=True)
