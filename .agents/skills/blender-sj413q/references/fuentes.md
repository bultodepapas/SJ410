# Fuentes de la skill del SJ413Q

Se compararon 42 archivos `SKILL.md` distintos de 11 repositorios públicos. Cada enlace fija la revisión de GitHub consultada. La última columna explica la decisión que se incorporó al [taller](taller.md), al [flujo](flujo.md) o a las herramientas de consulta. Los ejemplos y el código de la skill se escribieron para este repo.

Las copias de consulta se descargaron en `.work/sj413q-skill/fuentes/<autor>/<skill>/SKILL.md`, fuera de la detección de Codex y del control de versiones. Los enlaces sirven también en un clon limpio. Las fuentes son material de consulta. No se requiere su instalación, un servidor MCP ni sus ejecutores externos.

## Qué prevalece en este proyecto

- Para proporciones y ejes se usa R34 junto con las fotos y cotas de la unidad. En los casos inciertos se documenta la hipótesis.
- Para el GLB se mantienen las raíces animadas, el empaquetado Meshopt y el clip único de herrajes. No se importan convenciones de otros motores, presupuestos genéricos de triángulos ni transformaciones globales.
- Para validar movimientos se distingue la reversibilidad de la trayectoria de la ausencia de interferencias.

## Blender, automatización y validación

