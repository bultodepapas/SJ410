# Herrajes de la puerta delantera izquierda

**El despiece permite inspeccionar los herrajes. Siete pares de piezas atraviesan material durante la separación y la web reproduce esos cruces.** En el fotograma 34, por ejemplo, el rotor de la cerradura atraviesa la pared del cilindro. Hay un punto situado al menos a 1,44 mm de ambas superficies, dentro de los dos sólidos. Las piezas vuelven a separarse al completar el recorrido. La animación necesita otras trayectorias si en el futuro quiere representar un desmontaje físico.

Se evaluaron [el banco original R34](../../references/R34/SJ413Q_R34_Parts.blend) en Blender 5.3.0 para Windows y [su derivado web](../../web/public/model/parts.glb). La guía interna `00 | R34 • Parts guide` identifica un ejemplo izquierdo y describe la separación como ayuda visual. Las vistas 01 y 02 muestran la manija exterior por ambos lados, la segunda sin el marco. Las vistas 03 y 04 corresponden a la apertura interior y 05 y 06 a la cerradura. La 07 muestra el botón. **137 mallas repartidas en siete vistas incluyen componentes repetidos.** Este análisis deja fuera la puerta instalada, los vidrios y la escena del vehículo.

## Penetraciones confirmadas

En cada fila, el prefijo identifica el conjunto de ambos objetos en Blender. Los intervalos corresponden a cruces de superficies en fotogramas enteros, tanto al separar como al regresar. La columna de margen mide la menor distancia desde un punto interior común hasta las dos superficies en el fotograma indicado. El margen demuestra una intersección volumétrica local. La profundidad total, el volumen compartido y el desplazamiento mínimo de salida quedan sin calcular.

| Conjunto y nombres en Blender | Hueco F1, mm | Cruces de superficies | Fotograma probado | Margen, mm | Hueco mínimo garantizado por las cajas en F66, mm |
| --- | ---: | --- | ---: | ---: | ---: |
| 01 · `Pivot • pin` y `Pull • crank` | 0,175 | 17–39 y 113–134 | 25 | 1,442 | ≥ 12,740 |
| 01 · `Bowl • stud support` y `Bridge • flange nut` | 0,060 | 16–44 y 109–135 | 32 | 1,066 | ≥ 9,720 |
| 02 · `Pivot • pin` y `Return • torsion coil` | 1,389 | 24–34 y 118–128 | 30 | 0,460 | ≥ 8,474 |
| 03 · `Fulcrum • rivet` y `Lever • boss` | 0,209 | 19–53 y 100–132 | 31 | 1,131 | ≥ 2,931 |
| 04 · `Fulcrum • rivet` y `Tub • floor` | ≥ 3,579 | 31–40 y 112–121 | 34 | 0,876 | ≥ 8,549 |
| 05 · `Core • rotor` y `Housing • cast barrel` | 0,220 | 17–46 y 107–134 | 34 | 1,441 | ≥ 4,672 |
| 05 · `Housing • cast barrel` y `Retainer • U spring` | 0,240 | 25–52 y 101–126 | 40 | 0,295 | ≥ 1,359 |

Para reproducir el caso del rotor, aislar la colección 05 y comparar F1, F34 y F66. En la web, mover **Herrajes** a aproximadamente el 38,5 % del recorrido. El punto de control en F34 tiene coordenadas mundiales de Blender (−123,895937, −95,998949, 11,226117) mm. El rotor se desplaza 28,018 mm en diagonal, mientras el cilindro permanece fijo. La misma prueba en el GLB devuelve un margen de 1,441 mm.

**Prioridad de corrección si se busca una secuencia física.** Confirmar qué fijaciones retienen el cilindro, definir sus ejes locales y comprobar la salida axial del rotor antes de desplazarlo lateralmente. Revisar después los pasadores y la tuerca con sus respectivos alojamientos. Las posiciones iniciales y finales por sí solas omiten los siete casos de la tabla. El orden real de reparación queda pendiente de documentación de la variante y de inspección física.

## Alertas que requieren otra interpretación

Se revisaron los 150 fotogramas enteros. De 9.316 pares posibles por fotograma, en F1 se solaparon 355 pares de cajas envolventes y el detector de superficies indicó 121 pares de mallas. En F66 y F137 también indicó 121. A lo largo de la animación aparecieron 189 pares distintos. Todos pertenecen al interior de su propio conjunto.

- **121 pares permanentes** se desplazan juntos, con un desplazamiento relativo máximo inferior a 0,000022 mm. En F1 hay material compartido entre `01 / Bridge • clinch stud` y su `rolled thread` con margen de 0,102 mm. La cubierta `01 / Pull • grained crown` y su `moulded shell` comparten un margen de 0,675 mm. La rosca y las capas del mismo componente se representaron con geometría superpuesta. Sumarlas como choques independientes inflaría el diagnóstico.
- **67 pares** presentan cruces intermitentes y movimiento relativo superior a 0,001 mm. Se probaron volumétricamente los siete ejemplos de la tabla. Los otros 60 quedan como candidatos.
- **Una alerta casi coplanar** corresponde a `05 / Core • rotor` y `05 / Core • throat`. En F34 y F44 aparecieron 72 pares de triángulos por fotograma. La superposición de sus cajas en Z apenas alcanzó 0,000000355 mm. El movimiento relativo de todo el ciclo fue inferior a 0,000017 mm. La precisión disponible impide atribuirle interferencia mecánica.
- **Control negativo.** Ninguna de las siete mallas del conjunto 07 genera cruces transitorios. El botón y la guía se mantienen a 0,520 mm en F1 y F40, pese al solapamiento de sus cajas. En F66 las cajas distan al menos 9,759 mm.

