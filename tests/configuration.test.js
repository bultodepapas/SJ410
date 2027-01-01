import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { Box3, Vector3 } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { configUrl, differences, original, readConfig, mountedSpots } from '../web/src/configuration.js'
import { bodyPaint, paints } from '../web/src/paint.js'
import { bullbarPieces } from '../web/src/bullbar.js'
import { indexVehicle, inspection } from '../web/src/pieces.js'
import { mountSuspension, suspensionAsset } from '../web/src/suspension.js'
import { mountFlares } from '../web/src/flares.js'
import { vehicleFinish } from '../web/src/photography.js'
import { offsetAt } from '../web/src/explosion.js'
import trace from '../web/src/espirales.json' with { type: 'json' }

test('el enlace a la última suspensión carga el GLB del índice actual y respeta la copia sin conexión', () => {
  const base = 'https://sj410.vercel.app/'
  assert.equal(readConfig(base).springs, 'stock')
  const latest = readConfig(base + '?suspension=latest')
  assert.equal(latest.springs, 'd86')
  assert.equal(configUrl(base, latest), base + '?suspension=d86')
  assert.equal(suspensionAsset({}), './model/espirales.glb?v=' + trace.sha256)
  const local = 'data:model/gltf-binary;base64,AA=='
  assert.equal(suspensionAsset({'model/espirales.glb':local}), local)
})

test('las combinaciones se comparten sin perder la ruta ni los demás parámetros', () => {
  const base = 'https://example.org/sj/?lang=es#visor'
  const links = new Set()
  for (const {hex: paint} of paints) for (const bullbar of [false,true]) {
    for (const rack of [false,true]) for (const springs of ['stock','d86']) {
      const options = { ...original, paint, bullbar, rack, springs }
      const url = configUrl(base, options)
      links.add(url)
      assert.deepEqual(readConfig(url), options)
      assert.equal(configUrl(url, original), base)
      assert.equal(differences(options).length, (paint !== original.paint) + !bullbar + !rack + (springs !== 'stock'))
    }
  }
  assert.equal(links.size, 48)
  const old = 'https://example.org/?suspension=r75&techo=e3aa12'
  assert.equal(readConfig(old.replace('r75', 'd79')).springs, 'd86')
  assert.equal(readConfig(old.replace('r75', 'd84')).springs, 'd86')
  assert.equal(readConfig(old).springs, 'd86')
  assert.equal(configUrl(old, readConfig(old)), old.replace('r75', 'd86'))
  assert.equal(readConfig('https://example.org/?color=AaFF8C').paint, '#aaff8c')
  assert.deepEqual(readConfig('https://example.org/?color=fff&mataburros=no&parrilla=2&suspension=xyz'), original)
})

test('el acabado y el polvo se comparten y restablecen de forma independiente', () => {
  const base = 'https://example.org/sj/?lang=es&color=abba12&parrilla=0#visor'
  const initial = readConfig(base)
  assert.equal(initial.satin, false)
  assert.equal(initial.dust, true)
  for (const satin of [false, true]) for (const dust of [false, true]) {
    const options = { ...initial, satin, dust }
    const url = configUrl(base, options)
    const params = new URL(url).searchParams
    assert.equal(params.get('satinado'), satin ? '1' : null)
    assert.equal(params.get('polvo'), dust ? null : '0')
    assert.deepEqual(readConfig(url), options)
    assert.equal(differences(options).length, 2 + satin + !dust)
    assert.equal(configUrl(url, initial), base)
  }
  assert.deepEqual(readConfig('https://example.org/?polvo=no&satinado=2'), original)
})

