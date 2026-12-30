// Empaqueta la geometría evaluada en Blender. Ejecutar desde la raíz del repo.
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer'
import { offsetAt } from '../web/src/explosion.js'

await Promise.all([MeshoptEncoder.ready, MeshoptSimplifier.ready])
const { groups, materials, targetTriangles = 700_000 } = JSON.parse(await readFile('.work/raw/scene.json', 'utf8'))
const raw = await readFile('.work/raw/triangles.bin')
const stride = 12
const unit = 0.0001 // metros por unidad entera
// Índice opcional y externo al GLB. Cada cara conserva la pieza de procedencia
// solo si sus tres vértices remiten al mismo objeto tras la simplificación.
const trace = process.argv.includes('--trace') ? { objects: [''], faces: {} } : null
const objectIds = new Map()
let faceIds
// El simplificador se detiene antes cuando alcanza el error geométrico.
const ratio = Math.min(1, targetTriangles / (raw.length / stride / 3))
const extensions = ['EXT_meshopt_compression', 'KHR_mesh_quantization']
const gltf = {
  asset: { version: '2.0', generator: 'SJ413Q · Blender + meshoptimizer' },
  scene: 0, scenes: [{ nodes: [] }], nodes: [], meshes: [], materials,
  accessors: [], bufferViews: [],
  extensionsRequired: extensions,
  extensionsUsed: [...extensions, ...new Set(materials.flatMap(m => Object.keys(m.extensions ?? {})))],
}

// Los registros de entrada son [x,y,z,0] i16 y [nx,ny,nz,0] i8.
// Comparar los 12 bytes conserva las discontinuidades de las normales.
function indexBatch({ start, count, sources: spans }) {
  if (start < 0 || count % 3 || (start + count) * stride > raw.length) {
    throw new Error(`Lote fuera del archivo de triángulos: ${start} + ${count}`)
  }
  const vertices = new Map()
  const sources = []
  const indices = new Uint32Array(count)
  const owners = trace ? [] : null
  let span = 0, end = 0, owner
  for (let i = 0; i < count; i++) {
    if (trace && i === end) {
      const [name, length] = spans[span++]
      if (!objectIds.has(name)) objectIds.set(name, trace.objects.push(name) - 1)
      owner = objectIds.get(name)
      end += length
    }
    const offset = (start + i) * stride
    const key = raw.toString('latin1', offset, offset + stride)
    let index = vertices.get(key)
    if (index === undefined) {
      index = sources.push(offset) - 1
      vertices.set(key, index)
      if (trace) owners[index] = owner
    } else if (trace && owners[index] !== owner) {
      owners[index] = 0
    }
    indices[i] = index
  }
  if (trace && end !== count) throw new Error('Rangos de procedencia incompletos')
  return { indices, sources, owners }
}

// Algunas aristas menores de 0,1 mm colapsan al cuantizar. Eliminar caras
// degeneradas y recuperar de la cara las normales nulas de los remaches.
function clean(indices, sources) {
  let size = 0
  for (let i = 0; i < indices.length; i += 3) {
    const a = sources[indices[i]], b = sources[indices[i + 1]], c = sources[indices[i + 2]]
    const x = raw.readInt16LE(a), y = raw.readInt16LE(a + 2), z = raw.readInt16LE(a + 4)
    const ux = raw.readInt16LE(b) - x, uy = raw.readInt16LE(b + 2) - y, uz = raw.readInt16LE(b + 4) - z
    const vx = raw.readInt16LE(c) - x, vy = raw.readInt16LE(c + 2) - y, vz = raw.readInt16LE(c + 4) - z
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx
    if (!nx && !ny && !nz) continue
    let dot = 0
    for (let j = 0; j < 3; j++) {
      const src = sources[indices[i + j]] + 8
      if (!raw.readUInt32LE(src)) {
        const k = 127 / Math.hypot(nx, ny, nz)
        raw.writeInt8(Math.round(nx * k), src)
        raw.writeInt8(Math.round(ny * k), src + 1)
        raw.writeInt8(Math.round(nz * k), src + 2)
      }
      dot += nx * raw.readInt8(src) + ny * raw.readInt8(src + 1) + nz * raw.readInt8(src + 2)
    }
    // Evitar invertir el sombreado de las caras muy delgadas tras el redondeo.
    const first = indices[i], second = indices[i + 1], third = indices[i + 2]
    indices[size++] = first
    indices[size++] = dot < 0 ? third : second
    indices[size++] = dot < 0 ? second : third
  }
  return indices.subarray(0, size)
}

// El error absoluto se expresa en unidades de 0,1 mm. Se ponderan las normales
// para penalizar los cambios de curvatura en la carrocería y la tornillería.
function simplify(indices, sources) {
  if (indices.length < 600 || ratio === 1) return indices
  const positions = new Float32Array(sources.length * 3)
  const normals = new Float32Array(sources.length * 3)
  for (let i = 0; i < sources.length; i++) {
    for (let axis = 0; axis < 3; axis++) {
      positions[i * 3 + axis] = raw.readInt16LE(sources[i] + axis * 2)
      normals[i * 3 + axis] = raw.readInt8(sources[i] + 8 + axis) / 127
    }
  }
  const target = 3 * Math.max(120, Math.round(indices.length / 3 * ratio))
  const [result] = MeshoptSimplifier.simplifyWithAttributes(
    indices, positions, 3, normals, 3, [2, 2, 2], null, target, 34, ['ErrorAbsolute', 'Prune'],
  )
  return result.length ? clean(result, sources) : indices
}

