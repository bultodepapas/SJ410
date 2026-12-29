import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { vehicleFinish } from '../web/src/photography.js'
import { Color } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { bodyPaint, paints } from '../web/src/paint.js'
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