test('los enlaces de pintura guardan cada pieza y validan los acabados', () => {
  const base = 'https://example.org/?lang=es#visor'
  const colors = { seats: '#782736', piping: '#eee6cd', rims: '#ba824f', roof: '#eee6cd', flareColor: '#152835', bumper: '#000000' }
  for (const finish of ['color', 'inox', 'cromo', 'rugoso']) {
    const config = { ...original, ...colors, finish, flares: 'plain', bullbar: false }
    const url = configUrl(base, config)
    assert.deepEqual(readConfig(url), config)
    assert.equal(configUrl(url, original), base)
  }
  assert.deepEqual(readConfig('https://example.org/?asientos=no&ribetes=123&rines=red&techo=fff&colorAletines=1234567&defensas=0&acabado=constructor'), original)
})

test('los tres estados de los aletines conservan las demás opciones en el enlace', () => {
  const base = 'https://example.org/sj/?lang=es&satinado=1&polvo=0&suspension=d86#visor'
  const initial = readConfig(base)
  assert.equal(initial.flares, 'on')
  for (const [flares, param] of [['on', null], ['off', '0'], ['plain', 'original']]) {
    const options = { ...initial, flares }
    const url = configUrl(base, options)
    assert.equal(new URL(url).searchParams.get('aletines'), param)
    assert.deepEqual(readConfig(url), options)
    assert.equal(differences(options).length, flares === 'on' ? 3 : 4)
    assert.equal(configUrl(url, initial), base)
  }
  assert.deepEqual(readConfig('https://example.org/?aletines=xyz'), original)
})

async function model(name) {
  const bytes = await readFile(new URL('../web/public/model/'+name+'.glb', import.meta.url))
  if (name === 'espirales') assert.equal(createHash('sha256').update(bytes).digest('hex'), trace.sha256)
  return new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
    .parseAsync(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), '')
}

test('los aletines siguen a la carrocería y conservan la pintura, la selección y los espirales', async () => {
  const [vehicle, arches, coils] = await Promise.all(['sj413q', 'aletines', 'espirales'].map(model))
  const scene = vehicle.scene
  const electrical = scene.clone()
  vehicleFinish(scene)
  const index = vehicle.index = indexVehicle(scene)
  const body = scene.getObjectByName('body')
  const stock = body.userData.parts
  const oldCount = index.objects.size
  const set = mountFlares(vehicle, arches.scene)
  assert.ok(indexVehicle(electrical), 'El banco eléctrico conserva las caras originales')
  assert.equal(index.objects.size, oldCount - 4 + 112)
  const panels = [...index.objects.values()].filter(p => /^(Front wing|Quarter panel)(\.001)?( · sin perforar)?$/.test(p.label))
  assert.equal(panels.length, 8)
  const paint = bodyPaint(scene)
  const select = inspection(scene.children, index)
  const springs = mountSuspension(vehicle, coils.scene)
  const kit = [...index.objects.values()].filter(p => p.label.startsWith('A45 / '))
  assert.equal(kit.length, 104)
  assert.ok(![...index.objects.values()].some(p => /^(Arch \/ push rivet|Flared wheel lip|R41 \/ Allen )/.test(p.label)))
  for (const batch of index.batches.values()) {
    let cursor = 0
    for (const span of batch.spans) {
      assert.equal(span.start, cursor)
      cursor += span.count
    }
    assert.equal(cursor, batch.mesh.geometry.index.count)
  }
  const visible = piece => {
    const [{ mesh }] = piece.batches
    for (let o = mesh; o; o = o.parent) if (!o.visible) return false
    return true
  }
  const shell = kit.find(p => p.label.endsWith('Aletín de fibra'))
  const [batch] = shell.batches
  const hit = { object: batch.mesh, faceIndex: batch.spans.find(s => s.piece === shell).start / 3 }
  assert.equal(select.select(hit, body, false), shell)
  select.hide()
  for (const [flares, t] of [['off', 0], ['plain', .4], ['on', 1], ['on', 0]]) {
    body.position.fromArray(offsetAt('body', t))
    const excluded = bullbarPieces(index)
    springs(t > 0, excluded)
    select.exclude(excluded)
    paint('#c89d64')
    set({ ...original, flares, satin: true })
    assert.equal(kit.filter(visible).length, flares === 'on' ? 104 : 0)
    assert.equal(body.userData.parts, stock - 4 + 4 + (flares === 'on' ? 104 : 0))
    assert.equal(panels.filter(visible).length, 4)
    for (const p of panels.filter(visible)) {
      assert.equal(p.label.endsWith('sin perforar'), flares === 'plain')
      const [panel] = p.batches
      assert.equal(panel.material.color.getHexString(), 'c89d64')
      assert.deepEqual(panel.mesh.getWorldPosition(new Vector3()), body.position)
    }
    assert.ok(select.hidden.has(shell))
  }
  select.undo()
  assert.equal(select.hidden.size, 0)
  assert.equal(index.find(hit), shell)
})

