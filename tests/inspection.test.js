import test from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { AnimationMixer, Box3, LoopOnce, Vector3, Raycaster } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { internalSystems } from '../web/src/internals.js'
import { indexVehicle, inspection } from '../web/src/pieces.js'
import { advance, pistonGauge } from '../web/src/engine.js'
import { sectionPlanes } from '../web/src/section.js'
import trace from '../web/src/pieces.json' with { type: 'json' }

async function load(name) {
  const data = await readFile(new URL('../web/public/model/'+name+'.glb', import.meta.url))
  if (name === 'sj413q') assert.equal(createHash('sha256').update(data).digest('hex'), trace.sha256,
    'Regenerar el índice de piezas desde la traza del GLB actual')
  return new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
    .parseAsync(data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength), '')
}

test('los cortes conservan el eje físico, la cara inversa y el espesor hasta ambos extremos', () => {
  const box = new Box3(new Vector3(-2, 1, -5), new Vector3(6, 3, 3))
  for (const [axis, start, end] of [['x',-2,6], ['z',3,-5], ['y',3,1]]) {
    const point = t => {
      const v = new Vector3()
      v[axis] = start + t * (end-start)
      return v
    }
    const [normal] = sectionPlanes(box, axis, .25, false)
    assert.equal(normal.distanceToPoint(point(.25)), 0)
    assert.ok(normal.distanceToPoint(point(.5)) > 0)
    assert.ok(normal.distanceToPoint(point(0)) < 0)
    assert.ok(normal.negate().equals(sectionPlanes(box, axis, .25, true)[0]))
    for (const t of [0,.1,.5,1]) {
      const [a,b] = sectionPlanes(box, axis, t, false, .2)
      assert.ok(Math.abs(a.distanceToPoint(point(t * .8))) < 1e-8)
      assert.ok(Math.abs(b.distanceToPoint(point(t * .8 + .2))) < 1e-8)
      assert.ok(a.distanceToPoint(point(t * .8 + .1)) > 0 && b.distanceToPoint(point(t * .8 + .1)) > 0)
    }
  }
})

test('ocultar respeta los tramos del GLB y deja seleccionar lo que hay debajo sin duplicar mallas', async () => {
  const { scene } = await load('sj413q')
  const vehicle = indexVehicle(scene)
  // R58 retira dos argollas y permite seleccionar las 48 piezas nuevas.
  // Los ocho cordones de los amortiguadores en R65 también deben ser seleccionables.
  const welds = [...vehicle.objects.values()].filter(p => /^R65 \/ R[LR] \/ Cordón /.test(p.label))
  assert.equal(welds.length, 8)
  assert.equal(vehicle.objects.size, 8913 - 2 + 48 + welds.length - 32)
  const model = inspection(scene.children, vehicle)
  scene.updateMatrixWorld(true)
  const meshes = []
  scene.traverseVisible(m => { if (m.isMesh) meshes.push(m) })
  const ray = new Raycaster(new Vector3(.8,.48,3), new Vector3(0,0,-1))
  const pick = () => ray.intersectObjects(meshes, false).find(h => vehicle.find(h))
  const first = pick()
  const piece = vehicle.find(first)
  assert.ok(piece?.label)
  assert.equal(model.select(first,piece.group,false),piece)
  assert.ok(model.canHide(piece.group))
  model.hide()
  assert.notEqual(vehicle.find(pick()),piece)
  model.undo()
  assert.equal(vehicle.find(pick()),piece)
  for (const {mesh, material} of piece.batches) {
    assert.equal(mesh.material, material)
    assert.deepEqual(mesh.geometry.groups, [])
  }
  const multi = [...vehicle.objects.values()].find(p => p.batches.size > 1)
  assert.ok(multi)
  const [batch] = multi.batches
  const hit = { object: batch.mesh, faceIndex: batch.spans.find(s => s.piece === multi).start / 3 }
  assert.equal(model.select(hit, multi.group, false), multi)
  model.hide()
  for (const {mesh, spans} of multi.batches) {
    const expected = spans.filter(s => s.piece !== multi).reduce((sum,s) => sum+s.count, 0)
    assert.equal(mesh.geometry.groups.reduce((sum,g) => sum+g.count, 0),expected)
  }
  model.reset()
  assert.ok(meshes.every(m => !Array.isArray(m.material) && !m.geometry.groups.length))
})

test('las barras del motor siguen las cuatro pistas de Blender y cierran el ciclo de 720°', async () => {
  const {scene, animations:[clip]} = await load('internals')
  const groups = internalSystems(scene)
  const gauge = pistonGauge(groups[0], clip)
  const mixer = new AnimationMixer(scene)
  const action = mixer.clipAction(clip).setLoop(LoopOnce, 1).play()
  action.paused = action.clampWhenFinished = true
  const read = frame => {
    action.time = frame / 24
    mixer.update(0)
    return gauge.map(fn => fn())
  }
  const first = read(0)
  const high = read(6), low = read(36)
  for (let i = 0; i < 4; i++) {
    assert.ok(Math.abs(high[i] - (i === 0 || i === 3 ? 1 : 0)) < .001)
    assert.ok(Math.abs(high[i] + low[i] - 1) < .001)
    assert.ok(Math.abs(read(120)[i] - first[i]) < .001)
  }
  const state = inspection(groups)
  const group = groups[0], mesh = group.meshes[0]
  state.select({object:mesh},group,true)
  state.hide()
  assert.ok(!mesh.visible && group.visible)
  group.visible = false
  group.visible = true
  state.refresh(group)
  assert.equal(mesh.visible,false)
  state.undo()
  assert.equal(mesh.visible,true)
})

test('repetir enlaza el motor en el mismo sentido y devuelve los bancos de extracción', () => {
  assert.deepEqual(advance(.75,1,.375,true,true), {t:.125,direction:1})
  assert.deepEqual(advance(.75,1,.375,true,false), {t:.875,direction:-1})
  assert.deepEqual(advance(.25,-1,.375,true,false), {t:.125,direction:1})
  assert.deepEqual(advance(.75,1,.375,false,false), {t:1,direction:1,stop:true})
})
