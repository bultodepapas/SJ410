# Auditoría del despiece animado del SJ413Q

**La cámara y el ciclo cierran bien. El despiece deja cuatro pares de sistemas cruzados incluso en la posición de máxima separación.** El ejemplo más claro está entre la carrocería y el interior. En el fotograma 228, dos de sus caras se cortan a 90° a lo largo de 106,73 mm. La escena sirve para visualizar los conjuntos. El recorrido requiere correcciones antes de emplearlo como secuencia de desmontaje o como prueba de holguras.

Se examinó [la escena derivada](../../model/SJ413Q_1984_Despiece.blend) en Blender 5.3.0 sobre Windows, sin guardar cambios. El resultado describe el modelo digital. La unidad real y la escena original R34 quedan fuera del análisis.

## Qué sigue cruzado al terminar la separación

Los índices de cara empiezan en cero y pertenecen a las mallas de Blender de cada fila. La longitud mide el segmento común de **dos triángulos**. La profundidad de penetración y la distancia necesaria para desmontar una pieza son magnitudes distintas.

| Sistemas en F228 | Caras A / B | Segmento | Cruces de caras | Entre envolventes cerradas |
| --- | ---: | ---: | ---: | ---: |
| Carrocería / Interior y tablero | 37172 / 3279 | 106,73 mm | 4432 | 2838 |
| Chasis y protecciones / Combustible y escape | 104035 / 1789 | 22,84 mm | 1347 | 210 |
| Frenos / Transmisión | 35587 / 32939 | 2,82 mm | 45 | 0 |
| Frenos / Chasis y protecciones | 35098 / 39890 | 2,45 mm | 27 | 0 |

Las cuatro filas suman 5851 pares de caras. Ninguno de esos pares concretos pasa el filtro en la pose inicial. Tres de los pares de **sistemas** ya se cruzaban mediante otras caras en F1. Frenos y transmisión aparecen como una interacción adicional. En los dos casos de frenos se prueba el cruce de superficies. Hay componentes abiertos y la geometría no basta para atribuirles un volumen de interferencia.

**Prioridad de corrección.** Separar primero las piezas que el modelo agrupa de forma incompatible con su desplazamiento. Revisar las caras 37172 y 3279 y sus componentes completos al aislar carrocería e interior. Probar después una salida escalonada del interior respecto a la carrocería y del escape respecto al chasis. Inspeccionar por separado los conductos de freno antes de moverlos con todo el conjunto.

### Comprobación de un interior compartido

Para diez ejemplos con dos envolventes cerradas, el script encontró un punto dentro de ambas. Calculó por separado la suma de los ángulos sólidos de todas las caras de cada componente, dividida por 4π. Cada resultado fue +1 dentro de una tolerancia de 0,00001. La última columna mide la distancia desde el punto a la más cercana de las dos superficies completas. La comprobación es local y el volumen total queda sin medir.

| Fotograma y pareja | Punto de prueba mundial X, Y, Z en mm | Distancia mínima |
| --- | --- | ---: |
| 172 · Carrocería / Motor y auxiliares | 122,200 · 373,578 · 645,918 | 3,922 mm |
| 186 · Carrocería / Interior | 1424,704 · 380,259 · 731,979 | 10,479 mm |
| 228 · Carrocería / Interior | 1711,629 · 461,156 · 1259,501 | 4,344 mm |
| 228 · Chasis / Combustible y escape | 1475,981 · 466,519 · 154,578 | 2,019 mm |
| 318 · Carrocería / Interior | 1424,704 · 380,259 · 731,979 | 10,479 mm |

En los herrajes se midieron interiores compartidos mucho menores. El punto de la bisagra derecha en F60 queda a 0,253 mm de la superficie más cercana y los de los cierres en F25 a 0,132 y 0,171 mm. Estos valores están cerca del paso de cuantización. Antes de afirmar que la puerta real se bloquea habría que comparar las piezas originales, tolerancias y posibles simplificaciones de la malla.

## Qué ocurre durante el recorrido

| Fotograma | Sistemas | Caras A / B | Segmento | Interpretación |
| --- | --- | ---: | ---: | --- |
| 1 | Carrocería / Puerta derecha | 179886 / 22107 | 1,88 mm | Ya hay un cruce entre las superficies identificadas como borde mecanizado y casquillo. |
| 25 | Carrocería / Puerta izquierda | 172357 / 18616 | 1,46 mm | Con solo 0,123° de apertura, aparecen cruces junto al borde de cierre, a X = 1498,68 mm. |
| 25 | Carrocería / Puerta derecha | 172434 / 18696 | 1,97 mm | El mismo patrón aparece en el lado opuesto, a X = 1499,41 mm. |
| 42 | Carrocería / Puerta derecha | 179912 / 22107 | 2,33 mm | A 27° se cruzan superficies de la zona de la bisagra, a X = 488,13 mm. |
| 60 | Carrocería / Puerta derecha | 179910 / 22070 | 1,83 mm | A 54° persiste el cruce cerca del pivote. |
| 60 | Carrocería / Puerta izquierda | 178802 / 22106 | 1,92 mm | Una de las dos componentes está abierta o presenta defectos topológicos. |
| 172 | Carrocería / Motor y auxiliares | 36778 / 76637 | 94,50 mm | Cruce entre componentes cerradas durante la salida del conjunto. |
| 186 y 318 | Carrocería / Interior y tablero | 48093 / 3272 | 279,52 mm | Las mismas caras se atraviesan al separar y al reensamblar. |

