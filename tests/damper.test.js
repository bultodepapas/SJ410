import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {existsSync} from 'node:fs'
import {Raycaster,Vector3} from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'
import {indexVehicle} from '../web/src/pieces.js'

const file=key=>readFile(new URL('../'+key,import.meta.url))
const report=async key=>JSON.parse(await file('docs/amortiguadores/datos/'+key+'.json'))

test('R65 conserva los demás sistemas y elimina las interferencias locales de los anclajes',async()=>{
  const base=JSON.parse(await file('docs/suspension/datos/vehiculo.json'))
  const [copy,car,study,diff,parts,audit]=await Promise.all(
    ['SJ413Q_1984_R65','vehiculo','estudio','comparacion','sistemas','union'].map(report))
  assert.equal(copy.input,base.sha256)
  assert.equal(copy.sha256,car.sha256)
  assert.equal(copy.view_layer,base.view_layer)
  assert.deepEqual(copy.owner_photos,{})
  assert.equal(diff.iguales,9638)
  assert.equal(diff.iguales+diff.revisados.length+diff.retirados.length,base.objects)
  assert.equal(diff.iguales+study.shared.length,car.objects)
  assert.equal(diff.nuevos.filter(n=>n.includes('Cordón')).length,8)
  assert.deepEqual(study.shared,[...diff.nuevos,...diff.revisados].sort())
  assert.deepEqual(Object.keys(audit.geometria).sort(),study.shared)
  assert.equal(diff.poses_porton,43)
  assert.equal(audit.antes.length,154)
  assert.deepEqual(audit.despues,[])
  for(const n of study.shared){
    assert.equal(parts[n],'axles',n)
    assert.equal(audit.geometria[n].cruces,0,n)
    assert.ok(audit.geometria[n].volumen_mm3>0,n)
  }
  for(const n of diff.retirados)assert.ok(!Object.hasOwn(parts,n))
  for(const p of Object.values(audit.pernos)){
    assert.deepEqual(p.obstaculos,[])
    assert.ok(p.radial_mm[0]>.19 && p.radial_mm[1]<.21)
    assert.equal(p.arandelas.length,3)
    assert.equal(p.bujes.length,2)
  }
})

test('R65 mantiene los centros de R63 en 941 poses y prueba el paso del vástago en el primer ciclo',async()=>{
  const base=JSON.parse(await file('docs/suspension/datos/giro.json'))
  const sweep=await report('recorrido')
  // Las cuatro poses de control se distribuyen también sin el álbum de Blender.
  const poses=[[31, "Reposo", 339.78403, 339.78405], [169, "Compresión", 310.08213, 310.08216], [217, "Sube la izquierda", 314.19536, 364.59504], [241, "Sube la derecha", 364.59502, 314.19538]]
  const album='docs/amortiguadores/index.html'
  if (existsSync(new URL('../'+album, import.meta.url))) {
    const html=(await file(album)).toString()
    assert.deepEqual(JSON.parse(html.match(/^const poses=(.+)$/m)[1]), poses)
  }
  for(const [side,j] of [['RL',2],['RR',3]]){
    const data=sweep[side]
    assert.deepEqual(data.cruces,[])
    assert.equal(data.pares.length,14)
    assert.equal(data.muestras.length,941)
    for(const [i,[f,length,stroke,pivot,offset,bvh]] of data.muestras.entries()){
      const reference=base[side].muestras[i]
      assert.equal(f,reference[0])
      assert.ok(Math.abs(length-reference[11])<.001)
      assert.ok(Math.abs(stroke-reference[12])<.001)
      assert.ok(pivot<.001 && offset<.02)
      assert.equal(bvh,Number(f<=265 || f===1083))
    }
    for(const pose of poses)assert.equal(pose[j],data.muestras.find(x=>x[0]===pose[0])[1])
    const rows=data.muestras
    assert.ok(Math.abs(rows[0][1]-rows.at(-1)[1])<.001)
  }
})

test('la exportación conserva las dos mitades de cada buje y el paso axial de los cuatro espárragos',async()=>{
  const bytes=await file('web/public/model/sj413q.glb')
  const {scene}=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(
    bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'')
  scene.updateMatrixWorld(true)
  const index=indexVehicle(scene)
  const meshes=[]
  scene.getObjectByName('axles').traverse(o=>{if(o.isMesh)meshes.push(o)})
  const items=new Set([...index.objects.values()].map(p=>p.label))
  for(const label of (await report('estudio')).shared)assert.ok(items.has(label),label)
  const pins=Object.entries((await report('union')).pernos)
  assert.equal(pins.length,4)
  for(const [n,{centro:[x,y,z],sentido:s,ojo,bujes,tuerca,arandelas}] of pins){
    const hits=r=>new Raycaster(new Vector3(x+40*s,z+r,-y).multiplyScalar(.001),
      new Vector3(-s,0,0),0,.067).intersectObjects(meshes,false).map(h=>index.find(h)?.label)
    const axis=hits(.3)
    assert.ok(axis.includes(n),n)
    for(const key of [ojo,...bujes,tuerca,...arandelas])assert.ok(!axis.includes(key),key)
    for(const key of bujes)assert.ok(hits(10.6).includes(key),key)
    assert.ok(hits(14.6).includes(ojo),ojo)
  }
})
