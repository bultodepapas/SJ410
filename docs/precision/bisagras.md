# Tornillos de las bisagras delanteras

En R35 los 16 tornillos de las cuatro bisagras terminaban dentro de los resaltes de apoyo. En la fijación inferior de la bisagra superior izquierda del pilar, por ejemplo, faltaban 1,92 mm para alcanzar la cara del pilar. R36 conserva los centros y prolonga el vástago hasta 20 mm bajo cabeza. La punta entra en los nuevos alojamientos de la carrocería.

## Qué se observa en el coche

La imagen empaquetada `SJ413Q  |  P11 • window reference` y la [foto P11 de la inspección](../../references/R34/SJ413Q_R34_Inspection.html) muestran en la puerta izquierda dos bisagras brillantes. Cada una tiene dos fijaciones en vertical sobre el pilar y dos en horizontal sobre la puerta. La nota interna `R32 | Hinge inspection` cita también P09 para el otro lado. Se conservaron el acabado claro y la distribución de R35. La foto carece de detalle suficiente para identificar la herramienta, el material o la longitud.

El [catálogo de puerta delantera SJ413 en xparts](https://xparts.kbsr.co.jp/chassis/SJ413/front-door-front-door) agrupa los tornillos de 8 × 20 mm `09125-08002-000` y `09125-08015-XC0` en la posición 7. La posición 8 incluye la arandela `09160-08086-000` de 8,5 × 18 × 0,5 mm. El [despiece del Samurai SJ413, figura 86](https://samurai.pereslegin.ru/sources/manuals/files/santana-catalogs/my2001_00000a01563-02i_1.3-petrol.pdf#page=127) indica 16 tornillos de bisagra. Estos catálogos sirven para elegir una variante de estudio. No identifican los recambios instalados en la unidad de 1984.

La [fotografía de recambios de Suzuki Parts USA](https://suzukipartsusa.com/shop/qty-20-door-hinge-screws-tailgate-oem-suzuki-samurai-85-95/) muestra tornillos de cabeza ancha abombada, con huella de cruz. El [inventario independiente de tornillería Suzuki](https://github.com/autowp/suzuki-fasteners/blob/main/src/app/data.ts#L2301-L2313) asocia `09125-08015` con una cabeza de ese tipo. La [tabla de Linex, JIS B1111](https://www.linex.co.jp/products/jis/parts01/) y el [dibujo de Hanshin Neji](https://www.nejireo.com/en/amfile/file/download/file/579/product/45147/#page=1) dan para M8 un paso de 1,25 mm, un diámetro nominal de cabeza de 17,8 mm y una altura de 4,8 mm. La geometría de la cruz, su orientación y la terminación de la rosca son aproximaciones.

## Cambios medidos en Blender

Las cotas se tomaron en F31, en milímetros, sobre la geometría evaluada. La última fila mide la altura del metal que queda alrededor del hueco de la herramienta. El vértice teórico de la cúpula sería de 4,8 mm.

| Medida | R35 | R36 |
| --- | ---: | ---: |
| Longitud bajo cabeza | 8,118 | 20,000 |
| Diámetro máximo del vástago | 7,19 | 8,00 |
| Diámetro de cabeza | 13,76 | 17,80 |
| Diámetro interior de arandela | 8,02 | 8,50 |
| Diámetro exterior de arandela | 16,30 | 18,00 |
| Espesor de arandela | 1,287 | 0,500 |
| Altura máxima de cabeza en la malla | 3,861 | 4,700 |

El [generador](../../model/precision/hinges.py) conserva los nombres de R35 para localizar los cambios. En `R32 / LH upper`, aislar `Socket button`, `Socket floor` y `Bearing washer`. Las mallas contienen el tornillo helicoidal, la sombra del fondo de la cruz y la arandela. Al comparar los renders de la misma bisagra en F31, se distingue la cruz y queda visible un borde de arandela más estrecho.

El taladro de paso adoptado mide 8,56 mm, próximo al diámetro de 8,54 mm de los agujeros de la hoja de R35. Se ajustaron doce mallas adyacentes, seis por lado. Son el pilar, la aleta, el costado del cortafuegos, la unión superior y el retorno de la aleta, y la piel exterior de la puerta. El perfil interior de la unión roscada, la placa cautiva y la precarga quedan por determinar. Los agujeros son holguras de representación del modelo.

| Comparación en F31 | Vista de la bisagra superior izquierda |
| --- | --- |
| R35 | ![Tornillos anteriores](vistas/bisagra-r35.png) |
| R36 | ![Tornillos con cabeza de cruz](vistas/bisagra.png) |

Los renders corresponden a la comparación de formas previa a compartir una malla para los tornillos iguales. Se conservaron la orientación y el apoyo de cada uno. Los [resultados de las 73 poses](datos/hinges.json) corresponden al modelo con mallas compartidas.

## Ensayo de movimiento

El [control de bisagras](../../model/precision/check_hinges.py) compara 48 mallas de fijación con las piezas de su entorno en un banco de 134 objetos geométricos. En Blender 5.3.0 se comprobaron F31, F75 a F145 y F148, 73 poses. Las piezas solidarias se comparan entre sí en reposo. Las que cambian de posición relativa se contrastan en cada muestra.

- Las 48 mallas de fijación quedaron cerradas con volumen positivo. Se midió por separado el apoyo de cabeza sobre arandela y de arandela sobre hoja. La separación axial fue inferior a 0,001 mm.
- No se detectaron cruces de triángulos en los demás pares comprobados. La puerta izquierda alcanzó −54° y la derecha +54° en F119. La desviación máxima de los orígenes respecto a sus padres fue inferior a 0,001 mm y el regreso en F148 fue completo.
- El ensayo comprueba la animación en fotogramas enteros. No acredita tolerancias físicas, resistencia, roscado interior ni el tipo de tornillo que lleva el coche. Para confirmarlo hacen falta fotos perpendiculares de las cuatro bisagras con una regla y medidas de una fijación fuera del alojamiento.

```sh
scripts/blender-windows.sh model/precision/check_hinges.py model/SJ413Q_1984_R36.blend .work/precision-bisagras/verificacion
```
