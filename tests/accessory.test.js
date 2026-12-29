import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { AnimationMixer, LoopOnce, Quaternion } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { internalSystems } from '../web/src/internals.js'

const read = name => readFile(new URL('../'+name,import.meta.url))
const report = async name => JSON.parse(await read('docs/accesorios/datos/'+name+'.json'))
const near = (x,y) => assert.ok(Math.abs(x-y)<.002,x+' ≠ '+y)

test('R52 mantiene la transmisión, la red de carga y el resto del vehículo', async () => {
  const copy = await report('SJ413Q_1984_R52')
  const base = async name => JSON.parse(await read('docs/consola/datos/'+name+'.json'))
  const {physical,removed,tests} = await report('accesorios')
  assert.equal(copy.input,(await base('vehiculo')).sha256)
  assert.deepEqual(copy.owner_photos,{})
  assert.equal(removed.length,90)
  assert.equal(Object.keys(physical).length,51)
  const delta = await report('comparacion')
  assert.deepEqual(delta.modified,[])
  assert.equal(delta.identical,9527)
  assert.deepEqual(delta.removed,[...removed].sort())
  assert.deepEqual(delta.created,Object.values(physical).map(o=>o.object).sort())
  const index = await report('sistemas')
  for (const [k,v] of Object.entries(await base('sistemas'))) {
    assert.equal(index[k],removed.includes(k)?undefined:v,k)
  }
  const {contacts} = await report('contactos')
  for (const {object} of Object.values(physical)) {
    assert.equal(index[object],'engine',object)
    assert.deepEqual(contacts[object],[],object)
  }
  assert.deepEqual(tests.bench,{step:3,hits:{}})
  const {moving,degrees,hits,perimeters_mm} = await report('giro')
  assert.equal(moving,Object.values(physical).filter(p=>p.turns).length)
  assert.equal(moving,16)
  assert.deepEqual(hits,{})
  assert.equal(Object.keys(degrees).length,31)
  near(perimeters_mm['-73.0'],834.992)
  near(perimeters_mm['-63.0'],834.992)
  near(Math.max(...Object.keys(perimeters_mm))-Math.min(...Object.keys(perimeters_mm)),10)
  for (const [f,[a,b,c]] of Object.entries(degrees)) {
    near(a,(f-31)*6)
    near(b,a*61/54)
    near(c,a*61/29)
  }
})

test('el alternador GLB gira, abre sus nueve grupos y vuelve al origen', async () => {
  const b = await read('web/public/model/alternador.glb')
  const {scene,animations} = await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'')
  const groups = internalSystems(scene)
  const {positions,physical,benchOnly} = await report('accesorios')
  assert.equal(groups.length,9)
  assert.equal(benchOnly.length,6)
  const meshes = groups.flatMap(g=>g.meshes)
  const names = Object.keys(physical).filter(k=>physical[k].group!=='mount52').concat(benchOnly)
  assert.deepEqual(meshes.map(m=>m.userData.part).sort(),names.sort())
  assert.equal(animations.length,1)
  const [clip] = animations
  assert.ok(clip.validate())
  near(clip.duration,10)
  const mixer = new AnimationMixer(scene)
  const action = mixer.clipAction(clip).setLoop(LoopOnce,1).play()
  action.paused=action.clampWhenFinished=true
  const part = name => scene.children.find(o=>o.userData.part===name)
  for (const [f,offsets] of Object.entries(positions)) {
    action.time=(Number(f)-1)/24
    mixer.update(0)
    for(const [i,n] of ['Polea de garganta en V','Plato del ventilador','Estator de 36 ranuras','Protector ventilado'].entries()) {
      near(part(n).position.x*1000,offsets[i])
    }
    const q=part('Eje escalonado').quaternion
    near(q.angleTo(new Quaternion()),Number(f)===19?Math.PI:0)
    near(q.angleTo(part('Polea de garganta en V').quaternion),0)
    near(q.angleTo(part('Plato del ventilador').quaternion),0)
    near(part('Estator de 36 ranuras').quaternion.angleTo(new Quaternion()),0)
  }
})
