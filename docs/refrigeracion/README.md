# R40 · Refrigeración del SJ413Q

El [carro completo](../../model/SJ413Q_1984_R40.blend) abre en F31. En Blender, la escena **R40 / 11 · Refrigeración** deja a la vista el radiador, las mangueras y el ventilador. En Three.js selecciona **Internos → Refrigeración**. El menú **Sistemas** permite aislar siete conjuntos. El indicador acumula el giro de dos vueltas lentas entre F1 y F121. El carro conserva el accionamiento original de la bomba de agua.

| Lado del motor | Lado de la parrilla |
| --- | --- |
| ![Ventilador de siete aspas, deflector y depósito de reserva](radiador-001.png) | ![Núcleo con tubos planos, aletas plegadas y anclajes](radiador-026.png) |

Las dos vistas son renders de Blender en Uranio. El banco muestra las conexiones desacopladas del motor. El ventilador gira con sus fijaciones. La velocidad de reproducción es ilustrativa.

## Qué se pudo determinar

Las fotos del SJ413Q negro del propietario dejan sin identificar la referencia del radiador. Esta revisión representa un montaje compatible con la familia de 1,3 litros. Los recambios, las fotos de otras unidades y los manuales se conservan en el [archivo privado](../../references/README.md).

| Referencia | Aplicación y límites |
| --- | --- |
| [Jayrad JR7003A para Sierra 1.3 manual](https://thermofans.com.au/products/radiator-suzuki-sierra-1-3l-manual-c-b) | La ficha comercial da un núcleo de 375 mm de ancho, 350 mm de alto y 32 mm de espesor. Entrada y salida de 28 mm. La foto orienta los depósitos de chapa, las alas, las conexiones y el vaciado. |
| [SSA-34002 para G13A](https://www.autopartssupply.com.au/manual-radiator-suit-suzuki-sierra-1.3ltr-g13a-4cy) | Otra opción de 378 × 375 × 22 mm. Los diámetros de las dos bocas coinciden. Se conservan sus medidas por separado. |
| [Manual de servicio SJ413 en español, sección 6B](https://miserver.es/manuales/Suzuki/SJ413%20Samurai/MANUAL%20TALLER_SUZUKI%20SJ%20413.pdf#page=309) | Págs. 310–311 para circulación, tapa y depósito. Págs. 322–324 para ventilador, deflector, radiador y bomba. El manual abarca otras versiones y es posterior al vehículo. |
| [Catálogo Santana, figura 39](https://www.moerep.com/tienda/DescargarFichero?fichero=56_2000_Catalogo_de_Recambios_SJ413_SJ419TD_SJ419D_-_00000A01303-03E.pdf&id_fichero=56&nombre_fichero=2000_Catalogo_de_Recambios_SJ413_SJ419TD___00000A01303-03E#page=95) | El despiece de gasolina identifica el conjunto 17700-84C00, la campana 17761A83000 y el depósito de reserva 17931-80001. La tabla incluye opciones de otros mercados. |
| [Samurai JX 1987](https://bringatrailer.com/listing/1987-suzuki-samuari-19/) y [Samurai 1988](https://bringatrailer.com/listing/1988-suzuki-samurai-39/) | Las vistas del vano muestran el tapón próximo al centro y el rebose hacia el depósito lateral. La toma de 1988 lleva modificaciones de admisión. |
| [Manual del Holden Drover QB, pp. 50–51](https://jdmfsm.info/Auto/Japan/Suzuki/Jimny/SJ%20Samurai%20Sierra%20Drover%20%281985-1994%29/1985%20Holden%20Drover%20QB%20Owner%27s%20Manual.pdf#page=27) | En la columna 8QS26 se leen 3.430 × 1.460 × 1.680 mm, batalla de 2.030 mm y vías de 1.210 y 1.220 mm. Sirve para contrastar las dimensiones del [folleto Suzuki](../lubricacion/README.md) sin redimensionar la carrocería del propietario. |

## Comparación en Blender

En F31, el núcleo anterior era un bloque cerrado de 464 × 334 × 49 mm y dos hileras de líneas verticales. R40 sustituye 164 objetos por 145 mallas. El núcleo tiene 39 tubos planos y 38 bandas plegadas con paso de aire en el eje X. El número de tubos, los pliegues, los perfiles de chapa y las posiciones de montaje son estimaciones.

El centro del tapón pasa de Y = −144 a +16 mm. El deflector conecta el perímetro rectangular del núcleo con la abertura circular centrada en la bomba. Los dos apoyos del vaso llegan al ala izquierda mediante dos piezas de unión. Los manguitos tienen sección anular, racores y abrazaderas. Para librar la admisión, la brida superior de agua y seis fijaciones asociadas suben 23 mm. Ese desplazamiento corresponde a la geometría de R40. Falta medir en la unidad las bocas, la altura de la brida y la distancia entre anclajes.

## Comprobaciones y límites

- El [registro de Blender](datos/cooling.json) contiene 145 comprobaciones de volumen y aristas, 68 comprobaciones de autocruces fuera del núcleo y contactos con 284 objetos vecinos. Quedan contactos de montaje en los dos apoyos, las uniones del depósito, el rebose y las caras de los racores. La brida se contrastó con el puerto de admisión, el conducto, el tornillo y la arandela contiguos.
- El banco comparte las mallas nuevas y conserva 26 piezas heredadas evaluadas en F31. En 121 poses las siete aspas pasan sin cruces con el deflector y los dos manguitos. La punta alcanza un radio de 160,15 mm. La distancia radial al lado interior de la virola de 96 lados es de 6,76 mm en el modelo. El [ensayo del GLB](../../tests/cooling.test.js) verifica tamaño del núcleo, diámetros, radio y ángulos de giro.
- El [barrido del carro](datos/despiece-objetos.json) incluye 411.315 consultas por sistemas y 3.683 por objetos. No aparecieron pares nuevos con intersecciones durante la separación. Los contactos iniciales entre sistemas siguen registrados.
- El ensayo es geométrico. Los tubos planos tienen sección maciza simplificada. No se simularon el flujo de refrigerante, la temperatura, la flexión de mangueras, las vibraciones ni el deslizamiento del embrague del ventilador.

## Reproducción

Desde la raíz, genera el candidato con Blender 5.3 en Windows. Uranio se usa para renderizar la escena del banco sin volver a guardar el archivo de producción.

```sh
mkdir -p .work
d=$(mktemp -d .work/r40.XXXXXXXX)
python3 model/cooling/build.py "$d/crear.py"
scripts/blender-windows.sh "$d/crear.py" model/SJ413Q_1984_R39.blend "$d/candidato"
scripts/blender-remote.sh model/cooling/render.py "$d/candidato/SJ413Q_1984_R40.blend" "$d/render"
mkdir -p "$d/.work"
cp -R "$d/candidato/raw" "$d/.work/raw"
```

Continúa con el bloque que comienza por `root="$PWD"` en el [procedimiento de despiece](../parabrisas/README.md#reproducción). Verifica la entrega con `shasum -a 256 -c docs/refrigeracion/SHA256SUMS`, `pnpm check`, `pnpm offline`, `pnpm check:viewer` y `node scripts/check-public.mjs`.
