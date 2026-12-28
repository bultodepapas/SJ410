"""Perfiles de la piel. Cada fila indica estación, semiancho, cara, fondo y relieve.
En respaldos y apoyacabezas se usa -X como profundidad. Estaciones y relieves en mm.
"""
BASE=[
 (876,140,398,380,0),(877,150,407,369,.4),(880,162,418,358,1),(885,173,425,347,4),
 (897,187,436,332,9),(921,199,444,321,13),(959,203,446,317,15),
 (1020,204,443,316,21),(1090,203,433,316,24),(1160,198,423,316,22),
 (1203,196,419,316,18),(1244,194,415,316,9),(1290,191,410,317,3),
 (1322,180,404,323,1),(1333,164,393,340,0),(1336,149,379,355,0)]
BACK=[
 (408,155,-1272,-1320,0),(411,171,-1261,-1334,1),(420,185,-1252,-1344,7),
 (447,193,-1244,-1354,20),(495,199,-1240,-1361,35),(552,205,-1245,-1368,46),
 (607,207,-1256,-1376,50),(660,204,-1272,-1386,48),(710,195,-1286,-1395,40),
 (754,178,-1294,-1402,17),(789,161,-1300,-1408,2),(840,154,-1309,-1417,0),
 (866,149,-1319,-1419,0),(884,139,-1330,-1411,0),(895,125,-1344,-1401,0),
 (899,107,-1359,-1388,0),(900,87,-1368,-1379,0)]
HEAD=[
 (919,119,-1370,-1414,0),(922,132,-1357,-1428,0),(930,140,-1349,-1436,0),
 (948,144,-1345,-1441,0),(978,141,-1345,-1446,0),(1013,133,-1352,-1450,0),
 (1035,126,-1360,-1447,0),(1051,119,-1372,-1438,0),(1059,109,-1384,-1428,0),
 (1062,94,-1397,-1416,0)]
BENCH=[
 (1806,316,548,524,0),(1809,344,564,507,0),(1818,362,581,488,2),
 (1835,379,594,472,4),(1866,389,593,459,6),(1915,391,591,456.5,7),
 (2010,390,579,456.5,8),(2110,382,560,456.5,6),(2160,371,555,456.5,5),
 (2190,351,550,459,2),(2202,336,541,470,0),(2207,310,523,491,0)]
REAR=[
 (551,277,-2151,-2228,0),(554,300,-2141,-2237,0),(565,324,-2135,-2241,1),
 (589,338,-2134,-2244,3),(634,344,-2139,-2250,6),(709,346,-2151,-2262,6),
 (780,345,-2161,-2272,5),(841,339,-2167,-2281,2),(872,331,-2176,-2279,1),
 (890,316,-2189,-2267,0),(899,296,-2204,-2253,0),(902,268,-2219,-2240,0)]

