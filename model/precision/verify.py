"""Bancos independientes sobre el modelo guardado, sin guardar las pruebas."""
for name,code in checks.items():
    print('Verificar',name,flush=True)
    if name not in ('mecanismos','movimiento'):
        assert 'FINISHED' in bpy.ops.wm.open_mainfile(filepath=path,load_ui=False,use_scripts=False)
    s=bpy.context.scene
    scope={'__name__':'__main__','s':s,'out':out,'bpy':bpy,'json':json,'report':{}}
    exec(compile(code,name+'.py','exec'),scope)
