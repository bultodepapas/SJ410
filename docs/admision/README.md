# R39 · Admisión y filtro de aire

El [SJ413Q de 1984](../../model/SJ413Q_1984_R39.blend) abre armado en F31. La escena **R39 / 10 · Filtro de aire** permite inspeccionar el conjunto fuera del vano. En el visor se llega por **Internos → Filtro de aire**. La lectura junto al selector indica el desplazamiento del cartucho desde su asiento.

<img src="aire-121.png" alt="Render en Uranio con la tapa levantada, el cartucho sobre la cuba, los cierres abiertos y el manguito separado" width="440">

## Referencias y alcance

- **Unidad del propietario.** Las fotos disponibles dejan sin confirmar la caja instalada, sus soportes y el circuito de precalentamiento. R39 representa una variante de carburador. Las referencias de otros años sirven para comparar piezas.
- **Caja y procedimiento.** El [manual de taller del Samurai de 1986–87, páginas impresas 4-29 y 4-30](https://jdmfsm.info/Auto/Japan/Suzuki/Jimny/SJ%20Samurai%20Sierra%20Drover%20%281985-1994%29/1986-1987%20Samurai%20Service%20Manual/1986-1987%20Samurai%20Service%20Manual.pdf#page=144) muestra la orientación, la toma de aire, las grapas y la extracción. El [catálogo Santana, figura 25](https://www.moerep.com/tienda/DescargarFichero?fichero=56_2000_Catalogo_de_Recambios_SJ413_SJ419TD_SJ419D_-_00000A01303-03E.pdf&id_fichero=56&nombre_fichero=2000_Catalogo_de_Recambios_SJ413_SJ419TD___00000A01303-03E#page=73) y el [despiece SJ413Q-6 con carburador](https://partsouq.com/en/catalog/genuine/unit?c=Suzuki&cid=1744&q=&ssd=%24%2AKwFfa3oVKjoDWTUhPQFAUQcTMzQqW1RZWEpTSwwLDgMJLFpdAQ8RVRIcA18sWl4NAxMAAAAAWxjk_w%3D%3D%24&uid=67216&vid=0) identifican el elemento 13780-83000. El dibujo de la variante de inyección corresponde a otro montaje.
- **Medidas comerciales.** El [MANN-FILTER C 1980](https://www.mann-filter.com/uk-en/catalogue/search-results/product.html/c1980_mann-filter.html) da 184 mm de diámetro exterior, 118 mm de diámetro interior y 120 mm de altura. Las fotos de [Ashika](https://ashika.fr/produit/filtre-a-air-31/) y [Sakura](https://www.sakurafilter.com/products/sak001-a-1410) ayudan a interpretar la camisa interior, los fondos y las juntas.
- **Otras referencias.** El [catálogo en inglés](https://www.samuraiaventura.com/application/files/9215/6233/1935/manual-samurai-1.3_1.9TD_1.9D.pdf) y [Sekido](https://www.estanfi.com/wp-content/uploads/2021/07/13_sekido.pdf) amplían la consulta por pieza. Para refrigeración queda como candidato el [radiador SSA-34002](https://www.autopartssupply.com.au/manual-radiator-suit-suzuki-sierra-1.3ltr-g13a-4cy) de núcleo 375 × 378 × 22 mm. Hay que comparar soportes y orientación de las bocas antes de modificarlo. Las fotos y los PDF se consultan en el [archivo privado](../../references/README.md).

## Geometría y movimiento

En F31 de R38 la envolvente de la caja horizontal medía 335,8 × 180 × 180 mm. El cartucho antiguo medía 283 mm de largo y 148 mm de diámetro. El repuesto de referencia excedía incluso el diámetro exterior de la caja. En R39 el eje vertical pasa por X = 187 e Y = 406 mm. La pared recta deja 206 mm libres por dentro, con 11 mm radiales alrededor del cartucho. El manguito se apoya en el sombrerete del carburador y la toma fría llega a la pared de la cuba. Los dos cuellos se taladraron en las mallas.

Se sustituyeron 45 objetos por 38 mallas. El banco comparte 35 con el carro y omite la toma fría larga y sus dos aros. Se consideran desconectados el carburador y la toma fría. El recorrido ilustra la extracción en banco. El número de pliegues, las 672 perforaciones, las cuatro grapas, los perfiles, la posición de los apoyos y las distancias de desmontaje son decisiones de modelado.

| Fotograma | Posición del banco |
| --- | --- |
| 1 | Caja cerrada |
| 21 | Manguito retirado 80 mm |
| 45 | Cierres girados 112° |
| 85 | Tapa elevada 232 mm |
| 121 | Cartucho elevado 161 mm |
| 157, 197, 221, 241 | Retorno del cartucho, tapa, cierres y manguito |

## Verificación

- [Blender](datos/intake.json) comprobó volumen positivo y aristas con dos caras en las 38 mallas. En el vano se contrastaron con 29 vecinos de R38. Se detectó contacto en la unión del fuelle con el sombrerete. El sombrerete original conserva su geometría simplificada.
- En las 241 poses se comprobó el orden de apertura y el espacio vertical entre cartucho y tapa. Se probaron las grapas contra la cuba, el burlete y la tapa durante la liberación, el fuelle contra la tapa al retirarlo y el fondo inferior contra la cuba mientras se extrae. El [ensayo de Three.js](../../tests/air.test.js) compara posiciones y ángulos con las muestras de Blender y mide el cartucho en el GLB.
- [Despiece](datos/despiece-objetos.json) conserva los contactos iniciales entre sistemas sin añadir pares nuevos en el recorrido comprobado. Los 20 sistemas se separan por completo entre F172 y F332. El alcance excluye deformación de juntas, fuerza de los cierres, caudal, estanqueidad y accesibilidad con la caja instalada.
- La [copia reabierta](datos/SJ413Q_1984_R39.json) conserva F31. El [exportador](../../model/export.py) evalúa después F119 para medir el giro de puertas. Ese cambio de pose solo afecta a la sesión de exportación.

## Reproducción

Desde la raíz con Blender del taller configurado, usa una copia temporal de R38. El render opcional en Uranio recibe la biblioteca del banco.

```sh
mkdir -p .work
d=$(mktemp -d .work/r39.XXXXXXXX)
python3 model/air/build.py "$d/crear.py"
scripts/blender-windows.sh "$d/crear.py" model/SJ413Q_1984_R38.blend "$d/candidato"
scripts/blender-remote.sh model/air/render.py "$d/candidato/bench.blend" "$d/render"
mkdir -p "$d/.work"
cp -R "$d/candidato/raw" "$d/.work/raw"
```

Continúa con el bloque que empieza en `root="$PWD"` del [procedimiento del despiece](../parabrisas/README.md#reproducción). Para verificar la entrega local ejecuta `shasum -a 256 -c docs/admision/SHA256SUMS`, `pnpm check`, `pnpm offline`, `pnpm check:viewer` y `node scripts/check-public.mjs`.
