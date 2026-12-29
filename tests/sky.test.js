import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { loadSky, skyVisibility } from '../web/src/sky.js'

test('el mapa de cielo coincide con cada malla opaca y se descarta si cambia su disposición', async () => {
  const model = await readFile(new URL('../web/public/model/sj413q.glb', import.meta.url))
  const { scene } = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
    .parseAsync(model.buffer.slice(model.byteOffset, model.byteOffset + model.length), '')
  const bytes = await readFile(new URL('../web/public/light/sky.bin', import.meta.url))
  const data = await loadSky('data:application/octet-stream;base64,' + bytes.toString('base64'))
  const bad = data.slice(0)
  new Uint32Array(bad, 4, 1)[0]++
  skyVisibility(scene, bad)
  scene.traverse(mesh => {
    if (mesh.isMesh) assert.equal(mesh.geometry.attributes.skyView, undefined)
  })

  const strength = skyVisibility(scene, data)
  assert.equal(strength.value, 0)
  let exposed = 0, shaded = 0
  scene.traverse(mesh => {
    if (!mesh.isMesh) return
    const { position, skyView } = mesh.geometry.attributes
    if (mesh.material.transparent || !mesh.material.isMeshStandardMaterial) {
      assert.equal(skyView, undefined)
      return
    }
    assert.equal(skyView.count, position.count)
    assert.equal(skyView.normalized, true)
    for (const level of skyView.array) {
      if (level > 225) exposed++
      if (level < 48) shaded++
    }
  })
  assert.ok(exposed > 10000 && shaded > 10000, 'Debe haber zonas expuestas y protegidas')
})
