import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { vehicleFinish } from '../web/src/photography.js'
import { finishTrim } from '../web/src/trim.js'
import { original } from '../web/src/configuration.js'
import { mountFlares } from '../web/src/flares.js'
import { Color } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { body, bodyPaint, paints } from '../web/src/paint.js'
import { indexVehicle, inspection } from '../web/src/pieces.js'
import { sectionEdges } from '../web/src/section.js'
import { offsetAt } from '../web/src/explosion.js'

async function car() {
  const data = await readFile(new URL('../web/public/model/sj413q.glb', import.meta.url))
  const { scene } = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
    .parseAsync(data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength), '')
  vehicleFinish(scene)
  return scene
}

test('pintar accesorios conserva los metales de detalle, las luces, la antena y el color original', async () => {
  const scene = await car()
  const trim = finishTrim(scene)
  const data = await readFile(new URL('../web/public/model/aletines.glb', import.meta.url))
  const extra = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
    .parseAsync(data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength), '')
  const vehicle = { scene, index: indexVehicle(scene) }
  const flares = mountFlares(vehicle, extra.scene)
  const snapshot = new Map()
  scene.traverse(m => { if (m.isMesh) snapshot.set(m, m.material.color.clone()) })
  function changed(options) {
    trim(options)
    flares(options)
    return [...snapshot].filter(([m, base]) => !base.equals(m.material.color)).map(([m]) => m)
  }
  const colors = { ...original, rims: '#b88751', flareColor: '#152835', roof: '#eee6cd', finish: 'cromo' }
  const tinted = changed(colors)
  const count = name => tinted.filter(m => m.material.name === name).length
  assert.equal(count('R20 / Turned aluminium'), 5)
  assert.equal(count('R20 / Smoked graphite casting'), 5)
  assert.equal(count('R20 / Polished alloy edge'), 0)
  assert.equal(count('R25 / Satin graphite gelcoat'), 1)
  assert.equal(count('A45 / Fibra de vidrio · grafito granulado'), 1)
  assert.equal(count('R30 / Guard powder coat'), 1)
  assert.equal(count('R25 / Bumper / pebble grain'), 1)
  assert.equal(count('R15 / Textured guard'), 2)
  assert.ok(!tinted.some(m => m.parent.name === 'body_screen' || m.material.userData.lamp ||
    m.material.name.startsWith('R19 /') || m.material.name === body))
  const shell = tinted.find(m => m.material.name === 'A45 / Fibra de vidrio · grafito granulado')
  const pieces = inspection(scene.children, vehicle.index)
  pieces.select({ object: shell, faceIndex: 0 }, scene.getObjectByName('body'), false)
  flares({ ...colors, flareColor: '#cc8833' })
  assert.ok(shell.material.every(m => m.color.getHexString() === 'cc8833'))
  pieces.clear()
  assert.deepEqual(changed(original), [])
})

test('la pintura solo cambia la chapa y restaura el negro lineal exacto tras el despiece', async () => {
  const scene = await car()
  const paint = bodyPaint(scene)
  const before = new Map()
  for (const group of scene.children) group.traverse(mesh => {
    if (!mesh.isMesh) return
    const { material } = mesh
    sectionEdges(material)
    before.set(mesh, { material, color: material.color.clone(), compile: material.onBeforeCompile })
  })
  for (const t of [0, .65, 1, 0]) {
    for (const group of scene.children) group.position.fromArray(offsetAt(group.userData.id, t))
    const moved = []
    for (const { hex } of [...paints.slice(1), { hex: '#ed452a' }, paints[0]]) {
      paint(hex)
      const custom = hex !== paints[0].hex
      const tinted = new Color(hex)
      for (const [mesh, { material, color, compile }] of before) {
        assert.equal(mesh.material, material)
        assert.equal(material.onBeforeCompile, compile)
        const panel = material.name === 'R15 / Onyx body'
        if (panel) assert.ok(material.isMeshPhysicalMaterial && material.clearcoat > .8)
        if (panel && !custom) moved.push(mesh.parent.parent.userData.id)
        assert.ok(material.color.equals(panel && custom ? tinted : color), material.name)
      }
    }
    assert.deepEqual(moved.sort(), ['body','body','front','hood','left','right','roof','tail','tail'])
  }
})

