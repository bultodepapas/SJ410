# Configurador del SJ413Q

[Ver el carro original](https://sj410.vercel.app/) · [Abrir la última suspensión modificada](https://sj410.vercel.app/?suspension=latest) · [Probar el color arena sin mataburros y con espirales](https://sj410.vercel.app/?color=c89d64&mataburros=0&suspension=d84)

En **Vehículo** o **Despiece**, abre **Configurar**. Puedes girar y acercar el carro mientras eliges opciones. **Ver original** conserva la cámara y tu combinación. Para regresar, elige **Ver mis cambios**. La flecha circular junto al botón de enlace restablece todos los ajustes.

## Pista de obstáculos

En **Vehículo**, pulsa **Probar en pista** (en móvil, **Pista**). El recorrido usa los colores, accesorios, cristales, luces, aperturas y piezas visibles del visor. Puedes abrir las puertas, el capó o el portón durante la marcha. **Sin chasis** oculta el bastidor. **Sin carrocería** conserva el bastidor y los sistemas mecánicos. **Solo suspensión** aísla los dos puentes con sus ruedas.

Para comparar los montajes, pausa, pulsa **Cruce de ejes** y elige **Eje delantero**. La cámara aísla la suspensión automáticamente y deja el carro en el metro 25. Cambia entre **Original** y **Modificada** y arrastra para mirar alrededor. Prueba también **Eje trasero** y **Conductor**. Al salir de las cámaras de eje se recupera la selección de piezas anterior si no la modificaste.

El circuito de 84 m tiene cuatro sectores de 21 m. La referencia visual viene de las [fotos del Jimny en montículos alternados](https://clicccar.com/2018/07/29/613294/) y la [pista todoterreno de Balocco](https://www.baloccoprovingground.com/en-us/Pages/Track/Off-Road.aspx). La geometría es propia. El suelo usa [Rocky Trail de Poly Haven](https://polyhaven.com/a/rocky_trail) con [licencia CC0](https://polyhaven.com/license). Los PNG de color y normales OpenGL se derivan de los mapas JPG de 1K, con las normales reducidas a 512 píxeles.

Pulsa **Vibración simulada**. La gráfica pequeña compara la aceleración del piso del conductor por tramo. El subrayado identifica el montaje activo. La línea vertical sigue al carro y las bandas ámbar señalan dónde la D84 sale del recorrido provisional. En el informe puedes elegir la vuelta completa, un tramo, un hueco o un lomo aislado, seleccionar conductor o banca trasera y descargar los datos en CSV. Los milímetros del visor indican el recorrido de cada rueda respecto a la caja. La velocidad de reproducción conserva el ensayo de pista a 10,08 km/h.

Consulta el [método, los parámetros y los resultados](ensayo-suspension.md). Las ballestas tienen una rigidez supuesta. La D84 usa las curvas del estudio R75. Faltan ensayos instrumentados del vehículo.

Para verificar el ensayo en WebKit, genera la copia con `pnpm offline`, instala el motor con `pnpm exec playwright install webkit` y ejecuta `node tests/trail.mjs`. El mismo comando admite la URL del visor como argumento.

## Vidrios

En **Configurar → Vidrios** elige **Claro**, **Original**, **Medio** u **Oscuro**, o mueve los tres controles por separado. **Traseros** incluye los dos vidrios fijos y la luneta del portón. Los porcentajes representan la oscuridad visual simulada. **Tinte** aplica un tono común. La flecha junto al tinte quita solo el color y la de arriba restablece todos los vidrios. [Ver tinte bronce con asientos coñac](https://sj410.vercel.app/?asientos=b66c37&parabrisas=25&puertas=50&traseros=60&tinte=ac7144).

## Colores y acabados

Elige **Carrocería**, **Rines**, **Techo**, **Aletines**, **Defensas** o **Asientos**. Cada pieza tiene una paleta y un cuentagotas. La flecha junto al nombre del tono restaura solo la pieza activa. **Igualar carrocería** copia el color actual de la chapa. Puedes cambiarlo después por separado.

- **Asientos** cambia el vinilo de las dos sillas delanteras, los apoyacabezas y la banca trasera. **Ribetes** permite elegir otro color para los bordes. Pulsa **Ver interior** para aislar la cabina y **Ver carro** para volver. [Probar tapicería coñac con ribetes de lino](https://sj410.vercel.app/?asientos=b66c37&ribetes=e0cdb0).
- **Rines** incluye el repuesto. Se conservan el borde pulido, el emblema, las válvulas y el contraste de los radios.
- **Techo** cambia la fibra del techo y los laterales alrededor del vidrio. La parrilla, el tapizado y los sellos mantienen su acabado.
- **Aletines** cambia las cuatro extensiones de fibra. El color se conserva al desmontarlas. Puedes volver a montarlas desde la paleta.
- **Defensas** agrupa los dos parachoques y el mataburros si está montado. **Pintura** y **Rugosa** admiten cualquier tono. **Cromo** y **Acero inoxidable** usan sus propios tonos y reflejos. Tocar una muestra en un acabado metálico vuelve a la pintura. [Probar rines bronce, techo marfil y defensas cromadas](https://sj410.vercel.app/?color=264e43&rines=b88751&techo=eee6cd&acabado=cromo).
- **Pintura satinada** aumenta la rugosidad de la chapa y difumina los reflejos del barniz. El acabado inicial es brillante.
- **Polvo en ruedas** aplica por defecto una capa ligera en las llantas y los rines. El repuesto recoge menos polvo. Desactívala para limpiar las cinco ruedas. [Comparar con pintura satinada y ruedas limpias](https://sj410.vercel.app/?satinado=1&polvo=0).

## Equipamiento

- **Exploradoras** permite montar o quitar las dos de la defensa, las dos del parabrisas y las cuatro del techo, por grupo o juntas. Si retiras un soporte, se conserva la selección de ese grupo. En **Luces** solo se pueden encender los grupos montados. [Ver sin exploradoras](https://sj410.vercel.app/?exploradoras=0) · [Solo las del parabrisas](https://sj410.vercel.app/?exploradoras=parabrisas).
- **Mataburros** retira la defensa tubular con sus dos exploradoras. El parachoques, las direccionales y la placa siguen en el carro.
- **Parrilla de techo** retira la estructura y sus cuatro luces. La antena queda en la carrocería.
- **Aletines** cambia los cuatro pasos de rueda a la vez. **Montados** incluye la fibra, los burletes y las fijaciones. [Retirados](https://sj410.vercel.app/?aletines=0) deja seis orificios por arco. [Chapa original](https://sj410.vercel.app/?aletines=original) muestra el panel sin perforar. Para apreciar la diferencia, elige la vista lateral y acerca la cámara.
- **Suspensión** alterna entre las ballestas de R67 y los espirales de Confort D84. Pulsa **Ver ejes** para comparar ambos montajes sin carrocería ni ruedas. **Delantero** y **Trasero** acercan la cámara al eje elegido. **Ambos** vuelve a encuadrar el conjunto y **Ver carro** recupera el vehículo. Los enlaces anteriores con `suspension=r75` o `suspension=d79` abren D84.

El botón de enlace copia la combinación. La dirección conserva las opciones al recargar el sitio. No incluye la cámara, las luces encendidas ni las piezas ocultas manualmente. Los bancos mecánicos y eléctricos siguen siendo modelos de referencia independientes.

## Iluminación y materiales

El vehículo completo abre en **Exterior**. El sol proyecta sombras sobre el SJ y el asfalto. El cielo y la montaña se reflejan en el barniz, los vidrios y los espejos. **Estudio** ofrece luz neutra para comparar colores. El visor pasa al estudio al aislar sistemas o abrir un corte. Al recuperar el carro vuelve al entorno elegido. Si el entorno exterior no se puede cargar, el estudio sigue disponible.

El capó cerrado y brillante recibe además el reflejo de la cabina desde una segunda cámara. La penumbra de la sombra solar crece con la distancia al suelo. Una sombra de contacto separada sigue las huellas de las llantas y los bajos del vehículo. La rugosidad, el polvo, el polarizado y las luces son aproximaciones visuales. El paisaje es un escenario virtual, sin relación con la ubicación de la unidad.

Además de la oclusión de pantalla, `sky.bin` guarda la fracción de luz ambiental visible en cada vértice del SJ armado. El cálculo usa 80 direcciones y excluye el vidrio y los accesorios que se pueden retirar. Se atenúa al abrir paneles y se desactiva al aislar, cortar, ocultar piezas o separar el vehículo. La variante D84 conserva la estimación del R67 para las superficies comunes. Si el mapa falta o cambia la distribución de vértices, sigue disponible la oclusión de pantalla.

Los recursos de iluminación están en `web/public/light/` y se incluyen en la copia portátil. Las dos texturas PNG se generan a partir de recursos de [Poly Haven con licencia CC0](https://polyhaven.com/license).

- [Red Hill Curve](https://polyhaven.com/a/red_hill_curve) de Greg Zaal aporta la panorámica HDR de 2048 × 1024. Se limita su radiancia para almacenarla en RGB de 8 bits por canal y el sol se representa por separado con una luz direccional.
- [Asphalt 01](https://polyhaven.com/a/asphalt_01) de Charlotte Baglioni y Dario Barresi aporta la luminosidad y las normales del asfalto a 1024 × 1024. La textura principal se repite cada 2,1 m.

Para reproducir los mapas desde la raíz con Node 24, Playwright y Chrome, usa el GLB publicado y los tres archivos de Poly Haven. Al cambiar el modelo vuelve a generar `sky.bin` y las miniaturas.

```sh
node scripts/pack-light.mjs red_hill_curve_2k.hdr asphalt_01_diff_1k.jpg asphalt_01_nor_gl_1k.png
node scripts/bake-sky.mjs
pnpm views
```

La [guía de realismo](investigacion-realismo.md) reúne las referencias y las comprobaciones visuales para cada efecto.

## Procedencia y alcance

El modelo web principal es el R67 de 9.666 objetos. La conversión de suspensión se exporta en su posición de reposo. Sustituye la rama de ejes de 1.153 objetos por 478 elementos de los puentes y 435 piezas de la conversión, incluidos cuatro resortes y dos barras Panhard. También intercambia los dos pasos interiores de rueda y siete elementos de combustible y escape. El resto del carro conserva la geometría del visor. La animación de pista solo ilustra el recorrido y no valida un montaje físico.

Los aletines se cargan junto con el SJ. El visor sustituye 168 elementos antiguos y cuatro paneles de R67 por las 104 piezas de fibra, burletes y fijaciones del banco de aletines R75 y cuatro paneles. El banco aporta dos versiones de la chapa, una con orificios y otra sin ellos. Las posiciones de las fijaciones son aproximadas. Para reproducir la exportación con Blender 5.3 y el banco local, usa una carpeta nueva y compara ambos archivos con los publicados.

```sh
root="$PWD"
mkdir -p .work
trial=$(mktemp -d "$root/.work/aletines.XXXXXXXX")
mkdir -p "$trial/web/src" "$trial/scripts"
cp model/SJ413Q_1984_Aletines_Banco.blend "$trial/banco.blend"
cp scripts/piece-index.mjs "$trial/scripts/"
blender -b -t 3 --factory-startup --offline-mode --disable-autoexec \
  --disable-depsgraph-on-file-load "$trial/banco.blend" --python-exit-code 1 \
  -P model/export-aletines.py -- "$trial/.work/raw"
(cd "$trial" && node "$root/model/pack.mjs" --trace && node scripts/piece-index.mjs)
cmp "$trial/web/public/model/sj413q.glb" web/public/model/aletines.glb
cmp "$trial/web/src/pieces.json" web/src/aletines.json
```

El montaje Confort D84 se exporta en reposo (F31). Sustituye los ejes y la dirección completos y actualiza los cardanes, la columna, las mangueras de freno, el escape, las líneas de combustible y los pasos en la carrocería. Las piezas siguen a su sistema durante el despiece. Los trazos de juntas del banco de estudio se omiten. La pista aplica una deformación visual a la geometría de reposo. El cálculo dinámico no valida interferencias, resistencia ni fabricación.

El archivo de espirales se descarga solo al pedir la variante. El visor incluye en la URL la huella del GLB registrada en el índice de piezas para evitar que se reutilice la geometría de una entrega anterior. Para reproducirlo en el taller hace falta el editable local SJ413Q_1984_Confort_D84.blend de Blender 5.3. El exportador verifica la copia por SHA-256. El repositorio público del visor conserva los editables anteriores de R47 y las pruebas de los GLB publicados.

Desde la raíz, con Blender en el PATH y Node 24, crea una carpeta temporal y empaqueta allí la variante para mantener intactos el carro y su índice.

```sh
root="$PWD"
mkdir -p .work
trial=$(mktemp -d "$root/.work/espirales.XXXXXXXX")
mkdir -p "$trial/web/src" "$trial/scripts"
cp model/SJ413Q_1984_Confort_D84.blend "$trial/car.blend"
cp scripts/piece-index.mjs "$trial/scripts/"
blender -b -t 4 --factory-startup --offline-mode --disable-autoexec \
  --disable-depsgraph-on-file-load "$trial/car.blend" --python-exit-code 1 \
  -P model/export-suspension.py -- "$trial/.work/raw"
(cd "$trial" && node "$root/model/pack.mjs" --trace && node scripts/piece-index.mjs)
cmp "$trial/web/public/model/sj413q.glb" web/public/model/espirales.glb
cmp "$trial/web/src/pieces.json" web/src/espirales.json
```

Para probar el visor usa `pnpm check`, `pnpm offline`, `node tests/configurator.mjs` y `pnpm check:viewer`. La copia portátil incluye la suspensión alternativa y funciona sin red. La opción de copiar un enlace solo aparece al abrir la web.
