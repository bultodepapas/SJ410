import test from 'node:test'
import assert from 'node:assert/strict'
import { AnimationMixer, DoubleSide, LoopOnce, Raycaster, Vector3 } from 'three'
import { readFile } from 'node:fs/promises'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { internalSystems } from '../web/src/internals.js'

const read = file => readFile(new URL('../'+file,import.meta.url))
const report = async name => JSON.parse(await read('docs/carroceria/datos/'+name+'.json'))
const buf = await read('web/public/model/fender.glb')
const { scene, animations } = await new GLTFLoader().parseAsync(
  buf.buffer.slice(buf.byteOffset,buf.byteOffset+buf.byteLength),'')
const systems = new Map(internalSystems(scene).map(s=>[s.userData.id,s.meshes]))
const near = (a,b,eps=.001) => assert.ok(Math.abs(a-b)<eps, a+' ≠ '+b)

test('R41 conserva el carro armado y mecaniza ambos paneles y los cuatro ensanches',async()=>{
  const [copy,vehicle,index,d] = await Promise.all(
    ['SJ413Q_1984_R41','vehiculo','sistemas','fender'].map(report))
  assert.deepEqual(copy.owner_photos,{})
  assert.equal(copy.frame,31)
  assert.equal(copy.sha256,vehicle.sha256)
  assert.equal(d.retired,216)
  assert.equal(Object.keys(d.geometry).length,132)
  for(const [name,mesh] of Object.entries(d.geometry)){
    assert.equal(index['R41 / '+name],'body')
    assert.ok(mesh.volume_mm3>0)
    assert.equal(mesh.bad,0)
  }
  assert.equal(Object.keys(d.drilled).length,6)
  for(const [name,{before,after}] of Object.entries(d.drilled)){
    assert.equal(after.bad,0)
    assert.equal(before.euler-after.euler,name.startsWith('Front wing')?4:14)
    assert.ok(after.volume_mm3<before.volume_mm3)
  }
  assert.equal(Object.keys(d.hits).length,18)
  assert.ok(Object.values(d.hits).every(o=>!Object.keys(o).length))
})

test('la chapa y el ensanche de Three.js conservan pasos abiertos en los ejes de montaje',async()=>{
  scene.updateMatrixWorld(true)
  const {axes} = await report('fender')
  const [panel,flare] = ['sheet','flare'].map((id,i)=>systems.get(id).find(m=>
    m.userData.part===['Aleta delantera','Aletín'][i]))
  for(const part of [panel,flare]) part.material.side=DoubleSide
  const ray = (o,p,d)=>new Raycaster(p.clone().addScaledVector(d,.025),d.clone().negate(),0,.05)
    .intersectObject(o,false).length
  for(const {mm:[x,y,z],axis:[dx,dy,dz]} of axes.slice(0,7)){
    const p = new Vector3(x,z-420,-y-700).multiplyScalar(.001)
    const axis = new Vector3(dx,dz,-dy).normalize()
    assert.equal(ray(flare,p,axis),0)
    const offset = axis.clone().cross(new Vector3(0,0,1)).normalize().multiplyScalar(.012)
    assert.ok(ray(flare,p.add(offset),axis)>0)
  }
  for(const x of [-40,0,40]){
    const p = new Vector3(-366+x,173,-5.9).multiplyScalar(.001)
    const axis = new Vector3(0,0,1)
    assert.equal(ray(panel,p,axis),0)
    p.y+=.021
    assert.ok(ray(panel,p,axis)>0)
  }
})

test('el despiece de la aleta recorre y recupera los 18 componentes móviles en 161 poses',async()=>{
  assert.deepEqual([...systems.keys()],['sheet','flare','cups','washers','bolts','socket','lens','screws'])
  assert.equal(animations.length,1)
  near(animations[0].duration,160/24)
  const mixer = new AnimationMixer(scene)
  const action = mixer.clipAction(animations[0]).setLoop(LoopOnce,1)
  action.clampWhenFinished=true
  action.play()
  const {samples} = await report('fender')
  assert.equal(samples.length,161)
  assert.deepEqual(samples[80],[81,54,18,138,77,0])
  assert.deepEqual(samples.at(-1),[161,0,0,0,0,0])
  for(const [f,bolt,washer,screw,lens,hits] of samples){
    assert.equal(hits,0)
    mixer.setTime((f-1)/24)
    for(const [id,mm] of Object.entries({bolts:bolt,washers:washer,screws:screw,lens})){
      for(const m of systems.get(id)) near(m.position.length()*1000,mm)
    }
  }
})
