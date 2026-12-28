"""Ensayo aislado de un paso de engrane cónico para ambos sentidos."""
from mathutils.bvhtree import BVHTree
from mathutils import Vector
import json, sys
from pathlib import Path

def roll_test(options,steps=240):
    # La simetría de los 11 y 43 dientes permite usar un solo paso sin
    # perder combinaciones geométricas. La corona se mantiene en su sistema.
    a,b=[gear_mesh(pin,**options) for pin in (False,True)]
    v=[x.co.copy() for x in a.vertices]
    tree=BVHTree.FromPolygons(v,[tuple(t.vertices) for t in a.loop_triangles],all_triangles=True)
    p=[x.co.copy() for x in b.vertices]
    q=[tuple(t.vertices) for t in b.loop_triangles]
    gaps=[]
    hits=[]
    for i in range(steps+1):
        t=2*pi*i/steps
        m=Matrix.Rotation(t/43,3,'Y') @ Matrix.Rotation(t/11,3,'X')
        points=[m@x for x in p]
        other=BVHTree.FromPolygons(points,q,all_triangles=True)
        hits.append(len(tree.overlap(other)))
        gaps.append(1000*min(tree.find_nearest(x)[3] for x in points if x.y<-.012))
    print(options,sum(n>0 for n in hits),max(hits),min(gaps),max(gaps),flush=True)
    return dict(options=options,hits=hits,vertex_to_surface_mm=gaps)

if __name__=='__main__':
    report = [roll_test(options) for options in ({},)]
    (Path(sys.argv[-1])/'profile.json').write_text(json.dumps(report))
