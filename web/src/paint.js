// Muestras ilustrativas en sRGB. La primera restaura el color lineal del GLB.
export const paints = [
  { name: 'Negro ónix', hex: '#161b22' },
  { name: 'Marfil', hex: '#eee6cd' },
  { name: 'Arena', hex: '#c89d64' },
  { name: 'Verde oliva', hex: '#66734b' },
  { name: 'Azul sierra', hex: '#306990' },
  { name: 'Rojo óxido', hex: '#b73624' },
]

const graphite = { name: 'Grafito', hex: '#353b40' }
const bronze = { name: 'Bronce', hex: '#b88751' }
const titanium = { name: 'Titanio', hex: '#888c90' }
const midnight = { name: 'Negro carbón', hex: '#17191c' }
const copper = { name: 'Cobre', hex: '#b9633e' }
const leather = { name: 'Coñac', hex: '#b66c37' }
const burgundy = { name: 'Borgoña', hex: '#782736' }
export const piping = {
  label: 'Ribetes', base: '#ba161f',
  colors: [midnight, paints[1], leather, { name: 'Carmín', hex: '#ba161f' }, paints[3], paints[4]],
}
export const paintTargets = {
  paint: { label: 'Carrocería', base: paints[0].hex, colors: paints },
  rims: { label: 'Rines', base: '#62666b', colors: [midnight, titanium, bronze,
    { name: 'Oro viejo', hex: '#d9b35e' }, paints[1], copper] },
  roof: { label: 'Techo', base: '#1a1c1f', colors: [graphite, paints[1], paints[2],
    { name: 'Verde pino', hex: '#264e43' }, { name: 'Azul noche', hex: '#193349' }, paints[5]] },
  flareColor: { label: 'Aletines', base: '#292d32', colors: [midnight, paints[1], paints[2], paints[3], titanium, paints[5]] },
  bumper: { label: 'Defensas', base: '#1d1e20', colors: [midnight, graphite, titanium, bronze, paints[3], copper] },
  seats: { label: 'Asientos', base: '#282626', colors: [midnight, { name: 'Lino', hex: '#e0cdb0' },
    leather, burgundy, { name: 'Verde bosque', hex: '#34544a' }, { name: 'Azul índigo', hex: '#314562' }] },
}

export const metals = {
  cromo: { name: 'Cromo', hex: '#c5c9ce' },
  inox: { name: 'Acero inoxidable', hex: '#b6b4ae' },
}

// R15 identifica la chapa, incluidos los dos paneles móviles del portón.
// El esmalte R32 de las bisagras y la fibra del techo tienen acabado propio.
export const body = 'R15 / Onyx body'

// La inspección puede mostrar copias resaltadas por pieza o por sistema.
// Conservar su emisión, los grupos de caras y los bordes de corte.
export function syncPaint(mesh, material) {
  if (mesh.material === material) return
  const visible = Array.isArray(mesh.material) ? mesh.material : [mesh.material]
  for (const current of visible) {
    if (current.name === material.name) current.color.copy(material.color)
  }
}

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

      syncPaint(mesh, material)
    }
  }
}