test('cambiar el tono conserva la selección y las caras ocultas de una pieza con varios acabados', async () => {
  const scene = await car()
  const paint = bodyPaint(scene)
  const vehicle = indexVehicle(scene)
  const pieces = inspection(scene.children, vehicle)
  const piece = [...vehicle.objects.values()].find(p => p.label === 'R27 / Frame / hollow sill')
  const batches = [...piece.batches]
  const panel = batches.find(b => b.material.name === 'R15 / Onyx body')
  const inner = batches.find(b => b.material.name === 'R26 / Cab interior paint')
  const inside = inner.material.color.clone()
  const original = panel.material.color.clone()
  const faceIndex = panel.spans.find(s => s.piece === piece).start / 3
  pieces.select({ object: panel.mesh, faceIndex }, piece.group, false)
  const highlight = panel.mesh.material[1]
  const emission = highlight.emissive.clone()
  paint('#3091ce')
  assert.equal(highlight.color.getHex(), 0x3091ce)
  assert.ok(highlight.emissive.equals(emission))
  assert.ok(inner.mesh.material[1].color.equals(inside))
  pieces.hide()
  const groups = structuredClone(panel.mesh.geometry.groups)
  paint('#af5310')
  assert.deepEqual(panel.mesh.geometry.groups, groups)
  pieces.undo()
  assert.equal(panel.mesh.material.color.getHex(), 0xaf5310)
  assert.ok(inner.mesh.material.color.equals(inside))
  const systems = inspection(scene.children)
  systems.select({ object: panel.mesh, faceIndex }, piece.group, false)
  assert.notEqual(panel.mesh.material, panel.material)
  paint()
  assert.ok(panel.material.color.equals(original))
  assert.ok(panel.mesh.material.color.equals(original))
  systems.clear()
  assert.ok(panel.mesh.material.color.equals(original))
})

test('la tapicería y los ribetes cambian por separado en ambas filas y se restauran sin tocar los herrajes', async () => {
  const scene = await car()
  const apply = finishTrim(scene)
  const index = indexVehicle(scene)
  const originalColors = new Map()
  scene.traverse(mesh => { if (mesh.isMesh) originalColors.set(mesh, mesh.material.color.clone()) })
  const changed = () => [...originalColors].filter(([mesh, base]) => !mesh.material.color.equals(base)).map(([mesh]) => mesh)
  apply({ ...original, seats: '#b66c37' })
  const seats = changed()
  assert.equal(seats.length, 2)
  const labels = seats.flatMap(mesh => index.batches.get(mesh).spans.map(span => span.piece.label.replace(/\.\d+$/, '')))
  assert.deepEqual(new Set(labels), new Set(['Seat base', 'Backrest', 'Head restraint', 'Rear bench', 'Rear backrest']))
  for (const mesh of seats) assert.equal(mesh.material.color.getHexString(), 'b66c37')
  apply({ ...original, piping: '#eee6cd' })
  assert.deepEqual(changed().map(m => m.material.name).sort(), ['SJ · Vivo grafito', 'SJ · Vivo grafito', 'SJ · Vivo rojo carmín'])
  const pieces = inspection(scene.children, index)
  pieces.select({ object: seats[0], faceIndex: 0 }, scene.getObjectByName('cabin'), false)
  apply({ ...original, seats: '#782736', piping: '#eee6cd' })
  assert.ok(seats[0].material.every(m => m.color.getHexString() === '782736'))
  pieces.clear()
  assert.equal(changed().length, 5)
  apply(original)
  assert.deepEqual(changed(), [])
})

test('polarizar cambia los cinco lotes de vidrio sin tocar espejos, ópticas ni tapicería', async () => {
  const data = await readFile(new URL('../web/public/model/sj413q.glb', import.meta.url))
  const { scene } = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
    .parseAsync(data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength), '')
  const finish = vehicleFinish(scene)
  const index = indexVehicle(scene)
  const pieces = inspection(scene.children, index)
  const before = new Map()
  scene.traverse(m => {
    if (m.isMesh) before.set(m, { color: m.material.color.clone(), opacity: m.material.opacity })
  })
  const changed = () => [...before].filter(([mesh, base]) =>
    !mesh.material.color.equals(base.color) || mesh.material.opacity !== base.opacity).map(([mesh]) => mesh)
  finish.apply({ ...original, sideGlass: 37 })
  const doors = changed()
  assert.equal(doors.length, 2)
  assert.ok(doors.every(m => m.material.name.startsWith('R22 / Drop glass') && m.material.opacity === .37))
  pieces.select({ object: doors[0], faceIndex: 0 }, doors[0].parent, false)
  finish.apply({ ...original, windshield: 0, sideGlass: 50, rearGlass: 100, tint: '#ac7144' })
  assert.ok(doors[0].material.every(m => m.opacity === .5 && m.color.r > m.color.b))
  pieces.clear()
  assert.equal(changed().length, 5)
  for (const mesh of changed()) {
    const m = mesh.material
    assert.match(m.name, /^R22 \/ (Laminated|Drop glass|Quarter|Tailgate)/)
    assert.equal(m.opacity, m.name.includes('Laminated') ? .035 : doors.includes(mesh) ? .5 : .975)
    assert.ok(m.transparent && !m.depthWrite && m.color.r > m.color.b)
  }
  finish.apply(original)
  assert.deepEqual(changed(), [])
})
