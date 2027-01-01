# Suzuki SJ413Q · 1984

[Ver el U87 con ballestas](https://sj410.vercel.app/) · [Abrir Confort D86 con espirales](https://sj410.vercel.app/?suspension=d86) · [Versiones y comprobaciones del visor](docs/visor-u87/README.md)

En el visor, abre **Corte 3D → Transversal** y mueve el deslizador desde el frente hasta el portón. Activa **Franja** para ver una sección delgada o **Rayado** para distinguir las superficies cortadas. En **Motor** puedes hacer el [mismo corte con los pistones en movimiento](docs/visor-motor.png).

![Corte longitudinal del SJ413Q con rayado de las superficies](docs/visor-corte.png)

La [revisión R47](docs/combustion/README.md) reconstruye las cuatro bujías, el carburador de doble cuerpo y la salida de agua al radiador. En **Internos → Bujía, carburador y agua** compara el arranque en frío en F1, el termostato abierto en F105 y los dos cuerpos en carga en F168. En Blender abre la escena 18. La variante de arranque automático es de comparación.

La [revisión R46](docs/asientos/README.md) reconstruye las dos sillas delanteras y la banca trasera. Abre el [banco de asientos](model/SJ413Q_1984_Asientos.blend) para ver la tapicería, las correderas y las bisagras. La escena 17 comparte las piezas con el carro completo.

La [revisión R45](docs/pistones/README.md) reconstruye los cuatro pistones, las bielas y los brazos del cigüeñal. En **Motor** puedes ver el ciclo de 720°. En **Internos → Pistón y biela**, detén el despiece en F112 para inspeccionar la corona, los aros y el bulón. En Blender abre la escena 16.

La [revisión R44](docs/opticas/README.md) reconstruye las exploradoras de la defensa y añade los conectores y las guías de luz de los faros según las fotos del carro. En **Vehículo → Luces**, elige **Frente**, **Faro** o **Exploradora** para acercarte. En Blender, la escena 15 permite comparar las ópticas apagadas y encendidas.

La [revisión R43](docs/electricidad/README.md) añade la caja de fusibles y completa conexiones de masa, carga y encendido. En **Electricidad** puedes seguir 54 recorridos, cambiar la posición de la llave y simular averías. La escena 14 de Blender separa las rutas ilustrativas del cableado instalado en el modelo. La referencia principal es el Samurai 1986–87. Falta confirmar el mazo de este Q de 1984.

La [revisión R42](docs/porton/README.md) reconstruye el portón inferior y su soporte del repuesto. En **Vehículo → Portón** puedes abrirlo y levantar la luneta. En Blender, la escena 13 deja el portón sin la rueda para inspeccionar la chapa y el cierre.

La [revisión R41](docs/carroceria/README.md) corrige las fijaciones de los cuatro ensanches y los dos repetidores delanteros. En **Internos → Guardabarros** puedes separar los tornillos, las arandelas y la tulipa izquierda. Usa F81 para ver el conjunto abierto.

La [revisión R40](docs/refrigeracion/README.md) reconstruye el radiador y las conexiones del motor. En **Internos → Refrigeración** puedes aislar el núcleo, el ventilador, el deflector y las mangueras.

La [revisión R39](docs/admision/README.md) reconstruye la admisión con una caja vertical y un cartucho extraíble. En **Internos → Filtro de aire** puedes retirar el manguito, abrir los cierres y levantar la tapa.

La [revisión R38](docs/lubricacion/README.md) incorpora un filtro de aceite desmontable y corrige el recorrido de la guía de la varilla.

La [revisión R37](docs/parabrisas/README.md) corrige el apoyo del parabrisas y los pivotes de los limpiaparabrisas. Incluye un banco animado con el motor, las bielas y los dos brazos. La [revisión R36](docs/precision/README.md) incorpora fijaciones roscadas, un nuevo mecanismo de arranque y trayectorias de extracción por pieza. Conserva las [reparaciones de R35](docs/reparacion/README.md). El [informe de R34](docs/auditoria/README.md) y el [plan original](docs/auditoria/plan.md) conservan la comparación anterior a las reparaciones.

El [visor de Three.js](web/) abre el carro completo. El archivo local `SJ413Q.html` se puede abrir con doble clic en un navegador con WebGL 2, incluso sin conexión. Para crear esa copia después de clonar el repositorio, ejecuta `pnpm install --frozen-lockfile` y `pnpm offline` con Node.js 24 y pnpm 11. El HTML generado se guarda fuera del control de versiones.

![Vista del SJ413Q en perspectiva con los controles y las cinco cámaras](docs/visor.png)

## Inspección

- **Vehículo** permite girar, acercar, elegir cámara y abrir el capó, las puertas o el portón trasero. Toca una pieza para identificarla. Pulsa **Ocultar** o H para mirar debajo. La flecha de deshacer recupera la última pieza oculta.
- **Corte 3D** se activa y desactiva con C. El corte transversal avanza del frente hacia atrás, el longitudinal de izquierda a derecha y el horizontal de arriba abajo. Arrastra la barra, usa Mayús mientras arrastras sobre el modelo o inicia un barrido automático. **Invertir** cambia la mitad visible. **De frente** orienta la cámara perpendicular al corte. El botón de minimizar mantiene el corte y la X lo retira.
- **Franja** conserva el material entre dos planos paralelos. El ancho se indica en milímetros del modelo. El naranja marca las intersecciones. El rayado es una ayuda visual para volúmenes cerrados y puede ser irregular en mallas abiertas o superpuestas.
- **Sistemas** muestra 20 conjuntos. Pulsa un nombre para aislarlo o el ojo para ocultarlo. **Ver solo mecánica** retira la carrocería y el interior. Elige **Mostrar todo** para recuperar también las piezas ocultas individualmente.
- **Motor** reúne cigüeñal y pistones, válvulas y balancines y distribución. Las cuatro barras siguen las posiciones animadas de Blender entre F31 y F151, dos vueltas del cigüeñal. El ciclo se repite en el mismo sentido y comienza en pausa si se ha configurado movimiento reducido. La velocidad es ilustrativa.
- **Reproducción** permite pausar, avanzar y retroceder por pasos, repetir y cambiar la velocidad entre 0,25× y 2×. Los demás bancos vuelven por la misma trayectoria al repetir.
- **Despiece** separa los conjuntos respecto al chasis. Puedes arrastrar el control o reproducir el movimiento en ambos sentidos.
- **Internos** abre el tren motriz con 1.232 piezas en ocho conjuntos. Usa el selector para cambiar a **Pistón y biela**, **Arranque**, **Tuerca de rueda**, **Guardabarros**, **Refrigeración**, **Filtro de aire**, **Filtro de aceite** o **Limpiaparabrisas**. En este último, el indicador muestra el ángulo de barrido. Aísla **Motor y varillaje** para mirar desde la cabina. Pulsa **Encuadrar** para ver el volante completo.
- **Luces** controla los aros, las bajas y altas, tres grupos de auxiliares y los intermitentes delanteros. Pulsa **Apagar todas** para comparar las lentes.
- **Electricidad** abre el banco de 54 recorridos. Con la llave en **START**, elige **Arranque · mando** y simula **Embrague abierto**. El interruptor pertenece a la variante estadounidense de referencia. En móvil se accede con el icono del rayo.
- **Herrajes** muestra 137 mallas distribuidas en siete conjuntos de la puerta delantera izquierda. Puedes seleccionar piezas como el resorte, el cilindro o el retenedor.
- **Cámara** se controla con el ratón o el tacto. Arrastra para girar, acerca con la rueda o un pellizco y desplaza con el botón derecho o dos dedos. Con el visor enfocado funcionan las flechas, +, − e Inicio.

## Blender

El último editable incluido en el repositorio público es histórico. Abre [SJ413Q_1984_R47.blend](model/SJ413Q_1984_R47.blend) en Blender 5.3. La escena principal abre en F31. Usa el selector de escenas para elegir marchas y accesos, arranque, dirección, curva en 2H, compresión en 4H, articulación en 4L, extracción de la tuerca de rueda, [guardabarros](docs/carroceria/README.md), [limpiaparabrisas](docs/parabrisas/README.md), [refrigeración](docs/refrigeracion/README.md), [filtro de aire](docs/admision/README.md) o [filtro de aceite](docs/lubricacion/README.md). La [guía de inspección](docs/precision/README.md) incluye los controles y las posiciones de prueba.

Para revisar los mecanismos de la puerta izquierda, abre [SJ413Q_1984_Herrajes.blend](model/SJ413Q_1984_Herrajes.blend). Compara F1, F34, F66 y F137.

Para ver el despiece, abre [SJ413Q_1984_Despiece.blend](model/SJ413Q_1984_Despiece.blend) en Blender 5.3. Pulsa la barra espaciadora para reproducir 15 segundos a 24 fps. Hay 20 sistemas con trayectorias adicionales para el parabrisas, la banca, las alfombrillas y las líneas de freno y un estudio con tres luces y cámara animada.

| Fotogramas | Acción |
| --- | --- |
| 1–23 | Vehículo ensamblado |
| 24–60 | Apertura de ambas puertas a 54° |
| 84–120 | Cierre de puertas |
| 144–228 | Separación de los sistemas |
| 276–360 | Ensamblaje |

El despiece utiliza mallas simplificadas del visor. En R47 se conservan tornillería, piezas individuales, modificadores y mecanismos internos. Los [originales de Drive](references/README.md) se conservan en el equipo de trabajo.

### Trabajar con Codex

La skill local [`$blender-sj413q`](.agents/skills/blender-sj413q/SKILL.md) reúne las técnicas de [42 skills de Blender](.agents/skills/blender-sj413q/references/fuentes.md) adaptadas al carro. Permite buscar piezas en el inventario R34 y medir los GLB sin abrir Blender. Prueba con «`$blender-sj413q`, compara el rotor y el cuerpo del cilindro del grupo 05 en los fotogramas 1, 34 y 66».

## Fuentes y alcance

El [archivo de referencias](references/README.md) conserva los originales, las fotos de repuestos y los planos fuera de la rama pública actual. Consulta [las fuentes y medidas](docs/porton/README.md) y el [manifiesto de Drive](references/SHA256SUMS).

El visor agrupa los 10.627 objetos exportados del fotograma 31 en 20 conjuntos por sistema y material. El GLB del carro ocupa 19,25 MB. La conversión reduce triángulos y biseles y adapta los materiales para la luz del navegador. La apertura del capó usa el eje R13 y los 58° de la guía R30. Las puertas usan los pivotes y giros entre los fotogramas 31 y 119. Los herrajes se exportan por separado con su animación hasta el fotograma 66.

Las distancias del despiece son ilustrativas. Los recorridos y las medidas de piezas ocultas requieren contraste físico. Las [referencias de SJ410, SJ413, Jimny y Samurai](docs/referencias.md) identifican las diferencias de versión que conviene revisar antes de modelar o comprar piezas.

El modelo reproduce la placa del vehículo. Los Blender de la rama actual se guardaron sin fotografías. Los archivos originales y las fotos del vehículo se conservan localmente. Revisa estos datos antes de compartir el proyecto. Solo `web/dist/` es necesario para servir la web.

## Desarrollo y pruebas

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Abre [el visor local](http://127.0.0.1:5173/). Para obtener la web estática, ejecuta `pnpm build`. Para generar además el HTML portátil, ejecuta `pnpm offline`. Los GLB, las fuentes y las miniaturas se sirven localmente. El navegador de producción funciona sin conexión a Blender o Drive.

```sh
pnpm check
pnpm offline
pnpm check:viewer
```

Las pruebas comprueban los originales, la geometría, las trayectorias, el reparto de giro, las aperturas y la liberación del embrague en el GLB. La prueba del visor usa Chrome instalado y Playwright sin peticiones HTTP. Las capturas quedan en `.work/screens/`.

### Selección de piezas

El GLB del vehículo agrupa la geometría por sistema y material. El [índice de selección](web/src/pieces.json) asocia los tramos de triángulos a 9.771 objetos identificables de U87. Las caras sin procedencia inequívoca siguen disponibles por sistema. El visor conserva el nombre de origen de Blender y oculta los tramos sin desarmar las mallas.

Al publicar otra exportación del vehículo, usa `node model/pack.mjs --trace` en la carpeta de empaquetado con sus datos de entrada. Una vez copiado el GLB al visor, ejecuta desde la raíz `node scripts/piece-index.mjs ruta/a/trace.json` antes de compilar. Si omites la ruta se usa `.work/raw/trace.json`. El generador comprueba que la huella del GLB coincide con la de la traza.

## Regenerar desde los originales

El [procedimiento de R35](docs/reparacion/reproducir.md) genera el carro de partida y el banco de herrajes. La [reconstrucción de R36](docs/precision/README.md#reproducción) actualiza el carro, las vistas animadas y el despiece. La [reconstrucción de R37](docs/parabrisas/README.md#reproducción) parte de R36 y sirve de base a la [reconstrucción de R38](docs/lubricacion/README.md#reproducción). La [reconstrucción de R39](docs/admision/README.md#reproducción) usa el carro de R38. El [procedimiento de R40](docs/refrigeracion/README.md#reproducción) incorpora la refrigeración a partir de R39. El [procedimiento de R41](docs/carroceria/README.md#reproducción) actualiza los guardabarros a partir de R40. El [procedimiento de R42](docs/porton/README.md#reproducción) reconstruye el portón a partir de R41. El [procedimiento de R43](docs/electricidad/README.md#reproducción) genera las conexiones físicas y la red del visor a partir de R42. El [procedimiento de R44](docs/opticas/README.md#reproducción) genera la óptica frontal y su banco a partir de R43. El [procedimiento de R45](docs/pistones/README.md#reproducción) parte de R44 y actualiza los internos del motor. El [procedimiento de R46](docs/asientos/README.md#reproducción) incorpora los asientos a R45. El [procedimiento de R47](docs/combustion/README.md#reproducción) añade las bujías, el carburador y el termostato a R46. Para conservar ediciones manuales, trabaja sobre copias independientes.

El símbolo de Suzuki procede de Simple Icons 14.15.0. Las fuentes locales son Barlow Condensed y Manrope. Los iconos de los controles son de Lucide.
