# Referencias del Suzuki SJ413Q de 1984

El proyecto representa el carro negro del propietario. El año y la variante proceden de su identificación del vehículo. La escena [SJ413Q R34](../references/R34/SJ413Q_R34.blend) conserva el montaje de partida. Para revisar cómo se ve la puerta del conductor, la [inspección R34](../references/R34/SJ413Q_R34_Inspection.html) incluye las fotos P11 del exterior y 03 del interior, junto a los renders de Blender.

## Qué comparar en cada versión

| Referencia | Uso en el modelo |
| --- | --- |
| [SJ413 y SJ410 en la cronología de Suzuki](https://www.globalsuzuki.com/globalnews/2002/0305_press6.html) | Suzuki fecha el SJ413 de 1,3 L en 1984 y el SJ410 de 1,0 L en 1982. El SJ410 sirve para contrastar la silueta. Para el vano motor, partir de las fotos del SJ413Q. |
| [Jimny 1300 JA51 de 1984, Suzuki Japón](https://www.suzuki.co.jp/car/entertainment/4wd_history/detail/ja51.html) | La versión japonesa de puertas metálicas ofrece referencias de proporción y suspensión. Su distancia entre ejes de 2.030 mm, sus ballestas y su motor G13A describen esa versión. Verificar cada dato antes de aplicarlo al carro. |
| [Jimny y Samurai en la historia de Suzuki](https://www.globalsuzuki.com/100th/history-en.html) | Suzuki agrupa los nombres al presentar la serie 1300 en noviembre de 1984. Su [cronología de lanzamientos](https://www.globalsuzuki.com/globalnews/2002/0305_press6.html) recoge Samurai en 1985. Identificar el mercado y el año de cada foto antes de copiar parrilla, tablero o molduras. |
| [Catálogo SJ413/SJ413Q, E01 tipo 1 en PartSouq](https://partsouq.com/catalogs/suzuki/vehicle/vin/jsa0sj50000112562/ce4u/record/range/443/) | Para localizar despieces, consultar las figuras 70–76 de suspensión y ruedas, 97 del chasis y 142–144 de puerta, vidrio y cerradura. El enlace apunta a un ejemplo de catálogo. El tipo y el mercado de la unidad del propietario quedan por confirmar. |

## Puertas delanteras

La [inspección R34](../references/R34/SJ413Q_R34_Inspection.html) usa la figura 82 de la edición 1988½. Al compararla con el [despiece SJ413Q-3 E01 de PartSouq](https://partsouq.com/catalogs/suzuki/diagram/vin/jsa0sj50000158216/ce4u/record/range/379/interior-trim-sjz3i/front-door-lock-dk0cu/plain/) coinciden los códigos de las manijas exteriores. Cambian los de las interiores y el cilindro izquierdo.

| Pieza | R34, referencia 1988½ | SJ413Q-3 E01 |
| --- | --- | --- |
| Manija exterior izquierda | 82820-83000 | 82820-83000 |
| Manija exterior derecha | 82810-83000 | 82810-83000 |
| Manija interior izquierda | 83130-80110-281 | 83130-80100-281 |
| Manija interior derecha | 83110-80110-281 | 83110-80100-281 |
| Cilindro izquierdo | 77402-70832 | 77400-70832 |

Mantener los códigos como referencias visuales hasta cotejarlos con las piezas instaladas. Para modelar las varillas que faltan en R34, el despiece E01 identifica los pares de mando, manija y seguro con las posiciones 13–14, 15–16 y 24–25. Falta medir sus recorridos y puntos de unión en el carro.

## Poses de control en Blender

| Archivo | Fotogramas documentados en la inspección R34 |
| --- | --- |
| `SJ413Q_R34.blend` | El carro se presenta en el 31. La manija sube del 93 al 99 y regresa al 110. Las puertas están abiertas en el 119. |
| [SJ413Q_R34_Parts.blend](../references/R34/SJ413Q_R34_Parts.blend) | La cámara 09 muestra el conjunto izquierdo armado en el 1, separado en el 66 y de nuevo armado en el 137. |

El despiece separa los componentes para verlos con claridad. El orden de desmontaje real y las tolerancias físicas quedan por verificar. R34 estima profundidades ocultas, dimensiones de los resortes, colores de bujes y recorridos manuales. También omite los elementos internos del cilindro.
