# Cómo repetir la auditoría de R34

[Informe y alcance](../docs/auditoria/README.md) · [Evidencia archivada](../docs/auditoria/datos/)

Los scripts de Blender trabajan en memoria. No guardan las escenas. La medición de referencia usa Blender 5.3.0, Python 3.12 con NumPy para la revisión local y las dependencias de Node del repositorio. Ejecutar desde la raíz. Para repetir el cálculo sin sobrescribir la evidencia histórica, usar una copia de trabajo separada de la revisión auditada con estos scripts.

## Comprobación rápida sin Blender

```sh
python3 audit/verify.py
```

Comprueba las huellas, cobertura, secciones, velocidades, fotogramas fraccionarios, cruces del despiece y comparación con el GLB de herrajes. Detecta si los archivos o datos dejan de coincidir con la base `af94743`. Esta prueba confirma la reproducción de los defectos originales. Para una revisión reparada se deben usar los criterios del [plan](../docs/auditoria/plan.md).

Para repetir también los cálculos locales a partir de las matrices y curvas archivadas, ejecutar lo siguiente. Estos comandos regeneran los archivos de resultados correspondientes.

```sh
pnpm install --frozen-lockfile
python3 audit/kinematics.py
python3 audit/figures.py
node audit/parts-web.mjs
python3 audit/verify.py
pnpm check
```

## Repetición completa en Blender

El [ejecutor](../scripts/blender-windows.sh) usa el alias SSH del homelab y una copia temporal. El barrido mundial es el paso más lento. Ejecutar los trabajos uno por uno para contener el uso de memoria. Los nombres de las escenas y de los objetos se refieren a R34.

```sh
set -e
src=references/R34/SJ413Q_R34.blend
out=docs/auditoria/datos
scripts/blender-windows.sh model/inspect_scene.py "$src" .work/win
python3 audit/fidelity.py .work/win
for test in survey controls clearance mechanisms sections
do
    scripts/blender-windows.sh "audit/$test.py" "$src" "$out"
done
scripts/blender-windows.sh audit/assembly.py model/SJ413Q_1984_Despiece.blend "$out"
scripts/blender-windows.sh audit/parts.py references/R34/SJ413Q_R34_Parts.blend "$out"
python3 audit/kinematics.py
python3 audit/figures.py
node audit/parts-web.mjs
python3 audit/verify.py
```

Con Blender instalado en la máquina local, sustituir cada llamada al ejecutor por una ejecución con esta forma, ajustando el archivo, el script y la carpeta de salida.

```sh
blender -b -t 4 --factory-startup --offline-mode --disable-autoexec --disable-depsgraph-on-file-load references/R34/SJ413Q_R34.blend --python-exit-code 1 -P audit/controls.py -- docs/auditoria/datos
```

## Cómo interpretar los registros

| Script | Archivos principales | Alcance |
| --- | --- | --- |
| [survey.py](survey.py) | `r34-escena.json`, `r34-topologia.json`, `motion.npz` | Malla base y matrices de 212 objetos. Las filas empiezan en F1, la lista `names` da el índice de objeto. Las traslaciones están en metros. |
| [controls.py](controls.py) | `r34-controles.json`, `curves.npz`, `r34-transiciones.json` | Canales locales de las acciones, sin componer restricciones. Ángulos en radianes, traslaciones en metros. Las cinco muestras de cada transición tienen separación de 0,25 fotogramas. |
| [clearance.py](clearance.py) | `r34-cruces.json` | Grupos, poses y cruces transversales de piezas exteriores seleccionadas. |
| [mechanisms.py](mechanisms.py) | `r34-mecanismos.json` | Pares internos, puntos interiores y distancias de las muestras. Las coincidencias de triángulos por sí solas son candidatos. |
| [sections.py](sections.py) y [figures.py](figures.py) | `r34-cortes.json`, [cortes.svg](../docs/auditoria/cortes.svg) | Reevalúan puntos fijos de la base. Un cambio de geometría obliga a volver a buscar testigos con el banco de mecanismos. Que un punto antiguo quede libre no basta para demostrar ausencia de colisiones. |
| [kinematics.py](kinematics.py) | `r34-cinematica.json` | Ángulos de matrices sucesivas, ratios de canales, aperturas y reinicios. |
| [assembly.py](assembly.py) | `despiece*` | Topología del derivado, cámara, interferencias entre grupos y reversibilidad. |
| [parts.py](parts.py) y [parts-web.mjs](parts-web.mjs) | `herrajes-*` | Escena de la puerta izquierda y comparación con el GLB de Three.js. |
| [fidelity.py](fidelity.py) | `fidelidad.json` | Inventario y ajuste de P07 con las matrices y marcas conservadas. Requiere `inspection.json` y `guides.txt`. |

La inspección de fotografías y de las reglas de clasificación del exportador requiere revisión humana. No se combinaron como si fueran equivalentes los conteos de los tres detectores de cruces. Los filtros y las unidades se explican en cada capítulo. Los tiempos de ejecución, el uso de memoria y el orden de los candidatos pueden cambiar entre máquinas.
