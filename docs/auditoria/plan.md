# Plan de mejora y reparación del SJ413Q

[Volver a la auditoría](README.md) · [Mecanismos](mecanismos.md) · [Animaciones](animaciones.md) · [Fidelidad](fidelidad.md) · [Despiece](despiece.md) · [Herrajes](herrajes.md)

**Objetivo de la siguiente versión.** Abrir el carro completo en el visor, aislar un sistema sin perder sus componentes y recorrer un despiece legible y reversible. En Blender, poder reproducir cada prueba mecánica de manera independiente y distinguir las dimensiones verificadas de las hipótesis. Las tareas siguientes están pendientes. Esta auditoría conserva las escenas actuales.

Las prioridades responden al uso previsto. **P0** impide confiar en la cinemática o identificar un conjunto correctamente. **P1** afecta la inspección, las trayectorias y la repetibilidad. **P2** amplía fidelidad y cobertura. Los umbrales propuestos son criterios de prueba del modelo digital. Las tolerancias de fabricación y servicio requieren documentación de la unidad.

## 0 · Establecer una base de comparación

- [ ] Crear una copia de trabajo de R34 y una rama de reparación. Mantener los cuatro archivos de Drive inalterados y comprobar sus [huellas](../../references/SHA256SUMS). Guardar escena, capa, escala, nombre y revisión de cada objeto que se cambie.
- [ ] Crear un inventario de identificadores estables con pieza, conjunto, lado, padre, pivote, material, posición de reposo y destino de exportación. Distinguir recortes, variantes opcionales, útiles de exposición y componentes instalados. Separar el identificador de la pieza de su nombre de presentación.
- [ ] Preparar casos que **fallen en la base** en F31, F75, F91, F781, F34 del banco y F228 del despiece. Usar los [datos registrados](datos/) y conservar un resultado anterior y posterior por cambio.
- [ ] En paralelo, iniciar la [toma de medidas](fidelidad.md#qué-medir-o-fotografiar-primero). La clasificación, el signo del giro y la separación de tomas pueden corregirse ya. Congelar las dimensiones finales de engranajes, rines, tambor, cristales y cerradura solo con evidencia suficiente.

**Salida.** Cada pieza modificada debe poder localizarse en el original y en el derivado. Las pruebas base deben reproducir los hallazgos antes de editar.

## 1 · Reparaciones prioritarias en dos frentes

### A · Aislamiento por sistemas y despiece

| Orden | Trabajo propuesto | Prueba de aceptación |
| --- | --- | --- |
| A1 · P0 | Corregir la precedencia de las reglas en [el exportador](../../model/export.py). Separar `R21 / 01 Moulded hardtop` del portaequipaje y asignar disco, pinza y pastillas de ambos lados 02.2 a frenos. Verificar los anclajes uno por uno. | Al ocultar la parrilla se conserva la cubierta de fibra. Al aislar frenos se ven las dos pinzas, ambos discos, cuatro pastillas, tambores y líneas. Cada elemento instalado tiene un destino único y verificable. |
| A2 · P0 | Dividir los conjuntos que exigen desplazamientos incompatibles. Dar a tuberías, fijaciones, tablero, asientos y escape trayectorias propias donde corresponda. Ensayar primero los cuatro pares de [F228](despiece.md#qué-sigue-cruzado-al-terminar-la-separación). | En máxima separación, cero cruces entre conjuntos que deban estar separados y ningún punto interior compartido. F172, F186, F228 y F318 deben perder sus interferencias. Revisar las nuevas mallas completas aunque cambien los índices de cara. |
| A3 · P1 | Sustituir las traslaciones simultáneas por etapas con dependencias. Abrir huecos antes de extraer componentes, seguir ejes locales y apartar las piezas después de liberarlas. Compartir pivotes, tiempos y recorridos entre Blender y Three.js. | Barrer ida y vuelta, incluidos apertura, cierre e instantes intermedios adaptativos. Registrar por separado contactos diseñados que persistan en reposo. Ninguna colisión nueva sin resolver. Al volver, error de posición máximo de 0,01 mm en la misma representación y margen de cámara mínimo del 5 % en la vista de referencia. |
| A4 · P1 | Rehacer las rutas del [banco de herrajes](herrajes.md). Empezar por rotor, cilindro, retenedor y pasadores. Distinguir la extracción visual de los pasos de desmontaje respaldados por documentación. | Eliminar las siete penetraciones probadas, clasificar los otros 60 pares intermitentes y justificar los contactos permanentes por pieza. Revisar F1–150, entre fotogramas y en el GLB. Mantener el botón como control negativo y la paridad web por debajo de 0,01 mm en los orígenes. |

**Dependencia.** Validar A1 antes de ajustar vectores de separación. Regenerar el GLB y la escena animada desde la fuente corregida después de cada cambio de clasificación. No soldar las 20 mallas simplificadas para reconstruir las piezas de detalle.

### B · Movimiento mecánico en R34

| Orden | Trabajo propuesto | Prueba de aceptación |
| --- | --- | --- |
| B1 · P0 · Giro | Usar una convención común de ejes, signos y lados. Derivar velocidades individuales del radio instantáneo y el sentido de marcha. Ajustar geometría de dirección solo después de comprobar el varillaje y la convergencia. | En curva estabilizada sin deslizamiento y a igual radio de rueda, la interior recorre menos arco. Repetir en ambos sentidos y en reversa. En recta, igualdad izquierda/derecha. En la prueba ideal, error de relación inferior al 1 % frente al radio elegido y cierre de la velocidad media con el portadiferencial. |
| B2 · P0 · Diferencial | Aislar los dos sólidos traseros, revisar ejes y fase. Comprobar diámetros primitivos y perfil. Si la fase sola no evita la interferencia, reconstruir el dentado conjugado con datos de la variante. Conservar las referencias antes de retallar la malla. | Repetir F31 y F781 y barrer todas las combinaciones de dientes. Para 43/11, si se confirma, son 11 vueltas de la corona por 43 del piñón. Cero interior compartido, relación correcta y contacto útil verificado en ambos sentidos. Una simple separación que impida transmitir movimiento falla la prueba. |
| B3 · P0 · Embrague | Vincular collarín, mecanismo de liberación y desplazamiento del plato a un solo mando. Separar los estados acoplado, transición y libre. Sincronizar el primario con esos estados. | En F31, contacto controlado sin material común. En F70–75 debe existir liberación geométrica al girar a velocidades distintas. Medir los dos lados del disco en todo el ciclo. No admitir el solape persistente de 0,500 mm. |
| B4 · P1 · Frenos | Completar la cadena de la palanca al expansor, pivotes, zapatas y retorno. Separar el accionamiento de servicio del de estacionamiento. Confirmar la variante 200/220 antes de fijar cotas. | En F75–100 registrar en ambos lados el cierre del espacio hasta el contacto y el retorno sin atravesar el tambor. Añadir una prueba independiente de pastillas y discos. Etiquetar la prueba como cinemática hasta resolver fuerzas. |
| B5 · P1 · Línea de tiempo | Separar banco de marchas, arranque, matriz de dirección, 2H, 4H y 4L mediante acciones o escenas y rangos explícitos. Centralizar mandos y generar indicadores desde el estado activo. | En cada toma, comprobar continuidad de posición y velocidad también a medio fotograma. Eliminar el retroceso de 48° del arranque y evitar que las 20 reinicializaciones de dirección se reproduzcan como maniobras. Mostrar como inactivos los indicadores que no apliquen. |

**Dependencia.** B1 y B2 se pueden investigar en paralelo. Integrarlos antes de validar el tren completo. Comprobar B3 con cada marcha y con el arranque. Repetir las pruebas del motor y de la suspensión tras reorganizar las tomas.

## 2 · Completar la representación y controlar la exportación

- [ ] **P1 · Mallas.** Revisar las 138 aristas y cuatro caras señaladas en [G1](mecanismos.md#g1--calidad-de-las-mallas-originales). Reparar por bloque y lado, con control de contorno y normales antes y después de modificadores. Para los sólidos de contacto, exigir aristas con dos caras de orientación compatible, volumen coherente y ausencia de autointersecciones. Documentar superficies abiertas intencionales.
- [ ] **P1 · Inspección interna.** Exportar por demanda los internos de motor, caja, transferencia y diferenciales. Conservar las piezas pequeñas como nodos identificables en la vista de detalle. Mostrar los cortes como vistas alternativas. Proteger pivotes, labios, caras de fricción y dientes frente a la reducción de malla. Comparar la desviación de superficie por pieza frente a R34, además del número de triángulos. La resolución de exportación debe permitir distinguir el menor hueco que la vista promete mostrar.
- [ ] **P1 · Puertas instaladas.** Documentar varillas, pestillo, seguro, llave y recorrido real del vidrio. Sustituir el cilindro recortado y completar el enlace manija–cerradura. Validar bloqueada, desbloqueada y apertura interior y exterior con el vidrio abajo, a media altura y arriba. Incluir espejos, bisagras y burletes en el barrido.
- [ ] **P2 · Ajuste al ejemplar.** Registrar cotas con fuente, fecha e incertidumbre. Recalibrar P07 y añadir vistas independientes. Comprobar centros de ejes, neumáticos, techo, fijadores del vidrio y repuesto. Exigir concordancia dentro de la incertidumbre registrada y mejora en vistas reservadas para validación. Mantener como hipótesis cualquier relación o acabado tomado de SJ410, Samurai o Jimny que siga sin verificar.
- [ ] **P2 · Cabina y electricidad.** Confirmar mandos de los vidrios, estado del tablero, cinturones y anclajes traseros. Completar rutas de cables hasta terminales identificados. Verificar cada ruta con un inventario de extremos y representar explícitamente los tramos desconocidos.
- [ ] **P2 · Suspensión y dinámica.** Primero medir anclajes, longitudes, topes y movimiento útil de amortiguadores y cardanes. Comprobar extensión, compresión y cruce de ejes con ruedas giradas. Si se necesita simulación de conducción, añadir masas, inercias, curvas de ballestas y amortiguadores, contacto neumático–suelo y cargas. Exigir ensayos comparables antes de atribuir comportamiento dinámico al modelo.

## 3 · Criterio de entrega

1. Conservar los originales intactos, los identificadores y el informe de cambios. Repetir el [procedimiento de prueba](../../audit/README.md) con las versiones identificadas.
2. Revisar en Blender y web el vehículo completo, ambas puertas, capó, cada sistema aislado, retorno a reposo y recorrido completo del despiece. Comprobar también la vista móvil, el archivo sin conexión y las pruebas existentes del repositorio.
3. Publicar internamente una tabla de casos resueltos, pendientes y excepciones justificadas, con puntos o capturas anteriores y posteriores. Los P0 deben estar cerrados para considerar fiable la inspección mecánica. Mientras falte validar las trayectorias y la variante real, mantener el despiece identificado como ilustrativo.
