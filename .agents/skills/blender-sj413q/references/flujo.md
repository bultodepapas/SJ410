# Flujo del repo

Ejecuta desde la raíz. Usa solo la rama que produzca la entrega solicitada. Las recetas permiten ensayar en una carpeta nueva y medir el candidato antes de actualizar los derivados del repo.

## Inventario de R34

- Comprueba `shasum -a 256 -c references/SHA256SUMS`. Si falla una huella, identifica el archivo que cambió antes de usarlo como referencia. Mantén el manifiesto recibido.
- Busca un `inspection.json` reciente en `.work/`, por ejemplo en `.work/win/`. Comprueba procedencia y versión. Si importa la vigencia y se desconoce el origen, genera otro. `model/inspect_scene.py` lee F31, limita subdivisiones y biseles, y escribe también `guides.txt`. Es un inventario de trabajo. Las dimensiones de objeto y las caras de la malla base no describen necesariamente la envolvente mundial evaluada.
- Si necesitas Blender, comprueba `blender --version` o la ubicación instalada. El repo usa 5.3 para el carro. La escena completa superó los 12 GiB del contenedor de Uranio. Evita cargas simultáneas de esa escena. Un comando que importa `bpy` corre dentro de Blender.

Preparación local para las recetas siguientes en una misma sesión de shell. La función recibe escena guardada, script y salida. Para cambios manuales redirige `carro` o `banco` a la copia editada.

```sh
raiz="$PWD"
mkdir -p .work
ensayo=$(mktemp -d "$raiz/.work/blender.XXXXXXXX")
carro="$raiz/references/R34/SJ413Q_R34.blend"
banco="$raiz/references/R34/SJ413Q_R34_Parts.blend"
medir="$raiz/.agents/skills/blender-sj413q/scripts/medir.mjs"
blender_sj413q_escena() {
  mkdir -p "$3" || return 1
  blender -b -t 4 --factory-startup --offline-mode --disable-autoexec \
    --disable-depsgraph-on-file-load "$1" --python-exit-code 1 -P "$2" -- "$3"
}
```

Para generar y consultar un inventario nuevo, ejecuta lo siguiente con la preparación anterior.

```sh
blender_sj413q_escena "$carro" model/inspect_scene.py "$ensayo/inspection" &&
python3 .agents/skills/blender-sj413q/scripts/buscar_r34.py "$ensayo/inspection/inspection.json" "Door swing -1"
```

Si se trabaja con el homelab configurado para la tarea, `scripts/blender-windows.sh model/inspect_scene.py "$carro" "$ensayo/inspection"` sustituye la primera línea. La interfaz remota es `script entrada salida`. Windows acepta `.blend` y `.glb.gz`. `scripts/blender-remote.sh` en Uranio acepta `.blend` y se ha usado para el banco. Ambos transfieren el script y pueden almacenar la entrada en caché por SHA-256. Usa esa vía cuando el destino y el traslado de esos datos estén autorizados. El modelo contiene la placa y la inspección incluye fotos.

## Geometría y materiales web

`model/export.py` toma las mallas, curvas y textos visibles con render habilitado en F31. `system()` prueba primero ancestros y luego reglas sobre la primera colección, nombre y posición. El valor por defecto es `body`.

1. Obtén su ficha con `buscar_r34.py`. Comprueba padres, colección inicial, `visible_get()` y `hide_render`. Sigue el **orden de las reglas**. En el código inicial, la cubierta `R25 / GRP / continuous moulded top` de R21 puede ir a `rack` y los frenos delanteros de 02.2 a `axles`. Si existe, consulta `docs/auditoria/fidelidad.md`. Verifica la versión actual aislando los dos sistemas implicados.
2. Si el fallo es de aspecto, revisa `pbr()`. Usa `diffuse_color` y valores de Principled con excepciones por nombre para `Onyx body`, vidrios y ópticas. Los nodos procedurales del original no viajan intactos. `export.py` reduce biseles a un segmento, desactiva los menores de 1,2 mm o en objetos de más de 300 polígonos y apaga las normales ponderadas. Investiga las diferencias entre el editable y la copia simplificada.
3. `triangles()` conserva normales por esquina y ajusta orientación al reflejar. Las coordenadas deben tener valor absoluto menor de 3,2767 m por eje. La retícula de 0,1 mm se aplica en el hijo con escala `0.0001`. Conserva la raíz animada en metros. El registro de 12 bytes transporta posiciones y normales. Para añadir texturas habría que ampliar exportación, indexación, atributos, materiales y pruebas.
4. `model/pack.mjs` lee `.work/raw/{scene.json,triangles.bin}` respecto al directorio actual, agrupa por sistema y material y usa Meshoptimizer. Sus 700 000 triángulos son un objetivo condicionado por el error geométrico. Compara bytes, triángulos, materiales, centro y dimensiones por sistema. Prioriza los lotes caros y compara perfiles, piezas aisladas y acercamientos. Determina el efecto en llamadas de dibujo en el visor si importa el rendimiento. Conserva los internos que aparecen en el despiece.

