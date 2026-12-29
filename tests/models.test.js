import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { createReadStream } from 'node:fs'
import { readFile, readdir } from 'node:fs/promises'
import test from 'node:test'
import { AnimationMixer, Box3, LoopOnce, Vector3 } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'

const root = new URL('../', import.meta.url)

test('los cuatro originales R34 coinciden con el manifiesto SHA-256 de Drive', async t => {
  const manifest = await readFile(new URL('references/SHA256SUMS', root), 'utf8')
  const originals = await readdir(new URL('references/R34/', root)).catch(error => {
    if (error.code === 'ENOENT') return []
    throw error
  })
  if (!originals.length) return t.skip('Los originales de Drive solo están en el archivo privado.')
  const files = originals
    .filter(name => !name.startsWith('.')).map(name => 'references/R34/' + name)
  const entries = manifest.trim().split(/\r?\n/).map(line => line.split('  '))
  assert.equal(entries.length, 4)
  assert.deepEqual(entries.map(([, path]) => path).sort(), files.sort())
  for (const [sha, path] of entries) {
    const hash = createHash('sha256')
    for await (const chunk of createReadStream(new URL(path, root))) hash.update(chunk)
    assert.equal(hash.digest('hex'), sha, path)
  }
})

async function loadModel(file) {
  const data = await readFile(new URL('web/public/model/' + file, root))
  const bytes = data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength)
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  const gltf = await loader.parseAsync(bytes, '')
  for (const group of gltf.scene.children) {
    assert.ok(group.userData.label?.trim(), group.name)
    // Medir los vértices decodificados en metros, sin confiar en los límites del archivo.
    const bounds = new Box3().setFromObject(group, true)
    const size = bounds.getSize(new Vector3()).toArray()
    assert.ok(size.every(n => Number.isFinite(n) && n > 0), group.name)
    group.traverse(({ isMesh, geometry, name }) => {
      if (!isMesh) return
      const { position, normal } = geometry.attributes
      assert.ok(position.count >= 3 && position.count === normal.count, name)
      assert.ok(geometry.index.count > 0 && geometry.index.count % 3 === 0, name)
      assert.ok(geometry.index.array.every(i => i < position.count), name)
    })
  }
  return gltf
}

function vector(values, id) {
  assert.equal(values.length, 3, id)
  assert.ok(values.every(Number.isFinite), id)
  return new Vector3().fromArray(values)
}

test('el SJ413Q agrupa 9.666 objetos y ambas puertas giran hacia afuera', async () => {
  const { scene } = await loadModel('sj413q.glb')
  const systems = new Map(scene.children.map(group => [group.userData.id, group]))
  assert.equal(scene.children.length, 20)
  assert.deepEqual(new Set(systems.keys()), new Set([
    'body', 'roof', 'rack', 'hood', 'front', 'left', 'right', 'tail', 'cabin', 'frame',
    'engine', 'drive', 'steer', 'axles', 'brakes', 'fuel', 'fl', 'fr', 'rl', 'rr',
  ]))
  let total = 0
  for (const [id, group] of systems) {
    const { parts, offset } = group.userData
    assert.equal(group.name, id)
    assert.ok(Number.isInteger(parts) && parts > 0, id)
    total += parts
    assert.equal(vector(offset, id).length() === 0, id === 'frame', id)
  }
  // R58 reemplaza dos argollas y añade 48 piezas de chasis. R65 añade ocho cordones.
  // R67 integra los 32 anillos de rosca en las cuatro grapas del eje trasero.
  assert.equal(total, 9644 - 2 + 48 + 8 - 32)

  // Eje Y vertical, lado izquierdo en +Z. El eje de giro atraviesa la puerta.
  for (const [id, side] of [['left', 1], ['right', -1]]) {
    const door = systems.get(id)
    const { angle, offset, pivot } = door.userData
    assert.ok(Number.isFinite(angle) && angle * side < 0 && Math.abs(angle) < Math.PI, id)
    assert.ok(offset[2] * side > 0, id)
    const bounds = new Box3().setFromObject(door)
    const hinge = vector(pivot, id)
    const center = bounds.getCenter(new Vector3())
    assert.ok(hinge.z * side > 0 && bounds.containsPoint(hinge.setY(center.y)), id)
    const open = center.clone().sub(hinge).applyAxisAngle(new Vector3(0, 1, 0), angle).add(hinge)
    assert.ok((open.z - center.z) * side > 0, id)
  }
})

test('los siete conjuntos de herrajes se separan y vuelven a su posición inicial', async () => {
  const { scene, animations } = await loadModel('parts.glb')
  const groups = scene.children.map(group => group.userData.group)
  assert.deepEqual(groups.sort(), ['01', '02', '03', '04', '05', '06', '07'])
  const rest = new Map()
  scene.traverse(obj => {
    if (!obj.isMesh) return
    assert.ok(obj.userData.part?.trim(), obj.name)
    rest.set(obj, obj.getWorldPosition(new Vector3()))
  })
  assert.equal(rest.size, 137)
  assert.equal(animations.length, 1)
  const [clip] = animations
  assert.ok(clip.validate() && Number.isFinite(clip.duration) && clip.duration > 0)
  const mixer = new AnimationMixer(scene)
  const action = mixer.clipAction(clip).setLoop(LoopOnce, 1).play()
  action.clampWhenFinished = true
  // El GLB cubre los fotogramas 1 a 66. El visor recorre el mismo clip en ambos sentidos.
  for (const progress of [0, 0.5, 1, 0.5, 0]) {
    action.paused = false
    mixer.setTime(clip.duration * progress)
    const moved = new Set()
    for (const [obj, initial] of rest) {
      const delta = obj.getWorldPosition(new Vector3()).distanceTo(initial)
      assert.ok(Number.isFinite(delta), obj.name)
      if (progress === 0) assert.ok(delta < 1e-6, obj.name)
      if (delta > 1e-4) moved.add(obj.userData.group)
    }
    if (progress > 0) assert.deepEqual([...moved].sort(), groups)
  }
})
