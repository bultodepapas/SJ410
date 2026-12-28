import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { Box3 } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { offsetAt, relativeOffsetAt, stroke } from '../web/src/explosion.js'

const data = await readFile(new URL('../web/public/model/sj413q.glb', import.meta.url))
const { scene } = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(
  data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength), '')
scene.updateMatrixWorld(true)
const parts = obj => {
  const relative = obj.name.startsWith('brakes_') ? obj.name : null
  const { min, max } = new Box3().setFromObject(obj, true)
  return { relative, lo: min.toArray(), hi: max.toArray() }
}
const systems = scene.children.map(obj => ({
  id: obj.userData.id, end: obj.userData.offset, parts: obj.children.map(parts),
}))

test('las tres conducciones se apartan y vuelven con el grupo de frenos', () => {
  const lines = systems.flatMap(o => o.parts.map(p => p.relative)).filter(Boolean)
  assert.deepEqual(lines.sort(), ['brakes_parking', 'brakes_rearpipe', 'brakes_service'])
  for (const id of lines) {
    const values = Array.from({ length: stroke + 1 }, (_, i) => relativeOffsetAt(id, i / stroke))
    assert.deepEqual(values[0], [0, 0, 0])
    assert.ok(values.some(vector => vector.some(n => Math.abs(n) > .01)))
    for (const vector of values.slice(28)) assert.deepEqual(vector, [0, 0, 0])
  }
})

test('el visor y las rutas para Blender conservan los extremos de los 20 sistemas', () => {
  assert.equal(systems.length, 20)
  for (const { id, end } of systems) {
    assert.deepEqual(offsetAt(id, 0), [0, 0, 0], id)
    assert.deepEqual(offsetAt(id, 1), end, id)
    for (let i = 0; i <= stroke; i++) {
      const outward = offsetAt(id, i / stroke)
      const inward = offsetAt(id, 1 - (stroke - i) / stroke)
      assert.ok(outward.every((n, j) => Math.abs(n - inward[j]) < 1e-8), id)
      if (id === 'frame') assert.deepEqual(outward, [0, 0, 0])
    }
  }
})

// Las rutas son traslaciones lineales entre muestras. Si alguna de las seis
// distancias dirigidas entre caras de cajas es positiva en ambos extremos,
// ese eje separa las dos mallas durante todo el intervalo, incluso entre cuadros.
function envelope(system, step) {
  const t = step / stroke
  const base = offsetAt(system.id, t)
  const offsets = system.parts.map(p => p.relative ? relativeOffsetAt(p.relative, t) : [0, 0, 0])
  const bound = (side, combine) => base.map((x, i) =>
    x + combine(...system.parts.map((p, j) => p[side][i] + offsets[j][i])))
  return { lo: bound('lo', Math.min), hi: bound('hi', Math.max) }
}

function distances(a, b, step) {
  const x = envelope(a, step), y = envelope(b, step)
  return [0, 1, 2].flatMap(i => [x.lo[i] - y.hi[i], y.lo[i] - x.hi[i]])
}

test('los 190 pares se separan desde F172 hasta F332, incluidos los instantes intermedios', t => {
  let final = Infinity, sweep = Infinity
  for (const [i, a] of systems.entries()) {
    for (const b of systems.slice(i + 1)) {
      let previous = distances(a, b, 0)
      const separate = Math.max(...previous) > 0
      for (let step = 1; step <= stroke; step++) {
        const next = distances(a, b, step)
        const gap = Math.max(...next.map((g, axis) => Math.min(g, previous[axis])))
        if (separate || step > 28) {
          assert.ok(gap > 0, [a.id, b.id, step, gap].join(' '))
        }
        if (step > 28) sweep = Math.min(sweep, gap)
        previous = next
      }
      final = Math.min(final, Math.max(...previous))
    }
  }
  t.diagnostic('Separación mínima garantizada en mm, durante el tramo libre ' +
    (sweep * 1000).toFixed(2) + ', al 100 % ' + (final * 1000).toFixed(2))
})
