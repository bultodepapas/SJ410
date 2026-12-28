import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { AnimationMixer, LoopOnce, Quaternion } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { internalSystems } from '../web/src/internals.js'

const read = name => readFile(new URL('../'+name, import.meta.url))
const json = async name => JSON.parse(await read('docs/lubricacion/datos/'+name+'.json'))

test('R38 reproduce las cotas del W 610/1 y separa la guía de la varilla',async()=>{
  const {geometry,previous,tube_before,dipstick} = await json('filter')
  assert.equal(previous['Oil filter'][0],-3)
  assert.equal(geometry['Oil filter'].profile_mm[1],90)
  assert.equal(geometry['Oil filter'].profile_mm[3],66)
  assert.deepEqual(geometry['R38 / Aceite / Junta'].profile_mm,[0,1.8,54,62])
  assert.equal(geometry['R38 / Aceite / Racor hueco'].profile_mm[3],19.05)
  assert.equal(Object.keys(geometry).length,7)
  assert.ok(Object.values(geometry).every(g=>!g.bad && g.volume_mm3>0))
  assert.ok(Object.values(tube_before).every(n=>n>0))
  assert.ok(Object.values(dipstick).every(n=>n===0))
})

test('el filtro gira nueve vueltas, sale y vuelve al asiento en Blender y Three.js',async()=>{
  const {samples,pitch_mm} = await json('filter')
  const data=await read('web/public/model/oil.glb')
  const {scene,animations}=await new GLTFLoader().parseAsync(
    data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength),'')
  const groups=internalSystems(scene)
  assert.deepEqual(groups.map(g=>g.meshes.length),[2,3,2])
  const control=groups[2].meshes[0].parent
  assert.ok(groups[1].meshes.every(m=>m.parent===control))
  const mixer=new AnimationMixer(scene)
  const clip=mixer.clipAction(animations[0]).setLoop(LoopOnce,1).play()
  clip.paused=clip.clampWhenFinished=true
  assert.equal(pitch_mm,25.4/16)
  assert.equal(samples.length,529)
  let turns=0
  const prev=new Quaternion()
  for(const [i,[spin,mm,cuts]] of samples.entries()) {
    const step=Math.min(i,528-i)
    const expected=Math.min(9,step/24)
    assert.equal(cuts,0)
    assert.ok(Math.abs(spin-expected)<1e-5)
    assert.ok(Math.abs(mm-expected*pitch_mm-Math.max(0,step-216)*58/48)<1e-4)
    clip.time=i/48
    mixer.update(0)
    const rotation=prev.invert().multiply(control.quaternion)
    turns+=Math.atan2(2*rotation.w*rotation.y,1-2*rotation.y**2)/(2*Math.PI)
    prev.copy(control.quaternion)
    assert.ok(Math.abs(turns-spin)<.00001)
    assert.ok(Math.abs(control.position.y*1000-mm)<.0001)
  }
})

test('las copias públicas de Blender y los GLB no empaquetan imágenes',async()=>{
  const copies=await Promise.all(['R35','R36','R37','R38','Herrajes'].map(k=>json('SJ413Q_1984_'+k)))
  for(const copy of copies) assert.deepEqual(copy.owner_photos,{})
  for(const file of ['fender','cooling','air','oil','sj413q','parts','thread','wipers','starter','internals','piston']){
    const data=await read('web/public/model/'+file+'.glb')
    const info=JSON.parse(data.toString('utf8',20,20+data.readUInt32LE(12)))
    assert.equal(info.images?.length??0,0,file)
  }
})
