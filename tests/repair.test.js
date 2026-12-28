import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { AnimationMixer, Box3, LoopOnce } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { internalSystems } from '../web/src/internals.js'

const load = file => readFile(new URL('../' + file, import.meta.url))
const data = async name => JSON.parse(await load('docs/reparacion/datos/' + name + '.json'))

test('los internos conservan las 1.232 piezas y la liberación real del disco al pasar a otra marcha', async () => {
  const bytes = await load('web/public/model/internals.glb')
  const { scene, animations } = await new GLTFLoader().parseAsync(
    bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), '')
  assert.equal(animations.length, 1)
  assert.ok(animations[0].validate())
  assert.equal(animations[0].duration, 5)
  const groups = internalSystems(scene)
  assert.deepEqual(groups.map(g => g.meshes.length), [84,88,94,46,8,547,141,224])
  const named = new Map()
  scene.traverse(o => { if (o.userData.part) named.set(o.userData.part, o) })
  assert.equal(named.size, 1232)
  const mixer = new AnimationMixer(scene)
  const clip = mixer.clipAction(animations[0]).setLoop(LoopOnce, 1).play()
  clip.clampWhenFinished = true
  const position = f => {
    clip.paused = false
    mixer.setTime((f - 31) / 24)
    scene.updateMatrixWorld(true)
  }
  function clutchGaps() {
    const [flywheel, disc, plate] = ['Flywheel', 'Clutch disc', 'Pressure plate'].map(name =>
      new Box3().setFromObject(named.get(name), true))
    return [(disc.min.x-flywheel.max.x)*1000, (plate.min.x-disc.max.x)*1000]
  }
  for (let f = 31; f <= 151; f += .5) {
    position(f)
    const gaps = clutchGaps()
    assert.ok(gaps.every(g => g >= -.0001), 'solape F' + f)
    if (f === 31) assert.ok(gaps.every(g => Math.abs(g) < .0001))
    if (f === 75) assert.ok(Math.abs(gaps[0]-.65)<.001 && Math.abs(gaps[1]-.95)<.001)
  }
  for (const group of groups) group.visible = group.userData.id === 'diff'
  const visible = []
  scene.traverseVisible(o => { if (o.isMesh) visible.push(o) })
  assert.equal(visible.length, 224)
  assert.ok(visible.every(o => o.userData.system === 'diff'))
})

test('la escena R35 reabierta corrige el giro, el dentado, las zapatas y los saltos de interpolación', async () => {
  const qa = await data('mecanismos')
  assert.equal(Object.keys(qa.takes).length, 6)
  assert.deepEqual(qa.invalid, [])
  for (const [, after] of Object.values(qa.topology)) assert.deepEqual(after,[0,0,0])
  assert.ok(qa.grid_max_step < 8)
  for (const states of Object.values(qa.cuts)) {
    for (const sample of states.slice(1,-1)) assert.deepEqual(sample, states[0])
  }
  const [fl,fr,rl,rr] = qa.wheel_per_frame_deg
  assert.ok(fl < fr && rl < rr && Math.abs(rl / rr - .849) < .0085)
  const [gear] = await data('engranaje')
  assert.equal(gear.hits.length, 241)
  assert.equal(Math.max(...gear.hits), 0)
  assert.ok(Math.max(...gear.vertex_to_surface_mm) < .003)
  for (const frame of Object.values(qa.frames)) {
    if (frame[0]) assert.equal(frame[0][0], 0)
    for (const i of [1,2]) assert.ok(frame[i][2]>=-.0001)
    for (let i=3; i<=10; i++) if (frame[i]) assert.equal(frame[i][0], 0)
  }
  for (let i=3; i<=10; i++) {
    const gap = f => qa.frames[f][i][1]
    assert.ok(gap(70)<.005)
    assert.ok(Math.abs(gap(31)-gap(100))<.002)
    if (i<7) assert.ok(gap(91)<.005 && gap(31)>.44)
    else assert.ok(gap(91)>.24)
  }
})

test('se identifica la cubierta de fibra y se agrupan los frenos delanteros por ambos lados', async () => {
  const assignments = await data('sistemas')
  assert.equal(assignments['R25 / GRP / continuous moulded top'],'roof')
  for (const part of ['Brake disc  /  289 x 10','Caliper piston','Front friction pad','Steel backing plate']) {
    const matches=Object.entries(assignments).filter(([name])=>name.startsWith(part))
    assert.ok(matches.length>=2, part)
    assert.ok(matches.every(([,group])=>group==='brakes'), part)
  }
  assert.equal(Object.keys(assignments).length,9273)
})

test('los ensayos de movimiento cubren el programa y las seis cámaras de R35', async () => {
  const m = await data('movimiento')
  assert.equal(m.frames,1083)
  assert.equal(m.controls,190)
  assert.equal(m.matrix_samples,m.frames*m.controls)
  assert.deepEqual(m.invalid_drivers,[])
  assert.ok(m.indicator_error_deg.every(a => Math.abs(a)<.00013))
  const takes = Object.values(m.takes)
  assert.equal(new Set(takes.map(t=>t.camera)).size,6)
  assert.ok(takes.every(t=>t.camera && t.initial>=t.start && t.initial<=t.end))
  const views = await data('camaras')
  for (const [i, take] of takes.entries()) {
    if (!i) continue
    const view = views['0'+(i+1)]
    assert.ok(view.frame>=take.start && view.frame<=take.end && view.margin>0)
    assert.equal(view.camera, take.camera)
  }
})

test('las varillas instaladas y los herrajes regresan sin cruces en las muestras móviles', async () => {
  const { createHash } = await import('node:crypto')
  const hash = async path => createHash('sha256').update(await load(path)).digest('hex')
  const door = await data('accesorios')
  assert.deepEqual(door.overlaps,{})
  assert.deepEqual(door.driver_errors,[])
  assert.ok(door.returned && door.tracking_consistent)
  const bench = await data('herrajes-blender')
  const web = await data('herrajes-web')
  const three = await data('herrajes-three')
  const copy = JSON.parse(await load('docs/lubricacion/datos/SJ413Q_1984_Herrajes.json'))
  assert.equal(bench.sha256,copy.input)
  assert.equal(copy.sha256,await hash('model/' + bench.source))
  assert.equal(web.sha256,await hash('web/public/model/parts.glb'))
  assert.equal(three.sha256,web.sha256)
  assert.equal(bench.samples,299)
  assert.equal(web.samples,131)
  for (const sample of [bench,web]) {
    assert.deepEqual(sample.moving_crossings,{})
    assert.equal(sample.objects,137)
  }
  assert.equal(three.old_pairs_checked,67)
  assert.equal(three.old_pairs_still_crossing,0)
  assert.equal(bench.return_F137_mm,0)
})
