# Flujo del repo

Ejecuta desde la raíz. Usa solo la rama que produzca la entrega solicitada. Las recetas permiten ensayar en una carpeta nueva y medir el candidato antes de actualizar los derivados del repo.

## Elegir la base

Para una mejora incremental usa el editable del README y consulta el informe que identifica [revision.py](../scripts/revision.py). El manifiesto de cada informe corresponde a su entrega. Los GLB compartidos cambian en las posteriores. Para reproducir una revisión anterior consulta el campo `input` de su registro y las instrucciones de esa revisión. Por ejemplo, `model/optics/build.py` genera un script autónomo que recibe R43 y produce R44. Ejecutarlo sobre R44 repetiría la operación y fallaría la comprobación de escena.

## Inventario de R34

- Si necesitas los originales privados, comprueba `shasum -a 256 -c references/SHA256SUMS`. Si falla una huella, identifica el archivo que cambió antes de usarlo como referencia. Mantén el manifiesto recibido.
- Busca un `inspection.json` reciente en `.work/`, por ejemplo en `.work/win/`. Comprueba procedencia y versión. Si importa la vigencia y se desconoce el origen, genera otro. `model/inspect_scene.py` lee F31, limita subdivisiones y biseles, y escribe también `guides.txt`. Es un inventario de trabajo. Las dimensiones de objeto y las caras de la malla base no describen necesariamente la envolvente mundial evaluada.
- Si necesitas Blender, comprueba `blender --version` o la ubicación instalada. El repo usa 5.3 para el carro. La escena completa superó los 12 GiB del contenedor de Uranio. Evita cargas simultáneas de esa escena. Un comando que importa `bpy` corre dentro de Blender.

## Preparación local

Ejecuta las recetas siguientes en una misma sesión de shell. La función recibe escena guardada, script y salida. Para cambios manuales redirige `carro` o `banco` a la copia editada.

```sh
raiz="$PWD"
mkdir -p .work
ensayo=$(mktemp -d "$raiz/.work/blender.XXXXXXXX")
original="$raiz/references/R34/SJ413Q_R34.blend"
banco="$raiz/model/SJ413Q_1984_Herrajes.blend"
medir="$raiz/.agents/skills/blender-sj413q/scripts/medir.mjs"
blender_sj413q_escena() {
  mkdir -p "$3" || return 1
  blender -b -t 4 --factory-startup --offline-mode --disable-autoexec \
    --disable-depsgraph-on-file-load "$1" --python-exit-code 1 -P "$2" -- "$3"
}
```

Para generar y consultar un inventario nuevo, ejecuta lo siguiente con la preparación anterior.

```sh
blender_sj413q_escena "$original" model/inspect_scene.py "$ensayo/inspection" &&
python3 .agents/skills/blender-sj413q/scripts/buscar_r34.py "$ensayo/inspection/inspection.json" "Door swing -1"
```

## Windows y Uranio

Si el trabajo remoto está autorizado, usa `scripts/blender-windows.sh model/inspect_scene.py "$original" "$ensayo/inspection"` para sustituir la primera línea. Ambos lanzadores reciben `script entrada salida` y pueden guardar la entrada en caché por SHA-256. Envía un script autónomo. El original de Drive contiene fotos y placa.

- **Windows** (`devil`). `scripts/blender-windows.sh` acepta `.blend` y `.glb.gz`. Comprueba la versión configurada antes de guardar y reabrir el carro. En R44 se verificó la animación con Blender 5.3.
- **Uranio**. Si falla SSH comprueba `ssh vscode-uranio-jump 'pct status 611'`. Con el contenedor activo consulta `ssh blender-uranio 'blender --version | head -1'`. Para renders aislados usa `scripts/blender-remote.sh` con `.blend`. Si falta `nvidia-smi`, consulta los dispositivos de Cycles con `get_devices()` y revisa el tipo de dispositivo activo como en `model/optics/render.py`.
- **Compatibilidad**. Al reabrir, cambia la escena al banco correcto y usa `frame_set` en estados distintos e intermedios. Lee la propiedad animada, por ejemplo la intensidad de emisión del nodo. En Uranio 5.2.6 los valores de R44 permanecieron en F31. El script de render repone valores en memoria para imágenes fijas. Verifica el movimiento original en la versión de autoría sin ese ajuste y evita sobrescribir la fuente desde la anterior.

