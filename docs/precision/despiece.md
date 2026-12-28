# Despiece del SJ413Q · R36

[Escena editable](../../model/SJ413Q_1984_Despiece.blend) · [Modelo del visor](../../web/public/model/sj413q.glb) · [Inventario por pieza](datos/sistemas.json) · [Antecedente R35](../reparacion/despiece.md)

**El motor sube antes de avanzar y el banco trasero sale por el hueco que dejan los asientos delanteros.** El barrido de las mallas del visor no encontró nuevos pares de objetos que se atraviesen entre motor y chasis ni entre carrocería e interior. La comprobación conserva los contactos detectados en reposo y distingue el caso del marco del parabrisas descrito más abajo.

| Medida en el modelo | R35 | R36 |
| --- | ---: | ---: |
| Nuevos pares de objetos con cruces entre carrocería e interior al separar | 1122 | 0 |
| Nuevos pares de objetos con cruces entre chasis y motor al separar | 185 | 0 |
| Cota inferior de separación entre los 20 sistemas en F172–332 | 32,2 mm | 251,8 mm |
| Cota inferior de separación en F228 | 302,3 mm | 302,3 mm |

Las dos primeras filas comparan pares de **objetos** identificados en Blender. Una pieza puede tocar otra por cientos de caras. El [registro de R35](datos/despiece-objetos-r35.json) proviene del GLB con la misma huella publicada en su informe. Se volvieron a enlazar sus triángulos con el objeto de origen y se aplicó el mismo filtro geométrico que en [R36](datos/despiece-objetos.json). En R35 se excluyeron 821 incidencias de triángulos con procedencia ambigua entre carrocería e interior. En R36 todos los cruces detectados en estas pruebas se pudieron atribuir.

## Qué comprobar en la animación

| F157 · Parabrisas adelantado | F165 · Salida del banco trasero | F228 · Separación completa |
| --- | --- | --- |
| ![El marco se aparta del tablero](vistas/despiece-157.png) | ![El banco avanza bajo los asientos delanteros](vistas/despiece-165.png) | ![Los veinte sistemas separados](vistas/despiece-228.png) |

| Fotograma | Movimiento y referencia |
| --- | --- |
| F24–120 | Ambas puertas giran hasta 54° y regresan. El despiece comienza con las puertas cerradas. |
| F149–158 | El parabrisas, el marco, las escobillas y el motor de limpiaparabrisas suben 160 mm y avanzan 510 mm respecto a la carrocería. El tablero ya puede subir sin atravesar el vidrio. |
| F157–161 | El motor sube 190 mm antes de salir hacia delante. Los resaltes roscados del bloque y los espárragos superiores van con el motor. Los soportes inferiores y la fijación a masa del larguero derecho quedan en el chasis. |
| F158–166 | El conjunto delantero se aparta 50 mm del mamparo y se eleva 1,38 m respecto a la carrocería. Las alfombrillas se apartan 100 mm para librar los limitadores de apertura de puertas. |
| F162–172 | El banco trasero avanza 760 mm, sube 450 mm y vuelve hacia atrás por encima de los pasos de rueda. Sube los 930 mm restantes y se reúne con el interior. El marco vuelve a su posición en la carrocería. |
| F228–276 | Los 20 sistemas permanecen separados. El chasis es la referencia fija. |
| F276–360 | La animación recorre las mismas posiciones en orden inverso. |

En las propiedades de objeto del archivo de despiece, el campo heredado `Piezas en R34` contiene el recuento de objetos de R36 por sistema. El [inventario actual](datos/sistemas.json) permite verificarlo por nombre.

Los umbrales de puertas, guarnecidos de aletas traseras y cinturones fijados a los pilares quedan con la carrocería. La luz de lectura acompaña al techo. Hay seis subconjuntos con recorrido propio, tres de ellos para las líneas de freno. La [tabla de movimiento](../../web/src/explosion.js) controla el visor y la [escena generada](../../model/assembly.py). Las distancias de esta secuencia sirven para separar visualmente el modelo.

En las propiedades de la malla principal de cada sistema, el campo heredado `Piezas en R34` cuenta los objetos de la exportación actual, incluidos los de sus subconjuntos.

## Cómo se midió

