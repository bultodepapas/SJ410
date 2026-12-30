import { BufferAttribute } from 'three'
import trace from './aletines.json' with { type: 'json' }
import { indexVehicle } from './pieces.js'
import { vehicleFinish } from './photography.js'

// Los retornos de chapa del banco ya incorporan el labio y la pestaña.
// Conservar los repetidores R41 y el alojamiento de combustible del R67.
const stock = new Set([
  'Front wing', 'Quarter panel', 'Flared wheel lip', 'Fender bead',
  'R16 / Flare rubber backing', 'Arch / folded edge', 'Arch / weld flange', 'Arch / push rivet',
])
function oldArch(piece) {
  return piece.group.userData.id === 'body' && (stock.has(piece.label.replace(/\.\d+$/, '')) ||
    /^R41 \/ (Allen|Inserto|Arandela|Cazoleta) (0[1-9]|1\d|2[0-8])$/.test(piece.label))
}

// Tras la simplificación hay caras sin etiqueta. Quitar sólo las conectadas
// exclusivamente a las piezas sustituidas. Los bordes compartidos se quedan.
function components(geometry, spans, removed) {
  const ids = geometry.index.array
  const roots = new Uint32Array(geometry.attributes.position.count)
  for (let i = 0; i < roots.length; i++) roots[i] = i
  function root(i) {
    while (roots[i] !== i) i = roots[i] = roots[roots[i]]
    return i
  }
  for (let i = 0; i < ids.length; i += 3) {
    const a = root(ids[i])
    roots[root(ids[i + 1])] = a
    roots[root(ids[i + 2])] = a
  }
  const owners = new Uint8Array(roots.length)
  for (const { piece, start, count } of spans) {
    if (!piece) continue
    const flag = removed.has(piece) ? 1 : 2
    for (let i = start; i < start + count; i += 3) owners[root(ids[i])] |= flag
  }
  return i => owners[root(ids[i])] === 1
}

// Sustitución permanente en el visor. La copia para electricidad conserva
// los índices originales. La selección sigue usando los tramos del modelo.
function replaceStock(index, removed) {
  const affected = new Set()
  for (const piece of removed) for (const batch of piece.batches) affected.add(batch)
  for (const batch of affected) {
    const { mesh, spans } = batch
    const geometry = mesh.geometry
    const old = geometry.index.array
    const skip = spans.some(span => !span.piece) && components(geometry, spans, removed)
    const next = new old.constructor(old.length)
    let n = 0
    batch.spans = []
    for (const { piece, start, count } of spans) {
      if (removed.has(piece)) continue
      const first = n
      if (piece) {
        next.set(old.subarray(start, start + count), n)
        n += count
      } else {
        for (let i = start; i < start + count; i += 3) {
          if (skip(i)) continue
          next[n++] = old[i]
          next[n++] = old[i + 1]
          next[n++] = old[i + 2]
        }
      }
      if (n > first) batch.spans.push({ piece, start: first, count: n - first })
    }
    if (n) {
      mesh.geometry = geometry.clone()
      mesh.geometry.setIndex(new BufferAttribute(next.slice(0, n), 1))
    } else {
      mesh.removeFromParent()
      index.batches.delete(mesh)
    }
  }
  for (const [id, piece] of index.objects) if (removed.has(piece)) index.objects.delete(id)
}

export function mountFlares(vehicle, scene) {
  const finish = vehicleFinish(scene)
  const extra = indexVehicle(scene, trace)
  const removed = new Set([...vehicle.index.objects.values()].filter(oldArch))
  if (removed.size !== 172 || extra?.objects.size !== 112) throw new Error('Índice de aletines incompatible')
  const body = vehicle.scene.children.find(group => group.userData.id === 'body')
  const [kit, drilled, plain] = scene.children[0].children
  const count = body.userData.parts - removed.size + 4
  replaceStock(vehicle.index, removed)
  vehicle.index.include(extra, new Map([['body', body]]), 'aletines')
  body.add(kit, drilled, plain)
  return options => {
    finish.apply(options)
    kit.visible = options.flares === 'on'
    drilled.visible = options.flares !== 'plain'
    plain.visible = !drilled.visible
    body.userData.parts = count + (kit.visible ? 104 : 0)
  }
}
