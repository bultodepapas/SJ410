# R47 · Bujías, carburador y refrigeración

Abre [el vehículo](../../model/SJ413Q_1984_R47.blend) en Blender 5.3. La escena principal conserva el montaje en F31. Para recorrer el mecanismo, elige la escena **18 · Carburación y agua** o **Internos → Bujía, carburador y agua** en el visor. La bujía se presenta sin capuchón y el termostato sin carcasa para ver el resorte.

![Conjunto del banco de la R47](conjunto.png)

## Qué mirar

| Fotograma | Estado ilustrado | Comprobación visual |
| --- | --- | --- |
| 1 | Arranque en frío | El estrangulador cubre la entrada primaria. El plato del termostato está asentado. |
| 69 | Cebador liberado | Ya se ve el difusor primario. El circuito al radiador sigue cerrado. |
| 105 | Motor caliente | El plato se ha separado 8,5 mm de su asiento. El resorte está más corto. |
| 135 | Demanda parcial | El eje primario ha girado hasta 48°. El secundario sigue a 1°. |
| 168–184 | Carga alta | Las dos mariposas de aceleración están abiertas. Aísla *Mariposas y ejes* para ver los pivotes. |
| 241 | Reinicio | Se recupera la postura inicial. |

Los diez segundos condensan varias condiciones distintas. La secuencia no predice tiempos, temperaturas ni caudales. El mando del secundario representa una respuesta a la demanda de carga. El banco no calcula vacío, mezcla ni encendido.

## Contraste y límites

### Encendido

| Bujía | Electrodos |
| --- | --- |
| ![Bujía](bujia.png) | ![Patilla de masa y electrodo central](chispa.png) |

En R46 cada bujía se veía como un cilindro bajo su capuchón. En R47 hay cuatro conjuntos con asiento mecanizado, rosca helicoidal, arandela, hexágono, aislador, terminal y electrodos. Los pozos comparten la inclinación que une cada alojamiento con el cable existente. Los 86 mm entre ejes de cilindros vienen del modelo. La geometría interna del aislador y el encaje del contacto son aproximaciones.

