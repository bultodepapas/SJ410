# R43 · Sistema eléctrico del SJ413Q

Abre **Electricidad** en el visor. Hay 54 recorridos. Selecciona **Carga · testigo L**, pon la llave en **ON · parado** y pasa a **En marcha**. El testigo se apaga. Mantén el motor en marcha y elige **Sin correa** para ver cómo vuelve a encenderse. En **Carga · salida B+** puedes comprobar la pérdida de carga con el mismo fallo.

![Ruta de la reversa en el visor](visor.png)

## Qué se ha reconstruido

El [Blender editable](../../model/SJ413Q_1984_R43.blend) abre en el fotograma 31. La escena principal incorpora **83 objetos** repartidos entre motor y cabina. Añade el soporte, la caja, las 28 láminas de contacto y los 14 fusibles, el paso de alimentación por mamparo, el retorno de carrocería, la ficha del regulador y los terminales de baja tensión de la bobina. Conserva los cables gruesos de la versión anterior. La funda corrugada roja se interpreta como una protección mecánica. Su proximidad al positivo de batería no implica que alimente directamente los faros.

| Caja bajo el tablero | Encendido electrónico |
| --- | --- |
| ![Dos filas de siete fusibles](electrico-caja.png) | ![Bobina, módulo, distribuidor y cables de bujías](electrico-encendido.png) |

En **R43 / 14 · Red eléctrica**, los objetos `Red /` y los puntos de latón representan recorridos y terminales funcionales. El [grafo](../../web/src/red.json) tiene 109 nodos y 165 tramos dirigidos, incluidos contactos internos y los dos sentidos de algunos conductores compartidos. Una línea verde puede representar la continuidad a través de la chapa o del bloque. Dos líneas que se cruzan o circulan por la misma funda solo están conectadas si comparten el terminal indicado en la ruta. El banco reutiliza curvas del vehículo y completa los tramos desconocidos con aproximaciones. Las trayectorias son inadecuadas para calcular longitudes de corte.

