// Derivar un índice de selección compacto sin modificar el GLB ni duplicar vértices.
// Usar la traza del mismo empaquetado (node model/pack.mjs --trace).
import { readFile, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'

const root = new URL('../', import.meta.url)
const glb = await readFile(new URL('web/public/model/sj413q.glb', root))
const { sha256, objects, faces } = JSON.parse(await readFile(process.argv[2] || '.work/raw/trace.json', 'utf8'))
if (sha256 !== createHash('sha256').update(glb).digest('hex')) {
  throw new Error('La traza no corresponde al SJ413Q publicado.')
}

// Los índices de cara del raycaster empiezan en cero para cada primitiva.
const { scenes, nodes, meshes, accessors } = JSON.parse(glb.subarray(20, 20 + glb.readUInt32LE(12)))
const branches = {}
for (const rootId of scenes[0].nodes) {
  const group = nodes[rootId]
  for (const nodeId of group.children) {
    const node = nodes[nodeId]
    const name = node.name || group.extras.id
    const ids = faces[name]
    let cursor = 0
    branches[name] = meshes[node.mesh].primitives.map(({ indices }) => {
      const stop = cursor + accessors[indices].count / 3
      const runs = []
      while (cursor < stop) {
        const first = cursor, id = ids[cursor++]
        while (cursor < stop && ids[cursor] === id) cursor++
        runs.push(id, cursor - first)
      }
      return runs
    })
    if (cursor !== ids.length) throw new Error('Traza incompleta en ' + name)
  }
}
await writeFile(new URL('web/src/pieces.json', root), JSON.stringify({ sha256, objects, branches }) + '\n')
console.log(objects.length - 1, 'objetos de Blender ·', sha256)
