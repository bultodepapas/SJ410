def bvh(o):
    e=o.evaluated_get(bpy.context.evaluated_depsgraph_get())
    m=e.to_mesh()
    tree=BVHTree.FromPolygons([e.matrix_world@v.co for v in m.vertices],[t.vertices[:] for t in m.loop_triangles],all_triangles=True)
    e.to_mesh_clear()
    return tree
for name,(n,g) in members.items():
    o=bench.objects[n]
    bm=bmesh.new()
    bm.from_mesh(o.data)
    report['geometry'][name]=dict(bad=sum(not e.is_manifold for e in bm.edges),volume_mm3=round(bm.calc_volume(signed=True)*1e9,3))
    bm.free()
    o.location=center*.001
    for c in (S['Recovery reservoir'].users_collection if g=='recovery' else collections):c.objects.link(o)
def link(o):
    if o.name in bench.objects:return
    if o.parent:link(o.parent)
    bench.collection.objects.link(o)
for n in nearby+fan:link(S[n])
bench.frame_set(31)
trees={name:bvh(bench.objects[n]) for name,(n,g) in members.items()}
for n in nearby+fan:
    t=bvh(S[n])
    report['nearby'][n]={name:len(h) for name,tree in trees.items() if (h:=tree.overlap(t))}
def overlaps(label,others):
    return {n:len(hit) for n in others if (hit:=trees[label].overlap(trees[n]))}
report['check']={n:overlaps(n,[other for other,(_,g) in members.items() if g in ('shroud','core','mounts')])
                 for n in ('Manguito superior','Manguito inferior','Rebose')}
print('Conductos',report['check'],flush=True)
report['flange']={}
for n in ['Port flange.001','Intake runner','Hex fastener.286','Washer.286']:
    t=bvh(S[n])
    report['flange'][n]=sum(len(t.overlap(bvh(S[m]))) for m in raised)
print('Brida',report['flange'],flush=True)
print('Mallas',len(members),{n:d for n,d in report['geometry'].items() if d['bad'] or d['volume_mm3']<=0},flush=True)
print('Contactos', {n:d for n,d in report['nearby'].items() if d},flush=True)
(out/'cooling.json').write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf8',newline='\n')
assert all(not d['bad'] and d['volume_mm3']>0 for d in report['geometry'].values())

def crossings(o):
    b=bvh(o)
    tri=[set(t.vertices) for t in o.data.loop_triangles]
    hits=[(sorted(tri[i]),sorted(tri[j])) for i,j in b.overlap(b) if i<j and tri[i].isdisjoint(tri[j])]
    if hits:print('Cruces',o.name,hits[:4],flush=True)
    return len(hits)
report['self']={n:crossings(bench.objects[key]) for n,(key,g) in members.items() if g not in ('core',)}
print('Autocruces', {n:d for n,d in report['self'].items() if d},flush=True)
