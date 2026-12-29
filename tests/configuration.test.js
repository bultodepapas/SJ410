import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { Box3, Vector3 } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { configUrl, differences, original, readConfig } from '../web/src/configuration.js'
import { paints } from '../web/src/paint.js'
import { bullbarPieces } from '../web/src/bullbar.js'
import { indexVehicle, inspection } from '../web/src/pieces.js'
import { mountSuspension } from '../web/src/suspension.js'
import { offsetAt } from '../web/src/explosion.js'
import trace from '../web/src/espirales.json' with { type: 'json' }

test('las combinaciones se comparten sin perder la ruta ni los demás parámetros', () => {
  const base = 'https://example.org/sj/?lang=es#visor'
  const links = new Set()
  for (const {hex: paint} of paints) for (const bullbar of [false,true]) {
    for (const rack of [false,true]) for (const springs of ['stock','r75']) {
      const options = { ...original, paint, bullbar, rack, springs }
      const url = configUrl(base, options)
      links.add(url)
      assert.deepEqual(readConfig(url), options)
      assert.equal(configUrl(url, original), base)
      assert.equal(differences(options).length, (paint !== original.paint) + !bullbar + !rack + (springs !== 'stock'))
    }
  }
  assert.equal(links.size, 48)
  assert.equal(readConfig('https://example.org/?color=AaFF8C').paint, '#aaff8c')
  assert.deepEqual(readConfig('https://example.org/?color=fff&mataburros=no&parrilla=2&suspension=xyz'), original)
})

test('el acabado y el polvo se comparten y restablecen de forma independiente', () => {
  const base = 'https://example.org/sj/?lang=es&color=abba12&parrilla=0#visor'
  const initial = readConfig(base)
  assert.equal(initial.satin, false)
  assert.equal(initial.dust, true)
  for (const satin of [false, true]) for (const dust of [false, true]) {
    const options = { ...initial, satin, dust }
    const url = configUrl(base, options)
    const params = new URL(url).searchParams
    assert.equal(params.get('satinado'), satin ? '1' : null)
    assert.equal(params.get('polvo'), dust ? null : '0')
    assert.deepEqual(readConfig(url), options)
    assert.equal(differences(options).length, 2 + satin + !dust)
    assert.equal(configUrl(url, initial), base)
  }
  assert.deepEqual(readConfig('https://example.org/?polvo=no&satinado=2'), original)
})

async function model(name) {
  const bytes = await readFile(new URL('../web/public/model/'+name+'.glb', import.meta.url))
  if (name === 'espirales') assert.equal(createHash('sha256').update(bytes).digest('hex'), trace.sha256)
  return new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
    .parseAsync(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), '')
}

test('R75 sustituye el sistema de ejes sin superponer ballestas y conserva el índice de selección', async () => {
  const [vehicle, extra] = await Promise.all([model('sj413q'), model('espirales')])
  const groups = vehicle.scene.children
  const axle = groups.find(g => g.userData.id === 'axles')
  const stock = axle.children[0]
  const count = axle.userData.parts
  const rack = groups.find(g => g.userData.id === 'rack')
  assert.equal(rack.userData.parts, 644)
  vehicle.scene.traverse(o => {
    if (o.material?.userData.lamp === 'roof') assert.ok(rack.getObjectById(o.id))
  })
  const index = vehicle.index = indexVehicle(vehicle.scene)
  const pieces = inspection(groups, index)
  const guard = bullbarPieces(index)
  const size = index.objects.size
  const apply = mountSuspension(vehicle, extra.scene)
  const alternative = axle.children[1]
  const springs = [...index.objects.values()].filter(p => p.label.endsWith('/ Resorte helicoidal'))
  assert.equal(springs.length, 4)
  assert.equal(groups.length, 20)
  assert.equal(alternative.visible, false)
  assert.ok(index.objects.size > size + 800)
  const centers = []
  for (const piece of springs) {
    assert.equal(piece.group, axle)
    const [batch] = piece.batches
    const hit = {object: batch.mesh, faceIndex: batch.spans.find(s => s.piece === piece).start / 3}
    assert.equal(index.find(hit), piece)
    const box = new Box3()
    const geo = batch.mesh.geometry
    for (const span of batch.spans.filter(s => s.piece === piece)) {
      for (let i = span.start; i < span.start + span.count; i++) {
        box.expandByPoint(new Vector3().fromBufferAttribute(geo.attributes.position, geo.index.getX(i)))
      }
    }
    centers.push(box.getCenter(new Vector3()).multiplyScalar(.0001))
  }
  assert.equal(centers.filter(p => p.z > 0).length, 2)
  assert.equal(centers.filter(p => p.x < 1).length, 2)
  assert.ok(centers.every(p => p.y > .05 && p.y < .6))
  for (const t of [0,.1,.5,1,0]) {
    axle.position.fromArray(offsetAt('axles', t))
    for (const coils of [true,false]) {
      const excluded = new Set(guard)
      apply(coils, excluded)
      pieces.exclude(excluded)
      assert.equal(stock.visible, !coils)
      assert.equal(alternative.visible, coils)
      assert.equal(axle.userData.parts, coils ? 913 : count)
      assert.equal(excluded.size, guard.size + (coils ? 9 : 0))
      assert.deepEqual(alternative.getWorldPosition(new Vector3()), stock.getWorldPosition(new Vector3()))
      if (coils) {
        const piece = springs[0], [batch] = piece.batches
        const faceIndex = batch.spans.find(s => s.piece === piece).start / 3
        assert.equal(pieces.select({ object: batch.mesh, faceIndex }, axle, false), piece)
        assert.ok(pieces.canHide(axle))
        pieces.hide()
        assert.ok(pieces.hidden.has(piece))
        pieces.undo()
        assert.equal(pieces.hidden.size, 0)
      }
    }
  }
  pieces.exclude(new Set())
  vehicle.scene.traverseVisible(mesh => {
    if (mesh.isMesh) assert.equal(Array.isArray(mesh.material), false)
  })
})
