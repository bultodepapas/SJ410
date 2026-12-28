# Movimiento y continuidad en Blender

[Dictamen](README.md) · [Interferencias](mecanismos.md) · [Plan](plan.md)

El [R34 completo](../../references/R34/SJ413Q_R34.blend) reúne demostraciones de mecanismos, ensayos de banco y una matriz de posiciones. La guía interna R15 identifica las tres últimas secuencias como tomas independientes en cuarta, con reinicio de fase. Reproducir F1–1083 como una única conducción mezcla esas pruebas y produce saltos.

## C1 · Velocidades izquierda y derecha invertidas en la curva 2H

Comparar F775–785. El volante está estabilizado y los centros de los ejes permanecen a altura constante. En estas coordenadas el frente mira hacia −X, el lado izquierdo está en −Y y Z apunta hacia arriba. Las dos ruedas delanteras orientan su avance hacia −Y. Por tanto, la izquierda es la interior. Se calcularon los giros a partir del cambio de las matrices mundiales de `R19 / … / Tyre carcass` en **diez intervalos consecutivos**, usando magnitudes para evitar confusiones entre ejes locales opuestos.

| Rueda | Y del centro en F781 | Dirección horizontal de la rueda | Giro medio por fotograma |
| --- | ---: | ---: | ---: |
| Delantera izquierda · interior | −600,15 mm | 15,297° | **1,2135°** |
| Delantera derecha · exterior | +600,44 mm | 14,990° | 1,0439° |
| Trasera izquierda · interior | −610,00 mm | ≈ 0° | **1,1779°** |
| Trasera derecha · exterior | +610,00 mm | ≈ 0° | 1,0007° |

Las cuatro carcasas tienen el mismo radio geométrico de unos 344,19 mm, sin tacos. Sus centros y ejes se comprobaron además directamente sobre los vértices en F31, F775, F781 y F785. La diferencia de centro entre ambos métodos fue inferior a 0,00005 mm. El radio bajo carga del vehículo real queda sin medir.

**Prueba geométrica.** En rodadura plana sin deslizamiento y a igual radio efectivo, el giro de cada rueda debe ser proporcional al arco recorrido. Intersectar la prolongación del eje horizontal de cada rueda delantera con la recta del eje trasero da dos estimaciones del centro de giro. Se usó `Yc = Yrueda + (Xtrasero − Xrueda) × ny / nx`, donde `n` es el eje normal de la rueda. Los resultados son −7,893 y −7,110 m. Ambos sitúan el centro a la izquierda. Con vía trasera de 1,220 m, el cociente de distancias izquierda/derecha da **0,857 o 0,842**, según la rueda de referencia. La animación da **1,177**. El signo de la diferencia está invertido aun cambiando de referencia.

