"""Canales programados de R34. No se aplican restricciones ni drivers a las curvas."""
import bpy
import json
from pathlib import Path
import sys
import numpy as np

scene = bpy.context.scene
assert 'Complete vehicle' in scene.name
target = Path(sys.argv[-1])
target.mkdir(parents=True, exist_ok=True)
controls = {}
traces = {}
transitions = {}
for obj in scene.objects:
    if obj.type != 'EMPTY' and not obj.name.startswith(('Range sliding dog','Front sliding dog','4H / selector rail')):
        continue
    ad = obj.animation_data
    record = dict(mode=obj.rotation_mode, parent=obj.parent.name if obj.parent else None,
                  constraints=[c.type for c in obj.constraints],
                  drivers=[d.data_path for d in ad.drivers] if ad else [],
                  props={k:obj[k] for k in obj.keys() if type(obj[k]) in (int,float,bool)},
                  tracks=[], hidden=obj.hide_viewport)
    controls[obj.name]=record
    if not ad or not ad.action:
        continue
    for layer in ad.action.layers:
        for strip in layer.strips:
            for bag in strip.channelbags:
                if bag.slot_handle != ad.action_slot_handle:
                    continue
                for curve in bag.fcurves:
                    channel = f'{curve.data_path}:{curve.array_index}'
                    values = [curve.evaluate(f) for f in range(1,scene.frame_end+1)]
                    traces[obj.name + '|' + channel]=values
                    if (obj.name,channel) in {('R08 / crank','rotation_euler:0'),
                                               ('R08 / piston 1','location:2')}:
                        transitions[obj.name+'|'+channel] = {
                            k:[curve.evaluate(k+i*.25) for i in range(5)] for k in (520,720,841,962)}
                    record['tracks'].append(dict(path=channel, count=len(curve.keyframe_points), muted=curve.mute,
                                                 interpolation=sorted(set(k.interpolation for k in curve.keyframe_points)),
                                                 min=min(values),max=max(values)))
(target/'r34-controles.json').write_text(json.dumps(controls,indent=1,ensure_ascii=False), encoding='utf8', newline='\n')
(target/'r34-transiciones.json').write_text(json.dumps(transitions,indent=1), encoding='utf8', newline='\n')
np.savez_compressed(target/'curves.npz',**traces)
print(len(controls),len(traces),scene.frame_end)