// El primer búfer contiene los datos comprimidos. El segundo reserva las
// direcciones de destino para el decodificador, sin duplicar los datos.
const chunks = []
let packed = 0, unpacked = 0
const align = n => Math.ceil(n / 4) * 4
function accessor(data, byteStride, componentType, type, extra = {}) {
  const count = data.byteLength / byteStride
  const indices = type === 'SCALAR'
  const mode = indices ? 'TRIANGLES' : 'ATTRIBUTES'
  const bytes = new Uint8Array(data.buffer, data.byteOffset, data.byteLength)
  const encoded = MeshoptEncoder.encodeGltfBuffer(bytes, count, byteStride, mode)
  const compression = { buffer: 0, byteOffset: packed, byteLength: encoded.length, byteStride, count, mode }
  const view = {
    buffer: 1, byteOffset: unpacked, byteLength: data.byteLength,
    target: indices ? 34963 : 34962,
    extensions: { EXT_meshopt_compression: compression },
  }
  if (!indices) view.byteStride = byteStride
  chunks.push(encoded, Buffer.alloc(align(encoded.length) - encoded.length))
  packed += align(encoded.length)
  unpacked += align(data.byteLength)
  const bufferView = gltf.bufferViews.push(view) - 1
  return gltf.accessors.push({ bufferView, componentType, type, count, ...extra }) - 1
}

let triangles = 0, vertices = 0
function primitive(batch) {
  if (!materials[batch.material]) throw new Error(`Material desconocido: ${batch.material}`)
  const { indices: original, sources, owners } = indexBatch(batch)
  const indices = simplify(clean(original, sources), sources)
  if (!indices.length) return null
  const [remap, count] = MeshoptEncoder.reorderMesh(indices, true, true)
  if (trace) {
    const labels = new Uint32Array(count)
    for (let i = 0; i < remap.length; i++) {
      if (remap[i] !== 0xffffffff) labels[remap[i]] = owners[i]
    }
    for (let i = 0; i < indices.length; i += 3) {
      const a = labels[indices[i]], b = labels[indices[i+1]], c = labels[indices[i+2]]
      faceIds.push(a === b && b === c ? a : 0)
    }
  }
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity]
  const positions = Buffer.alloc(count * 8)
  const normals = Buffer.alloc(count * 4)
  for (let i = 0; i < remap.length; i++) {
    const dest = remap[i]
    if (dest === 0xffffffff) continue
    const src = sources[i]
    raw.copy(positions, dest * 8, src, src + 6)
    raw.copy(normals, dest * 4, src + 8, src + 11)
    for (let axis = 0; axis < 3; axis++) {
      const value = raw.readInt16LE(src + axis * 2)
      min[axis] = Math.min(min[axis], value)
      max[axis] = Math.max(max[axis], value)
    }
  }
  triangles += indices.length / 3
  vertices += count
  return {
    material: batch.material,
    attributes: {
      POSITION: accessor(positions, 8, 5122, 'VEC3', { min, max }),
      NORMAL: accessor(normals, 4, 5120, 'VEC3', { normalized: true }),
    },
    indices: count <= 65535
      ? accessor(new Uint16Array(indices), 2, 5123, 'SCALAR')
      : accessor(indices, 4, 5125, 'SCALAR'),
  }
}

for (const { batches, ...extras } of groups) {
  extras.offset = offsetAt(extras.id, 1)
  const before = triangles
  const children = []
  const subsets = Map.groupBy(batches, batch => batch.subset || '')
  for (const key of ['', ...Array.from(subsets.keys()).filter(Boolean)]) {
    if (trace) faceIds = trace.faces[key || extras.id] = []
    const primitives = subsets.get(key).map(primitive).filter(Boolean)
    if (!primitives.length) throw new Error(`Grupo sin geometría: ${extras.id}`)
    const mesh = gltf.meshes.push({ name: key || extras.label, primitives }) - 1
    children.push(gltf.nodes.push({ name: key || undefined, mesh, scale: [unit, unit, unit] }) - 1)
  }
  const root = gltf.nodes.push({ name: extras.id, extras, children }) - 1
  gltf.scenes[0].nodes.push(root)
  console.log(`${extras.id}   ${batches.reduce((n, b) => n + b.count / 3, 0)} → ${triangles - before} triángulos`)
}

gltf.buffers = [
  { byteLength: packed },
  { byteLength: unpacked, extensions: { EXT_meshopt_compression: { fallback: true } } },
]
const json = Buffer.from(JSON.stringify(gltf))
const length = align(json.length)
const header = Buffer.alloc(20)
header.write('glTF')
header.writeUInt32LE(2, 4)
header.writeUInt32LE(28 + length + packed, 8)
header.writeUInt32LE(length, 12)
header.write('JSON', 16)
const binary = Buffer.alloc(8)
binary.writeUInt32LE(packed)
binary.write('BIN', 4)
const file = Buffer.concat([header, json, Buffer.alloc(length - json.length, 32), binary, ...chunks])
await mkdir('web/public/model', { recursive: true })
await writeFile('web/public/model/sj413q.glb', file)
if (trace) {
  trace.sha256 = createHash('sha256').update(file).digest('hex')
  await writeFile('.work/raw/trace.json', JSON.stringify(trace))
}
console.log(`${groups.length} grupos, ${vertices} vértices, ${triangles} triángulos, ${raw.length} → ${file.length} bytes`)
