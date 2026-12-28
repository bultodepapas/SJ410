# Despiece del SJ413Q · R35

[Escena editable](../../model/SJ413Q_1984_Despiece.blend) · [Modelo del visor](../../web/public/model/sj413q.glb) · [Auditoría anterior](../auditoria/despiece.md) · [Plan A2 y A3](../auditoria/plan.md)

**En F228 los 20 sistemas quedan separados.** La distancia mínima garantizada entre las cajas envolventes es de 302,3 mm. Los 190 pares mantienen una separación de al menos 32,2 mm durante todo el tramo F172–332, incluidos los tiempos entre fotogramas. En ese tramo ningún punto puede pertenecer a dos sistemas distintos. La extracción inicial aún es ilustrativa.

| Prueba | Versión anterior | R35 |
| --- | --- | --- |
| F172 · carrocería y motor | Interior compartido | Cajas separadas |
| F186 y F318 · carrocería e interior | Interior compartido | Cajas separadas |
| F228 · carrocería e interior | 4432 cruces de caras | 0 |
| F228 · chasis y combustible | 1347 cruces de caras | 0 |
| F228 · frenos y transmisión | 45 cruces de caras | 0 |
| F228 · frenos y chasis | 27 cruces de caras | 0 |

Los tres ramales de frenos vuelven a unirse a su propio soporte al final de la separación. En F228 el auditor registra 276 cruces internos de caras entre esas cuatro mallas, todos presentes también en F1. Se cuentan por separado porque pertenecen al mismo sistema.

## Cómo se mueve

La escena de Blender dura 15 segundos a 24 fps. Las puertas abren hasta ±54° entre F24 y F60 y cierran de F84 a F120. El despiece avanza de F144 a F228 y vuelve por la misma trayectoria de F276 a F360.

1. El chasis queda fijo. Las ruedas salen lateralmente por sus ejes, las puertas se apartan y el techo y el portaequipaje suben por separado.
2. La carrocería y la cabina suben juntas y se apartan momentáneamente 25 mm para despejar el motor. El tablero y los asientos salen hacia arriba antes de desplazarse a un lado.
3. Los ejes bajan y dejan espacio a la transmisión, el escape y los frenos. Las conducciones delanteras, las fundas de estacionamiento y las tuberías traseras tienen recorridos relativos propios. Al aislar frenos se conservan los tres ramales.
4. Cada sistema se coloca para la vista de conjunto y la cámara ortográfica sigue la extensión de la geometría. Puede haber oclusiones según el punto de vista.

El [módulo de trayectorias](../../web/src/explosion.js) genera 85 posiciones por objeto en metros. El visor interpola linealmente entre dos muestras. El [preparador](../../scripts/assembly-input.mjs) entrega las mismas muestras a [Blender](../../model/assembly.py), que cambia los ejes de glTF a `(X, −Z, Y)` y conserva los pivotes. El avance del visor de 0 a 1 corresponde a F144–228. Los tres ramales se suman al desplazamiento del conjunto de frenos.

## Qué se comprobó

- Blender 5.3.0 reabrió el archivo de 23 mallas, 1 425 743 triángulos y 223 materiales. En los 360 fotogramas el máximo error de traslación frente a las muestras fue 0,000477 mm. El margen de cámara mínimo fue 7,2649 % a 1600 × 1000. La vuelta del despiece y el ciclo completo cerraron con error nulo. La diferencia máxima entre ida y vuelta de las puertas fue 0,000148 mm.
- La [prueba de cajas](../../tests/explosion.test.js) mide los vértices de cada hijo del GLB, incluidos los tres ramales móviles. Para cada intervalo busca un mismo eje de separación con la misma orientación en ambos extremos. Como las traslaciones son lineales, el menor de esos dos huecos es una cota inferior para todo el intervalo. Los sistemas con cajas disjuntas en reposo también pasan esta prueba durante la salida inicial.
- La [prueba de Blender](../../scripts/assembly-audit.py) usa el filtro de la auditoría histórica y compara las 23 mallas en 134 poses. Revisa F1, los dos giros de puertas y los dos extremos del recorrido de extracción y retorno, además de posiciones de control. Al agrupar por sistema detecta 37 pares con cruces en F1. No aparece otro par de sistemas en las muestras.
- El [barrido del GLB](../../scripts/assembly-sweep.mjs) recorre F144–172 cada 1/24 de fotograma y refina a 1/96 para los tres ramales y el par interior–motor. Reutiliza las poses relativas repetidas. En 253 471 consultas a las mallas no encontró pares de sistemas adicionales. El [filtro](../../scripts/assembly-sweep.cpp) exige 0,25 mm a cada lado de los planos, 15° y un segmento común de 1 mm. Al omitir el margen de 0,2 mm a las aristas de la prueba de Blender, también detecta en reposo frenos con rueda delantera derecha, para un total de 38 pares.

**Límite de A3.** En las primeras etapas sí cambian las caras que se atraviesan dentro de pares ya cruzados en reposo. Por ejemplo, en F162 hay 2069 pares de caras nuevos entre carrocería e interior y 155 entre motor y chasis. Al abrir las puertas también varían los cruces de ambas con la carrocería. El barrido de traslaciones no evalúa el giro de las puertas entre cuadros, las autocolisiones ni la flexión de conductos. Los filtros pueden omitir cruces pequeños o coplanarios. Aún falta resolver esas interfaces pieza por pieza antes de validar un procedimiento físico de taller.

## Reproducción

Con las dependencias del proyecto instaladas, ejecutar desde la raíz. La segunda prueba necesita un compilador C++17. Los dos últimos comandos usan el alias SSH de Windows y Blender 5.3. El primero de ellos reemplaza solo el derivado de despiece en `model/`. El auditor trabaja sobre una copia temporal del programa histórico y guarda los informes en `.work/auditoria-r35/despiece/`.

```bash
node --test tests/explosion.test.js
node scripts/assembly-sweep.mjs
node scripts/assembly-input.mjs
scripts/blender-windows.sh model/assembly.py .work/sj413q.glb.gz model
python3 scripts/assembly-audit.py
```

| Archivo verificado | SHA-256 |
| --- | --- |
| `sj413q.glb` | `e7e6271a0cd4504343aad1c82ad34f9a2268d8d11d68bc542f4e1342b3bb8597` |
| `SJ413Q_1984_Despiece.blend` | `6220a50ac109d0826a522c400b6a69007270d71051a1c3f3abc328260738727f` |
