import trace from './pieces.json' with { type: 'json' }

// Un objeto de Blender puede aportar varios tramos de caras a varios materiales.
// El 0 señala caras de procedencia ambigua. Permanecen en su sistema.
export function indexVehicle(scene) {
  const batches = new Map(), objects = new Map()
  for (const group of scene.children) {
    for (const [i, branch] of group.children.entries()) {
      const meshes = branch.isMesh ? [branch] : branch.children
      const lists = trace.branches[i ? branch.name : group.userData.id]
      // Una exportación nueva sin traza válida aún admite seleccionar sistemas.
      if (!lists || lists.length !== meshes.length) return null
      for (const [j, mesh] of meshes.entries()) {
        const runs = lists[j]
        const batch = { mesh, material: mesh.material, spans: [] }
        batches.set(mesh, batch)
        let start = 0
        for (let k = 0; k < runs.length; k += 2) {
          const id = runs[k], count = runs[k+1] * 3
          if (id && !objects.has(id)) objects.set(id, { label: trace.objects[id], group, batches: new Set() })
          const piece = objects.get(id)
          piece?.batches.add(batch)
          batch.spans.push({ start, count, piece })
          start += count
        }
        if (start !== mesh.geometry.index.count) return null
      }
    }
  }
  return {
    objects,
    find({ object, faceIndex }) {
      return batches.get(object)?.spans.find(span => faceIndex * 3 < span.start + span.count)?.piece
    },
  }
}

function highlight(material) {
  const copy = material.clone()
  copy.onBeforeCompile = material.onBeforeCompile
  copy.customProgramCacheKey = material.customProgramCacheKey
  copy.emissive.setHex(0xd83223)
  copy.emissiveIntensity = .47
  return copy
}

// Los grupos de dibujo también los respeta Raycaster. Se fusionan tramos
// consecutivos para no convertir los miles de piezas en miles de llamadas.
function redraw({ mesh, material, spans }, hidden, selected, tint) {
  const geometry = mesh.geometry
  geometry.clearGroups()
  let last
  for (const { piece, start, count } of spans) {
    if (hidden.has(piece)) continue
    const index = selected && piece === selected ? 1 : 0
    if (last && last.materialIndex === index && last.start + last.count === start) last.count += count
    else {
      geometry.addGroup(start, count, index)
      last = geometry.groups.at(-1)
    }
  }
  if (last?.count === geometry.index.count && last.materialIndex === 0) {
    geometry.clearGroups()
    mesh.material = material
  } else {
    mesh.material = selected ? [material, tint(material)] : [material]
  }
}

export function inspection(groups, vehicle) {
  const hidden = new Set(), tints = new Map(), originals = new Map()
  const pieces = new Map(groups.map(g => [g, new Set()]))
  if (vehicle) {
    for (const piece of vehicle.objects.values()) pieces.get(piece.group).add(piece)
  } else {
    for (const [group, items] of pieces) {
      if (group.meshes) group.meshes.forEach(m => items.add(m))
      else group.traverse(m => { if (m.isMesh) items.add(m) })
    }
  }
  let selected
  function tint(material) {
    if (!tints.has(material)) tints.set(material, highlight(material))
    return tints.get(material)
  }
  function update(piece) {
    if (piece.batches) {
      for (const batch of piece.batches) redraw(batch, hidden, selected, tint)
    } else {
      piece.visible = !hidden.has(piece)
    }
  }
  function clear() {
    if (!selected) return
    const previous = selected
    selected = null
    if (previous.batches) update(previous)
    for (const [mesh, material] of originals) mesh.material = material
    originals.clear()
    for (const copy of tints.values()) copy.dispose()
    tints.clear()
  }
  function restore(piece) {
    hidden.delete(piece)
    update(piece)
  }
  return {
    hidden,
    clear,
    select(hit, group, individual) {
      clear()
      const piece = individual ? hit.object : vehicle?.find(hit)
      selected = piece ?? group
      if (piece?.batches) update(piece)
      else if (piece || !vehicle) {
        selected.traverse(mesh => {
          if (!mesh.isMesh) return
          originals.set(mesh, mesh.material)
          mesh.material = tint(mesh.material)
        })
      }
      return piece
    },
    canHide(group) {
      for (const item of pieces.get(group)) if (item !== selected && !hidden.has(item)) return true
      return false
    },
    hide() {
      const piece = selected
      clear()
      hidden.add(piece)
      update(piece)
    },
    undo() {
      const piece = [...hidden].at(-1)
      if (!piece) return
      const group = piece.group ?? groups.find(g => pieces.get(g).has(piece))
      if (!group.visible) group.visible = true
      restore(piece)
      for (const item of hidden) if (pieces.get(group).has(item)) update(item)
    },
    refresh(group) {
      for (const item of hidden) if (pieces.get(group).has(item)) update(item)
    },
    reset() {
      clear()
      for (const item of hidden) restore(item)
    },
  }
}
