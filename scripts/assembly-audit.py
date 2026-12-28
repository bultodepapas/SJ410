"""Repite la prueba histórica con las tres líneas de freno independientes de R35."""
import csv
import json
from pathlib import Path
import subprocess
import tempfile


def adapt():
    # Usar una copia temporal para conservar el algoritmo y la evidencia de R34.
    source = Path('audit/assembly.py').read_text(encoding='utf8')
    substitutions = {
        'len(objects) == 20': 'len(objects) == 23',
        # Entre F172 y F332 la prueba continua por cajas cubre el recorrido.
        'frames = [1, *range(25, 61), *range(85, 121), *range(145, 229), *range(283, 361, 7), 360]':
            'frames = [1, *range(25,61), *range(85,121), *range(145,173),186,228,276,318,*range(332,361)]',
        # Solo reconstruir los árboles de las mallas que se movieron.
        "if opening and key not in ('left', 'right'):":
            "if key in trees and np.array_equal(poses[frame][key], poses[last_frame][key]):",
        '    if not opening or frame % 10 == 0:':
            '    last_frame = frame\n    if not opening or frame % 10 == 0:',
    }
    for before, after in substitutions.items():
        if source.count(before) != 1:
            raise RuntimeError(f'Revisar la versión del auditor. Se esperaba {before}')
        source = source.replace(before, after)
    return source


def inspect(folder):
    report = json.loads((folder / 'despiece.json').read_text(encoding='utf8'))
    print(report['sha256'], len(report['fotogramas']), 'fotogramas de cruces')
    assert report['grupos'] == 23
    for test in ('vuelta_puertas_max_mm', 'vuelta_despiece_max_mm', 'ciclo_max_mm'):
        print(test, report[test])
        assert report[test] < .01
    with (folder / 'despiece-camara.csv').open(encoding='utf8') as f:
        poses = list(csv.DictReader(f))
    assert len(poses) == 360
    margin = min(float(row[k]) for row in poses for k in ('izquierda', 'derecha', 'arriba', 'abajo'))
    print('Margen mínimo', round(100 * margin, 4), '%')
    assert margin >= .05
    contacts = {frame: set() for frame in report['fotogramas']}
    with (folder / 'despiece-cruces.csv').open(encoding='utf8') as f:
        for row in csv.DictReader(f):
            a, b = sorted(row[key].split('_')[0] for key in ('a', 'b'))
            if a != b and int(row['cruces']):
                contacts[int(row['fotograma'])].add((a, b))
    print(len(contacts[1]), 'pares de sistemas con cruces iniciales')
    for frame, pairs in contacts.items():
        novel = pairs - contacts[1]
        assert not novel, (frame, novel)
        if 172 <= frame <= 332:
            assert not pairs, (frame, pairs)


if __name__ == '__main__':
    out = Path('.work/auditoria-r35/despiece')
    with tempfile.TemporaryDirectory() as tmp:
        script = Path(tmp) / 'assembly.py'
        script.write_text(adapt(), encoding='utf8')
        subprocess.run(['scripts/blender-windows.sh', script,
                        'model/SJ413Q_1984_Despiece.blend', out], check=True)
    inspect(out)
