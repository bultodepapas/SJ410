---
name: blender-sj413q
description: "Trabajar en Blender con el Suzuki SJ413Q de 1984 de este repo SJ410. Úsala para localizar o modelar piezas de R34, ajustar carrocería, materiales, bisagras y herrajes, animar o auditar el despiece, hacer renders o verificar la exportación GLB a Three.js."
---

# Blender para el Suzuki SJ413Q de 1984

El carro del propietario es el **SJ413Q negro de 1984**. SJ410 es el nombre del directorio. Para identificar una pieza, empieza por las fotos de esta unidad y las notas de `docs/referencias.md`. Distingue lo observado en el carro, lo medido en una escena, lo inferido de un catálogo y lo ilustrativo.

## Elegir dónde intervenir

| Pedido | Punto de partida |
|---|---|
| Chapa, ruedas, suspensión, interiores, mecanismos o materiales editables | Copia de `references/R34/SJ413Q_R34.blend`. El carro está armado en F31. |
| Manija, resortes, leva, cilindro o botón de la puerta delantera izquierda | `references/R34/SJ413Q_R34_Parts.blend` para el banco. Revisa también el R34 completo si importa el montaje dentro de la puerta. |
| Animación de los 20 sistemas, luces o cámara del despiece | `model/SJ413Q_1984_Despiece.blend` para revisar. Cambia `model/assembly.py` si debe sobrevivir a la regeneración. |
| Pieza en el grupo equivocado, GLB pesado, movimiento o apariencia en la web | Sigue la pieza desde `model/export.py` y `model/pack.mjs` o `model/parts.py` hasta `web/src/main.js` y `web/src/studio.js`. |

1. Revisa `git status --short` y el estado de los archivos afectados. Conserva los cuatro originales de `references/R34/` y `references/SHA256SUMS`. Para editar, crea una copia en una carpeta nueva de `.work/`. Guarda la entrega pedida con un nombre propio o en el destino acordado. Un proceso en segundo plano solo ve lo guardado.
2. Para modelar, animar, renderizar o revisar interferencias, usa [Taller](references/taller.md). Para preparar Blender, inspeccionar, exportar o probar, usa [Flujo del repo](references/flujo.md). Lee la sección correspondiente a la tarea. No hace falta regenerar el carro para consultar una medida.
3. Compara antes y después en el destino pedido. Identifica archivo, pieza, vista o fotograma y unidad. Para una afirmación visual, mira la imagen. Para una de movimiento, comprueba poses intermedias y regreso. Indica qué quedó sin verificar.

## Consultas locales de solo lectura

Ejecuta desde la raíz. Con Node 24 y las dependencias del repo puedes medir los GLB sin Blender. Si falta `node` en PATH, consulta [el entorno web](references/flujo.md#verificar-el-destino-correcto). Para buscar en R34 ajusta la ruta al `inspection.json` de `model/inspect_scene.py`, según [el flujo de inspección](references/flujo.md#inventario-de-r34).

```sh
s=.agents/skills/blender-sj413q/scripts
node "$s/medir.mjs" web/public/model/sj413q.glb left
node "$s/medir.mjs" web/public/model/parts.glb 05 34
python3 "$s/buscar_r34.py" .work/win/inspection.json "Pivot sleeve"
```

- [medir.mjs](scripts/medir.mjs) sin argumentos resume el carro. Acepta otro GLB local de igual estructura, un ID exacto opcional y, solo para herrajes, un fotograma 1–66. El filtro conserva los totales del archivo y detalla el grupo. El centro de la caja mundial, el origen de un objeto y el pivote pueden ser tres puntos distintos.
- [buscar_r34.py](scripts/buscar_r34.py) busca por nombre, colección o material. Usa `--limite 3` para acotar las fichas. Los nombres originales están en inglés. Para las bisagras izquierdas busca `Pivot sleeve` bajo `Door swing -1` y para los resortes de la manija, `torsion coil`. La visibilidad en F31 indica candidatos. Comprueba la asignación y la geometría en el derivado.

[Fuentes y decisiones](references/fuentes.md) documenta las 42 skills estudiadas. Consúltalas solo para rastrear una técnica. Esta skill funciona sin instalar sus complementos ni ejecutar código descargado.