Las marcas de los materiales ayudan a localizar una cara, aunque por sí solas no identifican funcionalmente una pieza. Las dos puertas solo se cruzan con la carrocería durante el giro. Los cruces próximos al pivote merecen revisar el alojamiento y la holgura del casquillo. Un contacto con un burlete puede representar compresión prevista. En F1 aparecen 53 cruces de caras en el lado izquierdo y 49 en el derecho. Atribuirlos todos al movimiento inflaría el diagnóstico.

## Topología y precisión

El archivo contiene 20 mallas, 223 materiales, 1 593 952 vértices y 1 422 801 triángulos. La malla conserva índices separados al dividir superficies por material y normales. En una copia numérica se identificaron coordenadas coincidentes **dentro de cada sistema** sobre la retícula de 0,1 mm del modelo. El residuo máximo de cada coordenada en F1 fue inferior a 0,0002 mm. La prueba conserva la separación entre los sistemas.

| Indicador | Medida |
| --- | ---: |
| Aristas con una sola cara antes de identificar costuras | 1 385 898 |
| Aristas con una sola cara al identificar posiciones coincidentes | 47 170 |
| Aristas compartidas por más de dos caras tras la unión | 2011 |
| Aristas de dos caras con recorrido en el mismo sentido | 32 205 |
| Triángulos de área nula en la retícula | 0 |
| Triángulos de área inferior a 0,01 mm² | 8366 |
| Componentes conectadas por aristas completas | 10 513 |
| Componentes cerradas con orientación coherente y volumen firmado no nulo | 8109 |
| Triángulos en esas componentes | 608 044 |

Se exigieron cuatro caras o más, dos incidencias opuestas por arista, áreas positivas y volumen firmado absoluto superior a 0,001 mm³ para clasificar una envolvente como cerrada. La cuantización puede fusionar zonas coincidentes o dejar uniones en T sin resolver. Una costura puede ser deliberada. El conteo de componentes tampoco equivale al número de repuestos. No se certificaron la ausencia de autointersecciones ni la validez de sólidos para fabricación.

## Animación y encuadre

La cámara ortográfica conserva el vehículo dentro del campo en los 360 fotogramas de la escena, a 1600 × 1000 píxeles. Los márgenes mínimos por lado son 10,98 % horizontal y 6,52 % vertical. La geometría queda como mínimo a 9,22 m del plano de recorte cercano y a 985,32 m del lejano. Se proyectaron los vértices con las matrices mundiales y el marco efectivo de la cámara. Un encuadre completo permite oclusiones entre piezas.

El ciclo dura 15 segundos a 24 fps. Las puertas pasan de 0° a ±54° entre F24 y F60 y cierran de F84 a F120. La separación transcurre de F144 a F228 y el retorno de F276 a F360. F1 y F360 coinciden. Al comparar todas las posiciones de ida y vuelta reflejadas en el tiempo, la cota máxima por las esquinas de las cajas locales fue 0,00015 mm para las puertas y 0,00060 mm para el despiece. La vuelta reproduce también los cruces de la ida.

## Cómo reproducir las medidas

Desde la raíz, con el alias SSH de Windows configurado, ejecutar el [script de auditoría](../../audit/assembly.py) sobre el archivo derivado.

```bash
scripts/blender-windows.sh audit/assembly.py model/SJ413Q_1984_Despiece.blend docs/auditoria/datos
```

Se evaluaron cruces en 169 fotogramas y el proceso de Blender alcanzó 1065,15 MiB de memoria residente. Se recorren los 190 pares entre sistemas para la pose inicial, cada fotograma de separación de F145 a F228 y cada siete fotogramas de retorno entre F283 y F360. Durante F25–60 y F85–120 se revisan los 37 pares que involucran puertas. No se busca autocolisión dentro de una misma malla ni se interpolan instantes entre fotogramas. La equivalencia geométrica del recorrido inverso se mide por separado.

Los árboles de volúmenes envolventes de Blender filtran los triángulos candidatos. En F1, por ejemplo, los doce candidatos entre frenos y motor se descartan. Para aceptar un cruce, cada triángulo debe tener vértices a ambos lados del plano contrario con al menos 0,25 mm de separación por lado. Se exige además un ángulo entre planos de 15° o más, una cuerda común de al menos 1 mm y su punto medio a 0,2 mm o más de las aristas en ambos triángulos. Estos umbrales son filtros numéricos. Pueden omitir penetraciones pequeñas, solapes coplanarios o una pieza contenida por completo en otra.

- [Metadatos y huella del archivo](datos/despiece.json) documentan la versión, la escala, la memoria y los fotogramas examinados.
- [Topología por sistema](datos/despiece-topologia.csv) vincula cada identificador con el nombre de Blender.
- [Ángulos y encuadre](datos/despiece-camara.csv) contiene los márgenes como fracción de la imagen.
- [Cruces por fotograma y par](datos/despiece-cruces.csv) conserva los pares con al menos un candidato. Las columnas `nuevos` y `nuevos_cerrados` comparan **pares de índices de cara** con los cruces aceptados en F1. Un cambio de triángulo en una unión preexistente también cuenta como nuevo. Cada fila con cruces presenta un ejemplo, dando preferencia a pares nuevos, cerrados y con más margen.
- [Triángulos y puntos de comprobación](datos/despiece-testigos.json) registra coordenadas mundiales de Blender en milímetros. Para localizar un vértice en Blender se usa la matriz mundial del objeto en el fotograma indicado y se multiplica por 1000 la posición transformada en metros.
