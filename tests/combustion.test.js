import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { AnimationMixer, Box3, LoopOnce, Raycaster, Vector3 } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { internalSystems } from '../web/src/internals.js'

const read = name => readFile(new URL('../'+name,import.meta.url))
const report = async name => JSON.parse(await read('docs/combustion/datos/'+name+'.json'))
const near = (x,y) => assert.ok(Math.abs(x-y)<.001, x+' ≠ '+y)

test('R47 monta el encendido, los dos cuerpos y el paso de agua solo en el motor', async () => {
  const before = JSON.parse(await read('docs/asientos/datos/sistemas.json'))
  const after = await report('sistemas')
  const {physical,removed,leads,tests,profiles} = await report('combustion')
  const {contacts} = await report('contactos')
  const copy = await report('SJ413Q_1984_R47')
  assert.equal(copy.input,JSON.parse(await read('docs/asientos/datos/vehiculo.json')).sha256)
  assert.deepEqual(copy.owner_photos,{})
  assert.equal(Object.keys(physical).length,125)
  assert.equal(removed.length,25)
  for (const [name,group] of Object.entries(before)) {
    assert.equal(after[name],removed.includes(name) ? undefined : group,name)
  }
  for (const name of Object.keys(physical)) assert.equal(after[name],'engine',name)
  for (const name of ['SOHC rocker cover','Carb hat','Inlet plenum']) assert.ok(profiles.includes(name))
  for (const name of ['Alimentación de termocera','Retorno de termocera']) {
    assert.ok(!contacts['R47 / '+name].some(n=>['Throttle cable','Vacuum tube'].includes(n)))
  }
  assert.ok(contacts['R47 / Cazoleta'].every(name=>name.startsWith('R47 / ')))
  assert.equal(leads.length,4)
  for (const [i,{seat,end,axis}] of leads.entries()) {
    const n=i+1
    for(let k=0;k<3;k++) near(seat[k]+122.03*axis[k],end[k])
    assert.ok(contacts['R47 / Contacto de cable '+n].includes('Plug lead '+n))
    assert.ok(contacts['R47 / Arandela de asiento '+n].includes('Eight-valve cylinder head'))
    assert.ok(!contacts['R47 / Rosca M14 × 1,25 '+n].includes('Cylinder head flange'))
  }
  assert.ok(contacts['R47 / Tapa de termostato'].includes('R40 / Racor superior'))
  assert.ok(contacts['R47 / Retorno de termocera'].includes('R40 / Manguito inferior'))
  assert.equal(tests.sweep.frames,241)
  assert.deepEqual(tests.sweep.contacts,{'Plato de cierre / Brida Ø52':[...Array.from({length:69},(_,i)=>i+1),241]})
})

test('el GLB conserva la luz de la bujía, el doble cuerpo y la carrera del termostato', async () => {
  const b=await read('web/public/model/combustion.glb')
  const {scene,animations}=await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'')
  const groups=internalSystems(scene)
  assert.deepEqual(groups.map(g=>g.meshes.length),[10,11,12,18,11])
  const find=name=>scene.children.find(o=>o.userData.part===name)
  const bounds=name=>new Box3().setFromObject(find(name),true)
  // Medir en el eje de la chispa. La parte soldada de la patilla sube junto a la rosca.
  const tip=bounds('Electrodo central')
  const origin=tip.getCenter(new Vector3())
  origin.y=tip.min.y
  const ray=new Raycaster(origin,new Vector3(0,-1,0))
  near(ray.intersectObject(find('Patilla de masa'))[0].distance*1000,.75)
  for (const [name,diameter] of [['Rosca M14 × 1,25',14],['Brida Ø52',52]]) {
    const {min,max}=bounds(name)
    near((max.x-min.x)*1000,diameter)
  }
  assert.equal(animations.length,1)
  const [clip]=animations
  assert.ok(clip.validate())
  near(clip.duration,10)
  const mixer=new AnimationMixer(scene)
  const action=mixer.clipAction(clip).setLoop(LoopOnce,1).play()
  action.paused=action.clampWhenFinished=true
  const {bench}=await report('combustion')
  for(const [frame,[choke,primary,secondary,lift]] of Object.entries(bench)) {
    action.time=(Number(frame)-1)/24
    mixer.update(0)
    scene.updateMatrixWorld(true)
    for(const [label,angle] of [['Estrangulador',choke],['Mariposa primaria',primary],['Mariposa secundaria',secondary]]) {
      const plate=find(label)
      near(plate.rotation.x*180/Math.PI,angle)
      near(plate.quaternion.angleTo(find('Eje de '+label.toLowerCase()).quaternion),0)
      near(plate.quaternion.angleTo(find('Fijación '+label.toLowerCase()+' 1').quaternion),0)
    }
    near(9-find('Plato de cierre').position.y*1000,lift)
    near(9-find('Cápsula de cera').position.y*1000,lift)
    near(find('Resorte de retorno').scale.y*23.35,23.35-lift)
  }
})
