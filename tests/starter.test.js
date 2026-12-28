import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { AnimationMixer, Box3, LoopOnce, Quaternion, Vector3 } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { internalSystems } from '../web/src/internals.js'

const load = file => readFile(new URL('../' + file, import.meta.url))
const axis = new Vector3(1, 0, 0)

// Tomar el contorno exterior en la estación donde termina el chaflán.
// Las primitivas de distintos materiales pueden repetir las mismas posiciones.
function profile(node, x, count) {
  const points = new Map()
  node.traverse(o => {
    if (!o.isMesh) return
    const { position } = o.geometry.attributes
    for (let i = 0; i < position.count; i++) {
      const p = new Vector3().fromBufferAttribute(position, i)
      if (Math.abs(p.x * 1000 - x) < .001) points.set([p.y, p.z].join(), p)
    }
  })
  assert.equal(points.size, count, node.userData.name)
  return [...points.values()].sort((a, b) => Math.atan2(a.z, a.y) - Math.atan2(b.z, b.y))
}

function edges(points, node, angle = 0) {
  const world = points.map(p => p.clone().applyAxisAngle(axis, angle)
    .applyMatrix4(node.matrixWorld).multiplyScalar(1000))
  return world.map((a, i) => [a, world[(i + 1) % world.length]])
}

function side(a, b, c) {
  return (b.y-a.y)*(c.z-a.z) - (b.z-a.z)*(c.y-a.y)
}

function distance(a, b, c) {
  const y = b.y-a.y, z = b.z-a.z
  const t = Math.min(1, Math.max(0, ((c.y-a.y)*y + (c.z-a.z)*z) / (y*y + z*z)))
  return Math.hypot(c.y-a.y-y*t, c.z-a.z-z*t)
}

// Solo en el ancho común de los flancos rectos, el problema es planar.
// Basta comprobar segmentos cuyas cajas disten menos de 0,01 mm.
function clearance(pinion, ring) {
  let gap = Infinity
  for (const [a, b] of pinion) {
    const y0 = Math.min(a.y,b.y)-.01, y1 = Math.max(a.y,b.y)+.01
    const z0 = Math.min(a.z,b.z)-.01, z1 = Math.max(a.z,b.z)+.01
    for (const [c, d] of ring) {
      if (Math.max(c.y,d.y)<y0 || Math.min(c.y,d.y)>y1 ||
          Math.max(c.z,d.z)<z0 || Math.min(c.z,d.z)>z1) continue
      if (side(a,b,c)*side(a,b,d)<0 && side(c,d,a)*side(c,d,b)<0) return -1
      gap = Math.min(gap, distance(a,b,c), distance(a,b,d), distance(c,d,a), distance(c,d,b))
    }
  }
  return gap
}

test('arranque de 100/8 dientes, entrada, flanco de carga y retirada en Blender y Three.js', async t => {
  const qa = JSON.parse(await load('docs/precision/datos/arranque.json'))
  assert.deepEqual(qa.teeth, [100, 8])
  assert.deepEqual(qa.crossed_pairs, {})
  assert.equal(qa.samples, 241)
  assert.equal(qa.contact.forward_hits, 129)
  assert.equal(qa.contact.reverse_hits, 0)
  assert.equal(qa.contact.step_deg, .03)
  assert.ok(qa.max_error_deg_12_5 < .005)
  assert.ok(Math.abs(qa.stroke_mm-13.5) < .001 && qa.return_mm < .001)
  assert.ok(qa.release_mm.every(gap => Math.abs(gap-3) < .001))
  for (const mesh of Object.values(qa.geometry)) {
    assert.equal(mesh.broken_edges + mesh.area_below_1e_8_mm2, 0)
  }

  const bytes = await load('web/public/model/starter.glb')
  const { scene, animations } = await new GLTFLoader().parseAsync(
    bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length), '')
  assert.deepEqual(internalSystems(scene).map(g => g.userData.id), ['flywheel', 'ring', 'pinion'])
  assert.equal(animations.length, 1)
  assert.ok(animations[0].validate())
  assert.equal(animations[0].duration, 15/24)
  const nodes = new Map()
  scene.traverse(o => { if (o.userData.name) nodes.set(o.userData.name, o) })
  const ring = nodes.get('Ring gear'), pin = nodes.get('R15 / Eight tooth pinion')
  const shaft = nodes.get('R15 / Bendix shaft')
  const pinProfile = profile(pin, -4.78, 576)
  const ringProfile = profile(ring, -5.14, 3200)
  const mixer = new AnimationMixer(scene)
  const action = mixer.clipAction(animations[0]).setLoop(LoopOnce, 1).play()
  action.paused = action.clampWhenFinished = true

  const gaps = []
  let previous, spin = [0, 0, 0]
  for (let i = 0; i < qa.samples; i++) {
    const f = 505 + i*qa.step_frames
    action.time = (f-505)/24
    mixer.update(0)
    scene.updateMatrixWorld(true)
    const center = pin.getWorldPosition(new Vector3()).multiplyScalar(1000)
    const angles = [ring, pin, shaft].map(node => {
      const q = node.getWorldQuaternion(new Quaternion())
      assert.ok(Math.hypot(q.y,q.z) < 1e-6)
      return Math.atan2(q.x, q.w)*360/Math.PI
    })
    if (previous) spin = spin.map((total,j) => total + ((angles[j]-previous[j]+900)%360-180))
    previous = angles
    if (Number.isInteger(f)) {
      const pose = qa.poses[f]
      assert.ok(Math.abs(center.x-pose.x_mm) < .001, 'avance F' + f)
      const a = new Box3().setFromObject(ring, true), b = new Box3().setFromObject(pin, true)
      const overlap = (Math.min(a.max.x,b.max.x) - Math.max(a.min.x,b.min.x)) * 1000
      assert.ok(Math.abs(overlap-pose.overlap_mm) < .001, 'solape axial F' + f)
      const expected = [pose.crank_deg-qa.poses[505].crank_deg, pose.pinion_deg, pose.shaft_deg]
      assert.ok(spin.every((v,j) => Math.abs(v-expected[j]) < .001), 'giro F' + f)
    }
    if (f < 509 || f > 517) continue
    // Descartar las aristas de la corona fuera del radio de punta (14 mm).
    const near = edges(ringProfile, ring).filter(([a,b]) =>
      Math.hypot(a.y-center.y,a.z-center.z) <= 14.01 + a.distanceTo(b))
    const gap = clearance(edges(pinProfile, pin), near)
    assert.ok(gap > 0 && gap < .004, 'distancia de flancos F' + f)
    gaps.push(gap)
    const offset = qa.contact.step_deg * Math.PI/180
    assert.ok(clearance(edges(pinProfile,pin,-offset), near)<0, 'carga F' + f)
    assert.ok(clearance(edges(pinProfile,pin,offset), near)>gap, 'descarga F' + f)
  }
  assert.equal(gaps.length, 129)
  t.diagnostic('Distancia transversal entre perfiles en mm, de ' + Math.min(...gaps).toFixed(6) +
    ' a ' + Math.max(...gaps).toFixed(6))
})