Las fotos del Q identifican los accesorios de techo. El material disponible no muestra ambos lados del portafusibles, el enchufe del alternador ni los extremos de cada ramal de esta unidad. El modelo toma la topología del Samurai 1986–87 estadounidense como hipótesis de trabajo. El [manual técnico SJ, págs. 62–74](https://www.zukimania.org/manuali/manuale_tecnico_sj.pdf#page=62) distingue SJ410, Santana y SJ413. Cambian la distribución de los fusibles y los alternadores. Esta diferencia impide trasladar números de cavidad, colores o amperajes al vehículo del propietario sin inspeccionarlo.

## Cómo leer la red

- **Arranque.** El positivo grueso va a B del solenoide. La llave conduce la corriente de mando a S por ST. El interruptor del embrague corresponde al mercado estadounidense. Con el enlace abierto el cable de B conserva positivo, pero falta mando. El motor de arranque retorna a través de la carcasa y el bloque. El retorno del mamparo es independiente en el esquema simplificado.
- **Carga.** El borne B+ comparte con los consumidores el lado protegido del enlace. La ruta de carga lo recorre hacia la batería. El regulador tiene entrada IG y salida L para el testigo. Se modela el regulador integrado. Quedan por identificar fabricante, corriente nominal y tipo de conector de esta unidad.
- **Encendido.** El positivo de baja alimenta la bobina y el módulo. El módulo conmuta el borne 1. La interrupción del primario induce la alta tensión. El secundario tiene rutas independientes de la torre al rotor y de la tapa a cada bujía, en orden 1 → 3 → 4 → 2. La variante de corte de combustible por módulo se conserva como comparación estadounidense.
- **Luces.** Cada lado tiene alimentación positiva protegida. El conmutador selecciona el retorno de bajas o altas a masa. Las luces de posición tienen otra alimentación. Emergencia y giro comparten destellador, pero solo emergencia recibe alimentación permanente. Reversa depende de IG y del contacto de la caja.
- **Tablero.** Los emisores de nivel y temperatura son resistivos. Presión de aceite, frenos y 4×4 emplean contactos. El motor del limpia conserva el recorrido de estacionamiento al soltar el mando con contacto puesto.
- **Accesorios.** Las luces auxiliares tienen una propuesta independiente con fusible, bobina 85/86 y contacto 30/87. El visor permite abrir ese contacto sin desactivar la bobina. No se han medido consumo ni sección. La propuesta no asigna un calibre de fusible.

![Batería, enlace, arranque y alternador en el banco de Blender](electrico-carga.png)

## Protección y distribución

La tabla sigue la figura 21-14 del [manual del Samurai 1986–87, pág. 465 del PDF](https://jdmfsm.info/Auto/Japan/Suzuki/Jimny/SJ%20Samurai%20Sierra%20Drover%20%281985-1994%29/1986-1987%20Samurai%20Service%20Manual/1986-1987%20Samurai%20Service%20Manual.pdf#page=465). Los identificadores son del visor. El orden en dos filas es ilustrativo. En los códigos de color, B significa negro y Bl significa azul. Son valores del manual de comparación, sin prescripción de recambios para el SJ413Q.

| Alimentación | Identificador | A | Salida | Ramas |
| --- | --- | ---: | --- | --- |
| Permanente | HR | 10 | W/R | Faro derecho |
| Permanente | HL | 10 | W/Bl | Faro izquierdo |
| Permanente | HORN | 10 | W | Bocina y plafón |
| Permanente | STOP | 10 | G | Freno |
| Permanente | HAZ | 10 | W/G | Emergencia |
| Accesorios | ACCF | 15 | W/B | Encendedor y radio |
| Contacto | IGF | 15 | B/W | Encendido, cuadro, regulador y corte de combustible |
| Contacto | FAN | 15 | Lg | Soplador de cabina |
| Contacto | DEF | 15 | Y/G | Luneta térmica opcional |
| Contacto | WIP | 15 | Y/Bl | Limpiaparabrisas y bomba de lavado |
| Contacto | TURN | 10 | Y | Giro y reversa |
| Posición | ILL | 5 | R/Y | Cuadro y placa |
| Posición | PR | 5 | R/G | Posición derecha |
| Posición | PL | 5 | R/Bl | Posición izquierda |

## Ensayos del visor

Cada recorrido da por accionado su mando. Por ejemplo, la prueba de reversa supone la marcha engranada. La llave y el estado de giro se imponen desde el selector. La posición en marcha permite aislar fallos aunque el carro real no pudiera sostener ese régimen. Se supone que IG permanece activo en START y ACC se desconecta. El punto móvil indica orden de lectura. La [lógica](../../web/src/continuity.js) evalúa la disponibilidad del circuito completo. En gris puede haber tramos todavía energizados. No calcula intensidades, caídas de tensión, retornos parásitos, resistencia de masas ni calentamiento.

| Prueba | Resultado esperado |
| --- | --- |
| START y embrague abierto | No se excita S. B conserva positivo |
| START con IGF abierto | El arranque gira sin chispa |
| OFF con HL abierto | No hay altas ni bajas izquierdas. El faro derecho sigue disponible |
| OFF con TURN abierto | Emergencia sigue disponible |
| ON con TURN abierto | Giro y reversa quedan sin alimentación |
| Relé de bocina abierto | La bobina puede recibir mando, el contacto no alimenta la bocina |
| Motor en marcha sin correa | Se pierde la carga y se enciende el testigo L |
| Motor en marcha con presostato cerrado | Se enciende el testigo de aceite |

## Evidencia y límites

El [manual de taller estadounidense](https://jdmfsm.info/Auto/Japan/Suzuki/Jimny/SJ%20Samurai%20Sierra%20Drover%20%281985-1994%29/1986-1987%20Samurai%20Service%20Manual/1986-1987%20Samurai%20Service%20Manual.pdf) permite reconstruir los siguientes elementos por página del PDF.

| Páginas | Uso |
| --- | --- |
| 212 y 219 | Primario, distribuidor y orden de encendido |
| 223 y 235 | Solenoide, embrague, alimentación B+, IG y L |
| 449–451 y 454 | Cuadro, conmutación de faros y destellador |
| 456 y 458–463 | Leva del limpia, emisores, testigos y desempañador |
| 465–469 | Reparto de fusibles, rutas, grapas y retornos |
| 479–480 | Comparación de Canadá y EE. UU., relé de bocina y módulo de carburador |

Se contrastaron las [fotos del vano de un Samurai de 1987](https://bringatrailer.com/listing/1987-suzuki-samurai-35/) con las imágenes comerciales del [enlace de batería](https://suzukipartsusa.com/shop/2-sided-fusible-link-battery-fuse-samurai-80-95/), [caja](https://suzukipartsusa.com/shop/fuse-box-plus-fuses/) y [bobina](https://suzukipartsusa.com/shop/ignition-coil-sj413-suzuki-samurai-86-89/). El [catálogo, pág. 142](https://www.samuraiaventura.com/application/files/9215/6233/1935/manual-samurai-1.3_1.9TD_1.9D.pdf#page=142) y el [despiece estadounidense 1986–88](https://www.megazip.net/zapchasti-dlya-avtomobilej/suzuki/samurai-8583/sj413-18320/sj413-my-86-88-328889/wiring-harness-3819681) distinguen varios mazos, fijaciones y opciones. La foto de fusibles sueltos carece de valor para determinar su calibre de origen.

Las fotos de terceros, los manuales y sus láminas quedan en el índice local privado. Las imágenes de esta guía son capturas propias de Three.js y renders del modelo. Para decidir la variante del Q faltan vistas de la tapa y reverso de la caja, las fichas de la llave y del alternador, el distribuidor, los terminales del carburador, el paso a la zaga y los empalmes de accesorios. Tampoco se han levantado todos los pines, ramales de emisiones, avisadores opcionales ni flexiones al mover motor, puertas o luneta.

## Controles del modelo

- [Registro de Blender](datos/electricidad.json) y [copia reabierta](datos/SJ413Q_1984_R43.json). Las curvas del esquema se verifican por extremos con tolerancia de 0,002 mm frente a las coordenadas digitales. La tolerancia se refiere al intercambio de datos.
- [Contactos F31](datos/contactos.json). Se comparan triángulos evaluados de las piezas nuevas entre sí y con vecinos del coche. Se corrigieron cruces con el manguito inferior, la alimentación de gasolina, la sujeción de batería y entre IG y L. Permanecen solapes de montaje, por ejemplo en las terminaciones simplificadas del cable de masa y en los contactos de la caja. El control estático no garantiza holgura ante vibración ni detecta cuerpos íntegramente contenidos en otros.
- [Barrido del GLB](datos/despiece-objetos.json). Las 411.315 consultas por sistemas y 3.683 por objeto no añadieron pares con cruces durante el despiece respecto al montaje inicial. La [animación de Blender](datos/despiece.json) conserva 360 fotogramas.
- [Pruebas eléctricas](../../tests/electrical.test.js). Extremos y tramos, selectividad de los 14 fusibles, control del arranque, relés, encendido, testigos y separación de los cables del regulador.

## Reproducción

```sh
mkdir -p .work
d=$(mktemp -d .work/r43.XXXXXXXX)
python3 model/electrical/build.py "$d/crear.py"
scripts/blender-windows.sh "$d/crear.py" model/SJ413Q_1984_R42.blend "$d/candidato"
python3 model/electrical/check.py "$d/candidato" "$d/comprobar.py"
scripts/blender-windows.sh "$d/comprobar.py" "$d/candidato/SJ413Q_1984_R43.blend" "$d/control"
scripts/blender-remote.sh model/electrical/render.py "$d/candidato/SJ413Q_1984_R43.blend" "$d/render"
mkdir -p "$d/.work"
cp -R "$d/candidato/raw" "$d/.work/raw"
```

Empaqueta el candidato siguiendo el [procedimiento del despiece](../parabrisas/README.md#reproducción) desde `root="$PWD"`. El archivo `red.json` del candidato se usa en `web/src/`. El coche se guardó y reabrió en Windows con Blender 5.3. Uranio utilizó Blender 5.2.6 y OptiX solo para renderizar. Comprueba la entrega con `shasum -a 256 -c docs/electricidad/SHA256SUMS`, `pnpm check`, `pnpm offline`, `pnpm check:viewer` y `node scripts/check-public.mjs`.