| N.º | Skill original | Autor o equipo | Aplicación al SJ413Q |
| ---: | --- | --- | --- |
| 1 | [blender-core](https://github.com/EL4CTEO/blender-skills/blob/d26a1324ab74b5e1b952b1f7d5e776231d3aae8e/skills/blender-core/SKILL.md) | EL4CTEO | Elegir sesión interactiva o proceso aislado según si hay cambios sin guardar. |
| 2 | [blender-scene-setup](https://github.com/EL4CTEO/blender-skills/blob/d26a1324ab74b5e1b952b1f7d5e776231d3aae8e/skills/blender-scene-setup/SKILL.md) | EL4CTEO | Mantener el origen sobre la bisagra y revisar ancestros, escala y datos compartidos. |
| 3 | [blender-hardsurface-modeling](https://github.com/EL4CTEO/blender-skills/blob/d26a1324ab74b5e1b952b1f7d5e776231d3aae8e/skills/blender-hardsurface-modeling/SKILL.md) | EL4CTEO | Acotar biseles por la junta vecina y detectar pinzamientos con una franja de luz. |
| 4 | [blender-retopology-uv](https://github.com/EL4CTEO/blender-skills/blob/d26a1324ab74b5e1b952b1f7d5e776231d3aae8e/skills/blender-retopology-uv/SKILL.md) | EL4CTEO | Reducir planos conservando discontinuidades y verificar las diagonales tras triangular. |
| 5 | [blender-pbr-materials](https://github.com/EL4CTEO/blender-skills/blob/d26a1324ab74b5e1b952b1f7d5e776231d3aae8e/skills/blender-pbr-materials/SKILL.md) | EL4CTEO | Diferenciar pintura, metal expuesto y vidrio. Contrastar con las excepciones de pbr(). |
| 6 | [blender-texture-baking](https://github.com/EL4CTEO/blender-skills/blob/d26a1324ab74b5e1b952b1f7d5e776231d3aae8e/skills/blender-texture-baking/SKILL.md) | EL4CTEO | Aislar cada par de alta y baja resolución para que la proyección no capture herrajes vecinos. |
| 7 | [blender-geometry-nodes](https://github.com/EL4CTEO/blender-skills/blob/d26a1324ab74b5e1b952b1f7d5e776231d3aae8e/skills/blender-geometry-nodes/SKILL.md) | EL4CTEO | Instanciar tornillos en la fuente y probar en una copia qué geometría llega al exportador. |
| 8 | [blender-animation](https://github.com/EL4CTEO/blender-skills/blob/d26a1324ab74b5e1b952b1f7d5e776231d3aae8e/skills/blender-animation/SKILL.md) | EL4CTEO | Identificar la acción, su slot y los fps. Revisar poses intermedias y continuidad al cerrar. |
| 9 | [blender-game-optimization](https://github.com/EL4CTEO/blender-skills/blob/d26a1324ab74b5e1b952b1f7d5e776231d3aae8e/skills/blender-game-optimization/SKILL.md) | EL4CTEO | Medir costes por sistema antes de simplificar. Conservar interiores que revela el despiece. |
| 10 | [blender-export-pipelines](https://github.com/EL4CTEO/blender-skills/blob/d26a1324ab74b5e1b952b1f7d5e776231d3aae8e/skills/blender-export-pipelines/SKILL.md) | EL4CTEO | Comparar el archivo reabierto con la fuente en posición, tamaño y movimiento. |
| 11 | [blender-camera-framing](https://github.com/EL4CTEO/blender-skills/blob/d26a1324ab74b5e1b952b1f7d5e776231d3aae8e/skills/blender-camera-framing/SKILL.md) | EL4CTEO | Proyectar vértices de las poses extremas e intermedias para evaluar el encuadre. |
| 12 | [blender-lighting-lookdev](https://github.com/EL4CTEO/blender-skills/blob/d26a1324ab74b5e1b952b1f7d5e776231d3aae8e/skills/blender-lighting-lookdev/SKILL.md) | EL4CTEO | Mover una fuente de área con exposición fija para diagnosticar la chapa negra. |
| 13 | [blender-rendering](https://github.com/EL4CTEO/blender-skills/blob/d26a1324ab74b5e1b952b1f7d5e776231d3aae8e/skills/blender-rendering/SKILL.md) | EL4CTEO | Probar el encuadre a escala reducida y revisar al 100 % los detalles finos. |
| 14 | [blender-pipeline-automation](https://github.com/EL4CTEO/blender-skills/blob/d26a1324ab74b5e1b952b1f7d5e776231d3aae8e/skills/blender-pipeline-automation/SKILL.md) | EL4CTEO | Separar salidas por ejecución y comprobar el resultado guardado antes de reemplazar derivados. |
| 15 | [blender-asset-qa](https://github.com/EL4CTEO/blender-skills/blob/d26a1324ab74b5e1b952b1f7d5e776231d3aae8e/skills/blender-asset-qa/SKILL.md) | EL4CTEO | Evaluar las superficies vecinas y distinguir una abertura intencional de un defecto. |

## Dirección visual y entrega

| N.º | Skill original | Autor o equipo | Aplicación al SJ413Q |
| ---: | --- | --- | --- |
| 16 | [3d-art-director](https://github.com/digitalkeed/blender-agent-skills/blob/98ce7f7d4d5b9eea79782736cf08e671e0a7e87c/skills/3d-art-director/SKILL.md) | digitalkeed | Vincular cada componente pedido con una vista donde pueda reconocerse. |
| 17 | [3d-modeling](https://github.com/digitalkeed/blender-agent-skills/blob/98ce7f7d4d5b9eea79782736cf08e671e0a7e87c/skills/3d-modeling/SKILL.md) | digitalkeed | Dar espesor a los retornos visibles y comprobar el apoyo desde otra vista. |
| 18 | [3d-materials](https://github.com/digitalkeed/blender-agent-skills/blob/98ce7f7d4d5b9eea79782736cf08e671e0a7e87c/skills/3d-materials/SKILL.md) | digitalkeed | Trabajar el recubrimiento de pintura por separado del sustrato metálico. |
| 19 | [3d-lighting](https://github.com/digitalkeed/blender-agent-skills/blob/98ce7f7d4d5b9eea79782736cf08e671e0a7e87c/skills/3d-lighting/SKILL.md) | digitalkeed | Controlar la forma reflejada de la luz antes de cambiar la rugosidad. |
| 20 | [3d-composition](https://github.com/digitalkeed/blender-agent-skills/blob/98ce7f7d4d5b9eea79782736cf08e671e0a7e87c/skills/3d-composition/SKILL.md) | digitalkeed | Separar detalles que se superponen en la proyección y comprobar el recorte final. |
| 21 | [3d-rendering](https://github.com/digitalkeed/blender-agent-skills/blob/98ce7f7d4d5b9eea79782736cf08e671e0a7e87c/skills/3d-rendering/SKILL.md) | digitalkeed | Conservar parámetros de cámara y color entre vistas comparables. |
| 22 | [3d-review](https://github.com/digitalkeed/blender-agent-skills/blob/98ce7f7d4d5b9eea79782736cf08e671e0a7e87c/skills/3d-review/SKILL.md) | digitalkeed | Revisar miniatura y detalle, corregir una causa y repetir la comparación. |
| 23 | [3d-export](https://github.com/digitalkeed/blender-agent-skills/blob/98ce7f7d4d5b9eea79782736cf08e671e0a7e87c/skills/3d-export/SKILL.md) | digitalkeed | Entregar un editable con sus dependencias o un archivo de ejecución verificado en destino. |

## Vehículos, conjuntos y rendimiento

| N.º | Skill original | Autor o equipo | Aplicación al SJ413Q |
| ---: | --- | --- | --- |
| 24 | [vehicle-artist](https://github.com/proyecto26/blender-ai-plugin/blob/2075bdaec0cf5e788dc2be07b5f1d6c1b8e054be/skills/vehicle-artist/SKILL.md) | proyecto26 | Fijar postura, distancia entre ejes y cabina antes de detallar paneles. |
| 25 | [hard-surface](https://github.com/proyecto26/blender-ai-plugin/blob/2075bdaec0cf5e788dc2be07b5f1d6c1b8e054be/skills/hard-surface/SKILL.md) | proyecto26 | Separar cortadores, resolver el corte antes del bisel y respetar las juntas constructivas. |
| 26 | [procedural-modeling](https://github.com/proyecto26/blender-ai-plugin/blob/2075bdaec0cf5e788dc2be07b5f1d6c1b8e054be/skills/procedural-modeling/SKILL.md) | proyecto26 | Barrer un perfil entre anclajes para cables y mangueras y probar extremos de los parámetros. |
| 27 | [scene-assembly](https://github.com/proyecto26/blender-ai-plugin/blob/2075bdaec0cf5e788dc2be07b5f1d6c1b8e054be/skills/scene-assembly/SKILL.md) | proyecto26 | Dividir conjuntos editables y reutilizar datos de piezas repetidas. |
| 28 | [asset-optimization](https://github.com/proyecto26/blender-ai-plugin/blob/2075bdaec0cf5e788dc2be07b5f1d6c1b8e054be/skills/asset-optimization/SKILL.md) | proyecto26 | Ordenar los lotes por coste y comparar los triángulos tras cada reducción. |
| 29 | [collision-proxy](https://github.com/proyecto26/blender-ai-plugin/blob/2075bdaec0cf5e788dc2be07b5f1d6c1b8e054be/skills/collision-proxy/SKILL.md) | proyecto26 | Usar envolventes sencillas por volumen para filtrar pares que merecen inspección. |
| 30 | [lod-pipeline](https://github.com/proyecto26/blender-ai-plugin/blob/2075bdaec0cf5e788dc2be07b5f1d6c1b8e054be/skills/lod-pipeline/SKILL.md) | proyecto26 | Evaluar la silueta a la distancia de uso sin imponer niveles de detalle adicionales. |
| 31 | [lookdev](https://github.com/proyecto26/blender-ai-plugin/blob/2075bdaec0cf5e788dc2be07b5f1d6c1b8e054be/skills/lookdev/SKILL.md) | proyecto26 | Comparar arcilla y material con iluminación fija para separar forma de sombreado. |
| 32 | [qa-review](https://github.com/proyecto26/blender-ai-plugin/blob/2075bdaec0cf5e788dc2be07b5f1d6c1b8e054be/skills/qa-review/SKILL.md) | proyecto26 | Respaldar defectos con vistas y medidas. Declarar zonas que quedaron sin comprobar. |

## Referencias, mecanismos y Three.js

| N.º | Skill original | Autor o equipo | Aplicación al SJ413Q |
| ---: | --- | --- | --- |
| 33 | [vehicle](https://github.com/duolahypercho/zstack/blob/74f7786e9931b9ced858a0e2df880f23e4c2430e/skills/vehicle/SKILL.md) | duolahypercho | Calibrar sobre hitos conocidos, probar continuidad de reflejos y recorrer el giro útil de cada panel. |
| 34 | [threejs-product-lowpoly](https://github.com/doofly/blender-threejs-product-skills/blob/3d8a23e808b8af13d4063f649e22a5a86aac451f/skills/threejs-product-lowpoly/SKILL.md) | doofly | Optimizar localmente sin perder pivotes, piezas seleccionables ni el contorno al acercar. |
| 35 | [threejs-product-basecolor](https://github.com/doofly/blender-threejs-product-skills/blob/3d8a23e808b8af13d4063f649e22a5a86aac451f/skills/threejs-product-basecolor/SKILL.md) | doofly | Si se añaden mapas, separar UV de origen y destino y excluir luz del color base. |
| 36 | [threejs-product-lighting](https://github.com/doofly/blender-threejs-product-skills/blob/3d8a23e808b8af13d4063f649e22a5a86aac451f/skills/threejs-product-lighting/SKILL.md) | doofly | Comprobar el producto en órbita alta y baja con luz propia del visor. |
| 37 | [reference-modeling](https://github.com/colinurbs/claude-modeling-skills/blob/cbdac4f0d607a36f71642355de2bd2e8278e65e8/skills/reference-modeling/SKILL.md) | colinurbs | Construir rines por revolución y replicar taladros alrededor del eje común. |
| 38 | [blender-image-to-3d](https://github.com/majidmanzarpour/blender-game-skills/blob/f5a1a73aad4a75911185df76dcafd60b1a506c6d/skills/blender-image-to-3d/SKILL.md) | majidmanzarpour | Anotar supuestos y comparar la silueta con una referencia desde la misma cámara. |
| 39 | [blender-modeling-workflow](https://github.com/ifBars/blender-agent-studio/blob/3f4fc0a26825806beee455b7831ca56b3b70f045/plugins/blender-agent-studio/skills/blender-modeling-workflow/SKILL.md) | ifBars | Medir geometría evaluada y comprobar interfaces de unión además de dimensiones globales. |
| 40 | [threejs-blender-glb-pipeline](https://github.com/nicksonthc/ghibli-threejs/blob/7bf1a5858914d70f9e308df55dc91aa09f608322/skills/threejs-blender-glb-pipeline/SKILL.md) | nicksonthc | Conservar nombres, ejes y anclajes al pasar de Blender al cargador de Three.js. |
| 41 | [blender-product-render](https://github.com/jokull/jokull-skills/blob/869c1a8ae6d6eaa91dea970c57483df240bf1ec0/skills/blender-product-render/SKILL.md) | jokull | Repetir poses de control con encuadres reproducibles y revisar juntas las vistas. |
| 42 | [bpy](https://github.com/mattjamo/bpy_skill/blob/3be7e5fafb9aca1e308c9f7152c5a01887ae3ef8/SKILL.md) | mattjamo | Comprobar el resultado de operadores de Blender y convertir unidades una vez. |
