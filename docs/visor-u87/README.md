# Visor del SJ413Q de 1984

Abre el [U87 con ballestas](https://sj410.vercel.app/) o [Confort D86](https://sj410.vercel.app/?suspension=d86). Para comparar el montaje en el mismo encuadre, entra en **Configurar → Equipamiento → Ver ejes**. Elige **Delantero** o **Trasero** y alterna entre **Original** y **Modificada**.

## Qué se muestra

- U87 incorpora los anclajes revisados, el nuevo travesaño delantero y el soporte con el espárrago libre. El GLB agrupa 10.627 objetos de Blender en 20 sistemas. Se pueden seleccionar 9.771 objetos individualmente. El banco de aletines aporta las extensiones y permite alternar los paneles perforados y lisos.
- La variante D86 se carga a demanda. Cambia los conjuntos de ejes, bastidor, transmisión, dirección y combustible con escape, y adapta piezas de frenos, piso y columna. Conserva la presentación exterior del U87. Los 435 componentes nuevos de D86 se exportan en las coordenadas de reposo de sus mallas. Los cuatro resortes son independientes.
- La variante muestra el escape del diseño D86. Si se conserva el recorrido del escape observado en el U87, la torre trasera izquierda presenta una interferencia pendiente de resolver. La simulación de pista es ilustrativa. Las curvas de amortiguación siguen siendo estimaciones. Consulta el [ensayo de vibración](../../web/ensayo-suspension.md).

## Archivos y pruebas

Los editables de taller y las fotografías permanecen locales. [vehiculo.json](vehiculo.json) registra los dos archivos de partida y sus huellas. [sistemas.json](sistemas.json) asigna cada objeto del U87 a su sistema antes de simplificar la malla. [SHA256SUMS](SHA256SUMS) identifica los modelos web, índices y mapa de iluminación.

En el taller, exporta cada editable en F31 en una carpeta temporal independiente. Usa `scripts/taller/blender` con `model/export.py` para U87 y `model/export-suspension.py` para D86. El segundo lee el inventario de U87. En cada carpeta empaqueta con `node /ruta/al/repo/model/pack.mjs --trace` y genera el índice con una copia de `scripts/piece-index.mjs`. Instala los pares como `sj413q.glb` y `pieces.json`, y `espirales.glb` y `espirales.json`. Regenera la iluminación con `node scripts/bake-sky.mjs` y las cinco miniaturas con `pnpm views`.

Para comprobar la entrega pública, ejecuta `sha256sum -c docs/visor-u87/SHA256SUMS`, `pnpm check` y `pnpm build` desde la raíz. Los informes de R67 corresponden a la versión histórica.
