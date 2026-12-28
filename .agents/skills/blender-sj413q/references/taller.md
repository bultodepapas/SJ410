# Taller del SJ413Q

## Reconstruir una pieza desde referencias

Si está disponible el archivo local, abre `privado/index.html` y filtra «Mi carro». En `privado/unidad/indice.json` busca el nombre original y las dimensiones de cada toma. La carpeta también incluye referencias externas. Para el frente usa `R34-00.png`, para el perfil 71/P11 y para el techo 74. Las versiones 72 y 73/P07 provienen de una misma toma. Una foto del tablero desmontado documenta componentes visibles, pero un cable colgando durante la reparación no confirma su sujeción final.

1. Ubica lado, versión, anclaje y pieza vecina. En `references/R34/SJ413Q_R34_Inspection.html`, P11 ayuda con el perfil y la manija exterior. El recorte 03 solo cubre parte del interior. Consulta `docs/referencias.md` antes de trasladar piezas de un SJ410, JA51, Samurai u otro año. Por ejemplo, los códigos de las manijas interiores y del cilindro izquierdo varían entre catálogos.
2. Elige una cota con procedencia. Si solo la conoces por la malla, registra «medida del modelo» y la pose. Una medida de catálogo requiere confirmar versión. Si falta la profundidad, hazla ajustable y señala qué vista o medida la resolvería.
3. Alinea las vistas por centros de rueda, marco de puerta y fijaciones reconocibles. En una foto en perspectiva ajusta primero posición y orientación de la cámara, luego focal y encuadre. Compara la proyección en píxeles. Conserva resolución y encuadre originales o transforma las coordenadas de los puntos. Reserva otros hitos o una segunda foto para verificar. En `model/optics/projection.py` diez puntos ajustan la cámara y dos exploradoras quedan fuera del ajuste. Los errores de 5,94 y 7,46 px de R44 miden el encaje en esa toma. La profundidad sigue abierta. Una vista generada sirve para explorar el aspecto y carece de valor métrico.
4. Revisa de lejos silueta, batalla, voladizos, postura de ruedas y techo. Luego revisa de cerca las juntas, el apoyo y la profundidad. Si falta una pieza en la web, comprueba si existe oculta en Blender antes de reconstruirla. En R34 hay internos del tren motriz en las colecciones 16 y 17.

## Circuitos, montaje y luz

| Pregunta | Cómo comprobarla |
|---|---|
| ¿Hay un conductor instalado en el modelo? | Sigue ambos extremos en la escena principal. Identifica terminal, retorno, pasamuros, fijaciones y holgura con piezas móviles. Registra las contrafichas desconocidas. Dos hilos que se cruzan o comparten funda pueden estar aislados. |
| ¿El circuito se cierra? | Contrasta variante, año y distribución de fusibles en `docs/electricidad/README.md` y, si está disponible, `privado/fuentes/electricoSJ.pdf` (páginas 62–74). Sigue alimentación, protección cuando corresponda, mando, carga y masa en `model/electrical/network.py`, `web/src/red.json` y `web/src/continuity.js`. Distingue la línea de potencia B+ de la orden ST. Las curvas `Red /` representan también contactos internos y retornos por chasis. No sirven para medir cable de corte. |
| ¿Cómo probarlo? | En Electricidad compara el testigo L con llave ON y motor parado, en marcha y sin correa. Debe encenderse, apagarse y volver a encenderse. En Luces prueba por separado reposo, aros, bajas, altas y retorno. El mando visual es independiente de la prueba de continuidad. |

Para un accesorio distingue lo visible de la identificación comercial. En R44 se aprecian aros y dos exploradoras en la defensa. Las tres filas de LED, el reparto del haz y la ficha H4 son reconstrucciones. Conserva el enlace a la fuente, la variante, la decisión y la foto o medida que permitiría confirmarla.

## Construcción en Blender

| Pieza | Técnica | Qué comprobar |
|---|---|---|
| Panel, guardabarros, capó | Perfil y espesor en los retornos visibles. Espejo en la zona simétrica, cortes editables y bisel selectivo. | Línea del reflejo, luz entre paneles y huecos de rueda. Respetar asimetrías observadas. |
| Rin, pasador, eje, tambor | Revolución de una sección por su eje. Patrón radial para taladros y radios. | Concentricidad, orientación y facetas a la distancia de uso. Separar giro de rueda y dirección. |
| Manija y cerradura | Separar alojamiento, apoyo, pivote y elemento móvil. Conservar el hueco funcional y el acceso al vidrio. | Probar con el panel vecino. R34 omite varillas y parte del interior del cilindro. |
| Varilla, manguera, cable y burlete | Curva entre anclajes con perfil de sección y radio ajustables. | Revisar ambos extremos y recorrido completo. Usar guías tentativas donde falten puntos de unión. |
| Tornillería o dibujo repetido | Instancias o matrices en la fuente, parámetros de paso y cantidad. | Probar extremos. Si se usa Geometry Nodes, comprobar una copia con `Realize Instances`. El exportador recorre objetos y puede omitir instancias del grafo. |

- Conserva ancestros, orígenes, ejes y primera colección. Inspecciona escalas negativas y datos compartidos antes de editar una pieza aislada. Duplica los datos si su gemela debe quedar intacta. Aplicar transformaciones en bloque puede alterar una jerarquía animada.
- Para chapa, prueba booleanos con cortadores separados, fuera de la exportación. Evita tangencias. Acota el bisel con la arista más corta y la separación vecina, considerando la escala local. Si una cara plana se ondula, revisa su diagonal triangulada y las normales bajo un reflejo rasante.
- Al simplificar caras planas, conserva discontinuidades de normales, límites de material y costuras. Comprueba el resultado con modificadores. Las caras abiertas de una chapa y los vértices separados por sombreado requieren diagnóstico antes de soldar o rellenar.
- Con `bpy`, usa `scene.frame_set(f)` antes de leer o asignar una pose. Inspecciona el objeto evaluado y su `matrix_world`. Libera una malla temporal de `to_mesh()` con `to_mesh_clear()`. Para operadores, comprueba modo, objeto activo, selección y resultado `FINISHED`. Vuelve a buscar los objetos al reabrir el archivo. Al tocar curvas animadas, identifica primero la acción, el slot del objeto y sus restricciones.

