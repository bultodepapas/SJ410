// Prueba opcional de cruces entre fotogramas. Requiere c++ con soporte para C++17.
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { offsetAt, relativeOffsetAt, stroke } from '../web/src/explosion.js'

const glb = await readFile('web/public/model/sj413q.glb')
const trace = process.argv.includes('--objects') ? JSON.parse(await readFile('.work/raw/trace.json')) : null
const report = { sha256: createHash('sha256').update(glb).digest('hex') }
if (trace) assert.equal(trace.sha256, report.sha256, 'Actualizar las etiquetas con node model/pack.mjs --trace')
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
  const line = node.name.startsWith(id + '_') ? node.name : null
  const bytes = Buffer.concat(chunks)
  await writeFile(join(dir, pieces.length + '.dat'), bytes)
  if (trace) {
    const owners = Uint32Array.from(trace.faces[line || id])
    assert.equal(owners.length, bytes.length / 72)
    await writeFile(join(dir, pieces.length + '.idx'), Buffer.from(owners.buffer))
  }
  pieces.push({ id, line })
}

function position({ id, line }, t) {
  const base = offsetAt(id, t)
  if (!line) return base
  return relativeOffsetAt(line, t).map((d, i) => d + base[i])
}

function sweep(objects = false) {
  const requests = [], cases = []
  for (const [i, a] of pieces.entries()) {
    for (const [j, b] of pieces.entries()) {
      if (j <= i || (!objects && a.id === b.id)) continue
      // Comprobar también posibles cruces dentro de los conjuntos que se abren.
      const key = [a.id, b.id].sort().join(' / ')
      if (objects && !['body / cabin', 'body / body', 'cabin / cabin', 'engine / frame'].includes(key)) continue
      const n = objects ? 24 : (a.line || b.line || key === 'cabin / engine' ? 96 : 24)
      let previous
      for (let k = 0; k <= 28 * n; k++) {
        const t = k / (n * stroke)
        const target = position(b, t)
        const d = position(a, t).map((v, axis) => 1000 * (v - target[axis]))
        if (previous && d.every((v, axis) => Math.abs(v - previous[axis]) < 1e-8)) continue
        previous = d
        cases.push({ key: objects ? [a.line || a.id,b.line || b.id].join(' / ') : key, frame: 144 + k / n })
        requests.push([i, j, ...d].join(' '))
      }
    }
  }
  const result = execFileSync(join(dir, 'sweep'), objects ? ['--objects'] : [], {
    cwd: dir, input: requests.join('\n'), encoding: 'utf8', maxBuffer: 10e6,
  }).trim().split('\n')
  assert.equal(result.length, cases.length)
  if (objects) {
    const rest = requests.filter((_, i) => cases[i].frame === 144)
    const fine = execFileSync(join(dir, 'sweep'), ['--rest'], {
      cwd: dir, input: rest.join('\n'), encoding: 'utf8',
    }).trim().split('\n')
    const contacts = new Map()
    for (const row of fine) {
      const v = row.split(' ').map(Number)
      for (let j = 1; j < v.length; j += 3) contacts.set(v[j] + '-' + v[j+1], v[j+2])
    }
    return summarize(cases, result, contacts)
  }
  const hits = cases.filter((_, i) => result[i] === '1')
  const base = new Set(hits.filter(r => r.frame === 144).map(r => r.key))
  const added = hits.filter(r => !base.has(r.key))
  console.log(cases.length, 'consultas,', base.size, 'pares iniciales,', added.length, 'cruces en pares nuevos')
  report.systems = { cases: cases.length, initial: [...base], added }
  assert.deepEqual(added.slice(0, 10), [])
}

function summarize(cases, result, contacts) {
  report.components = {}
  const baseline = new Set(), added = new Map(), borderline = new Map()
  for (const [i, {key, frame}] of cases.entries()) {
    const item = report.components[key] ??= { initial: [], samples: 0, unassigned: 0, added: [] }
    item.samples++
    const values = result[i].split(' ').map(Number)
    assert.equal(values.length, 1 + 3 * values[0])
    for (let j = 1; j < values.length; j += 3) {
      const a = values[j], b = values[j+1], count = values[j+2]
      if (!a || !b) {
        item.unassigned += count
        continue
      }
      const pair = a + '-' + b
      if (frame === 144) {
        baseline.add(pair)
        item.initial.push([trace.objects[a], trace.objects[b]])
      } else if (!baseline.has(pair) && !added.has(pair) && !borderline.has(pair)) {
        const hit = { frame, objects: [trace.objects[a],trace.objects[b]] }
        if (contacts.has(pair)) {
          borderline.set(pair, { ...hit, initialFine: contacts.get(pair) })
        } else {
          item.added.push(hit)
          added.set(pair, hit)
        }
      }
    }
  }
  report.borderline = Array.from(borderline.values())
  console.log(cases.length, 'consultas por objeto,', baseline.size, 'pares iniciales,',
    borderline.size, 'solo con filtro fino en reposo,', added.size, 'nuevos')
  return Array.from(added.values())
}

try {
  const source = fileURLToPath(new URL('./assembly-sweep.cpp', import.meta.url))
  execFileSync('c++', ['-std=c++17', '-O3', source, '-o', join(dir, 'sweep')])
  for (const root of scene.children) {
    for (const node of root.children) await exportTriangles(root, node)
  }
  assert.equal(pieces.length, 26)
  sweep()
  if (trace) {
    const added = sweep(true)
    await writeFile('.work/despiece-objetos.json', JSON.stringify(report, null, 2) + '\n')
    assert.deepEqual(added.slice(0, 10), [])
  }
} finally {
  await rm(dir, { recursive: true, force: true })
}
