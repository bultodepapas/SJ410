"""Genera el trabajo para inspeccionar ambas revisiones desde el mismo punto de vista."""
from pathlib import Path
import sys,json
systems=json.loads(Path(sys.argv[1]).read_text())
names=[n for n,g in systems.items() if g=='engine' and n!='Carb hat' and not n.startswith('R39 /')]
render=Path(__file__).with_name("render.py").read_text()
prefix=render[render.index("prefs="):render.index("for light in s.objects:")]
Path(sys.argv[2]).write_text('names='+repr(names)+'''
import sys,bpy
from pathlib import Path
from mathutils import Vector
src=bpy.context.scene
s=bpy.data.scenes.new('Motor F31')
s.world=bpy.data.worlds.new('Estudio')
s.render.engine='CYCLES'
s.render.resolution_percentage=100
def link(o):
    if o.name in s.objects:return
    if o.parent:link(o.parent)
    s.collection.objects.link(o)
for n in names:link(src.objects[n])
bpy.context.window.scene=s
s.frame_set(31)
'''+prefix+'''
s.cycles.samples=16
def equip(p,power=0):
    data=bpy.data.lights.new('Panel','AREA') if power else bpy.data.cameras.new('Vista')
    o=bpy.data.objects.new('Equipo',data)
    s.collection.objects.link(o)
    if power:
        data.energy=power
        data.size=.47
    else:
        data.type='ORTHO'
        data.clip_start=.003
    o.location=p
    o.rotation_euler=(Vector((.18,.09,.55))-o.location).to_track_quat('-Z','Y').to_euler()
    return o
equip((.24,.23,1.22),22)
equip((-.39,.61,.78),13)
equip((.47,-.55,.73),16)
s.camera=equip((1,1,1))
for name,p,q,width in [('admision',(-.055,.81,1.06),(.157,.146,.558),.417),
                        ('encendido',(-.12,-.79,1.02),(.184,-.082,.522),.49)]:
    s.camera.location=p
    s.camera.rotation_euler=(Vector(q)-Vector(p)).to_track_quat('-Z','Y').to_euler()
    s.camera.data.ortho_scale=width
    s.render.filepath=str(Path(sys.argv[-1])/(name+'.png'))
    bpy.ops.render.render(write_still=True,scene=s.name)
''',encoding='utf8')
