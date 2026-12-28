# Reconstrucción de R35

[Resultados y límites](README.md) · [Auditoría histórica de R34](../auditoria/README.md)

Desde la raíz del proyecto, con Python 3.12, Node 24, pnpm 11 y Blender 5.3.0. El [ejecutor para Windows](../../scripts/blender-windows.sh) usa el alias de SSH del homelab. Carga una copia temporal y desactiva la ejecución automática de scripts. Hacer las conversiones de la escena principal de una en una. El archivo incluye referencias privadas del vehículo.

## Carro completo

```sh
set -e
pnpm install --frozen-lockfile
shasum -a 256 -c references/SHA256SUMS
mkdir -p .work
work=$(mktemp -d "$PWD/.work/r35.XXXXXXXX")
cp references/R34/SJ413Q_R34.blend "$work/entrada.blend"
python3 model/repair/build.py "$work/crear.py" full
scripts/blender-windows.sh "$work/crear.py" "$work/entrada.blend" "$work/model"
carro="$work/model/SJ413Q_1984_R35.blend"
scripts/blender-windows.sh model/repair/check_motion.py "$carro" "$work/medidas"
scripts/blender-windows.sh model/repair/check_accessories.py "$carro" "$work/medidas"
scripts/blender-windows.sh model/repair/preview.py "$carro" "$work/vistas"
cat model/repair/bevel.py model/repair/test_bevel.py > "$work/engrane.py"
scripts/blender-windows.sh "$work/engrane.py" references/R34/SJ413Q_R34_Parts.blend "$work/medidas"
```

[build.py](../../model/repair/build.py) reúne los módulos locales en el único script que transfiere el ejecutor. El modo `full` crea la copia, la reabre y escribe `r35.json`. El modo `test` trabaja en memoria sobre R34 y omite accesorios y escenas de presentación. El modo `verify` espera la copia R35 y ejecuta el banco de mecanismos sin guardarla. El ensayo de engrane construye sus propias mallas y utiliza el archivo pequeño como sesión de Blender. Los [cortes originales](../auditoria/cortes.svg) se conservan como antecedentes.

Con Blender local se puede sustituir cada llamada del ejecutor por esta forma, usando el archivo de entrada, script y carpeta de salida correspondientes. Crear antes la carpeta de salida.

```sh
blender -b -t 4 --factory-startup --offline-mode --disable-autoexec --disable-depsgraph-on-file-load "$work/entrada.blend" --python-exit-code 1 -P "$work/crear.py" -- "$work/model"
```

## Visor y despiece

Estos pasos dejan los candidatos dentro del directorio de trabajo. La raíz de datos del empaquetador es el directorio desde el que se invoca.

```sh
root=$PWD
mkdir -p "$work/web/public/model"
scripts/blender-windows.sh model/export.py "$carro" "$work/.work/raw"
scripts/blender-windows.sh model/internals.py "$carro" "$work/internos"
cp "$work/internos/internals.glb" "$work/web/public/model/"
(cd "$work" && node "$root/model/pack.mjs" && node "$root/scripts/assembly-input.mjs")
scripts/blender-windows.sh model/assembly.py "$work/.work/sj413q.glb.gz" "$work/model"
```

La [clasificación](../../model/export.py) genera `systems.json`. Cada nombre de Blender se relaciona con su sistema o con una rama móvil de los frenos. Las tres ramas siguen siendo hijas del mismo sistema. Las [rutas](../../web/src/explosion.js) se usan en el visor y en la preparación de la escena de Blender. [internals.py](../../model/internals.py) enlaza los objetos internos y sus ancestros en un banco temporal para exportar los canales de movimiento.

## Herrajes y verificación final

Usar el [procedimiento de herrajes](herrajes.md) para generar la escena y el GLB de la puerta izquierda. Comprobar los candidatos antes de sustituir los archivos entregados. Mantener copias de las ediciones manuales. Para repetir las comprobaciones sobre los derivados actuales del repositorio, ejecutar lo siguiente.

```sh
pnpm views
pnpm check
pnpm offline
pnpm check:viewer
```

Las miniaturas y la prueba del visor usan Chrome. La prueba abre `SJ413Q.html` con las peticiones HTTP bloqueadas. El HTML se reconstruye localmente y queda fuera de Git. Las pruebas de Node verifican los GLB y los registros guardados. Al cambiar una malla o un movimiento hay que volver a medir en Blender antes de actualizar los registros.

La auditoría original corresponde al estado anterior a R35. Para comprobar sus huellas históricas se necesita la revisión `9ab4b3e`, que contiene los scripts de auditoría y los activos de `af94743`.
