"""Banco desechable para medir cruces en F31 y apertura de las puertas."""
def inspect(src):
    test=bpy.data.scenes.new('Prueba · Montaje')
    def link(o):
        if o.name in test.objects:return
        if o.parent:link(o.parent)
        test.collection.objects.link(o)
    for name in sorted(set(neighbors+created)):
        if name in src.objects:link(src.objects[name])
    bpy.context.window.scene=test
    def tree(o,dg):
        evaluated=o.evaluated_get(dg)
        m=evaluated.to_mesh()
        try:
            m.calc_loop_triangles()
            v=[(evaluated.matrix_world@p.co)*1000 for p in m.vertices]
            polys=[p.vertices[:] for p in m.loop_triangles]
            lo,hi=[[round(f(p[i] for p in v),3) for i in range(3)] for f in (min,max)]
            return lo,hi,BVHTree.FromPolygons(v,polys,all_triangles=True)
        finally:evaluated.to_mesh_clear()
    seats=set(created)
    result={}
    for frame in (31,105,112,119):
        test.frame_set(frame)
        dg=bpy.context.evaluated_depsgraph_get()
        objects={o.name:tree(o,dg) for o in test.objects if o.type in ('MESH','CURVE','FONT') and
                (frame==31 or o.name in seats or o.name in neighbors and o.parent)}
        pairs=[]
        for n in sorted(seats):
            a,b,t=objects[n]
            for k,(c,d,u) in objects.items():
                if k in seats and (k<=n or frame!=31):continue
                if all(a[i]<=d[i]+.01 and b[i]>=c[i]-.01 for i in range(3)) and t.overlap(u):
                    pairs.append([n,k])
        if frame==31:
            result['bounds_mm']={k:objects[k][:2] for k in sorted(seats)}
            result['within']=[p for p in pairs if p[1] in seats]
            result['others']=len(objects)-len(seats)
        result[str(frame)]=[p for p in pairs if p[1] not in seats]
        result['angle_'+str(frame)]=[round(test.objects['Door swing '+str(j)].matrix_world.to_euler().z,5) for j in (-1,1)]
        print('BVH',frame,len(pairs),result[str(frame)],flush=True)
    (out/'contactos.json').write_text(json.dumps(result,ensure_ascii=False,indent=1)+'\n',encoding='utf8',newline='\n')
    bpy.context.window.scene=src
    bpy.data.scenes.remove(test)
inspect(src)
