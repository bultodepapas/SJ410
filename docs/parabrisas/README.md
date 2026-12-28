# SJ413Q 1984 · Parabrisas y limpiaparabrisas en R37

Abre el [carro completo](../../model/SJ413Q_1984_R37.blend) en Blender 5.3. Arranca armado en F31, capa 57. Elige la escena **R37 / 08 · Limpiaparabrisas**. La cámara **Barrido** mira desde delante y **Bielas** desde la cabina. Las piezas están enlazadas con la escena principal.

| F333 · Reposo | F369 · Inversión | F351 · Desde la cabina |
| --- | --- | --- |
| ![Escobillas en reposo](reposo.png) | ![Barrido de 70 grados](barrido.png) | ![Varillaje y motor](bielas.png) |

En el visor, abre **Internos → Limpiaparabrisas**. Arrastra el control o pulsa reproducir. El ángulo procede de la orientación del brazo izquierdo. En **Sistemas** puedes aislar cada lado, el vidrio con su marco o el motor con las bielas. El ciclo completo tarda tres segundos y acaba en F405.

![Motor y varillaje aislados en el visor en F351](motor.png)

## Cambios de montaje

* **Mamparo y travesaño inferior.** En R36 la chapa llegaba a Z 740 mm y la base del marco a Z 739 mm. Se bajó el canto superior del mamparo 3 mm conservando su redondeo. Un perfil de goma de 22 × 2 mm y 1.274 mm de longitud ocupa la separación resultante. El apoyo queda en la carrocería al extraer el marco. El burlete exterior se conserva.
* **Pivotes.** En ambos lados se ajustaron los extremos y hombros de los manguitos y se abrieron los pasos de los soportes en el travesaño. El paso cilíndrico tiene Ø 16,64 mm y el alojamiento del hombro Ø 26,2 mm. Se corrigieron los taladros de las tuercas exteriores, la posición de las contratuercas y los pasos del cubo y del perno por las palancas.
* **Accionamiento.** Cada eje escalonado ahora sobresale de su tuerca interior. Los cubos y las tuercas tienen taladro central y chaflanes. Se conservan la cinemática del motor y las ubicaciones de las rótulas. Los taladros representan las envolventes de los ejes, sin filetes ni precarga.

## Qué se midió

| Prueba | Resultado |
| --- | --- |
| [Archivo reabierto en Blender](datos/vehiculo.json) | 9.274 objetos visibles en F31. La segunda exportación reprodujo las huellas del inventario, los triángulos y la escena. |
| [Apoyo en F31](datos/apoyo.json) | 5 posiciones transversales del perfil por 65 a lo largo. En los 325 puntos, ambas caras coinciden con el metal dentro de 0,001 mm. |
| [Cruces entre superficies en F333](datos/contactos.json) | 23 de 25 pares con intersección de triángulos antes, 0 después de guardar y volver a abrir. En las 17 mallas intervenidas se comprobaron continuidad de aristas, área de caras y volumen firmado positivo. |
| [Barrido de los dos brazos](datos/barrido.json) | 289 poses cada cuarto de fotograma. Sin cruces labio–vidrio ni eje–manguito, eje–casquillo o eje–pasamuros. La distancia mínima al vidrio en cada banda extrema de 10 mm se mantuvo entre 0,00437 y 0,00472 mm. Retorno de los vértices del labio dentro de 0,001 mm. |
| [Banco de Three.js](../../web/public/model/wipers.glb) | 199 mallas en cuatro conjuntos. Seis canales de animación con 73 claves cada uno. La [prueba](../../tests/wipers.test.js) compara el ángulo de ambos ejes con Blender en 289 instantes. La mayor desviación fue de 0,04202° por la interpolación entre fotogramas. |
| [Despiece de Blender](datos/despiece.json) | 360 poses de cámara, margen mínimo del 7,26 %. En 134 fotogramas se midieron los cruces de superficies. No aparecieron nuevos pares de sistemas y el despiece volvió a su origen. |
| [Despiece del visor](datos/despiece-objetos.json) | 411.315 consultas por sistema y 3.683 por objeto en los grupos seleccionados. Sin pares nuevos ni casos que aparezcan solo al afinar el filtro en reposo. |

