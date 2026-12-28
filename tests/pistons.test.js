import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { AnimationMixer, LoopOnce, Vector3, Box3 } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { internalSystems } from '../web/src/internals.js'

const read = name => readFile(new URL('../'+name,import.meta.url))
const report = async name => JSON.parse(await read('docs/pistones/datos/'+name+'.json'))
async function load(file) {
  const b = await read('web/public/model/'+file+'.glb')
  const { scene, animations } = await new GLTFLoader().parseAsync(
    b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'')
  const groups = internalSystems(scene)
  const mixer = new AnimationMixer(scene)
  assert.equal(animations.length,1)
  const clip = animations[0]
  assert.ok(clip.validate())
  const action = mixer.clipAction(clip).setLoop(LoopOnce,1).play()
  action.paused = action.clampWhenFinished = true
  function seek(t) {
    action.time = t/24
    mixer.update(0)
    scene.updateMatrixWorld(true)
  }
  const named = new Map(groups.flatMap(g=>g.meshes.map(o=>[o.userData.part,o])))
  return { groups, named, seek, clip }
}

test('R45 solo cambia internos y conserva el vehículo exterior de R44 en F31',async()=>{
  const vehicle = await report('vehiculo')
  const copy = await report('SJ413Q_1984_R45')
  const old = JSON.parse(await read('docs/opticas/datos/vehiculo.json'))
  assert.equal(copy.input,old.sha256)
  assert.deepEqual(copy.owner_photos,{})
  assert.deepEqual(vehicle.raw,old.raw)
  const audit = await report('control')
  assert.equal(audit.frames.length,41)
  assert.ok(audit.axisErrorMm<.001)
  assert.ok(Math.abs(audit.strokeMm-77)<.02)
  const allowed = new Set()
  for(let i=1;i<=4;i++){
    allowed.add('Biela '+i+' / Sombrerete '+i)
    for(const side of ['A','B']){
      allowed.add('Biela '+i+' / Perno '+i+' '+side)
      allowed.add('Sombrerete '+i+' / Tuerca '+i+' '+side)
    }
  }
  for(const pair of Object.keys(audit.pairs)) {
    if(allowed.has(pair)) continue
    assert.match(pair,/^(Crank web.* \/ Main journal|Crank (throw|counterweight).* \/ Crank web)/)
  }
  const bench = await report('banco')
  assert.deepEqual([bench.start,bench.end,bench.step],[1,241,3])
  for(const pair of Object.keys(bench.pairs)) {
    const names=pair.replaceAll('R45 / ','').replaceAll('.001','')
    assert.ok(['Biela | Sombrerete','Biela | Perno','Sombrerete | Tuerca',
      'Riel superior | Expansor','Expansor | Riel inferior'].includes(names),pair)
  }
})

test('los bulones permanecen centrados en las cuatro bielas a lo largo de 720°',async t=>{
  const { named,seek,clip }=await load('internals')
  assert.equal(clip.duration,5)
  const names=await report('pistones')
  assert.equal(Object.keys(names.parts).length,60)
  for(const name of Object.keys(names.parts))assert.ok(named.has(name),name)
  let error=0
  for(let f=0;f<=120;f+=.5) {
    seek(f)
    for(let i=1;i<=4;i++) {
      const wrist=named.get('Bulón '+i).getWorldPosition(new Vector3())
      const eye=named.get('Biela '+i).localToWorld(new Vector3(0,.109,0))
      const delta=wrist.distanceTo(eye)*1000
      if(Number.isInteger(f))assert.ok(delta<.001,'F'+(f+31)+' cilindro '+i+' desvío '+delta)
      error=Math.max(error,delta)
    }
  }
  t.diagnostic('Desvío máximo a medio fotograma en mm '+error)
  assert.ok(error<.035)
})

test('el banco del pistón abre los cinco segmentos, separa el bulón y regresa a F241',async()=>{
  const { named,seek,clip,groups }=await load('piston')
  assert.equal(clip.duration,10)
  assert.deepEqual(groups.map(g=>g.meshes.length),[2,2,3,6])
  const dims=name=>new Box3().setFromObject(named.get(name),true).getSize(new Vector3()).multiplyScalar(1000)
  seek(0)
  assert.ok(dims('Bulón').distanceTo(new Vector3(65,17,17))<.001)
  assert.ok(dims('Falda y corona').distanceTo(new Vector3(73.97,55.3,73.97))<.01)
  for(const [name,h] of [['Primer aro',1.2],['Segundo aro',1.5],['Riel superior',.38],['Riel inferior',.38]]) {
    assert.ok(Math.abs(dims(name).y-h)<.001,name)
  }
  for(const [frame,values] of Object.entries((await report('pistones')).bench)) {
    seek(Number(frame)-1)
    const pose=['Bulón','Biela','Primer aro','Riel inferior'].map((k,i)=>named.get(k).position[i?'y':'x']*1000)
    values.forEach((mm,i)=>assert.ok(Math.abs(pose[i]-mm)<.001,'F'+frame+' '+pose))
  }
  for(const f of [0,111,240]) {
    seek(f)
    for(const group of groups.slice(1,3))for(const o of group.meshes) {
      assert.equal(o.morphTargetInfluences[0],f===111?1:0)
    }
  }
})