Para exportar un candidato, sin sobrescribir el GLB de trabajo, usa la preparación anterior. Los módulos de Node se resuelven desde el repo y las rutas de datos desde el ensayo.

```sh
blender_sj413q_escena "$carro" model/export.py "$ensayo/.work/raw" &&
(cd "$ensayo" && node "$raiz/model/pack.mjs") &&
node "$medir" "$ensayo/web/public/model/sj413q.glb"
```

## Escena del despiece

Para cambiar solo animación o cámara reutiliza el GLB. Si acabas de empaquetar uno en el ensayo, omite la copia. `scripts/assembly-input.mjs` descomprime Meshopt antes de que Blender importe el modelo. Pasa el gzip a Python después de `--`.

```sh
mkdir -p "$ensayo/web/public/model" "$ensayo/model"
cp -n web/public/model/sj413q.glb "$ensayo/web/public/model/"
(cd "$ensayo" && node "$raiz/scripts/assembly-input.mjs") &&
blender -b -t 4 --factory-startup --offline-mode --disable-autoexec \
  --python-exit-code 1 -P model/assembly.py -- "$ensayo/.work/sj413q.glb.gz" "$ensayo/model"
```

`model/assembly.py` parte de una escena vacía y reabre `SJ413Q_1984_Despiece.blend`. Comprueba 20 sistemas, giros, desplazamientos y encuadre en ocho poses con ocupación entre 65 % y 99 %. Si cambias trayectorias, revisa también las poses intermedias y los cruces. El visor separa cada sistema mediante `offset * t` en `separate()`. Si introduces una separación escalonada, decide según el pedido si debe coincidir en ambos destinos.

## Herrajes

`model/parts.py` identifica siete raíces `EMPTY` por los prefijos `01`–`07`. Traduce el nombre tras ` / ` y antes del primer punto con `PARTS`. Al añadir o renombrar una pieza revisa ese diccionario, la selección recursiva y los atributos `group`, `label` y `part`. Las vistas 01 y 02 repiten componentes. Exporta una sola animación `SCENE` muestreada, sin UV, mesa, luces ni cámaras.

```sh
blender_sj413q_escena "$banco" model/parts.py "$ensayo/web/public/model" &&
node "$medir" "$ensayo/web/public/model/parts.glb" 05 34
```

Compara con el banco y [las poses de control](taller.md#movimiento-y-contacto). El visor fija el tiempo en `(13 + 52*t) / 24` segundos, limitado por la duración del clip. Un cambio de rango o fps afecta también a ese cálculo y a la medición por fotograma.

## Verificar el destino correcto

- **Entorno web**. Usa Node 24 y pnpm 11 según `README.md` y `package.json`. Si faltan dependencias, `pnpm install --frozen-lockfile`. Si Node no está en PATH en este Mac, comprueba `$HOME/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin/node`.
- **Modelos**. `pnpm check` o `node --test tests/*.test.js` leen los GLB de `web/public/model/` del repo. Para probar un candidato en el ensayo, copia `tests/models.test.js` y los dos GLB que quieras probar con la misma estructura relativa dentro de `$ensayo`. Ejecuta `ln -s "$raiz/references" "$ensayo/references"` para que la prueba lea los originales y luego `node --test "$ensayo/tests/models.test.js"`. Las pruebas comprueban los cuatro originales, 20 sistemas y 9.231 objetos, el chasis fijo, los giros hacia fuera y la reversibilidad de 137 mallas en siete grupos. Si cambia intencionalmente el inventario, justifica la variación por pieza y actualiza las expectativas pertinentes.
- **Derivados**. Al actualizar la entrega, conserva primero ediciones manuales. `pnpm pack:model` ejecutado en la raíz reemplaza el GLB del carro. `pnpm views` regenera las cinco miniaturas con Chrome cuando cambia su apariencia. `pnpm offline` genera `web/dist/` y reemplaza `SJ413Q.html`. Después, `pnpm check:viewer` abre ese HTML con Chrome y Playwright y guarda capturas en `.work/screens/`. Mira las vistas afectadas. Un recuento correcto no garantiza la clasificación de cada pieza.
- **Alcance**. Si solo se solicitó un informe, conserva intactos los modelos y los derivados publicados. Para una entrega de Blender vuelve a abrir el archivo guardado, comprueba dependencias y registra qué poses y vistas revisaste.
