import test from 'node:test'
import assert from 'node:assert/strict'
import { AnimationMixer, Box3, LoopOnce, Quaternion, Vector3 } from 'three'
import { readFile } from 'node:fs/promises'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { internalSystems } from '../web/src/internals.js'

const read = file => readFile(new URL('../'+file,import.meta.url))
const report = async name => JSON.parse(await read('docs/refrigeracion/datos/'+name+'.json'))
const buf = await read('web/public/model/cooling.glb')
const { scene, animations } = await new GLTFLoader().parseAsync(
  buf.buffer.slice(buf.byteOffset,buf.byteOffset+buf.byteLength),'')
const systems = new Map(internalSystems(scene).map(s=>[s.userData.id,s.meshes]))
const near = (a,b,eps=.0002) => assert.ok(Math.abs(a-b)<eps, a+' ≠ '+b)

test('R40 abre en F31, con los anclajes de refrigeración y sin fotos incrustadas',async()=>{
  const [copy,vehicle,index,d] = await Promise.all(
    ['SJ413Q_1984_R40','vehiculo','sistemas','cooling'].map(report))
  assert.deepEqual(copy.owner_photos,{})
  assert.equal(copy.frame,31)
  assert.equal(copy.sha256,vehicle.sha256)
  assert.equal(d.retired.length,164)
  for(const key of d.retired) assert.ok(!(key in index))
  assert.equal(Object.keys(d.geometry).length,145)
  for(const [name,mesh] of Object.entries(d.geometry)){
    assert.equal(index['R40 / '+name],'engine')
    assert.ok(mesh.volume_mm3>0)
    assert.equal(mesh.bad,0)
  }
  assert.ok(Object.values(d.self).every(n=>n===0))
  assert.ok(Object.values(d.flange).every(n=>n===0))
  assert.ok(Object.values(d.check).every(c=>!Object.keys(c).length))
  const joints = Object.fromEntries(Object.entries(d.nearby).filter(([,c])=>Object.keys(c).length)
    .map(([name,hits])=>[name,Object.keys(hits)]))
  assert.deepEqual(joints,{
    'Radiator support':['Ala izq'],'Radiator support.001':['Ala der'],
    'Reservoir bracket':['Puente delantero del vaso'],'Reservoir bracket.001':['Puente trasero del vaso'],
    'Reservoir cap':['Rebose'],'Water outlet flange':['Racor superior'],'Water outlet flange.001':['Racor inferior'],
  })
})

test('el núcleo de referencia mide 375 × 350 × 32 mm y ambas bocas tienen 28 mm en el tramo recto',()=>{
  assert.deepEqual([...systems.keys()],['core','tanks','mounts','shroud','fan','hoses','recovery'])
  assert.equal([...systems.values()].flat().length,171)
  const bounds = new Box3()
  for(const mesh of systems.get('core')) bounds.expandByObject(mesh,true)
  const size = bounds.getSize(new Vector3()).multiplyScalar(1000)
  near(size.z,375)
  near(size.y,350)
  near(size.x,32)
  const ports = systems.get('tanks').filter(m=>m.userData.part.startsWith('Boca '))
  assert.equal(ports.length,2)
  for(const port of ports){
    const points = port.geometry.attributes.position
    const section = new Box3()
    for (let i=0;i<points.count;i++){
      const p = new Vector3().fromBufferAttribute(points,i).applyMatrix4(port.matrixWorld)
      if(Math.abs(p.x-.053)<1e-6) section.expandByPoint(p)
    }
    near(section.getSize(new Vector3()).y*1000,28)
    near(section.getSize(new Vector3()).z*1000,28)
  }
})

test('los siete álabes giran dos vueltas sin cruzar el deflector ni los manguitos en las 121 poses',async()=>{
  const d = await report('cooling')
  assert.equal(animations.length,1)
  const clip = animations[0]
  near(clip.duration,5)
  const blades = systems.get('fan').filter(m=>m.userData.part==='Aspa')
  assert.equal(blades.length,7)
  const pivot = blades[0].parent
  assert.ok(systems.get('fan').every(m=>m.parent===pivot))
  let radius = 0
  for (const b of blades){
    const pos = b.geometry.attributes.position
    for(let i=0;i<pos.count;i++){
      const p = new Vector3().fromBufferAttribute(pos,i).applyMatrix4(b.matrix)
      radius = Math.max(radius,1000*Math.hypot(p.y,p.z))
    }
  }
  near(radius,d.fan_radius_mm)
  const shroud = systems.get('shroud')[0]
  const rim = shroud.geometry.attributes.position
  const distances = []
  for(let i=0;i<rim.count;i++){
    const p = new Vector3().fromBufferAttribute(rim,i).applyMatrix4(shroud.matrixWorld)
    if(Math.abs(p.x-.148)<1e-6) distances.push(1000*Math.hypot(p.y-pivot.position.y,p.z-pivot.position.z))
  }
  const inner = Math.min(...distances)
  near(inner,167)
  near(inner*Math.cos(Math.PI/96)-radius,d.clearance_mm)
  assert.ok(d.clearance_mm>6)
  const mixer = new AnimationMixer(scene)
  const action = mixer.clipAction(clip)
  action.setLoop(LoopOnce,1)
  action.clampWhenFinished = true
  action.play().paused = true
  let spin = 0
  const prev = new Quaternion()
  assert.equal(d.samples.length,121)
  for(const [frame,angle,hits] of d.samples){
    action.time = (frame-1)/24
    mixer.update(0)
    const q = prev.clone().invert().multiply(pivot.quaternion)
    spin += Math.atan2(2*q.w*q.x,1-2*q.x*q.x)*180/Math.PI
    near(spin,angle)
    assert.equal(hits,0)
    prev.copy(pivot.quaternion)
  }
  near(spin,720)
})
