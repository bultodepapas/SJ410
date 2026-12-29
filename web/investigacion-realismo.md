# Realismo del SJ413Q en Three.js r180

Para comparar acabados, conviene fijar cámara, color y luz. En el capó interesa cuánto se ensancha el reflejo del parabrisas. En las ruedas interesa distinguir el polvo depositado en la goma de la oscuridad bajo el guardabarros. Al girar el carro, el punto de contacto con el asfalto debería mantenerse estable.

Los párrafos **En el visor** describen el diseño del SJ. Las tablas reúnen 42 referencias con sugerencias de revisión y alternativas estudiadas por lectura, sin pruebas comparativas de las bibliotecas. La documentación en línea puede corresponder a versiones posteriores a r180.

## 1. Alinear el paisaje, el asfalto y la luz

**En el visor** se conserva la carretera de montaña de Red Hill Curve. El panorama aporta el fondo lejano y el mapa HDR prefiltrado mediante PMREM ilumina los materiales. Cerca del vehículo, el asfalto se proyecta sobre un plano con una escala principal de 2,1 m por repetición. Para detectar desajustes, conviene bajar la cámara a la altura de los ejes y seguir la transición del pavimento al horizonte.

| Lectura | Observación y aplicación |
| --- | --- |
| [Poly Haven · Red Hill Curve](https://polyhaven.com/a/red_hill_curve) | La captura combina sol matinal fuerte y nubes parciales. Las zonas claras del cielo sirven de referencia para orientar los brillos de la chapa. |
| [Three.js · Scene](https://threejs.org/docs/pages/Scene.html) | El fondo visible y el entorno que ilumina los materiales tienen controles separados. Revisar sus rotaciones si la luz parece venir de otra ladera. |
| [Three.js · PMREMGenerator](https://threejs.org/docs/pages/PMREMGenerator.html) | El prefiltrado ofrece varios grados de desenfoque según la rugosidad. Una misma montaña puede verse nítida en el vidrio y difusa en la pintura. |
| [Three.js · Texture](https://threejs.org/docs/pages/Texture.html) | Repetición, envoltura y filtrado son ajustes distintos. Examinar el grano del asfalto en ángulo rasante antes de aumentar la resolución. |
| [Three.js · GroundedSkybox](https://threejs.org/docs/pages/GroundedSkybox.html) | Esta alternativa proyecta el panorama sobre el suelo según una altura de captura. Interesa si se dispone de una referencia fiable para esa altura. |
| [Reddit · Configurador en r/threejs](https://www.reddit.com/r/threejs/comments/1qofdf5) | El autor describe un HDRI sobre una esfera y, en otra escena, sobre una malla en forma de gota. Es un ejemplo de cómo adaptar el fondo a la posición del vehículo. |
| [GitHub · gainmap-js](https://github.com/MONOGRID/gainmap-js) | Reconstruye información HDR a partir de una imagen SDR y un mapa de ganancia. Sería una opción de distribución si la descarga del entorno resultara costosa. |

## 2. Separar pintura, barniz y suciedad

**En el visor**, «Pintura satinada» suaviza la respuesta del barniz sin cambiar el tono elegido. «Polvo en ruedas» permite limpiar las ruedas de forma independiente. De inicio se ve la pintura brillante y las ruedas con polvo. Para evaluar la goma, conviene mirar a la vez el costado iluminado y las ranuras de la banda de rodadura.

| Lectura | Observación y aplicación |
| --- | --- |
| [Three.js · Materiales de un automóvil](https://threejs.org/examples/webgl_materials_car.html) | El ejemplo ofrece ajustes distintos para carrocería, detalles y vidrio. Es una buena referencia para delimitar las piezas afectadas por el selector de color. |
| [Three.js · MeshPhysicalMaterial](https://threejs.org/docs/pages/MeshPhysicalMaterial.html) | La capa transparente tiene su propia rugosidad y añade trabajo por píxel. Reservarla para superficies en las que se aprecie el segundo reflejo. |
| [Blender · Principled BSDF](https://docs.blender.org/manual/en/latest/render/shader_nodes/shader/principled.html) | El modelo distingue la capa superior de la base. Al trasladar un material desde Blender, comparar ambas capas bajo la misma luz. |
| [Three.js · FlakesTexture](https://threejs.org/docs/pages/FlakesTexture.html) | Genera una textura para simular partículas en la pintura mediante normales. Solo tendría sentido si las fotos del acabado mostraran ese grano. |
| [Adobe · OpenPBR](https://experienceleague.adobe.com/en/docs/substance-3d/general-knowledge/openpbr/openpbr-overview) | El desgaste y la suciedad cambian la interacción local con la luz. Al limpiar la goma conviene revisar también el brillo residual. |
| [80 Level · Vehículo todoterreno](https://80.lv/articles/making-an-off-road-racing-car-in-maya-and-substance) | Gleb Tagirov dedica parte del proceso a construir neumáticos de caucho. La forma del dibujo merece una revisión separada del sombreado. |
| [Polycount · Proceso de texturizado](https://polycount.com/discussion/229656/how-to-learn-to-really-texture-properly) | La discusión propone trabajar primero las grandes zonas de desgaste y después el microdetalle. Revisar el polvo desde la vista general antes de acercarse. |
| [Blender · Geometry](https://docs.blender.org/manual/en/3.6/render/shader_nodes/input/geometry.html) | Distingue la normal geométrica de la normal de sombreado. Una máscara de depósito ligada a la inclinación puede volverse ruidosa si sigue cada perturbación del relieve. |
| [YouTube · Easy Realistic Tire Shader](https://www.youtube.com/watch?v=PMTriYQG97o) | La descripción se centra en añadir detalle al material del neumático en Blender. Conviene estudiar la goma por separado del rin. |

## 3. Distinguir sombra solar y contacto

**En el visor**, el plano receptor combina la sombra solar de penumbra variable (PCSS) con una sombra de contacto a tres escalas. La primera marca la dirección de la luz. La segunda ayuda a situar las ruedas y los bajos sobre la carretera. Conviene comparar el borde junto al neumático con el de la sombra del techo, que debería ser más suave.

| Lectura | Observación y aplicación |
| --- | --- |
| [NVIDIA · Percentage-Closer Soft Shadows](https://developer.download.nvidia.com/shaderlibrary/docs/shadow_PCSS.pdf#page=1) | PCSS estima la distancia a los obstáculos para variar el radio del filtro. Explica por qué un desenfoque uniforme resta definición al contacto. |
| [GitHub · Ejemplo PCSS de Three.js](https://github.com/mrdoob/three.js/blob/dev/examples/webgl_shadowmap_pcss.html) | Muestra la integración del filtro en WebGL. Al adaptar el código conviene verificar los fragmentos de shader de la versión instalada. |
| [Three.js · Sombras](https://threejs.org/manual/pages/shadows.html) | Cada luz con sombras exige dibujar los objetos desde otro punto de vista. Añadir luces de relleno con sombra tiene un coste adicional. |
| [Foro Three.js · Bandas en las sombras](https://discourse.threejs.org/t/shadow-acne-banding-what-i-learned/43666) | El autor recomienda comprobar los límites de la cámara de sombras. Antes de variar el sesgo, revisar que incluya tanto el techo como el suelo. |
| [Drei · AccumulativeShadows](https://drei.docs.pmnd.rs/staging/accumulative-shadows) | Acumula varias muestras sobre un plano. Es una alternativa para una vista estática que admite tiempo de convergencia al cambiar la geometría. |
| [YouTube · Porsche 911 con TresJS](https://www.youtube.com/watch?v=pi3zLeCN1mU) | La descripción reúne luces animadas, pintura reflectante, sombras de contacto y fondo personalizado. Sirve como referencia de composición en estudio. |

Las dos referencias de YouTube se consultaron únicamente mediante sus fichas y descripciones.

## 4. Dar profundidad a las juntas y los bajos

**En el visor** se precalcula por vértice qué parte del entorno queda visible. Un rasterizador en JavaScript observa el conjunto desde 80 direcciones. El valor queda ligado a la geometría y no depende del encuadre. Como el cálculo corresponde a una disposición de las piezas, conviene revisar las zonas que quedan expuestas al abrir el capó o separar conjuntos en Despiece.

| Lectura | Observación y aplicación |
| --- | --- |
| [GPU Gems · Ambient Occlusion](https://developer.nvidia.com/gpugems/gpugems/part-iii-materials/chapter-17-ambient-occlusion) | Describe cómo estimar por adelantado la fracción visible del entorno. Sirve para entender por qué llega menos luz ambiental al interior de un paso de rueda. |
| [Three.js · BufferAttribute](https://threejs.org/docs/pages/BufferAttribute.html) | Permite asociar datos personalizados a los vértices. En caras grandes con pocos vértices, comprobar si la interpolación pierde sombras pequeñas. |
| [Blender · Render Baking](https://docs.blender.org/manual/en/latest/render/cycles/baking.html?highlight=bake) | Cycles permite guardar la oclusión en texturas. Sería otra vía para piezas con coordenadas UV adecuadas que necesiten detalle entre vértices. |
| [Blender · Ambient Occlusion](https://docs.blender.org/manual/en/5.2/render/shader_nodes/input/ao.html) | El nodo permite aislar rincones para simular desgaste. Una máscara de suciedad basada solo en la oclusión podría ensuciar todas las juntas por igual. |
| [Three.js · GTAOPass](https://threejs.org/docs/pages/GTAOPass.html) | Ofrece oclusión como paso de posprocesado ligado a la cámara y al tamaño de imagen. Podría interesar al mover piezas entre sí. |
| [GitHub · N8AO](https://github.com/N8python/n8ao) | El radio se controla en unidades del mundo. Para valorar esta alternativa habría que relacionarlo con el ancho real de las juntas. |
| [GitHub · XeGTAO](https://github.com/GameTechDev/XeGTAO) | La implementación documenta un filtro espacial de 5 × 5 que considera la profundidad. Es un punto de comparación para estudiar ruido y pérdida de detalles finos. |
| [Three.js · LightProbe](https://threejs.org/docs/pages/LightProbe.html) | Una sonda aproxima la luz incidente a partir de datos del entorno. Podría aportar variación direccional a la iluminación difusa. |

## 5. Recuperar reflejos próximos

**En el visor** se añade al capó una aproximación local del reflejo del parabrisas. El panorama exterior por sí solo desconoce la posición de las piezas del SJ. El alcance de esta corrección es puntual. Para revisarla, conviene observar el borde del vidrio desde ambos guardabarros y repetir con el barniz satinado.

| Lectura | Observación y aplicación |
| --- | --- |
| [Foro Three.js · LUSTRE](https://discourse.threejs.org/t/lustre-a-car-detailing-page-where-scrolling-changes-the-paint-finish/94907) | El autor genera el entorno de reflexión con la misma retícula luminosa que se ve en el estudio. La coincidencia de luces visibles y reflejadas ayuda a leer la curvatura. |
| [Three.js · CubeCamera](https://threejs.org/docs/pages/CubeCamera.html) | Captura el entorno desde un punto en seis caras. Sería útil para incluir piezas cercanas, con el coste de actualizar las vistas al cambiar la escena. |
| [Three.js · SSRPass](https://threejs.org/docs/pages/SSRPass.html) | Busca reflejos en la imagen de la cámara. Conviene evaluar qué sucede cuando el parabrisas sale del encuadre y el capó sigue visible. |
| [Three.js · Reflector](https://threejs.org/docs/pages/Reflector.html) | Está pensado para superficies planas como espejos. La curvatura de la chapa limita esa aproximación. |
| [Three.js · Refractor](https://threejs.org/docs/pages/Refractor.html) | Simula la desviación de la luz al atravesar una superficie plana. Interesa para mirar a través del parabrisas, un efecto distinto de su reflejo sobre el capó. |
| [GitHub · three-gpu-pathtracer](https://github.com/gkjohnson/three-gpu-pathtracer) | El trazador de caminos usa estructuras de aceleración de three-mesh-bvh. Podría generar imágenes de referencia para comparar reflejos en una cámara fija. |

## 6. Comparar color y coste sin cambiar la toma

**Criterio de revisión**. Alternar «Ver original» y «Ver mis cambios» sin mover la cámara. Repetir en Exterior y Estudio. Si la pintura negra pierde las juntas de las puertas, revisar primero la exposición y la conversión de color. Para estimar el coste conviene separar la descarga inicial, el primer cambio de acabado y el movimiento continuo.

| Lectura | Observación y aplicación |
| --- | --- |
| [Three.js · Gestión del color](https://threejs.org/manual/pages/color-management.html) | El cálculo de iluminación usa un espacio lineal. Las texturas de color y los mapas de datos, como las normales, requieren tratamientos distintos. |
| [Blender · Displays and Views](https://docs.blender.org/manual/en/5.0/render/color_management/displays_views.html) | Describe una transformación orientada a conservar el color base bajo luz neutra. Al comparar capturas, registrar la transformación de visualización de Blender. |
| [model-viewer · Documentación](https://modelviewer.dev/docs/) | El mapeo tonal comprime el rango HDR para la pantalla. Dos visores pueden mostrar distinto brillo aun con idéntico color base. |
| [Three.js · OutputPass](https://threejs.org/docs/pages/OutputPass.html) | Reúne mapeo tonal y conversión del espacio de salida. Si se incorpora una cadena de efectos, comprobar que la conversión se aplique una sola vez. |
| [Foro Three.js · Bugatti](https://discourse.threejs.org/t/bugatti-car-balboa-theme-inspiration/10093) | En la discusión sobre la pausa de carga se sugiere distribuir mejor el espacio UV. Es una pista de diagnóstico, sin mediciones transferibles al SJ. |
| [Three.js · Renderizado bajo demanda](https://threejs.org/manual/pages/rendering-on-demand.html) | Recomienda volver a dibujar cuando cambia la escena o llega un recurso. Al evaluar esta estrategia, incluir la carga tardía de texturas y el giro automático. |
