# Fidelidad al SJ413Q de 1984

**Dictamen.** R34 reproduce rasgos reconocibles del carro negro del propietario. La evidencia permite revisar la apariencia y la organización del modelo. Para acreditar una réplica a escala de esta unidad todavía faltan cotas físicas, la identificación de variantes y una nueva comprobación fotográfica. Hay omisiones expresas en las cerraduras y el cableado. El visor, además, excluye los internos del tren motriz y separa mal dos conjuntos.

## Qué se verificó

Se consultaron los textos incluidos en el [Blender R34](../../references/R34/SJ413Q_R34.blend), el inventario de su escena principal en el fotograma 31, la [inspección original](../../references/R34/SJ413Q_R34_Inspection.html), la [vista lateral](../../web/public/views/2.png) y la [captura del visor](../visor.png). Las referencias R06 a R34 de este capítulo identifican revisiones o guías de ese archivo. Las fotografías inspeccionadas directamente son el perfil P11, su recorte y el recorte de cabina 03. Para P07 se analizaron los puntos de control guardados por el autor. No se volvió a marcar su fotografía.

### Evidencia fotográfica

| Comparación | Resultado | Límite |
| --- | --- | --- |
| P11 frente a la vista lateral | Coinciden el techo rígido con parrilla, las bisagras exteriores claras, los ensanches atornillados, los rines de seis pares de radios y las tres fijaciones de la ventana trasera izquierda. | El terreno, la perspectiva y el pasto impiden deducir del perfil la altura en plano o el diámetro de rodadura. El repuesto del portón se ve en el modelo. La foto lateral no permite confirmar su instalación en esa toma. |
| `P11crop` frente a `Front31` | La cerradura queda debajo de la manija y hacia atrás. En Blender, del origen del marco al de la corona cromada hay 43 mm hacia atrás y 65,48 mm hacia abajo. | El barro y la resolución impiden medir la separación real. La manija de 140 × 30 mm se dimensionó con un anuncio de repuesto, según la guía R34. |
| `Int` frente a `RightInside31` | Se aprecia la apertura interior en un alojamiento oscuro, con la correa de cierre debajo. Blender incluye una manivela de vidrio y dos objetos llamados `switch` en cada puerta. | El recorte solo muestra parte del panel del pasajero. Falta identificar la función de esos mandos y confirmar el mecanismo de cada vidrio. |

### Cuánto coincide la proyección

El texto `R23 | P07 fit.json` contiene 28 puntos marcados y sus proyecciones sobre una imagen de 1.818 × 1.560 px. Se reprodujo la proyección con la matriz, el desplazamiento de cámara y la focal guardados. La diferencia entre cada marca y la proyección tiene una **mediana de 17,19 px, una raíz del error cuadrático medio de 22,85 px y un máximo de 53,23 px**. Es una comprobación del propio ajuste R23 con sus mismos puntos. No mide el error dimensional de R34 en milímetros.

- **Ruedas.** Los puntos 9 y 10 presentan los dos mayores errores, 53,23 y 46,61 px. Están a la altura de los ejes izquierdos, en Y = −801 y −798 mm. Los orígenes de los emblemas `R20 / FL / Enamel centre` y `RL` de R34 están en Y = −701,24 y −706,28 mm. Si se pretendía marcar los emblemas, los puntos de referencia quedaron 99,76 y 91,72 mm más afuera. El archivo no los etiqueta. Proyectar los emblemas en su lugar deja errores de 57,97 y 45,06 px. Antes de desplazar las ruedas hay que identificar el detalle fotografiado y revisar la pose de cámara.
- **Ventana lateral trasera izquierda.** Los puntos 13 a 15 coinciden en 3D con los tres centros `R22 / L1…L3 / Recess`. En P07 la distancia del fijador posterior al punto medio de los dos delanteros, dividida por la separación de los delanteros, da 1,236 en las marcas y 1,172 en la proyección. La proporción proyectada queda un 5,2 % por debajo de la marcada. En P11, otra perspectiva, la lectura manual aproximada da 3,05. En la pieza 3D da 2,65. La comparación válida con igual cámara es la de P07. Conviene medir el triángulo real antes de cambiar el vidrio o sus taladros.

