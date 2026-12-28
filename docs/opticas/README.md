# R44 · Faros y exploradoras del SJ413Q

Abre **Vehículo → Luces**. **Frente** encuadra la defensa completa, **Faro** acerca el proyector izquierdo y **Exploradora** muestra el detalle de la matriz. Prueba el mismo encuadre con los aros solos, con bajas y con altas. Las bajas y las altas se alternan. La defensa, el parabrisas y el techo se pueden encender por separado. Al activar los intermitentes delanteros con movimiento reducido se ven fijos.

![Vista del frente con las luces encendidas en Three.js](visor.png)

El [modelo editable](../../model/SJ413Q_1984_R44.blend) abre en F31. La escena **R44 / 15 · Ópticas** aísla los faros y las dos exploradoras de la defensa. Comparte la geometría de las piezas y tiene sus propios materiales animados. Los mandos del visor sirven para inspección visual. La prueba de continuidad de [Electricidad](../electricidad/README.md) sigue siendo independiente. No se han medido la intensidad, el patrón del haz ni el consumo.

| F1 y F127 · reposo | F55 · bajas |
| --- | --- |
| ![Faro en reposo](optica-reposo.png) | ![Aro con proyector superior](optica-proyector.png) |
| F79 · altas | F103 · exploradoras |
| ![Proyector inferior y dos laterales](optica-altas.png) | ![Matriz encendida](optica-defensa.png) |
| Disipador y salida de cable | Conector del faro |
| ![Disipador posterior](optica-disipador.png) | ![Conjunto de tres palas y conductor independiente](optica-borne.png) |

F31 muestra los aros. Windows guardó y reabrió el vehículo en Blender 5.3, y verificó los canales en 16 fotogramas. En Uranio, la RTX 3060 Ti renderizó con OptiX. Blender 5.2.6 leyó las curvas de emisión de 5.3 congeladas en F31. El [script de render](../../model/optics/render.py) repone en memoria los valores registrados en Windows cuando la versión es anterior a 5.3. Las imágenes de esta página son del modelo.

## Lo que muestran las fotos del carro

- **00, frontal.** Dos faros redondos con aro blanco y guías interiores cortas. Se ven dos exploradoras en la defensa, dos sobre los soportes del parabrisas y cuatro redondas encima del techo. El acercamiento de las exploradoras sugiere seis columnas. Se ha modelado una matriz de 6 × 3 por lado. El número de filas y la asignación de los proyectores a bajas y altas son estimaciones.
- **72 y P07, tres cuartos.** Son versiones de la misma toma. Ayudan a distinguir el perfil de la carcasa, la fijación lateral y el soporte. La toma elevada **04** confirma la distribución del techo. Se mantiene la identificación del propietario, SJ413Q de 1984. El SJ410 y el Samurai sirven como comparación.
- **Control en píxeles.** Se ajustó una cámara de perspectiva con centro óptico en el centro de la foto 00, sin corregir distorsión. El [cálculo](../../model/optics/projection.py) utiliza diez centros aproximados de faros, intermitentes, parantes y techo del PNG de 1170 × 1560. El error cuadrático medio de posición es de 8,41 px. Las dos exploradoras de la defensa quedaron fuera del ajuste. Sus centros se separan 5,94 px y 7,46 px de las marcas. El [resultado](datos/proyeccion.json) permite repetir la comparación. Los centros de los soportes provienen de R43. Esta prueba comprueba el encaje en la imagen, sin determinar cotas físicas.

## Medidas y decisiones

| Elemento | Evidencia y aplicación |
| --- | --- |
| Caja de la exploradora | La [ficha de Nilight](https://www.nilight.com/products/led-pods-18w-1260lm-spot-off-road-driving-fog-light-bar-work-lighting-for-truck-tractor-pickup-boat-suv-atv-utv-4wd-car-4x4-van-camper-motorcycle-dirt-bike-golf-cart-12v-24v) muestra 3,8 × 3,1 × 2,6 pulgadas, unos 96,5 × 78,7 × 66,0 mm. La carcasa de comparación lleva seis LED. Se usó para el volumen y las aletas, manteniendo el patrón que sugieren las fotos de la unidad. |
| Dimensiones modeladas | Carcasa sin cabezas de tornillo de 96 × 78 × 66,5 mm, centros separados 242 mm en F31. Nueve niveles de disipación con la aleta inferior dividida para librar el soporte. En el frente se conservan el marco, la placa y la lente de R17. |
| Faros | Las cazoletas del modelo están separadas 1070 mm entre centros. El [despiece del Samurai de 1986–88](https://www.megazip.net/zapchasti-dlya-avtomobilej/suzuki/samurai-8583/sj413-18320/sj413-my-86-88-328890/headlamp-3819678) orienta sobre el soporte original. Los proyectores con aro son accesorios. |
| Enchufes | La [óptica de comparación de 7 pulgadas](https://chromeglow.com/products/motorcycle-7-led-projector-headlight-with-plazma-led-halo-drl) muestra tres palas H4 y una derivación de aro. Se modelaron el guardapolvo, pasacables, tres conductores separados, enchufe y derivación. Quedan expuestos los extremos desmontables. Faltan confirmar las contrafichas, la polaridad y cualquier adaptador instalado en el vehículo. |

Las fotos externas y los originales de la unidad permanecen en el archivo privado. Allí se pueden localizar mediante «Mi carro» y «R44 defensa». Las siguientes medidas útiles son ancho y profundidad reales de las exploradoras, separación entre ejes de soporte, diámetro del aro y ficha de cada faro vista desde atrás.

## Comprobaciones y reproducción

El [registro de piezas](datos/opticas.json) identifica los 38 objetos sustituidos y los 168 nuevos. Hay 9.428 objetos en el GLB, agrupados en los mismos 20 sistemas. El [control de contactos](datos/contactos.json) incluye los apoyos de montaje. Se separaron los tres conductores H4 entre sí y se libraron las guías laterales de los retenedores de las lentes. El control por triángulos no mide la presión de los sellos ni el aislamiento eléctrico. El [barrido del despiece](datos/despiece-objetos.json) no encontró pares nuevos con cruces respecto al montaje inicial.

```sh
mkdir -p .work
d=$(mktemp -d .work/r44.XXXXXXXX)
python3 model/optics/projection.py > "$d/proyeccion.json"
python3 model/optics/build.py "$d/crear.py"
scripts/blender-windows.sh "$d/crear.py" model/SJ413Q_1984_R43.blend "$d/candidato"
python3 model/electrical/check.py "$d/candidato" "$d/control.py" opticas.json
scripts/blender-windows.sh "$d/control.py" "$d/candidato/SJ413Q_1984_R44.blend" "$d/control"
scripts/blender-remote.sh model/optics/render.py "$d/candidato/SJ413Q_1984_R44.blend" "$d/render"
mkdir -p "$d/.work"
cp -R "$d/candidato/raw" "$d/.work/raw"
```

Sigue el [procedimiento de despiece](../parabrisas/README.md#reproducción) desde `root="$PWD"`. Para verificar la entrega, usa `shasum -a 256 -c docs/opticas/SHA256SUMS`, `pnpm check`, `pnpm offline`, `pnpm check:viewer` y `node scripts/check-public.mjs`.
