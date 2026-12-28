def metal(label,rgb,metallic=.82,rough=.3):
    m=bpy.data.materials.new('R45 · '+label)
    m.use_nodes=True
    m.diffuse_color=(*rgb,1)
    m.metallic=metallic
    m.roughness=rough
    bs=m.node_tree.nodes.get('Principled BSDF')
    for k,v in [('Base Color',m.diffuse_color),('Metallic',metallic),('Roughness',rough)]:
        bs.inputs[k].default_value=v
    return m

al=metal('Aluminio mecanizado',(.66,.69,.72),.74,.29)
cr=metal('Cromo',(.71,.76,.82),.93,.18)
cast=metal('Fosfatado',(.095,.1,.12),.63,.48)
steel=metal('Forja',(.29,.31,.34),.75,.37)
bronze=metal('Expansor templado',(.53,.32,.14),.74,.32)
masters={}
def add(label,mesh,material):
    data=finish(mesh,label)
    data.materials.clear()
    data.materials.append(material)
    masters[label]=data
    print(label,len(data.polygons),flush=True)

add('Falda y corona',piston(),al)
add('Bulón',lathe([(5,-32.1),(5.4,-32.5),(8,-32.5),(8.5,-32),(8.5,32),(8,32.5),(5.4,32.5),(5,32.1)],96,X),cr)
add('Primer aro',ring([(34.19,-.6),(36.88,-.6),(36.962,-.36),(36.99,0),
                        (36.962,.36),(36.88,.6),(34.19,.6)],45,.26),cr)
add('Segundo aro',ring([(33.79,-.75),(36.99,-.75),(36.91,.75),(33.79,.75)],225,.3),cast)
for what,angle in [('Riel superior',135),('Riel inferior',315)]:
    add(what,ring([(34.19,-.19),(36.99,-.19),(36.99,.19),(34.19,.19)],angle,.42),cr)
add('Expansor',expander(),bronze)
body,cap=rod()
add('Biela',body,steel)
add('Sombrerete',cap,steel)
bolt=union(cylinder(3.46,-19.5,13,n=32),cylinder(5.9,12.5,16.8,n=6))
add('Perno',machine(bolt,bevel=.16),cr)
nut=machine(cylinder(6.25,-17.8,-12.5,n=6),cylinder(3.5,-20,-10,n=32))
add('Tuerca',machine(nut,bevel=.23),cast)
add('Brazo',web(),steel)
for mesh in masters.values():mesh.transform(Matrix.Scale(.001,4))

S=src.objects
report={'parts':{},'replaced':[], 'dimensions_mm':dict(bore=74,skirt=73.97,height=55.3,
          pin=[17,65],compressionHeight=32,rings=[1.2,1.5,2.8],oilDrains=6)}
def install(obj,label,M,number):
    obj.modifiers.clear()
    obj.data=masters[label]
    obj.matrix_parent_inverse=I
    obj.matrix_basis=Matrix.Translation(M.translation*.001)@M.to_3x3().to_4x4()
    name=label+' '+str(number)
    if label=='Falda y corona':name='Piston '+str(number)
    obj.name=name
    obj['cilindro']=number
    obj['pieza']=label
    assert obj.name==name,name
    report['parts'][name]=label
    return obj

for i in range(1,5):
    p=S['R08 / piston '+str(i)]
    r=S['R08 / rod '+str(i)]
    # Conservar los padres y acciones en las cinco escenas donde se comparten.
    def old(parent,base):
        return sorted([o for o in parent.children if o.name.split('.')[0]==base],key=lambda o:o.name)
    pin,=old(p,'Wrist pin')
    bosses=old(p,'Wrist pin boss')
    rings=old(p,'Piston ring')
    crown,=old(p,'Piston crown insert')
    big,=old(r,'Big end')
    small,=old(r,'Little end')
    trunk,=old(r,'Connecting rod')
    flanges=old(r,'Rod flange')
    objs=[pin,*bosses,*rings,crown,big,small,trunk,*flanges,S['Piston '+str(i)]]
    report['replaced'].extend([o.name for o in objs])
    sign=1 if i in (1,4) else -1
    tilt=Matrix.Rotation(sign*atan2(23.1,sqrt(109**2-23.1**2)),4,'X')
    install(S['Piston '+str(i)],'Falda y corona',I,i)
    install(pin,'Bulón',I,i)
    install(rings[2],'Primer aro',move(z=25.7),i)
    install(rings[1],'Segundo aro',move(z=21.2),i)
    install(rings[0],'Expansor',move(z=16),i)
    install(bosses[0],'Riel superior',move(z=17.21),i)
    install(bosses[1],'Riel inferior',move(z=14.79),i)
    install(trunk,'Biela',tilt,i)
    install(big,'Sombrerete',tilt,i)
    crown.parent=r
    for j,(screw,nut) in enumerate([(small,flanges[0]),(crown,flanges[1])]):
        pose=tilt@move(y=24.5*(2*j-1))
        for obj,label in [(screw,'Perno'),(nut,'Tuerca')]:
            install(obj,label,pose,i)
            obj.name=label+' '+str(i)+' '+('A' if j==0 else 'B')
            report['parts'].pop(label+' '+str(i))
            report['parts'][obj.name]=label
    for j in range(2):
        k=2*(i-1)+j
        o=S['Crank web'+('.%03d'%k if k else '')]
        report['replaced'].append(o.name)
        M=move(x=58+86*(i-1)+(2*j-1)*21.6)@Matrix.Rotation(atan2(-sign*23.1,sign*30.8),4,'X')
        o.modifiers.clear()
        o.data=masters['Brazo']
        o.matrix_parent_inverse=I
        o.matrix_basis=Matrix.Translation(M.translation*.001)@M.to_3x3().to_4x4()
        report['parts'][o.name]='Brazo'
assert len(report['parts'])==len(report['replaced'])==60
