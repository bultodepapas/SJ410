// Muestras ilustrativas en sRGB. La primera restaura el color lineal del GLB.
export const paints = [
  { name: 'Negro ónix', hex: '#161b22' },
  { name: 'Marfil', hex: '#eee6cd' },
  { name: 'Arena', hex: '#c89d64' },
  { name: 'Verde oliva', hex: '#66734b' },
  { name: 'Azul sierra', hex: '#306990' },
  { name: 'Rojo óxido', hex: '#b73624' },
]

// R15 identifica la chapa, incluidos los dos paneles móviles del portón.
// El esmalte R32 de las bisagras y la fibra del techo tienen acabado propio.
export const body = 'R15 / Onyx body'

export function bodyPaint(scene) {
  const panels = []
  scene.traverse(mesh => {
    if (mesh.isMesh && mesh.material.name === body) {
      const material = mesh.material
      panels.push({ mesh, material, original: material.color.clone() })
    }
  })

  return (hex = paints[0].hex) => {
    if (typeof hex !== 'string' || !/^#[0-9a-f]{6}$/i.test(hex)) return
    const restore = hex.toLowerCase() === paints[0].hex
    for (const { mesh, material, original } of panels) {
      if (restore) material.color.copy(original)
      else material.color.set(hex)

      // La inspección puede mostrar copias resaltadas por pieza o por sistema.
      // Conservar su emisión, los grupos de caras y los bordes de corte.
      if (mesh.material === material) continue
      const visible = Array.isArray(mesh.material) ? mesh.material : [mesh.material]
      for (const current of visible) {
        if (current.name === body) current.color.copy(material.color)
      }
    }
  }
}
