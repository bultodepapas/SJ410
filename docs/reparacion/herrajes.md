# Banco de herrajes de la puerta izquierda · R35

**Ninguno de los 67 pares móviles señalados en la [auditoría R34](../auditoria/herrajes.md) presenta cruces de superficies en las poses evaluadas.** La [copia de Blender](../../model/SJ413Q_1984_Herrajes.blend) conserva las siete vistas, los nombres y las 137 mallas del banco. En el [GLB de Herrajes](../../web/public/model/parts.glb), las siete parejas con penetración confirmada también superan la comprobación de contención en Three.js.

Para revisar la cerradura en Blender, elegir la cámara 09 y comparar F1, F34 y F66. En la web se puede aislar **Cilindro de la cerradura** y llevar el control al 38,5 %. En ese punto el rotor comienza a salir por su eje. El desplazamiento lateral comienza en F52, cuando ya ha avanzado 27 mm en sentido axial.

## Qué cambia

| Vistas | Corrección | Desplazamiento relativo máximo en el GLB |
| --- | --- | --- |
| 01 y 02 · Manija exterior | Los espárragos salen de las tuercas antes de apartarlas. El pasador, los brazos y los resortes conservan su ajuste. La vista posterior separa además los anillos de tope. | 82,58 mm entre soporte y tuerca. Menos de 0,00002 mm entre pasador y brazo y entre pasador y resorte. |
| 03 y 04 · Manija interior | Se recorta la cara oculta del labio de la cazoleta. La cabeza inferior queda integrada mediante unión booleana al apoyo. Se extrae el pasador por arriba antes de retirar la palanca. | 96,04 mm entre pasador y palanca. 58,00 mm entre pasador y fondo. |
| 05 y 06 · Cerradura | La leva sale junto con su centro. El retenedor se aparta por la abertura de la U. El rotor se desplaza primero por el interior del cilindro. Una ventana permite examinar cinco láminas y dos guías. | 42,06 mm entre rotor y cilindro. 33,00 mm entre cilindro y retenedor. |
| 07 · Seguro | La varilla y el botón se extraen juntos. El anillo se separa después. | El extremo de la varilla llega al asiento del botón. |

En F1 se prolongaron el extremo de la varilla en 0,04002 mm y los centros de las levas en 0,06003 mm. La distancia de un vértice al asiento opuesto queda por debajo de 0,00001 mm en los tres casos. La corrección de diagonales del puente y del bisel del obturador eliminó los 200 triángulos de área inferior a 10⁻⁸ mm². La cámara 09 deja al menos un 6,5 % de margen hasta los bordes en todas las poses muestreadas.

Las cotas proceden del modelo digital. La representación del eje extraíble, la sección del rotor y la secuencia de desmontaje son ilustrativas. Faltan mediciones físicas de esta cerradura. La animación deja fuera la transmisión de par, la deformación de resortes y el accionamiento mediante varillas en la puerta instalada. El banco muestra vistas repetidas del mismo lado.

## Pruebas

- [Blender 5.3.0](datos/herrajes-blender.json) evaluó 299 poses de F1 a F150, incluidos todos los medios fotogramas. Las 137 mallas se desplazan y vuelven exactamente al origen en F137. La altura mínima sobre Z = 0 fue de 0,300 mm. Las superficies evaluadas están cerradas y orientadas de forma coherente.
- [GLB reimportado](datos/herrajes-web.json) conserva 319.836 triángulos y un clip de F1 a F66 a 24 fps. Se evaluaron 131 poses con el mismo paso. El visor recorre F14–66 y vuelve reproduciendo esa pista en sentido inverso. Blender mantiene F66–88 y usa F88–137 para el retorno.
- [Three.js](datos/herrajes-three.json) contrastó 17.947 posiciones mundiales de los orígenes con Blender. El mayor error fue de 0,000022 mm redondeando hacia arriba. En las siete parejas confirmadas en R34 se comprobó además el ángulo sólido orientado de cada malla desde un punto de cada componente conexo de la otra, en ambos sentidos. Se incluyeron las ocho islas del rotor.

El [verificador](../../model/repair/check_parts.py) cruza cajas y luego triángulos por BVH. Verifica que las transformaciones solo cambien por traslación. En F1 incluye todos los pares. En las demás muestras vuelve a probar los 8.297 pares con movimiento relativo superior a 0,001 mm en algún momento. Quedan 119 coincidencias de superficies en F1 entre elementos solidarios, como la rosca sobre el espárrago. El [comparador](../../model/repair/check_parts_web.mjs) exige que ninguna corresponda a los 67 pares móviles originales. El muestreo no descarta sucesos entre muestras ni certifica tolerancias de fabricación.

## Reproducción

Desde la raíz del proyecto, con Node, las dependencias del visor y el equipo Windows configurado, se puede reconstruir y comprobar el banco sin alterar R34 ni los archivos publicados.

```sh
d=.work/r35-parts
mkdir -p "$d"
cp references/R34/SJ413Q_R34_Parts.blend "$d/source.blend"
cat model/repair/accessories.py model/repair/parts.py model/repair/check_parts.py model/parts.py > "$d/rebuild.py"
scripts/blender-windows.sh "$d/rebuild.py" "$d/source.blend" "$d/final"
gzip -c "$d/final/parts.glb" > "$d/final/parts.glb.gz"
scripts/blender-windows.sh model/repair/check_parts.py "$d/final/parts.glb.gz" "$d/final"
node model/repair/check_parts_web.mjs "$d/final"
node --test --test-name-pattern=herrajes tests/models.test.js
```

El último comando comprueba el GLB publicado. Los informes incluyen las huellas SHA-256 de la copia y del GLB ensayados.

## Materiales en el visor

El GLB mantiene 13 materiales. Los seis que usan relieve procedural en Blender reciben en el visor una [aproximación del grano](../../web/src/parts-materials.js) en coordenadas locales. Se leyeron la escala de Noise Texture y la distancia e intensidad de Bump directamente en los nodos. El ruido tridimensional conserva tres octavas, rugosidad 0,5 y lacunaridad 2. El visor omite frecuencias demasiado finas para el tamaño de píxel. Solo cambia la normal de iluminación. El patrón de ruido y el filtrado difieren de Cycles. Abrir el GLB en otro programa conserva los materiales base y los colores del rotor, pero requiere recrear ese relieve.
