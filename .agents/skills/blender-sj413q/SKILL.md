---
name: blender-sj413q
description: "Trabajar en Blender con el Suzuki SJ413Q de 1984 de este repo SJ410. Úsala para reconstruir piezas desde fotos y planos, revisar carrocería, cableado y luces, animar mecanismos, auditar el despiece, renderizar o verificar la exportación GLB a Three.js."
---

# Blender para el Suzuki SJ413Q de 1984

El carro del propietario es el **SJ413Q negro de 1984**. SJ410 es el nombre del directorio. Para identificar una pieza, empieza por las fotos de esta unidad y las notas de `docs/referencias.md`. Distingue lo observado en el carro, lo medido en una escena, lo inferido de un catálogo y lo ilustrativo.

## Elegir dónde intervenir

Antes de modificar el carro, comprueba la revisión con `python3 .agents/skills/blender-sj413q/scripts/revision.py` desde la raíz. Si hay discrepancias, compara el enlace al editable del README, los cambios locales y el manifiesto de esa entrega. Puede haber un candidato en curso. Conserva ese trabajo y selecciona la base según el pedido.

| Pedido | Punto de partida |
|---|---|
| Mejorar el carro completo | Copia del editable vigente en `model/`, armado en F31. Para reproducir una revisión histórica usa la entrada exacta de su informe. |
| Fotos, planos, piezas compatibles o cotas | [Taller](references/taller.md#reconstruir-una-pieza-desde-referencias) y [archivo privado](references/flujo.md#privacidad-de-las-referencias). |
| Cableado, fusibles, ópticas o luces animadas | [Circuitos, montaje y luz](references/taller.md#circuitos-montaje-y-luz). Comprueba por separado el vehículo, el banco de Blender y el visor. |
| Auditar la entrega original de Drive | `references/R34/SJ413Q_R34.blend` y su inventario privado. |
| Manija, resortes, leva, cilindro o botón de la puerta delantera izquierda | `model/SJ413Q_1984_Herrajes.blend` para el banco actual. Revisa el montaje en la puerta del editable. Para comparar con el original usa `references/R34/SJ413Q_R34_Parts.blend`. |
| Animación de los 20 sistemas, luces o cámara del despiece | `model/SJ413Q_1984_Despiece.blend` para revisar. Ajusta trayectorias compartidas en `web/src/explosion.js` y el montaje de Blender en `model/assembly.py`. |
| Pieza en el grupo equivocado, GLB pesado, movimiento o apariencia en la web | Sigue la pieza desde `model/export.py` y `model/pack.mjs` o `model/parts.py` hasta `web/src/main.js` y `web/src/studio.js`. |

1. Revisa `git status --short` y el estado de los archivos afectados. Conserva los cuatro originales de `references/R34/` y `references/SHA256SUMS`. Para editar, crea una copia en una carpeta nueva de `.work/`. Guarda la entrega pedida con un nombre propio o en el destino acordado. Tras una ejecución larga, revisa de nuevo los archivos afectados antes de sustituir derivados.
2. Para modelar, animar, renderizar o revisar interferencias, usa [Taller](references/taller.md). Para preparar Blender, inspeccionar, exportar o probar, usa [Flujo del repo](references/flujo.md). Lee la sección correspondiente a la tarea. No hace falta regenerar el carro para consultar una medida.
3. Compara antes y después en el destino pedido. Identifica archivo, pieza, vista o fotograma y unidad. Para una afirmación visual, mira la imagen. Para una de movimiento, comprueba poses intermedias y regreso. Indica qué quedó sin verificar.

## Consultas locales de solo lectura

Ejecuta desde la raíz. Con Node 24 y las dependencias del repo puedes medir los GLB sin Blender. Si falta `node` en PATH, consulta [el entorno web](references/flujo.md#verificar-el-destino-correcto). Para buscar en R34 ajusta la ruta al `inspection.json` de `model/inspect_scene.py`, según [el flujo de inspección](references/flujo.md#inventario-de-r34).

```sh
s=.agents/skills/blender-sj413q/scripts
python3 "$s/revision.py"
node "$s/medir.mjs" web/public/model/sj413q.glb left
node "$s/medir.mjs" web/public/model/parts.glb 05 34
python3 "$s/buscar_r34.py" .work/win/inspection.json "Pivot sleeve"
```

- [revision.py](scripts/revision.py) contrasta las huellas del editable, el GLB y `sistemas.json` con los registros de la revisión anunciada. Suma los subgrupos por raíz y comprueba `extras.parts`. Usa `--modelo` para obtener solo la ruta verificada. Requiere Python 3 sin paquetes adicionales.
- [medir.mjs](scripts/medir.mjs) sin argumentos resume el carro. Acepta otro GLB local de igual estructura, un ID exacto opcional y, solo para herrajes, un fotograma 1–66. El filtro conserva los totales del archivo y detalla el grupo. El centro de la caja mundial, el origen de un objeto y el pivote pueden ser tres puntos distintos.
- [buscar_r34.py](scripts/buscar_r34.py) busca por nombre, colección o material. Usa `--limite 3` para acotar las fichas. Los nombres originales están en inglés. Para las bisagras izquierdas busca `Pivot sleeve` bajo `Door swing -1` y para los resortes de la manija, `torsion coil`. La visibilidad en F31 indica candidatos. Comprueba la asignación y la geometría en el derivado.

[Fuentes y decisiones](references/fuentes.md) documenta las 42 skills estudiadas. Consúltalas solo para rastrear una técnica. Esta skill funciona sin instalar sus complementos ni ejecutar código descargado.