## Continuidad y cinemática

En F1, dos elementos quedan geométricamente aislados incluso en la vista armada. Las medidas siguientes describen separaciones digitales. Pueden ser intencionadas para que las piezas se distingan visualmente.

| Elemento | Verificación en F1 | Consecuencia |
| --- | --- | --- |
| `07 / Rod • stub` | 0,040 mm hasta el botón, 2,704 mm hasta la guía, 2,811 mm hasta el anillo y al menos 2,98 mm hasta las tres pestañas. | El extremo de varilla y el botón están separados. Al desarmar se desplazan 17 y 26 mm en sentidos opuestos. |
| `05 / Cam • peened hub` | 0,060 mm hasta el brazo de la leva y 0,075 mm hasta el rotor. Las otras cajas quedan a más de 2 mm. | La geometría deja libre el centro de la leva. La escena carece de una unión que transmita el giro de la llave. |

Las 90 mallas animadas siguen la misma progresión de traslación, con diferencias relativas inferiores a 0,000002. Las otras 47 permanecen fijas. Las matrices conservan rotación y escala. La manija exterior se desplaza 59,775 mm y su pasador 27,857 mm. El resorte se traslada como cuerpo rígido. En los siete conjuntos hay cero restricciones, controladores y claves de forma. Para modelar el accionamiento faltan la cadena de varillas, los elementos internos del bombín y el acoplamiento entre controles. La [inspección R34](../../references/R34/SJ413Q_R34_Inspection.html) también documenta esas omisiones y remite a la escena completa para otros movimientos.

Cada malla evaluada contiene una sola isla, aristas de dos caras, orientación coherente y volumen firmado positivo. Hay **200 triángulos con área menor de 10⁻⁸ mm²**, 28 en cada representación del puente plegado y 72 en cada reflejo del obturador. Conviene revisar su triangulación antes de operaciones booleanas. El inventario topológico deja sin certificar las autointersecciones y la fabricación.

## Qué conserva la web

| Prueba | Resultado |
| --- | --- |
| Geometría en F1 | Coinciden las 137 mallas, los 323.112 triángulos, los materiales asociados por nombre y los siete grupos. La variación máxima entre esquinas correspondientes de las cajas es inferior a 0,0004 mm. |
| Movimiento | Los 9.042 orígenes comparados en F1–66 difieren menos de 0,0004 mm. Se comprobaron además nueve posiciones del control, ida y vuelta. |
| Cruces | Los nueve puntos interiores ensayados en Blender también están dentro de ambos sólidos en Three.js. El margen varió menos de 0,00001 mm. |
| Tiempo | Blender mantiene la pose inicial hasta F14, la separación máxima de F66 a F88 y recupera exactamente la pose de F1 en F137. El GLB contiene una pista global de 2,708 s a 24 fps con 90 canales de posición. El [visor](../../web/src/main.js) recorre F14–66 y vuelve en sentido inverso. Omite las pausas y la curva de retorno de F89–137. |
| Materiales y escena | El GLB contiene 13 materiales y ninguna textura de normales. Se pierde el microrelieve procedural de seis materiales. La aplicación genera su propia iluminación y superficie de apoyo. Quedan fuera las diez cámaras, las cuatro luces y la mesa originales. |

El contraste geométrico comprueba conteos, límites, posiciones y testigos locales. La equivalencia completa de cada triángulo y del render queda fuera de esas pruebas.

## Método y reproducción

Desde la raíz del proyecto, con el alias SSH de Windows disponible y las dependencias de Node instaladas, ejecutar en este orden.

```sh
scripts/blender-windows.sh audit/parts.py references/R34/SJ413Q_R34_Parts.blend docs/auditoria/datos
node audit/parts-web.mjs
```

[El script de Blender](../../audit/parts.py) evalúa los modificadores, comprueba las transformaciones de los 150 cuadros y verifica la rigidez de la geometría en seis poses adicionales a F1. Cruza las cajas y luego los triángulos mediante BVH, sin holgura añadida. En los casos seleccionados vuelve a evaluar las dos mallas. Para superficies disjuntas próximas considera las distancias vértice–cara y arista–arista y comprueba la paridad desde un vértice de cada malla para detectar contención. Las cotas con ≥ proceden de cajas separadas.

En los cruces seleccionados se prueban 2.500 puntos reproducibles en la zona de solapamiento de las cajas. El punto registrado exige seis rayos con número impar de intersecciones por malla y margen superior a 0,001 mm. [El comparador de Three.js](../../audit/parts-web.mjs) repite la prueba en el GLB y verifica por separado que el ángulo sólido total dividido por 4π es +1 para cada malla con tolerancia de 0,00001. Una búsqueda sin punto interior resulta inconclusa. El muestreo por cuadros enteros puede omitir sucesos entre ellos.

[Geometría y movimiento](datos/herrajes-geometria.json) · [Cruces por pareja y fotograma](datos/herrajes-cruces.json) · [Puntos de prueba y distancias](datos/herrajes-testigos.json) · [Poses para la comparación](datos/herrajes-poses.json) · [Resultados del GLB](datos/herrajes-web.json)