El [manual Samurai 1986–87, pp. 28–29 del PDF](https://jdmfsm.info/Auto/Japan/Suzuki/Jimny/SJ%20Samurai%20Sierra%20Drover%20%281985-1994%29/1986-1987%20Samurai%20Service%20Manual/1986-1987%20Samurai%20Service%20Manual.pdf#page=29) indica BPR5ES y 0,7–0,8 mm. Se eligió 0,75 mm entre las caras de los electrodos. Para la rosca M14 × 1,25, el alcance de 19 mm y el hexágono de 20,8 mm se usaron la [ficha de la BPR5ES](https://www.sparkplugs.co.uk/ngk-spark-plug-bpr5es-7422-2) y la [nomenclatura NGK](https://www.ngk-sparkplugs.jp/ngk/sparkplugs/basic/qa/000004.html).

### Mezcla

| En frío | En carga |
| --- | --- |
| ![Cebador cerrado](frio.png) | ![Cebador abierto](carga.png) |

El [catálogo SJ413Q-2](https://partsouq.com/en/catalog/genuine/unit?c=Suzuki&cid=1842&q=&ssd=%24%2AKwFgVEV4YGZmOyIECxVxcjgsDAsVZGtmZ3VsdDM0MTw2E2ViODwsay0jPGATZWA5Mi8AAAAAR4Ynjg%3D%3D%24&uid=65192&vid=0) distingue la opción automática por mercado. El manual, pp. 117–126, muestra el doble cuerpo descendente, el estrangulador del primario accionado por termocera y la apertura del secundario. Las [juntas de reconstrucción](https://rocky-road.com/shop/samurai-carburetor-rebuild/) sirven para comparar la disposición. La R47 sustituye el eje único por tres, abre pasos en la base y el colector, y añade venturis, surtidores, cuba, flotador y aguja. Los diámetros de 28 y 32 mm y la distancia de 46 mm entre pasos son adaptaciones al espacio en R46.

![Ejes de mando y cuba sin las paredes de los venturis](corte.png)

### Agua

| En el asiento | Con paso al radiador |
| --- | --- |
| ![Termostato cerrado](cerrado.png) | ![Termostato abierto](abierto.png) |

El manual, pp. 192–196, distingue el circuito corto y la salida al radiador. Para representar la variante A se tomó la apertura inicial a 82 °C y una carrera superior a 8 mm a 95 °C. La brida de 52 mm se basa en un [recambio de aplicación posterior](https://www.japeurocarparts.co.uk/buy-thermostat-82c-5676-1635-2007-44-d). Se conservó la conexión superior de R40. Las dos mangueras pequeñas representan la alimentación de la termocera desde la culata y el retorno hacia la aspiración de la bomba. El estrangulador puede abrir antes de que haya paso al radiador.

**Pendiente de medir en el vehículo.** Las fotos disponibles de esta unidad no permiten distinguir el tipo de arranque, leer el carburador, comprobar la referencia de las bujías ni identificar el termostato. La ubicación de las tomas de agua y los rebajes de la culata y la tapa son decisiones de montaje virtual. Los pasos internos de agua y combustible, las uniones y la transmisión del mando están simplificados. El flotador y los varillajes exteriores permanecen en reposo.

Las imágenes de esta página son renders propios. El archivo privado local conserva las fotos y las láminas de contraste bajo «R47 G13A».

## Comparación del montaje en F31

La cámara, las luces y la escala son las mismas en cada fila. Se aisló el motor y se retiraron la cubierta superior del carburador y el conjunto de filtración en ambas vistas. Esto deja a la vista el extremo del respiradero.

| R46 | R47 |
| --- | --- |
| ![Admisión anterior](antes-admision.png) | ![Doble cuerpo, derivación de agua y tapa del termostato](admision.png) |
| ![Encendido anterior](antes-encendido.png) | ![Cables de alta y nuevos capuchones](encendido.png) |

## Verificación

- En Windows, Blender 5.3 guardó y [reabrió el editable](datos/SJ413Q_1984_R47.json) en la capa del vehículo y F31, sin imágenes empaquetadas. Uranio se usó para renderizar en Cycles con OptiX sin sobrescribir el archivo.
- En [el montaje](datos/combustion.json) se reemplazaron 25 objetos por 125. El [mapa de F31](datos/sistemas.json) conserva 9.600 objetos visibles en los 20 sistemas del carro. Todos los nuevos están en el motor. El [control de proximidad](datos/contactos.json) registra contactos de superficies, incluidos los apoyos de las arandelas, los terminales de cable, el racor y los manguitos. Este control no distingue por sí solo un apoyo de una penetración.
- Las 62 piezas del banco se agrupan en cinco conjuntos. Se evaluaron las 15 piezas móviles frente a los elementos fijos del carburador y del termostato en los 241 fotogramas. Solo se detectó el contacto del plato con el asiento en F1–69 y F241. No se incluyen la carcasa exterior, las mangueras o los cables en el ensayo de movimiento.
- En Three.js se comprobaron los giros de los tres ejes, el desplazamiento de la cápsula y la compresión del resorte en nueve posiciones. La prueba de la chispa mide la distancia en el eje central de la bujía mediante un rayo hasta la cara interior de la patilla.
- El [barrido del despiece](datos/despiece-objetos.json) no añadió pares de sistemas ni de componentes con cruces respecto al montaje inicial. En el [despiece de Blender](datos/despiece.json) se verifican 134 poses de cruce y el retorno del conjunto.

![Vista del banco en el visor sin conexión](visor.png)

## Reproducción

Desde la raíz con Blender 5.3 en Windows, Python 3 con NumPy y Node 24. Los renders de comparación usan el mismo encuadre para cada archivo. Cada ejecución usa una carpeta nueva para conservar cualquier edición manual.

```sh
d=$(mktemp -d .work/r47.XXXXXXXX)
car="$d/candidato/SJ413Q_1984_R47.blend"
python3 model/combustion/build.py "$d/motor.py"
scripts/blender-windows.sh "$d/motor.py" model/SJ413Q_1984_R46.blend "$d/candidato"
python3 model/electrical/check.py "$d/candidato" "$d/control.py" combustion.json
scripts/blender-windows.sh "$d/control.py" "$car" "$d/control"
scripts/blender-remote.sh model/combustion/render.py "$car" "$d/figuras"
python3 model/combustion/compare.py docs/asientos/datos/sistemas.json "$d/antes.py"
python3 model/combustion/compare.py "$d/candidato/raw/systems.json" "$d/despues.py"
scripts/blender-remote.sh "$d/antes.py" model/SJ413Q_1984_R46.blend "$d/antes"
scripts/blender-remote.sh "$d/despues.py" "$car" "$d/despues"
```

Para generar el vehículo y auditar el despiece en la misma carpeta sigue los pasos de R46 con la exportación de esta revisión.

```sh
root="$PWD"
mkdir -p "$d/.work" "$d/web/public/model"
cp -R "$d/candidato/raw" "$d/.work/raw"
(
  cd "$d" &&
  node "$root/model/pack.mjs" --trace &&
  node "$root/scripts/assembly-input.mjs" &&
  node "$root/scripts/assembly-sweep.mjs" --objects
)
cp model/assembly.py "$d/despiece.py"
python3 -c "import runpy; print(runpy.run_path('scripts/assembly-audit.py')['adapt']())" >> "$d/despiece.py"
scripts/blender-windows.sh "$d/despiece.py" "$d/.work/sj413q.glb.gz" "$d/despiece"
python3 -c "import runpy,sys,pathlib; runpy.run_path('scripts/assembly-audit.py')['inspect'](pathlib.Path(sys.argv[1]))" "$d/despiece"
```

Al instalar el GLB del carro regenera las selecciones con `node scripts/piece-index.mjs "$d/.work/raw/trace.json"` e instala también `$d/candidato/combustion.glb` en `web/public/model/`. Genera las miniaturas con `pnpm views`. Para verificar esta entrega usa `shasum -a 256 -c docs/combustion/SHA256SUMS`, `pnpm check`, `pnpm offline` y `pnpm check:viewer`. Las huellas pertenecen a los binarios publicados en cada revisión. Volver a guardar una escena puede cambiar la huella.
