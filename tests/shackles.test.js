import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {Raycaster,Vector3} from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'
import {indexVehicle} from '../web/src/pieces.js'

const file=key=>readFile(new URL('../'+key,import.meta.url))
const report=async name=>JSON.parse(await file('docs/gemelas/datos/'+name+'.json'))
test('R60 conserva el resto del carro y revisa los dos apoyos de las gemelas',async()=>{
  const base=JSON.parse(await file('docs/ejes/datos/vehiculo.json'))
  const [copy,car,study,diff,parts,mesh]=await Promise.all(
    ['SJ413Q_1984_R60','vehiculo','estudio','comparacion','sistemas','union'].map(report))
  assert.equal(copy.input,base.sha256)
  assert.equal(copy.sha256,car.sha256)
  assert.equal(copy.view_layer,base.view_layer)
  assert.deepEqual(copy.owner_photos,{})
  assert.equal(diff.iguales,9638)
  assert.equal(diff.iguales+diff.revisados.length+diff.retirados.length,base.objects)
  assert.equal(diff.iguales+study.shared.length,car.objects)
  assert.deepEqual(study.shared,[...diff.nuevos,...diff.revisados].sort())
  assert.deepEqual(Object.keys(mesh.geometria).sort(),study.shared)
  assert.equal(diff.poses_porton,43)
  assert.equal(mesh.antes.length,68)
  assert.deepEqual(mesh.despues,[])
  for(const n of study.shared){
    assert.equal(parts[n],'axles',n)
    assert.equal(mesh.geometria[n].cruces,0,n)
    assert.ok(mesh.geometria[n].volumen_mm3>0,n)
  }
  for(const n of diff.retirados)assert.ok(!Object.hasOwn(parts,n))
  for(const side of ['FL','FR']){
    const [before,after]=mesh.medicion[side]
    assert.ok(before[1]<-9)
    assert.ok(after[0]>.05 && after[1]<.07)
  }
  for(const p of Object.values(mesh.pernos)){
    assert.deepEqual(p.obstaculos,[])
    assert.ok(p.luz_radial[0]>.1 && p.luz_radial[1]<.15)
  }
})

test('los ojos siguen el recorrido completo sin invadir la hoja ni sus cauchos',async()=>{
  const sweep=await report('giro')
  for(const side of ['FL','FR']){
    const frames=sweep[side].muestras
    assert.equal(frames.length,941)
    assert.deepEqual(frames.map(row=>row[0]),[31,119,...Array.from({length:939},(_,i)=>145+i)])
    for(const [frame,x,z,gap,eye,rubber] of frames){
      assert.ok(Math.abs(Math.hypot(x+437,z-93.1461381)-70)<.002,side+' '+frame)
      assert.ok(gap>.12 && gap<.18)
      assert.equal(eye+rubber,0)
    }
    assert.deepEqual(frames[0].slice(1,3),frames.at(-1).slice(1,3))
  }
})
test('los cuatro pasadores y sus bujes quedan huecos donde corresponde en el GLB',async()=>{
  const bytes=await file('web/public/model/sj413q.glb')
  const {scene}=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(
    bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'')
  scene.updateMatrixWorld(true)
  const index=indexVehicle(scene)
  const meshes=[]
  scene.getObjectByName('axles').traverse(o=>{if(o.isMesh)meshes.push(o)})
  const items=new Set([...index.objects.values()].map(p=>p.label))
  for(const [n,{x,z,lado}] of Object.entries((await report('union')).pernos)){
    const tag=lado===-1?'FL':'FR'
    const ribs=tag+' / 09305-13002 '+(z>50?'frame':'moving')+' bush'
    const hits=r=>new Raycaster(new Vector3(x+r,z,-lado*378).multiplyScalar(.001),
      new Vector3(0,0,lado),0,.116).intersectObjects(meshes,false).map(h=>index.find(h)?.label)
    const center=hits(0)
    assert.ok(center.includes(n),n)
    assert.ok(!center.some(k=>k?.startsWith(ribs)))
    const outer=hits(11.5)
    for(const k of [ribs,ribs+'.001',tag+' / shackle cheek',tag+' / shackle cheek.001']){
      assert.ok(items.has(k),k)
      assert.ok(!center.includes(k),k)
      assert.ok(outer.includes(k),k)
    }
  }
})