## Qué contiene cada entrega

El inventario registra 11.099 objetos de escena, entre ellos **10.568 objetos de geometría** de tipo malla, curva o texto. Se contaron por objeto y primera colección. La cifra incluye componentes repetidos y elementos de estudio, por lo que no equivale a un catálogo de repuestos.

| Destino en el fotograma 31 | Objetos geométricos | Interpretación |
| --- | ---: | --- |
| Visibles y habilitados para render | 9.231 | Candidatos a la exportación, simplificados y agrupados en 20 sistemas. |
| Colecciones 16 y 17 | 1.008 + 224 | Internos del motor, embrague, engranajes, transferencia, diferenciales y semiejes. Existen en el original, quedan fuera de la vista exportada. |
| R26, grupo 09 | 59 | Cubierta plástica del tablero, guantera y otros acabados provisionales. La guía R26 identifica la cabina fotografiada con el tablero desmontado. |
| Secciones 28 y 29 | 5 + 14 | Cortes para inspección de amortiguadores, ejes y cubos. |
| Estudio y reflexión | 27 | Fondo, suelo y paneles de iluminación o reflejo. |

**Dos errores de agrupación en el derivado web auditado.** Se rastrearon en [`system()`](../../model/export.py) y en las colecciones de origen. Afectan la lectura del despiece y el aislamiento de sistemas.

1. El objeto `R25 / GRP / continuous moulded top` pertenece a `R21 / 01 Moulded hardtop`. La regla general para R21 lo envía a **Parrilla de techo y luces**. Al separar, la cubierta exterior sube con la parrilla y deja el revestimiento con **Techo y cristales**. Comprobar por separado la cubierta fija y el portaequipaje extraíble.
2. Las colecciones 02.2 de ambos lados incluyen disco, pastillas y pinza delanteros. La regla para 02 los asigna a **Ejes y suspensión**. Al aislar **Frenos** aparecen las líneas delanteras y los tambores traseros, pero se pierden de vista las superficies de fricción delanteras. El disco sigue presente en el vehículo completo.

## Configuración, omisiones y dudas

