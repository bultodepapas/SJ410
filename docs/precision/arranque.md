# Piñón y corona de arranque · SJ413Q

En Blender, elegir la escena **02 · Arranque**. La toma conserva F505–520 a 24 fps. La corona tiene 100 dientes y el piñón 8. El giro del piñón durante el arrastre pasa de −576° a aproximadamente **−600° por cada 48° de cigüeñal**. El cambio corrige la relación de transmisión sin alterar el programa del motor ni el de las marchas.

| Cuadro | Qué mirar |
| --- | --- |
| F505 | Reposo. La cara del piñón está a 3 mm del comienzo de la corona en la dirección del eje. |
| F506–508 | Entrada. El chaflán delantero avanza entre los dientes. En F506 quedan 0,89 mm hasta la corona. En F508 se solapan 8,39 mm en X. |
| F508–509 | El piñón recoge 0,299° de juego en el sentido de carga mientras termina el avance. El cigüeñal sigue quieto. |
| F509–517 | Engrane. Los anchos dentados comparten 10 mm en X. Piñón y eje giran juntos en sentido horario vistos desde el extremo del piñón. El volante gira al contrario. |
| F517–520 | El piñón libera el flanco cargado y vuelve por el eje. En F518 comparte 7 mm, en F519 quedan 0,50 mm y en F520 vuelve a tener 3 mm de separación axial. |

El solape en X mide cuánto ancho de los dos dentados coincide durante la entrada. Para verificar que los dientes no se atraviesen se contrastaron sus superficies en tres dimensiones.

## Evidencia y límites

