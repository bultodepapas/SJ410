"""Resume las evidencias métricas de R34 a partir de model/inspect_scene.py.

Ejecutar desde la raíz con python3 audit/fidelity.py [directorio_del_inventario].
No abre Blender, no ejecuta código de la escena ni extrae fotos.
"""
import hashlib
import json
import math
from collections import Counter
from pathlib import Path
from statistics import mean, median
import sys


source = Path(sys.argv[1]) if len(sys.argv) > 1 else Path('.work/win')
inventory = json.loads((source / 'inspection.json').read_text(encoding='utf-8'))
notes = (source / 'guides.txt').read_text(encoding='utf-8')
fit = json.loads(notes.split('R23 | P07 fit.json\n')[1].split('R24 | Door guide')[0])
objects = {obj['name']: obj for obj in inventory['objects']}
assert len(objects) == len(inventory['objects']) and inventory['units'] == 1


def sha(path):
    with path.open('rb') as f:
        h = hashlib.sha256()
        for data in iter(lambda: f.read(1 << 20), b''):
            h.update(data)
        return h.hexdigest()


def category(obj):
    if obj['visible'] and not obj['hidden']:
        return 'visibles'
    col = obj['col'][0]
    for prefix, label in [('16.', 'internos_16'), ('17 ', 'internos_17'),
                          ('R26 | 09', 'tablero_opcional'), ('28.', 'cortes_28'),
                          ('29.', 'cortes_29'), ('07 ', 'estudio'), ('R22 | Reflection', 'estudio')]:
        if col.startswith(prefix):
            return label
    return 'otros'


def mm(name, field='pos'):
    return [round(v * 1000, 2) for v in objects[name][field]]


def project(xyz_mm):
    # Convención de la cámara R23, ancho 1818 y altura 1560. Comprobar
    # el sensor implícito de 36 mm contra todas las proyecciones guardadas.
    mat = fit['matrix']
    x, y, z = [sum(mat[j][i] * (xyz_mm[j] / 1000 - mat[j][3]) for j in range(3))
               for i in range(3)]
    sx, sy = fit['shift']
    f = 1818 * fit['lens'] / 36
    return [909 - 1818 * sx - f * x / z, 780 + 1818 * sy + f * y / z]


def p07():
    assert len(fit['px']) == len(fit['fit']) == len(fit['world']) == 28
    distances, rows = [], []
    for i, (xyz, px, fitted) in enumerate(zip(fit['world'], fit['px'], fit['fit']), 1):
        assert math.dist(project(xyz), fitted) < 1e-4
        err = math.dist(px, fitted)
        distances.append(err)
        rows.append([i, *px, *[round(v, 3) for v in fitted], round(err, 3)])
    wheels = {}
    for i, loc in [(9, 'FL'), (10, 'RL')]:
        centre = mm(f'R20 / {loc} / Enamel centre')
        projected = project(centre)
        wheels[loc] = {
            'indice': i, 'referencia_R23_mm': fit['world'][i-1], 'origen_esmalte_R34_mm': centre,
            'proyeccion_esmalte_px': [round(x, 2) for x in projected],
            'residuo_si_fuera_el_mismo_punto_px': round(math.dist(projected, fit['px'][i-1]), 2),
        }
    for i in range(3):
        assert math.dist(mm(f'R22 / L{i+1}  /  Recess'), fit['world'][12+i]) < .01
    # Separación proyectada de las fijaciones delanteras y la tercera.
    def span_ratio(points):
        a, b, c = points
        mid = [(v+w)/2 for v, w in zip(a, b)]
        return round(math.dist(mid, c) / math.dist(a, b), 3)
    p11 = [[797, 338], [793, 263], [1024, 315]]  # Lectura manual de P11 a 1140 × 859.
    return {
        'resolucion': [1818, 1560], 'mediana_px': round(median(distances), 3),
        'rms_px': round(math.sqrt(mean(err**2 for err in distances)), 3),
        'maximo_px': round(max(distances), 3), 'ruedas_hipotesis': wheels,
        'fijaciones_ventana_13_14_15': {
            'cociente_P07_marcado': span_ratio(fit['px'][12:15]),
            'cociente_P07_proyectado': span_ratio(fit['fit'][12:15]),
            'P11_manual_px': p11, 'cociente_P11_manual': span_ratio(p11),
            'cociente_modelo_3D': span_ratio(fit['world'][12:15]),
        },
        'columnas': ['indice', 'x_marcado', 'y_marcado', 'x_ajuste', 'y_ajuste', 'error_px'],
        'puntos': rows,
    }


geometry = [obj for obj in objects.values() if obj['type'] in {'MESH', 'CURVE', 'FONT'}]
anchors = [
    'R06 / Front live axle', 'R06 / Rear live axle',
    *[f'R19 / {loc} / Tyre carcass' for loc in ['FL', 'FR', 'RL', 'RR', 'Spare']],
    'R19 / FL / Tread 68 pitches', 'R20 / FL / Six paired spokes and drop centre',
    'Brake disc  /  289 x 10', 'Caliper piston', 'Front friction pad', 'Rear drum  /  220 ID',
    'R25 / GRP / continuous moulded top', 'R23 / LH / B post • four rib finisher',
    *[f'R22 / L{i}  /  Recess' for i in range(1, 4)],
    'R34 / LH outside / Drawn surround', 'R34 / LH outside / Pull • moulded shell',
    'R34 / LH cylinder / Crown • rolled chrome', 'R26 / Door / switch', 'Window crank bush',
    'Rear bench', 'Inertia reel', 'Inertia reel.001', 'Seat belt socket', 'Seat belt socket.001',
]
result = {
    'sha256': {p.name: sha(p) for p in [
        source / 'inspection.json', source / 'guides.txt',
        Path('references/R34/SJ413Q_R34.blend'), Path('references/R34/SJ413Q_R34_Inspection.html'),
        Path('model/export.py'), Path('web/public/model/sj413q.glb')]},
    'blender': inventory['version'],
    'objetos_escena': len(objects),
    'objetos_geometricos': len(geometry),
    'por_estado': Counter(map(category, geometry)),
    'p07': p07(),
    'muestras': {name: {'coleccion': objects[name]['col'][0], 'origen_mm': mm(name),
                        'dimensiones_mm': mm(name, 'size')} for name in anchors},
}
out = Path('docs/auditoria/datos/fidelidad.json')
out.parent.mkdir(parents=True, exist_ok=True)
out.write_text(json.dumps(result, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
print(out, result['por_estado'])
