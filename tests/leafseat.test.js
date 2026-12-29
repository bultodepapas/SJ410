import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {existsSync} from 'node:fs'
import {Raycaster,Vector3} from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'
import {indexVehicle} from '../web/src/pieces.js'

const file=key=>readFile(new URL('../'+key,import.meta.url))
const report=async key=>JSON.parse(await file('docs/ballestas/datos/'+key+'.json'))

test('R67 conserva los otros sistemas y cierra el montaje sobre las dos ballestas traseras',async()=>{
  const base=JSON.parse(await file('docs/amortiguadores/datos/vehiculo.json'))
  const [copy,car,study,diff,parts,audit]=await Promise.all(
    ['SJ413Q_1984_R67','vehiculo','estudio','comparacion','sistemas','union'].map(report))
  assert.equal(copy.input,base.sha256)
  assert.equal(copy.sha256,car.sha256)
  assert.deepEqual(copy.owner_photos,{})
  assert.equal(car.objects,base.objects-32)
  assert.equal(diff.revisados.length,62)
  assert.equal(diff.iguales+study.shared.length,car.objects)
  assert.deepEqual(study.shared,diff.revisados)
  assert.deepEqual(diff.retirados,Array.from({length:32},(_,i)=>'Thread ridge.0'+(i+32)))
  assert.deepEqual(diff.nuevos,[])
  assert.deepEqual(audit.nuevos,[])
  assert.deepEqual(audit.locales,[])
  assert.equal(audit.locales_antes.length,136)
  assert.equal(audit.despues.length,22)
  for(const pair of audit.despues){
    assert.ok(pair[0].startsWith('Leaf 0'))
    assert.match(pair[1],/Rebound clip|fixed bush|Rolled eye/)
    assert.ok(audit.antes.some(p=>p[0]===pair[0]&&p[1]===pair[1]))
  }
  for(const n of study.shared){
    assert.equal(parts[n],'axles')
    const o=audit.geometria[n]
    assert.equal(o.cruces,0,n)
    if(n.startsWith('Stamped clamp plate'))assert.equal(o.genero,5)
    if(n.startsWith('Leaf 0'))assert.equal(o.claves,40)
  }
  assert.equal(Object.keys(audit.pernos).length,8)
  for(const leg of Object.values(audit.pernos)){
    assert.deepEqual(leg.obstaculos,[])
    assert.ok(leg.radial_mm[0]>.70&&leg.radial_mm[1]<.82)
  }
})

test('la luz del tope trasero alterna de lado y vuelve a 73 mm',async()=>{
  const motion=await report('recorrido')
  // Las cuatro poses de control se distribuyen también sin el álbum de Blender.
  const poses=[[31, "Reposo", 73.0, 73.0], [169, "Compresión", 39.0, 39.0], [217, "Sube la izquierda", 35.56464, 110.14606], [241, "Sube la derecha", 110.14606, 35.56464]]
  const album='docs/ballestas/index.html'
  if (existsSync(new URL('../'+album, import.meta.url))) {
    const html=(await file(album)).toString()
    assert.deepEqual(JSON.parse(html.match(/^const poses=(.+)$/m)[1]), poses)
  }
  for(const [i,tag] of ['RL','RR'].entries()){
    const {muestras,pares,cruces}=motion[tag]
    assert.equal(pares.length,27)
    assert.equal(muestras.length,941)
    assert.equal(muestras.filter(m=>m[4]).length,124)
    assert.deepEqual(cruces,[])
    assert.deepEqual(muestras.map(m=>m[0]),[31,119,...Array.from({length:939},(_,j)=>145+j)])
    for(const [,center,min,offset] of muestras)assert.ok(min>0&&min<=center&&offset<.01)
    for(const [f,,left,right] of poses)assert.equal(muestras.find(m=>m[0]===f)[1],i?right:left)
    assert.ok(Math.abs(muestras.at(-1)[1]-73)<.001)
  }
  assert.ok(poses[2][2]<poses[2][3]&&poses[3][2]>poses[3][3])
})

test('el GLB conserva los ocho pasos laterales y los dos centradores',async()=>{
  const bytes=await file('web/public/model/sj413q.glb')
  const {scene}=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(
    bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'')
  scene.updateMatrixWorld(true)
  const index=indexVehicle(scene)
  const meshes=[]
  scene.getObjectByName('axles').traverse(o=>{if(o.isMesh)meshes.push(o)})
  const labels=new Set([...index.objects.values()].map(o=>o.label))
  for(const n of (await report('estudio')).shared)assert.ok(labels.has(n),n)
  const hit=(x,y)=>new Raycaster(new Vector3(x,-110,-y).multiplyScalar(.001),
    new Vector3(0,1,0),0,.071).intersectObjects(meshes,false).map(h=>index.find(h)?.label)
  const audit=await report('union')
  for(const [nut,{centro:[x,y],grapa,placa,arandela}] of Object.entries(audit.pernos)){
    const center=hit(x+.31,y+.22)
    assert.ok(center.includes(grapa),grapa)
    for(const k of [nut,placa,arandela])assert.ok(!center.includes(k),k)
    assert.ok(hit(x+8,y).includes(nut),nut)
    assert.ok(hit(x+9,y).includes(placa),placa)
  }
  for(const [i,{hojas}] of audit.medicion.centradores.entries()){
    const y=(2*i-1)*435
    const axis=hit(2030.3,y+.17),edge=hit(2045.1,y+.17)
    assert.ok(axis.includes('Leaf centre pin.00'+(i+2)))
    for(const n of hojas)assert.ok(!axis.includes(n)&&edge.includes(n),n)
  }
})
