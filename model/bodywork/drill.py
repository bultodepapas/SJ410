def drill(o,shapes):
    assert not o.modifiers and o.data.users==1,o.name
    before=inspect(o)
    subtract(o,shapes)
    after=inspect(o)
    report['drilled'][o.name]=dict(before=before,after=after)
    print(o.name,before,after,flush=True)

def lamp(side,x=0):
    return Vector((-366+x,side*694.1,593)),Vector((0,side,0))
for j in range(4):
    o=S[key(lip,j)]
    drill(o,[bore(p,d,10.22,-23,14) for p,d in axes[7*j:7*j+7]])
for j,side in enumerate((-1,1)):
    drill(S[key(wing,j)],[bore(*lamp(side,x),2.35,-8,9) for x in (-40,40)])
