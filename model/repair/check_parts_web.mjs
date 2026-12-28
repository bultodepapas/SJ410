// Desde la raíz, indicar la carpeta con parts.glb, poses.json y los dos informes.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { AnimationMixer, LoopOnce, ShaderLib, Vector3 } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { hardwareFinish } from '../../web/src/parts-materials.js'

const dir = process.argv[2] ?? '.work/r35-parts/final'
const json = async name => JSON.parse(await readFile(name, 'utf8'))
const { names, xyz } = await json(join(dir, 'poses.json'))
const { pairs } = await json('docs/auditoria/datos/herrajes-cruces.json')
const cases = (await json('docs/auditoria/datos/herrajes-testigos.json'))
  .filter(pair => pair.frame > 1 && pair.witness)
const old = pairs.filter(pair => pair.relative_travel_mm > .001)
assert.equal(old.length, 67)
assert.equal(cases.length, 7)
const key = (a, b) => [a, b].sort().join('/')
const reports = await Promise.all(['blender', 'web'].map(id => json(join(dir, 'herrajes-' + id + '.json'))))
for (const row of reports) {
  assert.deepEqual(row.moving_crossings, {})
  const fixed = new Set(row.static_pairs_F1.map(([a, b]) => key(a, b)))
  assert.deepEqual(old.filter(({a,b}) => fixed.has(key(a,b))), [])
}

const file = await readFile(join(dir, 'parts.glb'))
assert.equal(createHash('sha256').update(file).digest('hex'), reports[1].sha256)
const { scene, animations } = await new GLTFLoader().parseAsync(
  file.buffer.slice(file.byteOffset, file.byteOffset + file.length), '')
const meshes = new Map()
scene.traverse(o => {
  if (o.isMesh) meshes.set(o.userData.name, o)
})
assert.equal(meshes.size, 137)
for (const {a,b} of old) assert(meshes.has(a) && meshes.has(b))
// Comprobar el enlace del relieve a los seis materiales incluso al regresar al banco.
hardwareFinish(scene)
hardwareFinish(scene)
const finishes = {}
for (const {material} of meshes.values()) {
  const shader = {...ShaderLib.standard, uniforms: {}}
  material.onBeforeCompile(shader)
  if (!shader.uniforms.benchFinish) continue
  assert(shader.fragmentShader.includes('normal = benchNormal('))
  assert(shader.vertexShader.includes('benchPosition = position;'))
  finishes[material.name] = shader.uniforms.benchFinish.value
}
assert.equal(Object.keys(finishes).length, 6)
assert.equal(animations.length, 1)
const [clip] = animations
assert(Math.abs(clip.duration - 65 / 24) < 1e-5 && clip.validate())
const mixer = new AnimationMixer(scene)
const action = mixer.clipAction(clip).setLoop(LoopOnce, 1).play()
action.clampWhenFinished = action.paused = true

// Un punto por componente conexo. Soldar las costuras de normales del GLB
// por posición exacta antes de recorrer la conectividad de las caras.
function representatives(mesh) {
  const { index, attributes: { position } } = mesh.geometry
  const vertices = new Map()
  const vertex = i => {
    const p = new Vector3().fromBufferAttribute(position, i)
    const id = p.toArray().join()
    if (!vertices.has(id)) vertices.set(id, p)
    return vertices.get(id)
  }
  const parent = new Map()
  const root = p => {
    while (parent.has(p)) p = parent.get(p)
    return p
  }
  for (let i = 0; i < index.count; i += 3) {
    const a = root(vertex(index.getX(i)))
    for (const j of [i + 1, i + 2]) {
      const b = root(vertex(index.getX(j)))
      if (a !== b) parent.set(b, a)
    }
  }
  return [...vertices.values()].filter(p => !parent.has(p))
}

// Con las superficies ya separadas por la prueba BVH, excluir que una isla
// entera esté dentro de la otra malla. Suma de ángulos sólidos orientados.
function winding(mesh, worldPoint) {
  const { index, attributes: { position } } = mesh.geometry
  const p = mesh.worldToLocal(worldPoint.clone())
  const a = new Vector3(), b = new Vector3(), c = new Vector3(), cross = new Vector3()
  let angle = 0
  for (let i = 0; i < index.count; i += 3) {
    a.fromBufferAttribute(position, index.getX(i)).sub(p).normalize()
    b.fromBufferAttribute(position, index.getX(i+1)).sub(p).normalize()
    c.fromBufferAttribute(position, index.getX(i+2)).sub(p).normalize()
    angle += 2 * Math.atan2(a.dot(cross.crossVectors(b,c)), 1 + a.dot(b) + b.dot(c) + c.dot(a))
  }
  return angle / (4 * Math.PI)
}

const probes = cases.map(({a,b,frame}) => ({
  a, b, frame, points: [a,b].map(name => representatives(meshes.get(name))),
  max_abs_winding: 0, peak_relative_mm: 0,
}))
const origin = new Vector3()
let maxError = 0
for (const [k, pose] of xyz.entries()) {
  action.time = Math.min(k / 48, clip.duration)
  mixer.update(0)
  scene.updateMatrixWorld(true)
  for (const [i, name] of names.entries()) {
    const error = meshes.get(name).getWorldPosition(origin).multiplyScalar(1000)
      .distanceTo(new Vector3(...pose[i]))
    maxError = Math.max(maxError, error)
  }
  for (const item of probes) {
    const m = [meshes.get(item.a), meshes.get(item.b)]
    const relative = m[0].getWorldPosition(origin).sub(m[1].getWorldPosition(new Vector3()))
    if (k === 0) item.rest = relative.clone()
    item.peak_relative_mm = Math.max(item.peak_relative_mm, relative.distanceTo(item.rest) * 1000)
    for (const [i, points] of item.points.entries()) {
      for (const p of points) {
        const w = winding(m[1-i], m[i].localToWorld(p.clone()))
        item.max_abs_winding = Math.max(item.max_abs_winding, Math.abs(w))
      }
    }
  }
}
assert.equal(xyz.length, 131)
assert(maxError < .001)
assert(probes.every(p => p.max_abs_winding < 1e-5))
const results = {
  sha256: reports[1].sha256, samples: xyz.length, origins: xyz.length * names.length, finishes,
  max_origin_error_mm: maxError, old_pairs_checked: old.length, old_pairs_still_crossing: 0,
  probes: probes.map(({points, rest, ...data}) => ({...data, components: points.map(ps => ps.length)})),
}
console.log(results)
await writeFile(join(dir, 'herrajes-three.json'), JSON.stringify(results, null, 2) + '\n')