Los valores submilimétricos describen la geometría digital. Las pruebas por triángulos detectan cortes de superficies, con las limitaciones del [método de R36](../precision/despiece.md). El GLB simplificado todavía registra 36 pares de sistemas con cruces iniciales y el análisis de Blender registra 35 con su propio criterio. Dentro del banco quedan solapes en la carcasa del motor y en la unión de la cazoleta con la barra de sincronización, fuera de los 25 pares corregidos o comprobados. Queda por distinguir los encastres de los cruces que requieren mecanizado. La prueba de movimiento no calcula compresión de goma, fuerza del resorte, rozamiento ni líquido del lavaparabrisas.

## Referencias y supuestos

La foto exterior P07 del vehículo y las imágenes del marco, motor y resorte incluidas en el [original R34](../../references/README.md) orientan la posición y apariencia. Las notas integradas de R27 describen una escobilla convencional de 330,2 mm y un recorrido de unos 70°. El [catálogo de escobillas ANCO de 13 pulgadas](https://samuraiparts.com/collections/newest-products/products/13-inch-front-wiper-blade-for-suzuki-sj410-sj413-samurai-1980-1995) incluye el SJ413 de 1985. Se conservaron la medida y el recorrido del modelo. Falta confirmarlos en esta unidad de 1984. El perfil de apoyo, las holguras y las profundidades se dedujeron del montaje virtual. No usar estas cotas para fabricar repuestos.

## Reproducción

Desde la raíz, con el entorno del [proyecto](../../README.md) y la máquina de Blender configurada, se pueden crear candidatos en una carpeta temporal. El primer script se compone en el orden indicado y comprueba la escena reabierta antes de exportar el banco.

```sh
mkdir -p .work
d=$(mktemp -d .work/r37.XXXXXXXX)
cat model/windshield/mechanism.py model/windshield/save.py model/windshield/motion.py > "$d/crear.py"
scripts/blender-windows.sh "$d/crear.py" model/SJ413Q_1984_R36.blend "$d/candidato"
car="$d/candidato/SJ413Q_1984_R37.blend"
scripts/blender-windows.sh model/windshield/support.py "$car" "$d/apoyo"
scripts/blender-windows.sh model/export.py "$car" "$d/.work/raw"
python3 model/precision/build.py "$d/verificar.py" --check-vehicle
sed 's/R36/R37/g;s/9273/9274/g' "$d/verificar.py" > "$d/actual.py"
scripts/blender-windows.sh "$d/actual.py" "$car" "$d/segunda"
```

Para evaluar el derivado sin sustituir los archivos instalados, mantener la misma terminal y ejecutar lo siguiente.

```sh
root="$PWD"
mkdir -p "$d/web/public/model"
(
  cd "$d" &&
  node "$root/model/pack.mjs" --trace &&
  node "$root/scripts/assembly-input.mjs" &&
  node "$root/scripts/assembly-sweep.mjs" --objects
)
cp model/assembly.py "$d/despiece.py"
python3 -c "import runpy; print(runpy.run_path('scripts/assembly-audit.py')['adapt']())" >> "$d/despiece.py"
scripts/blender-windows.sh "$d/despiece.py" "$d/.work/sj413q.glb.gz" "$d/despiece"
python3 -c "import runpy,sys,pathlib; runpy.run_path('scripts/assembly-audit.py')['inspect'](pathlib.Path(sys.argv[1]))" "$d/despiece"
```

Para verificar la entrega instalada, ejecuta `shasum -a 256 -c docs/parabrisas/SHA256SUMS`, `pnpm check`, `pnpm offline` y `pnpm check:viewer`. Las huellas identifican los archivos entregados. Al volver a guardar un archivo de Blender puede cambiar su huella.
