"""Casquillos, alojamientos y ópticas laterales."""
plastic=material('Grafito texturado',(.048,.055,.067),.08,.52)
orange=material('Estrías',(.96,.205,.013),.15,.24)
amber=material('Policarbonato ámbar',(.97,.23,.012),0,.18)
amber.diffuse_color[3]=.57
amber.node_tree.nodes['Principled BSDF'].inputs['Alpha'].default_value=.57
bulb=material('Vidrio de lámpara',(.94,.79,.52),.27,.15)
motions={}
for j in range(4):
    o=S[key(lip,j)]
    o.data.materials.clear()
    o.data.materials.append(plastic)
    for f in o.data.polygons:f.material_index=0
for i,(p,d) in enumerate(axes):
    tag=' %02d'%(i+1)
    report['axes'].append(dict(mm=list(p),axis=list(d)))
    def fastener(name,mat,group,profile):
        mesh(name+tag,mat,group,*turn(p,d,profile))
    fastener('Cazoleta',rubber,'cups',[(3.35,-14),(10.12,-14),(10.12,3.85),(11.4,3.85),
                                        (11.4,4.45),(10.6,5),(9.35,5),(8.65,4),(8.65,-4.65),(3.35,-4.65)])
    # La pestaña de soldadura limita el fondo disponible en los extremos del arco.
    depth=16 if i%7 in (0,6) else 22
    fastener('Inserto',paint,'cups',[(3.23,-depth-.6),(4.5,-depth-.6),(5.6,-depth+.5),(6.3,-14),(3.23,-14)])
    fastener('Arandela',steel,'washers',[(3.3,-4.6),(7.94,-4.6),(8.1,-4.48),(8.1,-3.38),(7.94,-3.25),(3.3,-3.25)])
    fastener('Allen',steel,'bolts',[(0,-depth),(2.6,-depth),(3,-depth+.6),(3,-3.2),(6.1,-3.2),(6.3,-3.05),
                                   (6.3,-2.4),(5.9,-1),(5.15,.15),(4.15,.8),(-2.65,.8),(-2.43,.57),(-2.43,-1.64),(0,-1.64)])
    if i<7:
        motions['Allen'+tag]=(d*54,1,39)
        motions['Arandela'+tag]=(d*18,41,68)

def signal(side,tag):
    p,d=lamp(side)
    cuts=[bore(*lamp(side,x),2.35,-3,20) for x in (-40,40)]
    def pos(u,v,t):return p+Vector((u,side*t,v))
    def rect(a,b,r,t):
        return [pos(h*(a-r)+r*cos(q),k*(b-r)+r*sin(q),t)
                for j,(h,k) in enumerate([(1,1),(-1,1),(-1,-1),(1,-1)])
                for q in [(j+i/8)*pi/2 for i in range(9)]]
    def plate(n,mat,profile,cut,group='socket'):
        rings=[rect(*row) for row in profile]
        points,faces=strips(rings,False)
        faces.extend([tuple(range(36)),tuple(range(len(points)-36,len(points)))])
        o=mesh(n+tag,mat,group,points,faces)
        subtract(o,cut)
    plate('Junta',rubber,[(54,26,8,.02),(54,26,8,1.7),(53,25,7,2.1)],cuts+[bore(p,d,15,-2,6)])
    plate('Reflector',steel,[(51,23,6,2.1),(51,23,6,4.5),(50,22,6,5.2),(47,19,5,5.2),(45,17,4,3.7)],
          cuts+[bore(p,d,12,-2,7)])
    mesh('Portalámparas'+tag,paint,'socket',*turn(p,d,[(0,-19),(9,-19),(11.9,-16),(11.9,3.6),(8,3.6),(8,-7),(0,-7)]))
    mesh('Bombilla'+tag,bulb,'socket',*turn(p,d,[(0,-7),(5,-7),(5,2),(6.6,4),(6.9,6.2),(6.3,8.8),(5.2,10.4),(3.1,11.8),(0,12.4)]))
    plate('Tulipa',amber,[(45,17,4,13.9),(46,18,5,12),(47,19,5,5.25),(50,22,6,5.25),
                          (49,21,6,13),(48,20,6,15),(46,18,5,16)],cuts,'lens')
    def prism(x):
        rings=[[pos(x+u,v,t) for u,t in [(-.81,16),(-.24,16.64),(.24,16.64),(.81,16)]] for v in (-16.8,16.8)]
        verts,faces=strips(rings,False)
        return verts,faces+[(0,1,2,3),(4,5,6,7)]
    mesh('Estrías'+tag,orange,'lens',*combine(prism(i*2.05) for i in range(-16,17)))
    if side<0:
        for n in ('Tulipa','Estrías'):motions[n+tag]=(d*77,39,75)
    for x in (-40,40):
        q,_=lamp(side,x)
        suffix=tag+(' proa' if x<0 else ' popa')
        mesh('Tuerca'+suffix,paint,'socket',*turn(q,d,[(2.15,-5.4),(-4.8,-5.4),(-4.8,-1.08),(2.15,-1.08)]))
        ob=mesh('Tornillo'+suffix,steel,'screws',*turn(q,d,[(0,-7),(1.6,-7),(1.9,-6.5),(1.9,16.06),(4,16.06),
                                                          (4,17),(3.6,17.8),(2.62,18.5),(0,18.7)]))
        cross=[(-.52,-2.4),(.52,-2.4),(.52,-.52),(2.4,-.52),(2.4,.52),(.52,.52),
               (.52,2.4),(-.52,2.4),(-.52,.52),(-2.4,.52),(-2.4,-.52),(-.52,-.52)]
        v,f=strips([[pos(x+a,b,t) for a,b in cross] for t in (17,20)],False)
        subtract(ob,[(v,f+[tuple(range(12)),tuple(range(12,24))])])
        if side<0:motions['Tornillo'+suffix]=(d*138,1,36)
signal(-1,' izq')
signal(1,' der')
for n,(name,g) in members.items():
    ob=bench.objects[name]
    report['geometry'][n]=inspect(ob)
    for c in collections:c.objects.link(ob)
bench.frame_set(31)
trees={n:bvh(S[name]) for n,(name,g) in members.items()}
for pn in panels+supports:
    tree=bvh(S[pn])
    report['hits'][pn]={n:len(h) for n,t in trees.items() if (h:=tree.overlap(t))}
print('Paneles',report['hits'],flush=True)
print('Errores',[(n,k) for n,k in report['geometry'].items() if k['bad'] or k['volume_mm3']<=0],flush=True)
