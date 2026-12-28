# SJ413Q negro de 1984 · R36

[Abrir el carro completo](../../model/SJ413Q_1984_R36.blend) · [Abrir el visor local](http://127.0.0.1:5173/) · [Despiece en Blender](../../model/SJ413Q_1984_Despiece.blend) · [Banco de la puerta](../../model/SJ413Q_1984_Herrajes.blend)

El carro abre en F31 en la capa 57. Las 63 capas del vehículo siguen disponibles. En el selector de escenas, las tomas 01–06 conservan los [rangos de R35](../reparacion/README.md#cómo-probar-el-carro). La escena 07 permite estudiar la tuerca de la rueda delantera izquierda. Las fotos de referencia permanecen en los originales de Blender y en la [inspección del propietario](../../references/R34/SJ413Q_R34_Inspection.html).

## Qué probar primero

| Conjunto | Cómo verlo | Cambio verificado |
| --- | --- | --- |
| [Arranque](arranque.md) | En el visor, **Internos → Arranque**. Comparar F505, F509, F514 y F520. Usar **Encuadrar** para ver el volante entero. | El piñón de ocho dientes avanza 13,5 mm y gira con la corona de 100 dientes. Los nueve pares con cruces de superficie en el ensayo de R35 dejaron de cruzarse en las 241 poses revisadas. |
| [Ruedas](ruedas.md) | **Internos → Tuerca de rueda**. En Blender es la toma 07. Comparar F1, F133, F261 y F509. | Veinte fijaciones, diez pasos abiertos en las bridas delanteras y rosca helicoidal con retorno. La tuerca del banco se desplaza 1,25 mm por vuelta antes de liberarse. |
| [Bisagras](bisagras.md) | Escena 01. Comparar la hoja del pilar y la hoja móvil en F31, F110, F119 y F148. | Se sustituyeron 16 tornillos cortos por M8 × 20 y arandelas con paso en la chapa. El ensayo cubre las cuatro bisagras en 73 poses. |
| [Despiece](despiece.md) | En el archivo de despiece, observar F157–172 a baja velocidad. En Three.js, recorrer el primer tercio de **Despiece**. | El motor se eleva antes de avanzar. El marco del parabrisas se aparta y la banca y las alfombrillas salen por etapas. Los dos barridos por objeto dejaron de detectar cruces nuevos en motor–chasis y carrocería–interior. |

![Toma de arranque en Three.js](vistas/starter.png)

[Ver el mismo fotograma en Blender](vistas/02.png) · [Ver la rosca en el visor](vistas/thread.png) · [Ver los sistemas separados](vistas/despiece.png)

## Qué se puede afirmar

- **En el vehículo del propietario** se reconocen las tapas con emblema, el diseño de los rines y la disposición de las bisagras. Se usaron P11 y los cuatro recortes de rueda de los estudios R20. Las fichas de repuestos, despieces y fotos de otras variantes están enlazadas en cada capítulo.
- **En el modelo** se comprobaron los [movimientos del carro](datos/movimiento.json), [mecanismos](datos/mecanismos.json), [varillas y vidrios](datos/accesorios.json), [arranque](datos/arranque.json), [bisagras](datos/hinges.json) y [ruedas](datos/ruedas.json). La [copia definitiva reabierta](datos/vehiculo.json) produjo las mismas huellas de geometría, escena y clasificación que la exportación usada para el GLB. Los [9.273 objetos](datos/sistemas.json) visibles del vehículo y los [1.232 objetos internos](datos/internals.json) se exportan por separado. Los bancos adicionales reutilizan piezas de estos conjuntos.
- **Aún por contrastar en esta unidad** quedan la referencia instalada del motor de arranque, la huella de los tornillos, la fijación del rin y el espárrago trasero. Se mantuvieron 51 mm bajo cabeza en el modelo trasero por la geometría del tambor. No está confirmada esa longitud en el carro. Siguen vigentes las [reservas sobre el cilindro de llave y los ramales eléctricos](../reparacion/accesorios.md), la variante de caja, el ángulo de presión del grupo trasero y las [mediciones pendientes](../auditoria/fidelidad.md#qué-medir-o-fotografiar-primero).
- **Interferencias residuales.** En la malla simplificada todavía se detectan cruces en reposo entre 36 pares de sistemas. El marco y el mamparo tienen 1 mm de coincidencia vertical de cajas en reposo. El [informe del despiece](despiece.md) explica el filtro y los límites del barrido. También persisten las [superposiciones solidarias en el banco de herrajes](../reparacion/herrajes.md). El movimiento es cinemático. Las pruebas no simulan precargas, deformación, presión de frenado, cargas de suspensión ni transmisión de par.
- **Coste del detalle.** El GLB general pasa de 9,64 a 15,23 MB. El archivo HTML portátil con los cinco GLB pesa unos 57,7 MB. El visor carga cada banco cuando se elige. Las pruebas de navegador cubren la disposición de pantalla y los controles. La velocidad en un teléfono físico queda por medir.

## Reproducción

Trabajar en una copia del repositorio con Python 3.12, Blender 5.3.0, Node 24 y pnpm 11. El [procedimiento anterior](../reparacion/reproducir.md) permite reconstruir R35 y los herrajes a partir de los [originales R34](../../references/R34/). Para reproducir exactamente el punto de partida histórico, usar el commit `7e1075f`. La entrega incluye la [copia R35](../../model/SJ413Q_1984_R35.blend) con la que se generó R36.

El primer bloque genera candidatos en una carpeta nueva. El [constructor](../../model/precision/build.py) integra los módulos de rueda, bisagra y arranque. Con `--verify` reabre la copia guardada y ejecuta los bancos y las exportaciones de mecanismos. La opción `--check-vehicle` permite verificar independientemente la escena de apertura y las huellas del inventario y de la geometría.

```sh
set -e
pnpm install --frozen-lockfile
shasum -a 256 -c references/SHA256SUMS
shasum -a 256 -c docs/precision/SHA256SUMS
mkdir -p .work
d=$(mktemp -d "$PWD/.work/r36.XXXXXXXX")
python3 model/precision/build.py "$d/crear.py" --verify
scripts/blender-windows.sh "$d/crear.py" model/SJ413Q_1984_R35.blend "$d/candidato"
python3 model/precision/build.py "$d/verificar.py" --check-vehicle
scripts/blender-windows.sh "$d/verificar.py" "$d/candidato/SJ413Q_1984_R36.blend" "$d/control"
```

Tras verificar el candidato, para reemplazar los derivados en la copia de trabajo, trasladar el carro y los tres GLB de mecanismos. El banco de herrajes se conserva de R35. Seguir la [generación del despiece](despiece.md#repetición) y comparar las nuevas mediciones antes de actualizar los registros y las [huellas](SHA256SUMS). Blender puede cambiar la representación binaria al volver a guardar una escena.

```sh
cp "$d/candidato/SJ413Q_1984_R36.blend" model/
cp "$d/candidato/internals.glb" "$d/candidato/starter.glb" "$d/candidato/thread.glb" web/public/model/
scripts/blender-windows.sh model/export.py model/SJ413Q_1984_R36.blend .work/raw
node model/pack.mjs --trace
node scripts/assembly-sweep.mjs --objects
node scripts/assembly-input.mjs
scripts/blender-windows.sh model/assembly.py .work/sj413q.glb.gz model
python3 scripts/assembly-audit.py
```

Para verificar la entrega actual y generar el visor sin conexión, usar los comandos siguientes. La prueba de Chrome bloquea las peticiones HTTP, prueba escritorio y móvil y guarda capturas locales en `.work/screens/`.

```sh
pnpm views
pnpm check
pnpm offline
pnpm check:viewer
```
