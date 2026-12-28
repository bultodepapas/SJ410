# SJ413Q de 1984 · Revisión R35

Esta revisión corresponde al commit `7e1075f`. El visor y el archivo de despiece actuales incorporan los cambios de [R36](../precision/README.md). Para reproducir los resultados y las huellas de R35, usar el commit indicado.

**Abrir el [carro completo en Blender](../../model/SJ413Q_1984_R35.blend)** para trabajar por pieza. En el [visor local](http://127.0.0.1:5173/) se puede abrir **Internos**, aislar **Embrague y volante** y comparar F31 con F75. Los cuatro archivos [R34](../../references/README.md) permanecen intactos.

[Despiece de sistemas](despiece.md) · [Banco de herrajes](herrajes.md) · [Cerraduras instaladas y cableado](accesorios.md) · [Reproducción](reproducir.md) · [Auditoría inicial](../auditoria/README.md)

![Despiece de los 20 sistemas en el visor](despiece.png)

## Cómo probar el carro

La escena completa abre en F31, con 63 capas de vista y el primer ensayo acotado para reproducción. Las otras seis escenas comparten las piezas, controles y acciones del carro. Seleccionar una escena en Blender para reproducir solo su rango. Los fotogramas de las otras dos entregas, [despiece](../../model/SJ413Q_1984_Despiece.blend) y [herrajes](../../model/SJ413Q_1984_Herrajes.blend), pertenecen a sus propios archivos.

| Escena de Blender | Fotogramas | Qué mirar |
| --- | --- | --- |
| 01 · Marchas y accesos | 1–504 | F31 armado. F70 freno de servicio. F75 embrague liberado y vidrio abajo. F91 freno de mano. F99 manijas. F119 puertas, capó y portón. |
| 02 · Arranque | 505–520 | Avance del piñón, giro del volante y retirada antes de terminar la toma. |
| 03 · Dirección y suspensión | 521–709 | Las 21 filas de nueve posiciones alternan dirección. La quinta posición de cada fila corresponde al centro. |
| 04 · 2H en curva | 721–841 | Comparar los dos lados entre F775 y F785 con dirección estable. |
| 05 · 4H compresión | 842–962 | F902 muestra la subida de ambos ejes. |
| 06 · 4L articulación | 963–1083 | Comparar F993 y F1053 para ver la articulación opuesta. |

![Arranque en F514](vistas/02.png)
![Curva en 2H, F781](vistas/04.png)

[Dirección](vistas/03.png) · [Compresión](vistas/05.png) · [Articulación](vistas/06.png) · [Cámaras](datos/camaras.json) · [Huellas de los archivos](SHA256SUMS)

## Resultados frente a R34

### Transmisión

- **Grupo cónico trasero.** Se sustituyeron el piñón y la corona por un [par de 11 y 43 dientes](../../model/repair/bevel.py) con flancos de evolvente esférica. Se conservaron los ejes y orígenes de edición. El ángulo de presión de 25° y el alivio son parámetros propuestos para esta reconstrucción. En los [241 estados de un paso](datos/engranaje.json) no se detectaron cruces. La distancia de vértice a superficie más próxima en las muestras se mantuvo entre 0,00062 y 0,00224 mm. Los dientes se generan por repetición exacta. Un paso recorre las fases distintas de la pareja idealizada. En 34 poses del conjunto instalado, incluidas F31 y F781, tampoco hubo cruces. El muestreo acredita proximidad geométrica. La transmisión de par y el contacto bajo carga quedan sin determinar.
- **Embrague.** El collarín gobierna plato, dedos del diafragma y desplazamiento del disco sobre el primario. La proyección axial del plato y el disco pasó de 0,50 mm de solape a contacto en F31. En F75 el disco deja 0,650 mm hacia el volante y 0,950 mm hacia el plato. En las 66 poses de Blender el solape axial fue nulo. Los candidatos coplanarios durante el acoplamiento corresponden a caras contiguas. El [ensayo del GLB](../../tests/repair.test.js) repite la prueba cada medio fotograma entre F31 y F151.
- **Diferenciales en 2H.** Se cambió la diferencia de giro entre semiejes, preservando la media en cada eje. En F775–785, la rueda trasera interior giraba 1,177 veces lo que giraba la exterior. Ahora gira **0,850 veces**, entre las dos estimaciones de rodadura 0,842 y 0,857 de la [auditoría geométrica](../auditoria/animaciones.md). Las delanteras giran 1,044 y 1,213 grados por fotograma, respectivamente. El error de cierre entre el promedio de los dos semiejes y el portadiferencial es inferior a 0,00004° por fotograma en la toma. La dirección aún conserva el varillaje de R34 y su desviación de Ackermann ideal. No se alteraron sus cotas sin conocer las de esta unidad.

### Frenos y controles

El canal **Freno de servicio** de `R15 / Test inputs and indication` actúa sobre los dos ejes. Los actuadores del freno de mano gobiernan solo las zapatas traseras. Los forros, mesas y almas giran sobre cuatro apoyos nuevos. Se aproximan al tambor con un margen numérico para las caras facetadas. Los valores de la tabla son mínimos muestreados de vértice a superficie en milímetros.

| Posición | Forros traseros | Pastillas delanteras |
| --- | ---: | ---: |
| F31 · Reposo | ≈ 0,450 | ≈ 0,250 |
| F70 · Servicio | 0,0028–0,0041 | 0,00018–0,00031 |
| F91 · Estacionamiento | 0,0028–0,0041 | ≈ 0,250 |
| F100 · Retorno | ≈ 0,450 | ≈ 0,250 |

Se midieron las ocho interfaces en 43 poses, sin cruces entre forros y tambores o pastillas y discos. La aproximación representa aplicación y retorno. No calcula presión, deformación, desaceleración ni par de frenado. [Registro de las mediciones](datos/mecanismos.json).

### Línea de tiempo y geometría

- Las seis escenas evitan reproducir como una maniobra los cambios de referencia del programa de pruebas. En la escena completa los límites de toma son cortes con interpolación constante. En F841,25 y F962,25 el cigüeñal permanece en la pose final, eliminando el desacuerdo de 61,6 mm de R34 con el pistón. El cambio de fase permanece al saltar de toma en la línea completa.
- El mayor salto de pivote en la matriz de dirección descendió de 55,78° a 7,32°. El indicador de cigüeñal sigue al canal angular en los 1.083 fotogramas, con un error inferior a 0,00013°. La indicación de embrague sigue al collarín. Se comprobaron [205.770 matrices de 190 objetos](datos/movimiento.json) en el banco de control de la copia guardada.
- La [limpieza selectiva](../../model/repair/topology.py) eliminó 138 aristas y cuatro caras por debajo de los umbrales de R34 en doce mallas. La prueba local de aristas abiertas, múltiples o mal orientadas dio cero en las doce. La prueba cubre la geometría base afectada, sin certificar toda la topología de la versión simplificada.

### Visor, despiece y puertas

El [inventario del carro](datos/sistemas.json) conserva los 9.231 objetos visibles de R34 y suma 17 enlaces por puerta y ocho curvas de mazos y terminaciones. Al aislar **Frenos** ahora se ven discos, pastillas y pinzas delanteros. La cubierta moldeada sale con **Techo y cristales**. El portaequipajes tiene su propia trayectoria. Las tres ramas de conducciones de freno se mueven respecto a su sistema durante la salida.

En F228 desaparecen los 5.851 cruces de caras entre sistemas de la versión anterior. El margen mínimo entre cajas alcanza 302,3 mm y permanece por encima de 32,2 mm de F172 a F332. **La extracción inicial todavía tiene interferencias.** En F162 se cruzan superficies de carrocería con interior y de motor con chasis. El [barrido](despiece.md) detalla los pares afectados y los [datos del ensayo](datos/despiece.json).

**Internos** carga a demanda [1.232 piezas](datos/internos.json) en ocho conjuntos, con nombres de pieza y animación de cinco segundos. El carro completo sigue siendo la vista inicial. Se verificaron la selección, las vistas aisladas, las aperturas, la reproducción, la vuelta y el modo móvil en Chrome con la [prueba sin red](../../tests/viewer.mjs).

![Vista de los internos animados en Three.js](internos.png)

En el banco de herrajes, los 67 pares móviles señalados en R34 dejaron de cruzarse en las 299 poses de Blender y las 131 del GLB examinadas. Se conservan 119 superposiciones entre elementos que se mueven juntos, como las capas de una pieza. Los [ensayos de puerta instalada](accesorios.md) incluyen enlaces, rotor, vidrio, guías, paneles, bisagras, espejos y burletes. La geometría de los mandos y sus recorridos necesita contraste con el carro real.

## Límites de uso

R35 es un modelo cinemático para inspección y presentación. Las pruebas por fotograma y los cortes dirigidos no certifican todas las combinaciones de piezas ni un procedimiento real de desmontaje. Las [medidas del ejemplar](../auditoria/fidelidad.md#qué-medir-o-fotografiar-primero) siguen pendientes. Entre ellas están el tambor instalado, la quinta, las llantas, la geometría de la dirección, el cilindro de llave y los puntos de anclaje. Se mantienen como hipótesis los interiores no fotografiados y los empalmes eléctricos. Las ballestas siguen movimientos programados. Una simulación de cargas, adherencia y suspensión dinámica requeriría datos físicos adicionales.
