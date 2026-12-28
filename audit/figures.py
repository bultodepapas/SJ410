"""Dibujar las secciones 1:1 en ambos ejes, con barra de escala para cada plano."""
import json
from pathlib import Path
import sys

folder = Path(sys.argv[1]) if len(sys.argv)>1 else Path('docs/auditoria')
cuts = json.loads((folder/'datos/r34-cortes.json').read_text())['cuts']
out = []
def put(s):
    out.append(s)

def text(x,y,label,size=16,weight=400,color='#172d3b'):
    put(f'<text x="{x}" y="{y}" font-family="Arial,sans-serif" font-size="{size}" font-weight="{weight}" fill="{color}">{label}</text>')

def path(part,xc,yc,scale):
    return ' '.join('M'+' L'.join(f'{xc+x*scale:.3f},{yc-y*scale:.3f}' for x,y in loop)+' Z' for loop in part['outlines_mm'])

def panel(i,cut,heading,labels,zoom,unit,shift,plane):
    x = 32+i*540
    y = 154
    xc,yc=x+250+shift,y+148
    text(x,110,heading,22,700)
    text(x,135,plane,16,400,'#425664')
    a,b = cut['parts']
    for p in (a,b):
        assert p['edge_errors']==0 and abs(p['winding']-1)<1e-5
    pa,pb = [path(k,xc,yc,zoom) for k in (a,b)]
    put(f'<clipPath id="window{i}"><rect x="{x}" y="{y}" width="500" height="296" rx="7"/></clipPath>')
    put(f'<clipPath id="first{i}"><path d="{pa}" clip-rule="evenodd"/></clipPath>')
    put(f'<g clip-path="url(#window{i})"><rect x="{x}" y="{y}" width="500" height="296" fill="#edf1f1"/>')
    for d,color in ((pa,'#8bd1c7'),(pb,'#8db4eb')):
        put(f'<path fill-rule="evenodd" fill="{color}" d="{d}"/>')
    put(f'<path clip-path="url(#first{i})" d="{pb}" fill-rule="evenodd" fill="#e75938"/>')
    for d in (pa,pb):
        put(f'<path d="{d}" fill="none" stroke="#172d3b" stroke-width="1.2"/>')
    put(f'<circle cx="{xc}" cy="{yc}" r="5" fill="#172d3b" stroke="white" stroke-width="2"/></g>')
    for j,(color,label) in enumerate(zip(('#8bd1c7','#8db4eb'),labels)):
        u = x+202*j
        put(f'<rect x="{u}" y="474" width="16" height="16" rx="2" fill="{color}"/>')
        text(u+24,488,label,17,600)
    put(f'<path stroke="#172d3b" stroke-width="2" d="M{x+2} 526v-10m0 5h{unit*zoom}m0-5v10"/>')
    text(x+unit*zoom+14,526,f'{unit} mm',16,600)
    margin = min(p['margin_mm'] for p in (a,b))
    text(x+202,526,'Margen local de '+f'{margin:.3f}'.replace('.',',')+' mm',16,600)

put('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1104 616" width="1104" height="616" role="img"><title>Solape entre corona y piñón traseros y entre plato y disco</title>')
put('<rect width="1104" height="616" fill="#ffffff"/>')
text(32,39,'SJ413Q   /   R34      ·      Interferencias en la transmisión',26,700)
text(32,67,'Cortes de las mallas evaluadas en Blender. Cada vista tiene su propia escala.',17)
panel(0,cuts[0],'Diferencial trasero    /    F31',('Corona','Piñón'),19,5,135,'Plano XY   ·   Z = 9,296 mm')
panel(1,cuts[3],'Embrague    /    F75',('Plato de presión','Disco de embrague'),44,2,0,'Plano XZ   ·   Y = 33,008 mm')
put('<rect x="32" y="558" width="16" height="16" rx="2" fill="#e75938"/>')
text(58,572,'Material compartido',16,600)
put('<circle cx="277" cy="566" r="5" fill="#172d3b"/>')
text(291,572,'Punto interior verificado',16,600)
text(32,599,'El margen es la distancia en 3D desde el punto hasta la superficie más próxima de las dos piezas.',16)
put('</svg>')
(folder/'cortes.svg').write_text('\n'.join(out)+'\n',encoding='utf8')