test('D86 sustituye el sistema de ejes sin superponer ballestas y conserva el índice de selección', async () => {
  const [vehicle, extra] = await Promise.all([model('sj413q'), model('espirales')])
  const groups = vehicle.scene.children
  const axle = groups.find(g => g.userData.id === 'axles')
  const stock = axle.children[0]
  const count = axle.userData.parts
  const rack = groups.find(g => g.userData.id === 'rack')
  assert.equal(rack.userData.parts, 626)
  vehicle.scene.traverse(o => {
    if (o.material?.userData.lamp === 'roof') assert.ok(rack.getObjectById(o.id))
  })
  const index = vehicle.index = indexVehicle(vehicle.scene)
  const pieces = inspection(groups, index)
  const guard = bullbarPieces(index)
  const size = index.objects.size
  const apply = mountSuspension(vehicle, extra.scene)
  const alternative = axle.children[1]
  const springs = [...index.objects.values()].filter(p => p.label.endsWith('/ Resorte unico'))
  assert.equal(springs.length, 4)
  assert.equal(groups.length, 20)
  assert.equal(alternative.visible, false)
  assert.equal(index.objects.size, size + 2882)
  const steering = groups.find(g => g.userData.id === 'steer')
  const updates = new Map([...index.objects].filter(([id]) => String(id).startsWith('d86-'))
    .map(([, p]) => [p.label, p.group.userData.id]))
  assert.equal([...updates.keys()].filter(n => n.startsWith('D86 | ')).length, 435)
  for (const corner of ['DI', 'DD', 'TI', 'TD']) {
    for (const name of ['Resorte unico', 'Amortiguador cuerpo', 'Amortiguador vastago']) {
      assert.equal(updates.get('D86 | ' + corner + ' / ' + name), 'axles')
    }
  }
  for (const side of ['I','D']) {
    assert.equal(updates.get('D86 | E1 placa principal ' + side), 'axles')
    assert.equal(updates.get('D86 | T24 oreja exterior ' + side), 'axles')
  }
  assert.equal(updates.get('D86 | PH diagonal cara superior'), 'axles')
  assert.equal(updates.get('Front channel'), 'frame')
  assert.equal(updates.get('Hanger rod.003'), 'fuel')
  assert.equal(updates.get('Rear exhaust'), 'fuel')
  assert.equal(updates.get('R75 / Anillo del cubo'), 'cabin')
  for (let i = 0; i < 3; i++) assert.equal(updates.get('U · D78 line ' + i + ' adaptor'), 'brakes')
  const baseParts = new Map(groups.map(g => [g, g.userData.parts]))
  const deltas = { axles: -245, steer: 32, frame: -38, drive: -6, brakes: 3, fuel: -264 }
  const centers = []
  for (const piece of springs) {
    assert.equal(piece.group, axle)
    const [batch] = piece.batches
    const hit = {object: batch.mesh, faceIndex: batch.spans.find(s => s.piece === piece).start / 3}
    assert.equal(index.find(hit), piece)
    const box = new Box3()
    const geo = batch.mesh.geometry
    for (const span of batch.spans.filter(s => s.piece === piece)) {
      for (let i = span.start; i < span.start + span.count; i++) {
        box.expandByPoint(new Vector3().fromBufferAttribute(geo.attributes.position, geo.index.getX(i)))
      }
    }
    centers.push(box.getCenter(new Vector3()).multiplyScalar(.0001))
  }
  assert.equal(centers.filter(p => p.z > 0).length, 2)
  assert.equal(centers.filter(p => p.x < 1).length, 2)
  assert.ok(centers.every(p => p.y > .05 && p.y < .6))
  for (const t of [0,.1,.5,1,0]) {
    axle.position.fromArray(offsetAt('axles', t))
    for (const coils of [true,false]) {
      const excluded = new Set(guard)
      apply(coils, excluded)
      pieces.exclude(excluded)
      assert.equal(steering.children[0].visible, !coils)
      for (const [group, parts] of baseParts) {
        assert.equal(group.userData.parts, parts + (coils ? deltas[group.userData.id] || 0 : 0))
        for (const child of group.children) {
          if (child.userData.revision === 'D86') assert.equal(child.visible, coils)
        }
      }
      for (const [id, piece] of index.objects) {
        if (!updates.has(piece.label) || ['axles','steer','frame','drive','fuel'].includes(piece.group.userData.id)) continue
        assert.equal(excluded.has(piece), coils && !String(id).startsWith('d86-'), piece.label)
      }
      assert.equal(stock.visible, !coils)
      assert.equal(alternative.visible, coils)
      assert.equal(axle.userData.parts, coils ? 962 : count)
      assert.equal(excluded.size, guard.size + (coils ? 82 : 0))
      assert.deepEqual(alternative.getWorldPosition(new Vector3()), stock.getWorldPosition(new Vector3()))
      if (coils) {
        const piece = springs[0], [batch] = piece.batches
        const faceIndex = batch.spans.find(s => s.piece === piece).start / 3
        assert.equal(pieces.select({ object: batch.mesh, faceIndex }, axle, false), piece)
        assert.ok(pieces.canHide(axle))
        pieces.hide()
        assert.ok(pieces.hidden.has(piece))
        pieces.undo()
        assert.equal(pieces.hidden.size, 0)
      }
    }
  }
  pieces.exclude(new Set())
  vehicle.scene.traverseVisible(mesh => {
    if (mesh.isMesh) assert.equal(Array.isArray(mesh.material), false)
  })
})

