# R45 · Pistones y bielas del SJ413Q

En **Motor** se ven los cuatro cilindros en movimiento. Activa **Corte 3D** para seguir el bulón dentro del pie de biela. En **Internos → Pistón y biela**, elige F112 para aislar los aros, el control de aceite o la biela. El [editable de Blender](../../model/SJ413Q_1984_R45.blend) abre en F31 con el carro armado. La escena **R45 / 16 · Pistón y biela** abre en el despiece.

| Conjunto armado · F1 | Despiece · F112 |
|---|---|
| ![Pistón y biela armados](conjunto.png) | ![Aros abiertos, bulón fuera y biela separada](despiece.png) |

La escena 16 dura diez segundos. El bulón se desplaza 87 mm hacia delante antes de bajar la biela. Cada segmento se abre antes de pasar sobre las tierras del pistón. La biela, los pernos y el sombrerete permanecen unidos. La apertura de los aros es una animación ilustrativa, sin cálculo de deformación elástica. En F241 las piezas recuperan la posición inicial.

![Vista de los cuatro pistones en el visor](motor.png)

## Comparación y límites

Las fotos identificadas de la unidad no muestran el interior de los cilindros. Se tomó como referencia el G13A de 1.324 cm³, con las salvedades de año y mercado. Ninguna cota de esta tabla se obtuvo desmontando el motor del propietario.

| Elemento | R44 | R45 y evidencia |
|---|---|---|
| Falda | Ø73,6 mm y altura total 52 mm | Ø73,97 mm en la falda y altura 55,3 mm. Rebajes laterales, hueco inferior y soportes internos integrados. El [manual Samurai 1986–87](https://jdmfsm.info/Auto/Japan/Suzuki/Jimny/SJ%20Samurai%20Sierra%20Drover%20%281985-1994%29/1986-1987%20Samurai%20Service%20Manual/1986-1987%20Samurai%20Service%20Manual.pdf#page=82) sitúa la medida perpendicular al bulón a 15 mm del borde inferior. |
| Bulón | Cilindro lleno de 20 × 68 mm | Ø17 × 65 mm, hueco y con chaflanes. Los catálogos [NPR, ficha 11-625-0](https://laukkanenmotorsport.fi/tiedostot/123/sivusto/Laukkanen%20Motorsport/katalogit/2018NOACatalogforPRINTOUT.pdf#page=233) y [Sanico, PK-24015](https://www.cesomot.cz/files/tinymce/files/pdf%20katalogy/sanico/Katalog_Sanico_2008.pdf#page=116) coinciden en las dimensiones exteriores. El diámetro interior es estimado. |
| Segmentos | Tres anillos cerrados de 2,4 mm | Primer aro de 1,2 mm, segundo de 1,5 mm y control de aceite de 2,8 mm con dos rieles y expansor ondulado. Se diferenciaron las secciones, las caras de contacto y las aberturas según las figuras 3-6-16 y 3-6-17 del manual y el juego NPR SWS20141-0. Los seis retornos de aceite y la forma del expansor son aproximaciones. |
| Corona | Inserto central separado | Dos rebajes, plato central y flecha orientada al frente. La [foto del juego comercial](https://www.godpt.com/products/pistons-w-usa-rings-fit-86-95-suzuki-samurai-swift-sidekick-1-3l-g13a-g13ab) ilustra la construcción. El radio y la profundidad de los rebajes son interpretaciones. |
| Biela y cigüeñal | Cuerpo prismático que ocupaba los ojos de la biela. Separación de 13 mm entre las caras de los brazos para una cabeza de 20 mm. | Sección en I, cabeza partida, dos pernos con tuercas y orificios pasantes. Brazos perfilados con 20,16 mm entre caras, para 0,16 mm de juego lateral modelado. Los apoyos no incluyen roscas, apriete ni semicojinetes independientes. |

**Altura de compresión pendiente de confirmar.** NPR indica 28,4 mm y Sanico 28,3 mm entre el eje del bulón y la corona. R44 tenía 33 mm. Para conservar las posiciones animadas, los 109 mm entre centros de la biela y la proximidad al plano superior del bloque, se adoptaron 32 mm. Con esa adaptación la corona alcanza Z 454,49 mm y queda bajo la junta que comienza en Z 455 mm. Antes de cambiar la altura se necesita comprobar conjuntamente bloque, biela, pistón y junta de la unidad. Este modelo no permite calcular la relación de compresión real.

| Corona y cajeras | Ranuras y retornos | Hueco de la falda |
|---|---|---|
| ![Corona mecanizada](corona.png) | ![Aros y expansor](aros.png) | ![Vista inferior y alojamiento del bulón](falda.png) |

## Verificación

- Se sustituyó la geometría de [60 objetos](datos/pistones.json) del mecanismo conservando los padres animados y las 1.232 piezas de internos. La exportación exterior de F31 da las mismas tres huellas de datos que R44. Siguen vigentes el GLB del carro, el índice de selección por cara y el despiece general de esa entrega.
- El [control de superficies en Blender](datos/control.json) revisó 98 mallas cada tres fotogramas entre F31 y F151. La carrera muestreada fue 76,991 mm. Ningún par registrado involucra los pistones, las camisas, los aros, los bulones o las válvulas. Se conservan 24 uniones de volúmenes del cigüeñal y contactos de asiento entre biela, sombrerete y fijaciones. Las secciones del cigüeñal son sólidos superpuestos de una misma pieza.
- El [control del banco](datos/banco.json) revisó 81 poses. Los contactos corresponden a los apoyos de la cabeza y los rieles sobre el expansor. Los ensayos muestreados no certifican ausencia de interferencias en todo instante.
- En Three.js se comparó el centro de cada bulón con el pie de biela en 241 muestras, incluyendo medios fotogramas. La desviación máxima fue 0,019 mm. Se verificaron los cinco cambios de forma y el regreso al origen en el [banco del visor](../../web/public/model/piston.glb).

![Despiece del pistón en Three.js](visor.png)

Las fotos y láminas externas permanecen en el archivo privado. El filtro «R45 pistones» incluye los dos catálogos, la foto del kit y cinco páginas del manual. Las imágenes de esta página son renders y capturas del modelo.

## Reproducción

Desde la raíz, en el entorno remoto configurado para el proyecto, usa un directorio nuevo. El primer script genera el editable, lo reabre en Windows con Blender 5.3 y mide el mecanismo antes de exportar la geometría exterior a una carpeta temporal.

```sh
mkdir -p .work
d=$(mktemp -d .work/pistones.XXXXXXXX)
python3 model/pistons/build.py "$d/crear.py"
scripts/blender-windows.sh "$d/crear.py" model/SJ413Q_1984_R44.blend "$d/candidato"
carro="$d/candidato/SJ413Q_1984_R45.blend"
scripts/blender-windows.sh model/internals.py "$carro" "$d/internos"
scripts/blender-windows.sh model/pistons/export_bench.py "$carro" "$d/banco"
scripts/blender-remote.sh model/pistons/render.py "$carro" "$d/render"
```

Uranio renderizó la escena aislada con Blender 5.2.6 y una RTX 3060 Ti mediante OptiX. El script comprueba la altura y la apertura del primer aro antes de cada imagen y no guarda el archivo en esa versión. Para comprobar la entrega instalada usa `shasum -a 256 -c docs/pistones/SHA256SUMS`, `pnpm check`, `pnpm offline` y `pnpm check:viewer`.
