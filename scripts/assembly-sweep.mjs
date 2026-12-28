// Prueba opcional de cruces entre fotogramas. Requiere c++ con soporte para C++17.
import { execFileSync } from 'node:child_process'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { offsetAt, relativeOffsetAt, stroke } from '../web/src/explosion.js'

const glb = await readFile('web/public/model/sj413q.glb')
const { scene } = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(
  glb.buffer.slice(glb.byteOffset, glb.byteOffset + glb.byteLength), '')
scene.updateMatrixWorld(true)
const dir = await mkdtemp(join(tmpdir(), 'sj413q-'))
const pieces = []

async function exportTriangles(root, node) {
  const chunks = [], point = new Vector3()
  node.traverse(obj => {
    if (!obj.isMesh) return
    const { index, attributes } = obj.geometry
    const coords = new Float64Array(index.count * 3)
    for (let i = 0; i < index.count; i++) {
      point.fromBufferAttribute(attributes.position, index.getX(i)).applyMatrix4(obj.matrixWorld)
        .multiplyScalar(1000).toArray(coords, 3 * i)
    }
    chunks.push(Buffer.from(coords.buffer))
  })
  const id = root.userData.id
  const line = node.name.startsWith('brakes_') ? node.name : null
  await writeFile(join(dir, pieces.length + '.dat'), Buffer.concat(chunks))
  pieces.push({ id, line })
}

function position({ id, line }, t) {
  const base = offsetAt(id, t)
  if (!line) return base
  return relativeOffsetAt(line, t).map((d, i) => d + base[i])
}

function sweep() {
  const requests = [], cases = []
  for (const [i, a] of pieces.entries()) {
    for (const [j, b] of pieces.entries()) {
      if (j <= i || a.id === b.id) continue
      // Refinar las líneas de freno y el despeje del tablero frente al motor.
      const key = [a.id, b.id].sort().join(' / ')
      const n = a.line || b.line || key === 'cabin / engine' ? 96 : 24
      let previous
      for (let k = 0; k <= 28 * n; k++) {
        const t = k / (n * stroke)
        const target = position(b, t)
        const d = position(a, t).map((v, axis) => 1000 * (v - target[axis]))
        if (previous && d.every((v, axis) => Math.abs(v - previous[axis]) < 1e-8)) continue
        previous = d
        cases.push({ key, frame: 144 + k / n })
        requests.push([i, j, ...d].join(' '))
      }
    }
  }
  const result = execFileSync(join(dir, 'sweep'), [], {
    cwd: dir, input: requests.join('\n'), encoding: 'utf8', maxBuffer: 10e6,
  }).trim().split('\n')
  assert.equal(result.length, cases.length)
  const hits = cases.filter((_, i) => result[i] === '1')
  const base = new Set(hits.filter(r => r.frame === 144).map(r => r.key))
  const added = hits.filter(r => !base.has(r.key))
  console.log(cases.length, 'consultas,', base.size, 'pares iniciales,', added.length, 'cruces en pares nuevos')
  assert.deepEqual(added.slice(0, 10), [])
}

try {
  execFileSync('c++', ['-std=c++17', '-O3', 'scripts/assembly-sweep.cpp', '-o', join(dir, 'sweep')])
  for (const root of scene.children) {
    for (const node of root.children) await exportTriangles(root, node)
  }
  assert.equal(pieces.length, 23)
  sweep()
} finally {
  await rm(dir, { recursive: true, force: true })
}
