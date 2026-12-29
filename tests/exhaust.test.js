import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { AnimationMixer, LoopOnce, Raycaster, Vector3, DoubleSide } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { internalSystems } from '../web/src/internals.js'

const read = name => readFile(new URL('../'+name,import.meta.url))
const report = async name => JSON.parse(await read('docs/escape/datos/'+name+'.json'))
const near = (v,x) => assert.ok(Math.abs(v-x)<.002,v+' ≠ '+x)

test('R49 conserva los demás sistemas, enlaza la bajante y deja libres cables y varilla', async () => {
  const base=JSON.parse(await read('docs/apoyacabezas/datos/sistemas.json'))
  const index=await report('sistemas')
  const {physical,removed,tests}=await report('escape')
  const {contacts}=await report('contactos')
  const copy=await report('SJ413Q_1984_R49')
  assert.equal(copy.input,JSON.parse(await read('docs/apoyacabezas/datos/vehiculo.json')).sha256)
  assert.deepEqual(copy.owner_photos,{})
  assert.equal(removed.length,33)
  assert.equal(Object.keys(physical).length,44)
  for (const [k,v] of Object.entries(base)) assert.equal(index[k],removed.includes(k)?undefined:v,k)
  for (const {object,group} of Object.values(physical)) {
    assert.equal(index[object],group==='pipe49'?'fuel':'engine',object)
    for (const other of contacts[object]) {
      assert.ok(other.startsWith('R49 / ')||['Eight-valve cylinder head','Front downpipe'].includes(other),object+' / '+other)
    }
  }
  assert.ok(contacts['R49 / Junta de cuatro puertos'].includes('Eight-valve cylinder head'))
  assert.ok(contacts['R49 / Brida del tubo delantero'].includes('Front downpipe'))
  assert.equal(tests.cast.islands,1)
  assert.equal(tests.cast.genus,14)
  for(const i of [1,2,3,4]) {
    assert.deepEqual(tests[i].hits,[])
    assert.ok(tests[i].minimum_mm>13)
  }
  for (const [pair,frames] of Object.entries(tests.bench.hits)) {
    assert.ok(frames.includes(1) && frames.includes(241),pair)
    assert.ok(frames.every(f=>f<75||f>167),pair)
  }
})

test('la fundición del GLB conserva las aberturas y las chapas vuelven a cerrar', async () => {
  const b=await read('web/public/model/escape.glb')
  const {scene,animations}=await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'')
  const groups=internalSystems(scene)
  assert.deepEqual(groups.map(g=>g.meshes.length),[7,8,4,1,20,1,3])
  assert.equal(animations.length,1)
  const [clip]=animations
  assert.ok(clip.validate())
  near(clip.duration,10)
  const mixer=new AnimationMixer(scene)
  const action=mixer.clipAction(clip).setLoop(LoopOnce,1).play()
  action.paused=action.clampWhenFinished=true
  const part=name=>scene.children.find(o=>o.userData.part===name)
  const {positions}=await report('escape')
  for (const [f,offsets] of Object.entries(positions)) {
    action.time=(Number(f)-1)/24
    mixer.update(0)
    scene.updateMatrixWorld(true)
    for(const [i,n] of ['Escudo superior','Escudo inferior','Aro de estanqueidad','Brida del tubo delantero'].entries()) {
      near(part(n).position.y*1000+435,offsets[i])
    }
  }
  const cast=part('Colector hueco 4 a 1')
  cast.material.side=DoubleSide
  // El centro de cada boca queda abierto y un rayo a 17 mm encuentra la pared.
  for(const x of [58,144,230,316]) {
    const hit=dx=>new Raycaster(new Vector3((x-187+dx)/1000,.056,-.071),
      new Vector3(0,0,1),0,.026).intersectObject(cast)
    assert.equal(hit(0).length,0)
    assert.ok(hit(17).length)
  }
  const outlet=dx=>new Raycaster(new Vector3(.131+dx,-.095,.021),
    new Vector3(0,1,0),0,.023).intersectObject(cast)
  assert.equal(outlet(0).length,0)
  assert.ok(outlet(.021).length)
})
