import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { AnimationMixer, LoopOnce, Quaternion, Vector3 } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { internalSystems } from '../web/src/internals.js'

const load = file => readFile(new URL('../'+file,import.meta.url))
const data = async name => JSON.parse(await load('docs/precision/datos/'+name+'.json'))

test('R36 abre en la capa del carro y conserva los mecanismos reparados', async () => {
  const [vehicle, motion, checks, doors] = await Promise.all(
    ['r36','movimiento','mecanismos','accesorios'].map(data))
  assert.match(vehicle.view_layer,/^57 /)
  assert.equal(motion.layers,63)
  assert.match(motion.scene,/R36/)
  assert.equal(Object.keys(motion.takes).length,7)
  for (const [name,clip] of Object.entries(motion.takes)) {
    assert.deepEqual(vehicle.takes[name].slice(0,2),[clip.start,clip.end])
    assert.ok(clip.camera && clip.initial >= clip.start && clip.initial<=clip.end)
  }
  assert.equal(motion.frames,1083)
  assert.equal(motion.matrix_samples,205770)
  assert.deepEqual(motion.invalid_drivers,[])
  assert.deepEqual(checks.invalid,[])
  assert.ok(checks.grid_max_step<8 && Math.abs(checks.ratio-.85)<.001)
  assert.deepEqual(doors.overlaps,{})
  assert.ok(doors.returned && doors.tracking_consistent)
  for (const pose of Object.values(checks.frames)) {
    for (const n of [0,3,4,5,6,7,8,9,10]) if (pose[n]) assert.equal(pose[n][0],0)
    for (const n of [1,2]) assert.ok(pose[n][2]>=-.0001)
  }
})

test('las cuatro bisagras conservan los 16 tornillos M8 y el apoyo de las arandelas', async () => {
  const q = await data('hinges')
  assert.equal(q.screws,16)
  assert.equal(q.frames,73)
  assert.deepEqual(q.angle_deg[119],[-54,54])
  assert.deepEqual(q.invalid,[])
  assert.deepEqual(q.overlaps,{})
  assert.ok(q.return_mm<.001 && q.drift_mm<.001)
  const references = {diameter_mm:8,shank_mm:20,washer_outer_mm:18,
    washer_inner_mm:8.5,washer_thickness_mm:.5,bearing_gap_mm:0,leaf_gap_mm:0}
  for (const [key,n] of Object.entries(references)) {
    assert.ok(q.measurements[key].every(x=>Math.abs(x-n)<.001),key)
  }
})

test('los veinte espárragos comparten eje con la tuerca y tienen paso libre en la brida', async () => {
  const q = await data('ruedas')
  assert.equal(q.frames.length,18)
  assert.equal(q.collision_samples,1041)
  assert.equal(q.motion_samples,2081)
  assert.deepEqual(q.threads,[])
  assert.ok(q.max_misalignment_mm<.001 && q.max_pitch_error_mm<.00001)
  for (const [part,defects] of Object.entries(q.topology)) assert.deepEqual(defects,[0,0],part)
  assert.equal(Object.keys(q.fixtures).length,20)
  for (const [name,fixture] of Object.entries(q.fixtures)) {
    assert.ok(fixture.passage && Math.abs(fixture.pcd_mm-139.7)<.003,name)
    assert.deepEqual(fixture.crossings,{},name)
    assert.ok(fixture.seat_gap_mm.every(n=>Number.isFinite(n) && Math.abs(n)<.001),name)
  }
})

test('Three.js conserva el avance de 1,25 mm por vuelta, la salida y la vuelta al asiento', async t => {
  const b = await load('web/public/model/thread.glb')
  const {scene, animations} = await new GLTFLoader().parseAsync(
    b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'')
  const groups = internalSystems(scene)
  assert.deepEqual(groups.map(g=>g.meshes.length),[3,1,2])
  assert.equal(animations.length,1)
  assert.ok(Math.abs(animations[0].duration-520/24)<.00001)
  const mixer = new AnimationMixer(scene)
  const clip = mixer.clipAction(animations[0]).setLoop(LoopOnce,1).play()
  clip.paused = clip.clampWhenFinished = true
  const [seat,nut] = groups[2].meshes
  const p = new Vector3(), q = new Quaternion(), prev = new Quaternion()
  let spin = 0, maxDiff = 0
  for (let i=0; i<=2080; i++) {
    clip.time = i/2080*animations[0].duration
    mixer.update(0)
    scene.updateMatrixWorld(true)
    nut.getWorldPosition(p)
    nut.getWorldQuaternion(q)
    assert.ok(seat.matrixWorld.equals(nut.matrixWorld))
    const angle = prev.invert().multiply(q)
    spin += Math.atan2(2*angle.w*angle.y,1-2*angle.y**2)/(2*Math.PI)
    prev.copy(q)
    const f = 1+i/4
    const turns = Math.min(20,Math.max(0,Math.min(f-13,509-f)/12))
    const free = Math.max(0,6-Math.abs(f-261)*.75)
    assert.ok(Math.abs(spin-turns)<.00001,'giro F'+f)
    maxDiff = Math.max(maxDiff,Math.abs(p.y*1000-turns*1.25-free))
    assert.ok(Math.hypot(p.x,p.z)<1e-7)
  }
  t.diagnostic('Error máximo de avance en mm, '+maxDiff.toFixed(8))
  assert.ok(maxDiff<.0001,'Error máximo en mm '+maxDiff)
})

test('la copia reabierta en Blender y los modelos de entrega coinciden con los registros', async () => {
  const {createHash} = await import('node:crypto')
  const {createReadStream} = await import('node:fs')
  const current = async name => JSON.parse(await load('docs/combustion/datos/'+name+'.json'))
  const paths = new Map((await load('docs/combustion/SHA256SUMS')).toString().trim()
    .split(/\r?\n/).map(line => line.split('  ').reverse()))
  const [car,assembly,report] = await Promise.all(['vehiculo','despiece','despiece-objetos'].map(current))
  assert.equal(paths.size,28)
  for (const key of ['R35','R36','R37','Herrajes','R38','R39','R40','R41','R42','R43','R44','R45','R46','R47']) {
    const stem = 'SJ413Q_1984_'+key
    const folder = {R47:'combustion',R46:'asientos',R45:'pistones',R44:'opticas',R43:'electricidad',R42:'porton',R41:'carroceria',R40:'refrigeracion',R39:'admision'}[key] ?? 'lubricacion'
    const copy = JSON.parse(await load('docs/'+folder+'/datos/'+stem+'.json'))
    assert.equal(paths.get('model/'+stem+'.blend'),copy.sha256)
  }
  assert.equal(paths.get('model/SJ413Q_1984_R47.blend'),car.sha256)
  assert.equal(paths.get('model/SJ413Q_1984_Asientos.blend'),JSON.parse(await load('docs/asientos/datos/estudio.json')).sha256)
  assert.equal(paths.get('model/SJ413Q_1984_Despiece.blend'),assembly.sha256)
  assert.equal(paths.get('web/public/model/sj413q.glb'),report.sha256)
  assert.equal(car.objects,Object.keys(await current('sistemas')).length)
  assert.equal(car.raw['systems.json'],createHash('sha256')
    .update(await load('docs/combustion/datos/sistemas.json')).digest('hex'))
  for(const [name,expected] of paths) {
    const hash = createHash('sha256')
    for await(const bytes of createReadStream(new URL('../'+name,import.meta.url))) hash.update(bytes)
    assert.equal(hash.digest('hex'),expected,name)
  }
})
