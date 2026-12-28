# R34 · Geometría y mecanismos

[Dictamen](README.md) · [Animaciones](animaciones.md) · [Plan de reparación](plan.md)

En la [escena original](../../references/README.md) hay dos interferencias reproducibles dentro del tren motriz y un accionamiento de freno de mano que se queda en la palanca y los actuadores. El vehículo exterior puede verse correcto en la misma pose. Para revisar los internos hay que activar las colecciones 16 y 17 o enlazar las piezas con sus padres en una escena de inspección.

Las secciones a escala se conservan en el archivo privado y se regeneran con [el script de cortes](../../audit/figures.py).

## M1 · Corona y piñón traseros

Buscar `Crown wheel 43.001` y `Pinion 11.001` bajo `R12 / Rear carrier` y `R12 / Rear pinion`. Los sufijos distinguen el conjunto trasero del delantero. En F31, con la dirección centrada, y en F781, girando en 2H, hay material de las dos piezas en el mismo punto. Se detectaron entre 46 y 68 pares de triángulos candidatos en cada una de las 20 poses examinadas. La prueba volumétrica se repitió en las dos de la tabla. El conjunto delantero no produjo candidatos en el mismo muestreo.

**Impacto.** Aunque el cociente de giro resulte plausible, esos dos sólidos rígidos no podrían adoptar esas poses a la vez. El corte permite localizar la interferencia. Para distinguir un error de fase de un error de perfil o posición hay que estudiar el engrane en todo el ciclo. La presencia de una interferencia en el modelo no dice nada sobre el estado del diferencial del carro.

## M2 · Embrague que no libera geométricamente

Aislar `Pressure plate`, `Clutch disc`, `Flywheel` y `R09 / Throwout`. El plato depende del cigüeñal, el disco del primario. El collarín cambia de X = 453,0 en F31 a 449,8 mm en F75. El solape de las proyecciones axiales del plato y el disco sigue en **0,500 mm en las 20 poses**. Entre F70 y F75 el cigüeñal avanza de 234° a 264° y el primario permanece en 222°. La animación ya representa velocidades independientes sin abrir espacio entre las superficies.

Se confirmó el interior compartido en F1, F31, F75 y F781 por rayos. Los dos cortes del embrague se verificaron también por ángulo sólido. En cambio, el volante y el disco muestran proyecciones contiguas con separación de 0,000 mm. Sus candidatos de colisión son compatibles con un contacto. No se demostró penetración en esa interfaz.

### Puntos comprobables en Blender

Las coordenadas son mundiales, en mm. Para ubicar el cursor 3D con la escena en metros, dividir cada valor entre 1.000. El margen es la menor distancia del punto a las dos superficies completas. **No mide la profundidad máxima de penetración ni cuánto desplazar la pieza**.

| Piezas | F | X | Y | Z | Margen local |
| --- | ---: | ---: | ---: | ---: | ---: |
| Corona y piñón traseros | 31 | 1961,44652 | 90,75505 | 9,29571 | 0,264 mm |
| Corona y piñón traseros | 781 | 1960,57546 | 92,22300 | 12,19570 | 0,120 mm |
| Plato y disco | 31 | 407,22501 | 46,38249 | 313,06511 | 0,217 mm |
| Plato y disco | 75 | 407,22501 | 33,00831 | 224,89271 | 0,217 mm |

Cada punto pasó dos pruebas independientes. Primero, seis rayos por pieza dieron un número impar de cruces. Después, se volvieron a evaluar las mallas, se verificó que cada arista tuviera dos caras orientadas en sentido opuesto y se calculó la suma de ángulos sólidos dividida por 4π. Dio +1 en los ocho casos, con error inferior a 0,000001. El [archivo de cortes](datos/r34-cortes.json) guarda los contornos relativos al punto y la orientación de cada plano. El [banco de mecanismos](datos/r34-mecanismos.json) guarda todos los candidatos y los primeros puntos hallados.

## M3 · Freno de estacionamiento sin expansión de zapatas

Comparar F75, F91 y F100. `Hand lever axis` y los dos `Brake actuator` llegan a 10° en F91. Los cuatro forros `Curved lining` dependen directamente de `R06 / Rear live axle`, sin animación propia, restricciones ni claves de forma. No siguen al actuador. Para cada forro se midió la menor distancia de sus vértices a la superficie del tambor en 42 poses, incluyendo todos los fotogramas F76–100.

| Interfaz | Intervalo de mínimos muestreados | Interpretación |
| --- | ---: | --- |
| Cuatro forros y sus tambores | 0,44945–0,45010 mm | El hueco permanece incluso con la palanca arriba. Falta enlazar el accionamiento con las zapatas. |
| Cuatro pastillas y sus discos | 0,24986–0,25000 mm | Se representan en reposo. No hay una prueba independiente de aplicación del freno de servicio en este barrido. |

