// Compara el GLB real de la web con los datos de Blender exportados por parts.py.
// Desde la raíz del proyecto, ejecutar node audit/parts-web.mjs.
import assert from 'node:assert/strict'
import { readFile, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { AnimationMixer, LoopOnce, Box3, Vector3, Triangle, Raycaster, DoubleSide } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'

const prefix = 'docs/auditoria/datos/herrajes-'
const input = JSON.parse(await readFile(prefix + 'geometria.json', 'utf8'))
const poses = JSON.parse(await readFile(prefix + 'poses.json', 'utf8'))
const file = await readFile('web/public/model/parts.glb')
const gltf = await new GLTFLoader().parseAsync(file.buffer.slice(file.byteOffset, file.byteOffset + file.length), '')
const { scene, animations } = gltf
assert.equal(animations.length, 1)
const clip = animations[0]
const meshes = new Map()
scene.traverse(o => {
  if (!o.isMesh) return
  assert(!meshes.has(o.userData.name))
  meshes.set(o.userData.name, o)
})
const mixer = new AnimationMixer(scene)
const action = mixer.clipAction(clip)
action.setLoop(LoopOnce, 1)
action.clampWhenFinished = true
action.play()
action.paused = true
const errors = []
const materials = new Set()
const vertex = new Vector3()
let nTri = 0, maxBounds = 0, maxOrigin = 0
const perFrame = []
for (let frame = 1; frame <= poses.gltf_mm.length; frame++) {
  action.time = Math.min((frame - 1) / input.fps, clip.duration)
  mixer.update(0)
  scene.updateMatrixWorld(true)
  let worstError = 0
  for (const [i, name] of poses.names.entries()) {
    const obj = meshes.get(name)
    assert(obj, name)
    const ref = input.objects[name]
    const delta = obj.getWorldPosition(vertex).multiplyScalar(1000).sub(new Vector3(...poses.gltf_mm[frame - 1][i]))
    worstError = Math.max(worstError, delta.length())
    if (frame !== 1) continue
    materials.add(obj.material.name)
    const tris = obj.geometry.index.count / 3
    nTri += tris
    if (obj.material.name !== ref.material || tris !== ref.triangles ||
      obj.userData.group !== name.slice(0, 2) || !obj.userData.part || !obj.userData.label) {
      errors.push({ name, tris, material: obj.material.name, extras: obj.userData })
    }
    const box = new Box3().setFromObject(obj, true)
    for (const [side, point] of [box.min, box.max].entries()) {
      const err = point.multiplyScalar(1000).sub(new Vector3(...ref.world_aabb_gltf_mm[side])).length()
      maxBounds = Math.max(maxBounds, err)
    }
  }
  perFrame.push(+worstError.toFixed(8))
  maxOrigin = Math.max(maxOrigin, worstError)
}

// Igual que separate() en web/src/main.js. La animación de regreso es la
// misma pista vista en orden inverso, sin las pausas del archivo fuente.
const scrub = [0, .25, .5, .75, 1, .75, .5, .25, 0].map(progress => {
  const frame = 14 + Math.round(progress * 52)
  action.time = Math.min(clip.duration, (13 + 52 * progress) / 24)
  mixer.update(0)
  scene.updateMatrixWorld(true)
  const err = Math.max(...poses.names.map((name, i) => meshes.get(name).getWorldPosition(vertex)
    .multiplyScalar(1000).sub(new Vector3(...poses.gltf_mm[frame - 1][i])).length()))
  return { progress, frame, max_error_mm: +err.toFixed(8) }
})
// ¿Se conservan los puntos comunes de los dos sólidos al abrir el GLB?
const probes = JSON.parse(await readFile(prefix + 'testigos.json', 'utf8'))
const fromBlender = ([x, y, z]) => new Vector3(x, z, -y)
const directions = [[1,.43,-.19],[.071,1,.349],[-.213,-.491,1],[-1,.11,.24],[.57,-1,-.31],[.28,.43,-1]]
const witnesses = []
for (const { a, b, frame, witness } of probes) {
  if (!witness) continue
  action.time = (frame - 1) / input.fps
  mixer.update(0)
  scene.updateMatrixWorld(true)
  const point = fromBlender(witness.xyz_mm).divideScalar(1000)
  const counts = [], winding = []
  let nearest = Infinity
  for (const name of [a, b]) {
    const mesh = meshes.get(name)
    mesh.material.side = DoubleSide
    for (const dir of directions) {
      const ray = new Raycaster(point, fromBlender(dir).normalize())
      counts.push(ray.intersectObject(mesh, false).length)
    }
    const { index, attributes: { position } } = mesh.geometry
    const tri = new Triangle()
    const cross = new Vector3()
    let solidAngle = 0
    for (let i = 0; i < index.count; i += 3) {
      tri.setFromAttributeAndIndices(position, index.getX(i), index.getX(i + 1), index.getX(i + 2))
      for (const v of [tri.a, tri.b, tri.c]) v.applyMatrix4(mesh.matrixWorld)
      nearest = Math.min(nearest, tri.closestPointToPoint(point, vertex).distanceTo(point))
      const u = tri.a.sub(point), v = tri.b.sub(point), w = tri.c.sub(point)
      const r = u.length(), s = v.length(), t = w.length()
      solidAngle += 2 * Math.atan2(u.dot(cross.crossVectors(v, w)),
        r * s * t + u.dot(v) * t + v.dot(w) * r + w.dot(u) * s)
    }
    winding.push(solidAngle / (4 * Math.PI))
  }
  witnesses.push({ a, b, frame, counts, winding, margin_mm: +(1000 * nearest).toFixed(6),
    delta_margin_mm: +(1000 * nearest - witness.margin_mm).toFixed(6) })
}
const db = gltf.parser.json
const report = {
  sha256: createHash('sha256').update(file).digest('hex'),
  bytes: file.length, groups: scene.children.length, meshes: meshes.size, triangles: nTri,
  source_triangles: Object.values(input.objects).reduce((s, m) => s + m.triangles, 0),
  materials: materials.size, normal_textures: db.materials.filter(m => m.normalTexture).length,
  generator: db.asset.generator, clips: animations.length, duration_s: clip.duration,
  track_count: clip.tracks.length, track_paths: [...new Set(clip.tracks.map(t => t.name.split('.').at(-1)))],
  mesh_frames_checked: meshes.size * poses.gltf_mm.length,
  max_error_origin_mm: maxOrigin, max_error_aabb_frame_1_mm: maxBounds,
  max_error_origin_per_frame_mm: perFrame, mismatch: errors, scrub, witnesses,
}
await writeFile(prefix + 'web.json', JSON.stringify(report, null, 2) + '\n')
console.log({ ...report, max_error_origin_per_frame_mm: undefined })
assert.equal(meshes.size, poses.names.length)
assert.equal(errors.length, 0)
assert(maxOrigin < .001 && maxBounds < .001 && scrub.every(r => r.max_error_mm < .001))
assert(witnesses.length && witnesses.every(r => r.counts.every(n => n % 2) && Math.abs(r.delta_margin_mm) < .001))
assert(witnesses.every(r => r.winding.every(n => Math.abs(n - 1) < 1e-5)))
