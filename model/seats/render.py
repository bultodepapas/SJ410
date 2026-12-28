"""Añadir después de studio.py. Render temporal en Uranio con la escena reducida."""
from pathlib import Path
import sys
if 'st' not in globals():
    st=next((sc for sc in bpy.data.scenes if sc.name.endswith('· Asientos')),None)
    if st is None:
        st=studio(bpy.context.scene,'SJ · Asientos')
bpy.context.window.scene=st
st.frame_set(31)
prefs=bpy.context.preferences.addons['cycles'].preferences
prefs.compute_device_type='OPTIX'
prefs.get_devices()
for d in prefs.devices:
    d.use=d.type=='OPTIX'
    if d.use:print('GPU',d.name,d.type,flush=True)
st.cycles.device='GPU'
st.cycles.samples=globals().get('samples',12)
st.render.resolution_percentage=globals().get('scale',70)
for label in globals().get('views',VIEWS):
    choose(st,label)
    st.render.filepath=str(Path(sys.argv[-1])/(label+'.png'))
    bpy.ops.render.render(write_still=True,scene=st.name)
