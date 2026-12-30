import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'
import { Raycaster, Vector3 } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { bullbarPieces, spotPieces } from '../web/src/bullbar.js'
import { offsetAt } from '../web/src/explosion.js'
import { indexVehicle, inspection } from '../web/src/pieces.js'

test('el mataburros se desmonta sin perder parachoques, placa, faros ni ocultaciones manuales', async () => {
  const bytes = await readFile(new URL('../web/public/model/sj413q.glb', import.meta.url))
  const { scene } = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
    .parseAsync(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length), '')
  const front = scene.children.find(g => g.userData.id === 'front')
  const index = indexVehicle(scene)
  const guard = bullbarPieces(index)
  assert.equal(guard.size, 171)
  assert.ok([...guard].every(piece => piece.group === front))
  const originals = new Map()
  scene.traverse(mesh => { if (mesh.isMesh) originals.set(mesh, mesh.material) })
  const ray = new Raycaster(new Vector3(), new Vector3(1, 0, 0))
  function hit(y, z) {
    ray.ray.origin.set(-2, y, z).add(front.position)
    return ray.intersectObject(front)[0]
  }
  const name = (y, z) => index.find(hit(y, z))?.label
  let state = inspection(scene.children, index)
  scene.updateMatrixWorld(true)
  assert.equal(name(.645, .07), 'R30 / Guard / top tube')
  assert.equal(name(.42, .121), 'R17 / Worklamp glass.001')
  const spots = spotPieces(index)
  for (const [id, pieces] of Object.entries(spots)) {
    state.exclude(pieces)
    for (const [mesh, material] of originals) {
      const channel = material.userData.lamp
      if (channel === id || (id === 'pillar' && ['R31 / Anodized rail', 'R31 / Reflector'].includes(material.name))) {
        assert.ok(Array.isArray(mesh.material))
        assert.deepEqual(mesh.geometry.groups, [], material.name)
      } else if (channel) assert.equal(mesh.material, material)
    }
    assert.equal(name(.645, .07), 'R30 / Guard / top tube')
    assert.equal(name(.42, .121), id === 'pods' ? 'R30 / Grille / open honeycomb screen' : 'R17 / Worklamp glass.001')
  }
  assert.ok([...spots.pods].every(p => guard.has(p)))
  const roof = new Set([...spots.roof].map(p => p.label))
  assert.ok(roof.has('R21 / Wrap clamp • lower') && roof.has('R21 / Washer.085'))
  assert.ok(!roof.has('R21 / Washer.053') && !roof.has('R21 / Lamp bearer • 28 × 20'))
  state.exclude(guard)
  assert.equal(state.hidden.size, 0)
  for (const [mesh, material] of originals) {
    if (material.userData.lamp === 'pods') {
      assert.ok(Array.isArray(mesh.material))
      assert.deepEqual(mesh.geometry.groups, [])
    } else if (material.userData.lamp || !front.getObjectById(mesh.id)) {
      assert.equal(mesh.material, material)
    }
  }

  // R16 / Bumper plug y el tubo transversal comparten el mismo material.
  const plug = hit(.244, .68)
  assert.equal(state.select(plug, front, false).label, 'R16 / Bumper plug')
  state.hide()
  state.exclude(new Set())
  assert.notEqual(name(.244, .68), 'R16 / Bumper plug')
  assert.equal(name(.325, .322), 'R16 / Cross tube')
  state.exclude(guard)
  state.undo()
  assert.equal(name(.244, .68), 'R16 / Bumper plug')
  state.reset()

  // El despiece comparte la escena y el índice con la vista del carro.
  state = inspection(scene.children, index)
  for (const t of [0, .45, 1, .3, 0]) {
    front.position.fromArray(offsetAt('front', t))
    scene.updateMatrixWorld(true)
    assert.equal(hit(.645, .07), undefined)
    assert.equal(name(.42, .121), 'R30 / Grille / open honeycomb screen')
    assert.equal(name(.325, .322), 'R25 / Bumper / rolled shell')
    assert.equal(name(.492, .535), 'Optics R30 / convex lens')
    assert.equal(name(.248, .52), 'Front marker')
    assert.equal(name(.215, .1), 'Front registration / plate')
  }
  state.exclude(new Set())
  assert.equal(name(.42, .121), 'R17 / Worklamp glass.001')
  for (const [mesh, material] of originals) {
    assert.equal(mesh.material, material)
    assert.deepEqual(mesh.geometry.groups, [])
  }
})
