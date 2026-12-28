# Suzuki SJ413Q · 1984

La [auditoría de Blender y del visor](docs/auditoria/README.md) documenta interferencias, movimientos y piezas pendientes. El [plan de reparación](docs/auditoria/plan.md) ordena las correcciones y sus pruebas de aceptación.

El [visor de Three.js](web/) abre el carro completo. El archivo local `SJ413Q.html` se puede abrir con doble clic en un navegador con WebGL 2, incluso sin conexión. Para crear esa copia después de clonar el repositorio, ejecuta `pnpm install --frozen-lockfile` y `pnpm offline` con Node.js 24 y pnpm 11. El HTML generado se guarda fuera del control de versiones.

![Vista del SJ413Q en perspectiva con los controles y las cinco cámaras](docs/visor.png)

## Inspección

- **Vehículo** permite girar, acercar, elegir cámara y abrir el capó o las puertas. Haz clic sobre una pieza para ver su conjunto. El botón de encuadre centra lo que esté visible.
- **Sistemas** muestra 20 conjuntos. Pulsa un nombre para aislarlo o el ojo para ocultarlo. Elige **Mostrar todo** para recuperar el carro.
- **Despiece** separa los conjuntos respecto al chasis. Puedes arrastrar el control o reproducir el movimiento en ambos sentidos.
- **Herrajes** muestra 137 mallas distribuidas en siete conjuntos de la puerta delantera izquierda. Puedes seleccionar piezas como el resorte, el cilindro o el retenedor.
- **Cámara** se controla con el ratón o el tacto. Arrastra para girar, acerca con la rueda o un pellizco y desplaza con el botón derecho o dos dedos. Con el visor enfocado funcionan las flechas, +, − e Inicio.

## Blender

Abre [SJ413Q_1984_Despiece.blend](model/SJ413Q_1984_Despiece.blend) en Blender 5.3. Pulsa la barra espaciadora para reproducir 15 segundos a 24 fps. Hay 20 mallas editables en cinco colecciones de sistemas y un estudio con tres luces y cámara animada.

| Fotogramas | Acción |
| --- | --- |
| 1–23 | Vehículo ensamblado |
| 24–60 | Apertura de ambas puertas a 54° |
| 84–120 | Cierre de puertas |
| 144–228 | Separación de los sistemas |
| 276–360 | Ensamblaje |

La escena animada deriva de las mallas simplificadas del visor. Para editar tornillería, piezas individuales, modificadores, materiales procedurales o mecanismos internos, trabaja sobre una copia del [modelo original R34](references/R34/SJ413Q_R34.blend). La [escena de herrajes](references/R34/SJ413Q_R34_Parts.blend) conserva la animación de taller original.

### Trabajar con Codex

La skill local [`$blender-sj413q`](.agents/skills/blender-sj413q/SKILL.md) reúne las técnicas de [42 skills de Blender](.agents/skills/blender-sj413q/references/fuentes.md) adaptadas al carro. Permite buscar piezas en el inventario R34 y medir los GLB sin abrir Blender. Prueba con «`$blender-sj413q`, compara el rotor y el cuerpo del cilindro del grupo 05 en los fotogramas 1, 34 y 66».

## Fuentes y alcance

Se copiaron los cuatro archivos de la [carpeta R34 de Drive](https://drive.google.com/drive/folders/1Knqx0e4wzF54O-F10u-ksrtM0o85ho2o), incluidos el [informe con fotografías](references/R34/SJ413Q_R34_Inspection.html) y la [lámina de inspección](references/R34/SJ413Q_R34_Preview.png). El [manifiesto SHA-256](references/SHA256SUMS) contiene las huellas recibidas de Drive.

El visor conserva los 9.231 objetos visibles del fotograma 31 como 20 conjuntos agrupados por sistema y material. El GLB del carro ocupa 9,62 MB. La conversión reduce triángulos y biseles y adapta los materiales para la luz del navegador. La apertura del capó usa el eje R13 y los 58° de la guía R30. Las puertas usan los pivotes y giros entre los fotogramas 31 y 119. Los herrajes se exportan por separado con su animación hasta el fotograma 66.

Las distancias del despiece son ilustrativas. Los recorridos y las medidas de piezas ocultas requieren contraste físico. Las [referencias de SJ410, SJ413, Jimny y Samurai](docs/referencias.md) identifican las diferencias de versión que conviene revisar antes de modelar o comprar piezas.

El modelo reproduce la placa del vehículo. Los originales incluyen fotografías. Revisa estos datos antes de compartir el proyecto. Solo `web/dist/` es necesario para servir la web.

## Desarrollo y pruebas

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Abre [el visor local](http://127.0.0.1:5173/). Para obtener la web estática, ejecuta `pnpm build`. Para generar además el HTML portátil, ejecuta `pnpm offline`. Los GLB, las fuentes y las miniaturas se sirven localmente. El navegador de producción funciona sin conexión a Blender o Drive.

```sh
pnpm check
pnpm offline
pnpm check:viewer
```

La primera prueba comprueba los originales, la geometría, los pivotes y la reversibilidad de los herrajes. La prueba del visor usa Chrome instalado y Playwright sin peticiones HTTP. Las capturas quedan en `.work/screens/`.

## Regenerar desde los originales

Los scripts se ejecutan desde la raíz del repo. En este homelab, Windows tiene Blender 5.3 y memoria suficiente para la escena principal. Los alias de SSH se configuran en el equipo del operador. El script comprueba el SHA-256 en la caché, trabaja con una copia temporal y devuelve los resultados a la carpeta indicada.

```sh
scripts/blender-windows.sh model/export.py references/R34/SJ413Q_R34.blend .work/raw
pnpm pack:model
pnpm views
node scripts/assembly-input.mjs
scripts/blender-windows.sh model/assembly.py .work/sj413q.glb.gz model
scripts/blender-windows.sh model/parts.py references/R34/SJ413Q_R34_Parts.blend web/public/model
pnpm offline
```

También se puede usar `scripts/blender-remote.sh` en Uranio para el archivo de herrajes. La versión inicial de ese GLB se exportó allí con Blender 5.2.6 LTS. La escena completa superó los 12 GiB del contenedor durante la inspección. Para diagnóstico con más memoria, usa `scripts/blender-windows.sh model/inspect_scene.py references/R34/SJ413Q_R34.blend .work/inspection`.

En otro equipo con Blender 5.3, se puede exportar el carro sin SSH con el comando siguiente. Para los herrajes, sustituye el archivo, el script y el directorio de salida por los indicados arriba.

```sh
blender -b -t 4 --factory-startup --offline-mode --disable-autoexec --disable-depsgraph-on-file-load references/R34/SJ413Q_R34.blend --python-exit-code 1 -P model/export.py -- .work/raw
```

El empaquetador usa Meshoptimizer y los GLB incluyen metadatos para el visor. Regenerar sobrescribe los derivados. Guarda los cambios manuales de Blender en un archivo separado.

El símbolo de Suzuki procede de Simple Icons 14.15.0. Las fuentes locales son Barlow Condensed y Manrope. Los iconos de los controles son de Lucide.
