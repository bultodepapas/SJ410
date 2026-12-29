import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { Raycaster, Vector3 } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { indexVehicle } from '../web/src/pieces.js'

const read=path=>readFile(new URL('../'+path,import.meta.url))
const data=async id=>JSON.parse(await read('docs/travesano/datos/'+id+'.json'))

test('R58 conserva los mecanismos de R57 y limita la revisión al primer travesaño',async()=>{
  const base=JSON.parse(await read('docs/mandos/datos/vehiculo.json'))
  const [copy,study,car,parts,diff]=await Promise.all(
    ['SJ413Q_1984_R58','estudio','vehiculo','sistemas','comparacion'].map(data))
  assert.equal(copy.input,base.sha256)
  assert.equal(copy.sha256,car.sha256)
  assert.equal(copy.view_layer,base.view_layer)
  assert.equal(copy.view_layer,car.view_layer)
  assert.equal(copy.frame,31)
  assert.deepEqual(copy.owner_photos,{})
  assert.equal(Object.keys(study.views).length,8)
  assert.equal(diff.poses_porton,43)
  assert.equal(diff.iguales+diff.revisados.length+diff.retirados.length,base.objects)
  assert.equal(diff.iguales+study.shared.length,car.objects)
  assert.deepEqual(study.shared,[...diff.nuevos,...diff.revisados].sort())
  assert.deepEqual(diff.retirados,['Tie-down loop','Tie-down loop.002'])
  assert.ok(!diff.retirados.some(n=>Object.hasOwn(parts,n)))
  assert.equal(parts['Tie-down loop.001'],'frame')
  assert.equal(parts['Tie-down loop.003'],'frame')
  for(const n of study.shared)assert.equal(parts[n],'frame',n)
})

test('F31 deja libres el tubo, los cuatro pasos del bastidor y los ocho pernos',async()=>{
  const a=await data('union')
  assert.equal(a.frame,31)
  assert.deepEqual(a.nuevos,[])
  assert.ok(a.despues.length<a.antes.length)
  assert.ok(!a.despues.some(p=>p.includes('Cross tube')))
  assert.deepEqual(a.medicion.obstaculos,[])
  assert.equal(a.medicion.tubo.actual.espesor_mm,3)
  assert.equal(a.medicion.tubo.actual.diametro_mm,63.5)
  for(const side of ['Izquierda','Derecha']){
    assert.equal(a.medicion[side].length,2)
    for(const g of a.medicion[side])assert.ok(g.minimo_mm>.3&&g.maximo_mm<.6)
  }
  const bolts=Object.values(a.pernos)
  assert.equal(bolts.length,8)
  assert.equal(bolts.filter(b=>b.casquillo).length,4)
  for(const b of bolts)assert.deepEqual(b.obstaculos,[])
  for(const [n,p] of Object.entries(a.geometria))assert.equal(p.cruces,0,n)
})

test('el GLB conserva el paso axial y la abertura de la argolla tras simplificar',async()=>{
  const bytes=await read('web/public/model/sj413q.glb')
  const {scene}=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(
    bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'')
  scene.updateMatrixWorld(true)
  const index=indexVehicle(scene)
  const pieces=new Map([...index.objects.values()].map(p=>[p.label,p]))
  const meshes=[]
  scene.getObjectByName('frame').traverse(o=>{if(o.isMesh)meshes.push(o)})
  const hit=(p,d,max)=>new Raycaster(new Vector3(...p).multiplyScalar(.001),new Vector3(...d),0,max*.001)
    .intersectObjects(meshes,false)
  for(let i=0;i<16;i++){
    const a=i*Math.PI/8
    assert.equal(hit([-517+26*Math.sin(a),162+26*Math.cos(a),666],[0,0,-1],1332).length,0)
  }
  for(const side of [-1,1]){
    for(const [x,z,part] of [[-571,155,'Punta'],[-458,164,'Refuerzo']]){
      const name='R58 / '+(side<0?'Izquierda':'Derecha')+' / '+part+' casquillo'
      const sleeve=pieces.get(name)
      assert.ok(sleeve,name)
      const through=dx=>hit([x+dx,z,-side*390],[0,0,side],150).some(h=>index.find(h)===sleeve)
      assert.equal(through(0),false,name)
      assert.equal(through(6.15),true,name)
    }
  }
  const loop=pieces.get('R58 / Argolla / Varilla en U')
  assert.ok(loop)
  const bar=(y,z)=>hit([-600,z,-y],[1,0,0],79).some(h=>index.find(h)===loop)
  assert.equal(bar(118,78),false)
  for(const [y,z] of [[82,78],[154,78],[118,42]])assert.ok(bar(y,z))
  const plate=pieces.get('R58 / Plataforma / Bandeja')
  assert.ok(plate)
  const tray=(x,y)=>hit([x,230,-y],[0,-1,0],35).some(h=>index.find(h)===plate)
  assert.ok(tray(-492,0))
  for(const x of [-516,-446])for(const y of [-142,190])assert.equal(tray(x,y),false)
})
