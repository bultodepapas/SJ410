# Ensayo de vibración del SJ410

En el [visor](https://sj410.vercel.app/), abre **Probar en pista** y pulsa **Vibración simulada**. Los dos montajes reciben las mismas cuatro huellas. Puedes pausar, cambiar de suspensión y repetir una posición. Al abrir el informe se detiene el avance. Las pruebas aisladas se calculan aparte, sin mover el vehículo de la pista.

## Qué se compara

La referencia de ballestas corresponde al montaje clásico R67. El taller comprobó allí holguras y movimientos geométricos. También estudió ballestas de recambio y un caso con rigideces supuestas. No encontramos curvas de banco de las hojas originales de este ejemplar. Las fichas de las [CS012FA delanteras](https://store.arbusa.com/front-leaf-spring-cs012fa/) y [CS038R traseras](https://store.arbusa.com/rear-leaf-spring-cs038r/) describen recambios. No se atribuyen esos valores a las originales.

La geometría modificada es Confort D84, incluidos sus cambios de torres, refuerzos y apoyos. Las curvas proceden del modelo Unificada R75. Los cambios de herrajes no aportan por sí solos una nueva curva de fuerza. Los resultados son hipótesis de cálculo, pendientes de calibración física.

Se evalúa la aceleración vertical del piso junto al conductor o bajo la banca trasera izquierda, sin filtrar por frecuencia. El RMS es la raíz del promedio de los cuadrados en el intervalo. El pico es el máximo absoluto. El cambio es 100 × (RMS de D84 / RMS de ballestas − 1). Un cambio negativo indica menos vibración en ese punto. La columna de contacto cuenta cada milisegundo con al menos una rueda sin carga, aunque se descarguen varias simultáneamente. Ni la aceleración del ocupante ni una evaluación de exposición según [ISO 2631-1](https://www.iso.org/standard/7612.html) se deducen de estas señales.

## Resultados de referencia en el piso del conductor

| Ensayo | RMS ballestas, m/s² | RMS D84, m/s² | Cambio | Sin contacto, ms, ballestas / D84 | D84 supera el recorrido provisional |
|---|---:|---:|---:|---:|---|
| Hueco aislado | 0,776 | 0,713 | −8,2 % | 170 / 175 | No |
| Lomo aislado | 0,654 | 0,462 | −29,3 % | 0 / 0 | No |
| Baches | 2,769 | 2,082 | −24,8 % | 0 / 0 | Sí |
| Cruce de ejes | 0,930 | 1,499 | +61,2 % | 0 / 0 | Sí |
| Serrucho | 1,473 | 0,994 | −32,5 % | 0 / 0 | No |
| Lomos | 2,397 | 1,783 | −25,6 % | 111 / 98 | Sí |
| Vuelta de 84 m | 2,028 | 1,640 | −19,1 % | 111 / 98 | Sí |

**Las filas con exceso de recorrido incluyen extrapolaciones.** En los topes de D84 se comprueba un intervalo provisional de −88 a +67 mm delante y −92 a +90 mm detrás. Es una comprobación a la altura del tope, distinta del desplazamiento en el centro de rueda. Se informa del exceso sin recortar la señal. Faltan datos de fin de extensión y cierre real, así como límites equivalentes verificados para la clásica. En la vuelta completa la banca pasa de 3,028 a 2,418 m/s² RMS. En cambio, en los lomos su pico sube de 7,95 a 9,00 m/s².

## Entrada y modelo

- La [pista de 84 m](src/trail-motion.js) usa cuatro tramos consecutivos de 21 m y 2,8 m/s constantes. La altura se calcula con la envolvente de una rueda de 354 mm de radio en 15 posiciones, con interpolación de las huellas cada centímetro. Una vuelta estabiliza el modelo y la segunda produce 30.000 muestras. Cada tramo conserva la respuesta del anterior.
- Los ensayos aislados parten del reposo. Se aplica una onda de seno al cuadrado directamente a los neumáticos a partir de 0,4 s, con retardo entre ejes. El hueco izquierdo mide 45 mm de profundidad y 0,60 m de longitud a 24 km/h durante una ventana de 3 s. El lomo bilateral mide 55 mm de altura y 3,60 m de longitud a 25 km/h durante 4 s.
- El [modelo de siete grados de libertad](src/ride.js) resuelve altura, cabeceo y balanceo de la caja, más altura y balanceo de cada puente rígido. El planteamiento combina el [equilibrio de fuerzas y momentos de carrocería](https://www.mathworks.com/help/simulink/slref/automotive-suspension.html) con el acoplamiento lateral de las ruedas de un [eje rígido](https://hvttforum.org/wp-content/uploads/2019/11/Solid-axle-dynamics-Cech-.pdf). Se linealizan los ángulos. No se calcula transferencia lateral por giro, tracción, flexión del chasis ni la dinámica de los asientos.
- Se suponen 900 kg en vacío con 50,5 % delante y dos ocupantes de 75 kg a 1,24 m del eje delantero. La masa suspendida es 848 kg. Los puentes tienen 108 y 94 kg. Las inercias de cabeceo y balanceo de la caja son 790 y 265 kg·m². Los radios de giro de los puentes son 455 y 465 mm. La batalla es 2,03 m. Las semivías son 605 y 610 mm. El punto trasero está a 1,96 m del eje delantero. Ambos puntos están a 310 mm a la izquierda del centro.
- Cada neumático tiene rigidez vertical de 175 N/mm. La reacción normal equivale a la carga estática más la rigidez por el desplazamiento del terreno respecto al cubo, con mínimo cero. La barra delantera aporta 5.200 N·m/rad. Ocultar piezas o abrir puertas conserva las masas. Las mallas del neumático son rígidas y los anclajes usan pesos de vértice.

| Parámetro delantero / trasero | Ballestas | D84 con curvas R75 |
|---|---:|---:|
| Rigidez por lado, N/mm | 24 / 28 | 15,5 / 15 |
| Semidistancia entre resortes, mm | 320 / 435 | 412 / 325 |
| Semidistancia entre amortiguadores, mm | 390 / 370 | 404 / 320 |
| Semidistancia entre topes, mm | 320 / 435 | 320 / 435 |
| Holgura del tope, mm | 50 / 73 | 55 / 57 |
| Fuerza de tope por compresión al cuadrado, N/mm² | 5 | 3,5 |
| Amortiguamiento de base | 34 % del crítico por lado | 1.500 / 1.350 N·s/m |
| Factores de compresión y retorno | 0,75 y 1,25 | 0,825 y 1,175 |

La fricción de las hojas se aproxima con 65 N por tanh de la velocidad relativa dividida por 0,015 m/s. Es una simplificación de la [histéresis entre hojas](https://saemobilus.sae.org/papers/analysis-hysteresis-loop-leaf-spring-912715). Los amortiguadores distinguen [compresión y retorno al pasar por huecos y lomos](https://saemobilus.sae.org/papers/influence-suspension-kinematics-damper-asymmetry-dynamic-responses-a-vehicle-bump-pothole-excitations-2010-01-1135). Por encima de 0,14 m/s la pendiente relativa baja a 0,42 para las ballestas y 0,90 para los espirales. En estos últimos cambia otra vez al pasar de 0,46 m/s, a 0,625 en compresión y 0,40 en retorno.

## Reproducción y validación

El integrador usa punto medio explícito a 1 ms. Ejecuta `node --test tests/ride.test.js tests/trail.test.js`. Se comprueban el equilibrio estático, la simetría, el RMS de una senoide y la coincidencia de los dos ensayos aislados con los cálculos de referencia en Python del taller. Al repetir los cuatro sectores con paso de 0,5 ms, la diferencia de RMS en las dos posiciones queda por debajo de 0,002 m/s². Es una prueba de convergencia numérica.

El CSV guarda tiempo en segundos, distancia en metros, aceleraciones de ambos montajes en m/s², carga mínima de cada montaje en N y margen de recorrido de D84 en mm. Un margen negativo corresponde a la banda ámbar. Para calibrar el modelo harían falta pesajes por rueda, curvas de carga y descarga de las hojas, curvas fuerza-velocidad de los amortiguadores y señales sincronizadas de perfil, desplazamiento y aceleración bajo la misma carga y velocidad. Un ejemplo de [identificación de parámetros con pruebas de pista](https://www.mdpi.com/2076-3417/13/18/10312) orienta esa etapa.
