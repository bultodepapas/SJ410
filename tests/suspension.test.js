import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {Raycaster,Vector3} from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'
import {indexVehicle} from '../web/src/pieces.js'

const file=key=>readFile(new URL('../'+key,import.meta.url))
const report=async name=>JSON.parse(await file('docs/suspension/datos/'+name+'.json'))
test('R63 conserva el resto del carro y revisa las dos gemelas traseras',async()=>{
  const base=JSON.parse(await file('docs/gemelas/datos/vehiculo.json'))
  const [copy,car,study,diff,parts,mesh]=await Promise.all(
    ['SJ413Q_1984_R63','vehiculo','estudio','comparacion','sistemas','union'].map(report))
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
  assert.equal(mesh.antes.length,74)
  assert.deepEqual(mesh.despues,[])
  for(const n of study.shared){
    assert.equal(parts[n],'axles',n)
    assert.equal(mesh.geometria[n].cruces,0,n)
    assert.ok(mesh.geometria[n].volumen_mm3>0,n)
  }
  for(const n of diff.retirados)assert.ok(!Object.hasOwn(parts,n))
  for(const side of ['RL','RR']){
    const [before,after]=mesh.medicion[side]
    assert.ok(before[1]<-5)
    assert.ok(after[0]>.05 && after[1]<.83)
  }
  for(const p of Object.values(mesh.pernos)){
    assert.deepEqual(p.obstaculos,[])
    assert.ok(p.luz_radial[0]>.1 && p.luz_radial[1]<.15)
  }
})

test('R63 mantiene el ojo trasero sobre su arco y comprueba la carrera de ambos amortiguadores',async()=>{
  const sweep=await report('giro')
  const near=(a,b,t=.002)=>assert.ok(Math.abs(a-b)<t,a+' frente a '+b)
  for(const side of ['RL','RR']){
    const frames=sweep[side].muestras
    assert.deepEqual(frames.map(row=>row[0]),[31,119,...Array.from({length:939},(_,i)=>145+i)])
    for(const [f,x,z,gap,angle,a,b,c,d,e,g,span,piston,offset,leaf,rubber,hook] of frames){
      near(Math.hypot(x-2527,z-101.5),Math.hypot(18,76))
      near(Math.atan2(x-2527,101.5-z)*180/Math.PI,angle)
      assert.ok(gap>.15 && gap<.18,side+f)
      assert.equal(leaf+rubber+hook,0)
      near(d,2090)
      near(e,side==='RL'?-218:218)
      near(g,221)
      near(Math.hypot(a-d,b-e,c-g),span)
      near(span-piston,195,.04)
      assert.ok(offset<.05,side+f)
    }
    const at=f=>frames.find(row=>row[0]===f)
    near(at(31)[11],339.784)
    near(at(169)[11],310.082)
    near(at(side==='RL'?217:241)[11],314.195)
    near(at(side==='RL'?241:217)[11],364.595)
    frames[0].slice(1).forEach((v,i)=>near(v,frames.at(-1)[i+1]))
  }
})
test('los cuatro pasadores traseros y sus bujes quedan huecos donde corresponde en el GLB',async()=>{
  const bytes=await file('web/public/model/sj413q.glb')
  const {scene}=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(
    bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'')
  scene.updateMatrixWorld(true)
  const index=indexVehicle(scene)
  const meshes=[]
  scene.getObjectByName('axles').traverse(o=>{if(o.isMesh)meshes.push(o)})
  const items=new Set([...index.objects.values()].map(p=>p.label))
  for(const label of (await report('estudio')).shared)assert.ok(items.has(label),label)
  for(const [n,{x,z,lado}] of Object.entries((await report('union')).pernos)){
    const tag=lado===-1?'RL':'RR'
    const ribs=tag+' / 09305-13002 '+(z>50?'frame':'moving')+' bush'
    const hits=r=>new Raycaster(new Vector3(x+r,z,-lado*493).multiplyScalar(.001),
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

test('el comparador de R63 usa los centros y ángulos medidos al reabrir el banco',async()=>{
  const data=(await file('docs/suspension/ciclo.js')).toString().split('const ciclo=')[1]
  const cycle=JSON.parse(data)
  const {RL,RR}=await report('giro')
  const side=record=>record.muestras.filter(row=>row[0]>=145 && row[0]<=265)
    .map(row=>[row[6],row[7],row[11],row[4]])
  const left=side(RL), right=side(RR)
  assert.equal(cycle.length,121)
  assert.deepEqual(cycle,left.map((row,i)=>[row,right[i]]))
})
