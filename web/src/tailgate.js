import { Vector3 } from 'three'

// La apertura se mide en el Blender armado. El grupo padre sigue disponible para el despiece.
export function rearOpening(group) {
  const { samples, lower, upper } = group.userData.opening
  const parts = []
  group.traverse(mesh => {
    if (!mesh.isMesh) return
    const role = mesh.material.userData.tailMotion
    if (role === 'fixed') return
    if (!['lower', 'upper', 'release'].includes(role)) throw new Error('Pieza del portón sin eje')
    // Las primitivas del GLB comparten un padre con escala de cuantización.
    const scale = mesh.parent.getWorldScale(new Vector3()).x
    const pivot = new Vector3(...(role === 'upper' ? upper : lower)).divideScalar(scale)
    parts.push({ mesh, role, scale, pivot })
  })
  let travel = 0
  return (fraction, closing = false) => {
    const time = Math.min(1, Math.max(0, fraction)) * (samples.length - 1)
    const index = Math.min(Math.floor(time), samples.length - 2)
    const [press, gate, hatch] = samples[index].map((v, i) =>
      v + (samples[index+1][i] - v) * (time-index))
    // Al cerrar, soltar el pulsador incluso si se invirtió el recorrido a mitad del gesto.
    travel = closing ? Math.min(travel, press) : press
    for (const {mesh, role, scale, pivot} of parts) {
      if (role === 'upper') mesh.rotation.z = hatch
      else mesh.rotation.y = gate
      mesh.position.copy(pivot).negate()
      if (role === 'release') mesh.position.z += travel / scale
      mesh.position.applyQuaternion(mesh.quaternion).add(pivot)
    }
  }
}
