# R42 · Portón inferior del SJ413Q

En **Vehículo → Portón**, el pulsador se desplaza hacia la izquierda, el portón gira con la rueda y se eleva la luneta. Vuelve a pulsar para cerrar. Desde la vista frontal, la cámara busca una vista trasera de tres cuartos. Puedes aislar **Portón y repuesto** en **Sistemas**. La vista del carro armado y el despiece conservan los 20 sistemas.

![Apertura trasera en el visor de Three.js](visor.png)

Abre el [modelo editable](../../model/SJ413Q_1984_R42.blend) en Blender 5.3. El carro abre en F31. La escena **R42 / 13 · Portón inferior** comparte las piezas del vehículo y deja fuera la rueda y la luneta para mostrar el soporte y el guarnecido.

| Chapa exterior | Guarnecido interior |
| --- | --- |
| ![Piel estampada, manija vertical y portarrueda](porton-exterior.png) | ![Panel de siete grapas con acceso a la leva](porton-interior.png) |
| ![Asa, pulsador lateral y ranura de la llave](porton-manija.png) | ![Base, cartelas perforadas, travesaño y plato](porton-soporte.png) |

Las cuatro imágenes son renders del modelo en Uranio. La manija se muestra en F87 y el resto en F80.

## Qué identifica la versión

Las fotos P07, P11 y 04 de la unidad muestran el perfil y la cubierta. Falta una vista trasera perpendicular y una toma interior del portón del propietario. Se mantiene la configuración de dos hojas articuladas del archivo de Blender y el repuesto instalado. Hay diferencias entre portones según carrocería y mercado.

| Evidencia | Decisión |
| --- | --- |
| [Manual de usuario del SJ413, p. impresa 7](https://www.iw1axr.eu/manuali_uso/Suzuki%20SJ413.pdf#page=5) | El dibujo 8QS26 muestra el mando lateral y su sentido de accionamiento. Se modeló el pulsador detrás de un asa fija. |
| [Catálogo, figura 127, Rear Gate (Q)](https://www.samuraiaventura.com/application/files/9215/6233/1935/manual-samurai-1.3_1.9TD_1.9D.pdf#page=224) | Referencias de contraste para cierre 82550-80082, manija 82591-80060, cubierta 82592-80060, cilindro 82200-80851 y bisagra 67790-80031. La lámina distingue las versiones de lona y techo rígido. |
| [Samurai JX de 1987](https://bringatrailer.com/listing/1987-suzuki-samurai-20/) | Tomas 006, 013 y 085 en el índice privado. Orientación vertical del asa, bombín inferior desplazado, bordes del rebaje, siete grapas y abertura de la leva interior. |
| [Samurai cerrado de 1987](https://bringatrailer.com/listing/1987-suzuki-samurai-35/) | La toma 026 muestra las bisagras de una puerta alta. Se separó esta variante de la geometría del portón inferior. |
| [Suzuki Parts USA](https://suzukipartsusa.com/shop/tailgate-latch/) y [Autoricambi 4×4](https://www.autoricambi4x4.it/en/products/serratura-portellone-posteriore-suzuki-sj410-sj413-samurai-santana) | Disposición del soporte, leva y lengüeta del mecanismo de cierre. |
| [Catálogo SJ413 de 1987, figura 85](https://www.moerep.com/tienda/DescargarFichero?fichero=47_1987_Catalogo_de_Recambios_SJ413_-_00000A00480.pdf&id_fichero=47&nombre_fichero=1987_Catalogo_de_Recambios_SJ413_-_00000A00480#page=195) | Brida circular y estructura de chapa. En esta reconstrucción se conservan los cinco puntos de apoyo del rin de R41. El catálogo muestra variantes con otra distribución. |

## Comparación y alcance

R41 representaba el portón inferior mediante un bloque de 24 mm de profundidad con una moldura encima. La manija era horizontal y el soporte de la rueda tenía ocho vértices. R42 reemplaza siete objetos por 54 mallas. Conserva los ejes y las bisagras existentes. La piel tiene un campo estampado, pestaña de retorno y pasos para manija, pulsador, cilindro, bisagras y soporte. La contrachapa permite acceder al interior al ocultar el guarnecido.

Las dimensiones se expresan en el sistema del modelo. La envolvente de 1.178 × 362 mm se tomó de R41. Se estimaron 1,1 mm de espesor nominal exterior, 1,2 mm para la contrachapa y 6 mm de carrera para el pulsador. El plato se desplazó 4 mm hacia el portón tras comprobar el dorso del rin. Estas cifras requieren comprobación física antes de usarlas para fabricar piezas.

El cierre interior está simplificado. Quedan pendientes el varillaje completo, la retención de la cerradura, los topes elásticos de la rueda y la comprobación de cargas. La animación representa el desplazamiento de los conjuntos sin simular resortes, fuerzas ni flexión.

## Verificación

- El [registro de Blender](datos/porton.json) contiene volúmenes, aristas, apoyos y 69 poses entre F80 y F148. Cada muestra recoge fotograma, desplazamiento del pulsador en mm, giro inferior y superior en radianes, cruces del pulsador y cruces de la luneta. Se comprobaron el marco superior y la base del limpiaparabrisas frente a la piel, el portarrueda y la carcasa del neumático. En los dos últimos fotogramas de descenso de la luneta el portón ya inicia el regreso.
- F87 corresponde al pulsador accionado. En F103 el portón está en movimiento. En F122 el giro inferior alcanza 104° y la luneta se eleva 86°. En F148 se recupera la pose de reposo.
- El [visor](../../web/src/tailgate.js) interpola 43 muestras de apertura de Blender. Al cerrar invierte los giros y deja libre el pulsador. La [prueba de Three.js](../../tests/tailgate.test.js) contrasta las poses con ambos pivotes y la parte fija de las bisagras.
- El [barrido general](datos/despiece-objetos.json) no añadió pares de sistemas con cruces en 411.315 consultas ni pares de objetos en 3.683 consultas. Permanecen contactos de montaje en la pose inicial. La animación del [despiece en Blender](../../model/SJ413Q_1984_Despiece.blend) mantiene sus 360 fotogramas y un margen de cámara mínimo del 7,26 %.

## Reproducción

```sh
mkdir -p .work
d=$(mktemp -d .work/r42.XXXXXXXX)
python3 model/tailgate/build.py "$d/crear.py"
scripts/blender-windows.sh "$d/crear.py" model/SJ413Q_1984_R41.blend "$d/candidato"
scripts/blender-remote.sh model/tailgate/render.py "$d/candidato/SJ413Q_1984_R42.blend" "$d/render"
mkdir -p "$d/.work"
cp -R "$d/candidato/raw" "$d/.work/raw"
```

Sigue el [procedimiento del despiece](../parabrisas/README.md#reproducción) desde `root="$PWD"`. El vehículo se guardó y reabrió en Windows con Blender 5.3. Uranio empleó Blender 5.2.6 y OptiX únicamente para renderizar. Verifica con `shasum -a 256 -c docs/porton/SHA256SUMS`, `pnpm check`, `pnpm offline`, `pnpm check:viewer` y `node scripts/check-public.mjs`.
