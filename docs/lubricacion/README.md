# SJ413Q · Aceite y referencias de R38

El [vehículo de Blender 5.3](../../model/SJ413Q_1984_R38.blend) abre armado en F31. Selecciona **R38 / 09 · Filtro de aceite**. En la web, abre **Internos → Filtro de aceite**. Para examinar los pasos del aceite, aísla **Placa y junta** y gira el conjunto hacia la base.

![Vista lateral del filtro separado de su soporte en F133](filtro.png)

## Qué se modificó

La pieza de R37 tenía un diámetro máximo de 74,87 mm y una longitud de 85 mm. Se introducía 3 mm en el soporte. La [ficha del fabricante W 610/1](https://www.mann-filter.com/en/catalog/search-results/product.html/w610/1_mann-filter.html) incluye el SJ413 G13A de noviembre de 1984 a diciembre de 1988. Se eligió como ejemplo de recambio. Falta confirmar la referencia del filtro instalado en el SJ413Q del propietario.

| Elemento | Cota adoptada | Procedencia |
| --- | --- | --- |
| Envolvente del filtro | Ø 66 × 90 mm | MANN-FILTER W 610/1 |
| Junta anular | Ø interior 54 mm, exterior 62 mm | W 610/1 |
| Rosca | 3/4–16 UNF, Ø nominal 19,05 mm y paso 1,5875 mm | W 610/1 y conversión de pulgadas |
| Plano de asiento | Y = −123 mm, centro X = 82 y Z = 299 mm | Geometría anterior en F31 |
| Espesor de junta, saliente del racor y juego radial entre perfiles | 1,8 mm, 12,7 mm y 0,18 mm | Ajuste geométrico de esta reconstrucción |

El banco comparte siete mallas con el carro. La carcasa lleva un extremo estriado y un borde engatillado. Se añadieron la placa perforada, el casquillo, el racor hueco y la junta. La guía de la varilla de nivel cruzaba tanto el soporte como el filtro. Se desplazó hasta 5,5 mm en la zona central sin mover sus extremos. El color, el número de orificios, las estrías y el recorrido de extracción son aproximaciones. No se simulan el caudal, la estanqueidad, el material filtrante, las válvulas ni el par de apriete.

## Verificación

- **Asiento en F1.** Las siete mallas tienen volumen positivo y aristas de contorno cerradas. Se conservan las superficies de asiento comunes. No hay intersecciones detectadas entre la guía y esas siete piezas en posición instalada.
- **Desmontaje.** En F109 ha girado nueve vueltas y avanzado 14,2875 mm. En F133 está separado 72,2875 mm. En F265 vuelve a su origen. En las [529 muestras](datos/filter.json) se comprobó la pareja roscada por intersección de triángulos mientras solapaban sus alturas y por separación axial en el resto del ciclo. La prueba reproduce giro y avance en [Three.js](../../tests/oil.test.js). La extracción completa se ensaya en el banco aislado.
- **Carro y despiece.** Se reabrió el [archivo principal](datos/vehiculo.json) y se verificaron las huellas de la geometría y las 9.278 entradas de F31. El [despiece](datos/despiece.json) conserva 20 sistemas, seis subdivisiones y 360 poses. Sin nuevos pares en el [barrido del visor](datos/despiece-objetos.json). Persisten los cruces de origen ya documentados en [R37](../parabrisas/README.md).

## Referencias para el resto del carro

Las fotos del vehículo prevalecen sobre los ejemplos de otros años y mercados. El [archivo privado](../../references/README.md) conserva las láminas a resolución de consulta y los documentos originales. Los códigos extraídos automáticamente sirven para localizar una página. Hay que leer su variante antes de modificar una pieza.

| Fuente | Uso y límites |
| --- | --- |
| [Suzuki Jimny 1300 JA51 de 1984](https://www.suzuki.co.jp/car/entertainment/4wd_history/detail/ja51.html) | Vistas oficiales de la carrocería japonesa. Comparar silueta y proporciones. |
| [Folleto de Suzuki Países Bajos, 1987, p. 16](https://autocatalogarchive.com/wp-content/uploads/2017/06/Suzuki-SJ410-1987-NL.pdf#page=16) | El SJ413 Q figura con batalla de 2.030 mm, vías de 1.210 y 1.220 mm, largo de 3.430 mm, ancho de 1.460 mm y alto de 1.680 mm. Los accesorios del carro pueden cambiar sus extremos. |
| [Santana SJ413, catálogo A00480](https://www.moerep.com/tienda/DescargarFichero?fichero=47_1987_Catalogo_de_Recambios_SJ413_-_00000A00480.pdf&id_fichero=47&nombre_fichero=1987_Catalogo_de_Recambios_SJ413_-_00000A00480) | 105 páginas de despiece seleccionadas para comparar motor, transmisión, ejes, electricidad, frenos, chapa e interior. Se separan las variantes J y V. |
| [Santana SJ413, edición de mayo de 2001](https://www.moerep.com/tienda/DescargarFichero?fichero=57_2001_Catalogo_de_Recambios_SJ413_-_00000A01563-01E.pdf&id_fichero=57&nombre_fichero=2001_Catalogo_de_Recambios_SJ413_-_00000A01563-01E) | 123 páginas indexadas por figura y código. Hay diferencias de motor, alimentación y equipamiento respecto al 84. |
| [Samurai Parts](https://samuraiparts.com/collections/samurai) | Comparaciones fotográficas de piezas de distintas versiones. Cada entrada local incluye la página de producto. |
| [Filtro de aire C 1980](https://www.mann-filter.com/uk-en/catalogue/search-results/product.html/c1980_mann-filter.html) | Ø exterior 184 mm, interior 118 mm, altura 120 mm. Comprobar caja y anclajes antes de adoptar estas cotas. |
| [Filtro de combustible WK 42/81](https://www.mann-filter.com/en/catalog/search-results/product.html/wk42/81_mann-filter.html) | Conexiones de 8 mm y altura 75 mm. Comparar el circuito con la variante de carburador. |

## Reproducción

Desde la raíz, con la conexión del taller a Blender configurada, se genera una copia dentro de la carpeta de trabajo. El script no sobrescribe la versión de partida. Las fotos de referencia se excluyen antes del guardado de R38.

```sh
mkdir -p .work
d=$(mktemp -d .work/r38.XXXXXXXX)
python3 model/lubrication/build.py "$d/crear.py"
scripts/blender-windows.sh "$d/crear.py" model/SJ413Q_1984_R37.blend "$d/candidato"
```

Con `--verify` al final del comando de Python, el candidato vuelve a exportar la geometría en un directorio temporal y devuelve sus huellas en `vehiculo.json`. Para reconstruir el despiece se usa el [procedimiento de R37](../parabrisas/README.md#reproducción) con la geometría de R38. La comparación de la entrega instalada se ejecuta con `shasum -a 256 -c docs/lubricacion/SHA256SUMS`, `pnpm check`, `pnpm offline` y `pnpm check:viewer`.
