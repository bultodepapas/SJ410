# Auditoría del Suzuki SJ413Q de 1984

**Dictamen.** El modelo sirve para reconocer el carro, explorar el exterior y estudiar mecanismos por separado. **Todavía no es fiable para validar cómo encajan las piezas, simular la conducción o deducir un orden real de desmontaje.** Los fallos principales son reproducibles dentro de Blender. No implican averías en el carro del propietario.

[Plan de mejora y reparación por prioridades](plan.md) · [Cómo repetir las pruebas](../../audit/README.md) · [Mediciones](datos/)

Se examinó la revisión local `af94743` en Blender 5.3.0. La base incluye el [R34 completo](../../references/R34/SJ413Q_R34.blend), el [banco de herrajes](../../references/R34/SJ413Q_R34_Parts.blend), el [despiece animado](../../model/SJ413Q_1984_Despiece.blend) y los derivados de Three.js. F indica el fotograma de **cada archivo**. Esta revisión conserva los modelos y documenta las reparaciones pendientes.

## Qué corregir primero

| Prioridad | Archivo y posición | Problema comprobado | Consecuencia |
| --- | --- | --- | --- |
| P0 | R34 · F31 y F781 | [Corona y piñón traseros](mecanismos.md#m1--corona-y-piñón-traseros) comparten material en dos poses. | La transmisión rígida se atraviesa aunque visualmente gire. |
| P0 | R34 · F31 frente a F75 | [Plato y disco](mecanismos.md#m2--embrague-que-no-libera-geométricamente) siguen solapados 0,50 mm en proyección axial pese al avance de 3,2 mm del collarín. Hay puntos interiores comunes. | El primario se desacopla en la animación sin liberar el disco geométricamente. |
| P0 | R34 · F775–785 | En la [curva 2H](animaciones.md#c1--velocidades-izquierda-y-derecha-invertidas-en-la-curva-2h), la trasera interior gira un 17,7 % más rápido que la exterior. | El reparto contradice la rodadura sin deslizamiento. También ocurre delante. |
| P0 | Despiece y visor · sistemas aislados | [La cubierta se asigna a la parrilla y los frenos delanteros a los ejes](fidelidad.md#qué-contiene-cada-entrega). | El aislamiento oculta piezas esenciales o arrastra piezas de otro sistema. |
| P0 | Despiece · F228 | [Cuatro pares de sistemas](despiece.md#qué-sigue-cruzado-al-terminar-la-separación) siguen cruzados al 100 %. | Hay volumen común en carrocería–interior y chasis–combustible/escape. En los dos pares de frenos se demostraron cruces de superficies. |
| P1 | R34 · F75–100 | [La palanca y los actuadores](mecanismos.md#m3--freno-de-estacionamiento-sin-expansión-de-zapatas) llegan a 10° mientras los forros quedan a unos 0,45 mm del tambor en las muestras. | La acción del freno de estacionamiento queda incompleta. |
| P1 | R34 · transiciones | [Cambios de fase y de pose](animaciones.md#c2--saltos-de-fase-y-falsos-movimientos-entre-tomas) al pasar entre ensayos independientes. | Al interpolar F841–842 y F962–963, el pistón 1 difiere en 61,6 mm de la posición registrada con igual ángulo de cigüeñal. |
| P1 | Herrajes · F17–53 y retorno | [Siete penetraciones transitorias confirmadas](herrajes.md#penetraciones-confirmadas), entre ellas rotor y cilindro en F34. | Las trayectorias de presentación cruzan material. Three.js reproduce los siete casos. |

![Secciones a escala de las mallas de la corona, piñón, plato y disco. La región naranja es común a ambas piezas.](cortes.svg)

**Cómo interpretar el gráfico.** El punto negro está dentro de las dos piezas. El margen mide desde ese punto hasta la superficie más próxima en 3D. La extensión naranja muestra únicamente el corte elegido. Las dos vistas tienen escalas diferentes. Los [puntos mundiales y métodos](mecanismos.md#puntos-comprobables-en-blender) permiten comprobar los cortes.

## Qué falta y dónde

- **En el vehículo original** faltan las varillas completas de las puertas, el mecanismo interno de la llave y tramos del cableado. El cilindro fue acortado. La suspensión sigue poses programadas. Las cargas, la adherencia y las fuerzas de frenado no se calculan. Revisar [mecanismos](mecanismos.md) y [animaciones](animaciones.md).
- **En la exportación** quedaron fuera 1.232 objetos geométricos de las colecciones internas de motor y transmisión. Están en el original. Los 9.231 objetos visibles se agrupan en 20 mallas en el despiece. La reducción y las costuras limitan la inspección dimensional. Consultar [inventario](fidelidad.md#qué-contiene-cada-entrega) y [topología del despiece](despiece.md#topología-y-precisión).
- **En la identificación de esta unidad** faltan cotas verificadas, variante de caja y tambores, rines y neumáticos, fijadores del vidrio, mandos y equipamiento trasero. La quinta larga es provisional. El ajuste fotográfico P07 conserva un error cuadrático medio de 22,85 px sobre 28 marcas. Esa cifra pertenece al ajuste previo R23 y no equivale a una desviación física en milímetros. Ver [fidelidad y medidas necesarias](fidelidad.md).

## Qué conservar

- **Motor y caja.** La relación cigüeñal–árbol de levas y la distancia entre orígenes de biela y pistón se conservan en los 1.083 fotogramas enteros. Las cinco marchas y la reversa se distinguen en los canales de giro.
- **Exterior.** El [barrido dirigido](mecanismos.md#qué-pasó-las-pruebas-dirigidas) no detectó cruces transversales en 91.606 comparaciones de par y fotograma. La cobertura es parcial y no certifica todas las holguras.
- **Presentación.** La cámara del despiece mantiene el conjunto encuadrado en los 360 fotogramas. El ciclo regresa a la posición inicial. En los herrajes se revisaron 150 fotogramas de Blender y 9.042 posiciones de origen comunes a Blender y la web, con desviación inferior a 0,0004 mm. El retorno correcto reproduce también las interferencias.

## Orden de trabajo recomendado

Primero conservar una referencia reproducible y corregir la pertenencia de las piezas. En paralelo, reparar el reparto de giro y aislar diferencial y embrague. Después recalcular las rutas del despiece, completar los mandos y separar las tomas. Dejar las dimensiones dependientes de la variante sujetas a medición. El [plan detallado](plan.md) define entregables, dependencias y pruebas de aceptación por intervención.