El [catálogo Suzuki del SJ413Q-2 con motor G13A](https://partsouq.com/en/catalog/genuine/parts?c=Suzuki&gid=85&q=JSA0SJ50000129055&ssd=%24%2AKwFNeWh3NEc_EEkSGh1KTxUBISY4SUZLSlh3RAwKOS46NjA4am19Ozs3LCwqKzJob0ogDgoOPzQqOhZ7fkpOSUhPT0tCFh0BARAdAD9PBw1PRnQ1LThILDRMSxYYBE5MQEhKSwAAAAAiFq87%24&vid=0) identifica el volante **12620-83000** con 100 dientes. La [fotografía de la corona de recambio SJ/Samurai 1.3](https://www.hm4x4.com/en/suzuki-samurai-flywheel-ring-100-teeth) permite reconocer el anillo independiente del cuerpo del volante.

El [manual de servicio SJ413, capítulo 9, figuras 9-1 y 9-2](https://www.notice-facile.com/en/manual/3310185/suzuki%2Bsamurai-sj413-service) indica 8 dientes y giro horario visto desde el lado del piñón. Describe la entrada mediante palanca, el cierre del contactor, la rueda libre y el retorno. La animación representa la secuencia de desplazamiento y giro en una prueba breve con el motor detenido al final. La palanca, los contactos eléctricos, el resorte y los rodillos de la rueda libre quedan sin simular. Los tiempos se eligieron para inspeccionar la toma.

El [despiece SJ413Q del año modelo 1985](https://www.megazip.net/zapchasti-dlya-avtomobilej/suzuki/samurai-8583/sj413q-18324/sj413q-my-85-328715/starting-motor-3817118) muestra el conjunto de rueda libre **31320-82130** en la posición 11. El [catálogo SJ413Q-3](https://partsouq.com/catalogs/suzuki/diagram/vin/jsa0sj50000158216/ce4u/record/range/379/engine-electrical-sjzda/starting-motor-dk4ha/plain/) también distingue la variante 31320-82631. De la [ficha del repuesto equivalente SD5004](https://www.autostarterid.ee/bendiks/sd5004/) se tomaron como referencia el diámetro exterior menor de 28 mm para las puntas del dentado y el diámetro interior de 12 mm. La ficha corresponde a un recambio. La placa del arranque y las medidas de la unidad de 1984 quedan por confirmar. Estas fuentes complementan las [referencias de la unidad](../referencias.md).

## Geometría reconstruida

El [generador](../../model/precision/starter.py) conserva los ejes de R35, separados 139,650 mm. Para dos ruedas cilíndricas exteriores de 100 y 8 dientes eso da un módulo de trabajo de 2 × 139,650 / 108 = 2,5861 mm. El ángulo de presión de 24°, los espesores de los dientes, los alivios al pie, los chaflanes y el juego circunferencial de 0,110 mm son elecciones de modelado. Los flancos de evolvente dan una relación de contacto teórica de 1,294 en la sección de ancho completo. La discretización y el pequeño margen digital de 0,001 mm tangencial evitan intersecciones numéricas durante el arrastre.

- **Volante.** Se reemplazó el disco dentado macizo por un anillo y se llevaron los dos aros de acabado a los laterales. El inserto central encaja en un alojamiento ciego. Se mantuvieron los extremos del volante en X = 375,5 y 396,5 mm, incluido el plano del disco de embrague.
- **Accionamiento.** Se conservó la carrera de 13,5 mm de R35. La curva de avance y retorno tiene aceleración y frenado en los extremos. El eje lleva un escalón de guía y un tope. El radio del paso visible del piñón se amplió de 12,85 a 14,34 mm en la tapa, la nariz del arranque, la campana y su labio. Un rebaje separado aloja el casquillo en el cuerpo del motor.
- **Inventario.** Se conservaron los objetos y sus ancestros. El antiguo `R15 / Nine tooth pinion` se llama ahora `R15 / Eight tooth pinion`. La corona y el volante siguen en la colección 16.3. El clip web de internos F31–151 queda fuera de la toma de arranque.

## Comparación con R35

El [verificador](../../model/precision/check_starter.py) ensaya los mismos 241 instantes de F505 a F520 en Blender 5.3.0 con paso de 1/16 de cuadro. Los informes de [R35](datos/arranque-r35.json) y [R36](datos/arranque.json) recogen los resultados. La comprobación usa triángulos evaluados, pruebas de cruce BVH y las matrices de los objetos animados. Los elementos solidarios del volante se comprueban al inicio. Se conserva su posición relativa durante todo el giro.

| Medida | R35 | R36 |
| --- | ---: | ---: |
| Dientes contados en las mallas de corona y piñón | 108 / 9 | 100 / 8 |
| Giro medido del cigüeñal en F509–517 | 48,00060° | 48,00060° |
| Giro del piñón en ese intervalo | −576,00002° | −600,00754° |
| Parejas con cruce de superficies en el conjunto ensayado | 9 | 0 |
| Distancia del vértice más próximo del piñón a la corona, F509–517 | 0,372–0,526 mm | 0,00097–0,00254 mm |
| Cruce al adelantar solo el piñón 0,03° en carga | 0 / 129 | 129 / 129 |
| Cruce al atrasarlo 0,03° | 0 / 129 | 0 / 129 |

Los nueve cruces originales correspondían a siete superposiciones entre volante, inserto, corona y aros, y a dos entre el cuerpo del arranque y el eje o el casquillo. La pareja piñón–corona original tenía demasiado juego. El error angular máximo durante el engrane R36 fue 0,00138° respecto a la relación −12,5.

La distancia vértice–superficie acota por arriba la distancia mínima entre las mallas. La prueba angular adicional verifica qué flanco queda a punto de transmitir movimiento. Se realiza en memoria sin añadir poses a la animación. Comprueba proximidad geométrica y sentido de engrane. El muestreo puede omitir sucesos entre poses. El ensayo no calcula fuerzas, deformación, tolerancias de mecanizado ni arranque por combustión.

### Banco web

El [GLB de arranque](../../web/public/model/starter.glb) agrupa ocho objetos físicos. Three.js dibuja el piñón con dos mallas por sus dos materiales. En la pista de 0,625 s se midieron 48,00060° en el volante y −600,00753° en el eje. El visor ralentiza la reproducción.

Como contraste independiente, la [prueba de Three.js](../../tests/starter.test.js) compara las secciones rectas del piñón y la corona en las mismas 129 poses de carga. En coordenadas locales, los perfiles se obtienen a X = −4,78 mm en el piñón y −5,14 mm en la corona. Tras transformar sus vértices a coordenadas globales, se proyectan en el plano perpendicular a los ejes. Las poligonales de 576 y 3.200 vértices no se cruzaron. La distancia mínima entre los perfiles en cada pose osciló entre 0,00101 y 0,00210 mm. La prueba se limita al tramo sin chaflán donde las dos secciones se solapan axialmente. El avance axial se contrasta en cuadros enteros porque el GLB interpola entre esas poses y Blender también tiene claves en cuartos de cuadro.

### Reproducir la prueba

Con el equipo Windows configurado, ejecutar desde la raíz. Cada carpeta de salida contiene un `arranque.json` con geometría, resultados de control y poses en cuadros enteros. Para regenerar R36, el constructor común llama a `refine_starter()` después de las ruedas y las bisagras.

```sh
d=.work/precision-arranque
mkdir -p "$d"
scripts/blender-windows.sh model/precision/check_starter.py model/SJ413Q_1984_R35.blend "$d/antes"
scripts/blender-windows.sh model/precision/check_starter.py model/SJ413Q_1984_R36.blend "$d/despues"
node --test tests/starter.test.js
```