- **GLB.** El [exportador](../../model/export.py) evalúa F31 en la capa 57. El [empaquetador](../../model/pack.mjs) asigna un identificador a cada triángulo que conserva una procedencia inequívoca. El GLB agrupa 9273 objetos en 20 sistemas y 26 mallas lógicas. Tiene 2 191 408 triángulos. Las superficies comparten vértices y se simplifican por material. El etiquetado descarta las caras que mezclan procedencias. Ningún cruce del ensayo de objetos quedó sin atribuir.
- **F144–172.** El [barrido](../../scripts/assembly-sweep.mjs) hizo 411 315 consultas entre sistemas cada 1/24 de fotograma, refinadas a 1/96 en los subgrupos y entre interior y motor. Registró 36 pares de sistemas con cruces en reposo y ninguno adicional durante la salida. Se omiten las traslaciones relativas repetidas.
- **Objetos.** Otras 3683 consultas cada 1/24 de fotograma cubrieron las 11 combinaciones de mallas de las dos interfaces y los subconjuntos móviles del interior y la carrocería. El [filtro de triángulos](../../scripts/assembly-sweep.cpp) exige al menos 0,25 mm a cada lado de los planos, 15° entre planos y una cuerda de 1 mm. Para asignar cruces a objetos exige además 0,2 mm desde el punto medio hasta cada arista. En F144 detectó 137 pares de objetos.
- **F172–332.** La [prueba de cajas](../../tests/explosion.test.js) evalúa la envolvente completa de cada sistema incluyendo todos sus hijos. Para cada uno de los 190 pares se exige un mismo eje orientado con holgura positiva en ambos extremos de cada intervalo. Las traslaciones son lineales entre fotogramas, de modo que ese eje también separa las mallas en los instantes intermedios.
- **Blender 5.3.0.** El [archivo reabierto](datos/despiece.json) tiene 2 191 312 caras. El importador omite algunas caras de la retícula del GLB. El error máximo de posición frente a las rutas del visor en 360 fotogramas fue 0,000477 mm. El margen mínimo de la [cámara](datos/despiece-camara.csv) a 1600 × 1000 fue 7,2649 %. Se comprobaron los [cruces](datos/despiece-cruces.csv) en 134 poses, incluidas apertura y cierre, salida y retorno. El filtro de Blender incluye el margen a las aristas y registra 35 pares de sistemas en reposo. El error del ciclo completo fue nulo. En el giro de las puertas, la diferencia máxima entre ida y vuelta fue 0,000148 mm.

**Caso del marco.** El filtro detectó por primera vez un cruce entre `R27 / Frame / hollow sill` y `Firewall upper` en F149,042. Al volver al reposo, un segundo filtro detectó 137 cruces de triángulos entre esas dos piezas. El borde inferior del marco arranca a 739 mm de altura y el mamparo alcanza 740 mm. La coincidencia vertical de sus cajas disminuye de 1 a 0 mm al levantar el marco. Se registró como interfaz preexistente en `borderline`. El segundo filtro exige 0,005 mm de transversalidad y margen, unos 0,51° entre planos y 0,015 mm de cuerda. Es una comprobación numérica de la malla, por debajo del paso de cuantización de 0,1 mm.

**Control en F162.** En [R35](../reparacion/despiece.md) había 2069 cruces de caras nuevos entre carrocería e interior y 155 entre motor y chasis. En R36 hay cero en ambas interfaces. Los 256 cruces entre el banco y su apoyo en la carrocería ya estaban en reposo. Dentro del mismo interior cambian 23 pares de caras en la unión entre alfombrillas y asientos.

**Alcance.** Persisten cruces de superficies entre piezas que ya se tocan al principio. El barrido por objeto se limita a las combinaciones indicadas. El resto se verifica por sistema. El giro de las puertas se muestrea en fotogramas enteros. Los filtros pueden omitir cruces pequeños, piezas enteramente contenidas y superficies coplanarias. La animación es ilustrativa y las holguras de taller siguen pendientes de medición en la unidad.

## Repetición

Usar una copia del repositorio. Los comandos de generación reemplazan el GLB y la escena animada. Se necesitan las dependencias del proyecto, un compilador C++17 y el acceso a Blender 5.3 en Windows para los pasos remotos.

```bash
scripts/blender-windows.sh model/export.py model/SJ413Q_1984_R36.blend .work/raw
node model/pack.mjs --trace
node scripts/assembly-sweep.mjs --objects
node scripts/assembly-input.mjs
scripts/blender-windows.sh model/assembly.py .work/sj413q.glb.gz model
python3 scripts/assembly-audit.py
```

La evidencia nueva queda en `.work/despiece-objetos.json` y `.work/auditoria-r36/despiece/`. La orden `node --test tests/explosion.test.js` contrasta la entrega publicada con el registro de este informe.
