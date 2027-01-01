import trace from './espirales.json' with { type: 'json' }
import { indexVehicle } from './pieces.js'
import { sectionEdges } from './section.js'

// Cada exportación tiene su propia URL. El HTML portátil ya incluye el GLB.
export function suspensionAsset(embedded) {
  const path = 'model/espirales.glb'
  return embedded[path] || './' + path + '?v=' + trace.sha256
}

// Las ramas D86 se cuelgan de las raíces animadas de U87. El bastidor, la dirección,
// los ejes, la transmisión y el escape se intercambian como conjuntos.
export function mountSuspension(vehicle, extraScene) {
  const extra = indexVehicle(extraScene, trace)
  const roots = new Map(vehicle.scene.children.map(group => [group.userData.id, group]))
  if (!extra || !vehicle.index || extraScene.children.length !== Object.keys(trace.branches).length ||
      extraScene.children.some(g => g.userData.revision !== 'D86' || !roots.has(g.userData.id))) {
    throw new Error('El índice de suspensión no corresponde a Confort D86')
  }

  const branches = extraScene.children.map(group => {
    const { id, swap, parts, replaced } = group.userData
    const root = roots.get(id)
    const baseline = root.userData.parts
    return { group, root, stock: swap ? root.children[0] : null, baseline, delta: parts - replaced }
  })
  const labels = new Set([...extra.objects.values()].filter(p => !p.group.userData.swap).map(p => p.label))
  const replaced = [...vehicle.index.objects.values()].filter(p => labels.has(p.label))
  extraScene.traverse(mesh => { if (mesh.isMesh) sectionEdges(mesh.material) })
  vehicle.index.include(extra, roots, 'd86')
  for (const { group, root } of branches) {
    group.visible = false
    root.add(group)
  }

  return (coils, excluded) => {
    for (const { group, root, stock, baseline, delta } of branches) {
      if (stock) stock.visible = !coils
      group.visible = coils
      // La carrocería mantiene su propio recuento dinámico de aletines.
      if (delta) root.userData.parts = baseline + (coils ? delta : 0)
    }
    if (coils) for (const piece of replaced) excluded.add(piece)
  }
}
