"""Entrada para Blender. build.py incluye los módulos antes de este código."""
import bpy
import sys
import json
from pathlib import Path
out=Path(sys.argv[-1])
out.mkdir(parents=True,exist_ok=True)
s=bpy.context.scene
report={}
assert 'Complete vehicle' in s.name
if mode!='verify':
    assert 'R34' in s.name and s.frame_current==31
    for name,code in modules.items():
        scope={'__name__':name}
        exec(compile(code,name+'.py','exec'),scope)
        print('Aplicando',name,flush=True)
        result=scope['apply'](s)
        if name in ('topology','accessories'): report[name]=result
        if name=='accessories': assert len(result['steps'])==11
    s.name='SJ413Q R35 | Complete vehicle'
    s.use_preview_range=True
    s.frame_preview_start=1
    s.frame_preview_end=504
    s['Revisión']='R35 · cinemática de inspección / cotas provisionales'
    # El archivo de entrada ya está en F31. La comprobación reabre el resultado.
    if mode=='full':
        setup_takes(s)
        print('Seis tomas preparadas',flush=True)
        bpy.context.preferences.filepaths.save_version=0
        filename=str(out/'SJ413Q_1984_R35.blend')
        assert 'FINISHED' in bpy.ops.wm.save_as_mainfile(filepath=filename,compress=True)
        assert 'FINISHED' in bpy.ops.wm.open_mainfile(filepath=filename,load_ui=False,use_scripts=False)
        s=bpy.data.scenes['SJ413Q R35 | Complete vehicle']
        bpy.context.window.scene=s
        assert s.frame_current==31 and len(s.view_layers)==63
        report['takes']={sc.name:[sc.frame_start,sc.frame_end,len(sc.objects)] for sc in bpy.data.scenes if sc.name.startswith('R35 / 0')}
        assert len(report['takes'])==6
        print('R35 reabierto',len(s.objects),flush=True)
