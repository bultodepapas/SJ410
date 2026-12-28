"""Consulta local de inspection.json generado por model/inspect_scene.py en F31."""

import argparse
import json
from pathlib import Path


def buscar(datos, texto, limite):
    objetos = {obj["name"]: obj for obj in datos["objects"]}
    escala = datos["units"]
    consulta = " ".join(texto.split()).casefold()
    encontrados = []
    total = visibles = 0

    for nombre, obj in objetos.items():
        campos = [nombre, *obj["col"], *obj["materials"]]
        if not any(consulta in " ".join(campo.split()).casefold() for campo in campos):
            continue
        total += 1
        candidato = (obj["type"] in {"MESH", "CURVE", "FONT"}
                     and obj["visible"] and not obj["hidden"])
        visibles += int(candidato)
        if len(encontrados) >= limite:
            continue

        padres = []
        padre = obj["parent"]
        while padre and padre not in padres:
            padres.append(padre)
            padre = objetos.get(padre, {}).get("parent")
        x, y, z = (round(v * escala, 6) for v in obj["pos"])
        encontrados.append({
            "nombre": nombre, "tipo": obj["type"], "candidato_f31": candidato,
            "padres": padres, "colecciones": obj["col"], "materiales": obj["materials"],
            "modificadores": obj["modifiers"], "animacion_propia": obj["animation"],
            "origen_blender_m": [x, y, z], "origen_gltf_m": [x, z, -y],
            "dimensiones_objeto_m": [round(v * escala, 6) for v in obj["size"]],
        })
    return {
        "blender": datos["version"], "coincidencias": total,
        "candidatos_f31": visibles, "mostrados": len(encontrados), "objetos": encontrados,
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("inventario", type=Path)
    parser.add_argument("texto", help="Fragmento de nombre, colección o material")
    parser.add_argument("--limite", type=int, default=10, help="Máximo de fichas, por defecto 10")
    args = parser.parse_args()
    if args.limite < 1 or not args.texto.strip():
        parser.error("Indica un texto y un límite positivo.")
    try:
        datos = json.loads(args.inventario.read_text(encoding="utf-8"))
        resultado = buscar(datos, args.texto, args.limite)
    except (OSError, ValueError, KeyError, TypeError, AttributeError) as exc:
        parser.error(f"Revisa el inventario de model/inspect_scene.py ({exc})")
    print(json.dumps(resultado, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
