import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import test from 'node:test'
import { Raycaster, Vector3 } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import trace from '../web/src/aletines.json' with { type: 'json' }
import { indexVehicle } from '../web/src/pieces.js'

// ejes_XZ_mm de docs/aletines/datos/SJ413Q_1984_Aletines_R75.json.
// Los dos lados comparten las coordenadas longitudinales y las alturas.
const axes = {
  'Front wing': [
    [-362.8, 386.871], [-222.815, 496.763], [-39.863, 545.66],
    [177.27, 510.933], [346.649, 399.081], [438.031, 246.886],
  ],
  'Quarter panel': [
    [1590.006, 239.013], [1692.572, 399.916], [1867.177, 497.845],
    [2098.291, 518.298], [2302.683, 448.236], [2437.828, 314.28],
  ],
}

test('el GLB de aletines identifica 112 piezas y abre los 24 pasos solo en la chapa perforada', async () => {
  const bytes = await readFile(new URL('../web/public/model/aletines.glb', import.meta.url))
  assert.equal(createHash('sha256').update(bytes).digest('hex'), trace.sha256)
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  const { scene } = await loader.parseAsync(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), '')
  scene.updateMatrixWorld(true)
  const body = scene.getObjectByName('body')
  const index = indexVehicle(scene, trace)
  assert.ok(index)
  assert.equal(index.objects.size, 112)
  const labels = new Set()
  for (const piece of index.objects.values()) {
    assert.equal(piece.group, body)
    assert.ok(piece.batches.size)
    labels.add(piece.label)
  }
  assert.equal(labels.size, 112)
  for (const corner of ['DI', 'DD', 'TI', 'TD']) {
    assert.equal([...labels].filter(name => name.startsWith('A45 / ' + corner + ' · ')).length, 26)
  }

  const drilled = body.children.find(child => child.name === 'drilled')
  const plain = body.children.find(child => child.name === 'plain')
  assert.ok(drilled && plain)
  // En el GLB, +Z apunta a la izquierda del conductor. Limitar cada rayo
  // al costado cercano evita confundirlo con el panel de la otra cara.
  for (const side of [1, -1]) {
    const direction = new Vector3(0, 0, -side)
    for (const [base, points] of Object.entries(axes)) {
      const panel = base + (side === 1 ? '' : '.001')
      for (const [i, [x, height]] of points.entries()) {
        function probe(dx, dy, open) {
          const origin = new Vector3(x + dx, height + dy, side * 800).multiplyScalar(.001)
          const ray = new Raycaster(origin, direction, 0, .2)
          const at = panel + ' · paso ' + (i + 1) + ' · desplazamiento (' + dx + ', ' + dy + ') mm'
          const [solid] = ray.intersectObject(plain)
          assert.equal(solid && index.find(solid)?.label, panel + ' · sin perforar', at)
          const [hit] = ray.intersectObject(drilled)
          if (open) assert.ok(!hit, at)
          else assert.equal(hit && index.find(hit)?.label, panel, at)
        }
        // Paso nominal Ø7 mm. Muestrear dentro y fuera en cuatro direcciones.
        probe(0, 0, true)
        for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          probe(3 * u, 3 * v, true)
          probe(4 * u, 4 * v, false)
        }
      }
    }
  }
})
