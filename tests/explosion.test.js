import test from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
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
  const relative = obj.name.startsWith(obj.parent.name + '_') ? obj.name : null
  const { min, max } = new Box3().setFromObject(obj, true)
  return { relative, lo: min.toArray(), hi: max.toArray() }
}
const systems = scene.children.map(obj => ({
  id: obj.userData.id, end: obj.userData.offset, parts: obj.children.map(parts),
}))

test('R67 conserva su informe histórico de clasificación y barrido', async () => {
  const report = async name => JSON.parse(await readFile(
    new URL('../docs/ballestas/datos/' + name + '.json', import.meta.url)))
  const index = await report('sistemas')
  assert.equal(Object.keys(index).length, 9666)
  assert.equal(index['Block threaded boss'], 'engine')
  assert.equal(index['Pedestal stud.003'], 'engine')
  assert.equal(index['Washer.606'], 'frame')
  assert.equal(index['R37 / Parabrisas / Apoyo de goma'], 'body')
  assert.equal(index.Windshield, 'body_screen')
  assert.equal(index['Rear bench'], 'cabin_rear')
  assert.equal(index['Footwell mat'], 'cabin_mats')
  assert.equal(index['Map light'], 'roof')
  const trace = await report('despiece-objetos')
  assert.equal(trace.sha256, 'dc8bfa25df8a8b0b95beb0794d9cf30c33233f89b04026047674e3812b581c2f')
  assert.deepEqual(trace.systems.added, [])
  assert.deepEqual(trace.borderline, [])
  assert.equal(Object.keys(trace.components).length, 11)
  for (const check of Object.values(trace.components)) {
    assert.deepEqual(check.added, [])
    assert.equal(check.unassigned, 0)
  }
})

test('U87 vincula las nuevas piezas a su sistema y conserva los recuentos', async () => {
  const load = async path => JSON.parse(await readFile(new URL('../' + path, import.meta.url)))
  const map = await load('docs/visor-u87/sistemas.json')
  const index = await load('web/src/pieces.json')
  assert.equal(createHash('sha256').update(data).digest('hex'), index.sha256)
  for (const group of scene.children) {
    const { id, parts } = group.userData
    assert.equal(parts, Object.values(map).filter(v => v.split('_')[0] === id).length)
  }
  for (const label of ['CF / Travesaño delantero', 'CF / Espárrago delantero', 'CF / Placa del travesaño LH', 'CF / Placa del travesaño RH']) {
    assert.equal(map[label], 'frame')
    assert.ok(index.objects.includes(label))
  }
  assert.ok(!index.objects.includes('Front channel'))
  assert.equal(map['U87 / FR relieved side plate'], 'axles')
})

test('los cinco subconjuntos se apartan y vuelven a su sistema', () => {
  const lines = systems.flatMap(o => o.parts.map(p => p.relative)).filter(Boolean)
  assert.deepEqual(lines.sort(), ['body_screen', 'brakes_parking', 'brakes_rearpipe', 'brakes_service', 'cabin_mats'])
  for (const id of lines) {
    const values = Array.from({ length: stroke + 1 }, (_, i) => relativeOffsetAt(id, i / stroke))
    assert.deepEqual(values[0], [0, 0, 0])
    assert.ok(values.some(vector => vector.some(n => Math.abs(n) > .01)))
    for (const vector of values.slice(28)) assert.deepEqual(vector, [0, 0, 0])
  }
})

test('las piezas se liberan antes de pasar sobre el chasis y las aletas traseras', () => {
  const group = (id, frame) => offsetAt(id, (frame - 144) / stroke)
  const relative = (id, frame) => relativeOffsetAt(id, (frame - 144) / stroke)
  const rear = frame => relative('cabin_rear', frame).map((x, i) =>
    x + group('cabin', frame)[i] - group('body', frame)[i])
  assert.equal(group('engine', 161)[0], 0)
  assert.ok(group('engine', 161)[1] >= .18)
  assert.ok(relative('body_screen', 158)[0] <= -.5)
  assert.ok(group('cabin', 162)[1] - group('body', 162)[1] > .35)
  assert.ok(rear(162).every(v => Math.abs(v) < 1e-6))
  assert.ok(rear(165)[0] < -.7 && Math.abs(rear(165)[1]) < 1e-6)
  assert.ok(rear(167)[1] > .4 && rear(167)[0] < -.7)
  assert.ok(Math.abs(rear(169)[0]) < 1e-6)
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
