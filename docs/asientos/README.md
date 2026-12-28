# R46 · Sillas delanteras y banca trasera

Abre [Asientos.blend](../../model/SJ413Q_1984_Asientos.blend) para trabajar solo en las sillas. En el [vehículo completo](../../model/SJ413Q_1984_R46.blend), elige **R46 / 17 · Asientos** en el selector de escenas. En F31 la cámara **SJ · montaje** encuadra el conjunto. Esta escena comparte los objetos con el carro. El archivo pequeño es una copia independiente.

| R45 · Punto de partida | R46 · Misma cámara, luz y escala |
| --- | --- |
| ![Sillas originales con cojines acanalados y banca de franjas verticales](antes.png) | ![Sillas con cojines lisos, perfiles curvos, rieles y banca de dos puestos](montaje.png) |

## Qué muestran las referencias

**Tapicería delantera.** En las fotos 01, 03 y 04 del carro se distinguen un centro negro liso, costados redondeados y dos líneas rojas que se acercan hacia la punta del cojín. Sustituí los cuatro rodillos del asiento por una superficie continua con un pliegue transversal. El vivo exterior rodea el frente y el interior se hunde al terminar la costura. El grano del vinilo se genera en Blender. La forma de los hombros y las divisiones del respaldo se basan también en [sillas de Samurai](https://suzukipartsusa.com/shop/seats-w-headrests-tilt-mechanisms-lh-rh-oem-suzuki-samurai-86-95/) y en las tomas 051–053 del Samurai 1987 del archivo local.

| Sillas delanteras | Detalle del cojín del acompañante |
| --- | --- |
| ![Costados y respaldos de ambas sillas](pareja.png) | ![Pliegue, textura y encuentro de los vivos](cojin.png) |

**Apoyacabezas.** En la foto 00, a través del parabrisas, el contorno parece cerrado. Elegí la forma trapezoidal de los [apoyacabezas de dos varillas](https://suzukipartsusa.com/shop/qty-2-seat-headrests-oem-suzuki-samurai-86-95/). El [despiece JX, figura 153](https://partsouq.com/es/catalog/genuine/unit?c=Suzuki&cid=1817&q=&ssd=%24%2AKwGPu6ql_tmW15De2suxr9fD4-T6w9XW2IOPn9n8io6JjYuJmp2fj_yKjIuOiQAAAADHorB8%24&uid=65218&vid=10) y la lámina 207 del Santana SJ413 de 1987 muestran la variante abierta. Con la cámara aproximada de R44, el borde superior se mueve menos de 1,4 píxeles respecto a R45 sobre la foto de 1170 × 1560. La raíz del error cuadrático medio del ajuste exterior es de 8,41 píxeles. Esta [comparación](datos/comparacion.json) solo comprueba la estabilidad del encuadre.

**Banca.** Falta una foto directa de la parte trasera de esta unidad. Conservé una banca corrida sobre la base existente y le di dos zonas de apoyo con canales horizontales siguiendo las tomas 067–070 del Samurai 1987. La bisagra y el tirador siguen la [banca JA de las versiones O y Q](https://partsouq.com/catalogs/suzuki/diagram/vin/jsa0sj50000158216/ce4u/record/range/379/interior-trim-sjz3i/rear-seat-o-q-w-v-ja-see-dk1ce/plain/). La lámina 211 del Santana muestra dos asientos separados. La bandeja del carro limita la altura del respaldo.

| Apoyacabezas y guías | Banca sin la base de la carrocería |
| --- | --- |
| ![Costura lateral, postes y casquillos](reposacabezas.png) | ![Banca corrida con dos zonas de apoyo y bisagras](banca.png) |

**Reclinadores.** Las imágenes del [mecanismo izquierdo](https://suzukipartsusa.com/shop/seat-recline-mechanism-lh-oem-suzuki-samurai-86-95/) y de la [tapa derecha](https://suzukipartsusa.com/shop/cover-seat-recline-mechanism-rh-oem-sgp-suzuki-samurai-86-95/) orientan el perfil de la cubierta, el mando estriado, la placa y los resortes. La geometría interna es ilustrativa y estática. Para ver el lado del conductor en Blender, oculta en el grupo `SJ I /` las piezas Tapa, Faldón de tapa, Resalte, Rebaje, Tornillo y Ranura 0 y 1.

| Mando con tapa | Placa, espiral y resorte de retorno |
| --- | --- |
| ![Mando exterior de la silla izquierda](mando.png) | ![Mecanismo con la cubierta oculta](interior.png) |

En el índice privado, busca **R46 asientos** para abrir 13 fotos de piezas y dos despieces. Los archivos originales, sus dimensiones, procedencia y huellas se conservan en `privado/`. Las imágenes de esta página son renders de Blender.

## Montaje y medidas

Las dimensiones corresponden a las [cajas de las mallas evaluadas en F31](datos/contactos.json), en milímetros y redondeadas a la décima. La altura de los respaldos es la proyección vertical. Las medidas de la unidad real siguen pendientes.

| Pieza | Ancho | Fondo | Alto |
| --- | ---: | ---: | ---: |
| Cojín del conductor | 408 | 460 | 144,5 |
| Respaldo del conductor | 413,8 | 215,8 | 492 |
| Apoyacabezas | 288 | 108,3 | 143 |
| Cojín trasero | 782 | 401 | 142,5 |
| Respaldo trasero | 692 | 150,4 | 351 |

Los postes del apoyacabezas quedan a 146 mm entre centros. Los carriles mantienen los 264 mm entre ejes y los puntos de fijación de R45. La tabla de [Suzuki Club UK para SJ](https://suzukiclubuk.co.uk/how-to-test/19-bodywork-and-trim/63-seat-runners) indica 15¼ pulgadas entre carriles, equivalentes a 387,35 mm. Antes de modificar el piso habría que medir los cuatro anclajes de cada silla en el carro y confirmar la variante. La tabla se consultó en el resultado de búsqueda y el servidor impidió descargar la página completa.

![Instalación de las dos sillas delanteras, vistas por el lado del conductor](cabina.png)

| Lado del conductor con la puerta retirada | Acompañante desde el lado del conductor |
| --- | --- |
| ![Perfil respecto al volante, la palanca y el pilar central](puerta.png) | ![Vista en corte con la silla del conductor y el volante ocultos para apreciar el túnel y los mandos](acompanante.png) |

## Comprobaciones

- En Windows, Blender 5.3.0 guardó y reabrió el [carro de 22 escenas](datos/control.json) y el [archivo independiente](datos/estudio.json). Uranio usó Blender 5.2.6 y Cycles con OptiX solo para renderizar. Ambos archivos de trabajo carecen de fotos empaquetadas y bibliotecas externas.
- Se sustituyeron [92 objetos por 164](datos/asientos.json), con 106 mallas cerradas y 58 curvas. Ocho conservan sus nombres principales. Los otros 9.336 objetos del vehículo conservan sus triángulos exportados en F31.
- El control de superficies evaluó 620 objetos vecinos en F31. Los 11 cruces externos corresponden a la base trasera, los apoyos, las alfombrillas y las empuñaduras. Hay 228 cruces internos entre piezas del conjunto, incluidos vivos y herrajes. No se midieron tolerancias de fabricación. En F105, F112 y F119 los objetos móviles examinados, incluidas las puertas, quedaron libres de las sillas.
- En la primera prueba del despiece, cuatro apoyos rozaban los nervios de las alfombrillas en F159,5. Tras estrechar y desplazar sus superficies de apoyo, el [barrido](datos/despiece-objetos.json) de 411.315 casos entre sistemas y 3.683 entre componentes dio cero pares nuevos. El [despiece de Blender](datos/despiece.json) volvió a su posición inicial en F360.
- El [visor](../../web/public/model/sj413q.glb) agrupa 9.500 objetos en 20 sistemas. Permite identificar 160 de las 164 piezas nuevas por separado. Las cuatro ranuras de los tornillos pierden su selección individual al simplificar la geometría. En **Vehículo → Corte 3D → Longitudinal** se ven las dos filas de asientos.

## Reproducción

Desde la raíz del proyecto, con Python y NumPy, usa un directorio nuevo para mantener intactos el carro y los derivados instalados. Los dos lanzadores del taller usan los alias SSH de Windows y Uranio.

```sh
mkdir -p .work
d=$(mktemp -d .work/asientos.XXXXXXXX)
base=model/SJ413Q_1984_R45.blend
python3 model/seats/build.py build "$d/crear.py"
scripts/blender-windows.sh "$d/crear.py" "$base" "$d/candidato"
car="$d/candidato/SJ413Q_1984_R46.blend"

python3 model/seats/check.py "$d/candidato/raw" > "$d/vecinos.py"
cat "$d/vecinos.py" model/seats/verify.py model/seats/audit.py model/seats/isolated.py > "$d/control.py"
scripts/blender-windows.sh "$d/control.py" "$car" "$d/control"
scripts/blender-windows.sh model/export.py "$base" "$d/base"
python3 model/seats/compare.py "$d/base" "$d/candidato/raw" > "$d/comparacion.json"
```

La copia del banco queda en `control/`. Para repetir las vistas en Cycles usa los tres trabajos de render en memoria.

```sh
python3 model/seats/build.py before "$d/antes.py"
python3 model/seats/build.py render "$d/render.py"
python3 model/seats/build.py cabin "$d/cabina.py" "$d/vecinos.py"
scripts/blender-remote.sh "$d/antes.py" "$base" "$d/antes"
scripts/blender-remote.sh "$d/render.py" "$car" "$d/render"
scripts/blender-remote.sh "$d/cabina.py" "$car" "$d/cabina"
```

Para evaluar el GLB y el despiece con Node 24 y C++17, continúa en la misma terminal.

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

Al instalar un GLB nuevo, regenera el índice con `node scripts/piece-index.mjs "$d/.work/raw/trace.json"` y las miniaturas con `pnpm views`. Comprueba la entrega de R46 con `shasum -a 256 -c docs/asientos/SHA256SUMS`, `pnpm check`, `pnpm offline` y `pnpm check:viewer`. [Las huellas](SHA256SUMS) corresponden a los archivos guardados en esta revisión. Volver a guardar un archivo de Blender puede cambiar su huella.
