// Blender 5.3 no necesita un decodificador Meshopt si desempaquetamos el GLB antes.
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { gzipSync } from 'node:zlib'
import { MeshoptDecoder } from 'meshoptimizer'
import { offsetAt, relativeOffsetAt, stroke } from '../web/src/explosion.js'

await MeshoptDecoder.ready
const source = await readFile('web/public/model/sj413q.glb')
const end = 20 + source.readUInt32LE(12)
const doc = JSON.parse(source.toString('utf8', 20, end))
for (const node of doc.nodes) {
  const line = node.name?.startsWith('brakes_')
  const id = line ? node.name : node.extras?.id
  if (!id) continue
  const sample = line ? relativeOffsetAt : offsetAt
  node.extras ??= {}
  node.extras.offset = sample(id, 1)
  node.extras.path = Array.from({ length: stroke + 1 }, (_, i) => sample(id, i / stroke)).flat()
}
const bytes = Buffer.alloc(doc.buffers[1].byteLength)
const extension = 'EXT_meshopt_compression'
for (const view of doc.bufferViews) {
  const ext = view.extensions[extension]
  const start = end + 8 + ext.byteOffset
  const input = source.subarray(start, start + ext.byteLength)
  const output = bytes.subarray(view.byteOffset, view.byteOffset + view.byteLength)
  MeshoptDecoder.decodeGltfBuffer(output, ext.count, ext.byteStride, input, ext.mode, ext.filter)
  view.buffer = 0
  delete view.extensions[extension]
  if (!Object.keys(view.extensions).length) delete view.extensions
}
doc.buffers = [{ byteLength: bytes.length }]
for (const key of ['extensionsUsed', 'extensionsRequired']) {
  doc[key] = doc[key].filter(name => name !== extension)
}
const json = Buffer.from(JSON.stringify(doc))
const padded = Buffer.alloc((json.length + 3) & ~3, 32)
json.copy(padded)
const header = Buffer.from(source.subarray(0, 20))
header.writeUInt32LE(28 + padded.length + bytes.length, 8)
header.writeUInt32LE(padded.length, 12)
const binary = Buffer.from(source.subarray(end, end + 8))
binary.writeUInt32LE(bytes.length, 0)
await mkdir('.work', { recursive: true })
await writeFile('.work/sj413q.glb.gz', gzipSync(Buffer.concat([header, padded, binary, bytes])))