La separación de 0,783 m entre los dos centros también merece revisar la geometría de dirección. Se trata de una desviación respecto de Ackermann ideal. Por sí sola no identifica qué pieza del varillaje hay que cambiar ni obliga a imponer Ackermann perfecto al carro. El programa tampoco declara una maniobra de derrape. El criterio usado es la [geometría de giro de Senatore, figura 5.2 y ecuación 5.4](https://ross.aoe.vt.edu/papers/senatore-2010-thesis.pdf#page=80). La [descripción de Eaton](https://www.eaton.com/us/en-us/support/eaton-answers/limited-slip-differentials-and-electric-vehicles.html) explica la libertad de velocidades que permite un diferencial abierto. La conclusión se limita a la rodadura ideal de esta toma.

## C2 · Saltos de fase y falsos movimientos entre tomas

| Transición | Medida en el archivo | Interpretación |
| --- | --- | --- |
| F520 → F521 | El cigüeñal retrocede 48,001° y el pistón 1 baja 28,778 mm en un fotograma. | El reinicio coincide con el final de la retracción del piñón. Preservar el último estado de arranque antes del corte. |
| F529 → F530 y cada nueve fotogramas hasta F700 → F701 | El pivote izquierdo cambia −55,783° en la primera transición. Hay 20 cambios de más de 40°. | Retorno entre filas de una matriz de 21 poses de suspensión por nueve ajustes de dirección. Presentar como selector de ensayos. |
| F720 → F721 | El canal Euler del cigüeñal cambia −2.844°. La diferencia angular corta entre las orientaciones es 36°. Las traseras saltan 139,38°. | Cambio de referencia entre la matriz y 2H. No atribuir 2.844° a la diferencia visible entre poses. |
| F841 → F842 | Las traseras cambian 137,47° y 123,96°. El canal de cigüeñal pasa de 720° a 0°. | Reinicio de 2H a 4H. |
| F962 → F963 | Ambas traseras cambian 130,71°. El cigüeñal vuelve de 720° a 0°. | Reinicio de 4H a 4L. |

**Qué ocurre entre fotogramas.** Blender interpola el canal Euler linealmente. En F841,25 el cigüeñal pasa por 540° con el pistón 1 en Z = 412,324 mm. En F811, a los mismos 540° durante el ensayo, el pistón está en 350,724 mm. La diferencia de **61,600 mm** reaparece en F962,25. Aunque los extremos de estas dos transiciones muestran la misma orientación del cigüeñal, los canales dejan de ser compatibles al interpolar. Afecta al remuestreo, la cámara lenta y los renders con desenfoque de movimiento que crucen esos límites. Ver las [evaluaciones cada cuarto de fotograma](datos/r34-transiciones.json) en radianes y metros.

**Indicadores.** Los seis canales de `R15 / Test inputs and indication` tienen 363 claves cada uno. `Crank degrees` sigue al cigüeñal en F721–1083 con error inferior a 0,00004°. En F1–505 marca cero mientras el motor gira. `Clutch engaged` vale 1 en toda la escena, incluso cuando el primario está parado y el cigüeñal sigue girando. Usarlos como telemetría global induciría a error.

## Qué movimientos son coherentes

| Prueba | Resultado y alcance |
| --- | --- |
| Cigüeñal, árbol y pistones | El ángulo del árbol de levas equivale a la mitad del cigüeñal en las 1.083 muestras enteras. Los cuatro pistones recorren 76,991 mm entre extremos muestreados. Las distancias entre orígenes de biela y pistón se mantienen en 109 mm con desviación inferior a 0,00005 mm. F31–151 y F721–841 repiten las cuatro trayectorias de pistón. Quedan pendientes el contacto leva–balancín y las fases reales. |
| Marchas | Cocientes de giro primario/salida por diferencias de ±2 fotogramas en F40, F124, F208, F292, F376 y F460. Primera 3,6522, segunda 1,9478, tercera 1,4236, cuarta 1,0000, quinta 0,7955 y reversa −3,4662. La quinta larga es una hipótesis de R09/R15. |
| Transferencia | Entrada respecto de salida trasera de 1,4091 en F781 y F902, y 2,2688 en F1023. Las tres tomas son de cuarta. R12 y R15 sustituyen las descripciones anteriores de transferencia en neutro. |
| Arranque | El piñón avanza 13,5 mm y gira 576° mientras el cigüeñal avanza 48° en F509–517. La marcha atrás del cigüeñal al final del ensayo se documenta en C2. |
| Suspensión | Los centros suben hasta 32 mm delante y 34 mm detrás. El balanceo alcanza ±3,8° delante y ±4,9° detrás. El chasis es la referencia fija. F169 muestra compresión simétrica, F217 y F241 las dos articulaciones. |
| Aperturas | Puertas a ±54°, capó 58°, portón 104° y cristal posterior −86°. El desplazamiento vertical de los dos elevavidrios es 320 mm. Consultar F31, F75, F119 y F145. |
| Limpiaparabrisas | F333–405 recorre ida y vuelta de 70° en ambos lados, con máximo en F369. Pendiente validar el apoyo continuo del filo. |

## Qué se midió y qué sigue sin simularse

La [escena](datos/r34-escena.json) tiene 63 capas de vista, 322 cámaras, 49 bloques de claves de forma y 75 imágenes empaquetadas. En la comprobación de F31 no se marcaron controladores inválidos entre los 135 encontrados en objetos, claves de forma, materiales, curvas y mallas. Hay siete restricciones de objeto, ningún cuerpo rígido, ninguna restricción física de cuerpo rígido y ningún mundo de cuerpos rígidos. La ausencia de ese motor de física es coherente con el enfoque de las guías R06, R07, R08 y R15. No se resuelven las cargas del terreno, adherencia, topes físicos, fuerza de resortes y amortiguadores, combustión, presión hidráulica, compresión de sellos ni corrientes eléctricas.

El [muestreo mundial](datos/motion.npz) cubre 212 objetos en 1.083 fotogramas a 24 fps. Se desactivaron únicamente biseles y normales ponderadas en esa pasada. La prueba de superficies se ejecutó aparte con los modificadores pertinentes activos. Se contrastaron [564 curvas locales](datos/curves.npz) en una selección de [180 objetos de control y selectores](datos/r34-controles.json) con las matrices mundiales y los cortes de neumáticos. Las curvas aisladas describen el programa de animación. Las matrices incluyen el efecto de la jerarquía en la capa activa. Los [resultados numéricos](datos/r34-cinematica.json) se regeneran con [kinematics.py](../../audit/kinematics.py).