def cover(name,rows,cy,folds=()):
    rear=rows in (REAR,BENCH)
    upright=rows in (HEAD,BACK,REAR)
    ishead=rows is HEAD
    first,last=rows[0][0],rows[-1][0]
    axis=sorted(set([v[0] for v in rows]+list(range(first+9,last-7,9))+
        [v+t for v in folds for t in (-15,-9,-5,-2,0,2,5,9,15)]))
    if rear:
        ticks=[0,.046,.085,.103,.113,.12,.127,.14,.16,.21,.27,.34,.42,.51,.61,
            .68,.72,.751,.77,.783,.79,.797,.81,.832,.86,.89,.92,.94,.955,.97,.983,.992,.998,1]
    elif ishead:
        ticks=[0,.1,.2,.3,.4,.5,.6,.7,.76,.81,.86,.9,.93,.954,.974,.99,.997,1]
    else:
        ticks=[0,.08,.17,.25,.33,.42,.48,.53,.57,.59,.61,.624,.636,.645,.654,.662,
               .674,.69,.71,.736,.77,.805,.84,.87,.9,.925,.945,.96,.975,.986,.995,.999,1]
    us=[-a for a in ticks[:0:-1]]+ticks
    cache={s:hermite(rows,s) for s in axis}
    def point(s,u,rear_face=False):
        a=abs(u)
        w,front,back,rise=cache.get(s) or hermite(rows,s)
        # El hombro y el asiento dejan libre la articulación junto a la puerta.
        if rows is BASE and cy*u>0:
            w-=smoothstep((s-1020)/150)*(10+4*gauss((s-1208)/80))
        if rows is BACK and cy*u>0:
            w-=9*gauss((s-463)/74)
        if rows is BASE and cy*u<0:
            # Recorte en la cara inferior para el brazo inclinado del cinturón.
            w-=(19 if rear_face else 4)*gauss((s-1231)/62)
        depth=front-back
        # Cuarto de elipse de radios variables. La parte de atrás es más plana.
        roll=min(28 if rear else 24,.32*depth)
        t=max(0,(a-(1-roll/w))/(roll/w))
        drop=roll*(1-sqrt(max(0,1-t*t)))
        fade=smoothstep((s-first)/32)*smoothstep((last-s)/28)
        if rear_face:
            h=back+drop+((2.5*a*a) if upright else 0)*fade
        else:
            h=front-drop
            if ishead:
                h+=fade*(8*a*a-12*a**8)
            elif rear:
                panel=smoothstep((a-.115)/.036)*smoothstep((.798-a)/.038)
                seam=gauss((a-.12)/.012)+gauss((a-.79)/.012)
                h+=fade*(rise*(1-panel)-4.1*seam-3*a**6)
            else:
                panel=smoothstep((.661-a)/.04)
                seam=gauss((a-.645)/.017)
                limit=smoothstep((790-s)/54) if upright else 1
                h+=rise*gauss((a-.827)/.141)
                h-=fade*(limit*(6*seam+3.4*a*a)+5.5*a**8)
                # Pliegues suaves en la unión entre el plano central y las alas.
                for station,tilt in [(1022,.7),(1114,-.57),(532,.57),(625,-.63),(697,.89)]:
                    h-=2.45*gauss((s-station-(a-.7)*tilt*91)/8)*gauss((a-.73)/.092)
            if not rear and not ishead:
                # Deformaciones locales muy pequeñas del tapizado al tensar la costura.
                wave=sin(.097*s+.012*cy+.025*w*u)
                h+=fade*(.68*wave+.37*sin(.183*s+u*4))*gauss((a-.694)/.115)
            if not ishead:
                for v in folds:
                    d=s-v
                    mask=1 if rows is BACK and v==774 else panel
                    h-=mask*(4.25*gauss(d/3.8)+2.8*gauss(d/10.5))
        return (-h,cy+w*u,s) if upright else (s,cy+w*u,h)
    # Cerrar cada anillo por el revés y dejar secciones editables a ambos lados.
    rings=[]
    for s in axis:
        top=[point(s,u) for u in us]
        bottom=[point(s,u,True) for u in reversed(us)]
        rings.append(top+bottom)
    ob=loft(name,rings,vinyl)
    ob['perfil_mm']=json.dumps(rows)
    ob['pliegues_mm']=list(folds) if folds else 'liso'
    title={'Seat base':'Cojín','Backrest':'Respaldo','Head restraint':'Apoyacabezas',
           'Rear bench':'Banqueta','Rear backrest':'Dorso'}[name.split('.')[0]]
    def line(tag,pts,mat=edge,r=1.35):
        return cord(part(title+' · '+tag),pts,mat,r)
    def surface(s,u,inset=0):
        p=Vector(point(s,u))
        p[0 if upright else 2]+=inset if upright else -inset
        return p
    # Ribete en la vuelta, exactamente sobre la línea de cosido. El remate
    # interior del cojín se curva hacia la pinza, como en las tomas 01, 03 y 04.
    for sign,suffix in ((-1,'A'),(1,'B')):
        if ishead:
            path=[]
            for s in axis:
                p=Vector(point(s,sign))
                q=Vector(point(s,sign,True))
                path.append(p.lerp(q,.65))
            line('Canto '+suffix,path,edge,1.18)
        elif rear:
            line('Retorno '+suffix,[surface(s,sign*.983) for s in axis],edge,1.64)
        else:
            start,end=(904,1249) if not upright else (432,774)
            path=[]
            for s in sorted(set([start,end]+[k for k in axis if start<k<end])):
                v=.732-.087*(1-smoothstep((s-start)/69)) if not upright else .732-.087*smoothstep((s-716)/58)
                z=3.35*(1-smoothstep(min(s-start,end-s)/12))
                path.append(surface(s,sign*v,z+.45))
            line('Vivo interior '+suffix,path,red,2.55)
            path=[]
            a0,a1=(first+21,1284) if not upright else (424,775)
            for s in sorted(set([a0,a1]+[k for k in axis if a0<k<a1])):
                end_inset=3.5*(1-smoothstep((a1-s)/10))
                if upright:end_inset+=3.5*(1-smoothstep((s-a0)/10))
                path.append(surface(s,sign*.957,end_inset+.38))
            line('Vivo exterior '+suffix,path,red,2.35)
            if upright:
                line('Contorno '+suffix,[surface(s,sign*.985) for s in axis if s>=774],edge)
    if rows is BASE:
        # La vuelta delantera rodea ambas esquinas con tangente continua.
        path=[]
        for sign in (-1,1):
            turn=[surface(first+21*(1-cos(t))**1.7,sign*(.59+.367*sin(t)),.38)
                  for t in lin(0,pi/2,20)]
            if sign<0:path.extend(turn[::-1])
            else:path.extend(turn)
            if sign<0:path.extend(surface(first,u,.38) for u in lin(-.59,.59,40)[1:-1])
        line('Nariz',path,red,2.35)
    elif rows is BENCH:
        line('Nariz',[surface(first,u) for u in lin(-.983,.983,56)],edge,1.64)
    if ishead:
        line('Corona',[Vector(point(last,u)).lerp(Vector(point(last,u,True)),.65)
                          for u in lin(-1,1,46)],edge,1.18)
    elif rows in (BACK,REAR):
        # Costura superior que pasa por encima de los hombros.
        line('Corona',[surface(last,u) for u in lin(-.985,.985,46)],edge,1.15)

def part(label):
    if side=='T':return 'Rear bench / '+label
    return 'SJ '+side+' / '+label

for side,cy,ext in [('I',-411,''),('D',411,'.001')]:
    cover('Seat base'+ext,BASE,cy,[1097])
    cover('Backrest'+ext,BACK,cy,[498,567,636,705,774])
    cover('Head restraint'+ext,HEAD,cy)
    for i,dy in enumerate((-73,73)):
        post=(1376,cy+dy,898)
        for label,profile,mat in [
              ('Varilla',[(-24,6.5),(57,6.5)],steel),
              ('Casquillo',[(-12,11),(-2,11),(-1,15),(3,15),(6,11),(7,9)],satin),
              ('Labio',[(6,9.5),(8,9.5)],shadow),
              ('Entrada',[(20,9.4),(23,13),(28,13)],satin)]:
            turned(part(label+' '+str(i+1)),post,(.158,0,1),profile,mat,bevel=.4)
side='T'
cover('Rear bench',BENCH,0,[1963,2056])
cover('Rear backrest',REAR,0,[608,665,722,779])
