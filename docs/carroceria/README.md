# R41 · Guardabarros y repetidores del SJ413Q

Abre el [carro en Blender 5.3](../../model/SJ413Q_1984_R41.blend) en F31. Cambia a la escena **R41 / 12 · Guardabarros** para inspeccionar el lado delantero izquierdo. En Three.js selecciona **Internos → Guardabarros**. El menú **Sistemas** permite aislar ocho grupos y el indicador muestra la separación de la tulipa.

![Aleta izquierda con siete fijaciones y óptica lateral en F1](aleta-001.png)

| F38 · Tornillo y cazoleta | F81 · Repetidor abierto |
| --- | --- |
| ![Alojamiento hexagonal, cazoleta y paso de la arandela](aleta-038.png) | ![Tulipa, tornillos de cruz, reflector y bombilla](aleta-081.png) |

Las tres vistas proceden de la escena de Blender renderizada en Uranio. El movimiento separa las piezas sobre sus ejes de montaje. Las arandelas salen después de los tornillos. La tulipa se aparta 77 mm y vuelve a su asiento en F161. El aletín queda fijo durante esta demostración.

## Evidencia y medidas

| Referencia | Aplicación y límites |
| --- | --- |
| Fotos P07 y P11 del vehículo | Acabado grafito, cabeza metálica visible en los ensanches, tulipa ámbar y junta oscura. Se conserva el contorno de los cuatro ensanches de R40 y el reparto de siete fijaciones por arco. |
| [Samurai JX](https://bringatrailer.com/listing/1986-suzuki-samurai-43/) y [Samurai con capota](https://bringatrailer.com/listing/1986-suzuki-samurai-31/) de 1986 | 90 tomas seleccionadas para comparar pliegues, costuras, faldillas, capó, puertas, portón y bajos. Las diferencias de techo y accesorios limitan su uso como patrón. |
| [SEK Customs](https://www.sekcustoms.eu/products/suzuki-samurai-fender-flares) y [King Elements](https://www.kingelements.com/en/suzuki-fender-flares/740-suzuki-samurai-sj410-sj413.html) | Comparación de cazoletas y fijaciones exteriores. La anchura comercial de un kit no identifica la del vehículo. |
| [Pareja de repetidores](https://suzukipartsusa.com/shop/front-side-marker-lights-pair-sj410-sj413-suzuki-samurai-86-95/) y [tulipa suelta](https://suzukipartsusa.com/shop/side-marker-front-fender-light-lens-lh-rh-oem-suzuki-samurai-86-95-atlga/) | Esquinas redondeadas, estriado vertical y dos tornillos laterales. Se usan como comparación con versiones posteriores. |
| [Catálogo Santana, fig. 70](https://www.moerep.com/tienda/DescargarFichero?fichero=56_2000_Catalogo_de_Recambios_SJ413_SJ419TD_SJ419D_-_00000A01303-03E.pdf&id_fichero=56&nombre_fichero=2000_Catalogo_de_Recambios_SJ413_SJ419TD___00000A01303-03E#page=140) y [fig. 97](https://www.moerep.com/tienda/DescargarFichero?fichero=56_2000_Catalogo_de_Recambios_SJ413_SJ419TD_SJ419D_-_00000A01303-03E.pdf&id_fichero=56&nombre_fichero=2000_Catalogo_de_Recambios_SJ413_SJ419TD___00000A01303-03E#page=181) | La primera muestra los conjuntos 36410-84C00 y 36430-84C00, lente 36412-78400 y bombilla 09471-12081 de 12 V y 5 W. La segunda permite situar los paneles de carrocería. Falta confirmar los números de pieza del SJ413Q de 1984. |

### Qué cambió en Blender

En R40, los 28 vástagos penetraban la superficie continua del ensanche. Se conservaron los ejes de montaje y se abrieron pasos de 20,44 mm de diámetro. Cada montaje tiene cazoleta, inserto, arandela anular y tornillo con hexágono hueco. Los tornillos de los extremos son 6 mm más cortos para dejar libre la pestaña de soldadura. Los pasos y el diseño interior de los herrajes son estimaciones.

En la escena anterior la junta estaba centrada en X = −396 mm y Z = 580 mm. El borde superior del paso existente para la bombilla sobresalía de la junta. Se centraron ambos repetidores en los huecos de la chapa en X = −366 mm y Z = 593 mm. Se abrieron dos pasos de 4,7 mm por aleta a 80 mm entre centros. Son medidas del modelo. Conviene medir en la unidad la separación real entre tornillos, el ancho de cada aletín y el perfil del soporte interior antes de fabricar piezas.

El [inventario](datos/sistemas.json) registra 9.168 objetos visibles en F31. Los 216 objetos sustituidos se convierten en 112 piezas de fijación y 20 de iluminación. Las estrías de cada lente forman una sola malla. Las seis piezas de chapa y plástico modificadas conservan sus nombres.

## Pruebas y alcance

- El [registro geométrico](datos/fender.json) recoge aristas, volúmenes, 28 ejes y variación topológica en los seis sólidos perforados. Se comprobaron las 132 mallas nuevas frente a 18 objetos del vehículo, incluidas gomas, bordones y pestañas.
- Las 47 piezas del banco comparten mallas con el vehículo. En 161 poses se comprobaron los cruces de las 18 piezas móviles con el resto del banco, excluyendo la unión de las estrías con su propia tulipa. El [ensayo del GLB](../../tests/fender.test.js) comprueba también los pasos abiertos de la aleta izquierda y la vuelta a origen. Las columnas de cada muestra son fotograma, desplazamientos en milímetros del Allen, arandela, tornillo del repetidor y tulipa, y cantidad de pares con cruces.
- El [barrido del despiece](datos/despiece-objetos.json) registra 411.315 consultas por sistemas y 3.683 por objetos. No se añadieron pares con cruces durante la separación. Siguen existiendo contactos en la pose inicial.
- Las pruebas son geométricas y discretas. Quedan sin simular las roscas, la compresión de juntas, la sujeción interior a la chapa, el cableado y la distribución luminosa. El movimiento sirve para inspección visual.

## Reproducción

Windows genera y reabre el archivo en Blender 5.3. Uranio renderiza el banco en Blender 5.2.6 sin guardar sobre el original.

```sh
mkdir -p .work
d=$(mktemp -d .work/r41.XXXXXXXX)
python3 model/bodywork/build.py "$d/crear.py"
scripts/blender-windows.sh "$d/crear.py" model/SJ413Q_1984_R40.blend "$d/candidato"
scripts/blender-remote.sh model/bodywork/render.py "$d/candidato/SJ413Q_1984_R41.blend" "$d/render"
mkdir -p "$d/.work"
cp -R "$d/candidato/raw" "$d/.work/raw"
```

Sigue el [procedimiento del despiece](../parabrisas/README.md#reproducción) a partir de `root="$PWD"`. El GLB de inspección se genera en `$d/candidato/fender.glb`. Verifica la entrega con `shasum -a 256 -c docs/carroceria/SHA256SUMS`, `pnpm check`, `pnpm offline`, `pnpm check:viewer` y `node scripts/check-public.mjs`.
