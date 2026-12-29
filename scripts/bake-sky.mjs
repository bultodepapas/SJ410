// Medir la visibilidad del cielo en los vértices del modelo web ya cuantizado.
// node scripts/bake-sky.mjs [destino] · no altera el GLB ni su índice de caras.
import { readFile, writeFile } from 'node:fs/promises'
import { gzipSync } from 'node:zlib'
import { Vector3, Matrix3 } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { indexVehicle } from '../web/src/pieces.js'
import { bullbarPieces } from '../web/src/bullbar.js'

const src = await readFile('web/public/model/sj413q.glb')
const { scene } = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  .parseAsync(src.buffer.slice(src.byteOffset, src.byteOffset + src.byteLength), '')
scene.updateMatrixWorld(true)
const vehicle = indexVehicle(scene)
const removable = bullbarPieces(vehicle)
let count = 0, faces = 0
const meshes = []
scene.traverse(o => {
  if (!o.isMesh) return
  meshes.push(o)
  count += o.geometry.attributes.position.count
  faces += o.geometry.index.count
})
const floats = () => new Float32Array(count)
const x = floats(), y = floats(), z = floats()
const nx = floats(), ny = floats(), nz = floats()
const index = new Uint32Array(faces)
let base = 0, end = 0
const v = new Vector3()
for (const mesh of meshes) {
  const geo = mesh.geometry
  const { position, normal } = geo.attributes
  const matrix = new Matrix3().getNormalMatrix(mesh.matrixWorld)
  for (let i = 0; i < position.count; i++) {
    const j = base + i
    v.fromBufferAttribute(position, i).applyMatrix4(mesh.matrixWorld)
    x[j] = v.x - 1.02
    y[j] = v.y - .56
    z[j] = v.z
    v.fromBufferAttribute(normal, i).applyNormalMatrix(matrix)
    nx[j] = v.x
    ny[j] = v.y
    nz[j] = v.z
  }
  // Excluir vidrios y accesorios opcionales para no dejar marcas al retirarlos.
  if (!mesh.material.transparent) {
    for (const span of vehicle.batches.get(mesh).spans) {
      if (span.piece?.group.userData.id === 'rack' || removable.has(span.piece)) continue
      for (let i = span.start; i < span.start + span.count; i++) index[end++] = geo.index.array[i] + base
    }
  }
  base += position.count
}
console.log(meshes.length, 'mallas,', count, 'vértices,', end / 3, 'triángulos opacos')
const side = 1280, scale = side / 4.8
const buffer = new Float32Array(side * side)
const u = floats(), w = floats(), depth = floats()
const energy = floats(), total = floats()

// Z máxima en proyección ortográfica. Conservar ambas caras de las chapas finas.
function raster() {
  buffer.fill(-100)
  for (let j = 0; j < end; j += 3) {
    const a = index[j], b = index[j+1], c = index[j+2]
    const ax = u[a], ay = w[a], bx = u[b], by = w[b], cx = u[c], cy = w[c]
    const left = Math.ceil(Math.min(ax,bx,cx)), right = Math.max(ax,bx,cx)
    const bottom = Math.ceil(Math.min(ay,by,cy)), top = Math.max(ay,by,cy)
    if (left > right || bottom > top) continue
    const ab = bx-ax, ac = cx-ax, db = by-ay, dc = cy-ay
    const area = ab*dc - ac*db
    if (Math.abs(area) < 1e-6) continue
    const inv = 1/area, zb = depth[b]-depth[a], zc = depth[c]-depth[a]
    for (let t = bottom; t <= top; t++) {
      let p = (left-ax)*dc - (t-ay)*ac
      let q = (t-ay)*ab - (left-ax)*db
      for (let r = left; r <= right; r++, p += dc, q -= db) {
        const h = p*inv, k = q*inv
        if (h < 0 || k < 0 || h+k > 1) continue
        const pos = t*side+r
        const d = depth[a] + h*zb + k*zc
        if (d > buffer[pos]) buffer[pos] = d
      }
    }
  }
}

// Distribución de Fibonacci. Integrar en hemisferio con peso coseno y
// menos radiancia desde abajo, donde domina el rebote del pavimento.
const samples = 80
for (let i = 0; i < samples; i++) {
  const angle = i * 2.399963229728653
  const dx = Math.cos(angle), dz = Math.sin(angle)
  const t = (i+.5)*2/samples-1
  const r = Math.sqrt(1-t*t)
  for (let j = 0; j < count; j++) {
    const horizontal = x[j]*dx + z[j]*dz
    u[j] = side/2 + scale*(x[j]*dz - z[j]*dx)
    w[j] = side/2 + scale*(y[j]*r - horizontal*t)
    depth[j] = horizontal*r + y[j]*t
  }
  raster()
  for (let j = 0; j < count; j++) {
    const cos = (nx[j]*dx + nz[j]*dz)*r + ny[j]*t
    if (cos <= 0) continue
    const weight = cos * (.62 + .38*t)
    const pos = Math.round(w[j])*side + Math.round(u[j])
    // Sesgo proporcional al tamaño de un téxel y al ángulo de incidencia.
    const d = buffer[pos] - depth[j]
    total[j] += weight
    if (d*cos < .0032) energy[j] += weight
  }
  if ((i+1)%10 === 0) console.log(i+1, '/', samples)
}

const bytes = Buffer.alloc(count)
for (let i = 0; i < count; i++) bytes[i] = total[i] ? Math.round(energy[i]/total[i]*63)*4 : 252
const header = new Uint32Array([meshes.length, ...meshes.map(m => m.geometry.attributes.position.count)])
const baked = gzipSync(Buffer.concat([new Uint8Array(header.buffer),bytes]), { level: 9 })
await writeFile(process.argv[2] || 'web/public/light/sky.bin', baked)
console.log(baked.length, 'bytes')