| Sistema | Evidencia y alcance |
| --- | --- |
| Identidad y techo | El propietario identifica su carro como SJ413Q de 1984. La [cronología de Suzuki](https://www.globalsuzuki.com/globalnews/2002/0305_press6.html) confirma el SJ413 de 1,3 L en 1984. R25 consigna la confirmación del propietario sobre el techo de fibra de vidrio. El [folleto neerlandés de 1987, pp. 12–13](https://autocatalogarchive.com/wp-content/uploads/2017/06/Suzuki-SJ410-1987-NL.pdf#page=12) muestra Q con lona y arco. Copiar ese acabado borraría una diferencia documentada. Queda pendiente la configuración interior bajo el techo. |
| Escala y ruedas | Los orígenes de los ejes R06 están a 2.030 mm. La separación transversal de los orígenes de las carcasas R19 es de 1.209,96 mm delante y 1.220 mm detrás. Concuerdan por redondeo con el [SJ413 corto del folleto, p. 16](https://autocatalogarchive.com/wp-content/uploads/2017/06/Suzuki-SJ410-1987-NL.pdf#page=16) y el [JA51 japonés](https://www.suzuki.co.jp/car/entertainment/4wd_history/detail/ja51.html). R19 estimó un rin de 16 × 6 pulgadas y una sección de 215 mm, y modificó 22 mm los pasos de rueda interiores traseros para acomodarlos. La banda digital mide unos 707 mm de diámetro exterior. La mención de 195/80 R15 en las notas R05 corresponde a una etapa anterior. |
| Frenos | El disco digital mide 289 × 10 mm y el nombre del tambor indica 220 mm interiores. El [catálogo Brembo SJ413 OS](https://www.bremboparts.com/europe/es/catalogue/suzuki-sj413-os-1-3-sj413/000004486-1) incluye el disco de ese tamaño y alternativas de zapatas de 220 y 200 mm. La variante de la unidad sigue abierta. |
| Puertas | **Omisión declarada en R34.** Faltan las varillas internas y el mecanismo interno de la llave. El cilindro se acortó para dejar espacio al vidrio. Las [referencias de manijas interiores y del cilindro izquierdo](../referencias.md#puertas-delanteras) difieren entre el catálogo 1988½ usado por R34 y el E01 tipo 3. La animación independiente del botón, la leva y las manijas no demuestra continuidad mecánica. |
| Electricidad y accesorios | **Alcance parcial documentado.** R31 termina el cable de las luces de las esquinas del parabrisas en la base del marco, sin seguirlo por la cabina. R21 representa el tendido del techo hasta el travesaño delantero. R26 añade ramales visibles. La activación de las luces mediante propiedades de escena en R17 no verifica el circuito. |
| Interior | Hay banca trasera y dos juegos delanteros identificables de carretes, cintas y hebillas. No se identificó un juego trasero independiente por nombre o ubicación. El [folleto neerlandés, p. 15](https://autocatalogarchive.com/wp-content/uploads/2017/06/Suzuki-SJ410-1987-NL.pdf#page=15) contempla cinturones traseros en sus versiones de pasajeros. Falta evidencia de lo que equipa este ejemplar. |
| Motor y transmisión | R09 y R15 adoptan una quinta larga de 23/44 dientes como hipótesis. R12 y R15 sustituyen la descripción inicial de transferencia en neutro con demostraciones de modos de tracción. La relación representada y los tiempos de la animación no identifican la caja instalada. |

## Qué medir o fotografiar primero

1. **Ruedas y referencia de escala.** Perfiles completos de ambos lados sobre suelo plano, con las ruedas rectas, los centros visibles y una escala en el plano lateral. Medir la distancia entre ejes a cada lado y las vías. Fotografiar las inscripciones del neumático y las marcas de ancho, diámetro y desplazamiento del rin, incluido el repuesto.
2. **Carrocería y cristales.** Frente, parte trasera y ambos tres cuartos a resolución original, con datos de cámara. Medir las tres distancias entre centros de los fijadores de cada ventana trasera, el alto y ancho del vidrio y el hueco entre neumático y borde del guardabarros. Fotografiar el anclaje interior del techo, la parrilla y el portón.
3. **Puertas.** Fotos perpendiculares de cada panel completo y de la manija con regla. Medir marco, paleta, centros de cerradura y bisagra. Aprovechar una inspección de taller para documentar los extremos de las varillas, el fondo del cilindro y la trayectoria del vidrio.
4. **Variante mecánica.** Registrar códigos de modelo, motor, caja, transferencia, frenos y diferenciales sin publicar números de serie. Priorizar fotos de identificadores y medidas de los tambores disponibles en documentación de servicio de esta unidad.
5. **Cabina y electricidad.** Fotografiar el tablero en su estado deseado, los mandos de ambas puertas, la banca y sus anclajes, y los recorridos visibles de los cables auxiliares hasta sus conectores.

## Reproducción

El [resultado numérico](datos/fidelidad.json) conserva las huellas de los archivos, los 28 residuos, las marcas manuales y las dimensiones consultadas. Los orígenes están en coordenadas mundiales de Blender con X hacia atrás, Y a la derecha y Z hacia arriba. Las dimensiones de cada objeto corresponden a sus ejes propios. El [inventario](../../model/inspect_scene.py) limita subdivisiones y biseles. Estas mediciones describen el modelo con ese ajuste.

Con el inventario previamente generado, ejecutar `python3 audit/fidelity.py .work/win` desde la raíz. El [script](../../audit/fidelity.py) usa la biblioteca estándar. Si el inventario se guardó en otra ruta, pasar el directorio que contiene `inspection.json` y `guides.txt`. El cálculo valida los 28 pares de proyecciones guardadas y comprueba la identidad geométrica de los tres puntos de la ventana. La revisión visual y la asignación de sistemas se hicieron aparte.