## Movimiento y contacto

La escena usa metros. En Blender el morro mira a −X, la izquierda está en −Y y arriba es +Z. En glTF usa `(x, z, -y)` al salir de Blender y `(x, -z, y)` al volver. Convierte a milímetros una sola vez, después de llevar ambos puntos al mismo sistema mundial.

| Escena | Poses para comparar |
|---|---|
| R34 completo | Vehículo en F31. La manija sube de F93 a F99 y regresa en F110. Puertas abiertas en F119. |
| Banco de herrajes | Cámara 09, armado F1, separado F66, regreso F137. El GLB conserva F1–66. El visor recorre F14–66 y vuelve por el mismo clip. |
| Despiece derivado | 24 fps, F1–360. Puertas F24–60 y F84–120. Separación F144–228, retorno F276–360. Inspecciona también F25, F42, F186 y F318. |

Para una bisagra, transforma un testigo del eje y otro del borde libre. El primero permanece fijo y el segundo describe un arco hacia fuera. En el visor, para una raíz inicialmente en el origen, la traslación es `p − R·p`. Revisa las dos puertas por separado.

- `Door swing -1` corresponde a `left`. En el GLB de referencia el pivote es ≈ (0,484, 0, 0,713) m y el giro en Y es −54°. `Door swing 1` corresponde a `right`, con Z opuesta y +54°. El exportador toma la diferencia de giro Z entre F31 y F119 y guarda radianes.
- El capó usa `R13 / Bonnet hinges`. `animateHood` en `web/src/main.js` gira −58° en Z alrededor de (0,378, 0,775, 0) m. `animateDoors` considera puerta cualquier raíz con `pivot`. Cambiar ese contrato exige revisar los dos consumidores, web y `assembly.py`.
- Para el banco, `t = (F − 14) / 52` en el tramo del visor. Prueba el grupo `05` en F1, F34 (≈ 38,5 %) y F66. Compara los orígenes de `Core • rotor` y `Housing • cast barrel` con `medir.mjs`. Una trayectoria relativa revela movimiento. Para afirmar que hay un cruce, examina las superficies.

Para investigar interferencias, compara primero la pose inicial con cada paso y registra los pares de piezas. Usa cajas o envolventes simples para descartar candidatos. Confirma los demás con triángulos evaluados en el mismo espacio. Distingue contacto, cruce de superficies y volumen común en sólidos cerrados. La longitud de una línea de cruce difiere de la profundidad de penetración. Declara los intervalos muestreados y los límites de precisión. Si están disponibles, consulta `docs/auditoria/despiece.md` y `docs/auditoria/herrajes.md` y contrasta sus huellas con el archivo actual. Hay antecedentes de cruces aun cuando el ciclo vuelve exactamente al inicio. El despiece es ilustrativo.

Para cableado y ópticas contrasta cada pieza nueva con las vecinas **y con las demás nuevas**. En R43 los cables del regulador podían tocarse entre sí incluso después de librar las mangueras. `model/electrical/check.py` usa las cajas del exportado para elegir pares y genera una prueba BVH en Blender sobre triángulos evaluados a F31. Requiere `raw/scene.json`, `raw/triangles.bin` y un informe con `physical` y el campo `object` de cada pieza. Sigue el ejemplo de `docs/opticas/README.md`. Revisa visualmente cada par de `contactos.json` para distinguir apoyos previstos, como un sello, de interferencias. Comprueba aparte piezas ocultas, tramos móviles y holguras.

## Pintura, luz y cámara

1. Fija pose, cámara, exposición y transformación de color. Compara silueta, arcilla y materiales. En la carrocería negra mueve una luz de área rectangular antes de ajustar la rugosidad. Una franja quebrada ayuda a localizar deformaciones del panel. Distingue pintura con capa protectora, cromo, caucho y vidrio. Revisa espesor y normales del cristal sobre fondo claro y oscuro.
2. Para texturas, estabiliza primero la geometría y comprueba costuras, densidad y margen entre islas UV. Separa UV de origen y destino. Aísla los pares de alta y baja resolución para evitar proyectar el tornillo vecino. Hornea color base sin luces ni oclusión para un objeto que se ilumina al girar. Lee normales y rugosidad como datos. Los GLB actuales omiten UV. Revisa [el flujo de exportación](flujo.md#geometría-y-materiales-web) antes de prometer texturas en la web.
3. El estudio de `assembly.py` usa cámara ortográfica, tres áreas y Cycles a 1600 × 1000. Para un ensayo conserva la proporción al 50 %. Mide el marco proyectando vértices evaluados, incluidos espejos, puertas abiertas y conjuntos separados. Revisa recortes y solapamientos en poses intermedias. Para secuencias largas prueba cuadros representativos antes de renderizar por imágenes.
4. Revisa una miniatura para ver la silueta y un recorte al 100 % para juntas y resortes. En el visor comprueba frente, perfil, tres cuartos, vistas altas y bajas con las piezas aisladas. `web/src/studio.js` usa perspectiva y luces propias. Las miniaturas de `scripts/render-views.mjs` son ortográficas. Si algo falla, cambia una variable, repite el encuadre y conserva la comparación.
