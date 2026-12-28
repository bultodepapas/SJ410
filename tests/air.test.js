import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { AnimationMixer, Box3, LoopOnce, Vector3 } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { internalSystems } from '../web/src/internals.js'

const read = file => readFile(new URL('../'+file,import.meta.url))
const report = async name => JSON.parse(await read('docs/admision/datos/'+name+'.json'))
const bytes = await read('web/public/model/air.glb')
const { scene, animations } = await new GLTFLoader().parseAsync(
  bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'')
const systems = new Map(internalSystems(scene).map(g => [g.userData.id,g.meshes]))
const close = (a,b) => assert.ok(Math.abs(a-b)<.0002, a+' ≠ '+b)

test('R39 comparte las piezas de admisión con el motor y conserva la pose de apertura', async () => {
  const [car, file, index, data] = await Promise.all(
    ['vehiculo','SJ413Q_1984_R39','sistemas','intake'].map(report))
  assert.equal(car.frame,31)
  assert.equal(file.frame,31)
  assert.equal(file.sha256,car.sha256)
  assert.deepEqual(file.owner_photos,{})
  assert.equal(data.retired.length,45)
  for(const name of data.retired) assert.ok(!(name in index))
  assert.equal(Object.keys(data.geometry).length,38)
  for(const [name,g] of Object.entries(data.geometry)){
    assert.equal(index['R39 / '+name],'engine')
    assert.equal(g.bad,0)
    assert.ok(g.volume_mm3>0)
  }
  for(const [name,hits] of Object.entries(data.nearby)){
    assert.deepEqual(Object.keys(hits),name==='Carb hat' ? ['Fuelle de salida'] : [])
  }
})

test('el cartucho exportado mide 184 × 118 × 120 mm y tiene un centro libre',()=>{
  assert.deepEqual([...systems.keys()],['case','clips','lid','element','hose'])
  assert.equal([...systems.values()].flat().length,35)
  const bounds = new Box3()
  let r = Infinity
  for (const mesh of systems.get('element')) {
    bounds.expandByObject(mesh,true)
    const pos = mesh.geometry.attributes.position
    for(let i=0;i<pos.count;i++){
      const p = new Vector3().fromBufferAttribute(pos,i).applyMatrix4(mesh.matrixWorld)
      r = Math.min(r,Math.hypot(p.x,p.z))
    }
  }
  const size = bounds.getSize(new Vector3()).multiplyScalar(1000)
  close(size.x,184)
  close(size.y,120)
  close(size.z,184)
  close(2000*r,118)
})

test('Three.js reproduce las 241 poses de Blender incluidas apertura, extracción y regreso',async()=>{
  const {samples} = await report('intake')
  assert.equal(samples.length,241)
  assert.equal(animations.length,1)
  close(animations[0].duration,10)
  const mixer = new AnimationMixer(scene)
  const action = mixer.clipAction(animations[0])
  action.setLoop(LoopOnce,1)
  action.clampWhenFinished = true
  action.play().paused = true
  const clips = systems.get('clips').filter(m=>m.userData.part.startsWith('Grapa'))
  assert.equal(clips.length,4)
  const start = clips.map(m=>m.parent.quaternion.clone())
  for(const [f,slide,angle,lift,travel,hits] of samples){
    action.time = (f-1)/24
    mixer.update(0)
    close(1000*systems.get('hose')[0].parent.position.z,-slide)
    close(1000*systems.get('lid')[0].parent.position.y,lift)
    close(1000*systems.get('element')[0].parent.position.y,travel)
    clips.forEach((m,i)=>close(180/Math.PI*m.parent.quaternion.angleTo(start[i]),angle))
    assert.equal(hits,0)
    if(angle>0) close(slide,-80)
    if(lift>0) close(angle,112)
    if(travel>0) close(lift,232)
  }
  assert.deepEqual(samples[120],[121,-80,112,232,161,0])
  assert.deepEqual(samples.at(-1).slice(1),samples[0].slice(1))
})
