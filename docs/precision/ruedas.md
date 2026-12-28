# Fijaciones de las cuatro ruedas

En [Blender R36](../../model/SJ413Q_1984_R36.blend), elegir **07 · Tuerca de rueda**. En la web, elegir **Internos → Tuerca de rueda**. El banco comparte las seis mallas del primer punto de fijación delantero izquierdo con la escena completa. El carro sigue armado mientras se estudia la extracción en la escena 07.

![Tuerca retirada en F261](vistas/tuerca-261.png)

## Qué muestran las fotos

La [foto lateral P11](../../references/R34/SJ413Q_R34_Inspection.html) del propietario confirma los seis pares de brazos del rin y la tapa con el emblema. Se revisaron además los cuatro recortes incorporados en Blender en las cámaras de los estudios R20. Los recortes 02 y 03 muestran la tapa oscura con emblema. El 04 tiene el cubo expuesto y permite distinguir las cinco fijaciones principales de los tornillos del cubo. Se conservó la configuración de P11 en el vehículo. La foto en perspectiva no determina ni el diámetro del círculo de espárragos ni las medidas de la rosca.

| Parámetro en R36 | Procedencia y decisión |
| --- | --- |
| 5 fijaciones por rueda sobre un círculo de 139,7 mm | Centros que ya tenía el rin R20. La medida procede de Blender. Se mantuvieron la orientación de cada rueda, la válvula, las tapas y el neumático. El repuesto del portón queda fuera de este ensayo. |
| Espárrago delantero M12 × 1,25 con longitud bajo cabeza de 38 mm | [Ficha y foto del repuesto Suzuki 09119-12005](https://lowrangeoffroad.com/suzuki/suzuki-samurai-front-wheel-stud.html) para Samurai 1986–1995. Se tomaron como referencia el estriado de 12,24 mm de diámetro y el comienzo de la rosca a unos 13,5 mm de la cabeza. El número de estrías es ilustrativo. |
| Espárrago trasero M12 × 1,25 con 51 mm bajo cabeza | Se conserva la longitud de trabajo del modelo. El [espárrago trasero de 34 mm](https://trail-gear.com/brands/1986-1988-suzuki-samurai-rear-wheel-stud.html) para Samurai 1986–1988 sugiere un cuello de 12,09 mm sin estriar. El tambor modelado tiene 23 mm entre las caras de apoyo en este radio. Con 34 mm el extremo llegaría a solo 11 mm de la cara exterior del tambor, antes de la primera espira útil de la tuerca. Confirmar tambor, espárrago y rin como conjunto. |
| Tuerca abierta, 19 mm entre caras, asiento de 60° | El [equivalente Febi para 09140-12041](https://www.partsinmotion.co.uk/car-parts/transmission/wheel/febi-wheel-nut-33927-detail) y el [recambio para SJ410/SJ413](https://www.thompsonsltd.co.uk/product/NS102B-Closed-End-Wheel-Nut-Suzuki-Samurai-SJ410SJ413/AIP_NS102B_10820) orientan la rosca y el asiento. El segundo es cerrado. El extremo abierto en el modelo, la copa y los chaflanes son hipótesis. El [catálogo de ruedas del Samurai](https://myauto.it/parts/upload/parts/my2001_00000a01563-02i_1.3-petrol.pdf#page=83) distingue fijaciones según el rin. |

## Cambios de geometría

Antes las bridas delanteras eran macizas en la posición de los espárragos. El extremo del espárrago y el cuerpo cilíndrico se superponían. La tuerca no tenía taladro roscado, y el collar se cruzaba con la pared del rin. El [generador](../../model/precision/wheels.py) abre cinco pasos por brida, reutiliza los pasos del tambor trasero y sustituye los seis elementos de cada fijación. Se conservan los nombres originales para facilitar la búsqueda. El objeto `Stud shoulder` representa ahora la cabeza interior. La rosca exterior se prolonga por `Stud tip`. La copa apoya en el escalón de la llanta. La tuerca y el cono se mueven juntos.

Se usaron 36 divisiones angulares para las roscas y 144 para el asiento. El perfil es helicoidal con mesetas y alivio de entrada y salida. La diferencia radial nominal de 0,175 mm entre perfiles y el alivio de 0,003 mm del cono mantienen separadas sus facetas. Son elecciones de representación. La copa no demuestra la presencia de un inserto separado en el rin real.

## Pruebas

[Registro de Blender](datos/ruedas.json) · [Verificador](../../model/precision/check_wheels.py) · [Prueba de Three.js](../../tests/precision.test.js)

- **Montaje en F31.** Se verificó un paso libre en el eje de cada una de las 20 fijaciones. Se midió la distancia axial de apoyo de cabeza y copa en cuatro puntos por cara, con un error máximo absoluto de 0,000118 mm. En los demás pares de fijación frente a brida y rin no se detectaron cruces de triángulos. Las diez mallas de fijación y brida revisadas no presentaron aristas abiertas ni caras degeneradas según los umbrales de la prueba.
- **Giro del vehículo.** Se compararon los ejes en 18 poses, entre ellas dirección, curva 2H, compresión y articulación. No se detectó deriva de las seis piezas de cada fijación respecto al espárrago.
- **Banco delantero izquierdo.** En [F1](vistas/tuerca-1.png) la tuerca está en el asiento. En [F133](vistas/tuerca-133.png) ha subido 12,5 mm en diez vueltas. En F253 ha completado veinte vueltas y 25 mm. Se aparta otros 6 mm sin giro hasta F261 y vuelve por la misma ruta hasta F509. Permaneció en reposo hasta F521. Se midieron 2.081 estados a intervalos de un cuarto de fotograma, con error de avance inferior a 0,000004 mm en el tramo helicoidal. La comprobación de cruces entre cada pieza móvil y las cuatro fijas dio cero en los 1.041 estados de ida.
- **Visor.** Las 2.081 muestras del [GLB del banco](../../web/public/model/thread.glb) conservan el giro y el desplazamiento con un error axial máximo de 0,000012 mm frente a la trayectoria prevista. La lectura visible se toma de la transformación animada. El carro general usa mallas simplificadas y una vista estática de estas fijaciones.

Las pequeñas diferencias numéricas indican concordancia entre mallas y trayectorias. La fabricación, el ajuste a presión, el contacto bajo carga y el par de apriete quedan fuera de la simulación.
