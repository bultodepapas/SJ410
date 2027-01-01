"""Desde la raíz del repo, contrasta el editable anunciado con el GLB y su inventario."""
from collections import Counter
from pathlib import Path
import argparse
import hashlib
import json
import struct
import sys


def require(condition, message):
    if not condition:
        raise ValueError(message)


def digest(path):
    h = hashlib.sha256()
    with path.open("rb") as stream:
        for chunk in iter(lambda: stream.read(1024 * 1024), b""):
            h.update(chunk)
    return h.hexdigest()


def read(path):
    return json.loads(path.read_bytes())


def check_groups(path, systems):
    # Solo el bloque JSON. No hace falta descomprimir las mallas Meshopt.
    with path.open("rb") as f:
        magic, version, size, length, kind = struct.unpack("<4sIII4s", f.read(20))
        require((magic, version, size, kind) == (b"glTF", 2, path.stat().st_size, b"JSON")
                and length <= size - 20, f"Cabecera GLB inválida en {path}")
        gltf = json.loads(f.read(length))
    nodes = gltf["nodes"]
    roots = gltf["scenes"][gltf["scene"]]["nodes"]
    counts = Counter(systems.values())
    seen = set()
    for index in roots:
        root = nodes[index]
        group = root["extras"]["id"]
        # pack.mjs conserva los subgrupos con nombre bajo la raíz del sistema.
        keys = {group} | {nodes[i]["name"] for i in root["children"] if nodes[i].get("name")}
        require(not seen.intersection(keys), f"Grupo repetido en el GLB de {group}")
        seen.update(keys)
        total = sum(counts[k] for k in keys)
        require(total == root["extras"]["parts"], f"{group} tiene {total} objetos según sistemas.json y "
                f"{root['extras']['parts']} según el GLB")
    require(seen == set(counts), f"Grupos sin correspondencia entre GLB y mapa: {seen ^ set(counts)}")
    return len(roots)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--modelo", action="store_true", help="Imprime solo la ruta del editable verificado")
    args = parser.parse_args()
    data = Path("docs/visor-u87")
    vehicle = read(data / "vehiculo.json")
    model = Path(vehicle["model"])
    manifest = data / "SHA256SUMS"
    hashes = {name: sha for sha, name in (line.split(maxsplit=1)
              for line in manifest.read_text().splitlines() if line.strip())}
    glb = Path("web/public/model/sj413q.glb")
    for name, expected in hashes.items():
        require(digest(Path(name)) == expected, f"{name} difiere de {manifest}")
    # Los editables del taller no forman parte de la distribución pública.
    for item in (vehicle, vehicle["alternative"]):
        source = Path(item["model"])
        if source.exists():
            require(digest(source) == item["sha256"], f"{source} difiere de vehiculo.json")
    mapping = data / "sistemas.json"
    require(digest(mapping) == vehicle["raw"]["systems.json"], f"{mapping} difiere de vehiculo.json")
    systems = read(mapping)
    require(len(systems) == vehicle["objects"], "El total de objetos difiere de vehiculo.json")
    groups = check_groups(glb, systems)
    if args.modelo:
        require(model.exists(), f"Editable disponible solo en el taller: {model}")
        print(model)
        return
    print(f"{model if model.exists() else 'U87 (editable local)'} · Blender {vehicle['blender']} · {vehicle['scene']} · F{vehicle['frame']}")
    print(f"{glb} · {len(systems)} objetos · {groups} sistemas · huellas e inventario coherentes")
    print(f"Informe en {data}/README.md · mapa en {mapping}")


if __name__ == "__main__":
    try:
        main()
    except (OSError, ValueError, KeyError, IndexError, TypeError, struct.error) as error:
        sys.exit(f"No se pudo verificar la revisión. {error}")
