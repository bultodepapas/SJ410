# Cerraduras instaladas y ramales de cabina

La [inspección de R34](../../references/R34/SJ413Q_R34_Inspection.html) permite situar las manijas y la cerradura en las fotos P11 y 03 del SJ413Q del propietario. Los enlaces ocultos se reconstruyeron a partir de los puntos de unión en Blender. Las [referencias de puertas](../referencias.md#puertas-delanteras) identifican las funciones de las varillas y las diferencias de catálogo entre años y mercados. Las dimensiones añadidas son provisionales.

## Cómo inspeccionar las puertas

En la escena completa R35, aislar las colecciones `R35 | LH enlaces de cerradura` o `R35 | RH enlaces de cerradura` y los herrajes R34 del mismo lado. Los dos conjuntos comparten el calendario de actuación. La toma muestra los dos tiradores a la vez.

| Fotograma | Qué comprobar |
| --- | --- |
| 31 | Puerta cerrada, llave centrada, botón arriba y vidrio arriba. |
| 38 y 46 | La llave gira 25° y el botón desciende 13 mm. La llave se centra y el botón queda abajo. |
| 56 y 64 | El giro inverso de 25° devuelve el botón arriba. El rotor vuelve a cero. |
| 75 | Ambos vidrios han bajado 320 mm. |
| 96 y 99 | Las dos varillas de apertura siguen sus mandos. El tirador interior llega a 20°, el exterior a 23° y la uña gira 68°. El sentido se invierte entre puertas. |
| 110, 119 y 148 | Los tiradores regresan, la puerta se abre y el pestillo recupera la posición de reposo al cerrar. |
| 185 y 205 | Los vidrios y los mandos han recuperado sus posiciones iniciales. |

El [módulo de Blender](../../model/repair/accessories.py) añade 17 curvas por puerta. Representa las cuatro varillas de cada lado, sus reenvíos, el soporte, los casquillos y el selector de bloqueo. Se abrieron pasos locales en el panel interior, el reborde y el fondo de su cazoleta, el portamando y la cubeta exterior. Los diámetros de 1,78 a 2,04 mm de las varillas y las posiciones de los codos se eligieron para estudiar el espacio disponible. Los extremos siguen los canales de giro y desplazamiento mediante controladores. Las curvas pueden cambiar de longitud. El movimiento sincronizado permite inspeccionar el recorrido, pero no demuestra que el seguro impida una apertura forzada ni que cada mando accione el pestillo por separado.

Los rotores izquierdo y derecho conservan el diámetro de 13,88 mm de R34 y su tetón de 5,24 mm. Para inspeccionarlos, aislar `Core • rotor` bajo `Turn key`. La sección abierta permite distinguir cinco láminas iguales y dos guías dentro del rotor. El frente tiene 0,11 mm de alivio añadido respecto al obturador. El número de láminas ilustra una disposición posible. Quedan por medir el fondo del barril, el perfil y el mecanismo real del cilindro. Se conserva la envolvente acortada de R34 para mantener el paso del vidrio.

## Cableado añadido

Ocho curvas de `R26 | R35 derivaciones del mazo de cabina` representan cuatro recorridos y sus terminaciones. Las cinco perforaciones de paso en `R27 / Frame / hollow sill` son provisionales. Las coordenadas se expresan en milímetros de la escena en F31, en orden X, Y, Z.

| Tramo | Inicio en el modelo | Unión propuesta | Diámetro |
| --- | --- | --- | --- |
| Faro de esquina LH | Pasamuros de R31 (425,42 / −660 / 766) | Funda roja R26 (520 / −561 / 705) | 5,6 mm |
| Faro de esquina RH | Pasamuros de R31 (425,42 / 660 / 766) | Ramal envuelto R26 (528 / 592 / 610) | 5,6 mm |
| Luces del techo | Bajante de R21 (738 / −595 / 1272) | Ramal nuevo LH (459 / −638 / 762) | 8,6 mm |
| Encendido | Costado del conector de R34 (455,8 / 280 / 437) | Ramal de cabina R26 (571,75 / 281,31 / 646,125) | 7,9 mm |

Las uniones con los mazos indican continuidad visual. Se desconoce el recorrido por terminal, fusible, masa y relé. Para sustituir las hipótesis hacen falta fotografías de ambas puertas sin guarnición, centros de las rótulas, diámetros, carreras, profundidad del cilindro y fotos de los conectores y pasamuros del coche.

## Comprobación geométrica

El [banco de prueba](../../model/repair/check_accessories.py) evaluó en Blender 5.3.0 una copia de R34 con la reparación aplicada en memoria. Al repetir la prueba sobre [R35 guardado y reabierto](../../model/SJ413Q_1984_R35.blend), el informe fue idéntico. Los [resultados](datos/accesorios.json) cubren 175 fotogramas enteros de F31 a F205.

- Sin cruces de triángulos entre las 34 curvas, los dos rotores y las 22 piezas de vidrio, canal, guías y fieltros, tanto en movimiento como con el vidrio fijo arriba, a mitad de carrera y abajo. El punto medio corresponde a F52 en LH y F58 en RH, con 160 mm de descenso en ambos lados.
- Sin cruces entre esos 36 elementos y las 262 piezas de contraste seleccionadas en 13 poses, incluidos paneles, espejos, bisagras y burletes. Los ocho tramos y terminaciones de los mazos pasan el travesaño sin cruces en F31.
- Los centros calculados de la leva, el buje exterior y los dos casquillos de salida se desviaron menos de 0,003 mm respecto a sus anclajes. Es un control numérico en Blender. La precisión física del modelo sigue pendiente de medición.

El ensayo compara superficies seleccionadas en las poses indicadas. Quedan fuera los contactos entre piezas nuevas del mismo mecanismo, el interior de los casquillos, las tolerancias de fabricación, los esfuerzos y el recorrido continuo entre fotogramas. El banco permite repetir la prueba sobre la copia completa guardada.

```sh
scripts/blender-windows.sh model/repair/check_accessories.py model/SJ413Q_1984_R35.blend .work/r35-accesorios
```
