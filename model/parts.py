"""Exporta el banco de herrajes R34 en los fotogramas 1 a 66.

blender -b --disable-autoexec SJ413Q_R34_Parts.blend -P model/parts.py -- web/public/model
"""
import sys
from pathlib import Path

import bpy


GROUPS = {
    "01": "Manija exterior",
    "02": "Puente y resortes",
    "03": "Manija interior",
    "04": "Soporte de la manija",
    "05": "Cilindro de la cerradura",
    "06": "Leva y retenedor",
    "07": "Botón del seguro",
}

# Los dos primeros conjuntos muestran caras opuestas de la misma manija.
# Se conservan los nombres de Blender para poder localizar la geometría original.
PARTS = {
    "Cushion • panel seal": "Junta del panel",
    "Drawn surround": "Marco exterior",
    "Bowl • scooped return": "Fondo del alojamiento",
    "Bowl • inner wall": "Pared del alojamiento",
    "Bowl • stud support": "Soporte del espárrago",
    "Bridge • folded steel": "Puente de acero",
    "Bridge • standoff": "Separador",
    "Bridge • flange nut": "Tuerca con brida",
    "Bridge • clinch stud": "Espárrago remachado",
    "Bridge • rolled thread": "Rosca del espárrago",
    "Bridge • ear": "Oreja del puente",
    "Pivot • pin": "Pasador del pivote",
    "Pivot • end collar": "Anillo de tope",
    "Pivot • spring sleeve": "Manguito del resorte",
    "Return • torsion coil": "Resorte de torsión",
    "Pull • moulded shell": "Cuerpo de la manija",
    "Pull • grained crown": "Cubierta de la manija",
    "Pull • crank": "Brazo de accionamiento",
    "Pull • diagonal rib": "Refuerzo diagonal",
    "Pull • cross rib": "Refuerzo transversal",
    "Pull • linkage bush": "Buje de la varilla",
    "Tub • radiused lip": "Borde de la cazoleta",
    "Tub • floor": "Fondo de la cazoleta",
    "Tub • countersink": "Avellanado",
    "Carrier • wings": "Placa de montaje",
    "Carrier • journal": "Apoyo del eje",
    "Fulcrum • rivet": "Remache de pivote",
    "Fixing • seat": "Asiento del tornillo",
    "Fixing • cross recess": "Tornillo de cruz",
    "Fixing • drive shadow": "Ranura del tornillo",
    "Lever • boss": "Eje de la palanca",
    "Lever • swept grip": "Palanca de apertura",
    "Seal • dust lip": "Guardapolvo",
    "Housing • cast barrel": "Cuerpo del cilindro",
    "Retainer • U spring": "Retenedor en U",
    "Retainer • turned foot": "Pestaña del retenedor",
    "Retainer • return flange": "Reborde del retenedor",
    "Crown • rolled chrome": "Bisel cromado",
    "Crown • black reveal": "Aro interior",
    "Core • rotor": "Rotor",
    "Core • coin face": "Frente del rotor",
    "Core • throat": "Ranura de la llave",
    "Core • spring shutter": "Obturador",
    "Core • shutter highlight": "Borde del obturador",
    "Cam • pierced tail": "Brazo de la leva",
    "Cam • peened hub": "Centro de la leva",
    "Cam • pivot socket": "Buje de la leva",
    "Guide • liner": "Guía del seguro",
    "Guide • snap lip": "Anillo de la guía",
    "Guide • barb": "Pestaña de la guía",
    "Rod • stub": "Extremo de la varilla",
    "Knob • mushroom": "Botón del seguro",
}


def export(output):
    scene = bpy.context.scene
    scene.frame_start, scene.frame_end = 1, 66
    scene.frame_set(scene.frame_start)
    bpy.ops.object.select_all(action="DESELECT")
    roots = [o for o in scene.objects if o.type == "EMPTY" and o.name[:2] in GROUPS]
    assert len(roots) == len(GROUPS), "Se esperaba el archivo de herrajes R34"
    for root in roots:
        group = root.name[:2]
        for obj in (root, *root.children_recursive):
            obj.select_set(True)
            obj["group"] = group
            obj["label"] = GROUPS[group]
            if obj.type == "MESH":
                name = obj.name.split(" / ", 1)[1].split(".")[0]
                obj["part"] = PARTS[name]

    # SCENE combina las acciones independientes en una sola pista sincronizada.
    # La mesa y las luces se generan en el visor y se omiten aquí.
    output.mkdir(parents=True, exist_ok=True)
    bpy.ops.export_scene.gltf(
        filepath=str(output / "parts.glb"),
        export_format="GLB",
        use_selection=True,
        export_apply=True,
        export_texcoords=False,
        export_extras=True,
        export_animation_mode="SCENE",
        export_anim_scene_split_object=False,
        export_anim_slide_to_zero=True,
        export_frame_range=True,
        export_force_sampling=True,
        export_optimize_animation_size=True,
        export_optimize_animation_keep_anim_object=False,
        export_cameras=False,
        export_lights=False,
    )


export(Path(sys.argv[sys.argv.index("--") + 1]))