## Geometría y materiales web

`model/export.py` toma las mallas, curvas y textos visibles con render habilitado en F31. `system()` prueba primero ancestros y luego reglas sobre la primera colección, nombre y posición. El valor por defecto es `body`.

1. Busca el nombre exacto en `datos/sistemas.json` del informe vigente. `system()` asigna la raíz y `branch()` puede asignar un subgrupo como `body_screen`. Para investigar un fallo comprueba padres, primera colección, visibilidad y orden de las reglas en la revisión afectada. El inventario privado de R34 solo describe el original.
2. Si el fallo es de aspecto, revisa `pbr()`. Usa `diffuse_color` y valores de Principled con excepciones por nombre para `Onyx body`, vidrios y ópticas. Los nodos procedurales del original no viajan intactos. `export.py` reduce biseles a un segmento, desactiva los menores de 1,2 mm o en objetos de más de 300 polígonos y apaga las normales ponderadas. Investiga las diferencias entre el editable y la copia simplificada.
3. `triangles()` conserva normales por esquina y ajusta orientación al reflejar. Las coordenadas deben tener valor absoluto menor de 3,2767 m por eje. La retícula de 0,1 mm se aplica en el hijo con escala `0.0001`. Conserva la raíz animada en metros. El registro de 12 bytes transporta posiciones y normales. Para añadir texturas habría que ampliar exportación, indexación, atributos, materiales y pruebas.
4. Si la óptica sale negra o se encienden juntas bajas y altas, sigue `sj_light` → `extras.lamp` → `material.userData.lamp` en `web/src/lamps.js`. Conserva la clave `(mat, motion, channel)` para separar canales y piezas móviles con acabado compartido. Revisa `alphaMode` de la lente y compara reposo y encendido desde la misma cámara.
5. `model/pack.mjs` lee `.work/raw/{scene.json,triangles.bin}` respecto al directorio actual, agrupa por sistema y material y usa Meshoptimizer. Sus 700 000 triángulos son un objetivo condicionado por el error geométrico. Compara bytes, triángulos, materiales, centro y dimensiones por sistema. Prioriza los lotes caros y compara perfiles, piezas aisladas y acercamientos. Determina el efecto en llamadas de dibujo en el visor si importa el rendimiento. Conserva los internos que aparecen en el despiece.

Para exportar un candidato, sin sobrescribir el GLB de trabajo, usa la preparación anterior. Los módulos de Node se resuelven desde el repo y las rutas de datos desde el ensayo.

```sh
carro=$(python3 .agents/skills/blender-sj413q/scripts/revision.py --modelo) &&
blender_sj413q_escena "$carro" model/export.py "$ensayo/.work/raw" &&
(cd "$ensayo" && node "$raiz/model/pack.mjs" --trace) &&
node "$medir" "$ensayo/web/public/model/sj413q.glb"
```

Si ya tienes la carpeta `raw` de un candidato, úsala como `$ensayo/.work/raw` y ejecuta solo el empaquetado y la medición. Para probar un editable modificado, asigna directamente su ruta a `carro`. El exportador altera modificadores en memoria y pasa a F119 para medir las puertas después de extraer F31. Evita guardar ese estado como editable.

## Escena del despiece

Para cambiar solo animación o cámara reutiliza el GLB. Si acabas de empaquetar uno en el ensayo, omite la copia. `scripts/assembly-input.mjs` descomprime Meshopt antes de que Blender importe el modelo. Pasa el gzip a Python después de `--`.

```sh
mkdir -p "$ensayo/web/public/model" "$ensayo/model"
cp -n web/public/model/sj413q.glb "$ensayo/web/public/model/"
(cd "$ensayo" && node "$raiz/scripts/assembly-input.mjs") &&
blender -b -t 4 --factory-startup --offline-mode --disable-autoexec \
  --python-exit-code 1 -P model/assembly.py -- "$ensayo/.work/sj413q.glb.gz" "$ensayo/model"
```

El visor usa `offsetAt` y `relativeOffsetAt` de `web/src/explosion.js`. `scripts/assembly-input.mjs` muestrea ambas trayectorias para Blender. Si cambia el recorrido, regenera el gzip. `model/assembly.py` reabre el despiece y comprueba jerarquía, posición, giro en poses de control y margen de cámara durante 360 fotogramas. Para identificar cruces por objeto sigue el procedimiento de `docs/parabrisas/README.md` con `--trace` y `scripts/assembly-sweep.mjs --objects`. Cero pares nuevos admite cruces ya presentes en la pose inicial.

