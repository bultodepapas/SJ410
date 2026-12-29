import trace from './espirales.json' with { type: 'json' }
import { indexVehicle } from './pieces.js'
import { sectionEdges } from './section.js'

// Los dos montajes se cuelgan de las mismas raíces animadas en metros.
// Al alternar se conserva la postura del carro, incluso a mitad del despiece.
export function mountSuspension(vehicle, extraScene) {
  const extra = indexVehicle(extraScene, trace)
  if (!extra || !vehicle.index) throw new Error('El índice de suspensión no corresponde al modelo')
  const roots = new Map(vehicle.scene.children.map(group => [group.userData.id, group]))
  const axles = roots.get('axles')
  const stock = axles.children[0]
  const baseline = axles.userData.parts
  const alternative = extraScene.children.find(g => g.userData.id === 'axles').userData.parts
  const lines = new Set([...extra.objects.values()]
    .filter(p => p.group.userData.id !== 'axles').map(p => p.label))
  const replaced = [...vehicle.index.objects.values()].filter(p => lines.has(p.label))
  const branches = [...extraScene.children]
  extraScene.traverse(mesh => { if (mesh.isMesh) sectionEdges(mesh.material) })
  vehicle.index.include(extra, roots)
  for (const group of branches) {
    group.visible = false
    roots.get(group.userData.id).add(group)
  }

  return (coils, excluded) => {
    stock.visible = !coils
    axles.userData.parts = coils ? alternative : baseline
    for (const group of branches) group.visible = coils
    if (coils) for (const piece of replaced) excluded.add(piece)
  }
}