test('las exploradoras conservan su selección por grupo incluso sin el soporte', () => {
  const base = 'https://example.org/sj/'
  for (let i = 0; i < 32; i++) {
    const pods = !!(i & 1), pillar = !!(i & 2), roofLights = !!(i & 4)
    const bullbar = !!(i & 8), rack = !!(i & 16)
    const state = { ...original, pods, pillar, roofLights, bullbar, rack }
    const link = configUrl(base, state)
    assert.deepEqual(readConfig(link), state)
    assert.deepEqual(mountedSpots(state), { pods: pods && bullbar, pillar, roof: roofLights && rack })
    assert.equal(configUrl(link, original), base)
  }
  assert.deepEqual(readConfig(base + '?exploradoras=techo,x'), original)
  assert.deepEqual(mountedSpots(readConfig(base + '?exploradoras=0')), { pods: false, pillar: false, roof: false })
})

test('el enlace conserva cada nivel de polarizado, incluido cero, y valida el tinte', () => {
  const base = 'https://example.org/?lang=es#carro'
  const options = { ...original, windshield: 0, sideGlass: 47, rearGlass: 100, tint: '#ac7144' }
  const link = configUrl(base, options)
  assert.deepEqual(readConfig(link), options)
  assert.equal(configUrl(link, original), base)
  assert.deepEqual(readConfig(base.split('#')[0] + '&parabrisas=-1&puertas=101&traseros=&tinte=red'), original)
})