## Herrajes

Para reproducir la reparación a partir del original sigue `docs/reparacion/herrajes.md`, incluido el control del GLB reimportado. Para exportar el banco ya reparado, `model/parts.py` identifica siete raíces `EMPTY` por los prefijos `01`–`07`. Traduce el nombre tras ` / ` y antes del primer punto con `PARTS`. Al añadir o renombrar una pieza revisa ese diccionario, la selección recursiva y los atributos `group`, `label` y `part`. Las vistas 01 y 02 repiten componentes. Exporta una sola animación `SCENE` muestreada, sin UV, mesa, luces ni cámaras.

```sh
blender_sj413q_escena "$banco" model/parts.py "$ensayo/web/public/model" &&
node "$medir" "$ensayo/web/public/model/parts.glb" 05 34
```

Compara con el banco y [las poses de control](taller.md#movimiento-y-contacto). El visor fija el tiempo en `(13 + 52*t) / 24` segundos, limitado por la duración del clip. Un cambio de rango o fps afecta también a ese cálculo y a la medición por fotograma.

## Verificar el destino correcto

- **Entorno web**. Usa Node 24 y pnpm 11 según `README.md` y `package.json`. Si faltan dependencias, `pnpm install --frozen-lockfile`. Si Node no está en PATH en este Mac, comprueba `$HOME/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin/node`.
- **Modelos**. `pnpm check` lee los archivos instalados. Para un ensayo aislado compara el GLB con `medir.mjs` y contrasta altas, bajas y cambios de grupo con `raw/systems.json`. Las mallas de la escena, los objetos exportados y las primitivas del GLB son recuentos distintos. Documenta los cambios por nombre antes de modificar expectativas en las pruebas.
- **Derivados**. Al actualizar la entrega, conserva primero ediciones manuales. `pnpm pack:model` en la raíz reemplaza el GLB del carro. Si existe el índice de selección por cara, al instalar el GLB del ensayo regenera el índice con `node scripts/piece-index.mjs "$ensayo/.work/raw/trace.json"` desde la raíz. La traza debe proceder del mismo empaquetado. `pnpm views` regenera las cinco miniaturas con Chrome cuando cambia su apariencia. `pnpm offline` genera `web/dist/` y reemplaza `SJ413Q.html`. Después, `pnpm check:viewer` abre ese HTML con Chrome y Playwright y guarda capturas en `.work/screens/`. Mira las vistas afectadas. Un recuento correcto no garantiza la clasificación de cada pieza.
- **Alcance**. Si solo se solicitó un informe, conserva intactos los modelos y los derivados publicados. Para una entrega de Blender vuelve a abrir el archivo guardado, comprueba dependencias y registra qué poses y vistas revisaste.

## Privacidad de las referencias

Guarda fotos de terceros, diagramas y manuales en `privado/`. Conserva los originales de Drive en `references/R34/`. Las fotos propias del carro están autorizadas, pero el flujo público actual conserva las referencias por separado. Publica enlaces, observaciones y renders propios cuando corresponda. Para una copia pública de Blender revisa `model/public_copy.py`. Elimina todas las imágenes de la copia en memoria y reabre el archivo guardado. Verifica también materiales y dependencias.

Para ampliar el archivo local, busca primero por código OEM, pieza y variante en `privado/indice.json`. Confirma cada código en la figura y las notas del catálogo. Si existe el archivo privado, sigue el ejemplo de `privado/herramientas/r44.py`. Registra URL de procedencia, página o toma, variante, dimensiones y SHA-256. Compara también la composición de las fotos porque un recorte cambia la huella. Integra la nueva ficha en el generador `privado/herramientas/archivo.py` antes de ejecutarlo desde la raíz. Comprueba que se puede encontrar y abrir en `privado/index.html` y actualiza el manifiesto privado de los archivos modificados.

Antes de publicar comprueba las rutas privadas con `git check-ignore`, revisa `git diff --cached --name-only` y ejecuta `node scripts/check-public.mjs`. Este control examina rutas de `git ls-files` y firmas en los Blender del árbol de trabajo. Revisa también las imágenes públicas y archivos nuevos sin seguimiento. Conserva el historial anterior.