La prueba del freno de mano se limita al conjunto trasero. El hueco delantero por sí solo no constituye un fallo. Las distancias son muestras de vértice a superficie. Las fuerzas, el frenado de las ruedas y la presión hidráulica quedan fuera de este banco.

## G1 · Calidad de las mallas originales

En F31 se revisaron **10.260 objetos de malla y 10.248 bloques de geometría únicos** antes de modificadores. De ellos, 8.936 objetos de malla estaban visibles y habilitados para render. Se detectaron 29 objetos con avisos, incluidos 17 paneles abiertos de iluminación R22 que se excluyeron del diagnóstico del carro.

| Zona | Hallazgo en los datos locales de edición |
| --- | --- |
| Dos tambores y dos carcasas de eje `Banjo casing` | 16 y 24 aristas muy cortas, respectivamente |
| Cuatro pistones | 32 aristas muy cortas en total |
| Alma de rueda de distribución y placa de rodamientos de transmisión | 32 y 34 aristas muy cortas |
| Soportes de chapa `R34 … Bridge • folded steel` | Una cara diminuta a la izquierda y tres a la derecha |

El [registro topológico](datos/r34-topologia.json) relaciona nombres de objeto y bloque. Se marcaron **138 aristas** de longitud inferior a 10⁻⁷ unidades locales y **4 caras** de área igual o inferior a 10⁻¹² unidades locales cuadradas. No se encontraron aristas con más de dos caras, vértices sueltos ni aristas de caras contiguas mal orientadas en esta pasada de mallas base. El volumen con signo se comprobó solo en mallas sin avisos previos. Las curvas, textos, autointersecciones y cambios posteriores a los modificadores necesitan pruebas aparte. Hay que revisar cada aviso antes de fusionar vértices. La [topología del derivado](despiece.md#topología-y-precisión) cambia por triangulación, materiales y reducción.

## Qué pasó las pruebas dirigidas

En una escena temporal se enlazaron 53 piezas y sus dependencias hasta completar 96 objetos. Se mantuvieron sus modificadores y claves. Se probaron **35 pares internos en 1.113 comparaciones de pareja y fotograma** repartidas en 99 fotogramas. Las piezas ocultas se examinaron en ese banco. No se verificó cada combinación posible entre todas las colecciones.

- **Pistones.** En 40 poses entre F31 y F148, de tres en tres, no aparecieron cruces con la fundición ni las ocho cabezas de válvula emparejadas. El menor espacio proyectado sobre Z entre pistón y cabeza fue 2,135 mm. La muestra recorre casi un ciclo y podría omitir un extremo entre fotogramas.
- **Caja y transferencia.** Diez pares, incluidos los dos de reversa, pasaron sin cruces de superficies en 20 poses. Quedan sin validar la continuidad del contacto entre dientes, el juego y los sincronizadores.
- **Arranque.** El piñón de nueve dientes recorre 13,5 mm. En F505–521 no se hallaron cruces con la corona del volante. El solape axial durante el engrane es compatible con dientes alternados. Falta comprobar que los flancos realmente se toquen.

En la capa exterior de la escena completa se hicieron **91.606 comparaciones par–fotograma** en 154 fotogramas distintos. Pasaron el filtro de cajas 9.740. No se encontraron cruces transversales que superaran el filtro de triángulos en esos ejemplos.

| Grupo móvil | Objetos móviles × vecinos | Poses | Comparaciones |
| --- | ---: | ---: | ---: |
| Carcasas y bandas de neumáticos | 8 × 69 | 89 | 49.128 |
| Paneles de puertas contra carrocería | 4 × 23 | 17 | 1.564 |
| Capó, refuerzo y varilla | 3 × 305 | 20 | 18.300 |
| Vidrios delanteros contra herrajes y paneles | 2 × 174 | 12 | 4.176 |
| Portón, cristal y elementos traseros | 6 × 19 | 17 | 1.938 |
| Brazos y escobillas | 12 × 55 | 25 | 16.500 |

El [registro exterior](datos/r34-cruces.json) conserva todos los nombres y fotogramas. Se exigió que una arista atravesara el interior de un triángulo y que sus extremos quedaran a más de 0,01 mm del plano a ambos lados. Quedan fuera contactos tangentes, superficies coplanarias, contención completa y movimientos entre muestras. El ensayo de los cuatro paneles no cubre espejos, bisagras, cerraduras ni burletes. Las distancias del limpiaparabrisas incluyen todo el perfil de goma, por lo que no certifican la presión o continuidad del filo sobre el vidrio.
